"use strict";
/**
 * [NOTES] parcours indépendant (RESET) : l'onglet Notes, dernier de la
 * navigation, sans pré-condition. Informations libres (rencontres, lieux...)
 * groupées par catégorie saisie librement à l'ajout.
 *  1. Page vide : formulaire d'ajout (catégorie + titre + texte + Valider),
 *     aucune section, ligne « Rien ici pour le moment », onglet actif.
 *  2. Ajout par gestes réels (champs remplis, clic Valider) sur deux
 *     catégories : une section par catégorie dans l'ordre d'apparition,
 *     entrée = titre + texte, domaine et save à jour.
 *  3. Édition par la roue crantée : popup ouverte pré-remplie, texte modifié
 *     au Valider, entrée et domaine à jour, popup refermée.
 *  4. Retrait par la croix (la section vidée disparaît) puis par le bouton
 *     Retirer de la popup.
 *  5. Save → load en mémoire : catégories, entrées et textes restaurés.
 */

function TEST_notesPane() {
    return document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.NotesWindow.NAME + "']" );
}

function TEST_notesFillAddRow( category, title, text ) {
    let _row = TEST_notesPane().querySelector( ".notes-add-row" );
    _row.querySelector( '[data-name="note-category"]' ).value = category;
    _row.querySelector( '[data-name="note-title"]' ).value = title;
    _row.querySelector( '[data-name="note-text"]' ).value = text;
    _row.querySelector( ".notes-add-button" ).click();
}

TEST.RUNNER.register( "[NOTES] page vide = formulaire d'ajout, aucune section, onglet actif sans pré-condition", function () {
    TEST.RESET.sheet();
    let _tab                             = document.querySelector( ".character-sheet-windows .gs-window-element-V2[data-name='" + CHARACTER.NotesWindow.NAME + "']" );
    TEST.ASSERT.notNull( _tab, "L'onglet Notes devrait exister dans la barre" );
    if ( !_tab ) {
        return;
    }
    TEST.ASSERT.notEqual( _tab.getAttribute( "data-visibility-state" ), GS.CONST.VISIBILITY_STATE.DISABLED, "L'onglet Notes ne devrait pas etre desactive sur page vide" );
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.NotesWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _character                   = CONTROLLER.Character.current_character;
        TEST.ASSERT.equal( _character.windows.getActiveWindow().getName(), CHARACTER.NotesWindow.NAME, "Le clic devrait activer l'onglet Notes" );
        let _window                      = TEST_notesPane().querySelector( ".notes-window" );
        TEST.ASSERT.notNull( _window, "La fenêtre .notes-window devrait etre rendue" );
        if ( !_window ) {
            return;
        }
        let _row                         = _window.querySelector( ".notes-add-row" );
        TEST.ASSERT.notNull( _row, "La ligne d'ajout devrait etre rendue" );
        if ( _row ) {
            TEST.ASSERT.equal( _row.querySelectorAll( ".notes-add-input" ).length, 2, "La ligne d'ajout devrait porter deux champs (catégorie, titre), obtenu : " + _row.querySelectorAll( ".notes-add-input" ).length );
            TEST.ASSERT.notNull( _row.querySelector( "textarea.notes-add-text" ), "La ligne d'ajout devrait porter un textarea pour le texte" );
            TEST.ASSERT.notNull( _row.querySelector( ".notes-add-button" ), "La ligne d'ajout devrait porter son bouton Valider" );
        }
        TEST.ASSERT.equal( _window.querySelectorAll( ".notes-section" ).length, 0, "Aucune section ne devrait etre rendue sur page vide, obtenu : " + _window.querySelectorAll( ".notes-section" ).length );
        TEST.ASSERT.notNull( _window.querySelector( ".notes-empty" ), "La ligne « Rien ici pour le moment » devrait etre rendue" );
        TEST.ASSERT.equal( _character.getNotes().getSize(), 0, "Le domaine notes devrait etre vide" );
    } );
} );

