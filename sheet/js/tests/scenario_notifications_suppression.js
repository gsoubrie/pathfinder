"use strict";
/**
 * [NOTIFICATIONS] croix ✕ sur les entrées « notif-info-entry » : chaque info
 * (serveur ou système) porte un bouton ✕ (notif-info-dismiss) qui envoie
 * event__note__remove — l'entrée disparaît du domaine et du DOM, la section
 * Infos se masque quand elle est vide. Le bus stoppant la propagation, le
 * clic sur ✕ ne déplie pas l'entrée. Le bouton « → Notes » reste présent sur
 * les infos serveur.
 */

TEST.RUNNER.register( "[NOTIFICATIONS] croix ✕ sur une info serveur = suppression (domaine + DOM), sans déplier", function () {

    return TEST.clickTab( ".character-sheet-windows", CHARACTER.NotificationsWindow.NAME ).then( function () {

        return TEST.wait();

    } ).then( function () {

        let _character = CONTROLLER.Character.current_character;
        // Info poussée par le serveur (comme sendEvent : from_server: true)
        _character.getNotes().updateData( [ { "category": "PNJ", "title": "Gobelin chef", "text": "Il dort près du pont de pierre.", "from_server": true } ] );
        _character.doActionAfter( "event__notes__reloaded", { "param__notes__status": "ok", "param__notes__count": 1 } );
        // Re-rendu de l'onglet Notifications sur l'état frais (comme à l'activation)
        _character.doActionAfter( "click_on__window_navigation__done", { "window_name": CHARACTER.NotificationsWindow.NAME } );
        return TEST.wait();

    } ).then( function () {

        let _pane  = TEST_notifPane();
        let _entry = _pane.querySelector( ".notif-info-entry[data-uuid='PNJ__Gobelin chef']" );
        TEST.ASSERT.notNull( _entry, "L'info serveur devrait etre rendue" );
        if ( _entry ) {
            TEST.ASSERT.ok( !_entry.classList.contains( "open" ), "L'entrée est repliée avant le clic" );
            let _dismiss = _entry.querySelector( ".notif-info-dismiss" );
            TEST.ASSERT.notNull( _dismiss, "La croix ✕ est rendue sur l'info serveur" );
            TEST.ASSERT.equal( _dismiss ? _dismiss.textContent : null, "✕", "Le libellé de la croix" );
            TEST.ASSERT.notNull( _entry.querySelector( ".notif-info-transfer" ), "Le bouton « → Notes » reste présent" );
            if ( _dismiss ) { _dismiss.click(); }
        }
        return TEST.wait();

    } ).then( function () {

        let _character = CONTROLLER.Character.current_character;
        TEST.ASSERT.isNull( _character.getNotes().getContentByUUID( "PNJ__Gobelin chef" ), "La note est retirée du domaine" );
        TEST.ASSERT.equal( _character.getNotes().getServerNotes().length, 0, "Plus d'info serveur, obtenu : " + _character.getNotes().getServerNotes().length );
        let _pane = TEST_notifPane();
        TEST.ASSERT.isNull( _pane.querySelector( ".notif-info-entry[data-uuid='PNJ__Gobelin chef']" ), "L'entrée a disparu du DOM" );
        TEST.ASSERT.ok( _pane.querySelector( ".notif-infos-section" ).classList.contains( "hidden" ), "La section Infos se masque une fois vide" );

    } );
} );
