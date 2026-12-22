"use strict";
/**
 * [EFFETS] dégâts en dés (RESET, Elfe, Magicien 1) : le champ « Dégâts » d'un
 * effet se module comme dans le formulaire loot de l'admin — un select de
 * mode dans la cellule Valeur (« Bonus fixe » / « Dé(s) supplémentaire(s) »,
 * ce dernier avec Nb dés + faces) — et produit un mod { dice: "2d8" } qui
 * s'affiche en chip « +2d8 » et en marqueur doré « (+2d8) » sur la colonne
 * Dégâts du Combat.
 *  1. Formulaire : passer le champ à « Dégâts » fait apparaître le select de
 *     mode (absent pour « CA ») ; le mode « dés » pose data-value-mode="dice"
 *     et le groupe de dés devient visible au style calculé ; un nb de dés
 *     vide bloque avec une erreur ; Valider crée le mod { dice: "2d8" }.
 *  2. Toggle actif + onglet Combat (mode Combats) : colonne Dégâts =
 *     « 1d4 contondant » + marqueur « (+2d8) » dont le title cite la source.
 *  3. Popup ⚙ : la ligne est préremplie (mode dés, 2, d8) ; faces → d6 puis
 *     Valider → mod dice « 2d6 », marqueur « (+2d6) ».
 *  4. Un second effet en bonus fixe +2 s'ajoute : marqueur « (+2 +2d6) » ;
 *     désactivation des deux effets : plus aucun marqueur.
 */

