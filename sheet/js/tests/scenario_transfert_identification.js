"use strict";
/**
 * [TRANSFERT] don d'un objet « À identifier » : le transfert pousse l'entrée
 * TELLE QUELLE (stuff.getDataToSave()) dans le save.stuffs du destinataire —
 * les flags unidentified / revealed_parts / identify_pending partent avec
 * l'objet, et l'uuid (kind__value__serial) étant conservé, les réponses du MJ
 * (posées côté admin, adressées par uuid, reprises au 🔄 par
 * _applyRemoteIdentifyFlags) continuent de s'appliquer à l'objet transféré,
 * y compris une révélation partielle (revealed_parts = union des runes).
 * Parcours : objet magique non identifié + une rune révélée (partiel) ->
 * « Donner à… » -> choix dans la liste -> Valider ; assertions
 * sur l'entrée poussée (stub), save/load chez le destinataire (nouveau
 * CHARACTER.Current), puis réponse MJ (révélation totale) appliquée par uuid.
 *  2. Blocage : un objet dont l'identification est EN COURS (identify_pending,
 *     demande envoyée au MJ) ne se donne pas — le bouton « Donner à… » n'est
 *     pas rendu dans la popup d'édition et event__stuff__transfer est refusé
 *     (aucun appel remote, l'objet reste, feedback « en cours
 *     d'identification »).
 */

TEST.RUNNER.register( "[TRANSFERT] don d'un objet non identifié (partiel) : flags conservés chez le destinataire, réponse MJ adressée par uuid", function () {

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

        // Objet magique « À identifier » ; le MJ a révélé UNE rune (partiel)
        // (synchro distante = setData des flags, même canal que
        // _applyRemoteIdentifyFlags)
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "weapon", "param__stuff__value": "Dague (Puissance d'arme +1, Enflammée)", "param__stuff__unidentified": true } );
        return TEST.wait();

    } ).then( function () {

        let _st = CONTROLLER.Character.current_character.getStuffs().getContentByUUID( "weapon__Dague (Puissance d'arme +1, Enflammée)" );

        TEST.ASSERT.notNull( _st, "L'entrée devrait exister" );
        if ( _st ) {
            _st.setData( "revealed_parts", [ "Puissance d'arme +1" ] );
            TEST.ASSERT.ok( _st.isUnidentified(), "Non identifié" );
            TEST.ASSERT.equal( _st.getDisplayName(), "Dague (Puissance d'arme +1, …)", "Affichage partiel, obtenu : " + _st.getDisplayName() );
        }
        TEST_transfertOpenEditPopup( "weapon", "Dague (Puissance d'arme +1, Enflammée)" );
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

        TEST_transfertPickDestinataire( "dest-uuid" );
        return TEST.wait();

    } ).then( function () {

        let _valid = document.querySelector( "body > .popup .stuffs-transfer-popup .popup-up-valid" );
        if ( _valid ) { _valid.click(); }
        return TEST.wait();

    } ).then( function () {

        return TEST.wait();

    } ).then( function () {

        // Ce qui a été poussé chez le destinataire garde les flags
        TEST.ASSERT.equal( _stub.calls.length, 1, "Un transfert est parti, appels : " + _stub.calls.length );
        let _data = _stub.calls.length ? _stub.calls[ 0 ].data : null;
        TEST.ASSERT.equal( _data ? _data.unidentified : null, true, "L'entrée poussée chez le destinataire garde unidentified=true" );
        TEST.ASSERT.equal( _data ? JSON.stringify( _data.revealed_parts ) : null, JSON.stringify( [ "Puissance d'arme +1" ] ), "revealed_parts (partiel) conservé dans le transfert" );
        TEST.ASSERT.isNull( CONTROLLER.Character.current_character.getStuffs().getStuffByAddress( "weapon", "Dague (Puissance d'arme +1, Enflammée)", null ), "L'objet a quitté le donneur" );

        // Chez le destinataire : save/load de l'entrée poussée (même uuid)
        let _dest = new CHARACTER.Current();
        _dest.updateData( { "stuffs": [ _data ] } );
        _dest.doActionAfter( "event__data_loaded__done", { "param__current_character__object": _dest } );
        let _dst = _dest.getStuffs().getContentByUUID( "weapon__Dague (Puissance d'arme +1, Enflammée)" );
        TEST.ASSERT.notNull( _dst, "L'entrée transférée est relue chez le destinataire (même uuid)" );
        if ( _dst ) {
            TEST.ASSERT.ok( _dst.isUnidentified(), "Toujours « À identifier » chez le destinataire" );
            TEST.ASSERT.equal( _dst.getDisplayName(), "Dague (Puissance d'arme +1, …)", "Nom partiel conservé au load, obtenu : " + _dst.getDisplayName() );
        }

        // Le processus d'identification continue : une réponse du MJ (flags posés
        // côté admin, adressés par uuid) s'applique à l'objet transféré — ici
        // révélation TOTALE des 2 runes
        let _changed = _dest._applyRemoteIdentifyFlags( [ { "kind": "weapon", "value": "Dague (Puissance d'arme +1, Enflammée)", "serial": null, "unidentified": false, "revealed_parts": [ "Puissance d'arme +1", "Enflammée" ], "identify_pending": false } ] );
        TEST.ASSERT.equal( _changed.length, 1, "La réponse MJ est appliquée à l'objet transféré, modifiées : " + _changed.length );
        if ( _dst ) {
            TEST.ASSERT.ok( !_dst.isUnidentified(), "Objet révélé chez le destinataire après la réponse MJ" );
            TEST.ASSERT.equal( _dst.getDisplayName(), "Dague (Puissance d'arme +1, Enflammée)", "Nom complet après révélation totale, obtenu : " + _dst.getDisplayName() );
        }
        return TEST.withCleanup( TEST.wait(), function () { _stub.restore(); } );

    } );
} );

