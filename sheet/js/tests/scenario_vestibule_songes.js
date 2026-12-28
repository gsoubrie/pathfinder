"use strict";
/**
 * [VESTIBULE] suite indépendante (RESET) : le « Vestibule des songes »
 * (règle onirique 2026-12-26) :
 *  1. La location existe : puce de filtre, section, bourse 🌙 dans la zone
 *     Argent, hors encombrement. Son dépôt est RÉSERVÉ aux objets oniriques :
 *     un objet réel n'y entre pas (refus + feedback).
 *  2. Règle onirique des déplacements : un objet onirique (flag dream_origin,
 *     permanent une fois posé) ne s'entrepose QUE au Vestibule (jamais dans
 *     l'Entreposé réel) ; équipé / ceinture / sac à dos restent libres. La
 *     popup d'édition ne propose que les destinations autorisées et la carte
 *     porte la chip « 🌙 onirique ».
 *  3. Entrée/sortie du rêve par le bouton « 🌙 Rêve » de la bande PV de
 *     l'Aventure (accès débloqué par la case d'Ajustements) : en rêve les
 *     objets gagnés vont au SAC À DOS marqués oniriques ; à la sortie, les
 *     non magiques sont convertis en argent (prix × quantité) dans la bourse
 *     du Vestibule et retirés, journalisés des deux côtés (équipement +
 *     argent) ; les magiques restent EN GARDANT le trait onirique.
 *  4. Monnaie : Vestibule → lieu réel refusé (message), Vestibule → Extérieur
 *     et Extérieur → Vestibule acceptés.
 *  5. Save → load : location « dream_vestibule », flag onirique et bourse du
 *     Vestibule relus ; un vieux save sans flag au Vestibule est migré.
 */

function TEST_vestibulePane() {
    return document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "']" );
}

function TEST_vestibuleStuff( value ) {
    return CONTROLLER.Character.current_character.getStuffs().getStuffByAddress( "*", value, null )
        || ( function () {
            let _stuffs = CONTROLLER.Character.current_character.getStuffs();
            for ( let i = 0; i < _stuffs.getSize(); i++ ) {
                if ( _stuffs.getContent( i ).value === value ) { return _stuffs.getContent( i ); }
            }
            return null;
        } )();
}

function TEST_vestibuleDreamCheckbox() {
    return document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "'] .alternative-rule-dream-checkbox" );
}

function TEST_vestibuleDreamButton() {
    return document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.CombatWindow.NAME + "'] .combat-dream-button" );
}

function TEST_vestibuleDreamBox() {
    return document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.CombatWindow.NAME + "'] .combat-dream" );
}

// La roue crantée d'une entrée : le geste réel d'ouverture de l'édition
function TEST_vestibuleOpenEditPopup( kind, value ) {
    let _gear = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-entry[data-kind='" + kind + "'][data-value=" + JSON.stringify( value ) + "] .stuffs-entry-edit" );
    if ( !_gear ) {
        return;
    }
    _gear.click();
}

