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
        // The equipment journal : append-only lines { timestamp, action,
        // kind, value, label } recording every gesture on the inventory
        // (add, remove, edit, gift, loot pickup) — saved data, never
        // replayed, same contract as the coins journal
        this.journal                = [];
        this.last_journal_timestamp = 0;
        // Transient (never saved) : the refusal message of the last blocked
        // move out of the dream world — the window reads it once to feed back
        this.last_move_refusal      = null;
    },
    //********************************************  EVENT LISTENER  **************************************************//
    doActionAfter: function ( event_name, params ) {
        switch ( event_name ) {
            case "event__stuff__add": {
                let add_location = STUFF.getLocationData( params[ "param__stuff__location" ] ) ? params[ "param__stuff__location" ] : STUFF.DEFAULT_LOCATION;
                let add_dream    = !!params[ "param__stuff__dream_origin" ] || add_location === STUFF.DREAM_LOCATION;
                if ( !this._canAddStuff( params[ "param__stuff__kind" ], params[ "param__stuff__value" ], add_location, 1, !!params[ "param__stuff__unidentified" ], add_dream ) ) {
                    return;
                }
                this.addStuff( params[ "param__stuff__kind" ], params[ "param__stuff__value" ], params[ "param__stuff__location" ], params[ "param__stuff__comment" ], params[ "param__stuff__place" ], params[ "param__stuff__unidentified" ], add_dream );
                this._addJournalEntry( "add", params[ "param__stuff__kind" ], params[ "param__stuff__value" ], "Ajout : " + this._journalName( params[ "param__stuff__value" ], !!params[ "param__stuff__unidentified" ] ) + " → " + STUFF.getLocationData( add_location ).label + ( add_dream ? " (onirique)" : "" ) );
                return;
            }
            case "event__stuff__remove": {
                // A gift (« Donner à… ») rides the same remove with the
                // recipient name on the plat : it journals as a « Don »
                let to_name = params[ "param__stuff__to_name" ] || "";
                let removed_stuff = this.getStuffByAddress( params[ "param__stuff__kind" ], params[ "param__stuff__value" ], params[ "param__stuff__serial" ] );
                let journal_name  = this._journalName( params[ "param__stuff__value" ], removed_stuff ? removed_stuff.isUnidentified() : false );
                if ( to_name ) {
                    this._addJournalEntry( "transfer", params[ "param__stuff__kind" ], params[ "param__stuff__value" ], "Donné à " + to_name + " : " + journal_name );
                }
                else {
                    this._addJournalEntry( "remove", params[ "param__stuff__kind" ], params[ "param__stuff__value" ], "Retrait : " + journal_name );
                }
                if ( removed_stuff ) {
                    if ( removed_stuff.value === STUFF.BELT_ITEM_NAME ) {
                        this._returnBeltContent();
                    }
                    this.removeContent( removed_stuff.getUUID(), null, true );
                }
                return;
            }
            // A journal line is removed : the inventory is saved data, never
            // replayed from the journal — the log is only amputated
            case "event__stuffs_journal__remove_entry":
                this.removeJournalEntry( params[ "param__stuffs_journal_entry__uuid" ] );
                return;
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
                let equip_entry = this.getStuffByAddress( params[ "param__stuff__kind" ], params[ "param__stuff__value" ], params[ "param__stuff__serial" ] );
                // Consommable (trait « Consommable » du dataset) : le clic
                // l'envoie directement dans la ceinture à consommable si des
                // unités sont libres — sinon refus avec message, il reste au
                // sac (décision utilisateur 2026-12-28, même garde que les
                // autres chemins d'entrée en ceinture)
                if ( equip_entry && STUFFS.isConsumable( equip_entry.value ) ) {
                    if ( !this._canEnterLocation( equip_entry.value, equip_entry.quantity, STUFF.BELT_LOCATION, false ) ) {
                        return;
                    }
                    equip_entry.setData( "location", STUFF.BELT_LOCATION );
                    this._addJournalEntry( "edit", params[ "param__stuff__kind" ], params[ "param__stuff__value" ], "Équipé : " + this._journalName( params[ "param__stuff__value" ], equip_entry.isUnidentified() ) + " → " + STUFF.getLocationData( STUFF.BELT_LOCATION ).label );
                    return;
                }
                this.equipStuff( params[ "param__stuff__kind" ], params[ "param__stuff__value" ], params[ "param__stuff__serial" ] );
                this._addJournalEntry( "edit", params[ "param__stuff__kind" ], params[ "param__stuff__value" ], "Équipé : " + this._journalName( params[ "param__stuff__value" ], equip_entry ? equip_entry.isUnidentified() : false ) );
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
                    let journal_name = this._journalName( entry.value, entry.isUnidentified() );
                    if ( event_name === "event__stuff__set_location" ) {
                        // Règle onirique : seuls les objets oniriques entrent
                        // au Vestibule, un onirique ne s'entrepose qu'y
                        if ( !this._canMoveToLocation( entry, params[ "param__stuff__location" ] ) ) {
                            return;
                        }
                        if ( !this._canEnterLocation( entry.value, entry.quantity, params[ "param__stuff__location" ], entry.location === STUFF.BELT_LOCATION ) ) {
                            return;
                        }
                        // The belt is worn on the waist : any move out of
                        // « equipped » sends its content back to the backpack
                        if ( entry.value === STUFF.BELT_ITEM_NAME && params[ "param__stuff__location" ] !== STUFF.EQUIPPED_LOCATION ) {
                            this._returnBeltContent();
                        }
                        entry.setData( "location", params[ "param__stuff__location" ] );
                        if ( params[ "param__stuff__location" ] === "equipped" ) {
                            this._resolveEquipConflicts( entry );
                        }
                        this._addJournalEntry( "edit", params[ "param__stuff__kind" ], params[ "param__stuff__value" ], "Déplacé : " + journal_name + " → " + STUFF.getLocationData( params[ "param__stuff__location" ] ).label );
                    }
                    else if ( event_name === "event__stuff__edit_place" ) {
                        entry.setData( "place", params[ "param__stuff__place" ] );
                        this._addJournalEntry( "edit", params[ "param__stuff__kind" ], params[ "param__stuff__value" ], "Lieu : " + journal_name + " — " + ( params[ "param__stuff__place" ] || "(vide)" ) );
                    }
                    else if ( event_name === "event__stuff__edit_comment" ) {
                        entry.setData( "comment", params[ "param__stuff__comment" ] );
                        this._addJournalEntry( "edit", params[ "param__stuff__kind" ], params[ "param__stuff__value" ], "Commentaire : " + journal_name + ( params[ "param__stuff__comment" ] ? " — « " + params[ "param__stuff__comment" ] + " »" : " — vidé" ) );
                    }
                    else if ( event_name === "event__stuff__edit_characteristics" ) {
                        entry.setData( "characteristics", params[ "param__stuff__characteristics" ] );
                        this._addJournalEntry( "edit", params[ "param__stuff__kind" ], params[ "param__stuff__value" ], "Caractéristiques modifiées : " + journal_name );
                    }
                    else if ( event_name === "event__stuff__set_slot" ) {
                        entry.setSlot( params[ "param__stuff__slot" ] );
                        this._resolveEquipConflicts( entry );
                        let slot_data = STUFF.getSlotData( params[ "param__stuff__slot" ] );
                        this._addJournalEntry( "edit", params[ "param__stuff__kind" ], params[ "param__stuff__value" ], "Emplacement : " + journal_name + " — " + ( slot_data ? slot_data.label : params[ "param__stuff__slot" ] ) );
                    }
                    else if ( event_name === "event__stuff__edit_current_hp" ) {
                        // The −/+ buttons of the Combat schema send a
                        // delta, the edit popup sends an absolute value
                        if ( params[ "param__delta" ] !== undefined ) {
                            entry.setCurrentHp( entry.getCurrentHp() + parseInt( params[ "param__delta" ], 10 ) );
                            this._addJournalEntry( "edit", params[ "param__stuff__kind" ], params[ "param__stuff__value" ], "PV : " + journal_name + " (" + ( parseInt( params[ "param__delta" ], 10 ) >= 0 ? "+" : "" ) + parseInt( params[ "param__delta" ], 10 ) + ")" );
                        }
                        else {
                            entry.setCurrentHp( params[ "param__stuff__current_hp" ] );
                            this._addJournalEntry( "edit", params[ "param__stuff__kind" ], params[ "param__stuff__value" ], "PV : " + journal_name + " → " + entry.getCurrentHp() );
                        }
                    }
                    else {
                        entry.setData( "quantity", params[ "param__stuff__quantity" ] );
                        this._addJournalEntry( "edit", params[ "param__stuff__kind" ], params[ "param__stuff__value" ], "Quantité : " + journal_name + " × " + entry.quantity );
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
    getJournalEntries: function () {
        return this.journal;
    },
    removeJournalEntry: function ( entry_uuid ) {
        let timestamp = parseInt( entry_uuid, 10 );
        for ( let i = 0, _size_i = this.journal.length; i < _size_i; i++ ) {
            if ( this.journal[ i ].timestamp === timestamp ) {
                this.journal.splice( i, 1 );
                return;
            }
        }
    },
    // The name a journal line shows for a stuff : an UNIDENTIFIED item keeps
    // its mundane type only (« Pierre d'éternité (…) » -> « Pierre »), same
    // rule as the card and the loot line — the real name stays hidden until
    // the GM reveals it. The stored « value » key keeps the full name (data,
    // not display)
    _journalName: function ( value, is_unidentified ) {
        return is_unidentified ? STUFFS.mundaneNameOf( value ) : value;
    },
    // Appends one line to the equipment journal : the inventory entries are
    // saved data, the journal only records the gesture (never replayed)
    _addJournalEntry: function ( action, kind, value, label ) {
        let now = new Date().getTime();
        this.last_journal_timestamp = Math.max( now, this.last_journal_timestamp + 1 );
        this.journal.push( {
            "timestamp": this.last_journal_timestamp,
            "action"   : action,
            "kind"     : kind || "",
            "value"    : value || "",
            "label"    : label || ""
        } );
    },
    setData: function ( key, value ) {
        switch ( key ) {
            case "journal":
                this.journal                = Array.isArray( value ) ? value : [];
                this.last_journal_timestamp = 0;
                for ( let i = 0, _size_i = this.journal.length; i < _size_i; i++ ) {
                    this.last_journal_timestamp = Math.max( this.last_journal_timestamp, this.journal[ i ].timestamp || 0 );
                }
                break;
            default:
                console.warn( "[IGNORED DATA]", key, value );
        }
    },
    getLastMoveRefusal: function () {
        let to_return           = this.last_move_refusal;
        this.last_move_refusal  = null;
        return to_return;
    },
    // Règle onirique (2026-12-26) : un objet onirique (flag dream_origin,
    // permanent une fois posé) ne s'entrepose QUE dans le Vestibule des
    // songes — jamais dans l'Entreposé réel ; un objet réel ne se dépose
    // pas au Vestibule. Équipé / ceinture / sac à dos restent libres pour
    // tous. Le refus voyage dans le transitoire last_move_refusal
    _canMoveToLocation: function ( entry, target_location ) {
        if ( target_location === STUFF.DREAM_LOCATION && !entry.isDreamOrigin() ) {
            this.last_move_refusal = "Refusé : seuls les objets oniriques peuvent être déposés au Vestibule des songes.";
            return false;
        }
        if ( target_location === STUFF.STORED_LOCATION && entry.isDreamOrigin() ) {
            this.last_move_refusal = "Refusé : « " + entry.value + " » est onirique — il ne s'entrepose que dans le Vestibule des songes.";
            return false;
        }
        return true;
    },
    // Potion belt : consumables only, BELT_CAPACITY units max (a stack
    // counts its quantity) ; the refusal rides the same transient as the
    // dream world one. already_in_belt : the entry already sits in the
    // belt (re-selecting the belt changes nothing, no capacity re-check)
    _canEnterLocation: function ( value, quantity, location_key, already_in_belt ) {
        if ( location_key !== STUFF.BELT_LOCATION || already_in_belt ) {
            return true;
        }
        if ( !STUFFS.isConsumable( value ) ) {
            this.last_move_refusal = "Refusé : « " + value + " » n'est pas un consommable — la ceinture à consommable ne reçoit que les consommables (potions, huiles, poisons…).";
            return false;
        }
        if ( quantity + this.getBeltUnits() > STUFF.BELT_CAPACITY ) {
            this.last_move_refusal = "Refusé : la ceinture à consommable est pleine (" + STUFF.BELT_CAPACITY + " unités max, " + this.getBeltUnits() + " déjà chargées).";
            return false;
        }
        return true;
    },
    // Central guard of the add paths (library « + », loot pickup) : one
    // belt per character, and the belt rules when the target is the belt —
    // including a stack landing on an entry already in the belt
    _canAddStuff: function ( kind, value, location, quantity, unidentified, dream_origin, dream_free ) {
        if ( value === STUFF.BELT_ITEM_NAME ) {
            if ( this.getContentByUUID( "other__" + STUFF.BELT_ITEM_NAME ) ) {
                this.last_move_refusal = "Refusé : chaque personnage n'a qu'une ceinture à consommable.";
                return false;
            }
            return true;
        }
        let stackable = this._findStackable( kind, value, unidentified, location, dream_origin, dream_free );
        let target    = stackable ? stackable.location : location;
        return this._canEnterLocation( value, quantity || 1, target, false );
    },
    // The units loaded in the belt (a stack counts its quantity)
    getBeltUnits: function () {
        let units   = 0;
        let content = this.getStuffsByLocation( STUFF.BELT_LOCATION );
        for ( let i = 0, _size_i = content.length; i < _size_i; i++ ) {
            units += content[ i ].quantity;
        }
        return units;
    },
    // Every character owns a consumable belt (house rule) : granted at boot
    // and added on load when absent (existing saves) — idempotent
    ensureBeltPouch: function () {
        if ( this.getContentByUUID( "other__" + STUFF.BELT_ITEM_NAME ) ) {
            return;
        }
        // A save holding the belt under its former name keeps it (same slot,
        // same content) instead of getting a second belt
        let former = this.getContentByUUID( "other__" + STUFF.BELT_FORMER_ITEM_NAME );
        if ( former ) {
            this.removeContent( former.getUUID(), null, true );
            this.add( new CHARACTER.Stuff( "other", STUFF.BELT_ITEM_NAME, 1, former.location, former.comment, former.place, former.characteristics, former.slot, former.current_hp, former.unidentified, former.serial ) );
            return;
        }
        this.add( new CHARACTER.Stuff( "other", STUFF.BELT_ITEM_NAME, 1, STUFF.EQUIPPED_LOCATION, null, null, null, "belt", null, false, null ) );
    },
    // The belt is removed or stowed : its content returns to the backpack
    _returnBeltContent: function () {
        let content = this.getStuffsByLocation( STUFF.BELT_LOCATION );
        let units   = this.getBeltUnits();
        for ( let i = 0, _size_i = content.length; i < _size_i; i++ ) {
            content[ i ].setData( "location", STUFF.DEFAULT_LOCATION );
        }
        if ( content.length ) {
            this._addJournalEntry( "edit", "other", STUFF.BELT_ITEM_NAME, "Contenu de la ceinture rendu au sac à dos (" + units + " unité" + ( units > 1 ? "s" : "" ) + ")" );
        }
    },
    // The vestibule entries
    getDreamEntries: function () {
        return this.getStuffsByLocation( STUFF.DREAM_LOCATION );
    },
    // Every dream item : flagged dream_origin (gained in dream or via an
    // « onirique » loot, wherever it sits) or sitting in the vestibule —
    // snapshot for the end-of-dream sweep
    getDreamItems: function () {
        let to_return = [];
        for ( let i = 0, _size_i = this.getSize(); i < _size_i; i++ ) {
            let entry = this.getContent( i );
            if ( entry.location === STUFF.DREAM_LOCATION || entry.isDreamOrigin() ) {
                to_return.push( entry );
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
    // The stackable entry of a kind+value (light item holding a quantity).
    // When « unidentified » is given, only an entry in the SAME identification
    // state matches : an unidentified arrival never merges into an identified
    // pile (the « À identifier » flag would be lost) and vice versa. The
    // dream world and the real world never share a stack, whatever the
    // destination of the arrival
    _findStackable: function ( kind, value, unidentified, location, dream_origin, dream_free ) {
        let base = kind + "__" + value;
        for ( let i = 0, _size_i = this.getSize(); i < _size_i; i++ ) {
            let entry = this.getContent( i );
            let uuid  = entry.getUUID();
            if ( ( uuid === base || uuid.indexOf( base + "__" ) === 0 ) && entry.hasQuantity() ) {
                if ( ( entry.location === STUFF.DREAM_LOCATION ) !== ( location === STUFF.DREAM_LOCATION ) ) {
                    continue;
                }
                // Une pile onirique ne fusionne jamais avec une pile réelle
                if ( entry.isDreamOrigin() !== !!dream_origin ) {
                    continue;
                }
                // Une pile « onirique gratuit » ne fusionne jamais avec une
                // pile sans le flag (sinon la suppression à la Fin du rêve
                // emporterait des objets qui ne le portaient pas)
                if ( entry.isDreamFree() !== !!dream_free ) {
                    continue;
                }
                if ( unidentified !== undefined && entry.isUnidentified() !== !!unidentified ) {
                    continue;
                }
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

    addStuff: function ( kind, value, location, comment, place, unidentified, dream_origin ) {
        if ( !value ) {
            return;
        }
        let is_dream = !!dream_origin || location === STUFF.DREAM_LOCATION;
        // A stackable consumable counts one more unit on its entry — the
        // entry keeps its location, stacking does not move it. Only a pile
        // in the SAME identification state absorbs the arrival
        let stackable = this._findStackable( kind, value, !!unidentified, location, is_dream );
        if ( stackable && stackable.isConsumable() ) {
            stackable.setData( "quantity", stackable.quantity + 1 );
            return;
        }
        // Anything else lands as a DISTINCT entry with its own serial
        // (retour utilisateur 2026-12-16 : un objet porté ou d'encombrement
        // >= 1 n'a pas de quantité, deux exemplaires = deux entrées)
        let added_stuff = this.add( new CHARACTER.Stuff( kind, value, 1, location || STUFF.DEFAULT_LOCATION, comment, place, null, null, null, unidentified, this._nextSerialFor( kind, value ) ) );
        if ( added_stuff && is_dream ) {
            added_stuff.setData( "dream_origin", true );
        }
        if ( added_stuff && added_stuff.location === "equipped" ) {
            this._resolveEquipConflicts( added_stuff );
        }
    },
    // The loot pickup adds a whole QUANTITY at once (the plain add stacks
    // the consumables by one only)
    addStuffQuantity: function ( kind, value, quantity, location, unidentified, comment, price, dream_origin, dream_free ) {
        if ( !value ) {
            return;
        }
        let parsed = parseInt( quantity, 10 );
        if ( isNaN( parsed ) || parsed <= 0 ) {
            return;
        }
        let target_location = STUFF.getLocationData( location ) ? location : STUFF.DEFAULT_LOCATION;
        let is_dream        = !!dream_origin || target_location === STUFF.DREAM_LOCATION;
        let is_free         = !!dream_free;
        if ( !this._canAddStuff( kind, value, target_location, parsed, !!unidentified, is_dream, is_free ) ) {
            return;
        }
        this._addJournalEntry( "loot", kind, value, "Fouille : " + parsed + "× " + this._journalName( value, !!unidentified ) + ( comment ? " (" + comment + ")" : "" ) + ( target_location !== STUFF.DEFAULT_LOCATION ? " → " + STUFF.getLocationData( target_location ).label : "" ) + ( is_dream ? " (onirique)" : "" ) );
        // A light (bulk < 1), non-equipped item stacks its whole quantity
        // on a single entry ; anything else lands as N DISTINCT entries,
        // one per unit, each quantity 1 (retour utilisateur 2026-12-16)
        if ( STUFFS.hasQuantity( value, target_location ) ) {
            let existing = this._findStackable( kind, value, !!unidentified, target_location, is_dream, is_free );
            if ( existing ) {
                existing.setData( "quantity", existing.quantity + parsed );
                // La provenance de la DERNIÈRE prise remplace celle de la pile :
                // le nom joueur courant ne doit pas rester figé sur un ancien lot
                if ( comment && existing.comment !== comment ) {
                    existing.setData( "comment", comment );
                }
                // Même règle pour le prix du template : la dernière prise gagne
                if ( price && existing.price !== price ) {
                    existing.setData( "price", price );
                }
                return;
            }
            let added_stack = this.add( new CHARACTER.Stuff( kind, value, parsed, target_location, comment || null, null, null, null, null, unidentified, this._nextSerialFor( kind, value ) ) );
            if ( added_stack && is_dream ) {
                added_stack.setData( "dream_origin", true );
            }
            if ( added_stack && is_free ) {
                added_stack.setData( "dream_free", true );
            }
            if ( added_stack && price ) {
                added_stack.setData( "price", price );
            }
            return;
        }
        for ( let q = 0; q < parsed; q++ ) {
            let added_unit = this.add( new CHARACTER.Stuff( kind, value, 1, target_location, comment || null, null, null, null, null, unidentified, this._nextSerialFor( kind, value ) ) );
            if ( added_unit && is_dream ) {
                added_unit.setData( "dream_origin", true );
            }
            if ( added_unit && is_free ) {
                added_unit.setData( "dream_free", true );
            }
            if ( added_unit && price ) {
                added_unit.setData( "price", price );
            }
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
        let to_return              = {};
        to_return[ "stuffs" ]      = [];
        for ( let i = 0, _size_i = this.getSize(); i < _size_i; i++ ) {
            to_return[ "stuffs" ].push( this.getContent( i ).getDataToSave() );
        }
        to_return[ "stuffs_journal" ] = this.journal;
        return to_return;
    },
    //********************************************  UPDATE DATA   **************************************************//
    // Ajoute un objet à partir de son save COMPLET (transfert « Donner à… » :
    // l'objet arrive en loot chez le destinataire et n'est posé tel quel qu'à
    // la prise — au sac à dos, jamais directement équipé)
    addStuffFromData: function ( stuff_data, provenance, location ) {
        if ( !stuff_data || !stuff_data.value ) {
            return null;
        }
        let target_location = STUFF.getLocationData( location ) ? location : STUFF.DEFAULT_LOCATION;
        // A whole object received as a loot line (« Don de <donneur> » pris
        // dans les Notifications) : journaled as a pickup too
        this._addJournalEntry( "loot", stuff_data.kind, stuff_data.value, "Reçu : " + this._journalName( stuff_data.value, !!stuff_data.unidentified ) + ( provenance ? " (" + provenance + ")" : "" ) + ( target_location !== STUFF.DEFAULT_LOCATION ? " → " + STUFF.getLocationData( target_location ).label : "" ) );
        let added = this.add( new CHARACTER.Stuff(
            stuff_data.kind,
            stuff_data.value,
            stuff_data.quantity,
            target_location,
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
            added.setData( "dream_origin", !!stuff_data.dream_origin || target_location === STUFF.DREAM_LOCATION );
            added.setData( "dream_free", !!stuff_data.dream_free );
            added.setData( "price", stuff_data.price || null );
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
                if ( data[ i ][ "price" ] !== undefined ) {
                    current.setData( "price", data[ i ][ "price" ] );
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
                // Vieux saves : tout objet relu AU Vestibule est onirique
                // (le flag est permanent une fois posé)
                current.setData( "dream_origin", !!data[ i ][ "dream_origin" ] || location === STUFF.DREAM_LOCATION );
                current.setData( "dream_free", !!data[ i ][ "dream_free" ] );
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
