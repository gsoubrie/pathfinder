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
 *  3. Clic = popup « Identifier une magie » à une étape : une ligne par
 *     compétence (libellée « Arcanes (tradition arcanique) » etc.), désactivée
 *     si la compétence n'est pas qualifiée ; le choix envoie directement la
 *     demande au MJ (collection identify_requests, stub) avec tradition +
 *     compétence + rang, sans dé ni total — l'objet reste non identifié,
 *     feedback « envoyée ».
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
            TEST.ASSERT.isNull( _card.querySelector( ".stuffs-entry-runes" ), "Non identifié : aucune rune affichée (box runes absente)" );
        }
        let _card2 = TEST_identifyCard( "Dague empoisonnée" );
        TEST.ASSERT.notNull( _card2, "La carte de la dague empoisonnée devrait etre rendue" );
        if ( _card2 ) {
            TEST.ASSERT.equal( _card2.querySelector( ".stuffs-entry-value" ).textContent, "Dague", "Non identifié : nom « normal » (Dague empoisonnée -> Dague), obtenu : " + _card2.querySelector( ".stuffs-entry-value" ).textContent );
            let _traits = [];
            let _chips  = _card2.querySelectorAll( ".stuffs-entry-trait" );
            for ( let i = 0; i < _chips.length; i++ ) {
                _traits.push( _chips[ i ].textContent );
            }
            TEST.ASSERT.equal( _traits.join( "," ), "À identifier", "Non identifié : AUCUN trait scrapé affiché (objet « normal »), seule la puce reste, traits : " + _traits.join( "," ) );
            TEST.ASSERT.notNull( _card2.querySelector( ".stuffs-entry-trait--unidentified" ), "La puce « À identifier » devrait etre sur la dague empoisonnée" );
            // mise en page (2026-12-17) : les traits passent à la ligne sous le
            // nom — la cellule objet wrappe, la box de traits prend toute la largeur
            let _obj_cell   = _card2.querySelector( ".stuffs-col-object" );
            let _traits_box = _card2.querySelector( ".stuffs-entry-traits" );
            TEST.ASSERT.ok( _obj_cell && getComputedStyle( _obj_cell ).flexWrap === "wrap", "La cellule objet wrappe (traits à la ligne), obtenu : " + ( _obj_cell && getComputedStyle( _obj_cell ).flexWrap ) );
            TEST.ASSERT.ok( _traits_box && getComputedStyle( _traits_box ).flexBasis === "100%", "La box de traits occupe toute la largeur sous le nom, obtenu : " + ( _traits_box && getComputedStyle( _traits_box ).flexBasis ) );
            let _vstyle = _card2.querySelector( ".stuffs-entry-value" );
            TEST.ASSERT.ok( _vstyle && getComputedStyle( _vstyle ).textOverflow === "ellipsis", "Le nom s'ellipsé proprement s'il déborde" );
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
            // runes à part (2026-12-17) : le nom n'affiche que le modèle de base, les runes sont des chips à part
            TEST.ASSERT.equal( _card.querySelector( ".stuffs-entry-value" ).textContent, "Dague", "La carte affiche le modèle de base seul, obtenu : " + _card.querySelector( ".stuffs-entry-value" ).textContent );
            TEST.ASSERT.notNull( _card.querySelector( ".stuffs-entry-trait--unidentified" ), "La puce « À identifier » reste tant que unidentified=true" );
            let _tchips = _card.querySelectorAll( ".stuffs-entry-trait" );
            let _traits = [];
            for ( let i = 0; i < _tchips.length; i++ ) { _traits.push( _tchips[ i ].textContent ); }
            TEST.ASSERT.ok( _traits.indexOf( "Magique" ) !== -1, "Partiel : le trait « Magique » est ajouté, traits : " + _traits.join( "," ) );
            TEST.ASSERT.ok( _traits.indexOf( "Puissance d'arme +1" ) === -1, "Partiel : la rune révélée n'est PLUS dans les traits (box runes à part), traits : " + _traits.join( "," ) );
            let _runes_box = _card.querySelector( ".stuffs-entry-runes" );
            TEST.ASSERT.notNull( _runes_box, "Partiel : la box de runes est rendue" );
            let _rchips = _runes_box ? _runes_box.querySelectorAll( ".stuffs-entry-rune" ) : [];
            let _runes  = [];
            for ( let i = 0; i < _rchips.length; i++ ) { _runes.push( _rchips[ i ].textContent ); }
            TEST.ASSERT.equal( _runes.join( "," ), "Puissance d'arme +1,…", "Partiel : rune révélée + « … », runes obtenues : " + _runes.join( "," ) );
            if ( _rchips.length ) {
                TEST.ASSERT.equal( _rchips[ 0 ].getAttribute( "data-rune" ), "Puissance d'arme +1 (rune)", "La chip rune porte le nom dataset de la rune, obtenu : " + _rchips[ 0 ].getAttribute( "data-rune" ) );
            }
            TEST.ASSERT.ok( _runes.indexOf( "Enflammée" ) === -1, "Partiel : la rune NON révélée reste masquée, runes : " + _runes.join( "," ) );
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

TEST.RUNNER.register( "[IDENTIFY] popup à une étape : le choix de la compétence envoie directement la demande au MJ, sans dé ni total", function () {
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
        // lisibilité (bug 2026-12-17 : texte hérité illisible sur le fond sombre)
        let _label_style = _arcane_label ? getComputedStyle( _arcane_label ) : null;
        TEST.ASSERT.ok( _label_style && _label_style.color === "rgb(232, 212, 168)", "Le libellé de compétence a le texte du thème (--c-text), obtenu : " + ( _label_style && _label_style.color ) );
        let _pick_style = _arcane_pick ? getComputedStyle( _arcane_pick ) : null;
        TEST.ASSERT.ok( _pick_style && _pick_style.backgroundImage.indexOf( "212, 175, 55" ) !== -1 && _pick_style.color === "rgb(26, 15, 8)", "Le bouton « Choisir » a le dégradé doré + texte sombre, obtenu : " + ( _pick_style && ( _pick_style.backgroundImage + " / " + _pick_style.color ) ) );
        TEST.ASSERT.isNull( _popup.querySelector( ".stuffs-identify-roll" ), "Aucun champ de dé dans la popup" );
        TEST.ASSERT.isNull( _popup.querySelector( ".stuffs-identify-send" ), "Pas de seconde étape d'envoi" );
        _arcane_row.click(); // le choix de la compétence envoie directement la demande
        return TEST.wait( 250 );
    } ).then( function () {
        TEST.ASSERT.isNull( document.querySelector( "body > .popup .stuffs-identify-popup" ), "La popup se referme dès le choix de la compétence" );
        TEST.ASSERT.equal( REMOTE.Save.__identify_calls.length, 1, "Le choix envoie directement une demande, appels : " + REMOTE.Save.__identify_calls.length );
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
            TEST.ASSERT.equal( _call.roll_d20, undefined, "Aucun d20 transmis, obtenu : " + _call.roll_d20 );
            TEST.ASSERT.equal( _call.roll_bonus, undefined, "Aucun bonus de dé transmis, obtenu : " + _call.roll_bonus );
            TEST.ASSERT.equal( _call.roll_total, undefined, "Aucun total de dé transmis, obtenu : " + _call.roll_total );
        }
        // Le save est poussé AVANT la demande : l'admin relit save.stuffs pour
        // révéler l'objet — il doit y figurer même sans 💾 manuel (bug 2026-12-17 :
        // la prise de loot ne pousse pas le save, « Révéler tout » échouait en
        // stuff-not-found tant que le joueur n'avait pas sauvegardé)
        let _order = REMOTE.Save.__remote_order || [];
        TEST.ASSERT.ok( _order.indexOf( "push" ) !== -1 && _order.indexOf( "identify" ) !== -1 && _order.indexOf( "push" ) < _order.indexOf( "identify" ), "Le save est poussé avant l'envoi de la demande, ordre : " + _order.join( "," ) );
        let _pushed_stuffs = ( _store[ _character.getUUID() ] && _store[ _character.getUUID() ].save.stuffs ) || [];
        let _pushed_st     = null;
        for ( let i = 0, _size_i = _pushed_stuffs.length; i < _size_i; i++ ) {
            if ( _pushed_stuffs[ i ].value === "Dague (Puissance d'arme +1)" ) {
                _pushed_st = _pushed_stuffs[ i ];
            }
        }
        TEST.ASSERT.ok( _pushed_st && _pushed_st.unidentified === true, "Le save poussé contient l'objet « À identifier » (l'admin le retrouvera), obtenu : " + JSON.stringify( _pushed_st ) );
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
        TEST.ASSERT.equal( _card.querySelector( ".stuffs-entry-value" ).textContent, "Dague", "Runes à part : le nom n'affiche que le modèle de base, obtenu : " + _card.querySelector( ".stuffs-entry-value" ).textContent );
        let _rchips = _card.querySelectorAll( ".stuffs-entry-rune" );
        let _runes  = [];
        for ( let i = 0; i < _rchips.length; i++ ) { _runes.push( _rchips[ i ].textContent ); }
        TEST.ASSERT.equal( _runes.join( "," ), "Puissance d'arme +1", "La rune révélée est une chip à part sous le nom, runes : " + _runes.join( "," ) );
        TEST.ASSERT.isNull( _card.querySelector( ".stuffs-entry-trait--unidentified" ), "Plus de puce « À identifier » après révélation" );
        TEST.ASSERT.notNull( _card.querySelector( ".stuffs-entry-info" ), "La fiche « ? » réapparaît" );
        let _feedback = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-identify-feedback" );
        TEST.ASSERT.ok( _feedback && _feedback.textContent.indexOf( "identifié" ) !== -1, "Le feedback dit « identifié », obtenu : " + ( _feedback && _feedback.textContent ) );
    } );
    return TEST.withCleanup( _promise, function () { _restore(); CONTROLLER.Character.remote_access = "local"; TEST.RESET.sheet(); } );
} );
TEST.RUNNER.register( "[IDENTIFY] owner AVEC compétence qualifiée : la puce ouvre quand même la popup, le choix de la compétence part à l'admin — pas de révélation directe", function () {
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
        _popup.querySelector( ".stuffs-identify-tradition.pickable[data-tradition='arcane']" ).click(); // le choix envoie directement la demande
        return TEST.wait( 250 );
    } ).then( function () {
        TEST.ASSERT.isNull( document.querySelector( "body > .popup .stuffs-identify-popup" ), "La popup se referme dès le choix de la compétence" );
        return TEST.wait( 200 );
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        TEST.ASSERT.equal( REMOTE.Save.__identify_calls.length, 1, "La demande part bien à l'admin (identify_requests) même en owner, appels : " + REMOTE.Save.__identify_calls.length );
        TEST.ASSERT.equal( REMOTE.Save.__identify_calls.length ? REMOTE.Save.__identify_calls[ 0 ].skill_label : null, "Arcanes", "La compétence choisie est transmise, obtenue : " + ( REMOTE.Save.__identify_calls[ 0 ] && REMOTE.Save.__identify_calls[ 0 ].skill_label ) );
        TEST.ASSERT.equal( REMOTE.Save.__identify_calls.length ? REMOTE.Save.__identify_calls[ 0 ].roll_total : undefined, undefined, "Aucun total de dé transmis" );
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
        // parcours joueur : la ligne s'affiche sous son nom de base (sans « à identifier »), la prise marque l'objet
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
        TEST.ASSERT.equal( _line_text, "2× Dague", "La ligne loot affiche le nom de base, sans « à identifier » (2026-12-17), obtenu : " + _line_text );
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
        let _line_after = TEST_lootPane().querySelector( ".notes-loot-card[data-uuid='loot__unid1'] .notes-loot-line-text" ).textContent;
        TEST.ASSERT.equal( _line_after, "Dague — sac à dos", "Ligne « ! » prise par moi : nom de base + « sac à dos », obtenu : " + _line_after );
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

TEST.RUNNER.register( "[IDENTIFY] 🔄 après révélation admin = l'objet passe révélé sur la feuille (puce retirée, nom réel, feedback), sans F5", function () {
    let _store   = {};
    let _restore = TEST_stubRemoteSave( _store, { "uid": "player-uid" } );
    let _promise = Promise.resolve().then( function () {
        TEST.RESET.sheet();
        let _uuid = CONTROLLER.Character.current_character.getUUID();
        _store[ _uuid ] = { "save": { "uuid": _uuid, "notes": [], "loot": [], "stuffs": [] }, "name": _uuid, "owner": "mj-uid" };
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.StuffsWindow.NAME );
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "weapon", "param__stuff__value": "Dague (Puissance d'arme +1)", "param__stuff__unidentified": true } );
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        let _uuid      = _character.getUUID();
        // Le save distant contient l'objet « À identifier » (poussé au commit de la demande)
        _store[ _uuid ].save = _character.getDataToSave();
        let _card = TEST_identifyCard( "Dague (Puissance d'arme +1)" );
        TEST.ASSERT.notNull( _card && _card.querySelector( ".stuffs-entry-trait--unidentified" ), "Pré-condition : la puce « À identifier » est affichée" );
        // Le MJ a cliqué « Révéler tout » côté admin : le save distant passe unidentified=false
        _store[ _uuid ].save.stuffs.forEach( function ( st ) {
            if ( st.value === "Dague (Puissance d'arme +1)" ) {
                st.unidentified = false;
            }
        } );
        // Le joueur appuie sur 🔄 (event__notes__reload_remote)
        CONTROLLER.Character.doActionAfter( "event__notes__reload_remote", {} );
        return TEST.wait( 250 );
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        let _st        = _character.getStuffs().getContentByUUID( "weapon__Dague (Puissance d'arme +1)" );
        TEST.ASSERT.ok( _st && !_st.isUnidentified(), "Après 🔄, l'objet n'est plus « À identifier » (domaine)" );
        let _card  = TEST_identifyCard( "Dague (Puissance d'arme +1)" );
        TEST.ASSERT.isNull( _card ? _card.querySelector( ".stuffs-entry-trait--unidentified" ) : "x", "La puce « À identifier » a disparu du DOM" );
        let _value = _card ? _card.querySelector( ".stuffs-entry-value" ) : null;
        TEST.ASSERT.ok( _value && _value.textContent === "Dague" && _card.querySelectorAll( ".stuffs-entry-rune" ).length === 1, "Runes à part : modèle de base + 1 chip rune, obtenu : " + ( _value && _value.textContent ) + " / " + ( _card ? _card.querySelectorAll( ".stuffs-entry-rune" ).length : "?" ) + " rune(s)" );
        let _feedback = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-identify-feedback" );
        TEST.ASSERT.ok( _feedback && _feedback.textContent.indexOf( "identifié" ) !== -1, "Le feedback « identifié » est affiché, obtenu : " + ( _feedback && _feedback.textContent ) );
        let _saved = _character.getDataToSave().stuffs || [];
        let _found = null;
        for ( let i = 0, _size_i = _saved.length; i < _size_i; i++ ) {
            if ( _saved[ i ].value === "Dague (Puissance d'arme +1)" ) {
                _found = _saved[ i ];
            }
        }
        TEST.ASSERT.ok( _found && _found.unidentified === false, "Le save local porte unidentified=false après 🔄" );
    } );
    return TEST.withCleanup( _promise, function () { _restore(); TEST.RESET.sheet(); } );
} );

