"use strict";
/**
 * [BOOSTS ALTERNATIFS] suite indépendante (RESET, Elfe, Magicien niveau 1)
 * : les colonnes Niv5/10/15/20 de la grille de la Progression portent une
 * cellule "+" par caractéristique (mêmes mécanismes que la colonne Niv1 :
 * pool de jetons sur le conteneur, cellule posable UNE fois par bloc).
 *  1. Règle standard, niveau 1 : les cellules Niv5 rendent leur +/− mais le
 *     pool du bloc 5 est vide (0 jeton) — le + ne pose rien.
 *  2. Niveau 2 en règle standard : toujours 0 jeton (les 4 primes restent
 *     au palier 5). Case à cocher « règle alternative » cochée → 1 jeton
 *     au niveau 2 (bloc 5 = niveaux 2, 3, 4, 5).
 *  3. Le + posé sur FOR au niveau 2 vaut +2 (valeur finale +2) et consomme
 *     le jeton ; au niveau 3 un second jeton arrive mais le + de FOR ne se
 *     rallume pas (garde EDITED) — il faut une autre caractéristique (DEX).
 *  4. Niveaux 4 puis 5 : 4 jetons au total, posés sur 4 caractéristiques
 *     différentes (FOR, DEX, CON, INT). Le bloc 10 reste à 0 jeton tant que
 *     le niveau 7 n'est pas pris (règle alternative), puis 1 jeton au niveau 7.
 *  5. Save → load : la règle, les cellules posées et le restant des pools
 *     sont restaurés (recalculé depuis le niveau relu).
 *  6. Retour en règle standard au niveau 5 : 4 jetons au palier (tous posés) ;
 *     retrait d'un niveau (niveau 4) : 0 jeton au bloc 5, les cellules posées
 *     restent en place.
 */

function TEST_boostsPrendreNiveau() {
    let _take = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.LevelUpWindow.NAME + "'] .level-up-class-option[data-name='Magicien'] .level-up-class-option-take" );
    TEST.ASSERT.notNull( _take, "Le bouton + de la classe devrait être rendu" );
    if ( _take ) {
        _take.click();
    }
    return TEST.wait();
}

function TEST_boostsCellule( pane, char_key, block_class ) {
    return pane.querySelector( ".characteristic-line[data-name='" + char_key + "'] ." + block_class + " [data-name='event__more_button']" );
}

function TEST_boostsRuleCheckbox() {
    let _pane = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
    return _pane.querySelector( ".alternative-rule-boost-checkbox" );
}

function TEST_boostsToggleRule() {
    CHARACTER.LibraryWindow.goToSheet( CHARACTER.AdjustmentsWindow.NAME );
    let _checkbox = TEST_boostsRuleCheckbox();
    TEST.ASSERT.notNull( _checkbox, "La case de la règle devrait être dans l'onglet Ajustements" );
    if ( _checkbox ) {
        _checkbox.click();
    }
    CHARACTER.LibraryWindow.goToSheet( CHARACTER.LevelUpWindow.NAME );
    return TEST.wait();
}