TEST.RUNNER.register( "[EFFETS] dégâts en dés = mode dé du formulaire + mod dice + marqueur Combat", function () {
    TEST.RESET.sheet();
    TEST_openRacePopup();
    return TEST.clickTab( "body > .popup", "Elfe" ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__form__element_changed" );
        return TEST_effetsAjouterClasse( "Magicien" );
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.AdjustmentsWindow.NAME );
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge" );
        if ( !_character ) {
            return;
        }
        let _pane    = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
        let _section = _pane.querySelector( ".adjustments-section--effects" );
        TEST.ASSERT.notNull( _section, "Pre-condition : section Effets rendue" );
        if ( !_section ) {
            return;
        }
        let _row       = _section.querySelector( ".effect-mod-row" );
        let _field_sel = _row.querySelector( ".effect-mod-field" );
        let _cell      = _row.querySelector( ".effect-mod-value-cell" );
        TEST.ASSERT.notNull( _cell, "La cellule Valeur devrait exister dans la ligne" );
        if ( !_cell ) {
            return;
        }
        // Champ sans mode (CA, premier de la liste) : pas de select de mode
        TEST.ASSERT.isNull( _cell.querySelector( ".effect-mod-value-mode" ), "CA n'a pas de modes : pas de select de mode dans la cellule" );
        TEST.ASSERT.equal( _cell.getAttribute( "data-value-mode" ), "flat", "data-value-mode = flat par défaut" );
        // Geste réel : passer le champ à « Dégâts » -> le select de mode apparaît
        _field_sel.value = "degats";
        _field_sel.dispatchEvent( new Event( "change" ) );
        let _mode_sel = _cell.querySelector( ".effect-mod-value-mode" );
        TEST.ASSERT.notNull( _mode_sel, "Dégâts a des modes : le select de mode devrait apparaître après le change" );
        if ( !_mode_sel ) {
            return;
        }
        TEST.ASSERT.equal( _mode_sel.value, "flat", "Le mode par défaut devrait être « fixe », obtenu : " + _mode_sel.value );
        let _dice_group  = _cell.querySelector( ".effect-mod-dice" );
        let _value_input = _cell.querySelector( ".effect-mod-value" );
        TEST.ASSERT.equal( getComputedStyle( _dice_group ).display, "none", "Le groupe de dés devrait être caché en mode fixe (style calculé), obtenu : " + getComputedStyle( _dice_group ).display );
        TEST.ASSERT.notEqual( getComputedStyle( _value_input ).display, "none", "L'input de valeur devrait être visible en mode fixe" );
        // Geste réel : mode « Dé(s) supplémentaire(s) »
        _mode_sel.value = "dice";
        _mode_sel.dispatchEvent( new Event( "change" ) );
        TEST.ASSERT.equal( _cell.getAttribute( "data-value-mode" ), "dice", "data-value-mode = dice après le change, obtenu : " + _cell.getAttribute( "data-value-mode" ) );
        TEST.ASSERT.notEqual( getComputedStyle( _dice_group ).display, "none", "Le groupe de dés devrait être visible en mode dés (style calculé), obtenu : " + getComputedStyle( _dice_group ).display );
        TEST.ASSERT.equal( getComputedStyle( _value_input ).display, "none", "L'input de valeur devrait être caché en mode dés (style calculé)" );
        TEST.ASSERT.equal( getComputedStyle( _cell.querySelector( ".effect-mod-dice-sep" ) ).color, "rgb(200, 184, 154)", "Le séparateur « d » devrait être en texte estompé (--c-text-muted #C8B89A), obtenu : " + getComputedStyle( _cell.querySelector( ".effect-mod-dice-sep" ) ).color );
        // Le champ repasse à « CA » : le select de mode disparaît
        _field_sel.value = "ca";
        _field_sel.dispatchEvent( new Event( "change" ) );
        TEST.ASSERT.isNull( _cell.querySelector( ".effect-mod-value-mode" ), "CA n'a pas de modes : le select de mode devrait disparaître" );
        // Retour à « Dégâts » + mode « dés » à nouveau
        _field_sel.value = "degats";
        _field_sel.dispatchEvent( new Event( "change" ) );
        _mode_sel = _cell.querySelector( ".effect-mod-value-mode" );
        TEST.ASSERT.notNull( _mode_sel, "Le select de mode devrait réapparaître pour Dégâts" );
        if ( !_mode_sel ) {
            return;
        }
        _mode_sel.value = "dice";
        _mode_sel.dispatchEvent( new Event( "change" ) );
        TEST.ASSERT.equal( _cell.getAttribute( "data-value-mode" ), "dice", "data-value-mode = dice après le second change" );
        // Nb de dés vide -> erreur, rien n'est créé
        _section.querySelector( '[data-name="effect-name"]' ).value = "Frappe de feu";
        _cell.querySelector( ".effect-mod-dice-n" ).value = "";
        _section.querySelectorAll( ".effect-form-actions .adjustments-add-button" )[ 1 ].click();
        TEST.ASSERT.ok( _section.querySelector( ".effect-form-error" ).textContent.indexOf( "non nul" ) !== -1, "Un nb de dés vide devrait afficher l'erreur « non nul », obtenu : " + _section.querySelector( ".effect-form-error" ).textContent );
        TEST.ASSERT.equal( _character.getEffects().getSize(), 0, "Rien ne devrait être créé, obtenu : " + _character.getEffects().getSize() );
        // 2d8 -> Valider crée le mod en dés
        _cell.querySelector( ".effect-mod-dice-n" ).value = "2";
        _cell.querySelector( ".effect-mod-dice-faces" ).value = "8";
        _section.querySelectorAll( ".effect-form-actions .adjustments-add-button" )[ 1 ].click();
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        let _effect    = _character.getEffects().getContentByUUID( "effect__Frappe de feu" );
        TEST.ASSERT.notNull( _effect, "L'effet devrait être créé par le Valider" );
        if ( !_effect ) {
            return;
        }
        TEST.ASSERT.equal( _effect.getMods().length, 1, "Un seul mod, obtenu : " + _effect.getMods().length );
        TEST.ASSERT.equal( _effect.getMods()[ 0 ].field, "degats", "Le mod devrait porter le champ degats" );
        TEST.ASSERT.equal( _effect.getMods()[ 0 ].value, 0, "Pas de partie fixe en mode dés, obtenu : " + _effect.getMods()[ 0 ].value );
        TEST.ASSERT.equal( _effect.getMods()[ 0 ].dice, "2d8", "Le mod devrait porter dice = 2d8, obtenu : " + _effect.getMods()[ 0 ].dice );
        // Chip de la ligne d'effet
        let _pane = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
        let _chip = _pane.querySelector( ".effects-list .effect-entry[data-uuid='effect__Frappe de feu'] .effect-mod-value" );
        TEST.ASSERT.notNull( _chip, "Le chip du mod devrait être rendu" );
        if ( _chip ) {
            TEST.ASSERT.equal( _chip.textContent, "+2d8", "Le chip devrait lire « +2d8 », obtenu : " + _chip.textContent );
        }
        // Toggle actif (geste réel sur l'entrée d'Ajustements)
        let _toggle = _pane.querySelector( ".effects-list .effect-entry[data-uuid='effect__Frappe de feu'] .level-up-row-toggle" );
        TEST.ASSERT.notNull( _toggle, "Le toggle de l'entrée devrait être rendu" );
        if ( _toggle ) {
            _toggle.click();
        }
        return TEST.wait();
    } ).then( function () {
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.CombatWindow.NAME ).then( function () {
            return TEST.wait();
        } );
    } ).then( function () {
        let _pane     = document.querySelector( ".property-tab-pane[data-name='" + CHARACTER.CombatWindow.NAME + "']" );
        let _mode_tab = _pane.querySelector( ".combat-mode-tab[data-mode='combat']" );
        TEST.ASSERT.notNull( _mode_tab, "Pre-condition : puce Combats rendue" );
        if ( _mode_tab ) {
            _mode_tab.click();
        }
        return TEST.wait().then( function () {
            let _rows        = _pane.querySelectorAll( ".combat-attacks-list .combat-attack-row" );
            let _damage_cell = _rows[ 0 ].querySelector( ".combat-attack-col-damage" );
            TEST.ASSERT.equal( _damage_cell.querySelector( ".combat-zone-value-text" ).textContent, COMBAT.UNARMED_DAMAGE, "Les dégâts de l'arme devraient rester affichés, obtenu : " + _damage_cell.querySelector( ".combat-zone-value-text" ).textContent );
            let _marker = _damage_cell.querySelector( ".effect-marker" );
            TEST.ASSERT.notNull( _marker, "Un marqueur d'effet devrait accompagner les dégâts" );
            if ( _marker ) {
                TEST.ASSERT.equal( _marker.textContent, "(+2d8)", "Le marqueur devrait lire (+2d8), obtenu : " + _marker.textContent );
                TEST.ASSERT.ok( ( _marker.getAttribute( "title" ) || "" ).indexOf( "Frappe de feu : +2d8" ) !== -1, "Le title du marqueur devrait citer « Frappe de feu : +2d8 », obtenu : " + _marker.getAttribute( "title" ) );
            }
            let _bonus = CONTROLLER.Character.current_character.getEffects().getActiveBonusByField( "degats" );
            TEST.ASSERT.equal( _bonus.dice_text, "+2d8", "Le bonus actif agrégé devrait porter dice_text = +2d8, obtenu : " + _bonus.dice_text );
        } );
    } );
} );