TEST.RUNNER.register( "[IDENTIFY] demande en attente : puce « Identification » + 🔄 (save poussé avec identify_pending) ; réponse MJ au 🔄 = partiel / total / échec", function () {
    let _store   = {};
    let _restore = TEST_stubRemoteSave( _store, { "uid": "player-uid" } );
    let _promise = Promise.resolve().then( function () {
        TEST.RESET.sheet();
        let _uuid = CONTROLLER.Character.current_character.getUUID();
        _store[ _uuid ] = { "save": { "uuid": _uuid, "notes": [], "loot": [], "stuffs": [] }, "name": _uuid, "owner": "mj-uid" };
        CONTROLLER.Character.doActionAfter( "event__adjustment__add", { "param__adjustment__kind": "mastery", "param__adjustment__value": "Arcanes — Qualifié (Q)", "param__adjustment__explanation": "test pending" } );
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "weapon", "param__stuff__value": "Dague (Puissance d'arme +1, Enflammée)", "param__stuff__unidentified": true } );
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "weapon", "param__stuff__value": "Dague empoisonnée", "param__stuff__unidentified": true } );
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.StuffsWindow.NAME );
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        // envoi de la demande pour la dague runique (choix de la compétence)
        let _chip = TEST_identifyCard( "Dague (Puissance d'arme +1, Enflammée)" ).querySelector( ".stuffs-entry-trait--unidentified" );
        _chip.click();
        return TEST.wait( 150 );
    } ).then( function () {
        document.querySelector( "body > .popup .stuffs-identify-popup .stuffs-identify-tradition[data-tradition='arcane']" ).click();
        return TEST.wait( 250 );
    } ).then( function () {
        TEST.ASSERT.isNull( document.querySelector( "body > .popup .stuffs-identify-popup" ), "La popup se referme dès le choix de la compétence" );
        return TEST.wait( 200 );
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        let _uuid      = _character.getUUID();
        let _st        = _character.getStuffs().getContentByUUID( "weapon__Dague (Puissance d'arme +1, Enflammée)" );
        TEST.ASSERT.ok( _st && _st.isIdentifyPending(), "Après l'envoi, l'objet est en attente de réponse MJ (domaine)" );
        let _pushed = _store[ _uuid ].save.stuffs || [];
        let _pf     = null;
        _pushed.forEach( function ( st ) { if ( st.value === "Dague (Puissance d'arme +1, Enflammée)" ) { _pf = st; } } );
        TEST.ASSERT.ok( _pf && _pf.identify_pending === true, "Le save poussé porte identify_pending=true, obtenu : " + ( _pf && _pf.identify_pending ) );
        let _card    = TEST_identifyCard( "Dague (Puissance d'arme +1, Enflammée)" );
        let _chip    = _card.querySelector( ".stuffs-entry-trait--unidentified" );
        TEST.ASSERT.ok( _chip && _chip.textContent.indexOf( "Identification" ) !== -1, "La puce affiche « Identification » en attente, obtenu : " + ( _chip && _chip.textContent ) );
        let _refresh = _card.querySelector( ".stuffs-identify-refresh" );
        TEST.ASSERT.notNull( _refresh, "Le bouton 🔄 est rendu sur la puce" );
        TEST.ASSERT.ok( _refresh && ( _refresh.getAttribute( "onclick" ) || "" ).indexOf( "event__stuff__identify_refresh" ) !== -1, "Le 🔄 route event__stuff__identify_refresh" );
        // le save distant = le save local (poussé au commit de la demande)
        _store[ _uuid ].save = _character.getDataToSave();
        // ── cas PARTIEL : le MJ révèle « Puissance d'arme +1 » seulement
        _store[ _uuid ].save.stuffs.forEach( function ( st ) {
            if ( st.value === "Dague (Puissance d'arme +1, Enflammée)" ) {
                st.unidentified      = true;
                st.revealed_parts   = [ "Puissance d'arme +1" ];
                st.identify_pending = false;
            }
        } );
        _card.querySelector( ".stuffs-identify-refresh" ).click(); // 🔄 de la puce
        return TEST.wait( 250 );
    } ).then( function () {
        let _card = TEST_identifyCard( "Dague (Puissance d'arme +1, Enflammée)" );
        let _chip = _card.querySelector( ".stuffs-entry-trait--unidentified" );
        TEST.ASSERT.ok( _chip && _chip.textContent.indexOf( "À identifier" ) !== -1, "Cas partiel : la puce revient à « À identifier » (réponse reçue), obtenu : " + ( _chip && _chip.textContent ) );
        TEST.ASSERT.isNull( _card.querySelector( ".stuffs-identify-refresh" ), "Cas partiel : plus de 🔄 (plus d'attente)" );
        TEST.ASSERT.equal( _card.querySelector( ".stuffs-entry-value" ).textContent, "Dague", "Cas partiel : modèle de base, obtenu : " + _card.querySelector( ".stuffs-entry-value" ).textContent );
        let _tchips = _card.querySelectorAll( ".stuffs-entry-trait" );
        let _traits = [];
        for ( let i = 0; i < _tchips.length; i++ ) { _traits.push( _tchips[ i ].textContent ); }
        TEST.ASSERT.ok( _traits.indexOf( "Magique" ) !== -1, "Cas partiel : le trait « Magique » est ajouté, traits : " + _traits.join( "," ) );
        TEST.ASSERT.ok( _traits.indexOf( "Puissance d'arme +1" ) === -1, "Cas partiel : la rune révélée n'est PLUS en chip de trait (box runes à part), traits : " + _traits.join( "," ) );
        let _prchips = _card.querySelectorAll( ".stuffs-entry-rune" );
        let _prunes  = [];
        for ( let i = 0; i < _prchips.length; i++ ) { _prunes.push( _prchips[ i ].textContent ); }
        TEST.ASSERT.equal( _prunes.join( "," ), "Puissance d'arme +1,…", "Cas partiel : rune révélée + « … » en chips runes, obtenues : " + _prunes.join( "," ) );
        TEST.ASSERT.ok( _prunes.indexOf( "Enflammée" ) === -1, "Cas partiel : la rune non révélée reste masquée, runes : " + _prunes.join( "," ) );
        let _fb = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-identify-feedback" );
        TEST.ASSERT.ok( _fb && _fb.textContent.indexOf( "partielle" ) !== -1, "Feedback « révélation partielle », obtenu : " + ( _fb && _fb.textContent ) );
        // ── cas TOTAL sur la dague empoisonnée : le MJ révèle tout
        let _character = CONTROLLER.Character.current_character;
        let _uuid      = _character.getUUID();
        _store[ _uuid ].save = _character.getDataToSave();
        _store[ _uuid ].save.stuffs.forEach( function ( st ) {
            if ( st.value === "Dague empoisonnée" ) {
                st.unidentified      = false;
                st.revealed_parts   = [];
                st.identify_pending = false;
            }
        } );
        CONTROLLER.Character.doActionAfter( "event__notes__reload_remote", {} ); // 🔄 global
        return TEST.wait( 250 );
    } ).then( function () {
        let _card  = TEST_identifyCard( "Dague empoisonnée" );
        TEST.ASSERT.isNull( _card.querySelector( ".stuffs-entry-trait--unidentified" ), "Cas total : la puce « À identifier » disparaît" );
        TEST.ASSERT.equal( _card.querySelector( ".stuffs-entry-value" ).textContent, "Dague empoisonnée", "Cas total : nom réel affiché" );
        let _magic  = null;
        let _chips  = _card.querySelectorAll( ".stuffs-entry-trait" );
        for ( let i = 0; i < _chips.length; i++ ) {
            if ( _chips[ i ].textContent === "Magique" ) { _magic = _chips[ i ]; }
        }
        TEST.ASSERT.notNull( _magic, "Cas total : le trait « Magique » est affiché" );
        TEST.ASSERT.ok( _magic && ( _magic.getAttribute( "onclick" ) || "" ).indexOf( "event__show_information__item" ) !== -1, "Le trait « Magique » est cliquable vers la fiche objet (event__show_information__item)" );
        if ( _magic ) { _magic.click(); }
        return TEST.wait( 150 );
    } ).then( function () {
        let _overlay = document.querySelector( ".popup-overlay[data-current-phase='RUNNING']" );
        TEST.ASSERT.notNull( _overlay, "Le clic sur « Magique » ouvre la popup fiche objet (overlay RUNNING)" );
        TEST.ASSERT.ok( _overlay && _overlay.textContent.indexOf( "Dague empoisonnée" ) !== -1, "La popup est la fiche de l'objet (infos récupérées), obtenu : " + ( _overlay && _overlay.textContent.slice( 0, 80 ) ) );
        if ( _overlay ) {
            CONTROLLER.Main.doActionAfter( "event__popup__close", { "param__popup__uuid": "stuff__Dague empoisonnée" } );
        }
        // ── cas ÉCHEC : nouvelle demande sur la dague runique, le MJ répond « Échec »
        let _character = CONTROLLER.Character.current_character;
        let _uuid      = _character.getUUID();
        let _st        = _character.getStuffs().getContentByUUID( "weapon__Dague (Puissance d'arme +1, Enflammée)" );
        _st.setData( "identify_pending", true ); // nouvelle demande en attente
        _character.doActionAfter( "click_on__window_navigation__done", { "window_name": CHARACTER.StuffsWindow.NAME } );
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        let _uuid      = _character.getUUID();
        _store[ _uuid ].save = _character.getDataToSave();
        // le MJ clique « Échec » : rien n'est révélé, le pending est clear côté save
        _store[ _uuid ].save.stuffs.forEach( function ( st ) {
            if ( st.value === "Dague (Puissance d'arme +1, Enflammée)" ) {
                st.unidentified      = true;
                st.revealed_parts   = [];
                st.identify_pending = false;
            }
        } );
        CONTROLLER.Character.doActionAfter( "event__notes__reload_remote", {} );
        return TEST.wait( 250 );
    } ).then( function () {
        let _card  = TEST_identifyCard( "Dague (Puissance d'arme +1, Enflammée)" );
        let _chip  = _card.querySelector( ".stuffs-entry-trait--unidentified" );
        TEST.ASSERT.ok( _chip && _chip.textContent.indexOf( "À identifier" ) !== -1, "Cas échec : retour à « À identifier » (nouvelle demande possible), obtenu : " + ( _chip && _chip.textContent ) );
        TEST.ASSERT.equal( _card.querySelector( ".stuffs-entry-value" ).textContent, "Dague", "Cas échec : nom de base (rien n'a été révélé), obtenu : " + _card.querySelector( ".stuffs-entry-value" ).textContent );
        let _tchips = _card.querySelectorAll( ".stuffs-entry-trait" );
        let _traits = [];
        for ( let i = 0; i < _tchips.length; i++ ) { _traits.push( _tchips[ i ].textContent ); }
        TEST.ASSERT.ok( _traits.indexOf( "Magique" ) === -1, "Cas échec : pas de trait « Magique » (rien révélé), traits : " + _traits.join( "," ) );
        let _fb = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-identify-feedback" );
        TEST.ASSERT.ok( _fb && _fb.textContent.indexOf( "rien de révélé" ) !== -1, "Feedback « rien de révélé », obtenu : " + ( _fb && _fb.textContent ) );
    } );
    return TEST.withCleanup( _promise, function () { _restore(); TEST.RESET.sheet(); } );
} );


