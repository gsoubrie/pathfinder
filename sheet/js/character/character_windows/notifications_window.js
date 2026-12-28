"use strict";

// ─────────────────────────────────────────────────────────────────────────────
// CHARACTER.NotificationsWindow
// Onglet "Notifications" (dernier de la navigation, après Notes) : tout ce
// qui vient du SERVEUR, en deux sections distinctes —
//   · « Infos » : les notes poussées par le MJ (admin event commun, flag
//     from_server dans save.notes), en LECTURE SEULE, dépliables au clic ;
//   · « Notifications du serveur » : le loot reçu (fouille ligne par ligne,
//     claim serveur en groupe), avec 🔄 relecture et ✕ « tout nettoyer ».
// L'onglet Notes, lui, n'affiche que les notes PERSONNELLES.
// ─────────────────────────────────────────────────────────────────────────────
/**
 * @class CHARACTER.NotificationsWindow
 * @extends WINDOW_V2.ElementFromData
 */
CHARACTER.NotificationsWindow = function ( parent_name ) {
    this.open_info_uuid        = null;
    this.notes_status          = null;
    this.loot_status           = null;
    this.loot_error            = {};
    this.loot_success          = {};
    this.loot_success_line     = {};
    this.loot_cleaned          = false;
    this.loot_claims_fetched   = false;
    this.initSpecific( CHARACTER.NotificationsWindow.NAME, parent_name, "Notifications" );
};
CHARACTER.NotificationsWindow.prototype = {
    initSpecific: WINDOW_V2.ElementFromData.initSpecific,

    //********************************************  EVENT LISTENER  **************************************************//
    doActionAfter: function ( event_name, params ) {
        switch ( event_name ) {
            // Une note du serveur arrive/part/change/se transfère en note
            // perso (🔄, event commun admin, bouton « → Notes »)
            case "event__note__add":
            case "event__note__remove":
            case "event__note__edit":
            case "event__note__transfer":
            // Le repos long pousse une notification système (section Événements)
            case "event__rest__long":
                this._refreshContent();
                break;
            // Résultat du 🔄 de la page : relit notes (infos) + loot + claims
            case "event__notes__reloaded":
                this.notes_status = { "status": params[ "param__notes__status" ], "count": params[ "param__notes__count" ] || 0, "kept": params[ "param__notes__kept" ] || 0 };
                this._refreshContent();
                break;
            // Le loot se ramasse ligne par ligne (bouton « Tout » / raccourci) :
            // le personnage claim côté serveur puis répond ici — succès ou
            // « déjà pris par … » / « Trop lourd » (ça vit sur la fenêtre, ça
            // survit aux re-rendus)
            case "event__loot__taken":
                this.loot_error[ params[ "param__loot__uuid" ] ]   = params[ "param__loot__error" ] || "";
                this.loot_success[ params[ "param__loot__uuid" ] ] = params[ "param__loot__success" ] || "";
                this.loot_success_line[ params[ "param__loot__uuid" ] ] = params[ "param__loot__line" ];
                this._refreshContent();
                break;
            case "event__loot__cleaned":
                this.loot_cleaned = true;
                this._refreshContent();
                break;
            // Les claims distants lus : les lignes prises par les autres
            // membres s'affichent « pris par … »
            case "event__loot__claims":
                this._refreshContent();
                break;
            case "event__loot__reloaded":
                this.loot_status = { "status": params[ "param__loot__status" ], "count": params[ "param__loot__count" ] || 0, "kept": params[ "param__loot__kept" ] || 0 };
                this._refreshContent();
                break;
            // Le rêve entre ou sort : le marqueur « onirique » des cartes
            // de loot suit en place
            case "event__dream_mode__changed":
                this._refreshContent();
                break;
            // Le contenu se recalcule à l'activation de l'onglet, toujours
            // sur l'état frais du personnage
            case "click_on__window_navigation__done":
                if ( this.name === params[ "window_name" ] ) {
                    this._refreshContent();
                }
                break;
        }
        WINDOW_V2.Element.prototype.doActionAfter.call( this, event_name, params );
    },

    //********************************************  HTML   **************************************************//
    computeHtmlWithData: function ( character_object ) {
        this.content_dom_element_target = SERVICE.DOM.createElement( "div", { class: "notifications-window" } );
        SERVICE.DOM.addElementToAfterEmpty( this.content_dom_element_target, this.dom_element_target );
        this._buildContent();
    },

    _refreshContent: function () {
        SERVICE.DOM.empty( this.content_dom_element_target );
        this._buildContent();
    },

    _buildContent: function () {
        this._buildHeader( this.content_dom_element_target );
        this._buildInfosSection( this.content_dom_element_target );
        this._buildEventsSection( this.content_dom_element_target );
        this._buildLootSection( this.content_dom_element_target );
        // Les sections vides : un seul état vide pour l'onglet (recréé à
        // chaque build : le empty() du refresh détache l'ancien)
        let has_infos = CONTROLLER.Character.current_character.getNotes().getServerNotes().length + CONTROLLER.Character.current_character.getNotes().getSystemNotes().length > 0;
        let has_loot  = CONTROLLER.Character.current_character.getLoot().getSize() > 0 || this.loot_status || this.loot_cleaned || REMOTE.Save.isConfigured();
        this.notif_empty_dom_element = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notif-empty hidden" }, NOTES.NOTIFICATIONS_EMPTY ), this.content_dom_element_target );
        this.notif_empty_dom_element.classList.toggle( "hidden", has_infos || has_loot );
        // Le badge de l'onglet (compteur WARNINGS porté par le tab) compte les
        // notifications NON traitées — recalculé à chaque rendu de la page
        this.setCounterValue( GS.OBJECT.COUNTER_V2_CONST.TYPE.WARNINGS, "untreated_notifications", this._countUntreated() );
    },

    // Notifications non traitées : infos serveur pas encore transférées
    // « → Notes » + notes système pas encore rejetées (✕, ex. repos long)
    // + lignes de loot avec du restant (la ligne argent compte pour une
    // ligne quand il reste des pièces)
    _countUntreated: function () {
        let _character = CONTROLLER.Character.current_character;
        let _notes     = _character.getNotes();
        let count       = _notes.getServerNotes().length + _notes.getSystemNotes().length;
        let loot        = _character.getLoot();
        for ( let i = 0, _size_i = loot.getSize(); i < _size_i; i++ ) {
            let entry = loot.getContent( i );
            let lines = entry.getLines();
            for ( let l = 0, _size_l = lines.length; l < _size_l; l++ ) {
                if ( entry.getDisplayRemaining( l ) > 0 ) {
                    count++;
                }
            }
            if ( entry.hasCoinsTotal() ) {
                let remaining = entry.getDisplayCoins();
                for ( let c = 0, _size_c = LOOT.COIN_KEYS.length; c < _size_c; c++ ) {
                    if ( ( remaining[ LOOT.COIN_KEYS[ c ] ] || 0 ) > 0 ) {
                        count++;
                        break;
                    }
                }
            }
        }
        return count;
    },

    // En-tête de la page : le 🔄 relit TOUTES les notifications non
    // récupérées (infos + loot + claims, via event__notes__reload_remote),
    // toujours visible dès que Firestore est configuré — même liste vide
    _buildHeader: function ( parent ) {
        let self = this;
        this.header_dom_element = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notif-header" } ), parent );
        this.header_dom_element.addEventListener( "click", function ( event ) {
            if ( event.target.closest( ".notif-refresh" ) ) {
                CONTROLLER.Character.current_character.doActionAfter( "event__notes__reload_remote", {} );
            }
        } );
        if ( this.notes_status ) {
            let _cls = this.notes_status.status === "ok" ? "notif-feedback" : "notif-feedback error";
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: _cls }, this._notesFeedbackText() ), this.header_dom_element );
        }
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "notif-header-spacer" } ), this.header_dom_element );
        if ( REMOTE.Save.isConfigured() ) {
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "notif-refresh notes-loot-icon-btn", title: NOTES.RELOAD_ALL_TITLE }, "🔄" ), this.header_dom_element );
        }
    },

    _notesFeedbackText: function () {
        if ( !this.notes_status ) {
            return "";
        }
        switch ( this.notes_status.status ) {
            case "ok":       return NOTES.RELOAD_FEEDBACK_OK + " (" + this.notes_status.count + ")";
            case "offline":  return NOTES.RELOAD_FEEDBACK_OFFLINE;
            case "notfound": return NOTES.RELOAD_FEEDBACK_NOTFOUND;
            default:         return NOTES.RELOAD_FEEDBACK_ERROR;
        }
    },

    //********************************************  INFOS (notes du serveur, lecture seule)  **************************************************//
    _buildInfosSection: function ( parent ) {
        let self = this;
        this.infos_section_dom_element = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notif-infos-section" } ), parent );
        // Un clic délégué sur la section : déplier/replier une info au clic
        this.infos_section_dom_element.addEventListener( "click", function ( event ) {
            let entry_dom = event.target.closest( ".notif-info-entry" );
            if ( !entry_dom ) {
                return;
            }
            let info_uuid       = entry_dom.getAttribute( "data-uuid" );
            self.open_info_uuid = self.open_info_uuid === info_uuid ? null : info_uuid;
            self._renderInfosSection();
        } );
        this._renderInfosSection();
    },

    _renderInfosSection: function () {
        let server_notes = CONTROLLER.Character.current_character.getNotes().getServerNotes();
        SERVICE.DOM.empty( this.infos_section_dom_element );
        let has_infos = server_notes.length > 0;
        this.infos_section_dom_element.classList.toggle( "hidden", !has_infos );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notif-infos-title" }, NOTES.INFOS_SECTION_TITLE + ( has_infos ? " (" + server_notes.length + ")" : "" ) ), this.infos_section_dom_element );
        if ( !has_infos ) {
            return;
        }
        for ( let i = 0, _size_i = server_notes.length; i < _size_i; i++ ) {
            this._buildInfoEntry( this.infos_section_dom_element, server_notes[ i ] );
        }
    },

    //********************************************  ÉVÉNEMENTS (notes système, ex. repos long)  **************************************************//
    // Les notes système (poussées par la feuille elle-même) ont leur propre
    // section, en lecture seule, rejetables par ✕ — même rendu dépliable
    _buildEventsSection: function ( parent ) {
        let self = this;
        this.events_section_dom_element = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notif-infos-section notif-events-section" } ), parent );
        this.events_section_dom_element.addEventListener( "click", function ( event ) {
            let entry_dom = event.target.closest( ".notif-info-entry" );
            if ( !entry_dom ) {
                return;
            }
            let info_uuid       = entry_dom.getAttribute( "data-uuid" );
            self.open_info_uuid = self.open_info_uuid === info_uuid ? null : info_uuid;
            self._renderEventsSection();
        } );
        this._renderEventsSection();
    },

    _renderEventsSection: function () {
        let system_notes = CONTROLLER.Character.current_character.getNotes().getSystemNotes();
        SERVICE.DOM.empty( this.events_section_dom_element );
        let has_events = system_notes.length > 0;
        this.events_section_dom_element.classList.toggle( "hidden", !has_events );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notif-infos-title" }, NOTES.EVENTS_SECTION_TITLE + ( has_events ? " (" + system_notes.length + ")" : "" ) ), this.events_section_dom_element );
        if ( !has_events ) {
            return;
        }
        for ( let i = 0, _size_i = system_notes.length; i < _size_i; i++ ) {
            this._buildInfoEntry( this.events_section_dom_element, system_notes[ i ], true );
        }
    },

    // Une info reçue du serveur : catégorie + titre, le texte se déplie au
    // clic. Lecture seule (pas de roue crantée) : « → Notes » transfère
    // l'info dans l'onglet Notes, ✕ la supprime — le bus stoppe la
    // propagation, un clic sur un bouton ne déplie pas l'entrée
    _buildInfoEntry: function ( parent, note, is_system ) {
        let is_open = this.open_info_uuid === note.getUUID();
        let entry   = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notif-info-entry" + ( is_open ? " open" : "" ), "data-uuid": note.getUUID() } ), parent );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "notif-info-category", title: note.getCategory() }, "[" + note.getCategory() + "]" ), entry );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "notif-info-title", title: note.getTitle() }, note.getTitle() ), entry );
        if ( is_open ) {
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notif-info-full" }, note.getText() ), entry );
        }
        else {
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "notif-info-preview", title: note.getText() }, note.getText() ), entry );
        }
        // L'uuid est lu sur l'entrée au clic, jamais embarqué inline
        let actions = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "notif-info-actions" } ), entry );
        if ( is_system && note.getAction() ) {
            // Note système avec action (repos long…) : ✓ applique l'EFFET
            // (acceptation une à une)
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", {
                class  : "notif-info-accept",
                title  : NOTES.ACCEPT_TITLE,
                onclick: "MANAGER.EventManagerV2.doActionAfter(event,'event__notification__accept',{'param__note__uuid':this.closest('.notif-info-entry').getAttribute('data-uuid')})"
            }, NOTES.ACCEPT_LABEL ), actions );
        }
        // ✕ supprime la notification (info serveur comme note système)
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", {
            class  : "notif-info-dismiss",
            title  : NOTES.DISMISS_TITLE,
            onclick: "MANAGER.EventManagerV2.doActionAfter(event,'event__note__remove',{'param__note__uuid':this.closest('.notif-info-entry').getAttribute('data-uuid')})"
        }, NOTES.DISMISS_LABEL ), actions );
        if ( !is_system ) {
            // Info serveur : « → Notes » la transfère dans l'onglet Notes
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", {
                class  : "notif-info-transfer",
                title  : NOTES.TRANSFER_TITLE,
                onclick: "MANAGER.EventManagerV2.doActionAfter(event,'event__note__transfer',{'param__note__uuid':this.closest('.notif-info-entry').getAttribute('data-uuid')})"
            }, NOTES.TRANSFER_LABEL ), actions );
        }
    },

    //********************************************  LOOT (notifications du serveur)  **************************************************//
    // La section loot : les PNJ/coffres envoyés par l'admin, ramassés
    // LIGNE PAR LIGNE (bouton « Tout » + raccourcis de quantité) — en
    // groupe la prise est claimée côté serveur (premier arrivé premier
    // servi). En tête : 🔄 (relire loot + claims) et ✕ (tout nettoyer).
    // Le garde-fou d'encombrement est appliqué côté personnage.
    _buildLootSection: function ( parent ) {
        let self = this;
        this.loot_section_dom_element = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-loot-section" } ), parent );
        // Un clic délégué sur la section : les boutons lisent leur data-* au
        // clic, aucune valeur inline (les noms d'objets portent des apostrophes)
        this.loot_section_dom_element.addEventListener( "click", function ( event ) {
            let take_button = event.target.closest( ".notes-loot-take-btn" );
            if ( take_button ) {
                let card = take_button.closest( ".notes-loot-card" );
                if ( card ) {
                    self._commitLootTake( card, take_button );
                }
                return;
            }
            // « ? » d'une ligne objet : la fiche objet, valeur lue du
            // data-attribute (jamais inline — apostrophes)
            let info_button = event.target.closest( ".notes-loot-info" );
            if ( info_button ) {
                MANAGER.EventManagerV2.doActionAfter( event, "event__show_information__item", { "param__stuff__value": info_button.getAttribute( "data-value" ) } );
                return;
            }
            if ( event.target.closest( ".notes-loot-clean" ) ) {
                CONTROLLER.Character.current_character.doActionAfter( "event__loot__clean", {} );
                return;
            }
            // le 🔄 vit en tête de page (notif-header) : il relit infos + loot
        } );
        this._renderLootSection();
    },

    _renderLootSection: function () {
        let loot     = CONTROLLER.Character.current_character.getLoot();
        let has_loot = loot.getSize() > 0;
        let remote   = REMOTE.Save.isConfigured();
        SERVICE.DOM.empty( this.loot_section_dom_element );
        // Dès que Firestore est configuré la section reste visible (bouton 🔄), même sans loot ni feedback
        this.loot_section_dom_element.classList.toggle( "hidden", !has_loot && !this.loot_status && !this.loot_cleaned && !remote );
        let title = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-loot-title" } ), this.loot_section_dom_element );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", {}, LOOT.SECTION_TITLE + ( has_loot ? " (" + loot.getSize() + ")" : "" ) ), title );
        if ( this.loot_status ) {
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "notes-loot-feedback" + ( this.loot_status.status !== "ok" ? " error" : "" ) }, this._lootFeedbackText() ), title );
        }
        if ( this.loot_cleaned ) {
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "notes-loot-feedback" }, LOOT.CLEANED_FEEDBACK ), title );
        }
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "notes-loot-title-spacer" } ), title );
        if ( has_loot ) {
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "notes-loot-icon-btn notes-loot-clean", title: LOOT.CLEAN_TITLE }, "✕" ), title );
        }
        if ( !has_loot ) {
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-loot-empty" }, LOOT.EMPTY_LABEL ), this.loot_section_dom_element );
            return;
        }
        for ( let i = 0, _size_i = loot.getSize(); i < _size_i; i++ ) {
            this._buildLootCard( this.loot_section_dom_element, loot.getContent( i ) );
        }
        // Premier rendu avec Firestore configuré : on lit les claims distants
        // (les lignes prises par les autres membres s'affichent « pris par … »)
        if ( REMOTE.Save.isConfigured() && !this.loot_claims_fetched ) {
            this.loot_claims_fetched = true;
            CONTROLLER.Character.current_character.doActionAfter( "event__loot__fetch_claims", {} );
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
        let card = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-loot-card", "data-uuid": entry.getUUID() } ), parent );
        let head = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-loot-card-head" } ), card );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "notes-loot-card-name" }, LOOT.CARD_PREFIX + entry.getDisplayName() ), head );
        // Traits du loot (« onirique »…) : affichés comme des traits normaux,
        // juste leur nom. Tant que le mode rêve est actif, tout loot sans
        // destination mappée porte le marqueur « onirique » — visible
        // seulement : les prises partent au sac à dos marquées oniriques
        // via le mode rêve, rien n'est persisté sur l'entrée
        let _traits = entry.getTraits();
        if ( !entry.getDestinationLocation() && CONTROLLER.Character.current_character.isDreamModeActive() ) {
            _traits = _traits.concat( [ "onirique" ] );
        }
        if ( _traits.length ) {
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", {
                class : "notes-loot-card-dest"
            }, _traits.join( ", " ) ), head );
        }
        if ( entry.getNote() ) {
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "notes-loot-card-note" }, entry.getNote() ), head );
        }
        // Le calcul des jets (%/dés, replis) reste côté admin (journal à
        // l'envoi) : le joueur ne voit que les lignes résultantes
        let lines = entry.getLines();
        for ( let i = 0, _size_i = lines.length; i < _size_i; i++ ) {
            this._buildLootLine( card, entry, i, lines[ i ] );
        }
        if ( entry.hasCoinsTotal() ) {
            this._buildLootCoinsLine( card, entry );
        }
        // Le retour du dernier clic « Tout » / raccourci de la carte (succès / erreur).
        // Succès masqué quand la ligne visée est entièrement prise : la ligne
        // elle-même affiche « sac à dos » (verte), le « Pris : … » serait redondant
        let feedback = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-loot-card-feedback" } ), card );
        let success  = this.loot_success[ entry.getUUID() ] || "";
        let error    = this.loot_error[ entry.getUUID() ] || "";
        if ( success && this._lootLineEmptied( entry, this.loot_success_line[ entry.getUUID() ] ) ) {
            success = "";
        }
        if ( success ) {
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "notes-loot-success" }, success ), feedback );
        }
        if ( error ) {
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "notes-loot-error" }, error ), feedback );
        }
    },

    // Nom porté par mes claims serveur (même repli que character.js à la prise)
    _myClaimName: function () {
        let _character = CONTROLLER.Character.current_character;
        return _character.getNameObject().getValue() || _character.getUUID();
    },

    // La ligne visée par un feedback « Pris : … » est-elle entièrement prise ?
    _lootLineEmptied: function ( entry, line_key ) {
        if ( line_key === undefined || line_key === null || line_key === "" ) {
            return false;
        }
        if ( line_key === "coins" ) {
            let remaining = entry.getDisplayCoins();
            for ( let c = 0, _size_c = LOOT.COIN_KEYS.length; c < _size_c; c++ ) {
                if ( ( remaining[ LOOT.COIN_KEYS[ c ] ] || 0 ) > 0 ) {
                    return false;
                }
            }
            return true;
        }
        let index = parseInt( line_key, 10 );
        if ( isNaN( index ) || index < 0 || index >= entry.getLines().length ) {
            return false;
        }
        return entry.getDisplayRemaining( index ) <= 0;
    },

    // Une ligne de loot : le RESTANT + les raccourcis de prise (« Tout » =
    // tout le restant). À 0 restant : « sac à dos » en vert si c'est le perso
    // courant qui a pris, sinon « pris » (+ « par … » si les claims distants
    // le savent) — PAS barrée (le texte reste lisible)
    _buildLootLine: function ( card, entry, index, line ) {
        let remaining = entry.getDisplayRemaining( index );
        let total     = entry.getLineTotal( index );
        let by        = entry.getClaimants( String( index ) );
        let taken     = remaining <= 0;
        // Prise par le perso courant : aucun claim lu (prise locale) ou mon nom dans les claimants
        let mine      = taken && ( by.length === 0 || by.indexOf( this._myClaimName() ) !== -1 );
        let line_dom  = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-loot-line" + ( taken ? " taken" : "" ) + ( mine ? " mine" : "" ) } ), card );
        // A line sent unidentified (« ! ») shows its mundane base only
        // ("Arc du tueur de soleil (…)" -> « Arc ») — pas de suffixe « à identifier » : il resterait périmé une fois l'objet révélé par le MJ
        let item_name = line.unidentified ? STUFFS.mundaneNameOf( line.item ) : line.item;
        let text;
        if ( mine ) {
            text = item_name + LOOT.IN_BACKPACK_LABEL;
        }
        else {
            text = remaining + "× " + item_name + ( taken ? " — " + LOOT.TAKEN_LABEL + ( by.length ? " par " + by.join( ", " ) : "" ) : "" );
        }
        let text_dom  = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "notes-loot-line-text" }, text ), line_dom );
        if ( remaining > 0 && remaining < total ) {
            text_dom.title = total + " au total — " + ( total - remaining ) + " déjà pris" + ( by.length ? " par " + by.join( ", " ) : "" );
        }
        // « ? » fiche objet : PAS sur une ligne « à identifier » (la popup
        // révélerait le vrai nom et les runes — même interdit que la carte
        // Équipement), ni hors dataset (aucune fiche derrière, repli nom de
        // base compris via getEntryData). Un commun n'est jamais « à
        // identifier » : son « ? » s'affiche. Visible aussi sur une ligne
        // déjà prise. Valeur en data-attribute (apostrophes), lue au clic
        // par le listener délégué de la section.
        if ( !line.unidentified && STUFFS.getEntryData( line.item ) ) {
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", {
                class       : "notes-loot-info gs-link-information",
                title       : "Informations sur l'objet",
                "data-value": line.item
            }, "?" ), line_dom );
        }
        if ( remaining > 0 ) {
            let actions   = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "notes-loot-actions" } ), line_dom );
            // Fractions calculées sur le TOTAL (clampées au restant) + « 1/N »
            // unique si l'envoi visait N persos (recipients du doc de claims)
            let shortcuts = LOOT.qtyShortcuts( remaining, total, entry.getRecipients() );
            for ( let s = 0, _size_s = shortcuts.length; s < _size_s; s++ ) {
                let shortcut = shortcuts[ s ];
                SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", {
                    class       : "notes-loot-take-btn" + ( shortcut.all ? " all" : "" ),
                    title       : shortcut.all ? LOOT.TAKE_TITLE : "Prendre " + shortcut.qty + "× " + item_name,
                    "data-line" : String( index ),
                    "data-qty"  : String( shortcut.qty )
                }, shortcut.label ), actions );
            }
        }
    },

    // La ligne argent : le restant (sur le total) + les mêmes raccourcis
    // appliqués à chaque monnaie
    _buildLootCoinsLine: function ( card, entry ) {
        let remaining     = entry.getDisplayCoins();
        let total         = entry.getCoinsTotal();
        let by            = entry.getClaimants( "coins" );
        let remaining_any = false;
        for ( let c = 0, _size_c = LOOT.COIN_KEYS.length; c < _size_c; c++ ) {
            if ( ( remaining[ LOOT.COIN_KEYS[ c ] ] || 0 ) > 0 ) {
                remaining_any = true;
            }
        }
        // Argent entièrement pris par le perso courant : le total + « bourse », en vert
        let coins_mine = !remaining_any && ( by.length === 0 || by.indexOf( this._myClaimName() ) !== -1 );
        let coins_dom  = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "notes-loot-line notes-loot-coins" + ( !remaining_any ? " taken" : "" ) + ( coins_mine ? " mine" : "" ) } ), card );
        let text;
        if ( coins_mine ) {
            text = LOOT.COINS_LABEL + LOOT.formatCoinsMap( total ) + LOOT.IN_PURSE_LABEL;
        }
        else {
            text = LOOT.COINS_LABEL + LOOT.formatCoinsMap( remaining )
                + ( remaining_any ? " (sur " + LOOT.formatCoinsMap( total ) + ")" : "" )
                + ( !remaining_any ? " — " + LOOT.TAKEN_LABEL + ( by.length ? " par " + by.join( ", " ) : "" ) : "" );
        }
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "notes-loot-line-text" }, text ), coins_dom );
        if ( remaining_any ) {
            let actions   = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "notes-loot-actions" } ), coins_dom );
            let shortcuts = LOOT.coinShortcuts( remaining, total, entry.getRecipients() );
            for ( let s = 0, _size_s = shortcuts.length; s < _size_s; s++ ) {
                let shortcut = shortcuts[ s ];
                SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", {
                    class        : "notes-loot-take-btn" + ( shortcut.all ? " all" : "" ),
                    title        : shortcut.all ? LOOT.TAKE_TITLE : "Prendre " + LOOT.formatCoinsMap( shortcut.amount ),
                    "data-line"  : "coins",
                    "data-coins" : JSON.stringify( shortcut.amount )
                }, shortcut.label ), actions );
            }
        }
    },

    // Le clic « Tout » / raccourci lit la ligne et la qty (ou le montant) sur
    // le bouton au clic, puis passe le plat au personnage : aucune valeur inline
    _commitLootTake: function ( card, button ) {
        let params = {
            "param__loot__uuid" : card.getAttribute( "data-uuid" ),
            "param__loot__line" : button.getAttribute( "data-line" )
        };
        if ( params[ "param__loot__line" ] === "coins" ) {
            params[ "param__loot__coins" ] = JSON.parse( button.getAttribute( "data-coins" ) || "{}" );
        }
        else {
            params[ "param__loot__qty" ] = parseInt( button.getAttribute( "data-qty" ) || "0", 10 );
        }
        CONTROLLER.Character.current_character.doActionAfter( "event__loot__take_line", params );
    }
};

SERVICE.CLASS.addPrototype( CHARACTER.NotificationsWindow, WINDOW_V2.ElementFromData );
CHARACTER.NotificationsWindow.NAME = "notifications_sheet";
