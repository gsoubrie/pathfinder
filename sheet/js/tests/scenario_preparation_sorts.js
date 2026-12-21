"use strict";
/**
 * Scenario : PREPARATION DES SORTS (suite indépendante, RESET — placée après
 * scenario_bibliotheque, elle re-set la feuille elle-même).
 * La zone "Préparation du jour" de l'onglet Sorts : une partie par rang
 * d'emplacement ouvert (calcul SpellSlots), une ligne par emplacement avec
 * sa coche de dépense, son sélecteur de sort (composant lib, options = sorts
 * de rang du répertoire de rang <= rang de l'emplacement, sort surclassé
 * autorisé et libellé "(rang N)", même sort dans plusieurs emplacements,
 * jamais de tour de magie/focalisé/rituel/homebrew) et son "?" (popup spell).
 * Le badge de l'onglet Sorts porte les emplacements laissés vides, les lignes
 * du répertoire portent le badge "Préparé ×N". "Repos long" réallume les
 * dépenses sans toucher à la préparation, "Nouveau jour" vide tout. Un sort
 * retiré du répertoire quitte la préparation. Save → load relit préparation
 * et dépenses.
 * 1. Page vide : aucune zone (pas de lanceur), badge de l'onglet vide.
 * 2. Magicien niveau 5 + 6 sorts au répertoire : la zone rend une partie par
 *    rang ouvert avec le compte calculé du domaine, les options du rang 3
 *    croisées (5 sorts + option vide, pas de Bouclier).
 * 3. Gestes réels : choix par clic d'option (Boule de feu rang 3, Sommeil
 *    surclassé en rang 2, Boule de feu à nouveau en rang 3), toggle du
 *    sélecteur, "?" par option → popup spell, domaine + headers + badge
 *    "Préparé ×2" + badge d'onglet à total-3.
 * 4. Coche de dépense (data-spent, titre "dépensé"), Repos long réallume,
 *    save → load relit, retrait de Sommeil le fait quitter la préparation,
 *    Nouveau jour vide tout.
 */

function TEST_prepPane() {
    return document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.SpellsWindow.NAME + "']" );
}

function TEST_prepSlot( rank, index ) {
    return TEST_prepPane().querySelector( ".spells-preparation-slot[data-rank='" + rank + "'][data-index='" + index + "']" );
}

function TEST_prepClickOption( rank, index, value ) {
    let _slot   = TEST_prepSlot( rank, index );
    let _option = _slot ? _slot.querySelector( ".single-select-option[data-value=" + JSON.stringify( value ) + "]" ) : null;
    if ( _option ) {
        _option.click();
    }
    return !!_option;
}

function TEST_prepSlotsData() {
    let _character = CONTROLLER.Character.current_character;
    return _character.getSpellSlots().getSlotsData( _character );
}

function TEST_prepTotalSlots( slots_data ) {
    let _total = 0;
    let _ranks = Object.keys( slots_data.ranks );
    for ( let i = 0, _size_i = _ranks.length; i < _size_i; i++ ) {
        _total += slots_data.ranks[ _ranks[ i ] ].count;
    }
    return _total;
}

function TEST_prepTabCounter() {
    return document.querySelector( ".character-sheet-windows .gs-window-element-V2[data-name='" + CHARACTER.SpellsWindow.NAME + "'] .gs-counter.gs-warnings-counter" );
}

TEST.RUNNER.register( "[PREPARATION] page vide = aucune zone de préparation", function () {
    TEST.RESET.sheet();
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.SpellsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _pane = TEST_prepPane();
        TEST.ASSERT.notNull( _pane, "Le panneau Sorts devrait exister" );
        if ( !_pane ) {
            return;
        }
        TEST.ASSERT.isNull( _pane.querySelector( ".spells-preparation" ), "Aucune zone de préparation sans lanceur (pas d'emplacements)" );
        let _counter = TEST_prepTabCounter();
        TEST.ASSERT.ok( !_counter || !_counter.getAttribute( "data-number" ), "Le badge de l'onglet Sorts devrait etre vide sans lanceur, obtenu : [" + ( _counter ? _counter.getAttribute( "data-number" ) : "null" ) + "]" );
    } );
} );