TEST.RUNNER.register( "[IDENTIFY] runes à part : objet identifié = nom de base + chips runes (clic = popup rune), popup édition = ligne Runes", function () {
    TEST.RESET.sheet();
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.StuffsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "weapon", "param__stuff__value": "Dague (Puissance d'arme +1, Enflammée)" } );
        return TEST.wait();
    } ).then( function () {
        let _card = TEST_identifyCard( "Dague (Puissance d'arme +1, Enflammée)" );
        TEST.ASSERT.notNull( _card, "La carte de la dague runique identifiée devrait etre rendue" );
        if ( !_card ) { return; }
        TEST.ASSERT.equal( _card.querySelector( ".stuffs-entry-value" ).textContent, "Dague", "Objet identifié : le nom n'affiche que le modèle de base, obtenu : " + _card.querySelector( ".stuffs-entry-value" ).textContent );
        TEST.ASSERT.equal( _card.querySelector( ".stuffs-entry-value" ).getAttribute( "title" ), "Dague (Puissance d'arme +1, Enflammée)", "L'infobulle du nom porte le nom complet, obtenu : " + _card.querySelector( ".stuffs-entry-value" ).getAttribute( "title" ) );
        TEST.ASSERT.isNull( _card.querySelector( ".stuffs-entry-trait--unidentified" ), "Objet identifié : pas de puce « À identifier »" );
        let _rchips = _card.querySelectorAll( ".stuffs-entry-rune" );
        let _runes  = [];
        for ( let i = 0; i < _rchips.length; i++ ) { _runes.push( _rchips[ i ].textContent ); }
        TEST.ASSERT.equal( _runes.join( "," ), "Puissance d'arme +1,Enflammée", "Les runes sont des chips à part sous le nom, obtenues : " + _runes.join( "," ) );
        // clic sur une chip rune = popup item de la rune
        if ( _rchips.length ) { _rchips[ 0 ].click(); }
        return TEST.wait();
    } ).then( function () {
        let _overlay = document.querySelector( ".popup-overlay[data-current-phase='RUNNING']" );
        TEST.ASSERT.notNull( _overlay, "Le clic sur la rune devrait ouvrir sa popup (overlay RUNNING)" );
        let _title = _overlay ? _overlay.querySelector( ".popup-title" ) : null;
        TEST.ASSERT.equal( _title ? _title.textContent : null, "Puissance d'arme +1 (rune)", "La popup devrait afficher la rune, obtenu : [" + ( _title ? _title.textContent : "null" ) + "]" );
        CONTROLLER.Main.doActionAfter( "event__popup__close", { "param__popup__uuid": "stuff__Puissance d'arme +1 (rune)" } );
        return TEST.wait();
    } ).then( function () {
        // popup d'édition (roue crantée) : ligne Runes avec les mêmes chips
        TEST_stuffsOpenEditPopup( "weapon", "Dague (Puissance d'arme +1, Enflammée)" );
        return TEST.wait();
    } ).then( function () {
        let _edit_popup = document.querySelector( "body > .popup .stuffs-edit-popup" );
        TEST.ASSERT.notNull( _edit_popup, "La popup d'édition devrait s'ouvrir sur la roue crantée" );
        if ( !_edit_popup ) { return; }
        let _runes_row = _edit_popup.querySelector( ".stuffs-edit-popup-runes" );
        TEST.ASSERT.notNull( _runes_row, "La configuration de l'objet devrait porter la ligne Runes" );
        let _rchips = _runes_row ? _runes_row.querySelectorAll( ".stuffs-entry-rune" ) : [];
        let _runes  = [];
        for ( let i = 0; i < _rchips.length; i++ ) { _runes.push( _rchips[ i ].textContent ); }
        TEST.ASSERT.equal( _runes.join( "," ), "Puissance d'arme +1,Enflammée", "La ligne Runes de la popup liste les runes, obtenues : " + _runes.join( "," ) );
        if ( _rchips.length ) {
            TEST.ASSERT.equal( _rchips[ 0 ].getAttribute( "data-rune" ), "Puissance d'arme +1 (rune)", "La chip de la popup porte le nom dataset de la rune" );
        }
        TEST_stuffsValidateEditPopup();
        return TEST.wait();
    } );
} );


