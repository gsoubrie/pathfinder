"use strict";

// ─────────────────────────────────────────────────────────────────────────────
// CHARACTER.StuffIdentifyPopup
// Popup « Identifier une magie » (PF2), ouverte par la puce « À identifier »
// (sauf en owner : révélation directe). Elle vit sur le slot
// CONTROLLER.Character.edition_popup comme les popups d'édition. La
// TRADITION de l'objet n'est pas dans le dataset : elle est choisie ici —
// chaque ligne propose la tradition, la compétence requise (Arcanique →
// Arcanes, Divine → Religion, Occulte → Occultisme, Primale → Nature) et le
// rang actuel du personnage ; une tradition dont la compétence n'est pas
// au moins qualifiée (rang Q) est désactivée. Le choix émet
// event__stuff__identify_commit (identité lue en data attributes, jamais
// inline — les noms d'objets portent des apostrophes) puis la popup se
// referme. Le test est secret, contre le DD du MJ (qui traite la demande,
// collection identify_requests).
// ─────────────────────────────────────────────────────────────────────────────
/**
 * @class CHARACTER.StuffIdentifyPopup
 * @extends OBJECT.InterfaceHtml
 */
CHARACTER.StuffIdentifyPopup = function ( kind, value ) {
    this.init( kind, value );
};
CHARACTER.StuffIdentifyPopup.prototype = {
    init: function ( kind, value ) {
        this.kind  = kind;
        this.value = value;
        this.computeHtml();
    },
    //********************************************  EVENT LISTENER  **************************************************//
    close: function () {
        SERVICE.DOM.removeElement( this.getDomElement() );
    },
    doActionAfter: function ( event_name, params ) {
        switch ( event_name ) {
            case "event__stuff__identify_pick": {
                CONTROLLER.Character.current_character.doActionAfter( "event__stuff__identify_commit", {
                    "param__stuff__kind"   : this.kind,
                    "param__stuff__value"  : this.value,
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
        this.setDomElement( SERVICE.DOM.createElement( "div", { class: "popup" } ) );
        let container = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", {
            class        : "edition-property-popup stuffs-form-popup stuffs-identify-popup",
            "data-kind"  : this.kind,
            "data-value" : this.value
        } ), this.getDomElement() );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "title" }, "Identifier une magie" ), container );

        let body = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-form-popup-body" } ), container );
        let name_row = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-form-popup-row" } ), body );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-form-popup-label" }, "Objet" ), name_row );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-edit-popup-name" }, STUFFS.baseNameOf( this.value ) ), name_row );

        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-identify-intro" },
            "10 minutes d'étude, puis un test SECRET de compétence contre le DD fixé par le MJ. "
            + "La compétence dépend de la tradition de l'objet — il faut au moins être qualifié dans cette compétence."
        ), body );

        let list = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-identify-traditions" } ), body );
        for ( let i = 0, _size_i = STUFF.IDENTIFY_TRADITIONS.length; i < _size_i; i++ ) {
            let trad = STUFF.IDENTIFY_TRADITIONS[ i ];
            let info = character.getIdentifyInfo( trad.key );
            let rank = info && MASTERY.isTrainedOrMore( info.rank ) ? MASTERY.getByShort( info.rank ) : null;
            let row  = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-identify-tradition" } ), list );
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "stuffs-identify-tradition-label" },
                trad.label + " → " + trad.skill_label ), row );
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", {
                class: "stuffs-identify-tradition-rank" + ( rank ? "" : " untrained" )
            }, rank ? rank.label + " (" + rank.short + ")" : "non qualifié" ), row );
            // L'identité de l'objet est lue sur le conteneur au clic (data-kind /
            // data-value), jamais embarquée inline (apostrophes dans les noms)
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", {
                class           : "button stuffs-identify-pick" + ( rank ? "" : " disabled" ),
                "data-tradition": trad.key,
                title           : rank ? "Lancer l'identification (test secret contre le DD du MJ)" : "Il faut être au moins qualifié en " + trad.skill_label,
                onclick         : "if(!this.classList.contains('disabled')){MANAGER.EventManagerV2.doActionAfter(event,'event__stuff__identify_pick',{'param__tradition__key':this.getAttribute('data-tradition')})}"
            }, "Identifier" ), row );
        }

        let actions = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "popup-up-actions" } ), container );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "button popup-up-cancel", onclick: "CONTROLLER.Character.doActionAfter('event__form__reset')" }, "Quitter" ), actions );
        SERVICE.DOM.addElementTo( this.getDomElement(), document.querySelector( "body" ) );
    }
};
SERVICE.CLASS.addPrototype( CHARACTER.StuffIdentifyPopup, OBJECT.InterfaceHtml );
