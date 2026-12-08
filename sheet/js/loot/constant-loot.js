"use strict";
/**
 * Constants and pure helpers of the loot domain: the loot templates of the
 * admin page (admin.html) and their random rolls, plus the received loot
 * entries of a character (save key "loot", domain sheet/js/loot/). This
 * file has NO dependency on the sheet datasets on purpose: admin.html loads
 * it standalone (only the Firebase CDN + firebase-remote.js + admin.js).
 */
var LOOT = {};

// The coins ride the same keys as the wallet (STUFF.COIN_KEYS)
LOOT.COIN_KEYS = [ "pp", "po", "pa", "pc" ];

//********************************************  LINE SYNTAX  **************************************************//
// One template line: "3% épée +1" chance, "2d6 potion" dice quantity,
// "3d6x10 pa" dice money, "3 arbalète" fixed quantity, "épée +1" always.
// The name is FREE TEXT (the admin can write anything).
LOOT.parseLootLine = function ( text ) {
    let to_return = { "pct": 0, "dice": null, "qty": 0, "name": "", "coin": null };
    let rest      = String( text || "" ).trim();
    let m         = rest.match( /^(\d+)\s*%\s*(.+)$/ );
    if ( m ) {
        to_return.pct = parseInt( m[ 1 ], 10 );
        rest          = m[ 2 ];
    }
    else {
        m = rest.match( /^(\d+)d(\d+)(?:x(\d+))?\s+(.+)$/ );
        if ( m ) {
            to_return.dice = { "n": parseInt( m[ 1 ], 10 ), "faces": parseInt( m[ 2 ], 10 ), "mult": parseInt( m[ 3 ] || "1", 10 ) };
            rest           = m[ 4 ];
        }
        else {
            m = rest.match( /^(\d+)\s+(.+)$/ );
            if ( m ) {
                to_return.qty = parseInt( m[ 1 ], 10 );
                rest          = m[ 2 ];
            }
        }
    }
    to_return.name = rest.trim();
    if ( LOOT.COIN_KEYS.indexOf( to_return.name ) !== -1 ) {
        to_return.coin = to_return.name;
    }
    return to_return;
};

LOOT.rollDice = function ( n, faces, mult ) {
    let total = 0;
    for ( let i = 0; i < n; i++ ) {
        total += 1 + Math.floor( Math.random() * faces );
    }
    return total * mult;
};

//********************************************  ROLL  **************************************************//
// Rolls ONE template, ONCE, at send time (never at template creation):
// every USE of a template is rolled independently, and the result of a roll
// is shared as-is by every checked character.
// template = { name, lines: [{ text }], coins: { pp, po, pa, pc }, note }
// result   = { name, lines: [{ item, qty }], coins, note, rolls: [detail strings] }
LOOT.rollTemplate = function ( template ) {
    let result = {
        "name" : template.name,
        "lines": [],
        "coins": {},
        "note" : template.note || "",
        "rolls": []
    };
    for ( let c = 0, _size_c = LOOT.COIN_KEYS.length; c < _size_c; c++ ) {
        let coin_key = LOOT.COIN_KEYS[ c ];
        result.coins[ coin_key ] = parseInt( template.coins && template.coins[ coin_key ], 10 ) || 0;
    }
    let template_lines = template.lines || [];
    for ( let i = 0, _size_i = template_lines.length; i < _size_i; i++ ) {
        let raw  = template_lines[ i ];
        let text = raw !== null && typeof raw === "object" ? raw.text : raw;
        let p    = LOOT.parseLootLine( text );
        if ( !p.name ) {
            continue;
        }
        if ( p.pct ) {
            let jet = 1 + Math.floor( Math.random() * 100 );
            result.rolls.push( p.pct + "% « " + p.name + " » → jet " + jet + ( jet <= p.pct ? " ✓ OBTENU" : " ✗ raté" ) );
            if ( jet > p.pct ) {
                continue;
            }
        }
        let qty = 1;
        if ( p.dice ) {
            qty = LOOT.rollDice( p.dice.n, p.dice.faces, p.dice.mult );
            result.rolls.push( p.dice.n + "d" + p.dice.faces + ( p.dice.mult > 1 ? "x" + p.dice.mult : "" ) + " « " + p.name + " » → " + qty );
        }
        else if ( p.qty ) {
            qty = p.qty;
        }
        if ( p.coin ) {
            result.coins[ p.coin ] += qty;
        }
        else if ( qty > 0 ) {
            result.lines.push( { "item": p.name, "qty": qty } );
        }
    }
    return result;
};