TEST.RUNNER.register( "[IDENTIFY] objet nommé (artefact) non identifié = nom « normal » (type), aucun tag, pas de fuite en infobulle ; révélé = nom réel + runes", function () {
    TEST.RESET.sheet();
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.StuffsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "weapon", "param__stuff__value": "Arc du tueur de soleil (Absorption d'énergie, Absorption d'énergie supérieure)", "param__stuff__unidentified": true } );
        return TEST.wait();
    } ).then( function () {
        let _card = TEST_identifyCard( "Arc du tueur de soleil (Absorption d'énergie, Absorption d'énergie supérieure)" );
        TEST.ASSERT.notNull( _card, "La carte de l'arc devrait etre rendue" );
        if ( !_card ) { return; }
        TEST.ASSERT.equal( _card.querySelector( ".stuffs-entry-value" ).textContent, "Arc", "Non identifié : l'arc a l'air d'un arc « normal », obtenu : " + _card.querySelector( ".stuffs-entry-value" ).textContent );
        TEST.ASSERT.ok( ( _card.getAttribute( "title" ) || "" ).indexOf( "tueur de soleil" ) === -1, "L'infobulle d'équip ne fuite pas le nom de l'artefact, obtenu : " + _card.getAttribute( "title" ) );
        let _chips  = _card.querySelectorAll( ".stuffs-entry-trait" );
        let _traits = [];
        for ( let i = 0; i < _chips.length; i++ ) { _traits.push( _chips[ i ].textContent ); }
        TEST.ASSERT.equal( _traits.join( "," ), "À identifier", "Non identifié : seule la puce « À identifier », aucun tag de l'artefact, traits : " + _traits.join( "," ) );
        TEST.ASSERT.isNull( _card.querySelector( ".stuffs-entry-runes" ), "Non identifié : aucune rune affichée" );
        TEST.ASSERT.isNull( _card.querySelector( ".stuffs-entry-info" ), "Pas de fiche « ? » tant que non identifié" );
        // révélation TOTALE (unidentified=false) : nom réel + runes + traits
        let _st = CONTROLLER.Character.current_character.getStuffs().getContentByUUID( "weapon__Arc du tueur de soleil (Absorption d'énergie, Absorption d'énergie supérieure)" );
        TEST.ASSERT.notNull( _st, "L'entrée existe" );
        if ( _st ) { _st.setData( "unidentified", false ); }
        CONTROLLER.Character.current_character.doActionAfter( "click_on__window_navigation__done", { "window_name": CHARACTER.StuffsWindow.NAME } );
        return TEST.wait();
    } ).then( function () {
        let _card = TEST_identifyCard( "Arc du tueur de soleil (Absorption d'énergie, Absorption d'énergie supérieure)" );
        TEST.ASSERT.notNull( _card, "La carte existe après révélation" );
        if ( !_card ) { return; }
        TEST.ASSERT.equal( _card.querySelector( ".stuffs-entry-value" ).textContent, "Arc du tueur de soleil", "Révélé : le nom de l'artefact est affiché, obtenu : " + _card.querySelector( ".stuffs-entry-value" ).textContent );
        let _rchips = _card.querySelectorAll( ".stuffs-entry-rune" );
        let _runes  = [];
        for ( let i = 0; i < _rchips.length; i++ ) { _runes.push( _rchips[ i ].textContent ); }
        TEST.ASSERT.equal( _runes.join( "," ), "Absorption d'énergie,Absorption d'énergie supérieure", "Révélé : les runes en chips à part, obtenues : " + _runes.join( "," ) );
        let _tchips = _card.querySelectorAll( ".stuffs-entry-trait" );
        let _traits = [];
        for ( let i = 0; i < _tchips.length; i++ ) { _traits.push( _tchips[ i ].textContent ); }
        TEST.ASSERT.ok( _traits.indexOf( "Artefact" ) !== -1 && _traits.indexOf( "Unique" ) !== -1, "Révélé : les traits de l'artefact réapparaissent, traits : " + _traits.join( "," ) );
        TEST.ASSERT.isNull( _card.querySelector( ".stuffs-entry-trait--unidentified" ), "Révélé : plus de puce « À identifier »" );
    } );
} );

