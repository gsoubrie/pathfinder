"use strict";
/**
 * [SAVE FIRESTORE] suite indépendante (RESET) : la persistance distante.
 * REMOTE.Save est stubé en mémoire (pas de réseau en test, pas de save
 * local chargé dans tests.html : les fixtures sont construites ici) :
 * 1. save() pousse le getDataToSave sur Firestore avec l'uuid ET le owner
 *    (uid du compte connecté — règles Firestore par propriétaire).
 * 2. init(uuid) démarre depuis la donnée remote quand elle existe.
 * 3. init(uuid) sans donnée remote retombe sur le save local (script injecté).
 * Les méthodes originales de REMOTE.Save sont restaurées en fin de test.
 */

// Stub en mémoire de REMOTE.Save (auth + écriture) ; retourne la restauration
function TEST_stubRemoteSave( store, user, claims_store ) {
    claims_store = claims_store || {};
    let _orig = {
        "isConfigured"   : REMOTE.Save.isConfigured,
        "whenAuth"       : REMOTE.Save.whenAuth,
        "push"           : REMOTE.Save.push,
        "_pushAs"        : REMOTE.Save._pushAs,
        "fetch"          : REMOTE.Save.fetch,
        "fetchDoc"       : REMOTE.Save.fetchDoc,
        "askLogin"       : REMOTE.Save.askLogin,
        "askAccess"      : REMOTE.Save.askAccess,
        "pushSilent"     : REMOTE.Save.pushSilent,
        "claimLootLine"  : REMOTE.Save.claimLootLine,
        "fetchLootClaims": REMOTE.Save.fetchLootClaims,
        "createIdentifyRequest": REMOTE.Save.createIdentifyRequest
    };
    let _orig_user = REMOTE.Save.user;
    REMOTE.Save.user = user;
    REMOTE.Save.isConfigured = function () { return true; };
    REMOTE.Save.whenAuth     = function () { return Promise.resolve( user ); };
    REMOTE.Save._pushAs      = function ( u, uuid, data, name ) {
        REMOTE.Save.__remote_order.push( "push" );
        let _created  = !store[ uuid ];
        store[ uuid ] = { "save": data, "name": name, "owner": u.uid };
        return Promise.resolve( { "ok": true, "created": _created } );
    };
    REMOTE.Save.push         = function ( uuid, data, name ) {
        return REMOTE.Save.whenAuth().then( function ( u ) {
            if ( !u ) { return false; }
            return REMOTE.Save._pushAs( u, uuid, data, name );
        } );
    };
    REMOTE.Save.fetch        = function ( uuid ) {
        return REMOTE.Save.fetchDoc( uuid ).then( function ( doc ) { return doc ? doc.save : null; } );
    };
    REMOTE.Save.fetchDoc     = function ( uuid ) {
        return REMOTE.Save.whenAuth().then( function ( u ) {
            if ( !u || !store[ uuid ] ) { return null; }
            return { "save": store[ uuid ].save, "name": store[ uuid ].name, "owner": store[ uuid ].owner, "members": store[ uuid ].members || [] };
        } );
    };
    REMOTE.Save.askLogin     = function ( on_done ) { on_done( user ); };
    REMOTE.Save.askAccess    = function ( uuid, doc, on_done ) { if ( on_done ) { on_done( "local" ); } };
    // Stub de la transaction de claim loot : même logique sur claims_store
    // (un doc par loot uuid), un seul gagnant comme runTransaction
    REMOTE.Save.claimLootLine = function ( loot_uuid, line_key, qty, coins_amount, totals, name ) {
        REMOTE.Save.__claim_calls.push( { "loot": loot_uuid, "line": line_key, "qty": qty } );
        let doc = claims_store[ loot_uuid ];
        if ( !doc ) {
            doc = { "totals": totals, "claims": {} };
            claims_store[ loot_uuid ] = doc;
        }
        let claims = doc.claims[ line_key ] || [];
        if ( line_key === "coins" ) {
            for ( let c = 0, _size_c = LOOT.COIN_KEYS.length; c < _size_c; c++ ) {
                let ck = LOOT.COIN_KEYS[ c ];
                let taken = 0;
                for ( let i = 0, _size_i = claims.length; i < _size_i; i++ ) { taken += ( claims[ i ].coins && claims[ i ].coins[ ck ] ) || 0; }
                let remaining = ( ( doc.totals.coins || {} )[ ck ] || 0 ) - taken;
                if ( ( coins_amount[ ck ] || 0 ) > remaining ) {
                    return Promise.resolve( { "ok": false, "by": claims.map( function ( x ) { return x.name; } ), "remaining_coins": remaining, "coin": ck, "claims_doc": doc } );
                }
            }
            claims.push( { "uid": user.uid, "name": name, "coins": coins_amount } );
            doc.claims[ line_key ] = claims;
            return Promise.resolve( { "ok": true, "claims_doc": doc } );
        }
        let total = doc.totals[ line_key ] || 0;
        let taken_qty = 0;
        for ( let i = 0, _size_i = claims.length; i < _size_i; i++ ) { taken_qty += claims[ i ].qty || 0; }
        let remaining_qty = total - taken_qty;
        if ( qty > remaining_qty ) {
            return Promise.resolve( { "ok": false, "by": claims.map( function ( x ) { return x.name; } ), "remaining": remaining_qty, "claims_doc": doc } );
        }
        claims.push( { "uid": user.uid, "name": name, "qty": qty } );
        doc.claims[ line_key ] = claims;
        return Promise.resolve( { "ok": true, "claims_doc": doc });
    };
    REMOTE.Save.__claim_calls    = [];
    REMOTE.Save.__remote_order   = [];
    REMOTE.Save.__silent_pushes  = [];
    // Stub du push silencieux (auto-save) : enregistrée en mémoire, délègue
    // à _pushAs stubbé si un utilisateur est connecté (jamais askLogin)
    REMOTE.Save.pushSilent = function ( uuid, data, name ) {
        REMOTE.Save.__silent_pushes.push( { "uuid": uuid, "data": data, "name": name } );
        return REMOTE.Save.whenAuth().then( function ( u ) {
            if ( !u ) { return false; }
            return REMOTE.Save._pushAs( u, uuid, data, name );
        } );
    };
    REMOTE.Save.fetchLootClaims  = function ( loot_uuid ) {
        return Promise.resolve( claims_store[ loot_uuid ] || null );
    };
    // Stub des demandes d'identification : enregistrées en mémoire
    REMOTE.Save.__identify_calls = [];
    REMOTE.Save.createIdentifyRequest = function ( character_uuid, character_name, stuff_uuid, item_label, user, identify ) {
        REMOTE.Save.__remote_order.push( "identify" );
        REMOTE.Save.__identify_calls.push( {
            "character"      : character_uuid,
            "character_name" : character_name,
            "stuff_uuid"     : stuff_uuid,
            "item"           : item_label,
            "uid"            : user ? user.uid : null,
            "tradition"      : identify ? identify.tradition : null,
            "tradition_label": identify ? identify.tradition_label : null,
            "skill_label"    : identify ? identify.skill_label : null,
            "rank"           : identify ? identify.rank : null
        } );
        return Promise.resolve( true );
    };
    return function () {
        REMOTE.Save.isConfigured    = _orig.isConfigured;
        REMOTE.Save.whenAuth        = _orig.whenAuth;
        REMOTE.Save.push            = _orig.push;
        REMOTE.Save._pushAs         = _orig._pushAs;
        REMOTE.Save.fetch           = _orig.fetch;
        REMOTE.Save.fetchDoc        = _orig.fetchDoc;
        REMOTE.Save.askLogin        = _orig.askLogin;
        REMOTE.Save.askAccess       = _orig.askAccess;
        REMOTE.Save.pushSilent      = _orig.pushSilent;
        REMOTE.Save.claimLootLine   = _orig.claimLootLine;
        REMOTE.Save.fetchLootClaims = _orig.fetchLootClaims;
        REMOTE.Save.createIdentifyRequest = _orig.createIdentifyRequest;
        REMOTE.Save.user            = _orig_user;
        delete REMOTE.Save.__claim_calls;
        delete REMOTE.Save.__identify_calls;
        delete REMOTE.Save.__remote_order;
        delete REMOTE.Save.__silent_pushes;
    };
}