TEST.RUNNER.register( "[TRANSFERT] identification en cours = don bloqué : pas de bouton, event__stuff__transfer refusé", function () {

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
        "groups": [ { "name": "Vendredi", "character_ids": [ "dest-uuid", "donneur-uuid" ] } ]
    } );

    return TEST.clickTab( ".character-sheet-windows", CHARACTER.StuffsWindow.NAME ).then( function () {

        return TEST.wait();

    } ).then( function () {

        // Objet « À identifier » avec une demande EN COURS (identify_pending)
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "weapon", "param__stuff__value": "Dague (Puissance d'arme +1)", "param__stuff__unidentified": true } );
        return TEST.wait();

    } ).then( function () {

        let _st = CONTROLLER.Character.current_character.getStuffs().getContentByUUID( "weapon__Dague (Puissance d'arme +1)" );
        TEST.ASSERT.notNull( _st, "L'entrée devrait exister" );
        if ( _st ) {
            _st.setData( "identify_pending", true );
            TEST.ASSERT.ok( _st.isIdentifyPending(), "Demande en attente posée" );
        }
        TEST_transfertOpenEditPopup( "weapon", "Dague (Puissance d'arme +1)" );
        return TEST.wait();

    } ).then( function () {

        let _popup = document.querySelector( "body > .popup .stuffs-edit-popup" );
        TEST.ASSERT.notNull( _popup, "La popup d'édition s'ouvre" );
        TEST.ASSERT.isNull( _popup ? _popup.querySelector( ".stuffs-edit-popup-transfer-button" ) : null, "Pas de bouton « Donner à… » tant que l'identification est en cours" );

        // Défense en profondeur : l'événement direct est refusé aussi
        CONTROLLER.Character.current_character.doActionAfter( "event__stuff__transfer", { "param__stuff__kind": "weapon", "param__stuff__value": "Dague (Puissance d'arme +1)", "param__stuff__serial": "", "param__stuff__to_uuid": "dest-uuid", "param__stuff__to_name": "Soléane" } );
        return TEST.wait();

    } ).then( function () {

        return TEST.wait();

    } ).then( function () {

        TEST.ASSERT.equal( _stub.calls.length, 0, "Aucun transfert ne part, appels : " + _stub.calls.length );
        TEST.ASSERT.notNull( CONTROLLER.Character.current_character.getStuffs().getStuffByAddress( "weapon", "Dague (Puissance d'arme +1)", null ), "L'objet reste chez le donneur" );
        let _wfb = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-transfer-feedback" );
        TEST.ASSERT.notNull( _wfb, "Le feedback de transfert s'affiche dans l'onglet" );
        if ( _wfb ) {
            TEST.ASSERT.ok( _wfb.textContent.indexOf( "identification" ) !== -1, "Le feedback explique le blocage (identification en cours), obtenu : " + _wfb.textContent );
            TEST.ASSERT.equal( _wfb.getAttribute( "data-ok" ), "0", "data-ok=0 sur le refus" );
        }
        let _cancel = document.querySelector( "body > .popup .stuffs-edit-popup .popup-up-cancel" );
        if ( _cancel ) { _cancel.click(); }
        return TEST.wait();

    } ).then( function () {

        // Un objet SANS identification en cours garde son bouton « Donner à… »
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "weapon", "param__stuff__value": "Dague" } );
        return TEST.wait();

    } ).then( function () {

        TEST_transfertOpenEditPopup( "weapon", "Dague" );
        return TEST.wait();

    } ).then( function () {

        let _popup = document.querySelector( "body > .popup .stuffs-edit-popup" );
        let _btn   = _popup ? _popup.querySelector( ".stuffs-edit-popup-transfer-button" ) : null;
        TEST.ASSERT.notNull( _btn, "Le bouton « Donner à… » existe pour un objet sans identification en cours" );
        let _cancel = document.querySelector( "body > .popup .stuffs-edit-popup .popup-up-cancel" );
        if ( _cancel ) { _cancel.click(); }
        return TEST.withCleanup( TEST.wait(), function () { _stub.restore(); } );

    } );
} );
