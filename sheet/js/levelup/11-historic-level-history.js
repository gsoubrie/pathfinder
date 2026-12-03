"use strict";
/**
 * @class CHARACTER.HistoricLevelHistory
 * @extends OBJECT.InterfaceContainerHtml
 */
CHARACTER.HistoricLevelHistory = function ( level_name ) {
    this.init( level_name );
};
CHARACTER.HistoricLevelHistory.prototype = {
    init: function ( level_name ) {
        this.level_name     = level_name;
        this.level_skill    = null;
        this.synced_historic = null;
        this.choices        = null;
        this.initContents();
    },
    //********************************************  EVENT LISTENER  **************************************************//
    doActionAfter: function ( event_name, params ) {
        switch ( event_name ) {
            case "event__level_up__select_choice": {
                let line = this.getContentByUUID( params[ "param__level_up_skill__uuid" ] );
                if ( line ) {
                    line.setSelectedValue( params[ "param__choice_value" ] );
                    // A manual choice on the feat line itself is not an auto link
                    if ( line.getSlotKey() === LEVELUP.HISTORIC_FEAT_KEY ) {
                        line.auto_linked = false;
                    }
                    this._applyLinkedFeats();
                    this._updatePickSelectOptions( line );
                }
                return;
            }
            case "event__level_up__toggle_selector":
            case "event__level_up__toggle_qualifier_selector":
            case "event__level_up__qualifier_filter_enter":
            case "event__level_up__lore_filter_enter":
            case "event__level_up__select_qualifier": {
                let line = this.getContentByUUID( params[ "param__level_up_skill__uuid" ] );
                if ( line ) {
                    line.doActionAfter( event_name, params );
                }
                return;
            }
            case "event__get__active_feats":
            case "event__get__rank_contributions":
                this.doActionAfterContentChildren( event_name, params );
                return;
        }
    },
    //********************************************  GETTER SETTER  **************************************************//
    getUUID: function () {
        return this.level_name;
    },
    setLinesCountersParent: function ( parent ) {
        for ( let i = 0, _size_i = this.getSize(); i < _size_i; i++ ) {
            this.getContent( i ).setCountersParent( parent );
        }
    },
    //********************************************  DATA   **************************************************//
    // The lines of the historic : the fixed grants of the scraped entry
    // (pre-validated) plus the choice lines of HISTORICS.CHOICES (skill
    // picks, lore picks, feat choice, languages) which stay pending until a
    // value is chosen. A linked feat (skill_pick.linked_feats) follows the
    // chosen skill automatically. A change of historic wipes the lines (the
    // positional slot keys overlap), the loaded save staging applies at the
    // first sync only, then the fixed grants validate by default (PF2 : the
    // background grants them) unless the user cleared them — a cleared line
    // stays cleared across the re-syncs
    syncLines: function ( historic_name, is_final_load ) {
        if ( this.synced_historic && this.synced_historic !== historic_name ) {
            for ( let i = this.getSize() - 1; i >= 0; i-- ) {
                let line = this.getContent( i );
                line.getCounter( GS.OBJECT.COUNTER_V2_CONST.TYPE.WARNINGS ).showForParent( false );
                this.removeContent( line.getUUID(), null, true );
            }
        }
        this.synced_historic = historic_name;
        let data    = HISTORICS.getDataByName( historic_name );
        this.choices = HISTORICS.getChoices( historic_name );
        let targets = this._buildTargets( data );
        // The lines out of the target set leave
        let target_keys = [];
        for ( let t = 0, _size_t = targets.length; t < _size_t; t++ ) {
            target_keys.push( targets[ t ].slot_key );
        }
        for ( let i = this.getSize() - 1; i >= 0; i-- ) {
            let line = this.getContent( i );
            if ( target_keys.indexOf( line.getSlotKey() ) === -1 ) {
                line.getCounter( GS.OBJECT.COUNTER_V2_CONST.TYPE.WARNINGS ).showForParent( false );
                this.removeContent( line.getUUID(), null, true );
            }
        }
        for ( let t = 0, _size_t = targets.length; t < _size_t; t++ ) {
            let spec = targets[ t ];
            let line = this.getContentByUUID( this.level_name + "__" + spec.slot_key );
            if ( !line ) {
                line = this.add( new CHARACTER.LevelUpSkillWithSelect( {
                    "level_name" : this.level_name,
                    "slot_key"   : spec.slot_key,
                    "label"      : spec.label,
                    "type"       : spec.type,
                    "ability_key": spec.slot_key,
                    "options"    : spec.options,
                    "level_skill": this.level_skill
                } ) );
                // The loaded staging wins when it carries the slot, otherwise
                // the fixed grant validates by default
                if ( this.level_skill && this.level_skill[ spec.slot_key ] !== undefined ) {
                    line.setSelectedValue( this.level_skill[ spec.slot_key ] || null, true );
                }
                else {
                    line.setSelectedValue( spec.default_value );
                }
            }
            else {
                if ( this.level_skill && this.level_skill[ spec.slot_key ] !== undefined ) {
                    line.setSelectedValue( this.level_skill[ spec.slot_key ] || null, true );
                }
                line.setOptions( spec.options );
            }
        }
        this._applyLinkedFeats();
        // Le staging du save n'est consomme que par la synchro finale (apres
        // toutes les cles du document, ordre Firestore indifferent)
        if ( is_final_load ) {
            this.level_skill = null;
        }
    },
    // The target lines of the current historic : fixed skills (a forced
    // lore qualifier or a lore pick consumes each "Connaissance" entry of
    // the scraped skills, in order), the skill picks, the feat line and the
    // language lines
    _buildTargets: function ( data ) {
        let targets       = [];
        let skills        = data && data.skills ? data.skills : [];
        let fixed_lores   = this.choices && this.choices.fixed_lores ? this.choices.fixed_lores : [];
        let lore_picks    = this.choices && this.choices.lore_picks ? this.choices.lore_picks : [];
        let skill_picks   = this.choices && this.choices.skill_picks ? this.choices.skill_picks : [];
        // A pick flagged "from_scraped" consumes the scraped skill entries
        // whose label is one of its options : the scraper read « qualifié au
        // choix dans X, Y ou Z » as one qualify entry per option — they form
        // ONE choice line, not fixed grants (Round 112, Érudit)
        let consumed      = [];
        for ( let j = 0, _size_j = skill_picks.length; j < _size_j; j++ ) {
            if ( skill_picks[ j ].from_scraped ) {
                consumed = consumed.concat( skill_picks[ j ].options );
            }
        }
        let lore_index    = 0;
        let fixed_index   = 0;
        for ( let i = 0, _size_i = skills.length; i < _size_i; i++ ) {
            let skill = skills[ i ];
            if ( consumed.indexOf( skill.label ) !== -1 ) {
                continue;
            }
            if ( skill.label === "Connaissance" && fixed_index < fixed_lores.length ) {
                let value = "Connaissance (" + fixed_lores[ fixed_index ] + ")";
                fixed_index++;
                targets.push( this._fixedTarget( i, value ) );
                continue;
            }
            if ( skill.label === "Connaissance" && lore_index < lore_picks.length ) {
                let pick  = lore_picks[ lore_index ];
                let count = pick.count || 1;
                for ( let c = 0; c < count; c++ ) {
                    let options = [];
                    if ( pick.options ) {
                        for ( let o = 0, _size_o = pick.options.length; o < _size_o; o++ ) {
                            options.push( { "name": "Connaissance (" + pick.options[ o ] + ")" } );
                        }
                    }
                    else {
                        let qualifiers = SKILLS.getQualifierList( "Connaissance" );
                        for ( let o = 0, _size_o = qualifiers.length; o < _size_o; o++ ) {
                            options.push( { "name": "Connaissance (" + qualifiers[ o ].name + ")" } );
                        }
                    }
                    targets.push( {
                        "slot_key"     : LEVELUP.HISTORIC_LORE_KEY + lore_index,
                        "type"         : LEVELUP.HISTORIC_SKILL_TYPE,
                        "label"        : LEVELUP.HISTORIC_LORE_LABEL,
                        "options"      : options,
                        "default_value": null
                    } );
                    lore_index++;
                }
                continue;
            }
            let value = skill.qualifier ? skill.label + " (" + skill.qualifier + ")" : skill.label;
            targets.push( this._fixedTarget( i, value ) );
        }
        for ( let j = 0, _size_j = skill_picks.length; j < _size_j; j++ ) {
            let options = [];
            for ( let o = 0, _size_o = skill_picks[ j ].options.length; o < _size_o; o++ ) {
                options.push( { "name": skill_picks[ j ].options[ o ] } );
            }
            targets.push( {
                "slot_key"     : LEVELUP.HISTORIC_CHOICE_KEY + j,
                "type"         : LEVELUP.HISTORIC_SKILL_TYPE,
                "label"        : LEVELUP.HISTORIC_CHOICE_LABEL,
                "options"      : options,
                "default_value": null
            } );
        }
        let fixed_feats = this.choices && this.choices.fixed_feats ? this.choices.fixed_feats : null;
        if ( fixed_feats ) {
            // Several fixed skill feats : one pre-validated line each
            for ( let f = 0, _size_f = fixed_feats.length; f < _size_f; f++ ) {
                targets.push( {
                    "slot_key"     : LEVELUP.HISTORIC_FEAT_KEY + "_" + f,
                    "type"         : "skill_feat",
                    "label"        : LEVELUP.HISTORIC_FEAT_LABEL,
                    "options"      : [ { "name": fixed_feats[ f ] } ],
                    "default_value": fixed_feats[ f ]
                } );
            }
        }
        else {
            let feat_target = this._buildFeatTarget( data );
            if ( feat_target.options.length ) {
                targets.push( feat_target );
            }
        }
        let languages = this.choices && this.choices.languages ? this.choices.languages : [];
        for ( let l = 0, _size_l = languages.length; l < _size_l; l++ ) {
            targets.push( {
                "slot_key"     : LEVELUP.ADDITIONAL_LANGUAGE_KEY + l,
                "type"         : LEVELUP.ADDITIONAL_LANGUAGE_TYPE,
                "label"        : LEVELUP.ADDITIONAL_LANGUAGE_LABEL,
                "options"      : [ { "name": languages[ l ] } ],
                "default_value": languages[ l ]
            } );
        }
        if ( this.choices && this.choices.language_pick ) {
            targets.push( {
                "slot_key"     : LEVELUP.ADDITIONAL_LANGUAGE_KEY + languages.length,
                "type"         : LEVELUP.ADDITIONAL_LANGUAGE_TYPE,
                "label"        : LEVELUP.ADDITIONAL_LANGUAGE_LABEL,
                "options"      : RACES.getKnownLanguages(),
                "default_value": null
            } );
        }
        return targets;
    },
    _fixedTarget: function ( skill_index, value ) {
        return {
            "slot_key"     : LEVELUP.HISTORIC_SKILL_KEY + skill_index,
            "type"         : LEVELUP.HISTORIC_SKILL_TYPE,
            "label"        : value,
            "options"      : [ { "name": value } ],
            "default_value": value
        };
    },
    // The feat line : an explicit feat of the choice map wins, then a linked
    // feat of a skill pick, else the scraped gift_skill (one = fixed
    // pre-validated, several = a choice)
    _buildFeatTarget: function ( data ) {
        let gifts = data && data.gift_skill ? data.gift_skill : [];
        if ( this.choices && this.choices.feat && this.choices.feat.fixed ) {
            return {
                "slot_key": LEVELUP.HISTORIC_FEAT_KEY, "type": "skill_feat", "label": LEVELUP.HISTORIC_FEAT_LABEL,
                "options": [ { "name": this.choices.feat.fixed } ], "default_value": this.choices.feat.fixed
            };
        }
        if ( this.choices && this.choices.feat && this.choices.feat.options ) {
            let options = [];
            for ( let o = 0, _size_o = this.choices.feat.options.length; o < _size_o; o++ ) {
                options.push( { "name": this.choices.feat.options[ o ] } );
            }
            return {
                "slot_key": LEVELUP.HISTORIC_FEAT_KEY, "type": "skill_feat", "label": LEVELUP.HISTORIC_FEAT_LABEL,
                "options": options, "default_value": null
            };
        }
        let linked = this._getLinkedFeats();
        if ( linked ) {
            let options = [];
            for ( let key in linked ) {
                options.push( { "name": linked[ key ] } );
            }
            return {
                "slot_key": LEVELUP.HISTORIC_FEAT_KEY, "type": "skill_feat", "label": LEVELUP.HISTORIC_FEAT_LABEL,
                "options": options, "default_value": null
            };
        }
        let options = [];
        for ( let g = 0, _size_g = gifts.length; g < _size_g; g++ ) {
            options.push( { "name": gifts[ g ] } );
        }
        return {
            "slot_key": LEVELUP.HISTORIC_FEAT_KEY, "type": "skill_feat", "label": LEVELUP.HISTORIC_FEAT_LABEL,
            "options": options, "default_value": gifts.length === 1 ? gifts[ 0 ] : null
        };
    },
    _getLinkedFeats: function () {
        if ( !this.choices || !this.choices.skill_picks ) {
            return null;
        }
        for ( let j = 0, _size_j = this.choices.skill_picks.length; j < _size_j; j++ ) {
            if ( this.choices.skill_picks[ j ].linked_feats ) {
                return this.choices.skill_picks[ j ].linked_feats;
            }
        }
        return null;
    },
    // A linked feat follows the chosen skill of its pick : the feat line
    // narrows to the granted feat and validates by itself ; clearing the
    // skill clears the feat. The loaded save staging wins over the link
    _applyLinkedFeats: function () {
        let linked = this._getLinkedFeats();
        if ( !linked ) {
            return;
        }
        let feat_line = this.getContentByUUID( this.level_name + "__" + LEVELUP.HISTORIC_FEAT_KEY );
        if ( !feat_line ) {
            return;
        }
        if ( this.level_skill && this.level_skill[ LEVELUP.HISTORIC_FEAT_KEY ] !== undefined ) {
            return;
        }
        let pick_line = null;
        for ( let j = 0, _size_j = this.choices.skill_picks.length; j < _size_j; j++ ) {
            if ( this.choices.skill_picks[ j ].linked_feats ) {
                pick_line = this.getContentByUUID( this.level_name + "__" + LEVELUP.HISTORIC_CHOICE_KEY + j );
                break;
            }
        }
        let value     = pick_line ? pick_line.getSelectedValue() : null;
        let feat_name = value ? ( linked[ value ] || linked[ "*" ] || null ) : null;
        if ( feat_name ) {
            feat_line.setOptions( [ { "name": feat_name } ] );
            feat_line.setSelectedValue( feat_name );
            feat_line.auto_linked = true;
        }
        else if ( feat_line.auto_linked ) {
            // The linked skill was cleared : the auto-posed feat leaves, a
            // manually chosen one stays
            let options = [];
            for ( let key in linked ) {
                options.push( { "name": linked[ key ] } );
            }
            feat_line.setOptions( options );
            feat_line.setSelectedValue( null );
            feat_line.auto_linked = false;
        }
    },
    //********************************************  SAVE   **************************************************//
    getDataToSave: function () {
        let to_return              = {};
        to_return[ "level_name" ]  = this.level_name;
        to_return[ "level_skill" ] = {};
        for ( let i = 0, _size_i = this.getSize(); i < _size_i; i++ ) {
            to_return[ "level_skill" ][ this.getContent( i ).getSlotKey() ] = this.getContent( i ).getDataToSave();
        }
        return to_return;
    },
    //********************************************  UPDATE DATA   **************************************************//
    setData: function ( key, value ) {
        switch ( key ) {
            case "level_name":
                this.level_name = value;
                break;
            case "level_skill":
                this.level_skill = value;
                break;
            default:
                console.warn( "[IGNORED DATA]", key, value );
        }
    },
    //********************************************  HTML   **************************************************//
    computeHtml: function ( historic_name ) {
        this.dom_element = SERVICE.DOM.createElement( "div", {
            class                    : "level-up-block historic-up-block",
            "data-historic-level-name": this.level_name
        } );
        let title = SERVICE.DOM.addElementTo(
            SERVICE.DOM.createElement( "div", { class: "level-up-block-title" } ),
            this.dom_element
        );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "span", { class: "level-up-block-level-num" }, "Historique : " + historic_name + " (" + this.level_name + ")" ), title );
        for ( let i = 0, _size_i = this.getSize(); i < _size_i; i++ ) {
            let line = this.getContent( i );
            if ( this._isPickLine( line ) ) {
                line.computeHtml( undefined, this._getTakenValues( line ) );
            }
            else {
                line.computeHtml();
            }
            SERVICE.DOM.addElementTo( line.getDomElement(), this.dom_element );
        }
    },
    // A qualification cannot be taken twice: the fixed grants and the other
    // picks leave their selectors (the qualified values are compared, a
    // lore with another type stays pickable)
    _isPickLine: function ( line ) {
        let slot_key = line.getSlotKey();
        return slot_key.indexOf( LEVELUP.HISTORIC_CHOICE_KEY ) === 0 || slot_key.indexOf( LEVELUP.HISTORIC_LORE_KEY ) === 0;
    },
    _getTakenValues: function ( except_line ) {
        let to_return = [];
        for ( let i = 0, _size_i = this.getSize(); i < _size_i; i++ ) {
            let line = this.getContent( i );
            if ( line === except_line ) {
                continue;
            }
            let slot_key = line.getSlotKey();
            let is_skill_line = slot_key.indexOf( LEVELUP.HISTORIC_SKILL_KEY ) === 0 || this._isPickLine( line );
            if ( !is_skill_line ) {
                continue;
            }
            if ( line.getQualifiedValue && line.getQualifiedValue() ) {
                to_return.push( line.getQualifiedValue() );
            }
        }
        return to_return;
    },
    _updatePickSelectOptions: function ( changed_line ) {
        for ( let i = 0, _size_i = this.getSize(); i < _size_i; i++ ) {
            let line = this.getContent( i );
            if ( line === changed_line || !this._isPickLine( line ) ) {
                continue;
            }
            line.updateSelectOptions( this._getTakenValues( line ) );
        }
    }
};

SERVICE.CLASS.addPrototype( CHARACTER.HistoricLevelHistory, OBJECT.InterfaceContainerHtml );
