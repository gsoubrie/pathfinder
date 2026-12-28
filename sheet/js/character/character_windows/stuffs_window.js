"use strict";

// ─────────────────────────────────────────────────────────────────────────────
// CHARACTER.StuffsWindow
// Onglet "Équipement" : l'inventaire du personnage. Le « + » en TÊTE de
// la barre bascule sur la BIBLIOTHÈQUE (sujet Équipement : le « + » d'une
// carte pose l'objet au sac à dos et revient ici), les CATÉGORIES
// (Équipé / Sac à dos / Entreposé) filtrent les sections affichées —
// l'état du filtre vit sur la fenêtre, rien ne change dans le
// domaine — et l'encombrement total de la barre ne compte que le
// PORTÉ (équipé + sac à dos, PF2 : l'entreposé ne pèse pas et n'affiche
// AUCUN total — demande utilisateur). Une section par
// emplacement (STUFF.LOCATIONS, l'ordre du tableau est l'ordre
// d'affichage), chacune titrée avec sa LIGNE D'ENTÊTE (colonnes
// partagées par grille, le nom en TAILLE FIXE) : chaque ligne porte
// ses colonnes harmonisées — nom + "?" de popup, CARACTÉRISTIQUES
// LABORÉES du type (Dégâts/Mains pour une arme, CA bonus/mod dex pour
// une armure — KINDS inline_fields, clés scrapées), la quantité EN
// LECTURE (l'input d'édition vit dans la popup de la roue crantée,
// jamais dans la liste), l'encombrement — et la ROUE CRANTÉE d'édition
// (CHARACTER.StuffEditPopup : emplacement, lieu,
// commentaire, retrait — les puces et la croix partent de la liste,
// retour utilisateur). Le lieu et le commentaire vivent dans le titre
// en infobulle. Les valeurs ne s'embarquent JAMAIS en dur dans les
// handlers inline : les noms d'objets portent des apostrophes, elles
// se lisent du DOM au clic.
// ─────────────────────────────────────────────────────────────────────────────
/**
 * @class CHARACTER.StuffsWindow
 * @extends WINDOW_V2.ElementFromData
 */
