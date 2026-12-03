"use strict";
/**
 * [PARTAGE] suite indépendante (RESET en tête) : le partage en écriture d'un
 * personnage Firestore entre plusieurs comptes. REMOTE.Save est stubé en
 * mémoire (store de documents { save, owner, members }, collection users,
 * demandes access_requests) :
 * 1. Boot propriétaire : remote_access = "owner", feuille bootée depuis le
 *    doc, bouton 💾 actif, pas de badge.
 * 2. Boot invité non membre : remote_access = "readonly", overlay de demande
 *    d'accès ouvert (askAccess), bouton 💾 désactivé + badge « Lecture seule »,
 *    💾 ne rouvre pas la popup. createAccessRequest dépose la demande.
 * 3. Gestes du propriétaire via le bus : event__share__add (e-mail -> uid
 *    via users) ajoute le membre, event__share__remove le retire,
 *    event__share__accept ajoute le demandeur et marque la demande accepted.
 * 4. Boot membre : remote_access = "member", badge « Partagé », 💾 actif,
 *    feuille bootée depuis le doc.
 * 5. Popup 💾 du propriétaire : section Partage rendue (lien ?id=, membres
 *    avec e-mails, demande en attente avec bouton Accepter).
 * Les méthodes originales de REMOTE.Save sont restaurées en fin de test.
 */

// Stub en mémoire de REMOTE.Save (documents + users + demandes) ; retourne
// la restauration. store = { docs: { uuid: { save, owner, members } }, users: { uid: email }, requests: { id: {...} }, askAccessCalls: 0 }
function TEST_stubRemoteShare( store, user ) {
    let _orig = {};
    let _names = [ "isConfigured", "whenAuth", "push", "_pushAs", "fetch", "fetchDoc", "askLogin", "askAccess",
                   "ensureUserProfile", "findUidByEmail", "getMemberInfos", "addMember", "removeMember",
                   "createAccessRequest", "listAccessRequests", "hasPendingRequest", "acceptRequest" ];
    for ( let i = 0; i < _names.length; i++ ) {
        _orig[ _names[ i ] ] = REMOTE.Save[ _names[ i ] ];
    }
    REMOTE.Save.isConfigured = function () { return true; };
    REMOTE.Save.whenAuth     = function () { return Promise.resolve( user ); };
    REMOTE.Save._pushAs      = function ( u, uuid, data, name ) {
        if ( !store.docs[ uuid ] ) {
            store.docs[ uuid ] = { "save": data, "name": name, "owner": u.uid, "members": [] };
        }
        else {
            store.docs[ uuid ].save = data;
        }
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
            if ( !u ) { return null; }
            let doc = store.docs[ uuid ];
            return doc ? { "save": doc.save, "name": doc.name, "owner": doc.owner, "members": doc.members || [] } : null;
        } );
    };
    REMOTE.Save.askLogin     = function ( on_done ) { on_done( user ); };
    REMOTE.Save.askAccess    = function ( uuid, doc, on_done ) {
        store.askAccessCalls = ( store.askAccessCalls || 0 ) + 1;
        if ( on_done ) { on_done( "local" ); }
    };
    REMOTE.Save.ensureUserProfile = function ( u ) {
        store.users[ u.uid ] = u.email || "";
        return Promise.resolve( true );
    };
    REMOTE.Save.findUidByEmail = function ( email ) {
        let _trimmed = ( email || "" ).trim().toLowerCase();
        let _keys    = Object.keys( store.users );
        for ( let i = 0; i < _keys.length; i++ ) {
            if ( ( store.users[ _keys[ i ] ] || "" ).toLowerCase() === _trimmed ) {
                return Promise.resolve( _keys[ i ] );
            }
        }
        return Promise.resolve( null );
    };
    REMOTE.Save.getMemberInfos = function ( doc ) {
        let to_return = [ { "uid": doc.owner, "email": store.users[ doc.owner ] || null, "owner": true } ];
        let members   = doc.members || [];
        for ( let i = 0; i < members.length; i++ ) {
            to_return.push( { "uid": members[ i ], "email": store.users[ members[ i ] ] || null } );
        }
        return Promise.resolve( to_return );
    };
    REMOTE.Save.addMember    = function ( uuid, uid ) {
        let doc = store.docs[ uuid ];
        if ( !doc ) { return Promise.resolve( false ); }
        doc.members = doc.members || [];
        if ( doc.members.indexOf( uid ) === -1 ) {
            doc.members.push( uid );
        }
        return Promise.resolve( true );
    };
    REMOTE.Save.removeMember = function ( uuid, uid ) {
        let doc = store.docs[ uuid ];
        if ( !doc ) { return Promise.resolve( false ); }
        doc.members = ( doc.members || [] ).filter( function ( m ) { return m !== uid; } );
        return Promise.resolve( true );
    };
    REMOTE.Save.createAccessRequest = function ( uuid, u ) {
        store.requests[ uuid + "__" + u.uid ] = { "character": uuid, "uid": u.uid, "email": u.email || "", "status": "pending" };
        return Promise.resolve( true );
    };
    REMOTE.Save.listAccessRequests = function ( uuid ) {
        let to_return = [];
        let _keys     = Object.keys( store.requests );
        for ( let i = 0; i < _keys.length; i++ ) {
            let _r = store.requests[ _keys[ i ] ];
            if ( _r.character === uuid && _r.status === "pending" ) {
                to_return.push( { "id": _keys[ i ], "uid": _r.uid, "email": _r.email, "status": _r.status } );
            }
        }
        return Promise.resolve( to_return );
    };
    REMOTE.Save.hasPendingRequest = function ( uuid, uid ) {
        let _r = store.requests[ uuid + "__" + uid ];
        return Promise.resolve( !!_r && _r.status === "pending" );
    };
    REMOTE.Save.acceptRequest = function ( uuid, request ) {
        return REMOTE.Save.addMember( uuid, request.uid ).then( function () {
            if ( store.requests[ request.id ] ) {
                store.requests[ request.id ].status = "accepted";
            }
            return true;
        } );
    };
    return function () {
        for ( let i = 0; i < _names.length; i++ ) {
            REMOTE.Save[ _names[ i ] ] = _orig[ _names[ i ] ];
        }
    };
}

