"use strict";
/**
 * Scenario : ASCENDANCE
 * Clic sur le champ Ascendance de la fiche (le meme appel que le onclick
 * genere), verification du popup d'edition : ouvert, 16 races en onglets,
 * Humain actif par defaut avec ses infos affichees, selection d'Elfe puis
 * validation : race posee, popup ferme et champ Classe affiche.
 */

function TEST_openRacePopup() {
    // le onclick reel du champ race (cf _component_interface.js)
    MANAGER.EventManagerV2.doActionAfter(
        { target: document.querySelector( ".grid-area.area-race input" ), button: 0, stopPropagation: function () {} },
        "event__property_popup__open",
        { "property_name": "race" }
    );
}

function TEST_editionPropertyValue( edition_dom, property_label ) {
    let _properties                    = edition_dom.querySelectorAll( ".edition-property.horizontal" );
    for ( let i = 0, _size_i = _properties.length; i < _size_i; i++ ) {
        let _label                     = _properties[ i ].querySelector( ".label" );
        if ( _label && _label.textContent === property_label ) {
            let _value                 = _properties[ i ].querySelector( ".value" );
            return _value ? _value.textContent : null;
        }
    }
    return null;
}

function TEST_ancestryInfoEntry( pane_dom, value ) {
    return pane_dom.querySelector( ".area-ancestry-info .ancestry-list-entry[data-value='" + value + "']" );
}

TEST.RUNNER.register( "[ASCENDANCE] clic sur le champ → popup ouvert", function () {
    TEST_openRacePopup();
    let _popup                          = document.querySelector( "body > .popup" );
    TEST.ASSERT.notNull( _popup, "Le popup d'edition devrait etre ouvert dans le body" );
    TEST.ASSERT.notNull( CONTROLLER.Character.edition_popup, "Le controleur devrait avoir une edition_popup" );
    if ( !_popup || !CONTROLLER.Character.edition_popup ) {
        return;
    }
    let _container                      = _popup.querySelector( ".edition-property-popup" );
    TEST.ASSERT.notNull( _container, "Le popup devrait contenir son conteneur d'edition" );
    if ( _container ) {
        // Hauteur fixe = hauteur de l'écran, elle ne fluctue pas avec le contenu
        TEST.ASSERT.equal( window.getComputedStyle( _container ).height, window.innerHeight + "px", "La popup d'edition devrait faire la hauteur de l'ecran, obtenu : " + window.getComputedStyle( _container ).height );
    }
    let _title                          = _popup.querySelector( ".title" );
    TEST.ASSERT.notNull( _title, "Le popup devrait avoir un titre" );
    if ( _title ) {
        TEST.ASSERT.ok( _title.textContent.indexOf( RACES.label ) === 0, "Le titre du popup devrait commencer par le libelle, obtenu : " + _title.textContent );
    }
    TEST.ASSERT.notNull( _popup.querySelector( ".popup-up-valid" ), "Le bouton Valider devrait etre rendu" );
    TEST.ASSERT.notNull( _popup.querySelector( ".popup-up-cancel" ), "Le bouton Quitter devrait etre rendu" );
    let _tabs                           = _popup.querySelectorAll( ".gs-window-element-V2" );
    TEST.ASSERT.equal( _tabs.length, Object.keys( RACES.ENUM ).length, "Le popup devrait afficher les " + Object.keys( RACES.ENUM ).length + " races en onglets, obtenu : " + _tabs.length );
} );

