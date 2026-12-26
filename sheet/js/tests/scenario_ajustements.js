"use strict";
/**
 * [AJUSTEMENTS] parcours indépendant (RESET, Elfe) : l'onglet Ajustements
 * est le point neutre d'édition du personnage — une section par catégorie,
 * chaque entrée porte sa valeur et son explication libre, le reste de la
 * feuille reste lecture.
 *  1. L'onglet rend ses sections (langues, connaissances, sens, vitesse,
 *     dons, maîtrises, bonus de caractéristique, notes), chacune avec sa
 *     ligne d'ajout (valeur + explication).
 *  2. Ajouter la langue "Céleste" (source "Épreuve du pont") : l'entrée
 *     apparaît avec son explication (modifiable sur place), le save la
 *     porte, la zone du Général l'affiche en lecture seule. Le retrait la
 *     fait disparaitre.
 *  3. Entrée sur le filtre : le sélecteur valide la valeur (nom exact ou
 *     texte inconnu comme valeur), RIEN n'est créé — le + seul crée,
 *     l'explication s'écrit entre les deux.
 *  4. Save → load : les ajustements sont restaurés (valeur, explication).
 */
TEST.RUNNER.register( "[AJUSTEMENTS] onglet = une section par catégorie avec sa ligne d'ajout", function () {
    TEST.RESET.sheet();
    TEST_openRacePopup();
    return TEST.clickTab( "body > .popup", "Elfe" ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__form__element_changed" );
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.AdjustmentsWindow.NAME );
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _pane                        = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
        TEST.ASSERT.notNull( _pane, "Le panneau Ajustements devrait exister" );
        if ( !_pane ) {
            return;
        }
        let _sections                   = _pane.querySelectorAll( ".adjustments-section" );
        let _grouped_count              = 0;
        for ( let _g = 0, _size_g = ADJUSTMENT.KINDS.length; _g < _size_g; _g++ ) {
            if ( ADJUSTMENT.KINDS[ _g ].in_section ) {
                _grouped_count++;
            }
        }
        TEST.ASSERT.equal( _sections.length, ADJUSTMENT.KINDS.length - _grouped_count + 2, "L'onglet devrait rendre une section par catégorie non groupée (" + ( ADJUSTMENT.KINDS.length - _grouped_count ) + ") + Règles alternatives + Effets activables, obtenu : " + _sections.length );
        // La partie Compétences est unique et contient deux sous-parties
        let _mastery_section            = _pane.querySelector( ".adjustments-section[data-kind='mastery']" );
        TEST.ASSERT.notNull( _mastery_section, "La section Compétences devrait etre rendue" );
        if ( _mastery_section ) {
            let _parts                  = _mastery_section.querySelectorAll( ".adjustments-subsection" );
            TEST.ASSERT.equal( _parts.length, 2, "La partie Compétences devrait contenir deux sous-parties (Ajout, Bonus), obtenu : " + _parts.length );
            let _part_labels            = [];
            for ( let _p = 0, _size_p = _parts.length; _p < _size_p; _p++ ) {
                _part_labels.push( _parts[ _p ].querySelector( ".adjustments-part-title" ).textContent );
            }
            TEST.ASSERT.equal( _part_labels.join( "|" ), "Ajout|Bonus", "Les sous-parties de Compétences devraient être Ajout puis Bonus, obtenu : " + _part_labels.join( "|" ) );
        }
        for ( let _i = 0, _size_i = ADJUSTMENT.KINDS.length; _i < _size_i; _i++ ) {
            let _kind_data              = ADJUSTMENT.KINDS[ _i ];
            // Un kind groupé (ou partie d'une section groupée) se teste sur sa
            // sous-partie, les autres sur leur section
            let _has_parts              = false;
            for ( let _p = 0, _size_p = ADJUSTMENT.KINDS.length; _p < _size_p; _p++ ) {
                if ( ADJUSTMENT.KINDS[ _p ].in_section === _kind_data.key ) {
                    _has_parts = true;
                }
            }
            let _is_part                = _kind_data.in_section || _has_parts;
            let _section                = _is_part
                ? ( _pane.querySelector( ".adjustments-subsection[data-kind='" + _kind_data.key + "']" ) || _pane.querySelector( ".adjustments-section[data-kind='" + _kind_data.key + "']" ) )
                : _pane.querySelector( ".adjustments-section[data-kind='" + _kind_data.key + "']" );
            TEST.ASSERT.notNull( _section, "La section " + _kind_data.key + " devrait etre rendue" );
            if ( !_section ) {
                continue;
            }
            let _expected_title         = _section.classList.contains( "adjustments-subsection" ) ? _kind_data.part_label : _kind_data.label;
            let _title_el               = _section.querySelector( ".adjustments-section-title" ) || _section.querySelector( ".adjustments-part-title" );
            TEST.ASSERT.equal( _title_el.textContent, _expected_title, "Le titre de " + _kind_data.key + " devrait afficher " + _expected_title + ", obtenu : " + _title_el.textContent );
            // La valeur se choisit dans un sélecteur quand une liste existe,
            // en champ libre sinon ; l'explication reste toujours libre
            // (les requêtes excluent le sélecteur de niveau, marqué --level)
            let _expected_selectors     = ( _kind_data.value_picker === "input" ) ? 0 : ( _kind_data.value_picker === "mastery" ? 2 : ( _kind_data.value_picker === "attack" ? 2 : 1 ) );
            TEST.ASSERT.equal( _section.querySelectorAll( ".single-select-container:not(.single-select-container--level)" ).length, _expected_selectors, "La section " + _kind_data.key + " devrait porter " + _expected_selectors + " sélecteur(s) de valeur, obtenu : " + _section.querySelectorAll( ".single-select-container:not(.single-select-container--level)" ).length );
            let _expected_inputs        = ( _kind_data.value_picker === "input" ) ? 2 : ( ( _kind_data.value_picker === "speed" || _kind_data.value_picker === "skill_bonus" ) ? 2 : ( _kind_data.value_picker === "attack" ? 3 : 1 ) );
            TEST.ASSERT.equal( _section.querySelectorAll( ".adjustments-add-input" ).length, _expected_inputs, "La section " + _kind_data.key + " devrait porter " + _expected_inputs + " champ(s) libre(s), obtenu : " + _section.querySelectorAll( ".adjustments-add-input" ).length );
            TEST.ASSERT.notNull( _section.querySelector( ".adjustments-add-button" ), "La section " + _kind_data.key + " devrait porter son bouton d'ajout" );
            let _level_select           = _section.querySelector( '.adjustments-add-row [data-name="adjustment-level"] .single-select-container' );
            TEST.ASSERT.notNull( _level_select, "La ligne d'ajout de " + _kind_data.key + " devrait porter le sélecteur de niveau" );
            let _level_label            = _level_select ? _level_select.querySelector( ".single-select-selector-label" ) : null;
            TEST.ASSERT.equal( _level_label ? _level_label.textContent : null, "Niveau 1", "Le niveau de déclenchement par défaut affiche « Niveau 1 », obtenu : " + ( _level_label && _level_label.textContent ) );
            TEST.ASSERT.equal( _level_select ? _level_select.querySelectorAll( ".single-select-option" ).length : 0, 1 + ADJUSTMENT.LEVEL_MAX, "Le sélecteur de niveau propose l'option vide + les niveaux 1.." + ADJUSTMENT.LEVEL_MAX + ", obtenu : " + ( _level_select ? _level_select.querySelectorAll( ".single-select-option" ).length : 0 ) );
        }
        // Les sélecteurs portent les listes du domaine
        let _known_languages_count         = RACES.getKnownLanguages().length;
        let _language_options              = _pane.querySelectorAll( ".adjustments-section[data-kind='language'] .single-select-option:not(.single-select-option--level)" );
        TEST.ASSERT.equal( _language_options.length, 1 + _known_languages_count, "Le sélecteur de langues devrait proposer l'option vide + les langues connues des donnees, obtenu : " + _language_options.length );
        let _feat_options               = _pane.querySelectorAll( ".adjustments-section[data-kind='feat'] .single-select-option:not(.single-select-option--level)" );
        TEST.ASSERT.equal( _feat_options.length, 1 + DON.getKnownFeats().length, "Le sélecteur de dons devrait proposer l'option vide + les dons connus, obtenu : " + _feat_options.length );
        let _speed_options               = _pane.querySelectorAll( ".adjustments-section[data-kind='speed'] .single-select-option:not(.single-select-option--level)" );
        TEST.ASSERT.equal( _speed_options.length, 1 + ADJUSTMENT.SPEED_MODES.length, "Le sélecteur de vitesse devrait proposer l'option vide + les modes, obtenu : " + _speed_options.length );
        let _lore_options                = _pane.querySelectorAll( ".adjustments-section[data-kind='lore'] .single-select-option:not(.single-select-option--level)" );
        TEST.ASSERT.equal( _lore_options.length, 1 + HISTORICS.getKnownLores().length, "Le sélecteur de connaissances devrait proposer l'option vide + les lores connus des historiques, obtenu : " + _lore_options.length );
        // Tout sélecteur porte sa ligne de filtre (pattern shinken-list)
        let _filter_input                = _pane.querySelector( ".adjustments-section[data-kind='language'] .single-select-filter:not(.single-select-filter--level)" );
        TEST.ASSERT.notNull( _filter_input, "La liste ouverte du sélecteur de langues devrait porter sa ligne de filtre" );
        if ( !_filter_input ) {
            return;
        }
        _filter_input.value               = "dracon";
        COMPONENT.SingleSelectFromData.filterOptions( { target: _filter_input } );
        let _all_options                  = _pane.querySelectorAll( ".adjustments-section[data-kind='language'] .single-select-option:not(.single-select-option--level)" );
        let _visible_count                = 0;
        for ( let _i = 0, _size_i = _all_options.length; _i < _size_i; _i++ ) {
            if ( getComputedStyle( _all_options[ _i ] ).display !== "none" ) {
                _visible_count++;
            }
        }
        let _expected_matching            = 1;
        for ( let _i = 0, _size_i = _known_languages_count; _i < _size_i; _i++ ) {
            if ( RACES.getKnownLanguages()[ _i ].name.toLowerCase().indexOf( "dracon" ) !== -1 ) {
                _expected_matching++;
            }
        }
        TEST.ASSERT.equal( _visible_count, _expected_matching, "Le filtre 'dracon' ne devrait laisser visibles que l'option vide + les langues matchant, obtenu : " + _visible_count );
        _filter_input.value               = "";
        COMPONENT.SingleSelectFromData.filterOptions( { target: _filter_input } );
        let _visible_after_clear          = 0;
        for ( let _i = 0, _size_i = _all_options.length; _i < _size_i; _i++ ) {
            if ( getComputedStyle( _all_options[ _i ] ).display !== "none" ) {
                _visible_after_clear++;
            }
        }
        TEST.ASSERT.equal( _visible_after_clear, _all_options.length, "Vider le filtre devrait réafficher toutes les options, obtenu : " + _visible_after_clear + " sur " + _all_options.length );
        // L'ouverture du sélecteur pose le focus sur la ligne de filtre :
        // le clavier pilote la liste dès le clic sur le header
        let _selector_header          = _pane.querySelector( ".adjustments-section[data-kind='language'] .single-select-selector:not(.single-select-selector--level)" );
        TEST.ASSERT.notNull( _selector_header, "Pre-condition : header du sélecteur de langues rendu" );
        if ( _selector_header ) {
            _selector_header.click();
            let _selector_container   = _pane.querySelector( ".adjustments-section[data-kind='language'] .single-select-container:not(.single-select-container--level)" );
            TEST.ASSERT.equal( _selector_container.getAttribute( "data-state-selector" ), "1", "Le clic sur le header devrait ouvrir la liste du sélecteur, obtenu : " + _selector_container.getAttribute( "data-state-selector" ) );
            TEST.ASSERT.ok( document.activeElement && document.activeElement.classList.contains( "single-select-filter" ), "La ligne de filtre devrait prendre le focus à l'ouverture du sélecteur, obtenu : " + ( document.activeElement ? document.activeElement.className : "aucun" ) );
        }
    } );
} );

// Le "?" par option des sélecteurs avec une popup de données derrière (dons,
// divinité, actions) ouvre la bonne popup ; les autres kinds n'en portent pas
function TEST_runningOverlayByUuid( uuid ) {
    let _overlays = document.querySelectorAll( ".popup-overlay[data-current-phase='RUNNING']" );
    for ( let i = 0, _size_i = _overlays.length; i < _size_i; i++ ) {
        if ( _overlays[ i ].getAttribute( "data-popup-uuid" ) === uuid ) {
            return _overlays[ i ];
        }
    }
    return null;
}

