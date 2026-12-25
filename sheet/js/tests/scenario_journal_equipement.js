"use strict";
/**
 * [JOURNAL ÉQUIPEMENT] suite indépendante (RESET) : le journal de
 * l'onglet Équipement (CHARACTER.Stuffs, save key « stuffs_journal »)
 * enregistre TOUS les gestes sur l'inventaire, pas seulement l'or :
 *  1. Ajout + modifications (équiper, commentaire, quantité) = lignes du
 *     domaine ET du DOM, du plus récent au plus ancien, l'état ouvert du
 *     <details> survit aux re-rendus.
 *  2. Retrait = « Retrait » ; don (« Donner à… », stub Firestore) = « Don ».
 *  3. Drop de loot (prise hors ligne) = ligne « Fouille ».
 *  4. Save → load : le journal est persisté ; la croix ✕ retire une ligne
 *     (domaine + DOM), l'inventaire reste inchangé.
 */

function TEST_journalPane() {
    return document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "']" );
}

function TEST_journalRows() {
    let _pane = TEST_journalPane();
    return _pane ? _pane.querySelectorAll( ".stuffs-journal-list .stuffs-journal-entry" ) : [];
}

function TEST_journalDomain() {
    return CONTROLLER.Character.current_character.getStuffs().getJournalEntries();
}

function TEST_journalStubTransfer( result ) {
    let _orig  = {
        "isConfigured"   : REMOTE.Save.isConfigured,
        "transferStuffTo": REMOTE.Save.transferStuffTo,
        "push"           : REMOTE.Save.push
    };
    let _calls = [];
    REMOTE.Save.isConfigured    = function () { return true; };
    REMOTE.Save.transferStuffTo = function ( to_uuid, stuff_data, from_name ) {
        _calls.push( { "to_uuid": to_uuid, "from_name": from_name } );
        return Promise.resolve( result );
    };
    REMOTE.Save.push            = function () { return Promise.resolve( { "ok": true } ); };
    return {
        "calls"  : _calls,
        "restore": function () {
            REMOTE.Save.isConfigured    = _orig.isConfigured;
            REMOTE.Save.transferStuffTo = _orig.transferStuffTo;
            REMOTE.Save.push            = _orig.push;
        }
    };
}

TEST.RUNNER.register( "[JOURNAL ÉQUIPEMENT] ajout + modifications = lignes domaine + DOM, plus récent d'abord, <details> ouvert conservé", function () {

    TEST.RESET.sheet();

    return TEST.clickTab( ".character-sheet-windows", CHARACTER.StuffsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        // Le <details> est ouvert au clic sur son summary et survit au re-rendu
        let _summary = TEST_journalPane().querySelector( ".stuffs-journal-details > .stuffs-journal-title" );
        TEST.ASSERT.notNull( _summary, "Le journal de l'équipement devrait être rendu en pied d'onglet" );
        if ( _summary ) {
            _summary.click();
        }
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "weapon", "param__stuff__value": "Épée longue" } );
        return TEST.wait();
    } ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__stuff__set_location", { "param__stuff__kind": "weapon", "param__stuff__value": "Épée longue", "param__stuff__serial": "", "param__stuff__location": "equipped" } );
        return TEST.wait();
    } ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__stuff__edit_comment", { "param__stuff__kind": "weapon", "param__stuff__value": "Épée longue", "param__stuff__serial": "", "param__stuff__comment": "Héritage du père" } );
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "potion", "param__stuff__value": "Potion de guérison mineure" } );
        return TEST.wait();
    } ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__stuff__edit_quantity", { "param__stuff__kind": "potion", "param__stuff__value": "Potion de guérison mineure", "param__stuff__serial": "", "param__stuff__quantity": "5" } );
        return TEST.wait();
    } ).then( function () {
        let _journal = TEST_journalDomain();
        TEST.ASSERT.equal( _journal.length, 5, "5 gestes devraient être journalisés, obtenu : " + _journal.length );
        TEST.ASSERT.equal( _journal[ 0 ].action, "add", "Le 1er geste est un ajout, obtenu : " + _journal[ 0 ].action );
        TEST.ASSERT.equal( _journal[ 0 ].label, "Ajout : Épée longue → Sac à dos", "Libellé de l'ajout, obtenu : [" + _journal[ 0 ].label + "]" );
        TEST.ASSERT.equal( _journal[ 1 ].action, "edit", "L'équipage est une modification, obtenu : " + _journal[ 1 ].action );
        TEST.ASSERT.equal( _journal[ 1 ].label, "Déplacé : Épée longue → Équipé", "Libellé du déplacement, obtenu : [" + _journal[ 1 ].label + "]" );
        TEST.ASSERT.equal( _journal[ 2 ].label, "Commentaire : Épée longue — « Héritage du père »", "Libellé du commentaire, obtenu : [" + _journal[ 2 ].label + "]" );
        TEST.ASSERT.equal( _journal[ 3 ].action, "add", "Le second ajout (potion) est journalisé, obtenu : " + _journal[ 3 ].action );
        TEST.ASSERT.equal( _journal[ 4 ].label, "Quantité : Potion de guérison mineure × 5", "Libellé de la quantité, obtenu : [" + _journal[ 4 ].label + "]" );
        // DOM : 5 lignes, la plus récente en tête, le <details> toujours ouvert
        let _rows = TEST_journalRows();
        TEST.ASSERT.equal( _rows.length, 5, "5 lignes au DOM, obtenu : " + _rows.length );
        if ( _rows.length === 5 ) {
            TEST.ASSERT.equal( _rows[ 0 ].querySelector( ".stuffs-journal-entry-label" ).textContent, "Quantité : Potion de guérison mineure × 5", "La ligne la plus récente est en tête du DOM" );
            TEST.ASSERT.equal( _rows[ 0 ].getAttribute( "data-action" ), "edit", "data-action de la ligne en tête" );
            TEST.ASSERT.equal( _rows[ 4 ].getAttribute( "data-action" ), "add", "La ligne la plus ancienne est en bas" );
            TEST.ASSERT.ok( _rows[ 0 ].querySelector( ".stuffs-journal-entry-remove" ), "Chaque ligne porte sa croix de retrait" );
        }
        let _details = TEST_journalPane().querySelector( ".stuffs-journal-details" );
        TEST.ASSERT.ok( _details && _details.hasAttribute( "open" ), "Le <details> ouvert devrait survivre aux re-rendus" );
    } );
} );

