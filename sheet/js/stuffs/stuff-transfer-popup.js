"use strict";

// ─────────────────────────────────────────────────────────────────────────────
// CHARACTER.StuffTransferPopup
// Popup de TRANSFERT direct d'un équipement vers un autre personnage (le
// bouton « Donner à… » de la popup d'édition l'ouvre, visible seulement quand
// Firestore est configuré). Destinataire au choix dans une liste : les
// personnages du MÊME GROUPE admin que la feuille courante (listCharacters —
// le list est autorisé à tout connecté — filtré via admin_groups/{owner}, get
// ouvert à tout connecté), libellés par leur nom seul, triés par nom, soi-même
// exclu. Valider pose event__stuff__transfer au personnage (identité de
// l'objet en champs de la popup, uuid du destinataire repris du choix dans la
// liste — jamais inline) ; Quitter referme sans rien changer. La popup vit sur
// le slot CONTROLLER.Character.edition_popup comme les autres popups d'édition.
// ─────────────────────────────────────────────────────────────────────────────
/**
 * @class CHARACTER.StuffTransferPopup
 * @extends OBJECT.InterfaceHtml
 */
CHARACTER.StuffTransferPopup = function ( kind, value, serial ) {
    this.init( kind, value, serial );
};
CHARACTER.StuffTransferPopup.prototype = {
    init: function ( kind, value, serial ) {
        this.kind     = kind;
        this.value    = value;
        this.serial   = ( serial === null || serial === undefined || serial === "" ) ? null : String( serial );
        this.resolved             = null;
        this.recipients           = [];
        this.recipients_row       = null;
        this.recipients_select    = null;
        this.feedback_dom_element = null;
        this.computeHtml();
        this._loadRecipients();
    },
    //********************************************  EVENT LISTENER  **************************************************//
    close: function () {
        SERVICE.DOM.removeElement( this.getDomElement() );
    },
    doActionAfter: function ( event_name, params ) {
        switch ( event_name ) {
            case "event__stuff__transfer_pick": {
                this._pick();
                return;
            }
            case "event__stuff__transfer_commit": {
                this._commit();
                return;
            }
        }
    },
    //********************************************  HTML   **************************************************//
    computeHtml: function () {
        this.setDomElement( SERVICE.DOM.createElement( "div", { class: "popup" } ) );
        let container = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "edition-property-popup stuffs-form-popup stuffs-transfer-popup" } ), this.getDomElement() );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "title" }, "Donner « " + this.value + " » à un autre personnage" ), container );
        let body = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-form-popup-body" } ), container );
        // La liste des destinataires (personnages du même groupe admin que la
        // feuille courante, lue en async à l'ouverture) : la ligne est masquée
        // tant qu'elle est vide (data-empty=1)
        this.recipients_row = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-form-popup-row stuffs-transfer-recipients-row", "data-empty": "1" } ), body );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-form-popup-label" }, "Destinataire" ), this.recipients_row );
        this.recipients_select = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "select", {
            "class"    : "stuffs-transfer-to-select",
            "data-name": "transfer-to-select",
            onchange   : "MANAGER.EventManagerV2.doActionAfter(event,'event__stuff__transfer_pick',{})"
        } ), this.recipients_row );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "option", { "value": "" }, "— Chargement… —" ), this.recipients_select );
        let feedback_row = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-form-popup-row" } ), body );
        this.feedback_dom_element = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "stuffs-transfer-feedback" }, "" ), feedback_row );
        // Les actions vivent EN BAS de la popup, sous le corps
        let actions = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "popup-up-actions" } ), container );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "button popup-up-valid", onclick: "CONTROLLER.Character.doActionAfter('event__stuff__transfer_commit')" }, "Valider" ), actions );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "button popup-up-cancel", onclick: "CONTROLLER.Character.doActionAfter('event__form__reset')" }, "Quitter" ), actions );
        SERVICE.DOM.addElementTo( this.getDomElement(), document.querySelector( "body" ) );
    },
    //********************************************  DATA   **************************************************//
    // Charge la liste des destinataires : personnages appartenant au(x) même(s)
    // groupe(s) admin que la feuille courante (listCharacters, list autorisé à
    // tout connecté, filtré via admin_groups/{owner} — get ouvert à tout
    // connecté). Feuille dans aucun groupe (ou groupes illisibles) : liste
    // vide, Valider refuse tant qu'aucun destinataire n'est choisi.
    _loadRecipients: function () {
        if ( typeof REMOTE.Save.isConfigured !== "function" || !REMOTE.Save.isConfigured() ) {
            return;
        }
        if ( typeof REMOTE.Save.listCharacters !== "function" ) {
            return;
        }
        let _self    = this;
        let _my_uuid = CONTROLLER.Character.current_uuid;
        REMOTE.Save.fetchDoc( _my_uuid ).then( function ( my_doc ) {
            let _owner          = my_doc ? my_doc.owner : null;
            let _groups_promise = ( _owner && typeof REMOTE.Save.fetchAdminGroups === "function" ) ? REMOTE.Save.fetchAdminGroups( _owner ) : Promise.resolve( [] );
            return Promise.all( [ REMOTE.Save.listCharacters(), _groups_promise ] ).then( function ( results ) {
                _self._fillRecipients( _my_uuid, _owner, results[ 0 ] || [], results[ 1 ] || [] );
            } );
        } );
    },
    _fillRecipients: function ( my_uuid, owner, chars, groups ) {
        if ( !this.recipients_select ) {
            return;
        }
        let _self_ids = ( my_uuid && REMOTE.Save._docIdVariants ) ? REMOTE.Save._docIdVariants( my_uuid ) : ( my_uuid ? [ my_uuid ] : [] );
        // Membres des groupes auxquels appartient la feuille courante (union des
        // character_ids de ces groupes, casse indifférente) — un personnage peut
        // cumuler plusieurs groupes
        let _member_ids = {};
        for ( let g = 0, _size_g = groups.length; g < _size_g; g++ ) {
            let _ids  = groups[ g ].character_ids || [];
            let _mine = false;
            for ( let i = 0, _size_i = _ids.length; i < _size_i; i++ ) {
                if ( _self_ids.indexOf( String( _ids[ i ] ) ) !== -1 ) {
                    _mine = true;
                    break;
                }
            }
            if ( !_mine ) {
                continue;
            }
            for ( let i = 0, _size_i = _ids.length; i < _size_i; i++ ) {
                _member_ids[ String( _ids[ i ] ).toLowerCase() ] = true;
            }
        }
        let _list = [];
        for ( let c = 0, _size_c = chars.length; c < _size_c; c++ ) {
            let _char = chars[ c ];
            if ( _self_ids.indexOf( _char.id ) !== -1 ) {
                continue;
            }
            if ( owner && _char.owner && _char.owner !== owner ) {
                continue;
            }
            if ( !_member_ids[ String( _char.id ).toLowerCase() ] ) {
                continue;
            }
            _list.push( _char );
        }
        _list.sort( function ( a, b ) { return String( a.name || a.id ).localeCompare( String( b.name || b.id ), "fr" ); } );
        this.recipients = _list.map( function ( c ) {
            return { "uuid": c.id, "name": c.name || c.id };
        } );
        while ( this.recipients_select.firstChild ) {
            this.recipients_select.removeChild( this.recipients_select.firstChild );
        }
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "option", { "value": "" }, "— Choisir un personnage —" ), this.recipients_select );
        for ( let i = 0, _size = this.recipients.length; i < _size; i++ ) {
            let _r = this.recipients[ i ];
            SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "option", { "value": _r.uuid }, _r.name ), this.recipients_select );
        }
        SERVICE.DOM.setDataSet( this.recipients_row, "empty", this.recipients.length ? "0" : "1" );
    },
    // Le choix dans la liste pose la résolution
    _pick: function () {
        let _uuid = this.recipients_select ? this.recipients_select.value : "";
        if ( !_uuid ) {
            this.resolved = null;
            this._feedback( "", true );
            return;
        }
        let _found = null;
        for ( let i = 0, _size = this.recipients.length; i < _size; i++ ) {
            if ( this.recipients[ i ].uuid === _uuid ) {
                _found = this.recipients[ i ];
                break;
            }
        }
        if ( !_found ) {
            this.resolved = null;
            return;
        }
        this.resolved = { "uuid": _found.uuid, "name": _found.name };
        this._feedback( "Résolu : « " + _found.name + " » — Valider transférera l'objet dans sa feuille.", true );
    },
    _feedback: function ( message, ok ) {
        if ( !this.feedback_dom_element ) {
            return;
        }
        this.feedback_dom_element.textContent = message;
        SERVICE.DOM.setDataSet( this.feedback_dom_element, "ok", ok ? "1" : "0" );
    },
    _commit: function () {
        if ( !this.resolved ) {
            this._feedback( "Choisissez d'abord un destinataire dans la liste.", false );
            return;
        }
        CONTROLLER.Character.current_character.doActionAfter( "event__stuff__transfer", {
            "param__stuff__kind"    : this.kind,
            "param__stuff__value"   : this.value,
            "param__stuff__serial"  : this.serial || "",
            "param__stuff__to_uuid" : this.resolved.uuid,
            "param__stuff__to_name" : this.resolved.name || ""
        } );
        CONTROLLER.Character.doActionAfter( "event__form__reset" );
    }
};

SERVICE.CLASS.addPrototype( CHARACTER.StuffTransferPopup, OBJECT.InterfaceHtml );
