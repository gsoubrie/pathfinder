"use strict";
/**
 * Scenario : ARGENT (suite independante, RESET — placee APRES scenario_stuffs)
 * La partie Argent en tete de l'onglet Équipement : le total converti dans
 * le titre, TROIS boutons d'opération (gain / transfert / dépense, icônes
 * à flèche — POC validé) qui ouvrent la popup « de → vers », un bloc de
 * solde EN LECTURE SEULE par emplacement (icône 💰/👜/🛢️ + infobulle, une
 * puce par monnaie : icône de la pièce + montant + unité collée « 2pp »),
 * puis le journal append-only replié dans un <details> (icône d'emplacement
 * par entrée). L'argent ne se modifie QUE par la popup d'opération.
 * 1. Page vide, onglet Équipement : zone rendue (titre « 0 pc », 3 blocs
 *    x 4 puces à 0 avec icône d'emplacement, AUCUN input de solde, 3
 *    boutons d'opération dans le titre, journal replié vide). Le bouton
 *    gain ouvre la popup pré-réglée Extérieur → Bourse (4 options de/vers
 *    dont 🧭 Extérieur), Quitter la referme.
 * 2. Gain Extérieur → Bourse, 2 pp via la popup (libellé vide → auto) →
 *    solde Bourse pp = 2, puce « 2pp », titre « 2pp », entrée journalisée
 *    (« +2pp », « Opération : Extérieur → Bourse »), clé « coins » dans le save.
 * 3. Gagner 2 po « Butin du gobelin » puis transférer Bourse → Sac à dos :
 *    solde Sac à dos po = 2, titre « 2pp 2po », entrées journalisées.
 * 4. Transfert interne Bourse → Sac à dos, 1 pp : pp Bourse 2→1, pp Sac à
 *    dos = 1, total inchangé, libellé auto.
 * 5. Filtre : puce « Entreposé » → seul le bloc Entreposé reste (icône 🛢️),
 *    les entrées journal des autres emplacements sont masquées, les 3
 *    boutons restent ; retour « Tous ».
 * 6. Dépense clampée : gagner 2 po puis dépenser 5 po → seuls 2 po partent
 *    (jamais négatif), entrée « −2po », save → load restaure tout. RESET.
 * 7. Opérations impossibles : de = vers → message DANS la popup (elle reste
 *    ouverte) ; solde insuffisant → message sous le titre de la zone, aucun
 *    journal ; un gain valide ensuite efface le message. RESET final.
 */
