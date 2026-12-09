"use strict";
/**
 * [BOOST 18] suites indépendantes (RESET) : règle PF2 — à 18 ou plus, chaque
 * prime ne vaut plus que +1 (18 → 19, pas 20) ; une pénalité vaut toujours −2.
 * Le seuil se teste sur la valeur AVANT pose de la prime (la cellule courante
 * est retirée du total, cas forced où elle est déjà posée au calcul).
 *  1. Elfe + Magicien niv 5 : DEX monté à 18 (race +2, historique +2,
 *     Niv1 +2, ajustement +2) → le + du palier Niv5 sur DEX pose +1 (final 19)
 *     tandis que sur FOR (10) il pose +2. Save → load restaure.
 *  2. Fetchelin + Magicien niv 5 : INT monté à 18 (classe +2, historique +2,
 *     Niv1 +2, ajustement +2) puis +1 au palier Niv5 (INT = 19) → le malus
 *     libre (− sur la cellule Race de INT, seule source à pool malus) pose
 *     −2 (final 17), pas −1.
 */

function TEST_boost18Cellule( pane, char_key, block_class, button ) {
    return pane.querySelector( ".characteristic-line[data-name='" + char_key + "'] ." + block_class + " [data-name='" + button + "']" );
}

// RESET + race + Magicien + onglet Progression, puis la carac monte a 18 :
// classe/race forcée +2, historique Acolyte libre +2, Niv1 +2, ajustement +2
function TEST_boost18SetupCarac18( race_name, char_key, char_label, forced_col ) {
    TEST.RESET.sheet();
    TEST_openRacePopup();
    return TEST.clickTab( "body > .popup", race_name ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__form__element_changed" );
        return TEST_AjouterClasse( "Magicien" );
    } ).then( function () {
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.LevelUpWindow.NAME );
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__historic__select", { "param__historic__name": "Acolyte" } );
        let _pane = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.LevelUpWindow.NAME + "']" );
        let _hist = TEST_boost18Cellule( _pane, char_key, "characteristic-bonus-historic", "event__more_button" );
        let _niv1 = TEST_boost18Cellule( _pane, char_key, "characteristic-bonus-level1", "event__more_button" );
        TEST.ASSERT.notNull( _hist, "Le + de la colonne Historique de " + char_key + " devrait etre rendu" );
        TEST.ASSERT.notNull( _niv1, "Le + de la cellule Niv1 de " + char_key + " devrait etre rendu" );
        if ( _hist ) { _hist.click(); }
        if ( _niv1 ) { _niv1.click(); }
        CONTROLLER.Character.doActionAfter( "event__adjustment__add", { "param__adjustment__kind": "characteristic_boost", "param__adjustment__value": char_label, "param__adjustment__explanation": "test 18" } );
        return TEST.wait();
    } ).then( function () {
        let _char = CONTROLLER.Character.current_character.getCharacteristics().getContentByUUID( char_key );
        // la colonne forcée (race DEX / classe INT) compte +2 en plus
        let _expected = 10 + 2 + 2 + 2 + 2;
        TEST.ASSERT.equal( _char.final_value.value, _expected, "Pre-condition : " + char_key + " monte a " + _expected + " (forcée +2, hist +2, Niv1 +2, ajust +2), obtenu : " + _char.final_value.value );
    } );
}

function TEST_boost18Niveau5() {
    return TEST_boostsPrendreNiveau().then( function () {
        return TEST_boostsPrendreNiveau();
    } ).then( function () {
        return TEST_boostsPrendreNiveau();
    } ).then( function () {
        return TEST_boostsPrendreNiveau();
    } );
}

// La valeur posée dans une cellule se lit sur son label (la cellule contient
// aussi les boutons +/− : son textContent brut n'est pas fiable)
function TEST_boost18CelluleValeur( pane, char_key, block_class ) {
    let _cell = pane.querySelector( ".characteristic-line[data-name='" + char_key + "'] ." + block_class );
    if ( !_cell ) {
        return null;
    }
    // la cellule = conteneur flex (bouton −, label de valeur, bouton +) :
    // le label est l'enfant sans data-name
    let _box  = _cell.querySelector( ".flex-layout-justify-around" );
    if ( !_box ) {
        return _cell.textContent;
    }
    let _kids = _box.children;
    for ( let i = 0, _size_i = _kids.length; i < _size_i; i++ ) {
        if ( !_kids[ i ].getAttribute( "data-name" ) ) {
            return _kids[ i ].textContent;
        }
    }
    return _box.textContent;
}

