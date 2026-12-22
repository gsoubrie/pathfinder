"use strict";

// ─────────────────────────────────────────────────────────────────────────────
// CHARACTER.EffectEditPopup
// Popup d'ÉDITION d'un effet activable, ouverte par la ROUE CRANTÉE de sa
// ligne dans l'onglet Ajustements. Elle vit sur le slot
// CONTROLLER.Character.edition_popup (mêmes classes .popup /
// .edition-property-popup, actions en bas). Le NOM reste en lecture seule
// (c'est l'identité de l'entrée, l'uuid en dérive) ; les champs modifiés
// s'éditent en lignes Champ/Valeur/Précision comme au formulaire de
// création (valeurs décimales acceptées, ex. 1,5 m). Valider pose
// event__effect__edit au personnage puis referme, Retirer pose
// event__effect__remove puis referme, Quitter referme sans rien changer.
// ─────────────────────────────────────────────────────────────────────────────
/**
 * @class CHARACTER.EffectEditPopup
 * @extends OBJECT.InterfaceHtml
 */
CHARACTER.EffectEditPopup = function ( effect_uuid ) {
    this.init( effect_uuid );
};
CHARACTER.EffectEditPopup.prototype = {
    init: function ( effect_uuid ) {
        this.effect_uuid = effect_uuid;
        this.computeHtml();
    },
    //********************************************  EVENT LISTENER  **************************************************//
    close: function () {
        SERVICE.DOM.removeElement( this.getDomElement() );
    },
    doActionAfter: function ( event_name, params ) {
        switch ( event_name ) {
            case "event__effect__edit_add_mod_row":
                this._addModRow( null );
                return;
            case "event__effect__edit_remove_mod_row": {
                let row = params[ "param__dom_element" ];
                if ( row ) {
                    SERVICE.DOM.removeElement( row );
                }
                return;
            }
            case "event__effect__edit_field_changed":
                EFFECT.buildModValueCell( params[ "param__dom_element" ], null, "event__effect__edit_mode_changed" );
                return;
            case "event__effect__edit_mode_changed": {
                let row = params[ "param__dom_element" ];
                if ( row ) {
                    SERVICE.DOM.setDataSet( row.querySelector( ".effect-mod-value-cell" ), "valueMode", row.querySelector( ".effect-mod-value-mode" ).value );
                }
                return;
            }
            case "event__effect__commit_edit":
                this._commit();
                return;
            case "event__effect__commit_remove":
                CONTROLLER.Character.current_character.doActionAfter( "event__effect__remove", {
                    "param__effect__uuid": this.effect_uuid
                } );
                CONTROLLER.Character.doActionAfter( "event__form__reset" );
                return;
        }
    },
    //********************************************  HTML   **************************************************//
    computeHtml: function () {
        this.setDomElement( SERVICE.DOM.createElement( "div", { class: "popup" } ) );
        let container = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "edition-property-popup effect-edit-popup" } ), this.getDomElement() );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "title" }, "Modifier l'effet" ), container );
        let body    = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "effect-edit-popup-body" } ), container );
        let effect  = CONTROLLER.Character.current_character.getEffects().getContentByUUID( this.effect_uuid );
        // The name stays read-only : it is the identity of the entry
        let name_row = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "effect-edit-popup-row" } ), body );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "effect-edit-popup-label" }, "Effet" ), name_row );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "effect-edit-popup-name" }, effect ? effect.getName() : "" ), name_row );
        // The modified fields, one editable row per field, same grid as the
        // creation form (Champ | Valeur | Précision | ×)
        let head = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "effect-mod-grid effect-mod-grid--head" } ), body );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", {}, "Champ" ), head );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", {}, "Valeur" ), head );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", {}, "Précision (optionnel)" ), head );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", {} ), head );
        this.mod_rows_container = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "effect-mod-rows" } ), body );
        if ( effect ) {
            let mods = effect.getMods();
            for ( let i = 0, _size_i = mods.length; i < _size_i; i++ ) {
                this._addModRow( mods[ i ] );
            }
        }
        let add_row = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "effect-form-actions" } ), body );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", {
            class  : "adjustments-add-button",
            title  : "Ajouter un champ modifié",
            onclick: "MANAGER.EventManagerV2.doActionAfter(event,'event__effect__edit_add_mod_row')"
        }, "+ Ajouter un champ" ), add_row );
        this.error_box = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "effect-form-error" } ), body );
        // Les actions vivent EN BAS de la popup, sous le corps
        let actions = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "popup-up-actions" } ), container );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "button popup-up-valid", onclick: "CONTROLLER.Character.doActionAfter('event__effect__commit_edit')" }, "Valider" ), actions );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "button effect-edit-popup-remove-button", onclick: "CONTROLLER.Character.doActionAfter('event__effect__commit_remove')" }, "Retirer" ), actions );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "button popup-up-cancel", onclick: "CONTROLLER.Character.doActionAfter('event__form__reset')" }, "Quitter" ), actions );
        SERVICE.DOM.addElementTo( this.getDomElement(), document.querySelector( "body" ) );
    },
    _addModRow: function ( mod ) {
        let options = "";
        for ( let i = 0, _size_i = EFFECT.FIELDS.length; i < _size_i; i++ ) {
            let field    = EFFECT.FIELDS[ i ];
            let selected = mod && mod.field === field.key ? " selected" : "";
            options += "<option value=\"" + field.key + "\"" + selected + ">" + field.label + ( field.unit ? " (" + field.unit.trim() + ")" : "" ) + "</option>";
        }
        let row = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "effect-mod-row effect-mod-grid" } ), this.mod_rows_container );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "select", {
            class   : "effect-mod-field adjustments-add-input",
            onchange: "MANAGER.EventManagerV2.doActionAfter(event,'event__effect__edit_field_changed',{'param__dom_element':this.closest('.effect-mod-row')})"
        }, options ), row );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "effect-mod-value-cell" } ), row );
        EFFECT.buildModValueCell( row, mod, "event__effect__edit_mode_changed" );
        let note_input = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "input", { class: "effect-mod-note adjustments-add-input", type: "text" } ), row );
        if ( mod ) {
            note_input.value = mod.note || "";
        }
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", {
            class  : "effect-mod-remove",
            title  : "Retirer ce champ",
            onclick: "MANAGER.EventManagerV2.doActionAfter(event,'event__effect__edit_remove_mod_row',{'param__dom_element':this.parentNode})"
        }, "×" ), row );
    },
    //********************************************  DATA   **************************************************//
    // The commit reads the popup rows in the DOM, validates (decimals
    // accepted), then lands the mods on the domain by the plate
    _commit: function () {
        let rows = this.mod_rows_container.querySelectorAll( ".effect-mod-row" );
        let mods = [];
        for ( let i = 0, _size_i = rows.length; i < _size_i; i++ ) {
            let parsed = EFFECT.parseModRow( rows[ i ] );
            if ( parsed && parsed.error ) {
                this.error_box.textContent = parsed.error;
                return;
            }
            if ( parsed && parsed.mod ) {
                mods.push( parsed.mod );
            }
        }
        if ( !mods.length ) {
            this.error_box.textContent = "Ajoutez au moins un champ modifié (ex. CA +4).";
            return;
        }
        CONTROLLER.Character.current_character.doActionAfter( "event__effect__edit", {
            "param__effect__uuid": this.effect_uuid,
            "param__effect__mods": mods
        } );
        CONTROLLER.Character.doActionAfter( "event__form__reset" );
    }
};

SERVICE.CLASS.addPrototype( CHARACTER.EffectEditPopup, OBJECT.InterfaceHtml );
