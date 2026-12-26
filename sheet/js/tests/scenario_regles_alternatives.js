/**
 * [ALTERNATIVES] suite indépendante (RESET) : les règles alternatives de
 * l'onglet Ajustements. Le second archétype est indisponible avant le
 * niveau 2, se choisit dans la Bibliothèque sans reprendre l'archétype
 * principal, possède ses propres sections et conserve ses choix quand la
 * règle est coupée puis rallumée. La relecture mélange l'ordre des clés.
 * Le mode onirique redirige les ajouts manuels, les gains d'argent et les
 * prises de loot vers le Vestibule ; sa sortie applique la Fin du rêve.
 */

function TEST_alternativeOpenWindow( window_name ) {
    return TEST.clickTab( ".character-sheet-windows", window_name ).then( function () {
        return TEST.wait();
    } );
}

function TEST_alternativeTakeLevel() {
    return TEST_alternativeOpenWindow( CHARACTER.LevelUpWindow.NAME ).then( function () {
        let _take = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.LevelUpWindow.NAME + "'] .level-up-class-option[data-name='Magicien'] .level-up-class-option-take" );
        TEST.ASSERT.notNull( _take, "Le bouton + de Magicien devrait être rendu" );
        if ( _take ) {
            _take.click();
        }
        return TEST.wait();
    } );
}

function TEST_alternativeFreeCheckbox() {
    return document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "'] .alternative-rule-free-checkbox" );
}

function TEST_alternativeFreeBlock() {
    return document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.LevelUpWindow.NAME + "'] .free-archetype-up-block[data-archetype-level-name='2']" );
}

function TEST_alternativeStuff( value, location ) {
    let _stuffs = CONTROLLER.Character.current_character.getStuffs();
    for ( let i = 0; i < _stuffs.getSize(); i++ ) {
        let _entry = _stuffs.getContent( i );
        if ( _entry.value === value && _entry.location === location ) {
            return _entry;
        }
    }
    return null;
}

function TEST_alternativeDreamCheckbox() {
    return document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "'] .alternative-rule-dream-checkbox" );
}

function TEST_alternativeCoinsOperation( from, to, po ) {
    CONTROLLER.Character.doActionAfter( "event__coins__operation", {
        "param__coins__from": from,
        "param__coins__to"  : to,
        "param__coins__pp"  : 0,
        "param__coins__po"  : po,
        "param__coins__pa"  : 0,
        "param__coins__pc"  : 0
    } );
}

function TEST_alternativeLootTakeAll( loot_uuid, line_index ) {
    let _card   = document.querySelector( ".notes-loot-card[data-uuid='" + loot_uuid + "']" );
    let _line   = _card ? _card.querySelectorAll( ".notes-loot-line" )[ line_index ] : null;
    let _button = _line ? _line.querySelector( ".notes-loot-take-btn.all" ) : null;
    TEST.ASSERT.notNull( _button, "Le bouton Tout de la ligne " + line_index + " du lot " + loot_uuid + " devrait être rendu" );
    if ( _button ) {
        _button.click();
    }
    return TEST.wait();
}

