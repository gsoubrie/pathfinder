"use strict";

CONTROLLER.Character = (function ( self ) {

    // Dernier téléchargement effectué par save() (nom/mime/blob) : lu par
    // les scénarios pour vérifier le fichier émis sans dépendre du navigateur
    self.last_download      = null;

    // Dernier JSON de backup parsé par la popup de chargement, en attente du
    // geste "Charger" (event__load__boot)
    self._pending_load_data = null;

    // Timer du toast de confirmation de sauvegarde
    self._save_toast_timer  = null;

    //********************************************  INIT  **************************************************//

    // Niveau d'accès distant du personnage chargé : "owner", "member", "readonly", "local"
    self.remote_access      = "local";

    self.init               = function ( uuid ) {

        // The asked uuid resolves case-insensitively against the loaded

        // saves (?id=Anastasia loads anastasia) : the canonical uuid is kept,

        // a later save rewrites the same file

        let asked_uuid         = uuid || new URLSearchParams( location.search ).get( "id" );

        // Canonicalisation insensible à la casse AVANT le fetch Firestore (un get
        // par id est sensible à la casse : ?id=arkus ne trouverait pas le doc "Arkus"
        // et la feuille retomberait en mode local, sans refresh des notifications) :
        // ?id=arkus -> "Arkus" dès que sheet/save/Arkus.js est chargé, comme dans _boot
        let canonical_uuid     = SERVICE.DATA.getExistingUUID( asked_uuid ) || asked_uuid;

        // Remote first : with Firebase configured, the save is fetched from

        // Firestore once the auth state is known ; on miss, error or login

        // overlay closed, the local sheet/save/*.js files take over

        // (synchronous boot, unchanged)

        if ( canonical_uuid && REMOTE.Save.isConfigured() ) {
            REMOTE.Save.whenAuth().then( function ( user ) {
                let _fetch_doc = function ( logged_user ) {
                    REMOTE.Save.fetchDoc( canonical_uuid ).then( function ( doc ) {
                        if ( doc && logged_user && !REMOTE.Save.isMember( doc, logged_user.uid ) ) {
                            self.remote_access = "readonly";
                            REMOTE.Save.askAccess( canonical_uuid, doc, function () {
                                // L'invite voit la feuille EN LECTURE SEULE depuis le doc distant :
                                // un boot local sans save local eval() un uuid inconnu et plante
                                self._boot( canonical_uuid, doc.save );
                            } );
                            return;
                        }
                        self.remote_access = !doc ? "local" : ( doc.owner === ( logged_user ? logged_user.uid : null ) ? "owner" : "member" );
                        self._boot( canonical_uuid, doc ? doc.save : null );
                        // Listener temps réel : un don/loot/note arrivé pendant la
                        // session déclenche la relecture (pas de F5) — owner/member
                        // seulement, jamais en lecture seule
                        if ( ( self.remote_access === "owner" || self.remote_access === "member" ) && typeof REMOTE.Save.listenDoc === "function" ) {
                            REMOTE.Save.listenDoc( canonical_uuid, function ( doc ) {
                                if ( self.current_character ) {
                                    self.current_character.notifyRemoteDocChanged( doc );
                                }
                            } ).then( function ( unsub ) {
                                self._doc_unsub = unsub;
                            } );
                        }
                    } );
                };
                if ( !user ) {
                    REMOTE.Save.askLogin( function ( logged_user ) {
                        if ( logged_user ) {
                            _fetch_doc( logged_user );
                        }
                        else {
                            self.remote_access = "local";
                            self._boot( canonical_uuid );
                        }
                    } );
                    return;
                }
                _fetch_doc( user );
            } );
            return;
        }
        self.remote_access = "local";
        self._boot( canonical_uuid );

    };

    self._boot              = function ( asked_uuid, remote_data ) {

        // Reboot : le listener temps réel du doc précédent est lâché
        if ( self._doc_unsub ) {
            self._doc_unsub();
            self._doc_unsub = null;
        }

        self.current_uuid      = SERVICE.DATA.getExistingUUID( asked_uuid ) || asked_uuid;

        // In-page reboot (JSON backup load) : the previous sheet DOM is
        // dropped first (at the initial boot the containers are already empty)
        let _windows_container = document.querySelector( ".character-sheet-windows" );
        if ( _windows_container ) {
            while ( _windows_container.firstChild ) {
                _windows_container.removeChild( _windows_container.firstChild );
            }
        }
        let _sheet_content     = document.querySelector( ".characters-sheet-content" );
        if ( _sheet_content ) {
            while ( _sheet_content.firstChild ) {
                _sheet_content.removeChild( _sheet_content.firstChild );
            }
        }
        if ( CONTROLLER.Main && CONTROLLER.Main.popups_object ) {
            for ( let _p = CONTROLLER.Main.popups_object.getSize() - 1; _p >= 0; _p-- ) {
                CONTROLLER.Main.doActionAfter( "event__popup__close", { "param__popup__uuid": CONTROLLER.Main.popups_object.getContent( _p ).getUUID() } );
            }
        }

        self.current_character = new CHARACTER.Current();

        if ( remote_data ) {
            self.current_character.initWithData( self.current_uuid, remote_data );
        }
        else {
            self.current_character.init( self.current_uuid );
        }

        self.current_character.computeHTML();

        // Niveau d'accès distant posé sur le body : le bouton 💾 se désactive
        // en lecture seule et un badge « Lecture seule » qualifie la feuille (pas de
        // badge « Partagé » pour un membre, décision utilisateur 2026-12-10)
        document.body.dataset.remoteAccess = self.remote_access || "local";
        let _save_button = document.querySelector( ".character-sheet-windows .save-button" );
        if ( _save_button && _save_button.parentNode ) {
            _save_button.setAttribute( "data-disabled", self.remote_access === "readonly" ? "1" : "0" );
            if ( self.remote_access === "readonly" ) {
                _save_button.setAttribute( "title", "Lecture seule — demandez l'accès au propriétaire" );
            }
            let _badge = _save_button.parentNode.querySelector( ".remote-access-badge" );
            if ( !_badge && self.remote_access === "readonly" ) {
                _badge = SERVICE.DOM.createElement( "div", { class: "remote-access-badge" } );
                _save_button.parentNode.insertBefore( _badge, _save_button.nextSibling );
            }
            if ( _badge ) {
                if ( self.remote_access === "readonly" ) {
                    _badge.textContent = "Lecture seule";
                    _badge.setAttribute( "data-mode", "readonly" );
                }
                else {
                    _badge.parentNode.removeChild( _badge );
                }
            }
        }

    };

    //********************************************  SHARE ACTIONS  **************************************************//

    // Les gestes de la section Partage de la popup 💾 passent par le bus :
    // le contrôleur fait l'appel Firestore, puis pousse les données fraîches
    // à la popup (event__share__data)
    self._doShareAction     = function ( event_name, params ) {
        let _uuid   = self.current_uuid;
        let _refresh = function () {
            self._refreshShareData();
        };
        switch ( event_name ) {
            case "event__share__add":
                REMOTE.Save.findUidByEmail( params[ "param__share__email" ] ).then( function ( uid ) {
                    if ( !uid ) {
                        self._showSaveToast( "Aucun compte avec cet e-mail" );
                        return;
                    }
                    REMOTE.Save.addMember( _uuid, uid ).then( function ( ok ) {
                        self._showSaveToast( ok ? "Membre ajouté" : "Ajout refusé" );
                        _refresh();
                    } );
                } );
                return;
            case "event__share__remove":
                REMOTE.Save.removeMember( _uuid, params[ "param__share__uid" ] ).then( _refresh );
                return;
            case "event__share__accept":
                REMOTE.Save.acceptRequest( _uuid, { "id": params[ "param__share__request_id" ], "uid": params[ "param__share__uid" ] } ).then( function ( ok ) {
                    self._showSaveToast( ok ? "Demande acceptée" : "Acceptation refusée" );
                    _refresh();
                } );
                return;
            case "event__share__copy_link": {
                let _link = location.origin + location.pathname + "?id=" + _uuid;
                if ( navigator.clipboard && navigator.clipboard.writeText ) {
                    navigator.clipboard.writeText( _link ).then( function () {
                        self._showSaveToast( "Lien copié : " + _link );
                    } ).catch( function () {
                        self._showSaveToast( _link );
                    } );
                }
                else {
                    self._showSaveToast( _link );
                }
                return;
            }
        }
    };

    self._refreshShareData  = function () {
        if ( !self.edition_popup || typeof self.edition_popup.doActionAfter !== "function" ) {
            return;
        }
        REMOTE.Save.fetchDoc( self.current_uuid ).then( function ( doc ) {
            if ( !doc ) {
                return;
            }
            Promise.all( [ REMOTE.Save.getMemberInfos( doc ), REMOTE.Save.listAccessRequests( self.current_uuid ) ] ).then( function ( results ) {
                self.edition_popup.doActionAfter( "event__share__data", {
                    "param__share__members" : results[ 0 ],
                    "param__share__requests": results[ 1 ],
                    "param__share__owner"   : doc.owner
                } );
            } );
        } );
    };
    //********************************************  EVENT LISTENER  **************************************************//

    self.doActionAfter      = function ( event_name, params ) {

        switch ( event_name ) {

            case "click_on_button_V3":

                if ( params[ "param__current_character__uuid" ] ) {

                    self.current_character.doActionAfter( params[ COMPONENT.BUTTON.PARAM.BUTTON_NAME ], params );

                    return;

                }

                break;

            case "event__property_popup__open":

            case "event__has_change__input":

            case "event__free_bonus_is_zero":

            case "event__open_modal__hp_heal":

            case "event__open_modal__hp_temp":

            case "event__open_modal__hp_damage":

            case "event__heal_modal__confirm":

            case "event__temp_hp_modal__confirm":

            case "event__damage_modal__confirm":

            case "event__adjustment__add":

            case "event__adjustment__remove":

            case "event__adjustment__edit_explanation":

            case "event__adjustment__edit_level":

            case "event__effect__add":

            case "event__effect__remove":

            case "event__effect__toggle":

            case "event__effect__edit":

            case "event__note__add":

            case "event__note__remove":

            case "event__note__edit":

            case "event__note__transfer":

            case "event__note__move":

            case "event__notification__accept":

            case "event__notes__reload_remote":

            case "event__shared_notes__reload":

            case "event__shared_note__add":

            case "event__shared_note__edit":

            case "event__shared_note__remove":

            case "event__health_history__remove_entry":

            case "event__stuff__add":

            case "event__stuff__remove":

            case "event__stuff__equip":

            case "event__stuff__identify_commit":

            case "event__stuff__transfer":


            case "event__coins__operation":

            case "event__coins_journal__remove_entry":

            case "event__stuffs_journal__remove_entry":

            case "event__spell__add":

            case "event__spell__add_many":

            case "event__spell__remove":

            case "event__cantrip__toggle":

            case "event__daily_spell__select_choice":

            case "event__daily_spell__toggle_spent":

            case "event__daily_spell__long_rest":

            case "event__rest__long":

            case "event__daily_spell__new_day":

            case "event__archetype__select":

            case "event__free_archetype__toggle_rule":

            case "event__dream_access__toggle":

            case "event__dream__toggle":

            case "event__free_archetype__select":

            case "event__historic__select":

            // The body slot and the current HP land on the character

            // FIRST (like add/remove) : the domain updates, then the

            // character broadcasts to the windows, which refresh with

            // the fresh state (the Combat schema reads it) — routing

            // straight to the windows would refresh the Combat before

            // the domain, and a re-dispatch from a window would loop

            case "event__photo__set":
            case "event__photo__remove":
            case "event__stuff__set_slot":

            case "event__stuff__edit_current_hp":

                self.current_character.doActionAfter( event_name, params );

                break;

            case "event__combat__select_mode":

            case "event__level_up__select_class":

            case "event__level_up__select_boost_rule":

            case "event__level_up__take_level":

            case "event__level_up__remove_level":

            case "event__level_up__toggle_skill":

            case "event__level_up__select_choice":

            case "event__level_up__toggle_selector":

            case "event__level_up__toggle_qualifier_selector":

            case "event__level_up__qualifier_filter_enter":

            case "event__level_up__lore_filter_enter":

            case "event__level_up__select_qualifier":

            case "event__daily_spell__toggle_selector":

            case "event__adjustment__toggle_selector":

            case "event__adjustment__pick":

            case "event__adjustment__commit":

            case "event__adjustment__remove_trait":

            case "event__adjustment__filter_enter":

            case "event__library__filter_trait":

            case "event__note__commit":

            case "event__shared_note__commit":

            case "event__effect__add_mod_row":

            case "event__effect__commit":

            case "event__effect__remove_mod_row":

            case "event__effect__mod_field_changed":

            case "event__effect__mod_mode_changed":

                self.current_character.windows.doActionAfterContentChildren( event_name, params );

                break;

            case "event__stuff__toggle_type_selector":

            case "event__stuff__pick_type":

            case "event__stuff__toggle_location_selector":

            case "event__stuff__pick_location":

            case "event__stuff__toggle_selector":

            case "event__stuff__pick":

            case "event__stuff__commit":

            case "event__stuff__filter_enter":

            case "event__stuff__toggle_edit_location_selector":

            case "event__stuff__pick_edit_location":

            case "event__stuff__toggle_edit_slot_selector":

            case "event__stuff__pick_edit_slot":

            case "event__stuff__commit_edit":

            case "event__stuff__commit_remove":

            case "event__stuff__transfer_pick":

            case "event__stuff__transfer_commit":

            case "event__note__commit_edit":

            case "event__note__commit_remove":

            case "event__shared_note__commit_edit":

            case "event__shared_note__commit_remove":

            case "event__effect__commit_edit":

            case "event__effect__commit_remove":

            case "event__effect__edit_add_mod_row":

            case "event__effect__edit_remove_mod_row":

            case "event__effect__edit_field_changed":

            case "event__effect__edit_mode_changed":


            case "event__spell__pick":

            case "event__spell__filter_enter":

            case "event__spell__commit":

            case "event__spell__commit_edit":

            case "event__spell__commit_remove":

            case "event__save__toggle_mode_selector":

            case "event__save__pick_mode":

            case "event__save__commit":

            case "event__load__file_picked":

            case "event__load__valid":

            case "event__load__invalid":

            case "event__load__commit":

            case "event__coins__commit_operation":

            case "event__stuff__identify_pick":

                this.edition_popup.doActionAfter( event_name, params );

                break;

            // The save and load popups live on the edition_popup slot like
            // the other edition popups : the 💾 button opens the save mode
            // chooser, the 📂 button opens the JSON backup loader

            case "event__save__open_popup":

                if ( self.remote_access === "readonly" ) {
                    self._showSaveToast( "Lecture seule — demandez l'accès au propriétaire" );
                    break;
                }
                this.edition_popup = new CHARACTER.SavePopup();
                self._refreshShareData();

                break;

            // Clic sur le compte à rebours de la barre : sauvegarde
            // immédiate, le timer en attente est annulé
            case "event__loot_auto_save__now":

                if ( !self._loot_auto_save_timer ) {
                    break;
                }
                clearTimeout( self._loot_auto_save_timer );
                self._loot_auto_save_timer = null;
                self._hideAutoSaveCountdown();
                self._pushLootAutoSave();

                break;

            case "event__share__add":
            case "event__share__remove":
            case "event__share__accept":
            case "event__share__copy_link":

                self._doShareAction( event_name, params );

                break;

            case "event__load__open_popup":

                this.edition_popup = new CHARACTER.LoadPopup();

                break;

            // The raw text of the picked backup file goes to the controller :
            // it parses, keeps the data for the Charger gesture and answers
            // the popup (valid preview or error)

            case "event__load__file_text": {

                let _parsed = null;
                try {
                    _parsed = JSON.parse( params[ "param__save__json_text" ] );
                } catch ( e ) {
                    if ( this.edition_popup ) {
                        this.edition_popup.doActionAfter( "event__load__invalid", {
                            "param__save__file_name": params[ "param__save__file_name" ],
                            "param__load__error"   : e.message
                        } );
                    }
                    break;
                }
                self._pending_load_data = _parsed;
                let _level              = 0;
                if ( _parsed.classes ) {
                    for ( let i = 0, _size_i = _parsed.classes.length; i < _size_i; i++ ) {
                        _level += parseInt( _parsed.classes[ i ].level ) || 0;
                    }
                }
                if ( this.edition_popup ) {
                    this.edition_popup.doActionAfter( "event__load__valid", {
                        "param__save__file_name": params[ "param__save__file_name" ],
                        "param__load__uuid"     : _parsed.uuid || "",
                        "param__load__name"     : _parsed.name || "",
                        "param__load__level"    : _level
                    } );
                }
                break;

            }

            // The Charger gesture : the popup closes, the sheet reboots on
            // the backup data (initWithData, same path as a Firestore fetch)

            case "event__load__boot": {

                let _pending            = self._pending_load_data;
                self._pending_load_data = null;
                self.doActionAfter( "event__form__reset" );
                if ( _pending ) {
                    self._boot( _pending.uuid || self.current_uuid, _pending );
                }
                break;

            }

            // The gear of an entry opens its edit popup : the entry

            // identity travels by the plat, never inline (apostrophes)

            case "event__stuff__open_edit_popup":

                this.edition_popup = new CHARACTER.StuffEditPopup( params[ "param__stuff__kind" ], params[ "param__stuff__value" ], params[ "param__stuff__serial" ] );

                break;

            // « Donner à… » de la popup d'édition : même slot
            // edition_popup, l'édition se ferme d'abord, la popup de
            // transfert s'ouvre avec l'identité passée par le plat

            case "event__stuff__open_transfer_popup":

                if ( this.edition_popup ) {
                    this.edition_popup.close();
                    this.edition_popup = null;
                }
                this.edition_popup = new CHARACTER.StuffTransferPopup( params[ "param__stuff__kind" ], params[ "param__stuff__value" ], params[ "param__stuff__serial" ] );

                break;

            // « À identifier » : avec une compétence d'identification qualifiée,
            // la popup s'ouvre (choix de la compétence selon la tradition, puis
            // total du jet saisi — PF2 « Identifier une magie ») et la demande
            // part à l'admin — MÊME en owner (la révélation passe toujours par
            // la validation admin, pas de raccourci). Owner SANS compétence
            // qualifiée : raccourci MJ, révélation directe. Sinon le clic ne
            // fait qu'afficher le feedback « qualifié » (pas de popup).
            case "event__stuff__identify":

                if ( this.current_character.canIdentifyAny() ) {

                    this.edition_popup = new CHARACTER.StuffIdentifyPopup( params[ "param__stuff__kind" ], params[ "param__stuff__value" ], params[ "param__stuff__serial" ] );

                }
                else if ( this.remote_access === "owner" ) {

                    this.current_character.doActionAfter( event_name, params );

                }
                else {

                    this.current_character.windows.doActionAfterContentChildren( "event__stuff__identified", {
                        "param__stuff__kind"  : params[ "param__stuff__kind" ],
                        "param__stuff__value" : params[ "param__stuff__value" ],
                        "param__stuff__status": "untrained",
                        "param__stuff__skill" : "Arcanes, Religion, Occultisme ou Nature"
                    } );

                }

                break;

            // Le 🔄 de la puce « Identification » (demande en attente de
            // réponse MJ) : relit le doc distant via le personnage
            case "event__stuff__identify_refresh":

                this.current_character.doActionAfter( event_name, params );

                break;

            // The gear of a note opens its edit popup : the entry identity
            // travels by the plate, never inline (apostrophes)

            case "event__note__open_edit_popup":

                this.edition_popup = new CHARACTER.NoteEditPopup( params[ "param__note__uuid" ] );

                break;

            // La roue crantée d'une note COMMUNE ouvre sa popup d'édition :
            // l'id du document Firestore voyage par le plat, jamais inline

            case "event__shared_note__open_edit_popup":

                this.edition_popup = new CHARACTER.NoteSharedEditPopup( params[ "param__shared_note__id" ] );

                break;

            // La roue crantée d'un effet ouvre sa popup d'édition :
            // l'identité de l'entrée voyage par le plat, jamais inline

            case "event__effect__open_edit_popup":

                this.edition_popup = new CHARACTER.EffectEditPopup( params[ "param__effect__uuid" ] );

                break;

            // The three operation buttons of the Argent zone open the
            // coin operation popup with their preset route

            case "event__coins__open_operation":

                this.edition_popup = new CHARACTER.CoinsOperationPopup( params[ "param__coins__op" ] );

                break;

            case "event__spell__open_add_popup":

                this.edition_popup = new CHARACTER.SpellAddPopup();

                break;

            case "event__spell__open_edit_popup":

                this.edition_popup = new CHARACTER.SpellEditPopup( params[ "param__spell__value" ] );

                break;

            case "event__stuff__set_location":

            case "event__stuff__edit_place":

            case "event__stuff__edit_comment":

            case "event__stuff__edit_characteristics":

            case "event__stuff__filter_location":

            case "event__stuff__edit_quantity":

            case "event__spell__edit_comment":

                self.current_character.windows.doActionAfterContentChildren( event_name, params );

                break;

            case "event__heroism__more":

            case "event__heroism__less":

            case "event__level__toggle":

            case "event__more_button":

            case "event__less_button":

            case "click_on__window_navigation__done":

                self.current_character.doActionAfter( event_name, params );

                break;

            case "event__form__element_changed":

                self.current_character.doActionAfter( event_name, { "param__property": this.edition_popup.current_property.key_element, "param__edition_value": this.edition_popup.windows.getActiveWindow().getName() } );

                this.doActionAfter( "event__form__reset" );

                break;

            case "event__form__reset":

                this.edition_popup.close();

                this.edition_popup = null;

                break;

            case "event__current_character__save":

                this.save( params ? params[ "param__save__mode" ] : null, params ? params[ "param__save__file_name" ] : null );

                break;

            // The Général Archétype field lands the sheet on the

            // Bibliothèque, subject Archétypes : the domain reads the value

            // itself, nothing rides inline (the names carry apostrophes)

            case "event__archetype__goto_library":

                CHARACTER.LibraryWindow.goToArchetypesSubject( self.current_character );

                break;

            case "event__free_archetype__goto_library":

                CHARACTER.LibraryWindow.goToArchetypesSubject( self.current_character, true );

                break;

            // Same contract for the Historique field of the Général

            case "event__historic__goto_library":

                CHARACTER.LibraryWindow.goToHistoricsSubject( self.current_character );

                break;

            // Same contract for the Divinité field of the Général

            case "event__deity__goto_library":

                CHARACTER.LibraryWindow.goToDeitiesSubject( self.current_character );

                break;

        }

    };

    //********************************************  SAVE  **************************************************//

    self.getSaveFileContent = function () {

        return "let " + self.current_character.getUUID() + " = " + JSON.stringify( self.current_character.getDataToSave() ) + ";";

    };

    // The JSON backup is the same save, indented so two backups diff cleanly
    self.getJsonFileContent = function () {

        return JSON.stringify( self.current_character.getDataToSave(), null, 2 );

    };

    // save_mode "json" downloads the indented .json backup (named with the
    // current level by default) ON TOP of the remote push ; the base mode
    // keeps the historical behaviour (Firestore, else the .js file)
    self.save               = function ( save_mode, file_name ) {

        let to_return = self.current_character.getDataToSave();

        console.log("GSOU", "[Character - save]", to_return);

        let uuid     = self.current_character.getUUID();

        // Remote first : the save lands on Firestore (one document per

        // character) ; if Firebase is not configured or unreachable, the

        // Blob download below stays as the local export

        REMOTE.Save.push( uuid, to_return, to_return.name || uuid ).then( function ( pushed ) {

            let _button = document.querySelector( ".character-sheet-windows .save-button" );

            if ( _button ) {
                _button.setAttribute( "title", pushed ? "Sauvegardé sur Firestore" : "Firestore injoignable — export fichier local" );
            }
            // Création Firestore (feuille ouverte sans ?id=, uuid généré au
            // boot) : l'URL gagne ?id=<uuid> (factorisé, réutilisé par l'auto-save)
            let _created = self._poseUrlIdIfCreated( pushed, uuid );
            if ( save_mode === "json" ) {
                let _json_name = file_name || CHARACTER.SavePopup.getDefaultJsonFileName( self.current_character );
                if ( _json_name.slice( -5 ).toLowerCase() !== ".json" ) {
                    _json_name += ".json";
                }
                self._downloadFile( self.getJsonFileContent(), _json_name, "application/json" );
                self._showSaveToast( "Backup téléchargé : " + _json_name + ( _created ? " — aussi créé sur Firestore (?id= posé dans l'URL)" : "" ) );
                return;
            }
            if ( pushed ) {
                self._showSaveToast( _created ? "Créé sur Firestore — ?id=" + uuid + " posé dans l'URL" : "Sauvegardé sur Firestore" );
                return;
            }
            self._downloadFile( self.getSaveFileContent(), uuid + ".js", "application/javascript" );
            self._showSaveToast( "Export local : " + uuid + ".js" );
        } );

        return to_return;

    };

    // Création Firestore (feuille ouverte sans ?id=, uuid généré au boot) :
    // l'URL gagne ?id=<uuid> pour qu'un rechargement retombe sur ce
    // personnage au lieu d'une feuille vide neuve. Retourne created.
    self._poseUrlIdIfCreated = function ( pushed, uuid ) {
        let _created = !!( pushed && pushed.created );
        if ( _created && !new URLSearchParams( location.search ).get( "id" ) ) {
            history.replaceState( null, "", location.pathname + "?id=" + uuid );
        }
        return _created;
    };

    // Auto-save après une récupération de loot (décision utilisateur
    // 2026-12-25) : push Firestore SEUL, 1 minute après la DERNIÈRE prise
    // (chaque prise repousse le compte à rebours — debounce). Jamais de
    // popup de login (pushSilent), jamais d'export fichier, rien si
    // Firestore non configuré ou en lecture seule. Le personnage appelle
    // scheduleLootAutoSave() sur une prise réussie ; le délai est une
    // constante que les tests peuvent raccourcir. Le compte à rebours
    // visible dans la barre décompte jusqu'au push, un clic dessus
    // sauvegarde immédiatement (décision utilisateur 2026-12-25).
    self.LOOT_AUTO_SAVE_DELAY_MS         = 60000;
    self._loot_auto_save_timer           = null;
    self._loot_auto_save_countdown_timer = null;
    self._loot_auto_save_deadline        = 0;
    self.scheduleLootAutoSave            = function () {
        if ( self.remote_access === "readonly" || !REMOTE.Save.isConfigured() ) {
            return;
        }
        if ( self._loot_auto_save_timer ) {
            clearTimeout( self._loot_auto_save_timer );
        }
        self._loot_auto_save_timer = setTimeout( function () {
            self._loot_auto_save_timer = null;
            self._hideAutoSaveCountdown();
            self._pushLootAutoSave();
        }, self.LOOT_AUTO_SAVE_DELAY_MS );
        self._showAutoSaveCountdown();
    };

    // Le push lui-même, partagé par le timer et le clic sur le compte à
    // rebours
    self._pushLootAutoSave = function () {
        let _character = self.current_character;
        if ( !_character ) {
            return;
        }
        let _uuid = _character.getUUID();
        REMOTE.Save.pushSilent( _uuid, _character.getDataToSave(), _character.getNameObject().getValue() || _uuid ).then( function ( pushed ) {
            if ( !pushed || !pushed.ok ) {
                return;
            }
            self._poseUrlIdIfCreated( pushed, _uuid );
            self._showSaveToast( "Sauvegardé (auto)" );
        } );
    };

    self._autoSaveCountdownDom = function () {
        let _container = document.querySelector( ".character-sheet-windows" );
        return _container ? _container.querySelector( ".autosave-countdown" ) : null;
    };

    self._showAutoSaveCountdown = function () {
        let _dom = self._autoSaveCountdownDom();
        if ( !_dom ) {
            return;
        }
        self._loot_auto_save_deadline = Date.now() + self.LOOT_AUTO_SAVE_DELAY_MS;
        SERVICE.DOM.setDataSet( _dom, "visible", 1 );
        self._updateAutoSaveCountdown();
        if ( self._loot_auto_save_countdown_timer ) {
            clearInterval( self._loot_auto_save_countdown_timer );
        }
        self._loot_auto_save_countdown_timer = setInterval( self._updateAutoSaveCountdown, 1000 );
    };

    self._updateAutoSaveCountdown = function () {
        let _dom = self._autoSaveCountdownDom();
        if ( !_dom ) {
            return;
        }
        let _remaining = Math.max( 0, Math.ceil( ( self._loot_auto_save_deadline - Date.now() ) / 1000 ) );
        _dom.textContent = "⏳ " + _remaining + " s";
    };

    self._hideAutoSaveCountdown = function () {
        if ( self._loot_auto_save_countdown_timer ) {
            clearInterval( self._loot_auto_save_countdown_timer );
            self._loot_auto_save_countdown_timer = null;
        }
        let _dom = self._autoSaveCountdownDom();
        if ( _dom ) {
            SERVICE.DOM.setDataSet( _dom, "visible", 0 );
        }
    };

    // Petit toast ancré sous la barre d'onglets (sous le 💾) : un seul élément
    // réutilisé, un second message remet le compteur, 2,5 s puis fondu
    self._showSaveToast     = function ( message ) {

        let _container = document.querySelector( ".character-sheet-windows" );
        if ( !_container ) {
            return;
        }
        let _toast     = _container.querySelector( ".save-toast" );
        if ( !_toast ) {
            _toast = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "save-toast", "data-visible": "0" } ), _container );
        }
        _toast.textContent = message;
        SERVICE.DOM.setDataSet( _toast, "visible", 1 );
        if ( self._save_toast_timer ) {
            clearTimeout( self._save_toast_timer );
        }
        self._save_toast_timer = setTimeout( function () {
            SERVICE.DOM.setDataSet( _toast, "visible", 0 );
        }, 2500 );

    };

    self._downloadFile      = function ( content, file_name, mime_type ) {

        let file          = new Blob( [ content ], { "type": mime_type } );

        let link          = SERVICE.DOM.createElement( "a", {

            "href"    : URL.createObjectURL( file ),

            "download": file_name

        } );

        self.last_download = { "name": file_name, "mime": mime_type, "blob": file };

        link.click();

        URL.revokeObjectURL( link.href );

    };

    //********************************************  HTML  **************************************************//

    self.computeHtml__title = function () {

        self.computeHtml__title();

    };

    return self;

})

( CONTROLLER.Character || {} );

