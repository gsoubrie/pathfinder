"use strict";
/**
 * @class CHARACTERISTICS.Characteristics
 * @extends CHARACTER.ContainerComponentInterface
 * @extends GS.OBJECT.CounterInterfaceV2
 */
CHARACTERISTICS.Characteristics = function () {
    this.init();
};
CHARACTERISTICS.Characteristics.prototype = {
    init             : function () {
        this.key = CHARACTERISTICS.key;
        CHARACTER.ContainerComponentInterface.prototype.init.call( this );
        this.initCounterCommon();
        this.race_bonus     = new CHARACTERISTICS.Bonuses( "race_bonus", this );
        this.historic_bonus = new CHARACTERISTICS.Bonuses( "historic_bonus", this );
        this.class_bonus    = new CHARACTERISTICS.Bonuses( "class_bonus", this );
        this.level1_bonus   = new CHARACTERISTICS.Bonuses( "level1_bonus", this );
        // Les pools des primes de paliers (colonnes Niv5/10/15/20) : leur
        // nombre de jetons dépend du niveau du personnage et de la règle
        // choisie, distribué par event__sync_level_boosts
        this.level5_bonus   = new CHARACTERISTICS.Bonuses( "level5_bonus", this );
        this.level10_bonus  = new CHARACTERISTICS.Bonuses( "level10_bonus", this );
        this.level15_bonus  = new CHARACTERISTICS.Bonuses( "level15_bonus", this );
        this.level20_bonus  = new CHARACTERISTICS.Bonuses( "level20_bonus", this );
        for ( let i = 0, _size_i = CHARACTERISTICS.ENUM.length; i < _size_i; i++ ) {
            this.add( new CHARACTERISTICS.Characteristic( CHARACTERISTICS.ENUM[ i ] ) );
        }
        this.addParamForEvents( "param__characteristics__is", true );
        // PF2 : les boosts de creation appartiennent a TOUT personnage,
        // aucune condition — le pool se distribue des la construction
        this.doActionAfter( "event__set_object_bonuses", {
            "param__current__object": CHARACTERISTICS.CREATION_BONUS_DATA,
            "param__is_for"         : CHARACTERISTICS.creation_key
        } );
    },
    initCounterCommon: function () {
        this.counters = {};
        this.initCounter( GS.OBJECT.COUNTER_V2_CONST.TYPE.ERRORS );
        this.initCounter( GS.OBJECT.COUNTER_V2_CONST.TYPE.WARNINGS );
    },
    //********************************************  EVENT LISTENER  **************************************************//
    doActionAfter            : function ( event_name, params ) {
        switch ( event_name ) {
            case "event__more_button":
            case "event__less_button":
                params[ "param__characteristics__object" ] = this;
                this.getContentByUUID( params[ "param__key" ] ).doActionAfter( event_name, params );
                return;
            case "event__set_object_bonuses":
                params[ "param__characteristics__object" ] = this;
                this.getObjectForDoActionAfter( event_name, params ).doActionAfter( event_name, params );
                return;
            case "event__reset_object_bonuses":
                params[ "param__characteristics__object" ] = this;
                this.getObjectForDoActionAfter( event_name, params ).doActionAfter( event_name, params );
                return;
            case "event__ask_place_free_malus":
                params[ "param__characteristics__object" ] = this;
                this.getObjectForDoActionAfter( event_name, params ).doActionAfter( event_name, params );
                return;
            // Les ajustements de bonus de caractéristique se consomment ici :
            // le compte par clé redescend a chaque ligne, sa cellule Autre
            // affiche le delta et la valeur finale suit
            case "event__adjustments__changed": {
                let _boost_by_key = {};
                let _entries      = params[ "param__current_character__object" ].getAdjustments().getEntriesByKind( "characteristic_boost", params[ "param__current_character__object" ] );
                for ( let e = 0, _size_e = _entries.length; e < _size_e; e++ ) {
                    let _key = CHARACTERISTICS.getKeyByLabel( _entries[ e ].value );
                    if ( _key ) {
                        _boost_by_key[ _key ] = ( _boost_by_key[ _key ] || 0 ) + 1;
                    }
                }
                for ( let i = 0, _size_i = this.getSize(); i < _size_i; i++ ) {
                    this.getContent( i ).doActionAfter( "event__set_adjustment_boost", {
                        "param__adjustment_boost": _boost_by_key[ this.getContent( i ).getKey() ] || 0
                    } );
                }
                return;
            }
            case "event__unset_object_bonuses":
                params[ "param__characteristics__object" ] = this;
                this.getObjectForDoActionAfter( event_name, params ).doActionAfter( "event__unset_free_bonus_done", params );
                this.doActionAfter( "event__set_free_bonus", params );
                break;
            case "event__set_free_bonus_done":
                this.getObjectForDoActionAfter( event_name, params ).doActionAfter( "event__set_free_bonus_done", params );
                break;
            case "event__ask_can_place_bonus":
                params[ "param__characteristics__object" ] = this;
                this.getObjectForDoActionAfter( event_name, params ).doActionAfter( event_name, params );
                return;
            // Replay post-chargement : chaque ligne rejoue la consommation de
            // ses cellules EDITED (utile quand le save arrive dans un ordre
            // quelconque, ex. Firestore)
            case "event__replay_saved_bonuses":
                params[ "param__characteristics__object" ] = this;
                this.doActionAfterContentChildren( event_name, params );
                return;
            // Distribution (ou re-distribution) des pools de primes des
            // paliers Niv5/10/15/20 selon le niveau du personnage et la
            // règle choisie (standard : 4 jetons au palier ; alternative :
            // 1 jeton par niveau du bloc 2,3,4,5 / 7,8,9,10 ...). Les
            // cellules déjà posées (SETTINGS_EDITED) sont décomptées du
            // restant — une caractéristique ne se prime qu'une fois par bloc
            case "event__sync_level_boosts": {
                let _character = params[ "param__current_character__object" ];
                let _level     = _character && _character.getLevel ? _character.getLevel() : 1;
                let _rule      = _character && _character.getBoostRule ? _character.getBoostRule() : CHARACTERISTICS.BOOST_RULE.STANDARD;
                for ( let b = 0, _size_b = CHARACTERISTICS.BOOST_BLOCKS.length; b < _size_b; b++ ) {
                    let _block  = CHARACTERISTICS.BOOST_BLOCKS[ b ];
                    let _key    = CHARACTERISTICS.boostBlockKey( _block );
                    let _number = CHARACTERISTICS.getBlockBoostCount( _rule, _block, _level );
                    let _placed = 0;
                    for ( let i = 0, _size_i = this.getSize(); i < _size_i; i++ ) {
                        let _cell = this.getContent( i ).getObjectForDoActionAfter( { "param__is_for": _key } );
                        if ( _cell && _cell.isPhase( GS.OBJECT.CONST.PHASE.SETTINGS_EDITED ) ) {
                            _placed++;
                        }
                    }
                    params[ "param__current__object" ] = { "characteristics_bonus": { "number": _number, "choice": CHARACTERISTICS.getBoostChoices() } };
                    params[ "param__is_for" ]          = _key;
                    this.doActionAfter( "event__set_object_bonuses", params );
                    // initWithData a remis le restant au total : les cellules
                    // posées consomment leur jeton de bloc
                    let _pool      = this.getLevelBonusPool( _block );
                    let _remaining = Math.max( 0, _number - _placed );
                    _pool.bonus.setRemaining( _remaining );
                    _pool.bonus.setFreeNumber( 0 );
                    params[ "param__remaining" ]               = _remaining;
                    params[ "param__free_remaining" ]          = 0;
                    params[ "param__characteristics__object" ] = this;
                    this.doActionAfter( "event__recompute_settable", params );
                    _pool.computeCounters();
                }
                return;
            }
        }
        CHARACTER.ContainerComponentInterface.prototype.doActionAfter.call( this, event_name, params );
    },
    getObjectForDoActionAfter: function ( event_name, params ) {
        switch ( params[ "param__is_for" ] ) {
            case RACES.key_element:
                return this.getRaceBonus();
            case HISTORICS.key_element:
                return this.getHistoricBonus();
            case CLASSES.key_element:
                return this.getClassBonus();
            case CHARACTERISTICS.creation_key:
                return this.getLevel1Bonus();
            case "level5":
                return this.getLevel5Bonus();
            case "level10":
                return this.getLevel10Bonus();
            case "level15":
                return this.getLevel15Bonus();
            case "level20":
                return this.getLevel20Bonus();
        }
    },
    setData                  : function ( key, value ) {
        if ( this.getMappingIndex( key ) !== undefined ) {
            this.getContentByUUID( key ).doActionAfter( "event__ask_set_data", { "param__characteristics__object": this, "param__set_data_value": value } );
            return;
        }
        switch ( key ) {
            default:
                console.warn( "[IGNORED DATA]", key, value );
        }
    },
    //********************************************  GETTER SETTER  **************************************************//
    getRaceBonus : function () {
        return this.race_bonus;
    },
    getHistoricBonus : function () {
        return this.historic_bonus;
    },
    getClassBonus: function () {
        return this.class_bonus;
    },
    getLevel1Bonus: function () {
        return this.level1_bonus;
    },
    getLevel5Bonus: function () {
        return this.level5_bonus;
    },
    getLevel10Bonus: function () {
        return this.level10_bonus;
    },
    getLevel15Bonus: function () {
        return this.level15_bonus;
    },
    getLevel20Bonus: function () {
        return this.level20_bonus;
    },
    // The boost pool of a block level (5, 10, 15, 20)
    getLevelBonusPool: function ( block_level ) {
        switch ( block_level ) {
            case 5:  return this.level5_bonus;
            case 10: return this.level10_bonus;
            case 15: return this.level15_bonus;
            case 20: return this.level20_bonus;
        }
        return null;
    },
    getUUID      : function () {
        return "CHARACTERISTICS.Characteristics";
    },
    //********************************************  HTML  **************************************************//
    computeCharacteristicWindow: function ( dom_element_parent ) {
        this.dom_element_characteristic_window = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "window-container" } ), dom_element_parent );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "title-page" }, CHARACTERISTICS.label ), this.dom_element_characteristic_window );
        this.characteristic_table = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "characteristic-table" } ), this.dom_element_characteristic_window );
        let headers               = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "row headers" } ), this.characteristic_table );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "cell" } ), headers );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "cell header" }, "Valeur" ), headers );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "cell header" }, "Initial" ), headers );

        let header_bonus_race = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "cell header" }, "Race" ), headers );
        let counter_warning   = new GS.OBJECT.CounterV2( GS.OBJECT.COUNTER_V2_CONST.TYPE.WARNINGS );
        counter_warning.computeHtml();
        this.race_bonus.getCounter( GS.OBJECT.COUNTER_V2_CONST.TYPE.WARNINGS ).setParent( counter_warning );
        SERVICE.DOM.addElementTo( counter_warning.dom_element, header_bonus_race );

        let header_bonus_historic = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "cell header" }, "Historique" ), headers );
        let counter_warning_h     = new GS.OBJECT.CounterV2( GS.OBJECT.COUNTER_V2_CONST.TYPE.WARNINGS );
        counter_warning_h.computeHtml();
        this.historic_bonus.getCounter( GS.OBJECT.COUNTER_V2_CONST.TYPE.WARNINGS ).setParent( counter_warning_h );
        SERVICE.DOM.addElementTo( counter_warning_h.dom_element, header_bonus_historic );

        let header_bonus_class = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "cell header" }, "Classe" ), headers );
        let counter_warning_2  = new GS.OBJECT.CounterV2( GS.OBJECT.COUNTER_V2_CONST.TYPE.WARNINGS );
        counter_warning_2.computeHtml();
        this.class_bonus.getCounter( GS.OBJECT.COUNTER_V2_CONST.TYPE.WARNINGS ).setParent( counter_warning_2 );
        SERVICE.DOM.addElementTo( counter_warning_2.dom_element, header_bonus_class );

        let header_level1      = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "cell header" }, "Niv1" ), headers );
        let counter_warning_l1 = new GS.OBJECT.CounterV2( GS.OBJECT.COUNTER_V2_CONST.TYPE.WARNINGS );
        counter_warning_l1.computeHtml();
        this.level1_bonus.getCounter( GS.OBJECT.COUNTER_V2_CONST.TYPE.WARNINGS ).setParent( counter_warning_l1 );
        SERVICE.DOM.addElementTo( counter_warning_l1.dom_element, header_level1 );

        // Les paliers de primes portent leur compteur de jetons restants
        // comme la colonne Niv1 (badge d'attente à placer)
        for ( let b = 0, _size_b = CHARACTERISTICS.BOOST_BLOCKS.length; b < _size_b; b++ ) {
            let _block   = CHARACTERISTICS.BOOST_BLOCKS[ b ];
            let _header  = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "cell header" }, "Niv" + _block ), headers );
            let _counter = new GS.OBJECT.CounterV2( GS.OBJECT.COUNTER_V2_CONST.TYPE.WARNINGS );
            _counter.computeHtml();
            this.getLevelBonusPool( _block ).getCounter( GS.OBJECT.COUNTER_V2_CONST.TYPE.WARNINGS ).setParent( _counter );
            SERVICE.DOM.addElementTo( _counter.dom_element, _header );
        }
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "cell header" }, "Autre" ), headers );

        for ( let i = 0, _size_i = this.getSize(); i < _size_i; i++ ) {
            this.getContent( i ).doActionAfter( "event__compute__html", { "param__window": CHARACTERISTICS.WINDOW_KEY, "param__dom_element_parent": this.characteristic_table } );
        }
    }
};

