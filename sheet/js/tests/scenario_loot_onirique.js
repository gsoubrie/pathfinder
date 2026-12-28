"use strict";
/**
 * [LOOT ONIRIQUE] suite indépendante (RESET) : le trait de destination
 * « onirique » posé sur un template de loot admin marque le loot à la prise
 * (règle 2026-12-26 : les OBJETS partent au sac à dos marqués oniriques,
 * l'ARGENT dans la bourse du Vestibule des songes) :
 *  1. Le trait traverse le moteur : rollTemplate / buildLootEntry portent
 *     destination="onirique", LOOT.destinationLocation le mappe au Vestibule.
 *  2. Prise d'une ligne onirique : l'objet atterrit au SAC À DOS avec le flag
 *     dream_origin (pas au Vestibule), le journal « Fouille » cite le marqueur
 *     onirique, la carte loot porte le badge 🌙.
 *  3. Prise des monnaies oniriques : l'argent va dans la bourse du Vestibule
 *     (pas la Bourse), journal argent côté Vestibule.
 *  4. Un loot SANS destination reste sur le comportement normal (sac / bourse).
 *  5. Save → load : la destination de l'entrée loot est relue.
 */

function TEST_oniricLootEntry() {
    return {
        "uuid"        : "loot__onir1",
        "name"        : "Coffre du rêve",
        "destination" : "onirique",
        "lines"       : [ { "item": "Acte d'authenticité", "qty": 1, "qty_total": 1, "kind": "other" } ],
        "coins"       : { "pp": 0, "po": 2, "pa": 0, "pc": 0 },
        "coins_total" : { "pp": 0, "po": 2, "pa": 0, "pc": 0 },
        "note"        : "",
        "rolls"       : [],
        "found"       : false
    };
}

function TEST_oniricInject( entry ) {
    let _character = CONTROLLER.Character.current_character;
    _character.getLoot().updateData( [ entry ] );
    _character.doActionAfter( "event__loot__reloaded", { "param__loot__status": "ok", "param__loot__count": 1, "param__loot__kept": 0 } );
}

TEST.RUNNER.register( "[LOOT ONIRIQUE] le trait est posé au TIRAGE : buildLootEntry(destination) + mapping", function () {
    TEST.ASSERT.equal( LOOT.destinationLocation( "onirique" ), "dream_vestibule", "onirique → dream_vestibule" );
    TEST.ASSERT.equal( LOOT.destinationLocation( "" ), null, "pas de destination → null (inventaire normal)" );
    // le template lui-même ne porte PAS de destination (réutilisable réel/rêve)
    let _tpl = { "name": "Coffre du rêve", "lines": [ { "text": "Acte d'authenticité" } ], "coins": { "po": 2 }, "note": "" };
    let _rolled = LOOT.rollTemplate( _tpl );
    TEST.ASSERT.ok( !( "destination" in _rolled ), "rollTemplate ne met pas de destination (le template n'en a pas)" );
    // c'est le tirage (admin) qui la stamppe sur l'entrée envoyée
    let _entry = LOOT.buildLootEntry( _rolled, "Coffre du rêve", [ "onirique" ] );
    TEST.ASSERT.equal( JSON.stringify( _entry.traits ), JSON.stringify( [ "onirique" ] ), "buildLootEntry porte la liste de traits posée au tirage, obtenu : " + JSON.stringify( _entry.traits ) );
    TEST.ASSERT.equal( _entry.destination, "onirique", "La destination dérivée (compat) est posée, obtenu : " + JSON.stringify( _entry.destination ) );
    // compat : un string seul est accepté
    TEST.ASSERT.equal( JSON.stringify( LOOT.buildLootEntry( _rolled, "", "onirique" ).traits ), JSON.stringify( [ "onirique" ] ), "Un trait seul en string est normalisé en liste" );
    // tirage sans trait = destination vide
    let _plain = LOOT.buildLootEntry( LOOT.rollTemplate( { "name": "Gobelin", "lines": [ { "text": "Dague" } ], "coins": {}, "note": "" } ), "", "" );
    TEST.ASSERT.equal( _plain.destination, "", "Tirage sans trait = destination vide" );
} );

