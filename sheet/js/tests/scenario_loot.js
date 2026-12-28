"use strict";
/**
 * [LOOT] parcours indépendant (RESET) : le loot reçu de l'admin (PNJ/coffre)
 * apparaît dans l'onglet Notifications et se ramasse LIGNE PAR LIGNE (bouton
 * « Tout » + raccourcis 1/2/½/⅓/1/N), en groupe via le claim serveur
 * (collection loot_claims, transaction) : « déjà pris par xxx » si un autre
 * membre est passé avant.
 *  1. Page vide : aucune section loot, domaine vide.
 *  2. Réception : carte avec boutons Tout + raccourcis, croix ✕ en tête,
 *     plus de cases ni de « Prendre la sélection » / « Terminer la fouille ».
 *  3. Prise partielle hors ligne (pas de Firestore) : ½ sur 10× Flèche puis
 *     Tout → sac à dos, restante qui diminue, ligne « pris » à 0, save.
 *  4. Argent : raccourci ½ → bourse partielle, journal « Fouille : … »,
 *     restante affichée « (sur total) ».
 *  5. Garde-fou encombrement : le claim serveur n'est MÊME PAS appelé,
 *     message « Trop lourd », rien ne bouge.
 *  6. Claim serveur (stub) : ligne déjà claimée par Milo affichée « pris par
 *     Milo » ; clic sur une ligne passée entre-temps → « Déjà pris par Milo »,
 *     rien ne bouge ; une autre ligne → pris, au sac.
 *  7. 🔄 de la section : fusion save.loot (serveur gagne sur même uuid,
 *     orphelin conservé) + claims lus → « pris par Milo » (classe taken).
 *  8. ✕ tout nettoyer : domaine vidé, save poussé (loot vide côté serveur),
 *     feedback « Loot nettoyé. »
 *  9. Save → load : qty restante / qty_total / coins restants relus ; vieux
 *     format (taken / coins_taken) relu à 0 restant.
 *  10-11. Moteur de tirage + formulaire guidé (fonctions pures, inchangés).
 *  12. Nom joueur figé à l'envoi = nom du lot (repli template) + provenance
 *     éventuelle, sur la carte, les objets et les journaux ; ancien format
 *     sans display_name et dons entre joueurs inchangés.
 *  13-15. Prix défini au template (suffixe « [15 po] ») : parse/génération/
 *     round-trip/badges/tirage, prix posé sur l'objet à la prise (save,
 *     relecture, empilement dernière prise, jamais affiché sur la feuille),
 *     Fin du rêve : conversion au prix du template qui prime sur le dataset.
 */

function TEST_lootPane() {
    return document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.NotificationsWindow.NAME + "']" );
}

function TEST_lootEntryGobelin() {
    return {
        "uuid"        : "loot__test1",
        "name"        : "Gobelin",
        "lines"       : [
            { "item": "Potion de guérison mineure", "qty": 2, "qty_total": 2 },
            { "item": "Épée longue", "qty": 1, "qty_total": 1 },
            { "item": "Flèche", "qty": 10, "qty_total": 10 }
        ],
        "coins"       : { "pp": 0, "po": 0, "pa": 3, "pc": 10 },
        "coins_total" : { "pp": 0, "po": 0, "pa": 3, "pc": 10 },
        "note"        : "aussi une clé rouillée",
        "rolls"       : [ "3d6 « pa » → 3" ],
        "found"       : false
    };
}

function TEST_lootEntryCoffre() {
    return {
        "uuid"        : "loot__test2",
        "name"        : "Coffre lourd",
        "lines"       : [ { "item": "Cotte de mailles", "qty": 2, "qty_total": 2 } ],
        "coins"       : { "pp": 0, "po": 0, "pa": 0, "pc": 0 },
        "coins_total" : { "pp": 0, "po": 0, "pa": 0, "pc": 0 },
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

function TEST_findStuff( value ) {
    let _stuffs = CONTROLLER.Character.current_character.getStuffs();
    for ( let i = 0, _size_i = _stuffs.getSize(); i < _size_i; i++ ) {
        let _stuff = _stuffs.getContent( i );
        if ( _stuff.value === value ) {
            return _stuff;
        }
    }
    return null;
}

function TEST_lootLine( card, index ) {
    return card.querySelectorAll( ".notes-loot-line" )[ index ];
}

TEST.RUNNER.register( "[LOOT] page vide = aucune section loot, domaine vide", function () {
    TEST.RESET.sheet();
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.NotificationsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        TEST.ASSERT.equal( _character.getLoot().getSize(), 0, "Le domaine loot devrait etre vide, obtenu : " + _character.getLoot().getSize() );
        let _section   = TEST_lootPane().querySelector( ".notes-loot-section" );
        TEST.ASSERT.notNull( _section, "La section loot devrait exister dans la fenêtre" );
        TEST.ASSERT.ok( _section && _section.classList.contains( "hidden" ), "La section loot devrait etre masquée sans loot ni feedback" );
    } );
} );

TEST.RUNNER.register( "[LOOT] réception = boutons Tout + raccourcis, croix ✕ en tête, plus de cases", function () {
    TEST.RESET.sheet();
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.NotificationsWindow.NAME ).then( function () {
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
        TEST.ASSERT.notNull( _section.querySelector( ".notes-loot-clean" ), "La croix ✕ « tout nettoyer » devrait etre en tête de section" );
        TEST.ASSERT.isNull( _section.querySelector( ".notes-loot-refresh" ), "Pas de 🔄 dans la section loot (il vit en tête de page)" );
        TEST.ASSERT.isNull( TEST_lootPane().querySelector( ".notif-refresh" ), "Pas de 🔄 en tête sans Firestore configuré" );
        let _card      = _section.querySelector( ".notes-loot-card[data-uuid='loot__test1']" );
        TEST.ASSERT.notNull( _card, "La carte du loot devrait etre rendue avec son data-uuid" );
        if ( !_card ) {
            return;
        }
        TEST.ASSERT.equal( _card.querySelector( ".notes-loot-card-name" ).textContent, "Loot — Gobelin", "Le nom de la carte" );
        TEST.ASSERT.equal( _card.querySelector( ".notes-loot-card-note" ).textContent, "aussi une clé rouillée", "La note du template" );
        // Le calcul des jets (%/dés) n'est PAS affiché au joueur (journal admin seulement)
        TEST.ASSERT.isNull( _card.querySelector( ".notes-loot-rolls" ), "Pas de bloc de jets affiché côté joueur" );
        TEST.ASSERT.isNull( _card.querySelector( ".notes-loot-roll" ), "Aucune ligne de détail de jet côté joueur" );
        TEST.ASSERT.isNull( _card.querySelector( "input[type='checkbox']" ), "Plus aucune case à cocher" );
        TEST.ASSERT.isNull( _card.querySelector( ".notes-loot-take" ), "Plus de bouton « Prendre la sélection »" );
        TEST.ASSERT.isNull( _card.querySelector( ".notes-loot-finish" ), "Plus de bouton « Terminer la fouille »" );
        // ligne 0 : 2× potion -> raccourcis [1] [Tout]
        let _line0 = TEST_lootLine( _card, 0 );
        TEST.ASSERT.equal( _line0.querySelector( ".notes-loot-line-text" ).textContent, "2× Potion de guérison mineure", "Le texte de la ligne 0, obtenu : " + _line0.querySelector( ".notes-loot-line-text" ).textContent );
        TEST.ASSERT.equal( _line0.querySelectorAll( ".notes-loot-take-btn" ).length, 2, "2 boutons sur 2× (1 + Tout), obtenu : " + _line0.querySelectorAll( ".notes-loot-take-btn" ).length );
        // ligne 2 : 10× flèche -> [1] [2] [½] [⅓] [Tout] (pas de 1/N sans claims/recipients)
        let _line2   = TEST_lootLine( _card, 2 );
        let _labels2 = [];
        let _btns2   = _line2.querySelectorAll( ".notes-loot-take-btn" );
        for ( let i = 0; i < _btns2.length; i++ ) {
            _labels2.push( _btns2[ i ].textContent );
        }
        TEST.ASSERT.equal( _labels2.join( "," ), "1,2,½,⅓,Tout", "Les raccourcis de 10×, obtenus : " + _labels2.join( "," ) );
        // ligne 1 : 1× épée -> seul « Tout »
        TEST.ASSERT.equal( TEST_lootLine( _card, 1 ).querySelectorAll( ".notes-loot-take-btn" ).length, 1, "Un seul bouton sur 1×" );
        TEST.ASSERT.equal( TEST_lootLine( _card, 1 ).querySelector( ".notes-loot-take-btn" ).textContent, "Tout", "Le bouton principal s'appelle « Tout », obtenu : " + TEST_lootLine( _card, 1 ).querySelector( ".notes-loot-take-btn" ).textContent );
        // ligne argent : [½] [⅓] [Tout] avec les montants en data-coins
        let _coins_line = TEST_lootLine( _card, 3 );
        TEST.ASSERT.ok( _coins_line.classList.contains( "notes-loot-coins" ), "La 4e ligne est la ligne argent" );
        TEST.ASSERT.equal( _coins_line.querySelector( ".notes-loot-line-text" ).textContent, "Argent : 3 pa 10 pc (sur 3 pa 10 pc)", "Le texte de la ligne argent, obtenu : " + _coins_line.querySelector( ".notes-loot-line-text" ).textContent );
        let _coin_btns = _coins_line.querySelectorAll( ".notes-loot-take-btn" );
        TEST.ASSERT.equal( _coin_btns.length, 3, "3 boutons argent (½, ⅓, Tout), obtenu : " + _coin_btns.length );
        TEST.ASSERT.equal( JSON.parse( _coin_btns[ 0 ].getAttribute( "data-coins" ) ).pa, 1, "Le ½ de 3 pa = 1 pa" );
        TEST.ASSERT.equal( JSON.parse( _coin_btns[ 0 ].getAttribute( "data-coins" ) ).pc, 5, "Le ½ de 10 pc = 5 pc" );
    } );
} );

TEST.RUNNER.register( "[LOOT] prise partielle hors ligne = sac à dos, restante diminuée, « pris » à 0, save", function () {
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.NotificationsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _card = TEST_lootPane().querySelector( ".notes-loot-card[data-uuid='loot__test1']" );
        // ½ sur 10× Flèche (ligne 2)
        TEST_lootLine( _card, 2 ).querySelector( ".notes-loot-take-btn[data-qty='5']:not(.all)" ).click();
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        let _entry     = _character.getLoot().getContentByUUID( "loot__test1" );
        let _fleche    = TEST_findStuff( "Flèche" );
        TEST.ASSERT.notNull( _fleche, "Les flèches devraient etre au sac à dos" );
        if ( _fleche ) {
            TEST.ASSERT.equal( _fleche.quantity, 5, "Quantité 5 au sac, obtenue : " + _fleche.quantity );
            TEST.ASSERT.equal( _fleche.location, "backpack", "Au sac à dos, obtenu : " + _fleche.location );
        }
        TEST.ASSERT.equal( _entry.getLineRemaining( 2 ), 5, "Restante 5 après le ½, obtenue : " + _entry.getLineRemaining( 2 ) );
        TEST.ASSERT.ok( !_entry.isLineTaken( 2 ), "La ligne n'est pas encore « pris »" );
        let _card = TEST_lootPane().querySelector( ".notes-loot-card[data-uuid='loot__test1']" );
        TEST.ASSERT.equal( TEST_lootLine( _card, 2 ).querySelector( ".notes-loot-line-text" ).textContent, "5× Flèche", "Le texte affiche le restant, obtenu : " + TEST_lootLine( _card, 2 ).querySelector( ".notes-loot-line-text" ).textContent );
        TEST.ASSERT.equal( TEST_lootLine( _card, 2 ).querySelector( ".notes-loot-line-text" ).title.indexOf( "10 au total" ) !== -1, true, "L'infobulle cite le total" );
        // L'onglet Équipement suit la prise (event__loot__taken) : la carte Flèche
        // est re-rendue dans le sac à dos avec sa quantité
        let _stuffs_pane  = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "']" );
        let _fleche_entry = _stuffs_pane ? _stuffs_pane.querySelector( ".stuffs-entry[data-value='Flèche']" ) : null;
        TEST.ASSERT.notNull( _fleche_entry, "L'entrée Flèche devrait etre rendue dans l'onglet Équipement après la prise" );
        if ( _fleche_entry ) {
            TEST.ASSERT.equal( _fleche_entry.querySelector( ".stuffs-entry-quantity" ).textContent, "quantité : 5", "Quantité 5 affichée sur la carte, obtenue : " + _fleche_entry.querySelector( ".stuffs-entry-quantity" ).textContent );
        }
        // puis « Tout » (tout le restant)
        TEST_lootLine( _card, 2 ).querySelector( ".notes-loot-take-btn.all" ).click();
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        let _entry     = _character.getLoot().getContentByUUID( "loot__test1" );
        let _fleche    = TEST_findStuff( "Flèche" );
        TEST.ASSERT.equal( _fleche.quantity, 10, "Les 10 flèches au sac après Tout, obtenues : " + _fleche.quantity );
        TEST.ASSERT.equal( _entry.getLineRemaining( 2 ), 0, "Restante 0" );
        TEST.ASSERT.ok( _entry.isLineTaken( 2 ), "La ligne est « pris » à 0 restant" );
        let _card = TEST_lootPane().querySelector( ".notes-loot-card[data-uuid='loot__test1']" );
        let _line = TEST_lootLine( _card, 2 );
        TEST.ASSERT.ok( _line.classList.contains( "taken" ), "La ligne prise porte la classe taken" );
        TEST.ASSERT.ok( _line.classList.contains( "mine" ), "La ligne prise par le perso porte la classe mine (verte)" );
        TEST.ASSERT.equal( _line.querySelector( ".notes-loot-line-text" ).textContent, "Flèche — sac à dos", "Ligne prise par moi : « sac à dos » sans le « 0× », obtenu : " + _line.querySelector( ".notes-loot-line-text" ).textContent );
        TEST.ASSERT.isNull( _card.querySelector( ".notes-loot-success" ), "Le feedback « Pris : … » est masqué quand la ligne visée est vidée (la ligne l'affiche déjà)" );
        TEST.ASSERT.isNull( _line.querySelector( ".notes-loot-take-btn" ), "Plus de bouton sur une ligne à 0" );
        TEST.ASSERT.notNull( TEST_lootLine( _card, 0 ).querySelector( ".notes-loot-take-btn" ), "La ligne 0 garde ses boutons" );
        let _saved = _character.getDataToSave();
        TEST.ASSERT.equal( _saved.loot[ 0 ].lines[ 2 ].qty, 0, "Le save porte la restante 0" );
        TEST.ASSERT.equal( _saved.loot[ 0 ].lines[ 2 ].qty_total, 10, "Le save porte le total 10" );
        // L'onglet Équipement a suivi le « Tout » : quantité 10 sur la carte
        let _fleche_entry2 = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "']" ).querySelector( ".stuffs-entry[data-value='Flèche']" );
        TEST.ASSERT.notNull( _fleche_entry2, "La carte Flèche est toujours rendue après « Tout »" );
        if ( _fleche_entry2 ) {
            TEST.ASSERT.equal( _fleche_entry2.querySelector( ".stuffs-entry-quantity" ).textContent, "quantité : 10", "Quantité 10 affichée après « Tout », obtenue : " + _fleche_entry2.querySelector( ".stuffs-entry-quantity" ).textContent );
        }
    } );
} );

TEST.RUNNER.register( "[LOOT] argent : raccourci ½ = bourse partielle, journal « Fouille », restante « (sur total) »", function () {
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.NotificationsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _card  = TEST_lootPane().querySelector( ".notes-loot-card[data-uuid='loot__test1']" );
        let _coins = TEST_lootLine( _card, 3 );
        _coins.querySelector( ".notes-loot-take-btn[data-coins]" ).click();   // ½ = 1 pa 5 pc
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        let _entry     = _character.getLoot().getContentByUUID( "loot__test1" );
        TEST.ASSERT.equal( _character.getCoins().getAmount( "equipped", "pa" ), 1, "1 pa à la bourse, obtenu : " + _character.getCoins().getAmount( "equipped", "pa" ) );
        TEST.ASSERT.equal( _character.getCoins().getAmount( "equipped", "pc" ), 5, "5 pc à la bourse, obtenu : " + _character.getCoins().getAmount( "equipped", "pc" ) );
        TEST.ASSERT.equal( _character.getCoins().getJournalEntries().length, 1, "Une ligne de journal" );
        TEST.ASSERT.equal( _character.getCoins().getJournalEntries()[ 0 ].label, "Fouille : Gobelin", "Le journal cite la fouille, obtenu : " + _character.getCoins().getJournalEntries()[ 0 ].label );
        TEST.ASSERT.equal( _entry.getCoins().pa, 2, "Restante 2 pa, obtenue : " + _entry.getCoins().pa );
        TEST.ASSERT.equal( _entry.getCoins().pc, 5, "Restante 5 pc, obtenue : " + _entry.getCoins().pc );
        TEST.ASSERT.ok( !_entry.isCoinsTaken(), "L'argent n'est pas tout pris" );
        let _card = TEST_lootPane().querySelector( ".notes-loot-card[data-uuid='loot__test1']" );
        TEST.ASSERT.equal( TEST_lootLine( _card, 3 ).querySelector( ".notes-loot-line-text" ).textContent, "Argent : 2 pa 5 pc (sur 3 pa 10 pc)", "Le texte affiche le restant sur le total, obtenu : " + TEST_lootLine( _card, 3 ).querySelector( ".notes-loot-line-text" ).textContent );
        let _saved = _character.getDataToSave();
        TEST.ASSERT.equal( _saved.loot[ 0 ].coins.pa, 2, "Le save porte l'argent restant" );
        TEST.ASSERT.equal( _saved.loot[ 0 ].coins_total.pa, 3, "Le save porte l'argent total" );
        // L'onglet Équipement suit la prise d'argent : solde de la bourse +
        // ligne de journal « Fouille : … » rendus
        let _stuffs_pane2 = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "']" );
        let _pa_value     = _stuffs_pane2.querySelector( ".stuffs-coins-location[data-location='equipped'] .stuffs-coins-coin[data-coin='pa'] .stuffs-coins-coin-value" );
        TEST.ASSERT.notNull( _pa_value, "La puce pa de la bourse devrait etre rendue dans l'onglet Équipement" );
        if ( _pa_value ) {
            TEST.ASSERT.equal( _pa_value.textContent, "1", "1 pa affiché à la bourse, obtenu : " + _pa_value.textContent );
        }
        let _journal_label = _stuffs_pane2.querySelector( ".stuffs-coins-entry .stuffs-coins-entry-label" );
        TEST.ASSERT.notNull( _journal_label, "La ligne de journal devrait etre rendue dans l'onglet Équipement" );
        if ( _journal_label ) {
            TEST.ASSERT.equal( _journal_label.textContent, "Fouille : Gobelin", "Le journal affiche « Fouille : Gobelin », obtenu : " + _journal_label.textContent );
        }
    } );
} );

TEST.RUNNER.register( "[LOOT] objet composé d'une rune = typé via la base commune (kind arme, encombrement du modèle)", function () {
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.NotificationsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        TEST_injectLoot( [ {
            "uuid"        : "loot__rune1",
            "name"        : "Voleur",
            "lines"       : [ { "item": "Dague (Puissance d'arme +1)", "qty": 1, "qty_total": 1 } ],
            "coins"       : { "pp": 0, "po": 0, "pa": 0, "pc": 0 },
            "coins_total" : { "pp": 0, "po": 0, "pa": 0, "pc": 0 },
            "note"        : "",
            "rolls"       : [],
            "found"       : false
        } ] );
        return TEST.wait();
    } ).then( function () {
        let _card = TEST_lootPane().querySelector( ".notes-loot-card[data-uuid='loot__rune1']" );
        TEST.ASSERT.notNull( _card, "La carte du loot runique devrait etre rendue" );
        if ( _card ) {
            TEST_lootLine( _card, 0 ).querySelector( ".notes-loot-take-btn.all" ).click();
        }
        return TEST.wait();
    } ).then( function () {
        let _stuff = TEST_findStuff( "Dague (Puissance d'arme +1)" );
        TEST.ASSERT.notNull( _stuff, "La dague runique devrait etre au sac à dos" );
        if ( _stuff ) {
            TEST.ASSERT.equal( _stuff.kind, "weapon", "Le kind devrait etre « weapon » (reconnu via la base commune), obtenu : " + _stuff.kind );
            TEST.ASSERT.equal( _stuff.location, "backpack", "Au sac à dos, obtenu : " + _stuff.location );
            TEST.ASSERT.equal( STUFFS.getEntryBulk( _stuff ), STUFFS.parseBulk( "Dague" ), "L'encombrement devrait venir du modèle de base, obtenu : " + STUFFS.getEntryBulk( _stuff ) );
        }
    } );
} );

