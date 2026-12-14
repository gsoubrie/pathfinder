"use strict";
/**
 * [ADMIN] suite de la page admin (admin-tests.html) — exécutée SEULEMENT via
 * run_headless_tests.ps1 -Page admin-tests.html : modifier admin.js ne doit
 * pas obliger à relancer toute la suite feuille (tests.html).
 *
 * Le "Firestore" est un faux en mémoire (store = { collection: { id: data } })
 * + un global firebase minimal (FieldValue.serverTimestamp), posés par
 * TEST_stubAdminRemote. admin.js tourne tel quel (son init a déjà couru sur
 * DOMContentLoaded avec ready=false).
 *
 *  1. Boot : onglets rendus, formulaire loot initialisé (1 ligne), datalists
 *     remplies depuis STUFFS, panneau identify présent.
 *  2. Onglets : activateTabByEl bascule les .tab-pane.active (loot, identify).
 *  3. Loot : loadBase liste les personnages, coche → sélection ; création de
 *     2 templates (le 2e hérite du 1er), save → doc admin_loot_templates/{uid} ;
 *     envoi → save.loot du perso coché + doc loot_claims + journal.
 *  4. Identification : demandes pending listées (tradition → compétence (rang)),
 *     « Révéler » = unidentified=false dans le save + demande supprimée ;
 *     « Échec » = demande supprimée, rien révélé.
 */

// Fausse base Firestore en mémoire : collection(name).get()/doc(id).{get,set,update,delete}
function TEST_fakeDb( store ) {
    function docRef( col_name, id ) {
        return {
            "get": function () {
                let d = ( store[ col_name ] || {} )[ id ];
                return Promise.resolve( {
                    "exists": !!d,
                    "id"    : id,
                    "data"  : function () { return d ? JSON.parse( JSON.stringify( d ) ) : undefined; }
                } );
            },
            "set": function ( data ) {
                store[ col_name ]         = store[ col_name ] || {};
                store[ col_name ][ id ]   = JSON.parse( JSON.stringify( data ) );
                return Promise.resolve();
            },
            "update": function ( data ) {
                store[ col_name ]       = store[ col_name ] || {};
                let current             = store[ col_name ][ id ] || {};
                let patch               = JSON.parse( JSON.stringify( data ) );
                for ( let k in patch ) {
                    current[ k ] = patch[ k ];
                }
                store[ col_name ][ id ] = current;
                return Promise.resolve();
            },
            "delete": function () {
                if ( store[ col_name ] ) {
                    delete store[ col_name ][ id ];
                }
                return Promise.resolve();
            }
        };
    }
    return {
        "collection": function ( name ) {
            return {
                "get": function () {
                    let docs = [];
                    let col  = store[ name ] || {};
                    Object.keys( col ).forEach( function ( id ) {
                        docs.push( { "id": id, "data": function () { return JSON.parse( JSON.stringify( col[ id ] ) ); } } );
                    } );
                    return Promise.resolve( {
                        "empty"   : docs.length === 0,
                        "forEach" : function ( cb ) { docs.forEach( cb ); },
                        "docs"    : docs
                    } );
                },
                "doc": function ( id ) { return docRef( name, id ); },
                "add": function ( data ) {
                    let id                  = "auto-" + Math.random().toString( 36 ).slice( 2 );
                    store[ name ]           = store[ name ] || {};
                    store[ name ][ id ]     = JSON.parse( JSON.stringify( data ) );
                    return Promise.resolve( { "id": id } );
                }
            };
        }
    };
}

