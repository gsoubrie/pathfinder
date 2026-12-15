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

TEST.RUNNER.register( "[ADMIN] loot : tableau (%/objet/qté/magique), OU en dessous, runes multiples, héritage, envoi", function () {
    let _store = {
        "characters": {
            "perso-1": { "name": "Perso 1", "owner": "mj-uid", "save": { "uuid": "perso-1", "stuffs": [], "loot": [] } }
        },
        "users": { "mj-uid": { "email": "mj@test.local" } }
    };
    let _restore = TEST_stubAdminRemote( _store );
    let _rune1, _rune2;
    let _promise = Promise.resolve().then( function () {
        ADMIN.Main.loadBase();
        ADMIN.Main.loadLootTemplates();
        return TEST.wait( 200 );
    } ).then( function () {
        let _check = document.querySelector( ".row-check[data-char-id='perso-1']" );
        TEST.ASSERT.notNull( _check, "La ligne du personnage devrait etre rendue" );
        TEST_setChecked( _check, true );
        TEST.ASSERT.equal( document.getElementById( "selection-count" ).textContent, "1 / 1 cochés", "Le compteur de sélection suit, obtenu : " + document.getElementById( "selection-count" ).textContent );
        let _opts = document.querySelectorAll( "#loot-datalist-runes option" );
        TEST.ASSERT.ok( _opts.length >= 2, "La datalist des runes est remplie, obtenu : " + _opts.length );
        _rune1 = _opts[ 0 ].value;
        _rune2 = _opts[ 1 ].value;
        // template A « Voleur » : 1 ligne à 100 %, objet Dague
        document.getElementById( "loot-tpl-name" ).value = "Voleur";
        let _row = document.querySelector( "#loot-tpl-lines .loot-form-line" );
        TEST.ASSERT.notNull( _row, "Le tableau démarre avec une ligne" );
        TEST.ASSERT.isNull( _row.querySelector( ".loot-alts" ), "Pas de OU à 100 %" );
        TEST_setInputValue( _row.querySelector( ".loot-line-item" ), "Dague" );
        TEST.ASSERT.equal( document.getElementById( "loot-tpl-syntax" ).textContent, "Dague", "La syntaxe générée suit, obtenu : " + document.getElementById( "loot-tpl-syntax" ).textContent );
        ADMIN.Main.saveLootTemplate();
        return TEST.wait( 150 );
    } ).then( function () {
        let _items = ( _store[ "admin_loot_templates" ] || {} )[ "mj-uid" ].items;
        TEST.ASSERT.notNull( _items, "Le doc admin_loot_templates/mj-uid devrait etre ecrit" );
        TEST.ASSERT.equal( _items.length, 1, "1 template enregistré" );
        TEST.ASSERT.equal( _items[ 0 ].lines[ 0 ].text, "Dague", "Ligne générée depuis le tableau, obtenu : " + _items[ 0 ].lines[ 0 ].text );
        // template B « Assassin » : hérite de Voleur + ligne à 25 % avec OU et 2 runes
        document.getElementById( "loot-tpl-name" ).value = "Assassin";
        let _sel = document.getElementById( "loot-tpl-inherit" );
        _sel.value = "Voleur";
        ADMIN.Main.addLootInherit();
        TEST.ASSERT.equal( document.querySelectorAll( "#loot-tpl-inherits .loot-inherit-chip" ).length, 1, "La chip d'héritage est posée" );
        TEST_setInputValue( document.querySelector( "#loot-tpl-lines .loot-form-line .loot-line-item" ), "Épée longue" );
        // % à 25 -> la section OU apparaît sous la ligne
        TEST_setInputValue( document.querySelector( "#loot-tpl-lines .loot-form-line .loot-line-pct" ), "25" );
        let _alts = document.querySelector( "#loot-tpl-lines .loot-form-line .loot-alts" );
        TEST.ASSERT.notNull( _alts, "La section OU apparaît quand % < 100" );
        _alts.querySelector( ".loot-alt-add" ).click();
        let _alt = document.querySelector( "#loot-tpl-lines .loot-form-line .loot-alt-row" );
        TEST.ASSERT.notNull( _alt, "Un OU a été ajouté sous la ligne" );
        TEST_setInputValue( _alt.querySelector( ".loot-line-item" ), "Dague" );
        TEST_setInputValue( _alt.querySelector( ".loot-line-pct" ), "50" );
        TEST.ASSERT.notNull( _alt.querySelector( ".loot-line-magic input" ), "Le OU a la même colonne Magique (!) que la ligne principale" );
        TEST.ASSERT.notNull( _alt.querySelector( ".loot-line-qty" ), "Le OU a la même colonne Qté" );
        let _main_w = document.querySelector( "#loot-tpl-lines .loot-form-line" ).getBoundingClientRect().width;
        let _alt_w  = _alt.getBoundingClientRect().width;
        TEST.ASSERT.ok( Math.abs( _main_w - _alt_w ) < 2, "La ligne OU fait la même largeur que la ligne principale, obtenu : " + _main_w + " vs " + _alt_w );
        // magique (!) -> la rangée de runes apparaît, on en ajoute 2
        TEST_setChecked( document.querySelector( "#loot-tpl-lines .loot-form-line .loot-line-magic input" ), true );
        let _brow = document.querySelector( "#loot-tpl-lines .loot-form-line .loot-bonus-row" );
        TEST.ASSERT.notNull( _brow, "La rangée de runes apparaît quand Magique est coché" );
        TEST_setInputValue( _brow.querySelector( ".loot-bonus-input" ), _rune1 );
        _brow.querySelector( ".loot-bonus-add" ).click();
        TEST_setInputValue( document.querySelector( "#loot-tpl-lines .loot-form-line .loot-bonus-input" ), _rune2 );
        document.querySelector( "#loot-tpl-lines .loot-form-line .loot-bonus-add" ).click();
        TEST.ASSERT.equal( document.querySelectorAll( "#loot-tpl-lines .loot-form-line > .loot-bonus-row .loot-bonus-chip" ).length, 2, "2 runes posées sur l'objet magique" );
        // le OU peut être magique lui aussi : sa propre rangée de runes apparaît en dessous
        let _altrow = document.querySelector( "#loot-tpl-lines .loot-form-line .loot-alt-row" );
        TEST_setChecked( _altrow.querySelector( ".loot-line-magic input" ), true );
        let _abrow = document.querySelector( "#loot-tpl-lines .loot-form-line .loot-alt-row > .loot-bonus-row" );
        TEST.ASSERT.notNull( _abrow, "La rangée de runes du OU apparaît quand son Magique est coché" );
        TEST_setInputValue( _abrow.querySelector( ".loot-bonus-input" ), _rune1 );
        _abrow.querySelector( ".loot-bonus-add" ).click();
        TEST.ASSERT.equal( document.querySelectorAll( "#loot-tpl-lines .loot-form-line .loot-alt-row .loot-bonus-chip" ).length, 1, "1 rune posée sur le OU magique" );
        // un OU à 100 % n'est pas affiché (même règle que la ligne principale à 100 %)
        document.querySelector( "#loot-tpl-lines .loot-form-line .loot-alts .loot-alt-add" ).click();
        TEST.ASSERT.equal( document.querySelectorAll( "#loot-tpl-lines .loot-form-line .loot-alt-row" ).length, 2, "Un 2e OU a été ajouté, obtenu : " + document.querySelectorAll( "#loot-tpl-lines .loot-form-line .loot-alt-row" ).length );
        let _alt2 = document.querySelectorAll( "#loot-tpl-lines .loot-form-line .loot-alt-row" )[ 1 ];
        TEST_setInputValue( _alt2.querySelector( ".loot-line-item" ), "Bâton" );
        TEST_setInputValue( document.querySelectorAll( "#loot-tpl-lines .loot-form-line .loot-alt-row .loot-line-pct" )[ 1 ], "100" );
        TEST.ASSERT.equal( document.querySelectorAll( "#loot-tpl-lines .loot-form-line .loot-alt-row" ).length, 1, "Le OU passé à 100 % n'est plus affiché, obtenu : " + document.querySelectorAll( "#loot-tpl-lines .loot-form-line .loot-alt-row" ).length );
        // syntaxe générée : ! 25% Épée longue (rune1, rune2) / ! 50% Dague (rune1)
        let _expected = "! 25% Épée longue (" + _rune1.replace( / \(rune\)$/, "" ) + ", " + _rune2.replace( / \(rune\)$/, "" ) + ") / ! 50% Dague (" + _rune1.replace( / \(rune\)$/, "" ) + ")";
        let _syntax = document.getElementById( "loot-tpl-syntax" ).textContent;
        TEST.ASSERT.equal( _syntax, _expected, "Syntaxe générée avec OU et runes, obtenu : " + _syntax );
        TEST.ASSERT.ok( _syntax.indexOf( "Bâton" ) === -1, "Le OU à 100 % est exclu de la syntaxe générée, obtenu : " + _syntax );
        ADMIN.Main.saveLootTemplate();
        return TEST.wait( 150 );
    } ).then( function () {
        let _tpls = _store[ "admin_loot_templates" ][ "mj-uid" ].items;
        TEST.ASSERT.equal( _tpls.length, 2, "2 templates enregistrés" );
        TEST.ASSERT.deepEqual( _tpls[ 1 ].inherits, [ "Voleur" ], "Assassin hérite de Voleur" );
        TEST.ASSERT.ok( _tpls[ 1 ].lines[ 0 ].text.indexOf( "! 25% Épée longue (" ) === 0, "Ligne magique : « ! » + % + runes, obtenu : " + _tpls[ 1 ].lines[ 0 ].text );
        TEST.ASSERT.ok( _tpls[ 1 ].lines[ 0 ].text.indexOf( " / ! 50% Dague (" ) !== -1, "Le OU magique est dans la syntaxe, obtenu : " + _tpls[ 1 ].lines[ 0 ].text );
        TEST.ASSERT.ok( _tpls[ 1 ].lines[ 0 ].text.indexOf( "Bâton" ) === -1, "Le OU à 100 % n'est pas sauvegardé, obtenu : " + _tpls[ 1 ].lines[ 0 ].text );
        // template C purement hérité : sauvegarde acceptée
        document.getElementById( "loot-tpl-name" ).value = "Assassin pur";
        let _sel2 = document.getElementById( "loot-tpl-inherit" );
        _sel2.value = "Assassin";
        ADMIN.Main.addLootInherit();
        ADMIN.Main.saveLootTemplate();
        return TEST.wait( 150 );
    } ).then( function () {
        let _tpls = _store[ "admin_loot_templates" ][ "mj-uid" ].items;
        TEST.ASSERT.equal( _tpls.length, 3, "3 templates (le purement hérité est accepté)" );
        TEST.ASSERT.deepEqual( _tpls[ 2 ].lines, [], "Template C : aucune ligne propre" );
        TEST.ASSERT.deepEqual( _tpls[ 2 ].inherits, [ "Assassin" ], "Template C hérite de Assassin" );
        let _resC = LOOT.resolveTemplate( _tpls[ 2 ], _tpls );
        TEST.ASSERT.ok( _resC.lines.length >= 2, "Résolution en chaîne : lignes héritées cumulées, obtenu : " + _resC.lines.length );
        // coche le template B (index 1) et envoie
        let _check_tpl = document.querySelector( ".loot-tpl-check[data-loot-index='1']" );
        TEST.ASSERT.notNull( _check_tpl, "La case du template B est rendue" );
        TEST_setChecked( _check_tpl, true );
        ADMIN.Main.sendLoot();
        return TEST.wait( 400 );
    } ).then( function () {
        let _loot = _store.characters[ "perso-1" ].save.loot;
        TEST.ASSERT.equal( _loot.length, 1, "Une entrée de loot poussée dans le save du perso coché" );
        TEST.ASSERT.equal( _loot[ 0 ].name, "Assassin", "Nom de l'entrée = nom du template" );
        // le template Voleur (hérité, 100 %) est toujours là ; la ligne 25 % est tirée au hasard
        TEST.ASSERT.ok( _loot[ 0 ].lines.some( function ( l ) { return l.item === "Dague" && !l.unidentified; } ), "La ligne héritée « Dague » (toujours) est présente, obtenu : " + JSON.stringify( _loot[ 0 ].lines ) );
        _loot[ 0 ].lines.forEach( function ( l ) {
            TEST.ASSERT.ok( !!l.kind, "Chaque ligne tirée porte son kind corrélé, obtenu : " + JSON.stringify( l ) );
        } );
        TEST.ASSERT.ok( !!_store[ "loot_claims" ] && !!_store[ "loot_claims" ][ _loot[ 0 ].uuid ], "Le doc loot_claims du tirage est créé" );
        TEST.ASSERT.equal( document.querySelectorAll( "#loot-journal-body .loot-journal-card" ).length, 1, "Le journal affiche le tirage" );
        TEST.ASSERT.ok( document.getElementById( "loot-feedback" ).textContent.length > 0, "Le feedback d'envoi est affiché" );
    } );
    return TEST.withCleanup( _promise, function () { _restore(); } );
} );

