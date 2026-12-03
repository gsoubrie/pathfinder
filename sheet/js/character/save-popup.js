"use strict";
// Popup du choix de mode de sauvegarde, ouverte par le bouton 💾 (elle vit
// sur le slot CONTROLLER.Character.edition_popup comme les autres popups
// d'edition). Deux modes : "base" = le comportement historique (push
// Firestore, sinon téléchargement du fichier .js "let <uuid> = ..."), et
// "json" = téléchargement d'un backup .json indenté, nommé par défaut
// <uuid>_niveau<N>_<AAAA-MM-JJ>.json (le niveau courant permet de
// distinguer les backups). Le nom reste éditable. Valider re-dispatche
// event__current_character__save avec le mode et le nom lus sur le DOM au
// clic (jamais inline), puis referme.
/**
 * @class CHARACTER.SavePopup
 * @extends OBJECT.InterfaceHtml
 */
CHARACTER.SavePopup           = function () {
    this.init();
};
CHARACTER.SavePopup.prototype = {
    init: function () {
        this.pending_mode     = "base";
        this.mode_component   = null;
        this.file_name_input  = null;
        this.body_dom_element = null;
        this.share_section    = null;
        this.share_data       = null;
        this.computeHtml();
    },
    //********************************************  EVENT LISTENER  **************************************************//
    close: function () {
        SERVICE.DOM.removeElement( this.getDomElement() );
    },
    doActionAfter: function ( event_name, params ) {
        switch ( event_name ) {
            case "event__save__toggle_mode_selector":
                this.mode_component.toggleState();
                return;
            case "event__save__pick_mode":
                this._pickMode( params[ "param__choice_value" ] );
                return;
            case "event__save__commit":
                this._commit();
                return;
            // Les données de partage fraîches poussées par le contrôleur
            case "event__share__data":
                this.share_data = {
                    "members" : params[ "param__share__members" ] || [],
                    "requests": params[ "param__share__requests" ] || [],
                    "owner"   : params[ "param__share__owner" ]
                };
                this._renderShareSection();
                return;
        }
    },
    //********************************************  HTML  **************************************************//
    computeHtml: function () {
        this.setDomElement( SERVICE.DOM.createElement( "div", { class: "popup" } ) );
        let container = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "edition-property-popup save-popup" } ), this.getDomElement() );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "title" }, "Sauvegarder le personnage" ), container );

        let body   = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "save-popup-body" } ), container );
        this.body_dom_element = body;
        SERVICE.DOM.setDataSet( body, "mode", this.pending_mode );

        let mode_row = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "save-popup-row" } ), body );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "save-popup-label" }, "Mode" ), mode_row );
        this.mode_component = new COMPONENT.SingleSelectFromData();
        this.mode_component.setToggleEventName( "event__save__toggle_mode_selector" );
        this.mode_component.setClickEventName( "event__save__pick_mode" );
        this.mode_component.setOptions( CHARACTER.SavePopup.MODE_OPTIONS );
        this.mode_component.setSelectedName( this.pending_mode );
        this.mode_component.computeHtml();
        SERVICE.DOM.addElementTo( this.mode_component.getDomElement(), mode_row );

        // Le nom du fichier ne concerne que le mode JSON : la ligne vit
        // dans le flux, le data-mode du body la masque en mode base
        let name_row = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "save-popup-row save-popup-filename" } ), body );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "save-popup-label" }, "Nom du fichier JSON" ), name_row );
        this.file_name_input = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "input", {
            class: "save-popup-filename-input",
            type : "text"
        } ), name_row );
        this.file_name_input.value = CHARACTER.SavePopup.getDefaultJsonFileName( CONTROLLER.Character.current_character );

        // Section Partage (Firestore) : lien de la feuille, membres et
        // demandes d'accès pour le propriétaire
        this.share_section = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "save-popup-share" } ), body );
        this._renderShareSection();

        // Les actions vivent EN BAS de la popup, dernier enfant du conteneur
        let actions = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "popup-up-actions" } ), container );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "button popup-up-valid", onclick: "CONTROLLER.Character.doActionAfter('event__save__commit')" }, "Valider" ), actions );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "button popup-up-cancel", onclick: "CONTROLLER.Character.doActionAfter('event__form__reset')" }, "Quitter" ), actions );

        SERVICE.DOM.addElementTo( this.getDomElement(), document.querySelector( "body" ) );
    },
    //********************************************  SHARE SECTION  **************************************************//
    // La section n'existe que si Firestore est configuré : le lien pour tout
    // utilisateur distant (owner/member), la gestion des membres et des
    // demandes d'accès pour le propriétaire seul
    _renderShareSection: function () {
        SERVICE.DOM.empty( this.share_section );
        if ( !REMOTE.Save.isConfigured() ) {
            return;
        }
        let _access = CONTROLLER.Character.remote_access || "local";
        if ( _access !== "owner" && _access !== "member" ) {
            return;
        }
        let _uuid = CONTROLLER.Character.current_uuid;
        let _link = location.origin + location.pathname + "?id=" + _uuid;
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "save-popup-share-title" }, "Partage" ), this.share_section );
        let link_row = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "save-popup-row save-popup-share-link-row" } ), this.share_section );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "save-popup-label" }, "Lien" ), link_row );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "save-popup-share-link" }, _link ), link_row );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", {
            class  : "button save-popup-share-copy",
            onclick: "CONTROLLER.Character.doActionAfter('event__share__copy_link')"
        }, "Copier" ), link_row );
        if ( _access !== "owner" ) {
            return;
        }
        // Membres actuels (propriétaire en tête, non retirable)
        let members = this.share_data ? this.share_data.members : [];
        let members_box = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "save-popup-share-members" } ), this.share_section );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "save-popup-label" }, "Membres" ), members_box );
        for ( let i = 0, _size_i = members.length; i < _size_i; i++ ) {
            let member_row = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "save-popup-share-member" } ), members_box );
            let _label = members[ i ].email || members[ i ].uid;
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "save-popup-share-member-label" }, _label + ( members[ i ].owner ? " (propriétaire)" : "" ) ), member_row );
            if ( !members[ i ].owner ) {
                SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", {
                    class      : "save-popup-share-remove",
                    "data-uid" : members[ i ].uid,
                    title      : "Retirer ce membre",
                    onclick    : "CONTROLLER.Character.doActionAfter('event__share__remove',{'param__share__uid':this.getAttribute('data-uid')})"
                }, "×" ), member_row );
            }
        }
        // Ajout par e-mail (résolu en uid via la collection users)
        let add_row = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "save-popup-share-add-row" } ), this.share_section );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "input", {
            class: "save-popup-share-email-input", type: "email", placeholder: "E-mail du compte à ajouter"
        } ), add_row );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", {
            class  : "button save-popup-share-add",
            onclick: "CONTROLLER.Character.doActionAfter('event__share__add',{'param__share__email':this.parentNode.querySelector('.save-popup-share-email-input').value})"
        }, "Ajouter" ), add_row );
        // Demandes d'accès en attente
        let requests = this.share_data ? this.share_data.requests : [];
        if ( requests.length ) {
            let requests_box = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "save-popup-share-requests" } ), this.share_section );
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "save-popup-label" }, "Demandes d'accès" ), requests_box );
            for ( let r = 0, _size_r = requests.length; r < _size_r; r++ ) {
                let req_row = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "save-popup-share-request" } ), requests_box );
                SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "save-popup-share-request-label" }, requests[ r ].email || requests[ r ].uid ), req_row );
                SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", {
                    class              : "button save-popup-share-accept",
                    "data-request-id"  : requests[ r ].id,
                    "data-uid"         : requests[ r ].uid,
                    onclick            : "CONTROLLER.Character.doActionAfter('event__share__accept',{'param__share__request_id':this.getAttribute('data-request-id'),'param__share__uid':this.getAttribute('data-uid')})"
                }, "Accepter" ), req_row );
            }
        }
    },
    //********************************************  DATA  **************************************************//
    _pickMode: function ( mode ) {
        if ( mode !== "base" && mode !== "json" ) {
            return;
        }
        this.pending_mode = mode;
        this.mode_component.setSelectedName( mode );
        this.mode_component.hidePopup();
        SERVICE.DOM.setDataSet( this.body_dom_element, "mode", mode );
    },
    _commit: function () {
        CONTROLLER.Character.doActionAfter( "event__current_character__save", {
            "param__save__mode"     : this.pending_mode,
            "param__save__file_name": this.file_name_input ? this.file_name_input.value : ""
        } );
        CONTROLLER.Character.doActionAfter( "event__form__reset" );
    }
};

CHARACTER.SavePopup.MODE_OPTIONS = [
    { "name": "base", "label": "Base — Firestore, sinon fichier .js" },
    { "name": "json", "label": "JSON — fichier .json nommé avec le niveau" }
];

// Le nom par défaut du backup JSON porte l'uuid, le niveau courant du
// personnage et la date du jour : <uuid>_niveau<N>_<AAAA-MM-JJ>.json
CHARACTER.SavePopup.getDefaultJsonFileName = function ( character_object ) {
    let _now  = new Date();
    let _date = _now.getFullYear() + "-" + String( _now.getMonth() + 1 ).padStart( 2, "0" ) + "-" + String( _now.getDate() ).padStart( 2, "0" );
    return character_object.getUUID() + "_niveau" + character_object.getLevel() + "_" + _date + ".json";
};

SERVICE.CLASS.addPrototype( CHARACTER.SavePopup, OBJECT.InterfaceHtml );
