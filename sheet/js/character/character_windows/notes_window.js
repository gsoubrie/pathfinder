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
// et survit aux re-rendus. Deux sous-onglets : « Personnelles » (notes perso
// seules — les notes serveur (from_server) et le loot vivent dans l'onglet
// Notifications) et « Communes » (notes partagées du groupe, collection
// Firestore shared_notes, DERNIER GAGNE — affiché seulement si Firestore est
// configuré), avec une colonne « Auteur » toujours visible.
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
    this.column_filters  = { "category": "", "title": "", "text": "" };
    this.open_uuid       = null;
    this.reload_status   = null;
    this.sub_tab           = "personal";
    this.shared_loaded_once = false;
    this.shared_feedback   = null;
    this.shared_feedback_dom_element = null;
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
            case "event__note__transfer":
            case "event__note__move":
                this._refreshContent();
                break;
            // Notes communes relues (Firestore) ou modifiées : la liste est
            // déjà posée sur le personnage, la fenêtre se contente de relire
            case "event__shared_notes__reloaded":
            case "event__shared_note__add":
            case "event__shared_note__edit":
            case "event__shared_note__remove":
                this._refreshContent();
                break;
            // Feedback des notes communes (connexion requise, personnage hors
            // groupe, écriture refusée) : mis à jour EN PLACE pour ne pas
            // vider la ligne d'ajout en cours de saisie
            case "event__shared_notes__feedback": {
                this.shared_feedback = params[ "param__shared__message" ] || null;
                this._renderSharedFeedback();
                return;
            }
            // Résultat du rechargement Firestore (bouton 🔄) : le statut est
            // gardé sur la fenêtre (il survit aux re-rendus), puis refresh
            case "event__notes__reloaded":
                this.reload_status = { "status": params[ "param__notes__status" ], "count": params[ "param__notes__count" ] || 0, "kept": params[ "param__notes__kept" ] || 0 };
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
            case "event__note__commit":
            case "event__shared_note__commit": {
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
        this._buildSubTabs( this.content_dom_element_target );
        let _shared = this.sub_tab === "shared";
        this._buildAddRow( this.content_dom_element_target, _shared );
        this.shared_feedback_dom_element = null;
        if ( _shared ) {
            this.shared_feedback_dom_element = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-shared-feedback" + ( this.shared_feedback ? "" : " hidden" ) }, this.shared_feedback || "" ), this.content_dom_element_target );
        }
        this._buildSearchRow( this.content_dom_element_target );
        this._buildToolbar( this.content_dom_element_target );
        this._buildList( this.content_dom_element_target, _shared );
        this._renderChips();
        this._renderSearchTags();
        this._renderList();
    },

    // Barre de sous-onglets : « Personnelles » (toujours) + « Communes »
    // (seulement quand Firestore est configuré)
    _buildSubTabs: function ( parent ) {
        let bar = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-subtabs" } ), parent );
        this._buildSubTab( bar, "personal", NOTES.SUBTAB_PERSONAL_LABEL );
        if ( REMOTE.Save.isConfigured() ) {
            this._buildSubTab( bar, "shared", NOTES.SUBTAB_SHARED_LABEL );
        }
    },

    _buildSubTab: function ( bar, key, label ) {
        let self = this;
        let tab  = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-subtab" + ( this.sub_tab === key ? " active" : "" ), "data-subtab": key }, label ), bar );
        tab.addEventListener( "click", function () {
            if ( self.sub_tab === key ) {
                return;
            }
            self.sub_tab = key;
            // Premier passage sur « Communes » : charge les notes du groupe
            if ( key === "shared" && !self.shared_loaded_once ) {
                self.shared_loaded_once = true;
                CONTROLLER.Character.current_character.doActionAfter( "event__shared_notes__reload", {} );
            }
            self._refreshContent();
        } );
    },

    _buildAddRow: function ( parent, is_shared ) {
        let add_row = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-add-row" } ), parent );
        let _prefix = is_shared ? "shared-" : "";
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "input", {
            class      : "notes-add-input",
            placeholder: NOTES.CATEGORY_PLACEHOLDER,
            list       : NOTES.CATEGORY_DATALIST_ID,
            "data-name": _prefix + "note-category"
        } ), add_row );
        this._buildCategoryDatalist( add_row );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "input", {
            class      : "notes-add-input",
            placeholder: NOTES.TITLE_PLACEHOLDER,
            "data-name": _prefix + "note-title"
        } ), add_row );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "textarea", {
            class      : "notes-add-text",
            placeholder: NOTES.TEXT_PLACEHOLDER,
            "data-name": _prefix + "note-text"
        } ), add_row );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", {
            class  : "notes-add-button",
            title  : is_shared ? NOTES.SHARED_ADD_TITLE : NOTES.ADD_BUTTON_TITLE,
            onclick: "MANAGER.EventManagerV2.doActionAfter(event,'" + ( is_shared ? "event__shared_note__commit" : "event__note__commit" ) + "')"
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

    // Feedback des notes communes : mise à jour en place de la ligne dédiée
    // (état gardé sur la fenêtre, re-rendu au changement de sous-onglet)
    _renderSharedFeedback: function () {
        if ( this.sub_tab !== "shared" || !this.shared_feedback_dom_element ) {
            return;
        }
        this.shared_feedback_dom_element.textContent = this.shared_feedback || "";
        this.shared_feedback_dom_element.classList.toggle( "hidden", !this.shared_feedback );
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
        let _shared = this.sub_tab === "shared";
        // Personal notes only : the server-pushed ones live in Notifications.
        // Communes : la liste Firestore scopée au groupe du personnage
        let _notes = _shared ? CONTROLLER.Character.current_character.getSharedNotes() : CONTROLLER.Character.current_character.getNotes().getLocalNotes();
        let _cats  = [];
        if ( _shared ) {
            for ( let i = 0, _size_i = _notes.length; i < _size_i; i++ ) {
                if ( _notes[ i ].category && _cats.indexOf( _notes[ i ].category ) === -1 ) {
                    _cats.push( _notes[ i ].category );
                }
            }
        }
        else {
            _cats = CONTROLLER.Character.current_character.getNotes().getCategories();
        }
        SERVICE.DOM.empty( this.chips_dom_element );
        this._buildChip( NOTES.FILTER_ALL, NOTES.ALL_CATEGORIES_LABEL + " (" + _notes.length + ")" );
        for ( let c = 0, _size_c = _cats.length; c < _size_c; c++ ) {
            let count = 0;
            for ( let i = 0, _size_i = _notes.length; i < _size_i; i++ ) {
                let _cat = _shared ? _notes[ i ].category : _notes[ i ].getCategory();
                if ( _cat === _cats[ c ] ) {
                    count++;
                }
            }
            this._buildChip( _cats[ c ], _cats[ c ] + " (" + count + ")" );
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

    // Filtres par colonne : une ligne d'inputs alignée sur la grille de la
    // liste (mêmes colonnes, gap et padding horizontal), rendue dans la
    // liste juste après l'en-tête. La frappe met à jour l'état de vue puis
    // ne re-rend que les lignes (le focus reste dans le champ)
    _buildColumnFilters: function ( parent, is_shared ) {
        let row = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-column-filters" + ( is_shared ? " shared" : "" ) } ), parent );
        this._buildColumnFilterInput( row, "category", "notes-column-filter-cell--category" );
        this._buildColumnFilterInput( row, "title", "notes-column-filter-cell--title" );
        this._buildColumnFilterInput( row, "text", "notes-column-filter-cell--text" );
        if ( is_shared ) {
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "notes-column-filter-cell--author" } ), row );
        }
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "notes-column-filter-cell--actions" } ), row );
    },

    _buildColumnFilterInput: function ( row, column_key, cell_class ) {
        let self  = this;
        let input = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "input", {
            class       : "notes-column-filter-input " + cell_class,
            type        : "text",
            placeholder : NOTES.COLUMN_FILTER_PLACEHOLDER,
            "data-column": column_key
        } ), row );
        input.value = this.column_filters[ column_key ];
        input.addEventListener( "input", function () {
            self.column_filters[ column_key ] = input.value;
            self._renderList();
        } );
    },

    // The list : a clickable head (sort) over the rows, sharing the same grid
    _buildList: function ( parent, is_shared ) {
        let self                        = this;
        this.notes_list_dom_element     = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-list" + ( is_shared ? " shared" : "" ) } ), parent );
        let head                        = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-list-head" } ), this.notes_list_dom_element );
        this.sort_arrow_category        = this._buildSortableHead( head, NOTES.SORT_KEY.CATEGORY, NOTES.SORT_CATEGORY_LABEL );
        this.sort_arrow_title           = this._buildSortableHead( head, NOTES.SORT_KEY.TITLE, NOTES.SORT_TITLE_LABEL );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "notes-head-preview" }, NOTES.PREVIEW_LABEL ), head );
        if ( is_shared ) {
            // Colonne toujours visible en « Communes » : dernier auteur
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "notes-head-author" }, NOTES.SHARED_AUTHOR_LABEL ), head );
        }
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "notes-head-actions" } ), head );
        // Filtres par colonne : rendus DANS la liste, juste après l'en-tête
        this._buildColumnFilters( this.notes_list_dom_element, is_shared );
        this.notes_rows_dom_element     = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-list-rows" } ), this.notes_list_dom_element );
        this.notes_empty_dom_element    = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-empty hidden" }, is_shared ? NOTES.SHARED_EMPTY_LABEL : NOTES.EMPTY_LABEL ), parent );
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
        let self    = this;
        let _shared = this.sub_tab === "shared";
        // Personal : notes perso seules (serveur -> Notifications). Communes :
        // liste Firestore scopée au groupe, aplatie en pseudo-notes
        let notes = _shared ? CONTROLLER.Character.current_character.getSharedNotes() : CONTROLLER.Character.current_character.getNotes().getLocalNotes();
        if ( _shared ) {
            notes = notes.map( function ( n ) {
                return {
                    "id": n.id, "category": n.category, "title": n.title, "text": n.text, "author": n.author, "updatedAt": n.updatedAt,
                    getUUID: function () { return this.id; },
                    getCategory: function () { return this.category; },
                    getTitle: function () { return this.title; },
                    getText: function () { return this.text; }
                };
            } );
        }
        // Arrows of the active head only
        this.sort_arrow_category.textContent = this.sort_key === NOTES.SORT_KEY.CATEGORY ? ( this.sort_dir === 1 ? "▲" : "▼" ) : "";
        this.sort_arrow_title.textContent    = this.sort_key === NOTES.SORT_KEY.TITLE ? ( this.sort_dir === 1 ? "▲" : "▼" ) : "";
        // Filter (chip) then search (tags), the container order IS the
        // addition order (default sort)
        let visible_notes = [];
        for ( let i = 0, _size_i = notes.length; i < _size_i; i++ ) {
            let note = notes[ i ];
            if ( this.filter_category !== NOTES.FILTER_ALL && note.getCategory() !== this.filter_category ) {
                continue;
            }
            if ( !this._matchesSearchFilters( note ) ) {
                continue;
            }
            if ( !this._matchesColumnFilters( note ) ) {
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
            this._buildEntry( this.notes_rows_dom_element, visible_notes[ i ], _shared, visible_notes, i );
        }
        let has_notes = notes.length > 0;
        // La liste ne se masque que sur page vide : sans résultat, l'en-tête
        // et les filtres restent visibles (pour corriger le filtre), seules
        // les lignes sont masquées et le message « aucun résultat » s'affiche
        this.notes_list_dom_element.classList.toggle( "hidden", !has_notes );
        this.notes_rows_dom_element.classList.toggle( "hidden", visible_notes.length === 0 );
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

    // Filtres par colonne (saisie à la frappe) : chaque champ ne matche QUE
    // sa colonne, les trois se combinent en ET entre eux, avec les tags de
    // recherche et avec la puce de catégorie
    _matchesColumnFilters: function ( note ) {
        let category_filter = this.column_filters[ "category" ].toLowerCase();
        let title_filter    = this.column_filters[ "title" ].toLowerCase();
        let text_filter     = this.column_filters[ "text" ].toLowerCase();
        if ( category_filter && note.getCategory().toLowerCase().indexOf( category_filter ) === -1 ) {
            return false;
        }
        if ( title_filter && note.getTitle().toLowerCase().indexOf( title_filter ) === -1 ) {
            return false;
        }
        if ( text_filter && note.getText().toLowerCase().indexOf( text_filter ) === -1 ) {
            return false;
        }
        return true;
    },

    _buildEntry: function ( parent, note, is_shared, visible_notes, visible_index ) {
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
        if ( is_shared ) {
            // Colonne toujours visible : dernier auteur + date de modification
            let _author = note.author || "";
            if ( note.updatedAt && typeof note.updatedAt.toDate === "function" ) {
                let _d = note.updatedAt.toDate();
                _author += ( _author ? " · " : "" ) + _d.toLocaleDateString( "fr-FR", { "day": "2-digit", "month": "2-digit" } );
            }
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "notes-entry-author", title: _author }, _author ), entry );
        }
        let actions = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "notes-entry-actions" } ), entry );
        // Flèches ↑/↓ de réordonnancement (notes personnelles seulement) :
        // actives en « Ordre d'ajout » uniquement, grisées en tri par
        // Catégorie/Titre et aux bornes ; sous filtre, la cible est la
        // voisine AFFICHÉE (data-target lu au clic, jamais inline)
        if ( !is_shared ) {
            this._buildMoveArrow( actions, visible_notes, visible_index, -1 );
            this._buildMoveArrow( actions, visible_notes, visible_index, 1 );
        }
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", {
            class  : "notes-entry-edit",
            title  : is_shared ? NOTES.SHARED_EDIT_TITLE : NOTES.EDIT_TITLE,
            onclick: "MANAGER.EventManagerV2.doActionAfter(event,'" + ( is_shared ? "event__shared_note__open_edit_popup" : "event__note__open_edit_popup" ) + "',{ '" + ( is_shared ? "param__shared_note__id" : "param__note__uuid" ) + "':this.closest('.notes-entry').getAttribute('data-uuid') })"
        }, "⚙" ), actions );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", {
            class  : "notes-entry-remove",
            title  : is_shared ? NOTES.SHARED_REMOVE_TITLE : NOTES.REMOVE_TITLE,
            onclick: "MANAGER.EventManagerV2.doActionAfter(event,'" + ( is_shared ? "event__shared_note__remove" : "event__note__remove" ) + "',{ '" + ( is_shared ? "param__shared_note__id" : "param__note__uuid" ) + "':this.closest('.notes-entry').getAttribute('data-uuid') })"
        }, "×" ), actions );
    },

    // Une flèche de réordonnancement : direction -1 = monter (↑), +1 =
    // descendre (↓). Grisée (sans handler) en tri Catégorie/Titre ou quand
    // la voisine affichée n'existe pas (borne de la liste filtrée)
    _buildMoveArrow: function ( actions, visible_notes, visible_index, direction ) {
        let neighbor_index = visible_index + direction;
        let enabled        = this.sort_key === NOTES.SORT_KEY.ADDED && neighbor_index >= 0 && neighbor_index < visible_notes.length;
        let attributes     = {
            class: "notes-entry-move" + ( enabled ? "" : " disabled" ),
            title: direction < 0 ? NOTES.MOVE_UP_TITLE : NOTES.MOVE_DOWN_TITLE
        };
        if ( enabled ) {
            attributes[ "data-target" ] = visible_notes[ neighbor_index ].getUUID();
            attributes[ "onclick" ]     = "MANAGER.EventManagerV2.doActionAfter(event,'event__note__move',{ 'param__note__uuid':this.closest('.notes-entry').getAttribute('data-uuid'), 'param__note__other_uuid':this.getAttribute('data-target') })";
        }
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", attributes, direction < 0 ? "↑" : "↓" ), actions );
    },

    _commitAddRow: function () {
        let _shared        = this.sub_tab === "shared";
        let _prefix        = _shared ? "shared-" : "";
        let row            = this.content_dom_element_target.querySelector( ".notes-add-row" );
        if ( !row ) {
            return;
        }
        let category_input = row.querySelector( '[data-name="' + _prefix + 'note-category"]' );
        let title_input    = row.querySelector( '[data-name="' + _prefix + 'note-title"]' );
        let text_input     = row.querySelector( '[data-name="' + _prefix + 'note-text"]' );
        let category       = category_input ? category_input.value.trim() : "";
        let title          = title_input ? title_input.value.trim() : "";
        if ( !category || !title ) {
            return;
        }
        CONTROLLER.Character.current_character.doActionAfter( _shared ? "event__shared_note__add" : "event__note__add", {
            "param__note__category": category,
            "param__note__title"   : title,
            "param__note__text"    : text_input ? text_input.value : ""
        } );
    }
};

SERVICE.CLASS.addPrototype( CHARACTER.NotesWindow, WINDOW_V2.ElementFromData );
CHARACTER.NotesWindow.NAME = "notes_sheet";
