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
 *  6. Badge warning de l'onglet = notifications non traitées (infos non
 *     transférées + lignes de loot restantes), retombe à vide une fois tout
 *     traité.
 *  7. Repos long = notifications-ACTIONS : AUCUN effet avant le ✓ d'une
 *     notification (acceptation une à une), ✕ refuse sans effet ; badge +1
 *     par notification non traitée ; transitoire (pas dans Notes, pas dans le
 *     save).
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

function TEST_notifBadge() {
    return document.querySelector( ".character-sheet-windows .gs-window-element-V2[data-name='" + CHARACTER.NotificationsWindow.NAME + "'] .gs-counter.gs-warnings-counter" );
}

TEST.RUNNER.register( "[NOTIFICATIONS] badge warning de l'onglet = notifications non traitées (infos non transférées + lignes de loot restantes)", function () {
    let _promise = Promise.resolve().then( function () {
        TEST.RESET.sheet();
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.NotificationsWindow.NAME );
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _badge = TEST_notifBadge();
        TEST.ASSERT.notNull( _badge, "Le badge warning devrait exister sur l'onglet Notifications" );
        if ( !_badge ) {
            return;
        }
        return TEST.waitCounterValue( _badge, "" ).then( function () {
            TEST.ASSERT.equal( _badge.getAttribute( "data-number" ), "", "Page vide : badge vide, obtenu : " + _badge.getAttribute( "data-number" ) );
        } );
    } ).then( function () {
        // 2 infos serveur non transférées
        let _character = CONTROLLER.Character.current_character;
        _character.getNotes().updateData( [
            { "category": "PNJ", "title": "Gobelin chef", "text": "Dort près du pont.", "from_server": true },
            { "category": "Lieux", "title": "Pont de pierre", "text": "Garde à l'est.", "from_server": true }
        ] );
        // comme le 🔄 réel : les fenêtres sont prévenues par event__notes__reloaded
        _character.windows.doActionAfterContentChildren( "event__notes__reloaded", { "param__notes__status": "ok", "param__notes__count": 2 } );
        return TEST.wait( 150 );
    } ).then( function () {
        let _badge = TEST_notifBadge();
        return TEST.waitCounterValue( _badge, "2" ).then( function () {
            TEST.ASSERT.equal( _badge.getAttribute( "data-number" ), "2", "2 infos non transférées = badge 2, obtenu : " + _badge.getAttribute( "data-number" ) );
        } );
    } ).then( function () {
        // + loot : 2 lignes avec restant + la ligne argent = +3 → badge 5
        let _character = CONTROLLER.Character.current_character;
        _character.getLoot().updateData( [ {
            "uuid"        : "loot__badge",
            "name"        : "Coffre",
            "lines"       : [
                { "item": "Épée longue", "qty": 1, "qty_total": 1 },
                { "item": "Flèche", "qty": 10, "qty_total": 10 }
            ],
            "coins"       : { "pp": 0, "po": 0, "pa": 3, "pc": 0 },
            "coins_total" : { "pp": 0, "po": 0, "pa": 3, "pc": 0 },
            "note"        : "",
            "rolls"       : [],
            "found"       : false
        } ] );
        _character.doActionAfter( "event__loot__reloaded", { "param__loot__status": "ok", "param__loot__count": 1, "param__loot__kept": 0 } );
        return TEST.wait( 150 );
    } ).then( function () {
        let _badge = TEST_notifBadge();
        return TEST.waitCounterValue( _badge, "5" ).then( function () {
            TEST.ASSERT.equal( _badge.getAttribute( "data-number" ), "5", "2 infos + 2 lignes + argent = badge 5, obtenu : " + _badge.getAttribute( "data-number" ) );
        } );
    } ).then( function () {
        // Traitement d'une info (transfert « → Notes » au niveau domaine) → badge 4
        let _character = CONTROLLER.Character.current_character;
        _character.doActionAfter( "event__note__transfer", { "param__note__uuid": "PNJ__Gobelin chef" } );
        return TEST.wait( 150 );
    } ).then( function () {
        let _badge = TEST_notifBadge();
        return TEST.waitCounterValue( _badge, "4" ).then( function () {
            TEST.ASSERT.equal( _badge.getAttribute( "data-number" ), "4", "Après transfert d'une info : badge 4, obtenu : " + _badge.getAttribute( "data-number" ) );
            TEST.ASSERT.equal( CONTROLLER.Character.current_character.getNotes().getServerNotes().length, 1, "Une seule info serveur restante" );
        } );
    } ).then( function () {
        // « Tout » sur la ligne Flèche (10×, ligne 1) la vide → badge 3
        let _card = TEST_notifPane().querySelector( ".notes-loot-card[data-uuid='loot__badge']" );
        TEST.ASSERT.notNull( _card, "La carte de loot devrait être rendue" );
        if ( !_card ) {
            return;
        }
        let _lines = _card.querySelectorAll( ".notes-loot-line" );
        TEST.ASSERT.equal( _lines.length, 3, "3 lignes (2 objets + argent), obtenues : " + _lines.length );
        let _btn = _lines[ 1 ].querySelector( ".notes-loot-take-btn.all" );
        TEST.ASSERT.notNull( _btn, "Le bouton « Tout » de la ligne Flèche" );
        if ( _btn ) {
            _btn.click();
        }
        return TEST.wait( 150 );
    } ).then( function () {
        let _badge = TEST_notifBadge();
        return TEST.waitCounterValue( _badge, "3" ).then( function () {
            TEST.ASSERT.equal( _badge.getAttribute( "data-number" ), "3", "Ligne Flèche vidée : badge 3, obtenu : " + _badge.getAttribute( "data-number" ) );
            let _entry = CONTROLLER.Character.current_character.getLoot().getContentByUUID( "loot__badge" );
            TEST.ASSERT.equal( _entry.getLineRemaining( 1 ), 0, "Restant 0 sur la ligne Flèche" );
        } );
    } ).then( function () {
        // « Tout » sur la ligne argent → badge 2
        let _card      = TEST_notifPane().querySelector( ".notes-loot-card[data-uuid='loot__badge']" );
        let _coins_btn = _card ? _card.querySelector( ".notes-loot-coins .notes-loot-take-btn.all" ) : null;
        if ( _coins_btn ) {
            _coins_btn.click();
        }
        return TEST.wait( 150 );
    } ).then( function () {
        let _badge = TEST_notifBadge();
        return TEST.waitCounterValue( _badge, "2" ).then( function () {
            TEST.ASSERT.equal( _badge.getAttribute( "data-number" ), "2", "Argent pris : badge 2, obtenu : " + _badge.getAttribute( "data-number" ) );
        } );
    } ).then( function () {
        // « Tout » sur la ligne Épée (ligne 0) → badge 1 (reste l'info serveur)
        let _card      = TEST_notifPane().querySelector( ".notes-loot-card[data-uuid='loot__badge']" );
        let _line0_btn = _card ? _card.querySelectorAll( ".notes-loot-line" )[ 0 ].querySelector( ".notes-loot-take-btn.all" ) : null;
        if ( _line0_btn ) {
            _line0_btn.click();
        }
        return TEST.wait( 150 );
    } ).then( function () {
        let _badge = TEST_notifBadge();
        return TEST.waitCounterValue( _badge, "1" ).then( function () {
            TEST.ASSERT.equal( _badge.getAttribute( "data-number" ), "1", "Épée prise : badge 1, obtenu : " + _badge.getAttribute( "data-number" ) );
        } );
    } ).then( function () {
        // Transfert de la dernière info → tout est traité → badge vide
        let _character = CONTROLLER.Character.current_character;
        _character.doActionAfter( "event__note__transfer", { "param__note__uuid": "Lieux__Pont de pierre" } );
        return TEST.wait( 150 );
    } ).then( function () {
        let _badge = TEST_notifBadge();
        return TEST.waitCounterValue( _badge, "" ).then( function () {
            TEST.ASSERT.equal( _badge.getAttribute( "data-number" ), "", "Tout traité : badge retombe à vide, obtenu : " + _badge.getAttribute( "data-number" ) );
        } );
    } );
    return TEST.withCleanup( _promise, function () { TEST.RESET.sheet(); } );
} );

