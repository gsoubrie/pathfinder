"use strict";
/**
 * Scenario : COMBAT (chaine, suite de scenario_sauvegardes)
 * Depart : fin du scenario SAUVEGARDES — Magicien niveau 5, onglet General,
 * personnage au PV maximum. L'onglet Combat porte le suivi PV (demande
 * utilisateur) : UN CHAMP PV au General (le clic bascule vers Combat), la
 * bande PV (courant / max, PV temporaires) et les trois modales de jeu dans
 * l'onglet, le journal des soins et pertes dessous (du plus recent au plus
 * ancien), les degats absorbent d'abord les PV temporaires. Le save embarque
 * le PV courant, les PV temporaires et le journal — la relecture restaure
 * tout (l'ancien comportement repartait du maximum).
 * L'onglet porte AUSSI la reference de combat : vitesse, initiative (elle
 * roule sur Perception) et classe d'armure (10 + dex plafonne + bonus
 * d'armure + bonus de rang de defense, popup de sources), les trois jets de
 * sauvegarde, les lignes d'attaque (mains nues + chaque arme EQUIPEE : rang
 * de la categorie, caractéristique FOR/DEX par Portee/Bombe/Finesse, jet,
 * degats scrapes) et l'incantation quand le personnage porte les rangs
 * (attaque de sort, DD des sorts, clé = caractère clé de la classe).
 */
var TEST_combatPane = function () {
    return document.querySelector( ".property-tab-pane[data-name='" + CHARACTER.CombatWindow.NAME + "']" );
};

TEST.RUNNER.register( "[COMBAT] champ PV du Général + bascule vers l'onglet Combat", function () {
    let _character                       = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage chargé" );
    if ( !_character ) {
        return;
    }
    let _health                          = _character.getHealth();
    TEST.ASSERT.equal( _health.getCurrentHP(), _health.getMaxHP(), "Pre-condition : le personnage devrait être au PV maximum, obtenu : " + _health.getCurrentHP() + "/" + _health.getMaxHP() );
    let _expected                        = _health.getCurrentHP() + " / " + _health.getMaxHP();
    let _pv_input                        = document.querySelector( ".characters-sheet-content .area-pv input.health-points-link" );
    TEST.ASSERT.notNull( _pv_input, "Le champ PV du Général devrait être rendu (area-pv > input.health-points-link)" );
    if ( !_pv_input ) {
        return;
    }
    TEST.ASSERT.equal( _pv_input.value, _expected, "Le champ PV du Général devrait afficher " + _expected + ", obtenu : [" + _pv_input.value + "]" );
    _pv_input.click();
    TEST.ASSERT.equal( _character.windows.getActiveWindow().getName(), CHARACTER.CombatWindow.NAME, "Le clic sur le champ PV devrait activer l'onglet Combat" );
} );

TEST.RUNNER.register( "[COMBAT] bande PV + journal vide + les trois gestes disponibles", function () {
    let _character                       = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage chargé" );
    let _pane                            = TEST_combatPane();
    TEST.ASSERT.notNull( _pane, "Le panneau Combat devrait exister" );
    if ( !_pane || !_character ) {
        return;
    }
    let _health                          = _character.getHealth();
    let _expected                        = _health.getCurrentHP() + " / " + _health.getMaxHP();
    TEST.ASSERT.equal( _pane.querySelector( ".combat-health-points-value" ).textContent, _expected, "La bande PV devrait afficher " + _expected + ", obtenu : [" + _pane.querySelector( ".combat-health-points-value" ).textContent + "]" );
    TEST.ASSERT.equal( _pane.querySelector( ".combat-health-percentage" ).textContent, "100%", "La bande PV devrait afficher 100% au PV maximum" );
    TEST.ASSERT.ok( _pane.querySelector( ".combat-health-temp" ).classList.contains( "combat-health-temp--hidden" ), "La cellule PV temporaires devrait être masquée à 0" );
    TEST.ASSERT.equal( _pane.querySelectorAll( ".combat-health-history .health-history-entry" ).length, 0, "Le journal devrait être vide, obtenu : " + _pane.querySelectorAll( ".combat-health-history .health-history-entry" ).length );
    TEST.ASSERT.notNull( _pane.querySelector( ".combat-health-button--heal" ), "Le bouton Soigner devrait être rendu" );
    TEST.ASSERT.notNull( _pane.querySelector( ".combat-health-button--temp" ), "Le bouton + PV Temp devrait être rendu" );
    TEST.ASSERT.notNull( _pane.querySelector( ".combat-health-button--damage" ), "Le bouton Dégâts devrait être rendu" );
} );

// La gesture réelle : cliquer le bouton, remplir la modale, confirmer. Le
// journal journalise, la bande PV de l'onglet et le champ PV du Général
// suivent l'état frais du domaine
TEST.RUNNER.register( "[COMBAT] dégâts : la modale journalise, la bande et le champ Général suivent", function () {
    let _character                       = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage chargé" );
    let _pane                            = TEST_combatPane();
    if ( !_character || !_pane ) {
        TEST.ASSERT.notNull( _pane, "Pre-condition : panneau Combat rendu" );
        return;
    }
    _pane.querySelector( ".combat-health-button--damage" ).click();
    let _modal                           = document.querySelector( "body > .modal" );
    TEST.ASSERT.notNull( _modal, "La modale de dégâts devrait s'ouvrir au clic sur Dégâts" );
    if ( !_modal ) {
        return;
    }
    _modal.querySelector( "input[name='value']" ).value = "8";
    _modal.querySelectorAll( ".modal-button" )[ 1 ].click();
    TEST.ASSERT.isNull( document.querySelector( "body > .modal" ), "La modale devrait se fermer après confirmation" );
    let _health                          = _character.getHealth();
    TEST.ASSERT.equal( _health.getCurrentHP(), _health.getMaxHP() - 8, "Le PV courant devrait valoir max - 8, obtenu : " + _health.getCurrentHP() + "/" + _health.getMaxHP() );
    let _expected                        = _health.getCurrentHP() + " / " + _health.getMaxHP();
    TEST.ASSERT.equal( _pane.querySelector( ".combat-health-points-value" ).textContent, _expected, "La bande PV devrait afficher " + _expected );
    let _entries                         = _pane.querySelectorAll( ".combat-health-history .health-history-entry" );
    TEST.ASSERT.equal( _entries.length, 1, "Le journal devrait porter l'entrée de dégâts, obtenu : " + _entries.length );
    if ( _entries.length === 1 ) {
        TEST.ASSERT.equal( _entries[ 0 ].getAttribute( "data-type" ), "damage", "L'entrée devrait être de type damage" );
        TEST.ASSERT.ok( _entries[ 0 ].textContent.indexOf( "-8 PV" ) !== -1, "L'entrée devrait afficher -8 PV, obtenu : [" + _entries[ 0 ].textContent + "]" );
    }
    let _pv_input                        = document.querySelector( ".characters-sheet-content .area-pv input.health-points-link" );
    TEST.ASSERT.notNull( _pv_input, "Le champ PV du Général devrait être rendu" );
    if ( _pv_input ) {
        TEST.ASSERT.equal( _pv_input.value, _expected, "Le champ PV du Général devrait suivre la perte, obtenu : [" + _pv_input.value + "]" );
    }
} );

TEST.RUNNER.register( "[COMBAT] soins puis PV temporaires : les dégâts suivants absorbent le temp", function () {
    let _character                       = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage chargé" );
    let _pane                            = TEST_combatPane();
    if ( !_character || !_pane ) {
        TEST.ASSERT.notNull( _pane, "Pre-condition : panneau Combat rendu" );
        return;
    }
    let _health                          = _character.getHealth();
    let _max                             = _health.getMaxHP();
    let _entries_before                  = _health.getHistoryEntries().getSize();

    _pane.querySelector( ".combat-health-button--heal" ).click();
    document.querySelector( "body > .modal input[name='value']" ).value = "5";
    document.querySelectorAll( "body > .modal .modal-button" )[ 1 ].click();
    TEST.ASSERT.equal( _health.getCurrentHP(), _max - 3, "5 soins sur max - 8 PV : le courant devrait valoir max - 3, obtenu : " + _health.getCurrentHP() );

    _pane.querySelector( ".combat-health-button--temp" ).click();
    document.querySelector( "body > .modal input[name='value']" ).value = "10";
    document.querySelectorAll( "body > .modal .modal-button" )[ 1 ].click();
    TEST.ASSERT.equal( _health.getTempHP(), 10, "Les PV temporaires devraient valoir 10, obtenu : " + _health.getTempHP() );
    TEST.ASSERT.equal( _pane.querySelector( ".combat-health-temp-value" ).textContent, "10", "La bande PV devrait afficher les PV temporaires" );
    TEST.ASSERT.notOk( _pane.querySelector( ".combat-health-temp" ).classList.contains( "combat-health-temp--hidden" ), "La cellule PV temporaires devrait réapparaître avec des PV temporaires" );

    // Frontière PF2 : les dégâts mangent d'abord les PV temporaires, le
    // courant ne bouge pas tant que le temp couvre
    _pane.querySelector( ".combat-health-button--damage" ).click();
    document.querySelector( "body > .modal input[name='value']" ).value = "3";
    document.querySelectorAll( "body > .modal .modal-button" )[ 1 ].click();
    TEST.ASSERT.equal( _health.getTempHP(), 7, "3 dégâts absorbés par le temp : il devrait rester 7 PV temporaires, obtenu : " + _health.getTempHP() );
    TEST.ASSERT.equal( _health.getCurrentHP(), _max - 3, "Le PV courant ne devrait pas bouger (absorbé par le temp), obtenu : " + _health.getCurrentHP() );

    let _entries                         = _pane.querySelectorAll( ".combat-health-history .health-history-entry" );
    TEST.ASSERT.equal( _entries.length, _entries_before + 3, "Le journal devrait porter les trois événements de la suite (dégâts, soins, dégâts absorbés), obtenu : " + _entries.length );
    if ( _entries.length === _entries_before + 3 ) {
        TEST.ASSERT.equal( _entries[ 0 ].getAttribute( "data-type" ), "damage", "Le journal se lit du plus récent : l'entrée de tête devrait être le dernier dégât" );
        TEST.ASSERT.ok( _entries[ 0 ].textContent.indexOf( "-3 PV" ) !== -1, "L'entrée de tête devrait afficher -3 PV, obtenu : [" + _entries[ 0 ].textContent + "]" );
    }
} );

