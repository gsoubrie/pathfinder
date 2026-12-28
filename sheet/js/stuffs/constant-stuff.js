"use strict";
/**
 * Constants of the stuffs domain : the equipment tab sections and the
 * data accessors of the scraped inventory.
 */
var STUFF = {};

// Kinds of the stuffs domain : each one owns its selector options, the
// inline fields of the equipment tab lines and the popup stats. The
// kind of an entry comes from STUFFS.getKindKeyOfData (the hand-written
// map below — it survives the re-scrap) : the SCRAPED FIELD wins (the
// fioles own Dégâts, they stay weapons ; the armures take the CA bonus,
// boucliers INCLUDED — their Solidité renders on the line, the armures
// carry none), then the NAME PREFIXES designate the consumable
// families, and the excluded names sort the traps (the lamp oil is no
// potion).
STUFF.KINDS = [
    {
        "key"          : "weapon",
        "label"        : "Armes",
        "scraped_field": "Dégâts",
        "inline_fields": [ "Dégâts", "Mains" ],
        "detail_fields": [ "Dégâts", "Mains", "Catégorie", "Groupe", "Emplacement" ]
    },
    {
        "key"          : "armor",
        "label"        : "Armures/Boucliers",
        "scraped_field": "CA bonus",
        "inline_fields": [ "CA bonus", "Mod. de dex. max.", "Solidité", "PV", "SR" ],
        "detail_fields": [ "Base", "CA bonus", "Mod. de dex. max.", "Solidité", "PV", "SR", "Pénalité d'armure au test", "Pénalité à la vitesse", "Force requise", "Catégorie", "Groupe", "Emplacement" ]
    },
    {
        "key"          : "other",
        "label"        : "Autres objets",
        "inline_fields": [],
        "detail_fields": [ "Emplacement" ]
    },
    {
        "key"          : "wand",
        "label"        : "Baguettes",
        "name_prefixes": [ "Baguette" ],
        "inline_fields": [ "Niveau" ],
        "detail_fields": [ "Emplacement" ]
    },
    {
        "key"          : "scroll",
        "label"        : "Parchemins",
        "name_prefixes": [ "Parchemin" ],
        "inline_fields": [ "Niveau" ],
        "detail_fields": [ "Emplacement" ]
    },
    {
        "key"          : "potion",
        "label"        : "Potions",
        "name_prefixes": [ "Potion", "Élixir", "Poison", "Huile" ],
        "excluded_names": [ "Huile (1/2 l)" ],
        "inline_fields": [ "Niveau" ],
        "detail_fields": [ "Emplacement" ]
    }
];

// The ALPHABETICAL order of the selector comes from the KINDS array
// itself — the classifier tolerates ANY order thanks to its exclusion
// maps (the armures exclude Solidité, the boucliers match their own
// field wherever they sit). The icon glyph of a kind on the entry
// lines (same hand-picked glyphs as LEVELUP.ICONS)
STUFF.ICONS = {
    "weapon": "⚔",
    "armor" : "🛡",
    "other" : "📦",
    "wand"  : "🪄",
    "scroll": "📜",
    "potion": "🧪"
};

// The retired kinds read back into their successor (retour utilisateur :
// les boucliers vivent AVEC les armures — les sauvegardes du Round 64
// portent kind "shield", la carte les remappe au chargement)
STUFF.OBSOLETE_KINDS = {
    "shield": "armor"
};

// The INLINE display labels whose scraped key diverges : the level of
// an entry scrapes under "level", the line reads it as "Niveau"
STUFF.DATA_KEYS = {
    "Niveau": "level"
};

// The consumables stack (a potion counts, a sword does not) : the trait
// drives the quantity, data-based, it survives a re-scrap
STUFF.CONSUMABLE_TRAIT = "Consommable";
// Trait « À identifier » : un objet magique marqué ainsi cache sa magie
// (nom de base affiché, trait « Magique » masqué) tant qu'il n'est pas identifié
STUFF.UNIDENTIFIED_TRAIT = "À identifier";
STUFF.MAGIC_TRAIT        = "Magique";
// PF2 « Identifier une magie » : la compétence d'identification dépend de
// la TRADITION de l'objet (le dataset ne la porte pas — elle est choisie au
// clic dans la popup) ; il faut au moins être entraîné (rang I) dans cette
// compétence. Le test est secret, contre un DD fixé par le MJ
STUFF.IDENTIFY_TRADITIONS = [
    { "key": "arcane",  "label": "Arcanique", "skill_label": "Arcanes" },
    { "key": "divine",  "label": "Divine",    "skill_label": "Religion" },
    { "key": "occulte", "label": "Occulte",   "skill_label": "Occultisme" },
    { "key": "primale", "label": "Primale",   "skill_label": "Nature" }
];