TEST.RUNNER.register( "[ASCENDANCE] popup : Humain actif par defaut", function () {
    let _edition_popup                  = CONTROLLER.Character.edition_popup;
    TEST.ASSERT.notNull( _edition_popup && _edition_popup.windows, "Pre-condition : popup d'ascendance ouvert" );
    if ( !_edition_popup || !_edition_popup.windows ) {
        return;
    }
    TEST.ASSERT.equal( _edition_popup.windows.getActiveWindow().getName(), RACES.default_value, "La race active par defaut devrait etre Humain" );
    let _running_tabs                   = document.querySelectorAll( "body > .popup .gs-window-element-V2[data-current-phase='RUNNING']" );
    TEST.ASSERT.equal( _running_tabs.length, 1, "Un seul onglet RUNNING dans le popup" );
    if ( _running_tabs.length === 1 ) {
        TEST.ASSERT.equal( _running_tabs[ 0 ].getAttribute( "data-name" ), "Humain", "L'onglet RUNNING du popup devrait etre Humain" );
    }
    let _pane                           = document.querySelector( "body > .popup .gs-tab-pane[data-name='Humain']" );
    TEST.ASSERT.notNull( _pane, "Le panneau Humain devrait exister" );
    if ( !_pane ) {
        return;
    }
    TEST.ASSERT.notOk( _pane.classList.contains( "gs-hidden" ), "Le panneau Humain devrait etre visible (gs-hidden encore present)" );
    let _edition                        = _pane.querySelector( ".race-edition" );
    TEST.ASSERT.notNull( _edition, "Les infos de la race devraient etre rendues (.race-edition)" );
    if ( !_edition ) {
        return;
    }
    TEST.ASSERT.notNull( _edition.querySelector( ".traits .trait" ), "Les traits de la race devraient etre affiches" );
    TEST.ASSERT.equal( TEST_editionPropertyValue( _edition, "Point de vie" ), "8", "Les pv de depart de Humain (8) devraient etre affiches" );
    TEST.ASSERT.notNull( _edition.querySelector( ".edition-property.description .value p" ), "La description de la race devrait etre affichee" );
} );

TEST.RUNNER.register( "[ASCENDANCE] selection Elfe → actif = Elfe", function () {
    return TEST.clickTab( "body > .popup", "Elfe" ).then( function () {
        let _edition_popup              = CONTROLLER.Character.edition_popup;
        TEST.ASSERT.notNull( _edition_popup && _edition_popup.windows, "Pre-condition : popup d'ascendance ouvert" );
        if ( !_edition_popup || !_edition_popup.windows ) {
            return;
        }
        TEST.ASSERT.equal( _edition_popup.windows.getActiveWindow().getName(), "Elfe", "Fenetre active apres selection" );
        let _running_tabs               = document.querySelectorAll( "body > .popup .gs-window-element-V2[data-current-phase='RUNNING']" );
        TEST.ASSERT.equal( _running_tabs.length, 1, "Un seul onglet RUNNING dans le popup" );
        if ( _running_tabs.length === 1 ) {
            TEST.ASSERT.equal( _running_tabs[ 0 ].getAttribute( "data-name" ), "Elfe", "L'onglet RUNNING du popup devrait etre Elfe" );
        }
        let _pane                       = document.querySelector( "body > .popup .gs-tab-pane[data-name='Elfe']" );
        TEST.ASSERT.notNull( _pane, "Le panneau Elfe devrait exister" );
        if ( _pane ) {
            TEST.ASSERT.notOk( _pane.classList.contains( "gs-hidden" ), "Le panneau Elfe devrait etre visible apres selection" );
            let _edition                = _pane.querySelector( ".race-edition" );
            TEST.ASSERT.notNull( _edition, "Les infos d'Elfe devraient etre rendues (.race-edition)" );
            if ( _edition ) {
                TEST.ASSERT.equal( TEST_editionPropertyValue( _edition, "Point de vie" ), "6", "Les pv de depart d'Elfe (6) devraient etre affiches" );
                let _trait                  = _edition.querySelector( ".traits .trait" );
                TEST.ASSERT.notNull( _trait, "Les traits d'Elfe devraient etre affiches" );
                if ( _trait ) {
                    // Les badges de traits portent la palette trait (lisible), pas le noir hérité
                    let _trait_style        = window.getComputedStyle( _trait );
                    TEST.ASSERT.equal( _trait_style.color, "rgb(240, 208, 208)", "La couleur du badge de trait devrait etre --c-trait-text, obtenu : " + _trait_style.color );
                    TEST.ASSERT.equal( _trait_style.backgroundColor, "rgb(92, 26, 26)", "Le fond du badge de trait devrait etre --c-trait-bg, obtenu : " + _trait_style.backgroundColor );
                }
            }
        }
        let _humain_pane                = document.querySelector( "body > .popup .gs-tab-pane[data-name='Humain']" );
        if ( _humain_pane ) {
            TEST.ASSERT.ok( _humain_pane.classList.contains( "gs-hidden" ), "Le panneau Humain devrait etre masque apres la selection d'Elfe" );
        }
    } );
} );

