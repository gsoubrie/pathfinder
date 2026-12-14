"use strict";
var BODY_SIZE       = {
    P : {
        value: "P",
        label: "Petit"
    },
    M : {
        value: "M",
        label: "Moyen"
    },
    G : {
        value: "G",
        label: "Grand"
    },
    TG: {
        value: "TG",
        label: "Trés Grand"
    }
};
var LANGUAGE        = {
    COMMON    : "commun",
    ELF       : "elfique",
    CELESTE   : "celeste",
    DRACONIQUE: "draconique",
    GNOLL     : "gnoll",
    GNOME     : "gnomien",
    GOBELIN   : "gobelin",
    ORQUIEN   : "orquien",
    SYLVESTRE : "sylvestre"
};
var TRAIT           = {
    ELFE     : "elfe",
    HUMAIN   : "humain",
    HUMANOIDE: "humanoide",
    GOBELIN  : "gobelin"
};
var DAMAGE_TYPE = {
    SLASHING   : "tranchant",
    PIERCING   : "perforant",
    BLUDGEONING: "contondant"
};

var ATTACK = {
    CLAW    : { value: "griffe",    damage: DAMAGE_TYPE.SLASHING    },
    TALON   : { value: "serre",     damage: DAMAGE_TYPE.SLASHING    },
    FANG    : { value: "croc",      damage: DAMAGE_TYPE.PIERCING    },
    JAW     : { value: "mâchoire",  damage: DAMAGE_TYPE.PIERCING    },
    BITE    : { value: "morsure",   damage: DAMAGE_TYPE.PIERCING    },
    BEAK    : { value: "bec",       damage: DAMAGE_TYPE.PIERCING    },
    HORN    : { value: "corne",     damage: DAMAGE_TYPE.PIERCING    },
    TUSK    : { value: "défenses",  damage: DAMAGE_TYPE.PIERCING    },
    SPINE   : { value: "épine",     damage: DAMAGE_TYPE.PIERCING    },
    TAIL    : { value: "queue",     damage: DAMAGE_TYPE.BLUDGEONING },
    HOOF    : { value: "sabot",     damage: DAMAGE_TYPE.BLUDGEONING },
    FIST    : { value: "poing",     damage: DAMAGE_TYPE.BLUDGEONING },
    SLAM    : { value: "coup",      damage: DAMAGE_TYPE.BLUDGEONING },
    TENTACLE: { value: "tentacule", damage: DAMAGE_TYPE.BLUDGEONING },
    WING    : { value: "aile",      damage: DAMAGE_TYPE.BLUDGEONING },
    STING   : { value: "dard",      damage: DAMAGE_TYPE.PIERCING    },
    PINCER  : { value: "pince",     damage: DAMAGE_TYPE.BLUDGEONING }
};
var VM              = {
    _0: "aucun",
    _1: "faible",
    _2: "sombre"
};
var ACTION_TYPE = {
    ACTION_1 : "action",
    ACTION_2 : "2_actions",
    ACTION_3 : "3_actions",
    REACTION  : "reaction",
    FREE      : "free_action",
    PASSIVE   : "passive"
};
var CHARACTERISTICS = {
    key          : "characteristics",
    label        : "Caractéritiques",
    key_element  : "characteristic",
    label_element: "Caractéritique",
    // cle de rendu du bloc caracteristiques (l'ancien onglet a fusionne dans
    // la Progression) : le dispatch event__compute__html route ses
    // sous-composants sur cette cle, ce n'est plus un nom de fenetre
    WINDOW_KEY   : "characteristic_sheet",
    INITIAL_VALUE: 10,
    // PF2 : la creation accorde 4 boosts de +2, a repartir sur 4
    // caracteristiques differentes — le pool vit sur le conteneur de la
    // grille (meme paire Bonuses que la race ou l'historique)
    creation_key : "level1",
    CREATION_BONUS_DATA : {
        "characteristics_bonus": {
            "number": 4,
            "choice" : ["FREE", "FREE", "FREE", "FREE"]
        }
    },
    ENUM         : [
        {
            "key"  : "FOR",
            "label": "Force"
        },
        {
            "key"  : "DEX",
            "label": "Dextérité"
        },
        {
            "key"  : "CON",
            "label": "Constitution"
        },
        {
            "key"  : "INT",
            "label": "Intelligence"
        },
        {
            "key"  : "SAG",
            "label": "Sagesse"
        },
        {
            "key"  : "CHA",
            "label": "Charisme"
        }
    ],
    FREE         : {
        "key"  : "FREE",
        "label": "Libre"
    },
    // Boosts de niveau (colonnes Niv5/10/15/20 de la grille de la
    // Progression) : règle standard (4 primes au palier 5, 10, 15, 20) ou
    // règle alternative choisie par l'utilisateur (1 prime à CHAQUE niveau
    // 2, 3, 4, 5, 7, 8, 9, 10, 12, ...). Dans un bloc de 5 niveaux, une
    // caractéristique ne peut être primée qu'une fois (garde SETTINGS_EDITED
    // de sa cellule) — le "+" posé au niveau 2 ne se rallume pas aux
    // niveaux 3, 4, 5
    BOOST_BLOCKS: [ 5, 10, 15, 20 ],
    BOOST_RULE   : {
        STANDARD: "standard",
        VARIANT : "variant"
    }
};
CHARACTERISTICS.FOR = CHARACTERISTICS.ENUM[ 0 ];
CHARACTERISTICS.DEX = CHARACTERISTICS.ENUM[ 1 ];
CHARACTERISTICS.CON = CHARACTERISTICS.ENUM[ 2 ];
CHARACTERISTICS.INT = CHARACTERISTICS.ENUM[ 3 ];
CHARACTERISTICS.SAG = CHARACTERISTICS.ENUM[ 4 ];
CHARACTERISTICS.CHA = CHARACTERISTICS.ENUM[ 5 ];