TEST.RUNNER.register( "[ADMIN] loot : édition d'un vieux template avec ligne en dés = lecture seule", function () {
    let _store = {
        "characters": {},
        "admin_loot_templates": {
            "mj-uid": { "owner": "mj-uid", "items": [ { "name": "Vieux", "lines": [ { "text": "2d6 Potion de soins" }, { "text": "10 pa" } ], "coins": {} } ] }
        }
    };
    let _restore = TEST_stubAdminRemote( _store );
    let _promise = Promise.resolve().then( function () {
        ADMIN.Main.loadLootTemplates();
        return TEST.wait( 150 );
    } ).then( function () {
        TEST.ASSERT.equal( document.querySelectorAll( "#loot-tpl-list .loot-tpl-row" ).length, 1, "Le template chargé est listé" );
        ADMIN.Main.editLootTemplate( 0 );
        return TEST.wait( 100 );
    } ).then( function () {
        let _legacy = document.querySelector( "#loot-tpl-lines .loot-form-line--legacy .loot-line-syntax" );
        TEST.ASSERT.notNull( _legacy, "La ligne en dés est rendue en lecture seule" );
        TEST.ASSERT.equal( _legacy.textContent, "2d6 Potion de soins", "Le texte brut est conservé, obtenu : " + ( _legacy && _legacy.textContent ) );
        TEST.ASSERT.ok( document.querySelector( "#loot-tpl-coins .loot-coin-line" ), "La ligne monnaie est rechargée dans la section argent" );
        ADMIN.Main.saveLootTemplate();
        return TEST.wait( 150 );
    } ).then( function () {
        let _tpl = _store[ "admin_loot_templates" ][ "mj-uid" ].items[ 0 ];
        TEST.ASSERT.equal( _tpl.lines[ 0 ].text, "2d6 Potion de soins", "La ligne en dés est réenregistrée telle quelle" );
        TEST.ASSERT.equal( _tpl.coins.pa, 10, "La monnaie fixe est réenregistrée dans coins" );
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

TEST.RUNNER.register( "[ADMIN] loot : picker d'objets (puces type, filtres tags, tresors, runes)", function () {
    let _store = { "characters": {}, "admin_loot_templates": { "mj-uid": { "owner": "mj-uid", "items": [] } } };
    let _restore = TEST_stubAdminRemote( _store );
    let _sword = null;
    function _overlay() { return document.querySelector( ".loot-picker-overlay" ); }
    function _plain( d ) { return String( d || "" ).replace( /<[^>]+>/g, " " ).replace( /\s+/g, " " ).toLowerCase(); }
    function _sentinel() { return _overlay().querySelector( ".lp-sentinel:not(.lp-sentinel--done)" ); }
    function _drain() {
        let guard = 0;
        while ( _sentinel() && guard++ < 300 ) { _sentinel().click(); }
    }
    function _cardByName( name ) {
        let cards = _overlay().querySelectorAll( ".lp-card" );
        for ( let i = 0; i < cards.length; i++ ) {
            let n = cards[ i ].querySelector( ".lp-name" );
            if ( n && n.childNodes[ 0 ] && n.childNodes[ 0 ].textContent === name ) { return cards[ i ]; }
        }
        return null;
    }
    function _pickCard( name ) {
        let card  = _cardByName( name );
        let guard = 0;
        while ( !card && _sentinel() && guard++ < 300 ) {
            _sentinel().click();
            card = _cardByName( name );
        }
        TEST.ASSERT.notNull( card, "La carte « " + name + " » devrait etre rendue" );
        card.querySelector( ".lp-add" ).click();
    }
    function _setFilter( text ) {
        let q = _overlay().querySelector( ".lp-q" );
        TEST_setInputValue( q, text );
        q.dispatchEvent( new KeyboardEvent( "keydown", { "key": "Enter", "bubbles": true } ) );
    }
    function _count() { return parseInt( _overlay().querySelector( ".lp-count" ).textContent, 10 ) || 0; }
    let _promise = Promise.resolve().then( function () {
        ADMIN.Main.loadLootTemplates();
        return TEST.wait( 150 );
    } ).then( function () {
        document.getElementById( "loot-tpl-name" ).value = "Picker";
        // ouvre le picker depuis la ligne 1
        document.querySelector( "#loot-tpl-lines .loot-form-line .loot-item-pick" ).click();
        TEST.ASSERT.equal( _overlay().style.display, "flex", "Le picker s'ouvre" );
        TEST.ASSERT.equal( _overlay().querySelectorAll( ".lp-chip" ).length, 9, "9 puces de type (Tous + 6 kinds + Trésors + Runes), obtenu : " + _overlay().querySelectorAll( ".lp-chip" ).length );
        // puce Armes -> pose la Dague
        _overlay().querySelector( ".lp-chip[data-kind='weapon']" ).click();
        TEST.ASSERT.ok( _overlay().querySelectorAll( ".lp-card" ).length > 0, "La puce Armes rend des cartes" );
        _pickCard( "Dague" );
        TEST.ASSERT.equal( _overlay().style.display, "none", "Le picker se ferme apres le + (mode item)" );
        let _input = document.querySelector( "#loot-tpl-lines .loot-form-line .loot-line-item" );
        TEST.ASSERT.equal( _input.value, "Dague", "L'input de la ligne recoit le nom choisi, obtenu : " + _input.value );
        TEST.ASSERT.equal( document.getElementById( "loot-tpl-syntax" ).textContent, "Dague", "La syntaxe suit, obtenu : " + document.getElementById( "loot-tpl-syntax" ).textContent );
        // filtre tag contenu + case Magique : compte calcule depuis STUFFS
        document.querySelector( "#loot-tpl-lines .loot-form-line .loot-item-pick" ).click();
        _setFilter( "venin" );
        TEST.ASSERT.equal( _overlay().querySelectorAll( ".lp-af-tag" ).length, 1, "Le tag de filtre est pose" );
        TEST_setChecked( _overlay().querySelector( "#lp-f-magic" ), true );
        let _expected = STUFFS.filter( function ( e ) {
            if ( / \(rune\)$/.test( e.name || "" ) ) { return false; }
            if ( ( e.traits || [] ).indexOf( "Magique" ) === -1 ) { return false; }
            let hay = ( ( e.name || "" ) + " " + ( e.traits || [] ).join( " " ) + " " + ( e.price || "" ) + " " + STUFFS.getKeyLineText( e ) + " " + _plain( e.description ) ).toLowerCase();
            return hay.indexOf( "venin" ) !== -1;
        } ).length;
        _drain();
        TEST.ASSERT.equal( _count(), _expected, "Filtre tag contenu + Magique : attendu calcule sur STUFFS = " + _expected + ", obtenu : " + _count() );
        // le x du tag retire le filtre
        _overlay().querySelector( ".lp-af-x" ).click();
        TEST.ASSERT.equal( _overlay().querySelectorAll( ".lp-af-tag" ).length, 0, "Le tag est retire" );
        TEST_setChecked( _overlay().querySelector( "#lp-f-magic" ), false );
        // puce Trésors : que des noms de ADMIN_ITEMS.treasure
        _overlay().querySelector( ".lp-chip[data-kind='treasure']" ).click();
        _drain();
        let _tset = {}; ( ADMIN_ITEMS.treasure || [] ).forEach( function ( n ) { _tset[ n ] = true; } );
        let _cards = _overlay().querySelectorAll( ".lp-card" );
        TEST.ASSERT.ok( _cards.length > 0, "La puce Trésors rend des cartes, obtenu : " + _cards.length );
        let _all_treasure = true;
        for ( let i = 0; i < _cards.length; i++ ) {
            let n = _cards[ i ].querySelector( ".lp-name" ).childNodes[ 0 ].textContent;
            if ( !_tset[ n ] ) { _all_treasure = false; }
        }
        TEST.ASSERT.ok( _all_treasure, "Toutes les cartes Trésors sont dans ADMIN_ITEMS.treasure" );
        // les objets maison (STUFFS_CUSTOM) sont dans le picker, filtrables par le tag home_made
        _overlay().querySelector( ".lp-chip[data-kind='all']" ).click();
        _setFilter( "home_made" );
        _drain();
        let _home = _cardByName( "Billes de fronde (x10)" );
        TEST.ASSERT.notNull( _home, "L'objet maison « Billes de fronde (x10) » est listé via le tag home_made" );
        TEST.ASSERT.notNull( _cardByName( "Flèches (x10)" ), "L'objet maison « Flèches (x10) » est listé via le tag home_made" );
        TEST.ASSERT.ok( _count() >= 2, "Au moins 2 objets maison, obtenu : " + _count() );
        _overlay().querySelector( ".lp-af-x" ).click();
                // pose un objet MAGIQUE : la case ! se coche toute seule + la sous-ligne runes apparait
        _overlay().querySelector( ".lp-chip[data-kind='all']" ).click();
        // une arme magique du dataset, au nom sans apostrophe (filtre tag fiable)
        _sword = STUFFS.find( function ( e ) { return e[ "Dégâts" ] !== undefined && ( e.traits || [] ).indexOf( "Magique" ) !== -1 && ( e.name || "" ).indexOf( String.fromCharCode(39) ) === -1; } );
        TEST.ASSERT.notNull( _sword, "Une arme magique 'épée longue' existe dans STUFFS" );
        _setFilter( _sword.name.toLowerCase() );
        _pickCard( _sword.name );
        let _row = document.querySelector( "#loot-tpl-lines .loot-form-line" );
        TEST.ASSERT.equal( _row.querySelector( ".loot-line-item" ).value, _sword.name, "L'objet magique remplit la ligne, obtenu : " + _row.querySelector( ".loot-line-item" ).value );
        TEST.ASSERT.ok( _row.querySelector( ".loot-line-magic input" ).checked, "La case Magique (!) est cochee automatiquement" );
        TEST.ASSERT.notNull( _row.querySelector( ".loot-bonus-row" ), "La sous-ligne des runes apparait" );
        let _syn = document.getElementById( "loot-tpl-syntax" ).textContent;
        TEST.ASSERT.equal( _syn, "! " + _sword.name, "La syntaxe porte le ! magique, obtenu : " + _syn );
        // picker de runes depuis la sous-ligne : pose "Puissance d'arme +1 (rune)"
        _row.querySelector( ".loot-bonus-pick" ).click();
        TEST.ASSERT.equal( _overlay().style.display, "flex", "Le picker de runes s'ouvre" );
        TEST.ASSERT.ok( _overlay().querySelector( ".loot-picker-title" ).textContent.indexOf( "rune" ) !== -1, "Le titre dit 'Choisir une rune'" );
        TEST.ASSERT.ok( _overlay().querySelector( ".lp-chip[data-kind='rune']" ).classList.contains( "active" ), "La puce Runes est forcee active" );
        _setFilter( "puissance d'arme +1" );
        _pickCard( "Puissance d'arme +1 (rune)" );
        TEST.ASSERT.equal( _overlay().style.display, "flex", "Le picker reste ouvert en mode rune (plusieurs runes possibles)" );
        _overlay().querySelector( ".lp-close" ).click();
        let _chip = document.querySelector( "#loot-tpl-lines .loot-form-line .loot-bonus-chip" );
        TEST.ASSERT.notNull( _chip, "La chip de rune est posee" );
        TEST.ASSERT.equal( _chip.childNodes[ 0 ].textContent, "(Puissance d" + String.fromCharCode(39) + "arme +1)", "Le suffixe rune est strippe sur la chip, obtenu : " + ( _chip && _chip.childNodes[ 0 ].textContent ) );
        _syn = document.getElementById( "loot-tpl-syntax" ).textContent;
        TEST.ASSERT.equal( _syn, "! " + _sword.name + " (Puissance d'arme +1)", "Syntaxe finale objet magique + rune, obtenu : " + _syn );
        ADMIN.Main.saveLootTemplate();
        return TEST.wait( 200 );
    } ).then( function () {
        let _tpl = _store[ "admin_loot_templates" ][ "mj-uid" ].items[ 0 ];
        TEST.ASSERT.notNull( _tpl, "Le template est enregistre" );
        TEST.ASSERT.equal( _tpl.lines[ 0 ].text, "! " + _sword.name + " (Puissance d'arme +1)", "La ligne sauvegardee porte ! + objet + rune, obtenu : " + _tpl.lines[ 0 ].text );
    } );
    return TEST.withCleanup( _promise, function () { _restore(); LOOTPICKER.close(); } );
} );