CHARACTER.StuffsWindow = function ( parent_name ) {
    this.initSpecific( CHARACTER.StuffsWindow.NAME, parent_name, "Équipement" );
};
CHARACTER.StuffsWindow.prototype = {
    initSpecific: function ( name, parent_name, label ) {
        WINDOW_V2.ElementFromData.prototype.initSpecific.call( this, name, parent_name, label );
        // The domain bulk counter lands on the window's own bulk counter
        // (the max rides on its own counter, so a Force change refreshes
        // the display even when the carried total does not move)
        this.initCounter( "bulk" );
        this.initCounter( "bulk_max" );

        // View state of the window : the journal <details> keeps its
        // open/closed state across the content rebuilds
        this._coins_journal_open   = false;
        this._stuffs_journal_open = false;
        // Refus de sortie du Vestibule des songes (objet non magique) et
        // retour du « Fin du rêve » : rendus une fois puis consommés
        this._move_refusal         = null;
        this._dream_feedback       = null;
        // Dernier retour du clic « À identifier » (envoyé / révélé / refusé)
        this._identify_feedback  = null;
        // Dernier retour du transfert direct « Donner à… » (ok / refus)
        this._transfer_feedback  = null;
    },

    //********************************************  EVENT LISTENER  **************************************************//
    doActionAfter: function ( event_name, params ) {
        switch ( event_name ) {
            case "event__stuff__add":
            case "event__stuff__remove":
            case "event__stuff__equip": {
                let move_refusal = CONTROLLER.Character.current_character.getStuffs().getLastMoveRefusal();
                if ( move_refusal ) {
                    this._move_refusal = move_refusal;
                }
                this._refreshContent();
                return;
            }
            // « Fin du rêve » : conversion des objets non magiques du
            // Vestibule en argent (bourse du Vestibule) — feedback + re-rendu
            case "event__stuff__end_dream": {
                let count   = parseInt( params[ "param__dream__count" ], 10 ) || 0;
                let gained  = parseInt( params[ "param__dream__gained_pc" ], 10 ) || 0;
                let deleted = parseInt( params[ "param__dream__deleted" ], 10 ) || 0;
                this._dream_feedback = count
                    ? "Fin du rêve : " + count + " objet(s) non magique(s) converti(s) en " + gained + " pc — bourse du Vestibule des songes. Les objets magiques restent (trait onirique conservé)."
                    : "Fin du rêve : rien à convertir (que des objets magiques oniriques).";
                if ( deleted > 0 ) {
                    this._dream_feedback = ( count > 0 ? this._dream_feedback + " " : "Fin du rêve : " )
                        + deleted + " objet(s) supprimé(s) (onirique gratuit — magique ou non, sans conversion).";
                }
                this._refreshContent();
                return;
            }
            // The location move and the characteristics overrides
            // change the rendering : the whole content rebuilds (a
            // discrete gesture — the quantity typing stays in place, it
            // would cost too much per keystroke)
            case "event__stuff__set_location":
            case "event__stuff__edit_characteristics": {
                CONTROLLER.Character.current_character.doActionAfter( event_name, params );
                if ( event_name === "event__stuff__set_location" ) {
                    let move_refusal = CONTROLLER.Character.current_character.getStuffs().getLastMoveRefusal();
                    if ( move_refusal ) {
                        this._move_refusal = move_refusal;
                    }
                }
                this._refreshContent();
                return;
            }
            // The body slot and the current HP are routed to the domain by
            // the character BEFORE the windows broadcast (like add/remove)
            // : this window only refreshes, a re-dispatch would apply an HP
            // delta twice. The current HP is not displayed here (the Combat
            // schema owns it), so it falls through to the default handler
            case "event__stuff__set_slot":
                this._refreshContent();
                return;
            // The place free text, the comment and the quantity live on
            // their entry state : the domain owns the truth, the display
            // follows in place (nothing recalculates, the rebuild would
            // cost too much)
            case "event__stuff__edit_place":
            case "event__stuff__edit_comment": {
                CONTROLLER.Character.current_character.doActionAfter( event_name, params );
                let entry_dom           = this._getEntryDomElement( params[ "param__stuff__kind" ], params[ "param__stuff__value" ], params[ "param__stuff__serial" ] );
                let stuff_edited        = CONTROLLER.Character.current_character.getStuffs().getStuffByAddress( params[ "param__stuff__kind" ], params[ "param__stuff__value" ], params[ "param__stuff__serial" ] );
                if ( entry_dom && stuff_edited ) {
                    if ( event_name === "event__stuff__edit_place" ) {
                        entry_dom.setAttribute( "title", this._computeEntryTitle( stuff_edited ) );
                    }
                    else {
                        // The comment reads in its own column : the cell
                        // follows in place (the refreshes of the commit ran
                        // BEFORE the comment landed in the domain)
                        let comment_cell = entry_dom.querySelector( ".stuffs-entry-comment" );
                        if ( comment_cell ) {
                            comment_cell.textContent = stuff_edited.comment || "";
                            comment_cell.setAttribute( "title", stuff_edited.comment || "" );
                        }
                    }
                }
                this._refreshJournalList();
                return;
            }
            case "event__stuff__edit_quantity": {
                CONTROLLER.Character.current_character.doActionAfter( event_name, params );
                // The bulk total counts the consumables by unit : it
                // follows the quantity change in place
                this._updateBulkTotal();
                this._refreshJournalList();
                return;
            }
            // The current HP of a piece is not displayed here : only the
            // journal line follows the gesture
            case "event__stuff__edit_current_hp":
                this._refreshJournalList();
                return;
            case "event__stuffs_journal__remove_entry": {
                this._refreshContent();
                return;
            }
            // The categories only filter the rendering, the window keeps
            // its state alone : nothing travels to the character
            case "event__stuff__filter_location": {
                this.current_filter = params[ "param__stuff__location" ];
                this._refreshContent();
                return;
            }
            // The wallet refreshes on its own events (the domain already
            // landed, the character broadcast them here)
            // An operation that moved nothing (clamped to zero on the
            // leaving location) gets a user feedback under the zone title
            case "event__coins__operation": {
                let coins = CONTROLLER.Character.current_character.getCoins();
                this._coins_operation_error = coins.getLastOperationMoved()
                    ? null
                    : ( coins.getLastOperationError() || "Opération impossible — pas assez de pièces à l'emplacement de départ" );
                this._refreshContent();
                return;
            }
            case "event__coins_journal__remove_entry": {
                this._refreshContent();
                return;
            }
            // Le retour d'une demande d'identification (« À identifier »)
            case "event__stuff__identified": {
                let status = params[ "param__stuff__status" ];
                let item   = params[ "param__stuff__value" ] || "";
                if ( status === "revealed" ) {
                    this._identify_feedback = "« " + STUFFS.baseNameOf( item ) + " » identifié — l'objet réel est révélé.";
                }
                else if ( status === "partial" ) {
                    this._identify_feedback = "Réponse du MJ pour « " + STUFFS.baseNameOf( item ) + " » : révélation partielle (« Magique » + runes connues affichées, la puce reste).";
                }
                else if ( status === "answered" ) {
                    this._identify_feedback = "Réponse du MJ pour « " + STUFFS.baseNameOf( item ) + " » : rien de révélé, l'objet revient à « À identifier ».";
                }
                else if ( status === "sent" ) {
                    this._identify_feedback = "Demande d'identification envoyée au MJ pour « " + STUFFS.baseNameOf( item ) + " ».";
                }
                else if ( status === "untrained" ) {
                    this._identify_feedback = "Il faut être au moins qualifié en " + ( params[ "param__stuff__skill" ] || "la compétence requise" ) + " pour identifier cet objet.";
                }
                else if ( status === "denied" ) {
                    this._identify_feedback = "Identification réservée au MJ (depuis la page du joueur).";
                }
                else {
                    this._identify_feedback = "Demande non envoyée (hors ligne ou refusée).";
                }
                this._refreshContent();
                return;
            }
            // Retour du transfert direct « Donner à… » : feedback sous la
            // barre d'ajout + re-rendu (l'objet part de la liste sur un OK)
            case "event__stuff__transferred": {
                let _ok   = params[ "param__transfer__ok" ] === "1";
                let _item = params[ "param__stuff__value" ] || "";
                let _to   = params[ "param__transfer__to_name" ] || "";
                let _err  = params[ "param__transfer__error" ] || "";
                if ( _ok ) {
                    this._transfer_feedback = { "text": "« " + _item + " » donné à " + _to + ".", "ok": true };
                }
                else if ( _err === "pending" ) {
                    this._transfer_feedback = { "text": "Transfert refusé : « " + _item + " » est en cours d'identification (demande envoyée au MJ).", "ok": false };
                }
                else if ( _err === "denied" ) {
                    this._transfer_feedback = { "text": "Transfert refusé : " + _to + " doit d'abord vous ajouter comme membre (💾 → Partage).", "ok": false };
                }
                else if ( _err === "notfound" ) {
                    this._transfer_feedback = { "text": "Personnage introuvable — vérifiez le lien (?id=…).", "ok": false };
                }
                else if ( _err === "offline" ) {
                    this._transfer_feedback = { "text": "Hors ligne — Firestore injoignable, réessayez.", "ok": false };
                }
                else {
                    this._transfer_feedback = { "text": "Transfert de « " + _item + " » échoué.", "ok": false };
                }
                this._refreshContent();
                return;
            }
            // La fouille (onglet Notifications) a landed dans le domaine :
            // soldes, journal et sac à dos suivent (la prise part à la
            // bourse / au sac à dos)
            case "event__loot__taken":
                this._refreshContent();
                return;
            // Recalcul à l'activation de l'onglet, sur l'état frais du
            // personnage (comme les autres fenêtres du groupe)
            case "click_on__window_navigation__done":
                if ( this.name === params[ "window_name" ] ) {
                    this._refreshContent();
                }
                return;
        }
        WINDOW_V2.Element.prototype.doActionAfter.call( this, event_name, params );
    },

    //********************************************  HTML   **************************************************//
    computeHtmlWithData: function ( character_object ) {
        this.current_filter             = this.current_filter || STUFF.FILTER_ALL;
        this.content_dom_element_target = SERVICE.DOM.createElement( "div", { class: "stuffs-window" } );
        SERVICE.DOM.addElementToAfterEmpty( this.content_dom_element_target, this.dom_element_target );
        this._buildContent();
    },

    _refreshContent: function () {
        // The journal <details> open state is read BEFORE the emptying :
        // it survives the rebuild (a deletion or an operation must not
        // fold the journal back)
        let details = this.content_dom_element_target ? SERVICE.DOM.findChildWithCssSelector( this.content_dom_element_target, ".stuffs-coins-journal-details" ) : null;
        if ( details ) {
            this._coins_journal_open = details.hasAttribute( "open" );
        }
        let stuffs_details = this.content_dom_element_target ? SERVICE.DOM.findChildWithCssSelector( this.content_dom_element_target, ".stuffs-journal-details" ) : null;
        if ( stuffs_details ) {
            this._stuffs_journal_open = stuffs_details.hasAttribute( "open" );
        }
        SERVICE.DOM.empty( this.content_dom_element_target );
        this._buildContent();
    },

    _buildContent: function () {
        let stuffs = CONTROLLER.Character.current_character.getStuffs();
        this._buildAddBar( this.content_dom_element_target, stuffs );
        if ( this._identify_feedback ) {
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-identify-feedback" }, this._identify_feedback ), this.content_dom_element_target );
            this._identify_feedback = null;
        }
        if ( this._transfer_feedback ) {
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-transfer-feedback", "data-ok": this._transfer_feedback.ok ? "1" : "0" }, this._transfer_feedback.text ), this.content_dom_element_target );
            this._transfer_feedback = null;
        }
        if ( this._move_refusal ) {
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-add-error" }, this._move_refusal ), this.content_dom_element_target );
            this._move_refusal = null;
        }
        if ( this._dream_feedback ) {
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-dream-feedback" }, this._dream_feedback ), this.content_dom_element_target );
            this._dream_feedback = null;
        }
        this._buildCoinsZone( this.content_dom_element_target );
        for ( let l = 0, _size_l = STUFF.LOCATIONS.length; l < _size_l; l++ ) {
            let location_data = STUFF.LOCATIONS[ l ];
            if ( location_data.hidden ) {
                continue;   // belt_pouch : location interne, rendue dans la carte ceinture
            }
            if ( this.current_filter !== STUFF.FILTER_ALL && this.current_filter !== location_data.key ) {
                continue;
            }
            let section = SERVICE.DOM.addElementTo(
                SERVICE.DOM.createElement( "div", { class: "stuffs-section", "data-location": location_data.key } ),
                this.content_dom_element_target
            );
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-section-title" }, location_data.label ), section );
            // Refonte cartes : les entrées vivent dans une grille de cartes
            // (plus d'entête de colonnes titrées) ; une section vide
            // n'affiche qu'une ligne pointillée compacte
            if ( location_data.key === "equipped" ) {
                this._buildSchemaSection( section, stuffs );
            }
            else if ( location_data.key === "backpack" ) {
                this._buildBackpackSection( section, stuffs );
            }
            else {
                let entries = stuffs.getStuffsByLocation( location_data.key );

                if ( !entries.length ) {
                    this._buildEmptySection( section, location_data );
                }
                else {
                    let entries_box = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-entries" } ), section );

                    for ( let e = 0, _size_e = entries.length; e < _size_e; e++ ) {
                        this._buildEntry( entries_box, entries[ e ] );
                    }
                }
            }
        }
        this._buildStuffsJournal( this.content_dom_element_target );
    },

    //********************************************  EQUIPMENT JOURNAL   **************************************************//
    // Le journal de l'équipement en pied de l'onglet : un <details> replié
    // (l'état ouvert survit aux re-rendus) listant les gestes sur
    // l'inventaire du plus récent au plus ancien — ajout, retrait,
    // modification, don (« Donner à… »), fouille (drop de loot)
    _buildStuffsJournal: function ( parent ) {
        let stuffs  = CONTROLLER.Character.current_character.getStuffs();
        let journal  = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-journal" } ), parent );

        let details_attributes = { class: "stuffs-journal-details" };
        if ( this._stuffs_journal_open ) {
            details_attributes[ "open" ] = "open";
        }
        let details = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "details", details_attributes ), journal );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "summary", { class: "stuffs-journal-title" }, "Journal de l'équipement" ), details );

        let list = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-journal-list" } ), details );
        this._renderJournalEntries( list, stuffs.getJournalEntries() );
    },

    // Re-render of the journal list alone (the discrete gestures — comment,
    // quantity, HP — update it in place, a full rebuild would cost too much)
    _refreshJournalList: function () {
        if ( !this.content_dom_element_target ) {
            return;
        }
        let list = SERVICE.DOM.findChildWithCssSelector( this.content_dom_element_target, ".stuffs-journal-list" );
        if ( list ) {
            SERVICE.DOM.empty( list );
            this._renderJournalEntries( list, CONTROLLER.Character.current_character.getStuffs().getJournalEntries() );
        }
    },

    _renderJournalEntries: function ( list, entries ) {
        for ( let i = entries.length - 1; i >= 0; i-- ) {
            this._buildStuffsJournalEntry( list, entries[ i ] );
        }
    },

    _buildStuffsJournalEntry: function ( parent, entry ) {
        let row = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-journal-entry", "data-action": entry.action, "data-entry-uuid": entry.timestamp } ), parent );

        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "stuffs-journal-entry-date" }, this._formatJournalDate( entry.timestamp ) ), row );

        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", {
            class        : "stuffs-journal-entry-action",
            "data-action": entry.action,
            title        : STUFF.getJournalActionLabel( entry.action )
        }, STUFF.getJournalActionLabel( entry.action ) ), row );

        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "stuffs-journal-entry-icon", title: entry.kind && STUFF.getKindData( entry.kind ) ? STUFF.getKindData( entry.kind ).label : "" }, STUFF.ICONS[ entry.kind ] || "" ), row );

        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "stuffs-journal-entry-label" }, entry.label ), row );

        // La croix retire l'entrée du journal : l'uuid (timestamp) se lit du
        // data-attribute au clic, jamais inline
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", {
            class  : "stuffs-journal-entry-remove",
            title  : "Retirer cette entrée du journal (l'inventaire reste inchangé)",
            onclick: "MANAGER.EventManagerV2.doActionAfter(event,'event__stuffs_journal__remove_entry',{'param__stuffs_journal_entry__uuid':this.closest('.stuffs-journal-entry').getAttribute('data-entry-uuid')})"
        }, "×" ), row );
    },

    // The bar of the window : the « + » FIRST lands the sheet on the
    // LIBRARY (stuffs subject), the location categories filter the
    // sections, the carried bulk sits at the right
    //********************************************  COINS ZONE   **************************************************//
    // La partie Argent en tete de l'onglet : le total converti dans le
    // titre, un bloc de solde par emplacement (les puces de filtre actif
    // s'appliquent comme aux sections), puis le journal append-only (chaque
    // ligne applique son delta au solde de son emplacement a sa creation)
    _buildCoinsZone: function ( parent ) {
        let coins = CONTROLLER.Character.current_character.getCoins();
        let zone  = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-coins-zone" } ), parent );
        let title = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-coins-title" } ), zone );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "stuffs-coins-title-total" }, "Argent — total : " + STUFF.formatCoinsTotal( coins.getTotalCoinsMap() ) ), title );
        this._buildCoinsOpButtons( title );
        for ( let l = 0, _size_l = STUFF.COINS_LOCATIONS.length; l < _size_l; l++ ) {
            let location_data = STUFF.COINS_LOCATIONS[ l ];
            if ( this.current_filter !== STUFF.FILTER_ALL && this.current_filter !== location_data.key ) {
                continue;
            }
            this._buildCoinsLocationRow( zone, coins, location_data );
        }
        this._buildCoinsJournal( zone, coins );
    },

    // Une ligne de solde en LECTURE SEULE : label de l'emplacement + une
    // puce par monnaie (icône de la pièce + montant + unité collée « 25pp ») ;
    // l'argent ne se modifie QUE par une opération (la ligne du journal)
    _buildCoinsLocationRow: function ( parent, coins, location_data ) {
        let row     = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-coins-location", "data-location": location_data.key } ), parent );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "stuffs-coins-location-icon", title: STUFF.getCoinsLocationLabel( location_data.key ) }, STUFF.getCoinsLocationIcon( location_data.key ) ), row );
        let amounts = coins.getAmountsByLocation( location_data.key );
        for ( let c = 0, _size_c = STUFF.COINS.length; c < _size_c; c++ ) {
            let coin     = STUFF.COINS[ c ];
            let coin_box = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "stuffs-coins-coin", "data-coin": coin.key } ), row );
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "stuffs-coins-coin-icon stuffs-coin-" + coin.key } ), coin_box );
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "stuffs-coins-coin-value" }, "" + amounts[ coin.key ] ), coin_box );
            // L'unité collée au montant : « 25pp », pas « 25 pp »
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "stuffs-coins-coin-unit" }, coin.key ), coin_box );
        }
    },

    // Le journal : la ligne d'opération (deux sélecteurs — de / vers — avec
    // un 4e choix « Extérieur » pour un gain ou une dépense, 4 montants
    // positifs dont l'unité est collée au champ, un libellé optionnel et
    // « Valider » ; les valeurs se lisent de la ligne au clic, jamais
    // inline) puis les entrées du plus récent au plus ancien dans un
    // <details> replié, filtrées par la puce active comme les blocs
    _buildCoinsJournal: function ( parent, coins ) {

        let journal = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-coins-journal" } ), parent );

        // User feedback when the last operation was impossible (nothing
        // moved) : rendered once, then consumed
        if ( this._coins_operation_error ) {
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-coins-add-error" }, this._coins_operation_error ), journal );
            this._coins_operation_error = null;
        }

        let details_attributes = { class: "stuffs-coins-journal-details" };
        if ( this._coins_journal_open ) {
            details_attributes[ "open" ] = "open";
        }
        let details = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "details", details_attributes ), journal );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "summary", { class: "stuffs-coins-journal-title" }, "Journal" ), details );

        let entries = coins.getJournalEntries();

        let list    = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-coins-journal-list" } ), details );

        for ( let i = entries.length - 1; i >= 0; i-- ) {
            let entry = entries[ i ];
            if ( this.current_filter !== STUFF.FILTER_ALL && entry.location !== this.current_filter ) {
                continue;
            }
            this._buildCoinsJournalEntry( list, entry );
        }
    },

    // Les trois boutons d'opération du titre (POC validé) : gain (flèche
    // verte qui rentre dans la bourse), dépense (flèche rouge qui sort),
    // transfert (flèche blanche entre bourse et sac). Chacun ouvre la popup
    // d'opération avec sa route pré-réglée
    _buildCoinsOpButtons: function ( title ) {
        let box = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "stuffs-coins-op-buttons" } ), title );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "button", {
            class  : "stuffs-coins-op-button",
            "data-op": "gain",
            title  : "Gain — rentre dans la Bourse (depuis l'Extérieur)",
            onclick: "MANAGER.EventManagerV2.doActionAfter(event,'event__coins__open_operation',{'param__coins__op':'gain'})"
        }, '<span class="coins-op-arrow coins-op-arrow-gain coins-op-overlap-right">➡</span><span class="coins-op-anchor">' + STUFF.getCoinsLocationIcon( "equipped" ) + '</span>' ), box );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "button", {
            class  : "stuffs-coins-op-button",
            "data-op": "spend",
            title  : "Dépense — sort de la Bourse (vers l'Extérieur)",
            onclick: "MANAGER.EventManagerV2.doActionAfter(event,'event__coins__open_operation',{'param__coins__op':'spend'})"
        }, '<span class="coins-op-anchor">' + STUFF.getCoinsLocationIcon( "equipped" ) + '</span><span class="coins-op-arrow coins-op-arrow-spend coins-op-overlap-left">➡</span>' ), box );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "button", {
            class  : "stuffs-coins-op-button",
            "data-op": "move",
            title  : "Transférer — d'un emplacement à un autre",
            onclick: "MANAGER.EventManagerV2.doActionAfter(event,'event__coins__open_operation',{'param__coins__op':'move'})"
        }, '<span class="coins-op-anchor">' + STUFF.getCoinsLocationIcon( "equipped" ) + '</span><span class="coins-op-arrow coins-op-arrow-move">➡</span><span class="coins-op-anchor">' + STUFF.getCoinsLocationIcon( "backpack" ) + '</span>' ), box );
    },

    _buildCoinsJournalEntry: function ( parent, entry ) {
        let row           = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-coins-entry", "data-location": entry.location, "data-entry-uuid": entry.timestamp } ), parent );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "stuffs-coins-entry-date" }, this._formatJournalDate( entry.timestamp ) ), row );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "stuffs-coins-entry-icon", title: STUFF.getCoinsLocationLabel( entry.location ) }, STUFF.getCoinsLocationIcon( entry.location ) ), row );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "stuffs-coins-entry-amount" }, STUFF.formatCoinsDelta( entry.coins ) ), row );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "stuffs-coins-entry-label" }, entry.label ), row );
        // La croix retire l'entrée du journal : l'uuid (timestamp) se lit du
        // data-attribute au clic, jamais inline
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", {
            class  : "stuffs-coins-entry-remove",
            title  : "Retirer cette entrée du journal (les soldes restent inchangés)",
            onclick: "MANAGER.EventManagerV2.doActionAfter(event,'event__coins_journal__remove_entry',{'param__coins_journal_entry__uuid':this.closest('.stuffs-coins-entry').getAttribute('data-entry-uuid')})"
        }, "×" ), row );
    },

    // JJ/MM HH:MM
    _formatJournalDate: function ( timestamp ) {
        let date = new Date( timestamp );
        let pad  = function ( nb ) { return ( nb < 10 ? "0" : "" ) + nb; };
        return pad( date.getDate() ) + "/" + pad( date.getMonth() + 1 ) + " " + pad( date.getHours() ) + ":" + pad( date.getMinutes() );
    },

    _buildAddBar: function ( parent, stuffs ) {
        let add_bar = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-add-bar" } ), parent );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", {
            class  : "stuffs-add-button",
            title  : "Ajouter un équipement (Bibliothèque)",
            onclick: "CHARACTER.LibraryWindow.goToStuffsSubject()"
        }, "+" ), add_bar );
        let location_filters = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-location-filters" } ), add_bar );
        this._buildLocationFilter( location_filters, STUFF.FILTER_ALL, "Tous", stuffs.getSize() );
        for ( let l = 0, _size_l = STUFF.LOCATIONS.length; l < _size_l; l++ ) {
            let location_data = STUFF.LOCATIONS[ l ];
            if ( location_data.hidden ) {
                continue;   // belt_pouch : pas de puce, le contenu vit dans la carte ceinture
            }
            this._buildLocationFilter( location_filters, location_data.key, location_data.label, stuffs.getStuffsByLocation( location_data.key ).length );
        }
        // Le 🔄 de l'onglet Équipement : relit les notifications (et donc les
        // réponses du MJ aux demandes d'identification), même canal que le 🔄
        // de l'onglet Notifications — visible dès que Firestore est configuré
        if ( REMOTE.Save.isConfigured() ) {
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", {
                class  : "stuffs-refresh notes-loot-icon-btn",
                title  : NOTES.RELOAD_ALL_TITLE,
                onclick: "MANAGER.EventManagerV2.doActionAfter(event,'event__notes__reload_remote',{})"
            }, "🔄" ), add_bar );
        }
        // La jauge visuelle de l'encombrement vit à droite de la barre :
        // un range en lecture seule (pointer-events none en CSS), borné à
        // 2× le max — la moitié de la piste est donc exactement le max. Ses
        // graduations (0 / max / 2×max) surplombent les seuils de couleur
        let bulk_box            = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-bulk" } ), add_bar );
        let bulk_gauge          = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-bulk-gauge" } ), bulk_box );
        this.bulk_ticks_element = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-bulk-ticks" } ), bulk_gauge );
        this.bulk_tick_start    = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "stuffs-bulk-tick stuffs-bulk-tick-start" } ), this.bulk_ticks_element );
        this.bulk_tick_mid      = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "stuffs-bulk-tick stuffs-bulk-tick-mid" } ), this.bulk_ticks_element );
        this.bulk_tick_end      = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "stuffs-bulk-tick stuffs-bulk-tick-end" } ), this.bulk_ticks_element );
        this.bulk_range_element = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "input", {
            "class"   : "stuffs-bulk-range",
            "type"    : "range",
            "min"     : "0",
            "step"    : "0.1",
            "tabindex": "-1"
        } ), bulk_gauge );
        let bulk_label          = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-bulk-label" } ), bulk_box );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "stuffs-bulk-label-text" }, "Encombrement" ), bulk_label );
        this.bulk_dom_element   = SERVICE.DOM.addElementTo(
            SERVICE.DOM.createElement( "div", { class: "stuffs-bulk-total" } ),
            bulk_label
        );
        // The bulk counter of the domain feeds the window : every counter
        // lands on the window's own counters (warnings/errors ride to the
        // tab badge), the bulk value itself calls back update() which
        // rewrites this div — addElement dedups, re-branching at each
        // render is safe
        stuffs.setCountersParent( this );
        stuffs.getCounter( "bulk" ).setParent( this );
        stuffs.getCounter( "bulk_max" ).setParent( this );
        this._updateBulkTotal();
    },

    // Counter contract : the domain bulk counter pushes its value here
    update: function ( name, nb_counter ) {
        this._updateBulkTotal();
    },

    _buildLocationFilter: function ( parent, location_key, location_label, stuffs_count ) {
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", {
            class          : "stuffs-location-filter",
            "data-location": location_key,
            "data-selected": this.current_filter === location_key ? "true" : "false",
            onclick        : "MANAGER.EventManagerV2.doActionAfter(event,'event__stuff__filter_location',{'param__stuff__location':this.getAttribute('data-location')})"
        }, location_label + " (" + stuffs_count + ")" ), parent );
    },

    // Une section vide n'occupe pas la place d'une section pleine : une
    // seule ligne pointillée « Rien ici » + « + Ajouter » (qui bascule sur
    // la Bibliothèque comme le + de la barre)
    _buildEmptySection: function ( section, location_data ) {

        let empty = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-empty", "data-location": location_data.key } ), section );

        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "stuffs-empty-text" }, "Rien ici pour le moment." ), empty );

        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "button", {
            class  : "stuffs-empty-add",
            title  : "Ajouter un équipement (Bibliothèque)",
            onclick: "CHARACTER.LibraryWindow.goToStuffsSubject()"
        }, "+ Ajouter" ), empty );
    },

    _buildEntry: function ( section, stuff ) {
        let entry = SERVICE.DOM.addElementTo(
            SERVICE.DOM.createElement( "div", {
                class        : "stuffs-entry",
                "data-kind"  : stuff.kind,
                "data-value" : stuff.value,
                "data-serial": stuff.serial === null || stuff.serial === undefined ? "" : String( stuff.serial ),
                "title"      : this._computeEntryTitle( stuff )
            } ),
            section
        );
        this._addObjectCell( entry, stuff );
        this._addCharsCell( entry, stuff );
        this._addCommentCell( entry, stuff );
        this._addQuantityCell( entry, stuff );
        this._addBulkCell( entry, stuff );
        this._addEditCell( entry, stuff );
    },

    // The equipped section is a BODY SCHEMA : one case per slot
    // (STUFF.SCHEMA_AREAS), only the occupied ones render (an empty case
    // appears when a piece lands on it), the card of the piece sits in its
    // case, the affixed pieces list under their host
    _buildSchemaSection: function ( section, stuffs ) {
        let equipped = stuffs.getStuffsByLocation( "equipped" );
        if ( !equipped.length ) {
            this._buildEmptySection( section, STUFF.getLocationData( "equipped" ) );
            return;
        }
        let by_case = {};
        for ( let e = 0, _size_e = equipped.length; e < _size_e; e++ ) {
            let stuff     = equipped[ e ];
            let host_slot = STUFF.getHostBodySlot( stuff.getSlot() );
            let case_key  = STUFF.getSlotCase( host_slot || stuff.getSlot() );
            if ( !by_case[ case_key ] ) {
                by_case[ case_key ] = { "main": null, "hosts": [] };
            }
            if ( host_slot ) {
                by_case[ case_key ].hosts.push( stuff );
            }
            else {
                by_case[ case_key ].main = stuff;
            }
        }
        let schema = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-schema" } ), section );
        for ( let r = 0, _size_r = STUFF.SCHEMA_AREAS.length; r < _size_r; r++ ) {
            let row = STUFF.SCHEMA_AREAS[ r ];
            for ( let c = 0, _size_c = row.length; c < _size_c; c++ ) {
                let slot_key = row[ c ];
                let content  = by_case[ slot_key ];
                if ( !content || ( !content.main && !content.hosts.length ) ) {
                    continue;
                }
                let slot_box  = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-slot", "data-slot": slot_key } ), schema );
                let slot_data = STUFF.getSlotData( slot_key );
                SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-slot-label" }, slot_data ? slot_data.label : ( slot_key === STUFF.NO_SLOT_KEY ? STUFF.NO_SLOT_LABEL : slot_key ) ), slot_box );
                if ( content.main ) {
                    this._buildCard( slot_box, content.main, "equipped" );
                    if ( content.main.value === STUFF.BELT_ITEM_NAME ) {
                        this._buildBeltCases( slot_box, stuffs );
                    }
                }
                if ( content.hosts.length ) {
                    let hosts_box = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-slot-hosts" } ), slot_box );
                    for ( let h = 0, _size_h = content.hosts.length; h < _size_h; h++ ) {
                        let host_line = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-slot-host" } ), hosts_box );
                        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "stuffs-entry-kind" }, STUFF.ICONS[ content.hosts[ h ].kind ] || STUFF.ICONS.other ), host_line );
                        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "stuffs-slot-host-name" }, content.hosts[ h ].value ), host_line );
                    }
                }
            }
        }
    },

    // The backpack renders as a LIST of clickable rows : a click on a row
    // equips the piece (event__stuff__equip — consumables go straight to the
    // belt), same gesture as the old cards, presentation only changes
    _buildBackpackSection: function ( section, stuffs ) {
        let entries = stuffs.getStuffsByLocation( "backpack" );
        if ( !entries.length ) {
            this._buildEmptySection( section, STUFF.getLocationData( "backpack" ) );
            return;
        }
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-section-hint" }, "Cliquer sur une ligne pour équiper — les consommables vont en ceinture (" + stuffs.getBeltUnits() + " / " + STUFF.BELT_CAPACITY + " unités) — " + entries.length + " disponible" + ( entries.length > 1 ? "s" : "" ) ), section );
        let entries_box = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-entries stuffs-entries--list" } ), section );
        for ( let e = 0, _size_e = entries.length; e < _size_e; e++ ) {
            this._buildBackpackRow( entries_box, entries[ e ] );
        }
    },

    // A backpack list row : the same cells as a list entry, plus the click
    // that equips the piece (the chips inside stop the propagation themselves)
    _buildBackpackRow: function ( parent, stuff ) {
        let row = SERVICE.DOM.addElementTo(
            SERVICE.DOM.createElement( "div", {
                class        : "stuffs-entry stuffs-row--clickable",
                "data-kind"  : stuff.kind,
                "data-value" : stuff.value,
                "data-serial": stuff.serial === null || stuff.serial === undefined ? "" : String( stuff.serial ),
                "title"      : this._computeEquipTitle( stuff )
            } ),
            parent
        );
        row.setAttribute( "onclick", "MANAGER.EventManagerV2.doActionAfter(event,'event__stuff__equip',{'param__stuff__kind':this.getAttribute('data-kind'),'param__stuff__value':this.getAttribute('data-value'),'param__stuff__serial':this.getAttribute('data-serial')})" );
        this._addObjectCell( row, stuff );
        this._addCharsCell( row, stuff );
        this._addCommentCell( row, stuff );
        this._addQuantityCell( row, stuff );
        this._addBulkCell( row, stuff );
        this._addEditCell( row, stuff );
    },

    // The consumable belt card carries its BELT_CAPACITY cases under it : one
    // case per content entry (a stack shows its ×N), the counter reads
    // UNITS. A filled case opens the entry's edit popup (move it out of
    // the belt or remove it)
    _buildBeltCases: function ( parent, stuffs ) {
        let content = stuffs.getStuffsByLocation( STUFF.BELT_LOCATION );
        let head    = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-belt-head" } ), parent );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "stuffs-belt-count" }, stuffs.getBeltUnits() + " / " + STUFF.BELT_CAPACITY + " unités" ), head );
        let grid = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-belt-cases" } ), parent );
        for ( let c = 0; c < STUFF.BELT_CAPACITY; c++ ) {
            let entry = content[ c ] || null;
            let cell  = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-belt-case" + ( entry ? " stuffs-belt-case--filled" : "" ) } ), grid );
            if ( !entry ) {
                SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "stuffs-belt-case-empty" }, "·" ), cell );
                continue;
            }
            cell.setAttribute( "data-kind", entry.kind );
            cell.setAttribute( "data-value", entry.value );
            cell.setAttribute( "data-serial", entry.serial === null || entry.serial === undefined ? "" : String( entry.serial ) );
            cell.setAttribute( "title", entry.getCardName() + ( entry.quantity > 1 ? " ×" + entry.quantity : "" ) + " — cliquer pour éditer (sortir de la ceinture, retirer)" );
            cell.setAttribute( "onclick", "MANAGER.EventManagerV2.doActionAfter(event,'event__stuff__open_edit_popup',{'param__stuff__kind':this.getAttribute('data-kind'),'param__stuff__value':this.getAttribute('data-value'),'param__stuff__serial':this.getAttribute('data-serial')})" );
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "stuffs-belt-case-name" }, entry.getCardName() ), cell );
            if ( entry.quantity > 1 ) {
                SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "stuffs-belt-case-qty" }, "×" + entry.quantity ), cell );
            }
        }
    },

    // A card (vignette) of the ÉQUIPÉ schema : the top row carries the slot
    // label (or the hand picker of a one-handed weapon) on the left and the
    // actions on the right (gear + unequip cross), then the same cells as a
    // list entry
    _buildCard: function ( parent, stuff, mode ) {
        let card = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", {
            class        : "stuffs-entry stuffs-card",
            "data-kind"  : stuff.kind,
            "data-value" : stuff.value,
            "data-serial": stuff.serial === null || stuff.serial === undefined ? "" : String( stuff.serial ),
            "title"      : this._computeEntryTitle( stuff )
        } ), parent );
        let top      = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-card-top" } ), card );
        let slot_key = stuff.getSlot();
        let case_key = STUFF.getSlotCase( slot_key );
        if ( mode === "equipped" && STUFFS.getFieldValue( stuff.value, "Mains" ) === "1" && ( case_key === "main" || case_key === "off_hand" ) ) {
            let pick       = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-slot-pick" } ), top );
            let hand_slots = [ "main", "off_hand" ];
            for ( let h = 0, _size_h = hand_slots.length; h < _size_h; h++ ) {
                let hand_slot = hand_slots[ h ];
                let hand_data = STUFF.getSlotData( hand_slot );
                SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", {
                    class         : "stuffs-slot-choice",
                    "data-slot"   : hand_slot,
                    "data-active" : slot_key === hand_slot ? "true" : "false",
                    "title"       : "Équiper en " + ( hand_data ? hand_data.label.toLowerCase() : hand_slot ),
                    onclick       : "MANAGER.EventManagerV2.doActionAfter(event,'event__stuff__set_slot',{'param__stuff__kind':this.closest('.stuffs-entry').getAttribute('data-kind'),'param__stuff__value':this.closest('.stuffs-entry').getAttribute('data-value'),'param__stuff__serial':this.closest('.stuffs-entry').getAttribute('data-serial'),'param__stuff__slot':this.getAttribute('data-slot')})"
                }, hand_data ? hand_data.label : hand_slot ), pick );
            }
        }
        else {
            let slot_data = STUFF.getSlotData( slot_key );
            let top_label = slot_data ? slot_data.label : ( slot_key || STUFF.NO_SLOT_LABEL );
            if ( STUFFS.isTwoHanded( stuff.value ) ) {
                top_label = STUFF.TWO_HANDS_LABEL;
            }
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "stuffs-card-slot" }, top_label ), top );
        }
        let actions = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-card-actions" } ), top );
        this._addEditCell( actions, stuff );
        if ( mode === "equipped" ) {
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", {
                class  : "stuffs-entry-unequip",
                title  : "Déquiper (retour au sac à dos)",
                onclick: "MANAGER.EventManagerV2.doActionAfter(event,'event__stuff__set_location',{'param__stuff__kind':this.closest('.stuffs-entry').getAttribute('data-kind'),'param__stuff__value':this.closest('.stuffs-entry').getAttribute('data-value'),'param__stuff__serial':this.closest('.stuffs-entry').getAttribute('data-serial'),'param__stuff__location':'backpack'})"
            }, "✕" ), actions );
        }
        this._addObjectCell( card, stuff );
        this._addCharsCell( card, stuff );
        this._addCommentCell( card, stuff );
        this._addQuantityCell( card, stuff );
        this._addBulkCell( card, stuff );
    },

    _addObjectCell: function ( entry, stuff ) {
        let object_cell        = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-entry-object stuffs-col-object" } ), entry );
        let kind_data_for_icon = STUFF.getKindData( stuff.kind );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", {
            class  : "stuffs-entry-kind",
            "title": kind_data_for_icon ? kind_data_for_icon.label : ""
        }, STUFF.ICONS[ stuff.kind ] || STUFF.ICONS.other ), object_cell );
        // The name shows the BASE model only ; the runes of a rune-composed
        // name ("Dague (Puissance d'arme +1)") are chips of their OWN line,
        // like the traits. An UNIDENTIFIED magic item hides them (its magic
        // stays hidden : no rune, no « Magique » trait, no info popup)
        let name_parts = STUFFS.splitRunesOf( stuff.value );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "stuffs-entry-value", "title": stuff.isUnidentified() ? "" : stuff.value }, stuff.getCardName() ), object_cell );
        if ( !stuff.isUnidentified() && STUFFS.getEntryData( stuff.value ) ) {
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", {
                class  : "stuffs-entry-info gs-link-information",
                title  : "Information",
                onclick: "MANAGER.EventManagerV2.doActionAfter(event,'event__show_information__item',{'param__stuff__value':this.closest('.stuffs-entry').getAttribute('data-value')})"
            }, "?" ), object_cell );
        }
        this._addRunesBox( object_cell, stuff, name_parts );
        // The display traits of the scraped entry, small chips UNDER the name
        // (own line : the object cell wraps). An unidentified item looks
        // NORMAL : NO scraped trait at all, only the « À identifier » chip —
        // a partial reveal (revealed_parts, posées par le MJ) adds « Magique »
        // (the known runes live in the runes box above)
        let traits = STUFFS.getTraits( stuff.value );
        if ( stuff.isUnidentified() ) {
            traits = [];
            if ( ( stuff.revealed_parts || [] ).length ) {
                traits.push( STUFF.MAGIC_TRAIT );
            }
        }
        // Le trait onirique (flag dream_origin, permanent) s'affiche sur la
        // carte : l'objet partira en argent à la Fin du rêve s'il n'est pas
        // magique. Chip non cliquable (stopPropagation : la carte équipe).
        // Même pattern pour « onirique gratuit » (flag dream_free) : supprimé
        // à la Fin du rêve, magique ou non, sans conversion
        let is_onirique = stuff.isDreamOrigin();
        let is_free     = stuff.isDreamFree();
        if ( traits.length || stuff.isUnidentified() || is_onirique || is_free ) {
            let traits_box = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "stuffs-entry-traits" } ), object_cell );
            if ( is_onirique ) {
                SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", {
                    class   : "stuffs-entry-trait stuffs-entry-trait--dream",
                    title   : "Objet onirique — converti en argent à la Fin du rêve s'il n'est pas magique ; ne s'entrepose qu'au Vestibule des songes",
                    onclick : "event.stopPropagation();"
                }, STUFF.ONIRIQUE_TRAIT_LABEL ), traits_box );
            }
            if ( is_free ) {
                SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", {
                    class   : "stuffs-entry-trait stuffs-entry-trait--dream-free",
                    title   : "Objet onirique gratuit — supprimé à la Fin du rêve, magique ou non, sans conversion en argent",
                    onclick : "event.stopPropagation();"
                }, STUFF.ONIRIQUE_FREE_TRAIT_LABEL ), traits_box );
            }
            if ( stuff.isUnidentified() ) {
                this._addUnidentifiedChip( traits_box, stuff );
            }
            for ( let t = 0, _size_t = traits.length; t < _size_t; t++ ) {
                let is_magic_trait = traits[ t ] === STUFF.MAGIC_TRAIT;
                SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", {
                    class      : "stuffs-entry-trait" + ( is_magic_trait ? " stuffs-entry-trait--magic" : "" ),
                    "data-value": traits[ t ],
                    "title"    : is_magic_trait ? "Informations sur l'objet (ce que l'identification a révélé)" : "Informations sur ce trait",
                    "onclick"  : is_magic_trait
                        ? "event.stopPropagation(); MANAGER.EventManagerV2.doActionAfter(event,'event__show_information__item',{'param__stuff__value':this.closest('.stuffs-entry').getAttribute('data-value')})"
                        : "event.stopPropagation(); MANAGER.EventManagerV2.doActionAfter(event,'event__show_information__trait',{'param__trait__name':this.getAttribute('data-value')})"
                }, traits[ t ] ), traits_box );
            }
        }
    },

    // The runes (and free bonus parts) of a rune-composed name, as chips on
    // their OWN line under the name — each rune chip opens the rune's item
    // popup ("Puissance d'arme +1 (rune)"). Unidentified : only the revealed
    // parts show, plus a "…" chip while some stay hidden (rule shared with
    // the edit popup : STUFFS.displayedRuneParts)
    _addRunesBox: function ( parent, stuff, name_parts ) {
        let parts = STUFFS.displayedRuneParts( stuff, name_parts );
        if ( !parts.length ) {
            return;
        }
        let box = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "stuffs-entry-runes" } ), parent );
        for ( let i = 0, _size_i = parts.length; i < _size_i; i++ ) {
            let part        = parts[ i ];
            let is_rune     = STUFFS.isRuneLabel( part );
            let is_ellipsis = part === "…";
            let attrs       = {
                class      : "stuffs-entry-rune" + ( is_rune ? "" : ( is_ellipsis ? " stuffs-entry-rune--hidden" : " stuffs-entry-rune--free" ) ),
                "data-value": part,
                title      : is_ellipsis ? "Runes non encore révélées" : ( is_rune ? "Informations sur cette rune" : "Bonus libre (hors dataset)" )
            };
            if ( is_rune ) {
                attrs[ "data-rune" ] = part + " (rune)";
                attrs[ "onclick" ]   = "event.stopPropagation(); MANAGER.EventManagerV2.doActionAfter(event,'event__show_information__item',{'param__stuff__value':this.getAttribute('data-rune')})";
            }
            else {
                attrs[ "onclick" ] = "event.stopPropagation();";
            }
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", attrs, part ), box );
        }
    },

    // The identify chip : « À identifier » (click opens the « Identifier une
    // magie » popup with a qualifying skill — owner without skill gets the MJ
    // direct-reveal shortcut ; no skill and not owner : « disabled » but still
    // carries its onclick, the controller answers with an immediate feedback).
    // While a request is PENDING (identify_pending, posé au commit) the chip
    // reads « Identification » + a 🔄 refresh : click = re-read the remote doc
    // to catch the admin answer (event__stuff__identify_refresh, même canal que
    // le 🔄 global).
    _addUnidentifiedChip: function ( parent, stuff ) {
        let character      = CONTROLLER.Character.current_character;
        let is_owner       = CONTROLLER.Character.remote_access === "owner";
        let can_identify   = character.canIdentifyAny() || is_owner;
        let owner_shortcut = is_owner && !character.canIdentifyAny();
        let pending        = stuff.isIdentifyPending();
        let params         = "{'param__stuff__kind':this.closest('.stuffs-entry').getAttribute('data-kind'),'param__stuff__value':this.closest('.stuffs-entry').getAttribute('data-value'),'param__stuff__serial':this.closest('.stuffs-entry').getAttribute('data-serial')}";
        let chip           = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", {
            class: "stuffs-entry-trait stuffs-entry-trait--unidentified" + ( can_identify ? "" : " disabled" ),
            title: pending
                ? "Demande d'identification envoyée — cliquez (ou 🔄) pour relire la réponse du MJ"
                : ( !can_identify
                    ? "Identification impossible ici — il faut être au moins qualifié dans Arcanes, Religion, Occultisme ou Nature"
                    : ( owner_shortcut
                        ? "Révéler l'objet directement (vous êtes le propriétaire du personnage)"
                        : "Identifier l'objet (compétence selon la tradition de l'objet, au moins qualifié requis, compétence envoyée au MJ)" ) )
        }, pending ? "Identification" : STUFF.UNIDENTIFIED_TRAIT ), parent );
        if ( pending ) {
            chip.setAttribute( "onclick", "event.stopPropagation(); MANAGER.EventManagerV2.doActionAfter(event,'event__stuff__identify_refresh'," + params + ")" );
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", {
                class  : "stuffs-identify-refresh",
                title  : "Relire la demande (le MJ a-t-il répondu ?)",
                onclick: "event.stopPropagation(); MANAGER.EventManagerV2.doActionAfter(event,'event__stuff__identify_refresh'," + params + ")"
            }, "🔄" ), chip );
        }
        else {
            chip.setAttribute( "onclick", "event.stopPropagation(); MANAGER.EventManagerV2.doActionAfter(event,'event__stuff__identify'," + params + ")" );
        }
    },

    _addCharsCell: function ( entry, stuff ) {
        let kind_data = STUFF.getKindData( stuff.kind );
        if ( kind_data && kind_data.inline_fields ) {
            let chars_values = [];
            for ( let f = 0, _size_f = kind_data.inline_fields.length; f < _size_f; f++ ) {
                let char_value = stuff.getCharacteristicValue( kind_data.inline_fields[ f ] );
                if ( char_value ) {
                    chars_values.push( { "label": kind_data.inline_fields[ f ], "value": char_value } );
                }
            }
            if ( chars_values.length ) {
                let chars_cell = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-entry-chars stuffs-col-chars" } ), entry );
                for ( let f = 0, _size_f = chars_values.length; f < _size_f; f++ ) {
                    let char_part = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "stuffs-entry-char" } ), chars_cell );
                    SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "stuffs-entry-char-label" }, chars_values[ f ].label ), char_part );
                    SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "stuffs-entry-char-value" }, chars_values[ f ].value ), char_part );
                }
            }
        }
    },

    _addCommentCell: function ( entry, stuff ) {
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", {
            class  : "stuffs-entry-comment stuffs-col-comment",
            "title": stuff.comment || ""
        }, stuff.comment || "" ), entry );
    },

    // The quantity stays READ on the card and only shows PAST 1, with its
    // label ("quantité : X") ; never on an equipped piece (the editing lives
    // in the gear popup)
    _addQuantityCell: function ( entry, stuff ) {
        // La quantité ne s'affiche que sur un objet EMPILABLE (léger, non
        // équipé) au-delà de 1 — un objet porté ou d'encombrement >= 1 est
        // un exemplaire distinct, il n'a pas de quantité (2026-12-16)
        if ( stuff.hasQuantity() && stuff.quantity > 1 ) {
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "stuffs-entry-quantity stuffs-col-quantity", "title": "Quantité" }, "quantité : " + stuff.quantity ), entry );
        }
    },

    _addBulkCell: function ( entry, stuff ) {
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "stuffs-entry-bulk stuffs-col-bulk", "title": "Encombrement" }, STUFFS.getFieldValue( stuff.value, "bulk" ) || "—" ), entry );
    },

    _addEditCell: function ( entry, stuff ) {
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", {
            class  : "stuffs-entry-edit stuffs-col-actions",
            title  : "Modifier",
            onclick: "MANAGER.EventManagerV2.doActionAfter(event,'event__stuff__open_edit_popup',{'param__stuff__kind':this.closest('.stuffs-entry').getAttribute('data-kind'),'param__stuff__value':this.closest('.stuffs-entry').getAttribute('data-value'),'param__stuff__serial':this.closest('.stuffs-entry').getAttribute('data-serial')})"
        }, "⚙" ), entry );
    },

    _computeEquipTitle: function ( stuff ) {
        // The title uses the card name : an unidentified item must not leak
        // its real name in the tooltip
        let shown = stuff.getCardName();
        // Consommable : le clic l'envoie en ceinture, pas sur le schéma
        if ( STUFFS.isConsumable( stuff.value ) ) {
            return "Placer « " + shown + " » dans la ceinture à consommable (clic sur la ligne)";
        }
        if ( STUFFS.isTwoHanded( stuff.value ) ) {
            return "Équiper « " + shown + " » à deux mains (occupe Main + Main secondaire, le bouclier repart au sac)";
        }
        let slot_data = STUFF.getSlotData( stuff.getSlot() );
        return "Équiper « " + shown + " » sur « " + ( slot_data ? slot_data.label : stuff.getSlot() ) + " »";
    },
    //********************************************  DATA   **************************************************//
    _getEntryDomElement: function ( kind, value, serial ) {
        // The stuff names carry apostrophes : the selector by value
        // embeds double quotes (JSON.stringify), never single ones
        return this.content_dom_element_target.querySelector( ".stuffs-entry[data-kind='" + kind + "'][data-value=" + JSON.stringify( value ) + "][data-serial=" + JSON.stringify( serial || "" ) + "]" );
    },

    _computeEntryTitle: function ( stuff ) {
        // The comment reads in ITS column, only the place stays here (the
        // place owns no column, the entry title is its only display)
        if ( stuff.location === "stored" && stuff.place ) {
            return "Lieu : " + stuff.place;
        }
        return "";
    },

    // The bar total reads "porté / max" and carries its state in a data
    // attribute (the CSS colors on it) : over the max = warning, over
    // twice the max = error (PF2 : no more move)
    _updateBulkTotal: function () {
        if ( !this.bulk_dom_element ) {
            return;
        }
        let character  = CONTROLLER.Character.current_character;
        let stuffs     = character.getStuffs();
        let bulk_total = stuffs.getBulkTotal( STUFF.CARRIED_LOCATIONS );
        let bulk_max   = stuffs.getBulkMax( character );
        let bulk_state = "ok";
        if ( bulk_total > 2 * bulk_max ) {
            bulk_state = "critical";
        }
        else if ( bulk_total > bulk_max ) {
            bulk_state = "over";
        }
        // One decimal at most, French style (0,1 light bulk steps)
        this.bulk_dom_element.textContent = String( bulk_total ).replace( ".", "," ) + " / " + bulk_max;
        SERVICE.DOM.setDataSet( this.bulk_dom_element, "bulkState", bulk_state );
        SERVICE.DOM.setDataSet( this.bulk_dom_element.closest( ".stuffs-bulk" ), "bulkState", bulk_state );
        // La jauge suit : piste 0 → 2×max (le max tombe à mi-piste), le
        // curseur est clampé en bout de piste au-delà du double
        this.bulk_range_element.setAttribute( "max", "" + ( 2 * bulk_max ) );
        this.bulk_range_element.value = "" + Math.min( bulk_total, 2 * bulk_max );
        this.bulk_range_element.setAttribute( "aria-label", "Encombrement porté : " + String( bulk_total ).replace( ".", "," ) + " sur " + bulk_max );
        // Les graduations suivent le max : 0, max à mi-piste, 2×max en bout
        // de piste ; l'état se pose aussi sur le parent du range (la jauge)
        this.bulk_tick_start.textContent = "0";
        this.bulk_tick_mid.textContent   = "" + bulk_max;
        this.bulk_tick_end.textContent   = "" + ( 2 * bulk_max );
        SERVICE.DOM.setDataSet( this.bulk_range_element.parentElement, "bulkState", bulk_state );
        let for_modifier = character.getCharacteristics().getContentByUUID( CHARACTERISTICS.FOR.key ).getModifierValue();
        let title        = "Encombrement max : " + bulk_max + " (10 + modificateur de Force " + ( for_modifier >= 0 ? "+" : "" ) + for_modifier + ")";
        if ( bulk_state === "over" ) {
            title = "Surchargé : " + String( bulk_total ).replace( ".", "," ) + " portés pour " + bulk_max + " autorisés";
        }
        else if ( bulk_state === "critical" ) {
            title = "Au-delà du double de l'encombrement max (" + bulk_max + ") : plus de déplacement";
        }
        this.bulk_dom_element.setAttribute( "title", title );
    }
};

SERVICE.CLASS.addPrototype( CHARACTER.StuffsWindow, WINDOW_V2.ElementFromData );
CHARACTER.StuffsWindow.NAME = "stuffs_sheet";


