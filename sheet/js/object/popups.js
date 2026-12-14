"use strict";
/**
 * @class OBJECT.PopupRenderers
 * @extends OBJECT.InterfaceHtml
 * @extends GS.OBJECT.PhaseInterface
 */
OBJECT.PopupRenderers = function () {
    this.init();
};
OBJECT.PopupRenderers.prototype = {
    init: function () {
        this.initContents();
    },
    //********************************************  EVENT LISTENER  **************************************************//
    doActionAfter: function ( event_name, params ) {
        switch ( event_name ) {
            case "event__show_information":
                let object_data = OBJECT.COMPENDIUM[ params[ "param__object__uuid" ] ];
                // A link to an entry the sheet does not index (bestiary page,
                // journal...) still opens a popup carrying the link label
                if ( !object_data && params[ "param__object__label" ] ) {
                    object_data = {
                        "id"          : params[ "param__object__uuid" ],
                        "category"    : null,
                        "text"        : params[ "param__object__label" ],
                        "element_type": null,
                        "traits"      : [],
                        "description" : "<p>Référence du compendium source non indexée dans la feuille (id " + params[ "param__object__uuid" ] + ").</p>"
                    };
                }
                let existing_popup = object_data ? this._openPopup( object_data ) : null;
                if ( existing_popup ) {
                    existing_popup.doActionAfter( event_name, params );
                }
                return;
            case "event__show_information__class_ability":
                let ability_data = CLASSES.getAbilityInformation( params[ "param__class_name" ], params[ "param__ability_key" ] );
                let ability_popup = ability_data ? this._openPopup( ability_data ) : null;
                if ( ability_popup ) {
                    ability_popup.doActionAfter( "event__show_information", params );
                }
                return;
            case "event__show_information__masteries":
                let character = CONTROLLER.Character.current_character;
                let masteries_data = character ? character.getMasteries().getInformationData( character ) : null;
                if ( !masteries_data ) {
                    return;
                }
                // Les maîtrises sont un état du personnage : la popup est
                // reconstruite a chaque ouverture, jamais servie du cache
                if ( this.getContentByUUID( masteries_data[ "id" ] ) ) {
                    this.removeContent( masteries_data[ "id" ], null, true );
                }
                let masteries_popup = this._openPopup( masteries_data );
                if ( masteries_popup ) {
                    masteries_popup.doActionAfter( "event__show_information", params );
                }
                return;
            case "event__show_information__skill_actions":
                let skill_key        = params[ "param__skill" ];
                let skill_character  = CONTROLLER.Character.current_character;
                let skill_data       = OBJECT.SKILL_ACTIONS ? OBJECT.SKILL_ACTIONS[ skill_key ] : null;
                if ( !skill_character || !skill_data ) {
                    return;
                }
                let skill_popup_data = skill_character.getMasteries().getSkillActionsInformationData( skill_character, skill_key, skill_data );
                // Les actions affichées dépendent du rang courant du personnage :
                // la popup est reconstruite a chaque ouverture, jamais servie du cache
                if ( this.getContentByUUID( skill_popup_data[ "id" ] ) ) {
                    this.removeContent( skill_popup_data[ "id" ], null, true );
                }
                let skill_popup = this._openPopup( skill_popup_data );
                if ( skill_popup ) {
                    skill_popup.doActionAfter( "event__show_information", params );
                }
                return;
            case "event__show_information__feat": {
                // Without a category (adjustments selector : the union of
                // every category), the category is resolved by name
                let feat_category = params[ "param__feat_category" ] || DON.getFeatCategoryByName( params[ "param__feat_name" ] );
                let feat_data     = params[ "param__feat_name" ] ? DON.getFeatInformation( feat_category, params[ "param__feat_name" ] ) : null;
                let feat_popup    = feat_data ? this._openPopup( feat_data ) : null;
                if ( feat_popup ) {
                    feat_popup.doActionAfter( "event__show_information", params );
                }
                return;
            }
            // The deity options of the adjustments selector carry the NAME :
            // resolved to its compendium entry, the same popup opens
            case "event__show_information__deity": {
                let deity_data  = params[ "param__deity_name" ] ? OBJECT.getDeityInformation( params[ "param__deity_name" ] ) : null;
                let deity_popup = deity_data ? this._openPopup( deity_data ) : null;
                if ( deity_popup ) {
                    deity_popup.doActionAfter( "event__show_information", params );
                }
                return;
            }
            // The class-feature data of a choice option is static : the
            // popup caches by its compendium uuid (patron of the feats)
            case "event__show_information__choice": {
                let choice_data = params[ "param__choice_value" ] ? CLASSES.getChoiceInformation( params[ "param__class_name" ], params[ "param__ability_key" ], params[ "param__choice_value" ] ) : null;
                let choice_popup = choice_data ? this._openPopup( choice_data ) : null;
                if ( choice_popup ) {
                    choice_popup.doActionAfter( "event__show_information", params );
                }
                return;
            }
            // The stuff data is static : the popup caches by its uuid
            case "event__show_information__item": {
                let stuff_data = params[ "param__stuff__value" ] ? STUFFS.getItemInformation( params[ "param__stuff__value" ] ) : null;
                let stuff_popup = stuff_data ? this._openPopup( stuff_data ) : null;
                if ( stuff_popup ) {
                    stuff_popup.doActionAfter( "event__show_information", params );
                }
                return;
            }
            // The action data is static : the popup caches by its compendium
            // uuid, resolved by the NAME of the entry (the values carry
            // apostrophes, they never travel inline)
            case "event__show_information__trait": {
                let trait_name  = params[ "param__trait__name" ] || "";
                let trait_entry = null;
                for ( let t = 0, _size_t = LIBRARY_TRAITS.length; t < _size_t; t++ ) {
                    if ( LIBRARY_TRAITS[ t ].name === trait_name ) {
                        trait_entry = LIBRARY_TRAITS[ t ];
                        break;
                    }
                }
                if ( !trait_entry ) {
                    // Old saves may carry the raw scraped key ("Two-hand"
                    // before the scraper normalized the hyphenated keys) :
                    // retry on the normalized form of the names
                    let _norm = trait_name.toLowerCase().replace( /[^a-z0-9à-ÿ]/gi, "" );
                    for ( let t = 0, _size_t = LIBRARY_TRAITS.length; t < _size_t && !trait_entry; t++ ) {
                        let _entry_norm = LIBRARY_TRAITS[ t ].name.toLowerCase().replace( /[^a-z0-9à-ÿ]/gi, "" );
                        let _key_norm   = String( LIBRARY_TRAITS[ t ].key || "" ).toLowerCase().replace( /[^a-z0-9]/gi, "" );
                        if ( _entry_norm === _norm || _key_norm === _norm ) {
                            trait_entry = LIBRARY_TRAITS[ t ];
                        }
                    }
                }
                let popup_data = {
                    "id"         : "trait__" + ( trait_entry ? trait_entry.key : trait_name ),
                    "category"   : "trait",
                    "text"       : trait_name,
                    "description": trait_entry ? trait_entry.description : "",
                    "traits"     : []
                };
                // état dynamique : reconstruite à chaque ouverture, jamais servie du cache
                if ( this.getContentByUUID( popup_data[ "id" ] ) ) {
                    this.removeContent( popup_data[ "id" ], null, true );
                }
                let trait_popup = this._openPopup( popup_data );
                if ( trait_popup ) {
                    trait_popup.doActionAfter( "event__show_information", params );
                }
                return;
            }
            case "event__show_information__action": {
                let action_data = params[ "param__action__name" ] ? OBJECT.getActionInformation( params[ "param__action__name" ] ) : null;
                let action_popup = action_data ? this._openPopup( action_data ) : null;
                if ( action_popup ) {
                    action_popup.doActionAfter( "event__show_information", params );
                }
                return;
            }
            // The spell data is static : the popup caches by its scraped uuid
            case "event__show_information__spell": {
                let spell_data = params[ "param__spell__value" ] ? SPELLS.getSpellInformation( params[ "param__spell__value" ] ) : null;
                let spell_popup = spell_data ? this._openPopup( spell_data ) : null;
                if ( spell_popup ) {
                    spell_popup.doActionAfter( "event__show_information", params );
                }
                return;
            }
            // The slot totals are a character state : the popup is rebuilt at
            // each opening, never served from the cache
            case "event__show_information__spell_slots": {
                let slots_character = CONTROLLER.Character.current_character;
                let slots_data      = slots_character ? slots_character.getSpellSlots().getInformationData( slots_character, params[ "param__spell__rank" ] === null || params[ "param__spell__rank" ] === undefined ? 0 : parseInt( params[ "param__spell__rank" ], 10 ) ) : null;
                if ( !slots_data ) {
                    return;
                }
                if ( this.getContentByUUID( slots_data[ "id" ] ) ) {
                    this.removeContent( slots_data[ "id" ], null, true );
                }
                let slots_popup = this._openPopup( slots_data );
                if ( slots_popup ) {
                    slots_popup.doActionAfter( "event__show_information", params );
                }
                return;
            }
            // Les sources du total PV sont un état du personnage : la popup
            // est reconstruite a chaque ouverture, jamais servie du cache
            case "event__show_information__health": {
                let health_character = CONTROLLER.Character.current_character;
                let health_data      = health_character ? health_character.getHealth().getInformationData( health_character ) : null;
                if ( !health_data ) {
                    return;
                }
                if ( this.getContentByUUID( health_data[ "id" ] ) ) {
                    this.removeContent( health_data[ "id" ], null, true );
                }
                let health_popup = this._openPopup( health_data );
                if ( health_popup ) {
                    health_popup.doActionAfter( "event__show_information", params );
                }
                return;
            }
            // La classe d'armure est un etat du personnage : la popup est
            // reconstruite a chaque ouverture, jamais servie du cache
            case "event__show_information__armor_class": {
                let armor_character = CONTROLLER.Character.current_character;
                let armor_data      = armor_character ? armor_character.getCombat().getArmorClassInformationData( armor_character ) : null;
                if ( !armor_data ) {
                    return;
                }
                if ( this.getContentByUUID( armor_data[ "id" ] ) ) {
                    this.removeContent( armor_data[ "id" ], null, true );
                }
                let armor_popup = this._openPopup( armor_data );
                if ( armor_popup ) {
                    armor_popup.doActionAfter( "event__show_information", params );
                }
                return;
            }
            // Les bonus conditionnels d'une sauvegarde sont un état du
            // personnage : la popup est reconstruite à chaque ouverture,
            // jamais servie du cache (patron health / armor_class)
            case "event__show_information__save_bonus": {
                let bonus_character = CONTROLLER.Character.current_character;
                let bonus_data      = bonus_character && params[ "param__save__slot" ] ? bonus_character.getCombat().getSaveBonusInformationData( bonus_character, params[ "param__save__slot" ] ) : null;
                if ( !bonus_data ) {
                    return;
                }
                if ( this.getContentByUUID( bonus_data[ "id" ] ) ) {
                    this.removeContent( bonus_data[ "id" ], null, true );
                }
                let bonus_popup = this._openPopup( bonus_data );
                if ( bonus_popup ) {
                    bonus_popup.doActionAfter( "event__show_information", params );
                }
                return;
            }
            // Les points d'héroïsme sont un état du personnage : la popup
            // est reconstruite à chaque ouverture, jamais servie du cache
            // (patron health / armor_class)
            case "event__show_information__heroism": {
                let heroism_character = CONTROLLER.Character.current_character;
                let heroism_data      = heroism_character ? heroism_character.getHeroismInformationData() : null;
                if ( !heroism_data ) {
                    return;
                }
                if ( this.getContentByUUID( heroism_data[ "id" ] ) ) {
                    this.removeContent( heroism_data[ "id" ], null, true );
                }
                let heroism_popup = this._openPopup( heroism_data );
                if ( heroism_popup ) {
                    heroism_popup.doActionAfter( "event__show_information", params );
                }
                return;
            }
            case "event__popup__close":
                this.getContentByUUID( params[ "param__popup__uuid" ] ).doActionAfter( event_name, params );
                return;
        }
    },

    _openPopup: function ( object_data ) {
        let to_return = this.getContentByUUID( object_data[ "id" ] );
        if ( !to_return ) {
            to_return = this.add( new OBJECT.PopupRenderer( object_data ) );
            to_return.computeHtml();
        }
        return to_return;
    }
};

SERVICE.CLASS.addPrototype( OBJECT.PopupRenderers, OBJECT.InterfaceContainer );