TEST.RUNNER.register( "[ASCENDANCE] validation Elfe → champ Classe affiché", function () {
    // le onclick reel du bouton Valider (cf popup.js)
    CONTROLLER.Character.doActionAfter( "event__form__element_changed" );
    let _popup                          = document.querySelector( "body > .popup" );
    TEST.ASSERT.isNull( _popup, "Le popup devrait etre ferme apres validation" );
    TEST.ASSERT.isNull( CONTROLLER.Character.edition_popup, "edition_popup devrait etre reinitialisee" );
    let _character                      = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge" );
    if ( !_character ) {
        return;
    }
    TEST.ASSERT.ok( _character.getRace().isSet(), "La race devrait etre posee apres validation" );
    TEST.ASSERT.equal( _character.getRace().getValue(), "Elfe", "Race posee" );
    TEST.ASSERT.equal( document.body.dataset.isRaceSet, "1", "data-is-race-set devrait passer a 1" );
    let _race_input                     = document.querySelector( ".characters-sheet-content .grid-area.area-race input" );
    if ( _race_input ) {
        TEST.ASSERT.equal( _race_input.value, "Elfe", "Le champ Ascendance devrait afficher Elfe" );
    }
    let _class_area                     = document.querySelector( ".characters-sheet-content .grid-area.area-class" );
    TEST.ASSERT.notNull( _class_area, "Le champ Classe devrait etre affiche apres le choix de l'ascendance (div.grid-area.area-class)" );
    if ( _class_area ) {
        TEST.ASSERT.notNull( _class_area.querySelector( ".property[data-name='class']" ), "La propriete class devrait exister" );
        let _class_input               = _class_area.querySelector( "input.value" );
        TEST.ASSERT.notNull( _class_input, "Le champ classe devrait etre rendu (input cliquable)" );
        if ( _class_input ) {
            TEST.ASSERT.equal( _class_input.value, "", "Le champ classe devrait etre vide (aucune classe choisie), obtenu : [" + _class_input.value + "]" );
            TEST.ASSERT.ok( ( _class_input.getAttribute( "onclick" ) || "" ).indexOf( "event__property_popup__open" ) !== -1, "Le champ classe devrait ouvrir le popup au clic, obtenu : [" + _class_input.getAttribute( "onclick" ) + "]" );
        }
        TEST.ASSERT.isNull( _class_area.querySelector( ".class-add-button" ), "Plus de bouton « + » (le champ lui-meme est cliquable)" );
    }
    TEST.ASSERT.ok( _character.getClasses().isEmpty(), "Aucune classe ne devrait etre posee" );
} );

TEST.RUNNER.register( "[ASCENDANCE][SAVE] contenu = Elfe, aucune classe", function () {
    let _character                     = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge" );
    if ( !_character ) {
        return;
    }
    TEST.ASSERT.ok( _character.getClasses().isEmpty(), "Pre-condition : aucune classe posee" );
    let _saved                         = _character.getDataToSave();
    TEST.ASSERT.ok( _saved.race && _saved.race.value === "Elfe", "La sauvegarde devrait contenir la race Elfe, obtenu : " + ( _saved.race ? _saved.race.value : "absent" ) );
    TEST.ASSERT.isArray( _saved.classes, "La sauvegarde devrait contenir un tableau de classes" );
    if ( _saved.classes ) {
        TEST.ASSERT.equal( _saved.classes.length, 0, "La sauvegarde ne devrait contenir aucune classe apres l'ascendance, obtenu : " + _saved.classes.length );
    }
    TEST.ASSERT.isArray( _saved.levels_history, "La sauvegarde devrait contenir un tableau d'historique" );
    if ( _saved.levels_history ) {
        TEST.ASSERT.equal( _saved.levels_history.length, 0, "La sauvegarde ne devrait contenir aucun niveau apres l'ascendance, obtenu : " + _saved.levels_history.length );
    }
} );

TEST.RUNNER.register( "[ASCENDANCE] champs visibles apres validation = Ascendance, Héritage, Caractéristiques, Classe", function () {
    let _visible_areas                  = [
        { key: "name" },
        { key: "player" },
        { key: "race" },
        { key: "legacy",       expected_input: "Aucun" }
    ];
    for ( let i = 0, _size_i = _visible_areas.length; i < _size_i; i++ ) {
        let _expected                    = _visible_areas[ i ];
        let _area                        = document.querySelector( ".characters-sheet-content .grid-area.area-" + _expected.key );
        TEST.ASSERT.notNull( _area, "La zone " + _expected.key + " devrait etre visible apres la validation de l'ascendance" );
        if ( !_area ) {
            continue;
        }
        TEST.ASSERT.notNull( _area.querySelector( ".property[data-name='" + _expected.key + "']" ), "La propriete " + _expected.key + " devrait exister" );
        let _input                       = _area.querySelector( "input.value" );
        TEST.ASSERT.notNull( _input, "La zone " + _expected.key + " devrait avoir un input" );
        if ( _input && _expected.expected_input !== undefined ) {
            TEST.ASSERT.equal( _input.value, _expected.expected_input, "Valeur affichee du champ " + _expected.key );
        }
    }
    let _characteristic_keys             = ["FOR", "DEX", "CON", "INT", "SAG", "CHA"];
    for ( let j = 0, _size_j = _characteristic_keys.length; j < _size_j; j++ ) {
        let _key                         = _characteristic_keys[ j ];
        let _area                        = document.querySelector( ".characters-sheet-content .grid-area.area-" + _key );
        TEST.ASSERT.notNull( _area, "La zone de la caracteristique " + _key + " devrait etre visible apres la validation de l'ascendance" );
        if ( _area ) {
            TEST.ASSERT.notNull( _area.querySelector( ".characteristic[data-name='" + _key + "']" ), "La caracteristique " + _key + " devrait etre rendue dans sa zone" );
        }
    }
} );

