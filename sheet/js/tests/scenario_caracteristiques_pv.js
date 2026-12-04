"use strict";
/**
 * [PV CARAC] Le modificateur de Constitution pilote les PV : au +/− d'une
 * cellule de caractéristique (et via un boost posé en ajustement), le total
 * PV est recalculé AVANT le broadcast aux fenêtres — le champ PV du Général,
 * la bande PV de l'onglet Combat et la ligne PV de la Progression suivent
 * SANS activation d'onglet (les champs des panneaux cachés sont lus
 * directement dans le DOM).
 * Départ : feuille vide (TEST.RESET.sheet()), Elfe + Magicien niveau 1.
 *  1. PV de départ = domaine, affichés aux trois endroits.
 *  2. Geste réel du + sur la cellule Niv1 de CON (dans la Progression) :
 *     le mod CON monte d'un pas, le max PV monte de (niveaux actifs),
 *     les trois affichages suivent sans quitter l'onglet.
 *  3. Geste réel du − : retour au total d'avant, idem.
 *  4. Boost « Constitution » posé en ajustement : même suivi, puis retrait.
 */
var TEST_pvMaxExpectedAfterConBoost = function ( character_object, max_before ) {
    return max_before + character_object.getLevel();
};

TEST.RUNNER.register( "[PV CARAC] PV de départ = domaine, affichés Général + Combat + Progression", function () {
    TEST.RESET.sheet();
    TEST_openRacePopup();
    return TEST.clickTab( "body > .popup", "Elfe" ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__form__element_changed" );
        return TEST_AjouterClasse( "Magicien" );
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        TEST.ASSERT.notNull( _character, "Pre-condition : personnage chargé" );
        if ( !_character ) {
            return;
        }
        let _max = _character.getHealth().getMaxHP();
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.LevelUpWindow.NAME ).then( function () {
            return TEST.wait();
        } ).then( function () {
            let _pane = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.LevelUpWindow.NAME + "']" );
            TEST.ASSERT.equal( _pane.querySelector( ".level-up-life-total-value" ).textContent, "Points de vie : " + _max, "La ligne PV de la Progression devrait afficher le total du domaine (" + _max + "), obtenu : [" + _pane.querySelector( ".level-up-life-total-value" ).textContent + "]" );
            return TEST.clickTab( ".character-sheet-windows", CHARACTER.GeneralWindow.NAME );
        } ).then( function () {
            return TEST.wait();
        } ).then( function () {
            let _pv = document.querySelector( ".characters-sheet-content .area-pv input.health-points-link" );
            TEST.ASSERT.notNull( _pv, "Pre-condition : champ PV du Général rendu" );
            if ( _pv ) {
                TEST.ASSERT.equal( _pv.value.split( " / " )[ 1 ], "" + _max, "Le champ PV du Général devrait afficher le max du domaine (" + _max + "), obtenu : [" + _pv.value + "]" );
            }
            return TEST.clickTab( ".character-sheet-windows", CHARACTER.CombatWindow.NAME );
        } ).then( function () {
            return TEST.wait();
        } ).then( function () {
            let _band = document.querySelector( ".property-tab-pane[data-name='" + CHARACTER.CombatWindow.NAME + "'] .combat-health-points-value" );
            TEST.ASSERT.notNull( _band, "Pre-condition : bande PV du Combat rendue" );
            if ( _band ) {
                TEST.ASSERT.equal( _band.textContent.split( " / " )[ 1 ], "" + _max, "La bande PV du Combat devrait afficher le max du domaine (" + _max + "), obtenu : [" + _band.textContent + "]" );
            }
        } );
    } );
} );