TEST.RUNNER.register( "[PREPARATION] Magicien 5 + répertoire = zone par rang, options croisées", function () {
    let _character = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge" );
    if ( !_character ) {
        return;
    }
    // Setup : Magicien niveau 5 (la validation pose le niveau 1, 4 prises)
    TEST_openClassPopup();
    return TEST.clickTab( "body > .popup", "Magicien" ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__form__element_changed" );
        TEST.ASSERT.equal( _character.getClasses().getLevel(), 1, "Magicien niveau 1 pose par la validation, obtenu : " + _character.getClasses().getLevel() );
        for ( let i = 0; i < 4; i++ ) {
            _character.doActionAfter( "event__level_up__take_level", { "param__class_name": "Magicien" } );
        }
        TEST.ASSERT.equal( _character.getClasses().getLevel(), 5, "Magicien niveau 5, obtenu : " + _character.getClasses().getLevel() );
        // Répertoire par le plat : 5 sorts de rang + 1 tour de magie
        let _names = [ "Boule de feu", "Éclair", "Invisibilité", "Sommeil", "Guérison", "Bouclier" ];
        for ( let i = 0, _size_i = _names.length; i < _size_i; i++ ) {
            CONTROLLER.Character.doActionAfter( "event__spell__add", { "param__spell__value": _names[ i ] } );
        }
        TEST.ASSERT.equal( _character.getSpells().getSize(), 6, "6 sorts au répertoire, obtenu : " + _character.getSpells().getSize() );
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.SpellsWindow.NAME );
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _pane       = TEST_prepPane();
        let _slots_data = TEST_prepSlotsData();
        let _no_font = TEST_prepSlotsData();
        TEST.ASSERT.isNull( _no_font ? _no_font.font : "font", "Un magicien ne devrait pas avoir de source divine (font null), obtenu : " + JSON.stringify( _no_font && _no_font.font ) );
        TEST.ASSERT.notNull( _slots_data, "Pre-condition : le Magicien 5 devrait avoir des emplacements" );
        if ( !_pane || !_slots_data ) {
            return;
        }
        let _area = _pane.querySelector( ".spells-preparation" );
        TEST.ASSERT.notNull( _area, "La zone Préparation du jour devrait etre rendue" );
        if ( !_area ) {
            return;
        }
        TEST.ASSERT.equal( _area.querySelector( ".spells-preparation-title" ).textContent, "Préparation du jour", "Le titre de la zone, obtenu : [" + _area.querySelector( ".spells-preparation-title" ).textContent + "]" );
        let _buttons = _area.querySelectorAll( ".spells-preparation-button" );
        TEST.ASSERT.equal( _buttons.length, 1, "Un seul bouton dans Sorts (Nouveau jour — le repos long vit dans l'onglet Aventure), obtenu : " + _buttons.length );
        TEST.ASSERT.equal( _buttons[ 0 ].textContent, "Nouveau jour", "Le bouton restant devrait etre Nouveau jour, obtenu : [" + _buttons[ 0 ].textContent + "]" );
        // Une partie par rang ouvert, avec le compte calculé du domaine
        let _ranks   = Object.keys( _slots_data.ranks ).sort( function ( a, b ) { return parseInt( a, 10 ) - parseInt( b, 10 ); } );
        let _sections = _area.querySelectorAll( ".spells-preparation-rank" );
        TEST.ASSERT.equal( _sections.length, _ranks.length, "Une partie par rang ouvert (" + _ranks.join( "," ) + "), obtenu : " + _sections.length );
        for ( let r = 0, _size_r = _ranks.length; r < _size_r; r++ ) {
            let _rank   = _ranks[ r ];
            let _count  = _slots_data.ranks[ _rank ].count;
            let _sec    = _area.querySelector( ".spells-preparation-rank[data-rank='" + _rank + "']" );
            TEST.ASSERT.notNull( _sec, "La partie du rang " + _rank + " devrait exister" );
            if ( _sec ) {
                TEST.ASSERT.equal( _sec.querySelectorAll( ".spells-preparation-slot" ).length, _count, "Le rang " + _rank + " devrait porter " + _count + " lignes, obtenu : " + _sec.querySelectorAll( ".spells-preparation-slot" ).length );
                TEST.ASSERT.ok( _sec.querySelector( ".spells-preparation-rank-title" ).textContent.indexOf( "Rang " + _rank + " — " + _count ) === 0, "Le titre du rang " + _rank + " devrait porter le compte, obtenu : [" + _sec.querySelector( ".spells-preparation-rank-title" ).textContent + "]" );
            }
        }
        // Options du rang 3 calculées : les 5 sorts de rang du répertoire
        // (rang <= 3), PAS le tour de magie Bouclier, tri rang puis nom
        let _expected = [ "Guérison", "Sommeil", "Invisibilité", "Boule de feu", "Éclair" ];
        let _slot     = TEST_prepSlot( "3", 0 );
        let _options  = _slot.querySelectorAll( ".single-select-option" );
        TEST.ASSERT.equal( _options.length, _expected.length + 1, "Le sélecteur du rang 3 devrait porter l'option vide + les 5 sorts, obtenu : " + _options.length );
        for ( let i = 0; i < _expected.length; i++ ) {
            TEST.ASSERT.equal( _options[ i + 1 ].getAttribute( "data-value" ), _expected[ i ], "Option " + ( i + 1 ) + " du rang 3, obtenu : [" + _options[ i + 1 ].getAttribute( "data-value" ) + "]" );
        }
        TEST.ASSERT.isNull( _slot.querySelector( ".single-select-option[data-value='Bouclier']" ), "Un tour de magie ne devrait jamais etre proposé à la préparation" );
        // Le "?" par option non vide (classe de la lib), absent de l'option vide
        TEST.ASSERT.notNull( _slot.querySelector( ".single-select-option[data-value='Boule de feu'] .level-up-row-info" ), "Chaque option non vide devrait porter son ?" );
        TEST.ASSERT.isNull( _slot.querySelector( ".single-select-option[data-value=''] .level-up-row-info" ), "L'option vide ne porte pas de ?" );
        // Le "?" à côté du sélecteur masqué sans sélection (data-value vide)
        let _info = _slot.querySelector( ".spells-preparation-info" );
        TEST.ASSERT.equal( _info.getAttribute( "data-value" ), "", "Le ? à côté du sélecteur devrait etre sans valeur, obtenu : [" + _info.getAttribute( "data-value" ) + "]" );
        TEST.ASSERT.equal( getComputedStyle( _info ).display, "none", "Le ? à côté du sélecteur devrait etre masqué sans sélection" );
        // Badge de l'onglet = tous les emplacements vides au départ
        let _total   = TEST_prepTotalSlots( _slots_data );
        let _counter = TEST_prepTabCounter();
        return TEST.waitCounterValue( _counter, "" + _total ).then( function () {
            TEST.ASSERT.equal( _counter.getAttribute( "data-number" ), "" + _total, "Le badge de l'onglet devrait valoir tous les emplacements vides (" + _total + "), obtenu : [" + _counter.getAttribute( "data-number" ) + "]" );
        } );
    } );
} );

