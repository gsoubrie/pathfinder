"use strict";
/**
 * [EFFETS] parcours indépendant (RESET, Elfe, puis Magicien niveau 1) : les
 * effets activables se créent dans l'onglet Ajustements (formulaire nom +
 * colonnes Champ/Valeur/Précision) et se retrouvent dans l'onglet Combat,
 * où les valeurs qu'ils modifient portent un marqueur doré citant la source.
 *  1. La section « Effets activables » rend son formulaire (nom, grille
 *     Champ/Valeur/Précision, une ligne de champ, les deux boutons) et une
 *     liste vide ; la zone Combat affiche la note vide.
 *  2. Le Valider crée l'effet par le plat, INACTIF (décision utilisateur :
 *     l'activation se fait par le toggle, dans Ajustements ou Combat) :
 *     domaine peuplé, entrée rendue (toggle RUNNING, roue crantée ⚙, champs
 *     numérotés en colonne avec leur précision, valeur décimale −1,5
 *     acceptée), formulaire remis à zéro ; le toggle d'Ajustements active
 *     l'effet (SELECTED doré, bonus actif).
 *  3. Combat : section effets rendue, CA et Vitesse modifiées avec marqueur
 *     doré (+4)/(−1,5) dont l'infobulle cite « Posture de la montagne : +4 ».
 *  4. Le toggle (geste réel) fait tomber CA/vitesse à leur base sans
 *     marqueur, puis les restaure ; la phase de l'entrée d'Ajustements suit
 *     en place (data-current-phase).
 *  5. Validation : nom vide, valeur invalide, aucun champ → message
 *     d'erreur, rien n'est créé.
 *  6. La roue crantée ⚙ ouvre la popup d'édition : nom en lecture seule,
 *     champs pré-remplis et éditables (CA +4 → +5), Valider pose
 *     event__effect__edit (domaine, Ajustements et Combat suivent),
 *     Quitter ne change rien, Retirer supprime l'effet.
 *  7. Classe posée (Magicien 1) : un effet PV max +6 / Vigueur +2, activé par
 *     son toggle, change le max PV (bande + marqueur) et la sauvegarde
 *     (valeur + marqueur) ; save → load restaure les effets, leurs mods et
 *     leur état actif.
 *  8. Retrait par le × réel + dédup par nom (le second ajout est un no-op).
 */

function TEST_effetsAjouterClasse( class_name ) {
    MANAGER.EventManagerV2.doActionAfter(
        { target: document.querySelector( ".grid-area.area-class input.value" ), button: 0, stopPropagation: function () {} },
        "event__property_popup__open",
        { "property_name": "class" }
    );
    return TEST.clickTab( "body > .popup", class_name ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__form__element_changed" );
    } );
}

TEST.RUNNER.register( "[EFFETS] section Ajustements = formulaire + liste vide", function () {
    TEST.RESET.sheet();
    TEST_openRacePopup();
    return TEST.clickTab( "body > .popup", "Elfe" ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__form__element_changed" );
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.AdjustmentsWindow.NAME );
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge" );
        if ( !_character ) {
            return;
        }
        TEST.ASSERT.equal( _character.getEffects().getSize(), 0, "Pre-condition : aucun effet, obtenu : " + _character.getEffects().getSize() );
        let _pane    = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
        let _section = _pane.querySelector( ".adjustments-section--effects" );
        TEST.ASSERT.notNull( _section, "La section Effets activables devrait exister dans Ajustements" );
        if ( !_section ) {
            return;
        }
        TEST.ASSERT.equal( _section.querySelector( ".adjustments-section-title" ).textContent, "Effets activables", "Le titre de la section devrait être « Effets activables »" );
        TEST.ASSERT.notNull( _section.querySelector( '[data-name="effect-name"]' ), "Le champ nom de l'effet devrait exister" );
        TEST.ASSERT.ok( _section.querySelector( '[data-name="effect-name"]' ).classList.contains( "adjustments-add-input" ), "Le champ nom devrait porter la classe standard adjustments-add-input (comme le reste de la page)" );
        TEST.ASSERT.ok( _section.querySelector( ".effect-mod-row .effect-mod-value" ).classList.contains( "adjustments-add-input" ), "Les champs de valeur devraient porter la classe standard adjustments-add-input" );
        let _head = _section.querySelector( ".effect-mod-grid--head" );
        TEST.ASSERT.equal( _head.children[ 0 ].textContent, "Champ", "La 1re colonne devrait s'appeler Champ" );
        TEST.ASSERT.equal( _head.children[ 1 ].textContent, "Valeur", "La 2e colonne devrait s'appeler Valeur" );
        TEST.ASSERT.equal( _head.children[ 2 ].textContent, "Précision (optionnel)", "La 3e colonne devrait s'appeler Précision (optionnel), obtenu : " + _head.children[ 2 ].textContent );
        TEST.ASSERT.equal( _section.querySelectorAll( ".effect-mod-row" ).length, 1, "Une ligne de champ devrait être posée d'avance, obtenu : " + _section.querySelectorAll( ".effect-mod-row" ).length );
        TEST.ASSERT.equal( _section.querySelectorAll( ".effect-mod-row select.effect-mod-field option" ).length, EFFECT.FIELDS.length, "Le sélecteur de champ devrait proposer les " + EFFECT.FIELDS.length + " champs" );
        TEST.ASSERT.equal( _section.querySelectorAll( ".effect-form-actions .adjustments-add-button" ).length, 2, "Deux boutons : + Ajouter un champ et Valider" );
        TEST.ASSERT.equal( _section.querySelectorAll( ".effects-list .effect-entry" ).length, 0, "La liste devrait être vide" );
        TEST.ASSERT.equal( _section.querySelector( ".effect-form-error" ).textContent, "", "Pas de message d'erreur à l'ouverture" );
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.CombatWindow.NAME );
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _pane = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.CombatWindow.NAME + "']" );
        TEST.ASSERT.notNull( _pane.querySelector( ".combat-effects-zone .combat-effects-empty" ), "La zone Combat devrait afficher la note vide sans effet" );
        TEST.ASSERT.equal( _pane.querySelectorAll( ".combat-effects-zone .effect-entry" ).length, 0, "Aucun effet rendu dans Combat" );
    } );
} );