// The entry pushed into save.loot of each checked character: one entry per
// roll, the uuid makes it unique (no dedup — each send is a new corpse)
LOOT.buildLootEntry = function ( result ) {
    let lines = [];
    for ( let i = 0, _size_i = result.lines.length; i < _size_i; i++ ) {
        lines.push( { "item": result.lines[ i ].item, "qty": result.lines[ i ].qty, "taken": false } );
    }
    return {
        "uuid"        : "loot__" + Date.now() + "__" + Math.floor( Math.random() * 1000000000 ).toString( 36 ),
        "name"        : result.name,
        "lines"       : lines,
        "coins"       : result.coins,
        "coins_taken" : false,
        "note"        : result.note || "",
        "rolls"       : result.rolls,
        "found"       : false
    };
};

// "14 po 100 pc" / "rien" — same rendering on the admin journal and the
// player card (this file is loaded on both pages)
LOOT.formatCoinsMap = function ( coins_map ) {
    let parts = [];
    for ( let i = 0, _size_i = LOOT.COIN_KEYS.length; i < _size_i; i++ ) {
        let coin_key = LOOT.COIN_KEYS[ i ];
        let nb       = parseInt( coins_map && coins_map[ coin_key ], 10 ) || 0;
        if ( nb > 0 ) {
            parts.push( nb + " " + coin_key );
        }
    }
    return parts.length ? parts.join( " " ) : "rien";
};

//********************************************  ADMIN UI LABELS  **************************************************//
LOOT.TEMPLATE_NAME_PLACEHOLDER  = "Nom du PNJ / du coffre…";
LOOT.LINE_PLACEHOLDER            = "ex. 3% épée longue — 2d6 pa — 3 arbalète — potion de guérison";
LOOT.LINE_SYNTAX_HINT            = "Syntaxe : « épée +1 » toujours · « 3 arbalète » qty fixe · « 2d6 potion » qty en dés · « 3% épée +1 » chance · « 3d6 pa » argent en dés — saisie libre, n'importe quel texte";
LOOT.ADD_LINE_LABEL              = "+ Ajouter une ligne de loot";
LOOT.NOTE_PLACEHOLDER            = "Note texte (ex. « aussi une clé rouillée »)";
LOOT.SAVE_TEMPLATE_LABEL         = "Enregistrer le template";
LOOT.EDIT_TEMPLATE_LABEL         = "Enregistrer les modifications";
LOOT.CANCEL_LABEL                = "Annuler";
LOOT.TEMPLATES_TITLE             = "Templates enregistrés";
LOOT.TEMPLATES_EMPTY             = "Aucun template pour le moment.";
LOOT.COUNT_TITLE                 = "Utiliser ce template N fois à l'envoi (un tirage indépendant par utilisation)";
LOOT.SEND_TITLE                  = "Envoyer aux personnages cochés de l'onglet Administration";
LOOT.SEND_LABEL                  = "Envoyer le loot";
LOOT.JOURNAL_TITLE               = "Derniers tirages — faits UNE FOIS à l'envoi, partagés par tous les destinataires";
LOOT.JOURNAL_EMPTY               = "Aucun envoi pour le moment.";
LOOT.SELECTED_LABEL              = "Personnages cochés (onglet Administration) : ";
LOOT.ERROR_NO_TEMPLATE           = "Cochez au moins un template.";
LOOT.ERROR_NO_CHAR               = "Cochez au moins un personnage dans l'onglet Administration.";
LOOT.ERROR_NO_FIREBASE           = "Firebase non initialisé — connectez-vous et chargez la base d'abord.";
LOOT.ERROR_NAME_REQUIRED         = "Le nom du template est requis.";
LOOT.FEEDBACK_SAVED              = "Template enregistré.";
LOOT.FEEDBACK_EDITED             = "Template modifié.";
LOOT.SEND_FEEDBACK               = " loot envoyé";   // "N loot envoyés (R tirages × P persos)"
LOOT.SEND_FEEDBACK_SUFFIX        = " tirages × ";
LOOT.PERSON_SUFFIX               = " perso";

//********************************************  PLAYER UI LABELS  **************************************************//
LOOT.SECTION_TITLE               = "Loot à fouiller";
LOOT.EMPTY_LABEL                 = "Aucun loot reçu pour le moment.";
LOOT.CARD_PREFIX                 = "Loot — ";
LOOT.FOUND_PILL                  = "fouillé";
LOOT.TAKEN_LABEL                 = "pris";
LOOT.COINS_LABEL                 = "Argent : ";
LOOT.TAKE_LABEL                  = "Prendre la sélection";
LOOT.FINISH_LABEL                = "Terminer la fouille";
LOOT.RELOAD_FEEDBACK_OK          = "Loot rechargé depuis Firestore";
LOOT.RELOAD_FEEDBACK_OFFLINE     = "Firestore non configuré";
LOOT.RELOAD_FEEDBACK_NOTFOUND    = "Pas de document distant pour ce personnage";
LOOT.RELOAD_FEEDBACK_ERROR       = "Lecture Firestore refusée ou réseau coupé";
LOOT.RELOAD_KEPT_ONE             = " conservé";
LOOT.RELOAD_KEPT_MANY            = " conservés";
