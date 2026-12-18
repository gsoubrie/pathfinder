/**
 * [TRANSFERT] « Donner à… » : transfert direct d'un objet vers un autre
 * personnage (suite indépendante, RESET à chaque test). Le bouton n'existe
 * que quand Firestore est configuré ; la popup résout le lien ?id= du
 * destinataire (fetchDoc, get public) et affiche son nom ; Valider pousse
 * l'entrée telle quelle dans le save.stuffs du destinataire (transferStuffTo,
 * règle Firestore owner/membre/admin), la retire localement et re-push le save.
 *  1. Le bouton « Donner à… » n'apparaît que si REMOTE.Save.isConfigured().
 *  2. Transfert OK : appel transferStuffTo(to_uuid, data), objet retiré du
 *     domaine et du save, popup fermée, feedback « donné à » dans l'onglet.
 *  3. Refus Firestore (denied) : l'objet reste, feedback d'erreur data-ok=0.
 *  4. Destinataire introuvable à la résolution : feedback « introuvable »,
 *     Valider ne déclenche aucun transfert.
 */

function TEST_stubTransferRemote( options ) {
    let _user  = { "uid": "uid-donneur", "email": "donneur@test.local" };
    let _calls = [];
    let _orig  = {
        "isConfigured"   : REMOTE.Save.isConfigured,
        "whenAuth"       : REMOTE.Save.whenAuth,
        "fetchDoc"       : REMOTE.Save.fetchDoc,
        "transferStuffTo": REMOTE.Save.transferStuffTo,
        "push"           : REMOTE.Save.push
    };
    REMOTE.Save.isConfigured    = function () { return options.configured !== false; };
    REMOTE.Save.whenAuth        = function () { return Promise.resolve( _user ); };
    REMOTE.Save.fetchDoc        = function ( uuid ) { return Promise.resolve( options.docs[ uuid ] || null ); };
    REMOTE.Save.transferStuffTo = function ( to_uuid, stuff_data ) {
        _calls.push( { "to_uuid": to_uuid, "data": stuff_data } );
        return Promise.resolve( options.transfer_result || { "ok": true, "name": "Soléane", "doc_id": to_uuid } );
    };
    REMOTE.Save.push            = function () { return Promise.resolve( { "ok": true } ); };
    return {
        "calls"  : _calls,
        "restore": function () {
            REMOTE.Save.isConfigured    = _orig.isConfigured;
            REMOTE.Save.whenAuth        = _orig.whenAuth;
            REMOTE.Save.fetchDoc        = _orig.fetchDoc;
            REMOTE.Save.transferStuffTo  = _orig.transferStuffTo;
            REMOTE.Save.push             = _orig.push;
        }
    };
}

function TEST_transfertDestDoc() {
    return { "save": { "stuffs": [] }, "name": "Soléane", "owner": "uid-solene", "members": [ "uid-donneur" ] };
}

// La roue crantée d'une entrée : le geste réel d'ouverture de l'édition
function TEST_transfertOpenEditPopup( kind, value ) {
    let _gear = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-entry[data-kind='" + kind + "'][data-value=" + JSON.stringify( value ) + "] .stuffs-entry-edit" );
    if ( _gear ) {
        _gear.click();
    }
}

// Saisie du destinataire dans la popup de transfert (change = résolution)
function TEST_transfertSetDestinataire( text ) {
    let _input = document.querySelector( "body > .popup .stuffs-transfer-popup [data-name='transfer-to']" );
    if ( !_input ) {
        return;
    }
    _input.value = text;
    _input.dispatchEvent( new Event( "change", { "bubbles": true } ) );
}

TEST.RUNNER.register( "[TRANSFERT] le bouton « Donner à… » n'existe que si Firestore est configuré", function () {

    TEST.RESET.sheet();
    let _stub = TEST_stubTransferRemote( { "configured": false, "docs": {} } );

    return TEST.clickTab( ".character-sheet-windows", CHARACTER.StuffsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "weapon", "param__stuff__value": "Dague" } );
        return TEST.wait();
    } ).then( function () {
        TEST_transfertOpenEditPopup( "weapon", "Dague" );
        return TEST.wait();
    } ).then( function () {
        let _popup = document.querySelector( "body > .popup .stuffs-edit-popup" );
        TEST.ASSERT.notNull( _popup, "La popup d'édition devrait s'ouvrir" );
        TEST.ASSERT.isNull( _popup ? _popup.querySelector( ".stuffs-edit-popup-transfer-button" ) : null, "Pas de bouton « Donner à… » quand Firestore n'est pas configuré" );
        let _cancel = _popup ? _popup.querySelector( ".popup-up-cancel" ) : null;
        if ( _cancel ) { _cancel.click(); }
        return TEST.wait();
    } ).then( function () {
        _stub.restore();
        _stub = TEST_stubTransferRemote( { "docs": { "dest-uuid": TEST_transfertDestDoc() } } );
        TEST_transfertOpenEditPopup( "weapon", "Dague" );
        return TEST.wait();
    } ).then( function () {
        let _popup = document.querySelector( "body > .popup .stuffs-edit-popup" );
        TEST.ASSERT.notNull( _popup, "La popup d'édition rouverte" );
        let _btn = _popup ? _popup.querySelector( ".stuffs-edit-popup-transfer-button" ) : null;
        TEST.ASSERT.notNull( _btn, "Le bouton « Donner à… » devrait exister quand Firestore est configuré" );
        if ( _btn ) {
            TEST.ASSERT.equal( _btn.getAttribute( "data-kind" ), "weapon", "Le bouton porte le kind en data-*" );
            TEST.ASSERT.equal( _btn.getAttribute( "data-value" ), "Dague", "Le bouton porte l'identité de l'objet en data-* (jamais inline)" );
            _btn.click();
        }
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.isNull( document.querySelector( "body > .popup .stuffs-edit-popup" ), "La popup d'édition est fermée (même slot edition_popup)" );
        TEST.ASSERT.notNull( document.querySelector( "body > .popup .stuffs-transfer-popup" ), "La popup de transfert s'ouvre" );
        TEST.ASSERT.equal( document.querySelectorAll( "body > .popup" ).length, 1, "Une seule popup à la fois" );
        let _cancel = document.querySelector( "body > .popup .stuffs-transfer-popup .popup-up-cancel" );
        if ( _cancel ) { _cancel.click(); }
        return TEST.withCleanup( TEST.wait(), function () { _stub.restore(); } );
    } );
} );