function TEST_fixtureShareSave( uuid, race_name ) {
    return {
        "uuid"  : uuid,
        "player": "Test",
        "name"  : uuid,
        "race"  : { "value": race_name, "body_size": "M", "legacy": "Aucun" }
    };
}

TEST.RUNNER.register( "[PARTAGE] boot propriétaire : remote_access=owner, feuille depuis le doc, 💾 actif, pas de badge", function () {
    let _store   = { "docs": {}, "users": { "uid-moi": "moi@x.fr" }, "requests": {} };
    let _restore = TEST_stubRemoteShare( _store, { "uid": "uid-moi", "email": "moi@x.fr" } );
    _store.docs[ "perso_partage" ] = { "save": TEST_fixtureShareSave( "perso_partage", "Elfe" ), "name": "Perso", "owner": "uid-moi", "members": [] };
    TEST.RESET.sheet();
    CONTROLLER.Character.init( "perso_partage" );
    return TEST.withCleanup( TEST.wait( 200 ).then( function () {
        TEST.ASSERT.equal( CONTROLLER.Character.remote_access, "owner", "Le niveau d'accès devrait être owner, obtenu : " + CONTROLLER.Character.remote_access );
        TEST.ASSERT.equal( document.body.dataset.remoteAccess, "owner", "Le dataset du body devrait porter owner, obtenu : " + document.body.dataset.remoteAccess );
        TEST.ASSERT.equal( CONTROLLER.Character.current_character.getRace().getValue(), "Elfe", "La feuille devrait être bootée depuis le doc remote, obtenu : " + CONTROLLER.Character.current_character.getRace().getValue() );
        let _button = document.querySelector( ".character-sheet-windows .save-button" );
        TEST.ASSERT.notNull( _button, "Le bouton 💾 devrait exister" );
        if ( _button ) {
            TEST.ASSERT.equal( _button.getAttribute( "data-disabled" ), "0", "Le bouton 💾 devrait être actif en owner, obtenu : " + _button.getAttribute( "data-disabled" ) );
        }
        TEST.ASSERT.isNull( document.querySelector( ".character-sheet-windows .remote-access-badge" ), "Pas de badge en owner" );
    } ), function () { _restore(); TEST.RESET.sheet(); } );
} );

