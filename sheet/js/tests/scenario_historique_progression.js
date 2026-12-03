"use strict";
/**
 * Scenario : HISTORIQUE DANS LA PROGRESSION (suite independante, RESET en tete)
 * L'historique pose sur le personnage fait apparaitre une section dediee dans
 * l'onglet Progression, au niveau 1, intercalee apres l'ascendance et avant
 * la classe (ordre de creation PF2) :
 *  1. Section « Historique : Acolyte (1) » rendue avec ses lignes : les
 *     competences qualifiees (Religion, Connaissance (du copiste)) sont des
 *     dons fixes PRE-valides (phase SELECTED), le don de competence a option
 *     unique (Etudiant du droit canon) est pre-selectionne. Les rangs Q
 *     alimentent les maitrises, le don alimente les dons actifs, la cle
 *     historic_history part au save.
 *  2. Save -> load : la section est reconstruite avec les valeurs validees.
 *  3. Changement d'historique (don a choix multiple) : la section se
 *     reconstruit, la ligne de don a 2 options reste en attente (RUNNING) ;
 *     le choix la valide et le don rejoint les dons actifs. Le second select
 *     (clic repete) vide l'historique et retire la section.
 */

function TEST_historicProgressionPane() {
    return document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.LevelUpWindow.NAME + "']" );
}

function TEST_historicBlockIndex( pane ) {
    let _blocks = pane.querySelectorAll( ".level-up-block" );
    for ( let i = 0, _size_i = _blocks.length; i < _size_i; i++ ) {
        if ( _blocks[ i ].classList.contains( "historic-up-block" ) ) {
            return i;
        }
    }
    return -1;
}

function TEST_blockIndexByAttr( pane, attr, value ) {
    let _blocks = pane.querySelectorAll( ".level-up-block" );
    for ( let i = 0, _size_i = _blocks.length; i < _size_i; i++ ) {
        if ( _blocks[ i ].getAttribute( attr ) === value ) {
            return i;
        }
    }
    return -1;
}