TEST.RUNNER.register( "[EFFETS] Valider = effet créé INACTIF, puis activé par le toggle d'Ajustements", function () {
    let _character = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge" );
    if ( !_character ) {
        return;
    }
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.AdjustmentsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _pane    = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
        let _section = _pane.querySelector( ".adjustments-section--effects" );
        _section.querySelector( '[data-name="effect-name"]' ).value = "Posture de la montagne";
        let _rows = _section.querySelectorAll( ".effect-mod-row" );
        _rows[ 0 ].querySelector( ".effect-mod-field" ).value = "ca";
        _rows[ 0 ].querySelector( ".effect-mod-value" ).value = "+4";
        _rows[ 0 ].querySelector( ".effect-mod-note" ).value = "bonus de statut";
        // Geste réel : + Ajouter un champ
        _section.querySelectorAll( ".effect-form-actions .adjustments-add-button" )[ 0 ].click();
        _rows = _section.querySelectorAll( ".effect-mod-row" );
        TEST.ASSERT.equal( _rows.length, 2, "Le + devrait ajouter une seconde ligne de champ, obtenu : " + _rows.length );
        _rows[ 1 ].querySelector( ".effect-mod-field" ).value = "vitesse";
        // Valeur DÉCIMALE acceptée (ex. 1,5 m)
        _rows[ 1 ].querySelector( ".effect-mod-value" ).value = "-1,5";
        _rows[ 1 ].querySelector( ".effect-mod-note" ).value = "malus de posture";
        // Geste réel : Valider
        _section.querySelectorAll( ".effect-form-actions .adjustments-add-button" )[ 1 ].click();
        return TEST.wait();
    } ).then( function () {
        let _effects = _character.getEffects();
        TEST.ASSERT.equal( _effects.getSize(), 1, "Le domaine devrait porter un effet, obtenu : " + _effects.getSize() );
        let _effect = _effects.getContentByUUID( "effect__Posture de la montagne" );
        TEST.ASSERT.notNull( _effect, "L'effet devrait être retrouvé par son uuid" );
        if ( !_effect ) {
            return;
        }
        TEST.ASSERT.deepEqual( _effect.getMods(), [
            { "field": "ca", "value": 4, "note": "bonus de statut" },
            { "field": "vitesse", "value": -1.5, "note": "malus de posture" }
        ], "Les mods devraient être lus du formulaire (décimale -1,5 acceptée), obtenu : " + JSON.stringify( _effect.getMods() ) );
        // Décision utilisateur : la création laisse l'effet INACTIF
        TEST.ASSERT.notOk( _effect.isActive(), "L'effet créé devrait être INACTIF (l'activation se fait par le toggle)" );
        TEST.ASSERT.equal( _effects.getActiveBonusByField( "ca" ).value, 0, "Tant qu'il est inactif, le bonus CA actif devrait valoir 0" );
        // DOM : entrée rendue dans la liste
        let _pane    = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
        let _section = _pane.querySelector( ".adjustments-section--effects" );
        let _entry   = _section.querySelector( ".effects-list .effect-entry" );
        TEST.ASSERT.notNull( _entry, "L'entrée devrait être rendue dans la liste" );
        if ( !_entry ) {
            return;
        }
        TEST.ASSERT.equal( _entry.getAttribute( "data-current-phase" ), "RUNNING", "L'entrée créée inactive devrait porter data-current-phase=RUNNING" );
        let _toggle = _entry.querySelector( ".level-up-row-toggle" );
        TEST.ASSERT.ok( _toggle && _toggle.querySelector( ".level-up-row-toggle-knob" ), "Le toggle Progression (pilule + knob) devrait être rendu" );
        TEST.ASSERT.ok( getComputedStyle( _toggle ).backgroundImage.indexOf( "212, 175, 55" ) === -1, "Le toggle inactif ne devrait pas être doré, obtenu : " + getComputedStyle( _toggle ).backgroundImage );
        TEST.ASSERT.notNull( _entry.querySelector( ".effect-edit" ), "La roue crantée ⚙ devrait être rendue dans Ajustements" );
        TEST.ASSERT.notNull( _entry.querySelector( ".effect-remove" ), "La croix × devrait être rendue dans Ajustements" );
        TEST.ASSERT.equal( _entry.querySelector( ".effect-name" ).textContent, "Posture de la montagne", "Le nom de l'effet devrait être affiché" );
        let _chips = _entry.querySelectorAll( ".effect-mod-chip" );
        TEST.ASSERT.equal( _chips.length, 2, "Deux champs modifiés devraient être rendus, obtenu : " + _chips.length );
        TEST.ASSERT.equal( _chips[ 0 ].querySelector( ".effect-mod-index" ).textContent, "1)", "Le premier champ devrait porter le numéro discret 1)" );
        TEST.ASSERT.equal( _chips[ 1 ].querySelector( ".effect-mod-index" ).textContent, "2)", "Le second champ devrait porter le numéro discret 2)" );
        TEST.ASSERT.equal( _chips[ 0 ].querySelector( ".effect-mod-field" ).textContent.trim(), "CA", "Le 1er champ devrait être CA, obtenu : " + _chips[ 0 ].querySelector( ".effect-mod-field" ).textContent );
        TEST.ASSERT.equal( _chips[ 0 ].querySelector( ".effect-mod-value" ).textContent, "+4", "La valeur du 1er champ devrait être +4, obtenu : " + _chips[ 0 ].querySelector( ".effect-mod-value" ).textContent );
        TEST.ASSERT.equal( _chips[ 0 ].querySelector( ".effect-mod-note" ).textContent, " — bonus de statut", "La précision du 1er champ devrait être « — bonus de statut », obtenu : " + _chips[ 0 ].querySelector( ".effect-mod-note" ).textContent );
        TEST.ASSERT.equal( _chips[ 1 ].querySelector( ".effect-mod-field" ).textContent.trim(), "Vitesse", "Le 2e champ devrait être Vitesse" );
        TEST.ASSERT.equal( _chips[ 1 ].querySelector( ".effect-mod-value" ).textContent, "−1,5 mètres", "La valeur décimale du 2e champ devrait être « −1,5 mètres », obtenu : " + _chips[ 1 ].querySelector( ".effect-mod-value" ).textContent );
        TEST.ASSERT.equal( _chips[ 1 ].querySelector( ".effect-mod-note" ).textContent, " — malus de posture", "La précision du 2e champ, obtenue : " + _chips[ 1 ].querySelector( ".effect-mod-note" ).textContent );
        // Le formulaire est remis à zéro
        TEST.ASSERT.equal( _section.querySelector( '[data-name="effect-name"]' ).value, "", "Le champ nom devrait être vidé après le Valider" );
        TEST.ASSERT.equal( _section.querySelectorAll( ".effect-mod-row" ).length, 1, "Le formulaire devrait revenir à une ligne de champ" );
        TEST.ASSERT.equal( _section.querySelector( ".effect-form-error" ).textContent, "", "Pas d'erreur après un Valider valide" );
        // Geste réel : le toggle D'AJUSTEMENTS active l'effet (décision utilisateur)
        _entry.querySelector( ".level-up-row-toggle" ).click();
        return TEST.wait();
    } ).then( function () {
        let _effect = _character.getEffects().getContentByUUID( "effect__Posture de la montagne" );
        TEST.ASSERT.ok( _effect.isActive(), "Le toggle d'Ajustements devrait activer l'effet dans le domaine" );
        TEST.ASSERT.equal( _character.getEffects().getActiveBonusByField( "ca" ).value, 4, "Le bonus actif CA devrait valoir 4 une fois activé" );
        TEST.ASSERT.equal( _character.getEffects().getActiveBonusByField( "vitesse" ).value, -1.5, "Le bonus actif Vitesse devrait valoir -1,5, obtenu : " + _character.getEffects().getActiveBonusByField( "vitesse" ).value );
        let _pane   = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
        let _entry  = _pane.querySelector( ".effects-list .effect-entry" );
        TEST.ASSERT.equal( _entry.getAttribute( "data-current-phase" ), "SELECTED", "L'entrée devrait être passée à SELECTED en place" );
        let _style = getComputedStyle( _entry.querySelector( ".level-up-row-toggle" ) );
        TEST.ASSERT.ok( _style.backgroundImage.indexOf( "212, 175, 55" ) !== -1, "Le toggle actif devrait être doré (dégradé #D4AF37), obtenu : " + _style.backgroundImage );
    } );
} );

