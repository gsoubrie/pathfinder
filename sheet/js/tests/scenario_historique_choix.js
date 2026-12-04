"use strict";
/**
 * Scenario : HISTORIQUE A CHOIX (suite independante, RESET en tete)
 * La carte HISTORICS.CHOICES decrit les choix de l'historique ; la section
 * Progression rend des lignes a choix (en attente) au lieu de tout
 * pre-valider :
 *  1. Charretier capable : 1 lore pick (3 villes du Geb), 1 skill pick
 *     (Duperie/Diplomatie) lie au don (Menteur charismatique / Animal
 *     social) — les 3 lignes en attente ; choisir Duperie pose
 *     automatiquement le don lie (SELECTED) et qualifie Duperie (Q) ;
 *     changer en Diplomatie change le don ; vider la competence vide le don.
 *  2. Âme réincarnée : 2 lore picks libres — la 2e ne propose plus la lore
 *     choisie sur la 1re (taken values).
 *  3. Ami arbre : langue fixe Arboréen pre-validee, remontee dans le Général ;
 *     Garde du poste touche-à-tout : language_pick en attente, choix Draconique.
 *  4. De sang royal : don fixe "Manières courtoises" pre-valide meme avec 2
 *     dons scrapes.
 *  5. Save -> load : Charretier capable + Duperie + Réquiem restaure les
 *     lignes, le don lie et les rangs Q.
 */

function TEST_historicChoicePane() {
    return document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.LevelUpWindow.NAME + "']" );
}