TEST.RUNNER.register( "[HISTORIQUE PROGRESSION] section au niveau 1 intercalee avant la classe : competences pre-validees, don pre-selectionne, rangs Q et don actif", function () {
    TEST.RESET.sheet();
    TEST_openRacePopup();
    return TEST.clickTab( "body > .popup", "Elfe" ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__form__element_changed" );
        return TEST_AjouterClasse( "Magicien" );
    } ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__historic__select", { "param__historic__name": "Acolyte" } );
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.LevelUpWindow.NAME );
    } ).then( function () {
        return TEST.wait( 400 );
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge" );
        if ( !_character ) {
            return;
        }
        TEST.ASSERT.equal( _character.getHistoric().getValue(), "Acolyte", "Pre-condition : historique Acolyte pose, obtenu : " + _character.getHistoric().getValue() );
        // Domaine : l'entree 1 de l'historique d'historique porte 3 lignes
        let _history = _character.getHistoricHistory();
        TEST.ASSERT.equal( _history.getSize(), 1, "L'historique d'historique devrait porter 1 entree, obtenu : " + _history.getSize() );
        let _entry = _history.getContentByUUID( "1" );
        TEST.ASSERT.notNull( _entry, "L'entree 1 devrait exister" );
        TEST.ASSERT.equal( _entry.getSize(), 3, "L'entree 1 devrait porter 2 competences + 1 don, obtenu : " + _entry.getSize() );
        if ( !_entry || _entry.getSize() !== 3 ) {
            return;
        }
        TEST.ASSERT.equal( _entry.getContentByUUID( "1__historic_skill_0" ).getSelectedValue(), "Religion", "La 1re competence devrait etre pre-selectionnee (Religion), obtenu : " + _entry.getContentByUUID( "1__historic_skill_0" ).getSelectedValue() );
        TEST.ASSERT.equal( _entry.getContentByUUID( "1__historic_skill_1" ).getQualifiedValue(), "Connaissance (du copiste)", "La 2e competence devrait porter son type, obtenu : " + _entry.getContentByUUID( "1__historic_skill_1" ).getQualifiedValue() );
        TEST.ASSERT.equal( _entry.getContentByUUID( "1__historic_feat" ).getSelectedValue(), "Étudiant du droit canon", "Le don a option unique devrait etre pre-selectionne, obtenu : " + _entry.getContentByUUID( "1__historic_feat" ).getSelectedValue() );
        // Les rangs Q alimentent les maitrises
        let _masteries = _character.getMasteries().getDataBySlot( _character );
        let _religion_slot = MASTERY.getSkillSlot( "Religion" );
        let _lore_slot     = MASTERY.getSkillSlot( "Connaissance (du copiste)" );
        TEST.ASSERT.ok( _masteries[ _religion_slot ] && _masteries[ _religion_slot ].rank === "Q", "Religion devrait etre qualifiee (Q), obtenu : " + ( _masteries[ _religion_slot ] ? _masteries[ _religion_slot ].rank : "absente" ) );
        TEST.ASSERT.ok( _masteries[ _lore_slot ] && _masteries[ _lore_slot ].rank === "Q", "Connaissance (du copiste) devrait etre qualifiee (Q), obtenu : " + ( _masteries[ _lore_slot ] ? _masteries[ _lore_slot ].rank : "absente" ) );
        // Le don alimente les dons actifs (categorie skill)
        let _feats = _character.getGifts().getActiveFeats( _character );
        let _feat  = null;
        for ( let i = 0, _size_i = _feats.length; i < _size_i; i++ ) {
            if ( _feats[ i ].name === "Étudiant du droit canon" ) {
                _feat = _feats[ i ];
            }
        }
        TEST.ASSERT.notNull( _feat, "Le don de l'historique devrait etre actif" );
        if ( _feat ) {
            TEST.ASSERT.equal( _feat.category, "skill", "Le don devrait porter la categorie skill, obtenu : " + _feat.category );
        }
        // Rendu : la section existe, intercalee apres l'ascendance 1 et avant la classe 1
        let _pane = TEST_historicProgressionPane();
        TEST.ASSERT.notNull( _pane, "Pre-condition : panneau Progression ouvert" );
        if ( !_pane ) {
            return;
        }
        let _block = _pane.querySelector( ".historic-up-block" );
        TEST.ASSERT.notNull( _block, "La section Historique devrait etre rendue dans la Progression" );
        if ( !_block ) {
            return;
        }
        TEST.ASSERT.ok( _block.querySelector( ".level-up-block-title" ).textContent.indexOf( "Historique : Acolyte (1)" ) !== -1, "Le titre devrait citer l'historique, obtenu : [" + _block.querySelector( ".level-up-block-title" ).textContent + "]" );
        let _rows = _block.querySelectorAll( ".level-up-row" );
        TEST.ASSERT.equal( _rows.length, 3, "La section devrait rendre 3 lignes, obtenu : " + _rows.length );
        for ( let r = 0, _size_r = _rows.length; r < _size_r; r++ ) {
            TEST.ASSERT.equal( _rows[ r ].dataset.currentPhase, LEVELUP.PHASE.SELECTED, "La ligne " + _rows[ r ].getAttribute( "data-slot-key" ) + " devrait etre pre-validee (SELECTED), obtenu : " + _rows[ r ].dataset.currentPhase );
        }
        let _i_ancestry = TEST_blockIndexByAttr( _pane, "data-ancestry-level-name", "1" );
        let _i_historic = TEST_historicBlockIndex( _pane );
        let _i_class    = TEST_blockIndexByAttr( _pane, "data-level-name", "1" );
        TEST.ASSERT.ok( _i_ancestry !== -1 && _i_historic !== -1 && _i_class !== -1, "Les 3 sections devraient exister (ascendance 1, historique, classe 1)" );
        TEST.ASSERT.ok( _i_ancestry < _i_historic && _i_historic < _i_class, "Ordre attendu ascendance < historique < classe, obtenu : " + _i_ancestry + " / " + _i_historic + " / " + _i_class );
        // Save : la cle historic_history part avec les valeurs validees
        let _save = _character.getDataToSave();
        TEST.ASSERT.ok( _save.historic_history && _save.historic_history.length === 1, "Le save devrait porter historic_history (1 entree), obtenu : " + JSON.stringify( _save.historic_history && _save.historic_history.length ) );
        if ( _save.historic_history && _save.historic_history.length === 1 ) {
            let _saved_skills = _save.historic_history[ 0 ].level_skill;
            TEST.ASSERT.equal( _saved_skills[ "historic_feat" ], "Étudiant du droit canon", "Le don valide devrait etre au save, obtenu : " + _saved_skills[ "historic_feat" ] );
            TEST.ASSERT.equal( _saved_skills[ "historic_skill_0" ], "Religion", "La competence validee devrait etre au save, obtenu : " + _saved_skills[ "historic_skill_0" ] );
        }
    } );
} );

