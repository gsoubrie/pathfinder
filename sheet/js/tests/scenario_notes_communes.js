"use strict";
/**
 * [COMMUNES] sous-onglet « Communes » de l'onglet Notes : notes partagées du
 * groupe (collection Firestore shared_notes), modifiables par tous les
 * membres du groupe — DERNIER GAGNE (update écrase). Scoping au(x) groupe(s)
 * admin du personnage via admin_groups (comme la liste « Donner à… »).
 *  1. Sans Firestore : pas de sous-onglet « Communes ».
 *  2. Avec Firestore : sous-onglet présent, liste scopée au groupe (ni autre
 *     groupe ni autre owner), colonne « Auteur » toujours visible, ajout /
 *     édition (dernier gagne) / suppression passent par le remote.
 *  3. Personnage hors de tout groupe : liste vide + état vide.
 *  4. Non connecté : l'ouverture de l'onglet explique pourquoi il est vide,
 *     Valider ouvre l'overlay de connexion et la note est créée après login.
 *  5. Non connecté, connexion abandonnée : message affiché, aucune écriture.
 *  6. Connecté mais hors de tout groupe : refus explicite AVANT l'écriture
 *     (plus de note créée puis invisible).
 *  7. Écriture refusée par Firestore : le code d'erreur (permission-denied =
 *     règles de la console à mettre à jour) est cité dans le message.
 */

function TEST_stubSharedRemote( options ) {
    let _user  = { "uid": "uid-joueur", "email": "joueur@test.local" };
    // Session simulée : options.user === null = non connecté ; options.login_user
    // = true simule une connexion réussie via l'overlay (askLogin)
    let _session_user = options.user === null ? null : _user;
    // Mini-Firestore en mémoire : les écritures modifient la liste relue
    let _notes = ( options.notes || [] ).slice();
    let _calls = { "add": [], "save": [], "remove": [], "ask_login": [] };
    let _orig  = {
        "isConfigured"    : REMOTE.Save.isConfigured,
        "whenAuth"        : REMOTE.Save.whenAuth,
        "askLogin"        : REMOTE.Save.askLogin,
        "fetchDoc"        : REMOTE.Save.fetchDoc,
        "fetchAdminGroups": REMOTE.Save.fetchAdminGroups,
        "listSharedNotes" : REMOTE.Save.listSharedNotes,
        "addSharedNote"   : REMOTE.Save.addSharedNote,
        "saveSharedNote"  : REMOTE.Save.saveSharedNote,
        "removeSharedNote": REMOTE.Save.removeSharedNote
    };
    REMOTE.Save.isConfigured     = function () { return options.configured !== false; };
    REMOTE.Save.whenAuth         = function () { return Promise.resolve( _session_user ); };
    REMOTE.Save.askLogin         = function ( on_done ) {
        _calls.ask_login.push( true );
        if ( options.login_user ) {
            _session_user = _user;
        }
        if ( on_done ) {
            on_done( _session_user );
        }
    };
    REMOTE.Save.fetchDoc         = function ( uuid ) { return Promise.resolve( options.docs[ uuid ] || null ); };
    REMOTE.Save.fetchAdminGroups = function () { return Promise.resolve( options.groups || [] ); };
    REMOTE.Save.listSharedNotes  = function () { return Promise.resolve( _notes.slice() ); };
    REMOTE.Save.addSharedNote    = function ( data ) {
        _calls.add.push( data );
        if ( options.add_error ) {
            return Promise.resolve( { "ok": false, "error": options.add_error } );
        }
        _notes.push( { "id": "new-note-id", "owner": data.owner, "groups": data.groups, "category": data.category, "title": data.title, "text": data.text, "author": _user.email, "updatedAt": null } );
        return Promise.resolve( { "ok": true, "id": "new-note-id" } );
    };
    REMOTE.Save.saveSharedNote   = function ( id, data ) {
        _calls.save.push( { "id": id, "data": data } );
        for ( let i = 0, _size_i = _notes.length; i < _size_i; i++ ) {
            if ( _notes[ i ].id === id ) {
                _notes[ i ].category = data.category;
                _notes[ i ].title    = data.title;
                _notes[ i ].text     = data.text;
            }
        }
        return Promise.resolve( { "ok": true } );
    };
    REMOTE.Save.removeSharedNote = function ( id ) {
        _calls.remove.push( id );
        for ( let i = _notes.length - 1; i >= 0; i-- ) {
            if ( _notes[ i ].id === id ) {
                _notes.splice( i, 1 );
            }
        }
        return Promise.resolve( { "ok": true } );
    };
    return {
        "calls"  : _calls,
        "restore": function () {
            REMOTE.Save.isConfigured     = _orig.isConfigured;
            REMOTE.Save.whenAuth         = _orig.whenAuth;
            REMOTE.Save.askLogin         = _orig.askLogin;
            REMOTE.Save.fetchDoc         = _orig.fetchDoc;
            REMOTE.Save.fetchAdminGroups = _orig.fetchAdminGroups;
            REMOTE.Save.listSharedNotes  = _orig.listSharedNotes;
            REMOTE.Save.addSharedNote    = _orig.addSharedNote;
            REMOTE.Save.saveSharedNote   = _orig.saveSharedNote;
            REMOTE.Save.removeSharedNote = _orig.removeSharedNote;
        }
    };
}