TEST.RUNNER.register( "[EFFETS] dégâts en dés = édition popup + cumul fixe/dés + retour aux bases", function () {
    let _character = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge" );
    if ( !_character ) {
        return;
    }
    TEST.ASSERT.notNull( _character.getEffects().getContentByUUID( "effect__Frappe de feu" ), "Pre-condition : Frappe de feu existe (scénario précédent)" );
    if ( !_character.getEffects().getContentByUUID( "effect__Frappe de feu" ) ) {
        return;
    }
    // Popup d'édition par la roue crantée (geste réel)
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.AdjustmentsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _pane = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
        _pane.querySelector( ".effects-list .effect-entry[data-uuid='effect__Frappe de feu'] .effect-edit" ).click();
        return TEST.wait();
    } ).then( function () {
        let _popup = document.querySelector( "body > .popup .effect-edit-popup" );
        TEST.ASSERT.notNull( _popup, "La popup d'édition devrait s'ouvrir" );
        if ( !_popup ) {
            return;
        }
        let _row  = _popup.querySelector( ".effect-mod-row" );
        let _cell = _row.querySelector( ".effect-mod-value-cell" );
        TEST.ASSERT.equal( _row.querySelector( ".effect-mod-field" ).value, "degats", "Le champ devrait être prérempli = degats, obtenu : " + _row.querySelector( ".effect-mod-field" ).value );
        TEST.ASSERT.equal( _cell.querySelector( ".effect-mod-value-mode" ).value, "dice", "Le mode devrait être prérempli = dice, obtenu : " + _cell.querySelector( ".effect-mod-value-mode" ).value );
        TEST.ASSERT.equal( _cell.getAttribute( "data-value-mode" ), "dice", "data-value-mode devrait être prérempli = dice" );
        TEST.ASSERT.equal( _cell.querySelector( ".effect-mod-dice-n" ).value, "2", "Le nb de dés devrait être prérempli = 2, obtenu : " + _cell.querySelector( ".effect-mod-dice-n" ).value );
        TEST.ASSERT.equal( _cell.querySelector( ".effect-mod-dice-faces" ).value, "8", "Les faces devraient être préremplies = 8, obtenu : " + _cell.querySelector( ".effect-mod-dice-faces" ).value );
        // Faces -> d6 puis Valider (geste réel)
        _cell.querySelector( ".effect-mod-dice-faces" ).value = "6";
        _popup.querySelector( ".popup-up-valid" ).click();
        return TEST.wait();
    } ).then( function () {
        let _effect = _character.getEffects().getContentByUUID( "effect__Frappe de feu" );
        TEST.ASSERT.equal( _effect.getMods()[ 0 ].dice, "2d6", "Après Valider, dice devrait être 2d6, obtenu : " + _effect.getMods()[ 0 ].dice );
        TEST.ASSERT.isNull( document.querySelector( "body > .popup .effect-edit-popup" ), "La popup devrait se refermer au Valider" );
        // Un second effet en bonus fixe +2 sur les dégâts, activé par le plat
        CONTROLLER.Character.doActionAfter( "event__effect__add", {
            "param__effect__name": "Bonus plat",
            "param__effect__mods": [ { "field": "degats", "value": 2, "note": null } ]
        } );
        CONTROLLER.Character.doActionAfter( "event__effect__toggle", { "param__effect__uuid": "effect__Bonus plat" } );
        return TEST.wait();
    } ).then( function () {
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.CombatWindow.NAME ).then( function () {
            return TEST.wait();
        } );
    } ).then( function () {
        let _pane        = document.querySelector( ".property-tab-pane[data-name='" + CHARACTER.CombatWindow.NAME + "']" );
        let _damage_cell = _pane.querySelector( ".combat-attacks-list .combat-attack-row .combat-attack-col-damage" );
        // L'édition a fait passer le dé en 2d6
        let _marker = _damage_cell.querySelector( ".effect-marker" );
        TEST.ASSERT.notNull( _marker, "Le marqueur devrait être présent (deux effets actifs)" );
        if ( _marker ) {
            TEST.ASSERT.equal( _marker.textContent, "(+2 +2d6)", "Le marqueur cumulé devrait lire (+2 +2d6), obtenu : " + _marker.textContent );
            let _title = _marker.getAttribute( "title" ) || "";
            TEST.ASSERT.ok( _title.indexOf( "Bonus plat : +2" ) !== -1, "Le title devrait citer « Bonus plat : +2 », obtenu : " + _title );
            TEST.ASSERT.ok( _title.indexOf( "Frappe de feu : +2d6" ) !== -1, "Le title devrait citer « Frappe de feu : +2d6 », obtenu : " + _title );
        }
        // Désactivation des deux effets : plus de marqueur
        CONTROLLER.Character.doActionAfter( "event__effect__toggle", { "param__effect__uuid": "effect__Frappe de feu" } );
        CONTROLLER.Character.doActionAfter( "event__effect__toggle", { "param__effect__uuid": "effect__Bonus plat" } );
        return TEST.wait().then( function () {
            // La zone attaques est reconstruite au refresh : re-questionner le DOM
            let _fresh_cell = _pane.querySelector( ".combat-attacks-list .combat-attack-row .combat-attack-col-damage" );
            TEST.ASSERT.equal( _fresh_cell.querySelector( ".combat-zone-value-text" ).textContent, COMBAT.UNARMED_DAMAGE, "Les dégâts de base devraient être réaffichés" );
            TEST.ASSERT.isNull( _fresh_cell.querySelector( ".effect-marker" ), "Plus de marqueur après désactivation des deux effets" );
        } );
    } );
} );

