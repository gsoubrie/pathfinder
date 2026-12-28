/**
 * [ALTERNATIVES] suite indépendante (RESET) : les règles alternatives de
 * l'onglet Ajustements. Le second archétype est indisponible avant le
 * niveau 2, se choisit dans la Bibliothèque sans reprendre l'archétype
 * principal, possède ses propres sections et conserve ses choix quand la
 * règle est coupée puis rallumée. La relecture mélange l'ordre des clés.
 * Le mode onirique se débloque par la case « Accès au monde onirique »
 * (Ajustements) et s'active par le bouton « 🌙 Rêve » de la bande PV de
 * l'Aventure : en rêve les objets gagnés vont au SAC À DOS marqués
 * oniriques (flag dream_origin, permanent une fois posé) et l'argent à la
 * bourse du Vestibule ; un onirique ne s'entrepose qu'au Vestibule, un objet
 * réel n'y entre pas ; la sortie (bouton ou case décochée) applique la Fin
 * du rêve (non magiques convertis vers la bourse du Vestibule, magiques
 * conservés EN GARDANT leur trait) et le fond de feuille suit l'état
 * (data-dream-active). Tant que le rêve est actif, les cartes de loot sans
 * destination portent le marqueur « onirique » (visible seulement : rien
 * n'est persisté sur l'entrée).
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

function TEST_alternativeStuffAnywhere( value ) {
    let _stuffs = CONTROLLER.Character.current_character.getStuffs();
    for ( let i = 0; i < _stuffs.getSize(); i++ ) {
        if ( _stuffs.getContent( i ).value === value ) {
            return _stuffs.getContent( i );
        }
    }
    return null;
}

// Une entrée précise par valeur + location + état onirique (le rêve et le
// réel peuvent porter deux piles du même objet au même endroit)
function TEST_alternativeStuffFlag( value, location, dream_origin ) {
    let _stuffs = CONTROLLER.Character.current_character.getStuffs();
    for ( let i = 0; i < _stuffs.getSize(); i++ ) {
        let _entry = _stuffs.getContent( i );
        if ( _entry.value === value && _entry.location === location && _entry.isDreamOrigin() === dream_origin ) {
            return _entry;
        }
    }
    return null;
}

function TEST_alternativeDreamCheckbox() {
    return document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.AdjustmentsWindow.NAME + "'] .alternative-rule-dream-checkbox" );
}

function TEST_alternativeDreamButton() {
    return document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.CombatWindow.NAME + "'] .combat-dream-button" );
}

function TEST_alternativeDreamBox() {
    return document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.CombatWindow.NAME + "'] .combat-dream" );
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

TEST.RUNNER.register( "[ALTERNATIVES] monde onirique : l'accès débloque le bouton Rêve de l'Aventure, les gains vont au sac à dos marqués oniriques sans fusion avec le réel", function () {
    let _character = CONTROLLER.Character.current_character;
    let _kind      = LOOT.getKindOfName( "Flèches (x10)" );
    CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": _kind, "param__stuff__value": "Flèches (x10)", "param__stuff__location": "backpack" } );
    CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": _kind, "param__stuff__value": "Flèches (x10)", "param__stuff__location": "backpack" } );
    TEST_alternativeCoinsOperation( "outside", "equipped", 1 );
    // sans l'accès, le bouton Rêve de l'Aventure est masqué
    return TEST_alternativeOpenWindow( CHARACTER.CombatWindow.NAME ).then( function () {
        let _box = TEST_alternativeDreamBox();
        TEST.ASSERT.notNull( _box, "Le conteneur du bouton Rêve devrait être rendu dans la bande PV" );
        TEST.ASSERT.equal( _box ? _box.getAttribute( "data-access" ) : null, "0", "Sans l'accès, le bouton Rêve est masqué" );
        return TEST_alternativeOpenWindow( CHARACTER.AdjustmentsWindow.NAME );
    } ).then( function () {
        let _checkbox = TEST_alternativeDreamCheckbox();
        TEST.ASSERT.notNull( _checkbox, "La case Accès au monde onirique devrait être rendue" );
        TEST.ASSERT.notOk( _checkbox.checked, "L'accès devrait être coupé par défaut" );
        _checkbox.click();
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.ok( _character.isDreamAccessActive(), "La case devrait débloquer l'accès" );
        TEST.ASSERT.notOk( _character.isDreamModeActive(), "L'accès seul n'active pas le rêve" );
        // le bouton de l'Aventure est apparu en place (broadcast suivi)
        let _box    = TEST_alternativeDreamBox();
        let _button = TEST_alternativeDreamButton();
        TEST.ASSERT.equal( _box ? _box.getAttribute( "data-access" ) : null, "1", "Avec l'accès, le bouton Rêve est visible" );
        TEST.ASSERT.equal( _button ? _button.getAttribute( "data-active" ) : null, "0", "Le rêve est inactif avant le clic" );
        TEST.ASSERT.equal( _button ? _button.textContent : null, "🌙 Rêve", "Libellé du bouton au repos, obtenu : " + ( _button && _button.textContent ) );
        _button.click();
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.ok( _character.isDreamModeActive(), "Le bouton devrait activer le rêve" );
        TEST.ASSERT.equal( document.body.dataset.dreamActive, "1", "Le fond de feuille devrait être teinté rêve" );
        let _paper_style = getComputedStyle( document.querySelector( ".character-content" ) );
        TEST.ASSERT.ok( _paper_style.backgroundImage.indexOf( "46, 31, 77" ) !== -1, "Le fond de feuille devrait porter le dégradé nuit du rêve (#2E1F4D), obtenu : " + _paper_style.backgroundImage );
        let _button = TEST_alternativeDreamButton();
        TEST.ASSERT.equal( _button ? _button.getAttribute( "data-active" ) : null, "1", "Le bouton devrait être allumé" );
        TEST.ASSERT.equal( _button ? _button.textContent : null, "🌙 En rêve · terminer", "Libellé du bouton en rêve, obtenu : " + ( _button && _button.textContent ) );
        let _real_pre = TEST_alternativeStuffFlag( "Flèches (x10)", "backpack", false );
        TEST.ASSERT.equal( _real_pre ? _real_pre.quantity : null, 2, "Pré-condition : deux flèches dans le monde réel" );
        // en rêve : un ajout manuel part au sac à dos MARQUÉ onirique
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": _kind, "param__stuff__value": "Flèches (x10)", "param__stuff__location": "backpack" } );
        TEST_alternativeCoinsOperation( "outside", "equipped", 3 );
        TEST_alternativeCoinsOperation( "equipped", "backpack", 1 );
        return TEST.wait();
    } ).then( function () {
        let _real_stack  = TEST_alternativeStuffFlag( "Flèches (x10)", "backpack", false );
        let _dream_stack = TEST_alternativeStuffFlag( "Flèches (x10)", "backpack", true );
        TEST.ASSERT.equal( _real_stack ? _real_stack.quantity : null, 2, "L'ajout onirique ne devrait pas gonfler la pile réelle" );
        TEST.ASSERT.equal( _dream_stack ? _dream_stack.quantity : null, 1, "L'ajout en rêve devrait créer une pile onirique au sac à dos" );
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
        TEST.ASSERT.notNull( TEST_alternativeStuffFlag( "Acte d'authenticité", "backpack", true ), "L'objet du loot devrait aller au sac à dos marqué onirique" );
        TEST.ASSERT.notNull( TEST_alternativeStuffFlag( "Dague (Puissance d'arme +1)", "backpack", true ), "L'objet magique du loot devrait aller au sac à dos marqué onirique" );
        TEST.ASSERT.equal( _character.getCoins().getAmount( STUFF.DREAM_LOCATION, "po" ), 5, "L'argent du loot devrait s'ajouter à la bourse du Vestibule" );
        return TEST_alternativeOpenWindow( CHARACTER.StuffsWindow.NAME );
    } ).then( function () {
        let _backpack_section = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-section[data-location='backpack']" );
        TEST.ASSERT.notNull( _backpack_section, "La section du sac à dos devrait être rendue" );
        TEST.ASSERT.notNull( _backpack_section ? _backpack_section.querySelector( ".stuffs-entry[data-value=\"Acte d'authenticité\"] .stuffs-entry-trait--dream" ) : null, "La carte de l'acte devrait porter la chip onirique au sac à dos" );
        TEST.ASSERT.notNull( _backpack_section ? _backpack_section.querySelector( ".stuffs-entry[data-value=\"Dague (Puissance d'arme +1)\"] .stuffs-entry-trait--dream" ) : null, "La carte de la dague devrait porter la chip onirique au sac à dos" );
        let _saved = _character.getDataToSave();
        TEST.ASSERT.equal( _saved.dream_mode, true, "Le save devrait porter le rêve actif" );
        TEST.ASSERT.equal( _saved.dream_access, true, "Le save devrait porter l'accès débloqué" );
        let _reloaded = new CHARACTER.Current();
        _reloaded.updateData( _saved );
        TEST.ASSERT.ok( _reloaded.isDreamModeActive(), "Le rêve devrait survivre à la relecture" );
        TEST.ASSERT.ok( _reloaded.isDreamAccessActive(), "L'accès devrait survivre à la relecture" );
        TEST.ASSERT.equal( _reloaded.getStuffs().getDreamItems().length, 3, "La relecture devrait retrouver les 3 objets oniriques (pile de flèches, acte, dague), obtenu : " + _reloaded.getStuffs().getDreamItems().length );
        TEST.ASSERT.equal( _reloaded.getCoins().getAmount( STUFF.DREAM_LOCATION, "po" ), 5, "La bourse du Vestibule devrait être relue" );
    } );
} );

TEST.RUNNER.register( "[ALTERNATIVES] sortie du rêve par le bouton de l'Aventure : Fin du rêve convertit les non magiques oniriques et préserve les magiques (trait conservé)", function () {
    let _character     = CONTROLLER.Character.current_character;
    let _expected_pc   = 0;
    let _dream_entries = _character.getStuffs().getDreamItems();
    for ( let i = 0; i < _dream_entries.length; i++ ) {
        let _entry = _dream_entries[ i ];
        if ( !STUFF.canLeaveDreamWorld( _entry.value ) ) {
            _expected_pc += ( STUFFS.priceToPc( STUFFS.getByName( _entry.value ) ) || 0 ) * _entry.quantity;
        }
    }
    let _coins        = _character.getCoins();
    let _dream_before = STUFF.coinsToPc( _coins.getAmountsByLocation( STUFF.DREAM_LOCATION ) );
    let _real_before  = STUFF.coinsToPc( _coins.getAmountsByLocation( "equipped" ) ) + STUFF.coinsToPc( _coins.getAmountsByLocation( "backpack" ) );
    let _magic        = TEST_alternativeStuffFlag( "Dague (Puissance d'arme +1)", "backpack", true );
    let _magic_uuid   = _magic ? _magic.getUUID() : null;
    // pré-condition : rêve actif (test précédent), on sort par le bouton
    return TEST_alternativeOpenWindow( CHARACTER.CombatWindow.NAME ).then( function () {
        let _button = TEST_alternativeDreamButton();
        TEST.ASSERT.ok( _button && _button.getAttribute( "data-active" ) === "1", "Pré-condition : rêve actif, bouton allumé" );
        _button.click();
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.notOk( _character.isDreamModeActive(), "Le bouton devrait terminer le rêve" );
        TEST.ASSERT.ok( _character.isDreamAccessActive(), "L'accès reste débloqué après la sortie" );
        TEST.ASSERT.equal( document.body.dataset.dreamActive, "0", "Le fond de feuille devrait retrouver son teint normal" );
        let _paper_style = getComputedStyle( document.querySelector( ".character-content" ) );
        TEST.ASSERT.ok( _paper_style.backgroundImage.indexOf( "46, 31, 77" ) === -1, "Le fond de feuille devrait avoir perdu le dégradé nuit, obtenu : " + _paper_style.backgroundImage );
        let _button = TEST_alternativeDreamButton();
        TEST.ASSERT.equal( _button ? _button.getAttribute( "data-active" ) : null, "0", "Le bouton devrait être éteint" );
        TEST.ASSERT.equal( _button ? _button.textContent : null, "🌙 Rêve", "Libellé du bouton après la sortie, obtenu : " + ( _button && _button.textContent ) );
        TEST.ASSERT.isNull( TEST_alternativeStuffAnywhere( "Acte d'authenticité" ), "L'acte non magique onirique devrait être converti et retiré" );
        TEST.ASSERT.isNull( TEST_alternativeStuffFlag( "Flèches (x10)", "backpack", true ), "La pile onirique non magique devrait être convertie et retirée" );
        let _magic_after = TEST_alternativeStuffFlag( "Dague (Puissance d'arme +1)", "backpack", true );
        TEST.ASSERT.equal( _magic_after ? _magic_after.getUUID() : null, _magic_uuid, "L'objet magique devrait rester au sac à dos" );
        TEST.ASSERT.ok( _magic_after && _magic_after.isDreamOrigin(), "L'objet magique GARDE le trait onirique" );
        let _real_stack = TEST_alternativeStuffFlag( "Flèches (x10)", "backpack", false );
        TEST.ASSERT.equal( _real_stack ? _real_stack.quantity : null, 2, "La pile du monde réel ne devrait pas être convertie" );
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
        let _backpack_section = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-section[data-location='backpack']" );
        let _dague_card = _backpack_section ? _backpack_section.querySelector( ".stuffs-entry[data-value=\"Dague (Puissance d'arme +1)\"]" ) : null;
        TEST.ASSERT.notNull( _dague_card, "La dague magique devrait rester visible au sac à dos" );
        TEST.ASSERT.notNull( _dague_card ? _dague_card.querySelector( ".stuffs-entry-trait--dream" ) : null, "La dague conservée garde sa chip onirique" );
        TEST.ASSERT.isNull( _backpack_section ? _backpack_section.querySelector( ".stuffs-entry[data-value=\"Acte d'authenticité\"]" ) : null, "L'acte converti ne devrait plus être visible" );
        let _saved = _character.getDataToSave();
        TEST.ASSERT.equal( _saved.dream_mode, false, "Le save devrait porter le rêve inactif" );
        TEST.ASSERT.equal( _saved.dream_access, true, "Le save devrait garder l'accès débloqué" );
        let _reloaded = new CHARACTER.Current();
        _reloaded.updateData( _saved );
        TEST.ASSERT.notOk( _reloaded.isDreamModeActive(), "L'état inactif devrait être relu" );
        TEST.ASSERT.ok( _reloaded.isDreamAccessActive(), "L'accès devrait être relu" );
        TEST.ASSERT.equal( STUFF.coinsToPc( _reloaded.getCoins().getAmountsByLocation( STUFF.DREAM_LOCATION ) ), _dream_before + _expected_pc, "La bourse convertie devrait survivre à la relecture" );
        let _reloaded_magic  = null;
        let _reloaded_stuffs = _reloaded.getStuffs();
        for ( let i = 0; i < _reloaded_stuffs.getSize(); i++ ) {
            if ( _reloaded_stuffs.getContent( i ).value === "Dague (Puissance d'arme +1)" ) { _reloaded_magic = _reloaded_stuffs.getContent( i ); }
        }
        TEST.ASSERT.ok( _reloaded_magic && _reloaded_magic.isDreamOrigin(), "Le trait onirique de la dague magique survit à la relecture" );
        return TEST_alternativeOpenWindow( CHARACTER.AdjustmentsWindow.NAME );
    } ).then( function () {
        TEST.ASSERT.ok( TEST_alternativeDreamCheckbox().checked, "La case d'accès devrait rester cochée après la sortie du rêve" );
    } );
} );

TEST.RUNNER.register( "[ALTERNATIVES] loots en rêve : le marqueur « onirique » s'affiche sur les cartes sans destination, sans rien persister", function () {
    let _character = CONTROLLER.Character.current_character;
    let _loot_uuid = null;
    // pré-condition : accès débloqué, rêve inactif (test précédent) ;
    // on entre dans le rêve par le bouton de l'Aventure
    return TEST_alternativeOpenWindow( CHARACTER.CombatWindow.NAME ).then( function () {
        let _button = TEST_alternativeDreamButton();
        TEST.ASSERT.ok( _button && _button.getAttribute( "data-active" ) === "0", "Pré-condition : bouton au repos" );
        _button.click();
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.ok( _character.isDreamModeActive(), "Le rêve devrait être actif" );
        // un loot sans destination injecté pendant le rêve
        let _entry = LOOT.buildLootEntry( { "name": "Lot du rêve", "lines": [ { "item": "Dague", "qty": 1 } ], "coins": {}, "rolls": [] }, "" );
        _loot_uuid = _entry.uuid;
        _character.getLoot().updateData( [ _entry ] );
        return TEST_alternativeOpenWindow( CHARACTER.NotificationsWindow.NAME );
    } ).then( function () {
        // le marqueur « onirique » s'affiche sur la carte, comme un trait normal
        let _card = document.querySelector( ".notes-loot-card[data-uuid='" + _loot_uuid + "']" );
        TEST.ASSERT.notNull( _card, "La carte de loot devrait être rendue" );
        let _dest = _card ? _card.querySelector( ".notes-loot-card-dest" ) : null;
        TEST.ASSERT.equal( _dest ? _dest.textContent : null, "onirique", "Le marqueur « onirique » devrait s'afficher en rêve, obtenu : " + ( _dest && _dest.textContent ) );
        // rien n'est persisté sur l'entrée du domaine
        let _entry = _character.getLoot().getContentByUUID( _loot_uuid );
        TEST.ASSERT.equal( _entry ? _entry.getTraits().length : null, 0, "Le marqueur ne doit PAS être persisté sur l'entrée, obtenu : " + ( _entry && JSON.stringify( _entry.getTraits() ) ) );
        // sortie du rêve par le bouton (panneau Aventure toujours au DOM) :
        // le broadcast rafraîchit les cartes en place
        let _button = TEST_alternativeDreamButton();
        TEST.ASSERT.ok( _button && _button.getAttribute( "data-active" ) === "1", "Pré-condition : rêve actif" );
        _button.click();
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.notOk( _character.isDreamModeActive(), "Le rêve devrait être terminé" );
        let _card = document.querySelector( ".notes-loot-card[data-uuid='" + _loot_uuid + "']" );
        let _dest = _card ? _card.querySelector( ".notes-loot-card-dest" ) : null;
        TEST.ASSERT.isNull( _dest, "Hors rêve, le marqueur « onirique » ne doit plus s'afficher" );
        // prise hors rêve : le loot part au sac à dos (rien n'était persisté)
        _character.doActionAfter( "event__loot__take_line", { "param__loot__uuid": _loot_uuid, "param__loot__line": "0", "param__loot__qty": "1" } );
        return TEST.wait();
    } ).then( function () {
        let _st = _character.getStuffs().getStuffByAddress( "weapon", "Dague", null );
        TEST.ASSERT.equal( _st ? _st.location : null, "backpack", "La prise hors rêve doit aller au sac à dos, obtenu : " + ( _st && _st.location ) );
        TEST.ASSERT.notOk( _st && _st.isDreamOrigin(), "La prise hors rêve ne porte PAS le trait onirique" );
        // nettoyage : on retire la dague pour laisser la suite propre
        _character.doActionAfter( "event__stuff__remove", { "param__stuff__kind": "weapon", "param__stuff__value": "Dague", "param__stuff__serial": "" } );
        return TEST.wait();
    } );
} );

TEST.RUNNER.register( "[ALTERNATIVES] objets oniriques : équipables (potion en ceinture, dague équipée), entreposage réservé au Vestibule, convertis à la Fin du rêve même équipés", function () {
    let _character    = CONTROLLER.Character.current_character;
    let _potion_price = STUFFS.priceToPc( STUFFS.getByName( "Potion du chêne" ) );
    let _dague_price  = STUFFS.priceToPc( STUFFS.getByName( "Dague" ) );
    let _coins_before = 0;
    // pré-condition : accès débloqué, rêve inactif ; on entre en rêve
    return TEST_alternativeOpenWindow( CHARACTER.CombatWindow.NAME ).then( function () {
        let _button = TEST_alternativeDreamButton();
        TEST.ASSERT.ok( _button && _button.getAttribute( "data-active" ) === "0", "Pré-condition : bouton au repos" );
        _button.click();
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.ok( _character.isDreamModeActive(), "Le rêve devrait être actif" );
        _coins_before = STUFF.coinsToPc( _character.getCoins().getAmountsByLocation( STUFF.DREAM_LOCATION ) );
        // gains en rêve : tout arrive au SAC À DOS marqué onirique
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "potion", "param__stuff__value": "Potion du chêne" } );
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "weapon", "param__stuff__value": "Dague" } );
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.notNull( TEST_alternativeStuffFlag( "Potion du chêne", "backpack", true ), "La potion gagnée en rêve devrait être au sac à dos marquée onirique" );
        TEST.ASSERT.notNull( TEST_alternativeStuffFlag( "Dague", "backpack", true ), "La dague gagnée en rêve devrait être au sac à dos marquée onirique" );
        // en rêve on équipe : la potion part en ceinture, la dague sur le schéma
        CONTROLLER.Character.doActionAfter( "event__stuff__set_location", { "param__stuff__kind": "potion", "param__stuff__value": "Potion du chêne", "param__stuff__serial": "", "param__stuff__location": STUFF.BELT_LOCATION } );
        CONTROLLER.Character.doActionAfter( "event__stuff__equip", { "param__stuff__kind": "weapon", "param__stuff__value": "Dague", "param__stuff__serial": "" } );
        return TEST.wait();
    } ).then( function () {
        let _potion = TEST_alternativeStuffFlag( "Potion du chêne", STUFF.BELT_LOCATION, true );
        let _dague  = TEST_alternativeStuffFlag( "Dague", "equipped", true );
        TEST.ASSERT.notNull( _potion, "La potion onirique devrait pouvoir partir en ceinture" );
        TEST.ASSERT.notNull( _dague, "La dague onirique devrait pouvoir être équipée" );
        // un onirique ne s'entrepose PAS dans le monde réel
        CONTROLLER.Character.doActionAfter( "event__stuff__set_location", { "param__stuff__kind": "weapon", "param__stuff__value": "Dague", "param__stuff__serial": "", "param__stuff__location": "stored" } );
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.notNull( TEST_alternativeStuffFlag( "Dague", "equipped", true ), "La dague onirique ne doit pas pouvoir être entreposée dans le monde réel" );
        let _err = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "'] .stuffs-add-error" );
        TEST.ASSERT.ok( _err && _err.textContent.indexOf( "Vestibule des songes" ) !== -1, "Le refus devrait citer le Vestibule, obtenu : " + ( _err && _err.textContent ) );
        // en revanche le dépôt au Vestibule est libre pour un onirique
        CONTROLLER.Character.doActionAfter( "event__stuff__set_location", { "param__stuff__kind": "weapon", "param__stuff__value": "Dague", "param__stuff__serial": "", "param__stuff__location": STUFF.DREAM_LOCATION } );
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.notNull( TEST_alternativeStuffFlag( "Dague", STUFF.DREAM_LOCATION, true ), "La dague onirique devrait pouvoir être déposée au Vestibule" );
        // save → relecture : le flag dream_origin survit
        let _saved = _character.getDataToSave();
        let _saved_potion = null;
        for ( let i = 0; i < _saved.stuffs.length; i++ ) {
            if ( _saved.stuffs[ i ].value === "Potion du chêne" ) {
                _saved_potion = _saved.stuffs[ i ];
            }
        }
        TEST.ASSERT.equal( _saved_potion ? _saved_potion.dream_origin : null, true, "Le save devrait porter dream_origin sur la potion" );
        let _reloaded = new CHARACTER.Current();
        _reloaded.updateData( _saved );
        let _reloaded_stuffs = _reloaded.getStuffs();
        let _reloaded_potion = null;
        for ( let i = 0; i < _reloaded_stuffs.getSize(); i++ ) {
            if ( _reloaded_stuffs.getContent( i ).value === "Potion du chêne" ) {
                _reloaded_potion = _reloaded_stuffs.getContent( i );
            }
        }
        TEST.ASSERT.ok( _reloaded_potion && _reloaded_potion.isDreamOrigin(), "Le flag dream_origin devrait être relu" );
        // la dague magique onirique (des tests précédents) s'équipe aussi
        let _magic = TEST_alternativeStuffFlag( "Dague (Puissance d'arme +1)", "backpack", true );
        TEST.ASSERT.notNull( _magic, "Pré-condition : la dague magique onirique devrait être au sac à dos" );
        if ( _magic ) {
            CONTROLLER.Character.doActionAfter( "event__stuff__equip", { "param__stuff__kind": _magic.getKind(), "param__stuff__value": _magic.value, "param__stuff__serial": _magic.serial === null ? "" : "" + _magic.serial } );
        }
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.notNull( TEST_alternativeStuffFlag( "Dague (Puissance d'arme +1)", "equipped", true ), "La dague magique onirique devrait s'équiper" );
        // sortie du rêve : la Fin du rêve convertit les oniriques non magiques MÊME équipés ou en ceinture
        let _button = TEST_alternativeDreamButton();
        TEST.ASSERT.ok( _button && _button.getAttribute( "data-active" ) === "1", "Pré-condition : rêve actif" );
        _button.click();
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.notOk( _character.isDreamModeActive(), "Le rêve devrait être terminé" );
        TEST.ASSERT.isNull( TEST_alternativeStuffAnywhere( "Potion du chêne" ), "La potion onirique en ceinture devrait être convertie à la Fin du rêve" );
        TEST.ASSERT.isNull( TEST_alternativeStuffAnywhere( "Dague" ), "La dague onirique (déposée au Vestibule) devrait être convertie à la Fin du rêve" );
        let _magic_kept = TEST_alternativeStuffFlag( "Dague (Puissance d'arme +1)", "equipped", true );
        TEST.ASSERT.notNull( _magic_kept, "La dague magique équipée devrait survivre à la Fin du rêve EN GARDANT son trait onirique" );
        let _coins_after = STUFF.coinsToPc( _character.getCoins().getAmountsByLocation( STUFF.DREAM_LOCATION ) );
        TEST.ASSERT.equal( _coins_after, _coins_before + _potion_price + _dague_price, "La bourse du Vestibule devrait recevoir le prix de la potion et de la dague, attendu : " + ( _coins_before + _potion_price + _dague_price ) + ", obtenu : " + _coins_after );
        // la notification système « Fin du rêve » porte le calcul de la conversion
        let _system_notes = _character.getNotes().getSystemNotes();
        let _note = null;
        for ( let i = 0; i < _system_notes.length; i++ ) {
            if ( _system_notes[ i ].getTitle() === NOTES.DREAM_CONVERSION_TITLE ) {
                _note = _system_notes[ i ];
            }
        }
        TEST.ASSERT.notNull( _note, "Une notification système « Fin du rêve » devrait porter le calcul de la conversion" );
        TEST.ASSERT.ok( _note && _note.getText().indexOf( "Potion du chêne" ) !== -1 && _note.getText().indexOf( "15 po" ) !== -1, "Le détail devrait citer la potion et son prix, obtenu : " + ( _note && _note.getText() ) );
        TEST.ASSERT.ok( _note && _note.getText().indexOf( "Dague" ) !== -1 && _note.getText().indexOf( "2 pa" ) !== -1, "Le détail devrait citer la dague et son prix, obtenu : " + ( _note && _note.getText() ) );
        TEST.ASSERT.ok( _note && _note.getText().indexOf( ( _potion_price + _dague_price ) + " pc" ) !== -1, "Le total en pc devrait apparaître, obtenu : " + ( _note && _note.getText() ) );
        TEST.ASSERT.ok( _note && _note.getText().indexOf( "bourse du Vestibule" ) !== -1, "Le total devrait citer la bourse du Vestibule" );
        TEST.ASSERT.ok( _note && _note.getText().indexOf( "droit de passage" ) !== -1, "La note devrait mentionner la dague magique conservée" );
        return TEST_alternativeOpenWindow( CHARACTER.NotificationsWindow.NAME );
    } ).then( function () {
        // DOM : l'entrée « Événements » est rendue, dépliée elle montre le calcul multi-lignes
        let _entries = document.querySelectorAll( ".notif-events-section .notif-info-entry" );
        let _entry   = null;
        for ( let i = 0; i < _entries.length; i++ ) {
            let _title = _entries[ i ].querySelector( ".notif-info-title" );
            if ( _title && _title.textContent === NOTES.DREAM_CONVERSION_TITLE ) {
                _entry = _entries[ i ];
            }
        }
        TEST.ASSERT.notNull( _entry, "L'entrée « Fin du rêve » devrait être rendue dans la section Événements" );
        if ( _entry ) {
            _entry.click();
        }
        return TEST.wait();
    } ).then( function () {
        let _full = document.querySelector( ".notif-events-section .notif-info-entry.open .notif-info-full" );
        TEST.ASSERT.notNull( _full, "L'entrée dépliée devrait montrer le texte complet" );
        TEST.ASSERT.ok( _full && _full.textContent.indexOf( "Potion du chêne" ) !== -1 && _full.textContent.indexOf( "\n" ) !== -1, "Le calcul détaillé multi-lignes devrait s'afficher, obtenu : " + ( _full && _full.textContent ) );
        // hors rêve, un objet RÉEL n'entre pas au Vestibule
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "other", "param__stuff__value": "Acte d'authenticité" } );
        return TEST.wait();
    } ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__stuff__set_location", { "param__stuff__kind": "other", "param__stuff__value": "Acte d'authenticité", "param__stuff__serial": "", "param__stuff__location": STUFF.DREAM_LOCATION } );
        return TEST.wait();
    } ).then( function () {
        let _acte = TEST_alternativeStuffAnywhere( "Acte d'authenticité" );
        TEST.ASSERT.equal( _acte ? _acte.location : null, "backpack", "Hors rêve, l'objet réel ne doit pas entrer au Vestibule (refus)" );
        // nettoyage : on retire l'acte de test
        CONTROLLER.Character.doActionAfter( "event__stuff__remove", { "param__stuff__kind": "other", "param__stuff__value": "Acte d'authenticité", "param__stuff__serial": "" } );
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.isNull( TEST_alternativeStuffAnywhere( "Acte d'authenticité" ), "L'acte de test devrait être retiré" );
    } );
} );

TEST.RUNNER.register( "[ALTERNATIVES] décocher l'accès pendant le rêve termine le rêve (Fin du rêve) et masque le bouton", function () {
    let _character = CONTROLLER.Character.current_character;
    // pré-condition : accès débloqué, rêve inactif (test précédent) ;
    // on re-rentre dans le rêve par le bouton de l'Aventure
    return TEST_alternativeOpenWindow( CHARACTER.CombatWindow.NAME ).then( function () {
        let _button = TEST_alternativeDreamButton();
        TEST.ASSERT.ok( _button && _button.getAttribute( "data-active" ) === "0", "Pré-condition : bouton au repos" );
        _button.click();
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.ok( _character.isDreamModeActive(), "Le rêve devrait être actif" );
        // un objet non magique pour voir la conversion à la sortie
        CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "other", "param__stuff__value": "Acte d'authenticité" } );
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.notNull( TEST_alternativeStuffFlag( "Acte d'authenticité", "backpack", true ), "L'ajout en rêve devrait aller au sac à dos marqué onirique" );
        return TEST_alternativeOpenWindow( CHARACTER.AdjustmentsWindow.NAME );
    } ).then( function () {
        let _checkbox = TEST_alternativeDreamCheckbox();
        TEST.ASSERT.ok( _checkbox && _checkbox.checked, "Pré-condition : accès coché" );
        _checkbox.click();
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.notOk( _character.isDreamAccessActive(), "La case devrait couper l'accès" );
        TEST.ASSERT.notOk( _character.isDreamModeActive(), "Décocher l'accès pendant le rêve devrait terminer le rêve" );
        TEST.ASSERT.equal( document.body.dataset.dreamActive, "0", "Le fond de feuille devrait retrouver son teint normal" );
        TEST.ASSERT.isNull( TEST_alternativeStuffAnywhere( "Acte d'authenticité" ), "L'objet non magique onirique devrait être converti (Fin du rêve)" );
        let _saved = _character.getDataToSave();
        TEST.ASSERT.equal( _saved.dream_access, false, "Le save devrait porter l'accès coupé" );
        TEST.ASSERT.equal( _saved.dream_mode, false, "Le save devrait porter le rêve inactif" );
        return TEST_alternativeOpenWindow( CHARACTER.CombatWindow.NAME );
    } ).then( function () {
        let _box = TEST_alternativeDreamBox();
        TEST.ASSERT.equal( _box ? _box.getAttribute( "data-access" ) : null, "0", "Sans l'accès, le bouton Rêve est de nouveau masqué" );
    } );
} );
