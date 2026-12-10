"use strict";
/**
 * Scenario : ONGLETS
 * Le groupe d'onglets de la fiche sur une page vide : nombre, onglet actif
 * (objet, DOM, style), libelles. Plus AUCUN onglet n'est conditionnel
 * (decision utilisateur : tout s'affiche, tout le temps — l'ancienne
 * fenêtre Niveau a disparu, le total PV vit dans la Progression avec sa
 * popup de détail), clic sur la Progression depuis la page vide et retour
 * sur l'onglet general.
 */

TEST.RUNNER.register( "[ONGLETS] nombre = 9", function () {
    let _character                      = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character && _character.windows, "Pre-condition : personnage et fenetres charges" );
    if ( !_character || !_character.windows ) {
        return;
    }
    TEST.ASSERT.equal( _character.windows.contents.length, 9, "Le groupe devrait contenir 9 fenetres, obtenu : " + _character.windows.contents.length );
    let _windows_dom                     = document.querySelectorAll( ".character-sheet-windows .gs-window-element-V2" );
    TEST.ASSERT.equal( _windows_dom.length, 9, "Les 9 onglets devraient etre rendus dans le DOM, trouve : " + _windows_dom.length );
} );

TEST.RUNNER.register( "[ONGLETS] actif = Général", function () {
    let _character                      = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character && _character.windows, "Pre-condition : personnage et fenetres charges" );
    if ( !_character || !_character.windows ) {
        return;
    }
    let _active_window                   = _character.windows.getActiveWindow();
    TEST.ASSERT.notNull( _active_window, "Une fenetre active devrait etre definie" );
    if ( !_active_window ) {
        return;
    }
    TEST.ASSERT.equal( _active_window.getName(), CHARACTER.GeneralWindow.NAME, "Fenetre active" );
    TEST.ASSERT.ok( _active_window.isPhase( GS.OBJECT.CONST.PHASE.RUNNING ), "La fenetre active devrait etre en phase RUNNING" );
    let _running_tabs                    = document.querySelectorAll( ".character-sheet-windows .gs-window-element-V2[data-current-phase='RUNNING']" );
    TEST.ASSERT.equal( _running_tabs.length, 1, "Un seul onglet devrait porter data-current-phase='RUNNING' dans le DOM, trouve : " + _running_tabs.length );
    if ( _running_tabs.length === 1 ) {
        TEST.ASSERT.equal( _running_tabs[ 0 ].getAttribute( "data-name" ), CHARACTER.GeneralWindow.NAME, "L'onglet RUNNING devrait etre general_sheet (sans cet attribut, aucun style d'onglet actif)" );
    }
} );

TEST.RUNNER.register( "[ONGLETS] style actif = doré", function () {
    let _running_tabs                    = document.querySelectorAll( ".character-sheet-windows .gs-window-element-V2[data-current-phase='RUNNING']" );
    TEST.ASSERT.equal( _running_tabs.length, 1, "Pre-condition : un onglet actif dans le DOM" );
    if ( _running_tabs.length !== 1 ) {
        return;
    }
    let _active_div                      = _running_tabs[ 0 ].querySelector( ".gs-div-tab" );
    TEST.ASSERT.notNull( _active_div, "L'onglet actif devrait contenir un div.gs-div-tab" );
    if ( !_active_div ) {
        return;
    }
    let _active_color                    = TEST.computedStyleInstant( _active_div.querySelector( ".gs-label" ), "color" );
    TEST.ASSERT.ok( _active_color.indexOf( "240, 216, 144" ) !== -1, "Le libellé de l'onglet actif devrait etre crème (var(--c-text-gold), #F0D890), obtenu : " + _active_color );
    let _inactive_tab                    = document.querySelector( ".character-sheet-windows .gs-window-element-V2[data-name='" + CHARACTER.LibraryWindow.NAME + "']" );
    if ( _inactive_tab ) {
        let _inactive_div                = _inactive_tab.querySelector( ".gs-div-tab" );
        if ( _inactive_div ) {
            let _inactive_color          = TEST.computedStyleInstant( _inactive_div.querySelector( ".gs-label" ), "color" );
            TEST.ASSERT.ok( _inactive_color.indexOf( "240, 216, 144" ) === -1, "L'onglet inactif ne devrait pas avoir le libellé crème (le style actif ne s'applique qu'au RUNNING), obtenu : " + _inactive_color );
        }
    }
} );