function TEST_coinsPane() {
    return document.querySelector( ".property-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "']" );
}

// La puce de solde d'une monnaie d'un emplacement : .stuffs-coins-coin[data-coin]
function TEST_coinsChip( location, coin ) {
    return TEST_coinsPane().querySelector( ".stuffs-coins-location[data-location='" + location + "'] .stuffs-coins-coin[data-coin='" + coin + "']" );
}

// La popup d'opération ouverte sur body > .popup
function TEST_coinsPopup() {
    return document.querySelector( "body > .popup .coins-operation-popup" );
}

// Pose une opération from -> to via les gestes réels : clic du bouton
// (gain si from=Extérieur, spend si to=Extérieur, sinon move), la popup
// s'ouvre pré-réglée (de/vers ajustés si besoin), montants + libellé,
// puis Valider
function TEST_coinsOperation( from_key, to_key, coin_key, amount, label ) {
    let _op  = from_key === STUFF.COIN_OPERATION_OUTSIDE.key ? "gain" : ( to_key === STUFF.COIN_OPERATION_OUTSIDE.key ? "spend" : "move" );
    let _btn = TEST_coinsPane().querySelector( ".stuffs-coins-op-button[data-op='" + _op + "']" );
    if ( !_btn ) {
        return;
    }
    _btn.click();
    let _popup = TEST_coinsPopup();
    if ( !_popup ) {
        return;
    }
    _popup.querySelector( ".coins-operation-popup-from" ).value = from_key;
    _popup.querySelector( ".coins-operation-popup-to" ).value = to_key;
    let _inputs = _popup.querySelectorAll( ".coins-operation-popup-amount" );
    for ( let i = 0, _size_i = _inputs.length; i < _size_i; i++ ) {
        _inputs[ i ].value = _inputs[ i ].getAttribute( "data-coin" ) === coin_key ? "" + amount : "";
    }
    _popup.querySelector( ".coins-operation-popup-label" ).value = label || "";
    _popup.querySelector( ".popup-up-valid" ).click();
}

TEST.RUNNER.register( "[ARGENT] zone rendue sur page vide : titre 0 pc, 3 blocs x 4 puces à 0 (icône d'emplacement + infobulle), aucun input, 3 boutons d'opération, journal replié vide ; le bouton gain ouvre la popup pré-réglée", function () {
    TEST.RESET.sheet();
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.StuffsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _zone = TEST_coinsPane().querySelector( ".stuffs-coins-zone" );
        TEST.ASSERT.notNull( _zone, "La zone Argent devrait être rendue en tête de l'onglet Équipement" );
        if ( !_zone ) {
            return;
        }
        TEST.ASSERT.equal( _zone.querySelector( ".stuffs-coins-title-total" ).textContent, "Argent — total : 0 pc", "Le titre devrait porter le total converti (0 pc sur page vide), obtenu : [" + _zone.querySelector( ".stuffs-coins-title-total" ).textContent + "]" );
        // Les soldes sont en LECTURE SEULE : aucune input, des puces à icône
        TEST.ASSERT.equal( _zone.querySelectorAll( ".stuffs-coins-input" ).length, 0, "Aucun input de solde ne devrait exister (l'argent ne se modifie que par opération), obtenu : " + _zone.querySelectorAll( ".stuffs-coins-input" ).length );
        let _rows = _zone.querySelectorAll( ".stuffs-coins-location" );
        TEST.ASSERT.equal( _rows.length, STUFF.LOCATIONS.length, "Un bloc de solde par emplacement devrait être rendu (" + STUFF.LOCATIONS.length + "), obtenu : " + _rows.length );
        for ( let i = 0, _size_i = _rows.length; i < _size_i; i++ ) {
            let _icon = _rows[ i ].querySelector( ".stuffs-coins-location-icon" );
            TEST.ASSERT.notNull( _icon, "Chaque bloc devrait porter son icône d'emplacement" );
            if ( _icon && _rows[ i ].getAttribute( "data-location" ) === "equipped" ) {
                TEST.ASSERT.equal( _icon.textContent, STUFF.getCoinsLocationIcon( "equipped" ), "Côté Argent, le bloc equipped devrait porter l'icône bourse, obtenu : [" + _icon.textContent + "]" );
                TEST.ASSERT.equal( _icon.getAttribute( "title" ), "Bourse", "L'infobulle devrait porter le nom « Bourse », obtenu : [" + _icon.getAttribute( "title" ) + "]" );
            }
            let _chips = _rows[ i ].querySelectorAll( ".stuffs-coins-coin" );
            TEST.ASSERT.equal( _chips.length, STUFF.COINS.length, "Chaque bloc devrait porter 4 puces de monnaies, obtenu : " + _chips.length );
            for ( let c = 0, _size_c = _chips.length; c < _size_c; c++ ) {
                let _coin_key = _chips[ c ].getAttribute( "data-coin" );
                let _coin_icon = _chips[ c ].querySelector( ".stuffs-coins-coin-icon" );
                TEST.ASSERT.notNull( _coin_icon, "Chaque puce devrait porter l'icône de sa pièce" );
                if ( _coin_icon ) {
                    TEST.ASSERT.ok( _coin_icon.classList.contains( "stuffs-coin-" + _coin_key ), "L'icône devrait porter la classe de sa monnaie (stuffs-coin-" + _coin_key + "), obtenu : [" + _coin_icon.className + "]" );
                }
                TEST.ASSERT.equal( _chips[ c ].querySelector( ".stuffs-coins-coin-value" ).textContent, "0", "Le solde devrait être à 0 sur page vierge (" + _rows[ i ].getAttribute( "data-location" ) + " " + _coin_key + ")" );
                TEST.ASSERT.equal( _chips[ c ].querySelector( ".stuffs-coins-coin-unit" ).textContent, _coin_key, "L'unité devrait être collée au montant (" + _coin_key + ")" );
            }
        }
        // Plus de lignes d'opération en ligne : 3 boutons dans le titre
        TEST.ASSERT.equal( _zone.querySelectorAll( ".stuffs-coins-add" ).length, 0, "Aucune ligne d'opération ne devrait rester en ligne, obtenu : " + _zone.querySelectorAll( ".stuffs-coins-add" ).length );
        let _buttons = _zone.querySelectorAll( ".stuffs-coins-op-button" );
        TEST.ASSERT.equal( _buttons.length, 3, "Trois boutons d'opération devraient être rendus dans le titre (gain / move / spend), obtenu : " + _buttons.length );
        let _ops = [];
        for ( let b = 0, _size_b = _buttons.length; b < _size_b; b++ ) {
            _ops.push( _buttons[ b ].getAttribute( "data-op" ) );
        }
        TEST.ASSERT.equal( _ops.join( "|" ), "gain|spend|move", "Les boutons devraient être gain / spend / move, obtenu : " + _ops.join( "|" ) );
        if ( _buttons.length === 3 ) {
            TEST.ASSERT.ok( _buttons[ 0 ].querySelector( ".coins-op-arrow-gain" ), "Le bouton gain devrait porter la flèche verte" );
            TEST.ASSERT.ok( _buttons[ 1 ].querySelector( ".coins-op-arrow-spend" ), "Le bouton dépense devrait porter la flèche rouge" );
            TEST.ASSERT.ok( _buttons[ 2 ].querySelector( ".coins-op-arrow-move" ), "Le bouton transfert devrait porter la flèche blanche" );
            TEST.ASSERT.ok( _buttons[ 0 ].querySelector( ".coins-op-anchor" ).textContent === STUFF.getCoinsLocationIcon( "equipped" ), "Le bouton gain devrait montrer la bourse" );
        }
        // Le bouton gain ouvre la popup pré-réglée Extérieur → Bourse
        _buttons[ 0 ].click();
        let _popup = TEST_coinsPopup();
        TEST.ASSERT.notNull( _popup, "Le bouton gain devrait ouvrir la popup d'opération" );
        if ( _popup ) {
            TEST.ASSERT.equal( _popup.querySelector( ".coins-operation-popup-from" ).value, "outside", "La popup gain devrait pré-régler « de » sur Extérieur, obtenu : [" + _popup.querySelector( ".coins-operation-popup-from" ).value + "]" );
            TEST.ASSERT.equal( _popup.querySelector( ".coins-operation-popup-to" ).value, "equipped", "La popup gain devrait pré-régler « vers » sur la Bourse, obtenu : [" + _popup.querySelector( ".coins-operation-popup-to" ).value + "]" );
            TEST.ASSERT.equal( _popup.querySelectorAll( ".coins-operation-popup-from option" ).length, STUFF.LOCATIONS.length + 1, "Le sélecteur « de » devrait porter les 3 emplacements + Extérieur, obtenu : " + _popup.querySelectorAll( ".coins-operation-popup-from option" ).length );
            TEST.ASSERT.equal( _popup.querySelectorAll( ".coins-operation-popup-amount" ).length, STUFF.COINS.length, "La popup devrait porter 4 montants, obtenu : " + _popup.querySelectorAll( ".coins-operation-popup-amount" ).length );
            TEST.ASSERT.notNull( _popup.querySelector( ".coins-operation-popup-label" ), "La popup devrait porter le champ libellé" );
            // Quitter referme sans rien créer
            _popup.querySelector( ".popup-up-cancel" ).click();
            TEST.ASSERT.isNull( TEST_coinsPopup(), "Quitter devrait refermer la popup" );
        }
        TEST.ASSERT.equal( CONTROLLER.Character.current_character.getCoins().getJournalEntries().length, 0, "Aucune opération ne devrait être journalisée" );
        let _details = _zone.querySelector( ".stuffs-coins-journal-details" );
        TEST.ASSERT.notNull( _details, "Le journal devrait être rendu dans un <details>" );
        if ( _details ) {
            TEST.ASSERT.ok( !_details.hasAttribute( "open" ), "Le journal devrait être replié par défaut" );
        }
        TEST.ASSERT.equal( _zone.querySelectorAll( ".stuffs-coins-entry" ).length, 0, "Le journal devrait être vide sur page vierge" );
    } );
} );

