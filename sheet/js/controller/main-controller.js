"use strict";
CONTROLLER.Main = (function ( self ) {
    //********************************************  INIT  **************************************************//
    self.init          = function () {
        SERVICE.VIEWPORT.init();
        CONTROLLER.Character.init();
        self.popups_object = new OBJECT.PopupRenderers();
    };
    //********************************************  EVENT LISTENER  **************************************************//
    self.doActionAfter = function ( event_name, params ) {
        switch ( event_name ) {
            case "event__show_information":
            case "event__show_information__class_ability":
            case "event__show_information__masteries":
            case "event__show_information__skill_actions":
            case "event__show_information__feat":
            case "event__show_information__deity":
            case "event__show_information__choice":
            case "event__show_information__item":
            case "event__show_information__action":
            case "event__show_information__spell":
            case "event__show_information__spell_slots":
            case "event__show_information__health":
            case "event__show_information__armor_class":
            case "event__show_information__save_bonus":
            case "event__show_information__heroism":
            case "event__show_information__trait":
            case "event__popup__close":
                self.popups_object.doActionAfter( event_name, params );
                return;
        }
        CONTROLLER.Character.doActionAfter( event_name, params );
    };
    return self;
})
( CONTROLLER.Main || {} );

CONTROLLER.DistributorControllerManager.getController = function () {
    return CONTROLLER.Main;
};

document.addEventListener( "DOMContentLoaded", function ( e ) {
    CONTROLLER.Main.init();
} );