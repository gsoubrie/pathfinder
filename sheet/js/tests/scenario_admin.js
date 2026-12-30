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

// Lignes générées depuis le formulaire, lues dans le textarea de configuration
// après « ↻ MAJ depuis le formulaire » (en-têtes nom:/hérite de:/note: écartés) —
// remplace l'ancienne ligne « Syntaxe générée » retirée de la popup.
function TEST_lootLineTexts() {
    ADMIN.Main.refreshLootImportText();
    let _lines = document.getElementById( "loot-import-text" ).value.split( "\n" );
    return _lines.filter( function ( t ) {
        return t.indexOf( "nom: " ) !== 0 && t.indexOf( "hérite de: " ) !== 0 && t.indexOf( "note: " ) !== 0;
    } ).join( "\n" );
}

function TEST_setChecked( el, value ) {
    el.checked = value;
    el.dispatchEvent( new Event( "change", { "bubbles": true } ) );
}

function TEST_clickGroupChip( chip ) {
    // chip = <label class="group-chip"> : on bascule sa case à cocher
    let _input = chip.querySelector( "input[type='checkbox']" );
    TEST_setChecked( _input, !_input.checked );
}

TEST.RUNNER.register( "[ADMIN] boot : onglets, formulaire loot initialisé, datalists remplies, panneau identify", function () {
    TEST.ASSERT.ok( !!window.ADMIN && !!ADMIN.Main, "ADMIN.Main devrait etre defini" );
    let _tabs = document.querySelectorAll( "#tabs-bar .tab" );
    TEST.ASSERT.equal( _tabs.length, 5, "5 onglets (admin/preparations/loot/drafts/identify), obtenu : " + _tabs.length );
    TEST.ASSERT.notNull( document.getElementById( "pane-loot" ), "Le panneau loot existe" );
    TEST.ASSERT.notNull( document.getElementById( "pane-identify" ), "Le panneau identify existe" );
    TEST.ASSERT.notNull( document.getElementById( "sel-panel" ), "Le panneau latéral de sélection commun existe" );
    TEST.ASSERT.notNull( document.getElementById( "sel-list" ), "La liste cochable du panneau latéral existe" );
    // formulaire guidé initialisé avec UNE ligne de contenu
    TEST.ASSERT.equal( document.querySelectorAll( "#loot-tpl-lines .loot-form-line" ).length, 1, "Le formulaire loot démarre avec 1 ligne" );
    // datalists remplies depuis le dataset STUFFS (base commune admin/joueur)
    TEST.ASSERT.ok( document.querySelectorAll( "#loot-datalist-all option" ).length > 100, "La datalist des objets est remplie depuis STUFFS, obtenu : " + document.querySelectorAll( "#loot-datalist-all option" ).length );
    TEST.ASSERT.ok( document.querySelector( "#pane-identify .identify-hint" ).textContent.indexOf( "Identifier une magie" ) !== -1, "L'astuce PF2 est affichée dans le panneau identify" );
    TEST.ASSERT.notNull( document.getElementById( "identify-refresh" ), "Le panneau identify porte un bouton 🔄 Relire (pas obligé de changer d'onglet)" );
    // datalist des traits de lot : « onirique » ET « onirique_free » suggérés
    let _trait_options = Array.prototype.map.call( document.querySelectorAll( "#draft-traits-datalist option" ), function ( o ) { return o.value; } );
    TEST.ASSERT.ok( _trait_options.indexOf( "onirique" ) !== -1, "La datalist des traits suggère « onirique », obtenu : " + _trait_options.join( "," ) );
    TEST.ASSERT.ok( _trait_options.indexOf( LOOT.ONIRIQUE_FREE_KEY ) !== -1, "La datalist des traits suggère « onirique_free », obtenu : " + _trait_options.join( "," ) );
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

TEST.RUNNER.register( "[ADMIN] loot : tableau (%/objet/qté/magique), OU en dessous, runes multiples, héritage, lot + drop", function () {
    let _store = {
        "characters": {
            "perso-1": { "name": "Perso 1", "owner": "mj-uid", "save": { "uuid": "perso-1", "stuffs": [], "loot": [] } }
        },
        "users": { "mj-uid": { "email": "mj@test.local" } },
        "admin_groups": { "mj-uid": { "owner": "mj-uid", "items": [ { "name": "Team", "character_ids": [ "perso-1" ] } ] } }
    };
    let _restore = TEST_stubAdminRemote( _store );
    let _rune1, _rune2;
    let _promise = Promise.resolve().then( function () {
        ADMIN.Main.loadBase();
        ADMIN.Main.loadLootTemplates();
        ADMIN.Main.loadGroups();
        return TEST.wait( 200 );
    } ).then( function () {
        TEST.ASSERT.ok( !!document.querySelector( "#characters-body .table-empty" ), "Tableau vide sans groupe choisi (placeholder)" );
        TEST_clickGroupChip( document.querySelector( "#groups-chips .group-chip" ) );
        let _check = document.querySelector( ".row-check[data-char-id='perso-1']" );
        TEST.ASSERT.notNull( _check, "La ligne du personnage devrait etre rendue" );
        let _status = document.getElementById( "login-status" );
        TEST.ASSERT.ok( _status.textContent.indexOf( "Lecture refusée" ) === -1, "loadBase ne doit pas tomber en « Lecture refusée » (régression appel fantôme), obtenu : " + _status.textContent );
        TEST.ASSERT.ok( _status.textContent.indexOf( "chargés" ) !== -1 && _status.className.indexOf( "ok" ) !== -1, "loadBase se termine sur le statut « chargés » (ok), obtenu : " + _status.className + " / " + _status.textContent );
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
        TEST.ASSERT.equal( TEST_lootLineTexts(), "Dague", "La configuration générée suit, obtenu : " + TEST_lootLineTexts() );
        ADMIN.Main.saveLootTemplate();
        return TEST.wait( 150 );
    } ).then( function () {
        let _items = ( _store[ "admin_loot_templates" ] || {} )[ "mj-uid" ].items;
        TEST.ASSERT.notNull( _items, "Le doc admin_loot_templates/mj-uid devrait etre ecrit" );
        TEST.ASSERT.equal( _items.length, 1, "1 template enregistré" );
        TEST.ASSERT.equal( _items[ 0 ].lines[ 0 ].text, "Dague", "Ligne générée depuis le tableau, obtenu : " + _items[ 0 ].lines[ 0 ].text );
        // « Enregistrer » ne quitte pas la popup : reset explicite du formulaire
        // (reste ouverte) pour créer le template suivant
        ADMIN.Main.openLootTemplatePopup();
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
        let _syntax = TEST_lootLineTexts();
        TEST.ASSERT.equal( _syntax, _expected, "Configuration générée avec OU et runes, obtenu : " + _syntax );
        TEST.ASSERT.ok( _syntax.indexOf( "Bâton" ) === -1, "Le OU à 100 % est exclu de la configuration générée, obtenu : " + _syntax );
        ADMIN.Main.saveLootTemplate();
        return TEST.wait( 150 );
    } ).then( function () {
        let _tpls = _store[ "admin_loot_templates" ][ "mj-uid" ].items;
        TEST.ASSERT.equal( _tpls.length, 2, "2 templates enregistrés" );
        TEST.ASSERT.deepEqual( _tpls[ 1 ].inherits, [ "Voleur" ], "Assassin hérite de Voleur" );
        TEST.ASSERT.ok( _tpls[ 1 ].lines[ 0 ].text.indexOf( "! 25% Épée longue (" ) === 0, "Ligne magique : « ! » + % + runes, obtenu : " + _tpls[ 1 ].lines[ 0 ].text );
        TEST.ASSERT.ok( _tpls[ 1 ].lines[ 0 ].text.indexOf( " / ! 50% Dague (" ) !== -1, "Le OU magique est dans la syntaxe, obtenu : " + _tpls[ 1 ].lines[ 0 ].text );
        TEST.ASSERT.ok( _tpls[ 1 ].lines[ 0 ].text.indexOf( "Bâton" ) === -1, "Le OU à 100 % n'est pas sauvegardé, obtenu : " + _tpls[ 1 ].lines[ 0 ].text );
        // nouvelle création : reset du formulaire (la popup reste ouverte)
        ADMIN.Main.openLootTemplatePopup();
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
        // génère un lot depuis le template B (index 1), puis drop sur le perso coché
        document.querySelector( "#draft-tpl" ).value = "1";
        ADMIN.Main.generateDraft();
        return TEST.wait( 300 );
    } ).then( function () {
        let _drafts = _store[ "admin_loot_drafts" ][ "mj-uid" ].items;
        TEST.ASSERT.equal( _drafts.length, 1, "Un lot généré depuis le template B" );
        let _entry = _drafts[ 0 ].entries[ 0 ].entry;
        TEST.ASSERT.equal( _entry.name, "Assassin", "Nom de l'entrée = nom du template quand le nom du lot est vide" );
        TEST.ASSERT.equal( _entry.display_name, "Assassin", "Sans nom de lot ni commentaire, le nom joueur = le template" );
        // le template Voleur (hérité, 100 %) est toujours là ; la ligne 25 % est tirée au hasard
        TEST.ASSERT.ok( _entry.lines.some( function ( l ) { return l.item === "Dague" && !l.unidentified; } ), "La ligne héritée « Dague » (toujours) est présente, obtenu : " + JSON.stringify( _entry.lines ) );
        _entry.lines.forEach( function ( l ) {
            TEST.ASSERT.ok( !!l.kind, "Chaque ligne tirée porte son kind corrélé, obtenu : " + JSON.stringify( l ) );
        } );
        ADMIN.Main.sendDraftEntry( 0, 0 );
        return TEST.wait( 400 );
    } ).then( function () {
        let _loot = _store.characters[ "perso-1" ].save.loot;
        TEST.ASSERT.equal( _loot.length, 1, "Une entrée de loot poussée dans le save du perso coché (drop du lot)" );
        TEST.ASSERT.ok( !!_store[ "loot_claims" ] && !!_store[ "loot_claims" ][ _loot[ 0 ].uuid ], "Le doc loot_claims du tirage est créé" );
        TEST.ASSERT.ok( document.querySelectorAll( "#loot-journal-body .loot-journal-entry" ).length >= 1, "Le journal affiche l'envoi" );
        ADMIN.Main.cancelLootTemplateEdit();   // laisse la popup fermée pour la suite
    } );
    return TEST.withCleanup( _promise, function () { _restore(); } );
} );

TEST.RUNNER.register( "[ADMIN] loot : édition d'un vieux template avec ligne en dés = ligne éditable (champ Nombre « 2d6 »)", function () {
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
        TEST.ASSERT.equal( document.querySelectorAll( "#loot-tpl-lines .loot-form-line--legacy" ).length, 0, "Plus de ligne legacy en lecture seule" );
        let _row = document.querySelectorAll( "#loot-tpl-lines .loot-form-line" )[ 0 ];
        TEST.ASSERT.equal( _row.querySelector( ".loot-line-qty" ).value, "2d6", "La ligne en dés remplit le champ Nombre, obtenu : " + _row.querySelector( ".loot-line-qty" ).value );
        TEST.ASSERT.equal( _row.querySelector( ".loot-line-item" ).value, "Potion de soins", "L'objet est éditable, obtenu : " + _row.querySelector( ".loot-line-item" ).value );
        TEST.ASSERT.ok( document.querySelector( "#loot-tpl-coins .loot-coin-line" ), "La ligne monnaie est rechargée dans la section argent" );
        ADMIN.Main.saveLootTemplate( true );
        return TEST.wait( 150 );
    } ).then( function () {
        let _tpl = _store[ "admin_loot_templates" ][ "mj-uid" ].items[ 0 ];
        TEST.ASSERT.equal( _tpl.lines[ 0 ].text, "2d6 Potion de soins", "La ligne en dés est réenregistrée telle quelle, obtenu : " + _tpl.lines[ 0 ].text );
        TEST.ASSERT.equal( _tpl.coins.pa, 10, "La monnaie fixe est réenregistrée dans coins" );
    } );
    return TEST.withCleanup( _promise, function () { _restore(); } );
} );

TEST.RUNNER.register( "[ADMIN] loot : trait de destination « onirique » posé dans « Générer le tirage » uniquement, jamais sur le template ni l'envoi direct", function () {
    let _store = {
        "characters": {
            "perso-1": { "name": "Perso 1", "owner": "mj-uid", "save": { "uuid": "perso-1", "stuffs": [], "loot": [] } }
        },
        "users": { "mj-uid": { "email": "mj@test.local" } },
        "admin_groups": { "mj-uid": { "owner": "mj-uid", "items": [ { "name": "Team", "character_ids": [ "perso-1" ] } ] } },
        "admin_loot_templates": { "mj-uid": { "owner": "mj-uid", "items": [] } },
        "admin_loot_drafts": { "mj-uid": { "owner": "mj-uid", "items": [] } }
    };
    let _restore = TEST_stubAdminRemote( _store );
    let _promise = Promise.resolve().then( function () {
        ADMIN.Main.loadBase();
        ADMIN.Main.loadLootTemplates();
        ADMIN.Main.loadGroups();
        ADMIN.Main.loadDrafts();
        return TEST.wait( 200 );
    } ).then( function () {
        // PAS de select destination dans le formulaire de template NI dans le panneau d'envoi direct
        TEST.ASSERT.isNull( document.getElementById( "loot-tpl-destination" ), "Le formulaire de template n'a PAS de champ destination" );
        TEST.ASSERT.isNull( document.getElementById( "loot-send-destination" ), "Le panneau d'envoi direct n'a PAS de champ destination" );
        TEST.ASSERT.isNull( document.getElementById( "draft-destination" ), "Plus de select destination dans « Générer un lot »" );
        // un bouton « + Ajouter un trait » + sa popup de saisie libre
        TEST.ASSERT.notNull( document.getElementById( "draft-trait-add-btn" ), "Le bouton « + Ajouter un trait » existe" );
        TEST.ASSERT.equal( document.querySelectorAll( "#draft-traits .loot-trait-chip" ).length, 0, "Aucun trait au départ" );
        document.getElementById( "draft-trait-add-btn" ).click();
        let _pop = document.getElementById( "draft-trait-popup" );
        TEST.ASSERT.equal( _pop.style.display, "flex", "La popup d'ajout de trait s'ouvre" );
        TEST_setInputValue( document.getElementById( "draft-trait-input" ), "onirique" );
        ADMIN.Main.commitDraftTrait();
        TEST.ASSERT.equal( _pop.style.display, "none", "La popup se referme après l'ajout" );
        TEST.ASSERT.notNull( document.querySelector( "#draft-traits .loot-trait-chip[data-trait='onirique']" ), "Le trait « onirique » est listé" );
        // un second trait libre, puis retrait par la croix
        ADMIN.Main.openDraftTraitPopup();
        TEST_setInputValue( document.getElementById( "draft-trait-input" ), "feu" );
        ADMIN.Main.commitDraftTrait();
        TEST.ASSERT.equal( document.querySelectorAll( "#draft-traits .loot-trait-chip" ).length, 2, "2 traits listés" );
        document.querySelector( "#draft-traits .loot-trait-chip[data-trait='feu'] .loot-trait-remove" ).click();
        TEST.ASSERT.equal( document.querySelectorAll( "#draft-traits .loot-trait-chip" ).length, 1, "La croix retire le trait" );
        TEST.ASSERT.isNull( document.querySelector( "#draft-traits .loot-trait-chip[data-trait='feu']" ), "« feu » a bien disparu" );
        // template « Voleur » (réutilisable en réel ET en rêve : pas de trait dessus)
        document.getElementById( "loot-tpl-name" ).value = "Voleur";
        TEST_setInputValue( document.querySelector( "#loot-tpl-lines .loot-form-line .loot-line-item" ), "Dague" );
        ADMIN.Main.saveLootTemplate( true );
        return TEST.wait( 150 );
    } ).then( function () {
        let _tpl = _store[ "admin_loot_templates" ][ "mj-uid" ].items[ 0 ];
        TEST.ASSERT.ok( !_tpl.destination, "Le template enregistré ne porte AUCUNE destination, obtenu : " + JSON.stringify( _tpl.destination ) );
        TEST.ASSERT.isNull( document.querySelector( "#loot-tpl-list .loot-tpl-row .loot-tpl-dest" ), "Pas de badge destination dans la liste des templates" );
        TEST_clickGroupChip( document.querySelector( "#groups-chips .group-chip" ) );
        TEST_setChecked( document.querySelector( ".row-check[data-char-id='perso-1']" ), true );
        // lot anticipé AVEC le trait onirique ajouté dans « Générer le tirage »
        document.querySelector( "#draft-tpl" ).value = "0";
        ADMIN.Main.generateDraft();
        return TEST.wait( 400 );
    } ).then( function () {
        let _drafts = _store[ "admin_loot_drafts" ][ "mj-uid" ].items;
        TEST.ASSERT.equal( _drafts.length, 1, "Un lot généré" );
        TEST.ASSERT.equal( JSON.stringify( _drafts[ 0 ].entries[ 0 ].entry.traits ), JSON.stringify( [ "onirique" ] ), "Le tirage figé porte le trait dans traits[], obtenu : " + JSON.stringify( _drafts[ 0 ].entries[ 0 ].entry.traits ) );
        TEST.ASSERT.equal( _drafts[ 0 ].entries[ 0 ].entry.destination, "onirique", "La destination dérivée est conservée (compat), obtenu : " + JSON.stringify( _drafts[ 0 ].entries[ 0 ].entry.destination ) );
        TEST.ASSERT.equal( document.querySelectorAll( "#draft-traits .loot-trait-chip" ).length, 0, "La liste de traits est vidée après génération" );
        let _badge = document.querySelector( "#drafts-list .draft-lot .loot-tpl-dest, #pane-drafts .draft-lot .loot-tpl-dest" );
        TEST.ASSERT.notNull( _badge, "Le lot affiché porte le badge de destination" );
        // le tirage du lot part tel quel (avec son trait) au « drop »
        ADMIN.Main.sendDraftEntry( 0, 0 );
        return TEST.wait( 400 );
    } ).then( function () {
        let _loot = _store.characters[ "perso-1" ].save.loot;
        TEST.ASSERT.equal( _loot.length, 1, "Le tirage du lot est poussé tel quel dans le save" );
        TEST.ASSERT.equal( _loot[ 0 ].destination, "onirique", "L'entrée droppée depuis le lot garde le trait onirique, obtenu : " + JSON.stringify( _loot[ 0 ].destination ) );
    } );
    return TEST.withCleanup( _promise, function () { _restore(); } );
} );

TEST.RUNNER.register( "[ADMIN] loot : un tirage qui ne donne rien n'envoie rien (ligne condensée + garde au drop)", function () {
    let _empty = LOOT.buildLootEntry( LOOT.rollTemplate( { "name": "Vide", "lines": [], "coins": {}, "note": "" } ), "" );
    let _full  = LOOT.buildLootEntry( LOOT.rollTemplate( { "name": "Plein", "lines": [ { "text": "Dague" } ], "coins": {}, "note": "" } ), "" );
    let _coins = LOOT.buildLootEntry( LOOT.rollTemplate( { "name": "Argent", "lines": [], "coins": { "po": 10 }, "note": "" } ), "" );
    TEST.ASSERT.ok( LOOT.isEmptyEntry( _empty ), "L'entrée sans ligne ni monnaie est détectée vide" );
    TEST.ASSERT.ok( !LOOT.isEmptyEntry( _full ), "L'entrée avec une Dague n'est pas vide" );
    TEST.ASSERT.ok( !LOOT.isEmptyEntry( _coins ), "L'entrée argent seul n'est pas vide" );
    let _store = {
        "characters": {
            "perso-1": { "name": "Perso 1", "owner": "mj-uid", "save": { "uuid": "perso-1", "stuffs": [], "loot": [] } }
        },
        "users": { "mj-uid": { "email": "mj@test.local" } },
        "admin_groups": { "mj-uid": { "owner": "mj-uid", "items": [ { "name": "Team", "character_ids": [ "perso-1" ] } ] } },
        "admin_loot_drafts": { "mj-uid": { "owner": "mj-uid", "items": [
            { "name": "Lot mixte", "template_name": "X", "createdAt": 1, "entries": [
                { "entry": _empty, "sent_to": [], "sent_at": null },
                { "entry": _full,  "sent_to": [], "sent_at": null },
                { "entry": _coins, "sent_to": [], "sent_at": null }
            ] }
        ] } }
    };
    let _restore = TEST_stubAdminRemote( _store );
    let _promise = Promise.resolve().then( function () {
        ADMIN.Main.loadBase();
        ADMIN.Main.loadGroups();
        ADMIN.Main.loadDrafts();
        return TEST.wait( 200 );
    } ).then( function () {
        TEST_clickGroupChip( document.querySelector( "#groups-chips .group-chip" ) );
        TEST_setChecked( document.querySelector( ".row-check[data-char-id='perso-1']" ), true );
        let _entries  = document.querySelectorAll( "#drafts-list .draft-entry" );
        let _empty_row = _entries[ 0 ];
        let _full_row  = _entries[ 1 ];
        // tirage vide : UNE ligne condensée, plus de « rien » répété
        let _empty_line = _empty_row.querySelector( ".draft-line-empty" );
        TEST.ASSERT.notNull( _empty_line, "La ligne condensée du tirage vide est rendue" );
        TEST.ASSERT.equal( _empty_line.textContent, "✗ Rien (jets ratés)", "Libellé court de la ligne vide, obtenu : " + _empty_line.textContent );
        TEST.ASSERT.isNull( _empty_row.querySelector( ".draft-line-item" ), "Plus de ligne objets « (rien) » sur le tirage vide" );
        TEST.ASSERT.isNull( _empty_row.querySelector( ".draft-line-coins" ), "Plus de ligne argent « rien » sur le tirage vide" );
        let _empty_summary = _empty_row.querySelector( ".draft-rolls summary" );
        TEST.ASSERT.equal( _empty_summary.textContent, "détail des jets (" + _empty.rolls.length + ")", "Le summary détaille les jets du tirage vide, obtenu : " + _empty_summary.textContent );
        TEST.ASSERT.isNull( _empty_row.querySelector( ".draft-send" ), "Plus de bouton drop sur le tirage vide" );
        let _none = _empty_row.querySelector( ".draft-send-none" );
        TEST.ASSERT.notNull( _none, "Un texte atténué remplace le bouton grisé" );
        TEST.ASSERT.equal( _none.textContent, "rien à envoyer", "Libellé du texte atténué, obtenu : " + _none.textContent );
        // tirage plein (objet, sans argent) : pas de ligne monnaie « rien »
        TEST.ASSERT.notNull( _full_row.querySelector( ".draft-line-item" ), "La ligne objet est rendue sur le tirage plein" );
        TEST.ASSERT.isNull( _full_row.querySelector( ".draft-line-coins" ), "Pas de ligne monnaie « rien » sans argent" );
        TEST.ASSERT.equal( _full_row.querySelector( ".draft-rolls summary" ).textContent, "jets", "Le summary « jets » est inchangé sur un tirage plein" );
        // tirage argent seul : la ligne monnaie est rendue, sans ligne objet ni « rien »
        let _coins_row  = _entries[ 2 ];
        let _coins_line = _coins_row.querySelector( ".draft-line-coins" );
        TEST.ASSERT.isNull( _coins_row.querySelector( ".draft-line-item" ), "Pas de ligne objet sur un tirage argent seul" );
        TEST.ASSERT.notNull( _coins_line, "La ligne monnaie est rendue sur le tirage argent seul" );
        TEST.ASSERT.equal( _coins_line.textContent, "10 po", "Montant de la ligne monnaie, obtenu : " + _coins_line.textContent );
        TEST.ASSERT.equal( _coins_row.textContent.indexOf( "rien" ), -1, "Aucun « rien » sur un tirage non vide, obtenu : " + _coins_row.textContent );
        let _btns = document.querySelectorAll( "#drafts-list .draft-entry .draft-send" );
        TEST.ASSERT.equal( _btns.length, 2, "2 boutons drop (tirages non vides), obtenu : " + _btns.length );
        TEST.ASSERT.equal( _btns[ 0 ].disabled, false, "Le bouton du tirage plein reste actif" );
        TEST.ASSERT.equal( _btns[ 1 ].disabled, false, "Le bouton du tirage argent seul reste actif" );
        // garde : un drop forcé sur le tirage vide n'envoie rien
        ADMIN.Main.sendDraftEntry( 0, 0 );
        return TEST.wait( 300 );
    } ).then( function () {
        TEST.ASSERT.equal( _store.characters[ "perso-1" ].save.loot.length, 0, "Rien n'a été poussé dans le save du joueur" );
        TEST.ASSERT.ok( !_store[ "loot_claims" ], "Aucun doc loot_claims créé pour le tirage vide" );
        TEST.ASSERT.ok( document.getElementById( "draft-feedback" ).textContent.indexOf( "ne donne rien" ) !== -1, "Feedback d'erreur affiché, obtenu : " + document.getElementById( "draft-feedback" ).textContent );
        // le tirage plein part normalement
        ADMIN.Main.sendDraftEntry( 0, 1 );
        return TEST.wait( 400 );
    } ).then( function () {
        TEST.ASSERT.equal( _store.characters[ "perso-1" ].save.loot.length, 1, "Le tirage plein est bien envoyé" );
        // le tirage argent seul part aussi : tous les tirages envoyables sont partis
        ADMIN.Main.sendDraftEntry( 0, 2 );
        return TEST.wait( 400 );
    } ).then( function () {
        TEST.ASSERT.equal( _store.characters[ "perso-1" ].save.loot.length, 2, "Le tirage argent seul est bien envoyé aussi, obtenu : " + _store.characters[ "perso-1" ].save.loot.length );
        TEST.ASSERT.notNull( document.querySelector( ".draft-lot .draft-sent-badge" ), "Le lot porte le badge « envoyé » (le tirage vide n'en compte pas)" );
    } );
    return TEST.withCleanup( _promise, function () { _restore(); } );
} );

TEST.RUNNER.register( "[ADMIN] tirages : croix × par tirage (retrait simple, confirm sur envoyé, lot vide supprimé)", function () {
    let _full = LOOT.buildLootEntry( LOOT.rollTemplate( { "name": "Plein", "lines": [ { "text": "Dague" } ], "coins": {}, "note": "" } ), "" );
    let _sent = LOOT.buildLootEntry( LOOT.rollTemplate( { "name": "Deja", "lines": [ { "text": "Épée longue" } ], "coins": {}, "note": "" } ), "" );
    let _store = {
        "characters": {
            "perso-1": { "name": "Perso 1", "owner": "mj-uid", "save": { "uuid": "perso-1", "stuffs": [], "loot": [] } }
        },
        "users": { "mj-uid": { "email": "mj@test.local" } },
        "admin_loot_drafts": { "mj-uid": { "owner": "mj-uid", "items": [
            { "name": "Lot X", "template_name": "X", "createdAt": 1, "entries": [
                { "entry": _full, "sent_to": [], "sent_at": null },
                { "entry": _sent, "sent_to": [ "perso-1" ], "sent_at": 1 }
            ] }
        ] } }
    };
    let _restore = TEST_stubAdminRemote( _store );
    let _confirm_calls  = [];
    let _confirm_answer = true;
    let _old_confirm    = window.confirm;
    window.confirm = function ( msg ) { _confirm_calls.push( msg ); return _confirm_answer; };
    let _promise = Promise.resolve().then( function () {
        ADMIN.Main.loadBase();
        ADMIN.Main.loadDrafts();
        return TEST.wait( 200 );
    } ).then( function () {
        TEST.ASSERT.equal( document.querySelectorAll( "#drafts-list .draft-entry" ).length, 2, "2 tirages rendus" );
        TEST.ASSERT.equal( document.querySelectorAll( "#drafts-list .draft-entry-remove" ).length, 2, "Une croix × par tirage, obtenu : " + document.querySelectorAll( "#drafts-list .draft-entry-remove" ).length );
        // retrait d'un tirage NON envoyé : pas de confirm
        document.querySelectorAll( "#drafts-list .draft-entry-remove" )[ 0 ].click();
        return TEST.wait( 300 );
    } ).then( function () {
        TEST.ASSERT.equal( _confirm_calls.length, 0, "Pas de confirm sur un tirage non envoyé" );
        TEST.ASSERT.equal( _store[ "admin_loot_drafts" ][ "mj-uid" ].items[ 0 ].entries.length, 1, "Le tirage est retiré du store, obtenu : " + _store[ "admin_loot_drafts" ][ "mj-uid" ].items[ 0 ].entries.length );
        TEST.ASSERT.equal( document.querySelectorAll( "#drafts-list .draft-entry" ).length, 1, "Le DOM suit (1 tirage restant)" );
        // retrait d'un tirage DÉJÀ envoyé, confirm refusé : rien ne bouge
        _confirm_answer = false;
        document.querySelectorAll( "#drafts-list .draft-entry-remove" )[ 0 ].click();
        return TEST.wait( 300 );
    } ).then( function () {
        TEST.ASSERT.equal( _confirm_calls.length, 1, "Le confirm est demandé sur un tirage envoyé" );
        TEST.ASSERT.ok( _confirm_calls[ 0 ].indexOf( "déjà été envoyé" ) !== -1, "Le confirm précise que les joueurs gardent leur loot, obtenu : " + _confirm_calls[ 0 ] );
        TEST.ASSERT.equal( _store[ "admin_loot_drafts" ][ "mj-uid" ].items[ 0 ].entries.length, 1, "Confirm refusé : le tirage reste" );
        // confirm accepté : le dernier tirage part, le lot vide est supprimé
        _confirm_answer = true;
        document.querySelectorAll( "#drafts-list .draft-entry-remove" )[ 0 ].click();
        return TEST.wait( 300 );
    } ).then( function () {
        TEST.ASSERT.equal( _confirm_calls.length, 2, "Second confirm demandé" );
        TEST.ASSERT.equal( _store[ "admin_loot_drafts" ][ "mj-uid" ].items.length, 0, "Lot vide supprimé du store, obtenu : " + _store[ "admin_loot_drafts" ][ "mj-uid" ].items.length );
        TEST.ASSERT.equal( document.querySelectorAll( "#drafts-list .draft-lot" ).length, 0, "Plus aucun lot affiché" );
    } );
    return TEST.withCleanup( _promise, function () { _restore(); window.confirm = _old_confirm; } );
} );

TEST.RUNNER.register( "[ADMIN] loot : saisie du % sans perte de focus (la ligne n'est recréée que quand le seuil 100 est franchi)", function () {
    let _store = {
        "characters": {},
        "admin_loot_templates": { "mj-uid": { "owner": "mj-uid", "items": [] } }
    };
    let _restore = TEST_stubAdminRemote( _store );
    let _promise = Promise.resolve().then( function () {
        ADMIN.Main.loadLootTemplates();
        return TEST.wait( 150 );
    } ).then( function () {
        let _pct = document.querySelector( "#loot-tpl-lines .loot-form-line .loot-line-pct" );
        // 100 -> 25 : franchit le seuil, la section OU apparaît (re-render unique)
        TEST_setInputValue( _pct, "25" );
        let _row2 = document.querySelector( "#loot-tpl-lines .loot-form-line" );
        TEST.ASSERT.notNull( _row2.querySelector( ".loot-alts" ), "La section OU apparaît quand % < 100" );
        // 25 -> 50 : même côté du seuil, PAS de re-render, le nœud DOM est conservé
        TEST_setInputValue( _row2.querySelector( ".loot-line-pct" ), "50" );
        TEST.ASSERT.equal( document.querySelector( "#loot-tpl-lines .loot-form-line" ), _row2, "La ligne n'est PAS recréée tant que le seuil 100 n'est pas franchi" );
        TEST.ASSERT.equal( document.querySelectorAll( "#loot-tpl-lines .loot-form-line" ).length, 1, "Toujours 1 seule ligne" );
        // retour à 100 : la section OU disparaît
        TEST_setInputValue( document.querySelector( "#loot-tpl-lines .loot-form-line .loot-line-pct" ), "100" );
        TEST.ASSERT.isNull( document.querySelector( "#loot-tpl-lines .loot-form-line .loot-alts" ), "La section OU disparaît à 100 %" );
        TEST.ASSERT.equal( TEST_lootLineTexts(), "", "Ligne vide à 100 % = configuration vide, obtenu : « " + TEST_lootLineTexts() + " »" );
    } );
    return TEST.withCleanup( _promise, function () { _restore(); } );
} );