// The storage locations of the inventory (PF2 : the character wears
// the equipped stuff, carries the backpack, leaves the rest somewhere
// — a place free text describes where a stored stuff sits, it stays
// with the entry when it travels back). The array order drives the
// categories bar, the sections and the entry location chips
STUFF.LOCATIONS = [
    {
        "key"  : "equipped",
        "label": "Équipé"
    },
    {
        "key"  : "belt_pouch",
        "label": "Ceinture à consommable",
        "hidden": true
    },
    {
        "key"  : "backpack",
        "label": "Sac à dos"
    },
    {
        "key"  : "stored",
        "label": "Entreposé"
    },
    {
        "key"  : "dream_vestibule",
        "label": "Vestibule des songes"
    }
];

// The consumable belt (house rule) : an ITEM every character owns, worn on
// the belt, holding up to BELT_CAPACITY units of consumables. Its contents
// live on the hidden location belt_pouch (no section, no filter chip : they
// render inside the belt card of the equipped schema)
STUFF.BELT_LOCATION   = "belt_pouch";
STUFF.BELT_ITEM_NAME  = "Ceinture à consommable";
// Former name (2026-12-17) : saves holding the belt under it are migrated
// by Stuffs.ensureBeltPouch instead of getting a second belt
STUFF.BELT_FORMER_ITEM_NAME = "Ceinture à potions";
STUFF.BELT_CAPACITY   = 10;

// The wallet keeps its own location list : hidden locations (the consumable
// belt) are for items only, money keeps its existing system
STUFF.COINS_LOCATIONS = STUFF.LOCATIONS.filter( function ( location_data ) {
    return !location_data.hidden;
} );

// The dream world (2026-12-26, révisé) : a game MODE, not a storage place
// for the gains. While the dream is active (or a loot carries the
// « onirique » trait), the ITEMS land in the backpack flagged
// dream_origin (the « onirique » trait, permanent once posed) and the
// MONEY lands in the vestibule purse. The vestibule section only
// receives onirique items (a real item never enters it) and an onirique
// item never sits in the real « stored » location — it is stowed only
// in the vestibule. At the « Fin du rêve » every non-magic onirique item
// (wherever it sits) is converted to coins towards the vestibule purse ;
// the magic ones keep their right of passage AND their onirique trait.
// The vestibule purse can only be spent in that world (towards the
// outside), never moved to a real location. Not carried : the vestibule
// never weighs on the bulk bar
STUFF.DREAM_LOCATION = "dream_vestibule";

// The chip of an onirique item (card of the Équipement tab)
STUFF.ONIRIQUE_TRAIT_LABEL = "🌙 onirique";

// The chip of an « onirique gratuit » item (flag dream_free) : deleted at the
// « Fin du rêve », magic or not, never converted to coins
STUFF.ONIRIQUE_FREE_TRAIT_LABEL = "🌙 onirique gratuit";

// A stuff locked in the dream world leaves it only when it is magic
STUFF.canLeaveDreamWorld = function ( value ) {
    return STUFFS.isMagicName( value );
};

// PF2 : the character carries the equipped stuff, the consumable belt and the
// backpack, the stored bulk does not weight on them (the carried bulk of
// the bar, the stored section carries its own)
STUFF.CARRIED_LOCATIONS = [ "equipped", "belt_pouch", "backpack" ];

// The location worn on the character : the ONLY one lightened in the
// carried bulk (rule maison : equipped counts half, backpack full)
STUFF.EQUIPPED_LOCATION = "equipped";

// PF2 : the equipped stuff is worn on the character, everything else
// enters the backpack ; the categories bar shows them ALL at once
STUFF.DEFAULT_LOCATION = "backpack";
STUFF.STORED_LOCATION  = "stored";
STUFF.FILTER_ALL       = "all";

//********************************************  JOURNAL  **************************************************//
// The equipment journal (CHARACTER.Stuffs, save key « stuffs_journal ») :
// append-only lines recording every gesture on the inventory — addition,
// removal, edition (location, place, comment, quantity, characteristics,
// slot, HP), gift (« Donner à… ») and loot pickup (« Fouille ») — same
// contract as the coins journal : the entries are saved data, never replayed
STUFF.JOURNAL_ACTIONS = [
    { "key": "add",      "label": "Ajout" },
    { "key": "remove",   "label": "Retrait" },
    { "key": "edit",     "label": "Modification" },
    { "key": "transfer", "label": "Don" },
    { "key": "loot",     "label": "Fouille" },
    { "key": "dream",    "label": "Fin du rêve" }
];

