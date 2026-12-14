"use strict";
/**
 * [NOTIFICATIONS] onglet Notifications (dernier de la navigation) : deux
 * sections distinctes — « Infos » = les notes poussées par le serveur (flag
 * from_server, lecture seule, dépliables au clic) et « Notifications du
 * serveur » = le loot (couvert par scenario_loot.js, qui tourne sur cet
 * onglet). L'onglet Notes n'affiche que les notes PERSONNELLES.
 *  1. Page vide : onglet présent, état vide « Aucune notification… ».
 *  2. Info serveur (from_server) : affichée dans Notifications (lecture
 *     seule, dépliable au clic), PAS dans Notes ; note perso : dans Notes,
 *     pas dans Infos.
 *  3. Save → load : from_server conservé (getServerNotes / getLocalNotes).
 *  4. Bouton « → Notes » sur une info : transfert en note perso (domaine,
 *     DOM des deux onglets, save + relecture), le clic ne déplie pas l'entrée.
 *  5. Firestore configuré = la section loot reste visible (bouton 🔄).
 */

function TEST_notifPane() {
    return document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.NotificationsWindow.NAME + "']" );
}

function TEST_notesPane() {
    return document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.NotesWindow.NAME + "']" );
}

TEST.RUNNER.register( "[NOTIFICATIONS] page vide = onglet présent, état vide, sections masquées", function () {
    TEST.RESET.sheet();
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.NotificationsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        TEST.ASSERT.equal( _character.windows.getActiveWindow().getName(), CHARACTER.NotificationsWindow.NAME, "Le clic devrait activer l'onglet Notifications" );
        let _pane = TEST_notifPane();
        TEST.ASSERT.notNull( _pane, "Le panneau de l'onglet Notifications devrait exister" );
        if ( !_pane ) {
            return;
        }
        let _empty = _pane.querySelector( ".notif-empty" );
        TEST.ASSERT.notNull( _empty, "L'état vide devrait exister" );
        TEST.ASSERT.ok( _empty && !_empty.classList.contains( "hidden" ), "L'état vide devrait etre visible, obtenu : " + ( _empty && _empty.className ) );
        TEST.ASSERT.ok( _pane.querySelector( ".notif-infos-section" ).classList.contains( "hidden" ), "La section Infos est masquée sans info serveur" );
        TEST.ASSERT.ok( _pane.querySelector( ".notes-loot-section" ).classList.contains( "hidden" ), "La section loot est masquée sans loot" );
    } );
} );

TEST.RUNNER.register( "[NOTIFICATIONS] info serveur = dans Notifications (lecture seule, dépliable), pas dans Notes ; note perso = l'inverse", function () {
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.NotificationsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        // Info poussée par le serveur (comme sendEvent : from_server: true)
        _character.getNotes().updateData( [ { "category": "PNJ", "title": "Gobelin chef", "text": "Il dort près du pont de pierre.", "from_server": true } ] );
        _character.doActionAfter( "event__notes__reloaded", { "param__notes__status": "ok", "param__notes__count": 1 } );
        // Note personnelle ajoutée au geste
        _character.doActionAfter( "event__note__add", { "param__note__category": "Quête", "param__note__title": "Trouver la clé", "param__note__text": "Chez le maire." } );
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        TEST.ASSERT.equal( _character.getNotes().getServerNotes().length, 1, "Une note serveur, obtenue : " + _character.getNotes().getServerNotes().length );
        TEST.ASSERT.equal( _character.getNotes().getLocalNotes().length, 1, "Une note perso, obtenue : " + _character.getNotes().getLocalNotes().length );
        // Dans Notifications : l'info, en lecture seule, dépliable
        let _pane  = TEST_notifPane();
        let _entry = _pane.querySelector( ".notif-info-entry[data-uuid='PNJ__Gobelin chef']" );
        TEST.ASSERT.notNull( _entry, "L'info serveur devrait etre rendue dans Notifications" );
        if ( _entry ) {
            TEST.ASSERT.equal( _entry.querySelector( ".notif-info-category" ).textContent, "[PNJ]", "La catégorie de l'info" );
            TEST.ASSERT.equal( _entry.querySelector( ".notif-info-title" ).textContent, "Gobelin chef", "Le titre de l'info" );
            TEST.ASSERT.equal( _entry.querySelector( ".notif-info-preview" ).textContent, "Il dort près du pont de pierre.", "L'aperçu de l'info" );
            TEST.ASSERT.isNull( _entry.querySelector( ".notes-entry-edit" ), "Lecture seule : pas de roue crantée" );
            TEST.ASSERT.isNull( _entry.querySelector( ".notes-entry-remove" ), "Lecture seule : pas de croix" );
            TEST.ASSERT.isNull( _pane.querySelector( ".notif-info-entry[data-uuid='Quête__Trouver la clé']" ), "La note perso n'est PAS dans Infos" );
            // dépliage au clic
            _entry.click();
            let _open = _pane.querySelector( ".notif-info-entry.open" );
            TEST.ASSERT.notNull( _open, "Le clic déplie l'info" );
            if ( _open ) {
                TEST.ASSERT.equal( _open.querySelector( ".notif-info-full" ).textContent, "Il dort près du pont de pierre.", "Le texte complet déplié" );
            }
        }
        TEST.ASSERT.equal( _pane.querySelector( ".notif-infos-title" ).textContent.indexOf( "Infos (1)" ) !== -1, true, "Le titre Infos porte le compte, obtenu : " + _pane.querySelector( ".notif-infos-title" ).textContent );
        // Dans Notes : seule la note perso
        let _notes_pane = TEST_notesPane();
        let _rows       = _notes_pane.querySelectorAll( ".notes-entry" );
        TEST.ASSERT.equal( _rows.length, 1, "Une seule note dans l'onglet Notes, obtenue : " + _rows.length );
        if ( _rows.length ) {
            TEST.ASSERT.ok( _rows[ 0 ].getAttribute( "data-uuid" ).indexOf( "Quête__" ) === 0, "C'est la note perso, obtenu : " + _rows[ 0 ].getAttribute( "data-uuid" ) );
        }
    } );
} );