TEST.RUNNER.register( "[AJUSTEMENTS] ? par option (dons, divinité, actions) → popup d'info", function () {
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.AdjustmentsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _pane = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
        TEST.ASSERT.notNull( _pane, "Pre-condition : panneau Ajustements rendu" );
        if ( !_pane ) {
            return;
        }
        let _info_kinds = [ "feat", "deity", "action" ];
        let _first      = {};
        for ( let k = 0, _size_k = _info_kinds.length; k < _size_k; k++ ) {
            let _kind    = _info_kinds[ k ];
            let _options = _pane.querySelectorAll( ".adjustments-section[data-kind='" + _kind + "'] .single-select-option:not(.single-select-option--level):not([data-value=''])" );
            let _infos   = _pane.querySelectorAll( ".adjustments-section[data-kind='" + _kind + "'] .single-select-option:not(.single-select-option--level):not([data-value='']) .level-up-row-info" );
            TEST.ASSERT.ok( _options.length > 0, "Pre-condition : la section " + _kind + " devrait avoir des options" );
            TEST.ASSERT.equal( _infos.length, _options.length, "La section " + _kind + " devrait porter un ? par option non vide, obtenu : " + _infos.length + " pour " + _options.length + " options" );
            if ( _options.length ) {
                _first[ _kind ] = _options[ 0 ];
            }
        }
        let _no_info = _pane.querySelectorAll( ".adjustments-section[data-kind='language'] .single-select-option:not(.single-select-option--level):not([data-value='']) .level-up-row-info" );
        TEST.ASSERT.equal( _no_info.length, 0, "La section language (pas de popup derrière) ne devrait porter aucun ?, obtenu : " + _no_info.length );
        // Un clic sur le ? de chaque kind
        if ( !_first.feat || !_first.deity || !_first.action ) {
            return;
        }
        _first.feat.querySelector( ".level-up-row-info" ).click();
        _first.deity.querySelector( ".level-up-row-info" ).click();
        _first.action.querySelector( ".level-up-row-info" ).click();
        return TEST.wait();
    } ).then( function () {
        let _pane = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
        // Don : popup feat, catégorie résolue par nom
        let _feat_name     = _pane.querySelector( ".adjustments-section[data-kind='feat'] .single-select-option:not(.single-select-option--level):not([data-value=''])" ).getAttribute( "data-value" );
        let _feat_category = DON.getFeatCategoryByName( _feat_name );
        TEST.ASSERT.notNull( _feat_category, "La catégorie du don devrait se résoudre par son nom [" + _feat_name + "]" );
        if ( _feat_category ) {
            let _feat_uuid    = "feat__" + _feat_category + "__" + _feat_name;
            let _feat_overlay = TEST_runningOverlayByUuid( _feat_uuid );
            TEST.ASSERT.notNull( _feat_overlay, "Le ? du don devrait ouvrir sa popup feat" );
            if ( _feat_overlay ) {
                let _title = _feat_overlay.querySelector( ".popup-title" );
                TEST.ASSERT.equal( _title ? _title.textContent : null, _feat_name, "Le titre de la popup devrait etre le don, obtenu : [" + ( _title ? _title.textContent : "null" ) + "]" );
                CONTROLLER.Main.doActionAfter( "event__popup__close", { "param__popup__uuid": _feat_uuid } );
            }
        }
        // Divinité : popup compendium (uuid résolu par nom)
        let _deity_name     = _pane.querySelector( ".adjustments-section[data-kind='deity'] .single-select-option:not(.single-select-option--level):not([data-value=''])" ).getAttribute( "data-value" );
        let _deity_data     = OBJECT.getDeityInformation( _deity_name );
        let _deity_overlay  = _deity_data ? TEST_runningOverlayByUuid( _deity_data.id ) : null;
        TEST.ASSERT.notNull( _deity_overlay, "Le ? de la divinité devrait ouvrir sa popup compendium" );
        if ( _deity_overlay ) {
            let _title = _deity_overlay.querySelector( ".popup-title" );
            TEST.ASSERT.equal( _title ? _title.textContent : null, _deity_name, "Le titre de la popup devrait etre la divinité, obtenu : [" + ( _title ? _title.textContent : "null" ) + "]" );
            CONTROLLER.Main.doActionAfter( "event__popup__close", { "param__popup__uuid": _deity_data.id } );
        }
        // Action : popup compendium de l'action
        let _action_name    = _pane.querySelector( ".adjustments-section[data-kind='action'] .single-select-option:not(.single-select-option--level):not([data-value=''])" ).getAttribute( "data-value" );
        let _action_data    = OBJECT.getActionInformation( _action_name );
        let _action_overlay = _action_data ? TEST_runningOverlayByUuid( _action_data.id ) : null;
        TEST.ASSERT.notNull( _action_overlay, "Le ? de l'action devrait ouvrir sa popup action" );
        if ( _action_overlay ) {
            let _title = _action_overlay.querySelector( ".popup-title" );
            TEST.ASSERT.equal( _title ? _title.textContent : null, _action_name, "Le titre de la popup devrait etre l'action, obtenu : [" + ( _title ? _title.textContent : "null" ) + "]" );
            CONTROLLER.Main.doActionAfter( "event__popup__close", { "param__popup__uuid": _action_data.id } );
        }
    } );
} );

TEST.RUNNER.register( "[AJUSTEMENTS] bonus de caractéristique par le sélecteur", function () {
    let _character                      = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge" );
    if ( !_character ) {
        return;
    }
    let _pane                           = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
    TEST.ASSERT.notNull( _pane, "Pre-condition : panneau Ajustements ouvert" );
    if ( !_pane ) {
        return;
    }
    let _section                        = _pane.querySelector( ".adjustments-section[data-kind='characteristic_boost']" );
    TEST.ASSERT.notNull( _section, "La section Bonus de caractéristique devrait etre rendue" );
    if ( !_section ) {
        return;
    }
    // Le sélecteur propose les six caractéristiques par leur libellé
    let _options                        = _section.querySelectorAll( ".single-select-option:not(.single-select-option--level)" );
    TEST.ASSERT.equal( _options.length - 1, CHARACTERISTICS.ENUM.length, "Le sélecteur devrait proposer les " + CHARACTERISTICS.ENUM.length + " caractéristiques en plus de l'option vide, obtenu : " + ( _options.length - 1 ) );
    let _force_option                   = _section.querySelector( ".single-select-option:not(.single-select-option--level)[data-value='Force']" );
    TEST.ASSERT.notNull( _force_option, "Le sélecteur devrait proposer Force" );
    if ( !_force_option ) {
        return;
    }
    _force_option.click();
    return TEST.wait().then( function () {
        let _selector_label             = _section.querySelector( ".single-select-selector:not(.single-select-selector--level) .single-select-selector-label" );
        TEST.ASSERT.equal( _selector_label.textContent, "Force", "Le sélecteur devrait afficher Force en attente, obtenu : [" + _selector_label.textContent + "]" );
        let _explanation_input          = _section.querySelector( '[data-name="adjustment-explanation"]' );
        if ( !_explanation_input ) {
            return;
        }
        _explanation_input.value        = "Historique — Acolyte";
        _section.querySelector( ".adjustments-add-button" ).click();
        // L'ajout re-rend l'onglet : la lecture de l'entrée repart du panneau
        // frais, la reference de section est morte
        let _fresh_pane                 = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
        let _entry                      = _fresh_pane.querySelector( ".adjustments-section[data-kind='characteristic_boost'] .adjustments-entry[data-value='Force']" );
        TEST.ASSERT.notNull( _entry, "Le + devrait poser l'entrée Force, le boost du choix libre de l'historique" );
        let _saved                      = _character.getDataToSave();
        TEST.ASSERT.ok( _saved.adjustments && JSON.stringify( _saved.adjustments ).indexOf( "Force" ) !== -1, "La sauvegarde devrait porter le boost Force, obtenu : [" + JSON.stringify( _saved.adjustments ) + "]" );
        // Le retrait rend a la suite son etat : la langues qui suivent
        // attendent un onglet sans reste
        if ( _entry ) {
            _entry.querySelector( ".adjustments-entry-remove" ).click();
            TEST.ASSERT.equal( JSON.stringify( _character.getDataToSave().adjustments ).indexOf( "Force" ), -1, "Le retrait devrait retirer le boost de la sauvegarde" );
        }
    } );
} );