// Le save embarque PV courant + PV temporaires + journal ; la relecture
// restaure l'état au lieu de repartir du maximum (l'entrée ne se REJOUE
// jamais : le journal est une donnée, pas une source de calcul)
TEST.RUNNER.register( "[COMBAT] save → relecture : PV courant, PV temporaires et journal restaurés", function () {
    let _character                       = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage chargé" );
    if ( !_character ) {
        return;
    }
    let _health                          = _character.getHealth();
    let _saved                           = _character.getDataToSave();
    TEST.ASSERT.ok( _saved[ "health" ], "Le save devrait porter la clé health" );
    if ( !_saved[ "health" ] ) {
        return;
    }
    TEST.ASSERT.equal( _saved[ "health" ].current_hp, _health.getCurrentHP(), "Le save devrait porter le PV courant" );
    TEST.ASSERT.equal( _saved[ "health" ].temp_hp, _health.getTempHP(), "Le save devrait porter les PV temporaires" );
    TEST.ASSERT.isArray( _saved[ "health" ].history, "Le save devrait porter le journal" );
    TEST.ASSERT.equal( _saved[ "health" ].history.length, _health.getHistoryEntries().getSize(), "Le journal du save devrait porter toutes les entrées" );

    let _reloaded                        = new CHARACTER.Current();
    _reloaded.updateData( _saved );
    _reloaded.doActionAfter( "event__data_loaded__done", { "param__current_character__object": _reloaded } );
    TEST.ASSERT.equal( _reloaded.getHealth().getMaxHP(), _health.getMaxHP(), "Le maximum devrait être recalculé par le domaine, obtenu : " + _reloaded.getHealth().getMaxHP() );
    TEST.ASSERT.equal( _reloaded.getHealth().getCurrentHP(), _health.getCurrentHP(), "Le PV courant devrait être restauré (l'ancien comportement repartait du maximum), obtenu : " + _reloaded.getHealth().getCurrentHP() );
    TEST.ASSERT.equal( _reloaded.getHealth().getTempHP(), _health.getTempHP(), "Les PV temporaires devraient être restaurés, obtenu : " + _reloaded.getHealth().getTempHP() );
    TEST.ASSERT.equal( _reloaded.getHealth().getHistoryEntries().getSize(), _health.getHistoryEntries().getSize(), "Le journal devrait être restauré, obtenu : " + _reloaded.getHealth().getHistoryEntries().getSize() );
} );

// La reference de combat se lit a l'activation de l'onglet : les valeurs se
// croisent avec le domaine maitrisees/combat, la classe d'armure ouvre sa
// popup de sources (refermee par son uuid, regle Round 45)
TEST.RUNNER.register( "[COMBAT] zone référence = vitesse, initiative, classe d'armure + sauvegardes", function () {
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.CombatWindow.NAME ).then( function () {
        let _character    = CONTROLLER.Character.current_character;
        let _pane         = TEST_combatPane();
        TEST.ASSERT.notNull( _pane, "Le panneau Combat devrait exister" );
        if ( !_pane || !_character ) {
            return;
        }
        let _race         = _character.getRace();
        let _speed_cell   = _pane.querySelector( ".combat-reference-cell[data-name='speed'] .combat-reference-value" );
        TEST.ASSERT.equal( _speed_cell.textContent, RACES.formatSpeed( _race.speed ), "La vitesse devrait lire la course de l'ascendance (mètres + cases), obtenu : [" + _speed_cell.textContent + "]" );
        let _masteries        = _character.getMasteries();
        let _initiative_cell  = _pane.querySelector( ".combat-reference-cell[data-name='initiative'] .combat-reference-value" );
        TEST.ASSERT.equal( _initiative_cell.textContent, COMBAT.formatRoll( _masteries.getRollModifier( _character, COMBAT.INITIATIVE_ROLL ) ), "L'initiative devrait valoir le jet de perception du domaine (signe + si positif), obtenu : [" + _initiative_cell.textContent + "]" );
        let _armor_cell       = _pane.querySelector( ".combat-reference-cell[data-name='armor_class'] .combat-reference-value" );
        TEST.ASSERT.equal( _armor_cell.textContent, "" + _character.getCombat().getArmorClassData( _character ).value, "La classe d'armure devrait valoir le calcul du domaine, obtenu : [" + _armor_cell.textContent + "]" );
        // Les trois sauvegardes, croisees au domaine
        for ( let _i = 0, _size_i = COMBAT.SAVES.length; _i < _size_i; _i++ ) {
            let _save = COMBAT.SAVES[ _i ];
            let _cell = _pane.querySelector( ".combat-save-value[data-name='" + _save.slot + "']" );
            TEST.ASSERT.equal( _cell.textContent, COMBAT.formatRoll( _masteries.getRollModifier( _character, { "slot": _save.slot, "characteristic": _save.characteristic } ) ), "La sauvegarde " + _save.label + " devrait valoir le jet du domaine (signe + si positif), obtenu : [" + _cell.textContent + "]" );
        }
        // Le clic ouvre la popup des sources de la classe d'armure
        _pane.querySelector( ".combat-reference-cell[data-name='armor_class']" ).click();
        let _popup = document.querySelector( ".popup-overlay[data-current-phase='RUNNING']" );
        TEST.ASSERT.notNull( _popup, "Le clic sur la classe d'armure devrait ouvrir sa popup" );
        if ( _popup ) {
            TEST.ASSERT.ok( _popup.textContent.indexOf( "Base" ) !== -1 && _popup.textContent.indexOf( "Dextérité" ) !== -1, "La popup devrait citer ses sources de calcul, obtenu : [" + _popup.textContent + "]" );
            CONTROLLER.Main.doActionAfter( "event__popup__close", { "param__popup__uuid": "character__armor_class" } );
        }
    } );
} );

