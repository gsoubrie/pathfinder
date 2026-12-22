"use strict";
/**
 * [TRANSFERT] le don « Donner à… » passe par le LOOT du destinataire (plus
 * de pose directe dans save.stuffs, invisible sans F5) :
 *  1. L'entrée construite par REMOTE.Save.buildTransferLootEntry porte une
 *     seule ligne avec l'objet ENTIER (champ "stuff" = son save complet) ;
 *     reçue, elle rend une carte « Loot — Don de <donneur> » dans l'onglet
 *     Notifications. Prise (« Tout ») : l'objet arrive TEL QUEL au sac à dos
 *     (commentaire, PV, caractéristiques, état d'identification conservés,
 *     jamais ré-équipé), la ligne passe à 0 restant.
 *  2. Refus : la croix ✕ « tout nettoyer » vide le loot, rien n'entre au sac.
 *  3. Listener temps réel (REMOTE.Save.listenDoc, posé au boot par le
 *     contrôleur) : notifyRemoteDocChanged ne déclenche le 🔄 que si le doc
 *     distant apporte un uuid de loot/note INCONNU localement — le don arrive
 *     bien sans F5, et un push local ne relit rien (pas d'écrasement d'une
 *     édition locale non sauvegardée).
 */

function TEST_transfertStuffData() {
    return {
        "kind"            : "weapon",
        "value"           : "Épée longue",
        "quantity"        : 1,
        "serial"          : 2,
        "location"        : "equipped",
        "place"           : null,
        "comment"         : "héritage du père",
        "characteristics" : { "Dégâts": "1d8+2", "PV": "10" },
        "slot"            : "hand",
        "current_hp"      : 3,
        "unidentified"    : false,
        "revealed_parts"  : [],
        "identify_pending": false
    };
}