TEST.RUNNER.register( "[VESTIBULE] la location existe : puce, section, bourse 🌙, dépôt réservé aux objets oniriques", function () {

    TEST.RESET.sheet();

    let _bulk_before = 0;

    return TEST.clickTab( ".character-sheet-windows", CHARACTER.StuffsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _pane = TEST_vestibulePane();
        // puce de filtre
        let _chip = _pane.querySelector( ".stuffs-location-filter[data-location='dream_vestibule']" );
        TEST.ASSERT.notNull( _chip, "La puce « Vestibule des songes » devrait exister dans la barre de filtres" );
        TEST.ASSERT.ok( _chip && _chip.textContent.indexOf( "Vestibule des songes (0)" ) !== -1, "La puce compte les entrées du Vestibule, obtenu : " + ( _chip && _chip.textContent ) );
        // section (vide au départ)
        TEST.ASSERT.notNull( _pane.querySelector( ".stuffs-section[data-location='dream_vestibule']" ), "La section Vestibule devrait être rendue" );
        TEST.ASSERT.notNull( _pane.querySelector( ".stuffs-section[data-location='dream_vestibule'] .stuffs-empty" ), "Section vide = état vide affiché" );
        // bourse dans la zone Argent
        TEST.ASSERT.notNull( _pane.querySelector( ".stuffs-coins-location[data-location='dream_vestibule']" ), "La bourse 🌙 du Vestibule devrait être dans la zone Argent" );
        // le bouton « Fin du rêve » a quitté le Vestibule (décision
        // utilisateur : la sortie du rêve se fait par le bouton de l'Aventure)
        TEST.ASSERT.isNull( _pane.querySelector( ".stuffs-section[data-location='dream_vestibule'] .stuffs-dream-end" ), "Le bouton « Fin du rêve » ne doit plus être rendu dans la section Vestibule" );
        // un objet RÉEL n'entre pas au Vestibule
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "other", "param__stuff__value": "Acte d'authenticité" } );
        return TEST.wait();
    } ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__stuff__set_location", { "param__stuff__kind": "other", "param__stuff__value": "Acte d'authenticité", "param__stuff__serial": "", "param__stuff__location": "dream_vestibule" } );
        return TEST.wait();
    } ).then( function () {
        let _st = TEST_vestibuleStuff( "Acte d'authenticité" );
        TEST.ASSERT.equal( _st ? _st.location : null, "backpack", "L'objet réel RESTE au sac à dos (dépôt au Vestibule refusé)" );
        let _err = TEST_vestibulePane().querySelector( ".stuffs-add-error" );
        TEST.ASSERT.notNull( _err, "Le refus devrait s'afficher en feedback" );
        TEST.ASSERT.ok( _err && _err.textContent.indexOf( "seuls les objets oniriques" ) !== -1, "Le message réserve le Vestibule aux oniriques, obtenu : " + ( _err && _err.textContent ) );
        // un objet onirique (gain de rêve) y entre, lui
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "potion", "param__stuff__value": "Potion de guérison mineure", "param__stuff__dream_origin": true } );
        return TEST.wait();
    } ).then( function () {
        let _st = TEST_vestibuleStuff( "Potion de guérison mineure" );
        TEST.ASSERT.equal( _st ? _st.location : null, "backpack", "Le gain onirique arrive au sac à dos" );
        TEST.ASSERT.ok( _st && _st.isDreamOrigin(), "Le gain onirique porte le flag dream_origin" );
        _bulk_before = CONTROLLER.Character.current_character.getStuffs().getBulkTotal( STUFF.CARRIED_LOCATIONS );
        CONTROLLER.Character.doActionAfter( "event__stuff__set_location", { "param__stuff__kind": "potion", "param__stuff__value": "Potion de guérison mineure", "param__stuff__serial": "", "param__stuff__location": "dream_vestibule" } );
        return TEST.wait();
    } ).then( function () {
        let _st = TEST_vestibuleStuff( "Potion de guérison mineure" );
        TEST.ASSERT.equal( _st ? _st.location : null, "dream_vestibule", "L'objet onirique entre au Vestibule" );
        // hors encombrement : le Vestibule ne pèse pas dans le porté
        let _stuffs = CONTROLLER.Character.current_character.getStuffs();
        TEST.ASSERT.equal( _stuffs.getBulkTotal( STUFF.CARRIED_LOCATIONS ), _bulk_before - ( _st ? STUFFS.getEntryBulk( _st ) : 0 ), "Le Vestibule ne pèse pas dans l'encombrement porté" );
        // le journal trace le déplacement
        let _journal = _stuffs.getJournalEntries();
        TEST.ASSERT.equal( _journal[ _journal.length - 1 ].label, "Déplacé : Potion de guérison mineure → Vestibule des songes", "Journal du déplacement, obtenu : [" + _journal[ _journal.length - 1 ].label + "]" );
        // la puce compte 1
        let _chip = TEST_vestibulePane().querySelector( ".stuffs-location-filter[data-location='dream_vestibule']" );
        TEST.ASSERT.ok( _chip.textContent.indexOf( "(1)" ) !== -1, "La puce compte 1 entrée, obtenu : " + _chip.textContent );
        // nettoyage pour laisser la suite propre
        CONTROLLER.Character.doActionAfter( "event__stuff__remove", { "param__stuff__kind": "potion", "param__stuff__value": "Potion de guérison mineure", "param__stuff__serial": "" } );
        CONTROLLER.Character.doActionAfter( "event__stuff__remove", { "param__stuff__kind": "other", "param__stuff__value": "Acte d'authenticité", "param__stuff__serial": "" } );
        return TEST.wait();
    } );
} );