TEST.RUNNER.register( "[TRANSFERT] transfert OK : push chez le destinataire, retrait local, re-save, feedback « donné à »", function () {

    TEST.RESET.sheet();
    let _stub = TEST_stubTransferRemote( {
        "docs": { "dest-uuid": TEST_transfertDestDoc() },
        "transfer_result": { "ok": true, "name": "Soléane", "doc_id": "dest-uuid" }
    } );

    return TEST.clickTab( ".character-sheet-windows", CHARACTER.StuffsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "weapon", "param__stuff__value": "Dague" } );
        return TEST.wait();
    } ).then( function () {
        TEST_transfertOpenEditPopup( "weapon", "Dague" );
        return TEST.wait();
    } ).then( function () {
        let _btn = document.querySelector( "body > .popup .stuffs-edit-popup .stuffs-edit-popup-transfer-button" );
        TEST.ASSERT.notNull( _btn, "Le bouton « Donner à… » est présent" );
        if ( _btn ) { _btn.click(); }
        return TEST.wait();
    } ).then( function () {
        // Saisie du LIEN du destinataire : la résolution extrait le ?id=
        TEST_transfertSetDestinataire( "https://gsoubrie.github.io/pathfinder/?id=dest-uuid" );
        return TEST.wait();
    } ).then( function () {
        let _fb = document.querySelector( "body > .popup .stuffs-transfer-popup .stuffs-transfer-feedback" );
        TEST.ASSERT.notNull( _fb, "Le feedback de résolution devrait s'afficher" );
        if ( _fb ) {
            TEST.ASSERT.ok( _fb.textContent.indexOf( "Soléane" ) !== -1, "Le nom résolu s'affiche, obtenu : " + _fb.textContent );
            TEST.ASSERT.equal( _fb.getAttribute( "data-ok" ), "1", "Résolution ok (data-ok=1)" );
        }
        let _valid = document.querySelector( "body > .popup .stuffs-transfer-popup .popup-up-valid" );
        TEST.ASSERT.notNull( _valid, "Le bouton Valider existe" );
        if ( _valid ) { _valid.click(); }
        return TEST.wait();
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        TEST.ASSERT.equal( _stub.calls.length, 1, "transferStuffTo appelé une fois, appels : " + _stub.calls.length );
        if ( _stub.calls.length ) {
            TEST.ASSERT.equal( _stub.calls[ 0 ].to_uuid, "dest-uuid", "L'uuid du destinataire est résolu depuis le lien ?id=" );
            TEST.ASSERT.equal( _stub.calls[ 0 ].data.value, "Dague", "L'entrée transférée porte le bon objet" );
            TEST.ASSERT.equal( _stub.calls[ 0 ].data.kind, "weapon", "Le kind est transféré" );
        }
        TEST.ASSERT.isNull( _character.getStuffs().getStuffByAddress( "weapon", "Dague", null ), "L'objet est retiré du domaine après un transfert OK" );
        let _saved = _character.getDataToSave();
        let _found = null;
        _saved.stuffs.forEach( function ( st ) { if ( st.value === "Dague" ) { _found = st; } } );
        TEST.ASSERT.isNull( _found, "L'objet n'est plus dans le save local (re-pushé sans lui)" );
        TEST.ASSERT.isNull( document.querySelector( "body > .popup" ), "La popup est fermée après Valider" );
        let _wfb = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-transfer-feedback" );
        TEST.ASSERT.notNull( _wfb, "Le feedback de transfert devrait s'afficher dans l'onglet" );
        if ( _wfb ) {
            TEST.ASSERT.ok( _wfb.textContent.indexOf( "donné à Soléane" ) !== -1, "Le feedback annonce le transfert, obtenu : " + _wfb.textContent );
            TEST.ASSERT.equal( _wfb.getAttribute( "data-ok" ), "1", "data-ok=1 sur le feedback" );
        }
        let _card = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-entry[data-value=\"Dague\"]" );
        TEST.ASSERT.isNull( _card, "La ligne de l'objet a disparu de l'onglet Équipement" );
        return TEST.withCleanup( TEST.wait(), function () { _stub.restore(); } );
    } );
} );