STUFF.getJournalActionLabel = function ( action_key ) {
    for ( let i = 0, _size_i = STUFF.JOURNAL_ACTIONS.length; i < _size_i; i++ ) {
        if ( STUFF.JOURNAL_ACTIONS[ i ].key === action_key ) {
            return STUFF.JOURNAL_ACTIONS[ i ].label;
        }
    }
    return action_key;
};

//********************************************  COINS  **************************************************//
// The four PF2 coins (1 pp = 10 po = 100 pa = 1000 pc) : the wallet of the
// character rides the SAME locations as the inventory (STUFF.LOCATIONS),
// each location owns its { pp, po, pa, pc } amounts plus the journal of its
// operations (CHARACTER.Coins)
STUFF.COINS = [
    { "key": "pp", "label": "pp" },
    { "key": "po", "label": "po" },
    { "key": "pa", "label": "pa" },
    { "key": "pc", "label": "pc" }
];

STUFF.COIN_VALUE_IN_PC = { "pp": 1000, "po": 100, "pa": 10, "pc": 1 };

// The "outside" side of a coin operation : a GAIN comes FROM the outside,
// a EXPENSE goes TO it — the operation popup offers it as a fourth entry
// of its from/to selectors
STUFF.COIN_OPERATION_OUTSIDE = { "key": "outside", "label": "Extérieur", "icon": "🧭" };

// Icons of the locations on the Argent side (validated POC) : the wallet
// 💰, the backpack 👜, the storage 🛢️, the outside 🧭 — the label stays in
// the infobulle (title), the icon carries the row
STUFF.COINS_LOCATION_ICONS = { "equipped": "💰", "backpack": "👜", "stored": "🛢️", "dream_vestibule": "🌙" };

STUFF.getCoinsLocationIcon = function ( location_key ) {
    if ( location_key === STUFF.COIN_OPERATION_OUTSIDE.key ) {
        return STUFF.COIN_OPERATION_OUTSIDE.icon;
    }
    if ( STUFF.COINS_LOCATION_ICONS[ location_key ] ) {
        return STUFF.COINS_LOCATION_ICONS[ location_key ];
    }
    return "";
};

// La zone Argent parle de « Bourse » pour l'emplacement equipped (l'argent
// porté sur soi) — l'inventaire, lui, garde « Équipé »
STUFF.COINS_LOCATION_LABELS = { "equipped": "Bourse" };

STUFF.getCoinsLocationLabel = function ( location_key ) {
    if ( location_key === STUFF.COIN_OPERATION_OUTSIDE.key ) {
        return STUFF.COIN_OPERATION_OUTSIDE.label;
    }
    if ( STUFF.COINS_LOCATION_LABELS[ location_key ] ) {
        return STUFF.COINS_LOCATION_LABELS[ location_key ];
    }
    let data = STUFF.getLocationData( location_key );
    return data ? data.label : location_key;
};

/**
 * The total of a { coin_key: amount } map in copper pieces.
 *
 * @param {Object} coins_map  Ex. { "pp": 2, "po": 15, "pa": 40, "pc": 230 }
 * @returns {number}          The value in pc
 */
STUFF.coinsToPc = function ( coins_map ) {
    let to_return = 0;
    for ( let i = 0, _size_i = STUFF.COINS.length; i < _size_i; i++ ) {
        let coin_key = STUFF.COINS[ i ].key;
        to_return += ( parseInt( coins_map[ coin_key ], 10 ) || 0 ) * STUFF.COIN_VALUE_IN_PC[ coin_key ];
    }
    return to_return;
};

/**
 * The canonical coin map of a value in copper pieces (the highest
 * denominations first) : 950 pc -> { "pp": 0, "po": 9, "pa": 5, "pc": 0 }
 *
 * @param {number} pc_value  A value in copper pieces
 * @returns {Object}         The coin map
 */
STUFF.pcToCoins = function ( pc_value ) {
    let to_return = {};
    let remaining = parseInt( pc_value, 10 ) || 0;
    for ( let i = 0, _size_i = STUFF.COINS.length; i < _size_i; i++ ) {
        let coin_key = STUFF.COINS[ i ].key;
        let value    = STUFF.COIN_VALUE_IN_PC[ coin_key ];
        let count    = Math.floor( remaining / value );
        to_return[ coin_key ] = count;
        remaining -= count * value;
    }
    return to_return;
};

/**
 * The change of a broken coin : the merchant never renders gold (pp/po),
 * only the maximum of silver (pa) then copper (pc) — 693 pc -> 69 pa 3 pc
 *
 * @param {number} pc_value  The change value in copper pieces
 * @returns {Object}         The coin map (pp/po always zero)
 */
