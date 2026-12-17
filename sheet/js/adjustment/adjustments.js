"use strict";
/**
 * @class CHARACTER.Adjustments
 * @extends OBJECT.InterfaceContainerHtml
 */
CHARACTER.Adjustments = function () {
    this.init();
};
CHARACTER.Adjustments.prototype = {
    init: function () {
        this.initContents();
    },
    //********************************************  EVENT LISTENER  **************************************************//
    doActionAfter: function ( event_name, params ) {
        switch ( event_name ) {
            case "event__adjustment__add":
                this.addAdjustment( params[ "param__adjustment__kind" ], params[ "param__adjustment__value" ], params[ "param__adjustment__explanation" ], params[ "param__adjustment__level" ] );
                return;
            case "event__adjustment__remove": {
                let adjustment = this.getContentByUUID( params[ "param__adjustment__kind" ] + "__" + params[ "param__adjustment__value" ] );
                if ( adjustment ) {
                    this.removeContent( adjustment.getUUID(), null, true );
                }
                return;
            }
            case "event__adjustment__edit_explanation": {
                let adjustment = this.getContentByUUID( params[ "param__adjustment__kind" ] + "__" + params[ "param__adjustment__value" ] );
                if ( adjustment ) {
                    adjustment.setData( "explanation", params[ "param__adjustment__explanation" ] );
                }
                return;
            }
            case "event__adjustment__edit_level": {
                let adjustment = this.getContentByUUID( params[ "param__adjustment__kind" ] + "__" + params[ "param__adjustment__value" ] );
                if ( adjustment ) {
                    adjustment.setData( "level", params[ "param__adjustment__level" ] );
                }
                return;
            }
            case "event__get__rank_contributions": {
                let _character      = params[ "param__current_character__object" ] || null;
                let mastery_entries = this.getEntriesByKind( "mastery", _character );
                for ( let i = 0, _size_i = mastery_entries.length; i < _size_i; i++ ) {
                    let contribution = mastery_entries[ i ].getRankContribution();
                    if ( contribution ) {
                        params[ "param__rank_contributions" ].push( contribution );
                    }
                }
                return;
            }
            // The manual deity of the adjustments ALWAYS wins over the
            // class line of the Progression (routed before, overwritten here)
            case "event__get__deity_choice": {
                let deity_entries = this.getEntriesByKind( "deity", params[ "param__current_character__object" ] || null );
                if ( deity_entries.length ) {
                    let deity_data = OBJECT.getDeityInformation( deity_entries[ 0 ].value );
                    params[ "param__deity_choice" ] = {
                        "name": deity_entries[ 0 ].value,
                        "uuid": deity_data ? deity_data.id : null
                    };
                }
                return;
            }
        }
    },
    //********************************************  GETTER SETTER  **************************************************//
    getUUID: function () {
        return "adjustments";
    },
    // Les entrées d'un kind — quand le personnage est fourni, seules les
    // entrées ACTIVES à son niveau courant sont retenues (seuil de
    // déclenchement, défaut 1) : c'est LE filtre central, tous les
    // consommateurs passent par là
    getEntriesByKind: function ( kind, character ) {
        let to_return = [];
        for ( let i = 0, _size_i = this.getSize(); i < _size_i; i++ ) {
            let entry = this.getContent( i );
            if ( entry.getKind() !== kind ) {
                continue;
            }
            if ( character && !entry.isActiveAtLevel( character.getLevel() ) ) {
                continue;
            }
            to_return.push( entry );
        }
        return to_return;
    },
    // The display zones consume values, the tab consumes entries
    getValuesByKind: function ( kind, character ) {
        let to_return = [];
        let entries   = this.getEntriesByKind( kind, character );
        for ( let i = 0, _size_i = entries.length; i < _size_i; i++ ) {
            to_return.push( entries[ i ].value );
        }
        return to_return;
    },
    // Sum of the manual skill bonuses (kind "skill_bonus") on a mastery
    // slot, with their sources for the tooltip (column "Bonus" of the
    // Progression table — display only, the roll stays brut)
    getBonusBySlot: function ( slot, character ) {
        let to_return = { "value": 0, "sources": [] };
        let entries   = this.getEntriesByKind( "skill_bonus", character );
        for ( let i = 0, _size_i = entries.length; i < _size_i; i++ ) {
            let contribution = entries[ i ].getBonusContribution();
            if ( contribution && contribution.slot === slot ) {
                to_return[ "value" ] += contribution.bonus;
                if ( contribution.source ) {
                    to_return[ "sources" ].push( contribution.source );
                }
            }
        }
        return to_return;
    },
    //********************************************  DATA   **************************************************//
    addAdjustment: function ( kind, value, explanation, level ) {
        if ( !value || this.getContentByUUID( kind + "__" + value ) ) {
            return;
        }
        this.add( new CHARACTER.Adjustment( kind, value, explanation, level ) );
    },
    //********************************************  SAVE   **************************************************//
    getDataToSave: function () {
        let to_return              = {};
        to_return[ "adjustments" ] = [];
        for ( let i = 0, _size_i = this.getSize(); i < _size_i; i++ ) {
            to_return[ "adjustments" ].push( this.getContent( i ).getDataToSave() );
        }
        return to_return;
    },
    //********************************************  UPDATE DATA   **************************************************//
    updateData: function ( data ) {
        if ( !data ) {
            return;
        }
        for ( let i = 0, _size_i = data.length; i < _size_i; i++ ) {
            this.addAdjustment( data[ i ][ "kind" ], data[ i ][ "value" ], data[ i ][ "explanation" ], data[ i ][ "level" ] );
        }
    }
};

SERVICE.CLASS.addPrototype( CHARACTER.Adjustments, OBJECT.InterfaceContainerHtml );