TEST.RUNNER.register( "[LOOT] garde-fou encombrement = refus AVANT le claim serveur, message « Trop lourd »", function () {
    let _store        = {};
    let _claims_store = {};
    let _restore      = TEST_stubRemoteSave( _store, { "uid": "test-uid" }, _claims_store );
    let _promise      = Promise.resolve().then( function () {
        TEST.RESET.sheet();
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.NotificationsWindow.NAME );
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        // Sac presque plein : 4 cottes de mailles (encombrement 2 chacune) = 8, max = 10 (FOR 10)
        _character.getStuffs().addStuffQuantity( "armor", "Cotte de mailles", 4, "backpack" );
        _character.getStuffs().pushBulkCounters( _character );
        TEST_injectLoot( [ TEST_lootEntryCoffre() ] );
        return TEST.wait( 150 );
    } ).then( function () {
        let _card = TEST_lootPane().querySelector( ".notes-loot-card[data-uuid='loot__test2']" );
        TEST.ASSERT.notNull( _card, "La carte du coffre devrait etre rendue" );
        TEST_lootLine( _card, 0 ).querySelector( ".notes-loot-take-btn.all" ).click();
        return TEST.wait( 150 );
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        let _entry     = _character.getLoot().getContentByUUID( "loot__test2" );
        TEST.ASSERT.equal( REMOTE.Save.__claim_calls.length, 0, "Le claim serveur ne devrait PAS etre appelé (garde-fou d'abord), appels : " + REMOTE.Save.__claim_calls.length );
        TEST.ASSERT.equal( _entry.getLineRemaining( 0 ), 2, "La ligne n'a pas bougé, restante : " + _entry.getLineRemaining( 0 ) );
        let _cottes = [];
        for ( let _i = 0, _size_i = _character.getStuffs().getSize(); _i < _size_i; _i++ ) {
            let _st = _character.getStuffs().getContent( _i );
            if ( _st.value === "Cotte de mailles" ) {
                _cottes.push( _st );
            }
        }
        TEST.ASSERT.equal( _cottes.length, 4, "4 cottes de mailles (encombrement 2 >= 1) = 4 entrées DISTINCTES au sac, rien n'a bougé, obtenu : " + _cottes.length );
        TEST.ASSERT.ok( _cottes.length > 0 && _cottes.every( function ( _c ) { return _c.quantity === 1; } ), "Chaque cotte a quantité 1 (pas de quantité sur un objet encombrant), obtenu : " + _cottes.map( function ( _c ) { return _c.quantity; } ).join( "," ) );
        let _card = TEST_lootPane().querySelector( ".notes-loot-card[data-uuid='loot__test2']" );
        let _err  = _card.querySelector( ".notes-loot-error" ).textContent;
        TEST.ASSERT.ok( _err.indexOf( "Trop lourd" ) !== -1, "Le message « Trop lourd » devrait etre affiché, obtenu : " + _err );
        TEST.ASSERT.notNull( TEST_lootLine( _card, 0 ).querySelector( ".notes-loot-take-btn" ), "Le bouton reste cliquable après un refus" );
    } );
    return TEST.withCleanup( _promise, function () { _restore(); TEST.RESET.sheet(); } );
} );

TEST.RUNNER.register( "[LOOT] claim serveur : « pris par Milo » affiché, « Déjà pris par Milo » au clic perdu, prise ok ailleurs", function () {
    let _store        = {};
    let _claims_store = {};
    // Milo a déjà claim l'épée (ligne 1, total 1) côté serveur ; recipients=5
    // (envoi à 5 persos) -> un seul raccourci « 1/5 » côté joueur
    _claims_store[ "loot__test1" ] = {
        "totals": { "0": 2, "1": 1, "2": 10, "coins": { "pp": 0, "po": 0, "pa": 3, "pc": 10 } },
        "claims": { "1": [ { "uid": "u2", "name": "Milo", "qty": 1 } ] },
        "recipients": 5
    };
    let _restore = TEST_stubRemoteSave( _store, { "uid": "test-uid" }, _claims_store );
    let _promise = Promise.resolve().then( function () {
        TEST.RESET.sheet();
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.NotificationsWindow.NAME );
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        TEST_injectLoot( [ TEST_lootEntryGobelin() ] );
        return TEST.wait( 150 );
    } ).then( function () {
        let _card = TEST_lootPane().querySelector( ".notes-loot-card[data-uuid='loot__test1']" );
        // La ligne 1 (épée) est claimée par Milo côté serveur -> « pris par Milo » (taken), plus de bouton
        let _line1 = TEST_lootLine( _card, 1 );
        TEST.ASSERT.ok( _line1.classList.contains( "taken" ), "La ligne claimée par Milo porte la classe taken" );
        TEST.ASSERT.equal( _line1.querySelector( ".notes-loot-line-text" ).textContent, "0× Épée longue — pris par Milo", "« pris par Milo », obtenu : " + _line1.querySelector( ".notes-loot-line-text" ).textContent );
        TEST.ASSERT.isNull( _line1.querySelector( ".notes-loot-take-btn" ), "Plus de bouton sur la ligne de Milo" );
        // recipients=5 -> UN SEUL raccourci « 1/5 » (qty floor(10/5)=2) sur la ligne 2
        let _line2  = TEST_lootLine( _card, 2 );
        let _labels = [];
        let _btns   = _line2.querySelectorAll( ".notes-loot-take-btn" );
        for ( let i = 0; i < _btns.length; i++ ) {
            _labels.push( _btns[ i ].textContent + ":" + _btns[ i ].getAttribute( "data-qty" ) );
        }
        TEST.ASSERT.equal( _labels.join( "," ), "1:1,2:2,½:5,⅓:3,1/5:2,Tout:10", "Un seul 1/5 sur 10× avec recipients=5, obtenus : " + _labels.join( "," ) );
        TEST.ASSERT.equal( _labels.filter( function ( l ) { return l.indexOf( "1/5" ) === 0; } ).length, 1, "Exactement un bouton 1/5" );
        // idem sur la ligne argent
        let _coin_labels = [];
        let _coin_btns   = TEST_lootLine( _card, 3 ).querySelectorAll( ".notes-loot-take-btn" );
        for ( let i = 0; i < _coin_btns.length; i++ ) {
            _coin_labels.push( _coin_btns[ i ].textContent );
        }
        TEST.ASSERT.equal( _coin_labels.join( "," ), "½,⅓,1/5,Tout", "Ligne argent : un seul 1/5, obtenus : " + _coin_labels.join( "," ) );
        // Course perdue : Milo claim les 2 potions (ligne 0) entre l'affichage et mon clic
        _claims_store[ "loot__test1" ].claims[ "0" ] = [ { "uid": "u2", "name": "Milo", "qty": 2 } ];
        TEST_lootLine( _card, 0 ).querySelector( ".notes-loot-take-btn.all" ).click();
        return TEST.wait( 150 );
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        let _entry     = _character.getLoot().getContentByUUID( "loot__test1" );
        TEST.ASSERT.equal( REMOTE.Save.__claim_calls.length, 1, "Un seul claim envoyé, appels : " + REMOTE.Save.__claim_calls.length );
        TEST.ASSERT.isNull( TEST_findStuff( "Potion de guérison mineure" ), "La potion n'est PAS au sac (refus serveur)" );
        TEST.ASSERT.equal( _entry.getLineRemaining( 0 ), 2, "La restante locale n'a pas bougé, obtenue : " + _entry.getLineRemaining( 0 ) );
        let _card = TEST_lootPane().querySelector( ".notes-loot-card[data-uuid='loot__test1']" );
        let _err  = _card.querySelector( ".notes-loot-error" ).textContent;
        TEST.ASSERT.ok( _err.indexOf( "Déjà pris par Milo" ) !== -1, "Le message « Déjà pris par Milo » affiché, obtenu : " + _err );
        // Le claims_doc du refus est posé sur l'entrée : la ligne part TOUT DE
        // SUITE (classe taken « pris par Milo », plus de bouton), sans attendre F5/🔄
        let _line0 = TEST_lootLine( _card, 0 );
        TEST.ASSERT.ok( _line0.classList.contains( "taken" ), "Après le refus la ligne porte taken tout de suite" );
        TEST.ASSERT.equal( _line0.querySelector( ".notes-loot-line-text" ).textContent, "0× Potion de guérison mineure — pris par Milo", "« pris par Milo » affiché sans F5, obtenu : " + _line0.querySelector( ".notes-loot-line-text" ).textContent );
        TEST.ASSERT.isNull( _line0.querySelector( ".notes-loot-take-btn" ), "Plus de bouton Tout après le refus" );
        // Une autre ligne passe : ½ sur les flèches (ligne 2)
        TEST_lootLine( _card, 2 ).querySelector( ".notes-loot-take-btn[data-qty='5']:not(.all)" ).click();
        return TEST.wait( 150 );
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        let _entry     = _character.getLoot().getContentByUUID( "loot__test1" );
        let _fleche    = TEST_findStuff( "Flèche" );
        TEST.ASSERT.notNull( _fleche, "Les flèches sont au sac" );
        if ( _fleche ) {
            TEST.ASSERT.equal( _fleche.quantity, 5, "5 flèches au sac, obtenues : " + _fleche.quantity );
            TEST.ASSERT.equal( _fleche.getKind(), LOOT.getKindOfName( "Flèche" ), "Le kind de l'entrée d'équipement vient de la corrélation de la ligne, attendu : " + LOOT.getKindOfName( "Flèche" ) + ", obtenu : " + _fleche.getKind() );
            TEST.ASSERT.equal( _fleche.getUUID(), LOOT.getKindOfName( "Flèche" ) + "__Flèche", "L'uuid de l'entrée est kind__value, obtenu : " + _fleche.getUUID() );
        }
        TEST.ASSERT.equal( _entry.getLineRemaining( 2 ), 5, "Restante 5, obtenue : " + _entry.getLineRemaining( 2 ) );
        TEST.ASSERT.equal( REMOTE.Save.__claim_calls.length, 2, "Deux claims envoyés au total" );
        let _card = TEST_lootPane().querySelector( ".notes-loot-card[data-uuid='loot__test1']" );
        let _ok   = _card.querySelector( ".notes-loot-success" ).textContent;
        TEST.ASSERT.ok( _ok.indexOf( "5× Flèche" ) !== -1 && _ok.indexOf( "sac à dos" ) !== -1, "Le succès « Pris : 5× Flèche → sac à dos » affiché (ligne encore partielle), obtenu : " + _ok );
        // le claim a bien été posé côté serveur
        TEST.ASSERT.equal( _claims_store[ "loot__test1" ].claims[ "2" ].length, 1, "Le claim de la ligne 2 est posé serveur" );
        TEST.ASSERT.equal( _claims_store[ "loot__test1" ].claims[ "2" ][ 0 ].qty, 5, "qty 5 claimé" );
        // « Tout » sur le restant : la ligne est vidée par MON claim -> « sac à dos » (classe mine), feedback « Pris : … » masqué
        TEST_lootLine( _card, 2 ).querySelector( ".notes-loot-take-btn.all" ).click();
        return TEST.wait( 150 );
    } ).then( function () {
        let _entry = CONTROLLER.Character.current_character.getLoot().getContentByUUID( "loot__test1" );
        TEST.ASSERT.equal( _entry.getLineRemaining( 2 ), 0, "Restante 0 après Tout, obtenue : " + _entry.getLineRemaining( 2 ) );
        let _card  = TEST_lootPane().querySelector( ".notes-loot-card[data-uuid='loot__test1']" );
        let _line2 = TEST_lootLine( _card, 2 );
        TEST.ASSERT.ok( _line2.classList.contains( "taken" ) && _line2.classList.contains( "mine" ), "La ligne vidée par mon claim porte taken + mine" );
        TEST.ASSERT.equal( _line2.querySelector( ".notes-loot-line-text" ).textContent, "Flèche — sac à dos", "« sac à dos » après mon claim, obtenu : " + _line2.querySelector( ".notes-loot-line-text" ).textContent );
        TEST.ASSERT.isNull( _card.querySelector( ".notes-loot-success" ), "Feedback « Pris : … » masqué (la ligne l'affiche déjà)" );
        // la ligne de Milo reste « pris par Milo » (pas prise par moi)
        let _line1 = TEST_lootLine( _card, 1 );
        TEST.ASSERT.ok( !_line1.classList.contains( "mine" ), "La ligne claimée par Milo ne porte pas mine" );
        TEST.ASSERT.equal( _line1.querySelector( ".notes-loot-line-text" ).textContent, "0× Épée longue — pris par Milo", "La ligne d'un autre reste « pris par Milo », obtenu : " + _line1.querySelector( ".notes-loot-line-text" ).textContent );
    } );
    return TEST.withCleanup( _promise, function () { _restore(); TEST.RESET.sheet(); } );
} );

// Auto-save après récupération de loot (décision utilisateur 2026-12-25) :
// push Firestore SEUL 1 minute après la DERNIÈRE prise (debounce), toast
// discret, rien hors ligne ou en lecture seule
TEST.RUNNER.register( "[LOOT] auto-save : push Firestore après la DERNIÈRE prise (debounce), toast discret, rien hors ligne", function () {
    let _restore    = null;
    let _orig_delay = CONTROLLER.Character.LOOT_AUTO_SAVE_DELAY_MS;
    // Phase 1 — hors ligne (tests.html sans Firebase) : une prise ne programme RIEN
    TEST.RESET.sheet();
    let _promise = TEST.clickTab( ".character-sheet-windows", CHARACTER.NotificationsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        TEST_injectLoot( [ TEST_lootEntryGobelin() ] );
        return TEST.wait( 150 );
    } ).then( function () {
        let _card = TEST_lootPane().querySelector( ".notes-loot-card[data-uuid='loot__test1']" );
        TEST_lootLine( _card, 0 ).querySelector( ".notes-loot-take-btn.all" ).click();
        return TEST.wait( 150 );
    } ).then( function () {
        TEST.ASSERT.ok( TEST_findStuff( "Potion de guérison mineure" ), "Phase 1 : la prise hors ligne a bien eu lieu" );
        TEST.ASSERT.isNull( CONTROLLER.Character._loot_auto_save_timer, "Hors ligne : aucune auto-save programmée" );
        let _countdown_offline = document.querySelector( ".character-sheet-windows .autosave-countdown" );
        TEST.ASSERT.equal( _countdown_offline ? _countdown_offline.getAttribute( "data-visible" ) : null, "0", "Hors ligne : aucun compte à rebours affiché" );
        // Phase 2 — Firestore stubbé, délai raccourci : deux prises rapprochées
        _restore = TEST_stubRemoteSave( {}, { "uid": "test-uid" }, {} );
        CONTROLLER.Character.LOOT_AUTO_SAVE_DELAY_MS = 150;
        TEST_injectLoot( [ TEST_lootEntryCoffre() ] );
        return TEST.wait( 150 );
    } ).then( function () {
        let _card = TEST_lootPane().querySelector( ".notes-loot-card[data-uuid='loot__test2']" );
        TEST_lootLine( _card, 0 ).querySelector( ".notes-loot-take-btn.all" ).click();
        return TEST.wait( 60 );
    } ).then( function () {
        let _countdown = document.querySelector( ".character-sheet-windows .autosave-countdown" );
        TEST.ASSERT.equal( _countdown ? _countdown.getAttribute( "data-visible" ) : null, "1", "Le compte à rebours est visible après la prise" );
        TEST.ASSERT.ok( _countdown && /^⏳ \d+ s$/.test( _countdown.textContent ), "Le libellé décompte (« ⏳ N s »), obtenu : " + ( _countdown ? _countdown.textContent : "null" ) );
        // prise 2 rapide sur le gobelin (repousse le compte à rebours)
        let _card = TEST_lootPane().querySelector( ".notes-loot-card[data-uuid='loot__test1']" );
        TEST_lootLine( _card, 1 ).querySelector( ".notes-loot-take-btn.all" ).click();
        return TEST.wait( 60 );
    } ).then( function () {
        TEST.ASSERT.equal( REMOTE.Save.__silent_pushes.length, 0, "Aucun push avant le délai écoulé, obtenu : " + REMOTE.Save.__silent_pushes.length );
        return TEST.wait( 400 );
    } ).then( function () {
        // debounce : UNE seule sauvegarde pour les deux prises rapprochées
        TEST.ASSERT.equal( REMOTE.Save.__silent_pushes.length, 1, "Une seule auto-save après deux prises rapprochées, obtenu : " + REMOTE.Save.__silent_pushes.length );
        let _push      = REMOTE.Save.__silent_pushes[ 0 ];
        let _character = CONTROLLER.Character.current_character;
        TEST.ASSERT.equal( _push.uuid, _character.getUUID(), "Le push porte l'uuid du personnage, obtenu : " + _push.uuid );
        let _stuffs = ( _push.data.stuffs || [] ).map( function ( s ) { return s.value; } );
        TEST.ASSERT.ok( _stuffs.indexOf( "Cotte de mailles" ) !== -1, "Le save poussé contient la cotte prise, obtenu : " + _stuffs.join( "," ) );
        TEST.ASSERT.ok( _stuffs.indexOf( "Épée longue" ) !== -1, "Le save poussé contient l'épée prise, obtenu : " + _stuffs.join( "," ) );
        // toast discret « Sauvegardé (auto) »
        let _toast = document.querySelector( ".character-sheet-windows .save-toast" );
        TEST.ASSERT.notNull( _toast, "Le toast de sauvegarde existe" );
        TEST.ASSERT.ok( _toast && _toast.textContent.indexOf( "Sauvegardé (auto)" ) !== -1, "Toast « Sauvegardé (auto) », obtenu : " + ( _toast ? _toast.textContent : "null" ) );
        TEST.ASSERT.equal( _toast ? _toast.getAttribute( "data-visible" ) : null, "1", "Le toast est visible" );
        let _countdown = document.querySelector( ".character-sheet-windows .autosave-countdown" );
        TEST.ASSERT.equal( _countdown ? _countdown.getAttribute( "data-visible" ) : null, "0", "Le compte à rebours disparaît quand la sauvegarde part" );
    } );
    return TEST.withCleanup( _promise, function () {
        if ( _restore ) {
            _restore();
        }
        CONTROLLER.Character.LOOT_AUTO_SAVE_DELAY_MS = _orig_delay;
        if ( CONTROLLER.Character._loot_auto_save_timer ) {
            clearTimeout( CONTROLLER.Character._loot_auto_save_timer );
            CONTROLLER.Character._loot_auto_save_timer = null;
        }
        TEST.RESET.sheet();
    } );
} );

