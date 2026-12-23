"use strict";
/**
 * [VESTIBULE] suite indépendante (RESET) : le « Vestibule des songes », 4e
 * location de stockage (monde parallèle, POC C:\dev\poc\vestibule-songes
 * validé) :
 *  1. La location existe : puce de filtre, section, bourse 🌙 dans la zone
 *     Argent, hors encombrement ; dépôt d'objets au Vestibule.
 *  2. Verrouillage : un objet NON magique du Vestibule ne peut ni en sortir
 *     (déplacement refusé + feedback) ni être équipé ; un objet MAGIQUE a
 *     droit de passage (sortie + équipement libres).
 *  3. « 🌙 Fin du rêve » : les non magiques sont convertis en argent (prix ×
 *     quantité) dans la bourse du Vestibule et retirés, journalisés des deux
 *     côtés (équipement + argent) ; les magiques restent.
 *  4. Monnaie : Vestibule → lieu réel refusé (message), Vestibule → Extérieur
 *     et Extérieur → Vestibule acceptés.
 *  5. Save → load : location « dream_vestibule » et bourse du Vestibule relues.
 */

function TEST_vestibulePane() {
    return document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "']" );
}

function TEST_vestibuleStuff( value ) {
    return CONTROLLER.Character.current_character.getStuffs().getStuffByAddress( "*", value, null )
        || ( function () {
            let _stuffs = CONTROLLER.Character.current_character.getStuffs();
            for ( let i = 0; i < _stuffs.getSize(); i++ ) {
                if ( _stuffs.getContent( i ).value === value ) { return _stuffs.getContent( i ); }
            }
            return null;
        } )();
}

TEST.RUNNER.register( "[VESTIBULE] la 4e location existe : puce, section, bourse 🌙, dépôt hors encombrement", function () {

    TEST.RESET.sheet();

    return TEST.clickTab( ".character-sheet-windows", CHARACTER.StuffsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _pane = TEST_vestibulePane();
        // puce de filtre
        let _chip = _pane.querySelector( ".stuffs-location-filter[data-location='dream_vestibule']" );
        TEST.ASSERT.notNull( _chip, "La puce « Vestibule des songes » devrait exister dans la barre de filtres" );
        TEST.ASSERT.ok( _chip && _chip.textContent.indexOf( "Vestibule des songes (0)" ) !== -1, "La puce compte les entrées du Vestibule, obtenu : " + ( _chip && _chip.textContent ) );
        // section (vide au départ)
        TEST.ASSERT.notNull( _pane.querySelector( ".stuffs-section[data-location='dream_vestibule']" ), "La section Vestibule devrait être rendue" );
        TEST.ASSERT.notNull( _pane.querySelector( ".stuffs-section[data-location='dream_vestibule'] .stuffs-empty" ), "Section vide = état vide affiché" );
        // bourse dans la zone Argent
        TEST.ASSERT.notNull( _pane.querySelector( ".stuffs-coins-location[data-location='dream_vestibule']" ), "La bourse 🌙 du Vestibule devrait être dans la zone Argent" );
        // bouton Fin du rêve présent (désactivé à 0)
        let _dream_btn = _pane.querySelector( ".stuffs-section[data-location='dream_vestibule'] .stuffs-dream-end" );
        TEST.ASSERT.notNull( _dream_btn, "Le bouton « 🌙 Fin du rêve » devrait être dans le titre de la section" );
        TEST.ASSERT.ok( _dream_btn && _dream_btn.disabled, "Le bouton est désactivé quand rien n'est convertible" );
        // dépôt d'un objet au Vestibule
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "potion", "param__stuff__value": "Potion de guérison mineure" } );
        return TEST.wait();
    } ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__stuff__set_location", { "param__stuff__kind": "potion", "param__stuff__value": "Potion de guérison mineure", "param__stuff__serial": "", "param__stuff__location": "dream_vestibule" } );
        return TEST.wait();
    } ).then( function () {
        let _st = TEST_vestibuleStuff( "Potion de guérison mineure" );
        TEST.ASSERT.equal( _st ? _st.location : null, "dream_vestibule", "L'objet déposé devrait être au Vestibule" );
        // hors encombrement : le total porté ne change pas (la potion était au sac, elle y comptait 0,1)
        let _stuffs = CONTROLLER.Character.current_character.getStuffs();
        TEST.ASSERT.equal( _stuffs.getBulkTotal( STUFF.CARRIED_LOCATIONS ), 0, "Le Vestibule ne pèse pas dans l'encombrement porté" );
        // le journal trace le déplacement
        let _journal = _stuffs.getJournalEntries();
        TEST.ASSERT.equal( _journal[ _journal.length - 1 ].label, "Déplacé : Potion de guérison mineure → Vestibule des songes", "Journal du déplacement, obtenu : [" + _journal[ _journal.length - 1 ].label + "]" );
        // la puce compte 1
        let _chip = TEST_vestibulePane().querySelector( ".stuffs-location-filter[data-location='dream_vestibule']" );
        TEST.ASSERT.ok( _chip.textContent.indexOf( "(1)" ) !== -1, "La puce compte 1 entrée, obtenu : " + _chip.textContent );
    } );
} );