/**
 * The adjustments carry their characteristics by label ("Force", the prose
 * of the sheet) : the grid resolves them through the ENUM, no hand map to
 * maintain against a re-scrap.
 *
 * @param {string} label  Label of the characteristic, ex: "Force"
 * @returns {string|null} The key (FOR), or null when unknown
 */
CHARACTERISTICS.getKeyByLabel = function ( label ) {
    for ( let i = 0, _size_i = CHARACTERISTICS.ENUM.length; i < _size_i; i++ ) {
        if ( CHARACTERISTICS.ENUM[ i ].label === label ) {
            return CHARACTERISTICS.ENUM[ i ].key;
        }
    }
    return null;
};

/**
 * @param {number} block_level  A BOOST_BLOCKS entry, ex: 5
 * @returns {string} The pool/cell key of the block, ex: "level5"
 */
CHARACTERISTICS.boostBlockKey = function ( block_level ) {
    return "level" + block_level;
};

/**
 * The block (colonne NivX) a character level belongs to : 1-5 → 5,
 * 6-10 → 10, ... (les niveaux 2, 3, 4 de la règle alternative vivent dans
 * le bloc 5, donc dans la colonne Niv5)
 *
 * @param {number} level  Character level
 * @returns {number} 5, 10, 15 or 20
 */
CHARACTERISTICS.getBoostBlockLevel = function ( level ) {
    return Math.max( 5, Math.min( 20, Math.ceil( level / 5 ) * 5 ) );
};

/**
 * How many boosts the block grants at a character level, per rule.
 * Standard : 4 when the block level is reached. Variant : 1 per level of
 * the block (block-3 .. block), ex. block 5 → levels 2, 3, 4, 5.
 *
 * @param {string} rule         CHARACTERISTICS.BOOST_RULE value
 * @param {number} block_level  A BOOST_BLOCKS entry
 * @param {number} char_level   Character level
 * @returns {number} 0..4
 */
CHARACTERISTICS.getBlockBoostCount = function ( rule, block_level, char_level ) {
    if ( rule === CHARACTERISTICS.BOOST_RULE.VARIANT ) {
        if ( char_level < block_level - 3 ) {
            return 0;
        }
        return Math.min( 4, char_level - block_level + 4 );
    }
    return char_level >= block_level ? 4 : 0;
};

/**
 * @returns {string[]} The listed choices of a level-boost pool : the six
 * characteristics, each placeable once per block
 */
CHARACTERISTICS.getBoostChoices = function () {
    let to_return = [];
    for ( let i = 0, _size_i = CHARACTERISTICS.ENUM.length; i < _size_i; i++ ) {
        to_return.push( CHARACTERISTICS.ENUM[ i ].key );
    }
    return to_return;
};

