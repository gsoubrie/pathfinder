"use strict";
/**
 * @class CHARACTER.HistoricLevelHistory
 * @extends OBJECT.InterfaceContainerHtml
 */
CHARACTER.HistoricLevelHistory = function ( level_name ) {
    this.init( level_name );
};
CHARACTER.HistoricLevelHistory.prototype = {
    init: function ( level_name ) {
        this.level_name     = level_name;
        this.level_skill    = null;
        this.synced_historic = null;
        this.initContents();
    },
    //********************************************  EVENT LISTENER  **************************************************//
    doActionAfter: function ( event_name, params ) {
        switch ( event_name ) {
            case "event__level_up__select_choice": {
                let line = this.getContentByUUID( params[ "param__level_up_skill__uuid" ] );
                if ( line ) {
                    line.setSelectedValue( params[ "param__choice_value" ] );
                }
                return;
            }
            case "event__level_up__toggle_selector": {
                let line = this.getContentByUUID( params[ "param__level_up_skill__uuid" ] );
                if ( line ) {
                    line.doActionAfter( event_name, params );
                }
                return;
            }
            case "event__get__active_feats":
            case "event__get__rank_contributions":
                this.doActionAfterContentChildren( event_name, params );
                return;
        }
    },
    //********************************************  GETTER SETTER  **************************************************//
    getUUID: function () {
        return this.level_name;
    },
    setLinesCountersParent: function ( parent ) {
        for ( let i = 0, _size_i = this.getSize(); i < _size_i; i++ ) {
            this.getContent( i ).setCountersParent( parent );
        }
    },
    //********************************************  DATA   **************************************************//
    // The lines of the historic : one per qualified skill (fixed grant) plus
    // one skill-feat line when the historic proposes gift feats. A change of
    // historic wipes the lines (the positional slot keys overlap), the loaded
    // save staging applies at the first sync only, then the grants validate
    // by default (PF2 : the background grants them) unless the user cleared
    // them — a cleared line stays cleared across the re-syncs
    syncLines: function ( historic_name, is_final_load ) {
        if ( this.synced_historic && this.synced_historic !== historic_name ) {
            for ( let i = this.getSize() - 1; i >= 0; i-- ) {
                let line = this.getContent( i );
                line.getCounter( GS.OBJECT.COUNTER_V2_CONST.TYPE.WARNINGS ).showForParent( false );
                this.removeContent( line.getUUID(), null, true );
            }
        }
        this.synced_historic = historic_name;
        let data    = HISTORICS.getDataByName( historic_name );
        let targets = [];
        let skills  = data && data.skills ? data.skills : [];
        for ( let i = 0, _size_i = skills.length; i < _size_i; i++ ) {
            let value = skills[ i ].qualifier ? skills[ i ].label + " (" + skills[ i ].qualifier + ")" : skills[ i ].label;
            targets.push( {
                "slot_key"     : LEVELUP.HISTORIC_SKILL_KEY + i,
                "type"         : LEVELUP.HISTORIC_SKILL_TYPE,
                "label"        : value,
                "options"      : [ { "name": value } ],
                "default_value": value
            } );
        }
        let gifts = data && data.gift_skill ? data.gift_skill : [];
        if ( gifts.length ) {
            let options = [];
            for ( let g = 0, _size_g = gifts.length; g < _size_g; g++ ) {
                options.push( { "name": gifts[ g ] } );
            }
            targets.push( {
                "slot_key"     : LEVELUP.HISTORIC_FEAT_KEY,
                "type"         : "skill_feat",
                "label"        : LEVELUP.HISTORIC_FEAT_LABEL,
                "options"      : options,
                "default_value": gifts.length === 1 ? gifts[ 0 ] : null
            } );
        }
        // The lines out of the target set leave
        let target_keys = [];
        for ( let t = 0, _size_t = targets.length; t < _size_t; t++ ) {
            target_keys.push( targets[ t ].slot_key );
        }
        for ( let i = this.getSize() - 1; i >= 0; i-- ) {
            let line = this.getContent( i );
            if ( target_keys.indexOf( line.getSlotKey() ) === -1 ) {
                line.getCounter( GS.OBJECT.COUNTER_V2_CONST.TYPE.WARNINGS ).showForParent( false );
                this.removeContent( line.getUUID(), null, true );
            }
        }
        for ( let t = 0, _size_t = targets.length; t < _size_t; t++ ) {
            let spec = targets[ t ];
            let line = this.getContentByUUID( this.level_name + "__" + spec.slot_key );
            if ( !line ) {
                line = this.add( new CHARACTER.LevelUpSkillWithSelect( {
                    "level_name" : this.level_name,
                    "slot_key"   : spec.slot_key,
                    "label"      : spec.label,
                    "type"       : spec.type,
                    "ability_key": spec.slot_key,
                    "options"    : spec.options,
                    "level_skill": this.level_skill
                } ) );
                // The loaded staging wins when it carries the slot, otherwise
                // the fixed grant validates by default
                if ( this.level_skill && this.level_skill[ spec.slot_key ] !== undefined ) {
                    line.setSelectedValue( this.level_skill[ spec.slot_key ] || null, true );
                }
                else {
                    line.setSelectedValue( spec.default_value );
                }
            }
            else {
                if ( this.level_skill && this.level_skill[ spec.slot_key ] !== undefined ) {
                    line.setSelectedValue( this.level_skill[ spec.slot_key ] || null, true );
                }
                line.setOptions( spec.options );
            }
        }
        // Le staging du save n'est consomme que par la synchro finale (apres
        // toutes les cles du document, ordre Firestore indifferent)
        if ( is_final_load ) {
            this.level_skill = null;
        }
    },
    //********************************************  SAVE   **************************************************//
    getDataToSave: function () {
        let to_return              = {};
        to_return[ "level_name" ]  = this.level_name;
        to_return[ "level_skill" ] = {};
        for ( let i = 0, _size_i = this.getSize(); i < _size_i; i++ ) {
            to_return[ "level_skill" ][ this.getContent( i ).getSlotKey() ] = this.getContent( i ).getDataToSave();
        }
        return to_return;
    },
    //********************************************  UPDATE DATA   **************************************************//
    setData: function ( key, value ) {
        switch ( key ) {
            case "level_name":
                this.level_name = value;
                break;
            case "level_skill":
                this.level_skill = value;
                break;
            default:
                console.warn( "[IGNORED DATA]", key, value );
        }
    },
    //********************************************  HTML   **************************************************//
    computeHtml: function ( historic_name ) {
        this.dom_element = SERVICE.DOM.createElement( "div", {
            class                    : "level-up-block historic-up-block",
            "data-historic-level-name": this.level_name
        } );
        let title = SERVICE.DOM.addElementTo(
            SERVICE.DOM.createElement( "div", { class: "level-up-block-title" } ),
            this.dom_element
        );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "level-up-block-level-num" }, "Historique : " + historic_name + " (" + this.level_name + ")" ), title );
        for ( let i = 0, _size_i = this.getSize(); i < _size_i; i++ ) {
            let line = this.getContent( i );
            line.computeHtml();
            SERVICE.DOM.addElementTo( line.getDomElement(), this.dom_element );
        }
    }
};

SERVICE.CLASS.addPrototype( CHARACTER.HistoricLevelHistory, OBJECT.InterfaceContainerHtml );