TEST.RUNNER.register( "[IDENTIFY] révélation de « l'objet lui-même » (case Objet du MJ) : le vrai nom s'affiche, les runes restent masquées", function () {
    TEST.RESET.sheet();
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.StuffsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "weapon", "param__stuff__value": "Arc du tueur de soleil (Absorption d'énergie, Absorption d'énergie supérieure)", "param__stuff__unidentified": true } );
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        let _st = _character.getStuffs().getContentByUUID( "weapon__Arc du tueur de soleil (Absorption d'énergie, Absorption d'énergie supérieure)" );
        TEST.ASSERT.notNull( _st, "L'entrée existe" );
        if ( !_st ) { return; }
        TEST.ASSERT.equal( _st.getCardName(), "Arc", "Non identifié : nom tronqué, obtenu : " + _st.getCardName() );
        // Le MJ coche la case « Objet » (data-part = nom réel de l'objet)
        _st.setData( "revealed_parts", [ "Arc du tueur de soleil" ] );
        TEST.ASSERT.equal( _st.getCardName(), "Arc du tueur de soleil", "Objet révélé : le vrai nom de base s'affiche, obtenu : " + _st.getCardName() );
        TEST.ASSERT.equal( _st.getDisplayName(), "Arc du tueur de soleil (…)", "Objet révélé sans les runes : nom réel + « (…) », obtenu : " + _st.getDisplayName() );
        TEST.ASSERT.ok( _st.isUnidentified(), "Toujours « À identifier » tant que les runes ne sont pas révélées" );
        _character.doActionAfter( "click_on__window_navigation__done", { "window_name": CHARACTER.StuffsWindow.NAME } );
        return TEST.wait();
    } ).then( function () {
        let _card = TEST_identifyCard( "Arc du tueur de soleil (Absorption d'énergie, Absorption d'énergie supérieure)" );
        TEST.ASSERT.notNull( _card, "La carte existe" );
        if ( !_card ) { return; }
        TEST.ASSERT.equal( _card.querySelector( ".stuffs-entry-value" ).textContent, "Arc du tueur de soleil", "La carte affiche le vrai nom de l'objet révélé, obtenu : " + _card.querySelector( ".stuffs-entry-value" ).textContent );
        TEST.ASSERT.ok( _card.querySelector( ".stuffs-entry-trait--unidentified" ), "La puce « À identifier » reste (runes non révélées)" );
        let _rchips = _card.querySelectorAll( ".stuffs-entry-rune" );
        let _runes  = [];
        for ( let i = 0; i < _rchips.length; i++ ) { _runes.push( _rchips[ i ].textContent ); }
        TEST.ASSERT.equal( _runes.join( "," ), "…", "Seule la chip « … » : aucune rune révélée, obtenues : " + _runes.join( "," ) );
    } );
} );

