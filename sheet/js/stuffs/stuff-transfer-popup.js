"use strict";

// ─────────────────────────────────────────────────────────────────────────────
// CHARACTER.StuffTransferPopup
// Popup de TRANSFERT direct d'un équipement vers un autre personnage (le
// bouton « Donner à… » de la popup d'édition l'ouvre, visible seulement quand
// Firestore est configuré). L'utilisateur colle le lien du destinataire
// (?id=<uuid>) ou son uuid : la saisie est résolue en live (fetchDoc — le
// get est autorisé à tout connecté) et le nom du personnage s'affiche.
// Valider pose event__stuff__transfer au personnage (identité de l'objet en
// champs de la popup, uuid du destinataire résolu — jamais inline), Quitter
// referme sans rien changer. La popup vit sur le slot
// CONTROLLER.Character.edition_popup comme les autres popups d'édition.
// ─────────────────────────────────────────────────────────────────────────────
/**
 * @class CHARACTER.StuffTransferPopup
 * @extends OBJECT.InterfaceHtml
 */
CHARACTER.StuffTransferPopup = function ( kind, value, serial ) {
    this.init( kind, value, serial );
};
CHARACTER.StuffTransferPopup.prototype = {
    init: function ( kind, value, serial ) {
        this.kind     = kind;
        this.value    = value;
        this.serial   = ( serial === null || serial === undefined || serial === "" ) ? null : String( serial );
        this.resolved = null;
        this.to_input = null;
        this.feedback_dom_element = null;
        this.computeHtml();
    },
    //********************************************  EVENT LISTENER  **************************************************//
    close: function () {
        SERVICE.DOM.removeElement( this.getDomElement() );
    },
    doActionAfter: function ( event_name, params ) {
        switch ( event_name ) {
            case "event__stuff__transfer_resolve": {
                this._resolve();
                return;
            }
            case "event__stuff__transfer_commit": {
                this._commit();
                return;
            }
        }
    },
    //********************************************  HTML   **************************************************//
    computeHtml: function () {
        this.setDomElement( SERVICE.DOM.createElement( "div", { class: "popup" } ) );
        let container = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "edition-property-popup stuffs-form-popup stuffs-transfer-popup" } ), this.getDomElement() );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "title" }, "Donner « " + this.value + " » à un autre personnage" ), container );
        let body = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-form-popup-body" } ), container );
        let to_row = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-form-popup-row" } ), body );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-form-popup-label" }, "Destinataire" ), to_row );
        this.to_input = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "input", {
            "class"      : "stuffs-form-popup-input stuffs-transfer-to-input",
            "placeholder": "Lien du personnage (?id=…) ou son uuid",
            "data-name"  : "transfer-to",
            onchange     : "MANAGER.EventManagerV2.doActionAfter(event,'event__stuff__transfer_resolve',{})"
        }, "" ), to_row );
        let feedback_row = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-form-popup-row" } ), body );
        this.feedback_dom_element = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-transfer-feedback" }, "" ), feedback_row );
        // Les actions vivent EN BAS de la popup, sous le corps
        let actions = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "popup-up-actions" } ), container );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "button popup-up-valid", onclick: "CONTROLLER.Character.doActionAfter('event__stuff__transfer_commit')" }, "Valider" ), actions );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "button popup-up-cancel", onclick: "CONTROLLER.Character.doActionAfter('event__form__reset')" }, "Quitter" ), actions );
        SERVICE.DOM.addElementTo( this.getDomElement(), document.querySelector( "body" ) );
    },
    //********************************************  DATA   **************************************************//
    // Résout la saisie en uuid de personnage (lien ?id=… ou uuid brut) puis
    // en nom via fetchDoc ; l'état résolu vit sur la popup, jamais inline
    _resolve: function () {
        let raw  = this.to_input ? this.to_input.value.trim() : "";
        let match = raw.match( /[?&]id=([^&]+)/ );
        let uuid = match ? decodeURIComponent( match[ 1 ] ) : raw;
        if ( !uuid || /\s/.test( uuid ) ) {
            this.resolved = null;
            this._feedback( "Indiquez le lien (?id=…) ou l'uuid du personnage destinataire.", false );
            return;
        }
        let _self = this;
        REMOTE.Save.fetchDoc( uuid ).then( function ( doc ) {
            if ( doc ) {
                _self.resolved = { "uuid": uuid, "name": doc.name || uuid };
                _self._feedback( "Résolu : « " + _self.resolved.name + " » — Valider transférera l'objet dans sa feuille.", true );
            }
            else {
                _self.resolved = null;
                _self._feedback( "Personnage introuvable (uuid « " + uuid + " ») — vérifiez le lien.", false );
            }
        } );
    },
    _feedback: function ( message, ok ) {
        if ( !this.feedback_dom_element ) {
            return;
        }
        this.feedback_dom_element.textContent = message;
        SERVICE.DOM.setDataSet( this.feedback_dom_element, "ok", ok ? "1" : "0" );
    },
    _commit: function () {
        if ( !this.resolved ) {
            this._feedback( "Résolvez d'abord le destinataire (lien ?id=… ou uuid).", false );
            return;
        }
        CONTROLLER.Character.current_character.doActionAfter( "event__stuff__transfer", {
            "param__stuff__kind"    : this.kind,
            "param__stuff__value"   : this.value,
            "param__stuff__serial"  : this.serial || "",
            "param__stuff__to_uuid" : this.resolved.uuid,
            "param__stuff__to_name" : this.resolved.name || ""
        } );
        CONTROLLER.Character.doActionAfter( "event__form__reset" );
    }
};

SERVICE.CLASS.addPrototype( CHARACTER.StuffTransferPopup, OBJECT.InterfaceHtml );
