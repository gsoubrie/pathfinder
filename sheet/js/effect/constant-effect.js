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

// The faces offered by the dice mode of a modulated field (same set as the
// admin loot form) and the modes of the DAMAGE field : a flat signed bonus
// OR extra dice (N d F) — the classic « one more die » of the damage effects
EFFECT.DICE_FACES = [ 4, 6, 8, 10, 12, 20 ];

EFFECT.DAMAGE_VALUE_MODES = [
    { "key": "flat", "label": "Bonus" },
    { "key": "dice", "label": "Dé" }
];

// The fields an effect can modify — only the fields the Combat tab actually
// displays (extending the list = one entry here + one consumer line).
// The saves carry their mastery slot so the Combat saves zone finds them ;
// the combat-only fields (touché, dégâts, actions, PV temporaires) carry none
EFFECT.FIELDS = [
    { "key": "ca",          "label": "CA",               "unit": "" },
    { "key": "vitesse",     "label": "Vitesse",          "unit": " mètres" },
    { "key": "pv_max",      "label": "PV max",           "unit": "" },
    { "key": "initiative",  "label": "Initiative",       "unit": "" },
    { "key": "vigueur",     "label": "Vigueur",          "unit": "", "slot": "save__fortitude" },
    { "key": "reflexes",    "label": "Réflexes",         "unit": "", "slot": "save__reflex" },
    { "key": "volonte",     "label": "Volonté",          "unit": "", "slot": "save__will" },
    { "key": "touche",      "label": "Touché",           "unit": "" },
    { "key": "touche_sort", "label": "Touché des sorts", "unit": "" },
    { "key": "dd_sorts",    "label": "DD des sorts",     "unit": "" },
    { "key": "degats",      "label": "Dégâts",           "unit": "", "value_modes": EFFECT.DAMAGE_VALUE_MODES },
    { "key": "actions",     "label": "Actions",          "unit": "" },
    { "key": "pv_temp",     "label": "PV temporaires",   "unit": "" },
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

/**
 * @param {Object|null} field_entry  An entry of EFFECT.FIELDS
 * @returns {Array|null}             Its value modes (modulated field), null when flat-only
 */
EFFECT.getFieldValueModes = function ( field_entry ) {
    return field_entry && field_entry.value_modes ? field_entry.value_modes : null;
};

/**
 * Display form of a dice bonus WITH its sign : "+1d6" / "-1d6".
 *
 * @param {string} dice  Normalized dice string, ex: "1d6", "-1d6"
 * @returns {string}
 */
EFFECT.formatDice = function ( dice ) {
    return String( dice ).charAt( 0 ) === "-" ? String( dice ) : "+" + dice;
};

/**
 * Display form of one bonus contribution : "+2", "+1d6", "-1d6" ou "+2 +1d6".
 *
 * @param {Object} contribution  { value, dice }
 * @returns {string}
 */
EFFECT.formatContribution = function ( contribution ) {
    let parts = [];
    if ( contribution.value ) {
        parts.push( EFFECT.formatSigned( contribution.value ) );
    }
    if ( contribution.dice ) {
        parts.push( EFFECT.formatDice( contribution.dice ) );
    }
    return parts.join( " " );
};

/**
 * Display form of a mod's bonus (the chip of an effect entry) : "+2", "+1d6"…
 *
 * @param {Object} mod  A mod of an effect { field, value, dice?, note }
 * @returns {string}
 */
EFFECT.formatModBonus = function ( mod ) {
    return EFFECT.formatContribution( { "value": mod.value || 0, "dice": mod.dice || null } );
};

/**
 * Builds the value cell of an effect mod row. A field carrying value_modes
 * (ex. dégâts) modulates the cell like the admin loot form : a mode select
 * plus BOTH control groups (a flat signed input AND extra dice N d F) ; the
 * data-value-mode attribute of the cell shows the active group, the CSS
 * hides the other. A field without modes gets the flat input alone.
 *
 * @param {Element}     row                 The .effect-mod-row element
 * @param {Object|null} mod                 An existing mod to prefill (edit popup), null on creation
 * @param {string}      event_mode_changed  Bus event dispatched by the mode select
 */
EFFECT.buildModValueCell = function ( row, mod, event_mode_changed ) {
    let cell        = row.querySelector( ".effect-mod-value-cell" );
    let field_entry = EFFECT.getFieldByKey( row.querySelector( ".effect-mod-field" ).value );
    let modes       = EFFECT.getFieldValueModes( field_entry );
    SERVICE.DOM.empty( cell );
    let mode = mod && mod.dice ? "dice" : "flat";
    if ( modes ) {
        let mode_select = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "select", {
            class   : "effect-mod-value-mode adjustments-add-input",
            title   : "Type de bonus",
            onchange: "MANAGER.EventManagerV2.doActionAfter(event,'" + event_mode_changed + "',{'param__dom_element':this.closest('.effect-mod-row')})"
        } ), cell );
        for ( let i = 0, _size_i = modes.length; i < _size_i; i++ ) {
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "option", { "value": modes[ i ].key }, modes[ i ].label ), mode_select );
        }
        mode_select.value = mode;
    }
    let value_input = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "input", {
        class: "effect-mod-value adjustments-add-input", type: "text", placeholder: "+2"
    } ), cell );
    if ( mod && !mod.dice ) {
        value_input.value = EFFECT.formatSigned( mod.value );
    }
    let dice_group = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "effect-mod-dice" } ), cell );
    let n_input    = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "input", {
        class: "effect-mod-dice-n adjustments-add-input", type: "text", "inputmode": "numeric", placeholder: "1", title: "Nombre de dés, signé (ex. -1 pour un malus)"
    } ), dice_group );
    SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "effect-mod-dice-sep" }, "d" ), dice_group );
    let faces_select = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "select", {
        class: "effect-mod-dice-faces adjustments-add-input", title: "Faces du dé"
    } ), dice_group );
    for ( let i = 0, _size_i = EFFECT.DICE_FACES.length; i < _size_i; i++ ) {
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "option", { "value": "" + EFFECT.DICE_FACES[ i ] }, "d" + EFFECT.DICE_FACES[ i ] ), faces_select );
    }
    n_input.value      = "1";
    faces_select.value = "6";
    if ( mod && mod.dice ) {
        let match = String( mod.dice ).match( /^(-?\d+)d(\d+)$/ );
        if ( match ) {
            n_input.value      = match[ 1 ];
            faces_select.value = match[ 2 ];
        }
    }
    SERVICE.DOM.setDataSet( cell, "valueMode", mode );
};

