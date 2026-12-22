"use strict";
/**
 * @class CHARACTER.Effects
 * @extends OBJECT.InterfaceContainerHtml
 */
CHARACTER.Effects = function () {
    this.init();
};
CHARACTER.Effects.prototype = {
    init: function () {
        this.initContents();
    },
    //********************************************  EVENT LISTENER  **************************************************//
    doActionAfter: function ( event_name, params ) {
        switch ( event_name ) {
            case "event__effect__add":
                this.addEffect( params[ "param__effect__name" ], params[ "param__effect__mods" ] );
                return;
            case "event__effect__remove": {
                let effect = this.getContentByUUID( params[ "param__effect__uuid" ] );
                if ( effect ) {
                    this.removeContent( effect.getUUID(), null, true );
                }
                return;
            }
            case "event__effect__toggle": {
                let effect = this.getContentByUUID( params[ "param__effect__uuid" ] );
                if ( effect ) {
                    effect.setIsActive( !effect.isActive() );
                }
                return;
            }
            case "event__effect__edit": {
                let effect = this.getContentByUUID( params[ "param__effect__uuid" ] );
                if ( effect ) {
                    effect.setData( "mods", params[ "param__effect__mods" ] );
                }
                return;
            }
        }
    },
    //********************************************  GETTER SETTER  **************************************************//
    getUUID: function () {
        return "effects";
    },
    getAllEffects: function () {
        let to_return = [];
        for ( let i = 0, _size_i = this.getSize(); i < _size_i; i++ ) {
            to_return.push( this.getContent( i ) );
        }
        return to_return;
    },
    // Sum of the ACTIVE effects on a field, with one contribution per effect
    // (the markers cite them in their tooltip) — consumed by the Combat tab
    // and the CA calculation. A contribution may also carry extra dice
    // (degats) : dice_text aggregates them as "+1d6 +2d4"
    getActiveBonusByField: function ( field_key ) {
        let to_return = { "value": 0, "contributions": [], "dice_text": "" };
        for ( let i = 0, _size_i = this.getSize(); i < _size_i; i++ ) {
            let effect = this.getContent( i );
            if ( !effect.isActive() ) {
                continue;
            }
            let mods = effect.getMods();
            for ( let m = 0, _size_m = mods.length; m < _size_m; m++ ) {
                if ( mods[ m ].field === field_key ) {
                    let dice = mods[ m ].dice || null;
                    to_return[ "value" ] += mods[ m ].value;
                    if ( dice ) {
                        to_return[ "dice_text" ] += ( to_return[ "dice_text" ] ? " " : "" ) + EFFECT.formatDice( dice );
                    }
                    to_return[ "contributions" ].push( { "name": effect.getName(), "value": mods[ m ].value, "dice": dice } );
                }
            }
        }
        return to_return;
    },
    //********************************************  DATA   **************************************************//
    // Same name = same effect : the add is a no-op on a duplicate. The
    // creation leaves the effect INACTIVE (user decision) : it is activated
    // with its toggle, in Ajustements or in Combat
    addEffect: function ( effect_name, mods ) {
        if ( !effect_name || this.getContentByUUID( "effect__" + effect_name ) ) {
            return;
        }
        let effect = new CHARACTER.Effect( effect_name );
        effect.setData( "mods", mods );
        this.add( effect );
    },
    //********************************************  SAVE   **************************************************//
    getDataToSave: function () {
        let to_return      = {};
        to_return[ "effects" ] = [];
        for ( let i = 0, _size_i = this.getSize(); i < _size_i; i++ ) {
            to_return[ "effects" ].push( this.getContent( i ).getDataToSave() );
        }
        return to_return;
    },
    //********************************************  UPDATE DATA   **************************************************//
    updateData: function ( data ) {
        if ( !data ) {
            return;
        }
        for ( let i = 0, _size_i = data.length; i < _size_i; i++ ) {
            let entry = data[ i ];
            if ( !entry || !entry.name || this.getContentByUUID( "effect__" + entry.name ) ) {
                continue;
            }
            let effect = new CHARACTER.Effect( entry.name );
            effect.updateData( entry );
            this.add( effect );
        }
    }
};

SERVICE.CLASS.addPrototype( CHARACTER.Effects, OBJECT.InterfaceContainerHtml );
