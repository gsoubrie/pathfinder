"use strict";
/**
 * [LOOT] parcours indépendant (RESET) : le loot reçu de l'admin (PNJ/coffre
 * à fouiller) apparaît en tête de l'onglet Notes et se fouille AU CHOIX,
 * avec garde-fou d'encombrement.
 *  1. Page vide : aucune section loot, domaine vide.
 *  2. Réception (save.loot) : carte rendue — lignes cochables, case argent,
 *     détail des jets, boutons « Prendre la sélection » / « Terminer la fouille ».
 *  3. Prise au choix par gestes réels : objet au sac à dos (qty), argent à la
 *     bourse (journal « Fouille : … »), ligne marquée « pris », save.
 *  4. Garde-fou d'encombrement : sac presque plein, la prise est refusée
 *     (rien ne bouge, message « Trop lourd » affiché sur la carte).
 *  5. « Terminer la fouille » : pilule « fouillé », plus de boutons ni cases.
 *  6. Save → load en mémoire : loot restauré (taken / coins_taken / found).
 *  7. Bouton 🔄 (stub Firestore) : fusion de save.loot — même uuid = version
 *     serveur, orphelin local conservé, feedback (count + conservés).
 */

function TEST_lootPane() {
    return document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.NotesWindow.NAME + "']" );
}

function TEST_lootEntryGobelin() {
    return {
        "uuid"        : "loot__test1",
        "name"        : "Gobelin",
        "lines"       : [
            { "item": "Potion de guérison mineure", "qty": 2, "taken": false },
            { "item": "Épée longue", "qty": 1, "taken": false }
        ],
        "coins"       : { "pp": 0, "po": 0, "pa": 3, "pc": 10 },
        "coins_taken" : false,
        "note"        : "aussi une clé rouillée",
        "rolls"       : [ "3d6 « pa » → 3" ],
        "found"       : false
    };
}

function TEST_lootEntryCoffre() {
    return {
        "uuid"        : "loot__test2",
        "name"        : "Coffre lourd",
        "lines"       : [ { "item": "Cotte de mailles", "qty": 2, "taken": false } ],
        "coins"       : { "pp": 0, "po": 0, "pa": 0, "pc": 0 },
        "coins_taken" : false,
        "note"        : "",
        "rolls"       : [],
        "found"       : false
    };
}

function TEST_injectLoot( entries ) {
    let _character = CONTROLLER.Character.current_character;
    _character.getLoot().updateData( entries );
    _character.doActionAfter( "event__loot__reloaded", { "param__loot__status": "ok", "param__loot__count": entries.length, "param__loot__kept": 0 } );
}

TEST.RUNNER.register( "[LOOT] page vide = aucune section loot, domaine vide", function () {
    TEST.RESET.sheet();
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.NotesWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        TEST.ASSERT.equal( _character.getLoot().getSize(), 0, "Le domaine loot devrait etre vide, obtenu : " + _character.getLoot().getSize() );
        let _section   = TEST_lootPane().querySelector( ".notes-loot-section" );
        TEST.ASSERT.notNull( _section, "La section loot devrait exister dans la fenêtre" );
        TEST.ASSERT.ok( _section && _section.classList.contains( "hidden" ), "La section loot devrait etre masquée sans loot ni feedback" );
    } );
} );