TEST.RUNNER.register( "[ARGENT] opération gain Extérieur → Bourse, 2 pp via la popup : solde, puce, titre, journal, save", function () {
    TEST_coinsOperation( "outside", "equipped", "pp", 2, "" );
    return TEST.wait().then( function () {
        let _coins = CONTROLLER.Character.current_character.getCoins();
        TEST.ASSERT.equal( _coins.getAmount( "equipped", "pp" ), 2, "Le gain de 2 pp devrait s'appliquer au solde d'Bourse, obtenu : " + _coins.getAmount( "equipped", "pp" ) );
        TEST.ASSERT.isNull( TEST_coinsPopup(), "La popup devrait être refermée après Valider" );
        let _chip = TEST_coinsChip( "equipped", "pp" );
        TEST.ASSERT.notNull( _chip, "La puce pp d'Bourse devrait exister" );
        if ( _chip ) {
            TEST.ASSERT.equal( _chip.querySelector( ".stuffs-coins-coin-value" ).textContent, "2", "La puce devrait afficher 2, obtenu : [" + _chip.querySelector( ".stuffs-coins-coin-value" ).textContent + "]" );
            TEST.ASSERT.equal( _chip.querySelector( ".stuffs-coins-coin-unit" ).textContent, "pp", "L'unité pp devrait être collée" );
            TEST.ASSERT.ok( _chip.querySelector( ".stuffs-coins-coin-icon" ), "La puce devrait porter l'icône pp" );
        }
        TEST.ASSERT.equal( TEST_coinsPane().querySelector( ".stuffs-coins-title-total" ).textContent, "Argent — total : 2pp", "Le titre devrait suivre le solde avec l'unité collée, obtenu : [" + TEST_coinsPane().querySelector( ".stuffs-coins-title-total" ).textContent + "]" );
        TEST.ASSERT.equal( _coins.getJournalEntries().length, 1, "Le journal devrait porter une entrée" );
        let _entry = _coins.getJournalEntries()[ 0 ];
        TEST.ASSERT.equal( _entry.location, "equipped", "L'entrée de gain devrait porter l'emplacement d'arrivée" );
        TEST.ASSERT.equal( _entry.coins.pp, 2, "L'entrée devrait porter son delta signé positif" );
        TEST.ASSERT.equal( _entry.label, "Opération : Extérieur → Bourse", "Sans libellé saisi, le libellé auto devrait être « Opération : Extérieur → Bourse », obtenu : [" + _entry.label + "]" );
        TEST.ASSERT.ok( _entry.timestamp > 0, "L'entrée devrait porter un timestamp" );
        let _rows = TEST_coinsPane().querySelectorAll( ".stuffs-coins-entry" );
        TEST.ASSERT.equal( _rows.length, 1, "Une entrée de journal devrait être rendue, obtenu : " + _rows.length );
        if ( _rows.length ) {
            TEST.ASSERT.equal( _rows[ 0 ].querySelector( ".stuffs-coins-entry-amount" ).textContent, "+2pp", "Le montant signé devrait s'afficher avec l'unité collée, obtenu : [" + _rows[ 0 ].querySelector( ".stuffs-coins-entry-amount" ).textContent + "]" );
            TEST.ASSERT.equal( _rows[ 0 ].querySelector( ".stuffs-coins-entry-icon" ).textContent, STUFF.getCoinsLocationIcon( "equipped" ), "L'icône d'emplacement devrait s'afficher, obtenu : [" + _rows[ 0 ].querySelector( ".stuffs-coins-entry-icon" ).textContent + "]" );
            TEST.ASSERT.equal( _rows[ 0 ].querySelector( ".stuffs-coins-entry-icon" ).getAttribute( "title" ), "Bourse", "L'infobulle de l'entrée devrait porter « Bourse »" );
            TEST.ASSERT.equal( _rows[ 0 ].querySelector( ".stuffs-coins-entry-label" ).textContent, "Opération : Extérieur → Bourse", "Le libellé auto devrait s'afficher" );
            TEST.ASSERT.ok( _rows[ 0 ].querySelector( ".stuffs-coins-entry-date" ).textContent.length >= 5, "La date JJ/MM HH:MM devrait s'afficher" );
        }
        let _save = JSON.stringify( CONTROLLER.Character.current_character.getDataToSave() );
        TEST.ASSERT.ok( _save.indexOf( "\"coins\"" ) !== -1, "Le save devrait porter la clé coins" );
        TEST.ASSERT.ok( _save.indexOf( "\"pp\":2" ) !== -1, "Le save devrait porter pp=2 sur Bourse, extrait : " + _save.slice( _save.indexOf( "\"coins\"" ), _save.indexOf( "\"coins\"" ) + 120 ) );
    } );
} );

