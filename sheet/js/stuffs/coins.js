"use strict";
/**
 * @class CHARACTER.Coins
 * @extends CHARACTER.ComponentInterface
 */
CHARACTER.Coins = function () {
    this.init();
};

CHARACTER.Coins.prototype = {
    init: function () {
        // The wallet rides the SAME locations as the inventory : each
        // location owns its { pp, po, pa, pc } amounts (zeroed at start)
        this.amounts = {};
        for ( let l = 0, _size_l = STUFF.COINS_LOCATIONS.length; l < _size_l; l++ ) {
            this.amounts[ STUFF.COINS_LOCATIONS[ l ].key ] = this._zeroCoins();
        }
        // The journal : append-only operation lines { timestamp, location,
        // coins: { pp, po, pa, pc } signed, label } — a line applies its
        // delta to its location ONCE, at creation (the balances are saved
        // data, never replayed from the journal, same contract as the
        // health history)
        this.journal           = [];
        this.last_timestamp    = 0;
        // Transient (never saved) : the moved map of the last operation,
        // null when it moved nothing — the window reads it to feed the
        // user back when an operation is impossible ; last_operation_error
        // carries the specific refusal message (dream world rule, …)
        this.last_operation_moved = null;
        this.last_operation_error = null;
    },

    _zeroCoins: function () {
        let to_return = {};
        for ( let c = 0, _size_c = STUFF.COINS.length; c < _size_c; c++ ) {
            to_return[ STUFF.COINS[ c ].key ] = 0;
        }
        return to_return;
    },

    //********************************************  EVENT LISTENER  **************************************************//
    doActionAfter: function ( event_name, params ) {
        switch ( event_name ) {
            // An operation lands : internal (equipped -> backpack) or with
            // the outside (gain : outside -> equipped, expense : equipped ->
            // outside). It is recorded in the journal AND its delta applies
            // to the balance(s) — a balance never goes below zero
            case "event__coins__operation": {
                let coins = {};
                for ( let c = 0, _size_c = STUFF.COINS.length; c < _size_c; c++ ) {
                    let coin_key = STUFF.COINS[ c ].key;
                    coins[ coin_key ] = parseInt( params[ "param__coins__" + coin_key ], 10 ) || 0;
                }
                this.applyOperation( params[ "param__coins__from" ], params[ "param__coins__to" ], coins, params[ "param__coins__label" ] || "" );
                return;
            }
            // A journal line is removed : the balances are saved data,
            // never replayed from the journal — the log is only amputated
            case "event__coins_journal__remove_entry":
                this.removeJournalEntry( params[ "param__coins_journal_entry__uuid" ] );
                return;
        }
    },

    //********************************************  GETTER SETTER  **************************************************//
    getKey: function () {
        return "coins";
    },
    getUUID: function () {
        return "coins";
    },

    getAmountsByLocation: function ( location_key ) {
        return this.amounts[ location_key ] || this._zeroCoins();
    },
    getAmount: function ( location_key, coin_key ) {
        let amounts = this.getAmountsByLocation( location_key );
        return amounts[ coin_key ] || 0;
    },
    // The summed coin map of every location (the title total of the zone)
    getTotalCoinsMap: function () {
        let to_return = this._zeroCoins();
        for ( let l = 0, _size_l = STUFF.COINS_LOCATIONS.length; l < _size_l; l++ ) {
            let location_key = STUFF.COINS_LOCATIONS[ l ].key;
            for ( let c = 0, _size_c = STUFF.COINS.length; c < _size_c; c++ ) {
                let coin_key = STUFF.COINS[ c ].key;
                to_return[ coin_key ] += this.amounts[ location_key ][ coin_key ];
            }
        }
        return to_return;
    },
    getJournalEntries: function () {
        return this.journal;
    },
    removeJournalEntry: function ( entry_uuid ) {
        let timestamp = parseInt( entry_uuid, 10 );
        for ( let i = 0, _size_i = this.journal.length; i < _size_i; i++ ) {
            if ( this.journal[ i ].timestamp === timestamp ) {
                this.journal.splice( i, 1 );
                return;
            }
        }
    },
    getLastOperationMoved: function () {
        return this.last_operation_moved;
    },
    getLastOperationError: function () {
        return this.last_operation_error;
    },

    //********************************************  DATA   **************************************************//
    // A coin operation : from -> to, either side may be the outside (gain /
    // expense). When the money LEAVES a character location, the amount is
    // bounded by the TOTAL VALUE of that location ; the payment breaks only
    // the coins it needs (change-making) and the untouched coins keep their
    // denominations : spending 4 po 3 pa 6 pc with 15 po leaves 10 po 6 pa
    // 4 pc, never re-split into 1 pp. A gain from the outside lands as
    // entered. The journal entry rides the character location concerned,
    // signed (negative when the money leaves, positive on a gain)
    applyOperation: function ( from_key, to_key, coins, label ) {
        let outside = STUFF.COIN_OPERATION_OUTSIDE.key;
        this.last_operation_error = null;
        // Dream world rule : the vestibule purse can only be SPENT in that
        // world (towards the outside, against magic items) — never moved to
        // a real location
        if ( from_key === STUFF.DREAM_LOCATION && to_key !== outside && to_key !== STUFF.DREAM_LOCATION ) {
            this.last_operation_moved = null;
            this.last_operation_error = "Refusé : l'argent du Vestibule des songes ne se dépense que dans le monde des songes (contre des objets magiques) — « Vestibule → Extérieur » autorisé.";
            return false;
        }
        let entered = this._zeroCoins();
        for ( let c = 0, _size_c = STUFF.COINS.length; c < _size_c; c++ ) {
            let coin_key = STUFF.COINS[ c ].key;
            entered[ coin_key ] = Math.max( 0, parseInt( coins[ coin_key ], 10 ) || 0 );
        }
        let moved        = entered;
        let from_is_zone = from_key !== outside && this.amounts[ from_key ];
        if ( from_is_zone ) {
            let available_pc = STUFF.coinsToPc( this.amounts[ from_key ] );
            let requested_pc = STUFF.coinsToPc( entered );
            if ( requested_pc <= available_pc ) {
                this._payFromWallet( from_key, requested_pc );
            } else {
                // Clamp on the total value (never below zero) : everything leaves
                moved = STUFF.pcToCoins( available_pc );
                this.amounts[ from_key ] = this._zeroCoins();
            }
        }
        if ( to_key !== outside && this.amounts[ to_key ] ) {
            for ( let c = 0, _size_c = STUFF.COINS.length; c < _size_c; c++ ) {
                let coin_key = STUFF.COINS[ c ].key;
                this.amounts[ to_key ][ coin_key ] += moved[ coin_key ];
            }
        }
        let any_moved = false;
        for ( let c = 0, _size_c = STUFF.COINS.length; c < _size_c; c++ ) {
            if ( moved[ STUFF.COINS[ c ].key ] ) {
                any_moved = true;
            }
        }
        if ( !any_moved ) {
            this.last_operation_moved = null;
            return false;
        }
        this.last_operation_moved = moved;
        let now             = new Date().getTime();
        this.last_timestamp = Math.max( now, this.last_timestamp + 1 );
        let signed          = this._zeroCoins();
        for ( let c = 0, _size_c = STUFF.COINS.length; c < _size_c; c++ ) {
            let coin_key = STUFF.COINS[ c ].key;
            signed[ coin_key ] = ( to_key === outside ? -1 : 1 ) * moved[ coin_key ];
        }
        // Le libellé auto parle comme la zone Argent (« Bourse », pas « Équipé »)
        let from_label    = STUFF.getCoinsLocationLabel( from_key );
        let to_label      = STUFF.getCoinsLocationLabel( to_key );
        let journal_entry = {
            "timestamp": this.last_timestamp,
            "location" : from_key !== outside ? from_key : to_key,
            "coins"    : signed,
            "label"    : label || ( "Opération : " + from_label + " → " + to_label )
        };
        this.journal.push( journal_entry );
        return true;
    },

    // Pay pc_value from a location's wallet : the SMALLEST coins go first
    // (paying 115 pc with 115 pc in stock spends the 115 pc, it does not
    // break a po) ; when the small coins cannot cover the remainder, ONE
    // larger coin is broken and the change comes back in silver/copper only
    // — the merchant never renders gold
    _payFromWallet: function ( location_key, pc_value ) {
        let wallet = this.amounts[ location_key ];
        let reste  = parseInt( pc_value, 10 ) || 0;
        for ( let c = STUFF.COINS.length - 1; c >= 0; c-- ) {
            let coin_key = STUFF.COINS[ c ].key;
            let value    = STUFF.COIN_VALUE_IN_PC[ coin_key ];
            let count    = Math.min( wallet[ coin_key ], Math.floor( reste / value ) );
            wallet[ coin_key ] -= count;
            reste -= count * value;
        }
        while ( reste > 0 ) {
            let broken_key = null;
            for ( let c = STUFF.COINS.length - 1; c >= 0; c-- ) {
                let coin_key = STUFF.COINS[ c ].key;
                if ( wallet[ coin_key ] > 0 ) {
                    broken_key = coin_key;
                    break;
                }
            }
            wallet[ broken_key ] -= 1;
            let change = STUFF.pcToChange( STUFF.COIN_VALUE_IN_PC[ broken_key ] - reste );
            for ( let c = 0, _size_c = STUFF.COINS.length; c < _size_c; c++ ) {
                let coin_key = STUFF.COINS[ c ].key;
                wallet[ coin_key ] += change[ coin_key ];
            }
            reste = 0;
        }
    },

    //********************************************  SAVE   **************************************************//
    getDataToSave: function () {
        return {
            "coins": {
                "amounts": this.amounts,
                "journal": this.journal
            }
        };
    },

    //********************************************  UPDATE DATA   **************************************************//
    updateData: function ( data ) {
        if ( !data ) {
            return;
        }
        if ( data.amounts ) {
            for ( let l = 0, _size_l = STUFF.COINS_LOCATIONS.length; l < _size_l; l++ ) {
                let location_key = STUFF.COINS_LOCATIONS[ l ].key;
                let saved        = data.amounts[ location_key ] || {};
                for ( let c = 0, _size_c = STUFF.COINS.length; c < _size_c; c++ ) {
                    let coin_key = STUFF.COINS[ c ].key;
                    this.amounts[ location_key ][ coin_key ] = parseInt( saved[ coin_key ], 10 ) || 0;
                }
            }
        }
        if ( data.journal ) {
            this.journal        = data.journal;
            this.last_timestamp = 0;
            for ( let i = 0, _size_i = this.journal.length; i < _size_i; i++ ) {
                this.last_timestamp = Math.max( this.last_timestamp, this.journal[ i ].timestamp || 0 );
            }
        }
    }
};

SERVICE.CLASS.addPrototype( CHARACTER.Coins, CHARACTER.ComponentInterface );
