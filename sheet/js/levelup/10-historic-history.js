"use strict";
/**
 * @class CHARACTER.HistoricHistory
 * @extends OBJECT.InterfaceContainerHtml
 */
CHARACTER.HistoricHistory = function () {
    this.init();
};
CHARACTER.HistoricHistory.prototype = {
    init: function () {
        this.initContents();
    },
    //********************************************  EVENT LISTENER  **************************************************//
    doActionAfter: function ( event_name, params ) {
        switch ( event_name ) {
            case "event__level_up__sync_lines":
                this.sync( params[ "param__current_character__object" ], !!params[ "param__level_up__final_load" ] );
                return;
        }
        // The choice events (select_choice, toggle_selector) fall through to
        // the entries broadcast: the uuid owner acts, the others ignore it
        OBJECT.InterfaceContainer.prototype.doActionAfter.call( this, event_name, params );
    },
    //********************************************  GETTER SETTER  **************************************************//
    getUUID: function () {
        return "historic_history";
    },
    // The languages chosen on the historic language lines (fixed or pick),
    // read by the ancestry info zone of the General window
    getSelectedLanguages: function () {
        let to_return = [];
        for ( let i = 0, _size_i = this.getSize(); i < _size_i; i++ ) {
            let entry = this.getContent( i );
            for ( let l = 0, _size_l = entry.getSize(); l < _size_l; l++ ) {
                let line = entry.getContent( l );
                if ( line.getSlotKey().indexOf( LEVELUP.ADDITIONAL_LANGUAGE_KEY ) !== 0 ) {
                    continue;
                }
                if ( line.getSelectedValue() ) {
                    to_return.push( line.getSelectedValue() );
                }
            }
        }
        return to_return;
    },
    //********************************************  DATA   **************************************************//
    // The historic grants (qualified skills, skill feat) belong to character
    // level 1: a single entry exists while a historic is set. The entry
    // persists: the chosen values are save keys, only the options follow the
    // current historic
    sync: function ( character_object, is_final_load ) {
        let historic_name = character_object.getHistoric() ? character_object.getHistoric().getValue() : null;
        let target_levels = historic_name ? [ "1" ] : [];
        for ( let i = 0, _size_i = target_levels.length; i < _size_i; i++ ) {
            let entry = this.getContentByUUID( target_levels[ i ] );
            if ( !entry ) {
                entry = this.add( new CHARACTER.HistoricLevelHistory( target_levels[ i ] ) );
            }
            entry.syncLines( historic_name, is_final_load );
        }
        for ( let i = this.getSize() - 1; i >= 0; i-- ) {
            let entry = this.getContent( i );
            if ( target_levels.indexOf( entry.getUUID() ) !== -1 ) {
                continue;
            }
            // The lines die with their entry: their counters stop contributing before the removal
            for ( let l = 0, _size_l = entry.getSize(); l < _size_l; l++ ) {
                entry.getContent( l ).getCounter( GS.OBJECT.COUNTER_V2_CONST.TYPE.WARNINGS ).showForParent( false );
            }
            this.removeContent( entry.getUUID(), null, true );
        }
    },
    //********************************************  SAVE   **************************************************//
    getDataToSave: function () {
        let to_return                   = {};
        to_return[ "historic_history" ] = [];
        for ( let i = 0, _size_i = this.getSize(); i < _size_i; i++ ) {
            to_return[ "historic_history" ].push( this.getContent( i ).getDataToSave() );
        }
        return to_return;
    },
    //********************************************  UPDATE DATA   **************************************************//
    updateData: function ( data ) {
        if ( !data ) {
            return;
        }
        for ( let i = 0, _size_i = data.length; i < _size_i; i++ ) {
            let current = this.getContentByUUID( data[ i ][ "level_name" ] );
            if ( !current ) {
                current = this.add( new CHARACTER.HistoricLevelHistory( data[ i ][ "level_name" ] ) );
            }
            current.updateData( data[ i ] );
        }
    }
};

SERVICE.CLASS.addPrototype( CHARACTER.HistoricHistory, OBJECT.InterfaceContainerHtml );
