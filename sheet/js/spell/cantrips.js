"use strict";

/**
 * @class CHARACTER.Cantrips
 * @extends OBJECT.InterfaceHtml
 */
// The ACTIVE cantrips of the character : chosen among the repertoire's
// cantrips with a toggle (same switch as the Progression lines), at most
// the cantrip slots of the class grid (5 for a full caster). The active
// ones are the ones listed in the Combat tab — cantrips are cast at will,
// they never carry a spend button there.
CHARACTER.Cantrips = function () {
    this.init();
};
CHARACTER.Cantrips.prototype = {
    init: function () {
        this.active = [];
    },
    //********************************************  EVENT LISTENER  **************************************************//
    doActionAfter: function ( event_name, params ) {
        switch ( event_name ) {
            case "event__cantrip__toggle":
                this.toggle( params[ "param__cantrip__value" ], params[ "param__cantrip__max" ] );
                return;
        }
    },
    //********************************************  GETTER SETTER  **************************************************//
    getUUID: function () {
        return "cantrips";
    },
    getKey: function () {
        return "cantrips";
    },
    getActive: function () {
        return this.active.slice();
    },
    isActive: function ( name ) {
        return this.active.indexOf( name ) !== -1;
    },
    getSize: function () {
        return this.active.length;
    },
    // The max rides with the event (the caller knows the class grid) : a
    // toggle beyond the max is refused
    toggle: function ( name, max ) {
        if ( !name ) {
            return;
        }
        let index = this.active.indexOf( name );
        if ( index !== -1 ) {
            this.active.splice( index, 1 );
            return;
        }
        if ( this.active.length >= max ) {
            return;
        }
        this.active.push( name );
    },
    // The cantrip slots of the class grid (0 for a non-caster) plus the
    // "extra_cantrip" adjustments of the Ajustements tab (one more cantrip
    // to choose per day)
    getMax: function ( character_object ) {
        let slots_data = character_object.getSpellSlots().getSlotsData( character_object );
        let max        = slots_data ? slots_data.cantrips.count : 0;
        let extras     = character_object.getAdjustments().getValuesByKind( "extra_cantrip", character_object );
        for ( let i = 0, _size_i = extras.length; i < _size_i; i++ ) {
            max += parseInt( extras[ i ], 10 ) || 0;
        }
        return max;
    },
    //********************************************  SAVE   **************************************************//
    getDataToSave: function () {
        return { "cantrips": this.active.slice() };
    },
    //********************************************  UPDATE DATA   **************************************************//
    updateData: function ( data ) {
        this.active = [];
        if ( !data ) {
            return;
        }
        for ( let i = 0, _size_i = data.length; i < _size_i; i++ ) {
            if ( data[ i ] && this.active.indexOf( data[ i ] ) === -1 ) {
                this.active.push( data[ i ] );
            }
        }
    }
};

SERVICE.CLASS.addPrototype( CHARACTER.Cantrips, OBJECT.InterfaceHtml );