TEST.RUNNER.register( "[VESTIBULE] règle onirique : un onirique ne s'entrepose qu'au Vestibule, la popup ne propose que les destinations autorisées", function () {

    TEST.RESET.sheet();

    return TEST.clickTab( ".character-sheet-windows", CHARACTER.StuffsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        // un objet réel et un objet onirique
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "weapon", "param__stuff__value": "Dague" } );
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "other", "param__stuff__value": "Acte d'authenticité", "param__stuff__dream_origin": true } );
        return TEST.wait();
    } ).then( function () {
        // le réel n'entre pas au Vestibule
        CONTROLLER.Character.doActionAfter( "event__stuff__set_location", { "param__stuff__kind": "weapon", "param__stuff__value": "Dague", "param__stuff__serial": "", "param__stuff__location": "dream_vestibule" } );
        return TEST.wait();
    } ).then( function () {
        let _st = TEST_vestibuleStuff( "Dague" );
        TEST.ASSERT.equal( _st ? _st.location : null, "backpack", "L'objet réel ne doit pas entrer au Vestibule" );
        // l'onirique ne s'entrepose pas dans le monde réel
        CONTROLLER.Character.doActionAfter( "event__stuff__set_location", { "param__stuff__kind": "other", "param__stuff__value": "Acte d'authenticité", "param__stuff__serial": "", "param__stuff__location": "stored" } );
        return TEST.wait();
    } ).then( function () {
        let _st = TEST_vestibuleStuff( "Acte d'authenticité" );
        TEST.ASSERT.equal( _st ? _st.location : null, "backpack", "L'objet onirique ne doit pas être entreposé dans le monde réel" );
        let _err = TEST_vestibulePane().querySelector( ".stuffs-add-error" );
        TEST.ASSERT.ok( _err && _err.textContent.indexOf( "Vestibule des songes" ) !== -1, "Le refus devrait citer le Vestibule, obtenu : " + ( _err && _err.textContent ) );
        // équipé : libre pour l'onirique
        CONTROLLER.Character.doActionAfter( "event__stuff__set_location", { "param__stuff__kind": "other", "param__stuff__value": "Acte d'authenticité", "param__stuff__serial": "", "param__stuff__location": "equipped" } );
        return TEST.wait();
    } ).then( function () {
        let _equipped = TEST_vestibuleStuff( "Acte d'authenticité" );
        TEST.ASSERT.equal( _equipped ? _equipped.location : null, "equipped", "L'objet onirique s'équipe librement" );
        // dépôt au Vestibule : libre pour l'onirique
        CONTROLLER.Character.doActionAfter( "event__stuff__set_location", { "param__stuff__kind": "other", "param__stuff__value": "Acte d'authenticité", "param__stuff__serial": "", "param__stuff__location": "dream_vestibule" } );
        return TEST.wait();
    } ).then( function () {
        let _deposited = TEST_vestibuleStuff( "Acte d'authenticité" );
        TEST.ASSERT.equal( _deposited ? _deposited.location : null, "dream_vestibule", "L'objet onirique se dépose au Vestibule" );
        // la carte porte la chip « 🌙 onirique »
        let _card = TEST_vestibulePane().querySelector( ".stuffs-section[data-location='dream_vestibule'] .stuffs-entry[data-value=\"Acte d'authenticité\"]" );
        TEST.ASSERT.notNull( _card ? _card.querySelector( ".stuffs-entry-trait--dream" ) : null, "La carte de l'onirique devrait porter la chip 🌙 onirique" );
        // popup d'édition de l'onirique : pas d'option « Entreposé »
        TEST_vestibuleOpenEditPopup( "other", "Acte d'authenticité" );
        return TEST.wait();
    } ).then( function () {
        let _popup = document.querySelector( "body > .popup .stuffs-edit-popup" );
        TEST.ASSERT.notNull( _popup, "La popup d'édition devrait être ouverte" );
        TEST.ASSERT.isNull( _popup ? _popup.querySelector( ".stuffs-form-popup-location .single-select-option[data-value='stored']" ) : null, "Pas d'option Entreposé pour un objet onirique" );
        TEST.ASSERT.notNull( _popup ? _popup.querySelector( ".stuffs-form-popup-location .single-select-option[data-value='dream_vestibule']" ) : null, "L'option Vestibule est proposée à un objet onirique" );
        if ( _popup ) {
            _popup.querySelector( ".popup-up-cancel" ).click();
        }
        return TEST.wait();
    } ).then( function () {
        // popup d'édition du réel : pas d'option « Vestibule »
        TEST_vestibuleOpenEditPopup( "weapon", "Dague" );
        return TEST.wait();
    } ).then( function () {
        let _popup = document.querySelector( "body > .popup .stuffs-edit-popup" );
        TEST.ASSERT.notNull( _popup, "La popup d'édition devrait être ouverte" );
        TEST.ASSERT.isNull( _popup ? _popup.querySelector( ".stuffs-form-popup-location .single-select-option[data-value='dream_vestibule']" ) : null, "Pas d'option Vestibule pour un objet réel" );
        TEST.ASSERT.notNull( _popup ? _popup.querySelector( ".stuffs-form-popup-location .single-select-option[data-value='stored']" ) : null, "L'option Entreposé est proposée à un objet réel" );
        if ( _popup ) {
            _popup.querySelector( ".popup-up-cancel" ).click();
        }
        return TEST.wait();
    } );
} );