TEST.RUNNER.register( "[ADMIN] loot : champ % vidable (vide = 100, jamais repeuplé)", function () {
    let _store = {
        "characters": {},
        "admin_loot_templates": { "mj-uid": { "owner": "mj-uid", "items": [] } }
    };
    let _restore = TEST_stubAdminRemote( _store );
    let _promise = Promise.resolve().then( function () {
        ADMIN.Main.loadLootTemplates();
        ADMIN.Main.cancelLootTemplateEdit();   // formulaire vierge
        return TEST.wait( 150 );
    } ).then( function () {
        // ligne à 100 % : vider le champ le laisse VIDE (plus de repeuplement)
        let _pct = document.querySelector( "#loot-tpl-lines .loot-form-line .loot-line-pct" );
        TEST_setInputValue( _pct, "" );
        TEST.ASSERT.equal( _pct.value, "", "Le champ vidé reste vide, obtenu : « " + _pct.value + " »" );
        TEST.ASSERT.isNull( document.querySelector( "#loot-tpl-lines .loot-form-line .loot-alts" ), "Pas de OU à champ vide (= 100)" );
        // frapper une nouvelle valeur après vidage fonctionne
        TEST_setInputValue( _pct, "25" );
        TEST.ASSERT.notNull( document.querySelector( "#loot-tpl-lines .loot-form-line .loot-alts" ), "25 % après vidage : la section OU apparaît" );
        // re-vider sur une ligne à OU : pas de re-render structurel pendant la saisie
        let _pct2 = document.querySelector( "#loot-tpl-lines .loot-form-line .loot-line-pct" );
        TEST_setInputValue( _pct2, "" );
        TEST.ASSERT.equal( _pct2.value, "", "Le champ re-vidé reste vide, obtenu : « " + _pct2.value + " »" );
        TEST.ASSERT.notNull( document.querySelector( "#loot-tpl-lines .loot-form-line .loot-alts" ), "La section OU n'est pas retirée pendant la saisie vide" );
        // sortie du champ : la structure se réévalue (vide = 100 → OU masqué)
        _pct2.dispatchEvent( new Event( "blur" ) );
        return TEST.wait( 50 );
    } ).then( function () {
        let _pct3 = document.querySelector( "#loot-tpl-lines .loot-form-line .loot-line-pct" );
        TEST.ASSERT.isNull( document.querySelector( "#loot-tpl-lines .loot-form-line .loot-alts" ), "À la sortie du champ vide, la section OU est masquée" );
        TEST.ASSERT.equal( _pct3.value, "", "Le champ reste vide après le re-render, obtenu : « " + _pct3.value + " »" );
        // monnaie : % vidé = 100, la syntaxe ne porte pas de préfixe %
        ADMIN.Main.addLootCoin();
        let _coin = document.querySelector( "#loot-tpl-coins .loot-coin-line" );
        TEST_setInputValue( _coin.querySelector( ".loot-coin-amt" ), "10" );
        let _cpct = _coin.querySelector( ".loot-line-pct" );
        TEST_setInputValue( _cpct, "" );
        TEST.ASSERT.equal( _cpct.value, "", "Le % de la monnaie vidé reste vide, obtenu : « " + _cpct.value + " »" );
        TEST.ASSERT.equal( TEST_lootLineTexts(), "10 pa", "Monnaie à % vide = configuration sans %, obtenu : " + TEST_lootLineTexts() );
        ADMIN.Main.cancelLootTemplateEdit();   // reset du formulaire pour la suite
    } );
    return TEST.withCleanup( _promise, function () { _restore(); } );
} );

TEST.RUNNER.register( "[ADMIN] loot : liste filtrable/triable + formulaire en popup + clonage d'un template", function () {
    let _store = {
        "characters": {},
        "admin_loot_templates": { "mj-uid": { "owner": "mj-uid", "items": [
            { "name": "Zombie", "lines": [ { "text": "Dague" } ], "coins": { "po": 3 }, "note": "coffre ouest" },
            { "name": "Ange", "lines": [ { "text": "Épée longue" } ], "coins": {}, "note": "" }
        ] } }
    };
    let _restore = TEST_stubAdminRemote( _store );
    let _promise = Promise.resolve().then( function () {
        ADMIN.Main.loadLootTemplates();
        return TEST.wait( 200 );
    } ).then( function () {
        // la popup est fermée au départ, la liste affiche les 2 templates dans
        // l'ordre du tableau (ordre manuel par défaut, réordonnable par flèches)
        let _popup = document.getElementById( "loot-tpl-popup" );
        TEST.ASSERT.equal( _popup.style.display, "none", "La popup du formulaire est fermée au départ" );
        let _rows = document.querySelectorAll( "#loot-tpl-list .loot-tpl-row" );
        TEST.ASSERT.equal( _rows.length, 2, "2 templates listés, obtenu : " + _rows.length );
        TEST.ASSERT.ok( _rows[ 0 ].querySelector( "b" ).textContent === "Zombie" && _rows[ 1 ].querySelector( "b" ).textContent === "Ange", "Ordre manuel par défaut (ordre du tableau), obtenu : " + _rows[ 0 ].querySelector( "b" ).textContent + " / " + _rows[ 1 ].querySelector( "b" ).textContent );
        TEST.ASSERT.equal( document.getElementById( "loot-tpl-sort" ).value, "manual", "Le select de tri est sur « Ordre manuel » par défaut, obtenu : " + document.getElementById( "loot-tpl-sort" ).value );
        // tri Z→A puis A→Z : les flèches se grisent hors ordre manuel
        let _sort = document.getElementById( "loot-tpl-sort" );
        _sort.value = "name-desc";
        _sort.dispatchEvent( new Event( "change", { "bubbles": true } ) );
        _rows = document.querySelectorAll( "#loot-tpl-list .loot-tpl-row" );
        TEST.ASSERT.equal( _rows[ 0 ].querySelector( "b" ).textContent, "Zombie", "Tri Z→A, obtenu : " + _rows[ 0 ].querySelector( "b" ).textContent );
        TEST.ASSERT.ok( _rows[ 0 ].querySelectorAll( ".loot-tpl-move" )[ 0 ].disabled, "Flèches grisées en tri par nom" );
        _sort.value = "name-asc";
        _sort.dispatchEvent( new Event( "change", { "bubbles": true } ) );
        _rows = document.querySelectorAll( "#loot-tpl-list .loot-tpl-row" );
        TEST.ASSERT.equal( _rows[ 0 ].querySelector( "b" ).textContent, "Ange", "Tri A→Z, obtenu : " + _rows[ 0 ].querySelector( "b" ).textContent );
        _sort.value = "manual";
        _sort.dispatchEvent( new Event( "change", { "bubbles": true } ) );
        // filtre texte (matche aussi la note)
        TEST_setInputValue( document.getElementById( "loot-tpl-filter" ), "coffre" );
        _rows = document.querySelectorAll( "#loot-tpl-list .loot-tpl-row" );
        TEST.ASSERT.equal( _rows.length, 1, "Filtre « coffre » (note) = 1 template, obtenu : " + _rows.length );
        TEST.ASSERT.equal( _rows[ 0 ].querySelector( "b" ).textContent, "Zombie", "Le template filtré est Zombie" );
        TEST_setInputValue( document.getElementById( "loot-tpl-filter" ), "" );
        // « + Nouveau template » ouvre la popup avec un formulaire vierge
        document.getElementById( "loot-tpl-new-btn" ).click();
        TEST.ASSERT.equal( _popup.style.display, "flex", "La popup s'ouvre sur « + Nouveau template »" );
        TEST.ASSERT.equal( document.getElementById( "loot-tpl-name" ).value, "", "Le formulaire est vierge" );
        // ni Échap ni clic sur le fond ne ferment la popup : seulement Enregistrer / Annuler
        document.dispatchEvent( new KeyboardEvent( "keydown", { "key": "Escape", "bubbles": true } ) );
        TEST.ASSERT.equal( _popup.style.display, "flex", "Échap ne ferme PAS la popup" );
        _popup.dispatchEvent( new MouseEvent( "click", { "bubbles": true } ) );
        TEST.ASSERT.equal( _popup.style.display, "flex", "Le clic sur le fond ne ferme PAS la popup" );
        let _cancel_btn = document.getElementById( "loot-tpl-cancel-btn" );
        TEST.ASSERT.equal( _cancel_btn.hidden, false, "Le bouton « Annuler » est visible en mode Nouveau" );
        _cancel_btn.click();
        TEST.ASSERT.equal( _popup.style.display, "none", "Le clic « Annuler » ferme la popup sans enregistrer" );
        // clonage de Zombie (index 0 dans loot_templates)
        ADMIN.Main.cloneLootTemplate( 0 );
        TEST.ASSERT.equal( _popup.style.display, "flex", "Cloner ouvre la popup" );
        TEST.ASSERT.equal( _cancel_btn.hidden, false, "Le bouton « Annuler » est visible en mode Cloner" );
        // boutons d'action : « Enregistrer et quitter » existe, boutons alignés à
        // droite et tous de même largeur
        let _quit_btn = document.getElementById( "loot-tpl-save-quit-btn" );
        TEST.ASSERT.notNull( _quit_btn, "Le bouton « Enregistrer et quitter » existe" );
        TEST.ASSERT.equal( _quit_btn.textContent, "Enregistrer et quitter", "Libellé du bouton quitter, obtenu : " + _quit_btn.textContent );
        let _actions = document.querySelector( ".loot-tpl-actions" );
        let _save_r   = document.getElementById( "loot-tpl-save-btn" ).getBoundingClientRect();
        let _quit_r   = _quit_btn.getBoundingClientRect();
        let _cancel_r = _cancel_btn.getBoundingClientRect();
        TEST.ASSERT.ok( Math.abs( _save_r.width - _quit_r.width ) < 2 && Math.abs( _quit_r.width - _cancel_r.width ) < 2, "Les 3 boutons ont la même largeur, obtenu : " + _save_r.width + " / " + _quit_r.width + " / " + _cancel_r.width );
        TEST.ASSERT.ok( Math.abs( _cancel_r.right - _actions.getBoundingClientRect().right ) < 2, "Les boutons sont alignés à droite de la rangée, obtenu : " + _cancel_r.right + " vs " + _actions.getBoundingClientRect().right );
        TEST.ASSERT.equal( document.getElementById( "loot-tpl-name" ).value, "Zombie (copie)", "Le clone est pré-rempli (nom « (copie) »), obtenu : " + document.getElementById( "loot-tpl-name" ).value );
        TEST.ASSERT.equal( document.querySelector( "#loot-tpl-lines .loot-form-line .loot-line-item" ).value, "Dague", "La ligne du clone est pré-remplie, obtenue : " + document.querySelector( "#loot-tpl-lines .loot-form-line .loot-line-item" ).value );
        // enregistrer la copie (puis quitter : la popup se referme)
        ADMIN.Main.saveLootTemplate( true );
        return TEST.wait( 200 );
    } ).then( function () {
        let _items = _store[ "admin_loot_templates" ][ "mj-uid" ].items;
        TEST.ASSERT.equal( _items.length, 3, "Le clone est enregistré comme 3e template, obtenu : " + _items.length );
        TEST.ASSERT.equal( _items[ 2 ].name, "Zombie (copie)", "Nom de la copie" );
        TEST.ASSERT.equal( _items[ 2 ].lines[ 0 ].text, "Dague", "Contenu copié" );
        TEST.ASSERT.equal( _items[ 2 ].coins.po, 3, "Monnaies copiées, obtenu : " + JSON.stringify( _items[ 2 ].coins ) );
        TEST.ASSERT.equal( _items[ 0 ].name, "Zombie", "L'original est intact" );
        TEST.ASSERT.equal( document.getElementById( "loot-tpl-popup" ).style.display, "none", "La popup se ferme après l'enregistrement" );
        TEST.ASSERT.equal( document.querySelectorAll( "#loot-tpl-list .loot-tpl-row" ).length, 3, "3 templates listés après clone" );
        TEST.ASSERT.equal( document.querySelectorAll( "#loot-tpl-list .loot-tpl-row .loot-tpl-clone" ).length, 3, "Chaque ligne a son bouton Cloner" );
    } );
    return TEST.withCleanup( _promise, function () { _restore(); LOOTPICKER.resetState(); } );
} );

TEST.RUNNER.register( "[ADMIN] loot : réordonner un template par les flèches ↑/↓, définition sur sa propre ligne", function () {
    let _store = {
        "characters": {},
        "users": { "mj-uid": { "email": "mj@test.local" } },
        "admin_loot_templates": { "mj-uid": { "owner": "mj-uid", "items": [
            { "name": "Alpha", "lines": [ { "text": "Dague" } ], "coins": { "po": 3 }, "note": "note alpha" },
            { "name": "Beta", "lines": [ { "text": "Épée longue" } ], "coins": {}, "note": "" },
            { "name": "Alphard", "lines": [ { "text": "2d6 potions" } ], "coins": {}, "note": "" }
        ] } }
    };
    let _restore = TEST_stubAdminRemote( _store );
    let _names = function () {
        let _out = [];
        document.querySelectorAll( "#loot-tpl-list .loot-tpl-row" ).forEach( function ( row ) {
            _out.push( row.querySelector( ".loot-tpl-head b" ).textContent );
        } );
        return _out;
    };
    let _promise = Promise.resolve().then( function () {
        ADMIN.Main.loadLootTemplates();
        return TEST.wait( 200 );
    } ).then( function () {
        // structure : titre + boutons sur la 1re ligne, définition sur la 2e
        let _rows = document.querySelectorAll( "#loot-tpl-list .loot-tpl-row" );
        TEST.ASSERT.equal( _rows.length, 3, "3 templates listés, obtenu : " + _rows.length );
        let _head = _rows[ 0 ].querySelector( ".loot-tpl-head" );
        TEST.ASSERT.notNull( _head, "La ligne de titre + boutons existe" );
        TEST.ASSERT.notNull( _head.querySelector( "b" ), "Le titre vit dans la ligne de tête" );
        TEST.ASSERT.equal( _head.querySelectorAll( ".loot-tpl-move" ).length, 2, "Deux flèches dans la ligne de tête, obtenu : " + _head.querySelectorAll( ".loot-tpl-move" ).length );
        let _preview = _rows[ 0 ].querySelector( ".loot-tpl-preview" );
        TEST.ASSERT.notNull( _preview, "La définition est rendue" );
        TEST.ASSERT.ok( _preview.compareDocumentPosition( _head ) & Node.DOCUMENT_POSITION_PRECEDING, "La définition est APRES la ligne de tête (ligne supplémentaire)" );
        TEST.ASSERT.ok( _preview.textContent.indexOf( "note alpha" ) !== -1, "La définition porte la note, obtenu : " + _preview.textContent );
        // bornes : ↑ grisée en tête, ↓ grisée en queue
        TEST.ASSERT.ok( _rows[ 0 ].querySelectorAll( ".loot-tpl-move" )[ 0 ].disabled, "↑ grisée sur le premier template" );
        TEST.ASSERT.ok( !_rows[ 0 ].querySelectorAll( ".loot-tpl-move" )[ 1 ].disabled, "↓ active sur le premier template" );
        TEST.ASSERT.ok( _rows[ 2 ].querySelectorAll( ".loot-tpl-move" )[ 1 ].disabled, "↓ grisée sur le dernier template" );
        // descendre Alpha d'un cran : Beta, Alpha, Alphard — persisté
        _rows[ 0 ].querySelectorAll( ".loot-tpl-move" )[ 1 ].click();
        return TEST.wait( 300 );
    } ).then( function () {
        let _items = _store[ "admin_loot_templates" ][ "mj-uid" ].items;
        TEST.ASSERT.equal( _items[ 0 ].name, "Beta", "Base réordonnée : Beta en tête, obtenu : " + _items[ 0 ].name );
        TEST.ASSERT.equal( _items[ 1 ].name, "Alpha", "Alpha descendu d'un cran, obtenu : " + _items[ 1 ].name );
        TEST.ASSERT.deepEqual( _names(), [ "Beta", "Alpha", "Alphard" ], "Liste réordonnée à l'écran, obtenu : " + _names() );
        // monter Alphard d'un cran : Beta, Alphard, Alpha
        let _rows = document.querySelectorAll( "#loot-tpl-list .loot-tpl-row" );
        _rows[ 2 ].querySelectorAll( ".loot-tpl-move" )[ 0 ].click();
        return TEST.wait( 300 );
    } ).then( function () {
        TEST.ASSERT.deepEqual( _names(), [ "Beta", "Alphard", "Alpha" ], "Alphard monté d'un cran, obtenu : " + _names() );
        // filtre « alph » = Alpha et Alphard (Beta caché) : les flèches
        // échangent les VOISINS AFFICHÉS, le template caché ne bouge pas
        TEST_setInputValue( document.getElementById( "loot-tpl-filter" ), "alph" );
        return TEST.wait( 50 );
    } ).then( function () {
        TEST.ASSERT.deepEqual( _names(), [ "Alphard", "Alpha" ], "Filtre « alph » = 2 templates affichés, obtenu : " + _names() );
        let _rows = document.querySelectorAll( "#loot-tpl-list .loot-tpl-row" );
        TEST.ASSERT.ok( _rows[ 0 ].querySelectorAll( ".loot-tpl-move" )[ 0 ].disabled, "↑ grisée sur le 1er template AFFICHE (pas de voisin affiché au-dessus)" );
        TEST.ASSERT.ok( !_rows[ 0 ].querySelectorAll( ".loot-tpl-move" )[ 1 ].disabled, "↓ active sur le 1er template AFFICHE (voisin affiché en dessous)" );
        TEST.ASSERT.ok( !_rows[ 1 ].querySelectorAll( ".loot-tpl-move" )[ 0 ].disabled, "↑ active sur le 2e template AFFICHE" );
        _rows[ 0 ].querySelectorAll( ".loot-tpl-move" )[ 1 ].click();
        return TEST.wait( 300 );
    } ).then( function () {
        let _items = _store[ "admin_loot_templates" ][ "mj-uid" ].items;
        TEST.ASSERT.equal( _items[ 0 ].name, "Beta", "Le template caché Beta n'a pas bougé, obtenu : " + _items[ 0 ].name );
        TEST.ASSERT.equal( _items[ 1 ].name, "Alpha", "Échange des voisins affichés : Alpha remonte, obtenu : " + _items[ 1 ].name );
        TEST.ASSERT.equal( _items[ 2 ].name, "Alphard", "Alphard descend, obtenu : " + _items[ 2 ].name );
        TEST.ASSERT.deepEqual( _names(), [ "Alpha", "Alphard" ], "Liste filtrée réordonnée, obtenu : " + _names() );
        // édition en cours : elle suit le déplacement du template édité
        TEST_setInputValue( document.getElementById( "loot-tpl-filter" ), "" );
        return TEST.wait( 50 );
    } ).then( function () {
        let _rows = document.querySelectorAll( "#loot-tpl-list .loot-tpl-row" );
        _rows[ 0 ].querySelector( ".loot-tpl-edit" ).click();
        TEST.ASSERT.equal( document.getElementById( "loot-tpl-name" ).value, "Beta", "Édition de Beta ouverte, obtenu : " + document.getElementById( "loot-tpl-name" ).value );
        _rows[ 0 ].querySelectorAll( ".loot-tpl-move" )[ 1 ].click();
        return TEST.wait( 300 );
    } ).then( function () {
        TEST.ASSERT.deepEqual( _names(), [ "Alpha", "Beta", "Alphard" ], "Beta descendu d'un cran, obtenu : " + _names() );
        TEST.ASSERT.equal( document.getElementById( "loot-tpl-popup" ).style.display, "flex", "La popup d'édition reste ouverte après le déplacement" );
        TEST.ASSERT.equal( document.getElementById( "loot-tpl-name" ).value, "Beta", "Le formulaire édite toujours Beta après son déplacement, obtenu : " + document.getElementById( "loot-tpl-name" ).value );
        TEST_setInputValue( document.getElementById( "loot-tpl-name" ), "Beta bis" );
        ADMIN.Main.saveLootTemplate( true );
        return TEST.wait( 300 );
    } ).then( function () {
        let _items = _store[ "admin_loot_templates" ][ "mj-uid" ].items;
        TEST.ASSERT.equal( _items[ 1 ].name, "Beta bis", "L'enregistrement modifie Beta à sa NOUVELLE position, obtenu : " + _items[ 1 ].name );
        TEST.ASSERT.equal( _items[ 0 ].name, "Alpha", "Alpha intact en tête, obtenu : " + _items[ 0 ].name );
        TEST.ASSERT.equal( document.getElementById( "loot-tpl-popup" ).style.display, "none", "La popup se ferme après l'enregistrement" );
    } );
    return TEST.withCleanup( _promise, function () {
        _restore();
        LOOTPICKER.resetState();
        // l'état de vue (filtre, popup) ne doit pas fuiter vers les groupes
        // suivants, même si une assertion a interrompu la chaîne
        let _filter = document.getElementById( "loot-tpl-filter" );
        if ( _filter ) {
            _filter.value = "";
            ADMIN.Main.onLootTplFilter( _filter );
        }
        ADMIN.Main.cancelLootTemplateEdit();
    } );
} );

TEST.RUNNER.register( "[ADMIN] loot : picker qui conserve ses filtres à la réouverture", function () {
    let _store = {
        "characters": {},
        "admin_loot_templates": { "mj-uid": { "owner": "mj-uid", "items": [] } }
    };
    let _restore = TEST_stubAdminRemote( _store );
    let _promise = Promise.resolve().then( function () {
        ADMIN.Main.loadLootTemplates();
        ADMIN.Main.cancelLootTemplateEdit();   // formulaire vierge (reset entre tests)
        return TEST.wait( 200 );
    } ).then( function () {
        // picker : les filtres posés survivent à la fermeture / réouverture
        document.querySelector( "#loot-tpl-lines .loot-form-line .loot-item-pick" ).click();
        let _ov = document.querySelector( ".loot-picker-overlay" );
        TEST.ASSERT.equal( _ov.style.display, "flex", "Le picker s'ouvre" );
        _ov.querySelector( ".lp-chip[data-kind='weapon']" ).click();
        let _pq = _ov.querySelector( ".lp-q" );
        TEST_setInputValue( _pq, "dague" );
        _pq.dispatchEvent( new KeyboardEvent( "keydown", { "key": "Enter", "bubbles": true } ) );
        TEST_setChecked( _ov.querySelector( "#lp-f-magic" ), true );
        let _nb = _ov.querySelector( ".lp-count" ).textContent;
        // fermer SANS choisir (Échap) puis rouvrir
        document.dispatchEvent( new KeyboardEvent( "keydown", { "key": "Escape", "bubbles": true } ) );
        TEST.ASSERT.equal( _ov.style.display, "none", "Échap ferme le picker" );
        document.querySelector( "#loot-tpl-lines .loot-form-line .loot-item-pick" ).click();
        TEST.ASSERT.equal( _ov.style.display, "flex", "Le picker se rouvre" );
        TEST.ASSERT.ok( _ov.querySelector( ".lp-chip[data-kind='weapon']" ).classList.contains( "active" ), "La puce Armes est toujours active après réouverture" );
        TEST.ASSERT.equal( _ov.querySelectorAll( ".lp-af-tag" ).length, 1, "Le tag « dague » est conservé, obtenu : " + _ov.querySelectorAll( ".lp-af-tag" ).length );
        TEST.ASSERT.equal( _ov.querySelector( "#lp-f-magic" ).checked, true, "La case Magique est toujours cochée" );
        TEST.ASSERT.equal( _ov.querySelector( ".lp-count" ).textContent, _nb, "Même compte de résultats qu'avant fermeture, obtenu : " + _ov.querySelector( ".lp-count" ).textContent + " vs " + _nb );
        document.dispatchEvent( new KeyboardEvent( "keydown", { "key": "Escape", "bubbles": true } ) );
        ADMIN.Main.cancelLootTemplateEdit();   // reset du formulaire pour la suite
    } );
    return TEST.withCleanup( _promise, function () { _restore(); LOOTPICKER.resetState(); } );
} );

TEST.RUNNER.register( "[ADMIN] loot : import d'une configuration texte en bloc (nom/hérite/note/lignes/monnaies)", function () {
    let _store = {
        "characters": {},
        "admin_loot_templates": { "mj-uid": { "owner": "mj-uid", "items": [
            { "name": "Voleur", "lines": [ { "text": "Dague" } ], "coins": {}, "note": "" }
        ] } }
    };
    let _restore = TEST_stubAdminRemote( _store );
    let _promise = Promise.resolve().then( function () {
        ADMIN.Main.loadLootTemplates();
        ADMIN.Main.cancelLootTemplateEdit();
        return TEST.wait( 200 );
    } ).then( function () {
        let _block = [
            "nom: Coffre du boss",
            "# un commentaire ignoré",
            "hérite de: Voleur, Inconnu",
            "note: clé rouillée",
            "25% 3 Dague",
            "2d6 Potions de soins",
            "!Épée longue",
            "10 po",
            "50% 2d6 pa"
        ].join( "\n" );
        let _ta = document.getElementById( "loot-import-text" );
        TEST.ASSERT.notNull( _ta, "Le textarea d'import existe dans la popup" );
        TEST.ASSERT.equal( _ta.getAttribute( "placeholder" ), " ", "Le textarea d'import suit le pattern label flottant (placeholder espace, pas de double placeholder)" );
        TEST.ASSERT.notNull( document.querySelector( ".loot-import-hint" ), "L'exemple de configuration est dans une ligne d'aide sous le champ" );
        _ta.value = _block;
        ADMIN.Main.importLootText();
        TEST.ASSERT.equal( document.getElementById( "loot-tpl-name" ).value, "Coffre du boss", "nom: posé sur le champ nom" );
        TEST.ASSERT.equal( document.getElementById( "loot-tpl-note" ).value, "clé rouillée", "note: posée sur le champ note" );
        TEST.ASSERT.equal( document.querySelectorAll( "#loot-tpl-inherits .loot-inherit-chip" ).length, 2, "2 chips d'héritage, obtenu : " + document.querySelectorAll( "#loot-tpl-inherits .loot-inherit-chip" ).length );
        let _rows = document.querySelectorAll( "#loot-tpl-lines .loot-form-line" );
        TEST.ASSERT.equal( _rows.length, 3, "3 lignes importées (le contenu courant est remplacé), obtenu : " + _rows.length );
        TEST.ASSERT.equal( _rows[ 0 ].querySelector( ".loot-line-item" ).value, "Dague", "Ligne 1 = Dague" );
        TEST.ASSERT.equal( _rows[ 0 ].querySelector( ".loot-line-pct" ).value, "25", "Ligne 1 à 25 %" );
        TEST.ASSERT.equal( _rows[ 0 ].querySelector( ".loot-line-qty" ).value, "3", "Ligne 1 ×3" );
        TEST.ASSERT.equal( _rows[ 1 ].querySelector( ".loot-line-qty" ).value, "2d6", "Ligne 2 en dés = champ Nombre « 2d6 » éditable, obtenu : " + _rows[ 1 ].querySelector( ".loot-line-qty" ).value );
        TEST.ASSERT.equal( _rows[ 1 ].querySelector( ".loot-line-item" ).value, "Potions de soins", "Ligne 2 = Potions de soins" );
        TEST.ASSERT.equal( _rows[ 2 ].querySelector( ".loot-line-magic input" ).checked, true, "Ligne 3 « ! » = case Magique cochée" );
        TEST.ASSERT.equal( document.querySelectorAll( "#loot-tpl-coins .loot-coin-line" ).length, 2, "2 lignes monnaie (10 po + 50% 2d6 pa), obtenu : " + document.querySelectorAll( "#loot-tpl-coins .loot-coin-line" ).length );
        TEST.ASSERT.equal( _ta.value, _block, "Le textarea CONSERVE son texte après import (éditeur persistant)" );
        let _fb = document.getElementById( "loot-tpl-feedback" ).textContent;
        TEST.ASSERT.ok( _fb.indexOf( "3 ligne(s)" ) !== -1 && _fb.indexOf( "2 monnaie(s)" ) !== -1, "Feedback d'import, obtenu : " + _fb );
        TEST.ASSERT.ok( _fb.indexOf( "Inconnu" ) !== -1, "Le template hérité inconnu est signalé, obtenu : " + _fb );
        // enregistrer : le template persisté reflète l'import
        ADMIN.Main.saveLootTemplate();
        return TEST.wait( 200 );
    } ).then( function () {
        let _items = _store[ "admin_loot_templates" ][ "mj-uid" ].items;
        TEST.ASSERT.equal( _items.length, 2, "Template importé enregistré, obtenu : " + _items.length );
        let _tpl = _items[ 1 ];
        TEST.ASSERT.equal( _tpl.name, "Coffre du boss", "Nom enregistré" );
        TEST.ASSERT.equal( _tpl.note, "clé rouillée", "Note enregistrée" );
        TEST.ASSERT.equal( _tpl.inherits.length, 2, "Héritages enregistrés" );
        // 3 lignes objet + la monnaie en dés (50% 2d6 pa) réenregistrée en ligne texte
        TEST.ASSERT.equal( _tpl.lines.length, 4, "4 lignes enregistrées (3 objets + la monnaie en dés), obtenu : " + _tpl.lines.length + " " + JSON.stringify( _tpl.lines.map( function ( l ) { return l.text; } ) ) );
        TEST.ASSERT.ok( _tpl.lines[ 0 ].text.indexOf( "Dague" ) !== -1 && _tpl.lines[ 0 ].text.indexOf( "25" ) !== -1, "Ligne 1 = 25% Dague, obtenu : " + _tpl.lines[ 0 ].text );
        TEST.ASSERT.equal( _tpl.lines[ 1 ].text, "2d6 Potions de soins", "Ligne 2 en dés réenregistrée telle quelle, obtenu : " + _tpl.lines[ 1 ].text );
        TEST.ASSERT.ok( _tpl.lines.some( function ( l ) { return l.text.indexOf( "pa" ) !== -1 && l.text.indexOf( "2d6" ) !== -1; } ), "La monnaie en dés est dans les lignes, obtenu : " + JSON.stringify( _tpl.lines.map( function ( l ) { return l.text; } ) ) );
        TEST.ASSERT.equal( _tpl.coins.po, 10, "10 po (fixe) enregistrés dans coins, obtenu : " + JSON.stringify( _tpl.coins ) );
        ADMIN.Main.cancelLootTemplateEdit();
    } );
    return TEST.withCleanup( _promise, function () { _restore(); } );
} );