TEST.RUNNER.register( "[LOOT] réception = carte rendue (lignes cochables, argent, jets, boutons)", function () {
    TEST.RESET.sheet();
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.NotesWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        TEST_injectLoot( [ TEST_lootEntryGobelin() ] );
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        TEST.ASSERT.equal( _character.getLoot().getSize(), 1, "Le domaine loot devrait porter l'entrée, obtenu : " + _character.getLoot().getSize() );
        let _section   = TEST_lootPane().querySelector( ".notes-loot-section" );
        TEST.ASSERT.ok( !_section.classList.contains( "hidden" ), "La section loot devrait etre visible" );
        TEST.ASSERT.equal( _section.querySelector( ".notes-loot-title" ).textContent.indexOf( "Loot à fouiller (1)" ) !== -1, true, "Le titre devrait porter le compte, obtenu : " + _section.querySelector( ".notes-loot-title" ).textContent );
        let _card      = _section.querySelector( ".notes-loot-card[data-uuid='loot__test1']" );
        TEST.ASSERT.notNull( _card, "La carte du loot devrait etre rendue avec son data-uuid" );
        if ( !_card ) {
            return;
        }
        TEST.ASSERT.equal( _card.querySelector( ".notes-loot-card-name" ).textContent, "Loot — Gobelin", "Le nom de la carte" );
        TEST.ASSERT.equal( _card.querySelector( ".notes-loot-card-note" ).textContent, "aussi une clé rouillée", "La note du template" );
        TEST.ASSERT.equal( _card.querySelector( ".notes-loot-roll" ).textContent, "3d6 « pa » → 3", "Le détail du jet devrait etre affiché" );
        TEST.ASSERT.equal( _card.querySelectorAll( ".notes-loot-line input[type='checkbox']" ).length, 3, "3 cases : 2 lignes + l'argent, obtenu : " + _card.querySelectorAll( ".notes-loot-line input[type='checkbox']" ).length );
        TEST.ASSERT.equal( _card.querySelector( "input[data-line='0']" ).closest( ".notes-loot-line" ).textContent, "2× Potion de guérison mineure", "Le texte de la ligne 0" );
        TEST.ASSERT.equal( _card.querySelector( "input[data-line='coins']" ).closest( ".notes-loot-line" ).textContent, "Argent : 3 pa 10 pc", "Le texte de la ligne argent, obtenu : " + _card.querySelector( "input[data-line='coins']" ).closest( ".notes-loot-line" ).textContent );
        TEST.ASSERT.notNull( _card.querySelector( ".notes-loot-take" ), "Le bouton « Prendre la sélection » devrait etre rendu" );
        TEST.ASSERT.notNull( _card.querySelector( ".notes-loot-finish" ), "Le bouton « Terminer la fouille » devrait etre rendu" );
    } );
} );