TEST.RUNNER.register( "[PARTAGE] boot invité non membre : readonly, askAccess ouvert, 💾 désactivé + badge, demande déposée", function () {
    let _store   = { "docs": {}, "users": { "uid-moi": "moi@x.fr", "uid-ami": "ami@x.fr" }, "requests": {} };
    let _restore = TEST_stubRemoteShare( _store, { "uid": "uid-ami", "email": "ami@x.fr" } );
    _store.docs[ "perso_partage" ] = { "save": TEST_fixtureShareSave( "perso_partage", "Elfe" ), "name": "Perso", "owner": "uid-moi", "members": [] };
    TEST.RESET.sheet();
    CONTROLLER.Character.init( "perso_partage" );
    return TEST.withCleanup( TEST.wait( 200 ).then( function () {
        TEST.ASSERT.equal( CONTROLLER.Character.remote_access, "readonly", "Le niveau d'accès devrait être readonly, obtenu : " + CONTROLLER.Character.remote_access );
        TEST.ASSERT.equal( _store.askAccessCalls, 1, "L'overlay de demande d'accès devrait s'ouvrir une fois, obtenu : " + _store.askAccessCalls );
        TEST.ASSERT.equal( document.body.dataset.remoteAccess, "readonly", "Le dataset du body devrait porter readonly, obtenu : " + document.body.dataset.remoteAccess );
        TEST.ASSERT.equal( CONTROLLER.Character.current_character.getRace().getValue(), "Elfe", "La feuille readonly devrait être bootée depuis le doc distant (fixture Elfe), obtenu : " + CONTROLLER.Character.current_character.getRace().getValue() );
        let _button = document.querySelector( ".character-sheet-windows .save-button" );
        TEST.ASSERT.notNull( _button, "Le bouton 💾 devrait exister" );
        if ( _button ) {
            TEST.ASSERT.equal( _button.getAttribute( "data-disabled" ), "1", "Le bouton 💾 devrait être désactivé en readonly, obtenu : " + _button.getAttribute( "data-disabled" ) );
        }
        let _badge = document.querySelector( ".character-sheet-windows .remote-access-badge" );
        TEST.ASSERT.notNull( _badge, "Le badge d'accès devrait exister" );
        if ( _badge ) {
            TEST.ASSERT.equal( _badge.textContent, "Lecture seule", "Le badge devrait dire « Lecture seule », obtenu : " + _badge.textContent );
            TEST.ASSERT.equal( _badge.getAttribute( "data-mode" ), "readonly", "Le data-mode du badge devrait être readonly" );
        }
        // 💾 en readonly : pas de popup, un toast explicatif
        CONTROLLER.Character.doActionAfter( "event__save__open_popup" );
        TEST.ASSERT.isNull( document.querySelector( "body > .popup .save-popup" ), "La popup save ne devrait pas s'ouvrir en readonly" );
        let _toast = document.querySelector( ".character-sheet-windows .save-toast" );
        TEST.ASSERT.notNull( _toast, "Le toast devrait s'afficher" );
        if ( _toast ) {
            TEST.ASSERT.ok( _toast.textContent.indexOf( "Lecture seule" ) !== -1, "Le toast devrait expliquer la lecture seule, obtenu : " + _toast.textContent );
        }
        // La demande d'accès déposée par l'invité
        return REMOTE.Save.createAccessRequest( "perso_partage", { "uid": "uid-ami", "email": "ami@x.fr" } ).then( function ( ok ) {
            TEST.ASSERT.ok( ok, "La demande d'accès devrait être déposée" );
            TEST.ASSERT.ok( _store.requests[ "perso_partage__uid-ami" ] && _store.requests[ "perso_partage__uid-ami" ].status === "pending", "La demande devrait être pending dans le store" );
            return REMOTE.Save.hasPendingRequest( "perso_partage", "uid-ami" );
        } ).then( function ( pending ) {
            TEST.ASSERT.ok( pending, "hasPendingRequest devrait être true pour l'invité" );
        } );
    } ), function () { _restore(); TEST.RESET.sheet(); } );
} );