TEST.RUNNER.register( "[ADMIN] loot : lignes refondues (Objet + | % | Nombre libre | Magique | ×), quantités « 3 » / « 2d6 » / « 2-4 », validation et round-trip", function () {
    let _store = {
        "characters": {},
        "admin_loot_templates": { "mj-uid": { "owner": "mj-uid", "items": [] } }
    };
    let _restore = TEST_stubAdminRemote( _store );
    let _promise = Promise.resolve().then( function () {
        ADMIN.Main.loadLootTemplates();
        ADMIN.Main.cancelLootTemplateEdit();   // formulaire vierge
        return TEST.wait( 200 );
    } ).then( function () {
        document.getElementById( "loot-tpl-name" ).value = "Refonte";
        let _row = document.querySelectorAll( "#loot-tpl-lines .loot-form-line" )[ 0 ];
        // ordre des cellules : Objet (+) d'abord, puis %, Nombre, Magique, ×
        let _classes = [];
        for ( let i = 0; i < _row.children.length; i++ ) {
            _classes.push( _row.children[ i ].className );
        }
        TEST.ASSERT.ok( _classes[ 0 ].indexOf( "loot-item-cell" ) !== -1, "1re cellule = Objet, obtenu : " + _classes.join( " | " ) );
        TEST.ASSERT.ok( _classes[ 1 ].indexOf( "loot-line-pct" ) !== -1, "2e cellule = %, obtenu : " + _classes.join( " | " ) );
        TEST.ASSERT.ok( _classes[ 2 ].indexOf( "loot-line-qty" ) !== -1, "3e cellule = Nombre, obtenu : " + _classes.join( " | " ) );
        TEST.ASSERT.ok( _classes[ 3 ].indexOf( "loot-line-magic" ) !== -1, "4e cellule = Magique, obtenu : " + _classes.join( " | " ) );
        // le bouton d'ouverture du picker est un « + » (plus « Choisir… »)
        let _pick = _row.querySelector( ".loot-item-pick" );
        TEST.ASSERT.equal( _pick.textContent, "+", "Le bouton du picker est un « + », obtenu : " + _pick.textContent );
        // champ Nombre libre : « 2d6 » puis « 2-4 »
        TEST_setInputValue( _row.querySelector( ".loot-line-item" ), "Dague" );
        TEST_setInputValue( _row.querySelector( ".loot-line-qty" ), "2d6" );
        TEST.ASSERT.equal( TEST_lootLineTexts(), "2d6 Dague", "Configuration « 2d6 Dague », obtenu : " + TEST_lootLineTexts() );
        TEST_setInputValue( _row.querySelector( ".loot-line-qty" ), "2-4" );
        TEST.ASSERT.equal( TEST_lootLineTexts(), "2-4 Dague", "Configuration « 2-4 Dague », obtenu : " + TEST_lootLineTexts() );
        // quantité invalide : champ marqué + enregistrement refusé
        TEST_setInputValue( _row.querySelector( ".loot-line-qty" ), "abc" );
        TEST.ASSERT.ok( _row.querySelector( ".loot-line-qty" ).classList.contains( "loot-line-qty--invalid" ), "Le champ invalide est marqué" );
        ADMIN.Main.saveLootTemplate();
        return TEST.wait( 150 );
    } ).then( function () {
        TEST.ASSERT.equal( _store[ "admin_loot_templates" ][ "mj-uid" ].items.length, 0, "Rien enregistré avec une quantité invalide" );
        let _fb = document.getElementById( "loot-tpl-feedback" ).textContent;
        TEST.ASSERT.ok( _fb.indexOf( "Quantité invalide" ) !== -1, "Feedback d'erreur de quantité, obtenu : " + _fb );
        // correction puis enregistrement : « 25% 2d6 Dague » + ligne fourchette
        let _row = document.querySelectorAll( "#loot-tpl-lines .loot-form-line" )[ 0 ];
        TEST_setInputValue( _row.querySelector( ".loot-line-qty" ), "2d6" );
        TEST_setInputValue( _row.querySelector( ".loot-line-pct" ), "25" );
        ADMIN.Main.addLootLine();
        let _row2 = document.querySelectorAll( "#loot-tpl-lines .loot-form-line" )[ 1 ];
        TEST_setInputValue( _row2.querySelector( ".loot-line-item" ), "Potion de soins" );
        TEST_setInputValue( _row2.querySelector( ".loot-line-qty" ), "2-4" );
        TEST.ASSERT.equal( TEST_lootLineTexts(), "25% 2d6 Dague\n2-4 Potion de soins", "Configuration des deux lignes, obtenu : " + TEST_lootLineTexts() );
        ADMIN.Main.saveLootTemplate();
        return TEST.wait( 150 );
    } ).then( function () {
        let _tpl = _store[ "admin_loot_templates" ][ "mj-uid" ].items[ 0 ];
        TEST.ASSERT.equal( _tpl.lines[ 0 ].text, "25% 2d6 Dague", "Ligne 1 enregistrée, obtenu : " + _tpl.lines[ 0 ].text );
        TEST.ASSERT.equal( _tpl.lines[ 1 ].text, "2-4 Potion de soins", "Ligne 2 enregistrée, obtenu : " + _tpl.lines[ 1 ].text );
        // réédition : les champs sont re-remplis, le round-trip est stable
        ADMIN.Main.editLootTemplate( 0 );
        return TEST.wait( 100 );
    } ).then( function () {
        let _rows = document.querySelectorAll( "#loot-tpl-lines .loot-form-line" );
        TEST.ASSERT.equal( _rows[ 0 ].querySelector( ".loot-line-qty" ).value, "2d6", "Réédition : Nombre ligne 1, obtenu : " + _rows[ 0 ].querySelector( ".loot-line-qty" ).value );
        TEST.ASSERT.equal( _rows[ 0 ].querySelector( ".loot-line-pct" ).value, "25", "Réédition : % ligne 1" );
        TEST.ASSERT.equal( _rows[ 1 ].querySelector( ".loot-line-qty" ).value, "2-4", "Réédition : Nombre ligne 2, obtenu : " + _rows[ 1 ].querySelector( ".loot-line-qty" ).value );
        ADMIN.Main.saveLootTemplate();
        return TEST.wait( 150 );
    } ).then( function () {
        let _tpl = _store[ "admin_loot_templates" ][ "mj-uid" ].items[ 0 ];
        TEST.ASSERT.equal( _tpl.lines[ 0 ].text, "25% 2d6 Dague", "Round-trip ligne 1 stable, obtenu : " + _tpl.lines[ 0 ].text );
        TEST.ASSERT.equal( _tpl.lines[ 1 ].text, "2-4 Potion de soins", "Round-trip ligne 2 stable, obtenu : " + _tpl.lines[ 1 ].text );
        ADMIN.Main.cancelLootTemplateEdit();
    } );
    return TEST.withCleanup( _promise, function () { _restore(); } );
} );

TEST.RUNNER.register( "[ADMIN] loot : case Magique auto-cochée à la saisie du nom (objet magique du dataset), case touchée à la main prioritaire", function () {
    let _store = {
        "characters": {},
        "admin_loot_templates": { "mj-uid": { "owner": "mj-uid", "items": [] } }
    };
    let _restore = TEST_stubAdminRemote( _store );
    let _promise = Promise.resolve().then( function () {
        ADMIN.Main.loadLootTemplates();
        ADMIN.Main.cancelLootTemplateEdit();   // formulaire vierge
        return TEST.wait( 200 );
    } ).then( function () {
        document.getElementById( "loot-tpl-name" ).value = "AutoMagique";
        // saisie MANUELLE du nom d'un objet magique du dataset : la case se coche toute seule
        let _row = document.querySelectorAll( "#loot-tpl-lines .loot-form-line" )[ 0 ];
        TEST_setInputValue( _row.querySelector( ".loot-line-item" ), "Pierre d'éternité (fuseau blanc perle)" );
        _row = document.querySelectorAll( "#loot-tpl-lines .loot-form-line" )[ 0 ];
        TEST.ASSERT.equal( _row.querySelector( ".loot-line-magic input" ).checked, true, "Nom magique saisi à la main : case Magique cochée automatiquement" );
        TEST.ASSERT.notNull( _row.querySelector( ".loot-bonus-row" ), "La sous-ligne des runes apparaît" );
        TEST.ASSERT.equal( TEST_lootLineTexts(), "! Pierre d'éternité (fuseau blanc perle)", "La configuration porte le « ! », obtenu : " + TEST_lootLineTexts() );
        // décochage MANUEL : prioritaire sur l'auto-cochage
        TEST_setChecked( _row.querySelector( ".loot-line-magic input" ), false );
        _row = document.querySelectorAll( "#loot-tpl-lines .loot-form-line" )[ 0 ];
        TEST.ASSERT.equal( _row.querySelector( ".loot-line-magic input" ).checked, false, "Décochage manuel appliqué" );
        TEST.ASSERT.equal( TEST_lootLineTexts(), "Pierre d'éternité (fuseau blanc perle)", "Plus de « ! » après décochage, obtenu : " + TEST_lootLineTexts() );
        // un autre nom magique saisi ne RECOCHE pas la case touchée à la main
        TEST_setInputValue( _row.querySelector( ".loot-line-item" ), "Dague empoisonnée" );
        _row = document.querySelectorAll( "#loot-tpl-lines .loot-form-line" )[ 0 ];
        TEST.ASSERT.equal( _row.querySelector( ".loot-line-magic input" ).checked, false, "Case touchée à la main : un nom magique ne la recoche pas" );
        TEST.ASSERT.equal( TEST_lootLineTexts(), "Dague empoisonnée", "Ligne sans « ! » (choix manuel respecté), obtenu : " + TEST_lootLineTexts() );
        // ligne 2 : nom mundane saisi → case décochée, pas de sous-ligne runes
        ADMIN.Main.addLootLine();
        let _row2 = document.querySelectorAll( "#loot-tpl-lines .loot-form-line" )[ 1 ];
        TEST_setInputValue( _row2.querySelector( ".loot-line-item" ), "Épée longue" );
        _row2 = document.querySelectorAll( "#loot-tpl-lines .loot-form-line" )[ 1 ];
        TEST.ASSERT.equal( _row2.querySelector( ".loot-line-magic input" ).checked, false, "Nom mundane : case décochée" );
        TEST.ASSERT.isNull( _row2.querySelector( ".loot-bonus-row" ), "Pas de sous-ligne runes sur un objet mundane" );
        // coche MANUELLE puis nom magique : la case touchée reste cochée
        TEST_setChecked( _row2.querySelector( ".loot-line-magic input" ), true );
        _row2 = document.querySelectorAll( "#loot-tpl-lines .loot-form-line" )[ 1 ];
        TEST.ASSERT.notNull( _row2.querySelector( ".loot-bonus-row" ), "La coche manuelle fait apparaître les runes" );
        TEST_setInputValue( _row2.querySelector( ".loot-line-item" ), "Pierre d'éternité (galet poli)" );
        _row2 = document.querySelectorAll( "#loot-tpl-lines .loot-form-line" )[ 1 ];
        TEST.ASSERT.equal( _row2.querySelector( ".loot-line-magic input" ).checked, true, "Case cochée à la main : conservée quel que soit le nom saisi" );
        TEST.ASSERT.equal( TEST_lootLineTexts(), "Dague empoisonnée\n! Pierre d'éternité (galet poli)", "Configuration des deux lignes, obtenu : " + TEST_lootLineTexts() );
        ADMIN.Main.saveLootTemplate( true );
        return TEST.wait( 150 );
    } ).then( function () {
        let _tpl = _store[ "admin_loot_templates" ][ "mj-uid" ].items[ 0 ];
        TEST.ASSERT.equal( _tpl.lines[ 0 ].text, "Dague empoisonnée", "Ligne 1 enregistrée sans « ! » (décochage manuel), obtenu : " + _tpl.lines[ 0 ].text );
        TEST.ASSERT.equal( _tpl.lines[ 1 ].text, "! Pierre d'éternité (galet poli)", "Ligne 2 enregistrée avec « ! » (coche manuelle), obtenu : " + _tpl.lines[ 1 ].text );
    } );
    return TEST.withCleanup( _promise, function () { _restore(); } );
} );

TEST.RUNNER.register( "[ADMIN] loot : lignes d'argent refondues (monnaie | % | Montant libre | ×), fourchette de pièces, validation et round-trip", function () {
    let _store = {
        "characters": {},
        "admin_loot_templates": { "mj-uid": { "owner": "mj-uid", "items": [] } }
    };
    let _restore = TEST_stubAdminRemote( _store );
    let _promise = Promise.resolve().then( function () {
        ADMIN.Main.loadLootTemplates();
        ADMIN.Main.cancelLootTemplateEdit();   // formulaire vierge
        return TEST.wait( 200 );
    } ).then( function () {
        document.getElementById( "loot-tpl-name" ).value = "Argent";
        ADMIN.Main.addLootCoin();
        let _row = document.querySelectorAll( "#loot-tpl-coins .loot-coin-line" )[ 0 ];
        // anatomie : monnaie (seul sélecteur), %, Montant libre, × — plus de sélecteur de mode
        TEST.ASSERT.equal( _row.querySelectorAll( "select" ).length, 1, "Un seul sélecteur (la monnaie), obtenu : " + _row.querySelectorAll( "select" ).length );
        TEST.ASSERT.notNull( _row.querySelector( ".loot-line-pct" ), "Le champ % est présent" );
        TEST.ASSERT.notNull( _row.querySelector( ".loot-coin-amt" ), "Le champ Montant libre est présent" );
        // montant fixe → syntaxe « 10 pa »
        TEST_setInputValue( _row.querySelector( ".loot-coin-amt" ), "10" );
        TEST.ASSERT.equal( TEST_lootLineTexts(), "10 pa", "Configuration « 10 pa », obtenu : " + TEST_lootLineTexts() );
        // fourchette + % → syntaxe « 50% 2-4 pa »
        TEST_setInputValue( _row.querySelector( ".loot-coin-amt" ), "2-4" );
        TEST_setInputValue( _row.querySelector( ".loot-line-pct" ), "50" );
        TEST.ASSERT.equal( TEST_lootLineTexts(), "50% 2-4 pa", "Configuration « 50% 2-4 pa », obtenu : " + TEST_lootLineTexts() );
        // montant invalide : champ marqué + enregistrement refusé
        TEST_setInputValue( _row.querySelector( ".loot-coin-amt" ), "abc" );
        TEST.ASSERT.ok( _row.querySelector( ".loot-coin-amt" ).classList.contains( "loot-line-qty--invalid" ), "Le montant invalide est marqué" );
        ADMIN.Main.saveLootTemplate();
        return TEST.wait( 150 );
    } ).then( function () {
        TEST.ASSERT.equal( _store[ "admin_loot_templates" ][ "mj-uid" ].items.length, 0, "Rien enregistré avec un montant invalide" );
        let _fb = document.getElementById( "loot-tpl-feedback" ).textContent;
        TEST.ASSERT.ok( _fb.indexOf( "Quantité invalide" ) !== -1 || _fb.indexOf( "Montant" ) !== -1, "Feedback d'erreur de montant, obtenu : " + _fb );
        // correction : ligne fixe 10 pa + ligne fourchette 50% 2-4 po
        let _row = document.querySelectorAll( "#loot-tpl-coins .loot-coin-line" )[ 0 ];
        TEST_setInputValue( _row.querySelector( ".loot-coin-amt" ), "10" );
        TEST_setInputValue( _row.querySelector( ".loot-line-pct" ), "100" );
        ADMIN.Main.addLootCoin();
        let _row2 = document.querySelectorAll( "#loot-tpl-coins .loot-coin-line" )[ 1 ];
        let _sel = _row2.querySelector( ".loot-coin-key" );
        _sel.value = "po";
        _sel.dispatchEvent( new Event( "change", { "bubbles": true } ) );
        _row2 = document.querySelectorAll( "#loot-tpl-coins .loot-coin-line" )[ 1 ];
        TEST_setInputValue( _row2.querySelector( ".loot-coin-amt" ), "2-4" );
        TEST_setInputValue( _row2.querySelector( ".loot-line-pct" ), "50" );
        TEST.ASSERT.equal( TEST_lootLineTexts(), "10 pa\n50% 2-4 po", "Configuration des deux lignes, obtenu : " + TEST_lootLineTexts() );
        ADMIN.Main.saveLootTemplate();
        return TEST.wait( 150 );
    } ).then( function () {
        let _tpl = _store[ "admin_loot_templates" ][ "mj-uid" ].items[ 0 ];
        TEST.ASSERT.equal( _tpl.coins.pa, 10, "10 pa fixe dans la carte coins, obtenu : " + JSON.stringify( _tpl.coins ) );
        TEST.ASSERT.equal( _tpl.lines.length, 1, "1 ligne de texte (la fourchette à %), obtenu : " + JSON.stringify( _tpl.lines ) );
        TEST.ASSERT.equal( _tpl.lines[ 0 ].text, "50% 2-4 po", "Ligne fourchette enregistrée, obtenu : " + _tpl.lines[ 0 ].text );
        // réédition : les champs sont re-remplis, le round-trip est stable
        ADMIN.Main.editLootTemplate( 0 );
        return TEST.wait( 100 );
    } ).then( function () {
        let _rows = document.querySelectorAll( "#loot-tpl-coins .loot-coin-line" );
        TEST.ASSERT.equal( _rows.length, 2, "2 lignes monnaie rechargées, obtenu : " + _rows.length );
        TEST.ASSERT.equal( _rows[ 0 ].querySelector( ".loot-coin-amt" ).value, "10", "Réédition : montant ligne 1, obtenu : " + _rows[ 0 ].querySelector( ".loot-coin-amt" ).value );
        TEST.ASSERT.equal( _rows[ 1 ].querySelector( ".loot-coin-amt" ).value, "2-4", "Réédition : montant ligne 2, obtenu : " + _rows[ 1 ].querySelector( ".loot-coin-amt" ).value );
        TEST.ASSERT.equal( _rows[ 1 ].querySelector( ".loot-line-pct" ).value, "50", "Réédition : % ligne 2" );
        TEST.ASSERT.equal( _rows[ 1 ].querySelector( ".loot-coin-key" ).value, "po", "Réédition : monnaie ligne 2" );
        ADMIN.Main.saveLootTemplate();
        return TEST.wait( 150 );
    } ).then( function () {
        let _tpl = _store[ "admin_loot_templates" ][ "mj-uid" ].items[ 0 ];
        TEST.ASSERT.equal( _tpl.coins.pa, 10, "Round-trip : 10 pa toujours dans coins" );
        TEST.ASSERT.equal( _tpl.lines[ 0 ].text, "50% 2-4 po", "Round-trip ligne fourchette stable, obtenu : " + _tpl.lines[ 0 ].text );
        ADMIN.Main.cancelLootTemplateEdit();
    } );
    return TEST.withCleanup( _promise, function () { _restore(); } );
} );

TEST.RUNNER.register( "[ADMIN] loot : aide IA — prompt à copier (règles + noms d'objets par catégorie depuis STUFFS)", function () {
    let _store = {
        "characters": {},
        "admin_loot_templates": { "mj-uid": { "owner": "mj-uid", "items": [] } }
    };
    let _restore = TEST_stubAdminRemote( _store );
    // presse-papiers stubbé : le vrai navigator.clipboard est asynchrone et
    // dépendant des permissions du navigateur (assert flaky sinon)
    let _copied_text = null;
    let _own_clipboard = Object.getOwnPropertyDescriptor( navigator, "clipboard" );
    Object.defineProperty( navigator, "clipboard", {
        "configurable": true,
        "value": { "writeText": function ( text ) { _copied_text = text; return Promise.resolve(); } }
    } );
    let _promise = Promise.resolve().then( function () {
        ADMIN.Main.loadLootTemplates();
        return TEST.wait( 150 );
    } ).then( function () {
        // le bloc d'aide existe dans la popup, règles remplies
        TEST.ASSERT.notNull( document.querySelector( "#loot-tpl-popup .loot-ai-help" ), "Le bloc « Aide IA » existe dans la popup" );
        TEST.ASSERT.equal( document.querySelectorAll( ".event-actions .loot-import" ).length, 0, "Le bloc import n'est plus dans la rangée flex des boutons (pleine largeur)" );
        TEST.ASSERT.notNull( document.querySelector( "#loot-tpl-popup .loot-import" ), "Le bloc import est toujours dans la popup" );
        let _rules = document.getElementById( "ai-prompt-rules" ).textContent;
        TEST.ASSERT.ok( _rules.indexOf( "SYNTAXE D'UNE LIGNE D'OBJET" ) !== -1, "Les règles de syntaxe sont dans le bloc" );
        TEST.ASSERT.ok( _rules.indexOf( "2-4" ) !== -1 && _rules.indexOf( "hérite de" ) !== -1, "Les règles couvrent fourchette et héritage" );
        // cases par catégorie avec compteurs calculés depuis STUFFS
        let _boxes = document.querySelectorAll( "#ai-prompt-kinds input[data-kind]" );
        TEST.ASSERT.equal( _boxes.length, 8, "8 catégories (6 kinds + trésors + runes), obtenu : " + _boxes.length );
        let _treasure = ADMIN_ITEMS.treasure || [];
        let _expected_weapons = STUFFS.filter( function ( e ) {
            return e.name && !/ \(rune\)$/.test( e.name ) && STUFFS.getKindKeyOfData( e ) === "weapon" && _treasure.indexOf( e.name ) === -1;
        } ).length;
        let _weapon_label = document.querySelector( "#ai-prompt-kinds input[data-kind='weapon']" ).parentNode.textContent;
        TEST.ASSERT.ok( _weapon_label.indexOf( "(" + _expected_weapons + ")" ) !== -1, "Compteur Armes calculé depuis STUFFS = " + _expected_weapons + ", obtenu : " + _weapon_label );
        // prompt par défaut : règles + catégories cochées, pas les décochées
        let _prompt = ADMIN.Main.buildAiPrompt();
        TEST.ASSERT.ok( _prompt.text.indexOf( "SYNTAXE D'UNE LIGNE D'OBJET" ) !== -1, "Le prompt contient les règles" );
        TEST.ASSERT.ok( _prompt.text.indexOf( "--- Armes ---" ) !== -1, "Le prompt contient les armes (cochées par défaut)" );
        let _armes_at = _prompt.text.indexOf( "--- Armes ---" );
        TEST.ASSERT.ok( _prompt.text.indexOf( "Dague", _armes_at ) !== -1, "Le prompt liste des noms réels de la base après l'en-tête Armes (Dague)" );
        TEST.ASSERT.ok( _prompt.text.indexOf( "--- Autres objets ---" ) === -1, "Les catégories décochées sont exclues" );
        TEST.ASSERT.ok( _prompt.text.indexOf( "--- Runes ---" ) !== -1, "Les runes sont incluses (cochées par défaut)" );
        TEST.ASSERT.ok( _prompt.text.indexOf( "(rune)" ) === -1, "Les noms de runes sont listés sans le suffixe" );
        TEST.ASSERT.ok( _prompt.count > 0, "Compteur de noms du prompt > 0, obtenu : " + _prompt.count );
        // décocher Armes → exclues du prompt
        let _weapon_box = document.querySelector( "#ai-prompt-kinds input[data-kind='weapon']" );
        _weapon_box.checked = false;
        let _prompt2 = ADMIN.Main.buildAiPrompt();
        TEST.ASSERT.ok( _prompt2.text.indexOf( "--- Armes ---" ) === -1, "Armes décochées = exclues du prompt" );
        TEST.ASSERT.ok( _prompt2.count < _prompt.count, "Le compteur diminue, obtenu : " + _prompt2.count + " vs " + _prompt.count );
        _weapon_box.checked = true;
        // le bouton copier : presse-papiers stubbé → feedback ok + texte capturé
        document.getElementById( "ai-prompt-copy" ).click();
        return TEST.wait( 50 );
    } ).then( function () {
        let _fb = document.getElementById( "ai-prompt-feedback" ).textContent;
        TEST.ASSERT.ok( _fb.indexOf( "Prompt copié" ) !== -1, "Le clic « Copier » affiche le feedback ok, obtenu : " + _fb );
        TEST.ASSERT.ok( _copied_text && _copied_text.indexOf( "SYNTAXE D'UNE LIGNE D'OBJET" ) !== -1, "Le texte copié contient les règles" );
        TEST.ASSERT.ok( _copied_text && _copied_text.indexOf( "--- Armes ---" ) !== -1, "Le texte copié contient les noms des catégories cochées" );
    } );
    return TEST.withCleanup( _promise, function () {
        if ( _own_clipboard ) {
            Object.defineProperty( navigator, "clipboard", _own_clipboard );
        }
        else {
            delete navigator.clipboard;
        }
        _restore();
    } );
} );

TEST.RUNNER.register( "[ADMIN] loot : textarea d'import pré-rempli en édition (définition existante, modification puis application)", function () {
    let _store = {
        "characters": {},
        "admin_loot_templates": { "mj-uid": { "owner": "mj-uid", "items": [ { "name": "Voleur", "lines": [ { "text": "25% 3 Dague" }, { "text": "2d6 Potions de soins" } ], "coins": { "po": 10 }, "note": "clé rouillée", "inherits": [] } ] } }
    };
    let _restore = TEST_stubAdminRemote( _store );
    let _promise = Promise.resolve().then( function () {
        ADMIN.Main.loadLootTemplates();
        return TEST.wait( 150 );
    } ).then( function () {
        // nouveau template : textarea vide
        document.getElementById( "loot-tpl-new-btn" ).click();
        TEST.ASSERT.equal( document.getElementById( "loot-import-text" ).value, "", "Textarea vide sur « Nouveau template »" );
        ADMIN.Main.cancelLootTemplateEdit();
        // édition d'un template existant : textarea pré-rempli avec sa définition
        ADMIN.Main.editLootTemplate( 0 );
        return TEST.wait( 100 );
    } ).then( function () {
        let _ta = document.getElementById( "loot-import-text" );
        TEST.ASSERT.ok( _ta.value.indexOf( "nom: Voleur" ) !== -1, "Textarea pré-rempli : nom, obtenu : " + _ta.value );
        TEST.ASSERT.ok( _ta.value.indexOf( "note: clé rouillée" ) !== -1, "Textarea pré-rempli : note" );
        TEST.ASSERT.ok( _ta.value.indexOf( "25% 3 Dague" ) !== -1, "Textarea pré-rempli : ligne 1" );
        TEST.ASSERT.ok( _ta.value.indexOf( "2d6 Potions de soins" ) !== -1, "Textarea pré-rempli : ligne 2" );
        TEST.ASSERT.ok( _ta.value.indexOf( "10 po" ) !== -1, "Textarea pré-rempli : monnaie fixe" );
        // modification dans le textarea puis application au formulaire
        _ta.value = "nom: Voleur\nnote: clé rouillée\n50% 2-4 Dague\n10 po";
        document.querySelector( ".loot-import button" ).click();
        return TEST.wait( 100 );
    } ).then( function () {
        TEST.ASSERT.equal( document.getElementById( "loot-tpl-name" ).value, "Voleur", "Nom rechargeé depuis le texte" );
        let _rows = document.querySelectorAll( "#loot-tpl-lines .loot-form-line" );
        TEST.ASSERT.equal( _rows.length, 1, "1 ligne objet après import, obtenu : " + _rows.length );
        TEST.ASSERT.equal( _rows[ 0 ].querySelector( ".loot-line-item" ).value, "Dague", "Ligne importée = Dague" );
        TEST.ASSERT.equal( _rows[ 0 ].querySelector( ".loot-line-pct" ).value, "50", "Ligne importée à 50 %" );
        TEST.ASSERT.equal( _rows[ 0 ].querySelector( ".loot-line-qty" ).value, "2-4", "Ligne importée en fourchette, obtenu : " + _rows[ 0 ].querySelector( ".loot-line-qty" ).value );
        TEST.ASSERT.equal( document.querySelectorAll( "#loot-tpl-coins .loot-coin-line" ).length, 1, "1 ligne monnaie après import" );
        // « MAJ depuis le formulaire » : le textarea suit le tableau
        TEST.ASSERT.notNull( document.getElementById( "loot-import-refresh" ), "Le bouton « MAJ depuis le formulaire » existe" );
        document.getElementById( "loot-tpl-name" ).value = "Voleur bis";
        document.getElementById( "loot-import-refresh" ).click();
        TEST.ASSERT.ok( document.getElementById( "loot-import-text" ).value.indexOf( "nom: Voleur bis" ) !== -1, "Textarea mis à jour depuis le formulaire (nom modifié), obtenu : " + document.getElementById( "loot-import-text" ).value );
        document.getElementById( "loot-tpl-name" ).value = "Voleur";
        document.getElementById( "loot-import-refresh" ).click();
        TEST.ASSERT.ok( document.getElementById( "loot-import-text" ).value.indexOf( "nom: Voleur\n" ) !== -1, "Textarea resynchronisé (retour au nom d'origine), obtenu : " + document.getElementById( "loot-import-text" ).value );
        ADMIN.Main.saveLootTemplate();
        return TEST.wait( 150 );
    } ).then( function () {
        let _tpl = _store[ "admin_loot_templates" ][ "mj-uid" ].items[ 0 ];
        TEST.ASSERT.equal( _tpl.lines.length, 1, "1 ligne enregistrée, obtenu : " + JSON.stringify( _tpl.lines ) );
        TEST.ASSERT.equal( _tpl.lines[ 0 ].text, "50% 2-4 Dague", "Ligne modifiée enregistrée, obtenu : " + _tpl.lines[ 0 ].text );
        TEST.ASSERT.equal( _tpl.coins.po, 10, "Monnaie conservée" );
        // « Enregistrer » ne quitte PAS la popup : formulaire conservé, bouton en
        // mode modification, textarea resynchronisé depuis l'état sauvegardé
        TEST.ASSERT.equal( document.getElementById( "loot-tpl-popup" ).style.display, "flex", "« Enregistrer » ne quitte pas la popup" );
        TEST.ASSERT.equal( document.getElementById( "loot-tpl-name" ).value, "Voleur", "Le formulaire garde son contenu après enregistrement" );
        TEST.ASSERT.equal( document.getElementById( "loot-tpl-save-btn" ).textContent, "Enregistrer les modifications", "Le bouton passe en mode modification, obtenu : " + document.getElementById( "loot-tpl-save-btn" ).textContent );
        TEST.ASSERT.ok( document.getElementById( "loot-import-text" ).value.indexOf( "nom: Voleur" ) !== -1, "Textarea resynchronisé depuis l'état sauvegardé" );
        // un second « Enregistrer » met à jour le MÊME template (pas de doublon)
        ADMIN.Main.saveLootTemplate();
        return TEST.wait( 150 );
    } ).then( function () {
        TEST.ASSERT.equal( _store[ "admin_loot_templates" ][ "mj-uid" ].items.length, 1, "Second enregistrement = mise à jour, pas de doublon, obtenu : " + _store[ "admin_loot_templates" ][ "mj-uid" ].items.length );
        // clonage : textarea pré-rempli avec la copie
        ADMIN.Main.cloneLootTemplate( 0 );
        return TEST.wait( 100 );
    } ).then( function () {
        let _ta = document.getElementById( "loot-import-text" );
        TEST.ASSERT.ok( _ta.value.indexOf( "nom: Voleur (copie)" ) !== -1, "Clone : textarea pré-rempli avec le nom de la copie, obtenu : " + _ta.value );
        ADMIN.Main.cancelLootTemplateEdit();
        TEST.ASSERT.equal( document.getElementById( "loot-import-text" ).value, "", "Textarea vidé à la fermeture" );
    } );
    return TEST.withCleanup( _promise, function () { _restore(); } );
} );

