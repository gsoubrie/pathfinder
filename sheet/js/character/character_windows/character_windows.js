"use strict";
/**
 * @class CHARACTER.WindowGroup
 * @extends WINDOW_V2.ElementGroupFromData
 */
CHARACTER.WindowGroup           = function () {
    this.init( "character_group" );
};
CHARACTER.WindowGroup.prototype = {
    init               : function ( group_name ) {
        this.initCommon( group_name );
    },
    computeHtmlWithData: function ( character_object ) {
        this.addSpecific( new CHARACTER.GeneralWindow( this.getName() ), character_object );
        this.addSpecific( new CHARACTER.CombatWindow( this.getName() ), character_object );
        this.addSpecific( new CHARACTER.NotificationsWindow( this.getName() ), character_object );
        this.addSpecific( new CHARACTER.StuffsWindow( this.getName() ), character_object );
        this.addSpecific( new CHARACTER.NotesWindow( this.getName() ), character_object );
        this.addSpecific( new CHARACTER.LibraryWindow( this.getName() ), character_object );
        this.addSpecific( new CHARACTER.SpellsWindow( this.getName() ), character_object );
        this.addSpecific( new CHARACTER.LevelUpWindow( this.getName() ), character_object );
        this.addSpecific( new CHARACTER.AdjustmentsWindow( this.getName() ), character_object );
        // Aucune fenêtre n'est conditionnelle (décision utilisateur : tout
        // s'affiche, tout le temps)
        this.setActiveWindow( CHARACTER.GeneralWindow.NAME );
        this.computeHtml();
        let _windows_container = document.querySelector( ".character-sheet-windows" );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "save-button", title: "Sauvegarder le personnage", onclick: "MANAGER.EventManagerV2.doActionAfter(event,'event__save__open_popup')" }, "💾" ), _windows_container );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "load-button", title: "Charger un backup JSON", onclick: "MANAGER.EventManagerV2.doActionAfter(event,'event__load__open_popup')" }, "📂" ), _windows_container );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "autosave-countdown", "data-visible": "0", title: "Sauvegarde automatique planifiée — clic pour sauvegarder maintenant", onclick: "MANAGER.EventManagerV2.doActionAfter(event,'event__loot_auto_save__now')" } ), _windows_container );
        SERVICE.DOM.addElementTo( this.getDomElement(), _windows_container );
        this.computeHtmlTargets( document.querySelector( ".characters-sheet-content" ) );
    },
    addSpecific        : function ( to_add, character_object ) {
        this.add( to_add );
        to_add.setCountersParent( this );
        to_add.computeHtmlWithData( character_object );
        return to_add;
    }
};

SERVICE.CLASS.addPrototype( CHARACTER.WindowGroup, WINDOW_V2.ElementGroupFromData );