TEST.RUNNER.register( "[NOTES] ajout par gestes réels = section par catégorie dans l'ordre, entrée titre + texte, domaine et save", function () {
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.NotesWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        TEST_notesFillAddRow( "Rencontres", "Bartolemy le borgne", "Aubergiste de Fondperche.\nIl me doit 50 po." );
        return TEST.wait();
    } ).then( function () {
        TEST_notesFillAddRow( "Lieux", "Fondperche", "Village de pêcheurs sur la côte." );
        return TEST.wait();
    } ).then( function () {
        let _character                   = CONTROLLER.Character.current_character;
        let _window                      = TEST_notesPane().querySelector( ".notes-window" );
        let _sections                    = _window.querySelectorAll( ".notes-section" );
        TEST.ASSERT.equal( _sections.length, 2, "Deux sections devraient etre rendues, obtenu : " + _sections.length );
        let _category_order              = [];
        for ( let i = 0, _size_i = _sections.length; i < _size_i; i++ ) {
            _category_order.push( _sections[ i ].getAttribute( "data-category" ) );
        }
        TEST.ASSERT.equal( _category_order.join( "|" ), "Rencontres|Lieux", "Les sections devraient suivre l'ordre d'apparition des catégories, obtenu : " + _category_order.join( "|" ) );
        TEST.ASSERT.isNull( _window.querySelector( ".notes-empty" ), "La ligne vide ne devrait plus etre rendue quand des notes existent" );
        let _entry                       = _window.querySelector( ".notes-entry[data-uuid='Rencontres__Bartolemy le borgne']" );
        TEST.ASSERT.notNull( _entry, "L'entrée devrait porter son data-uuid categorie__titre" );
        if ( _entry ) {
            TEST.ASSERT.equal( _entry.querySelector( ".notes-entry-title" ).textContent, "Bartolemy le borgne", "Le titre de l'entrée" );
            TEST.ASSERT.equal( _entry.querySelector( ".notes-entry-text" ).textContent, "Aubergiste de Fondperche.\nIl me doit 50 po.", "Le texte de l'entrée devrait garder ses retours à la ligne" );
            TEST.ASSERT.notNull( _entry.querySelector( ".notes-entry-edit" ), "L'entrée devrait porter sa roue crantée" );
            TEST.ASSERT.notNull( _entry.querySelector( ".notes-entry-remove" ), "L'entrée devrait porter sa croix de retrait" );
        }
        let _notes                       = _character.getNotes();
        TEST.ASSERT.equal( _notes.getSize(), 2, "Le domaine devrait contenir deux notes, obtenu : " + _notes.getSize() );
        let _note                        = _notes.getContentByUUID( "Rencontres__Bartolemy le borgne" );
        TEST.ASSERT.notNull( _note, "La note devrait etre retrouvée par son uuid" );
        if ( _note ) {
            TEST.ASSERT.equal( _note.getCategory(), "Rencontres", "Catégorie de la note" );
            TEST.ASSERT.equal( _note.getText(), "Aubergiste de Fondperche.\nIl me doit 50 po.", "Texte de la note dans le domaine" );
        }
        let _saved_notes                 = _character.getDataToSave().notes;
        TEST.ASSERT.ok( _saved_notes && _saved_notes.length === 2, "Le save devrait porter les deux notes, obtenu : " + JSON.stringify( _saved_notes ) );
    } );
} );

TEST.RUNNER.register( "[NOTES] édition par la roue = popup pré-remplie, Valider applique et referme", function () {
    let _entry                           = TEST_notesPane().querySelector( ".notes-entry[data-uuid='Rencontres__Bartolemy le borgne']" );
    TEST.ASSERT.notNull( _entry, "Pre-condition : l'entrée à éditer devrait etre rendue" );
    if ( !_entry ) {
        return;
    }
    _entry.querySelector( ".notes-entry-edit" ).click();
    return TEST.wait().then( function () {
        let _popup                       = document.querySelector( "body > .popup .notes-edit-popup" );
        TEST.ASSERT.notNull( _popup, "La popup d'édition devrait s'ouvrir au clic de la roue" );
        if ( !_popup ) {
            return;
        }
        TEST.ASSERT.equal( _popup.querySelector( '[data-name="note-category"]' ).value, "Rencontres", "La catégorie devrait pré-remplir la popup" );
        TEST.ASSERT.equal( _popup.querySelector( '[data-name="note-title"]' ).value, "Bartolemy le borgne", "Le titre devrait pré-remplir la popup" );
        TEST.ASSERT.equal( _popup.querySelector( '[data-name="note-text"]' ).value, "Aubergiste de Fondperche.\nIl me doit 50 po.", "Le texte devrait pré-remplir la popup" );
        _popup.querySelector( '[data-name="note-text"]' ).value = "Texte modifié au Valider.";
        _popup.querySelector( ".popup-up-valid" ).click();
        return TEST.wait();
    } ).then( function () {
        let _character                   = CONTROLLER.Character.current_character;
        let _note                        = _character.getNotes().getContentByUUID( "Rencontres__Bartolemy le borgne" );
        TEST.ASSERT.notNull( _note, "La note devrait toujours exister (même uuid)" );
        if ( _note ) {
            TEST.ASSERT.equal( _note.getText(), "Texte modifié au Valider.", "Le domaine devrait porter le texte modifié, obtenu : [" + _note.getText() + "]" );
        }
        let _entry                       = TEST_notesPane().querySelector( ".notes-entry[data-uuid='Rencontres__Bartolemy le borgne'] .notes-entry-text" );
        TEST.ASSERT.notNull( _entry, "L'entrée devrait etre re-rendue" );
        if ( _entry ) {
            TEST.ASSERT.equal( _entry.textContent, "Texte modifié au Valider.", "Le DOM devrait afficher le texte modifié" );
        }
        TEST.ASSERT.isNull( document.querySelector( "body > .popup" ), "La popup devrait etre refermée apres le Valider" );
    } );
} );

