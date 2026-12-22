"use strict";
/**
 * [NOTIFICATIONS] journal PV : l'acceptation ✓ de la notification « Gains de
 * PV » du repos long logue les PV acquis dans le journal de la bande PV
 * (onglet Combat) — une entrée « Soins +X PV », source « Repos long ».
 *  1. PV -5 → repos long → avant le ✓ : aucun effet, journal vide.
 *  2. ✓ sur « Gains de PV » (geste réel) → PV au max + UNE entrée de journal
 *     dans le domaine (type « heal », valeur = le gain).
 *  3. Onglet Combat : le journal affiche l'entrée (data-type="heal", libellé
 *     « Soins », valeur « +5 PV », source « Repos long »).
 */

TEST.RUNNER.register( "[NOTIFICATIONS] journal PV = ✓ « Gains de PV » du repos long logue les PV acquis", function () {
    let _promise = Promise.resolve().then( function () {
        TEST.RESET.sheet();
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.NotificationsWindow.NAME );
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        let _health    = _character.getHealth();
        _health.setCurrentHP( _health.getMaxHP() - 5 );
        TEST.ASSERT.equal( _health.getHistoryEntries().getSize(), 0, "Pre-condition : journal vide avant le repos" );
        // Le geste du bouton « Repos long » (bande PV de l'Aventure)
        _character.doActionAfter( "event__rest__long", {} );
        return TEST.wait( 150 );
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        TEST.ASSERT.equal( _character.getHealth().getCurrentHP(), _character.getHealth().getMaxHP() - 5, "Le repos long n'applique PAS les PV tant que non accepté, obtenu : " + _character.getHealth().getCurrentHP() );
        TEST.ASSERT.equal( _character.getHealth().getHistoryEntries().getSize(), 0, "Journal toujours vide avant le ✓" );
        // ✓ sur « Gains de PV » (geste réel)
        TEST_notifPane().querySelector( ".notif-info-entry[data-uuid='Système__Gains de PV'] .notif-info-accept" ).click();
        return TEST.wait( 150 );
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        let _history   = _character.getHealth().getHistoryEntries();
        TEST.ASSERT.equal( _character.getHealth().getCurrentHP(), _character.getHealth().getMaxHP(), "✓ « Gains de PV » applique l'effet : PV au max, obtenu : " + _character.getHealth().getCurrentHP() );
        TEST.ASSERT.equal( _history.getSize(), 1, "Le ✓ devrait loguer UNE entrée de journal, obtenu : " + _history.getSize() );
        let _entry = _history.getContent( 0 );
        TEST.ASSERT.equal( _entry.getType(), "heal", "L'entrée devrait être de type « heal », obtenu : " + _entry.getType() );
        TEST.ASSERT.equal( _entry.getValue(), 5, "L'entrée devrait porter le gain de 5 PV, obtenu : " + _entry.getValue() );
        // DOM : onglet Combat, le journal affiche l'entrée
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.CombatWindow.NAME ).then( function () {
            return TEST.wait();
        } );
    } ).then( function () {
        let _journal = document.querySelector( ".property-tab-pane[data-name='" + CHARACTER.CombatWindow.NAME + "'] .combat-health-history" );
        TEST.ASSERT.notNull( _journal, "Pre-condition : le journal devrait être rendu dans l'onglet Combat" );
        if ( !_journal ) {
            return;
        }
        let _entries = _journal.querySelectorAll( ".health-history-entry" );
        TEST.ASSERT.equal( _entries.length, 1, "Une entrée dans le journal DOM, obtenu : " + _entries.length );
        let _first = _entries[ 0 ];
        TEST.ASSERT.equal( _first.getAttribute( "data-type" ), "heal", "data-type = heal, obtenu : " + _first.getAttribute( "data-type" ) );
        TEST.ASSERT.equal( _first.querySelector( ".health-history-entry__label" ).textContent, "Soins", "Libellé « Soins », obtenu : " + _first.querySelector( ".health-history-entry__label" ).textContent );
        TEST.ASSERT.equal( _first.querySelector( ".health-history-entry__value" ).textContent, "+5 PV", "Valeur « +5 PV », obtenue : " + _first.querySelector( ".health-history-entry__value" ).textContent );
        let _source = _first.querySelector( ".health-history-entry__source" );
        TEST.ASSERT.notNull( _source, "La source devrait être affichée" );
        if ( _source ) {
            TEST.ASSERT.equal( _source.textContent, "Source : Repos long", "Source « Repos long », obtenue : " + _source.textContent );
        }
    } );
    return TEST.withCleanup( _promise, function () { TEST.RESET.sheet(); } );
} );