TEST.RUNNER.register( "[PV CARAC] + sur la cellule Niv1 de CON = PV recalculés et suivis partout sans activation", function () {
    let _character                     = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage chargé" );
    if ( !_character ) {
        return;
    }
    let _max_before                    = _character.getHealth().getMaxHP();
    let _con                           = _character.getCharacteristics().getContentByUUID( CHARACTERISTICS.CON.key );
    let _mod_before                    = _con.getModifierValue();
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.LevelUpWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _pane                      = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.LevelUpWindow.NAME + "']" );
        let _more                      = _pane.querySelector( ".characteristic-line[data-name='CON'] .characteristic-bonus-level1 [data-name='event__more_button']" );
        TEST.ASSERT.notNull( _more, "Pre-condition : le + de la cellule Niv1 de CON dans le panneau Progression" );
        if ( !_more ) {
            return;
        }
        _more.click();
        return TEST.wait();
    } ).then( function () {
        let _max_after                 = _character.getHealth().getMaxHP();
        TEST.ASSERT.equal( _con.getModifierValue(), _mod_before + 1, "Le mod CON devrait monter d'un pas, obtenu : " + _con.getModifierValue() + " contre " + _mod_before );
        TEST.ASSERT.equal( _max_after, TEST_pvMaxExpectedAfterConBoost( _character, _max_before ), "Le max PV devrait monter de (niveaux actifs) = " + _character.getLevel() + ", attendu : " + TEST_pvMaxExpectedAfterConBoost( _character, _max_before ) + ", obtenu : " + _max_after );
        // Les trois affichages suivent SANS activation d'onglet (lus dans le DOM des panneaux cachés)
        let _pane                      = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.LevelUpWindow.NAME + "']" );
        TEST.ASSERT.equal( _pane.querySelector( ".level-up-life-total-value" ).textContent, "Points de vie : " + _max_after, "La ligne PV de la Progression devrait suivre sans quitter l'onglet, obtenu : [" + _pane.querySelector( ".level-up-life-total-value" ).textContent + "]" );
        let _pv                        = document.querySelector( ".characters-sheet-content .area-pv input.health-points-link" );
        TEST.ASSERT.equal( _pv.value.split( " / " )[ 1 ], "" + _max_after, "Le champ PV du Général devrait suivre sans activation, obtenu : [" + _pv.value + "]" );
        let _band                      = document.querySelector( ".property-tab-pane[data-name='" + CHARACTER.CombatWindow.NAME + "'] .combat-health-points-value" );
        TEST.ASSERT.equal( _band.textContent.split( " / " )[ 1 ], "" + _max_after, "La bande PV du Combat devrait suivre sans activation, obtenu : [" + _band.textContent + "]" );
    } );
} );

TEST.RUNNER.register( "[PV CARAC] − sur la cellule Niv1 de CON = retour au total d'avant", function () {
    let _character                     = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage chargé (état du test précédent : boost CON posé)" );
    if ( !_character ) {
        return;
    }
    let _max_before                    = _character.getHealth().getMaxHP();
    let _pane                          = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.LevelUpWindow.NAME + "']" );
    let _less                          = _pane ? _pane.querySelector( ".characteristic-line[data-name='CON'] .characteristic-bonus-level1 [data-name='event__less_button']" ) : null;
    TEST.ASSERT.notNull( _less, "Pre-condition : le − de la cellule Niv1 de CON" );
    if ( !_less ) {
        return;
    }
    _less.click();
    return TEST.wait().then( function () {
        let _max_after                 = _character.getHealth().getMaxHP();
        TEST.ASSERT.equal( _max_after, _max_before - _character.getLevel(), "Le max PV devrait redescendre de (niveaux actifs) = " + _character.getLevel() + ", attendu : " + ( _max_before - _character.getLevel() ) + ", obtenu : " + _max_after );
        TEST.ASSERT.equal( _pane.querySelector( ".level-up-life-total-value" ).textContent, "Points de vie : " + _max_after, "La ligne PV de la Progression devrait suivre, obtenu : [" + _pane.querySelector( ".level-up-life-total-value" ).textContent + "]" );
        let _pv                        = document.querySelector( ".characters-sheet-content .area-pv input.health-points-link" );
        TEST.ASSERT.equal( _pv.value.split( " / " )[ 1 ], "" + _max_after, "Le champ PV du Général devrait suivre, obtenu : [" + _pv.value + "]" );
        let _band                      = document.querySelector( ".property-tab-pane[data-name='" + CHARACTER.CombatWindow.NAME + "'] .combat-health-points-value" );
        TEST.ASSERT.equal( _band.textContent.split( " / " )[ 1 ], "" + _max_after, "La bande PV du Combat devrait suivre, obtenu : [" + _band.textContent + "]" );
    } );
} );