// Compte à rebours visible dans la barre (décision utilisateur 2026-12-25) :
// il décompte jusqu'au push et un clic dessus sauvegarde immédiatement
TEST.RUNNER.register( "[LOOT] auto-save : compte à rebours dans la barre, clic = sauvegarde immédiate", function () {
    let _restore = null;
    TEST.RESET.sheet();
    let _promise = TEST.clickTab( ".character-sheet-windows", CHARACTER.NotificationsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        _restore = TEST_stubRemoteSave( {}, { "uid": "test-uid" }, {} );
        TEST_injectLoot( [ TEST_lootEntryGobelin() ] );
        return TEST.wait( 150 );
    } ).then( function () {
        let _card = TEST_lootPane().querySelector( ".notes-loot-card[data-uuid='loot__test1']" );
        TEST_lootLine( _card, 0 ).querySelector( ".notes-loot-take-btn.all" ).click();
        return TEST.wait( 150 );
    } ).then( function () {
        let _countdown = document.querySelector( ".character-sheet-windows .autosave-countdown" );
        TEST.ASSERT.notNull( _countdown, "Le compte à rebours existe dans la barre" );
        TEST.ASSERT.equal( _countdown ? _countdown.getAttribute( "data-visible" ) : null, "1", "Le compte à rebours est visible après la prise" );
        TEST.ASSERT.ok( _countdown && /^⏳ \d+ s$/.test( _countdown.textContent ), "Le libellé décompte (« ⏳ 60 s »), obtenu : " + ( _countdown ? _countdown.textContent : "null" ) );
        TEST.ASSERT.equal( REMOTE.Save.__silent_pushes.length, 0, "Aucun push tant que le délai n'est pas écoulé, obtenu : " + REMOTE.Save.__silent_pushes.length );
        // clic = sauvegarde immédiate (le délai réel est 60 s, le test ne l'attend pas)
        _countdown.click();
        return TEST.wait( 150 );
    } ).then( function () {
        TEST.ASSERT.equal( REMOTE.Save.__silent_pushes.length, 1, "Le clic déclenche le push immédiatement, obtenu : " + REMOTE.Save.__silent_pushes.length );
        TEST.ASSERT.isNull( CONTROLLER.Character._loot_auto_save_timer, "Le timer est annulé par le clic" );
        let _countdown = document.querySelector( ".character-sheet-windows .autosave-countdown" );
        TEST.ASSERT.equal( _countdown ? _countdown.getAttribute( "data-visible" ) : null, "0", "Le compte à rebours disparaît après le push" );
        let _toast = document.querySelector( ".character-sheet-windows .save-toast" );
        TEST.ASSERT.ok( _toast && _toast.textContent.indexOf( "Sauvegardé (auto)" ) !== -1, "Toast « Sauvegardé (auto) », obtenu : " + ( _toast ? _toast.textContent : "null" ) );
    } );
    return TEST.withCleanup( _promise, function () {
        if ( _restore ) {
            _restore();
        }
        if ( CONTROLLER.Character._loot_auto_save_timer ) {
            clearTimeout( CONTROLLER.Character._loot_auto_save_timer );
            CONTROLLER.Character._loot_auto_save_timer = null;
        }
        CONTROLLER.Character._hideAutoSaveCountdown();
        TEST.RESET.sheet();
    } );
} );

TEST.RUNNER.register( "[LOOT] 🔄 de la section = fusion save.loot + claims lus (« pris par Milo »)", function () {
    let _store        = {};
    let _claims_store = {
        "loot__test1": {
            "totals": { "0": 2, "1": 1, "2": 10, "coins": { "pp": 0, "po": 0, "pa": 3, "pc": 10 } },
            "claims": { "0": [ { "uid": "u2", "name": "Milo", "qty": 2 } ] }
        }
    };
    let _restore      = TEST_stubRemoteSave( _store, { "uid": "test-uid" }, _claims_store );
    let _promise      = Promise.resolve().then( function () {
        TEST.RESET.sheet();
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.NotificationsWindow.NAME );
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _uuid              = CONTROLLER.Character.current_character.getUUID();
        // Local : test1 déjà pris localement, test2 orphelin (absent du serveur)
        let _local_gobelin         = TEST_lootEntryGobelin();
        _local_gobelin.lines[ 0 ].qty = 0;
        TEST_injectLoot( [ _local_gobelin, TEST_lootEntryCoffre() ] );
        // Serveur : test1 en version fraîche (note différente) + une nouvelle entrée
        let _remote_gobelin        = TEST_lootEntryGobelin();
        _remote_gobelin.note       = "version serveur";
        let _remote_new            = TEST_lootEntryCoffre();
        _remote_new.uuid           = "loot__remote3";
        _remote_new.name           = "Squelette";
        _store[ _uuid ] = { "save": { "loot": [ _remote_gobelin, _remote_new ] }, "name": _uuid, "owner": "test-uid" };
        return TEST.wait( 150 );
    } ).then( function () {
        let _refresh = TEST_lootPane().querySelector( ".notif-header .notif-refresh" );
        TEST.ASSERT.notNull( _refresh, "Le bouton 🔄 en tête de page devrait etre rendu (stub Firestore)" );
        _refresh.click();
        return TEST.wait( 200 );
    } ).then( function () {
        let _loot = CONTROLLER.Character.current_character.getLoot();
        TEST.ASSERT.equal( _loot.getSize(), 3, "3 entrées après fusion (serveur 2 + orphelin 1), obtenu : " + _loot.getSize() );
        let _conflict = _loot.getContentByUUID( "loot__test1" );
        TEST.ASSERT.notNull( _conflict, "L'entrée distante devrait etre posée" );
        if ( _conflict ) {
            TEST.ASSERT.equal( _conflict.getNote(), "version serveur", "La note serveur gagne, obtenu : " + _conflict.getNote() );
            TEST.ASSERT.notNull( _conflict.getClaims(), "Les claims distants devraient etre posés sur l'entrée" );
        }
        TEST.ASSERT.notNull( _loot.getContentByUUID( "loot__test2" ), "L'orphelin local devrait etre conservé" );
        TEST.ASSERT.notNull( _loot.getContentByUUID( "loot__remote3" ), "La nouvelle entrée distante devrait etre ajoutée" );
        let _card = TEST_lootPane().querySelector( ".notes-loot-card[data-uuid='loot__test1']" );
        // Milo a claim les 2 potions -> restante affichée 0, « pris par Milo »
        let _line0 = TEST_lootLine( _card, 0 );
        TEST.ASSERT.ok( _line0.classList.contains( "taken" ), "La ligne 0 porte taken (claims Milo)" );
        TEST.ASSERT.equal( _line0.querySelector( ".notes-loot-line-text" ).textContent, "0× Potion de guérison mineure — pris par Milo", "« pris par Milo » après 🔄, obtenu : " + _line0.querySelector( ".notes-loot-line-text" ).textContent );
        let _feedback = TEST_lootPane().querySelector( ".notes-loot-feedback" );
        TEST.ASSERT.ok( _feedback && _feedback.textContent.indexOf( "(2)" ) !== -1, "Le feedback cite le nombre d'entrées distantes, obtenu : " + ( _feedback && _feedback.textContent ) );
        TEST.ASSERT.ok( _feedback && _feedback.textContent.indexOf( "1 conservé" ) !== -1, "Le feedback cite l'orphelin conservé, obtenu : " + ( _feedback && _feedback.textContent ) );
        let _saved = CONTROLLER.Character.current_character.getDataToSave();
        TEST.ASSERT.equal( _saved.loot.length, 3, "Le save après fusion porte les 3 entrées" );
    } );
    return TEST.withCleanup( _promise, function () { _restore(); TEST.RESET.sheet(); } );
} );

TEST.RUNNER.register( "[LOOT] ✕ tout nettoyer = domaine vidé, save poussé (loot vide côté serveur), feedback", function () {
    let _store   = {};
    let _restore = TEST_stubRemoteSave( _store, { "uid": "test-uid" }, {} );
    let _promise = Promise.resolve().then( function () {
        TEST.RESET.sheet();
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.NotificationsWindow.NAME );
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _uuid = CONTROLLER.Character.current_character.getUUID();
        _store[ _uuid ] = { "save": { "loot": [ TEST_lootEntryGobelin() ] }, "name": _uuid, "owner": "test-uid" };
        TEST_injectLoot( [ TEST_lootEntryGobelin(), TEST_lootEntryCoffre() ] );
        return TEST.wait( 150 );
    } ).then( function () {
        let _clean = TEST_lootPane().querySelector( ".notes-loot-clean" );
        TEST.ASSERT.notNull( _clean, "La croix ✕ devrait etre rendue" );
        _clean.click();
        return TEST.wait( 200 );
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        let _uuid      = _character.getUUID();
        TEST.ASSERT.equal( _character.getLoot().getSize(), 0, "Le domaine loot devrait etre vidé, obtenu : " + _character.getLoot().getSize() );
        TEST.ASSERT.equal( _character.getDataToSave().loot.length, 0, "Le save local porte loot vide" );
        TEST.ASSERT.ok( _store[ _uuid ] && _store[ _uuid ].save.loot.length === 0, "Le save a été poussé serveur avec loot vide (le 🔄 ne remettra rien)" );
        let _section = TEST_lootPane().querySelector( ".notes-loot-section" );
        TEST.ASSERT.ok( !_section.classList.contains( "hidden" ), "La section reste visible pour le feedback" );
        TEST.ASSERT.notNull( _section.querySelector( ".notes-loot-empty" ), "L'état vide « Aucun loot reçu » est affiché" );
        TEST.ASSERT.ok( _section.querySelector( ".notes-loot-title" ).textContent.indexOf( "Loot nettoyé." ) !== -1, "Le feedback « Loot nettoyé. » affiché, obtenu : " + _section.querySelector( ".notes-loot-title" ).textContent );
        TEST.ASSERT.isNull( _section.querySelector( ".notes-loot-clean" ), "Plus de croix une fois vide" );
    } );
    return TEST.withCleanup( _promise, function () { _restore(); TEST.RESET.sheet(); } );
} );

TEST.RUNNER.register( "[LOOT] save → load en mémoire restaure restantes/totaux ; vieux format (taken) relu à 0", function () {
    TEST.RESET.sheet();
    let _promise = TEST.clickTab( ".character-sheet-windows", CHARACTER.NotificationsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        TEST_injectLoot( [ TEST_lootEntryGobelin() ] );
        return TEST.wait();
    } ).then( function () {
        let _card = TEST_lootPane().querySelector( ".notes-loot-card[data-uuid='loot__test1']" );
        TEST_lootLine( _card, 0 ).querySelector( ".notes-loot-take-btn.all" ).click();   // 2 potions
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        let _saved     = _character.getDataToSave();
        let _reloaded  = new CHARACTER.Current();
        _reloaded.updateData( _saved );
        _reloaded.doActionAfter( "event__data_loaded__done", { "param__current_character__object": _reloaded } );
        let _loot    = _reloaded.getLoot();
        let _gobelin = _loot.getContentByUUID( "loot__test1" );
        TEST.ASSERT.notNull( _gobelin, "L'entrée Gobelin devrait etre relue" );
        if ( _gobelin ) {
            TEST.ASSERT.equal( _gobelin.getLineRemaining( 0 ), 0, "Ligne 0 restante 0 relue" );
            TEST.ASSERT.ok( _gobelin.isLineTaken( 0 ), "Ligne 0 « pris » relue" );
            TEST.ASSERT.equal( _gobelin.getLineTotal( 0 ), 2, "Total 2 relu" );
            TEST.ASSERT.equal( _gobelin.getLineRemaining( 2 ), 10, "Ligne 2 restante 10 relue" );
            TEST.ASSERT.equal( _gobelin.getCoins().pa, 3, "Argent restant relu (3 pa)" );
            TEST.ASSERT.equal( _gobelin.getCoinsTotal().pc, 10, "Argent total relu (10 pc)" );
            TEST.ASSERT.equal( _gobelin.getRolls()[ 0 ], "3d6 « pa » → 3", "Le détail de jet relu" );
        }
        // vieux format de save : taken / coins_taken -> restante 0
        let _old = {
            "uuid"        : "loot__old",
            "name"        : "Vieux coffre",
            "lines"       : [ { "item": "Épée longue", "qty": 1, "taken": true } ],
            "coins"       : { "pp": 0, "po": 0, "pa": 7, "pc": 0 },
            "coins_taken" : true,
            "note"        : "",
            "rolls"       : [],
            "found"       : true
        };
        _reloaded.getLoot().updateData( [ _old ] );
        let _old_entry = _reloaded.getLoot().getContentByUUID( "loot__old" );
        TEST.ASSERT.notNull( _old_entry, "L'ancienne entrée devrait etre relue" );
        if ( _old_entry ) {
            TEST.ASSERT.equal( _old_entry.getLineRemaining( 0 ), 0, "Vieux taken:true -> restante 0" );
            TEST.ASSERT.ok( _old_entry.isLineTaken( 0 ), "Vieux taken:true -> pris" );
            TEST.ASSERT.equal( _old_entry.getCoins().pa, 0, "Vieux coins_taken -> 0 pa restant" );
            TEST.ASSERT.equal( _old_entry.getCoinsTotal().pa, 7, "Vieux coins -> total 7 pa conservé" );
        }
        return Promise.resolve();
    } );
    return _promise;
} );

// admin.html n'est pas chargé par tests.html : le moteur de tirage (aléa fait
// à l'envoi) est verrouillé ici directement, en amont de la fouille joueur.
TEST.RUNNER.register( "[LOOT] moteur de tirage : % + dés combinés, repli « / » (Math.random stubbé)", function () {
    let _real_random = Math.random;
    let _values      = [];
    let _cursor      = 0;
    Math.random      = function () {
        let v = _values[ _cursor % _values.length ];
        _cursor++;
        return v;
    };
    let _promise     = Promise.resolve().then( function () {
        let _template = {
            "name" : "Test moteur",
            "lines": [
                { "text": "50% 3d6 pa" },
                { "text": "25% Épée longue +1 / Épée longue" },
                { "text": "50% 10 po" }
            ],
            "coins": {},
            "note" : ""
        };
        // jets : 11 (ok) + 3d6 = 4+4+4, puis 91 (raté → repli), puis 11 (ok)
        _values  = [ 0.10, 0.5, 0.5, 0.5, 0.90, 0.10 ];
        let _res = LOOT.rollTemplate( _template );
        TEST.ASSERT.equal( _res.coins.pa, 12, "« 50% 3d6 pa » réussi → 3d6 = 12 pa, obtenu : " + _res.coins.pa );
        TEST.ASSERT.equal( _res.coins.po, 10, "« 50% 10 po » réussi → 10 po, obtenu : " + _res.coins.po );
        TEST.ASSERT.equal( _res.lines.length, 1, "Une seule ligne objet, obtenue : " + _res.lines.length );
        if ( _res.lines.length ) {
            TEST.ASSERT.equal( _res.lines[ 0 ].item, "Épée longue", "Le repli donne l'objet de base, obtenu : " + _res.lines[ 0 ].item );
            TEST.ASSERT.equal( _res.lines[ 0 ].qty, 1, "Le repli porte qty 1, obtenu : " + _res.lines[ 0 ].qty );
        }
        TEST.ASSERT.equal( _res.rolls.length, 4, "4 lignes de détail de jet, obtenu : " + _res.rolls.length );
        TEST.ASSERT.ok( _res.rolls[ 2 ].indexOf( "repli" ) !== -1, "Le détail du jet raté cite le repli, obtenu : " + _res.rolls[ 2 ] );
        // second tirage : le % de la ligne repli réussit, la ligne po est ratée
        _cursor  = 0;
        _values  = [ 0.10, 0.5, 0.5, 0.5, 0.10, 0.99 ];
        let _res2 = LOOT.rollTemplate( _template );
        TEST.ASSERT.equal( _res2.lines.length, 1, "Toujours une seule ligne objet, obtenue : " + _res2.lines.length );
        if ( _res2.lines.length ) {
            TEST.ASSERT.equal( _res2.lines[ 0 ].item, "Épée longue +1", "Jet réussi → l'objet +1, obtenu : " + _res2.lines[ 0 ].item );
        }
        TEST.ASSERT.equal( _res2.coins.po, 0, "« 50% 10 po » raté (jet 100) → aucun po, obtenu : " + _res2.coins.po );
        // régression : la syntaxe historique « 3d6 pa » seule, inchangée
        _cursor  = 0;
        _values  = [ 0.5, 0.5, 0.5 ];
        let _res3 = LOOT.rollTemplate( { "name": "t", "lines": [ { "text": "3d6 pa" } ], "coins": {} } );
        TEST.ASSERT.equal( _res3.coins.pa, 12, "« 3d6 pa » seul → 12 pa, obtenu : " + _res3.coins.pa );
        TEST.ASSERT.equal( _res3.rolls[ 0 ], "3d6 « pa » → 12", "Le détail de jet historique est inchangé, obtenu : " + _res3.rolls[ 0 ] );
        // régression : « 25% épée +1 » sans repli, raté → rien
        _cursor  = 0;
        _values  = [ 0.99 ];
        let _res4 = LOOT.rollTemplate( { "name": "t", "lines": [ { "text": "25% épée +1" } ], "coins": {} } );
        TEST.ASSERT.equal( _res4.lines.length, 0, "Sans repli, jet raté → aucune ligne, obtenu : " + _res4.lines.length );
        TEST.ASSERT.ok( _res4.rolls[ 0 ].indexOf( "✗ raté" ) !== -1, "Le détail affiche « raté » sans repli, obtenu : " + _res4.rolls[ 0 ] );
        // nouveau : le doc de claims est construit depuis l'entrée (totaux fiables + recipients)
        let _entry = LOOT.buildLootEntry( _res3 );
        let _doc   = LOOT.buildClaimsDoc( _entry );
        TEST.ASSERT.equal( _doc.totals.coins.pa, 12, "buildClaimsDoc : total pa du tirage, obtenu : " + _doc.totals.coins.pa );
        TEST.ASSERT.deepEqual( _doc.claims, {}, "buildClaimsDoc : claims vides à la création" );
        TEST.ASSERT.equal( _doc.recipients, 1, "buildClaimsDoc : recipients par défaut = 1, obtenu : " + _doc.recipients );
        TEST.ASSERT.equal( LOOT.buildClaimsDoc( _entry, 5 ).recipients, 5, "buildClaimsDoc : recipients posé par l'admin à l'envoi (5 persos cochés)" );
        // raccourcis de quantité (fractions DU TOTAL, clampées au restant)
        TEST.ASSERT.equal( LOOT.qtyShortcuts( 1, 1, 0 ).length, 1, "1 restant -> un seul bouton" );
        TEST.ASSERT.equal( LOOT.qtyShortcuts( 1, 1, 0 )[ 0 ].label, "Tout", "Le bouton principal s'appelle « Tout », obtenu : " + LOOT.qtyShortcuts( 1, 1, 0 )[ 0 ].label );
        TEST.ASSERT.equal( LOOT.qtyShortcuts( 2, 2, 0 ).map( function ( s ) { return s.label; } ).join( "," ), "1,Tout", "2 restants -> 1 + Tout" );
        TEST.ASSERT.equal( LOOT.qtyShortcuts( 10, 10, 0 ).map( function ( s ) { return s.label + ":" + s.qty; } ).join( "," ), "1:1,2:2,½:5,⅓:3,Tout:10", "10 restants -> 1,2,½,⅓,Tout, obtenu : " + LOOT.qtyShortcuts( 10, 10, 0 ).map( function ( s ) { return s.label + ":" + s.qty; } ).join( "," ) );
        // fraction DU TOTAL : ½ de 4 = 2, il en reste 2 -> le 2e « ½ » vaut 2 (pas 1)
        let _half_left = LOOT.qtyShortcuts( 2, 4, 0 );
        TEST.ASSERT.equal( _half_left.map( function ( s ) { return s.label + ":" + s.qty; } ).join( "," ), "1:1,½:2,Tout:2", "2 restants sur 4 -> le ½ prend les 2 restants, obtenu : " + _half_left.map( function ( s ) { return s.label + ":" + s.qty; } ).join( "," ) );
        // 1/N : un SEUL raccourci quand l'envoi visait N persos, qty = floor(total/N)
        let _share = LOOT.qtyShortcuts( 10, 10, 5 );
        TEST.ASSERT.equal( _share.map( function ( s ) { return s.label + ":" + s.qty; } ).join( "," ), "1:1,2:2,½:5,⅓:3,1/5:2,Tout:10", "recipients=5 -> un seul 1/5 (qty 2), obtenu : " + _share.map( function ( s ) { return s.label + ":" + s.qty; } ).join( "," ) );
        TEST.ASSERT.equal( _share.filter( function ( s ) { return s.label === "1/5"; } ).length, 1, "Exactement un bouton 1/5, obtenu : " + _share.filter( function ( s ) { return s.label === "1/5"; } ).length );
        let _cs = LOOT.coinShortcuts( { "pp": 0, "po": 0, "pa": 3, "pc": 10 }, { "pp": 0, "po": 0, "pa": 3, "pc": 10 }, 0 );
        TEST.ASSERT.equal( _cs.length, 3, "3 raccourcis argent, obtenu : " + _cs.length );
        TEST.ASSERT.equal( _cs[ 0 ].amount.pa, 1, "½ de 3 pa = 1" );
        TEST.ASSERT.equal( _cs[ 1 ].amount.pc, 3, "⅓ de 10 pc = 3" );
        // fraction du total sur les pièces : 2 po restants sur 4 -> le ½ vaut 2 po (pas 1)
        let _cs_half = LOOT.coinShortcuts( { "pp": 0, "po": 2, "pa": 0, "pc": 0 }, { "pp": 0, "po": 4, "pa": 0, "pc": 0 }, 0 );
        TEST.ASSERT.equal( _cs_half[ 0 ].label, "½", "Premier raccourci = ½" );
        TEST.ASSERT.equal( _cs_half[ 0 ].amount.po, 2, "2e ½ de 4 po = les 2 po restants, obtenu : " + _cs_half[ 0 ].amount.po );
        // 1/N sur les pièces : un seul bouton, qty = floor(total/N) par monnaie
        let _cs_share = LOOT.coinShortcuts( { "pp": 0, "po": 10, "pa": 0, "pc": 0 }, { "pp": 0, "po": 10, "pa": 0, "pc": 0 }, 5 );
        TEST.ASSERT.equal( _cs_share.map( function ( s ) { return s.label; } ).join( "," ), "½,⅓,1/5,Tout", "Pièces recipients=5 -> un seul 1/5, obtenu : " + _cs_share.map( function ( s ) { return s.label; } ).join( "," ) );
        TEST.ASSERT.equal( _cs_share[ 2 ].amount.po, 2, "1/5 de 10 po = 2 po, obtenu : " + _cs_share[ 2 ].amount.po );
        // le 1/N qui prendrait TOUT le restant est masqué (« Tout » suffit)
        let _cs_all = LOOT.coinShortcuts( { "pp": 0, "po": 2, "pa": 0, "pc": 0 }, { "pp": 0, "po": 10, "pa": 0, "pc": 0 }, 5 );
        TEST.ASSERT.equal( _cs_all.map( function ( s ) { return s.label; } ).join( "," ), "½,Tout", "1/5 = tout le restant -> masqué, obtenu : " + _cs_all.map( function ( s ) { return s.label; } ).join( "," ) );
        // claims : remaining + noms
        let _doc2 = { "totals": { "0": 10, "coins": { "pp": 0, "po": 0, "pa": 3, "pc": 10 } }, "claims": { "0": [ { "name": "Milo", "qty": 4 }, { "name": "Ragnar", "qty": 3 } ] } };
        TEST.ASSERT.equal( LOOT.claimsRemaining( _doc2, "0" ), 3, "Restant serveur 10-4-3 = 3, obtenu : " + LOOT.claimsRemaining( _doc2, "0" ) );
        TEST.ASSERT.equal( LOOT.claimNames( _doc2, "0" ).join( "," ), "Milo,Ragnar", "Noms des claimants" );
        TEST.ASSERT.equal( LOOT.claimsRemaining( _doc2, "coins" ).pa, 3, "Restant serveur pa = 3" );
        // base commune : getByName retombe sur le nom de base sans le suffixe
        // de rune « (…) » (nom composé admin/loot), le match exact gagne
        TEST.ASSERT.equal( STUFFS.getByName( "Dague (Puissance d'arme +1)" ).name, "Dague", "getByName : le suffixe de rune retombe sur le modèle de base" );
        TEST.ASSERT.equal( STUFFS.getByName( "à crochet (rune)" ).name, "à crochet (rune)", "getByName : le match exact (la rune elle-même) gagne" );
        TEST.ASSERT.isNull( STUFFS.getByName( "Gros caillou porte-bonheur" ), "getByName : un nom libre sans parenthèse reste hors dataset" );
        TEST.ASSERT.equal( LOOT.getKindOfName( "Dague (Puissance d'arme +1)" ), "weapon", "getKindOfName : la dague runique est typée « weapon », obtenu : " + LOOT.getKindOfName( "Dague (Puissance d'arme +1)" ) );
        TEST.ASSERT.equal( STUFFS.parseBulk( "Dague (Puissance d'arme +1)" ), STUFFS.parseBulk( "Dague" ), "parseBulk : l'encombrement vient du modèle de base" );
        // datalists admin dérivées de la base commune STUFFS
        let _lists = LOOT.adminItemLists( STUFFS, [ "Diamant, petit", "Nom inexistant" ] );
        TEST.ASSERT.ok( _lists.all.indexOf( "Dague" ) !== -1, "adminItemLists : all contient « Dague »" );
        TEST.ASSERT.ok( _lists.runes.indexOf( "Puissance d'arme +1 (rune)" ) !== -1, "adminItemLists : runes contient la rune" );
        TEST.ASSERT.equal( _lists.treasure.join( "," ), "Diamant, petit", "adminItemLists : trésor = intersection avec le dataset, obtenu : " + _lists.treasure.join( "," ) );
    } );
    return TEST.withCleanup( _promise, function () { Math.random = _real_random; } );
} );