TEST.RUNNER.register( "[ADMIN] identification : liste pending (compétence seule, aucun jet affiché, runes en cases), Révéler la sélection / tout / Échec", function () {
    let _store = {
        "characters": {
            "perso-1": { "name": "Perso 1", "owner": "mj-uid", "save": { "uuid": "perso-1", "stuffs": [ { "kind": "weapon", "value": "Dague (Puissance d'arme +1, Enflammée)", "unidentified": true } ], "loot": [] } },
            "perso-2": { "name": "Perso 2", "owner": "mj-uid", "save": { "uuid": "perso-2", "stuffs": [ { "kind": "weapon", "value": "Dague empoisonnée", "unidentified": true } ], "loot": [] } }
        },
        "identify_requests": {
            "req-1": { "character": "perso-1", "character_name": "Perso 1", "stuff_uuid": "weapon__Dague (Puissance d'arme +1, Enflammée)", "item": "Dague", "uid": "player-uid", "name": "Player", "tradition": "arcane", "tradition_label": "Arcanique", "skill_label": "Arcanes", "rank": "Q", "roll_d20": 15, "roll_bonus": 7, "roll_total": 22, "status": "pending", "createdAt": { "toMillis": function () { return 2; } } },
            "req-2": { "character": "perso-2", "character_name": "Perso 2", "stuff_uuid": "weapon__Dague empoisonnée", "item": "Dague empoisonnée", "uid": "player-uid", "name": "Player", "tradition": "divine", "tradition_label": "Divine", "skill_label": "Religion", "rank": "E", "roll_d20": null, "roll_bonus": 9, "roll_total": 13, "status": "pending", "createdAt": { "toMillis": function () { return 1; } } },
            "req-done": { "character": "perso-1", "item": "Vieux", "status": "done" }
        }
    };
    let _restore = TEST_stubAdminRemote( _store );
    let _rows;
    let _promise = Promise.resolve().then( function () {
        ADMIN.Main.renderIdentifyRequests();
        return TEST.wait( 250 );
    } ).then( function () {
        _rows = document.querySelectorAll( "#identify-list .identify-row" );
        TEST.ASSERT.equal( _rows.length, 2, "2 demandes pending listées (la 'done' est exclue), obtenu : " + _rows.length );
        // le bouton 🔄 relit sans changer d'onglet + feedback du compte
        document.getElementById( "identify-refresh" ).click();
        return TEST.wait( 250 );
    } ).then( function () {
        _rows = document.querySelectorAll( "#identify-list .identify-row" );
        TEST.ASSERT.equal( _rows.length, 2, "🔄 : la liste est relue (2 demandes), obtenu : " + _rows.length );
        TEST.ASSERT.ok( document.getElementById( "identify-feedback" ).textContent.indexOf( "2 demandes en attente" ) !== -1, "🔄 : feedback du compte, obtenu : " + document.getElementById( "identify-feedback" ).textContent );
        // tri : la plus récente d'abord (req-1, toMillis=2)
        let _label = _rows[ 0 ].querySelector( ".identify-row-label" ).textContent;
        TEST.ASSERT.ok( _label.indexOf( "Perso 1" ) !== -1 && _label.indexOf( "Arcanique → Arcanes (Q)" ) !== -1, "La ligne cite perso + tradition → compétence (rang), obtenu : " + _label );
        TEST.ASSERT.ok( _label.indexOf( "jet" ) === -1 && _label.indexOf( "22" ) === -1, "Aucun jet affiché, même sur une ancienne demande qui en porte encore, obtenu : " + _label );
        let _label2 = _rows[ 1 ].querySelector( ".identify-row-label" ).textContent;
        TEST.ASSERT.ok( _label2.indexOf( "Divine → Religion (E)" ) !== -1, "La seconde ligne cite aussi la tradition → compétence (rang), obtenu : " + _label2 );
        TEST.ASSERT.ok( _label2.indexOf( "jet" ) === -1 && _label2.indexOf( "13" ) === -1, "Aucun total ou bonus de dé affiché sur la seconde ligne, obtenu : " + _label2 );
        // req-1 : une case pour l OBJET lui-même + une case par rune du vrai
        // nom (lue dans le save du perso)
        let _checks = _rows[ 0 ].querySelectorAll( ".identify-part-check" );
        TEST.ASSERT.equal( _checks.length, 3, "Case « Objet » + 2 runes (Dague (Puissance d'arme +1, Enflammée)), obtenu : " + _checks.length );
        TEST.ASSERT.equal( _checks[ 0 ].getAttribute( "data-part" ), "Dague", "La 1re case porte le nom de l'objet lui-même en data-part, obtenu : " + _checks[ 0 ].getAttribute( "data-part" ) );
        TEST.ASSERT.ok( _checks[ 0 ].closest( ".identify-part" ).classList.contains( "identify-part--object" ), "La 1re case porte la classe identify-part--object" );
        TEST.ASSERT.equal( _checks[ 1 ].getAttribute( "data-part" ), "Puissance d'arme +1", "La case suivante porte la rune en data-part" );
        let _btns = _rows[ 0 ].querySelectorAll( "button" );
        TEST.ASSERT.equal( _btns.length, 3, "Trois boutons quand l'objet a des runes : sélection + tout + échec, obtenu : " + _btns.length );
        TEST.ASSERT.equal( _btns[ 0 ].textContent, "Révéler la sélection", "Bouton 1 = Révéler la sélection" );
        TEST.ASSERT.equal( _btns[ 1 ].textContent, "Révéler tout", "Bouton 2 = Révéler tout" );
        TEST.ASSERT.equal( _btns[ 2 ].textContent, "Échec", "Bouton 3 = Échec" );
        // req-2 : nom sans parenthèses → une seule case, celle de l'objet lui-même
        let _btns2 = _rows[ 1 ].querySelectorAll( "button" );
        let _checks2 = _rows[ 1 ].querySelectorAll( ".identify-part-check" );
        TEST.ASSERT.equal( _checks2.length, 1, "Une case pour un nom sans runes : l'objet lui-même, obtenu : " + _checks2.length );
        TEST.ASSERT.equal( _checks2[ 0 ].getAttribute( "data-part" ), "Dague empoisonnée", "La case porte le nom de l'objet" );
        TEST.ASSERT.equal( _btns2.length, 3, "Trois boutons : sélection + tout + échec, obtenu : " + _btns2.length );
        TEST.ASSERT.equal( _btns2[ 0 ].textContent, "Révéler la sélection", "Bouton 1 = Révéler la sélection" );
        // Révélation PARTIELLE sur req-1 : la case cochée passe dans revealed_parts
        TEST_setChecked( _checks[ 1 ], true );
        _btns[ 0 ].click();
        return TEST.wait( 300 );
    } ).then( function () {
        let _st = _store.characters[ "perso-1" ].save.stuffs[ 0 ];
        TEST.ASSERT.equal( JSON.stringify( _st.revealed_parts ), JSON.stringify( [ "Puissance d'arme +1" ] ), "Révéler la sélection : revealed_parts = [rune cochée], obtenu : " + JSON.stringify( _st.revealed_parts ) );
        TEST.ASSERT.equal( _st.unidentified, true, "Révélation partielle : unidentified reste true (redemande possible)" );
        TEST.ASSERT.ok( !_store.identify_requests[ "req-1" ], "La demande req-1 est supprimée" );
        TEST.ASSERT.ok( document.getElementById( "identify-feedback" ).textContent.indexOf( "en partie" ) !== -1, "Feedback 'Révélé en partie', obtenu : " + document.getElementById( "identify-feedback" ).textContent );
        // la réponse MJ passe par les notifications du joueur (note from_server)
        let _notes1 = _store.characters[ "perso-1" ].save.notes || [];
        let _note1  = null;
        _notes1.forEach( function ( n ) { if ( n.from_server && n.category === "Identification" ) { _note1 = n; } } );
        TEST.ASSERT.notNull( _note1, "Révélation partielle : une note from_server « Identification » est poussée dans save.notes du joueur" );
        TEST.ASSERT.ok( _note1 && _note1.title.indexOf( "Révélation partielle" ) !== -1, "La note s'appelle « Révélation partielle — … », obtenu : " + ( _note1 && _note1.title ) );
        TEST.ASSERT.equal( document.querySelectorAll( "#identify-list .identify-row" ).length, 1, "La liste est re-rendue (1 demande restante)" );
        // « Révéler tout » sur la demande restante : unidentified=false, revealed_parts vidé
        document.querySelector( "#identify-list .identify-row" ).querySelectorAll( "button" )[ 1 ].click();
        return TEST.wait( 300 );
    } ).then( function () {
        let _st = _store.characters[ "perso-2" ].save.stuffs[ 0 ];
        TEST.ASSERT.equal( _st.unidentified, false, "Révéler tout : unidentified passe à false" );
        TEST.ASSERT.equal( JSON.stringify( _st.revealed_parts ), JSON.stringify( [] ), "Révéler tout : revealed_parts est vidé" );
        TEST.ASSERT.ok( !_store.identify_requests[ "req-2" ], "La demande req-2 est supprimée" );
        TEST.ASSERT.ok( document.getElementById( "identify-feedback" ).textContent.indexOf( "Révélé" ) !== -1, "Feedback 'Révélé', obtenu : " + document.getElementById( "identify-feedback" ).textContent );
        let _notes2 = _store.characters[ "perso-2" ].save.notes || [];
        let _note2  = null;
        _notes2.forEach( function ( n ) { if ( n.from_server && n.category === "Identification" && n.title.indexOf( "Révélé —" ) !== -1 ) { _note2 = n; } } );
        TEST.ASSERT.notNull( _note2, "Révéler tout : une note from_server « Révélé — … » est poussée dans les notifications du joueur" );
        // « Échec » : une nouvelle demande est supprimée sans rien révéler
        _store.identify_requests[ "req-3" ] = { "character": "perso-2", "character_name": "Perso 2", "stuff_uuid": "weapon__Dague empoisonnée", "item": "Dague empoisonnée", "status": "pending", "createdAt": { "toMillis": function () { return 3; } } };
        ADMIN.Main.renderIdentifyRequests();
        return TEST.wait( 250 );
    } ).then( function () {
        let _rows = document.querySelectorAll( "#identify-list .identify-row" );
        TEST.ASSERT.equal( _rows.length, 1, "La nouvelle demande est listée" );
        let _btns = _rows[ 0 ].querySelectorAll( "button" );
        _btns[ _btns.length - 1 ].click(); // « Échec » (dernier bouton)
        return TEST.wait( 300 );
    } ).then( function () {
        TEST.ASSERT.ok( !_store.identify_requests[ "req-3" ], "Échec : la demande req-3 est supprimée" );
        TEST.ASSERT.equal( _store.characters[ "perso-2" ].save.stuffs[ 0 ].unidentified, false, "Échec : l'objet n'est pas révélé (unidentified inchangé)" );
        let _notes = _store.characters[ "perso-2" ].save.notes || [];
        let _note  = null;
        _notes.forEach( function ( n ) { if ( n.from_server && n.category === "Identification" ) { _note = n; } } );
        TEST.ASSERT.notNull( _note, "Échec : une note from_server « Identification » est poussée dans save.notes du joueur (visible dans ses Notifications au 🔄)" );
        TEST.ASSERT.ok( _note && _note.title.indexOf( "Échec" ) !== -1 && _note.title.indexOf( "Dague empoisonnée" ) !== -1, "La note cite l'échec et l'objet, obtenu : " + ( _note && _note.title ) );
        TEST.ASSERT.ok( document.getElementById( "identify-feedback" ).textContent.indexOf( "raté" ) !== -1, "Feedback 'Test raté', obtenu : " + document.getElementById( "identify-feedback" ).textContent );
        TEST.ASSERT.equal( document.querySelectorAll( "#identify-list .identify-row" ).length, 0, "Plus aucune demande en attente" );
    } );
    return TEST.withCleanup( _promise, function () { _restore(); } );
} );

TEST.RUNNER.register( "[ADMIN] groupes : seed au premier chargement, chips toggle, CRUD depuis les cochés", function () {
    let _vendredi = [ "Soleane_U96d97e9044c5e75d60e7a02e00543f7d", "splinter_U99f0513b7c35225bc9d25c8bcb0242b4", "Thorgrim_Ub3a2e95ab4f646b41968182c6b7f5f79", "torquemada_U1650d0db070a7e7a944611111", "Tyrane_U5b14a3ec560a8d4d7807dabf8754da53" ];
    let _enfants  = [ "anastasia", "cobalt", "Arkus", "Alienor" ];
    let _chars    = {};
    _vendredi.concat( _enfants ).forEach( function ( id ) {
        _chars[ id ] = { "name": "Perso " + id.slice( 0, 8 ), "owner": "mj-uid", "save": { "uuid": id } };
    } );
    // test2 est volontairement ABSENT de la base chargée pour ce test
    let _store   = { "characters": _chars, "users": { "mj-uid": { "email": "mj@test.local" } } };
    let _restore = TEST_stubAdminRemote( _store );
    let _promise = Promise.resolve().then( function () {
        let _old = document.querySelectorAll( "#tabs-bar .tab .tab-close" );
        for ( let i = 0, _size_i = _old.length; i < _size_i; i++ ) {
            ADMIN.Main.closeTabByEl( _old[ i ].closest( ".tab" ) );
        }
        ADMIN.Main.loadBase();
        ADMIN.Main.loadGroups();
        return TEST.wait( 250 );
    } ).then( function () {
        let _doc = _store[ "admin_groups" ] && _store[ "admin_groups" ][ "mj-uid" ];
        TEST.ASSERT.notNull( _doc, "Le doc admin_groups/mj-uid est amorcé au premier chargement" );
        TEST.ASSERT.equal( _doc.items.length, 3, "3 groupes seedés, obtenu : " + ( _doc && _doc.items.length ) );
        TEST.ASSERT.deepEqual( _doc.items[ 0 ], { "name": "Vendredi", "character_ids": _vendredi }, "Groupe Vendredi seedé avec les 5 uuid" );
        TEST.ASSERT.deepEqual( _doc.items[ 1 ], { "name": "Enfants", "character_ids": _enfants }, "Groupe Enfants seedé avec les 4 uuid" );
        TEST.ASSERT.deepEqual( _doc.items[ 2 ], { "name": "Test", "character_ids": [ "test2" ] }, "Groupe Test seedé avec test2" );
        let _chips = document.querySelectorAll( "#groups-chips .group-chip" );
        TEST.ASSERT.equal( _chips.length, 4, "4 chips rendues (« Tous » + 3 groupes), obtenu : " + _chips.length );
        TEST.ASSERT.isNull( document.querySelector( ".groups-bar-label" ), "Le libellé « Groupes : » est supprimé du panneau latéral" );
        TEST.ASSERT.ok( _chips[ 0 ].tagName === "LABEL" && !!_chips[ 0 ].querySelector( "input[type='checkbox']" ), "Chaque chip de groupe est un label avec case à cocher (comme « tout »)" );
        TEST.ASSERT.ok( !_chips[ 1 ].querySelector( "input" ).checked, "Cases des chips décochées sans groupe choisi" );
        TEST.ASSERT.equal( getComputedStyle( document.getElementById( "groups-chips" ) ).flexDirection, "column", "Les chips de groupes s'empilent en colonne (les unes sous les autres), obtenu : " + getComputedStyle( document.getElementById( "groups-chips" ) ).flexDirection );
        TEST.ASSERT.ok( _chips[ 0 ].textContent.indexOf( "Tous · 0/9" ) === 0, "La chip « Tous » est en tête, obtenu : " + _chips[ 0 ].textContent );
        TEST.ASSERT.equal( document.querySelectorAll( "#sel-list .sel-item" ).length, 0, "Panneau latéral vide sans groupe choisi, obtenu : " + document.querySelectorAll( "#sel-list .sel-item" ).length );
        TEST.ASSERT.ok( !!document.querySelector( "#sel-list .sel-empty" ), "Le placeholder « Choisissez un groupe » est affiché" );
        TEST.ASSERT.isNull( document.querySelector( ".sel-panel-head" ), "Le head du panneau latéral (titre / « tout » / compteur) est supprimé" );
        TEST.ASSERT.equal( document.querySelectorAll( "#characters-body tr" ).length, 1, "Tableau : une seule ligne placeholder sans groupe choisi, obtenu : " + document.querySelectorAll( "#characters-body tr" ).length );
        TEST.ASSERT.ok( !!document.querySelector( "#characters-body .table-empty" ), "Le placeholder du tableau est affiché" );
        TEST.ASSERT.ok( document.getElementById( "check-all" ).disabled, "« tout » du tableau désactivé sans groupe" );
        TEST.ASSERT.equal( _chips[ 1 ].textContent, "Vendredi · 0/5", "La chip affiche cochés/total, obtenu : " + _chips[ 1 ].textContent );
        TEST.ASSERT.equal( _chips[ 3 ].textContent, "Test · 0/1", "test2 absent de la base : la chip affiche quand même 0/1, obtenu : " + _chips[ 3 ].textContent );
        // gestion des groupes DANS l'onglet Administration, chips seules dans le panneau latéral
        TEST.ASSERT.ok( !!document.getElementById( "groups-panel" ).closest( "#pane-admin" ), "Le panneau Gérer est dans l'onglet Administration" );
        TEST.ASSERT.isNull( document.getElementById( "groups-toggle" ).closest( "#sel-panel" ), "Le bouton Gérer n'est PAS dans le panneau latéral" );
        TEST.ASSERT.ok( !!document.getElementById( "groups-chips" ).closest( "#sel-panel" ), "Les chips de groupes restent dans le panneau latéral (sélection)" );
        // panneau Gérer
        ADMIN.Main.toggleGroupsPanel();
        TEST.ASSERT.ok( !document.getElementById( "groups-panel" ).hidden, "Le panneau Gérer s'ouvre" );
        TEST.ASSERT.equal( document.querySelectorAll( "#groups-list .group-row" ).length, 3, "3 lignes dans le panneau, obtenu : " + document.querySelectorAll( "#groups-list .group-row" ).length );
        let _last_members = document.querySelector( "#groups-list .group-row:last-child .group-row-members" ).textContent;
        TEST.ASSERT.ok( _last_members.indexOf( "test2 (absent de la base)" ) !== -1, "Le membre absent est signalé, obtenu : " + _last_members );
        // clic chip Test (membre absent) : groupe affiché, liste vide, sélection inchangée
        TEST_clickGroupChip( document.querySelectorAll( "#groups-chips .group-chip" )[ 3 ] );
        TEST.ASSERT.equal( document.getElementById( "selection-count" ).textContent, "0 / 9 cochés", "La chip d'un groupe sans membre présent ne change rien, obtenu : " + document.getElementById( "selection-count" ).textContent );
        TEST.ASSERT.ok( !!document.querySelector( "#sel-list .sel-empty" ) && document.querySelector( "#sel-list .sel-empty" ).textContent.indexOf( "Aucun personnage" ) !== -1, "Groupe affiché sans membre présent : placeholder « Aucun personnage », obtenu : " + ( document.querySelector( "#sel-list .sel-empty" ) || { "textContent": "" } ).textContent );
        // clic chip Vendredi -> 5 cochés
        TEST_clickGroupChip( document.querySelectorAll( "#groups-chips .group-chip" )[ 1 ] );
        return TEST.wait( 50 );
    } ).then( function () {
        TEST.ASSERT.equal( document.getElementById( "selection-count" ).textContent, "5 / 9 cochés", "La chip Vendredi coche ses 5 membres, obtenu : " + document.getElementById( "selection-count" ).textContent );
        let _chip = document.querySelectorAll( "#groups-chips .group-chip" )[ 1 ];
        TEST.ASSERT.ok( _chip.classList.contains( "active" ), "La chip passe active (tous les membres cochés)" );
        TEST.ASSERT.ok( _chip.querySelector( "input" ).checked, "La case de la chip est cochée quand le groupe est affiché" );
        TEST.ASSERT.equal( _chip.textContent, "Vendredi · 5/5", "Compteur de la chip à jour, obtenu : " + _chip.textContent );
        TEST.ASSERT.equal( document.querySelectorAll( "#characters-body tr" ).length, 5, "Le tableau affiche les 5 membres du groupe, obtenu : " + document.querySelectorAll( "#characters-body tr" ).length );
        TEST.ASSERT.equal( document.querySelectorAll( "#characters-body .row-check:checked" ).length, 5, "5 cases cochées dans le tableau, obtenu : " + document.querySelectorAll( "#characters-body .row-check:checked" ).length );
        TEST.ASSERT.equal( document.querySelectorAll( "#sel-list .sel-item" ).length, 5, "Le panneau affiche les 5 membres du groupe affiché, obtenu : " + document.querySelectorAll( "#sel-list .sel-item" ).length );
        TEST.ASSERT.equal( document.querySelectorAll( "#sel-list .sel-item.checked" ).length, 5, "5 persos cochés aussi dans le panneau latéral (sync), obtenu : " + document.querySelectorAll( "#sel-list .sel-item.checked" ).length );
        TEST.ASSERT.equal( document.querySelectorAll( "#tabs-bar .tab .tab-close" ).length, 5, "Les 5 onglets des membres sont ouverts, obtenu : " + document.querySelectorAll( "#tabs-bar .tab .tab-close" ).length );
        // second clic -> masque la liste SEULEMENT : sélection et onglets conservés (pas lié)
        TEST_clickGroupChip( _chip );
        return TEST.wait( 50 );
    } ).then( function () {
        TEST.ASSERT.equal( document.getElementById( "selection-count" ).textContent, "5 / 9 cochés", "Second clic masque la liste mais la sélection est conservée, obtenu : " + document.getElementById( "selection-count" ).textContent );
        TEST.ASSERT.ok( !document.querySelectorAll( "#groups-chips .group-chip" )[ 1 ].classList.contains( "active" ), "La chip repasse inactive" );
        TEST.ASSERT.ok( !document.querySelectorAll( "#groups-chips .group-chip" )[ 1 ].querySelector( "input" ).checked, "La case repasse décochée au masquage" );
        TEST.ASSERT.equal( document.querySelectorAll( "#sel-list .sel-item" ).length, 0, "Second clic masque la liste du panneau, obtenu : " + document.querySelectorAll( "#sel-list .sel-item" ).length );
        TEST.ASSERT.equal( document.querySelectorAll( "#tabs-bar .tab .tab-close" ).length, 5, "Les 5 onglets restent ouverts (décochage/masquage ne ferme pas), obtenu : " + document.querySelectorAll( "#tabs-bar .tab .tab-close" ).length );
        TEST.ASSERT.ok( !!document.querySelector( "#characters-body .table-empty" ), "Tableau revenu au placeholder après masquage" );
        // réaffiche le groupe Vendredi puis n'en décoche que 3 (les onglets restent ouverts de toute façon)
        TEST_clickGroupChip( document.querySelectorAll( "#groups-chips .group-chip" )[ 1 ] );
        TEST_setChecked( document.querySelectorAll( "#characters-body .row-check" )[ 2 ], false );
        TEST_setChecked( document.querySelectorAll( "#characters-body .row-check" )[ 3 ], false );
        TEST_setChecked( document.querySelectorAll( "#characters-body .row-check" )[ 4 ], false );
        TEST.ASSERT.equal( document.getElementById( "group-save-btn" ).textContent, "Créer avec les cochés (2)", "Le bouton reflète la sélection, obtenu : " + document.getElementById( "group-save-btn" ).textContent );
        document.getElementById( "group-name" ).value = "Ma table";
        ADMIN.Main.saveGroup();
        return TEST.wait( 150 );
    } ).then( function () {
        let _items = _store[ "admin_groups" ][ "mj-uid" ].items;
        TEST.ASSERT.equal( _items.length, 4, "4 groupes après création, obtenu : " + _items.length );
        TEST.ASSERT.equal( _items[ 3 ].name, "Ma table", "Le nouveau groupe porte le nom saisi, obtenu : " + _items[ 3 ].name );
        TEST.ASSERT.equal( _items[ 3 ].character_ids.length, 2, "Les membres = les 2 personnages cochés" );
        TEST.ASSERT.equal( document.querySelectorAll( "#groups-chips .group-chip" ).length, 5, "5 chips rendues après création (« Tous » + 4 groupes)" );
        TEST.ASSERT.ok( document.getElementById( "groups-feedback" ).textContent.indexOf( "enregistré" ) !== -1, "Feedback ok affiché, obtenu : " + document.getElementById( "groups-feedback" ).textContent );
        // édition du groupe 0 : pré-remplissage + mise à jour (pas de doublon)
        ADMIN.Main.editGroup( 0 );
        TEST.ASSERT.equal( document.getElementById( "group-name" ).value, "Vendredi", "Le champ nom est pré-rempli en édition, obtenu : " + document.getElementById( "group-name" ).value );
        TEST.ASSERT.equal( document.getElementById( "group-save-btn" ).textContent, "Mettre à jour avec les cochés (2)", "Le bouton passe en mode mise à jour, obtenu : " + document.getElementById( "group-save-btn" ).textContent );
        document.getElementById( "group-name" ).value = "Vendredi renommé";
        ADMIN.Main.saveGroup();
        return TEST.wait( 150 );
    } ).then( function () {
        let _items = _store[ "admin_groups" ][ "mj-uid" ].items;
        TEST.ASSERT.equal( _items.length, 4, "Toujours 4 groupes (édition = remplacement, pas de doublon)" );
        TEST.ASSERT.equal( _items[ 0 ].name, "Vendredi renommé", "Le groupe édité porte le nouveau nom, obtenu : " + _items[ 0 ].name );
        TEST.ASSERT.equal( _items[ 0 ].character_ids.length, 2, "Les membres édités = les cochés courants" );
        // suppression du groupe créé
        ADMIN.Main.removeGroup( 3 );
        return TEST.wait( 150 );
    } ).then( function () {
        let _items = _store[ "admin_groups" ][ "mj-uid" ].items;
        TEST.ASSERT.equal( _items.length, 3, "Retour à 3 groupes après suppression, obtenu : " + _items.length );
        TEST.ASSERT.equal( document.querySelectorAll( "#groups-chips .group-chip" ).length, 4, "4 chips après suppression (« Tous » + 3 groupes)" );
        // rechargement depuis le doc : persistance, pas de re-seed
        ADMIN.Main.loadGroups();
        return TEST.wait( 150 );
    } ).then( function () {
        let _chips = document.querySelectorAll( "#groups-chips .group-chip" );
        TEST.ASSERT.equal( _chips.length, 4, "Rechargement : « Tous » + 3 chips relues du doc (pas de re-seed), obtenu : " + _chips.length );
        TEST.ASSERT.equal( _chips[ 1 ].textContent, "Vendredi renommé · 2/2", "Le nom édité est relu (membres = les 2 cochés de l'édition), obtenu : " + _chips[ 1 ].textContent );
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
        TEST.ASSERT.equal( _overlay().style.display, "flex", "Le picker RESTE ouvert apres le + (mode item)" );
        let _input = document.querySelector( "#loot-tpl-lines .loot-form-line .loot-line-item" );
        TEST.ASSERT.equal( _input.value, "Dague", "Le 1er + remplit la ligne d'origine (vide), obtenu : " + _input.value );
        TEST.ASSERT.equal( TEST_lootLineTexts(), "Dague", "La configuration suit, obtenu : " + TEST_lootLineTexts() );
        // second « + » sur une arme NON magique : une NOUVELLE ligne est créée à la suite
        let _second      = null;
        let _second_card = null;
        let _cards2      = _overlay().querySelectorAll( ".lp-card" );
        for ( let i = 0; i < _cards2.length; i++ ) {
            let n = _cards2[ i ].querySelector( ".lp-name" ).childNodes[ 0 ].textContent;
            if ( n !== "Dague" && !_cards2[ i ].querySelector( ".lp-magic-tag" ) ) {
                _second      = n;
                _second_card = _cards2[ i ];
                break;
            }
        }
        TEST.ASSERT.notNull( _second_card, "Une seconde arme non magique est listee pour le 2e +" );
        _second_card.querySelector( ".lp-add" ).click();
        TEST.ASSERT.equal( _overlay().style.display, "flex", "Le picker reste ouvert apres le 2e +" );
        let _lines = document.querySelectorAll( "#loot-tpl-lines .loot-form-line" );
        TEST.ASSERT.equal( _lines.length, 2, "Le 2e + cree une NOUVELLE ligne, obtenu : " + _lines.length );
        TEST.ASSERT.equal( _lines[ 0 ].querySelector( ".loot-line-item" ).value, "Dague", "La 1re ligne garde la Dague" );
        TEST.ASSERT.equal( _lines[ 1 ].querySelector( ".loot-line-item" ).value, _second, "La nouvelle ligne porte le 2e objet, obtenu : " + _lines[ 1 ].querySelector( ".loot-line-item" ).value );
        TEST.ASSERT.equal( TEST_lootLineTexts(), "Dague\n" + _second, "La configuration liste les deux lignes, obtenu : " + TEST_lootLineTexts() );
        // filtre tag contenu + case Magique : compte calcule depuis STUFFS
        // fermeture volontaire puis réouverture : les filtres du dernier usage sont conservés
        _overlay().querySelector( ".lp-close" ).click();
        TEST.ASSERT.equal( _overlay().style.display, "none", "« Fermer » referme le picker" );
        document.querySelector( "#loot-tpl-lines .loot-form-line .loot-item-pick" ).click();
        // la réouverture conserve les filtres du dernier usage : la puce Armes est toujours active
        TEST.ASSERT.ok( _overlay().querySelector( ".lp-chip[data-kind='weapon']" ).classList.contains( "active" ), "Réouverture = filtres conservés (puce Armes active)" );
        _overlay().querySelector( ".lp-chip[data-kind='all']" ).click();   // reset volontaire du type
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
        // la ligne 1 porte déjà la Dague : le + insère une NOUVELLE ligne (index 1)
        let _row = document.querySelectorAll( "#loot-tpl-lines .loot-form-line" )[ 1 ];
        TEST.ASSERT.equal( _row.querySelector( ".loot-line-item" ).value, _sword.name, "L'objet magique pose une nouvelle ligne, obtenu : " + _row.querySelector( ".loot-line-item" ).value );
        TEST.ASSERT.ok( _row.querySelector( ".loot-line-magic input" ).checked, "La case Magique (!) est cochee automatiquement" );
        TEST.ASSERT.notNull( _row.querySelector( ".loot-bonus-row" ), "La sous-ligne des runes apparait" );
        let _syn = TEST_lootLineTexts();
        TEST.ASSERT.equal( _syn, "Dague\n! " + _sword.name + "\n" + _second, "La configuration porte le ! magique sur la nouvelle ligne, obtenu : " + _syn );
        // picker de runes depuis la sous-ligne : pose "Puissance d'arme +1 (rune)"
        _row.querySelector( ".loot-bonus-pick" ).click();
        TEST.ASSERT.equal( _overlay().style.display, "flex", "Le picker de runes s'ouvre" );
        TEST.ASSERT.ok( _overlay().querySelector( ".loot-picker-title" ).textContent.indexOf( "rune" ) !== -1, "Le titre dit 'Choisir une rune'" );
        TEST.ASSERT.ok( _overlay().querySelector( ".lp-chip[data-kind='rune']" ).classList.contains( "active" ), "La puce Runes est forcee active" );
        _setFilter( "puissance d'arme +1" );
        _pickCard( "Puissance d'arme +1 (rune)" );
        TEST.ASSERT.equal( _overlay().style.display, "flex", "Le picker reste ouvert en mode rune (plusieurs runes possibles)" );
        _overlay().querySelector( ".lp-close" ).click();
        let _chip = document.querySelectorAll( "#loot-tpl-lines .loot-form-line" )[ 1 ].querySelector( ".loot-bonus-chip" );
        TEST.ASSERT.notNull( _chip, "La chip de rune est posee" );
        TEST.ASSERT.equal( _chip.childNodes[ 0 ].textContent, "(Puissance d" + String.fromCharCode(39) + "arme +1)", "Le suffixe rune est strippe sur la chip, obtenu : " + ( _chip && _chip.childNodes[ 0 ].textContent ) );
        _syn = TEST_lootLineTexts();
        TEST.ASSERT.equal( _syn, "Dague\n! " + _sword.name + " (Puissance d'arme +1)\n" + _second, "Configuration finale objet magique + rune, obtenu : " + _syn );
        ADMIN.Main.saveLootTemplate( true );
        return TEST.wait( 200 );
    } ).then( function () {
        let _tpl = _store[ "admin_loot_templates" ][ "mj-uid" ].items[ 0 ];
        TEST.ASSERT.notNull( _tpl, "Le template est enregistre" );
        TEST.ASSERT.equal( _tpl.lines.length, 3, "3 lignes sauvegardees (Dague + objet magique + 2e arme), obtenu : " + _tpl.lines.length );
        TEST.ASSERT.equal( _tpl.lines[ 0 ].text, "Dague", "La 1re ligne garde la Dague, obtenu : " + _tpl.lines[ 0 ].text );
        TEST.ASSERT.equal( _tpl.lines[ 1 ].text, "! " + _sword.name + " (Puissance d'arme +1)", "La ligne sauvegardee porte ! + objet + rune, obtenu : " + _tpl.lines[ 1 ].text );
    } );
    return TEST.withCleanup( _promise, function () { _restore(); LOOTPICKER.close(); } );
} );