TEST.RUNNER.register( "[PARTAGE] gestes du propriétaire via le bus : ajout par e-mail, retrait, acceptation de demande", function () {
    let _store   = { "docs": {}, "users": { "uid-moi": "moi@x.fr", "uid-ami": "ami@x.fr", "uid-lucas": "lucas@x.fr" }, "requests": {} };
    let _restore = TEST_stubRemoteShare( _store, { "uid": "uid-moi", "email": "moi@x.fr" } );
    _store.docs[ "perso_partage" ] = { "save": TEST_fixtureShareSave( "perso_partage", "Elfe" ), "name": "Perso", "owner": "uid-moi", "members": [] };
    TEST.RESET.sheet();
    CONTROLLER.Character.init( "perso_partage" );
    return TEST.withCleanup( TEST.wait( 200 ).then( function () {
        // Ajout par e-mail (résolu en uid via users)
        CONTROLLER.Character.doActionAfter( "event__share__add", { "param__share__email": "ami@x.fr" } );
        return TEST.wait( 100 );
    } ).then( function () {
        TEST.ASSERT.ok( _store.docs[ "perso_partage" ].members.indexOf( "uid-ami" ) !== -1, "Le membre ami devrait être ajouté via son e-mail, members : " + JSON.stringify( _store.docs[ "perso_partage" ].members ) );
        // E-mail inconnu : aucun ajout
        CONTROLLER.Character.doActionAfter( "event__share__add", { "param__share__email": "inconnu@x.fr" } );
        return TEST.wait( 100 );
    } ).then( function () {
        TEST.ASSERT.equal( _store.docs[ "perso_partage" ].members.length, 1, "Un e-mail inconnu ne devrait rien ajouter, members : " + JSON.stringify( _store.docs[ "perso_partage" ].members ) );
        // Retrait
        CONTROLLER.Character.doActionAfter( "event__share__remove", { "param__share__uid": "uid-ami" } );
        return TEST.wait( 100 );
    } ).then( function () {
        TEST.ASSERT.equal( _store.docs[ "perso_partage" ].members.length, 0, "Le membre devrait être retiré" );
        // Demande de lucas, acceptée par le propriétaire
        return REMOTE.Save.createAccessRequest( "perso_partage", { "uid": "uid-lucas", "email": "lucas@x.fr" } );
    } ).then( function () {
        return REMOTE.Save.listAccessRequests( "perso_partage" );
    } ).then( function ( requests ) {
        TEST.ASSERT.equal( requests.length, 1, "Une demande pending devrait être listée, obtenu : " + requests.length );
        CONTROLLER.Character.doActionAfter( "event__share__accept", { "param__share__request_id": requests[ 0 ].id, "param__share__uid": requests[ 0 ].uid } );
        return TEST.wait( 100 );
    } ).then( function () {
        TEST.ASSERT.ok( _store.docs[ "perso_partage" ].members.indexOf( "uid-lucas" ) !== -1, "Le demandeur accepté devrait rejoindre les membres" );
        TEST.ASSERT.equal( _store.requests[ "perso_partage__uid-lucas" ].status, "accepted", "La demande devrait passer à accepted" );
    } ), function () { _restore(); TEST.RESET.sheet(); } );
} );

