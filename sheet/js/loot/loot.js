"use strict";
/**
 * @class CHARACTER.Loot
 * @extends OBJECT.InterfaceHtml
 */
// One loot entry received from the admin (a dead PNJ / a chest to search):
// the rolled lines, the coins, the roll details, and the per-line REMAINING
// quantity (a line can be picked partially — "Prendre ½" — it is "taken"
// only at 0 remaining). In a group the taken state is shared through the
// loot_claims Firestore doc (this.claims, read via event__loot__claims).
CHARACTER.Loot = function ( data ) {
    this.init( data );
};
CHARACTER.Loot.prototype = {
    init: function ( data ) {
        data              = data || {};
        this.uuid         = data.uuid || "loot__unknown";
        this.name         = data.name || "";
        this.display_name = data.display_name || "";
        this.lines        = [];
        let saved_lines   = data.lines || [];
        for ( let i = 0, _size_i = saved_lines.length; i < _size_i; i++ ) {
            let qty       = parseInt( saved_lines[ i ].qty, 10 );
            let qty_total = parseInt( saved_lines[ i ].qty_total, 10 );
            if ( isNaN( qty ) || qty < 0 ) {
                qty = 1;
            }
            if ( isNaN( qty_total ) || qty_total < qty ) {
                qty_total = qty;
            }
            // old saves: taken=true meant the whole line was taken
            if ( saved_lines[ i ].taken ) {
                qty = 0;
            }
            // kind posé à l'envoi (LOOT.correlateLine) ; les vieux saves sans
            // kind le résolvent ici via la base (même repli qu'à la prise)
            this.lines.push( { "item": saved_lines[ i ].item || "", "qty": qty, "qty_total": qty_total, "unidentified": LOOT.effectiveUnidentified( saved_lines[ i ].item, saved_lines[ i ].unidentified ), "kind": saved_lines[ i ].kind || LOOT.getKindOfName( saved_lines[ i ].item || "" ), "stuff": saved_lines[ i ].stuff || null, "price": saved_lines[ i ].price || "" } );
        }
        this.coins       = {};
        this.coins_total = {};
        for ( let c = 0, _size_c = LOOT.COIN_KEYS.length; c < _size_c; c++ ) {
            let coin_key = LOOT.COIN_KEYS[ c ];
            let source   = data.coins_total || data.coins || {};
            let total    = parseInt( source[ coin_key ], 10 ) || 0;
            // old saves: coins = total, coins_taken = all taken
            let remaining = data.coins_total ? ( parseInt( data.coins && data.coins[ coin_key ], 10 ) || 0 )
                                              : ( data.coins_taken ? 0 : total );
            this.coins_total[ coin_key ] = total;
            this.coins[ coin_key ]       = remaining;
        }
        this.note         = data.note || "";
        // Traits de loot (« onirique »…) posés AU TIRAGE (« Générer un lot ») :
        // disent dans quel espace part le loot à la prise. Compat vieux saves :
        // un champ destination seul devient un trait unique
        this.traits       = Array.isArray( data.traits ) ? data.traits.slice()
                          : ( data.destination ? [ data.destination ] : [] );
        // Provenance posée à l'envoi (champ commentaire du drop admin),
        // sinon le nom de l'entrée sert de provenance à la prise
        this.comment      = data.comment || "";
        this.rolls        = data.rolls || [];
        this.found        = !!data.found;   // old saves only: read, no UI anymore
        this.claims       = null;           // loot_claims doc, null = not read yet
    },
    //********************************************  GETTER SETTER  **************************************************//
    getUUID: function () {
        return this.uuid;
    },
    getName: function () {
        return this.name;
    },
    getDisplayName: function () {
        return this.display_name || this.name;
    },
    getProvenance: function () {
        return this.display_name || this.comment || this.name;
    },
    getNote: function () {
        return this.note;
    },
    getComment: function () {
        return this.comment;
    },
    // Traits of the entry (« onirique »…) : [] = normal inventory
    getTraits: function () {
        return this.traits.slice();
    },
    // Compat : premier trait mappé sur une location, "" = normal inventory
    getDestination: function () {
        return LOOT.firstMappedTrait( this.traits );
    },
    // The stuff location the traits map to, null = sac à dos / bourse
    getDestinationLocation: function () {
        return LOOT.traitsLocation( this.traits );
    },
    getLines: function () {
        return this.lines;
    },
    getLine: function ( index ) {
        return this.lines[ index ] || null;
    },
    // Kind résolu dans STUFFS à l'envoi (LOOT.correlateLine) ; résolu à la
    // relecture pour les vieux saves sans kind
    getLineKind: function ( index ) {
        let line = this.lines[ index ];
        return line ? line.kind : null;
    },
    // Données complètes de l'objet transféré (don « Donner à… », champ
    // "stuff" posé à l'envoi) — reprises telles quelles à la prise ; null
    // pour un loot classique (reconstruit depuis le nom de l'objet)
    getLineStuff: function ( index ) {
        let line = this.lines[ index ];
        return line && line.stuff ? line.stuff : null;
    },
    // Remaining (still pickable) quantity of a line
    getLineRemaining: function ( index ) {
        return this.lines[ index ] ? this.lines[ index ].qty : 0;
    },
    getLineTotal: function ( index ) {
        return this.lines[ index ] ? this.lines[ index ].qty_total : 0;
    },
    // The line was sent unidentified (« ! » prefix, « À identifier » chip)
    isLineUnidentified: function ( index ) {
        return this.lines[ index ] ? !!this.lines[ index ].unidentified : false;
    },
    // Remaining coins (still pickable)
    getCoins: function () {
        return this.coins;
    },
    getCoinsTotal: function () {
        return this.coins_total;
    },
    getRolls: function () {
        return this.rolls;
    },
    isFound: function () {
        return this.found;
    },
    // A line is "taken" when nothing remains on it
    isLineTaken: function ( index ) {
        return this.getLineRemaining( index ) <= 0;
    },
    isCoinsTaken: function () {
        for ( let c = 0, _size_c = LOOT.COIN_KEYS.length; c < _size_c; c++ ) {
            if ( this.coins[ LOOT.COIN_KEYS[ c ] ] > 0 ) {
                return false;
            }
        }
        return true;
    },
    hasCoins: function () {
        return !this.isCoinsTaken();
    },
    // The entry carried coins at all (even if all taken) — drives the display
    hasCoinsTotal: function () {
        for ( let c = 0, _size_c = LOOT.COIN_KEYS.length; c < _size_c; c++ ) {
            if ( ( this.coins_total[ LOOT.COIN_KEYS[ c ] ] || 0 ) > 0 ) {
                return true;
            }
        }
        return false;
    },
    // Something left to pick up (a line or the coins)
    hasRemaining: function () {
        if ( this.hasCoins() ) {
            return true;
        }
        for ( let i = 0, _size_i = this.lines.length; i < _size_i; i++ ) {
            if ( this.lines[ i ].qty > 0 ) {
                return true;
            }
        }
        return false;
    },
    //********************************************  SHARED CLAIMS  **************************************************//
    setClaims: function ( claims_doc ) {
        this.claims = claims_doc;
    },
    getClaims: function () {
        return this.claims;
    },
    // Number of characters the loot was sent to (recipients field of the
    // claims doc, set by the admin at send time) — drives the single "1/N"
    // share shortcut (0 = unknown / solo send)
    getRecipients: function () {
        return this.claims && this.claims.recipients ? parseInt( this.claims.recipients, 10 ) : 0;
    },
    // Names of the members who claimed a line ("coins" for the money)
    getClaimants: function ( line_key ) {
        return LOOT.claimNames( this.claims, line_key );
    },
    // Remaining as DISPLAYED: the local remaining capped by the remote claims
    // (in a group the claims doc is the shared truth of who took what)
    getDisplayRemaining: function ( index ) {
        let local  = this.getLineRemaining( index );
        let remote = LOOT.claimsRemaining( this.claims, String( index ) );
        return remote === null ? local : Math.min( local, Math.max( 0, remote ) );
    },
    getDisplayCoins: function () {
        let to_return = {};
        let remote    = LOOT.claimsRemaining( this.claims, "coins" );
        for ( let c = 0, _size_c = LOOT.COIN_KEYS.length; c < _size_c; c++ ) {
            let coin_key   = LOOT.COIN_KEYS[ c ];
            let local      = this.coins[ coin_key ];
            to_return[ coin_key ] = remote === null ? local : Math.min( local, Math.max( 0, remote[ coin_key ] ) );
        }
        return to_return;
    },
    //********************************************  DATA   **************************************************//
    // Partial take: the line keeps what was not picked
    takeLine: function ( index, qty ) {
        if ( this.lines[ index ] ) {
            this.lines[ index ].qty = Math.max( 0, this.lines[ index ].qty - ( parseInt( qty, 10 ) || 0 ) );
        }
    },
    takeCoins: function ( amount_map ) {
        for ( let c = 0, _size_c = LOOT.COIN_KEYS.length; c < _size_c; c++ ) {
            let coin_key = LOOT.COIN_KEYS[ c ];
            this.coins[ coin_key ] = Math.max( 0, this.coins[ coin_key ] - ( parseInt( amount_map && amount_map[ coin_key ], 10 ) || 0 ) );
        }
    },
    finish: function () {
        this.found = true;
    },
    //********************************************  SAVE   **************************************************//
    getDataToSave: function () {
        return {
            "uuid"         : this.uuid,
            "name"         : this.name,
            "display_name" : this.display_name,
            "lines"        : this.lines,
            "coins"        : this.coins,
            "coins_total"  : this.coins_total,
            "note"         : this.note,
            "comment"      : this.comment,
            "rolls"        : this.rolls,
            "found"        : this.found,
            "traits"       : this.traits.slice(),
            "destination"  : this.getDestination()   // compat anciens lecteurs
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