TEST.RUNNER.register( "[TRANSFERT] don reçu = carte loot « Don de … », prise → objet tel quel au sac", function () {
    TEST.RESET.sheet();
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.NotificationsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _stuff_data = TEST_transfertStuffData();
        let _entry      = REMOTE.Save.buildTransferLootEntry( _stuff_data, "Arkus" );
        TEST.ASSERT.ok( _entry.uuid.indexOf( "loot__transfer__" ) === 0, "L'uuid du don devrait être préfixé loot__transfer__, obtenu : " + _entry.uuid );
        TEST.ASSERT.equal( _entry.name, "Don de Arkus", "Le nom de l'entrée porte le donneur, obtenu : " + _entry.name );
        TEST.ASSERT.equal( _entry.lines.length, 1, "Une seule ligne pour un don" );
        TEST.ASSERT.equal( _entry.lines[ 0 ].item, "Épée longue", "La ligne porte le nom de l'objet" );
        TEST.ASSERT.equal( _entry.lines[ 0 ].qty, 1, "La quantité reprise du save de l'objet" );
        TEST.ASSERT.ok( _entry.lines[ 0 ].stuff === _stuff_data, "La ligne porte le save COMPLET de l'objet (champ stuff)" );
        TEST.ASSERT.equal( _entry.coins.pc, 0, "Pas d'argent dans un don" );
        TEST.ASSERT.equal( _entry.comment, "Donné par Arkus", "Le commentaire porte le donneur, obtenu : " + _entry.comment );
        TEST_injectLoot( [ _entry ] );
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        TEST.ASSERT.equal( _character.getLoot().getSize(), 1, "Le don devrait arriver dans le domaine loot, obtenu : " + _character.getLoot().getSize() );
        let _entry     = _character.getLoot().getContent( 0 );
        TEST.ASSERT.ok( _entry.getLineStuff( 0 ), "La ligne relue porte toujours le stuff" );
        TEST.ASSERT.equal( _entry.getLineStuff( 0 ).comment, "héritage du père", "Le stuff conservé après relecture, obtenu : " + ( _entry.getLineStuff( 0 ) ? _entry.getLineStuff( 0 ).comment : "null" ) );
        let _card      = TEST_lootPane().querySelector( ".notes-loot-card[data-uuid='" + _entry.getUUID() + "']" );
        TEST.ASSERT.notNull( _card, "La carte du don devrait etre rendue" );
        if ( !_card ) {
            return;
        }
        TEST.ASSERT.equal( _card.querySelector( ".notes-loot-card-name" ).textContent, "Loot — Don de Arkus", "Le titre de la carte, obtenu : " + _card.querySelector( ".notes-loot-card-name" ).textContent );
        let _line = TEST_lootLine( _card, 0 );
        TEST.ASSERT.equal( _line.querySelector( ".notes-loot-line-text" ).textContent, "1× Épée longue", "Le texte de la ligne, obtenu : " + _line.querySelector( ".notes-loot-line-text" ).textContent );
        TEST.ASSERT.equal( _line.querySelectorAll( ".notes-loot-take-btn" ).length, 1, "Un seul bouton sur 1×" );
        _line.querySelector( ".notes-loot-take-btn.all" ).click();
        return TEST.wait( 150 );
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        let _entry     = _character.getLoot().getContent( 0 );
        let _stuff     = TEST_findStuff( "Épée longue" );
        TEST.ASSERT.notNull( _stuff, "L'objet donné devrait etre au sac après la prise" );
        if ( _stuff ) {
            TEST.ASSERT.equal( _stuff.location, STUFF.DEFAULT_LOCATION, "Au sac à dos, jamais équipé à la réception, obtenu : " + _stuff.location );
            TEST.ASSERT.equal( _stuff.slot, null, "Le slot n'est pas repris (objet non équipé)" );
            TEST.ASSERT.equal( _stuff.comment, "héritage du père", "Le commentaire de l'objet est conservé, obtenu : " + _stuff.comment );
            TEST.ASSERT.equal( _stuff.getMaxHp(), 10, "La durabilité max de l'objet est conservée, obtenue : " + _stuff.getMaxHp() );
            TEST.ASSERT.equal( _stuff.getCurrentHp(), 3, "Les PV actuels sont conservés, obtenus : " + _stuff.getCurrentHp() );
            TEST.ASSERT.equal( _stuff.getCharacteristicValue( "Dégâts" ), "1d8+2", "Les caractéristiques sont conservées" );
            TEST.ASSERT.equal( _stuff.unidentified, false, "L'état identifié/non identifié est conservé" );
            TEST.ASSERT.equal( _stuff.isIdentifyPending(), false, "Pas d'identification en cours" );
            TEST.ASSERT.equal( _stuff.serial, null, "Premier exemplaire = entrée canonique (serial null), obtenu : " + _stuff.serial );
        }
        TEST.ASSERT.equal( _entry.getLineRemaining( 0 ), 0, "La ligne est vidée à la prise, restante : " + _entry.getLineRemaining( 0 ) );
        let _saved = _character.getDataToSave();
        TEST.ASSERT.equal( _saved.loot[ 0 ].lines[ 0 ].qty, 0, "Le save porte la ligne à 0" );
        TEST.ASSERT.equal( _saved.loot[ 0 ].lines[ 0 ].stuff.value, "Épée longue", "Le stuff reste porté par la ligne dans le save" );
        // Un SECOND don de la même épée : exemplaire distinct, serial frais
        let _entry2 = REMOTE.Save.buildTransferLootEntry( TEST_transfertStuffData(), "Arkus" );
        TEST_injectLoot( [ _entry2 ] );
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        TEST.ASSERT.equal( _character.getLoot().getSize(), 2, "Le second don est arrivé, obtenu : " + _character.getLoot().getSize() );
        let _entry2 = _character.getLoot().getContent( 1 );
        let _card   = TEST_lootPane().querySelector( ".notes-loot-card[data-uuid='" + _entry2.getUUID() + "']" );
        TEST.ASSERT.notNull( _card, "La carte du second don devrait etre rendue" );
        if ( !_card ) {
            return;
        }
        TEST_lootLine( _card, 0 ).querySelector( ".notes-loot-take-btn.all" ).click();
        return TEST.wait( 150 );
    } ).then( function () {
        let _stuffs  = CONTROLLER.Character.current_character.getStuffs();
        let _epees   = [];
        for ( let i = 0, _size_i = _stuffs.getSize(); i < _size_i; i++ ) {
            let _st = _stuffs.getContent( i );
            if ( _st.value === "Épée longue" ) {
                _epees.push( _st );
            }
        }
        TEST.ASSERT.equal( _epees.length, 2, "Deux épées longues distinctes au sac, obtenues : " + _epees.length );
        if ( _epees.length === 2 ) {
            TEST.ASSERT.ok( _epees[ 0 ].serial !== _epees[ 1 ].serial, "Deux serials distincts, obtenus : " + _epees[ 0 ].serial + " / " + _epees[ 1 ].serial );
            TEST.ASSERT.ok( _epees[ 1 ].serial !== null, "Le doublon porte un serial frais, obtenu : " + _epees[ 1 ].serial );
        }
    } );
} );