TEST.RUNNER.register( "[AJUSTEMENTS] ajout langue = entrée + save + affichage Général, retrait = disparition", function () {
    let _character                      = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge" );
    if ( !_character ) {
        return;
    }
    let _pane                           = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
    TEST.ASSERT.notNull( _pane, "Pre-condition : panneau Ajustements ouvert" );
    if ( !_pane ) {
        return;
    }
    let _section                        = _pane.querySelector( ".adjustments-section[data-kind='language']" );
    TEST.ASSERT.notNull( _section, "Pre-condition : section Langues rendue" );
    if ( !_section ) {
        return;
    }
    // Le parcours réel : choisir dans le sélecteur une langue CONNUE des
    // donnees (la premiere hors langues de base d'Elfe), le choix attend le
    // +, remplir l'explication libre, puis cliquer le bouton
    let _base_languages                 = _character.getRace().language;
    let _target_language                = null;
    let _known_languages                = RACES.getKnownLanguages();
    for ( let _i = 0, _size_i = _known_languages.length; _i < _size_i; _i++ ) {
        if ( _base_languages.indexOf( _known_languages[ _i ].name ) === -1 ) {
            _target_language            = _known_languages[ _i ].name;
            break;
        }
    }
    TEST.ASSERT.notNull( _target_language, "Les donnees devraient proposer une langue connue hors base d'Elfe" );
    if ( !_target_language ) {
        return;
    }
    let _language_option                = _section.querySelector( ".single-select-option:not(.single-select-option--level)[data-value='" + _target_language + "']" );
    TEST.ASSERT.notNull( _language_option, "Le sélecteur de langues devrait proposer " + _target_language + " (langue connue des donnees)" );
    if ( !_language_option ) {
        return;
    }
    _language_option.click();
    return TEST.wait().then( function () {
        let _selector_label             = _section.querySelector( ".single-select-selector:not(.single-select-selector--level) .single-select-selector-label" );
        TEST.ASSERT.equal( _selector_label.textContent, _target_language, "Le sélecteur devrait afficher le choix en attente, obtenu : [" + _selector_label.textContent + "]" );
        let _explanation_input          = _section.querySelector( '[data-name="adjustment-explanation"]' );
        TEST.ASSERT.notNull( _explanation_input, "La section Langues devrait porter son champ d'explication libre" );
        if ( !_explanation_input ) {
            return;
        }
        _explanation_input.value        = "Épreuve du pont";
        _section.querySelector( ".adjustments-add-button" ).click();
        return TEST.wait().then( function () {
        let _section_after              = _pane.querySelector( ".adjustments-section[data-kind='language']" );
        let _entry                      = _section_after ? _section_after.querySelector( ".adjustments-entry[data-value='" + _target_language + "']" ) : null;
        TEST.ASSERT.notNull( _entry, "La langue ajoutée devrait etre rendue dans sa section" );
        if ( !_entry ) {
            return;
        }
        let _entry_explanation           = _entry.querySelector( ".adjustments-entry-explanation" );
        TEST.ASSERT.equal( _entry_explanation.value, "Épreuve du pont", "L'entrée devrait porter son explication libre (input de l'entrée), obtenu : [" + _entry_explanation.value + "]" );
        let _saved                      = _character.getDataToSave();
        TEST.ASSERT.isArray( _saved.adjustments, "La sauvegarde devrait contenir adjustments" );
        if ( !_saved.adjustments ) {
            return;
        }
        TEST.ASSERT.ok( _saved.adjustments.length === 1 && _saved.adjustments[ 0 ].kind === "language" && _saved.adjustments[ 0 ].value === _target_language && _saved.adjustments[ 0 ].explanation === "Épreuve du pont", "L'ajustement devrait etre sauvegardé (kind, value, explanation), obtenu : " + JSON.stringify( _saved.adjustments ) );
        // La zone du Général consomme l'ajustement, en lecture seule
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.GeneralWindow.NAME ).then( function () {
            return TEST.wait();
        } ).then( function () {
            let _general_pane           = document.querySelector( ".property-tab-pane[data-name='" + CHARACTER.GeneralWindow.NAME + "']" );
            TEST.ASSERT.notNull( _general_pane, "Pre-condition : panneau Général ouvert" );
            if ( !_general_pane ) {
                return;
            }
            let _language_entry         = TEST_ancestryInfoEntry( _general_pane, _target_language );
            TEST.ASSERT.notNull( _language_entry, "La langue ajoutée dans Ajustements devrait etre affichée dans la liste Langues du Général" );
            if ( _language_entry ) {
                TEST.ASSERT.isNull( _language_entry.querySelector( ".ancestry-list-remove" ), "L'entrée du Général ne devrait pas etre retirable (lecture seule), obtenu : bouton rendu" );
            }
            TEST.ASSERT.notNull( TEST_ancestryInfoEntry( _general_pane, "Commun" ), "Les langues de base devraient rester affichées" );
            return TEST.clickTab( ".character-sheet-windows", CHARACTER.AdjustmentsWindow.NAME );
        } ).then( function () {
            return TEST.wait();
        } ).then( function () {
            let _entry_to_remove        = _pane.querySelector( ".adjustments-section[data-kind='language'] .adjustments-entry[data-value='" + _target_language + "'] .adjustments-entry-remove" );
            TEST.ASSERT.notNull( _entry_to_remove, "Pre-condition : bouton de retrait de la langue rendu" );
            if ( !_entry_to_remove ) {
                return;
            }
            _entry_to_remove.click();
            return TEST.wait();
        } ).then( function () {
            TEST.ASSERT.isNull( _pane.querySelector( ".adjustments-section[data-kind='language'] .adjustments-entry[data-value='" + _target_language + "']" ), "L'entrée devrait etre retiree apres le clic sur son bouton de retrait" );
            TEST.ASSERT.equal( _character.getAdjustments().getValuesByKind( "language" ).length, 0, "Le retrait devrait vider les ajustements de langue, obtenu : " + _character.getAdjustments().getValuesByKind( "language" ).length );
            // Entrée sur le filtre avec nom EXACT : la valeur se pose en
            // attente sur le sélecteur, l'Entrée ne crée RIEN (le + seul
            // crée), l'explication s'écrit entre les deux
            let _enter_section            = _pane.querySelector( ".adjustments-section[data-kind='language']" );
            let _enter_filter             = _enter_section.querySelector( ".single-select-filter:not(.single-select-filter--level)" );
            _enter_filter.value           = _target_language;
            _enter_filter.dispatchEvent( new KeyboardEvent( "keydown", { "key": "Enter" } ) );
            return TEST.wait().then( function () {
                let _entered_section      = _pane.querySelector( ".adjustments-section[data-kind='language']" );
                TEST.ASSERT.isNull( _entered_section.querySelector( ".adjustments-entry[data-value='" + _target_language + "']" ), "L'Entrée sur le filtre ne devrait pas creer l'entree : seul le bouton + cree, obtenu : entree rendue" );
                TEST.ASSERT.equal( _entered_section.querySelector( ".single-select-selector:not(.single-select-selector--level) .single-select-selector-label" ).textContent, _target_language, "Le sélecteur devrait afficher la langue exacte validée par l'Entrée (valeur en attente), obtenu : [" + _entered_section.querySelector( ".single-select-selector:not(.single-select-selector--level) .single-select-selector-label" ).textContent + "]" );
                let _enter_explanation     = _entered_section.querySelector( '[data-name="adjustment-explanation"]' );
                _enter_explanation.value   = "Manuel de campagne";
                _entered_section.querySelector( ".adjustments-add-button" ).click();
                return TEST.wait();
            } ).then( function () {
                let _entered_section      = _pane.querySelector( ".adjustments-section[data-kind='language']" );
                let _entered_entry        = _entered_section.querySelector( ".adjustments-entry[data-value='" + _target_language + "']" );
                TEST.ASSERT.notNull( _entered_entry, "Le + devrait creer l'entree validée par l'Entrée" );
                if ( _entered_entry ) {
                    let _entered_explanation = _entered_entry.querySelector( ".adjustments-entry-explanation" );
                    TEST.ASSERT.equal( _entered_explanation.value, "Manuel de campagne", "L'entree validée par Entrée devrait porter son explication libre, obtenu : [" + _entered_explanation.value + "]" );
                }
                TEST.ASSERT.ok( _character.getAdjustments().getValuesByKind( "language" ).length === 1, "L'Entrée puis le + devraient creer l'ajustement, obtenu : " + _character.getAdjustments().getValuesByKind( "language" ).length );
                // L'explication reste modifiable sur l'entrée créée
                let _edited_explanation   = _entered_section.querySelector( ".adjustments-entry[data-value='" + _target_language + "'] .adjustments-entry-explanation" );
                _edited_explanation.value = "Erratum du pont";
                _edited_explanation.dispatchEvent( new Event( "change" ) );
                TEST.ASSERT.equal( _character.getAdjustments().getContentByUUID( "language__" + _target_language ).explanation, "Erratum du pont", "L'explication de l'entrée devrait etre modifiable après creation, obtenu : " + _character.getAdjustments().getContentByUUID( "language__" + _target_language ).explanation );
                // Entrée avec un nom INCONNU : le texte du filtre devient la
                // valeur en attente, le + la crée comme si elle existait
                let _unknown_section      = _pane.querySelector( ".adjustments-section[data-kind='language']" );
                let _unknown_filter       = _unknown_section.querySelector( ".single-select-filter:not(.single-select-filter--level)" );
                _unknown_filter.value     = "Quenya";
                _unknown_filter.dispatchEvent( new KeyboardEvent( "keydown", { "key": "Enter" } ) );
                return TEST.wait();
            } ).then( function () {
                let _unknown_section      = _pane.querySelector( ".adjustments-section[data-kind='language']" );
                TEST.ASSERT.isNull( _unknown_section.querySelector( ".adjustments-entry[data-value='Quenya']" ), "L'Entrée sur nom inconnu ne devrait pas creer l'entree non plus, obtenu : entree rendue" );
                TEST.ASSERT.equal( _unknown_section.querySelector( ".single-select-selector:not(.single-select-selector--level) .single-select-selector-label" ).textContent, "Quenya", "Le sélecteur devrait afficher le nom inconnu comme valeur en attente, obtenu : [" + _unknown_section.querySelector( ".single-select-selector:not(.single-select-selector--level) .single-select-selector-label" ).textContent + "]" );
                let _unknown_add_explanation = _unknown_section.querySelector( '[data-name="adjustment-explanation"]' );
                _unknown_add_explanation.value = "Langue maison";
                _unknown_section.querySelector( ".adjustments-add-button" ).click();
                return TEST.wait();
            } ).then( function () {
                let _unknown_entry        = _pane.querySelector( ".adjustments-section[data-kind='language'] .adjustments-entry[data-value='Quenya']" );
                TEST.ASSERT.notNull( _unknown_entry, "Le + devrait creer l'entree de la valeur inconnue (comme si elle existait)" );
                if ( _unknown_entry ) {
                    let _unknown_explanation = _unknown_entry.querySelector( ".adjustments-entry-explanation" );
                    TEST.ASSERT.equal( _unknown_explanation.value, "Langue maison", "L'entree inconnue devrait porter son explication, obtenu : [" + _unknown_explanation.value + "]" );
                }
                // nettoyage pour le test SAVE (aucun ajustement) : le re-rendu
                // invalide les elements captures, un retrait par pas de temps
                let _remove_1            = _pane.querySelector( ".adjustments-section[data-kind='language'] .adjustments-entry[data-value='" + _target_language + "'] .adjustments-entry-remove" );
                if ( _remove_1 ) {
                    _remove_1.click();
                }
                return TEST.wait().then( function () {
                    let _remove_2        = _pane.querySelector( ".adjustments-section[data-kind='language'] .adjustments-entry[data-value='Quenya'] .adjustments-entry-remove" );
                    if ( _remove_2 ) {
                        _remove_2.click();
                    }
                    return TEST.wait();
                } ).then( function () {
                    TEST.ASSERT.equal( _character.getAdjustments().getSize(), 0, "Nettoyage : aucun ajustement ne devrait rester pour le test suivant, obtenu : " + _character.getAdjustments().getSize() );
                } );
            } );
            } );
        } );
    } );
} );

TEST.RUNNER.register( "[AJUSTEMENTS] ajout connaissance (lore) = entrée + affichage Général, retrait = disparition", function () {
    let _character                      = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge" );
    if ( !_character ) {
        return;
    }
    // Le lore cible est calculé des données (historique Criminel -> Pègre)
    let _target_lore                    = null;
    let _known_lores                    = HISTORICS.getKnownLores();
    for ( let _i = 0, _size_i = _known_lores.length; _i < _size_i; _i++ ) {
        if ( _known_lores[ _i ].name.toLowerCase().indexOf( "pègre" ) !== -1 ) {
            _target_lore                = _known_lores[ _i ].name;
            break;
        }
    }
    TEST.ASSERT.notNull( _target_lore, "Les données devraient proposer un lore de la Pègre, obtenu : " + JSON.stringify( _known_lores.slice( 0, 5 ) ) );
    if ( !_target_lore ) {
        return;
    }
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.AdjustmentsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _pane                       = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
        let _section                    = _pane.querySelector( ".adjustments-section[data-kind='lore']" );
        TEST.ASSERT.notNull( _section, "La section Connaissances devrait etre rendue" );
        if ( !_section ) {
            return;
        }
        let _option                     = _section.querySelector( ".single-select-option:not(.single-select-option--level)[data-value='" + _target_lore + "']" );
        TEST.ASSERT.notNull( _option, "Le sélecteur de connaissances devrait proposer " + _target_lore );
        if ( !_option ) {
            return;
        }
        _option.click();
        return TEST.wait().then( function () {
            _section.querySelector( '[data-name="adjustment-explanation"]' ).value = "Historique Criminel";
            _section.querySelector( ".adjustments-add-button" ).click();
            return TEST.wait();
        } ).then( function () {
            let _fresh_pane             = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
            let _entry                  = _fresh_pane.querySelector( ".adjustments-section[data-kind='lore'] .adjustments-entry[data-value='" + _target_lore + "']" );
            TEST.ASSERT.notNull( _entry, "Le lore ajouté devrait etre rendu dans sa section" );
            TEST.ASSERT.ok( _character.getAdjustments().getValuesByKind( "lore" ).indexOf( _target_lore ) !== -1, "Le lore devrait etre dans les ajustements du domaine, obtenu : " + JSON.stringify( _character.getAdjustments().getValuesByKind( "lore" ) ) );
            // La zone ancestry-info du Général affiche la liste Connaissances
            return TEST.clickTab( ".character-sheet-windows", CHARACTER.GeneralWindow.NAME ).then( function () {
                return TEST.wait();
            } ).then( function () {
                let _general_pane       = document.querySelector( ".property-tab-pane[data-name='" + CHARACTER.GeneralWindow.NAME + "']" );
                TEST.ASSERT.notNull( _general_pane, "Pre-condition : panneau Général ouvert" );
                if ( !_general_pane ) {
                    return;
                }
                TEST.ASSERT.notNull( _general_pane.querySelector( ".area-ancestry-info .ancestry-info-property[data-name='lore']" ), "La zone ancestry-info devrait porter la liste Connaissances" );
                TEST.ASSERT.notNull( TEST_ancestryInfoEntry( _general_pane, _target_lore ), "Le lore devrait etre affiché dans la liste Connaissances du Général" );
                return TEST.clickTab( ".character-sheet-windows", CHARACTER.AdjustmentsWindow.NAME );
            } ).then( function () {
                return TEST.wait();
            } ).then( function () {
                let _fresh_pane_2       = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
                let _remove             = _fresh_pane_2.querySelector( ".adjustments-section[data-kind='lore'] .adjustments-entry[data-value='" + _target_lore + "'] .adjustments-entry-remove" );
                TEST.ASSERT.notNull( _remove, "Pre-condition : bouton de retrait du lore rendu" );
                if ( _remove ) {
                    _remove.click();
                }
                return TEST.wait();
            } ).then( function () {
                TEST.ASSERT.equal( _character.getAdjustments().getValuesByKind( "lore" ).length, 0, "Le retrait devrait vider les connaissances (nettoyage pour le test suivant), obtenu : " + _character.getAdjustments().getValuesByKind( "lore" ).length );
            } );
        } );
    } );
} );