TEST.RUNNER.register( "[BOOSTS] grille : cellules Niv5/10/15/20 rendues, règle standard = 0 jeton avant le palier", function () {
    TEST.RESET.sheet();
    TEST_openRacePopup();
    return TEST.clickTab( "body > .popup", "Elfe" ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__form__element_changed" );
        return TEST_AjouterClasse( "Magicien" );
    } ).then( function () {
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.LevelUpWindow.NAME );
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge" );
        if ( !_character ) {
            return;
        }
        TEST.ASSERT.equal( _character.getLevel(), 1, "Pre-condition : niveau 1, obtenu : " + _character.getLevel() );
        TEST.ASSERT.equal( _character.getBoostRule(), "standard", "La règle par défaut devrait être standard, obtenu : " + _character.getBoostRule() );
        let _pane = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.LevelUpWindow.NAME + "']" );
        // Les 4 colonnes de paliers rendent leur cellule avec les boutons +/−
        for ( let b = 0; b < CHARACTERISTICS.BOOST_BLOCKS.length; b++ ) {
            let _cls = "characteristic-bonus-niv" + CHARACTERISTICS.BOOST_BLOCKS[ b ];
            TEST.ASSERT.notNull( _pane.querySelector( ".characteristic-line[data-name='FOR'] ." + _cls + " [data-name='event__more_button']" ), "La cellule " + _cls + " de FOR devrait porter son +" );
            TEST.ASSERT.notNull( _pane.querySelector( ".characteristic-line[data-name='FOR'] ." + _cls + " [data-name='event__less_button']" ), "La cellule " + _cls + " de FOR devrait porter son −" );
        }
        // La case vit dans Ajustements, plus dans la barre de Progression
        TEST.ASSERT.isNull( _pane.querySelector( ".alternative-rule-boost-checkbox" ), "La case ne devrait plus être dans la Progression" );
        let _checkbox = TEST_boostsRuleCheckbox();
        TEST.ASSERT.notNull( _checkbox, "La case à cocher de la règle alternative devrait être dans Ajustements" );
        if ( _checkbox ) {
            TEST.ASSERT.notOk( _checkbox.checked, "La case ne devrait pas être cochée par défaut" );
        }
        // Règle standard au niveau 1 : aucun jeton dans les 4 pools
        let _characs = _character.getCharacteristics();
        for ( let b = 0; b < CHARACTERISTICS.BOOST_BLOCKS.length; b++ ) {
            TEST.ASSERT.equal( _characs.getLevelBonusPool( CHARACTERISTICS.BOOST_BLOCKS[ b ] ).bonus.getRemaining(), 0, "Le pool du bloc " + CHARACTERISTICS.BOOST_BLOCKS[ b ] + " devrait être à 0 jeton au niveau 1, obtenu : " + _characs.getLevelBonusPool( CHARACTERISTICS.BOOST_BLOCKS[ b ] ).bonus.getRemaining() );
        }
        // Le + de la cellule Niv5 de FOR ne pose rien (pool vide)
        let _for_before = _characs.getContentByUUID( "FOR" ).final_value.value;
        let _plus       = TEST_boostsCellule( _pane, "FOR", "characteristic-bonus-niv5" );
        TEST.ASSERT.notNull( _plus, "Le + de la cellule Niv5 de FOR devrait exister" );
        if ( _plus ) {
            _plus.click();
        }
        return TEST.wait().then( function () {
            TEST.ASSERT.equal( _characs.getContentByUUID( "FOR" ).level5_bonus.getValue(), 0, "Sans jeton, le + ne devrait rien poser sur FOR, obtenu : " + _characs.getContentByUUID( "FOR" ).level5_bonus.getValue() );
            TEST.ASSERT.equal( _characs.getContentByUUID( "FOR" ).final_value.value, _for_before, "La valeur finale de FOR ne devrait pas bouger" );
        } );
    } );
} );