// Les lignes d'attaque : les mains nues seules, puis chaque arme EQUIPEE
// rejoint la liste ; l'armure equipee bouge la classe d'armure, le "?" d'une
// arme ouvre sa popup d'objet
TEST.RUNNER.register( "[COMBAT] attaques = mains nues + armes équipées, armure = CA", function () {
    let _character    = CONTROLLER.Character.current_character;
    let _pane         = TEST_combatPane();
    TEST.ASSERT.notNull( _pane, "Pre-condition : panneau Combat ouvert" );
    if ( !_pane || !_character ) {
        return;
    }
    let _combat       = _character.getCombat();
    let _masteries    = _character.getMasteries();
    let _rows         = _pane.querySelectorAll( ".combat-attack-row:not(.combat-attack-row--header)" );
    TEST.ASSERT.equal( _rows.length, 1, "Sans arme équipée la zone ne devrait porter que les mains nues, obtenu : " + _rows.length );
    // La zone « Équipé » (schéma) n'existe plus : les armes vivent dans la
    // zone Attaques (décision utilisateur 2026-12-18)
    TEST.ASSERT.isNull( _pane.querySelector( ".combat-equipment-zone" ), "La zone combat-equipment-zone ne devrait plus etre rendue, les armes sont dans combat-attacks-zone" );

    let _fist_roll    = _masteries.getRollModifier( _character, { "slot": COMBAT.UNARMED_SLOT, "characteristic": COMBAT.UNARMED_CHARACTERISTIC } );
    TEST.ASSERT.equal( _rows[ 0 ].querySelector( ".combat-attack-col-roll" ).textContent, COMBAT.formatRoll( _fist_roll ), "Le jet des mains nues devrait valoir le calcul du domaine (signe + si positif), obtenu : [" + _rows[ 0 ].querySelector( ".combat-attack-col-roll" ).textContent + "]" );
    // Le plat des popups d'ajout porte l'inventaire réel : une armure et une
    // arme de mêlée ÉQUIPÉES, une arme à distance ÉQUIPÉE
    CONTROLLER.Main.doActionAfter( "event__stuff__add", { "param__stuff__kind": "armor", "param__stuff__value": "Armure d'écailles", "param__stuff__location": "equipped", "param__stuff__comment": null, "param__stuff__place": null } );
    CONTROLLER.Main.doActionAfter( "event__stuff__add", { "param__stuff__kind": "weapon", "param__stuff__value": "Épée longue", "param__stuff__location": "equipped", "param__stuff__comment": null, "param__stuff__place": null } );
    // Une case = une pièce : l'arc long rejoint la Main secondaire PUIS est équipé
    CONTROLLER.Main.doActionAfter( "event__stuff__add", { "param__stuff__kind": "weapon", "param__stuff__value": "Arc long", "param__stuff__location": "backpack", "param__stuff__comment": null, "param__stuff__place": null } );
    CONTROLLER.Character.doActionAfter( "event__stuff__set_slot", { "param__stuff__kind": "weapon", "param__stuff__value": "Arc long", "param__stuff__slot": "off_hand" } );
    CONTROLLER.Main.doActionAfter( "event__stuff__equip", { "param__stuff__kind": "weapon", "param__stuff__value": "Arc long" } );
    let _rows_after   = _pane.querySelectorAll( ".combat-attack-row:not(.combat-attack-row--header)" );
    TEST.ASSERT.equal( _rows_after.length, 3, "Chaque arme équipée devrait rejoindre les mains nues, obtenu : " + _rows_after.length );
    // L'épée longue roule en mêlée sur la Force, l'arc long porte sa Portée
    // scrapée : il roule sur la Dextérité
    let _for_value    = _character.getCharacteristics().getContentByUUID( COMBAT.MELEE_CHARACTERISTIC );
    let _dex_value    = _character.getCharacteristics().getContentByUUID( COMBAT.RANGED_CHARACTERISTIC );
    let _sword_mod    = _rows_after[ 1 ].querySelector( ".combat-attack-col-modifier" ).textContent;
    TEST.ASSERT.equal( _sword_mod, COMBAT.MELEE_CHARACTERISTIC + " " + ( _for_value ? _for_value.getModifierValue() : 0 ), "L'épée longue devrait rouler sur la Force, obtenu : [" + _sword_mod + "]" );
    let _bow_mod      = _rows_after[ 2 ].querySelector( ".combat-attack-col-modifier" ).textContent;
    TEST.ASSERT.equal( _bow_mod, COMBAT.RANGED_CHARACTERISTIC + " " + ( _dex_value ? _dex_value.getModifierValue() : 0 ), "L'arc long devrait rouler sur la Dextérité (Portée scrapée), obtenu : [" + _bow_mod + "]" );
    // La classe d'armure suit l'armure equipée : 10 + dex plafonné + bonus
    // d'armure + bonus du rang de defense
    let _armor_cell   = _pane.querySelector( ".combat-reference-cell[data-name='armor_class'] .combat-reference-value" );
    let _armor_data   = _combat.getArmorClassData( _character );
    TEST.ASSERT.equal( _armor_cell.textContent, "" + _armor_data.value, "La classe d'armure devrait suivre l'armure équipée, obtenu : [" + _armor_cell.textContent + "]" );
    TEST.ASSERT.equal( _armor_data.dex_used, Math.min( _dex_value ? _dex_value.getModifierValue() : 0, COMBAT.parseSignedNumber( _armor_data.armor.getCharacteristicValue( COMBAT.DEX_CAP_FIELD ) ) ), "La dextérité devrait se plafonner au Mod. de dex. max. de l'armure, obtenu : " + _armor_data.dex_used );
    let _armor_entry  = _character.getStuffs().getContentByUUID( "armor__Armure d'écailles" );
    TEST.ASSERT.notNull( _armor_entry, "Pre-condition : armure ajoutée au domaine" );

    // Les traits de l'arme équipée rendent en chips sur sa ligne d'attaque
    let _sword_traits = STUFFS.getTraits( "Épée longue" );
    TEST.ASSERT.ok( _sword_traits.length > 0, "Pre-condition : l'épée longue porte des traits scrapés" );
    let _attack_trait_chips = _rows_after[ 1 ].querySelectorAll( ".combat-attack-trait" );
    TEST.ASSERT.equal( _attack_trait_chips.length, _sword_traits.length, "La ligne d'attaque de l'épée longue devrait porter une chip par trait, attendu : " + _sword_traits.length + ", obtenu : " + _attack_trait_chips.length );
    for ( let t = 0, _size_t = _sword_traits.length; t < _size_t; t++ ) {
        TEST.ASSERT.ok( _rows_after[ 1 ].querySelector( ".combat-attack-traits" ).textContent.indexOf( _sword_traits[ t ] ) !== -1, "La chip du trait « " + _sword_traits[ t ] + " » devrait etre sur la ligne d'attaque" );
    }
    // Le "?" d'une arme ouvre la popup d'objet (uuid = stuff__<nom>)
    _rows_after[ 1 ].querySelector( ".combat-attack-info" ).click();
    let _popup = document.querySelector( ".popup-overlay[data-current-phase='RUNNING']" );
    TEST.ASSERT.notNull( _popup, "Le ? d'une arme devrait ouvrir sa popup d'objet" );
    if ( _popup ) {
        CONTROLLER.Main.doActionAfter( "event__popup__close", { "param__popup__uuid": "stuff__Épée longue" } );
    }
    // La suite reprend un inventaire VIERGE : scenario_equipement_complet
    // (fin de chaîne) repose ses objets par les PREMIERES options du
    // dataset — un objet laissé ici vit en doublon et son ajout no-ope
    // (les non-consommables ne se créent pas deux fois), le compte
    // attendu de sa dizaine manque alors une entrée
    CONTROLLER.Character.doActionAfter( "event__stuff__remove", { "param__stuff__kind": "armor", "param__stuff__value": "Armure d'écailles" } );
    CONTROLLER.Character.doActionAfter( "event__stuff__remove", { "param__stuff__kind": "weapon", "param__stuff__value": "Épée longue" } );
    CONTROLLER.Character.doActionAfter( "event__stuff__remove", { "param__stuff__kind": "weapon", "param__stuff__value": "Arc long" } );
} );

// Un bouclier équipé n'est PAS pris pour une armure : le critère scrapé est
// sa Solidité (le groupe « Bouclier » appartient aux armes de bouclier) —
// la CA ne prend pas son +2 (la feuille ne le brandit pas toute seule).
// (plus de zone Équipé dans Combat depuis 2026-12-18)
TEST.RUNNER.register( "[COMBAT] bouclier équipé = pas pris pour armure, CA sans le +2", function () {
    let _character = CONTROLLER.Character.current_character;
    let _pane      = TEST_combatPane();
    TEST.ASSERT.notNull( _pane, "Pre-condition : panneau Combat ouvert" );
    if ( !_pane || !_character ) {
        return;
    }
    CONTROLLER.Main.doActionAfter( "event__stuff__add", { "param__stuff__kind": "armor", "param__stuff__value": "Bouclier en acier", "param__stuff__location": "equipped", "param__stuff__comment": null, "param__stuff__place": null } );
    let _combat   = _character.getCombat();
    let _shield   = _combat.getWornShield( _character );
    TEST.ASSERT.notNull( _shield, "Le bouclier équipé devrait être reconnu (critère Solidité)" );
    TEST.ASSERT.equal( _combat.getWornArmor( _character ), null, "Le bouclier ne devrait PAS compter comme armure, obtenu : " + ( _combat.getWornArmor( _character ) || "null" ) );
    let _armor_data = _combat.getArmorClassData( _character );
    TEST.ASSERT.equal( _armor_data.armor, null, "La CA devrait se calculer sans armure (défense non armée)" );
    let _armor_cell = _pane.querySelector( ".combat-reference-cell[data-name='armor_class'] .combat-reference-value" );
    TEST.ASSERT.equal( _armor_cell.textContent, "" + _armor_data.value, "La CA affichée devrait suivre le domaine (sans le +2 du bouclier), obtenu : [" + _armor_cell.textContent + "] vs " + _armor_data.value );
    // La suite reprend un inventaire VIERGE (règle : laisser la suite propre)
    CONTROLLER.Character.doActionAfter( "event__stuff__remove", { "param__stuff__kind": "armor", "param__stuff__value": "Bouclier en acier" } );
    TEST.ASSERT.equal( _combat.getWornShield( _character ), null, "Après retrait le bouclier ne devrait plus être porté" );
} );