TEST.RUNNER.register( "[EFFETS] dégâts en dés = bonus négatif -1d6 (formulaire, chip, marqueur cumulé)", function () {
    let _character = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge" );
    if ( !_character ) {
        return;
    }
    TEST.ASSERT.notNull( _character.getEffects().getContentByUUID( "effect__Frappe de feu" ), "Pre-condition : Frappe de feu existe (scénario précédent, inactif)" );
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.AdjustmentsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _pane      = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
        let _section   = _pane.querySelector( ".adjustments-section--effects" );
        let _row       = _section.querySelector( ".effect-mod-row" );
        let _field_sel = _row.querySelector( ".effect-mod-field" );
        let _cell      = _row.querySelector( ".effect-mod-value-cell" );
        _section.querySelector( '[data-name="effect-name"]' ).value = "Malus de feu";
        _field_sel.value = "degats";
        _field_sel.dispatchEvent( new Event( "change" ) );
        let _mode_sel = _cell.querySelector( ".effect-mod-value-mode" );
        TEST.ASSERT.notNull( _mode_sel, "Pre-condition : select de mode présent pour Dégâts" );
        if ( !_mode_sel ) {
            return;
        }
        _mode_sel.value = "dice";
        _mode_sel.dispatchEvent( new Event( "change" ) );
        // 0 dé -> erreur « non nul », rien n'est créé
        _cell.querySelector( ".effect-mod-dice-n" ).value = "0";
        _section.querySelectorAll( ".effect-form-actions .adjustments-add-button" )[ 1 ].click();
        TEST.ASSERT.ok( _section.querySelector( ".effect-form-error" ).textContent.indexOf( "non nul" ) !== -1, "0 dé devrait afficher l'erreur « non nul », obtenu : " + _section.querySelector( ".effect-form-error" ).textContent );
        TEST.ASSERT.isNull( _character.getEffects().getContentByUUID( "effect__Malus de feu" ), "Rien ne devrait être créé avec 0 dé" );
        // -1d6 -> Valider crée le mod signé
        _cell.querySelector( ".effect-mod-dice-n" ).value = "-1";
        _cell.querySelector( ".effect-mod-dice-faces" ).value = "6";
        _section.querySelectorAll( ".effect-form-actions .adjustments-add-button" )[ 1 ].click();
        return TEST.wait();
    } ).then( function () {
        let _effect = _character.getEffects().getContentByUUID( "effect__Malus de feu" );
        TEST.ASSERT.notNull( _effect, "Le malus devrait être créé par le Valider" );
        if ( !_effect ) {
            return;
        }
        TEST.ASSERT.equal( _effect.getMods()[ 0 ].dice, "-1d6", "Le mod devrait porter dice = -1d6, obtenu : " + _effect.getMods()[ 0 ].dice );
        TEST.ASSERT.equal( _effect.getMods()[ 0 ].value, 0, "Pas de partie fixe en mode dés" );
        let _pane = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
        let _chip = _pane.querySelector( ".effects-list .effect-entry[data-uuid='effect__Malus de feu'] .effect-mod-value" );
        TEST.ASSERT.notNull( _chip, "Le chip du mod devrait être rendu" );
        if ( _chip ) {
            TEST.ASSERT.equal( _chip.textContent, "-1d6", "Le chip devrait lire « -1d6 », obtenu : " + _chip.textContent );
        }
        // Activer le malus + réactiver Frappe de feu (2d6) pour le cumul signé
        CONTROLLER.Character.doActionAfter( "event__effect__toggle", { "param__effect__uuid": "effect__Malus de feu" } );
        CONTROLLER.Character.doActionAfter( "event__effect__toggle", { "param__effect__uuid": "effect__Frappe de feu" } );
        return TEST.wait();
    } ).then( function () {
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.CombatWindow.NAME ).then( function () {
            return TEST.wait();
        } );
    } ).then( function () {
        let _bonus = _character.getEffects().getActiveBonusByField( "degats" );
        TEST.ASSERT.equal( _bonus.dice_text, "+2d6 -1d6", "dice_text cumulé signé = « +2d6 -1d6 », obtenu : " + _bonus.dice_text );
        let _pane        = document.querySelector( ".property-tab-pane[data-name='" + CHARACTER.CombatWindow.NAME + "']" );
        let _damage_cell = _pane.querySelector( ".combat-attacks-list .combat-attack-row .combat-attack-col-damage" );
        let _marker      = _damage_cell.querySelector( ".effect-marker" );
        TEST.ASSERT.notNull( _marker, "Un marqueur devrait accompagner les dégâts" );
        if ( _marker ) {
            TEST.ASSERT.equal( _marker.textContent, "(+2d6 -1d6)", "Le marqueur cumulé devrait lire (+2d6 -1d6), obtenu : " + _marker.textContent );
            let _title = _marker.getAttribute( "title" ) || "";
            TEST.ASSERT.ok( _title.indexOf( "Malus de feu : -1d6" ) !== -1, "Le title devrait citer « Malus de feu : -1d6 », obtenu : " + _title );
            TEST.ASSERT.ok( _title.indexOf( "Frappe de feu : +2d6" ) !== -1, "Le title devrait citer « Frappe de feu : +2d6 », obtenu : " + _title );
        }
        // Désactiver le malus seul : il ne reste que (+2d6)
        CONTROLLER.Character.doActionAfter( "event__effect__toggle", { "param__effect__uuid": "effect__Malus de feu" } );
        return TEST.wait().then( function () {
            let _fresh   = _pane.querySelector( ".combat-attacks-list .combat-attack-row .combat-attack-col-damage" );
            let _marker2 = _fresh.querySelector( ".effect-marker" );
            TEST.ASSERT.notNull( _marker2, "Le marqueur devrait rester (+2d6)" );
            if ( _marker2 ) {
                TEST.ASSERT.equal( _marker2.textContent, "(+2d6)", "Il ne devrait rester que (+2d6), obtenu : " + _marker2.textContent );
            }
            // Tout désactiver : plus de marqueur
            CONTROLLER.Character.doActionAfter( "event__effect__toggle", { "param__effect__uuid": "effect__Frappe de feu" } );
            return TEST.wait().then( function () {
                let _fresh2 = _pane.querySelector( ".combat-attacks-list .combat-attack-row .combat-attack-col-damage" );
                TEST.ASSERT.isNull( _fresh2.querySelector( ".effect-marker" ), "Plus de marqueur quand tout est désactivé" );
            } );
        } );
    } );
} );
