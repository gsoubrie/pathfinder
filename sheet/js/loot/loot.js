"use strict";
/**
 * @class CHARACTER.Loot
 * @extends OBJECT.InterfaceHtml
 */
// One loot entry received from the admin (a dead PNJ / a chest to search):
// the rolled lines, the coins, the roll details, and the per-line taken
// state — the player chooses what he picks up (otherwise he risks the
// encumbrance), the entry is "found" once the search is over.
CHARACTER.Loot = function ( data ) {
    this.init( data );
};
CHARACTER.Loot.prototype = {
    init: function ( data ) {
        data              = data || {};
        this.uuid         = data.uuid || "loot__unknown";
        this.name         = data.name || "";
        this.lines        = [];
        let saved_lines   = data.lines || [];
        for ( let i = 0, _size_i = saved_lines.length; i < _size_i; i++ ) {
            let qty = parseInt( saved_lines[ i ].qty, 10 );
            this.lines.push( {
                "item" : saved_lines[ i ].item || "",
                "qty"  : !isNaN( qty ) && qty > 0 ? qty : 1,
                "taken": !!saved_lines[ i ].taken
            } );
        }
        this.coins        = {};
        for ( let c = 0, _size_c = LOOT.COIN_KEYS.length; c < _size_c; c++ ) {
            let coin_key = LOOT.COIN_KEYS[ c ];
            this.coins[ coin_key ] = parseInt( data.coins && data.coins[ coin_key ], 10 ) || 0;
        }
        this.coins_taken  = !!data.coins_taken;
        this.note         = data.note || "";
        this.rolls        = data.rolls || [];
        this.found        = !!data.found;
    },
    //********************************************  GETTER SETTER  **************************************************//
    getUUID: function () {
        return this.uuid;
    },
    getName: function () {
        return this.name;
    },
    getNote: function () {
        return this.note;
    },
    getLines: function () {
        return this.lines;
    },
    getLine: function ( index ) {
        return this.lines[ index ] || null;
    },
    getCoins: function () {
        return this.coins;
    },
    getRolls: function () {
        return this.rolls;
    },
    isFound: function () {
        return this.found;
    },
    isLineTaken: function ( index ) {
        return !!( this.lines[ index ] && this.lines[ index ].taken );
    },
    isCoinsTaken: function () {
        return this.coins_taken;
    },
    hasCoins: function () {
        for ( let c = 0, _size_c = LOOT.COIN_KEYS.length; c < _size_c; c++ ) {
            if ( this.coins[ LOOT.COIN_KEYS[ c ] ] > 0 ) {
                return true;
            }
        }
        return false;
    },
    // Something left to pick up (a line or the coins)
    hasRemaining: function () {
        if ( this.hasCoins() && !this.coins_taken ) {
            return true;
        }
        for ( let i = 0, _size_i = this.lines.length; i < _size_i; i++ ) {
            if ( !this.lines[ i ].taken ) {
                return true;
            }
        }
        return false;
    },
    //********************************************  DATA   **************************************************//
    takeLine: function ( index ) {
        if ( this.lines[ index ] ) {
            this.lines[ index ].taken = true;
        }
    },
    takeCoins: function () {
        this.coins_taken = true;
    },
    finish: function () {
        this.found = true;
    },
    //********************************************  SAVE   **************************************************//
    getDataToSave: function () {
        return {
            "uuid"        : this.uuid,
            "name"        : this.name,
            "lines"       : this.lines,
            "coins"       : this.coins,
            "coins_taken" : this.coins_taken,
            "note"        : this.note,
            "rolls"       : this.rolls,
            "found"       : this.found
        };
    },
    //********************************************  UPDATE DATA   **************************************************//
    setData: function ( key, value ) {
        switch ( key ) {
            default:
                console.warn( "[IGNORED DATA]", key, value );
        }
    }
};

SERVICE.CLASS.addPrototype( CHARACTER.Loot, OBJECT.InterfaceHtml );
