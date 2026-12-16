"use strict";
/**
 * [IDENTIFY] objets magiques « À identifier » (suite indépendante, RESET) :
 *  1. Affichage : un objet non identifié montre son nom de base (suffixe de
 *     rune masqué), la puce « À identifier », et cache le trait « Magique » +
 *     la fiche « ? » ; le marqueur est persisté dans le save.
 *  2. Puce « À identifier » : active si le personnage est au moins qualifié
 *     (rang Q+) dans Arcanes, Religion, Occultisme ou Nature (canIdentifyAny) ;
 *     sans maîtrise elle est « disabled » mais porte quand même son onclick :
 *     le clic affiche un feedback immédiat « qualifié » (pas de popup).
 *  3. Clic = popup « Identifier une magie » en 2 étapes : une ligne par
 *     compétence (libellée « Arcanes (tradition arcanique) » etc.), désactivée
 *     si la compétence n'est pas qualifiée ; le choix passe à l'étape « jet »
 *     (saisie du TOTAL du jet de compétence, bonus calculé via
 *     getIdentifyRollBonus) et « Envoyer la demande » envoie la demande au MJ
 *     (collection identify_requests, stub) avec tradition + compétence + rang
 *     + roll_total/roll_bonus (roll_d20 = null : le d20 n'est pas transmis) —
 *     l'objet reste non identifié, feedback « envoyée ».
 *  3b. Révélation partielle (revealed_parts, posée par le MJ côté admin) :
 *     affichage « Dague (Puissance d'arme +1, …) », puce « À identifier »
 *     conservée, persistance save/load.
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

TEST.RUNNER.register( "[IDENTIFY] révélation partielle (revealed_parts) : « Dague (Puissance d'arme +1, …) », puce conservée, save/load", function () {
    TEST.RESET.sheet();
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.StuffsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "weapon", "param__stuff__value": "Dague (Puissance d'arme +1, Enflammée)", "param__stuff__unidentified": true } );
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        let _st = _character.getStuffs().getContentByUUID( "weapon__Dague (Puissance d'arme +1, Enflammée)" );
        TEST.ASSERT.notNull( _st, "L'entrée devrait exister" );
        if ( _st ) {
            TEST.ASSERT.equal( _st.getDisplayName(), "Dague", "Sans révélation : nom de base, obtenu : " + _st.getDisplayName() );
            // Le MJ révèle une seule rune
            _st.setData( "revealed_parts", [ "Puissance d'arme +1" ] );
            TEST.ASSERT.equal( _st.getDisplayName(), "Dague (Puissance d'arme +1, …)", "Rune révélée + « … » pour le reste, obtenu : " + _st.getDisplayName() );
            TEST.ASSERT.ok( _st.isUnidentified(), "Toujours « À identifier » tant que tout n'est pas révélé" );
        }
        // le re-rendu de l'onglet suit
        _character.doActionAfter( "click_on__window_navigation__done", { "window_name": CHARACTER.StuffsWindow.NAME } );
        return TEST.wait();
    } ).then( function () {
        let _card = TEST_identifyCard( "Dague (Puissance d'arme +1, Enflammée)" );
        TEST.ASSERT.notNull( _card, "La carte existe" );
        if ( _card ) {
            TEST.ASSERT.equal( _card.querySelector( ".stuffs-entry-value" ).textContent, "Dague (Puissance d'arme +1, …)", "La carte affiche le nom partiel, obtenu : " + _card.querySelector( ".stuffs-entry-value" ).textContent );
            TEST.ASSERT.notNull( _card.querySelector( ".stuffs-entry-trait--unidentified" ), "La puce « À identifier » reste tant que unidentified=true" );
        }
        // le save porte revealed_parts
        let _character = CONTROLLER.Character.current_character;
        let _saved     = _character.getDataToSave();
        let _found     = null;
        _saved.stuffs.forEach( function ( st ) {
            if ( st.value === "Dague (Puissance d'arme +1, Enflammée)" ) {
                _found = st;
            }
        } );
        TEST.ASSERT.notNull( _found, "L'entrée est dans le save" );
        TEST.ASSERT.equal( JSON.stringify( _found ? _found.revealed_parts : null ), JSON.stringify( [ "Puissance d'arme +1" ] ), "Le save porte revealed_parts" );
        // save → load : revealed_parts est relu
        let _reloaded = new CHARACTER.Current();
        _reloaded.updateData( _saved );
        _reloaded.doActionAfter( "event__data_loaded__done", { "param__current_character__object": _reloaded } );
        let _st2 = _reloaded.getStuffs().getContentByUUID( "weapon__Dague (Puissance d'arme +1, Enflammée)" );
        TEST.ASSERT.notNull( _st2, "L'entrée est relue" );
        if ( _st2 ) {
            TEST.ASSERT.ok( _st2.isUnidentified(), "unidentified relu à true" );
            TEST.ASSERT.equal( _st2.getDisplayName(), "Dague (Puissance d'arme +1, …)", "revealed_parts relu au load, obtenu : " + _st2.getDisplayName() );
            // toutes les runes révélées = nom complet
            _st2.setData( "revealed_parts", [ "Puissance d'arme +1", "Enflammée" ] );
            TEST.ASSERT.equal( _st2.getDisplayName(), "Dague (Puissance d'arme +1, Enflammée)", "Toutes les runes révélées = nom complet, obtenu : " + _st2.getDisplayName() );
        }
    } );
} );

TEST.RUNNER.register( "[IDENTIFY] puce inactive sans maîtrise, active avec Arcanes qualifié (Q)", function () {
    TEST.RESET.sheet();
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.StuffsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "weapon", "param__stuff__value": "Dague (Puissance d'arme +1)", "param__stuff__unidentified": true } );
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        TEST.ASSERT.equal( _character.canIdentifyAny(), false, "Sans maîtrise, canIdentifyAny() = false" );
        TEST.ASSERT.equal( _character.getIdentifyInfo( "arcane" ).rank, null, "Arcanes : rang null (non qualifié)" );
        TEST.ASSERT.equal( CONTROLLER.Character.remote_access, "local", "remote_access local après RESET, obtenu : " + CONTROLLER.Character.remote_access );
        let _chip = TEST_identifyCard( "Dague (Puissance d'arme +1)" ).querySelector( ".stuffs-entry-trait--unidentified" );
        TEST.ASSERT.ok( _chip.classList.contains( "disabled" ), "La puce devrait etre désactivée (classe disabled)" );
        TEST.ASSERT.notNull( _chip.getAttribute( "onclick" ), "La puce désactivée garde son onclick (feedback au clic)" );
        // clic sans maîtrise = feedback immédiat « qualifié », pas de popup (dispatch synchrone)
        _chip.click();
        TEST.ASSERT.isNull( document.querySelector( "body > .popup .stuffs-identify-popup" ), "Pas de popup ouverte sans maîtrise" );
        let _fb0 = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-identify-feedback" );
        TEST.ASSERT.notNull( _fb0, "Un feedback immédiat est affiché au clic sans maîtrise" );
        TEST.ASSERT.ok( _fb0 && _fb0.textContent.indexOf( "qualifié" ) !== -1, "Le feedback dit « qualifié », obtenu : " + ( _fb0 && _fb0.textContent ) );
        // Le personnage devient qualifié en Arcanes (ajustement de maîtrise)
        CONTROLLER.Character.doActionAfter( "event__adjustment__add", { "param__adjustment__kind": "mastery", "param__adjustment__value": "Arcanes — Qualifié (Q)", "param__adjustment__explanation": "test identification" } );
        TEST.ASSERT.equal( _character.canIdentifyAny(), true, "canIdentifyAny() = true avec Arcanes qualifié" );
        TEST.ASSERT.equal( _character.getIdentifyInfo( "arcane" ).skill_label, "Arcanes", "La tradition arcanique requiert Arcanes" );
        TEST.ASSERT.equal( _character.getIdentifyInfo( "arcane" ).rank, "Q", "Le rang lu pour la tradition arcanique est Q" );
        TEST.ASSERT.equal( _character.getIdentifyInfo( "divine" ).rank, null, "Religion reste non qualifié" );
        // re-rendu de l'onglet (événement de navigation)
        _character.doActionAfter( "click_on__window_navigation__done", { "window_name": CHARACTER.StuffsWindow.NAME } );
        return TEST.wait();
    } ).then( function () {
        let _chip = TEST_identifyCard( "Dague (Puissance d'arme +1)" ).querySelector( ".stuffs-entry-trait--unidentified" );
        TEST.ASSERT.ok( !_chip.classList.contains( "disabled" ), "La puce devrait etre active avec Arcanes qualifié" );
        TEST.ASSERT.notNull( _chip.getAttribute( "onclick" ), "La puce active porte son onclick (event__stuff__identify)" );
        TEST.ASSERT.ok( ( _chip.getAttribute( "onclick" ) || "" ).indexOf( "event__stuff__identify" ) !== -1, "Le onclick route event__stuff__identify" );
    } );
} );

TEST.RUNNER.register( "[IDENTIFY] popup en 2 étapes : compétence (tradition entre parenthèses) puis jet (total saisi, bonus calculé) = demande envoyée au MJ avec roll_total/bonus, roll_d20 = null", function () {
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
        CONTROLLER.Character.doActionAfter( "event__adjustment__add", { "param__adjustment__kind": "mastery", "param__adjustment__value": "Arcanes — Qualifié (Q)", "param__adjustment__explanation": "test identification" } );
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "weapon", "param__stuff__value": "Dague (Puissance d'arme +1)", "param__stuff__unidentified": true } );
        return TEST.wait();
    } ).then( function () {
        let _chip = TEST_identifyCard( "Dague (Puissance d'arme +1)" ).querySelector( ".stuffs-entry-trait--unidentified" );
        TEST.ASSERT.notNull( _chip.getAttribute( "onclick" ), "La puce devrait etre cliquable (Arcanes qualifié)" );
        _chip.click();
        return TEST.wait( 150 );
    } ).then( function () {
        // la popup « Identifier une magie » s'ouvre : 4 traditions, arcanique
        // active (Arcanes Q), divine désactivée (Religion non qualifié)
        let _popup = document.querySelector( "body > .popup .stuffs-identify-popup" );
        TEST.ASSERT.notNull( _popup, "La popup de choix de tradition devrait etre ouverte" );
        let _rows = _popup ? _popup.querySelectorAll( ".stuffs-identify-tradition" ) : [];
        TEST.ASSERT.equal( _rows.length, 4, "4 traditions proposées, obtenu : " + _rows.length );
        let _arcane_row  = _popup ? _popup.querySelector( ".stuffs-identify-tradition[data-tradition='arcane']" ) : null;
        let _divine_row  = _popup ? _popup.querySelector( ".stuffs-identify-tradition[data-tradition='divine']" ) : null;
        let _arcane_pick = _arcane_row ? _arcane_row.querySelector( ".stuffs-identify-pick" ) : null;
        let _divine_pick = _divine_row ? _divine_row.querySelector( ".stuffs-identify-pick" ) : null;
        TEST.ASSERT.notNull( _arcane_pick, "Le bouton de la tradition arcanique existe" );
        TEST.ASSERT.equal( _arcane_pick ? _arcane_pick.textContent : null, "Choisir", "Le bouton s'appelle « Choisir »" );
        TEST.ASSERT.ok( _arcane_pick && !_arcane_pick.classList.contains( "disabled" ), "Tradition arcanique active (Arcanes Q)" );
        TEST.ASSERT.ok( _arcane_row && ( _arcane_row.getAttribute( "onclick" ) || "" ).indexOf( "event__stuff__identify_pick" ) !== -1, "La LIGNE entière porte le handler de choix (le bouton seul ne suffit pas)" );
        TEST.ASSERT.ok( _divine_pick && _divine_pick.classList.contains( "disabled" ), "Tradition divine désactivée (Religion non qualifié)" );
        TEST.ASSERT.isNull( _divine_row ? _divine_row.getAttribute( "onclick" ) : "x", "Ligne non qualifiée : pas de handler de choix" );
        let _arcane_rank = _arcane_row ? _arcane_row.querySelector( ".stuffs-identify-tradition-rank" ) : null;
        TEST.ASSERT.ok( _arcane_rank && _arcane_rank.textContent.indexOf( "Q" ) !== -1, "Le rang Q est affiché sur la ligne arcanique, obtenu : " + ( _arcane_rank && _arcane_rank.textContent ) );
        let _arcane_label = _arcane_row ? _arcane_row.querySelector( ".stuffs-identify-tradition-label" ) : null;
        TEST.ASSERT.ok( _arcane_label && _arcane_label.textContent.indexOf( "Arcanes" ) !== -1 && _arcane_label.textContent.indexOf( "arcanique" ) !== -1, "La ligne est libellée par la compétence (tradition entre parenthèses), obtenu : " + ( _arcane_label && _arcane_label.textContent ) );
        _arcane_row.click(); // clic sur la ligne entière (le bouton n'a plus de handler propre)
        return TEST.wait( 150 );
    } ).then( function () {
        // Étape 2 : la popup reste ouverte en mode « jet » (rien n'est envoyé à ce stade)
        let _character = CONTROLLER.Character.current_character;
        let _popup2    = document.querySelector( "body > .popup .stuffs-identify-popup" );
        TEST.ASSERT.notNull( _popup2, "La popup reste ouverte après le choix de tradition (étape jet)" );
        TEST.ASSERT.equal( REMOTE.Save.__identify_calls.length, 0, "Aucune demande envoyée à l'étape tradition" );
        let _roll  = _popup2 ? _popup2.querySelector( ".stuffs-identify-roll" ) : null;
        let _total = _popup2 ? _popup2.querySelector( ".stuffs-identify-total" ) : null;
        TEST.ASSERT.notNull( _roll, "L'input du total du jet est rendu à l'étape jet" );
        let _bonus = _character.getIdentifyRollBonus( "arcane" );
        TEST.ASSERT.ok( typeof _bonus === "number", "getIdentifyRollBonus('arcane') renvoie un nombre, obtenu : " + _bonus );
        let _rank_span = _popup2 ? _popup2.querySelector( ".stuffs-identify-tradition-rank" ) : null;
        TEST.ASSERT.ok( _rank_span && _rank_span.textContent.indexOf( "bonus +" + _bonus ) !== -1, "Le bonus calculé est affiché, obtenu : " + ( _rank_span && _rank_span.textContent ) );
        TEST.ASSERT.equal( _total.textContent, "jet envoyé : —", "Le jet envoyé affiché démarre à « — », obtenu : " + _total.textContent );
        // saisie du total = 17 : le « jet envoyé » live suit
        _roll.value = "17";
        _roll.dispatchEvent( new Event( "input", { "bubbles": true } ) );
        TEST.ASSERT.equal( _total.textContent, "jet envoyé : 17", "Le jet envoyé affiché suit la saisie, obtenu : " + _total.textContent );
        // « Envoyer la demande » : la demande part avec total + bonus, sans d20
        _popup2.querySelector( ".stuffs-identify-send" ).click();
        return TEST.wait( 200 );
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        TEST.ASSERT.equal( REMOTE.Save.__identify_calls.length, 1, "Une demande d'identification envoyée, appels : " + REMOTE.Save.__identify_calls.length );
        if ( REMOTE.Save.__identify_calls.length ) {
            let _call = REMOTE.Save.__identify_calls[ 0 ];
            TEST.ASSERT.equal( _call.character, _character.getUUID(), "La demande porte le uuid du personnage" );
            TEST.ASSERT.equal( _call.stuff_uuid, "weapon__Dague (Puissance d'arme +1)", "La demande porte le uuid de l'objet, obtenu : " + _call.stuff_uuid );
            TEST.ASSERT.equal( _call.item, "Dague", "La demande porte le nom affiché (base), obtenu : " + _call.item );
            TEST.ASSERT.equal( _call.uid, "player-uid", "La demande porte l'uid du demandeur" );
            TEST.ASSERT.equal( _call.tradition, "arcane", "La demande porte la tradition choisie, obtenu : " + _call.tradition );
            TEST.ASSERT.equal( _call.skill_label, "Arcanes", "La demande porte la compétence requise, obtenu : " + _call.skill_label );
            TEST.ASSERT.equal( _call.rank, "Q", "La demande porte le rang du personnage, obtenu : " + _call.rank );
            TEST.ASSERT.isNull( _call.roll_d20, "Le d20 n'est pas transmis (roll_d20 = null), obtenu : " + _call.roll_d20 );
            TEST.ASSERT.equal( _call.roll_bonus, _character.getIdentifyRollBonus( "arcane" ), "La demande porte le bonus calculé, obtenu : " + _call.roll_bonus );
            TEST.ASSERT.equal( _call.roll_total, 17, "La demande porte le total du jet saisi, obtenu : " + _call.roll_total );
        }
        TEST.ASSERT.isNull( document.querySelector( "body > .popup .stuffs-identify-popup" ), "La popup devrait etre refermée après le choix" );
        let _st = _character.getStuffs().getContentByUUID( "weapon__Dague (Puissance d'arme +1)" );
        TEST.ASSERT.ok( _st && _st.isUnidentified(), "L'objet reste non identifié tant que le MJ ne révèle pas" );
        let _feedback = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-identify-feedback" );
        TEST.ASSERT.notNull( _feedback, "Le feedback d'envoi devrait etre affiché" );
        TEST.ASSERT.ok( _feedback && _feedback.textContent.indexOf( "envoyée" ) !== -1, "Le feedback dit « envoyée au MJ », obtenu : " + ( _feedback && _feedback.textContent ) );
    } );
    return TEST.withCleanup( _promise, function () { _restore(); TEST.RESET.sheet(); } );
} );

TEST.RUNNER.register( "[IDENTIFY] clic en owner SANS compétence d'identification = révélation directe (raccourci MJ), save poussé, nom réel affiché", function () {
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
        TEST.ASSERT.equal( _character.canIdentifyAny(), false, "Pas de maîtrise ici : c'est le rôle owner qui agit" );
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
TEST.RUNNER.register( "[IDENTIFY] owner AVEC compétence qualifiée : la puce ouvre quand même la popup (compétence + total du jet), la demande part à l'admin — pas de révélation directe", function () {
    let _store   = {};
    let _restore = TEST_stubRemoteSave( _store, { "uid": "player-uid" } );
    let _promise = Promise.resolve().then( function () {
        TEST.RESET.sheet();
        let _uuid = CONTROLLER.Character.current_character.getUUID();
        _store[ _uuid ] = { "save": { "uuid": _uuid }, "name": _uuid, "owner": "player-uid" };
        CONTROLLER.Character.remote_access = "owner";
        CONTROLLER.Character.doActionAfter( "event__adjustment__add", { "param__adjustment__kind": "mastery", "param__adjustment__value": "Arcanes — Qualifié (Q)", "param__adjustment__explanation": "test owner" } );
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "weapon", "param__stuff__value": "Dague (Puissance d'arme +1)", "param__stuff__unidentified": true } );
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.StuffsWindow.NAME );
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        TEST.ASSERT.equal( _character.canIdentifyAny(), true, "Arcanes Q : canIdentifyAny() = true" );
        let _chip = TEST_identifyCard( "Dague (Puissance d'arme +1)" ).querySelector( ".stuffs-entry-trait--unidentified" );
        TEST.ASSERT.notNull( _chip.getAttribute( "onclick" ), "La puce est cliquable" );
        _chip.click();
        return TEST.wait( 150 );
    } ).then( function () {
        // en owner AVEC compétence : la popup s'ouvre (pas de révélation directe au clic)
        let _popup = document.querySelector( "body > .popup .stuffs-identify-popup" );
        TEST.ASSERT.notNull( _popup, "En owner avec compétence, la popup s'ouvre (pas de révélation directe)" );
        let _st = CONTROLLER.Character.current_character.getStuffs().getContentByUUID( "weapon__Dague (Puissance d'arme +1)" );
        TEST.ASSERT.ok( _st && _st.isUnidentified(), "L'objet est toujours non identifié après le clic" );
        _popup.querySelector( ".stuffs-identify-tradition.pickable[data-tradition='arcane']" ).click(); // clic sur la ligne
        return TEST.wait( 150 );
    } ).then( function () {
        let _popup2 = document.querySelector( "body > .popup .stuffs-identify-popup" );
        let _roll   = _popup2.querySelector( ".stuffs-identify-roll" );
        _roll.value = "17";
        _roll.dispatchEvent( new Event( "input", { "bubbles": true } ) );
        _popup2.querySelector( ".stuffs-identify-send" ).click();
        return TEST.wait( 200 );
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        TEST.ASSERT.equal( REMOTE.Save.__identify_calls.length, 1, "La demande part bien à l'admin (identify_requests) même en owner, appels : " + REMOTE.Save.__identify_calls.length );
        TEST.ASSERT.equal( REMOTE.Save.__identify_calls.length ? REMOTE.Save.__identify_calls[ 0 ].roll_total : null, 17, "Le total saisi est transmis, obtenu : " + ( REMOTE.Save.__identify_calls[ 0 ] && REMOTE.Save.__identify_calls[ 0 ].roll_total ) );
        let _st = _character.getStuffs().getContentByUUID( "weapon__Dague (Puissance d'arme +1)" );
        TEST.ASSERT.ok( _st && _st.isUnidentified(), "Toujours non identifié : la révélation attend la validation admin (onglet Identification)" );
        let _fb = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-identify-feedback" );
        TEST.ASSERT.ok( _fb && _fb.textContent.indexOf( "envoyée" ) !== -1, "Feedback « envoyée au MJ », obtenu : " + ( _fb && _fb.textContent ) );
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
        TEST.ASSERT.equal( _entry.lines[ 0 ].unidentified, true, "buildLootEntry propage unidentified (objet magique)" );
        // un « ! » sur un objet NON magique ne colle pas : la ligne part identifiée
        let _plain = LOOT.buildLootEntry( { "name": "t", "lines": [ { "item": "Dague", "qty": 1, "unidentified": true } ], "coins": {}, "rolls": [] } );
        TEST.ASSERT.equal( _plain.lines[ 0 ].unidentified, false, "« ! » sur un objet non magique = ligne envoyée identifiée, obtenu : " + _plain.lines[ 0 ].unidentified );
        let _lm = new CHARACTER.Loot( { "uuid": "loot__m", "name": "t", "lines": [ { "item": "Dague (Puissance d'arme +1)", "qty": 1, "qty_total": 1, "unidentified": true, "kind": "weapon" } ], "coins": {}, "coins_total": {} } );
        TEST.ASSERT.equal( _lm.isLineUnidentified( 0 ), true, "objet magique : marqueur conservé au load" );
        let _lp = new CHARACTER.Loot( { "uuid": "loot__p", "name": "t", "lines": [ { "item": "Dague", "qty": 1, "qty_total": 1, "unidentified": true, "kind": "weapon" } ], "coins": {}, "coins_total": {} } );
        TEST.ASSERT.equal( _lp.isLineUnidentified( 0 ), false, "vieux save « ! Dague » non magique : normalisé identifié au load, obtenu : " + _lp.isLineUnidentified( 0 ) );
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