TEST.RUNNER.register( "[ASCENDANCE] zones jamais implementees : niveau, etc", function () {
    // Le champ Archetype vit sur le personnage et s'affiche des le debut
    // (decision utilisateur : tout s'affiche) : il ne vit plus dans cette
    // liste, seules les zones jamais implementees restent absentes
    let _hidden_areas                   = [
        "area-divinity",
        "area-ca",
        "area-surprise"
    ];
    for ( let i = 0, _size_i = _hidden_areas.length; i < _size_i; i++ ) {
        let _area                        = document.querySelector( ".characters-sheet-content ." + _hidden_areas[ i ] );
        TEST.ASSERT.isNull( _area, "La zone " + _hidden_areas[ i ] + " devrait rester absente (zone jamais implementee)" );
    }
} );

TEST.RUNNER.register( "[ASCENDANCE] onglet Progression re-activé, caractéristiques en tête", function () {
    let _tab                             = document.querySelector( ".character-sheet-windows .gs-window-element-V2[data-name='" + CHARACTER.LevelUpWindow.NAME + "']" );
    TEST.ASSERT.notNull( _tab, "L'onglet Progression devrait exister" );
    if ( !_tab ) {
        return;
    }
    TEST.ASSERT.notEqual( _tab.getAttribute( "data-visibility-state" ), GS.CONST.VISIBILITY_STATE.DISABLED, "L'onglet Progression ne devrait plus porter l'etat disabled apres le choix de l'ascendance" );
    let _style                           = getComputedStyle( _tab );
    TEST.ASSERT.ok( parseFloat( _style.opacity ) >= 1, "L'onglet Progression ne devrait plus etre grise, obtenu : " + _style.opacity );
    TEST.ASSERT.notEqual( _style.pointerEvents, "none", "L'onglet Progression devrait intercepter les clics, obtenu : " + _style.pointerEvents );
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.LevelUpWindow.NAME ).then( function () {
        let _character                   = CONTROLLER.Character.current_character;
        TEST.ASSERT.equal( _character.windows.getActiveWindow().getName(), CHARACTER.LevelUpWindow.NAME, "Fenetre active apres le clic" );
        let _running_tabs                = document.querySelectorAll( ".character-sheet-windows .gs-window-element-V2[data-current-phase='RUNNING']" );
        TEST.ASSERT.equal( _running_tabs.length, 1, "Un seul onglet RUNNING" );
        if ( _running_tabs.length === 1 ) {
            TEST.ASSERT.equal( _running_tabs[ 0 ].getAttribute( "data-name" ), CHARACTER.LevelUpWindow.NAME, "Onglet RUNNING" );
        }
        let _pane                        = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.LevelUpWindow.NAME + "']" );
        TEST.ASSERT.notNull( _pane, "Le panneau Progression devrait exister (.gs-tab-pane)" );
        if ( !_pane ) {
            return;
        }
        TEST.ASSERT.notOk( _pane.classList.contains( "gs-hidden" ), "Le panneau Progression devrait etre visible apres le clic (classe gs-hidden encore presente)" );
        let _container                    = _pane.querySelector( ".characteristic-container" );
        TEST.ASSERT.notNull( _container, "Le panneau devrait contenir la grille des caracteristiques en tete (.characteristic-container)" );
        if ( _container ) {
            let _expected_keys            = ["FOR", "DEX", "CON", "INT", "SAG", "CHA"];
            for ( let i = 0, _size_i = _expected_keys.length; i < _size_i; i++ ) {
                TEST.ASSERT.notNull( _container.querySelector( ".characteristic-line[data-name='" + _expected_keys[ i ] + "']" ), "La ligne de la caracteristique " + _expected_keys[ i ] + " devrait etre rendue" );
            }
        }
        let _first_child                  = _pane.querySelector( ".level-up-window" ).firstElementChild;
        TEST.ASSERT.ok( _first_child && _first_child.classList.contains( "characteristic-container" ), "La grille des caracteristiques devrait etre LE PREMIER enfant de la Progression, obtenu : " + ( _first_child ? _first_child.getAttribute( "class" ) : "aucun" ) );
    } );
} );