TEST.RUNNER.register( "[AJUSTEMENTS] maîtrise manuelle = compétence + rang choisis, valeur assemblée, retrait", function () {
    let _character                      = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge" );
    if ( !_character ) {
        return;
    }
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.AdjustmentsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _pane                       = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
        let _section                    = _pane.querySelector( ".adjustments-subsection[data-kind='mastery']" );
        TEST.ASSERT.notNull( _section, "La sous-partie Ajout de la section Compétences devrait etre rendue" );
        if ( !_section ) {
            return;
        }
        let _containers                 = _section.querySelectorAll( ".single-select-container:not(.single-select-container--level)" );
        TEST.ASSERT.equal( _containers.length, 2, "La section Compétences devrait porter deux sélecteurs (compétence + rang), obtenu : " + _containers.length );
        TEST.ASSERT.equal( _section.querySelectorAll( ".single-select-option:not(.single-select-option--level)" ).length, 1 + 17 + MASTERY.MANUAL_DEFENSE_SLOTS.length + 1 + ADJUSTMENT.MASTERY_RANKS.length, "Les deux sélecteurs devraient proposer option vide + 17 compétences + les défenses + option vide + les rangs, obtenu : " + _section.querySelectorAll( ".single-select-option:not(.single-select-option--level)" ).length );
        let _skill_option               = _containers[ 0 ].querySelector( ".single-select-option:not(.single-select-option--level)[data-value='Arcanes']" );
        let _rank_option                = _containers[ 1 ].querySelector( ".single-select-option:not(.single-select-option--level)[data-value='Expert (E)']" );
        TEST.ASSERT.notNull( _skill_option, "Le sélecteur de compétence devrait proposer Arcanes" );
        TEST.ASSERT.notNull( _rank_option, "Le sélecteur de rang devrait proposer Expert (E), options : " + ( _containers[ 1 ] ? _containers[ 1 ].textContent.slice( 0, 120 ) : "aucun" ) );
        if ( !_skill_option || !_rank_option ) {
            return;
        }
        _skill_option.click();
        return TEST.wait().then( function () {
            _rank_option.click();
            return TEST.wait();
        } ).then( function () {
            let _fresh_section          = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "'] .adjustments-subsection[data-kind='mastery']" );
            _fresh_section.querySelector( '[data-name="adjustment-explanation"]' ).value = "Don de classe";
            _fresh_section.querySelector( ".adjustments-add-button" ).click();
            return TEST.wait();
        } ).then( function () {
            let _fresh2                 = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
            let _entry                  = _fresh2.querySelector( ".adjustments-section[data-kind='mastery'] .adjustments-entry[data-value='Arcanes — Expert (E)']" );
            TEST.ASSERT.notNull( _entry, "L'entrée devrait porter la valeur assemblée 'Arcanes — Expert (E)', obtained : " + ( _fresh2.querySelector( ".adjustments-section[data-kind='mastery'] .adjustments-entry" ) ? _fresh2.querySelector( ".adjustments-section[data-kind='mastery'] .adjustments-entry" ).getAttribute( "data-value" ) : "aucune entrée" ) );
            TEST.ASSERT.ok( _character.getAdjustments().getValuesByKind( "mastery" ).indexOf( "Arcanes — Expert (E)" ) !== -1, "La valeur assemblée devrait etre dans les ajustements du domaine, obtenu : " + JSON.stringify( _character.getAdjustments().getValuesByKind( "mastery" ) ) );
            // L'ajustement de compétence alimente la collecte des rangs :
            // la maitrise posée a la main vit au même titre qu'une maitrise de classe
            let _arcana_slot            = MASTERY.getSkillSlot( "Arcanes" );
            TEST.ASSERT.equal( _character.getMasteries().getFinalRank( _character, _arcana_slot ), "E", "La compétence posée en Ajustements devrait porter son rang dans l'agrégation, obtenu : " + _character.getMasteries().getFinalRank( _character, _arcana_slot ) );
            let _arcana_sources         = _character.getMasteries().getDataBySlot( _character )[ _arcana_slot ];
            TEST.ASSERT.ok( _arcana_sources && _arcana_sources.sources.indexOf( "Don de classe" ) !== -1, "La source de la maitrise manuelle devrait porter l'explication de l'ajustement, obtenu : " + JSON.stringify( _arcana_sources ) );
            let _saved                  = _character.getDataToSave();
            TEST.ASSERT.ok( _saved.adjustments && _saved.adjustments.some( function ( a ) { return a.kind === "mastery" && a.value === "Arcanes — Expert (E)"; } ), "Le save devrait porter la maîtrise assemblée, obtenu : " + JSON.stringify( _saved.adjustments ) );
            // Après un ajout, les sélecteurs repartent sur leur option vide
            // (le re-render synchrone ne doit pas hériter de la valeur en
            // attente) : un second + sans re-pick ne doit rien créer
            let _fresh_sub              = _fresh2.querySelector( ".adjustments-subsection[data-kind='mastery']" );
            let _headers                = _fresh_sub.querySelectorAll( ".single-select-container:not(.single-select-container--level) .single-select-selector:not(.single-select-selector--level) .single-select-selector-label" );
            TEST.ASSERT.equal( _headers.length, 2, "Deux sélecteurs devraient être rendus (compétence + rang), obtenu : " + _headers.length );
            for ( let _h = 0, _size_h = _headers.length; _h < _size_h; _h++ ) {
                TEST.ASSERT.equal( _headers[ _h ].textContent, "--", "Le header du sélecteur #" + _h + " devrait revenir à '--' après l'ajout, obtenu : [" + _headers[ _h ].textContent + "]" );
            }
            _fresh_sub.querySelector( ".adjustments-add-button" ).click();
            return TEST.wait().then( function () {
                TEST.ASSERT.equal( _character.getAdjustments().getValuesByKind( "mastery" ).length, 1, "Un second + sans re-pick ne devrait rien créer (1 entrée attendue), obtenu : " + _character.getAdjustments().getValuesByKind( "mastery" ).length );
                let _remove             = _fresh2.querySelector( ".adjustments-section[data-kind='mastery'] .adjustments-entry[data-value='Arcanes — Expert (E)'] .adjustments-entry-remove" );
                if ( _remove ) {
                    _remove.click();
                }
                return TEST.wait();
            } );
        } ).then( function () {
            TEST.ASSERT.equal( _character.getAdjustments().getValuesByKind( "mastery" ).length, 0, "Nettoyage : aucune maîtrise ne devrait rester pour le test suivant, obtenu : " + _character.getAdjustments().getValuesByKind( "mastery" ).length );
        } );
    } );
} );

TEST.RUNNER.register( "[AJUSTEMENTS] maîtrise de défense manuelle = « Défense sans armure » alimente la CA", function () {
    let _character                      = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge" );
    if ( !_character ) {
        return;
    }
    TEST.ASSERT.isNull( _character.getMasteries().getFinalRank( _character, "defense__unarmored" ), "Pré-condition : aucun rang defense__unarmored, obtenu : " + _character.getMasteries().getFinalRank( _character, "defense__unarmored" ) );
    let _dex_mod                        = _character.getCharacteristics().getContentByUUID( CHARACTERISTICS.DEX.key ).getModifierValue();
    let _ca_before                      = _character.getCombat().getArmorClassData( _character ).value;
    TEST.ASSERT.equal( _ca_before, COMBAT.BASE_ARMOR_CLASS + _dex_mod, "Pré-condition : CA sans rang = base + Dexité, obtenu : " + _ca_before );
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.AdjustmentsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _section                    = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "'] .adjustments-subsection[data-kind='mastery']" );
        let _containers                 = _section.querySelectorAll( ".single-select-container:not(.single-select-container--level)" );
        let _defense_option             = _containers[ 0 ].querySelector( ".single-select-option:not(.single-select-option--level)[data-value='Défense sans armure']" );
        TEST.ASSERT.notNull( _defense_option, "Le sélecteur de maîtrise devrait proposer « Défense sans armure »" );
        if ( !_defense_option ) {
            return;
        }
        _defense_option.click();
        return TEST.wait();
    } ).then( function () {
        let _section                    = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "'] .adjustments-subsection[data-kind='mastery']" );
        let _containers                 = _section.querySelectorAll( ".single-select-container:not(.single-select-container--level)" );
        TEST.ASSERT.isNull( _section.querySelector( ".adjustments-mastery-qualifier .single-select-container" ), "Une défense ne porte pas de sous-sélecteur de type (Artisanat/Connaissance)" );
        _containers[ 1 ].querySelector( ".single-select-option:not(.single-select-option--level)[data-value='Qualifié (Q)']" ).click();
        return TEST.wait();
    } ).then( function () {
        let _section                    = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "'] .adjustments-subsection[data-kind='mastery']" );
        _section.querySelector( '[data-name="adjustment-explanation"]' ).value = "Don de l'objet";
        _section.querySelector( ".adjustments-add-button" ).click();
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.equal( _character.getMasteries().getFinalRank( _character, "defense__unarmored" ), "Q", "La défense posée en Ajustements devrait porter le rang Q dans l'agrégation, obtenu : " + _character.getMasteries().getFinalRank( _character, "defense__unarmored" ) );
        let _sources                    = _character.getMasteries().getDataBySlot( _character )[ "defense__unarmored" ];
        TEST.ASSERT.ok( _sources && _sources.sources.indexOf( "Don de l'objet" ) !== -1, "La source de la défense manuelle devrait porter l'explication, obtenu : " + JSON.stringify( _sources ) );
        let _ca_expected                = COMBAT.BASE_ARMOR_CLASS + _dex_mod + 2 + _character.getLevel();
        TEST.ASSERT.equal( _character.getCombat().getArmorClassData( _character ).value, _ca_expected, "CA = base + Dexité + rang Q (2) + niveau, obtenu : " + _character.getCombat().getArmorClassData( _character ).value );
        let _saved                      = _character.getDataToSave();
        TEST.ASSERT.ok( _saved.adjustments && _saved.adjustments.some( function ( a ) { return a.kind === "mastery" && a.value === "Défense sans armure — Qualifié (Q)"; } ), "Le save devrait porter la défense assemblée, obtenu : " + JSON.stringify( _saved.adjustments ) );
        let _reloaded                    = new CHARACTER.Current();
        _reloaded.updateData( _saved );
        TEST.ASSERT.equal( _reloaded.getMasteries().getFinalRank( _reloaded, "defense__unarmored" ), "Q", "save → load : le rang Q de la défense est relu, obtenu : " + _reloaded.getMasteries().getFinalRank( _reloaded, "defense__unarmored" ) );
        CONTROLLER.Character.doActionAfter( "event__adjustment__remove", { "param__adjustment__kind": "mastery", "param__adjustment__value": "Défense sans armure — Qualifié (Q)" } );
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.isNull( _character.getMasteries().getFinalRank( _character, "defense__unarmored" ), "Nettoyage : le rang de défense devrait être retiré" );
        TEST.ASSERT.equal( _character.getCombat().getArmorClassData( _character ).value, _ca_before, "Nettoyage : la CA revient à sa valeur d'avant, obtenu : " + _character.getCombat().getArmorClassData( _character ).value );
    } );
} );

