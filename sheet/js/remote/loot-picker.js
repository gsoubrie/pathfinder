"use strict";
/**
 * @namespace LOOTPICKER
 * Object picker popup of the admin loot form (admin.html / admin-tests.html) :
 * type chips with counts, cumulative text filters (name / trait / content,
 * AND between tags), magic / consumable / level / price filters, sort, and a
 * lazily batched card list. Pure vanilla on purpose : admin.html does not
 * load the GS lib, so no SERVICE.DOM / event bus here — local helpers only.
 * Data : the SAME STUFFS dataset the sheet loads, so every picked name is
 * recognized player-side (STUFFS.getByName).
 */
var LOOTPICKER = (function () {
    let overlay        = null;
    let on_pick        = null;
    let picker_mode    = "item";    // "item" | "rune"
    let stay_open      = false;     // true = le « + » d'une carte ne ferme pas le picker
    let state          = null;
    // dernier état connu PAR MODE : rouvrir le picker ne perd plus les filtres
    // (puce de type, tags posés, cases Magique/Consommable, niveau/prix/tri)
    let last_state     = { "item": null, "rune": null };
    let current_list   = [];
    let rendered_count = 0;
    let treasure_set   = {};
    const RENDER_BATCH = 60;

    //********************************************  DATA HELPERS  **************************************************//
    function _initTreasureSet() {
        treasure_set = {};
        if ( typeof ADMIN_ITEMS !== "undefined" && ADMIN_ITEMS.treasure ) {
            ADMIN_ITEMS.treasure.forEach( function ( n ) { treasure_set[ n ] = true; } );
        }
    }
    // chip order validated on the POC : all, kinds, treasure, other, runes
    function _kindDefs() {
        let defs  = [ { "key": "all", "label": "Tous", "glyph": "" } ];
        let order = [ "weapon", "armor", "potion", "scroll", "wand" ];
        for ( let i = 0, _size_i = order.length; i < _size_i; i++ ) {
            let kd = STUFF.getKindData( order[ i ] );
            if ( kd ) {
                defs.push( { "key": kd.key, "label": kd.label, "glyph": STUFF.ICONS[ kd.key ] || "" } );
            }
        }
        defs.push( { "key": "treasure", "label": "Trésors", "glyph": "💎" } );
        let other = STUFF.getKindData( "other" );
        if ( other ) {
            defs.push( { "key": "other", "label": other.label, "glyph": STUFF.ICONS.other || "" } );
        }
        defs.push( { "key": "rune", "label": "Runes (à incruster)", "glyph": "🏷" } );
        return defs;
    }
    // a rune = name ending in " (rune)" (same rule as LOOT.adminItemLists) ; the
    // other host_* entries (talismans...) stay lootable items in their kind
    function _kindOf( entry ) {
        let name = entry.name || "";
        if ( / \(rune\)$/.test( name ) ) {
            return "rune";
        }
        if ( treasure_set[ name ] ) {
            return "treasure";
        }
        return STUFFS.getKindKeyOfData( entry ) || "other";
    }
    function _glyphOf( entry ) {
        let defs = _kindDefs();
        let k    = _kindOf( entry );
        for ( let i = 0, _size_i = defs.length; i < _size_i; i++ ) {
            if ( defs[ i ].key === k ) {
                return defs[ i ].glyph;
            }
        }
        return "";
    }
    // shared with the Bibliothèque price filter (STUFFS.priceToPc)
    function _pricePc( entry ) { return STUFFS.priceToPc( entry ); }
    // plain-text description, computed once per entry and only when a text
    // filter is posed (the full dataset is ~30 Mo of scraped HTML)
    function _plainDesc( entry ) {
        if ( entry.__plain === undefined ) {
            entry.__plain = String( entry.description || "" )
                .replace( /<[^>]+>/g, " " )
                .replace( /&amp;/g, "&" ).replace( /&lt;/g, "<" ).replace( /&gt;/g, ">" )
                .replace( /&quot;/g, '"' ).replace( /&#39;|&apos;/g, "'" ).replace( /&nbsp;/g, " " )
                .replace( /\s+/g, " " ).trim();
        }
        return entry.__plain;
    }
    // haystack of one entry : name, traits, price, key line AND (only when text
    // filters are posed) the full description — a word hidden in a paragraph
    // the card does not show still matches
    function _haystack( entry ) {
        let base = ( entry.name || "" ) + " " + ( entry.traits || [] ).join( " " ) + " "
            + ( entry.price || "" ) + " " + STUFFS.getKeyLineText( entry );
        if ( state.filters.length ) {
            base += " " + _plainDesc( entry );
        }
        return base.toLowerCase();
    }
    function _matches( entry ) {
        let k = _kindOf( entry );
        if ( state.kind === "rune" ) {
            if ( k !== "rune" ) { return false; }
        }
        else if ( state.kind === "all" ) {
            if ( k === "rune" ) { return false; }     // "Tous" = transportable only
        }
        else if ( k !== state.kind ) {
            return false;
        }
        if ( state.magic && ( entry.traits || [] ).indexOf( "Magique" ) === -1 ) {
            return false;
        }
        if ( state.consumable && ( entry.traits || [] ).indexOf( "Consommable" ) === -1 ) {
            return false;
        }
        let lvl = entry.level === undefined ? 0 : entry.level;
        if ( state.level === "0-4" && !( lvl <= 4 ) ) { return false; }
        if ( state.level === "5-9" && !( lvl >= 5 && lvl <= 9 ) ) { return false; }
        if ( state.level === "10-14" && !( lvl >= 10 && lvl <= 14 ) ) { return false; }
        if ( state.level === "15+" && !( lvl >= 15 ) ) { return false; }
        let po = _pricePc( entry );
        let po_v = po === null ? null : po / 100;
        if ( state.price === "lt1" && !( po_v !== null && po_v < 1 ) ) { return false; }
        if ( state.price === "1-10" && !( po_v !== null && po_v >= 1 && po_v < 10 ) ) { return false; }
        if ( state.price === "10-50" && !( po_v !== null && po_v >= 10 && po_v < 50 ) ) { return false; }
        if ( state.price === "50-200" && !( po_v !== null && po_v >= 50 && po_v < 200 ) ) { return false; }
        if ( state.price === "200+" && !( po_v !== null && po_v >= 200 ) ) { return false; }
        if ( state.filters.length ) {
            let hay = _haystack( entry );
            for ( let i = 0, _size_i = state.filters.length; i < _size_i; i++ ) {
                if ( hay.indexOf( state.filters[ i ] ) === -1 ) {
                    return false;
                }
            }
        }
        return true;
    }
    function _filtered() {
        let list = STUFFS.filter( _matches );
        if ( state.sort === "name" ) {
            list.sort( function ( a, b ) { return ( a.name || "" ).localeCompare( b.name || "", "fr" ); } );
        }
        else if ( state.sort === "price-asc" ) {
            list.sort( function ( a, b ) {
                let pa = _pricePc( a ), pb = _pricePc( b );
                return ( ( pa === null ? Infinity : pa ) - ( pb === null ? Infinity : pb ) )
                    || ( a.name || "" ).localeCompare( b.name || "", "fr" );
            } );
        }
        else if ( state.sort === "price-desc" ) {
            list.sort( function ( a, b ) {
                let pa = _pricePc( a ), pb = _pricePc( b );
                return ( ( pb === null ? -1 : pb ) - ( pa === null ? -1 : pa ) )
                    || ( a.name || "" ).localeCompare( b.name || "", "fr" );
            } );
        }
        else if ( state.sort === "level-desc" ) {
            list.sort( function ( a, b ) {
                return ( ( b.level || 0 ) - ( a.level || 0 ) ) || ( a.name || "" ).localeCompare( b.name || "", "fr" );
            } );
        }
        return list;
    }

    //********************************************  DOM  **************************************************//
    function _el( tag, cls, parent, text ) {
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
    function _buildOverlay() {
        overlay = _el( "div", "loot-picker-overlay", document.body );
        overlay.style.display = "none";
        overlay.onclick = function ( ev ) { if ( ev.target === overlay ) { close(); } };
        let picker = _el( "div", "loot-picker", overlay );
        // head : title + search field (admin .field pattern, broom included) + commit "+" + close
        let head = _el( "div", "loot-picker-head", picker );
        _el( "h2", "loot-picker-title", head, "" );
        let field = _el( "div", "field loot-picker-field", head );
        let q = _el( "input", "lp-q", field );
        q.type = "text";
        q.placeholder = " ";
        q.setAttribute( "autocomplete", "off" );
        let qlabel = _el( "label", "", field, "Rechercher (nom, trait, contenu…)" );
        qlabel.setAttribute( "for", "" );
        let broom = _el( "span", "broom", field, "🧹" );
        broom.title = "Effacer";
        broom.onclick = function () { q.value = ""; q.focus(); };
        q.addEventListener( "keydown", function ( ev ) {
            if ( ev.key === "Enter" ) {
                ev.preventDefault();
                _commitSearch();
            }
        } );
        let qadd = _el( "button", "btn btn-ghost lp-q-add", head, "+" );
        qadd.title = "Poser le filtre (Entrée)";
        qadd.onclick = _commitSearch;
        _el( "div", "lp-spacer", head, "" );
        let close_btn = _el( "button", "btn btn-ghost lp-close", head, "Fermer" );
        close_btn.onclick = close;
        // kind chips
        _el( "div", "lp-kinds", picker, "" );
        // filters row
        let frow = _el( "div", "lp-filters", picker );
        let fmagic = _el( "label", "lp-check", frow );
        let fmagic_in = _el( "input", "", fmagic );
        fmagic_in.type = "checkbox";
        fmagic_in.id = "lp-f-magic";
        _el( "span", "", fmagic, "Magique" );
        fmagic_in.onchange = function () { state.magic = fmagic_in.checked; _renderList( true ); };
        let fcons = _el( "label", "lp-check", frow );
        let fcons_in = _el( "input", "", fcons );
        fcons_in.type = "checkbox";
        fcons_in.id = "lp-f-consumable";
        _el( "span", "", fcons, "Consommable" );
        fcons_in.onchange = function () { state.consumable = fcons_in.checked; _renderList( true ); };
        _addSelect( frow, "lp-f-level", "Niveau", [ [ "all", "Tous" ], [ "0-4", "0 – 4" ], [ "5-9", "5 – 9" ], [ "10-14", "10 – 14" ], [ "15+", "15 et +" ] ], function ( v ) {
            state.level = v;
            _renderList( true );
        } );
        _addSelect( frow, "lp-f-price", "Prix", [ [ "all", "Tous" ], [ "lt1", "moins de 1 po" ], [ "1-10", "1 – 10 po" ], [ "10-50", "10 – 50 po" ], [ "50-200", "50 – 200 po" ], [ "200+", "200 po et +" ] ], function ( v ) {
            state.price = v;
            _renderList( true );
        } );
        _addSelect( frow, "lp-f-sort", "Trier", [ [ "name", "Nom A → Z" ], [ "price-asc", "Prix croissant" ], [ "price-desc", "Prix décroissant" ], [ "level-desc", "Niveau décroissant" ] ], function ( v ) {
            state.sort = v;
            _renderList( true );
        } );
        // posed text filters (tags)
        _el( "div", "lp-af", picker, "" );
        // list + batched rendering
        let list = _el( "div", "lp-list", picker );
        list.addEventListener( "scroll", function () {
            if ( list.scrollTop + list.clientHeight > list.scrollHeight - 200 ) {
                _appendBatch();
            }
        } );
        // foot
        let foot = _el( "div", "loot-picker-foot", picker );
        _el( "span", "lp-count", foot, "" );
        _el( "div", "lp-spacer", foot, "" );
        _el( "span", "lp-hint", foot, "Le « + » remplit la ligne du template de loot" );
        document.addEventListener( "keydown", function ( ev ) {
            if ( ev.key === "Escape" && overlay.style.display !== "none" ) {
                close();
            }
        } );
    }
    function _addSelect( parent, cls, label, options, on_change ) {
        let wrap = _el( "span", "lp-select", parent );
        _el( "span", "", wrap, label + " " );
        let sel = _el( "select", cls, wrap );
        for ( let i = 0, _size_i = options.length; i < _size_i; i++ ) {
            let o   = _el( "option", "", sel, options[ i ][ 1 ] );
            o.value = options[ i ][ 0 ];
        }
        sel.addEventListener( "change", function () { on_change( sel.value ); } );
        return sel;
    }
    function _commitSearch() {
        let q = overlay.querySelector( ".lp-q" );
        let v = ( q.value || "" ).trim().toLowerCase();
        q.value = "";
        if ( v && state.filters.indexOf( v ) === -1 ) {
            state.filters.push( v );
            _renderFilterTags();
            _renderList( true );
        }
        q.focus();
    }
    function _renderKinds() {
        let host = overlay.querySelector( ".lp-kinds" );
        host.innerHTML = "";
        let defs   = _kindDefs();
        let counts = {};
        for ( let i = 0, _size_i = STUFFS.length; i < _size_i; i++ ) {
            let k = _kindOf( STUFFS[ i ] );
            counts[ k ] = ( counts[ k ] || 0 ) + 1;
        }
        for ( let i = 0, _size_i = defs.length; i < _size_i; i++ ) {
            let d     = defs[ i ];
            let count = 0;
            if ( d.key === "all" ) {
                count = STUFFS.length - ( counts.rune || 0 );
            }
            else {
                count = counts[ d.key ] || 0;
            }
            let chip = _el( "button", "lp-chip" + ( state.kind === d.key ? " active" : "" ), host, ( d.glyph ? d.glyph + " " : "" ) + d.label );
            chip.setAttribute( "data-kind", d.key );
            let c = _el( "span", "lp-chip-count", chip, "(" + count + ")" );
            chip.onclick = function () {
                state.kind = d.key;
                _renderKinds();
                _renderList( true );
            };
        }
    }
    function _renderFilterTags() {
        let host = overlay.querySelector( ".lp-af" );
        host.innerHTML = "";
        if ( !state.filters.length ) {
            return;
        }
        _el( "span", "lp-af-label", host, "Filtres :" );
        for ( let i = 0, _size_i = state.filters.length; i < _size_i; i++ ) {
            let tag = _el( "span", "lp-af-tag", host, "« " + state.filters[ i ] + " »" );
            let x   = _el( "button", "lp-af-x", tag, "×" );
            x.title = "Retirer ce filtre";
            x.onclick = function () {
                state.filters.splice( i, 1 );
                _renderFilterTags();
                _renderList( true );
            };
        }
    }
    function _card( entry, index ) {
        let card = _el( "div", "lp-card" );
        card.onclick = function ( ev ) {
            if ( ev.target.closest( ".lp-add" ) ) {
                return;
            }
            card.classList.toggle( "expanded" );
            let more = card.querySelector( ".lp-more" );
            if ( more ) {
                more.textContent = card.classList.contains( "expanded" ) ? "▴ replier" : "▾ suite";
            }
        };
        _el( "span", "lp-glyph", card, _glyphOf( entry ) );
        let body = _el( "div", "lp-body", card );
        let nm   = _el( "div", "lp-name", body, entry.name || "(sans nom)" );
        if ( ( entry.traits || [] ).indexOf( "Magique" ) !== -1 ) {
            _el( "span", "lp-magic-tag", nm, "Magique" );
        }
        _el( "div", "lp-key", body, STUFFS.getKeyLineText( entry ) );
        let traits = entry.traits || [];
        if ( traits.length ) {
            let tw = _el( "div", "lp-tags", body );
            for ( let t = 0; t < Math.min( 4, traits.length ); t++ ) {
                _el( "span", "lp-tag" + ( traits[ t ] === "Magique" ? " lp-tag--magic" : "" ), tw, traits[ t ] );
            }
            if ( traits.length > 4 ) {
                _el( "span", "lp-tag", tw, "+" + ( traits.length - 4 ) );
            }
        }
        if ( entry.description ) {
            _el( "div", "lp-desc", body, _plainDesc( entry ) );
            _el( "span", "lp-more", body, "▾ suite" );
        }
        let add   = _el( "button", "btn lp-add", card, "+" );
        add.title = "Poser « " + ( entry.name || "" ) + " » sur la ligne du loot";
        add.setAttribute( "data-index", index );
        add.onclick = function ( ev ) {
            ev.stopPropagation();
            _pick( index );
        };
        return card;
    }
    function _appendBatch() {
        let list = overlay.querySelector( ".lp-list" );
        let old_sentinel = list.querySelector( ".lp-sentinel" );
        if ( old_sentinel ) {
            old_sentinel.remove();
        }
        let batch = current_list.slice( rendered_count, rendered_count + RENDER_BATCH );
        for ( let i = 0, _size_i = batch.length; i < _size_i; i++ ) {
            let card = _card( batch[ i ], rendered_count + i );
            list.appendChild( card );
            let desc = card.querySelector( ".lp-desc" );
            if ( desc && desc.scrollHeight > desc.clientHeight + 2 ) {
                card.classList.add( "clamped" );
            }
        }
        rendered_count += batch.length;
        if ( rendered_count < current_list.length ) {
            let rest = current_list.length - rendered_count;
            let sent = _el( "button", "lp-sentinel", list, "Afficher " + Math.min( RENDER_BATCH, rest ) + " de plus (" + rest + " restants)" );
            sent.onclick = _appendBatch;
        }
        else if ( current_list.length ) {
            _el( "div", "lp-sentinel lp-sentinel--done", list, rendered_count + " résultats" );
        }
    }
    function _renderList( reset ) {
        let list = overlay.querySelector( ".lp-list" );
        if ( reset ) {
            list.innerHTML = "";
            current_list   = _filtered();
            rendered_count = 0;
        }
        if ( !current_list.length ) {
            list.innerHTML = "";
            _el( "div", "lp-empty", list, "Aucun objet ne correspond aux filtres posés." );
        }
        else {
            _appendBatch();
        }
        let count = overlay.querySelector( ".lp-count" );
        count.textContent = current_list.length + " objet" + ( current_list.length > 1 ? "s" : "" )
            + " (" + rendered_count + " affiché" + ( rendered_count > 1 ? "s" : "" ) + ")";
    }
    function _renderAll() {
        _renderKinds();
        _renderFilterTags();
        _renderList( true );
    }
    function _pick( index ) {
        let entry = current_list[ index ];
        if ( !entry || !on_pick ) {
            return;
        }
        on_pick( entry );
        if ( picker_mode === "item" && !stay_open ) {
            close();
        }
        // rune mode et stayOpen : reste ouvert pour enchaîner les ajouts
    }

    //********************************************  PUBLIC  **************************************************//
    function open( options ) {
        if ( typeof STUFFS === "undefined" ) {
            return;
        }
        _initTreasureSet();
        options     = options || {};
        picker_mode = options.mode === "rune" ? "rune" : "item";
        stay_open   = !!options.stayOpen;
        on_pick     = options.onPick || null;
        if ( !overlay ) {
            _buildOverlay();
        }
        // état restauré du dernier usage de ce mode, sinon état neuf
        state = last_state[ picker_mode ] ? JSON.parse( JSON.stringify( last_state[ picker_mode ] ) ) : {
            "kind": picker_mode === "rune" ? "rune" : "all",
            "filters": [], "magic": false, "consumable": false,
            "level": "all", "price": "all", "sort": "name"
        };
        if ( picker_mode === "rune" ) {
            state.kind = "rune";
        }
        overlay.querySelector( ".loot-picker-title" ).textContent =
            ( picker_mode === "rune" ? "Choisir une rune" : "Choisir un objet" ) + ( options.titleSuffix || "" );
        _syncInputsFromState();
        overlay.style.display = "flex";
        _renderAll();
        overlay.querySelector( ".lp-q" ).focus();
    }
    // recopie l'état courant dans les contrôles du DOM (puces/tags rendus par
    // _renderAll, le reste ici)
    function _syncInputsFromState() {
        overlay.querySelector( ".lp-q" ).value = "";
        overlay.querySelector( "#lp-f-magic" ).checked      = !!state.magic;
        overlay.querySelector( "#lp-f-consumable" ).checked = !!state.consumable;
        overlay.querySelector( ".lp-f-level" ).value  = state.level || "all";
        overlay.querySelector( ".lp-f-price" ).value  = state.price || "all";
        overlay.querySelector( ".lp-f-sort" ).value   = state.sort  || "name";
    }
    function close() {
        if ( state ) {
            last_state[ picker_mode ] = JSON.parse( JSON.stringify( state ) );
        }
        if ( overlay ) {
            overlay.style.display = "none";
        }
        on_pick = null;
    }

    return {
        "open": open,
        "close": close,
        // oublie les filtres mémorisés (par mode) — prochaine ouverture = état neuf
        "resetState": function () { last_state = { "item": null, "rune": null }; }
    };
})();