TEST.RUNNER.register( "[BOOSTS] règle standard au niveau 2 : toujours 0 jeton ; règle alternative cochée → 1 jeton (bloc 5 = niveaux 2,3,4,5)", function () {
    let _character = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge" );
    if ( !_character ) {
        return;
    }
    return TEST_boostsPrendreNiveau().then( function () {
        TEST.ASSERT.equal( _character.getLevel(), 2, "Pre-condition : niveau 2, obtenu : " + _character.getLevel() );
        let _pool5 = _character.getCharacteristics().getLevel5Bonus();
        TEST.ASSERT.equal( _pool5.bonus.getRemaining(), 0, "Règle standard au niveau 2 : 0 jeton au bloc 5, obtenu : " + _pool5.bonus.getRemaining() );
        // Geste réel : la case d'Ajustements active la règle alternative
        return TEST_boostsToggleRule();
    } ).then( function () {
        TEST.ASSERT.equal( _character.getBoostRule(), "variant", "La règle alternative devrait être posée, obtenu : " + _character.getBoostRule() );
        let _pool5 = _character.getCharacteristics().getLevel5Bonus();
        TEST.ASSERT.equal( _pool5.bonus.getRemaining(), 1, "Règle alternative au niveau 2 : 1 jeton au bloc 5, obtenu : " + _pool5.bonus.getRemaining() );
        TEST.ASSERT.equal( CHARACTERISTICS.getBlockBoostCount( "variant", 5, 2 ), 1, "getBlockBoostCount(variant, 5, 2) devrait valoir 1" );
        TEST.ASSERT.equal( CHARACTERISTICS.getBlockBoostCount( "variant", 10, 2 ), 0, "getBlockBoostCount(variant, 10, 2) devrait valoir 0" );
        TEST.ASSERT.equal( CHARACTERISTICS.getBlockBoostCount( "standard", 5, 4 ), 0, "getBlockBoostCount(standard, 5, 4) devrait valoir 0" );
        TEST.ASSERT.equal( CHARACTERISTICS.getBlockBoostCount( "standard", 5, 5 ), 4, "getBlockBoostCount(standard, 5, 5) devrait valoir 4" );
        // Le + de la cellule Niv5 de FOR pose +2 et consomme le jeton
        let _for       = _character.getCharacteristics().getContentByUUID( "FOR" );
        let _for_begin = _for.final_value.value;
        let _pane      = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.LevelUpWindow.NAME + "']" );
        let _plus      = TEST_boostsCellule( _pane, "FOR", "characteristic-bonus-niv5" );
        TEST.ASSERT.notNull( _plus, "Le + de la cellule Niv5 de FOR devrait être rendu" );
        if ( !_plus ) {
            return;
        }
        _plus.click();
        return TEST.wait().then( function () {
            TEST.ASSERT.equal( _for.level5_bonus.getValue(), 2, "Le + du niveau 2 devrait poser +2 sur FOR, obtenu : " + _for.level5_bonus.getValue() );
            TEST.ASSERT.equal( _for.final_value.value, _for_begin + 2, "La valeur finale de FOR devrait gagner +2, attendu : " + ( _for_begin + 2 ) + ", obtenu : " + _for.final_value.value );
            TEST.ASSERT.equal( _pool5.bonus.getRemaining(), 0, "Le jeton devrait être consommé, obtenu : " + _pool5.bonus.getRemaining() );
        } );
    } );
} );

TEST.RUNNER.register( "[BOOSTS] le + posé au niveau 2 ne se rallume pas au niveau 3 (une prime par caractéristique et par bloc)", function () {
    let _character = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge" );
    if ( !_character ) {
        return;
    }
    return TEST_boostsPrendreNiveau().then( function () {
        TEST.ASSERT.equal( _character.getLevel(), 3, "Pre-condition : niveau 3, obtenu : " + _character.getLevel() );
        let _pool5 = _character.getCharacteristics().getLevel5Bonus();
        TEST.ASSERT.equal( _pool5.bonus.getRemaining(), 1, "Niveau 3 : 2 jetons au bloc 5 dont 1 déjà posé → 1 restant, obtenu : " + _pool5.bonus.getRemaining() );
        let _pane = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.LevelUpWindow.NAME + "']" );
        // Le + de FOR ne se rallume pas (cellule EDITED)
        let _for = _character.getCharacteristics().getContentByUUID( "FOR" );
        TEST_boostsCellule( _pane, "FOR", "characteristic-bonus-niv5" ).click();
        return TEST.wait().then( function () {
            TEST.ASSERT.equal( _for.level5_bonus.getValue(), 2, "Le + de FOR au niveau 3 devrait être un no-op (déjà posé au niveau 2), obtenu : " + _for.level5_bonus.getValue() );
            TEST.ASSERT.equal( _pool5.bonus.getRemaining(), 1, "Le jeton du niveau 3 ne devrait pas être consommé par FOR, obtenu : " + _pool5.bonus.getRemaining() );
            // Il se pose sur une autre caractéristique (DEX)
            let _dex = _character.getCharacteristics().getContentByUUID( "DEX" );
            TEST_boostsCellule( _pane, "DEX", "characteristic-bonus-niv5" ).click();
            return TEST.wait().then( function () {
                TEST.ASSERT.equal( _dex.level5_bonus.getValue(), 2, "Le + du niveau 3 devrait poser +2 sur DEX, obtenu : " + _dex.level5_bonus.getValue() );
                TEST.ASSERT.equal( _pool5.bonus.getRemaining(), 0, "Les 2 jetons du bloc 5 devraient être consommés, obtenu : " + _pool5.bonus.getRemaining() );
            } );
        } );
    } );
} );