TEST.RUNNER.register( "[NOTIFICATIONS] save → load conserve from_server (séparation infos / perso)", function () {
    let _character = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge" );
    if ( !_character ) {
        return;
    }
    let _saved    = _character.getDataToSave();
    TEST.ASSERT.equal( _saved.notes.length, 2, "Le save porte les 2 notes, obtenu : " + ( _saved.notes && _saved.notes.length ) );
    let _server_note = null;
    for ( let i = 0; i < _saved.notes.length; i++ ) {
        if ( _saved.notes[ i ].title === "Gobelin chef" ) {
            _server_note = _saved.notes[ i ];
        }
    }
    TEST.ASSERT.ok( _server_note && _server_note.from_server === true, "Le save marque from_server sur la note du MJ" );
    let _reloaded = new CHARACTER.Current();
    _reloaded.updateData( _saved );
    _reloaded.doActionAfter( "event__data_loaded__done", { "param__current_character__object": _reloaded } );
    TEST.ASSERT.equal( _reloaded.getNotes().getServerNotes().length, 1, "getServerNotes après relecture" );
    TEST.ASSERT.equal( _reloaded.getNotes().getLocalNotes().length, 1, "getLocalNotes après relecture" );
    TEST.ASSERT.ok( _reloaded.getNotes().getServerNotes()[ 0 ].isFromServer(), "isFromServer relu" );
    TEST.ASSERT.ok( !_reloaded.getNotes().getLocalNotes()[ 0 ].isFromServer(), "La note perso n'est pas from_server" );
    // vieux save sans flag : note perso
    let _reloaded2 = new CHARACTER.Current();
    _reloaded2.updateData( { "uuid": "x", "notes": [ { "category": "Info", "title": "Vieille note", "text": "..." } ] } );
    TEST.ASSERT.equal( _reloaded2.getNotes().getLocalNotes().length, 1, "Sans flag = note perso (vieux saves)" );
    TEST.ASSERT.equal( _reloaded2.getNotes().getServerNotes().length, 0, "Sans flag = pas une info serveur" );
    return Promise.resolve();
} );

