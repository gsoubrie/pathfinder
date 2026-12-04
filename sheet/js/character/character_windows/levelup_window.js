"use strict";

// ─────────────────────────────────────────────────────────────────────────────
// CHARACTER.LevelUpWindow
// Onglet "Progression" : les caractéristiques (contenu de l'ancien onglet
// supprimé) en tête, puis la barre total PV + options de classe, puis le
// récapitulatif par niveau de l'historique — les entrées
// CHARACTER.LevelHistory rendent chacune leur section (computeHtml)
// et leurs lignes alimentent le compteur warnings de la fenêtre directement
// (chaîne ligne → fenêtre, branchée à chaque rendu). Les entrées
// d'ascendance (CHARACTER.AncestryLevelHistory) rendent leurs sections de
// don d'ascendance intercalées au niveau de leur palier, l'entrée
// CHARACTER.HistoricLevelHistory rend la section de l'historique au niveau 1.
// ─────────────────────────────────────────────────────────────────────────────
/**
 * @class CHARACTER.LevelUpWindow
 * @extends WINDOW_V2.ElementFromData
 */
CHARACTER.LevelUpWindow = function ( parent_name ) {
    this.initSpecific( CHARACTER.LevelUpWindow.NAME, parent_name, "Progression" );
};
CHARACTER.LevelUpWindow.prototype = {
    initSpecific: WINDOW_V2.ElementFromData.initSpecific,

    //********************************************  EVENT LISTENER  **************************************************//
    doActionAfter: function ( event_name, params ) {
        switch ( event_name ) {
            case "click_on__window_navigation__done":
                if ( this.name === params[ "window_name" ] ) {
                    SERVICE.DOM.empty( this.content_dom_element_target );
                    this._buildContent( params[ "param__current_character__object" ] );
                }
                break;
            case "event__level_up__toggle_skill":
            case "event__level_up__select_choice":
            case "event__level_up__toggle_selector":
            case "event__level_up__toggle_qualifier_selector":
            case "event__level_up__qualifier_filter_enter":
            case "event__level_up__lore_filter_enter":
            case "event__level_up__select_qualifier":
                // The line phase updates in place and the counter chain
                // refreshes the tab badge — but the jets table of this tab
                // reads the ranks live: it is refilled in place, no full
                // re-render of the tab
                CONTROLLER.Character.current_character.doActionAfter( event_name, params );
                if ( this._jets_table_dom ) {
                    this._buildJetsTable( CONTROLLER.Character.current_character );
                }
                break;
            case "event__form__element_changed":
                if ( params[ "param__property" ] === CLASSES.key_element || params[ "param__property" ] === RACES.key_element ) {
                    SERVICE.DOM.empty( this.content_dom_element_target );
                    this._buildContent( CONTROLLER.Character.current_character );
                }
                break;
            case "event__level_up__select_class":
                this._selected_class = params[ "param__class_name" ];
                this._refreshSelectorState();
                break;
            case "event__level_up__take_level":
            case "event__level_up__remove_level":
            case "event__level_up__select_boost_rule":
                CONTROLLER.Character.current_character.doActionAfter( event_name, params );
                SERVICE.DOM.empty( this.content_dom_element_target );
                this._buildContent( CONTROLLER.Character.current_character );
                break;
            case "event__level__toggle":
                SERVICE.DOM.empty( this.content_dom_element_target );
                this._buildContent( CONTROLLER.Character.current_character );
                break;
            // Le max PV a été recalculé (don « PV par niveau » validé/retiré,
            // niveau pris/retiré/désactivé, boost CON...) : la ligne PV suit
            // en place, sans réactivation de l'onglet
            case "event__health__max_changed": {
                let _life_value = this.content_dom_element_target ? this.content_dom_element_target.querySelector( ".level-up-life-total-value" ) : null;
                if ( _life_value ) {
                    _life_value.textContent = "Points de vie : " + CONTROLLER.Character.current_character.getHealth().getMaxHP();
                }
                break;
            }
            // The characteristics block lives in this window : a +/− on
            // a characteristic moves the additional lines (skills N + INT,
            // languages INT) in the domain, no tab activation follows —
            // the sections rebuild from the fresh state, same gesture as
            // the activation
            case "event__more_button":
            case "event__less_button":
                SERVICE.DOM.empty( this.content_dom_element_target );
                this._buildContent( CONTROLLER.Character.current_character );
                break;
        }
        WINDOW_V2.Element.prototype.doActionAfter.call( this, event_name, params );
    },

    //********************************************  HTML   **************************************************//
    computeHtmlWithData: function ( character_object ) {
        this.content_dom_element_target = SERVICE.DOM.createElement( "div", { class: "level-up-window" } );
        SERVICE.DOM.addElementToAfterEmpty( this.content_dom_element_target, this.dom_element_target );
        // Le contenu de l'onglet Caractéristiques (supprimé) vit en tête de la
        // Progression : ses compteurs rejoignent ceux de la fenêtre (le badge
        // vaut la somme des compteurs du contenu, règle des compteurs), le
        // bloc se construit UNE fois et survit aux re-renders — la fenêtre
        // vide sa cible à chaque activation, l'append déplace le bloc vivant
        character_object.getCharacteristics().setCountersParent( this );
        this._characteristics_dom = SERVICE.DOM.createElement( "div", { class: "characteristic-container" } );
        character_object.getCharacteristics().computeCharacteristicWindow( this._characteristics_dom );
        // La chaîne de compteurs ligne → fenêtre est branchée DÈS la création
        // de la fenêtre : le badge de l'onglet porte les warnings du
        // personnage chargé sans attendre l'activation de l'onglet
        // (setParent pousse la valeur courante au parent, et addElement
        // déduplique : le re-branchement à chaque rendu reste sans effet)
        this._wireHistoryCounters( character_object );
    },

    _wireHistoryCounters: function ( character_object ) {
        let histories = [ character_object.getLevelHistory(), character_object.getAncestryHistory(), character_object.getArchetypeHistory(), character_object.getHistoricHistory() ];
        for ( let h = 0, _size_h = histories.length; h < _size_h; h++ ) {
            let history = histories[ h ];
            for ( let e = 0, _size_e = history.getSize(); e < _size_e; e++ ) {
                history.getContent( e ).setLinesCountersParent( this );
            }
        }
    },

    _buildContent: function ( character_object ) {
        var history           = character_object.getLevelHistory();
        var ancestry_history  = character_object.getAncestryHistory();
        var archetype_history = character_object.getArchetypeHistory();
        var historic_history  = character_object.getHistoricHistory();
        var race_name         = character_object.getRace().getValue();
        var archetype_name    = archetype_history.getArchetypeName( character_object );
        var historic_name     = character_object.getHistoric().getValue();
        this._selected_class = this._selected_class || character_object.getClasses().getHighestClassName();

        // En tête : les caractéristiques
        SERVICE.DOM.addElementTo( this._characteristics_dom, this.content_dom_element_target );

        // Barre de progression : total PV (détail en popup au clic) + options
        // de classe, un conteneur unique porte la barre
        this._buildClassBar( character_object, history.getSize() > 0 );

        // Tableau complet des jets et compétences (Jet | Rang | Mod | Niv |
        // Bonus) : le Général n'y affiche plus que le jet et le rang
        // (blocs partagés, with_details = true ici)
        this._buildJetsTable( character_object );

        // Une section par niveau de l'historique, y compris desactive :
        // la section desactivee porte l'interrupteur de re-activation. Les
        // sections d'ascendance s'intercalent AU niveau de leur palier,
        // AVANT la section de classe du meme niveau (l'ascendance se
        // choisit avant la classe), la section d'historique APRÈS
        // l'ascendance et AVANT la classe (ordre de création PF2 :
        // ascendance, historique, classe), les sections d'archétype APRÈS
        // (ses dons se prennent sur la progression de classe). Sans section
        // de classe (ascendance posee, aucune classe), les sections
        // d'ascendance et d'historique se rendent seules
        var ancestry_index  = 0;
        var archetype_index = 0;
        var historic_entry  = historic_history.getContentByUUID( "1" );
        var historic_built  = false;
        for ( var h = 0, _size_h = history.getSize(); h < _size_h; h++ ) {
            var entry = history.getContent( h );
            while ( ancestry_index < ancestry_history.getSize()
                    && parseInt( ancestry_history.getContent( ancestry_index ).getUUID(), 10 ) <= parseInt( entry.getUUID(), 10 ) ) {
                this._buildAncestrySection( ancestry_history.getContent( ancestry_index ), race_name );
                ancestry_index++;
            }
            if ( !historic_built && historic_entry && parseInt( entry.getUUID(), 10 ) >= 1 ) {
                this._buildHistoricSection( historic_entry, historic_name );
                historic_built = true;
            }
            // Chaîne de compteurs : ligne → fenêtre (badge de l'onglet),
            // branchée au rendu — les lignes se posent toujours avant que
            // l'entrée ne connaisse la fenêtre
            entry.setLinesCountersParent( this );
            entry.computeHtml();
            SERVICE.DOM.addElementTo( entry.getDomElement(), this.content_dom_element_target );
            while ( archetype_index < archetype_history.getSize()
                    && parseInt( archetype_history.getContent( archetype_index ).getUUID(), 10 ) <= parseInt( entry.getUUID(), 10 ) ) {
                this._buildArchetypeSection( character_object, archetype_history.getContent( archetype_index ), archetype_name );
                archetype_index++;
            }
        }
        for ( ; ancestry_index < ancestry_history.getSize(); ancestry_index++ ) {
            this._buildAncestrySection( ancestry_history.getContent( ancestry_index ), race_name );
        }
        if ( !historic_built && historic_entry ) {
            this._buildHistoricSection( historic_entry, historic_name );
        }
        for ( ; archetype_index < archetype_history.getSize(); archetype_index++ ) {
            this._buildArchetypeSection( character_object, archetype_history.getContent( archetype_index ), archetype_name );
        }
    },

    _buildJetsTable: function ( character_object ) {
        // Le conteneur du tableau est persistant : vidé et rempli à chaque
        // appel, il peut être rafraîchi EN PLACE quand une ligne de
        // progression change les rangs, sans re-rendre tout l'onglet
        if ( !this._jets_table_dom ) {
            this._jets_table_dom = SERVICE.DOM.createElement( "div", { class: "level-up-jets-table" } );
        }
        SERVICE.DOM.empty( this._jets_table_dom );
        SERVICE.DOM.addElementTo( this._jets_table_dom, this.content_dom_element_target );
        CHARACTER.GeneralWindow.computeSavesBlock( this._jets_table_dom, character_object, true );
        CHARACTER.GeneralWindow.computeSkillsBlock( this._jets_table_dom, character_object, true );
    },

    _buildAncestrySection: function ( ancestry_entry, race_name ) {
        ancestry_entry.setLinesCountersParent( this );
        ancestry_entry.computeHtml( race_name );
        SERVICE.DOM.addElementTo( ancestry_entry.getDomElement(), this.content_dom_element_target );
    },

    _buildArchetypeSection: function ( character_object, archetype_entry, archetype_name ) {
        archetype_entry.setLinesCountersParent( this );
        archetype_entry.computeHtml( archetype_name, character_object.getArchetypeHistory().getTakenValuesForEntry( archetype_entry.getUUID() ) );
        SERVICE.DOM.addElementTo( archetype_entry.getDomElement(), this.content_dom_element_target );
    },

    _buildHistoricSection: function ( historic_entry, historic_name ) {
        historic_entry.setLinesCountersParent( this );
        historic_entry.computeHtml( historic_name );
        SERVICE.DOM.addElementTo( historic_entry.getDomElement(), this.content_dom_element_target );
    },

    _buildClassBar: function ( character_object, with_life ) {
        var bar = SERVICE.DOM.createElement( "div", { class: "level-up-class-bar" } );
        if ( with_life ) {
            var life_line = SERVICE.DOM.addElementTo(
                SERVICE.DOM.createElement( "div", {
                    class  : "level-up-life-total health-link",
                    title  : "Détail du calcul",
                    onclick: "MANAGER.EventManagerV2.doActionAfter(event,'event__show_information__health')"
                } ),
                bar
            );
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "level-up-life-total-value" }, "Points de vie : " + character_object.getHealth().getMaxHP() ), life_line );
        }
        this._buildClassSelector( character_object, bar );
        if ( with_life ) {
            this._buildBoostRuleToggle( character_object, bar );
        }
        if ( bar.children.length > 0 ) {
            SERVICE.DOM.addElementTo( bar, this.content_dom_element_target );
        }
    },

    // Case à cocher de la règle des primes d'attribut des paliers
    // (colonnes Niv5/10/15/20 de la grille) : standard (4 primes au palier
    // 5, 10, 15, 20) ou alternative (1 prime à CHAQUE niveau du bloc :
    // 2, 3, 4, 5, 7, 8, 9, 10, ...). Le choix vit sur le personnage (save
    // "boost_rule") ; à la pose, les pools des colonnes se redistribuent
    _buildBoostRuleToggle: function ( character_object, bar ) {
        let label    = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "label", {
            class : "level-up-boost-rule",
            title : "Règle alternative : une prime d'attribut à chaque niveau (2, 3, 4, 5, 7, 8, 9, 10, 12, ...) au lieu de 4 primes aux niveaux 5, 10, 15, 20. Dans un bloc de 5 niveaux, une caractéristique ne peut être primée qu'une fois."
        } ), bar );
        let checkbox = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "input", {
            class   : "level-up-boost-rule-checkbox",
            type    : "checkbox",
            onchange: "MANAGER.EventManagerV2.doActionAfter(event,'event__level_up__select_boost_rule',{'param__boost_rule': this.checked ? 'variant' : 'standard'})"
        } ), label );
        checkbox.checked = character_object.getBoostRule() === CHARACTERISTICS.BOOST_RULE.VARIANT;
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "level-up-boost-rule-label" }, "Primes d'attribut à chaque niveau (règle alternative)" ), label );
    },

    _buildClassSelector: function ( character_object, bar ) {
        var classes = character_object.getClasses();
        if ( classes.isEmpty() ) {
            return;
        }
        var selector = SERVICE.DOM.addElementTo(
            SERVICE.DOM.createElement( "div", { class: "level-up-class-selector" } ),
            bar
        );
        for ( var c = 0; c < classes.getSize(); c++ ) {
            var current = classes.getContent( c );
            var option  = SERVICE.DOM.addElementTo(
                SERVICE.DOM.createElement( "div", {
                    class         : "level-up-class-option" + ( current.getName() === this._selected_class ? " selected" : "" ),
                    "data-name"   : current.getName(),
                    onclick       : "MANAGER.EventManagerV2.doActionAfter(event,'event__level_up__select_class',{'param__class_name':'" + current.getName() + "'})"
                } ), selector
            );
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "level-up-class-option-icon" }, CLASSES.ICONS[ current.getName() ] || "⚔" ), option );
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "level-up-class-option-name" }, current.getName() + " " + current.getLevel() ), option );
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", {
                class  : "level-up-class-option-take",
                onclick: "MANAGER.EventManagerV2.doActionAfter(event,'event__level_up__take_level',{'param__class_name':'" + current.getName() + "'})"
            }, "+" ), option );
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", {
                class  : "level-up-class-option-remove",
                onclick: "MANAGER.EventManagerV2.doActionAfter(event,'event__level_up__remove_level',{'param__class_name':'" + current.getName() + "'})"
            }, "-" ), option );
        }
    },

    _refreshSelectorState: function () {
        var options = this.content_dom_element_target.querySelectorAll( ".level-up-class-option" );
        for ( var i = 0; i < options.length; i++ ) {
            if ( options[ i ].getAttribute( "data-name" ) === this._selected_class ) {
                options[ i ].classList.add( "selected" );
            }
            else {
                options[ i ].classList.remove( "selected" );
            }
        }
    }
};

SERVICE.CLASS.addPrototype( CHARACTER.LevelUpWindow, WINDOW_V2.ElementFromData );
CHARACTER.LevelUpWindow.NAME = "levelup_sheet";