TEST.RUNNER.register( "[TRANSFERT] refus du don = croix ✕ « tout nettoyer », rien au sac", function () {
    TEST.RESET.sheet();
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.NotificationsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _entry = REMOTE.Save.buildTransferLootEntry( {
            "kind"           : "weapon",
            "value"          : "Dague",
            "quantity"       : 1,
            "serial"         : 7,
            "location"       : "backpack",
            "place"          : null,
            "comment"        : null,
            "characteristics": null,
            "slot"           : null,
            "current_hp"     : null,
            "unidentified"   : false,
            "revealed_parts" : [],
            "identify_pending": false
        }, "Milo" );
        TEST_injectLoot( [ _entry ] );
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        TEST.ASSERT.equal( _character.getLoot().getSize(), 1, "Le don est arrivé, obtenu : " + _character.getLoot().getSize() );
        let _clean     = TEST_lootPane().querySelector( ".notes-loot-clean" );
        TEST.ASSERT.notNull( _clean, "La croix ✕ « tout nettoyer » devrait etre rendue" );
        _clean.click();
        return TEST.wait( 200 );
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        TEST.ASSERT.equal( _character.getLoot().getSize(), 0, "Le loot devrait etre vidé, obtenu : " + _character.getLoot().getSize() );
        TEST.ASSERT.isNull( TEST_findStuff( "Dague" ), "Rien n'est entré au sac : le don est refusé" );
        TEST.ASSERT.equal( _character.getDataToSave().loot.length, 0, "Le save local porte loot vide" );
    } );
} );

TEST.RUNNER.register( "[TRANSFERT] listener doc : notifyRemoteDocChanged ne relit que du nouveau (don arrivé sans F5)", function () {
    let _store        = {};
    let _restore      = TEST_stubRemoteSave( _store, { "uid": "test-uid" }, {} );
    let _orig_list    = REMOTE.Save.listSharedNotes;
    let _orig_groups  = REMOTE.Save.fetchAdminGroups;
    let _reloads      = 0;
    REMOTE.Save.listSharedNotes  = function () { return Promise.resolve( [] ); };
    REMOTE.Save.fetchAdminGroups = function () { return Promise.resolve( [] ); };
    let _promise      = Promise.resolve().then( function () {
        TEST.RESET.sheet();
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.NotificationsWindow.NAME );
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _character  = CONTROLLER.Character.current_character;
        let _uuid       = _character.getUUID();
        _store[ _uuid ] = { "save": { "loot": [], "notes": [] }, "name": _uuid, "owner": "test-uid" };
        let _orig_do    = _character.doActionAfter;
        _character.doActionAfter = function ( event_name, params ) {
            if ( event_name === "event__notes__reload_remote" ) {
                _reloads++;
            }
            return _orig_do.call( _character, event_name, params );
        };
        // Doc sans nouveauté (ex. notre propre push) : aucun 🔄, l'édition
        // locale non sauvegardée n'est pas écrasée
        _character.notifyRemoteDocChanged( { "save": { "loot": [], "notes": [] } } );
        TEST.ASSERT.equal( _reloads, 0, "Pas de relecture quand rien n'est nouveau, relectures : " + _reloads );
        // Un don arrive côté serveur : uuid de loot inconnu localement
        let _entry = REMOTE.Save.buildTransferLootEntry( {
            "kind"           : "weapon",
            "value"          : "Dague",
            "quantity"       : 1,
            "serial"         : 7,
            "location"       : "backpack",
            "place"          : null,
            "comment"        : null,
            "characteristics": null,
            "slot"           : null,
            "current_hp"     : null,
            "unidentified"   : true,
            "revealed_parts" : [ "Dégâts" ],
            "identify_pending": false
        }, "Milo" );
        _store[ _uuid ].save.loot.push( _entry );
        _character.notifyRemoteDocChanged( { "save": { "loot": _store[ _uuid ].save.loot, "notes": [] } } );
        return TEST.wait( 200 ).then( function () {
            TEST.ASSERT.equal( _reloads, 1, "Une relecture déclenchée par le don arrivé, relectures : " + _reloads );
            TEST.ASSERT.equal( _character.getLoot().getSize(), 1, "Le don est arrivé dans le loot sans F5, obtenu : " + _character.getLoot().getSize() );
            let _loot_entry = _character.getLoot().getContent( 0 );
            TEST.ASSERT.ok( _loot_entry.getLineStuff( 0 ), "La ligne relue depuis le serveur porte toujours le stuff" );
            TEST.ASSERT.equal( _loot_entry.getLineStuff( 0 ).value, "Dague", "Le stuff du don est « Dague »" );
            TEST.ASSERT.equal( _loot_entry.getLineStuff( 0 ).unidentified, true, "L'état non identifié du don est conservé" );
            // Le même doc notifié une seconde fois ne relit rien (uuid connu)
            _character.notifyRemoteDocChanged( { "save": { "loot": _store[ _uuid ].save.loot, "notes": [] } } );
            return TEST.wait( 150 ).then( function () {
                TEST.ASSERT.equal( _reloads, 1, "Pas de seconde relecture pour un doc déjà connu, relectures : " + _reloads );
                TEST.ASSERT.equal( typeof REMOTE.Save.listenDoc, "function", "listenDoc exposé (souscription posée au boot par le contrôleur)" );
            } );
        } );
    } );
    return TEST.withCleanup( _promise, function () {
        _restore();
        REMOTE.Save.listSharedNotes  = _orig_list;
        REMOTE.Save.fetchAdminGroups = _orig_groups;
        TEST.RESET.sheet();
    } );
} );