// La durabilité d'un bouclier se règle par l'événement de domaine
// (event__stuff__edit_current_hp, delta −/+ — comme la popup d'édition de
// l'onglet Équipement) : clamp [0, max], état sauvegardé ; le slot se règle
// par événement. La zone Équipé du Combat n'existe plus (2026-12-18).
TEST.RUNNER.register( "[COMBAT] PV du bouclier éditables (clamp 0/max) + slot réglable, save/load — plus de zone Équipé", function () {
    let _character = CONTROLLER.Character.current_character;
    let _pane      = TEST_combatPane();
    TEST.ASSERT.notNull( _pane, "Pre-condition : panneau Combat ouvert" );
    if ( !_pane || !_character ) {
        return;
    }
    CONTROLLER.Main.doActionAfter( "event__stuff__add", { "param__stuff__kind": "armor", "param__stuff__value": "Bouclier en bois", "param__stuff__location": "equipped", "param__stuff__comment": null, "param__stuff__place": null } );
    CONTROLLER.Main.doActionAfter( "event__stuff__add", { "param__stuff__kind": "weapon", "param__stuff__value": "Épée longue", "param__stuff__location": "equipped", "param__stuff__comment": null, "param__stuff__place": null } );
    let _stuffs   = _character.getStuffs();
    let _shield   = _stuffs.getContentByUUID( "armor__Bouclier en bois" );
    let _sword    = _stuffs.getContentByUUID( "weapon__Épée longue" );
    TEST.ASSERT.notNull( _shield, "Pre-condition : bouclier ajouté" );
    TEST.ASSERT.notNull( _sword, "Pre-condition : épée ajoutée" );
    if ( !_shield || !_sword ) {
        return;
    }
    TEST.ASSERT.isNull( _pane.querySelector( ".combat-equipment-zone" ), "La zone combat-equipment-zone ne devrait plus exister dans Combat" );
    // Emplacement par défaut : bouclier en "shield", épée en "main"
    TEST.ASSERT.equal( _shield.getSlot(), "shield", "Le bouclier devrait prendre l'emplacement scrapé « shield », obtenu : " + _shield.getSlot() );
    TEST.ASSERT.equal( _sword.getSlot(), "main", "L'épée devrait prendre l'emplacement scrapé « main », obtenu : " + _sword.getSlot() );
    // Le slot se règle : l'épée part en main secondaire
    CONTROLLER.Character.doActionAfter( "event__stuff__set_slot", { "param__stuff__kind": "weapon", "param__stuff__value": "Épée longue", "param__stuff__slot": "off_hand" } );
    TEST.ASSERT.equal( _sword.getSlot(), "off_hand", "Le slot de l'épée devrait passer en main secondaire, obtenu : " + _sword.getSlot() );
    // Règle de case : le bouclier occupe la Main secondaire — l'épée
    // déplacée en main secondaire renvoie le bouclier au sac à dos
    TEST.ASSERT.equal( _shield.location, "backpack", "Le bouclier (case Main secondaire) devrait retourner au sac quand l'épée y passe, obtenu : [" + _shield.location + "]" );
    // Les PV actuels du bouclier (clamp [0, max]) s'éditent par delta
    // On remet l'épée en main et le bouclier équipé (cases distinctes)
    CONTROLLER.Character.doActionAfter( "event__stuff__set_slot", { "param__stuff__kind": "weapon", "param__stuff__value": "Épée longue", "param__stuff__slot": "main" } );
    CONTROLLER.Main.doActionAfter( "event__stuff__equip", { "param__stuff__kind": "armor", "param__stuff__value": "Bouclier en bois" } );
    TEST.ASSERT.equal( _sword.getSlot(), "main", "L'épée devrait revenir en main, obtenu : " + _sword.getSlot() );
    TEST.ASSERT.equal( _shield.location, "equipped", "Le bouclier devrait revenir équipé, obtenu : [" + _shield.location + "]" );
    // Les PV s'éditent par l'événement de domaine (delta) — plus de boutons
    // dans Combat depuis la suppression de la zone Équipé
    let _apply_hp_delta = function ( delta ) {
        CONTROLLER.Character.doActionAfter( "event__stuff__edit_current_hp", { "param__stuff__kind": "armor", "param__stuff__value": "Bouclier en bois", "param__stuff__serial": "", "param__delta": String( delta ) } );
    };
    _apply_hp_delta( "-1" );
    _apply_hp_delta( "-1" );
    TEST.ASSERT.equal( _shield.getCurrentHp(), _shield.getMaxHp() - 2, "Deux − devraient retirer 2 PV, obtenu : " + _shield.getCurrentHp() + " contre " + ( _shield.getMaxHp() - 2 ) );
    _apply_hp_delta( "1" );
    TEST.ASSERT.equal( _shield.getCurrentHp(), _shield.getMaxHp() - 1, "Un clic sur + devrait rendre 1 PV, obtenu : " + _shield.getCurrentHp() );
    // Le clamp bas : on descend sous 0, l'état ne descend pas sous 0
    for ( let i = 0; i < 30; i++ ) {
        _apply_hp_delta( "-1" );
    }
    TEST.ASSERT.equal( _shield.getCurrentHp(), 0, "Les PV devraient être clampés à 0, obtenu : " + _shield.getCurrentHp() );
    // Le clamp haut : on remonte au-delà du max
    for ( let i = 0; i < 30; i++ ) {
        _apply_hp_delta( "1" );
    }
    TEST.ASSERT.equal( _shield.getCurrentHp(), _shield.getMaxHp(), "Les PV devraient être clampés au max, obtenu : " + _shield.getCurrentHp() + " contre " + _shield.getMaxHp() );
    // Save → load : le slot et les PV actuels survivent
    CONTROLLER.Character.doActionAfter( "event__stuff__edit_current_hp", { "param__stuff__kind": "armor", "param__stuff__value": "Bouclier en bois", "param__stuff__current_hp": 7 } );
    let _saved     = _character.getDataToSave();
    let _reloaded  = new CHARACTER.Current();
    _reloaded.updateData( JSON.parse( JSON.stringify( _saved ) ) );
    let _shield_r  = _reloaded.getStuffs().getContentByUUID( "armor__Bouclier en bois" );
    let _sword_r   = _reloaded.getStuffs().getContentByUUID( "weapon__Épée longue" );
    TEST.ASSERT.equal( _shield_r ? _shield_r.getCurrentHp() : null, 7, "Après relecture le bouclier devrait garder ses 7 PV, obtenu : " + ( _shield_r ? _shield_r.getCurrentHp() : "null" ) );
    TEST.ASSERT.equal( _sword_r ? _sword_r.getSlot() : null, "main", "Après relecture l'épée devrait garder son slot main, obtenu : " + ( _sword_r ? _sword_r.getSlot() : "null" ) );
    // La suite reprend un inventaire VIERGE (règle : laisser la suite propre)
    CONTROLLER.Character.doActionAfter( "event__stuff__remove", { "param__stuff__kind": "armor", "param__stuff__value": "Bouclier en bois" } );
    CONTROLLER.Character.doActionAfter( "event__stuff__remove", { "param__stuff__kind": "weapon", "param__stuff__value": "Épée longue" } );
} );

// Le Magicien porte ses rangs d'incantation : la zone rend l'attaque de sort
// (niveau + mod INT + bonus de rang) et le DD des sorts (10 + les memes)
TEST.RUNNER.register( "[COMBAT] incantation = attaque de sort + DD des sorts", function () {
    let _character    = CONTROLLER.Character.current_character;
    let _pane         = TEST_combatPane();
    TEST.ASSERT.notNull( _pane, "Pre-condition : panneau Combat ouvert" );
    if ( !_pane || !_character ) {
        return;
    }
    let _lines        = _pane.querySelectorAll( ".combat-spellcasting-line" );
    TEST.ASSERT.equal( _lines.length, 2, "Le Magicien devrait porter ses deux lignes d'incantation, obtenu : " + _lines.length );
    let _masteries    = _character.getMasteries();
    let _int_value    = _character.getCharacteristics().getContentByUUID( CHARACTERISTICS.INT.key );
    let _int_mod      = _int_value ? _int_value.getModifierValue() : 0;
    let _attack_rank  = _masteries.getFinalRank( _character, "spell_attack" );
    let _dc_rank      = _masteries.getFinalRank( _character, "spell_dc" );
    let _attack_roll  = _character.getLevel() + _int_mod + MASTERY.getByShort( _attack_rank ).bonus;
    let _dc_value     = COMBAT.BASE_ARMOR_CLASS + _character.getLevel() + _int_mod + MASTERY.getByShort( _dc_rank ).bonus;
    TEST.ASSERT.ok( _pane.textContent.indexOf( "Attaque de sort" ) !== -1, "La zone devrait citer l'attaque de sort" );
    TEST.ASSERT.ok( _pane.textContent.indexOf( "DD des sorts" ) !== -1, "La zone devrait citer le DD des sorts" );
    let _values       = _pane.querySelectorAll( ".combat-spellcasting-value" );
    TEST.ASSERT.equal( _values[ 0 ].textContent, COMBAT.formatRoll( _attack_roll ), "L'attaque de sort devrait valoir " + _attack_roll + " (signe + si positif), obtenu : [" + _values[ 0 ].textContent + "]" );
        TEST.ASSERT.ok( _attack_roll > 0 ? _values[ 0 ].textContent.charAt( 0 ) === "+" : true, "Un jet positif devrait porter le +, obtenu : [" + _values[ 0 ].textContent + "]" );
        TEST.ASSERT.ok( _values[ 1 ].textContent.charAt( 0 ) !== "+", "Le DD des sorts ne porte PAS de + (ce n'est pas un jet), obtenu : [" + _values[ 1 ].textContent + "]" );
    TEST.ASSERT.equal( _values[ 1 ].textContent, "" + _dc_value, "Le DD des sorts devrait valoir " + _dc_value + ", obtenu : [" + _values[ 1 ].textContent + "]" );
} );

// Mode mort (règle maison) : les dégâts peuvent mener les PV sous 0, la
// bande de l'onglet Aventure passe en data-health-state="dead" et affiche
// le badge « Mort » ; un save d'état mort se relit négatif ; un soin
// ramène au-dessus de 0 et l'état redevient ok
TEST.RUNNER.register( "[COMBAT] mode mort : PV < 0 = état dead + badge Mort, relecture négative, puis soin", function () {
    let _character = CONTROLLER.Character.current_character;
    let _pane      = TEST_combatPane();
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage chargé" );
    TEST.ASSERT.notNull( _pane, "Pre-condition : panneau Combat ouvert" );
    if ( !_character || !_pane ) {
        return;
    }
    let _health = _character.getHealth();
    let _max    = _health.getMaxHP();

    // Dégâts supérieurs aux PV restants (temp compris) : les PV passent sous 0
    let _damage = _health.getCurrentHP() + _health.getTempHP() + 5;
    _pane.querySelector( ".combat-health-button--damage" ).click();
    document.querySelector( "body > .modal input[name='value']" ).value = String( _damage );
    document.querySelectorAll( "body > .modal .modal-button" )[ 1 ].click();
    TEST.ASSERT.equal( _health.getCurrentHP(), -5, "Les dégâts devraient mener les PV à -5 (plus de borne à 0), obtenu : " + _health.getCurrentHP() );
    TEST.ASSERT.ok( _health.isDead(), "Le domaine devrait signaler l'état mort à PV < 0" );
    let _band = _pane.querySelector( ".combat-health-band" );
    TEST.ASSERT.equal( _band.getAttribute( "data-health-state" ), "dead", "La bande devrait porter data-health-state=dead, obtenu : [" + _band.getAttribute( "data-health-state" ) + "]" );
    TEST.ASSERT.equal( _pane.querySelector( ".combat-health-points-value" ).textContent, "-5 / " + _max, "La bande devrait afficher -5 / max, obtenu : [" + _pane.querySelector( ".combat-health-points-value" ).textContent + "]" );
    let _death = _pane.querySelector( ".combat-health-death" );
    TEST.ASSERT.notNull( _death, "Le badge Mort devrait être rendu dans la bande" );
    if ( _death ) {
        TEST.ASSERT.ok( _death.offsetParent !== null, "Le badge Mort devrait être visible en mode mort" );
    }

    // Save → relecture d'un état mort : le négatif survit
    let _saved    = _character.getDataToSave();
    let _reloaded = new CHARACTER.Current();
    _reloaded.updateData( _saved );
    _reloaded.doActionAfter( "event__data_loaded__done", { "param__current_character__object": _reloaded } );
    TEST.ASSERT.equal( _reloaded.getHealth().getCurrentHP(), -5, "Un save à PV négatifs devrait se relire à -5, obtenu : " + _reloaded.getHealth().getCurrentHP() );

    // Soin suffisant : retour au max, état ok, badge masqué
    _pane.querySelector( ".combat-health-button--heal" ).click();
    document.querySelector( "body > .modal input[name='value']" ).value = String( _max + 10 );
    document.querySelectorAll( "body > .modal .modal-button" )[ 1 ].click();
    TEST.ASSERT.equal( _health.getCurrentHP(), _max, "Le soin devrait ramener au max, obtenu : " + _health.getCurrentHP() );
    TEST.ASSERT.notOk( _health.isDead(), "L'état mort devrait être levé" );
    TEST.ASSERT.equal( _band.getAttribute( "data-health-state" ), "ok", "La bande devrait repasser en data-health-state=ok, obtenu : [" + _band.getAttribute( "data-health-state" ) + "]" );
    if ( _death ) {
        TEST.ASSERT.ok( _death.offsetParent === null, "Le badge Mort devrait être masqué hors mode mort" );
    }
} );