TEST.RUNNER.register( "[ARGENT] gain 2 po « Butin du gobelin » puis transfert Bourse → Sac à dos : puce 2po, titre 2pp 2po, DOM = domaine", function () {
    TEST_coinsOperation( "outside", "equipped", "po", 2, "Butin du gobelin" );
    return TEST.wait().then( function () {
        let _coins = CONTROLLER.Character.current_character.getCoins();
        TEST.ASSERT.equal( _coins.getAmount( "equipped", "po" ), 2, "Le gain de 2 po devrait d'abord arriver dans la Bourse, obtenu : " + _coins.getAmount( "equipped", "po" ) );
        TEST_coinsOperation( "equipped", "backpack", "po", 2, "" );
        return TEST.wait();
    } ).then( function () {
        let _coins = CONTROLLER.Character.current_character.getCoins();
        TEST.ASSERT.equal( _coins.getAmount( "backpack", "po" ), 2, "Le transfert devrait mettre les 2 po au Sac à dos, obtenu : " + _coins.getAmount( "backpack", "po" ) );
        TEST.ASSERT.equal( _coins.getAmount( "equipped", "po" ), 0, "La Bourse devrait être vidée de ses po, obtenu : " + _coins.getAmount( "equipped", "po" ) );
        let _chip = TEST_coinsChip( "backpack", "po" );
        TEST.ASSERT.notNull( _chip, "La puce po du Sac à dos devrait exister" );
        if ( _chip ) {
            TEST.ASSERT.equal( _chip.querySelector( ".stuffs-coins-coin-value" ).textContent, "2", "La puce devrait afficher 2, obtenu : [" + _chip.querySelector( ".stuffs-coins-coin-value" ).textContent + "]" );
        }
        TEST.ASSERT.equal( _coins.getJournalEntries().length, 3, "Le journal devrait porter 3 entrées (gain pp, gain po, transfert po), obtenu : " + _coins.getJournalEntries().length );
        TEST.ASSERT.equal( _coins.getJournalEntries()[ 1 ].label, "Butin du gobelin", "L'entrée de gain devrait porter son libellé, obtenu : [" + _coins.getJournalEntries()[ 1 ].label + "]" );
        TEST.ASSERT.equal( _coins.getJournalEntries()[ 2 ].label, "Opération : Bourse → Sac à dos", "Le transfert devrait être journalisé avec son libellé auto, obtenu : [" + _coins.getJournalEntries()[ 2 ].label + "]" );
        TEST.ASSERT.equal( TEST_coinsPane().querySelector( ".stuffs-coins-title-total" ).textContent, "Argent — total : 2pp 2po", "Le titre devrait cumuler les deux emplacements, obtenu : [" + TEST_coinsPane().querySelector( ".stuffs-coins-title-total" ).textContent + "]" );
        let _rows = TEST_coinsPane().querySelectorAll( ".stuffs-coins-entry" );
        TEST.ASSERT.equal( _rows.length, 3, "Les 3 entrées devraient être rendues (plus récent en tête), obtenu : " + _rows.length );
        if ( _rows.length === 3 ) {
            TEST.ASSERT.equal( _rows[ 0 ].querySelector( ".stuffs-coins-entry-amount" ).textContent, "+2po", "Le transfert devrait s'afficher en tête avec l'unité collée, obtenu : [" + _rows[ 0 ].querySelector( ".stuffs-coins-entry-amount" ).textContent + "]" );
            TEST.ASSERT.equal( _rows[ 0 ].querySelector( ".stuffs-coins-entry-icon" ).getAttribute( "title" ), "Bourse", "L'infobulle de départ du transfert devrait être « Bourse »" );
            TEST.ASSERT.equal( _rows[ 0 ].querySelector( ".stuffs-coins-entry-label" ).textContent, "Opération : Bourse → Sac à dos", "Le libellé auto du transfert devrait s'afficher" );
            TEST.ASSERT.equal( _rows[ 1 ].querySelector( ".stuffs-coins-entry-label" ).textContent, "Butin du gobelin", "Le libellé du gain devrait s'afficher" );
        }
    } );
} );

