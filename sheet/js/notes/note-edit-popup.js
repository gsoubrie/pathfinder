"use strict";

// ─────────────────────────────────────────────────────────────────────────────
// CHARACTER.NoteEditPopup
// Popup d'ÉDITION d'une note (la ROUE CRANTÉE de l'entrée l'ouvre). Elle vit
// sur le slot CONTROLLER.Character.edition_popup (mêmes classes que les
// autres popups d'édition) : catégorie, titre et texte libres, modifiés en
// même temps. Valider applique et referme, Retirer supprime la note puis
// referme, Quitter referme sans rien changer. Les valeurs ne voyagent JAMAIS
// inline : le commit lit ses propres inputs, l'identité de la note reste son
// champ (les boutons n'embarquent aucun paramètre).
// ─────────────────────────────────────────────────────────────────────────────
/**
 * @class CHARACTER.NoteEditPopup
 * @extends OBJECT.InterfaceHtml
 */
CHARACTER.NoteEditPopup = function ( note_uuid ) {
    this.init( note_uuid );
};
CHARACTER.NoteEditPopup.prototype = {
    init: function ( note_uuid ) {
        this.note_uuid = note_uuid;
        let note       = CONTROLLER.Character.current_character.getNotes().getContentByUUID( note_uuid );
        this.pending_category = note ? note.getCategory() : "";
        this.pending_title    = note ? note.getTitle() : "";
        this.pending_text     = note ? note.getText() : "";
        this.computeHtml();
    },
    //********************************************  EVENT LISTENER  **************************************************//
    close: function () {
        SERVICE.DOM.removeElement( this.getDomElement() );
    },
    doActionAfter: function ( event_name, params ) {
        switch ( event_name ) {
            case "event__note__commit_edit": {
                this._commit();
                return;
            }
            case "event__note__commit_remove": {
                // The removal keeps its own event : the character routes it
                // to the domain and refreshes the windows, this popup only
                // closes
                CONTROLLER.Character.current_character.doActionAfter( "event__note__remove", {
                    "param__note__uuid": this.note_uuid
                } );
                CONTROLLER.Character.doActionAfter( "event__form__reset" );
                return;
            }
        }
    },
    //********************************************  HTML   **************************************************//
    computeHtml: function () {
        this.setDomElement( SERVICE.DOM.createElement( "div", { class: "popup" } ) );
        let container = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "edition-property-popup notes-form-popup notes-edit-popup" } ), this.getDomElement() );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "title" }, "Modifier la note" ), container );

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
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "button popup-up-valid", onclick: "CONTROLLER.Character.doActionAfter('event__note__commit_edit')" }, "Valider" ), actions );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "button notes-edit-popup-remove-button", onclick: "CONTROLLER.Character.doActionAfter('event__note__commit_remove')" }, "Retirer" ), actions );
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
        CONTROLLER.Character.current_character.doActionAfter( "event__note__edit", {
            "param__note__uuid"    : this.note_uuid,
            "param__note__category": category,
            "param__note__title"   : title,
            "param__note__text"    : this.text_input ? this.text_input.value : ""
        } );
        CONTROLLER.Character.doActionAfter( "event__form__reset" );
    }
};

SERVICE.CLASS.addPrototype( CHARACTER.NoteEditPopup, OBJECT.InterfaceHtml );