TEST.RUNNER.register( "[AJUSTEMENTS] bonus de compétence = sélecteur + champ bonus, colonne Bonus en Progression", function () {
    let _character                      = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge" );
    if ( !_character ) {
        return;
    }
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.AdjustmentsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _pane                       = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
        let _section                    = _pane.querySelector( ".adjustments-subsection[data-kind='skill_bonus']" );
        TEST.ASSERT.notNull( _section, "La section Bonus de compétence devrait etre rendue" );
        if ( !_section ) {
            return;
        }
        let _container                  = _section.querySelector( ".single-select-container:not(.single-select-container--level)" );
        TEST.ASSERT.notNull( _container, "La section devrait porter son sélecteur de compétence" );
        TEST.ASSERT.equal( _section.querySelectorAll( ".single-select-option:not(.single-select-option--level)" ).length, 1 + 17, "Le sélecteur devrait proposer option vide + les 17 compétences, obtenu : " + _section.querySelectorAll( ".single-select-option:not(.single-select-option--level)" ).length );
        let _bonus_input                = _section.querySelector( '[data-name="adjustment-bonus"]' );
        TEST.ASSERT.notNull( _bonus_input, "La ligne d'ajout devrait porter le champ bonus (placeholder +2)" );
        if ( !_container || !_bonus_input ) {
            return;
        }
        let _skill_option               = _container.querySelector( ".single-select-option:not(.single-select-option--level)[data-value='Arcanes']" );
        TEST.ASSERT.notNull( _skill_option, "Le sélecteur devrait proposer Arcanes" );
        if ( !_skill_option ) {
            return;
        }
        _skill_option.click();
        return TEST.wait().then( function () {
            let _fresh_section          = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "'] .adjustments-subsection[data-kind='skill_bonus']" );
            _fresh_section.querySelector( '[data-name="adjustment-bonus"]' ).value = "+2";
            _fresh_section.querySelector( '[data-name="adjustment-explanation"]' ).value = "Anneau de protection (objet)";
            _fresh_section.querySelector( ".adjustments-add-button" ).click();
            return TEST.wait();
        } ).then( function () {
            let _fresh2                 = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
            let _entry                  = _fresh2.querySelector( ".adjustments-subsection[data-kind='skill_bonus'] .adjustments-entry[data-value='Arcanes — +2']" );
            TEST.ASSERT.notNull( _entry, "L'entrée devrait porter la valeur assemblée 'Arcanes — +2', obtenu : " + ( _fresh2.querySelector( ".adjustments-subsection[data-kind='skill_bonus'] .adjustments-entry" ) ? _fresh2.querySelector( ".adjustments-subsection[data-kind='skill_bonus'] .adjustments-entry" ).getAttribute( "data-value" ) : "aucune entrée" ) );
            TEST.ASSERT.ok( _character.getAdjustments().getValuesByKind( "skill_bonus" ).indexOf( "Arcanes — +2" ) !== -1, "La valeur assemblée devrait etre dans le domaine, obtenu : " + JSON.stringify( _character.getAdjustments().getValuesByKind( "skill_bonus" ) ) );
            let _arcana_slot            = MASTERY.getSkillSlot( "Arcanes" );
            let _bonus                  = _character.getAdjustments().getBonusBySlot( _arcana_slot );
            TEST.ASSERT.equal( _bonus.value, 2, "Le bonus d'Arcanes devrait sommer à +2 dans le domaine, obtenu : " + _bonus.value );
            TEST.ASSERT.ok( _bonus.sources.indexOf( "Anneau de protection (objet)" ) !== -1, "La source du bonus devrait porter l'explication, obtenu : " + JSON.stringify( _bonus.sources ) );
            let _saved                  = _character.getDataToSave();
            TEST.ASSERT.ok( _saved.adjustments && _saved.adjustments.some( function ( a ) { return a.kind === "skill_bonus" && a.value === "Arcanes — +2"; } ), "Le save devrait porter le bonus de compétence, obtenu : " + JSON.stringify( _saved.adjustments ) );
            // Le bonus reste en lecture seule : il s'affiche dans la colonne
            // Bonus du tableau Progression, le jet affiché reste le jet brut
            return TEST.clickTab( ".character-sheet-windows", CHARACTER.LevelUpWindow.NAME ).then( function () {
                return TEST.wait();
            } ).then( function () {
                let _table             = document.querySelector( ".property-tab-pane[data-name='" + CHARACTER.LevelUpWindow.NAME + "'] .level-up-jets-table" );
                TEST.ASSERT.notNull( _table, "Le tableau complet devrait être rendu en Progression" );
                if ( !_table ) {
                    return;
                }
                let _arcanes_row       = _table.querySelector( ".saves-row[data-slot='skill__arcana']" );
                TEST.ASSERT.notNull( _arcanes_row, "La ligne Arcanes devrait être rendue dans le tableau" );
                if ( _arcanes_row ) {
                    let _bonus_cell    = _arcanes_row.querySelector( ".saves-cell[data-name='bonus']" );
                    TEST.ASSERT.notNull( _bonus_cell, "La ligne Arcanes devrait porter la colonne Bonus" );
                    if ( _bonus_cell ) {
                        TEST.ASSERT.equal( _bonus_cell.textContent, "+2", "La colonne Bonus d'Arcanes devrait afficher +2, obtenu : " + _bonus_cell.textContent );
                        TEST.ASSERT.ok( _bonus_cell.classList.contains( "has-bonus" ), "La cellule Bonus d'Arcanes devrait porter la classe has-bonus" );
                        TEST.ASSERT.ok( ( _bonus_cell.getAttribute( "title" ) || "" ).indexOf( "Anneau de protection (objet)" ) !== -1, "L'infobulle de la cellule Bonus devrait citer la source, obtenu : " + _bonus_cell.getAttribute( "title" ) );
                    }
                    let _expected_jet  = _character.getMasteries().getRollModifier( _character, { "slot": "skill__arcana", "characteristic": CHARACTERISTICS.INT.key } );
                    TEST.ASSERT.equal( _arcanes_row.querySelector( ".saves-value" ).textContent, "" + _expected_jet, "Le jet affiché devrait rester le jet brut du domaine (sans le +2), obtenu : " + _arcanes_row.querySelector( ".saves-value" ).textContent );
                    let _acrobaties_row = _table.querySelector( ".saves-row[data-slot='skill__acrobatics']" );
                    TEST.ASSERT.equal( _acrobaties_row.querySelector( ".saves-cell[data-name='bonus']" ).textContent, "—", "La colonne Bonus d'Acrobaties devrait rester vide, obtenu : " + _acrobaties_row.querySelector( ".saves-cell[data-name='bonus']" ).textContent );
                }
                // retour sur Ajustements pour le retrait
                return TEST.clickTab( ".character-sheet-windows", CHARACTER.AdjustmentsWindow.NAME ).then( function () {
                    return TEST.wait();
                } );
            } ).then( function () {
                let _remove             = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "'] .adjustments-subsection[data-kind='skill_bonus'] .adjustments-entry[data-value='Arcanes — +2'] .adjustments-entry-remove" );
                TEST.ASSERT.notNull( _remove, "Le bouton de retrait de l'entrée bonus devrait être rendu" );
                if ( _remove ) {
                    _remove.click();
                }
                return TEST.wait();
            } ).then( function () {
                TEST.ASSERT.equal( _character.getAdjustments().getValuesByKind( "skill_bonus" ).length, 0, "Nettoyage : aucun bonus de compétence ne devrait rester, obtenu : " + _character.getAdjustments().getValuesByKind( "skill_bonus" ).length );
            } );
        } );
    } );
} );

TEST.RUNNER.register( "[AJUSTEMENTS][SAVE] save → load = ajustements restaurés", function () {
    let _character                      = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge" );
    if ( !_character ) {
        return;
    }
    let _saved                          = _character.getDataToSave();
    TEST.ASSERT.ok( _saved.adjustments && _saved.adjustments.length === 0, "Pre-condition : aucun ajustement en cours, obtenu : " + JSON.stringify( _saved.adjustments ) );
    let _saved_language                 = RACES.getKnownLanguages()[ 0 ].name;
    _character.getAdjustments().addAdjustment( "sense", "Perception aveugle", "Manuel des sens" );
    _character.getAdjustments().addAdjustment( "language", _saved_language, "Épreuve du pont" );
    _saved                              = _character.getDataToSave();
    let _reloaded                       = new CHARACTER.Current();
    _reloaded.updateData( _saved );
    _reloaded.doActionAfter( "event__data_loaded__done", { "param__current_character__object": _reloaded } );
    let _reloaded_adjustments           = _reloaded.getAdjustments();
    TEST.ASSERT.equal( _reloaded_adjustments.getSize(), 2, "La relecture devrait restaurer les deux ajustements, obtenu : " + _reloaded_adjustments.getSize() );
    TEST.ASSERT.ok( _reloaded_adjustments.getContentByUUID( "sense__Perception aveugle" ) !== null, "Le sens devrait etre restaure par son uuid" );
    TEST.ASSERT.ok( _reloaded_adjustments.getContentByUUID( "language__" + _saved_language ) !== null, "La langue devrait etre restauree par son uuid" );
    let _reloaded_sense                 = _reloaded_adjustments.getContentByUUID( "sense__Perception aveugle" );
    if ( _reloaded_sense ) {
        TEST.ASSERT.equal( _reloaded_sense.explanation, "Manuel des sens", "L'explication libre devrait survivre a la relecture, obtenu : " + _reloaded_sense.explanation );
    }
} );

TEST.RUNNER.register( "[AJUSTEMENTS] maîtrise qualifiée = type révélé par la compétence, valeur composite au +", function () {
    let _character                      = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge" );
    if ( !_character ) {
        return;
    }
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.AdjustmentsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _pane                       = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
        let _section                    = _pane.querySelector( ".adjustments-section[data-kind='mastery']" );
        TEST.ASSERT.notNull( _section, "La section Compétences devrait etre rendue" );
        if ( !_section ) {
            return;
        }
        let _skill_option               = _section.querySelector( ".adjustments-add-row .single-select-option:not(.single-select-option--level)[data-value='Connaissance']" );
        TEST.ASSERT.notNull( _skill_option, "Le sélecteur de compétence devrait proposer Connaissance" );
        if ( !_skill_option ) {
            return;
        }
        TEST.ASSERT.isNull( _section.querySelector( ".adjustments-mastery-qualifier .single-select-container:not(.single-select-container--level)" ), "Aucun sélecteur de type ne devrait exister avant le choix de la compétence" );
        _skill_option.click();
        return TEST.wait().then( function () {
            // Le choix de Connaissance révéle le sélecteur de type, entre la
            // compétence et le rang
            let _fresh_section          = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "'] .adjustments-section[data-kind='mastery']" );
            let _qualifier              = _fresh_section.querySelector( ".adjustments-mastery-qualifier .single-select-container:not(.single-select-container--level)" );
            TEST.ASSERT.notNull( _qualifier, "Choisir Connaissance devrait révéler le sélecteur de type" );
            TEST.ASSERT.ok( _qualifier.querySelectorAll( ".single-select-option:not(.single-select-option--level)" ).length >= 2, "Le sélecteur de type devrait proposer l'option vide + les types connus, obtenu : " + _qualifier.querySelectorAll( ".single-select-option:not(.single-select-option--level)" ).length );
            let _rank_option           = _fresh_section.querySelector( ".adjustments-add-row .single-select-option:not(.single-select-option--level)[data-value='Qualifié (Q)']" );
            if ( _rank_option ) {
                _rank_option.click();
            }
            return TEST.wait().then( function () {
                // Le + ne crée RIEN tant que le type manque (la compétence à
                // qualifier ne s'assemble pas sans lui)
                let _no_type_section    = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "'] .adjustments-section[data-kind='mastery']" );
                _no_type_section.querySelector( ".adjustments-add-button" ).click();
                let _entries            = _character.getAdjustments().getValuesByKind( "mastery" );
                TEST.ASSERT.equal( _entries.length, 0, "Le + sans type ne devrait créer aucune entrée, obtenu : " + JSON.stringify( _entries ) );
                // Entrée sur un type LIBRE : liste + libre (pattern du filtre)
                let _filter_input       = _qualifier.querySelector( ".single-select-filter:not(.single-select-filter--level)" );
                TEST.ASSERT.notNull( _filter_input, "Le sélecteur de type devrait porter sa ligne de filtre" );
                _filter_input.value     = "sous le Quart-Monde";
                _filter_input.dispatchEvent( new KeyboardEvent( "keydown", { "key": "Enter" } ) );
                return TEST.wait().then( function () {
                    let _mastery_value  = "Connaissance (sous le Quart-Monde) — Qualifié (Q)";
                    let _commit_section  = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "'] .adjustments-section[data-kind='mastery']" );
                    _commit_section.querySelector( ".adjustments-add-button" ).click();
                    return TEST.wait().then( function () {
                        let _mastery_slot  = MASTERY.getSkillSlot( "Connaissance (sous le Quart-Monde)" );
                        TEST.ASSERT.ok( _character.getAdjustments().getValuesByKind( "mastery" ).indexOf( _mastery_value ) !== -1, "La maîtrise qualifiée assemblée devrait vivre dans les ajustements, obtenu : " + JSON.stringify( _character.getAdjustments().getValuesByKind( "mastery" ) ) );
                        // La compétence QUALIFIEE posée en Ajustements traverse
                        // la collecte sur SON slot, le label restitue le type
                        // accentue
                        TEST.ASSERT.equal( _character.getMasteries().getFinalRank( _character, _mastery_slot ), "Q", "La compétence qualifiée d'Ajustements devrait porter son rang sur son slot, obtenu : " + _character.getMasteries().getFinalRank( _character, _mastery_slot ) );
                        let _slot_data    = _character.getMasteries().getDataBySlot( _character )[ _mastery_slot ];
                        TEST.ASSERT.ok( _slot_data, "La collecte devrait porter le slot de la compétence qualifiée, obtenu : " + JSON.stringify( _character.getMasteries().getDataBySlot( _character ) ) );
                        if ( _slot_data ) {
                            TEST.ASSERT.equal( _slot_data.label, "Connaissance (sous le Quart-Monde)", "Le label du slot qualifie devrait restituer le type accentue, obtenu : " + _slot_data.label );
                        }
                        let _fresh        = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
                        let _entry        = _fresh.querySelector( ".adjustments-section[data-kind='mastery'] .adjustments-entry[data-value=\"" + _mastery_value + "\"]" );
                        TEST.ASSERT.notNull( _entry, "L'entrée devrait porter la valeur composite assemblée, obtenu : aucune entrée" );
                        let _saved        = _character.getDataToSave();
                        TEST.ASSERT.ok( _saved.adjustments && _saved.adjustments.some( function ( a ) { return a.kind === "mastery" && a.value === _mastery_value; } ), "Le save devrait porter la maîtrise qualifiée, obtenu : " + JSON.stringify( _saved.adjustments ) );
                        // Nettoyage : la suite repart sans maîtrise
                        let _remove      = _entry ? _entry.querySelector( ".adjustments-entry-remove" ) : null;
                        if ( _remove ) {
                            _remove.click();
                        }
                        return TEST.wait().then( function () {
                            TEST.ASSERT.equal( _character.getAdjustments().getValuesByKind( "mastery" ).length, 0, "Nettoyage : aucune maîtrise ne devrait rester, obtenu : " + JSON.stringify( _character.getAdjustments().getValuesByKind( "mastery" ) ) );
                        } );
                    } );
                } );
            } );
        } );
    } );
} );