TEST.RUNNER.register( "[PREPARATION] choix par gestes réels : surclassé, doublon, badges, popup", function () {
    let _character = CONTROLLER.Character.current_character;
    let _pane      = TEST_prepPane();
    TEST.ASSERT.notNull( _pane, "Pre-condition : panneau Sorts ouvert" );
    if ( !_pane || !_character ) {
        return;
    }
    let _daily = _character.getDailyPreparation();
    // Le toggle du sélecteur : clic header → ouvert, second clic → fermé
    let _header = TEST_prepSlot( "3", 0 ).querySelector( ".single-select-selector" );
    _header.click();
    let _container = TEST_prepSlot( "3", 0 ).querySelector( ".single-select-container" );
    TEST.ASSERT.equal( _container.getAttribute( "data-state-selector" ), "1", "Le premier clic devrait ouvrir la liste, obtenu : [" + _container.getAttribute( "data-state-selector" ) + "]" );
    _header.click();
    TEST.ASSERT.equal( _container.getAttribute( "data-state-selector" ), "0", "Le second clic devrait refermer la liste, obtenu : [" + _container.getAttribute( "data-state-selector" ) + "]" );
    // Le "?" d'une option ouvre la popup spell (overlay RUNNING), refermée par uuid
    TEST_prepSlot( "3", 0 ).querySelector( ".single-select-option[data-value='Boule de feu'] .level-up-row-info" ).click();
    let _overlay = document.querySelector( ".popup-overlay[data-current-phase='RUNNING']" );
    TEST.ASSERT.notNull( _overlay, "La popup spell devrait s'ouvrir depuis le ? d'une option" );
    if ( _overlay ) {
        TEST.ASSERT.equal( _overlay.querySelector( ".popup-title" ).textContent, "Boule de feu", "La popup devrait porter le nom du sort, obtenu : [" + _overlay.querySelector( ".popup-title" ).textContent + "]" );
        CONTROLLER.Main.doActionAfter( "event__popup__close", { "param__popup__uuid": SPELLS.getSpellData( "Boule de feu" )[ "id" ] } );
        TEST.ASSERT.equal( _overlay.getAttribute( "data-current-phase" ), "HIDDEN_TO_STRING", "La popup devrait etre refermée par son uuid" );
    }
    // Choix 1 : Boule de feu dans le rang 3, emplacement 0 (clic réel de l'option)
    TEST.ASSERT.ok( TEST_prepClickOption( "3", 0, "Boule de feu" ), "L'option Boule de feu devrait exister dans le rang 3" );
    return TEST.wait().then( function () {
        TEST.ASSERT.equal( _daily.getSlotValue( "3", 0 ), "Boule de feu", "Le domaine devrait porter le choix du rang 3, obtenu : [" + _daily.getSlotValue( "3", 0 ) + "]" );
        let _slot = TEST_prepSlot( "3", 0 );
        TEST.ASSERT.equal( _slot.querySelector( ".single-select-selector-label" ).textContent, "Boule de feu", "Le header du sélecteur devrait afficher le sort, obtenu : [" + _slot.querySelector( ".single-select-selector-label" ).textContent + "]" );
        // Le "?" à côté du sélecteur devient visible et porte la valeur
        let _info = _slot.querySelector( ".spells-preparation-info" );
        TEST.ASSERT.equal( _info.getAttribute( "data-value" ), "Boule de feu", "Le ? à côté devrait porter la valeur choisie" );
        TEST.ASSERT.notEqual( getComputedStyle( _info ).display, "none", "Le ? à côté devrait etre visible avec une sélection" );
        // Choix 2 : Sommeil (rang 1) surclassé dans le rang 2, libellé "(rang 1)"
        let _rank2_option = TEST_prepSlot( "2", 0 ).querySelector( ".single-select-option[data-value='Sommeil']" );
        TEST.ASSERT.notNull( _rank2_option, "Sommeil devrait etre proposé dans le rang 2 (sort surclassé autorisé)" );
        if ( _rank2_option ) {
            TEST.ASSERT.equal( _rank2_option.querySelector( ".single-select-option-label" ).textContent, "Sommeil (rang 1)", "Le libellé d'un sort surclassé devrait porter son rang, obtenu : [" + _rank2_option.querySelector( ".single-select-option-label" ).textContent + "]" );
            _rank2_option.click();
        }
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.equal( _daily.getSlotValue( "2", 0 ), "Sommeil", "Le domaine devrait porter le sort surclassé en rang 2, obtenu : [" + _daily.getSlotValue( "2", 0 ) + "]" );
        // Choix 3 : le MEME sort dans un second emplacement du rang 3 (pas de dédup)
        TEST.ASSERT.ok( TEST_prepClickOption( "3", 1, "Boule de feu" ), "Boule de feu devrait rester proposed dans le second emplacement du rang 3 (pas de dédup)" );
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.equal( _daily.getSlotValue( "3", 1 ), "Boule de feu", "Le doublon devrait etre accepté, obtenu : [" + _daily.getSlotValue( "3", 1 ) + "]" );
        // Le badge du répertoire compte la préparation : Boule de feu ×2
        let _entry = TEST_prepPane().querySelector( ".spells-entry[data-value='Boule de feu'] .spells-entry-prepared" );
        TEST.ASSERT.notNull( _entry, "La ligne Boule de feu du répertoire devrait porter le badge Préparé" );
        if ( _entry ) {
            TEST.ASSERT.equal( _entry.textContent, "Préparé ×2", "Le badge devrait compter 2 emplacements, obtenu : [" + _entry.textContent + "]" );
        }
        let _sommeil_badge = TEST_prepPane().querySelector( ".spells-entry[data-value='Sommeil'] .spells-entry-prepared" );
        TEST.ASSERT.notNull( _sommeil_badge, "La ligne Sommeil devrait porter le badge Préparé ×1" );
        if ( _sommeil_badge ) {
            TEST.ASSERT.equal( _sommeil_badge.textContent, "Préparé ×1", "Le badge de Sommeil devrait valoir ×1, obtenu : [" + _sommeil_badge.textContent + "]" );
        }
        // Le badge de l'onglet a perdu les 3 emplacements remplis
        let _slots_data = TEST_prepSlotsData();
        let _expected   = TEST_prepTotalSlots( _slots_data ) - 3;
        let _counter    = TEST_prepTabCounter();
        return TEST.waitCounterValue( _counter, "" + _expected ).then( function () {
            TEST.ASSERT.equal( _counter.getAttribute( "data-number" ), "" + _expected, "Le badge de l'onglet devrait valoir total-3 (" + _expected + "), obtenu : [" + _counter.getAttribute( "data-number" ) + "]" );
        } );
    } );
} );