TEST.RUNNER.register( "[ALTERNATIVES] archétype supplémentaire : règle activable au niveau 1, choix invisible avant le niveau 2", function () {
    TEST.RESET.sheet();
    TEST_openRacePopup();
    return TEST.clickTab( "body > .popup", "Elfe" ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__form__element_changed" );
        return TEST_AjouterClasse( "Magicien" );
    } ).then( function () {
        return TEST_alternativeOpenWindow( CHARACTER.AdjustmentsWindow.NAME );
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        let _pane      = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "']" );
        TEST.ASSERT.equal( _character.getLevel(), 1, "Pré-condition : niveau 1" );
        TEST.ASSERT.ok( _pane.querySelector( ".alternative-rules-section .adjustments-section-title" ).textContent.indexOf( "Règles alternatives" ) !== -1, "La section Règles alternatives devrait être en tête d'Ajustements" );
        let _checkbox = TEST_alternativeFreeCheckbox();
        TEST.ASSERT.notNull( _checkbox, "La case Archétype supplémentaire devrait être rendue" );
        TEST.ASSERT.notOk( _checkbox.checked, "La règle devrait être inactive par défaut" );
        TEST.ASSERT.isNull( _pane.querySelector( ".alternative-rule-free-choice" ), "Le choix ne devrait pas être visible au niveau 1" );
        _checkbox.click();
        return TEST.wait();
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        TEST.ASSERT.ok( _character.isFreeArchetypeRuleActive(), "La case devrait activer la règle" );
        TEST.ASSERT.equal( _character.getFreeArchetypeName(), "", "Aucun archétype gratuit ne devrait être posé" );
        TEST.ASSERT.isNull( document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "'] .alternative-rule-free-choice" ), "Le choix devrait rester invisible au niveau 1 même règle active" );
        TEST.ASSERT.equal( _character.getFreeArchetypeHistory().getSize(), 0, "Aucune section gratuite ne devrait exister au niveau 1" );
    } );
} );