// Une attaque naturelle posée en ajustement (race, don...) rejoint le tableau
// des attaques sur le slot mains nues, sans popup objet ; le retrait la rend
TEST.RUNNER.register( "[COMBAT] attaque naturelle d'ajustement = ligne du tableau attaques, slot mains nues", function () {
    let _character    = CONTROLLER.Character.current_character;
    let _pane         = TEST_combatPane();
    TEST.ASSERT.notNull( _pane, "Pre-condition : panneau Combat ouvert" );
    if ( !_pane || !_character ) {
        return;
    }
    let _rows_before  = _pane.querySelectorAll( ".combat-attack-row:not(.combat-attack-row--header)" ).length;
    CONTROLLER.Character.doActionAfter( "event__adjustment__add", { "param__adjustment__kind": "attack", "param__adjustment__value": "Morsure — 1d6 perforant — FOR", "param__adjustment__explanation": "Héritage félin" } );
    return TEST.wait().then( function () {
        let _rows             = _pane.querySelectorAll( ".combat-attack-row:not(.combat-attack-row--header)" );
        TEST.ASSERT.equal( _rows.length, _rows_before + 1, "L'attaque naturelle devrait rejoindre le tableau, obtenu : " + _rows.length + " au lieu de " + ( _rows_before + 1 ) );
        let _row              = _rows[ _rows.length - 1 ];
        TEST.ASSERT.equal( _row.querySelector( ".combat-attack-name" ).textContent, "Morsure", "La ligne devrait porter le nom de l'attaque, obtenu : [" + _row.querySelector( ".combat-attack-name" ).textContent + "]" );
        TEST.ASSERT.equal( _row.querySelector( ".combat-attack-col-damage" ).textContent, "1d6 perforant", "La ligne devrait porter les dégâts saisis, obtenu : [" + _row.querySelector( ".combat-attack-col-damage" ).textContent + "]" );
        let _expected_roll    = _character.getMasteries().getRollModifier( _character, { "slot": COMBAT.UNARMED_SLOT, "characteristic": "FOR" } );
        TEST.ASSERT.equal( _row.querySelector( ".combat-attack-col-roll" ).textContent, COMBAT.formatRoll( _expected_roll ), "Le jet devrait valoir le slot mains nues sur la Force (signe + si positif), obtenu : [" + _row.querySelector( ".combat-attack-col-roll" ).textContent + "]" );
        TEST.ASSERT.isNull( _row.querySelector( ".combat-attack-info" ), "Une attaque naturelle ne porte pas de popup objet" );
        // Retrait : la ligne repart
        CONTROLLER.Character.doActionAfter( "event__adjustment__remove", { "param__adjustment__kind": "attack", "param__adjustment__value": "Morsure — 1d6 perforant — FOR" } );
        return TEST.wait().then( function () {
            let _rows_after   = _pane.querySelectorAll( ".combat-attack-row:not(.combat-attack-row--header)" );
            TEST.ASSERT.equal( _rows_after.length, _rows_before, "Le retrait devrait rendre la ligne, obtenu : " + _rows_after.length + " au lieu de " + _rows_before );
        } );
    } );
} );
// Les traits d'une attaque naturelle (ajustement) rendent en chips sur la
// ligne du tableau, et le trait Finesse fait rouler l'attaque sur Dextérité
// quand son modificateur dépasse celui de la Force
TEST.RUNNER.register( "[COMBAT] attaque naturelle avec traits = chips sur la ligne ; Finesse = Dextérité si mod supérieure", function () {
    let _character    = CONTROLLER.Character.current_character;
    let _pane         = TEST_combatPane();
    TEST.ASSERT.notNull( _pane, "Pre-condition : panneau Combat ouvert" );
    if ( !_pane || !_character ) {
        return;
    }
    let _rows_before  = _pane.querySelectorAll( ".combat-attack-row:not(.combat-attack-row--header)" ).length;
    let _value        = "Griffe — 1d6 tranchant — FOR — Agile, Finesse";
    CONTROLLER.Character.doActionAfter( "event__adjustment__add", { "param__adjustment__kind": "attack", "param__adjustment__value": _value, "param__adjustment__explanation": "Héritage" } );
    return TEST.wait().then( function () {
        let _rows             = _pane.querySelectorAll( ".combat-attack-row:not(.combat-attack-row--header)" );
        TEST.ASSERT.equal( _rows.length, _rows_before + 1, "L'attaque devrait rejoindre le tableau" );
        let _row              = _rows[ _rows.length - 1 ];
        let _chips            = _row.querySelectorAll( ".combat-attack-trait" );
        TEST.ASSERT.equal( _chips.length, 2, "La ligne devrait porter les 2 traits en chips, obtenu : " + _chips.length );
        TEST.ASSERT.equal( _chips[ 0 ].textContent, "Agile", "Premier trait = Agile, obtenu : [" + _chips[ 0 ].textContent + "]" );
        TEST.ASSERT.equal( _chips[ 1 ].textContent, "Finesse", "Second trait = Finesse, obtenu : [" + _chips[ 1 ].textContent + "]" );
        // Le domaine porte les traits sur la ligne
        let _lines            = _character.getCombat().getAttackLines( _character );
        let _line             = null;
        for ( let i = 0; i < _lines.length; i++ ) {
            if ( _lines[ i ].name === "Griffe" ) { _line = _lines[ i ]; }
        }
        TEST.ASSERT.notNull( _line, "La ligne Griffe devrait exister dans le domaine" );
        if ( _line ) {
            TEST.ASSERT.deepEqual( _line.traits, [ "Agile", "Finesse" ], "Les traits devraient être parsés, obtenus : " + JSON.stringify( _line.traits ) );
        }
        // Finesse : résolution Dextérité si mod DEX > mod FOR (règle PF2)
        let _fake = { "getCharacteristics": function () {
            return { "getContentByUUID": function ( key ) {
                return { "getModifierValue": function () { return key === "DEX" ? 4 : 2; } };
            } };
        } };
        TEST.ASSERT.equal( _character.getCombat()._resolveNaturalCharacteristic( _fake, "FOR", [ "Finesse" ] ), "DEX", "Finesse + DEX(4) > FOR(2) devrait résoudre DEX" );
        TEST.ASSERT.equal( _character.getCombat()._resolveNaturalCharacteristic( _fake, "FOR", [ "Agile" ] ), "FOR", "Sans le trait Finesse, la caractéristique choisie reste FOR" );
        TEST.ASSERT.equal( _character.getCombat()._resolveNaturalCharacteristic( _fake, "DEX", [ "Finesse" ] ), "DEX", "Un choix DEX explicite reste DEX" );
        // Retrait : nettoyage
        CONTROLLER.Character.doActionAfter( "event__adjustment__remove", { "param__adjustment__kind": "attack", "param__adjustment__value": _value } );
        return TEST.wait().then( function () {
            let _rows_after   = _pane.querySelectorAll( ".combat-attack-row:not(.combat-attack-row--header)" );
            TEST.ASSERT.equal( _rows_after.length, _rows_before, "Le retrait devrait rendre la ligne" );
        } );
    } );
} );

// La CA inclut le NIVEAU du personnage dans le bonus de maîtrise (PF2 :
// Qualifié et plus = bonus de rang + niveau ; Inexpérimenté = +0, pas de
// niveau) — le niveau n'était pas compté (bug utilisateur)
TEST.RUNNER.register( "[COMBAT] CA = 10 + dex + armure + rang + NIVEAU (bonus de maîtrise PF2)", function () {
    let _character    = CONTROLLER.Character.current_character;
    let _pane         = TEST_combatPane();
    TEST.ASSERT.notNull( _pane, "Pre-condition : panneau Combat ouvert" );
    if ( !_pane || !_character ) {
        return;
    }
    // Etat de la chaîne : Magicien niveau 5, bouclier en acier équipé (ce
    // n'est pas une armure) -> défense sans armure, rang Q du Magicien
    TEST.ASSERT.equal( _character.getLevel(), 5, "Pre-condition : niveau 5, obtenu : " + _character.getLevel() );
    let _combat       = _character.getCombat();
    let _data         = _combat.getArmorClassData( _character );
    TEST.ASSERT.equal( _data.armor, null, "Pre-condition : aucune armure portée (défense sans armure)" );
    let _rank         = _character.getMasteries().getFinalRank( _character, COMBAT.UNARMORED_DEFENSE_SLOT );
    TEST.ASSERT.equal( _rank, "Q", "Pre-condition : défense sans armure Qualifiée, obtenu : " + _rank );
    let _dex_value    = _character.getCharacteristics().getContentByUUID( CHARACTERISTICS.DEX.key );
    let _dex_mod      = _dex_value ? _dex_value.getModifierValue() : 0;
    let _expected     = COMBAT.BASE_ARMOR_CLASS + _dex_mod + MASTERY.getByShort( "Q" ).bonus + _character.getLevel();
    TEST.ASSERT.equal( _data.value, _expected, "La CA devrait valoir 10 + dex + rang Q + NIVEAU = " + _expected + ", obtenu : " + _data.value );
    TEST.ASSERT.notEqual( _data.value, COMBAT.BASE_ARMOR_CLASS + _dex_mod + MASTERY.getByShort( "Q" ).bonus, "La CA ne devrait PAS valoir l'ancien calcul sans niveau" );
    // La cellule affichée suit le domaine
    let _armor_cell   = _pane.querySelector( ".combat-reference-cell[data-name='armor_class'] .combat-reference-value" );
    TEST.ASSERT.equal( _armor_cell.textContent, "" + _data.value, "La CA affichée devrait suivre le domaine, obtenu : [" + _armor_cell.textContent + "]" );
    // La popup détaille le niveau comme source du calcul
    _pane.querySelector( ".combat-reference-cell[data-name='armor_class']" ).click();
    let _popup        = document.querySelector( ".popup-overlay[data-popup-uuid='character__armor_class'][data-current-phase='RUNNING']" );
    TEST.ASSERT.notNull( _popup, "Le clic sur la CA devrait ouvrir sa popup" );
    if ( _popup ) {
        let _sources    = _popup.querySelectorAll( ".popup-health-source" );
        let _level_line = null;
        for ( let i = 0, _size_i = _sources.length; i < _size_i; i++ ) {
            if ( _sources[ i ].textContent.indexOf( "Niveau" ) !== -1 ) {
                _level_line = _sources[ i ];
            }
        }
        TEST.ASSERT.notNull( _level_line, "La popup devrait porter une source « Niveau », obtenu : [" + _popup.textContent + "]" );
        if ( _level_line ) {
            TEST.ASSERT.equal( _level_line.querySelector( ".popup-health-source-value" ).textContent, "" + _character.getLevel(), "La source Niveau devrait valoir le niveau du personnage (" + _character.getLevel() + "), obtenu : [" + _level_line.querySelector( ".popup-health-source-value" ).textContent + "]" );
        }
        CONTROLLER.Main.doActionAfter( "event__popup__close", { "param__popup__uuid": "character__armor_class" } );
    }
    // Branche Inexpérimenté : pas de bonus de maîtrise, donc pas de niveau
    let _stub_char  = {
        "getStuffs": function () {
            return { "getStuffsByLocation": function () { return []; } };
        },
        "getCharacteristics": function () {
            return { "getContentByUUID": function () { return { "getModifierValue": function () { return 3; } }; } };
        },
        "getMasteries": function () {
            return { "getFinalRank": function () { return null; } };
        },
        "getLevel": function () { return 7; },
        "getEffects": function () {
            return { "getActiveBonusByField": function () { return { "value": 0, "contributions": [] }; } };
        }
    };
    let _ca_untrained = _combat.getArmorClassData( _stub_char );
    TEST.ASSERT.equal( _ca_untrained.value, COMBAT.BASE_ARMOR_CLASS + 3, "Sans rang de défense, la CA devrait valoir 10 + dex (pas de niveau), obtenu : " + _ca_untrained.value );
} );