TEST.RUNNER.register( "[VESTIBULE] verrouillage : non magique reste (refus + feedback), magique a droit de passage", function () {

    TEST.RESET.sheet();

    return TEST.clickTab( ".character-sheet-windows", CHARACTER.StuffsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        // la potion est MAGIQUE (trait « Magique ») : on prend un vrai objet
        // non magique avec un prix pour le verrouillage
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "other", "param__stuff__value": "Acte d'authenticité" } );
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "weapon", "param__stuff__value": "Dague (Puissance d'arme +1)" } );
        return TEST.wait();
    } ).then( function () {
        // les deux au Vestibule
        CONTROLLER.Character.doActionAfter( "event__stuff__set_location", { "param__stuff__kind": "other", "param__stuff__value": "Acte d'authenticité", "param__stuff__serial": "", "param__stuff__location": "dream_vestibule" } );
        CONTROLLER.Character.doActionAfter( "event__stuff__set_location", { "param__stuff__kind": "weapon", "param__stuff__value": "Dague (Puissance d'arme +1)", "param__stuff__serial": "", "param__stuff__location": "dream_vestibule" } );
        return TEST.wait();
    } ).then( function () {
        // tentative de sortie de l'acte (non magique) : refusée
        CONTROLLER.Character.doActionAfter( "event__stuff__set_location", { "param__stuff__kind": "other", "param__stuff__value": "Acte d'authenticité", "param__stuff__serial": "", "param__stuff__location": "backpack" } );
        return TEST.wait();
    } ).then( function () {
        let _st = TEST_vestibuleStuff( "Acte d'authenticité" );
        TEST.ASSERT.equal( _st ? _st.location : null, "dream_vestibule", "La'acte non magique RESTE au Vestibule (sortie refusée)" );
        let _err = TEST_vestibulePane().querySelector( ".stuffs-add-error" );
        TEST.ASSERT.notNull( _err, "Le refus devrait s'afficher en feedback" );
        TEST.ASSERT.ok( _err && _err.textContent.indexOf( "droit de passage" ) !== -1, "Le message explique le droit de passage des magiques, obtenu : " + ( _err && _err.textContent ) );
        // équiper l'acte depuis le Vestibule : refusé aussi
        CONTROLLER.Character.doActionAfter( "event__stuff__equip", { "param__stuff__kind": "other", "param__stuff__value": "Acte d'authenticité", "param__stuff__serial": "" } );
        return TEST.wait();
    } ).then( function () {
        let _st = TEST_vestibuleStuff( "Acte d'authenticité" );
        TEST.ASSERT.equal( _st ? _st.location : null, "dream_vestibule", "Équiper un non magique du Vestibule est refusé" );
        // la dague magique a droit de passage : sortie + équipement libres
        CONTROLLER.Character.doActionAfter( "event__stuff__set_location", { "param__stuff__kind": "weapon", "param__stuff__value": "Dague (Puissance d'arme +1)", "param__stuff__serial": "", "param__stuff__location": "equipped" } );
        return TEST.wait();
    } ).then( function () {
        let _st = TEST_vestibuleStuff( "Dague (Puissance d'arme +1)" );
        TEST.ASSERT.equal( _st ? _st.location : null, "equipped", "L'objet magique peut sortir du Vestibule et être équipé (droit de passage)" );
        // la suppression reste possible même au Vestibule
        CONTROLLER.Character.doActionAfter( "event__stuff__set_location", { "param__stuff__kind": "other", "param__stuff__value": "Acte d'authenticité", "param__stuff__serial": "", "param__stuff__location": "dream_vestibule" } );
        CONTROLLER.Character.doActionAfter( "event__stuff__remove", { "param__stuff__kind": "other", "param__stuff__value": "Acte d'authenticité", "param__stuff__serial": "" } );
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.isNull( TEST_vestibuleStuff( "Acte d'authenticité" ), "La suppression d'un objet du Vestibule reste possible" );
        // on remet l'acte pour le test suivant
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "other", "param__stuff__value": "Acte d'authenticité" } );
        CONTROLLER.Character.doActionAfter( "event__stuff__set_location", { "param__stuff__kind": "other", "param__stuff__value": "Acte d'authenticité", "param__stuff__serial": "", "param__stuff__location": "dream_vestibule" } );
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.equal( TEST_vestibuleStuff( "Acte d'authenticité" ).location, "dream_vestibule", "Pré-condition test suivant : acte au Vestibule" );
    } );
} );

