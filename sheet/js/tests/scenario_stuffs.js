"use strict";
/**
 * Scenario : STUFFS (suite independante, RESET — placee APRES la chaine
 * classe/multiclasse/niveaux : ces suites ne resetent pas, elles heritent
 * de l'etat laisse par la precedente) L'onglet Équipement : l'inventaire
 * sur TROIS emplacements (Équipé / Sac à dos / Entreposé), le « + » en
 * tête de barre bascule sur la BIBLIOTHÈQUE (sujet Équipement : filtre +
 * « + » de la carte pose l'objet au Sac à dos et revient ici — plus de
 * popup d'ajout), les CATÉGORIES filtrent les sections dans la barre, une
 * section par emplacement avec sa LIGNE D'ENTÊTE titrée (colonnes
 * partagées par grille), les lignes ne gardent que leurs colonnes de
 * lecture et la ROUE CRANTÉE ouvre la POPUP D'ÉDITION (emplacement, lieu,
 * commentaire, RETRAIT), l'encombrement de la barre ne compte que le
 * porté (équipé + sac à dos, PF2), la section Entreposé porte son
 * aucun total (demande utilisateur : pas de somme sur l'entreposé).
 * 1. Onglet actif sur page vide : barre + filtre 4 puces (Tous +
 * 3 emplacements, comptes à 0, puce active visible) + encombrement 0,
 * 3 sections vides chacune titrée avec son entête de colonnes, le
 * filtre n'affiche que sa section puis Tous les rend, le « + » bascule
 * sur la Bibliothèque sujet Équipement (une carte par entrée du
 * dataset, chacune avec son « + »).
 * 2. Une épée longue (filtre « épée longue » à l'Entrée, « + » de la
 * carte → Sac à dos) → l'entrée vit dans Sac à dos
 * avec ses Dégâts inline (encombrement 1 : pas de quantité, entrée distincte),
 * la ROUE CRANTÉE ouvre l'édition (emplacement courant affiché, lieu
 * absent hors entreposage), choisir Équipé valide et déplace
 * l'entrée, l'édition des CARACTÉRISTIQUES surcharge le scrapé (vides
 * = retour au scrapé) et la quantité suit l'encombrement, son "?"
 * ouvre la popup objet (champs de type scrapés), un nom inconnu au
 * filtre DEVIENT le modèle (entrée hors dataset : pas d'info inline,
 * pas de "?", encombrement « — »),  * Valider sans type ne crée rien,
 * Valider sur un possédé non empilable pose une entrée distincte (serial).
 * 3. Une armure changée de type + emplacement Entreposé + lieu +
 * commentaire → l'entrée vit dans la section Entreposé, l'édition
 * modifie son lieu (le titre suit), l'encombrement de la barre ne la
 * compte PAS (aucun total sur l'entreposé), l'édition la ramène
 * au Sac à dos (bulk qui la compte, lieu GARDÉ mais révélé seulement
 * au retour sur Entreposé). FERMETURE de la popup d'information d'un
 * objet APOSTROPHE (regression : l'uuid embarqué inline cassait le
 * handler) : le clic sur le « x » ET le clic sur le fond de l'overlay
 * referment.
 * 4. Un consommable (premier trait Consommable du dataset autres
 * objets, emplacement posé explicitement) : empile au Valider
 * (quantité 2, sans déplacement), sa quantité se modifie,
 * l'encombrement suit en place, le filtre isole chaque catégorie,
 * save → load : emplacements, lieux et commentaires restaurés, les
 * vieux save "worn" se relisent équipé/sac à dos, RETRAIT par la
 * popup d'édition, encombrement rendu.
 */
// Le « + » de la barre ouvre la BIBLIOTHÈQUE sur le sujet Équipement
// (plus de popup d'ajout : c'est le « + » de la CARTE du modèle qui pose)
function TEST_stuffsOpenAddLibrary() {
    let _button = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-add-bar .stuffs-add-button" );
    if ( !_button ) {
        return;
    }
    _button.click();
}

// Ajoute un modèle du dataset par la Bibliothèque : le + de la barre,
// le filtre au clavier (Entrée sur la zone de recherche, geste reel),
// puis le « + » de la carte au nom exact — la feuille revient d'elle-meme
// sur l'onglet Équipement (goToSheet de la carte), l'objet au sac à dos
function TEST_stuffsAddViaLibrary( value ) {
    TEST_stuffsOpenAddLibrary();
    return TEST.wait().then( function () {
        TEST_libraryCommitFilterByEnter( value );
        return TEST.wait();
    } ).then( function () {
        // La carte au nom exact peut vivre au-delà du premier lot
        TEST_libraryLoadAll();
        let _window_dom = TEST_libraryWindowDom();
        let _cards      = _window_dom ? TEST_libraryCards() : [];
        let _clicked    = false;
        for ( let _i = 0; _i < _cards.length; _i++ ) {
            let _name_el = _cards[ _i ].querySelector( ".library-card-name" );
            if ( _name_el && _name_el.textContent === value ) {
                _cards[ _i ].querySelector( ".library-card-add" ).click();
                _clicked = true;
                break;
            }
        }
        TEST.ASSERT.ok( _clicked, "La carte « " + value + " » devrait porter son « + » dans la Bibliothèque" );
        return TEST.wait();
    } );
}

// La roue crantée d'une entrée : le geste reel d'ouverture de l'édition
function TEST_stuffsOpenEditPopup( kind, value ) {
    let _gear = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-entry[data-kind='" + kind + "'][data-value=" + JSON.stringify( value ) + "] .stuffs-entry-edit" );
    if ( !_gear ) {
        return;
    }
    _gear.click();
}

function TEST_stuffsEditPickLocation( location_key ) {
    let _option = document.querySelector( "body > .popup .stuffs-edit-popup .stuffs-form-popup-location .single-select-option[data-value='" + location_key + "']" );
    if ( !_option ) {
        return;
    }
    _option.click();
}

function TEST_stuffsValidateEditPopup() {
    let _valid = document.querySelector( "body > .popup .stuffs-edit-popup .popup-up-valid" );
    if ( !_valid ) {
        return;
    }
    _valid.click();
}

function TEST_stuffsRemoveEditPopup() {
    let _remove = document.querySelector( "body > .popup .stuffs-edit-popup .stuffs-edit-popup-remove-button" );
    if ( !_remove ) {
        return;
    }
    _remove.click();
}

function TEST_stuffsClickLocationFilter( location_key ) {
    let _filter = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-add-bar .stuffs-location-filter[data-location='" + location_key + "']" );
    if ( !_filter ) {
        return;
    }
    _filter.click();
}

function TEST_stuffsDiagnosis() {
    let _description  = "";
    let _popup        = document.querySelector( "body > .popup" );
    if ( _popup && _popup.querySelector( ".stuffs-edit-popup" ) ) {
        let _location_label = _popup.querySelector( ".stuffs-form-popup-location .single-select-selector-label" );
        _description        += "[popup édition : emplacement=" + ( _location_label ? _location_label.textContent : "?" ) + "] ";
    }
    else {
        let _lib = TEST_libraryWindowDom();
        if ( _lib ) {
            let _active = _lib.querySelector( ".library-subject-btn.active" );
            let _search = _lib.querySelector( ".library-search" );
            _description += "[bibliothèque : sujet=" + ( _active ? _active.textContent : "?" ) + ", filtre=" + ( _search ? _search.value : "?" ) + ", cartes=" + _lib.querySelectorAll( ".library-card" ).length + "] ";
        }
        else {
            _description += "[pas de popup] ";
        }
    }
    let _sections = document.querySelectorAll( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-section" );
    for ( let _i = 0, _size_i = _sections.length; _i < _size_i; _i++ ) {
        _description += "[" + _sections[ _i ].getAttribute( "data-location" ) + " : " + _sections[ _i ].querySelectorAll( ".stuffs-entry" ).length + "] ";
    }
    let _bulk = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-bulk-total" );
    _description                    += _bulk ? _bulk.textContent : "?";
    return _description;
}

function TEST_stuffsBulkText( bulk_total ) {
    // The label row under the gauge reads « Encombrement » + the value
    // « porté / max » (the max comes from the domain, 10 + FOR)
    let _character = CONTROLLER.Character.current_character;
    let _max       = _character.getStuffs().getBulkMax( _character );
    return String( bulk_total ).replace( ".", "," ) + " / " + _max;
}

// Les locations AFFICHÉES : belt_pouch est une location interne (hidden),
// son contenu se rend dans la carte ceinture du schéma Équipé
function TEST_visibleLocations() {
    return STUFF.LOCATIONS.filter( function ( l ) { return !l.hidden; } );
}

TEST.RUNNER.register( "[STUFFS] onglet = + en tête + filtres catégories + Bibliothèque d'ajout", function () {
    TEST.RESET.sheet();
    let _tab = document.querySelector( ".character-sheet-windows .gs-window-element-V2[data-name='" + CHARACTER.StuffsWindow.NAME + "']" );
    TEST.ASSERT.notNull( _tab, "L'onglet Équipement devrait exister" );
    if ( !_tab ) {
        return;
    }
    TEST.ASSERT.notEqual( _tab.getAttribute( "data-visibility-state" ), GS.CONST.VISIBILITY_STATE.DISABLED, "L'onglet Équipement ne devrait pas porter l'etat disabled sur page vide" );
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.StuffsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _pane = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "']" );
        TEST.ASSERT.notNull( _pane, "Le panneau Équipement devrait exister" );
        if ( !_pane ) {
            return;
        }
        // La barre : le + en tête (PREMIER enfant), les catégories qui
        // filtrent, l'encombrement porté a sa droite
        let _add_bar = _pane.querySelector( ".stuffs-add-bar" );
        TEST.ASSERT.notNull( _add_bar, "La barre devrait etre rendue" );
        if ( !_add_bar ) {
            return;
        }
        TEST.ASSERT.ok( _add_bar.firstElementChild.classList.contains( "stuffs-add-button" ), "Le + devrait ouvrir la barre (premier enfant), obtenu : [" + ( _add_bar.firstElementChild ? _add_bar.firstElementChild.className : "vide" ) + "]" );
        TEST.ASSERT.equal( _pane.querySelectorAll( ".stuffs-add-button" ).length, 1, "Un seul + devrait vivre dans la fenêtre, obtenu : " + _pane.querySelectorAll( ".stuffs-add-button" ).length );
        let _bulk_total = _pane.querySelector( ".stuffs-bulk-total" );
        TEST.ASSERT.equal( _bulk_total ? _bulk_total.textContent : null, TEST_stuffsBulkText( 0 ), "L'encombrement porté devrait etre 0 sur page vide, obtenu : [" + ( _bulk_total ? _bulk_total.textContent : "null" ) + "]" );
        // La jauge surmonte une ligne de label « Encombrement … X / max »
        // (affichage du prototype), la valeur dorée vit dans cette ligne
        let _bulk_label = _pane.querySelector( ".stuffs-bulk-label" );
        TEST.ASSERT.notNull( _bulk_label, "La barre d'encombrement devrait porter sa ligne de label sous la jauge" );
        if ( _bulk_label ) {
            TEST.ASSERT.equal( _bulk_label.querySelector( ".stuffs-bulk-label-text" ) ? _bulk_label.querySelector( ".stuffs-bulk-label-text" ).textContent : null, "Encombrement", "Le label devrait lire « Encombrement », obtenu : [" + ( _bulk_label.querySelector( ".stuffs-bulk-label-text" ) ? _bulk_label.querySelector( ".stuffs-bulk-label-text" ).textContent : "null" ) + "]" );
            TEST.ASSERT.ok( _bulk_label.contains( _bulk_total ), "La valeur « porté / max » devrait vivre dans la ligne de label, sous la jauge" );
        }
        // La jauge range : piste 0 → 2×max (le max à mi-piste), curseur à 0
        let _bulk_range = _pane.querySelector( ".stuffs-bulk-range" );
        TEST.ASSERT.notNull( _bulk_range, "La jauge (input range) devrait etre rendue dans la barre" );
        if ( _bulk_range ) {
            let _max0 = CONTROLLER.Character.current_character.getStuffs().getBulkMax( CONTROLLER.Character.current_character );
            TEST.ASSERT.equal( _bulk_range.getAttribute( "type" ), "range", "La jauge devrait etre un input range, obtenu : [" + _bulk_range.getAttribute( "type" ) + "]" );
            TEST.ASSERT.equal( _bulk_range.getAttribute( "max" ), "" + ( 2 * _max0 ), "La piste devrait aller à 2×max (" + ( 2 * _max0 ) + "), obtenu : [" + _bulk_range.getAttribute( "max" ) + "]" );
            TEST.ASSERT.equal( _bulk_range.value, "0", "Le curseur devrait etre à 0 sur page vide, obtenu : [" + _bulk_range.value + "]" );
            TEST.ASSERT.equal( _bulk_range.parentElement.getAttribute( "data-bulk-state" ), "ok", "L'état de la jauge devrait etre ok, obtenu : [" + _bulk_range.parentElement.getAttribute( "data-bulk-state" ) + "]" );
        }
        // Les graduations surplombent les seuils de couleur de la piste :
        // 0, max (mi-piste), 2×max (fin de piste)
        let _ticks = _pane.querySelector( ".stuffs-bulk-ticks" );
        TEST.ASSERT.notNull( _ticks, "Les graduations devraient surplomber la jauge" );
        if ( _ticks ) {
            let _tick_spans = _ticks.querySelectorAll( ".stuffs-bulk-tick" );
            let _max_gauge  = CONTROLLER.Character.current_character.getStuffs().getBulkMax( CONTROLLER.Character.current_character );
            TEST.ASSERT.equal( _tick_spans.length, 3, "Trois graduations devraient exister (0 / max / 2×max), obtenu : " + _tick_spans.length );
            if ( _tick_spans.length === 3 ) {
                TEST.ASSERT.equal( _tick_spans[ 0 ].textContent, "0", "La graduation de début devrait lire 0, obtenu : [" + _tick_spans[ 0 ].textContent + "]" );
                TEST.ASSERT.equal( _tick_spans[ 1 ].textContent, "" + _max_gauge, "La graduation du milieu devrait lire le max (" + _max_gauge + "), obtenu : [" + _tick_spans[ 1 ].textContent + "]" );
                TEST.ASSERT.equal( _tick_spans[ 2 ].textContent, "" + ( 2 * _max_gauge ), "La graduation de fin devrait lire 2×max (" + ( 2 * _max_gauge ) + "), obtenu : [" + _tick_spans[ 2 ].textContent + "]" );
            }
        }
        // Les catégories : Tous + une puce par emplacement, comptes à 0,
        // la puce Tous active par défaut (la data porte l'état)
        let _filters = _pane.querySelectorAll( ".stuffs-add-bar .stuffs-location-filter" );
        let _visible = TEST_visibleLocations();
        TEST.ASSERT.equal( _filters.length, _visible.length + 1, "La barre devrait porter Tous + une puce par emplacement visible (" + ( _visible.length + 1 ) + "), obtenu : " + _filters.length );
        TEST.ASSERT.equal( _filters.length ? _filters[ 0 ].getAttribute( "data-location" ) : null, STUFF.FILTER_ALL, "La premiere puce devrait etre Tous, obtenu : [" + ( _filters.length ? _filters[ 0 ].getAttribute( "data-location" ) : "null" ) + "]" );
        TEST.ASSERT.equal( _filters.length ? _filters[ 0 ].getAttribute( "data-selected" ) : null, "true", "La puce Tous devrait etre active par défaut, obtenu : [" + ( _filters.length ? _filters[ 0 ].getAttribute( "data-selected" ) : "null" ) + "]" );
        let _stuffs_domain = CONTROLLER.Character.current_character.getStuffs();
        for ( let _l = 0; _l < _filters.length; _l++ ) {
            if ( _filters[ _l ].getAttribute( "data-location" ) !== STUFF.FILTER_ALL ) {
                TEST.ASSERT.equal( _filters[ _l ].getAttribute( "data-selected" ), "false", "Seule Tous devrait etre active sur page vide" );
                let _loc_key = _filters[ _l ].getAttribute( "data-location" );
                let _count   = _stuffs_domain.getStuffsByLocation( _loc_key ).length;
                TEST.ASSERT.ok( _filters[ _l ].textContent.indexOf( "(" + _count + ")" ) !== -1, "La puce " + _loc_key + " devrait compter " + _count + " entrée(s), obtenu : [" + _filters[ _l ].textContent + "]" );
            }
        }
        // Une section par emplacement VISIBLE (STUFF.LOCATIONS moins les
        // hidden), chacune titrée ; en refonte cartes il n'y a PLUS d'entête
        // de colonnes, et une section vide n'affiche qu'une ligne pointillée
        // compacte « Rien ici » + « + Ajouter » (la section Équipé porte la
        // ceinture de base : elle n'est pas vide)
        let _sections = _pane.querySelectorAll( ".stuffs-section" );
        TEST.ASSERT.equal( _sections.length, _visible.length, "L'onglet devrait rendre une section par emplacement visible (" + _visible.length + "), obtenu : " + _sections.length );
        for ( let _s = 0; _s < _sections.length && _s < _visible.length; _s++ ) {
            TEST.ASSERT.equal( _sections[ _s ].getAttribute( "data-location" ), _visible[ _s ].key, "La section " + _s + " devrait porter l'emplacement " + _visible[ _s ].key + ", obtenu : [" + _sections[ _s ].getAttribute( "data-location" ) + "]" );
            TEST.ASSERT.equal( _sections[ _s ].querySelectorAll( ".stuffs-entries-header" ).length, 0, "Plus d'entête de colonnes en refonte cartes, obtenu : " + _sections[ _s ].querySelectorAll( ".stuffs-entries-header" ).length + " dans " + _visible[ _s ].key );
            let _expected_cards = _stuffs_domain.getStuffsByLocation( _visible[ _s ].key ).length;
            TEST.ASSERT.equal( _sections[ _s ].querySelectorAll( ".stuffs-entry" ).length, _expected_cards, "Cartes de la section " + _visible[ _s ].key + " = les entrées du domaine (" + _expected_cards + "), obtenu : " + _sections[ _s ].querySelectorAll( ".stuffs-entry" ).length );
            let _empty = _sections[ _s ].querySelector( ".stuffs-empty" );
            if ( _expected_cards === 0 ) {
                TEST.ASSERT.notNull( _empty, "La section vide " + _visible[ _s ].key + " devrait porter son état vide compact" );
                if ( _empty ) {
                    TEST.ASSERT.equal( _empty.getAttribute( "data-location" ), _visible[ _s ].key, "L'état vide devrait porter son emplacement" );
                    TEST.ASSERT.notNull( _empty.querySelector( ".stuffs-empty-add" ), "L'état vide devrait porter son « + Ajouter »" );
                }
            }
            else {
                TEST.ASSERT.isNull( _empty, "La section pleine " + _visible[ _s ].key + " ne devrait pas porter d'état vide" );
            }
        }
        // Le filtre n'affiche que sa section, Tous les rend toutes
        TEST_stuffsClickLocationFilter( "equipped" );
        return TEST.wait().then( function () {
            let _filtered_sections = _pane.querySelectorAll( ".stuffs-section" );
            TEST.ASSERT.equal( _filtered_sections.length, 1, "Le filtre Équipé devrait laisser une seule section, obtenu : " + _filtered_sections.length );
            TEST.ASSERT.equal( _filtered_sections.length ? _filtered_sections[ 0 ].getAttribute( "data-location" ) : null, "equipped", "La section filtrée devrait etre Équipé" );
            let _equipped_filter = _pane.querySelector( ".stuffs-add-bar .stuffs-location-filter[data-location='equipped']" );
            TEST.ASSERT.equal( _equipped_filter ? _equipped_filter.getAttribute( "data-selected" ) : null, "true", "La puce Équipé devrait etre active, obtenu : [" + ( _equipped_filter ? _equipped_filter.getAttribute( "data-selected" ) : "null" ) + "]" );
            TEST_stuffsClickLocationFilter( STUFF.FILTER_ALL );
            return TEST.wait();
        } ).then( function () {
            TEST.ASSERT.equal( _pane.querySelectorAll( ".stuffs-section" ).length, TEST_visibleLocations().length, "Le filtre Tous devrait rendre toutes les sections visibles, obtenu : " + _pane.querySelectorAll( ".stuffs-section" ).length );
            // Le + ouvre la BIBLIOTHÈQUE sur le sujet Équipement : une
            // carte par entrée du dataset, chacune avec son « + », les
            // chips de type = Tous + une par catégorie — rien n'est créé
            TEST_stuffsOpenAddLibrary();
            return TEST.wait().then( function () {
                let _character      = CONTROLLER.Character.current_character;
                TEST.ASSERT.equal( _character.windows.getActiveWindow().getName(), CHARACTER.LibraryWindow.NAME, "Le + devrait basculer sur la Bibliothèque, obtenu : " + _character.windows.getActiveWindow().getName() );
                let _window_dom     = TEST_libraryWindowDom();
                TEST.ASSERT.notNull( _window_dom, "La fenêtre Bibliothèque devrait etre rendue" );
                if ( !_window_dom ) {
                    return;
                }
                let _active_subject = _window_dom.querySelector( ".library-subject-btn.active" );
                TEST.ASSERT.notNull( _active_subject, "Un sujet devrait etre actif" );
                TEST.ASSERT.equal( _active_subject ? _active_subject.textContent : null, "Équipement", "Le sujet actif devrait etre Équipement, obtenu : [" + ( _active_subject ? _active_subject.textContent : "null" ) + "]" );
                let _chips          = _window_dom.querySelectorAll( ".library-subject-types .library-filter-btn" );
                TEST.ASSERT.equal( _chips.length, STUFF.KINDS.length + 1, "Les chips devraient porter Tous + une par catégorie (" + ( STUFF.KINDS.length + 1 ) + "), obtenu : " + _chips.length );
                let _expected       = 0;
                for ( let _i = 0, _size_i = STUFFS.length; _i < _size_i; _i++ ) {
                    if ( STUFFS[ _i ] && STUFFS[ _i ].name ) {
                        _expected++;
                    }
                }
                let _cards          = TEST_libraryCards();
                TEST.ASSERT.equal( _cards.length, _expected, "Une carte par entrée du dataset (" + _expected + "), obtenu : " + _cards.length );
                TEST.ASSERT.equal( _window_dom.querySelectorAll( ".library-card-add" ).length, _expected, "Chaque carte devrait porter son « + »" );
                TEST.ASSERT.equal( _character.getStuffs().getSize(), 1, "Ouvrir la Bibliothèque ne devrait rien créer (seule la ceinture de base existe), obtenu : " + _character.getStuffs().getSize() );
                // Retour sur l'onglet Équipement par le clic d'onglet
                return TEST.clickTab( ".character-sheet-windows", CHARACTER.StuffsWindow.NAME ).then( function () {
                    return TEST.wait();
                } );
            } );
        } );
    } );
} );