// Un vêtement de catégorie « Sans armure » porté ne compte PAS comme une
// armure pour la maîtrise : le slot retombe sur defense__unarmored, la CA
// garde rang + niveau (bug utilisateur : CA restait à 10 + dex)
TEST.RUNNER.register( "[COMBAT] vêtement « Sans armure » porté = la CA garde rang sans armure + niveau", function () {
    let _character = CONTROLLER.Character.current_character;
    let _pane      = TEST_combatPane();
    TEST.ASSERT.notNull( _pane, "Pre-condition : panneau Combat ouvert" );
    if ( !_pane || !_character ) {
        return;
    }
    CONTROLLER.Main.doActionAfter( "event__stuff__add", { "param__stuff__kind": "armor", "param__stuff__value": "Vêtements d'explorateur", "param__stuff__location": "equipped", "param__stuff__comment": null, "param__stuff__place": null } );
    let _combat     = _character.getCombat();
    let _armor      = _combat.getWornArmor( _character );
    TEST.ASSERT.notNull( _armor, "Le vêtement équipé devrait être vu comme pièce portée" );
    if ( _armor ) {
        TEST.ASSERT.equal( _armor.getCharacteristicValue( COMBAT.CATEGORY_FIELD ), "Sans armure", "Pre-condition : catégorie du vêtement = « Sans armure », obtenu : " + _armor.getCharacteristicValue( COMBAT.CATEGORY_FIELD ) );
    }
    let _data       = _combat.getArmorClassData( _character );
    let _rank       = _character.getMasteries().getFinalRank( _character, COMBAT.UNARMORED_DEFENSE_SLOT );
    TEST.ASSERT.equal( _rank, "Q", "Pre-condition : défense sans armure Qualifiée, obtenu : " + _rank );
    let _dex_value  = _character.getCharacteristics().getContentByUUID( CHARACTERISTICS.DEX.key );
    let _dex_mod    = _dex_value ? _dex_value.getModifierValue() : 0;
    let _dex_cap    = _armor ? COMBAT.parseSignedNumber( _armor.getCharacteristicValue( COMBAT.DEX_CAP_FIELD ) ) : null;
    let _dex_used   = _dex_cap !== null ? Math.min( _dex_mod, _dex_cap ) : _dex_mod;
    let _expected   = COMBAT.BASE_ARMOR_CLASS + _dex_used + MASTERY.getByShort( _rank ).bonus + _character.getLevel();
    TEST.ASSERT.equal( _data.value, _expected, "Avec un vêtement « Sans armure », la CA devrait garder rang " + _rank + " + niveau = " + _expected + ", obtenu : " + _data.value );
    let _armor_cell = _pane.querySelector( ".combat-reference-cell[data-name='armor_class'] .combat-reference-value" );
    TEST.ASSERT.equal( _armor_cell.textContent, "" + _data.value, "La CA affichée devrait suivre le domaine, obtenu : [" + _armor_cell.textContent + "]" );
    // La suite reprend un inventaire propre (règle : laisser la suite propre)
    CONTROLLER.Character.doActionAfter( "event__stuff__remove", { "param__stuff__kind": "armor", "param__stuff__value": "Vêtements d'explorateur" } );
    TEST.ASSERT.equal( _combat.getWornArmor( _character ), null, "Après retrait, plus de pièce d'armure portée" );
} );

// Le repos long vit dans l'onglet Aventure (bouton de la bande PV), plus dans
// l'onglet Sorts : le clic pousse des notifications-actions (PV max, PV temp
// à 0, sorts réallumés) — chaque effet n'est appliqué qu'au ✓ de sa
// notification (acceptation une à une), puis répercuté partout (bande
// Aventure, champ PV du Général)
TEST.RUNNER.register( "[COMBAT] repos long dans Aventure : PV max + sorts réallumés, plus de bouton dans Sorts", function () {
    let _character = CONTROLLER.Character.current_character;
    let _pane      = TEST_combatPane();
    TEST.ASSERT.notNull( _pane, "Pre-condition : panneau Aventure ouvert" );
    if ( !_pane || !_character ) {
        return;
    }
    // le bouton est dans la bande PV de l'Aventure, plus dans la préparation de Sorts
    let _rest_btn  = _pane.querySelector( ".combat-health-button--rest" );
    TEST.ASSERT.notNull( _rest_btn, "Le bouton « Repos long » devrait être dans la bande PV de l'onglet Aventure" );
    let _sort_btns = Array.prototype.map.call( document.querySelectorAll( ".spells-preparation-button" ), function ( b ) { return b.textContent; } );
    TEST.ASSERT.ok( _sort_btns.indexOf( "Repos long" ) === -1, "Plus de bouton « Repos long » dans l'onglet Sorts, obtenu : " + JSON.stringify( _sort_btns ) );

    // état avant : PV blessés, PV temporaires, un emplacement de sort dépensé
    // le test pose lui-même un sort au répertoire (la chaîne peut avoir un répertoire vide ici)
    CONTROLLER.Character.doActionAfter( "event__spell__add", { "param__spell__value": "Boule de feu" } );
    let _health  = _character.getHealth();
    let _daily   = _character.getDailyPreparation();
    let _first   = "Boule de feu";
    _health.setCurrentHP( 2 );
    _health.setTempHP( 5 );
    if ( _first ) {
        _daily.setSlotValue( "1", 0, _first );
        _daily.toggleSpent( "1", 0 );
    }
    TEST.ASSERT.ok( _daily.isSpent( "1", 0 ), "Pre-condition : un emplacement de rang 1 dépensé" );
    TEST.ASSERT.ok( _health.getCurrentHP() < _health.getMaxHP(), "Pre-condition : PV sous le maximum (" + _health.getCurrentHP() + " / " + _health.getMaxHP() + ")" );

    _rest_btn.click();

    return TEST.wait( 150 ).then( function () {
        // Le clic ne fait QUE pousser les notifications-actions : aucun effet
        TEST.ASSERT.equal( _health.getCurrentHP(), 2, "Après le clic, les PV ne sont PAS encore soignés (✓ requis), obtenus : " + _health.getCurrentHP() );
        TEST.ASSERT.equal( _health.getTempHP(), 5, "PV temp pas encore perdus" );
        TEST.ASSERT.ok( _daily.isSpent( "1", 0 ), "Emplacement pas encore réallumé" );
        TEST.ASSERT.equal( _character.getNotes().getSystemNotes().length, 3, "3 notifications-actions poussées, obtenues : " + _character.getNotes().getSystemNotes().length );
        // Acceptation une à une par le bouton ✓ de chaque notification
        let _notif_pane = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.NotificationsWindow.NAME + "']" );
        _notif_pane.querySelector( ".notif-info-entry[data-uuid='Système__Gains de PV'] .notif-info-accept" ).click();
        return TEST.wait( 150 );
    } ).then( function () {
        TEST.ASSERT.equal( _health.getCurrentHP(), _health.getMaxHP(), "✓ « Gains de PV » applique : PV au maximum, obtenu : " + _health.getCurrentHP() + " / " + _health.getMaxHP() );
        let _notif_pane = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.NotificationsWindow.NAME + "']" );
        _notif_pane.querySelector( ".notif-info-entry[data-uuid='Système__PV temporaires perdus'] .notif-info-accept" ).click();
        return TEST.wait( 150 );
    } ).then( function () {
        TEST.ASSERT.equal( _health.getTempHP(), 0, "✓ « PV temporaires perdus » applique : temp à 0, obtenu : " + _health.getTempHP() );
        let _notif_pane = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.NotificationsWindow.NAME + "']" );
        _notif_pane.querySelector( ".notif-info-entry[data-uuid='Système__Sorts réallumés'] .notif-info-accept" ).click();
        return TEST.wait( 150 );
    } ).then( function () {
        TEST.ASSERT.notOk( _daily.isSpent( "1", 0 ), "✓ « Sorts réallumés » applique : emplacement réallumé" );
        TEST.ASSERT.equal( _daily.getSlotValue( "1", 0 ), _first, "Le repos long devrait GARDER la préparation, obtenu : [" + _daily.getSlotValue( "1", 0 ) + "]" );
        TEST.ASSERT.equal( _character.getNotes().getSystemNotes().length, 0, "Toutes les notifications acceptées ont quitté le domaine" );
        // répercussion affichée : bande PV de l'Aventure + champ PV du Général
        let _hp_cell   = _pane.querySelector( ".combat-health-points-value" );
        TEST.ASSERT.equal( _hp_cell.textContent, _health.getCurrentHP() + " / " + _health.getMaxHP(), "La bande PV de l'Aventure devrait afficher courant / max, obtenu : [" + _hp_cell.textContent + "]" );
        let _general_hp = document.querySelector( ".property[data-name='health_points'] input" );
        TEST.ASSERT.equal( _general_hp.value, _health.getMaxHP() + " / " + _health.getMaxHP(), "Le champ PV du Général devrait suivre, obtenu : [" + _general_hp.value + "]" );
        // laisser la suite propre : vider la préparation par l'event (les fenêtres
        // suivent) puis retirer le sort du répertoire
        CONTROLLER.Character.doActionAfter( "event__daily_spell__select_choice", { "param__daily_spell__rank": "1", "param__daily_spell__index": "0", "param__choice_value": "" } );
        CONTROLLER.Character.doActionAfter( "event__spell__remove", { "param__spell__value": "Boule de feu" } );
    } );
} );