TEST.RUNNER.register( "[HISTORIQUE CHOIX] Charretier capable : lore pick, skill pick lie au don, don pose automatiquement au choix de compétence", function () {
    TEST.RESET.sheet();
    TEST_openRacePopup();
    return TEST.clickTab( "body > .popup", "Elfe" ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__form__element_changed" );
        return TEST_AjouterClasse( "Magicien" );
    } ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__historic__select", { "param__historic__name": "Charretier capable" } );
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.LevelUpWindow.NAME );
    } ).then( function () {
        return TEST.wait( 400 );
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge" );
        if ( !_character ) {
            return;
        }
        let _entry = _character.getHistoricHistory().getContentByUUID( "1" );
        TEST.ASSERT.notNull( _entry, "L'entree 1 devrait exister" );
        if ( !_entry ) {
            return;
        }
        // 3 lignes : lore pick + skill pick + feat
        TEST.ASSERT.equal( _entry.getSize(), 3, "L'entree devrait porter lore pick + skill pick + don, obtenu : " + _entry.getSize() );
        let _lore   = _entry.getContentByUUID( "1__historic_lore_0" );
        let _choice = _entry.getContentByUUID( "1__historic_choice_0" );
        let _feat   = _entry.getContentByUUID( "1__historic_feat" );
        TEST.ASSERT.notNull( _lore, "La ligne lore pick devrait exister (1__historic_lore_0)" );
        TEST.ASSERT.notNull( _choice, "La ligne skill pick devrait exister (1__historic_choice_0)" );
        TEST.ASSERT.notNull( _feat, "La ligne don devrait exister (1__historic_feat)" );
        if ( !_lore || !_choice || !_feat ) {
            return;
        }
        // Les picks sont en attente, le lore propose les 3 villes du Geb
        TEST.ASSERT.equal( _lore.isActive(), false, "Le lore pick devrait etre en attente" );
        TEST.ASSERT.equal( _choice.isActive(), false, "Le skill pick devrait etre en attente" );
        TEST.ASSERT.equal( _feat.isActive(), false, "Le don lie devrait etre en attente tant que la compétence n'est pas choisie" );
        TEST.ASSERT.equal( _lore.options.length, 3, "Le lore pick devrait proposer 3 villes, obtenu : " + _lore.options.length );
        TEST.ASSERT.equal( _lore.options[ 0 ].name, "Connaissance (Réquiem)", "La 1re option de lore devrait etre « Connaissance (Réquiem) », obtenu : " + _lore.options[ 0 ].name );
        TEST.ASSERT.equal( _choice.options.length, 2, "Le skill pick devrait proposer 2 compétences, obtenu : " + _choice.options.length );
        TEST.ASSERT.equal( _feat.options.length, 2, "Le don lie devrait proposer les 2 dons, obtenu : " + _feat.options.length );
        // Rendu DOM : 3 lignes en attente dans la section
        let _block = TEST_historicChoicePane().querySelector( ".historic-up-block" );
        TEST.ASSERT.notNull( _block, "La section Historique devrait etre rendue" );
        if ( !_block ) {
            return;
        }
        let _rows = _block.querySelectorAll( ".level-up-row" );
        TEST.ASSERT.equal( _rows.length, 3, "La section devrait rendre 3 lignes, obtenu : " + _rows.length );
        for ( let r = 0, _size_r = _rows.length; r < _size_r; r++ ) {
            TEST.ASSERT.equal( _rows[ r ].dataset.currentPhase, LEVELUP.PHASE.RUNNING, "La ligne " + _rows[ r ].getAttribute( "data-slot-key" ) + " devrait etre en attente (RUNNING), obtenu : " + _rows[ r ].dataset.currentPhase );
        }
        // Le choix de compétence pose automatiquement le don lié
        CONTROLLER.Character.doActionAfter( "event__level_up__select_choice", { "param__level_up_skill__uuid": "1__historic_choice_0", "param__choice_value": "Duperie" } );
        TEST.ASSERT.equal( _choice.getSelectedValue(), "Duperie", "Le skill pick devrait porter Duperie, obtenu : " + _choice.getSelectedValue() );
        TEST.ASSERT.equal( _choice.isActive(), true, "Le skill pick devrait etre SELECTED" );
        TEST.ASSERT.equal( _feat.getSelectedValue(), "Menteur charismatique", "Le don lie devrait etre pose automatiquement (Menteur charismatique), obtenu : " + _feat.getSelectedValue() );
        TEST.ASSERT.equal( _feat.isActive(), true, "Le don lie devrait etre SELECTED automatiquement" );
        TEST.ASSERT.equal( _feat.options.length, 1, "Le don lie devrait n'avoir plus qu'une option, obtenu : " + _feat.options.length );
        // Rang Q sur Duperie + don actif
        let _masteries = _character.getMasteries().getDataBySlot( _character );
        let _slot      = MASTERY.getSkillSlot( "Duperie" );
        TEST.ASSERT.ok( _masteries[ _slot ] && _masteries[ _slot ].rank === "Q", "Duperie devrait etre qualifiee (Q), obtenu : " + ( _masteries[ _slot ] ? _masteries[ _slot ].rank : "absente" ) );
        let _feats  = _character.getGifts().getActiveFeats( _character );
        let _found  = false;
        for ( let i = 0, _size_i = _feats.length; i < _size_i; i++ ) {
            if ( _feats[ i ].name === "Menteur charismatique" ) {
                _found = true;
            }
        }
        TEST.ASSERT.ok( _found, "Le don lie devrait rejoindre les dons actifs" );
        // Changement de compétence : le don suit
        CONTROLLER.Character.doActionAfter( "event__level_up__select_choice", { "param__level_up_skill__uuid": "1__historic_choice_0", "param__choice_value": "Diplomatie" } );
        TEST.ASSERT.equal( _feat.getSelectedValue(), "Animal social", "Le don lie devrait suivre le changement (Animal social), obtenu : " + _feat.getSelectedValue() );
        // Vidage de la compétence : le don se vide
        CONTROLLER.Character.doActionAfter( "event__level_up__select_choice", { "param__level_up_skill__uuid": "1__historic_choice_0", "param__choice_value": "" } );
        TEST.ASSERT.equal( _feat.getSelectedValue(), null, "Le don lie devrait se vider avec la compétence, obtenu : " + _feat.getSelectedValue() );
        TEST.ASSERT.equal( _feat.isActive(), false, "Le don lie devrait repasser en attente" );
        // Re-choisir Duperie pour la suite (save)
        CONTROLLER.Character.doActionAfter( "event__level_up__select_choice", { "param__level_up_skill__uuid": "1__historic_choice_0", "param__choice_value": "Duperie" } );
        CONTROLLER.Character.doActionAfter( "event__level_up__select_choice", { "param__level_up_skill__uuid": "1__historic_lore_0", "param__choice_value": "Connaissance (Réquiem)" } );
        TEST.ASSERT.equal( _lore.isActive(), true, "Le lore pick devrait etre SELECTED apres le choix" );
        let _lore_slot = MASTERY.getSkillSlot( "Connaissance (Réquiem)" );
        let _m2        = _character.getMasteries().getDataBySlot( _character );
        TEST.ASSERT.ok( _m2[ _lore_slot ] && _m2[ _lore_slot ].rank === "Q", "Connaissance (Réquiem) devrait etre qualifiee (Q), obtenu : " + ( _m2[ _lore_slot ] ? _m2[ _lore_slot ].rank : "absente" ) );
        // Save : les valeurs choisies partent par slot
        let _save = _character.getDataToSave();
        let _skills = _save.historic_history[ 0 ].level_skill;
        TEST.ASSERT.equal( _skills[ "historic_choice_0" ], "Duperie", "Le save devrait porter le skill pick, obtenu : " + _skills[ "historic_choice_0" ] );
        TEST.ASSERT.equal( _skills[ "historic_lore_0" ], "Connaissance (Réquiem)", "Le save devrait porter le lore pick, obtenu : " + _skills[ "historic_lore_0" ] );
        TEST.ASSERT.equal( _skills[ "historic_feat" ], "Menteur charismatique", "Le save devrait porter le don lie, obtenu : " + _skills[ "historic_feat" ] );
    } );
} );