TEST.RUNNER.register( "[ADMIN] tirages anticipés : génération figée, sélection commune (panneau latéral), drop N → loot id, envoi tel quel, lot marqué envoyé", function () {
    let _store = {
        "characters": {
            "perso-1": { "name": "Perso 1", "owner": "mj-uid", "save": { "uuid": "perso-1", "loot": [] } },
            "perso-2": { "name": "Perso 2", "owner": "mj-uid", "save": { "uuid": "perso-2", "loot": [] } },
            "perso-3": { "name": "Perso 3", "owner": "mj-uid", "save": { "uuid": "perso-3", "loot": [] } }
        },
        "users": { "mj-uid": { "email": "mj@test.local" } },
        "admin_groups": { "mj-uid": { "owner": "mj-uid", "items": [ { "name": "Team", "character_ids": [ "perso-1", "perso-2", "perso-3" ] } ] } },
        "admin_loot_templates": { "mj-uid": { "owner": "mj-uid", "items": [ { "name": "Voleur", "lines": [ { "text": "100% Dague" }, { "text": "10 pa" } ], "coins": {}, "note": "" } ] } }
    };
    let _restore = TEST_stubAdminRemote( _store );
    let _journal_before = 0;
    let _promise = Promise.resolve().then( function () {
        ADMIN.Main.loadBase();
        ADMIN.Main.loadLootTemplates();
        ADMIN.Main.loadDrafts();
        ADMIN.Main.loadGroups();
        return TEST.wait( 250 );
    } ).then( function () {
        TEST.ASSERT.notNull( document.querySelector( "#tabs-bar .tab[data-tab='drafts']" ), "L'onglet Tirages est présent dans la barre" );
        TEST.ASSERT.notNull( document.getElementById( "pane-drafts" ), "Le panneau Tirages existe" );
        TEST.ASSERT.equal( document.querySelectorAll( "#draft-tpl option" ).length, 2, "Le sélecteur propose l'option vide + Voleur, obtenu : " + document.querySelectorAll( "#draft-tpl option" ).length );
        // sélection commune = panneau latéral (plus de panneau « sélection générale » dans l'onglet)
        TEST.ASSERT.equal( document.querySelectorAll( "#sel-list .sel-item" ).length, 0, "Panneau latéral vide sans groupe choisi, obtenu : " + document.querySelectorAll( "#sel-list .sel-item" ).length );
        TEST.ASSERT.equal( document.querySelectorAll( "#draft-global-sel" ).length, 0, "Plus de panneau « sélection générale » dans l'onglet Tirages" );
        _journal_before = document.querySelectorAll( "#loot-journal-body .loot-journal-entry" ).length;
        // génération d'un lot de 2 tirages
        document.getElementById( "draft-tpl" ).value = "0";
        document.getElementById( "draft-count" ).value = "2";
        document.getElementById( "draft-name" ).value = "2 voleurs niv 1";
        document.getElementById( "draft-comment" ).value = "voleur - niv1";
        ADMIN.Main.generateDraft();
        return TEST.wait( 200 );
    } ).then( function () {
        let _items = ( _store[ "admin_loot_drafts" ] || {} )[ "mj-uid" ].items;
        TEST.ASSERT.equal( _items.length, 1, "Le lot est persisté dans admin_loot_drafts, obtenu : " + ( _items && _items.length ) );
        TEST.ASSERT.equal( _items[ 0 ].name, "2 voleurs niv 1", "Nom du lot, obtenu : " + _items[ 0 ].name );
        TEST.ASSERT.equal( _items[ 0 ].template_name, "Voleur", "Template du lot" );
        TEST.ASSERT.equal( _items[ 0 ].entries[ 0 ].entry.name, "2 voleurs niv 1", "Le tirage porte le nom du lot, obtenu : " + _items[ 0 ].entries[ 0 ].entry.name );
        TEST.ASSERT.equal( _items[ 0 ].entries[ 0 ].entry.display_name, "2 voleurs niv 1 — voleur - niv1", "Le nom joueur combine nom du lot + provenance, obtenu : " + _items[ 0 ].entries[ 0 ].entry.display_name );
        TEST.ASSERT.equal( _items[ 0 ].entries.length, 2, "2 tirages figés" );
        _items[ 0 ].entries.forEach( function ( e, i ) {
            TEST.ASSERT.equal( e.entry.lines.length, 1, "Tirage " + i + " : 1 ligne (Dague, toujours)" );
            TEST.ASSERT.equal( e.entry.lines[ 0 ].item, "Dague", "Ligne = Dague, obtenu : " + e.entry.lines[ 0 ].item );
            TEST.ASSERT.equal( e.entry.coins.pa, 10, "10 pa, obtenu : " + e.entry.coins.pa );
            TEST.ASSERT.ok( !!e.entry.uuid && e.entry.rolls.length > 0, "Chaque tirage a un uuid et le détail des jets" );
            TEST.ASSERT.deepEqual( e.sent_to, [], "Aucun envoi à la génération" );
        } );
        TEST.ASSERT.equal( _store.characters[ "perso-1" ].save.loot.length, 0, "Rien d'envoyé à la génération (perso-1)" );
        TEST.ASSERT.equal( document.querySelectorAll( "#drafts-list .draft-lot" ).length, 1, "1 lot rendu" );
        TEST.ASSERT.equal( document.querySelectorAll( "#drafts-list .draft-entry" ).length, 2, "2 tirages rendus" );
        TEST.ASSERT.equal( document.querySelectorAll( ".draft-entry .draft-line-check" ).length, 0, "Plus de sélection par ligne de tirage" );
        // un seul bouton d'envoi par tirage : « drop 0 » à 0 coché, désactivé
        let _send0 = document.querySelector( ".draft-entry[data-lot='0'][data-entry='0'] .draft-send" );
        TEST.ASSERT.notNull( _send0, "Bouton « drop N » sur le tirage" );
        TEST.ASSERT.equal( _send0.textContent, "drop 0", "Libellé « drop 0 » à 0 coché, obtenu : " + ( _send0 && _send0.textContent ) );
        TEST.ASSERT.ok( _send0.disabled, "Bouton désactivé à 0 coché" );
        // affiche le groupe Team dans le panneau (ses 3 membres cochés d'un coup)
        TEST_clickGroupChip( document.querySelector( "#groups-chips .group-chip" ) );
        TEST.ASSERT.equal( document.querySelectorAll( "#sel-list .sel-check" ).length, 3, "La chip affiche les 3 cases du groupe dans le panneau latéral commun, obtenu : " + document.querySelectorAll( "#sel-list .sel-check" ).length );
        // on décoche perso-3 DANS LE PANNEAU LATÉRAL -> 2 cochés
        TEST_setChecked( document.querySelector( "#sel-list .sel-check[data-char-id='perso-3']" ), false );
        return TEST.wait( 50 );
    } ).then( function () {
        TEST.ASSERT.equal( document.getElementById( "selection-count" ).textContent, "2 / 3 cochés", "Compteur de sélection, obtenu : " + document.getElementById( "selection-count" ).textContent );
        TEST.ASSERT.equal( document.querySelectorAll( "#characters-body .row-check:checked" ).length, 2, "Le tableau est synchronisé (2 cases cochées), obtenu : " + document.querySelectorAll( "#characters-body .row-check:checked" ).length );
        // le libellé du bouton suit la sélection (re-rendu live)
        let _send0 = document.querySelector( ".draft-entry[data-lot='0'][data-entry='0'] .draft-send" );
        TEST.ASSERT.equal( _send0.textContent, "drop 2", "Le bouton passe à « drop 2 », obtenu : " + ( _send0 && _send0.textContent ) );
        TEST.ASSERT.ok( !_send0.disabled, "Bouton activé" );
        // envoi du tirage 0 via « drop 2 »
        _send0.click();
        return TEST.wait( 300 );
    } ).then( function () {
        let _items = _store[ "admin_loot_drafts" ][ "mj-uid" ].items;
        let _e0   = _items[ 0 ].entries[ 0 ];
        TEST.ASSERT.deepEqual( _e0.sent_to, [ "perso-1", "perso-2" ], "Tirage 0 envoyé aux cochés du panneau, obtenu : " + JSON.stringify( _e0.sent_to ) );
        TEST.ASSERT.equal( _store.characters[ "perso-1" ].save.loot.length, 1, "perso-1 a reçu l'entrée" );
        TEST.ASSERT.equal( _store.characters[ "perso-2" ].save.loot.length, 1, "perso-2 a reçu l'entrée" );
        TEST.ASSERT.equal( _store.characters[ "perso-3" ].save.loot.length, 0, "perso-3 n'a rien reçu" );
        TEST.ASSERT.equal( _store.characters[ "perso-1" ].save.loot[ 0 ].uuid, _e0.entry.uuid, "L'entrée poussée est CELLE du tirage figé (pas de re-tirage)" );
        TEST.ASSERT.equal( _store.characters[ "perso-1" ].save.loot[ 0 ].lines[ 0 ].item, "Dague", "La ligne envoyée = Dague" );
        TEST.ASSERT.ok( !!_store[ "loot_claims" ][ _e0.entry.uuid ], "Doc loot_claims créé pour l'entrée envoyée" );
        // le bouton « drop 2 » s'est transformé en badge « loot 1 »
        TEST.ASSERT.equal( document.querySelectorAll( "#drafts-list .draft-lot" ).length, 1, "Le lot reste après envoi" );
        let _row0 = document.querySelector( ".draft-entry[data-lot='0'][data-entry='0']" );
        TEST.ASSERT.isNull( _row0.querySelector( ".draft-send" ), "Plus de bouton drop sur un tirage envoyé" );
        let _badge = _row0.querySelector( ".draft-loot-num.sent" );
        TEST.ASSERT.notNull( _badge, "Le bouton s'est transformé en badge « loot 1 »" );
        TEST.ASSERT.equal( _badge.textContent, "loot 1", "Le badge porte le n° du tirage, obtenu : " + ( _badge && _badge.textContent ) );
        TEST.ASSERT.ok( ( _badge.getAttribute( "title" ) || "" ).indexOf( "envoyé à Perso 1, Perso 2" ) !== -1, "Destinataires en infobulle du badge, obtenu : " + ( _badge && _badge.getAttribute( "title" ) ) );
        // tirage 1 : on décoche perso-1 -> le bouton repasse à « drop 1 »
        TEST_setChecked( document.querySelector( "#sel-list .sel-check[data-char-id='perso-1']" ), false );
        return TEST.wait( 50 );
    } ).then( function () {
        let _send1 = document.querySelector( ".draft-entry[data-lot='0'][data-entry='1'] .draft-send" );
        TEST.ASSERT.notNull( _send1, "Bouton drop sur le tirage 1" );
        TEST.ASSERT.equal( _send1.textContent, "drop 1", "Le bouton du tirage 1 passe à « drop 1 », obtenu : " + ( _send1 && _send1.textContent ) );
        _send1.click();
        return TEST.wait( 300 );
    } ).then( function () {
        let _items = _store[ "admin_loot_drafts" ][ "mj-uid" ].items;
        let _e1   = _items[ 0 ].entries[ 1 ];
        TEST.ASSERT.deepEqual( _e1.sent_to, [ "perso-2" ], "Tirage 1 envoyé à perso-2 seul, obtenu : " + JSON.stringify( _e1.sent_to ) );
        TEST.ASSERT.equal( _store.characters[ "perso-2" ].save.loot.length, 2, "perso-2 a reçu les 2 tirages" );
        TEST.ASSERT.equal( _store.characters[ "perso-2" ].save.loot[ 1 ].uuid, _e1.entry.uuid, "Entrée du tirage 1 envoyée telle quelle" );
        TEST.ASSERT.equal( _store.characters[ "perso-1" ].save.loot.length, 1, "perso-1 n'a reçu que le tirage 0" );
        TEST.ASSERT.equal( _store.characters[ "perso-3" ].save.loot.length, 0, "perso-3 n'a rien reçu" );
        let _badge2 = document.querySelector( ".draft-entry[data-lot='0'][data-entry='1'] .draft-loot-num.sent" );
        TEST.ASSERT.equal( _badge2.textContent, "loot 2", "Badge « loot 2 » sur le tirage 1, obtenu : " + ( _badge2 && _badge2.textContent ) );
        // les 2 tirages envoyés -> badge « envoyé » sur le lot
        TEST.ASSERT.notNull( document.querySelector( ".draft-lot .draft-lot-head .draft-sent-badge" ), "Le lot porte le badge « envoyé » quand tous les tirages le sont" );
        // journal loot : 2 envois de plus
        TEST.ASSERT.equal( document.querySelectorAll( "#loot-journal-body .loot-journal-entry" ).length, _journal_before + 2, "2 envois ajoutés au journal loot, obtenu : " + document.querySelectorAll( "#loot-journal-body .loot-journal-entry" ).length + " (avant : " + _journal_before + ")" );
        // suppression du lot
        ADMIN.Main.removeDraft( 0 );
        return TEST.wait( 200 );
    } ).then( function () {
        TEST.ASSERT.equal( _store[ "admin_loot_drafts" ][ "mj-uid" ].items.length, 0, "Lot supprimé de la persistance" );
        TEST.ASSERT.equal( document.querySelectorAll( "#drafts-list .draft-lot" ).length, 0, "Plus de lot rendu" );
        TEST.ASSERT.ok( !document.getElementById( "drafts-empty" ).hidden, "L'état vide est affiché" );
    } );
    return TEST.withCleanup( _promise, function () { _restore(); } );
} );

TEST.RUNNER.register( "[ADMIN] suppression d'un personnage : bouton réservé au propriétaire, confirm, purge", function () {
    let _store = {
        "characters": {
            "mine-1":  { "name": "Mon perso 1", "owner": "mj-uid", "save": { "uuid": "mine-1" } },
            "mine-2":  { "name": "Mon perso 2", "owner": "mj-uid", "save": { "uuid": "mine-2" } },
            "other-1": { "name": "Perso d'un joueur", "owner": "player-uid", "save": { "uuid": "other-1" } }
        },
        "users": { "mj-uid": { "email": "mj@test.local" }, "player-uid": { "email": "player@test.local" } },
        "admin_groups": { "mj-uid": { "owner": "mj-uid", "items": [ { "name": "Tous", "character_ids": [ "mine-1", "mine-2", "other-1" ] } ] } }
    };
    let _restore      = TEST_stubAdminRemote( _store );
    let _old_confirm  = window.confirm;
    let _confirm_ok   = true;
    let _confirm_calls = 0;
    window.confirm = function () { _confirm_calls++; return _confirm_ok; };
    let _promise = Promise.resolve().then( function () {
        ADMIN.Main.loadBase();
        ADMIN.Main.loadGroups();
        return TEST.wait( 250 );
    } ).then( function () {
        TEST_clickGroupChip( document.querySelector( "#groups-chips .group-chip" ) );
        let _dels = document.querySelectorAll( "#characters-body .char-delete" );
        TEST.ASSERT.equal( _dels.length, 2, "Un bouton × par personnage possédé (2), aucun pour celui d'un joueur, obtenu : " + _dels.length );
        // ne garde que mine-1 coché pour vérifier la purge de la sélection à la suppression
        TEST_setChecked( document.querySelector( ".row-check[data-char-id='mine-2']" ), false );
        TEST_setChecked( document.querySelector( ".row-check[data-char-id='other-1']" ), false );
        TEST.ASSERT.equal( document.getElementById( "selection-count" ).textContent, "1 / 3 cochés", "1 coché avant suppression, obtenu : " + document.getElementById( "selection-count" ).textContent );
        TEST.ASSERT.notNull( document.getElementById( "tab-mine-1" ), "L'onglet de mine-1 est ouvert" );
        document.querySelector( ".char-delete[data-char-id='mine-1']" ).click();
        return TEST.wait( 200 );
    } ).then( function () {
        TEST.ASSERT.equal( _confirm_calls, 1, "La confirmation est demandée avant suppression" );
        TEST.ASSERT.ok( !_store.characters[ "mine-1" ], "Le doc Firestore characters/mine-1 est supprimé" );
        TEST.ASSERT.equal( document.querySelectorAll( "#characters-body tr" ).length, 2, "La ligne est retirée du tableau, obtenu : " + document.querySelectorAll( "#characters-body tr" ).length );
        TEST.ASSERT.equal( document.getElementById( "selection-count" ).textContent, "0 / 2 cochés", "La sélection est purgée du perso supprimé, obtenu : " + document.getElementById( "selection-count" ).textContent );
        TEST.ASSERT.isNull( document.getElementById( "tab-mine-1" ), "L'onglet du personnage supprimé est fermé" );
        TEST.ASSERT.ok( document.getElementById( "login-status" ).textContent.indexOf( "supprimé" ) !== -1, "Le statut confirme la suppression, obtenu : " + document.getElementById( "login-status" ).textContent );
        // annulation : confirm = false, rien ne bouge
        _confirm_ok = false;
        document.querySelector( ".char-delete[data-char-id='mine-2']" ).click();
        return TEST.wait( 200 );
    } ).then( function () {
        TEST.ASSERT.equal( _confirm_calls, 2, "La confirmation a été redemandée" );
        TEST.ASSERT.ok( !!_store.characters[ "mine-2" ], "Annulation : le doc est conservé" );
        TEST.ASSERT.equal( document.querySelectorAll( "#characters-body tr" ).length, 2, "Annulation : le tableau est inchangé" );
    } );
    return TEST.withCleanup( _promise, function () { _restore(); window.confirm = _old_confirm; } );
} );

TEST.RUNNER.register( "[ADMIN] sélection/onglets : cocher ouvre l'onglet, décocher NE le ferme PAS (pas lié), chip « Tous » charge toute la base, fermeture = × uniquement", function () {
    let _store = {
        "characters": {
            "perso-1": { "name": "Perso 1", "owner": "mj-uid", "save": { "uuid": "perso-1" } },
            "perso-2": { "name": "Perso 2", "owner": "mj-uid", "save": { "uuid": "perso-2" } },
            "perso-3": { "name": "Perso 3", "owner": "mj-uid", "save": { "uuid": "perso-3" } }
        },
        "users": { "mj-uid": { "email": "mj@test.local" } },
        "admin_groups": { "mj-uid": { "owner": "mj-uid", "items": [ { "name": "Team", "character_ids": [ "perso-1", "perso-2" ] } ] } }
    };
    let _restore = TEST_stubAdminRemote( _store );
    let _promise = Promise.resolve().then( function () {
        // ferme les onglets personnage laissés par les tests précédents
        let _old = document.querySelectorAll( "#tabs-bar .tab .tab-close" );
        for ( let i = 0, _size_i = _old.length; i < _size_i; i++ ) {
            ADMIN.Main.closeTabByEl( _old[ i ].closest( ".tab" ) );
        }
        TEST.ASSERT.isNull( document.getElementById( "load-btn" ), "Le bouton « Charger la base » n'existe plus" );
        ADMIN.Main.loadBase();
        ADMIN.Main.loadGroups();
        return TEST.wait( 250 );
    } ).then( function () {
        // loadBase n'ouvre aucun onglet + panneau et tableau vides sans groupe
        TEST.ASSERT.equal( document.querySelectorAll( "#tabs-bar .tab .tab-close" ).length, 0, "loadBase n'ouvre aucun onglet personnage, obtenu : " + document.querySelectorAll( "#tabs-bar .tab .tab-close" ).length );
        TEST.ASSERT.equal( document.querySelectorAll( "#sel-list .sel-item" ).length, 0, "Pas de liste sans groupe choisi, obtenu : " + document.querySelectorAll( "#sel-list .sel-item" ).length );
        TEST.ASSERT.ok( !!document.querySelector( "#sel-list .sel-empty" ), "Placeholder « Choisissez un groupe » affiché" );
        TEST.ASSERT.ok( !!document.querySelector( "#characters-body .table-empty" ), "Le tableau affiche le placeholder aussi" );
        TEST.ASSERT.isNull( document.getElementById( "sel-check-all" ), "Le « tout » du panneau latéral est supprimé (celui du tableau suffit)" );
        TEST.ASSERT.ok( document.getElementById( "check-all" ).disabled, "« tout » du tableau désactivé sans groupe" );
        let _chips = document.querySelectorAll( "#groups-chips .group-chip" );
        TEST.ASSERT.equal( _chips.length, 2, "2 chips : « Tous » + Team, obtenu : " + _chips.length );
        TEST.ASSERT.ok( !!_chips[ 1 ].querySelector( "input[type='checkbox']" ), "Chip groupe = label avec case à cocher (comme « tout »)" );
        TEST.ASSERT.ok( _chips[ 0 ].textContent.indexOf( "Tous · 0/3" ) === 0, "La chip « Tous » est en tête, obtenu : " + _chips[ 0 ].textContent );
        // clic sur la chip Team : affiche ses 2 membres, cochés, onglets ouverts
        _chips[ 1 ].click();
        TEST.ASSERT.equal( document.querySelectorAll( "#sel-list .sel-item" ).length, 2, "Le panneau affiche les 2 membres du groupe, obtenu : " + document.querySelectorAll( "#sel-list .sel-item" ).length );
        TEST.ASSERT.equal( document.querySelectorAll( "#characters-body tr" ).length, 2, "Le tableau affiche aussi les 2 membres, obtenu : " + document.querySelectorAll( "#characters-body tr" ).length );
        TEST.ASSERT.equal( document.getElementById( "selection-count" ).textContent, "2 / 3 cochés", "Les 2 membres du groupe sont cochés, obtenu : " + document.getElementById( "selection-count" ).textContent );
        TEST.ASSERT.notNull( document.getElementById( "tab-perso-1" ), "Cocher via le groupe ouvre l'onglet de perso-1" );
        TEST.ASSERT.notNull( document.getElementById( "tab-perso-2" ), "Cocher via le groupe ouvre l'onglet de perso-2" );
        TEST.ASSERT.isNull( document.getElementById( "tab-perso-3" ), "perso-3 hors groupe : pas d'onglet" );
        let _name = document.querySelector( "#characters-body .name" );
        TEST.ASSERT.ok( _name && !_name.getAttribute( "onclick" ), "Le nom du tableau n'ouvre plus d'onglet" );
        // DÉCOCHER un membre ne ferme PAS son onglet (sélection et onglets pas liés)
        TEST_setChecked( document.querySelector( "#sel-list .sel-check[data-char-id='perso-1']" ), false );
        TEST.ASSERT.equal( document.getElementById( "selection-count" ).textContent, "1 / 3 cochés", "Compteur après décoche, obtenu : " + document.getElementById( "selection-count" ).textContent );
        TEST.ASSERT.notNull( document.getElementById( "tab-perso-1" ), "Décocher perso-1 NE ferme PAS son onglet (pas lié)" );
        // re-clic sur la chip active : masque la liste, sélection et onglets conservés
        TEST_clickGroupChip( document.querySelectorAll( "#groups-chips .group-chip" )[ 1 ] );
        TEST.ASSERT.equal( document.querySelectorAll( "#sel-list .sel-item" ).length, 0, "Re-clic masque la liste, obtenu : " + document.querySelectorAll( "#sel-list .sel-item" ).length );
        TEST.ASSERT.equal( document.getElementById( "selection-count" ).textContent, "1 / 3 cochés", "La sélection est conservée au masquage, obtenu : " + document.getElementById( "selection-count" ).textContent );
        TEST.ASSERT.equal( document.querySelectorAll( "#tabs-bar .tab .tab-close" ).length, 2, "Les 2 onglets restent ouverts au masquage, obtenu : " + document.querySelectorAll( "#tabs-bar .tab .tab-close" ).length );
        // chip « Tous » : affiche et charge TOUTE la base (persos hors groupes compris)
        TEST_clickGroupChip( document.querySelectorAll( "#groups-chips .group-chip" )[ 0 ] );
        TEST.ASSERT.equal( document.querySelectorAll( "#sel-list .sel-item" ).length, 3, "« Tous » affiche les 3 personnages de la base, obtenu : " + document.querySelectorAll( "#sel-list .sel-item" ).length );
        TEST.ASSERT.equal( document.getElementById( "selection-count" ).textContent, "3 / 3 cochés", "« Tous » coche toute la base, obtenu : " + document.getElementById( "selection-count" ).textContent );
        TEST.ASSERT.equal( document.querySelectorAll( "#tabs-bar .tab .tab-close" ).length, 3, "« Tous » ouvre les 3 onglets (tout est chargé), obtenu : " + document.querySelectorAll( "#tabs-bar .tab .tab-close" ).length );
        // « tout » du tableau décoché : sélection vidée, onglets OUVERTS conservés
        TEST_setChecked( document.getElementById( "check-all" ), false );
        TEST.ASSERT.equal( document.getElementById( "selection-count" ).textContent, "0 / 3 cochés", "« tout » décoché vide la sélection, obtenu : " + document.getElementById( "selection-count" ).textContent );
        TEST.ASSERT.equal( document.querySelectorAll( "#tabs-bar .tab .tab-close" ).length, 3, "Les onglets restent ouverts même décochés, obtenu : " + document.querySelectorAll( "#tabs-bar .tab .tab-close" ).length );
        // fermeture d'un onglet UNIQUEMENT par × ; « Tout réafficher » rouvre sans toucher à la sélection
        document.querySelector( "#tab-perso-1 .tab-close" ).click();
        TEST.ASSERT.isNull( document.getElementById( "tab-perso-1" ), "× ferme l'onglet" );
        TEST.ASSERT.ok( !document.getElementById( "reopen-all" ).hidden, "« Tout réafficher » est proposé" );
        ADMIN.Main.reopenAll();
        TEST.ASSERT.notNull( document.getElementById( "tab-perso-1" ), "« Tout réafficher » rouvre l'onglet" );
        TEST.ASSERT.ok( !document.querySelector( "#sel-list .sel-check[data-char-id='perso-1']" ).checked, "« Tout réafficher » ne recoche PAS (sélection et onglets pas liés)" );
    } );
    return TEST.withCleanup( _promise, function () { _restore(); } );
} );


TEST.RUNNER.register( "[ADMIN] identification : révélations partielles cumulées (union, cases déjà révélées cochées+grisées)", function () {
    let _store = {
        "characters": {
            "perso-1": { "name": "Perso 1", "owner": "mj-uid", "save": { "uuid": "perso-1", "stuffs": [ { "kind": "weapon", "value": "Dague (Puissance d'arme +1, Enflammée)", "unidentified": true, "revealed_parts": [ "Puissance d'arme +1" ] } ], "loot": [] } }
        },
        "identify_requests": {
            "req-9": { "character": "perso-1", "character_name": "Perso 1", "stuff_uuid": "weapon__Dague (Puissance d'arme +1, Enflammée)", "item": "Dague", "status": "pending", "createdAt": { "toMillis": function () { return 9; } } }
        }
    };
    let _restore = TEST_stubAdminRemote( _store );
    let _promise = Promise.resolve().then( function () {
        ADMIN.Main.renderIdentifyRequests();
        return TEST.wait( 250 );
    } ).then( function () {
        let _row    = document.querySelector( "#identify-list .identify-row" );
        TEST.ASSERT.notNull( _row, "La demande est listée" );
        if ( !_row ) { return; }
        let _checks = _row.querySelectorAll( ".identify-part-check" );
        TEST.ASSERT.equal( _checks.length, 3, "Case « Objet » + 2 runes proposées, obtenues : " + _checks.length );
        TEST.ASSERT.ok( _checks[ 1 ].checked && _checks[ 1 ].disabled, "La rune déjà révélée est cochée + grisée (pas tout à ré-identifier), obtenu : checked=" + _checks[ 1 ].checked + " disabled=" + _checks[ 1 ].disabled );
        TEST.ASSERT.ok( _row.querySelector( ".identify-part.already-revealed" ) !== null, "La rune déjà révélée porte la classe already-revealed" );
        TEST.ASSERT.ok( !_checks[ 0 ].checked && !_checks[ 2 ].checked, "L'objet et la rune restante restent à cocher" );
        // Révélation partielle : seule la rune déjà révélée est cochée (la 2e
        // reste à identifier) — « Révéler la sélection »
        _row.querySelectorAll( "button" )[ 0 ].click();
        return TEST.wait( 300 );
    } ).then( function () {
        let _st = _store.characters[ "perso-1" ].save.stuffs[ 0 ];
        TEST.ASSERT.equal( JSON.stringify( _st.revealed_parts ), JSON.stringify( [ "Puissance d'arme +1" ] ), "UNION : la rune déjà révélée est conservée (pas écrasée), obtenu : " + JSON.stringify( _st.revealed_parts ) );
        TEST.ASSERT.equal( _st.unidentified, true, "Révélation partielle : l'objet reste « À identifier » (1 rune sur 2), obtenu : " + _st.unidentified );
        TEST.ASSERT.equal( JSON.stringify( _store.characters[ "perso-1" ].identify_reveals ), JSON.stringify( { "weapon__Dague (Puissance d'arme +1, Enflammée)": [ "Puissance d'arme +1" ] } ), "La révélation est aussi écrite dans identify_reveals (champ hors save, que le 💾 du joueur n'écrase pas), obtenu : " + JSON.stringify( _store.characters[ "perso-1" ].identify_reveals ) );
        TEST.ASSERT.ok( !_store.identify_requests[ "req-9" ], "La demande est supprimée après réponse" );
        // Le joueur sauvegarde SANS avoir fait 🔄 : son save local (sans
        // revealed_parts) écrase save.stuffs côté Firestore — identify_reveals
        // doit protéger la révélation à la prochaine demande
        _st.revealed_parts = [];
        _store.identify_requests[ "req-10" ] = { "character": "perso-1", "character_name": "Perso 1", "stuff_uuid": "weapon__Dague (Puissance d'arme +1, Enflammée)", "item": "Dague", "status": "pending", "createdAt": { "toMillis": function () { return 10; } } };
        ADMIN.Main.renderIdentifyRequests();
        return TEST.wait( 300 );
    } ).then( function () {
        let _row    = document.querySelector( "#identify-list .identify-row" );
        TEST.ASSERT.notNull( _row, "La nouvelle demande est listée" );
        if ( !_row ) { return; }
        let _checks = _row.querySelectorAll( ".identify-part-check" );
        TEST.ASSERT.equal( _checks.length, 3, "Case « Objet » + 2 runes proposées, obtenues : " + _checks.length );
        TEST.ASSERT.ok( _checks[ 1 ].checked && _checks[ 1 ].disabled, "Même après un save joueur sans 🔄, la rune révélée reste cochée + grisée (identify_reveals), obtenu : checked=" + _checks[ 1 ].checked + " disabled=" + _checks[ 1 ].disabled );
        TEST.ASSERT.ok( !_checks[ 0 ].checked && !_checks[ 2 ].checked, "L'objet et la rune restante restent à cocher" );
    } );
    return TEST.withCleanup( _promise, function () { _restore(); } );
} );

TEST.RUNNER.register( "[ADMIN] loot : nom du lot + provenance figés dans le nom joueur à la génération puis au drop", function () {
    let _store = {
        "characters": {
            "perso-1": { "name": "Perso 1", "owner": "mj-uid", "save": { "uuid": "perso-1", "stuffs": [], "loot": [] } }
        },
        "users": { "mj-uid": { "email": "mj@test.local" } },
        "admin_groups": { "mj-uid": { "owner": "mj-uid", "items": [ { "name": "Team", "character_ids": [ "perso-1" ] } ] } }
    };
    let _restore = TEST_stubAdminRemote( _store );
    let _promise = Promise.resolve().then( function () {
        ADMIN.Main.loadBase();
        ADMIN.Main.loadLootTemplates();
        ADMIN.Main.loadGroups();
        ADMIN.Main.loadDrafts();
        return TEST.wait( 200 );
    } ).then( function () {
        TEST_clickGroupChip( document.querySelector( "#groups-chips .group-chip" ) );
        TEST_setChecked( document.querySelector( ".row-check[data-char-id='perso-1']" ), true );
        // template « Voleur » : 1 ligne Dague à 100 %
        document.getElementById( "loot-tpl-name" ).value = "Voleur";
        TEST_setInputValue( document.querySelector( "#loot-tpl-lines .loot-form-line .loot-line-item" ), "Dague" );
        ADMIN.Main.saveLootTemplate( true );
        return TEST.wait( 150 );
    } ).then( function () {
        // lot généré avec son commentaire de provenance
        TEST.ASSERT.isNull( document.getElementById( "loot-send-comment" ), "Plus de panneau d'envoi direct (commentaire uniquement sur le lot)" );
        let _comment_row = document.getElementById( "draft-comment" ).closest( ".event-row" );
        TEST.ASSERT.notNull( _comment_row, "Le champ commentaire existe dans « Générer un lot »" );
        document.querySelector( "#draft-tpl" ).value = "0";
        TEST_setInputValue( document.getElementById( "draft-comment" ), "coffre - niv2" );
        ADMIN.Main.generateDraft();
        return TEST.wait( 300 );
    } ).then( function () {
        let _drafts = _store[ "admin_loot_drafts" ][ "mj-uid" ].items;
        TEST.ASSERT.equal( _drafts.length, 1, "Un lot généré et persisté" );
        TEST.ASSERT.equal( _drafts[ 0 ].entries[ 0 ].entry.comment, "coffre - niv2", "Le tirage figé porte le commentaire du lot, obtenu : " + JSON.stringify( _drafts[ 0 ].entries[ 0 ].entry.comment ) );
        TEST.ASSERT.equal( _drafts[ 0 ].entries[ 0 ].entry.name, "Voleur", "Nom de lot vide : le tirage retombe sur le template, obtenu : " + _drafts[ 0 ].entries[ 0 ].entry.name );
        TEST.ASSERT.equal( _drafts[ 0 ].entries[ 0 ].entry.display_name, "Voleur — coffre - niv2", "Le nom joueur combine template de repli + provenance, obtenu : " + _drafts[ 0 ].entries[ 0 ].entry.display_name );
        TEST.ASSERT.equal( document.getElementById( "draft-comment" ).value, "", "Le champ commentaire du lot est vidé après génération" );
        // envoi du lot tel quel (« drop ») : le commentaire suit
        ADMIN.Main.sendDraftEntry( 0, 0 );
        return TEST.wait( 400 );
    } ).then( function () {
        let _loot = _store.characters[ "perso-1" ].save.loot;
        TEST.ASSERT.equal( _loot.length, 1, "Le tirage du lot est poussé tel quel dans le save" );
        TEST.ASSERT.equal( _loot[ 0 ].name, "Voleur", "Le nom brut de l'entrée = repli sur le template" );
        TEST.ASSERT.equal( _loot[ 0 ].display_name, "Voleur — coffre - niv2", "L'entrée envoyée garde le nom joueur complet, obtenu : " + _loot[ 0 ].display_name );
        TEST.ASSERT.equal( _loot[ 0 ].comment, "coffre - niv2", "L'entrée envoyée depuis le lot garde son commentaire de provenance, obtenu : " + JSON.stringify( _loot[ 0 ].comment ) );
    } );
    return TEST.withCleanup( _promise, function () { _restore(); } );
} );

