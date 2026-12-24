"use strict";

// ─────────────────────────────────────────────────────────────────────────────
// CHARACTER.CoinsOperationPopup
// Popup d'opération d'argent, ouverte par les TROIS boutons du titre de la
// zone Argent (gain / dépense / transfert — POC validé) : chaque bouton
// pré-règle la route « de → vers » (gain = Extérieur → Bourse, dépense =
// Bourse → Extérieur, transfert = Bourse → Sac à dos), les sélecteurs
// restent modifiables. Elle vit sur le slot CONTROLLER.Character.edition_popup
// comme les autres popups d'édition (mêmes classes de base). Valider lit
// l'état de la popup (sélecteurs, montants, libellé — jamais inline) et
// re-dispatche le plat event__coins__operation au personnage, puis referme ;
// de = vers ou aucun montant reste ouvert avec son message. Le refus du
// domaine (solde insuffisant) revient par le broadcast : la zone Argent
// affiche le message sous son titre.
// ─────────────────────────────────────────────────────────────────────────────
/**
 * @class CHARACTER.CoinsOperationPopup
 * @extends OBJECT.InterfaceHtml
 */
CHARACTER.CoinsOperationPopup = function ( op_key ) {
    this.init( op_key );
};
CHARACTER.CoinsOperationPopup.prototype = {
    init: function ( op_key ) {
        this.op_key         = op_key;
        this.from_select    = null;
        this.to_select      = null;
        this.amount_inputs  = {};
        this.label_input    = null;
        this.error_element  = null;
        this.computeHtml();
    },
    //********************************************  EVENT LISTENER  **************************************************//
    close: function () {
        SERVICE.DOM.removeElement( this.getDomElement() );
    },
    doActionAfter: function ( event_name, params ) {
        switch ( event_name ) {
            case "event__coins__commit_operation":
                this._commit();
                return;
        }
    },
    //********************************************  HTML   **************************************************//
    computeHtml: function () {
        this.setDomElement( SERVICE.DOM.createElement( "div", { class: "popup" } ) );
        let container = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "edition-property-popup stuffs-form-popup coins-operation-popup" } ), this.getDomElement() );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "title" }, "Opération d'argent" ), container );

        let body = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-form-popup-body" } ), container );

        // La route de → vers : sélecteurs natifs, options « icône + label »,
        // pré-réglée par le bouton d'ouverture
        let preset    = CHARACTER.CoinsOperationPopup.OPERATIONS[ this.op_key ] || CHARACTER.CoinsOperationPopup.OPERATIONS[ "move" ];
        let route_row = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-form-popup-row coins-operation-popup-route" } ), body );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-form-popup-label" }, "De" ), route_row );
        this.from_select = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "select", { class: "coins-operation-popup-from" } ), route_row );
        this._fillLocationSelect( this.from_select );
        this.from_select.value = preset.from;
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "coins-operation-popup-arrow" }, "→" ), route_row );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-form-popup-label" }, "Vers" ), route_row );
        this.to_select = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "select", { class: "coins-operation-popup-to" } ), route_row );
        this._fillLocationSelect( this.to_select );
        this.to_select.value = preset.to;

        // Les 4 montants positifs, icône de la pièce devant chaque champ,
        // unité collée (« 25pp »)
        let coins_row = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-form-popup-row coins-operation-popup-coins" } ), body );
        for ( let c = 0, _size_c = STUFF.COINS.length; c < _size_c; c++ ) {
            let coin     = STUFF.COINS[ c ];
            let coin_box = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "coins-operation-popup-coin" } ), coins_row );
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "stuffs-coins-coin-icon stuffs-coin-" + coin.key } ), coin_box );
            let amount_input = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "input", {
                "class"      : "coins-operation-popup-amount",
                "type"       : "number",
                "min"        : "0",
                "step"       : "1",
                "data-coin"  : coin.key,
                "placeholder": "0"
            } ), coin_box );
            this.amount_inputs[ coin.key ] = amount_input;
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "coins-operation-popup-unit" }, coin.key ), coin_box );
        }

        let label_row = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-form-popup-row" } ), body );
        this.label_input = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "input", {
            class      : "stuffs-form-popup-input coins-operation-popup-label",
            type       : "text",
            placeholder: "Libellé (optionnel)"
        } ), label_row );

        this.error_element = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "coins-operation-popup-error" } ), body );

        // Les actions vivent EN BAS de la popup, sous le corps
        let actions = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "popup-up-actions" } ), container );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "button popup-up-valid", onclick: "CONTROLLER.Character.doActionAfter('event__coins__commit_operation')" }, "Valider" ), actions );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "button popup-up-cancel", onclick: "CONTROLLER.Character.doActionAfter('event__form__reset')" }, "Quitter" ), actions );

        SERVICE.DOM.addElementTo( this.getDomElement(), document.querySelector( "body" ) );
    },
    // Les options de/vers : les emplacements monnaie + Extérieur, « icône + label »
    _fillLocationSelect: function ( select ) {
        for ( let l = 0, _size_l = STUFF.COINS_LOCATIONS.length; l < _size_l; l++ ) {
            let location_data = STUFF.COINS_LOCATIONS[ l ];
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "option", { "value": location_data.key }, STUFF.getCoinsLocationIcon( location_data.key ) + " " + STUFF.getCoinsLocationLabel( location_data.key ) ), select );
        }
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "option", { "value": STUFF.COIN_OPERATION_OUTSIDE.key }, STUFF.getCoinsLocationIcon( "outside" ) + " " + STUFF.getCoinsLocationLabel( "outside" ) ), select );
    },
    //********************************************  DATA   **************************************************//
    // Le commit assemble le plat depuis l'état de la popup (valeurs lues au
    // clic, jamais inline) et le repasse au personnage, puis referme
    _commit: function () {
        let from = this.from_select.value;
        let to   = this.to_select.value;
        if ( from === to ) {
            this.error_element.textContent = "Opération impossible — « de » et « vers » sont identiques";
            return;
        }
        let params     = {
            "param__coins__from" : from,
            "param__coins__to"   : to,
            "param__coins__label": this.label_input.value
        };
        let has_amount = false;
        let _coin_keys = Object.keys( this.amount_inputs );
        for ( let i = 0, _size_i = _coin_keys.length; i < _size_i; i++ ) {
            let coin_key = _coin_keys[ i ];
            let amount   = parseInt( this.amount_inputs[ coin_key ].value, 10 ) || 0;
            params[ "param__coins__" + coin_key ] = amount;
            if ( amount > 0 ) {
                has_amount = true;
            }
        }
        if ( !has_amount ) {
            this.error_element.textContent = "Aucun montant saisi";
            return;
        }
        CONTROLLER.Character.current_character.doActionAfter( "event__coins__operation", params );
        CONTROLLER.Character.doActionAfter( "event__form__reset" );
    }
};

// The route each operation button presets when it opens the popup
CHARACTER.CoinsOperationPopup.OPERATIONS = {
    "gain" : { "from": "outside",                     "to": "equipped" },
    "spend": { "from": "equipped",                    "to": "outside"  },
    "move" : { "from": STUFF.COINS_LOCATIONS[ 0 ].key, "to": STUFF.COINS_LOCATIONS[ 1 ].key }
};

SERVICE.CLASS.addPrototype( CHARACTER.CoinsOperationPopup, OBJECT.InterfaceHtml );