// Le formulaire guidé d'admin.html ne tape jamais la syntaxe : LOOT.build*Text
// la génère depuis l'état du formulaire, LOOT.parseLineForForm relit un template
// existant pour l'édition. admin.html n'étant pas chargée par tests.html, ces
// fonctions pures (constant-loot.js) sont verrouillées ici.
TEST.RUNNER.register( "[LOOT] formulaire guidé : génération de syntaxe, runes, repli, monnaies", function () {
    let _runes = [ "Puissance d'arme +1 (rune)", "Puissance d'arme +2 (rune)", "Enflammée (rune)" ];
    // suffixe de rune : « Puissance d'arme +1 (rune) » -> « (Puissance d'arme +1) », libre sinon
    TEST.ASSERT.equal( LOOT.bonusSuffix( "Puissance d'arme +1 (rune)" ), "(Puissance d'arme +1)", "bonusSuffix rune" );
    TEST.ASSERT.equal( LOOT.bonusSuffix( "+1" ), "+1", "bonusSuffix libre" );
    TEST.ASSERT.equal( LOOT.bonusSuffix( "" ), "", "bonusSuffix vide" );
    // split inverse (édition) : parenthèse reconnue seulement si c'est une vraie rune
    let _sp = LOOT.splitBonusSuffix( "Épée longue (Puissance d'arme +1)", _runes );
    TEST.ASSERT.equal( _sp.item, "Épée longue", "split item, obtenu : " + _sp.item );
    TEST.ASSERT.equal( _sp.bonus, "Puissance d'arme +1 (rune)", "split bonus, obtenu : " + _sp.bonus );
    _sp = LOOT.splitBonusSuffix( "Corde en chanvre (10 m)", _runes );
    TEST.ASSERT.equal( _sp.item, "Corde en chanvre (10 m)", "parenthèse non-rune conservée dans le nom, obtenu : " + _sp.item );
    TEST.ASSERT.equal( _sp.bonus, "", "pas de bonus, obtenu : " + _sp.bonus );
    // génération de lignes de contenu
    TEST.ASSERT.equal( LOOT.buildLineText( { "mode": "always", "item": "Épée longue", "bonus": "Puissance d'arme +1 (rune)" } ), "Épée longue (Puissance d'arme +1)", "buildLineText always+rune" );
    TEST.ASSERT.equal( LOOT.buildLineText( { "mode": "pct_fallback", "item": "Épée longue", "bonus": "Puissance d'arme +2 (rune)", "pct": 25, "fallback": "Épée longue", "fallback_bonus": "Puissance d'arme +1 (rune)" } ), "25% Épée longue (Puissance d'arme +2) / Épée longue (Puissance d'arme +1)", "buildLineText repli avec runes" );
    TEST.ASSERT.equal( LOOT.buildLineText( { "mode": "dice", "item": "Potion de soins", "diceN": 2, "diceF": 6 } ), "2d6 Potion de soins", "buildLineText dés" );
    TEST.ASSERT.equal( LOOT.buildLineText( { "mode": "free", "free": "3d6x10 pa" } ), "3d6x10 pa", "buildLineText libre" );
    // objets de valeur et monnaies
    TEST.ASSERT.equal( LOOT.buildValueText( { "mode": "dice", "item": "Gemme (rubis)", "diceN": 2, "diceF": 6 } ), "2d6 Gemme (rubis)", "buildValueText dés" );
    TEST.ASSERT.equal( LOOT.buildValueText( { "mode": "pct", "item": "Collier de perles", "pct": 30, "qty": 1 } ), "30% 1 Collier de perles", "buildValueText %" );
    TEST.ASSERT.equal( LOOT.buildCoinText( { "key": "pa", "mode": "fixed", "amount": 5 } ), "5 pa", "buildCoinText fixe" );
    TEST.ASSERT.equal( LOOT.buildCoinText( { "key": "po", "mode": "pct", "pct": 50, "amount": 10 } ), "50% 10 po", "buildCoinText %" );
    TEST.ASSERT.equal( LOOT.buildCoinText( { "key": "pa", "mode": "dice", "diceN": 3, "diceF": 6 } ), "3d6 pa", "buildCoinText dés" );
    // relecture d'un template existant pour l'édition
    let _pl = LOOT.parseLineForForm( "3d6 pa", _runes );
    TEST.ASSERT.ok( _pl.coin_line && _pl.coin_line.mode === "dice" && _pl.coin_line.key === "pa" && _pl.coin_line.diceN === 3, "parseLineForForm monnaie en dés, obtenu : " + JSON.stringify( _pl ) );
    _pl = LOOT.parseLineForForm( "50% 10 po", _runes );
    TEST.ASSERT.ok( _pl.coin_line && _pl.coin_line.mode === "pct" && _pl.coin_line.pct === 50 && _pl.coin_line.amount === 10, "parseLineForForm monnaie en %, obtenu : " + JSON.stringify( _pl ) );
    _pl = LOOT.parseLineForForm( "25% Épée longue (Puissance d'arme +2) / Épée longue (Puissance d'arme +1)", _runes );
    TEST.ASSERT.ok( _pl.line, "parseLineForForm contenu" );
    if ( _pl.line ) {
        TEST.ASSERT.equal( _pl.line.mode, "pct_fallback", "mode repli, obtenu : " + _pl.line.mode );
        TEST.ASSERT.equal( _pl.line.item, "Épée longue", "item sans suffixe rune, obtenu : " + _pl.line.item );
        TEST.ASSERT.equal( _pl.line.bonus, "Puissance d'arme +2 (rune)", "bonus rune, obtenu : " + _pl.line.bonus );
        TEST.ASSERT.equal( _pl.line.fallback, "Épée longue", "fallback, obtenu : " + _pl.line.fallback );
        TEST.ASSERT.equal( _pl.line.fallback_bonus, "Puissance d'arme +1 (rune)", "fallback bonus, obtenu : " + _pl.line.fallback_bonus );
    }
    // round-trip édition : re-générer depuis le formulaire redonne la syntaxe d'origine
    if ( _pl.line ) {
        TEST.ASSERT.equal( LOOT.buildLineText( _pl.line ), "25% Épée longue (Puissance d'arme +2) / Épée longue (Puissance d'arme +1)", "round-trip édition stable" );
    }
    // badge lisible de la liste des templates
    TEST.ASSERT.equal( LOOT.lineBadge( "25% Épée longue / Dague" ), "25% de chance · Épée longue  sinon  Dague", "lineBadge repli, obtenu : " + LOOT.lineBadge( "25% Épée longue / Dague" ) );
    TEST.ASSERT.equal( LOOT.lineBadge( "3d6 pa" ), "3d6 pa", "lineBadge dés monnaie, obtenu : " + LOOT.lineBadge( "3d6 pa" ) );
    TEST.ASSERT.equal( LOOT.lineBadge( "2 Ration de voyage" ), "×2 Ration de voyage", "lineBadge qty, obtenu : " + LOOT.lineBadge( "2 Ration de voyage" ) );
    return Promise.resolve();
} );

// Quantité en fourchette « 2-4 » : parse, tirage borné, round-trip édition,
// et mêmes formes sur les replis « OU »
TEST.RUNNER.register( "[LOOT] quantité en fourchette « 2-4 » : parse, tirage borné, round-trip, replis OU", function () {
    let _runes = [ "Puissance d'arme +1 (rune)" ];
    // parse de la fourchette (bornes réordonnées si inversées)
    let _p = LOOT.parseLootLine( "2-4 Dague" );
    TEST.ASSERT.ok( _p.range && _p.range.min === 2 && _p.range.max === 4, "parse « 2-4 » = fourchette 2-4, obtenu : " + JSON.stringify( _p.range ) );
    TEST.ASSERT.equal( _p.name, "Dague", "parse « 2-4 » : le nom, obtenu : " + _p.name );
    _p = LOOT.parseLootLine( "4-2 Dague" );
    TEST.ASSERT.ok( _p.range && _p.range.min === 2 && _p.range.max === 4, "bornes inversées réordonnées, obtenu : " + JSON.stringify( _p.range ) );
    // monnaies : la fourchette s'applique aussi aux pièces (« 2-4 pa »)
    _p = LOOT.parseLootLine( "2-4 pa" );
    TEST.ASSERT.ok( _p.range && _p.range.min === 2 && _p.range.max === 4 && _p.coin === "pa", "« 2-4 pa » = fourchette de pièces, obtenu : " + JSON.stringify( { "range": _p.range, "coin": _p.coin } ) );
    let _cmin = 99, _cmax = 0;
    for ( let i = 0; i < 200; i++ ) {
        let _res = LOOT.rollTemplate( { "name": "t", "lines": [ { "text": "2-4 pa" } ], "coins": {} } );
        let _q = _res.coins.pa;
        if ( _q < _cmin ) { _cmin = _q; }
        if ( _q > _cmax ) { _cmax = _q; }
    }
    TEST.ASSERT.ok( _cmin >= 2 && _cmax <= 4, "tirage « 2-4 pa » borné [2,4], obtenu min " + _cmin + " max " + _cmax );
    // buildCoinText nouveau format (montant brut + %) et round-trips édition
    TEST.ASSERT.equal( LOOT.buildCoinText( { "key": "po", "amount_text": "2d6", "pct": 50 } ), "50% 2d6 po", "buildCoinText montant libre + %" );
    TEST.ASSERT.equal( LOOT.buildCoinText( { "key": "pa", "amount_text": "2-4", "pct": 100 } ), "2-4 pa", "buildCoinText fourchette" );
    TEST.ASSERT.equal( LOOT.buildCoinText( { "key": "pp", "amount_text": "10", "pct": 100 } ), "10 pp", "buildCoinText fixe" );
    let _pc = LOOT.parseLineForForm( "50% 2d6 po", _runes );
    TEST.ASSERT.ok( _pc.coin_line && _pc.coin_line.amount_text === "2d6" && _pc.coin_line.pct === 50, "parseLineForForm monnaie : amount_text + %, obtenu : " + JSON.stringify( _pc.coin_line ) );
    TEST.ASSERT.equal( LOOT.buildCoinText( _pc.coin_line ), "50% 2d6 po", "round-trip monnaie % + dés stable, obtenu : " + LOOT.buildCoinText( _pc.coin_line ) );
    _pc = LOOT.parseLineForForm( "2-4 pa", _runes );
    TEST.ASSERT.equal( LOOT.buildCoinText( _pc.coin_line ), "2-4 pa", "round-trip monnaie fourchette stable, obtenu : " + LOOT.buildCoinText( _pc.coin_line ) );
    // parseQtyPrefix : validation du champ Nombre du formulaire
    TEST.ASSERT.ok( LOOT.parseQtyPrefix( "3" ) && LOOT.parseQtyPrefix( "3" ).qty === 3, "parseQtyPrefix « 3 » = fixe" );
    TEST.ASSERT.ok( LOOT.parseQtyPrefix( "2d6" ) && LOOT.parseQtyPrefix( "2d6" ).dice.faces === 6, "parseQtyPrefix « 2d6 » = dés" );
    TEST.ASSERT.ok( LOOT.parseQtyPrefix( "2-4" ) && LOOT.parseQtyPrefix( "2-4" ).range.max === 4, "parseQtyPrefix « 2-4 » = fourchette" );
    TEST.ASSERT.ok( LOOT.parseQtyPrefix( "" ) && !LOOT.parseQtyPrefix( "" ).qty, "parseQtyPrefix vide = quantité 1" );
    TEST.ASSERT.equal( LOOT.parseQtyPrefix( "abc" ), null, "parseQtyPrefix « abc » = invalide" );
    TEST.ASSERT.equal( LOOT.parseQtyPrefix( "2d" ), null, "parseQtyPrefix « 2d » = invalide" );
    // round-trip édition : parseLineForForm -> buildLineText redonne la syntaxe
    let _rt = LOOT.parseLineForForm( "2-4 Dague", _runes );
    TEST.ASSERT.equal( _rt.line.qty_text, "2-4", "qty_text relu, obtenu : " + _rt.line.qty_text );
    TEST.ASSERT.equal( LOOT.buildLineText( _rt.line ), "2-4 Dague", "round-trip fourchette stable, obtenu : " + LOOT.buildLineText( _rt.line ) );
    _rt = LOOT.parseLineForForm( "25% 2d6 Dague", _runes );
    TEST.ASSERT.equal( LOOT.buildLineText( _rt.line ), "25% 2d6 Dague", "round-trip % + dés stable, obtenu : " + LOOT.buildLineText( _rt.line ) );
    _rt = LOOT.parseLineForForm( "25% Épée longue / 50% 2-4 Dague", _runes );
    TEST.ASSERT.equal( LOOT.buildLineText( _rt.line ), "25% Épée longue / 50% 2-4 Dague", "round-trip OU fourchette stable, obtenu : " + LOOT.buildLineText( _rt.line ) );
    // tirage : la fourchette reste dans les bornes (200 tirages)
    let _min = 99, _max = 0;
    for ( let i = 0; i < 200; i++ ) {
        let _res = LOOT.rollTemplate( { "name": "t", "lines": [ { "text": "2-4 Dague" } ], "coins": {} } );
        let _q = _res.lines[ 0 ].qty;
        if ( _q < _min ) { _min = _q; }
        if ( _q > _max ) { _max = _q; }
    }
    TEST.ASSERT.ok( _min >= 2 && _max <= 4, "tirage « 2-4 » borné [2,4], obtenu min " + _min + " max " + _max );
    TEST.ASSERT.ok( _min < _max, "la fourchette tire bien des valeurs variées, obtenu min " + _min + " max " + _max );
    // tirage d'un repli OU en fourchette : quel que soit le gagnant (principal
    // à 1 % ou repli sans % = toujours), la fourchette reste dans les bornes
    let _alt_ok = true;
    for ( let i = 0; i < 200; i++ ) {
        let _res = LOOT.rollTemplate( { "name": "t", "lines": [ { "text": "1% Épée longue / 2-4 Dague" } ], "coins": {} } );
        let _l = _res.lines[ 0 ];
        if ( !_l ) { _alt_ok = false; break; }
        if ( _l.item === "Dague" && ( _l.qty < 2 || _l.qty > 4 ) ) { _alt_ok = false; break; }
        if ( _l.item !== "Dague" && _l.item !== "Épée longue" ) { _alt_ok = false; break; }
    }
    TEST.ASSERT.ok( _alt_ok, "repli OU en fourchette : tous les tirages bornés" );
    return Promise.resolve();
} );