TEST.RUNNER.register( "[ALTERNATIVES] niveau 2 : second archétype choisi dans la Bibliothèque, sections et dons indépendants", function () {
    let _character = CONTROLLER.Character.current_character;
    return TEST_alternativeTakeLevel().then( function () {
        TEST.ASSERT.equal( _character.getLevel(), 2, "Pré-condition : niveau 2" );
        CONTROLLER.Character.doActionAfter( "event__archetype__select", { "param__archetype__name": "Acolyte draconique" } );
        return TEST_alternativeOpenWindow( CHARACTER.AdjustmentsWindow.NAME );
    } ).then( function () {
        let _choice = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "'] .alternative-rule-free-choice" );
        TEST.ASSERT.notNull( _choice, "Le choix de l'archétype gratuit devrait apparaître au niveau 2" );
        TEST.ASSERT.equal( _choice ? _choice.textContent : null, "Choisir…", "Le choix devrait être vide au départ" );
        if ( _choice ) {
            _choice.click();
        }
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.equal( _character.windows.getActiveWindow().getName(), CHARACTER.LibraryWindow.NAME, "Le bouton Choisir devrait ouvrir la Bibliothèque" );
        let _search = document.querySelector( ".library-window .library-search" );
        TEST.ASSERT.notNull( _search, "La recherche de la Bibliothèque devrait être rendue" );
        _search.value = "Acrobate";
        _search.dispatchEvent( new KeyboardEvent( "keydown", { "key": "Enter" } ) );
        let _cards = TEST_libraryCards();
        TEST.ASSERT.equal( _cards.length, 1, "Le filtre Acrobate devrait laisser une carte, obtenu : " + _cards.length );
        TEST.ASSERT.ok( _cards.length === 1 && _cards[ 0 ].querySelector( ".library-card-name" ).textContent.indexOf( "Acrobate" ) !== -1, "La carte devrait être Acrobate" );
        TEST.ASSERT.ok( _cards.length === 1 && _cards[ 0 ].querySelector( ".library-card-name" ).textContent.indexOf( "Acolyte draconique" ) === -1, "L'archétype principal ne devrait pas être proposé comme second archétype" );
        if ( _cards.length === 1 ) {
            _cards[ 0 ].querySelector( ".library-card-add" ).click();
        }
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.equal( _character.getFreeArchetypeName(), "Acrobate", "Le second archétype devrait être Acrobate, obtenu : " + _character.getFreeArchetypeName() );
        TEST.ASSERT.equal( _character.getArchetype().getValue(), "Acolyte draconique", "L'archétype principal devrait être conservé" );
        TEST.ASSERT.equal( _character.windows.getActiveWindow().getName(), CHARACTER.AdjustmentsWindow.NAME, "Le choix devrait revenir sur Ajustements" );
        let _choice = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "'] .alternative-rule-free-choice" );
        TEST.ASSERT.equal( _choice ? _choice.textContent : null, "Acrobate", "Le bouton devrait afficher l'archétype gratuit choisi" );
        return TEST_alternativeOpenWindow( CHARACTER.LevelUpWindow.NAME );
    } ).then( function () {
        let _main_block = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.LevelUpWindow.NAME + "'] .archetype-up-block[data-archetype-level-name='2'][data-free='0']" );
        let _free_block = TEST_alternativeFreeBlock();
        TEST.ASSERT.notNull( _main_block, "La section de l'archétype principal devrait rester rendue" );
        TEST.ASSERT.notNull( _free_block, "La section de l'archétype gratuit devrait être rendue au niveau 2" );
        TEST.ASSERT.ok( _main_block && _main_block.querySelector( ".level-up-block-level-num" ).textContent.indexOf( "Archétype : Acolyte draconique (2)" ) !== -1, "Le titre principal devrait être inchangé" );
        TEST.ASSERT.ok( _free_block && _free_block.querySelector( ".level-up-block-level-num" ).textContent.indexOf( "Archétype gratuit : Acrobate (2)" ) !== -1, "Le titre gratuit devrait être distinct, obtenu : " + ( _free_block && _free_block.querySelector( ".level-up-block-level-num" ).textContent ) );
        let _main_line = _main_block ? _main_block.querySelector( ".level-up-row[data-slot-key='archetype_feat']" ) : null;
        let _free_line = _free_block ? _free_block.querySelector( ".level-up-row[data-slot-key='free_archetype_feat']" ) : null;
        TEST.ASSERT.notNull( _main_line, "La ligne principale devrait garder sa clé" );
        TEST.ASSERT.notNull( _free_line, "La ligne gratuite devrait avoir sa propre clé" );
        let _free_option = _free_line ? _free_line.querySelector( ".single-select-option[data-value=" + JSON.stringify( "Dévouement : Acrobate" ) + "]" ) : null;
        TEST.ASSERT.notNull( _free_option, "Le don d'entrée d'Acrobate devrait être proposé" );
        if ( _free_option ) {
            _free_option.click();
        }
        return TEST.wait();
    } ).then( function () {
        let _main_line = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.LevelUpWindow.NAME + "'] .archetype-up-block[data-free='0'] .level-up-row[data-slot-key='archetype_feat']" );
        let _free_line = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.LevelUpWindow.NAME + "'] .free-archetype-up-block .level-up-row[data-slot-key='free_archetype_feat']" );
        TEST.ASSERT.equal( _free_line ? _free_line.getAttribute( "data-current-phase" ) : null, "SELECTED", "Le don gratuit choisi devrait valider sa ligne" );
        TEST.ASSERT.equal( _main_line ? _main_line.getAttribute( "data-current-phase" ) : null, "RUNNING", "Le choix gratuit ne devrait pas valider la ligne principale" );
        let _main_option = _main_line ? _main_line.querySelector( ".single-select-option[data-value=" + JSON.stringify( "Dévouement : Acolyte draconique" ) + "]" ) : null;
        TEST.ASSERT.notNull( _main_option, "Le don d'entrée principal devrait rester choisissable" );
        if ( _main_option ) {
            _main_option.click();
        }
        return TEST.wait();
    } ).then( function () {
        let _free_line = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.LevelUpWindow.NAME + "'] .free-archetype-up-block .level-up-row[data-slot-key='free_archetype_feat']" );
        TEST.ASSERT.equal( _free_line ? _free_line.getAttribute( "data-current-phase" ) : null, "SELECTED", "Le choix principal ne devrait pas modifier la ligne gratuite" );
        let _saved = _character.getDataToSave();
        TEST.ASSERT.equal( _saved.free_archetype_rule, true, "Le save devrait porter la règle active" );
        TEST.ASSERT.equal( _saved.free_archetype_name, "Acrobate", "Le save devrait porter le second archétype" );
        let _free_entry = null;
        for ( let i = 0; i < _saved.free_archetype_history.length; i++ ) {
            if ( _saved.free_archetype_history[ i ].level_name === "2" ) {
                _free_entry = _saved.free_archetype_history[ i ];
            }
        }
        TEST.ASSERT.notNull( _free_entry, "Le save devrait porter l'entrée gratuite du niveau 2" );
        TEST.ASSERT.equal( _free_entry ? _free_entry.level_skill[ LEVELUP.FREE_ARCHETYPE_FEAT_KEY ] : null, "Dévouement : Acrobate", "Le don gratuit devrait être sauvegardé sous sa propre clé" );
    } );
} );