TEST.RUNNER.register( "[PREPARATION] dépense + repos long + save/load + retrait + nouveau jour", function () {
    let _character = CONTROLLER.Character.current_character;
    let _pane      = TEST_prepPane();
    TEST.ASSERT.notNull( _pane && _character, "Pre-condition : panneau ouvert, personnage charge" );
    if ( !_pane || !_character ) {
        return;
    }
    let _daily = _character.getDailyPreparation();
    TEST.ASSERT.equal( _daily.getSlotValue( "3", 0 ), "Boule de feu", "Pre-condition : Boule de feu en rang 3, obtenu : [" + _daily.getSlotValue( "3", 0 ) + "]" );
    // La coche de dépense : un emplacement vide ne se coche pas, un rempli oui
    TEST_prepSlot( "3", 0 ).querySelector( ".spells-preparation-spent" ).click();
    return TEST.wait().then( function () {
        TEST.ASSERT.ok( _daily.isSpent( "3", 0 ), "L'emplacement rang 3 #0 devrait etre dépensé dans le domaine" );
        TEST.ASSERT.equal( TEST_prepSlot( "3", 0 ).getAttribute( "data-spent" ), "1", "Le data-spent devrait suivre au DOM, obtenu : [" + TEST_prepSlot( "3", 0 ).getAttribute( "data-spent" ) + "]" );
        let _title = TEST_prepPane().querySelector( ".spells-preparation-rank[data-rank='3'] .spells-preparation-rank-title" );
        TEST.ASSERT.ok( _title.textContent.indexOf( "1 dépensé" ) !== -1, "Le titre du rang 3 devrait citer la dépense, obtenu : [" + _title.textContent + "]" );
        // Un emplacement vide ne se coche pas
        let _empty_index = _daily.getSlotValue( "3", 0 ) ? 1 : 0;
        // (le rang 3 a ses deux emplacements remplis : on teste sur le rang 1)
        let _empty_slot = TEST_prepSlot( "1", 0 );
        TEST.ASSERT.equal( _daily.getSlotValue( "1", 0 ), "", "Pre-condition : rang 1 #0 vide" );
        _empty_slot.querySelector( ".spells-preparation-spent" ).click();
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.notOk( _daily.isSpent( "1", 0 ), "Un emplacement sans sort ne devrait pas se cocher" );
        // Save → load en mémoire : préparation et dépenses survivent
        let _reloaded = new CHARACTER.Current();
        _reloaded.updateData( _character.getDataToSave() );
        let _reloaded_daily = _reloaded.getDailyPreparation();
        TEST.ASSERT.equal( _reloaded_daily.getSlotValue( "3", 0 ), "Boule de feu", "La relecture devrait rendre le choix du rang 3, obtenu : [" + _reloaded_daily.getSlotValue( "3", 0 ) + "]" );
        TEST.ASSERT.equal( _reloaded_daily.getSlotValue( "3", 1 ), "Boule de feu", "La relecture devrait rendre le doublon, obtenu : [" + _reloaded_daily.getSlotValue( "3", 1 ) + "]" );
        TEST.ASSERT.equal( _reloaded_daily.getSlotValue( "2", 0 ), "Sommeil", "La relecture devrait rendre le sort surclassé, obtenu : [" + _reloaded_daily.getSlotValue( "2", 0 ) + "]" );
        TEST.ASSERT.ok( _reloaded_daily.isSpent( "3", 0 ), "La relecture devrait rendre la dépense" );
        TEST.ASSERT.notOk( _reloaded_daily.isSpent( "1", 0 ), "La relecture ne devrait pas inventer de dépense" );
        // Repos long : réallume les dépenses, la préparation reste
        // Repos long depuis l'onglet Aventure (plus de bouton dans Sorts)
        CONTROLLER.Character.doActionAfter( "event__rest__long", {} );
        return TEST.wait( 150 ).then( function () {
            // Le repos long pousse une notification-action « Sorts réallumés » :
            // l'effet n'est appliqué qu'à son acceptation (✓)
            TEST.ASSERT.ok( _daily.isSpent( "3", 0 ), "Avant acceptation, l'emplacement reste dépensé" );
            CONTROLLER.Character.doActionAfter( "event__notification__accept", { "param__note__uuid": "Système__Sorts réallumés" } );
            return TEST.wait( 150 );
        } );
    } ).then( function () {
        TEST.ASSERT.notOk( _daily.isSpent( "3", 0 ), "Après acceptation ✓, l'emplacement dépensé est réallumé" );
        TEST.ASSERT.equal( _daily.getSlotValue( "3", 0 ), "Boule de feu", "Le repos long devrait GARDER la préparation, obtenu : [" + _daily.getSlotValue( "3", 0 ) + "]" );
        TEST.ASSERT.equal( TEST_prepSlot( "3", 0 ).getAttribute( "data-spent" ), "0", "Le data-spent devrait etre revenu à 0 au DOM" );
        // Retirer Sommeil du répertoire : il quitte la préparation au rendu
        CONTROLLER.Character.doActionAfter( "event__spell__remove", { "param__spell__value": "Sommeil" } );
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.equal( _daily.getSlotValue( "2", 0 ), "", "Un sort retiré du répertoire devrait quitter la préparation, obtenu : [" + _daily.getSlotValue( "2", 0 ) + "]" );
        TEST.ASSERT.isNull( TEST_prepPane().querySelector( ".spells-entry[data-value='Sommeil']" ), "La ligne Sommeil devrait avoir quitté le répertoire" );
        // Nouveau jour : tout est vidé, le badge de l'onglet revient au total
        TEST_prepPane().querySelectorAll( ".spells-preparation-button" )[ 0 ].click();
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.equal( _daily.getSlotValue( "3", 0 ), "", "Nouveau jour devrait vider la préparation, obtenu : [" + _daily.getSlotValue( "3", 0 ) + "]" );
        TEST.ASSERT.equal( Object.keys( _daily.getPreparedCounts() ).length, 0, "Plus aucun badge de préparation, obtenu : " + JSON.stringify( _daily.getPreparedCounts() ) );
        TEST.ASSERT.isNull( TEST_prepPane().querySelector( ".spells-entry-prepared" ), "Plus aucun badge Préparé dans le répertoire au DOM" );
        let _slots_data = TEST_prepSlotsData();
        let _total      = TEST_prepTotalSlots( _slots_data );
        let _counter    = TEST_prepTabCounter();
        return TEST.waitCounterValue( _counter, "" + _total ).then( function () {
            TEST.ASSERT.equal( _counter.getAttribute( "data-number" ), "" + _total, "Le badge de l'onglet devrait revenir au total (" + _total + "), obtenu : [" + _counter.getAttribute( "data-number" ) + "]" );
        } );
    } );
} );

