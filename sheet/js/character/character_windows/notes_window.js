"use strict";

// ─────────────────────────────────────────────────────────────────────────────
// CHARACTER.NotesWindow
// Onglet "Notes" (dernier de la navigation) : informations libres du
// personnage (rencontres, lieux, quêtes...) présentées en LISTE TRIABLE
// (Round 120, POC onglet-notes validé par l'utilisateur) : en-têtes
// Catégorie / Titre cliquables (▲▼) + remise en « Ordre d'ajout », puces de
// filtre par catégorie avec compte, recherche full-text façon Bibliothèque
// (Entrée ou « + » pose un tag retirable par sa croix, chaque tag matche
// catégorie OU titre OU texte complet, les tags se combinent en ET). La
// ligne d'ajout reste en tête (catégorie + titre + texte + Valider), chaque
// ligne porte sa roue crantée (popup d'édition, comme l'Équipement) + sa
// croix de retrait, et se déplie au clic pour lire le texte complet.
// L'état de vue (tri, filtre, tags posés, ligne dépliée) vit sur la fenêtre
// et survit aux re-rendus. En tête de l'onglet, la section LOOT (envois admin
// de PNJ/coffres à fouiller) : fouille AU CHOIX, une case par ligne + une
// case pour l'argent, « Prendre la sélection » / « Terminer la fouille »,
// garde-fou d'encombrement appliqué côté personnage.
// ─────────────────────────────────────────────────────────────────────────────
/**
 * @class CHARACTER.NotesWindow
 * @extends WINDOW_V2.ElementFromData
 */