TEST.RUNNER.register( "[HISTORIQUE CHOIX] Âme réincarnée : 2 lores libres, la 2e ligne ne re-propose pas la lore choisie", function () {
    let _character = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge (suite du test 1)" );
    if ( !_character ) {
        return;
    }
    CONTROLLER.Character.doActionAfter( "event__historic__select", { "param__historic__name": "Âme réincarnée" } );
    // L'onglet Progression est deja actif : on passe par un autre onglet pour
    // forcer le re-rendu a l'activation
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.GeneralWindow.NAME ).then( function () {
        return TEST.wait( 200 );
    } ).then( function () {
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.LevelUpWindow.NAME );
    } ).then( function () {
        return TEST.wait( 400 );
    } ).then( function () {
        let _entry = _character.getHistoricHistory().getContentByUUID( "1" );
        TEST.ASSERT.notNull( _entry, "L'entree 1 devrait exister" );
        if ( !_entry ) {
            return;
        }
        let _lore0 = _entry.getContentByUUID( "1__historic_lore_0" );
        let _lore1 = _entry.getContentByUUID( "1__historic_lore_1" );
        TEST.ASSERT.notNull( _lore0, "La 1re ligne lore devrait exister" );
        TEST.ASSERT.notNull( _lore1, "La 2e ligne lore devrait exister (count 2)" );
        if ( !_lore0 || !_lore1 ) {
            return;
        }
        TEST.ASSERT.ok( _lore0.options.length > 10, "Le lore libre devrait proposer tous les lores connus, obtenu : " + _lore0.options.length );
        TEST.ASSERT.equal( _lore0.options.length, _lore1.options.length, "Les 2 lignes lore devraient avoir le meme pool initial" );
        TEST.ASSERT.equal( _entry.getSize(), 2, "Âme réincarnée n'a pas de don : 2 lignes lore seulement, obtenu : " + _entry.getSize() );
        // Le choix sur la 1re retire la valeur des options de la 2e (taken values + DOM)
        CONTROLLER.Character.doActionAfter( "event__level_up__select_choice", { "param__level_up_skill__uuid": "1__historic_lore_0", "param__choice_value": "Connaissance (de la forêt)" } );
        TEST.ASSERT.equal( _lore0.isActive(), true, "La 1re lore devrait etre SELECTED" );
        let _taken = _entry._getTakenValues( _lore1 );
        TEST.ASSERT.ok( _taken.indexOf( "Connaissance (de la forêt)" ) !== -1, "La lore choisie devrait etre dans les taken values de la 2e ligne, obtenu : " + JSON.stringify( _taken ) );
        let _row1 = TEST_historicChoicePane().querySelector( ".level-up-row[data-slot-key='historic_lore_1']" );
        TEST.ASSERT.notNull( _row1, "La 2e ligne lore devrait etre rendue" );
        if ( _row1 ) {
            let _opts        = _row1.querySelectorAll( ".single-select-option" );
            let _still_there = false;
            for ( let i = 0, _size_i = _opts.length; i < _size_i; i++ ) {
                if ( _opts[ i ].getAttribute( "data-value" ) === "Connaissance (de la forêt)" ) {
                    _still_there = true;
                }
            }
            TEST.ASSERT.equal( _still_there, false, "La lore choisie ne devrait plus etre proposée sur la 2e ligne (DOM), options : " + _opts.length );
        }
    } );
} );

TEST.RUNNER.register( "[HISTORIQUE CHOIX] langues : Ami arbre fixe Arboréen (remonte dans le Général), Garde du poste = langue au choix", function () {
    let _character = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge (suite du test 2)" );
    if ( !_character ) {
        return;
    }
    CONTROLLER.Character.doActionAfter( "event__historic__select", { "param__historic__name": "Ami arbre" } );
    let _entry = _character.getHistoricHistory().getContentByUUID( "1" );
    TEST.ASSERT.notNull( _entry, "L'entree 1 devrait exister" );
    if ( !_entry ) {
        return;
    }
    let _lang = _entry.getContentByUUID( "1__additional_language_0" );
    TEST.ASSERT.notNull( _lang, "La ligne de langue fixe devrait exister" );
    if ( _lang ) {
        TEST.ASSERT.equal( _lang.getSelectedValue(), "Arboréen", "La langue fixe devrait etre pre-selectionnee (Arboréen), obtenu : " + _lang.getSelectedValue() );
        TEST.ASSERT.equal( _lang.isActive(), true, "La langue fixe devrait etre SELECTED" );
    }
    // Le lore fixe de la forêt est posé sur la ligne Connaissance
    let _lore = _entry.getContentByUUID( "1__historic_skill_1" );
    TEST.ASSERT.notNull( _lore, "La ligne Connaissance devrait exister (skills[1])" );
    if ( _lore ) {
        TEST.ASSERT.equal( _lore.getQualifiedValue(), "Connaissance (de la forêt)", "Le fixed lore devrait porter « de la forêt », obtenu : " + _lore.getQualifiedValue() );
    }
    let _langs = _character.getHistoricHistory().getSelectedLanguages();
    TEST.ASSERT.ok( _langs.indexOf( "Arboréen" ) !== -1, "Arboréen devrait remonter dans les langues choisies de l'historique, obtenu : " + JSON.stringify( _langs ) );
    // Le Général affiche la langue (zone ascendance)
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.GeneralWindow.NAME ).then( function () {
        return TEST.wait( 400 );
    } ).then( function () {
        let _pane  = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.GeneralWindow.NAME + "']" );
        let _zone  = _pane ? _pane.querySelector( ".ancestry-info-list-language" ) : null;
        if ( !_zone ) {
            _zone = _pane ? _pane.querySelector( "[data-name='language']" ) : null;
        }
        TEST.ASSERT.notNull( _zone, "La zone Langues du Général devrait exister" );
        if ( _zone ) {
            TEST.ASSERT.ok( _zone.textContent.indexOf( "Arboréen" ) !== -1, "La zone Langues devrait afficher Arboréen, obtenu : [" + _zone.textContent + "]" );
        }
        // Garde du poste touche-à-tout : langue au choix
        CONTROLLER.Character.doActionAfter( "event__historic__select", { "param__historic__name": "Garde du poste touche-à-tout" } );
        let _entry2 = _character.getHistoricHistory().getContentByUUID( "1" );
        let _pick   = _entry2 ? _entry2.getContentByUUID( "1__additional_language_0" ) : null;
        TEST.ASSERT.notNull( _pick, "La ligne language_pick devrait exister" );
        if ( _pick ) {
            TEST.ASSERT.equal( _pick.isActive(), false, "La langue au choix devrait etre en attente" );
            TEST.ASSERT.ok( _pick.options.length > 3, "La langue au choix devrait proposer les langues connues, obtenu : " + _pick.options.length );
            CONTROLLER.Character.doActionAfter( "event__level_up__select_choice", { "param__level_up_skill__uuid": "1__additional_language_0", "param__choice_value": "Draconique" } );
            TEST.ASSERT.equal( _pick.getSelectedValue(), "Draconique", "Le choix de langue devrait valider la ligne, obtenu : " + _pick.getSelectedValue() );
            let _langs2 = _character.getHistoricHistory().getSelectedLanguages();
            TEST.ASSERT.ok( _langs2.indexOf( "Draconique" ) !== -1, "Draconique devrait remonter dans les langues choisies, obtenu : " + JSON.stringify( _langs2 ) );
        }
    } );
} );