TEST.RUNNER.register( "[PREPARATION] Prêtre niveau 1 = grille d'emplacements + zone Combat (sorts restants + incantation)", function () {
    TEST.RESET.sheet();
    let _character = CONTROLLER.Character.current_character;
    TEST_openClassPopup();
    return TEST.clickTab( "body > .popup", "Prêtre" ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__form__element_changed" );
        TEST.ASSERT.equal( _character.getClasses().getHighestClassName(), "Prêtre", "Prêtre posé par la validation, obtenu : " + _character.getClasses().getHighestClassName() );
        // La grille d'emplacements existe pour le prêtre (même table full caster)
        let _row = CLASSES.getSpellSlotsForLevel( "Prêtre", 1 );
        TEST.ASSERT.notNull( _row, "La grille du prêtre devrait exister au niveau 1" );
        if ( _row ) {
            TEST.ASSERT.equal( _row[ 0 ], 5, "5 tours de magie au niveau 1, obtenu : " + _row[ 0 ] );
            TEST.ASSERT.equal( _row[ 1 ], 2, "2 emplacements de rang 1, obtenu : " + _row[ 1 ] );
        }
        let _slots_data = TEST_prepSlotsData();
        TEST.ASSERT.notNull( _slots_data, "Le prêtre devrait avoir des emplacements (getSlotsData non null)" );
        if ( _slots_data ) {
            TEST.ASSERT.equal( _slots_data.cantrips.count, 5, "5 tours de magie, obtenu : " + _slots_data.cantrips.count );
            TEST.ASSERT.equal( _slots_data.ranks[ "1" ] ? _slots_data.ranks[ "1" ].count : null, 2, "2 emplacements rang 1, obtenu : " + ( _slots_data.ranks[ "1" ] ? _slots_data.ranks[ "1" ].count : "null" ) );
        }
        // Les rangs d'incantation viennent du bloc mastery de la classe
        TEST.ASSERT.ok( _character.getMasteries().getFinalRank( _character, "spell_attack" ), "Le prêtre devrait être qualifié en attaque de sort" );
        TEST.ASSERT.ok( _character.getMasteries().getFinalRank( _character, "spell_dc" ), "Le prêtre devrait être qualifié en DD des sorts" );
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.SpellsWindow.NAME );
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        // Onglet Sorts : la zone de préparation rend le rang 1 avec ses 2 slots
        let _sec = TEST_prepPane().querySelector( ".spells-preparation-rank[data-rank='1']" );
        TEST.ASSERT.notNull( _sec, "La partie rang 1 devrait exister dans la préparation" );
        if ( _sec ) {
            TEST.ASSERT.equal( _sec.querySelectorAll( ".spells-preparation-slot" ).length, 2, "Le rang 1 devrait porter 2 emplacements, obtenu : " + _sec.querySelectorAll( ".spells-preparation-slot" ).length );
        }
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.CombatWindow.NAME );
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _pane = document.querySelector( ".property-tab-pane[data-name='" + CHARACTER.CombatWindow.NAME + "']" );
        TEST.ASSERT.notNull( _pane, "Le panneau Combat devrait exister" );
        if ( !_pane ) {
            return;
        }
        let _zone = _pane.querySelector( ".combat-spells-remaining-zone" );
        TEST.ASSERT.equal( _zone.getAttribute( "data-has-spells" ), "true", "Un prêtre devrait porter data-has-spells=true, obtenu : [" + _zone.getAttribute( "data-has-spells" ) + "]" );
        let _lines = _pane.querySelectorAll( ".combat-spellcasting-line" );
        TEST.ASSERT.equal( _lines.length, 2, "Deux lignes d'incantation (attaque + DD), obtenu : " + _lines.length );
        if ( _lines.length === 2 ) {
            let _expected_attack = _character.getMasteries().getRollModifier( _character, { "slot": "spell_attack", "characteristic": "SAG" } );
            TEST.ASSERT.equal( _lines[ 0 ].querySelector( ".combat-spellcasting-label" ).textContent, "Attaque de sort", "Première ligne = attaque de sort" );
            TEST.ASSERT.equal( _lines[ 0 ].querySelector( ".combat-spellcasting-value" ).textContent, COMBAT.formatRoll( _expected_attack ), "L'attaque de sort affichée devrait valoir le jet du domaine signé (" + _expected_attack + "), obtenu : [" + _lines[ 0 ].querySelector( ".combat-spellcasting-value" ).textContent + "]" );
            let _sag = _character.getCharacteristics().getContentByUUID( "SAG" );
            let _expected_dc = 10 + _character.getLevel() + ( _sag ? _sag.getModifierValue() : 0 ) + MASTERY.getByShort( "Q" ).bonus;
            TEST.ASSERT.equal( _lines[ 1 ].querySelector( ".combat-spellcasting-label" ).textContent, "DD des sorts", "Seconde ligne = DD des sorts" );
            TEST.ASSERT.equal( _lines[ 1 ].querySelector( ".combat-spellcasting-value" ).textContent, "" + _expected_dc, "Le DD affiché devrait valoir " + _expected_dc + ", obtenu : [" + _lines[ 1 ].querySelector( ".combat-spellcasting-value" ).textContent + "]" );
        }
        // La feuille est laissée propre pour la suite
        TEST.RESET.sheet();
    } );
} );