SERVICE.CLASS.addPrototype( CHARACTERISTICS.Characteristics, CHARACTER.ContainerComponentInterface );
SERVICE.CLASS.addPrototype( CHARACTERISTICS.Characteristics, GS.OBJECT.CounterInterfaceV2 );


///**
// * @class CHARACTERISTICS.CharacteristicsBonuses
// * @extends CHARACTERISTICS.Characteristics
// */
//CHARACTERISTICS.CharacteristicsBonuses = function ( data ) {
//    this.init();
//    if ( data ) {
//        this.updateData( data );
//    }
//};
//CHARACTERISTICS.CharacteristicsBonuses.prototype = {
//    init             : function () {
//        CHARACTER.ContainerComponentInterface.prototype.init.call( this );
//    },
//    initCounterCommon: function () {
//        this.counters = {};
//        this.initCounter( GS.OBJECT.COUNTER_V2_CONST.TYPE.ERRORS );
//        this.initCounter( GS.OBJECT.COUNTER_V2_CONST.TYPE.WARNINGS );
//    },
//    //********************************************  EVENT LISTENER  **************************************************//
//    doActionAfter: function ( event_name, params ) {
//        CHARACTERISTICS.Characteristics.prototype.doActionAfter.call( this, event_name, params );
//    },
//    //********************************************  GETTER SETTER  **************************************************//
//    updateData: function ( data ) {
//        this.setNumber( data.number );
//        this.setChoices( data.choice );
//    },
//    setNumber : function ( to_set ) {
//        this.number = to_set;
//    },
//    setChoices: function ( to_set ) {
//        for ( let i = 0, _size_i = to_set.length; i < _size_i; i++ ) {
//            switch ( to_set[ i ] ) {
//                case "FREE":
//                    this.add( new CHARACTERISTICS.Characteristic( CHARACTERISTICS.FREE ) );
//                    break;
//                default:
//                    this.add( new CHARACTERISTICS.Characteristic( CHARACTERISTICS[ to_set[ i ] ] ) );
//                    break;
//            }
//        }
//    },
//    getUUID   : function () {
//        return "CHARACTERISTICS.Characteristics";
//    },
//    //********************************************  HTML  **************************************************//
//    computePopupDomElement: function ( params ) {
//        this.dom_element_popup = SERVICE.DOM.createElement( "div", { class: "gs-characteristics-bonuses" } );
//        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "label" }, "Nombre de choix : " + this.number ), this.dom_element_popup );
//
//        params[ "param__dom_element_parent" ] = this.dom_element_popup;
//        for ( let i = 0, _size_i = this.getSize(); i < _size_i; i++ ) {
//            this.getContent( i ).doActionAfter( "event__compute__html", params );
//        }
//    }
//};
//
//SERVICE.CLASS.addPrototype( CHARACTERISTICS.CharacteristicsBonuses, CHARACTERISTICS.Characteristics );