// Le total de PV de la bande Combat ouvre au clic la popup du détail du
// calcul : tableau par niveau (classe / CON / dons / total) + sources
TEST.RUNNER.register( "[COMBAT] clic sur le total PV de la bande = popup détail (tableau par niveau)", function () {
    let _character    = CONTROLLER.Character.current_character;
    let _pane         = TEST_combatPane();
    TEST.ASSERT.notNull( _pane, "Pre-condition : panneau Combat ouvert" );
    if ( !_pane || !_character ) {
        return;
    }
    let _band         = _pane.querySelector( ".combat-health-band .combat-health-points.health-link" );
    TEST.ASSERT.notNull( _band, "Pre-condition : le total PV de la bande devrait porter la classe health-link (cliquable)" );
    if ( !_band ) {
        return;
    }
    _band.click();
    let _popup        = document.querySelector( ".popup-overlay[data-popup-uuid='character__health'][data-current-phase='RUNNING']" );
    TEST.ASSERT.notNull( _popup, "Le clic sur le total PV de la bande devrait ouvrir la popup de détail" );
    if ( _popup ) {
        // Ordre des sources : le texte d'abord, la valeur ensuite (colonne alignée à droite)
        let _first_source = _popup.querySelector( ".popup-health-source" );
        TEST.ASSERT.ok( _first_source && _first_source.firstElementChild.classList.contains( "popup-health-source-text" ) && _first_source.lastElementChild.classList.contains( "popup-health-source-value" ), "Chaque source devrait lire texte puis valeur, obtenu : [" + ( _first_source ? _first_source.textContent : "null" ) + "]" );
    }
    if ( !_popup ) {
        return;
    }
    TEST.ASSERT.equal( _popup.querySelector( ".popup-health-total" ).textContent, _character.getHealth().getMaxHP() + " PV", "La popup devrait afficher le total PV du domaine, obtenu : [" + _popup.querySelector( ".popup-health-total" ).textContent + "]" );
    let _table        = _popup.querySelector( ".popup-health-table" );
    TEST.ASSERT.notNull( _table, "La popup devrait porter le tableau d'explication par niveau" );
    if ( _table ) {
        let _active   = 0;
        let _lh       = _character.getLevelHistory();
        for ( let i = 0, _size_i = _lh.getSize(); i < _size_i; i++ ) {
            if ( _lh.getContent( i ).isEnabled() ) {
                _active++;
            }
        }
        let _rows     = _table.querySelectorAll( ".popup-health-table-row" );
        TEST.ASSERT.equal( _rows.length, 1 + _active, "Le tableau devrait porter 1 en-tête + une ligne par niveau actif (" + _active + "), obtenu : " + _rows.length );
        TEST.ASSERT.ok( _rows[ 0 ].classList.contains( "popup-health-table-head" ), "La première ligne du tableau devrait être l'en-tête" );
    }
    CONTROLLER.Main.doActionAfter( "event__popup__close", { "param__popup__uuid": "character__health" } );
} );

// Chaque entrée du journal PV porte une croix de suppression : le clic la
// retire du domaine ET du DOM, sans toucher au PV courant (donnée sauvegardée,
// jamais rejouée depuis le log), et la suppression persiste au save
TEST.RUNNER.register( "[COMBAT] journal PV : la croix × retire l'entrée (domaine + DOM + save), PV inchangé", function () {
    let _character    = CONTROLLER.Character.current_character;
    let _pane         = TEST_combatPane();
    TEST.ASSERT.notNull( _pane, "Pre-condition : panneau Combat ouvert" );
    if ( !_pane || !_character ) {
        return;
    }
    let _health       = _character.getHealth();
    let _entries      = _health.getHistoryEntries();
    let _before       = _entries.getSize();
    TEST.ASSERT.ok( _before > 0, "Pre-condition : le journal devrait contenir des entrées, obtenu : " + _before );
    if ( !_before ) {
        return;
    }
    let _dom_before   = _pane.querySelectorAll( ".combat-health-history .health-history-entry" ).length;
    TEST.ASSERT.equal( _dom_before, _before, "Le DOM du journal devrait porter toutes les entrées (" + _before + "), obtenu : " + _dom_before );
    let _hp_before    = _health.getCurrentHP();
    let _max_before   = _health.getMaxHP();
    let _remove       = _pane.querySelector( ".combat-health-history .health-history-entry .health-history-entry__remove" );
    TEST.ASSERT.notNull( _remove, "Pre-condition : chaque entrée devrait porter sa croix de suppression" );
    if ( !_remove ) {
        return;
    }
    let _uuid         = _remove.closest( ".health-history-entry" ).getAttribute( "data-entry-uuid" );
    _remove.click();
    return TEST.wait().then( function () {
        TEST.ASSERT.equal( _entries.getSize(), _before - 1, "L'entrée devrait être retirée du domaine, obtenu : " + _entries.getSize() + " au lieu de " + ( _before - 1 ) );
        TEST.ASSERT.isNull( _entries.getContentByUUID( _uuid ), "L'entrée retirée ne devrait plus être dans le conteneur" );
        let _dom_after = _pane.querySelectorAll( ".combat-health-history .health-history-entry" ).length;
        TEST.ASSERT.equal( _dom_after, _before - 1, "Le DOM du journal devrait suivre la suppression, obtenu : " + _dom_after );
        TEST.ASSERT.equal( _health.getCurrentHP(), _hp_before, "Le PV courant ne devrait PAS être modifié par la suppression (donnée sauvegardée), obtenu : " + _health.getCurrentHP() + " au lieu de " + _hp_before );
        TEST.ASSERT.equal( _health.getMaxHP(), _max_before, "Le PV max ne devrait pas bouger" );
        // Persistance : save -> relecture
        let _saved     = _character.getDataToSave();
        TEST.ASSERT.equal( _saved[ "health" ].history.length, _before - 1, "Le save devrait porter le journal amputé, obtenu : " + _saved[ "health" ].history.length );
        let _reloaded   = new CHARACTER.Current();
        _reloaded.updateData( _saved );
        _reloaded.doActionAfter( "event__data_loaded__done", { "param__current_character__object": _reloaded } );
        TEST.ASSERT.equal( _reloaded.getHealth().getHistoryEntries().getSize(), _before - 1, "Le journal relu devrait rester amputé, obtenu : " + _reloaded.getHealth().getHistoryEntries().getSize() );
    } );
} );