TEST.RUNNER.register( "[PREPARATION] zone Tours de magie = toggle par tour de magie du répertoire, max 5, save/load", function () {
    TEST.RESET.sheet();
    let _character = CONTROLLER.Character.current_character;
    TEST_openClassPopup();
    return TEST.clickTab( "body > .popup", "Magicien" ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__form__element_changed" );
        TEST.ASSERT.equal( _character.getClasses().getHighestClassName(), "Magicien", "Pre-condition : Magicien posé" );
        // 6 tours de magie au répertoire (le max de la grille est 5)
        let _names = [ "Allumage", "Arc électrique", "Bouclier", "Connaître le chemin", "Détection de la magie", "Projectile télékinésique" ];
        for ( let i = 0, _size_i = _names.length; i < _size_i; i++ ) {
            TEST.ASSERT.equal( SPELLS.getNatureKeyOfName( _names[ i ] ), "cantrip", "Pre-condition : " + _names[ i ] + " devrait etre un tour de magie" );
            CONTROLLER.Character.doActionAfter( "event__spell__add", { "param__spell__value": _names[ i ] } );
        }
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.SpellsWindow.NAME );
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _pane = TEST_prepPane();
        let _area = _pane.querySelector( ".spells-cantrips" );
        TEST.ASSERT.notNull( _area, "La zone Tours de magie devrait etre rendue (lanceur + tours de magie au répertoire)" );
        if ( !_area ) { return; }
        TEST.ASSERT.equal( _area.querySelector( ".spells-cantrips-title" ).textContent, "Tours de magie", "Le titre de la zone" );
        TEST.ASSERT.equal( _area.querySelector( ".spells-cantrips-count" ).textContent, "0 / 5", "Le compte devrait etre 0 / 5 (grille magicien), obtenu : [" + _area.querySelector( ".spells-cantrips-count" ).textContent + "]" );
        let _rows = _area.querySelectorAll( ".spells-cantrip-row" );
        TEST.ASSERT.equal( _rows.length, 6, "Une ligne par tour de magie du répertoire, obtenu : " + _rows.length );
        for ( let i = 0, _size_i = _rows.length; i < _size_i; i++ ) {
            TEST.ASSERT.equal( _rows[ i ].getAttribute( "data-current-phase" ), "RUNNING", "La ligne " + i + " devrait etre éteinte au départ" );
            if ( i === 0 ) {
                TEST.ASSERT.ok( getComputedStyle( _rows[ 0 ] ).backgroundColor.indexOf( "147, 213, 243" ) === -1, "La ligne éteinte ne devrait plus porter le fond bleu global RUNNING (#93D5F3), obtenu : " + getComputedStyle( _rows[ 0 ] ).backgroundColor );
            }
            let _toggle = _rows[ i ].querySelector( ".level-up-row-toggle" );
            TEST.ASSERT.notNull( _toggle, "Chaque ligne devrait porter le toggle (interrupteur Progression)" );
            TEST.ASSERT.ok( ( _toggle.getAttribute( "onclick" ) || "" ).indexOf( "event__cantrip__toggle" ) !== -1, "Le toggle devrait router event__cantrip__toggle" );
        }
        // On allume 5 tours de magie par les vrais clics de toggle
        let _to_click = _area.querySelectorAll( ".spells-cantrip-row" );
        for ( let i = 0; i < 5; i++ ) {
            _to_click[ i ].querySelector( ".level-up-row-toggle" ).click();
        }
        return TEST.wait();
    } ).then( function () {
        let _area = TEST_prepPane().querySelector( ".spells-cantrips" );
        TEST.ASSERT.equal( _area.querySelector( ".spells-cantrips-count" ).textContent, "5 / 5", "Le compte devrait etre 5 / 5, obtenu : [" + _area.querySelector( ".spells-cantrips-count" ).textContent + "]" );
        TEST.ASSERT.equal( _character.getCantrips().getSize(), 5, "Le domaine devrait compter 5 tours de magie actifs" );
        let _rows = _area.querySelectorAll( ".spells-cantrip-row" );
        for ( let i = 0; i < 5; i++ ) {
            TEST.ASSERT.equal( _rows[ i ].getAttribute( "data-current-phase" ), "SELECTED", "La ligne " + i + " devrait etre allumée (dorée)" );
        }
        // Le 6e toggle est refusé (max atteint)
        _rows[ 5 ].querySelector( ".level-up-row-toggle" ).click();
        return TEST.wait();
    } ).then( function () {
        let _area = TEST_prepPane().querySelector( ".spells-cantrips" );
        let _rows = _area.querySelectorAll( ".spells-cantrip-row" );
        TEST.ASSERT.equal( _rows[ 5 ].getAttribute( "data-current-phase" ), "RUNNING", "Le 6e tour de magie devrait rester éteint (max 5)" );
        TEST.ASSERT.equal( _character.getCantrips().getSize(), 5, "Le domaine devrait rester à 5" );
        // Re-cliquer le 1er l'éteint
        _rows[ 0 ].querySelector( ".level-up-row-toggle" ).click();
        return TEST.wait();
    } ).then( function () {
        let _area = TEST_prepPane().querySelector( ".spells-cantrips" );
        TEST.ASSERT.equal( _area.querySelector( ".spells-cantrips-count" ).textContent, "4 / 5", "Le compte devrait revenir à 4 / 5, obtenu : [" + _area.querySelector( ".spells-cantrips-count" ).textContent + "]" );
        TEST.ASSERT.equal( _character.getCantrips().getSize(), 4, "Le domaine devrait compter 4 actifs" );
        // save → load en mémoire : les tours de magie actifs sont relus
        let _saved = _character.getDataToSave();
        TEST.ASSERT.ok( _saved.cantrips && _saved.cantrips.length === 4, "Le save devrait porter les 4 tours de magie actifs, obtenu : " + JSON.stringify( _saved.cantrips ) );
        let _reloaded = new CHARACTER.Current();
        _reloaded.updateData( _saved );
        TEST.ASSERT.equal( _reloaded.getCantrips().getSize(), 4, "La relecture devrait rendre les 4 tours de magie actifs" );
        TEST.ASSERT.ok( _reloaded.getCantrips().isActive( "Bouclier" ), "Bouclier devrait etre relu actif" );
        // La feuille est laissée propre pour la suite
        TEST.RESET.sheet();
    } );
} );