// Régression (retour utilisateur : pierre d'éternité reçue en loot admin case
// Magique cochée mais arrivée IDENTIFIÉE) : l'empilement fusionnait une arrivée
// dans toute pile du même kind+value SANS regarder l'état d'identification —
// une arrivée « ! » absorbée par une pile identifiée perdait son flag. Desormais
// _findStackable filtre sur l'état : même état = empile, état différent =
// entrée DISTINCTE qui garde son flag
TEST.RUNNER.register( "[IDENTIFY] empilement : une arrivée « À identifier » ne fusionne pas dans une pile identifiée (entrée distincte, flag conservé)", function () {
    let _character = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage chargé" );
    if ( !_character ) {
        return;
    }
    let _name   = "Pierre d'éternité (fuseau blanc perle)";
    let _stuffs = _character.getStuffs();
    // une copie IDENTIFIÉE déjà au sac (chemin Bibliothèque « + »)
    CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "other", "param__stuff__value": _name, "param__stuff__location": "backpack" } );
    let _identified = _stuffs.getContentByUUID( "other__" + _name );
    TEST.ASSERT.notNull( _identified, "La copie identifiée est posée au sac" );
    if ( !_identified ) {
        return;
    }
    TEST.ASSERT.ok( !_identified.isUnidentified(), "La copie existante est identifiée" );
    // l'arrivée « ! » par le chemin de la prise de loot (addStuffQuantity,
    // appelé par _applyLootTake) : pierre légère, donc EMPILABLE au sac
    _stuffs.addStuffQuantity( "other", _name, 1, "backpack", true, "loot test" );
    let _arrival = _stuffs.getContentByUUID( "other__" + _name + "__1" );
    TEST.ASSERT.notNull( _arrival, "L'arrivée « ! » est une entrée DISTINCTE (serial 1), pas une fusion dans la pile identifiée" );
    if ( !_arrival ) {
        return;
    }
    TEST.ASSERT.ok( _arrival.isUnidentified(), "L'arrivée garde son flag « À identifier »" );
    TEST.ASSERT.equal( _arrival.getCardName(), "Pierre", "L'arrivée affiche le nom normal « Pierre », obtenu : " + _arrival.getCardName() );
    TEST.ASSERT.equal( _identified.quantity, 1, "La pile identifiée n'a pas absorbé l'arrivée, quantité obtenue : " + _identified.quantity );
    // même état = ça empile toujours : une 2e arrivée identifiée fusionne
    _stuffs.addStuffQuantity( "other", _name, 1, "backpack", false, "" );
    TEST.ASSERT.equal( _identified.quantity, 2, "Deux arrivées identifiées empilent toujours ensemble, obtenu : " + _identified.quantity );
    // et deux arrivées « ! » empilent entre elles
    _stuffs.addStuffQuantity( "other", _name, 1, "backpack", true, "" );
    TEST.ASSERT.equal( _arrival.quantity, 2, "Deux arrivées « ! » empilent entre elles, obtenu : " + _arrival.quantity );
    // nettoyage : retirer les deux entrées pour laisser la suite propre
    CONTROLLER.Character.doActionAfter( "event__stuff__remove", { "param__stuff__kind": "other", "param__stuff__value": _name, "param__stuff__serial": "1" } );
    CONTROLLER.Character.doActionAfter( "event__stuff__remove", { "param__stuff__kind": "other", "param__stuff__value": _name, "param__stuff__serial": "" } );
    TEST.ASSERT.isNull( _stuffs.getContentByUUID( "other__" + _name ), "Nettoyage : plus aucune pierre sur la feuille" );
} );