TEST.RUNNER.register( "[BOOST 18] prime à 18 = +1 (pas +2), en dessous de 18 = +2 ; save/load", function () {
    return TEST_boost18SetupCarac18( "Elfe", "DEX", "Dextérité" ).then( function () {
        return TEST_boost18Niveau5();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        let _characs   = _character.getCharacteristics();
        let _pane      = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.LevelUpWindow.NAME + "']" );
        let _dex       = _characs.getContentByUUID( "DEX" );
        let _for       = _characs.getContentByUUID( "FOR" );
        TEST.ASSERT.equal( _character.getLevel(), 5, "Pre-condition : niveau 5, obtenu : " + _character.getLevel() );
        TEST.ASSERT.equal( _characs.getLevel5Bonus().bonus.getRemaining(), 4, "4 jetons au bloc 5 au niveau 5, obtenu : " + _characs.getLevel5Bonus().bonus.getRemaining() );
        TEST.ASSERT.equal( _dex.final_value.value, 18, "Pre-condition : DEX = 18, obtenu : " + _dex.final_value.value );
        // Contrôle : FOR à 10 prend +2 au palier (en dessous de 18)
        let _for_plus = TEST_boost18Cellule( _pane, "FOR", "characteristic-bonus-niv5", "event__more_button" );
        TEST.ASSERT.notNull( _for_plus, "Le + Niv5 de FOR devrait etre rendu" );
        if ( _for_plus ) { _for_plus.click(); }
        return TEST.wait().then( function () {
            TEST.ASSERT.equal( _for.level5_bonus.getValue(), 2, "FOR a 10 : la prime devrait valoir +2, obtenu : " + _for.level5_bonus.getValue() );
            TEST.ASSERT.equal( _for.final_value.value, 12, "FOR devrait valoir 12, obtenu : " + _for.final_value.value );
            // Cœur du test : DEX à 18 prend +1 (pas +2)
            let _dex_plus = TEST_boost18Cellule( _pane, "DEX", "characteristic-bonus-niv5", "event__more_button" );
            TEST.ASSERT.notNull( _dex_plus, "Le + Niv5 de DEX devrait etre rendu" );
            if ( _dex_plus ) { _dex_plus.click(); }
            return TEST.wait();
        } );
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        let _characs   = _character.getCharacteristics();
        let _pane      = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.LevelUpWindow.NAME + "']" );
        let _dex       = _characs.getContentByUUID( "DEX" );
        TEST.ASSERT.equal( _dex.level5_bonus.getValue(), 1, "DEX a 18 : la prime devrait valoir +1, obtenu : " + _dex.level5_bonus.getValue() );
        TEST.ASSERT.equal( _dex.final_value.value, 19, "DEX devrait valoir 19 (18 + 1), obtenu : " + _dex.final_value.value );
        TEST.ASSERT.equal( TEST_boost18CelluleValeur( _pane, "DEX", "characteristic-bonus-niv5" ), "1", "La cellule Niv5 de DEX devrait afficher la valeur 1, obtenu : " + TEST_boost18CelluleValeur( _pane, "DEX", "characteristic-bonus-niv5" ) );
        TEST.ASSERT.equal( _characs.getLevel5Bonus().bonus.getRemaining(), 2, "2 jetons restants (FOR + DEX), obtenu : " + _characs.getLevel5Bonus().bonus.getRemaining() );
        // save → load en mémoire
        let _saved    = _character.getDataToSave();
        let _reloaded = new CHARACTER.Current();
        _reloaded.updateData( _saved );
        _reloaded.doActionAfter( "event__data_loaded__done", { "param__current_character__object": _reloaded } );
        let _dex_r = _reloaded.getCharacteristics().getContentByUUID( "DEX" );
        TEST.ASSERT.equal( _dex_r.level5_bonus.getValue(), 1, "Après load : la prime de DEX devrait relire +1, obtenu : " + _dex_r.level5_bonus.getValue() );
        TEST.ASSERT.equal( _dex_r.final_value.value, 19, "Après load : DEX devrait valoir 19, obtenu : " + _dex_r.final_value.value );
    } );
} );

TEST.RUNNER.register( "[BOOST 18] pénalité libre à 19+ reste −2 (pas −1)", function () {
    return TEST_boost18SetupCarac18( "Fetchelin", "INT", "Intelligence" ).then( function () {
        return TEST_boost18Niveau5();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        let _pane      = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.LevelUpWindow.NAME + "']" );
        let _int       = _character.getCharacteristics().getContentByUUID( "INT" );
        // Palier Niv5 sur INT à 18 → +1 → INT = 19
        let _int_plus = TEST_boost18Cellule( _pane, "INT", "characteristic-bonus-niv5", "event__more_button" );
        TEST.ASSERT.notNull( _int_plus, "Le + Niv5 de INT devrait etre rendu" );
        if ( _int_plus ) { _int_plus.click(); }
        return TEST.wait().then( function () {
            TEST.ASSERT.equal( _int.final_value.value, 19, "INT devrait valoir 19 après le palier (18 + 1), obtenu : " + _int.final_value.value );
            // Le − sur la cellule Race de INT (vide chez le Fetchelin, seule
            // colonne à pool malus) pose la pénalité libre : à 19+, toujours −2
            let _less = TEST_boost18Cellule( _pane, "INT", "characteristic-bonus-race", "event__less_button" );
            TEST.ASSERT.notNull( _less, "Le − de la cellule Race de INT devrait etre rendu" );
            if ( _less ) { _less.click(); }
            return TEST.wait();
        } );
    } ).then( function () {
        let _int = CONTROLLER.Character.current_character.getCharacteristics().getContentByUUID( "INT" );
        TEST.ASSERT.equal( _int.race_bonus.getValue(), -2, "Le malus à 19+ devrait valoir −2, obtenu : " + _int.race_bonus.getValue() );
        TEST.ASSERT.equal( _int.final_value.value, 17, "INT devrait valoir 17 (19 − 2), obtenu : " + _int.final_value.value );
    } );
} );