TEST.RUNNER.register( "[PREPARATION] ajustement « tour de magie supplémentaire » = max de choix +N", function () {
    TEST.RESET.sheet();
    let _character = CONTROLLER.Character.current_character;
    TEST_openClassPopup();
    return TEST.clickTab( "body > .popup", "Magicien" ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__form__element_changed" );
        let _names = [ "Allumage", "Arc électrique", "Bouclier", "Connaître le chemin", "Détection de la magie", "Projectile télékinésique" ];
        for ( let i = 0, _size_i = _names.length; i < _size_i; i++ ) {
            CONTROLLER.Character.doActionAfter( "event__spell__add", { "param__spell__value": _names[ i ] } );
        }
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.SpellsWindow.NAME );
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.equal( _character.getCantrips().getMax( _character ), 5, "Le max devrait etre 5 sans ajustement, obtenu : " + _character.getCantrips().getMax( _character ) );
        let _area = TEST_prepPane().querySelector( ".spells-cantrips" );
        TEST.ASSERT.equal( _area.querySelector( ".spells-cantrips-count" ).textContent, "0 / 5", "Le compte devrait etre 0 / 5" );
        // Ajout de l'ajustement par le plat (geste de l'onglet Ajustements)
        CONTROLLER.Character.doActionAfter( "event__adjustment__add", { "param__adjustment__kind": "extra_cantrip", "param__adjustment__value": "1", "param__adjustment__explanation": "Don : tour de magie supplémentaire" } );
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.equal( _character.getCantrips().getMax( _character ), 6, "Le max devrait passer à 6 avec l'ajustement, obtenu : " + _character.getCantrips().getMax( _character ) );
        let _area = TEST_prepPane().querySelector( ".spells-cantrips" );
        TEST.ASSERT.equal( _area.querySelector( ".spells-cantrips-count" ).textContent, "0 / 6", "Le compte devrait suivre à 0 / 6, obtenu : [" + _area.querySelector( ".spells-cantrips-count" ).textContent + "]" );
        // Les 6 tours de magie peuvent maintenant etre tous choisis
        let _rows = _area.querySelectorAll( ".spells-cantrip-row" );
        for ( let i = 0; i < 6; i++ ) {
            _rows[ i ].querySelector( ".level-up-row-toggle" ).click();
        }
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.equal( _character.getCantrips().getSize(), 6, "Les 6 tours de magie devraient etre actifs, obtenu : " + _character.getCantrips().getSize() );
        let _area = TEST_prepPane().querySelector( ".spells-cantrips" );
        TEST.ASSERT.equal( _area.querySelector( ".spells-cantrips-count" ).textContent, "6 / 6", "Le compte devrait etre 6 / 6, obtenu : [" + _area.querySelector( ".spells-cantrips-count" ).textContent + "]" );
        // Retrait de l'ajustement : le max retombe à 5 (les actifs restent,
        // à désélectionner à la main)
        CONTROLLER.Character.doActionAfter( "event__adjustment__remove", { "param__adjustment__kind": "extra_cantrip", "param__adjustment__value": "1" } );
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.equal( _character.getCantrips().getMax( _character ), 5, "Le max devrait retomber à 5, obtenu : " + _character.getCantrips().getMax( _character ) );
        let _area = TEST_prepPane().querySelector( ".spells-cantrips" );
        TEST.ASSERT.equal( _area.querySelector( ".spells-cantrips-count" ).textContent, "6 / 5", "Le compte devrait lire 6 / 5, obtenu : [" + _area.querySelector( ".spells-cantrips-count" ).textContent + "]" );
        // save → load : l'ajustement est parti, les actifs sont relus
        let _saved = _character.getDataToSave();
        let _reloaded = new CHARACTER.Current();
        _reloaded.updateData( _saved );
        TEST.ASSERT.equal( _reloaded.getCantrips().getMax( _reloaded ), 5, "La relecture devrait rendre max 5" );
        TEST.ASSERT.equal( _reloaded.getCantrips().getSize(), 6, "La relecture devrait rendre les 6 actifs" );
        // La feuille est laissée propre pour la suite
        TEST.RESET.sheet();
    } );
} );