TEST.RUNNER.register( "[BOOSTS] niveaux 4 et 5 : 4 primes sur 4 caractéristiques ; bloc 10 à 0 avant le niveau 7, 1 jeton au niveau 7 ; save → load", function () {
    let _character = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge" );
    if ( !_character ) {
        return;
    }
    let _pane = function () {
        return document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.LevelUpWindow.NAME + "']" );
    };
    return TEST_boostsPrendreNiveau().then( function () { // niveau 4
        return TEST_boostsPrendreNiveau();               // niveau 5
    } ).then( function () {
        TEST.ASSERT.equal( _character.getLevel(), 5, "Pre-condition : niveau 5, obtenu : " + _character.getLevel() );
        let _characs = _character.getCharacteristics();
        let _pool5   = _characs.getLevel5Bonus();
        TEST.ASSERT.equal( _pool5.bonus.getRemaining(), 2, "Niveau 5 : 4 jetons au bloc 5 dont 2 posés → 2 restants, obtenu : " + _pool5.bonus.getRemaining() );
        TEST.ASSERT.equal( _characs.getLevel10Bonus().bonus.getRemaining(), 0, "Le bloc 10 devrait rester à 0 jeton au niveau 5 (règle alternative), obtenu : " + _characs.getLevel10Bonus().bonus.getRemaining() );
        // Les 2 jetons restants sur CON et INT
        TEST_boostsCellule( _pane(), "CON", "characteristic-bonus-niv5" ).click();
        return TEST.wait();
    } ).then( function () {
        TEST_boostsCellule( _pane(), "INT", "characteristic-bonus-niv5" ).click();
        return TEST.wait();
    } ).then( function () {
        let _characs = _character.getCharacteristics();
        TEST.ASSERT.equal( _characs.getLevel5Bonus().bonus.getRemaining(), 0, "Les 4 jetons du bloc 5 devraient être consommés, obtenu : " + _characs.getLevel5Bonus().bonus.getRemaining() );
        let _keys = [ "FOR", "DEX", "CON", "INT" ];
        for ( let i = 0; i < _keys.length; i++ ) {
            TEST.ASSERT.equal( _characs.getContentByUUID( _keys[ i ] ).level5_bonus.getValue(), 2, "La cellule Niv5 de " + _keys[ i ] + " devrait valoir 2" );
        }
        TEST.ASSERT.equal( _characs.getContentByUUID( "SAG" ).level5_bonus.getValue(), 0, "SAG ne devrait pas être primée dans le bloc 5" );
        // Le bloc 10 s'ouvre au niveau 7 (règle alternative)
        return TEST_boostsPrendreNiveau(); // niveau 6
    } ).then( function () {
        TEST.ASSERT.equal( _character.getCharacteristics().getLevel10Bonus().bonus.getRemaining(), 0, "Niveau 6 : toujours 0 jeton au bloc 10, obtenu : " + _character.getCharacteristics().getLevel10Bonus().bonus.getRemaining() );
        return TEST_boostsPrendreNiveau(); // niveau 7
    } ).then( function () {
        TEST.ASSERT.equal( _character.getLevel(), 7, "Pre-condition : niveau 7, obtenu : " + _character.getLevel() );
        TEST.ASSERT.equal( _character.getCharacteristics().getLevel10Bonus().bonus.getRemaining(), 1, "Niveau 7 : 1 jeton au bloc 10 (colonne Niv10), obtenu : " + _character.getCharacteristics().getLevel10Bonus().bonus.getRemaining() );
        // Save → load
        let _saved    = _character.getDataToSave();
        TEST.ASSERT.equal( _saved.boost_rule, "variant", "Le save devrait porter la règle alternative, obtenu : " + _saved.boost_rule );
        TEST.ASSERT.equal( _saved.characteristics.FOR.level5_bonus.value, 2, "Le save devrait porter la cellule Niv5 de FOR, obtenu : " + JSON.stringify( _saved.characteristics.FOR.level5_bonus ) );
        let _reloaded = new CHARACTER.Current();
        _reloaded.updateData( _saved );
        _reloaded.doActionAfter( "event__data_loaded__done", { "param__current_character__object": _reloaded } );
        TEST.ASSERT.equal( _reloaded.getBoostRule(), "variant", "La règle alternative devrait survivre à la relecture, obtenu : " + _reloaded.getBoostRule() );
        TEST.ASSERT.equal( _reloaded.getLevel(), 7, "Le niveau relu devrait valoir 7, obtenu : " + _reloaded.getLevel() );
        let _rc = _reloaded.getCharacteristics();
        TEST.ASSERT.equal( _rc.getContentByUUID( "FOR" ).level5_bonus.getValue(), 2, "La cellule Niv5 de FOR devrait être restaurée à 2" );
        TEST.ASSERT.equal( _rc.getLevel5Bonus().bonus.getRemaining(), 0, "Le restant du bloc 5 devrait être recalculé à 0 après relecture, obtenu : " + _rc.getLevel5Bonus().bonus.getRemaining() );
        TEST.ASSERT.equal( _rc.getLevel10Bonus().bonus.getRemaining(), 1, "Le jeton du bloc 10 (niveau 7) devrait être distribué après relecture, obtenu : " + _rc.getLevel10Bonus().bonus.getRemaining() );
        TEST.ASSERT.equal( _rc.getContentByUUID( "FOR" ).final_value.value, _character.getCharacteristics().getContentByUUID( "FOR" ).final_value.value, "La valeur finale de FOR devrait être identique après relecture" );
    } );
} );