TEST.RUNNER.register( "[HISTORIQUE CHOIX] De sang royal : don fixe « Manières courtoises » pré-validé malgré les 2 dons scrapés", function () {
    let _character = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge (suite du test 3)" );
    if ( !_character ) {
        return;
    }
    CONTROLLER.Character.doActionAfter( "event__historic__select", { "param__historic__name": "De sang royal" } );
    let _entry = _character.getHistoricHistory().getContentByUUID( "1" );
    TEST.ASSERT.notNull( _entry, "L'entree 1 devrait exister" );
    if ( !_entry ) {
        return;
    }
    let _feat = _entry.getContentByUUID( "1__historic_feat" );
    TEST.ASSERT.notNull( _feat, "La ligne don devrait exister" );
    if ( _feat ) {
        TEST.ASSERT.equal( _feat.options.length, 1, "Le don fixe ne devrait avoir qu'une option, obtenu : " + _feat.options.length );
        TEST.ASSERT.equal( _feat.getSelectedValue(), "Manières courtoises", "Le don fixe devrait etre pre-selectionne, obtenu : " + _feat.getSelectedValue() );
        TEST.ASSERT.equal( _feat.isActive(), true, "Le don fixe devrait etre SELECTED" );
    }
    // Ressuscité : 2 dons fixes (fixed_feats) = 2 lignes pré-validées, pas de compétence scrapée
    CONTROLLER.Character.doActionAfter( "event__historic__select", { "param__historic__name": "Ressuscité" } );
    let _entry2 = _character.getHistoricHistory().getContentByUUID( "1" );
    TEST.ASSERT.notNull( _entry2, "L'entree 1 devrait exister (Ressuscité)" );
    if ( _entry2 ) {
        TEST.ASSERT.equal( _entry2.getSize(), 2, "Ressuscité devrait porter 2 lignes de dons fixes, obtenu : " + _entry2.getSize() );
        let _f0 = _entry2.getContentByUUID( "1__historic_feat_0" );
        let _f1 = _entry2.getContentByUUID( "1__historic_feat_1" );
        TEST.ASSERT.ok( _f0 && _f0.getSelectedValue() === "Dur à cuire" && _f0.isActive(), "Le 1er don fixe devrait etre pré-validé (Dur à cuire), obtenu : " + ( _f0 ? _f0.getSelectedValue() : "absent" ) );
        TEST.ASSERT.ok( _f1 && _f1.getSelectedValue() === "Connaissance supplémentaire" && _f1.isActive(), "Le 2e don fixe devrait etre pré-validé, obtenu : " + ( _f1 ? _f1.getSelectedValue() : "absent" ) );
    }
} );