TEST.RUNNER.register( "[HISTORIQUE PROGRESSION] save -> load : la section est reconstruite avec les valeurs validees", function () {
    let _character = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge (suite du test 1)" );
    if ( !_character ) {
        return;
    }
    let _save = JSON.parse( JSON.stringify( _character.getDataToSave() ) );
    CONTROLLER.Character._boot( _save.uuid, _save );
    let _loaded = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _loaded, "Le boot sur le save devrait reussir" );
    if ( !_loaded ) {
        return;
    }
    TEST.ASSERT.equal( _loaded.getHistoric().getValue(), "Acolyte", "L'historique devrait etre relu, obtenu : " + _loaded.getHistoric().getValue() );
    let _history = _loaded.getHistoricHistory();
    TEST.ASSERT.equal( _history.getSize(), 1, "L'historique d'historique relu devrait porter 1 entree, obtenu : " + _history.getSize() );
    let _entry = _history.getContentByUUID( "1" );
    TEST.ASSERT.notNull( _entry, "L'entree 1 relue devrait exister" );
    if ( !_entry ) {
        return;
    }
    TEST.ASSERT.equal( _entry.getSize(), 3, "L'entree relue devrait porter 3 lignes, obtenu : " + _entry.getSize() );
    TEST.ASSERT.equal( _entry.getContentByUUID( "1__historic_feat" ).getSelectedValue(), "Étudiant du droit canon", "Le don relu devrait etre restaure, obtenu : " + _entry.getContentByUUID( "1__historic_feat" ).getSelectedValue() );
    TEST.ASSERT.equal( _entry.getContentByUUID( "1__historic_skill_1" ).getQualifiedValue(), "Connaissance (du copiste)", "La competence qualifiee relue devrait porter son type, obtenu : " + _entry.getContentByUUID( "1__historic_skill_1" ).getQualifiedValue() );
    let _masteries = _loaded.getMasteries().getDataBySlot( _loaded );
    let _religion_slot = MASTERY.getSkillSlot( "Religion" );
    TEST.ASSERT.ok( _masteries[ _religion_slot ] && _masteries[ _religion_slot ].rank === "Q", "Apres relecture, Religion devrait rester qualifiee (Q), obtenu : " + ( _masteries[ _religion_slot ] ? _masteries[ _religion_slot ].rank : "absente" ) );
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.LevelUpWindow.NAME ).then( function () {
        return TEST.wait( 400 );
    } ).then( function () {
        let _pane  = TEST_historicProgressionPane();
        let _block = _pane ? _pane.querySelector( ".historic-up-block" ) : null;
        TEST.ASSERT.notNull( _block, "Apres relecture, la section Historique devrait etre rendue" );
        if ( _block ) {
            let _rows = _block.querySelectorAll( ".level-up-row" );
            TEST.ASSERT.equal( _rows.length, 3, "Apres relecture, la section devrait rendre 3 lignes, obtenu : " + _rows.length );
            for ( let r = 0, _size_r = _rows.length; r < _size_r; r++ ) {
                TEST.ASSERT.equal( _rows[ r ].dataset.currentPhase, LEVELUP.PHASE.SELECTED, "Apres relecture, la ligne " + _rows[ r ].getAttribute( "data-slot-key" ) + " devrait etre SELECTED, obtenu : " + _rows[ r ].dataset.currentPhase );
            }
        }
    } );
} );

