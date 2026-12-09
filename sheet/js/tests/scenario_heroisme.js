"use strict";
/**
 * [HEROISME] parcours indépendant (RESET) : points d'héroïsme (PF2 : 1 à la
 * création, max 3, save clé "point_heroism"). Champ lecture seule dans le
 * Général (clic → onglet Aventure), édition −/+ dans la bande PV de l'Aventure.
 *  1. Page vide : champ Général « 1 / 3 » dans la zone combat (area-combat),
 *     lecture seule (span), clic câblé vers l'onglet Aventure ; bande Aventure
 *     « 1 / 3 », boutons −/+ actifs, domaine = 1, save = 1.
 *  2. Gestes réels +/− : domaine clampé 0..3, save, champ Général et bande
 *     suivent en place ; + grisé à 3, − grisé à 0.
 *  3. Save → load en mémoire : valeur restaurée ; setData clampe (99 → 3, −5 → 0).
 */

function TEST_heroismGeneralInput() {
    return document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.GeneralWindow.NAME + "'] .area-combat .combat-line[data-name='heroism'] .heroism-link" );
}

function TEST_heroismBand() {
    return document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.CombatWindow.NAME + "'] .combat-heroism" );
}

TEST.RUNNER.register( "[HEROISME] page vide = champ Général 1/3 ancré, readOnly, clic vers Aventure ; bande Aventure 1/3", function () {
    TEST.RESET.sheet();
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.GeneralWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        TEST.ASSERT.equal( _character.getPointHeroism(), 1, "Domaine : 1 point à la création, obtenu : " + _character.getPointHeroism() );
        TEST.ASSERT.equal( _character.getDataToSave().point_heroism, 1, "Le save devrait porter point_heroism = 1" );
        let _area  = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.GeneralWindow.NAME + "'] .area-combat" );
        TEST.ASSERT.notNull( _area, "La zone .area-combat devrait etre rendue dans le Général" );
        if ( !_area ) {
            return;
        }
        let _input = TEST_heroismGeneralInput();
        TEST.ASSERT.notNull( _input, "La ligne heroism devrait exister dans la zone combat" );
        TEST.ASSERT.ok( _area.contains( _input ), "La ligne heroism devrait etre rendue DANS la zone combat" );
        TEST.ASSERT.equal( _input.textContent, "1 / 3", "Le champ Général devrait afficher 1 / 3, obtenu : " + _input.textContent );
        TEST.ASSERT.equal( _input.tagName, "SPAN", "Le champ Général devrait etre un texte en lecture seule (span), obtenu : " + _input.tagName );
        TEST.ASSERT.ok( _input.getAttribute( "onclick" ).indexOf( "goToSheet" ) !== -1 && _input.getAttribute( "onclick" ).indexOf( CHARACTER.CombatWindow.NAME ) !== -1, "Le clic devrait basculer sur l'onglet Aventure, obtenu : " + _input.getAttribute( "onclick" ) );
        TEST.ASSERT.equal( _area.querySelector( ".combat-line[data-name='heroism'] .combat-key" ).textContent, HEROISM.label_element + " : ", "Le libellé de la ligne" );
        TEST.ASSERT.equal( getComputedStyle( _area ).gridArea, "combat", "La zone devrait etre ancrée sur grid-area combat, obtenu : " + getComputedStyle( _area ).gridArea );
        // Bande de l'onglet Aventure
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.CombatWindow.NAME );
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _band = TEST_heroismBand();
        TEST.ASSERT.notNull( _band, "Le bloc .combat-heroism devrait etre rendu dans la bande PV de l'Aventure" );
        if ( !_band ) {
            return;
        }
        TEST.ASSERT.equal( _band.querySelector( ".combat-heroism-value" ).textContent, "1 / 3", "La bande devrait afficher 1 / 3, obtenu : " + _band.querySelector( ".combat-heroism-value" ).textContent );
        TEST.ASSERT.equal( _band.querySelector( ".combat-health-label" ).textContent, HEROISM.label_element, "Le libellé de la bande" );
        let _less = _band.querySelector( ".combat-heroism-button--less" );
        let _more = _band.querySelector( ".combat-heroism-button--more" );
        TEST.ASSERT.notNull( _less, "Le bouton − devrait exister" );
        TEST.ASSERT.notNull( _more, "Le bouton + devrait exister" );
        TEST.ASSERT.ok( _less.getAttribute( "onclick" ).indexOf( "event__heroism__less" ) !== -1, "Le bouton − devrait déclencher event__heroism__less" );
        TEST.ASSERT.ok( _more.getAttribute( "onclick" ).indexOf( "event__heroism__more" ) !== -1, "Le bouton + devrait déclencher event__heroism__more" );
        TEST.ASSERT.notOk( _less.disabled, "− devrait etre actif à 1" );
        TEST.ASSERT.notOk( _more.disabled, "+ devrait etre actif à 1" );
    } );
} );