TEST.RUNNER.register( "[JOURNAL ÉQUIPEMENT] retrait = « Retrait », don « Donner à… » = « Don » (stub Firestore)", function () {

    TEST.RESET.sheet();
    let _stub = TEST_journalStubTransfer( { "ok": true, "name": "Soléane", "doc_id": "dest-uuid" } );

    return TEST.clickTab( ".character-sheet-windows", CHARACTER.StuffsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "weapon", "param__stuff__value": "Dague" } );
        return TEST.wait();
    } ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__stuff__remove", { "param__stuff__kind": "weapon", "param__stuff__value": "Dague", "param__stuff__serial": "" } );
        return TEST.wait();
    } ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "weapon", "param__stuff__value": "Dague" } );
        return TEST.wait();
    } ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__stuff__transfer", { "param__stuff__kind": "weapon", "param__stuff__value": "Dague", "param__stuff__serial": "", "param__stuff__to_uuid": "dest-uuid", "param__stuff__to_name": "Soléane" } );
        return TEST.wait();
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.equal( _stub.calls.length, 1, "transferStuffTo devrait être appelé une fois" );
        let _journal = TEST_journalDomain();
        TEST.ASSERT.equal( _journal.length, 4, "4 gestes journalisés (ajout, retrait, ajout, don), obtenu : " + _journal.length );
        TEST.ASSERT.equal( _journal[ 1 ].action, "remove", "Le retrait journalise « remove », obtenu : " + _journal[ 1 ].action );
        TEST.ASSERT.equal( _journal[ 1 ].label, "Retrait : Dague", "Libellé du retrait, obtenu : [" + _journal[ 1 ].label + "]" );
        TEST.ASSERT.equal( _journal[ 3 ].action, "transfer", "Le don journalise « transfer », obtenu : " + _journal[ 3 ].action );
        TEST.ASSERT.equal( _journal[ 3 ].label, "Donné à Soléane : Dague", "Libellé du don, obtenu : [" + _journal[ 3 ].label + "]" );
        TEST.ASSERT.isNull( CONTROLLER.Character.current_character.getStuffs().getStuffByAddress( "weapon", "Dague", null ), "L'objet donné a quitté le domaine" );
        let _rows = TEST_journalRows();
        TEST.ASSERT.equal( _rows.length, 4, "4 lignes au DOM, obtenu : " + _rows.length );
        if ( _rows.length === 4 ) {
            TEST.ASSERT.equal( _rows[ 0 ].getAttribute( "data-action" ), "transfer", "La ligne du don est en tête avec sa puce « Don »" );
            TEST.ASSERT.equal( _rows[ 0 ].querySelector( ".stuffs-journal-entry-action" ).textContent, "Don", "La puce affiche « Don », obtenu : [" + _rows[ 0 ].querySelector( ".stuffs-journal-entry-action" ).textContent + "]" );
        }
        return TEST.withCleanup( TEST.wait(), function () { _stub.restore(); } );
    } );
} );