// Stub REMOTE.Save "connecté" : ready, user, db factice ; pose aussi le
// global firebase minimal utilisé par admin.js (serverTimestamp)
function TEST_stubAdminRemote( store ) {
    let _user = { "uid": "mj-uid", "email": "mj@test.local" };
    let _orig = {
        "ready": REMOTE.Save.ready,
        "user": REMOTE.Save.user,
        "db": REMOTE.Save.db,
        "isConfigured": REMOTE.Save.isConfigured,
        "whenAuth": REMOTE.Save.whenAuth
    };
    let _had_firebase = !!window.firebase;
    window.firebase = window.firebase || {};
    window.firebase.firestore = window.firebase.firestore || {};
    window.firebase.firestore.FieldValue = window.firebase.firestore.FieldValue || { "serverTimestamp": function () { return "SERVER_TS"; } };
    REMOTE.Save.ready        = true;
    REMOTE.Save.user         = _user;
    REMOTE.Save.db           = TEST_fakeDb( store );
    REMOTE.Save.isConfigured = function () { return true; };
    REMOTE.Save.whenAuth     = function () { return Promise.resolve( _user ); };
    return function () {
        REMOTE.Save.ready        = _orig.ready;
        REMOTE.Save.user         = _orig.user;
        REMOTE.Save.db           = _orig.db;
        REMOTE.Save.isConfigured = _orig.isConfigured;
        REMOTE.Save.whenAuth     = _orig.whenAuth;
        if ( !_had_firebase ) {
            delete window.firebase;
        }
    };
}

function TEST_setInputValue( el, value ) {
    el.value = value;
    el.dispatchEvent( new Event( "input", { "bubbles": true } ) );
}

function TEST_setChecked( el, value ) {
    el.checked = value;
    el.dispatchEvent( new Event( "change", { "bubbles": true } ) );
}

TEST.RUNNER.register( "[ADMIN] boot : onglets, formulaire loot initialisé, datalists remplies, panneau identify", function () {
    TEST.ASSERT.ok( !!window.ADMIN && !!ADMIN.Main, "ADMIN.Main devrait etre defini" );
    let _tabs = document.querySelectorAll( "#tabs-bar .tab" );
    TEST.ASSERT.equal( _tabs.length, 4, "4 onglets (admin/preparations/loot/identify), obtenu : " + _tabs.length );
    TEST.ASSERT.notNull( document.getElementById( "pane-loot" ), "Le panneau loot existe" );
    TEST.ASSERT.notNull( document.getElementById( "pane-identify" ), "Le panneau identify existe" );
    // formulaire guidé initialisé avec UNE ligne de contenu
    TEST.ASSERT.equal( document.querySelectorAll( "#loot-tpl-lines .loot-form-line" ).length, 1, "Le formulaire loot démarre avec 1 ligne" );
    // datalists remplies depuis le dataset STUFFS (base commune admin/joueur)
    TEST.ASSERT.ok( document.querySelectorAll( "#loot-datalist-all option" ).length > 100, "La datalist des objets est remplie depuis STUFFS, obtenu : " + document.querySelectorAll( "#loot-datalist-all option" ).length );
    TEST.ASSERT.ok( document.querySelector( "#pane-identify .identify-hint" ).textContent.indexOf( "Identifier une magie" ) !== -1, "L'astuce PF2 est affichée dans le panneau identify" );
    // init a tourné avec ready=false : statut affiché
    TEST.ASSERT.ok( document.getElementById( "login-status" ).textContent.length > 0, "Le statut de connexion est renseigné" );
} );

TEST.RUNNER.register( "[ADMIN] onglets : activateTabByEl bascule les panneaux actifs", function () {
    let _loot_btn = document.querySelector( ".tab[data-tab='loot']" );
    ADMIN.Main.activateTabByEl( _loot_btn );
    TEST.ASSERT.ok( document.getElementById( "pane-loot" ).classList.contains( "active" ), "pane-loot actif après clic Loot" );
    TEST.ASSERT.ok( !document.getElementById( "pane-admin" ).classList.contains( "active" ), "pane-admin inactif" );
    let _id_btn = document.querySelector( ".tab[data-tab='identify']" );
    ADMIN.Main.activateTabByEl( _id_btn );
    TEST.ASSERT.ok( document.getElementById( "pane-identify" ).classList.contains( "active" ), "pane-identify actif après clic Identification" );
    TEST.ASSERT.ok( !document.getElementById( "pane-loot" ).classList.contains( "active" ), "pane-loot inactif" );
    // sans connexion (ready=false au boot) : la liste identify affiche le message de connexion
    TEST.ASSERT.ok( document.getElementById( "identify-list" ).textContent.indexOf( "Connectez-vous" ) !== -1, "Liste identify : message 'Connectez-vous' hors connexion, obtenu : " + document.getElementById( "identify-list" ).textContent );
    ADMIN.Main.activateTabByEl( document.querySelector( ".tab[data-tab='admin']" ) );
} );