TEST.RUNNER.register( "[ONGLETS] libelles en francais", function () {
    let _expected_labels                 = [
        { name: CHARACTER.GeneralWindow.NAME,        label: "Général" },
        { name: CHARACTER.CombatWindow.NAME,         label: "Aventure" },
        { name: CHARACTER.StuffsWindow.NAME,        label: "Équipement" },
        { name: CHARACTER.LibraryWindow.NAME,          label: "Bibliothèque" },
        { name: CHARACTER.SpellsWindow.NAME,          label: "Sorts" },
        { name: CHARACTER.AdjustmentsWindow.NAME,    label: "Ajustements" },
        { name: CHARACTER.LevelUpWindow.NAME,        label: "Progression" },
        { name: CHARACTER.NotesWindow.NAME,          label: "Notes" },
        { name: CHARACTER.NotificationsWindow.NAME,  label: "Notifications" }
    ];
    for ( let i = 0, _size_i = _expected_labels.length; i < _size_i; i++ ) {
        let _expected                     = _expected_labels[ i ];
        let _tab                          = document.querySelector( ".character-sheet-windows .gs-window-element-V2[data-name='" + _expected.name + "']" );
        TEST.ASSERT.notNull( _tab, "L'onglet " + _expected.name + " devrait exister dans le DOM" );
        if ( !_tab ) {
            continue;
        }
        let _label                        = _tab.querySelector( ".gs-label" );
        TEST.ASSERT.notNull( _label, "L'onglet " + _expected.name + " devrait afficher un libelle (div.gs-label)" );
        if ( !_label ) {
            continue;
        }
        TEST.ASSERT.equal( _label.textContent, _expected.label, "Libelle de l'onglet " + _expected.name );
    }
} );

TEST.RUNNER.register( "[ONGLETS] ordre = Général, Aventure, Notifications, Équipement, Notes, Bibliothèque, Sorts, Progression, Ajustements", function () {
    let _expected_order = [
        CHARACTER.GeneralWindow.NAME,
        CHARACTER.CombatWindow.NAME,
        CHARACTER.NotificationsWindow.NAME,
        CHARACTER.StuffsWindow.NAME,
        CHARACTER.NotesWindow.NAME,
        CHARACTER.LibraryWindow.NAME,
        CHARACTER.SpellsWindow.NAME,
        CHARACTER.LevelUpWindow.NAME,
        CHARACTER.AdjustmentsWindow.NAME
    ];
    let _tabs_dom      = document.querySelectorAll( ".character-sheet-windows .gs-window-element-V2" );
    TEST.ASSERT.equal( _tabs_dom.length, _expected_order.length, "Les " + _expected_order.length + " onglets devraient etre rendus, trouve : " + _tabs_dom.length );
    for ( let i = 0, _size_i = _tabs_dom.length; i < _size_i; i++ ) {
        TEST.ASSERT.equal( _tabs_dom[ i ].getAttribute( "data-name" ), _expected_order[ i ], "L'onglet en position " + ( i + 1 ) + " devrait etre " + _expected_order[ i ] + ", obtenu : " + _tabs_dom[ i ].getAttribute( "data-name" ) );
    }
} );

TEST.RUNNER.register( "[ONGLETS] Progression = actif sur page vide", function () {
    // Aucune fenêtre n'est conditionnelle (decision utilisateur) : la
    // Progression s'ouvre meme sans ascendance
    let _tab                             = document.querySelector( ".character-sheet-windows .gs-window-element-V2[data-name='" + CHARACTER.LevelUpWindow.NAME + "']" );
    TEST.ASSERT.notNull( _tab, "L'onglet Progression devrait exister" );
    if ( !_tab ) {
        return;
    }
    TEST.ASSERT.notEqual( _tab.getAttribute( "data-visibility-state" ), GS.CONST.VISIBILITY_STATE.DISABLED, "L'onglet Progression ne devrait pas porter l'etat disabled sur page vide" );
    let _style                           = getComputedStyle( _tab );
    TEST.ASSERT.ok( parseFloat( _style.opacity ) >= 1, "L'onglet Progression ne devrait pas etre grise, obtenu : " + _style.opacity );
    TEST.ASSERT.notEqual( _style.pointerEvents, "none", "L'onglet Progression devrait intercepter les clics, obtenu : " + _style.pointerEvents );
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.LevelUpWindow.NAME ).then( function () {
        let _character                   = CONTROLLER.Character.current_character;
        TEST.ASSERT.equal( _character.windows.getActiveWindow().getName(), CHARACTER.LevelUpWindow.NAME, "Le clic sur Progression devrait activer la fenetre (aucune condition)" );
    } );
} );

