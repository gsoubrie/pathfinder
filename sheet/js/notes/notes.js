"use strict";
/**
 * @class CHARACTER.Notes
 * @extends OBJECT.InterfaceContainerHtml
 */
CHARACTER.Notes = function () {
    this.init();
};
CHARACTER.Notes.prototype = {
    init: function () {
        this.initContents();
    },
    //********************************************  EVENT LISTENER  **************************************************//
    doActionAfter: function ( event_name, params ) {
        switch ( event_name ) {
            case "event__note__add":
                this.addNote( params[ "param__note__category" ], params[ "param__note__title" ], params[ "param__note__text" ] );
                return;
            case "event__note__remove": {
                this.removeContent( params[ "param__note__uuid" ], null, true );
                return;
            }
            case "event__note__edit": {
                let note_uuid = params[ "param__note__uuid" ];
                let note      = this.getContentByUUID( note_uuid );
                if ( !note ) {
                    return;
                }
                let new_category = params[ "param__note__category" ];
                let new_title    = params[ "param__note__title" ];
                let new_text     = params[ "param__note__text" ];
                // The uuid derives from the identity : when the category or
                // the title moves, the entry is replaced (remove + add), the
                // in-place update only covers the text
                if ( new_category + "__" + new_title === note_uuid ) {
                    note.setData( "text", new_text );
                }
                else {
                    this.removeContent( note_uuid, null, true );
                    this.addNote( new_category, new_title, new_text );
                }
                return;
            }
        }
    },
    //********************************************  GETTER SETTER  **************************************************//
    getUUID: function () {
        return "notes";
    },
    // The categories in order of appearance (the first entry of a category
    // creates its section)
    getCategories: function () {
        let to_return = [];
        for ( let i = 0, _size_i = this.getSize(); i < _size_i; i++ ) {
            let category = this.getContent( i ).getCategory();
            if ( to_return.indexOf( category ) === -1 ) {
                to_return.push( category );
            }
        }
        return to_return;
    },
    getEntriesByCategory: function ( category ) {
        let to_return = [];
        for ( let i = 0, _size_i = this.getSize(); i < _size_i; i++ ) {
            if ( this.getContent( i ).getCategory() === category ) {
                to_return.push( this.getContent( i ) );
            }
        }
        return to_return;
    },
    //********************************************  DATA   **************************************************//
    addNote: function ( category, title, text ) {
        category = ( category || "" ).trim();
        title    = ( title || "" ).trim();
        if ( !category || !title || this.getContentByUUID( category + "__" + title ) ) {
            return;
        }
        this.add( new CHARACTER.Note( category, title, text ) );
    },
    //********************************************  SAVE   **************************************************//
    getDataToSave: function () {
        let to_return  = {};
        to_return[ "notes" ] = [];
        for ( let i = 0, _size_i = this.getSize(); i < _size_i; i++ ) {
            to_return[ "notes" ].push( this.getContent( i ).getDataToSave() );
        }
        return to_return;
    },
    //********************************************  UPDATE DATA   **************************************************//
    updateData: function ( data ) {
        if ( !data ) {
            return;
        }
        for ( let i = 0, _size_i = data.length; i < _size_i; i++ ) {
            this.addNote( data[ i ][ "category" ], data[ i ][ "title" ], data[ i ][ "text" ] );
        }
    },
    //********************************************  RECHARGE DISTANTE  **************************************************//
    // Remplace toutes les notes par celles lues sur Firestore (bouton 🔄 de
    // la fenêtre) : les notes locales non sauvegardées sont écrasées
    reloadFromData: function ( data ) {
        // removeAllContentFromIndex (pas resetContents) : Note n'a pas de
        // remove(), removeContent est appelé ailleurs avec avoid_revert_content
        this.removeAllContentFromIndex( 0 );
        this.updateData( data );
    }
};

SERVICE.CLASS.addPrototype( CHARACTER.Notes, OBJECT.InterfaceContainerHtml );