TEST.RUNNER.register( "[ASCENDANCE] infos Général = traits, vitesse, sens, langues ; taille = champ existant", function () {
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.GeneralWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _pane                          = document.querySelector( ".property-tab-pane[data-name='" + CHARACTER.GeneralWindow.NAME + "']" );
        TEST.ASSERT.notNull( _pane, "Pre-condition : panneau Général ouvert" );
        if ( !_pane ) {
            return;
        }
        let _area                          = _pane.querySelector( ".area-ancestry-info" );
        TEST.ASSERT.notNull( _area, "La zone des données de l'ascendance devrait etre rendue (.area-ancestry-info)" );
        if ( !_area ) {
            return;
        }
        let _traits                        = _area.querySelectorAll( ".ancestry-info-trait" );
        TEST.ASSERT.equal( _traits.length, 2, "La zone devrait afficher les 2 traits d'Elfe, obtenu : " + _traits.length );
        if ( _traits.length === 2 ) {
            TEST.ASSERT.equal( _traits[ 0 ].textContent, "Elfe", "Le premier trait devrait etre Elfe, obtenu : " + _traits[ 0 ].textContent );
            TEST.ASSERT.equal( _traits[ 1 ].textContent, "Humanoïde", "Le second trait devrait etre Humanoïde, obtenu : " + _traits[ 1 ].textContent );
            // Les badges de traits portent la palette trait (lisible sur fond sombre), pas le noir hérité
            let _trait_style = window.getComputedStyle( _traits[ 0 ] );
            TEST.ASSERT.equal( _trait_style.color, "rgb(240, 208, 208)", "La couleur du badge de trait devrait etre --c-trait-text, obtenu : " + _trait_style.color );
            TEST.ASSERT.equal( _trait_style.backgroundColor, "rgb(92, 26, 26)", "Le fond du badge de trait devrait etre --c-trait-bg, obtenu : " + _trait_style.backgroundColor );
        }
        // La taille reste LE champ existant (body_size, enfant de la race)
        let _size_input                    = _pane.querySelector( ".area-body_size input.value" );
        TEST.ASSERT.notNull( _size_input, "Le champ Taille existant devrait etre rendu (.area-body_size)" );
        if ( _size_input ) {
            TEST.ASSERT.equal( _size_input.value, "M", "Le champ Taille devrait porter la valeur d'Elfe, obtenu : " + _size_input.value );
        }
        // Vitesse : ligne "cle : valeur" dans la zone combat (colonne 5), plus dans la zone informations
        let _speed_line                    = _pane.querySelector( ".area-combat .combat-line[data-name='speed']" );
        TEST.ASSERT.notNull( _speed_line, "La ligne Vitesse devrait etre rendue dans la zone combat (.area-combat .combat-line)" );
        if ( _speed_line ) {
            TEST.ASSERT.equal( _speed_line.textContent, "Vitesse : " + RACES.formatSpeed( CONTROLLER.Character.current_character.getRace().speed ), "La vitesse de marche devrait etre affichee en ligne cle : valeur avec les cases, obtenu : " + _speed_line.textContent );
        }
        TEST.ASSERT.isNull( _area.querySelector( ".property[data-name='speed']" ), "La zone informations ne devrait plus porter la Vitesse (déplacée en zone combat)" );
        // Sens et langues : listes — entrées gérées non retirables
        let _sens_entry                    = TEST_ancestryInfoEntry( _pane, "Vision nocturne" );
        TEST.ASSERT.notNull( _sens_entry, "Le sens d'Elfe devrait etre affiché dans la liste" );
        if ( _sens_entry ) {
            TEST.ASSERT.isNull( _sens_entry.querySelector( ".ancestry-list-remove" ), "Une entrée gérée (base de race) ne devrait pas etre retirable, obtenu : bouton rendu" );
        }
        TEST.ASSERT.notNull( TEST_ancestryInfoEntry( _pane, "Commun" ), "La langue Commun devrait etre affichée" );
        TEST.ASSERT.notNull( TEST_ancestryInfoEntry( _pane, "Elfique" ), "La langue Elfique devrait etre affichée" );
        // La zone reste lecture : l'édition vit dans l'onglet Ajustements
        TEST.ASSERT.equal( _area.querySelectorAll( ".ancestry-list-input" ).length, 0, "La zone du Général ne devrait porter aucun champ d'ajout (lecture seule), obtenu : " + _area.querySelectorAll( ".ancestry-list-input" ).length );
        TEST.ASSERT.equal( _area.querySelectorAll( ".ancestry-list-remove" ).length, 0, "La zone du Général ne devrait porter aucun bouton de retrait (lecture seule), obtenu : " + _area.querySelectorAll( ".ancestry-list-remove" ).length );
    } );
} );