function TEST_notesPane() {
    return document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.NotesWindow.NAME + "']" );
}

TEST.RUNNER.register( "[COMMUNES] sans Firestore : pas de sous-onglet « Communes »", function () {

    TEST.RESET.sheet();
    let _stub = TEST_stubSharedRemote( { "configured": false, "docs": {}, "groups": [], "notes": [] } );

    return TEST.clickTab( ".character-sheet-windows", CHARACTER.NotesWindow.NAME ).then( function () {

        return TEST.wait();

    } ).then( function () {

        let _pane = TEST_notesPane();
        TEST.ASSERT.notNull( _pane, "Le panneau Notes devrait exister" );
        TEST.ASSERT.notNull( _pane ? _pane.querySelector( ".notes-subtab[data-subtab='personal']" ) : null, "Le sous-onglet Personnelles est rendu" );
        TEST.ASSERT.isNull( _pane ? _pane.querySelector( ".notes-subtab[data-subtab='shared']" ) : null, "Pas de sous-onglet Communes sans Firestore" );
        return TEST.withCleanup( TEST.wait(), function () { _stub.restore(); } );

    } );
} );

TEST.RUNNER.register( "[COMMUNES] liste scopée au groupe + colonne Auteur + ajout/édition/suppression (dernier gagne)", function () {

    TEST.RESET.sheet();
    let _uuid = CONTROLLER.Character.current_character.getUUID();
    let _docs = {};
    _docs[ _uuid ] = { "save": { "notes": [], "stuffs": [] }, "name": "Perso", "owner": "uid-mj", "members": [] };
    let _stub = TEST_stubSharedRemote( {
        "docs": _docs,
        "groups": [
            { "name": "Vendredi", "character_ids": [ _uuid, "perso-2" ] },
            { "name": "Enfants",  "character_ids": [ "perso-9" ] }
        ],
        "notes": [
            { "id": "n1", "owner": "uid-mj", "groups": [ "Vendredi" ], "category": "PNJ", "title": "Gobelin chef", "text": "Il dort près du pont.", "author": "mj@test.local", "updatedAt": null },
            { "id": "n2", "owner": "uid-mj", "groups": [ "Enfants" ],  "category": "Lieux", "title": "Autre groupe", "text": "cachée", "author": "mj@test.local", "updatedAt": null },
            { "id": "n3", "owner": "autre-owner", "groups": [ "Vendredi" ], "category": "Info", "title": "Autre owner", "text": "cachée", "author": "x@test.local", "updatedAt": null }
        ]
    } );

    return TEST.clickTab( ".character-sheet-windows", CHARACTER.NotesWindow.NAME ).then( function () {

        return TEST.wait();

    } ).then( function () {

        let _pane = TEST_notesPane();
        let _tab  = _pane ? _pane.querySelector( ".notes-subtab[data-subtab='shared']" ) : null;
        TEST.ASSERT.notNull( _tab, "Le sous-onglet Communes est rendu (Firestore configuré)" );
        if ( _tab ) { _tab.click(); }
        return TEST.wait();

    } ).then( function () {

        // Le rechargement est async (fetchDoc + admin_groups + shared_notes)
        return TEST.wait();

    } ).then( function () {

        return TEST.wait();

    } ).then( function () {

        let _pane = TEST_notesPane();
        let _entries = _pane.querySelectorAll( ".notes-list.shared .notes-entry" );
        TEST.ASSERT.equal( _entries.length, 1, "Une seule note commune (groupe Vendredi, owner MJ), obtenu : " + _entries.length );
        let _entry = _pane.querySelector( ".notes-entry[data-uuid='n1']" );
        TEST.ASSERT.notNull( _entry, "La note du groupe est rendue" );
        TEST.ASSERT.isNull( _pane.querySelector( ".notes-entry[data-uuid='n2']" ), "La note d'un AUTRE groupe est exclue" );
        TEST.ASSERT.isNull( _pane.querySelector( ".notes-entry[data-uuid='n3']" ), "La note d'un AUTRE owner est exclue" );
        // Colonne Auteur toujours visible (head + cellule)
        TEST.ASSERT.notNull( _pane.querySelector( ".notes-list.shared .notes-head-author" ), "L'en-tête « Auteur » est rendu" );
        if ( _entry ) {
            let _author = _entry.querySelector( ".notes-entry-author" );
            TEST.ASSERT.notNull( _author, "La cellule Auteur est rendue" );
            TEST.ASSERT.ok( _author && _author.textContent.indexOf( "mj@test.local" ) !== -1, "La cellule porte le dernier auteur, obtenu : " + ( _author ? _author.textContent : "rien" ) );
        }
        // Même affichage que Personnelles : chips + recherche + tri
        TEST.ASSERT.ok( _pane.querySelector( ".notes-category-chip[data-category='PNJ']" ), "Les chips de catégories sont rendues" );
        TEST.ASSERT.notNull( _pane.querySelector( ".notes-search" ), "La recherche est rendue" );

        // Ajout d'une note commune via la ligne d'ajout
        let _row = _pane.querySelector( ".notes-add-row" );
        _row.querySelector( '[data-name="shared-note-category"]' ).value = "PNJ";
        _row.querySelector( '[data-name="shared-note-title"]' ).value = "Nouveau PNJ";
        _row.querySelector( '[data-name="shared-note-text"]' ).value = "Texte commun.";
        _row.querySelector( ".notes-add-button" ).click();
        return TEST.wait();

    } ).then( function () {

        return TEST.wait();

    } ).then( function () {

        TEST.ASSERT.equal( _stub.calls.add.length, 1, "addSharedNote appelé une fois, appels : " + _stub.calls.add.length );
        if ( _stub.calls.add.length ) {
            TEST.ASSERT.equal( _stub.calls.add[ 0 ].owner, "uid-mj", "La note porte l'owner du personnage" );
            TEST.ASSERT.equal( JSON.stringify( _stub.calls.add[ 0 ].groups ), JSON.stringify( [ "Vendredi" ] ), "La note porte le groupe du personnage" );
            TEST.ASSERT.equal( _stub.calls.add[ 0 ].title, "Nouveau PNJ", "Le titre saisi est transmis" );
        }

        // Édition par la roue crantée : popup -> Valider = DERNIER GAGNE
        let _entry = TEST_notesPane().querySelector( ".notes-entry[data-uuid='n1'] .notes-entry-edit" );
        TEST.ASSERT.notNull( _entry, "La roue crantée est rendue sur la note commune" );
        if ( _entry ) { _entry.click(); }
        return TEST.wait();

    } ).then( function () {

        let _popup = document.querySelector( "body > .popup .notes-shared-edit-popup" );
        TEST.ASSERT.notNull( _popup, "La popup d'édition de note commune s'ouvre" );
        if ( _popup ) {
            TEST.ASSERT.equal( _popup.querySelector( '[data-name="note-title"]' ).value, "Gobelin chef", "Le titre courant est pré-rempli" );
            _popup.querySelector( '[data-name="note-title"]' ).value = "Gobelin chef réveillé";
            _popup.querySelector( ".popup-up-valid" ).click();
        }
        return TEST.wait();

    } ).then( function () {

        return TEST.wait();

    } ).then( function () {

        TEST.ASSERT.equal( _stub.calls.save.length, 1, "saveSharedNote appelé une fois (dernier gagne), appels : " + _stub.calls.save.length );
        if ( _stub.calls.save.length ) {
            TEST.ASSERT.equal( _stub.calls.save[ 0 ].id, "n1", "L'édition cible le bon document" );
            TEST.ASSERT.equal( _stub.calls.save[ 0 ].data.title, "Gobelin chef réveillé", "Le nouveau titre écrase l'ancien (dernier gagne)" );
        }
        TEST.ASSERT.isNull( document.querySelector( "body > .popup" ), "La popup est fermée après Valider" );

        // Suppression par la croix
        let _remove = TEST_notesPane().querySelector( ".notes-entry[data-uuid='n1'] .notes-entry-remove" );
        TEST.ASSERT.notNull( _remove, "La croix est rendue sur la note commune" );
        if ( _remove ) { _remove.click(); }
        return TEST.wait();

    } ).then( function () {

        return TEST.wait();

    } ).then( function () {

        TEST.ASSERT.equal( _stub.calls.remove.length, 1, "removeSharedNote appelé une fois" );
        TEST.ASSERT.equal( _stub.calls.remove[ 0 ], "n1", "La suppression cible le bon document" );
        return TEST.withCleanup( TEST.wait(), function () { _stub.restore(); } );

    } );
} );