// Quantité en EXPRESSION COMPOSÉE « 3+2d6 », « -4+1D20 », « 25-2D8 »
// (demande utilisateur) : termes signés entier/dé, tirée bornée à 0.
// Les formes simples gardent la priorité (« 2-4 » reste une fourchette)
TEST.RUNNER.register( "[LOOT] quantité en expression « 3+2d6 » : parse, tirage borné à 0, round-trip, monnaies et replis", function () {
    let _runes = [ "Puissance d'arme +1 (rune)" ];
    // parseQtyPrefix : les expressions sont acceptées, les formes simples d'abord
    TEST.ASSERT.ok( LOOT.parseQtyPrefix( "3+2d6" ) && LOOT.parseQtyPrefix( "3+2d6" ).expr, "parseQtyPrefix « 3+2d6 » = expression" );
    TEST.ASSERT.ok( LOOT.parseQtyPrefix( "-4+1D20" ) && LOOT.parseQtyPrefix( "-4+1D20" ).expr, "parseQtyPrefix « -4+1D20 » = expression (signe en tête, D majuscule)" );
    TEST.ASSERT.ok( LOOT.parseQtyPrefix( "25-2D8" ) && LOOT.parseQtyPrefix( "25-2D8" ).expr, "parseQtyPrefix « 25-2D8 » = expression" );
    TEST.ASSERT.ok( LOOT.parseQtyPrefix( "2-4" ) && LOOT.parseQtyPrefix( "2-4" ).range && !LOOT.parseQtyPrefix( "2-4" ).expr, "parseQtyPrefix « 2-4 » = TOUJOURS une fourchette, pas une soustraction" );
    TEST.ASSERT.ok( LOOT.parseQtyPrefix( "2d6" ) && LOOT.parseQtyPrefix( "2d6" ).dice && !LOOT.parseQtyPrefix( "2d6" ).expr, "parseQtyPrefix « 2d6 » = TOUJOURS des dés simples" );
    TEST.ASSERT.equal( LOOT.parseQtyPrefix( "3++2d6" ), null, "parseQtyPrefix « 3++2d6 » = invalide" );
    TEST.ASSERT.ok( LOOT.parseQtyPrefix( " 3+2d6 " ) && LOOT.parseQtyPrefix( " 3+2d6 " ).expr, "parseQtyPrefix tolère les espaces parasites" );
    // parseLootLine : expression sur objet, sur monnaie, sur repli OU
    let _p = LOOT.parseLootLine( "3+2d6 Dague" );
    TEST.ASSERT.ok( _p.expr && _p.name === "Dague" && !_p.qty, "parse « 3+2d6 Dague » = expression + nom, obtenu : " + JSON.stringify( { "expr": !!_p.expr, "name": _p.name } ) );
    _p = LOOT.parseLootLine( "25-2D8 pa" );
    TEST.ASSERT.ok( _p.expr && _p.coin === "pa", "parse « 25-2D8 pa » = expression de pièces, obtenu : " + JSON.stringify( { "expr": !!_p.expr, "coin": _p.coin } ) );
    _p = LOOT.parseLootLine( "50% 3+2d6 Dague / 10% 25-2D8 Rapière" );
    TEST.ASSERT.ok( _p.pct === 50 && _p.expr && _p.alternatives.length === 1 && _p.alternatives[ 0 ].expr, "parse % + expression + repli OU en expression" );
    // round-trip édition : parseLineForForm -> buildLineText redonne la syntaxe
    let _rt = LOOT.parseLineForForm( "3+2d6 Dague", _runes );
    TEST.ASSERT.equal( _rt.line.qty_text, "3+2d6", "qty_text relu = l'expression, obtenu : " + _rt.line.qty_text );
    TEST.ASSERT.equal( LOOT.buildLineText( _rt.line ), "3+2d6 Dague", "round-trip expression stable, obtenu : " + LOOT.buildLineText( _rt.line ) );
    _rt = LOOT.parseLineForForm( "25-2d8 pa", _runes );
    TEST.ASSERT.equal( LOOT.buildCoinText( _rt.coin_line ), "25-2d8 pa", "round-trip monnaie expression stable, obtenu : " + LOOT.buildCoinText( _rt.coin_line ) );
    // badge de la liste des templates : l'expression y apparaît
    TEST.ASSERT.ok( LOOT.lineBadge( "50% 3+2d6 Dague" ).indexOf( "3+2d6" ) !== -1, "lineBadge montre l'expression, obtenu : " + LOOT.lineBadge( "50% 3+2d6 Dague" ) );
    // tirage déterministe (Math.random stubbé) : dés au max puis au min
    let _real_random = Math.random;
    let _values      = [];
    let _cursor      = 0;
    Math.random      = function () {
        let v = _values[ _cursor % _values.length ];
        _cursor++;
        return v;
    };
    let _promise = Promise.resolve().then( function () {
        // dés au max (0.99) : 3+2d6 = 15, 25-2d8 = 9 pa, -4+1d20 = 16
        _values = [ 0.99 ];
        _cursor = 0;
        let _res = LOOT.rollTemplate( { "name": "t", "lines": [ { "text": "3+2d6 Dague" }, { "text": "25-2D8 pa" }, { "text": "-4+1D20 Potion de soins" } ], "coins": {} } );
        TEST.ASSERT.equal( _res.lines[ 0 ].qty, 15, "tirage « 3+2d6 » dés au max = 3+12 = 15, obtenu : " + _res.lines[ 0 ].qty );
        TEST.ASSERT.equal( _res.coins.pa, 9, "tirage « 25-2D8 pa » dés au max = 25-16 = 9, obtenu : " + _res.coins.pa );
        TEST.ASSERT.equal( _res.lines[ 1 ].qty, 16, "tirage « -4+1D20 » dé au max = -4+20 = 16, obtenu : " + _res.lines[ 1 ].qty );
        // dés au min (0) : -4+1d20 = -3 → borné à 0, la ligne ne part pas
        _values = [ 0 ];
        _cursor = 0;
        _res = LOOT.rollTemplate( { "name": "t", "lines": [ { "text": "-4+1D20 Potion de soins" } ], "coins": {} } );
        TEST.ASSERT.equal( _res.lines.length, 0, "total négatif borné à 0 : aucune ligne poussée, obtenu : " + _res.lines.length );
        TEST.ASSERT.ok( _res.rolls.join( " " ).indexOf( "borné à 0" ) !== -1, "le journal cite le bornage, obtenu : " + _res.rolls.join( " | " ) );
        // monnaie bornée à 0 aussi : 1-2d6 dés au max = -11 → 0 pièce
        _values = [ 0.99 ];
        _cursor = 0;
        _res = LOOT.rollTemplate( { "name": "t", "lines": [ { "text": "1-2d6 pa" } ], "coins": {} } );
        TEST.ASSERT.equal( _res.coins.pa, 0, "monnaie bornée à 0, obtenu : " + _res.coins.pa );
        // repli OU en expression : principal raté (jet 100 > 1 %), repli toujours
        _values = [ 0.99 ];
        _cursor = 0;
        _res = LOOT.rollTemplate( { "name": "t", "lines": [ { "text": "1% Épée longue / 3+2d6 Dague" } ], "coins": {} } );
        TEST.ASSERT.ok( _res.lines.length === 1 && _res.lines[ 0 ].item === "Dague" && _res.lines[ 0 ].qty === 15, "repli OU en expression tiré (3+12 = 15), obtenu : " + JSON.stringify( _res.lines ) );
    } );
    return TEST.withCleanup( _promise, function () { Math.random = _real_random; } );
} );

// Chaîne de replis « OU » (chacun avec son %/objet/qté), multi-runes sur objet
// magique, qté en mode %, et tirage en chaîne (premier OU gagnant)
TEST.RUNNER.register( "[LOOT] syntaxe avancée : chaîne de OU, multi-runes, % + qté, tirage en chaîne", function () {
    let _runes = [ "Puissance d'arme +1 (rune)", "Enflammée (rune)" ];
    // parse : la chaîne « / » produit une liste de replis
    let _chain = LOOT.parseLootLine( "25% Épée longue / 50% Dague / 10% 2 Potion de soins" );
    TEST.ASSERT.equal( _chain.pct, 25, "chaîne : pct principal" );
    TEST.ASSERT.equal( _chain.name, "Épée longue", "chaîne : objet principal" );
    TEST.ASSERT.equal( _chain.alternatives.length, 2, "chaîne : 2 replis, obtenu : " + _chain.alternatives.length );
    TEST.ASSERT.equal( _chain.alternatives[ 0 ].pct, 50, "repli 1 : 50 %" );
    TEST.ASSERT.equal( _chain.alternatives[ 0 ].name, "Dague", "repli 1 : objet" );
    TEST.ASSERT.equal( _chain.alternatives[ 1 ].pct, 10, "repli 2 : 10 %" );
    TEST.ASSERT.equal( _chain.alternatives[ 1 ].qty, 2, "repli 2 : qté 2" );
    TEST.ASSERT.equal( _chain.alternatives[ 1 ].name, "Potion de soins", "repli 2 : objet" );
    TEST.ASSERT.equal( _chain.fallback.name, "Dague", "compat : fallback = 1er repli" );
    // round-trip édition stable
    let _rt = LOOT.parseLineForForm( "25% Épée longue / 50% Dague / 10% 2 Potion de soins", _runes );
    TEST.ASSERT.equal( _rt.line.mode, "pct_fallback", "mode repli (chaîne)" );
    TEST.ASSERT.equal( _rt.line.alternatives.length, 2, "2 OU relus" );
    TEST.ASSERT.equal( LOOT.buildLineText( _rt.line ), "25% Épée longue / 50% Dague / 10% 2 Potion de soins", "round-trip chaîne de OU stable, obtenu : " + LOOT.buildLineText( _rt.line ) );
    // % + quantité
    let _pq = LOOT.parseLineForForm( "50% 2 Potion de soins", _runes );
    TEST.ASSERT.equal( _pq.line.mode, "pct", "50% 2 X = mode pct avec qté, obtenu : " + _pq.line.mode );
    TEST.ASSERT.equal( _pq.line.qty, 2, "qté relue" );
    TEST.ASSERT.equal( LOOT.buildLineText( _pq.line ), "50% 2 Potion de soins", "round-trip % + qté stable, obtenu : " + LOOT.buildLineText( _pq.line ) );
    // multi-runes sur un objet magique : UNE parenthèse, runes séparées par ", "
    let _mb = LOOT.buildLineText( { "mode": "always", "item": "Dague", "bonuses": [ "Puissance d'arme +1 (rune)", "Enflammée (rune)" ] } );
    TEST.ASSERT.equal( _mb, "Dague (Puissance d'arme +1, Enflammée)", "multi-runes dans UNE parenthèse, obtenu : " + _mb );
    let _mbp = LOOT.parseLineForForm( _mb, _runes );
    TEST.ASSERT.equal( _mbp.line.bonuses.length, 2, "2 runes relues, obtenu : " + JSON.stringify( _mbp.line.bonuses ) );
    TEST.ASSERT.equal( LOOT.buildLineText( _mbp.line ), _mb, "round-trip multi-runes stable" );
    // badge avec chaîne de replis
    TEST.ASSERT.equal( LOOT.lineBadge( "25% Épée longue / 50% Dague" ), "25% de chance · Épée longue  sinon  50% Dague", "lineBadge chaîne de OU, obtenu : " + LOOT.lineBadge( "25% Épée longue / 50% Dague" ) );
    // un OU a les mêmes attributs qu'une ligne : « ! » (magique), runes, qté
    let _am = LOOT.parseLootLine( "25% Épée longue / ! 50% 2 Dague (Enflammée)" );
    TEST.ASSERT.equal( _am.alternatives.length, 1, "OU magique : 1 repli" );
    TEST.ASSERT.equal( _am.alternatives[ 0 ].unidentified, true, "OU magique : « ! » lu sur le repli" );
    TEST.ASSERT.equal( _am.alternatives[ 0 ].qty, 2, "OU magique : qté 2" );
    TEST.ASSERT.equal( _am.alternatives[ 0 ].name, "Dague (Enflammée)", "OU magique : nom + rune, obtenu : " + _am.alternatives[ 0 ].name );
    let _am_rt = LOOT.parseLineForForm( "25% Épée longue / ! 50% 2 Dague (Enflammée)", _runes );
    TEST.ASSERT.equal( _am_rt.line.alternatives[ 0 ].unidentified, true, "édition : « ! » du OU relu" );
    TEST.ASSERT.equal( _am_rt.line.alternatives[ 0 ].bonuses.length, 1, "édition : rune du OU relue, obtenu : " + JSON.stringify( _am_rt.line.alternatives[ 0 ].bonuses ) );
    TEST.ASSERT.equal( LOOT.buildLineText( _am_rt.line ), "25% Épée longue / ! 50% 2 Dague (Enflammée)", "round-trip OU magique stable, obtenu : " + LOOT.buildLineText( _am_rt.line ) );
    TEST.ASSERT.equal( LOOT.lineBadge( "25% Épée longue / ! 50% Dague" ), "25% de chance · Épée longue  sinon  à identifier · 50% Dague", "lineBadge OU magique, obtenu : " + LOOT.lineBadge( "25% Épée longue / ! 50% Dague" ) );
    // tirage en chaîne (Math.random stubbé)
    let _real_random = Math.random;
    let _promise     = Promise.resolve().then( function () {
        // jets 41 : main 25 ✗, OU1 50 ✓ -> Dague (le 1er OU gagnant)
        Math.random = function () { return 0.40; };
        let _r1 = LOOT.rollTemplate( { "name": "t", "lines": [ { "text": "25% Épée longue / 50% Dague / 10% 2 Potion de soins" } ], "coins": {} } );
        TEST.ASSERT.equal( _r1.lines.length, 1, "chaîne : un seul objet obtenu" );
        TEST.ASSERT.equal( _r1.lines[ 0 ].item, "Dague", "le 1er OU dont le % réussit gagne, obtenu : " + _r1.lines[ 0 ].item );
        // jets 100 : tout échoue -> rien
        Math.random = function () { return 0.99; };
        let _r2 = LOOT.rollTemplate( { "name": "t", "lines": [ { "text": "25% Épée longue / 50% Dague" } ], "coins": {} } );
        TEST.ASSERT.equal( _r2.lines.length, 0, "tous les % échouent -> aucune ligne" );
        // jet 11 : main 25 ✓ -> objet principal avec sa quantité
        Math.random = function () { return 0.10; };
        let _r3 = LOOT.rollTemplate( { "name": "t", "lines": [ { "text": "25% 3 Épée longue / 50% Dague" } ], "coins": {} } );
        TEST.ASSERT.equal( _r3.lines[ 0 ].item, "Épée longue", "main réussi -> objet principal" );
        TEST.ASSERT.equal( _r3.lines[ 0 ].qty, 3, "la qté s'applique au résultat, obtenu : " + _r3.lines[ 0 ].qty );
        // repli à 100 % (ancien « / X ») : toujours donné si le main échoue
        Math.random = function () { return 0.99; };
        let _r4 = LOOT.rollTemplate( { "name": "t", "lines": [ { "text": "25% Épée longue +1 / Épée longue" } ], "coins": {} } );
        TEST.ASSERT.equal( _r4.lines.length, 1, "repli toujours : 1 ligne" );
        TEST.ASSERT.equal( _r4.lines[ 0 ].item, "Épée longue", "repli toujours = objet de base, obtenu : " + _r4.lines[ 0 ].item );
        // OU magique : le « ! » du repli gagnant est transmis à la ligne envoyée
        Math.random = function () { return 0.40; };
        let _r5 = LOOT.rollTemplate( { "name": "t", "lines": [ { "text": "25% Épée longue / ! 50% Dague" } ], "coins": {} } );
        TEST.ASSERT.equal( _r5.lines.length, 1, "OU magique : 1 ligne obtenue" );
        TEST.ASSERT.equal( _r5.lines[ 0 ].item, "Dague", "OU magique : le repli gagne, obtenu : " + _r5.lines[ 0 ].item );
        TEST.ASSERT.equal( _r5.lines[ 0 ].unidentified, true, "OU magique : « ! » du repli transmis, obtenu : " + _r5.lines[ 0 ].unidentified );
        // « ! » en tête de ligne couvre aussi les replis (compat)
        Math.random = function () { return 0.40; };
        let _r6 = LOOT.rollTemplate( { "name": "t", "lines": [ { "text": "! 25% Épée longue / 50% Dague" } ], "coins": {} } );
        TEST.ASSERT.equal( _r6.lines[ 0 ].item, "Dague", "« ! » de ligne : repli obtenu" );
        TEST.ASSERT.equal( _r6.lines[ 0 ].unidentified, true, "« ! » de ligne couvre le repli, obtenu : " + _r6.lines[ 0 ].unidentified );
    } );
    return TEST.withCleanup( _promise, function () { Math.random = _real_random; } );
} );

TEST.RUNNER.register( "[LOOT] corrélation à l'envoi : chaque ligne de l'entrée envoyée porte son kind résolu dans STUFFS", function () {
    let _res   = LOOT.rollTemplate( { "name": "t", "lines": [ { "text": "2 Épée longue" }, { "text": "1 Bidule inventé" } ], "coins": {} } );
    let _entry = LOOT.buildLootEntry( _res );
    TEST.ASSERT.equal( _entry.lines.length, 2, "Deux lignes tirées, obtenues : " + _entry.lines.length );
    if ( _entry.lines.length === 2 ) {
        TEST.ASSERT.equal( _entry.lines[ 0 ].kind, LOOT.getKindOfName( "Épée longue" ), "La ligne « Épée longue » porte le kind résolu dans STUFFS, attendu : " + LOOT.getKindOfName( "Épée longue" ) + ", obtenu : " + _entry.lines[ 0 ].kind );
        TEST.ASSERT.equal( _entry.lines[ 1 ].kind, "other", "Un nom hors dataset retombe sur « other », obtenu : " + _entry.lines[ 1 ].kind );
    }
    // Relecture côté joueur : le kind posé à l'envoi est conservé, et un vieux
    // save sans kind le résout à la relecture (même repli que la prise)
    let _character = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge" );
    if ( !_character ) { return Promise.resolve(); }
    _character.getLoot().updateData( [ _entry, { "uuid": "loot__corr_old", "name": "vieux save", "lines": [ { "item": "Cotte de mailles", "qty": 1, "qty_total": 1 } ], "coins": {}, "coins_total": {}, "note": "", "rolls": [], "found": false } ] );
    let _new_entry = _character.getLoot().getContentByUUID( _entry.uuid );
    TEST.ASSERT.notNull( _new_entry, "L'entrée envoyée est relue" );
    if ( _new_entry ) {
        TEST.ASSERT.equal( _new_entry.getLineKind( 0 ), LOOT.getKindOfName( "Épée longue" ), "Ligne envoyée avec kind : conservé à la relecture, obtenu : " + _new_entry.getLineKind( 0 ) );
    }
    let _old_entry = _character.getLoot().getContentByUUID( "loot__corr_old" );
    TEST.ASSERT.notNull( _old_entry, "L'entrée de vieux save est relue" );
    if ( _old_entry ) {
        TEST.ASSERT.equal( _old_entry.getLineKind( 0 ), LOOT.getKindOfName( "Cotte de mailles" ), "Vieux save sans kind : résolu à la relecture via STUFFS, obtenu : " + _old_entry.getLineKind( 0 ) );
    }
    // Nettoyage pour laisser la suite propre
    _character.getLoot().removeAllLoot();
    _character.doActionAfter( "event__loot__reloaded", { "param__loot__status": "ok", "param__loot__count": 0, "param__loot__kept": 0 } );
    return TEST.wait();
} );

TEST.RUNNER.register( "[LOOT] templates cumulatifs : resolveTemplate fusionne lignes/coins/notes (hérités d'abord, récursif, dédup, cycles ignorés)", function () {
    let _templates = [
        { "name": "Voleur", "lines": [ { "text": "2d6 pa" }, { "text": "Dague" } ], "coins": { "pa": 5 }, "note": "note voleur" },
        { "name": "Garde", "inherits": [ "Voleur" ], "lines": [ { "text": "Épée longue" } ], "coins": { "pa": 2, "po": 1 }, "note": "" },
        { "name": "Assassin", "inherits": [ "Garde", "Voleur" ], "lines": [ { "text": "Potion de soins" } ], "coins": { "po": 3 }, "note": "note assassin" },
        { "name": "CycleA", "inherits": [ "CycleB" ], "lines": [ { "text": "A" } ], "coins": {}, "note": "" },
        { "name": "CycleB", "inherits": [ "CycleA" ], "lines": [ { "text": "B" } ], "coins": {}, "note": "" }
    ];
    // Assassin hérite de Garde (qui hérite de Voleur) + Voleur directement :
    // Voleur n'est cumulé qu'une seule fois (dédup par nom)
    let _res = LOOT.resolveTemplate( _templates[ 2 ], _templates );
    TEST.ASSERT.equal( _res.name, "Assassin", "Le nom de l'entrée résolue = celui du template coché, obtenu : " + _res.name );
    TEST.ASSERT.deepEqual( _res.lines.map( function ( l ) { return l.text; } ), [ "2d6 pa", "Dague", "Épée longue", "Potion de soins" ], "Lignes : hérités d'abord (récursif), puis propres, Voleur une seule fois, obtenus : " + _res.lines.map( function ( l ) { return l.text; } ).join( " | " ) );
    TEST.ASSERT.equal( _res.coins.pa, 7, "Coins fixes pa sommés (5+2), obtenu : " + _res.coins.pa );
    TEST.ASSERT.equal( _res.coins.po, 4, "Coins fixes po sommés (1+3), obtenu : " + _res.coins.po );
    TEST.ASSERT.equal( _res.note, "note voleur — note assassin", "Notes jointes « — », obtenu : [" + _res.note + "]" );
    TEST.ASSERT.deepEqual( _res.inherited_names, [ "Garde", "Voleur" ], "inherited_names (Garde hérite déjà de Voleur, pas de doublon dans la liste aplatie des directs+indirects nommés), obtenu : " + _res.inherited_names.join( "," ) );
    // cycle A↔B : termine, 2 lignes (B puis A)
    let _cyc = LOOT.resolveTemplate( _templates[ 3 ], _templates );
    TEST.ASSERT.equal( _cyc.lines.length, 2, "Cycle A↔B ignoré : 2 lignes, obtenues : " + _cyc.lines.length );
    // vieux template sans inherits = lui-même
    let _plain = LOOT.resolveTemplate( _templates[ 0 ], _templates );
    TEST.ASSERT.equal( _plain.lines.length, 2, "Template sans inherits : résolu tel quel, obtenu : " + _plain.lines.length );
    TEST.ASSERT.equal( _plain.inherited_names.length, 0, "Pas d'héritage, obtenu : " + _plain.inherited_names.length );
    // le tirage d'un template résolu cite l'héritage dans le journal des jets
    let _rolled = LOOT.rollTemplate( _res );
    TEST.ASSERT.ok( _rolled.rolls[ 0 ] === "hérite de Garde, Voleur", "Le journal du tirage cite les hérités en tête, obtenu : [" + _rolled.rolls[ 0 ] + "]" );
    return Promise.resolve();
} );