TEST.RUNNER.register( "[HISTORIQUE PROGRESSION] changement d'historique : section reconstruite, don a choix multiple en attente, second select vide tout", function () {
    let _character = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge (suite du test 2)" );
    if ( !_character ) {
        return;
    }
    // Changement d'historique : « À la recherche de gloire » propose 2 dons
    CONTROLLER.Character.doActionAfter( "event__historic__select", { "param__historic__name": "À la recherche de gloire" } );
    let _entry = _character.getHistoricHistory().getContentByUUID( "1" );
    TEST.ASSERT.notNull( _entry, "L'entree 1 devrait exister apres le changement" );
    if ( !_entry ) {
        return;
    }
    let _data = HISTORICS.getDataByName( "À la recherche de gloire" );
    // La carte CHOICES ajoute le skill pick (Intimidation/Representation lie au don) : lore fixe + skill pick + don
    TEST.ASSERT.equal( _entry.getSize(), 3, "La section devrait etre reconstruite (lore fixe + skill pick + don), obtenu : " + _entry.getSize() );
    TEST.ASSERT.notNull( _entry.getContentByUUID( "1__historic_choice_0" ), "Le skill pick devrait exister (1__historic_choice_0)" );
    // Les anciennes lignes de l'Acolyte ont disparu
    TEST.ASSERT.equal( _entry.getContentByUUID( "1__historic_skill_0" ).getSelectedValue(), "Connaissance", "La 1re ligne devrait suivre le nouvel historique (Connaissance), obtenu : " + _entry.getContentByUUID( "1__historic_skill_0" ).getSelectedValue() );
    // Le don a 2 options reste en attente (pas de pre-selection)
    let _feat_line = _entry.getContentByUUID( "1__historic_feat" );
    TEST.ASSERT.notNull( _feat_line, "La ligne de don devrait exister" );
    TEST.ASSERT.equal( _feat_line.getSelectedValue(), null, "Le don a choix multiple ne devrait PAS etre pre-selectionne, obtenu : " + _feat_line.getSelectedValue() );
    TEST.ASSERT.equal( _feat_line.isActive(), false, "La ligne de don a choix multiple devrait etre en attente (RUNNING)" );
    // Le choix valide la ligne et alimente les dons actifs
    CONTROLLER.Character.doActionAfter( "event__level_up__select_choice", { "param__level_up_skill__uuid": "1__historic_feat", "param__choice_value": _data.gift_skill[ 0 ] } );
    TEST.ASSERT.equal( _feat_line.getSelectedValue(), _data.gift_skill[ 0 ], "Le choix du don devrait valider la ligne, obtenu : " + _feat_line.getSelectedValue() );
    TEST.ASSERT.equal( _feat_line.isActive(), true, "La ligne devrait etre SELECTED apres le choix" );
    let _feats = _character.getGifts().getActiveFeats( _character );
    let _found = false;
    for ( let i = 0, _size_i = _feats.length; i < _size_i; i++ ) {
        if ( _feats[ i ].name === _data.gift_skill[ 0 ] ) {
            _found = true;
        }
    }
    TEST.ASSERT.ok( _found, "Le don choisi devrait rejoindre les dons actifs" );
    // Second select (clic repete sur la meme carte) : l'historique se vide, la section disparait
    CONTROLLER.Character.doActionAfter( "event__historic__select", { "param__historic__name": "À la recherche de gloire" } );
    TEST.ASSERT.equal( _character.getHistoric().getValue(), "", "Le second select devrait vider l'historique, obtenu : [" + _character.getHistoric().getValue() + "]" );
    TEST.ASSERT.equal( _character.getHistoricHistory().getSize(), 0, "L'historique d'historique devrait etre vide, obtenu : " + _character.getHistoricHistory().getSize() );
    // L'onglet Progression est deja actif : on passe par un autre onglet pour
    // forcer le re-rendu a l'activation
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.GeneralWindow.NAME ).then( function () {
        return TEST.wait( 200 );
    } ).then( function () {
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.LevelUpWindow.NAME );
    } ).then( function () {
        return TEST.wait( 400 );
    } ).then( function () {
        let _pane = TEST_historicProgressionPane();
        TEST.ASSERT.ok( !_pane || !_pane.querySelector( ".historic-up-block" ), "Apres vidage de l'historique, la section ne devrait plus etre rendue" );
    } );
} );