TEST.RUNNER.register( "[NOTES] retrait par la croix (section vidée disparait) puis par le Retirer de la popup", function () {
    let _entry                           = TEST_notesPane().querySelector( ".notes-entry[data-uuid='Lieux__Fondperche']" );
    TEST.ASSERT.notNull( _entry, "Pre-condition : l'entrée Lieux devrait etre rendue" );
    if ( !_entry ) {
        return;
    }
    _entry.querySelector( ".notes-entry-remove" ).click();
    return TEST.wait().then( function () {
        let _character                   = CONTROLLER.Character.current_character;
        TEST.ASSERT.isNull( _character.getNotes().getContentByUUID( "Lieux__Fondperche" ), "La note devrait etre retiree du domaine" );
        let _window                      = TEST_notesPane().querySelector( ".notes-window" );
        TEST.ASSERT.isNull( _window.querySelector( ".notes-section[data-category='Lieux']" ), "La section vidée devrait disparaitre" );
        TEST.ASSERT.equal( _window.querySelectorAll( ".notes-section" ).length, 1, "Une seule section devrait rester, obtenu : " + _window.querySelectorAll( ".notes-section" ).length );
        // Retrait par le bouton Retirer de la popup d'édition
        let _last_entry                  = _window.querySelector( ".notes-entry[data-uuid='Rencontres__Bartolemy le borgne']" );
        TEST.ASSERT.notNull( _last_entry, "La dernière note devrait etre rendue" );
        if ( !_last_entry ) {
            return;
        }
        _last_entry.querySelector( ".notes-entry-edit" ).click();
        return TEST.wait();
    } ).then( function () {
        let _popup                       = document.querySelector( "body > .popup .notes-edit-popup" );
        TEST.ASSERT.notNull( _popup, "La popup devrait s'ouvrir pour la dernière note" );
        if ( !_popup ) {
            return;
        }
        _popup.querySelector( ".notes-edit-popup-remove-button" ).click();
        return TEST.wait();
    } ).then( function () {
        let _character                   = CONTROLLER.Character.current_character;
        TEST.ASSERT.equal( _character.getNotes().getSize(), 0, "Le domaine devrait etre vide apres le Retirer de la popup, obtenu : " + _character.getNotes().getSize() );
        let _window                      = TEST_notesPane().querySelector( ".notes-window" );
        TEST.ASSERT.equal( _window.querySelectorAll( ".notes-section" ).length, 0, "Plus aucune section ne devrait etre rendue" );
        TEST.ASSERT.notNull( _window.querySelector( ".notes-empty" ), "La ligne vide devrait revenir" );
        TEST.ASSERT.isNull( document.querySelector( "body > .popup" ), "La popup devrait etre refermée apres le Retirer" );
    } );
} );

TEST.RUNNER.register( "[NOTES] save → load en mémoire restaure catégories, entrées et textes", function () {
    let _character                       = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge" );
    if ( !_character ) {
        return;
    }
    _character.getNotes().addNote( "Rencontres", "Sœur Agnès", "Prêtresse de Desna." );
    _character.getNotes().addNote( "Quêtes", "Retrouver la fiole de maman", "Volée pendant l'enterrement." );
    let _saved                           = _character.getDataToSave();
    TEST.ASSERT.ok( _saved.notes && _saved.notes.length === 2, "Le save devrait porter deux notes, obtenu : " + JSON.stringify( _saved.notes ) );
    let _reloaded                        = new CHARACTER.Current();
    _reloaded.updateData( _saved );
    _reloaded.doActionAfter( "event__data_loaded__done", { "param__current_character__object": _reloaded } );
    let _notes                           = _reloaded.getNotes();
    TEST.ASSERT.equal( _notes.getSize(), 2, "La relecture devrait restaurer les deux notes, obtenu : " + _notes.getSize() );
    TEST.ASSERT.equal( _notes.getCategories().join( "|" ), "Rencontres|Quêtes", "Les catégories devraient etre restaurées dans l'ordre, obtenu : " + _notes.getCategories().join( "|" ) );
    let _note                            = _notes.getContentByUUID( "Rencontres__Sœur Agnès" );
    TEST.ASSERT.notNull( _note, "La note devrait etre retrouvée par son uuid apres relecture" );
    if ( _note ) {
        TEST.ASSERT.equal( _note.getTitle(), "Sœur Agnès", "Titre relu" );
        TEST.ASSERT.equal( _note.getText(), "Prêtresse de Desna.", "Texte relu" );
    }
    let _quest                           = _notes.getContentByUUID( "Quêtes__Retrouver la fiole de maman" );
    TEST.ASSERT.notNull( _quest, "La seconde note devrait etre relue" );
    if ( _quest ) {
        TEST.ASSERT.equal( _quest.getCategory(), "Quêtes", "Catégorie relue" );
    }
} );