TEST.RUNNER.register( "[STUFFS] épée longue = sac à dos + roue crantée équipé + popup objet", function () {
    let _pane = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "']" );
    TEST.ASSERT.notNull( _pane, "Pre-condition : panneau Équipement ouvert" );
    if ( !_pane ) {
        return;
    }
    // Ajout par la BIBLIOTHÈQUE : le + de la barre bascule sur le sujet
    // Équipement, l'Entrée sur la zone de recherche pose le filtre « épée
    // longue », le « + » de la carte pose l'objet — la feuille revient
    // d'elle-meme sur l'onglet Équipement, l'épée au Sac à dos (défaut)
    return TEST_stuffsAddViaLibrary( "Épée longue" ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        TEST.ASSERT.equal( _character.windows.getActiveWindow().getName(), CHARACTER.StuffsWindow.NAME, "Le « + » de la carte devrait ramener sur l'onglet Équipement, obtenu : " + _character.windows.getActiveWindow().getName() );
        let _entry_dom = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-section[data-location='backpack'] .stuffs-entry[data-value='Épée longue']" );
        TEST.ASSERT.notNull( _entry_dom, "L'épée longue devrait etre rendue dans la section Sac à dos après Valider, fenêtre : " + TEST_stuffsDiagnosis() );
        let _stuff_object = _character.getStuffs().getContentByUUID( "weapon__Épée longue" );
        TEST.ASSERT.notNull( _stuff_object, "L'épée longue devrait vivre dans le conteneur (weapon__Épée longue)" );
        if ( !_entry_dom || !_stuff_object ) {
            return;
        }
        // Le sac à dos en LISTE : l'entrée est une LIGNE dans la liste de la section
        TEST.ASSERT.ok( _entry_dom.parentElement.classList.contains( "stuffs-entries" ) && _entry_dom.parentElement.classList.contains( "stuffs-entries--list" ), "La ligne devrait vivre dans la liste .stuffs-entries--list de sa section, obtenu : [" + _entry_dom.parentElement.className + "]" );
        TEST.ASSERT.equal( _entry_dom.parentElement.parentElement.querySelectorAll( ".stuffs-empty" ).length, 0, "La section pleine ne devrait plus porter l'état vide" );
        TEST.ASSERT.equal( _stuff_object.location, "backpack", "L'emplacement vide au Valider devrait retomber au Sac à dos (PF2 : ce qui n'est ni équipé ni entreposé se porte), obtenu : [" + _stuff_object.location + "]" );
        let _sword_chars = _entry_dom.querySelector( ".stuffs-entry-chars" );
TEST.ASSERT.notNull( _sword_chars, "L'entrée d'arme devrait porter sa colonne de caractéristiques" );
TEST.ASSERT.ok( _sword_chars && _sword_chars.textContent.indexOf( "Dégâts" ) !== -1 && _sword_chars.textContent.indexOf( STUFFS.getFieldValue( "Épée longue", "Dégâts" ) ) !== -1, "L'entrée d'arme devrait porter ses Dégâts libellés, obtenu : [" + ( _sword_chars ? _sword_chars.textContent : "null" ) + "]" );
TEST.ASSERT.ok( _sword_chars && _sword_chars.textContent.indexOf( "Mains" ) !== -1, "L'entrée d'arme devrait porter ses Mains libellées, obtenu : [" + ( _sword_chars ? _sword_chars.textContent : "null" ) + "]" );
        let _sword_traits = STUFFS.getTraits( "Épée longue" );
        let _trait_chips  = _entry_dom.querySelectorAll( ".stuffs-entry-trait" );
        TEST.ASSERT.ok( _sword_traits.length > 0, "Pre-condition : l'épée longue porte des traits scrapés" );
        TEST.ASSERT.equal( _trait_chips.length, _sword_traits.length, "La ligne devrait porter une chip par trait de l'objet, attendu : " + _sword_traits.length + ", obtenu : " + _trait_chips.length );
        for ( let t = 0, _size_t = _sword_traits.length; t < _size_t; t++ ) {
            TEST.ASSERT.ok( _entry_dom.querySelector( ".stuffs-entry-trait" ) && _entry_dom.querySelector( ".stuffs-entry-traits" ).textContent.indexOf( _sword_traits[ t ] ) !== -1, "La chip du trait « " + _sword_traits[ t ] + " » devrait etre rendue, obtenu : [" + ( _entry_dom.querySelector( ".stuffs-entry-traits" ) ? _entry_dom.querySelector( ".stuffs-entry-traits" ).textContent : "null" ) + "]" );
        }
        let _sword_quantity_input = _entry_dom.querySelector( ".stuffs-entry-quantity" );
        TEST.ASSERT.isNull( _sword_quantity_input, "La quantité 1 ne devrait PAS s'afficher (affichage « quantité : X » seulement au-delà de 1, jamais d'input dans la liste)" );
        // Le GLYPHE du type ouvre la ligne (retour utilisateur : le type
        // se lit d'un coup d'oeil), l'infobulle porte son nom
        let _kind_cell = _entry_dom.querySelector( ".stuffs-entry-kind" );
        TEST.ASSERT.ok( _entry_dom.querySelector( ".stuffs-entry-object" ) && _entry_dom.querySelector( ".stuffs-entry-object" ).firstElementChild === _kind_cell, "L'icône du type devrait être À CÔTÉ DU NOM (premier enfant de la cellule objet), obtenu : [" + ( _entry_dom.querySelector( ".stuffs-entry-object" ) && _entry_dom.querySelector( ".stuffs-entry-object" ).firstElementChild ? _entry_dom.querySelector( ".stuffs-entry-object" ).firstElementChild.className : "vide" ) + "]" );
        TEST.ASSERT.equal( _kind_cell ? _kind_cell.textContent : null, STUFF.ICONS.weapon, "L'icône de l'épée devrait etre le glyphe des armes, obtenu : [" + ( _kind_cell ? _kind_cell.textContent : "null" ) + "]" );
        TEST.ASSERT.equal( _kind_cell ? _kind_cell.getAttribute( "title" ) : null, "Armes", "L'infobulle de l'icône devrait porter le nom du type, obtenu : [" + ( _kind_cell ? _kind_cell.getAttribute( "title" ) : "null" ) + "]" );
        // La ligne pose ses zones par grid-area, mais le DOM garde son ordre de
        // construction (cellule objet d'abord, roue en dernier)
        let _entry_cells = _entry_dom.children;
        TEST.ASSERT.ok( _entry_cells.length >= 5 && _entry_cells[ 0 ].classList.contains( "stuffs-col-object" ), "La ligne du sac devrait commencer par sa cellule objet, obtenu : [" + _entry_dom.innerHTML.slice( 0, 120 ) + "…]" );
        TEST.ASSERT.ok( _entry_cells[ _entry_cells.length - 1 ].classList.contains( "stuffs-col-actions" ), "La roue crantée devrait etre la DERNIÈRE cellule de la ligne, obtenu : [" + _entry_cells[ _entry_cells.length - 1 ].className + "]" );
        TEST.ASSERT.isNull( _entry_dom.querySelector( ".stuffs-card-top" ), "Une ligne du sac ne porte PAS de rangée du haut (plus de vignette)" );
        TEST.ASSERT.ok( _entry_dom.classList.contains( "stuffs-row--clickable" ), "La ligne du sac devrait porter la classe cliquable (clic = équiper)" );
        TEST.ASSERT.ok( _entry_dom.querySelector( ".stuffs-entry-bulk" ) && ! _entry_dom.querySelector( ".stuffs-entry-quantity" ), "La ligne devrait porter son encombrement en lecture, et PAS sa quantité à 1" );
        TEST.ASSERT.equal( _entry_dom.querySelector( ".stuffs-entry-bulk" ).textContent, STUFFS.getFieldValue( "Épée longue", "bulk" ), "L'entrée devrait porter son encombrement inline, obtenu : [" + _entry_dom.querySelector( ".stuffs-entry-bulk" ).textContent + "]" );
        TEST.ASSERT.notNull( _entry_dom.querySelector( ".stuffs-entry-edit" ), "L'entrée devrait porter sa roue crantée d'édition" );
        // L'encombrement porté suit l'ajout : croisé avec le domaine
        let _bulk_total = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-bulk-total" );
        TEST.ASSERT.equal( _bulk_total.textContent, TEST_stuffsBulkText( Math.round( STUFFS.parseBulk( "Épée longue" ) * 10 ) / 10 ), "L'encombrement porté devrait compter l'épée au sac à dos PLEIN (seul l'équipé est allégé), obtenu : [" + _bulk_total.textContent + "]" );
        let _bulk_range2 = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-bulk-range" );
        if ( _bulk_range2 ) {
            let _c2  = CONTROLLER.Character.current_character;
            let _m2  = _c2.getStuffs().getBulkMax( _c2 );
            let _t2  = _c2.getStuffs().getBulkTotal( STUFF.CARRIED_LOCATIONS );
            TEST.ASSERT.equal( parseFloat( _bulk_range2.value ), Math.min( _t2, 2 * _m2 ), "Le curseur de la jauge devrait suivre le total porté, obtenu : [" + _bulk_range2.value + "] pour un total de " + _t2 );
        }
        // La ROUE CRANTÉE ouvre l'édition : l'emplacement courant
        // s'affiche, choisir Équipé valide et déplace l'entrée
        TEST_stuffsOpenEditPopup( "weapon", "Épée longue" );
        return TEST.wait().then( function () {
            let _edit_popup = document.querySelector( "body > .popup .stuffs-edit-popup" );
            TEST.ASSERT.notNull( _edit_popup, "La popup d'édition devrait s'ouvrir sur la roue crantée" );
            if ( !_edit_popup ) {
                return;
            }
            // Les boutons vivent EN BAS de la popup (retour utilisateur :
            // ils chevauchaient le titre), jamais dans le titre
            TEST.ASSERT.ok( _edit_popup.lastElementChild.classList.contains( "popup-up-actions" ), "La rangée d'actions devrait etre le DERNIER enfant de la popup (boutons en bas)" );
            TEST.ASSERT.isNull( _edit_popup.querySelector( ".title .popup-up-actions" ), "Aucune rangée d'actions ne devrait vivre dans le titre" );
            let _edit_location_label = _edit_popup.querySelector( ".stuffs-form-popup-location .single-select-selector-label" );
            TEST.ASSERT.equal( _edit_location_label.textContent, STUFF.getLocationData( "backpack" ).label, "L'édition devrait afficher l'emplacement courant de l'entrée, obtenu : [" + _edit_location_label.textContent + "]" );
            let _edit_place_row = _edit_popup.querySelector( ".stuffs-form-popup-place" );
            TEST.ASSERT.notOk( _edit_place_row && _edit_place_row.offsetParent, "La ligne lieu ne devrait pas s'afficher sur l'édition d'un objet non entreposé, obtenu : [" + ( _edit_place_row ? "affichée" : "absente" ) + "]" );
            TEST_stuffsEditPickLocation( "equipped" );
            return TEST.wait().then( function () {
                TEST_stuffsValidateEditPopup();
                return TEST.wait();
            } );
        } );
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        TEST.ASSERT.isNull( document.querySelector( "body > .popup .stuffs-edit-popup" ), "La popup d'édition devrait etre refermée apres Valider" );
        let _entry_after = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-section[data-location='equipped'] .stuffs-entry[data-value='Épée longue']" );
        TEST.ASSERT.notNull( _entry_after, "L'épée devrait vivre dans la section Équipé apres l'édition, fenêtre : " + TEST_stuffsDiagnosis() );
        TEST.ASSERT.equal( _character.getStuffs().getContentByUUID( "weapon__Épée longue" ).location, "equipped", "Le domaine devrait porter l'épée équipée, obtenu : [" + _character.getStuffs().getContentByUUID( "weapon__Épée longue" ).location + "]" );
        // Le "?" ouvre la popup objet (données scrapées) — le sélecteur
        // de la feuille pour une popup OUVERTE est l'overlay en phase
        // RUNNING, la popup refermée reste au DOM masquée
        let _info = _entry_after ? _entry_after.querySelector( ".stuffs-entry-info" ) : null;
        TEST.ASSERT.notNull( _info, "L'entrée devrait porter son ?" );
        if ( !_info ) {
            return;
        }
        _info.click();
        let _overlay       = document.querySelector( ".popup-overlay[data-current-phase='RUNNING']" );
        TEST.ASSERT.notNull( _overlay, "La popup objet devrait etre ouverte (overlay RUNNING)" );
        let _popup_title = _overlay ? _overlay.querySelector( ".popup-title" ) : null;
        TEST.ASSERT.equal( _popup_title ? _popup_title.textContent : null, "Épée longue", "La popup devrait afficher le nom de l'objet, obtenu : [" + ( _popup_title ? _popup_title.textContent : "null" ) + "]" );
        // Les champs de type scrapés vivent dans la popup : croisés
        // avec le domaine
        let _popup_text     = _overlay ? _overlay.textContent : "";
        // La popup affiche les valeurs DU DOMAINE (l'emplacement scrapé y
        // est traduit en libellé) : on compare au rendu, pas au brut
        let _item_info      = STUFFS.getItemInformation( "Épée longue" );
        let _item_details   = _item_info ? _item_info.details : [];
        let _detail_fields  = STUFF.getKindData( "weapon" ).detail_fields;
        for ( let _f = 0, _size_f = _detail_fields.length; _f < _size_f; _f++ ) {
            let _expected = null;
            for ( let _d = 0, _size_d = _item_details.length; _d < _size_d; _d++ ) {
                if ( _item_details[ _d ].label === _detail_fields[ _f ] ) {
                    _expected = _item_details[ _d ].value;
                    break;
                }
            }
            if ( _expected ) {
                TEST.ASSERT.ok( _popup_text.indexOf( String( _expected ) ) !== -1, "La popup devrait porter le champ " + _detail_fields[ _f ] + " affiché [" + _expected + "]" );
            }
        }
        CONTROLLER.Main.doActionAfter( "event__popup__close", { "param__popup__uuid": "stuff__Épée longue" } );
            TEST.ASSERT.equal( _overlay.getAttribute( "data-current-phase" ), "HIDDEN_TO_STRING", "La popup devrait passer en phase masquee apres fermeture" );
        // L'ÉDITION porte TOUT (retour utilisateur) : la quantité et
            // les caractéristiques du type s'y règlent — la valeur
            // saisie SURCHARGE le scrapé, un input vidé retombe dessus
        TEST_stuffsOpenEditPopup( "weapon", "Épée longue" );
        return TEST.wait().then( function () {
                let _edit_popup = document.querySelector( "body > .popup .stuffs-edit-popup" );
                TEST.ASSERT.notNull( _edit_popup, "La popup d'édition devrait s'ouvrir sur la roue crantée" );
                if ( !_edit_popup ) {
                    return;
                }
                let _quantity_input = _edit_popup.querySelector( ".stuffs-edit-popup-quantity-input" );
                TEST.ASSERT.isNull( _quantity_input, "Pas de champ quantité sur un objet non empilable (équipé, encombrement 1 >= 1) — exemplaire distinct, obtenu : [" + ( _quantity_input ? _quantity_input.value : "absent" ) + "]" );
                let _damage_row = _edit_popup.querySelector( ".stuffs-edit-popup-char-row[data-field=" + JSON.stringify( "Dégâts" ) + "]" );
                TEST.ASSERT.notNull( _damage_row, "L'édition devrait porter la rangée Dégâts de son type" );
                let _damage_input = _damage_row ? _damage_row.querySelector( "input" ) : null;
                TEST.ASSERT.equal( _damage_input ? _damage_input.value : null, STUFFS.getFieldValue( "Épée longue", "Dégâts" ), "Le champ Dégâts part de la valeur scrapée, obtenu : [" + ( _damage_input ? _damage_input.value : "null" ) + "]" );
                if ( _damage_input ) {
                    _damage_input.value = "2d6+";
                }
                TEST_stuffsValidateEditPopup();
                return TEST.wait();
            } ).then( function () {
                let _sword_object = _character.getStuffs().getContentByUUID( "weapon__Épée longue" );
                TEST.ASSERT.equal( _sword_object ? _sword_object.quantity : null, 1, "Un objet non empilable reste à quantité 1 (pas de champ quantité à éditer), obtenu : " + ( _sword_object ? _sword_object.quantity : "null" ) );
                TEST.ASSERT.equal( _sword_object ? _sword_object.getCharacteristicValue( "Dégâts" ) : null, "2d6+", "La caractéristique saisie devrait surcharger le scrapé, obtenu : [" + ( _sword_object ? _sword_object.getCharacteristicValue( "Dégâts" ) : "null" ) + "]" );
                let _entry_with_override = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-section[data-location='equipped'] .stuffs-entry[data-value='Épée longue']" );
                TEST.ASSERT.ok( _entry_with_override && _entry_with_override.textContent.indexOf( "2d6+" ) !== -1, "La ligne devrait porter la caractéristique surchargée, obtenu : [" + ( _entry_with_override ? _entry_with_override.textContent : "null" ) + "]" );
                // La quantité ne s'affiche PAS sur un objet équipé (retour
                // utilisateur) — elle vit toujours dans le domaine (assert
                // ci-dessus) et dans la popup d'édition
                TEST.ASSERT.isNull( _entry_with_override ? _entry_with_override.querySelector( ".stuffs-entry-quantity" ) : null, "La quantité ne devrait PAS s'afficher sur la carte d'un objet ÉQUIPÉ, obtenu : [" + ( _entry_with_override && _entry_with_override.querySelector( ".stuffs-entry-quantity" ) ? _entry_with_override.querySelector( ".stuffs-entry-quantity" ).textContent : "absente" ) + "]" );
                // Un objet équipé pèse 1 unité : l'encombrement porté suit
                let _bulk_with_stack = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-bulk-total" );
                TEST.ASSERT.equal( _bulk_with_stack.textContent, TEST_stuffsBulkText( STUFFS.getCarriedBulk( Math.round( STUFFS.parseBulk( "Épée longue" ) * 10 ) / 10 ) ), "L'encombrement porté devrait compter UNE seule épée équipée, obtenu : [" + _bulk_with_stack.textContent + "]" );
                // Save → load : la surcharge et la quantité survivent
                let _reloaded_sword_save = new CHARACTER.Current();
                _reloaded_sword_save.updateData( _character.getDataToSave() );
                let _reloaded_sword = _reloaded_sword_save.getStuffs().getContentByUUID( "weapon__Épée longue" );
                TEST.ASSERT.equal( _reloaded_sword ? _reloaded_sword.quantity : null, 1, "La quantité 1 de l'objet équipé devrait survivre a la relecture, obtenu : " + ( _reloaded_sword ? _reloaded_sword.quantity : "null" ) );
                TEST.ASSERT.equal( _reloaded_sword ? _reloaded_sword.getCharacteristicValue( "Dégâts" ) : null, "2d6+", "La surcharge de caractéristique devrait survivre a la relecture, obtenu : [" + ( _reloaded_sword ? _reloaded_sword.getCharacteristicValue( "Dégâts" ) : "null" ) + "]" );
                // Un input VIDÉ retombe sur la valeur scrapée, la quantité
                // revenue remet l'encombrement du test suivant
                TEST_stuffsOpenEditPopup( "weapon", "Épée longue" );
                return TEST.wait().then( function () {
                    let _edit_popup_back = document.querySelector( "body > .popup .stuffs-edit-popup" );
                    let _damage_back     = _edit_popup_back ? _edit_popup_back.querySelector( ".stuffs-edit-popup-char-row[data-field=" + JSON.stringify( "Dégâts" ) + "] input" ) : null;
                    let _quantity_back   = _edit_popup_back ? _edit_popup_back.querySelector( ".stuffs-edit-popup-quantity-input" ) : null;
                    if ( _damage_back ) {
                        _damage_back.value = "";
                    }
                    if ( _quantity_back ) {
                        _quantity_back.value = "1";
                    }
                    TEST_stuffsValidateEditPopup();
                    return TEST.wait();
                } ).then( function () {
                    let _sword_back = _character.getStuffs().getContentByUUID( "weapon__Épée longue" );
                    TEST.ASSERT.equal( _sword_back ? _sword_back.getCharacteristicValue( "Dégâts" ) : null, STUFFS.getFieldValue( "Épée longue", "Dégâts" ), "Une caractéristique vidée devrait retomber sur la valeur scrapée, obtenu : [" + ( _sword_back ? _sword_back.getCharacteristicValue( "Dégâts" ) : "null" ) + "]" );
                    TEST.ASSERT.equal( _sword_back ? _sword_back.quantity : null, 1, "La quantité revenue devrait vivre dans le domaine, obtenu : " + ( _sword_back ? _sword_back.quantity : "null" ) );
                    // Le « + » de la carte sur un objet déjà possédé NON
                    // empilable (encombrement 1 >= 1) pose une entrée DISTINCTE
                    // au sac à dos (pas de quantité sur une arme, 2026-12-16)
                    return TEST_stuffsAddViaLibrary( "Épée longue" ).then( function () {
                        let _equipped_hors_ceinture = _character.getStuffs().getStuffsByLocation( "equipped" ).filter( function ( s ) { return s.value !== STUFF.BELT_ITEM_NAME; } );
                        TEST.ASSERT.equal( _equipped_hors_ceinture.length, 1, "L'épée équipée ne devrait pas bouger (hors ceinture de base), obtenu : " + _equipped_hors_ceinture.length );
                        TEST.ASSERT.equal( _character.getStuffs().getSize(), 3, "Une seconde épée longue devrait etre posée comme entrée DISTINCTE (serial), obtenu : " + _character.getStuffs().getSize() + " (ceinture + 2 épées)" );
                        let _sword_dup = _character.getStuffs().getContentByUUID( "weapon__Épée longue__1" );
                        TEST.ASSERT.notNull( _sword_dup, "Le doublon devrait porter le serial 1 dans son uuid (weapon__Épée longue__1)" );
                        if ( _sword_dup ) {
                            TEST.ASSERT.equal( _sword_dup.quantity, 1, "Un objet d'encombrement >= 1 a toujours quantité 1, obtenu : " + _sword_dup.quantity );
                            TEST.ASSERT.equal( _sword_dup.location, "backpack", "Le doublon part au sac à dos, obtenu : [" + _sword_dup.location + "]" );
                        }
                        // Retrait du doublon par son serial : la feuille revient
                        // à son état (les suites suivantes héritent de la feuille)
                        CONTROLLER.Character.current_character.doActionAfter( "event__stuff__remove", { "param__stuff__kind": "weapon", "param__stuff__value": "Épée longue", "param__stuff__serial": "1" } );
                        TEST.ASSERT.equal( _character.getStuffs().getSize(), 2, "Le retrait par serial devrait ramener UNE seule entrée hors ceinture, obtenu : " + _character.getStuffs().getSize() + " (ceinture + épée)" );
                        TEST.ASSERT.isNull( _character.getStuffs().getContentByUUID( "weapon__Épée longue__1" ), "Le doublon retiré ne devrait plus exister" );
                        // Un nom HORS dataset ne rend AUCUNE carte : rien à
                        // poser (la création au nom libre vivait dans la
                        // popup d'ajout, supprimée)
                        TEST_stuffsOpenAddLibrary();
                        return TEST.wait().then( function () {
                            TEST_libraryCommitFilterByEnter( "Zebulon le magnifique" );
                            return TEST.wait();
                        } ).then( function () {
                            let _window_dom = TEST_libraryWindowDom();
                            let _cards      = _window_dom ? TEST_libraryCards() : [];
                            TEST.ASSERT.equal( _cards.length, 0, "Un nom inconnu du dataset ne devrait rendre aucune carte, obtenu : " + _cards.length );
                            TEST.ASSERT.equal( _window_dom ? _window_dom.querySelectorAll( ".library-card-add" ).length : -1, 0, "Aucun « + » à cliquer pour un nom inconnu" );
                            TEST.ASSERT.equal( _character.getStuffs().getSize(), 2, "Rien ne devrait etre créé (ceinture + épée), obtenu : " + _character.getStuffs().getSize() );
                            return TEST.clickTab( ".character-sheet-windows", CHARACTER.StuffsWindow.NAME ).then( function () {
                                return TEST.wait();
                            } );
                        } );
                    } );
                } );
            } );
        } );
} );

