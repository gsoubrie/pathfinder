"use strict";
/**
 * [NOTES] parcours indépendant (RESET) : l'onglet Notes, dernier de la
 * navigation, sans pré-condition. Liste triable (Round 120, POC validé) :
 * en-têtes Catégorie/Titre cliquables, puces de filtre par catégorie,
 * recherche full-text en tags (Entrée ou « + »), lignes dépliables au clic.
 *  1. Page vide : formulaire d'ajout, zone de recherche, puce « Toutes (0)",
 *     état vide, onglet actif.
 *  2. Ajout par gestes réels sur trois catégories : lignes dans l'ordre
 *     d'ajout, puces avec comptes, dépliage/repli au clic, domaine et save.
 *  3. Tri par les en-têtes : titre ▲ puis ▼, catégorie ▲, remise en
 *     « Ordre d'ajout ».
 *  4. Filtre par puce de catégorie.
 *  5. Recherche par tags : commit Entrée et « + », combinaison en ET, croix
 *     de tag, état « aucun résultat », match sur la catégorie.
 *  6. Édition par la roue crantée : popup pré-remplie, Valider applique.
 *  7. Retrait par la croix (la puce de catégorie vidée disparaît) puis par
 *    le Retirer de la popup, retour à l'état vide.
 *  8. Save → load en mémoire : catégories, entrées et textes restaurés.
 *  9. Bouton 🔄 (toolbar, rendu seulement si Firestore est configuré) :
 *     fusionne save.notes du document distant avec les notes locales (note
 *     orpheline conservée, même uuid = version serveur) ; feedback ok /
 *     pas de document distant ; save cohérent après.
 * 10. Catégories prédéfinies : datalist PNJ/Lieux/Info sur le champ
 *     catégorie (ligne d'ajout + popup d'édition), saisie libre acceptée.
 * 11. Réordonnancement par les flèches ↑/↓ (personnelles seulement) :
 *     échange persisté (domaine, DOM, save), voisins AFFICHÉS sous filtre,
 *     flèches grisées en tri Catégorie/Titre et aux bornes, save → load.
 * 12. Filtres par colonne (saisie à la frappe) : un champ discret par
 *     colonne (catégorie, titre, texte) rendu dans la liste juste après
 *     l'en-tête, aligné sur la grille, ET entre colonnes, avec les tags et
 *     la puce, focus conservé ; sans résultat l'en-tête et les filtres
 *     restent visibles, seules les lignes sont masquées.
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

function TEST_notesRowUUIDs() {
    let _rows  = TEST_notesPane().querySelectorAll( ".notes-list-rows .notes-entry" );
    let _uuids = [];
    for ( let i = 0, _size_i = _rows.length; i < _size_i; i++ ) {
        _uuids.push( _rows[ i ].getAttribute( "data-uuid" ) );
    }
    return _uuids.join( "|" );
}

function TEST_notesSearchCommit( value, via_button ) {
    let _input   = TEST_notesPane().querySelector( ".notes-search" );
    _input.value = value;
    if ( via_button ) {
        TEST_notesPane().querySelector( ".notes-search-commit" ).click();
    }
    else {
        _input.dispatchEvent( new KeyboardEvent( "keydown", { "key": "Enter" } ) );
    }
}

function TEST_notesSearchTagValues() {
    let _tags   = TEST_notesPane().querySelectorAll( ".notes-search-tag-value" );
    let _values = [];
    for ( let i = 0, _size_i = _tags.length; i < _size_i; i++ ) {
        _values.push( _tags[ i ].textContent );
    }
    return _values.join( "|" );
}

function TEST_notesChipLabels() {
    let _chips   = TEST_notesPane().querySelectorAll( ".notes-category-chip" );
    let _labels  = [];
    for ( let i = 0, _size_i = _chips.length; i < _size_i; i++ ) {
        _labels.push( _chips[ i ].textContent );
    }
    return _labels.join( "|" );
}

TEST.RUNNER.register( "[NOTES] page vide = formulaire, recherche, puces, état vide, onglet actif sans pré-condition", function () {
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
            TEST.ASSERT.equal( _row.querySelectorAll( ".notes-add-input" ).length, 2, "La ligne d'ajout devrait porter deux champs (catégorie, titre)" );
            TEST.ASSERT.notNull( _row.querySelector( "textarea.notes-add-text" ), "La ligne d'ajout devrait porter un textarea pour le texte" );
            TEST.ASSERT.notNull( _row.querySelector( ".notes-add-button" ), "La ligne d'ajout devrait porter son bouton Valider" );
        }
        TEST.ASSERT.notNull( _window.querySelector( ".notes-search" ), "La zone de recherche devrait etre rendue" );
        TEST.ASSERT.notNull( _window.querySelector( ".notes-search-commit" ), "Le bouton + de la recherche devrait etre rendu" );
        TEST.ASSERT.equal( TEST_notesChipLabels(), "Toutes (0)", "Une seule puce « Toutes (0) » sur page vide, obtenu : " + TEST_notesChipLabels() );
        TEST.ASSERT.equal( _window.querySelectorAll( ".notes-entry" ).length, 0, "Aucune ligne ne devrait etre rendue sur page vide" );
        TEST.ASSERT.notNull( _window.querySelector( ".notes-list-head" ), "L'en-tête de liste devrait etre rendu" );
        TEST.ASSERT.equal( _window.querySelectorAll( ".notes-sortable" ).length, 2, "Deux en-têtes triables (Catégorie, Titre), obtenu : " + _window.querySelectorAll( ".notes-sortable" ).length );
        TEST.ASSERT.ok( !_window.querySelector( ".notes-empty" ).classList.contains( "hidden" ), "L'état vide devrait etre visible" );
        TEST.ASSERT.ok( _window.querySelector( ".notes-no-result" ).classList.contains( "hidden" ), "L'état « aucun résultat » devrait etre masque" );
        TEST.ASSERT.ok( _window.querySelector( ".notes-list" ).classList.contains( "hidden" ), "La liste devrait etre masquee sur page vide" );
        TEST.ASSERT.equal( _character.getNotes().getSize(), 0, "Le domaine notes devrait etre vide" );
    } );
} );

TEST.RUNNER.register( "[NOTES] ajout par gestes réels = lignes dans l'ordre d'ajout, puces avec comptes, dépliage au clic, domaine et save", function () {
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.NotesWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        TEST_notesFillAddRow( "Rencontres", "Bartolemy le borgne", "Aubergiste de Fondperche.\nIl me doit 50 po." );
        return TEST.wait();
    } ).then( function () {
        TEST_notesFillAddRow( "Lieux", "Fondperche", "Village de pêcheurs sur la côte." );
        return TEST.wait();
    } ).then( function () {
        TEST_notesFillAddRow( "Quêtes", "Retrouver la fiole", "Volée pendant l'enterrement. Le collier de la veuve est dans la chapelle." );
        return TEST.wait();
    } ).then( function () {
        let _character                   = CONTROLLER.Character.current_character;
        let _window                      = TEST_notesPane().querySelector( ".notes-window" );
        TEST.ASSERT.equal( _window.querySelectorAll( ".notes-list-rows .notes-entry" ).length, 3, "Trois lignes devraient etre rendues, obtenu : " + _window.querySelectorAll( ".notes-list-rows .notes-entry" ).length );
        TEST.ASSERT.equal( TEST_notesRowUUIDs(), "Rencontres__Bartolemy le borgne|Lieux__Fondperche|Quêtes__Retrouver la fiole", "Par défaut la liste suit l'ordre d'ajout, obtenu : " + TEST_notesRowUUIDs() );
        TEST.ASSERT.equal( TEST_notesChipLabels(), "Toutes (3)|Rencontres (1)|Lieux (1)|Quêtes (1)", "Les puces devraient porter les comptes, obtenu : " + TEST_notesChipLabels() );
        TEST.ASSERT.ok( _window.querySelector( ".notes-list" ).classList.contains( "hidden" ) === false, "La liste devrait etre visible" );
        TEST.ASSERT.ok( _window.querySelector( ".notes-empty" ).classList.contains( "hidden" ), "L'état vide devrait etre masque quand des notes existent" );
        let _entry                       = _window.querySelector( ".notes-entry[data-uuid='Rencontres__Bartolemy le borgne']" );
        TEST.ASSERT.notNull( _entry, "La ligne devrait porter son data-uuid categorie__titre" );
        if ( _entry ) {
            TEST.ASSERT.equal( _entry.querySelector( ".notes-entry-category" ).textContent, "Rencontres", "La puce de catégorie de la ligne" );
            TEST.ASSERT.equal( _entry.querySelector( ".notes-entry-title" ).textContent, "Bartolemy le borgne", "Le titre de la ligne" );
            TEST.ASSERT.equal( _entry.querySelector( ".notes-entry-preview" ).textContent, "Aubergiste de Fondperche.\nIl me doit 50 po.", "L'aperçu de la ligne" );
            TEST.ASSERT.notNull( _entry.querySelector( ".notes-entry-edit" ), "La ligne devrait porter sa roue crantée" );
            TEST.ASSERT.notNull( _entry.querySelector( ".notes-entry-remove" ), "La ligne devrait porter sa croix de retrait" );
        }
        let _notes                       = _character.getNotes();
        TEST.ASSERT.equal( _notes.getSize(), 3, "Le domaine devrait contenir trois notes, obtenu : " + _notes.getSize() );
        let _note                        = _notes.getContentByUUID( "Rencontres__Bartolemy le borgne" );
        TEST.ASSERT.notNull( _note, "La note devrait etre retrouvée par son uuid" );
        if ( _note ) {
            TEST.ASSERT.equal( _note.getText(), "Aubergiste de Fondperche.\nIl me doit 50 po.", "Texte de la note dans le domaine" );
        }
        let _saved_notes                 = _character.getDataToSave().notes;
        TEST.ASSERT.ok( _saved_notes && _saved_notes.length === 3, "Le save devrait porter les trois notes, obtenu : " + JSON.stringify( _saved_notes ) );
        // Dépliage au clic sur la ligne (pas sur les actions)
        _entry.click();
        let _open_entry                  = TEST_notesPane().querySelector( ".notes-entry[data-uuid='Rencontres__Bartolemy le borgne']" );
        TEST.ASSERT.ok( _open_entry.classList.contains( "open" ), "Le clic sur la ligne devrait la déplier" );
        let _full                        = _open_entry.querySelector( ".notes-entry-full" );
        TEST.ASSERT.notNull( _full, "La ligne dépliée devrait porter le texte complet" );
        if ( _full ) {
            TEST.ASSERT.equal( _full.textContent, "Aubergiste de Fondperche.\nIl me doit 50 po.", "Le texte complet devrait garder ses retours à la ligne" );
        }
        TEST.ASSERT.isNull( _open_entry.querySelector( ".notes-entry-preview" ), "L'aperçu devrait etre remplacé par le texte complet" );
        _open_entry.click();
        let _closed_entry                = TEST_notesPane().querySelector( ".notes-entry[data-uuid='Rencontres__Bartolemy le borgne']" );
        TEST.ASSERT.ok( !_closed_entry.classList.contains( "open" ), "Un second clic devrait replier la ligne" );
        TEST.ASSERT.notNull( _closed_entry.querySelector( ".notes-entry-preview" ), "L'aperçu devrait revenir" );
    } );
} );

TEST.RUNNER.register( "[NOTES] tri par les en-têtes = titre ▲ puis ▼, catégorie ▲, remise en ordre d'ajout", function () {
    let _window                          = TEST_notesPane().querySelector( ".notes-window" );
    TEST.ASSERT.notNull( _window, "Pre-condition : la fenêtre devrait etre rendue" );
    if ( !_window ) {
        return;
    }
    let _head_title                      = _window.querySelector( '.notes-sortable[data-sort="title"]' );
    let _head_category                   = _window.querySelector( '.notes-sortable[data-sort="category"]' );
    _head_title.click();
    TEST.ASSERT.equal( TEST_notesRowUUIDs(), "Rencontres__Bartolemy le borgne|Lieux__Fondperche|Quêtes__Retrouver la fiole", "Tri titre croissant (fr), obtenu : " + TEST_notesRowUUIDs() );
    TEST.ASSERT.equal( _window.querySelector( '.notes-sortable[data-sort="title"] .notes-sort-arrow' ).textContent, "▲", "La flèche du tri titre devrait etre ▲" );
    _head_title                          = TEST_notesPane().querySelector( '.notes-sortable[data-sort="title"]' );
    _head_title.click();
    TEST.ASSERT.equal( TEST_notesRowUUIDs(), "Quêtes__Retrouver la fiole|Lieux__Fondperche|Rencontres__Bartolemy le borgne", "Second clic = tri décroissant, obtenu : " + TEST_notesRowUUIDs() );
    TEST.ASSERT.equal( TEST_notesPane().querySelector( '.notes-sortable[data-sort="title"] .notes-sort-arrow' ).textContent, "▼", "La flèche du tri titre devrait etre ▼" );
    _head_category                       = TEST_notesPane().querySelector( '.notes-sortable[data-sort="category"]' );
    _head_category.click();
    TEST.ASSERT.equal( TEST_notesRowUUIDs(), "Lieux__Fondperche|Quêtes__Retrouver la fiole|Rencontres__Bartolemy le borgne", "Tri catégorie croissant (fr), obtenu : " + TEST_notesRowUUIDs() );
    TEST.ASSERT.equal( TEST_notesPane().querySelector( '.notes-sortable[data-sort="category"] .notes-sort-arrow' ).textContent, "▲", "La flèche du tri catégorie devrait etre ▲" );
    TEST.ASSERT.equal( TEST_notesPane().querySelector( '.notes-sortable[data-sort="title"] .notes-sort-arrow' ).textContent, "", "La flèche titre devrait etre effacée" );
    TEST_notesPane().querySelector( ".notes-reset-sort" ).click();
    TEST.ASSERT.equal( TEST_notesRowUUIDs(), "Rencontres__Bartolemy le borgne|Lieux__Fondperche|Quêtes__Retrouver la fiole", "Le bouton « Ordre d'ajout » devrait remettre l'ordre d'ajout, obtenu : " + TEST_notesRowUUIDs() );
    TEST.ASSERT.equal( TEST_notesPane().querySelector( '.notes-sortable[data-sort="category"] .notes-sort-arrow' ).textContent, "", "Plus aucune flèche après la remise" );
} );

TEST.RUNNER.register( "[NOTES] filtre par puce de catégorie", function () {
    let _window                          = TEST_notesPane().querySelector( ".notes-window" );
    TEST.ASSERT.notNull( _window, "Pre-condition : la fenêtre devrait etre rendue" );
    if ( !_window ) {
        return;
    }
    TEST_notesPane().querySelector( '.notes-category-chip[data-category="Lieux"]' ).click();
    TEST.ASSERT.equal( TEST_notesRowUUIDs(), "Lieux__Fondperche", "La puce Lieux ne devrait laisser que sa ligne, obtenu : " + TEST_notesRowUUIDs() );
    TEST.ASSERT.ok( TEST_notesPane().querySelector( '.notes-category-chip[data-category="Lieux"]' ).classList.contains( "active" ), "La puce active devrait etre marquée" );
    TEST.ASSERT.ok( !TEST_notesPane().querySelector( '.notes-category-chip[data-category="all"]' ).classList.contains( "active" ), "La puce Toutes ne devrait plus etre active" );
    TEST_notesPane().querySelector( '.notes-category-chip[data-category="all"]' ).click();
    TEST.ASSERT.equal( _window.querySelectorAll( ".notes-list-rows .notes-entry" ).length, 3, "La puce Toutes devrait tout réafficher, obtenu : " + _window.querySelectorAll( ".notes-list-rows .notes-entry" ).length );
} );

TEST.RUNNER.register( "[NOTES] recherche full-text par tags = commit Entrée et « + », ET, croix de tag, aucun résultat, match catégorie", function () {
    let _window                          = TEST_notesPane().querySelector( ".notes-window" );
    TEST.ASSERT.notNull( _window, "Pre-condition : la fenêtre devrait etre rendue" );
    if ( !_window ) {
        return;
    }
    // Commit par Entrée : le tag matche le texte complet d'une seule note
    TEST_notesSearchCommit( "collier", false );
    TEST.ASSERT.equal( TEST_notesSearchTagValues(), "collier", "Le tag devrait etre posé, obtenu : " + TEST_notesSearchTagValues() );
    TEST.ASSERT.equal( TEST_notesRowUUIDs(), "Quêtes__Retrouver la fiole", "« collier » ne matche que la quête, obtenu : " + TEST_notesRowUUIDs() );
    TEST.ASSERT.equal( TEST_notesPane().querySelector( ".notes-search" ).value, "", "Le champ de recherche devrait etre vidé après le commit" );
    // Commit par le bouton « + » : les tags se combinent en ET → aucun résultat
    TEST_notesSearchCommit( "fondperche", true );
    TEST.ASSERT.equal( TEST_notesSearchTagValues(), "collier|fondperche", "Deux tags posés, obtenu : " + TEST_notesSearchTagValues() );
    TEST.ASSERT.equal( TEST_notesRowUUIDs(), "", "collier ET fondperche ne matchent aucune note, obtenu : " + TEST_notesRowUUIDs() );
    TEST.ASSERT.ok( !TEST_notesPane().querySelector( ".notes-no-result" ).classList.contains( "hidden" ), "L'état « aucun résultat » devrait etre visible" );
    TEST.ASSERT.ok( !TEST_notesPane().querySelector( ".notes-list" ).classList.contains( "hidden" ), "La liste reste visible sans résultat (en-tête et filtres accessibles)" );
    TEST.ASSERT.ok( TEST_notesPane().querySelector( ".notes-list-rows" ).classList.contains( "hidden" ), "Seules les lignes sont masquées sans résultat" );
    // La croix du premier tag le retire seul
    TEST_notesPane().querySelectorAll( ".notes-search-tag-remove" )[ 0 ].click();
    TEST.ASSERT.equal( TEST_notesSearchTagValues(), "fondperche", "Il devrait rester le tag fondperche, obtenu : " + TEST_notesSearchTagValues() );
    TEST.ASSERT.equal( TEST_notesRowUUIDs(), "Rencontres__Bartolemy le borgne|Lieux__Fondperche", "« fondperche » matche le texte de la rencontre et le titre du lieu, obtenu : " + TEST_notesRowUUIDs() );
    // Retrait du dernier tag
    TEST_notesPane().querySelector( ".notes-search-tag-remove" ).click();
    TEST.ASSERT.equal( TEST_notesSearchTagValues(), "", "Plus aucun tag" );
    TEST.ASSERT.equal( TEST_notesPane().querySelectorAll( ".notes-list-rows .notes-entry" ).length, 3, "Les trois lignes devraient revenir, obtenu : " + TEST_notesPane().querySelectorAll( ".notes-list-rows .notes-entry" ).length );
    // Un tag matche aussi la catégorie (insensible à la casse)
    TEST_notesSearchCommit( "quêtes", false );
    TEST.ASSERT.equal( TEST_notesRowUUIDs(), "Quêtes__Retrouver la fiole", "Le tag « quêtes » matche la catégorie, obtenu : " + TEST_notesRowUUIDs() );
    TEST_notesPane().querySelector( ".notes-search-tag-remove" ).click();
    TEST.ASSERT.equal( TEST_notesPane().querySelectorAll( ".notes-list-rows .notes-entry" ).length, 3, "Retrait du tag = les trois lignes reviennent" );
} );

TEST.RUNNER.register( "[NOTES] édition par la roue = popup pré-remplie, Valider applique et referme", function () {
    let _entry                           = TEST_notesPane().querySelector( ".notes-entry[data-uuid='Rencontres__Bartolemy le borgne']" );
    TEST.ASSERT.notNull( _entry, "Pre-condition : la ligne à éditer devrait etre rendue" );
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
        let _preview                     = TEST_notesPane().querySelector( ".notes-entry[data-uuid='Rencontres__Bartolemy le borgne'] .notes-entry-preview" );
        TEST.ASSERT.notNull( _preview, "La ligne devrait etre re-rendue avec son aperçu" );
        if ( _preview ) {
            TEST.ASSERT.equal( _preview.textContent, "Texte modifié au Valider.", "Le DOM devrait afficher le texte modifié" );
        }
        TEST.ASSERT.isNull( document.querySelector( "body > .popup" ), "La popup devrait etre refermée apres le Valider" );
    } );
} );

TEST.RUNNER.register( "[NOTES] retrait par la croix (la puce vidée disparait) puis par le Retirer de la popup, retour à l'état vide", function () {
    let _entry                           = TEST_notesPane().querySelector( ".notes-entry[data-uuid='Lieux__Fondperche']" );
    TEST.ASSERT.notNull( _entry, "Pre-condition : la ligne Lieux devrait etre rendue" );
    if ( !_entry ) {
        return;
    }
    _entry.querySelector( ".notes-entry-remove" ).click();
    return TEST.wait().then( function () {
        let _character                   = CONTROLLER.Character.current_character;
        TEST.ASSERT.isNull( _character.getNotes().getContentByUUID( "Lieux__Fondperche" ), "La note devrait etre retiree du domaine" );
        TEST.ASSERT.equal( TEST_notesRowUUIDs(), "Rencontres__Bartolemy le borgne|Quêtes__Retrouver la fiole", "La ligne devrait disparaitre, obtenu : " + TEST_notesRowUUIDs() );
        TEST.ASSERT.equal( TEST_notesChipLabels(), "Toutes (2)|Rencontres (1)|Quêtes (1)", "La puce de la catégorie vidée devrait disparaitre, obtenu : " + TEST_notesChipLabels() );
        // Retrait par le bouton Retirer de la popup d'édition
        let _quest_entry                 = TEST_notesPane().querySelector( ".notes-entry[data-uuid='Quêtes__Retrouver la fiole']" );
        TEST.ASSERT.notNull( _quest_entry, "La note Quêtes devrait etre rendue" );
        if ( !_quest_entry ) {
            return;
        }
        _quest_entry.querySelector( ".notes-entry-edit" ).click();
        return TEST.wait();
    } ).then( function () {
        let _popup                       = document.querySelector( "body > .popup .notes-edit-popup" );
        TEST.ASSERT.notNull( _popup, "La popup devrait s'ouvrir pour la note Quêtes" );
        if ( !_popup ) {
            return;
        }
        _popup.querySelector( ".notes-edit-popup-remove-button" ).click();
        return TEST.wait();
    } ).then( function () {
        let _character                   = CONTROLLER.Character.current_character;
        TEST.ASSERT.equal( _character.getNotes().getSize(), 1, "Une seule note devrait rester, obtenu : " + _character.getNotes().getSize() );
        // Retrait de la dernière par la croix : retour à l'état vide
        TEST_notesPane().querySelector( ".notes-entry[data-uuid='Rencontres__Bartolemy le borgne'] .notes-entry-remove" ).click();
        return TEST.wait();
    } ).then( function () {
        let _character                   = CONTROLLER.Character.current_character;
        let _window                      = TEST_notesPane().querySelector( ".notes-window" );
        TEST.ASSERT.equal( _character.getNotes().getSize(), 0, "Le domaine devrait etre vide, obtenu : " + _character.getNotes().getSize() );
        TEST.ASSERT.equal( _window.querySelectorAll( ".notes-list-rows .notes-entry" ).length, 0, "Plus aucune ligne ne devrait etre rendue" );
        TEST.ASSERT.equal( TEST_notesChipLabels(), "Toutes (0)", "Seule la puce Toutes (0) devrait rester, obtenu : " + TEST_notesChipLabels() );
        TEST.ASSERT.ok( !_window.querySelector( ".notes-empty" ).classList.contains( "hidden" ), "L'état vide devrait revenir" );
        TEST.ASSERT.ok( _window.querySelector( ".notes-list" ).classList.contains( "hidden" ), "La liste devrait etre masquee" );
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

TEST.RUNNER.register( "[NOTES] bouton 🔄 absent sans SDK Firebase (feuille 100 % locale)", function () {
    TEST.RESET.sheet();
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.NotesWindow.NAME ).then( function () {
        TEST.ASSERT.isNull( TEST_notesPane().querySelector( ".notes-reload-remote" ), "Sans SDK Firebase le bouton 🔄 ne devrait pas etre rendu" );
    } );
} );

TEST.RUNNER.register( "[NOTES] bouton 🔄 fusionne les notes Firestore avec les locales (orpheline conservée, conflit = version serveur)", function () {
    let _store   = {};
    let _restore = TEST_stubRemoteSave( _store, { "uid": "test-uid" } );
    TEST.RESET.sheet();
    let _uuid    = CONTROLLER.Character.current_character.getUUID();
    // Document distant avec 2 notes (dont l'event commun poussé par l'admin), la seconde de même uuid qu'une note locale
    _store[ _uuid ] = { "save": { "notes": [
        { "category": "Event", "title": "Session du samedi", "text": "RDV 20h à la taverne." },
        { "category": "Quêtes", "title": "Le pont de Corb", "text": "Apporter 10 po au péage (version admin)." }
    ] }, "name": _uuid, "owner": "test-uid" };
    let _promise = TEST.clickTab( ".character-sheet-windows", CHARACTER.NotesWindow.NAME ).then( function () {
        TEST.ASSERT.notNull( TEST_notesPane().querySelector( ".notes-reload-remote" ), "Le bouton 🔄 devrait etre rendu quand Firestore est configuré (stub)" );
        // Deux notes locales non sauvegardées : une orpheline (absente du serveur), une en conflit d'uuid
        TEST_notesFillAddRow( "Local", "Note locale", "note non poussée" );
        TEST_notesFillAddRow( "Quêtes", "Le pont de Corb", "version locale" );
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.equal( CONTROLLER.Character.current_character.getNotes().getSize(), 2, "2 notes locales avant rechargement, obtenu : " + CONTROLLER.Character.current_character.getNotes().getSize() );
        TEST_notesPane().querySelector( ".notes-reload-remote" ).click();
        return TEST.wait( 150 );
    } ).then( function () {
        let _notes = CONTROLLER.Character.current_character.getNotes();
        TEST.ASSERT.equal( _notes.getSize(), 3, "3 notes après fusion (2 distantes + 1 locale conservée), obtenu : " + _notes.getSize() );
        let _local = _notes.getContentByUUID( "Local__Note locale" );
        TEST.ASSERT.notNull( _local, "La note locale absente du serveur devrait etre conservée" );
        if ( _local ) {
            TEST.ASSERT.equal( _local.getText(), "note non poussée", "Le texte de la note conservée devrait etre intact, obtenu : " + _local.getText() );
        }
        let _conflict = _notes.getContentByUUID( "Quêtes__Le pont de Corb" );
        TEST.ASSERT.notNull( _conflict, "La note distante devrait etre posée" );
        if ( _conflict ) {
            TEST.ASSERT.equal( _conflict.getText(), "Apporter 10 po au péage (version admin).", "Sur un même uuid le serveur gagne, obtenu : " + _conflict.getText() );
        }
        TEST.ASSERT.notNull( _notes.getContentByUUID( "Event__Session du samedi" ), "La note event du document distant devrait etre ajoutée" );
        TEST.ASSERT.equal( TEST_notesRowUUIDs(), "Local__Note locale|Event__Session du samedi|Quêtes__Le pont de Corb", "Ordre attendu après fusion (la conservée garde sa place, les distantes suivent), obtenu : " + TEST_notesRowUUIDs() );
        let _feedback = TEST_notesPane().querySelector( ".notes-reload-feedback" );
        TEST.ASSERT.notNull( _feedback, "Le feedback de rechargement devrait être affiché" );
        TEST.ASSERT.ok( _feedback && _feedback.textContent.indexOf( "(2)" ) !== -1, "Le feedback devrait citer le nombre de notes distantes, obtenu : " + ( _feedback && _feedback.textContent ) );
        TEST.ASSERT.ok( _feedback && _feedback.textContent.indexOf( "+ 1 conservée" ) !== -1, "Le feedback devrait citer la note locale conservée, obtenu : " + ( _feedback && _feedback.textContent ) );
        let _saved = CONTROLLER.Character.current_character.getDataToSave();
        TEST.ASSERT.equal( _saved.notes.length, 3, "Le save après fusion devrait porter les 3 notes" );
    } );
    return TEST.withCleanup( _promise, function () { _restore(); TEST.RESET.sheet(); } );
} );

TEST.RUNNER.register( "[NOTES] bouton 🔄 sans document distant = feedback « pas de document » et notes inchangées", function () {
    let _store   = {};
    let _restore = TEST_stubRemoteSave( _store, { "uid": "test-uid" } );
    TEST.RESET.sheet();
    CONTROLLER.Character.current_character.getNotes().addNote( "Local", "Note locale", "reste" );
    let _promise = TEST.clickTab( ".character-sheet-windows", CHARACTER.NotesWindow.NAME ).then( function () {
        TEST_notesPane().querySelector( ".notes-reload-remote" ).click();
        return TEST.wait( 150 );
    } ).then( function () {
        TEST.ASSERT.equal( CONTROLLER.Character.current_character.getNotes().getSize(), 1, "Toujours 1 note (pas de doc distant), obtenu : " + CONTROLLER.Character.current_character.getNotes().getSize() );
        let _feedback = TEST_notesPane().querySelector( ".notes-reload-feedback" );
        TEST.ASSERT.notNull( _feedback, "Le feedback devrait être présent" );
        TEST.ASSERT.equal( _feedback.textContent, NOTES.RELOAD_FEEDBACK_NOTFOUND, "Le feedback devrait signaler l'absence de document distant, obtenu : " + ( _feedback && _feedback.textContent ) );
        TEST.ASSERT.ok( _feedback.classList.contains( "error" ), "Le feedback devrait porter la classe error" );
    } );
    return TEST.withCleanup( _promise, function () { _restore(); TEST.RESET.sheet(); } );
} );

TEST.RUNNER.register( "[NOTES] catégories prédéfinies = datalist PNJ/Lieux/Info (ligne d'ajout + popup), saisie libre toujours acceptée", function () {
    TEST.RESET.sheet();
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.NotesWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _input    = TEST_notesPane().querySelector( ".notes-add-row [data-name='note-category']" );
        TEST.ASSERT.notNull( _input, "Le champ catégorie de la ligne d'ajout devrait etre rendu" );
        TEST.ASSERT.equal( _input.getAttribute( "list" ), NOTES.CATEGORY_DATALIST_ID, "Le champ catégorie devrait pointer vers le datalist, obtenu : " + _input.getAttribute( "list" ) );
        let _options  = TEST_notesPane().querySelectorAll( "#" + NOTES.CATEGORY_DATALIST_ID + " option" );
        let _values   = [];
        for ( let i = 0, _size_i = _options.length; i < _size_i; i++ ) {
            _values.push( _options[ i ].getAttribute( "value" ) );
        }
        TEST.ASSERT.equal( _values.join( "|" ), "PNJ|Lieux|Info", "Le datalist devrait proposer PNJ, Lieux, Info, obtenu : " + _values.join( "|" ) );
        TEST_notesFillAddRow( "PNJ", "Bartolemy le borgne", "Aubergiste de Fondperche." );
        TEST_notesFillAddRow( "Quête", "Retrouver la fiole", "Volée à l'enterrement." );
        return TEST.wait();
    } ).then( function () {
        let _notes = CONTROLLER.Character.current_character.getNotes();
        TEST.ASSERT.equal( _notes.getSize(), 2, "2 notes posées (PNJ prédéfinie + Quête libre), obtenu : " + _notes.getSize() );
        TEST.ASSERT.notNull( _notes.getContentByUUID( "PNJ__Bartolemy le borgne" ), "La note PNJ devrait exister" );
        TEST.ASSERT.notNull( _notes.getContentByUUID( "Quête__Retrouver la fiole" ), "La note en catégorie libre devrait exister" );
        TEST.ASSERT.equal( TEST_notesChipLabels(), "Toutes (2)|PNJ (1)|Quête (1)", "Les puces devraient suivre les deux catégories, obtenu : " + TEST_notesChipLabels() );
        TEST_notesPane().querySelector( ".notes-entry[data-uuid='PNJ__Bartolemy le borgne'] .notes-entry-edit" ).click();
        return TEST.wait();
    } ).then( function () {
        let _popup_input = document.querySelector( "body > .popup .notes-edit-popup [data-name='note-category']" );
        TEST.ASSERT.notNull( _popup_input, "Le champ catégorie de la popup devrait etre rendu" );
        if ( _popup_input ) {
            TEST.ASSERT.equal( _popup_input.getAttribute( "list" ), NOTES.CATEGORY_DATALIST_ID, "Le champ catégorie de la popup devrait pointer vers le même datalist" );
            TEST.ASSERT.equal( _popup_input.value, "PNJ", "La catégorie de la note devrait pré-remplir la popup" );
        }
        let _popup = document.querySelector( "body > .popup .notes-edit-popup" );
        if ( _popup ) {
            _popup.querySelector( ".popup-up-cancel" ).click();
        }
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.isNull( document.querySelector( "body > .popup" ), "La popup devrait etre refermée par Quitter" );
        let _saved = CONTROLLER.Character.current_character.getDataToSave();
        TEST.ASSERT.equal( _saved.notes.length, 2, "Le save devrait porter les 2 notes" );
        TEST.ASSERT.equal( _saved.notes[ 0 ][ "category" ], "PNJ", "Catégorie prédéfinie sauvegardée" );
        TEST.ASSERT.equal( _saved.notes[ 1 ][ "category" ], "Quête", "Catégorie libre sauvegardée" );
    } );
} );

function TEST_notesDomainUUIDs() {
    let _notes = CONTROLLER.Character.current_character.getNotes().getLocalNotes();
    let _uuids = [];
    for ( let i = 0, _size_i = _notes.length; i < _size_i; i++ ) {
        _uuids.push( _notes[ i ].getUUID() );
    }
    return _uuids.join( "|" );
}

function TEST_notesEnabledMoves() {
    return TEST_notesPane().querySelectorAll( ".notes-entry-move:not(.disabled)" ).length;
}

TEST.RUNNER.register( "[NOTES] flèches ↑/↓ = échange persisté (DOM, domaine, save), voisins affichés sous filtre, grisées en tri et aux bornes", function () {
    TEST.RESET.sheet();
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.NotesWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        TEST_notesFillAddRow( "PNJ", "Bartolemy le borgne", "Aubergiste, il me doit 50 po." );
        TEST_notesFillAddRow( "Lieux", "Fondperche", "Village de pêcheurs, 50 âmes." );
        TEST_notesFillAddRow( "Quêtes", "La fiole", "Volée à l'enterrement." );
        return TEST.wait();
    } ).then( function () {
        let _rows = TEST_notesPane().querySelectorAll( ".notes-list-rows .notes-entry" );
        TEST.ASSERT.equal( _rows.length, 3, "Trois lignes rendues, obtenu : " + _rows.length );
        for ( let i = 0; i < _rows.length; i++ ) {
            TEST.ASSERT.equal( _rows[ i ].querySelectorAll( ".notes-entry-move" ).length, 2, "Deux flèches par ligne (ligne " + i + ")" );
        }
        // Bornes : ↑ de la première et ↓ de la dernière grisées (sans handler)
        let _first_moves = _rows[ 0 ].querySelectorAll( ".notes-entry-move" );
        TEST.ASSERT.ok( _first_moves[ 0 ].classList.contains( "disabled" ), "↑ de la première ligne grisée" );
        TEST.ASSERT.isNull( _first_moves[ 0 ].getAttribute( "onclick" ), "La flèche grisée ne porte pas de handler" );
        TEST.ASSERT.ok( !_first_moves[ 1 ].classList.contains( "disabled" ), "↓ de la première ligne active" );
        let _last_moves = _rows[ 2 ].querySelectorAll( ".notes-entry-move" );
        TEST.ASSERT.ok( !_last_moves[ 0 ].classList.contains( "disabled" ), "↑ de la dernière ligne active" );
        TEST.ASSERT.ok( _last_moves[ 1 ].classList.contains( "disabled" ), "↓ de la dernière ligne grisée" );
        TEST.ASSERT.equal( TEST_notesEnabledMoves(), 4, "4 flèches actives au total (bornes exclues), obtenu : " + TEST_notesEnabledMoves() );
        // Clic ↓ sur la première ligne = échange avec sa voisine
        _first_moves[ 1 ].click();
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.equal( TEST_notesRowUUIDs(), "Lieux__Fondperche|PNJ__Bartolemy le borgne|Quêtes__La fiole", "Le DOM suit l'échange, obtenu : " + TEST_notesRowUUIDs() );
        TEST.ASSERT.equal( TEST_notesDomainUUIDs(), "Lieux__Fondperche|PNJ__Bartolemy le borgne|Quêtes__La fiole", "Le domaine suit l'échange, obtenu : " + TEST_notesDomainUUIDs() );
        let _saved = CONTROLLER.Character.current_character.getDataToSave().notes;
        TEST.ASSERT.equal( _saved[ 0 ][ "title" ] + "|" + _saved[ 1 ][ "title" ] + "|" + _saved[ 2 ][ "title" ], "Fondperche|Bartolemy le borgne|La fiole", "Le save suit l'ordre échangé, obtenu : " + JSON.stringify( _saved ) );
        // Clic ↑ sur la dernière ligne = échange avec sa voisine
        let _rows = TEST_notesPane().querySelectorAll( ".notes-list-rows .notes-entry" );
        _rows[ 2 ].querySelectorAll( ".notes-entry-move" )[ 0 ].click();
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.equal( TEST_notesRowUUIDs(), "Lieux__Fondperche|Quêtes__La fiole|PNJ__Bartolemy le borgne", "Second échange dans le DOM, obtenu : " + TEST_notesRowUUIDs() );
        TEST.ASSERT.equal( TEST_notesDomainUUIDs(), "Lieux__Fondperche|Quêtes__La fiole|PNJ__Bartolemy le borgne", "Second échange dans le domaine, obtenu : " + TEST_notesDomainUUIDs() );
        // Tri par titre = toutes les flèches grisées
        TEST_notesPane().querySelector( '.notes-sortable[data-sort="title"]' ).click();
        TEST.ASSERT.equal( TEST_notesEnabledMoves(), 0, "En tri par titre, aucune flèche active, obtenu : " + TEST_notesEnabledMoves() );
        TEST.ASSERT.equal( TEST_notesPane().querySelectorAll( ".notes-entry-move.disabled" ).length, 6, "Les 6 flèches sont grisées, obtenu : " + TEST_notesPane().querySelectorAll( ".notes-entry-move.disabled" ).length );
        TEST_notesPane().querySelector( ".notes-reset-sort" ).click();
        TEST.ASSERT.equal( TEST_notesEnabledMoves(), 4, "Retour à l'ordre d'ajout = 4 flèches actives, obtenu : " + TEST_notesEnabledMoves() );
        // Filtre puce = une seule ligne visible, ses deux flèches grisées (bornes)
        TEST_notesPane().querySelector( '.notes-category-chip[data-category="Lieux"]' ).click();
        TEST.ASSERT.equal( TEST_notesPane().querySelectorAll( ".notes-list-rows .notes-entry" ).length, 1, "La puce Lieux ne laisse que sa ligne" );
        TEST.ASSERT.equal( TEST_notesEnabledMoves(), 0, "Ligne seule = aucune flèche active, obtenu : " + TEST_notesEnabledMoves() );
        TEST_notesPane().querySelector( '.notes-category-chip[data-category="all"]' ).click();
        // Tag « 50 » = notes 1 et 3 du conteneur, la note 2 (entre les deux)
        // est filtrée : le ↓ de la première AFFICHÉE échange avec la seconde
        // AFFICHÉE, la note filtrée reste à sa place dans le conteneur
        TEST_notesSearchCommit( "50", false );
        TEST.ASSERT.equal( TEST_notesRowUUIDs(), "Lieux__Fondperche|PNJ__Bartolemy le borgne", "Le tag ne laisse que les deux notes au « 50 », obtenu : " + TEST_notesRowUUIDs() );
        let _visible_rows = TEST_notesPane().querySelectorAll( ".notes-list-rows .notes-entry" );
        _visible_rows[ 0 ].querySelectorAll( ".notes-entry-move" )[ 1 ].click();
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.equal( TEST_notesRowUUIDs(), "PNJ__Bartolemy le borgne|Lieux__Fondperche", "Sous filtre, les voisines AFFICHÉES échangent, obtenu : " + TEST_notesRowUUIDs() );
        TEST.ASSERT.equal( TEST_notesDomainUUIDs(), "PNJ__Bartolemy le borgne|Quêtes__La fiole|Lieux__Fondperche", "L'échange sous filtre porte sur le conteneur (la note filtrée reste à sa place), obtenu : " + TEST_notesDomainUUIDs() );
        TEST_notesPane().querySelector( ".notes-search-tag-remove" ).click();
        TEST.ASSERT.equal( TEST_notesRowUUIDs(), "PNJ__Bartolemy le borgne|Quêtes__La fiole|Lieux__Fondperche", "Sans le tag, l'ordre du conteneur s'affiche, obtenu : " + TEST_notesRowUUIDs() );
        // Save → load en mémoire : l'ordre est restauré
        let _saved     = CONTROLLER.Character.current_character.getDataToSave();
        let _reloaded  = new CHARACTER.Current();
        _reloaded.updateData( _saved );
        _reloaded.doActionAfter( "event__data_loaded__done", { "param__current_character__object": _reloaded } );
        let _uuids     = [];
        let _notes     = _reloaded.getNotes().getLocalNotes();
        for ( let i = 0, _size_i = _notes.length; i < _size_i; i++ ) {
            _uuids.push( _notes[ i ].getUUID() );
        }
        TEST.ASSERT.equal( _uuids.join( "|" ), "PNJ__Bartolemy le borgne|Quêtes__La fiole|Lieux__Fondperche", "La relecture restaure l'ordre réordonné, obtenu : " + _uuids.join( "|" ) );
    } );
} );

function TEST_notesColumnFilter( column_key, value ) {
    let _input = TEST_notesPane().querySelector( ".notes-column-filter-input[data-column='" + column_key + "']" );
    _input.focus();
    _input.value = value;
    _input.dispatchEvent( new Event( "input" ) );
    return _input;
}

TEST.RUNNER.register( "[NOTES] filtres par colonne = saisie à la frappe, ET entre colonnes/tags/puce, focus conservé, filtres visibles sans résultat", function () {
    TEST.RESET.sheet();
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.NotesWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        TEST_notesFillAddRow( "PNJ", "Bartolemy le borgne", "Aubergiste, il me doit 50 po." );
        TEST_notesFillAddRow( "Lieux", "Fondperche", "Village de pêcheurs." );
        TEST_notesFillAddRow( "Quêtes", "La fiole", "Volée à l'enterrement." );
        return TEST.wait();
    } ).then( function () {
        let _window = TEST_notesPane().querySelector( ".notes-window" );
        let _row    = _window.querySelector( ".notes-column-filters" );
        TEST.ASSERT.notNull( _row, "La ligne de filtres par colonne devrait etre rendue" );
        if ( !_row ) {
            return;
        }
        TEST.ASSERT.ok( _window.querySelector( ".notes-list-head" ).nextElementSibling === _row, "Les filtres sont rendus juste après l'en-tête, dans la liste" );
        TEST.ASSERT.ok( _row.parentNode === _window.querySelector( ".notes-list" ), "La ligne de filtres vit dans la liste" );
        let _inputs = _row.querySelectorAll( ".notes-column-filter-input" );
        TEST.ASSERT.equal( _inputs.length, 3, "Trois champs de filtre (catégorie, titre, texte), obtenu : " + _inputs.length );
        TEST.ASSERT.equal( _inputs[ 0 ].getAttribute( "data-column" ) + "|" + _inputs[ 1 ].getAttribute( "data-column" ) + "|" + _inputs[ 2 ].getAttribute( "data-column" ), "category|title|text", "Les champs portent leurs colonnes, obtenu : " + _inputs[ 0 ].getAttribute( "data-column" ) );
        TEST.ASSERT.equal( _inputs[ 0 ].getAttribute( "placeholder" ), NOTES.COLUMN_FILTER_PLACEHOLDER, "Le placeholder des champs de colonne" );
        // Alignement sur la grille de la liste : mêmes colonnes calculées
        let _head_columns = getComputedStyle( _window.querySelector( ".notes-list-head" ) ).gridTemplateColumns;
        TEST.ASSERT.equal( getComputedStyle( _row ).gridTemplateColumns, _head_columns, "La ligne de filtres partage la grille de l'en-tête, obtenu : " + getComputedStyle( _row ).gridTemplateColumns + " contre " + _head_columns );
        // Filtre catégorie à la frappe (insensible à la casse)
        let _category_input = TEST_notesColumnFilter( "category", "lieux" );
        TEST.ASSERT.equal( TEST_notesRowUUIDs(), "Lieux__Fondperche", "Le filtre catégorie ne laisse que sa ligne, obtenu : " + TEST_notesRowUUIDs() );
        TEST.ASSERT.equal( CONTROLLER.Character.current_character.getNotes().getSize(), 3, "Le domaine n'est pas touché par le filtre de vue" );
        TEST.ASSERT.ok( document.activeElement === _category_input, "Le focus reste dans le champ pendant la frappe" );
        // ET avec le filtre titre
        TEST_notesColumnFilter( "title", "fond" );
        TEST.ASSERT.equal( TEST_notesRowUUIDs(), "Lieux__Fondperche", "Catégorie ET titre, obtenu : " + TEST_notesRowUUIDs() );
        TEST_notesColumnFilter( "title", "zzz" );
        TEST.ASSERT.equal( TEST_notesRowUUIDs(), "", "Aucun résultat, obtenu : " + TEST_notesRowUUIDs() );
        TEST.ASSERT.ok( !TEST_notesPane().querySelector( ".notes-no-result" ).classList.contains( "hidden" ), "L'état « aucun résultat » devrait etre visible" );
        // Les filtres restent visibles et remplis quand la liste est masquée
        let _row_no_result = TEST_notesPane().querySelector( ".notes-column-filters" );
        TEST.ASSERT.notNull( _row_no_result, "La ligne de filtres devrait rester rendue sans résultat" );
        TEST.ASSERT.ok( _row_no_result && _row_no_result.offsetParent !== null, "La ligne de filtres devrait etre VISIBLE sans résultat" );
        TEST.ASSERT.equal( TEST_notesPane().querySelector( ".notes-column-filter-input[data-column='title']" ).value, "zzz", "Le champ garde sa valeur sans résultat" );
        TEST_notesColumnFilter( "title", "" );
        TEST_notesColumnFilter( "category", "" );
        TEST.ASSERT.equal( TEST_notesPane().querySelectorAll( ".notes-list-rows .notes-entry" ).length, 3, "Champs vidés = les trois lignes reviennent" );
        // Filtre texte : matche le texte complet
        TEST_notesColumnFilter( "text", "enterrement" );
        TEST.ASSERT.equal( TEST_notesRowUUIDs(), "Quêtes__La fiole", "Le filtre texte matche le texte complet, obtenu : " + TEST_notesRowUUIDs() );
        TEST_notesColumnFilter( "text", "" );
        // ET avec un tag du filtre général
        TEST_notesSearchCommit( "50", false );
        TEST_notesColumnFilter( "category", "pnj" );
        TEST.ASSERT.equal( TEST_notesRowUUIDs(), "PNJ__Bartolemy le borgne", "Tag ET filtre de colonne, obtenu : " + TEST_notesRowUUIDs() );
        TEST_notesPane().querySelector( ".notes-search-tag-remove" ).click();
        TEST_notesColumnFilter( "category", "" );
        // ET avec la puce de catégorie
        TEST_notesPane().querySelector( '.notes-category-chip[data-category="Lieux"]' ).click();
        TEST_notesColumnFilter( "title", "barto" );
        TEST.ASSERT.equal( TEST_notesRowUUIDs(), "", "Puce Lieux ET titre « barto » = aucun résultat, obtenu : " + TEST_notesRowUUIDs() );
        TEST_notesColumnFilter( "title", "fond" );
        TEST.ASSERT.equal( TEST_notesRowUUIDs(), "Lieux__Fondperche", "Puce Lieux ET titre « fond », obtenu : " + TEST_notesRowUUIDs() );
        TEST_notesColumnFilter( "title", "" );
        TEST_notesPane().querySelector( '.notes-category-chip[data-category="all"]' ).click();
        TEST.ASSERT.equal( TEST_notesPane().querySelectorAll( ".notes-list-rows .notes-entry" ).length, 3, "Tout nettoyé = les trois lignes" );
    } );
} );