TEST.RUNNER.register( "[AJUSTEMENTS] Artisanat = spécialité optionnelle, le choix 'Sans spécialité' assemble la compétence de base", function () {
    let _character                      = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge" );
    if ( !_character ) {
        return;
    }
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.AdjustmentsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _pane                       = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
        let _section                    = _pane.querySelector( ".adjustments-section[data-kind='mastery']" );
        TEST.ASSERT.notNull( _section, "La section Compétences devrait etre rendue" );
        if ( !_section ) {
            return;
        }
        let _skill_option               = _section.querySelector( ".adjustments-add-row .single-select-option:not(.single-select-option--level)[data-value='Artisanat']" );
        TEST.ASSERT.notNull( _skill_option, "Le sélecteur de compétence devrait proposer Artisanat" );
        if ( !_skill_option ) {
            return;
        }
        _skill_option.click();
        return TEST.wait().then( function () {
            // Le choix d'Artisanat révèle le sélecteur de type, qui ouvre sur
            // le choix explicite "Sans spécialité"
            let _fresh_section          = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "'] .adjustments-section[data-kind='mastery']" );
            let _qualifier              = _fresh_section.querySelector( ".adjustments-mastery-qualifier .single-select-container:not(.single-select-container--level)" );
            TEST.ASSERT.notNull( _qualifier, "Choisir Artisanat devrait révéler le sélecteur de type" );
            if ( !_qualifier ) {
                return;
            }
            let _no_specialty_option    = _qualifier.querySelector( ".single-select-option:not(.single-select-option--level)[data-value='" + SKILLS.NO_QUALIFIER_LABEL + "']" );
            TEST.ASSERT.notNull( _no_specialty_option, "Le sélecteur de type d'Artisanat devrait proposer 'Sans spécialité', obtenu : " + Array.prototype.map.call( _qualifier.querySelectorAll( ".single-select-option:not(.single-select-option--level)" ), function ( o ) { return o.getAttribute( "data-value" ); } ).join( " | " ) );
            // Le + ne crée RIEN sans le choix de type (cohérence Progression)
            _fresh_section.querySelector( ".adjustments-add-button" ).click();
            TEST.ASSERT.equal( _character.getAdjustments().getValuesByKind( "mastery" ).length, 0, "Le + sans type ne devrait créer aucune entrée, obtenu : " + JSON.stringify( _character.getAdjustments().getValuesByKind( "mastery" ) ) );
            if ( _no_specialty_option ) {
                _no_specialty_option.click();
            }
            return TEST.wait().then( function () {
                let _fresh2             = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "'] .adjustments-section[data-kind='mastery']" );
                let _rank_option        = _fresh2.querySelector( ".adjustments-add-row .single-select-option:not(.single-select-option--level)[data-value='Qualifié (Q)']" );
                if ( _rank_option ) {
                    _rank_option.click();
                }
                return TEST.wait().then( function () {
                    let _fresh3         = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "'] .adjustments-section[data-kind='mastery']" );
                    _fresh3.querySelector( ".adjustments-add-button" ).click();
                    return TEST.wait().then( function () {
                        let _mastery_value  = "Artisanat — Qualifié (Q)";
                        let _base_slot      = MASTERY.getSkillSlot( "Artisanat" );
                        TEST.ASSERT.ok( _character.getAdjustments().getValuesByKind( "mastery" ).indexOf( _mastery_value ) !== -1, "Le choix 'Sans spécialité' devrait poser la compétence de base sans parenthèses, obtenu : " + JSON.stringify( _character.getAdjustments().getValuesByKind( "mastery" ) ) );
                        TEST.ASSERT.equal( _character.getMasteries().getFinalRank( _character, _base_slot ), "Q", "Le rang Q devrait vivre sur le slot de base de l'Artisanat, obtenu : " + _character.getMasteries().getFinalRank( _character, _base_slot ) );
                        let _slot_data      = _character.getMasteries().getDataBySlot( _character )[ _base_slot ];
                        TEST.ASSERT.ok( _slot_data, "La collecte devrait porter le slot de base, obtenu : " + JSON.stringify( _character.getMasteries().getDataBySlot( _character ) ) );
                        if ( _slot_data ) {
                            TEST.ASSERT.equal( _slot_data.label, "Artisanat", "Le label du slot de base devrait rester la compétence nue, obtenu : " + _slot_data.label );
                        }
                        let _saved          = _character.getDataToSave();
                        TEST.ASSERT.ok( _saved.adjustments && _saved.adjustments.some( function ( a ) { return a.kind === "mastery" && a.value === _mastery_value; } ), "Le save devrait porter l'entrée sans parenthèses, obtenu : " + JSON.stringify( _saved.adjustments ) );
                        // Nettoyage : la suite repart sans maîtrise
                        let _fresh4         = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
                        let _entry          = _fresh4.querySelector( ".adjustments-section[data-kind='mastery'] .adjustments-entry[data-value=\"" + _mastery_value + "\"]" );
                        let _remove         = _entry ? _entry.querySelector( ".adjustments-entry-remove" ) : null;
                        if ( _remove ) {
                            _remove.click();
                        }
                        return TEST.wait().then( function () {
                            TEST.ASSERT.equal( _character.getAdjustments().getValuesByKind( "mastery" ).length, 0, "Nettoyage : aucune maîtrise ne devrait rester, obtenu : " + JSON.stringify( _character.getAdjustments().getValuesByKind( "mastery" ) ) );
                        } );
                    } );
                } );
            } );
        } );
    } );
} );

TEST.RUNNER.register( "[AJUSTEMENTS] attaque naturelle = nom + dégâts + caractéristique, valeur composite au +", function () {
    let _character                      = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge" );
    if ( !_character ) {
        return;
    }
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.AdjustmentsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _pane                       = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
        let _section                    = _pane.querySelector( ".adjustments-section[data-kind='attack']" );
        TEST.ASSERT.notNull( _section, "La section Attaques devrait etre rendue" );
        if ( !_section ) {
            return;
        }
        let _name_input                 = _section.querySelector( '[data-name="adjustment-attack-name"]' );
        let _damage_input               = _section.querySelector( '[data-name="adjustment-attack-damage"]' );
        TEST.ASSERT.notNull( _name_input, "La ligne d'ajout devrait porter le champ nom" );
        TEST.ASSERT.notNull( _damage_input, "La ligne d'ajout devrait porter le champ dégâts" );
        if ( !_name_input || !_damage_input ) {
            return;
        }
        _name_input.value               = "Morsure";
        _damage_input.value             = "1d6 perforant";
        // Le + sans caractéristique choisie ne crée rien
        _section.querySelector( ".adjustments-add-button" ).click();
        TEST.ASSERT.equal( _character.getAdjustments().getValuesByKind( "attack" ).length, 0, "Le + sans caractéristique ne devrait créer aucune entrée, obtenu : " + JSON.stringify( _character.getAdjustments().getValuesByKind( "attack" ) ) );
        let _char_option                = _section.querySelector( ".adjustments-add-row .single-select-option:not(.single-select-option--level)[data-value='Force']" );
        TEST.ASSERT.notNull( _char_option, "Le sélecteur de caractéristique devrait proposer Force" );
        if ( _char_option ) {
            _char_option.click();
        }
        return TEST.wait().then( function () {
            let _fresh                  = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "'] .adjustments-section[data-kind='attack']" );
            _fresh.querySelector( ".adjustments-add-button" ).click();
            return TEST.wait().then( function () {
                let _value              = "Morsure — 1d6 perforant — FOR";
                TEST.ASSERT.ok( _character.getAdjustments().getValuesByKind( "attack" ).indexOf( _value ) !== -1, "L'attaque naturelle assemblée devrait vivre dans les ajustements, obtenu : " + JSON.stringify( _character.getAdjustments().getValuesByKind( "attack" ) ) );
                let _saved              = _character.getDataToSave();
                TEST.ASSERT.ok( _saved.adjustments && _saved.adjustments.some( function ( a ) { return a.kind === "attack" && a.value === _value; } ), "Le save devrait porter l'attaque naturelle, obtenu : " + JSON.stringify( _saved.adjustments ) );
                // Nettoyage : la suite repart sans attaque
                let _fresh2             = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
                let _entry              = _fresh2.querySelector( ".adjustments-section[data-kind='attack'] .adjustments-entry[data-value=\"" + _value + "\"]" );
                let _remove             = _entry ? _entry.querySelector( ".adjustments-entry-remove" ) : null;
                if ( _remove ) {
                    _remove.click();
                }
                return TEST.wait().then( function () {
                    TEST.ASSERT.equal( _character.getAdjustments().getValuesByKind( "attack" ).length, 0, "Nettoyage : aucune attaque ne devrait rester, obtenu : " + JSON.stringify( _character.getAdjustments().getValuesByKind( "attack" ) ) );
                } );
            } );
        } );
    } );
} );

TEST.RUNNER.register( "[AJUSTEMENTS] attaque naturelle : traits choisis en chips retirables, valeur composite avec traits au +", function () {
    let _character                      = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge" );
    if ( !_character ) {
        return;
    }
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.AdjustmentsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _pane                       = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
        let _section                    = _pane.querySelector( ".adjustments-section[data-kind='attack']" );
        TEST.ASSERT.notNull( _section, "La section Attaques devrait etre rendue" );
        if ( !_section ) {
            return;
        }
        // Le sélecteur de traits propose la liste des traits d'attaque
        let _trait_option               = _section.querySelector( ".adjustments-add-row .single-select-option:not(.single-select-option--level)[data-value='Agile']" );
        TEST.ASSERT.notNull( _trait_option, "Le sélecteur de traits devrait exister et proposer Agile" );
        _section.querySelector( '[data-name="adjustment-attack-name"]' ).value   = "Griffe";
        _section.querySelector( '[data-name="adjustment-attack-damage"]' ).value = "1d6 tranchant";
        _section.querySelector( ".adjustments-add-row .single-select-option:not(.single-select-option--level)[data-value='Force']" ).click();
        // Deux picks de traits = deux chips en attente
        _section.querySelector( ".adjustments-add-row .single-select-option:not(.single-select-option--level)[data-value='Agile']" ).click();
        _section.querySelector( ".adjustments-add-row .single-select-option:not(.single-select-option--level)[data-value='Finesse']" ).click();
        return TEST.wait().then( function () {
            let _fresh    = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "'] .adjustments-section[data-kind='attack']" );
            let _chips    = _fresh.querySelectorAll( ".adjustments-attack-trait" );
            TEST.ASSERT.equal( _chips.length, 2, "Deux traits choisis devraient rendre deux chips, obtenu : " + _chips.length );
            // Retrait d'un chip par son ×
            let _remove = _fresh.querySelector( ".adjustments-attack-trait-remove[data-trait='Finesse']" );
            TEST.ASSERT.notNull( _remove, "Le chip Finesse devrait porter son ×" );
            if ( _remove ) {
                _remove.click();
            }
            return TEST.wait().then( function () {
                let _fresh2   = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "'] .adjustments-section[data-kind='attack']" );
                let _chips2   = _fresh2.querySelectorAll( ".adjustments-attack-trait" );
                TEST.ASSERT.equal( _chips2.length, 1, "Apres retrait du chip, un seul trait devrait rester, obtenu : " + _chips2.length );
                // Re-pick de Finesse puis commit
                _fresh2.querySelector( ".adjustments-add-row .single-select-option:not(.single-select-option--level)[data-value='Finesse']" ).click();
                return TEST.wait().then( function () {
                    let _fresh3 = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "'] .adjustments-section[data-kind='attack']" );
                    _fresh3.querySelector( ".adjustments-add-button" ).click();
                    return TEST.wait().then( function () {
                        let _value = "Griffe — 1d6 tranchant — FOR — Agile, Finesse";
                        TEST.ASSERT.ok( _character.getAdjustments().getValuesByKind( "attack" ).indexOf( _value ) !== -1, "La valeur composite avec traits devrait vivre dans les ajustements, obtenu : " + JSON.stringify( _character.getAdjustments().getValuesByKind( "attack" ) ) );
                        let _saved = _character.getDataToSave();
                        TEST.ASSERT.ok( _saved.adjustments && _saved.adjustments.some( function ( a ) { return a.kind === "attack" && a.value === _value; } ), "Le save devrait porter les traits, obtenu : " + JSON.stringify( _saved.adjustments ) );
                        // Nettoyage
                        CONTROLLER.Character.doActionAfter( "event__adjustment__remove", { "param__adjustment__kind": "attack", "param__adjustment__value": _value } );
                        return TEST.wait().then( function () {
                            TEST.ASSERT.equal( _character.getAdjustments().getValuesByKind( "attack" ).length, 0, "Nettoyage : aucune attaque ne devrait rester" );
                        } );
                    } );
                } );
            } );
        } );
    } );
} );