// Fixture save minimale mais bootable (mêmes clés que les vrais fichiers)
function TEST_fixtureSave( uuid, race_name ) {
    return {
        "uuid"  : uuid,
        "player": "Test",
        "name"  : uuid,
        "race"  : { "value": race_name, "body_size": "M", "legacy": "Aucun" }
    };
}

TEST.RUNNER.register( "[SAVE FIRESTORE] save() pousse le save sur Firestore avec l'uuid ET le owner (uid)", function () {
    let _store    = {};
    let _restore  = TEST_stubRemoteSave( _store, { "uid": "test-uid" } );
    TEST.RESET.sheet();
    let _uuid     = CONTROLLER.Character.current_character.getUUID();
    CONTROLLER.Character.save();
    return TEST.withCleanup( TEST.wait().then( function () {
        TEST.ASSERT.notNull( _store[ _uuid ], "Le save devrait être poussé avec l'uuid " + _uuid + ", clés reçues : " + JSON.stringify( Object.keys( _store ) ) );
        if ( _store[ _uuid ] ) {
            TEST.ASSERT.deepEqual( _store[ _uuid ].save, CONTROLLER.Character.current_character.getDataToSave(), "Le contenu poussé devrait être le getDataToSave du personnage" );
            TEST.ASSERT.equal( _store[ _uuid ].owner, "test-uid", "Le document devrait porter le owner = uid du compte connecté, obtenu : " + _store[ _uuid ].owner );
        }
    } ), function () { _restore(); TEST.RESET.sheet(); } );
} );

