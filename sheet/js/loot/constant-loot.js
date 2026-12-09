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
// One template line, prefixes parsed IN SEQUENCE (they combine):
//   "3% épée +1"                  chance only
//   "2d6 potion"                  dice quantity
//   "3d6x10 pa"                   dice money
//   "3 arbalète"                  fixed quantity
//   "épée +1"                     always
//   "50% 10 po"                   chance, then fixed money
//   "50% 3d6 pa"                  chance, then dice money
//   "25% épée +1 / épée longue"   fallback: on a failed roll, the part after
//                                 " / " is given instead (simple name, coin ok)
// The name is FREE TEXT (the admin can write anything); " / " inside a line
// now means "fallback", it can no longer appear in an item name.
LOOT.parseLootLine = function ( text ) {
    let to_return = { "pct": 0, "dice": null, "qty": 0, "name": "", "coin": null, "fallback": null };
    let rest      = String( text || "" ).trim();
    let m         = rest.match( /^(\d+)\s*%\s*(.+)$/ );
    if ( m ) {
        to_return.pct = parseInt( m[ 1 ], 10 );
        rest          = m[ 2 ];
    }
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
    let sep_index = rest.indexOf( " / " );
    if ( sep_index !== -1 ) {
        let fallback_name = rest.slice( sep_index + 3 ).trim();
        rest              = rest.slice( 0, sep_index ).trim();
        if ( fallback_name ) {
            to_return.fallback = { "name": fallback_name, "coin": LOOT.COIN_KEYS.indexOf( fallback_name ) !== -1 ? fallback_name : null };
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

//********************************************  GUIDED FORM (admin.html)  **************************************************//
// The admin form never types the line syntax : it picks modes and items, and the
// text is GENERATED from the form state (same logic as the loot-edition POC).
LOOT.FACES = [ 4, 6, 8, 10, 12, 20 ];
LOOT.LINE_MODES = [
    { "key": "always",       "label": "Toujours présent" },
    { "key": "qty",          "label": "Quantité fixe" },
    { "key": "dice",         "label": "Quantité en dés" },
    { "key": "pct",          "label": "Chance %" },
    { "key": "pct_fallback", "label": "Chance % + repli (sinon)" },
    { "key": "free",         "label": "Texte libre (avancé)" }
];
LOOT.VALUE_MODES = [
    { "key": "always", "label": "Toujours présent" },
    { "key": "qty",    "label": "Quantité fixe" },
    { "key": "pct",    "label": "Chance %" },
    { "key": "dice",   "label": "Nb dé (dés)" }
];
LOOT.COIN_MODES = [
    { "key": "fixed", "label": "Montant fixe (toujours)" },
    { "key": "pct",   "label": "Chance %" },
    { "key": "dice",  "label": "Nb dé (dés)" }
];

// A rune picked in the list ("Puissance d'arme +1 (rune)") becomes the
// "(Puissance d'arme +1)" suffix of the generated item name ; anything else
// typed in the free field is used verbatim ("+1", "de feu"...)
LOOT.bonusSuffix = function ( bonus_text ) {
    let b = String( bonus_text || "" ).trim();
    if ( !b ) {
        return "";
    }
    let m = b.match( /^(.+) \(rune\)$/ );
    if ( m ) {
        return "(" + m[ 1 ] + ")";
    }
    return b;
};

// Inverse of bonusSuffix, for reloading an existing line into the form : a final
// "(X)" is a rune suffix only when "X (rune)" is a known rune
LOOT.splitBonusSuffix = function ( name, known_runes ) {
    let m = String( name || "" ).match( /^(.*) \(([^()]+)\)$/ );
    if ( m && m[ 1 ].trim() ) {
        let rune = m[ 2 ].trim() + " (rune)";
        if ( !known_runes || known_runes.indexOf( rune ) !== -1 ) {
            return { "item": m[ 1 ].trim(), "bonus": rune };
        }
    }
    return { "item": String( name || "" ), "bonus": "" };
};

LOOT.buildLineText = function ( line ) {
    let suffix = LOOT.bonusSuffix( line.bonus );
    let name   = line.mode === "free" ? ( line.free || "" ) : line.item + ( suffix ? " " + suffix : "" );
    switch ( line.mode ) {
        case "qty":  return ( line.qty || 1 ) + " " + name;
        case "dice": return ( line.diceN || 1 ) + "d" + ( line.diceF || 6 ) + " " + name;
        case "pct":  return ( line.pct || 100 ) + "% " + name;
        case "pct_fallback":
            if ( line.fallback && line.fallback !== "__none" ) {
                let fb_suffix = LOOT.bonusSuffix( line.fallback_bonus );
                return ( line.pct || 100 ) + "% " + name + " / " + line.fallback + ( fb_suffix ? " " + fb_suffix : "" );
            }
            return ( line.pct || 100 ) + "% " + name;
        case "free": return line.free || "";
        default:     return name;
    }
};

LOOT.buildValueText = function ( value_item ) {
    switch ( value_item.mode ) {
        case "qty":  return ( value_item.qty || 1 ) + " " + value_item.item;
        case "dice": return ( value_item.diceN || 1 ) + "d" + ( value_item.diceF || 6 ) + " " + value_item.item;
        case "pct":  return ( value_item.pct || 100 ) + "% " + ( value_item.qty || 1 ) + " " + value_item.item;
        default:     return value_item.item;
    }
};

LOOT.buildCoinText = function ( coin_line ) {
    switch ( coin_line.mode ) {
        case "pct":  return ( coin_line.pct || 100 ) + "% " + ( coin_line.amount || 0 ) + " " + coin_line.key;
        case "dice": return ( coin_line.diceN || 1 ) + "d" + ( coin_line.diceF || 6 ) + " " + coin_line.key;
        default:     return ( coin_line.amount || 0 ) + " " + coin_line.key;
    }
};

// Reload an existing template line into the guided form : a coin line when the
// parsed name is a coin key, a content line otherwise (bonus suffix split off)
LOOT.parseLineForForm = function ( text, known_runes ) {
    let p = LOOT.parseLootLine( text );
    if ( p.coin ) {
        let coin_line = {
            "key": p.coin, "mode": "fixed", "amount": p.qty || 1,
            "pct": p.pct || 50, "diceN": p.dice ? p.dice.n : 1, "diceF": p.dice ? p.dice.faces : 6
        };
        if ( p.dice ) {
            coin_line.mode   = "dice";
            coin_line.amount = 0;
        }
        else if ( p.pct ) {
            coin_line.mode = "pct";
        }
        return { "coin_line": coin_line };
    }
    let line = {
        "mode": "always", "item": p.name, "bonus": "", "free": "",
        "qty": p.qty || 1, "pct": p.pct || 50,
        "diceN": p.dice ? p.dice.n : 1, "diceF": p.dice ? p.dice.faces : 6,
        "fallback": "__none", "fallback_bonus": ""
    };
    if ( p.dice ) {
        line.mode = "dice";
    }
    else if ( p.qty ) {
        line.mode = "qty";
    }
    else if ( p.pct && p.fallback ) {
        line.mode = "pct_fallback";
    }
    else if ( p.pct ) {
        line.mode = "pct";
    }
    let split = LOOT.splitBonusSuffix( p.name, known_runes );
    line.item  = split.item;
    line.bonus = split.bonus;
    if ( p.fallback ) {
        let fb_split          = LOOT.splitBonusSuffix( p.fallback.name, known_runes );
        line.fallback       = fb_split.item;
        line.fallback_bonus = fb_split.bonus;
    }
    return { "line": line };
};

// Human-readable badge of a line, for the template list ("25% de chance · Épée longue (Puissance d'arme +1)  sinon  Épée longue")
LOOT.lineBadge = function ( text ) {
    let p    = LOOT.parseLootLine( text );
    let core = "";
    if ( p.dice ) {
        core = p.dice.n + "d" + p.dice.faces + ( p.dice.mult > 1 ? "x" + p.dice.mult : "" ) + " " + p.name;
    }
    else if ( p.qty ) {
        core = "×" + p.qty + " " + p.name;
    }
    else {
        core = p.name;
    }
    if ( p.pct ) {
        core = p.pct + "% de chance · " + core;
    }
    else if ( !p.dice && !p.qty ) {
        core = "toujours · " + core;
    }
    if ( p.fallback ) {
        core += "  sinon  " + p.fallback.name;
    }
    return core;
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
        let active = p;
        if ( p.pct ) {
            let jet = 1 + Math.floor( Math.random() * 100 );
            if ( jet <= p.pct ) {
                result.rolls.push( p.pct + "% « " + p.name + " » → jet " + jet + " ✓ OBTENU" );
            }
            else if ( p.fallback ) {
                result.rolls.push( p.pct + "% « " + p.name + " » → jet " + jet + " ✗ raté → repli « " + p.fallback.name + " »" );
                active = { "pct": 0, "dice": null, "qty": 1, "name": p.fallback.name, "coin": p.fallback.coin, "fallback": null };
            }
            else {
                result.rolls.push( p.pct + "% « " + p.name + " » → jet " + jet + " ✗ raté" );
                continue;
            }
        }
        let qty = 1;
        if ( active.dice ) {
            qty = LOOT.rollDice( active.dice.n, active.dice.faces, active.dice.mult );
            result.rolls.push( active.dice.n + "d" + active.dice.faces + ( active.dice.mult > 1 ? "x" + active.dice.mult : "" ) + " « " + active.name + " » → " + qty );
        }
        else if ( active.qty ) {
            qty = active.qty;
        }
        if ( active.coin ) {
            result.coins[ active.coin ] += qty;
        }
        else if ( qty > 0 ) {
            result.lines.push( { "item": active.name, "qty": qty } );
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
LOOT.LINE_SYNTAX_HINT            = "Syntaxe : « épée +1 » toujours · « 3 arbalète » qty fixe · « 2d6 potion » qty en dés · « 3% épée +1 » chance · « 3d6 pa » argent en dés · « 50% 10 po » chance + montant fixe · « 50% 3d6 pa » chance + argent en dés · « 25% épée +1 / épée longue » repli si le jet est raté — saisie libre, n'importe quel texte";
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
