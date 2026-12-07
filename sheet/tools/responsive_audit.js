"use strict";
// Audit responsive (outil de diagnostic, charge par responsive.html) : la
// feuille reelle boot comme dans index.html (?id=<perso>), puis pour chaque
// taille de fenetre (imposee au navigateur par --window-size) on mesure les
// debordements horizontaux du papier (.character-content) pour chaque onglet
// et pour les popups testees. Rapport texte dans <pre id="responsive-report">.
var RESPONSIVE_AUDIT = {
    _sleep: function ( ms ) {
        return new Promise( function ( resolve ) { setTimeout( resolve, ms ); } );
    },
    _describe: function ( el, r, cRect ) {
        let cls = typeof el.className === "string" ? el.className.split( " " )[ 0 ] : "";
        let txt = ( el.textContent || "" ).replace( /\s+/g, " " ).trim().substring( 0, 40 );
        return el.tagName.toLowerCase() + "." + cls + " [" + txt + "] left=" + Math.round( r.left ) + " right=" + Math.round( r.right ) + " (papier " + Math.round( cRect.left ) + ".." + Math.round( cRect.right ) + ")";
    },
    // Un element ne "deborde" que s'il depasse la reference SANS conteneur
    // scrollable/clippé entre lui et le scope (un debordement dans un
    // overflow auto/hidden est scrollé ou coupé : pas visible tel quel)
    _hasClippingAncestor: function ( el, scope, axis ) {
        let node = el.parentNode;
        while ( node && node !== scope ) {
            if ( node.nodeType === 1 ) {
                let ov = axis === "x" ? getComputedStyle( node ).overflowX : getComputedStyle( node ).overflowY;
                if ( ov === "auto" || ov === "scroll" || ov === "hidden" ) {
                    return true;
                }
            }
            node = node.parentNode;
        }
        return false;
    },
    // refRect : rectangle de reference (papier pour les onglets, viewport
    // pour les popups plein ecran). with_vertical : on signale aussi les
    // elements qui sortent en bas (popups)
    _overflows: function ( scope, refRect, with_vertical ) {
        let to_return = { "doc": document.documentElement.scrollWidth - window.innerWidth, "items": [] };
        let els       = scope.querySelectorAll( "*" );
        for ( let i = 0, _size_i = els.length; i < _size_i; i++ ) {
            let el = els[ i ];
            if ( !el.getClientRects().length ) {
                continue;
            }
            let r = el.getBoundingClientRect();
            if ( r.width < 2 ) {
                continue;
            }
            let bad_x = r.right > refRect.right + 2 || r.left < refRect.left - 2;
            let bad_y = with_vertical && r.bottom > window.innerHeight + 2;
            if ( bad_x && !this._hasClippingAncestor( el, scope, "x" ) ) {
                to_return.items.push( this._describe( el, r, refRect ) );
            }
            else if ( bad_y && !this._hasClippingAncestor( el, scope, "y" ) ) {
                to_return.items.push( "VERTICAL " + this._describe( el, r, refRect ) );
            }
            if ( to_return.items.length >= 10 ) {
                to_return.items.push( "... (tronque)" );
                break;
            }
        }
        return to_return;
    },
    _paperRect: function () {
        return document.querySelector( ".character-content" ).getBoundingClientRect();
    },
    // Chaîne des niveaux scrollables simultanés (page + containers imbriqués
    // jusqu'au pane actif) : plus d'un niveau = double scroll ressenti
    _scrollChain: function ( report ) {
        let chain = [];
        let doc   = document.documentElement;
        if ( doc.scrollHeight > window.innerHeight + 2 ) {
            chain.push( "PAGE(html " + doc.scrollHeight + ">" + window.innerHeight + ")" );
        }
        let pane = document.querySelector( ".property-tab-pane:not(.gs-hidden)" );
        if ( !pane ) {
            report.push( "SCROLLCHAIN: pas de pane actif" );
            return;
        }
        let node = pane;
        while ( node && node !== document.body ) {
            if ( node.nodeType === 1 ) {
                let cs = getComputedStyle( node );
                if ( ( cs.overflowY === "auto" || cs.overflowY === "scroll" ) && node.scrollHeight > node.clientHeight + 2 ) {
                    let cls = typeof node.className === "string" ? node.className.split( " " ).join( "." ) : "";
                    chain.push( node.tagName.toLowerCase() + "." + cls + " [" + node.clientHeight + "/" + node.scrollHeight + "]" );
                }
            }
            node = node.parentNode;
        }
        report.push( "SCROLLCHAIN(" + chain.length + "): " + ( chain.length ? chain.join( " > " ) : "aucun, tout tient" ) );
    },
    _viewportRect: function () {
        return { "left": 0, "right": window.innerWidth, "top": 0, "bottom": window.innerHeight };
    },
    _auditTab: async function ( tab, report ) {
        let name   = tab.getAttribute( "data-name" );
        let params = {};
        params[ WINDOW_V2.CONST.PARAM.WINDOW_GROUP_NAME ] = tab.dataset.groupName;
        MANAGER.EventManagerV2.clickOnWindowNavigation( { target: tab, button: 0, stopPropagation: function () {} }, params );
        await this._sleep( 400 );
        let ov = this._overflows( document.querySelector( ".character-content" ), this._paperRect(), false );
        report.push( "ONGLET " + name + " : docOverflow=" + ov.doc + ( ov.items.length ? " DEBORDEMENTS: " + ov.items.join( " | " ) : " OK" ) );
        this._scrollChain( report );
        // Progression : les en-têtes du tableau de caractéristiques doivent
        // être en ellipsis quand la cellule est trop étroite (scroll > client)
        if ( name === "levelup_sheet" ) {
            let _headers = document.querySelectorAll( ".property-tab-pane[data-name='levelup_sheet'] .characteristic-table .row.headers .cell.header" );
            for ( let i = 0, _size_i = _headers.length; i < _size_i; i++ ) {
                let _h = _headers[ i ];
                if ( _h.scrollWidth > _h.clientWidth + 1 ) {
                    report.push( "HEADER-ELLIPSIS: [" + _h.textContent.trim().slice( 0, 24 ) + "] tronqué " + _h.scrollWidth + ">" + _h.clientWidth );
                }
            }
            // Géométrie : combien de lignes distinctes prennent les en-têtes
            let _tops = {};
            for ( let i = 0, _size_i = _headers.length; i < _size_i; i++ ) {
                let _r = _headers[ i ].getBoundingClientRect();
                _tops[ Math.round( _r.top ) ] = Math.round( _r.width );
            }
            report.push( "HEADER-GEOM: " + Object.keys( _tops ).map( function ( t ) { return t + "px(w" + _tops[ t ] + ")"; } ).join( ", " ) );
            let _line = document.querySelector( ".property-tab-pane[data-name='levelup_sheet'] .characteristic-table .row.characteristic-line" );
            if ( _line ) {
                let _cells = _line.querySelectorAll( ".cell" );
                let _ltops = {};
                for ( let i = 0, _size_i = _cells.length; i < _size_i; i++ ) {
                    let _r = _cells[ i ].getBoundingClientRect();
                    _ltops[ Math.round( _r.top ) ] = ( _ltops[ Math.round( _r.top ) ] || 0 ) + 1;
                }
                report.push( "LINE-GEOM: " + Object.keys( _ltops ).map( function ( t ) { return t + "px x" + _ltops[ t ]; } ).join( ", " ) );
            }
        }
    },
    // Diagnostic Ajustements : chaque sélecteur de ligne d'ajout est rempli
    // avec l'option au libellé le plus long, puis on mesure si le header
    // affiche ce libellé en entier (tronqué = scroll > client) et si la
    // ligne d'ajout passe sur deux lignes (rowH > ~30px)
    _auditAdjustmentsSelectors: async function ( report ) {
        let tab = document.querySelector( ".character-sheet-windows .gs-window-element-V2[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
        if ( !tab ) {
            report.push( "AJUST: onglet absent" );
            return;
        }
        let params = {};
        params[ WINDOW_V2.CONST.PARAM.WINDOW_GROUP_NAME ] = tab.dataset.groupName;
        MANAGER.EventManagerV2.clickOnWindowNavigation( { target: tab, button: 0, stopPropagation: function () {} }, params );
        await this._sleep( 400 );
        let rows = document.querySelectorAll( ".adjustments-window .adjustments-add-row" );
        for ( let i = 0; i < rows.length; i++ ) {
            let row  = rows[ i ];
            let kind = row.closest( "[data-kind]" ) ? row.closest( "[data-kind]" ).getAttribute( "data-kind" ) : "?";
            let sels = row.querySelectorAll( ".single-select-selector" );
            for ( let s = 0; s < sels.length; s++ ) {
                let sel = sels[ s ];
                sel.click();
                await this._sleep( 150 );
                let opts    = row.querySelectorAll( ".single-select-option" );
                let longest = null;
                let llen    = -1;
                for ( let o = 0; o < opts.length; o++ ) {
                    let t = opts[ o ].querySelector( ".single-select-option-label" ).textContent;
                    if ( t.length > llen ) {
                        llen    = t.length;
                        longest = opts[ o ];
                    }
                }
                if ( longest ) {
                    longest.click();
                    await this._sleep( 150 );
                }
                // Le pick re-rend le header : on relit le label APRES le clic
                let label_after = sel.querySelector( ".single-select-selector-label" );
                let r           = sel.getBoundingClientRect();
                let clipped     = label_after ? ( label_after.scrollWidth > label_after.clientWidth + 1 || label_after.scrollHeight > label_after.clientHeight + 1 ) : true;
                let rowH        = Math.round( row.getBoundingClientRect().height );
                report.push( "AJUST kind=" + kind + " sel#" + s + " w=" + Math.round( r.width ) + " rowH=" + rowH + " labelClipped=" + clipped + " label=[" + ( label_after ? label_after.textContent.slice( 0, 40 ) : "" ) + "]" );
            }
        }
    },
    _auditPopup: async function ( label, open_fn, close_fn, report ) {
        open_fn();
        await this._sleep( 400 );
        // Scope = la popup elle-meme (edition : body > .popup ; info :
        // l'overlay RUNNING), reference = le viewport, vertical pris en compte
        let popup = document.querySelector( "body > .popup" ) || document.querySelector( ".popup-overlay[data-current-phase='RUNNING']" );
        if ( !popup ) {
            report.push( "POPUP " + label + " : NON OUVERTE" );
            return;
        }
        // La popup elle-meme ET son conteneur interne vs le viewport, 4 cotes
        let bad   = [];
        let check = function ( el, tag ) {
            let r = el.getBoundingClientRect();
            if ( r.left < -2 ) { bad.push( tag + "-left=" + Math.round( r.left ) ); }
            if ( r.right > window.innerWidth + 2 ) { bad.push( tag + "-right=" + Math.round( r.right ) + ">" + window.innerWidth ); }
            if ( r.top < -2 ) { bad.push( tag + "-top=" + Math.round( r.top ) ); }
            if ( r.bottom > window.innerHeight + 2 ) { bad.push( tag + "-bottom=" + Math.round( r.bottom ) + ">" + window.innerHeight ); }
        };
        check( popup, "overlay" );
        let inner = popup.querySelector( ".edition-property-popup, .popup-container, .modal-content" );
        if ( inner ) {
            check( inner, "box" );
        }
        let ov = this._overflows( popup, this._viewportRect(), true );
        report.push( "POPUP " + label + " : docOverflow=" + ov.doc + ( bad.length ? " HORS-VIEWPORT: " + bad.join( "," ) : "" ) + ( ov.items.length ? " DEBORDEMENTS: " + ov.items.join( " | " ) : " OK" ) );
        close_fn();
        await this._sleep( 200 );
    },
    // Dernier sélecteur de la dernière ligne d'ajout (le plus bas de la page) :
    // la liste déroulante ouverte vers le bas est le cas qui sort de l'écran
    _auditDropdown: async function ( report ) {
        let sels = document.querySelectorAll( ".adjustments-window .adjustments-add-row .single-select-selector" );
        if ( !sels.length ) {
            report.push( "DROPDOWN: aucun sélecteur" );
            return;
        }
        let sel       = sels[ sels.length - 1 ];
        sel.click();
        await this._sleep( 250 );
        let container = sel.closest( ".single-select-container" );
        let list      = container ? container.querySelector( ".single-select-list" ) : null;
        if ( !list ) {
            report.push( "DROPDOWN: pas de liste" );
            return;
        }
        let r = list.getBoundingClientRect();
        report.push( "DROPDOWN: openUp=" + ( container.getAttribute( "data-open-up" ) || "0" ) + " top=" + Math.round( r.top ) + " bottom=" + Math.round( r.bottom ) + " vh=" + window.innerHeight + ( r.bottom > window.innerHeight + 2 ? " HORS-ECRAN-BAS" : "" ) + ( r.top < -2 ? " HORS-ECRAN-HAUT" : "" ) + ( r.bottom <= window.innerHeight + 2 && r.top >= -2 ? " ok" : "" ) );
        sel.click();
        await this._sleep( 150 );
    },
    _render: function ( report ) {
        let pre = document.createElement( "pre" );
        pre.id  = "responsive-report";
        pre.textContent = report.join( "\n" );
        document.body.appendChild( pre );
        document.title = "RESPONSIVE-DONE";
    },
    run: async function () {
        let report = [];
        // Firebase est configure dans ce projet : avec ?id= le boot passe
        // par l'overlay de login — on le ferme (chargement local) pour auditer
        // la feuille locale
        let _close = document.querySelector( ".remote-login-close" );
        if ( _close ) {
            _close.click();
        }
        let character = null;
        for ( let w = 0; w < 150; w++ ) {
            await this._sleep( 100 );
            character = CONTROLLER.Character.current_character;
            if ( character ) {
                break;
            }
            _close = document.querySelector( ".remote-login-close" );
            if ( _close ) {
                _close.click();
            }
        }
        report.push( "TAILLE " + window.innerWidth + "x" + window.innerHeight + " perso=" + ( character ? character.getUUID() : "null" ) );
        if ( !character ) {
            report.push( "PAS DE PERSONNAGE" );
            this._render( report );
            return;
        }
        await this._sleep( 500 );
        // Diagnostic langues : base race, langues choisies, options des lignes supplémentaires
        let _race = character.getRace();
        report.push( "LANGUES base=" + JSON.stringify( _race.language || [] ) + " sens=" + JSON.stringify( _race.sens || null ) );
        report.push( "LANGUES choisies (ancestry_history)=" + JSON.stringify( character.getAncestryHistory().getSelectedLanguages() ) );
        report.push( "LANGUES ajustements=" + JSON.stringify( character.getAdjustments().getValuesByKind( "language" ) ) );
        let _add_options = RACES.getAdditionalLanguages( _race.getValue() );
        report.push( "LANGUES options supplementaires (" + _add_options.length + ")=" + JSON.stringify( _add_options.map( function ( l ) { return l.name || l; } ) ) );
        report.push( "LANGUES pool connu (" + RACES.getKnownLanguages().length + ") contient Elfe=" + ( RACES.getKnownLanguages().filter( function ( l ) { return l.name === "Elfe"; } ).length > 0 ) );
        // Les 7 onglets
        let tabs = document.querySelectorAll( ".character-sheet-windows .gs-window-element-V2" );
        for ( let i = 0; i < tabs.length; i++ ) {
            await this._auditTab( tabs[ i ], report );
        }
        // Diagnostic Ajustements : sélecteurs assez larges, libellé lu en entier
        await this._auditAdjustmentsSelectors( report );
        // Dropdown ouvert en bas de page : la liste doit rester dans le viewport
        await this._auditDropdown( report );
        // Popups : sauvegarde, chargement, edition ascendance, infos PV, item
        await this._auditPopup( "save", function () {
            document.querySelector( ".character-sheet-windows .save-button" ).click();
        }, function () {
            CONTROLLER.Character.doActionAfter( "event__form__reset" );
        }, report );
        await this._auditPopup( "load", function () {
            document.querySelector( ".character-sheet-windows .load-button" ).click();
        }, function () {
            CONTROLLER.Character.doActionAfter( "event__form__reset" );
        }, report );
        await this._auditPopup( "edition-race", function () {
            MANAGER.EventManagerV2.doActionAfter(
                { target: document.querySelector( ".grid-area.area-race input" ), button: 0, stopPropagation: function () {} },
                "event__property_popup__open",
                { "property_name": "race" }
            );
        }, function () {
            CONTROLLER.Character.doActionAfter( "event__form__reset" );
        }, report );
        // Popup infos PV : onglet Progression, ligne du total PV
        let life_tab = document.querySelector( ".character-sheet-windows .gs-window-element-V2[data-name='" + CHARACTER.LevelUpWindow.NAME + "']" );
        let params   = {};
        params[ WINDOW_V2.CONST.PARAM.WINDOW_GROUP_NAME ] = life_tab.dataset.groupName;
        MANAGER.EventManagerV2.clickOnWindowNavigation( { target: life_tab, button: 0, stopPropagation: function () {} }, params );
        await this._sleep( 400 );
        await this._auditPopup( "health", function () {
            let life = document.querySelector( ".level-up-life-total" );
            if ( life ) {
                life.click();
            }
        }, function () {
            CONTROLLER.Main.doActionAfter( "event__popup__close", { "param__popup__uuid": "character__health" } );
        }, report );
        // Popup item : le "?" du premier objet de l'onglet Equipement (si possédé)
        let stuff_tab = document.querySelector( ".character-sheet-windows .gs-window-element-V2[data-name='" + CHARACTER.StuffsWindow.NAME + "']" );
        let params2   = {};
        params2[ WINDOW_V2.CONST.PARAM.WINDOW_GROUP_NAME ] = stuff_tab.dataset.groupName;
        MANAGER.EventManagerV2.clickOnWindowNavigation( { target: stuff_tab, button: 0, stopPropagation: function () {} }, params2 );
        await this._sleep( 400 );
        let _stuff_info = document.querySelector( ".stuffs-entry-info" );
        if ( !_stuff_info ) {
            report.push( "POPUP item : IGNOREE (aucun objet possede)" );
        }
        else await this._auditPopup( "item", function () {
            document.querySelector( ".stuffs-entry-info" ).click();
        }, function () {
            let overlay = document.querySelector( ".popup-overlay[data-current-phase='RUNNING']" );
            if ( overlay ) {
                CONTROLLER.Main.doActionAfter( "event__popup__close", { "param__popup__uuid": overlay.getAttribute( "data-popup-uuid" ) } );
            }
        }, report );
        // Popup d'edition d'un sort (roue crantee) si le repertoire est non vide
        let _edit = document.querySelector( ".spells-entry-edit" );
        report.push( "POPUP edition-sort : " + ( _edit ? "" : "IGNOREE (aucun sort)" ) );
        if ( _edit ) {
            await this._auditPopup( "edition-sort", function () {
                document.querySelector( ".spells-entry-edit" ).click();
            }, function () {
                CONTROLLER.Character.doActionAfter( "event__form__reset" );
            }, report );
        }
        report.push( "FIN" );
        this._render( report );
    }
};

window.addEventListener( "load", function () {
    setTimeout( function () { RESPONSIVE_AUDIT.run(); }, 800 );
} );