TEST.RUNNER.register( "[STUFFS] armure entreposée = édition lieu/emplacement + fermeture popup apostrophe", function () {
    let _pane = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "']" );
    TEST.ASSERT.notNull( _pane, "Pre-condition : panneau Équipement ouvert" );
    if ( !_pane ) {
        return;
    }
    let _comment     = "Armure de la garde, transmission familiale";
    let _place       = "Coffre du manoir de Katapesh";
    let _place_edited = "Sous-sol de l'ordre du Chêne";
    // L'armure s'ajoute par la BIBLIOTHÈQUE (sujet Équipement), au sac à
    // dos par défaut — l'entreposage, le lieu et le commentaire se règlent
    // ENSUITE par la roue crantée (popup d'édition)
    return TEST_stuffsAddViaLibrary( "Armure d'écailles" ).then( function () {
        TEST_stuffsOpenEditPopup( "armor", "Armure d'écailles" );
        return TEST.wait().then( function () {
            let _popup_body     = document.querySelector( "body > .popup .stuffs-edit-popup .stuffs-form-popup-body" );
            TEST.ASSERT.notNull( _popup_body, "Pre-condition : popup d'édition ouverte" );
            if ( !_popup_body ) {
                return;
            }
            TEST_stuffsEditPickLocation( "stored" );
            return TEST.wait().then( function () {
                let _popup_body2    = document.querySelector( "body > .popup .stuffs-edit-popup .stuffs-form-popup-body" );
                let _location_label = _popup_body2.querySelector( ".stuffs-form-popup-location .single-select-selector-label" );
                TEST.ASSERT.equal( _location_label.textContent, STUFF.getLocationData( "stored" ).label, "L'emplacement choisi devrait s'afficher, obtenu : [" + _location_label.textContent + "]" );
                TEST.ASSERT.equal( _popup_body2.getAttribute( "data-stored" ), "true", "La ligne lieu devrait etre révélée sur entreposage, obtenu : [" + _popup_body2.getAttribute( "data-stored" ) + "]" );
                _popup_body2.querySelector( ".stuffs-form-popup-place-input" ).value = _place;
                _popup_body2.querySelector( ".stuffs-form-popup-comment-input" ).value = _comment;
                TEST_stuffsValidateEditPopup();
                return TEST.wait();
            } );
        } );
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        // Les noms d'objets portent des apostrophes : le sélecteur par
        // valeur embarque des guillemets doubles (JSON.stringify)
        let _entry_dom = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-section[data-location='stored'] .stuffs-entry[data-value=" + JSON.stringify( "Armure d'écailles" ) + "]" );
        TEST.ASSERT.notNull( _entry_dom, "L'armure devrait etre rendue dans la section Entreposé, fenêtre : " + TEST_stuffsDiagnosis() );
        if ( !_entry_dom ) {
            return;
        }
        let _armor_object = _character.getStuffs().getContentByUUID( "armor__Armure d'écailles" );
        TEST.ASSERT.notNull( _armor_object, "L'armure devrait vivre dans le conteneur (armor__Armure d'écailles)" );
        let _armor_chars = _entry_dom.querySelector( ".stuffs-entry-chars" );
TEST.ASSERT.notNull( _armor_chars, "L'entrée d'armure devrait porter sa colonne de caractéristiques" );
TEST.ASSERT.ok( _armor_chars && _armor_chars.textContent.indexOf( "CA bonus" ) !== -1 && _armor_chars.textContent.indexOf( STUFFS.getFieldValue( "Armure d'écailles", "CA bonus" ) ) !== -1, "L'entrée d'armure devrait porter son CA bonus libellé, obtenu : [" + ( _armor_chars ? _armor_chars.textContent : "null" ) + "]" );
        TEST.ASSERT.equal( _armor_object.location, "stored", "L'armure devrait etre entreposée dans le domaine, obtenu : [" + _armor_object.location + "]" );
        TEST.ASSERT.equal( _armor_object.place, _place, "Le lieu choisi dans l'édition devrait vivre dans le domaine, obtenu : [" + _armor_object.place + "]" );
        TEST.ASSERT.equal( _armor_object.comment, _comment, "Le commentaire devrait vivre dans le domaine, obtenu : [" + _armor_object.comment + "]" );
        // L'entreposé ne pèse pas sur le total PORTÉ de la barre : seule
        // l'épée (équipée au test précédent) y compte ; la section
        let _bulk_total = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-bulk-total" );
        TEST.ASSERT.equal( _bulk_total.textContent, TEST_stuffsBulkText( STUFFS.getCarriedBulk( Math.round( STUFFS.parseBulk( "Épée longue" ) * 10 ) / 10 ) ), "L'encombrement porté devrait compter l'épée seule (l'armure entreposée ne pèse pas), obtenu : [" + _bulk_total.textContent + "]" );
        // La FERMETURE de la popup d'information d'un objet APOSTROPHE :
        // le « x » et le clic sur le fond referment (regression —
        // l'uuid embarquait en inline, la quote du nom cassait le
        // handler)
        let _info = _entry_dom.querySelector( ".stuffs-entry-info" );
        TEST.ASSERT.notNull( _info, "L'entrée d'armure devrait porter son ?" );
        if ( !_info ) {
            return;
        }
        _info.click();
        let _overlay = document.querySelector( ".popup-overlay[data-current-phase='RUNNING']" );
        TEST.ASSERT.notNull( _overlay, "La popup objet devrait etre ouverte (overlay RUNNING)" );
        TEST.ASSERT.equal( _overlay.getAttribute( "data-popup-uuid" ), "stuff__Armure d'écailles", "L'overlay devrait porter son uuid en data-attribute, obtenu : [" + _overlay.getAttribute( "data-popup-uuid" ) + "]" );
        let _close_button = document.querySelector( ".popup-overlay[data-current-phase='RUNNING'] .popup-container [data-name='event__popup__close']" );
        TEST.ASSERT.notNull( _close_button, "La popup devrait porter son bouton x" );
        if ( _close_button ) {
            _close_button.click();
        }
        return TEST.wait().then( function () {
            TEST.ASSERT.equal( _overlay.getAttribute( "data-current-phase" ), "HIDDEN_TO_STRING", "Le clic sur le x devrait refermer la popup apostrophe, obtenu : [" + _overlay.getAttribute( "data-current-phase" ) + "]" );
            // Réouverture puis fermeture par le clic sur le FOND de
            // l'overlay (la cible du clic JS est l'overlay lui-meme)
            _info.click();
            let _overlay_again = document.querySelector( ".popup-overlay[data-current-phase='RUNNING']" );
            TEST.ASSERT.notNull( _overlay_again, "La popup objet réouverte devrait etre ouverte" );
            if ( _overlay_again ) {
                _overlay_again.click();
                TEST.ASSERT.equal( _overlay_again.getAttribute( "data-current-phase" ), "HIDDEN_TO_STRING", "Le clic sur le fond de l'overlay devrait refermer la popup apostrophe, obtenu : [" + _overlay_again.getAttribute( "data-current-phase" ) + "]" );
            }
            // L'édition modifie le lieu sur place (le titre suit) : le
            // lieu et le commentaire partent de l'état du domaine
            TEST_stuffsOpenEditPopup( "armor", "Armure d'écailles" );
            return TEST.wait().then( function () {
                let _edit_popup = document.querySelector( "body > .popup .stuffs-edit-popup" );
                TEST.ASSERT.notNull( _edit_popup, "La popup d'édition devrait s'ouvrir sur la roue crantée" );
                if ( !_edit_popup ) {
                    return;
                }
                TEST.ASSERT.equal( _edit_popup.querySelector( ".stuffs-edit-popup-name" ).textContent, "Armure d'écailles", "L'édition devrait afficher le nom de l'objet, obtenu : [" + _edit_popup.querySelector( ".stuffs-edit-popup-name" ).textContent + "]" );
                let _place_input = _edit_popup.querySelector( ".stuffs-form-popup-place-input" );
                TEST.ASSERT.ok( _place_input && _place_input.offsetParent, "La ligne lieu devrait s'afficher sur l'édition d'un objet entreposé" );
                TEST.ASSERT.equal( _place_input ? _place_input.value : null, _place, "Le lieu de l'édition devrait partir de l'état du domaine, obtenu : [" + ( _place_input ? _place_input.value : "null" ) + "]" );
                _place_input.value = _place_edited;
                TEST_stuffsValidateEditPopup();
                return TEST.wait();
            } );
        } );
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        let _armor_object = _character.getStuffs().getContentByUUID( "armor__Armure d'écailles" );
        TEST.ASSERT.equal( _armor_object ? _armor_object.place : null, _place_edited, "Le lieu modifié devrait vivre dans le domaine, obtenu : [" + ( _armor_object ? _armor_object.place : "null" ) + "]" );
        let _entry_stored = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-section[data-location='stored'] .stuffs-entry[data-value=" + JSON.stringify( "Armure d'écailles" ) + "]" );
        TEST.ASSERT.notNull( _entry_stored, "L'armure devrait rester dans la section Entreposé apres l'édition du lieu" );
        TEST.ASSERT.ok( _entry_stored && _entry_stored.getAttribute( "title" ).indexOf( _place_edited ) !== -1, "Le titre de l'entrée devrait porter le lieu édité, obtenu : [" + ( _entry_stored ? _entry_stored.getAttribute( "title" ) : "null" ) + "]" );
        let _comment_cell = _entry_stored ? _entry_stored.querySelector( ".stuffs-entry-comment" ) : null;
        TEST.ASSERT.equal( _comment_cell ? _comment_cell.textContent : null, _comment, "La colonne Commentaire devrait porter le commentaire de l'entrée, obtenu : [" + ( _comment_cell ? _comment_cell.textContent : "null" ) + "]" );
        // L'édition la ramène au Sac à dos : le total porté la compte,
        // le lieu vit toujours dans le domaine (il ne s'affiche que sur
        // entreposage) et se révèle au retour
        TEST_stuffsOpenEditPopup( "armor", "Armure d'écailles" );
        return TEST.wait().then( function () {
            TEST_stuffsEditPickLocation( "backpack" );
            return TEST.wait().then( function () {
                TEST_stuffsValidateEditPopup();
                return TEST.wait();
            } );
        } ).then( function () {
            let _entry_backpack = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-section[data-location='backpack'] .stuffs-entry[data-value=" + JSON.stringify( "Armure d'écailles" ) + "]" );
            TEST.ASSERT.notNull( _entry_backpack, "L'armure devrait vivre dans la section Sac à dos apres l'édition, fenêtre : " + TEST_stuffsDiagnosis() );
            let _bulk_with_armor = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-bulk-total" );
            let _expected        = STUFFS.getCarriedBulk( Math.round( STUFFS.parseBulk( "Épée longue" ) * 10 ) / 10 ) + Math.round( STUFFS.parseBulk( "Armure d'écailles" ) * 10 ) / 10;
            TEST.ASSERT.equal( _bulk_with_armor.textContent, TEST_stuffsBulkText( _expected ), "L'encombrement porté devrait compter l'armure revenue au sac à dos PLEIN (l'épée équipée reste allégée), obtenu : [" + _bulk_with_armor.textContent + "]" );
            TEST.ASSERT.equal( _character.getStuffs().getContentByUUID( "armor__Armure d'écailles" ).place, _place_edited, "Le lieu devrait survivre dans le domaine hors entreposage" );
            TEST_stuffsOpenEditPopup( "armor", "Armure d'écailles" );
            return TEST.wait().then( function () {
                let _edit_popup_back = document.querySelector( "body > .popup .stuffs-edit-popup" );
                let _place_input_back = _edit_popup_back ? _edit_popup_back.querySelector( ".stuffs-form-popup-place-input" ) : null;
                TEST.ASSERT.notOk( _place_input_back && _place_input_back.offsetParent, "La ligne lieu ne devrait pas s'afficher sur l'édition d'un objet non entreposé" );
                TEST_stuffsEditPickLocation( "stored" );
                return TEST.wait().then( function () {
                    TEST.ASSERT.ok( _place_input_back && _place_input_back.offsetParent, "La ligne lieu devrait se révéler au retour sur Entreposé" );
                    TEST.ASSERT.equal( _place_input_back ? _place_input_back.value : null, _place_edited, "Le lieu devrait survivre a l'aller-retour dans l'édition, obtenu : [" + ( _place_input_back ? _place_input_back.value : "null" ) + "]" );
                    TEST_stuffsValidateEditPopup();
                    return TEST.wait();
                } );
            } );
        } );
    } );
} );

TEST.RUNNER.register( "[STUFFS] consommable = empilement + save → load + vieux worn + retrait édité", function () {
    // Le consommable se pique du dataset : le trait décide, jamais le nom,
    // et il vit dans la zone autres objets (ni Dégâts ni CA bonus)
    let _consumable_name = null;
    for ( let _i = 0, _size_i = STUFFS.length; !_consumable_name && _i < _size_i; _i++ ) {
        if ( STUFFS.getKindKeyOfData( STUFFS[ _i ] ) === "other" && STUFFS[ _i ].traits.indexOf( STUFF.CONSUMABLE_TRAIT ) !== -1 ) {
            _consumable_name = STUFFS[ _i ].name;
        }
    }
    TEST.ASSERT.notNull( _consumable_name, "Le dataset devrait proposer un consommable de la zone autres objets" );
    if ( !_consumable_name ) {
        return;
    }
    let _pane = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "']" );
    TEST.ASSERT.notNull( _pane, "Pre-condition : panneau Équipement ouvert" );
    if ( !_pane ) {
        return;
    }
    // Ajout par la BIBLIOTHÈQUE (sujet Équipement), au Sac à dos par défaut
    return TEST_stuffsAddViaLibrary( _consumable_name ).then( function () {
        let _character     = CONTROLLER.Character.current_character;
        let _stuffs        = _character.getStuffs();
        let _stuff_before  = _stuffs.getContentByUUID( "other__" + _consumable_name );
        TEST.ASSERT.notNull( _stuff_before, "Le consommable devrait vivre dans le conteneur" );
        if ( !_stuff_before ) {
            return;
        }
        TEST.ASSERT.equal( _stuff_before.location, "backpack", "Le consommable devrait vivre au Sac à dos, obtenu : [" + _stuff_before.location + "]" );
        TEST.ASSERT.ok( _stuff_before.isConsumable(), "Le trait Consommable devrait porter la quantité" );
        TEST.ASSERT.equal( _stuff_before.quantity, 1, "Le premier Valider pose la quantité 1, obtenu : " + _stuff_before.quantity );
        // Le « + » de la carte empile les consommables déjà possédés
        // (l'emplacement par défaut reste le Sac à dos)
        return TEST_stuffsAddViaLibrary( _consumable_name ).then( function () {
            TEST.ASSERT.equal( _stuffs.getContentByUUID( "other__" + _consumable_name ).quantity, 2, "Le Valider sur un consommable possédé devrait empiler (quantité 2), obtenu : " + _stuffs.getContentByUUID( "other__" + _consumable_name ).quantity );
            TEST.ASSERT.equal( _stuffs.getContentByUUID( "other__" + _consumable_name ).location, "backpack", "L'empilement ne devrait pas déplacer l'entrée, obtenu : [" + _stuffs.getContentByUUID( "other__" + _consumable_name ).location + "]" );
            // La quantité se règle par la POPUP D'ÉDITION (retour
            // utilisateur : plus d'input dans la liste, l'édition vit
            // dans la configuration de la roue crantée) — l'ouverture,
            // le pick et le commit courent de façon synchrone par le bus
            TEST_stuffsOpenEditPopup( "other", _consumable_name );
            let _edit_quantity_input = document.querySelector( "body > .popup .stuffs-edit-popup .stuffs-edit-popup-quantity-input" );
            TEST.ASSERT.notNull( _edit_quantity_input, "L'édition devrait porter son champ quantité" );
            if ( !_edit_quantity_input ) {
                return;
            }
            _edit_quantity_input.value = "5";
            TEST_stuffsValidateEditPopup();
            TEST.ASSERT.equal( _stuffs.getContentByUUID( "other__" + _consumable_name ).quantity, 5, "La quantité modifiée devrait vivre dans le domaine, obtenu : " + _stuffs.getContentByUUID( "other__" + _consumable_name ).quantity );
            let _consumable_line = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-entry[data-value=" + JSON.stringify( _consumable_name ) + "]" );
            TEST.ASSERT.equal( _consumable_line ? _consumable_line.querySelector( ".stuffs-entry-quantity" ).textContent : null, "quantité : 5", "La ligne devrait afficher « quantité : 5 » en lecture, obtenu : [" + ( _consumable_line ? _consumable_line.querySelector( ".stuffs-entry-quantity" ).textContent : "null" ) + "]" );
            // Sans caractéristiques (autre type), la roue crantée garde
            // sa zone de carte (classe stuffs-col-actions = grid-area edit)
            let _consumable_gear = _consumable_line ? _consumable_line.querySelector( ".stuffs-entry-edit" ) : null;
            TEST.ASSERT.ok( _consumable_gear && _consumable_gear.classList.contains( "stuffs-col-actions" ), "La roue crantée d'une entrée sans caractéristiques devrait porter sa zone de carte explicite, obtenu : [" + ( _consumable_gear ? _consumable_gear.className : "pas de roue" ) + "]" );
            // L'encombrement porté suit en place : les consommables
            // comptent a l'unité, l'armure entreposée reste hors compte
            let _bulk_total = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-bulk-total" );
            let _expected   = STUFFS.getCarriedBulk( Math.round( STUFFS.parseBulk( "Épée longue" ) * 10 ) / 10 ) + Math.round( STUFFS.parseBulk( _consumable_name ) * 5 * 10 ) / 10;
            TEST.ASSERT.equal( _bulk_total.textContent, TEST_stuffsBulkText( _expected ), "L'encombrement porté devrait suivre la quantité en place (l'armure entreposée ne compte pas), obtenu : [" + _bulk_total.textContent + "]" );
            // Les puces de la barre comptent les entrées par emplacement
            let _filters = document.querySelectorAll( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-add-bar .stuffs-location-filter" );
            TEST.ASSERT.equal( _filters.length ? _filters[ 0 ].textContent : null, "Tous (" + _stuffs.getSize() + ")", "La puce Tous devrait compter toutes les entrées, obtenu : [" + ( _filters.length ? _filters[ 0 ].textContent : "null" ) + "]" );
            let _equipped_filter = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-add-bar .stuffs-location-filter[data-location='equipped']" );
            TEST.ASSERT.equal( _equipped_filter.textContent, STUFF.getLocationData( "equipped" ).label + " (" + _stuffs.getStuffsByLocation( "equipped" ).length + ")", "La puce Équipé devrait compter les entrées équipées, obtenu : [" + _equipped_filter.textContent + "]" );
            // Le filtre isole chaque catégorie : une section, les
            // entrées qui vont avec
            TEST_stuffsClickLocationFilter( "stored" );
            return TEST.wait().then( function () {
                let _filtered_sections = _pane.querySelectorAll( ".stuffs-section" );
                TEST.ASSERT.equal( _filtered_sections.length, 1, "Le filtre Entreposé devrait laisser une seule section, obtenu : " + _filtered_sections.length );
                if ( _filtered_sections.length ) {
                    TEST.ASSERT.equal( _filtered_sections[ 0 ].querySelectorAll( ".stuffs-entry" ).length, _stuffs.getStuffsByLocation( "stored" ).length, "La section filtrée devrait porter les entrées entreposées" );
                }
                TEST_stuffsClickLocationFilter( STUFF.FILTER_ALL );
                return TEST.wait();
            } ).then( function () {
                // Save → load : emplacements, quantités, lieux et
                // commentaires restaurés ; le format ne porte plus la
                // clé worn
                let _saved        = _character.getDataToSave();
                TEST.ASSERT.isArray( _saved.stuffs, "La sauvegarde devrait contenir stuffs" );
                for ( let _e = 0; _e < _saved.stuffs.length; _e++ ) {
                    TEST.ASSERT.notOk( _saved.stuffs[ _e ][ "worn" ] !== undefined, "La sauvegarde ne devrait plus porter la clé worn (l'emplacement la remplace)" );
                }
                let _reloaded     = new CHARACTER.Current();
                _reloaded.updateData( _saved );
                TEST.ASSERT.equal( _reloaded.getStuffs().getSize(), _stuffs.getSize(), "La relecture devrait restaurer tous les objets, obtenu : " + _reloaded.getStuffs().getSize() );
                let _sword_reloaded  = _reloaded.getStuffs().getContentByUUID( "weapon__Épée longue" );
                TEST.ASSERT.equal( _sword_reloaded ? _sword_reloaded.location : null, "equipped", "L'épée équipée devrait survivre a la relecture" );
                let _armor_reloaded  = _reloaded.getStuffs().getContentByUUID( "armor__Armure d'écailles" );
                TEST.ASSERT.equal( _armor_reloaded ? _armor_reloaded.location : null, "stored", "L'armure entreposée devrait survivre a la relecture" );
                TEST.ASSERT.equal( _armor_reloaded ? _armor_reloaded.place : null, "Sous-sol de l'ordre du Chêne", "Le lieu devrait survivre a la relecture, obtenu : [" + ( _armor_reloaded ? _armor_reloaded.place : "null" ) + "]" );
                TEST.ASSERT.equal( _armor_reloaded ? _armor_reloaded.comment : null, "Armure de la garde, transmission familiale", "Le commentaire de l'armure devrait survivre a la relecture" );
                let _consumable_reloaded = _reloaded.getStuffs().getContentByUUID( "other__" + _consumable_name );
                TEST.ASSERT.equal( _consumable_reloaded ? _consumable_reloaded.quantity : null, 5, "La quantité devrait survivre a la relecture, obtenu : " + ( _consumable_reloaded ? _consumable_reloaded.quantity : "null" ) );
                TEST.ASSERT.equal( _consumable_reloaded ? _consumable_reloaded.location : null, "backpack", "Le consommable devrait survivre au Sac à dos a la relecture" );
                // Les vieux save worn se relisent : porté → équipé, le
                // reste → sac à dos (l'emplacement d'avant l'ère des
                // catégories)
                let _legacy        = new CHARACTER.Current();
                _legacy.updateData( { "stuffs": [ { "kind": "weapon", "value": "Épée longue", "quantity": null, "worn": true, "comment": null }, { "kind": "other", "value": _consumable_name, "quantity": 3, "worn": false, "comment": null } ] } );
                let _legacy_sword  = _legacy.getStuffs().getContentByUUID( "weapon__Épée longue" );
                TEST.ASSERT.equal( _legacy_sword ? _legacy_sword.location : null, "equipped", "Un vieux save worn:true devrait se relire équipé, obtenu : [" + ( _legacy_sword ? _legacy_sword.location : "null" ) + "]" );
                let _legacy_consumable = _legacy.getStuffs().getContentByUUID( "other__" + _consumable_name );
                TEST.ASSERT.equal( _legacy_consumable ? _legacy_consumable.location : null, "backpack", "Un vieux save worn:false devrait se relire au Sac à dos, obtenu : [" + ( _legacy_consumable ? _legacy_consumable.location : "null" ) + "]" );
                TEST.ASSERT.equal( _legacy_consumable ? _legacy_consumable.quantity : null, 3, "La quantité du vieux save devrait survivre, obtenu : " + ( _legacy_consumable ? _legacy_consumable.quantity : "null" ) );
                // L'encombrement porté du domaine : épée + consommable x5,
                // l'armure entreposée hors compte
                TEST.ASSERT.equal( _stuffs.getBulkTotal( STUFF.CARRIED_LOCATIONS ), _expected, "Le total porté du domaine devrait croiser l'affichage, obtenu : " + _stuffs.getBulkTotal( STUFF.CARRIED_LOCATIONS ) );
                // Retrait PAR LA POPUP D'ÉDITION (la roue crantée remplace
                // la croix de la liste) : l'entrée et le domaine suivent,
                // le total rend la place du consommable
                TEST_stuffsOpenEditPopup( "other", _consumable_name );
                return TEST.wait().then( function () {
                    let _edit_popup = document.querySelector( "body > .popup .stuffs-edit-popup" );
                    TEST.ASSERT.notNull( _edit_popup, "La popup d'édition du consommable devrait s'ouvrir sur la roue crantée" );
                    TEST_stuffsRemoveEditPopup();
                    return TEST.wait();
                } ).then( function () {
                    TEST.ASSERT.isNull( _stuffs.getContentByUUID( "other__" + _consumable_name ), "Le consommable devrait etre retiré du conteneur" );
                    TEST.ASSERT.isNull( document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-entry[data-value=" + JSON.stringify( _consumable_name ) + "]" ), "Le consommable ne devrait plus etre rendu apres le retrait" );
                    TEST.ASSERT.isNull( document.querySelector( "body > .popup .stuffs-edit-popup" ), "La popup d'édition devrait etre refermée apres le retrait" );
                    let _bulk_after = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-bulk-total" );
                    TEST.ASSERT.equal( _bulk_after.textContent, TEST_stuffsBulkText( STUFFS.getCarriedBulk( Math.round( STUFFS.parseBulk( "Épée longue" ) * 10 ) / 10 ) ), "L'encombrement porté devrait rendre la place du consommable au retrait, obtenu : [" + _bulk_after.textContent + "]" );
                } );
            } );
        } );
    } );
} );

TEST.RUNNER.register( "[STUFFS] catégories : boucliers avec les armures, potions, parchemin de tous les sorts", function () {
    let _pane = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "']" );
    TEST.ASSERT.notNull( _pane, "Pre-condition : panneau Équipement ouvert" );
    if ( !_pane ) {
        return;
    }
    let _stuffs   = CONTROLLER.Character.current_character.getStuffs();
    let _start_nb = _stuffs.getSize();
    // Les noms viennent des options classées du dataset (le classifieur
    // décide : la Solidité fait les boucliers, les préfixes font la
    // potion)
    // Les boucliers vivent AVEC les armures (retour utilisateur) : le
    // bouclier se pique des options des armures, celui qui porte
    // Solidité — le champ bouclier rend sur la ligne des armures
    let _armor_options = STUFFS.getKindOptions( "armor" );
    let _shield_name   = null;
    for ( let _i = 0, _size_i = _armor_options.length; _i < _size_i && !_shield_name; _i++ ) {
        if ( STUFFS.getFieldValue( _armor_options[ _i ].name, "Solidité" ) ) {
            _shield_name = _armor_options[ _i ].name;
        }
    }
    TEST.ASSERT.notNull( _shield_name, "Les armures devraient contenir les boucliers (un porteur de Solidité dans leurs options)" );
    if ( !_shield_name ) {
        return;
    }
    let _potion_name = STUFFS.getKindOptions( "potion" )[ 0 ].name;
    let _scroll_name = STUFFS.getKindOptions( "scroll" )[ 0 ].name;
    // Trois ajouts par la BIBLIOTHÈQUE : bouclier, potion, parchemin
    return TEST_stuffsAddViaLibrary( _shield_name ).then( function () {
        // Le bouclier vit dans la catégorie des ARMURES, la ligne porte
        // sa Solidité (le champ bouclier rend sur les lignes d'armures,
        // les armures n'en portent pas)
        let _shield_object = _stuffs.getContentByUUID( "armor__" + _shield_name );
        TEST.ASSERT.notNull( _shield_object, "Le bouclier devrait vivre dans le conteneur (armor__" + _shield_name + ")" );
        TEST.ASSERT.equal( _shield_object ? _shield_object.kind : null, "armor", "Le bouclier devrait porter la catégorie des armures, obtenu : [" + ( _shield_object ? _shield_object.kind : "null" ) + "]" );
        let _shield_entry = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-entry[data-value=" + JSON.stringify( _shield_name ) + "]" );
        TEST.ASSERT.ok( _shield_entry && _shield_entry.textContent.indexOf( "Solidité" ) !== -1 && _shield_entry.textContent.indexOf( STUFFS.getFieldValue( _shield_name, "Solidité" ) ) !== -1, "La ligne du bouclier devrait porter sa Solidité libellée, obtenu : [" + ( _shield_entry ? _shield_entry.textContent : "null" ) + "]" );
        // La potion vit dans SA catégorie, la ligne porte son Niveau (la
        // clé scrapée "level" se lit "Niveau")
        return TEST_stuffsAddViaLibrary( _potion_name );
    } ).then( function () {
        let _potion_object = _stuffs.getContentByUUID( "potion__" + _potion_name );
        TEST.ASSERT.notNull( _potion_object, "La potion devrait vivre dans le conteneur (potion__" + _potion_name + ")" );
        let _potion_entry = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-entry[data-value=" + JSON.stringify( _potion_name ) + "]" );
        let _potion_level = _potion_object ? _potion_object.getCharacteristicValue( "Niveau" ) : null;
        TEST.ASSERT.ok( _potion_entry && _potion_entry.textContent.indexOf( "Niveau" ) !== -1 && _potion_level && _potion_entry.textContent.indexOf( _potion_level ) !== -1, "La ligne de la potion devrait porter son Niveau libellé, obtenu : [" + ( _potion_entry ? _potion_entry.textContent : "null" ) + "]" );
        // Le parchemin du dataset s'ajoute pareil, la roue crantée lui
        // pose ensuite son rang par la caractéristique Niveau
        return TEST_stuffsAddViaLibrary( _scroll_name );
    } ).then( function () {
        let _scroll_object = _stuffs.getContentByUUID( "scroll__" + _scroll_name );
        TEST.ASSERT.notNull( _scroll_object, "Le parchemin devrait vivre dans le conteneur (scroll__" + _scroll_name + ")" );
        TEST.ASSERT.equal( _scroll_object ? _scroll_object.kind : null, "scroll", "Le parchemin devrait porter SA catégorie, obtenu : [" + ( _scroll_object ? _scroll_object.kind : "null" ) + "]" );
        TEST_stuffsOpenEditPopup( "scroll", _scroll_name );
        return TEST.wait();
    } ).then( function () {
        let _edit_popup = document.querySelector( "body > .popup .stuffs-edit-popup" );
        TEST.ASSERT.notNull( _edit_popup, "La popup d'édition du parchemin devrait s'ouvrir" );
        let _level_input = _edit_popup ? _edit_popup.querySelector( ".stuffs-edit-popup-char-row[data-field=" + JSON.stringify( "Niveau" ) + "] input" ) : null;
        TEST.ASSERT.notNull( _level_input, "L'édition d'un parchemin devrait porter sa rangée Niveau" );
        if ( _level_input ) {
            _level_input.value = "3";
        }
        TEST_stuffsValidateEditPopup();
        return TEST.wait();
    } ).then( function () {
        let _scroll_object = _stuffs.getContentByUUID( "scroll__" + _scroll_name );
        TEST.ASSERT.equal( _scroll_object ? _scroll_object.getCharacteristicValue( "Niveau" ) : null, "3", "Le parchemin édité devrait porter SA caractéristique Niveau, obtenu : [" + ( _scroll_object ? _scroll_object.getCharacteristicValue( "Niveau" ) : "null" ) + "]" );
        let _scroll_entry = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-entry[data-value=" + JSON.stringify( _scroll_name ) + "]" );
        TEST.ASSERT.ok( _scroll_entry && _scroll_entry.textContent.indexOf( "Niveau" ) !== -1 && _scroll_entry.textContent.indexOf( "3" ) !== -1, "La ligne du parchemin devrait porter son Niveau édité, obtenu : [" + ( _scroll_entry ? _scroll_entry.textContent : "null" ) + "]" );
        TEST.ASSERT.equal( _stuffs.getSize(), _start_nb + 3, "Le test devrait avoir posé ses trois entrées, obtenu : " + ( _stuffs.getSize() - _start_nb ) + " — fenêtre : " + TEST_stuffsDiagnosis() );
    } );
} );

TEST.RUNNER.register( "[STUFFS] encombrement max + warning + erreur via compteur", function () {
    let _pane = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "']" );
    TEST.ASSERT.notNull( _pane, "Pre-condition : panneau Équipement ouvert" );
    if ( !_pane ) {
        return;
    }
    let _character = CONTROLLER.Character.current_character;
    let _stuffs    = _character.getStuffs();
    let _window    = _character.windows.getActiveWindow();
    TEST.ASSERT.notNull( _window, "Pre-condition : une fenêtre active" );
    if ( !_window ) {
        return;
    }
    TEST.ASSERT.equal( _window.getName(), CHARACTER.StuffsWindow.NAME, "La fenêtre active devrait etre Équipement, obtenu : " + _window.getName() );
    // L'objet le plus LÉGER du dataset (bulk > 0) sert à pousser le poids
    // par la quantité : on traverse le warning (over) avant l'erreur
    let _heavy      = null;
    let _heavy_bulk = Infinity;
    for ( let _i = 0, _size_i = STUFFS.length; _i < _size_i; _i++ ) {
        let _bulk = STUFFS.parseBulk( STUFFS[ _i ].name );
        if ( _bulk > 0 && _bulk < _heavy_bulk ) {
            _heavy_bulk = _bulk;
            _heavy      = STUFFS[ _i ];
        }
    }
    TEST.ASSERT.notNull( _heavy, "Le dataset devrait proposer un objet avec un petit bulk" );
    if ( !_heavy ) {
        return;
    }
    let _heavy_kind = STUFFS.getKindKeyOfData( _heavy );
    let _bulk_max   = _stuffs.getBulkMax( _character );
    // État courant : le texte du div porte « porté / max », la data porte l'état
    let _bulk_total = _stuffs.getBulkTotal( STUFF.CARRIED_LOCATIONS );
    let _bulk_div   = _pane.querySelector( ".stuffs-bulk-total" );
    TEST.ASSERT.equal( _bulk_div ? _bulk_div.textContent : null, TEST_stuffsBulkText( _bulk_total ), "La barre devrait lire « porté / max », obtenu : [" + ( _bulk_div ? _bulk_div.textContent : "null" ) + "]" );
    // Le compteur du domaine se répercute sur la fenêtre (contrat compteur)
    TEST.ASSERT.equal( _window.getCounter( "bulk" ) ? _window.getCounter( "bulk" ).getValue() : null, _bulk_total, "Le compteur bulk de la fenêtre devrait suivre le total porté, obtenu : " + ( _window.getCounter( "bulk" ) ? _window.getCounter( "bulk" ).getValue() : "null" ) );
    TEST.ASSERT.equal( _window.getCounter( GS.OBJECT.COUNTER_V2_CONST.TYPE.WARNINGS ).getValue(), _bulk_total > _bulk_max ? 1 : 0, "Le compteur warnings de la fenêtre devrait refléter l'état courant, obtenu : " + _window.getCounter( GS.OBJECT.COUNTER_V2_CONST.TYPE.WARNINGS ).getValue() );
    // On pousse le poids au-delà du max par la quantité (geste bus réel)
    CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": _heavy_kind, "param__stuff__value": _heavy.name, "param__stuff__location": "backpack" } );
    let _quantity = 1;
    while ( _stuffs.getBulkTotal( STUFF.CARRIED_LOCATIONS ) <= _bulk_max && _quantity < 1000 ) {
        _quantity++;
        CONTROLLER.Character.doActionAfter( "event__stuff__edit_quantity", { "param__stuff__kind": _heavy_kind, "param__stuff__value": _heavy.name, "param__stuff__quantity": _quantity } );
    }
    // Première quantité qui dépasse le max : l'état final encombré y revient
    let _quantity_over = _quantity;
    _bulk_total = _stuffs.getBulkTotal( STUFF.CARRIED_LOCATIONS );
    TEST.ASSERT.ok( _bulk_total > _bulk_max, "Le poids porté devrait dépasser le max (" + _bulk_max + "), obtenu : " + _bulk_total );
    _bulk_div   = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-bulk-total" );
    TEST.ASSERT.equal( _bulk_div ? _bulk_div.getAttribute( "data-bulk-state" ) : null, "over", "L'état devrait passer en warning (over), obtenu : [" + ( _bulk_div ? _bulk_div.getAttribute( "data-bulk-state" ) : "null" ) + "]" );
    TEST.ASSERT.equal( _bulk_div ? _bulk_div.textContent : null, TEST_stuffsBulkText( _bulk_total ), "La barre devrait suivre le dépassement, obtenu : [" + ( _bulk_div ? _bulk_div.textContent : "null" ) + "]" );
    TEST.ASSERT.equal( _window.getCounter( GS.OBJECT.COUNTER_V2_CONST.TYPE.WARNINGS ).getValue(), 1, "Le compteur warnings de la fenêtre devrait valoir 1, obtenu : " + _window.getCounter( GS.OBJECT.COUNTER_V2_CONST.TYPE.WARNINGS ).getValue() );
    TEST.ASSERT.equal( window.getComputedStyle( _bulk_div ).color, "rgb(255, 186, 11)", "La barre devrait virer au warning (--c-bulk-warning), obtenu : " + window.getComputedStyle( _bulk_div ).color );
    // Au-delà du double du max : erreur
    while ( _stuffs.getBulkTotal( STUFF.CARRIED_LOCATIONS ) <= 2 * _bulk_max && _quantity < 1000 ) {
        _quantity++;
        CONTROLLER.Character.doActionAfter( "event__stuff__edit_quantity", { "param__stuff__kind": _heavy_kind, "param__stuff__value": _heavy.name, "param__stuff__quantity": _quantity } );
    }
    _bulk_total = _stuffs.getBulkTotal( STUFF.CARRIED_LOCATIONS );
    TEST.ASSERT.ok( _bulk_total > 2 * _bulk_max, "Le poids porté devrait dépasser le double du max (" + ( 2 * _bulk_max ) + "), obtenu : " + _bulk_total );
    _bulk_div   = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-bulk-total" );
    TEST.ASSERT.equal( _bulk_div ? _bulk_div.getAttribute( "data-bulk-state" ) : null, "critical", "L'état devrait passer en erreur (critical), obtenu : [" + ( _bulk_div ? _bulk_div.getAttribute( "data-bulk-state" ) : "null" ) + "]" );
    TEST.ASSERT.equal( _window.getCounter( GS.OBJECT.COUNTER_V2_CONST.TYPE.ERRORS ).getValue(), 1, "Le compteur errors de la fenêtre devrait valoir 1, obtenu : " + _window.getCounter( GS.OBJECT.COUNTER_V2_CONST.TYPE.ERRORS ).getValue() );
    TEST.ASSERT.equal( window.getComputedStyle( _bulk_div ).color, "rgb(236, 87, 87)", "La barre devrait virer à l'erreur (--c-bulk-error), obtenu : " + window.getComputedStyle( _bulk_div ).color );
    // FIN EN ÉTAT ENCOMBRÉ (demande utilisateur : affichage à inspecter dans
    // le navigateur) : on redescend la quantité juste au-delà du max, l'objet
    // RESTE posé, la jauge reste en warning (ni ok ni critical)
    CONTROLLER.Character.doActionAfter( "event__stuff__edit_quantity", { "param__stuff__kind": _heavy_kind, "param__stuff__value": _heavy.name, "param__stuff__quantity": _quantity_over } );
    _bulk_total = _stuffs.getBulkTotal( STUFF.CARRIED_LOCATIONS );
    TEST.ASSERT.ok( _bulk_total > _bulk_max && _bulk_total <= 2 * _bulk_max, "Le poids devrait finir entre max et 2×max (état encombré), obtenu : " + _bulk_total + " pour un max de " + _bulk_max );
    _bulk_div   = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-bulk-total" );
    TEST.ASSERT.equal( _bulk_div ? _bulk_div.getAttribute( "data-bulk-state" ) : null, "over", "L'état final devrait etre encombré (over), obtenu : [" + ( _bulk_div ? _bulk_div.getAttribute( "data-bulk-state" ) : "null" ) + "]" );
    TEST.ASSERT.equal( _window.getCounter( GS.OBJECT.COUNTER_V2_CONST.TYPE.WARNINGS ).getValue(), 1, "Le compteur warnings devrait valoir 1 en état encombré, obtenu : " + _window.getCounter( GS.OBJECT.COUNTER_V2_CONST.TYPE.WARNINGS ).getValue() );
    TEST.ASSERT.equal( _window.getCounter( GS.OBJECT.COUNTER_V2_CONST.TYPE.ERRORS ).getValue(), 0, "Le compteur errors devrait etre à 0 (pas au-delà du double), obtenu : " + _window.getCounter( GS.OBJECT.COUNTER_V2_CONST.TYPE.ERRORS ).getValue() );
    let _bulk_range3 = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-bulk-range" );
    if ( _bulk_range3 ) {
        TEST.ASSERT.equal( parseFloat( _bulk_range3.value ), Math.min( _bulk_total, 2 * _bulk_max ), "Le curseur de la jauge devrait suivre l'état encombré, obtenu : [" + _bulk_range3.value + "] pour un total de " + _bulk_total );
    }
} );

// La jauge (input range) de la barre : curseur = total porté, piste
// 0 → 2×max (le max à mi-piste), état porté en data-bulk-state, lecture
// seule — et elle SUIT la Force (un boost d'ajustement monte le max)
TEST.RUNNER.register( "[STUFFS] jauge d'encombrement : valeur, max à mi-piste, état, suit la Force", function () {
    let _character = CONTROLLER.Character.current_character;
    let _stuffs    = _character.getStuffs();
    let _pane      = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "']" );
    TEST.ASSERT.notNull( _pane, "Pre-condition : panneau Équipement rendu" );
    if ( !_pane ) {
        return;
    }
    let _range     = _pane.querySelector( ".stuffs-bulk-range" );
    let _box       = _pane.querySelector( ".stuffs-bulk" );
    TEST.ASSERT.notNull( _range, "La jauge (input range) devrait etre rendue dans la barre" );
    TEST.ASSERT.notNull( _box, "Le conteneur de la jauge devrait exister" );
    if ( !_range || !_box ) {
        return;
    }
    let _max       = _stuffs.getBulkMax( _character );
    let _total     = _stuffs.getBulkTotal( STUFF.CARRIED_LOCATIONS );
    TEST.ASSERT.equal( _range.getAttribute( "min" ), "0", "La piste devrait commencer à 0, obtenu : [" + _range.getAttribute( "min" ) + "]" );
    TEST.ASSERT.equal( _range.getAttribute( "max" ), "" + ( 2 * _max ), "La piste devrait aller à 2×max (max à mi-piste), obtenu : [" + _range.getAttribute( "max" ) + "]" );
    TEST.ASSERT.equal( parseFloat( _range.value ), Math.min( _total, 2 * _max ), "Le curseur devrait valoir le total porté (clampé à 2×max), obtenu : [" + _range.value + "] pour un total de " + _total );
    let _state     = _total > 2 * _max ? "critical" : ( _total > _max ? "over" : "ok" );
    TEST.ASSERT.equal( _box.getAttribute( "data-bulk-state" ), _state, "L'état de la jauge devrait suivre le domaine, obtenu : [" + _box.getAttribute( "data-bulk-state" ) + "]" );
    TEST.ASSERT.equal( window.getComputedStyle( _range ).pointerEvents, "none", "La jauge devrait etre en lecture seule (non déplaçable au curseur), obtenu : " + window.getComputedStyle( _range ).pointerEvents );
    // La forme carrée (border-radius 2px piste + curseur) est purement CSS,
    // à contrôler visuellement dans le navigateur (cssRules est inaccessible
    // en file:// et le computed style du pseudo-élément n'est pas fiable)
    // Un boost de Force via l'onglet Ajustements monte le max : la jauge suit
    let _for_mod_before = _character.getCharacteristics().getContentByUUID( "FOR" ).getModifierValue();
    CONTROLLER.Character.doActionAfter( "event__adjustment__add", { "param__adjustment__kind": "characteristic_boost", "param__adjustment__value": "Force", "param__adjustment__explanation": "Test jauge" } );
    let _max_after      = _stuffs.getBulkMax( _character );
    TEST.ASSERT.equal( _max_after, 10 + _for_mod_before + 1, "Le max devrait monter de 1 avec le boost de Force, obtenu : " + _max_after );
    TEST.ASSERT.equal( _range.getAttribute( "max" ), "" + ( 2 * _max_after ), "La piste de la jauge devrait suivre le nouveau max, obtenu : [" + _range.getAttribute( "max" ) + "]" );
    let _tick_mid = _pane.querySelector( ".stuffs-bulk-tick-mid" );
    TEST.ASSERT.equal( _tick_mid ? _tick_mid.textContent : null, "" + _max_after, "La graduation du milieu devrait suivre le nouveau max, obtenu : [" + ( _tick_mid ? _tick_mid.textContent : "null" ) + "]" );
    let _bulk_text = _pane.querySelector( ".stuffs-bulk-total" );
    TEST.ASSERT.equal( _bulk_text ? _bulk_text.textContent : null, TEST_stuffsBulkText( _total ), "Le texte 'porté / max' devrait suivre le nouveau max, obtenu : [" + ( _bulk_text ? _bulk_text.textContent : "null" ) + "]" );
    // Retrait du boost : le max redescend
    CONTROLLER.Character.doActionAfter( "event__adjustment__remove", { "param__adjustment__kind": "characteristic_boost", "param__adjustment__value": "Force" } );
    TEST.ASSERT.equal( _range.getAttribute( "max" ), "" + ( 2 * _max ), "Le retrait du boost devrait rendre le max à sa valeur, obtenu : [" + _range.getAttribute( "max" ) + "]" );
    TEST.ASSERT.equal( _tick_mid ? _tick_mid.textContent : null, "" + _max, "La graduation du milieu devrait revenir à l'ancien max, obtenu : [" + ( _tick_mid ? _tick_mid.textContent : "null" ) + "]" );
} );