TEST.RUNNER.register( "[LOOT ONIRIQUE] prise d'une ligne onirique = objet au sac à dos marqué onirique + badge 🌙 + journal", function () {

    TEST.RESET.sheet();

    return TEST.clickTab( ".character-sheet-windows", CHARACTER.NotificationsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        TEST_oniricInject( TEST_oniricLootEntry() );
        return TEST.wait();
    } ).then( function () {
        // trait affiché comme un trait normal sur la carte : juste « onirique »
        let _card = document.querySelector( ".notes-loot-card[data-uuid='loot__onir1']" );
        TEST.ASSERT.notNull( _card, "La carte de loot est rendue" );
        let _dest = _card ? _card.querySelector( ".notes-loot-card-dest" ) : null;
        TEST.ASSERT.notNull( _dest, "La carte porte le trait" );
        TEST.ASSERT.equal( _dest ? _dest.textContent : null, "onirique", "Le trait s'affiche juste « onirique » (pas de label long ni d'emoji), obtenu : " + ( _dest && _dest.textContent ) );
        // prise de la ligne (hors ligne)
        CONTROLLER.Character.current_character.doActionAfter( "event__loot__take_line", { "param__loot__uuid": "loot__onir1", "param__loot__line": "0", "param__loot__qty": "1" } );
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        let _st = _character.getStuffs().getStuffByAddress( "other", "Acte d'authenticité", null );
        TEST.ASSERT.notNull( _st, "L'objet pris existe" );
        TEST.ASSERT.equal( _st ? _st.location : null, "backpack", "La ligne onirique atterrit au sac à dos (pas au Vestibule)" );
        TEST.ASSERT.ok( _st && _st.isDreamOrigin(), "L'objet pris porte le flag dream_origin (trait onirique)" );
        let _journal = _character.getStuffs().getJournalEntries();
        let _line = _journal.filter( function ( e ) { return e.action === "loot"; } )[ 0 ];
        TEST.ASSERT.ok( _line && _line.label.indexOf( "(onirique)" ) !== -1, "Le journal Fouille cite le marqueur onirique, obtenu : [" + ( _line && _line.label ) + "]" );
    } );
} );

TEST.RUNNER.register( "[LOOT ONIRIQUE] prise des monnaies oniriques = bourse du Vestibule + journal argent", function () {

    TEST.RESET.sheet();

    return TEST.clickTab( ".character-sheet-windows", CHARACTER.NotificationsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        TEST_oniricInject( TEST_oniricLootEntry() );
        return TEST.wait();
    } ).then( function () {
        CONTROLLER.Character.current_character.doActionAfter( "event__loot__take_line", { "param__loot__uuid": "loot__onir1", "param__loot__line": "coins", "param__loot__qty": "0", "param__loot__coins": { "pp": 0, "po": 2, "pa": 0, "pc": 0 } } );
        return TEST.wait();
    } ).then( function () {
        let _coins = CONTROLLER.Character.current_character.getCoins();
        TEST.ASSERT.equal( _coins.getAmount( "dream_vestibule", "po" ), 2, "Les monnaies oniriques vont dans la bourse du Vestibule" );
        TEST.ASSERT.equal( _coins.getAmount( "equipped", "po" ), 0, "La Bourse (équipé) n'a rien reçu" );
        let _j_coins = _coins.getJournalEntries();
        let _line = null;
        _j_coins.forEach( function ( e ) { if ( ( e.label || "" ).indexOf( "Fouille" ) !== -1 ) { _line = e; } } );
        TEST.ASSERT.notNull( _line, "Journal argent : ligne Fouille" );
        TEST.ASSERT.equal( _line ? _line.location : null, "dream_vestibule", "La ligne d'argent porte le Vestibule" );
        TEST.ASSERT.ok( _line && _line.label.indexOf( "onirique" ) !== -1, "Le libellé mentionne onirique, obtenu : [" + ( _line && _line.label ) + "]" );
    } );
} );

TEST.RUNNER.register( "[LOOT ONIRIQUE] loot normal inchangé + save → load conserve la destination", function () {

    TEST.RESET.sheet();

    return TEST.clickTab( ".character-sheet-windows", CHARACTER.NotificationsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _normal = TEST_oniricLootEntry();
        _normal.uuid        = "loot__normal1";
        _normal.destination = "";
        TEST_oniricInject( _normal );
        return TEST.wait();
    } ).then( function () {
        CONTROLLER.Character.current_character.doActionAfter( "event__loot__take_line", { "param__loot__uuid": "loot__normal1", "param__loot__line": "0", "param__loot__qty": "1" } );
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        let _st = _character.getStuffs().getStuffByAddress( "other", "Acte d'authenticité", null );
        TEST.ASSERT.equal( _st ? _st.location : null, "backpack", "Sans trait, le loot va au sac à dos (comportement normal)" );
        TEST.ASSERT.notOk( _st && _st.isDreamOrigin(), "Sans trait et hors rêve, l'objet ne porte PAS le flag onirique" );
        // save → load : la destination de l'entrée loot est relue
        TEST_oniricInject( TEST_oniricLootEntry() );
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        let _saved     = _character.getDataToSave();
        let _loot_saved = (_saved.loot || []).filter( function ( l ) { return l.uuid === "loot__onir1"; } )[ 0 ];
        TEST.ASSERT.equal( _loot_saved ? _loot_saved.destination : null, "onirique", "Le save de l'entrée loot porte la destination" );
        let _reloaded = new CHARACTER.Current();
        _reloaded.updateData( _saved );
        let _entry = _reloaded.getLoot().getContentByUUID( "loot__onir1" );
        TEST.ASSERT.notNull( _entry, "L'entrée loot est relue" );
        TEST.ASSERT.equal( _entry ? _entry.getDestination() : null, "onirique", "La destination survit à la relecture" );
        TEST.ASSERT.equal( _entry ? _entry.getDestinationLocation() : null, "dream_vestibule", "Le mapping destination → location est relu" );
    } );
} );