TEST.RUNNER.register( "[HISTORIQUE CHOIX] save -> load : Charretier capable + Duperie + Réquiem restaurés, don lié et rangs Q", function () {
    let _character = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge (suite du test 4)" );
    if ( !_character ) {
        return;
    }
    CONTROLLER.Character.doActionAfter( "event__historic__select", { "param__historic__name": "Charretier capable" } );
    CONTROLLER.Character.doActionAfter( "event__level_up__select_choice", { "param__level_up_skill__uuid": "1__historic_choice_0", "param__choice_value": "Duperie" } );
    CONTROLLER.Character.doActionAfter( "event__level_up__select_choice", { "param__level_up_skill__uuid": "1__historic_lore_0", "param__choice_value": "Connaissance (Réquiem)" } );
    let _save = JSON.parse( JSON.stringify( _character.getDataToSave() ) );
    CONTROLLER.Character._boot( _save.uuid, _save );
    let _loaded = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _loaded, "Le boot sur le save devrait reussir" );
    if ( !_loaded ) {
        return;
    }
    TEST.ASSERT.equal( _loaded.getHistoric().getValue(), "Charretier capable", "L'historique devrait etre relu, obtenu : " + _loaded.getHistoric().getValue() );
    let _entry = _loaded.getHistoricHistory().getContentByUUID( "1" );
    TEST.ASSERT.notNull( _entry, "L'entree 1 relue devrait exister" );
    if ( !_entry ) {
        return;
    }
    TEST.ASSERT.equal( _entry.getSize(), 3, "L'entree relue devrait porter 3 lignes, obtenu : " + _entry.getSize() );
    let _choice = _entry.getContentByUUID( "1__historic_choice_0" );
    let _lore   = _entry.getContentByUUID( "1__historic_lore_0" );
    let _feat   = _entry.getContentByUUID( "1__historic_feat" );
    TEST.ASSERT.equal( _choice.getSelectedValue(), "Duperie", "Le skill pick relu devrait etre Duperie, obtenu : " + _choice.getSelectedValue() );
    TEST.ASSERT.equal( _choice.isActive(), true, "Le skill pick relu devrait etre SELECTED" );
    TEST.ASSERT.equal( _lore.getSelectedValue(), "Connaissance (Réquiem)", "Le lore pick relu devrait etre restauré, obtenu : " + _lore.getSelectedValue() );
    TEST.ASSERT.equal( _feat.getSelectedValue(), "Menteur charismatique", "Le don lie relu devrait etre Menteur charismatique, obtenu : " + _feat.getSelectedValue() );
    TEST.ASSERT.equal( _feat.isActive(), true, "Le don lie relu devrait etre SELECTED" );
    let _masteries = _loaded.getMasteries().getDataBySlot( _loaded );
    let _slot      = MASTERY.getSkillSlot( "Duperie" );
    TEST.ASSERT.ok( _masteries[ _slot ] && _masteries[ _slot ].rank === "Q", "Apres relecture, Duperie devrait etre Q, obtenu : " + ( _masteries[ _slot ] ? _masteries[ _slot ].rank : "absente" ) );
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.LevelUpWindow.NAME ).then( function () {
        return TEST.wait( 400 );
    } ).then( function () {
        let _block = TEST_historicChoicePane() ? TEST_historicChoicePane().querySelector( ".historic-up-block" ) : null;
        TEST.ASSERT.notNull( _block, "Apres relecture, la section Historique devrait etre rendue" );
        if ( _block ) {
            let _rows = _block.querySelectorAll( ".level-up-row" );
            TEST.ASSERT.equal( _rows.length, 3, "Apres relecture, 3 lignes devraient etre rendues, obtenu : " + _rows.length );
            for ( let r = 0, _size_r = _rows.length; r < _size_r; r++ ) {
                TEST.ASSERT.equal( _rows[ r ].dataset.currentPhase, LEVELUP.PHASE.SELECTED, "Apres relecture, la ligne " + _rows[ r ].getAttribute( "data-slot-key" ) + " devrait etre SELECTED, obtenu : " + _rows[ r ].dataset.currentPhase );
            }
        }
    } );
} );