TEST.RUNNER.register( "[ASCENDANCE] zone combat du Général (colonne 5) = CA et vitesse en lignes clé : valeur, sans initiative", function () {
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.GeneralWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _character                     = CONTROLLER.Character.current_character;
        let _pane                          = document.querySelector( ".property-tab-pane[data-name='" + CHARACTER.GeneralWindow.NAME + "']" );
        TEST.ASSERT.notNull( _pane, "Pre-condition : panneau Général ouvert" );
        if ( !_pane ) {
            return;
        }
        let _combat_area                   = _pane.querySelector( ".area-combat" );
        TEST.ASSERT.notNull( _combat_area, "La zone combat devrait etre rendue (.area-combat, colonne 5 sous les PV)" );
        if ( !_combat_area ) {
            return;
        }
        // CA croisée avec le domaine Combat (jamais de valeur figée), ligne "cle : valeur" cliquable
        let _expected_ca                   = _character.getCombat().getArmorClassData( _character ).value;
        let _ca_value                      = _combat_area.querySelector( ".combat-line[data-name='armor_class'] .combat-value" );
        TEST.ASSERT.notNull( _ca_value, "La ligne CA devrait etre rendue (.combat-line[data-name='armor_class'], cliquable vers la popup armor_class)" );
        if ( _ca_value ) {
            TEST.ASSERT.equal( _ca_value.textContent, "" + _expected_ca, "La CA affichée devrait valoir celle du domaine Combat, attendu : " + _expected_ca + ", obtenu : " + _ca_value.textContent );
        }
        // L'Initiative n'est plus réaffichée ici : elle vit sur la ligne "Perception / Initiative" de la zone jets
        TEST.ASSERT.isNull( _combat_area.querySelector( "[data-name='initiative']" ), "La zone combat ne devrait plus porter d'Initiative (déjà dans la zone jets)" );
        // Vitesse en ligne "cle : valeur", calculée depuis la race (jamais de valeur figée)
        let _expected_speed                = _character.getRace().speed;
        let _speed_line                    = _combat_area.querySelector( ".combat-line[data-name='speed']" );
        TEST.ASSERT.notNull( _speed_line, "La ligne Vitesse devrait etre rendue" );
        if ( _speed_line ) {
            TEST.ASSERT.equal( _speed_line.textContent, "Vitesse : " + RACES.formatSpeed( _expected_speed ), "La vitesse affichée devrait venir de la race (mètres + cases), attendu : Vitesse : " + RACES.formatSpeed( _expected_speed ) + ", obtenu : " + _speed_line.textContent );
        }
    } );
} );

TEST.RUNNER.register( "[ASCENDANCE] vitesse en demi-mètres = 7,5m (5c) (Humain 25 ft)", function () {
    // Humain = 25 ft = 7,5 m : l'ancien scrap tronquait à 7 (parseInt sur
    // "7,5 mètres"), la donnée vaut 7.5 et l'affichage ajoute les cases
    TEST_openRacePopup();
    return TEST.clickTab( "body > .popup", "Humain" ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__form__element_changed" );
        return TEST.wait();
    } ).then( function () {
        let _character                  = CONTROLLER.Character.current_character;
        TEST.ASSERT.equal( _character.getRace().getValue(), "Humain", "La race devrait etre Humain" );
        TEST.ASSERT.equal( _character.getRace().speed, 7.5, "La vitesse de Humain devrait valoir 7,5 (25 ft), obtenu : " + _character.getRace().speed );
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.GeneralWindow.NAME );
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _pane                       = document.querySelector( ".property-tab-pane[data-name='" + CHARACTER.GeneralWindow.NAME + "']" );
        let _speed_line                 = _pane ? _pane.querySelector( ".area-combat .combat-line[data-name='speed']" ) : null;
        TEST.ASSERT.notNull( _speed_line, "La ligne Vitesse devrait etre rendue" );
        if ( _speed_line ) {
            TEST.ASSERT.equal( _speed_line.textContent, "Vitesse : 7,5m (5c)", "Affichage « 7,5m (5c) » (virgule + cases), obtenu : " + _speed_line.textContent );
        }
        // Nettoyage : retour à Elfe pour laisser la suite propre
        TEST_openRacePopup();
        return TEST.clickTab( "body > .popup", "Elfe" );
    } ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__form__element_changed" );
        return TEST.wait();
    } ).then( function () {
        let _character                  = CONTROLLER.Character.current_character;
        TEST.ASSERT.equal( _character.getRace().getValue(), "Elfe", "Nettoyage : retour à Elfe, obtenu : " + _character.getRace().getValue() );
    } );
} );