TEST.RUNNER.register( "[SAVE FIRESTORE] init(uuid) démarre depuis la donnée remote quand elle existe", function () {
    let _store    = {};
    let _restore  = TEST_stubRemoteSave( _store, { "uid": "test-uid" } );
    _store[ "remote_test_perso" ] = { "save": TEST_fixtureSave( "remote_test_perso", "Elfe" ), "name": "Remote Test", "owner": "test-uid" };
    TEST.RESET.sheet();
    CONTROLLER.Character.init( "remote_test_perso" );
    return TEST.withCleanup( TEST.wait( 200 ).then( function () {
        TEST.ASSERT.equal( CONTROLLER.Character.current_character.getUUID(), "remote_test_perso", "L'uuid du personnage booté devrait être celui demandé, obtenu : " + CONTROLLER.Character.current_character.getUUID() );
        TEST.ASSERT.equal( CONTROLLER.Character.remote_access, "owner", "Le niveau d'accès devrait être owner, obtenu : " + CONTROLLER.Character.remote_access );
        TEST.ASSERT.equal( CONTROLLER.Character.current_character.getRace().getValue(), "Elfe", "La race devrait venir du save remote (fixture Elfe), obtenu : " + CONTROLLER.Character.current_character.getRace().getValue() );
    } ), function () { _restore(); TEST.RESET.sheet(); } );
} );

TEST.RUNNER.register( "[SAVE FIRESTORE] whenAuth résout quand l'état auth est déjà connu à null (feuille vide sans ?id=)", function () {
    // Sur une feuille vide (pas de ?id=), _ensure n'est lancé qu'au premier
    // 💾 : onAuthStateChanged a déjà tiré (user null, auth_known) AVANT le
    // premier whenAuth() — sans le flag, le listener poussé ne serait jamais
    // rappelé et la promesse resterait bloquée (sauvegarde morte, rien ne
    // se passe au Valider)
    let _orig_ready = REMOTE.Save.ready;
    let _orig_known = REMOTE.Save.auth_known;
    let _orig_user  = REMOTE.Save.user;
    REMOTE.Save.ready      = true;
    REMOTE.Save.auth_known = true;
    REMOTE.Save.user       = null;
    let _resolved          = "unset";
    let _promise           = REMOTE.Save.whenAuth().then( function ( u ) { _resolved = ( u === null ? "null" : "user" ); } );
    let _timeout           = new Promise( function ( resolve ) { setTimeout( function () { resolve( "timeout" ); }, 500 ); } );
    return TEST.withCleanup( Promise.race( [ _promise.then( function () { return "resolved"; } ), _timeout ] ).then( function ( race ) {
        TEST.ASSERT.equal( race, "resolved", "whenAuth() devrait se résoudre même quand l'état auth est déjà connu à null, obtenu : " + race );
        TEST.ASSERT.equal( _resolved, "null", "L'utilisateur résolu devrait être null (pas connecté), obtenu : " + _resolved );
    } ), function () {
        REMOTE.Save.ready      = _orig_ready;
        REMOTE.Save.auth_known = _orig_known;
        REMOTE.Save.user       = _orig_user;
    } );
} );