TEST.RUNNER.register( "[ADMIN] notes : formulaire pleine largeur, datalists dynamiques, envoi des notes cochées depuis l'onglet Notes", function () {

    let _store = {
        "characters": {
            "p1": { "name": "Perso Un", "owner": "mj-uid", "save": { "uuid": "p1", "notes": [] } },
            "p2": { "name": "Perso Deux", "owner": "mj-uid", "save": { "uuid": "p2", "notes": [] } }
        },
        "users": { "mj-uid": { "email": "mj@test.local" } },
        "admin_preparations": { "mj-uid": { "owner": "mj-uid", "items": [
            { "name": "Note A", "category": "PNJ", "title": "Rencontre 1", "text": "Le PNJ arrive par la porte nord." },
            { "name": "Note B", "category": "Quête", "title": "La taverne", "text": "Elle est bruyante." }
        ] } }
    };
    let _restore = TEST_stubAdminRemote( _store );
    let _promise = Promise.resolve().then( function () {

        ADMIN.Main.loadBase();
        ADMIN.Main.loadGroups();
        ADMIN.Main.loadPreparations();
        return TEST.wait( 250 );
    } ).then( function () {

        // formulaire : un champ par ligne, chaque ligne en pleine largeur
        let _rows = document.querySelectorAll( "#pane-preparations .prep-form .event-row" );
        TEST.ASSERT.equal( _rows.length, 6, "6 lignes de formulaire (nom/catégorie/répertoire/commune/titre/texte), obtenu : " + _rows.length );
        TEST.ASSERT.equal( getComputedStyle( _rows[ 0 ] ).gridTemplateColumns.split( " " ).length, 1, "Chaque ligne = 1 seule colonne (pleine largeur), obtenu : " + getComputedStyle( _rows[ 0 ] ).gridTemplateColumns );
        TEST.ASSERT.equal( document.getElementById( "prep-text" ).tagName, "TEXTAREA", "Le champ texte est un textarea" );
        TEST.ASSERT.ok( parseInt( document.getElementById( "prep-text" ).getAttribute( "rows" ), 10 ) >= 4, "Le textarea fait plusieurs lignes (rows >= 4), obtenu : " + document.getElementById( "prep-text" ).getAttribute( "rows" ) );

        // datalists remplies depuis les préparations existantes
        let _names = document.querySelectorAll( "#prep-name-datalist option" );
        TEST.ASSERT.equal( _names.length, 2, "Datalist des noms internes remplie depuis l'existant (2), obtenu : " + _names.length );
        let _cats = Array.prototype.map.call( document.querySelectorAll( "#prep-category-datalist option" ), function ( o ) { return o.value; } );
        TEST.ASSERT.deepEqual( _cats, [ "PNJ", "Lieux", "Info", "Quête" ], "Datalist des catégories = base + existantes dédupliquées, obtenu : " + JSON.stringify( _cats ) );

        // bouton d'envoi désactivé tant qu'aucun personnage n'est sélectionné
        let _btn = document.getElementById( "preps-send-btn" );
        TEST.ASSERT.ok( _btn.disabled, "Bouton d'envoi désactivé sans sélection" );

        // chip « Tous » = les 2 persos cochés
        TEST_clickGroupChip( document.querySelectorAll( "#groups-chips .group-chip" )[ 0 ] );
        return TEST.wait( 50 );
    } ).then( function () {

        TEST.ASSERT.equal( document.getElementById( "selection-count" ).textContent, "2 / 2 cochés", "La chip « Tous » coche les 2 persos, obtenu : " + document.getElementById( "selection-count" ).textContent );
        let _btn = document.getElementById( "preps-send-btn" );
        TEST.ASSERT.ok( _btn.disabled, "Toujours désactivé sans note cochée, obtenu : " + _btn.textContent );

        // coche la première note
        TEST_setChecked( document.querySelector( "#preps-list .prep-check" ), true );
        TEST.ASSERT.ok( !_btn.disabled, "Bouton activé : 1 note cochée + 2 persos sélectionnés" );
        TEST.ASSERT.ok( _btn.textContent.indexOf( "1 note" ) !== -1 && _btn.textContent.indexOf( "2 personnages" ) !== -1, "Libellé du bouton avec les compteurs, obtenu : " + _btn.textContent );

        _btn.click();
        return TEST.wait( 300 );
    } ).then( function () {

        let _notes_p1 = _store.characters.p1.save.notes;
        TEST.ASSERT.equal( _notes_p1.length, 1, "La note cochée est arrivée dans save.notes de p1, obtenu : " + _notes_p1.length );
        TEST.ASSERT.equal( _notes_p1[ 0 ].title, "Rencontre 1", "Titre de la note envoyée" );
        TEST.ASSERT.equal( _notes_p1[ 0 ].from_server, true, "from_server posé (note MJ → onglet Notifications du joueur)" );
        TEST.ASSERT.ok( !( "name" in _notes_p1[ 0 ] ), "Le nom interne ne part JAMAIS dans save.notes" );
        TEST.ASSERT.equal( _store.characters.p2.save.notes.length, 1, "La note est aussi arrivée chez p2" );

        TEST.ASSERT.ok( document.getElementById( "preps-send-feedback" ).textContent.indexOf( "1 note envoyée à 2 personnages" ) !== -1, "Feedback d'envoi dans l'onglet Notes, obtenu : " + document.getElementById( "preps-send-feedback" ).textContent );
        TEST.ASSERT.ok( document.getElementById( "preps-send-btn" ).disabled, "Bouton re-désactivé après l'envoi (coches et sélection vidées)" );
        TEST.ASSERT.equal( document.getElementById( "selection-count" ).textContent, "0 / 2 cochés", "Sélection vidée après l'envoi, obtenu : " + document.getElementById( "selection-count" ).textContent );
        TEST.ASSERT.ok( document.querySelectorAll( "#journal-body .journal-entry" ).length >= 1, "Une ligne de journal pour l'envoi" );
    } );
    return TEST.withCleanup( _promise, function () { _restore(); } );
} );

TEST.RUNNER.register( "[ADMIN] notes : dupliquer une note pré-remplit le formulaire en création, rien n'est écrit avant Enregistrer", function () {

    let _store = {
        "characters": {},
        "users": { "mj-uid": { "email": "mj@test.local" } },
        "admin_preparations": { "mj-uid": { "owner": "mj-uid", "items": [
            { "name": "Note A", "category": "PNJ", "title": "Rencontre 1", "text": "Le PNJ arrive par la porte nord." }
        ] } }
    };
    let _restore = TEST_stubAdminRemote( _store );
    let _promise = Promise.resolve().then( function () {

        ADMIN.Main.loadPreparations();
        return TEST.wait( 250 );
    } ).then( function () {

        // le bouton ⧉ est rendu sur chaque ligne, entre Éditer et ×
        let _btn = document.querySelector( "#preps-list .prep-row .prep-duplicate" );
        TEST.ASSERT.notNull( _btn, "Le bouton ⧉ Dupliquer est rendu sur la ligne de note" );
        _btn.click();
        return TEST.wait( 50 );
    } ).then( function () {

        // clic = formulaire pré-rempli en mode CRÉATION avec les valeurs de la source
        TEST.ASSERT.equal( document.getElementById( "prep-name" ).value, "Note A", "Nom interne pré-rempli, obtenu : " + document.getElementById( "prep-name" ).value );
        TEST.ASSERT.equal( document.getElementById( "prep-category" ).value, "PNJ", "Catégorie pré-remplie, obtenu : " + document.getElementById( "prep-category" ).value );
        TEST.ASSERT.equal( document.getElementById( "prep-title" ).value, "Rencontre 1", "Titre pré-rempli, obtenu : " + document.getElementById( "prep-title" ).value );
        TEST.ASSERT.equal( document.getElementById( "prep-text" ).value, "Le PNJ arrive par la porte nord.", "Texte pré-rempli" );
        TEST.ASSERT.equal( document.getElementById( "prep-save-btn" ).textContent, "Enregistrer la note", "Bouton en mode CRÉATION (pas « Enregistrer les modifications »), obtenu : " + document.getElementById( "prep-save-btn" ).textContent );
        TEST.ASSERT.ok( !document.getElementById( "prep-cancel-btn" ).hidden, "Le bouton Annuler est visible pour abandonner la copie" );

        // RIEN n'a été écrit : toujours 1 note en base et 1 ligne dans la liste
        TEST.ASSERT.equal( _store.admin_preparations[ "mj-uid" ].items.length, 1, "Aucune écriture Firestore avant Enregistrer, obtenu : " + _store.admin_preparations[ "mj-uid" ].items.length );
        TEST.ASSERT.equal( document.querySelectorAll( "#preps-list .prep-row" ).length, 1, "Toujours 1 seule ligne dans la liste" );

        // on modifie le titre puis on Enregistre = la copie est créée
        TEST_setInputValue( document.getElementById( "prep-title" ), "Rencontre 1 (copie)" );
        document.getElementById( "prep-save-btn" ).click();
        return TEST.wait( 300 );
    } ).then( function () {

        let _items = _store.admin_preparations[ "mj-uid" ].items;
        TEST.ASSERT.equal( _items.length, 2, "La copie est enregistrée au clic Enregistrer, obtenu : " + _items.length );
        TEST.ASSERT.equal( _items[ 1 ].title, "Rencontre 1 (copie)", "Titre modifié de la copie, obtenu : " + _items[ 1 ].title );
        TEST.ASSERT.equal( _items[ 1 ].category, "PNJ", "Catégorie copiée" );
        TEST.ASSERT.equal( _items[ 1 ].text, "Le PNJ arrive par la porte nord.", "Texte copié" );
        TEST.ASSERT.equal( _items[ 1 ].name, "Note A", "Nom interne copié" );
        TEST.ASSERT.equal( _items[ 0 ].title, "Rencontre 1", "La source est intacte" );
        TEST.ASSERT.equal( document.querySelectorAll( "#preps-list .prep-row" ).length, 2, "2 lignes dans la liste après l'enregistrement, obtenu : " + document.querySelectorAll( "#preps-list .prep-row" ).length );
        TEST.ASSERT.equal( document.getElementById( "prep-title" ).value, "", "Formulaire réinitialisé après Enregistrer" );
    } );
    return TEST.withCleanup( _promise, function () { _restore(); } );
} );

TEST.RUNNER.register( "[ADMIN] notes : réordonner une note par les flèches ↑/↓ (échange persisté, cases cochées et édition suivies)", function () {
    let _store = {
        "characters": {},
        "users": { "mj-uid": { "email": "mj@test.local" } },
        "admin_preparations": { "mj-uid": { "owner": "mj-uid", "items": [
            { "name": "Note A", "category": "PNJ", "title": "Rencontre 1", "text": "Texte A." },
            { "name": "Note B", "category": "Lieux", "title": "Rencontre 2", "text": "Texte B." },
            { "name": "Note C", "category": "Info", "title": "Rencontre 3", "text": "Texte C." }
        ] } }
    };
    let _restore = TEST_stubAdminRemote( _store );
    let _titles = function () {
        let _out = [];
        document.querySelectorAll( "#preps-list .prep-row" ).forEach( function ( row ) {
            _out.push( row.querySelector( ".prep-title" ).textContent );
        } );
        return _out;
    };
    let _promise = Promise.resolve().then( function () {
        ADMIN.Main.loadPreparations();
        return TEST.wait( 250 );
    } ).then( function () {
        // deux flèches par ligne, grisées aux bornes
        let _rows = document.querySelectorAll( "#preps-list .prep-row" );
        TEST.ASSERT.equal( _rows.length, 3, "3 lignes de notes, obtenu : " + _rows.length );
        // structure : case/nom/catégorie/titre/boutons sur la 1re ligne,
        // description sur SA propre ligne en dessous (décision utilisateur)
        let _head = _rows[ 0 ].querySelector( ".prep-head" );
        TEST.ASSERT.notNull( _head, "La ligne de tête (case, nom, catégorie, titre, boutons) existe" );
        TEST.ASSERT.notNull( _head.querySelector( ".prep-title" ), "Le titre vit dans la ligne de tête" );
        TEST.ASSERT.notNull( _head.querySelector( ".prep-check" ), "La case à cocher vit dans la ligne de tête" );
        let _preview = _rows[ 0 ].querySelector( ".prep-preview" );
        TEST.ASSERT.notNull( _preview, "La description est rendue" );
        TEST.ASSERT.ok( _preview.compareDocumentPosition( _head ) & Node.DOCUMENT_POSITION_PRECEDING, "La description est APRES la ligne de tête (ligne supplémentaire)" );
        TEST.ASSERT.equal( _preview.textContent, "Texte A.", "La description porte le texte de la note, obtenu : " + _preview.textContent );
        TEST.ASSERT.equal( _rows[ 0 ].querySelectorAll( ".prep-move" ).length, 2, "Deux flèches sur la première ligne, obtenu : " + _rows[ 0 ].querySelectorAll( ".prep-move" ).length );
        TEST.ASSERT.ok( _rows[ 0 ].querySelectorAll( ".prep-move" )[ 0 ].disabled, "Flèche ↑ grisée sur la première ligne" );
        TEST.ASSERT.ok( !_rows[ 0 ].querySelectorAll( ".prep-move" )[ 1 ].disabled, "Flèche ↓ active sur la première ligne" );
        TEST.ASSERT.ok( _rows[ 2 ].querySelectorAll( ".prep-move" )[ 1 ].disabled, "Flèche ↓ grisée sur la dernière ligne" );
        // la note B est cochée, elle doit suivre son déplacement ;
        // descendre A d'un cran = B, A, C, écrit immédiatement
        _rows[ 1 ].querySelector( ".prep-check" ).click();
        _rows[ 0 ].querySelectorAll( ".prep-move" )[ 1 ].click();
        return TEST.wait( 300 );
    } ).then( function () {
        let _items = _store.admin_preparations[ "mj-uid" ].items;
        TEST.ASSERT.equal( _items[ 0 ].title, "Rencontre 2", "Base réordonnée : B en tête, obtenu : " + _items[ 0 ].title );
        TEST.ASSERT.equal( _items[ 1 ].title, "Rencontre 1", "A descendu d'un cran, obtenu : " + _items[ 1 ].title );
        TEST.ASSERT.deepEqual( _titles(), [ "Rencontre 2", "Rencontre 1", "Rencontre 3" ], "Liste réordonnée à l'écran, obtenu : " + _titles() );
        let _rows = document.querySelectorAll( "#preps-list .prep-row" );
        TEST.ASSERT.ok( _rows[ 0 ].querySelector( ".prep-check" ).checked, "La case cochée a suivi la note B en tête de liste" );
        TEST.ASSERT.ok( !_rows[ 1 ].querySelector( ".prep-check" ).checked, "La note A n'est pas cochée" );
        // remonter A : retour à A, B, C
        _rows[ 1 ].querySelectorAll( ".prep-move" )[ 0 ].click();
        return TEST.wait( 300 );
    } ).then( function () {
        TEST.ASSERT.deepEqual( _titles(), [ "Rencontre 1", "Rencontre 2", "Rencontre 3" ], "Retour à l'ordre initial, obtenu : " + _titles() );
        let _rows = document.querySelectorAll( "#preps-list .prep-row" );
        TEST.ASSERT.ok( _rows[ 1 ].querySelector( ".prep-check" ).checked, "La case cochée est revenue avec B" );
        // éditer C puis le monter : l'édition en cours suit le déplacement
        _rows[ 2 ].querySelector( ".prep-edit" ).click();
        _rows[ 2 ].querySelectorAll( ".prep-move" )[ 0 ].click();
        return TEST.wait( 300 );
    } ).then( function () {
        TEST.ASSERT.deepEqual( _titles(), [ "Rencontre 1", "Rencontre 3", "Rencontre 2" ], "C est monté d'un cran, obtenu : " + _titles() );
        TEST.ASSERT.equal( document.getElementById( "prep-title" ).value, "Rencontre 3", "Le formulaire édite toujours la note C après son déplacement, obtenu : " + document.getElementById( "prep-title" ).value );
        TEST.ASSERT.equal( document.getElementById( "prep-save-btn" ).textContent, "Enregistrer les modifications", "Toujours en mode édition, obtenu : " + document.getElementById( "prep-save-btn" ).textContent );
        TEST_setInputValue( document.getElementById( "prep-title" ), "Rencontre 3 bis" );
        document.getElementById( "prep-save-btn" ).click();
        return TEST.wait( 300 );
    } ).then( function () {
        let _items = _store.admin_preparations[ "mj-uid" ].items;
        TEST.ASSERT.equal( _items[ 1 ].title, "Rencontre 3 bis", "L'enregistrement modifie la note C à sa NOUVELLE position, obtenu : " + _items[ 1 ].title );
        TEST.ASSERT.equal( _items[ 2 ].title, "Rencontre 2", "La note B est intacte en dernière position, obtenu : " + _items[ 2 ].title );
    } );
    return TEST.withCleanup( _promise, function () { _restore(); } );
} );

TEST.RUNNER.register( "[ADMIN] notes : filtre de la liste (nom, catégorie, titre, texte) et flèches par voisins affichés", function () {
    let _store = {
        "characters": {},
        "users": { "mj-uid": { "email": "mj@test.local" } },
        "admin_preparations": { "mj-uid": { "owner": "mj-uid", "items": [
            { "name": "Note A", "category": "PNJ", "title": "Rencontre 1", "text": "alpha porte nord" },
            { "name": "Note B", "category": "Lieux", "title": "Rencontre 2", "text": "beta taverne" },
            { "name": "Note C", "category": "Info", "title": "Code secret", "text": "alpha code" },
            { "name": "Note D", "category": "PNJ", "title": "Rencontre 3", "text": "delta pont" }
        ] } }
    };
    let _restore = TEST_stubAdminRemote( _store );
    let _titles = function () {
        let _out = [];
        document.querySelectorAll( "#preps-list .prep-row" ).forEach( function ( row ) {
            _out.push( row.querySelector( ".prep-title" ).textContent );
        } );
        return _out;
    };
    let _setFilter = function ( value ) {
        let _input = document.getElementById( "prep-filter" );
        TEST_setInputValue( _input, value );
        _input.dispatchEvent( new Event( "input", { "bubbles": true } ) );
    };
    let _promise = Promise.resolve().then( function () {
        ADMIN.Main.loadPreparations();
        return TEST.wait( 250 );
    } ).then( function () {
        TEST.ASSERT.notNull( document.getElementById( "prep-filter" ), "Le champ filtre est rendu au-dessus de la liste" );
        TEST.ASSERT.equal( document.querySelectorAll( "#preps-list .prep-row" ).length, 4, "4 notes listées sans filtre" );
        // filtre par TITRE, insensible à la casse
        _setFilter( "rencontre" );
        TEST.ASSERT.deepEqual( _titles(), [ "Rencontre 1", "Rencontre 2", "Rencontre 3" ], "Filtre « rencontre » (minuscules) = 3 notes, obtenu : " + _titles() );
        TEST.ASSERT.equal( document.getElementById( "preps-count" ).textContent, "4", "Le compteur garde le TOTAL des notes sous filtre, obtenu : " + document.getElementById( "preps-count" ).textContent );
        // filtre par CATÉGORIE (majuscules)
        _setFilter( "LIEUX" );
        TEST.ASSERT.deepEqual( _titles(), [ "Rencontre 2" ], "Filtre « LIEUX » = 1 note, obtenu : " + _titles() );
        // filtre par TEXTE et par NOM interne
        _setFilter( "alpha" );
        TEST.ASSERT.deepEqual( _titles(), [ "Rencontre 1", "Code secret" ], "Filtre « alpha » (texte) = 2 notes, obtenu : " + _titles() );
        _setFilter( "note c" );
        TEST.ASSERT.deepEqual( _titles(), [ "Code secret" ], "Filtre « note c » (nom interne) = 1 note, obtenu : " + _titles() );
        // filtre sans résultat : liste vide + message vide affiché
        _setFilter( "zzz" );
        TEST.ASSERT.equal( document.querySelectorAll( "#preps-list .prep-row" ).length, 0, "Filtre sans résultat = 0 ligne" );
        TEST.ASSERT.ok( !document.getElementById( "preps-empty" ).hidden, "Le message « aucune note » est affiché" );
        // le balai efface le filtre et réaffiche tout
        document.querySelector( ".broom[data-clear='prep-filter']" ).click();
        TEST.ASSERT.equal( document.querySelectorAll( "#preps-list .prep-row" ).length, 4, "Balai = filtre effacé, 4 notes réaffichées" );
        // sous filtre, les flèches échangent les VOISINS AFFICHÉS : « alpha »
        // montre A (index 0) et C (index 2), B et D restent cachés et immobiles
        _setFilter( "alpha" );
        let _rows = document.querySelectorAll( "#preps-list .prep-row" );
        TEST.ASSERT.ok( _rows[ 0 ].querySelectorAll( ".prep-move" )[ 0 ].disabled, "↑ grisée sur le 1er template AFFICHE" );
        _rows[ 0 ].querySelectorAll( ".prep-move" )[ 1 ].click();
        return TEST.wait( 300 );
    } ).then( function () {
        let _items = _store.admin_preparations[ "mj-uid" ].items;
        TEST.ASSERT.equal( _items[ 0 ].title, "Code secret", "Échange des voisins affichés : C remonte en index 0, obtenu : " + _items[ 0 ].title );
        TEST.ASSERT.equal( _items[ 1 ].title, "Rencontre 2", "La note cachée B n'a pas bougé, obtenu : " + _items[ 1 ].title );
        TEST.ASSERT.equal( _items[ 2 ].title, "Rencontre 1", "A descend en index 2, obtenu : " + _items[ 2 ].title );
        TEST.ASSERT.equal( _items[ 3 ].title, "Rencontre 3", "La note cachée D n'a pas bougé, obtenu : " + _items[ 3 ].title );
        TEST.ASSERT.deepEqual( _titles(), [ "Code secret", "Rencontre 1" ], "Liste filtrée réordonnée, obtenu : " + _titles() );
    } );
    return TEST.withCleanup( _promise, function () {
        _restore();
        // le filtre ne doit pas fuiter vers les groupes suivants
        let _input = document.getElementById( "prep-filter" );
        if ( _input ) {
            _input.value = "";
            ADMIN.Main.onPrepFilter( _input );
        }
    } );
} );

TEST.RUNNER.register( "[ADMIN] loot : prix « [15 po] » dans le formulaire (champ Prix, validation, import, badge)", function () {
    let _store = {
        "characters": {},
        "admin_loot_templates": { "mj-uid": { "owner": "mj-uid", "items": [] } }
    };
    let _restore = TEST_stubAdminRemote( _store );
    let _promise = Promise.resolve().then( function () {
        ADMIN.Main.loadLootTemplates();
        ADMIN.Main.cancelLootTemplateEdit();
        return TEST.wait( 200 );
    } ).then( function () {
        // champ Prix rendu sur la ligne principale
        let _rows = document.querySelectorAll( "#loot-tpl-lines .loot-form-line" );
        TEST.ASSERT.ok( _rows.length >= 1, "Au moins une ligne de formulaire, obtenu : " + _rows.length );
        TEST.ASSERT.notNull( _rows[ 0 ].querySelector( ".loot-line-price" ), "Le champ Prix est rendu sur la ligne" );
        // saisie d'un prix : la syntaxe générée porte le suffixe « [15 po] »
        document.getElementById( "loot-tpl-name" ).value = "Coffre prix";
        TEST_setInputValue( _rows[ 0 ].querySelector( ".loot-line-item" ), "Broche en argent" );
        TEST_setInputValue( _rows[ 0 ].querySelector( ".loot-line-price" ), "15 po" );
        let _texts = TEST_lootLineTexts();
        TEST.ASSERT.ok( _texts.indexOf( "Broche en argent [15 po]" ) !== -1, "La syntaxe générée porte le suffixe prix, obtenu : " + _texts );
        // prix invalide : classe d'erreur à la frappe + enregistrement bloqué
        TEST_setInputValue( _rows[ 0 ].querySelector( ".loot-line-price" ), "abc" );
        TEST.ASSERT.ok( _rows[ 0 ].querySelector( ".loot-line-price" ).classList.contains( "loot-line-qty--invalid" ), "Le champ prix invalide porte la classe d'erreur à la frappe" );
        ADMIN.Main.saveLootTemplate();
        return TEST.wait( 200 );
    } ).then( function () {
        let _fb = document.getElementById( "loot-tpl-feedback" ).textContent;
        TEST.ASSERT.ok( _fb.indexOf( "Prix invalide" ) !== -1, "L'enregistrement est bloqué avec un message prix, obtenu : " + _fb );
        TEST.ASSERT.equal( _store[ "admin_loot_templates" ][ "mj-uid" ].items.length, 0, "Aucun template enregistré avec un prix invalide, obtenu : " + _store[ "admin_loot_templates" ][ "mj-uid" ].items.length );
        // correction puis enregistrement : la ligne persistée porte le suffixe
        let _rows = document.querySelectorAll( "#loot-tpl-lines .loot-form-line" );
        TEST_setInputValue( _rows[ 0 ].querySelector( ".loot-line-price" ), "15 po" );
        ADMIN.Main.saveLootTemplate();
        return TEST.wait( 200 );
    } ).then( function () {
        let _items = _store[ "admin_loot_templates" ][ "mj-uid" ].items;
        TEST.ASSERT.equal( _items.length, 1, "Template enregistré après correction, obtenu : " + _items.length );
        TEST.ASSERT.equal( _items[ 0 ].lines[ 0 ].text, "Broche en argent [15 po]", "La ligne persistée porte le suffixe prix, obtenu : " + _items[ 0 ].lines[ 0 ].text );
        ADMIN.Main.cancelLootTemplateEdit();
        return TEST.wait( 200 );
    } ).then( function () {
        // import : le suffixe prix remplit le champ Prix (ligne ET repli OU)
        let _ta = document.getElementById( "loot-import-text" );
        _ta.value = [ "nom: Coffre importé", "Broche en argent [15 po]", "25% Dague [5 pa] / 50% Rapière [8 po]" ].join( "\n" );
        ADMIN.Main.importLootText();
        let _rows = document.querySelectorAll( "#loot-tpl-lines .loot-form-line" );
        TEST.ASSERT.equal( _rows.length, 2, "2 lignes importées, obtenu : " + _rows.length );
        TEST.ASSERT.equal( _rows[ 0 ].querySelector( ".loot-line-price" ).value, "15 po", "Le champ Prix est rempli à l'import, obtenu : " + _rows[ 0 ].querySelector( ".loot-line-price" ).value );
        TEST.ASSERT.equal( _rows[ 1 ].querySelector( ".loot-line-price" ).value, "5 pa", "Prix de la ligne à replis, obtenu : " + _rows[ 1 ].querySelector( ".loot-line-price" ).value );
        let _alt_price = _rows[ 1 ].querySelector( ".loot-alt-row .loot-line-price" );
        TEST.ASSERT.equal( _alt_price ? _alt_price.value : null, "8 po", "Le champ Prix du repli OU est rempli, obtenu : " + ( _alt_price && _alt_price.value ) );
        // round-trip : la syntaxe régénérée est identique
        let _texts = TEST_lootLineTexts();
        TEST.ASSERT.ok( _texts.indexOf( "Broche en argent [15 po]" ) !== -1, "Round-trip ligne principale, obtenu : " + _texts );
        TEST.ASSERT.ok( _texts.indexOf( "25% Dague [5 pa] / 50% Rapière [8 po]" ) !== -1, "Round-trip avec repli prixé, obtenu : " + _texts );
        ADMIN.Main.saveLootTemplate( true );
        return TEST.wait( 200 );
    } ).then( function () {
        // badge de la liste des templates : le prix y est visible (le MJ
        // consulte ses templates pour la revente)
        let _previews = document.querySelectorAll( ".loot-tpl-row .loot-tpl-preview" );
        let _all_badges = "";
        _previews.forEach( function ( p ) { _all_badges += p.textContent + " | "; } );
        TEST.ASSERT.ok( _previews.length >= 2, "Les deux templates sont listés, obtenu : " + _previews.length );
        TEST.ASSERT.ok( _all_badges.indexOf( "[15 po]" ) !== -1, "Le badge de liste affiche le prix, obtenu : " + _all_badges );
        TEST.ASSERT.ok( _all_badges.indexOf( "[8 po]" ) !== -1, "Le badge affiche aussi le prix du repli, obtenu : " + _all_badges );
    } );
    return TEST.withCleanup( _promise, function () { _restore(); } );
} );

TEST.RUNNER.register( "[ADMIN] loot : traits dans le template (chips, config texte, génération avec union)", function () {
    let _store = {
        "characters": {},
        "admin_loot_templates": { "mj-uid": { "owner": "mj-uid", "items": [] } },
        "admin_loot_drafts":    { "mj-uid": { "owner": "mj-uid", "items": [] } }
    };
    let _restore = TEST_stubAdminRemote( _store );
    let _promise = Promise.resolve().then( function () {
        ADMIN.Main.loadLootTemplates();
        ADMIN.Main.loadDrafts();
        ADMIN.Main.cancelLootTemplateEdit();
        return TEST.wait( 200 );
    } ).then( function () {
        // rangée Traits dans la popup de template + popup d'ajout dédiée
        TEST.ASSERT.notNull( document.getElementById( "loot-tpl-traits" ), "La rangée Traits existe dans le formulaire de template" );
        TEST.ASSERT.notNull( document.getElementById( "loot-tpl-trait-popup" ), "La popup d'ajout de trait du template existe" );
        // pose d'un trait via la popup
        document.getElementById( "loot-tpl-name" ).value = "Stock rêve";
        let _rows = document.querySelectorAll( "#loot-tpl-lines .loot-form-line" );
        TEST_setInputValue( _rows[ 0 ].querySelector( ".loot-line-item" ), "Potion de guérison mineure" );
        ADMIN.Main.openTplTraitPopup();
        document.getElementById( "loot-tpl-trait-input" ).value = "onirique_free";
        ADMIN.Main.commitTplTrait();
        let _chips = document.querySelectorAll( "#loot-tpl-traits .loot-trait-chip" );
        TEST.ASSERT.equal( _chips.length, 1, "Le chip du trait est rendu, obtenu : " + _chips.length );
        TEST.ASSERT.equal( _chips.length ? _chips[ 0 ].getAttribute( "data-trait" ) : null, "onirique_free", "Valeur du chip, obtenu : " + ( _chips.length ? _chips[ 0 ].getAttribute( "data-trait" ) : null ) );
        // la config texte porte l'en-tête « traits: »
        ADMIN.Main.refreshLootImportText();
        let _text = document.getElementById( "loot-import-text" ).value;
        TEST.ASSERT.ok( _text.indexOf( "traits: onirique_free" ) !== -1, "La config texte porte « traits: onirique_free », obtenu : " + _text );
        // enregistrement : le template persisté porte ses traits
        ADMIN.Main.saveLootTemplate( true );
        return TEST.wait( 200 );
    } ).then( function () {
        let _items = _store[ "admin_loot_templates" ][ "mj-uid" ].items;
        TEST.ASSERT.equal( _items.length, 1, "Template enregistré, obtenu : " + _items.length );
        TEST.ASSERT.deepEqual( _items[ 0 ].traits, [ "onirique_free" ], "Le template persisté porte ses traits, obtenu : " + JSON.stringify( _items[ 0 ].traits ) );
        // édition : chips et config texte re-remplis
        ADMIN.Main.editLootTemplate( 0 );
        return TEST.wait( 200 );
    } ).then( function () {
        let _chips = document.querySelectorAll( "#loot-tpl-traits .loot-trait-chip" );
        TEST.ASSERT.equal( _chips.length, 1, "Édition : le chip du trait est re-rempli, obtenu : " + _chips.length );
        let _text = document.getElementById( "loot-import-text" ).value;
        TEST.ASSERT.ok( _text.indexOf( "traits: onirique_free" ) !== -1, "Édition : la config texte pré-remplie porte les traits, obtenu : " + _text );
        ADMIN.Main.cancelLootTemplateEdit();
        return TEST.wait( 200 );
    } ).then( function () {
        // import d'un en-tête « traits: » (deux traits)
        let _ta = document.getElementById( "loot-import-text" );
        _ta.value = [ "nom: Stock importé", "traits: onirique_free, onirique", "2 Potion de guérison mineure" ].join( "\n" );
        ADMIN.Main.importLootText();
        let _chips = document.querySelectorAll( "#loot-tpl-traits .loot-trait-chip" );
        TEST.ASSERT.equal( _chips.length, 2, "Import : 2 chips de traits, obtenu : " + _chips.length );
        ADMIN.Main.refreshLootImportText();
        let _text = document.getElementById( "loot-import-text" ).value;
        TEST.ASSERT.ok( _text.indexOf( "traits: onirique_free, onirique" ) !== -1, "Round-trip de l'en-tête traits, obtenu : " + _text );
        ADMIN.Main.saveLootTemplate( true );
        return TEST.wait( 200 );
    } ).then( function () {
        // génération : les traits du template s'appliquent SANS les re-poser,
        // en UNION avec un trait posé au tirage
        let _items = _store[ "admin_loot_templates" ][ "mj-uid" ].items;
        TEST.ASSERT.equal( _items.length, 2, "2 templates enregistrés, obtenu : " + _items.length );
        document.getElementById( "draft-tpl" ).value = "1";
        document.getElementById( "draft-count" ).value = "1";
        document.getElementById( "draft-name" ).value = "Lot auto";
        ADMIN.Main.openDraftTraitPopup();
        document.getElementById( "draft-trait-input" ).value = "extra";
        ADMIN.Main.commitDraftTrait();
        ADMIN.Main.generateDraft();
        return TEST.wait( 200 );
    } ).then( function () {
        let _drafts = ( _store[ "admin_loot_drafts" ] || {} )[ "mj-uid" ].items;
        TEST.ASSERT.equal( _drafts.length, 1, "Lot généré, obtenu : " + ( _drafts && _drafts.length ) );
        let _traits = _drafts[ 0 ].entries[ 0 ].entry.traits;
        TEST.ASSERT.deepEqual( _traits, [ "onirique_free", "onirique", "extra" ], "Union template ∪ tirage sur l'entrée, obtenu : " + JSON.stringify( _traits ) );
        // deuxième génération SANS trait au tirage : le trait du template suffit
        document.getElementById( "draft-tpl" ).value = "1";
        document.getElementById( "draft-count" ).value = "1";
        document.getElementById( "draft-name" ).value = "Lot auto 2";
        ADMIN.Main.generateDraft();
        return TEST.wait( 200 );
    } ).then( function () {
        let _drafts = ( _store[ "admin_loot_drafts" ] || {} )[ "mj-uid" ].items;
        TEST.ASSERT.equal( _drafts.length, 2, "2 lots générés, obtenu : " + ( _drafts && _drafts.length ) );
        TEST.ASSERT.deepEqual( _drafts[ 1 ].entries[ 0 ].entry.traits, [ "onirique_free", "onirique" ], "Sans trait au tirage, les traits du template suffisent, obtenu : " + JSON.stringify( _drafts[ 1 ].entries[ 0 ].entry.traits ) );
    } );
    return TEST.withCleanup( _promise, function () { _restore(); } );
} );

