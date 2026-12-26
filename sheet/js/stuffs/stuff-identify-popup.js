"use strict";
/**
 * @class CHARACTER.StuffIdentifyPopup
 * @extends OBJECT.InterfaceHtml
 */
CHARACTER.StuffIdentifyPopup = function ( kind, value, serial ) {

    this.init( kind, value, serial );

};
CHARACTER.StuffIdentifyPopup.prototype = {

    init: function ( kind, value, serial ) {

        this.kind   = kind;
        this.value  = value;
        this.serial = ( serial === null || serial === undefined || serial === "" ) ? null : String( serial );
        this.computeHtml();

    },

    //********************************************  EVENT LISTENER  **************************************************//
    close: function () {

        SERVICE.DOM.removeElement( this.getDomElement() );

    },
    doActionAfter: function ( event_name, params ) {

        switch ( event_name ) {

            case "event__stuff__identify_pick": {
                let character = CONTROLLER.Character.current_character;
                character.doActionAfter( "event__stuff__identify_commit", {
                    "param__stuff__kind"   : this.kind,
                    "param__stuff__value"  : this.value,
                    "param__stuff__serial" : this.serial || "",
                    "param__tradition__key": params[ "param__tradition__key" ]
                } );
                CONTROLLER.Character.doActionAfter( "event__form__reset" );
                return;
            }
        }
    },

    //********************************************  HTML   **************************************************//
    computeHtml: function () {

        let character = CONTROLLER.Character.current_character;
        if ( this.getDomElement() ) {
            SERVICE.DOM.removeElement( this.getDomElement() );
        }
        this.setDomElement( SERVICE.DOM.createElement( "div", { class: "popup" } ) );

        let container = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", {
            class        : "edition-property-popup stuffs-form-popup stuffs-identify-popup",
            "data-kind"  : this.kind,
            "data-value" : this.value,
            "data-serial": this.serial || ""
        } ), this.getDomElement() );

        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "title" }, "Identifier une magie" ), container );

        let body = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-form-popup-body" } ), container );

        let name_row = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-form-popup-row" } ), body );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-form-popup-label" }, "Objet" ), name_row );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-edit-popup-name" }, STUFFS.baseNameOf( this.value ) ), name_row );

        this._computeTraditionsHtml( body, character );

        let actions = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "popup-up-actions" } ), container );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "button popup-up-cancel", onclick: "CONTROLLER.Character.doActionAfter('event__form__reset')" }, "Quitter" ), actions );

        SERVICE.DOM.addElementTo( this.getDomElement(), document.querySelector( "body" ) );

    },

    _computeTraditionsHtml: function ( body, character ) {

        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-identify-intro" },
            "Choisissez la compétence utilisée pour identifier l'objet : la demande part directement au MJ. "
            + "Il faut au moins être qualifié dans cette compétence."
        ), body );

        let list = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-identify-traditions" } ), body );

        for ( let i = 0, _size_i = STUFF.IDENTIFY_TRADITIONS.length; i < _size_i; i++ ) {
            let trad = STUFF.IDENTIFY_TRADITIONS[ i ];
            let info = character.getIdentifyInfo( trad.key );
            let rank = info && MASTERY.isTrainedOrMore( info.rank ) ? MASTERY.getByShort( info.rank ) : null;

            let row = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", {
                class           : "stuffs-identify-tradition" + ( rank ? " pickable" : "" ),
                "data-tradition": trad.key
            } ), list );
            if ( rank ) {
                row.setAttribute( "onclick", "MANAGER.EventManagerV2.doActionAfter(event,'event__stuff__identify_pick',{'param__tradition__key':this.getAttribute('data-tradition')})" );
            }
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "stuffs-identify-tradition-label" },
                trad.skill_label + " (tradition " + trad.label.toLowerCase() + ")" ), row );
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", {
                class: "stuffs-identify-tradition-rank" + ( rank ? "" : " untrained" )
            }, rank ? rank.label + " (" + rank.short + ")" : "non qualifié" ), row );
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", {
                class: "button stuffs-identify-pick" + ( rank ? "" : " disabled" ),
                title: rank ? "Envoyer la demande au MJ avec cette compétence" : "Il faut être au moins qualifié en " + trad.skill_label
            }, "Choisir" ), row );
        }
    }
};
SERVICE.CLASS.addPrototype( CHARACTER.StuffIdentifyPopup, OBJECT.InterfaceHtml );