TEST.RUNNER.register( "[COMMUNES] personnage hors de tout groupe : liste vide + état vide", function () {

    TEST.RESET.sheet();
    let _uuid = CONTROLLER.Character.current_character.getUUID();
    let _docs = {};
    _docs[ _uuid ] = { "save": { "notes": [] }, "name": "Perso", "owner": "uid-mj", "members": [] };
    let _stub = TEST_stubSharedRemote( {
        "docs": _docs,
        "groups": [ { "name": "Enfants", "character_ids": [ "perso-9" ] } ],
        "notes": [ { "id": "n1", "owner": "uid-mj", "groups": [ "Enfants" ], "category": "Lieux", "title": "Pont", "text": "x", "author": "mj@test.local", "updatedAt": null } ]
    } );

    return TEST.clickTab( ".character-sheet-windows", CHARACTER.NotesWindow.NAME ).then( function () {

        return TEST.wait();

    } ).then( function () {

        let _tab = TEST_notesPane().querySelector( ".notes-subtab[data-subtab='shared']" );
        if ( _tab ) { _tab.click(); }
        return TEST.wait();

    } ).then( function () {

        return TEST.wait();

    } ).then( function () {

        return TEST.wait();

    } ).then( function () {

        let _pane = TEST_notesPane();
        TEST.ASSERT.equal( _pane.querySelectorAll( ".notes-list.shared .notes-entry" ).length, 0, "Aucune note commune (hors groupe), obtenu : " + _pane.querySelectorAll( ".notes-list.shared .notes-entry" ).length );
        let _empty = _pane.querySelector( ".notes-empty" );
        TEST.ASSERT.notNull( _empty, "L'état vide existe" );
        TEST.ASSERT.ok( _empty && !_empty.classList.contains( "hidden" ), "L'état vide est visible, obtenu : " + ( _empty ? _empty.textContent : "rien" ) );
        return TEST.withCleanup( TEST.wait(), function () { _stub.restore(); } );

    } );
} );