TEST.RUNNER.register( "[PARTAGE] boot membre : remote_access=member, badge « Partagé », 💾 actif, feuille depuis le doc", function () {
    let _store   = { "docs": {}, "users": { "uid-moi": "moi@x.fr", "uid-ami": "ami@x.fr" }, "requests": {} };
    let _restore = TEST_stubRemoteShare( _store, { "uid": "uid-ami", "email": "ami@x.fr" } );
    _store.docs[ "perso_partage" ] = { "save": TEST_fixtureShareSave( "perso_partage", "Nain" ), "name": "Perso", "owner": "uid-moi", "members": [ "uid-ami" ] };
    TEST.RESET.sheet();
    CONTROLLER.Character.init( "perso_partage" );
    return TEST.withCleanup( TEST.wait( 200 ).then( function () {
        TEST.ASSERT.equal( CONTROLLER.Character.remote_access, "member", "Le niveau d'accès devrait être member, obtenu : " + CONTROLLER.Character.remote_access );
        TEST.ASSERT.equal( CONTROLLER.Character.current_character.getRace().getValue(), "Nain", "La feuille devrait être bootée depuis le doc (fixture Nain), obtenu : " + CONTROLLER.Character.current_character.getRace().getValue() );
        let _button = document.querySelector( ".character-sheet-windows .save-button" );
        if ( _button ) {
            TEST.ASSERT.equal( _button.getAttribute( "data-disabled" ), "0", "Le bouton 💾 devrait rester actif pour un membre" );
        }
        let _badge = document.querySelector( ".character-sheet-windows .remote-access-badge" );
        TEST.ASSERT.notNull( _badge, "Le badge devrait exister pour un membre" );
        if ( _badge ) {
            TEST.ASSERT.equal( _badge.textContent, "Partagé", "Le badge devrait dire « Partagé », obtenu : " + _badge.textContent );
        }
    } ), function () { _restore(); TEST.RESET.sheet(); } );
} );

TEST.RUNNER.register( "[PARTAGE] popup 💾 du propriétaire : section Partage rendue (lien ?id=, membres, demande avec Accepter)", function () {
    let _store   = { "docs": {}, "users": { "uid-moi": "moi@x.fr", "uid-ami": "ami@x.fr" }, "requests": {} };
    let _restore = TEST_stubRemoteShare( _store, { "uid": "uid-moi", "email": "moi@x.fr" } );
    _store.docs[ "perso_partage" ] = { "save": TEST_fixtureShareSave( "perso_partage", "Elfe" ), "name": "Perso", "owner": "uid-moi", "members": [ "uid-ami" ] };
    _store.requests[ "perso_partage__uid-ami" ] = { "character": "perso_partage", "uid": "uid-ami", "email": "ami@x.fr", "status": "pending" };
    TEST.RESET.sheet();
    CONTROLLER.Character.init( "perso_partage" );
    return TEST.withCleanup( TEST.wait( 200 ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__save__open_popup" );
        return TEST.wait( 200 );
    } ).then( function () {
        let _popup  = document.querySelector( "body > .popup .save-popup" );
        TEST.ASSERT.notNull( _popup, "La popup save devrait s'ouvrir pour le propriétaire" );
        if ( !_popup ) {
            return;
        }
        let _share = _popup.querySelector( ".save-popup-share" );
        TEST.ASSERT.notNull( _share, "La section Partage devrait être rendue" );
        if ( !_share ) {
            return;
        }
        let _link = _share.querySelector( ".save-popup-share-link" );
        TEST.ASSERT.notNull( _link, "La ligne lien devrait exister" );
        if ( _link ) {
            TEST.ASSERT.ok( _link.textContent.indexOf( "?id=perso_partage" ) !== -1, "Le lien devrait porter ?id=perso_partage, obtenu : " + _link.textContent );
        }
        let _members = _share.querySelectorAll( ".save-popup-share-member" );
        TEST.ASSERT.equal( _members.length, 2, "Deux membres devraient être rendus (propriétaire + ami), obtenu : " + _members.length );
        let _member_labels = _share.querySelectorAll( ".save-popup-share-member-label" );
        let _texts         = [];
        for ( let i = 0; i < _member_labels.length; i++ ) {
            _texts.push( _member_labels[ i ].textContent );
        }
        TEST.ASSERT.ok( _texts.join( "|" ).indexOf( "moi@x.fr" ) !== -1 && _texts.join( "|" ).indexOf( "ami@x.fr" ) !== -1, "Les e-mails des membres devraient être résolus, obtenus : " + _texts.join( " | " ) );
        TEST.ASSERT.ok( _texts.join( "|" ).indexOf( "propriétaire" ) !== -1, "Le propriétaire devrait être marqué" );
        let _remove = _share.querySelectorAll( ".save-popup-share-remove" );
        TEST.ASSERT.equal( _remove.length, 1, "Seul le membre non-owner devrait avoir un ×, obtenu : " + _remove.length );
        let _requests = _share.querySelectorAll( ".save-popup-share-request" );
        TEST.ASSERT.equal( _requests.length, 1, "La demande pending devrait être rendue, obtenue : " + _requests.length );
        let _accept = _share.querySelector( ".save-popup-share-accept" );
        TEST.ASSERT.notNull( _accept, "Le bouton Accepter devrait exister" );
        if ( _accept ) {
            TEST.ASSERT.equal( _accept.getAttribute( "data-uid" ), "uid-ami", "Le bouton Accepter devrait porter l'uid du demandeur" );
        }
        CONTROLLER.Character.doActionAfter( "event__form__reset" );
    } ), function () { _restore(); TEST.RESET.sheet(); } );
} );