TEST.RUNNER.register( "[NOTIFICATIONS] repos long = notifications-ACTIONS : aucun effet avant le ✓ (une à une), ✕ refuse sans effet", function () {
    let _promise = Promise.resolve().then( function () {
        TEST.RESET.sheet();
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.NotificationsWindow.NAME );
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _badge = TEST_notifBadge();
        return TEST.waitCounterValue( _badge, "" ).then( function () {
            TEST.ASSERT.equal( _badge.getAttribute( "data-number" ), "", "Badge vide avant repos, obtenu : " + _badge.getAttribute( "data-number" ) );
        } );
    } ).then( function () {
        // État partiel : PV -5, 3 PV temporaires, 1 emplacement dépensé
        let _character = CONTROLLER.Character.current_character;
        let _health    = _character.getHealth();
        _health.setCurrentHP( _health.getMaxHP() - 5 );
        _health.setTempHP( 3 );
        let _daily = _character.getDailyPreparation();
        _daily.setSlotValue( "1", 0, "Boule de feu" );
        _daily.toggleSpent( "1", 0 );
        // Le geste du bouton « Repos long » (bande PV de l'Aventure)
        _character.doActionAfter( "event__rest__long", {} );
        return TEST.wait( 150 );
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        let _badge     = TEST_notifBadge();
        // 3 notifications-actions, AUCUN effet appliqué pour l'instant
        let _sys    = _character.getNotes().getSystemNotes();
        let _titles = _sys.map( function ( n ) { return n.getTitle(); } ).sort().join( "|" );
        TEST.ASSERT.equal( _sys.length, 3, "3 événements = 3 notes système, obtenues : " + _sys.length );
        TEST.ASSERT.equal( _titles, [ "Gains de PV", "PV temporaires perdus", "Sorts réallumés" ].sort().join( "|" ), "Un titre par événement, obtenus : " + _titles );
        TEST.ASSERT.equal( _character.getHealth().getCurrentHP(), _character.getHealth().getMaxHP() - 5, "Le repos long N'applique PAS les PV tant que non accepté, obtenu : " + _character.getHealth().getCurrentHP() );
        TEST.ASSERT.equal( _character.getHealth().getTempHP(), 3, "PV temp inchangés avant acceptation" );
        TEST.ASSERT.ok( _character.getDailyPreparation().isSpent( "1", 0 ), "Emplacement toujours dépensé avant acceptation" );
        // Le gain chiffré + l'action embarquée sur la note
        let _pv_note = _character.getNotes().getContentByUUID( "Système__Gains de PV" );
        TEST.ASSERT.ok( _pv_note && _pv_note.getText().indexOf( "+5 PV" ) !== -1, "Le gain chiffré dans le texte, obtenu : " + ( _pv_note && _pv_note.getText() ) );
        TEST.ASSERT.ok( _pv_note && _pv_note.getAction() && _pv_note.getAction().kind === "rest_pv_max", "L'action est embarquée sur la note" );
        // Transitoire : pas perso, pas sauvegardé
        TEST.ASSERT.equal( _character.getNotes().getLocalNotes().length, 0, "Les notes système ne sont PAS des notes perso" );
        TEST.ASSERT.equal( _character.getDataToSave().notes.length, 0, "Les notes système ne sont pas sauvegardées" );
        // Badge 3 + 3 entrées avec ✓ au DOM
        return TEST.waitCounterValue( _badge, "3" ).then( function () {
            TEST.ASSERT.equal( _badge.getAttribute( "data-number" ), "3", "Badge 3 (une par action non traitée), obtenu : " + _badge.getAttribute( "data-number" ) );
            let _section = TEST_notifPane().querySelector( ".notif-events-section" );
            TEST.ASSERT.equal( _section.querySelectorAll( ".notif-info-entry" ).length, 3, "3 entrées rendues" );
            TEST.ASSERT.equal( _section.querySelectorAll( ".notif-info-accept" ).length, 3, "3 boutons ✓ (un par action), obtenus : " + _section.querySelectorAll( ".notif-info-accept" ).length );
        } );
    } ).then( function () {
        // ✓ sur « Gains de PV » (geste réel) → effet appliqué, note retirée, badge 2
        TEST_notifPane().querySelector( ".notif-info-entry[data-uuid='Système__Gains de PV'] .notif-info-accept" ).click();
        return TEST.wait( 150 );
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        TEST.ASSERT.equal( _character.getHealth().getCurrentHP(), _character.getHealth().getMaxHP(), "✓ « Gains de PV » applique l'effet : PV au max, obtenu : " + _character.getHealth().getCurrentHP() );
        TEST.ASSERT.isNull( _character.getNotes().getContentByUUID( "Système__Gains de PV" ), "La notification acceptée a quitté le domaine" );
        // Le gain est logué dans le journal PV (entrée « soins », source « Repos long »)
        let _history = _character.getHealth().getHistoryEntries();
        TEST.ASSERT.equal( _history.getSize(), 1, "Le ✓ « Gains de PV » devrait loguer une entrée de journal, obtenu : " + _history.getSize() );
        let _entry = _history.getContent( 0 );
        TEST.ASSERT.equal( _entry.getType(), "heal", "L'entrée loguée devrait être de type « heal », obtenu : " + _entry.getType() );
        TEST.ASSERT.equal( _entry.getValue(), 5, "L'entrée devrait porter le gain de 5 PV, obtenu : " + _entry.getValue() );
        let _badge = TEST_notifBadge();
        return TEST.waitCounterValue( _badge, "2" ).then( function () {
            TEST.ASSERT.equal( _badge.getAttribute( "data-number" ), "2", "Badge 2 après acceptation, obtenu : " + _badge.getAttribute( "data-number" ) );
        } );
    } ).then( function () {
        // ✓ sur « Sorts réallumés » → emplacement réallumé, préparation gardée, badge 1
        TEST_notifPane().querySelector( ".notif-info-entry[data-uuid='Système__Sorts réallumés'] .notif-info-accept" ).click();
        return TEST.wait( 150 );
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        TEST.ASSERT.notOk( _character.getDailyPreparation().isSpent( "1", 0 ), "✓ « Sorts réallumés » applique l'effet" );
        TEST.ASSERT.equal( _character.getDailyPreparation().getSlotValue( "1", 0 ), "Boule de feu", "La préparation est conservée" );
        let _badge = TEST_notifBadge();
        return TEST.waitCounterValue( _badge, "1" ).then( function () {
            TEST.ASSERT.equal( _badge.getAttribute( "data-number" ), "1", "Badge 1, obtenu : " + _badge.getAttribute( "data-number" ) );
        } );
    } ).then( function () {
        // ✕ sur « PV temporaires perdus » → REFUS : pas d'effet, note retirée, badge vide
        TEST_notifPane().querySelector( ".notif-info-entry[data-uuid='Système__PV temporaires perdus'] .notif-info-dismiss" ).click();
        return TEST.wait( 150 );
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        TEST.ASSERT.equal( _character.getHealth().getTempHP(), 3, "✕ refuse : les PV temporaires restent à 3, obtenus : " + _character.getHealth().getTempHP() );
        TEST.ASSERT.equal( _character.getNotes().getSystemNotes().length, 0, "Toutes les notifications traitées" );
        let _badge = TEST_notifBadge();
        return TEST.waitCounterValue( _badge, "" ).then( function () {
            TEST.ASSERT.equal( _badge.getAttribute( "data-number" ), "", "Badge vide une fois toutes les actions acceptées/refusées, obtenu : " + _badge.getAttribute( "data-number" ) );
        } );
    } ).then( function () {
        // Repos long avec RIEN en attente : note générique SANS action (pas de ✓)
        let _character = CONTROLLER.Character.current_character;
        _character.getHealth().setTempHP( 0 );
        _character.doActionAfter( "event__rest__long", {} );
        return TEST.wait( 150 );
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        let _sys       = _character.getNotes().getSystemNotes();
        TEST.ASSERT.equal( _sys.length, 1, "Repos sans aucun changement = une seule note, obtenues : " + _sys.length );
        TEST.ASSERT.equal( _sys[ 0 ].getTitle(), NOTES.LONG_REST_TITLE, "Note générique « Repos long », obtenu : " + _sys[ 0 ].getTitle() );
        TEST.ASSERT.isNull( _sys[ 0 ].getAction(), "Pas d'action sur la note générique" );
        let _entry = TEST_notifPane().querySelector( ".notif-info-entry[data-uuid='Système__Repos long']" );
        TEST.ASSERT.notNull( _entry && _entry.querySelector( ".notif-info-dismiss" ), "La note générique a son ✕" );
        TEST.ASSERT.isNull( _entry && _entry.querySelector( ".notif-info-accept" ), "Pas de ✓ sans action" );
        let _badge = TEST_notifBadge();
        return TEST.waitCounterValue( _badge, "1" ).then( function () {
            TEST.ASSERT.equal( _badge.getAttribute( "data-number" ), "1", "Badge 1 pour la note info, obtenu : " + _badge.getAttribute( "data-number" ) );
        } );
    } );
    return TEST.withCleanup( _promise, function () { TEST.RESET.sheet(); } );
} );