TEST.RUNNER.register( "[BOOSTS] retour en règle standard au niveau 5 : palier = 4 jetons ; retrait de niveau → 0 jeton, cellules posées conservées", function () {
    let _character = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge" );
    if ( !_character ) {
        return;
    }
    // Retour au niveau 5 (retraits réels)
    let _remove = function () {
        let _btn = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.LevelUpWindow.NAME + "'] .level-up-class-option[data-name='Magicien'] .level-up-class-option-remove" );
        TEST.ASSERT.notNull( _btn, "Le bouton − de la classe devrait être rendu" );
        if ( _btn ) {
            _btn.click();
        }
        return TEST.wait();
    };
    return _remove().then( function () { // niveau 6
        return _remove();               // niveau 5
    } ).then( function () {
        TEST.ASSERT.equal( _character.getLevel(), 5, "Pre-condition : retour au niveau 5, obtenu : " + _character.getLevel() );
        let _checkbox = TEST_boostsRuleCheckbox();
        TEST.ASSERT.notNull( _checkbox, "Pre-condition : case à cocher rendue dans Ajustements" );
        if ( _checkbox ) {
            TEST.ASSERT.ok( _checkbox.checked, "La case devrait être cochée (règle alternative active)" );
        }
        return TEST_boostsToggleRule(); // retour en standard
    } ).then( function () {
        TEST.ASSERT.equal( _character.getBoostRule(), "standard", "La règle standard devrait être de retour, obtenu : " + _character.getBoostRule() );
        let _pool5 = _character.getCharacteristics().getLevel5Bonus();
        TEST.ASSERT.equal( _pool5.bonus.getRemaining(), 0, "Niveau 5 en standard : 4 jetons au palier, tous posés → 0 restant, obtenu : " + _pool5.bonus.getRemaining() );
        // Retrait d'un niveau → niveau 4 : plus de jeton au bloc 5, les cellules posées restent
        let _btn = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.LevelUpWindow.NAME + "'] .level-up-class-option[data-name='Magicien'] .level-up-class-option-remove" );
        if ( _btn ) {
            _btn.click();
        }
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.equal( _character.getLevel(), 4, "Pre-condition : niveau 4, obtenu : " + _character.getLevel() );
        let _pool5 = _character.getCharacteristics().getLevel5Bonus();
        TEST.ASSERT.equal( _pool5.bonus.getRemaining(), 0, "Niveau 4 en standard : 0 jeton au bloc 5, obtenu : " + _pool5.bonus.getRemaining() );
        TEST.ASSERT.equal( _character.getCharacteristics().getContentByUUID( "FOR" ).level5_bonus.getValue(), 2, "La cellule posée de FOR devrait rester à 2 après le retrait de niveau, obtenu : " + _character.getCharacteristics().getContentByUUID( "FOR" ).level5_bonus.getValue() );
    } );
} );
