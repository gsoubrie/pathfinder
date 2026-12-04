"use strict";
/**
 * Constants of the effects domain: the activable effects of the character
 * (ex. the monk's Mountain Stance), created in the Adjustments tab and
 * consumed by the Combat tab. An effect is a name + a list of modified
 * fields { field, value, note } + an active phase ; only the ACTIVE effects
 * contribute to the displayed values.
 */
var EFFECT = {};

// The phases of an effect entry reuse the Progression toggle contract :
// data-current-phase SELECTED = active, the CSS of the toggle keys on it
EFFECT.PHASE = {
    "ACTIVE"  : "SELECTED",
    "INACTIVE": "RUNNING"
};

// The fields an effect can modify — only the fields the Combat tab actually
// displays (extending the list = one entry here + one consumer line).
// The saves carry their mastery slot so the Combat saves zone finds them
EFFECT.FIELDS = [
    { "key": "ca",         "label": "CA",         "unit": "" },
    { "key": "vitesse",    "label": "Vitesse",    "unit": " mètres" },
    { "key": "pv_max",     "label": "PV max",     "unit": "" },
    { "key": "initiative", "label": "Initiative", "unit": "" },
    { "key": "vigueur",    "label": "Vigueur",    "unit": "", "slot": "save__fortitude" },
    { "key": "reflexes",   "label": "Réflexes",   "unit": "", "slot": "save__reflex" },
    { "key": "volonte",    "label": "Volonté",    "unit": "", "slot": "save__will" }
];

/**
 * @param {string} field_key  Ex: "ca"
 * @returns {Object|null}     An entry of EFFECT.FIELDS
 */
EFFECT.getFieldByKey = function ( field_key ) {
    for ( let i = 0, _size_i = EFFECT.FIELDS.length; i < _size_i; i++ ) {
        if ( EFFECT.FIELDS[ i ].key === field_key ) {
            return EFFECT.FIELDS[ i ];
        }
    }
    return null;
};

/**
 * @param {string} slot  A save slot, ex: "save__fortitude"
 * @returns {string|null} The field key of the save, ex: "vigueur"
 */
EFFECT.getFieldKeyBySlot = function ( slot ) {
    for ( let i = 0, _size_i = EFFECT.FIELDS.length; i < _size_i; i++ ) {
        if ( EFFECT.FIELDS[ i ].slot === slot ) {
            return EFFECT.FIELDS[ i ].key;
        }
    }
    return null;
};

/**
 * @param {number} value  Number, ex: 1.5
 * @returns {string}      French display form, ex: "1,5" (virgule décimale)
 */
EFFECT.formatNumber = function ( value ) {
    return String( value ).replace( ".", "," );
};

/**
 * @param {number} value  Signed number, ex: -3 / 1.5
 * @returns {string}      Display form, ex: "+4" / "−3" / "+1,5"
 */
EFFECT.formatSigned = function ( value ) {
    return ( value >= 0 ? "+" : "−" ) + EFFECT.formatNumber( Math.abs( value ) );
};

/**
 * @param {string} text  Raw input, ex: "+4", "-3", "−3", "1,5", "1.5"
 * @returns {number|null} The parsed number (decimals accepted), null when invalid
 */
EFFECT.parseSigned = function ( text ) {
    let normalized = String( text ).trim().replace( "−", "-" ).replace( ",", "." );
    if ( !/^[+-]?\d+(\.\d+)?$/.test( normalized ) ) {
        return null;
    }
    return parseFloat( normalized );
};
