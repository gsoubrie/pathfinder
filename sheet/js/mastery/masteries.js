"use strict";

/**
 * @class CHARACTER.Masteries
 */
CHARACTER.Masteries = function () {
    this.init();
};
CHARACTER.Masteries.prototype = {
    init: function () {
    },
    //********************************************  GETTER SETTER  **************************************************//
    getFinalRank: function ( character_object, slot ) {
        let to_return = null;
        let sources   = this.getRankContributions( character_object );
        for ( let i = 0, _size_i = sources.length; i < _size_i; i++ ) {
            if ( sources[ i ].slot === slot ) {
                to_return = MASTERY.getHigherRank( to_return, sources[ i ].rank );
            }
        }
        return to_return;
    },
    getRollModifier: function ( character_object, roll ) {
        let rank           = this.getFinalRank( character_object, roll.slot );
        let rank_bonus     = rank ? MASTERY.getByShort( rank ).bonus : 0;
        let characteristic = character_object.getCharacteristics().getContentByUUID( roll.characteristic );
        return character_object.getLevel() + ( characteristic ? characteristic.getModifierValue() : 0 ) + rank_bonus;
    },
    // Rank of every skill of the game, by display label: the skill feat
    // prerequisites are written against labels
    getSkillRanksByLabel: function ( character_object ) {
        let to_return = {};
        let _keys     = Object.keys( SKILLS.LIST );
        for ( let i = 0, _size_i = _keys.length; i < _size_i; i++ ) {
            let skill_label = SKILLS.LIST[ _keys[ i ] ].label;
            to_return[ skill_label ] = this.getFinalRank( character_object, MASTERY.getSkillSlot( skill_label ) );
        }
        return to_return;
    },
    getRankContributions: function ( character_object ) {
        let params = { "param__rank_contributions": [], "param__current_character__object": character_object };
        character_object.doActionAfter( "event__get__rank_contributions", params );
        return this._resolveRankIncreases( params[ "param__rank_contributions" ] );
    },
    // A skill increase line pushes its slot without rank: the granted rank
    // derives from the skill's current rank and the level of the increase
    _resolveRankIncreases: function ( contributions ) {
        let to_return          = [];
        let base_rank_by_slot   = {};
        let increases_by_slot  = {};
        for ( let i = 0, _size_i = contributions.length; i < _size_i; i++ ) {
            let contribution = contributions[ i ];
            if ( contribution.skill_increase ) {
                let slot_list = increases_by_slot[ contribution.slot ] = increases_by_slot[ contribution.slot ] || [];
                slot_list.push( contribution );
                continue;
            }
            to_return.push( contribution );
            base_rank_by_slot[ contribution.slot ] = MASTERY.getHigherRank( base_rank_by_slot[ contribution.slot ], contribution.rank );
        }
        let _slots = Object.keys( increases_by_slot );
        for ( let s = 0, _size_s = _slots.length; s < _size_s; s++ ) {
            let slot       = _slots[ s ];
            let increases  = increases_by_slot[ slot ].sort( function ( increase_a, increase_b ) {
                return increase_a.level - increase_b.level;
            } );
            let current_rank = base_rank_by_slot[ slot ];
            for ( let i = 0, _size_i = increases.length; i < _size_i; i++ ) {
                current_rank = MASTERY.getIncreasedRank( current_rank, increases[ i ].level );
                to_return.push( {
                    slot  : slot,
                    rank  : current_rank,
                    label : MASTERY.getSlotLabel( slot ),
                    source: increases[ i ].source
                } );
            }
        }
        return to_return;
    },
    getDataBySlot: function ( character_object ) {
        let to_return = {};
        let sources   = this.getRankContributions( character_object );
        for ( let i = 0, _size_i = sources.length; i < _size_i; i++ ) {
            let source  = sources[ i ];
            let current = to_return[ source.slot ];
            if ( !current ) {
                current = to_return[ source.slot ] = { rank: source.rank, label: source.label, sources: [] };
            }
            else if ( MASTERY.ORDER[ source.rank ] > MASTERY.ORDER[ current.rank ] ) {
                current.rank  = source.rank;
                current.label = source.label;
            }
            current.sources.push( { rank: source.rank, source: source.source } );
        }
        let _slots = Object.keys( to_return );
        for ( let i = 0, _size_i = _slots.length; i < _size_i; i++ ) {
            let slot_data = to_return[ _slots[ i ] ];
            let carrying  = [];
            for ( let s = 0, _size_s = slot_data.sources.length; s < _size_s; s++ ) {
                if ( slot_data.sources[ s ].rank === slot_data.rank ) {
                    carrying.push( slot_data.sources[ s ].source );
                }
            }
            slot_data.sources = carrying;
        }
        return to_return;
    },
    //********************************************  DATA   **************************************************//
    getInformationData: function ( character_object ) {
        return {
            "id"                 : "character__masteries",
            "category"           : "masteries",
            "text"               : "Maîtrises",
            "character_masteries": this.getDataBySlot( character_object )
        };
    },
    getSkillActionsInformationData: function ( character_object, skill_key, skill_data ) {
        let skill_rank      = this.getFinalRank( character_object, MASTERY.getSkillSlot( skill_data.label ) ) || "I";
        let actions         = [];
        let general_actions = [];
        for ( let i = 0, _size_i = skill_data.actions.length; i < _size_i; i++ ) {
            actions.push( this._getSkillActionData( skill_data.actions[ i ], skill_rank ) );
        }
        for ( let i = 0, _size_i = skill_data.general_actions.length; i < _size_i; i++ ) {
            general_actions.push( this._getSkillActionData( skill_data.general_actions[ i ], skill_rank ) );
        }
        return {
            "id"               : "skill_actions__" + skill_key,
            "category"         : "skill-actions",
            "text"             : skill_data.label,
            "skill_rank"       : skill_rank,
            "skill_rank_label" : MASTERY.getByShort( skill_rank ).label,
            "skill_badge_css"  : MASTERY.getByShort( skill_rank ).css,
            "skill_description": skill_data.description,
            "actions"          : actions,
            "general_actions"  : general_actions
        };
    },
    _getSkillActionData: function ( action, skill_rank ) {
        return {
            "name"        : action.name,
            "cost"        : action.cost,
            "traits"      : action.traits,
            "rank"        : action.rank,
            "rank_label"  : MASTERY.getByShort( action.rank ).label,
            "prerequisite": action.prerequisite,
            "condition"   : action.condition,
            "description" : action.description,
            "tasks"       : action.tasks,
            "results"     : action.results,
            "usable"      : MASTERY.ORDER[ action.rank ] <= MASTERY.ORDER[ skill_rank ]
        };
    }
};