var SKILLS     = {
    LIST            : {
        ACROBATICS  : {
            label         : "Acrobaties",
            characteristic: CHARACTERISTICS.DEX.key,
            armor_penalty : true
        },
        ARCANA      : {
            label         : "Arcanes",
            characteristic: CHARACTERISTICS.INT.key
        },
        CRAFTING    : {
            label             : "Artisanat",
            characteristic    : CHARACTERISTICS.INT.key,
            need_qualifier    : true,
            optional_qualifier: true
        },
        ATHLETICS   : {
            label         : "Athlétisme",
            characteristic: CHARACTERISTICS.FOR.key,
            armor_penalty : true
        },
        LORE        : {
            label         : "Connaissance",
            characteristic: CHARACTERISTICS.INT.key,
            need_qualifier: true
        },
        DIPLOMACY   : {
            label         : "Diplomatie",
            characteristic: CHARACTERISTICS.CHA.key
        },
        STEALTH     : {
            label         : "Discrétion",
            characteristic: CHARACTERISTICS.DEX.key,
            armor_penalty : true
        },
        DECEPTION   : {
            label         : "Duperie",
            characteristic: CHARACTERISTICS.CHA.key
        },
        INTIMIDATION: {
            label         : "Intimidation",
            characteristic: CHARACTERISTICS.CHA.key
        },
        MEDICINE    : {
            label         : "Médecine",
            characteristic: CHARACTERISTICS.SAG.key
        },
        NATURE      : {
            label         : "Nature",
            characteristic: CHARACTERISTICS.SAG.key
        },
        OCCULTISM   : {
            label         : "Occultisme",
            characteristic: CHARACTERISTICS.INT.key
        },
        RELIGION    : {
            label         : "Religion",
            characteristic: CHARACTERISTICS.SAG.key
        },
        PERFORMANCE : {
            label         : "Représentation",
            characteristic: CHARACTERISTICS.CHA.key
        },
        SOCIETY     : {
            label         : "Société",
            characteristic: CHARACTERISTICS.INT.key
        },
        SURVIVAL    : {
            label         : "Survie",
            characteristic: CHARACTERISTICS.SAG.key
        },
        THIEVERY    : {
            label         : "Vol",
            characteristic: CHARACTERISTICS.DEX.key,
            armor_penalty : true
        }
    },
    parseTextInSkill: function ( text ) {
        let to_return = [];
        let split     = text.split( " " );
        for ( let i = 0, _size_i = split.length; i < _size_i; i++ ) {
            let is_as_skill = SKILLS.isASkill( split[ i ] );
            if ( is_as_skill ) {
                to_return.push( is_as_skill );
            }
            if ( is_as_skill.need_qualifier ) {
                let split_qualifier   = text.split( is_as_skill.label )[ 1 ];
                split_qualifier       = split_qualifier.split( "." )[ 0 ];
                is_as_skill.qualifier = split_qualifier;
            }
        }
        return to_return;
    },
    isASkill        : function ( word ) {
        var _keys = Object.keys( SKILLS.LIST );
        var _current;
        for ( let i = 0, _size = _keys.length; i < _size; i++ ) {
            _current = SKILLS.LIST[ _keys[ i ] ];
            if ( _current.label.toLowerCase() === word.toLowerCase() ) {
                return JSON.parse( JSON.stringify( _current ) );
            }
        }
        return false;
    },
    // Types proposes pour une competence qualifiee (need_qualifier), listes
    // ecrites a la main — le qualificatif d'une Connaissance vit dans les
    // donnees des historiques, une valeur inconnue se cree par l'Entree du
    // filtre (pattern liste + libre)
    getQualifierList: function ( skill_label ) {
        let is_as_skill = SKILLS.isASkill( skill_label );
        if ( !is_as_skill || !is_as_skill.need_qualifier ) {
            return [];
        }
        let to_return = [];
        // Une spécialité optionnelle (Artisanat) s'ouvre sur le choix
        // explicite "Sans spécialité" : la valeur posée reste la compétence
        // de base nue
        if ( is_as_skill.optional_qualifier ) {
            to_return.push( { "name": SKILLS.NO_QUALIFIER_LABEL } );
        }
        if ( is_as_skill.label === SKILLS.LIST.LORE.label ) {
            let known_lores = HISTORICS.getKnownLores();
            for ( let i = 0, _size_i = known_lores.length; i < _size_i; i++ ) {
                // l'option porte le type SEUL : la valeur gardee reste
                // "<competence> (<type>)"
                let type = known_lores[ i ].name.slice( is_as_skill.label.length ).trim();
                if ( type ) {
                    to_return.push( { "name": type } );
                }
            }
            return to_return;
        }
        for ( let i = 0, _size_i = SKILLS.QUALIFIER_LISTS.length; i < _size_i; i++ ) {
            if ( SKILLS.QUALIFIER_LISTS[ i ].label === is_as_skill.label ) {
                let list = SKILLS.QUALIFIER_LISTS[ i ].entries;
                for ( let j = 0, _size_j = list.length; j < _size_j; j++ ) {
                    to_return.push( { "name": list[ j ] } );
                }
                return to_return;
            }
        }
        return to_return;
    }
};
// Choix explicite d'une compétence à spécialité optionnelle (Artisanat) :
// la valeur posée reste la compétence de base nue, son rang vit sur le slot
// de base (jamais de slot "sans spécialité")
SKILLS.NO_QUALIFIER_LABEL = "Sans spécialité";
// Types d'Artisanat, main list (survit au re-scrap) ; Connaissance vit dans
// HISTORICS.getKnownLores
SKILLS.QUALIFIER_LISTS = [
    {
        label  : "Artisanat",
        entries: [ "Alchimie", "Armures", "Bâtiment", "Boissons", "Fonte du verre", "Forgeron", "Horlogerie", "Maroquinerie", "Poisons", "Reliure", "Textile" ]
    }
];
var MASTERY    = {
    LIST         : {
        UNTRAINED: {
            name : "untrained",
            label: "Inexpérimenté",
            short: "I",
            bonus: 0,
            css: "mastery-untrained"
        },
        QUALIFIED: {
            name : "qualify",
            label: "Qualifié",
            short: "Q",
            bonus: 2,
            css: "mastery-trained"
        },
        EXPERT   : {
            name : "expert",
            label: "Expert",
            short: "E",
            bonus: 4,
            css: "mastery-expert"
        },
        MASTER   : {
            name : "master",
            label: "Maitre",
            short: "M",
            bonus: 6,
            css: "mastery-master"
        },
        LEGEND   : {
            name : "legend",
            label: "Légende",
            short: "L",
            bonus: 8,
            css: "mastery-legendary"
        },
        UNKNOWN   : {
            name : "unknown",
            label: "??",
            short: "U",
            bonus: 0,
            css: "mastery-unknown"
        }
    },
    getByShort: function ( short_value ) {
        switch (short_value ){
            case "I":
                return MASTERY.LIST.UNTRAINED;
            case "Q":
                return MASTERY.LIST.QUALIFIED;
            case "E":
                return MASTERY.LIST.EXPERT;
            case "M":
                return MASTERY.LIST.MASTER;
            case "L":
                return MASTERY.LIST.LEGEND;                                                                                        
        }
        return MASTERY.LIST.UNKNOWN;
    },    
    parseToLetter: function ( name ) {
        return MASTERY.findByName( name ).short;
    },
    findByName   : function ( name ) {
        var _keys = Object.keys( MASTERY.LIST );
        var _current;
        for ( let i = 0, _size = _keys.length; i < _size; i++ ) {
            if ( MASTERY.LIST[ _keys[ i ] ].name === name ) {
                return MASTERY.LIST[ _keys[ i ] ];
            }
        }
        return null;
    }
};
var ALIGNEMENT = {
    key_element  : "alignement",
    label_element: "Alignement",
    LIST         : {
        LB: {
            name : "LB",
            label: "loyal bon"
        },
        LN: {
            name : "LN",
            label: "loyal neutre"
        },
        LM: {
            name : "LM",
            label: "loyal mauvais"
        },
        NB: {
            name : "NB",
            label: "neutre bon"
        },
        N : {
            name : "N",
            label: "neutre"
        },
        NM: {
            name : "NM",
            label: "neutre mauvais"
        },
        CB: {
            name : "CB",
            label: "chaotique bon"
        },
        CN: {
            name : "CN",
            label: "chaotique neutre"
        },
        CM: {
            name : "CM",
            label: "chaotique mauvais"
        }
    }
};
// Points d'héroïsme (PF2) : 1 à la création, maximum 3. Champ simple du
// personnage (save clé "point_heroism"), édité par −/+ dans l'onglet
// Aventure, lecture seule dans le Général
var HEROISM = {
    key_element  : "point_heroism",
    label_element: "Points d'héroïsme",
    start        : 1,
    max          : 3,
    // Texte de la popup d'information (clic sur les points d'héroïsme,
    // catégorie "heroism") : un seul endroit pour les règles PF2
    info_title   : "Points d'héroïsme",
    info_intro   : "<p>Vous gagnez 1 point d'héroïsme au début de chaque session (maximum 3). Vous pouvez en dépenser 1 pour :</p>",
    info_uses    : [
        {
            "title": "Relancer un dé",
            "text" : "Lorsque vous lancez un dé (jet d'attaque, de sauvegarde, test de compétence, dégâts…), relancez-le et gardez le nouveau résultat, qu'il soit meilleur ou pire. Une seule relance par jet."
        },
        {
            "title": "Éviter la mort",
            "text" : "Lorsque vous devriez mourir, vous pouvez à la place tomber à 0 PV et gagner la condition mourant 1."
        }
    ]
};

COMBAT.DAMAGE_TYPES = [
    "Contondant",
    "Perforant",
    "Tranchant",
    "Acide",
    "Froid",
    "Feu",
    "Force",
    "Foudre",
    "Nécrotique",
    "Poison",
    "Psychique",
    "Radiant",
    "Sonore"
];

COMBAT.WOUND_SEVERITY = {
    LIGHT   : "légère",
    MODERATE: "modérée",
    SEVERE  : "grave",
    CRITICAL: "critique"
};

var TRADITION = {
    PRIMAL    : "primordial",
    ARCANE    : "arcanique",
    DIVINE    : "divin",
    OCCULT    : "occulte"
};

var FREQUENCY = {
    AT_WILL   : "at_will",
    DAILY_1   : "1/day",
    DAILY_2   : "2/day",
    DAILY_3   : "3/day"
};