TEST.RUNNER.register( "[HEROISME] gestes +/− réels = domaine clampé + save + Général et bande suivent en place ; bornes grisées", function () {
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.CombatWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        let _more      = TEST_heroismBand().querySelector( ".combat-heroism-button--more" );
        _more.click();
        return TEST.wait().then( function () {
            TEST.ASSERT.equal( _character.getPointHeroism(), 2, "Après + : domaine = 2, obtenu : " + _character.getPointHeroism() );
            TEST.ASSERT.equal( _character.getDataToSave().point_heroism, 2, "Après + : save = 2" );
            TEST.ASSERT.equal( TEST_heroismBand().querySelector( ".combat-heroism-value" ).textContent, "2 / 3", "La bande devrait afficher 2 / 3" );
            // le champ du Général suit SANS activer l'onglet (event__heroism__changed)
            TEST.ASSERT.equal( TEST_heroismGeneralInput().textContent, "2 / 3", "Le champ Général devrait suivre à 2 / 3, obtenu : " + TEST_heroismGeneralInput().textContent );
            _more = TEST_heroismBand().querySelector( ".combat-heroism-button--more" );
            _more.click();
            return TEST.wait();
        } );
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        TEST.ASSERT.equal( _character.getPointHeroism(), 3, "Après 2e + : domaine = 3 (max), obtenu : " + _character.getPointHeroism() );
        let _more = TEST_heroismBand().querySelector( ".combat-heroism-button--more" );
        TEST.ASSERT.ok( _more.disabled, "+ devrait etre grisé au max (3)" );
        let _less = TEST_heroismBand().querySelector( ".combat-heroism-button--less" );
        TEST.ASSERT.notOk( _less.disabled, "− devrait rester actif à 3" );
        // on redescend à 0 : 3 clics sur −
        _less.click();
        return TEST.wait().then( function () {
            TEST_heroismBand().querySelector( ".combat-heroism-button--less" ).click();
            return TEST.wait();
        } ).then( function () {
            TEST_heroismBand().querySelector( ".combat-heroism-button--less" ).click();
            return TEST.wait();
        } );
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        TEST.ASSERT.equal( _character.getPointHeroism(), 0, "Après 3 × − : domaine = 0, obtenu : " + _character.getPointHeroism() );
        TEST.ASSERT.equal( _character.getDataToSave().point_heroism, 0, "Après 3 × − : save = 0" );
        TEST.ASSERT.equal( TEST_heroismBand().querySelector( ".combat-heroism-value" ).textContent, "0 / 3", "La bande devrait afficher 0 / 3" );
        TEST.ASSERT.equal( TEST_heroismGeneralInput().textContent, "0 / 3", "Le champ Général devrait suivre à 0 / 3" );
        TEST.ASSERT.ok( TEST_heroismBand().querySelector( ".combat-heroism-button--less" ).disabled, "− devrait etre grisé à 0" );
        // clamp au-delà du max via setData direct (borne haute)
        _character.setData( "point_heroism", 99 );
        TEST.ASSERT.equal( _character.getPointHeroism(), 3, "setData 99 devrait clamer à 3, obtenu : " + _character.getPointHeroism() );
        _character.setData( "point_heroism", -5 );
        TEST.ASSERT.equal( _character.getPointHeroism(), 0, "setData -5 devrait clamer à 0, obtenu : " + _character.getPointHeroism() );
    } );
} );

TEST.RUNNER.register( "[HEROISME] save → load en mémoire restaure la valeur", function () {
    let _character = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge" );
    if ( !_character ) {
        return;
    }
    _character.setData( "point_heroism", 2 );
    let _saved    = _character.getDataToSave();
    let _reloaded = new CHARACTER.Current();
    _reloaded.updateData( _saved );
    _reloaded.doActionAfter( "event__data_loaded__done", { "param__current_character__object": _reloaded } );
    TEST.ASSERT.equal( _reloaded.getPointHeroism(), 2, "La valeur 2 devrait etre restaurée après relecture, obtenu : " + _reloaded.getPointHeroism() );
    TEST.ASSERT.equal( _reloaded.getDataToSave().point_heroism, 2, "Le re-save devrait porter 2" );
} );
