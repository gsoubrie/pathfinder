"use strict";
/**
 * @class CHARACTER.Current
 * @extends CHARACTER.ComponentInterface
 */
CHARACTER.Current = function () {
    this.uuid              = null;
    this._fossil_class_name = null;
    this.name_object       = new CHARACTER.Name();
    this.player            = new CHARACTER.Player();
    this.alignment         = null;
    this.photo             = null;
    this.level             = null;
    this.point_heroism     = HEROISM.start;
    this.race              = new RACES.Race();
    this.archetype         = new ARCHETYPES.Archetype();
    this.free_rule         = false;
    this.free_name         = "";
    this.historic          = new HISTORICS.Historic();
    this.health            = new CHARACTER.Health();
    this.class             = new CLASSES.CharacterClasses();
    this.characteristics   = new CHARACTERISTICS.Characteristics();
    this.levels_history    = new CHARACTER.LevelsHistory();
    this.ancestry_history  = new CHARACTER.AncestryHistory();
    this.archetype_history = new CHARACTER.ArchetypeHistory();
    this.free_history      = new CHARACTER.ArchetypeHistory( true );
    this.historic_history  = new CHARACTER.HistoricHistory();
    this.adjustments       = new CHARACTER.Adjustments();
    this.effects           = new CHARACTER.Effects();
    this.notes             = new CHARACTER.Notes();
    this.loot              = new CHARACTER.Loots();
    this.stuffs            = new CHARACTER.Stuffs();
    this.coins             = new CHARACTER.Coins();
    this.spells            = new CHARACTER.Spells();
    this.cantrips          = new CHARACTER.Cantrips();
    this.spell_slots       = new CHARACTER.SpellSlots();
    this.daily_preparation = new CHARACTER.DailyPreparation();
    this.gifts             = new CHARACTER.Gifts();
    this.masteries         = new CHARACTER.Masteries();
    this.combat            = new CHARACTER.Combat();
    // Règle des primes d'attribut des paliers de niveau (colonnes
    // Niv5/10/15/20) : standard (4 primes aux niveaux 5/10/15/20) ou
    // alternative (1 prime à chaque niveau 2,3,4,5,7,8,9,10,...)
    this.boost_rule        = CHARACTERISTICS.BOOST_RULE.STANDARD;
    this.dream_mode        = false;
    this.dream_access      = false;
    this.children          = new OBJECT.InterfaceContainer();
    this.children.add( this.player );
    this.children.add( this.name_object );
    this.children.add( this.race );
    this.children.add( this.archetype );
    this.children.add( this.historic );
    this.children.add( this.class );
    this.children.add( this.characteristics );
    this.children.add( this.levels_history );
    this.children.add( this.ancestry_history );
    this.children.add( this.archetype_history );
    this.children.add( this.free_history );
    this.children.add( this.historic_history );
    this.children.add( this.adjustments );
    this.children.add( this.effects );
    this.children.add( this.notes );
    this.children.add( this.loot );
    this.children.add( this.stuffs );
    this.children.add( this.coins );
    this.children.add( this.spells );
    this.children.add( this.cantrips );

    this.children.add( this.daily_preparation );
};
CHARACTER.Current.prototype = {
    init: function ( uuid ) {
        this.initWithData( uuid || SERVICE.STRING.buildUUID(), uuid ? SERVICE.DATA.loadDataByUUID( uuid ) : null );
    },
    // Boot from data already in hand (Firestore fetch) instead of eval-ing
    // a local save script
    initWithData: function ( uuid, data ) {
        this.uuid = uuid || SERVICE.STRING.buildUUID();
        // Notes communes relues depuis Firestore (jamais dans le save)
        this.shared_notes = [];
        this.addParamForEvents( "param__current_character__uuid", this.uuid );
        if ( data ) {
            this.updateData( data );
        }
        // Le fond de feuille suit le rêve actif (data lu par le CSS), y
        // compris quand le save ne porte pas la clé
        document.body.dataset.dreamActive = this.dream_mode ? "1" : "0";
        // House rule : every character owns a potion belt (granted at
        // creation, added on load when absent)
        this.stuffs.ensureBeltPouch();
        this.stuffs.pushBulkCounters( this );
        this.doActionAfter( "event__data_loaded__done", { "param__current_character__object": this } );
    },
    // Firestore does not preserve the save field order : the in-case syncs
    // may run before the characteristics (the additional skills/languages
    // counts read the Intelligence modifier) or the race are loaded. The
    // sync is idempotent : one final pass once EVERY key is set, whatever
    // the order, lands the right line count
    updateData: function ( data ) {
        CHARACTER.ComponentInterface.prototype.updateData.call( this, data );
        if ( data ) {
            // param__level_up__final_load : synchro FINALE, une fois toutes les
            // cles posees — seule elle consomme le staging level_skill des
            // entrees (les synchros intermediaires, ordre Firestore, peuvent
            // tourner avant les caracteristiques et reconstruire les lignes
            // avec un mauvais mod INT : le staging leur reste applique)
            let _final_params = { "param__current_character__object": this, "param__level_up__final_load": true };
            this.levels_history.doActionAfter( "event__level_up__sync_lines", _final_params );
            this.ancestry_history.doActionAfter( "event__level_up__sync_lines", _final_params );
            this.archetype_history.doActionAfter( "event__level_up__sync_lines", _final_params );
            this.free_history.doActionAfter( "event__level_up__sync_lines", _final_params );
            this.historic_history.doActionAfter( "event__level_up__sync_lines", _final_params );
            // Firestore ne preserve pas l'ordre des champs : si les
            // caracteristiques ont ete relues avant leur source (race, classe,
            // historique), les poses EDITED du save ont eu lieu sur des pools
            // vides — on rejoue leur consommation une fois tout pose (les
            // pools etant bornes a 0, c'est idempotent dans l'ordre normal)
            this.characteristics.doActionAfter( "event__replay_saved_bonuses", {} );
            // Les pools de primes des paliers Niv5/10/15/20 se distribuent
            // selon le niveau relu — APRÈS le replay des poses (la synchro
            // recalcule le restant des cellules EDITED depuis zéro)
            this._syncLevelBoostPools();
            // Le max PV dépend aussi des effets activables (cle "effects") :
            // recalculé ici, il est indépendant de l'ordre des champs
            this.computeTotalLife();
        }
    },
    //********************************************  EVENT LISTENER  **************************************************//
    doActionAfter: function ( event_name, params ) {
        switch ( event_name ) {
            case "event__property_popup__open":
                this.getObjectByKey( params[ "property_name" ] ).doActionAfter( event_name, params );
                break;
            case "event__has_change__input":
                this.setData( params[ "property_name" ], params[ MANAGER.EVENT_MANAGER_V2.PARAM.EVENT ].target.value );
                break;
            case "event__form__element_changed":
                params[ "param__current_character__object" ] = this;
                params[ "param__characteristics__object" ]   = this.getCharacteristics();
                this.getObjectByKey( params[ "param__property" ] ).doActionAfter( event_name, params );
                // La classe posée/retirée change le niveau : les jetons de
                // primes des paliers suivent (PAS de broadcast fenêtres ici :
                // le case tourne aussi au chargement, état partiel)
                this._syncLevelBoostPools();
                this.levels_history.buildSkills();
                this.levels_history.doActionAfter( "event__level_up__sync_lines", { "param__current_character__object": this } );
                this.ancestry_history.doActionAfter( "event__level_up__sync_lines", { "param__current_character__object": this } );
                this.archetype_history.doActionAfter( "event__level_up__sync_lines", { "param__current_character__object": this } );
                this.free_history.doActionAfter( "event__level_up__sync_lines", { "param__current_character__object": this } );
                this.windows.doActionAfterContentChildren( event_name, params );
                break;
            case "event__level_up__take_level":
                params[ "param__level_name" ]                = this.getLevelHistory().getNextLevelName();
                params[ "param__current_character__object" ] = this;
                this.class.getContentByUUID( params[ "param__class_name" ] ).doActionAfter( event_name, params );
                let _new_entry = this.getLevelHistory().add( new CHARACTER.LevelHistory( params[ "param__level_name" ] ) );
                _new_entry.setData( "class_name", params[ "param__class_name" ] );
                _new_entry.setData( "life_class", CLASSES.getDataByName( params[ "param__class_name" ] ).life_point_by_level );
                this.computeTotalLife();
                this._broadcastHealthMaxChanged();
                this.class.updateHtmlData();
                this.levels_history.buildSkills();
                this.levels_history.doActionAfter( "event__level_up__sync_lines", { "param__current_character__object": this } );
                this.ancestry_history.doActionAfter( "event__level_up__sync_lines", { "param__current_character__object": this } );
                this.archetype_history.doActionAfter( "event__level_up__sync_lines", { "param__current_character__object": this } );
                this.free_history.doActionAfter( "event__level_up__sync_lines", { "param__current_character__object": this } );
                // Le niveau change : les jetons de primes du bloc correspondant
                // suivent (règle standard ou alternative), et les ajustements
                // filtrés par niveau aussi
                this._syncLevelBoostPools();
                this.windows.doActionAfterContentChildren( "event__adjustments__changed", { "param__current_character__object": this } );
                break;
            case "event__level_up__remove_level":
                params[ "param__current_character__object" ] = this;
                let _removed_class = this.class.getContentByUUID( params[ "param__class_name" ] );
                if ( !_removed_class ) {
                    break;
                }
                let _removed_entry_name = null;
                for ( let i = this.getLevelHistory().getSize() - 1; i >= 0; i-- ) {
                    if ( this.getLevelHistory().getContent( i ).getClassName() === _removed_class.getName() ) {
                        _removed_entry_name = this.getLevelHistory().getContent( i ).getUUID();
                        break;
                    }
                }
                if ( _removed_entry_name === null ) {
                    break;
                }
                // The lines die with their entry: their counters stop contributing before the removal
                this.getLevelHistory().getContentByUUID( _removed_entry_name ).doActionAfter( event_name, params );
                this.getLevelHistory().removeContent( _removed_entry_name, null, true );
                _removed_class.doActionAfter( event_name, params );
                if ( _removed_class.getLevel() === 0 ) {
                    this.class.removeContent( _removed_class.getName(), null, true );
                    document.body.dataset.isClassSet = this.class.isEmpty() ? 0 : 1;
                    this.getCharacteristics().doActionAfter( "event__reset_characteristics_bonuses", { "param__is_for": CLASSES.key_element } );
                    this.getCharacteristics().doActionAfter( "event__set_object_bonuses", { "param__current__object": this.class.getBonusesData(), "param__is_for": CLASSES.key_element } );
                }
                this.computeTotalLife();
                this._broadcastHealthMaxChanged();
                this.class.updateHtmlData();
                this.levels_history.doActionAfter( "event__level_up__sync_lines", { "param__current_character__object": this } );
                this.ancestry_history.doActionAfter( "event__level_up__sync_lines", { "param__current_character__object": this } );
                this.archetype_history.doActionAfter( "event__level_up__sync_lines", { "param__current_character__object": this } );
                this.free_history.doActionAfter( "event__level_up__sync_lines", { "param__current_character__object": this } );
                this._syncLevelBoostPools();
                this.windows.doActionAfterContentChildren( "event__adjustments__changed", { "param__current_character__object": this } );
                break;
            case "event__level__toggle":
                params[ "param__current_character__object" ] = this;
                let _level_entry = this.getLevelHistory().getContentByUUID( params[ "param__level_name" ] );
                if ( _level_entry ) {
                    _level_entry.setEnabled( !_level_entry.isEnabled() );
                    this.computeTotalLife();
                    this._broadcastHealthMaxChanged();
                    this.windows.doActionAfterContentChildren( event_name, params );
                    this.windows.doActionAfterContentChildren( "event__adjustments__changed", { "param__current_character__object": this } );
                }
                break;
            case "event__level_up__select_boost_rule":
                this.setData( "boost_rule", params[ "param__boost_rule" ] );
                this._syncLevelBoostPools();
                this.windows.doActionAfterContentChildren( "event__boost_rule__changed", { "param__current_character__object": this } );
                break;
            case "event__free_archetype__toggle_rule":
                this.setData( "free_archetype_rule", !!params[ "param__free_archetype__active" ] );
                this.free_history.doActionAfter( "event__level_up__sync_lines", { "param__current_character__object": this } );
                this.windows.doActionAfterContentChildren( "event__free_archetype__changed", { "param__current_character__object": this } );
                break;
            // « Accès au monde onirique » (Ajustements) : débloque le bouton
            // « Rêve » de l'Aventure ; décocher pendant un rêve termine le rêve
            case "event__dream_access__toggle": {
                let _activate = !!params[ "param__dream_access__active" ];
                this.setData( "dream_access", _activate );
                if ( !_activate && this.dream_mode ) {
                    this.setData( "dream_mode", false );
                    let _result = this.endDream();
                    this.windows.doActionAfterContentChildren( "event__stuff__end_dream", _result );
                }
                this.windows.doActionAfterContentChildren( "event__dream_mode__changed", { "param__current_character__object": this } );
                break;
            }
            // Bouton « 🌙 Rêve » de la bande PV de l'Aventure : entre dans le
            // rêve, ou en sort (Fin du rêve : conversion des non magiques)
            case "event__dream__toggle": {
                let _activate = !!params[ "param__dream__active" ];
                this.setData( "dream_mode", _activate );
                if ( !_activate ) {
                    let _result = this.endDream();
                    this.windows.doActionAfterContentChildren( "event__stuff__end_dream", _result );
                }
                this.windows.doActionAfterContentChildren( "event__dream_mode__changed", { "param__current_character__object": this } );
                break;
            }
            case "event__level_up__toggle_skill":
            case "event__level_up__select_choice":
                this.levels_history.doActionAfter( event_name, params );
                this.ancestry_history.doActionAfter( event_name, params );
                this.archetype_history.doActionAfter( event_name, params );
                this.free_history.doActionAfter( event_name, params );
                this.historic_history.doActionAfter( event_name, params );
                // The validation may move the skill ranks: the feat options
                // depend on them
                this.levels_history.doActionAfter( "event__level_up__sync_lines", { "param__current_character__object": this } );
                this.ancestry_history.doActionAfter( "event__level_up__sync_lines", { "param__current_character__object": this } );
                // The historic linked feats follow the chosen skill
                this.historic_history.doActionAfter( "event__level_up__sync_lines", { "param__current_character__object": this } );
                // The validation may pose a feat « HP per level » (Robustesse
                // ...) : the max HP moves with the active feats
                this.computeTotalLife();
                this._broadcastHealthMaxChanged();
                break;
            // The type of a qualified skill validates its line alone : the
            // feat options do not move with it (the base rank never moves)
            case "event__level_up__toggle_qualifier_selector":
            case "event__level_up__qualifier_filter_enter":
            case "event__level_up__lore_filter_enter":
            case "event__level_up__select_qualifier":
                this.levels_history.doActionAfter( event_name, params );
                this.historic_history.doActionAfter( event_name, params );
                break;
            case "event__level_up__toggle_selector":
                this.levels_history.doActionAfter( event_name, params );
                this.ancestry_history.doActionAfter( event_name, params );
                this.archetype_history.doActionAfter( event_name, params );
                this.free_history.doActionAfter( event_name, params );
                this.historic_history.doActionAfter( event_name, params );
                break;
            // The « + » of a library card poses the archetype of the
            // CHARACTER (user decision: one field, visible from the start),
            // its second click empties it (the Aucun of the old popup): the
            // value follows in place on the field of the Général, the
            // sections of the Progression resynchronize
            case "event__archetype__select": {
                let _current_value      = this.archetype.getValue();
                let _selected_archetype = params[ "param__archetype__name" ] === _current_value ? "" : params[ "param__archetype__name" ];
                this.archetype.setValue( _selected_archetype );
                this.archetype_history.doActionAfter( "event__level_up__sync_lines", { "param__current_character__object": this } );
                break;
            }
            case "event__free_archetype__select": {
                let _selected_archetype = params[ "param__archetype__name" ] === this.free_name ? "" : params[ "param__archetype__name" ];
                this.setData( "free_archetype_name", _selected_archetype );
                this.free_history.doActionAfter( "event__level_up__sync_lines", { "param__current_character__object": this } );
                this.windows.doActionAfterContentChildren( "event__free_archetype__changed", { "param__current_character__object": this } );
                break;
            }
            // The « + » of a library card poses the historic of the
            // CHARACTER, its second click empties it : the value follows in
            // place on the field of the Général, and the characteristic
            // grid distributes its bonus (displayed and placed on its own
            // column, the Ajustements detour of the v1 does not come back)
            case "event__historic__select": {
                let _selected_historic = params[ "param__historic__name" ] === this.historic.getValue() ? "" : params[ "param__historic__name" ];
                this.historic.setValue( _selected_historic );
                this.characteristics.doActionAfter( "event__reset_characteristics_bonuses", { "param__is_for": HISTORICS.key_element } );
                if ( this.historic.characteristics_bonus ) {
                    this.characteristics.doActionAfter( "event__set_object_bonuses", { "param__current__object": this.historic, "param__is_for": HISTORICS.key_element } );
                }
                else {
                    this.characteristics.doActionAfter( "event__reset_object_bonuses", { "param__is_for": HISTORICS.key_element } );
                }
                // The historic grants (qualified skills, skill feat) get their
                // Progression section materialized / wiped
                this.historic_history.doActionAfter( "event__level_up__sync_lines", { "param__current_character__object": this } );
                break;
            }
            case "event__adjustment__add":
            case "event__adjustment__remove":
            case "event__adjustment__edit_level":
                this.adjustments.doActionAfter( event_name, params );
                // La grille des caractéristiques consomme les boosts de
                // l'onglet : sa colonne Autre et la valeur finale suivent
                this.characteristics.doActionAfter( "event__adjustments__changed", { "param__current_character__object": this } );
                // Un boost de Force change l'encombrement max, un boost de
                // Constitution change les PV : recalcul avant le broadcast
                this.stuffs.pushBulkCounters( this );
                this.computeTotalLife();
                this._broadcastHealthMaxChanged();
                // The displays consuming the adjustments refresh with the entry
                this.windows.doActionAfterContentChildren( event_name, params );
                break;
            // The explanation lives on its entry: nothing to redraw, the
            // input of the entry follows in place and keeps its focus
            case "event__adjustment__edit_explanation":
                this.adjustments.doActionAfter( event_name, params );
                break;
            // Les effets activables atterrissent sur leur domaine, le total
            // PV est recalculé AVANT le broadcast (un effet sur les PV max
            // change le max), les fenêtres suivent sur l'état frais
            case "event__effect__add":
            case "event__effect__remove":
            case "event__effect__toggle":
            case "event__effect__edit":
                this.effects.doActionAfter( event_name, params );
                this.computeTotalLife();
                this._broadcastHealthMaxChanged();
                this.windows.doActionAfterContentChildren( event_name, params );
                break;
            // Les notes atterrissent sur leur domaine, puis les fenêtres se
            // rafraîchissent sur l'état frais
            case "event__note__add":
            case "event__note__remove":
            case "event__note__edit":
            case "event__note__transfer":
            case "event__note__move":
                this.notes.doActionAfter( event_name, params );
                this.windows.doActionAfterContentChildren( event_name, params );
                break;
            // Le bouton 🔄 de l'onglet Notes : lecture async, la fenêtre est
            // prévenue par event__notes__reloaded une fois les notes posées
            case "event__notes__reload_remote":
                this._reloadRemoteNotes();
                break;
            // Notes COMMUNES (sous-onglet « Communes » de l'onglet Notes) :
            // rechargement + ajout/édition/suppression via Firestore, scoping
            // au(x) groupe(s) du personnage (admin_groups)
            case "event__shared_notes__reload":
                this._reloadSharedNotes();
                break;
            case "event__shared_note__add":
                this._addSharedNote( params );
                break;
            case "event__shared_note__edit":
                this._editSharedNote( params );
                break;
            case "event__shared_note__remove":
                this._removeSharedNote( params );
                break;
            // Le loot reçu (PNJ à fouiller) : chaque ligne se ramasse par son
            // bouton « Tout » / un raccourci (qty choisie). En groupe la prise passe par
            // le claim serveur (collection loot_claims, transaction) : premier
            // arrivé premier servi, « déjà pris par xxx » sinon. Hors ligne =
            // prise locale directe. Garde-fou d'encombrement AVANT le claim.
            // Le personnage orchestre, les fenêtres suivent sur event__loot__taken
            case "event__loot__take_line": {
                let entry = this.loot.getContentByUUID( params[ "param__loot__uuid" ] );
                if ( !entry ) {
                    return;
                }
                let line_key     = params[ "param__loot__line" ];
                let qty          = parseInt( params[ "param__loot__qty" ], 10 ) || 0;
                let coins_amount = null;
                if ( line_key === "coins" ) {
                    let remaining_coins = entry.getCoins();
                    coins_amount        = {};
                    for ( let c = 0, _size_c = LOOT.COIN_KEYS.length; c < _size_c; c++ ) {
                        let coin_key = LOOT.COIN_KEYS[ c ];
                        coins_amount[ coin_key ] = Math.min( parseInt( ( params[ "param__loot__coins" ] || {} )[ coin_key ], 10 ) || 0, remaining_coins[ coin_key ] );
                    }
                }
                else {
                    let line = entry.getLine( parseInt( line_key, 10 ) );
                    if ( !line ) {
                        return;
                    }
                    // Un objet transféré (donné par un autre perso) se prend
                    // ENTIER : pas de prise partielle sur une ligne "stuff"
                    if ( entry.getLineStuff( parseInt( line_key, 10 ) ) ) {
                        qty = line.qty;
                    }
                    qty = Math.min( qty, line.qty );
                    if ( qty <= 0 ) {
                        return;
                    }
                    let needed_bulk  = this.loot.getTakeBulk( line.item, qty );
                    let bulk_max     = this.stuffs.getBulkMax( this );
                    let bulk_current = this.stuffs.getBulkTotal( STUFF.CARRIED_LOCATIONS );
                    if ( bulk_current + needed_bulk > bulk_max ) {
                        params[ "param__loot__error" ] = "Trop lourd : encombrement " + bulk_current + " + " + needed_bulk + " > " + bulk_max + " — laissez quelque chose.";
                        this.windows.doActionAfterContentChildren( "event__loot__taken", params );
                        return;
                    }
                }
                let self             = this;
                let apply_and_notify = function () {
                    self._applyLootTake( entry, line_key, qty, coins_amount );
                    if ( line_key === "coins" ) {
                        params[ "param__loot__success" ] = "Pris : " + LOOT.formatCoinsMap( coins_amount ) + LOOT.TO_PURSE;
                    }
                    else {
                        let line = entry.getLine( parseInt( line_key, 10 ) );
                        params[ "param__loot__success" ] = "Pris : " + qty + "× " + ( line ? line.item : "" ) + LOOT.TO_BACKPACK;
                    }
                    self.windows.doActionAfterContentChildren( "event__loot__taken", params );
                    // Auto-save 1 minute après la DERNIÈRE prise (décision
                    // utilisateur 2026-12-25) : le contrôleur possède le
                    // timer, le push silencieux et le toast
                    CONTROLLER.Character.scheduleLootAutoSave();
                };
                if ( REMOTE.Save.isConfigured() ) {
                    let totals = LOOT.buildClaimsDoc( entry ).totals;
                    REMOTE.Save.claimLootLine( entry.getUUID(), line_key, qty, coins_amount, totals, this.getNameObject().getValue() || this.uuid ).then( function ( res ) {
                        // La transaction renvoie le doc de claims à jour (même en cas de
                        // refus) : on le pose sur l'entrée pour que la ligne parte
                        // tout de suite (« pris par … »), sans attendre le 🔄
                        if ( res && res.claims_doc ) {
                            entry.setClaims( res.claims_doc );
                        }
                        if ( res && res.ok ) {
                            apply_and_notify();
                            return;
                        }
                        let by    = res && res.by && res.by.length ? res.by.join( ", " ) : "";
                        let error = res && res.error ? LOOT.CLAIM_ERROR
                            : LOOT.ALREADY_TAKEN + ( by ? " par " + by : "" ) + ( res && res.remaining > 0 ? LOOT.REMAINING_SUFFIX + res.remaining + LOOT.RESTANT : "" );
                        params[ "param__loot__error" ] = error;
                        self.windows.doActionAfterContentChildren( "event__loot__taken", params );
                    } );
                    return;
                }
                apply_and_notify();
                return;
            }
            // « Tout nettoyer » : les loots reçus sont retirés localement ET
            // poussés tout de suite (sinon le prochain 🔄 les remettrait)
            case "event__loot__clean": {
                this.loot.removeAllLoot();
                this.windows.doActionAfterContentChildren( "event__loot__cleaned", params );
                if ( REMOTE.Save.isConfigured() ) {
                    REMOTE.Save.push( this.uuid, this.getDataToSave(), this.getNameObject().getValue() );
                }
                return;
            }
            // Le 🔄 de la section loot : relit save.loot + les claims distants
            case "event__loot__reload_remote":
                this._reloadRemoteLoot();
                return;
            case "event__loot__fetch_claims":
                this._fetchLootClaims();
                return;
            case "event__loot__reloaded":
                this.windows.doActionAfterContentChildren( event_name, params );
                return;
            // « À identifier » : atteinte seulement par le raccourci MJ (owner
            // SANS compétence d'identification qualifiée — sinon le contrôleur
            // ouvre la popup) : révélation directe par le propriétaire
            case "event__stuff__identify": {
                let stuff = this.stuffs.getStuffByAddress( params[ "param__stuff__kind" ], params[ "param__stuff__value" ], params[ "param__stuff__serial" ] );
                if ( !stuff || !stuff.isUnidentified() ) {
                    return;
                }
                let self   = this;
                let notify = function ( status ) {
                    self.windows.doActionAfterContentChildren( "event__stuff__identified", {
                        "param__stuff__kind"  : stuff.getKind(),
                        "param__stuff__value" : stuff.value,
                        "param__stuff__status": status
                    } );
                };
                REMOTE.Save.fetchDoc( this.uuid ).then( function ( doc ) {
                    let user = REMOTE.Save.user;
                    if ( doc && user && doc.owner === user.uid ) {
                        stuff.setData( "unidentified", false );
                        self.stuffs.pushBulkCounters( self );
                        if ( REMOTE.Save.isConfigured() ) {
                            REMOTE.Save.push( self.uuid, self.getDataToSave(), self.getNameObject().getValue() );
                        }
                        notify( "revealed" );
                    }
                    else {
                        notify( "denied" );
                    }
                } );
                return;
            }
            // « Identifier une magie » (PF2) : la popup a validé une compétence
            // (selon la tradition). Si le personnage est au moins qualifié
            // (rang Q ou plus), la demande part au MJ avec tradition +
            // compétence + rang, sans jet ; la révélation passe TOUJOURS par la
            // validation admin (identify_requests), même en owner
            case "event__stuff__identify_commit": {
                let stuff = this.stuffs.getStuffByAddress( params[ "param__stuff__kind" ], params[ "param__stuff__value" ], params[ "param__stuff__serial" ] );
                if ( !stuff || !stuff.isUnidentified() ) {
                    return;
                }
                let info = this.getIdentifyInfo( params[ "param__tradition__key" ] );
                let self = this;
                let notify = function ( status, extra ) {
                    self.windows.doActionAfterContentChildren( "event__stuff__identified", {
                        "param__stuff__kind"    : stuff.getKind(),
                        "param__stuff__value"   : stuff.value,
                        "param__stuff__status"  : status,
                        "param__stuff__skill"   : extra || ""
                    } );
                };
                if ( !info || !MASTERY.isTrainedOrMore( info.rank ) ) {
                    notify( "untrained", info ? info.skill_label : "" );
                    return;
                }
                // La demande part : l'objet passe « en attente de réponse MJ »
                // (puce « Identification » + 🔄) — persisté dans le save poussé
                // juste après ; l'admin clear le flag à sa réponse
                stuff.setData( "identify_pending", true );
                if ( REMOTE.Save.isConfigured() ) {
                    REMOTE.Save.whenAuth().then( function ( user ) {
                        // Le save part AVANT la demande (chaîné) : l'admin relit
                        // save.stuffs pour révéler l'objet — il doit y figurer
                        // même sans 💾 manuel (la prise de loot ne pousse pas)
                        REMOTE.Save.push( self.uuid, self.getDataToSave(), self.getNameObject().getValue() ).then( function () {
                            return REMOTE.Save.createIdentifyRequest( self.uuid, self.getNameObject().getValue(), stuff.getUUID(), stuff.getDisplayName(), user, info );
                        } ).then( function ( ok ) {
                            notify( ok ? "sent" : "error", info.skill_label );
                        } );
                    } );
                }
                else {
                    notify( "error" );
                }
                return;
            }
            // Le 🔄 de la puce « Identification » (demande en attente) :
            // relit le doc distant (même canal que le 🔄 global des notes)
            case "event__stuff__identify_refresh":
                this._reloadRemoteNotes();
                return;
            case "event__stuff__add":
            case "event__stuff__remove":

            case "event__stuff__equip":
                // En rêve, un objet gagné part au sac à dos MARQUÉ onirique
                // (flag dream_origin) — plus de redirection vers le Vestibule
                if ( event_name === "event__stuff__add" && this.isDreamModeActive() ) {
                    params = Object.assign( {}, params, { "param__stuff__dream_origin": true } );
                }
                this.stuffs.doActionAfter( event_name, params );
                this.stuffs.pushBulkCounters( this );
                // The inventory refreshes with its entries
                this.windows.doActionAfterContentChildren( event_name, params );
                break;

            // « Donner à… » : transfert DIRECT vers un autre personnage —
            // l'entrée est poussée telle quelle dans le save.stuffs du
            // destinataire (règle Firestore owner/membre/admin), puis retirée
            // localement et le save local re-pushé ; le retour part aux
            // fenêtres (event__stuff__transferred)
            case "event__stuff__transfer": {
                let stuff = this.stuffs.getStuffByAddress( params[ "param__stuff__kind" ], params[ "param__stuff__value" ], params[ "param__stuff__serial" ] );
                if ( !stuff ) {
                    return;
                }
                let self   = this;
                let notify = function ( ok, error, to_name ) {
                    self.windows.doActionAfterContentChildren( "event__stuff__transferred", {
                        "param__stuff__value"     : stuff.value,
                        "param__transfer__ok"     : ok ? "1" : "0",
                        "param__transfer__error"  : error || "",
                        "param__transfer__to_name": to_name || ""
                    } );
                };
                // Un objet dont l'identification est en cours (demande envoyée
                // au MJ, en attente de réponse) ne se donne pas
                if ( stuff.isIdentifyPending() ) {
                    notify( false, "pending", params[ "param__stuff__to_name" ] || params[ "param__stuff__to_uuid" ] || "" );
                    return;
                }
                REMOTE.Save.transferStuffTo( params[ "param__stuff__to_uuid" ], stuff.getDataToSave(), this.getNameObject().getValue() ).then( function ( result ) {
                    let _name = result && result.name ? result.name : ( params[ "param__stuff__to_name" ] || params[ "param__stuff__to_uuid" ] );
                    if ( result && result.ok ) {
                        // Le nom résolu du destinataire ride the remove : the
                        // journal records the gift (« Donné à … »), not a plain
                        // removal
                        self.stuffs.doActionAfter( "event__stuff__remove", Object.assign( {}, params, { "param__stuff__to_name": _name } ) );
                        self.stuffs.pushBulkCounters( self );
                        if ( REMOTE.Save.isConfigured() ) {
                            REMOTE.Save.push( self.uuid, self.getDataToSave(), self.getNameObject().getValue() );
                        }
                        notify( true, "", _name );
                    }
                    else {
                        notify( false, result && result.error ? result.error : "error", _name );
                    }
                } );
                return;
            }

            case "event__spell__add":
            case "event__spell__add_many":
            case "event__spell__remove":
                this.spells.doActionAfter( event_name, params );
                // The spellbook refreshes with its entries
                this.windows.doActionAfterContentChildren( event_name, params );
                break;
            // Le choix des tours de magie actifs (max = emplacements tours de
            // magie de la grille de classe) atterrit sur son domaine, puis
            // les fenêtres suivent sur l'état frais
            case "event__cantrip__toggle":
                params[ "param__cantrip__max" ] = this.cantrips.getMax( this );
                this.cantrips.doActionAfter( event_name, params );
                this.windows.doActionAfterContentChildren( event_name, params );
                break;
            // The location, the place, the comment and the quantity live
            // on their entry : the window routes and follows its display
            // in place
            case "event__stuff__set_location":
            case "event__stuff__edit_place":
            case "event__stuff__edit_comment":
            case "event__stuff__edit_characteristics":
            case "event__stuff__edit_quantity":
                this.stuffs.doActionAfter( event_name, params );
                this.stuffs.pushBulkCounters( this );
                break;
            // The body slot and the current HP live on their entry : the
            // controller routes them here FIRST (like add/remove), the
            // domain lands, then the windows broadcast refreshes with
            // the fresh state (the Combat schema reads the new slot/HP)
            case "event__stuff__set_slot":
            case "event__stuff__edit_current_hp":
                this.stuffs.doActionAfter( event_name, params );
                this.windows.doActionAfterContentChildren( event_name, params );
                break;
            // The wallet (coins) lands on its domain, then the windows
            // refresh with the fresh state
            case "event__coins__operation":
                if ( this.isDreamModeActive() && params[ "param__coins__from" ] === STUFF.COIN_OPERATION_OUTSIDE.key && params[ "param__coins__to" ] !== STUFF.COIN_OPERATION_OUTSIDE.key ) {
                    params = Object.assign( {}, params, { "param__coins__to": STUFF.DREAM_LOCATION } );
                }
                this.coins.doActionAfter( event_name, params );
                this.windows.doActionAfterContentChildren( event_name, params );
                break;
            case "event__coins_journal__remove_entry":
                this.coins.doActionAfter( event_name, params );
                this.windows.doActionAfterContentChildren( event_name, params );
                break;
            case "event__stuffs_journal__remove_entry":
                this.stuffs.doActionAfter( event_name, params );
                this.windows.doActionAfterContentChildren( event_name, params );
                break;
            case "event__spell__edit_comment":
                this.spells.doActionAfter( event_name, params );
                break;

            // La préparation journalière des sorts atterrit sur son domaine,
            // puis les fenêtres se rafraîchissent sur l'état frais
            case "event__daily_spell__select_choice":

            case "event__daily_spell__toggle_spent":

            case "event__daily_spell__long_rest":

            case "event__daily_spell__new_day":

                this.daily_preparation.doActionAfter( event_name, params );

                this.windows.doActionAfterContentChildren( event_name, params );

                break;

            // Repos long (bouton de la bande PV de l'onglet Aventure) : AUCUN
            // effet n'est appliqué ici — chaque événement part en
            // notification-action (onglet Notifications) et ne produit son
            // effet qu'au clic sur ✓ (acceptation une à une ; ✕ = refus)
            case "event__rest__long": {
                let _pv_before    = this.health.getCurrentHP();
                let _pv_max       = this.health.getMaxHP();
                let _pv_gain      = Math.max( 0, _pv_max - _pv_before );
                let _temp_before  = this.health.getTempHP();
                let _spent_before = this.daily_preparation.getSpentCountTotal();

                // Les notifications partent AVANT le broadcast : la fenêtre se
                // rafraîchit sur l'état frais (notes système comprises)
                let _now    = new Date();
                let _time   = ( "0" + _now.getHours() ).slice( -2 ) + ":" + ( "0" + _now.getMinutes() ).slice( -2 );
                let _prefix = "Repos long " + _time + " — ";
                let _events = 0;
                if ( _pv_gain > 0 ) {
                    this.notes.addSystemNote( NOTES.REST_PV_GAIN_TITLE, _prefix + "+" + _pv_gain + " PV (" + _pv_before + " → " + _pv_max + ")", { "kind": "rest_pv_max" } );
                    _events++;
                }
                if ( _temp_before > 0 ) {
                    this.notes.addSystemNote( NOTES.REST_TEMP_LOST_TITLE, _prefix + "−" + _temp_before + " PV temporaires retombés à 0", { "kind": "rest_temp_zero" } );
                    _events++;
                }
                if ( _spent_before > 0 ) {
                    this.notes.addSystemNote( NOTES.REST_SPELLS_RELIT_TITLE, _prefix + _spent_before + " emplacement" + ( _spent_before > 1 ? "s" : "" ) + " de sort réallumé" + ( _spent_before > 1 ? "s" : "" ) + ", préparation conservée", { "kind": "rest_spells_relit" } );
                    _events++;
                }
                if ( !_events ) {
                    // Rien à récupérer : une seule note générique (sans action)
                    this.notes.addSystemNote( NOTES.LONG_REST_TITLE, "Effectué à " + _time + " — " + NOTES.LONG_REST_TEXT );
                }

                this.windows.doActionAfterContentChildren( event_name, params );

                break;
            }
            // Acceptation d'une notification-action (bouton ✓) : l'effet est
            // appliqué UNE FOIS, puis la notification quitte le domaine (et le
            // badge de non traitées redescend)
            case "event__notification__accept": {
                let note = this.notes.getContentByUUID( params[ "param__note__uuid" ] );
                if ( !note ) {
                    return;
                }
                let action = note.getAction();
                if ( action ) {
                    switch ( action.kind ) {
                        case "rest_pv_max":
                            // Le gain est logué dans le journal PV (entrée « soins »,
                            // source « Repos long ») : les PV sont posés ici, l'entrée
                            // ne rejoue rien (log seul)
                            let _pv_gain = this.health.getMaxHP() - this.health.getCurrentHP();
                            this.health.setCurrentHP( this.health.getMaxHP() );
                            if ( _pv_gain > 0 ) {
                                this.health.doActionAfter( "event__health_history__add", {
                                    "param__health_history_entry__data": {
                                        "value" : _pv_gain,
                                        "type"  : "heal",
                                        "source": NOTES.LONG_REST_TITLE
                                    }
                                } );
                            }
                            this.windows.doActionAfterContentChildren( "event__health__current_changed", { "param__current_character__object": this } );
                            break;
                        case "rest_temp_zero":
                            this.health.setTempHP( 0 );
                            this.windows.doActionAfterContentChildren( "event__health__current_changed", { "param__current_character__object": this } );
                            break;
                        case "rest_spells_relit":
                            this.daily_preparation.doActionAfter( "event__daily_spell__long_rest", params );
                            this.windows.doActionAfterContentChildren( "event__daily_spell__long_rest", params );
                            break;
                    }
                }
                this.notes.removeContent( note.getUUID(), null, true );
                this.windows.doActionAfterContentChildren( "event__note__remove", params );
                break;
            }
            // La photo (dataURL) vit sur le personnage, pas dans les
            // children : pose/retrait puis broadcast aux fenetres
            case "event__photo__set":

                this.photo = params[ "param__photo__data" ] || null;

                this.windows.doActionAfterContentChildren( event_name, params );

                break;

            case "event__photo__remove":

                this.photo = null;

                this.windows.doActionAfterContentChildren( event_name, params );

                break;

            case "event__get__rank_contributions":
                this.class.doActionAfterContentChildren( event_name, params );
                this.levels_history.doActionAfterContentChildren( event_name, params );
                this.historic_history.doActionAfterContentChildren( event_name, params );
                this.adjustments.doActionAfter( event_name, params );
                break;
            case "event__get__active_feats":
                this.levels_history.doActionAfterContentChildren( event_name, params );
                this.ancestry_history.doActionAfterContentChildren( event_name, params );
                this.historic_history.doActionAfterContentChildren( event_name, params );
                break;
            case "event__get__deity_choice":
                // The adjustment of kind "deity" is routed LAST : it always
                // overrides the class line of the Progression
                this.levels_history.doActionAfterContentChildren( event_name, params );
                this.adjustments.doActionAfter( event_name, params );
                break;
            case "event__get__slot_contributions":
                this.class.doActionAfterContentChildren( event_name, params );
                this.levels_history.doActionAfterContentChildren( event_name, params );
                break;
            case "event__heroism__more":
            case "event__heroism__less":
                // setData clampe 0..HEROISM.max ; les fenetres suivent sur l'etat frais
                this.setData( "point_heroism", event_name === "event__heroism__more" ? this.point_heroism + 1 : this.point_heroism - 1 );
                this.windows.doActionAfterContentChildren( "event__heroism__changed", { "param__current_character__object": this } );
                break;
            case "event__more_button":
            case "event__less_button":
                if ( params[ "param__characteristics__is" ] ) {
                    this.characteristics.doActionAfter( event_name, params );
                    this.levels_history.doActionAfter( "event__level_up__sync_lines", { "param__current_character__object": this } );
                    // The Intelligence modifier moves the additional
                    // languages count of the ancestry level-1 entry
                    this.ancestry_history.doActionAfter( "event__level_up__sync_lines", { "param__current_character__object": this } );
                    this.archetype_history.doActionAfter( "event__level_up__sync_lines", { "param__current_character__object": this } );
                    // The Strength modifier moves the maximum bulk
                    this.stuffs.pushBulkCounters( this );
                    // The Constitution modifier moves the total life points :
                    // recompute BEFORE the windows broadcast, they read the
                    // fresh state (PV field of the General, band of the Combat,
                    // life line of the Progression)
                    this.computeTotalLife();
                    this._broadcastHealthMaxChanged();
                    // The characteristics grid lives IN the Progression
                    // window : its additional lines (skills N + INT,
                    // languages INT) follow the domain here, but no tab
                    // activation will ever refresh them — the window
                    // rebuilds its sections with the event
                    this.windows.doActionAfterContentChildren( event_name, params );
                    return;
                }
                break;
            case "event__free_bonus_is_zero":
                this.characteristics.doActionAfter( event_name, params );
                break;
            case "event__data_loaded__done":
                this.computeTotalLife();
                break;
            case "event__open_modal__hp_heal":
            case "event__open_modal__hp_temp":
            case "event__open_modal__hp_damage":
                this.health.doActionAfter( event_name, params );
                break;
            case "event__heal_modal__confirm":
            case "event__temp_hp_modal__confirm":
            case "event__damage_modal__confirm":
                this.health.doActionAfter( event_name, params );
                this.windows.doActionAfterContentChildren( event_name, params );
                break;
            // La croix d'une entrée du journal PV la retire du log (le PV
            // courant n'est pas rejoué) : le conteneur se re-rend en place
            case "event__health_history__remove_entry":
                this.health.doActionAfter( event_name, params );
                break;
            case "click_on__window_navigation__done":
                params[ "param__current_character__object" ] = this;
                this.windows.doActionAfter( event_name, params );
                break;
        }
    },
    //********************************************  GETTER SETTER  **************************************************//
    
    getUUID              : function () {
        return this.uuid;
    },
    getSpecificDataToSave: function () {
        return { "uuid": this.uuid };
    },
    addParamForEvents    : function ( key, value ) {
        this.addParamForEventsCommon( key, value );
        this.race.addParamForEvents( key, value );
        this.class.addParamForEvents( key, value );
        this.characteristics.addParamForEvents( key, value );
        this.levels_history.addParamForEvents( key, value );
        this.ancestry_history.addParamForEvents( key, value );
        this.archetype_history.addParamForEvents( key, value );
        this.free_history.addParamForEvents( key, value );
        this.historic_history.addParamForEvents( key, value );
    },
    //********************************************  COMPUTE   **************************************************//
    // Somme des bonus de PV max « par niveau » des dons actifs du personnage
    // (lignes validées de la Progression + dons posés en ajustement), d'après
    // la carte écrite à la main DON.FEAT_HP_PER_LEVEL (Robustesse...) — un don
    // pos plusieurs fois compte une fois (getActiveFeats déduplique)
    getFeatHpPerLevel: function () {
        let names      = {};
        let active     = this.getGifts().getActiveFeats( this );
        for ( let i = 0, _size_i = active.length; i < _size_i; i++ ) {
            names[ active[ i ].name ] = true;
        }
        let manual     = this.getAdjustments().getValuesByKind( "feat", this );
        for ( let j = 0, _size_j = manual.length; j < _size_j; j++ ) {
            names[ manual[ j ] ] = true;
        }
        let per_level  = 0;
        let feats      = [];
        let keys       = Object.keys( names );
        for ( let k = 0, _size_k = keys.length; k < _size_k; k++ ) {
            let bonus  = DON.getFeatHpPerLevel( keys[ k ] );
            if ( bonus > 0 ) {
                per_level += bonus;
                feats.push( keys[ k ] );
            }
        }
        feats.sort( function ( feat_a, feat_b ) { return feat_a.localeCompare( feat_b, "fr" ); } );
        return { "per_level": per_level, "feats": feats };
    },
    // Après un recalcul du max PV, les affichages PV des fenêtres suivent en
    // place (champ PV du Général, bande du Combat, ligne de la Progression)
    _broadcastHealthMaxChanged: function () {
        this.windows.doActionAfterContentChildren( "event__health__max_changed", { "param__current_character__object": this } );
    },
    computeTotalLife: function () {
        let total_life           = 0;
        let life_point_from_cons = this.getCharacteristics().getContentByUUID( CHARACTERISTICS.CON.key );
        let has_active_level     = false;
        let active_level_count   = 0;
        for ( let i = 0, _size_i = this.getLevelHistory().getSize(); i < _size_i; i++ ) {
            let _level = this.getLevelHistory().getContent( i );
            if ( !_level.isEnabled() ) {
                continue;
            }
            has_active_level = true;
            active_level_count++;
            total_life += life_point_from_cons.getModifierValue();
            total_life += _level.life_class;
        }
        // Les PV de depart de l'ascendance ne comptent qu'une fois, au
        // premier niveau du personnage (PF2 : niveau 1 = ascendance + classe + CON)
        if ( has_active_level && this.getRace().isSet() ) {
            total_life += this.getRace().start_life || 0;
        }
        // Les dons « PV par niveau » (Robustesse...) ajoutent X PV max par
        // niveau actif du personnage (PF2 : « votre niveau » = niveaux actifs)
        let hp_feats   = this.getFeatHpPerLevel();
        total_life    += hp_feats.per_level * active_level_count;
        // Les effets activables sur les PV max s'ajoutent au total (un
        // niveau actif est requis, comme le reste du calcul)
        if ( has_active_level ) {
            total_life += this.effects.getActiveBonusByField( "pv_max" ).value;
        }
        this.health.setMaxHP( total_life );
        this.health.applyPendingState();
    },
    //********************************************  SAVE  **************************************************//
    // Le domaine PV ne vit pas dans les children (aucun rendu au General,
    // aucune diffusion d'evenement) : sa cle rejoint le save explicitement
    getDataToSave: function () {
        let to_return = CHARACTER.ComponentInterface.prototype.getDataToSave.call( this );
        to_return = Object.assign( to_return, this.health.getDataToSave() );
        // La photo (dataURL) ne vit pas dans les children : sa cle rejoint le save explicitement, comme health
        to_return[ "photo" ] = this.photo || null;
        // L'alignement aussi est un champ simple du personnage (zone dediee du General)
        to_return[ "alignment" ] = this.alignment || null;
        // Points d'héroïsme (champ simple, édité par −/+ dans l'onglet Aventure)
        to_return[ "point_heroism" ] = this.point_heroism;
        // La règle des primes de paliers (standard / alternative)
        to_return[ "boost_rule" ]          = this.boost_rule;
        to_return[ "free_archetype_rule" ] = this.free_rule;
        to_return[ "free_archetype_name" ] = this.free_name;
        to_return[ "dream_mode" ]          = this.dream_mode;
        to_return[ "dream_access" ]        = this.dream_access;
        return to_return;
    },
    //********************************************  UPDATE DATA   **************************************************//
    setData: function ( key, value ) {
        switch ( key ) {
            case this.race.getKey():
                this.race.updateData( value );
                this.characteristics.doActionAfter( "event__set_object_bonuses", { "param__current__object": this.getRace(), "param__is_for": RACES.key_element } );
                // Pas de synchro ici : setData ne tourne qu'au chargement, le
                // passage final de updateData materialise les sections une fois
                // TOUTES les cles posees (ordre des champs indifferent)
                break;
            // FOSSILS : the oldest files carry ONE root class object —
            // today's model lives by the classes container. The name is
            // stashed here, the levels_history case builds the class with it
            case "class":
                if ( value && value.name ) {
                    this._fossil_class_name = value.name;
                }
                break;
            case this.archetype.getKey():
                this.archetype.setValue( value && value.value !== undefined ? value.value : value );
                break;
            case this.historic.getKey():
                this.historic.setValue( value && value.value !== undefined ? value.value : value );
                // Un historique vide ne distribute rien : les cellules
                // restent a leur phase de depart (jamais FORBIDDEN, le
                // round-trip du save le verrouille)
                // Chargement : reset du POOL seul, jamais des cellules — si la cle
                // characteristics est arrivee AVANT (ordre Firestore), ses
                // cellules EDITED relues du save sont la source de verite et
                // ne se vident pas (le wipe des cellules reste le geste runtime
                // de event__historic__select)
                this.characteristics.doActionAfter( "event__reset_object_bonuses", { "param__is_for": HISTORICS.key_element } );
                if ( this.historic.characteristics_bonus ) {
                    this.characteristics.doActionAfter( "event__set_object_bonuses", { "param__current__object": this.historic, "param__is_for": HISTORICS.key_element } );
                }
                break;
            case CLASSES.key:
                this.class.updateData( value );
                this.characteristics.doActionAfter( "event__set_object_bonuses", { "param__current__object": this.class.getBonusesData(), "param__is_for": CLASSES.key_element } );
                // The old files carry the archetype INSIDE each class: the
                // field lives on the character today, the relecture moves it
                if ( Array.isArray( value ) ) {
                    for ( let i = 0, _size_i = value.length; i < _size_i; i++ ) {
                        if ( value[ i ] && value[ i ][ ARCHETYPES.key_element ] ) {
                            this.archetype.setValue( value[ i ][ ARCHETYPES.key_element ] );
                            break;
                        }
                    }
                }
                break;
            case CHARACTERISTICS.key:
                this.characteristics.updateData( value );
                break;
            case "uuid":
                break;
            case "boost_rule":
                // La distribution des pools suivra au passage final de
                // updateData (le niveau n'est pas forcément relu à ce stade)
                this.boost_rule = value === CHARACTERISTICS.BOOST_RULE.VARIANT ? CHARACTERISTICS.BOOST_RULE.VARIANT : CHARACTERISTICS.BOOST_RULE.STANDARD;
                break;
            case "free_archetype_rule":
                this.free_rule = !!value;
                break;
            case "free_archetype_name":
                this.free_name = value || "";
                break;
            case "dream_access":
                this.dream_access = !!value;
                break;
            case "dream_mode":
                this.dream_mode = !!value;
                // Un rêve actif suppose l'accès débloqué (vieux saves)
                if ( this.dream_mode ) {
                    this.dream_access = true;
                }
                document.body.dataset.dreamActive = this.dream_mode ? "1" : "0";
                break;
            case "levels_history":
                // FOSSILS : the old entries carry no class_name and numeric
                // level names — the class of the root object (case "class")
                // lands on every entry, the skill lines rebuild by today's
                // model (the old class_capacity/skills arrays stay as they
                // ride, ignored by the entry)
                if ( this._fossil_class_name ) {
                    let _normalized_entries = [];
                    for ( let i = 0, _size_i = value.length; i < _size_i; i++ ) {
                        let _entry_data                = Object.assign( {}, value[ i ] );
                        _entry_data[ "level_name" ]     = "" + value[ i ][ "level_name" ];
                        if ( !_entry_data[ "class_name" ] ) {
                            _entry_data[ "class_name" ] = this._fossil_class_name;
                        }
                        // The lines build in the level_skill case of the
                        // entry : the old entries never carried the key
                        _entry_data[ "level_skill" ]    = value[ i ][ "level_skill" ] || {};
                        _normalized_entries.push( _entry_data );
                    }
                    this.class.updateData( [ { "name": this._fossil_class_name, "level": _normalized_entries.length } ] );
                    this.characteristics.doActionAfter( "event__set_object_bonuses", { "param__current__object": this.class.getBonusesData(), "param__is_for": CLASSES.key_element } );
                    this._fossil_class_name = null;
                    value = _normalized_entries;
                }
                // FOSSILS : the old entries carry the historic INSIDE their
                // skills array — the field lives on the character today,
                // the relecture moves the first found
                let _old_historic = null;
                for ( let i = 0, _size_i = value.length; i < _size_i && !_old_historic; i++ ) {
                    let _old_skills = value[ i ][ "skills" ];
                    if ( !_old_skills ) {
                        continue;
                    }
                    for ( let j = 0, _size_j = _old_skills.length; j < _size_j; j++ ) {
                        if ( _old_skills[ j ] && _old_skills[ j ][ HISTORICS.key_element ] ) {
                            _old_historic = _old_skills[ j ][ HISTORICS.key_element ];
                            break;
                        }
                    }
                }
                if ( _old_historic && !this.historic.getValue() ) {
                    this.historic.setValue( _old_historic );
                }
                // The entries rebuild their lines while loading: the case
                // level_skill of each entry constructs them from the save.
                // Pas de synchro ici : le passage final de updateData sync
                // toutes les histories une fois TOUTES les cles posees (une
                // synchro intermediaire, ordre Firestore, detruirait les
                // entrees d'ascendance/archétype/historique si leur source
                // n'est pas encore chargee, staging compris)
                this.levels_history.updateData( value );
                break;
            case "ancestry_history":
                this.ancestry_history.updateData( value );
                break;
            case "archetype_history":
                this.archetype_history.updateData( value );
                break;
            case "free_archetype_history":
                this.free_history.updateData( value );
                break;
            case "historic_history":
                this.historic_history.updateData( value );
                break;
            case "adjustments":
                this.adjustments.updateData( value );
                this.characteristics.doActionAfter( "event__adjustments__changed", { "param__current_character__object": this } );
                break;
            case "effects":
                this.effects.updateData( value );
                break;
            case "notes":
                this.notes.updateData( value );
                break;
            case "loot":
                this.loot.updateData( value );
                break;
            case "stuffs":
                this.stuffs.updateData( value );
                this.stuffs.pushBulkCounters( this );
                break;
            case "stuffs_journal":
                this.stuffs.setData( "journal", value );
                break;
            case "coins":
                this.coins.updateData( value );
                break;
            case "spells":
                this.spells.updateData( value );
                break;
            case "cantrips":
                this.cantrips.updateData( value );
                break;

            case "daily_preparation":
                this.daily_preparation.updateData( value );
                break;
            case this.player.getKey():
                this.player.setValue( value );
                break;
            case this.name_object.getKey():
                this.name_object.setValue( value );
                break;
            case "body_size":
            case "alignment":
            case "divinity":
                this[ key ] = value;
                this.updateHtmlData( key, value );
                break;
            case "point_heroism":
                // clampé 0..max (règle PF2 : maximum 3 points d'héroïsme)
                this.point_heroism = Math.max( 0, Math.min( HEROISM.max, parseInt( value ) || 0 ) );
                break;
            case "level":
                this[ key ] = parseInt( value );
                break;
            case "health":
                this.health.updateData( value );
                break;

            case "photo":
                this.photo = value || null;
                break;
            case "gifts":
                this.gifts.updateData( value );
                break;
            default:
                console.warn( "[IGNORED DATA]", key, value );
        }
    },
    /**
     * @returns {CHARACTER.Name}
     */
    getNameObject: function () {
        return this.name_object;
    },
    /**
     * @returns {CHARACTER.Player}
     */
    getPlayer: function () {
        return this.player;
    },
    /**
     * @returns {RACES.Race}
     */
    getRace: function () {
        return this.race;
    },
    /**
     * @returns {string}
     */
    getAlignment: function () {
        return this.alignment;
    },
    /**
     * @returns {number}
     */
    getPointHeroism: function () {
        return this.point_heroism;
    },
    // Données de la popup d'information « à quoi servent les points
    // d'héroïsme » (catégorie "heroism") : l'état courant + les règles PF2
    // lues dans HEROISM (texte unique, pas de recalcul ici)
    getHeroismInformationData: function () {
        return {
            "id"      : "character__heroism",
            "category": "heroism",
            "title"   : HEROISM.info_title,
            "current" : this.point_heroism,
            "max"     : HEROISM.max,
            "intro"   : HEROISM.info_intro,
            "uses"    : HEROISM.info_uses
        };
    },
    /**
     * @returns {Legacy}
     */
    getLegacy: function () {
        return this.getRace().getLegacy();
    },
    /**
     * @returns {ARCHETYPES.Archetype}
     */
    getArchetype: function () {
        return this.archetype;
    },
    isFreeArchetypeRuleActive: function () {
        return this.free_rule;
    },
    getFreeArchetypeName: function () {
        return this.free_name;
    },
    hasFreeArchetypeProgression: function () {
        return this.free_rule && this.getLevel() >= 2 && !!this.free_name;
    },
    isDreamModeActive: function () {
        return this.dream_mode;
    },
    isDreamAccessActive: function () {
        return this.dream_access;
    },
    /**
     * @returns {CLASSES.CharacterClasses}
     */
    getClasses: function () {
        return this.class;
    },
    /**
     * @returns {number}
     */
    getLevel: function () {
        return this.class.getLevel();
    },
    /**
     * @returns {string} CHARACTERISTICS.BOOST_RULE value ("standard" | "variant")
     */
    getBoostRule: function () {
        return this.boost_rule;
    },
    // Distribue les pools de primes des paliers Niv5/10/15/20 selon le
    // niveau courant et la règle choisie (event__sync_level_boosts sur le
    // conteneur de caractéristiques)
    _syncLevelBoostPools: function () {
        this.characteristics.doActionAfter( "event__sync_level_boosts", { "param__current_character__object": this } );
    },
    /**
     * @returns {number}
     */
    getActiveLevel    : function () {
        return this.levels_history.getActiveSize();
    },
    getHistoric       : function () {
        return this.historic;
    },
    getCharacteristics: function () {
        return this.characteristics;
    },
    getLevelHistory   : function () {
        return this.levels_history;
    },
    /**
     * @returns {CHARACTER.AncestryHistory}
     */
    getAncestryHistory: function () {
        return this.ancestry_history;
    },
    /**
     * @returns {CHARACTER.ArchetypeHistory}
     */
    getArchetypeHistory: function () {
        return this.archetype_history;
    },
    getFreeArchetypeHistory: function () {
        return this.free_history;
    },
    /**
     * @returns {CHARACTER.HistoricHistory}
     */
    getHistoricHistory: function () {
        return this.historic_history;
    },
    /**
     * @returns {CHARACTER.Adjustments}
     */
    getAdjustments: function () {
        return this.adjustments;
    },
    /**
     * @returns {CHARACTER.Effects}
     */
    getEffects    : function () {
        return this.effects;
    },
    /**
     * @returns {CHARACTER.Notes}
     */
    getNotes: function () {
        return this.notes;
    },
    /**
     * @returns {CHARACTER.Loots}
     */
    getLoot: function () {
        return this.loot;
    },
    // Relit save.notes ET save.loot du document Firestore et les fusionne
    // avec les locaux (bouton 🔄) : une entrée locale de même uuid est
    // remplacée par la version distante, une entrée absente du serveur est
    // conservée. Le reste de la feuille non sauvegardée est conservé. La
    // fenêtre Notes affiche le résultat via event__notes__reloaded et
    // event__loot__reloaded.
    //********************************************  NOTES COMMUNES (shared_notes)  **************************************************//
    // Les notes communes vivent UNIQUEMENT côté Firestore (jamais dans le
    // save du personnage) : la feuille ne garde que la liste relue, scopée
    // aux groupes admin du personnage via admin_groups/{owner}
    getSharedNotes: function () {
        return this.shared_notes || [];
    },
    // Owner du personnage + noms des groupes admin auxquels il appartient
    _mySharedContext: function () {
        let self = this;
        return REMOTE.Save.fetchDoc( this.uuid ).then( function ( doc ) {
            let _owner          = doc ? doc.owner : null;
            let _groups_promise = ( _owner && typeof REMOTE.Save.fetchAdminGroups === "function" ) ? REMOTE.Save.fetchAdminGroups( _owner ) : Promise.resolve( [] );
            return _groups_promise.then( function ( groups ) {
                let _self_ids  = ( self.uuid && REMOTE.Save._docIdVariants ) ? REMOTE.Save._docIdVariants( self.uuid ) : ( self.uuid ? [ self.uuid ] : [] );
                let _my_groups = [];
                for ( let g = 0, _size_g = groups.length; g < _size_g; g++ ) {
                    let _ids = groups[ g ].character_ids || [];
                    for ( let i = 0, _size_i = _ids.length; i < _size_i; i++ ) {
                        if ( _self_ids.indexOf( String( _ids[ i ] ) ) !== -1 && _my_groups.indexOf( groups[ g ].name ) === -1 ) {
                            _my_groups.push( groups[ g ].name );
                        }
                    }
                }
                return { "owner": _owner, "groups": _my_groups };
            } );
        } );
    },
    // Relit les notes communes des groupes de la feuille, les stocke sur le
    // personnage et prévient les fenêtres (event__shared_notes__reloaded)
    _reloadSharedNotes: function () {
        let self = this;
        if ( !REMOTE.Save.isConfigured() || typeof REMOTE.Save.listSharedNotes !== "function" ) {
            self.shared_notes = [];
            self.windows.doActionAfterContentChildren( "event__shared_notes__reloaded", { "param__shared__status": "offline", "param__shared__notes": [] } );
            return;
        }
        // Sans utilisateur connecté la liste serait vide SANS explication :
        // le feedback le dit à la fenêtre (l'overlay s'ouvre à l'action)
        REMOTE.Save.whenAuth().then( function ( user ) {
            if ( !user ) {
                self.shared_notes = [];
                self.windows.doActionAfterContentChildren( "event__shared_notes__reloaded", { "param__shared__status": "offline", "param__shared__notes": [] } );
                self._sharedFeedback( NOTES.SHARED_AUTH_REQUIRED );
                return;
            }
            Promise.all( [ self._mySharedContext(), REMOTE.Save.listSharedNotes() ] ).then( function ( results ) {
                let _ctx  = results[ 0 ];
                let _all  = results[ 1 ] || [];
                let _mine = [];
                for ( let i = 0, _size_i = _all.length; i < _size_i; i++ ) {
                    let _note = _all[ i ];
                    if ( _ctx.owner && _note.owner && _note.owner !== _ctx.owner ) {
                        continue;
                    }
                    let _note_groups = _note.groups || [];
                    let _hit         = false;
                    for ( let g = 0, _size_g = _note_groups.length; g < _size_g; g++ ) {
                        if ( _ctx.groups.indexOf( _note_groups[ g ] ) !== -1 ) {
                            _hit = true;
                            break;
                        }
                    }
                    if ( _hit ) {
                        _mine.push( _note );
                    }
                }
                self.shared_notes = _mine;
                self.windows.doActionAfterContentChildren( "event__shared_notes__reloaded", { "param__shared__status": "ok", "param__shared__notes": _mine } );
            } );
        } );
    },
    // Garde de connexion des notes communes : sans utilisateur, ouvre l'overlay
    // de connexion (même pattern que le 💾) et rejoue l'action après login ;
    // overlay fermé sans connexion = feedback à la fenêtre. Jusqu'ici ces
    // actions échouaient en silence (Valider ne faisait « rien »)
    _withSharedLogin: function ( action ) {
        let self = this;
        REMOTE.Save.whenAuth().then( function ( user ) {
            if ( user ) {
                action();
                return;
            }
            REMOTE.Save.askLogin( function ( logged_user ) {
                if ( logged_user ) {
                    action();
                    return;
                }
                self._sharedFeedback( NOTES.SHARED_AUTH_REQUIRED );
            } );
        } );
    },

    _sharedFeedback: function ( message ) {
        this.windows.doActionAfterContentChildren( "event__shared_notes__feedback", { "param__shared__message": message } );
    },

    // Refus d'écriture : le code d'erreur Firestore est cité dans le message
    // (« permission-denied » = règles de la console à mettre à jour avec le
    // firestore.rules du repo, « unavailable » = réseau)
    _sharedWriteRefused: function ( result ) {
        let _detail = result && result.error && result.error !== "error" ? " (" + result.error + ")" : "";
        this._sharedFeedback( NOTES.SHARED_WRITE_REFUSED + _detail );
    },

    _addSharedNote: function ( params ) {
        let self = this;
        this._withSharedLogin( function () {
            self._mySharedContext().then( function ( ctx ) {
                // Sans document distant ou sans groupe, la note partirait en
                // base avec owner/groups vides puis serait filtrée à la
                // relecture : invisible sans explication. On refuse AVANT.
                if ( !ctx.owner ) {
                    self._sharedFeedback( NOTES.SHARED_NO_DOC );
                    return;
                }
                if ( !ctx.groups.length ) {
                    self._sharedFeedback( NOTES.SHARED_NO_GROUP );
                    return;
                }
                REMOTE.Save.addSharedNote( {
                    "owner"   : ctx.owner,
                    "groups"  : ctx.groups,
                    "category": params[ "param__note__category" ] || "",
                    "title"   : params[ "param__note__title" ] || "",
                    "text"    : params[ "param__note__text" ] || ""
                } ).then( function ( result ) {
                    if ( !result || !result.ok ) {
                        self._sharedWriteRefused( result );
                        return;
                    }
                    self._sharedFeedback( "" );
                    self._reloadSharedNotes();
                } );
            } );
        } );
    },
    // Édition d'une note commune — DERNIER GAGNE : update() écrase category/title/text
    _editSharedNote: function ( params ) {
        let self = this;
        this._withSharedLogin( function () {
            REMOTE.Save.saveSharedNote( params[ "param__shared_note__id" ], {
                "category": params[ "param__note__category" ] || "",
                "title"   : params[ "param__note__title" ] || "",
                "text"    : params[ "param__note__text" ] || ""
            } ).then( function ( result ) {
                if ( !result || !result.ok ) {
                    self._sharedWriteRefused( result );
                    return;
                }
                self._sharedFeedback( "" );
                self._reloadSharedNotes();
            } );
        } );
    },
    _removeSharedNote: function ( params ) {
        let self = this;
        this._withSharedLogin( function () {
            REMOTE.Save.removeSharedNote( params[ "param__shared_note__id" ] ).then( function ( result ) {
                if ( !result || !result.ok ) {
                    self._sharedWriteRefused( result );
                    return;
                }
                self._sharedFeedback( "" );
                self._reloadSharedNotes();
            } );
        } );
    },
    // Appelé par le listener temps réel du doc Firestore (REMOTE.Save.listenDoc,
    // posé par le contrôleur) : ne déclenche la relecture (🔄) que si le doc
    // distant apporte des entrées INCONNUES localement (nouveau uuid de note
    // ou de loot) — un push local ne relit rien, sinon la fusion écraserait
    // une édition locale non sauvegardée
    notifyRemoteDocChanged: function ( doc ) {
        let _save  = doc && doc.save ? doc.save : {};
        let _known = {};
        for ( let i = 0, _size_i = this.notes.getSize(); i < _size_i; i++ ) {
            _known[ this.notes.getContent( i ).getUUID() ] = true;
        }
        for ( let i = 0, _size_i = this.loot.getSize(); i < _size_i; i++ ) {
            _known[ this.loot.getContent( i ).getUUID() ] = true;
        }
        let _arrived      = false;
        let _remote_notes = _save[ "notes" ] || [];
        for ( let i = 0, _size_i = _remote_notes.length; i < _size_i; i++ ) {
            let _uuid = _remote_notes[ i ][ "category" ] + "__" + _remote_notes[ i ][ "title" ];
            if ( !_known[ _uuid ] ) {
                _arrived = true;
            }
        }
        let _remote_loot  = _save[ "loot" ] || [];
        for ( let i = 0, _size_i = _remote_loot.length; i < _size_i; i++ ) {
            if ( _remote_loot[ i ].uuid && !_known[ _remote_loot[ i ].uuid ] ) {
                _arrived = true;
            }
        }
        if ( _arrived ) {
            this.doActionAfter( "event__notes__reload_remote", {} );
        }
    },
    _reloadRemoteNotes: function () {
        let self = this;
        // Le 🔄 relit aussi les notes communes du groupe
        self._reloadSharedNotes();
        if ( !REMOTE.Save.isConfigured() ) {
            this.windows.doActionAfterContentChildren( "event__notes__reloaded", { "param__notes__status": "offline" } );
            this.windows.doActionAfterContentChildren( "event__loot__reloaded", { "param__loot__status": "offline" } );
            return;
        }
        REMOTE.Save.fetchDoc( this.uuid ).then( function ( doc ) {
            let _remote_notes  = doc && doc.save && doc.save[ "notes" ] ? doc.save[ "notes" ] : null;
            let _remote_loot   = doc && doc.save && doc.save[ "loot" ] ? doc.save[ "loot" ] : null;
            let _remote_stuffs = doc && doc.save && doc.save[ "stuffs" ] ? doc.save[ "stuffs" ] : null;
            if ( !_remote_notes && !_remote_loot && !_remote_stuffs ) {
                self.windows.doActionAfterContentChildren( "event__notes__reloaded", { "param__notes__status": "notfound" } );
                self.windows.doActionAfterContentChildren( "event__loot__reloaded", { "param__loot__status": "notfound" } );
                return;
            }
            if ( _remote_notes ) {
                let _merge = self.notes.reloadFromData( _remote_notes );
                self.windows.doActionAfterContentChildren( "event__notes__reloaded", { "param__notes__status": "ok", "param__notes__count": _remote_notes.length, "param__notes__kept": _merge.kept } );
            }
            else {
                self.windows.doActionAfterContentChildren( "event__notes__reloaded", { "param__notes__status": "notfound" } );
            }
            if ( _remote_loot ) {
                let _merge_loot = self.loot.reloadFromData( _remote_loot );
                self.windows.doActionAfterContentChildren( "event__loot__reloaded", { "param__loot__status": "ok", "param__loot__count": _remote_loot.length, "param__loot__kept": _merge_loot.kept } );
                self._fetchLootClaims();
            }
            else {
                self.windows.doActionAfterContentChildren( "event__loot__reloaded", { "param__loot__status": "notfound" } );
            }
            if ( _remote_stuffs ) {
                // Les révélations faites côté admin (onglet Identification)
                // remontent au 🔄 : seuls les flags unidentified / revealed_parts
                // des entrées connues sont repris (unidentified / revealed_parts / identify_pending, voir _applyRemoteIdentifyFlags)
                let _revealed = self._applyRemoteIdentifyFlags( _remote_stuffs );
                for ( let i = 0, _size_i = _revealed.length; i < _size_i; i++ ) {
                    self.windows.doActionAfterContentChildren( "event__stuff__identified", {
                        "param__stuff__kind"   : _revealed[ i ].stuff.getKind(),
                        "param__stuff__value"  : _revealed[ i ].stuff.value,
                        "param__stuff__status" : _revealed[ i ].status
                    } );
                }
            }
        } ).catch( function () {
            self.windows.doActionAfterContentChildren( "event__notes__reloaded", { "param__notes__status": "error" } );
            self.windows.doActionAfterContentChildren( "event__loot__reloaded", { "param__loot__status": "error" } );
        } );
    },
    // Propage les flags d'identification posés côté admin (révélation dans
    // l'onglet Identification d'admin.html) sur les entrées locales : seuls
    // unidentified / revealed_parts sont repris, adressés par uuid —
    // l'inventaire local non sauvegardé est conservé. Retourne les entrées
    // modifiées, avec le statut de la réponse MJ ({ "stuff": …, "status": … }).
    _applyRemoteIdentifyFlags: function ( remote_stuffs ) {
        let changed = [];
        for ( let i = 0, _size_i = remote_stuffs.length; i < _size_i; i++ ) {
            let st     = remote_stuffs[ i ];
            let serial = ( st.serial === null || st.serial === undefined || st.serial === "" ) ? null : st.serial;
            let uuid   = serial === null ? st.kind + "__" + st.value : st.kind + "__" + st.value + "__" + serial;
            let local  = this.stuffs.getContentByUUID( uuid );
            if ( !local ) {
                continue;
            }
            let remote_unidentified = !!st.unidentified;
            let remote_parts        = Array.isArray( st.revealed_parts ) ? st.revealed_parts : [];
            let remote_pending      = !!st.identify_pending;
            if ( local.isUnidentified() !== remote_unidentified || JSON.stringify( local.revealed_parts || [] ) !== JSON.stringify( remote_parts ) || local.isIdentifyPending() !== remote_pending ) {
                local.setData( "unidentified", remote_unidentified );
                local.setData( "revealed_parts", remote_parts );
                local.setData( "identify_pending", remote_pending );
                // total = revealed, partiel = partial, sinon réponse sans
                // révélation (échec) = answered — retour à « À identifier »
                let status = !remote_unidentified ? "revealed" : ( remote_parts.length ? "partial" : "answered" );
                changed.push( { "stuff": local, "status": status } );
            }
        }
        return changed;
    },
    // Relit save.loot du document Firestore (bouton 🔄 de la section loot) :
    // même fusion que les notes, puis les claims distants de chaque entrée
    _reloadRemoteLoot: function () {
        let self = this;
        if ( !REMOTE.Save.isConfigured() ) {
            this.windows.doActionAfterContentChildren( "event__loot__reloaded", { "param__loot__status": "offline" } );
            return;
        }
        REMOTE.Save.fetchDoc( this.uuid ).then( function ( doc ) {
            let _remote_loot = doc && doc.save && doc.save[ "loot" ] ? doc.save[ "loot" ] : null;
            if ( !_remote_loot ) {
                self.windows.doActionAfterContentChildren( "event__loot__reloaded", { "param__loot__status": "notfound" } );
                return;
            }
            let _merge_loot = self.loot.reloadFromData( _remote_loot );
            self.windows.doActionAfterContentChildren( "event__loot__reloaded", { "param__loot__status": "ok", "param__loot__count": _remote_loot.length, "param__loot__kept": _merge_loot.kept } );
            self._fetchLootClaims();
        } ).catch( function () {
            self.windows.doActionAfterContentChildren( "event__loot__reloaded", { "param__loot__status": "error" } );
        } );
    },
    // Lit le doc loot_claims de CHAQUE entrée loot et pousse le résultat au
    // domaine (event__loot__claims) : les lignes prises par les autres membres
    // s'affichent « pris par … »
    _fetchLootClaims: function () {
        let self = this;
        if ( !REMOTE.Save.isConfigured() ) {
            return;
        }
        let uuids = [];
        for ( let i = 0, _size_i = this.loot.getSize(); i < _size_i; i++ ) {
            uuids.push( this.loot.getContent( i ).getUUID() );
        }
        Promise.all( uuids.map( function ( loot_uuid ) {
            return REMOTE.Save.fetchLootClaims( loot_uuid );
        } ) ).then( function ( docs ) {
            for ( let i = 0; i < uuids.length; i++ ) {
                let entry = self.loot.getContentByUUID( uuids[ i ] );
                if ( entry && docs[ i ] ) {
                    entry.setClaims( docs[ i ] );
                    self.windows.doActionAfterContentChildren( "event__loot__claims", { "param__loot__uuid": uuids[ i ] } );
                }
            }
        } );
    },
    // Applique une prise de loot localement : la ligne diminue (restant),
    // les objets partent au sac à dos (marqués oniriques en rêve ou si le
    // lot porte le trait « onirique »), l'argent à la bourse du Vestibule
    // dans ce cas, à la bourse sinon (journal « Fouille »)
    _applyLootTake: function ( entry, line_key, qty, coins_amount ) {
        // Trait « onirique » du lot OU mode rêve actif : les objets sont
        // marqués oniriques (sac à dos), l'argent va à la bourse du Vestibule
        let dest_loc  = entry.getDestinationLocation();
        let onirique  = this.isDreamModeActive() || dest_loc === STUFF.DREAM_LOCATION;
        // Trait « onirique free » du lot : les objets pris portent le flag
        // dream_free (supprimés à la Fin du rêve, magique ou non)
        let free      = LOOT.hasTrait( entry.getTraits(), LOOT.ONIRIQUE_FREE_KEY );
        if ( line_key === "coins" ) {
            entry.takeCoins( coins_amount );
            this.coins.applyOperation( STUFF.COIN_OPERATION_OUTSIDE.key, onirique ? STUFF.DREAM_LOCATION : ( dest_loc || STUFF.EQUIPPED_LOCATION ), coins_amount, "Fouille : " + entry.getDisplayName() + ( onirique ? " → " + STUFF.getLocationData( STUFF.DREAM_LOCATION ).label + " (onirique)" : "" ) );
        }
        else {
            let index = parseInt( line_key, 10 );
            let line  = entry.getLine( index );
            if ( line ) {
                entry.takeLine( index, qty );
                // Provenance affichée partout chez le joueur : nom du lot +
                // commentaire éventuel, figés dans display_name à l'envoi.
                // Anciens saves et dons : repli sur comment puis name.
                let provenance = entry.getProvenance();
                let target_loc = ( dest_loc && dest_loc !== STUFF.DREAM_LOCATION ) ? dest_loc : STUFF.DEFAULT_LOCATION;
                let line_stuff = entry.getLineStuff( index );
                if ( line_stuff ) {
                    // Transfert « Donner à… » : l'objet est posé tel quel
                    // (données complètes sur la ligne, flag onirique compris),
                    // à la destination visée
                    let received = this.stuffs.addStuffFromData( line_stuff, provenance, target_loc );
                    if ( received && onirique ) {
                        received.setData( "dream_origin", true );
                    }
                    if ( received && free ) {
                        received.setData( "dream_free", true );
                    }
                }
                else {
                    this.stuffs.addStuffQuantity( line.kind, line.item, qty, target_loc, line.unidentified, provenance, line.price, onirique, free );
                }
            }
        }
        this.stuffs.pushBulkCounters( this );
    },
    // « Fin du rêve » : chaque objet NON magique onirique — flaggué
    // dream_origin, où qu'il soit (sac à dos, équipé, ceinture, Vestibule) —
    // est converti en argent à son prix (STUFFS.priceToPc × quantité), versé
    // dans la bourse du Vestibule (journal argent via applyOperation), puis
    // retiré (journal équipement « Fin du rêve »). Les objets magiques
    // restent (droit de passage) EN GARDANT leur trait onirique
    endDream: function () {
        let dream_entries = this.stuffs.getDreamItems();
        let gained_pc     = 0;
        let converted     = 0;
        let deleted       = 0;
        let kept_magic    = 0;
        let detail_lines  = [];
        for ( let i = 0, _size_i = dream_entries.length; i < _size_i; i++ ) {
            let entry = dream_entries[ i ];
            // « Onirique gratuit » (flag dream_free, trait de lot onirique_free) :
            // SUPPRIMÉ à la Fin du rêve — magique ou non, SANS conversion en
            // argent (décision utilisateur 2026-12-27). Avant le droit de
            // passage des magiques : le flag prime sur lui
            if ( entry.isDreamFree() ) {
                deleted++;
                detail_lines.push( this.stuffs._journalName( entry.value, entry.isUnidentified() ) + ( entry.quantity > 1 ? " × " + entry.quantity : "" ) + " : supprimé (onirique gratuit)" );
                this.stuffs._addJournalEntry( "dream", entry.kind, entry.value, "Fin du rêve : " + this.stuffs._journalName( entry.value, entry.isUnidentified() ) + ( entry.quantity > 1 ? " ×" + entry.quantity : "" ) + " supprimé (onirique gratuit)" );
                this.stuffs.removeContent( entry.getUUID(), null, true );
                continue;
            }
            if ( STUFF.canLeaveDreamWorld( entry.value ) ) {
                kept_magic++;
                continue;
            }
            // Le prix défini au template de loot PRIME sur le prix du dataset
            // (décision utilisateur) ; sans prix défini, le dataset fait foi
            let unit_pc = entry.getPricePc();
            if ( unit_pc === null ) {
                unit_pc = STUFFS.priceToPc( STUFFS.getByName( entry.value ) );
            }
            let pc      = ( unit_pc || 0 ) * entry.quantity;
            gained_pc  += pc;
            converted++;
            let _dataset    = STUFFS.getByName( entry.value );
            let _price_text = entry.price || ( _dataset && _dataset.price ) || "sans prix";
            detail_lines.push( this.stuffs._journalName( entry.value, entry.isUnidentified() ) + " : " + _price_text + ( entry.quantity > 1 ? " × " + entry.quantity : "" ) + " = " + pc + " pc" );
            this.stuffs._addJournalEntry( "dream", entry.kind, entry.value, "Fin du rêve : " + this.stuffs._journalName( entry.value, entry.isUnidentified() ) + ( entry.quantity > 1 ? " ×" + entry.quantity : "" ) + " converti en " + pc + " pc" );
            this.stuffs.removeContent( entry.getUUID(), null, true );
        }
        if ( gained_pc > 0 ) {
            this.coins.applyOperation( STUFF.COIN_OPERATION_OUTSIDE.key, STUFF.DREAM_LOCATION, STUFF.pcToCoins( gained_pc ), "Fin du rêve : conversion des objets oniriques non magiques" );
        }
        this.stuffs.pushBulkCounters( this );
        // Notification « Événements » : le calcul de la conversion en argent,
        // détail par objet puis total versé à la bourse du Vestibule (poussée
        // AVANT le broadcast : la fenêtre se rafraîchit sur l'état frais).
        // Les suppressions « onirique gratuit » y figurent aussi
        if ( converted > 0 || deleted > 0 ) {
            let _now  = new Date();
            let _time = ( "0" + _now.getHours() ).slice( -2 ) + ":" + ( "0" + _now.getMinutes() ).slice( -2 );
            let _text = _time + " — ";
            if ( converted > 0 ) {
                _text += converted + " objet" + ( converted > 1 ? "s" : "" ) + " onirique" + ( converted > 1 ? "s" : "" ) + " converti" + ( converted > 1 ? "s" : "" ) + " : " + gained_pc + " pc → " + STUFF.formatCoinsTotal( STUFF.pcToCoins( gained_pc ) ) + " (bourse du Vestibule des songes)";
            }
            if ( deleted > 0 ) {
                _text += ( converted > 0 ? " · " : "" ) + deleted + " objet" + ( deleted > 1 ? "s" : "" ) + " supprimé" + ( deleted > 1 ? "s" : "" ) + " (onirique gratuit — magique ou non, sans conversion)";
            }
            for ( let i = 0, _size_i = detail_lines.length; i < _size_i; i++ ) {
                _text += "\n" + detail_lines[ i ];
            }
            if ( kept_magic > 0 ) {
                _text += "\n" + kept_magic + " objet" + ( kept_magic > 1 ? "s" : "" ) + " magique" + ( kept_magic > 1 ? "s" : "" ) + " conservé" + ( kept_magic > 1 ? "s" : "" ) + " (droit de passage — garde le trait onirique)";
            }
            this.notes.addSystemNote( NOTES.DREAM_CONVERSION_TITLE, _text );
        }
        return { "param__dream__count": converted, "param__dream__gained_pc": gained_pc, "param__dream__deleted": deleted };
    },
    /**
     * @returns {CHARACTER.Stuffs}
     */
    getStuffs: function () {
        return this.stuffs;
    },
    /**
     * @returns {CHARACTER.Coins}
     */
    getCoins : function () {
        return this.coins;
    },
    /**
     * @returns {CHARACTER.Spells}
     */
    getSpells: function () {
        return this.spells;
    },
    /**
     * @returns {CHARACTER.Cantrips}
     */
    getCantrips: function () {
        return this.cantrips;
    },
    // PF2 « Identifier une magie » : compétence selon la tradition de l'objet
    // (choisie dans la popup), avec le rang actuel du personnage (null = non
    // qualifié — il faut au moins le rang Q, Qualifié)
    getIdentifyInfo: function ( tradition_key ) {
        for ( let i = 0, _size_i = STUFF.IDENTIFY_TRADITIONS.length; i < _size_i; i++ ) {
            let trad = STUFF.IDENTIFY_TRADITIONS[ i ];
            if ( trad.key === tradition_key ) {
                let slot = MASTERY.getSkillSlot( trad.skill_label );
                return {
                    "tradition"      : trad.key,
                    "tradition_label": trad.label,
                    "skill_label"    : trad.skill_label,
                    "rank"           : this.getMasteries().getFinalRank( this, slot )
                };
            }
        }
        return null;
    },
    // Au moins une tradition identifiable = qualifié (rang Q ou plus) dans
    // la compétence d'au moins une des quatre traditions
    canIdentifyAny: function () {
        for ( let i = 0, _size_i = STUFF.IDENTIFY_TRADITIONS.length; i < _size_i; i++ ) {
            let info = this.getIdentifyInfo( STUFF.IDENTIFY_TRADITIONS[ i ].key );
            if ( info && MASTERY.isTrainedOrMore( info.rank ) ) {
                return true;
            }
        }
        return false;
    },
    /**
     * @returns {CHARACTER.SpellSlots}
     */
    getSpellSlots: function () {
        return this.spell_slots;
    },
    /**
     * @returns {CHARACTER.DailyPreparation}
     */
    getDailyPreparation: function () {
        return this.daily_preparation;
    },
    getHealth         : function () {
        return this.health;
    },

    /**
     * @returns {string|null} dataURL de la photo du personnage
     */
    getPhoto          : function () {
        return this.photo;
    },
    // The chosen deity: { name, uuid } from the validated class line of the
    // Progression, overridden by a manual "deity" adjustment when it exists
    getDeityChoice    : function () {
        let params = { "param__deity_choice": null, "param__current_character__object": this };
        this.doActionAfter( "event__get__deity_choice", params );
        return params[ "param__deity_choice" ];
    },
    getGifts          : function () {
        return this.gifts;
    },
    getMasteries     : function () {
        return this.masteries;
    },
    /**
     * @returns {CHARACTER.Combat}
     */
    getCombat        : function () {
        return this.combat;
    },
    //********************************************  HTML   **************************************************//
    updateHtmlData: function ( key, value ) {
        if ( !this[ key + "_html" ] ) {
            this[ key + "_html" ] = SERVICE.DOM.createElement( "div", {}, value );
        }
        else {
            this[ key + "_html" ].innerHTML = value;
        }
    },
    computeHTML   : function () {
        this.windows = new CHARACTER.WindowGroup();
        this.windows.computeHtmlWithData( this );
    }
};

SERVICE.CLASS.addPrototype( CHARACTER.Current, CHARACTER.ComponentInterface );