TEST.RUNNER.register( "[ADMIN] loot : tirage dans un template (bouton 🎲 → sélecteur de template, validation, round-trip) + compat parchemin-aleatoire", function () {
    let _store = {
        "characters": {},
        "users": { "mj-uid": { "email": "mj@test.local" } },
        "admin_loot_templates": { "mj-uid": { "owner": "mj-uid", "items": [
            { "name": "Table objets", "lines": [ { "text": "Dague" }, { "text": "Targe" } ], "coins": {} }
        ] } }
    };
    let _restore = TEST_stubAdminRemote( _store );
    let _select_options = function () {
        let _out = [];
        document.querySelectorAll( "#loot-tpl-lines .loot-tpl-random-select option" ).forEach( function ( o ) {
            _out.push( o.textContent );
        } );
        return _out;
    };
    let _promise = Promise.resolve().then( function () {
        ADMIN.Main.loadLootTemplates();
        ADMIN.Main.cancelLootTemplateEdit();
        return TEST.wait( 200 );
    } ).then( function () {
        // nouvelle template : la 1re ligne porte son bouton 🎲
        document.getElementById( "loot-tpl-new-btn" ).click();
        let _row = document.querySelector( "#loot-tpl-lines .loot-form-line" );
        let _dice = _row.querySelector( ".loot-scroll-dice" );
        TEST.ASSERT.notNull( _dice, "Le bouton 🎲 est rendu sur la ligne" );
        _dice.click();
        // la cellule Objet devient le sélecteur de template
        _row = document.querySelector( "#loot-tpl-lines .loot-form-line" );
        TEST.ASSERT.notNull( _row.querySelector( ".loot-scroll-label" ), "Le libellé « 🎲 Tirage » remplace le champ objet" );
        TEST.ASSERT.isNull( _row.querySelector( ".loot-line-item" ), "Le champ objet n'est plus rendu" );
        TEST.ASSERT.notNull( _row.querySelector( ".loot-tpl-random-select" ), "Le sélecteur de template est rendu" );
        TEST.ASSERT.isNull( _row.querySelector( ".loot-line-magic" ), "Pas de case Magique sur une ligne de tirage (le « ! » vient de la ligne tirée)" );
        TEST.ASSERT.isNull( _row.querySelector( ".loot-line-price" ), "Pas de champ Prix sur une ligne de tirage (le prix vient de la ligne tirée)" );
        TEST.ASSERT.deepEqual( _select_options(), [ "template…", "Table objets" ], "Le sélecteur liste les templates existants, obtenu : " + JSON.stringify( _select_options() ) );
        // validation : aucun template choisi = enregistrement bloqué
        TEST_setInputValue( document.getElementById( "loot-tpl-name" ), "Coffre tirage" );
        ADMIN.Main.saveLootTemplate();
        return TEST.wait( 200 );
    } ).then( function () {
        TEST.ASSERT.ok( document.getElementById( "loot-tpl-feedback" ).textContent.indexOf( "choisissez un template" ) !== -1, "Sans template choisi = save bloqué avec message, obtenu : " + document.getElementById( "loot-tpl-feedback" ).textContent );
        TEST.ASSERT.equal( _store[ "admin_loot_templates" ][ "mj-uid" ].items.length, 1, "Rien écrit en base (la table semée seule), obtenu : " + _store[ "admin_loot_templates" ][ "mj-uid" ].items.length );
        // choix du template dans le sélecteur
        let _sel = document.querySelector( "#loot-tpl-lines .loot-tpl-random-select" );
        _sel.value = "Table objets";
        _sel.dispatchEvent( new Event( "change", { "bubbles": true } ) );
        let _row = document.querySelector( "#loot-tpl-lines .loot-form-line" );
        TEST.ASSERT.ok( _row.querySelector( ".loot-scroll-row" ).textContent.indexOf( "2 lignes" ) !== -1, "Le rappel cite le compte de lignes du template, obtenu : " + _row.querySelector( ".loot-scroll-row" ).textContent );
        // la syntaxe générée porte le token
        let _texts = TEST_lootLineTexts();
        TEST.ASSERT.ok( _texts.indexOf( "template-aleatoire : Table objets" ) !== -1, "La syntaxe porte le token, obtenu : " + _texts );
        ADMIN.Main.saveLootTemplate( true );
        return TEST.wait( 300 );
    } ).then( function () {
        let _items = _store[ "admin_loot_templates" ][ "mj-uid" ].items;
        TEST.ASSERT.equal( _items.length, 2, "Template enregistré, obtenu : " + _items.length );
        TEST.ASSERT.equal( _items[ 1 ].lines[ 0 ].text, "template-aleatoire : Table objets", "La ligne persistée porte le token, obtenu : " + _items[ 1 ].lines[ 0 ].text );
        TEST.ASSERT.equal( document.getElementById( "loot-tpl-popup" ).style.display, "none", "La popup se ferme après Enregistrer et quitter" );
        // ré-édition : le sélecteur est restauré avec sa valeur
        document.querySelectorAll( "#loot-tpl-list .loot-tpl-row .loot-tpl-edit" )[ 1 ].click();
        let _row = document.querySelector( "#loot-tpl-lines .loot-form-line" );
        TEST.ASSERT.notNull( _row.querySelector( ".loot-tpl-random-select" ), "Ré-édition : le sélecteur de template est restauré" );
        TEST.ASSERT.equal( document.querySelector( "#loot-tpl-lines .loot-tpl-random-select" ).value, "Table objets", "Ré-édition : le template choisi est restauré, obtenu : " + document.querySelector( "#loot-tpl-lines .loot-tpl-random-select" ).value );
        // le template en édition est exclu de son propre sélecteur
        TEST.ASSERT.deepEqual( _select_options(), [ "template…", "Table objets" ], "Le template en édition (« Coffre tirage ») est exclu de la liste, obtenu : " + JSON.stringify( _select_options() ) );
        ADMIN.Main.cancelLootTemplateEdit();
        return TEST.wait( 200 );
    } ).then( function () {
        // import texte : le token rouvre la ligne en mode tirage
        let _ta = document.getElementById( "loot-import-text" );
        _ta.value = [ "nom: Import tirage", "template-aleatoire : Table objets" ].join( "\n" );
        ADMIN.Main.importLootText();
        let _row = document.querySelector( "#loot-tpl-lines .loot-form-line" );
        TEST.ASSERT.notNull( _row.querySelector( ".loot-tpl-random-select" ), "Import : la ligne token rouvre le sélecteur de template" );
        TEST.ASSERT.equal( document.querySelector( "#loot-tpl-lines .loot-tpl-random-select" ).value, "Table objets", "Import : le template cité est restauré, obtenu : " + document.querySelector( "#loot-tpl-lines .loot-tpl-random-select" ).value );
        ADMIN.Main.cancelLootTemplateEdit();
        return TEST.wait( 200 );
    } ).then( function () {
        // compat : l'ancien token « parchemin-aleatoire » rouvre SON éditeur de liste
        let _ta = document.getElementById( "loot-import-text" );
        _ta.value = [ "nom: Vieux parchemins", "parchemin-aleatoire rang 2 : Sort A ; Sort B" ].join( "\n" );
        ADMIN.Main.importLootText();
        let _row = document.querySelector( "#loot-tpl-lines .loot-form-line" );
        TEST.ASSERT.notNull( _row.querySelector( ".loot-scroll-row" ), "Compat : l'ancien token rouvre l'éditeur de liste de sorts" );
        TEST.ASSERT.isNull( _row.querySelector( ".loot-tpl-random-select" ), "Compat : pas de sélecteur de template sur une ligne parchemin-aleatoire" );
        TEST.ASSERT.equal( document.querySelector( "#loot-tpl-lines .loot-scroll-rank" ).value, "2", "Compat : le rang est restauré, obtenu : " + document.querySelector( "#loot-tpl-lines .loot-scroll-rank" ).value );
        let _texts = TEST_lootLineTexts();
        TEST.ASSERT.ok( _texts.indexOf( "parchemin-aleatoire rang 2 : Sort A ; Sort B" ) !== -1, "Compat : la syntaxe round-trippe, obtenu : " + _texts );
        ADMIN.Main.cancelLootTemplateEdit();
        return TEST.wait( 200 );
    } );
    return TEST.withCleanup( _promise, function () {
        _restore();
        LOOTPICKER.resetState();
        ADMIN.Main.cancelLootTemplateEdit();
    } );
} );

TEST.RUNNER.register( "[ADMIN] répertoires : arbre déduit, filtre dossier + descendants, déplacement 📂 et création", function () {
    let _store = {
        "characters": {},
        "users": { "mj-uid": { "email": "mj@test.local" } },
        "admin_preparations": { "mj-uid": { "owner": "mj-uid", "items": [
            { "name": "Note A", "category": "PNJ", "title": "Rencontre 1", "text": "Texte A.", "folder": "PNJ" },
            { "name": "Note B", "category": "PNJ", "title": "Rencontre 2", "text": "Texte B.", "folder": "PNJ/Alliés" },
            { "name": "Note C", "category": "Lieux", "title": "Rencontre 3", "text": "Texte C." }
        ] } },
        "admin_loot_templates": { "mj-uid": { "owner": "mj-uid", "items": [
            { "name": "Voleur", "lines": [ { "text": "Dague" } ], "coins": {}, "folder": "PNJ" },
            { "name": "Coffre", "lines": [ { "text": "10 po" } ], "coins": {}, "folder": "PNJ/Alliés" }
        ] } }
    };
    let _restore = TEST_stubAdminRemote( _store );
    let _prepTitles = function () {
        let _out = [];
        document.querySelectorAll( "#preps-list .prep-row .prep-title" ).forEach( function ( el ) { _out.push( el.textContent ); } );
        return _out;
    };
    let _treePaths = function ( container_id ) {
        let _out = [];
        document.querySelectorAll( "#" + container_id + " .folder-row" ).forEach( function ( row ) {
            _out.push( row.getAttribute( "data-folder-path" ) );
        } );
        return _out;
    };
    let _treeCount = function ( container_id, path ) {
        let _row = document.querySelector( "#" + container_id + " .folder-row[data-folder-path=\"" + path + "\"] .folder-count" );
        return _row ? _row.textContent : null;
    };
    let _clickTreeFolder = function ( container_id, path ) {
        document.querySelector( "#" + container_id + " .folder-row[data-folder-path=\"" + path + "\"] .folder-name" ).click();
    };
    let _prepRowByTitle = function ( title ) {
        let _found = null;
        document.querySelectorAll( "#preps-list .prep-row" ).forEach( function ( row ) {
            if ( row.querySelector( ".prep-title" ).textContent === title ) {
                _found = row;
            }
        } );
        return _found;
    };
    let _lootRowByName = function ( name ) {
        let _found = null;
        document.querySelectorAll( "#loot-tpl-list .loot-tpl-row" ).forEach( function ( row ) {
            if ( row.querySelector( ".loot-tpl-head b" ).textContent === name ) {
                _found = row;
            }
        } );
        return _found;
    };
    let _promise = Promise.resolve().then( function () {
        ADMIN.Main.loadPreparations();
        ADMIN.Main.loadLootTemplates();
        return TEST.wait( 300 );
    } ).then( function () {
        // arbre DÉDUIT des chemins portés par les items : racine + PNJ + PNJ/Alliés
        TEST.ASSERT.deepEqual( _treePaths( "prep-folders" ), [ "", "/", "PNJ", "PNJ/Alliés" ], "Arbre des notes déduit des folders (+ ligne « Sans répertoire »), obtenu : " + _treePaths( "prep-folders" ) );
        TEST.ASSERT.equal( _treeCount( "prep-folders", "" ), "3", "Racine = total des notes, obtenu : " + _treeCount( "prep-folders", "" ) );
        TEST.ASSERT.equal( _treeCount( "prep-folders", "PNJ" ), "2", "PNJ compte son sous-arbre (1 direct + 1 Alliés), obtenu : " + _treeCount( "prep-folders", "PNJ" ) );
        TEST.ASSERT.equal( _treeCount( "prep-folders", "PNJ/Alliés" ), "1", "Alliés compte ses items directs, obtenu : " + _treeCount( "prep-folders", "PNJ/Alliés" ) );
        // système INDÉPENDANT côté templates de loot
        TEST.ASSERT.deepEqual( _treePaths( "loot-folders" ), [ "", "/", "PNJ", "PNJ/Alliés" ], "Arbre des templates indépendant (+ ligne « Sans répertoire »), obtenu : " + _treePaths( "loot-folders" ) );
        TEST.ASSERT.equal( _treeCount( "loot-folders", "" ), "2", "Racine loot = total des templates, obtenu : " + _treeCount( "loot-folders", "" ) );
        // clic sur « PNJ » = dossier + descendants
        _clickTreeFolder( "prep-folders", "PNJ" );
        return TEST.wait( 100 );
    } ).then( function () {
        TEST.ASSERT.deepEqual( _prepTitles(), [ "Rencontre 1", "Rencontre 2" ], "Clic PNJ = note directe + note du sous-dossier, obtenu : " + _prepTitles() );
        TEST.ASSERT.equal( document.getElementById( "preps-title" ).textContent, "Notes dans « PNJ »", "Titre de liste suivi du répertoire, obtenu : " + document.getElementById( "preps-title" ).textContent );
        TEST.ASSERT.equal( document.getElementById( "preps-count" ).textContent, "3", "Le compteur garde le TOTAL des notes, obtenu : " + document.getElementById( "preps-count" ).textContent );
        // la sélection notes n'affecte PAS la liste des templates
        TEST.ASSERT.equal( document.querySelectorAll( "#loot-tpl-list .loot-tpl-row" ).length, 2, "Liste loot inchangée par la sélection notes" );
        _clickTreeFolder( "prep-folders", "PNJ/Alliés" );
        return TEST.wait( 100 );
    } ).then( function () {
        TEST.ASSERT.deepEqual( _prepTitles(), [ "Rencontre 2" ], "Clic Alliés = seule la note du sous-dossier, obtenu : " + _prepTitles() );
        _clickTreeFolder( "prep-folders", "" );
        return TEST.wait( 100 );
    } ).then( function () {
        TEST.ASSERT.equal( _prepTitles().length, 3, "Retour à la racine = toutes les notes, obtenu : " + _prepTitles().length );
        // déplacement par le 📂 de la ligne : Rencontre 3 (sans dossier) → PNJ/Alliés
        let _row = _prepRowByTitle( "Rencontre 3" );
        TEST.ASSERT.notNull( _row.querySelector( ".prep-folder" ), "Bouton 📂 rendu sur la ligne de note" );
        _row.querySelector( ".prep-folder" ).click();
        return TEST.wait( 100 );
    } ).then( function () {
        let _popup = document.getElementById( "folder-picker-popup" );
        TEST.ASSERT.equal( _popup.style.display, "flex", "Le picker « Déplacer vers… » s'ouvre" );
        TEST.ASSERT.ok( document.getElementById( "folder-picker-title" ).textContent.indexOf( "Rencontre 3" ) !== -1, "Le picker nomme l'objet déplacé, obtenu : " + document.getElementById( "folder-picker-title" ).textContent );
        TEST.ASSERT.ok( document.querySelector( "#folder-picker-tree .folder-row[data-folder-path=\"\"]" ).className.indexOf( "folder-row--current" ) !== -1, "Le dossier courant de l'objet (racine) est surligné dans le picker" );
        // layout demandé par l'utilisateur : champ PLEINE largeur, les DEUX
        // boutons sur la même ligne
        let _input_rect = document.getElementById( "folder-picker-input" ).getBoundingClientRect();
        let _panel_rect = document.querySelector( "#folder-picker-popup .folder-picker-panel" ).getBoundingClientRect();
        TEST.ASSERT.ok( _input_rect.width > _panel_rect.width * 0.8, "Le champ « Nouveau répertoire » prend toute la largeur de la popup, obtenu : " + _input_rect.width + " / " + _panel_rect.width );
        let _create_rect = document.getElementById( "folder-picker-create-btn" ).getBoundingClientRect();
        let _cancel_rect = document.getElementById( "folder-picker-cancel-btn" ).getBoundingClientRect();
        TEST.ASSERT.ok( _create_rect.top < _cancel_rect.bottom && _cancel_rect.top < _create_rect.bottom && _cancel_rect.left > _create_rect.left, "Les deux boutons sont sur la MÊME ligne (côte à côte), obtenu : create(" + _create_rect.left + "," + _create_rect.top + ") cancel(" + _cancel_rect.left + "," + _cancel_rect.top + ")" );
        document.querySelector( "#folder-picker-tree .folder-row[data-folder-path=\"PNJ/Alliés\"]" ).click();
        return TEST.wait( 300 );
    } ).then( function () {
        let _items = _store.admin_preparations[ "mj-uid" ].items;
        TEST.ASSERT.equal( _items[ 2 ].folder, "PNJ/Alliés", "Déplacement persisté dans le doc Firestore, obtenu : " + _items[ 2 ].folder );
        TEST.ASSERT.equal( document.getElementById( "folder-picker-popup" ).style.display, "none", "Le picker se referme après le déplacement" );
        TEST.ASSERT.ok( document.getElementById( "preps-feedback" ).textContent.indexOf( "déplacée vers" ) !== -1, "Feedback de déplacement, obtenu : " + document.getElementById( "preps-feedback" ).textContent );
        TEST.ASSERT.equal( _treeCount( "prep-folders", "PNJ" ), "3", "L'arbre suit le déplacement (PNJ = 3), obtenu : " + _treeCount( "prep-folders", "PNJ" ) );
        TEST.ASSERT.equal( _treeCount( "prep-folders", "PNJ/Alliés" ), "2", "Alliés = 2 après le déplacement, obtenu : " + _treeCount( "prep-folders", "PNJ/Alliés" ) );
        // création d'un nouveau répertoire à la volée : Rencontre 1 → PNJ/Ennemis
        _prepRowByTitle( "Rencontre 1" ).querySelector( ".prep-folder" ).click();
        return TEST.wait( 100 );
    } ).then( function () {
        document.getElementById( "folder-picker-input" ).value = "PNJ/Ennemis";
        document.getElementById( "folder-picker-create-btn" ).click();
        return TEST.wait( 300 );
    } ).then( function () {
        let _items = _store.admin_preparations[ "mj-uid" ].items;
        TEST.ASSERT.equal( _items[ 0 ].folder, "PNJ/Ennemis", "Création + déplacement persistés, obtenu : " + _items[ 0 ].folder );
        TEST.ASSERT.deepEqual( _treePaths( "prep-folders" ), [ "", "/", "PNJ", "PNJ/Alliés", "PNJ/Ennemis" ], "Le nouveau répertoire apparaît dans l'arbre, obtenu : " + _treePaths( "prep-folders" ) );
        // chemin invalide = refus, rien n'est écrit, le picker reste ouvert
        _prepRowByTitle( "Rencontre 2" ).querySelector( ".prep-folder" ).click();
        return TEST.wait( 100 );
    } ).then( function () {
        document.getElementById( "folder-picker-input" ).value = "A//B";
        document.getElementById( "folder-picker-create-btn" ).click();
        return TEST.wait( 100 );
    } ).then( function () {
        TEST.ASSERT.ok( document.getElementById( "folder-picker-feedback" ).textContent.indexOf( "Chemin invalide" ) !== -1, "Chemin invalide refusé avec feedback, obtenu : " + document.getElementById( "folder-picker-feedback" ).textContent );
        TEST.ASSERT.equal( _store.admin_preparations[ "mj-uid" ].items[ 1 ].folder, "PNJ/Alliés", "Aucun écriture sur chemin invalide" );
        TEST.ASSERT.equal( document.getElementById( "folder-picker-popup" ).style.display, "flex", "Le picker reste ouvert sur saisie invalide" );
        document.getElementById( "folder-picker-cancel-btn" ).click();
        return TEST.wait( 100 );
    } ).then( function () {
        TEST.ASSERT.equal( document.getElementById( "folder-picker-popup" ).style.display, "none", "Annuler referme le picker" );
        // une note créée depuis le formulaire atterrit dans le répertoire AFFICHÉ
        _clickTreeFolder( "prep-folders", "PNJ" );
        TEST_setInputValue( document.getElementById( "prep-category" ), "Info" );
        TEST_setInputValue( document.getElementById( "prep-title" ), "Rencontre 4" );
        TEST_setInputValue( document.getElementById( "prep-text" ), "Texte D." );
        document.getElementById( "prep-save-btn" ).click();
        return TEST.wait( 300 );
    } ).then( function () {
        let _items = _store.admin_preparations[ "mj-uid" ].items;
        TEST.ASSERT.equal( _items.length, 4, "4 notes après création, obtenu : " + _items.length );
        TEST.ASSERT.equal( _items[ 3 ].folder, "PNJ", "La note créée atterrit dans le répertoire affiché, obtenu : " + _items[ 3 ].folder );
        TEST.ASSERT.ok( _prepTitles().indexOf( "Rencontre 4" ) !== -1, "La note créée est visible dans le répertoire affiché, obtenu : " + _prepTitles() );
        // côté loot : déplacement 📂 puis édition = dossier conservé
        _clickTreeFolder( "loot-folders", "" );
        _lootRowByName( "Voleur" ).querySelector( ".loot-tpl-folder" ).click();
        return TEST.wait( 100 );
    } ).then( function () {
        document.querySelector( "#folder-picker-tree .folder-row[data-folder-path=\"PNJ/Alliés\"]" ).click();
        return TEST.wait( 300 );
    } ).then( function () {
        TEST.ASSERT.equal( _store.admin_loot_templates[ "mj-uid" ].items[ 0 ].folder, "PNJ/Alliés", "Déplacement du template persisté, obtenu : " + _store.admin_loot_templates[ "mj-uid" ].items[ 0 ].folder );
        TEST.ASSERT.ok( document.getElementById( "loot-list-feedback" ).textContent.indexOf( "déplacé vers" ) !== -1, "Feedback loot de déplacement, obtenu : " + document.getElementById( "loot-list-feedback" ).textContent );
        _lootRowByName( "Voleur" ).querySelector( ".loot-tpl-edit" ).click();
        return TEST.wait( 100 );
    } ).then( function () {
        document.getElementById( "loot-tpl-save-btn" ).click();
        return TEST.wait( 300 );
    } ).then( function () {
        TEST.ASSERT.equal( _store.admin_loot_templates[ "mj-uid" ].items[ 0 ].folder, "PNJ/Alliés", "L'édition conserve le répertoire du template, obtenu : " + _store.admin_loot_templates[ "mj-uid" ].items[ 0 ].folder );
        ADMIN.Main.cancelLootTemplateEdit();
        // relecture : les dossiers survivent au rechargement depuis la base
        ADMIN.Main.loadPreparations();
        ADMIN.Main.loadLootTemplates();
        return TEST.wait( 300 );
    } ).then( function () {
        TEST.ASSERT.deepEqual( _treePaths( "prep-folders" ), [ "", "/", "PNJ", "PNJ/Alliés", "PNJ/Ennemis" ], "Arbre notes intact après relecture, obtenu : " + _treePaths( "prep-folders" ) );
        TEST.ASSERT.equal( _store.admin_loot_templates[ "mj-uid" ].items[ 1 ].folder, "PNJ/Alliés", "Template non touché intact après relecture" );
        // nettoyage : retour à la racine dans les deux arbres pour les suites suivantes
        _clickTreeFolder( "prep-folders", "" );
        _clickTreeFolder( "loot-folders", "" );
        return TEST.wait( 100 );
    } );
    return TEST.withCleanup( _promise, function () {
        _restore();
        ADMIN.Main.closeFolderPicker();
        ADMIN.Main.cancelLootTemplateEdit();
    } );
} );

TEST.RUNNER.register( "[ADMIN] répertoires : déplacement groupé de la sélection cochée (notes et templates)", function () {
    let _store = {
        "characters": {},
        "users": { "mj-uid": { "email": "mj@test.local" } },
        "admin_preparations": { "mj-uid": { "owner": "mj-uid", "items": [
            { "name": "Note A", "category": "PNJ", "title": "Rencontre 1", "text": "Texte A." },
            { "name": "Note B", "category": "PNJ", "title": "Rencontre 2", "text": "Texte B.", "folder": "PNJ" },
            { "name": "Note C", "category": "Lieux", "title": "Rencontre 3", "text": "Texte C.", "folder": "Lieux" },
            { "name": "Note D", "category": "Info", "title": "Rencontre 4", "text": "Texte D.", "folder": "PNJ/Alliés" }
        ] } },
        "admin_loot_templates": { "mj-uid": { "owner": "mj-uid", "items": [
            { "name": "Alpha", "lines": [ { "text": "Dague" } ], "coins": {}, "folder": "PNJ" },
            { "name": "Beta", "lines": [ { "text": "10 po" } ], "coins": {} },
            { "name": "Gamma", "lines": [ { "text": " Épée longue" } ], "coins": {}, "folder": "PNJ" }
        ] } }
    };
    let _restore = TEST_stubAdminRemote( _store );
    let _prepRowByTitle = function ( title ) {
        let _found = null;
        document.querySelectorAll( "#preps-list .prep-row" ).forEach( function ( row ) {
            if ( row.querySelector( ".prep-title" ).textContent === title ) {
                _found = row;
            }
        } );
        return _found;
    };
    let _lootRowByName = function ( name ) {
        let _found = null;
        document.querySelectorAll( "#loot-tpl-list .loot-tpl-row" ).forEach( function ( row ) {
            if ( row.querySelector( ".loot-tpl-head b" ).textContent === name ) {
                _found = row;
            }
        } );
        return _found;
    };
    let _treePaths = function ( container_id ) {
        let _out = [];
        document.querySelectorAll( "#" + container_id + " .folder-row" ).forEach( function ( row ) {
            _out.push( row.getAttribute( "data-folder-path" ) );
        } );
        return _out;
    };
    let _promise = Promise.resolve().then( function () {
        ADMIN.Main.loadPreparations();
        ADMIN.Main.loadLootTemplates();
        return TEST.wait( 300 );
    } ).then( function () {
        // boutons groupés désactivés sans sélection
        TEST.ASSERT.ok( document.getElementById( "preps-move-btn" ).disabled, "Bouton groupé notes désactivé sans case cochée" );
        TEST.ASSERT.ok( document.getElementById( "loot-move-btn" ).disabled, "Bouton groupé templates désactivé sans case cochée" );
        // cocher 2 notes = bouton groupé actif avec le compte
        _prepRowByTitle( "Rencontre 1" ).querySelector( ".prep-check" ).click();
        _prepRowByTitle( "Rencontre 2" ).querySelector( ".prep-check" ).click();
        let _btn = document.getElementById( "preps-move-btn" );
        TEST.ASSERT.ok( !_btn.disabled, "Bouton groupé notes actif avec 2 cochées" );
        TEST.ASSERT.ok( _btn.textContent.indexOf( "(2)" ) !== -1, "Le bouton affiche le compte, obtenu : " + _btn.textContent );
        _btn.click();
        return TEST.wait( 100 );
    } ).then( function () {
        TEST.ASSERT.equal( document.getElementById( "folder-picker-popup" ).style.display, "flex", "Le picker groupé s'ouvre" );
        TEST.ASSERT.ok( document.getElementById( "folder-picker-title" ).textContent.indexOf( "2 notes cochées" ) !== -1, "Titre du picker groupé, obtenu : " + document.getElementById( "folder-picker-title" ).textContent );
        document.querySelector( "#folder-picker-tree .folder-row[data-folder-path=\"PNJ/Alliés\"]" ).click();
        return TEST.wait( 300 );
    } ).then( function () {
        let _items = _store.admin_preparations[ "mj-uid" ].items;
        TEST.ASSERT.equal( _items[ 0 ].folder, "PNJ/Alliés", "Note 1 déplacée en groupe, obtenu : " + _items[ 0 ].folder );
        TEST.ASSERT.equal( _items[ 1 ].folder, "PNJ/Alliés", "Note 2 déplacée en groupe, obtenu : " + _items[ 1 ].folder );
        TEST.ASSERT.equal( _items[ 2 ].folder, "Lieux", "Note non cochée intacte, obtenu : " + _items[ 2 ].folder );
        TEST.ASSERT.ok( document.getElementById( "preps-feedback" ).textContent.indexOf( "2 notes déplacées" ) !== -1, "Feedback groupé, obtenu : " + document.getElementById( "preps-feedback" ).textContent );
        TEST.ASSERT.equal( document.getElementById( "folder-picker-popup" ).style.display, "none", "Picker refermé après le déplacement groupé" );
        // les cases RESTENT cochées après le déplacement groupé
        TEST.ASSERT.ok( _prepRowByTitle( "Rencontre 1" ).querySelector( ".prep-check" ).checked, "Case de la note 1 toujours cochée" );
        TEST.ASSERT.ok( _prepRowByTitle( "Rencontre 2" ).querySelector( ".prep-check" ).checked, "Case de la note 2 toujours cochée" );
        // côté templates : cases à cocher rendues + déplacement groupé avec création de dossier
        TEST.ASSERT.notNull( _lootRowByName( "Alpha" ).querySelector( ".loot-tpl-check" ), "Case à cocher rendue sur la ligne de template" );
        _lootRowByName( "Alpha" ).querySelector( ".loot-tpl-check" ).click();
        _lootRowByName( "Beta" ).querySelector( ".loot-tpl-check" ).click();
        let _lbtn = document.getElementById( "loot-move-btn" );
        TEST.ASSERT.ok( !_lbtn.disabled && _lbtn.textContent.indexOf( "(2)" ) !== -1, "Bouton groupé templates actif (2), obtenu : " + _lbtn.textContent );
        _lbtn.click();
        return TEST.wait( 100 );
    } ).then( function () {
        TEST.ASSERT.ok( document.getElementById( "folder-picker-title" ).textContent.indexOf( "2 templates cochés" ) !== -1, "Titre du picker templates, obtenu : " + document.getElementById( "folder-picker-title" ).textContent );
        document.getElementById( "folder-picker-input" ).value = "Archives/2026";
        document.getElementById( "folder-picker-create-btn" ).click();
        return TEST.wait( 300 );
    } ).then( function () {
        let _items = _store.admin_loot_templates[ "mj-uid" ].items;
        TEST.ASSERT.equal( _items[ 0 ].folder, "Archives/2026", "Template Alpha déplacé en groupe, obtenu : " + _items[ 0 ].folder );
        TEST.ASSERT.equal( _items[ 1 ].folder, "Archives/2026", "Template Beta déplacé en groupe, obtenu : " + _items[ 1 ].folder );
        TEST.ASSERT.equal( _items[ 2 ].folder, "PNJ", "Template Gamma non coché intact, obtenu : " + _items[ 2 ].folder );
        TEST.ASSERT.ok( _treePaths( "loot-folders" ).indexOf( "Archives/2026" ) !== -1, "Le dossier créé apparaît dans l'arbre loot, obtenu : " + _treePaths( "loot-folders" ) );
        TEST.ASSERT.ok( document.getElementById( "loot-list-feedback" ).textContent.indexOf( "2 templates déplacés" ) !== -1, "Feedback groupé loot, obtenu : " + document.getElementById( "loot-list-feedback" ).textContent );
        // intégrité des index cochés : décocher tout, cocher Gamma, retirer Alpha
        _lootRowByName( "Alpha" ).querySelector( ".loot-tpl-check" ).click();
        _lootRowByName( "Beta" ).querySelector( ".loot-tpl-check" ).click();
        _lootRowByName( "Gamma" ).querySelector( ".loot-tpl-check" ).click();
        _lootRowByName( "Alpha" ).querySelector( ".loot-tpl-remove" ).click();
        return TEST.wait( 300 );
    } ).then( function () {
        // après le retrait d'Alpha (index 0), Gamma passe à l'index 1 et sa case doit SUIVRE
        TEST.ASSERT.equal( _store.admin_loot_templates[ "mj-uid" ].items.length, 2, "2 templates après retrait, obtenu : " + _store.admin_loot_templates[ "mj-uid" ].items.length );
        TEST.ASSERT.ok( _lootRowByName( "Gamma" ).querySelector( ".loot-tpl-check" ).checked, "La case cochée a suivi Gamma après le retrait d'Alpha" );
        TEST.ASSERT.ok( document.getElementById( "loot-move-btn" ).textContent.indexOf( "(1)" ) !== -1, "Bouton groupé = 1 après le retrait, obtenu : " + document.getElementById( "loot-move-btn" ).textContent );
        // déplacement groupé de Gamma vers la racine = folder supprimé
        document.getElementById( "loot-move-btn" ).click();
        return TEST.wait( 100 );
    } ).then( function () {
        document.querySelector( "#folder-picker-tree .folder-row[data-folder-path=\"\"]" ).click();
        return TEST.wait( 300 );
    } ).then( function () {
        let _items = _store.admin_loot_templates[ "mj-uid" ].items;
        TEST.ASSERT.ok( _items[ 1 ].folder === undefined, "Gamma retourné à la racine (folder supprimé), obtenu : " + _items[ 1 ].folder );
        TEST.ASSERT.equal( _items[ 0 ].folder, "Archives/2026", "Beta non coché intact, obtenu : " + _items[ 0 ].folder );
        // intégrité à l'échange ↑/↓ : cocher Beta, le descendre, sa case doit suivre
        _lootRowByName( "Gamma" ).querySelector( ".loot-tpl-check" ).click();
        _lootRowByName( "Beta" ).querySelector( ".loot-tpl-check" ).click();
        _lootRowByName( "Beta" ).querySelectorAll( ".loot-tpl-move" )[ 1 ].click();
        return TEST.wait( 300 );
    } ).then( function () {
        let _items = _store.admin_loot_templates[ "mj-uid" ].items;
        TEST.ASSERT.equal( _items[ 0 ].name, "Gamma", "Échange effectué : Gamma en tête, obtenu : " + _items[ 0 ].name );
        TEST.ASSERT.equal( _items[ 1 ].name, "Beta", "Beta descendu, obtenu : " + _items[ 1 ].name );
        TEST.ASSERT.ok( _lootRowByName( "Beta" ).querySelector( ".loot-tpl-check" ).checked, "La case cochée a suivi Beta lors de l'échange" );
        TEST.ASSERT.ok( !_lootRowByName( "Gamma" ).querySelector( ".loot-tpl-check" ).checked, "Gamma décoché (sa case a échangé avec celle de Beta)" );
    } );
    return TEST.withCleanup( _promise, function () {
        _restore();
        ADMIN.Main.closeFolderPicker();
        ADMIN.Main.cancelLootTemplateEdit();
    } );
} );

