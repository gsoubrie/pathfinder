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
    let editing_index = null;
    let dom           = {};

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
        dom.load_btn            = document.getElementById( "load-btn" );
        dom.rule_hint           = document.getElementById( "rule-hint" );
        dom.event_category      = document.getElementById( "event-category" );
        dom.event_title         = document.getElementById( "event-title" );
        dom.event_text          = document.getElementById( "event-text" );
        dom.search              = document.getElementById( "search-input" );
        dom.prep_category       = document.getElementById( "prep-category" );
        dom.prep_title          = document.getElementById( "prep-title" );
        dom.prep_text           = document.getElementById( "prep-text" );
        dom.prep_save_btn       = document.getElementById( "prep-save-btn" );
        dom.prep_cancel_btn     = document.getElementById( "prep-cancel-btn" );
        dom.preps_feedback      = document.getElementById( "preps-feedback" );
        dom.preps_count         = document.getElementById( "preps-count" );
        dom.preps_list          = document.getElementById( "preps-list" );
        dom.preps_empty         = document.getElementById( "preps-empty" );
        dom.checked_preps_row   = document.getElementById( "checked-preps-row" );
        dom.checked_preps_count = document.getElementById( "checked-preps-count" );
        dom.checked_preps_list  = document.getElementById( "checked-preps-list" );
        try {
            closed_tabs = JSON.parse( sessionStorage.getItem( "pathfinder_admin_closed_tabs" ) || "{}" ) || {};
        } catch ( e ) {
            closed_tabs = {};
        }
        _renderTable();
        _renderCount();
        _refreshReopen();
        // Initialise l'app Firebase dès le chargement (les CDN compat sont
        // chargés avant ce script) : sinon le premier firebase.auth() de
        // login() plante en « No Firebase App '[DEFAULT]' » (no-app), car
        // REMOTE.Save._ensure() est sinon déclenché trop tard. Restaure
        // aussi la session si elle existe déjà (localStorage Firebase).
        if ( REMOTE.Save.isConfigured() ) {
            REMOTE.Save.whenAuth().then( function ( user ) {
                if ( user ) {
                    _setStatus( "Connecté : " + user.email + " (" + user.uid + ")", "ok" );
                    dom.load_btn.disabled = false;
                    loadPreparations();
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

    function _visibleCharacters() {
        let query = search_text.toLowerCase();
        return characters.filter( function ( c ) {
            return c.name.toLowerCase().indexOf( query ) !== -1;
        } );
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
            "classe"     : classes.length && classes[ 0 ].class_name ? classes[ 0 ].class_name : "—",
            "ascendance" : save.race && save.race.value ? save.race.value : "—",
            "owner"      : emails_by_uid[ data.owner ] || data.owner || "—",
            "updated"    : updated,
            "note"       : false
        };
    }

    //********************************************  ONGLETS  **************************************************//
    function _activateTab( tab_id ) {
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

    function _closeCharacterTab( char_id ) {
        let btn  = document.getElementById( "tab-" + char_id );
        let pane = document.getElementById( "pane-" + char_id );
        if ( btn ) {
            btn.remove();
        }
        if ( pane ) {
            pane.remove();
        }
        // Uniquement l'interface : le personnage reste en base
        closed_tabs[ char_id ] = true;
        _saveClosedTabs();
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

    function _refreshReopen() {
        let any_closed = characters.some( function ( c ) { return closed_tabs[ c.id ]; } );
        dom.reopen_all.hidden = !any_closed;
    }

    //********************************************  TABLEAU  **************************************************//
    function _renderTable() {
        let rows = "";
        _visibleCharacters().forEach( function ( c ) {
            rows += "<tr class=\"" + ( selected[ c.id ] ? "selected" : "" ) + "\">"
                + "<td><input type=\"checkbox\" class=\"row-check\" data-char-id=\"" + _esc( c.id ) + "\"" + ( selected[ c.id ] ? " checked" : "" ) + " onchange=\"ADMIN.Main.onRowCheck(this)\"></td>"
                + "<td class=\"name\" data-char-id=\"" + _esc( c.id ) + "\" title=\"Ouvrir l’onglet du personnage\" onclick=\"ADMIN.Main.openCharByEl(this)\">" + _esc( c.name ) + ( c.note ? "<span class=\"tag-received\">note reçue</span>" : "" ) + "</td>"
                + "<td class=\"num\">" + c.level + "</td>"
                + "<td>" + _esc( c.classe ) + "</td>"
                + "<td>" + _esc( c.ascendance ) + "</td>"
                + "<td>" + _esc( c.owner ) + "</td>"
                + "<td>" + _esc( c.updated ) + "</td>"
                + "</tr>";
        } );
        dom.body.innerHTML = rows;
        let visible     = _visibleCharacters();
        let all_checked = visible.length > 0 && visible.every( function ( c ) { return selected[ c.id ]; } );
        dom.check_all.checked = all_checked;
    }

    function _renderCount() {
        let nb    = Object.keys( selected ).length;
        let total = characters.length;
        dom.count.textContent = nb + " / " + total + " cochés";
        dom.send_btn.disabled = nb === 0;
        dom.send_btn.textContent = "Envoyer la note à " + nb + " personnage" + ( nb > 1 ? "s" : "" ) + " sélectionné" + ( nb > 1 ? "s" : "" );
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
            _renderPreps();
        } ).catch( function ( err ) {
            _prepsFeedback( "Lecture des préparations refusée : " + ( err && err.code ? err.code : err ), "error" );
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
        dom.prep_category.value       = "";
        dom.prep_title.value          = "";
        dom.prep_text.value           = "";
        dom.prep_save_btn.textContent = "Enregistrer la préparation";
        dom.prep_cancel_btn.hidden    = true;
    }

    function savePreparation() {
        if ( !REMOTE.Save.ready || !REMOTE.Save.user ) {
            _prepsFeedback( "Non connecté — connectez-vous d'abord (panneau 🔑).", "error" );
            return;
        }
        let category = dom.prep_category.value.trim();
        let title    = dom.prep_title.value.trim();
        let text     = dom.prep_text.value.trim();
        if ( !category || !title || !text ) {
            _prepsFeedback( "Catégorie, titre et texte sont requis.", "error" );
            return;
        }
        if ( editing_index !== null && preparations[ editing_index ] ) {
            preparations[ editing_index ] = { "category": category, "title": title, "text": text };
        } else {
            preparations.push( { "category": category, "title": title, "text": text } );
        }
        _pushPreparations().then( function () {
            _prepsFeedback( editing_index !== null ? "Préparation modifiée." : "Préparation enregistrée.", "ok" );
            _resetPrepForm();
            _renderPreps();
        } ).catch( function ( err ) {
            _prepsFeedback( "Écriture refusée : " + ( err && err.code ? err.code : err ), "error" );
        } );
    }

    function editPreparation( index ) {
        let prep = preparations[ index ];
        if ( !prep ) {
            return;
        }
        editing_index                 = index;
        dom.prep_category.value       = prep.category;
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
            _prepsFeedback( "Écriture refusée : " + ( err && err.code ? err.code : err ), "error" );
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

    function _renderPreps() {
        dom.preps_count.textContent = preparations.length;
        dom.preps_empty.hidden      = preparations.length > 0;
        let rows = "";
        preparations.forEach( function ( prep, i ) {
            rows += "<div class=\"prep-row\">"
                + "<input type=\"checkbox\" class=\"prep-check\" data-prep-index=\"" + i + "\" title=\"Envoyer avec le prochain event commun\"" + ( checked_preps[ i ] ? " checked" : "" ) + " onchange=\"ADMIN.Main.onPrepCheck(this)\">"
                + "<span class=\"prep-category\">" + _esc( prep.category ) + "</span>"
                + "<span class=\"prep-title\">" + _esc( prep.title ) + "</span>"
                + "<span class=\"prep-preview\" title=\"" + _esc( prep.text ) + "\">" + _esc( prep.text ) + "</span>"
                + "<button class=\"btn btn-ghost prep-edit\" onclick=\"ADMIN.Main.editPreparation(" + i + ")\">Éditer</button>"
                + "<button class=\"btn btn-ghost prep-remove\" title=\"Supprimer la préparation\" onclick=\"ADMIN.Main.removePreparation(" + i + ")\">×</button>"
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
                names.push( preparations[ i ].category + " / " + preparations[ i ].title );
            }
        }
        dom.checked_preps_row.hidden       = names.length === 0;
        dom.checked_preps_count.textContent = names.length;
        dom.checked_preps_list.textContent  = names.join( " · " );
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

    function sendEvent() {
        // Les préparations cochées d'abord, puis la note ponctuelle si remplie
        let notes_to_send = [];
        for ( let k in checked_preps ) {
            let i = parseInt( k, 10 );
            if ( checked_preps[ k ] && preparations[ i ] ) {
                notes_to_send.push( preparations[ i ] );
            }
        }
        let category = dom.event_category.value.trim();
        let title    = dom.event_title.value.trim();
        let text     = dom.event_text.value.trim();
        if ( category && title && text ) {
            notes_to_send.push( { "category": category, "title": title, "text": text } );
        }
        if ( !notes_to_send.length ) {
            dom.feedback.className    = "feedback error";
            dom.feedback.textContent  = "Cochez au moins une préparation ou remplissez catégorie, titre et texte.";
            return;
        }
        let ids = [];
        for ( let id in selected ) {
            if ( selected[ id ] ) {
                ids.push( id );
            }
        }
        if ( !ids.length ) {
            return;
        }
        if ( !REMOTE.Save.ready ) {
            dom.feedback.className   = "feedback error";
            dom.feedback.textContent = "Firebase non initialisé — connectez-vous et chargez la base d'abord.";
            return;
        }
        dom.send_btn.disabled = true;
        let done = 0, ok = 0, failed = [];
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
                notes_to_send.forEach( function ( note ) {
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
                let c = characters.filter( function ( x ) { return x.id === id; } )[ 0 ];
                if ( c ) {
                    c.note = true;
                }
            } ).catch( function ( err ) {
                failed.push( id + ( err && err.code ? " (" + err.code + ")" : "" ) );
            } ).then( function () {
                done++;
                if ( done === ids.length ) {
                    notes_to_send.forEach( function ( note ) {
                        _journal( note.category, note.title, ok, failed );
                    } );
                    dom.feedback.className   = ok ? "feedback ok" : "feedback error";
                    dom.feedback.textContent = notes_to_send.length + " note" + ( notes_to_send.length > 1 ? "s" : "" ) + " envoyée" + ( notes_to_send.length > 1 ? "s" : "" ) + " à " + ok + " personnage" + ( ok > 1 ? "s" : "" ) + ( failed.length ? ", " + failed.length + " refusé" + ( failed.length > 1 ? "s" : "" ) : "" ) + ".";
                    dom.event_category.value = "";
                    dom.event_title.value    = "";
                    dom.event_text.value     = "";
                    selected      = {};
                    checked_preps = {};
                    _renderTable();
                    _renderCount();
                    _renderCheckedPreps();
                    dom.send_btn.disabled = false;
                }
            } );
        } );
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
                // Un onglet par personnage (iframes lazy : non chargees)
                characters.forEach( function ( c ) {
                    if ( !closed_tabs[ c.id ] ) {
                        _openCharacterTab( c, false );
                    }
                } );
                _activateTab( "admin" );
                _renderTable();
                _renderCount();
                _refreshReopen();
                _setStatus( characters.length + " personnages chargés — " + ( characters.length - Object.keys( closed_tabs ).filter( function ( k ) { return closed_tabs[ k ]; } ).length ) + " onglets ouverts. Connecté : " + user.email, "ok" );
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
            "  allow list:   if request.auth != null;          // « Charger la base »\n" +
            "  allow create: if request.auth != null;\n" +
            "  allow update: if request.auth != null\n" +
            "    && (request.auth.uid == resource.data.owner\n" +
            "        || request.auth.uid in resource.data.get('members', [])\n" +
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
            dom.load_btn.disabled = false;
            loadPreparations();
        } ).catch( function ( err ) {
            _setStatus( "Connexion refusée : " + ( err && err.code ? err.code : err ), "error" );
        } );
    }

    function onSearch() {
        search_text = dom.search.value;
        _renderTable();
    }

    function clearField( el ) {
        let input = document.getElementById( el.getAttribute( "data-clear" ) );
        input.value = "";
        input.dispatchEvent( new Event( "input", { bubbles: true } ) );
        input.focus();
    }

    function toggleAll() {
        _visibleCharacters().forEach( function ( c ) {
            if ( dom.check_all.checked ) {
                selected[ c.id ] = true;
            } else {
                delete selected[ c.id ];
            }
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
        _renderTable();
        _renderCount();
    }

    function openCharByEl( el ) {
        let id = el.getAttribute( "data-char-id" );
        let c  = characters.filter( function ( x ) { return x.id === id; } )[ 0 ];
        if ( c ) {
            _openCharacterTab( c, true );
        }
    }

    function activateTabByEl( el ) {
        _activateTab( el.closest( ".tab" ).getAttribute( "data-tab" ) );
    }

    function closeTabByEl( el ) {
        _closeCharacterTab( el.closest( ".tab" ).getAttribute( "data-tab" ) );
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
        "openCharByEl": openCharByEl,
        "activateTabByEl": activateTabByEl,
        "closeTabByEl": closeTabByEl,
        "reopenAll": reopenAll,
        "sendEvent": sendEvent,
        "loadPreparations": loadPreparations,
        "savePreparation": savePreparation,
        "editPreparation": editPreparation,
        "cancelEditPreparation": cancelEditPreparation,
        "removePreparation": removePreparation,
        "onPrepCheck": onPrepCheck
    };
})();

document.addEventListener( "DOMContentLoaded", ADMIN.Main.init );
