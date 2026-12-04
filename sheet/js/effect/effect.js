"use strict";
/**
 * @class CHARACTER.Effect
 * @extends OBJECT.InterfaceHtml
 * @extends GS.OBJECT.PhaseInterface
 */
CHARACTER.Effect = function ( effect_name ) {
    this.init( effect_name );
};
CHARACTER.Effect.prototype = {
    init: function ( effect_name ) {
        this.dom_element = null;
        this.initPhase( EFFECT.PHASE.INACTIVE );
        this.name = effect_name;
        this.mods        = [];
    },
    //********************************************  GETTER SETTER  **************************************************//
    getUUID   : function () {
        return "effect__" + this.name;
    },
    getMods   : function () {
        return this.mods;
    },
    isActive  : function () {
        return this.isPhase( EFFECT.PHASE.ACTIVE );
    },
    setIsActive: function ( to_set ) {
        this.setPhaseOrPhase( to_set, EFFECT.PHASE.ACTIVE, EFFECT.PHASE.INACTIVE );
    },
    //********************************************  HTML   **************************************************//
    // The entry line of the Adjustments tab owns its DOM : the phase is
    // branched on it, the toggle flips data-current-phase in place. The
    // Combat tab renders its own read-only line from buildModsElement().
    // with_actions (Ajustements only) adds the gear (edit popup) and the ×
    computeHtml: function ( with_actions ) {
        if ( this.dom_element ) {
            return;
        }
        this.dom_element = SERVICE.DOM.createElement( "div", { class: "effect-entry", "data-uuid": this.getUUID() } );
        this.setPhaseDomElement( this.dom_element );
        let toggle = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", {
            class  : "level-up-row-toggle",
            title  : "Activer / désactiver l'effet",
            onclick: "MANAGER.EventManagerV2.doActionAfter(event,'event__effect__toggle',{'param__effect__uuid':this.parentNode.getAttribute('data-uuid')})"
        } ), this.dom_element );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "level-up-row-toggle-knob" } ), toggle );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "effect-name" }, this.name ), this.dom_element );
        SERVICE.DOM.addElementTo( this.buildModsElement(), this.dom_element );
        if ( with_actions ) {
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", {
                class  : "effect-edit",
                title  : "Modifier l'effet",
                onclick: "MANAGER.EventManagerV2.doActionAfter(event,'event__effect__open_edit_popup',{'param__effect__uuid':this.parentNode.getAttribute('data-uuid')})"
            }, "⚙" ), this.dom_element );
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", {
                class  : "effect-remove",
                title  : "Retirer l'effet",
                onclick: "MANAGER.EventManagerV2.doActionAfter(event,'event__effect__remove',{'param__effect__uuid':this.parentNode.getAttribute('data-uuid')})"
            }, "×" ), this.dom_element );
        }
    },
    // The entry re-renders after an edit (the mods changed) : the window
    // drops the built DOM, computeHtml rebuilds it and rebranches the phase
    resetHtml: function () {
        this.dom_element = null;
    },
    // One line per modified field, numbered (1), 2)…, with its optional note
    buildModsElement: function () {
        let box = SERVICE.DOM.createElement( "div", { class: "effect-mods" } );
        for ( let i = 0, _size_i = this.mods.length; i < _size_i; i++ ) {
            let mod   = this.mods[ i ];
            let field = EFFECT.getFieldByKey( mod.field );
            let chip  = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "effect-mod-chip" } ), box );
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "effect-mod-index" }, ( i + 1 ) + ")" ), chip );
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "effect-mod-field" }, ( field ? field.label : mod.field ) + " " ), chip );
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "effect-mod-value" }, EFFECT.formatSigned( mod.value ) + ( field && field.unit ? field.unit : "" ) ), chip );
            if ( mod.note ) {
                SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "effect-mod-note" }, " — " + mod.note ), chip );
            }
        }
        return box;
    },
    //********************************************  SAVE   **************************************************//
    getDataToSave: function () {
        return {
            "name"  : this.name,
            "mods"  : this.mods,
            "active": this.isActive()
        };
    },
    //********************************************  UPDATE DATA   **************************************************//
    setData: function ( key, value ) {
        switch ( key ) {
            case "name":
                this.name = value;
                break;
            case "mods":
                this.mods = value || [];
                break;
            case "active":
                this.setIsActive( !!value );
                break;
            default:
                console.warn( "[IGNORED DATA]", key, value );
        }
    }
};

SERVICE.CLASS.addPrototype( CHARACTER.Effect, OBJECT.InterfaceHtml );
SERVICE.CLASS.addPrototype( CHARACTER.Effect, GS.OBJECT.PhaseInterface );
