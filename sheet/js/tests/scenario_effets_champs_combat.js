"use strict";
/**
 * [EFFETS] champs Combat (RESET, Elfe, Magicien 1) : les six champs d'effet
 * ajoutés pour le Combat — touché, touché des sorts, DD des sorts, dégâts,
 * actions, PV temporaires — alimentent le jet d'attaque, les lignes
 * d'incantation, le compteur d'actions par tour et la bande PV, avec le
 * marqueur doré citant la source.
 *  1. Les constantes portent les 6 nouveaux champs ; un effet « Hâte » à 6
 *     mods est créé par le plat puis activé : le domaine reflète les bonus
 *     actifs et les calculs (jet, incantation) les intègrent.
 *  2. Onglet Combat, mode Combats : jet = base +2 avec marqueur (+2), dégâts
 *     avec (+1), compteur « Actions par tour : » = 4 avec (+1), lignes
 *     d'incantation base +1 / +2 avec marqueurs, PV temporaires = base +3
 *     avec (+3), cellule visible.
 *  3. Désactivation de Hâte : tout retombe aux bases, plus aucun marqueur,
 *     la cellule PV temporaires se masque.
 */

var TEST_champsCombatBases = null;

TEST.RUNNER.register( "[EFFETS] champs Combat = bonus actifs sur jet, incantation, actions, PV temp", function () {
    TEST.RESET.sheet();
    TEST_openRacePopup();
    return TEST.clickTab( "body > .popup", "Elfe" ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__form__element_changed" );
        return TEST_effetsAjouterClasse( "Magicien" );
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge" );
        if ( !_character ) {
            return;
        }
        TEST.ASSERT.equal( EFFECT.FIELDS.length, 13, "EFFECT.FIELDS devrait porter 13 champs (7 existants + 6 combat), obtenu : " + EFFECT.FIELDS.length );
        TEST.ASSERT.equal( EFFECT.getFieldByKey( "touche_sort" ).label, "Touché des sorts", "Le champ touche_sort devrait être libellé « Touché des sorts »" );
        TEST.ASSERT.equal( EFFECT.getFieldByKey( "pv_temp" ).label, "PV temporaires", "Le champ pv_temp devrait être libellé « PV temporaires »" );
        let _combat = _character.getCombat();
        let _lines  = _combat.getAttackLines( _character );
        let _spells = _combat.getSpellcastingLines( _character );
        TEST.ASSERT.ok( _lines.length > 0, "Pre-condition : au moins une ligne d'attaque (mains nues)" );
        TEST.ASSERT.equal( _spells.length, 2, "Pre-condition : le Magicien 1 porte 2 lignes d'incantation, obtenu : " + _spells.length );
        let _spell_attack_line = null;
        let _spell_dc_line     = null;
        for ( let i = 0, _size_i = _spells.length; i < _size_i; i++ ) {
            if ( _spells[ i ].slot === "spell_attack" ) {
                _spell_attack_line = _spells[ i ];
            }
            if ( _spells[ i ].slot === "spell_dc" ) {
                _spell_dc_line = _spells[ i ];
            }
        }
        TEST_champsCombatBases = {
            "roll"         : _combat.getAttackRoll( _character, _lines[ 0 ] ),
            "spell_attack" : _spell_attack_line.value,
            "spell_dc"     : _spell_dc_line.value,
            "temp_hp"      : _character.getHealth().getTempHP()
        };
        // Même plat que le formulaire d'Ajustements : l'effet est créé INACTIF
        CONTROLLER.Character.doActionAfter( "event__effect__add", {
            "param__effect__name": "Hâte",
            "param__effect__mods": [
                { "field": "touche",      "value": 2, "note": null },
                { "field": "touche_sort", "value": 1, "note": null },
                { "field": "dd_sorts",    "value": 2, "note": null },
                { "field": "degats",      "value": 1, "note": null },
                { "field": "actions",     "value": 1, "note": null },
                { "field": "pv_temp",     "value": 3, "note": null }
            ]
        } );
        return TEST.wait().then( function () {
            let _hate = _character.getEffects().getContentByUUID( "effect__Hâte" );
            TEST.ASSERT.notNull( _hate, "L'effet Hâte devrait être créé par le plat" );
            TEST.ASSERT.equal( _hate.getMods().length, 6, "Hâte devrait porter 6 mods, obtenu : " + _hate.getMods().length );
            TEST.ASSERT.notOk( _hate.isActive(), "Créé par le plat, Hâte devrait être INACTIF" );
            // Activation par le plat (même événement que le toggle rendu)
            CONTROLLER.Character.doActionAfter( "event__effect__toggle", { "param__effect__uuid": "effect__Hâte" } );
            return TEST.wait();
        } );
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        if ( !_character || !_character.getEffects().getContentByUUID( "effect__Hâte" ) ) {
            return;
        }
        let _effects = _character.getEffects();
        TEST.ASSERT.ok( _effects.getContentByUUID( "effect__Hâte" ).isActive(), "Hâte devrait être actif après le toggle" );
        TEST.ASSERT.equal( _effects.getActiveBonusByField( "touche" ).value, 2, "Bonus actif « touché » = 2, obtenu : " + _effects.getActiveBonusByField( "touche" ).value );
        TEST.ASSERT.equal( _effects.getActiveBonusByField( "touche_sort" ).value, 1, "Bonus actif « touché des sorts » = 1, obtenu : " + _effects.getActiveBonusByField( "touche_sort" ).value );
        TEST.ASSERT.equal( _effects.getActiveBonusByField( "dd_sorts" ).value, 2, "Bonus actif « DD des sorts » = 2, obtenu : " + _effects.getActiveBonusByField( "dd_sorts" ).value );
        TEST.ASSERT.equal( _effects.getActiveBonusByField( "degats" ).value, 1, "Bonus actif « dégâts » = 1, obtenu : " + _effects.getActiveBonusByField( "degats" ).value );
        TEST.ASSERT.equal( _effects.getActiveBonusByField( "actions" ).value, 1, "Bonus actif « actions » = 1, obtenu : " + _effects.getActiveBonusByField( "actions" ).value );
        TEST.ASSERT.equal( _effects.getActiveBonusByField( "pv_temp" ).value, 3, "Bonus actif « PV temporaires » = 3, obtenu : " + _effects.getActiveBonusByField( "pv_temp" ).value );
        // Les calculs du domaine intègrent les bonus
        let _combat  = _character.getCombat();
        let _lines   = _combat.getAttackLines( _character );
        let _new_roll = _combat.getAttackRoll( _character, _lines[ 0 ] );
        TEST.ASSERT.equal( _new_roll, TEST_champsCombatBases.roll + 2, "Le jet d'attaque devrait intégrer le bonus touché +2, attendu : " + ( TEST_champsCombatBases.roll + 2 ) + ", obtenu : " + _new_roll );
        let _spells = _combat.getSpellcastingLines( _character );
        for ( let i = 0, _size_i = _spells.length; i < _size_i; i++ ) {
            if ( _spells[ i ].slot === "spell_attack" ) {
                TEST.ASSERT.equal( _spells[ i ].value, TEST_champsCombatBases.spell_attack + 1, "L'attaque de sort devrait intégrer +1, attendu : " + ( TEST_champsCombatBases.spell_attack + 1 ) + ", obtenu : " + _spells[ i ].value );
            }
            if ( _spells[ i ].slot === "spell_dc" ) {
                TEST.ASSERT.equal( _spells[ i ].value, TEST_champsCombatBases.spell_dc + 2, "Le DD des sorts devrait intégrer +2, attendu : " + ( TEST_champsCombatBases.spell_dc + 2 ) + ", obtenu : " + _spells[ i ].value );
            }
        }
        // DOM : onglet Combat, puis mode Combats
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.CombatWindow.NAME ).then( function () {
            return TEST.wait();
        } ).then( function () {
            let _pane = document.querySelector( ".property-tab-pane[data-name='" + CHARACTER.CombatWindow.NAME + "']" );
            TEST.ASSERT.notNull( _pane, "Pre-condition : panneau Combat rendu" );
            if ( !_pane ) {
                return;
            }
            let _mode_tab = _pane.querySelector( ".combat-mode-tab[data-mode='combat']" );
            TEST.ASSERT.notNull( _mode_tab, "Pre-condition : puce Combats rendue" );
            if ( _mode_tab ) {
                _mode_tab.click();
            }
            return TEST.wait().then( function () {
                // Jet d'attaque (1re ligne = mains nues) : valeur + marqueur
                let _rows      = _pane.querySelectorAll( ".combat-attacks-list .combat-attack-row" );
                TEST.ASSERT.ok( _rows.length > 0, "Pre-condition : lignes d'attaque rendues" );
                let _roll_cell = _rows[ 0 ].querySelector( ".combat-attack-col-roll" );
                let _roll_text = _roll_cell.querySelector( ".combat-zone-value-text" ).textContent;
                TEST.ASSERT.equal( _roll_text, COMBAT.formatRoll( TEST_champsCombatBases.roll + 2 ), "Le jet devrait afficher base +2, attendu : " + COMBAT.formatRoll( TEST_champsCombatBases.roll + 2 ) + ", obtenu : " + _roll_text );
                let _roll_marker = _roll_cell.querySelector( ".effect-marker" );
                TEST.ASSERT.notNull( _roll_marker, "Un marqueur d'effet devrait accompagner le jet" );
                if ( _roll_marker ) {
                    TEST.ASSERT.equal( _roll_marker.textContent, "(+2)", "Le marqueur du jet devrait lire (+2), obtenu : " + _roll_marker.textContent );
                    TEST.ASSERT.ok( ( _roll_marker.getAttribute( "title" ) || "" ).indexOf( "Hâte" ) !== -1, "Le title du marqueur devrait citer « Hâte », obtenu : " + _roll_marker.getAttribute( "title" ) );
                }
                // Dégâts : valeur de l'arme inchangée + marqueur (+1)
                let _damage_cell = _rows[ 0 ].querySelector( ".combat-attack-col-damage" );
                TEST.ASSERT.equal( _damage_cell.querySelector( ".combat-zone-value-text" ).textContent, COMBAT.UNARMED_DAMAGE, "Les dégâts devraient rester ceux de l'arme (« " + COMBAT.UNARMED_DAMAGE + " »), obtenu : " + _damage_cell.querySelector( ".combat-zone-value-text" ).textContent );
                let _damage_marker = _damage_cell.querySelector( ".effect-marker" );
                TEST.ASSERT.notNull( _damage_marker, "Un marqueur d'effet devrait accompagner les dégâts" );
                if ( _damage_marker ) {
                    TEST.ASSERT.equal( _damage_marker.textContent, "(+1)", "Le marqueur des dégâts devrait lire (+1), obtenu : " + _damage_marker.textContent );
                }
                // Compteur d'actions par tour en tête de la colonne (mode Combats)
                let _count_label = _pane.querySelector( ".combat-actions-count-label" );
                TEST.ASSERT.notNull( _count_label, "Le compteur d'actions devrait être rendu en mode Combats" );
                if ( _count_label ) {
                    TEST.ASSERT.equal( _count_label.textContent, COMBAT.ACTIONS_PER_TURN_LABEL, "Le libellé du compteur devrait être « " + COMBAT.ACTIONS_PER_TURN_LABEL + " », obtenu : " + _count_label.textContent );
                }
                let _count_value = _pane.querySelector( ".combat-actions-count-value" );
                TEST.ASSERT.notNull( _count_value, "La valeur du compteur devrait être rendue" );
                if ( _count_value ) {
                    let _count_text = _count_value.querySelector( ".combat-zone-value-text" ).textContent;
                    TEST.ASSERT.equal( _count_text, "4", "Le compteur devrait lire 4 (3 de base + 1), obtenu : " + _count_text );
                    let _count_marker = _count_value.querySelector( ".effect-marker" );
                    TEST.ASSERT.notNull( _count_marker, "Un marqueur devrait accompagner le compteur" );
                    if ( _count_marker ) {
                        TEST.ASSERT.equal( _count_marker.textContent, "(+1)", "Le marqueur du compteur devrait lire (+1), obtenu : " + _count_marker.textContent );
                    }
                }
                // Lignes d'incantation : attaque +1, DD +2, avec marqueurs
                let _spell_rows = _pane.querySelectorAll( ".combat-spellcasting-line" );
                TEST.ASSERT.equal( _spell_rows.length, 2, "Deux lignes d'incantation devraient être rendues, obtenu : " + _spell_rows.length );
                for ( let i = 0, _size_i = _spell_rows.length; i < _size_i; i++ ) {
                    let _label = _spell_rows[ i ].querySelector( ".combat-spellcasting-label" ).textContent;
                    let _value = _spell_rows[ i ].querySelector( ".combat-spellcasting-value" );
                    if ( _label === "Attaque de sort" ) {
                        TEST.ASSERT.equal( _value.querySelector( ".combat-zone-value-text" ).textContent, COMBAT.formatRoll( TEST_champsCombatBases.spell_attack + 1 ), "L'attaque de sort devrait afficher base +1, obtenu : " + _value.querySelector( ".combat-zone-value-text" ).textContent );
                        TEST.ASSERT.equal( _value.querySelector( ".effect-marker" ).textContent, "(+1)", "Marqueur (+1) attendu sur l'attaque de sort" );
                    }
                    if ( _label === "DD des sorts" ) {
                        TEST.ASSERT.equal( _value.querySelector( ".combat-zone-value-text" ).textContent, "" + ( TEST_champsCombatBases.spell_dc + 2 ), "Le DD devrait afficher base +2, obtenu : " + _value.querySelector( ".combat-zone-value-text" ).textContent );
                        TEST.ASSERT.equal( _value.querySelector( ".effect-marker" ).textContent, "(+2)", "Marqueur (+2) attendu sur le DD" );
                    }
                }
                // Bande PV : PV temporaires = base + 3, cellule visible, marqueur (+3)
                let _temp_value = _pane.querySelector( ".combat-health-temp-value" );
                TEST.ASSERT.notNull( _temp_value, "La valeur PV temporaires devrait être rendue" );
                if ( _temp_value ) {
                    let _temp_text = _temp_value.querySelector( ".combat-zone-value-text" ).textContent;
                    TEST.ASSERT.equal( _temp_text, "" + ( TEST_champsCombatBases.temp_hp + 3 ), "Les PV temporaires devraient afficher base +3, obtenu : " + _temp_text );
                    let _temp_marker = _temp_value.querySelector( ".effect-marker" );
                    TEST.ASSERT.notNull( _temp_marker, "Un marqueur devrait accompagner les PV temporaires" );
                    if ( _temp_marker ) {
                        TEST.ASSERT.equal( _temp_marker.textContent, "(+3)", "Le marqueur des PV temporaires devrait lire (+3), obtenu : " + _temp_marker.textContent );
                    }
                }
                let _temp_cell = _pane.querySelector( ".combat-health-temp" );
                TEST.ASSERT.notOk( _temp_cell.classList.contains( "combat-health-temp--hidden" ), "La cellule PV temporaires devrait être visible avec un total > 0" );
            } );
        } );
    } );
} );

