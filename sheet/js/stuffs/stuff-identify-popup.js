"use strict";

// ─────────────────────────────────────────────────────────────────────────────
// CHARACTER.StuffIdentifyPopup
// Popup « Identifier une magie » (PF2), ouverte par la puce « À identifier »
// (sauf en owner : révélation directe). Deux étapes sur le slot
// CONTROLLER.Character.edition_popup :
//   1. choix de la TRADITION (pas dans le dataset) — chaque ligne propose la
//      tradition, la compétence requise (Arcanique → Arcanes, Divine →
//      Religion, Occulte → Occultisme, Primale → Nature) et le rang actuel ;
//      une tradition dont la compétence n'est pas au moins qualifiée (Q) est
//      désactivée ;
//   2. le JET : le joueur saisit son d20, le bonus de compétence est calculé
//      (niveau + caractéristique + rang) et la demande part avec d20 + bonus
//      + total (event__stuff__identify_commit → collection identify_requests).
//      L'admin voit le jet et décide ce qu'il révèle (tout ou partie des
//      runes — champ revealed_parts côté joueur).
// L'identité de l'objet est lue en data attributes, jamais inline (apostrophes).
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

        this.kind          = kind;
        this.value         = value;
        this.step          = "tradition";
        this.tradition_key = null;
        this.computeHtml();

    },

    //********************************************  EVENT LISTENER  **************************************************//
    close: function () {

        SERVICE.DOM.removeElement( this.getDomElement() );

    },
    doActionAfter: function ( event_name, params ) {

        switch ( event_name ) {

            // Étape 1 → 2 : la tradition choisie passe la popup en mode « jet »
            case "event__stuff__identify_pick": {
                this.tradition_key = params[ "param__tradition__key" ];
                this.step          = "roll";
                this.computeHtml();
                return;
            }
            // Étape 2 : le d20 est lu dans l'input au clic, jamais inline
            case "event__stuff__identify_roll": {
                let character = CONTROLLER.Character.current_character;
                let input     = this.getDomElement().querySelector( ".stuffs-identify-d20" );
                let d20       = parseInt( input ? input.value : "", 10 );
                if ( isNaN( d20 ) ) {
                    d20 = 0;
                }
                let bonus = character.getIdentifyRollBonus( this.tradition_key ) || 0;
                character.doActionAfter( "event__stuff__identify_commit", {
                    "param__stuff__kind"   : this.kind,
                    "param__stuff__value"  : this.value,
                    "param__tradition__key": this.tradition_key,
                    "param__roll__d20"     : d20,
                    "param__roll__bonus"   : bonus,
                    "param__roll__total"  : bonus + d20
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
            "data-value" : this.value
        } ), this.getDomElement() );

        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "title" }, "Identifier une magie" ), container );

        let body = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-form-popup-body" } ), container );

        let name_row = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-form-popup-row" } ), body );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-form-popup-label" }, "Objet" ), name_row );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-edit-popup-name" }, STUFFS.baseNameOf( this.value ) ), name_row );

        if ( this.step === "roll" ) {
            this._computeRollHtml( body, character );
        }
        else {
            this._computeTraditionsHtml( body, character );
        }

        let actions = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "popup-up-actions" } ), container );
        if ( this.step === "roll" ) {
            // Le d20 est lu dans l'input au clic, jamais embarqué inline
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", {
                class  : "button popup-up-valid stuffs-identify-send",
                title  : "Envoyer la demande au MJ avec le total du jet",
                onclick: "MANAGER.EventManagerV2.doActionAfter(event,'event__stuff__identify_roll',{})"
            }, "Envoyer la demande" ), actions );
        }
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "button popup-up-cancel", onclick: "CONTROLLER.Character.doActionAfter('event__form__reset')" }, this.step === "roll" ? "Annuler" : "Quitter" ), actions );

        SERVICE.DOM.addElementTo( this.getDomElement(), document.querySelector( "body" ) );

    },

    //********************************************  ÉTAPE 1 : TRADITIONS   **************************************************//
    _computeTraditionsHtml: function ( body, character ) {

        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-identify-intro" },
            "10 minutes d'étude, puis un test de compétence contre le DD fixé par le MJ. "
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
            // La tradition choisie est lue en data attribute au clic
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", {
                class           : "button stuffs-identify-pick" + ( rank ? "" : " disabled" ),
                "data-tradition": trad.key,
                title           : rank ? "Choisir cette tradition puis lancer le jet" : "Il faut être au moins qualifié en " + trad.skill_label,
                onclick         : "if(!this.classList.contains('disabled')){MANAGER.EventManagerV2.doActionAfter(event,'event__stuff__identify_pick',{'param__tradition__key':this.getAttribute('data-tradition')})}"
            }, "Identifier" ), row );
        }
    },

    //********************************************  ÉTAPE 2 : LE JET   **************************************************//
    _computeRollHtml: function ( body, character ) {

        let info  = character.getIdentifyInfo( this.tradition_key );
        let bonus = character.getIdentifyRollBonus( this.tradition_key ) || 0;
        let rank  = info && MASTERY.isTrainedOrMore( info.rank ) ? MASTERY.getByShort( info.rank ) : null;

        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-identify-intro" },
            "Saisissez le résultat de votre d20 : le total du jet (bonus + d20) est envoyé au MJ avec la demande."
        ), body );

        let row = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-identify-tradition" } ), body );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "stuffs-identify-tradition-label" },
            info.tradition_label + " → " + info.skill_label ), row );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "stuffs-identify-tradition-rank" },
            ( rank ? rank.label + " (" + rank.short + ")" : "" ) + " · bonus +" + bonus ), row );

        let d20_row = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-form-popup-row stuffs-identify-roll-row" } ), body );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-form-popup-label" }, "Résultat du d20" ), d20_row );
        let input = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "input", {
            class : "stuffs-identify-d20",
            type  : "number",
            min   : "1",
            max   : "20",
            value : ""
        } ), d20_row );
        let total = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "stuffs-identify-total" }, "total envoyé : " + bonus ), d20_row );
        input.oninput = function () {
            let d20 = parseInt( input.value, 10 );
            total.textContent = "total envoyé : " + ( bonus + ( isNaN( d20 ) ? 0 : d20 ) );
        };
        input.focus();
    }
};
SERVICE.CLASS.addPrototype( CHARACTER.StuffIdentifyPopup, OBJECT.InterfaceHtml );