TEST.RUNNER.register( "[ADMIN] loot : loadBase, coche, 2 templates (héritage), save, envoi au perso coché", function () {
    let _store = {
        "characters": {
            "perso-1": { "name": "Perso 1", "owner": "mj-uid", "save": { "uuid": "perso-1", "stuffs": [], "loot": [] } }
        },
        "users": { "mj-uid": { "email": "mj@test.local" } }
    };
    let _restore = TEST_stubAdminRemote( _store );
    let _promise = Promise.resolve().then( function () {
        ADMIN.Main.loadBase();
        return TEST.wait( 150 );
    } ).then( function () {
        // la base est listée, le perso est cochable
        let _check = document.querySelector( ".row-check[data-char-id='perso-1']" );
        TEST.ASSERT.notNull( _check, "La ligne du personnage devrait etre rendue" );
        TEST_setChecked( _check, true );
        TEST.ASSERT.equal( document.getElementById( "selection-count" ).textContent, "1 / 1 cochés", "Le compteur de sélection suit, obtenu : " + document.getElementById( "selection-count" ).textContent );
        // template A « Voleur » : une ligne « Dague » toujours présente
        document.getElementById( "loot-tpl-name" ).value = "Voleur";
        let _item = document.querySelector( "#loot-tpl-lines .loot-form-line .loot-line-item" );
        TEST.ASSERT.notNull( _item, "Le champ objet de la ligne existe" );
        TEST_setInputValue( _item, "Dague" );
        ADMIN.Main.saveLootTemplate();
        return TEST.wait( 150 );
    } ).then( function () {
        let _items = ( _store[ "admin_loot_templates" ] || {} )[ "mj-uid" ] ? _store[ "admin_loot_templates" ][ "mj-uid" ].items : null;
        TEST.ASSERT.notNull( _items, "Le doc admin_loot_templates/mj-uid devrait etre ecrit" );
        TEST.ASSERT.equal( _items.length, 1, "1 template enregistr\u00e9" );
        TEST.ASSERT.equal( _items[ 0 ].name, "Voleur", "Nom du template" );
        TEST.ASSERT.equal( _items[ 0 ].lines[ 0 ].text, "Dague", "Ligne generee depuis le formulaire, obtenu : " + _items[ 0 ].lines[ 0 ].text );
        TEST.ASSERT.equal( document.querySelectorAll( "#loot-tpl-list .loot-tpl-row" ).length, 1, "Le template apparait dans la liste" );
        // template B « Assassin » qui hérite de « Voleur » + sa propre ligne
        document.getElementById( "loot-tpl-name" ).value = "Assassin";
        let _sel = document.getElementById( "loot-tpl-inherit" );
        TEST.ASSERT.ok( _sel.querySelector( "option[value='Voleur']" ) !== null, "Le select 'Hérite de' propose le template Voleur" );
        _sel.value = "Voleur";
        ADMIN.Main.addLootInherit();
        TEST.ASSERT.equal( document.querySelectorAll( "#loot-tpl-inherits .loot-inherit-chip" ).length, 1, "La chip d'héritage est posée" );
        ADMIN.Main.addLootLine();
        let _items2 = document.querySelectorAll( "#loot-tpl-lines .loot-form-line .loot-line-item" );
        TEST_setInputValue( _items2[ _items2.length - 1 ], "Épée courte" );
        ADMIN.Main.saveLootTemplate();
        return TEST.wait( 150 );
    } ).then( function () {
        let _tpls = _store[ "admin_loot_templates" ][ "mj-uid" ].items;
        TEST.ASSERT.equal( _tpls.length, 2, "2 templates enregistr\u00e9s" );
        TEST.ASSERT.deepEqual( _tpls[ 1 ].inherits, [ "Voleur" ], "Le template Assassin hérite de Voleur" );
        TEST.ASSERT.equal( _tpls[ 1 ].lines[ 0 ].text, "Épée courte", "Ligne propre du template B" );
        // résolution cumulative : lignes héritées d'abord, puis les siennes
        let _resolved = LOOT.resolveTemplate( _tpls[ 1 ], _tpls );
        TEST.ASSERT.equal( _resolved.lines.length, 2, "Template résolu = 2 lignes (héritée + propre)" );
        TEST.ASSERT.equal( _resolved.lines[ 0 ].text, "Dague", "La ligne héritée vient en premier" );
        // coche le template B et envoie
        let _check_tpl = document.querySelector( ".loot-tpl-check[data-loot-index='1']" );
        TEST.ASSERT.notNull( _check_tpl, "La case du template B est rendue" );
        TEST_setChecked( _check_tpl, true );
        ADMIN.Main.sendLoot();
        return TEST.wait( 400 );
    } ).then( function () {
        let _loot = _store.characters[ "perso-1" ].save.loot;
        TEST.ASSERT.equal( _loot.length, 1, "Une entrée de loot poussée dans le save du perso coché" );
        TEST.ASSERT.equal( _loot[ 0 ].name, "Assassin", "Nom de l'entrée = nom du template" );
        TEST.ASSERT.equal( _loot[ 0 ].lines.length, 2, "2 lignes tirées (héritée + propre)" );
        TEST.ASSERT.equal( _loot[ 0 ].lines[ 0 ].item, "Dague", "Ligne héritée en premier, obtenu : " + JSON.stringify( _loot[ 0 ].lines.map( function ( l ) { return l.item; } ) ) );
        TEST.ASSERT.equal( _loot[ 0 ].lines[ 0 ].kind, "weapon", "La ligne porte son kind corrélé à la base STUFFS" );
        // doc de claims créé pour le groupe + journal + feedback
        TEST.ASSERT.ok( !!_store[ "loot_claims" ] && !!_store[ "loot_claims" ][ _loot[ 0 ].uuid ], "Le doc loot_claims du tirage est créé" );
        TEST.ASSERT.equal( document.querySelectorAll( "#loot-journal-body .loot-journal-card" ).length, 1, "Le journal affiche le tirage" );
        TEST.ASSERT.ok( document.getElementById( "loot-feedback" ).textContent.length > 0, "Le feedback d'envoi est affiché" );
    } );
    return TEST.withCleanup( _promise, function () { _restore(); } );
} );