TEST.RUNNER.register( "[ALTERNATIVES] règle coupée puis rallumée : choix conservés, sections masquées, relecture en ordre quelconque", function () {
    let _character = CONTROLLER.Character.current_character;
    return TEST_alternativeOpenWindow( CHARACTER.AdjustmentsWindow.NAME ).then( function () {
        let _checkbox = TEST_alternativeFreeCheckbox();
        TEST.ASSERT.ok( _checkbox && _checkbox.checked, "Pré-condition : règle active" );
        _checkbox.click();
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.notOk( _character.isFreeArchetypeRuleActive(), "La règle devrait être coupée" );
        TEST.ASSERT.equal( _character.getFreeArchetypeName(), "Acrobate", "Couper la règle ne devrait pas effacer le choix" );
        TEST.ASSERT.isNull( document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "'] .alternative-rule-free-choice" ), "Le champ devrait être masqué règle coupée" );
        return TEST_alternativeOpenWindow( CHARACTER.LevelUpWindow.NAME );
    } ).then( function () {
        TEST.ASSERT.isNull( TEST_alternativeFreeBlock(), "Les sections gratuites devraient être masquées règle coupée" );
        TEST.ASSERT.notNull( document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.LevelUpWindow.NAME + "'] .archetype-up-block[data-free='0']" ), "La section principale devrait rester visible" );
        return TEST_alternativeOpenWindow( CHARACTER.AdjustmentsWindow.NAME );
    } ).then( function () {
        TEST_alternativeFreeCheckbox().click();
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.ok( _character.isFreeArchetypeRuleActive(), "La règle devrait être rallumée" );
        return TEST_alternativeOpenWindow( CHARACTER.LevelUpWindow.NAME );
    } ).then( function () {
        let _free_block = TEST_alternativeFreeBlock();
        TEST.ASSERT.notNull( _free_block, "La section gratuite devrait réapparaître" );
        let _free_line = _free_block ? _free_block.querySelector( ".level-up-row[data-slot-key='free_archetype_feat']" ) : null;
        TEST.ASSERT.equal( _free_line ? _free_line.getAttribute( "data-current-phase" ) : null, "SELECTED", "Le don gratuit devrait être restauré à la réactivation" );
        let _saved = _character.getDataToSave();
        let _reordered = {};
        let _first_keys = [ "free_archetype_history", "levels_history", "classes" ];
        for ( let i = 0; i < _first_keys.length; i++ ) {
            if ( Object.prototype.hasOwnProperty.call( _saved, _first_keys[ i ] ) ) {
                _reordered[ _first_keys[ i ] ] = _saved[ _first_keys[ i ] ];
            }
        }
        let _keys = Object.keys( _saved );
        for ( let i = _keys.length - 1; i >= 0; i-- ) {
            if ( !Object.prototype.hasOwnProperty.call( _reordered, _keys[ i ] ) ) {
                _reordered[ _keys[ i ] ] = _saved[ _keys[ i ] ];
            }
        }
        let _reloaded = new CHARACTER.Current();
        _reloaded.updateData( _reordered );
        TEST.ASSERT.ok( _reloaded.isFreeArchetypeRuleActive(), "La règle devrait survivre à une relecture en ordre quelconque" );
        TEST.ASSERT.equal( _reloaded.getFreeArchetypeName(), "Acrobate", "Le nom gratuit devrait être relu après son historique" );
        let _entry = _reloaded.getFreeArchetypeHistory().getContentByUUID( "2" );
        TEST.ASSERT.notNull( _entry, "L'entrée gratuite devrait être relue" );
        TEST.ASSERT.equal( _entry && _entry.getLine() ? _entry.getLine().getSelectedValue() : null, "Dévouement : Acrobate", "Le don gratuit devrait être restauré par le passage final" );
        let _main_entry = _reloaded.getArchetypeHistory().getContentByUUID( "2" );
        TEST.ASSERT.equal( _main_entry && _main_entry.getLine() ? _main_entry.getLine().getSelectedValue() : null, "Dévouement : Acolyte draconique", "Le don principal devrait rester indépendant après relecture" );
    } );
} );