TEST.RUNNER.register( "[PV CARAC] boost Constitution en ajustement = PV suivis, puis retrait", function () {
    let _character                     = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage chargé" );
    if ( !_character ) {
        return;
    }
    let _max_before                    = _character.getHealth().getMaxHP();
    CONTROLLER.Character.doActionAfter( "event__adjustment__add", { "param__adjustment__kind": "characteristic_boost", "param__adjustment__value": "Constitution", "param__adjustment__explanation": "test PV" } );
    return TEST.wait().then( function () {
        let _max_after                 = _character.getHealth().getMaxHP();
        TEST.ASSERT.equal( _max_after, TEST_pvMaxExpectedAfterConBoost( _character, _max_before ), "Le boost Constitution devrait monter le max PV de (niveaux actifs), attendu : " + TEST_pvMaxExpectedAfterConBoost( _character, _max_before ) + ", obtenu : " + _max_after );
        let _pv                        = document.querySelector( ".characters-sheet-content .area-pv input.health-points-link" );
        TEST.ASSERT.equal( _pv.value.split( " / " )[ 1 ], "" + _max_after, "Le champ PV du Général devrait suivre le boost d'ajustement, obtenu : [" + _pv.value + "]" );
        let _band                      = document.querySelector( ".property-tab-pane[data-name='" + CHARACTER.CombatWindow.NAME + "'] .combat-health-points-value" );
        TEST.ASSERT.equal( _band.textContent.split( " / " )[ 1 ], "" + _max_after, "La bande PV du Combat devrait suivre le boost d'ajustement, obtenu : [" + _band.textContent + "]" );
        // La suite reprend une feuille propre
        CONTROLLER.Character.doActionAfter( "event__adjustment__remove", { "param__adjustment__kind": "characteristic_boost", "param__adjustment__value": "Constitution" } );
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.equal( _character.getHealth().getMaxHP(), _max_before, "Après retrait du boost, le max PV devrait revenir à " + _max_before + ", obtenu : " + _character.getHealth().getMaxHP() );
    } );
} );