TEST.RUNNER.register( "[HISTORIQUE CHOIX] Érudit (from_scraped) : les 4 compétences scrapées forment UNE ligne au choix, Connaissance universitaire fixe, don Assurance lié", function () {
    let _character = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge (suite du test 5)" );
    if ( !_character ) {
        return;
    }
    CONTROLLER.Character.doActionAfter( "event__historic__select", { "param__historic__name": "Érudit" } );
    let _entry = _character.getHistoricHistory().getContentByUUID( "1" );
    TEST.ASSERT.notNull( _entry, "L'entree 1 devrait exister" );
    if ( !_entry ) {
        return;
    }
    // 3 lignes : Connaissance (universitaire) fixe + 1 ligne au choix + le don
    TEST.ASSERT.equal( _entry.getSize(), 3, "Érudit devrait porter 3 lignes (lore fixe + choix + don), obtenu : " + _entry.getSize() );
    // Les 4 compétences scrapées (skills[0..3]) ne sont PAS des lignes fixes
    for ( let i = 0; i < 4; i++ ) {
        TEST.ASSERT.isNull( _entry.getContentByUUID( "1__historic_skill_" + i ), "La compétence scrapée skills[" + i + "] ne devrait pas etre une ligne fixe (consommée par le pick from_scraped)" );
    }
    let _lore = _entry.getContentByUUID( "1__historic_skill_4" );
    TEST.ASSERT.notNull( _lore, "La ligne Connaissance (skills[4]) devrait exister" );
    if ( _lore ) {
        TEST.ASSERT.equal( _lore.getQualifiedValue(), "Connaissance (universitaire)", "La Connaissance universitaire devrait etre fixe, obtenue : " + _lore.getQualifiedValue() );
        TEST.ASSERT.equal( _lore.isActive(), true, "La Connaissance universitaire devrait etre pré-validée" );
    }
    let _choice = _entry.getContentByUUID( "1__historic_choice_0" );
    let _feat   = _entry.getContentByUUID( "1__historic_feat" );
    TEST.ASSERT.notNull( _choice, "La ligne au choix devrait exister (1__historic_choice_0)" );
    TEST.ASSERT.notNull( _feat, "La ligne don devrait exister (1__historic_feat)" );
    if ( !_choice || !_feat ) {
        return;
    }
    TEST.ASSERT.equal( _choice.options.length, 4, "Le choix devrait proposer les 4 compétences, obtenu : " + _choice.options.length );
    TEST.ASSERT.equal( _choice.isActive(), false, "Le choix devrait etre en attente" );
    TEST.ASSERT.equal( _feat.isActive(), false, "Le don lié devrait etre en attente tant que la compétence n'est pas choisie" );
    // Choisir Arcanes : rang Q + don Assurance posé automatiquement
    CONTROLLER.Character.doActionAfter( "event__level_up__select_choice", { "param__level_up_skill__uuid": "1__historic_choice_0", "param__choice_value": "Arcanes" } );
    TEST.ASSERT.equal( _choice.isActive(), true, "Le choix Arcanes devrait valider la ligne" );
    TEST.ASSERT.equal( _feat.getSelectedValue(), "Assurance", "Le don lié devrait etre posé automatiquement (Assurance), obtenu : " + _feat.getSelectedValue() );
    TEST.ASSERT.equal( _feat.isActive(), true, "Le don lié devrait etre SELECTED automatiquement" );
    let _masteries = _character.getMasteries().getDataBySlot( _character );
    let _slot      = MASTERY.getSkillSlot( "Arcanes" );
    TEST.ASSERT.ok( _masteries[ _slot ] && _masteries[ _slot ].rank === "Q", "Arcanes devrait etre qualifiée (Q), obtenu : " + ( _masteries[ _slot ] ? _masteries[ _slot ].rank : "absente" ) );
    // Les 3 autres compétences ne sont PAS qualifiées
    let _nat_slot = MASTERY.getSkillSlot( "Nature" );
    TEST.ASSERT.ok( !_masteries[ _nat_slot ] || _masteries[ _nat_slot ].rank !== "Q", "Nature ne devrait pas etre qualifiée par le choix d'Arcanes" );
    // Save : le choix part par slot
    let _save   = _character.getDataToSave();
    let _skills = _save.historic_history[ 0 ].level_skill;
    TEST.ASSERT.equal( _skills[ "historic_choice_0" ], "Arcanes", "Le save devrait porter le choix, obtenu : " + _skills[ "historic_choice_0" ] );
    // Étudiant en magie : même phrase mais options PAS scrapées -> carte classique
    CONTROLLER.Character.doActionAfter( "event__historic__select", { "param__historic__name": "Étudiant en magie" } );
    let _entry2 = _character.getHistoricHistory().getContentByUUID( "1" );
    TEST.ASSERT.notNull( _entry2, "L'entree 1 devrait exister (Étudiant en magie)" );
    if ( _entry2 ) {
        TEST.ASSERT.equal( _entry2.getSize(), 3, "Étudiant en magie devrait porter 3 lignes (lore fixe + choix + don), obtenu : " + _entry2.getSize() );
        let _lore2 = _entry2.getContentByUUID( "1__historic_skill_0" );
        TEST.ASSERT.notNull( _lore2, "La ligne Connaissance devrait exister (skills[0])" );
        if ( _lore2 ) {
            TEST.ASSERT.equal( _lore2.getQualifiedValue(), "Connaissance (universitaire)", "La Connaissance universitaire devrait etre fixe, obtenue : " + _lore2.getQualifiedValue() );
        }
        let _choice2 = _entry2.getContentByUUID( "1__historic_choice_0" );
        let _feat2   = _entry2.getContentByUUID( "1__historic_feat" );
        TEST.ASSERT.notNull( _choice2, "La ligne au choix devrait exister" );
        if ( _choice2 ) {
            TEST.ASSERT.equal( _choice2.options.length, 4, "Le choix devrait proposer les 4 compétences, obtenu : " + _choice2.options.length );
            CONTROLLER.Character.doActionAfter( "event__level_up__select_choice", { "param__level_up_skill__uuid": "1__historic_choice_0", "param__choice_value": "Nature" } );
            let _m2      = _character.getMasteries().getDataBySlot( _character );
            let _nat2    = MASTERY.getSkillSlot( "Nature" );
            TEST.ASSERT.ok( _m2[ _nat2 ] && _m2[ _nat2 ].rank === "Q", "Nature devrait etre qualifiée (Q) après le choix, obtenu : " + ( _m2[ _nat2 ] ? _m2[ _nat2 ].rank : "absente" ) );
        }
        TEST.ASSERT.notNull( _feat2, "La ligne don devrait exister" );
        if ( _feat2 ) {
            // Don scrapé unique (Reconnaître des sorts) : pré-validé sans lien
            TEST.ASSERT.equal( _feat2.getSelectedValue(), "Reconnaître des sorts", "Le don unique scrapé devrait etre pré-validé, obtenu : " + _feat2.getSelectedValue() );
            TEST.ASSERT.equal( _feat2.isActive(), true, "Le don devrait etre SELECTED" );
        }
    }
} );
TEST.RUNNER.register( "[HISTORIQUE CHOIX] lore au choix : Entrée sur le filtre accepte un label personnalisé « Connaissance (…) »", function () {
    let _character = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge (suite du test 6)" );
    if ( !_character ) {
        return;
    }
    CONTROLLER.Character.doActionAfter( "event__historic__select", { "param__historic__name": "Âme réincarnée" } );
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.LevelUpWindow.NAME ).then( function () {
        return TEST.wait( 400 );
    } ).then( function () {
        let _entry = _character.getHistoricHistory().getContentByUUID( "1" );
        TEST.ASSERT.notNull( _entry, "L'entree 1 devrait exister" );
        if ( !_entry ) {
            return;
        }
        let _lore = _entry.getContentByUUID( "1__historic_lore_0" );
        TEST.ASSERT.notNull( _lore, "La ligne lore devrait exister (1__historic_lore_0)" );
        if ( !_lore ) {
            return;
        }
        let _row = TEST_historicChoicePane() ? TEST_historicChoicePane().querySelector( ".level-up-row[data-slot-key='historic_lore_0']" ) : null;
        TEST.ASSERT.notNull( _row, "La ligne lore devrait etre rendue" );
        if ( !_row ) {
            return;
        }
        let _filter = _row.querySelector( ".single-select-filter" );
        TEST.ASSERT.notNull( _filter, "Le sélecteur de la ligne lore devrait porter sa ligne de filtre" );
        if ( !_filter ) {
            return;
        }
        // Label inconnu : accepté comme qualificatif personnalisé
        _filter.value = "du tissulien";
        _filter.dispatchEvent( new KeyboardEvent( "keydown", { "key": "Enter" } ) );
        return TEST.wait().then( function () {
            TEST.ASSERT.equal( _lore.getSelectedValue(), "Connaissance (du tissulien)", "Le label libre devrait devenir « Connaissance (du tissulien) », obtenu : " + _lore.getSelectedValue() );
            TEST.ASSERT.equal( _lore.isActive(), true, "La ligne lore devrait etre SELECTED après le label libre" );
            let _slot      = MASTERY.getSkillSlot( "Connaissance (du tissulien)" );
            let _masteries = _character.getMasteries().getDataBySlot( _character );
            TEST.ASSERT.ok( _masteries[ _slot ] && _masteries[ _slot ].rank === "Q", "La lore personnalisée devrait porter le rang Q sur son slot, obtenu : " + ( _masteries[ _slot ] ? _masteries[ _slot ].rank : "absente" ) );
            let _save   = _character.getDataToSave();
            let _skills = _save.historic_history[ 0 ].level_skill;
            TEST.ASSERT.equal( _skills[ "historic_lore_0" ], "Connaissance (du tissulien)", "Le save devrait porter le label personnalisé, obtenu : " + _skills[ "historic_lore_0" ] );
            // Un nom exact de la liste reste canonique (pas de double wrapping)
            let _known = HISTORICS.getKnownLores();
            TEST.ASSERT.ok( _known.length > 0, "Pre-condition : lores connus" );
            let _row2  = TEST_historicChoicePane().querySelector( ".level-up-row[data-slot-key='historic_lore_1']" );
            if ( _row2 ) {
                let _filter2 = _row2.querySelector( ".single-select-filter" );
                _filter2.value = _known[ 0 ].name.replace( /^Connaissance\s+/i, "" );
                _filter2.dispatchEvent( new KeyboardEvent( "keydown", { "key": "Enter" } ) );
                return TEST.wait().then( function () {
                    let _lore1 = _entry.getContentByUUID( "1__historic_lore_1" );
                    TEST.ASSERT.equal( _lore1.getSelectedValue(), "Connaissance (" + _known[ 0 ].name.replace( /^Connaissance\s+/i, "" ) + ")", "Un type connu saisi tel quel devrait rester canonique, obtenu : " + _lore1.getSelectedValue() );
                } );
            }
        } );
    } );
} );