TEST.RUNNER.register( "[NOTIFICATIONS] « → Notes » transfère l'info serveur en note perso (sans déplier l'entrée)", function () {
    return Promise.resolve().then( function () {
        let _character = CONTROLLER.Character.current_character;
        TEST.ASSERT.notNull( _character, "Pre-condition : personnage chargé" );
        if ( !_character ) {
            return;
        }
        // Une deuxième info serveur, posée comme sendEvent (from_server: true)
        _character.getNotes().updateData( [ { "category": "Lieux", "title": "Pont de pierre", "text": "Garde du côté est.", "from_server": true } ] );
        _character.doActionAfter( "event__notes__reloaded", { "param__notes__status": "ok", "param__notes__count": 2 } );
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        let _win       = _character.windows.getActiveWindow();
        TEST.ASSERT.equal( _win.getName(), CHARACTER.NotificationsWindow.NAME, "L'onglet Notifications est actif" );
        // Replier l'info laissée ouverte par le test précédent
        let _old = TEST_notifPane().querySelector( ".notif-info-entry[data-uuid='PNJ__Gobelin chef']" );
        if ( _old && _old.classList.contains( "open" ) ) {
            _old.click();
        }
        let _entry = TEST_notifPane().querySelector( ".notif-info-entry[data-uuid='Lieux__Pont de pierre']" );
        TEST.ASSERT.notNull( _entry, "La nouvelle info serveur est rendue" );
        if ( !_entry ) {
            return;
        }
        let _button = _entry.querySelector( ".notif-info-transfer" );
        TEST.ASSERT.notNull( _button, "Le bouton « → Notes » est présent sur l'info" );
        TEST.ASSERT.equal( _win.open_info_uuid, null, "Aucune info dépliée avant le clic" );
        if ( _button ) {
            _button.click();
        }
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        let _win       = _character.windows.getActiveWindow();
        // Le bus stoppe la propagation : le clic sur le bouton n'a pas déplié l'entrée
        TEST.ASSERT.equal( _win.open_info_uuid, null, "Le clic sur « → Notes » ne déplie pas l'entrée, open_info_uuid : " + _win.open_info_uuid );
        // Domaine : l'info est devenue une note perso
        TEST.ASSERT.equal( _character.getNotes().getServerNotes().length, 1, "Il reste une info serveur, obtenue : " + _character.getNotes().getServerNotes().length );
        TEST.ASSERT.equal( _character.getNotes().getLocalNotes().length, 2, "Deux notes perso (1 du test 2 + le transfert), obtenues : " + _character.getNotes().getLocalNotes().length );
        let _transferred = _character.getNotes().getContentByUUID( "Lieux__Pont de pierre" );
        TEST.ASSERT.notNull( _transferred, "La note transférée existe" );
        TEST.ASSERT.ok( _transferred && !_transferred.isFromServer(), "from_server est tombé sur la note transférée" );
        // DOM Notifications : l'entrée a quitté la section Infos
        TEST.ASSERT.isNull( TEST_notifPane().querySelector( ".notif-info-entry[data-uuid='Lieux__Pont de pierre']" ), "L'info transférée n'est plus dans Notifications" );
        TEST.ASSERT.ok( TEST_notifPane().querySelector( ".notif-infos-title" ).textContent.indexOf( "Infos (1)" ) !== -1, "Le compte Infos passe à 1, obtenu : " + TEST_notifPane().querySelector( ".notif-infos-title" ).textContent );
        // DOM Notes : la note transférée est rendue dans l'onglet Notes
        TEST.ASSERT.notNull( TEST_notesPane().querySelector( ".notes-entry[data-uuid='Lieux__Pont de pierre']" ), "La note transférée est dans l'onglet Notes" );
        // Save : from_server=false persisté
        let _saved = _character.getDataToSave();
        let _saved_note = null;
        for ( let i = 0; i < _saved.notes.length; i++ ) {
            if ( _saved.notes[ i ].title === "Pont de pierre" ) {
                _saved_note = _saved.notes[ i ];
            }
        }
        TEST.ASSERT.ok( _saved_note && _saved_note.from_server === false, "Le save pousse from_server=false sur la note transférée" );
        // Relecture : la note transférée reste perso
        let _reloaded = new CHARACTER.Current();
        _reloaded.updateData( _saved );
        _reloaded.doActionAfter( "event__data_loaded__done", { "param__current_character__object": _reloaded } );
        TEST.ASSERT.equal( _reloaded.getNotes().getServerNotes().length, 1, "Après relecture : une seule info serveur" );
        let _reloaded_note = _reloaded.getNotes().getContentByUUID( "Lieux__Pont de pierre" );
        TEST.ASSERT.ok( _reloaded_note && !_reloaded_note.isFromServer(), "La note transférée reste perso après relecture" );
    } );
} );