TEST.RUNNER.register( "[ALTERNATIVES] monde onirique : ajout manuel, gain d'argent et loot vont au Vestibule sans fusion avec le réel", function () {
    let _character = CONTROLLER.Character.current_character;
    let _kind      = LOOT.getKindOfName( "Flèches (x10)" );
    CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": _kind, "param__stuff__value": "Flèches (x10)", "param__stuff__location": "backpack" } );
    CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": _kind, "param__stuff__value": "Flèches (x10)", "param__stuff__location": "backpack" } );
    TEST_alternativeCoinsOperation( "outside", "equipped", 1 );
    return TEST_alternativeOpenWindow( CHARACTER.AdjustmentsWindow.NAME ).then( function () {
        let _checkbox = TEST_alternativeDreamCheckbox();
        TEST.ASSERT.notNull( _checkbox, "La case Monde onirique devrait être rendue" );
        TEST.ASSERT.notOk( _checkbox.checked, "Le mode onirique devrait être inactif par défaut" );
        _checkbox.click();
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.ok( _character.isDreamModeActive(), "La case devrait activer le mode onirique" );
        TEST.ASSERT.equal( TEST_alternativeStuff( "Flèches (x10)", "backpack" ).quantity, 2, "Pré-condition : deux flèches dans le monde réel" );
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": _kind, "param__stuff__value": "Flèches (x10)", "param__stuff__location": "backpack" } );
        TEST_alternativeCoinsOperation( "outside", "equipped", 3 );
        TEST_alternativeCoinsOperation( "equipped", "backpack", 1 );
        return TEST.wait();
    } ).then( function () {
        let _real_stack  = TEST_alternativeStuff( "Flèches (x10)", "backpack" );
        let _dream_stack = TEST_alternativeStuff( "Flèches (x10)", STUFF.DREAM_LOCATION );
        TEST.ASSERT.equal( _real_stack ? _real_stack.quantity : null, 2, "L'ajout onirique ne devrait pas gonfler la pile réelle" );
        TEST.ASSERT.equal( _dream_stack ? _dream_stack.quantity : null, 1, "L'ajout manuel devrait créer une pile au Vestibule" );
        TEST.ASSERT.notEqual( _real_stack ? _real_stack.getUUID() : null, _dream_stack ? _dream_stack.getUUID() : null, "Les deux mondes devraient porter des entrées distinctes" );
        let _coins = _character.getCoins();
        TEST.ASSERT.equal( _coins.getAmount( STUFF.DREAM_LOCATION, "po" ), 3, "Le gain depuis l'Extérieur devrait arriver au Vestibule" );
        TEST.ASSERT.equal( _coins.getAmount( "equipped", "po" ), 0, "Le transfert réel suivant devrait vider la Bourse" );
        TEST.ASSERT.equal( _coins.getAmount( "backpack", "po" ), 1, "Un transfert entre bourses réelles ne devrait pas être redirigé" );
        let _result = {
            "name"  : "Lot onirique",
            "lines" : [ { "item": "Acte d'authenticité", "qty": 1 }, { "item": "Dague (Puissance d'arme +1)", "qty": 1 } ],
            "coins" : { "pp": 0, "po": 2, "pa": 0, "pc": 0 },
            "rolls" : []
        };
        let _entry = LOOT.buildLootEntry( _result, "rêve" );
        _character.getLoot().updateData( [ _entry ] );
        return TEST_alternativeOpenWindow( CHARACTER.NotificationsWindow.NAME ).then( function () {
            return TEST_alternativeLootTakeAll( _entry.uuid, 0 );
        } ).then( function () {
            return TEST_alternativeLootTakeAll( _entry.uuid, 1 );
        } ).then( function () {
            return TEST_alternativeLootTakeAll( _entry.uuid, 2 );
        } );
    } ).then( function () {
        TEST.ASSERT.notNull( TEST_alternativeStuff( "Acte d'authenticité", STUFF.DREAM_LOCATION ), "L'objet du loot devrait aller au Vestibule" );
        TEST.ASSERT.notNull( TEST_alternativeStuff( "Dague (Puissance d'arme +1)", STUFF.DREAM_LOCATION ), "L'objet magique du loot devrait aller au Vestibule" );
        TEST.ASSERT.equal( _character.getCoins().getAmount( STUFF.DREAM_LOCATION, "po" ), 5, "L'argent du loot devrait s'ajouter à la bourse du Vestibule" );
        return TEST_alternativeOpenWindow( CHARACTER.StuffsWindow.NAME );
    } ).then( function () {
        let _dream_section = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-section[data-location='dream_vestibule']" );
        TEST.ASSERT.notNull( _dream_section, "La section du Vestibule devrait être rendue" );
        TEST.ASSERT.notNull( _dream_section ? _dream_section.querySelector( ".stuffs-entry[data-value=\"Acte d'authenticité\"]" ) : null, "La carte de l'acte devrait être visible au Vestibule" );
        TEST.ASSERT.notNull( _dream_section ? _dream_section.querySelector( ".stuffs-entry[data-value=\"Dague (Puissance d'arme +1)\"]" ) : null, "La carte de la dague devrait être visible au Vestibule" );
        let _saved = _character.getDataToSave();
        TEST.ASSERT.equal( _saved.dream_mode, true, "Le save devrait porter le mode onirique actif" );
        let _reloaded = new CHARACTER.Current();
        _reloaded.updateData( _saved );
        TEST.ASSERT.ok( _reloaded.isDreamModeActive(), "Le mode onirique devrait survivre à la relecture" );
        TEST.ASSERT.equal( _reloaded.getStuffs().getDreamEntries().length, 3, "La relecture ne devrait convertir aucun objet" );
        TEST.ASSERT.equal( _reloaded.getCoins().getAmount( STUFF.DREAM_LOCATION, "po" ), 5, "La bourse du Vestibule devrait être relue" );
    } );
} );