TEST.RUNNER.register( "[ARGENT] transfert interne Bourse → Sac à dos, 1 pp : soldes déplacés, total inchangé, libellé auto", function () {
    TEST_coinsOperation( "equipped", "backpack", "pp", 1, "" );
    return TEST.wait().then( function () {
        let _coins = CONTROLLER.Character.current_character.getCoins();
        TEST.ASSERT.equal( _coins.getAmount( "equipped", "pp" ), 1, "pp Bourse devrait passer de 2 à 1, obtenu : " + _coins.getAmount( "equipped", "pp" ) );
        TEST.ASSERT.equal( _coins.getAmount( "backpack", "pp" ), 1, "pp Sac à dos devrait recevoir le 1 pp, obtenu : " + _coins.getAmount( "backpack", "pp" ) );
        let _chip_eq = TEST_coinsChip( "equipped", "pp" );
        let _chip_bp = TEST_coinsChip( "backpack", "pp" );
        TEST.ASSERT.equal( _chip_eq ? _chip_eq.querySelector( ".stuffs-coins-coin-value" ).textContent : null, "1", "La puce pp Bourse devrait relire 1 après le refresh" );
        TEST.ASSERT.equal( _chip_bp ? _chip_bp.querySelector( ".stuffs-coins-coin-value" ).textContent : null, "1", "La puce pp Sac à dos devrait relire 1 après le refresh" );
        TEST.ASSERT.equal( _coins.getJournalEntries().length, 4, "Le journal devrait porter 4 entrées, obtenu : " + _coins.getJournalEntries().length );
        let _entry = _coins.getJournalEntries()[ 3 ];
        TEST.ASSERT.equal( _entry.location, "equipped", "L'entrée d'un transfert interne devrait porter l'emplacement de départ" );
        TEST.ASSERT.equal( _entry.coins.pp, 1, "L'entrée devrait porter le montant déplacé" );
        TEST.ASSERT.equal( _entry.label, "Opération : Bourse → Sac à dos", "Sans libellé saisi, le libellé auto devrait être « Opération : Bourse → Sac à dos », obtenu : [" + _entry.label + "]" );
        TEST.ASSERT.equal( TEST_coinsPane().querySelector( ".stuffs-coins-title-total" ).textContent, "Argent — total : 2pp 2po", "Le titre devrait rester « 2pp 2po » après un transfert interne, obtenu : [" + TEST_coinsPane().querySelector( ".stuffs-coins-title-total" ).textContent + "]" );
        let _rows = TEST_coinsPane().querySelectorAll( ".stuffs-coins-entry" );
        TEST.ASSERT.equal( _rows.length, 4, "Les 4 entrées devraient être rendues (plus récent en tête), obtenu : " + _rows.length );
        if ( _rows.length === 4 ) {
            TEST.ASSERT.equal( _rows[ 0 ].querySelector( ".stuffs-coins-entry-amount" ).textContent, "+1pp", "Le transfert interne devrait s'afficher en tête, obtenu : [" + _rows[ 0 ].querySelector( ".stuffs-coins-entry-amount" ).textContent + "]" );
            TEST.ASSERT.equal( _rows[ 0 ].querySelector( ".stuffs-coins-entry-label" ).textContent, "Opération : Bourse → Sac à dos", "Le libellé auto devrait s'afficher, obtenu : [" + _rows[ 0 ].querySelector( ".stuffs-coins-entry-label" ).textContent + "]" );
        }
    } );
} );

