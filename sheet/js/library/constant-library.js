"use strict";
/**
 * Constants of the library domain : the subjects of the Bibliothèque tab.
 * The old Dons tab becomes the consultation tab of every scraped subject
 * (user decision) : the display stays, each subject browses its dataset
 * through the same cards.
 */
var LIBRARY = {};

// The subjects of the tab : the array order drives the subject chips, the
// default subject opens first (user decision : Équipement, 2026-12-28)
LIBRARY.SUBJECTS = [
    {
        "key"        : "stuffs",
        "label"      : "Équipement",
        "placeholder": "Rechercher un objet..."
    },
    {
        "key"        : "spells",
        "label"      : "Sorts",
        "placeholder": "Rechercher un sort..."
    },
    {
        "key"        : "feats",
        "label"      : "Dons",
        "placeholder": "Rechercher un don..."
    },
    {
        "key"        : "archetypes",
        "label"      : "Archétypes",
        "placeholder": "Rechercher un archétype..."
    },
    {
        "key"        : "historics",
        "label"      : "Historiques",
        "placeholder": "Rechercher un historique..."
    },
    {
        "key"        : "actions",
        "label"      : "Actions",
        "placeholder": "Rechercher une action..."
    },
    {
        "key"        : "deities",
        "label"      : "Divinités",
        "placeholder": "Rechercher une divinité..."
    },
    {
        "key"        : "traits",
        "label"      : "Traits",
        "placeholder": "Rechercher un trait..."
    }
];

LIBRARY.DEFAULT_SUBJECT_KEY = "stuffs";
LIBRARY.FILTER_ALL_KEY      = "all";
LIBRARY.FILTER_ALL_LABEL    = "Tous";

// Price filter chips of the Équipement subject (same tranches as the
// admin loot picker) : the key matches the entry price in copper (STUFFS.priceToPc)
LIBRARY.PRICE_FILTERS = [
    { "key": LIBRARY.FILTER_ALL_KEY, "label": "Tous" },
    { "key": "lt1",    "label": "moins de 1 po" },
    { "key": "1-10",   "label": "1 – 10 po" },
    { "key": "10-50",  "label": "10 – 50 po" },
    { "key": "50-200", "label": "50 – 200 po" },
    { "key": "200+",   "label": "200 po et +" }
];
LIBRARY.matchesPriceFilter = function ( entry, filter_key ) {
    let pc = STUFFS.priceToPc( entry );
    if ( pc === null ) {
        return false;
    }
    let po = pc / 100;
    switch ( filter_key ) {
        case "lt1":    return po < 1;
        case "1-10":   return po >= 1 && po < 10;
        case "10-50":  return po >= 10 && po < 50;
        case "50-200": return po >= 50 && po < 200;
        case "200+":   return po >= 200;
    }
    return true;
};

// Sort chips of the Équipement subject (user decision 2026-12-17) : they
// only ORDER the cards, no filter is added. The level reads the scraped
// "level" field (STUFF.DATA_KEYS["Niveau"]) ; entries without a level
// always sort last, whatever the direction, ties break on the name
LIBRARY.STUFF_SORTS = [
    { "key": "name",       "label": "Nom A→Z" },
    { "key": "level_asc",  "label": "Niveau ↑" },
    { "key": "level_desc", "label": "Niveau ↓" }
];
LIBRARY.STUFF_SORT_DEFAULT = "name";
LIBRARY.getStuffSortLevel = function ( entry ) {
    let parsed = parseInt( entry[ STUFF.DATA_KEYS[ "Niveau" ] ], 10 );
    return isNaN( parsed ) ? null : parsed;
};
LIBRARY.compareStuffsBySort = function ( entry_a, entry_b, sort_key ) {
    if ( sort_key === "level_asc" || sort_key === "level_desc" ) {
        let level_a = LIBRARY.getStuffSortLevel( entry_a );
        let level_b = LIBRARY.getStuffSortLevel( entry_b );
        if ( level_a === null && level_b !== null ) {
            return 1;
        }
        if ( level_a !== null && level_b === null ) {
            return -1;
        }
        if ( level_a !== level_b ) {
            return sort_key === "level_asc" ? level_a - level_b : level_b - level_a;
        }
    }
    return ( entry_a.name || "" ).localeCompare( entry_b.name || "", "fr" );
};

// The cost sections of the Actions subject : the scraped cost key
// ("1"/"2"/"3"/"r"/"f") with its French label, the array order drives the
// sections of the list (the costless entries close it)
LIBRARY.ACTION_COST_SECTIONS = [
    { "key": "1", "label": "1 action" },
    { "key": "2", "label": "2 actions" },
    { "key": "3", "label": "3 actions" },
    { "key": "r", "label": "Réaction" },
    { "key": "f", "label": "Gratuite" }
];
LIBRARY.ACTION_NO_COST_LABEL = "Sans coût";

// Progressive rendering : the lists render in batches of cards (the
// datasets are big — thousands of equipment entries), the next batch loads
// on scroll near the sentinel or on a click on it
LIBRARY.RENDER_BATCH_SIZE   = 20;

// The type chips of the feats subject : each one filters the sources of
// the cards (the living types of the old Dons tab)
LIBRARY.FEAT_TYPES = [
    { "key": "all",       "label": "Tous" },
    { "key": "general",   "label": "Généraux" },
    { "key": "class",     "label": "Classe" },
    { "key": "race",      "label": "Ascendance" },
    { "key": "skill",     "label": "Compétence" },
    { "key": "archetype", "label": "Archétype" }
];

// The type tag a feat card carries (NOT the plural labels of the chips —
// the card speaks of ONE source) : the label rides the tag AND the text
// filter (a "Ascendance" typed finds the race feats, their scraped traits
// carry the race name only)
LIBRARY.FEAT_TYPE_LABELS = {
    "general"  : "Général",
    "class"    : "Classe",
    "race"     : "Ascendance",
    "skill"    : "Compétence",
    "archetype": "Archétype"
};