TEST.RUNNER.register( "[LOOT] prise au choix = objet au sac à dos, argent à la bourse, ligne « pris », save", function () {
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.NotesWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _card = TEST_lootPane().querySelector( ".notes-loot-card[data-uuid='loot__test1']" );
        _card.querySelector( "input[data-line='0']" ).click();
        _card.querySelector( "input[data-line='coins']" ).click();
        _card.querySelector( ".notes-loot-take" ).click();
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        let _entry     = _character.getLoot().getContentByUUID( "loot__test1" );
        let _stuff     = _character.getStuffs().getContentByUUID( "potion__Potion de guérison mineure" );
        TEST.ASSERT.notNull( _stuff, "La potion devrait etre au sac à dos (kind potion du dataset)" );
        if ( _stuff ) {
            TEST.ASSERT.equal( _stuff.quantity, 2, "Quantité 2, obtenue : " + _stuff.quantity );
            TEST.ASSERT.equal( _stuff.location, "backpack", "La potion part au sac à dos, obtenu : " + _stuff.location );
        }
        TEST.ASSERT.equal( _character.getCoins().getAmount( "equipped", "pa" ), 3, "3 pa à la bourse, obtenu : " + _character.getCoins().getAmount( "equipped", "pa" ) );
        TEST.ASSERT.equal( _character.getCoins().getAmount( "equipped", "pc" ), 10, "10 pc à la bourse, obtenu : " + _character.getCoins().getAmount( "equipped", "pc" ) );
        TEST.ASSERT.equal( _character.getCoins().getJournalEntries().length, 1, "Une ligne de journal, obtenue : " + _character.getCoins().getJournalEntries().length );
        TEST.ASSERT.equal( _character.getCoins().getJournalEntries()[ 0 ].label, "Fouille : Gobelin", "Le journal cite la fouille, obtenu : " + _character.getCoins().getJournalEntries()[ 0 ].label );
        TEST.ASSERT.ok( _entry.isLineTaken( 0 ), "La ligne 0 devrait etre marquée prise" );
        TEST.ASSERT.ok( _entry.isCoinsTaken(), "L'argent devrait etre marqué pris" );
        TEST.ASSERT.ok( !_entry.isLineTaken( 1 ), "La ligne 1 (épée) ne devrait PAS etre prise (non cochée)" );
        TEST.ASSERT.ok( !_entry.isFound(), "La fouille ne devrait pas etre terminée" );
        let _card = TEST_lootPane().querySelector( ".notes-loot-card[data-uuid='loot__test1']" );
        TEST.ASSERT.ok( _card.querySelector( ".notes-loot-line.taken" ), "La ligne prise devrait porter la classe taken (barrée)" );
        TEST.ASSERT.equal( _card.querySelector( ".notes-loot-line.taken .notes-loot-line-text" ).textContent, "2× Potion de guérison mineure — pris", "Le texte « pris » de la ligne, obtenu : " + _card.querySelector( ".notes-loot-line.taken .notes-loot-line-text" ).textContent );
        TEST.ASSERT.notNull( _card.querySelector( "input[data-line='1']" ), "La ligne 1 devrait rester cochable" );
        TEST.ASSERT.equal( _card.querySelectorAll( ".notes-loot-error" )[ 0 ].textContent, "", "Pas d'erreur d'encombrement, obtenu : " + _card.querySelector( ".notes-loot-error" ).textContent );
        let _saved = _character.getDataToSave();
        TEST.ASSERT.equal( _saved.loot.length, 1, "Le save devrait porter l'entrée de loot" );
        TEST.ASSERT.equal( _saved.loot[ 0 ].lines[ 0 ].taken, true, "Le save marque la ligne prise" );
        TEST.ASSERT.equal( _saved.loot[ 0 ].coins_taken, true, "Le save marque l'argent pris" );
    } );
} );

TEST.RUNNER.register( "[LOOT] garde-fou encombrement = prise refusée, rien ne bouge, message « Trop lourd »", function () {
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.NotesWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        // Sac à dos presque plein : 4 cottes de mailles (encombrement 2 chacune) = 8, max = 10 (FOR 10)
        _character.getStuffs().addStuffQuantity( "armor", "Cotte de mailles", 4, "backpack" );
        _character.getStuffs().pushBulkCounters( _character );
        TEST_injectLoot( [ TEST_lootEntryCoffre() ] );
        return TEST.wait();
    } ).then( function () {
        let _card = TEST_lootPane().querySelector( ".notes-loot-card[data-uuid='loot__test2']" );
        TEST.ASSERT.notNull( _card, "La carte du coffre devrait etre rendue" );
        _card.querySelector( "input[data-line='0']" ).click();
        _card.querySelector( ".notes-loot-take" ).click();
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        let _entry     = _character.getLoot().getContentByUUID( "loot__test2" );
        let _cotte     = _character.getStuffs().getContentByUUID( "armor__Cotte de mailles" );
        TEST.ASSERT.ok( !_entry.isLineTaken( 0 ), "La ligne ne devrait PAS etre marquée prise (refus)" );
        TEST.ASSERT.equal( _cotte.quantity, 4, "Rien n'a bougé au sac à dos (toujours 4), obtenu : " + _cotte.quantity );
        let _card = TEST_lootPane().querySelector( ".notes-loot-card[data-uuid='loot__test2']" );
        let _err  = _card.querySelector( ".notes-loot-error" ).textContent;
        TEST.ASSERT.ok( _err.indexOf( "Trop lourd" ) !== -1, "Le message « Trop lourd » devrait etre affiché, obtenu : " + _err );
        TEST.ASSERT.ok( !_card.querySelector( ".notes-loot-line.taken" ), "Aucune ligne barrée sur la carte refusée" );
        TEST.ASSERT.notNull( _card.querySelector( "input[data-line='0']" ), "La case reste cochable après un refus" );
    } );
} );

