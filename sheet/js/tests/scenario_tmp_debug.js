"use strict";
// TEMP DEBUG — reproduit le parcours utilisateur "+ niveau puis + dans le
// tableau caractéristiques" et inscrit l'état interne dans le rapport.
TEST.RUNNER.register( "[TMPDEBUG] parcours utilisateur", function () {
    TEST.RESET.sheet();
    TEST_openRacePopup();
    return TEST.clickTab( "body > .popup", "Elfe" ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__form__element_changed" );
        return TEST_AjouterClasse( "Magicien" );
    } ).then( function () {
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.LevelUpWindow.NAME );
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _c = CONTROLLER.Character.current_character;
        let _pane = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.LevelUpWindow.NAME + "']" );
        let _diag = function ( tag ) {
            let _for = _c.getCharacteristics().getContentByUUID( "FOR" );
            let _cell = _for.level5_bonus;
            let _dom  = _pane.querySelector( ".characteristic-line[data-name='FOR'] .characteristic-bonus-niv5" );
            TEST.ASSERT.equal( 1, 2, "DIAG " + tag
                + " | niveau=" + _c.getLevel()
                + " | rule=" + _c.getBoostRule()
                + " | remaining5=" + _c.getCharacteristics().getLevel5Bonus().bonus.getRemaining()
                + " | cellPhase=" + _cell.getCurrentPhase()
                + " | cellValue=" + _cell.getValue()
                + " | domPhase=" + ( _dom ? _dom.getAttribute( "data-current-phase" ) : "NO-DOM" )
                + " | plusVisible=" + ( _pane.querySelector( ".characteristic-line[data-name='FOR'] .characteristic-bonus-niv5 [data-name='event__more_button']" ) ? getComputedStyle( _pane.querySelector( ".characteristic-line[data-name='FOR'] .characteristic-bonus-niv5 [data-name='event__more_button']" ) ).pointerEvents : "NO-BTN" )
            );
        };
        _diag( "après classe (niveau 1)" );
        // "j'ai fait le + pour le niveau" : prise de niveau SANS toucher à la case
        let _take = _pane.querySelector( ".level-up-class-option[data-name='Magicien'] .level-up-class-option-take" );
        _take.click();
        return TEST.wait();
    } ).then( function () {
        let _c = CONTROLLER.Character.current_character;
        let _pane = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.LevelUpWindow.NAME + "']" );
        let _for = _c.getCharacteristics().getContentByUUID( "FOR" );
        TEST.ASSERT.equal( 1, 2, "DIAG après + niveau (2) | niveau=" + _c.getLevel() + " | rule=" + _c.getBoostRule()
            + " | remaining5=" + _c.getCharacteristics().getLevel5Bonus().bonus.getRemaining()
            + " | cellPhase=" + _for.level5_bonus.getCurrentPhase() );
        // clic sur le + de la cellule Niv5 de FOR
        let _plus = _pane.querySelector( ".characteristic-line[data-name='FOR'] .characteristic-bonus-niv5 [data-name='event__more_button']" );
        if ( _plus ) { _plus.click(); }
        return TEST.wait().then( function () {
            TEST.ASSERT.equal( 1, 2, "DIAG après clic + cellule | cellValue=" + _for.level5_bonus.getValue()
                + " | phase=" + _for.level5_bonus.getCurrentPhase()
                + " | remaining5=" + _c.getCharacteristics().getLevel5Bonus().bonus.getRemaining()
                + " | finalFOR=" + _for.final_value.value
                + " | cellText=" + ( _pane.querySelector( ".characteristic-line[data-name='FOR'] .characteristic-bonus-niv5" ) || { textContent: "NO-DOM" } ).textContent );
            // maintenant on coche la case règle alternative
            let _cb = _pane.querySelector( ".level-up-boost-rule-checkbox" );
            if ( _cb ) { _cb.click(); }
            return TEST.wait();
        } );
    } ).then( function () {
        let _c = CONTROLLER.Character.current_character;
        let _pane = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.LevelUpWindow.NAME + "']" );
        let _for = _c.getCharacteristics().getContentByUUID( "FOR" );
        TEST.ASSERT.equal( 1, 2, "DIAG après coche case | rule=" + _c.getBoostRule()
            + " | remaining5=" + _c.getCharacteristics().getLevel5Bonus().bonus.getRemaining()
            + " | cellPhase=" + _for.level5_bonus.getCurrentPhase()
            + " | cbChecked=" + ( _pane.querySelector( ".level-up-boost-rule-checkbox" ) || { checked: "NO-CB" } ).checked );
        // + niveau encore (3) puis clic + cellule
        let _take = _pane.querySelector( ".level-up-class-option[data-name='Magicien'] .level-up-class-option-take" );
        if ( _take ) { _take.click(); }
        return TEST.wait();
    } ).then( function () {
        let _c = CONTROLLER.Character.current_character;
        let _pane = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.LevelUpWindow.NAME + "']" );
        let _for = _c.getCharacteristics().getContentByUUID( "FOR" );
        let _plus = _pane.querySelector( ".characteristic-line[data-name='FOR'] .characteristic-bonus-niv5 [data-name='event__more_button']" );
        if ( _plus ) { _plus.click(); }
        return TEST.wait().then( function () {
            TEST.ASSERT.equal( 1, 2, "DIAG niveau 3 variante, après clic + | niveau=" + _c.getLevel()
                + " | remaining5=" + _c.getCharacteristics().getLevel5Bonus().bonus.getRemaining()
                + " | cellValue=" + _for.level5_bonus.getValue()
                + " | phase=" + _for.level5_bonus.getCurrentPhase()
                + " | finalFOR=" + _for.final_value.value
                + " | cellText=" + ( _pane.querySelector( ".characteristic-line[data-name='FOR'] .characteristic-bonus-niv5" ) || { textContent: "NO-DOM" } ).textContent );
        } );
    } );
} );
