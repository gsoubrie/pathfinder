"use strict";
var RACES = {
    key          : "ancestries",
    label        : "Ascendances",
    key_element  : "race",
    default_value: "Humain",
    label_element: "Ascendance",
    PARAM        : {
        BODY_SIZE: {
            key  : "body_size",
            label: "Taille"

        }
    }
};

// PF2 : 1 case = 1,5 m — la vitesse s'affiche en mètres (virgule décimale)
// suivis des cases, format collé « 7,5m (5c) » (décision utilisateur
// 2026-12-14)
RACES.METERS_PER_CASE = 1.5;

/**
 * @param {number} meters  Vitesse en mètres, ex. 7.5
 * @returns {string}       Forme affichée, ex. "7,5m (5c)"
 */
RACES.formatSpeed = function ( meters ) {
    return EFFECT.formatNumber( meters ) + "m (" + Math.round( meters / RACES.METERS_PER_CASE ) + "c)";
};

/**
 * Valeur d'ajustement « Vol : 12 mètres » → « Vol : 12m (8c) » ; repli sur
 * la valeur brute si le nombre ne se parse pas (vieux saves)
 * @param {string} value
 * @returns {string}
 */
RACES.formatSpeedValue = function ( value ) {
    let match = /^(.*) : ([\d]+(?:[.,]\d+)?)\s*m/.exec( value );
    if ( !match ) {
        return value;
    }
    return match[ 1 ] + " : " + RACES.formatSpeed( parseFloat( match[ 2 ].replace( ",", "." ) ) );
};

