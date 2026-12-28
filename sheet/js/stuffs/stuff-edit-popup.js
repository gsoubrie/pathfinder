"use strict";

// ─────────────────────────────────────────────────────────────────────────────
// CHARACTER.StuffEditPopup
// Popup d'ÉDITION d'une entrée d'équipement (la ROUE CRANTÉE de la ligne
// l'ouvre — retour utilisateur : TOUT est éditable ici, la ligne ne
// garde que ses colonnes de lecture). Elle vit sur le slot
// CONTROLLER.Character.edition_popup comme la popup d'ajout (mêmes
// classes, stylage partagé .stuffs-form-popup) : le nom en tête
// (l'objet ne se RENOMME pas — c'est son identité, le dataset scrape
// les siens), l'EMPLACEMENT par sélecteur (le déplacement reste un
// plat : la popup re-dispatche par le contrôleur vers les FENÊTRES,
// la fenêtre Équipement route au domaine et rafraîchit — l'entrée
// change de section), le LIEU quand l'emplacement est Entreposé
// (saisie au commit sur l'input, jamais inline : les textes portent
// des apostrophes), la QUANTITÉ (objets légers non équipés seulement —
// un objet porté ou d'encombrement >= 1 n'en a pas), les CARACTÉRISTIQUES DU TYPE (une
// SURCHARGE par entrée : la valeur saisie prévaut sur le scrapé, un
// input vidé RETOMBE sur la valeur scrapée ; un objet hors dataset
// gagne ainsi SES propres stats), le COMMENTAIRE libre. Valider
// applique et referme, Retirer supprime l'entrée (l'événement
// existant event__stuff__remove part au personnage, la fenêtre se
// rafraîchit) puis referme, Quitter referme sans rien changer. Le
// commit pose les événements DOMAINE D'ABORD (quantité, puis
// caractéristiques et emplacement qui rafraîchissent), le lieu ne
// s'édite QUE sur entreposage (l'entrée qui voyage ne perd pas son
// lieu, il se révèle au retour sur la section Entreposé).
// ─────────────────────────────────────────────────────────────────────────────
/**
 * @class CHARACTER.StuffEditPopup
 * @extends OBJECT.InterfaceHtml
 */