STUFF.pcToChange = function ( pc_value ) {
    let to_return = {};
    let remaining = parseInt( pc_value, 10 ) || 0;
    for ( let i = 0, _size_i = STUFF.COINS.length; i < _size_i; i++ ) {
        let coin_key = STUFF.COINS[ i ].key;
        let value    = STUFF.COIN_VALUE_IN_PC[ coin_key ];
        if ( coin_key === "pp" || coin_key === "po" ) {
            to_return[ coin_key ] = 0;
        } else {
            to_return[ coin_key ] = Math.floor( remaining / value );
            remaining -= to_return[ coin_key ] * value;
        }
    }
    return to_return;
};

/**
 * "43po 2pa 10pc" : a coin map rendered AS IS (the highest denominations
 * first, zero coins skipped, "0 pc" when empty) — the total never re-splits
 * into coins the wallet does not hold (14po 100pc stays "14po 100pc", it
 * does not become "1pp 5po").
 *
 * @param {Object} coins_map  Ex. { "pp": 0, "po": 43, "pa": 2, "pc": 10 }
 * @returns {string}          The formatted total
 */
STUFF.formatCoinsTotal = function ( coins_map ) {
    let parts = [];
    for ( let i = 0, _size_i = STUFF.COINS.length; i < _size_i; i++ ) {
        let coin_key = STUFF.COINS[ i ].key;
        let count    = parseInt( coins_map[ coin_key ], 10 ) || 0;
        if ( count ) {
            parts.push( count + coin_key );
        }
    }
    return parts.length ? parts.join( " " ) : "0 pc";
};

/**
 * "+2po −10pc" : the signed, non-zero coins of a delta map joined by a
 * space (the journal lines read their operation at a glance).
 *
 * @param {Object} coins_map  Ex. { "po": 2, "pc": -10 }
 * @returns {string}          The formatted signed delta, "—" when all zero
 */
STUFF.formatCoinsDelta = function ( coins_map ) {
    let parts = [];
    for ( let i = 0, _size_i = STUFF.COINS.length; i < _size_i; i++ ) {
        let coin_key = STUFF.COINS[ i ].key;
        let amount   = parseInt( coins_map[ coin_key ], 10 ) || 0;
        if ( amount ) {
            parts.push( ( amount > 0 ? "+" : "−" ) + Math.abs( amount ) + coin_key );
        }
    }
    return parts.length ? parts.join( " " ) : "—";
};


// The body slots of the equipment schema (the Combat tab draws the
// character with them) : the array order drives the schema rows and the
// slot selector of the edit popup. The scraped "Emplacement" field of an
// entry carries one of these keys (or a host_* key, see STUFF.HOST_SLOTS)
STUFF.SLOTS = [
    { "key": "main",      "label": "Main"            },
    { "key": "off_hand",  "label": "Main secondaire" },
    { "key": "shield",    "label": "Bouclier"        },
    { "key": "armor",     "label": "Armure"          },
    { "key": "head",      "label": "Tête"            },
    { "key": "eyes",      "label": "Yeux"            },
    { "key": "neck",      "label": "Cou"             },
    { "key": "shoulders", "label": "Épaules"         },
    { "key": "cape",      "label": "Cape"            },
    { "key": "garment",   "label": "Vêtements"       },
    { "key": "gloves",    "label": "Gants"           },
    { "key": "ring",      "label": "Doigts"          },
    { "key": "belt",      "label": "Taille"          },
    { "key": "boots",     "label": "Bottes"          },
    { "key": "backpack",  "label": "Sac à dos"       },
    { "key": "tattoo",    "label": "Tatouage"        },
    { "key": "implant",   "label": "Implant"         },
    { "key": "invested",  "label": "Investi"         }
];

// The "affixed/etched/applied" scraped usages land on a HOST slot : the
// schema lists them under their host row (host key → host slot key,
// plus the selector labels)
STUFF.HOST_SLOTS = [
    { "key": "host_armor",   "label": "Sur armure",    "host_key": "armor"    },
    { "key": "host_shield",  "label": "Sur bouclier",  "host_key": "shield"   },
    { "key": "host_weapon",  "label": "Sur arme",      "host_key": "main"     },
    { "key": "host_head",    "label": "Sur tête",      "host_key": "head"     },
    { "key": "host_garment", "label": "Sur vêtements", "host_key": "garment"  },
    { "key": "host_boots",   "label": "Sur bottes",    "host_key": "boots"    },
    { "key": "host_bag",     "label": "Sur sac",       "host_key": "backpack" }
];