TEST.RUNNER.register( "[LOOT] ancien loot sans display_name : provenance = commentaire du drop, sinon nom de l'entrée", function () {
    TEST.RESET.sheet();
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.NotificationsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _gobelin = TEST_lootEntryGobelin(); // sans champ comment -> la provenance retombe sur le nom
        let _voleur  = {
            "uuid"        : "loot__voleur",
            "name"        : "Voleur",
            "lines"       : [ { "item": "Dague", "qty": 1, "qty_total": 1 } ],
            "coins"       : { "pp": 0, "po": 0, "pa": 0, "pc": 0 },
            "coins_total" : { "pp": 0, "po": 0, "pa": 0, "pc": 0 },
            "note"        : "",
            "rolls"       : [],
            "comment"     : "voleur - niv1",
            "found"       : false
        };
        TEST_injectLoot( [ _gobelin, _voleur ] );
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        let _entry     = _character.getLoot().getContentByUUID( "loot__voleur" );
        TEST.ASSERT.notNull( _entry, "L'entrée Voleur devrait exister" );
        TEST.ASSERT.equal( _entry.getComment(), "voleur - niv1", "getComment relit le champ posé à l'envoi" );
        TEST.ASSERT.equal( _character.getLoot().getContentByUUID( "loot__test1" ).getComment(), "", "Sans champ comment, getComment = vide (repli sur le nom à la prise)" );
        // le save de l'entrée loot porte le commentaire
        let _saved      = _character.getDataToSave();
        let _loot_saved = null;
        _saved.loot.forEach( function ( l ) { if ( l.uuid === "loot__voleur" ) { _loot_saved = l; } } );
        TEST.ASSERT.equal( _loot_saved ? _loot_saved.comment : null, "voleur - niv1", "Le save de l'entrée loot porte comment" );
        // prise de la dague (ligne 0 du Voleur) hors ligne
        let _card = TEST_lootPane().querySelector( ".notes-loot-card[data-uuid='loot__voleur']" );
        TEST.ASSERT.notNull( _card, "La carte du Voleur devrait etre rendue" );
        TEST_lootLine( _card, 0 ).querySelector( ".notes-loot-take-btn.all" ).click();
        return TEST.wait();
    } ).then( function () {
        let _dague = TEST_findStuff( "Dague" );
        TEST.ASSERT.notNull( _dague, "La dague devrait etre au sac à dos" );
        TEST.ASSERT.equal( _dague ? _dague.comment : null, "voleur - niv1", "Le commentaire de l'objet pris = la provenance du drop, obtenu : " + ( _dague ? JSON.stringify( _dague.comment ) : "null" ) );
        // prise de l'épée longue (Gobelin, sans champ comment) : repli sur le nom de l'entrée
        let _card = TEST_lootPane().querySelector( ".notes-loot-card[data-uuid='loot__test1']" );
        TEST_lootLine( _card, 1 ).querySelector( ".notes-loot-take-btn.all" ).click();
        return TEST.wait();
    } ).then( function () {
        let _epee = TEST_findStuff( "Épée longue" );
        TEST.ASSERT.notNull( _epee, "L'épée longue devrait etre au sac" );
        TEST.ASSERT.equal( _epee ? _epee.comment : null, "Gobelin", "Sans champ commentaire, la provenance = le nom de l'entrée (PNJ/coffre), obtenu : " + ( _epee ? JSON.stringify( _epee.comment ) : "null" ) );
        // persistance : le save de l'objet porte le commentaire de provenance
        let _saved = CONTROLLER.Character.current_character.getDataToSave();
        let _found = null;
        _saved.stuffs.forEach( function ( st ) { if ( st.value === "Dague" ) { _found = st; } } );
        TEST.ASSERT.notNull( _found, "La dague devrait etre dans le save" );
        TEST.ASSERT.equal( _found ? _found.comment : null, "voleur - niv1", "Le save de l'objet porte le commentaire de provenance" );
        // pile empilable : la provenance suit une pile sans commentaire (Flèche, 10x)
        let _card = TEST_lootPane().querySelector( ".notes-loot-card[data-uuid='loot__test1']" );
        TEST_lootLine( _card, 2 ).querySelector( ".notes-loot-take-btn.all" ).click();
        return TEST.wait();
    } ).then( function () {
        let _fleche = TEST_findStuff( "Flèche" );
        TEST.ASSERT.notNull( _fleche, "Les flèches devraient etre au sac" );
        TEST.ASSERT.equal( _fleche ? _fleche.comment : null, "Gobelin", "La pile créée porte aussi la provenance, obtenu : " + ( _fleche ? JSON.stringify( _fleche.comment ) : "null" ) );
    } );
} );

TEST.RUNNER.register( "[LOOT] nom joueur = lot + provenance sur la carte, les objets et les deux journaux", function () {
    let _display_name = "2 voleurs niv 1 — voleur - niv1";
    TEST.RESET.sheet();
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.NotificationsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        TEST_injectLoot( [
            {
                "uuid"         : "loot__lot_nomme",
                "name"         : "2 voleurs niv 1",
                "display_name" : _display_name,
                "lines"        : [ { "item": "Dague", "qty": 1, "qty_total": 1 } ],
                "coins"        : { "pp": 0, "po": 2, "pa": 0, "pc": 0 },
                "coins_total"  : { "pp": 0, "po": 2, "pa": 0, "pc": 0 },
                "note"         : "",
                "rolls"        : [],
                "comment"      : "voleur - niv1",
                "found"        : false
            },
            {
                "uuid"         : "loot__lot_sans_comment",
                "name"         : "Coffre du pont",
                "display_name" : "Coffre du pont",
                "lines"        : [ { "item": "Épée longue", "qty": 1, "qty_total": 1 } ],
                "coins"        : { "pp": 0, "po": 0, "pa": 0, "pc": 0 },
                "coins_total"  : { "pp": 0, "po": 0, "pa": 0, "pc": 0 },
                "note"         : "",
                "rolls"        : [],
                "comment"      : "",
                "found"        : false
            }
        ] );
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        let _entry     = _character.getLoot().getContentByUUID( "loot__lot_nomme" );
        TEST.ASSERT.equal( _entry.getName(), "2 voleurs niv 1", "Le nom brut reste le nom du lot" );
        TEST.ASSERT.equal( _entry.getComment(), "voleur - niv1", "Le commentaire brut reste la provenance seule" );
        TEST.ASSERT.equal( _entry.getDisplayName(), _display_name, "getDisplayName = lot + provenance" );
        TEST.ASSERT.equal( _entry.getProvenance(), _display_name, "getProvenance = le même nom joueur" );
        let _card = TEST_lootPane().querySelector( ".notes-loot-card[data-uuid='loot__lot_nomme']" );
        TEST.ASSERT.equal( _card.querySelector( ".notes-loot-card-name" ).textContent, "Loot — " + _display_name, "La carte affiche le nom joueur complet, obtenu : " + _card.querySelector( ".notes-loot-card-name" ).textContent );
        let _card_sans = TEST_lootPane().querySelector( ".notes-loot-card[data-uuid='loot__lot_sans_comment']" );
        TEST.ASSERT.equal( _card_sans.querySelector( ".notes-loot-card-name" ).textContent, "Loot — Coffre du pont", "Sans commentaire, la carte affiche le seul nom du lot" );
        TEST_lootLine( _card, 0 ).querySelector( ".notes-loot-take-btn.all" ).click();
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        let _dague     = TEST_findStuff( "Dague" );
        TEST.ASSERT.equal( _dague ? _dague.comment : null, _display_name, "Le commentaire de l'objet = lot + provenance, obtenu : " + ( _dague && _dague.comment ) );
        let _stuffs_pane = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "']" );
        let _comment_cell = _stuffs_pane.querySelector( ".stuffs-entry[data-value='Dague'] .stuffs-entry-comment" );
        TEST.ASSERT.equal( _comment_cell ? _comment_cell.textContent : null, _display_name, "La colonne Commentaire affiche le nom joueur complet" );
        let _journal_label = _character.getStuffs().getJournalEntries()[ 0 ].label;
        TEST.ASSERT.equal( _journal_label, "Fouille : 1× Dague (" + _display_name + ")", "Le journal équipement cite le nom joueur complet, obtenu : " + _journal_label );
        let _journal_dom = _stuffs_pane.querySelector( ".stuffs-journal-entry-label" );
        TEST.ASSERT.equal( _journal_dom ? _journal_dom.textContent : null, _journal_label, "Le journal équipement rendu porte le même libellé" );
        let _card = TEST_lootPane().querySelector( ".notes-loot-card[data-uuid='loot__lot_nomme']" );
        TEST_lootLine( _card, 1 ).querySelector( ".notes-loot-take-btn.all" ).click();
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        let _coins_label = _character.getCoins().getJournalEntries()[ 0 ].label;
        TEST.ASSERT.equal( _coins_label, "Fouille : " + _display_name, "Le journal argent cite le nom joueur complet, obtenu : " + _coins_label );
        let _coins_dom = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-coins-entry-label" );
        TEST.ASSERT.equal( _coins_dom ? _coins_dom.textContent : null, _coins_label, "Le journal argent rendu porte le même libellé" );
        let _card = TEST_lootPane().querySelector( ".notes-loot-card[data-uuid='loot__lot_sans_comment']" );
        TEST_lootLine( _card, 0 ).querySelector( ".notes-loot-take-btn.all" ).click();
        return TEST.wait();
    } ).then( function () {
        let _epee = TEST_findStuff( "Épée longue" );
        TEST.ASSERT.equal( _epee ? _epee.comment : null, "Coffre du pont", "Sans commentaire, l'objet porte le seul nom du lot, obtenu : " + ( _epee && _epee.comment ) );
        let _saved = CONTROLLER.Character.current_character.getDataToSave();
        let _saved_loot = null;
        let _saved_stuff = null;
        _saved.loot.forEach( function ( entry ) { if ( entry.uuid === "loot__lot_nomme" ) { _saved_loot = entry; } } );
        _saved.stuffs.forEach( function ( stuff ) { if ( stuff.value === "Dague" ) { _saved_stuff = stuff; } } );
        TEST.ASSERT.equal( _saved_loot ? _saved_loot.display_name : null, _display_name, "Le save de l'entrée loot persiste display_name" );
        TEST.ASSERT.equal( _saved_stuff ? _saved_stuff.comment : null, _display_name, "Le save de l'objet persiste le nom joueur complet" );
        let _character = CONTROLLER.Character.current_character;
        _character.getLoot().updateData( [ _saved_loot ] );
        let _reloaded = _character.getLoot().getContentByUUID( "loot__lot_nomme" );
        TEST.ASSERT.equal( _reloaded ? _reloaded.getDisplayName() : null, _display_name, "Après relecture du save, la carte retrouvera le nom joueur complet" );
        TEST.ASSERT.equal( _reloaded ? _reloaded.getProvenance() : null, _display_name, "Après relecture du save, la provenance reste le nom joueur complet" );
    } );
} );

TEST.RUNNER.register( "[LOOT] pile existante : la dernière prise remplace l'ancien nom de template dans le formulaire", function () {
    let _display_name = "Coffre — rêve";
    let _promise = Promise.resolve().then( function () {
        TEST.RESET.sheet();
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.NotificationsWindow.NAME );
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        TEST_injectLoot( [ {
            "uuid"         : "loot__ancien_template",
            "name"         : "objet temp de transfert (copie)",
            "display_name" : "",
            "lines"        : [ { "item": "Flèche", "qty": 1, "qty_total": 1 } ],
            "coins"        : { "pp": 0, "po": 0, "pa": 0, "pc": 0 },
            "coins_total"  : { "pp": 0, "po": 0, "pa": 0, "pc": 0 },
            "note"         : "",
            "rolls"        : [],
            "comment"      : "",
            "found"        : false
        } ] );
        return TEST.wait();
    } ).then( function () {
        let _card = TEST_lootPane().querySelector( ".notes-loot-card[data-uuid='loot__ancien_template']" );
        TEST_lootLine( _card, 0 ).querySelector( ".notes-loot-take-btn.all" ).click();
        return TEST.wait();
    } ).then( function () {
        let _fleche = TEST_findStuff( "Flèche" );
        TEST.ASSERT.equal( _fleche ? _fleche.comment : null, "objet temp de transfert (copie)", "Pre-condition : la pile porte l'ancien nom du template" );
        TEST_injectLoot( [ {
            "uuid"         : "loot__nouveau_lot",
            "name"         : "Coffre",
            "display_name" : _display_name,
            "lines"        : [ { "item": "Flèche", "qty": 2, "qty_total": 2 } ],
            "coins"        : { "pp": 0, "po": 0, "pa": 0, "pc": 0 },
            "coins_total"  : { "pp": 0, "po": 0, "pa": 0, "pc": 0 },
            "note"         : "",
            "rolls"        : [],
            "comment"      : "rêve",
            "found"        : false
        } ] );
        return TEST.wait();
    } ).then( function () {
        let _card = TEST_lootPane().querySelector( ".notes-loot-card[data-uuid='loot__nouveau_lot']" );
        TEST_lootLine( _card, 0 ).querySelector( ".notes-loot-take-btn.all" ).click();
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        let _fleche    = TEST_findStuff( "Flèche" );
        TEST.ASSERT.equal( _fleche ? _fleche.quantity : null, 3, "Les deux prises alimentent la MÊME pile, quantité obtenue : " + ( _fleche && _fleche.quantity ) );
        TEST.ASSERT.equal( _fleche ? _fleche.comment : null, _display_name, "La dernière provenance remplace l'ancien nom du template, obtenu : " + ( _fleche && _fleche.comment ) );
        let _journal = _character.getStuffs().getJournalEntries();
        let _label   = _journal[ _journal.length - 1 ].label;
        TEST.ASSERT.equal( _label, "Fouille : 2× Flèche (" + _display_name + ")", "Le journal de la nouvelle prise porte le nouveau lot, obtenu : " + _label );
        let _gear = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-entry[data-value='Flèche'] .stuffs-entry-edit" );
        TEST.ASSERT.notNull( _gear, "La roue crantée de la pile est rendue" );
        _gear.click();
        return TEST.wait();
    } ).then( function () {
        let _input = document.querySelector( "body > .popup .stuffs-edit-popup .stuffs-form-popup-comment-input" );
        TEST.ASSERT.notNull( _input, "Le formulaire d'édition est ouvert" );
        TEST.ASSERT.equal( _input ? _input.value : null, _display_name, "Le formulaire affiche le nouveau lot et non l'ancien template, obtenu : " + ( _input && _input.value ) );
        let _saved = CONTROLLER.Character.current_character.getDataToSave();
        let _saved_stuff = null;
        _saved.stuffs.forEach( function ( stuff ) { if ( stuff.value === "Flèche" ) { _saved_stuff = stuff; } } );
        TEST.ASSERT.equal( _saved_stuff ? _saved_stuff.comment : null, _display_name, "Le save de la pile porte la dernière provenance" );
    } );
    return TEST.withCleanup( _promise, function () { TEST.RESET.sheet(); } );
} );

// Prix défini au template (suffixe « [15 po] ») : invisible sur la feuille
// joueur (décision utilisateur), posé sur l'objet à la prise, conversion à la
// Fin du rêve où il PRIME sur le prix du dataset, revente (le MJ consulte ses
// templates — le badge de liste admin l'affiche).
TEST.RUNNER.register( "[LOOT] prix « [15 po] » : parse, génération, round-trip, badge, tirage", function () {
    // suffixe prix en fin de segment (ligne principale comme replis OU)
    let _parsed = LOOT.parseLootLine( "Broche en argent [15 po]" );
    TEST.ASSERT.equal( _parsed.name, "Broche en argent", "Le nom est débarrassé du suffixe prix, obtenu : " + _parsed.name );
    TEST.ASSERT.equal( _parsed.price, "15 po", "Le prix est parsé, obtenu : " + _parsed.price );
    let _parsed_alts = LOOT.parseLootLine( "25% 2 Dague [5 pa] / 50% Rapière [8 po] / Targe" );
    TEST.ASSERT.equal( _parsed_alts.price, "5 pa", "Prix de la ligne principale, obtenu : " + _parsed_alts.price );
    TEST.ASSERT.equal( _parsed_alts.alternatives[ 0 ].price, "8 po", "Prix du premier repli, obtenu : " + _parsed_alts.alternatives[ 0 ].price );
    TEST.ASSERT.equal( _parsed_alts.alternatives[ 1 ].price, "", "Un repli sans prix garde un prix vide" );
    // crochet qui n'est PAS un prix valide : le texte reste entier (comportement d'avant)
    let _parsed_bracket = LOOT.parseLootLine( "Broche [abc]" );
    TEST.ASSERT.equal( _parsed_bracket.name, "Broche [abc]", "Un crochet non-prix reste dans le nom, obtenu : " + _parsed_bracket.name );
    TEST.ASSERT.equal( _parsed_bracket.price, "", "Pas de prix parsé sur un crochet invalide" );
    // ligne monnaie inchangée
    let _parsed_coin = LOOT.parseLootLine( "30 po" );
    TEST.ASSERT.equal( _parsed_coin.coin, "po", "La ligne monnaie reste de l'argent" );
    TEST.ASSERT.equal( _parsed_coin.qty, 30, "Montant 30 relu, obtenu : " + _parsed_coin.qty );
    TEST.ASSERT.equal( _parsed_coin.price, "", "Pas de prix sur une monnaie" );
    // helpers de prix
    TEST.ASSERT.equal( LOOT.parsePriceText( "15 po" ), "15 po", "Prix simple normalisé" );
    TEST.ASSERT.equal( LOOT.parsePriceText( "1,5 pp" ), "1.5 pp", "Décimale virgule normalisée, obtenu : " + LOOT.parsePriceText( "1,5 pp" ) );
    TEST.ASSERT.isNull( LOOT.parsePriceText( "15" ), "Sans monnaie = invalide" );
    TEST.ASSERT.isNull( LOOT.parsePriceText( "abc" ), "Texte libre = invalide" );
    TEST.ASSERT.equal( LOOT.priceTextToPc( "15 po" ), 1500, "15 po = 1500 pc, obtenu : " + LOOT.priceTextToPc( "15 po" ) );
    TEST.ASSERT.equal( LOOT.priceTextToPc( "1,5 po" ), 150, "1,5 po = 150 pc, obtenu : " + LOOT.priceTextToPc( "1,5 po" ) );
    TEST.ASSERT.equal( LOOT.priceTextToPc( "2 pa" ), 20, "2 pa = 20 pc, obtenu : " + LOOT.priceTextToPc( "2 pa" ) );
    TEST.ASSERT.isNull( LOOT.priceTextToPc( "" ), "Prix vide = null (repli dataset à la conversion)" );
    // round-trip formulaire : parseLineForForm -> buildLineText
    let _form = LOOT.parseLineForForm( "!Épée longue (Puissance d'arme +1) [20 po]", [ "Puissance d'arme +1 (rune)" ] );
    TEST.ASSERT.equal( _form.line.price, "20 po", "Le formulaire relit le prix, obtenu : " + _form.line.price );
    TEST.ASSERT.equal( _form.line.item, "Épée longue", "Le nom reste séparé des runes, obtenu : " + _form.line.item );
    let _rebuilt = LOOT.buildLineText( { "mode": "always", "item": _form.line.item, "bonuses": _form.line.bonuses, "unidentified": true, "price": _form.line.price, "qty_text": "" } );
    TEST.ASSERT.equal( _rebuilt, "! Épée longue (Puissance d'arme +1) [20 po]", "La syntaxe régénérée porte le prix, obtenue : " + _rebuilt );
    let _form_alts = LOOT.parseLineForForm( "25% 2 Dague [5 pa] / 50% Rapière [8 po]", [] );
    let _rebuilt_alts = LOOT.buildLineText( { "mode": "pct_fallback", "item": _form_alts.line.item, "pct": _form_alts.line.pct, "qty_text": _form_alts.line.qty_text, "price": _form_alts.line.price, "alternatives": _form_alts.line.alternatives } );
    TEST.ASSERT.equal( _rebuilt_alts, "25% 2 Dague [5 pa] / 50% Rapière [8 po]", "Round-trip avec replis prixés, obtenu : " + _rebuilt_alts );
    // badge de liste : le prix y est visible (le MJ consulte ses templates)
    TEST.ASSERT.ok( LOOT.lineBadge( "Broche en argent [15 po]" ).indexOf( "[15 po]" ) !== -1, "Le badge affiche le prix, obtenu : " + LOOT.lineBadge( "Broche en argent [15 po]" ) );
    // le tirage porte le prix jusqu'à l'entrée envoyée
    let _roll = LOOT.rollTemplate( { "name": "T", "lines": [ { "text": "Broche en argent [15 po]" } ], "coins": {} } );
    TEST.ASSERT.equal( _roll.lines[ 0 ].price, "15 po", "Le tirage conserve le prix, obtenu : " + _roll.lines[ 0 ].price );
    let _entry = LOOT.buildLootEntry( _roll, "" );
    TEST.ASSERT.equal( _entry.lines[ 0 ].price, "15 po", "L'entrée envoyée porte le prix, obtenu : " + _entry.lines[ 0 ].price );
} );

