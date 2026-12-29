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
            // Réordonnancement par les flèches ↑/↓ de la fenêtre : elle passe
            // les uuid des deux voisines AFFICHÉES (sous filtre, le voisin
            // visible n'est pas forcément le voisin du conteneur), le
            // conteneur reste le seul propriétaire de l'ordre
            case "event__note__move": {
                this.moveNote( params[ "param__note__uuid" ], params[ "param__note__other_uuid" ] );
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
            // Transfert d'une info serveur vers les notes perso (bouton
            // « → Notes » de l'onglet Notifications) : le flag tombe, la note
            // quitte Notifications et rejoint l'onglet Notes, poussée telle
            // quelle au prochain save
            case "event__note__transfer": {
                let note = this.getContentByUUID( params[ "param__note__uuid" ] );
                if ( !note ) {
                    return;
                }
                note.setData( "from_server", false );
                return;
            }
        }
    },
    //********************************************  GETTER SETTER  **************************************************//
    getUUID: function () {
        return "notes";
    },
    // The categories in order of appearance (the first entry of a category
    // creates its section). Local (personal) notes only : the server-pushed
    // ones live in the Notifications tab
    getCategories: function () {
        let to_return = [];
        for ( let i = 0, _size_i = this.getSize(); i < _size_i; i++ ) {
            let note = this.getContent( i );
            if ( note.isFromServer() || note.isSystem() ) {
                continue;
            }
            if ( to_return.indexOf( note.getCategory() ) === -1 ) {
                to_return.push( note.getCategory() );
            }
        }
        return to_return;
    },
    getEntriesByCategory: function ( category ) {
        let to_return = [];
        for ( let i = 0, _size_i = this.getSize(); i < _size_i; i++ ) {
            let note = this.getContent( i );
            if ( !note.isFromServer() && !note.isSystem() && note.getCategory() === category ) {
                to_return.push( note );
            }
        }
        return to_return;
    },
    // Personal notes (Notes tab) / server-pushed notes (Notifications tab)
    getLocalNotes: function () {
        let to_return = [];
        for ( let i = 0, _size_i = this.getSize(); i < _size_i; i++ ) {
            if ( !this.getContent( i ).isFromServer() && !this.getContent( i ).isSystem() ) {
                to_return.push( this.getContent( i ) );
            }
        }
        return to_return;
    },
    getServerNotes: function () {
        let to_return = [];
        for ( let i = 0, _size_i = this.getSize(); i < _size_i; i++ ) {
            if ( this.getContent( i ).isFromServer() ) {
                to_return.push( this.getContent( i ) );
            }
        }
        return to_return;
    },
    // System notes (pushed by the sheet itself, e.g. long rest) : events
    // section of the Notifications tab, transient (excluded from the save)
    getSystemNotes: function () {
        let to_return = [];
        for ( let i = 0, _size_i = this.getSize(); i < _size_i; i++ ) {
            if ( this.getContent( i ).isSystem() ) {
                to_return.push( this.getContent( i ) );
            }
        }
        return to_return;
    },
    //********************************************  DATA   **************************************************//
    // Échange deux notes dans l'ordre du conteneur (flèches ↑/↓) : les index
    // viennent du mapping, computeMapping réaligne après l'échange
    moveNote: function ( note_uuid, other_uuid ) {
        let note_index  = this.mapping[ note_uuid ];
        let other_index = this.mapping[ other_uuid ];
        let swapped     = this.contents[ note_index ];
        this.contents[ note_index ]  = this.contents[ other_index ];
        this.contents[ other_index ] = swapped;
        this.computeMapping();
    },
    addNote: function ( category, title, text, from_server, system, action ) {
        category = ( category || "" ).trim();
        title    = ( title || "" ).trim();
        if ( !category || !title || this.getContentByUUID( category + "__" + title ) ) {
            return;
        }
        this.add( new CHARACTER.Note( category, title, text, from_server, system, action ) );
    },
    // A system note replaces a previous one with the same title (the uuid
    // derives from category__title) : only the latest event of a kind shows.
    // L'action (si fournie) n'est appliquée qu'au clic sur ✓ (acceptation)
    addSystemNote: function ( title, text, action ) {
        this.removeContent( NOTES.SYSTEM_CATEGORY + "__" + title, null, true );
        this.addNote( NOTES.SYSTEM_CATEGORY, title, text, false, true, action );
    },
    //********************************************  SAVE   **************************************************//
    getDataToSave: function () {
        let to_return  = {};
        to_return[ "notes" ] = [];
        for ( let i = 0, _size_i = this.getSize(); i < _size_i; i++ ) {
            // Les notes système sont transitoires : jamais sauvegardées
            if ( this.getContent( i ).isSystem() ) {
                continue;
            }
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
            this.addNote( data[ i ][ "category" ], data[ i ][ "title" ], data[ i ][ "text" ], data[ i ][ "from_server" ], data[ i ][ "system" ] );
        }
    },
    //********************************************  RECHARGE DISTANTE  **************************************************//
    // Fusionne les notes lues sur Firestore (bouton 🔄 de la fenêtre) avec les
    // notes locales : une note locale dont l'uuid existe côté serveur est
    // remplacée par la version distante (le serveur gagne sur un même uuid),
    // une note locale absente du serveur est conservée telle quelle (note non
    // encore poussée). Retourne les compteurs pour le feedback de la fenêtre.
    reloadFromData: function ( data ) {
        let remote_uuids = {};
        for ( let i = 0, _size_i = data.length; i < _size_i; i++ ) {
            remote_uuids[ data[ i ][ "category" ] + "__" + data[ i ][ "title" ] ] = true;
        }
        let kept_count = 0;
        for ( let i = this.getSize() - 1; i >= 0; i-- ) {
            let note = this.getContent( i );
            if ( remote_uuids[ note.getUUID() ] ) {
                this.removeContent( note.getUUID(), null, true );
            }
            else {
                kept_count++;
            }
        }
        this.updateData( data );
        return { "added": data.length, "kept": kept_count };
    }
};

SERVICE.CLASS.addPrototype( CHARACTER.Notes, OBJECT.InterfaceContainerHtml );