// No body slot chosen nor scraped : the case and label of a piece
// without one read "--" instead of falling back on "invested"
STUFF.NO_SLOT_KEY   = "none";
STUFF.NO_SLOT_LABEL = "--";

// The default slot of a kind when the scraped usage says nothing
STUFF.KIND_DEFAULT_SLOTS = {
    "weapon": "main",
    "armor" : "armor",
};

/**
 * @param {string} slot_key  Slot key, ex: "armor"
 * @returns {Object|null}    The slot data { key, label } (body slots and host slots)
 */
// The SCHEMA CASE of a slot : in the equipped schema a shield occupies the
// off-hand (no dedicated shield case — a shield is held in the second hand)
STUFF.getSlotCase = function ( slot_key ) {
    if ( slot_key === "shield" ) {
        return "off_hand";
    }
    return slot_key || STUFF.NO_SLOT_KEY;
};

// The rows of the equipped body schema (the grid areas of the slots)
STUFF.SCHEMA_AREAS = [
    [ "head", "eyes", "neck" ],
    [ "shoulders", "cape", "garment" ],
    [ "main", "armor", "off_hand" ],
    [ "gloves", "ring", "belt" ],
    [ "boots", "backpack" ],
    [ "tattoo", "implant", "invested" ],
    [ "none" ]
];

STUFF.TWO_HANDS_LABEL = "Deux mains";

// A two-handed weapon (scraped Mains = "2") occupies both hands
STUFFS.isTwoHanded = function ( name ) {
    return STUFFS.getFieldValue( name, "Mains" ) === "2";
};

STUFF.getSlotData = function ( slot_key ) {
    for ( let i = 0, _size_i = STUFF.SLOTS.length; i < _size_i; i++ ) {
        if ( STUFF.SLOTS[ i ].key === slot_key ) {
            return STUFF.SLOTS[ i ];
        }
    }
    for ( let h = 0, _size_h = STUFF.HOST_SLOTS.length; h < _size_h; h++ ) {
        if ( STUFF.HOST_SLOTS[ h ].key === slot_key ) {
            return STUFF.HOST_SLOTS[ h ];
        }
    }
    return null;
};

/**
 * @param {string} slot_key  Host slot key, ex: "host_armor"
 * @returns {string|null}    The host body slot key, ex: "armor"
 */
STUFF.getHostBodySlot = function ( slot_key ) {
    for ( let h = 0, _size_h = STUFF.HOST_SLOTS.length; h < _size_h; h++ ) {
        if ( STUFF.HOST_SLOTS[ h ].key === slot_key ) {
            return STUFF.HOST_SLOTS[ h ].host_key;
        }
    }
    return null;
};

/**
 * @param {Object} entry  A scraped dataset entry
 * @returns {string}      Its scraped slot key, ex: "main"
 */
STUFFS.getSlotKeyOfData = function ( entry ) {
    return entry && entry[ "Emplacement" ] !== undefined ? entry[ "Emplacement" ] : null;
};

/**
 * @param {string} location_key  Location key, ex: "backpack"
 * @returns {Object|null}       The location data { key, label }
 */
STUFF.getLocationData = function ( location_key ) {
    for ( let i = 0, _size_i = STUFF.LOCATIONS.length; i < _size_i; i++ ) {
        if ( STUFF.LOCATIONS[ i ].key === location_key ) {
            return STUFF.LOCATIONS[ i ];
        }
    }
    return null;
};

/**
 * @param {string} kind_key  Section key, ex: "weapon"
 * @returns {Object|null}    The kind data { key, label, picker }
 */
STUFF.getKindData = function ( kind_key ) {
    for ( let i = 0, _size_i = STUFF.KINDS.length; i < _size_i; i++ ) {
        if ( STUFF.KINDS[ i ].key === kind_key ) {
            return STUFF.KINDS[ i ];
        }
    }
    return null;
};

//********************************************  DATA ACCESSORS  **************************************************//

STUFFS.getEntryData = function ( name ) {
    return STUFFS.getByName( name );
};

STUFFS.getFieldValue = function ( name, field ) {
    let entry    = STUFFS.getByName( name );
    let data_key = STUFF.DATA_KEYS[ field ] || field;
    return entry && field && entry[ data_key ] !== undefined ? String( entry[ data_key ] ) : null;
};

// PF2 bulk : a numeric bulk, or L (10 lights = 1 bulk) ; a few scraped
// entries carry no bulk at all, they weigh nothing
STUFFS.parseBulk = function ( name ) {
    let entry = STUFFS.getByName( name );
    if ( !entry || entry.bulk === undefined || entry.bulk === "" ) {
        return 0;
    }
    if ( entry.bulk === "L" ) {
        return 0.1;
    }
    let parsed = parseFloat( entry.bulk, 10 );
    return isNaN( parsed ) ? 0 : parsed;
};