TEST.RUNNER.register( "[LOOT] prix posé sur l'objet à la prise : save, relecture, empilement (dernière prise)", function () {
    TEST.RESET.sheet();
    let _promise = TEST.clickTab( ".character-sheet-windows", CHARACTER.NotificationsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        TEST_injectLoot( [ {
            "uuid"         : "loot__prix1",
            "name"         : "Coffre aux prix",
            "lines"        : [
                { "item": "Flèche", "qty": 4, "qty_total": 4, "price": "2 pa" },
                { "item": "Broche en argent", "qty": 1, "qty_total": 1, "price": "15 po" }
            ],
            "coins"        : { "pp": 0, "po": 0, "pa": 0, "pc": 0 },
            "coins_total"  : { "pp": 0, "po": 0, "pa": 0, "pc": 0 },
            "note"         : "",
            "rolls"        : [],
            "found"        : false
        } ] );
        return TEST.wait();
    } ).then( function () {
        let _card = TEST_lootPane().querySelector( ".notes-loot-card[data-uuid='loot__prix1']" );
        TEST_lootLine( _card, 0 ).querySelector( ".notes-loot-take-btn.all" ).click();
        return TEST.wait();
    } ).then( function () {
        let _fleche = TEST_findStuff( "Flèche" );
        TEST.ASSERT.notNull( _fleche, "Les flèches devraient être au sac" );
        TEST.ASSERT.equal( _fleche ? _fleche.price : null, "2 pa", "Le prix du template est posé sur l'objet, obtenu : " + ( _fleche && _fleche.price ) );
        TEST.ASSERT.equal( _fleche ? _fleche.getPricePc() : null, 20, "2 pa = 20 pc, obtenu : " + ( _fleche && _fleche.getPricePc() ) );
        let _card = TEST_lootPane().querySelector( ".notes-loot-card[data-uuid='loot__prix1']" );
        TEST_lootLine( _card, 1 ).querySelector( ".notes-loot-take-btn.all" ).click();
        return TEST.wait();
    } ).then( function () {
        let _broche = TEST_findStuff( "Broche en argent" );
        TEST.ASSERT.equal( _broche ? _broche.price : null, "15 po", "Prix posé sur la broche (nom libre), obtenu : " + ( _broche && _broche.price ) );
        TEST.ASSERT.equal( _broche ? _broche.getPricePc() : null, 1500, "15 po = 1500 pc, obtenu : " + ( _broche && _broche.getPricePc() ) );
        // save : le prix voyage dans le save des stuffs
        let _saved = CONTROLLER.Character.current_character.getDataToSave();
        let _saved_broche = null;
        _saved.stuffs.forEach( function ( s ) { if ( s.value === "Broche en argent" ) { _saved_broche = s; } } );
        TEST.ASSERT.equal( _saved_broche ? _saved_broche.price : null, "15 po", "Le save de l'objet porte le prix, obtenu : " + ( _saved_broche && _saved_broche.price ) );
        // relecture en mémoire : le prix est restauré
        let _reloaded = new CHARACTER.Current();
        _reloaded.updateData( _saved );
        _reloaded.doActionAfter( "event__data_loaded__done", { "param__current_character__object": _reloaded } );
        let _r_broche = null;
        let _r_stuffs = _reloaded.getStuffs();
        for ( let i = 0; i < _r_stuffs.getSize(); i++ ) {
            if ( _r_stuffs.getContent( i ).value === "Broche en argent" ) {
                _r_broche = _r_stuffs.getContent( i );
            }
        }
        TEST.ASSERT.equal( _r_broche ? _r_broche.price : null, "15 po", "La relecture restaure le prix, obtenu : " + ( _r_broche && _r_broche.price ) );
        // empilement : une nouvelle prise du même objet empilable avec un autre
        // prix remplace l'ancien (même règle que la provenance)
        TEST_injectLoot( [ {
            "uuid"         : "loot__prix2",
            "name"         : "Autre coffre",
            "lines"        : [ { "item": "Flèche", "qty": 2, "qty_total": 2, "price": "5 pa" } ],
            "coins"        : { "pp": 0, "po": 0, "pa": 0, "pc": 0 },
            "coins_total"  : { "pp": 0, "po": 0, "pa": 0, "pc": 0 },
            "note"         : "",
            "rolls"        : [],
            "found"        : false
        } ] );
        return TEST.wait();
    } ).then( function () {
        let _card = TEST_lootPane().querySelector( ".notes-loot-card[data-uuid='loot__prix2']" );
        TEST_lootLine( _card, 0 ).querySelector( ".notes-loot-take-btn.all" ).click();
        return TEST.wait();
    } ).then( function () {
        let _fleche = TEST_findStuff( "Flèche" );
        TEST.ASSERT.equal( _fleche ? _fleche.quantity : null, 6, "La pile empile toujours, quantité obtenue : " + ( _fleche && _fleche.quantity ) );
        TEST.ASSERT.equal( _fleche ? _fleche.price : null, "5 pa", "La dernière prise remplace le prix de la pile, obtenu : " + ( _fleche && _fleche.price ) );
        // le prix ne s'affiche NULLE PART sur la feuille joueur (décision utilisateur)
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.StuffsWindow.NAME );
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _pane = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "']" );
        let _card_dom = _pane ? _pane.querySelector( ".stuffs-entry[data-value='Broche en argent']" ) : null;
        TEST.ASSERT.notNull( _card_dom, "La carte de la broche est rendue dans l'onglet Équipement" );
        TEST.ASSERT.ok( _card_dom && _card_dom.textContent.indexOf( "15 po" ) === -1, "Le prix ne doit PAS être affiché sur la feuille joueur, obtenu : " + ( _card_dom && _card_dom.textContent ) );
        let _fleche_dom = _pane ? _pane.querySelector( ".stuffs-entry[data-value='Flèche']" ) : null;
        TEST.ASSERT.ok( _fleche_dom && _fleche_dom.textContent.indexOf( "5 pa" ) === -1, "Idem pour la pile de flèches, obtenu : " + ( _fleche_dom && _fleche_dom.textContent ) );
    } );
    return TEST.withCleanup( _promise, function () { TEST.RESET.sheet(); } );
} );

TEST.RUNNER.register( "[LOOT] Fin du rêve : conversion au prix du template, qui prime sur le dataset", function () {
    TEST.RESET.sheet();
    let _character = CONTROLLER.Character.current_character;
    // prix dataset de référence, calculés (jamais figés dans le test)
    let _dataset_dague_pc  = STUFFS.priceToPc( STUFFS.getByName( "Dague" ) ) || 0;
    let _dataset_fleche_pc = STUFFS.priceToPc( STUFFS.getByName( "Flèche" ) ) || 0;
    TEST.ASSERT.notEqual( _dataset_dague_pc, 9900, "Pré-condition : le prix dataset de la Dague ne doit pas valoir le prix template du test" );
    let _promise = Promise.resolve().then( function () {
        // setup domaine : trois objets au Vestibule — broche sans prix dataset
        // mais prix template, dague dont le prix template PRIME sur le dataset,
        // flèche sans prix template (repli sur le dataset)
        let _stuffs = _character.getStuffs();
        _stuffs.addStuffQuantity( "other", "Broche en argent", 1, STUFF.DREAM_LOCATION, false, null, "15 po" );
        _stuffs.addStuffQuantity( "weapon", "Dague", 1, STUFF.DREAM_LOCATION, false, null, "99 po" );
        _stuffs.addStuffQuantity( "weapon", "Flèche", 1, STUFF.DREAM_LOCATION, false, null, null );
        return TEST.wait();
    } ).then( function () {
        // geste réel : sortie du rêve (le contrôleur route au personnage, qui
        // appelle endDream — conversion des non magiques du Vestibule)
        CONTROLLER.Main.doActionAfter( "event__dream__toggle", { "param__dream__active": false } );
        return TEST.wait();
    } ).then( function () {
        let _expected_pc = 1500 + 9900 + _dataset_fleche_pc;
        let _coins       = _character.getCoins();
        let _dream_pc    = STUFF.coinsToPc( _coins.getAmountsByLocation( STUFF.DREAM_LOCATION ) );
        TEST.ASSERT.equal( _dream_pc, _expected_pc, "Conversion : broche 15 po (template) + dague 99 po (template prime sur les " + _dataset_dague_pc + " pc du dataset) + flèche au prix dataset (" + _dataset_fleche_pc + " pc), obtenu : " + _dream_pc );
        TEST.ASSERT.isNull( TEST_findStuff( "Broche en argent" ), "La broche convertie est retirée" );
        TEST.ASSERT.isNull( TEST_findStuff( "Dague" ), "La dague convertie est retirée" );
        TEST.ASSERT.isNull( TEST_findStuff( "Flèche" ), "La flèche convertie est retirée" );
        // le journal trace la conversion au prix du template
        let _journal = _character.getStuffs().getJournalEntries();
        let _labels  = _journal.map( function ( e ) { return e.label || ""; } ).join( " | " );
        TEST.ASSERT.ok( _labels.indexOf( "converti en 1500 pc" ) !== -1, "Le journal cite les 1500 pc de la broche, obtenu : " + _labels );
        TEST.ASSERT.ok( _labels.indexOf( "converti en 9900 pc" ) !== -1, "Le journal cite les 9900 pc de la dague (prix template), obtenu : " + _labels );
        // save/relecture : la bourse convertie survit
        let _saved = _character.getDataToSave();
        let _reloaded = new CHARACTER.Current();
        _reloaded.updateData( _saved );
        _reloaded.doActionAfter( "event__data_loaded__done", { "param__current_character__object": _reloaded } );
        TEST.ASSERT.equal( STUFF.coinsToPc( _reloaded.getCoins().getAmountsByLocation( STUFF.DREAM_LOCATION ) ), _expected_pc, "La bourse convertie survit à la relecture" );
    } );
    return TEST.withCleanup( _promise, function () { TEST.RESET.sheet(); } );
} );

// Trait de lot « onirique free » (LOOT.ONIRIQUE_FREE_KEY) : les objets pris
// portent le flag dream_free et sont SUPPRIMÉS à la Fin du rêve — magique ou
// non, SANS conversion en argent (décision utilisateur 2026-12-27). Le flag ne
// change que l'action dans le balayage existant (Vestibule + dream_origin).
TEST.RUNNER.register( "[LOOT] trait onirique free : supprimé à la Fin du rêve, magique ou non, sans conversion", function () {
    TEST.RESET.sheet();
    // prix dataset de référence (calculé, jamais figé)
    let _fleche_pc = STUFFS.priceToPc( STUFFS.getByName( "Flèche" ) ) || 0;
    let _empty_coins = { "pp": 0, "po": 0, "pa": 0, "pc": 0 };
    let _promise = TEST.clickTab( ".character-sheet-windows", CHARACTER.NotificationsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        // lot A : trait onirique_free — potion ×2 (empilable) + dague MAGIQUE
        // lot B : trait onirique simple (témoin) — flèche + épée magique
        // lot C : trait onirique simple — potion ×1 (témoin d'empilement)
        TEST_injectLoot( [ {
            "uuid" : "loot__free1", "name" : "Lot libre", "traits" : [ "onirique_free" ],
            "lines" : [
                { "item": "Potion de guérison mineure", "qty": 2, "qty_total": 2 },
                { "item": "Dague (Puissance d'arme +1)", "qty": 1, "qty_total": 1 }
            ],
            "coins" : _empty_coins, "coins_total" : _empty_coins, "note" : "", "rolls" : [], "found" : false
        }, {
            "uuid" : "loot__free2", "name" : "Lot témoin", "traits" : [ "onirique" ],
            "lines" : [
                { "item": "Flèche", "qty": 1, "qty_total": 1 },
                { "item": "Épée longue (Puissance d'arme +1)", "qty": 1, "qty_total": 1 }
            ],
            "coins" : _empty_coins, "coins_total" : _empty_coins, "note" : "", "rolls" : [], "found" : false
        }, {
            "uuid" : "loot__free3", "name" : "Lot témoin pile", "traits" : [ "onirique" ],
            "lines" : [ { "item": "Potion de guérison mineure", "qty": 1, "qty_total": 1 } ],
            "coins" : _empty_coins, "coins_total" : _empty_coins, "note" : "", "rolls" : [], "found" : false
        } ] );
        return TEST.wait();
    } ).then( function () {
        let _card = TEST_lootPane().querySelector( ".notes-loot-card[data-uuid='loot__free1']" );
        TEST_lootLine( _card, 0 ).querySelector( ".notes-loot-take-btn.all" ).click();
        return TEST.wait();
    } ).then( function () {
        let _card = TEST_lootPane().querySelector( ".notes-loot-card[data-uuid='loot__free1']" );
        TEST_lootLine( _card, 1 ).querySelector( ".notes-loot-take-btn.all" ).click();
        return TEST.wait();
    } ).then( function () {
        let _card = TEST_lootPane().querySelector( ".notes-loot-card[data-uuid='loot__free2']" );
        TEST_lootLine( _card, 0 ).querySelector( ".notes-loot-take-btn.all" ).click();
        return TEST.wait();
    } ).then( function () {
        let _card = TEST_lootPane().querySelector( ".notes-loot-card[data-uuid='loot__free2']" );
        TEST_lootLine( _card, 1 ).querySelector( ".notes-loot-take-btn.all" ).click();
        return TEST.wait();
    } ).then( function () {
        let _card = TEST_lootPane().querySelector( ".notes-loot-card[data-uuid='loot__free3']" );
        TEST_lootLine( _card, 0 ).querySelector( ".notes-loot-take-btn.all" ).click();
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        let _stuffs    = _character.getStuffs();
        let _potion_free = null, _potion_temoin = null, _dague = null, _fleche = null, _epee = null;
        for ( let i = 0; i < _stuffs.getSize(); i++ ) {
            let _e = _stuffs.getContent( i );
            if ( _e.value === "Potion de guérison mineure" ) {
                if ( _e.isDreamFree() ) { _potion_free = _e; } else { _potion_temoin = _e; }
            }
            if ( _e.value === "Dague (Puissance d'arme +1)" ) { _dague = _e; }
            if ( _e.value === "Flèche" ) { _fleche = _e; }
            if ( _e.value === "Épée longue (Puissance d'arme +1)" ) { _epee = _e; }
        }
        // drapeaux posés à la prise + empilement free/non-free séparé
        TEST.ASSERT.notNull( _potion_free, "La pile free de potions existe" );
        TEST.ASSERT.notNull( _potion_temoin, "La pile témoin de potions existe SÉPARÉMENT (une pile free ne fusionne jamais avec une pile sans le flag)" );
        TEST.ASSERT.equal( _potion_free ? _potion_free.quantity : null, 2, "Pile free : quantité 2, obtenue : " + ( _potion_free && _potion_free.quantity ) );
        TEST.ASSERT.equal( _potion_temoin ? _potion_temoin.quantity : null, 1, "Pile témoin : quantité 1, obtenue : " + ( _potion_temoin && _potion_temoin.quantity ) );
        TEST.ASSERT.ok( _potion_free && _potion_free.isDreamOrigin(), "La pile free est aussi onirique (dream_origin) — elle entre dans le balayage de la Fin du rêve" );
        TEST.ASSERT.ok( _dague && _dague.isDreamFree(), "La dague MAGIQUE porte le flag dream_free" );
        TEST.ASSERT.ok( _fleche && !_fleche.isDreamFree() && _fleche.isDreamOrigin(), "La flèche témoin : onirique SANS flag free" );
        TEST.ASSERT.ok( _epee && !_epee.isDreamFree(), "L'épée magique témoin : pas de flag free" );
        // save / relecture du flag
        let _saved = _character.getDataToSave();
        let _saved_free = null;
        _saved.stuffs.forEach( function ( s ) { if ( s.value === "Potion de guérison mineure" && s.dream_free ) { _saved_free = s; } } );
        TEST.ASSERT.notNull( _saved_free, "Le save porte dream_free sur la pile free" );
        let _reloaded = new CHARACTER.Current();
        _reloaded.updateData( _saved );
        _reloaded.doActionAfter( "event__data_loaded__done", { "param__current_character__object": _reloaded } );
        let _r_free = null;
        let _r_stuffs = _reloaded.getStuffs();
        for ( let i = 0; i < _r_stuffs.getSize(); i++ ) {
            let _e = _r_stuffs.getContent( i );
            if ( _e.value === "Potion de guérison mineure" && _e.isDreamFree() ) { _r_free = _e; }
        }
        TEST.ASSERT.notNull( _r_free, "La relecture restaure le flag dream_free" );
        // puce « onirique gratuit » sur la carte de l'objet (onglet Équipement)
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.StuffsWindow.NAME );
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _pane  = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "']" );
        let _cards = _pane ? _pane.querySelectorAll( ".stuffs-entry[data-value='Potion de guérison mineure']" ) : [];
        let _chips = _pane ? _pane.querySelectorAll( ".stuffs-entry[data-value='Potion de guérison mineure'] .stuffs-entry-trait--dream-free" ) : [];
        TEST.ASSERT.equal( _cards.length, 2, "Deux cartes potion rendues (piles distinctes), obtenu : " + _cards.length );
        TEST.ASSERT.equal( _chips.length, 1, "Une seule carte porte la puce « onirique gratuit », obtenu : " + _chips.length );
        TEST.ASSERT.equal( _chips.length ? _chips[ 0 ].textContent : null, STUFF.ONIRIQUE_FREE_TRAIT_LABEL, "Libellé de la puce, obtenu : " + ( _chips.length ? _chips[ 0 ].textContent : null ) );
        // Fin du rêve : geste réel (le contrôleur route au personnage)
        CONTROLLER.Main.doActionAfter( "event__dream__toggle", { "param__dream__active": false } );
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        let _stuffs    = _character.getStuffs();
        let _reste_free = 0, _dague_reste = false, _fleche_reste = false, _epee_reste = false, _potion_reste = 0;
        for ( let i = 0; i < _stuffs.getSize(); i++ ) {
            let _e = _stuffs.getContent( i );
            if ( _e.isDreamFree() ) { _reste_free++; }
            if ( _e.value === "Dague (Puissance d'arme +1)" ) { _dague_reste = true; }
            if ( _e.value === "Flèche" ) { _fleche_reste = true; }
            if ( _e.value === "Épée longue (Puissance d'arme +1)" ) { _epee_reste = true; }
            if ( _e.value === "Potion de guérison mineure" ) { _potion_reste++; }
        }
        // les objets free sont SUPPRIMÉS — y compris la dague MAGIQUE
        TEST.ASSERT.equal( _reste_free, 0, "Aucun objet free ne survit à la Fin du rêve, obtenu : " + _reste_free );
        TEST.ASSERT.notOk( _dague_reste, "La dague MAGIQUE free est supprimée elle aussi (le flag prime sur le droit de passage)" );
        // témoins : flèche (non magique) convertie, épée magique conservée,
        // potion témoin CONSERVÉE — les potions portent le trait « Magique »
        // du dataset : sans le flag free, le droit de passage les garde
        TEST.ASSERT.notOk( _fleche_reste, "La flèche témoin (non magique) est convertie" );
        TEST.ASSERT.equal( _potion_reste, 1, "La potion témoin (magique au dataset, SANS flag free) est conservée par le droit de passage, restant : " + _potion_reste );
        TEST.ASSERT.ok( _epee_reste, "L'épée MAGIQUE témoin (sans flag free) est conservée — droit de passage inchangé" );
        let _potion_reste_free = false;
        for ( let i = 0; i < _stuffs.getSize(); i++ ) {
            let _e = _stuffs.getContent( i );
            if ( _e.value === "Potion de guérison mineure" && _e.isDreamFree() ) { _potion_reste_free = true; }
        }
        TEST.ASSERT.notOk( _potion_reste_free, "La potion conservée est bien celle SANS le flag free" );
        // argent : AUCUNE monnaie venant des objets free — seule la flèche
        // témoin (non magique) est convertie
        let _expected_pc = _fleche_pc;
        let _dream_pc    = STUFF.coinsToPc( _character.getCoins().getAmountsByLocation( STUFF.DREAM_LOCATION ) );
        TEST.ASSERT.equal( _dream_pc, _expected_pc, "Bourse du Vestibule = flèche témoin convertie seulement (" + _expected_pc + " pc), aucun apport des objets free ni des magiques conservés, obtenu : " + _dream_pc );
        // journal + note système
        let _labels = _character.getStuffs().getJournalEntries().map( function ( e ) { return e.label || ""; } ).join( " | " );
        TEST.ASSERT.ok( _labels.indexOf( "supprimé (onirique gratuit)" ) !== -1, "Le journal trace la suppression, obtenu : " + _labels );
        let _notes = _character.getNotes();
        let _note_text = "";
        for ( let i = 0; i < _notes.getSize(); i++ ) {
            _note_text += _notes.getContent( i ).getText() + "\n";
        }
        TEST.ASSERT.ok( _note_text.indexOf( "supprimé" ) !== -1, "La note système « Fin du rêve » cite les suppressions, obtenu : " + _note_text.slice( 0, 200 ) );
    } );
    return TEST.withCleanup( _promise, function () { TEST.RESET.sheet(); } );
} );

