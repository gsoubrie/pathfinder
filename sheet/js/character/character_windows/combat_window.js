"use strict";
/**
 * @class CHARACTER.CombatWindow
 * @extends WINDOW_V2.ElementFromData
 */
CHARACTER.CombatWindow = function ( parent_name ) {
    this.initSpecific( CHARACTER.CombatWindow.NAME, parent_name, "Aventure" );
};

CHARACTER.CombatWindow.prototype = {
    // The current mode tab is a VIEW STATE of the window (never saved) :
    // Exploration at load (user decision)
    initSpecific: function ( name, parent_name, label ) {
        WINDOW_V2.ElementFromData.prototype.initSpecific.call( this, name, parent_name, label );
        this.current_mode  = COMBAT.DEFAULT_MODE;
    },

    //********************************************  EVENT LISTENER  **************************************************//

    doActionAfter: function ( event_name, params ) {
        switch ( event_name ) {
            // Les trois modales ont confirme : le journal se rafraichit
            // lui-meme (le domaine possede son conteneur), la bande PV
            // relit l'etat frais du domaine
            case "event__heal_modal__confirm":
            case "event__temp_hp_modal__confirm":
            case "event__damage_modal__confirm":
                this._refreshHealthBand( CONTROLLER.Character.current_character );
                break;
            // L'inventaire bouge : la classe d'armure et les lignes
            // d'attaque suivent (les events du domaine emportent l'etat
            // frais — la fenetre lit, elle ne calcule pas)
            case "event__stuff__add":
            case "event__stuff__remove":
            case "event__stuff__equip":
            case "event__stuff__set_location":
            case "event__stuff__set_slot":
            case "event__stuff__edit_current_hp":
                this._refreshCombatZones( CONTROLLER.Character.current_character );
                break;
            // Les actions du personnage (ajustements) bougent : la zone
            // Actions de combat suit ; un boost de caractéristique change
            // aussi les PV et les jets (CA, attaques, sauvegardes)
            case "event__adjustment__add":
            case "event__adjustment__remove":
            case "event__adjustments__changed":
            case "event__more_button":
            case "event__less_button":
                this._refreshHealthBand( CONTROLLER.Character.current_character );
                this._refreshCombatZones( CONTROLLER.Character.current_character );
                break;
            // Les effets activables bougent : la section Effets et les
            // valeurs qu'ils modifient suivent sur l'état frais
            case "event__effect__add":
            case "event__effect__remove":
            case "event__effect__toggle":
            case "event__effect__edit":
                this._refreshHealthBand( CONTROLLER.Character.current_character );
                this._refreshCombatZones( CONTROLLER.Character.current_character );
                break;
            // Le max PV a été recalculé hors des événements déjà suivis ici :
            // la bande PV suit en place
            case "event__health__max_changed":
                this._refreshHealthBand( CONTROLLER.Character.current_character );
                break;
            // Les points d'héroïsme ont bougé (−/+ dans la bande) : la bande suit
            case "event__heroism__changed":
                this._refreshHealthBand( CONTROLLER.Character.current_character );
                break;
            // Changement de race/héritage/classe : la vitesse, la CA et les
            // astérisques de bonus conditionnel suivent (l'héritage peut
            // porter ou retirer un bonus)
            case "event__form__element_changed":
                this._refreshHealthBand( CONTROLLER.Character.current_character );
                this._refreshCombatZones( CONTROLLER.Character.current_character );
                break;
            // The mode tabs swap the action column on the right and hide
            // the combat zones (Attaques/Incantation) in the activity modes ;
            // the Sorts restants zone stays visible in EVERY mode (it rides
            // data-has-spells, not data-current-mode). The mode state rides
            // data-current-mode, the CSS reads it
            case "event__combat__select_mode":
                this.current_mode = params[ "param__combat__mode" ];
                SERVICE.DOM.setDataSet( this.main_column, "currentMode", this.current_mode );
                this._updateModeTabs();
                this._refreshActionsZone( CONTROLLER.Character.current_character );
                break;
            // La préparation du jour bouge (choix, dépense, repos, nouveau
            // jour) : la zone des sorts restants suit sur l'état frais
            case "event__daily_spell__select_choice":
            case "event__daily_spell__toggle_spent":
            case "event__daily_spell__long_rest":
            case "event__daily_spell__new_day":

            // Le répertoire bouge (ajout/retrait d'un sort, tour de magie
            // compris) : le bloc des tours de magie suit aussi
            case "event__spell__add":

            case "event__spell__remove":

            // Le choix des tours de magie actifs (onglet Sorts) bouge :
            // le bloc des tours de magie de la zone suit
            case "event__cantrip__toggle":
                this._refreshRemainingSpellsZone( CONTROLLER.Character.current_character );
                break;
            case "click_on__window_navigation__done":
                if ( this.name === params[ "window_name" ] ) {
                    this._refreshHealthBand( CONTROLLER.Character.current_character );
                    this._refreshCombatZones( CONTROLLER.Character.current_character );
                }
                break;
        }
        WINDOW_V2.Element.prototype.doActionAfter.call( this, event_name, params );
    },

    //********************************************  HTML   **************************************************//

    computeHtmlWithData: function ( character_object ) {
        if ( !this.content_dom_element_target ) {
            this.content_dom_element_target = SERVICE.DOM.createElement( "div", { class: "combat-window" } );
            SERVICE.DOM.addElementToAfterEmpty( this.content_dom_element_target, this.dom_element_target );
            // Les onglets de mode en tête, puis deux colonnes : le contenu
            // de combat à gauche, la liste des actions à droite sur TOUTE
            // la hauteur de l'onglet
            this._computeModeTabs( this.content_dom_element_target );
            this.body_element = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-window-body" } ), this.content_dom_element_target );
            this.main_column = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-main-column" } ), this.body_element );
            SERVICE.DOM.setDataSet( this.main_column, "currentMode", this.current_mode );
            this._computeHealthBand( character_object );
            this._computeEffectsZone( character_object );
            this._computeReferenceZone( character_object );
            this._computeEquipmentZone( character_object );
            this._computeSavesZone( character_object );
            this._computeAttacksZone( this.main_column );
            this._computeSpellcastingZone( character_object );
            this._computeRemainingSpellsZone( this.main_column );
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-health-history-title" }, "Journal" ), this.main_column );
            let journal = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-health-history" } ), this.main_column );
            character_object.getHealth().getHistoryEntries().renderInto( journal );
            this._computeActionsZone( this.body_element );
        }
        this._refreshHealthBand( character_object );
        this._refreshCombatZones( character_object );
    },

    _computeHealthBand: function ( character_object ) {
        this.band_element = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-health-band" } ), this.main_column );
        let points        = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", {
            class  : "combat-health-points health-link",
            title  : "Détail du calcul des points de vie",
            onclick: "MANAGER.EventManagerV2.doActionAfter(event,'event__show_information__health')"
        } ), this.band_element );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-health-label" }, "Points de vie" ), points );
        this.dom_element_current_hp          = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "combat-health-points-value" } ), points );
        this.dom_element_health_percentage   = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "combat-health-percentage between-parentheses" } ), points );
        this.dom_element_death               = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "combat-health-death" }, "Mort" ), points );
        let temp = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-health-temp combat-health-temp--hidden" } ), this.band_element );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-health-label" }, "PV temporaires" ), temp );
        this.dom_element_temp_cell = temp;
        this.dom_element_temp_hp   = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "combat-health-temp-value" } ), temp );
        let actions = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-health-actions" } ), this.band_element );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "button", {
            class  : "combat-health-button combat-health-button--heal",
            onclick: "MANAGER.EventManagerV2.doActionAfter(event,'event__open_modal__hp_heal')"
        }, "Soigner" ), actions );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "button", {
            class  : "combat-health-button combat-health-button--temp",
            onclick: "MANAGER.EventManagerV2.doActionAfter(event,'event__open_modal__hp_temp')"
        }, "+ PV Temp" ), actions );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "button", {
            class  : "combat-health-button combat-health-button--damage",
            onclick: "MANAGER.EventManagerV2.doActionAfter(event,'event__open_modal__hp_damage')"
        }, "Dégâts" ), actions );
        // Points d'héroïsme : édition −/+ en jeu (max 3), la valeur vit sur
        // le personnage (save "point_heroism") ; le champ du Général suit
        let heroism = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-heroism" } ), this.band_element );
        // Libellé et valeur cliquables : popup « à quoi servent les points
        // d'héroïsme » (les boutons −/+ restent les seuls gestes d'édition)
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", {
            class   : "combat-health-label heroism-link",
            title   : "À quoi servent les points d'héroïsme ?",
            onclick : "MANAGER.EventManagerV2.doActionAfter(event,'event__show_information__heroism')"
        }, HEROISM.label_element ), heroism );
        this.dom_element_heroism_less = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "button", {
            class  : "combat-heroism-button combat-heroism-button--less",
            title  : "Dépenser un point d'héroïsme",
            onclick: "MANAGER.EventManagerV2.doActionAfter(event,'event__heroism__less')"
        }, "−" ), heroism );
        this.dom_element_heroism_value = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", {
            class   : "combat-heroism-value heroism-link",
            title   : "À quoi servent les points d'héroïsme ?",
            onclick : "MANAGER.EventManagerV2.doActionAfter(event,'event__show_information__heroism')"
        } ), heroism );
        this.dom_element_heroism_more = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "button", {
            class  : "combat-heroism-button combat-heroism-button--more",
            title  : "Gagner un point d'héroïsme",
            onclick: "MANAGER.EventManagerV2.doActionAfter(event,'event__heroism__more')"
        }, "+" ), heroism );
    },

    //********************************************  EFFECTS ZONE   **************************************************//

    // La section des effets activables (pas de titre de zone, le contenu se
    // suffit) : une ligne par effet avec l'interrupteur de la Progression,
    // les champs modifiés en colonne. La zone se re-rend sur l'état frais
    _computeEffectsZone: function ( character_object ) {

        this.effects_zone = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-effects-zone" } ), this.main_column );
        this.effects_list = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-effects-list" } ), this.effects_zone );
    },

    _refreshEffectsZone: function ( character_object ) {

        if ( !this.effects_list || !character_object ) {

            return;
        }
        SERVICE.DOM.empty( this.effects_list );
        let effects = character_object.getEffects().getAllEffects();
        if ( !effects.length ) {
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-effects-empty" }, "Aucun effet activable — créez-en un dans l'onglet Ajustements." ), this.effects_list );
            return;
        }
        for ( let i = 0, _size_i = effects.length; i < _size_i; i++ ) {
            this._buildEffectLine( effects[ i ] );
        }
    },

    _buildEffectLine: function ( effect ) {

        let entry = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", {
            class              : "effect-entry",
            "data-uuid"        : effect.getUUID(),
            "data-current-phase": effect.isActive() ? "SELECTED" : "RUNNING"
        } ), this.effects_list );
        let toggle = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", {
            class  : "level-up-row-toggle",
            title  : "Activer / désactiver l'effet",
            onclick: "MANAGER.EventManagerV2.doActionAfter(event,'event__effect__toggle',{'param__effect__uuid':this.parentNode.getAttribute('data-uuid')})"
        } ), entry );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "level-up-row-toggle-knob" } ), toggle );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "effect-name" }, effect.getName() ), entry );
        SERVICE.DOM.addElementTo( effect.buildModsElement(), entry );
    },

    // Pose la valeur d'une zone + le marqueur doré des effets actifs qui la
    // modifient (l'infobulle du marqueur cite chaque source et sa valeur)
    _setZoneValue: function ( dom_element, text, effect_bonus ) {

        SERVICE.DOM.empty( dom_element );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "combat-zone-value-text" }, text ), dom_element );
        if ( effect_bonus && effect_bonus.value ) {
            let titles = [];
            for ( let i = 0, _size_i = effect_bonus.contributions.length; i < _size_i; i++ ) {
                titles.push( effect_bonus.contributions[ i ].name + " : " + EFFECT.formatSigned( effect_bonus.contributions[ i ].value ) );
            }
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", {
                class: "effect-marker",
                title: titles.join( "\n" )
            }, "(" + EFFECT.formatSigned( effect_bonus.value ) + ")" ), dom_element );
        }
    },

    //********************************************  REFERENCE ZONE   **************************************************//

    // La ligne de reference de la fenetre : vitesse, initiative (elle roule
    // sur Perception) et classe d'armure — tout s'affiche des le debut, la
    // classe d'armure ouvre sa popup de sources
    _computeReferenceZone: function ( character_object ) {
        let zone     = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-reference-zone" } ), this.main_column );
        let speed    = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-reference-cell", "data-name": "speed" } ), zone );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-reference-label" }, "Vitesse" ), speed );
        this.dom_element_speed = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-reference-value" } ), speed );
        let initiative = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", {
            class  : "combat-reference-cell combat-reference-clickable",
            "data-name": "initiative",
            onclick: "MANAGER.EventManagerV2.doActionAfter(event,'event__show_information__masteries',{})"
        } ), zone );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-reference-label" }, "Initiative" ), initiative );
        this.dom_element_initiative = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-reference-value" } ), initiative );
        let armor_class = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", {
            class  : "combat-reference-cell combat-reference-clickable",
            "data-name": "armor_class",
            onclick: "MANAGER.EventManagerV2.doActionAfter(event,'event__show_information__armor_class',{})"
        } ), zone );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-reference-label" }, "Classe d'armure" ), armor_class );
        this.dom_element_armor_class = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-reference-value" } ), armor_class );
    },

    //********************************************  EQUIPMENT ZONE  **************************************************//

    // The character schema : one row per body slot (STUFF.SLOTS order,
    // every slot shows, the empty ones read "—"), the equipped pieces
    // grouped by slot, the affixed/etched pieces under their host, the
    // durability (Solidité · PV −/+ · SR) of the pieces that own HP
    _computeEquipmentZone: function ( character_object ) {
        this.equipment_zone = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-equipment-zone" } ), this.main_column );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-attacks-title" }, "Équipé" ), this.equipment_zone );
        this.equipment_list = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-equipment-list combat-schema" } ), this.equipment_zone );
    },

    _refreshEquipmentZone: function ( character_object ) {
        SERVICE.DOM.empty( this.equipment_list );
        let rows = character_object.getCombat().getEquipmentSlotsData( character_object );
        let rendered = 0;
        for ( let i = 0, _size_i = rows.length; i < _size_i; i++ ) {
            // Un emplacement vide ne rend aucune rangée
            if ( !rows[ i ].items.length && !rows[ i ].orphan_hosts.length ) {
                continue;
            }
            this._buildSchemaRow( this.equipment_list, rows[ i ] );
            rendered++;
        }
        // Rien d'équipé : une ligne grisée le dit sous le titre
        if ( !rendered ) {
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-schema-empty" }, "Rien d'équipé" ), this.equipment_list );
        }
    },

    _buildSchemaRow: function ( parent, row ) {
        let row_dom = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-schema-row", "data-slot": row.slot_key } ), parent );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-schema-slot-label" }, row.label ), row_dom );
        let items_dom = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-schema-slot-items" } ), row_dom );
        for ( let i = 0, _size_i = row.items.length; i < _size_i; i++ ) {
            this._buildSchemaItem( items_dom, row.items[ i ] );
        }
        // The affixed pieces whose host is not equipped still list under
        // their slot
        for ( let h = 0, _size_h = row.orphan_hosts.length; h < _size_h; h++ ) {
            this._buildSchemaHost( items_dom, row.orphan_hosts[ h ] );
        }
    },

    _buildSchemaItem: function ( parent, item ) {
        let entry    = item.entry;
        let item_dom = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-schema-item" } ), parent );
        let name_dom = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-schema-item-name" } ), item_dom );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "combat-schema-item-value" }, entry.value ), name_dom );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", {
            class      : "combat-attack-info",
            "data-value": entry.value,
            title      : "Détails de l'équipement",
            onclick    : "MANAGER.EventManagerV2.doActionAfter(event,'event__show_information__item',{'param__stuff__value':this.getAttribute('data-value')})"
        }, "?" ), name_dom );
        // The display traits of the piece : infobulle + chips sous le nom
        let traits = STUFFS.getTraits( entry.value );
        if ( traits.length ) {
            item_dom.setAttribute( "title", "Traits : " + traits.join( ", " ) );
            let traits_box = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-schema-item-traits" } ), item_dom );
            for ( let t = 0, _size_t = traits.length; t < _size_t; t++ ) {
                SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "combat-attack-trait", "data-value": traits[ t ], "title": "Informations sur ce trait", "onclick": "event.stopPropagation(); MANAGER.EventManagerV2.doActionAfter(event,'event__show_information__trait',{'param__trait__name':this.getAttribute('data-value')})" }, traits[ t ] ), traits_box );
            }
        }
        // The durability of the piece : Solidité · PV −/+ · SR — the −/+
        // send a delta, the identity rides the data attributes (the names
        // carry apostrophes, jamais inline)
        if ( item.hp ) {
            let hp_dom = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-schema-item-hp" + ( item.hp.current <= 0 ? " combat-schema-item-hp--destroyed" : "" ) } ), item_dom );
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "combat-schema-item-hardness" }, "Solidité " + item.hp.hardness ), hp_dom );
            let hp_buttons = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "combat-schema-hp-buttons" } ), hp_dom );
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", {
                class      : "combat-schema-hp-btn",
                "data-kind": entry.getKind(),
                "data-value": entry.value,
                "data-serial": entry.serial === null || entry.serial === undefined ? "" : String( entry.serial ),
                "data-delta": "-1",
                title      : "Un dégât de plus (l'objet perd 1 PV au-delà de sa Solidité)",
                onclick    : "MANAGER.EventManagerV2.doActionAfter(event,'event__stuff__edit_current_hp',{'param__stuff__kind':this.getAttribute('data-kind'),'param__stuff__value':this.getAttribute('data-value'),'param__stuff__serial':this.getAttribute('data-serial'),'param__delta':this.getAttribute('data-delta')})"
            }, "−" ), hp_buttons );
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "combat-schema-hp-value" }, item.hp.current + " / " + item.hp.max ), hp_buttons );
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", {
                class      : "combat-schema-hp-btn",
                "data-kind": entry.getKind(),
                "data-value": entry.value,
                "data-serial": entry.serial === null || entry.serial === undefined ? "" : String( entry.serial ),
                "data-delta": "1",
                title      : "Réparer (1 PV de plus)",
                onclick    : "MANAGER.EventManagerV2.doActionAfter(event,'event__stuff__edit_current_hp',{'param__stuff__kind':this.getAttribute('data-kind'),'param__stuff__value':this.getAttribute('data-value'),'param__delta':this.getAttribute('data-delta')})"
            }, "+" ), hp_buttons );
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "combat-schema-item-bt" }, "SR " + item.hp.bt ), hp_dom );
        }
        // The affixed/etched pieces ride under their host
        for ( let h = 0, _size_h = item.hosts.length; h < _size_h; h++ ) {
            this._buildSchemaHost( item_dom, item.hosts[ h ] );
        }
    },

    _buildSchemaHost: function ( parent, host_entry ) {
        let host_dom = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-schema-host" } ), parent );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "combat-schema-host-name" }, host_entry.value ), host_dom );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", {
            class      : "combat-attack-info",
            "data-value": host_entry.value,
            title      : "Détails de l'équipement",
            onclick    : "MANAGER.EventManagerV2.doActionAfter(event,'event__show_information__item',{'param__stuff__value':this.getAttribute('data-value')})"
        }, "?" ), host_dom );
    },

    //********************************************  SAVES ZONE   **************************************************//

    _computeSavesZone: function ( character_object ) {
        let zone = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-saves-zone" } ), this.main_column );
        for ( let i = 0, _size_i = COMBAT.SAVES.length; i < _size_i; i++ ) {
            let save = COMBAT.SAVES[ i ];
            let cell = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", {
                class  : "combat-save-cell combat-reference-clickable",
                "data-name": save.slot,
                onclick : "MANAGER.EventManagerV2.doActionAfter(event,'event__show_information__masteries',{})"
            } ), zone );
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "combat-save-label" }, save.label ), cell );
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "combat-save-value", "data-name": save.slot }, "" ), cell );
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "combat-save-bonus", "data-name": save.slot } ), cell );
        }
    },

    //********************************************  ATTACKS ZONE   **************************************************//

    // Un en-tête et une ligne par attaque : les mains nues plus chaque arme
    // EQUIPÉE — les colonnes partagent la meme grille fractionnaire (regle
    // de la zone jets, jamais d'auto)
    _computeAttacksZone: function ( parent_element ) {
        this.attacks_zone = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-attacks-zone" } ), parent_element );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-attacks-title" }, "Attaques" ), this.attacks_zone );
        this.attacks_header = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-attack-row combat-attack-row--header" } ), this.attacks_zone );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-attack-col combat-attack-col-name" }, "Arme" ), this.attacks_header );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-attack-col combat-attack-col-rank" }, "Rang" ), this.attacks_header );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-attack-col combat-attack-col-modifier" }, "Mod" ), this.attacks_header );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-attack-col combat-attack-col-roll" }, "Jet" ), this.attacks_header );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-attack-col combat-attack-col-damage" }, "Dégâts" ), this.attacks_header );
        this.attacks_list = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-attacks-list" } ), this.attacks_zone );
    },

    //********************************************  MODE TABS   **************************************************//

    // The three play modes in a chip row on top of the tab (same visual
    // language as the library subjects) : the selected state rides the
    // data-selected attribute, never a class
    _computeModeTabs: function ( parent_element ) {
        this.mode_tabs_element = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-mode-tabs" } ), parent_element );
        for ( let i = 0, _size_i = COMBAT.MODE_TABS.length; i < _size_i; i++ ) {
            let tab = COMBAT.MODE_TABS[ i ];
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", {
                class          : "combat-mode-tab",
                "data-mode"    : tab.key,
                "data-selected": this.current_mode === tab.key ? "true" : "false",
                onclick        : "MANAGER.EventManagerV2.doActionAfter(event,'event__combat__select_mode',{'param__combat__mode':this.getAttribute('data-mode')})"
            }, tab.label ), this.mode_tabs_element );
        }
    },

    _updateModeTabs: function () {
        let tabs = this.mode_tabs_element.querySelectorAll( ".combat-mode-tab" );
        for ( let i = 0, _size_i = tabs.length; i < _size_i; i++ ) {
            tabs[ i ].setAttribute( "data-selected", tabs[ i ].getAttribute( "data-mode" ) === this.current_mode ? "true" : "false" );
        }
    },

    //********************************************  ACTIONS ZONE   **************************************************//

    // La colonne de droite affiche les actions du mode actif (onglets de mode
    // en tête) : Combats = la carte de base plus les actions du personnage
    // identifiées comme combat ; Exploration/Intermède = les activités du
    // trait de mode. Pas de titre de zone (décision utilisateur Round 88),
    // mais un titre par partie avec une séparation visuelle entre les types ;
    // une ligne Nom | Coût, le NOM ouvre la popup ACTION (traits en infobulle
    // de la ligne)
    _computeActionsZone: function ( parent_element ) {
        this.actions_zone = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-actions-zone" } ), parent_element );
        this.actions_list = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-actions-list" } ), this.actions_zone );
    },

    _refreshActionsZone: function ( character_object ) {
        SERVICE.DOM.empty( this.actions_list );
        let sections = character_object.getCombat().getModeSections( character_object, this.current_mode );
        for ( let i = 0, _size_i = sections.length; i < _size_i; i++ ) {
            // Chaque catégorie est une PARTIE : bloc carte séparé des autres
            // (pattern de l'onglet Équipement), titre centré en tête
            let section_element = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-actions-section", "data-section": sections[ i ].key } ), this.actions_list );
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-actions-section-title" }, sections[ i ].label ), section_element );
            let lines = sections[ i ].lines;
            for ( let j = 0, _size_j = lines.length; j < _size_j; j++ ) {
                this._buildActionLine( section_element, lines[ j ] );
            }
        }
    },

    // La grille est partagée entre les lignes (regle des colonnes zone jets) :
    // chaque cellule porte sa classe de colonne, le DOM suit l'ordre des
    // colonnes (nom, coût). Le nom connu est cliquable : il ouvre la popup
    // ACTION (le nom part en data-value, jamais inline — les apostrophes)
    _buildActionLine: function ( parent, line ) {
        let row       = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-action-row", "data-section": line.section_key } ), parent );
        let name_attrs = {
            class : "combat-action-col combat-action-col-name",
            title : line.traits.join( ", " )
        };
        if ( line.known ) {
            name_attrs[ "class" ] += " combat-action-col-name--known";
            if ( line.by_uuid ) {
                // The popup opens by compendium uuid : the name is a feat in
                // the scraped compendium, not a combat action (Shield Block)
                name_attrs[ "data-uuid" ] = line.uuid;
                name_attrs[ "onclick" ]   = "MANAGER.EventManagerV2.doActionAfter(event,'event__show_information',{'param__object__uuid':this.getAttribute('data-uuid'),'param__object__label':this.textContent})";
            }
            else {
                name_attrs[ "data-value" ] = line.name;
                name_attrs[ "onclick" ]    = "MANAGER.EventManagerV2.doActionAfter(event,'event__show_information__action',{'param__action__name':this.getAttribute('data-value')})";
            }
        }
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", name_attrs, line.name ), row );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-action-col combat-action-col-cost" }, line.cost_label ), row );
    },

    //********************************************  SPELLCASTING ZONE   **************************************************//

    _computeSpellcastingZone: function ( character_object ) {
        this.spellcasting_zone = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-spellcasting-zone" } ), this.main_column );
    },

    //********************************************  REMAINING SPELLS ZONE   **************************************************//
    // La zone des sorts restants, visible dans TOUS les modes (Combats
    // compris — on lance ses sorts en combat) : un conteneur persistant,
    // rempli à chaque rafraîchissement. La visibilité suit data-has-spells
    // sur la zone (lanceur de sorts ou non), jamais une classe
    _computeRemainingSpellsZone: function ( parent_element ) {
        this.spells_remaining_zone = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", {
            class            : "combat-spells-remaining-zone",
            "data-has-spells": "false"
        } ), parent_element );
    },

    //********************************************  REFRESH   **************************************************//

    // Les zones relisent l'etat frais du personnage a chaque activation et
    // a chaque mouvement d'inventaire : les valeurs suivent en place, la
    // liste des attaques se reconstruit (ses lignes bougent)
    _refreshCombatZones: function ( character_object ) {
        if ( !this.dom_element_armor_class || !character_object ) {
            return;
        }
        this._refreshEffectsZone( character_object );
        this._refreshReferenceZone( character_object );
        this._refreshEquipmentZone( character_object );
        this._refreshSavesZone( character_object );
        this._refreshAttacksZone( character_object );
        this._refreshActionsZone( character_object );
        this._refreshSpellcastingZone( character_object );
        this._refreshRemainingSpellsZone( character_object );
    },

    _refreshReferenceZone: function ( character_object ) {
        let race        = character_object.getRace();
        let effects     = character_object.getEffects();
        let speed_base  = race.isSet() && race.speed !== undefined ? race.speed : null;
        let speed_bonus = effects.getActiveBonusByField( "vitesse" );
        this._setZoneValue( this.dom_element_speed, speed_base !== null ? RACES.formatSpeed( speed_base + speed_bonus.value ) : "—", speed_bonus );
        let masteries        = character_object.getMasteries();
        let initiative_bonus = effects.getActiveBonusByField( "initiative" );
        this._setZoneValue( this.dom_element_initiative, COMBAT.formatRoll( masteries.getRollModifier( character_object, COMBAT.INITIATIVE_ROLL ) + initiative_bonus.value ), initiative_bonus );
        let armor_bonus = effects.getActiveBonusByField( "ca" );
        this._setZoneValue( this.dom_element_armor_class, "" + EFFECT.formatNumber( character_object.getCombat().getArmorClassData( character_object ).value ), armor_bonus );
    },

    _refreshSavesZone: function ( character_object ) {
        let masteries = character_object.getMasteries();
        let combat     = character_object.getCombat();
        for ( let i = 0, _size_i = COMBAT.SAVES.length; i < _size_i; i++ ) {
            let save          = COMBAT.SAVES[ i ];
            let value_element = this.content_dom_element_target.querySelector( ".combat-save-value[data-name='" + save.slot + "']" );
            if ( !value_element ) {
                continue;
            }
            // Le jet affiché reste le jet BRUT : les bonus conditionnels ne
            // s'appliquent que contre des tentatives précises (le MJ les applique)
            let field_key    = EFFECT.getFieldKeyBySlot( save.slot );
            let effect_bonus = field_key ? character_object.getEffects().getActiveBonusByField( field_key ) : { "value": 0, "contributions": [] };
            let save_roll    = masteries.getRollModifier( character_object, {
                "slot"         : save.slot,
                "characteristic": save.characteristic
            } ) + effect_bonus.value;
            this._setZoneValue( value_element, COMBAT.formatRoll( save_roll ), effect_bonus );
            // L'astérisque n'apparaît que quand un bonus conditionnel actif
            // vise cette sauvegarde : il ouvre la popup explicative
            let bonus_cell = this.content_dom_element_target.querySelector( ".combat-save-bonus[data-name='" + save.slot + "']" );
            if ( !bonus_cell ) {
                continue;
            }
            SERVICE.DOM.empty( bonus_cell );
            if ( combat.getSaveBonusMarkers( character_object, save.slot ).length ) {
                SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", {
                    class      : "combat-save-bonus-marker",
                    "data-slot": save.slot,
                    title      : "Bonus conditionnel",
                    onclick    : "MANAGER.EventManagerV2.doActionAfter(event,'event__show_information__save_bonus',{'param__save__slot':this.getAttribute('data-slot')})"
                }, "*" ), bonus_cell );
            }
        }
    },

    _refreshAttacksZone: function ( character_object ) {
        SERVICE.DOM.empty( this.attacks_list );
        let combat = character_object.getCombat();
        let lines  = combat.getAttackLines( character_object );
        for ( let i = 0, _size_i = lines.length; i < _size_i; i++ ) {
            this._buildAttackLine( this.attacks_list, character_object, lines[ i ] );
        }
    },

    _buildAttackLine: function ( parent, character_object, attack_line ) {
        let combat      = character_object.getCombat();
        let rank        = attack_line.slot ? character_object.getMasteries().getFinalRank( character_object, attack_line.slot ) : null;
        let rank_data   = rank ? MASTERY.getByShort( rank ) : MASTERY.LIST.UNTRAINED;
        let row         = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-attack-row" } ), parent );
        let name_cell   = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-attack-col combat-attack-col-name" } ), row );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "combat-attack-name" }, attack_line.name ), name_cell );
        // Les traits d'une attaque naturelle (ajustement) rendent en chips
        // à côté du nom
        if ( attack_line.traits && attack_line.traits.length ) {
            let traits_box = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "combat-attack-traits" } ), name_cell );
            for ( let t = 0, _size_t = attack_line.traits.length; t < _size_t; t++ ) {
                SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "combat-attack-trait", "data-value": attack_line.traits[ t ], "title": "Informations sur ce trait", "onclick": "event.stopPropagation(); MANAGER.EventManagerV2.doActionAfter(event,'event__show_information__trait',{'param__trait__name':this.getAttribute('data-value')})" }, attack_line.traits[ t ] ), traits_box );
            }
        }
        if ( attack_line.is_stuff ) {
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", {
                class  : "combat-attack-info",
                "data-value": attack_line.name,
                title  : "Détails de l'arme",
                onclick: "MANAGER.EventManagerV2.doActionAfter(event,'event__show_information__item',{'param__stuff__value':this.getAttribute('data-value')})"
            }, "?" ), name_cell );
        }
        let rank_cell = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-attack-col combat-attack-col-rank" } ), row );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "combat-attack-rank " + rank_data.css }, rank_data.short ), rank_cell );
        let characteristic_value = character_object.getCharacteristics().getContentByUUID( attack_line.characteristic );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-attack-col combat-attack-col-modifier" }, attack_line.characteristic + " " + ( characteristic_value ? characteristic_value.getModifierValue() : 0 ) ), row );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-attack-col combat-attack-col-roll" }, COMBAT.formatRoll( combat.getAttackRoll( character_object, attack_line ) ) ), row );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-attack-col combat-attack-col-damage" }, attack_line.damage || "—" ), row );
    },

    _refreshSpellcastingZone: function ( character_object ) {
        SERVICE.DOM.empty( this.spellcasting_zone );
        let lines = character_object.getCombat().getSpellcastingLines( character_object );
        if ( !lines.length ) {
            return;
        }
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-attacks-title" }, "Incantation" ), this.spellcasting_zone );
        for ( let i = 0, _size_i = lines.length; i < _size_i; i++ ) {
            let line = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-spellcasting-line" } ), this.spellcasting_zone );
            let rank_data = MASTERY.getByShort( lines[ i ].rank );
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "combat-spellcasting-label" }, lines[ i ].label ), line );
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "combat-attack-rank " + rank_data.css }, rank_data.short ), line );
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "combat-spellcasting-value" }, lines[ i ].slot === "spell_dc" ? "" + EFFECT.formatNumber( lines[ i ].value ) : COMBAT.formatRoll( lines[ i ].value ) ), line );
        }
    },

    // La zone se reconstruit sur l'état frais du domaine : un non-lanceur ne
    // voit jamais la zone (data-has-spells false), un lanceur la voit avec
    // ses sorts préparés non dépensés, ou la ligne vide
    _refreshRemainingSpellsZone: function ( character_object ) {
        if ( !this.spells_remaining_zone || !character_object ) {
            return;
        }
        SERVICE.DOM.empty( this.spells_remaining_zone );
        let lines = character_object.getCombat().getRemainingSpellsData( character_object );
        if ( !lines ) {
            SERVICE.DOM.setDataSet( this.spells_remaining_zone, "hasSpells", "false" );
            return;
        }
        SERVICE.DOM.setDataSet( this.spells_remaining_zone, "hasSpells", "true" );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-attacks-title" }, COMBAT.REMAINING_SPELLS_TITLE ), this.spells_remaining_zone );
        if ( !lines.length ) {
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-spell-remaining-empty" }, COMBAT.REMAINING_SPELLS_EMPTY ), this.spells_remaining_zone );
        }
        for ( let i = 0, _size_i = lines.length; i < _size_i; i++ ) {
            this._buildRemainingSpellLine( this.spells_remaining_zone, lines[ i ] );
        }
        // Les tours de magie actifs (choisis dans l'onglet Sorts) : à
        // volonté, listés SANS bouton de dépense
        let cantrips = character_object.getCombat().getCantripsData( character_object );
        if ( cantrips.length ) {
            let block = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-cantrips-block" } ), this.spells_remaining_zone );
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-attacks-title" }, COMBAT.CANTRIPS_TITLE ), block );
            let list = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "combat-cantrips-list" } ), block );
            for ( let c = 0, _size_c = cantrips.length; c < _size_c; c++ ) {
                this._buildRemainingSpellLine( list, { "rank": 0, "name": cantrips[ c ].name } );
            }
        }
    },
    // Une ligne par sort restant : rang, nom, « ? » de popup spell — le nom
    // part en data-value lu au clic (les apostrophes), jamais inline
    _buildRemainingSpellLine: function ( parent, line ) {
        // Un sort préparé porte son emplacement (rang + index) : la ligne
        // gagne un bouton « Lancer » qui dépense l'emplacement. Un tour de
        // magie (rank 0) n'en a pas : il se lance à volonté
        let row_attrs = { class: "combat-spell-remaining-line" };
        if ( line.index !== undefined ) {
            row_attrs[ "data-rank" ]  = "" + line.rank;
            row_attrs[ "data-index" ] = "" + line.index;
        }
        let row = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", row_attrs ), parent );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "combat-spell-remaining-rank" }, line.rank === 0 ? COMBAT.CANTRIP_RANK_LABEL : "Rang " + line.rank ), row );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "combat-spell-remaining-name" }, line.name ), row );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", {
            class      : "combat-attack-info gs-link-information",
            "data-value": line.name,
            title      : "Information du sort",
            onclick    : "MANAGER.EventManagerV2.doActionAfter(event,'event__show_information__spell',{'param__spell__value':this.getAttribute('data-value')})"
        }, "?" ), row );
        if ( line.index !== undefined ) {
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", {
                class  : "combat-spell-cast-btn",
                title  : "Lancer le sort (dépense l'emplacement)",
                onclick: "MANAGER.EventManagerV2.doActionAfter(event,'event__daily_spell__toggle_spent',{'param__daily_spell__rank':this.closest('.combat-spell-remaining-line').getAttribute('data-rank'),'param__daily_spell__index':this.closest('.combat-spell-remaining-line').getAttribute('data-index')})"
            }, "Lancer" ), row );
        }
    },

    _refreshHealthBand: function ( character_object ) {
        if ( !this.dom_element_current_hp || !character_object ) {
            return;
        }
        let health = character_object.getHealth();
        let hp_bonus = character_object.getEffects().getActiveBonusByField( "pv_max" );
        this._setZoneValue( this.dom_element_current_hp, EFFECT.formatNumber( health.getCurrentHP() ) + " / " + EFFECT.formatNumber( health.getMaxHP() ), hp_bonus );
        this.dom_element_health_percentage.textContent = health.getHealthPercentage() + "%";
        this.dom_element_temp_hp.textContent           = "" + health.getTempHP();
        // Mode mort : PV < 0, l'état vit dans la data de la bande, le CSS peint
        SERVICE.DOM.setDataSet( this.band_element, "healthState", health.isDead() ? "dead" : "ok" );
        // La cellule ne se montre qu'avec des PV temporaires (0 = masquée)
        this.dom_element_temp_cell.classList.toggle( "combat-health-temp--hidden", health.getTempHP() <= 0 );
        let heroism_value = character_object.getPointHeroism();
        this.dom_element_heroism_value.textContent = heroism_value + " / " + HEROISM.max;
        this.dom_element_heroism_less.disabled = heroism_value <= 0;
        this.dom_element_heroism_more.disabled = heroism_value >= HEROISM.max;
    }
};

SERVICE.CLASS.addPrototype( CHARACTER.CombatWindow, WINDOW_V2.ElementFromData );

CHARACTER.CombatWindow.NAME = "combat_sheet";
