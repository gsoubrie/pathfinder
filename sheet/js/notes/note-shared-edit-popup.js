"use strict";

// ─────────────────────────────────────────────────────────────────────────────
// CHARACTER.NoteSharedEditPopup
// Popup d'ÉDITION d'une note COMMUNE (sous-onglet « Communes » de l'onglet
// Notes). Même rendu que NoteEditPopup, sur le slot
// CONTROLLER.Character.edition_popup : catégorie, titre et texte libres.
// Valider envoie event__shared_note__edit — DERNIER GAGNE : l'update Firestore
// écrase la note pour tout le groupe. Retirer envoie event__shared_note__remove
// (le document est supprimé pour tout le monde). L'id Firestore de la note
// voyage par le plat (param__shared_note__id), jamais inline.
// ─────────────────────────────────────────────────────────────────────────────
/**
 * @class CHARACTER.NoteSharedEditPopup
 * @extends OBJECT.InterfaceHtml
 */
CHARACTER.NoteSharedEditPopup = function ( shared_note_id ) {
    this.init( shared_note_id );
};
CHARACTER.NoteSharedEditPopup.prototype = {
    init: function ( shared_note_id ) {
        this.shared_note_id = shared_note_id;
        let note            = null;
        let shared_notes    = CONTROLLER.Character.current_character.getSharedNotes();
        for ( let i = 0, _size_i = shared_notes.length; i < _size_i; i++ ) {
            if ( shared_notes[ i ].id === shared_note_id ) {
                note = shared_notes[ i ];
                break;
            }
        }
        this.pending_category = note ? note.category : "";
        this.pending_title    = note ? note.title : "";
        this.pending_text     = note ? note.text : "";
        this.computeHtml();
    },
    //********************************************  EVENT LISTENER  **************************************************//
    close: function () {
        SERVICE.DOM.removeElement( this.getDomElement() );
    },
    doActionAfter: function ( event_name, params ) {
        switch ( event_name ) {
            case "event__shared_note__commit_edit": {
                this._commit();
                return;
            }
            case "event__shared_note__commit_remove": {
                CONTROLLER.Character.current_character.doActionAfter( "event__shared_note__remove", {
                    "param__shared_note__id": this.shared_note_id
                } );
                CONTROLLER.Character.doActionAfter( "event__form__reset" );
                return;
            }
        }
    },
    //********************************************  HTML   **************************************************//
    computeHtml: function () {
        this.setDomElement( SERVICE.DOM.createElement( "div", { class: "popup" } ) );
        let container = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "edition-property-popup notes-form-popup notes-edit-popup notes-shared-edit-popup" } ), this.getDomElement() );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "title" }, "Modifier la note commune" ), container );

        let body = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-form-popup-body" } ), container );

        let category_row = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-form-popup-row" } ), body );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-form-popup-label" }, "Catégorie" ), category_row );
        this.category_input = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "input", {
            "class"      : "notes-form-popup-input",
            "data-name"  : "note-category",
            "placeholder": NOTES.CATEGORY_PLACEHOLDER,
            "list"       : NOTES.CATEGORY_DATALIST_ID
        }, "" ), category_row );
        this.category_input.value = this.pending_category;

        let title_row = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-form-popup-row" } ), body );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-form-popup-label" }, "Titre" ), title_row );
        this.title_input = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "input", {
            "class"      : "notes-form-popup-input",
            "data-name"  : "note-title",
            "placeholder": NOTES.TITLE_PLACEHOLDER
        }, "" ), title_row );
        this.title_input.value = this.pending_title;

        let text_row = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-form-popup-row notes-form-popup-text-row" } ), body );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-form-popup-label" }, "Texte" ), text_row );
        this.text_input = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "textarea", {
            "class"      : "notes-form-popup-text",
            "data-name"  : "note-text",
            "placeholder": NOTES.TEXT_PLACEHOLDER
        } ), text_row );
        this.text_input.value = this.pending_text;

        // Les actions vivent EN BAS de la popup, sous le corps
        let actions = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "popup-up-actions" } ), container );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "button popup-up-valid", onclick: "CONTROLLER.Character.doActionAfter('event__shared_note__commit_edit')" }, "Valider" ), actions );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "button notes-edit-popup-remove-button", onclick: "CONTROLLER.Character.doActionAfter('event__shared_note__commit_remove')" }, "Retirer" ), actions );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "button popup-up-cancel", onclick: "CONTROLLER.Character.doActionAfter('event__form__reset')" }, "Quitter" ), actions );
        SERVICE.DOM.addElementTo( this.getDomElement(), document.querySelector( "body" ) );
    },
    //********************************************  DATA   **************************************************//
    _commit: function () {
        let category = this.category_input ? this.category_input.value.trim() : "";
        let title    = this.title_input ? this.title_input.value.trim() : "";
        if ( !category || !title ) {
            return;
        }
        CONTROLLER.Character.current_character.doActionAfter( "event__shared_note__edit", {
            "param__shared_note__id": this.shared_note_id,
            "param__note__category": category,
            "param__note__title"   : title,
            "param__note__text"    : this.text_input ? this.text_input.value : ""
        } );
        CONTROLLER.Character.doActionAfter( "event__form__reset" );
    }
};

SERVICE.CLASS.addPrototype( CHARACTER.NoteSharedEditPopup, OBJECT.InterfaceHtml );
