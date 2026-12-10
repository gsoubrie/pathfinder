"use strict";
/**
 * [IDENTIFY] objets magiques « À identifier » (suite indépendante, RESET) :
 *  1. Affichage : un objet non identifié montre son nom de base (suffixe de
 *     rune masqué), la puce « À identifier », et cache le trait « Magique » +
 *     la fiche « ? » ; le marqueur est persisté dans le save.
 *  2. Puce inactive sans le sort ni le rôle owner ; active avec le sort
 *     « Identification » (détection par /identif/i sur le nom du sort connu).
 *  3. Clic avec le sort = demande envoyée au MJ (collection identify_requests,
 *     stub) — l'objet reste non identifié, feedback « envoyée ».
 *  4. Clic en owner (admin depuis la page du joueur) = révélation directe :
 *     marqueur retiré, save poussé, nom réel réaffiché.
 *  5. Loot « ! » : parse/build/round-trip du formulaire, le tirage et la prise
 *     propagent le marqueur (ligne « à identifier », objet non identifié au sac).
 */

function TEST_identifyCard( value ) {
    return document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-entry[data-value=" + JSON.stringify( value ) + "]" );
}

TEST.RUNNER.register( "[IDENTIFY] affichage : objet non identifié = nom de base, puce « À identifier », magie masquée, save persisté", function () {
    TEST.RESET.sheet();
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.StuffsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        // Nom composé d'une rune : affiché sous son modèle de base
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "weapon", "param__stuff__value": "Dague (Puissance d'arme +1)", "param__stuff__unidentified": true } );
        // Objet magique du dataset : le nom reste, mais le trait « Magique » et la fiche « ? » sont masqués
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "weapon", "param__stuff__value": "Dague empoisonnée", "param__stuff__unidentified": true } );
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        let _card      = TEST_identifyCard( "Dague (Puissance d'arme +1)" );
        TEST.ASSERT.notNull( _card, "La carte de la dague runique devrait etre rendue" );
        if ( _card ) {
            TEST.ASSERT.equal( _card.querySelector( ".stuffs-entry-value" ).textContent, "Dague", "Le nom affiché devrait etre le modèle de base, obtenu : " + _card.querySelector( ".stuffs-entry-value" ).textContent );
            let _chip = _card.querySelector( ".stuffs-entry-trait--unidentified" );
            TEST.ASSERT.notNull( _chip, "La puce « À identifier » devrait etre rendue" );
            TEST.ASSERT.equal( _chip.textContent, "À identifier", "Le libellé de la puce" );
            TEST.ASSERT.isNull( _card.querySelector( ".stuffs-entry-info" ), "La fiche « ? » devrait etre masquée tant que non identifié" );
        }
        let _card2 = TEST_identifyCard( "Dague empoisonnée" );
        TEST.ASSERT.notNull( _card2, "La carte de la dague empoisonnée devrait etre rendue" );
        if ( _card2 ) {
            let _traits = [];
            let _chips  = _card2.querySelectorAll( ".stuffs-entry-trait" );
            for ( let i = 0; i < _chips.length; i++ ) {
                _traits.push( _chips[ i ].textContent );
            }
            TEST.ASSERT.ok( _traits.indexOf( "Magique" ) === -1, "Le trait « Magique » devrait etre masqué, traits : " + _traits.join( "," ) );
            TEST.ASSERT.ok( _traits.indexOf( "Poison" ) !== -1, "Les autres traits restent visibles, traits : " + _traits.join( "," ) );
            TEST.ASSERT.notNull( _card2.querySelector( ".stuffs-entry-trait--unidentified" ), "La puce « À identifier » devrait etre sur la dague empoisonnée" );
        }
        // persistance : le save porte le marqueur
        let _saved = _character.getDataToSave();
        let _found = null;
        _saved.stuffs.forEach( function ( st ) {
            if ( st.value === "Dague (Puissance d'arme +1)" ) {
                _found = st;
            }
        } );
        TEST.ASSERT.notNull( _found, "L'entrée devrait etre dans le save" );
        TEST.ASSERT.equal( _found ? _found.unidentified : null, true, "Le save porte unidentified=true" );
        // save → load : le marqueur est relu
        let _reloaded = new CHARACTER.Current();
        _reloaded.updateData( _saved );
        _reloaded.doActionAfter( "event__data_loaded__done", { "param__current_character__object": _reloaded } );
        let _st = _reloaded.getStuffs().getContentByUUID( "weapon__Dague (Puissance d'arme +1)" );
        TEST.ASSERT.notNull( _st, "L'entrée devrait etre relue" );
        if ( _st ) {
            TEST.ASSERT.ok( _st.isUnidentified(), "unidentified relu à true" );
            TEST.ASSERT.equal( _st.getDisplayName(), "Dague", "getDisplayName = modèle de base, obtenu : " + _st.getDisplayName() );
        }
    } );
} );