TEST.RUNNER.register( "[ARGENT] le filtre par puce s'applique aux blocs d'argent et au journal", function () {
    let _chip = TEST_coinsPane().querySelector( ".stuffs-location-filter[data-location='stored']" );
    TEST.ASSERT.notNull( _chip, "Pre-condition : la puce Entreposé devrait être rendue" );
    if ( !_chip ) {
        return;
    }
    _chip.click();
    return TEST.wait().then( function () {
        let _rows = TEST_coinsPane().querySelectorAll( ".stuffs-coins-location" );
        TEST.ASSERT.equal( _rows.length, 1, "Seul le bloc Entreposé devrait rester avec le filtre actif, obtenu : " + _rows.length );
        if ( _rows.length ) {
            TEST.ASSERT.equal( _rows[ 0 ].getAttribute( "data-location" ), "stored", "Le bloc restant devrait être Entreposé" );
            TEST.ASSERT.equal( _rows[ 0 ].querySelector( ".stuffs-coins-location-icon" ).textContent, STUFF.getCoinsLocationIcon( "stored" ), "Le bloc Entreposé devrait porter l'icône 🛢️, obtenu : [" + _rows[ 0 ].querySelector( ".stuffs-coins-location-icon" ).textContent + "]" );
        }
        TEST.ASSERT.equal( TEST_coinsPane().querySelectorAll( ".stuffs-coins-entry" ).length, 0, "Les entrées journal des autres emplacements devraient être masquées par le filtre Entreposé" );
        TEST.ASSERT.equal( TEST_coinsPane().querySelectorAll( ".stuffs-coins-op-button" ).length, 3, "Les 3 boutons d'opération devraient rester visibles quel que soit le filtre, obtenu : " + TEST_coinsPane().querySelectorAll( ".stuffs-coins-op-button" ).length );
        let _all = TEST_coinsPane().querySelector( ".stuffs-location-filter[data-location='all']" );
        if ( _all ) {
            _all.click();
        }
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.equal( TEST_coinsPane().querySelectorAll( ".stuffs-coins-location" ).length, STUFF.LOCATIONS.length, "Retour sur Tous : les 3 blocs devraient réapparaître" );
        TEST.ASSERT.equal( TEST_coinsPane().querySelectorAll( ".stuffs-coins-entry" ).length, 4, "Retour sur Tous : les 4 entrées journal devraient réapparaître, obtenu : " + TEST_coinsPane().querySelectorAll( ".stuffs-coins-entry" ).length );
    } );
} );

