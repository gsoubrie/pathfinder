"use strict";

// ─────────────────────────────────────────────────────────────────────────────
// CHARACTER.AdjustmentsWindow
// Onglet "Ajustements" : le point neutre d'édition du personnage. Une
// section par catégorie (ADJUSTMENT.KINDS), chaque entrée porte sa valeur et
// son explication libre, le retrait vit ici. La valeur se choisit dans un
// SÉLECTEUR quand une liste existe (le choix, le filtre ou son Entrée ne
// font que positionner la valeur en attente — le + seul crée l'entrée),
// en champ libre sinon ; l'explication reste toujours libre et se modifie
// sur chaque entrée après création. Le reste de la feuille reste lecture :
// les zones consomment getValuesByKind.
// ─────────────────────────────────────────────────────────────────────────────
/**
 * @class CHARACTER.AdjustmentsWindow
 * @extends WINDOW_V2.ElementFromData
 */
CHARACTER.AdjustmentsWindow = function ( parent_name ) {
    this.initSpecific( CHARACTER.AdjustmentsWindow.NAME, parent_name, "Ajustements" );
};
CHARACTER.AdjustmentsWindow.prototype = {
    initSpecific: WINDOW_V2.ElementFromData.initSpecific,

    //********************************************  EVENT LISTENER  **************************************************//
    doActionAfter: function ( event_name, params ) {
        switch ( event_name ) {
            case "event__level_up__select_boost_rule":
                CONTROLLER.Character.current_character.doActionAfter( event_name, params );
                this._refreshContent();
                return;
            case "event__adjustment__add":
            case "event__adjustment__remove":
            case "event__adjustments__changed":
            case "event__free_archetype__changed":
            case "event__dream_mode__changed":
                this._refreshContent();
                break;
            case "event__adjustment__toggle_selector": {
                let component = this.selector_components[ params[ "param__adjustment__kind" ] ];
                if ( component ) {
                    component.toggleState();
                }
                return;
            }
            case "event__adjustment__pick": {
                let pick_kind  = params[ "param__adjustment__kind" ];
                let pick_value = params[ "param__choice_value" ];
                // Sélecteur de niveau d'une entrée existante : la cible du
                // rendu (entry_level_targets) donne le kind/la valeur réels,
                // jamais inline — le changement part tout de suite par edit_level
                if ( pick_kind.indexOf( "entry_level_" ) === 0 ) {
                    let target = this.entry_level_targets[ pick_kind ];
                    if ( target ) {
                        CONTROLLER.Character.current_character.doActionAfter( "event__adjustment__edit_level", {
                            "param__adjustment__kind" : target.kind,
                            "param__adjustment__value": target.value,
                            "param__adjustment__level": pick_value
                        } );
                    }
                    let entry_component = this.selector_components[ pick_kind ];
                    if ( entry_component ) {
                        entry_component.setSelectedName( pick_value );
                        entry_component.hidePopup();
                    }
                    return;
                }
                this._pickValue( pick_kind, pick_value );
                return;
            }
            case "event__adjustment__commit": {
                this._commitAddRow( params[ "param__adjustment__kind" ] );
                return;
            }
            case "event__adjustment__remove_trait": {
                this._removeTrait( params[ "param__adjustment__kind" ], params[ "param__adjustment__trait" ] );
                return;
            }
            // Enter validates the value like a pick (exact match takes the
            // canonical name, otherwise the raw filter text becomes the
            // value as if it existed) — the entry waits for the +, the
            // user writes its explanation in between
            case "event__adjustment__filter_enter": {
                let kind      = params[ "param__adjustment__kind" ];
                // Le sous-sélecteur du rang (mastery__rank) vit dans la
                // section mastery : on passe par le composant quand il existe
                let component = this.selector_components[ kind ];
                let container = component ? component.getDomElement() : this._getKindContainer( kind );
                if ( !container ) {
                    return;
                }
                let value   = params[ "param__filter_value" ];
                let options = container.querySelectorAll( ".single-select-option" );
                let matched = false;
                for ( let i = 0, _size_i = options.length; i < _size_i; i++ ) {
                    if ( options[ i ].getAttribute( "data-value" ).toLowerCase() === value.toLowerCase() ) {
                        value = options[ i ].getAttribute( "data-value" );
                        matched = true;
                        break;
                    }
                }
                // Connaissances : un label inconnu du filtre est accepté
                // comme label personnalisé, normalisé en « Connaissance … »
                // pour rester cohérent avec les lores connus (affichage
                // Général, saves)
                if ( !matched && kind === "lore" ) {
                    value = value.trim();
                    if ( value && value.toLowerCase().indexOf( "connaissance" ) !== 0 ) {
                        value = "Connaissance " + value;
                    }
                }
                this._pickValue( kind, value );
                return;
            }
            case "event__effect__add":
            case "event__effect__remove":
                this._refreshEffectsList();
                break;
            // L'édition par la roue crantée change les champs modifiés :
            // la liste se re-rend sur l'état frais (chaque entrée possède
            // son DOM, il faut le lâcher avant de re-rendre)
            case "event__effect__edit":
                this._refreshEffectsList( true );
                break;
            // La phase de l'entrée met à jour son DOM en place (data-current-phase)
            case "event__effect__toggle":
                break;
            case "event__effect__add_mod_row":
                this._addEffectModRow();
                return;
            case "event__effect__remove_mod_row": {
                let row = params[ "param__dom_element" ];
                if ( row ) {
                    SERVICE.DOM.removeElement( row );
                }
                return;
            }
            // Le champ d'une ligne change : la cellule Valeur se rebâtit
            // (select de mode présent ou non selon le champ)
            case "event__effect__mod_field_changed":
                EFFECT.buildModValueCell( params[ "param__dom_element" ], null, "event__effect__mod_mode_changed" );
                return;
            // Le mode de valeur change (fixe <-> dés) : seul l'attribut
            // data-value-mode de la cellule bascule, les saisies sont gardées
            case "event__effect__mod_mode_changed": {
                let row = params[ "param__dom_element" ];
                if ( row ) {
                    SERVICE.DOM.setDataSet( row.querySelector( ".effect-mod-value-cell" ), "valueMode", row.querySelector( ".effect-mod-value-mode" ).value );
                }
                return;
            }
            case "event__effect__commit":
                this._commitEffectForm();
                return;
        }
        WINDOW_V2.Element.prototype.doActionAfter.call( this, event_name, params );
    },

    //********************************************  HTML   **************************************************//
    computeHtmlWithData: function ( character_object ) {
        this.selector_components  = {};
        this.pending_values       = {};
        this.entry_level_targets  = {};
        this._entry_level_counter = 0;
        this.content_dom_element_target = SERVICE.DOM.createElement( "div", { class: "adjustments-window" } );
        SERVICE.DOM.addElementToAfterEmpty( this.content_dom_element_target, this.dom_element_target );
        this._buildContent();
    },

    _refreshContent: function () {
        SERVICE.DOM.empty( this.content_dom_element_target );
        this.selector_components  = {};
        this.entry_level_targets  = {};
        this._entry_level_counter = 0;
        this._buildContent();
    },

    _buildContent: function () {
        let character_object = CONTROLLER.Character.current_character;
        let adjustments      = character_object.getAdjustments();
        this._buildAlternativeRulesSection( character_object );
        for ( let k = 0, _size_k = ADJUSTMENT.KINDS.length; k < _size_k; k++ ) {
            let kind_data = ADJUSTMENT.KINDS[ k ];
            // Un kind "in_section" ne rend pas sa propre section : il vit
            // comme sous-partie de sa section groupée (le bonus de
            // compétence dans la partie Compétences)
            if ( kind_data.in_section ) {
                continue;
            }
            let section = SERVICE.DOM.addElementTo(
                SERVICE.DOM.createElement( "div", { class: "adjustments-section", "data-kind": kind_data.key } ),
                this.content_dom_element_target
            );
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "adjustments-section-title" }, kind_data.label ), section );
            // Une section peut contenir plusieurs parties (Compétences :
            // Ajout de maîtrise + Bonus)
            let parts = [ kind_data ];
            for ( let p = 0, _size_p = ADJUSTMENT.KINDS.length; p < _size_p; p++ ) {
                if ( ADJUSTMENT.KINDS[ p ].in_section === kind_data.key ) {
                    parts.push( ADJUSTMENT.KINDS[ p ] );
                }
            }
            if ( parts.length > 1 ) {
                for ( let p = 0, _size_p = parts.length; p < _size_p; p++ ) {
                    this._buildKindPart( section, parts[ p ], adjustments );
                }
            }
            else {
                let entries = adjustments.getEntriesByKind( kind_data.key );
                for ( let e = 0, _size_e = entries.length; e < _size_e; e++ ) {
                    this._buildEntry( section, entries[ e ] );
                }
                this._buildAddRow( section, kind_data );
            }
        }
        this._buildEffectsSection();
    },

    _buildAlternativeRulesSection: function ( character_object ) {
        let section = SERVICE.DOM.addElementTo(
            SERVICE.DOM.createElement( "div", { class: "adjustments-section alternative-rules-section" } ),
            this.content_dom_element_target
        );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "adjustments-section-title" }, "Règles alternatives" ), section );
        let label    = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "label", {
            class: "alternative-rule-row",
            title: "Une prime d'attribut à chaque niveau (2, 3, 4, 5, 7, 8, 9, 10, 12, ...) au lieu de 4 primes aux niveaux 5, 10, 15, 20. Dans un bloc de 5 niveaux, une caractéristique ne peut être primée qu'une fois."
        } ), section );
        let checkbox = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "input", {
            class   : "alternative-rule-checkbox alternative-rule-boost-checkbox",
            type    : "checkbox",
            onchange: "MANAGER.EventManagerV2.doActionAfter(event,'event__level_up__select_boost_rule',{'param__boost_rule': this.checked ? 'variant' : 'standard'})"
        } ), label );
        checkbox.checked = character_object.getBoostRule() === CHARACTERISTICS.BOOST_RULE.VARIANT;
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "alternative-rule-label" }, "Primes d'attribut à chaque niveau" ), label );
        let free_label    = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "label", { class: "alternative-rule-row" } ), section );
        let free_checkbox = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "input", {
            class   : "alternative-rule-checkbox alternative-rule-free-checkbox",
            type    : "checkbox",
            onchange: "MANAGER.EventManagerV2.doActionAfter(event,'event__free_archetype__toggle_rule',{'param__free_archetype__active':this.checked})"
        } ), free_label );
        free_checkbox.checked = character_object.isFreeArchetypeRuleActive();
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "alternative-rule-label" }, "Archétype supplémentaire (niveau 2)" ), free_label );
        if ( character_object.isFreeArchetypeRuleActive() && character_object.getLevel() >= 2 ) {
            let field = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "alternative-rule-free-field" } ), section );
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "alternative-rule-label" }, "Archétype gratuit :" ), field );
            let free_name = character_object.getFreeArchetypeName();
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "button", {
                class  : "alternative-rule-free-choice",
                type   : "button",
                onclick: "MANAGER.EventManagerV2.doActionAfter(event,'event__free_archetype__goto_library')"
            }, free_name || "Choisir…" ), field );
        }
        let dream_label    = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "label", {
            class: "alternative-rule-row",
            title: "Débloque le mode de jeu « Rêve » : le bouton 🌙 Rêve apparaît dans la bande PV de l'onglet Aventure. Tant que le rêve est actif, les nouveaux objets et les gains d'argent vont au Vestibule des songes. Décocher pendant un rêve termine le rêve (Fin du rêve)."
        } ), section );
        let dream_checkbox = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "input", {
            class   : "alternative-rule-checkbox alternative-rule-dream-checkbox",
            type    : "checkbox",
            onchange: "MANAGER.EventManagerV2.doActionAfter(event,'event__dream_access__toggle',{'param__dream_access__active':this.checked})"
        } ), dream_label );
        dream_checkbox.checked = character_object.isDreamAccessActive();
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "alternative-rule-label" }, "Accès au monde onirique" ), dream_label );
    },

    // Une sous-partie de section (décision utilisateur : la partie
    // Compétences est unique, avec une sous-partie Ajout et une Bonus) :
    // titre de partie, entrées du kind, ligne d'ajout du kind
    _buildKindPart: function ( section, kind_data, adjustments ) {
        let part    = SERVICE.DOM.addElementTo(
            SERVICE.DOM.createElement( "div", { class: "adjustments-subsection", "data-kind": kind_data.key } ),
            section
        );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "adjustments-part-title" }, kind_data.part_label ), part );
        let entries = adjustments.getEntriesByKind( kind_data.key );
        for ( let e = 0, _size_e = entries.length; e < _size_e; e++ ) {
            this._buildEntry( part, entries[ e ] );
        }
        this._buildAddRow( part, kind_data );
    },

    // Le conteneur d'un kind : sa section, ou sa sous-partie quand le kind
    // vit dans une section groupée
    _getKindContainer: function ( kind_key ) {
        return this.content_dom_element_target.querySelector(
            ".adjustments-section[data-kind='" + kind_key + "'], .adjustments-subsection[data-kind='" + kind_key + "']"
        );
    },

    _buildEntry: function ( section, adjustment ) {
        let character = CONTROLLER.Character.current_character;
        let level_now = character ? character.getLevel() : 1;
        let active    = adjustment.isActiveAtLevel( level_now );
        let entry = SERVICE.DOM.addElementTo(
            SERVICE.DOM.createElement( "div", {
                class      : "adjustments-entry" + ( active ? "" : " adjustments-entry--inactive" ),
                "data-kind": adjustment.kind,
                "data-value": adjustment.value,
                "title"    : active ? "" : "Inactif tant que le niveau " + adjustment.level + " n'est pas atteint (niveau courant : " + level_now + ")"
            } ),
            section
        );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "adjustments-entry-value" }, adjustment.value ), entry );
        // Le niveau de déclenchement se choisit sur l'entrée même, dans un
        // sélecteur 1..20 affiché « Niveau N » : le choix part par le plat
        // (case pick, branche entry_level_ — kind et valeur résolus depuis
        // la cible du rendu, jamais inline)
        this._buildEntryLevelSelector( entry, adjustment );
        // L'explication reste modifiable sur l'entrée même, après création :
        // le changement part par le plat (kind et valeur lus sur le parent,
        // texte lu dans l'input au moment de l'événement, jamais inline)
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "input", {
            class      : "adjustments-entry-explanation",
            value      : adjustment.explanation,
            placeholder: ADJUSTMENT.EXPLANATION_PLACEHOLDER,
            onchange   : "MANAGER.EventManagerV2.doActionAfter(event,'event__adjustment__edit_explanation',{'param__adjustment__kind':this.parentNode.getAttribute('data-kind'),'param__adjustment__value':this.parentNode.getAttribute('data-value'),'param__adjustment__explanation':this.value})"
        } ), entry );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", {
            class  : "adjustments-entry-remove",
            title  : "Retirer",
            onclick: "MANAGER.EventManagerV2.doActionAfter(event,'event__adjustment__remove',{'param__adjustment__kind':'" + adjustment.kind + "','param__adjustment__value':this.parentNode.getAttribute('data-value')})"
        }, "×" ), entry );
    },

    // Sélecteur de niveau d'une entrée existante : clé positionnelle
    // (entry_level_N, embarquée en dur — sans apostrophe), la cible réelle
    // { kind, value } vit dans entry_level_targets et n'est lue qu'au pick
    _buildEntryLevelSelector: function ( entry, adjustment ) {
        let level_key = "entry_level_" + this._entry_level_counter;
        this._entry_level_counter++;
        this.entry_level_targets[ level_key ] = { "kind": adjustment.kind, "value": adjustment.value };
        let level_box = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", {
            class: "adjustments-entry-level",
            title: "Niveau à partir duquel cet ajustement s'applique"
        } ), entry );
        let component = new COMPONENT.SingleSelectFromData();
        component.addParamsForEvents( { "param__adjustment__kind": level_key } );
        component.setToggleEventName( "event__adjustment__toggle_selector" );
        component.setClickEventName( "event__adjustment__pick" );
        component.setOptions( ADJUSTMENT.getLevelOptions() );
        component.setSelectedName( "" + adjustment.level );
        component.computeHtml();
        this._markLevelSelector( component );
        SERVICE.DOM.addElementTo( component.getDomElement(), level_box );
        this.selector_components[ level_key ] = component;
    },

    // The add row follows the kind: selector when a list exists, free input
    // otherwise, the speed combines its mode selector with a meters input.
    // The + always commits : the picked selector value waits in
    // pending_values, the free values are read from the row at commit time —
    // nothing ever travels inline
    _buildAddRow: function ( section, kind_data ) {
        let add_row = SERVICE.DOM.addElementTo(
            SERVICE.DOM.createElement( "div", { class: "adjustments-add-row" } ),
            section
        );
        if ( kind_data.value_picker === "selector" || kind_data.value_picker === "speed" || kind_data.value_picker === "skill_bonus" ) {
            this._buildSelector( add_row, kind_data.key );
        }
        if ( kind_data.value_picker === "mastery" ) {
            // Trois contrôles : la compétence, le type de Artisanat/
            // Connaissance (révélé par le choix de la compétence), puis le
            // rang de qualification
            this._buildSelector( add_row, kind_data.key );
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "adjustments-mastery-qualifier" } ), add_row );
            this._buildSelector( add_row, kind_data.key + "__rank" );
            this._renderMasteryQualifier();
        }
        if ( kind_data.value_picker === "speed" ) {
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "input", {
                class      : "adjustments-add-input",
                placeholder: "Mètres",
                "data-name": "adjustment-meters"
            } ), add_row );
        }
        if ( kind_data.value_picker === "skill_bonus" ) {
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "input", {
                class      : "adjustments-add-input",
                placeholder: "+2",
                "data-name": "adjustment-bonus"
            } ), add_row );
        }
        if ( kind_data.value_picker === "attack" ) {
            // Une attaque naturelle (race, don...) : nom et dégâts saisis,
            // la caractéristique d'attaque choisie dans son sélecteur, et
            // ses traits choisis un par un dans leur sélecteur (les traits
            // posés s'affichent en chips retirables sous la ligne)
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "input", {
                class      : "adjustments-add-input",
                placeholder: kind_data.name_placeholder,
                "data-name": "adjustment-attack-name"
            } ), add_row );
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "input", {
                class      : "adjustments-add-input",
                placeholder: kind_data.damage_placeholder,
                "data-name": "adjustment-attack-damage"
            } ), add_row );
            this._buildSelector( add_row, kind_data.key + "__characteristic" );
            this._buildSelector( add_row, kind_data.key + "__traits" );
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", {
                class     : "adjustments-attack-traits",
                "data-kind": kind_data.key
            } ), section );
        }
        if ( kind_data.value_picker === "input" ) {
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "input", {
                class      : "adjustments-add-input",
                placeholder: kind_data.value_placeholder,
                "data-name": "adjustment-value"
            } ), add_row );
        }
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "input", {
            class      : "adjustments-add-input",
            placeholder: ADJUSTMENT.EXPLANATION_PLACEHOLDER,
            "data-name": "adjustment-explanation"
        } ), add_row );
        // Niveau de déclenchement de l'ajustement : sélecteur 1..20 affiché
        // « Niveau N » (défaut 1), en attente comme les autres sélecteurs,
        // lu au commit
        let level_box = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", {
            class      : "adjustments-add-level",
            title      : "Niveau à partir duquel cet ajustement s'applique (défaut 1)",
            "data-name": "adjustment-level"
        } ), add_row );
        this.pending_values[ "level" ] = "" + ADJUSTMENT.DEFAULT_LEVEL;
        this._buildSelector( level_box, "level" );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", {
            class  : "adjustments-add-button",
            title  : "Ajouter",
            onclick: "MANAGER.EventManagerV2.doActionAfter(event,'event__adjustment__commit',{'param__adjustment__kind':'" + kind_data.key + "'})"
        }, "+" ), add_row );
    },

    // Le sélecteur de niveau porte une classe marquee sur son conteneur, son
    // header, son filtre et ses options : les requêtes qui visent un
    // sélecteur de valeur l'excluent par :not(.single-select-*--level)
    _markLevelSelector: function ( component ) {
        let dom_element = component.getDomElement();
        dom_element.classList.add( "single-select-container--level" );
        let header = dom_element.querySelector( ".single-select-selector" );
        if ( header ) {
            header.classList.add( "single-select-selector--level" );
        }
        let filter = dom_element.querySelector( ".single-select-filter" );
        if ( filter ) {
            filter.classList.add( "single-select-filter--level" );
        }
        let options = dom_element.querySelectorAll( ".single-select-option" );
        for ( let i = 0, _size_i = options.length; i < _size_i; i++ ) {
            options[ i ].classList.add( "single-select-option--level" );
        }
    },

    _buildSelector: function ( add_row, kind_key ) {
        let component = new COMPONENT.SingleSelectFromData();
        component.addParamsForEvents( { "param__adjustment__kind": kind_key } );
        component.setToggleEventName( "event__adjustment__toggle_selector" );
        component.setClickEventName( "event__adjustment__pick" );
        // Le niveau n'a pas de valeur libre hors liste : pas d'Enter custom,
        // le comportement générique du filtre suffit
        if ( kind_key !== "level" ) {
            component.setFilterEnterEventName( "event__adjustment__filter_enter" );
        }
        // Le "?" par option quand une popup de données existe derrière le kind
        // (dons, divinité, actions) — la valeur de l'option part par
        // data-value au clic, jamais inline
        if ( kind_key === "feat" ) {
            component.setInfoEvent( "event__show_information__feat", {}, "param__feat_name" );
        }
        else if ( kind_key === "deity" ) {
            component.setInfoEvent( "event__show_information__deity", {}, "param__deity_name" );
        }
        else if ( kind_key === "action" ) {
            component.setInfoEvent( "event__show_information__action", {}, "param__action__name" );
        }
        component.setOptions( this._getKindOptions( kind_key ) );
        component.setSelectedName( this.pending_values[ kind_key ] );
        component.computeHtml();
        if ( kind_key === "level" ) {
            this._markLevelSelector( component );
        }
        SERVICE.DOM.addElementTo( component.getDomElement(), add_row );
        this.selector_components[ kind_key ] = component;
    },

    // The picked value waits in pending_values until the +, the header of
    // the selector follows in place. A "__traits" pick is a MULTI-pick: the
    // value appends to the traits array, the selector resets, the chips
    // re-render
    _pickValue: function ( kind, value ) {
        if ( kind.slice( -8 ) === "__traits" && value ) {
            let traits = this.pending_values[ kind ] || [];
            if ( traits.indexOf( value ) === -1 ) {
                traits.push( value );
            }
            this.pending_values[ kind ] = traits;
            let component = this.selector_components[ kind ];
            if ( component ) {
                component.setSelectedName( "" );
                component.hidePopup();
            }
            this._renderAttackTraitChips();
            return;
        }
        this.pending_values[ kind ] = value;
        let component = this.selector_components[ kind ];
        if ( component ) {
            component.setSelectedName( value );
            component.hidePopup();
        }
        // Le type de Artisanat/Connaissance suit la compétence : une autre
        // compétence réinitialise le type en attente, le sélecteur se rebâtit
        if ( kind === "mastery" ) {
            this.pending_values[ "mastery__qualifier" ] = null;
            this._renderMasteryQualifier();
        }
    },

    // A trait chip is removed by its × : the value rides the data-value of
    // the chip, read at click, never inline
    _removeTrait: function ( kind, trait ) {
        let traits = this.pending_values[ kind ] || [];
        this.pending_values[ kind ] = traits.filter( function ( t ) { return t !== trait; } );
        this._renderAttackTraitChips();
    },

    // Les traits d'attaque en attente rendent en chips retirables sous la
    // ligne d'ajout de la section Attaques
    _renderAttackTraitChips: function () {
        let box = this.content_dom_element_target ? this.content_dom_element_target.querySelector( ".adjustments-attack-traits" ) : null;
        if ( !box ) {
            return;
        }
        SERVICE.DOM.empty( box );
        let traits = this.pending_values[ "attack__traits" ] || [];
        for ( let i = 0, _size_i = traits.length; i < _size_i; i++ ) {
            let chip = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "adjustments-attack-trait", "data-value": traits[ i ], "title": "Informations sur ce trait", "onclick": "event.stopPropagation(); MANAGER.EventManagerV2.doActionAfter(event,'event__show_information__trait',{'param__trait__name':this.getAttribute('data-value')})" }, traits[ i ] ), box );
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", {
                class  : "adjustments-attack-trait-remove",
                title  : "Retirer ce trait",
                "data-trait": traits[ i ],
                onclick: "event.stopPropagation(); MANAGER.EventManagerV2.doActionAfter(event,'event__adjustment__remove_trait',{'param__adjustment__kind':'attack__traits','param__adjustment__trait':this.getAttribute('data-trait')})"
            }, "×" ), chip );
        }
    },

    // Le sélecteur de type ne vit que sur une compétence à qualifier
    // (Artisanat, Connaissance) : il apparait entre la compétence et le
    // rang, liste + libre comme les autres sélecteurs de la section
    _renderMasteryQualifier: function () {
        let container = this.content_dom_element_target.querySelector( ".adjustments-section[data-kind='mastery'] .adjustments-mastery-qualifier" );
        if ( !container ) {
            return;
        }
        SERVICE.DOM.empty( container );
        delete this.selector_components[ "mastery__qualifier" ];
        let skill = this.pending_values[ "mastery" ];
        if ( !skill ) {
            return;
        }
        let skill_data = SKILLS.isASkill( skill );
        if ( !skill_data || !skill_data.need_qualifier ) {
            return;
        }
        let component = new COMPONENT.SingleSelectFromData();
        component.addParamsForEvents( { "param__adjustment__kind": "mastery__qualifier" } );
        component.setToggleEventName( "event__adjustment__toggle_selector" );
        component.setClickEventName( "event__adjustment__pick" );
        component.setFilterEnterEventName( "event__adjustment__filter_enter" );
        component.setOptions( SKILLS.getQualifierList( skill ) );
        component.setSelectedName( this.pending_values[ "mastery__qualifier" ] );
        component.computeHtml();
        SERVICE.DOM.addElementTo( component.getDomElement(), container );
        this.selector_components[ "mastery__qualifier" ] = component;
    },

    _getKindOptions: function ( kind_key ) {
        // Niveau de déclenchement : 1..20, affiché « Niveau N »
        if ( kind_key === "level" ) {
            return ADJUSTMENT.getLevelOptions();
        }
        if ( kind_key === "language" ) {
            return RACES.getKnownLanguages();
        }
        if ( kind_key === "sense" ) {
            return ADJUSTMENT.getKnownSenses();
        }
        if ( kind_key === "lore" ) {
            return HISTORICS.getKnownLores();
        }
        if ( kind_key === "action" ) {
            return OBJECT.getKnownActions();
        }
        if ( kind_key === "deity" ) {
            return OBJECT.getKnownDeities();
        }
        if ( kind_key === "feat" ) {
            return DON.getKnownFeats();
        }
        if ( kind_key === "speed" ) {
            let to_return = [];
            for ( let i = 0, _size_i = ADJUSTMENT.SPEED_MODES.length; i < _size_i; i++ ) {
                to_return.push( { "name": ADJUSTMENT.SPEED_MODES[ i ] } );
            }
            return to_return;
        }
        // The boost carries its DISPLAY name : the entry reads as prose in
        // the tab, the label to key map will live with the consumption
        if ( kind_key === "characteristic_boost" ) {
            let to_return = [];
            for ( let i = 0, _size_i = CHARACTERISTICS.ENUM.length; i < _size_i; i++ ) {
                to_return.push( { "name": CHARACTERISTICS.ENUM[ i ].label } );
            }
            return to_return;
        }
        // Manual mastery: the 17 skills plus the defense masteries (a manual
        // entry can carry "Défense sans armure", consumed by the armor class),
        // then the qualification rank
        if ( kind_key === "mastery" ) {
            return CLASSES.getChoices( null, "amelioration_de_competence" ).entries.concat( MASTERY.getManualSlotOptions() );
        }
        if ( kind_key === "mastery__rank" ) {
            return ADJUSTMENT.MASTERY_RANKS;
        }
        // Skill bonus: the 17 skills (same list as the manual mastery)
        if ( kind_key === "skill_bonus" ) {
            return CLASSES.getChoices( null, "amelioration_de_competence" ).entries;
        }
        // Natural attack: the striking characteristic (Force, or Dextérité
        // with the finesse trait), displayed by its label like the boost
        if ( kind_key === "attack__characteristic" ) {
            let to_return = [];
            for ( let i = 0, _size_i = ADJUSTMENT.ATTACK_CHARACTERISTIC_KEYS.length; i < _size_i; i++ ) {
                to_return.push( { "name": CHARACTERISTICS[ ADJUSTMENT.ATTACK_CHARACTERISTIC_KEYS[ i ] ].label } );
            }
            return to_return;
        }
        // Natural attack traits : one pick = one trait chip (multi-pick)
        if ( kind_key === "attack__traits" ) {
            let to_return = [];
            for ( let i = 0, _size_i = ADJUSTMENT.ATTACK_TRAITS.length; i < _size_i; i++ ) {
                to_return.push( { "name": ADJUSTMENT.ATTACK_TRAITS[ i ] } );
            }
            return to_return;
        }
        return [];
    },

    // The window assembles the value from its own state and its row inputs,
    // then passes the plate to the character : no value ever travels inline
    // (the explanations carry apostrophes)
    _commitAddRow: function ( kind_key ) {
        let kind_data  = ADJUSTMENT.getKindData( kind_key );
        let section    = this._getKindContainer( kind_key );
        if ( !kind_data || !section ) {
            return;
        }
        let value = null;
        if ( kind_data.value_picker === "selector" ) {
            value = this.pending_values[ kind_key ];
        }
        else if ( kind_data.value_picker === "speed" ) {
            let meters_input = section.querySelector( '[data-name="adjustment-meters"]' );
            if ( this.pending_values[ kind_key ] && meters_input && meters_input.value ) {
                value = this.pending_values[ kind_key ] + " : " + meters_input.value + " mètres";
            }
        }
        else if ( kind_data.value_picker === "mastery" ) {
            // "Artisanat (alchimie) — Expert (E)" : la compétence — avec son
            // type quand elle en demande un (le + ne crée rien sans lui,
            // le choix explicite "Sans spécialité" laisse la compétence de
            // base nue) — puis le rang choisi
            let skill      = this.pending_values[ kind_key ];
            let qualifier = this.pending_values[ kind_key + "__qualifier" ];
            let rank      = this.pending_values[ kind_key + "__rank" ];
            let skill_data = skill ? SKILLS.isASkill( skill ) : false;
            let needs_type = !!( skill_data && skill_data.need_qualifier );
            if ( skill && ( !needs_type || qualifier ) ) {
                let skill_value = needs_type && qualifier !== SKILLS.NO_QUALIFIER_LABEL ? skill + " (" + qualifier + ")" : skill;
                value = rank ? skill_value + " — " + rank : skill_value;
            }
        }
        else if ( kind_data.value_picker === "skill_bonus" ) {
            // "Arcanes — +2" : la compétence choisie, puis le bonus saisi
            // (nombre signé) ; l'explication porte la source (objet, sort,
            // autre) — le bonus reste en lecture seule, le jet affiché
            // reste le jet brut
            let bonus_input = section.querySelector( '[data-name="adjustment-bonus"]' );
            let bonus_text  = bonus_input ? bonus_input.value.trim() : "";
            if ( this.pending_values[ kind_key ] && /^[+-]?\d+$/.test( bonus_text ) ) {
                value = this.pending_values[ kind_key ] + " — " + bonus_text;
            }
        }
        else if ( kind_data.value_picker === "attack" ) {
            // "Morsure — 1d6 perforant — FOR — Agile, Allonge" : le nom
            // saisi, les dégâts saisis, la caractéristique choisie (clé
            // résolue depuis son libellé), les traits choisis en chips —
            // l'attaque roulera sur le slot mains nues
            let name_input           = section.querySelector( '[data-name="adjustment-attack-name"]' );
            let damage_input         = section.querySelector( '[data-name="adjustment-attack-damage"]' );
            let characteristic_label = this.pending_values[ kind_key + "__characteristic" ];
            let characteristic_key   = characteristic_label ? CHARACTERISTICS.getKeyByLabel( characteristic_label ) : null;
            let traits               = this.pending_values[ kind_key + "__traits" ] || [];
            if ( name_input && damage_input && name_input.value.trim() && damage_input.value.trim() && characteristic_key ) {
                value = name_input.value.trim() + " — " + damage_input.value.trim() + " — " + characteristic_key;
                if ( traits.length ) {
                    value += " — " + traits.join( ", " );
                }
            }
        }
        else {
            let value_input = section.querySelector( '[data-name="adjustment-value"]' );
            if ( value_input ) {
                value = value_input.value;
            }
        }
        let explanation_input = section.querySelector( '[data-name="adjustment-explanation"]' );
        let level             = ADJUSTMENT.parseLevel( this.pending_values[ "level" ] );
        if ( value ) {
            let explanation = explanation_input ? explanation_input.value : "";
            // The picked values are consumed BEFORE the dispatch : the add
            // broadcast rebuilds the row synchronously, the rebuilt
            // selectors must return to their empty option
            this.pending_values[ kind_key ]                       = null;
            this.pending_values[ kind_key + "__qualifier" ]      = null;
            this.pending_values[ kind_key + "__rank" ]            = null;
            this.pending_values[ kind_key + "__characteristic" ]  = null;
            this.pending_values[ kind_key + "__traits" ]          = null;
            this.pending_values[ "level" ]                        = null;
            CONTROLLER.Character.current_character.doActionAfter( "event__adjustment__add", {
                "param__adjustment__kind"       : kind_key,
                "param__adjustment__value"      : value,
                "param__adjustment__explanation": explanation,
                "param__adjustment__level"      : level
            } );
        }
    },

    //********************************************  EFFECTS SECTION   **************************************************//
    // La section « Effets activables » : la liste des effets (chaque entrée
    // possède son DOM, la phase pilote l'interrupteur en place) puis le
    // formulaire de création (nom + lignes Champ/Valeur/Précision en
    // colonnes). Le Valider assemble et pose event__effect__add au
    // personnage — aucune valeur ne voyage inline (les apostrophes)
    _buildEffectsSection: function () {
        let section = SERVICE.DOM.addElementTo(
            SERVICE.DOM.createElement( "div", { class: "adjustments-section adjustments-section--effects", "data-kind": "effect" } ),
            this.content_dom_element_target
        );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "adjustments-section-title" }, "Effets activables" ), section );
        this.effects_list = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "effects-list" } ), section );
        this._refreshEffectsList();
        let form     = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "effect-form" } ), section );
        let name_row = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "effect-form-name-row" } ), form );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "effect-form-label" }, "Nom de l'effet :" ), name_row );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "input", {
            class     : "adjustments-add-input",
            type      : "text",
            "data-name": "effect-name"
        } ), name_row );
        let head = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "effect-mod-grid effect-mod-grid--head" } ), form );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", {}, "Champ" ), head );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", {}, "Valeur" ), head );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", {}, "Précision (optionnel)" ), head );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", {} ), head );
        this.effect_mod_rows = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "effect-mod-rows" } ), form );
        this._addEffectModRow();
        let actions = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "effect-form-actions" } ), form );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", {
            class  : "adjustments-add-button",
            title  : "Ajouter un champ modifié",
            onclick: "MANAGER.EventManagerV2.doActionAfter(event,'event__effect__add_mod_row')"
        }, "+ Ajouter un champ" ), actions );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", {
            class  : "adjustments-add-button",
            title  : "Créer l'effet",
            onclick: "MANAGER.EventManagerV2.doActionAfter(event,'event__effect__commit')"
        }, "Valider" ), actions );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "effect-form-error" } ), form );
    },

    _refreshEffectsList: function ( force ) {
        if ( !this.effects_list ) {
            return;
        }
        SERVICE.DOM.empty( this.effects_list );
        let effects = CONTROLLER.Character.current_character.getEffects().getAllEffects();
        for ( let i = 0, _size_i = effects.length; i < _size_i; i++ ) {
            if ( force ) {
                effects[ i ].resetHtml();
            }
            effects[ i ].computeHtml( true );
            SERVICE.DOM.addElementTo( effects[ i ].getDomElement(), this.effects_list );
        }
    },

    _addEffectModRow: function () {
        let options = "";
        for ( let i = 0, _size_i = EFFECT.FIELDS.length; i < _size_i; i++ ) {
            let field = EFFECT.FIELDS[ i ];
            options += "<option value=\"" + field.key + "\">" + field.label + ( field.unit ? " (" + field.unit.trim() + ")" : "" ) + "</option>";
        }
        let row = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "effect-mod-row effect-mod-grid" } ), this.effect_mod_rows );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "select", {
            class   : "effect-mod-field adjustments-add-input",
            onchange: "MANAGER.EventManagerV2.doActionAfter(event,'event__effect__mod_field_changed',{'param__dom_element':this.closest('.effect-mod-row')})"
        }, options ), row );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "effect-mod-value-cell" } ), row );
        EFFECT.buildModValueCell( row, null, "event__effect__mod_mode_changed" );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "input", { class: "effect-mod-note adjustments-add-input", type: "text" } ), row );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", {
            class  : "effect-mod-remove",
            title  : "Retirer ce champ",
            onclick: "MANAGER.EventManagerV2.doActionAfter(event,'event__effect__remove_mod_row',{'param__dom_element':this.parentNode})"
        }, "×" ), row );
    },

    // Le commit lit l'état du formulaire dans le DOM (nom, lignes champ /
    // valeur / précision), valide, puis pose l'effet au personnage par le
    // plat ; le formulaire revient à une ligne de champ vierge
    _commitEffectForm: function () {
        let section    = this.content_dom_element_target.querySelector( ".adjustments-section--effects" );
        if ( !section ) {
            return;
        }
        let error_box  = section.querySelector( ".effect-form-error" );
        let name_input = section.querySelector( '[data-name="effect-name"]' );
        let name       = name_input ? name_input.value.trim() : "";
        if ( !name ) {
            error_box.textContent = "Nommez l'effet (ex. Posture de la montagne).";
            return;
        }
        let mods = [];
        let rows = section.querySelectorAll( ".effect-mod-row" );
        for ( let i = 0, _size_i = rows.length; i < _size_i; i++ ) {
            let parsed = EFFECT.parseModRow( rows[ i ] );
            if ( parsed && parsed.error ) {
                error_box.textContent = parsed.error;
                return;
            }
            if ( parsed && parsed.mod ) {
                mods.push( parsed.mod );
            }
        }
        if ( !mods.length ) {
            error_box.textContent = "Ajoutez au moins un champ modifié (ex. CA +4).";
            return;
        }
        error_box.textContent = "";
        CONTROLLER.Character.current_character.doActionAfter( "event__effect__add", {
            "param__effect__name": name,
            "param__effect__mods": mods
        } );
        name_input.value = "";
        SERVICE.DOM.empty( this.effect_mod_rows );
        this._addEffectModRow();
    }
};

SERVICE.CLASS.addPrototype( CHARACTER.AdjustmentsWindow, WINDOW_V2.ElementFromData );
CHARACTER.AdjustmentsWindow.NAME = "adjustments_sheet";