TEST.RUNNER.register( "[EFFETS] Combat = section effets + CA/vitesse modifiées avec marqueur doré", function () {
    let _character = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge" );
    if ( !_character ) {
        return;
    }
    let _ca_with_effect = _character.getCombat().getArmorClassData( _character ).value;
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.CombatWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _pane = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.CombatWindow.NAME + "']" );
        let _entry = _pane.querySelector( ".combat-effects-zone .effect-entry" );
        TEST.ASSERT.notNull( _entry, "La zone Combat devrait rendre l'effet" );
        if ( _entry ) {
            TEST.ASSERT.equal( _entry.getAttribute( "data-current-phase" ), "SELECTED", "L'entrée de Combat devrait être SELECTED" );
            TEST.ASSERT.equal( _entry.querySelectorAll( ".effect-remove" ).length, 0, "Pas de × dans la section Combat (retrait dans Ajustements)" );
            TEST.ASSERT.equal( _entry.querySelectorAll( ".effect-edit" ).length, 0, "Pas de roue crantée dans la section Combat (édition dans Ajustements)" );
            TEST.ASSERT.equal( _entry.querySelectorAll( ".effect-mod-chip" ).length, 2, "Les deux champs devraient être listés" );
        }
        let _ca_cell = _pane.querySelector( ".combat-reference-cell[data-name='armor_class'] .combat-reference-value" );
        TEST.ASSERT.ok( _ca_cell.textContent.indexOf( "" + _ca_with_effect ) === 0, "La CA affichée devrait inclure l'effet (" + _ca_with_effect + "), obtenu : " + _ca_cell.textContent );
        let _marker = _ca_cell.querySelector( ".effect-marker" );
        TEST.ASSERT.notNull( _marker, "Un marqueur doré devrait accompagner la CA modifiée" );
        if ( _marker ) {
            TEST.ASSERT.equal( _marker.textContent, "(+4)", "Le marqueur CA devrait lire (+4), obtenu : " + _marker.textContent );
            TEST.ASSERT.ok( _marker.getAttribute( "title" ).indexOf( "Posture de la montagne : +4" ) !== -1, "L'infobulle du marqueur devrait citer la source, obtenu : " + _marker.getAttribute( "title" ) );
        }
        let _speed_cell   = _pane.querySelector( ".combat-reference-cell[data-name='speed'] .combat-reference-value" );
        let _race         = _character.getRace();
        let _speed_expect = RACES.formatSpeed( _race.speed - 1.5 );
        TEST.ASSERT.ok( _speed_cell.textContent.indexOf( _speed_expect ) === 0, "La vitesse affichée devrait être " + _speed_expect + " (décimale en virgule, mètres + cases), obtenu : " + _speed_cell.textContent );
        let _speed_marker = _speed_cell.querySelector( ".effect-marker" );
        TEST.ASSERT.notNull( _speed_marker, "Un marqueur devrait accompagner la vitesse modifiée" );
        if ( _speed_marker ) {
            TEST.ASSERT.equal( _speed_marker.textContent, "(−1,5)", "Le marqueur vitesse devrait lire (−1,5), obtenu : " + _speed_marker.textContent );
        }
        TEST.ASSERT.equal( _pane.querySelectorAll( ".combat-save-value .effect-marker" ).length, 0, "Aucun marqueur sur les sauvegardes (l'effet ne les modifie pas)" );
    } );
} );

