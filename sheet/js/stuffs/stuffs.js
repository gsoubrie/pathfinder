"use strict";
/**
 * @class CHARACTER.Stuffs
 * @extends OBJECT.InterfaceContainerHtml
 */
CHARACTER.Stuffs = function () {
    this.init();
};
CHARACTER.Stuffs.prototype = {
    init: function () {
        this.initContents();
        this.counters = {};
        this.initCounter( "bulk" );
        this.initCounter( GS.OBJECT.COUNTER_V2_CONST.TYPE.WARNINGS );
        this.initCounter( GS.OBJECT.COUNTER_V2_CONST.TYPE.ERRORS );
    },
    //********************************************  EVENT LISTENER  **************************************************//
    doActionAfter: function ( event_name, params ) {
        switch ( event_name ) {
            case "event__stuff__add": {
                this.addStuff( params[ "param__stuff__kind" ], params[ "param__stuff__value" ], params[ "param__stuff__location" ], params[ "param__stuff__comment" ], params[ "param__stuff__place" ], params[ "param__stuff__unidentified" ] );
                return;
            }
            case "event__stuff__remove": {
                let removed_stuff = this.getStuffByAddress( params[ "param__stuff__kind" ], params[ "param__stuff__value" ], params[ "param__stuff__serial" ] );
                if ( removed_stuff ) {
                    this.removeContent( removed_stuff.getUUID(), null, true );
                }
                return;
            }
            // The location of an entry moves it between the sections, the
            // place free text describes where a stored stuff sits, the
            // comment is edited in place, the quantity and the
            // characteristics overrides land by the edit popup (tout est
            // éditable — retour utilisateur)
            // The equip gesture (a click on a backpack card) : the entry
            // lands equipped, the schema case rules apply (exchange with
            // the piece on the same case, a two-handed weapon takes both
            // hands and sends the shield back)
            case "event__stuff__equip": {
                this.equipStuff( params[ "param__stuff__kind" ], params[ "param__stuff__value" ], params[ "param__stuff__serial" ] );
                return;
            }
            case "event__stuff__set_location":
            case "event__stuff__edit_place":
            case "event__stuff__edit_comment":
            case "event__stuff__edit_characteristics":
            case "event__stuff__edit_quantity":
            case "event__stuff__set_slot":
            case "event__stuff__edit_current_hp": {
                let entry = this.getStuffByAddress( params[ "param__stuff__kind" ], params[ "param__stuff__value" ], params[ "param__stuff__serial" ] );
                if ( entry ) {
                    if ( event_name === "event__stuff__set_location" ) {
                        entry.setData( "location", params[ "param__stuff__location" ] );
                        if ( params[ "param__stuff__location" ] === "equipped" ) {
                            this._resolveEquipConflicts( entry );
                        }
                    }
                    else if ( event_name === "event__stuff__edit_place" ) {
                        entry.setData( "place", params[ "param__stuff__place" ] );
                    }
                    else if ( event_name === "event__stuff__edit_comment" ) {
                        entry.setData( "comment", params[ "param__stuff__comment" ] );
                    }
                    else if ( event_name === "event__stuff__edit_characteristics" ) {
                        entry.setData( "characteristics", params[ "param__stuff__characteristics" ] );
                    }
                    else if ( event_name === "event__stuff__set_slot" ) {
                        entry.setSlot( params[ "param__stuff__slot" ] );
                        this._resolveEquipConflicts( entry );
                    }
                    else if ( event_name === "event__stuff__edit_current_hp" ) {
                        // The −/+ buttons of the Combat schema send a
                        // delta, the edit popup sends an absolute value
                        if ( params[ "param__delta" ] !== undefined ) {
                            entry.setCurrentHp( entry.getCurrentHp() + parseInt( params[ "param__delta" ], 10 ) );
                        }
                        else {
                            entry.setCurrentHp( params[ "param__stuff__current_hp" ] );
                        }
                    }
                    else {
                        entry.setData( "quantity", params[ "param__stuff__quantity" ] );
                    }
                }
                return;
            }
        }
    },
    //********************************************  GETTER SETTER  **************************************************//
    getUUID: function () {
        return "stuffs";
    },
    getStuffsByLocation: function ( location_key ) {
        let to_return = [];
        for ( let i = 0, _size_i = this.getSize(); i < _size_i; i++ ) {
            if ( this.getContent( i ).location === location_key ) {
                to_return.push( this.getContent( i ) );
            }
        }
        return to_return;
    },
    //********************************************  DATA   **************************************************//
    // The uuid of an entry address : kind__value for the canonical entry,
    // kind__value__<serial> for a DISTINCT duplicate (non-stackable item)
    stuffUUID: function ( kind, value, serial ) {
        if ( serial === null || serial === undefined || serial === "" ) {
            return kind + "__" + value;
        }
        return kind + "__" + value + "__" + serial;
    },
    // The entry an event addresses : the exact uuid when a serial rides the
    // plat, else the canonical entry, else the first duplicate (a lone
    // duplicate still answers the kind+value-only gestures)
    getStuffByAddress: function ( kind, value, serial ) {
        if ( serial !== null && serial !== undefined && serial !== "" ) {
            return this.getContentByUUID( this.stuffUUID( kind, value, serial ) );
        }
        let canonical = this.getContentByUUID( kind + "__" + value );
        if ( canonical ) {
            return canonical;
        }
        let prefix = kind + "__" + value + "__";
        for ( let i = 0, _size_i = this.getSize(); i < _size_i; i++ ) {
            let entry = this.getContent( i );
            if ( entry.getUUID().indexOf( prefix ) === 0 ) {
                return entry;
            }
        }
        return null;
    },
    // The first entry of a kind+value that can still hold a quantity
    // (light, not equipped) : the stacking target of an add
    _findStackable: function ( kind, value ) {
        let base = kind + "__" + value;
        for ( let i = 0, _size_i = this.getSize(); i < _size_i; i++ ) {
            let entry = this.getContent( i );
            let uuid  = entry.getUUID();
            if ( ( uuid === base || uuid.indexOf( base + "__" ) === 0 ) && entry.hasQuantity() ) {
                return entry;
            }
        }
        return null;
    },
    // The serial of the NEXT distinct entry of a kind+value : null when
    // none exists yet (the new entry becomes the canonical one), else the
    // current count of entries sharing the base
    _nextSerialFor: function ( kind, value ) {
        let count = 0;
        let base  = kind + "__" + value;
        for ( let i = 0, _size_i = this.getSize(); i < _size_i; i++ ) {
            let uuid = this.getContent( i ).getUUID();
            if ( uuid === base || uuid.indexOf( base + "__" ) === 0 ) {
                count++;
            }
        }
        return count === 0 ? null : count;
    },
    // The equip gesture : the entry lands equipped, then the schema case
    // rules apply (see _resolveEquipConflicts)
    equipStuff: function ( kind, value, serial ) {
        let entry = this.getStuffByAddress( kind, value, serial );
        if ( !entry ) {
            return;
        }
        entry.setData( "location", "equipped" );
        this._resolveEquipConflicts( entry );
    },
    // Schema case rules : two equipped pieces cannot share a case, a
    // two-handed weapon occupies Main + off-hand (the shield included) and
    // nothing of the hands cohabits with it
    _resolveEquipConflicts: function ( entry ) {
        if ( entry.location !== "equipped" ) {
            return;
        }
        if ( STUFFS.isTwoHanded( entry.value ) ) {
            this._unequipCases( [ "main", "off_hand" ], entry.getUUID() );
            return;
        }
        let case_key = STUFF.getSlotCase( entry.getSlot() );
        if ( case_key === "main" || case_key === "off_hand" ) {
            this._unequipTwoHanded( entry.getUUID() );
        }
        if ( case_key !== STUFF.NO_SLOT_KEY ) {
            this._unequipCases( [ case_key ], entry.getUUID() );
        }
    },
    _unequipCases: function ( case_keys, except_uuid ) {
        for ( let i = 0, _size_i = this.getSize(); i < _size_i; i++ ) {
            let other = this.getContent( i );
            if ( other.location === "equipped" && other.getUUID() !== except_uuid && case_keys.indexOf( STUFF.getSlotCase( other.getSlot() ) ) !== -1 ) {
                other.setData( "location", STUFF.DEFAULT_LOCATION );
            }
        }
    },
    _unequipTwoHanded: function ( except_uuid ) {
        for ( let i = 0, _size_i = this.getSize(); i < _size_i; i++ ) {
            let other = this.getContent( i );
            if ( other.location === "equipped" && other.getUUID() !== except_uuid && STUFFS.isTwoHanded( other.value ) ) {
                other.setData( "location", STUFF.DEFAULT_LOCATION );
            }
        }
    },
    // Relecture : applique la règle de case aux pièces équipées (vieux
    // saves avec deux armes dans la même main) — une arme à 2 mains
    // occupe Main + Main secondaire, sinon la première pièce de chaque
    // case gagne, les suivantes partent au sac à dos
    _resolveAllEquipConflicts: function () {
        let equipped  = this.getStuffsByLocation( "equipped" );
        let seen_case = {};
        for ( let i = 0, _size_i = equipped.length; i < _size_i; i++ ) {
            let entry = equipped[ i ];
            if ( STUFFS.isTwoHanded( entry.value ) ) {
                this._unequipCases( [ "main", "off_hand" ], entry.getUUID() );
                seen_case[ "main" ]     = entry.getUUID();
                seen_case[ "off_hand" ] = entry.getUUID();
                continue;
            }
            let case_key = STUFF.getSlotCase( entry.getSlot() );
            if ( case_key === STUFF.NO_SLOT_KEY ) {
                continue;
            }
            if ( seen_case[ case_key ] ) {
                entry.setData( "location", STUFF.DEFAULT_LOCATION );
                continue;
            }
            seen_case[ case_key ] = entry.getUUID();
        }
    },

    addStuff: function ( kind, value, location, comment, place, unidentified ) {
        if ( !value ) {
            return;
        }
        // A stackable consumable counts one more unit on its entry — the
        // entry keeps its location, stacking does not move it
        let stackable = this._findStackable( kind, value );
        if ( stackable && stackable.isConsumable() ) {
            stackable.setData( "quantity", stackable.quantity + 1 );
            return;
        }
        // Anything else lands as a DISTINCT entry with its own serial
        // (retour utilisateur 2026-12-16 : un objet porté ou d'encombrement
        // >= 1 n'a pas de quantité, deux exemplaires = deux entrées)
        let added_stuff = this.add( new CHARACTER.Stuff( kind, value, 1, location || STUFF.DEFAULT_LOCATION, comment, place, null, null, null, unidentified, this._nextSerialFor( kind, value ) ) );
        if ( added_stuff && added_stuff.location === "equipped" ) {
            this._resolveEquipConflicts( added_stuff );
        }
    },
    // The loot pickup adds a whole QUANTITY at once (the plain add stacks
    // the consumables by one only)
    addStuffQuantity: function ( kind, value, quantity, location, unidentified, comment ) {
        if ( !value ) {
            return;
        }
        let parsed = parseInt( quantity, 10 );
        if ( isNaN( parsed ) || parsed <= 0 ) {
            return;
        }
        let target_location = location || STUFF.DEFAULT_LOCATION;
        // A light (bulk < 1), non-equipped item stacks its whole quantity
        // on a single entry ; anything else lands as N DISTINCT entries,
        // one per unit, each quantity 1 (retour utilisateur 2026-12-16)
        if ( STUFFS.hasQuantity( value, target_location ) ) {
            let existing = this._findStackable( kind, value );
            if ( existing ) {
                existing.setData( "quantity", existing.quantity + parsed );
                // la provenance suit la pile si elle n'a pas encore de commentaire
                if ( comment && !existing.comment ) {
                    existing.setData( "comment", comment );
                }
                return;
            }
            this.add( new CHARACTER.Stuff( kind, value, parsed, target_location, comment || null, null, null, null, null, unidentified, this._nextSerialFor( kind, value ) ) );
            return;
        }
        for ( let q = 0; q < parsed; q++ ) {
            this.add( new CHARACTER.Stuff( kind, value, 1, target_location, comment || null, null, null, null, null, unidentified, this._nextSerialFor( kind, value ) ) );
        }
    },
    // The bulk of the asked locations only : the bar counts the carried
    // stuff (STUFF.CARRIED_LOCATIONS), the stored section carries its own
    getBulkTotal: function ( location_keys ) {
        let bulk_equipped = 0;
        let bulk_rest     = 0;
        for ( let i = 0, _size_i = this.getSize(); i < _size_i; i++ ) {
            let _stuff = this.getContent( i );
            if ( location_keys.indexOf( _stuff.location ) === -1 ) {
                continue;
            }
            if ( _stuff.location === STUFF.EQUIPPED_LOCATION ) {
                bulk_equipped += STUFFS.getEntryBulk( _stuff );
            } else {
                bulk_rest += STUFFS.getEntryBulk( _stuff );
            }
        }
        // Règle maison : seul l'équipement porté SUR SOI compte pour moitié
        // moins, arrondi à l'inférieur (le sac à dos garde son poids plein,
        // l'entreposé aussi et reste hors de la barre)
        return Math.round( ( bulk_rest + STUFFS.getCarriedBulk( bulk_equipped ) ) * 10 ) / 10;
    },
    // PF2 : the maximum bulk is 10 + the Strength modifier
    getBulkMax: function ( character_object ) {
        let for_modifier = character_object.getCharacteristics().getContentByUUID( CHARACTERISTICS.FOR.key ).getModifierValue();
        return 10 + for_modifier;
    },
    // Pushes the carried bulk and its state on the counters : the window
    // follows by itself (counter → window), nothing recalculates by hand.
    // over the max = warning, over twice the max = error (PF2 : no more move)
    pushBulkCounters: function ( character_object ) {
        let bulk_total = this.getBulkTotal( STUFF.CARRIED_LOCATIONS );
        let bulk_max   = this.getBulkMax( character_object );
        this.setCounterValue( "bulk", "carried_bulk", bulk_total );
        // Le max accompagne le total dans un compteur SÉPARÉ (le compteur
        // « bulk » de la fenêtre somme ses fils et ne doit porter QUE le
        // total) : un changement de Force qui ne bouge pas le total doit
        // quand meme rafraichir l'affichage (un compteur ne repousse que
        // sur changement de valeur)
        this.setCounterValue( "bulk_max", "carried_max", bulk_max );
        this.setCounterValue( GS.OBJECT.COUNTER_V2_CONST.TYPE.WARNINGS, "bulk_over", bulk_total > bulk_max ? 1 : 0 );
        this.setCounterValue( GS.OBJECT.COUNTER_V2_CONST.TYPE.ERRORS, "bulk_critical", bulk_total > 2 * bulk_max ? 1 : 0 );
    },
    //********************************************  SAVE   **************************************************//
    getDataToSave: function () {
        let to_return          = {};
        to_return[ "stuffs" ] = [];
        for ( let i = 0, _size_i = this.getSize(); i < _size_i; i++ ) {
            to_return[ "stuffs" ].push( this.getContent( i ).getDataToSave() );
        }
        return to_return;
    },
    //********************************************  UPDATE DATA   **************************************************//
    // Ajoute un objet à partir de son save COMPLET (transfert « Donner à… » :
    // l'objet arrive en loot chez le destinataire et n'est posé tel quel qu'à
    // la prise — au sac à dos, jamais directement équipé)
    addStuffFromData: function ( stuff_data, provenance ) {
        if ( !stuff_data || !stuff_data.value ) {
            return null;
        }
        let added = this.add( new CHARACTER.Stuff(
            stuff_data.kind,
            stuff_data.value,
            stuff_data.quantity,
            STUFF.DEFAULT_LOCATION,
            stuff_data.comment || provenance || null,
            stuff_data.place || null,
            stuff_data.characteristics || null,
            null,
            stuff_data.current_hp !== undefined ? stuff_data.current_hp : null,
            !!stuff_data.unidentified,
            this._nextSerialFor( stuff_data.kind, stuff_data.value )
        ) );
        if ( added ) {
            added.setData( "revealed_parts", stuff_data.revealed_parts || [] );
            added.setData( "identify_pending", !!stuff_data.identify_pending );
        }
        return added;
    },

    updateData: function ( data ) {
        if ( !data ) {
            return;
        }
        for ( let i = 0, _size_i = data.length; i < _size_i; i++ ) {
            // The saves of the worn era carry no location : worn reads
            // back equipped, the rest lands in the backpack
            let location = data[ i ][ "location" ] !== undefined ? data[ i ][ "location" ] : ( data[ i ][ "worn" ] ? "equipped" : STUFF.DEFAULT_LOCATION );
            let serial   = ( data[ i ][ "serial" ] === undefined || data[ i ][ "serial" ] === null || data[ i ][ "serial" ] === "" ) ? null : data[ i ][ "serial" ];
            let parsed_q  = parseInt( data[ i ][ "quantity" ], 10 );
            let saved_q   = !isNaN( parsed_q ) && parsed_q > 0 ? parsed_q : 1;
            // Règle maison (2026-12-16) à la relecture : un objet non
            // empilable (porté ou encombrement >= 1) se relit comme UN
            // exemplaire distinct par unité sauvegardée (les vieux saves
            // loot empilaient la quantité même sur une arme)
            let stackable = STUFFS.hasQuantity( data[ i ][ "value" ], location );
            let units     = stackable ? 1 : Math.max( 1, saved_q );
            for ( let u = 0; u < units; u++ ) {
                let entry_serial = u === 0 ? serial : this._nextSerialFor( data[ i ][ "kind" ], data[ i ][ "value" ] );
                let current      = this.getContentByUUID( this.stuffUUID( data[ i ][ "kind" ], data[ i ][ "value" ], entry_serial ) );
                if ( !current ) {
                    current = this.add( new CHARACTER.Stuff( data[ i ][ "kind" ], data[ i ][ "value" ], stackable ? saved_q : 1, location, data[ i ][ "comment" ], data[ i ][ "place" ], data[ i ][ "characteristics" ], null, null, undefined, entry_serial ) );
                }
                current.setData( "quantity", stackable ? saved_q : 1 );
                current.setData( "location", location );
                current.setData( "characteristics", data[ i ][ "characteristics" ] );
                current.setData( "place", data[ i ][ "place" ] );
                if ( data[ i ][ "comment" ] !== undefined ) {
                    current.setData( "comment", data[ i ][ "comment" ] );
                }
                if ( data[ i ][ "slot" ] !== undefined ) {
                    current.setData( "slot", data[ i ][ "slot" ] );
                }
                if ( data[ i ][ "current_hp" ] !== undefined ) {
                    current.setData( "current_hp", data[ i ][ "current_hp" ] );
                }
                current.setData( "unidentified", data[ i ][ "unidentified" ] );
                current.setData( "revealed_parts", data[ i ][ "revealed_parts" ] );
                current.setData( "identify_pending", data[ i ][ "identify_pending" ] );
            }
        }

        // Vieux saves : deux pièces peuvent partager une case (avant la
        // règle « une case = une pièce ») — à la relecture la règle
        // s'applique : la première pièce équipée de chaque case gagne,
        // les autres retournent au sac à dos
        this._resolveAllEquipConflicts();
    }
};

SERVICE.CLASS.addPrototype( CHARACTER.Stuffs, OBJECT.InterfaceContainerHtml );
SERVICE.CLASS.addPrototype( CHARACTER.Stuffs, GS.OBJECT.CounterInterfaceV2 );