TEST.RUNNER.register( "[ASCENDANCE] onglet Progression allumé + section Elfe 1 sans classe", function () {
    let _character                      = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge" );
    if ( !_character ) {
        return;
    }
    TEST.ASSERT.ok( _character.getRace().isSet() && _character.getClasses().isEmpty(), "Pre-condition : ascendance posee, aucune classe" );
    if ( !_character.getRace().isSet() || !_character.getClasses().isEmpty() ) {
        return;
    }
    let _tab                            = document.querySelector( ".character-sheet-windows .gs-window-element-V2[data-name='" + CHARACTER.LevelUpWindow.NAME + "']" );
    TEST.ASSERT.notNull( _tab, "L'onglet Progression devrait exister" );
    if ( !_tab ) {
        return;
    }
    TEST.ASSERT.notEqual( _tab.getAttribute( "data-visibility-state" ), GS.CONST.VISIBILITY_STATE.DISABLED, "L'onglet Progression devrait etre allumé des le choix de l'ascendance" );
    let _style                          = getComputedStyle( _tab );
    TEST.ASSERT.ok( parseFloat( _style.opacity ) >= 1, "L'onglet Progression ne devrait pas etre grise, obtenu : " + _style.opacity );
    TEST.ASSERT.notEqual( _style.pointerEvents, "none", "L'onglet Progression devrait intercepter les clics, obtenu : " + _style.pointerEvents );
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.LevelUpWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _pane                       = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.LevelUpWindow.NAME + "']" );
        TEST.ASSERT.notNull( _pane, "Le panneau Progression devrait exister" );
        if ( !_pane ) {
            return;
        }
        let _block                      = _pane.querySelector( ".ancestry-up-block[data-ancestry-level-name='1']" );
        TEST.ASSERT.notNull( _block, "La section Elfe 1 devrait etre rendue sans classe (les dons d'ascendance se choisissent a la creation)" );
        if ( !_block ) {
            return;
        }
        TEST.ASSERT.equal( _block.querySelector( ".level-up-block-level-num" ).textContent, "Elfe 1", "Le titre de la section devrait afficher Elfe 1, obtenu : " + _block.querySelector( ".level-up-block-level-num" ).textContent );
        let _feat_row                   = _block.querySelector( ".level-up-row[data-slot-key='ancestry_feat']" );
        TEST.ASSERT.notNull( _feat_row, "La ligne Don ancestral devrait etre rendue sans classe" );
        if ( _feat_row ) {
            TEST.ASSERT.equal( _feat_row.dataset.currentPhase, "RUNNING", "Le don d'ascendance devrait etre en attente, obtenu : " + _feat_row.dataset.currentPhase );
        }
        let _int_modifier               = _character.getCharacteristics().getContentByUUID( CHARACTERISTICS.INT.key ).getModifierValue();
        let _expected_languages          = RACES.getAdditionalLanguagesNumber( _character.getRace().getValue(), _int_modifier );
        let _language_rows              = _block.querySelectorAll( ".level-up-row[data-slot-key^='additional_language_']" );
        TEST.ASSERT.equal( _language_rows.length, _expected_languages, "La section devrait rendre " + _expected_languages + " langue(s) supplementaire(s) (mod INT " + _int_modifier + "), obtenu : " + _language_rows.length );
        TEST.ASSERT.equal( _pane.querySelectorAll( ".level-up-block[data-level-name]" ).length, 0, "Aucune section de classe ne devrait etre rendue sans classe" );
        TEST.ASSERT.isNull( _pane.querySelector( ".level-up-class-selector" ), "Le sélecteur de classe ne devrait pas etre rendu sans classe" );
    } );
} );