TEST.RUNNER.register( "[EFFETS] toggle = valeurs et marqueurs suivent, phase de l'entrée en place", function () {
    let _character = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge" );
    if ( !_character ) {
        return;
    }
    let _ca_before = _character.getCombat().getArmorClassData( _character ).value;
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.CombatWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _pane = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.CombatWindow.NAME + "']" );
        // Geste réel : clic sur le toggle de la section Combat
        _pane.querySelector( ".combat-effects-zone .effect-entry .level-up-row-toggle" ).click();
        return TEST.wait();
    } ).then( function () {
        let _effect = _character.getEffects().getContentByUUID( "effect__Posture de la montagne" );
        TEST.ASSERT.notOk( _effect.isActive(), "Le toggle devrait désactiver l'effet dans le domaine" );
        TEST.ASSERT.equal( _character.getCombat().getArmorClassData( _character ).value, _ca_before - 4, "La CA du domaine devrait retomber de 4, attendu : " + ( _ca_before - 4 ) + ", obtenu : " + _character.getCombat().getArmorClassData( _character ).value );
        let _pane    = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.CombatWindow.NAME + "']" );
        let _ca_cell = _pane.querySelector( ".combat-reference-cell[data-name='armor_class'] .combat-reference-value" );
        TEST.ASSERT.ok( _ca_cell.textContent.indexOf( "" + ( _ca_before - 4 ) ) === 0, "La CA affichée devrait être " + ( _ca_before - 4 ) + ", obtenu : " + _ca_cell.textContent );
        TEST.ASSERT.isNull( _ca_cell.querySelector( ".effect-marker" ), "Le marqueur CA devrait disparaître à la désactivation" );
        let _speed_cell = _pane.querySelector( ".combat-reference-cell[data-name='speed'] .combat-reference-value" );
        TEST.ASSERT.ok( _speed_cell.textContent.indexOf( RACES.formatSpeed( _character.getRace().speed ) ) === 0, "La vitesse affichée devrait revenir à la base (mètres + cases), obtenu : " + _speed_cell.textContent );
        TEST.ASSERT.isNull( _speed_cell.querySelector( ".effect-marker" ), "Le marqueur vitesse devrait disparaître" );
        // L'entrée d'Ajustements suit en place (même objet, phase sur son DOM)
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.AdjustmentsWindow.NAME );
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _pane   = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
        let _entry  = _pane.querySelector( ".effects-list .effect-entry" );
        TEST.ASSERT.equal( _entry.getAttribute( "data-current-phase" ), "RUNNING", "L'entrée d'Ajustements devrait être passée à RUNNING en place" );
        let _toggle = _entry.querySelector( ".level-up-row-toggle" );
        TEST.ASSERT.ok( getComputedStyle( _toggle ).backgroundImage.indexOf( "212, 175, 55" ) === -1, "Le toggle inactif ne devrait plus être doré, obtenu : " + getComputedStyle( _toggle ).backgroundImage );
        // Re-toggle : tout revient
        _toggle.click();
        return TEST.wait();
    } ).then( function () {
        let _effect = _character.getEffects().getContentByUUID( "effect__Posture de la montagne" );
        TEST.ASSERT.ok( _effect.isActive(), "Le second toggle devrait réactiver l'effet" );
        TEST.ASSERT.equal( _character.getCombat().getArmorClassData( _character ).value, _ca_before, "La CA du domaine devrait revenir à " + _ca_before );
        let _pane   = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
        let _entry  = _pane.querySelector( ".effects-list .effect-entry" );
        TEST.ASSERT.equal( _entry.getAttribute( "data-current-phase" ), "SELECTED", "L'entrée devrait repasser à SELECTED" );
    } );
} );

