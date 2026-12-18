"use strict";
/**
 * Constants of the adjustments domain: the neutral categories of the manual
 * additions to the character.
 */
var ADJUSTMENT = {};

// Categories of the adjustments tab: each one owns its section, the value is
// a free text whose meaning belongs to its category, the explanation cites
// the source. The value_picker drives the add row: "selector" when a list
// exists (the pick waits for the + commit), "speed" adds the meters input
// next to the mode selector, "input" for the free text cases. The mastery
// picks its lists with its phase 2 consumption; the characteristic boost
// landed with the Historique (user decision: the historic bonuses display
// only, the boost of the free choice rides here by hand).
ADJUSTMENT.KINDS = [
    {
        key         : "language",
        label       : "Langues",
        value_picker: "selector"
    },
    {
        key         : "lore",
        label       : "Connaissances",
        value_picker: "selector"
    },
    {
        key         : "action",
        label       : "Actions",
        value_picker: "selector"
    },
    {
        key               : "attack",
        label             : "Attaques",
        value_picker      : "attack",
        name_placeholder  : "Attaque",
        damage_placeholder: "Dégâts"
    },
    {
        key         : "deity",
        label       : "Divinité",
        value_picker: "selector"
    },
    {
        key         : "sense",
        label       : "Sens",
        value_picker: "selector"
    },
    {
        key         : "speed",
        label       : "Vitesse",
        value_picker: "speed"
    },
    {
        key         : "feat",
        label       : "Dons",
        value_picker: "selector"
    },
    {
        key         : "mastery",
        label       : "Compétences",
        value_picker: "mastery",
        part_label  : "Ajout"
    },
    {
        key               : "skill_bonus",
        label             : "Bonus de compétence",
        value_picker      : "skill_bonus",
        value_placeholder : "Compétence",
        in_section        : "mastery",
        part_label        : "Bonus"
    },
    {
        key         : "characteristic_boost",
        label       : "Bonus de caractéristique",
        value_picker: "selector"
    },
    {
        key               : "note",
        label             : "Notes",
        value_picker      : "input",
        value_placeholder : "Note"
    },
    {
        key               : "extra_cantrip",
        label             : "Tour de magie supplémentaire",
        value_picker      : "input",
        value_placeholder : "Nombre"
    }
];

// Speed modes beyond the race walk, hand-written PF2 list
ADJUSTMENT.SPEED_MODES = [ "Vol", "Nage", "Escalade", "Creusage" ];

// Striking characteristics proposed for a natural attack (PF2 : Strength, or
// Dexterity with the finesse trait) — keys resolved through CHARACTERISTICS.ENUM
ADJUSTMENT.ATTACK_CHARACTERISTIC_KEYS = [ "FOR", "DEX" ];

// Traits proposed for a natural attack : the melee/unarmed subset of the
// scraped weapon trait vocabulary (hand-written list, survives a re-scrap).
// "Finesse" is functional : the combat domain lets the attack roll on
// Dexterity when its modifier beats Strength
ADJUSTMENT.ATTACK_TRAITS = [
    "Agile", "Finesse", "Allonge", "Balayage", "Croc-en-jambe", "Désarmer",
    "Pousser", "Saisir", "Non-létal", "Polyvalent P", "Polyvalent T",
    "Polyvalent C", "Mortel", "Fatal", "Mains nues"
];

// Known senses proposed by the selector: the hand-written PF2 list, plus
// the senses scraped on the ancestries (a re-scrap only adds entries)
ADJUSTMENT.KNOWN_SENSES = [ "Vision nocturne", "Vision dans le noir", "Odorat", "Sens des vibrations", "Perception aveugle", "Vision de l'invisible", "Vision dans la chaleur" ];

ADJUSTMENT.getKnownSenses = function () {
    let to_return = [];
    let seen      = {};
    let pushKnown = function ( sense ) {
        if ( !sense ) {
            return;
        }
        let seen_key = sense.toLowerCase();
        if ( seen[ seen_key ] ) {
            return;
        }
        seen[ seen_key ] = true;
        to_return.push( { "name": sense } );
    };
    for ( let i = 0, _size_i = ADJUSTMENT.KNOWN_SENSES.length; i < _size_i; i++ ) {
        pushKnown( ADJUSTMENT.KNOWN_SENSES[ i ] );
    }
    let _keys = Object.keys( RACES.ENUM );
    for ( let i = 0, _size_i = _keys.length; i < _size_i; i++ ) {
        pushKnown( RACES.ENUM[ _keys[ i ] ].sens );
    }
    to_return.sort( function ( sense_a, sense_b ) { return sense_a.name.localeCompare( sense_b.name, "fr" ); } );
    return to_return;
};

// Ranks proposed for a manual mastery: qualification and above, displayed
// "Label (short)", ex: "Expert (E)"
ADJUSTMENT.MASTERY_RANKS = [ "Q", "E", "M", "L" ].map( function ( short ) {
    let rank = MASTERY.getByShort( short );
    return { "name": rank.label + " (" + rank.short + ")" };
 } );

ADJUSTMENT.EXPLANATION_PLACEHOLDER = "Source ou explication";

// Niveau de déclenchement d'un ajustement (défaut 1) : l'ajustement ne
// s'applique que quand le niveau du personnage atteint ce seuil. Le
// sélecteur propose 1..20, affiché « Niveau N »
ADJUSTMENT.DEFAULT_LEVEL = 1;
ADJUSTMENT.LEVEL_MIN     = 1;
ADJUSTMENT.LEVEL_MAX     = 20;

ADJUSTMENT.parseLevel = function ( value ) {
    let parsed = parseInt( value, 10 );
    return ( !isNaN( parsed ) && parsed >= ADJUSTMENT.LEVEL_MIN && parsed <= ADJUSTMENT.LEVEL_MAX ) ? parsed : ADJUSTMENT.DEFAULT_LEVEL;
};

// Options du sélecteur de niveau : la valeur est le nombre, le libellé
// affiché est « Niveau N »
ADJUSTMENT.getLevelOptions = function () {
    let to_return = [];
    for ( let level = ADJUSTMENT.LEVEL_MIN; level <= ADJUSTMENT.LEVEL_MAX; level++ ) {
        to_return.push( { "name": "" + level, "label": "Niveau " + level } );
    }
    return to_return;
};

/**
 * @param {string} kind_key  Category key, ex: "language"
 * @returns {Object|null}    The kind data { key, label, value_placeholder }
 */
ADJUSTMENT.getKindData = function ( kind_key ) {
    for ( let i = 0, _size_i = ADJUSTMENT.KINDS.length; i < _size_i; i++ ) {
        if ( ADJUSTMENT.KINDS[ i ].key === kind_key ) {
            return ADJUSTMENT.KINDS[ i ];
        }
    }
    return null;
};