TEST.RUNNER.register( "[PV DONS] ajustement don « Robustesse » = +1 PV × niveau actif, suivi aux 3 affichages, puis retrait", function () {
    let _character                     = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage chargé" );
    if ( !_character ) {
        return;
    }
    TEST.ASSERT.equal( _character.getLevel(), 1, "Pre-condition : Magicien niveau 1, obtenu : " + _character.getLevel() );
    let _max_before                    = _character.getHealth().getMaxHP();
    CONTROLLER.Character.doActionAfter( "event__adjustment__add", { "param__adjustment__kind": "feat", "param__adjustment__value": "Robustesse", "param__adjustment__explanation": "test PV don" } );
    return TEST.wait().then( function () {
        let _max_after                 = _character.getHealth().getMaxHP();
        let _hp                        = _character.getFeatHpPerLevel();
        TEST.ASSERT.equal( _hp.per_level, 1, "Robustesse devrait compter 1 PV/niveau, obtenu : " + _hp.per_level );
        TEST.ASSERT.ok( _hp.feats.indexOf( "Robustesse" ) !== -1, "Robustesse devrait figurer dans les dons PV du personnage, obtenu : [" + _hp.feats.join( ", " ) + "]" );
        TEST.ASSERT.equal( _max_after, _max_before + _character.getLevel(), "Le max PV devrait monter de 1 × niveau actif (" + _character.getLevel() + "), attendu : " + ( _max_before + _character.getLevel() ) + ", obtenu : " + _max_after );
        // Les trois affichages suivent sans activation d'onglet
        let _pane                      = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.LevelUpWindow.NAME + "']" );
        TEST.ASSERT.equal( _pane.querySelector( ".level-up-life-total-value" ).textContent, "Points de vie : " + _max_after, "La ligne PV de la Progression devrait suivre, obtenu : [" + _pane.querySelector( ".level-up-life-total-value" ).textContent + "]" );
        let _pv                        = document.querySelector( ".characters-sheet-content .area-pv input.health-points-link" );
        TEST.ASSERT.equal( _pv.value.split( " / " )[ 1 ], "" + _max_after, "Le champ PV du Général devrait suivre, obtenu : [" + _pv.value + "]" );
        let _band                      = document.querySelector( ".property-tab-pane[data-name='" + CHARACTER.CombatWindow.NAME + "'] .combat-health-points-value" );
        TEST.ASSERT.equal( _band.textContent.split( " / " )[ 1 ], "" + _max_after, "La bande PV du Combat devrait suivre, obtenu : [" + _band.textContent + "]" );
        // Retrait : retour au total d'avant
        CONTROLLER.Character.doActionAfter( "event__adjustment__remove", { "param__adjustment__kind": "feat", "param__adjustment__value": "Robustesse" } );
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.equal( _character.getHealth().getMaxHP(), _max_before, "Après retrait du don, le max PV devrait revenir à " + _max_before + ", obtenu : " + _character.getHealth().getMaxHP() );
        TEST.ASSERT.equal( _character.getFeatHpPerLevel().per_level, 0, "Le bonus PV/niveau devrait retomber à 0, obtenu : " + _character.getFeatHpPerLevel().per_level );
    } );
} );