TEST.RUNNER.register( "[EFFETS] validation = nom vide / valeur invalide / aucun champ → erreur, rien créé", function () {
    let _character = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge" );
    if ( !_character ) {
        return;
    }
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.AdjustmentsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _pane    = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
        let _section = _pane.querySelector( ".adjustments-section--effects" );
        let _commit  = function () {
            _section.querySelectorAll( ".effect-form-actions .adjustments-add-button" )[ 1 ].click();
        };
        // Nom vide
        _section.querySelector( '[data-name="effect-name"]' ).value = "";
        _commit();
        TEST.ASSERT.ok( _section.querySelector( ".effect-form-error" ).textContent.length > 0, "Un nom vide devrait afficher une erreur" );
        TEST.ASSERT.equal( _character.getEffects().getSize(), 1, "Rien ne devrait être créé (1 effet en cours), obtenu : " + _character.getEffects().getSize() );
        // Valeur invalide
        _section.querySelector( '[data-name="effect-name"]' ).value = "Test invalide";
        _section.querySelector( ".effect-mod-row .effect-mod-value" ).value = "abc";
        _commit();
        TEST.ASSERT.ok( _section.querySelector( ".effect-form-error" ).textContent.indexOf( "invalide" ) !== -1, "Une valeur non numérique devrait afficher l'erreur « invalide », obtenu : " + _section.querySelector( ".effect-form-error" ).textContent );
        TEST.ASSERT.equal( _character.getEffects().getSize(), 1, "Rien ne devrait être créé, obtenu : " + _character.getEffects().getSize() );
        // Aucun champ rempli
        _section.querySelector( ".effect-mod-row .effect-mod-value" ).value = "";
        _commit();
        TEST.ASSERT.ok( _section.querySelector( ".effect-form-error" ).textContent.indexOf( "au moins un champ" ) !== -1, "Sans aucun champ rempli, l'erreur devrait le dire, obtenu : " + _section.querySelector( ".effect-form-error" ).textContent );
        TEST.ASSERT.equal( _character.getEffects().getSize(), 1, "Rien ne devrait être créé, obtenu : " + _character.getEffects().getSize() );
    } );
} );

