"use strict";
/**
 * [ALIGNEMENT] parcours indépendant (RESET) : la zone Alignement de l'onglet
 * Général (select des 9 alignements + option vide), ancrée dans la grille
 * à chaque breakpoint (desktop / tablette / téléphone).
 *  1. Page vide : zone rendue, select de 10 options (« — » + 9 alignements),
 *     valeur vide, câblage event__has_change__input, zone présente dans le
 *     grid-template-areas calculé.
 *  2. Choix par geste réel (change sur le select) : domaine + save, option
 *     « NB — neutre bon », re-rendu à l'activation de l'onglet.
 *  3. Save → load en mémoire : alignement restauré ; retour à « — » = null.
 */

function TEST_generalPane() {
    return document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.GeneralWindow.NAME + "']" );
}

TEST.RUNNER.register( "[ALIGNEMENT] page vide = zone rendue, select 10 options, valeur vide, ancrée dans la grille", function () {
    TEST.RESET.sheet();
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.GeneralWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        let _area      = TEST_generalPane().querySelector( ".area-alignment" );
        TEST.ASSERT.notNull( _area, "La zone .area-alignment devrait etre rendue dans le Général" );
        if ( !_area ) {
            return;
        }
        let _select = _area.querySelector( "select.alignment-select" );
        TEST.ASSERT.notNull( _select, "Le select devrait porter la classe value alignment-select" );
        TEST.ASSERT.equal( _area.querySelector( ".label" ).textContent, ALIGNEMENT.label_element, "Le libellé de la zone" );
        TEST.ASSERT.ok( _select.getAttribute( "onchange" ).indexOf( "event__has_change__input" ) !== -1, "Le select devrait déclencher event__has_change__input, obtenu : " + _select.getAttribute( "onchange" ) );
        TEST.ASSERT.ok( _select.getAttribute( "onchange" ).indexOf( "'property_name':'alignment'" ) !== -1, "Le select devrait cibler la clé alignment" );
        let _options = _select.querySelectorAll( "option" );
        TEST.ASSERT.equal( _options.length, 10, "10 options (« — » + 9 alignements), obtenu : " + _options.length );
        TEST.ASSERT.equal( _options[ 0 ].getAttribute( "value" ), "", "La première option devrait etre vide (—)" );
        TEST.ASSERT.equal( _options[ 0 ].textContent, "—", "Le libellé de l'option vide" );
        let _values = [];
        for ( let i = 0, _size_i = _options.length; i < _size_i; i++ ) {
            _values.push( _options[ i ].getAttribute( "value" ) );
        }
        TEST.ASSERT.equal( _values.join( "|" ), "|LB|LN|LM|NB|N|NM|CB|CN|CM", "Les 9 alignements dans l'ordre de ALIGNEMENT.LIST, obtenu : " + _values.join( "|" ) );
        TEST.ASSERT.equal( _select.value, "", "Valeur vide sur page vide, obtenu : " + _select.value );
        TEST.ASSERT.ok( !_character.getAlignment(), "Le domaine devrait etre vide, obtenu : " + _character.getAlignment() );
        // La zone est ancrée à tous les breakpoints : le nom "alignment" est
        // dans le grid-template-areas calculé quelle que soit la largeur
        let _grid  = TEST_generalPane().querySelector( ".character-sheet-grid" );
        let _areas = getComputedStyle( _grid ).gridTemplateAreas;
        TEST.ASSERT.ok( _areas.indexOf( "alignment" ) !== -1, "La zone alignment devrait etre dans le grid-template-areas calculé, obtenu : " + _areas );
        // et la zone a bien une position de grille (pas de placement auto)
        TEST.ASSERT.equal( getComputedStyle( _area ).gridArea, "alignment", "La zone devrait etre ancrée sur grid-area alignment, obtenu : " + getComputedStyle( _area ).gridArea );
    } );
} );

TEST.RUNNER.register( "[ALIGNEMENT] choix par geste réel = domaine + save, re-rendu à l'activation de l'onglet", function () {
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.GeneralWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _select = TEST_generalPane().querySelector( ".area-alignment select.alignment-select" );
        _select.value = "NB";
        _select.dispatchEvent( new Event( "change" ) );
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        TEST.ASSERT.equal( _character.getAlignment(), "NB", "Le domaine devrait porter NB, obtenu : " + _character.getAlignment() );
        let _saved = _character.getDataToSave();
        TEST.ASSERT.equal( _saved.alignment, "NB", "Le save devrait porter alignment NB, obtenu : " + _saved.alignment );
        // libellé de l'option choisie
        let _select = TEST_generalPane().querySelector( ".area-alignment select.alignment-select" );
        let _labels = [];
        let _options = _select.querySelectorAll( "option" );
        for ( let i = 0, _size_i = _options.length; i < _size_i; i++ ) {
            _labels.push( _options[ i ].textContent );
        }
        TEST.ASSERT.ok( _labels.indexOf( "NB — neutre bon" ) !== -1, "L'option NB devrait porter son libellé complet, obtenu : " + _labels.join( "|" ) );
        // re-rendu à l'activation : on quitte l'onglet et on revient
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.NotesWindow.NAME );
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.GeneralWindow.NAME );
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _select = TEST_generalPane().querySelector( ".area-alignment select.alignment-select" );
        TEST.ASSERT.equal( _select.value, "NB", "Après réactivation de l'onglet le select devrait afficher NB, obtenu : " + _select.value );
    } );
} );

TEST.RUNNER.register( "[ALIGNEMENT] save → load en mémoire restaure l'alignement ; « — » remet à null", function () {
    let _character = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge" );
    if ( !_character ) {
        return;
    }
    TEST.ASSERT.equal( _character.getAlignment(), "NB", "Pre-condition : NB posé au test précédent" );
    let _saved    = _character.getDataToSave();
    let _reloaded = new CHARACTER.Current();
    _reloaded.updateData( _saved );
    _reloaded.doActionAfter( "event__data_loaded__done", { "param__current_character__object": _reloaded } );
    TEST.ASSERT.equal( _reloaded.getAlignment(), "NB", "L'alignement devrait etre restauré après relecture, obtenu : " + _reloaded.getAlignment() );
    // retour à l'option vide par geste réel
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.GeneralWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _select = TEST_generalPane().querySelector( ".area-alignment select.alignment-select" );
        _select.value = "";
        _select.dispatchEvent( new Event( "change" ) );
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.equal( _character.getAlignment(), "", "Retour à l'option vide, obtenu : " + _character.getAlignment() );
        let _saved2 = _character.getDataToSave();
        TEST.ASSERT.equal( _saved2.alignment, null, "Le save devrait porter null une fois vidé, obtenu : " + _saved2.alignment );
    } );
} );