// Le journal d'équipement et la popup d'édition ne fuient pas le vrai nom
// d'un objet non identifié (même règle que la carte et la ligne de loot :
// tant que ce n'est pas identifié, seul le type s'affiche)
TEST.RUNNER.register( "[IDENTIFY] journal et popup d'édition : nom « normal » tant que non identifié, runes révélées seules", function () {
    let _name      = "Pierre d'éternité (fuseau blanc perle)";
    let _rune_name = "Dague (Puissance d'arme +1, Enflammée)";
    TEST.RESET.sheet();
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.StuffsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _stuffs = CONTROLLER.Character.current_character.getStuffs();
        // la pierre « ! » par le chemin de la prise de loot (addStuffQuantity,
        // appelé par _applyLootTake) ; la dague runique « ! » par le geste d'ajout
        _stuffs.addStuffQuantity( "other", _name, 1, "backpack", true, "" );
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "weapon", "param__stuff__value": _rune_name, "param__stuff__unidentified": true } );
        let _pierre = _stuffs.getContentByUUID( "other__" + _name );
        let _dague  = _stuffs.getContentByUUID( "weapon__" + _rune_name );
        TEST.ASSERT.notNull( _pierre, "La pierre « ! » est posée au sac" );
        TEST.ASSERT.notNull( _dague, "La dague runique « ! » est posée au sac" );
        if ( !_pierre || !_dague ) {
            return;
        }
        // journal (domaine) : libellés au nom normal, aucune fuite
        let _labels = [];
        for ( let i = 0; i < _stuffs.journal.length; i++ ) {
            _labels.push( _stuffs.journal[ i ].label );
        }
        let _joined = _labels.join( " | " );
        TEST.ASSERT.ok( _labels.indexOf( "Fouille : 1× Pierre" ) !== -1, "Journal : la fouille « ! » affiche le nom normal, obtenu : " + _joined );
        TEST.ASSERT.ok( _labels.indexOf( "Ajout : Dague → Sac à dos" ) !== -1, "Journal : l'ajout « ! » affiche le nom normal, obtenu : " + _joined );
        TEST.ASSERT.ok( _joined.indexOf( "éternité" ) === -1, "Journal : aucune fuite du vrai nom, obtenu : " + _joined );
        TEST.ASSERT.ok( _joined.indexOf( "Enflammée" ) === -1, "Journal : aucune fuite des runes, obtenu : " + _joined );
        // la clé data de l'entrée garde le nom complet (donnée, pas affichage)
        let _loot_entry = null;
        for ( let i = 0; i < _stuffs.journal.length; i++ ) {
            if ( _stuffs.journal[ i ].action === "loot" ) {
                _loot_entry = _stuffs.journal[ i ];
            }
        }
        TEST.ASSERT.equal( _loot_entry ? _loot_entry.value : null, _name, "Journal : la clé data garde le nom complet" );
        // révélation partielle de la dague : une seule rune révélée
        _dague.setData( "revealed_parts", [ "Puissance d'arme +1" ] );
        // re-rendu de la fenêtre (cartes + journal à jour)
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.GeneralWindow.NAME );
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.StuffsWindow.NAME );
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        // journal DOM : le libellé rendu ne fuit pas le vrai nom
        let _labels = document.querySelectorAll( ".stuffs-journal-entry-label" );
        let _texts  = [];
        for ( let i = 0; i < _labels.length; i++ ) {
            _texts.push( _labels[ i ].textContent );
        }
        let _joined = _texts.join( " | " );
        TEST.ASSERT.ok( _joined.indexOf( "Fouille : 1× Pierre" ) !== -1, "Journal DOM : libellé au nom normal, obtenu : " + _joined );
        TEST.ASSERT.ok( _joined.indexOf( "éternité" ) === -1 && _joined.indexOf( "Enflammée" ) === -1, "Journal DOM : aucune fuite du vrai nom ni des runes, obtenu : " + _joined );
        // popup d'édition de la pierre « ! » : nom normal, pas de ligne Runes
        TEST_stuffsOpenEditPopup( "other", _name );
        return TEST.wait();
    } ).then( function () {
        let _edit_popup = document.querySelector( "body > .popup .stuffs-edit-popup" );
        TEST.ASSERT.notNull( _edit_popup, "La popup d'édition s'ouvre sur la pierre « ! »" );
        if ( !_edit_popup ) {
            return;
        }
        let _name_dom = _edit_popup.querySelector( ".stuffs-edit-popup-name" );
        TEST.ASSERT.equal( _name_dom ? _name_dom.textContent : null, "Pierre", "Popup édition : nom normal tant que non identifié, obtenu : " + ( _name_dom ? _name_dom.textContent : "null" ) );
        TEST.ASSERT.isNull( _edit_popup.querySelector( ".stuffs-edit-popup-runes" ), "Popup édition : pas de ligne Runes quand rien n'est révélé" );
        TEST_stuffsValidateEditPopup();
        return TEST.wait();
    } ).then( function () {
        // popup d'édition de la dague partiellement révélée : nom normal +
        // rune révélée + « … » (les runes cachées ne fuient pas)
        TEST_stuffsOpenEditPopup( "weapon", _rune_name );
        return TEST.wait();
    } ).then( function () {
        let _edit_popup = document.querySelector( "body > .popup .stuffs-edit-popup" );
        TEST.ASSERT.notNull( _edit_popup, "La popup d'édition s'ouvre sur la dague partiellement révélée" );
        if ( !_edit_popup ) {
            return;
        }
        let _name_dom = _edit_popup.querySelector( ".stuffs-edit-popup-name" );
        TEST.ASSERT.equal( _name_dom ? _name_dom.textContent : null, "Dague", "Popup édition : nom normal sur révélation partielle, obtenu : " + ( _name_dom ? _name_dom.textContent : "null" ) );
        let _runes_row = _edit_popup.querySelector( ".stuffs-edit-popup-runes" );
        TEST.ASSERT.notNull( _runes_row, "Popup édition : la ligne Runes porte les runes révélées" );
        let _chips = _runes_row ? _runes_row.querySelectorAll( ".stuffs-entry-rune" ) : [];
        let _texts = [];
        for ( let i = 0; i < _chips.length; i++ ) {
            _texts.push( _chips[ i ].textContent );
        }
        TEST.ASSERT.equal( _texts.join( "," ), "Puissance d'arme +1,…", "Popup édition : rune révélée + « … », obtenues : " + _texts.join( "," ) );
        TEST_stuffsValidateEditPopup();
        return TEST.wait();
    } ).then( function () {
        // nettoyage : retirer les deux entrées pour laisser la suite propre
        CONTROLLER.Character.doActionAfter( "event__stuff__remove", { "param__stuff__kind": "other", "param__stuff__value": _name } );
        CONTROLLER.Character.doActionAfter( "event__stuff__remove", { "param__stuff__kind": "weapon", "param__stuff__value": _rune_name } );
        let _stuffs = CONTROLLER.Character.current_character.getStuffs();
        TEST.ASSERT.isNull( _stuffs.getContentByUUID( "other__" + _name ), "Nettoyage : plus de pierre" );
        TEST.ASSERT.isNull( _stuffs.getContentByUUID( "weapon__" + _rune_name ), "Nettoyage : plus de dague runique" );
    } );
} );