TEST.RUNNER.register( "[EFFETS] champs Combat = retour aux bases à la désactivation", function () {
    let _character = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge" );
    if ( !_character ) {
        return;
    }
    let _hate = _character.getEffects().getContentByUUID( "effect__Hâte" );
    TEST.ASSERT.notNull( _hate, "Pre-condition : Hâte existe (scénario précédent)" );
    TEST.ASSERT.ok( _hate && _hate.isActive(), "Pre-condition : Hâte est actif" );
    if ( !TEST_champsCombatBases ) {
        return;
    }
    CONTROLLER.Character.doActionAfter( "event__effect__toggle", { "param__effect__uuid": "effect__Hâte" } );
    return TEST.wait().then( function () {
        let _effects = _character.getEffects();
        TEST.ASSERT.notOk( _hate.isActive(), "Hâte devrait être inactif après le second toggle" );
        TEST.ASSERT.equal( _effects.getActiveBonusByField( "touche" ).value, 0, "Plus aucun bonus « touché » actif, obtenu : " + _effects.getActiveBonusByField( "touche" ).value );
        TEST.ASSERT.equal( _effects.getActiveBonusByField( "pv_temp" ).value, 0, "Plus aucun bonus « PV temporaires » actif" );
        let _combat   = _character.getCombat();
        let _new_roll = _combat.getAttackRoll( _character, _combat.getAttackLines( _character )[ 0 ] );
        TEST.ASSERT.equal( _new_roll, TEST_champsCombatBases.roll, "Le jet d'attaque devrait retomber à sa base, attendu : " + TEST_champsCombatBases.roll + ", obtenu : " + _new_roll );
        let _pane = document.querySelector( ".property-tab-pane[data-name='" + CHARACTER.CombatWindow.NAME + "']" );
        if ( !_pane ) {
            return;
        }
        let _rows      = _pane.querySelectorAll( ".combat-attacks-list .combat-attack-row" );
        let _roll_cell = _rows[ 0 ].querySelector( ".combat-attack-col-roll" );
        TEST.ASSERT.equal( _roll_cell.querySelector( ".combat-zone-value-text" ).textContent, COMBAT.formatRoll( TEST_champsCombatBases.roll ), "Le jet devrait réafficher sa base, obtenu : " + _roll_cell.querySelector( ".combat-zone-value-text" ).textContent );
        TEST.ASSERT.isNull( _roll_cell.querySelector( ".effect-marker" ), "Plus de marqueur sur le jet" );
        TEST.ASSERT.isNull( _rows[ 0 ].querySelector( ".combat-attack-col-damage .effect-marker" ), "Plus de marqueur sur les dégâts" );
        let _count_value = _pane.querySelector( ".combat-actions-count-value" );
        TEST.ASSERT.notNull( _count_value, "Le compteur devrait toujours être rendu (mode Combats actif)" );
        if ( _count_value ) {
            TEST.ASSERT.equal( _count_value.querySelector( ".combat-zone-value-text" ).textContent, "" + COMBAT.BASE_ACTIONS_PER_TURN, "Le compteur devrait retomber à 3, obtenu : " + _count_value.querySelector( ".combat-zone-value-text" ).textContent );
            TEST.ASSERT.isNull( _count_value.querySelector( ".effect-marker" ), "Plus de marqueur sur le compteur" );
        }
        let _spell_rows = _pane.querySelectorAll( ".combat-spellcasting-line" );
        for ( let i = 0, _size_i = _spell_rows.length; i < _size_i; i++ ) {
            let _value = _spell_rows[ i ].querySelector( ".combat-spellcasting-value" );
            TEST.ASSERT.isNull( _value.querySelector( ".effect-marker" ), "Plus de marqueur sur la ligne d'incantation « " + _spell_rows[ i ].querySelector( ".combat-spellcasting-label" ).textContent + " »" );
        }
        let _temp_value = _pane.querySelector( ".combat-health-temp-value" );
        TEST.ASSERT.equal( _temp_value.querySelector( ".combat-zone-value-text" ).textContent, "" + TEST_champsCombatBases.temp_hp, "Les PV temporaires devraient retomber à leur base, obtenu : " + _temp_value.querySelector( ".combat-zone-value-text" ).textContent );
        TEST.ASSERT.isNull( _temp_value.querySelector( ".effect-marker" ), "Plus de marqueur sur les PV temporaires" );
        let _temp_cell = _pane.querySelector( ".combat-health-temp" );
        TEST.ASSERT.ok( _temp_cell.classList.contains( "combat-health-temp--hidden" ), "La cellule PV temporaires devrait se masquer avec un total à 0" );
    } );
} );
