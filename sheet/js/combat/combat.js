"use strict";
/**
 * @class CHARACTER.Combat
 */
CHARACTER.Combat = function () {
    this.init();
};
CHARACTER.Combat.prototype = {
    init: function () {
    },
    //********************************************  GETTER SETTER  **************************************************//
    // The worn entries of a kind (the combat reads the equipped stuff only,
    // the backpack and the storage stay out of the fight)
    _getEquippedByKind: function ( character_object, kind_key ) {
        let to_return = [];
        let equipped  = character_object.getStuffs().getStuffsByLocation( "equipped" );
        for ( let i = 0, _size_i = equipped.length; i < _size_i; i++ ) {
            if ( equipped[ i ].getKind() === kind_key ) {
                to_return.push( equipped[ i ] );
            }
        }
        return to_return;
    },
    // The worn ARMOR : the shields ride the same kind, their Solidité tells
    // them apart ; several armors worn at once : the best item bonus
    // wins (the sheet wears ONE armor, the pick stays deterministic)
    getWornArmor: function ( character_object ) {
        let to_return = null;
        let worn      = this._getEquippedByKind( character_object, "armor" );
        for ( let i = 0, _size_i = worn.length; i < _size_i; i++ ) {
            if ( COMBAT.isShieldEntry( worn[ i ] ) ) {
                continue;
            }
            if ( !to_return ) {
                to_return = worn[ i ];
                continue;
            }
            let current_bonus = COMBAT.parseSignedNumber( to_return.getCharacteristicValue( COMBAT.ARMOR_BONUS_FIELD ) );
            let worn_bonus    = COMBAT.parseSignedNumber( worn[ i ].getCharacteristicValue( COMBAT.ARMOR_BONUS_FIELD ) );
            if ( ( worn_bonus || 0 ) > ( current_bonus || 0 ) ) {
                to_return = worn[ i ];
            }
        }
        return to_return;
    },
    getWornShield: function ( character_object ) {
        let worn = this._getEquippedByKind( character_object, "armor" );
        for ( let i = 0, _size_i = worn.length; i < _size_i; i++ ) {
            if ( COMBAT.isShieldEntry( worn[ i ] ) ) {
                return worn[ i ];
            }
        }
        return null;
    },
    //********************************************  ARMOR CLASS  **************************************************//
    // PF2 : CA = 10 + dexterity (capped by the worn armor) + the item bonus
    // of the armor + the proficiency bonus of the matching defense rank
    // (rank bonus + CHARACTER LEVEL ; untrained = +0, no level) ; no armor
    // worn : the unarmored rank drives the class, the dexterity stays
    // uncapped. Every step of the total is a source of the popup
    getArmorClassData: function ( character_object ) {
        let armor     = this.getWornArmor( character_object );
        let dex_value = character_object.getCharacteristics().getContentByUUID( CHARACTERISTICS.DEX.key );
        let dex_mod   = dex_value ? dex_value.getModifierValue() : 0;
        let dex_cap   = armor ? COMBAT.parseSignedNumber( armor.getCharacteristicValue( COMBAT.DEX_CAP_FIELD ) ) : null;
        let dex_used  = dex_cap !== null ? Math.min( dex_mod, dex_cap ) : dex_mod;
        let armor_bonus = armor ? ( COMBAT.parseSignedNumber( armor.getCharacteristicValue( COMBAT.ARMOR_BONUS_FIELD ) ) || 0 ) : 0;
        let defense_slot = armor ? ( COMBAT.ARMOR_CATEGORY_SLOTS[ armor.getCharacteristicValue( COMBAT.CATEGORY_FIELD ) ] || null ) : COMBAT.UNARMORED_DEFENSE_SLOT;
        let rank       = defense_slot ? character_object.getMasteries().getFinalRank( character_object, defense_slot ) : null;
        let rank_data  = rank ? MASTERY.getByShort( rank ) : null;
        // PF2 : le bonus de maîtrise n'est dû qu'à partir de Qualifié —
        // Inexpérimenté vaut +0, le niveau du personnage n'est pas ajouté
        let proficient = rank_data && rank_data.short !== "I";
        let level      = proficient ? character_object.getLevel() : 0;
        let rank_bonus = proficient ? rank_data.bonus : 0;
        let sources    = [
            { "value": COMBAT.BASE_ARMOR_CLASS, "text": "Base" },
            { "value": dex_used,                "text": "Dextérité" }
        ];
        if ( armor_bonus ) {
            sources.push( { "value": armor_bonus, "text": armor.value } );
        }
        if ( level ) {
            sources.push( { "value": level, "text": "Niveau" } );
        }
        if ( rank_bonus ) {
            sources.push( {
                "value": rank_bonus,
                "text" : MASTERY.getSlotLabel( defense_slot ) + " " + rank_data.label
            } );
        }
        // Les effets activables sur la CA s'ajoutent au total et citent
        // leurs sources dans la popup
        let effect_bonus = character_object.getEffects().getActiveBonusByField( "ca" );
        if ( effect_bonus.value ) {
            let effect_names = [];
            for ( let e = 0, _size_e = effect_bonus.contributions.length; e < _size_e; e++ ) {
                effect_names.push( effect_bonus.contributions[ e ].name );
            }
            sources.push( { "value": effect_bonus.value, "text": effect_names.join( ", " ) } );
        }
        return {
            "value"      : COMBAT.BASE_ARMOR_CLASS + dex_used + armor_bonus + level + rank_bonus + effect_bonus.value,
            "rank"       : rank,
            "armor"      : armor,
            "dex_used"   : dex_used,
            "sources"    : sources,
            "shield"     : this.getWornShield( character_object )
        };
    },
    getArmorClassInformationData: function ( character_object ) {
        let armor_class = this.getArmorClassData( character_object );
        return {
            "id"                 : "character__armor_class",
            "category"           : "armor_class",
            "text"               : "Classe d'armure",
            "armor_class"        : armor_class.value,
            "armor_class_sources": armor_class.sources
        };
    },
    //********************************************  EQUIPMENT  **************************************************//
    // The Combat tab draws the character schema : one row per body slot
    // (STUFF.SLOTS order, every slot shows, empty ones read "—"), the
    // equipped entries grouped by their slot, the "affixed/etched" pieces
    // listed under their host. Each item carries its durability when it
    // owns HP (the shields) : current/max/hardness/BT
    getEquipmentSlotsData: function ( character_object ) {
        let equipped  = character_object.getStuffs().getStuffsByLocation( "equipped" );
        let by_slot   = {};
        for ( let i = 0, _size_i = equipped.length; i < _size_i; i++ ) {
            let slot_key = equipped[ i ].getSlot() || STUFF.NO_SLOT_KEY;
            let host_key = STUFF.getHostBodySlot( slot_key );
            if ( host_key ) {
                slot_key = host_key;
            }
            if ( !by_slot[ slot_key ] ) {
                by_slot[ slot_key ] = [];
            }
            by_slot[ slot_key ].push( {
                "entry"    : equipped[ i ],
                "is_host"  : !!host_key,
                "slot_key" : equipped[ i ].getSlot()
            } );
        }
        let to_return = [];
        // The pieces without body slot get their own "--" row at the end
        let slots_list = STUFF.SLOTS.concat( [ { "key": STUFF.NO_SLOT_KEY, "label": STUFF.NO_SLOT_LABEL } ] );
        for ( let s = 0, _size_s = slots_list.length; s < _size_s; s++ ) {
            let slot_data = slots_list[ s ];
            let items     = by_slot[ slot_data.key ] || [];
            // The hosts ride under their host item, the direct pieces first
            items.sort( function ( item_a, item_b ) {
                return ( item_a.is_host ? 1 : 0 ) - ( item_b.is_host ? 1 : 0 );
            } );
            let slot_items = [];
            for ( let m = 0, _size_m = items.length; m < _size_m; m++ ) {
                if ( items[ m ].is_host ) {
                    continue;
                }
                let hosts = [];
                for ( let h = 0, _size_h = items.length; h < _size_h; h++ ) {
                    if ( items[ h ].is_host && STUFF.getHostBodySlot( items[ h ].slot_key ) === slot_data.key ) {
                        hosts.push( items[ h ].entry );
                    }
                }
                slot_items.push( {
                    "entry": items[ m ].entry,
                    "hosts": hosts,
                    "hp"   : items[ m ].entry.hasDurability() ? {
                        "current"  : items[ m ].entry.getCurrentHp(),
                        "max"      : items[ m ].entry.getMaxHp(),
                        "hardness" : items[ m ].entry.getHardness(),
                        "bt"       : items[ m ].entry.getBreakThreshold()
                    } : null
                } );
            }
            // A host slot with no direct piece still shows (the rune on an
            // armor the character carries in the backpack does not — only
            // the EQUIPPED pieces are here)
            let orphan_hosts = [];
            for ( let m = 0, _size_m = items.length; m < _size_m; m++ ) {
                if ( items[ m ].is_host ) {
                    orphan_hosts.push( items[ m ].entry );
                }
            }
            to_return.push( {
                "slot_key": slot_data.key,
                "label"   : slot_data.label,
                "items"   : slot_items,
                "orphan_hosts": orphan_hosts.length && !slot_items.length ? orphan_hosts : []
            } );
        }
        return to_return;
    },

    //********************************************  ATTACKS  **************************************************//
    // The strike lines : the fist first, then every EQUIPPED weapon. The roll
    // = level + ability modifier + the profiency bonus of the category slot
    getAttackLines: function ( character_object ) {
        let to_return = [
            {
                "name"         : COMBAT.UNARMED_NAME,
                "slot"         : COMBAT.UNARMED_SLOT,
                "characteristic": COMBAT.UNARMED_CHARACTERISTIC,
                "damage"       : COMBAT.UNARMED_DAMAGE,
                "is_stuff"     : false
            }
        ];
        let weapons = this._getEquippedByKind( character_object, "weapon" );
        for ( let i = 0, _size_i = weapons.length; i < _size_i; i++ ) {
            to_return.push( {
                "name"         : weapons[ i ].value,
                "slot"         : this._getWeaponSlot( weapons[ i ] ),
                "characteristic": this._getWeaponCharacteristic( weapons[ i ] ),
                "damage"       : weapons[ i ].getCharacteristicValue( COMBAT.DAMAGE_FIELD ),
                "traits"       : STUFFS.getTraits( weapons[ i ].value ),
                "is_stuff"     : true
            } );
        }
        // The natural attacks (ancestry, feats, any manual attack) ride the
        // unarmed slot : in PF2 they are unarmed strikes. Their adjustment
        // value carries "name — damage — characteristic key — traits, …"
        // (the traits part is optional, old saves carry three parts only)
        let natural_attacks = character_object.getAdjustments().getEntriesByKind( "attack", character_object );
        for ( let i = 0, _size_i = natural_attacks.length; i < _size_i; i++ ) {
            let parts  = natural_attacks[ i ].value.split( " — " );
            let traits = parts[ 3 ] ? parts[ 3 ].split( "," ).map( function ( t ) { return t.trim(); } ).filter( function ( t ) { return !!t; } ) : [];
            let chosen = parts[ 2 ] || COMBAT.MELEE_CHARACTERISTIC;
            to_return.push( {
                "name"         : parts[ 0 ],
                "slot"         : COMBAT.UNARMED_SLOT,
                "characteristic": this._resolveNaturalCharacteristic( character_object, chosen, traits ),
                "damage"       : parts[ 1 ] || "",
                "traits"       : traits,
                "is_stuff"     : false
            } );
        }
        return to_return;
    },

    // Finesse trait on a natural attack : the strike may use Dexterity
    // instead of Strength when its modifier is higher (PF2 finesse rule)
    _resolveNaturalCharacteristic: function ( character_object, chosen_key, traits ) {
        if ( chosen_key !== COMBAT.MELEE_CHARACTERISTIC || traits.indexOf( COMBAT.FINESSE_TRAIT ) === -1 ) {
            return chosen_key;
        }
        let characteristics = character_object.getCharacteristics();
        let for_value       = characteristics.getContentByUUID( COMBAT.MELEE_CHARACTERISTIC );
        let dex_value       = characteristics.getContentByUUID( COMBAT.RANGED_CHARACTERISTIC );
        let for_mod         = for_value ? for_value.getModifierValue() : 0;
        let dex_mod         = dex_value ? dex_value.getModifierValue() : 0;
        return dex_mod > for_mod ? COMBAT.RANGED_CHARACTERISTIC : chosen_key;
    },
    _getWeaponSlot: function ( weapon ) {
        if ( weapon.getCharacteristicValue( COMBAT.GROUP_FIELD ) === COMBAT.BOMB_GROUP ) {
            return COMBAT.BOMB_SLOT;
        }
        return COMBAT.WEAPON_CATEGORY_SLOTS[ weapon.getCharacteristicValue( COMBAT.CATEGORY_FIELD ) ] || null;
    },
    // The bombs and the ranged weapons roll on Dexterity, the finesse ones
    // read their trait, the melee defaults to Strength
    _getWeaponCharacteristic: function ( weapon ) {
        if ( weapon.getCharacteristicValue( COMBAT.GROUP_FIELD ) === COMBAT.BOMB_GROUP ) {
            return COMBAT.RANGED_CHARACTERISTIC;
        }
        if ( weapon.getCharacteristicValue( COMBAT.RANGE_FIELD ) !== null ) {
            return COMBAT.RANGED_CHARACTERISTIC;
        }
        if ( STUFFS.hasTrait( weapon.value, COMBAT.FINESSE_TRAIT ) ) {
            return COMBAT.RANGED_CHARACTERISTIC;
        }
        return COMBAT.MELEE_CHARACTERISTIC;
    },
    getAttackRoll: function ( character_object, attack_line ) {
        return character_object.getMasteries().getRollModifier( character_object, {
            "slot"         : attack_line.slot,
            "characteristic": attack_line.characteristic
        } );
    },
    //********************************************  SPELLCASTING  **************************************************//
    // The spellcasting lines ride ONLY when the character owns the ranks (a
    // fighter never sees them) ; the key characteristic is the one of the
    // highest class — the class carries its key as its bonus choice
    getSpellcastingLines: function ( character_object ) {
        let masteries  = character_object.getMasteries();
        let attack_rank = masteries.getFinalRank( character_object, "spell_attack" );
        let dc_rank     = masteries.getFinalRank( character_object, "spell_dc" );
        if ( !attack_rank && !dc_rank) {
            return [];
        }
        let key_characteristic = this._getSpellcastingCharacteristic( character_object );
        let to_return          = [];
        if ( attack_rank ) {
            to_return.push( {
                "label"        : "Attaque de sort",
                "slot"         : "spell_attack",
                "characteristic": key_characteristic,
                "rank"         : attack_rank,
                "value"        : character_object.getMasteries().getRollModifier( character_object, { "slot": "spell_attack", "characteristic": key_characteristic } )
            } );
        }
        if ( dc_rank ) {
            let dc_value = COMBAT.BASE_ARMOR_CLASS + character_object.getLevel();
            let dc_characteristic = character_object.getCharacteristics().getContentByUUID( key_characteristic );
            dc_value += dc_characteristic ? dc_characteristic.getModifierValue() : 0;
            dc_value += MASTERY.getByShort( dc_rank ).bonus;
            to_return.push( {
                "label"        : "DD des sorts",
                "slot"         : "spell_dc",
                "characteristic": key_characteristic,
                "rank"         : dc_rank,
                "value"        : dc_value
            } );
        }
        return to_return;
    },
    _getSpellcastingCharacteristic: function ( character_object ) {
        let class_name  = character_object.getClasses().getHighestClassName();
        let class_data  = class_name ? CLASSES.getDataByName( class_name ) : null;
        let choices      = class_data && class_data.characteristics_bonus ? class_data.characteristics_bonus.choice : [];
        for ( let i = 0, _size_i = choices.length; i < _size_i; i++ ) {
            if ( choices[ i ] !== "FREE" ) {
                return choices[ i ];
            }
        }
        return CHARACTERISTICS.INT.key;
    },
    //********************************************  REMAINING SPELLS  **************************************************//
    // The remaining spells of the activity modes (exploration/intermède) :
    // one entry per PREPARED and UNSPENT daily slot (the castable ones), with
    // its rank — the cantrips are at will, never listed. Null when the
    // character owns no spell slot at all (a fighter never sees the zone)
    getRemainingSpellsData: function ( character_object ) {

        let spell_slots = character_object.getSpellSlots();
        if ( !spell_slots ) {
            return null;
        }
        let slots_data = spell_slots.getSlotsData( character_object );
        if ( !slots_data ) {
            return null;
        }
        let daily     = character_object.getDailyPreparation();
        let to_return = [];
        let _ranks    = Object.keys( slots_data.ranks ).sort( function ( rank_a, rank_b ) {
            return parseInt( rank_a, 10 ) - parseInt( rank_b, 10 );
        } );
        for ( let r = 0, _size_r = _ranks.length; r < _size_r; r++ ) {
            let rank  = _ranks[ r ];
            let count = slots_data.ranks[ rank ].count;
            for ( let i = 0; i < count; i++ ) {
                let value = daily.getSlotValue( rank, i );
                if ( value && !daily.isSpent( rank, i ) ) {
                    to_return.push( { "rank": parseInt( rank, 10 ), "index": i, "name": value } );
                }
            }
        }
        return to_return;
    },
    // The cantrips of the repertoire : at will, never prepared nor spent, so
    // never listed among the remaining spells — but shown in their own block
    // of the remaining-spells zone, under the window toggle
    // The ACTIVE cantrips (chosen in the spellbook with a toggle, at most
    // the cantrip slots of the class grid) : cast at will, so listed in
    // the remaining-spells zone WITHOUT any spend button
    getCantripsData: function ( character_object ) {
        let active    = character_object.getCantrips().getActive();
        let to_return = [];
        for ( let i = 0, _size_i = active.length; i < _size_i; i++ ) {
            if ( SPELLS.getNatureKeyOfName( active[ i ] ) === "cantrip" ) {
                to_return.push( { "name": active[ i ] } );
            }
        }
        to_return.sort( function ( cantrip_a, cantrip_b ) {
            return cantrip_a.name.localeCompare( cantrip_b.name, "fr" );
        } );
        return to_return;
    },
    //********************************************  ACTIONS  **************************************************//
    // The lines of the Actions zone : the basic combat actions plus the
    // character's own "action" adjustments the compendium identifies as
    // combat actions, deduplicated by name, grouped by section. An
    // adjustment the compendium does not know is not identifiable as a
    // combat action : it stays on the General tab only
    getActionLines: function ( character_object ) {
        let sections_by_key = {};
        let seen_names      = {};
        for ( let i = 0, _size_i = COMBAT.ACTION_SECTIONS.length; i < _size_i; i++ ) {
            let section_data = COMBAT.ACTION_SECTIONS[ i ];
            sections_by_key[ section_data.key ] = { "key": section_data.key, "label": section_data.label, "lines": [] };
        }
        for ( let i = 0, _size_i = COMBAT.BASIC_ACTIONS.length; i < _size_i; i++ ) {
            this._pushActionLine( sections_by_key, seen_names, COMBAT.BASIC_ACTIONS[ i ] );
        }
        let action_values = character_object.getAdjustments().getValuesByKind( "action", character_object );
        for ( let i = 0, _size_i = action_values.length; i < _size_i; i++ ) {
            let action_data = OBJECT.getActionInformation( action_values[ i ] );
            if ( !action_data || !OBJECT.isCombatAction( action_data ) ) {
                continue;
            }
            this._pushActionLine( sections_by_key, seen_names, action_values[ i ] );
        }
        // PF2 : a worn, not destroyed shield unlocks its two own actions
        let shield = this.getWornShield( character_object );
        if ( shield && shield.getCurrentHp() > 0 ) {
            for ( let i = 0, _size_i = COMBAT.SHIELD_ACTIONS.length; i < _size_i; i++ ) {
                this._pushActionLine( sections_by_key, seen_names, COMBAT.SHIELD_ACTIONS[ i ].name, COMBAT.SHIELD_ACTIONS[ i ] );
            }
        }
        let to_return = [];
        for ( let i = 0, _size_i = COMBAT.ACTION_SECTIONS.length; i < _size_i; i++ ) {
            let section = sections_by_key[ COMBAT.ACTION_SECTIONS[ i ].key ];
            if ( !section.lines.length ) {
                continue;
            }
            section.lines.sort( function ( line_a, line_b ) {
                return line_a.name.localeCompare( line_b.name, "fr" );
            } );
            to_return.push( section );
        }
        return to_return;
    },
    //********************************************  CONDITIONAL SAVE BONUSES  **************************************************//
    // The active conditional bonuses of a save slot (display only : the
    // roll stays raw). The source is active when the character owns it :
    // the legacy by name today, feats/stuffs when their data arrive
    getSaveBonusMarkers: function ( character_object, save_slot ) {
        let to_return = [];
        for ( let i = 0, _size_i = COMBAT.CONDITIONAL_BONUSES.length; i < _size_i; i++ ) {
            let bonus = COMBAT.CONDITIONAL_BONUSES[ i ];
            if ( bonus.slots.indexOf( save_slot ) === -1 ) {
                continue;
            }
            if ( !this._isBonusSourceActive( character_object, bonus ) ) {
                continue;
            }
            to_return.push( {
                "value"       : bonus.value,
                "type"        : bonus.type,
                "source_label": bonus.source_name,
                "label"       : bonus.label,
                "actions"     : bonus.actions
            } );
        }
        return to_return;
    },
    _isBonusSourceActive: function ( character_object, bonus ) {
        if ( bonus.source === "legacy" ) {
            let legacy = character_object.getRace().getLegacy();
            return !!legacy && legacy.getValue() === bonus.source_name;
        }
        return false;
    },
    // The popup data of the "*" marker of a save slot : rebuilt at each
    // opening (character state), patron of the health popup
    getSaveBonusInformationData: function ( character_object, save_slot ) {
        let save_data = null;
        for ( let i = 0, _size_i = COMBAT.SAVES.length; i < _size_i; i++ ) {
            if ( COMBAT.SAVES[ i ].slot === save_slot ) {
                save_data = COMBAT.SAVES[ i ];
            }
        }
        return {
            "id"      : "character__save_bonus__" + save_slot,
            "category": "save_bonus",
            "text"    : save_data ? save_data.label : save_slot,
            "slot"    : save_slot,
            "bonuses" : this.getSaveBonusMarkers( character_object, save_slot )
        };
    },
    // extra : hand-written card entry (SHIELD_ACTIONS) for a name the
    // compendium does not know as a combat action — it carries the uuid and
    // may carry the cost/section the scraped entry cannot provide
    _buildActionLineData: function ( action_name, extra ) {
        let action_data = OBJECT.getActionInformation( action_name );
        let cost_label  = action_data && OBJECT.ACTION_COST_LABELS[ action_data.action_cost ] !== undefined ? OBJECT.ACTION_COST_LABELS[ action_data.action_cost ]
            : ( extra && extra.cost !== undefined ? OBJECT.ACTION_COST_LABELS[ extra.cost ] : undefined );
        return {
            "name"       : action_name,
            "cost_label" : cost_label || "—",
            "traits"     : action_data && action_data.traits ? action_data.traits : [],
            "known"      : !!( action_data || extra ),
            "by_uuid"    : !!( extra && !action_data ),
            "uuid"       : extra && extra.uuid ? extra.uuid : ( action_data ? action_data.id : null ),
            "section_key": extra && extra.section_key ? extra.section_key : null
        };
    },

    _pushActionLine: function ( sections_by_key, seen_names, action_name, extra ) {
        let seen_key = action_name.toLowerCase();
        if ( seen_names[ seen_key ] ) {
            return;
        }
        seen_names[ seen_key ] = true;
        let line         = this._buildActionLineData( action_name, extra );
        line.section_key = line.section_key || COMBAT.getActionSectionKey( OBJECT.getActionInformation( action_name ) );
        sections_by_key[ line.section_key ].lines.push( line );
    },

    //********************************************  MODE TABS  **************************************************//
    // The activity lines of an Exploration/Intermède tab : the hand-written
    // card of the COMMON activities of the mode (COMBAT.MODE_COMMON_ACTIONS,
    // the scraped compendium also lists campaign/feat activities), filtered
    // by the PF2 requirements (a trained skill most of the time, see
    // isCommonActivityAvailable), PLUS the character's own "action"
    // adjustments carrying the mode trait (dedup by name, never filtered :
    // the character chose them), sorted by name. An adjustment the compendium
    // does not know has no mode trait : it stays on the General tab only
    // Whether a line of the common card is available to the character (PF2 :
    // most exploration/downtime activities require a TRAINED skill — the
    // hand-written requirement card survives the re-scrap, the scraped
    // "required" fields are empty for these). No card entry = always available
    isCommonActivityAvailable: function ( character_object, action_name ) {
        let requirement = COMBAT.MODE_ACTION_REQUIREMENTS[ action_name ];
        if ( !requirement ) {
            return true;
        }
        let masteries = character_object.getMasteries();
        if ( requirement.spell ) {
            return !!masteries.getFinalRank( character_object, "spell_attack" ) || !!masteries.getFinalRank( character_object, "spell_dc" );
        }
        let skill_labels = requirement.skills;
        if ( requirement.any_skill ) {
            skill_labels = [];
            let _keys = Object.keys( SKILLS.LIST );
            for ( let i = 0, _size_i = _keys.length; i < _size_i; i++ ) {
                skill_labels.push( SKILLS.LIST[ _keys[ i ] ].label );
            }
        }
        for ( let i = 0, _size_i = ( skill_labels || [] ).length; i < _size_i; i++ ) {
            let rank = masteries.getFinalRank( character_object, MASTERY.getSkillSlot( skill_labels[ i ] ) );
            if ( rank && MASTERY.ORDER[ rank ] >= MASTERY.ORDER[ COMBAT.MIN_ACTIVITY_RANK ] ) {
                return true;
            }
        }
        return false;
    },

    getModeActivityLines: function ( character_object, mode_key ) {
        let tab = COMBAT.getModeTab( mode_key );
        if ( !tab || !tab.trait ) {
            return [];
        }
        let to_return  = [];
        let seen_names = {};
        let base_names = COMBAT.MODE_COMMON_ACTIONS[ mode_key ] || [];
        for ( let i = 0, _size_i = base_names.length; i < _size_i; i++ ) {
            if ( !this.isCommonActivityAvailable( character_object, base_names[ i ] ) ) {
                continue;
            }
            seen_names[ base_names[ i ].toLowerCase() ] = true;
            let line         = this._buildActionLineData( base_names[ i ] );
            line.section_key = mode_key;
            to_return.push( line );
        }
        let action_values = character_object.getAdjustments().getValuesByKind( "action", character_object );
        for ( let i = 0, _size_i = action_values.length; i < _size_i; i++ ) {
            let action_data = OBJECT.getActionInformation( action_values[ i ] );
            if ( !action_data || ( action_data.traits || [] ).indexOf( tab.trait ) === -1 ) {
                continue;
            }
            let seen_key = action_values[ i ].toLowerCase();
            if ( seen_names[ seen_key ] ) {
                continue;
            }
            seen_names[ seen_key ] = true;
            let line         = this._buildActionLineData( action_values[ i ] );
            line.section_key = mode_key;
            to_return.push( line );
        }
        to_return.sort( function ( line_a, line_b ) {
            return line_a.name.localeCompare( line_b.name, "fr" );
        } );
        return to_return;
    },

    // The sections of the action column for a mode tab : the combat sections
    // for "combat", a single part for the activity modes (the count rides the
    // title)
    getModeSections: function ( character_object, mode_key ) {
        if ( mode_key === "combat" ) {
            return this.getActionLines( character_object );
        }
        let tab = COMBAT.getModeTab( mode_key );
        if ( !tab ) {
            return [];
        }
        let lines = this.getModeActivityLines( character_object, mode_key );
        if ( !lines.length ) {
            return [];
        }
        let label = mode_key === "exploration" ? "Activités d'exploration" : "Activités d'intermède";
        return [ { "key": mode_key, "label": label + " (" + lines.length + ")", "lines": lines } ];
    }
};