TEST.RUNNER.register( "[LOOT] ligne objet : « ? » fiche objet si identifiée et dans le dataset, absent si « à identifier » ou hors dataset", function () {

    TEST.RESET.sheet();

    let _promise = Promise.resolve().then( function () {
        // 3 lignes : commune du dataset, magique « ! » non identifiée, nom
        // libre hors dataset — plus la ligne argent (jamais de « ? »)
        TEST_injectLoot( [ {
            "uuid"        : "loot__info1",
            "name"        : "Coffre info",
            "lines"       : [
                { "item": "Dague", "qty": 1, "qty_total": 1, "kind": "weapon" },
                { "item": "Dague (Puissance d'arme +1)", "qty": 1, "qty_total": 1, "kind": "weapon", "unidentified": true },
                { "item": "Parchemin de boule de feu", "qty": 1, "qty_total": 1, "kind": "other" }
            ],
            "coins"       : { "pp": 0, "po": 2, "pa": 0, "pc": 0 },
            "coins_total" : { "pp": 0, "po": 2, "pa": 0, "pc": 0 },
            "note"        : "",
            "rolls"       : [],
            "found"       : false
        } ] );
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.NotificationsWindow.NAME );
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _card = document.querySelector( ".notes-loot-card[data-uuid='loot__info1']" );
        TEST.ASSERT.notNull( _card, "La carte de loot est rendue" );
        let _lines = _card ? _card.querySelectorAll( ".notes-loot-line" ) : [];
        // ligne 0 : dague commune du dataset → « ? » présent, data-value = nom
        let _info0 = _lines[ 0 ] ? _lines[ 0 ].querySelector( ".notes-loot-info" ) : null;
        TEST.ASSERT.notNull( _info0, "La ligne de la dague commune porte le « ? »" );
        TEST.ASSERT.equal( _info0 ? _info0.getAttribute( "data-value" ) : null, "Dague", "Le data-value porte le nom de l'objet, obtenu : " + ( _info0 && _info0.getAttribute( "data-value" ) ) );
        // ligne 1 : magique « ! » NON identifiée → PAS de « ? » (la fiche révélerait le vrai nom)
        TEST.ASSERT.isNull( _lines[ 1 ] ? _lines[ 1 ].querySelector( ".notes-loot-info" ) : null, "La ligne « à identifier » n'a PAS de « ? » (fuite du vrai nom interdite)" );
        // ligne 2 : nom libre hors dataset → PAS de « ? » (aucune fiche derrière)
        TEST.ASSERT.isNull( _lines[ 2 ] ? _lines[ 2 ].querySelector( ".notes-loot-info" ) : null, "La ligne hors dataset n'a PAS de « ? »" );
        // ligne argent → jamais de « ? »
        let _coins_line = _card.querySelector( ".notes-loot-coins" );
        TEST.ASSERT.isNull( _coins_line ? _coins_line.querySelector( ".notes-loot-info" ) : null, "La ligne argent n'a pas de « ? »" );
        // clic sur le « ? » = popup fiche objet (listener délégué de la section)
        if ( _info0 ) {
            _info0.click();
        }
        return TEST.wait();
    } ).then( function () {
        let _popup = document.querySelector( ".popup-overlay[data-current-phase='RUNNING']" );
        TEST.ASSERT.notNull( _popup, "Le clic sur « ? » ouvre la popup fiche objet" );
        TEST.ASSERT.ok( _popup && _popup.textContent.indexOf( "Dague" ) !== -1, "La popup cite l'objet, obtenu : " + ( _popup && _popup.textContent.slice( 0, 80 ) ) );
        if ( _popup ) {
            CONTROLLER.Main.doActionAfter( "event__popup__close", { "param__popup__uuid": _popup.getAttribute( "data-popup-uuid" ) } );
        }
        return TEST.wait();
    } );
    return TEST.withCleanup( _promise, function () { TEST.RESET.sheet(); } );
} );

TEST.RUNNER.register( "[LOOT] parchemin aléatoire : token « parchemin-aleatoire », tirage uniforme dans la liste curated, round-trip", function () {
    // parse : token avec rang et liste, avec % et quantité, variante accentuée
    let _p = LOOT.parseLootLine( "parchemin-aleatoire rang 1 : Boule de feu ; Détecter la magie" );
    TEST.ASSERT.ok( _p.scroll_random, "parse du token = scroll_random posé" );
    TEST.ASSERT.equal( _p.scroll_random.rank, 1, "rang relu = 1, obtenu : " + _p.scroll_random.rank );
    TEST.ASSERT.deepEqual( _p.scroll_random.spells, [ "Boule de feu", "Détecter la magie" ], "liste de sorts relue, obtenu : " + JSON.stringify( _p.scroll_random.spells ) );
    TEST.ASSERT.ok( _p.name.indexOf( "Parchemin aléatoire" ) !== -1, "le nom porte le libellé d'affichage, obtenu : " + _p.name );
    _p = LOOT.parseLootLine( "50% 2 parchemin-aleatoire : Alpha ; Beta" );
    TEST.ASSERT.ok( _p.pct === 50 && _p.qty === 2 && _p.scroll_random && _p.scroll_random.rank === null, "token avec % et quantité, sans rang, obtenu : " + JSON.stringify( { "pct": _p.pct, "qty": _p.qty, "rank": _p.scroll_random && _p.scroll_random.rank } ) );
    _p = LOOT.parseLootLine( "parchemin-aléatoire rang 2 : Sort accentué" );
    TEST.ASSERT.ok( _p.scroll_random && _p.scroll_random.rank === 2, "variante accentuée « aléatoire » reconnue" );
    _p = LOOT.parseLootLine( "Dague" );
    TEST.ASSERT.ok( !_p.scroll_random, "une ligne normale n'a pas de scroll_random" );
    // round-trip édition : parseLineForForm -> buildLineText redonne le token
    let _rt = LOOT.parseLineForForm( "parchemin-aleatoire rang 1 : Boule de feu ; Détecter la magie", [] );
    TEST.ASSERT.ok( _rt.line.scroll_random && _rt.line.item === "", "parseLineForForm : scroll_random posé, item vide (l'éditeur remplace la cellule Objet)" );
    TEST.ASSERT.equal( LOOT.buildLineText( _rt.line ), "parchemin-aleatoire rang 1 : Boule de feu ; Détecter la magie", "round-trip du token stable, obtenu : " + LOOT.buildLineText( _rt.line ) );
    _rt = LOOT.parseLineForForm( "50% 2 parchemin-aleatoire : Alpha ; Beta", [] );
    TEST.ASSERT.equal( LOOT.buildLineText( _rt.line ), "50% 2 parchemin-aleatoire : Alpha ; Beta", "round-trip avec % et quantité, obtenu : " + LOOT.buildLineText( _rt.line ) );
    // badge de la liste des templates : le libellé cite le compte de sorts
    TEST.ASSERT.ok( LOOT.lineBadge( "parchemin-aleatoire rang 1 : A ; B ; C" ).indexOf( "3 sorts" ) !== -1, "lineBadge cite le compte de sorts, obtenu : " + LOOT.lineBadge( "parchemin-aleatoire rang 1 : A ; B ; C" ) );
    // tirage déterministe (Math.random stubbé)
    let _real_random = Math.random;
    let _value       = 0;
    Math.random      = function () { return _value; };
    let _promise = Promise.resolve().then( function () {
        // random 0.5 sur 3 sorts = index 1 = le 2e sort
        _value = 0.5;
        let _res = LOOT.rollTemplate( { "name": "t", "lines": [ { "text": "parchemin-aleatoire rang 1 : Alpha ; Beta ; Gamma" } ], "coins": {} } );
        TEST.ASSERT.equal( _res.lines.length, 1, "une ligne tirée, obtenu : " + _res.lines.length );
        TEST.ASSERT.equal( _res.lines[ 0 ].item, "Parchemin de Beta", "tirage uniforme = 2e sort (random 0.5 × 3), obtenu : " + _res.lines[ 0 ].item );
        TEST.ASSERT.ok( _res.rolls.join( " " ).indexOf( "parchemin aléatoire (3 sorts)" ) !== -1, "le journal cite le tirage, obtenu : " + _res.rolls.join( " | " ) );
        // random 0 = premier sort ; la quantité s'applique au parchemin tiré
        _value = 0;
        _res = LOOT.rollTemplate( { "name": "t", "lines": [ { "text": "2 parchemin-aleatoire : Alpha ; Beta" } ], "coins": {} } );
        TEST.ASSERT.equal( _res.lines[ 0 ].item, "Parchemin de Alpha", "random 0 = 1er sort, obtenu : " + _res.lines[ 0 ].item );
        TEST.ASSERT.equal( _res.lines[ 0 ].qty, 2, "la quantité s'applique au parchemin tiré, obtenu : " + _res.lines[ 0 ].qty );
        // liste vide : rien ne part, le journal le dit
        _res = LOOT.rollTemplate( { "name": "t", "lines": [ { "text": "parchemin-aleatoire rang 1" } ], "coins": {} } );
        TEST.ASSERT.equal( _res.lines.length, 0, "liste vide = aucune ligne, obtenu : " + _res.lines.length );
        TEST.ASSERT.ok( _res.rolls.join( " " ).indexOf( "liste de sorts vide" ) !== -1, "le journal cite la liste vide, obtenu : " + _res.rolls.join( " | " ) );
        // % raté sur un token sans repli : rien ne part
        _value = 0.99;
        _res = LOOT.rollTemplate( { "name": "t", "lines": [ { "text": "50% parchemin-aleatoire : Alpha ; Beta" } ], "coins": {} } );
        TEST.ASSERT.equal( _res.lines.length, 0, "% raté (jet 100 > 50) = rien, obtenu : " + _res.lines.length );
    } );
    return TEST.withCleanup( _promise, function () { Math.random = _real_random; } );
} );

TEST.RUNNER.register( "[LOOT] tirage dans un template : token « template-aleatoire », UNE ligne du template cité tirée uniformément à l'envoi", function () {
    // parse : token simple, avec % et quantité, variante accentuée
    let _p = LOOT.parseLootLine( "template-aleatoire : Objets magiques niv 1" );
    TEST.ASSERT.equal( _p.template_random, "Objets magiques niv 1", "parse du token = template cité, obtenu : " + _p.template_random );
    TEST.ASSERT.ok( _p.name.indexOf( "Tirage" ) !== -1, "le nom porte le libellé d'affichage, obtenu : " + _p.name );
    _p = LOOT.parseLootLine( "50% 2 template-aleatoire : Table A" );
    TEST.ASSERT.ok( _p.pct === 50 && _p.qty === 2 && _p.template_random === "Table A", "token avec % et quantité, obtenu : " + JSON.stringify( { "pct": _p.pct, "qty": _p.qty, "tpl": _p.template_random } ) );
    _p = LOOT.parseLootLine( "template-aléatoire : Table accentuée" );
    TEST.ASSERT.equal( _p.template_random, "Table accentuée", "variante accentuée reconnue, obtenu : " + _p.template_random );
    _p = LOOT.parseLootLine( "Dague" );
    TEST.ASSERT.ok( _p.template_random === null, "une ligne normale n'a pas de template_random" );
    // round-trip édition : parseLineForForm -> buildLineText redonne le token
    let _rt = LOOT.parseLineForForm( "template-aleatoire : Table A", [] );
    TEST.ASSERT.ok( _rt.line.template_random === "Table A" && _rt.line.item === "", "parseLineForForm : template_random posé, item vide (le sélecteur remplace la cellule Objet)" );
    TEST.ASSERT.equal( LOOT.buildLineText( _rt.line ), "template-aleatoire : Table A", "round-trip du token stable, obtenu : " + LOOT.buildLineText( _rt.line ) );
    _rt = LOOT.parseLineForForm( "50% 2 template-aleatoire : Table A", [] );
    TEST.ASSERT.equal( LOOT.buildLineText( _rt.line ), "50% 2 template-aleatoire : Table A", "round-trip avec % et quantité, obtenu : " + LOOT.buildLineText( _rt.line ) );
    // badge de la liste des templates : le libellé cite le template
    TEST.ASSERT.ok( LOOT.lineBadge( "template-aleatoire : Table A" ).indexOf( "Table A" ) !== -1, "lineBadge cite le template, obtenu : " + LOOT.lineBadge( "template-aleatoire : Table A" ) );
    // tables de test : A = 3 objets + 1 ligne de monnaie (exclue du tirage),
    // H hérite de A, X/Y en cycle, C en cascade vers A
    let _tables = [
        { "name": "Table A", "lines": [ { "text": "Dague" }, { "text": "!Épée longue (Puissance d'arme +1) [15 po]" }, { "text": "Potion de soins" }, { "text": "10 po" } ], "coins": {} },
        { "name": "Table H", "inherits": [ "Table A" ], "lines": [ { "text": "Targe" } ], "coins": {} },
        { "name": "Table X", "lines": [ { "text": "template-aleatoire : Table Y" } ], "coins": {} },
        { "name": "Table Y", "lines": [ { "text": "template-aleatoire : Table X" } ], "coins": {} },
        { "name": "Table C", "lines": [ { "text": "template-aleatoire : Table A" }, { "text": "Targe" } ], "coins": {} }
    ];
    let _real_random = Math.random;
    let _value       = 0;
    Math.random      = function () { return _value; };
    let _promise = Promise.resolve().then( function () {
        // random 0 = 1re ligne de la table ; la Nombre de la ligne appelante s'applique
        _value = 0;
        let _res = LOOT.rollTemplate( { "name": "t", "lines": [ { "text": "2 template-aleatoire : Table A" } ], "coins": {} }, _tables );
        TEST.ASSERT.equal( _res.lines.length, 1, "une ligne tirée, obtenu : " + _res.lines.length );
        TEST.ASSERT.equal( _res.lines[ 0 ].item, "Dague", "random 0 = 1re ligne de la table, obtenu : " + _res.lines[ 0 ].item );
        TEST.ASSERT.equal( _res.lines[ 0 ].qty, 2, "la Nombre de la ligne appelante s'applique, obtenu : " + _res.lines[ 0 ].qty );
        TEST.ASSERT.ok( _res.rolls.join( " " ).indexOf( "tirage « Table A » (3 lignes)" ) !== -1, "le journal cite le tirage (ligne de monnaie exclue), obtenu : " + _res.rolls.join( " | " ) );
        // random 0.5 × 3 candidats = index 1 : la ligne tirée donne nom + runes + « ! » + prix
        _value = 0.5;
        _res = LOOT.rollTemplate( { "name": "t", "lines": [ { "text": "template-aleatoire : Table A" } ], "coins": {} }, _tables );
        TEST.ASSERT.equal( _res.lines[ 0 ].item, "Épée longue (Puissance d'arme +1)", "random 0.5 = 2e ligne (nom + runes), obtenu : " + _res.lines[ 0 ].item );
        TEST.ASSERT.ok( _res.lines[ 0 ].unidentified, "le « ! » de la ligne tirée est conservé" );
        TEST.ASSERT.equal( _res.lines[ 0 ].price, "15 po", "le prix de la ligne tirée est conservé, obtenu : " + _res.lines[ 0 ].price );
        // héritages résolus : Table H = 3 lignes de A + Targe = 4 candidats, random 0.99 = le dernier
        _value = 0.99;
        _res = LOOT.rollTemplate( { "name": "t", "lines": [ { "text": "template-aleatoire : Table H" } ], "coins": {} }, _tables );
        TEST.ASSERT.equal( _res.lines[ 0 ].item, "Targe", "héritages compris dans la table (4 lignes), obtenu : " + _res.lines[ 0 ].item );
        TEST.ASSERT.ok( _res.rolls.join( " " ).indexOf( "(4 lignes)" ) !== -1, "le journal cite les 4 lignes héritages compris, obtenu : " + _res.rolls.join( " | " ) );
        // cascade : la ligne tirée de C est elle-même un token → tirage dans A
        _value = 0;
        _res = LOOT.rollTemplate( { "name": "t", "lines": [ { "text": "template-aleatoire : Table C" } ], "coins": {} }, _tables );
        TEST.ASSERT.equal( _res.lines[ 0 ].item, "Dague", "cascade résolue récursivement, obtenu : " + _res.lines[ 0 ].item );
        // cycle X → Y → X : rien ne part, le journal le dit
        _res = LOOT.rollTemplate( { "name": "t", "lines": [ { "text": "template-aleatoire : Table X" } ], "coins": {} }, _tables );
        TEST.ASSERT.equal( _res.lines.length, 0, "cycle de références = rien, obtenu : " + _res.lines.length );
        TEST.ASSERT.ok( _res.rolls.join( " " ).indexOf( "cycle" ) !== -1, "le journal cite le cycle, obtenu : " + _res.rolls.join( " | " ) );
        // template introuvable (ou liste non fournie) : rien ne part
        _res = LOOT.rollTemplate( { "name": "t", "lines": [ { "text": "template-aleatoire : Nope" } ], "coins": {} }, _tables );
        TEST.ASSERT.equal( _res.lines.length, 0, "template introuvable = rien, obtenu : " + _res.lines.length );
        TEST.ASSERT.ok( _res.rolls.join( " " ).indexOf( "introuvable" ) !== -1, "le journal cite l'introuvable, obtenu : " + _res.rolls.join( " | " ) );
        _res = LOOT.rollTemplate( { "name": "t", "lines": [ { "text": "template-aleatoire : Table A" } ], "coins": {} } );
        TEST.ASSERT.equal( _res.lines.length, 0, "sans liste de templates = rien, obtenu : " + _res.lines.length );
        // % raté sur la ligne appelante : repli OU normal (objet) appliqué
        _value = 0.99;
        _res = LOOT.rollTemplate( { "name": "t", "lines": [ { "text": "50% template-aleatoire : Table A / Dague" } ], "coins": {} }, _tables );
        TEST.ASSERT.equal( _res.lines.length, 1, "% raté avec repli OU = le repli part, obtenu : " + _res.lines.length );
        TEST.ASSERT.equal( _res.lines[ 0 ].item, "Dague", "le repli OU reste un objet normal, obtenu : " + _res.lines[ 0 ].item );
        // % raté sans repli : rien
        _res = LOOT.rollTemplate( { "name": "t", "lines": [ { "text": "50% template-aleatoire : Table A" } ], "coins": {} }, _tables );
        TEST.ASSERT.equal( _res.lines.length, 0, "% raté sans repli = rien, obtenu : " + _res.lines.length );
    } );
    return TEST.withCleanup( _promise, function () { Math.random = _real_random; } );
} );