CHARACTER.StuffEditPopup = function ( kind, value, serial ) {
    this.init( kind, value, serial );
};
CHARACTER.StuffEditPopup.prototype = {
    init: function ( kind, value, serial ) {
        this.kind                    = kind;
        this.value                   = value;
        this.serial                  = ( serial === null || serial === undefined || serial === "" ) ? null : String( serial );
        this.selector_components     = {};
        this.pending_location        = null;
        this.pending_slot            = null;
        this.body_dom_element        = null;
        this.place_input             = null;
        this.comment_input           = null;
        this.quantity_input          = null;
        this.current_hp_input        = null;
        this.characteristic_inputs   = {};
        this.dream_origin            = false;
        let entry                    = CONTROLLER.Character.current_character.getStuffs().getStuffByAddress( kind, value, this.serial );
        if ( entry ) {
            this.pending_location = entry.location;
            this.pending_slot     = entry.getSlot();
            this.dream_origin     = entry.isDreamOrigin();
        }
        this.computeHtml();
    },
    //********************************************  EVENT LISTENER  **************************************************//
    close: function () {
        SERVICE.DOM.removeElement( this.getDomElement() );
    },
    doActionAfter: function ( event_name, params ) {
        switch ( event_name ) {
            case "event__stuff__toggle_edit_location_selector": {
                this.selector_components[ "location" ].toggleState();
                return;
            }
            case "event__stuff__pick_edit_location": {
                this._pickLocation( params[ "param__choice_value" ] );
                return;
            }
            case "event__stuff__toggle_edit_slot_selector": {
                this.selector_components[ "slot" ].toggleState();
                return;
            }
            case "event__stuff__pick_edit_slot": {
                this._pickSlot( params[ "param__choice_value" ] );
                return;
            }
            case "event__stuff__commit_edit": {
                this._commit();
                return;
            }
            case "event__stuff__commit_remove": {
                // The removal keeps its own event : the character routes
                // it to the domain and refreshes the windows, this popup
                // only closes
                CONTROLLER.Character.current_character.doActionAfter( "event__stuff__remove", {
                    "param__stuff__kind"  : this.kind,
                    "param__stuff__value" : this.value,
                    "param__stuff__serial": this.serial || ""
                } );
                CONTROLLER.Character.doActionAfter( "event__form__reset" );
                return;
            }
        }
    },
    //********************************************  HTML   **************************************************//
    computeHtml: function () {
        this.setDomElement( SERVICE.DOM.createElement( "div", { class: "popup" } ) );
        let container = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "edition-property-popup stuffs-form-popup stuffs-edit-popup" } ), this.getDomElement() );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "title" }, "Modifier un équipement" ), container );

        let body     = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-form-popup-body" } ), container );
        this.body_dom_element = body;
        let entry    = CONTROLLER.Character.current_character.getStuffs().getStuffByAddress( this.kind, this.value, this.serial );

        // The name stays read-only : it is the identity of the entry, the
        // dataset scrapes its own. An UNIDENTIFIED item shows its mundane
        // type only (same rule as the card : entry.getCardName)
        let name_row = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-form-popup-row" } ), body );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-form-popup-label" }, "Objet" ), name_row );
        let display_name = entry && entry.isUnidentified() ? entry.getCardName() : this.value;
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-edit-popup-name" }, display_name ), name_row );

        // The runes of a rune-composed name, as chips in the configuration
        // (read-only : the name is the identity of the entry) — same chips as
        // the card : an unidentified item shows only its revealed parts (rule
        // shared : STUFFS.displayedRuneParts)
        let name_runes = STUFFS.splitRunesOf( this.value );
        let rune_parts = entry ? STUFFS.displayedRuneParts( entry, name_runes ) : name_runes.bonuses;
        if ( rune_parts.length ) {
            let runes_row = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-form-popup-row stuffs-edit-popup-runes" } ), body );
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-form-popup-label" }, "Runes" ), runes_row );
            let runes_box = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "stuffs-entry-runes" } ), runes_row );
            for ( let r = 0, _size_r = rune_parts.length; r < _size_r; r++ ) {
                let rune_part   = rune_parts[ r ];
                let is_rune     = STUFFS.isRuneLabel( rune_part );
                let is_ellipsis = rune_part === "…";
                let attrs       = {
                    class      : "stuffs-entry-rune" + ( is_rune ? "" : ( is_ellipsis ? " stuffs-entry-rune--hidden" : " stuffs-entry-rune--free" ) ),
                    "data-value": rune_part,
                    title      : is_ellipsis ? "Runes non encore révélées" : ( is_rune ? "Informations sur cette rune" : "Bonus libre (hors dataset)" )
                };
                if ( is_rune ) {
                    attrs[ "data-rune" ] = rune_part + " (rune)";
                    attrs[ "onclick" ]   = "MANAGER.EventManagerV2.doActionAfter(event,'event__show_information__item',{'param__stuff__value':this.getAttribute('data-rune')})";
                }
                SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", attrs, rune_part ), runes_box );
            }
        }

        let location_row = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-form-popup-row stuffs-form-popup-location" } ), body );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-form-popup-label" }, "Emplacement" ), location_row );
        let location_component = new COMPONENT.SingleSelectFromData();
        location_component.setToggleEventName( "event__stuff__toggle_edit_location_selector" );
        location_component.setClickEventName( "event__stuff__pick_edit_location" );
        // The consumable belt is only offered to consumables (the domain
        // refuses the others too, this filter is the UI courtesy). Règle
        // onirique : un objet réel ne se dépose pas au Vestibule, un
        // onirique ne s'entrepose pas dans le monde réel (garde domaine
        // _canMoveToLocation derrière)
        let item_value = this.value;
        let is_dream   = this.dream_origin;
        let location_options = STUFF.LOCATIONS.filter( function ( location_data ) {
            if ( location_data.key === STUFF.BELT_LOCATION && !STUFFS.isConsumable( item_value ) ) {
                return false;
            }
            if ( location_data.key === STUFF.DREAM_LOCATION && !is_dream ) {
                return false;
            }
            if ( location_data.key === STUFF.STORED_LOCATION && is_dream ) {
                return false;
            }
            return true;
        } ).map( function ( location_data ) { return { "name": location_data.key, "label": location_data.label }; } );
        location_component.setOptions( location_options );
        location_component.setSelectedName( this.pending_location );
        location_component.computeHtml();
        SERVICE.DOM.addElementTo( location_component.getDomElement(), location_row );
        this.selector_components[ "location" ] = location_component;

        // The body slot of the equipped piece (the Combat schema draws
        // the character with it) : the selector offers the body slots
        // then the host slots ("Sur armure"...), the default is the
        // scraped usage of the model
        let slot_row = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-form-popup-row stuffs-form-popup-slot" } ), body );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-form-popup-label" }, "Emplacement du corps" ), slot_row );
        let slot_options = STUFF.SLOTS.map( function ( slot_data ) { return { "name": slot_data.key, "label": slot_data.label }; } );
        for ( let h = 0, _size_h = STUFF.HOST_SLOTS.length; h < _size_h; h++ ) {
            slot_options.push( { "name": STUFF.HOST_SLOTS[ h ].key, "label": STUFF.HOST_SLOTS[ h ].label } );
        }
        let slot_component = new COMPONENT.SingleSelectFromData();
        slot_component.setToggleEventName( "event__stuff__toggle_edit_slot_selector" );
        slot_component.setClickEventName( "event__stuff__pick_edit_slot" );
        slot_component.setOptions( slot_options );
        slot_component.setSelectedName( this.pending_slot );
        slot_component.computeHtml();
        SERVICE.DOM.addElementTo( slot_component.getDomElement(), slot_row );
        this.selector_components[ "slot" ] = slot_component;

        // The current HP of a piece with durability (the shields) : the
        // row only lives when the piece owns HP, the Combat schema edits
        // it with its −/+ buttons too
        if ( entry && entry.hasDurability() ) {
            let hp_row = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-form-popup-row stuffs-edit-popup-hp-row" } ), body );
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-form-popup-label" }, "PV actuels" ), hp_row );
            this.current_hp_input = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "input", {
                "class"     : "stuffs-form-popup-input stuffs-edit-popup-hp-input",
                "type"      : "number",
                "min"       : "0",
                "max"       : String( entry.getMaxHp() ),
                "title"     : "PV restants de l'objet (max " + entry.getMaxHp() + ", 0 = détruit)"
            }, "" ), hp_row );
            this.current_hp_input.value = String( entry.getCurrentHp() );
        }

        // The quantity row lives ONLY on a stackable entry (light, not
        // equipped — retour utilisateur 2026-12-16 : un objet porté ou
        // d'encombrement >= 1 est un exemplaire distinct, pas une quantité)
        if ( entry && entry.hasQuantity() ) {
            let quantity_row = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-form-popup-row" } ), body );
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-form-popup-label" }, "Quantité" ), quantity_row );
            this.quantity_input = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "input", {
                "class"     : "stuffs-form-popup-input stuffs-edit-popup-quantity-input",
                "type"      : "number",
                "min"       : "1",
                "title"     : "Nombre d'unités de cet objet, l'encombrement suit"
            }, "" ), quantity_row );
            this.quantity_input.value = String( entry.quantity );
        }

        // The place only describes a stored stuff : the row shows on the
        // stored location only, the data carries the state
        let place_row = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-form-popup-row stuffs-form-popup-place" } ), body );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-form-popup-label" }, "Lieu" ), place_row );
        this.place_input = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "input", {
            "class"      : "stuffs-form-popup-place-input",
            "placeholder": "Où l'objet est entreposé"
        }, "" ), place_row );

        // The characteristics of the kind, one row per inline field : the
        // input starts from the EFFECTIVE value (override or scraped) —
        // emptied, the override drops and the scraped value comes back
        let kind_data = STUFF.getKindData( this.kind );
        if ( kind_data && kind_data.inline_fields ) {
            for ( let f = 0, _size_f = kind_data.inline_fields.length; f < _size_f; f++ ) {
                let char_field  = kind_data.inline_fields[ f ];
                let char_row    = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-form-popup-row stuffs-edit-popup-char-row", "data-field": char_field } ), body );
                SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-form-popup-label" }, char_field ), char_row );
                let char_input  = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "input", {
                    "class"      : "stuffs-form-popup-input",
                    "placeholder": "Laissé vide : la valeur du dataset"
                }, "" ), char_row );
                if ( char_input && entry ) {
                    char_input.value = entry.getCharacteristicValue( char_field ) || "";
                }
                this.characteristic_inputs[ char_field ] = char_input;
            }
        }

        let comment_row = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-form-popup-row stuffs-form-popup-comment" } ), body );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-form-popup-label" }, "Commentaire" ), comment_row );
        this.comment_input = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "input", {
            "class"      : "stuffs-form-popup-comment-input",
            "placeholder": "Précision libre sur cet objet"
        }, "" ), comment_row );

        // The edit popup carries its entry states : the place and the
        // comment live on the domain, the inputs start from them
        if ( entry ) {
            if ( this.place_input ) {
                this.place_input.value = entry.place || "";
            }
            if ( this.comment_input ) {
                this.comment_input.value = entry.comment || "";
            }
        }
        SERVICE.DOM.setDataSet( this.body_dom_element, "stored", this.pending_location === "stored" );
        // Les actions vivent EN BAS de la popup, sous le corps
        let actions = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "popup-up-actions" } ), container );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "button popup-up-valid", onclick: "CONTROLLER.Character.doActionAfter('event__stuff__commit_edit')" }, "Valider" ), actions );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "button stuffs-edit-popup-remove-button", onclick: "CONTROLLER.Character.doActionAfter('event__stuff__commit_remove')" }, "Retirer" ), actions );
        // « Donner à… » : le bouton n'existe que quand Firestore est
        // configuré (le transfert écrit directement dans la feuille du
        // destinataire) et qu'aucune identification n'est en cours sur
        // l'objet (une demande envoyée au MJ bloque le don) ; l'identité
        // de l'objet voyage en data-* (les noms portent des apostrophes,
        // jamais inline)
        if ( REMOTE.Save.isConfigured() && !( entry && entry.isIdentifyPending() ) ) {
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", {
                class       : "button stuffs-edit-popup-transfer-button",
                "data-kind" : this.kind,
                "data-value": this.value,
                "data-serial": this.serial || "",
                onclick     : "MANAGER.EventManagerV2.doActionAfter(event,'event__stuff__open_transfer_popup',{'param__stuff__kind':this.getAttribute('data-kind'),'param__stuff__value':this.getAttribute('data-value'),'param__stuff__serial':this.getAttribute('data-serial')})"
            }, "Donner à…" ), actions );
        }
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "button popup-up-cancel", onclick: "CONTROLLER.Character.doActionAfter('event__form__reset')" }, "Quitter" ), actions );
        SERVICE.DOM.addElementTo( this.getDomElement(), document.querySelector( "body" ) );
    },
    //********************************************  DATA   **************************************************//
    _pickLocation: function ( location_key ) {
        if ( !STUFF.getLocationData( location_key ) ) {
            // The empty option leaves the current location : the edit
            // starts from an existing state, it does not fall back
            return;
        }
        this.pending_location = location_key;
        this.selector_components[ "location" ].setSelectedName( location_key );
        this.selector_components[ "location" ].hidePopup();
        SERVICE.DOM.setDataSet( this.body_dom_element, "stored", location_key === "stored" );
    },

    _pickSlot: function ( slot_key ) {
        // The empty option clears the slot : the piece falls back on "--"
        if ( slot_key !== "" && !STUFF.getSlotData( slot_key ) ) {
            return;
        }
        this.pending_slot = slot_key || null;
        this.selector_components[ "slot" ].setSelectedName( slot_key );
        this.selector_components[ "slot" ].hidePopup();
    },

    _commit: function () {
        if ( !STUFF.getLocationData( this.pending_location ) ) {
            return;
        }
        let stuffs_params = {
            "param__stuff__kind"  : this.kind,
            "param__stuff__value" : this.value,
            "param__stuff__serial": this.serial || ""
        };
        // The quantity lands FIRST (domain only, no rebuild) : the
        // refreshes that follow rebuild from the fresh state
        if ( this.quantity_input ) {
            CONTROLLER.Character.doActionAfter( "event__stuff__edit_quantity", Object.assign( {}, stuffs_params, { "param__stuff__quantity": this.quantity_input.value } ) );
        }
        // Each change keeps its own event — the characteristics and the
        // location part go through the windows broadcast (the equipment
        // window routes to the domain and refreshes : the entry changes
        // of section, its line shows the overrides), the titles follow
        // in place
        let characteristics_to_commit = {};
        let _char_keys    = Object.keys( this.characteristic_inputs );
        for ( let i = 0, _size_i = _char_keys.length; i < _size_i; i++ ) {
            if ( this.characteristic_inputs[ _char_keys[ i ] ] && this.characteristic_inputs[ _char_keys[ i ] ].value ) {
                characteristics_to_commit[ _char_keys[ i ] ] = this.characteristic_inputs[ _char_keys[ i ] ].value;
            }
        }
        CONTROLLER.Character.doActionAfter( "event__stuff__edit_characteristics", Object.assign( {}, stuffs_params, { "param__stuff__characteristics": characteristics_to_commit } ) );
        CONTROLLER.Character.doActionAfter( "event__stuff__set_location", Object.assign( {}, stuffs_params, { "param__stuff__location": this.pending_location } ) );
        // The slot is always committed : the empty pick clears a saved slot
        CONTROLLER.Character.doActionAfter( "event__stuff__set_slot", Object.assign( {}, stuffs_params, { "param__stuff__slot": this.pending_slot || "" } ) );
        if ( this.current_hp_input ) {
            CONTROLLER.Character.doActionAfter( "event__stuff__edit_current_hp", Object.assign( {}, stuffs_params, { "param__stuff__current_hp": this.current_hp_input.value } ) );
        }
        if ( this.pending_location === "stored" ) {
            CONTROLLER.Character.doActionAfter( "event__stuff__edit_place", Object.assign( {}, stuffs_params, { "param__stuff__place": this.place_input ? this.place_input.value : null } ) );
        }
        CONTROLLER.Character.doActionAfter( "event__stuff__edit_comment", Object.assign( {}, stuffs_params, { "param__stuff__comment": this.comment_input ? this.comment_input.value : null } ) );
        CONTROLLER.Character.doActionAfter( "event__form__reset" );
    }
};

SERVICE.CLASS.addPrototype( CHARACTER.StuffEditPopup, OBJECT.InterfaceHtml );
