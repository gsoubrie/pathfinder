"use strict";

// ─────────────────────────────────────────────────────────────────────────────
// CHARACTER.NotesWindow
// Onglet "Notes" (dernier de la navigation) : informations libres du
// personnage (rencontres, lieux, quêtes...), une section par catégorie
// saisie librement à l'ajout (la première entrée d'une catégorie crée sa
// section, dans l'ordre d'apparition). Ligne d'ajout en tête (catégorie +
// titre + texte + Valider), chaque entrée porte son titre, son texte et sa
// roue crantée (popup d'édition, comme l'Équipement) + sa croix de retrait.
// ─────────────────────────────────────────────────────────────────────────────
/**
 * @class CHARACTER.NotesWindow
 * @extends WINDOW_V2.ElementFromData
 */
CHARACTER.NotesWindow = function ( parent_name ) {
    this.initSpecific( CHARACTER.NotesWindow.NAME, parent_name, "Notes" );
};
CHARACTER.NotesWindow.prototype = {
    initSpecific: WINDOW_V2.ElementFromData.initSpecific,

    //********************************************  EVENT LISTENER  **************************************************//
    doActionAfter: function ( event_name, params ) {
        switch ( event_name ) {
            case "event__note__add":
            case "event__note__remove":
            case "event__note__edit":
                this._refreshContent();
                break;
            // Le contenu se recalcule à l'activation de l'onglet, toujours
            // sur l'état frais du personnage
            case "click_on__window_navigation__done":
                if ( this.name === params[ "window_name" ] ) {
                    this._refreshContent();
                }
                break;
            // The add row reads its own inputs at the click, then passes the
            // plate to the character : no value ever travels inline
            case "event__note__commit": {
                this._commitAddRow();
                return;
            }
        }
        WINDOW_V2.Element.prototype.doActionAfter.call( this, event_name, params );
    },

    //********************************************  HTML   **************************************************//
    computeHtmlWithData: function ( character_object ) {
        this.content_dom_element_target = SERVICE.DOM.createElement( "div", { class: "notes-window" } );
        SERVICE.DOM.addElementToAfterEmpty( this.content_dom_element_target, this.dom_element_target );
        this._buildContent();
    },

    _refreshContent: function () {
        SERVICE.DOM.empty( this.content_dom_element_target );
        this._buildContent();
    },

    _buildContent: function () {
        let notes = CONTROLLER.Character.current_character.getNotes();
        this._buildAddRow( this.content_dom_element_target );
        let categories = notes.getCategories();
        for ( let c = 0, _size_c = categories.length; c < _size_c; c++ ) {
            let section = SERVICE.DOM.addElementTo(
                SERVICE.DOM.createElement( "div", { class: "notes-section", "data-category": categories[ c ] } ),
                this.content_dom_element_target
            );
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-section-title" }, categories[ c ] ), section );
            let entries = notes.getEntriesByCategory( categories[ c ] );
            for ( let e = 0, _size_e = entries.length; e < _size_e; e++ ) {
                this._buildEntry( section, entries[ e ] );
            }
        }
        if ( notes.getSize() === 0 ) {
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-empty" }, NOTES.EMPTY_LABEL ), this.content_dom_element_target );
        }
    },

    _buildAddRow: function ( parent ) {
        let add_row = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-add-row" } ), parent );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "input", {
            class      : "notes-add-input",
            placeholder: NOTES.CATEGORY_PLACEHOLDER,
            "data-name": "note-category"
        } ), add_row );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "input", {
            class      : "notes-add-input",
            placeholder: NOTES.TITLE_PLACEHOLDER,
            "data-name": "note-title"
        } ), add_row );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "textarea", {
            class      : "notes-add-text",
            placeholder: NOTES.TEXT_PLACEHOLDER,
            "data-name": "note-text"
        } ), add_row );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", {
            class  : "notes-add-button",
            title  : "Ajouter la note",
            onclick: "MANAGER.EventManagerV2.doActionAfter(event,'event__note__commit')"
        }, "Valider" ), add_row );
    },

    _buildEntry: function ( section, note ) {
        // The entry identity rides its data-uuid, read at the click by the
        // gear and the cross handlers, never inline (apostrophes)
        let entry = SERVICE.DOM.addElementTo(
            SERVICE.DOM.createElement( "div", { class: "notes-entry", "data-uuid": note.getUUID() } ),
            section
        );
        let head  = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-entry-head" } ), entry );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "notes-entry-title" }, note.getTitle() ), head );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", {
            class  : "notes-entry-edit",
            title  : "Modifier la note",
            onclick: "MANAGER.EventManagerV2.doActionAfter(event,'event__note__open_edit_popup',{'param__note__uuid':this.closest('.notes-entry').getAttribute('data-uuid')})"
        }, "⚙" ), head );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", {
            class  : "notes-entry-remove",
            title  : "Retirer",
            onclick: "MANAGER.EventManagerV2.doActionAfter(event,'event__note__remove',{'param__note__uuid':this.closest('.notes-entry').getAttribute('data-uuid')})"
        }, "×" ), head );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-entry-text", title: note.getText() }, note.getText() ), entry );
    },

    _commitAddRow: function () {
        let row            = this.content_dom_element_target.querySelector( ".notes-add-row" );
        if ( !row ) {
            return;
        }
        let category_input = row.querySelector( '[data-name="note-category"]' );
        let title_input    = row.querySelector( '[data-name="note-title"]' );
        let text_input     = row.querySelector( '[data-name="note-text"]' );
        let category       = category_input ? category_input.value.trim() : "";
        let title          = title_input ? title_input.value.trim() : "";
        if ( !category || !title ) {
            return;
        }
        CONTROLLER.Character.current_character.doActionAfter( "event__note__add", {
            "param__note__category": category,
            "param__note__title"   : title,
            "param__note__text"    : text_input ? text_input.value : ""
        } );
    }
};

SERVICE.CLASS.addPrototype( CHARACTER.NotesWindow, WINDOW_V2.ElementFromData );
CHARACTER.NotesWindow.NAME = "notes_sheet";