// The bulk of an OWNED entry : the quantity counts by unit only on an
// entry that CAN hold one (light, not equipped — see STUFFS.hasQuantity)
STUFFS.getEntryBulk = function ( stuff ) {
    return STUFFS.parseBulk( stuff.value ) * stuff.quantity;
};

// Règle maison (retour utilisateur 2026-12-16) : seuls les objets LÉGERS
// (encombrement < 1, ex. « L ») NON ÉQUIPÉS portent une quantité. Un objet
// porté (equipped) ou d'encombrement >= 1 n'en a JAMAIS : chaque exemplaire
// est une entrée DISTINCTE de l'équipement (un serial suffixé à l'uuid),
// pas une quantité qui ne se verrait pas
STUFFS.hasQuantity = function ( value, location ) {
    if ( location === STUFF.EQUIPPED_LOCATION ) {
        return false;
    }
    return STUFFS.parseBulk( value ) < 1;
};

// Règle maison : seul l'équipement porté SUR SOI (equipped) compte pour
// moitié moins, arrondi à l'inférieur (le sac à dos et l'entreposé gardent
// leur poids plein)
STUFFS.getCarriedBulk = function ( bulk_total ) {
    return Math.floor( bulk_total / 2 );
};

// The base model name of a (possibly rune-composed) name, resolved through
// the common dataset : "Dague (Puissance d'arme +1)" -> "Dague", a free name
// or a real parenthesized entry ("Huile (1/2 l)") stays as-is
STUFFS.baseNameOf = function ( name ) {
    let entry = STUFFS.getByName( name );
    return entry ? entry.name : String( name || "" );
};

// Split "Dague (Puissance d'arme +1, Enflammée)" -> { item, bonuses: [...] }
// (même découpage que le suffixe de rune du scrap)
STUFFS.splitNameParts = function ( name ) {
    let m = String( name || "" ).match( /^(.+) \(([^()]+)\)$/ );
    if ( !m ) {
        return { "item": String( name || "" ), "bonuses": [] };
    }
    return { "item": m[ 1 ], "bonuses": m[ 2 ].split( ", " ) };
};

// The known runes of the dataset : the entries named "X (rune)" (label "X")
STUFFS._runes_cache = null;
STUFFS.isRuneLabel = function ( label ) {
    if ( STUFFS._runes_cache === null ) {
        STUFFS._runes_cache = {};
        for ( let i = 0, _size_i = STUFFS.length; i < _size_i; i++ ) {
            let m = STUFFS[ i ] && STUFFS[ i ].name ? String( STUFFS[ i ].name ).match( /^(.+) \(rune\)$/ ) : null;
            if ( m ) {
                STUFFS._runes_cache[ m[ 1 ] ] = true;
            }
        }
    }
    return !!STUFFS._runes_cache[ String( label || "" ) ];
};

// Split a rune-composed name apart from its base model :
// "Dague (Puissance d'arme +1, de feu)" -> { item: "Dague",
//   bonuses: [ "Puissance d'arme +1", "de feu" ], runes: [ "Puissance d'arme +1" ],
//   free: [ "de feu" ] }
// A name that IS a dataset entry stays whole ("Huile (1/2 l)") ; a
// parenthesized name whose base is unknown stays whole too (free-named)
STUFFS.splitRunesOf = function ( name ) {
    let str   = String( name || "" );
    let entry = STUFFS.getByName( str );
    if ( entry && entry.name === str ) {
        return { "item": str, "bonuses": [], "runes": [], "free": [] };
    }
    let m = str.match( /^(.+) \(([^()]+)\)$/ );
    if ( m && m[ 1 ].trim() && STUFFS.getByName( m[ 1 ].trim() ) ) {
        let base    = m[ 1 ].trim();
        let bonuses = m[ 2 ].split( ", " ).map( function ( x ) { return x.trim(); } ).filter( function ( x ) { return !!x; } );
        let runes   = [];
        let free    = [];
        for ( let i = 0, _size_i = bonuses.length; i < _size_i; i++ ) {
            ( STUFFS.isRuneLabel( bonuses[ i ] ) ? runes : free ).push( bonuses[ i ] );
        }
        return { "item": base, "bonuses": bonuses, "runes": runes, "free": free };
    }
    return { "item": str, "bonuses": [], "runes": [], "free": [] };
};