TEST.RUNNER.register( "[IDENTIFY] puce inactive sans sort ni owner, active avec le sort « Identification »", function () {
    TEST.RESET.sheet();
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.StuffsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "weapon", "param__stuff__value": "Dague (Puissance d'arme +1)", "param__stuff__unidentified": true } );
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        TEST.ASSERT.equal( _character.hasIdentifySpell(), false, "Sans sort, hasIdentifySpell() = false" );
        TEST.ASSERT.equal( CONTROLLER.Character.remote_access, "local", "remote_access local après RESET, obtenu : " + CONTROLLER.Character.remote_access );
        let _chip = TEST_identifyCard( "Dague (Puissance d'arme +1)" ).querySelector( ".stuffs-entry-trait--unidentified" );
        TEST.ASSERT.ok( _chip.classList.contains( "disabled" ), "La puce devrait etre désactivée (classe disabled)" );
        TEST.ASSERT.isNull( _chip.getAttribute( "onclick" ), "Pas de onclick sur une puce désactivée" );
        // Le personnage apprend le sort « Identification »
        _character.getSpells().addSpell( "Identification", null );
        TEST.ASSERT.equal( _character.hasIdentifySpell(), true, "hasIdentifySpell() = true avec « Identification » connu" );
        // re-rendu de l'onglet (événement de navigation)
        _character.doActionAfter( "click_on__window_navigation__done", { "window_name": CHARACTER.StuffsWindow.NAME } );
        return TEST.wait();
    } ).then( function () {
        let _chip = TEST_identifyCard( "Dague (Puissance d'arme +1)" ).querySelector( ".stuffs-entry-trait--unidentified" );
        TEST.ASSERT.ok( !_chip.classList.contains( "disabled" ), "La puce devrait etre active avec le sort" );
        TEST.ASSERT.notNull( _chip.getAttribute( "onclick" ), "La puce active porte son onclick (event__stuff__identify)" );
        TEST.ASSERT.ok( ( _chip.getAttribute( "onclick" ) || "" ).indexOf( "event__stuff__identify" ) !== -1, "Le onclick route event__stuff__identify" );
    } );
} );

TEST.RUNNER.register( "[IDENTIFY] clic avec le sort = demande envoyée au MJ (identify_requests), objet toujours non identifié", function () {
    let _store   = {};
    let _restore = TEST_stubRemoteSave( _store, { "uid": "player-uid" } );
    let _promise = Promise.resolve().then( function () {
        TEST.RESET.sheet();
        let _uuid = CONTROLLER.Character.current_character.getUUID();
        // Le personnage appartient au MJ (owner différent de l'uid connecté)
        _store[ _uuid ] = { "save": { "uuid": _uuid }, "name": _uuid, "owner": "mj-uid" };
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.StuffsWindow.NAME );
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        _character.getSpells().addSpell( "Identification", null );
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "weapon", "param__stuff__value": "Dague (Puissance d'arme +1)", "param__stuff__unidentified": true } );
        return TEST.wait();
    } ).then( function () {
        let _chip = TEST_identifyCard( "Dague (Puissance d'arme +1)" ).querySelector( ".stuffs-entry-trait--unidentified" );
        TEST.ASSERT.notNull( _chip.getAttribute( "onclick" ), "La puce devrait etre cliquable (sort connu)" );
        _chip.click();
        return TEST.wait( 150 );
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        TEST.ASSERT.equal( REMOTE.Save.__identify_calls.length, 1, "Une demande d'identification envoyée, appels : " + REMOTE.Save.__identify_calls.length );
        if ( REMOTE.Save.__identify_calls.length ) {
            let _call = REMOTE.Save.__identify_calls[ 0 ];
            TEST.ASSERT.equal( _call.character, _character.getUUID(), "La demande porte le uuid du personnage" );
            TEST.ASSERT.equal( _call.stuff_uuid, "weapon__Dague (Puissance d'arme +1)", "La demande porte le uuid de l'objet, obtenu : " + _call.stuff_uuid );
            TEST.ASSERT.equal( _call.item, "Dague", "La demande porte le nom affiché (base), obtenu : " + _call.item );
            TEST.ASSERT.equal( _call.uid, "player-uid", "La demande porte l'uid du demandeur" );
        }
        let _st = _character.getStuffs().getContentByUUID( "weapon__Dague (Puissance d'arme +1)" );
        TEST.ASSERT.ok( _st && _st.isUnidentified(), "L'objet reste non identifié tant que le MJ ne révèle pas" );
        let _feedback = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-identify-feedback" );
        TEST.ASSERT.notNull( _feedback, "Le feedback d'envoi devrait etre affiché" );
        TEST.ASSERT.ok( _feedback && _feedback.textContent.indexOf( "envoyée" ) !== -1, "Le feedback dit « envoyée au MJ », obtenu : " + ( _feedback && _feedback.textContent ) );
    } );
    return TEST.withCleanup( _promise, function () { _restore(); TEST.RESET.sheet(); } );
} );