TEST.RUNNER.register( "[ADMIN] Notes et templates : bouton « Tout décocher » vide la sélection", function () {
    let _store = {
        "characters": {},
        "users": { "mj-uid": { "email": "mj@test.local" } },
        "admin_preparations": { "mj-uid": { "owner": "mj-uid", "items": [
            { "name": "Note A", "category": "PNJ", "title": "Rencontre 1", "text": "Texte A." },
            { "name": "Note B", "category": "PNJ", "title": "Rencontre 2", "text": "Texte B." }
        ] } },
        "admin_loot_templates": { "mj-uid": { "owner": "mj-uid", "items": [
            { "name": "Alpha", "lines": [ { "text": "Dague" } ], "coins": {} },
            { "name": "Beta", "lines": [ { "text": "10 po" } ], "coins": {} }
        ] } }
    };
    let _restore = TEST_stubAdminRemote( _store );
    let _checkedCount = function ( selector ) {
        let _nb = 0;
        document.querySelectorAll( selector ).forEach( function ( el ) { if ( el.checked ) { _nb++; } } );
        return _nb;
    };
    let _promise = Promise.resolve().then( function () {
        ADMIN.Main.loadPreparations();
        ADMIN.Main.loadLootTemplates();
        return TEST.wait( 300 );
    } ).then( function () {
        // boutons désactivés sans sélection
        TEST.ASSERT.ok( document.getElementById( "preps-uncheck-btn" ).disabled, "« Tout décocher » notes désactivé sans case cochée" );
        TEST.ASSERT.ok( document.getElementById( "loot-uncheck-btn" ).disabled, "« Tout décocher » templates désactivé sans case cochée" );
        // cocher partout = boutons actifs avec le compte
        document.querySelectorAll( "#preps-list .prep-check" ).forEach( function ( el ) { el.click(); } );
        document.querySelectorAll( "#loot-tpl-list .loot-tpl-check" ).forEach( function ( el ) { el.click(); } );
        TEST.ASSERT.equal( _checkedCount( "#preps-list .prep-check" ), 2, "2 notes cochées, obtenu : " + _checkedCount( "#preps-list .prep-check" ) );
        TEST.ASSERT.equal( _checkedCount( "#loot-tpl-list .loot-tpl-check" ), 2, "2 templates cochés, obtenu : " + _checkedCount( "#loot-tpl-list .loot-tpl-check" ) );
        TEST.ASSERT.ok( !document.getElementById( "preps-uncheck-btn" ).disabled && document.getElementById( "preps-uncheck-btn" ).textContent.indexOf( "(2)" ) !== -1, "Bouton notes actif (2), obtenu : " + document.getElementById( "preps-uncheck-btn" ).textContent );
        TEST.ASSERT.ok( !document.getElementById( "loot-uncheck-btn" ).disabled && document.getElementById( "loot-uncheck-btn" ).textContent.indexOf( "(2)" ) !== -1, "Bouton templates actif (2), obtenu : " + document.getElementById( "loot-uncheck-btn" ).textContent );
        // clic = tout se décoche, les boutons retombent à 0 / désactivés
        document.getElementById( "preps-uncheck-btn" ).click();
        document.getElementById( "loot-uncheck-btn" ).click();
        return TEST.wait( 100 );
    } ).then( function () {
        TEST.ASSERT.equal( _checkedCount( "#preps-list .prep-check" ), 0, "Toutes les notes décochées, obtenu : " + _checkedCount( "#preps-list .prep-check" ) );
        TEST.ASSERT.equal( _checkedCount( "#loot-tpl-list .loot-tpl-check" ), 0, "Tous les templates décochés, obtenu : " + _checkedCount( "#loot-tpl-list .loot-tpl-check" ) );
        TEST.ASSERT.ok( document.getElementById( "preps-uncheck-btn" ).disabled, "Bouton notes re-désactivé" );
        TEST.ASSERT.ok( document.getElementById( "loot-uncheck-btn" ).disabled, "Bouton templates re-désactivé" );
        TEST.ASSERT.ok( document.getElementById( "preps-move-btn" ).disabled, "Bouton « Déplacer les cochées » re-désactivé" );
        TEST.ASSERT.ok( document.getElementById( "loot-move-btn" ).disabled, "Bouton « Déplacer les cochés » re-désactivé" );
        // la sélection est un état de VUE : rien n'est écrit en base
        TEST.ASSERT.equal( _store.admin_preparations[ "mj-uid" ].items.length, 2, "Aucune écriture Firestore (sélection = vue), obtenu : " + _store.admin_preparations[ "mj-uid" ].items.length );
    } );
    return TEST.withCleanup( _promise, function () { _restore(); } );
} );

TEST.RUNNER.register( "[ADMIN] répertoires : vue « sans répertoire » (items sans dossier uniquement)", function () {
    let _store = {
        "characters": {},
        "users": { "mj-uid": { "email": "mj@test.local" } },
        "admin_preparations": { "mj-uid": { "owner": "mj-uid", "items": [
            { "name": "Note A", "category": "PNJ", "title": "Rencontre 1", "text": "Texte A." },
            { "name": "Note B", "category": "PNJ", "title": "Rencontre 2", "text": "Texte B.", "folder": "PNJ" },
            { "name": "Note C", "category": "Lieux", "title": "Rencontre 3", "text": "Texte C." }
        ] } },
        "admin_loot_templates": { "mj-uid": { "owner": "mj-uid", "items": [
            { "name": "Alpha", "lines": [ { "text": "Dague" } ], "coins": {} },
            { "name": "Beta", "lines": [ { "text": "10 po" } ], "coins": {}, "folder": "PNJ" }
        ] } }
    };
    let _restore = TEST_stubAdminRemote( _store );
    let _prepTitles = function () {
        let _out = [];
        document.querySelectorAll( "#preps-list .prep-row .prep-title" ).forEach( function ( el ) { _out.push( el.textContent ); } );
        return _out;
    };
    let _treePaths = function ( container_id ) {
        let _out = [];
        document.querySelectorAll( "#" + container_id + " .folder-row" ).forEach( function ( row ) {
            _out.push( row.getAttribute( "data-folder-path" ) );
        } );
        return _out;
    };
    let _treeCount = function ( container_id, path ) {
        let _row = document.querySelector( "#" + container_id + " .folder-row[data-folder-path=\"" + path + "\"] .folder-count" );
        return _row ? _row.textContent : null;
    };
    let _clickTreeFolder = function ( container_id, path ) {
        document.querySelector( "#" + container_id + " .folder-row[data-folder-path=\"" + path + "\"] .folder-name" ).click();
    };
    let _promise = Promise.resolve().then( function () {
        ADMIN.Main.loadPreparations();
        ADMIN.Main.loadLootTemplates();
        return TEST.wait( 300 );
    } ).then( function () {
        // la ligne « 📄 Sans répertoire » est rendue entre « Toutes » et les dossiers
        TEST.ASSERT.deepEqual( _treePaths( "prep-folders" ), [ "", "/", "PNJ" ], "Arbre notes avec la ligne « Sans répertoire », obtenu : " + _treePaths( "prep-folders" ) );
        TEST.ASSERT.equal( _treeCount( "prep-folders", "/" ), "2", "Sans répertoire = 2 notes sans dossier, obtenu : " + _treeCount( "prep-folders", "/" ) );
        TEST.ASSERT.equal( _treeCount( "prep-folders", "" ), "3", "Toutes = total, obtenu : " + _treeCount( "prep-folders", "" ) );
        // clic = UNIQUEMENT les items sans dossier
        _clickTreeFolder( "prep-folders", "/" );
        return TEST.wait( 100 );
    } ).then( function () {
        TEST.ASSERT.deepEqual( _prepTitles(), [ "Rencontre 1", "Rencontre 3" ], "Vue « sans répertoire » = seules les notes sans dossier, obtenu : " + _prepTitles() );
        TEST.ASSERT.equal( document.getElementById( "preps-title" ).textContent, "Notes sans répertoire", "Titre de la vue, obtenu : " + document.getElementById( "preps-title" ).textContent );
        TEST.ASSERT.equal( document.getElementById( "preps-count" ).textContent, "3", "Le compteur garde le TOTAL, obtenu : " + document.getElementById( "preps-count" ).textContent );
        // les autres vues marchent toujours
        _clickTreeFolder( "prep-folders", "PNJ" );
        return TEST.wait( 100 );
    } ).then( function () {
        TEST.ASSERT.deepEqual( _prepTitles(), [ "Rencontre 2" ], "Vue dossier inchangée, obtenu : " + _prepTitles() );
        _clickTreeFolder( "prep-folders", "" );
        return TEST.wait( 100 );
    } ).then( function () {
        TEST.ASSERT.equal( _prepTitles().length, 3, "Vue « Toutes » inchangée, obtenu : " + _prepTitles().length );
        // côté templates : même vue
        _clickTreeFolder( "loot-folders", "/" );
        return TEST.wait( 100 );
    } ).then( function () {
        TEST.ASSERT.equal( document.querySelectorAll( "#loot-tpl-list .loot-tpl-row" ).length, 1, "Vue « sans répertoire » loot = 1 template, obtenu : " + document.querySelectorAll( "#loot-tpl-list .loot-tpl-row" ).length );
        TEST.ASSERT.equal( document.getElementById( "loot-tpl-title" ).textContent, "Templates sans répertoire", "Titre loot de la vue, obtenu : " + document.getElementById( "loot-tpl-title" ).textContent );
        // une note créée EN vue « sans répertoire » reste sans dossier
        _clickTreeFolder( "prep-folders", "/" );
        TEST_setInputValue( document.getElementById( "prep-category" ), "Info" );
        TEST_setInputValue( document.getElementById( "prep-title" ), "Rencontre 4" );
        TEST_setInputValue( document.getElementById( "prep-text" ), "Texte D." );
        document.getElementById( "prep-save-btn" ).click();
        return TEST.wait( 300 );
    } ).then( function () {
        let _items = _store.admin_preparations[ "mj-uid" ].items;
        TEST.ASSERT.equal( _items.length, 4, "4 notes après création, obtenu : " + _items.length );
        TEST.ASSERT.ok( _items[ 3 ].folder === undefined, "La note créée en vue « sans répertoire » n'a PAS de dossier, obtenu : " + _items[ 3 ].folder );
        TEST.ASSERT.deepEqual( _prepTitles(), [ "Rencontre 1", "Rencontre 3", "Rencontre 4" ], "La note créée est visible dans la vue « sans répertoire », obtenu : " + _prepTitles() );
        TEST.ASSERT.equal( _treeCount( "prep-folders", "/" ), "3", "Le compte « Sans répertoire » suit, obtenu : " + _treeCount( "prep-folders", "/" ) );
        // nettoyage : retour à la racine dans les deux arbres
        _clickTreeFolder( "prep-folders", "" );
        _clickTreeFolder( "loot-folders", "" );
        return TEST.wait( 100 );
    } );
    return TEST.withCleanup( _promise, function () { _restore(); } );
} );

TEST.RUNNER.register( "[ADMIN] formulaires : choisir le répertoire à la création/édition (notes et templates)", function () {
    let _store = {
        "characters": {},
        "users": { "mj-uid": { "email": "mj@test.local" } },
        "admin_preparations": { "mj-uid": { "owner": "mj-uid", "items": [
            { "name": "Note A", "category": "PNJ", "title": "Rencontre 1", "text": "Texte A.", "folder": "PNJ" },
            { "name": "Note B", "category": "PNJ", "title": "Rencontre 2", "text": "Texte B.", "folder": "PNJ/Alliés" }
        ] } },
        "admin_loot_templates": { "mj-uid": { "owner": "mj-uid", "items": [
            { "name": "Alpha", "lines": [ { "text": "Dague" } ], "coins": {}, "folder": "PNJ" }
        ] } }
    };
    let _restore = TEST_stubAdminRemote( _store );
    let _datalistValues = function ( id ) {
        return Array.prototype.map.call( document.querySelectorAll( "#" + id + " option" ), function ( o ) { return o.value; } );
    };
    let _treePaths = function ( container_id ) {
        let _out = [];
        document.querySelectorAll( "#" + container_id + " .folder-row" ).forEach( function ( row ) {
            _out.push( row.getAttribute( "data-folder-path" ) );
        } );
        return _out;
    };
    let _clickTreeFolder = function ( container_id, path ) {
        document.querySelector( "#" + container_id + " .folder-row[data-folder-path=\"" + path + "\"] .folder-name" ).click();
    };
    let _prepRowByTitle = function ( title ) {
        let _found = null;
        document.querySelectorAll( "#preps-list .prep-row" ).forEach( function ( row ) {
            if ( row.querySelector( ".prep-title" ).textContent === title ) {
                _found = row;
            }
        } );
        return _found;
    };
    let _promise = Promise.resolve().then( function () {
        ADMIN.Main.loadPreparations();
        ADMIN.Main.loadLootTemplates();
        return TEST.wait( 300 );
    } ).then( function () {
        // datalist du formulaire remplie avec les dossiers existants
        TEST.ASSERT.deepEqual( _datalistValues( "prep-folder-datalist" ), [ "PNJ", "PNJ/Alliés" ], "Datalist répertoires notes, obtenu : " + JSON.stringify( _datalistValues( "prep-folder-datalist" ) ) );
        TEST.ASSERT.deepEqual( _datalistValues( "loot-tpl-folder-datalist" ), [ "PNJ" ], "Datalist répertoires templates, obtenu : " + JSON.stringify( _datalistValues( "loot-tpl-folder-datalist" ) ) );
        // le champ SUIT le dossier affiché tant qu'on n'y a pas tapé
        _clickTreeFolder( "prep-folders", "PNJ" );
        TEST.ASSERT.equal( document.getElementById( "prep-folder" ).value, "PNJ", "Le champ suit le dossier affiché, obtenu : " + document.getElementById( "prep-folder" ).value );
        // …mais une frappe explicite ne sera PLUS écrasée par la navigation
        TEST_setInputValue( document.getElementById( "prep-folder" ), "Archives/2026" );
        _clickTreeFolder( "prep-folders", "PNJ/Alliés" );
        TEST.ASSERT.equal( document.getElementById( "prep-folder" ).value, "Archives/2026", "La frappe explicite n'est pas écrasée par la navigation, obtenu : " + document.getElementById( "prep-folder" ).value );
        // création dans le dossier CHOISI dans le formulaire (nouveau dossier)
        TEST_setInputValue( document.getElementById( "prep-category" ), "Info" );
        TEST_setInputValue( document.getElementById( "prep-title" ), "Rencontre 3" );
        TEST_setInputValue( document.getElementById( "prep-text" ), "Texte C." );
        document.getElementById( "prep-save-btn" ).click();
        return TEST.wait( 300 );
    } ).then( function () {
        let _items = _store.admin_preparations[ "mj-uid" ].items;
        TEST.ASSERT.equal( _items.length, 3, "3 notes après création, obtenu : " + _items.length );
        TEST.ASSERT.equal( _items[ 2 ].folder, "Archives/2026", "Note créée dans le dossier choisi au formulaire, obtenu : " + _items[ 2 ].folder );
        TEST.ASSERT.ok( document.getElementById( "preps-feedback" ).textContent.indexOf( "dans « Archives/2026 »" ) !== -1, "Feedback avec le dossier, obtenu : " + document.getElementById( "preps-feedback" ).textContent );
        TEST.ASSERT.ok( _treePaths( "prep-folders" ).indexOf( "Archives/2026" ) !== -1, "Le nouveau dossier apparaît dans l'arbre, obtenu : " + _treePaths( "prep-folders" ) );
        TEST.ASSERT.ok( _datalistValues( "prep-folder-datalist" ).indexOf( "Archives/2026" ) !== -1, "La datalist suit, obtenu : " + JSON.stringify( _datalistValues( "prep-folder-datalist" ) ) );
        // chemin invalide = save bloqué, rien écrit
        TEST_setInputValue( document.getElementById( "prep-folder" ), "A//B" );
        TEST_setInputValue( document.getElementById( "prep-category" ), "Info" );
        TEST_setInputValue( document.getElementById( "prep-title" ), "Rencontre 4" );
        TEST_setInputValue( document.getElementById( "prep-text" ), "Texte D." );
        document.getElementById( "prep-save-btn" ).click();
        return TEST.wait( 200 );
    } ).then( function () {
        TEST.ASSERT.equal( _store.admin_preparations[ "mj-uid" ].items.length, 3, "Save bloqué sur chemin invalide, obtenu : " + _store.admin_preparations[ "mj-uid" ].items.length );
        TEST.ASSERT.ok( document.getElementById( "preps-feedback" ).textContent.indexOf( "Chemin invalide" ) !== -1, "Feedback chemin invalide, obtenu : " + document.getElementById( "preps-feedback" ).textContent );
        // édition : le champ est pré-rempli avec le dossier de la note et le change
        _clickTreeFolder( "prep-folders", "PNJ" );
        _prepRowByTitle( "Rencontre 1" ).querySelector( ".prep-edit" ).click();
        TEST.ASSERT.equal( document.getElementById( "prep-folder" ).value, "PNJ", "Édition : champ pré-rempli avec le dossier de la note, obtenu : " + document.getElementById( "prep-folder" ).value );
        TEST_setInputValue( document.getElementById( "prep-folder" ), "PNJ/Alliés" );
        document.getElementById( "prep-save-btn" ).click();
        return TEST.wait( 300 );
    } ).then( function () {
        TEST.ASSERT.equal( _store.admin_preparations[ "mj-uid" ].items[ 0 ].folder, "PNJ/Alliés", "Édition : dossier changé via le formulaire, obtenu : " + _store.admin_preparations[ "mj-uid" ].items[ 0 ].folder );
        TEST.ASSERT.ok( document.getElementById( "preps-feedback" ).textContent.indexOf( "Note modifiée dans « PNJ/Alliés »" ) !== -1, "Feedback édition avec dossier, obtenu : " + document.getElementById( "preps-feedback" ).textContent );
        // côté templates : popup pré-remplie avec le dossier affiché, choix libre
        _clickTreeFolder( "loot-folders", "" );
        ADMIN.Main.openLootTemplatePopup();
        TEST.ASSERT.equal( document.getElementById( "loot-tpl-folder" ).value, "", "Popup nouvelle template : champ vide à la racine, obtenu : " + document.getElementById( "loot-tpl-folder" ).value );
        document.getElementById( "loot-import-text" ).value = [ "nom: Coffre test", "Dague" ].join( "\n" );
        ADMIN.Main.importLootText();
        TEST_setInputValue( document.getElementById( "loot-tpl-folder" ), "Coffres" );
        document.getElementById( "loot-tpl-save-btn" ).click();
        return TEST.wait( 300 );
    } ).then( function () {
        let _items = _store.admin_loot_templates[ "mj-uid" ].items;
        TEST.ASSERT.equal( _items.length, 2, "2 templates après création, obtenu : " + _items.length );
        TEST.ASSERT.equal( _items[ 1 ].folder, "Coffres", "Template créé dans le dossier choisi au formulaire, obtenu : " + _items[ 1 ].folder );
        TEST.ASSERT.ok( document.getElementById( "loot-tpl-feedback" ).textContent.indexOf( "Répertoire : « Coffres »" ) !== -1, "Feedback template avec dossier, obtenu : " + document.getElementById( "loot-tpl-feedback" ).textContent );
        TEST.ASSERT.ok( _datalistValues( "loot-tpl-folder-datalist" ).indexOf( "Coffres" ) !== -1, "Datalist templates suit, obtenu : " + JSON.stringify( _datalistValues( "loot-tpl-folder-datalist" ) ) );
        // le template sauvegardé est en édition : vider le champ = retour sans dossier, sans doublon
        TEST_setInputValue( document.getElementById( "loot-tpl-folder" ), "" );
        document.getElementById( "loot-tpl-save-btn" ).click();
        return TEST.wait( 300 );
    } ).then( function () {
        let _items = _store.admin_loot_templates[ "mj-uid" ].items;
        TEST.ASSERT.equal( _items.length, 2, "Pas de doublon au second save, obtenu : " + _items.length );
        TEST.ASSERT.ok( _items[ 1 ].folder === undefined, "Champ vidé = template sans dossier, obtenu : " + _items[ 1 ].folder );
        ADMIN.Main.cancelLootTemplateEdit();
        // nettoyage : retour à la racine dans les deux arbres
        _clickTreeFolder( "prep-folders", "" );
        _clickTreeFolder( "loot-folders", "" );
        return TEST.wait( 100 );
    } );
    return TEST.withCleanup( _promise, function () {
        _restore();
        ADMIN.Main.closeFolderPicker();
        ADMIN.Main.cancelLootTemplateEdit();
    } );
} );

TEST.RUNNER.register( "[ADMIN] notes : note commune/personnelle (case du formulaire, chips, routage chip active vs cochés, destination Notifications vs Notes perso)", function () {
    let _store = {
        "characters": {
            "p1": { "name": "Perso Un", "owner": "mj-uid", "save": { "uuid": "p1", "notes": [] } },
            "p2": { "name": "Perso Deux", "owner": "mj-uid", "save": { "uuid": "p2", "notes": [] } },
            "p3": { "name": "Perso Trois", "owner": "mj-uid", "save": { "uuid": "p3", "notes": [] } }
        },
        "users": { "mj-uid": { "email": "mj@test.local" } },
        "admin_groups": { "mj-uid": { "owner": "mj-uid", "items": [
            { "name": "Vendredi", "character_ids": [ "p1", "p2" ] }
        ] } },
        "admin_preparations": { "mj-uid": { "owner": "mj-uid", "items": [
            { "name": "Note A", "category": "PNJ", "title": "Rencontre 1", "text": "Texte A." },
            { "name": "Note B", "category": "PNJ", "title": "Rencontre 2", "text": "Texte B.", "common": false }
        ] } }
    };
    let _restore = TEST_stubAdminRemote( _store );
    let _prepRowByTitle = function ( title ) {
        let _found = null;
        document.querySelectorAll( "#preps-list .prep-row" ).forEach( function ( row ) {
            if ( row.querySelector( ".prep-title" ).textContent === title ) {
                _found = row;
            }
        } );
        return _found;
    };
    let _noteTitles = function ( char_id ) {
        return ( _store.characters[ char_id ].save.notes || [] ).map( function ( n ) { return n.title; } );
    };
    let _promise = Promise.resolve().then( function () {
        ADMIN.Main.loadBase();
        ADMIN.Main.loadGroups();
        ADMIN.Main.loadPreparations();
        return TEST.wait( 300 );
    } ).then( function () {
        // le select de groupe est REMPLACÉ par la case à cocher
        TEST.ASSERT.isNull( document.getElementById( "prep-group" ), "Le select de groupe a disparu" );
        TEST.ASSERT.notNull( document.getElementById( "prep-common" ), "La case « Note commune » existe" );
        TEST.ASSERT.ok( document.getElementById( "prep-common" ).checked, "Case cochée par défaut (commune = comportement historique)" );
        // chips : note legacy (sans champ) = commune, note common:false = perso
        TEST.ASSERT.equal( _prepRowByTitle( "Rencontre 1" ).querySelector( ".prep-common-chip" ).textContent, "👥 commune", "Chip commune sur la note legacy" );
        TEST.ASSERT.equal( _prepRowByTitle( "Rencontre 2" ).querySelector( ".prep-personal-chip" ).textContent, "👤 perso", "Chip perso sur la note personnelle" );
        // --- note PERSONNELLE : joueurs cochés uniquement + from_server false
        TEST_clickGroupChip( document.querySelectorAll( "#groups-chips .group-chip" )[ 0 ] );
        return TEST.wait( 100 );
    } ).then( function () {
        // chip « Tous » = 3 cochés ; on ne garde que p3
        TEST_setChecked( document.querySelector( "#characters-body .row-check[data-char-id=\"p1\"]" ), false );
        TEST_setChecked( document.querySelector( "#characters-body .row-check[data-char-id=\"p2\"]" ), false );
        TEST_setChecked( _prepRowByTitle( "Rencontre 2" ).querySelector( ".prep-check" ), true );
        document.getElementById( "preps-send-btn" ).click();
        return TEST.wait( 400 );
    } ).then( function () {
        TEST.ASSERT.deepEqual( _noteTitles( "p3" ), [ "Rencontre 2" ], "Note perso arrivée chez le coché seul, obtenu : " + JSON.stringify( _noteTitles( "p3" ) ) );
        TEST.ASSERT.deepEqual( _noteTitles( "p1" ), [], "Note perso PAS chez p1 (non coché), obtenu : " + JSON.stringify( _noteTitles( "p1" ) ) );
        TEST.ASSERT.equal( _store.characters.p3.save.notes[ 0 ].from_server, false, "Note perso : from_server false = onglet Notes perso du joueur" );
        TEST.ASSERT.ok( document.getElementById( "preps-send-feedback" ).textContent.indexOf( "1 note envoyée à 1 personnage" ) !== -1, "Feedback envoi perso, obtenu : " + document.getElementById( "preps-send-feedback" ).textContent );
        // --- note COMMUNE sans chip active = ERREUR BLOQUANTE
        TEST_clickGroupChip( document.querySelectorAll( "#groups-chips .group-chip" )[ 0 ] );
        return TEST.wait( 100 );
    } ).then( function () {
        // re-clic sur la chip « Tous » active = masque la liste, sel_group = null
        TEST_setChecked( _prepRowByTitle( "Rencontre 1" ).querySelector( ".prep-check" ), true );
        document.getElementById( "preps-send-btn" ).click();
        return TEST.wait( 200 );
    } ).then( function () {
        TEST.ASSERT.ok( document.getElementById( "preps-send-feedback" ).textContent.indexOf( "sans chip de groupe active" ) !== -1, "Erreur bloquante sans chip active, obtenu : " + document.getElementById( "preps-send-feedback" ).textContent );
        TEST.ASSERT.deepEqual( _noteTitles( "p1" ), [], "Rien n'a été envoyé (blocage), obtenu : " + JSON.stringify( _noteTitles( "p1" ) ) );
        // --- note COMMUNE avec chip « Vendredi » active, UN SEUL joueur coché
        TEST_clickGroupChip( document.querySelectorAll( "#groups-chips .group-chip" )[ 1 ] );
        return TEST.wait( 100 );
    } ).then( function () {
        // chip Vendredi = p1 + p2 cochés ; on décoche p2 → un seul joueur coché
        TEST_setChecked( document.querySelector( "#characters-body .row-check[data-char-id=\"p2\"]" ), false );
        TEST.ASSERT.equal( document.getElementById( "selection-count" ).textContent, "1 / 3 cochés", "Un seul joueur coché, obtenu : " + document.getElementById( "selection-count" ).textContent );
        // la note commune (Rencontre 1) est encore cochée depuis le blocage
        document.getElementById( "preps-send-btn" ).click();
        return TEST.wait( 400 );
    } ).then( function () {
        // la note commune part à TOUT le groupe de la chip active malgré 1 seul coché
        TEST.ASSERT.deepEqual( _noteTitles( "p1" ), [ "Rencontre 1" ], "p1 reçoit la note commune, obtenu : " + JSON.stringify( _noteTitles( "p1" ) ) );
        TEST.ASSERT.deepEqual( _noteTitles( "p2" ), [ "Rencontre 1" ], "p2 reçoit la note commune malgré décoché, obtenu : " + JSON.stringify( _noteTitles( "p2" ) ) );
        TEST.ASSERT.deepEqual( _noteTitles( "p3" ), [ "Rencontre 2" ], "p3 (hors groupe) ne reçoit rien de plus, obtenu : " + JSON.stringify( _noteTitles( "p3" ) ) );
        TEST.ASSERT.equal( _store.characters.p1.save.notes[ 0 ].from_server, true, "Note commune : from_server true = Notifications" );
        TEST.ASSERT.ok( document.getElementById( "preps-send-feedback" ).textContent.indexOf( "1 note envoyée à 2 personnages" ) !== -1, "Feedback envoi commune, obtenu : " + document.getElementById( "preps-send-feedback" ).textContent );
        // --- création via le formulaire : case décochée = note personnelle
        document.getElementById( "prep-common" ).checked = false;
        TEST_setInputValue( document.getElementById( "prep-category" ), "Info" );
        TEST_setInputValue( document.getElementById( "prep-title" ), "Rencontre 3" );
        TEST_setInputValue( document.getElementById( "prep-text" ), "Texte C." );
        document.getElementById( "prep-save-btn" ).click();
        return TEST.wait( 300 );
    } ).then( function () {
        let _items = _store.admin_preparations[ "mj-uid" ].items;
        TEST.ASSERT.equal( _items[ 2 ].common, false, "Note créée avec common false (case décochée), obtenu : " + _items[ 2 ].common );
        TEST.ASSERT.ok( document.getElementById( "preps-feedback" ).textContent.indexOf( "note personnelle" ) !== -1, "Feedback note personnelle, obtenu : " + document.getElementById( "preps-feedback" ).textContent );
        TEST.ASSERT.notNull( _prepRowByTitle( "Rencontre 3" ).querySelector( ".prep-personal-chip" ), "Chip perso sur la note créée" );
        // nettoyage : décocher la chip Vendredi active
        TEST_clickGroupChip( document.querySelectorAll( "#groups-chips .group-chip" )[ 1 ] );
        return TEST.wait( 100 );
    } );
    return TEST.withCleanup( _promise, function () { _restore(); } );
} );