// Affichage encombré (over) : la jauge à mi-piste+, onglet Équipement actif
// (état intermediaire du run — le VRAI état final est posé par
// scenario_equipement_complet, dernier scénario de tests.html)
TEST.RUNNER.register( "[STUFFS] affichage encombré (over) : jauge past mi-piste, onglet Équipement actif", function () {
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.StuffsWindow.NAME ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        let _stuffs    = _character.getStuffs();
        TEST.ASSERT.equal( _character.windows.getActiveWindow().getName(), CHARACTER.StuffsWindow.NAME, "L'onglet Équipement devrait etre actif en fin de run, obtenu : " + _character.windows.getActiveWindow().getName() );
        let _max       = _stuffs.getBulkMax( _character );
        let _total     = _stuffs.getBulkTotal( STUFF.CARRIED_LOCATIONS );
        TEST.ASSERT.ok( _total > _max && _total <= 2 * _max, "Le personnage devrait finir encombré (entre max et 2×max), obtenu : " + _total + " / " + _max );
        let _pane      = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "']" );
        let _range     = _pane ? _pane.querySelector( ".stuffs-bulk-range" ) : null;
        let _box       = _pane ? _pane.querySelector( ".stuffs-bulk" ) : null;
        let _text      = _pane ? _pane.querySelector( ".stuffs-bulk-total" ) : null;
        TEST.ASSERT.equal( _box ? _box.getAttribute( "data-bulk-state" ) : null, "over", "La jauge devrait etre en état over, obtenu : [" + ( _box ? _box.getAttribute( "data-bulk-state" ) : "null" ) + "]" );
        TEST.ASSERT.equal( _range ? parseFloat( _range.value ) : null, Math.min( _total, 2 * _max ), "Le curseur devrait valoir le total porté, obtenu : [" + ( _range ? _range.value : "null" ) + "]" );
        TEST.ASSERT.equal( _range ? _range.getAttribute( "max" ) : null, "" + ( 2 * _max ), "La piste devrait aller à 2×max, obtenu : [" + ( _range ? _range.getAttribute( "max" ) : "null" ) + "]" );
        TEST.ASSERT.equal( _text ? _text.textContent : null, TEST_stuffsBulkText( _total ), "La barre devrait lire le total encombré, obtenu : [" + ( _text ? _text.textContent : "null" ) + "]" );
    } );
} );