TEST.RUNNER.register( "[SAVE FIRESTORE] init(uuid) sans donnée remote retombe sur le save local", function () {
    let _store    = {};
    let _restore  = TEST_stubRemoteSave( _store, { "uid": "test-uid" } );
    // Un save local existe : injecté comme balise script (mécanisme réel des
    // fichiers sheet/save/*.js chargés par index.html)
    let _script   = document.createElement( "script" );
    _script.textContent = "let local_test_perso = " + JSON.stringify( TEST_fixtureSave( "local_test_perso", "Nain" ) ) + ";";
    document.head.appendChild( _script );
    TEST.RESET.sheet();
    CONTROLLER.Character.init( "local_test_perso" );
    return TEST.withCleanup( TEST.wait( 200 ).then( function () {
        TEST.ASSERT.equal( CONTROLLER.Character.current_character.getUUID(), "local_test_perso", "Sans remote, l'uuid local devrait être repris, obtenu : " + CONTROLLER.Character.current_character.getUUID() );
        TEST.ASSERT.equal( CONTROLLER.Character.remote_access, "local", "Sans doc distant, le niveau d'accès devrait être local, obtenu : " + CONTROLLER.Character.remote_access );
        TEST.ASSERT.equal( CONTROLLER.Character.current_character.getRace().getValue(), "Nain", "Sans remote, la race devrait venir du script local (fixture Nain), obtenu : " + CONTROLLER.Character.current_character.getRace().getValue() );
    } ), function () { _restore(); TEST.RESET.sheet(); } );
} );

TEST.RUNNER.register( "[SAVE FIRESTORE] méthodes loot/identify présentes et sûres sans SDK (hors ligne)", function () {
    // Sans les CDN Firebase (tests.html), isConfigured() est false : les
    // méthodes doivent exister ET résoudre sans appeler le réseau (sinon
    // crash en prod quand le SDK est chargé — régression fetchLootClaims)
    TEST.ASSERT.equal( typeof REMOTE.Save.fetchLootClaims, "function", "REMOTE.Save.fetchLootClaims devrait exister" );
    TEST.ASSERT.equal( typeof REMOTE.Save.claimLootLine, "function", "REMOTE.Save.claimLootLine devrait exister" );
    TEST.ASSERT.equal( typeof REMOTE.Save.createIdentifyRequest, "function", "REMOTE.Save.createIdentifyRequest devrait exister" );
    TEST.ASSERT.equal( REMOTE.Save.isConfigured(), false, "Pas de SDK en test : isConfigured() false" );
    return Promise.all( [
        REMOTE.Save.fetchLootClaims( "loot__test" ).then( function ( doc ) {
            TEST.ASSERT.isNull( doc, "fetchLootClaims hors ligne devrait résoudre null" );
        } ),
        REMOTE.Save.claimLootLine( "loot__test", "0", 1, null, { "0": 1, "coins": {} }, "Test" ).then( function ( res ) {
            TEST.ASSERT.ok( res && res.ok === true, "claimLootLine hors ligne devrait résoudre ok (prise locale), obtenu : " + JSON.stringify( res ) );
        } ),
        REMOTE.Save.createIdentifyRequest( "uuid", "Nom", "weapon__X", "X", { "uid": "u" } ).then( function ( ok ) {
            TEST.ASSERT.equal( ok, false, "createIdentifyRequest hors ligne devrait résoudre false" );
        } )
    ] );
} );

