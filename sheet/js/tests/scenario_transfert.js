/**
 * [TRANSFERT] « Donner à… » : transfert direct d'un objet vers un autre
 * personnage (suite indépendante, RESET à chaque test). Le bouton n'existe
 * que quand Firestore est configuré ; la popup propose une liste de
 * destinataires = les personnages du même groupe admin que la feuille
 * courante (listCharacters filtré via admin_groups, soi-même exclu, libellé =
 * nom seul) ; Valider pousse une entrée LOOT chez le destinataire (l'objet y
 * atterrit en notification, à prendre ou refuser — jamais directement dans
 * l'équipement ; transferStuffTo, règle Firestore owner/membre/admin), puis
 * le retire localement et re-push le save.
 *  1. Le bouton « Donner à… » n'apparaît que si REMOTE.Save.isConfigured().
 *  2. Transfert OK depuis le choix dans la liste : appel
 *     transferStuffTo(to_uuid, data, nom_donneur), objet retiré du domaine et du save,
 *     popup fermée, feedback « donné à » dans l'onglet.
 *  3. Refus Firestore (denied) : l'objet reste, feedback d'erreur data-ok=0.
 *  4. Valider sans destinataire choisi : feedback data-ok=0, aucun
 *     transfert, popup ouverte.
 *  5. Liste des destinataires : personnages du même groupe admin que la
 *     feuille courante (listCharacters filtré via admin_groups), libellés par
 *     leur nom seul, soi-même exclu ; le choix dans la liste résout le
 *     destinataire, Valider transfère.
 */