function TEST_sharedFillAddRow( category, title, text ) {
    let _row = TEST_notesPane().querySelector( ".notes-add-row" );
    _row.querySelector( '[data-name="shared-note-category"]' ).value = category;
    _row.querySelector( '[data-name="shared-note-title"]' ).value = title;
    _row.querySelector( '[data-name="shared-note-text"]' ).value = text;
    _row.querySelector( ".notes-add-button" ).click();
}

function TEST_sharedFeedback() {
    let _feedback = TEST_notesPane().querySelector( ".notes-shared-feedback" );
    if ( !_feedback || _feedback.classList.contains( "hidden" ) ) {
        return "";
    }
    return _feedback.textContent;
}

TEST.RUNNER.register( "[COMMUNES] non connecté : onglet explicatif, Valider ouvre la connexion, note créée après login", function () {

    TEST.RESET.sheet();
    let _uuid = CONTROLLER.Character.current_character.getUUID();
    let _docs = {};
    _docs[ _uuid ] = { "save": { "notes": [] }, "name": "Perso", "owner": "uid-mj", "members": [] };
    let _stub = TEST_stubSharedRemote( {
        "user": null,
        "login_user": true,
        "docs": _docs,
        "groups": [ { "name": "Vendredi", "character_ids": [ _uuid ] } ],
        "notes": []
    } );

    return TEST.clickTab( ".character-sheet-windows", CHARACTER.NotesWindow.NAME ).then( function () {

        return TEST.wait();

    } ).then( function () {

        let _tab = TEST_notesPane().querySelector( ".notes-subtab[data-subtab='shared']" );
        TEST.ASSERT.notNull( _tab, "Le sous-onglet Communes est rendu (Firestore configuré)" );
        if ( _tab ) { _tab.click(); }
        return TEST.wait();

    } ).then( function () {

        return TEST.wait();

    } ).then( function () {

        TEST.ASSERT.equal( TEST_sharedFeedback(), NOTES.SHARED_AUTH_REQUIRED, "Sans connexion, l'onglet explique pourquoi il est vide, obtenu : [" + TEST_sharedFeedback() + "]" );
        TEST_sharedFillAddRow( "PNJ", "Note après login", "Créée une fois connecté." );
        return TEST.wait();

    } ).then( function () {

        return TEST.wait();

    } ).then( function () {

        TEST.ASSERT.equal( _stub.calls.ask_login.length, 1, "Valider a ouvert l'overlay de connexion, appels : " + _stub.calls.ask_login.length );
        TEST.ASSERT.equal( _stub.calls.add.length, 1, "La note est créée après login, appels : " + _stub.calls.add.length );
        if ( _stub.calls.add.length ) {
            TEST.ASSERT.equal( JSON.stringify( _stub.calls.add[ 0 ].groups ), JSON.stringify( [ "Vendredi" ] ), "La note porte le groupe du personnage" );
        }
        TEST.ASSERT.equal( TEST_sharedFeedback(), "", "Le feedback est effacé après le succès, obtenu : [" + TEST_sharedFeedback() + "]" );
        TEST.ASSERT.notNull( TEST_notesPane().querySelector( ".notes-entry[data-uuid='new-note-id']" ), "La note créée est rendue dans la liste après rechargement" );
        return TEST.withCleanup( TEST.wait(), function () { _stub.restore(); TEST.RESET.sheet(); } );

    } );
} );