// PF2 : un bouclier équipé (non détruit) débloque ses deux actions dans la
// colonne Actions du mode Combats ; à 0 PV ou retiré, elles disparaissent.
// « Lever un bouclier » est une action du compendium (popup par nom), « Blocage
// au bouclier » y est classé don : la carte SHIELD_ACTIONS porte son uuid et
// la popup s'ouvre par uuid (event__show_information)
TEST.RUNNER.register( "[COMBAT] bouclier équipé = actions Lever un bouclier ◆ / Blocage au bouclier ⟲ auto, popup par uuid, absentes si PV 0 ou retiré", function () {
    let _character = CONTROLLER.Character.current_character;
    let _pane      = TEST_combatPane();
    TEST.ASSERT.notNull( _pane, "Pre-condition : panneau Combat ouvert" );
    if ( !_pane || !_character ) {
        return;
    }
    CONTROLLER.Main.doActionAfter( "event__stuff__add", { "param__stuff__kind": "armor", "param__stuff__value": "Bouclier en acier", "param__stuff__location": "equipped", "param__stuff__comment": null, "param__stuff__place": null } );
    CONTROLLER.Main.doActionAfter( "event__combat__select_mode", { "param__combat__mode": "combat" } );
    return TEST.wait().then( function () {
        let _raise = _pane.querySelector( ".combat-action-col-name[data-value='Lever un bouclier']" );
        let _block = _pane.querySelector( ".combat-action-col-name[data-uuid='jM72TjJ965jocBV8']" );
        TEST.ASSERT.notNull( _raise, "« Lever un bouclier » devrait être listé automatiquement (bouclier équipé)" );
        TEST.ASSERT.notNull( _block, "« Blocage au bouclier » devrait être listé automatiquement (bouclier équipé)" );
        if ( _raise ) {
            let _row = _raise.closest( ".combat-action-row" );
            TEST.ASSERT.equal( _row.querySelector( ".combat-action-col-cost" ).textContent, "◆", "Coût de Lever un bouclier = 1 action (◆), obtenu : " + _row.querySelector( ".combat-action-col-cost" ).textContent );
        }
        if ( _block ) {
            let _row = _block.closest( ".combat-action-row" );
            TEST.ASSERT.equal( _row.querySelector( ".combat-action-col-cost" ).textContent, "⟲", "Coût de Blocage au bouclier = réaction (⟲), obtenu : " + _row.querySelector( ".combat-action-col-cost" ).textContent );
            TEST.ASSERT.equal( _row.getAttribute( "data-section" ), "reaction", "Blocage au bouclier devrait vivre dans la section Réactions, obtenu : " + _row.getAttribute( "data-section" ) );
            _block.click();
        }
        return TEST.wait( 150 );
    } ).then( function () {
        let _overlay = document.querySelector( ".popup-overlay[data-current-phase='RUNNING']" );
        TEST.ASSERT.notNull( _overlay, "Le clic sur « Blocage au bouclier » devrait ouvrir la popup compendium" );
        if ( _overlay ) {
            TEST.ASSERT.equal( _overlay.getAttribute( "data-popup-uuid" ), "jM72TjJ965jocBV8", "La popup devrait porter l'uuid du feat, obtenu : " + _overlay.getAttribute( "data-popup-uuid" ) );
            CONTROLLER.Main.doActionAfter( "event__popup__close", { "param__popup__uuid": "jM72TjJ965jocBV8" } );
        }
        // Bouclier détruit (PV 0) : les deux actions disparaissent
        CONTROLLER.Main.doActionAfter( "event__stuff__edit_current_hp", { "param__stuff__kind": "armor", "param__stuff__value": "Bouclier en acier", "param__delta": "-20" } );
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.isNull( _pane.querySelector( ".combat-action-col-name[data-uuid='jM72TjJ965jocBV8']" ), "Bouclier à 0 PV : « Blocage au bouclier » ne devrait plus être listé" );
        TEST.ASSERT.isNull( _pane.querySelector( ".combat-action-col-name[data-value='Lever un bouclier']" ), "Bouclier à 0 PV : « Lever un bouclier » ne devrait plus être listé" );
        // Retrait du bouclier + retour en mode exploration (règle : laisser la suite propre)
        CONTROLLER.Character.doActionAfter( "event__stuff__remove", { "param__stuff__kind": "armor", "param__stuff__value": "Bouclier en acier" } );
        CONTROLLER.Main.doActionAfter( "event__combat__select_mode", { "param__combat__mode": "exploration" } );
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.isNull( _pane.querySelector( ".combat-action-col-name[data-uuid='jM72TjJ965jocBV8']" ), "Bouclier retiré : plus de ligne Blocage au bouclier" );
        TEST.ASSERT.equal( _character.getCombat().getWornShield( _character ), null, "Bouclier retiré du domaine" );
    } );
} );

// Un clic sur une chip de trait (comme le « ? ») ouvre la popup d'information
// du trait (LIBRARY_TRAITS, catégorie popup « trait »), jamais la bibliothèque
TEST.RUNNER.register( "[COMBAT] clic sur une chip de trait = popup d'information du trait", function () {
    let _character = CONTROLLER.Character.current_character;
    let _pane      = TEST_combatPane();
    TEST.ASSERT.notNull( _pane, "Pre-condition : panneau Combat ouvert" );
    if ( !_pane || !_character ) { return; }
    let _value     = "Griffe — 1d6 tranchant — FOR — Agile, Finesse";
    CONTROLLER.Character.doActionAfter( "event__adjustment__add", { "param__adjustment__kind": "attack", "param__adjustment__value": _value, "param__adjustment__explanation": "Héritage" } );
    return TEST.wait().then( function () {
        let _chip  = _pane.querySelector( ".combat-attack-row .combat-attack-trait[data-value='Finesse']" );
        TEST.ASSERT.notNull( _chip, "La chip Finesse devrait porter data-value + onclick" );
        if ( !_chip ) { return; }
        TEST.ASSERT.ok( ( _chip.getAttribute( "onclick" ) || "" ).indexOf( "event__show_information__trait" ) !== -1, "La chip devrait dispatcher event__show_information__trait, obtenu : " + _chip.getAttribute( "onclick" ) );
        TEST.ASSERT.ok( ( _chip.getAttribute( "onclick" ) || "" ).indexOf( "event.stopPropagation();" ) !== -1, "La chip devrait stopper la propagation (le clic ne doit remonter a aucun parent), obtenu : " + _chip.getAttribute( "onclick" ) );
        _chip.click();
        return TEST.wait();
    } ).then( function () {
        let _overlay = document.querySelector( ".popup-overlay[data-current-phase='RUNNING']" );
        TEST.ASSERT.notNull( _overlay, "La popup du trait devrait s'ouvrir (overlay RUNNING)" );
        let _entry   = null;
        for ( let i = 0, _size_i = LIBRARY_TRAITS.length; i < _size_i; i++ ) {
            if ( LIBRARY_TRAITS[ i ].name === "Finesse" ) { _entry = LIBRARY_TRAITS[ i ]; }
        }
        TEST.ASSERT.notNull( _entry, "Pré-condition : le trait Finesse existe dans LIBRARY_TRAITS" );
        if ( _overlay ) {
            let _title = _overlay.querySelector( ".popup-title" );
            TEST.ASSERT.equal( _title ? _title.textContent : null, "Finesse", "Le titre de la popup devrait être le trait, obtenu : " + ( _title && _title.textContent ) );
            let _desc  = _overlay.querySelector( ".popup-description" );
            if ( _entry ) {
                TEST.ASSERT.ok( _desc && _entry.description && _desc.textContent.indexOf( _entry.description.slice( 0, 40 ) ) !== -1, "La description du trait devrait être affichée dans la popup" );
                CONTROLLER.Main.doActionAfter( "event__popup__close", { "param__popup__uuid": "trait__" + _entry.key } );
            }
        }
        return TEST.wait();
    } ).then( function () {
        TEST.ASSERT.isNull( document.querySelector( ".popup-overlay[data-current-phase='RUNNING']" ), "La popup devrait être refermée par son uuid" );
        CONTROLLER.Character.doActionAfter( "event__adjustment__remove", { "param__adjustment__kind": "attack", "param__adjustment__value": _value } );
        return TEST.wait();
    } );
} );

// Une vignette du sac a dos est cliquable (clic = equiper). Une chip de trait
// a l'interieur doit ouvrir la popup du trait SANS equiper la carte :
// stopPropagation + event__show_information__trait sur la chip
TEST.RUNNER.register( "[COMBAT] chip de trait sur une vignette Stuffs cliquable = popup trait, la carte n'est PAS equipped", function () {
    let _character = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge" );
    if ( !_character ) { return; }
    CONTROLLER.Character.doActionAfter( "event__stuff__add", { "param__stuff__kind": "weapon", "param__stuff__value": "Épée longue", "param__stuff__location": "backpack", "param__stuff__comment": null, "param__stuff__place": null } );
    return TEST.wait().then( function () {
        return TEST.clickTab( ".character-sheet-windows", CHARACTER.StuffsWindow.NAME );
    } ).then( function () {
        return TEST.wait();
    } ).then( function () {
        let _pane = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.StuffsWindow.NAME + "']" );
        TEST.ASSERT.notNull( _pane, "Pre-condition : panneau Equipement ouvert" );
        if ( !_pane ) { return; }
        let _card = _pane.querySelector( ".stuffs-card--clickable" );
        TEST.ASSERT.notNull( _card, "Pre-condition : une vignette cliquable dans le sac a dos" );
        let _chip = _card ? _card.querySelector( ".stuffs-entry-trait" ) : null;
        TEST.ASSERT.notNull( _chip, "La vignette devrait porter des chips de traits (classe stuffs-entry-trait)" );
        if ( !_chip ) { return; }
        TEST.ASSERT.ok( _chip.getAttribute( "data-value" ) && _chip.getAttribute( "data-value" ).length > 0, "La chip devrait porter data-value (nom du trait)" );
        TEST.ASSERT.ok( ( _chip.getAttribute( "onclick" ) || "" ).indexOf( "event.stopPropagation();" ) !== -1, "La chip devrait stopper la propagation (sinon le clic equiperait la carte), obtenu : " + _chip.getAttribute( "onclick" ) );
        TEST.ASSERT.ok( ( _chip.getAttribute( "onclick" ) || "" ).indexOf( "event__show_information__trait" ) !== -1, "La chip devrait dispatcher event__show_information__trait, obtenu : " + _chip.getAttribute( "onclick" ) );
        let _trait = _chip.getAttribute( "data-value" );
        _chip.click();
        return TEST.wait().then( function () {
            let _overlay = document.querySelector( ".popup-overlay[data-current-phase='RUNNING']" );
            TEST.ASSERT.notNull( _overlay, "La popup du trait devrait s'ouvrir apres le clic sur la chip, trait : " + _trait );
            let _entry = null;
            for ( let i = 0, _size_i = LIBRARY_TRAITS.length; i < _size_i; i++ ) {
                if ( LIBRARY_TRAITS[ i ].name === _trait ) { _entry = LIBRARY_TRAITS[ i ]; }
            }
            if ( _overlay && _entry ) {
                CONTROLLER.Main.doActionAfter( "event__popup__close", { "param__popup__uuid": "trait__" + _entry.key } );
            }
            return TEST.wait();
        } ).then( function () {
            TEST.ASSERT.isNull( document.querySelector( ".popup-overlay[data-current-phase='RUNNING']" ), "La popup du trait devrait etre refermee par son uuid" );
            let _backpack = _character.getStuffs().getStuffsByLocation( "backpack" );
            let _equipped = _character.getStuffs().getStuffsByLocation( "equipped" );
            TEST.ASSERT.ok( _backpack.some( function ( s ) { return s.value === "Épée longue"; } ), "L'epee longue devrait TOUJOURS etre dans le sac a dos : le clic sur la chip ne doit pas equiper la carte" );
            TEST.ASSERT.ok( !_equipped.some( function ( s ) { return s.value === "Épée longue"; } ), "L'epee longue ne devrait PAS etre equipee apres le clic sur la chip" );
            CONTROLLER.Character.doActionAfter( "event__stuff__remove", { "param__stuff__kind": "weapon", "param__stuff__value": "Épée longue" } );
            return TEST.wait();
        } );
    } );
} );