TEST.RUNNER.register( "[ARGENT] dépense clampée (depuis la Bourse via popup), save → load restaure soldes et journal", function () {
    // La Bourse a 0 po : on en gagne 2, puis on tente d'en dépenser 5
    TEST_coinsOperation( "outside", "equipped", "po", 2, "" );
    return TEST.wait().then( function () {
        TEST_coinsOperation( "equipped", "outside", "po", 5, "" );
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        let _coins     = _character.getCoins();
        TEST.ASSERT.equal( _coins.getAmount( "equipped", "po" ), 0, "Le solde ne devrait jamais passer sous 0 (clamp), obtenu : " + _coins.getAmount( "equipped", "po" ) );
        let _chip = TEST_coinsChip( "equipped", "po" );
        TEST.ASSERT.equal( _chip ? _chip.querySelector( ".stuffs-coins-coin-value" ).textContent : null, "0", "La puce po de la Bourse devrait relire 0 après le clamp" );
        TEST.ASSERT.equal( _coins.getJournalEntries().length, 6, "Le journal devrait porter 6 entrées, obtenu : " + _coins.getJournalEntries().length );
        let _entry = _coins.getJournalEntries()[ 5 ];
        TEST.ASSERT.equal( _entry.location, "equipped", "L'entrée de dépense devrait porter l'emplacement d'où sort l'argent, obtenu : [" + _entry.location + "]" );
        TEST.ASSERT.equal( _entry.coins.po, -2, "L'entrée devrait porter le delta signé négatif du montant réellement parti (clampé à 2), obtenu : " + _entry.coins.po );
        TEST.ASSERT.equal( _entry.label, "Opération : Bourse → Extérieur", "Le libellé auto de la dépense devrait s'afficher, obtenu : [" + _entry.label + "]" );
        let _rows = TEST_coinsPane().querySelectorAll( ".stuffs-coins-entry" );
        TEST.ASSERT.equal( _rows.length, 6, "Les 6 entrées devraient être rendues (plus récent en tête), obtenu : " + _rows.length );
        if ( _rows.length === 6 ) {
            TEST.ASSERT.equal( _rows[ 0 ].querySelector( ".stuffs-coins-entry-amount" ).textContent, "−2po", "La dépense clampée devrait s'afficher signée en tête, obtenu : [" + _rows[ 0 ].querySelector( ".stuffs-coins-entry-amount" ).textContent + "]" );
        }
        TEST.ASSERT.equal( TEST_coinsPane().querySelector( ".stuffs-coins-title-total" ).textContent, "Argent — total : 2pp 2po", "Le titre devrait refléter le clamp (2pp + les 2po restés au Sac à dos), obtenu : [" + TEST_coinsPane().querySelector( ".stuffs-coins-title-total" ).textContent + "]" );
        // Relecture mémoire du save
        let _saved    = _character.getDataToSave();
        let _reloaded = new CHARACTER.Current();
        _reloaded.updateData( _saved );
        let _coins_reloaded = _reloaded.getCoins();
        TEST.ASSERT.equal( _coins_reloaded.getAmount( "equipped", "pp" ), 1, "Après load : pp Bourse = 1 attendu" );
        TEST.ASSERT.equal( _coins_reloaded.getAmount( "backpack", "pp" ), 1, "Après load : pp Sac à dos = 1 attendu" );
        TEST.ASSERT.equal( _coins_reloaded.getAmount( "equipped", "po" ), 0, "Après load : po Bourse = 0 attendu (clamp persisté)" );
        TEST.ASSERT.equal( _coins_reloaded.getJournalEntries().length, 6, "Après load : le journal devrait porter 6 entrées" );
        TEST.ASSERT.equal( _coins_reloaded.getJournalEntries()[ 1 ].label, "Butin du gobelin", "Après load : le libellé de la 2e entrée devrait être restauré" );
        TEST.ASSERT.equal( _coins_reloaded.getJournalEntries()[ 5 ].coins.po, -2, "Après load : le delta signé de la dépense devrait être restauré" );
        // Laisser la suite propre
        TEST.RESET.sheet();
    } );
} );