// Le défaut « investi » est parti : un modèle au NOM LIBRE (hors dataset,
// donc sans usage scrapé) n'a aucun emplacement du corps (getSlot() = null),
// affiché « -- » dans la case « none » du schéma Équipé et dans le
// sélecteur de la popup d'édition (l'option vide remet à zéro
// un slot posé) — une ligne du sac ne porte plus de label d'emplacement
TEST.RUNNER.register( "[STUFFS] slot par défaut « -- » : nom libre hors dataset = aucun slot", function () {
    // Un modèle AU NOM LIBRE (hors dataset) n'a aucun usage scrapé
    let _name = "Gros caillou porte-bonheur";
    TEST.ASSERT.isNull( STUFFS.getByName( _name ), "Le nom devrait etre hors dataset" );
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.StuffsWindow.NAME ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "other", "param__stuff__value": _name } );
        return TEST.wait();
    } ).then( function () {
        let _entry = CONTROLLER.Character.current_character.getStuffs().getContentByUUID( "other__" + _name );
        TEST.ASSERT.notNull( _entry, "L'objet « autre » devrait etre posé" );
        if ( !_entry ) {
            return;
        }
        TEST.ASSERT.equal( _entry.getSlot(), null, "Aucun slot par défaut « invested » : getSlot() devrait valoir null, obtenu : " + _entry.getSlot() );
        let _card = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-entry[data-kind='other'][data-value=" + JSON.stringify( _name ) + "]" );
        let _slot_text = _card && _card.querySelector( ".stuffs-card-slot" ) ? _card.querySelector( ".stuffs-card-slot" ).textContent : null;
        TEST.ASSERT.isNull( _slot_text, "Une ligne du sac ne porte plus de label d'emplacement (plus de vignette), obtenu : [" + _slot_text + "]" );
        CONTROLLER.Character.doActionAfter( "event__stuff__equip", { "param__stuff__kind": "other", "param__stuff__value": _name } );
        return TEST.wait();
    } ).then( function () {
        let _slot = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-section[data-location='equipped'] .stuffs-slot[data-slot='none']" );
        TEST.ASSERT.notNull( _slot, "La case « none » devrait exister dans le schéma Équipé" );
        let _label = _slot && _slot.querySelector( ".stuffs-slot-label" ) ? _slot.querySelector( ".stuffs-slot-label" ).textContent : null;
        TEST.ASSERT.equal( _label, "--", "La case devrait etre titrée « -- », obtenu : [" + _label + "]" );
        TEST_stuffsOpenEditPopup( "other", _name );
        return TEST.wait();
    } ).then( function () {
        let _header = document.querySelector( "body > .popup .stuffs-edit-popup .stuffs-form-popup-slot .single-select-selector-label" );
        let _header_text = _header ? _header.textContent : null;
        TEST.ASSERT.equal( _header_text, "--", "Le sélecteur « Emplacement du corps » devrait afficher « -- », obtenu : [" + _header_text + "]" );
        TEST_stuffsValidateEditPopup();
        return TEST.wait();
    } ).then( function () {
        // Retrait : laisser la suite propre
        TEST_stuffsOpenEditPopup( "other", _name );
        return TEST.wait().then( function () {
            TEST_stuffsRemoveEditPopup();
            return TEST.wait();
        } );
    } );
} );