TEST.RUNNER.register( "[NOTIFICATIONS] Firestore configuré = la section loot reste visible (bouton 🔄) même sans loot", function () {
    let _restore = TEST_stubRemoteSave( {}, { "uid": "test-uid" } );
    let _promise = Promise.resolve().then( function () {
        TEST.RESET.sheet();
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.NotificationsWindow.NAME );
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _pane    = TEST_notifPane();
        let _section = _pane.querySelector( ".notes-loot-section" );
        TEST.ASSERT.notNull( _section, "La section loot devrait exister" );
        TEST.ASSERT.ok( _section && !_section.classList.contains( "hidden" ), "La section loot devrait être visible avec Firestore configuré, obtenu : " + ( _section && _section.className ) );
        TEST.ASSERT.isNull( _section.querySelector( ".notes-loot-refresh" ), "Plus de 🔄 dans la section loot (déplacé en tête de page)" );
        TEST.ASSERT.notNull( _pane.querySelector( ".notif-header .notif-refresh" ), "Le bouton 🔄 devrait être présent en tête de page même sans loot" );
        TEST.ASSERT.notNull( _section.querySelector( ".notes-loot-empty" ), "Le label « aucun loot » devrait être affiché" );
        TEST.ASSERT.isNull( _section.querySelector( ".notes-loot-clean" ), "Pas de bouton ✕ sans loot" );
        let _empty = _pane.querySelector( ".notif-empty" );
        TEST.ASSERT.ok( _empty && _empty.classList.contains( "hidden" ), "L'état vide global est masqué (la section loot occupe l'onglet)" );
    } );
    return TEST.withCleanup( _promise, function () { _restore(); TEST.RESET.sheet(); } );
} );

TEST.RUNNER.register( "[NOTIFICATIONS] 🔄 en tête de page, liste vide = relit infos + loot distants sans F5", function () {
    let _store    = {};
    let _restore  = TEST_stubRemoteSave( _store, { "uid": "test-uid" } );
    let _promise  = Promise.resolve().then( function () {
        TEST.RESET.sheet();
        let _uuid = CONTROLLER.Character.current_character.getUUID();
        // Le serveur a poussé une info (from_server) + un loot depuis : rien
        // n'est encore en local (liste vide)
        _store[ _uuid ] = {
            "save": {
                "notes": [ { "category": "PNJ", "title": "Gobelin chef", "text": "Il dort près du pont.", "from_server": true } ],
                "loot" : [ { "uuid": "loot__srv", "name": "Gobelin", "lines": [ { "item": "Dague", "qty": 1, "qty_total": 1, "kind": "weapon" } ], "coins": { "pp": 0, "po": 0, "pa": 2, "pc": 0 }, "coins_total": { "pp": 0, "po": 0, "pa": 2, "pc": 0 }, "note": "", "rolls": [], "found": false } ]
            },
            "name": _uuid,
            "owner": "test-uid"
        };
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.NotificationsWindow.NAME ).then( function () {
            return TEST.wait();
        } ).then( function () {
            let _pane = TEST_notifPane();
            TEST.ASSERT.isNull( _pane.querySelector( ".notif-info-entry" ), "Pre-condition : aucune info en local" );
            TEST.ASSERT.isNull( _pane.querySelector( ".notes-loot-card" ), "Pre-condition : aucun loot en local" );
            let _refresh = _pane.querySelector( ".notif-header .notif-refresh" );
            TEST.ASSERT.notNull( _refresh, "Le 🔄 en tête de page devrait être rendu même liste vide (stub Firestore)" );
            if ( _refresh ) {
                _refresh.click();
            }
            return TEST.wait( 250 );
        } ).then( function () {
            let _pane      = TEST_notifPane();
            let _character = CONTROLLER.Character.current_character;
            TEST.ASSERT.equal( _character.getNotes().getServerNotes().length, 1, "L'info distante devrait être fusionnée, obtenue : " + _character.getNotes().getServerNotes().length );
            TEST.ASSERT.equal( _character.getLoot().getSize(), 1, "Le loot distant devrait être fusionné, obtenu : " + _character.getLoot().getSize() );
            TEST.ASSERT.notNull( _pane.querySelector( ".notif-info-entry[data-uuid='PNJ__Gobelin chef']" ), "L'info apparaît dans la page SANS F5" );
            TEST.ASSERT.notNull( _pane.querySelector( ".notes-loot-card[data-uuid='loot__srv']" ), "La carte de loot apparaît dans la page SANS F5" );
            TEST.ASSERT.notNull( _pane.querySelector( ".notif-header .notif-feedback" ), "Le feedback du refresh s'affiche en tête de page" );
        } );
    } );
    return TEST.withCleanup( _promise, function () { _restore(); TEST.RESET.sheet(); } );
} );