TEST.RUNNER.register( "[AJUSTEMENTS] connaissance : label personnalisé accepté au filtre, normalisé en « Connaissance … »", function () {
    let _character                      = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge" );
    if ( !_character ) {
        return;
    }
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.AdjustmentsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _pane                       = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
        let _section                    = _pane.querySelector( ".adjustments-section[data-kind='lore']" );
        TEST.ASSERT.notNull( _section, "La section Connaissances devrait etre rendue" );
        if ( !_section ) {
            return;
        }
        // Label inconnu au filtre : Entrée = valeur en attente normalisée
        let _filter                     = _section.querySelector( ".single-select-filter:not(.single-select-filter--level)" );
        TEST.ASSERT.notNull( _filter, "Le sélecteur de connaissances devrait porter sa ligne de filtre" );
        if ( !_filter ) {
            return;
        }
        _filter.value                   = "tissulien";
        _filter.dispatchEvent( new KeyboardEvent( "keydown", { "key": "Enter" } ) );
        return TEST.wait().then( function () {
            let _fresh                = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "'] .adjustments-section[data-kind='lore']" );
            TEST.ASSERT.equal( _fresh.querySelector( ".single-select-selector:not(.single-select-selector--level) .single-select-selector-label" ).textContent, "Connaissance tissulien", "Le label libre devrait etre normalisé en « Connaissance tissulien » en attente, obtenu : [" + _fresh.querySelector( ".single-select-selector:not(.single-select-selector--level) .single-select-selector-label" ).textContent + "]" );
            _fresh.querySelector( ".adjustments-add-button" ).click();
            return TEST.wait().then( function () {
                TEST.ASSERT.ok( _character.getAdjustments().getValuesByKind( "lore" ).indexOf( "Connaissance tissulien" ) !== -1, "Le lore personnalisé devrait vivre dans les ajustements, obtenu : " + JSON.stringify( _character.getAdjustments().getValuesByKind( "lore" ) ) );
                let _saved            = _character.getDataToSave();
                TEST.ASSERT.ok( _saved.adjustments && _saved.adjustments.some( function ( a ) { return a.kind === "lore" && a.value === "Connaissance tissulien"; } ), "Le save devrait porter le lore personnalisé, obtenu : " + JSON.stringify( _saved.adjustments ) );
                // Affichage Général
                return TEST.clickTab( ".character-sheet-windows", CHARACTER.GeneralWindow.NAME ).then( function () {
                    return TEST.wait();
                } ).then( function () {
                    let _general_pane = document.querySelector( ".property-tab-pane[data-name='" + CHARACTER.GeneralWindow.NAME + "']" );
                    TEST.ASSERT.notNull( TEST_ancestryInfoEntry( _general_pane, "Connaissance tissulien" ), "Le lore personnalisé devrait etre affiché dans la liste Connaissances du Général" );
                    // Nettoyage
                    return TEST.clickTab( ".character-sheet-windows", CHARACTER.AdjustmentsWindow.NAME ).then( function () {
                        return TEST.wait();
                    } ).then( function () {
                        let _fresh2  = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "'] .adjustments-section[data-kind='lore']" );
                        let _remove  = _fresh2.querySelector( ".adjustments-entry[data-value='Connaissance tissulien'] .adjustments-entry-remove" );
                        if ( _remove ) {
                            _remove.click();
                        }
                        return TEST.wait().then( function () {
                            TEST.ASSERT.equal( _character.getAdjustments().getValuesByKind( "lore" ).length, 0, "Nettoyage : aucune connaissance ne devrait rester, obtenu : " + _character.getAdjustments().getValuesByKind( "lore" ).length );
                        } );
                    } );
                } );
            } );
        } );
    } );
} );

TEST.RUNNER.register( "[AJUSTEMENTS] action = sélecteur compendium + zone Actions du Général avec popup", function () {
    let _character                      = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge" );
    if ( !_character ) {
        return;
    }
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.AdjustmentsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _pane                       = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
        let _section                    = _pane.querySelector( ".adjustments-section[data-kind='action']" );
        TEST.ASSERT.notNull( _section, "La section Actions devrait etre rendue" );
        if ( !_section ) {
            return;
        }
        let _action_option               = _section.querySelector( ".single-select-option:not(.single-select-option--level)[data-value='Préparation rapide']" );
        TEST.ASSERT.notNull( _action_option, "Le sélecteur d'actions devrait proposer Préparation rapide (compendium), obtenu : absence" );
        if ( !_action_option ) {
            return;
        }
        _action_option.click();
        return TEST.wait().then( function () {
            let _fresh_section           = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "'] .adjustments-section[data-kind='action']" );
            _fresh_section.querySelector( ".adjustments-add-button" ).click();
            return TEST.wait().then( function () {
                TEST.ASSERT.ok( _character.getAdjustments().getValuesByKind( "action" ).indexOf( "Préparation rapide" ) !== -1, "L'action posée devrait vivre dans les ajustements, obtenu : " + JSON.stringify( _character.getAdjustments().getValuesByKind( "action" ) ) );
                let _saved              = _character.getDataToSave();
                TEST.ASSERT.ok( _saved.adjustments && _saved.adjustments.some( function ( a ) { return a.kind === "action" && a.value === "Préparation rapide"; } ), "Le save devrait porter l'action, obtenu : " + JSON.stringify( _saved.adjustments ) );
                // La zone Actions du Général (colonne 5, a droite des infos
                // d'ascendance) liste l'action, son clic ouvre la popup ACTION
                return TEST.clickTab( ".character-sheet-windows", CHARACTER.GeneralWindow.NAME ).then( function () {
                    return TEST.wait();
                } ).then( function () {
                    let _general_pane    = document.querySelector( ".property-tab-pane[data-name='" + CHARACTER.GeneralWindow.NAME + "']" );
                    TEST.ASSERT.notNull( _general_pane, "Pre-condition : panneau Général ouvert" );
                    if ( !_general_pane ) {
                        return;
                    }
                    let _area_actions    = _general_pane.querySelector( ".grid-area.area-actions" );
                    TEST.ASSERT.notNull( _area_actions, "La zone Actions devrait etre rendue dans le Général (a droite des infos d'ascendance)" );
                    let _entry           = _area_actions ? _area_actions.querySelector( ".actions-list-entry[data-value='Préparation rapide']" ) : null;
                    TEST.ASSERT.notNull( _entry, "La zone Actions devrait lister Préparation rapide, obtenu : absence" );
                    if ( !_entry ) {
                        return;
                    }
                    _entry.click();
                    let _overlay         = document.querySelector( ".popup-overlay[data-current-phase='RUNNING']" );
                    TEST.ASSERT.notNull( _overlay, "La popup de l'action devrait s'ouvrir au clic sur son entree" );
                    if ( _overlay ) {
                        let _title       = _overlay.querySelector( ".popup-title" );
                        TEST.ASSERT.notNull( _title, "La popup de l'action devrait afficher un titre" );
                        if ( _title ) {
                            TEST.ASSERT.equal( _title.textContent, "Préparation rapide", "Le titre de la popup devrait etre le nom de l'action, obtenu : " + _title.textContent );
                        }
                        CONTROLLER.Main.doActionAfter( "event__popup__close", { "param__popup__uuid": "QHFMeJGzFWj2QczA" } );
                    }
                    // Nettoyage : le retrait reproduit la zone vide (le — de lecture)
                    return TEST.clickTab( ".character-sheet-windows", CHARACTER.AdjustmentsWindow.NAME ).then( function () {
                        return TEST.wait();
                    } ).then( function () {
                        let _adj_pane    = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
                        let _remove     = _adj_pane.querySelector( ".adjustments-section[data-kind='action'] .adjustments-entry[data-value='Préparation rapide'] .adjustments-entry-remove" );
                        if ( _remove ) {
                            _remove.click();
                        }
                        return TEST.wait().then( function () {
                            TEST.ASSERT.equal( _character.getAdjustments().getValuesByKind( "action" ).length, 0, "Nettoyage : aucune action ne devrait rester, obtenu : " + JSON.stringify( _character.getAdjustments().getValuesByKind( "action" ) ) );
                            return TEST.clickTab( ".character-sheet-windows", CHARACTER.GeneralWindow.NAME ).then( function () {
                                return TEST.wait();
                            } ).then( function () {
                                let _general_pane_clean = document.querySelector( ".property-tab-pane[data-name='" + CHARACTER.GeneralWindow.NAME + "']" );
                                let _empty_entry        = _general_pane_clean ? _general_pane_clean.querySelector( ".grid-area.area-actions .actions-list-entry-empty" ) : null;
                                TEST.ASSERT.notNull( _empty_entry, "La zone vidée devrait afficher son placeholder de lecture" );
                            } );
                        } );
                    } );
                } );
            } );
        } );
    } );
} );