TEST.RUNNER.register( "[TRAITS] traits scrapés traduits en FR (« Two-hand » -> « Deux-mains ») + popup de trait résolue, repli normalisé sur l'ancienne valeur anglaise", function () {
    // Donnée : une arme à deux mains porte les traits FR (fix scraper : clés à tirets normalisées)
    let _traits = STUFFS.getTraits( "Bâton" );
    TEST.ASSERT.ok( _traits.indexOf( "Deux-mains" ) !== -1, "Le Bâton devrait porter le trait « Deux-mains », obtenu : " + JSON.stringify( _traits ) );
    TEST.ASSERT.ok( _traits.indexOf( "Deux-mains d8" ) !== -1, "Le Bâton devrait porter « Deux-mains d8 », obtenu : " + JSON.stringify( _traits ) );
    TEST.ASSERT.ok( _traits.indexOf( "Two-hand" ) === -1 && _traits.indexOf( "Two-handd8" ) === -1, "Plus aucun trait anglais « Two-hand(d8) », obtenu : " + JSON.stringify( _traits ) );
    let _key = null;
    for ( let i = 0, _size_i = LIBRARY_TRAITS.length; i < _size_i; i++ ) {
        if ( LIBRARY_TRAITS[ i ].name === "Deux-mains" ) { _key = LIBRARY_TRAITS[ i ].key; }
    }
    TEST.ASSERT.notNull( _key, "Pré-condition : le trait « Deux-mains » existe dans LIBRARY_TRAITS" );
    // Popup du trait FR : description non vide
    CONTROLLER.Main.doActionAfter( "event__show_information__trait", { "param__trait__name": "Deux-mains" } );
    return TEST.wait().then( function () {
        let _overlay = document.querySelector( ".popup-overlay[data-current-phase='RUNNING']" );
        TEST.ASSERT.notNull( _overlay, "La popup du trait « Deux-mains » devrait s'ouvrir" );
        if ( _overlay ) {
            let _desc = _overlay.querySelector( ".popup-description" );
            TEST.ASSERT.ok( _desc && _desc.textContent.length > 20, "La description du trait devrait être non vide, obtenue : [" + ( _desc ? _desc.textContent.slice( 0, 60 ) : "null" ) + "]" );
        }
        CONTROLLER.Main.doActionAfter( "event__popup__close", { "param__popup__uuid": "trait__" + _key } );
        return TEST.wait();
    } ).then( function () {
        // Repli : un vieux save porte encore la valeur anglaise « Two-hand » -> repli normalisé, description retrouvée
        CONTROLLER.Main.doActionAfter( "event__show_information__trait", { "param__trait__name": "Two-hand" } );
        return TEST.wait();
    } ).then( function () {
        let _overlay = document.querySelector( ".popup-overlay[data-current-phase='RUNNING']" );
        TEST.ASSERT.notNull( _overlay, "La popup devrait s'ouvrir même pour l'ancienne valeur anglaise « Two-hand » (repli normalisé)" );
        if ( _overlay ) {
            let _desc = _overlay.querySelector( ".popup-description" );
            TEST.ASSERT.ok( _desc && _desc.textContent.length > 20, "Le repli normalisé devrait retrouver la description du trait, obtenue : [" + ( _desc ? _desc.textContent.slice( 0, 60 ) : "null" ) + "]" );
            CONTROLLER.Main.doActionAfter( "event__popup__close", { "param__popup__uuid": "trait__" + _key } );
            return TEST.wait();
        }
    } );
} );

