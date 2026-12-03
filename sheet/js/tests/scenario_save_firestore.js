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
function TEST_stubRemoteSave( store, user ) {
    let _orig = {
        "isConfigured": REMOTE.Save.isConfigured,
        "whenAuth"    : REMOTE.Save.whenAuth,
        "push"        : REMOTE.Save.push,
        "_pushAs"     : REMOTE.Save._pushAs,
        "fetch"       : REMOTE.Save.fetch,
        "fetchDoc"    : REMOTE.Save.fetchDoc,
        "askLogin"    : REMOTE.Save.askLogin,
        "askAccess"   : REMOTE.Save.askAccess
    };
    REMOTE.Save.isConfigured = function () { return true; };
    REMOTE.Save.whenAuth     = function () { return Promise.resolve( user ); };
    REMOTE.Save._pushAs      = function ( u, uuid, data, name ) {
        store[ uuid ] = { "save": data, "name": name, "owner": u.uid };
        return Promise.resolve( true );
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
    return function () {
        REMOTE.Save.isConfigured = _orig.isConfigured;
        REMOTE.Save.whenAuth     = _orig.whenAuth;
        REMOTE.Save.push         = _orig.push;
        REMOTE.Save._pushAs      = _orig._pushAs;
        REMOTE.Save.fetch        = _orig.fetch;
        REMOTE.Save.fetchDoc     = _orig.fetchDoc;
        REMOTE.Save.askLogin     = _orig.askLogin;
        REMOTE.Save.askAccess    = _orig.askAccess;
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