/**
 * Reads one mod row of an effect form (creation or edit) : a modulated field
 * in dice mode yields an extra-dice mod { field, value: 0, dice: "2d8" },
 * flat mode a signed number as today. Returns null when the row is empty,
 * { "error": ... } on an invalid value.
 *
 * @param {Element} row  The .effect-mod-row element
 * @returns {Object|null}
 */
EFFECT.parseModRow = function ( row ) {
    let field_key   = row.querySelector( ".effect-mod-field" ).value;
    let field_entry = EFFECT.getFieldByKey( field_key );
    let note        = row.querySelector( ".effect-mod-note" ).value.trim();
    let cell        = row.querySelector( ".effect-mod-value-cell" );
    if ( EFFECT.getFieldValueModes( field_entry ) && cell.getAttribute( "data-value-mode" ) === "dice" ) {
        let n = parseInt( row.querySelector( ".effect-mod-dice-n" ).value, 10 );
        if ( !n ) {
            return { "error": "Indiquez un nombre de dés non nul (ex. 1d6 ou -1d6)." };
        }
        let faces = row.querySelector( ".effect-mod-dice-faces" ).value;
        return { "mod": { "field": field_key, "value": 0, "dice": n + "d" + faces, "note": note || null } };
    }
    let raw = row.querySelector( ".effect-mod-value" ).value;
    if ( raw.trim() === "" ) {
        return null;
    }
    let value = EFFECT.parseSigned( raw );
    if ( value === null ) {
        return { "error": "Valeur invalide « " + raw.trim() + " » — ex. +4, -3 ou 1,5." };
    }
    return { "mod": { "field": field_key, "value": value, "note": note || null } };
};