TEST.RUNNER.register( "[STUFFS] objets maison (STUFFS_CUSTOM : merge dans STUFFS, custom gagne, tag home_made)", function () {
    // l'exemple du fichier custom est présent dans STUFFS (merge au chargement)
    let _billes = STUFFS.getByName( "Billes de fronde (x10)" );
    TEST.ASSERT.notNull( _billes, "L'objet maison « Billes de fronde (x10) » est dans STUFFS" );
    if ( _billes ) {
        TEST.ASSERT.equal( STUFFS.getKindKeyOfData( _billes ), "other", "Classé « Autres objets », obtenu : " + STUFFS.getKindKeyOfData( _billes ) );
        TEST.ASSERT.ok( STUFFS.hasTrait( "Billes de fronde (x10)", "home_made" ), "Le tag home_made est posé" );
        TEST.ASSERT.ok( STUFFS.hasTrait( "Billes de fronde (x10)", "Consommable" ), "Le trait Consommable est posé (empilable)" );
    }
    // idem pour les flèches (munitions d’arc/arbalète)
    let _fleches = STUFFS.getByName( "Flèches (x10)" );
    TEST.ASSERT.notNull( _fleches, "L’objet maison « Flèches (x10) » est dans STUFFS" );
    if ( _fleches ) {
        TEST.ASSERT.equal( STUFFS.getKindKeyOfData( _fleches ), "other", "Flèches classées « Autres objets », obtenu : " + STUFFS.getKindKeyOfData( _fleches ) );
        TEST.ASSERT.ok( STUFFS.hasTrait( "Flèches (x10)", "home_made" ), "Le tag home_made est posé sur les flèches" );
        TEST.ASSERT.ok( STUFFS.hasTrait( "Flèches (x10)", "Consommable" ), "Le trait Consommable est posé sur les flèches (empilable)" );
        TEST.ASSERT.equal( STUFFS.priceToPc( _fleches ), 10, "1 pa = 10 pc, obtenu : " + STUFFS.priceToPc( _fleches ) );
    }
    // collision de nom : le custom écrase l'entrée scrapée, sans doublon
    let _snapshot = JSON.parse( JSON.stringify( STUFFS.getByName( "Dague" ) ) );
    STUFFS_CUSTOM.push( { "name": "Dague", "price": "999 po", "traits": [ "home_made" ] } );
    STUFFS_APPLY_CUSTOM();
    let _dague = STUFFS.getByName( "Dague" );
    TEST.ASSERT.equal( _dague.price, "999 po", "Le custom gagne sur la collision de nom, obtenu : " + _dague.price );
    TEST.ASSERT.equal( STUFFS.filter( function ( e ) { return e && e.name === "Dague"; } ).length, 1, "Pas de doublon après le merge" );
    // restauration de l'entrée scrapée pour la suite des scénarios
    STUFFS_CUSTOM.pop();
    for ( let i = 0, _size_i = STUFFS.length; i < _size_i; i++ ) {
        if ( STUFFS[ i ] && STUFFS[ i ].name === "Dague" ) {
            STUFFS[ i ] = _snapshot;
        }
    }
    TEST.ASSERT.equal( STUFFS.getByName( "Dague" ).price, _snapshot.price, "Restauration de l'entrée scrapée, obtenu : " + STUFFS.getByName( "Dague" ).price );
} );

TEST.RUNNER.register( "[STUFFS] objet encombrant ×N = N entrées distinctes (serial), le léger empile encore", function () {
    let _character = CONTROLLER.Character.current_character;
    let _stuffs    = _character.getStuffs();
    if ( !_character || !_stuffs ) {
        return;
    }
    let _start_size = _stuffs.getSize();
    let _name = "Arbalète"; // encombrement 1
    let _kind = "weapon";
    // Le loot livre 3 arbalètes : 3 entrées DISTINCTES, quantité 1 chacune
    _stuffs.addStuffQuantity( _kind, _name, 3, "backpack" );
    TEST.ASSERT.equal( _stuffs.getSize(), _start_size + 3, "3 arbalètes devraient poser 3 entrées distinctes, obtenu : " + ( _stuffs.getSize() - _start_size ) );
    let _uuids = [];
    for ( let _i = 0; _i < _stuffs.getSize(); _i++ ) {
        let _st = _stuffs.getContent( _i );
        if ( _st.value === _name ) {
            _uuids.push( _st.getUUID() );
            TEST.ASSERT.equal( _st.quantity, 1, "Chaque arbalète a quantité 1 (encombrement 1 >= 1), obtenu : " + _st.quantity );
        }
    }
    TEST.ASSERT.equal( _uuids.length, 3, "3 entrées d'arbalète, uuids obtenus : " + _uuids.join( ", " ) );
    TEST.ASSERT.ok( _uuids.indexOf( "weapon__Arbalète" ) !== -1 && _uuids.indexOf( "weapon__Arbalète__1" ) !== -1 && _uuids.indexOf( "weapon__Arbalète__2" ) !== -1, "Uuids attendus : canonique + serials 1 et 2, obtenus : " + _uuids.join( ", " ) );
    // L'édition de quantité est clampée à 1 sur un objet non empilable
    CONTROLLER.Character.doActionAfter( "event__stuff__edit_quantity", { "param__stuff__kind": _kind, "param__stuff__value": _name, "param__stuff__quantity": 7 } );
    TEST.ASSERT.equal( _stuffs.getContentByUUID( "weapon__Arbalète" ).quantity, 1, "La quantité éditée à 7 devrait rester clampée à 1, obtenue : " + _stuffs.getContentByUUID( "weapon__Arbalète" ).quantity );
    // Le « + » re-pose une entrée distincte de plus (serial 3)
    CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": _kind, "param__stuff__value": _name, "param__stuff__location": "backpack" } );
    TEST.ASSERT.equal( _stuffs.getSize(), _start_size + 4, "Le + sur un objet encombrant possédé pose une 4e entrée distincte, obtenu : " + ( _stuffs.getSize() - _start_size ) );
    TEST.ASSERT.notNull( _stuffs.getContentByUUID( "weapon__Arbalète__3" ), "La 4e entrée devrait porter le serial 3" );
    // Le DOM rend les 4 vignettes avec leur data-serial, AUCUNE cellule quantité
    let _pane  = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "']" );
    let _cards = _pane ? _pane.querySelectorAll( ".stuffs-entry[data-value=\"Arbalète\"]" ) : [];
    TEST.ASSERT.equal( _cards.length, 4, "4 vignettes d'arbalète rendues, obtenu : " + _cards.length );
    let _serials_attr = [];
    for ( let _i = 0; _i < _cards.length; _i++ ) {
        _serials_attr.push( _cards[ _i ].getAttribute( "data-serial" ) );
        TEST.ASSERT.isNull( _cards[ _i ].querySelector( ".stuffs-entry-quantity" ), "Aucune quantité affichée sur une arbalète (encombrement 1), vignette serial [" + _cards[ _i ].getAttribute( "data-serial" ) + "]" );
    }
    TEST.ASSERT.ok( _serials_attr.indexOf( "" ) !== -1 && _serials_attr.indexOf( "1" ) !== -1 && _serials_attr.indexOf( "2" ) !== -1 && _serials_attr.indexOf( "3" ) !== -1, "data-serial '', 1, 2, 3 sur les 4 vignettes, obtenus : " + _serials_attr.join( "," ) );
    // La popup d'édition du doublon serial 2 n'a PAS de champ quantité
    let _gear_dup = _pane ? _pane.querySelector( ".stuffs-entry[data-value=\"Arbalète\"][data-serial=\"2\"] .stuffs-entry-edit" ) : null;
    TEST.ASSERT.notNull( _gear_dup, "La vignette serial 2 devrait porter sa roue crantée" );
    if ( _gear_dup ) {
        _gear_dup.click();
    }
    return TEST.wait().then( function () {
        let _popup = document.querySelector( "body > .popup .stuffs-edit-popup" );
        TEST.ASSERT.notNull( _popup, "La popup d'édition du doublon devrait s'ouvrir" );
        if ( _popup ) {
            TEST.ASSERT.isNull( _popup.querySelector( ".stuffs-edit-popup-quantity-input" ), "Pas de champ quantité sur un objet non empilable" );
            let _cancel = _popup.querySelector( ".popup-up-cancel" );
            if ( _cancel ) {
                _cancel.click();
            }
        }
        return TEST.wait();
    } ).then( function () {
        // Contrôle : un objet LÉGER (encombrement L) non équipé empile encore sa quantité
        _stuffs.addStuffQuantity( "other", "Flèches (x10)", 2, "backpack" );
        let _fleches = _stuffs.getContentByUUID( "other__Flèches (x10)" );
        TEST.ASSERT.notNull( _fleches, "Les flèches (x10) devraient etre posées" );
        if ( _fleches ) {
            TEST.ASSERT.equal( _fleches.quantity, 2, "Un objet léger (L) empile sa quantité, obtenu : " + _fleches.quantity );
        }
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "other", "param__stuff__value": "Flèches (x10)", "param__stuff__location": "backpack" } );
        TEST.ASSERT.equal( _stuffs.getContentByUUID( "other__Flèches (x10)" ).quantity, 3, "Le + sur un consommable léger empile (quantité 3), obtenu : " + _stuffs.getContentByUUID( "other__Flèches (x10)" ).quantity );
        TEST.ASSERT.equal( _stuffs.getSize(), _start_size + 5, "L'empilement ne crée PAS d'entrée distincte, obtenu : " + ( _stuffs.getSize() - _start_size ) );
        // Save → load : les serials et les quantités survivent à la relecture
        let _saved    = _character.getDataToSave();
        let _reloaded = new CHARACTER.Current();
        _reloaded.updateData( _saved );
        TEST.ASSERT.equal( _reloaded.getStuffs().getSize(), _stuffs.getSize(), "La relecture devrait restaurer toutes les entrées, obtenu : " + _reloaded.getStuffs().getSize() );
        TEST.ASSERT.notNull( _reloaded.getStuffs().getContentByUUID( "weapon__Arbalète__2" ), "Le serial 2 devrait survivre à la relecture" );
        TEST.ASSERT.equal( _reloaded.getStuffs().getContentByUUID( "weapon__Arbalète__2" ).quantity, 1, "Quantité 1 après relecture, obtenue : " + _reloaded.getStuffs().getContentByUUID( "weapon__Arbalète__2" ).quantity );
        TEST.ASSERT.equal( _reloaded.getStuffs().getContentByUUID( "other__Flèches (x10)" ).quantity, 3, "La quantité empilée devrait survivre à la relecture, obtenue : " + _reloaded.getStuffs().getContentByUUID( "other__Flèches (x10)" ).quantity );
        // Relecture d'un VIEUX save (sans serial) avec quantité empilée sur une arme : split en entrées distinctes
        let _legacy = new CHARACTER.Current();
        _legacy.updateData( { "stuffs": [ { "kind": "weapon", "value": "Arbalète", "quantity": 2, "location": "backpack" } ] } );
        TEST.ASSERT.equal( _legacy.getStuffs().getSize(), 2, "Un vieux save arme quantité 2 devrait se relire en 2 entrées distinctes, obtenu : " + _legacy.getStuffs().getSize() );
        TEST.ASSERT.notNull( _legacy.getStuffs().getContentByUUID( "weapon__Arbalète__1" ), "Le second exemplaire porte le serial 1" );
        // Nettoyage : on retire tout ce que le test a posé (les suites suivantes héritent de la feuille)
        [ "3", "2", "1", "" ].forEach( function ( _s ) {
            CONTROLLER.Character.current_character.doActionAfter( "event__stuff__remove", { "param__stuff__kind": "weapon", "param__stuff__value": "Arbalète", "param__stuff__serial": _s } );
        } );
        CONTROLLER.Character.current_character.doActionAfter( "event__stuff__remove", { "param__stuff__kind": "other", "param__stuff__value": "Flèches (x10)", "param__stuff__serial": "" } );
        TEST.ASSERT.equal( _stuffs.getSize(), _start_size, "Nettoyage : la feuille revient à son état initial, obtenu : " + ( _stuffs.getSize() - _start_size ) );
    } );
} );