TEST.RUNNER.register( "[ADMIN] identification : liste pending (tradition/compétence/rang), Révéler et Échec", function () {
    let _store = {
        "characters": {
            "perso-1": { "name": "Perso 1", "owner": "mj-uid", "save": { "uuid": "perso-1", "stuffs": [ { "kind": "weapon", "value": "Dague (Puissance d'arme +1)", "unidentified": true } ], "loot": [] } },
            "perso-2": { "name": "Perso 2", "owner": "mj-uid", "save": { "uuid": "perso-2", "stuffs": [ { "kind": "weapon", "value": "Dague empoisonnée", "unidentified": true } ], "loot": [] } }
        },
        "identify_requests": {
            "req-1": { "character": "perso-1", "character_name": "Perso 1", "stuff_uuid": "weapon__Dague (Puissance d'arme +1)", "item": "Dague", "uid": "player-uid", "name": "Player", "tradition": "arcane", "tradition_label": "Arcanique", "skill_label": "Arcanes", "rank": "Q", "status": "pending", "createdAt": { "toMillis": function () { return 2; } } },
            "req-2": { "character": "perso-2", "character_name": "Perso 2", "stuff_uuid": "weapon__Dague empoisonnée", "item": "Dague empoisonnée", "uid": "player-uid", "name": "Player", "tradition": "divine", "tradition_label": "Divine", "skill_label": "Religion", "rank": "E", "status": "pending", "createdAt": { "toMillis": function () { return 1; } } },
            "req-done": { "character": "perso-1", "item": "Vieux", "status": "done" }
        }
    };
    let _restore = TEST_stubAdminRemote( _store );
    let _promise = Promise.resolve().then( function () {
        ADMIN.Main.renderIdentifyRequests();
        return TEST.wait( 150 );
    } ).then( function () {
        let _rows = document.querySelectorAll( "#identify-list .identify-row" );
        TEST.ASSERT.equal( _rows.length, 2, "2 demandes pending listées (la 'done' est exclue), obtenu : " + _rows.length );
        // tri : la plus récente d'abord (req-1, toMillis=2)
        let _label = _rows[ 0 ].querySelector( ".identify-row-label" ).textContent;
        TEST.ASSERT.ok( _label.indexOf( "Perso 1" ) !== -1 && _label.indexOf( "Arcanique → Arcanes (Q)" ) !== -1, "La ligne cite perso + tradition → compétence (rang), obtenu : " + _label );
        let _btns = _rows[ 0 ].querySelectorAll( "button" );
        TEST.ASSERT.equal( _btns.length, 2, "Deux boutons : Révéler + Échec" );
        TEST.ASSERT.equal( _btns[ 0 ].textContent, "Révéler", "Premier bouton = Révéler" );
        TEST.ASSERT.equal( _btns[ 1 ].textContent, "Échec", "Second bouton = Échec" );
        // « Révéler » : unidentified=false dans le save + demande supprimée
        _btns[ 0 ].click();
        return TEST.wait( 200 );
    } ).then( function () {
        TEST.ASSERT.equal( _store.characters[ "perso-1" ].save.stuffs[ 0 ].unidentified, false, "Révéler : le marqueur unidentified passe à false dans le save" );
        TEST.ASSERT.ok( !_store.identify_requests[ "req-1" ], "Révéler : la demande req-1 est supprimée" );
        TEST.ASSERT.ok( document.getElementById( "identify-feedback" ).textContent.indexOf( "Révélé" ) !== -1, "Feedback 'Révélé', obtenu : " + document.getElementById( "identify-feedback" ).textContent );
        TEST.ASSERT.equal( document.querySelectorAll( "#identify-list .identify-row" ).length, 1, "La liste est re-rendue (1 demande restante)" );
        // « Échec » sur la demande restante : supprimée, rien révélé
        let _row2 = document.querySelector( "#identify-list .identify-row" );
        _row2.querySelectorAll( "button" )[ 1 ].click();
        return TEST.wait( 200 );
    } ).then( function () {
        TEST.ASSERT.ok( !_store.identify_requests[ "req-2" ], "Échec : la demande req-2 est supprimée" );
        TEST.ASSERT.equal( _store.characters[ "perso-2" ].save.stuffs[ 0 ].unidentified, true, "Échec : rien n'est révélé côté joueur" );
        TEST.ASSERT.ok( document.getElementById( "identify-feedback" ).textContent.indexOf( "raté" ) !== -1, "Feedback 'Test raté', obtenu : " + document.getElementById( "identify-feedback" ).textContent );
        TEST.ASSERT.equal( document.querySelectorAll( "#identify-list .identify-row" ).length, 0, "Plus aucune demande en attente" );
    } );
    return TEST.withCleanup( _promise, function () { _restore(); } );
} );