TEST.RUNNER.register( "[ONGLETS] Ajustements = actif sur page vide", function () {
    // L'édition du personnage ne dépend d'aucune pré-condition : l'onglet
    // reste actif même sans ascendance ni classe (comme Bibliothèque)
    let _tab                             = document.querySelector( ".character-sheet-windows .gs-window-element-V2[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
    TEST.ASSERT.notNull( _tab, "L'onglet Ajustements devrait exister" );
    if ( !_tab ) {
        return;
    }
    TEST.ASSERT.notEqual( _tab.getAttribute( "data-visibility-state" ), GS.CONST.VISIBILITY_STATE.DISABLED, "L'onglet Ajustements ne devrait pas porter l'etat disabled sur page vide" );
    let _style                           = getComputedStyle( _tab );
    TEST.ASSERT.ok( parseFloat( _style.opacity ) >= 1, "L'onglet Ajustements ne devrait pas etre grise, obtenu : " + _style.opacity );
    TEST.ASSERT.notEqual( _style.pointerEvents, "none", "L'onglet Ajustements devrait intercepter les clics, obtenu : " + _style.pointerEvents );
} );

TEST.RUNNER.register( "[ONGLETS] Sorts = actif sur page vide", function () {
    // Le repertoire de sorts ne depend d AUCUNE pre-condition : l onglet reste actif meme sans ascendance ni classe (comme Bibliothèque et Ajustements)
    let _tab                             = document.querySelector( ".character-sheet-windows .gs-window-element-V2[data-name='" + CHARACTER.SpellsWindow.NAME + "']" );
    TEST.ASSERT.notNull( _tab, "L onglet Sorts devrait exister" );
    if ( !_tab ) {
        return;
    }
    TEST.ASSERT.notEqual( _tab.getAttribute( "data-visibility-state" ), GS.CONST.VISIBILITY_STATE.DISABLED, "L onglet Sorts ne devrait pas porter l etat disabled sur page vide" );
    let _style                           = getComputedStyle( _tab );
    TEST.ASSERT.ok( parseFloat( _style.opacity ) >= 1, "L onglet Sorts ne devrait pas etre grise, obtenu : " + _style.opacity );
    TEST.ASSERT.notEqual( _style.pointerEvents, "none", "L onglet Sorts devrait intercepter les clics, obtenu : " + _style.pointerEvents );
} );

TEST.RUNNER.register( "[ONGLETS] clic Bibliothèque → actif = Bibliothèque", function () {
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.LibraryWindow.NAME ).then( function () {
        return TEST.waitTabActive( CHARACTER.LibraryWindow.NAME );
    } ).then( function () {
        let _character                   = CONTROLLER.Character.current_character;
        TEST.ASSERT.equal( _character.windows.getActiveWindow().getName(), CHARACTER.LibraryWindow.NAME, "Fenetre active apres le clic" );
        let _running_tabs                = document.querySelectorAll( ".character-sheet-windows .gs-window-element-V2[data-current-phase='RUNNING']" );
        TEST.ASSERT.equal( _running_tabs.length, 1, "Un seul onglet RUNNING" );
        if ( _running_tabs.length === 1 ) {
            TEST.ASSERT.equal( _running_tabs[ 0 ].getAttribute( "data-name" ), CHARACTER.LibraryWindow.NAME, "Onglet RUNNING" );
            let _lib_color               = TEST.computedStyleInstant( _running_tabs[ 0 ].querySelector( ".gs-label" ), "color" );
            TEST.ASSERT.ok( _lib_color.indexOf( "240, 216, 144" ) !== -1, "L'onglet Bibliothèque actif devrait avoir le libellé crème, obtenu : " + _lib_color );
        }
        let _pane                        = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.LibraryWindow.NAME + "']" );
        TEST.ASSERT.notNull( _pane, "Le panneau Bibliothèque devrait exister" );
        if ( _pane ) {
            TEST.ASSERT.notOk( _pane.classList.contains( "gs-hidden" ), "Le panneau Bibliothèque devrait etre visible apres le clic" );
            TEST.ASSERT.notNull( _pane.querySelector( ".library-window" ), "La fenêtre Bibliothèque (.library-window) devrait etre rendue" );
            TEST.ASSERT.notNull( _pane.querySelector( ".library-filters" ), "Les sujets et filtres de la Bibliothèque devraient etre rendus apres le clic" );
        }
    } );
} );

TEST.RUNNER.register( "[ONGLETS] retour sur Général → actif = Général", function () {
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.GeneralWindow.NAME ).then( function () {
        return TEST.waitTabActive( CHARACTER.GeneralWindow.NAME );
    } ).then( function () {
        let _character                   = CONTROLLER.Character.current_character;
        TEST.ASSERT.equal( _character.windows.getActiveWindow().getName(), CHARACTER.GeneralWindow.NAME, "Fenetre active apres le retour" );
        let _running_tabs                = document.querySelectorAll( ".character-sheet-windows .gs-window-element-V2[data-current-phase='RUNNING']" );
        TEST.ASSERT.equal( _running_tabs.length, 1, "Un seul onglet RUNNING" );
        if ( _running_tabs.length === 1 ) {
            TEST.ASSERT.equal( _running_tabs[ 0 ].getAttribute( "data-name" ), CHARACTER.GeneralWindow.NAME, "L'onglet RUNNING devrait etre general_sheet" );
        }
        let _general_color               = TEST.computedStyleInstant( _running_tabs[ 0 ].querySelector( ".gs-label" ), "color" );
        TEST.ASSERT.ok( _general_color.indexOf( "240, 216, 144" ) !== -1, "L'onglet Général devrait avoir le libellé crème à nouveau, obtenu : " + _general_color );
        let _library_pane                  = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.LibraryWindow.NAME + "']" );
        if ( _library_pane ) {
            TEST.ASSERT.ok( _library_pane.classList.contains( "gs-hidden" ), "Le panneau Bibliothèque devrait etre masque a nouveau" );
        }
    } );
} );