TEST.RUNNER.register( "[LOOT] terminer la fouille = pilule « fouillé », plus de boutons ni cases, save found", function () {
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.NotesWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        TEST_lootPane().querySelector( ".notes-loot-card[data-uuid='loot__test1'] .notes-loot-finish" ).click();
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        let _entry     = _character.getLoot().getContentByUUID( "loot__test1" );
        TEST.ASSERT.ok( _entry.isFound(), "L'entrée devrait etre marquée fouillée" );
        let _card = TEST_lootPane().querySelector( ".notes-loot-card[data-uuid='loot__test1']" );
        TEST.ASSERT.ok( _card.classList.contains( "found" ), "La carte devrait porter la classe found" );
        TEST.ASSERT.equal( _card.querySelector( ".notes-loot-pill" ).textContent, "fouillé", "La pilule « fouillé" );
        TEST.ASSERT.isNull( _card.querySelector( ".notes-loot-take" ), "Plus de bouton prendre après la fin" );
        TEST.ASSERT.isNull( _card.querySelector( "input[type='checkbox']" ), "Plus aucune case après la fin (ligne 1 en texte plein)" );
        TEST.ASSERT.equal( _card.querySelectorAll( ".notes-loot-line" )[ 1 ].textContent, "1× Épée longue", "La ligne non prise se lit en texte plein, obtenu : " + _card.querySelectorAll( ".notes-loot-line" )[ 1 ].textContent );
        let _saved = _character.getDataToSave();
        TEST.ASSERT.equal( _saved.loot[ 0 ].found, true, "Le save porte found" );
        TEST.ASSERT.equal( _saved.loot.length, 2, "Le save porte les 2 entrées de loot, obtenu : " + _saved.loot.length );
    } );
} );

TEST.RUNNER.register( "[LOOT] save → load en mémoire restaure le loot (taken / coins_taken / found)", function () {
    let _character = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge" );
    if ( !_character ) {
        return;
    }
    let _saved    = _character.getDataToSave();
    let _reloaded = new CHARACTER.Current();
    _reloaded.updateData( _saved );
    _reloaded.doActionAfter( "event__data_loaded__done", { "param__current_character__object": _reloaded } );
    let _loot     = _reloaded.getLoot();
    TEST.ASSERT.equal( _loot.getSize(), 2, "Les 2 entrées devraient etre relues, obtenu : " + _loot.getSize() );
    let _gobelin  = _loot.getContentByUUID( "loot__test1" );
    TEST.ASSERT.notNull( _gobelin, "L'entrée Gobelin devrait etre relue" );
    if ( _gobelin ) {
        TEST.ASSERT.ok( _gobelin.isFound(), "found relu" );
        TEST.ASSERT.ok( _gobelin.isLineTaken( 0 ), "ligne 0 prise relue" );
        TEST.ASSERT.ok( !_gobelin.isLineTaken( 1 ), "ligne 1 non prise relue" );
        TEST.ASSERT.ok( _gobelin.isCoinsTaken(), "argent pris relu" );
        TEST.ASSERT.equal( _gobelin.getCoins().pa, 3, "Les pièces relues, obtenu : " + _gobelin.getCoins().pa );
        TEST.ASSERT.equal( _gobelin.getRolls()[ 0 ], "3d6 « pa » → 3", "Le détail du jet relu" );
    }
    let _coffre = _loot.getContentByUUID( "loot__test2" );
    TEST.ASSERT.notNull( _coffre, "L'entrée Coffre devrait etre relue" );
    if ( _coffre ) {
        TEST.ASSERT.ok( !_coffre.isFound() && !_coffre.isLineTaken( 0 ), "Le coffre reste à fouiller après relecture" );
    }
} );