TEST.RUNNER.register( "[IDENTIFY] clic en owner (admin depuis la page du joueur) = révélation directe, save poussé, nom réel affiché", function () {
    let _store   = {};
    let _restore = TEST_stubRemoteSave( _store, { "uid": "mj-uid" } );
    let _promise = Promise.resolve().then( function () {
        TEST.RESET.sheet();
        let _uuid = CONTROLLER.Character.current_character.getUUID();
        _store[ _uuid ] = { "save": { "uuid": _uuid }, "name": _uuid, "owner": "mj-uid" };
        CONTROLLER.Character.remote_access = "owner";
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.StuffsWindow.NAME );
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "weapon", "param__stuff__value": "Dague (Puissance d'arme +1)", "param__stuff__unidentified": true } );
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        TEST.ASSERT.equal( _character.hasIdentifySpell(), false, "Pas de sort ici : c'est le rôle owner qui agit" );
        let _chip = TEST_identifyCard( "Dague (Puissance d'arme +1)" ).querySelector( ".stuffs-entry-trait--unidentified" );
        TEST.ASSERT.notNull( _chip.getAttribute( "onclick" ), "La puce devrait etre cliquable en owner" );
        _chip.click();
        return TEST.wait( 150 );
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        let _uuid      = _character.getUUID();
        let _st        = _character.getStuffs().getContentByUUID( "weapon__Dague (Puissance d'arme +1)" );
        TEST.ASSERT.notNull( _st, "L'entrée existe toujours" );
        TEST.ASSERT.ok( _st && !_st.isUnidentified(), "Le marqueur devrait etre retiré (révélé)" );
        TEST.ASSERT.equal( REMOTE.Save.__identify_calls.length, 0, "Pas de demande envoyée en owner (révélation directe), appels : " + REMOTE.Save.__identify_calls.length );
        // le save a été poussé avec le marqueur retiré
        let _pushed = _store[ _uuid ] && _store[ _uuid ].save;
        let _pfound = null;
        ( _pushed && _pushed.stuffs || [] ).forEach( function ( st ) {
            if ( st.value === "Dague (Puissance d'arme +1)" ) {
                _pfound = st;
            }
        } );
        TEST.ASSERT.notNull( _pfound, "Le save poussé porte l'entrée" );
        TEST.ASSERT.equal( _pfound ? _pfound.unidentified : null, false, "Le save poussé porte unidentified=false" );
        // l'affichage suit : nom réel, plus de puce
        let _card = TEST_identifyCard( "Dague (Puissance d'arme +1)" );
        TEST.ASSERT.equal( _card.querySelector( ".stuffs-entry-value" ).textContent, "Dague (Puissance d'arme +1)", "Le nom réel est réaffiché, obtenu : " + _card.querySelector( ".stuffs-entry-value" ).textContent );
        TEST.ASSERT.isNull( _card.querySelector( ".stuffs-entry-trait--unidentified" ), "Plus de puce « À identifier » après révélation" );
        TEST.ASSERT.notNull( _card.querySelector( ".stuffs-entry-info" ), "La fiche « ? » réapparaît" );
        let _feedback = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-identify-feedback" );
        TEST.ASSERT.ok( _feedback && _feedback.textContent.indexOf( "identifié" ) !== -1, "Le feedback dit « identifié », obtenu : " + ( _feedback && _feedback.textContent ) );
    } );
    return TEST.withCleanup( _promise, function () { _restore(); CONTROLLER.Character.remote_access = "local"; TEST.RESET.sheet(); } );
} );