TEST.RUNNER.register( "[TRANSFERT] refus Firestore (denied) : l'objet reste, feedback d'erreur, aucun retrait", function () {

    TEST.RESET.sheet();
    let _stub = TEST_stubTransferRemote( {
        "docs": { "dest-uuid": TEST_transfertDestDoc() },
        "transfer_result": { "ok": false, "error": "denied" }
    } );

    return TEST.clickTab( ".character-sheet-windows", CHARACTER.StuffsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "weapon", "param__stuff__value": "Dague" } );
        return TEST.wait();
    } ).then( function () {
        TEST_transfertOpenEditPopup( "weapon", "Dague" );
        return TEST.wait();
    } ).then( function () {
        let _btn = document.querySelector( "body > .popup .stuffs-edit-popup .stuffs-edit-popup-transfer-button" );
        if ( _btn ) { _btn.click(); }
        return TEST.wait();
    } ).then( function () {
        TEST_transfertSetDestinataire( "dest-uuid" );
        return TEST.wait();
    } ).then( function () {
        let _valid = document.querySelector( "body > .popup .stuffs-transfer-popup .popup-up-valid" );
        if ( _valid ) { _valid.click(); }
        return TEST.wait();
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        TEST.ASSERT.equal( _stub.calls.length, 1, "transferStuffTo appelé (le refus vient de Firestore)" );
        TEST.ASSERT.notNull( _character.getStuffs().getStuffByAddress( "weapon", "Dague", null ), "L'objet RESTE dans le domaine après un refus" );
        let _wfb = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-transfer-feedback" );
        TEST.ASSERT.notNull( _wfb, "Le feedback d'erreur devrait s'afficher" );
        if ( _wfb ) {
            TEST.ASSERT.equal( _wfb.getAttribute( "data-ok" ), "0", "data-ok=0 sur le refus" );
            TEST.ASSERT.ok( _wfb.textContent.indexOf( "membre" ) !== -1, "Le refus explique qu'il faut être membre, obtenu : " + _wfb.textContent );
        }
        let _card = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-entry[data-value=\"Dague\"]" );
        TEST.ASSERT.notNull( _card, "La ligne de l'objet est toujours affichée" );
        return TEST.withCleanup( TEST.wait(), function () { _stub.restore(); } );
    } );
} );

TEST.RUNNER.register( "[TRANSFERT] destinataire introuvable à la résolution : feedback « introuvable », Valider ne part pas", function () {

    TEST.RESET.sheet();
    let _stub = TEST_stubTransferRemote( { "docs": {} } );

    return TEST.clickTab( ".character-sheet-windows", CHARACTER.StuffsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "weapon", "param__stuff__value": "Dague" } );
        return TEST.wait();
    } ).then( function () {
        TEST_transfertOpenEditPopup( "weapon", "Dague" );
        return TEST.wait();
    } ).then( function () {
        let _btn = document.querySelector( "body > .popup .stuffs-edit-popup .stuffs-edit-popup-transfer-button" );
        if ( _btn ) { _btn.click(); }
        return TEST.wait();
    } ).then( function () {
        TEST_transfertSetDestinataire( "?id=inconnu-uuid" );
        return TEST.wait();
    } ).then( function () {
        let _fb = document.querySelector( "body > .popup .stuffs-transfer-popup .stuffs-transfer-feedback" );
        TEST.ASSERT.notNull( _fb, "Le feedback de résolution devrait s'afficher" );
        if ( _fb ) {
            TEST.ASSERT.ok( _fb.textContent.indexOf( "introuvable" ) !== -1, "Le feedback dit « introuvable », obtenu : " + _fb.textContent );
            TEST.ASSERT.equal( _fb.getAttribute( "data-ok" ), "0", "Résolution en échec (data-ok=0)" );
        }
        let _valid = document.querySelector( "body > .popup .stuffs-transfer-popup .popup-up-valid" );
        if ( _valid ) { _valid.click(); }
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.equal( _stub.calls.length, 0, "Aucun transfert ne part sans destinataire résolu, appels : " + _stub.calls.length );
        TEST.ASSERT.notNull( document.querySelector( "body > .popup .stuffs-transfer-popup" ), "La popup reste ouverte (Valider sans résolution ne fait que redemander)" );
        TEST.ASSERT.notNull( CONTROLLER.Character.current_character.getStuffs().getStuffByAddress( "weapon", "Dague", null ), "L'objet est toujours là" );
        let _cancel = document.querySelector( "body > .popup .stuffs-transfer-popup .popup-up-cancel" );
        if ( _cancel ) { _cancel.click(); }
        return TEST.withCleanup( TEST.wait(), function () { _stub.restore(); } );
    } );
} );