TEST.RUNNER.register( "[PV DONS] don général validé en Progression (niveau 3) : +1 PV × 3 niveaux, popup = tableau par niveau, vidage = retour", function () {
    let _character                     = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage chargé" );
    if ( !_character ) {
        return;
    }
    // Passage au niveau 3 (le Magicien y obtient une ligne « don général »)
    _character.doActionAfter( "event__level_up__take_level", { "param__class_name": "Magicien" } );
    _character.doActionAfter( "event__level_up__take_level", { "param__class_name": "Magicien" } );
    return TEST.wait().then( function () {
        TEST.ASSERT.equal( _character.getLevel(), 3, "Pre-condition : Magicien niveau 3, obtenu : " + _character.getLevel() );
        // Recherche de la ligne de don proposant Robustesse parmi les niveaux actifs
        let _feat_line                 = null;
        let _levels                    = _character.getLevelHistory();
        for ( let i = 0, _size_i = _levels.getSize(); i < _size_i && !_feat_line; i++ ) {
            let _entry                 = _levels.getContent( i );
            if ( !_entry.isEnabled() ) {
                continue;
            }
            for ( let j = 0, _size_j = _entry.getSize(); j < _size_j; j++ ) {
                let _line              = _entry.getContent( j );
                if ( _line.type && LEVELUP.CHOICE_TYPES.indexOf( _line.type ) !== -1 && _line.options && _line.options.some( function ( o ) { return o.name === "Robustesse"; } ) ) {
                    _feat_line         = _line;
                    break;
                }
            }
        }
        TEST.ASSERT.notNull( _feat_line, "Pre-condition : une ligne de don devrait proposer Robustesse (don général niv 1)" );
        if ( !_feat_line ) {
            return;
        }
        let _con                       = _character.getCharacteristics().getContentByUUID( CHARACTERISTICS.CON.key );
        let _con_mod                   = _con.getModifierValue();
        let _life_class                = CLASSES.getDataByName( "Magicien" ).life_point_by_level;
        let _max_before                = _character.getHealth().getMaxHP();
        CONTROLLER.Character.doActionAfter( "event__level_up__select_choice", { "param__level_up_skill__uuid": _feat_line.getUUID(), "param__choice_value": "Robustesse" } );
        return TEST.wait().then( function () {
            TEST.ASSERT.equal( _feat_line.isActive(), true, "La ligne de don devrait être validée (SELECTED)" );
            TEST.ASSERT.equal( _feat_line.getSelectedValue(), "Robustesse", "La ligne devrait porter Robustesse, obtenu : " + _feat_line.getSelectedValue() );
            let _hp                    = _character.getFeatHpPerLevel();
            TEST.ASSERT.equal( _hp.per_level, 1, "Le bonus PV/niveau devrait valoir 1, obtenu : " + _hp.per_level );
            let _max_after             = _character.getHealth().getMaxHP();
            TEST.ASSERT.equal( _max_after, _max_before + 3, "Robustesse devrait ajouter 1 PV × 3 niveaux actifs, attendu : " + ( _max_before + 3 ) + ", obtenu : " + _max_after );
            // Suivi en place des 3 affichages (event__health__max_changed)
            let _pane                  = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.LevelUpWindow.NAME + "']" );
            TEST.ASSERT.equal( _pane.querySelector( ".level-up-life-total-value" ).textContent, "Points de vie : " + _max_after, "La ligne PV de la Progression devrait suivre la validation du don, obtenu : [" + _pane.querySelector( ".level-up-life-total-value" ).textContent + "]" );
            let _pv                    = document.querySelector( ".characters-sheet-content .area-pv input.health-points-link" );
            TEST.ASSERT.equal( _pv.value.split( " / " )[ 1 ], "" + _max_after, "Le champ PV du Général devrait suivre, obtenu : [" + _pv.value + "]" );
            let _band                  = document.querySelector( ".property-tab-pane[data-name='" + CHARACTER.CombatWindow.NAME + "'] .combat-health-points-value" );
            TEST.ASSERT.equal( _band.textContent.split( " / " )[ 1 ], "" + _max_after, "La bande PV du Combat devrait suivre, obtenu : [" + _band.textContent + "]" );
            // Popup PV : tableau du calcul PAR NIVEAU + ligne des dons dans les sources
            return TEST.clickTab( ".character-sheet-windows", CHARACTER.LevelUpWindow.NAME );
        } ).then( function () {
            return TEST.wait();
        } ).then( function () {
            let _pane                  = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.LevelUpWindow.NAME + "']" );
            let _life_line             = _pane.querySelector( ".level-up-life-total" );
            TEST.ASSERT.notNull( _life_line, "Pre-condition : ligne Points de vie de la Progression" );
            if ( !_life_line ) {
                return;
            }
            _life_line.click();
            let _overlay               = document.querySelector( ".popup-overlay[data-popup-uuid='character__health'][data-current-phase='RUNNING']" );
            TEST.ASSERT.notNull( _overlay, "Le clic sur la ligne PV devrait ouvrir la popup de détail" );
            if ( !_overlay ) {
                return;
            }
            TEST.ASSERT.equal( _overlay.querySelector( ".popup-health-total" ).textContent, _character.getHealth().getMaxHP() + " PV", "Le total de la popup devrait valoir le max PV du domaine" );
            // Tableau par niveau : 1 ligne d'en-tête + 3 niveaux actifs
            let _table                 = _overlay.querySelector( ".popup-health-table" );
            TEST.ASSERT.notNull( _table, "La popup devrait porter le tableau de calcul par niveau" );
            if ( _table ) {
                let _rows              = _table.querySelectorAll( ".popup-health-table-row" );
                TEST.ASSERT.equal( _rows.length, 4, "Le tableau devrait porter 1 en-tête + 3 lignes de niveau, obtenu : " + _rows.length );
                let _head              = _rows[ 0 ].querySelectorAll( ".popup-health-table-head span, .popup-health-table-row span" );
                TEST.ASSERT.ok( _rows[ 0 ].classList.contains( "popup-health-table-head" ), "La première ligne devrait être l'en-tête" );
                TEST.ASSERT.equal( _rows[ 0 ].textContent.replace( /\s+/g, " " ).trim(), "Niveau Classe PV classe Mod CON Dons Total", "L'en-tête du tableau devrait être lisible, obtenu : [" + _rows[ 0 ].textContent.replace( /\s+/g, " " ).trim() + "]" );
                let _row3              = _rows[ 3 ];
                let _cells             = _row3.querySelectorAll( "span" );
                TEST.ASSERT.equal( _cells[ 0 ].textContent, "3", "La ligne du niveau 3 devrait porter le niveau 3, obtenu : " + _cells[ 0 ].textContent );
                TEST.ASSERT.equal( _cells[ 1 ].textContent, "Magicien", "La ligne du niveau 3 devrait citer la classe, obtenu : " + _cells[ 1 ].textContent );
                TEST.ASSERT.equal( _cells[ 2 ].textContent, "" + _life_class, "La colonne PV classe devrait valoir " + _life_class + ", obtenu : " + _cells[ 2 ].textContent );
                TEST.ASSERT.equal( _cells[ 3 ].textContent, ( _con_mod >= 0 ? "+" : "" ) + _con_mod, "La colonne Mod CON devrait valoir " + _con_mod + ", obtenu : " + _cells[ 3 ].textContent );
                TEST.ASSERT.equal( _cells[ 4 ].textContent, "+1", "La colonne Dons devrait porter le +1/niveau de Robustesse, obtenu : " + _cells[ 4 ].textContent );
                TEST.ASSERT.equal( _cells[ 5 ].textContent, "" + ( _life_class + _con_mod + 1 ), "Le total de la ligne devrait valoir classe + CON + don, obtenu : " + _cells[ 5 ].textContent );
            }
            // Sources : départ ascendance + 3 niveaux + la ligne des dons
            let _sources               = _overlay.querySelectorAll( ".popup-health-source" );
            TEST.ASSERT.equal( _sources.length, 5, "La popup devrait porter 5 sources (départ + 3 niveaux + dons), obtenu : " + _sources.length );
            let _dons_line             = _sources[ 4 ] ? _sources[ 4 ].textContent : "";
            TEST.ASSERT.ok( _dons_line.indexOf( "Robustesse" ) !== -1, "La dernière source devrait citer Robustesse, obtenu : [" + _dons_line + "]" );
            TEST.ASSERT.ok( _dons_line.indexOf( "1 × 3" ) !== -1, "La source des dons devrait porter « 1 × 3 niveaux », obtenu : [" + _dons_line + "]" );
            CONTROLLER.Main.doActionAfter( "event__popup__close", { "param__popup__uuid": "character__health" } );
            // Vidage du choix : le don ne compte plus, le total revient
            CONTROLLER.Character.doActionAfter( "event__level_up__select_choice", { "param__level_up_skill__uuid": _feat_line.getUUID(), "param__choice_value": "" } );
            return TEST.wait();
        } ).then( function () {
            TEST.ASSERT.equal( _feat_line.isActive(), false, "La ligne de don devrait repasser en attente après vidage" );
            TEST.ASSERT.equal( _character.getFeatHpPerLevel().per_level, 0, "Le bonus PV/niveau devrait retomber à 0 après vidage, obtenu : " + _character.getFeatHpPerLevel().per_level );
            TEST.ASSERT.equal( _character.getHealth().getMaxHP(), _max_before, "Après vidage du don, le max PV devrait revenir à " + _max_before + ", obtenu : " + _character.getHealth().getMaxHP() );
        } );
    } );
} );