TEST.RUNNER.register( "[LOOT] bouton 🔄 fusionne save.loot avec le local (même uuid = version serveur, orphelin conservé)", function () {
    let _store   = {};
    let _restore = TEST_stubRemoteSave( _store, { "uid": "test-uid" } );
    TEST.RESET.sheet();
    let _uuid    = CONTROLLER.Character.current_character.getUUID();
    // Local : test1 déjà fouillé/pris, test2 orphelin (absent du serveur)
    let _local_gobelin         = TEST_lootEntryGobelin();
    _local_gobelin.lines[ 0 ].taken = true;
    _local_gobelin.coins_taken = true;
    _local_gobelin.found       = true;
    TEST_injectLoot( [ _local_gobelin, TEST_lootEntryCoffre() ] );
    // Serveur : test1 en version fraîche (pas fouillé) + une nouvelle entrée
    let _remote_gobelin        = TEST_lootEntryGobelin();
    _remote_gobelin.note       = "version serveur";
    let _remote_new            = TEST_lootEntryCoffre();
    _remote_new.uuid           = "loot__remote3";
    _remote_new.name           = "Squelette";
    _store[ _uuid ] = { "save": { "loot": [ _remote_gobelin, _remote_new ] }, "name": _uuid, "owner": "test-uid" };
    let _promise = TEST.clickTab( ".character-sheet-windows", CHARACTER.NotesWindow.NAME ).then( function () {
        TEST.ASSERT.notNull( TEST_lootPane().querySelector( ".notes-reload-remote" ), "Le bouton 🔄 devrait etre rendu (stub Firestore)" );
        TEST_lootPane().querySelector( ".notes-reload-remote" ).click();
        return TEST.wait( 150 );
    } ).then( function () {
        let _loot = CONTROLLER.Character.current_character.getLoot();
        TEST.ASSERT.equal( _loot.getSize(), 3, "3 entrées après fusion (serveur 2 + orphelin 1), obtenu : " + _loot.getSize() );
        let _conflict = _loot.getContentByUUID( "loot__test1" );
        TEST.ASSERT.notNull( _conflict, "L'entrée distante devrait etre posée" );
        if ( _conflict ) {
            TEST.ASSERT.ok( !_conflict.isFound(), "Sur un même uuid le serveur gagne (found retombe à false)" );
            TEST.ASSERT.equal( _conflict.getNote(), "version serveur", "La note serveur gagne, obtenu : " + _conflict.getNote() );
        }
        TEST.ASSERT.notNull( _loot.getContentByUUID( "loot__test2" ), "L'orphelin local devrait etre conservé" );
        TEST.ASSERT.notNull( _loot.getContentByUUID( "loot__remote3" ), "La nouvelle entrée distante devrait etre ajoutée" );
        let _feedback = TEST_lootPane().querySelector( ".notes-loot-feedback" );
        TEST.ASSERT.notNull( _feedback, "Le feedback loot devrait etre affiché" );
        TEST.ASSERT.ok( _feedback && _feedback.textContent.indexOf( "(2)" ) !== -1, "Le feedback cite le nombre d'entrées distantes, obtenu : " + ( _feedback && _feedback.textContent ) );
        TEST.ASSERT.ok( _feedback && _feedback.textContent.indexOf( "1 conservé" ) !== -1, "Le feedback cite l'orphelin conservé, obtenu : " + ( _feedback && _feedback.textContent ) );
        let _saved = CONTROLLER.Character.current_character.getDataToSave();
        TEST.ASSERT.equal( _saved.loot.length, 3, "Le save après fusion porte les 3 entrées" );
    } );
    return TEST.withCleanup( _promise, function () { _restore(); TEST.RESET.sheet(); } );
} );