TEST.RUNNER.register( "[HISTORIQUE CHOIX] Disciple martial (from_scraped + dons lies) : UNE ligne au choix parmi Acrobaties/Athlétisme, pas deux lignes fixes, le don suit la compétence choisie", function () {
    let _character = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge (suite du test 7)" );
    if ( !_character ) {
        return;
    }
    CONTROLLER.Character.doActionAfter( "event__historic__select", { "param__historic__name": "Disciple martial" } );
    let _entry = _character.getHistoricHistory().getContentByUUID( "1" );
    TEST.ASSERT.notNull( _entry, "L'entree 1 devrait exister" );
    if ( !_entry ) {
        return;
    }
    // 2 lignes seulement : le choix + le don (les 2 competences scrapees sont consommees)
    TEST.ASSERT.equal( _entry.getSize(), 2, "Disciple martial devrait porter 2 lignes (choix + don), obtenu : " + _entry.getSize() );
    TEST.ASSERT.isNull( _entry.getContentByUUID( "1__historic_skill_0" ), "La compétence scrapée skills[0] ne devrait pas etre une ligne fixe" );
    TEST.ASSERT.isNull( _entry.getContentByUUID( "1__historic_skill_1" ), "La compétence scrapée skills[1] ne devrait pas etre une ligne fixe" );
    let _choice = _entry.getContentByUUID( "1__historic_choice_0" );
    let _feat   = _entry.getContentByUUID( "1__historic_feat" );
    TEST.ASSERT.notNull( _choice, "La ligne au choix devrait exister (1__historic_choice_0)" );
    TEST.ASSERT.notNull( _feat, "La ligne don devrait exister (1__historic_feat)" );
    if ( !_choice || !_feat ) {
        return;
    }
    TEST.ASSERT.equal( _choice.options.length, 2, "Le choix devrait proposer les 2 compétences, obtenu : " + _choice.options.length );
    TEST.ASSERT.equal( _choice.isActive(), false, "Le choix devrait etre en attente" );
    TEST.ASSERT.equal( _feat.isActive(), false, "Le don devrait etre en attente tant que la compétence n'est pas choisie" );
    // Choisir Acrobaties : rang Q + don "Chute féline" posé automatiquement
    CONTROLLER.Character.doActionAfter( "event__level_up__select_choice", { "param__level_up_skill__uuid": "1__historic_choice_0", "param__choice_value": "Acrobaties" } );
    TEST.ASSERT.equal( _choice.isActive(), true, "Le choix Acrobaties devrait valider la ligne" );
    TEST.ASSERT.equal( _feat.getSelectedValue(), "Chute féline", "Le don lié Acrobaties devrait etre posé automatiquement (Chute féline), obtenu : " + _feat.getSelectedValue() );
    TEST.ASSERT.equal( _feat.isActive(), true, "Le don lié devrait etre SELECTED automatiquement" );
    let _masteries = _character.getMasteries().getDataBySlot( _character );
    let _acro_slot = MASTERY.getSkillSlot( "Acrobaties" );
    let _athl_slot = MASTERY.getSkillSlot( "Athlétisme" );
    TEST.ASSERT.ok( _masteries[ _acro_slot ] && _masteries[ _acro_slot ].rank === "Q", "Acrobaties devrait etre qualifiée (Q), obtenu : " + ( _masteries[ _acro_slot ] ? _masteries[ _acro_slot ].rank : "absente" ) );
    TEST.ASSERT.ok( !_masteries[ _athl_slot ] || _masteries[ _athl_slot ].rank !== "Q", "Athlétisme ne devrait PAS etre qualifiée par le choix d'Acrobaties" );
    let _save   = _character.getDataToSave();
    let _skills = _save.historic_history[ 0 ].level_skill;
    TEST.ASSERT.equal( _skills[ "historic_choice_0" ], "Acrobaties", "Le save devrait porter le choix" );
    TEST.ASSERT.equal( _skills[ "historic_feat" ], "Chute féline", "Le save devrait porter le don lié" );
    // Changer pour Athlétisme : le don lié bascule sur "Saut rapide"
    CONTROLLER.Character.doActionAfter( "event__level_up__select_choice", { "param__level_up_skill__uuid": "1__historic_choice_0", "param__choice_value": "Athlétisme" } );
    TEST.ASSERT.equal( _feat.getSelectedValue(), "Saut rapide", "Le don lié Athlétisme devrait remplacer le don (Saut rapide), obtenu : " + _feat.getSelectedValue() );
    let _masteries2 = _character.getMasteries().getDataBySlot( _character );
    TEST.ASSERT.ok( _masteries2[ _athl_slot ] && _masteries2[ _athl_slot ].rank === "Q", "Athlétisme devrait etre qualifiée (Q) après le changement, obtenu : " + ( _masteries2[ _athl_slot ] ? _masteries2[ _athl_slot ].rank : "absente" ) );
    // Vider la compétence : le don auto-posé repart
    CONTROLLER.Character.doActionAfter( "event__level_up__select_choice", { "param__level_up_skill__uuid": "1__historic_choice_0", "param__choice_value": "" } );
    TEST.ASSERT.equal( _choice.isActive(), false, "Le choix vidé devrait repasser en attente" );
    TEST.ASSERT.equal( _feat.getSelectedValue(), null, "Le don auto-posé devrait repartir au vidage de la compétence, obtenu : " + _feat.getSelectedValue() );
    TEST.ASSERT.equal( _feat.isActive(), false, "Le don devrait repasser en attente" );
} );
