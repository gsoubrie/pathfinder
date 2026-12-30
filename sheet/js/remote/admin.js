"use strict";
/**
 * @namespace ADMIN
 */
var ADMIN = ADMIN || {};

/**
 * Page d'administration (admin.html) : un onglet Administration (liste des
 * personnages Firestore + event commun posé en note) et un onglet par
 * personnage (iframe lazy vers index.html?id=<uuid>, chargée seulement à
 * l'ouverture de l'onglet). La fermeture d'un onglet personnage est
 * UNIQUEMENT locale (sessionStorage) : rien n'est supprimé en base.
 */
ADMIN.Main = (function () {
    let characters    = [];
    let selected      = {};
    let closed_tabs   = {};
    let search_text   = "";
    let preparations  = [];
    let checked_preps = {};
    // cases à cocher des templates de loot (déplacement groupé) — même
    // pattern index-based que checked_preps : décalage au retrait, échange
    // au réordonnancement
    let checked_loot  = {};
    // filtre de la liste des notes (vue seule, même pattern que le filtre
    // des templates de loot)
    let prep_filter_text = "";
    // Répertoires (classement façon explorateur) : arbre DÉDUIT des chemins
    // portés par les items (champ optionnel folder, « A/B »), système
    // INDÉPENDANT par onglet — "" = racine « Toutes ». Le clic sur un
    // répertoire filtre la liste sur lui + ses descendants ; collapsed porte
    // les nœuds repliés (tout est déplié par défaut)
    let prep_current_folder = "";
    let prep_collapsed      = {};
    // le champ « Répertoire » du formulaire de note suit le dossier affiché
    // tant que l'utilisateur n'y a pas tapé lui-même (flag posé à la frappe)
    let prep_folder_touched = false;
    let loot_current_folder = "";
    let loot_collapsed      = {};
    // vue « sans répertoire » : sentinelle de sélection qui ne peut JAMAIS
    // être un vrai chemin (la normalisation ramène « / » à « » = racine) —
    // sert de data-folder-path à la ligne 📄 de l'arbre
    const UNFILED_FOLDER_KEY = "/";
    // popup « Déplacer vers… » : { system: "preps"|"loot", index } de l'item visé
    let folder_picker       = null;
    let groups        = [];
    let editing_group = null;
    let sel_group     = null;
    const SEL_ALL     = -1; // chip « Tous » : toute la base est affichée
    let drafts        = [];
    let editing_index = null;
    let loot_templates   = [];
    let editing_loot     = null;
    // état de la liste des templates (filtre texte + tri), sur la vue seule
    let loot_tpl_filter  = "";
    let loot_tpl_sort    = "manual";
    // traits cochés pour le prochain lot (« Générer un lot »), ex. ["onirique"]
    let draft_traits     = [];
    let last_loot_rolls  = [];
    // Groupes de personnages posés automatiquement au premier chargement du
    // compte (doc admin_groups/{uid} inexistant) — les character_ids sont les
    // uuid Firestore des documents characters/{uuid}
    let default_groups = [
        { "name"     : "Vendredi", "character_ids": [ "Soleane_U96d97e9044c5e75d60e7a02e00543f7d", "splinter_U99f0513b7c35225bc9d25c8bcb0242b4", "Thorgrim_Ub3a2e95ab4f646b41968182c6b7f5f79", "torquemada_U1650d0db070a7e7a944611111", "Tyrane_U5b14a3ec560a8d4d7807dabf8754da53" ] },
        { "name"     : "Enfants",  "character_ids": [ "anastasia", "cobalt", "Arkus", "Alienor" ] },
        { "name"     : "Test",     "character_ids": [ "test2" ] }
    ];
    let dom           = {};
    // Equipment name lists for the form datalists, derived from the COMMON
    // base (STUFFS — the same dataset index.html loads) : every suggested name
    // is recognized on the player side. The treasure names (gem/art-object
    // scrape, constant-admin-items.js) are intersected with the dataset.
    let item_lists    = ( typeof STUFFS !== "undefined" )
        ? LOOT.adminItemLists( STUFFS, ( typeof ADMIN_ITEMS !== "undefined" ) ? ADMIN_ITEMS.treasure : null )
        : ( ( typeof ADMIN_ITEMS !== "undefined" ) ? ADMIN_ITEMS : { "all": [], "treasure": [], "runes": [] } );
    // état du formulaire guidé (la syntaxe n'est jamais tapée, elle est générée)
    let loot_form     = { "lines": [], "values": [], "coins": [], "inherits": [], "traits": [] };

    //********************************************  INIT  **************************************************//
    function init() {
        dom.tabs_bar            = document.getElementById( "tabs-bar" );
        dom.tab_panes           = document.getElementById( "tab-panes" );
        dom.reopen_all          = document.getElementById( "reopen-all" );
        dom.body                = document.getElementById( "characters-body" );
        dom.check_all           = document.getElementById( "check-all" );
        dom.send_btn            = document.getElementById( "send-btn" );
        dom.count               = document.getElementById( "selection-count" );
        dom.feedback            = document.getElementById( "feedback" );
        dom.journal             = document.getElementById( "journal-body" );
        dom.status              = document.getElementById( "login-status" );
        dom.login_panel         = document.getElementById( "login-panel" );
        dom.login_email         = document.getElementById( "login-email" );
        dom.login_pass          = document.getElementById( "login-pass" );
        dom.rule_hint           = document.getElementById( "rule-hint" );
        dom.preps_rule_hint     = document.getElementById( "preps-rule-hint" );
        dom.loot_rule_hint      = document.getElementById( "loot-rule-hint" );
        dom.event_category      = document.getElementById( "event-category" );
        dom.event_title         = document.getElementById( "event-title" );
        dom.event_text          = document.getElementById( "event-text" );
        dom.search              = document.getElementById( "search-input" );
        dom.sel_list            = document.getElementById( "sel-list" );
        dom.prep_name           = document.getElementById( "prep-name" );
        dom.prep_folder         = document.getElementById( "prep-folder" );
        dom.prep_folder_datalist = document.getElementById( "prep-folder-datalist" );
        dom.prep_common         = document.getElementById( "prep-common" );
        dom.prep_name_datalist  = document.getElementById( "prep-name-datalist" );
        dom.prep_category       = document.getElementById( "prep-category" );
        dom.prep_category_datalist = document.getElementById( "prep-category-datalist" );
        dom.prep_title          = document.getElementById( "prep-title" );
        dom.prep_text           = document.getElementById( "prep-text" );
        dom.prep_save_btn       = document.getElementById( "prep-save-btn" );
        dom.prep_cancel_btn     = document.getElementById( "prep-cancel-btn" );
        dom.preps_feedback      = document.getElementById( "preps-feedback" );
        dom.preps_send_btn      = document.getElementById( "preps-send-btn" );
        dom.preps_move_btn      = document.getElementById( "preps-move-btn" );
        dom.preps_uncheck_btn   = document.getElementById( "preps-uncheck-btn" );
        dom.preps_send_feedback = document.getElementById( "preps-send-feedback" );
        dom.preps_count         = document.getElementById( "preps-count" );
        dom.preps_title         = document.getElementById( "preps-title" );
        dom.prep_folders        = document.getElementById( "prep-folders" );
        dom.preps_list          = document.getElementById( "preps-list" );
        dom.preps_empty         = document.getElementById( "preps-empty" );
        dom.prep_filter         = document.getElementById( "prep-filter" );
        dom.checked_preps_row   = document.getElementById( "checked-preps-row" );
        dom.checked_preps_count = document.getElementById( "checked-preps-count" );
        dom.checked_preps_list  = document.getElementById( "checked-preps-list" );
        dom.groups_chips      = document.getElementById( "groups-chips" );
        dom.groups_toggle     = document.getElementById( "groups-toggle" );
        dom.groups_panel      = document.getElementById( "groups-panel" );
        dom.groups_list       = document.getElementById( "groups-list" );
        dom.groups_empty      = document.getElementById( "groups-empty" );
        dom.group_name        = document.getElementById( "group-name" );
        dom.group_save_btn    = document.getElementById( "group-save-btn" );
        dom.group_cancel_btn  = document.getElementById( "group-cancel-btn" );
        dom.groups_feedback   = document.getElementById( "groups-feedback" );
        dom.groups_rule_hint  = document.getElementById( "groups-rule-hint" );
        dom.draft_tpl         = document.getElementById( "draft-tpl" );
        dom.draft_count       = document.getElementById( "draft-count" );
        dom.draft_name        = document.getElementById( "draft-name" );
        dom.draft_feedback    = document.getElementById( "draft-feedback" );
        dom.drafts_rule_hint = document.getElementById( "drafts-rule-hint" );
        dom.drafts_count      = document.getElementById( "drafts-count" );
        dom.drafts_list       = document.getElementById( "drafts-list" );
        dom.drafts_empty      = document.getElementById( "drafts-empty" );
        dom.loot_name           = document.getElementById( "loot-tpl-name" );
        dom.loot_folder         = document.getElementById( "loot-tpl-folder" );
        dom.loot_folder_datalist = document.getElementById( "loot-tpl-folder-datalist" );
        dom.loot_inherit_select = document.getElementById( "loot-tpl-inherit" );
        dom.loot_inherits       = document.getElementById( "loot-tpl-inherits" );
        dom.loot_lines          = document.getElementById( "loot-tpl-lines" );
        dom.loot_coins          = document.getElementById( "loot-tpl-coins" );
        dom.loot_note           = document.getElementById( "loot-tpl-note" );
        dom.loot_import_text    = document.getElementById( "loot-import-text" );
        dom.draft_traits        = document.getElementById( "draft-traits" );
        dom.draft_trait_popup   = document.getElementById( "draft-trait-popup" );
        dom.draft_trait_input   = document.getElementById( "draft-trait-input" );
        dom.loot_tpl_traits     = document.getElementById( "loot-tpl-traits" );
        dom.loot_tpl_trait_popup = document.getElementById( "loot-tpl-trait-popup" );
        dom.loot_tpl_trait_input = document.getElementById( "loot-tpl-trait-input" );
        dom.folder_picker_popup   = document.getElementById( "folder-picker-popup" );
        dom.folder_picker_title   = document.getElementById( "folder-picker-title" );
        dom.folder_picker_tree    = document.getElementById( "folder-picker-tree" );
        dom.folder_picker_input   = document.getElementById( "folder-picker-input" );
        dom.folder_picker_feedback = document.getElementById( "folder-picker-feedback" );
        // suggestions de traits connus dans les popups d'ajout (saisie libre)
        let _dl = document.getElementById( "draft-traits-datalist" );
        if ( _dl ) {
            _dl.innerHTML = LOOT.TRAITS.map( function ( t ) { return "<option value=\"" + _esc( t.key ) + "\">"; } ).join( "" );
        }
        let _dl_tpl = document.getElementById( "loot-tpl-traits-datalist" );
        if ( _dl_tpl ) {
            _dl_tpl.innerHTML = LOOT.TRAITS.map( function ( t ) { return "<option value=\"" + _esc( t.key ) + "\">"; } ).join( "" );
        }
        if ( dom.draft_trait_popup ) {
            dom.draft_trait_popup.addEventListener( "click", function ( ev ) {
                if ( ev.target === dom.draft_trait_popup ) {
                    closeDraftTraitPopup();
                }
            } );
            document.addEventListener( "keydown", function ( ev ) {
                if ( ev.key === "Escape" && dom.draft_trait_popup.style.display !== "none" ) {
                    closeDraftTraitPopup();
                }
            } );
        }
        if ( dom.loot_tpl_trait_popup ) {
            dom.loot_tpl_trait_popup.addEventListener( "click", function ( ev ) {
                if ( ev.target === dom.loot_tpl_trait_popup ) {
                    closeTplTraitPopup();
                }
            } );
            document.addEventListener( "keydown", function ( ev ) {
                if ( ev.key === "Escape" && dom.loot_tpl_trait_popup.style.display !== "none" ) {
                    closeTplTraitPopup();
                }
            } );
        }
        if ( dom.folder_picker_popup ) {
            dom.folder_picker_popup.addEventListener( "click", function ( ev ) {
                if ( ev.target === dom.folder_picker_popup ) {
                    closeFolderPicker();
                }
            } );
            document.addEventListener( "keydown", function ( ev ) {
                if ( ev.key === "Escape" && dom.folder_picker_popup.style.display !== "none" ) {
                    closeFolderPicker();
                }
            } );
        }
        dom.loot_save_btn       = document.getElementById( "loot-tpl-save-btn" );
        dom.loot_feedback       = document.getElementById( "loot-tpl-feedback" );
        dom.loot_count          = document.getElementById( "loot-tpl-count" );
        dom.loot_tpl_title      = document.getElementById( "loot-tpl-title" );
        dom.loot_list_feedback  = document.getElementById( "loot-list-feedback" );
        dom.loot_move_btn       = document.getElementById( "loot-move-btn" );
        dom.loot_uncheck_btn    = document.getElementById( "loot-uncheck-btn" );
        dom.loot_folders        = document.getElementById( "loot-folders" );
        dom.loot_list           = document.getElementById( "loot-tpl-list" );
        dom.loot_tpl_popup      = document.getElementById( "loot-tpl-popup" );
        dom.loot_tpl_filter     = document.getElementById( "loot-tpl-filter" );
        dom.loot_tpl_sort       = document.getElementById( "loot-tpl-sort" );
        // tri de la liste des templates : ordre manuel (défaut, réordonnable
        // par les flèches) ou par nom croissant / décroissant
        if ( dom.loot_tpl_sort ) {
            dom.loot_tpl_sort.innerHTML = [
                "<option value=\"manual\">Ordre manuel</option>",
                "<option value=\"name-asc\">Nom A → Z</option>",
                "<option value=\"name-desc\">Nom Z → A</option>"
            ].join( "" );
            dom.loot_tpl_sort.value = loot_tpl_sort;
        }
        // la liste de traits du lot (« Générer un lot » — jamais sur le
        // template ni sur l'envoi direct) est rendue depuis draft_traits
        _renderDraftTraits();
        // bloc « Aide IA » : règles de syntaxe + cases de catégories (comptes
        // calculés depuis STUFFS, chargé avant admin.js)
        let ai_rules = document.getElementById( "ai-prompt-rules" );
        if ( ai_rules ) {
            ai_rules.textContent = AI_PROMPT_RULES;
        }
        _renderAiPromptKinds();
        // la popup du formulaire de template ne se ferme QUE par « Enregistrer »
        // (après save réussie) ou « Annuler » — pas de clic sur le fond ni Échap
        dom.loot_empty          = document.getElementById( "loot-tpl-empty" );
        dom.draft_comment       = document.getElementById( "draft-comment" );
        dom.loot_journal        = document.getElementById( "loot-journal-body" );
        dom.identify_list       = document.getElementById( "identify-list" );
        dom.identify_feedback   = document.getElementById( "identify-feedback" );
        try {
            closed_tabs = JSON.parse( sessionStorage.getItem( "pathfinder_admin_closed_tabs" ) || "{}" ) || {};
        } catch ( e ) {
            closed_tabs = {};
        }
        _renderTable();
        _renderCount();
        _refreshReopen();
        // datalists du formulaire guidé remplies depuis la liste de noms (léger)
        _fillDatalist( "loot-datalist-all", item_lists.all.concat( item_lists.treasure || [] ) );
        _fillDatalist( "loot-datalist-treasure", item_lists.treasure );
        _fillDatalist( "loot-datalist-runes", item_lists.runes );
        // datalist des sorts (éditeur « parchemin-aleatoire ») : dataset chargé
        // par admin.html, garde si absent (page de tests sans sorts)
        if ( typeof SPELLS !== "undefined" && SPELLS.getAllSpellNames ) {
            _fillDatalist( "loot-datalist-spells", SPELLS.getAllSpellNames() );
        }
        _resetLootForm();
        _renderLootTemplates();
        _renderLootInherits();
        // Initialise l'app Firebase dès le chargement (les CDN compat sont
        // chargés avant ce script) : sinon le premier firebase.auth() de
        // login() plante en « No Firebase App '[DEFAULT]' » (no-app), car
        // REMOTE.Save._ensure() est sinon déclenché trop tard. Restaure
        // aussi la session si elle existe déjà (localStorage Firebase).
        if ( REMOTE.Save.isConfigured() ) {
            REMOTE.Save.whenAuth().then( function ( user ) {
                if ( user ) {
                    _setStatus( "Connecté : " + user.email + " (" + user.uid + ")", "ok" );
                    loadBase();
                    loadPreparations();
                    loadLootTemplates();
                    loadGroups();
                    loadDrafts();
                }
            } );
        } else {
            _setStatus( "SDK Firebase non chargé (CDN injoignable ?) — rechargez la page.", "error" );
        }
    }

    //********************************************  HELPERS  **************************************************//
    function _esc( to_escape ) {
        return String( to_escape ).replace( /&/g, "&amp;" ).replace( /</g, "&lt;" ).replace( />/g, "&gt;" );
    }

    // échappement pour une valeur posée dans un attribut HTML délimité par
    // des guillemets (chemins de répertoires saisis librement)
    function _escAttr( to_escape ) {
        return _esc( to_escape ).replace( /"/g, "&quot;" ).replace( /'/g, "&#39;" );
    }

    function _pad( nb ) {
        return ( nb < 10 ? "0" : "" ) + nb;
    }

    function _fmtDate( date ) {
        return _pad( date.getDate() ) + "/" + _pad( date.getMonth() + 1 ) + " " + _pad( date.getHours() ) + ":" + _pad( date.getMinutes() );
    }

    function _setStatus( text, cls ) {
        dom.status.textContent = text;
        dom.status.className   = cls || "";
    }

    // Document Firestore characters/{uuid} -> ligne du tableau
    function _fromDoc( doc, emails_by_uid ) {
        let data    = doc.data();
        let save    = data.save || {};
        let levels  = ( save.levels_history || [] ).filter( function ( e ) { return e.enabled; } );
        let classes = save.classes || [];
        let updated = data.updatedAt && data.updatedAt.toDate ? _fmtDate( data.updatedAt.toDate() ) : "—";
        return {
            "id"         : doc.id,
            "name"       : data.name || doc.id,
            "level"      : levels.length,
            "classe"     : classes.length && classes[ 0 ].name ? classes[ 0 ].name : "—",
            "ascendance" : save.race && save.race.value ? save.race.value : "—",
            "owner"      : emails_by_uid[ data.owner ] || data.owner || "—",
            "owner_uid"  : data.owner || "",
            "updated"    : updated,
            "note"       : false
        };
    }

    //********************************************  ONGLETS  **************************************************//
    function _activateTab( tab_id ) {
        if ( tab_id === "identify" ) {
            renderIdentifyRequests();
        }
        dom.tabs_bar.querySelectorAll( ".tab" ).forEach( function ( t ) {
            t.classList.toggle( "active", t.getAttribute( "data-tab" ) === tab_id );
        } );
        dom.tab_panes.querySelectorAll( ".tab-pane" ).forEach( function ( p ) {
            p.classList.toggle( "active", p.id === "pane-" + tab_id );
        } );
        // L'iframe d'un onglet personnage ne recoit son src qu'a l'ouverture
        let pane = document.getElementById( "pane-" + tab_id );
        if ( pane ) {
            let frame = pane.querySelector( "iframe[data-src]" );
            if ( frame ) {
                frame.src = frame.getAttribute( "data-src" );
                frame.removeAttribute( "data-src" );
            }
        }
    }

    function _openCharacterTab( char, activate ) {
        if ( document.getElementById( "tab-" + char.id ) ) {
            if ( activate !== false ) {
                _activateTab( char.id );
            }
            return;
        }
        delete closed_tabs[ char.id ];
        _saveClosedTabs();
        let btn = document.createElement( "button" );
        btn.className = "tab";
        btn.id        = "tab-" + char.id;
        btn.setAttribute( "data-tab", char.id );
        btn.setAttribute( "onclick", "ADMIN.Main.activateTabByEl(this)" );
        // stopPropagation : sinon le clic remonte au bouton onglet et
        // réactiverait un onglet déjà fermé (plus aucun onglet actif)
        btn.innerHTML = "<span>" + _esc( char.name ) + '</span><span class="tab-close" title="Fermer cet onglet (uniquement sur l’interface)" onclick="event.stopPropagation();ADMIN.Main.closeTabByEl(this)">×</span>';
        dom.tabs_bar.insertBefore( btn, dom.reopen_all );
        let pane = document.createElement( "section" );
        pane.className = "tab-pane";
        pane.id        = "pane-" + char.id;
        let frame      = document.createElement( "iframe" );
        frame.className = "char-frame";
        frame.setAttribute( "data-src", "index.html?id=" + encodeURIComponent( char.id ) );
        frame.title     = "Feuille de " + char.name;
        pane.appendChild( frame );
        dom.tab_panes.appendChild( pane );
        _refreshReopen();
        if ( activate !== false ) {
            _activateTab( char.id );
        }
    }

    function _closeCharacterTab( char_id, mark_closed ) {
        let btn  = document.getElementById( "tab-" + char_id );
        let pane = document.getElementById( "pane-" + char_id );
        if ( btn ) {
            btn.remove();
        }
        if ( pane ) {
            pane.remove();
        }
        // Uniquement l'interface : le personnage reste en base. mark_closed
        // = false (personnage décoché) : pas de closed_tabs, re-cocher rouvre
        if ( mark_closed !== false ) {
            closed_tabs[ char_id ] = true;
            _saveClosedTabs();
        }
        let active_btn = dom.tabs_bar.querySelector( ".tab.active" );
        _activateTab( active_btn ? active_btn.getAttribute( "data-tab" ) : "admin" );
        _refreshReopen();
    }

    function _saveClosedTabs() {
        try {
            sessionStorage.setItem( "pathfinder_admin_closed_tabs", JSON.stringify( closed_tabs ) );
        } catch ( e ) {
            // sessionStorage indisponible : l'état reste en mémoire
        }
    }

    // Cocher ouvre l'onglet du personnage — mais DÉCOCHER ne le ferme PAS :
    // sélection et onglets ouverts ne sont pas liés (fermeture = × sur l'onglet)
    function _syncTabWithSelection( char_id, checked ) {
        if ( !checked ) {
            return;
        }
        let c = characters.filter( function ( x ) { return x.id === char_id; } )[ 0 ];
        if ( c ) {
            _openCharacterTab( c, false );
        }
    }

    function _refreshReopen() {
        let any_closed = characters.some( function ( c ) { return closed_tabs[ c.id ]; } );
        dom.reopen_all.hidden = !any_closed;
    }

    //********************************************  TABLEAU  **************************************************//
    // Le tableau Administration n'affiche QUE le groupe choisi (comme le
    // panneau latéral) : sans groupe, une ligne placeholder et aucune case
    function _renderTable() {
        let shown = _selListCharacters();
        let rows  = "";
        if ( !shown.length ) {
            rows = "<tr class=\"table-empty\"><td colspan=\"8\">"
                + ( sel_group === null ? "Choisissez un groupe (ou « Tous ») à gauche pour afficher les personnages."
                                      : "Aucun personnage ne correspond." )
                + "</td></tr>";
        }
        shown.forEach( function ( c ) {
            rows += "<tr class=\"" + ( selected[ c.id ] ? "selected" : "" ) + "\">"
                + "<td><input type=\"checkbox\" class=\"row-check\" data-char-id=\"" + _esc( c.id ) + "\"" + ( selected[ c.id ] ? " checked" : "" ) + " onchange=\"ADMIN.Main.onRowCheck(this)\"></td>"
                + "<td class=\"name\">" + _esc( c.name ) + ( c.note ? "<span class=\"tag-received\">note reçue</span>" : "" ) + "</td>"
                + "<td class=\"num\">" + c.level + "</td>"
                + "<td>" + _esc( c.classe ) + "</td>"
                + "<td>" + _esc( c.ascendance ) + "</td>"
                + "<td>" + _esc( c.owner ) + "</td>"
                + "<td>" + _esc( c.updated ) + "</td>"
                + ( REMOTE.Save.user && c.owner_uid === REMOTE.Save.user.uid
                    ? "<td class=\"char-del\"><button class=\"btn btn-ghost char-delete\" data-char-id=\"" + _esc( c.id ) + "\" title=\"Supprimer définitivement ce personnage de Firestore (irréversible)\" onclick=\"ADMIN.Main.removeCharacterByEl(this)\">×</button></td>"
                    : "<td class=\"char-del\"></td>" )
                + "</tr>";
        } );
        dom.body.innerHTML = rows;
        let all_checked = shown.length > 0 && shown.every( function ( c ) { return selected[ c.id ]; } );
        dom.check_all.checked  = all_checked;
        dom.check_all.disabled = shown.length === 0;
    }

    // Panneau latéral commun à tous les onglets : liste cochable des
    // personnages (même sélection que le tableau de l'onglet Administration)
    // Les personnages affichés dans le panneau latéral : les membres du
    // groupe choisi (présents dans la base, filtrés par la recherche) —
    // sans groupe choisi, le panneau affiche un placeholder et reste vide
    function _selListCharacters() {
        let query = search_text.toLowerCase();
        let list  = characters;
        if ( sel_group !== null && sel_group !== SEL_ALL && groups[ sel_group ] ) {
            list = _groupMembersPresent( groups[ sel_group ] ).map( function ( id ) {
                return characters.filter( function ( x ) { return x.id === id; } )[ 0 ];
            } ).filter( function ( c ) { return !!c; } );
        }
        if ( sel_group === null ) {
            return [];
        }
        return list.filter( function ( c ) {
            return !query || c.name.toLowerCase().indexOf( query ) !== -1;
        } );
    }

    function _renderSelList() {
        let shown = _selListCharacters();
        if ( !shown.length ) {
            dom.sel_list.innerHTML = "<div class=\"sel-empty\">"
                + ( sel_group === null ? "Choisissez un groupe (ou « Tous ») ci-dessus pour afficher les personnages."
                                      : "Aucun personnage ne correspond." )
                + "</div>";
            return;
        }
        let rows = "";
        shown.forEach( function ( c ) {
            rows += "<label class=\"sel-item" + ( selected[ c.id ] ? " checked" : "" ) + "\">"
                + "<input type=\"checkbox\" class=\"sel-check\" data-char-id=\"" + _esc( c.id ) + "\"" + ( selected[ c.id ] ? " checked" : "" ) + " onchange=\"ADMIN.Main.onRowCheck(this)\">"
                + "<span class=\"sel-name\">" + _esc( c.name ) + "</span>"
                + "<span class=\"sel-meta\">niv " + c.level + " · " + _esc( c.classe ) + "</span>"
                + "</label>";
        } );
        dom.sel_list.innerHTML = rows;
    }

    function _renderCount() {
        let nb    = Object.keys( selected ).length;
        let total = characters.length;
        dom.count.textContent = nb + " / " + total + " cochés";
        _renderSelList();
        // les libellés « drop N » des tirages suivent la sélection
        _renderDrafts();
        _renderPrepsSendBtn();
        _renderGroupChips();
    }

    // une note cochée COMMUNE avec une chip de groupe active = des
    // destinataires même sans personnage coché
    function _hasSendableCommonNote() {
        if ( sel_group === null ) {
            return false;
        }
        for ( let k in checked_preps ) {
            let i = parseInt( k, 10 );
            if ( checked_preps[ k ] && preparations[ i ] && preparations[ i ].common !== false ) {
                return true;
            }
        }
        return false;
    }

    // bouton d'envoi de l'onglet Administration : actif dès qu'il y a des
    // cochés (personnages OU notes) — les erreurs (aucun destinataire,
    // note commune sans chip active) s'affichent au clic, pas par un
    // bouton grisé muet
    function _renderSendBtn() {
        if ( !dom.send_btn ) {
            return;
        }
        let nb         = Object.keys( selected ).length;
        let common_ok  = _hasSendableCommonNote();
        let nb_notes   = 0;
        for ( let k in checked_preps ) {
            if ( checked_preps[ k ] && preparations[ parseInt( k, 10 ) ] ) {
                nb_notes++;
            }
        }
        dom.send_btn.disabled    = nb === 0 && nb_notes === 0;
        dom.send_btn.textContent = "Envoyer la note à " + nb + " personnage" + ( nb > 1 ? "s" : "" ) + " sélectionné" + ( nb > 1 ? "s" : "" ) + ( common_ok ? " + commune(s)" : "" );
    }

    //********************************************  RÉPERTOIRES (arbre déduit)  **************************************************//
    // Classement façon explorateur : chaque item porte un champ optionnel
    // folder (« PNJ/Alliés »), l'arbre est reconstruit depuis ces chemins —
    // pas de dossier vide ni de renommage, la création se fait par le
    // sélecteur « Déplacer vers… » (décisions utilisateur). Système
    // INDÉPENDANT par onglet (notes / templates de loot).
    function _normFolderPath( path ) {
        let parts = String( path || "" ).split( "/" ).map( function ( p ) { return p.trim(); } ).filter( function ( p ) { return p.length > 0; } );
        return parts.join( "/" );
    }

    // lit et valide un chemin de répertoire saisi dans un formulaire ou le
    // picker : { path, error } — path "" = sans répertoire, path null + error
    // = saisie invalide (segments vides)
    function _parseFolderInput( raw ) {
        let text = String( raw || "" ).trim();
        if ( !text ) {
            return { "path": "", "error": null };
        }
        let invalid = text.split( "/" ).some( function ( s ) { return s.trim() === ""; } );
        let path    = _normFolderPath( text );
        if ( invalid || !path ) {
            return { "path": null, "error": "Chemin invalide — segments séparés par « / », sans segment vide (ex. « PNJ/Alliés »)." };
        }
        return { "path": path, "error": null };
    }

    // tous les chemins de dossiers existants (préfixes intermédiaires compris),
    // triés fr — alimente les datalists des formulaires
    function _collectFolderPaths( node, out ) {
        Object.keys( node.children ).forEach( function ( name ) {
            let child = node.children[ name ];
            out.push( child.path );
            _collectFolderPaths( child, out );
        } );
    }

    function _folderPathsOf( items ) {
        let out = [];
        _collectFolderPaths( _buildFolderTree( items ), out );
        out.sort( function ( a, b ) { return a.localeCompare( b, "fr" ); } );
        return out;
    }

    // un item est dans le répertoire courant s'il y est posé directement ou
    // dans un descendant (clic = dossier + sous-dossiers, décision utilisateur) ;
    // la sentinelle UNFILED_FOLDER_KEY = vue « sans répertoire » (items sans
    // dossier uniquement)
    function _folderMatches( item_folder, current ) {
        let path = _normFolderPath( item_folder );
        if ( current === UNFILED_FOLDER_KEY ) {
            return path === "";
        }
        if ( !current ) {
            return true;
        }
        return path === current || path.indexOf( current + "/" ) === 0;
    }

    function _buildFolderTree( items ) {
        let root = { "name": "", "path": "", "children": {}, "direct": 0, "total": 0 };
        items.forEach( function ( item ) {
            let parts = _normFolderPath( item.folder ).split( "/" ).filter( function ( p ) { return p.length > 0; } );
            root.total++;
            if ( !parts.length ) {
                root.direct++;
            }
            let node = root;
            parts.forEach( function ( part, depth ) {
                if ( !node.children[ part ] ) {
                    node.children[ part ] = { "name": part, "path": parts.slice( 0, depth + 1 ).join( "/" ), "children": {}, "direct": 0, "total": 0 };
                }
                node = node.children[ part ];
                node.total++;
                if ( depth === parts.length - 1 ) {
                    node.direct++;
                }
            } );
        } );
        return root;
    }

    function _folderPathExists( root, path ) {
        let node  = root;
        let parts = path.split( "/" );
        for ( let i = 0; i < parts.length; i++ ) {
            if ( !node.children[ parts[ i ] ] ) {
                return false;
            }
            node = node.children[ parts[ i ] ];
        }
        return true;
    }

    function _folderRowHtml( system, node, depth, current, collapsed ) {
        let is_root      = node.path === "";
        let has_children = Object.keys( node.children ).length > 0;
        let toggle       = "<span class=\"folder-toggle folder-toggle--leaf\"></span>";
        if ( !is_root && has_children ) {
            toggle = "<span class=\"folder-toggle\" onclick=\"ADMIN.Main.toggleFolderByEl(this)\">" + ( collapsed[ node.path ] ? "▸" : "▾" ) + "</span>";
        }
        let label = is_root ? "🏠 Toutes" : "📁 " + node.name;
        return "<div class=\"folder-row" + ( node.path === current ? " folder-row--current" : "" ) + "\" data-system=\"" + system + "\" data-folder-path=\"" + _escAttr( node.path ) + "\" style=\"padding-left:" + ( 8 + depth * 14 ) + "px\">"
            + toggle
            + "<span class=\"folder-name\" onclick=\"ADMIN.Main.selectFolderByEl(this)\">" + _esc( label ) + "</span>"
            + "<span class=\"folder-count\">" + node.total + "</span>"
            + "</div>";
    }

    function _folderTreeHtml( system, node, depth, current, collapsed ) {
        let html  = "";
        let names = Object.keys( node.children ).sort( function ( a, b ) { return a.localeCompare( b, "fr" ); } );
        names.forEach( function ( name ) {
            let child = node.children[ name ];
            html += _folderRowHtml( system, child, depth, current, collapsed );
            if ( !collapsed[ child.path ] ) {
                html += _folderTreeHtml( system, child, depth + 1, current, collapsed );
            }
        } );
        return html;
    }

    // ligne « 📄 Sans répertoire » : items sans dossier uniquement, posée
    // entre « 🏠 Toutes » et les dossiers de l'arbre
    function _unfiledRowHtml( system, count, current ) {
        return "<div class=\"folder-row" + ( current === UNFILED_FOLDER_KEY ? " folder-row--current" : "" ) + "\" data-system=\"" + system + "\" data-folder-path=\"" + UNFILED_FOLDER_KEY + "\">"
            + "<span class=\"folder-toggle folder-toggle--leaf\"></span>"
            + "<span class=\"folder-name\" onclick=\"ADMIN.Main.selectFolderByEl(this)\">📄 Sans répertoire</span>"
            + "<span class=\"folder-count\">" + count + "</span>"
            + "</div>";
    }

    function _renderFolderTree( system ) {
        let is_preps  = system === "preps";
        let container = is_preps ? dom.prep_folders : dom.loot_folders;
        if ( !container ) {
            return;
        }
        let items     = is_preps ? preparations : loot_templates;
        let collapsed = is_preps ? prep_collapsed : loot_collapsed;
        let current   = is_preps ? prep_current_folder : loot_current_folder;
        let root      = _buildFolderTree( items );
        // le répertoire courant a pu disparaître (dernier item déplacé ou
        // supprimé) : retour à la racine — la vue « sans répertoire » est
        // toujours valide
        if ( current && current !== UNFILED_FOLDER_KEY && !_folderPathExists( root, current ) ) {
            current = "";
            if ( is_preps ) {
                prep_current_folder = "";
            } else {
                loot_current_folder = "";
            }
        }
        container.innerHTML = _folderRowHtml( system, root, 0, current, collapsed )
            + _unfiledRowHtml( system, root.direct, current )
            + _folderTreeHtml( system, root, 1, current, collapsed );
    }

    function _folderRowInfoFromEl( el ) {
        let row = el.closest ? el.closest( ".folder-row" ) : null;
        if ( !row ) {
            return null;
        }
        return { "system": row.getAttribute( "data-system" ), "path": row.getAttribute( "data-folder-path" ) || "" };
    }

    // déplie les ancêtres d'un chemin (et le nœud lui-même) pour que le
    // répertoire sélectionné reste visible dans l'arbre
    function _expandAncestors( system, path ) {
        if ( path === UNFILED_FOLDER_KEY ) {
            return;
        }
        let collapsed = system === "preps" ? prep_collapsed : loot_collapsed;
        let parts     = path ? path.split( "/" ) : [];
        for ( let i = 1; i <= parts.length; i++ ) {
            delete collapsed[ parts.slice( 0, i ).join( "/" ) ];
        }
    }

    function selectFolderByEl( el ) {
        let info = _folderRowInfoFromEl( el );
        if ( !info ) {
            return;
        }
        if ( info.system === "preps" ) {
            prep_current_folder = info.path;
            _expandAncestors( "preps", info.path );
            // le champ Répertoire du formulaire SUIT le dossier affiché tant
            // que l'utilisateur ne l'a pas modifié lui-même (et hors édition)
            if ( editing_index === null && !prep_folder_touched && dom.prep_folder ) {
                dom.prep_folder.value = info.path === UNFILED_FOLDER_KEY ? "" : info.path;
            }
            _renderPreps();
        } else {
            loot_current_folder = info.path;
            _expandAncestors( "loot", info.path );
            _renderLootTemplates();
        }
    }

    function toggleFolderByEl( el ) {
        let info = _folderRowInfoFromEl( el );
        if ( !info || !info.path ) {
            return;
        }
        let collapsed = info.system === "preps" ? prep_collapsed : loot_collapsed;
        if ( collapsed[ info.path ] ) {
            delete collapsed[ info.path ];
        } else {
            collapsed[ info.path ] = true;
        }
        _renderFolderTree( info.system );
    }

    //********************************************  POPUP « DÉPLACER VERS… »  **************************************************//
    function openFolderPicker( system, index ) {
        let items = system === "preps" ? preparations : loot_templates;
        let item  = items[ index ];
        if ( !item || !dom.folder_picker_popup ) {
            return;
        }
        folder_picker = { "system": system, "index": index };
        let label = system === "preps" ? ( item.title || item.name || "note" ) : ( item.name || "template" );
        dom.folder_picker_title.textContent    = "Déplacer « " + label + " » vers…";
        dom.folder_picker_input.value          = "";
        dom.folder_picker_feedback.textContent = "";
        _renderFolderPickerTree();
        dom.folder_picker_popup.style.display = "flex";
    }

    function closeFolderPicker() {
        folder_picker = null;
        if ( dom.folder_picker_popup ) {
            dom.folder_picker_popup.style.display = "none";
        }
    }

    function _selectionCount( system ) {
        let is_preps = system === "preps";
        let items    = is_preps ? preparations : loot_templates;
        let checked  = is_preps ? checked_preps : checked_loot;
        let nb = 0;
        for ( let k in checked ) {
            if ( checked[ k ] && items[ parseInt( k, 10 ) ] ) {
                nb++;
            }
        }
        return nb;
    }

    // dossier commun de la sélection (surligné dans le picker groupé) ;
    // null = dossiers mixtes ou sélection vide = aucun surlignage
    function _selectionCommonFolder( system ) {
        let is_preps = system === "preps";
        let items    = is_preps ? preparations : loot_templates;
        let checked  = is_preps ? checked_preps : checked_loot;
        let common   = null;
        for ( let k in checked ) {
            let i = parseInt( k, 10 );
            if ( !checked[ k ] || !items[ i ] ) {
                continue;
            }
            let folder = _normFolderPath( items[ i ].folder );
            if ( common === null ) {
                common = folder;
            } else if ( common !== folder ) {
                return null;
            }
        }
        return common;
    }

    // déplacement GROUPÉ : le picker vise toute la sélection cochée du
    // système (cases des notes / des templates) au lieu d'une seule ligne
    function openFolderPickerBulk( system ) {
        let count = _selectionCount( system );
        if ( !count || !dom.folder_picker_popup ) {
            return;
        }
        folder_picker = { "system": system, "index": null, "bulk": true };
        let noun = system === "preps" ? "note" : "template";
        let adj  = system === "preps" ? "cochée" : "coché";
        dom.folder_picker_title.textContent = "Déplacer " + count + " " + noun + ( count > 1 ? "s" : "" ) + " " + adj + ( count > 1 ? "s" : "" ) + " vers…";
        dom.folder_picker_input.value          = "";
        dom.folder_picker_feedback.textContent = "";
        _renderFolderPickerTree();
        dom.folder_picker_popup.style.display = "flex";
    }

    function _pickerRowHtml( node, depth, current ) {
        let is_root = node.path === "";
        let label   = is_root ? "🏠 Racine (hors répertoire)" : "📁 " + node.name;
        return "<div class=\"folder-row folder-picker-row" + ( current !== null && node.path === current ? " folder-row--current" : "" ) + "\" data-folder-path=\"" + _escAttr( node.path ) + "\" style=\"padding-left:" + ( 8 + depth * 14 ) + "px\" onclick=\"ADMIN.Main.commitFolderPickerByEl(this)\">"
            + "<span class=\"folder-name\">" + _esc( label ) + "</span>"
            + "<span class=\"folder-count\">" + node.total + "</span>"
            + "</div>";
    }

    function _pickerTreeHtml( node, depth, current ) {
        let html  = "";
        let names = Object.keys( node.children ).sort( function ( a, b ) { return a.localeCompare( b, "fr" ); } );
        names.forEach( function ( name ) {
            let child = node.children[ name ];
            html += _pickerRowHtml( child, depth, current );
            html += _pickerTreeHtml( child, depth + 1, current );
        } );
        return html;
    }

    function _renderFolderPickerTree() {
        if ( !folder_picker || !dom.folder_picker_tree ) {
            return;
        }
        let is_preps = folder_picker.system === "preps";
        let items    = is_preps ? preparations : loot_templates;
        let current  = null;
        if ( folder_picker.bulk ) {
            current = _selectionCommonFolder( folder_picker.system );
        } else {
            let item = items[ folder_picker.index ];
            current = item ? _normFolderPath( item.folder ) : "";
        }
        let root = _buildFolderTree( items );
        dom.folder_picker_tree.innerHTML = _pickerRowHtml( root, 0, current ) + _pickerTreeHtml( root, 1, current );
    }

    function commitFolderPickerByEl( el ) {
        if ( !folder_picker ) {
            return;
        }
        let path = el.getAttribute( "data-folder-path" ) || "";
        if ( folder_picker.bulk ) {
            _moveSelectionToFolder( folder_picker.system, path );
        } else {
            _moveItemToFolder( folder_picker.system, folder_picker.index, path );
        }
    }

    function commitFolderPickerNew() {
        if ( !folder_picker ) {
            return;
        }
        let read = _parseFolderInput( dom.folder_picker_input.value );
        if ( read.error ) {
            dom.folder_picker_feedback.textContent = read.error;
            return;
        }
        if ( folder_picker.bulk ) {
            _moveSelectionToFolder( folder_picker.system, read.path );
        } else {
            _moveItemToFolder( folder_picker.system, folder_picker.index, read.path );
        }
    }

    // déplace TOUTE la sélection cochée vers un répertoire, en UN push ;
    // les cases restent cochées (les index ne bougent pas)
    function _moveSelectionToFolder( system, path ) {
        let is_preps = system === "preps";
        let items    = is_preps ? preparations : loot_templates;
        let checked  = is_preps ? checked_preps : checked_loot;
        let norm     = _normFolderPath( path );
        let indexes  = [];
        for ( let k in checked ) {
            let i = parseInt( k, 10 );
            if ( checked[ k ] && items[ i ] ) {
                indexes.push( i );
            }
        }
        if ( !indexes.length ) {
            return;
        }
        indexes.forEach( function ( i ) {
            if ( norm ) {
                items[ i ].folder = norm;
            } else {
                delete items[ i ].folder;
            }
        } );
        let push = is_preps ? _pushPreparations() : _pushLootTemplates();
        push.then( function () {
            _expandAncestors( system, norm );
            let dest  = norm ? "« " + norm + " »" : "la racine";
            let noun  = is_preps ? "note" : "template";
            let verb  = is_preps ? "déplacée" : "déplacé";
            let label = indexes.length + " " + noun + ( indexes.length > 1 ? "s" : "" ) + " " + verb + ( indexes.length > 1 ? "s" : "" ) + " vers " + dest + ".";
            if ( is_preps ) {
                _renderPreps();
                _prepsFeedback( label, "ok" );
            } else {
                _renderLootTemplates();
                _renderLootInherits();
                if ( dom.loot_list_feedback ) {
                    dom.loot_list_feedback.textContent = label;
                }
            }
            closeFolderPicker();
        } ).catch( function ( err ) {
            if ( is_preps ) {
                _prepsError( err, "Écriture refusée" );
            } else {
                _lootError( err, "Écriture refusée" );
            }
        } );
    }

    function _moveItemToFolder( system, index, path ) {
        let is_preps = system === "preps";
        let items    = is_preps ? preparations : loot_templates;
        let item     = items[ index ];
        if ( !item ) {
            return;
        }
        let norm = _normFolderPath( path );
        if ( norm ) {
            item.folder = norm;
        } else {
            delete item.folder;
        }
        let push = is_preps ? _pushPreparations() : _pushLootTemplates();
        push.then( function () {
            _expandAncestors( system, norm );
            let label = is_preps ? ( item.title || item.name || "" ) : ( item.name || "" );
            let dest  = norm ? "« " + norm + " »" : "la racine";
            let verb  = is_preps ? "déplacée" : "déplacé";
            if ( is_preps ) {
                _renderPreps();
                _prepsFeedback( "« " + label + " » " + verb + " vers " + dest + ".", "ok" );
            } else {
                _renderLootTemplates();
                _renderLootInherits();
                if ( dom.loot_list_feedback ) {
                    dom.loot_list_feedback.textContent = "« " + label + " » " + verb + " vers " + dest + ".";
                }
            }
            closeFolderPicker();
        } ).catch( function ( err ) {
            if ( is_preps ) {
                _prepsError( err, "Écriture refusée" );
            } else {
                _lootError( err, "Écriture refusée" );
            }
        } );
    }

    //********************************************  PREPARATIONS  **************************************************//
    // Notes prêtes à l'emploi, stockées dans admin_preparations/{uid} (un
    // document par compte admin, champ items) : préparées hors partie,
    // cochées puis envoyées avec le prochain event commun
    function _prepsRef() {
        return REMOTE.Save.db.collection( "admin_preparations" ).doc( REMOTE.Save.user.uid );
    }

    function _prepsFeedback( text, cls ) {
        dom.preps_feedback.className   = "feedback " + ( cls || "" );
        dom.preps_feedback.textContent = text;
    }

    // En cas de permission-denied sur admin_preparations / admin_loot_templates :
    // la règle porte sur l'uid DU CHEMIN (jamais resource.data.owner, null sur
    // un document inexistant → get refusé). L'extrait à coller est affiché
    // sous le formulaire de l'onglet, avec l'uid connecté pré-rempli.
    function _adminCollectionRuleHint( collection_name ) {
        let uid = REMOTE.Save.user ? REMOTE.Save.user.uid : "__TON_UID__";
        return "match /" + collection_name + "/{uid} {\n"
            + "  allow get, create, update, delete: if request.auth != null && request.auth.uid == uid;\n"
            + "  allow list: if false;\n"
            + "}\n"
            + "// Console Firebase → Firestore → Règles (ou déployer firestore.rules) — uid = " + uid;
    }

    function _showCollectionRuleHint( pre_el, collection_name ) {
        if ( !pre_el ) {
            return;
        }
        pre_el.hidden      = false;
        pre_el.textContent = _adminCollectionRuleHint( collection_name );
    }

    function _prepsError( err, action ) {
        let code = err && err.code ? err.code : String( err );
        _prepsFeedback( action + " : " + code + ( code === "permission-denied" ? " — extrait de règle à coller ci-dessous" : "" ), "error" );
        if ( code === "permission-denied" ) {
            _showCollectionRuleHint( dom.preps_rule_hint, "admin_preparations" );
        }
    }

    function _lootError( err, action ) {
        let code = err && err.code ? err.code : String( err );
        _lootFeedback( action + " : " + code + ( code === "permission-denied" ? " — extrait de règle à coller ci-dessous" : "" ), "error" );
        if ( code === "permission-denied" ) {
            _showCollectionRuleHint( dom.loot_rule_hint, "admin_loot_templates" );
        }
    }

    function loadPreparations() {
        if ( !REMOTE.Save.ready || !REMOTE.Save.user ) {
            preparations  = [];
            checked_preps = {};
            _renderPreps();
            return;
        }
        _prepsRef().get().then( function ( snap ) {
            let data = snap.exists ? snap.data() : null;
            preparations  = data && data.items ? data.items : [];
            checked_preps = {};
            if ( dom.preps_rule_hint ) {
                dom.preps_rule_hint.hidden = true;
            }
            _renderPreps();
        } ).catch( function ( err ) {
            _prepsError( err, "Lecture des notes refusée" );
        } );
    }

    function _pushPreparations() {
        return _prepsRef().set( {
            "owner"    : REMOTE.Save.user.uid,
            "items"    : preparations,
            "updatedAt": firebase.firestore.FieldValue.serverTimestamp()
        } );
    }

    function _resetPrepForm() {
        editing_index                 = null;
        prep_folder_touched           = false;
        dom.prep_name.value           = "";
        dom.prep_category.value       = "";
        // le champ Répertoire est pré-rempli avec le dossier AFFICHÉ
        dom.prep_folder.value         = prep_current_folder === UNFILED_FOLDER_KEY ? "" : prep_current_folder;
        // case « Note commune » cochée par défaut (comportement historique :
        // les notes admin arrivent dans les Notifications des joueurs)
        dom.prep_common.checked       = true;
        dom.prep_title.value          = "";
        dom.prep_text.value           = "";
        dom.prep_save_btn.textContent = "Enregistrer la note";
        dom.prep_cancel_btn.hidden    = true;
    }

    // frappe dans le champ Répertoire = choix explicite de l'utilisateur :
    // le champ ne suit PLUS le dossier affiché dans l'arbre
    function onPrepFolderInput( el ) {
        prep_folder_touched = true;
    }

    function savePreparation() {
        if ( !REMOTE.Save.ready || !REMOTE.Save.user ) {
            _prepsFeedback( "Non connecté — connectez-vous d'abord (panneau 🔑).", "error" );
            return;
        }
        // Le nom interne (name) sert à ranger côté admin : il est stocké dans
        // admin_preparations mais JAMAIS transmis (sendEvent ne pousse que
        // category/title/text dans save.notes)
        let name     = dom.prep_name.value.trim();
        let category = dom.prep_category.value.trim();
        let title    = dom.prep_title.value.trim();
        let text     = dom.prep_text.value.trim();
        if ( !category || !title || !text ) {
            _prepsFeedback( "Catégorie, titre et texte sont requis.", "error" );
            return;
        }
        // le répertoire se CHOISIT dans le formulaire (champ pré-rempli avec
        // le dossier affiché, modifiable) — un chemin invalide bloque le save
        let folder_read = _parseFolderInput( dom.prep_folder ? dom.prep_folder.value : "" );
        if ( folder_read.error ) {
            _prepsFeedback( folder_read.error, "error" );
            return;
        }
        // case « Note commune » : commune = tout le groupe de la chip active +
        // Notifications des joueurs ; personnelle = joueurs cochés + onglet
        // Notes perso. Booléen explicite au save (absent = commune, compat
        // avec les notes existantes)
        let is_common = dom.prep_common ? dom.prep_common.checked : true;
        if ( editing_index !== null && preparations[ editing_index ] ) {
            let updated = { "name": name, "category": category, "title": title, "text": text, "common": is_common };
            if ( folder_read.path ) {
                updated.folder = folder_read.path;
            }
            preparations[ editing_index ] = updated;
        } else {
            let created = { "name": name, "category": category, "title": title, "text": text, "common": is_common };
            if ( folder_read.path ) {
                created.folder = folder_read.path;
            }
            preparations.push( created );
        }
        let saved_folder = folder_read.path;
        _pushPreparations().then( function () {
            _prepsFeedback( ( editing_index !== null ? "Note modifiée" : "Note enregistrée" ) + ( saved_folder ? " dans « " + saved_folder + " »" : "" ) + ( is_common ? " — note commune" : " — note personnelle" ) + ".", "ok" );
            _resetPrepForm();
            _renderPreps();
        } ).catch( function ( err ) {
            _prepsError( err, "Écriture refusée" );
        } );
    }

    function editPreparation( index ) {
        let prep = preparations[ index ];
        if ( !prep ) {
            return;
        }
        editing_index                 = index;
        dom.prep_name.value           = prep.name || "";
        dom.prep_category.value       = prep.category;
        dom.prep_folder.value         = prep.folder || "";
        dom.prep_common.checked       = prep.common !== false;
        dom.prep_title.value          = prep.title;
        dom.prep_text.value           = prep.text;
        dom.prep_save_btn.textContent = "Enregistrer les modifications";
        dom.prep_cancel_btn.hidden    = false;
        dom.prep_category.focus();
    }

    function cancelEditPreparation() {
        _resetPrepForm();
        _prepsFeedback( "", "" );
    }

    // Duplique une note : le formulaire est pré-rempli en mode CRÉATION
    // avec les valeurs de la source — RIEN n'est écrit tant que
    // « Enregistrer la note » n'est pas cliqué (décision utilisateur,
    // le titre se modifie avant la sauvegarde)
    function duplicatePreparation( index ) {
        let prep = preparations[ index ];
        if ( !prep ) {
            return;
        }
        editing_index                 = null;
        dom.prep_name.value           = prep.name || "";
        dom.prep_category.value       = prep.category;
        dom.prep_folder.value         = prep.folder || "";
        dom.prep_common.checked       = prep.common !== false;
        dom.prep_title.value          = prep.title;
        dom.prep_text.value           = prep.text;
        dom.prep_save_btn.textContent = "Enregistrer la note";
        dom.prep_cancel_btn.hidden    = false;
        _prepsFeedback( "Copie de « " + prep.title + " » prête — modifiez puis Enregistrer la note.", "" );
        dom.prep_category.focus();
    }

    function removePreparation( index ) {
        if ( !preparations[ index ] ) {
            return;
        }
        preparations.splice( index, 1 );
        // Les cases cochées suivent le décalage des index après le retrait
        let shifted = {};
        for ( let k in checked_preps ) {
            let i = parseInt( k, 10 );
            shifted[ i > index ? i - 1 : i ] = checked_preps[ k ];
        }
        checked_preps = shifted;
        if ( editing_index === index ) {
            _resetPrepForm();
        } else if ( editing_index !== null && editing_index > index ) {
            editing_index--;
        }
        _pushPreparations().then( function () {
            _renderPreps();
        } ).catch( function ( err ) {
            _prepsError( err, "Écriture refusée" );
        } );
    }

    // Réordonne deux notes : échange de positions dans le tableau sauvegardé,
    // écrit immédiatement comme la suppression. Appelé par les flèches de la
    // liste — from/to sont les index ORIGINAUX dans preparations (voisins
    // dans la liste AFFICHÉE, filtre compris) ; les cases cochées et l'édition
    // en cours suivent le déplacement (flèches validées par l'utilisateur)
    function movePreparation( from_index, to_index ) {
        if ( from_index === to_index || !preparations[ from_index ] || !preparations[ to_index ] ) {
            return;
        }
        let swapped = preparations[ from_index ];
        preparations[ from_index ] = preparations[ to_index ];
        preparations[ to_index ]   = swapped;
        let checked_from = !!checked_preps[ from_index ];
        let checked_to   = !!checked_preps[ to_index ];
        if ( checked_to ) {
            checked_preps[ from_index ] = true;
        } else {
            delete checked_preps[ from_index ];
        }
        if ( checked_from ) {
            checked_preps[ to_index ] = true;
        } else {
            delete checked_preps[ to_index ];
        }
        if ( editing_index === from_index ) {
            editing_index = to_index;
        } else if ( editing_index === to_index ) {
            editing_index = from_index;
        }
        _pushPreparations().then( function () {
            _renderPreps();
        } ).catch( function ( err ) {
            _prepsError( err, "Écriture refusée" );
        } );
    }

    function onPrepCheck( el ) {
        let index = parseInt( el.getAttribute( "data-prep-index" ), 10 );
        if ( el.checked ) {
            checked_preps[ index ] = true;
        } else {
            delete checked_preps[ index ];
        }
        _renderCheckedPreps();
    }

    function _renderPrepDatalists() {

        if ( dom.prep_name_datalist ) {
            let names = [];
            preparations.forEach( function ( prep ) {
                if ( prep.name && names.indexOf( prep.name ) === -1 ) {
                    names.push( prep.name );
                }
            } );
            names.sort( function ( a, b ) { return a.localeCompare( b, "fr" ); } );
            dom.prep_name_datalist.innerHTML = names.map( function ( n ) {
                return "<option value=\"" + _esc( n ) + "\"></option>";
            } ).join( "" );
        }
        if ( dom.prep_category_datalist ) {
            let cats = [ "PNJ", "Lieux", "Info" ];
            preparations.forEach( function ( prep ) {
                if ( prep.category && cats.indexOf( prep.category ) === -1 ) {
                    cats.push( prep.category );
                }
            } );
            dom.prep_category_datalist.innerHTML = cats.map( function ( c ) {
                return "<option value=\"" + _esc( c ) + "\"></option>";
            } ).join( "" );
        }
        if ( dom.prep_folder_datalist ) {
            dom.prep_folder_datalist.innerHTML = _folderPathsOf( preparations ).map( function ( p ) {
                return "<option value=\"" + _escAttr( p ) + "\"></option>";
            } ).join( "" );
        }
    }

    // La liste affichée = notes du répertoire courant (lui + descendants)
    // filtrées (nom / catégorie / titre / texte, insensible à la casse) dans
    // l'ordre du tableau. Les actions gardent l'index ORIGINAL dans
    // preparations (case, édition, duplication, flèches)
    function _visiblePrepIndexes() {
        let q = prep_filter_text.trim().toLowerCase();
        let idxs = [];
        preparations.forEach( function ( prep, i ) {
            if ( !_folderMatches( prep.folder, prep_current_folder ) ) {
                return;
            }
            if ( q ) {
                let hay = ( ( prep.name || "" ) + " " + prep.category + " " + prep.title + " " + prep.text ).toLowerCase();
                if ( hay.indexOf( q ) === -1 ) {
                    return;
                }
            }
            idxs.push( i );
        } );
        return idxs;
    }

    function onPrepFilter( input ) {
        prep_filter_text = input.value || "";
        _renderPreps();
    }

    function _renderPreps() {
        _renderPrepDatalists();
        _renderFolderTree( "preps" );
        dom.preps_count.textContent = preparations.length;
        if ( dom.preps_title ) {
            dom.preps_title.textContent = prep_current_folder === UNFILED_FOLDER_KEY ? "Notes sans répertoire" : ( prep_current_folder ? "Notes dans « " + prep_current_folder + " »" : "Notes enregistrées" );
        }
        let idxs = _visiblePrepIndexes();
        dom.preps_empty.hidden      = idxs.length > 0;
        let rows = "";
        idxs.forEach( function ( i, p ) {
            let prep = preparations[ i ];
            // flèches : bornes de la liste AFFICHÉE (filtre compris), la cible
            // est l'index original du voisin affiché (échange de positions)
            let up_target     = p > 0 ? idxs[ p - 1 ] : i;
            let down_target   = p < idxs.length - 1 ? idxs[ p + 1 ] : i;
            let up_disabled   = p === 0;
            let down_disabled = p === idxs.length - 1;
            rows += "<div class=\"prep-row\">"
                + "<div class=\"prep-head\">"
                + "<input type=\"checkbox\" class=\"prep-check\" data-prep-index=\"" + i + "\" title=\"Envoyer avec le prochain event commun\"" + ( checked_preps[ i ] ? " checked" : "" ) + " onchange=\"ADMIN.Main.onPrepCheck(this)\">"
                + "<span class=\"prep-name\" title=\"" + _escAttr( prep.name || "" ) + "\">" + _esc( prep.name || "" ) + ( prep.name ? " · " : "" ) + "</span>"
                + "<span class=\"prep-category\">" + _esc( prep.category ) + "</span>"
                + "<span class=\"prep-title\">" + _esc( prep.title ) + "</span>"
                + ( prep.folder ? "<span class=\"prep-folder-chip\" title=\"Répertoire : " + _escAttr( prep.folder ) + "\">📁 " + _esc( prep.folder ) + "</span>" : "" )
                + ( prep.common !== false
                    ? "<span class=\"prep-common-chip\" title=\"Note commune : envoyée à tout le groupe de la chip active, arrive dans les Notifications\">👥 commune</span>"
                    : "<span class=\"prep-personal-chip\" title=\"Note personnelle : envoyée aux joueurs cochés uniquement, arrive dans leur onglet Notes perso\">👤 perso</span>" )
                + "<button class=\"btn btn-ghost prep-move\" title=\"Monter la note\" onclick=\"ADMIN.Main.movePreparation(" + i + ", " + up_target + ")\"" + ( up_disabled ? " disabled" : "" ) + ">↑</button>"
                + "<button class=\"btn btn-ghost prep-move\" title=\"Descendre la note\" onclick=\"ADMIN.Main.movePreparation(" + i + ", " + down_target + ")\"" + ( down_disabled ? " disabled" : "" ) + ">↓</button>"
                + "<button class=\"btn btn-ghost prep-edit\" onclick=\"ADMIN.Main.editPreparation(" + i + ")\">Éditer</button>"
                + "<button class=\"btn btn-ghost prep-duplicate\" title=\"Dupliquer la note (pré-remplit le formulaire, rien n'est écrit avant Enregistrer)\" onclick=\"ADMIN.Main.duplicatePreparation(" + i + ")\">⧉</button>"
                + "<button class=\"btn btn-ghost prep-folder\" title=\"Déplacer vers un répertoire\" onclick=\"ADMIN.Main.openFolderPicker('preps', " + i + ")\">📂</button>"
                + "<button class=\"btn btn-ghost prep-remove\" title=\"Supprimer la note\" onclick=\"ADMIN.Main.removePreparation(" + i + ")\">×</button>"
                + "</div>"
                + "<div class=\"prep-preview\" title=\"" + _escAttr( prep.text ) + "\">" + _esc( prep.text ) + "</div>"
                + "</div>";
        } );
        dom.preps_list.innerHTML = rows;
        _renderCheckedPreps();
    }

    function _renderCheckedPreps() {
        let names = [];
        for ( let k in checked_preps ) {
            let i = parseInt( k, 10 );
            if ( checked_preps[ k ] && preparations[ i ] ) {
                let prep = preparations[ i ];
                names.push( prep.name ? prep.name : prep.category + " / " + prep.title );
            }
        }
        dom.checked_preps_row.hidden       = names.length === 0;
        dom.checked_preps_count.textContent = names.length;
        dom.checked_preps_list.textContent  = names.join( " · " );
        _renderPrepsSendBtn();
    }

    function _renderPrepsSendBtn() {

        let nb_notes  = 0;
        let nb_common = 0;
        for ( let k in checked_preps ) {
            let i = parseInt( k, 10 );
            if ( checked_preps[ k ] && preparations[ i ] ) {
                nb_notes++;
                if ( preparations[ i ].common !== false ) {
                    nb_common++;
                }
            }
        }
        if ( dom.preps_move_btn ) {
            dom.preps_move_btn.disabled    = nb_notes === 0;
            dom.preps_move_btn.textContent = "📂 Déplacer les cochées (" + nb_notes + ") vers…";
        }
        if ( dom.preps_uncheck_btn ) {
            dom.preps_uncheck_btn.disabled    = nb_notes === 0;
            dom.preps_uncheck_btn.textContent = "Tout décocher (" + nb_notes + ")";
        }
        _renderSendBtn();
        if ( !dom.preps_send_btn ) {
            return;
        }
        let nb_sel = _selectedIds().length;
        // actif dès qu'une note est cochée : les erreurs (aucun destinataire,
        // note commune sans chip active) s'affichent au clic
        dom.preps_send_btn.disabled    = !( nb_notes > 0 );
        dom.preps_send_btn.textContent = "Envoyer " + nb_notes + " note" + ( nb_notes > 1 ? "s" : "" ) + " à " + nb_sel + " personnage" + ( nb_sel > 1 ? "s" : "" ) + " sélectionné" + ( nb_sel > 1 ? "s" : "" ) + ( nb_common ? " + " + nb_common + " commune" + ( nb_common > 1 ? "s" : "" ) : "" );
    }

    //********************************************  GROUPES DE PERSONNAGES  **************************************************//
    // Groupes nommés de personnages, stockés dans admin_groups/{uid} (un
    // document par compte admin, champ items = [{ name, character_ids }]).
    // Onglet Administration : rangée de chips « Groupes : » au-dessus du tableau
    // (clic = cocher/décocher les membres présents dans la base chargée, la chip
    // affiche « cochés/total ») + panneau « Gérer » (création depuis la
    // sélection courante, édition, suppression). Au premier chargement du compte
    // (doc inexistant), le doc est amorcé avec default_groups.
    function _groupsRef() {
        return REMOTE.Save.db.collection( "admin_groups" ).doc( REMOTE.Save.user.uid );
    }

    function _groupsFeedback( text, cls ) {
        dom.groups_feedback.className   = "feedback " + ( cls || "" );
        dom.groups_feedback.textContent = text;
    }

    function _groupsError( err, action ) {
        let code = err && err.code ? err.code : String( err );
        _groupsFeedback( action + " : " + code + ( code === "permission-denied" ? " — extrait de règle à coller ci-dessous" : "" ), "error" );
        if ( code === "permission-denied" ) {
            _showCollectionRuleHint( dom.groups_rule_hint, "admin_groups" );
        }
    }

    function loadGroups() {
        if ( !REMOTE.Save.ready || !REMOTE.Save.user ) {
            groups = [];
            _renderGroups();
            return;
        }
        _groupsRef().get().then( function ( snap ) {
            if ( !snap.exists ) {
                groups = JSON.parse( JSON.stringify( default_groups ) );
                _pushGroups().then( function () {
                    _renderGroups();
                } ).catch( function ( err ) {
                    _groupsError( err, "Écriture refusée" );
                } );
                return;
            }
            let data = snap.data();
            groups   = data && data.items ? data.items : [];
            if ( dom.groups_rule_hint ) {
                dom.groups_rule_hint.hidden = true;
            }
            _renderGroups();
        } ).catch( function ( err ) {
            _groupsError( err, "Lecture des groupes refusée" );
        } );
    }

    function _pushGroups() {
        return _groupsRef().set( {
            "owner"    : REMOTE.Save.user.uid,
            "items"    : groups,
            "updatedAt": firebase.firestore.FieldValue.serverTimestamp()
        } );
    }

    function _groupMembersPresent( group ) {
        return group.character_ids.filter( function ( id ) {
            return characters.some( function ( c ) { return c.id === id; } );
        } );
    }

    function _renderGroupChips() {
        // chips = cases à cocher (même affichage que « tout » du panneau) :
        // cocher = choisir le groupe, décocher = masquer la liste seulement
        let nb_all = characters.filter( function ( c ) { return !!selected[ c.id ]; } ).length;
        let defs   = [ { "index": SEL_ALL, "label": "Tous · " + nb_all + "/" + characters.length, "title": "Afficher et charger tous les personnages de la base" } ];
        groups.forEach( function ( g, i ) {
            let present    = _groupMembersPresent( g );
            let nb_checked = present.filter( function ( id ) { return selected[ id ]; } ).length;
            defs.push( { "index": i, "label": _esc( g.name ) + " · " + nb_checked + "/" + g.character_ids.length, "title": "Afficher / masquer les membres du groupe dans le panneau" } );
        } );
        let chips = "";
        defs.forEach( function ( d ) {
            let active = sel_group === d.index;
            chips += "<label class=\"group-chip" + ( d.index === SEL_ALL ? " group-chip-all" : "" ) + ( active ? " active" : "" ) + "\" title=\"" + d.title + "\">"
                + "<input type=\"checkbox\" data-group-index=\"" + d.index + "\"" + ( active ? " checked" : "" ) + " onchange=\"ADMIN.Main.toggleGroupByEl(this)\">"
                + d.label + "</label>";
        } );
        dom.groups_chips.innerHTML = chips;
        let nb = Object.keys( selected ).length;
        dom.group_save_btn.textContent = ( editing_group !== null ? "Mettre à jour" : "Créer" ) + " avec les cochés (" + nb + ")";
    }

    function _renderGroups() {
        _renderGroupChips();
        dom.groups_empty.hidden = groups.length > 0;
        let rows = "";
        groups.forEach( function ( g, i ) {
            let names = g.character_ids.map( function ( id ) {
                let c = characters.filter( function ( x ) { return x.id === id; } )[ 0 ];
                return c ? c.name : id + " (absent de la base)";
            } );
            rows += "<div class=\"group-row\">"
                + "<span class=\"group-row-name\">" + _esc( g.name ) + "</span>"
                + "<span class=\"group-row-members\" title=\"" + _esc( names.join( " · " ) ) + "\">" + _esc( names.join( " · " ) ) + "</span>"
                + "<button class=\"btn btn-ghost group-edit\" title=\"Éditer ce groupe (les membres = les personnages cochés)\" onclick=\"ADMIN.Main.editGroup(" + i + ")\">✎</button>"
                + "<button class=\"btn btn-ghost group-remove\" title=\"Supprimer le groupe\" onclick=\"ADMIN.Main.removeGroup(" + i + ")\">×</button>"
                + "</div>";
        } );
        dom.groups_list.innerHTML = rows;
    }

    function toggleGroupsPanel() {
        dom.groups_panel.hidden = !dom.groups_panel.hidden;
        dom.groups_toggle.textContent = dom.groups_panel.hidden ? "Gérer ▾" : "Gérer ▴";
    }

    function toggleGroupByEl( el ) {
        // el = la case à cocher de la chip (label) : cocher = choisir ce
        // groupe (ou « Tous ») — affiche ses membres, les coche et ouvre
        // leurs onglets ; décocher = masque la liste seulement, la sélection
        // et les onglets ouverts ne sont pas touchés (pas lié)
        let i = parseInt( el.getAttribute( "data-group-index" ), 10 );
        if ( el.checked ) {
            let g = i === SEL_ALL ? { "name": "Tous", "character_ids": characters.map( function ( c ) { return c.id; } ) } : groups[ i ];
            if ( !g ) {
                return;
            }
            sel_group = i;
            _groupMembersPresent( g ).forEach( function ( id ) {
                selected[ id ] = true;
                _syncTabWithSelection( id, true );
            } );
        } else if ( sel_group === i ) {
            sel_group = null;
        }
        _renderTable();
        _renderCount();
    }

    function _resetGroupForm() {
        editing_group = null;
        dom.group_name.value = "";
        dom.group_cancel_btn.hidden = true;
        _renderGroupChips();
    }

    function saveGroup() {
        if ( !REMOTE.Save.ready || !REMOTE.Save.user ) {
            _groupsFeedback( "Non connecté — connectez-vous d'abord (panneau 🔑).", "error" );
            return;
        }
        let name = dom.group_name.value.trim();
        if ( !name ) {
            _groupsFeedback( "Le nom du groupe est requis.", "error" );
            return;
        }
        let ids = Object.keys( selected );
        if ( ids.length === 0 ) {
            _groupsFeedback( "Cochez au moins un personnage dans le tableau.", "error" );
            return;
        }
        let entry = { "name": name, "character_ids": ids };
        if ( editing_group !== null && groups[ editing_group ] ) {
            groups[ editing_group ] = entry;
        } else {
            let existing = -1;
            groups.forEach( function ( g, i ) { if ( g.name === name ) { existing = i; } } );
            if ( existing !== -1 ) {
                groups[ existing ] = entry;
            } else {
                groups.push( entry );
            }
        }
        _pushGroups().then( function () {
            _groupsFeedback( editing_group !== null ? "Groupe modifié." : "Groupe enregistré.", "ok" );
            _resetGroupForm();
            _renderGroups();
        } ).catch( function ( err ) {
            _groupsError( err, "Écriture refusée" );
        } );
    }

    function editGroup( index ) {
        let g = groups[ index ];
        if ( !g ) {
            return;
        }
        editing_group = index;
        dom.group_name.value = g.name;
        dom.group_cancel_btn.hidden = false;
        dom.groups_panel.hidden = false;
        dom.groups_toggle.textContent = "Gérer ▴";
        _renderGroupChips();
    }

    function cancelGroupEdit() {
        _resetGroupForm();
        _groupsFeedback( "", "" );
    }

    function removeGroup( index ) {
        if ( !groups[ index ] ) {
            return;
        }
        groups.splice( index, 1 );
        if ( editing_group === index ) {
            _resetGroupForm();
        } else if ( editing_group !== null && editing_group > index ) {
            editing_group--;
        }
        _pushGroups().then( function () {
            _renderGroups();
        } ).catch( function ( err ) {
            _groupsError( err, "Écriture refusée" );
        } );
    }

    //********************************************  TEMPLATES DE LOOT  **************************************************//
    // Templates de loot (ce que porte un PNJ mort / un coffre), stockés dans
    // admin_loot_templates/{uid} (un document par compte admin, champ items) :
    // préparés hors partie, cochés (×N) puis envoyés aux personnages cochés.
    // L'aléa est fait À L'ENVOI : chaque utilisation d'un template est tirée
    // indépendamment (LOOT.rollTemplate), le résultat d'un tirage est poussé
    // tel quel dans save.loot de CHAQUE personnage coché.
    function _lootTplRef() {
        return REMOTE.Save.db.collection( "admin_loot_templates" ).doc( REMOTE.Save.user.uid );
    }

    function _lootFeedback( text, cls ) {
        dom.loot_feedback.className   = "feedback " + ( cls || "" );
        dom.loot_feedback.textContent = text;
    }

    function loadLootTemplates() {
        if ( !REMOTE.Save.ready || !REMOTE.Save.user ) {
            loot_templates = [];
            checked_loot   = {};
            _renderLootTemplates();
            _renderLootInherits();
            return;
        }
        _lootTplRef().get().then( function ( snap ) {
            let data      = snap.exists ? snap.data() : null;
            loot_templates = data && data.items ? data.items : [];
            checked_loot   = {};
            if ( dom.loot_rule_hint ) {
                dom.loot_rule_hint.hidden = true;
            }
            _renderLootTemplates();
            _renderLootInherits();
        } ).catch( function ( err ) {
            _lootError( err, "Lecture des templates refusée" );
        } );
    }

    function _pushLootTemplates() {
        return _lootTplRef().set( {
            "owner"    : REMOTE.Save.user.uid,
            "items"    : loot_templates,
            "updatedAt": firebase.firestore.FieldValue.serverTimestamp()
        } );
    }

    //********************************************  FORMULAIRE GUIDÉ DU LOOT (tableau)  **************************************************//
    // Une ligne = % de chance + objet + quantité + magique(!) ; si magique,
    // ses runes (plusieurs possibles) en dessous ; si % < 100, une liste de
    // replis « OU » en dessous (chacun : % + objet + quantité, essayés dans
    // l'ordre si le % échoue). La syntaxe est GÉNÉRÉE (LOOT.buildLineText) et
    // affichée en lecture seule — jamais tapée à la main.
    function _newLootLine() {
        return { "pct": 100, "qty_text": "", "item": "", "bonuses": [], "unidentified": false, "magic_touched": false, "price": "", "scroll_random": null, "template_random": null, "alternatives": [] };
    }
    function _newLootCoin() {
        return { "key": "pa", "amount_text": "", "pct": 100 };
    }

    function _fillDatalist( id, names ) {
        let dl = document.getElementById( id );
        if ( !dl ) {
            return;
        }
        let html = "";
        names.forEach( function ( n ) {
            html += "<option value=\"" + _esc( n ) + "\"></option>";
        } );
        dl.innerHTML = html;
    }

    function _lootEl( tag, cls, parent, text ) {
        let e = document.createElement( tag );
        if ( cls ) {
            e.className = cls;
        }
        if ( text !== undefined ) {
            e.textContent = text;
        }
        if ( parent ) {
            parent.appendChild( e );
        }
        return e;
    }
    function _lootSelect( parent, cls, modes, current, on_change ) {
        let sel = _lootEl( "select", cls, parent );
        modes.forEach( function ( m ) {
            let o   = _lootEl( "option", "", sel, m.label );
            o.value = m.key;
        } );
        sel.value = current;
        sel.addEventListener( "change", function () { on_change( sel.value ); } );
        return sel;
    }
    function _lootNumInput( parent, cls, placeholder, value, on_input ) {
        let input = _lootEl( "input", cls, parent );
        input.type = "text";
        input.setAttribute( "inputmode", "numeric" );
        input.placeholder = placeholder;
        input.value       = value === null || value === undefined ? "" : value;
        input.addEventListener( "input", function () {
            input.value = input.value.replace( /[^\d]/g, "" );
            on_input( input.value );   // texte brut : "" quand le champ est vidé
        } );
        return input;
    }
    function _lootTextInput( parent, cls, placeholder, datalist_id, value, on_input ) {
        let input = _lootEl( "input", cls, parent );
        input.type = "text";
        if ( datalist_id ) {
            input.setAttribute( "list", datalist_id );   // suggestions seulement, saisie libre
        }
        input.placeholder = placeholder;
        input.value       = value;
        input.addEventListener( "input", function () { on_input( input.value ); } );
        return input;
    }

    function addLootLine() {
        loot_form.lines.push( _newLootLine() );
        _renderLootLines();
    }
    function addLootCoin() {
        loot_form.coins.push( _newLootCoin() );
        _renderLootCoins();
    }
    // Un repli « OU » a les MÊMES champs qu'une ligne principale (%/objet/qté/
    // magique+runes) — seules les largeurs de colonnes du tableau diffèrent
    function _newLootAlt() {
        // 50 % par défaut : un OU à 100 % n'est pas affiché (règle du % à 100)
        return { "pct": 50, "qty_text": "", "item": "", "bonuses": [], "unidentified": false, "magic_touched": false, "price": "" };
    }
    function addLootAlt( line ) {
        line.alternatives.push( _newLootAlt() );
        _renderLootLines();
    }
    function removeLootAlt( line, j ) {
        line.alternatives.splice( j, 1 );
        _renderLootLines();
    }
    function addLootBonusValue( line, value ) {
        let v = String( value || "" ).trim();
        if ( v && line.bonuses.indexOf( v ) === -1 ) {
            line.bonuses.push( v );
            _renderLootLines();
        }
    }
    function addLootBonus( line, input ) {
        addLootBonusValue( line, input.value );
        input.value = "";
    }
    function removeLootBonus( line, j ) {
        line.bonuses.splice( j, 1 );
        _renderLootLines();
    }

    //********************************************  HÉRITAGE CUMULATIF  **************************************************//
    // « Hérite de » : multi-pick de templates (chips retirables) — à l'envoi,
    // LOOT.resolveTemplate cumule leurs lignes/coins/notes avant le tirage
    function _renderLootInherits() {
        // le sélecteur propose les AUTRES templates (pas celui en édition)
        let options = "<option value=\"\">— choisir un template —</option>";
        loot_templates.forEach( function ( tpl, i ) {
            if ( editing_loot === i ) {
                return;
            }
            let safe = _esc( tpl.name ).replace( /"/g, "&quot;" );
            options += "<option value=\"" + safe + "\">" + _esc( tpl.name ) + "</option>";
        } );
        dom.loot_inherit_select.innerHTML = options;
        // chips des hérités posés (le nom est lu en data-name au clic, jamais inline)
        let chips = "";
        loot_form.inherits.forEach( function ( name ) {
            let safe = _esc( name ).replace( /"/g, "&quot;" );
            chips += "<span class=\"loot-inherit-chip\">" + _esc( name )
                + " <span class=\"loot-inherit-remove\" data-name=\"" + safe + "\" title=\"Retirer\" onclick=\"ADMIN.Main.removeLootInherit(this)\">×</span></span>";
        } );
        dom.loot_inherits.innerHTML = chips;
    }
    function addLootInherit() {
        let name = dom.loot_inherit_select.value;
        if ( !name || loot_form.inherits.indexOf( name ) !== -1 ) {
            return;
        }
        loot_form.inherits.push( name );
        _renderLootInherits();
    }
    function removeLootInherit( el ) {
        let name  = el.getAttribute( "data-name" );
        let index = loot_form.inherits.indexOf( name );
        if ( index !== -1 ) {
            loot_form.inherits.splice( index, 1 );
        }
        _renderLootInherits();
    }

    // % effectif d'une ligne ou d'une monnaie : champ vide (null) = 100
    function _pctOf( obj ) {
        return obj.pct || 100;
    }

    // Champs communs à la ligne principale ET à chaque repli « OU » :
    // % | Objet | Qté | Magique(!) | × — mêmes colonnes que l'en-tête du tableau
    // on_change reçoit « input » (frappe), « empty » (champ vidé) ou « blur »
    // (sortie du champ) : la structure ne se réévalue pas pendant la saisie vide.
    function _lootPctInput( row, obj, on_change ) {
        let pct = _lootNumInput( row, "loot-line-pct", "", obj.pct, function ( text ) {
            obj.pct = text === "" ? null : parseInt( text, 10 );
            on_change( text === "" ? "empty" : "input" );
        } );
        pct.title = "% de chance d'obtenir l'objet à l'envoi (vide ou 100 = toujours présent)";
        pct.addEventListener( "blur", function () {
            setTimeout( function () {
                if ( document.contains( pct ) ) {
                    on_change( "blur" );
                }
            }, 0 );
        } );
        return pct;
    }
    // « + » d'une carte du picker d'objets ouvert depuis une ligne PRINCIPALE :
    // remplit la ligne si elle est vide, sinon insère une NOUVELLE ligne juste
    // après la dernière posée (le picker reste ouvert pour enchaîner les
    // ajouts) — session = { last_line }, la dernière ligne remplie ou créée
    function _lootPickItem( session, entry ) {
        let target = session.last_line;
        if ( target.item ) {
            target = _newLootLine();
            loot_form.lines.splice( loot_form.lines.indexOf( session.last_line ) + 1, 0, target );
        }
        target.item = entry.name;
        _syncMagicFlag( target );
        session.last_line = target;
        _renderLootLines();
    }
    // « Magique » suit le nom saisi tant que la case n'a pas été touchée à la
    // main : un objet magique du dataset (trait « Magique » ou nom composé de
    // runes, même règle que LOOT.effectiveUnidentified à l'envoi) coche la case,
    // un objet mundane la décoche. Retourne true quand le flag a changé.
    function _syncMagicFlag( obj ) {
        if ( obj.magic_touched ) {
            return false;
        }
        let magic = !!obj.item && STUFFS.isMagicName( obj.item );
        if ( !!obj.unidentified === magic ) {
            return false;
        }
        obj.unidentified = magic;
        return true;
    }
    function _lootItemInput( row, obj, placeholder, multi_add ) {
        // the text input stays (free names outside the dataset), the "Choisir…"
        // button opens the object picker (type chips, filters, content search)
        let cell  = _lootEl( "span", "loot-item-cell", row );
        let input = _lootTextInput( cell, "loot-line-item", placeholder || "Objet…", "loot-datalist-all", obj.item, function ( v ) {
            obj.item = v;
            if ( !_syncMagicFlag( obj ) ) {
                return;
            }
            // le flag a basculé : re-render (la sous-ligne des runes suit) et
            // focus rendu au champ, même geste que le % qui franchit le seuil 100
            let had_focus   = document.activeElement === input;
            let item_index = Array.prototype.indexOf.call( dom.loot_lines.querySelectorAll( ".loot-line-item" ), input );
            _renderLootLines();
            if ( had_focus ) {
                let fresh = dom.loot_lines.querySelectorAll( ".loot-line-item" )[ item_index ];
                if ( fresh ) {
                    fresh.focus();
                    fresh.setSelectionRange( fresh.value.length, fresh.value.length );
                }
            }
        } );
        let pick  = _lootEl( "button", "btn btn-ghost loot-item-pick", cell, "+" );
        pick.title = "Choisir l\"objet dans la liste (type, coût, magique, contenu…) — le picker reste ouvert pour enchaîner les ajouts";
        pick.onclick = function () {
            // ligne principale : le picker reste ouvert, chaque « + » remplit la
            // ligne vide ou insère une nouvelle ligne à la suite ; repli OU :
            // le « + » remplit le repli et referme le picker (comportement simple)
            let session = { "last_line": obj };
            LOOTPICKER.open( {
                "mode": "item",
                "stayOpen": !!multi_add,
                "onPick": function ( entry ) {
                    if ( multi_add ) {
                        _lootPickItem( session, entry );
                        return;
                    }
                    obj.item = entry.name;
                    _syncMagicFlag( obj );
                    _renderLootLines();
                }
            } );
        };
        return input;
    }
    function _lootQtyInput( row, obj ) {
        // quantité en TEXTE LIBRE : « 3 » (fixe), « 2d6 » (dés), « 2-4 »
        // (fourchette tirée entre les bornes), expression composée « 3+2d6 »,
        // « -4+1D20 », « 25-2D8 » (tirée bornée à 0) — validée à la frappe,
        // refusée à l'enregistrement si invalide
        let qty = _lootTextInput( row, "loot-line-qty", "1", null, obj.qty_text, function ( v ) {
            obj.qty_text = v;
            qty.classList.toggle( "loot-line-qty--invalid", !!v.trim() && !LOOT.parseQtyPrefix( v ) );
        } );
        qty.title = "Quantité : « 3 » fixe, « 2d6 » dés, « 2-4 » fourchette, expression « 3+2d6 » / « 25-2D8 » (somme des termes, bornée à 0)";
        return qty;
    }
    function _lootPriceInput( row, obj ) {
        // prix optionnel en TEXTE LIBRE : « 15 po », « 1,5 pp »… (pp/po/pa/pc) —
        // suffixe « [15 po] » de la syntaxe, posé sur l'objet à la prise et
        // INVISIBLE sur la feuille joueur (conversion à la Fin du rêve,
        // revente — le MJ consulte ses templates) — validé à la frappe,
        // refusé à l'enregistrement si invalide
        let price = _lootTextInput( row, "loot-line-price", "prix…", null, obj.price, function ( v ) {
            obj.price = v;
            price.classList.toggle( "loot-line-qty--invalid", !!v.trim() && !LOOT.parsePriceText( v ) );
        } );
        price.title = "Prix de l'objet : « 15 po », « 1,5 pp »… (pp/po/pa/pc) — suffixe [15 po] de la syntaxe, posé sur l'objet à la prise, invisible sur la feuille joueur (Fin du rêve, revente)";
        return price;
    }
    function _lootMagicCheck( row, obj ) {
        // magique (!) → les runes apparaissent en dessous (plusieurs possibles)
        let mag    = _lootEl( "label", "loot-line-magic", row );
        let mag_in = _lootEl( "input", null, mag );
        mag_in.type     = "checkbox";
        mag_in.checked  = !!obj.unidentified;
        mag_in.onchange = function () {
            obj.unidentified  = mag_in.checked;
            obj.magic_touched = true;   // touchée à la main : ne suit plus le nom saisi
            _renderLootLines();
        };
        _lootEl( "span", "loot-line-magic-label", mag, "Magique" );
        mag.title = "Objet magique : envoyé « À identifier » (!) côté joueur — ses runes sont listées en dessous";
        return mag;
    }
    function _lootRemoveBtn( row, title, on_click ) {
        let rm   = _lootEl( "button", "btn btn-ghost loot-line-remove", row, "×" );
        rm.title   = title;
        rm.onclick = on_click;
        return rm;
    }
    // Sous-ligne des runes d'un objet magique (plusieurs possibles)
    function _lootBonusSubrow( row, obj ) {
        let brow = _lootEl( "div", "loot-subrow loot-bonus-row", row );
        _lootEl( "span", "loot-subrow-label", brow, "Runes :" );
        obj.bonuses.forEach( function ( b, j ) {
            let chip = _lootEl( "span", "loot-bonus-chip", brow, LOOT.bonusSuffix( b ) );
            let x    = _lootEl( "span", "loot-bonus-remove", chip, " ×" );
            x.title   = "Retirer cette rune";
            x.onclick = function () { removeLootBonus( obj, j ); };
        } );
        let binput = _lootTextInput( brow, "loot-bonus-input", "rune…", "loot-datalist-runes", "", function () {} );
        binput.addEventListener( "keydown", function ( ev ) {
            if ( ev.key === "Enter" ) {
                ev.preventDefault();
                addLootBonus( obj, binput );
            }
        } );
        let badd   = _lootEl( "button", "btn btn-ghost loot-bonus-add", brow, "+" );
        badd.title   = "Ajouter cette rune (plusieurs possibles)";
        badd.onclick = function () { addLootBonus( obj, binput ); };
        // the rune picker : same popup as the objects, forced on the rune chip
        let bpick  = _lootEl( "button", "btn btn-ghost loot-bonus-pick", brow, "choisir…" );
        bpick.title  = "Choisir la rune dans la liste des runes";
        bpick.onclick = function () {
            LOOTPICKER.open( {
                "mode": "rune",
                "onPick": function ( entry ) { addLootBonusValue( obj, entry.name ); }
            } );
        };
        return brow;
    }

    // Cellule Objet d'une ligne « parchemin aléatoire » : le libellé remplace
    // le champ objet, le 🎲 re-cliqué repasse la ligne en objet normal
    function _lootScrollCell( row, line ) {
        let cell = _lootEl( "span", "loot-item-cell", row );
        _lootEl( "span", "loot-scroll-label", cell, "🎲 Parchemin aléatoire" );
        let back = _lootEl( "button", "btn btn-ghost loot-scroll-dice", cell, "🎲" );
        back.title = "Revenir à un objet normal (la liste de sorts est perdue)";
        back.onclick = function () {
            line.scroll_random = null;
            _renderLootLines();
        };
        _lootScrollSubrow( row, line );
    }

    // Cellule Objet d'une ligne « tirage dans un template » : le sélecteur de
    // template remplace le champ objet, le 🎲 re-cliqué repasse la ligne en
    // objet normal. Le template cité sert de TABLE : à l'envoi, UNE de ses
    // lignes est tirée uniformément (ses propres %/quantités sont ignorés) —
    // nom, runes, « à identifier » et prix de la ligne tirée ; % et Nombre de
    // cette ligne. Compat : l'ancien éditeur « parchemin aléatoire » (liste de
    // sorts à la main) reste rendu pour les lignes existantes.
    function _lootTemplateRandomCell( row, line ) {
        let cell = _lootEl( "span", "loot-item-cell", row );
        _lootEl( "span", "loot-scroll-label", cell, "🎲 Tirage" );
        let modes = [ { "key": "", "label": "template…" } ];
        loot_templates.forEach( function ( t, ti ) {
            if ( ti === editing_loot ) {
                return;   // le template en édition ne se référence pas lui-même
            }
            modes.push( { "key": t.name, "label": t.name } );
        } );
        let sel = _lootSelect( cell, "loot-tpl-random-select", modes, line.template_random, function ( v ) {
            line.template_random = v;
            _renderLootLines();
        } );
        sel.title = "Template servant de table de tirage : à l'envoi, UNE de ses lignes est tirée au hasard et devient l'objet de la ligne";
        let back = _lootEl( "button", "btn btn-ghost loot-scroll-dice", cell, "🎲" );
        back.title = "Revenir à un objet normal";
        back.onclick = function () {
            line.template_random = null;
            _renderLootLines();
        };
        if ( line.template_random ) {
            let hint = _lootEl( "div", "loot-subrow loot-scroll-row", row );
            let tpl  = null;
            loot_templates.forEach( function ( t ) {
                if ( t.name === line.template_random ) {
                    tpl = t;
                }
            } );
            if ( tpl ) {
                let count = LOOT.resolveTemplate( tpl, loot_templates ).lines.length;
                _lootEl( "span", "loot-subrow-label", hint, count + " ligne" + ( count > 1 ? "s" : "" ) + " dans ce template (héritages compris) — nom, runes, « à identifier » et prix de la ligne tirée ; % et Nombre de cette ligne" );
            }
            else {
                _lootEl( "span", "loot-subrow-label", hint, "template introuvable — cette ligne ne donnera rien à l'envoi" );
            }
        }
    }

    // Sous-ligne de la ligne « parchemin aléatoire » : rang (informatif +
    // pré-remplissage), chips des sorts de la liste (retirables), champ +
    // datalist des sorts du dataset pour ajouter à l'unité
    function _lootScrollSubrow( row, line ) {
        let scroll = line.scroll_random;
        let srow   = _lootEl( "div", "loot-subrow loot-scroll-row", row );
        _lootEl( "span", "loot-subrow-label", srow, "Sorts :" );
        let rank_modes = [ { "key": "", "label": "rang…" } ];
        for ( let r = 1; r <= 10; r++ ) {
            rank_modes.push( { "key": String( r ), "label": String( r ) } );
        }
        let rank_sel = _lootSelect( srow, "loot-scroll-rank", rank_modes, scroll.rank ? String( scroll.rank ) : "", function ( v ) {
            scroll.rank = v === "" ? null : parseInt( v, 10 );
        } );
        rank_sel.title = "Rang des sorts (informatif — pilote le bouton Pré-remplir)";
        let prefill = _lootEl( "button", "btn btn-ghost loot-scroll-prefill", srow, "Pré-remplir" );
        prefill.title = "Remplacer la liste par TOUS les sorts du rang choisi (dataset des sorts) — retirez ensuite ceux que vous ne voulez pas";
        prefill.onclick = function () { _prefillScrollSpells( line ); };
        ( scroll.spells || [] ).forEach( function ( s, j ) {
            let chip = _lootEl( "span", "loot-bonus-chip", srow, s );
            let x    = _lootEl( "span", "loot-bonus-remove", chip, " ×" );
            x.title   = "Retirer ce sort de la liste de tirage";
            x.onclick = function () {
                scroll.spells.splice( j, 1 );
                _renderLootLines();
            };
        } );
        let sinput = _lootTextInput( srow, "loot-scroll-input", "sort…", "loot-datalist-spells", "", function () {} );
        sinput.addEventListener( "keydown", function ( ev ) {
            if ( ev.key === "Enter" ) {
                ev.preventDefault();
                _addScrollSpell( line, sinput );
            }
        } );
        let sadd = _lootEl( "button", "btn btn-ghost loot-bonus-add", srow, "+" );
        sadd.title = "Ajouter ce sort à la liste de tirage (suggestions : les sorts du dataset)";
        sadd.onclick = function () { _addScrollSpell( line, sinput ); };
    }

    function _addScrollSpell( line, input ) {
        let v = input.value.trim();
        if ( v && line.scroll_random.spells.indexOf( v ) === -1 ) {
            line.scroll_random.spells.push( v );
            _renderLootLines();
        }
    }

    function _prefillScrollSpells( line ) {
        let rank = line.scroll_random.rank;
        if ( !rank ) {
            _lootFeedback( "Choisissez d'abord un rang pour pré-remplir la liste", "error" );
            return;
        }
        let names = ( typeof SPELLS !== "undefined" && SPELLS.getSpellNamesByRank ) ? SPELLS.getSpellNamesByRank( rank ) : [];
        if ( !names.length ) {
            _lootFeedback( "Aucun sort de rang " + rank + " dans le dataset", "error" );
            return;
        }
        line.scroll_random.spells = names;
        _renderLootLines();
    }

    // Form row -> line shape consumed by LOOT.buildLineText. La quantité est le
    // texte brut du champ Nombre (« 3 », « 2d6 », « 2-4 »), porté tel quel.
    function _lineToLegacy( line ) {
        let mode = "always";
        if ( _pctOf( line ) < 100 ) {
            // à 100 % les OU sont hors syntaxe (le drop réussit toujours)
            mode = line.alternatives.length ? "pct_fallback" : "pct";
        }
        // les OU à 100 % (ou sans objet) sont hors syntaxe — même règle que
        // la ligne principale à 100 %, dont les OU ne partent pas non plus
        let alts = line.alternatives.filter( function ( a ) {
            return ( a.pct || 100 ) < 100 && a.item;
        } ).map( function ( a ) {
            return {
                "pct": a.pct, "qty_text": a.qty_text || "", "item": a.item,
                "bonuses": a.bonuses && a.bonuses.length ? a.bonuses : [],
                "unidentified": !!a.unidentified,
                "price": LOOT.parsePriceText( a.price ) || ""
            };
        } );
        return {
            "mode": mode, "item": line.item, "bonuses": line.bonuses,
            "unidentified": !!line.unidentified, "pct": line.pct || 100,
            "qty_text": line.qty_text || "",
            "price": LOOT.parsePriceText( line.price ) || "",
            "scroll_random": line.scroll_random || null,
            "template_random": line.template_random === undefined ? null : line.template_random,
            "fallback": alts.length ? alts[ 0 ].item : "__none",
            "fallback_bonus": alts.length ? ( alts[ 0 ].bonuses[ 0 ] || "" ) : "",
            "alternatives": alts
        };
    }
    function _lineText( line ) {
        return LOOT.buildLineText( _lineToLegacy( line ) ).trim();
    }

    function _renderLootLines() {
        dom.loot_lines.innerHTML = "";
        loot_form.lines.forEach( function ( line, i ) {
            let row = _lootEl( "div", "loot-form-line", dom.loot_lines );
            // ligne principale : Objet (+) | % | Nombre | Magique | Prix | ×
            // % à 100 = toujours présent → masque la liste des OU. La saisie ne
            // re-rend PAS les lignes à chaque frappe (perte de focus) : seulement
            // quand le seuil 100 est franchi (la section OU apparaît/disparaît),
            // avec restauration du focus sur le champ % de la même ligne
            // cellule Objet : éditeur de liste de sorts si la ligne est un
            // « parchemin aléatoire » (compat ancien token), sélecteur de
            // template si c'est un « tirage dans un template », sinon le
            // champ objet + son bouton 🎲
            let is_draw_line = !line.scroll_random && line.template_random !== null && line.template_random !== undefined;
            if ( line.scroll_random ) {
                _lootScrollCell( row, line );
            }
            else if ( is_draw_line ) {
                _lootTemplateRandomCell( row, line );
            }
            else {
                let item_input = _lootItemInput( row, line, "Objet…", true );
                item_input.title = "Nom de l'objet (suggestions : base commune + trésors), saisie libre possible";
                let dice = _lootEl( "button", "btn btn-ghost loot-scroll-dice", item_input.parentNode, "🎲" );
                dice.title = "Transformer la ligne en tirage dans un template : à l'envoi, UNE ligne du template choisi est tirée au hasard et devient l'objet";
                dice.onclick = function () {
                    line.template_random = "";
                    line.item            = "";
                    _renderLootLines();
                };
            }
            _lootPctInput( row, line, function ( mode ) {
                if ( mode === "empty" ) {
                    return;   // champ vidé : pas de re-render pendant la saisie
                }
                let had_alts = !!row.querySelector( ".loot-alts" );
                let has_alts = _pctOf( line ) < 100;
                if ( had_alts !== has_alts ) {
                    _renderLootLines();
                    if ( mode === "input" ) {
                        // rendu déclenché par la frappe : on rend le focus au champ %
                        let fresh = dom.loot_lines.children[ i ];
                        let inp   = fresh ? fresh.querySelector( ".loot-line-pct" ) : null;
                        if ( inp ) {
                            inp.focus();
                            inp.setSelectionRange( inp.value.length, inp.value.length );
                        }
                    }
                }
            } );
            _lootQtyInput( row, line );
            // sur une ligne « tirage dans un template », le « ! » et le prix
            // viennent de la ligne tirée : pas de case Magique ni de champ Prix
            if ( !is_draw_line ) {
                _lootMagicCheck( row, line );
                _lootPriceInput( row, line );
            }
            _lootRemoveBtn( row, "Retirer la ligne", function () {
                loot_form.lines.splice( i, 1 );
                _renderLootLines();
            } );
            // runes de l'objet magique (sous la ligne, plusieurs possibles)
            if ( line.unidentified && !is_draw_line ) {
                _lootBonusSubrow( row, line );
            }
            // replis « OU » (sous la ligne, seulement si % < 100, plusieurs possibles)
            // chaque OU a les MÊMES colonnes que la ligne principale
            if ( _pctOf( line ) < 100 ) {
                let arow = _lootEl( "div", "loot-subrow loot-alts", row );
                _lootEl( "div", "loot-alts-title", arow, " OU " );
                line.alternatives.forEach( function ( alt, j ) {
                    // un OU à 100 % n'est pas affiché (et est exclu de la syntaxe)
                    if ( ( alt.pct || 100 ) >= 100 ) {
                        return;
                    }
                    let a = _lootEl( "div", "loot-alt-row", arow );
                    _lootItemInput( a, alt, "Objet du repli…" );
                    _lootPctInput( a, alt, function ( mode ) {
                        if ( mode === "empty" ) {
                            return;
                        }
                        if ( _pctOf( alt ) >= 100 ) {
                            _renderLootLines();   // le OU passe à 100 % -> il disparaît
                        }
                    } ).title = "% de chance de ce repli (vide ou 100 = le OU n'est pas affiché)";
                    _lootQtyInput( a, alt ).title = "Quantité du repli : « 3 », « 2d6 », « 2-4 », expression « 3+2d6 »";
                    _lootMagicCheck( a, alt );
                    _lootPriceInput( a, alt );
                    _lootRemoveBtn( a, "Retirer ce OU", function () { removeLootAlt( line, j ); } );
                    if ( alt.unidentified ) {
                        _lootBonusSubrow( a, alt );
                    }
                } );
                let addb   = _lootEl( "button", "btn btn-ghost loot-alt-add", arow, "+ ajouter un OU" );
                addb.onclick = function () { addLootAlt( line ); };
            }
        } );
    }

    function _renderLootCoins() {
        dom.loot_coins.innerHTML = "";
        loot_form.coins.forEach( function ( c, i ) {
            let row = _lootEl( "div", "loot-form-line loot-coin-line", dom.loot_coins );
            // Monnaie | % | Montant libre | × — même anatomie que les lignes d'objets
            _lootEl( "span", "loot-coin-ic " + c.key, row, c.key ).title = c.key;
            _lootSelect( row, "loot-coin-key", LOOT.COIN_KEYS.map( function ( k ) { return { "key": k, "label": k }; } ), c.key, function ( x ) {
                c.key = x;
                _renderLootCoins();
            } );
            let pct = _lootNumInput( row, "loot-line-pct", "", c.pct, function ( text ) {
                c.pct = text === "" ? null : parseInt( text, 10 );   // vide = 100 (toujours présent)
            } );
            pct.title = "% de chance d'obtenir ces pièces à l'envoi (vide ou 100 = toujours présent)";
            // montant en TEXTE LIBRE : « 10 » (fixe), « 2d6 » (dés), « 2-4 »
            // (fourchette), expression composée « 3+2d6 » (bornée à 0)
            let amt = _lootTextInput( row, "loot-coin-amt", "10", null, c.amount_text, function ( v ) {
                c.amount_text = v;
                amt.classList.toggle( "loot-line-qty--invalid", !!v.trim() && !LOOT.parseQtyPrefix( v ) );
            } );
            amt.title = "Montant : « 10 » fixe, « 2d6 » dés, « 2-4 » fourchette, expression « 3+2d6 » / « 25-2D8 » (bornée à 0)";
            let rm   = _lootEl( "button", "btn btn-ghost loot-line-remove", row, "×" );
            rm.title   = "Retirer la ligne";
            rm.onclick = function () {
                loot_form.coins.splice( i, 1 );
                _renderLootCoins();
            };
        } );
    }

    //********************************************  AIDE IA (PROMPT À COPIER)  **************************************************//
    // Règles de syntaxe données à l'IA pour qu'elle traduise une description de
    // trésor en configuration de template. Une ligne par élément du tableau,
    // jointes par « \n » (pas de template literal).
    let AI_PROMPT_RULES = [
        "Tu es l'assistant d'un Maître de jeu Pathfinder 2. Ta mission : transformer une",
        "description de trésor (en phrases libres) en configuration de template de loot,",
        "en respectant EXACTEMENT la syntaxe ci-dessous. Réponds UNIQUEMENT avec le bloc",
        "de configuration, sans commentaire autour.",
        "",
        "FORMAT DU BLOC",
        "  nom: <nom du PNJ ou du coffre>",
        "  hérite de: <nom d'un template existant>        (optionnel, séparés par des virgules)",
        "  traits: <trait1, trait2>                       (optionnel, séparés par des virgules)",
        "  note: <note libre>                              (optionnel)",
        "  # les lignes commençant par # sont des commentaires ignorés",
        "  <ensuite, UNE ligne de loot par élément du trésor>",
        "",
        "SYNTAXE D'UNE LIGNE D'OBJET",
        "  [!] [N%] [quantité] Nom de l'objet (rune1, rune2) [[prix]] [ / repli / repli ]",
        "  - « ! » en tête : objet MAGIQUE envoyé non identifié (le joueur devra l'identifier).",
        "    À mettre sur tout objet magique (arme +1, bague enchantée, pendentif magique…).",
        "  - « N% » : chance d'obtenir la ligne (1 à 100). Sans % = toujours présent.",
        "  - quantité (optionnelle), trois formes :",
        "      fixe       : « 3 Dague »",
        "      dés        : « 2d6 Potions de soins »   (« 3d6x10 » = jet multiplié par 10)",
        "      fourchette : « 2-4 Dague »              (entier tiré entre 2 et 4 inclus)",
        "  - Nom : le nom de l'objet. Utilise en priorité les noms listés plus bas (base",
        "    du jeu) ; un nom libre descriptif est accepté (l'objet sera créé tel quel).",
        "  - Runes : entre parenthèses après le nom, séparées par des virgules, ex.",
        "    « Dague (Puissance d'arme +1, Enflammée) ». Une ligne avec runes est magique.",
        "  - Replis « / » : si le jet de % échoue, les replis sont essayés DANS L'ORDRE.",
        "    Chaque repli a son propre %, sa quantité et son propre « ! » éventuel.",
        "    Ex. « 25% Épée longue / 50% Dague / Targe » (un repli sans % = toujours).",
        "  - Prix (optionnel) : suffixe « [15 po] » en FIN de segment, après le nom et",
        "    les runes (monnaies pp/po/pa/pc, décimales acceptées). Chaque repli a le",
        "    sien. À mettre quand la description donne une valeur de revente.",
        "    Ex. « Broche en argent [15 po] ». Invisible sur la feuille du joueur.",
        "  - Parchemin aléatoire : « parchemin-aleatoire rang N : Sort A ; Sort B » —",
        "    à l'envoi, UN sort est tiré au hasard dans la liste (séparée par des",
        "    « ; ») et la ligne devient « Parchemin de <sort> ». À utiliser quand la",
        "    description mentions un parchemin de sort sans préciser lequel.",
        "    Ex. « parchemin-aleatoire rang 1 : Boule de feu ; Détecter la magie ».",
        "  - Tirage dans un template : « template-aleatoire : Nom du template » —",
        "    à l'envoi, UNE ligne du template cité est tirée au hasard et devient",
        "    l'objet de la ligne (le template cité sert de table composée à",
        "    l'avance ; ses propres % et quantités sont ignorés, le % et la",
        "    quantité de la ligne appelante s'appliquent).",
        "  - INTERDIT : le caractère « / » dans un nom d'objet.",
        "",
        "LIGNES DE MONNAIE",
        "  Monnaies : pp (platine), po (or), pa (argent), pc (cuivre).",
        "  - Montant fixe : « 10 po » → ajouté directement à la bourse.",
        "  - Aléatoire : « 50% 2d6 po », « 2-4 pa » → tiré au moment de la distribution.",
        "  - Une ligne dont le nom est exactement une monnaie est de l'argent, pas un objet.",
        "",
        "RÈGLES DE TRADUCTION DE LA DESCRIPTION",
        "  - Une ligne par élément mentionné ; convertis les quantités en toutes lettres",
        "    (« deux », « trois ») en chiffres.",
        "  - Objets magiques ou enchantés → préfixe « ! » (+ runes si pertinent).",
        "  - Ce qui est aléatoire ou secondaire → donne-lui un % (ex. bourse, babiole).",
        "  - Trésor destiné au Vestibule des songes → en-tête « traits: onirique_free »",
        "    (objets supprimés à la Fin du rêve, magique ou non, sans conversion).",
        "  - Propose un « nom: » évocateur et une « note: » courte si utile.",
        "  - Reste dans l'univers Pathfinder 2.",
        "",
        "EXEMPLE",
        "  Description : « Une bague en argent gravée d'une couronne. Deux petites pièces",
        "  de monnaie anciennes. Un pendentif portant l'emblème du royaume oubliée. »",
        "  Réponse attendue :",
        "  nom: Trésor du royaume oubliée",
        "  note: autel du royaume oubliée",
        "  !Bague en argent gravée d'une couronne",
        "  2 Pieces de monnaie anciennes",
        "  Pendentif de l'emblème du royaume oubliée",
        "  50% 2d6 po",
        "",
        "DESCRIPTION DU TRÉSOR À TRADUIRE :",
        "<colle ici ta description en phrases libres>"
    ].join( "\n" );

    // Catégories de noms proposées dans le prompt : les 6 kinds du classifieur
    // + les trésors + les runes (utiles pour la syntaxe à parenthèses). « checked »
    // = coché par défaut (les grosses catégories restent décochées pour limiter
    // la taille du prompt).
    let AI_PROMPT_KINDS = [
        { "key": "weapon",   "label": "Armes",             "checked": true },
        { "key": "armor",    "label": "Armures/Boucliers", "checked": false },
        { "key": "potion",   "label": "Potions",           "checked": true },
        { "key": "scroll",   "label": "Parchemins",        "checked": false },
        { "key": "wand",     "label": "Baguettes",         "checked": false },
        { "key": "other",    "label": "Autres objets",     "checked": false },
        { "key": "treasure", "label": "Trésors",           "checked": true },
        { "key": "rune",     "label": "Runes",             "checked": true }
    ];

    // Noms d'objets par catégorie, calculés depuis la base STUFFS (toujours à
    // jour après un re-scrap). Un nom trésor n'apparaît que dans « Trésors » ;
    // les runes sont listées sans leur suffixe « (rune) » (c'est la forme de la
    // syntaxe entre parenthèses).
    function _aiPromptNamesByKind() {
        let by_kind = {};
        AI_PROMPT_KINDS.forEach( function ( k ) { by_kind[ k.key ] = []; } );
        let treasure_set = {};
        ( ADMIN_ITEMS.treasure || [] ).forEach( function ( n ) { treasure_set[ n ] = true; } );
        STUFFS.forEach( function ( entry ) {
            let name = entry && entry.name;
            if ( !name ) {
                return;
            }
            if ( / \(rune\)$/.test( name ) ) {
                by_kind.rune.push( name.replace( / \(rune\)$/, "" ) );
                return;
            }
            if ( treasure_set[ name ] ) {
                by_kind.treasure.push( name );
                return;
            }
            let kind_key = STUFFS.getKindKeyOfData( entry );
            if ( by_kind[ kind_key ] ) {
                by_kind[ kind_key ].push( name );
            }
        } );
        Object.keys( by_kind ).forEach( function ( k ) {
            by_kind[ k ].sort( function ( a, b ) { return a.localeCompare( b, "fr" ); } );
        } );
        return by_kind;
    }

    // Cases à cocher des catégories, avec le compte de noms calculé depuis STUFFS
    function _renderAiPromptKinds() {
        let host = document.getElementById( "ai-prompt-kinds" );
        if ( !host ) {
            return;
        }
        let names_by_kind = _aiPromptNamesByKind();
        host.innerHTML = "";
        AI_PROMPT_KINDS.forEach( function ( k ) {
            let label = document.createElement( "label" );
            label.className = "loot-ai-kind";
            let box = document.createElement( "input" );
            box.type = "checkbox";
            box.checked = k.checked;
            box.setAttribute( "data-kind", k.key );
            label.appendChild( box );
            label.appendChild( document.createTextNode( " " + k.label + " (" + names_by_kind[ k.key ].length + ")" ) );
            host.appendChild( label );
        } );
    }

    // Texte complet du prompt : les règles + les noms des catégories cochées,
    // un nom par ligne sous un en-tête « --- Catégorie --- ». Retourne
    // { text, count } (count = nombre de noms inclus).
    function buildAiPrompt() {
        let names_by_kind = _aiPromptNamesByKind();
        let parts = [ AI_PROMPT_RULES, "", "NOMS D'OBJETS UTILISABLES (noms exacts de la base du jeu) :" ];
        let total = 0;
        AI_PROMPT_KINDS.forEach( function ( k ) {
            let box = document.querySelector( "#ai-prompt-kinds input[data-kind='" + k.key + "']" );
            if ( !box || !box.checked ) {
                return;
            }
            let names = names_by_kind[ k.key ];
            if ( !names.length ) {
                return;
            }
            parts.push( "", "--- " + k.label + " ---" );
            names.forEach( function ( n ) { parts.push( n ); } );
            total += names.length;
        } );
        return { "text": parts.join( "\n" ), "count": total };
    }

    function copyAiPrompt() {
        let prompt = buildAiPrompt();
        let feedback = document.getElementById( "ai-prompt-feedback" );
        if ( !feedback ) {
            return;
        }
        let done = function () {
            feedback.className = "feedback ok";
            feedback.textContent = "Prompt copié (" + prompt.count + " noms). Colle-le dans ton IA, puis colle sa réponse dans « Coller une configuration texte ».";
        };
        let fail = function () {
            feedback.className = "feedback error";
            feedback.textContent = "Copie refusée par le navigateur — ouvre le bloc et sélectionne le texte à la main.";
        };
        if ( navigator.clipboard && navigator.clipboard.writeText ) {
            try {
                navigator.clipboard.writeText( prompt.text ).then( done, fail );
            }
            catch ( err ) {
                fail();
            }
        }
        else {
            fail();
        }
    }

    function _readLootForm() {
        let name = dom.loot_name.value.trim();
        if ( !name ) {
            _lootFeedback( LOOT.ERROR_NAME_REQUIRED, "error" );
            return null;
        }
        // le répertoire se CHOISIT dans le formulaire (champ pré-rempli avec
        // le dossier affiché ou celui du template édité) — invalide = blocage
        let folder_read = _parseFolderInput( dom.loot_folder ? dom.loot_folder.value : "" );
        if ( folder_read.error ) {
            _lootFeedback( folder_read.error, "error" );
            return null;
        }
        // une quantité invalide (« abc ») bloque l'enregistrement : la ligne
        // partirait sinon avec un nom d'objet décalé au tirage
        let invalid_qty = null;
        loot_form.lines.forEach( function ( l ) {
            if ( invalid_qty === null && l.qty_text && l.qty_text.trim() && !LOOT.parseQtyPrefix( l.qty_text ) ) {
                invalid_qty = l.qty_text;
            }
            l.alternatives.forEach( function ( a ) {
                if ( invalid_qty === null && a.qty_text && a.qty_text.trim() && !LOOT.parseQtyPrefix( a.qty_text ) ) {
                    invalid_qty = a.qty_text;
                }
            } );
        } );
        loot_form.coins.forEach( function ( c ) {
            if ( invalid_qty === null && c.amount_text && c.amount_text.trim() && !LOOT.parseQtyPrefix( c.amount_text ) ) {
                invalid_qty = c.amount_text;
            }
        } );
        if ( invalid_qty !== null ) {
            _lootFeedback( "Quantité invalide : « " + invalid_qty + " » — attendu : « 3 », « 2d6 », « 2-4 » ou une expression « 3+2d6 »", "error" );
            return null;
        }
        // un prix invalide (« abc », « 15 » sans monnaie) bloque aussi :
        // la ligne partirait sinon avec un suffixe […] non reconnu au tirage
        let invalid_price = null;
        loot_form.lines.forEach( function ( l ) {
            if ( invalid_price === null && l.price && l.price.trim() && !LOOT.parsePriceText( l.price ) ) {
                invalid_price = l.price;
            }
            l.alternatives.forEach( function ( a ) {
                if ( invalid_price === null && a.price && a.price.trim() && !LOOT.parsePriceText( a.price ) ) {
                    invalid_price = a.price;
                }
            } );
        } );
        if ( invalid_price !== null ) {
            _lootFeedback( "Prix invalide : « " + invalid_price + " » — attendu : « 15 po », « 1,5 pp »… (pp/po/pa/pc)", "error" );
            return null;
        }
        // un parchemin aléatoire sans sort dans sa liste partirait avec un
        // token vide au tirage (rien ne sortirait) : bloqué à l'enregistrement
        let empty_scroll = false;
        loot_form.lines.forEach( function ( l ) {
            if ( l.scroll_random && !( l.scroll_random.spells || [] ).length ) {
                empty_scroll = true;
            }
        } );
        if ( empty_scroll ) {
            _lootFeedback( "Parchemin aléatoire : la liste de sorts est vide — ajoutez au moins un sort (ou retirez le 🎲 de la ligne)", "error" );
            return null;
        }
        // une ligne « tirage dans un template » sans template choisi partirait
        // avec un token vide au tirage (rien ne sortirait) : bloquée aussi
        let empty_draw = false;
        loot_form.lines.forEach( function ( l ) {
            if ( l.template_random !== null && l.template_random !== undefined && !l.template_random ) {
                empty_draw = true;
            }
        } );
        if ( empty_draw ) {
            _lootFeedback( "Tirage dans un template : choisissez un template pour la ligne 🎲 (ou re-cliquez le 🎲 pour revenir à un objet normal)", "error" );
            return null;
        }
        let lines = [];
        loot_form.lines.forEach( function ( l ) {
            let t = _lineText( l );
            if ( t ) {
                lines.push( { "text": t } );
            }
        } );
        let coins = {};
        loot_form.coins.forEach( function ( c ) {
            if ( !c.amount_text || !c.amount_text.trim() ) {
                return;   // ligne monnaie vide : ignorée, comme une ligne d'objet vide
            }
            // monnaie fixe (100 %, montant entier) → carte coins du template ;
            // sinon ligne de texte tirée à l'envoi (%, dés, fourchette)
            let prefix = LOOT.parseQtyPrefix( c.amount_text );
            if ( _pctOf( c ) >= 100 && prefix && !prefix.dice && !prefix.range && prefix.qty > 0 ) {
                coins[ c.key ] = ( coins[ c.key ] || 0 ) + prefix.qty;
            }
            else {
                let t = LOOT.buildCoinText( c ).trim();
                if ( t ) {
                    lines.push( { "text": t } );
                }
            }
        } );
        // un template purement hérité (aucune ligne propre) est valide :
        // ses lignes viennent des templates de « Hérite de » à l'envoi
        if ( !lines.length && !Object.keys( coins ).length && !loot_form.inherits.length ) {
            _lootFeedback( LOOT.ERROR_EMPTY_TEMPLATE, "error" );
            return null;
        }
        let tpl = {
            "name" : name,
            "lines": lines,
            "coins": coins,
            "note" : dom.loot_note.value.trim()
        };
        // champ optionnel : pas de clé quand aucun héritage n'est posé
        if ( loot_form.inherits.length ) {
            tpl.inherits = loot_form.inherits.slice();
        }
        // traits du template : appliqués à tout lot généré depuis lui
        if ( loot_form.traits.length ) {
            tpl.traits = loot_form.traits.slice();
        }
        // répertoire choisi dans le formulaire (vide = sans répertoire)
        if ( folder_read.path ) {
            tpl.folder = folder_read.path;
        }
        return tpl;
    }

    function saveLootTemplate( and_quit ) {
        if ( !REMOTE.Save.ready || !REMOTE.Save.user ) {
            _lootFeedback( "Non connecté — connectez-vous d'abord (panneau clé).", "error" );
            return;
        }
        let tpl = _readLootForm();
        if ( !tpl ) {
            return;
        }
        let is_new = editing_loot === null || !loot_templates[ editing_loot ];
        if ( is_new ) {
            loot_templates.push( tpl );
        }
        else {
            loot_templates[ editing_loot ] = tpl;
        }
        _pushLootTemplates().then( function () {
            _lootFeedback( ( is_new ? LOOT.FEEDBACK_SAVED : LOOT.FEEDBACK_EDITED ) + ( tpl.folder ? " Répertoire : « " + tpl.folder + " »." : "" ), "ok" );
            if ( and_quit ) {
                _resetLootForm();
                _showLootPopup( false );
            }
            else {
                // « Enregistrer » sans quitter : la popup reste ouverte, le
                // formulaire garde son contenu et le template sauvegardé devient
                // celui en édition (les saves suivants le mettent à jour, jamais
                // de doublon) ; le textarea est resynchronisé depuis l'état sauvé
                editing_loot = loot_templates.indexOf( tpl );
                dom.loot_save_btn.textContent = LOOT.EDIT_TEMPLATE_LABEL;
                dom.loot_import_text.value    = _lootTemplateToText( tpl );
            }
            _renderLootTemplates();
            _renderLootInherits();
        } ).catch( function ( err ) {
            _lootError( err, "Écriture refusée" );
        } );
    }

    function _resetLootForm() {
        editing_loot                  = null;
        dom.loot_name.value           = "";
        dom.loot_note.value           = "";
        dom.loot_import_text.value    = "";
        loot_form                     = { "lines": [ _newLootLine() ], "coins": [], "inherits": [], "traits": [] };
        // le champ Répertoire est pré-rempli avec le dossier AFFICHÉ
        if ( dom.loot_folder ) {
            dom.loot_folder.value = loot_current_folder === UNFILED_FOLDER_KEY ? "" : loot_current_folder;
        }
        dom.loot_save_btn.textContent   = LOOT.SAVE_TEMPLATE_LABEL;
        _renderLootInherits();
        _renderTplTraits();
        _renderLootLines();
        _renderLootCoins();
    }

    // Remplit le formulaire (popup) depuis un template — commun à l'édition
    // et au clonage
    function _fillLootFormFromTemplate( tpl ) {
        dom.loot_name.value       = tpl.name;
        dom.loot_note.value       = tpl.note || "";
        loot_form                 = { "lines": [], "coins": [], "inherits": ( tpl.inherits || [] ).slice(), "traits": ( tpl.traits || [] ).slice() };
        if ( dom.loot_folder ) {
            dom.loot_folder.value = tpl.folder || "";
        }
        // les monnaies fixes redeviennent des lignes « montant fixe »
        LOOT.COIN_KEYS.forEach( function ( ck ) {
            let v = parseInt( tpl.coins && tpl.coins[ ck ], 10 ) || 0;
            if ( v > 0 ) {
                loot_form.coins.push( { "key": ck, "amount_text": String( v ), "pct": 100 } );
            }
        } );
        // chaque ligne existante est re-parsée pour pré-remplir le tableau
        ( tpl.lines || [] ).forEach( function ( line ) {
            let text = line !== null && typeof line === "object" ? line.text : line;
            _pushParsedLine( text );
        } );
        _renderLootInherits();
        _renderTplTraits();
        _renderLootLines();
        _renderLootCoins();
    }

    // Convertit une ligne parsée (LOOT.parseLineForForm) en ligne de formulaire
    // (ou ligne monnaie / ligne legacy en dés) et la pousse dans loot_form.
    // Commun au pré-remplissage (édition/clone) et à l'import texte en bloc.
    function _pushParsedLine( text ) {
        let parsed = LOOT.parseLineForForm( text, item_lists.runes );
        if ( parsed.coin_line ) {
            let cl = parsed.coin_line;
            loot_form.coins.push( { "key": cl.key, "amount_text": cl.amount_text || "", "pct": cl.pct } );
            return "coin";
        }
        if ( !parsed.line || ( !parsed.line.item && !parsed.line.scroll_random && parsed.line.template_random === null ) ) {
            return null;
        }
        let pl = parsed.line;
        let row      = _newLootLine();
        row.pct      = pl.has_pct ? pl.pct : 100;
        row.qty_text = pl.qty_text || "";
        row.item     = pl.item;
        row.price    = pl.price || "";
        row.scroll_random = pl.scroll_random ? { "rank": pl.scroll_random.rank, "spells": ( pl.scroll_random.spells || [] ).slice() } : null;
        row.template_random = pl.template_random;
        row.bonuses  = pl.bonuses && pl.bonuses.length ? pl.bonuses : ( pl.bonus ? [ pl.bonus ] : [] );
        row.unidentified = !!pl.unidentified;
        row.alternatives = ( pl.alternatives || [] ).map( function ( a ) {
            return {
                "pct": a.pct || 100, "qty_text": a.qty_text || "", "item": a.item,
                "bonuses": a.bonuses && a.bonuses.length ? a.bonuses : ( a.bonus ? [ a.bonus ] : [] ),
                "unidentified": !!a.unidentified, "magic_touched": false,
                "price": a.price || ""
            };
        } );
        loot_form.lines.push( row );
        return "line";
    }

    //********************************************  IMPORT TEXTE EN BLOC  **************************************************//
    // Format collé dans la popup :
    //   nom: Voleur de niv 2        (ou « name: »)
    //   hérite de: Voleur, Garde    (liste de templates, séparés par des virgules)
    //   note: clé rouillée
    //   # commentaire
    //   25% 3 Dague                 <- une ligne de loot par ligne
    //   2d6 Potions de soins           (les monnaies partent automatiquement
    //   !Épée longue                   dans la section Argent)
    //   10 po
    function _parseLootImport( text ) {
        let res = { "name": null, "note": null, "inherits": [], "traits": [], "raw_lines": [] };
        String( text || "" ).split( /\r?\n/ ).forEach( function ( raw ) {
            let line = raw.trim();
            if ( !line || line.charAt( 0 ) === "#" ) {
                return;
            }
            let m = line.match( /^(?:nom|name)\s*:\s*(.+)$/i );
            if ( m ) {
                res.name = m[ 1 ].trim();
                return;
            }
            m = line.match( /^(?:hérite(?:\s+de)?|herite(?:\s+de)?)\s*:\s*(.+)$/i );
            if ( m ) {
                res.inherits = m[ 1 ].split( "," ).map( function ( s ) { return s.trim(); } ).filter( function ( s ) { return !!s; } );
                return;
            }
            m = line.match( /^traits?\s*:\s*(.+)$/i );
            if ( m ) {
                res.traits = m[ 1 ].split( "," ).map( function ( s ) { return s.trim(); } ).filter( function ( s ) { return !!s; } );
                return;
            }
            m = line.match( /^note\s*:\s*(.*)$/i );
            if ( m ) {
                res.note = m[ 1 ].trim();
                return;
            }
            res.raw_lines.push( line );
        } );
        return res;
    }

    // « Importer dans le formulaire » : remplace le contenu courant (lignes,
    // monnaies, héritages) par la configuration collée ; nom/note posés si donnés
    // Assemble le texte de configuration : en-têtes « nom: » / « hérite de: » /
    // « note: » puis une ligne par élément (line_texts déjà sérialisés).
    function _lootConfigText( name, note, inherits, traits, line_texts ) {
        let parts = [];
        if ( name ) {
            parts.push( "nom: " + name );
        }
        if ( inherits && inherits.length ) {
            parts.push( "hérite de: " + inherits.join( ", " ) );
        }
        if ( traits && traits.length ) {
            parts.push( "traits: " + traits.join( ", " ) );
        }
        if ( note ) {
            parts.push( "note: " + note );
        }
        line_texts.forEach( function ( t ) {
            if ( t ) {
                parts.push( t );
            }
        } );
        return parts.join( "\n" );
    }

    // Sérialise un template sauvegardé en texte de configuration (format du bloc
    // d'import) : les lignes puis les monnaies fixes en fin. Sert à pré-remplir
    // le textarea d'import à l'ouverture en édition / clonage et à le
    // resynchroniser après un « Enregistrer » sans quitter.
    function _lootTemplateToText( tpl ) {
        let line_texts = [];
        ( tpl.lines || [] ).forEach( function ( l ) {
            line_texts.push( l !== null && typeof l === "object" ? l.text : l );
        } );
        LOOT.COIN_KEYS.forEach( function ( ck ) {
            let v = parseInt( tpl.coins && tpl.coins[ ck ], 10 ) || 0;
            if ( v > 0 ) {
                line_texts.push( v + " " + ck );
            }
        } );
        return _lootConfigText( tpl.name, tpl.note, tpl.inherits, tpl.traits, line_texts );
    }

    // « MAJ depuis le formulaire » : resynchronise le textarea d'import depuis
    // l'état COURANT du formulaire (tableau + monnaies + nom/note/héritages).
    function refreshLootImportText() {
        let ta = dom.loot_import_text;
        if ( !ta ) {
            return;
        }
        let line_texts = [];
        loot_form.lines.forEach( function ( l ) {
            line_texts.push( _lineText( l ) );
        } );
        loot_form.coins.forEach( function ( c ) {
            if ( c.amount_text && c.amount_text.trim() ) {
                line_texts.push( LOOT.buildCoinText( c ).trim() );
            }
        } );
        ta.value = _lootConfigText( dom.loot_name.value.trim(), dom.loot_note.value.trim(), loot_form.inherits, loot_form.traits, line_texts );
        _lootFeedback( "Textarea mis à jour depuis le formulaire.", "ok" );
    }

    function importLootText() {
        let ta   = dom.loot_import_text;
        let text = ta ? ta.value : "";
        let res  = _parseLootImport( text );
        if ( !res.raw_lines.length && res.name === null && res.note === null && !res.inherits.length && !res.traits.length ) {
            _lootFeedback( "Rien à importer (collez une configuration texte).", "error" );
            return;
        }
        if ( res.name !== null ) {
            dom.loot_name.value = res.name;
        }
        if ( res.note !== null ) {
            dom.loot_note.value = res.note;
        }
        loot_form.lines     = [];
        loot_form.coins     = [];
        loot_form.inherits  = res.inherits.slice();
        loot_form.traits    = res.traits.slice();
        let errors = [];
        res.raw_lines.forEach( function ( line ) {
            if ( !_pushParsedLine( line ) ) {
                errors.push( line );
            }
        } );
        _renderLootInherits();
        _renderTplTraits();
        _renderLootLines();
        _renderLootCoins();
        // le textarea CONSERVE son texte : c'est un éditeur persistant (on
        // modifie le texte puis on ré-importe, ou on clique « MAJ depuis le
        // formulaire » pour le resynchroniser depuis le tableau)
        let unknown = res.inherits.filter( function ( n ) {
            return !loot_templates.some( function ( t ) { return t.name === n; } );
        } );
        let msg = "Importé : " + loot_form.lines.length + " ligne(s), " + loot_form.coins.length + " monnaie(s)"
            + ( loot_form.traits.length ? ", " + loot_form.traits.length + " trait(s)" : "" )
            + ( res.inherits.length ? ", hérite de " + res.inherits.join( ", " ) : "" )
            + ( errors.length ? " — " + errors.length + " ligne(s) ignorée(s) : " + errors.join( " | " ) : "" )
            + ( unknown.length ? " — template(s) inconnu(s) : " + unknown.join( ", " ) : "" );
        _lootFeedback( msg, errors.length || unknown.length ? "error" : "ok" );
    }

    function _showLootPopup( show ) {
        if ( dom.loot_tpl_popup ) {
            dom.loot_tpl_popup.style.display = show ? "flex" : "none";
        }
    }

    // « + Nouveau template » : formulaire vierge dans la popup
    function openLootTemplatePopup() {
        _resetLootForm();
        _lootFeedback( "", "" );
        _showLootPopup( true );
    }
    // fermeture de la popup par « Annuler » = abandon de l'édition en cours
    // (la popup ne se ferme QUE par Enregistrer ou Annuler — pas de clic sur
    // le fond ni Échap)
    function closeLootTemplatePopup() {
        _resetLootForm();
        _lootFeedback( "", "" );
        _showLootPopup( false );
    }

    function editLootTemplate( index ) {
        let tpl = loot_templates[ index ];
        if ( !tpl ) {
            return;
        }
        editing_loot = index;
        _fillLootFormFromTemplate( tpl );
        dom.loot_import_text.value    = _lootTemplateToText( tpl );
        dom.loot_save_btn.textContent = LOOT.EDIT_TEMPLATE_LABEL;
        dom.loot_feedback.textContent = "";
        _showLootPopup( true );
    }

    // « Cloner » : copie profonde du template, ouverte dans la popup en mode
    // CRÉATION (rien n'est persisté tant que l'utilisateur n'enregistre pas)
    function cloneLootTemplate( index ) {
        let tpl = loot_templates[ index ];
        if ( !tpl ) {
            return;
        }
        let copy = JSON.parse( JSON.stringify( tpl ) );
        copy.name = ( tpl.name || "template" ) + " (copie)";
        editing_loot = null;
        _fillLootFormFromTemplate( copy );
        dom.loot_import_text.value    = _lootTemplateToText( copy );
        dom.loot_save_btn.textContent = LOOT.SAVE_TEMPLATE_LABEL;
        _lootFeedback( "Clone de « " + tpl.name + " » — modifiez et enregistrez pour créer la copie.", "" );
        _showLootPopup( true );
    }

    function cancelLootTemplateEdit() {
        closeLootTemplatePopup();
    }

    function removeLootTemplate( index ) {
        if ( !loot_templates[ index ] ) {
            return;
        }
        loot_templates.splice( index, 1 );
        // les cases cochées suivent le décalage des index après le retrait
        let shifted = {};
        for ( let k in checked_loot ) {
            let i = parseInt( k, 10 );
            shifted[ i > index ? i - 1 : i ] = checked_loot[ k ];
        }
        checked_loot = shifted;
        if ( editing_loot === index ) {
            _resetLootForm();
        }
        else if ( editing_loot !== null && editing_loot > index ) {
            editing_loot--;
        }
        _pushLootTemplates().then( function () {
            _renderLootTemplates();
            _renderLootInherits();
        } ).catch( function ( err ) {
            _lootError( err, "Écriture refusée" );
        } );
    }

    // Réordonne deux templates : échange de positions dans le tableau
    // sauvegardé, écrit immédiatement comme la suppression. Appelé par les
    // flèches de la liste en ordre manuel — from/to sont les index ORIGINAUX
    // dans loot_templates (voisins dans la liste AFFICHÉE, filtre compris) ;
    // le template en cours d'édition suit son déplacement (flèches validées
    // par l'utilisateur sur maquette)
    function moveLootTemplate( from_index, to_index ) {
        if ( from_index === to_index || !loot_templates[ from_index ] || !loot_templates[ to_index ] ) {
            return;
        }
        let swapped = loot_templates[ from_index ];
        loot_templates[ from_index ] = loot_templates[ to_index ];
        loot_templates[ to_index ]   = swapped;
        let checked_from = !!checked_loot[ from_index ];
        let checked_to   = !!checked_loot[ to_index ];
        if ( checked_to ) {
            checked_loot[ from_index ] = true;
        } else {
            delete checked_loot[ from_index ];
        }
        if ( checked_from ) {
            checked_loot[ to_index ] = true;
        } else {
            delete checked_loot[ to_index ];
        }
        if ( editing_loot === from_index ) {
            editing_loot = to_index;
        } else if ( editing_loot === to_index ) {
            editing_loot = from_index;
        }
        _pushLootTemplates().then( function () {
            _renderLootTemplates();
            _renderLootInherits();
        } ).catch( function ( err ) {
            _lootError( err, "Écriture refusée" );
        } );
    }

    // La liste affichée = templates du répertoire courant (lui + descendants)
    // filtrés (nom / contenu / note, insensible à la casse) dans l'ordre du
    // tableau (ordre manuel, défaut) ou triés par nom. Les actions gardent
    // l'index ORIGINAL dans loot_templates (édition, clone, suppression,
    // déplacement…)
    function _visibleLootIndexes() {
        let q = loot_tpl_filter.trim().toLowerCase();
        let idxs = [];
        loot_templates.forEach( function ( tpl, i ) {
            if ( !_folderMatches( tpl.folder, loot_current_folder ) ) {
                return;
            }
            if ( q ) {
                let syntax = ( tpl.lines || [] ).map( function ( l ) { return ( l !== null && typeof l === "object" ? l.text : l ) || ""; } ).join( " " );
                let hay    = ( tpl.name + " " + syntax + " " + ( tpl.note || "" ) + " " + ( tpl.inherits || [] ).join( " " ) ).toLowerCase();
                if ( hay.indexOf( q ) === -1 ) {
                    return;
                }
            }
            idxs.push( i );
        } );
        if ( loot_tpl_sort !== "manual" ) {
            idxs.sort( function ( a, b ) {
                let na = ( loot_templates[ a ].name || "" ).toLowerCase();
                let nb = ( loot_templates[ b ].name || "" ).toLowerCase();
                let cmp = na < nb ? -1 : ( na > nb ? 1 : 0 );
                return loot_tpl_sort === "name-desc" ? -cmp : cmp;
            } );
        }
        return idxs;
    }

    function onLootTplFilter( input ) {
        loot_tpl_filter = input.value || "";
        _renderLootTemplates();
    }
    function onLootTplSort( sel ) {
        loot_tpl_sort = sel.value || "manual";
        _renderLootTemplates();
    }

    function _renderLootTemplates() {
        _renderFolderTree( "loot" );
        dom.loot_count.textContent = loot_templates.length;
        if ( dom.loot_tpl_title ) {
            dom.loot_tpl_title.textContent = loot_current_folder === UNFILED_FOLDER_KEY ? "Templates sans répertoire" : ( loot_current_folder ? "Templates dans « " + loot_current_folder + " »" : "Templates enregistrés" );
        }
        let idxs = _visibleLootIndexes();
        dom.loot_empty.hidden      = idxs.length > 0;
        let manual = loot_tpl_sort === "manual";
        let rows = "";
        idxs.forEach( function ( i, p ) {
            let tpl = loot_templates[ i ];
            let syntax = ( tpl.lines || [] ).map( function ( l ) { return l !== null && typeof l === "object" ? l.text : l; } ).join( "  ·  " );
            let badges = ( tpl.lines || [] ).map( function ( l ) { return _esc( LOOT.lineBadge( l !== null && typeof l === "object" ? l.text : l ) ); } ).join( " · " ) || "rien";
            let coins  = LOOT.formatCoinsMap( tpl.coins );
            let inherits_badge = ( tpl.inherits && tpl.inherits.length ) ? " + hérite de " + _esc( tpl.inherits.join( ", " ) ) : "";
            // Flèches : actives seulement en ordre manuel, grisées aux bornes
            // de la liste AFFICHÉE (filtre compris) ; en tri par nom elles
            // sont grisées avec une infobulle explicative. La cible est
            // l'index original du voisin affiché (échange de positions)
            let move_hint     = manual ? "" : " (disponible en ordre manuel)";
            let up_target     = p > 0 ? idxs[ p - 1 ] : i;
            let down_target   = p < idxs.length - 1 ? idxs[ p + 1 ] : i;
            let up_disabled   = !manual || p === 0;
            let down_disabled = !manual || p === idxs.length - 1;
            rows += "<div class=\"loot-tpl-row\">"
                + "<div class=\"loot-tpl-head\">"
                + "<input type=\"checkbox\" class=\"loot-tpl-check\" data-loot-index=\"" + i + "\" title=\"Sélectionner pour un déplacement groupé\"" + ( checked_loot[ i ] ? " checked" : "" ) + " onchange=\"ADMIN.Main.onLootTplCheck(this)\">"
                + "<b>" + _esc( tpl.name ) + "</b>"
                + ( tpl.folder ? "<span class=\"loot-tpl-folder-chip\" title=\"Répertoire : " + _escAttr( tpl.folder ) + "\">📁 " + _esc( tpl.folder ) + "</span>" : "" )
                + "<button class=\"btn btn-ghost loot-tpl-move\" title=\"Monter le template" + move_hint + "\" onclick=\"ADMIN.Main.moveLootTemplate(" + i + ", " + up_target + ")\"" + ( up_disabled ? " disabled" : "" ) + ">↑</button>"
                + "<button class=\"btn btn-ghost loot-tpl-move\" title=\"Descendre le template" + move_hint + "\" onclick=\"ADMIN.Main.moveLootTemplate(" + i + ", " + down_target + ")\"" + ( down_disabled ? " disabled" : "" ) + ">↓</button>"
                + "<button class=\"btn btn-ghost loot-tpl-clone\" title=\"Dupliquer ce template (ouvre le formulaire pré-rempli avec une copie)\" onclick=\"ADMIN.Main.cloneLootTemplate(" + i + ")\">Cloner</button>"
                + "<button class=\"btn btn-ghost loot-tpl-edit\" onclick=\"ADMIN.Main.editLootTemplate(" + i + ")\">Éditer</button>"
                + "<button class=\"btn btn-ghost loot-tpl-folder\" title=\"Déplacer vers un répertoire\" onclick=\"ADMIN.Main.openFolderPicker('loot', " + i + ")\">📂</button>"
                + "<button class=\"btn btn-ghost loot-tpl-remove\" title=\"Supprimer le template\" onclick=\"ADMIN.Main.removeLootTemplate(" + i + ")\">×</button>"
                + "</div>"
                + "<div class=\"loot-tpl-preview\" title=\"" + _escAttr( syntax ) + "\">" + badges + " — " + _esc( coins ) + inherits_badge + ( tpl.note ? " — " + _esc( tpl.note ) : "" ) + "</div>"
                + "</div>";
        } );
        dom.loot_list.innerHTML = rows;
        _renderLootMoveBtn();
        _renderLootFolderDatalist();
        _fillDraftTplSelect();
    }

    function _renderLootFolderDatalist() {
        if ( !dom.loot_folder_datalist ) {
            return;
        }
        dom.loot_folder_datalist.innerHTML = _folderPathsOf( loot_templates ).map( function ( p ) {
            return "<option value=\"" + _escAttr( p ) + "\"></option>";
        } ).join( "" );
    }

    function onLootTplCheck( el ) {
        let index = parseInt( el.getAttribute( "data-loot-index" ), 10 );
        if ( el.checked ) {
            checked_loot[ index ] = true;
        } else {
            delete checked_loot[ index ];
        }
        _renderLootMoveBtn();
    }

    function _renderLootMoveBtn() {
        if ( !dom.loot_move_btn ) {
            return;
        }
        let nb = 0;
        for ( let k in checked_loot ) {
            if ( checked_loot[ k ] && loot_templates[ parseInt( k, 10 ) ] ) {
                nb++;
            }
        }
        dom.loot_move_btn.disabled    = nb === 0;
        dom.loot_move_btn.textContent = "📂 Déplacer les cochés (" + nb + ") vers…";
        if ( dom.loot_uncheck_btn ) {
            dom.loot_uncheck_btn.disabled    = nb === 0;
            dom.loot_uncheck_btn.textContent = "Tout décocher (" + nb + ")";
        }
    }

    // « Tout décocher » : vide la sélection des notes (cases + boutons suivis
    // par le re-rendu)
    function uncheckAllPreps() {
        checked_preps = {};
        _renderPreps();
    }

    // « Tout décocher » côté templates de loot
    function uncheckAllLoot() {
        checked_loot = {};
        _renderLootTemplates();
    }

    //********************************************  ENVOI DU LOOT  **************************************************//
    function _lootJournal( result, ok_count, failed_list ) {
        let entry       = document.createElement( "div" );
        entry.className = "journal-entry loot-journal-entry";
        let targets     = ok_count + " OK";
        if ( failed_list.length ) {
            targets += ' — <span class="failed">' + failed_list.length + " refusé" + ( failed_list.length > 1 ? "s" : "" ) + " : " + _esc( failed_list.join( ", " ) ) + "</span>";
        }
        let rolls_html  = "";
        result.rolls.forEach( function ( r ) {
            rolls_html += "<div class=\"loot-journal-roll\">" + _esc( r ) + "</div>";
        } );
        if ( !result.rolls.length ) {
            rolls_html = "<div class=\"loot-journal-roll\">rien à tirer</div>";
        }
        entry.innerHTML = "<span class=\"journal-date\">" + _fmtDate( new Date() ) + "</span>"
            + "<span class=\"journal-note\">🎒 " + _esc( result.name ) + "</span>"
            + "<span class=\"loot-journal-detail\">" + rolls_html + "</span>"
            + "<span class=\"journal-targets\">→ " + targets + " — loot ajouté dans l’onglet Notes</span>";
        let empty = dom.loot_journal.querySelector( ".journal-empty" );
        if ( empty ) {
            empty.remove();
        }
        dom.loot_journal.appendChild( entry );
    }

    //********************************************  IDENTIFICATION (« À identifier »)  **************************************************//
    // The uuid of a save-side stuff entry : kind__value, plus __<serial> for
    // a DISTINCT duplicate (matches CHARACTER.Stuff.getUUID — a non-stackable
    // item exists as several entries, 2026-12-16)
    function stuffUUIDOfSave( st ) {
        return st.kind + "__" + st.value + ( st.serial === null || st.serial === undefined || st.serial === "" ? "" : "__" + st.serial );
    }

    // Pending identify requests (collection identify_requests, status pending) :
    // « Révéler » clears the unidentified marker in the character save (the real
    // object reappears on the player side at the next reload) and drops the request.
    function renderIdentifyRequests( manual ) {

        if ( !dom.identify_list ) {

            return;
        }
        if ( !REMOTE.Save.ready ) {

            dom.identify_list.innerHTML = "<div class=\"journal-empty\">Connectez-vous pour voir les demandes.</div>";
            return;
        }
        REMOTE.Save.db.collection( REMOTE.Save.IDENTIFY_COLLECTION || "identify_requests" ).get().then( function ( snap ) {

            let rows = [];
            snap.forEach( function ( d ) {

                let data = d.data();
                if ( data.status === "pending" || !data.status ) {

                    rows.push( { "id": d.id, "data": data } );
                }
            } );
            rows.sort( function ( a, b ) {

                return ( b.data.createdAt && b.data.createdAt.toMillis ? b.data.createdAt.toMillis() : 0 )
                     - ( a.data.createdAt && a.data.createdAt.toMillis ? a.data.createdAt.toMillis() : 0 );
            } );
            // Le vrai nom de l'objet (avec ses runes) est lu dans le save du
            // personnage : c'est la liste des runes que le MJ peut révéler
            return Promise.all( rows.map( function ( row ) {

                return REMOTE.Save.db.collection( REMOTE.Save.COLLECTION ).doc( row.data.character ).get().then( function ( char_snap ) {

                    row.parts    = [];
                    row.revealed = [];
                    if ( char_snap.exists ) {

                        let doc_data = char_snap.data();
                        // Source de vérité des révélations : identify_reveals, champ
                        // hors « save » que le 💾 du joueur n'écrase jamais (un save
                        // local poussé sans 🔄 ferait sinon perdre les runes révélées)
                        let reveals  = doc_data.identify_reveals || {};
                        if ( Array.isArray( reveals[ row.data.stuff_uuid ] ) ) {

                            row.revealed = reveals[ row.data.stuff_uuid ];
                        }
                        let save = doc_data.save || {};
                        ( save.stuffs || [] ).forEach( function ( st ) {

                            if ( stuffUUIDOfSave( st ) === row.data.stuff_uuid ) {

                                let m = String( st.value || "" ).match( /^(.+) \(([^()]+)\)$/ );
                                if ( m ) {

                                    // la 1re case est l'objet lui-même (son nom),
                                    // puis une case par rune du vrai nom
                                    row.parts = [ m[ 1 ] ].concat( m[ 2 ].split( ", " ) );
                                }
                                else if ( st.value ) {

                                    // nom sans runes : l'objet lui-même est la seule case
                                    row.parts = [ String( st.value ) ];
                                }
                                // fallback : vieux documents sans identify_reveals
                                if ( !row.revealed.length && Array.isArray( st.revealed_parts ) ) {

                                    row.revealed = st.revealed_parts;
                                }
                            }
                        } );
                    }
                    return row;
                } ).catch( function () {

                    row.parts = [];
                    return row;
                } );
            } ) ).then( function () {

                dom.identify_list.innerHTML = "";
                if ( !rows.length ) {

                    dom.identify_list.innerHTML = "<div class=\"journal-empty\">Aucune demande en attente.</div>";
                }
                else {
                    rows.forEach( function ( row ) {

                        _renderIdentifyRow( row );
                    } );
                }
                // Relu manuel (bouton 🔄 du panneau) : le feedback compte les demandes
                if ( manual && dom.identify_feedback ) {

                    dom.identify_feedback.className = "feedback";
                    dom.identify_feedback.textContent = rows.length
                        ? rows.length + ( rows.length > 1 ? " demandes en attente." : " demande en attente." )
                        : "Aucune demande en attente (relecture faite).";
                }
            } );
        } ).catch( function () {

            dom.identify_list.innerHTML = "<div class=\"journal-empty\">Lecture refusée (règles Firestore ?).</div>";
        } );
    }

    function _renderIdentifyRow( row ) {

        let req   = row.data;
        let line  = document.createElement( "div" );
        line.className = "identify-row";
        line.setAttribute( "data-req-id", row.id );
        let label = document.createElement( "span" );
        label.className   = "identify-row-label";
        label.textContent = ( req.character_name || req.character ) + " — " + ( req.item || "" )
            + ( req.tradition_label ? " — " + req.tradition_label : "" )
            + ( req.skill_label ? " → " + req.skill_label : "" )
            + ( req.rank ? " (" + req.rank + ")" : "" );
        line.appendChild( label );
        // Révélation partielle : une case par rune du vrai nom de l'objet
        if ( row.parts.length ) {

            let parts = document.createElement( "div" );
            parts.className = "identify-parts";
            row.parts.forEach( function ( p, part_index ) {

                let lab = document.createElement( "label" );
                lab.className = "identify-part" + ( part_index === 0 ? " identify-part--object" : "" );
                let cb = document.createElement( "input" );
                cb.type      = "checkbox";
                cb.className = "identify-part-check";
                cb.setAttribute( "data-part", p );
                // déjà révélée par une demande précédente : cochée et verrouillée
                if ( ( row.revealed || [] ).indexOf( p ) !== -1 ) {

                    cb.checked  = true;
                    cb.disabled = true;
                    cb.title    = "Déjà révélé (révélation partielle précédente)";
                    lab.classList.add( "already-revealed" );
                    lab.title = "Déjà révélé côté joueur";
                }
                lab.appendChild( cb );
                // la 1re case = l'objet lui-même, les suivantes = les runes
                lab.appendChild( document.createTextNode( part_index === 0 ? " Objet : " + p : " " + p ) );
                parts.appendChild( lab );
            } );
            line.appendChild( parts );
            let sel_btn = document.createElement( "button" );
            sel_btn.className   = "btn";
            sel_btn.textContent = "Révéler la sélection";
            sel_btn.title       = "Ne révéler que les runes cochées (le reste reste « À identifier » côté joueur)";
            sel_btn.onclick     = function () { revealIdentify( row.id, "parts" ); };
            line.appendChild( sel_btn );
        }
        let all_btn = document.createElement( "button" );
        all_btn.className   = "btn";
        all_btn.textContent = "Révéler tout";
        all_btn.title       = "Révéler l'objet entier (nom complet, la puce « À identifier » disparaît)";
        all_btn.onclick     = function () { revealIdentify( row.id, "all" ); };
        line.appendChild( all_btn );
        let fail = document.createElement( "button" );
        fail.className   = "btn btn-ghost";
        fail.textContent = "Échec";
        fail.title       = "Test raté : supprimer la demande sans rien révéler";
        fail.onclick     = function () { failIdentify( row.id ); };
        line.appendChild( fail );
        dom.identify_list.appendChild( line );
    }

    // mode "all" : unidentified=false (nom complet) ; mode "parts" : seules les
    // runes cochées passent dans revealed_parts, l'objet reste « À identifier »
    // pour le reste (le joueur peut redemander). Sélection complète = "all".
    // Bouton 🔄 du panneau Identification : relire les demandes sans changer d'onglet
    function refreshIdentify() {

        renderIdentifyRequests( true );
    }

    // Pousse une note from_server dans save.notes du personnage (dédup par
    // category__title, comme l'event commun) : c'est le canal des
    // communications MJ → joueur, affiché dans l'onglet Notifications
    function _pushServerNoteToSave( save, note ) {

        save.notes = save.notes || [];
        let key      = note.category + "__" + note.title;
        for ( let k = 0, _size_k = save.notes.length; k < _size_k; k++ ) {

            if ( ( save.notes[ k ].category + "__" + save.notes[ k ].title ) === key ) {

                save.notes[ k ] = note;
                return;
            }
        }
        save.notes.push( note );
    }

    function revealIdentify( req_id, mode ) {

        REMOTE.Save.db.collection( REMOTE.Save.IDENTIFY_COLLECTION || "identify_requests" ).doc( req_id ).get().then( function ( req_snap ) {

            if ( !req_snap.exists ) {

                renderIdentifyRequests();
                return;
            }
            let req = req_snap.data();
            let ref = REMOTE.Save.db.collection( REMOTE.Save.COLLECTION ).doc( req.character );
            return ref.get().then( function ( snap ) {

                if ( !snap.exists ) {

                    throw { "code": "not-found" };
                }
                let data  = snap.data();
                let save  = data.save || {};
                // identify_reveals : historique des runes révélées par le MJ, champ
                // hors « save » (un 💾 du joueur sans 🔄 ne l'écrase pas)
                let reveals = data.identify_reveals || {};
                let found = false;
                let answer_parts = null;
                ( save.stuffs || [] ).forEach( function ( st ) {

                    if ( stuffUUIDOfSave( st ) === req.stuff_uuid ) {

                        found = true;
                        // la demande est répondue : plus d'attente côté joueur
                        st.identify_pending = false;
                        let m   = String( st.value || "" ).match( /^(.+) \(([^()]+)\)$/ );
                        // « tout » = l'objet lui-même + toutes ses runes
                        let all = m ? [ m[ 1 ] ].concat( m[ 2 ].split( ", " ) ) : [ String( st.value || "" ) ];
                        if ( mode === "parts" ) {

                            let row   = dom.identify_list.querySelector( ".identify-row[data-req-id='" + req_id + "']" );
                            let parts = [];
                            if ( row ) {

                                row.querySelectorAll( ".identify-part-check:checked" ).forEach( function ( cb ) {

                                    parts.push( cb.getAttribute( "data-part" ) );
                                } );
                            }
                            // UNION avec les runes déjà révélées : une nouvelle
                            // révélation partielle ne doit rien écraser
                            let merged = Array.isArray( st.revealed_parts ) ? st.revealed_parts.slice() : [];
                            parts.forEach( function ( p ) {

                                if ( merged.indexOf( p ) === -1 ) {

                                    merged.push( p );
                                }
                            } );
                            st.revealed_parts = merged;
                            reveals[ req.stuff_uuid ] = merged;
                            answer_parts = merged;
                            // Sélection complète = révélation totale
                            st.unidentified = st.revealed_parts.length < all.length;
                        }
                        else {

                            st.unidentified    = false;
                            st.revealed_parts = [];
                            reveals[ req.stuff_uuid ] = all;
                            answer_parts = all;
                        }
                    }
                } );
                if ( !found ) {

                    throw { "code": "stuff-not-found" };
                }
                // Toute réponse du MJ passe par les notifications du joueur :
                // une note from_server dans save.notes (même canal que l'Échec),
                // visible dans son onglet Notifications au prochain 🔄
                let note = mode === "parts"
                    ? {
                        "category"   : "Identification",
                        "title"      : "Révélation partielle — « " + ( req.item || "objet" ) + " »",
                        "text"       : "Révélé : " + ( answer_parts || [] ).join( ", " ) + ". Le reste reste « À identifier » (une nouvelle demande est possible).",
                        "from_server": true
                    }
                    : {
                        "category"   : "Identification",
                        "title"      : "Révélé — « " + ( req.item || "objet" ) + " »",
                        "text"       : "Identification complète de « " + ( req.item || "objet" ) + " » : nom et propriétés révélés, la puce « À identifier » disparaît.",
                        "from_server": true
                    };
                _pushServerNoteToSave( save, note );
                return ref.update( { "save": save, "identify_reveals": reveals, "updatedAt": firebase.firestore.FieldValue.serverTimestamp() } ).then( function () {

                    return REMOTE.Save.db.collection( REMOTE.Save.IDENTIFY_COLLECTION || "identify_requests" ).doc( req_id ).delete();
                } ).then( function () {

                    dom.identify_feedback.className   = "feedback";
                    dom.identify_feedback.textContent = ( mode === "parts" ? "Révélé en partie" : "Révélé" ) + " : « " + req.item + " » pour " + ( req.character_name || req.character ) + ".";
                    renderIdentifyRequests();
                } );
            } );
        } ).catch( function ( err ) {

            dom.identify_feedback.className   = "feedback error";
            dom.identify_feedback.textContent = "Révélation impossible (" + ( err && err.code ? err.code : "erreur" ) + ").";
        } );
    }

    function failIdentify( req_id ) {
        let col = REMOTE.Save.db.collection( REMOTE.Save.IDENTIFY_COLLECTION || "identify_requests" );
        col.doc( req_id ).get().then( function ( req_snap ) {
            let req = req_snap.exists ? req_snap.data() : null;
            return col.doc( req_id ).delete().then( function () {
                // Le joueur apprend l'échec par une note from_server dans
                // save.notes (même canal que l'event commun) : visible dans son
                // onglet Notifications au prochain 🔄 / rechargement
                if ( !req || !req.character ) {
                    return null;
                }
                let ref = REMOTE.Save.db.collection( REMOTE.Save.COLLECTION ).doc( req.character );
                return ref.get().then( function ( snap ) {
                    if ( !snap.exists ) {
                        return null;
                    }
                    let data = snap.data();
                    let save = data.save || {};
                    // la demande est soldée (échec) : plus d'attente côté joueur
                    ( save.stuffs || [] ).forEach( function ( st ) {
                        if ( stuffUUIDOfSave( st ) === req.stuff_uuid ) {
                            st.identify_pending = false;
                        }
                    } );
                    _pushServerNoteToSave( save, {
                        "category"   : "Identification",
                        "title"      : "Échec — « " + ( req.item || "objet" ) + " »",
                        "text"       : "Test d'identification raté : rien n'a été révélé, l'objet reste « À identifier » (une nouvelle demande est possible).",
                        "from_server": true
                    } );
                    return ref.update( { "save": save, "updatedAt": firebase.firestore.FieldValue.serverTimestamp() } );
                } );
            } );
        } ).then( function () {
            dom.identify_feedback.className   = "feedback";
            dom.identify_feedback.textContent = "Test raté — demande supprimée, rien révélé (le joueur voit un avis « Échec » dans ses notifications).";
            renderIdentifyRequests();
        } ).catch( function ( err ) {
            dom.identify_feedback.className   = "feedback error";
            dom.identify_feedback.textContent = "Suppression impossible (" + ( err && err.code ? err.code : "erreur" ) + ").";
        } );
    }
    //********************************************  TIRAGES ANTICIPÉS (LOTS DE LOOT)  **************************************************//
    // Lots de loot tirés AVANT le combat (le MJ voit le résultat et applique les
    // bonus), puis envoyés tels quels après la mort des PNJ. Stockés dans
    // admin_loot_drafts/{uid} (un doc par compte, champ items) : un lot =
    // { name, template_name, createdAt, entries: [ { entry, sent_to, sent_at } ] }
    // où entry = LOOT.buildLootEntry (uuid + lignes + monnaies + détail des jets).
    // L'envoi pousse l'entry telle quelle dans save.loot des destinataires + doc
    // loot_claims (JAMAIS de re-tirage) ; un tirage envoyé reste marqué « envoyé ».
    // Destinataires = la sélection commune (panneau latéral de gauche, partagé
    // par tous les onglets) : un bouton « drop N » par tirage, qui se transforme
    // en « loot <id> » une fois le tirage envoyé.
    function _draftsRef() {
        return REMOTE.Save.db.collection( "admin_loot_drafts" ).doc( REMOTE.Save.user.uid );
    }

    function _draftsFeedback( text, cls ) {
        dom.draft_feedback.className   = "feedback " + ( cls || "" );
        dom.draft_feedback.textContent = text;
    }

    function _draftsError( err, action ) {
        let code = err && err.code ? err.code : String( err );
        _draftsFeedback( action + " : " + code + ( code === "permission-denied" ? " — extrait de règle à coller ci-dessous" : "" ), "error" );
        if ( code === "permission-denied" ) {
            _showCollectionRuleHint( dom.drafts_rule_hint, "admin_loot_drafts" );
        }
    }

    function loadDrafts() {
        if ( !REMOTE.Save.ready || !REMOTE.Save.user ) {
            drafts = [];
            _renderDrafts();
            return;
        }
        _draftsRef().get().then( function ( snap ) {
            let data = snap.exists ? snap.data() : null;
            drafts   = data && data.items ? data.items : [];
            if ( dom.drafts_rule_hint ) {
                dom.drafts_rule_hint.hidden = true;
            }
            _renderDrafts();
        } ).catch( function ( err ) {
            _draftsError( err, "Lecture des lots refusée" );
        } );
    }

    function _pushDrafts() {
        return _draftsRef().set( {
            "owner"    : REMOTE.Save.user.uid,
            "items"    : drafts,
            "updatedAt": firebase.firestore.FieldValue.serverTimestamp()
        } );
    }

    // Liste des traits du lot : un chip par trait ajouté (texte libre),
    // retirable par sa croix. Le « + Ajouter un trait » ouvre la popup.
    function _renderDraftTraits() {
        if ( !dom.draft_traits ) {
            return;
        }
        dom.draft_traits.innerHTML = draft_traits.map( function ( t ) {
            return "<span class=\"loot-trait-chip\" data-trait=\"" + _esc( t ) + "\">" + _esc( t )
                + "<button type=\"button\" class=\"loot-trait-remove\" title=\"Retirer ce trait\""
                + " onclick=\"ADMIN.Main.removeDraftTrait(this)\">×</button></span>";
        } ).join( "" );
    }
    function openDraftTraitPopup() {
        if ( dom.draft_trait_popup ) {
            dom.draft_trait_popup.style.display = "flex";
        }
        if ( dom.draft_trait_input ) {
            dom.draft_trait_input.value = "";
            dom.draft_trait_input.focus();
        }
    }
    function closeDraftTraitPopup() {
        if ( dom.draft_trait_popup ) {
            dom.draft_trait_popup.style.display = "none";
        }
    }
    // « Ajouter » de la popup : le texte saisi devient un trait du lot
    function commitDraftTrait() {
        let v = dom.draft_trait_input ? dom.draft_trait_input.value.trim() : "";
        if ( v && draft_traits.indexOf( v ) === -1 ) {
            draft_traits.push( v );
            _renderDraftTraits();
        }
        closeDraftTraitPopup();
    }
    // croix d'un chip : la valeur est lue du data-trait (jamais inline —
    // les traits sont du texte libre, apostrophes comprises)
    function removeDraftTrait( btn ) {
        let chip = btn.closest( ".loot-trait-chip" );
        let v    = chip ? chip.getAttribute( "data-trait" ) : null;
        let i    = draft_traits.indexOf( v );
        if ( i !== -1 ) {
            draft_traits.splice( i, 1 );
            _renderDraftTraits();
        }
    }

    // Traits du TEMPLATE (loot_form.traits) : posés dans la popup du
    // formulaire, sauvegardés avec le template, appliqués à tout lot généré
    // depuis lui (union avec les traits posés au tirage — Round 145)
    function _renderTplTraits() {
        if ( !dom.loot_tpl_traits ) {
            return;
        }
        dom.loot_tpl_traits.innerHTML = loot_form.traits.map( function ( t ) {
            return "<span class=\"loot-trait-chip\" data-trait=\"" + _esc( t ) + "\">" + _esc( t )
                + "<button type=\"button\" class=\"loot-trait-remove\" title=\"Retirer ce trait\""
                + " onclick=\"ADMIN.Main.removeTplTrait(this)\">×</button></span>";
        } ).join( "" );
    }
    function openTplTraitPopup() {
        if ( dom.loot_tpl_trait_popup ) {
            dom.loot_tpl_trait_popup.style.display = "flex";
        }
        if ( dom.loot_tpl_trait_input ) {
            dom.loot_tpl_trait_input.value = "";
            dom.loot_tpl_trait_input.focus();
        }
    }
    function closeTplTraitPopup() {
        if ( dom.loot_tpl_trait_popup ) {
            dom.loot_tpl_trait_popup.style.display = "none";
        }
    }
    function commitTplTrait() {
        let v = dom.loot_tpl_trait_input ? dom.loot_tpl_trait_input.value.trim() : "";
        if ( v && loot_form.traits.indexOf( v ) === -1 ) {
            loot_form.traits.push( v );
            _renderTplTraits();
        }
        closeTplTraitPopup();
    }
    function removeTplTrait( btn ) {
        let chip = btn.closest( ".loot-trait-chip" );
        let v    = chip ? chip.getAttribute( "data-trait" ) : null;
        let i    = v ? loot_form.traits.indexOf( v ) : -1;
        if ( i !== -1 ) {
            loot_form.traits.splice( i, 1 );
            _renderTplTraits();
        }
    }

    function _fillDraftTplSelect() {
        let options = "<option value=\"\">— choisir un template —</option>";
        loot_templates.forEach( function ( tpl, i ) {
            options += "<option value=\"" + i + "\">" + _esc( tpl.name ) + "</option>";
        } );
        dom.draft_tpl.innerHTML = options;
    }

    function generateDraft() {
        if ( !REMOTE.Save.ready || !REMOTE.Save.user ) {
            _draftsFeedback( "Non connecté — connectez-vous d'abord (panneau 🔑).", "error" );
            return;
        }
        let tpl = loot_templates[ parseInt( dom.draft_tpl.value, 10 ) ];
        if ( !tpl ) {
            _draftsFeedback( "Choisissez un template.", "error" );
            return;
        }
        let n = parseInt( dom.draft_count.value, 10 );
        if ( isNaN( n ) || n < 1 ) {
            n = 1;
        }
        n = Math.min( 20, n );
        let name = dom.draft_name.value.trim() || tpl.name;
        let comment = dom.draft_comment ? dom.draft_comment.value.trim() : "";
        // Template RÉSOLU une fois (héritages cumulés) : ses traits UNION
        // ceux posés au tirage s'appliquent à tout le lot (Round 145)
        let resolved = LOOT.resolveTemplate( tpl, loot_templates );
        let traits   = LOOT.unionTraits( resolved.traits, draft_traits );
        // Le tirage est fait ICI, à la génération : chaque tirage est figé (buildLootEntry)
        let entries = [];
        for ( let u = 0; u < n; u++ ) {
            let result = LOOT.rollTemplate( resolved, loot_templates );
            result.name = name;
            entries.push( { "entry": LOOT.buildLootEntry( result, comment, traits ), "sent_to": [], "sent_at": null } );
        }
        drafts.push( { "name": name, "template_name": tpl.name, "createdAt": Date.now(), "entries": entries } );
        let empty_nb = entries.filter( function ( e ) { return LOOT.isEmptyEntry( e.entry ); } ).length;
        _pushDrafts().then( function () {
            _draftsFeedback( "Lot « " + name + " » généré : " + n + " tirage" + ( n > 1 ? "s" : "" ) + " figé" + ( n > 1 ? "s" : "" ) + ( traits.length ? " (" + traits.join( ", " ) + ")" : "" ) + ( empty_nb ? " — " + empty_nb + " vide" + ( empty_nb > 1 ? "s" : "" ) + " (rien à envoyer)" : "" ) + " (rien d'envoyé).", "ok" );
            dom.draft_name.value = "";
            if ( dom.draft_comment ) { dom.draft_comment.value = ""; }
            draft_traits = [];
            _renderDraftTraits();
            _renderDrafts();
        } ).catch( function ( err ) {
            _draftsError( err, "Écriture refusée" );
        } );
    }

    function _renderDrafts() {
        dom.drafts_count.textContent = drafts.length;
        dom.drafts_empty.hidden        = drafts.length > 0;
        let nb_sel = 0;
        for ( let id in selected ) {
            if ( selected[ id ] ) {
                nb_sel++;
            }
        }
        let html = "";
        drafts.forEach( function ( lot, li ) {
            // le badge « envoyé » ne compte que les tirages envoyables (un
            // tirage vide ne donne rien et ne part jamais)
            let sendable = lot.entries.filter( function ( e ) { return !LOOT.isEmptyEntry( e.entry ); } );
            let all_sent = sendable.length > 0 && sendable.every( function ( e ) { return e.sent_to && e.sent_to.length; } );
            let entry_traits = lot.entries.length ? ( lot.entries[ 0 ].entry.traits || ( lot.entries[ 0 ].entry.destination ? [ lot.entries[ 0 ].entry.destination ] : [] ) ) : [];
            let dest     = entry_traits.length ? " · <span class=\"loot-tpl-dest\">" + _esc( entry_traits.join( ", " ) ) + "</span>" : "";
            html += "<div class=\"draft-lot\">"
                + "<div class=\"draft-lot-head\">"
                + "<b>" + _esc( lot.name ) + "</b>"
                + "<span class=\"draft-lot-meta\">" + _esc( lot.template_name ) + " ×" + lot.entries.length + " · " + _fmtDate( new Date( lot.createdAt ) ) + dest + ( all_sent ? " · <span class=\"draft-sent-badge\">envoyé</span>" : "" ) + "</span>"
                + "<button class=\"btn btn-ghost draft-lot-remove\" title=\"Supprimer le lot (les tirages non envoyés sont perdus)\" onclick=\"ADMIN.Main.removeDraft(" + li + ")\">×</button>"
                + "</div>";
            lot.entries.forEach( function ( e, ei ) {
                let entry    = e.entry;
                let is_empty = LOOT.isEmptyEntry( entry );
                let rolls    = entry.rolls || [];
                let lines, coins, jets_label;
                if ( is_empty ) {
                    // tirage vide : UNE ligne explicite — plus de « rien » répété
                    // (ligne objets, ligne argent, bouton grisé)
                    lines      = "<div class=\"draft-line-empty\">✗ Rien (jets ratés)</div>";
                    coins      = "";
                    jets_label = "détail des jets (" + rolls.length + ")";
                } else {
                    lines = entry.lines.map( function ( l ) {
                        // « à identifier » seulement si l'objet est magique (rune composée ou trait « Magique »)
                        let unid = l.unidentified && STUFFS.isMagicName( l.item ) ? " · <span class=\"draft-unidentified\">à identifier</span>" : "";
                        return "<div class=\"draft-line-item\">• " + _esc( l.item ) + " ×" + l.qty + unid + "</div>";
                    } ).join( "" );
                    // ligne argent SEULEMENT s'il y a de l'argent : « rien » ne
                    // s'affiche que quand l'entrée est vide partout (branche is_empty)
                    let has_coins = LOOT.COIN_KEYS.some( function ( k ) { return ( parseInt( entry.coins && entry.coins[ k ], 10 ) || 0 ) > 0; } );
                    coins      = has_coins ? "<div class=\"draft-line-coins\">" + _esc( LOOT.formatCoinsMap( entry.coins ) ) + "</div>" : "";
                    jets_label = "jets";
                }
                let rolls_html = rolls.map( function ( r ) { return "<div class=\"draft-roll\">" + _esc( r ) + "</div>"; } ).join( "" );
                html += "<div class=\"draft-entry\" data-lot=\"" + li + "\" data-entry=\"" + ei + "\">"
                    + "<div class=\"draft-entry-body\"><div class=\"draft-entry-lines\">" + lines + coins + "<details class=\"draft-rolls\"><summary>" + jets_label + "</summary>" + rolls_html + "</details></div></div>"
                    + "<div class=\"draft-entry-actions\">";
                if ( e.sent_to && e.sent_to.length ) {
                    // le bouton « drop N » s'est transformé en badge « loot <id> »
                    let names = e.sent_to.map( function ( id ) { let cc = characters.filter( function ( x ) { return x.id === id; } )[ 0 ]; return cc ? cc.name : id; } ).join( ", " );
                    html += "<span class=\"draft-loot-num sent\" title=\"envoyé à " + _esc( names ) + " · " + _fmtDate( new Date( e.sent_at ) ) + " · " + _esc( entry.uuid ) + "\">loot " + ( ei + 1 ) + "</span>";
                } else if ( is_empty ) {
                    // tirage vide : rien à envoyer — texte atténué, plus de bouton grisé « rien »
                    html += "<span class=\"draft-send-none\" title=\"Ce tirage ne donne rien — rien à envoyer au joueur\">rien à envoyer</span>";
                } else {
                    html += "<button class=\"btn draft-send\"" + ( nb_sel === 0 ? " disabled" : "" )
                        + " title=\"" + ( nb_sel === 0 ? "Cochez des personnages dans le panneau de gauche" : "Envoyer ce tirage tel quel aux " + nb_sel + " personnages cochés (panneau de gauche)" ) + "\""
                        + " onclick=\"ADMIN.Main.sendDraftEntry(" + li + "," + ei + ")\">drop " + nb_sel + "</button>";
                }
                // croix de retrait du tirage (un tirage déjà envoyé demande un confirm :
                // les joueurs gardent leur loot)
                html += "<button class=\"btn btn-ghost draft-entry-remove\" title=\"Retirer ce tirage du lot\" onclick=\"ADMIN.Main.removeDraftEntry(" + li + "," + ei + ")\">×</button>";
                html += "</div></div>";
            } );
            html += "</div>";
        } );
        dom.drafts_list.innerHTML = html;
    }

    // Pousse UNE entrée de loot telle quelle dans save.loot de chaque id +    // Pousse UNE entrée de loot telle quelle dans save.loot de chaque id +
    // doc loot_claims + journal (utilisé par l'envoi des lots, bouton « drop »)
    function _pushEntryToChars( entry, ids ) {
        // Doc de claims partagé du groupe (un par entrée) : créé à l'envoi avec
        // les totaux + recipients (nb de destinataires, pour le « 1/N » côté joueur)
        REMOTE.Save.db.collection( "loot_claims" ).doc( entry.uuid ).set( LOOT.buildClaimsDoc( entry, ids.length ) ).catch( function () {} );
        let ok_count = 0;
        let failed   = [];
        let chain    = Promise.resolve();
        ids.forEach( function ( id ) {
            chain = chain.then( function () {
                let ref = REMOTE.Save.db.collection( REMOTE.Save.COLLECTION ).doc( id );
                return ref.get().then( function ( snap ) {
                    if ( !snap.exists ) {
                        throw { "code": "not-found" };
                    }
                    let data  = snap.data();
                    let save  = data.save || {};
                    save.loot = save.loot || [];
                    save.loot.push( entry );
                    return ref.update( { "save": save, "updatedAt": firebase.firestore.FieldValue.serverTimestamp() } );
                } ).then( function () {
                    ok_count++;
                    let c = characters.filter( function ( x ) { return x.id === id; } )[ 0 ];
                    if ( c ) {
                        c.note = true;
                    }
                } ).catch( function ( err ) {
                    failed.push( id + ( err && err.code ? " (" + err.code + ")" : "" ) );
                } );
            } );
        } );
        return chain.then( function () {
            _lootJournal( entry, ok_count, failed );
            _renderTable();
        } );
    }

    function sendDraftEntry( li, ei ) {
        let lot = drafts[ li ];
        let e   = lot && lot.entries[ ei ];
        if ( !e || ( e.sent_to && e.sent_to.length ) ) {
            return;
        }
        // Un tirage qui ne donne rien n'envoie RIEN au joueur
        if ( LOOT.isEmptyEntry( e.entry ) ) {
            _draftsFeedback( "Ce tirage ne donne rien — rien à envoyer au joueur.", "error" );
            return;
        }
        if ( !REMOTE.Save.ready ) {
            _draftsFeedback( "Non connecté.", "error" );
            return;
        }
        // Destinataires = les personnages cochés du panneau latéral commun
        let ids = [];
        for ( let id in selected ) {
            if ( selected[ id ] ) {
                ids.push( id );
            }
        }
        if ( !ids.length ) {
            _draftsFeedback( "Cochez au moins un personnage dans le panneau de gauche.", "error" );
            return;
        }
        e.sent_to = ids;
        e.sent_at = Date.now();
        _pushEntryToChars( e.entry, ids ).then( function () {
            return _pushDrafts();
        } ).then( function () {
            _draftsFeedback( "loot " + ( ei + 1 ) + " (« " + lot.name + " ») envoyé tel quel à " + ids.length + " personnage" + ( ids.length > 1 ? "s" : "" ) + " — aucun re-tirage.", "ok" );
            _renderDrafts();
        } ).catch( function ( err ) {
            _draftsError( err, "Envoi refusé" );
        } );
    }

    function removeDraft( li ) {
        if ( !drafts[ li ] ) {
            return;
        }
        drafts.splice( li, 1 );
        _pushDrafts().then( function () {
            _renderDrafts();
        } ).catch( function ( err ) {
            _draftsError( err, "Écriture refusée" );
        } );
    }

    function removeDraftEntry( li, ei ) {
        let lot = drafts[ li ];
        if ( !lot || !lot.entries[ ei ] ) {
            return;
        }
        let already_sent = lot.entries[ ei ].sent_to && lot.entries[ ei ].sent_to.length;
        if ( already_sent && !window.confirm( "Ce tirage a déjà été envoyé aux joueurs — le retirer du lot ne le retire pas de leur feuille. Continuer ?" ) ) {
            return;
        }
        lot.entries.splice( ei, 1 );
        if ( !lot.entries.length ) {
            drafts.splice( li, 1 );   // plus aucun tirage : le lot vide part avec
        }
        _pushDrafts().then( function () {
            _renderDrafts();
        } ).catch( function ( err ) {
            _draftsError( err, "Écriture refusée" );
        } );
    }

    //********************************************  EVENT COMMUN  **************************************************//
    function _journal( category, title, ok_count, failed_list ) {
        let entry = document.createElement( "div" );
        entry.className = "journal-entry";
        let targets = ok_count + " OK";
        if ( failed_list.length ) {
            targets += ' — <span class="failed">' + failed_list.length + " refusé" + ( failed_list.length > 1 ? "s" : "" ) + " : " + _esc( failed_list.join( ", " ) ) + "</span>";
        }
        entry.innerHTML = "<span class=\"journal-date\">" + _fmtDate( new Date() ) + "</span>"
            + "<span class=\"journal-note\">" + _esc( category ) + " / " + _esc( title ) + "</span>"
            + "<span class=\"journal-targets\">→ " + targets + " — note ajoutée dans l’onglet Notes</span>";
        let empty = dom.journal.querySelector( ".journal-empty" );
        if ( empty ) {
            empty.remove();
        }
        dom.journal.appendChild( entry );
    }

    function _checkedPrepsNotes() {

        let entries = [];
        for ( let k in checked_preps ) {
            let i = parseInt( k, 10 );
            if ( checked_preps[ k ] && preparations[ i ] ) {
                let prep      = preparations[ i ];
                let is_common = prep.common !== false;
                // Objet frais : le nom interne (name) et le booléen common ne
                // partent JAMAIS dans save.notes. from_server pilote la
                // DESTINATION chez le joueur : true = Notifications (note du
                // MJ), false = onglet Notes perso. common pilote le ROUTAGE :
                // true = tout le groupe de la chip active, false = cochés.
                entries.push( {
                    "note":   { "category": prep.category, "title": prep.title, "text": prep.text, "from_server": is_common },
                    "common": is_common
                } );
            }
        }
        return entries;
    }

    function _selectedIds() {

        let ids = [];
        for ( let id in selected ) {
            if ( selected[ id ] ) {
                ids.push( id );
            }
        }
        return ids;
    }

    // entries = [{ note, common }] — common true = tout le groupe de la CHIP
    // ACTIVE (membres présents dans la base ; chip « Tous » = toute la base),
    // même si un seul joueur est coché ; common false = joueurs cochés.
    // Sans chip active, une note commune = ERREUR BLOQUANTE (décision
    // utilisateur). Envoi mixte possible en un clic.
    function _sendNotes( entries, feedback_el, btn_el, clear_event_form ) {

        if ( !REMOTE.Save.ready ) {
            feedback_el.className   = "feedback error";
            feedback_el.textContent = "Firebase non initialisé — connectez-vous et chargez la base d'abord.";
            return;
        }
        // erreur bloquante : note commune sans chip de groupe active
        let has_common = entries.some( function ( entry ) { return entry.common; } );
        if ( has_common && sel_group === null ) {
            feedback_el.className   = "feedback error";
            feedback_el.textContent = "Note(s) commune(s) sans chip de groupe active — activez une chip (ex. « Vendredi » ou « Tous ») dans le panneau latéral puis réessayez.";
            return;
        }
        // destinataires par entrée + map id -> notes à pousser
        let selected_ids  = _selectedIds();
        let recipients    = {};
        let entry_targets = [];
        let empty_groups  = [];
        entries.forEach( function ( entry, e ) {
            let ids = selected_ids;
            if ( entry.common ) {
                if ( sel_group === SEL_ALL ) {
                    ids = characters.map( function ( c ) { return c.id; } );
                } else if ( groups[ sel_group ] ) {
                    ids = _groupMembersPresent( groups[ sel_group ] );
                } else {
                    ids = [];
                }
                let chip_name = sel_group === SEL_ALL ? "Tous" : ( groups[ sel_group ] ? groups[ sel_group ].name : "?" );
                if ( !ids.length && empty_groups.indexOf( chip_name ) === -1 ) {
                    empty_groups.push( chip_name );
                }
            }
            entry_targets[ e ] = ids;
            ids.forEach( function ( id ) {
                if ( !recipients[ id ] ) {
                    recipients[ id ] = [];
                }
                recipients[ id ].push( entry.note );
            } );
        } );
        let ids = Object.keys( recipients );
        if ( !ids.length ) {
            feedback_el.className   = "feedback error";
            feedback_el.textContent = "Aucun destinataire — cochez des personnages ou vérifiez le groupe des notes (membres présents dans la base).";
            return;
        }
        btn_el.disabled = true;
        let done = 0, ok = 0, failed = [], failed_ids = {}, ok_ids = {};
        ids.forEach( function ( id ) {
            let ref = REMOTE.Save.db.collection( REMOTE.Save.COLLECTION ).doc( id );
            ref.get().then( function ( snap ) {
                if ( !snap.exists ) {
                    throw { "code": "not-found" };
                }
                let data   = snap.data();
                let save   = data.save || {};
                save.notes = save.notes || [];
                // dédup par category__title : la note envoyée remplace l'existante
                recipients[ id ].forEach( function ( note ) {
                    let uuid     = note.category + "__" + note.title;
                    let existing = -1;
                    for ( let k = 0, _size_k = save.notes.length; k < _size_k; k++ ) {
                        if ( save.notes[ k ].category + "__" + save.notes[ k ].title === uuid ) {
                            existing = k;
                            break;
                        }
                    }
                    if ( existing === -1 ) {
                        save.notes.push( note );
                    } else {
                        save.notes[ existing ] = note;
                    }
                } );
                return ref.update( { "save": save, "updatedAt": firebase.firestore.FieldValue.serverTimestamp() } );
            } ).then( function () {
                ok++;
                ok_ids[ id ] = true;
                let c = characters.filter( function ( x ) { return x.id === id; } )[ 0 ];
                if ( c ) {
                    c.note = true;
                }
            } ).catch( function ( err ) {
                failed_ids[ id ] = id + ( err && err.code ? " (" + err.code + ")" : "" );
                failed.push( failed_ids[ id ] );
            } ).then( function () {
                done++;
                if ( done === ids.length ) {
                    // journal par note : les destinataires OK de CETTE note
                    entries.forEach( function ( entry, e ) {
                        let note_ok     = 0;
                        let note_failed = [];
                        entry_targets[ e ].forEach( function ( id ) {
                            if ( ok_ids[ id ] ) {
                                note_ok++;
                            } else if ( failed_ids[ id ] ) {
                                note_failed.push( failed_ids[ id ] );
                            }
                        } );
                        _journal( entry.note.category, entry.note.title, note_ok, note_failed );
                    } );
                    feedback_el.className   = ok ? "feedback ok" : "feedback error";
                    feedback_el.textContent = entries.length + " note" + ( entries.length > 1 ? "s" : "" ) + " envoyée" + ( entries.length > 1 ? "s" : "" ) + " à " + ok + " personnage" + ( ok > 1 ? "s" : "" ) + ( failed.length ? ", " + failed.length + " refusé" + ( failed.length > 1 ? "s" : "" ) : "" ) + ( empty_groups.length ? " — groupe(s) sans membre dans la base : " + empty_groups.join( ", " ) : "" ) + ".";
                    if ( clear_event_form ) {
                        dom.event_category.value = "";
                        dom.event_title.value    = "";
                        dom.event_text.value     = "";
                    }
                    selected      = {};
                    checked_preps = {};
                    _renderTable();
                    _renderCount();
                    _renderCheckedPreps();
                }
            } );
        } );
    }

    function sendEvent() {
        // Les notes cochées d'abord, puis la note ponctuelle si remplie
        let entries = _checkedPrepsNotes();
        let category = dom.event_category.value.trim();
        let title    = dom.event_title.value.trim();
        let text     = dom.event_text.value.trim();
        if ( category && title && text ) {
            // note ponctuelle de l'event commun : comportement historique
            // inchangé (joueurs cochés, Notifications)
            entries.push( { "note": { "category": category, "title": title, "text": text, "from_server": true }, "common": false } );
        }
        if ( !entries.length ) {
            dom.feedback.className    = "feedback error";
            dom.feedback.textContent  = "Cochez au moins une note ou remplissez catégorie, titre et texte.";
            return;
        }
        _sendNotes( entries, dom.feedback, dom.send_btn, true );
    }

    // Envoi depuis l'onglet Notes : uniquement les préparations cochées
    function sendCheckedPreps() {

        let entries = _checkedPrepsNotes();
        if ( !entries.length ) {
            dom.preps_send_feedback.className   = "feedback error";
            dom.preps_send_feedback.textContent = "Cochez au moins une note à envoyer.";
            return;
        }
        _sendNotes( entries, dom.preps_send_feedback, dom.preps_send_btn, false );
    }

    //********************************************  FIRESTORE  **************************************************//
    function loadBase() {
        _setStatus( "Chargement de la base…", "" );
        REMOTE.Save.whenAuth().then( function ( user ) {
            if ( !user || !REMOTE.Save.ready ) {
                _setStatus( "Non connecté — ouvrez le panneau 🔑 pour vous connecter.", "error" );
                return null;
            }
            let emails_by_uid = {};
            // Le list de users peut être refusé par les règles : la colonne
            // propriétaire affichera alors l'uid, ce n'est pas bloquant
            return REMOTE.Save.db.collection( "users" ).get().catch( function () {
                return null;
            } ).then( function ( users_snap ) {
                if ( users_snap ) {
                    users_snap.forEach( function ( u ) {
                        emails_by_uid[ u.id ] = u.data().email || u.id;
                    } );
                }
                return REMOTE.Save.db.collection( REMOTE.Save.COLLECTION ).get();
            } ).then( function ( snap ) {
                characters = [];
                snap.forEach( function ( d ) {
                    characters.push( _fromDoc( d, emails_by_uid ) );
                } );
                characters.sort( function ( a, b ) { return a.name.localeCompare( b.name, "fr" ); } );
                // La sélection ne garde que les personnages chargés (pas de fantôme d'une base précédente)
                let kept_selected = {};
                characters.forEach( function ( c ) { if ( selected[ c.id ] ) { kept_selected[ c.id ] = true; } } );
                selected  = kept_selected;
                sel_group = null;
                // Un onglet par personnage SÉLECTIONNÉ (coché = onglet ouvert,
                // iframes lazy : non chargées) — rien ne s'ouvre tout seul
                characters.forEach( function ( c ) {
                    if ( selected[ c.id ] ) {
                        _openCharacterTab( c, false );
                    }
                } );
                _activateTab( "admin" );
                _renderTable();
                _renderCount();
                _renderGroups();
                // la sélection du panneau latéral est re-rendue par _renderCount()
                // (qui appelle _renderSelList) — pas de _renderDraftGlobalSel ici
                _renderDrafts();
                _refreshReopen();
                _setStatus( characters.length + " personnages chargés — choisissez un groupe à gauche pour afficher et charger les personnages. Connecté : " + user.email, "ok" );
            renderIdentifyRequests();
            } );
        } ).catch( function ( err ) {
            let code = err && err.code ? err.code : String( err );
            _setStatus( "Lecture refusée : " + code + ( code === "permission-denied" ? " — extrait de règle à coller ci-dessous" : "" ), "error" );
            if ( code === "permission-denied" ) {
                _showRuleHint();
            }
        } );
    }

    // En cas de permission-denied sur le list : affiche l'extrait de règle
    // Firestore à coller dans la console, avec l'uid connecté pré-rempli
    function _showRuleHint() {
        if ( !dom.rule_hint ) {
            return;
        }
        let uid = REMOTE.Save.user ? REMOTE.Save.user.uid : "<TON_UID>";
        dom.rule_hint.hidden     = false;
        dom.rule_hint.textContent =
            "match /characters/{id} {\n" +
            "  allow get:    if request.auth != null;\n" +
            "  allow list:   if request.auth != null;          // liste chargée à la connexion\n" +
            "  allow create: if request.auth != null;\n" +
            "  allow update: if request.auth != null\n" +
            "    && (request.auth.uid == resource.data.owner\n" +
            "        || request.auth.uid in resource.data.get('members', [])\\n" +
            "        || request.auth.uid == \"" + uid + "\"); // event commun admin\n" +
            "}";
    }

    //********************************************  HANDLERS INLINE  **************************************************//
    // Appelés par les onclick du DOM : les valeurs se lisent des inputs ou
    // des data-attributes au clic, jamais embarquées inline
    function toggleLogin() {
        dom.login_panel.hidden = !dom.login_panel.hidden;
    }

    function login() {
        if ( !REMOTE.Save.isConfigured() ) {
            _setStatus( "SDK Firebase non chargé (CDN injoignable ?) — rechargez la page.", "error" );
            return;
        }
        _setStatus( "Connexion…", "" );
        firebase.auth().signInWithEmailAndPassword( dom.login_email.value.trim(), dom.login_pass.value ).then( function ( cred ) {
            _setStatus( "Connecté : " + cred.user.email + " (" + cred.user.uid + ")", "ok" );
            loadBase();
            loadPreparations();
            loadLootTemplates();
            loadGroups();
            loadDrafts();
        } ).catch( function ( err ) {
            _setStatus( "Connexion refusée : " + ( err && err.code ? err.code : err ), "error" );
        } );
    }

    function onSearch() {
        search_text = dom.search.value;
        _renderTable();
        _renderCount();
    }

    function clearField( el ) {
        let input = document.getElementById( el.getAttribute( "data-clear" ) );
        input.value = "";
        input.dispatchEvent( new Event( "input", { bubbles: true } ) );
        input.focus();
    }

    function toggleAll( el ) {
        let on    = el ? el.checked : dom.check_all.checked;
        let scope = _selListCharacters();
        scope.forEach( function ( c ) {
            if ( on ) {
                selected[ c.id ] = true;
            } else {
                delete selected[ c.id ];
            }
            _syncTabWithSelection( c.id, on );
        } );
        _renderTable();
        _renderCount();
    }

    function onRowCheck( el ) {
        let id = el.getAttribute( "data-char-id" );
        if ( el.checked ) {
            selected[ id ] = true;
        } else {
            delete selected[ id ];
        }
        _syncTabWithSelection( id, el.checked );
        _renderTable();
        _renderCount();
    }

    function activateTabByEl( el ) {
        _activateTab( el.closest( ".tab" ).getAttribute( "data-tab" ) );
    }

    function closeTabByEl( el ) {
        _closeCharacterTab( el.closest( ".tab" ).getAttribute( "data-tab" ) );
    }

    function removeCharacterByEl( el ) {
        let id = el.getAttribute( "data-char-id" );
        let c  = characters.filter( function ( x ) { return x.id === id; } )[ 0 ];
        if ( !c ) {
            return;
        }
        if ( !window.confirm( "Supprimer définitivement « " + c.name + " » (" + id + ") de Firestore ? Cette action est irréversible." ) ) {
            return;
        }
        REMOTE.Save.db.collection( REMOTE.Save.COLLECTION ).doc( id ).delete().then( function () {
            characters = characters.filter( function ( x ) { return x.id !== id; } );
            delete selected[ id ];
            delete closed_tabs[ id ];
            _closeCharacterTab( id, false );
            _renderTable();
            _renderCount();
            _renderGroups();
            _refreshReopen();
            _setStatus( "Personnage « " + c.name + " » supprimé de la base — " + characters.length + " personnages restants.", "ok" );
        } ).catch( function ( err ) {
            let code = err && err.code ? err.code : String( err );
            _setStatus( "Suppression refusée : " + code, "error" );
        } );
    }

    function reopenAll() {
        characters.forEach( function ( c ) {
            if ( closed_tabs[ c.id ] ) {
                _openCharacterTab( c, false );
            }
        } );
        _activateTab( "admin" );
    }

    return {
        "init": init,
        "toggleLogin": toggleLogin,
        "login": login,
        "loadBase": loadBase,
        "onSearch": onSearch,
        "clearField": clearField,
        "toggleAll": toggleAll,
        "onRowCheck": onRowCheck,
        "activateTabByEl": activateTabByEl,
        "renderIdentifyRequests": renderIdentifyRequests,
        "refreshIdentify": refreshIdentify,
        "revealIdentify": revealIdentify,
        "failIdentify": failIdentify,
        "closeTabByEl": closeTabByEl,
        "reopenAll": reopenAll,
        "sendEvent": sendEvent,
        "sendCheckedPreps": sendCheckedPreps,
        "loadPreparations": loadPreparations,
        "loadGroups": loadGroups,
        "toggleGroupsPanel": toggleGroupsPanel,
        "toggleGroupByEl": toggleGroupByEl,
        "saveGroup": saveGroup,
        "editGroup": editGroup,
        "cancelGroupEdit": cancelGroupEdit,
        "removeGroup": removeGroup,
        "removeCharacterByEl": removeCharacterByEl,
        "loadDrafts": loadDrafts,
        "generateDraft": generateDraft,
        "sendDraftEntry": sendDraftEntry,
        "removeDraft": removeDraft,
        "removeDraftEntry": removeDraftEntry,
        "savePreparation": savePreparation,
        "editPreparation": editPreparation,
        "duplicatePreparation": duplicatePreparation,
        "movePreparation": movePreparation,
        "cancelEditPreparation": cancelEditPreparation,
        "removePreparation": removePreparation,
        "onPrepCheck": onPrepCheck,
        "onPrepFilter": onPrepFilter,
        "onPrepFolderInput": onPrepFolderInput,
        "uncheckAllPreps": uncheckAllPreps,
        "uncheckAllLoot": uncheckAllLoot,
        "selectFolderByEl": selectFolderByEl,
        "toggleFolderByEl": toggleFolderByEl,
        "openFolderPicker": openFolderPicker,
        "openFolderPickerBulk": openFolderPickerBulk,
        "closeFolderPicker": closeFolderPicker,
        "commitFolderPickerByEl": commitFolderPickerByEl,
        "commitFolderPickerNew": commitFolderPickerNew,
        "loadLootTemplates": loadLootTemplates,
        "addLootLine": addLootLine,
        "importLootText": importLootText,
        "addLootCoin": addLootCoin,
        "addLootInherit": addLootInherit,
        "removeLootInherit": removeLootInherit,
        "saveLootTemplate": saveLootTemplate,
        "editLootTemplate": editLootTemplate,
        "cloneLootTemplate": cloneLootTemplate,
        "openLootTemplatePopup": openLootTemplatePopup,
        "closeLootTemplatePopup": closeLootTemplatePopup,
        "onLootTplFilter": onLootTplFilter,
        "onLootTplSort": onLootTplSort,
        "onLootTplCheck": onLootTplCheck,
        "openDraftTraitPopup": openDraftTraitPopup,
        "closeDraftTraitPopup": closeDraftTraitPopup,
        "commitDraftTrait": commitDraftTrait,
        "removeDraftTrait": removeDraftTrait,
        "openTplTraitPopup": openTplTraitPopup,
        "closeTplTraitPopup": closeTplTraitPopup,
        "commitTplTrait": commitTplTrait,
        "removeTplTrait": removeTplTrait,
        "cancelLootTemplateEdit": cancelLootTemplateEdit,
        "removeLootTemplate": removeLootTemplate,
        "moveLootTemplate": moveLootTemplate,
        "buildAiPrompt": buildAiPrompt,
        "copyAiPrompt": copyAiPrompt,
        "refreshLootImportText": refreshLootImportText
    };
})();

document.addEventListener( "DOMContentLoaded", ADMIN.Main.init );