TEST.RUNNER.register( "[EFFETS] roue crantée ⚙ = popup d'édition (Valider modifie, Quitter non, Retirer supprime)", function () {
    let _character = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge" );
    if ( !_character ) {
        return;
    }
    let _ca_before = _character.getCombat().getArmorClassData( _character ).value;
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.AdjustmentsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _pane  = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
        let _entry = _pane.querySelector( ".effects-list .effect-entry[data-uuid='effect__Posture de la montagne']" );
        TEST.ASSERT.notNull( _entry, "L'entrée Posture devrait être rendue avec son data-uuid" );
        if ( !_entry ) {
            return;
        }
        // Geste réel : la roue crantée ouvre la popup d'édition
        _entry.querySelector( ".effect-edit" ).click();
        return TEST.wait();
    } ).then( function () {
        let _popup = document.querySelector( "body > .popup .effect-edit-popup" );
        TEST.ASSERT.notNull( _popup, "La popup d'édition devrait s'ouvrir sur le slot edition_popup" );
        if ( !_popup ) {
            return;
        }
        TEST.ASSERT.equal( _popup.querySelector( ".title" ).textContent, "Modifier l'effet", "Le titre de la popup, obtenu : " + _popup.querySelector( ".title" ).textContent );
        // Le nom reste en lecture seule (identité de l'entrée) : pas d'input
        TEST.ASSERT.equal( _popup.querySelector( ".effect-edit-popup-name" ).textContent, "Posture de la montagne", "Le nom devrait être affiché en lecture seule" );
        TEST.ASSERT.isNull( _popup.querySelector( ".effect-edit-popup-row input" ), "Le nom ne devrait pas être éditable (pas d'input)" );
        // Les champs sont pré-remplis avec les valeurs courantes (décimales en virgule)
        let _rows = _popup.querySelectorAll( ".effect-mod-row" );
        TEST.ASSERT.equal( _rows.length, 2, "Deux lignes de champ pré-remplies, obtenu : " + _rows.length );
        TEST.ASSERT.equal( _rows[ 0 ].querySelector( ".effect-mod-field" ).value, "ca", "La 1re ligne devrait porter le champ ca" );
        TEST.ASSERT.equal( _rows[ 0 ].querySelector( ".effect-mod-value" ).value, "+4", "La valeur de la 1re ligne devrait être pré-remplie à +4, obtenu : " + _rows[ 0 ].querySelector( ".effect-mod-value" ).value );
        TEST.ASSERT.equal( _rows[ 1 ].querySelector( ".effect-mod-value" ).value, "−1,5", "La valeur décimale devrait être pré-remplie « −1,5 », obtenu : " + _rows[ 1 ].querySelector( ".effect-mod-value" ).value );
        // Valeur invalide : erreur dans la popup, domaine inchangé, popup ouverte
        _rows[ 0 ].querySelector( ".effect-mod-value" ).value = "abc";
        _popup.querySelector( ".popup-up-valid" ).click();
        TEST.ASSERT.ok( _popup.querySelector( ".effect-form-error" ).textContent.indexOf( "invalide" ) !== -1, "Une valeur invalide devrait afficher l'erreur dans la popup, obtenu : " + _popup.querySelector( ".effect-form-error" ).textContent );
        TEST.ASSERT.equal( _character.getEffects().getContentByUUID( "effect__Posture de la montagne" ).getMods()[ 0 ].value, 4, "Le domaine ne devrait pas avoir bougé après un Valider invalide" );
        TEST.ASSERT.notNull( document.querySelector( "body > .popup .effect-edit-popup" ), "La popup devrait rester ouverte après un Valider invalide" );
        // Valider valide : CA +4 → +5
        _popup.querySelectorAll( ".effect-mod-row" )[ 0 ].querySelector( ".effect-mod-value" ).value = "+5";
        _popup.querySelector( ".popup-up-valid" ).click();
        return TEST.wait();
    } ).then( function () {
        let _effect = _character.getEffects().getContentByUUID( "effect__Posture de la montagne" );
        TEST.ASSERT.equal( _effect.getMods()[ 0 ].value, 5, "Le Valider devrait poser le mod CA à +5 dans le domaine, obtenu : " + _effect.getMods()[ 0 ].value );
        TEST.ASSERT.isNull( document.querySelector( "body > .popup .effect-edit-popup" ), "La popup devrait se refermer après le Valider" );
        // La liste d'Ajustements s'est re-rendue sur l'état frais
        let _pane = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
        let _chip = _pane.querySelector( ".effects-list .effect-entry[data-uuid='effect__Posture de la montagne'] .effect-mod-chip .effect-mod-value" );
        TEST.ASSERT.equal( _chip.textContent, "+5", "Le chip re-rendu devrait afficher +5, obtenu : " + _chip.textContent );
        // Le domaine Combat suit : CA = avant + 1
        TEST.ASSERT.equal( _character.getCombat().getArmorClassData( _character ).value, _ca_before + 1, "La CA du domaine devrait gagner +1, attendu : " + ( _ca_before + 1 ) + ", obtenu : " + _character.getCombat().getArmorClassData( _character ).value );
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.CombatWindow.NAME ).then( function () {
            return TEST.wait();
        } );
    } ).then( function () {
        let _pane     = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.CombatWindow.NAME + "']" );
        let _ca_cell  = _pane.querySelector( ".combat-reference-cell[data-name='armor_class'] .combat-reference-value" );
        let _ca_value = _character.getCombat().getArmorClassData( _character ).value;
        TEST.ASSERT.ok( _ca_cell.textContent.indexOf( "" + _ca_value ) === 0, "La CA affichée devrait être " + _ca_value + " après édition, obtenu : " + _ca_cell.textContent );
        let _marker = _ca_cell.querySelector( ".effect-marker" );
        TEST.ASSERT.notNull( _marker, "Le marqueur CA devrait suivre l'édition" );
        if ( _marker ) {
            TEST.ASSERT.equal( _marker.textContent, "(+5)", "Le marqueur CA devrait lire (+5) après édition, obtenu : " + _marker.textContent );
        }
        // Quitter ne change rien : rouvrir la popup, modifier, Quitter
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.AdjustmentsWindow.NAME ).then( function () {
            return TEST.wait();
        } );
    } ).then( function () {
        let _pane = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
        _pane.querySelector( ".effects-list .effect-entry[data-uuid='effect__Posture de la montagne'] .effect-edit" ).click();
        return TEST.wait();
    } ).then( function () {
        let _popup = document.querySelector( "body > .popup .effect-edit-popup" );
        TEST.ASSERT.notNull( _popup, "La popup devrait se rouvrir" );
        if ( !_popup ) {
            return;
        }
        _popup.querySelectorAll( ".effect-mod-row" )[ 0 ].querySelector( ".effect-mod-value" ).value = "+9";
        _popup.querySelector( ".popup-up-cancel" ).click();
        return TEST.wait();
    } ).then( function () {
        let _effect = _character.getEffects().getContentByUUID( "effect__Posture de la montagne" );
        TEST.ASSERT.equal( _effect.getMods()[ 0 ].value, 5, "Quitter ne devrait rien changer (CA toujours +5), obtenu : " + _effect.getMods()[ 0 ].value );
        TEST.ASSERT.isNull( document.querySelector( "body > .popup .effect-edit-popup" ), "La popup devrait se refermer au Quitter" );
        // Retirer via la popup, sur un effet jetable
        CONTROLLER.Character.doActionAfter( "event__effect__add", {
            "param__effect__name": "Effet jetable",
            "param__effect__mods": [ { "field": "ca", "value": 1, "note": null } ]
        } );
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.equal( _character.getEffects().getSize(), 2, "L'effet jetable devrait être créé (inactif), obtenu : " + _character.getEffects().getSize() );
        let _pane = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
        _pane.querySelector( ".effects-list .effect-entry[data-uuid='effect__Effet jetable'] .effect-edit" ).click();
        return TEST.wait();
    } ).then( function () {
        let _popup = document.querySelector( "body > .popup .effect-edit-popup" );
        TEST.ASSERT.notNull( _popup, "La popup du jetable devrait s'ouvrir" );
        if ( !_popup ) {
            return;
        }
        TEST.ASSERT.equal( _popup.querySelector( ".effect-edit-popup-name" ).textContent, "Effet jetable", "La popup devrait viser l'effet jetable" );
        _popup.querySelector( ".effect-edit-popup-remove-button" ).click();
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.equal( _character.getEffects().getSize(), 1, "Le Retirer de la popup devrait supprimer l'effet, obtenu : " + _character.getEffects().getSize() );
        TEST.ASSERT.isNull( _character.getEffects().getContentByUUID( "effect__Effet jetable" ), "L'effet jetable ne devrait plus exister dans le domaine" );
        TEST.ASSERT.isNull( document.querySelector( "body > .popup .effect-edit-popup" ), "La popup devrait se refermer après le Retirer" );
    } );
} );