TEST.RUNNER.register( "[VESTIBULE] Fin du rêve : conversion en argent dans la bourse du Vestibule, retraits + journaux des deux côtés", function () {

    TEST.RESET.sheet();

    return TEST.clickTab( ".character-sheet-windows", CHARACTER.StuffsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "other", "param__stuff__value": "Acte d'authenticité" } );
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "weapon", "param__stuff__value": "Dague (Puissance d'arme +1)" } );
        return TEST.wait();
    } ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__stuff__set_location", { "param__stuff__kind": "other", "param__stuff__value": "Acte d'authenticité", "param__stuff__serial": "", "param__stuff__location": "dream_vestibule" } );
        CONTROLLER.Character.doActionAfter( "event__stuff__set_location", { "param__stuff__kind": "weapon", "param__stuff__value": "Dague (Puissance d'arme +1)", "param__stuff__serial": "", "param__stuff__location": "dream_vestibule" } );
        return TEST.wait();
    } ).then( function () {
        let _pane   = TEST_vestibulePane();
        let _btn    = _pane.querySelector( ".stuffs-section[data-location='dream_vestibule'] .stuffs-dream-end" );
        TEST.ASSERT.notNull( _btn, "Bouton Fin du rêve présent" );
        TEST.ASSERT.equal( _btn ? _btn.textContent : null, "🌙 Fin du rêve (1)", "Le bouton compte les non magiques (1 acte), obtenu : " + ( _btn && _btn.textContent ) );
        let _coins  = CONTROLLER.Character.current_character.getCoins();
        let _before = _coins.getAmount( "dream_vestibule", "pc" ) + 10 * _coins.getAmount( "dream_vestibule", "pa" ) + 100 * _coins.getAmount( "dream_vestibule", "po" ) + 1000 * _coins.getAmount( "dream_vestibule", "pp" );
        let _price  = STUFFS.priceToPc( STUFFS.getByName( "Acte d'authenticité" ) );
        TEST.ASSERT.ok( _price > 0, "L'acte a un prix scrapé, obtenu : " + _price );
        _btn.click();
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        // la potion est retirée, la dague magique reste
        TEST.ASSERT.isNull( TEST_vestibuleStuff( "Acte d'authenticité" ), "L'objet non magique est retiré à la Fin du rêve" );
        TEST.ASSERT.equal( TEST_vestibuleStuff( "Dague (Puissance d'arme +1)" ).location, "dream_vestibule", "L'objet magique RESTE au Vestibule" );
        // l'argent est arrivé dans la bourse du Vestibule
        let _coins  = _character.getCoins();
        let _after  = _coins.getAmount( "dream_vestibule", "pc" ) + 10 * _coins.getAmount( "dream_vestibule", "pa" ) + 100 * _coins.getAmount( "dream_vestibule", "po" ) + 1000 * _coins.getAmount( "dream_vestibule", "pp" );
        let _price  = STUFFS.priceToPc( STUFFS.getByName( "Acte d'authenticité" ) );
        TEST.ASSERT.equal( _after, _price, "La bourse du Vestibule a reçu le prix de la potion (" + _price + " pc), obtenu : " + _after );
        // feedback + bouton repasse à 0
        let _fb = TEST_vestibulePane().querySelector( ".stuffs-dream-feedback" );
        TEST.ASSERT.notNull( _fb, "Le retour Fin du rêve devrait s'afficher" );
        TEST.ASSERT.ok( _fb && _fb.textContent.indexOf( "1 objet" ) !== -1, "Le feedback compte la conversion, obtenu : " + ( _fb && _fb.textContent ) );
        let _btn = TEST_vestibulePane().querySelector( ".stuffs-section[data-location='dream_vestibule'] .stuffs-dream-end" );
        TEST.ASSERT.equal( _btn.textContent, "🌙 Fin du rêve (0)", "Plus rien à convertir après la Fin du rêve" );
        // journaux des deux côtés
        let _j_stuffs = _character.getStuffs().getJournalEntries();
        let _dream_line = null;
        _j_stuffs.forEach( function ( e ) { if ( e.action === "dream" ) { _dream_line = e; } } );
        TEST.ASSERT.notNull( _dream_line, "Journal équipement : ligne « Fin du rêve »" );
        TEST.ASSERT.ok( _dream_line && _dream_line.label.indexOf( "Acte d'authenticité" ) !== -1 && _dream_line.label.indexOf( "converti" ) !== -1, "La ligne cite l'objet converti, obtenu : " + ( _dream_line && _dream_line.label ) );
        let _j_coins = _character.getCoins().getJournalEntries();
        let _coin_line = null;
        _j_coins.forEach( function ( e ) { if ( ( e.label || "" ).indexOf( "Fin du rêve" ) !== -1 ) { _coin_line = e; } } );
        TEST.ASSERT.notNull( _coin_line, "Journal argent : ligne « Fin du rêve » dans la bourse du Vestibule" );
        TEST.ASSERT.equal( _coin_line ? _coin_line.location : null, "dream_vestibule", "La ligne d'argent porte le Vestibule" );
    } );
} );