TEST.RUNNER.register( "[STUFFS] ceinture à consommable : objet de base, 10 unités de consommables, retrait → sac", function () {
    let _potion    = "Potion de guérison mineure";
    let _casserole = "Vieille casserole";   // nom libre hors dataset : non consommable garanti
    let _character = null;
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.StuffsWindow.NAME ).then( function () {
        TEST_stuffsClickLocationFilter( STUFF.FILTER_ALL );
        return TEST.wait();
    } ).then( function () {
        _character = CONTROLLER.Character.current_character;
        // L'objet ceinture est posé automatiquement, porté à la Taille
        let _belt = _character.getStuffs().getContentByUUID( "other__" + STUFF.BELT_ITEM_NAME );
        TEST.ASSERT.notNull( _belt, "La ceinture est posée automatiquement" );
        if ( !_belt ) {
            return;
        }
        TEST.ASSERT.equal( _belt.location, "equipped", "La ceinture est portée (équipée), obtenu : " + _belt.location );
        TEST.ASSERT.equal( _belt.getSlot(), "belt", "Son emplacement de corps est la Taille, obtenu : " + _belt.getSlot() );
        // Pas de section ni de puce pour la location interne belt_pouch
        TEST.ASSERT.isNull( document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-section[data-location='" + STUFF.BELT_LOCATION + "']" ), "Pas de section pour la location interne de la ceinture" );
        TEST.ASSERT.isNull( document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-location-filter[data-location='" + STUFF.BELT_LOCATION + "']" ), "Pas de puce de filtre pour la ceinture" );
        // La case Taille porte la carte ceinture + ses 10 cases
        let _case = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-slot[data-slot='belt']" );
        TEST.ASSERT.notNull( _case, "La case Taille du schéma existe" );
        if ( !_case ) {
            return;
        }
        TEST.ASSERT.equal( _case.querySelectorAll( ".stuffs-belt-case" ).length, STUFF.BELT_CAPACITY, "10 cases sous la carte ceinture, obtenu : " + _case.querySelectorAll( ".stuffs-belt-case" ).length );
        TEST.ASSERT.equal( _case.querySelector( ".stuffs-belt-count" ).textContent, "0 / " + STUFF.BELT_CAPACITY + " unités", "Compteur à vide, obtenu : " + _case.querySelector( ".stuffs-belt-count" ).textContent );
        // Une potion au sac à dos, déplacée sur la ceinture par la popup
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "potion", "param__stuff__value": _potion } );
        return TEST.wait();
    } ).then( function () {
        let _entry = _character.getStuffs().getContentByUUID( "potion__" + _potion );
        TEST.ASSERT.notNull( _entry, "La potion est posée" );
        if ( !_entry ) {
            return;
        }
        TEST.ASSERT.equal( _entry.location, "backpack", "L'ajout arrive au sac à dos par défaut, obtenu : " + _entry.location );
        TEST_stuffsOpenEditPopup( "potion", _potion );
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.notNull( document.querySelector( "body > .popup .stuffs-edit-popup .stuffs-form-popup-location .single-select-option[data-value='" + STUFF.BELT_LOCATION + "']" ), "Le sélecteur propose la ceinture à une potion" );
        TEST_stuffsEditPickLocation( STUFF.BELT_LOCATION );
        TEST_stuffsValidateEditPopup();
        return TEST.wait();
    } ).then( function () {
        let _entry = _character.getStuffs().getContentByUUID( "potion__" + _potion );
        TEST.ASSERT.equal( _entry.location, STUFF.BELT_LOCATION, "La potion est dans la ceinture, obtenu : " + _entry.location );
        let _case = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-slot[data-slot='belt']" );
        TEST.ASSERT.equal( _case.querySelector( ".stuffs-belt-count" ).textContent, "1 / " + STUFF.BELT_CAPACITY + " unités", "Compteur à 1 unité, obtenu : " + _case.querySelector( ".stuffs-belt-count" ).textContent );
        TEST.ASSERT.equal( _case.querySelectorAll( ".stuffs-belt-case--filled" ).length, 1, "Une case remplie, obtenu : " + _case.querySelectorAll( ".stuffs-belt-case--filled" ).length );
        let _filled = _case.querySelector( ".stuffs-belt-case--filled" );
        TEST.ASSERT.ok( _filled.querySelector( ".stuffs-belt-case-name" ).textContent.indexOf( "Potion" ) === 0, "La case porte le nom de la potion, obtenu : " + _filled.querySelector( ".stuffs-belt-case-name" ).textContent );
        // Capacité en UNITÉS : la pile passe à 10, un ajout supplémentaire est refusé
        _entry.setData( "quantity", STUFF.BELT_CAPACITY );
        _character.getStuffs().pushBulkCounters( _character );
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "potion", "param__stuff__value": _potion } );
        return TEST.wait();
    } ).then( function () {
        let _entry = _character.getStuffs().getContentByUUID( "potion__" + _potion );
        TEST.ASSERT.equal( _entry.quantity, STUFF.BELT_CAPACITY, "Ceinture pleine : la pile n'empile plus, obtenu : " + _entry.quantity );
        // Le refus est consommé par la fenêtre qui l'affiche : lire le DOM
        let _error = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-add-error" );
        TEST.ASSERT.ok( _error && _error.textContent.indexOf( "pleine" ) !== -1, "Le refus de capacité s'affiche, obtenu : " + ( _error ? _error.textContent : "null" ) );
        // Un non-consommable : pas d'option ceinture + garde du domaine
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "other", "param__stuff__value": _casserole } );
        return TEST.wait();
    } ).then( function () {
        TEST_stuffsOpenEditPopup( "other", _casserole );
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.isNull( document.querySelector( "body > .popup .stuffs-edit-popup .stuffs-form-popup-location .single-select-option[data-value='" + STUFF.BELT_LOCATION + "']" ), "Le sélecteur ne propose PAS la ceinture à un non-consommable" );
        let _cancel = document.querySelector( "body > .popup .stuffs-edit-popup .popup-up-cancel" );
        if ( _cancel ) {
            _cancel.click();
        }
        return TEST.wait();
    } ).then( function () {
        _character.doActionAfter( "event__stuff__set_location", { "param__stuff__kind": "other", "param__stuff__value": _casserole, "param__stuff__location": STUFF.BELT_LOCATION } );
        let _entry = _character.getStuffs().getContentByUUID( "other__" + _casserole );
        TEST.ASSERT.equal( _entry.location, "backpack", "Le non-consommable reste au sac à dos, obtenu : " + _entry.location );
        let _refusal = _character.getStuffs().getLastMoveRefusal();
        TEST.ASSERT.ok( _refusal && _refusal.indexOf( "consommable" ) !== -1, "Le refus explique la règle consommable, obtenu : " + _refusal );
        // Retrait de la ceinture par sa popup : son contenu retourne au sac
        TEST_stuffsOpenEditPopup( "other", STUFF.BELT_ITEM_NAME );
        return TEST.wait();
    } ).then( function () {
        TEST_stuffsRemoveEditPopup();
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.isNull( _character.getStuffs().getContentByUUID( "other__" + STUFF.BELT_ITEM_NAME ), "La ceinture est retirée" );
        let _entry = _character.getStuffs().getContentByUUID( "potion__" + _potion );
        TEST.ASSERT.equal( _entry.location, "backpack", "Le contenu de la ceinture retourne au sac à dos, obtenu : " + _entry.location );
        // Ré-attribution au chargement : un save SANS ceinture la regagne au boot
        let _saved = _character.getDataToSave();
        _saved.stuffs = _saved.stuffs.filter( function ( s ) { return s.value !== STUFF.BELT_ITEM_NAME; } );
        let _reloaded = new CHARACTER.Current();
        _reloaded.initWithData( "uuid-sans-ceinture", _saved );
        TEST.ASSERT.notNull( _reloaded.getStuffs().getContentByUUID( "other__" + STUFF.BELT_ITEM_NAME ), "Le chargement re-pose la ceinture absente" );
        // Migration : un save avec l'ANCIEN nom garde SA ceinture (renommée),
        // pas une seconde ceinture
        let _saved_former = _character.getDataToSave();
        _saved_former.stuffs.push( { "kind": "other", "value": STUFF.BELT_FORMER_ITEM_NAME, "quantity": 1, "serial": null, "location": "equipped", "place": null, "comment": null, "characteristics": {}, "slot": "belt", "current_hp": null, "unidentified": false, "revealed_parts": [], "identify_pending": false } );
        let _reloaded_former = new CHARACTER.Current();
        _reloaded_former.initWithData( "uuid-ancienne-ceinture", _saved_former );
        TEST.ASSERT.isNull( _reloaded_former.getStuffs().getContentByUUID( "other__" + STUFF.BELT_FORMER_ITEM_NAME ), "L'ancienne ceinture ne survit pas sous l'ancien nom" );
        TEST.ASSERT.notNull( _reloaded_former.getStuffs().getContentByUUID( "other__" + STUFF.BELT_ITEM_NAME ), "La ceinture migrée porte le nouveau nom" );
        // Nettoyage : retirer la casserole et la potion, re-poser la ceinture
        CONTROLLER.Character.current_character.doActionAfter( "event__stuff__remove", { "param__stuff__kind": "other", "param__stuff__value": _casserole, "param__stuff__serial": "" } );
        CONTROLLER.Character.current_character.doActionAfter( "event__stuff__remove", { "param__stuff__kind": "potion", "param__stuff__value": _potion, "param__stuff__serial": "" } );
        _character.getStuffs().ensureBeltPouch();
        TEST.ASSERT.notNull( _character.getStuffs().getContentByUUID( "other__" + STUFF.BELT_ITEM_NAME ), "Nettoyage : la ceinture est re-placée pour la suite" );
        // Rafraîchir l'affichage (le re-pose est un appel domaine direct) :
        // les suites suivantes héritent de la feuille ET de son DOM
        TEST_stuffsClickLocationFilter( STUFF.FILTER_ALL );
        return TEST.wait();
    } );
} );

TEST.RUNNER.register( "[STUFFS] clic sur un consommable = ceinture directe si des unités sont libres, refus si pleine", function () {
    // Noms INUTILISÉS par toutes les suites : mes entrées sont canoniques et
    // je ne perturbe pas l'état hérité par [VIGNETTES] (épée longue équipée,
    // potion au sac…)
    let _potion    = "Potion anti-venin";
    let _potion2   = "Potion d'invisibilité";
    let _arme      = "Bâton animal";
    let _character = null;
    let _pane      = ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "']";
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.StuffsWindow.NAME ).then( function () {
        TEST_stuffsClickLocationFilter( STUFF.FILTER_ALL );
        return TEST.wait();
    } ).then( function () {
        _character = CONTROLLER.Character.current_character;
        // une pile de 2 potions et une arme au sac
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "potion", "param__stuff__value": _potion } );
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "potion", "param__stuff__value": _potion } );
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "weapon", "param__stuff__value": _arme } );
        return TEST.wait();
    } ).then( function () {
        let _entry = _character.getStuffs().getContentByUUID( "potion__" + _potion );
        TEST.ASSERT.notNull( _entry, "La pile de potions est posée" );
        TEST.ASSERT.equal( _entry ? _entry.quantity : null, 2, "La pile empile à 2, obtenu : " + ( _entry && _entry.quantity ) );
        TEST.ASSERT.equal( _entry ? _entry.location : null, "backpack", "La pile est au sac à dos, obtenu : " + ( _entry && _entry.location ) );
        // le clic RÉEL sur la ligne de la potion → ceinture directe
        let _card = document.querySelector( _pane + " .stuffs-section[data-location='backpack'] .stuffs-row--clickable[data-value=" + JSON.stringify( _potion ) + "]" );
        TEST.ASSERT.notNull( _card, "La ligne cliquable de la potion est rendue au sac" );
        TEST.ASSERT.ok( _card && ( _card.getAttribute( "title" ) || "" ).indexOf( "ceinture" ) !== -1, "L'infobulle annonce la ceinture, obtenu : " + ( _card && _card.getAttribute( "title" ) ) );
        if ( _card ) {
            _card.click();
        }
        return TEST.wait();
    } ).then( function () {
        let _entry = _character.getStuffs().getContentByUUID( "potion__" + _potion );
        TEST.ASSERT.equal( _entry ? _entry.location : null, STUFF.BELT_LOCATION, "Le clic envoie la potion DIRECTEMENT en ceinture, obtenu : " + ( _entry && _entry.location ) );
        TEST.ASSERT.equal( _entry ? _entry.quantity : null, 2, "La pile part entière (2 unités), obtenu : " + ( _entry && _entry.quantity ) );
        let _case = document.querySelector( _pane + " .stuffs-slot[data-slot='belt']" );
        TEST.ASSERT.equal( _case ? _case.querySelector( ".stuffs-belt-count" ).textContent : null, "2 / " + STUFF.BELT_CAPACITY + " unités", "Le compteur de ceinture suit, obtenu : " + ( _case && _case.querySelector( ".stuffs-belt-count" ).textContent ) );
        let _journal = _character.getStuffs().getJournalEntries();
        TEST.ASSERT.ok( _journal[ _journal.length - 1 ].label.indexOf( "Ceinture à consommable" ) !== -1, "Le journal trace le départ en ceinture, obtenu : " + _journal[ _journal.length - 1 ].label );
        // une arme : le clic équipe sur le schéma (inchangé)
        let _weapon_card = document.querySelector( _pane + " .stuffs-section[data-location='backpack'] .stuffs-row--clickable[data-value=" + JSON.stringify( _arme ) + "]" );
        TEST.ASSERT.notNull( _weapon_card, "La ligne de l'arme est rendue au sac" );
        if ( _weapon_card ) {
            _weapon_card.click();
        }
        return TEST.wait();
    } ).then( function () {
        let _weapon_entry = _character.getStuffs().getContentByUUID( "weapon__" + _arme );
        TEST.ASSERT.equal( _weapon_entry ? _weapon_entry.location : null, "equipped", "L'arme s'équipe sur le schéma (inchangé), obtenu : " + ( _weapon_entry && _weapon_entry.location ) );
        // ceinture pleine : la pile en ceinture passe à 10 unités, une nouvelle
        // potion au sac dont le clic doit être REFUSÉ
        let _belt_entry = _character.getStuffs().getContentByUUID( "potion__" + _potion );
        if ( _belt_entry ) {
            _belt_entry.setData( "quantity", STUFF.BELT_CAPACITY );
        }
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "potion", "param__stuff__value": _potion2 } );
        return TEST.wait();
    } ).then( function () {
        let _card = document.querySelector( _pane + " .stuffs-section[data-location='backpack'] .stuffs-row--clickable[data-value=" + JSON.stringify( _potion2 ) + "]" );
        TEST.ASSERT.notNull( _card, "La seconde potion est au sac" );
        if ( _card ) {
            _card.click();
        }
        return TEST.wait();
    } ).then( function () {
        let _entry = _character.getStuffs().getContentByUUID( "potion__" + _potion2 );
        TEST.ASSERT.equal( _entry ? _entry.location : null, "backpack", "Ceinture pleine : la potion RESTE au sac, obtenu : " + ( _entry && _entry.location ) );
        let _error = document.querySelector( _pane + " .stuffs-add-error" );
        TEST.ASSERT.ok( _error && _error.textContent.indexOf( "pleine" ) !== -1, "Le refus « ceinture pleine » s'affiche, obtenu : " + ( _error ? _error.textContent : "null" ) );
        // nettoyage : retirer mes trois objets
        CONTROLLER.Character.doActionAfter( "event__stuff__remove", { "param__stuff__kind": "potion", "param__stuff__value": _potion, "param__stuff__serial": "" } );
        CONTROLLER.Character.doActionAfter( "event__stuff__remove", { "param__stuff__kind": "potion", "param__stuff__value": _potion2, "param__stuff__serial": "" } );
        CONTROLLER.Character.doActionAfter( "event__stuff__remove", { "param__stuff__kind": "weapon", "param__stuff__value": _arme, "param__stuff__serial": "" } );
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.isNull( _character.getStuffs().getContentByUUID( "potion__" + _potion ), "Nettoyage : la pile de potions est retirée" );
        TEST.ASSERT.isNull( _character.getStuffs().getContentByUUID( "potion__" + _potion2 ), "Nettoyage : la seconde potion est retirée" );
        TEST.ASSERT.equal( _character.getStuffs().getBeltUnits(), 0, "Nettoyage : la ceinture est vide, obtenu : " + _character.getStuffs().getBeltUnits() );
        // Restaurer l'état hérité : si mon arme a déplacé l'épée longue
        // héritée des groupes précédents (échange de case Main), la rééquiper
        // pour laisser [VIGNETTES] la feuille qu'elle attend
        let _heritage = _character.getStuffs().getContentByUUID( "weapon__Épée longue" );
        if ( _heritage && _heritage.location === "backpack" ) {
            CONTROLLER.Character.doActionAfter( "event__stuff__equip", { "param__stuff__kind": "weapon", "param__stuff__value": "Épée longue", "param__stuff__serial": "" } );
        }
        return TEST.wait();
    } ).then( function () {
        let _heritage = _character.getStuffs().getContentByUUID( "weapon__Épée longue" );
        if ( _heritage ) {
            TEST.ASSERT.equal( _heritage.location, "equipped", "État hérité restauré : l'épée longue est équipée, obtenu : " + _heritage.location );
        }
        TEST_stuffsClickLocationFilter( STUFF.FILTER_ALL );
        return TEST.wait();
    } );
} );