CHARACTER.NotesWindow = function ( parent_name ) {
    this.sort_key        = NOTES.SORT_KEY.ADDED;
    this.sort_dir        = 1;
    this.filter_category = NOTES.FILTER_ALL;
    this.search_filters  = [];
    this.open_uuid       = null;
    this.reload_status   = null;
    this.loot_status     = null;
    this.loot_error      = {};
    this.initSpecific( CHARACTER.NotesWindow.NAME, parent_name, "Notes" );
};
CHARACTER.NotesWindow.prototype = {
    initSpecific: WINDOW_V2.ElementFromData.initSpecific,

    //********************************************  EVENT LISTENER  **************************************************//
    doActionAfter: function ( event_name, params ) {
        switch ( event_name ) {
            case "event__note__add":
            case "event__note__remove":
            case "event__note__edit":
                this._refreshContent();
                break;
            // Résultat du rechargement Firestore (bouton 🔄) : le statut est
            // gardé sur la fenêtre (il survit aux re-rendus), puis refresh
            case "event__notes__reloaded":
                this.reload_status = { "status": params[ "param__notes__status" ], "count": params[ "param__notes__count" ] || 0, "kept": params[ "param__notes__kept" ] || 0 };
                this._refreshContent();
                break;
            // Le loot reçu de l'admin se fouille AU CHOIX dans la section en
            // tête de l'onglet : la prise et la fin reçoivent aussi l'erreur
            // d'encombrement éventuelle (elle vit sur la fenêtre, elle survit
            // aux re-rendus)
            case "event__loot__take_selection":
            case "event__loot__finish":
                this.loot_error[ params[ "param__loot__uuid" ] ] = params[ "param__loot__error" ] || "";
                this._refreshContent();
                break;
            case "event__loot__reloaded":
                this.loot_status = { "status": params[ "param__loot__status" ], "count": params[ "param__loot__count" ] || 0, "kept": params[ "param__loot__kept" ] || 0 };
                this._refreshContent();
                break;
            // Le contenu se recalcule à l'activation de l'onglet, toujours
            // sur l'état frais du personnage (l'état de vue, lui, est gardé)
            case "click_on__window_navigation__done":
                if ( this.name === params[ "window_name" ] ) {
                    this._refreshContent();
                }
                break;
            // The add row reads its own inputs at the click, then passes the
            // plate to the character : no value ever travels inline
            case "event__note__commit": {
                this._commitAddRow();
                return;
            }
        }
        WINDOW_V2.Element.prototype.doActionAfter.call( this, event_name, params );
    },

    //********************************************  HTML   **************************************************//
    computeHtmlWithData: function ( character_object ) {
        this.content_dom_element_target = SERVICE.DOM.createElement( "div", { class: "notes-window" } );
        SERVICE.DOM.addElementToAfterEmpty( this.content_dom_element_target, this.dom_element_target );
        this._buildContent();
    },

    _refreshContent: function () {
        SERVICE.DOM.empty( this.content_dom_element_target );
        this._buildContent();
    },

    _buildContent: function () {
        this._buildLootSection( this.content_dom_element_target );
        this._buildAddRow( this.content_dom_element_target );
        this._buildSearchRow( this.content_dom_element_target );
        this._buildToolbar( this.content_dom_element_target );
        this._buildList( this.content_dom_element_target );
        this._renderChips();
        this._renderSearchTags();
        this._renderList();
    },

    //********************************************  LOOT   **************************************************//
    // La section loot en tête de l'onglet Notes : les PNJ/coffres envoyés
    // par l'admin, à fouiller AU CHOIX (une case par ligne + une case pour
    // l'argent) — le garde-fou d'encombrement est appliqué côté personnage
    _buildLootSection: function ( parent ) {
        let self = this;
        this.loot_section_dom_element = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-loot-section" } ), parent );
        // Un clic délégué sur la section : les boutons lisent leur data-uuid
        // et les cases cochées de leur carte au clic, aucune valeur inline
        this.loot_section_dom_element.addEventListener( "click", function ( event ) {
            let take_button   = event.target.closest( ".notes-loot-take" );
            let finish_button = event.target.closest( ".notes-loot-finish" );
            if ( take_button ) {
                self._commitLootTake( take_button.closest( ".notes-loot-card" ) );
                return;
            }
            if ( finish_button ) {
                let card = finish_button.closest( ".notes-loot-card" );
                CONTROLLER.Character.current_character.doActionAfter( "event__loot__finish", { "param__loot__uuid": card.getAttribute( "data-uuid" ) } );
            }
        } );
        this._renderLootSection();
    },

    _renderLootSection: function () {
        let loot     = CONTROLLER.Character.current_character.getLoot();
        let has_loot = loot.getSize() > 0;
        SERVICE.DOM.empty( this.loot_section_dom_element );
        // La section n'apparaît que s'il y a du loot ou un feedback de 🔄
        this.loot_section_dom_element.classList.toggle( "hidden", !has_loot && !this.loot_status );
        let title = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-loot-title" }, LOOT.SECTION_TITLE + ( has_loot ? " (" + loot.getSize() + ")" : "" ) ), this.loot_section_dom_element );
        if ( this.loot_status ) {
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "notes-loot-feedback" + ( this.loot_status.status !== "ok" ? " error" : "" ) }, this._lootFeedbackText() ), title );
        }
        if ( !has_loot ) {
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-loot-empty" }, LOOT.EMPTY_LABEL ), this.loot_section_dom_element );
            return;
        }
        for ( let i = 0, _size_i = loot.getSize(); i < _size_i; i++ ) {
            this._buildLootCard( this.loot_section_dom_element, loot.getContent( i ) );
        }
    },

    _lootFeedbackText: function () {
        if ( !this.loot_status ) {
            return "";
        }
        switch ( this.loot_status.status ) {
            case "ok": {
                let text = LOOT.RELOAD_FEEDBACK_OK + " (" + this.loot_status.count + ")";
                if ( this.loot_status.kept > 0 ) {
                    text += " + " + this.loot_status.kept + ( this.loot_status.kept > 1 ? LOOT.RELOAD_KEPT_MANY : LOOT.RELOAD_KEPT_ONE );
                }
                return text;
            }
            case "offline":  return LOOT.RELOAD_FEEDBACK_OFFLINE;
            case "notfound": return LOOT.RELOAD_FEEDBACK_NOTFOUND;
            default:         return LOOT.RELOAD_FEEDBACK_ERROR;
        }
    },

    _buildLootCard: function ( parent, entry ) {
        let card = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-loot-card" + ( entry.isFound() ? " found" : "" ), "data-uuid": entry.getUUID() } ), parent );
        let head = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-loot-card-head" } ), card );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "notes-loot-card-name" }, LOOT.CARD_PREFIX + entry.getName() ), head );
        if ( entry.isFound() ) {
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "notes-loot-pill" }, LOOT.FOUND_PILL ), head );
        }
        if ( entry.getNote() ) {
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "notes-loot-card-note" }, entry.getNote() ), head );
        }
        let rolls = entry.getRolls();
        if ( rolls.length ) {
            let rolls_dom = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-loot-rolls" } ), card );
            for ( let r = 0, _size_r = rolls.length; r < _size_r; r++ ) {
                SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-loot-roll" }, rolls[ r ] ), rolls_dom );
            }
        }
        let lines = entry.getLines();
        for ( let i = 0, _size_i = lines.length; i < _size_i; i++ ) {
            this._buildLootLine( card, entry, i, lines[ i ] );
        }
        if ( entry.hasCoins() ) {
            this._buildLootCoinsLine( card, entry );
        }
        if ( !entry.isFound() ) {
            let actions = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-loot-actions" } ), card );
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-loot-take", title: LOOT.TAKE_LABEL }, LOOT.TAKE_LABEL ), actions );
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-loot-finish", title: LOOT.FINISH_LABEL }, LOOT.FINISH_LABEL ), actions );
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "notes-loot-error" }, this.loot_error[ entry.getUUID() ] || "" ), actions );
        }
    },

    // Une ligne de loot : case à cocher tant qu'elle n'est pas prise (le
    // texte barré « pris » ensuite), rien à cocher une fois la fouille finie
    _buildLootLine: function ( card, entry, index, line ) {
        let taken    = entry.isLineTaken( index );
        let line_dom = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-loot-line" + ( taken ? " taken" : "" ) } ), card );
        let text     = line.qty + "× " + line.item + ( taken ? " — " + LOOT.TAKEN_LABEL : "" );
        if ( taken || entry.isFound() ) {
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "notes-loot-line-text" }, text ), line_dom );
            return;
        }
        let label = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "label", { class: "notes-loot-line-check" } ), line_dom );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "input", { type: "checkbox", "data-line": String( index ) } ), label );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "notes-loot-line-text" }, text ), label );
    },

    _buildLootCoinsLine: function ( card, entry ) {
        let taken     = entry.isCoinsTaken();
        let coins_dom = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-loot-line notes-loot-coins" + ( taken ? " taken" : "" ) } ), card );
        let text      = LOOT.COINS_LABEL + LOOT.formatCoinsMap( entry.getCoins() ) + ( taken ? " — " + LOOT.TAKEN_LABEL : "" );
        if ( taken || entry.isFound() ) {
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "notes-loot-line-text" }, text ), coins_dom );
            return;
        }
        let label = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "label", { class: "notes-loot-line-check" } ), coins_dom );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "input", { type: "checkbox", "data-line": "coins" } ), label );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "notes-loot-line-text" }, text ), label );
    },

    // Le bouton « Prendre la sélection » lit les cases cochées de sa carte
    // au clic, puis passe le plat au personnage : aucune valeur inline
    _commitLootTake: function ( card ) {
        if ( !card ) {
            return;
        }
        let uuid  = card.getAttribute( "data-uuid" );
        let lines = [];
        let coins = false;
        let boxes = card.querySelectorAll( "input[type='checkbox']:checked" );
        for ( let i = 0, _size_i = boxes.length; i < _size_i; i++ ) {
            let data_line = boxes[ i ].getAttribute( "data-line" );
            if ( data_line === "coins" ) {
                coins = true;
            }
            else {
                lines.push( parseInt( data_line, 10 ) );
            }
        }
        if ( !lines.length && !coins ) {
            return;
        }
        CONTROLLER.Character.current_character.doActionAfter( "event__loot__take_selection", {
            "param__loot__uuid"  : uuid,
            "param__loot__lines" : lines,
            "param__loot__coins" : coins
        } );
    },

    _buildAddRow: function ( parent ) {
        let add_row = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-add-row" } ), parent );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "input", {
            class      : "notes-add-input",
            placeholder: NOTES.CATEGORY_PLACEHOLDER,
            list       : NOTES.CATEGORY_DATALIST_ID,
            "data-name": "note-category"
        } ), add_row );
        this._buildCategoryDatalist( add_row );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "input", {
            class      : "notes-add-input",
            placeholder: NOTES.TITLE_PLACEHOLDER,
            "data-name": "note-title"
        } ), add_row );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "textarea", {
            class      : "notes-add-text",
            placeholder: NOTES.TEXT_PLACEHOLDER,
            "data-name": "note-text"
        } ), add_row );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", {
            class  : "notes-add-button",
            title  : NOTES.ADD_BUTTON_TITLE,
            onclick: "MANAGER.EventManagerV2.doActionAfter(event,'event__note__commit')"
        }, "Valider" ), add_row );
    },

    // The predefined categories are suggestions only (native datalist) : any
    // free text stays accepted in the same input. One datalist for the whole
    // page : the edition popup points to the same id
    _buildCategoryDatalist: function ( parent ) {
        let datalist = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "datalist", { id: NOTES.CATEGORY_DATALIST_ID } ), parent );
        for ( let i = 0, _size_i = NOTES.DEFAULT_CATEGORIES.length; i < _size_i; i++ ) {
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "option", { value: NOTES.DEFAULT_CATEGORIES[ i ] } ), datalist );
        }
    },

    // ONE search zone matching category, title AND full text : the commit
    // comes from the Enter key OR the + button (the virtual keyboards of
    // mobiles and tablets don't always send the Enter key)
    _buildSearchRow: function ( parent ) {
        let self          = this;
        let search_row    = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-search-row" } ), parent );
        this.search_input = SERVICE.DOM.addElementTo(
            SERVICE.DOM.createElement( "input", { class: "notes-search", type: "text", placeholder: NOTES.SEARCH_PLACEHOLDER } ),
            search_row
        );
        let commit_button = SERVICE.DOM.addElementTo(
            SERVICE.DOM.createElement( "div", { class: "notes-search-commit", title: NOTES.SEARCH_COMMIT_TITLE }, "+" ),
            search_row
        );
        this.search_input.addEventListener( "keydown", function ( event ) {
            if ( event.key === "Enter" ) {
                self._addSearchFilter( self.search_input.value );
            }
        } );
        commit_button.addEventListener( "click", function () {
            self._addSearchFilter( self.search_input.value );
        } );
        // The row of the posed tags : the container only lives in the flow
        // while it carries tags (the CSS hides it once empty)
        this.search_tags_dom_element = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-search-tags" } ), parent );
    },

    _addSearchFilter: function ( raw_value ) {
        let filter_value = String( raw_value || "" ).trim();
        if ( !filter_value ) {
            return;
        }
        if ( this.search_filters.indexOf( filter_value ) === -1 ) {
            this.search_filters.push( filter_value );
        }
        this.search_input.value = "";
        this._renderSearchTags();
        this._renderList();
    },

    // Every posed filter paints its tag, the × of a tag removes IT and only it
    _renderSearchTags: function () {
        let self = this;
        SERVICE.DOM.empty( this.search_tags_dom_element );
        for ( let i = 0, _size_i = this.search_filters.length; i < _size_i; i++ ) {
            let filter_index = i;
            let tag_dom      = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "notes-search-tag" } ), this.search_tags_dom_element );
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "notes-search-tag-value" }, this.search_filters[ filter_index ] ), tag_dom );
            let remove_dom   = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "notes-search-tag-remove", title: NOTES.SEARCH_TAG_REMOVE_TITLE }, "×" ), tag_dom );
            remove_dom.addEventListener( "click", function () {
                self.search_filters.splice( filter_index, 1 );
                self._renderSearchTags();
                self._renderList();
            } );
        }
    },

    // The category chips row (with counts) + the reset of the sort
    _buildToolbar: function ( parent ) {
        let self             = this;
        let toolbar          = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-toolbar" } ), parent );
        this.chips_dom_element = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-category-chips" } ), toolbar );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-toolbar-spacer" } ), toolbar );
        let reset_button     = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-reset-sort", title: NOTES.RESET_SORT_LABEL }, NOTES.RESET_SORT_LABEL ), toolbar );
        reset_button.addEventListener( "click", function () {
            self.sort_key = NOTES.SORT_KEY.ADDED;
            self.sort_dir = 1;
            self._renderList();
        } );
        // Bouton 🔄 : relit les notes depuis Firestore (rendu seulement si le
        // SDK Firebase est chargé — sinon la feuille est 100 % locale)
        if ( REMOTE.Save.isConfigured() ) {
            this.reload_feedback_dom_element = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "notes-reload-feedback" + ( this.reload_status && this.reload_status.status !== "ok" ? " error" : "" ) } ), toolbar );
            this.reload_feedback_dom_element.textContent = this._reloadFeedbackText();
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", {
                class  : "notes-reload-remote",
                title  : NOTES.RELOAD_REMOTE_TITLE,
                onclick: "MANAGER.EventManagerV2.doActionAfter(event,'event__notes__reload_remote')"
            }, NOTES.RELOAD_REMOTE_LABEL ), toolbar );
        }
    },

    _reloadFeedbackText: function () {
        if ( !this.reload_status ) {
            return "";
        }
        switch ( this.reload_status.status ) {
            case "ok": {
                let _text = NOTES.RELOAD_FEEDBACK_OK + " (" + this.reload_status.count + ")";
                if ( this.reload_status.kept > 0 ) {
                    _text += " + " + this.reload_status.kept + ( this.reload_status.kept > 1 ? NOTES.RELOAD_KEPT_MANY : NOTES.RELOAD_KEPT_ONE );
                }
                return _text;
            }
            case "offline":  return NOTES.RELOAD_FEEDBACK_OFFLINE;
            case "notfound": return NOTES.RELOAD_FEEDBACK_NOTFOUND;
            default:         return NOTES.RELOAD_FEEDBACK_ERROR;
        }
    },

    _renderChips: function () {
        let notes = CONTROLLER.Character.current_character.getNotes();
        SERVICE.DOM.empty( this.chips_dom_element );
        this._buildChip( NOTES.FILTER_ALL, NOTES.ALL_CATEGORIES_LABEL + " (" + notes.getSize() + ")" );
        let categories = notes.getCategories();
        for ( let c = 0, _size_c = categories.length; c < _size_c; c++ ) {
            let count = notes.getEntriesByCategory( categories[ c ] ).length;
            this._buildChip( categories[ c ], categories[ c ] + " (" + count + ")" );
        }
    },

    _buildChip: function ( chip_key, chip_label ) {
        let self    = this;
        let chip_dom = SERVICE.DOM.addElementTo(
            SERVICE.DOM.createElement( "div", {
                class        : "notes-category-chip" + ( this.filter_category === chip_key ? " active" : "" ),
                "data-category": chip_key
            }, chip_label ),
            this.chips_dom_element
        );
        chip_dom.addEventListener( "click", function () {
            self.filter_category = chip_key;
            self._renderChips();
            self._renderList();
        } );
    },

    // The list : a clickable head (sort) over the rows, sharing the same grid
    _buildList: function ( parent ) {
        let self                        = this;
        this.notes_list_dom_element     = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-list" } ), parent );
        let head                        = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-list-head" } ), this.notes_list_dom_element );
        this.sort_arrow_category        = this._buildSortableHead( head, NOTES.SORT_KEY.CATEGORY, NOTES.SORT_CATEGORY_LABEL );
        this.sort_arrow_title           = this._buildSortableHead( head, NOTES.SORT_KEY.TITLE, NOTES.SORT_TITLE_LABEL );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "notes-head-preview" }, NOTES.PREVIEW_LABEL ), head );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "notes-head-actions" } ), head );
        this.notes_rows_dom_element     = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-list-rows" } ), this.notes_list_dom_element );
        this.notes_empty_dom_element    = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-empty hidden" }, NOTES.EMPTY_LABEL ), parent );
        this.notes_no_result_dom_element = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-no-result hidden" }, NOTES.NO_RESULT_LABEL ), parent );
        // One delegated click on the rows : expand/collapse. The gear and the
        // cross carry their own inline handlers (the bus stops propagation)
        this.notes_rows_dom_element.addEventListener( "click", function ( event ) {
            if ( event.target.closest( ".notes-entry-actions" ) ) {
                return;
            }
            let entry_dom = event.target.closest( ".notes-entry" );
            if ( !entry_dom ) {
                return;
            }
            let note_uuid  = entry_dom.getAttribute( "data-uuid" );
            self.open_uuid = self.open_uuid === note_uuid ? null : note_uuid;
            self._renderList();
        } );
    },

    // A click on the head sorts asc, a second click reverses, a click on the
    // other head starts asc on it
    _buildSortableHead: function ( head, sort_key, sort_label ) {
        let self     = this;
        let sortable = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "notes-sortable", "data-sort": sort_key }, sort_label ), head );
        let arrow    = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "notes-sort-arrow" } ), sortable );
        sortable.addEventListener( "click", function () {
            if ( self.sort_key === sort_key ) {
                self.sort_dir = -self.sort_dir;
            }
            else {
                self.sort_key = sort_key;
                self.sort_dir = 1;
            }
            self._renderList();
        } );
        return arrow;
    },

    _renderList: function () {
        let self  = this;
        let notes = CONTROLLER.Character.current_character.getNotes();
        // Arrows of the active head only
        this.sort_arrow_category.textContent = this.sort_key === NOTES.SORT_KEY.CATEGORY ? ( this.sort_dir === 1 ? "▲" : "▼" ) : "";
        this.sort_arrow_title.textContent    = this.sort_key === NOTES.SORT_KEY.TITLE ? ( this.sort_dir === 1 ? "▲" : "▼" ) : "";
        // Filter (chip) then search (tags), the container order IS the
        // addition order (default sort)
        let visible_notes = [];
        for ( let i = 0, _size_i = notes.getSize(); i < _size_i; i++ ) {
            let note = notes.getContent( i );
            if ( this.filter_category !== NOTES.FILTER_ALL && note.getCategory() !== this.filter_category ) {
                continue;
            }
            if ( !this._matchesSearchFilters( note ) ) {
                continue;
            }
            visible_notes.push( note );
        }
        if ( this.sort_key === NOTES.SORT_KEY.CATEGORY ) {
            visible_notes.sort( function ( note_a, note_b ) {
                return self.sort_dir * ( note_a.getCategory().localeCompare( note_b.getCategory(), "fr" ) || note_a.getTitle().localeCompare( note_b.getTitle(), "fr" ) );
            } );
        }
        else if ( this.sort_key === NOTES.SORT_KEY.TITLE ) {
            visible_notes.sort( function ( note_a, note_b ) {
                return self.sort_dir * note_a.getTitle().localeCompare( note_b.getTitle(), "fr" );
            } );
        }
        SERVICE.DOM.empty( this.notes_rows_dom_element );
        for ( let i = 0, _size_i = visible_notes.length; i < _size_i; i++ ) {
            this._buildEntry( this.notes_rows_dom_element, visible_notes[ i ] );
        }
        let has_notes = notes.getSize() > 0;
        this.notes_list_dom_element.classList.toggle( "hidden", !has_notes || visible_notes.length === 0 );
        this.notes_empty_dom_element.classList.toggle( "hidden", has_notes );
        this.notes_no_result_dom_element.classList.toggle( "hidden", !has_notes || visible_notes.length > 0 );
    },

    // Same semantics as the library : every posed tag must match AT LEAST ONE
    // field (category, title or full text), the tags combine with AND
    _matchesSearchFilters: function ( note ) {
        if ( !this.search_filters.length ) {
            return true;
        }
        let lower_category = note.getCategory().toLowerCase();
        let lower_title    = note.getTitle().toLowerCase();
        let lower_text     = note.getText().toLowerCase();
        for ( let f = 0, _size_f = this.search_filters.length; f < _size_f; f++ ) {
            let filter_lower = this.search_filters[ f ].toLowerCase();
            if ( lower_category.indexOf( filter_lower ) === -1 && lower_title.indexOf( filter_lower ) === -1 && lower_text.indexOf( filter_lower ) === -1 ) {
                return false;
            }
        }
        return true;
    },

    _buildEntry: function ( parent, note ) {
        // The entry identity rides its data-uuid, read at the click by the
        // gear and the cross handlers, never inline (apostrophes)
        let is_open = this.open_uuid === note.getUUID();
        let entry   = SERVICE.DOM.addElementTo(
            SERVICE.DOM.createElement( "div", { class: "notes-entry" + ( is_open ? " open" : "" ), "data-uuid": note.getUUID() } ),
            parent
        );
        let category_cell = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "notes-entry-category-cell" } ), entry );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "notes-entry-category", title: note.getCategory() }, note.getCategory() ), category_cell );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "notes-entry-title", title: note.getTitle() }, note.getTitle() ), entry );
        if ( is_open ) {
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-entry-full" }, note.getText() ), entry );
        }
        else {
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "notes-entry-preview", title: note.getText() }, note.getText() ), entry );
        }
        let actions = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "notes-entry-actions" } ), entry );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", {
            class  : "notes-entry-edit",
            title  : NOTES.EDIT_TITLE,
            onclick: "MANAGER.EventManagerV2.doActionAfter(event,'event__note__open_edit_popup',{'param__note__uuid':this.closest('.notes-entry').getAttribute('data-uuid')})"
        }, "⚙" ), actions );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", {
            class  : "notes-entry-remove",
            title  : NOTES.REMOVE_TITLE,
            onclick: "MANAGER.EventManagerV2.doActionAfter(event,'event__note__remove',{'param__note__uuid':this.closest('.notes-entry').getAttribute('data-uuid')})"
        }, "×" ), actions );
    },

    _commitAddRow: function () {
        let row            = this.content_dom_element_target.querySelector( ".notes-add-row" );
        if ( !row ) {
            return;
        }
        let category_input = row.querySelector( '[data-name="note-category"]' );
        let title_input    = row.querySelector( '[data-name="note-title"]' );
        let text_input     = row.querySelector( '[data-name="note-text"]' );
        let category       = category_input ? category_input.value.trim() : "";
        let title          = title_input ? title_input.value.trim() : "";
        if ( !category || !title ) {
            return;
        }
        CONTROLLER.Character.current_character.doActionAfter( "event__note__add", {
            "param__note__category": category,
            "param__note__title"   : title,
            "param__note__text"    : text_input ? text_input.value : ""
        } );
    }
};

SERVICE.CLASS.addPrototype( CHARACTER.NotesWindow, WINDOW_V2.ElementFromData );
CHARACTER.NotesWindow.NAME = "notes_sheet";