TEST.RUNNER.register( "[PARTAGE] push membre : _pushAs pousse par update SANS owner sur un doc existant (set avec owner à la création)", function () {
    // Faux db Firestore qui enregistre les appels : le VRAI _pushAs est
    // exercé (seul self.db est remplacé). Bug Round 111 : _pushAs écrivait
    // owner = uid de l'appelant dans le set() — pour un membre la règle
    // update (owner inchangé) refusait le push et la sauvegarde retombait
    // sur le téléchargement du fichier .js local
    let _calls = [];
    let _docs  = { "perso_partage": { "save": {}, "name": "Perso", "owner": "uid-moi", "members": [ "uid-ami" ] } };
    let _fake_db = {
        collection: function () {
            return {
                doc: function ( id ) {
                    return {
                        get: function () {
                            return Promise.resolve( { "exists": !!_docs[ id ], "data": function () { return _docs[ id ]; } } );
                        },
                        set: function ( data ) {
                            _calls.push( { "op": "set", "id": id, "data": data } );
                            _docs[ id ] = data;
                            return Promise.resolve();
                        },
                        update: function ( data ) {
                            _calls.push( { "op": "update", "id": id, "data": data } );
                            Object.assign( _docs[ id ], data );
                            return Promise.resolve();
                        }
                    };
                }
            };
        }
    };
    let _orig_db      = REMOTE.Save.db;
    let _orig_firebase = window.firebase;
    REMOTE.Save.db    = _fake_db;
    window.firebase   = { "firestore": { "FieldValue": { "serverTimestamp": function () { return "TS"; } } } };
    let _cleanup      = function () {
        REMOTE.Save.db = _orig_db;
        if ( _orig_firebase === undefined ) {
            delete window.firebase;
        }
        else {
            window.firebase = _orig_firebase;
        }
    };
    return TEST.withCleanup( REMOTE.Save._pushAs( { "uid": "uid-ami" }, "perso_partage", { "save": "new" }, "Perso" ).then( function ( ok ) {
        TEST.ASSERT.ok( ok, "Le push du membre devrait réussir" );
        TEST.ASSERT.equal( _calls.length, 1, "Un seul appel au document, obtenu : " + _calls.length );
        TEST.ASSERT.equal( _calls[ 0 ].op, "update", "Un document existant devrait être poussé par update (pas set), obtenu : " + _calls[ 0 ].op );
        TEST.ASSERT.ok( !Object.prototype.hasOwnProperty.call( _calls[ 0 ].data, "owner" ), "Le payload d'un doc existant ne devrait PAS contenir owner" );
        TEST.ASSERT.equal( _docs[ "perso_partage" ].owner, "uid-moi", "Le owner du doc devrait être conservé, obtenu : " + _docs[ "perso_partage" ].owner );
        TEST.ASSERT.deepEqual( _docs[ "perso_partage" ].members, [ "uid-ami" ], "Les members devraient être intacts" );
        TEST.ASSERT.equal( _docs[ "perso_partage" ].save.save, "new", "Le save devrait être mis à jour" );
        return REMOTE.Save._pushAs( { "uid": "uid-moi" }, "perso_nouveau", { "save": "v1" }, "Nouveau" );
    } ).then( function ( ok ) {
        TEST.ASSERT.ok( ok, "La création devrait réussir" );
        TEST.ASSERT.equal( _calls[ 1 ].op, "set", "Un nouveau document devrait être créé par set, obtenu : " + _calls[ 1 ].op );
        TEST.ASSERT.equal( _calls[ 1 ].data.owner, "uid-moi", "Le owner devrait être posé à la création, obtenu : " + _calls[ 1 ].data.owner );
    } ), _cleanup );
} );
