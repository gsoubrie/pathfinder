"use strict";
/**
 * @class CHARACTER.Loots
 * @extends OBJECT.InterfaceContainerHtml
 */
// The loot entries received from the admin (save key "loot"): each one is a
// corpse/chest to search, the player picks what he takes line by line.
CHARACTER.Loots = function () {
    this.init();
};
CHARACTER.Loots.prototype = {
    init: function () {
        this.initContents();
    },
    //********************************************  GETTER SETTER  **************************************************//
    getUUID: function () {
        return "loots";
    },
    getKey: function () {
        return "loot";
    },
    //********************************************  DATA   **************************************************//
    addLoot: function ( data ) {
        if ( !data || !data.uuid || this.getContentByUUID( data.uuid ) ) {
            return;
        }
        this.add( new CHARACTER.Loot( data ) );
    },
    // The bulk a take of qty units of an item would add: the loot lands in
    // the backpack (full weight, STUFF.CARRIED_LOCATIONS), the coins weigh
    // nothing
    getTakeBulk: function ( item, qty ) {
        return Math.round( STUFFS.parseBulk( item ) * qty * 10 ) / 10;
    },
    // "Tout nettoyer" : drop every received loot entry
    removeAllLoot: function () {
        this.removeAllContentFromIndex( 0 );
    },
    //********************************************  SAVE   **************************************************//
    getDataToSave: function () {
        let to_return  = {};
        to_return[ "loot" ] = [];
        for ( let i = 0, _size_i = this.getSize(); i < _size_i; i++ ) {
            to_return[ "loot" ].push( this.getContent( i ).getDataToSave() );
        }
        return to_return;
    },
    //********************************************  UPDATE DATA   **************************************************//
    updateData: function ( data ) {
        if ( !data ) {
            return;
        }
        for ( let i = 0, _size_i = data.length; i < _size_i; i++ ) {
            this.addLoot( data[ i ] );
        }
    },
    //********************************************  RECHARGE DISTANTE  **************************************************//
    // Same merge as the notes: a local entry whose uuid exists on the server
    // is replaced by the remote version, a local entry absent from the server
    // is kept as-is (not pushed yet). Returns the counters for the feedback.
    reloadFromData: function ( data ) {
        let remote_uuids = {};
        for ( let i = 0, _size_i = data.length; i < _size_i; i++ ) {
            remote_uuids[ data[ i ][ "uuid" ] ] = true;
        }
        let kept_count = 0;
        for ( let i = this.getSize() - 1; i >= 0; i-- ) {
            let entry = this.getContent( i );
            if ( remote_uuids[ entry.getUUID() ] ) {
                this.removeContent( entry.getUUID(), null, true );
            }
            else {
                kept_count++;
            }
        }
        this.updateData( data );
        return { "added": data.length, "kept": kept_count };
    }
};

// The kind of a loot line name: the dataset entry when the name matches one
// (its classifier), "other" for a free-named item
LOOT.getKindOfName = function ( name ) {
    let entry = STUFFS.getByName( name );
    return STUFFS.getKindKeyOfData( entry );
};

SERVICE.CLASS.addPrototype( CHARACTER.Loots, OBJECT.InterfaceContainerHtml );