function TEST_openLegacyPopup() {
    // le onclick reel du champ heritage (cf _component_interface.js)
    MANAGER.EventManagerV2.doActionAfter(
        { target: document.querySelector( ".grid-area.area-legacy input" ), button: 0, stopPropagation: function () {} },
        "event__property_popup__open",
        { "property_name": "legacy" }
    );
}

TEST.RUNNER.register( "[ASCENDANCE] traits de l'héritage affichés dans le Général (dédupliqués)", function () {
    let _character                      = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge (Elfe pose par ce scenario)" );
    TEST.ASSERT.ok( _character && _character.getRace().isSet(), "Pre-condition : ascendance posee" );
    if ( !_character || !_character.getRace().isSet() ) {
        return;
    }
    // Sang-dragon est un heritage polyvalent, disponible depuis l'Elfe
    TEST_openLegacyPopup();
    return TEST.clickTab( "body > .popup", "Sang-dragon" ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__form__element_changed" );
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.equal( _character.getLegacy().getValue(), "Sang-dragon", "L'héritage devrait etre posé, obtenu : " + _character.getLegacy().getValue() );
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.GeneralWindow.NAME );
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _pane                           = document.querySelector( ".property-tab-pane[data-name='" + CHARACTER.GeneralWindow.NAME + "']" );
        let _area                           = _pane ? _pane.querySelector( ".area-ancestry-info" ) : null;
        TEST.ASSERT.notNull( _area, "La zone des données de l'ascendance devrait etre rendue" );
        if ( !_area ) {
            return;
        }
        let _race_traits                    = _character.getRace().traits || [];
        let _legacy_traits                  = ( LEGACIES.getDataByName( "Sang-dragon" ).traits || [] );
        let _traits                         = _area.querySelectorAll( ".ancestry-info-trait" );
        let _texts                          = [];
        for ( let i = 0, _size_i = _traits.length; i < _size_i; i++ ) {
            _texts.push( _traits[ i ].textContent.toLowerCase() );
        }
        TEST.ASSERT.equal( _traits.length, _race_traits.length + _legacy_traits.length, "La zone devrait afficher les traits de la race + ceux de l'héritage (" + ( _race_traits.length + _legacy_traits.length ) + "), obtenu : " + _traits.length + " [" + _texts.join( ", " ) + "]" );
        TEST.ASSERT.ok( _texts.indexOf( "sang-dragon" ) !== -1, "Le trait sang-dragon de l'héritage devrait etre affiché, obtenu : [" + _texts.join( ", " ) + "]" );
        TEST.ASSERT.ok( _texts.indexOf( "peu courant" ) !== -1, "Le trait peu courant de l'héritage devrait etre affiché" );
        let _seen                           = {};
        let _dup                            = false;
        for ( let i = 0, _size_i = _texts.length; i < _size_i; i++ ) {
            if ( _seen[ _texts[ i ] ] ) {
                _dup = true;
            }
            _seen[ _texts[ i ] ] = true;
        }
        TEST.ASSERT.notOk( _dup, "Aucun trait ne devrait etre affiché en double" );
        // Nettoyage : retour à Aucun pour laisser la suite propre
        TEST_openLegacyPopup();
        return TEST.clickTab( "body > .popup", LEGACIES.default_value ).then( function () {
            CONTROLLER.Character.doActionAfter( "event__form__element_changed" );
            return TEST.wait();
        } ).then( function () {
            TEST.ASSERT.equal( _character.getLegacy().getValue(), LEGACIES.default_value, "Nettoyage : l'héritage devrait revenir à " + LEGACIES.default_value + ", obtenu : " + _character.getLegacy().getValue() );
            return TEST.clickTab( ".character-sheet-windows", CHARACTER.GeneralWindow.NAME );
        } ).then( function () {
            return TEST.wait();
        } ).then( function () {
            let _pane2                      = document.querySelector( ".property-tab-pane[data-name='" + CHARACTER.GeneralWindow.NAME + "']" );
            let _traits2                    = _pane2 ? _pane2.querySelectorAll( ".area-ancestry-info .ancestry-info-trait" ) : [];
            TEST.ASSERT.equal( _traits2.length, ( _character.getRace().traits || [] ).length, "De retour à " + LEGACIES.default_value + ", seuls les traits de la race devraient rester, obtenu : " + _traits2.length );
        } );
    } );
} );