TEST.RUNNER.register( "[COMMUNES] non connecté, connexion abandonnée : message affiché, aucune écriture, saisie conservée", function () {

    TEST.RESET.sheet();
    let _uuid = CONTROLLER.Character.current_character.getUUID();
    let _docs = {};
    _docs[ _uuid ] = { "save": { "notes": [] }, "name": "Perso", "owner": "uid-mj", "members": [] };
    let _stub = TEST_stubSharedRemote( {
        "user": null,
        "docs": _docs,
        "groups": [ { "name": "Vendredi", "character_ids": [ _uuid ] } ],
        "notes": []
    } );

    return TEST.clickTab( ".character-sheet-windows", CHARACTER.NotesWindow.NAME ).then( function () {

        return TEST.wait();

    } ).then( function () {

        let _tab = TEST_notesPane().querySelector( ".notes-subtab[data-subtab='shared']" );
        if ( _tab ) { _tab.click(); }
        return TEST.wait();

    } ).then( function () {

        return TEST.wait();

    } ).then( function () {

        TEST_sharedFillAddRow( "PNJ", "Note abandonnée", "Ne doit pas partir." );
        return TEST.wait();

    } ).then( function () {

        return TEST.wait();

    } ).then( function () {

        TEST.ASSERT.equal( _stub.calls.ask_login.length, 1, "L'overlay de connexion a été ouvert, appels : " + _stub.calls.ask_login.length );
        TEST.ASSERT.equal( _stub.calls.add.length, 0, "Aucune écriture sans connexion, appels : " + _stub.calls.add.length );
        TEST.ASSERT.equal( TEST_sharedFeedback(), NOTES.SHARED_AUTH_REQUIRED, "Le message « connexion requise » est affiché, obtenu : [" + TEST_sharedFeedback() + "]" );
        TEST.ASSERT.equal( TEST_notesPane().querySelector( ".notes-add-row [data-name='shared-note-title']" ).value, "Note abandonnée", "La saisie en cours est conservée (feedback posé en place)" );
        return TEST.withCleanup( TEST.wait(), function () { _stub.restore(); TEST.RESET.sheet(); } );

    } );
} );