TEST.RUNNER.register( "[IDENTIFY] loot « ! » : parse/build/round-trip, tirage et prise propagent le marqueur « À identifier »", function () {
    TEST.RESET.sheet();
    let _promise = Promise.resolve().then( function () {
        // syntaxe : préfixe « ! » combiné à la quantité
        let _p = LOOT.parseLootLine( "! 2 Dague (Puissance d'arme +1)" );
        TEST.ASSERT.equal( _p.unidentified, true, "parseLootLine : « ! » = non identifié" );
        TEST.ASSERT.equal( _p.qty, 2, "parseLootLine : la quantité est lue après le « ! »" );
        TEST.ASSERT.equal( _p.name, "Dague (Puissance d'arme +1)", "parseLootLine : le nom" );
        // génération (formulaire guidé) + round-trip édition
        let _line = { "mode": "qty", "item": "Dague", "bonus": "Puissance d'arme +1 (rune)", "unidentified": true, "qty": 2, "pct": 50, "diceN": 1, "diceF": 6, "fallback": "__none", "fallback_bonus": "", "free": "" };
        let _text = LOOT.buildLineText( _line );
        TEST.ASSERT.equal( _text, "! 2 Dague (Puissance d'arme +1)", "buildLineText : préfixe « ! », obtenu : " + _text );
        let _back = LOOT.parseLineForForm( _text, [ "Puissance d'arme +1 (rune)" ] );
        TEST.ASSERT.ok( _back.line && _back.line.unidentified === true, "round-trip : le formulaire relit le marqueur" );
        TEST.ASSERT.equal( _back.line.item, "Dague", "round-trip : l'item de base" );
        TEST.ASSERT.equal( _back.line.bonus, "Puissance d'arme +1 (rune)", "round-trip : la rune" );
        TEST.ASSERT.ok( LOOT.lineBadge( _text ).indexOf( "à identifier" ) !== -1, "lineBadge cite « à identifier »" );
        // le tirage propage le marqueur
        let _res = LOOT.rollTemplate( { "name": "t", "lines": [ { "text": _text } ], "coins": {} } );
        TEST.ASSERT.equal( _res.lines[ 0 ].unidentified, true, "rollTemplate propage unidentified" );
        let _entry = LOOT.buildLootEntry( _res );
        TEST.ASSERT.equal( _entry.lines[ 0 ].unidentified, true, "buildLootEntry propage unidentified" );
        // parcours joueur : la ligne s'affiche « à identifier » (nom de base), la prise marque l'objet
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.NotificationsWindow.NAME );
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        TEST_injectLoot( [ {
            "uuid"        : "loot__unid1",
            "name"        : "Voleur",
            "lines"       : [ { "item": "Dague (Puissance d'arme +1)", "qty": 2, "qty_total": 2, "unidentified": true } ],
            "coins"       : { "pp": 0, "po": 0, "pa": 0, "pc": 0 },
            "coins_total" : { "pp": 0, "po": 0, "pa": 0, "pc": 0 },
            "note"        : "",
            "rolls"       : [],
            "found"       : false
        } ] );
        return TEST.wait();
    } ).then( function () {
        let _card = TEST_lootPane().querySelector( ".notes-loot-card[data-uuid='loot__unid1']" );
        let _line_text = _card.querySelector( ".notes-loot-line-text" ).textContent;
        TEST.ASSERT.equal( _line_text, "2× Dague — à identifier", "La ligne loot affiche le nom de base + « à identifier », obtenu : " + _line_text );
        TEST_lootLine( _card, 0 ).querySelector( ".notes-loot-take-btn.all" ).click();
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        let _st        = _character.getStuffs().getContentByUUID( "weapon__Dague (Puissance d'arme +1)" );
        TEST.ASSERT.notNull( _st, "L'objet devrait etre au sac" );
        if ( _st ) {
            TEST.ASSERT.ok( _st.isUnidentified(), "La prise propage le marqueur « À identifier » à l'objet" );
            TEST.ASSERT.equal( _st.getDisplayName(), "Dague", "Affiché sous son nom de base, obtenu : " + _st.getDisplayName() );
        }
        let _saved = _character.getDataToSave();
        let _found = null;
        _saved.stuffs.forEach( function ( st ) {
            if ( st.value === "Dague (Puissance d'arme +1)" ) {
                _found = st;
            }
        } );
        TEST.ASSERT.equal( _found ? _found.unidentified : null, true, "Le save de l'objet porte unidentified=true" );
    } );
    return _promise;
} );