TEST.RUNNER.register( "[JOURNAL ÉQUIPEMENT] drop de loot (prise hors ligne) = ligne « Fouille » + objet au sac à dos", function () {

    TEST.RESET.sheet();

    return TEST.clickTab( ".character-sheet-windows", CHARACTER.StuffsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        _character.getLoot().updateData( [ {
            "uuid"        : "loot__j1",
            "name"        : "Gobelin",
            "lines"       : [ { "item": "Potion de guérison mineure", "qty": 2, "qty_total": 2, "kind": "potion" } ],
            "coins"       : { "pp": 0, "po": 0, "pa": 0, "pc": 0 },
            "coins_total" : { "pp": 0, "po": 0, "pa": 0, "pc": 0 },
            "note"        : "",
            "rolls"       : [],
            "found"       : false
        } ] );
        _character.doActionAfter( "event__loot__take_line", { "param__loot__uuid": "loot__j1", "param__loot__line": "0", "param__loot__qty": "2" } );
        return TEST.wait();
    } ).then( function () {
        let _journal = TEST_journalDomain();
        TEST.ASSERT.equal( _journal.length, 1, "La prise de loot devrait être journalisée, obtenu : " + _journal.length );
        TEST.ASSERT.equal( _journal[ 0 ].action, "loot", "Action « loot », obtenu : " + _journal[ 0 ].action );
        TEST.ASSERT.ok( _journal[ 0 ].label.indexOf( "Fouille : 2× Potion de guérison mineure" ) === 0, "Libellé de la fouille, obtenu : [" + _journal[ 0 ].label + "]" );
        TEST.ASSERT.equal( CONTROLLER.Character.current_character.getStuffs().getStuffByAddress( "potion", "Potion de guérison mineure", null ) !== null, true, "La potion devrait être au sac à dos" );
        let _rows = TEST_journalRows();
        TEST.ASSERT.equal( _rows.length, 1, "1 ligne au DOM, obtenu : " + _rows.length );
        if ( _rows.length === 1 ) {
            TEST.ASSERT.equal( _rows[ 0 ].querySelector( ".stuffs-journal-entry-action" ).textContent, "Fouille", "La puce affiche « Fouille »" );
        }
    } );
} );

TEST.RUNNER.register( "[JOURNAL ÉQUIPEMENT] save → load persiste le journal ; la croix ✕ retire une ligne sans toucher l'inventaire", function () {

    TEST.RESET.sheet();

    return TEST.clickTab( ".character-sheet-windows", CHARACTER.StuffsWindow.NAME ).then( function () {
        return TEST.wait();
    } ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "weapon", "param__stuff__value": "Épée longue" } );
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "potion", "param__stuff__value": "Potion de guérison mineure" } );
        return TEST.wait();
    } ).then( function () {
        // Save → load : le journal ride la clé stuffs_journal
        let _saved = CONTROLLER.Character.current_character.getDataToSave();
        TEST.ASSERT.isArray( _saved.stuffs_journal, "La sauvegarde devrait porter la clé stuffs_journal" );
        TEST.ASSERT.equal( _saved.stuffs_journal.length, 2, "2 lignes dans le save, obtenu : " + ( _saved.stuffs_journal ? _saved.stuffs_journal.length : "absent" ) );
        let _reloaded = new CHARACTER.Current();
        _reloaded.updateData( _saved );
        TEST.ASSERT.equal( _reloaded.getStuffs().getJournalEntries().length, 2, "La relecture devrait restaurer le journal, obtenu : " + _reloaded.getStuffs().getJournalEntries().length );
        TEST.ASSERT.equal( _reloaded.getStuffs().getJournalEntries()[ 0 ].label, "Ajout : Épée longue → Sac à dos", "Le libellé survit à la relecture" );
        // La croix ✕ retire la ligne en tête (la plus récente = la potion)
        let _rows = TEST_journalRows();
        TEST.ASSERT.equal( _rows.length, 2, "2 lignes au DOM avant retrait, obtenu : " + _rows.length );
        let _first_uuid = _rows[ 0 ].getAttribute( "data-entry-uuid" );
        _rows[ 0 ].querySelector( ".stuffs-journal-entry-remove" ).click();
        return TEST.wait().then( function () {
            let _journal = TEST_journalDomain();
            TEST.ASSERT.equal( _journal.length, 1, "La croix devrait retirer la ligne du domaine, obtenu : " + _journal.length );
            TEST.ASSERT.equal( _journal[ 0 ].label, "Ajout : Épée longue → Sac à dos", "La ligne restante est celle de l'épée" );
            TEST.ASSERT.notOk( _journal.some( function ( e ) { return String( e.timestamp ) === String( _first_uuid ); } ), "L'uuid retiré ne devrait plus figurer" );
            // L'inventaire n'est PAS touché par le retrait du journal
            // (les 2 objets + la ceinture de base)
            TEST.ASSERT.equal( CONTROLLER.Character.current_character.getStuffs().getSize(), 3, "Les 2 objets + la ceinture restent dans l'inventaire, obtenu : " + CONTROLLER.Character.current_character.getStuffs().getSize() );
            let _rows_after = TEST_journalRows();
            TEST.ASSERT.equal( _rows_after.length, 1, "1 ligne au DOM après retrait, obtenu : " + _rows_after.length );
        } );
    } );
} );