// The name shown while an item is NOT (fully) identified : the mundane base.
// A rune-composed name strips to its base model ("Dague (Puissance d'arme +1)"
// -> "Dague") ; a NAMED magic item (Magique / Artefact / Unique trait) hides
// behind its type word ("Arc du tueur de soleil" -> "Arc", "Dague empoisonnée"
// -> "Dague") — the full name only shows once identification is complete
STUFFS.mundaneNameOf = function ( name ) {
    let base  = STUFFS.splitRunesOf( name ).item;
    let entry = STUFFS.getByName( base );
    if ( entry && entry.name === base && entry.traits ) {
        let special = entry.traits.indexOf( STUFF.MAGIC_TRAIT ) !== -1
            || entry.traits.indexOf( "Artefact" ) !== -1
            || entry.traits.indexOf( "Unique" ) !== -1;
        if ( special ) {
            return String( base ).split( " " )[ 0 ];
        }
    }
    return base;
};

// The rune/bonus parts of a name that a display shows for a stuff : ALL of
// them once identified, only the REVEALED ones while unidentified (plus a
// « … » chip while some stay hidden, and nothing at all when nothing is
// revealed) — the card and the edit popup share this rule so no surface
// leaks the hidden runes
STUFFS.displayedRuneParts = function ( stuff, name_parts ) {
    let all = name_parts.bonuses || [];
    if ( !stuff.isUnidentified() ) {
        return all;
    }
    let revealed = stuff.revealed_parts || [];
    let parts    = all.filter( function ( p ) { return revealed.indexOf( p ) !== -1; } );
    if ( !parts.length && revealed.indexOf( name_parts.item ) === -1 ) {
        return [];
    }
    if ( all.some( function ( p ) { return revealed.indexOf( p ) === -1; } ) ) {
        parts = parts.concat( [ "…" ] );
    }
    return parts;
};

STUFFS.getByName = function ( name ) {
    // Exact name first, then the base name without a trailing " (…)" : the
    // loot/admin names compose a rune suffix ("Dague (Puissance d'arme +1)")
    // and the common base recognizes the item through its base model
    let candidates = [ name ];
    let m          = String( name || "" ).match( /^(.+) \([^()]+\)$/ );
    if ( m ) {
        candidates.push( m[ 1 ] );
    }
    for ( let c = 0, _size_c = candidates.length; c < _size_c; c++ ) {
        for ( let i = 0, _size_i = STUFFS.length; i < _size_i; i++ ) {
            if ( STUFFS[ i ].name === candidates[ c ] ) {
                return STUFFS[ i ];
            }
        }
    }
    return null;
};

// A name is MAGIC (needs PF2 « Identifier une magie ») when its dataset entry
// carries the « Magique » trait ("Dague empoisonnée") or the name is
// rune-composed ("Dague (Puissance d'arme +1)" → base "Dague"). A real
// parenthesized entry ("Huile (1/2 l)", "Flèches (x10)") stays non-magic.
STUFFS.isMagicName = function ( name ) {
    let entry = STUFFS.getByName( name );
    if ( !entry ) {
        return false;
    }
    if ( entry.traits && entry.traits.indexOf( STUFF.MAGIC_TRAIT ) !== -1 ) {
        return true;
    }
    return STUFFS.baseNameOf( name ) !== String( name || "" );
};

// The key line of an entry card (Bibliothèque) : the level, the bulk and
// the price joined — the DISPLAY text owns this format so the search
// filter and the tests read the same line the card shows. Empty string
// when the entry carries none of them
STUFFS.getKeyLineText = function ( entry ) {
    let parts = [];
    if ( entry.level !== undefined && entry.level !== "" ) {
        parts.push( "Niveau " + entry.level );
    }
    if ( entry.bulk !== undefined && entry.bulk !== "" ) {
        parts.push( "Encomb. " + entry.bulk );
    }
    if ( entry.price !== undefined && entry.price !== "" ) {
        parts.push( "Prix " + entry.price );
    }
    return parts.join( " — " );
};

// The scraped price "140 po" converted to copper pieces (1pp=1000,
// 1po=100, 1pa=10, 1pc=1), null when the entry carries no price. Shared by
// the Bibliothèque price filter and the admin loot picker
STUFFS.priceToPc = function ( entry ) {
    let m = /(\d[\d ]*)\s*(pp|po|pa|pc)\b/.exec( ( entry && entry.price ) || "" );
    if ( !m ) {
        return null;
    }
    let n = parseFloat( m[ 1 ].replace( /\s/g, "" ).replace( ",", "." ) );
    return n * { "pp": 1000, "po": 100, "pa": 10, "pc": 1 }[ m[ 2 ] ];
};

//********************************************  KIND CLASSIFIER  **************************************************//