function TEST_stubTransferRemote( options ) {
    let _user  = { "uid": "uid-donneur", "email": "donneur@test.local" };
    let _calls = [];
    let _orig  = {
        "isConfigured"   : REMOTE.Save.isConfigured,
        "whenAuth"       : REMOTE.Save.whenAuth,
        "fetchDoc"       : REMOTE.Save.fetchDoc,
        "listCharacters" : REMOTE.Save.listCharacters,
        "fetchAdminGroups": REMOTE.Save.fetchAdminGroups,
        "transferStuffTo": REMOTE.Save.transferStuffTo,
        "push"           : REMOTE.Save.push
    };
    REMOTE.Save.isConfigured    = function () { return options.configured !== false; };
    REMOTE.Save.whenAuth        = function () { return Promise.resolve( _user ); };
    REMOTE.Save.fetchDoc        = function ( uuid ) { return Promise.resolve( options.docs[ uuid ] || ( !uuid && options.own_doc ? options.own_doc : null ) ); };
    REMOTE.Save.listCharacters  = function () { return Promise.resolve( options.chars || [] ); };
    REMOTE.Save.fetchAdminGroups = function () { return Promise.resolve( options.groups || [] ); };
    REMOTE.Save.transferStuffTo = function ( to_uuid, stuff_data, from_name ) {
        _calls.push( { "to_uuid": to_uuid, "data": stuff_data, "from_name": from_name } );
        return Promise.resolve( options.transfer_result || { "ok": true, "name": "Soléane", "doc_id": to_uuid } );
    };
    REMOTE.Save.push            = function () { return Promise.resolve( { "ok": true } ); };
    return {
        "calls"  : _calls,
        "restore": function () {
            REMOTE.Save.isConfigured    = _orig.isConfigured;
            REMOTE.Save.whenAuth        = _orig.whenAuth;
            REMOTE.Save.fetchDoc        = _orig.fetchDoc;
            REMOTE.Save.listCharacters  = _orig.listCharacters;
            REMOTE.Save.fetchAdminGroups = _orig.fetchAdminGroups;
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
    CONTROLLER.Character.current_uuid = "donneur-uuid";
    let _stub = TEST_stubTransferRemote( {
        "docs": {
            "donneur-uuid": { "save": { "stuffs": [] }, "name": "Donneur", "owner": "uid-mj", "members": [] },
            "dest-uuid"   : TEST_transfertDestDoc()
        },
        "chars": [
            { "id": "donneur-uuid", "name": "Donneur", "owner": "uid-mj", "members": [] },
            { "id": "dest-uuid",    "name": "Soléane", "owner": "uid-mj", "members": [ "uid-donneur" ] }
        ],
        "groups": [ { "name": "Vendredi", "character_ids": [ "dest-uuid", "donneur-uuid" ] } ],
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
        // La liste se charge en async (fetchDoc + listCharacters + admin_groups)
        return TEST.wait();
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        // Choix du destinataire dans la liste du groupe
        TEST_transfertPickDestinataire( "dest-uuid" );
        return TEST.wait();
    } ).then( function () {
        let _fb = document.querySelector( "body > .popup .stuffs-transfer-popup .stuffs-transfer-feedback" );
        TEST.ASSERT.notNull( _fb, "Le feedback de résolution devrait s'afficher" );
        if ( _fb ) {
            TEST.ASSERT.ok( _fb.textContent.indexOf( "Soléane" ) !== -1, "Le nom choisi s'affiche, obtenu : " + _fb.textContent );
            TEST.ASSERT.equal( _fb.getAttribute( "data-ok" ), "1", "Choix ok (data-ok=1)" );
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
            TEST.ASSERT.equal( _stub.calls[ 0 ].to_uuid, "dest-uuid", "L'uuid du destinataire vient du choix dans la liste" );
            TEST.ASSERT.equal( _stub.calls[ 0 ].data.value, "Dague", "L'entrée transférée porte le bon objet" );
            TEST.ASSERT.equal( _stub.calls[ 0 ].data.kind, "weapon", "Le kind est transféré" );
            TEST.ASSERT.equal( typeof _stub.calls[ 0 ].from_name, "string", "Le nom du donneur est passé à transferStuffTo (note du don)" );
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
    CONTROLLER.Character.current_uuid = "donneur-uuid";
    let _stub = TEST_stubTransferRemote( {
        "docs": {
            "donneur-uuid": { "save": { "stuffs": [] }, "name": "Donneur", "owner": "uid-mj", "members": [] },
            "dest-uuid"   : TEST_transfertDestDoc()
        },
        "chars": [
            { "id": "donneur-uuid", "name": "Donneur", "owner": "uid-mj", "members": [] },
            { "id": "dest-uuid",    "name": "Soléane", "owner": "uid-mj", "members": [ "uid-donneur" ] }
        ],
        "groups": [ { "name": "Vendredi", "character_ids": [ "dest-uuid", "donneur-uuid" ] } ],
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
        // La liste se charge en async (fetchDoc + listCharacters + admin_groups)
        return TEST.wait();
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        TEST_transfertPickDestinataire( "dest-uuid" );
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

TEST.RUNNER.register( "[TRANSFERT] Valider sans destinataire choisi : aucun transfert, feedback data-ok=0, popup ouverte", function () {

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
        // Aucun choix dans la liste : Valider refuse
        let _valid = document.querySelector( "body > .popup .stuffs-transfer-popup .popup-up-valid" );
        TEST.ASSERT.notNull( _valid, "Le bouton Valider existe" );
        if ( _valid ) { _valid.click(); }
        return TEST.wait();
    } ).then( function () {
        let _fb = document.querySelector( "body > .popup .stuffs-transfer-popup .stuffs-transfer-feedback" );
        TEST.ASSERT.notNull( _fb, "Le feedback devrait s'afficher" );
        if ( _fb ) {
            TEST.ASSERT.ok( _fb.textContent.indexOf( "destinataire" ) !== -1, "Le feedback demande de choisir un destinataire, obtenu : " + _fb.textContent );
            TEST.ASSERT.equal( _fb.getAttribute( "data-ok" ), "0", "data-ok=0 sans choix" );
        }
        TEST.ASSERT.equal( _stub.calls.length, 0, "Aucun transfert ne part sans destinataire choisi, appels : " + _stub.calls.length );
        TEST.ASSERT.notNull( document.querySelector( "body > .popup .stuffs-transfer-popup" ), "La popup reste ouverte" );
        TEST.ASSERT.notNull( CONTROLLER.Character.current_character.getStuffs().getStuffByAddress( "weapon", "Dague", null ), "L'objet est toujours là" );
        let _cancel = document.querySelector( "body > .popup .stuffs-transfer-popup .popup-up-cancel" );
        if ( _cancel ) { _cancel.click(); }
        return TEST.withCleanup( TEST.wait(), function () { _stub.restore(); } );
    } );
} );

// Choix d'un destinataire dans la liste déroulante de la popup de transfert
function TEST_transfertPickDestinataire( uuid ) {
    let _select = document.querySelector( "body > .popup .stuffs-transfer-popup [data-name='transfer-to-select']" );
    if ( !_select ) {
        return;
    }
    _select.value = uuid;
    _select.dispatchEvent( new Event( "change", { "bubbles": true } ) );
}

TEST.RUNNER.register( "[TRANSFERT] destinataires = persos du même groupe, libellé = nom seul, soi-même exclu", function () {

    TEST.RESET.sheet();
    // La feuille courante porte un uuid connu : la popup en déduit le owner
    CONTROLLER.Character.current_uuid = "donneur-uuid";
    let _stub = TEST_stubTransferRemote( {
        "docs": {
            "donneur-uuid": { "save": { "stuffs": [] }, "name": "Donneur", "owner": "uid-mj", "members": [] },
            "dest-uuid"   : TEST_transfertDestDoc()
        },
        "chars": [
            { "id": "donneur-uuid",  "name": "Donneur",  "owner": "uid-mj",    "members": [] },
            { "id": "dest-uuid",     "name": "Soléane",  "owner": "uid-mj",    "members": [ "uid-donneur" ] },
            { "id": "ami-uuid",      "name": "Ami",      "owner": "uid-mj",    "members": [] },
            { "id": "etranger-uuid", "name": "Étranger", "owner": "uid-autre", "members": [] }
        ],
        "groups": [
            { "name": "Vendredi", "character_ids": [ "dest-uuid", "donneur-uuid" ] },
            { "name": "Enfants",  "character_ids": [ "ami-uuid" ] }
        ],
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
        // La liste se charge en async (fetchDoc + listCharacters + admin_groups)
        return TEST.wait();
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _select = document.querySelector( "body > .popup .stuffs-transfer-popup [data-name='transfer-to-select']" );
        TEST.ASSERT.notNull( _select, "La liste des destinataires existe dans la popup" );
        if ( _select ) {
            let _options = _select.querySelectorAll( "option" );
            // placeholder + Soléane seule (soi-même, l'autre owner et le même owner hors groupe exclus)
            TEST.ASSERT.equal( _options.length, 2, "2 options (placeholder + 1 perso du même groupe), obtenu : " + _options.length );
            let _values = [];
            for ( let i = 0; i < _options.length; i++ ) { _values.push( _options[ i ].getAttribute( "value" ) ); }
            TEST.ASSERT.ok( _values.indexOf( "donneur-uuid" ) === -1, "Soi-même est exclu de la liste, valeurs : " + _values.join( "," ) );
            TEST.ASSERT.ok( _values.indexOf( "etranger-uuid" ) === -1, "Un personnage d'un autre owner est exclu, valeurs : " + _values.join( "," ) );
            TEST.ASSERT.ok( _values.indexOf( "ami-uuid" ) === -1, "Un perso du même owner mais d'un AUTRE groupe est exclu, valeurs : " + _values.join( "," ) );
            TEST.ASSERT.ok( _values.indexOf( "dest-uuid" ) !== -1, "Le perso du même groupe est proposé, valeurs : " + _values.join( "," ) );
            let _row = document.querySelector( "body > .popup .stuffs-transfer-popup .stuffs-transfer-recipients-row" );
            TEST.ASSERT.notNull( _row, "La ligne de la liste existe" );
            if ( _row ) {
                TEST.ASSERT.equal( _row.getAttribute( "data-empty" ), "0", "La ligne est affichée (liste non vide)" );
            }
            let _opt_dest = null;
            for ( let i = 0; i < _options.length; i++ ) {
                if ( _options[ i ].getAttribute( "value" ) === "dest-uuid" ) { _opt_dest = _options[ i ]; }
            }
            TEST.ASSERT.ok( _opt_dest && _opt_dest.textContent === "Soléane", "L'option porte le nom seul (ni groupe ni uuid), obtenu : " + ( _opt_dest ? _opt_dest.textContent : "rien" ) );
        }
        // Le choix dans la liste résout le destinataire
        TEST_transfertPickDestinataire( "dest-uuid" );
        return TEST.wait();
    } ).then( function () {
        let _fb = document.querySelector( "body > .popup .stuffs-transfer-popup .stuffs-transfer-feedback" );
        TEST.ASSERT.notNull( _fb, "Le feedback s'affiche après le choix" );
        if ( _fb ) {
            TEST.ASSERT.ok( _fb.textContent.indexOf( "Soléane" ) !== -1 && _fb.textContent.indexOf( "Vendredi" ) === -1 && _fb.textContent.indexOf( "dest-uuid" ) === -1, "Le feedback annonce le nom seul (ni groupe ni uuid), obtenu : " + _fb.textContent );
            TEST.ASSERT.equal( _fb.getAttribute( "data-ok" ), "1", "Résolution ok (data-ok=1)" );
        }
        TEST.ASSERT.isNull( document.querySelector( "body > .popup .stuffs-transfer-popup [data-name='transfer-to']" ), "Plus de saisie manuelle lien/uuid dans la popup" );
        let _valid = document.querySelector( "body > .popup .stuffs-transfer-popup .popup-up-valid" );
        TEST.ASSERT.notNull( _valid, "Le bouton Valider existe" );
        if ( _valid ) { _valid.click(); }
        return TEST.wait();
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.equal( _stub.calls.length, 1, "Le transfert part depuis le choix de la liste, appels : " + _stub.calls.length );
        if ( _stub.calls.length ) {
            TEST.ASSERT.equal( _stub.calls[ 0 ].to_uuid, "dest-uuid", "L'uuid du destinataire vient de la liste" );
            TEST.ASSERT.equal( _stub.calls[ 0 ].data.value, "Dague", "L'entrée transférée porte le bon objet" );
        }
        TEST.ASSERT.isNull( document.querySelector( "body > .popup" ), "La popup est fermée après Valider" );
        return TEST.withCleanup( TEST.wait(), function () { _stub.restore(); } );
    } );
} );