TEST.RUNNER.register( "[ARGENT] opérations impossibles = message dans la popup (de = vers, popup ouverte) ou sous le titre (solde insuffisant, zone) ; un gain valide efface le message", function () {
    TEST.RESET.sheet();
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.StuffsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        // de = vers : la popup refuse et reste ouverte
        let _btn = TEST_coinsPane().querySelector( ".stuffs-coins-op-button[data-op='move']" );
        _btn.click();
        let _popup = TEST_coinsPopup();
        TEST.ASSERT.notNull( _popup, "Le bouton transfert devrait ouvrir la popup" );
        if ( !_popup ) {
            return;
        }
        _popup.querySelector( ".coins-operation-popup-from" ).value = "equipped";
        _popup.querySelector( ".coins-operation-popup-to" ).value = "equipped";
        _popup.querySelector( ".coins-operation-popup-amount[data-coin='pc']" ).value = "5";
        _popup.querySelector( ".popup-up-valid" ).click();
        let _err = _popup.querySelector( ".coins-operation-popup-error" );
        TEST.ASSERT.ok( _err && _err.textContent.indexOf( "identiques" ) !== -1, "La popup devrait refuser de = vers avec son message, obtenu : [" + ( _err ? _err.textContent : "" ) + "]" );
        TEST.ASSERT.notNull( TEST_coinsPopup(), "La popup devrait rester ouverte sur de = vers" );
        TEST.ASSERT.equal( CONTROLLER.Character.current_character.getCoins().getJournalEntries().length, 0, "Aucune entrée de journal sur de = vers" );
        _popup.querySelector( ".popup-up-cancel" ).click();
        TEST.ASSERT.isNull( TEST_coinsPopup(), "Quitter devrait refermer la popup" );
        return TEST.wait();
    } ).then( function () {
        // Transfert depuis Bourse (solde 0) : rien ne peut partir, la popup
        // se ferme et la zone affiche le message
        TEST_coinsOperation( "equipped", "backpack", "pc", 5, "" );
        return TEST.wait();
    } ).then( function () {
        let _coins = CONTROLLER.Character.current_character.getCoins();
        TEST.ASSERT.equal( _coins.getAmount( "equipped", "pc" ), 0, "Le solde ne devrait pas bouger, obtenu : " + _coins.getAmount( "equipped", "pc" ) );
        TEST.ASSERT.equal( _coins.getJournalEntries().length, 0, "Aucune entrée de journal ne devrait être créée" );
        let _err = TEST_coinsPane().querySelector( ".stuffs-coins-add-error" );
        TEST.ASSERT.notNull( _err, "Un message devrait s'afficher sous le titre quand l'opération est impossible (pas assez de pièces)" );
        if ( _err ) {
            TEST.ASSERT.ok( _err.textContent.indexOf( "pas assez de pièces" ) !== -1, "Le message devrait expliquer le refus, obtenu : [" + _err.textContent + "]" );
        }
        // Un gain valide applique et efface le message
        TEST_coinsOperation( "outside", "equipped", "pc", 3, "gain" );
        return TEST.wait();
    } ).then( function () {
        let _coins = CONTROLLER.Character.current_character.getCoins();
        TEST.ASSERT.equal( _coins.getAmount( "equipped", "pc" ), 3, "Le gain de 3 pc devrait s'appliquer, obtenu : " + _coins.getAmount( "equipped", "pc" ) );
        TEST.ASSERT.equal( _coins.getJournalEntries().length, 1, "Le journal devrait porter 1 entrée" );
        TEST.ASSERT.isNull( TEST_coinsPane().querySelector( ".stuffs-coins-add-error" ), "Le message d'erreur devrait disparaître après une opération valide" );
        TEST.RESET.sheet();
    } );
} );