TEST.RUNNER.register( "[EFFETS] PV max + sauvegarde modifiées (classe posée, effet activé par toggle) + save → load restaure", function () {
    let _character = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge" );
    if ( !_character ) {
        return;
    }
    return TEST_effetsAjouterClasse( "Magicien" ).then( function () {
        return TEST.wait();
    } ).then( function () {
        // Poser la classe prend le niveau 1 (comme dans la chaîne classe)
        TEST.ASSERT.equal( _character.getLevel(), 1, "Pre-condition : niveau 1 après pose de la classe, obtenu : " + _character.getLevel() );
        let _hp_before = _character.getHealth().getMaxHP();
        // Même plat que le formulaire : un second effet PV max +6 / Vigueur +2
        CONTROLLER.Character.doActionAfter( "event__effect__add", {
            "param__effect__name": "Aura de protection",
            "param__effect__mods": [
                { "field": "pv_max", "value": 6, "note": "don" },
                { "field": "vigueur", "value": 2, "note": "aura" }
            ]
        } );
        return TEST.wait().then( function () {
            let _aura = _character.getEffects().getContentByUUID( "effect__Aura de protection" );
            TEST.ASSERT.notNull( _aura, "L'aura devrait être créée par le plat" );
            TEST.ASSERT.notOk( _aura.isActive(), "Créée par le plat, l'aura devrait être INACTIVE" );
            TEST.ASSERT.equal( _character.getHealth().getMaxHP(), _hp_before, "Tant qu'elle est inactive, le max PV ne devrait pas bouger, obtenu : " + _character.getHealth().getMaxHP() );
            // Activation par le toggle de son entrée d'Ajustements (geste réel)
            let _pane  = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
            let _entry = _pane.querySelector( ".effects-list .effect-entry[data-uuid='effect__Aura de protection'] .level-up-row-toggle" );
            TEST.ASSERT.notNull( _entry, "Le toggle de l'aura devrait être rendu dans Ajustements" );
            if ( _entry ) {
                _entry.click();
            }
            return TEST.wait().then( function () {
                return _hp_before;
            } );
        } );
    } ).then( function ( _hp_before ) {
        TEST.ASSERT.equal( _character.getEffects().getSize(), 2, "Deux effets dans le domaine, obtenu : " + _character.getEffects().getSize() );
        let _aura = _character.getEffects().getContentByUUID( "effect__Aura de protection" );
        TEST.ASSERT.ok( _aura.isActive(), "L'aura devrait être active après son toggle" );
        TEST.ASSERT.equal( _character.getHealth().getMaxHP(), _hp_before + 6, "Le max PV devrait gagner +6, attendu : " + ( _hp_before + 6 ) + ", obtenu : " + _character.getHealth().getMaxHP() );
        let _vigueur_roll = _character.getMasteries().getRollModifier( _character, { "slot": "save__fortitude", "characteristic": "CON" } );
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.CombatWindow.NAME ).then( function () {
            return TEST.wait();
        } ).then( function () {
            let _pane = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.CombatWindow.NAME + "']" );
            TEST.ASSERT.equal( _pane.querySelectorAll( ".combat-effects-zone .effect-entry" ).length, 2, "Les deux effets devraient être rendus dans Combat" );
            let _hp = _pane.querySelector( ".combat-health-points-value" );
            TEST.ASSERT.ok( _hp.textContent.indexOf( "/ " + ( _hp_before + 6 ) ) !== -1, "La bande PV devrait afficher le max +6, obtenu : " + _hp.textContent );
            let _hp_marker = _hp.querySelector( ".effect-marker" );
            TEST.ASSERT.notNull( _hp_marker, "Un marqueur devrait accompagner le max PV modifié" );
            if ( _hp_marker ) {
                TEST.ASSERT.equal( _hp_marker.textContent, "(+6)", "Le marqueur PV devrait lire (+6), obtenu : " + _hp_marker.textContent );
            }
            let _save = _pane.querySelector( ".combat-save-value[data-name='save__fortitude']" );
            TEST.ASSERT.ok( _save.textContent.indexOf( COMBAT.formatRoll( _vigueur_roll + 2 ) ) === 0, "La sauvegarde Vigueur devrait être roll+2 signé (" + COMBAT.formatRoll( _vigueur_roll + 2 ) + "), obtenu : " + _save.textContent );
            let _save_marker = _save.querySelector( ".effect-marker" );
            TEST.ASSERT.notNull( _save_marker, "Un marqueur devrait accompagner la sauvegarde modifiée" );
            if ( _save_marker ) {
                TEST.ASSERT.equal( _save_marker.textContent, "(+2)", "Le marqueur sauvegarde devrait lire (+2), obtenu : " + _save_marker.textContent );
                TEST.ASSERT.ok( _save_marker.getAttribute( "title" ).indexOf( "Aura de protection : +2" ) !== -1, "L'infobulle devrait citer l'aura, obtenu : " + _save_marker.getAttribute( "title" ) );
            }
            // Save → load
            let _saved    = _character.getDataToSave();
            TEST.ASSERT.ok( Array.isArray( _saved.effects ) && _saved.effects.length === 2, "Le save devrait porter les 2 effets, obtenu : " + JSON.stringify( _saved.effects ) );
            let _reloaded = new CHARACTER.Current();
            _reloaded.updateData( _saved );
            _reloaded.doActionAfter( "event__data_loaded__done", { "param__current_character__object": _reloaded } );
            TEST.ASSERT.equal( _reloaded.getEffects().getSize(), 2, "La relecture devrait restaurer les 2 effets, obtenu : " + _reloaded.getEffects().getSize() );
            let _posture = _reloaded.getEffects().getContentByUUID( "effect__Posture de la montagne" );
            TEST.ASSERT.notNull( _posture, "L'effet Posture devrait être restauré par son uuid" );
            if ( _posture ) {
                TEST.ASSERT.ok( _posture.isActive(), "L'état actif devrait survivre à la relecture" );
                TEST.ASSERT.deepEqual( _posture.getMods(), [
                    { "field": "ca", "value": 5, "note": "bonus de statut" },
                    { "field": "vitesse", "value": -1.5, "note": "malus de posture" }
                ], "Les mods édités devraient survivre à la relecture, obtenu : " + JSON.stringify( _posture.getMods() ) );
            }
            let _aura_r = _reloaded.getEffects().getContentByUUID( "effect__Aura de protection" );
            TEST.ASSERT.ok( _aura_r && _aura_r.isActive(), "L'aura devrait être restaurée active" );
            TEST.ASSERT.equal( _reloaded.getEffects().getActiveBonusByField( "ca" ).value, 5, "Le bonus actif CA relu devrait valoir 5 (édité), obtenu : " + _reloaded.getEffects().getActiveBonusByField( "ca" ).value );
            TEST.ASSERT.equal( _reloaded.getEffects().getActiveBonusByField( "pv_max" ).value, 6, "Le bonus actif PV max relu devrait valoir 6" );
        } );
    } );
} );