TEST.RUNNER.register( "[VESTIBULE] rêve activé par le bouton de l'Aventure : gains au sac à dos marqués oniriques, sortie = conversion dans la bourse du Vestibule", function () {

    TEST.RESET.sheet();

    // l'accès se débloque dans Ajustements, le rêve s'active dans l'Aventure
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.AdjustmentsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _checkbox = TEST_vestibuleDreamCheckbox();
        TEST.ASSERT.notNull( _checkbox, "La case « Accès au monde onirique » devrait être rendue" );
        TEST.ASSERT.notOk( _checkbox.checked, "L'accès devrait être coupé par défaut" );
        _checkbox.click();
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        TEST.ASSERT.ok( _character.isDreamAccessActive(), "La case devrait débloquer l'accès" );
        TEST.ASSERT.notOk( _character.isDreamModeActive(), "L'accès seul n'active pas le rêve" );
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.CombatWindow.NAME );
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _box    = TEST_vestibuleDreamBox();
        let _button = TEST_vestibuleDreamButton();
        TEST.ASSERT.equal( _box ? _box.getAttribute( "data-access" ) : null, "1", "Avec l'accès, le bouton Rêve est visible dans la bande PV" );
        TEST.ASSERT.equal( _button ? _button.textContent : null, "🌙 Rêve", "Libellé du bouton au repos, obtenu : " + ( _button && _button.textContent ) );
        _button.click();
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        TEST.ASSERT.ok( _character.isDreamModeActive(), "Le bouton devrait activer le rêve" );
        TEST.ASSERT.equal( document.body.dataset.dreamActive, "1", "Le fond de feuille devrait être teinté rêve (data-dream-active)" );
        let _button = TEST_vestibuleDreamButton();
        TEST.ASSERT.equal( _button ? _button.getAttribute( "data-active" ) : null, "1", "Le bouton devrait être allumé" );
        TEST.ASSERT.equal( _button ? _button.textContent : null, "🌙 En rêve · terminer", "Libellé du bouton en rêve, obtenu : " + ( _button && _button.textContent ) );
        // en rêve, les ajouts vont au SAC À DOS marqués oniriques
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "other", "param__stuff__value": "Acte d'authenticité" } );
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "weapon", "param__stuff__value": "Dague (Puissance d'arme +1)" } );
        return TEST.wait();
    } ).then( function () {
        let _acte  = TEST_vestibuleStuff( "Acte d'authenticité" );
        let _dague = TEST_vestibuleStuff( "Dague (Puissance d'arme +1)" );
        TEST.ASSERT.equal( _acte ? _acte.location : null, "backpack", "L'acte ajouté en rêve devrait arriver au sac à dos" );
        TEST.ASSERT.ok( _acte && _acte.isDreamOrigin(), "L'acte ajouté en rêve devrait porter le trait onirique" );
        TEST.ASSERT.equal( _dague ? _dague.location : null, "backpack", "La dague ajoutée en rêve devrait arriver au sac à dos" );
        TEST.ASSERT.ok( _dague && _dague.isDreamOrigin(), "La dague ajoutée en rêve devrait porter le trait onirique" );
        let _price = STUFFS.priceToPc( STUFFS.getByName( "Acte d'authenticité" ) );
        TEST.ASSERT.ok( _price > 0, "L'acte a un prix scrapé, obtenu : " + _price );
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.StuffsWindow.NAME );
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        // la chip onirique s'affiche sur les cartes du sac à dos
        let _section = TEST_vestibulePane().querySelector( ".stuffs-section[data-location='backpack']" );
        TEST.ASSERT.notNull( _section ? _section.querySelector( ".stuffs-entry[data-value=\"Acte d'authenticité\"] .stuffs-entry-trait--dream" ) : null, "La chip onirique devrait être visible sur la carte de l'acte" );
        // la sortie du rêve se fait par le bouton de l'Aventure
        let _button = TEST_vestibuleDreamButton();
        TEST.ASSERT.ok( _button && _button.getAttribute( "data-active" ) === "1", "Pré-condition : rêve toujours actif" );
        _button.click();
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        TEST.ASSERT.notOk( _character.isDreamModeActive(), "Le bouton devrait terminer le rêve" );
        TEST.ASSERT.ok( _character.isDreamAccessActive(), "L'accès reste débloqué après la sortie" );
        TEST.ASSERT.equal( document.body.dataset.dreamActive, "0", "Le fond de feuille devrait retrouver son teint normal" );
        let _button = TEST_vestibuleDreamButton();
        TEST.ASSERT.equal( _button ? _button.getAttribute( "data-active" ) : null, "0", "Le bouton devrait être éteint" );
        TEST.ASSERT.equal( _button ? _button.textContent : null, "🌙 Rêve", "Libellé du bouton après la sortie, obtenu : " + ( _button && _button.textContent ) );
        // l'acte non magique est converti et retiré, la dague magique reste EN GARDANT son trait
        TEST.ASSERT.isNull( TEST_vestibuleStuff( "Acte d'authenticité" ), "L'objet non magique est retiré à la Fin du rêve" );
        let _dague = TEST_vestibuleStuff( "Dague (Puissance d'arme +1)" );
        TEST.ASSERT.equal( _dague ? _dague.location : null, "backpack", "L'objet magique RESTE au sac à dos" );
        TEST.ASSERT.ok( _dague && _dague.isDreamOrigin(), "L'objet magique GARDE le trait onirique (droit de passage)" );
        // l'argent est arrivé dans la bourse du Vestibule
        let _coins  = _character.getCoins();
        let _after  = _coins.getAmount( "dream_vestibule", "pc" ) + 10 * _coins.getAmount( "dream_vestibule", "pa" ) + 100 * _coins.getAmount( "dream_vestibule", "po" ) + 1000 * _coins.getAmount( "dream_vestibule", "pp" );
        let _price  = STUFFS.priceToPc( STUFFS.getByName( "Acte d'authenticité" ) );
        TEST.ASSERT.equal( _after, _price, "La bourse du Vestibule a reçu le prix de l'acte (" + _price + " pc), obtenu : " + _after );
        // feedback affiché, pas de bouton dans la section Vestibule
        let _fb = TEST_vestibulePane().querySelector( ".stuffs-dream-feedback" );
        TEST.ASSERT.notNull( _fb, "Le retour Fin du rêve devrait s'afficher" );
        TEST.ASSERT.ok( _fb && _fb.textContent.indexOf( "1 objet" ) !== -1, "Le feedback compte la conversion, obtenu : " + ( _fb && _fb.textContent ) );
        TEST.ASSERT.isNull( TEST_vestibulePane().querySelector( ".stuffs-section[data-location='dream_vestibule'] .stuffs-dream-end" ), "Le bouton « Fin du rêve » ne doit pas réapparaître dans le Vestibule" );
        // journaux des deux côtés
        let _j_stuffs = _character.getStuffs().getJournalEntries();
        let _dream_line = null;
        _j_stuffs.forEach( function ( e ) { if ( e.action === "dream" ) { _dream_line = e; } } );
        TEST.ASSERT.notNull( _dream_line, "Journal équipement : ligne « Fin du rêve »" );
        TEST.ASSERT.ok( _dream_line && _dream_line.label.indexOf( "Acte d'authenticité" ) !== -1 && _dream_line.label.indexOf( "converti" ) !== -1, "La ligne cite l'objet converti, obtenu : " + ( _dream_line && _dream_line.label ) );
        let _j_coins = _character.getCoins().getJournalEntries();
        let _coin_line = null;
        _j_coins.forEach( function ( e ) { if ( ( e.label || "" ).indexOf( "Fin du rêve" ) !== -1 ) { _coin_line = e; } } );
        TEST.ASSERT.notNull( _coin_line, "Journal argent : ligne « Fin du rêve » dans la bourse du Vestibule" );
        TEST.ASSERT.equal( _coin_line ? _coin_line.location : null, "dream_vestibule", "La ligne d'argent porte le Vestibule" );
    } );
} );