TEST.RUNNER.register( "[VESTIBULE] monnaie : Vestibule → lieu réel refusé (message), Vestibule → Extérieur et Extérieur → Vestibule OK", function () {

    TEST.RESET.sheet();

    return TEST.clickTab( ".character-sheet-windows", CHARACTER.StuffsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _coins = CONTROLLER.Character.current_character.getCoins();
        // on crédite la bourse du Vestibule (gain depuis l'Extérieur : autorisé)
        let ok_in = _coins.applyOperation( "outside", "dream_vestibule", { "pp": 0, "po": 5, "pa": 0, "pc": 0 }, "test" );
        TEST.ASSERT.equal( ok_in, true, "Extérieur → Vestibule accepté (dépôt dans le monde des songes)" );
        TEST.ASSERT.equal( _coins.getAmount( "dream_vestibule", "po" ), 5, "La bourse du Vestibule a reçu 5 po" );
        // Vestibule → Bourse (lieu réel) : refusé avec le message du rêve
        let ok_move = _coins.applyOperation( "dream_vestibule", "equipped", { "pp": 0, "po": 1, "pa": 0, "pc": 0 }, "test" );
        TEST.ASSERT.equal( ok_move, false, "Vestibule → lieu réel refusé" );
        TEST.ASSERT.ok( ( _coins.getLastOperationError() || "" ).indexOf( "monde des songes" ) !== -1, "Le message de refus cite le monde des songes, obtenu : " + _coins.getLastOperationError() );
        TEST.ASSERT.equal( _coins.getAmount( "dream_vestibule", "po" ), 5, "Rien n'a bougé après le refus" );
        TEST.ASSERT.equal( _coins.getAmount( "equipped", "po" ), 0, "La Bourse n'a rien reçu" );
        // Vestibule → Extérieur : accepté (dépense dans le monde des songes)
        let ok_out = _coins.applyOperation( "dream_vestibule", "outside", { "pp": 0, "po": 2, "pa": 0, "pc": 0 }, "test" );
        TEST.ASSERT.equal( ok_out, true, "Vestibule → Extérieur accepté (dépense dans le monde des songes)" );
        TEST.ASSERT.equal( _coins.getAmount( "dream_vestibule", "po" ), 3, "Il reste 3 po au Vestibule" );
        // via le bus : le refus s'affiche dans la zone Argent
        CONTROLLER.Character.doActionAfter( "event__coins__operation", { "param__coins__from": "dream_vestibule", "param__coins__to": "backpack", "param__coins__po": 1, "param__coins__pp": 0, "param__coins__pa": 0, "param__coins__pc": 0 } );
        return TEST.wait();
    } ).then( function () {
        let _err = TEST_vestibulePane().querySelector( ".stuffs-coins-add-error" );
        TEST.ASSERT.notNull( _err, "Le refus Vestibule → Sac à dos s'affiche sous le titre Argent" );
        TEST.ASSERT.ok( _err && _err.textContent.indexOf( "monde des songes" ) !== -1, "Le message affiché est celui du rêve, obtenu : " + ( _err && _err.textContent ) );
    } );
} );