TEST.RUNNER.register( "[ALTERNATIVES] sortie du mode onirique : Fin du rêve convertit les non magiques et préserve le reste", function () {
    let _character     = CONTROLLER.Character.current_character;
    let _expected_pc   = 0;
    let _dream_entries = _character.getStuffs().getDreamEntries();
    for ( let i = 0; i < _dream_entries.length; i++ ) {
        let _entry = _dream_entries[ i ];
        if ( !STUFF.canLeaveDreamWorld( _entry.value ) ) {
            _expected_pc += ( STUFFS.priceToPc( STUFFS.getByName( _entry.value ) ) || 0 ) * _entry.quantity;
        }
    }
    let _coins        = _character.getCoins();
    let _dream_before = STUFF.coinsToPc( _coins.getAmountsByLocation( STUFF.DREAM_LOCATION ) );
    let _real_before  = STUFF.coinsToPc( _coins.getAmountsByLocation( "equipped" ) ) + STUFF.coinsToPc( _coins.getAmountsByLocation( "backpack" ) );
    let _magic_uuid   = TEST_alternativeStuff( "Dague (Puissance d'arme +1)", STUFF.DREAM_LOCATION ).getUUID();
    return TEST_alternativeOpenWindow( CHARACTER.AdjustmentsWindow.NAME ).then( function () {
        let _checkbox = TEST_alternativeDreamCheckbox();
        TEST.ASSERT.ok( _checkbox && _checkbox.checked, "Pré-condition : mode onirique actif" );
        _checkbox.click();
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.notOk( _character.isDreamModeActive(), "La case devrait désactiver le mode onirique" );
        TEST.ASSERT.isNull( TEST_alternativeStuff( "Acte d'authenticité", STUFF.DREAM_LOCATION ), "L'acte non magique devrait être converti et retiré" );
        TEST.ASSERT.isNull( TEST_alternativeStuff( "Flèches (x10)", STUFF.DREAM_LOCATION ), "La pile non magique du Vestibule devrait être convertie et retirée" );
        let _magic = TEST_alternativeStuff( "Dague (Puissance d'arme +1)", STUFF.DREAM_LOCATION );
        TEST.ASSERT.equal( _magic ? _magic.getUUID() : null, _magic_uuid, "L'objet magique devrait rester au Vestibule" );
        TEST.ASSERT.equal( TEST_alternativeStuff( "Flèches (x10)", "backpack" ).quantity, 2, "La pile du monde réel ne devrait pas être convertie" );
        let _coins = _character.getCoins();
        TEST.ASSERT.equal( STUFF.coinsToPc( _coins.getAmountsByLocation( STUFF.DREAM_LOCATION ) ), _dream_before + _expected_pc, "La conversion devrait rester dans la bourse du Vestibule, attendu : " + ( _dream_before + _expected_pc ) );
        let _real_after = STUFF.coinsToPc( _coins.getAmountsByLocation( "equipped" ) ) + STUFF.coinsToPc( _coins.getAmountsByLocation( "backpack" ) );
        TEST.ASSERT.equal( _real_after, _real_before, "L'argent des bourses réelles ne devrait pas bouger" );
        return TEST_alternativeOpenWindow( CHARACTER.StuffsWindow.NAME );
    } ).then( function () {
        let _stuff_journal = _character.getStuffs().getJournalEntries();
        let _dream_line    = null;
        for ( let i = 0; i < _stuff_journal.length; i++ ) {
            if ( _stuff_journal[ i ].action === "dream" ) {
                _dream_line = _stuff_journal[ i ];
            }
        }
        TEST.ASSERT.notNull( _dream_line, "Le journal équipement devrait tracer la conversion" );
        let _coin_journal = _character.getCoins().getJournalEntries();
        let _coin_line    = null;
        for ( let i = 0; i < _coin_journal.length; i++ ) {
            if ( ( _coin_journal[ i ].label || "" ).indexOf( "Fin du rêve" ) !== -1 ) {
                _coin_line = _coin_journal[ i ];
            }
        }
        TEST.ASSERT.notNull( _coin_line, "Le journal argent devrait tracer la conversion" );
        let _journal_dom = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-journal-list" );
        TEST.ASSERT.ok( _journal_dom && _journal_dom.textContent.indexOf( "Fin du rêve" ) !== -1, "La Fin du rêve devrait être visible dans le journal équipement" );
        let _dream_section = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-section[data-location='dream_vestibule']" );
        TEST.ASSERT.notNull( _dream_section ? _dream_section.querySelector( ".stuffs-entry[data-value=\"Dague (Puissance d'arme +1)\"]" ) : null, "La dague magique devrait rester visible au Vestibule" );
        TEST.ASSERT.isNull( _dream_section ? _dream_section.querySelector( ".stuffs-entry[data-value=\"Acte d'authenticité\"]" ) : null, "L'acte converti ne devrait plus être visible" );
        let _saved = _character.getDataToSave();
        TEST.ASSERT.equal( _saved.dream_mode, false, "Le save devrait porter le mode onirique inactif" );
        let _reloaded = new CHARACTER.Current();
        _reloaded.updateData( _saved );
        TEST.ASSERT.notOk( _reloaded.isDreamModeActive(), "L'état inactif devrait être relu" );
        TEST.ASSERT.equal( STUFF.coinsToPc( _reloaded.getCoins().getAmountsByLocation( STUFF.DREAM_LOCATION ) ), _dream_before + _expected_pc, "La bourse convertie devrait survivre à la relecture" );
        return TEST_alternativeOpenWindow( CHARACTER.AdjustmentsWindow.NAME );
    } ).then( function () {
        TEST.ASSERT.notOk( TEST_alternativeDreamCheckbox().checked, "La case devrait être décochée après la sortie du rêve" );
    } );
} );