TEST.RUNNER.register( "[VESTIBULE] monnaie : Vestibule → lieu réel refusé (message), Vestibule → Extérieur et Extérieur → Vestibule OK", function () {

    TEST.RESET.sheet();

    return TEST.clickTab( ".character-sheet-windows", CHARACTER.StuffsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _coins = CONTROLLER.Character.current_character.getCoins();
        // on crédite la bourse du Vestibule (gain depuis l'Extérieur : autorisé)
        let ok_in = _coins.applyOperation( "outside", "dream_vestibule", { "pp": 0, "po": 5, "pa": 0, "pc": 0 }, "test" );
        TEST.ASSERT.equal( ok_in, true, "Extérieur → Vestibule accepté (dépôt dans le monde des songes)" );
        TEST.ASSERT.equal( _coins.getAmount( "dream_vestibule", "po" ), 5, "La bourse du Vestibule a reçu 5 po" );
        // Vestibule → Bourse (lieu réel) : refusé avec le message du rêve
        let ok_move = _coins.applyOperation( "dream_vestibule", "equipped", { "pp": 0, "po": 1, "pa": 0, "pc": 0 }, "test" );
        TEST.ASSERT.equal( ok_move, false, "Vestibule → lieu réel refusé" );
        TEST.ASSERT.ok( ( _coins.getLastOperationError() || "" ).indexOf( "monde des songes" ) !== -1, "Le message de refus cite le monde des songes, obtenu : " + _coins.getLastOperationError() );
        TEST.ASSERT.equal( _coins.getAmount( "dream_vestibule", "po" ), 5, "Rien n'a bougé après le refus" );
        TEST.ASSERT.equal( _coins.getAmount( "equipped", "po" ), 0, "La Bourse n'a rien reçu" );
        // Vestibule → Extérieur : accepté (dépense dans le monde des songes)
        let ok_out = _coins.applyOperation( "dream_vestibule", "outside", { "pp": 0, "po": 2, "pa": 0, "pc": 0 }, "test" );
        TEST.ASSERT.equal( ok_out, true, "Vestibule → Extérieur accepté (dépense dans le monde des songes)" );
        TEST.ASSERT.equal( _coins.getAmount( "dream_vestibule", "po" ), 3, "Il reste 3 po au Vestibule" );
        // via le bus : le refus s'affiche dans la zone Argent
        CONTROLLER.Character.doActionAfter( "event__coins__operation", { "param__coins__from": "dream_vestibule", "param__coins__to": "backpack", "param__coins__po": 1, "param__coins__pp": 0, "param__coins__pa": 0, "param__coins__pc": 0 } );
        return TEST.wait();
    } ).then( function () {
        let _err = TEST_vestibulePane().querySelector( ".stuffs-coins-add-error" );
        TEST.ASSERT.notNull( _err, "Le refus Vestibule → Sac à dos s'affiche sous le titre Argent" );
        TEST.ASSERT.ok( _err && _err.textContent.indexOf( "monde des songes" ) !== -1, "Le message affiché est celui du rêve, obtenu : " + ( _err && _err.textContent ) );
    } );
} );