TEST.RUNNER.register( "[VESTIBULE] save → load : location dream_vestibule et bourse du Vestibule persistées", function () {

    TEST.RESET.sheet();

    return TEST.clickTab( ".character-sheet-windows", CHARACTER.StuffsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "other", "param__stuff__value": "Acte d'authenticité" } );
        CONTROLLER.Character.doActionAfter( "event__stuff__set_location", { "param__stuff__kind": "other", "param__stuff__value": "Acte d'authenticité", "param__stuff__serial": "", "param__stuff__location": "dream_vestibule" } );
        CONTROLLER.Character.doActionAfter( "event__coins__operation", { "param__coins__from": "outside", "param__coins__to": "dream_vestibule", "param__coins__po": 3, "param__coins__pp": 0, "param__coins__pa": 0, "param__coins__pc": 0 } );
        return TEST.wait();
    } ).then( function () {
        let _saved = CONTROLLER.Character.current_character.getDataToSave();
        TEST.ASSERT.ok( _saved.stuffs.some( function ( s ) { return s.location === "dream_vestibule"; } ), "Le save porte location=dream_vestibule" );
        TEST.ASSERT.equal( _saved.coins.amounts.dream_vestibule.po, 3, "Le save porte la bourse du Vestibule (3 po)" );
        let _reloaded = new CHARACTER.Current();
        _reloaded.updateData( _saved );
        let _st = null;
        let _stuffs = _reloaded.getStuffs();
        for ( let i = 0; i < _stuffs.getSize(); i++ ) {
            if ( _stuffs.getContent( i ).value === "Acte d'authenticité" ) { _st = _stuffs.getContent( i ); }
        }
        TEST.ASSERT.notNull( _st, "L'objet est relu" );
        TEST.ASSERT.equal( _st ? _st.location : null, "dream_vestibule", "La location Vestibule survit à la relecture" );
        TEST.ASSERT.equal( _reloaded.getCoins().getAmount( "dream_vestibule", "po" ), 3, "La bourse du Vestibule survit à la relecture" );
    } );
} );