/**
 * @param {Object} entry  A scraped dataset entry
 * @returns {string}      The kind key of the entry, ex: "potion"
 */
STUFFS.getKindKeyOfData = function ( entry ) {
    if ( !entry ) {
        return "other";
    }
    for ( let i = 0, _size_i = STUFF.KINDS.length; i < _size_i; i++ ) {
        let kind_data = STUFF.KINDS[ i ];
        if ( kind_data.key === "other" ) {
            continue;
        }
        let is_kind_entry = true;
        if ( kind_data.scraped_field ) {
            is_kind_entry = entry[ kind_data.scraped_field ] !== undefined;
        }
        else if ( kind_data.name_prefixes ) {
            is_kind_entry = false;
            for ( let p = 0, _size_p = kind_data.name_prefixes.length; p < _size_p; p++ ) {
                if ( entry.name.indexOf( kind_data.name_prefixes[ p ] ) === 0 ) {
                    is_kind_entry = true;
                }
            }
        }
        if ( is_kind_entry && kind_data.excluded_fields ) {
            for ( let f = 0, _size_f = kind_data.excluded_fields.length; f < _size_f; f++ ) {
                if ( entry[ kind_data.excluded_fields[ f ] ] !== undefined ) {
                    is_kind_entry = false;
                }
            }
        }
        if ( is_kind_entry && kind_data.excluded_names ) {
            for ( let n = 0, _size_n = kind_data.excluded_names.length; n < _size_n; n++ ) {
                if ( entry.name === kind_data.excluded_names[ n ] ) {
                    is_kind_entry = false;
                }
            }
        }
        if ( is_kind_entry ) {
            return kind_data.key;
        }
    }
    return "other";
};

// The options of a kind come from the classifier — the weapons own
// Dégâts, the shields Solidité, the armors their CA bonus, the
// consumable families come from their name prefixes
STUFFS.getKindOptions = function ( kind_key ) {
    let to_return = [];
    for ( let i = 0, _size_i = STUFFS.length; i < _size_i; i++ ) {
        if ( STUFFS.getKindKeyOfData( STUFFS[ i ] ) === kind_key ) {
            to_return.push( { "name": STUFFS[ i ].name } );
        }
    }
    return to_return;
};

STUFFS.isConsumable = function ( name ) {
    let entry = STUFFS.getByName( name );
    if ( !entry ) {
        return false;
    }
    return entry.traits.indexOf( STUFF.CONSUMABLE_TRAIT ) !== -1;
};

/**
 * @param {string} name        Scraped entry name, ex: "Rapière"
 * @param {string} trait_label Display trait label, ex: "Finesse"
 * @returns {boolean}          Carries the entry the trait ?
 */
STUFFS.hasTrait = function ( name, trait_label ) {
    let entry = STUFFS.getByName( name );
    if ( !entry ) {
        return false;
    }
    return entry.traits.indexOf( trait_label ) !== -1;
};

// The display traits of a scraped entry (empty for a free-named entry
// outside the dataset)
STUFFS.getTraits = function ( name ) {
    let entry = STUFFS.getByName( name );
    return entry && entry.traits ? entry.traits : [];
};

// The item popup data (renderer "item" : name, level badge, traits,
// bulk, price, kind detail fields scraped, description) — static data,
// the popup caches by uuid
STUFFS.getItemInformation = function ( name ) {
    let entry = STUFFS.getByName( name );
    if ( !entry ) {
        return null;
    }
    // The detail fields of the entry kind — the kind comes from the
    // classifier (a shield owns its own stats, a scroll none)
    let details            = [];
    let kind_of_entry      = STUFF.getKindData( STUFFS.getKindKeyOfData( entry ) ) || STUFF.getKindData( "other" );
    for ( let i = 0, _size_i = kind_of_entry.detail_fields.length; i < _size_i; i++ ) {
        if ( entry[ kind_of_entry.detail_fields[ i ] ] !== undefined ) {
            let field_label = kind_of_entry.detail_fields[ i ];
            let field_value = String( entry[ field_label ] );
            if ( field_label === "Emplacement" ) {
                let slot_data = STUFF.getSlotData( field_value );
                field_value   = slot_data ? slot_data.label : field_value;
            }
            details.push( { "label": field_label, "value": field_value } );
        }
    }
    return {
        "id"          : "stuff__" + entry.name,
        "category"    : "item",
        "text"        : entry.name,
        "element_type": "Niveau " + entry.level,
        "bulk"        : entry.bulk === undefined ? null : entry.bulk,
        "price"       : entry.price,
        "traits"      : entry.traits,
        "details"     : details,
        "description" : entry.description
    };
};