TEST.RUNNER.register( "[PREPARATION] source divine du prêtre = emplacements font réservés au sort de la divinité", function () {
    TEST.RESET.sheet();
    TEST_openRacePopup();
    let _promise = TEST.clickTab( "body > .popup", "Elfe" ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__form__element_changed" );
        return TEST_AjouterClasse( "Prêtre" );
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        TEST.ASSERT.equal( _character.getLevel(), 1, "Pré-condition : Prêtre niveau 1, obtenu : " + _character.getLevel() );
        let _slots = TEST_prepSlotsData();
        TEST.ASSERT.notNull( _slots && _slots.font, "La source divine devrait exister pour un prêtre" );
        if ( !_slots || !_slots.font ) {
            return;
        }
        TEST.ASSERT.equal( _slots.font.count, 4, "Niveau 1 : 4 emplacements de font, obtenu : " + _slots.font.count );
        TEST.ASSERT.equal( _slots.font.rank, 1, "La font va au rang le plus élevé de la grille (1), obtenu : " + _slots.font.rank );
        TEST.ASSERT.deepEqual( _slots.font.spells, [ "Guérison", "Mise à mal" ], "Sans divinité : les deux sorts de font autorisés, obtenu : " + JSON.stringify( _slots.font.spells ) );
        // Divinité Acavna (font Soins) : seul Guérison est autorisé
        CONTROLLER.Character.doActionAfter( "event__adjustment__add", { "param__adjustment__kind": "deity", "param__adjustment__value": "Acavna", "param__adjustment__explanation": "Test font", "param__adjustment__level": 1 } );
        return TEST.wait().then( function () {
            let _slots2 = TEST_prepSlotsData();
            TEST.ASSERT.deepEqual( _slots2.font.spells, [ "Guérison" ], "Acavna (Soins) : seul Guérison autorisé, obtenu : " + JSON.stringify( _slots2.font.spells ) );
            CONTROLLER.Character.doActionAfter( "event__spell__add", { "param__spell__value": "Guérison", "param__spell__comment": null } );
            CONTROLLER.Character.doActionAfter( "event__spell__add", { "param__spell__value": "Sommeil", "param__spell__comment": null } );
            return TEST.clickTab( ".character-sheet-windows", CHARACTER.SpellsWindow.NAME );
        } );
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _pane       = TEST_prepPane();
        let _font_rank  = _pane.querySelector( ".spells-slots-rank--font" );
        TEST.ASSERT.notNull( _font_rank, "La grille des emplacements devrait porter la colonne Font" );
        let _font_count = _pane.querySelector( ".spells-slots-count--font" );
        TEST.ASSERT.equal( _font_count ? _font_count.textContent : null, "4", "La colonne Font devrait compter 4 emplacements, obtenu : [" + ( _font_count && _font_count.textContent ) + "]" );
        let _font_section = _pane.querySelector( ".spells-preparation-rank[data-rank='font']" );
        TEST.ASSERT.notNull( _font_section, "La zone de préparation devrait porter la partie Source divine" );
        if ( !_font_section ) {
            return;
        }
        TEST.ASSERT.equal( _font_section.querySelectorAll( ".spells-preparation-slot" ).length, 4, "La partie font devrait rendre 4 emplacements, obtenu : " + _font_section.querySelectorAll( ".spells-preparation-slot" ).length );
        TEST.ASSERT.ok( _font_section.querySelector( ".spells-preparation-rank-title" ).textContent.indexOf( "Guérison" ) !== -1, "Le titre de la partie font devrait citer le sort autorisé (Guérison), obtenu : [" + _font_section.querySelector( ".spells-preparation-rank-title" ).textContent + "]" );
        // Options du slot font 0 : vide + Guérison seul (Sommeil exclu)
        let _slot0   = TEST_prepSlot( "font", 0 );
        let _values  = Array.prototype.map.call( _slot0.querySelectorAll( ".single-select-option" ), function ( o ) { return o.getAttribute( "data-value" ); } );
        TEST.ASSERT.deepEqual( _values, [ "", "Guérison" ], "Les options du slot font devraient être vide + Guérison, obtenu : " + JSON.stringify( _values ) );
        TEST.ASSERT.ok( TEST_prepClickOption( "font", 0, "Guérison" ), "L'option Guérison devrait exister dans le slot font 0" );
        return TEST.wait().then( function () {
            return TEST.waitCounterValue( TEST_prepTabCounter(), 5 );
        } );
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        TEST.ASSERT.equal( _character.getDailyPreparation().getSlotValue( "font", 0 ), "Guérison", "Le slot font 0 devrait porter Guérison, obtenu : " + _character.getDailyPreparation().getSlotValue( "font", 0 ) );
        let _entry = TEST_prepPane().querySelector( ".spells-entry[data-value='Guérison'] .spells-entry-prepared" );
        TEST.ASSERT.ok( _entry && _entry.textContent === "Préparé ×1", "L'entrée Guérison devrait porter le badge Préparé ×1, obtenu : [" + ( _entry && _entry.textContent ) + "]" );
        let _counter = TEST_prepTabCounter();
        TEST.ASSERT.equal( _counter ? _counter.getAttribute( "data-number" ) : null, "5", "Badge onglet : 2 rang 1 + 4 font - 1 préparé = 5 vides, obtenu : [" + ( _counter && _counter.getAttribute( "data-number" ) ) + "]" );
        // Niveau 5 : la font passe à 5 emplacements au rang 3
        for ( let i = 0; i < 4; i++ ) {
            _character.doActionAfter( "event__level_up__take_level", { "param__class_name": "Prêtre" } );
        }
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        TEST.ASSERT.equal( _character.getLevel(), 5, "Pré-condition : niveau 5, obtenu : " + _character.getLevel() );
        let _slots = TEST_prepSlotsData();
        TEST.ASSERT.equal( _slots.font.count, 5, "Niveau 5 : 5 emplacements de font, obtenu : " + _slots.font.count );
        TEST.ASSERT.equal( _slots.font.rank, 3, "Niveau 5 : la font va au rang 3, obtenu : " + _slots.font.rank );
        // save → load
        let _saved    = _character.getDataToSave();
        let _reloaded = new CHARACTER.Current();
        _reloaded.updateData( _saved );
        TEST.ASSERT.equal( _reloaded.getDailyPreparation().getSlotValue( "font", 0 ), "Guérison", "save → load : la préparation font est relue, obtenu : " + _reloaded.getDailyPreparation().getSlotValue( "font", 0 ) );
        TEST.ASSERT.equal( _reloaded.getSpellSlots().getSlotsData( _reloaded ).font.count, 5, "save → load : font 5 relue, obtenu : " + _reloaded.getSpellSlots().getSlotsData( _reloaded ).font.count );
        // Retrait de la divinité : les deux sorts de font reviennent
        CONTROLLER.Character.doActionAfter( "event__adjustment__remove", { "param__adjustment__kind": "deity", "param__adjustment__value": "Acavna" } );
        return TEST.wait();
    } ).then( function () {
        let _slots = TEST_prepSlotsData();
        TEST.ASSERT.deepEqual( _slots.font.spells, [ "Guérison", "Mise à mal" ], "Sans divinité : les deux sorts de font reviennent, obtenu : " + JSON.stringify( _slots.font.spells ) );
        // Non-prêtre : pas de font
        CONTROLLER.Character.doActionAfter( "event__spell__remove", { "param__spell__value": "Guérison" } );
        CONTROLLER.Character.doActionAfter( "event__spell__remove", { "param__spell__value": "Sommeil" } );
        TEST.RESET.sheet();
    } );
    return _promise;
} );