TEST.RUNNER.register( "[AJUSTEMENTS] ajout sens = sélecteur des sens connus + affichage Général, retrait = disparition", function () {
    let _character                      = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge" );
    if ( !_character ) {
        return;
    }
    let _target_sense                   = "Vision dans le noir";
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.AdjustmentsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _pane                       = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
        TEST.ASSERT.notNull( _pane, "Pre-condition : panneau Ajustements ouvert" );
        if ( !_pane ) {
            return;
        }
        let _section                    = _pane.querySelector( ".adjustments-section[data-kind='sense']" );
        TEST.ASSERT.notNull( _section, "La section Sens devrait etre rendue" );
        if ( !_section ) {
            return;
        }
        // Le picker est un sélecteur : option vide + les sens connus
        // (carte écrite à la main + sens scrapés des ascendances)
        let _known                      = ADJUSTMENT.getKnownSenses();
        TEST.ASSERT.ok( _known.length >= ADJUSTMENT.KNOWN_SENSES.length, "getKnownSenses devrait au moins porter la carte écrite a la main (" + ADJUSTMENT.KNOWN_SENSES.length + "), obtenu : " + _known.length );
        let _has_target                 = false;
        for ( let i = 0, _size_i = _known.length; i < _size_i; i++ ) {
            if ( _known[ i ].name === _target_sense ) {
                _has_target = true;
            }
        }
        TEST.ASSERT.ok( _has_target, "La liste des sens devrait contenir \"" + _target_sense + "\"" );
        let _options                    = _section.querySelectorAll( ".single-select-option:not(.single-select-option--level)" );
        TEST.ASSERT.equal( _options.length, _known.length + 1, "Le sélecteur devrait proposer l'option vide + les " + _known.length + " sens connus, obtenu : " + _options.length );
        TEST.ASSERT.isNull( _section.querySelector( '[data-name="adjustment-value"]' ), "La section Sens ne devrait plus porter de champ libre de valeur (sélecteur a la place)" );
        let _option                     = _section.querySelector( ".single-select-option:not(.single-select-option--level)[data-value='" + _target_sense + "']" );
        TEST.ASSERT.notNull( _option, "Le sélecteur de sens devrait proposer " + _target_sense );
        if ( !_option ) {
            return;
        }
        _option.click();
        return TEST.wait();
    } ).then( function () {
        let _pane                       = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
        let _section                    = _pane.querySelector( ".adjustments-section[data-kind='sense']" );
        TEST.ASSERT.equal( _section.querySelector( ".single-select-selector:not(.single-select-selector--level) .single-select-selector-label" ).textContent, _target_sense, "Le sélecteur devrait afficher le sens choisi en attente, obtenu : [" + _section.querySelector( ".single-select-selector:not(.single-select-selector--level) .single-select-selector-label" ).textContent + "]" );
        let _explanation_input          = _section.querySelector( '[data-name="adjustment-explanation"]' );
        TEST.ASSERT.notNull( _explanation_input, "La section Sens devrait porter son champ d'explication" );
        if ( !_explanation_input ) {
            return;
        }
        _explanation_input.value        = "Don ancestral";
        _section.querySelector( ".adjustments-add-button" ).click();
        return TEST.wait();
    } ).then( function () {
        let _pane                       = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
        let _section                    = _pane.querySelector( ".adjustments-section[data-kind='sense']" );
        let _entry                      = _section.querySelector( ".adjustments-entry[data-value='" + _target_sense + "']" );
        TEST.ASSERT.notNull( _entry, "Le sens ajouté devrait etre rendu dans sa section" );
        if ( _entry ) {
            TEST.ASSERT.equal( _entry.querySelector( ".adjustments-entry-explanation" ).value, "Don ancestral", "L'entrée devrait porter son explication, obtenu : [" + _entry.querySelector( ".adjustments-entry-explanation" ).value + "]" );
        }
        let _saved                      = _character.getDataToSave();
        let _saved_sense                = null;
        for ( let i = 0, _size_i = ( _saved.adjustments || [] ).length; i < _size_i; i++ ) {
            if ( _saved.adjustments[ i ].kind === "sense" && _saved.adjustments[ i ].value === _target_sense ) {
                _saved_sense = _saved.adjustments[ i ];
            }
        }
        TEST.ASSERT.notNull( _saved_sense, "Le sens devrait etre sauvegardé (kind sense, value, explanation)" );
        if ( _saved_sense ) {
            TEST.ASSERT.equal( _saved_sense.explanation, "Don ancestral", "L'explication du sens devrait etre sauvegardée" );
        }
        // La zone Sens du Général consomme l'ajustement, en lecture seule
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.GeneralWindow.NAME ).then( function () {
            return TEST.wait();
        } ).then( function () {
            let _general_pane           = document.querySelector( ".property-tab-pane[data-name='" + CHARACTER.GeneralWindow.NAME + "']" );
            TEST.ASSERT.notNull( _general_pane, "Pre-condition : panneau Général ouvert" );
            if ( !_general_pane ) {
                return;
            }
            let _sense_entry            = TEST_ancestryInfoEntry( _general_pane, _target_sense );
            TEST.ASSERT.notNull( _sense_entry, "Le sens ajouté dans Ajustements devrait etre affiché dans la liste Sens du Général" );
            if ( _sense_entry ) {
                TEST.ASSERT.isNull( _sense_entry.querySelector( ".ancestry-list-remove" ), "L'entrée du Général ne devrait pas etre retirable (lecture seule)" );
            }
            TEST.ASSERT.notNull( TEST_ancestryInfoEntry( _general_pane, "Vision nocturne" ), "Le sens de base de l'Elfe devrait rester affiché" );
            return TEST.clickTab( ".character-sheet-windows", CHARACTER.AdjustmentsWindow.NAME );
        } );
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        // Nettoyage : retrait pour laisser la suite propre
        let _pane                       = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
        let _remove                     = _pane.querySelector( ".adjustments-section[data-kind='sense'] .adjustments-entry[data-value='" + _target_sense + "'] .adjustments-entry-remove" );
        TEST.ASSERT.notNull( _remove, "Pre-condition : bouton de retrait du sens rendu" );
        if ( !_remove ) {
            return;
        }
        _remove.click();
        return TEST.wait();
    } ).then( function () {
        let _pane                       = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
        TEST.ASSERT.isNull( _pane.querySelector( ".adjustments-section[data-kind='sense'] .adjustments-entry[data-value='" + _target_sense + "']" ), "L'entrée sens devrait etre retiree apres le clic sur son bouton de retrait" );
        TEST.ASSERT.ok( _character.getAdjustments().getValuesByKind( "sense" ).indexOf( _target_sense ) === -1, "Le retrait devrait retirer le sens ajouté, sens restants : " + JSON.stringify( _character.getAdjustments().getValuesByKind( "sense" ) ) );
    } );
} );

TEST.RUNNER.register( "[AJUSTEMENTS] niveau de déclenchement (défaut 1) : filtre par niveau du personnage, édition sur l'entrée, save/load, entrée grisée tant que inactif", function () {
    TEST.RESET.sheet();
    TEST_openRacePopup();
    let _promise = TEST.clickTab( "body > .popup", "Elfe" ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__form__element_changed" );
        return TEST_AjouterClasse( "Magicien" );
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        TEST.ASSERT.equal( _character.getLevel(), 1, "Pré-condition : Magicien niveau 1, obtenu : " + _character.getLevel() );
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.AdjustmentsWindow.NAME );
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _pane        = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
        let _section     = _pane.querySelector( ".adjustments-section[data-kind='sense']" );
        let _level_option = _section.querySelector( '.adjustments-add-row [data-name="adjustment-level"] .single-select-option[data-value="5"]' );
        TEST.ASSERT.notNull( _level_option, "La ligne d'ajout porte le sélecteur de niveau" );
        _level_option.click();
        _section.querySelector( ".single-select-option:not(.single-select-option--level)[data-value='Odorat']" ).click();
        return TEST.wait();
    } ).then( function () {
        let _pane    = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
        let _section = _pane.querySelector( ".adjustments-section[data-kind='sense']" );
        _section.querySelector( '[data-name="adjustment-explanation"]' ).value = "Don du niveau 5";
        _section.querySelector( ".adjustments-add-button" ).click();
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        let _saved     = _character.getDataToSave();
        let _found     = null;
        ( _saved.adjustments || [] ).forEach( function ( a ) { if ( a.kind === "sense" && a.value === "Odorat" ) { _found = a; } } );
        TEST.ASSERT.notNull( _found, "L'ajustement sens est dans le save" );
        TEST.ASSERT.equal( _found ? _found.level : null, 5, "Le save porte level=5, obtenu : " + ( _found && _found.level ) );
        TEST.ASSERT.ok( _character.getAdjustments().getValuesByKind( "sense", _character ).indexOf( "Odorat" ) === -1, "Niveau 1 : le sens niveau 5 est INACTIF (filtré), sens actifs : " + JSON.stringify( _character.getAdjustments().getValuesByKind( "sense", _character ) ) );
        TEST.ASSERT.ok( _character.getAdjustments().getValuesByKind( "sense" ).indexOf( "Odorat" ) !== -1, "Sans filtre (affichage onglet), l'entrée est bien là" );
        let _pane  = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
        let _entry = _pane.querySelector( ".adjustments-section[data-kind='sense'] .adjustments-entry[data-value='Odorat']" );
        TEST.ASSERT.notNull( _entry, "L'entrée est rendue" );
        TEST.ASSERT.ok( _entry && _entry.classList.contains( "adjustments-entry--inactive" ), "Entrée grisée tant que le niveau 5 n'est pas atteint" );
        let _entry_level_label = _entry ? _entry.querySelector( ".adjustments-entry-level .single-select-selector-label" ) : null;
        TEST.ASSERT.equal( _entry_level_label ? _entry_level_label.textContent : null, "Niveau 5", "L'entrée porte son niveau (Niveau 5), obtenu : " + ( _entry_level_label && _entry_level_label.textContent ) );
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.GeneralWindow.NAME ).then( function () { return TEST.wait(); } ).then( function () {
            let _general = document.querySelector( ".property-tab-pane[data-name='" + CHARACTER.GeneralWindow.NAME + "']" );
            TEST.ASSERT.isNull( TEST_ancestryInfoEntry( _general, "Odorat" ), "Niveau 1 : le sens niveau 5 n'apparaît PAS dans le Général" );
            return TEST.clickTab( ".character-sheet-windows", CHARACTER.AdjustmentsWindow.NAME );
        } );
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        for ( let i = 0; i < 4; i++ ) {
            _character.doActionAfter( "event__level_up__take_level", { "param__class_name": "Magicien" } );
        }
        // re-rendu explicite de l'onglet actif (le niveau a changé)
        _character.doActionAfter( "click_on__window_navigation__done", { "window_name": CHARACTER.AdjustmentsWindow.NAME } );
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        TEST.ASSERT.equal( _character.getLevel(), 5, "Pré-condition : niveau 5, obtenu : " + _character.getLevel() );
        TEST.ASSERT.ok( _character.getAdjustments().getValuesByKind( "sense", _character ).indexOf( "Odorat" ) !== -1, "Niveau 5 : le sens devient ACTIF" );
        let _pane  = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
        let _entry = _pane.querySelector( ".adjustments-section[data-kind='sense'] .adjustments-entry[data-value='Odorat']" );
        TEST.ASSERT.ok( _entry && !_entry.classList.contains( "adjustments-entry--inactive" ), "Niveau 5 : l'entrée n'est plus grisée (re-rendue via event__adjustments__changed)" );
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.GeneralWindow.NAME ).then( function () { return TEST.wait(); } ).then( function () {
            let _general = document.querySelector( ".property-tab-pane[data-name='" + CHARACTER.GeneralWindow.NAME + "']" );
            TEST.ASSERT.notNull( TEST_ancestryInfoEntry( _general, "Odorat" ), "Niveau 5 : le sens apparaît dans le Général" );
            return TEST.clickTab( ".character-sheet-windows", CHARACTER.AdjustmentsWindow.NAME );
        } );
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        let _pane      = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
        let _entry     = _pane.querySelector( ".adjustments-section[data-kind='sense'] .adjustments-entry[data-value='Odorat']" );
        let _level_option = _entry.querySelector( ".adjustments-entry-level .single-select-option[data-value='8']" );
        TEST.ASSERT.notNull( _level_option, "L'entrée porte son sélecteur de niveau éditable" );
        _level_option.click();
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        TEST.ASSERT.ok( _character.getAdjustments().getValuesByKind( "sense", _character ).indexOf( "Odorat" ) === -1, "Niveau édité à 8 (courant 5) : l'ajustement redevient INACTIF" );
        let _saved = _character.getDataToSave();
        let _found = null;
        ( _saved.adjustments || [] ).forEach( function ( a ) { if ( a.kind === "sense" && a.value === "Odorat" ) { _found = a; } } );
        TEST.ASSERT.equal( _found ? _found.level : null, 8, "Le save porte le niveau édité (8), obtenu : " + ( _found && _found.level ) );
        let _reloaded = new CHARACTER.Current();
        _reloaded.updateData( _saved );
        let _r = null;
        _reloaded.getAdjustments().getEntriesByKind( "sense" ).forEach( function ( e ) { if ( e.value === "Odorat" ) { _r = e; } } );
        TEST.ASSERT.notNull( _r, "save → load : l'entrée est relue" );
        TEST.ASSERT.equal( _r ? _r.getLevel() : null, 8, "save → load : le niveau 8 est relu, obtenu : " + ( _r && _r.getLevel() ) );
        TEST.ASSERT.ok( _r && !_r.isActiveAtLevel( 5 ) && _r.isActiveAtLevel( 8 ), "save → load : inactif au niveau 5, actif au niveau 8" );
        let _legacy = new CHARACTER.Adjustment( "sense", "Odorat", "" );
        TEST.ASSERT.equal( _legacy.getLevel(), 1, "Défaut : level 1 quand rien n'est passé, obtenu : " + _legacy.getLevel() );
        TEST.ASSERT.ok( _legacy.isActiveAtLevel( 1 ), "Défaut : actif dès le niveau 1" );
        CONTROLLER.Character.doActionAfter( "event__adjustment__remove", { "param__adjustment__kind": "sense", "param__adjustment__value": "Odorat" } );
        return TEST.wait();
    } ).then( function () {
        // restaure l'état attendu par la suite des scénarios : feuille Elfe, sans classe
        TEST.RESET.sheet();
        TEST_openRacePopup();
        return TEST.clickTab( "body > .popup", "Elfe" ).then( function () {
            CONTROLLER.Character.doActionAfter( "event__form__element_changed" );
            return TEST.wait();
        } );
    } );
    return _promise;
} );