TEST.RUNNER.register( "[EFFETS] retrait × + dédup par nom", function () {
    let _character = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge" );
    if ( !_character ) {
        return;
    }
    TEST.ASSERT.equal( _character.getEffects().getSize(), 2, "Pre-condition : 2 effets, obtenu : " + _character.getEffects().getSize() );
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.AdjustmentsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _pane   = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
        let _entry  = _pane.querySelector( ".effects-list .effect-entry[data-uuid='effect__Aura de protection']" );
        TEST.ASSERT.notNull( _entry, "L'entrée Aura devrait être rendue avec son data-uuid" );
        if ( !_entry ) {
            return;
        }
        // Geste réel : le × retire l'effet
        _entry.querySelector( ".effect-remove" ).click();
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.equal( _character.getEffects().getSize(), 1, "Le retrait devrait laisser 1 effet, obtenu : " + _character.getEffects().getSize() );
        TEST.ASSERT.isNull( _character.getEffects().getContentByUUID( "effect__Aura de protection" ), "L'effet retiré ne devrait plus exister dans le domaine" );
        let _pane = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
        TEST.ASSERT.isNull( _pane.querySelector( ".effects-list .effect-entry[data-uuid='effect__Aura de protection']" ), "L'entrée retirée ne devrait plus être au DOM" );
        // Dédup : le même nom ne crée pas de doublon
        CONTROLLER.Character.doActionAfter( "event__effect__add", {
            "param__effect__name": "Posture de la montagne",
            "param__effect__mods": [ { "field": "ca", "value": 99, "note": null } ]
        } );
        TEST.ASSERT.equal( _character.getEffects().getSize(), 1, "Un nom déjà existant devrait être un no-op, obtenu : " + _character.getEffects().getSize() );
        let _posture = _character.getEffects().getContentByUUID( "effect__Posture de la montagne" );
        TEST.ASSERT.equal( _posture.getMods()[ 0 ].value, 5, "Les mods d'origine (édités) devraient être conservés (pas d'écrasement), obtenu : " + _posture.getMods()[ 0 ].value );
    } );
} );
