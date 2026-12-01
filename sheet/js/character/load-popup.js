"use strict";
// Popup de chargement d'un backup JSON, ouverte par le bouton 📂 (slot
// CONTROLLER.Character.edition_popup). Un sélecteur de fichier .json lit le
// fichier (FileReader), le texte brut part au contrôleur par le plat
// (event__load__file_text — un save peut peser des centaines de Ko avec la
// photo, il ne voyage JAMAIS inline). Le contrôleur parse et répond à la
// popup : event__load__valid (aperçu uuid/nom/niveau, bouton Charger actif)
// ou event__load__invalid (erreur affichée, Charger inactif). Charger
// re-dispatche event__load__boot : le contrôleur referme la popup et reboote
// la feuille sur les données du fichier (initWithData, comme un fetch
// Firestore).
/**
 * @class CHARACTER.LoadPopup
 * @extends OBJECT.InterfaceHtml
 */
CHARACTER.LoadPopup           = function () {
    this.init();
};
CHARACTER.LoadPopup.prototype = {
    init: function () {
        this.file_name_dom_element = null;
        this.status_dom_element    = null;
        this.body_dom_element      = null;
        this.computeHtml();
    },
    //********************************************  EVENT LISTENER  **************************************************//
    close: function () {
        SERVICE.DOM.removeElement( this.getDomElement() );
    },
    doActionAfter: function ( event_name, params ) {
        switch ( event_name ) {
            case "event__load__file_picked":
                this._readPickedFile( params );
                return;
            case "event__load__valid":
                this._showValid( params );
                return;
            case "event__load__invalid":
                this._showInvalid( params );
                return;
            case "event__load__commit":
                this._commit();
                return;
        }
    },
    //********************************************  HTML  **************************************************//
    computeHtml: function () {
        this.setDomElement( SERVICE.DOM.createElement( "div", { class: "popup" } ) );
        let container = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "edition-property-popup load-popup" } ), this.getDomElement() );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "title" }, "Charger un backup" ), container );

        let body   = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "load-popup-body" } ), container );
        this.body_dom_element = body;
        SERVICE.DOM.setDataSet( body, "valid", 0 );

        let file_row = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "load-popup-row" } ), body );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "load-popup-label" }, "Fichier JSON de sauvegarde" ), file_row );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "input", {
            class   : "load-popup-file-input",
            type    : "file",
            accept  : ".json,application/json",
            onchange: "MANAGER.EventManagerV2.doActionAfter(event,'event__load__file_picked')"
        } ), file_row );
        this.file_name_dom_element = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "load-popup-file-name" }, "aucun fichier" ), file_row );

        this.status_dom_element = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "load-popup-status" }, "" ), body );

        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "load-popup-warning" }, "La feuille courante est remplacée par ces données (modifications non sauvegardées perdues)." ), body );

        // Les actions vivent EN BAS de la popup, dernier enfant du conteneur
        let actions = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "popup-up-actions" } ), container );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "button popup-up-valid load-popup-load-button", onclick: "CONTROLLER.Character.doActionAfter('event__load__commit')" }, "Charger" ), actions );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "button popup-up-cancel", onclick: "CONTROLLER.Character.doActionAfter('event__form__reset')" }, "Quitter" ), actions );

        SERVICE.DOM.addElementTo( this.getDomElement(), document.querySelector( "body" ) );
    },
    //********************************************  DATA  **************************************************//
    _readPickedFile: function ( params ) {
        let _event = params[ MANAGER.EVENT_MANAGER_V2.PARAM.EVENT ];
        let _input = _event && _event.target;
        let _file  = _input && _input.files && _input.files[ 0 ];
        if ( !_file ) {
            return;
        }
        let _reader = new FileReader();
        _reader.onload = function () {
            CONTROLLER.Character.doActionAfter( "event__load__file_text", {
                "param__save__file_name": _file.name,
                "param__save__json_text": _reader.result
            } );
        };
        _reader.readAsText( _file );
        _input.value = "";
    },
    _showValid: function ( params ) {
        if ( this.file_name_dom_element ) {
            this.file_name_dom_element.textContent = params[ "param__save__file_name" ];
        }
        if ( this.status_dom_element ) {
            let _name  = params[ "param__load__name" ] || params[ "param__load__uuid" ];
            let _level = params[ "param__load__level" ];
            this.status_dom_element.textContent = "Personnage « " + _name + " » — niveau " + _level + " (uuid " + params[ "param__load__uuid" ] + ")";
            SERVICE.DOM.setDataSet( this.status_dom_element, "state", "ok" );
        }
        SERVICE.DOM.setDataSet( this.body_dom_element, "valid", 1 );
    },
    _showInvalid: function ( params ) {
        if ( this.file_name_dom_element ) {
            this.file_name_dom_element.textContent = params[ "param__save__file_name" ];
        }
        if ( this.status_dom_element ) {
            this.status_dom_element.textContent = "Fichier JSON illisible : " + params[ "param__load__error" ];
            SERVICE.DOM.setDataSet( this.status_dom_element, "state", "error" );
        }
        SERVICE.DOM.setDataSet( this.body_dom_element, "valid", 0 );
    },
    _commit: function () {
        if ( this.body_dom_element.dataset.valid !== "1" ) {
            return;
        }
        CONTROLLER.Character.doActionAfter( "event__load__boot" );
    }
};

SERVICE.CLASS.addPrototype( CHARACTER.LoadPopup, OBJECT.InterfaceHtml );