TEST.RUNNER.register( "[COMMUNES] connecté mais hors de tout groupe : refus explicite AVANT l'écriture", function () {

    TEST.RESET.sheet();
    let _uuid = CONTROLLER.Character.current_character.getUUID();
    let _docs = {};
    _docs[ _uuid ] = { "save": { "notes": [] }, "name": "Perso", "owner": "uid-mj", "members": [] };
    let _stub = TEST_stubSharedRemote( {
        "docs": _docs,
        "groups": [ { "name": "Enfants", "character_ids": [ "perso-9" ] } ],
        "notes": []
    } );

    return TEST.clickTab( ".character-sheet-windows", CHARACTER.NotesWindow.NAME ).then( function () {

        return TEST.wait();

    } ).then( function () {

        let _tab = TEST_notesPane().querySelector( ".notes-subtab[data-subtab='shared']" );
        if ( _tab ) { _tab.click(); }
        return TEST.wait();

    } ).then( function () {

        return TEST.wait();

    } ).then( function () {

        return TEST.wait();

    } ).then( function () {

        TEST.ASSERT.equal( TEST_sharedFeedback(), "", "Connecté, l'ouverture de l'onglet n'affiche pas de feedback, obtenu : [" + TEST_sharedFeedback() + "]" );
        TEST_sharedFillAddRow( "Lieux", "Note orpheline", "Ne doit pas partir en base." );
        return TEST.wait();

    } ).then( function () {

        return TEST.wait();

    } ).then( function () {

        TEST.ASSERT.equal( _stub.calls.add.length, 0, "Aucune écriture pour un personnage hors groupe, appels : " + _stub.calls.add.length );
        TEST.ASSERT.equal( TEST_sharedFeedback(), NOTES.SHARED_NO_GROUP, "Le refus explicite est affiché, obtenu : [" + TEST_sharedFeedback() + "]" );
        return TEST.withCleanup( TEST.wait(), function () { _stub.restore(); TEST.RESET.sheet(); } );

    } );
} );

TEST.RUNNER.register( "[COMMUNES] écriture refusée par Firestore : le code d'erreur est cité dans le message", function () {

    TEST.RESET.sheet();
    let _uuid = CONTROLLER.Character.current_character.getUUID();
    let _docs = {};
    _docs[ _uuid ] = { "save": { "notes": [] }, "name": "Perso", "owner": "uid-mj", "members": [] };
    let _stub = TEST_stubSharedRemote( {
        "docs": _docs,
        "groups": [ { "name": "Vendredi", "character_ids": [ _uuid ] } ],
        "notes": [],
        "add_error": "permission-denied"
    } );

    return TEST.clickTab( ".character-sheet-windows", CHARACTER.NotesWindow.NAME ).then( function () {

        return TEST.wait();

    } ).then( function () {

        let _tab = TEST_notesPane().querySelector( ".notes-subtab[data-subtab='shared']" );
        if ( _tab ) { _tab.click(); }
        return TEST.wait();

    } ).then( function () {

        return TEST.wait();

    } ).then( function () {

        return TEST.wait();

    } ).then( function () {

        TEST_sharedFillAddRow( "PNJ", "Note refusée", "Règles à jour ?" );
        return TEST.wait();

    } ).then( function () {

        return TEST.wait();

    } ).then( function () {

        TEST.ASSERT.equal( _stub.calls.add.length, 1, "L'écriture a bien été tentée, appels : " + _stub.calls.add.length );
        let _feedback = TEST_sharedFeedback();
        TEST.ASSERT.ok( _feedback.indexOf( NOTES.SHARED_WRITE_REFUSED ) === 0, "Le message de refus est affiché, obtenu : [" + _feedback + "]" );
        TEST.ASSERT.ok( _feedback.indexOf( "permission-denied" ) !== -1, "Le code d'erreur Firestore est cité, obtenu : [" + _feedback + "]" );
        TEST.ASSERT.isNull( TEST_notesPane().querySelector( ".notes-entry[data-uuid='new-note-id']" ), "Aucune note rendue après un refus" );
        return TEST.withCleanup( TEST.wait(), function () { _stub.restore(); TEST.RESET.sheet(); } );

    } );
} );