TEST.RUNNER.register( "[VESTIBULE] save → load : location, flag onirique et bourse persistés, vieux save migré", function () {

    TEST.RESET.sheet();

    return TEST.clickTab( ".character-sheet-windows", CHARACTER.StuffsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        // gain onirique puis dépôt au Vestibule (seul chemin autorisé)
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "other", "param__stuff__value": "Acte d'authenticité", "param__stuff__dream_origin": true } );
        return TEST.wait();
    } ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__stuff__set_location", { "param__stuff__kind": "other", "param__stuff__value": "Acte d'authenticité", "param__stuff__serial": "", "param__stuff__location": "dream_vestibule" } );
        CONTROLLER.Character.doActionAfter( "event__coins__operation", { "param__coins__from": "outside", "param__coins__to": "dream_vestibule", "param__coins__po": 3, "param__coins__pp": 0, "param__coins__pa": 0, "param__coins__pc": 0 } );
        return TEST.wait();
    } ).then( function () {
        let _saved = CONTROLLER.Character.current_character.getDataToSave();
        TEST.ASSERT.ok( _saved.stuffs.some( function ( s ) { return s.location === "dream_vestibule" && s.dream_origin === true; } ), "Le save porte location=dream_vestibule ET dream_origin" );
        TEST.ASSERT.equal( _saved.coins.amounts.dream_vestibule.po, 3, "Le save porte la bourse du Vestibule (3 po)" );
        let _reloaded = new CHARACTER.Current();
        _reloaded.updateData( _saved );
        let _st = null;
        let _stuffs = _reloaded.getStuffs();
        for ( let i = 0; i < _stuffs.getSize(); i++ ) {
            if ( _stuffs.getContent( i ).value === "Acte d'authenticité" ) { _st = _stuffs.getContent( i ); }
        }
        TEST.ASSERT.notNull( _st, "L'objet est relu" );
        TEST.ASSERT.equal( _st ? _st.location : null, "dream_vestibule", "La location Vestibule survit à la relecture" );
        TEST.ASSERT.ok( _st && _st.isDreamOrigin(), "Le flag onirique survit à la relecture" );
        TEST.ASSERT.equal( _reloaded.getCoins().getAmount( "dream_vestibule", "po" ), 3, "La bourse du Vestibule survit à la relecture" );
        // VIEUX SAVE : sans le flag, la relecture le pose (tout objet au
        // Vestibule est onirique)
        let _old_save = JSON.parse( JSON.stringify( _saved ) );
        for ( let i = 0; i < _old_save.stuffs.length; i++ ) {
            delete _old_save.stuffs[ i ].dream_origin;
        }
        let _reloaded_old = new CHARACTER.Current();
        _reloaded_old.updateData( _old_save );
        let _st_old = null;
        let _stuffs_old = _reloaded_old.getStuffs();
        for ( let i = 0; i < _stuffs_old.getSize(); i++ ) {
            if ( _stuffs_old.getContent( i ).value === "Acte d'authenticité" ) { _st_old = _stuffs_old.getContent( i ); }
        }
        TEST.ASSERT.equal( _st_old ? _st_old.location : null, "dream_vestibule", "Le vieux save garde sa location Vestibule" );
        TEST.ASSERT.ok( _st_old && _st_old.isDreamOrigin(), "Le vieux save sans flag est MIGRÉ : l'objet du Vestibule devient onirique" );
    } );
} );