TEST.RUNNER.register( "[SAVE FIRESTORE] _docIdVariants : variantes de casse de l'uuid (dédupliquées)", function () {
    TEST.ASSERT.deepEqual( REMOTE.Save._docIdVariants( "arkus" ),  [ "arkus", "Arkus" ], "variantes de \"arkus\"" );
    TEST.ASSERT.deepEqual( REMOTE.Save._docIdVariants( "Arkus" ),  [ "Arkus", "arkus" ], "variantes de \"Arkus\" (dédup)" );
    TEST.ASSERT.deepEqual( REMOTE.Save._docIdVariants( "ARKUS" ),  [ "ARKUS", "arkus", "Arkus" ], "variantes de \"ARKUS\"" );
    TEST.ASSERT.deepEqual( REMOTE.Save._docIdVariants( "Soleane_U96d97e9044c5e75d60e7a02e00543f7d" ), [ "Soleane_U96d97e9044c5e75d60e7a02e00543f7d", "soleane_u96d97e9044c5e75d60e7a02e00543f7d", "Soleane_u96d97e9044c5e75d60e7a02e00543f7d" ], "variantes d'un uuid mixte" );
    return Promise.resolve();
} );

TEST.RUNNER.register( "[SAVE FIRESTORE] init avec uuid en casse différente (?id=casetest, doc \"CaseTest\") = boot remote owner via la canonicalisation", function () {
    let _store    = {};
    let _restore  = TEST_stubRemoteSave( _store, { "uid": "test-uid" } );
    _store[ "CaseTest" ] = { "save": TEST_fixtureSave( "CaseTest", "Elfe" ), "name": "Case Test", "owner": "test-uid" };
    // Balise script fictive : getExistingUUID canonicalise via l'attribut src (?id=casetest -> "CaseTest")
    let _script   = document.createElement( "script" );
    _script.setAttribute( "src", "./sheet/save/CaseTest.js" );
    document.head.appendChild( _script );
    TEST.RESET.sheet();
    CONTROLLER.Character.init( "casetest" );
    return TEST.withCleanup( TEST.wait( 200 ).then( function () {
        TEST.ASSERT.equal( CONTROLLER.Character.current_uuid, "CaseTest", "L'uuid canonique devrait être \"CaseTest\", obtenu : " + CONTROLLER.Character.current_uuid );
        TEST.ASSERT.equal( CONTROLLER.Character.remote_access, "owner", "Le doc remote \"CaseTest\" devrait être trouvé malgré la casse de l'URL, accès : " + CONTROLLER.Character.remote_access );
        TEST.ASSERT.equal( CONTROLLER.Character.current_character.getUUID(), "CaseTest", "Le personnage booté devrait porter l'uuid canonique, obtenu : " + CONTROLLER.Character.current_character.getUUID() );
        TEST.ASSERT.equal( CONTROLLER.Character.current_character.getRace().getValue(), "Elfe", "La race devrait venir du save remote (fixture Elfe), obtenue : " + CONTROLLER.Character.current_character.getRace().getValue() );
    } ), function () { _restore(); _script.remove(); TEST.RESET.sheet(); } );
} );

TEST.RUNNER.register( "[SAVE FIRESTORE] création d'un doc (feuille sans ?id=) = ?id=<uuid> posé dans l'URL au save", function () {
    let _store    = {};
    let _restore  = TEST_stubRemoteSave( _store, { "uid": "test-uid" } );
    TEST.RESET.sheet();
    let _uuid     = CONTROLLER.Character.current_character.getUUID();
    TEST.ASSERT.isNull( new URLSearchParams( location.search ).get( "id" ), "Pre-condition : pas de ?id= dans l'URL, obtenu : " + new URLSearchParams( location.search ).get( "id" ) );
    CONTROLLER.Character.save( "base", null );
    return TEST.withCleanup( TEST.wait().then( function () {
        TEST.ASSERT.ok( _store[ _uuid ], "Le doc devrait avoir été créé dans le store avec l'uuid " + _uuid );
        TEST.ASSERT.equal( new URLSearchParams( location.search ).get( "id" ), _uuid, "Après création Firestore, l'URL devrait porter ?id=<uuid> (un rechargement retombe sur ce perso), obtenu : " + new URLSearchParams( location.search ).get( "id" ) );
        let _before = location.search;
        CONTROLLER.Character.save( "base", null );
        return TEST.wait().then( function () {
            TEST.ASSERT.equal( location.search, _before, "Second save (doc existant, created=false) : l'URL ne bouge pas, obtenue : " + location.search );
        } );
    } ), function () {
        history.replaceState( null, "", location.pathname );
        _restore();
        TEST.RESET.sheet();
    } );
} );
