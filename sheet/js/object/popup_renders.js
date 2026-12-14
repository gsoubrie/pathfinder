"use strict";

/**
 * @class OBJECT.BasePopupRenderer
 */
OBJECT.BasePopupRenderer = function ( object_data ) {
    this.init( object_data );
};
OBJECT.BasePopupRenderer.prototype = {
    init: function ( object_data ) {
        this.object_data = object_data;
    },
    
    computeHtml: function () {
        throw new Error( "computeHtml() doit être implémenté." );
    },
    
    _badge: function ( label, extraClass ) {
        if ( extraClass === undefined ) {
            extraClass = "";
        }
        if ( !label ) {
            return "";
        }
        return `<span class="popup-badge ${extraClass}">${label}</span>`;
    },
    
    _traitsList: function () {
        const traits = this.object_data.traits ? this.object_data.traits : [];
        if ( !traits.length ) {
            return "";
        }
        return `
          <div class="popup-traits">
            ${traits.map( t => this._badge( t, "popup-badge--trait" ) ).join( "" )}
          </div>`;
    },
    
    _description: function () {
        if ( this.object_data.description ) {
            return `<div class="popup-description">${this.object_data.description}</div>`;
        }
        return "";
    },
    
    _metaRow: function ( icon, label, value ) {
        if ( !value ) {
            return "";
        }
        return `
          <div class="popup-meta-row">
            <span class="popup-meta-icon">${icon}</span>
            <span class="popup-meta-label">${label}</span>
            <span class="popup-meta-value">${value}</span>
          </div>`;
    }
};


/**
 * @class OBJECT.FeatPopupRenderer
 * @extends OBJECT.BasePopupRenderer
 */
OBJECT.FeatPopupRenderer = function ( object_data ) {
    this.init( object_data );
};
OBJECT.FeatPopupRenderer.prototype = {
    computeHtml: function () {
        const object_data = this.object_data;
        const text        = object_data.text ? object_data.text : "";
        const required    = object_data.required ? object_data.required : [];
        this.dom_element  = SERVICE.DOM.createElement( "div", {}, `
          <div class="popup-header popup-header--feat">
            <div class="popup-header__left">
              <div class="popup-category-label">DON</div>
              <h2 class="popup-title">${text}</h2>
            </div>
            ${object_data.element_type ? `<div class="popup-level-badge">${object_data.element_type}</div>` : ""}
          </div>

          ${this._traitsList()}

          ${required.length ? `
          <div class="popup-prerequisites">
            <span class="popup-section-title">Prérequis</span>
            <ul>${required.map( r => `<li>${r}</li>` ).join( "" )}</ul>
          </div>` : ""}

          ${this._description()}` );
    }
};
SERVICE.CLASS.addPrototype( OBJECT.FeatPopupRenderer, OBJECT.BasePopupRenderer );


/**
 * @class OBJECT.ItemPopupRenderer
 * @extends OBJECT.BasePopupRenderer
 */
OBJECT.ItemPopupRenderer = function ( object_data ) {
    this.init( object_data );
};
OBJECT.ItemPopupRenderer.prototype = {
    computeHtml: function () {
        const object_data = this.object_data;
        const text        = object_data.text ? object_data.text : "";
        this.dom_element  = SERVICE.DOM.createElement( "div", {}, `
          <div class="popup-header popup-header--item">
            <div class="popup-header__left">
              <div class="popup-category-label">OBJET</div>
              <h2 class="popup-title">${text}</h2>
            </div>
            ${object_data.element_type ? `<div class="popup-level-badge">${object_data.element_type}</div>` : ""}
          </div>

          ${this._traitsList()}

          <div class="popup-item-stats">
            ${this._metaRow( "⚖️", "Encombrement", object_data.bulk )}
            ${this._metaRow( "🪙", "Prix", object_data.price )}
            ${( object_data.details || [] ).map( d => this._detailRow( d.label, d.value ) ).join( "" )}
          </div>

          ${this._description()}` );
    },
    // Detail row without icon (kind stats of stuffs : Dégâts, CA bonus,
    // ...), lives in the same stats block as the meta rows
    _detailRow: function ( label, value ) {
        return `
          <div class="popup-meta-row">
            <span class="popup-meta-label">${label}</span>
            <span class="popup-meta-value">${value}</span>
          </div>`;
    }
};
SERVICE.CLASS.addPrototype( OBJECT.ItemPopupRenderer, OBJECT.BasePopupRenderer );


/**
 * @class OBJECT.SpellPopupRenderer
 * @extends OBJECT.BasePopupRenderer
 */
OBJECT.SpellPopupRenderer = function ( object_data ) {
    this.init( object_data );
};
OBJECT.SpellPopupRenderer.prototype = {
    _actionCostLabel: function ( cost ) {
        const label = OBJECT.ACTION_COST_LABELS[ cost ];
        return label !== undefined ? label : "—";
    },

    computeHtml: function () {
        const object_data = this.object_data;
        const text        = object_data.text ? object_data.text : "";
        this.dom_element  = SERVICE.DOM.createElement( "div", {}, `
          <div class="popup-header popup-header--spell">
            <div class="popup-header__left">
              <div class="popup-category-label">SORT</div>
              <h2 class="popup-title">${text}</h2>
            </div>
            ${object_data.element_type ? `<div class="popup-level-badge">${object_data.element_type}</div>` : ""}
            ${object_data.action_cost !== null && object_data.action_cost !== undefined
              ? `<div class="popup-action-cost">${this._actionCostLabel( object_data.action_cost )}</div>`
              : ""}
          </div>

          ${this._castingMeta()}

          ${this._traitsList()}

          ${this._description()}` );
    },

    // The structured casting lines of the spell (range, area, target,
    // defense, duration) as meta rows, only when the scraped data carries
    // them — no icon, the label reads alone like the deity spell lines
    _castingMeta: function () {
        const d    = this.object_data;
        let rows   = "";
        const meta = [ [ "Portée", d.range ], [ "Zone", d.area ], [ "Cibles", d.target ], [ "Défense", d.defense ], [ "Durée", d.duration ] ];
        for ( let i = 0; i < meta.length; i++ ) {
            if ( !meta[ i ][ 1 ] ) {
                continue;
            }
            rows += `<div class="popup-meta-row"><span class="popup-meta-label">${meta[ i ][ 0 ]}</span><span class="popup-meta-value">${meta[ i ][ 1 ]}</span></div>`;
        }
        return rows ? `<div class="popup-item-stats">${rows}</div>` : "";
    }
};
SERVICE.CLASS.addPrototype( OBJECT.SpellPopupRenderer, OBJECT.BasePopupRenderer );


/**
 * @class OBJECT.SpellSlotsPopupRenderer
 * @extends OBJECT.BasePopupRenderer
 * Renders the daily slots of one rank (or the tours de magie): the total and
 * every source of the calculation (data built by CHARACTER.SpellSlots, one
 * line per source with the count it carries).
 */
OBJECT.SpellSlotsPopupRenderer = function ( object_data ) {
    this.init( object_data );
};
OBJECT.SpellSlotsPopupRenderer.prototype = {
    computeHtml: function () {
        const object_data = this.object_data;
        const text        = object_data.text ? object_data.text : "";
        this.dom_element  = SERVICE.DOM.createElement( "div", {}, `
          <div class="popup-header popup-header--default">
            <h2 class="popup-title">${text}</h2>
          </div>

          <div class="popup-slots-count">${object_data.slots_count}${object_data.slots_unit}</div>
          ${this._sourcesList()}` );
    },

    _sourcesList: function () {
        const sources = this.object_data.slots_sources || [];
        let rows      = "";
        for ( let i = 0, _size_i = sources.length; i < _size_i; i++ ) {
            rows += `
              <div class="popup-slots-source">
                <span class="popup-slots-source-value">${sources[ i ].value}</span>
                <span class="popup-slots-source-label">${sources[ i ].source}</span>
              </div>`;
        }
        return `<div class="popup-slots-sources">${rows}</div>`;
    }
};
SERVICE.CLASS.addPrototype( OBJECT.SpellSlotsPopupRenderer, OBJECT.BasePopupRenderer );


/**
 * @class OBJECT.HealthPopupRenderer
 * @extends OBJECT.BasePopupRenderer
 * Renders the total hit points with the per-level calculation table (data
 * built by CHARACTER.Health: each active level with its class life, CON
 * modifier, feat HP bonus and line total) and the sources list (one line per
 * source: the ancestry start life once, each active level, the « HP per
 * level » feats).
 */
OBJECT.HealthPopupRenderer = function ( object_data ) {
    this.init( object_data );
};
OBJECT.HealthPopupRenderer.prototype = {
    computeHtml: function () {
        const object_data = this.object_data;
        const text        = object_data.title ? object_data.title : ( object_data.text ? object_data.text : "" );
        this.dom_element  = SERVICE.DOM.createElement( "div", {}, `
          <div class="popup-header popup-header--default">
            <h2 class="popup-title">${text}</h2>
          </div>

          <div class="popup-health-total">${object_data.health_total} PV</div>
          ${this._levelsTable()}
          ${this._sourcesList()}` );
    },

    // Tableau du calcul PAR NIVEAU : PV de classe + mod CON + dons « PV par
    // niveau » = total de la ligne (les niveaux désactivés n'y figurent pas,
    // ils ne comptent pas dans le total)
    _levelsTable: function () {
        const levels = this.object_data.levels_detail || [];
        if ( !levels.length ) {
            return "";
        }
        let rows = `
          <div class="popup-health-table-row popup-health-table-head">
            <span class="popup-health-cell-level">Niveau</span>
            <span class="popup-health-cell-class">Classe</span>
            <span class="popup-health-cell-num">PV classe</span>
            <span class="popup-health-cell-num">Mod CON</span>
            <span class="popup-health-cell-num">Dons</span>
            <span class="popup-health-cell-num">Total</span>
          </div>`;
        for ( let i = 0, _size_i = levels.length; i < _size_i; i++ ) {
            rows += `
          <div class="popup-health-table-row">
            <span class="popup-health-cell-level">${levels[ i ].level}</span>
            <span class="popup-health-cell-class">${levels[ i ].class_name}</span>
            <span class="popup-health-cell-num">${levels[ i ].class_pv}</span>
            <span class="popup-health-cell-num">${levels[ i ].con_mod >= 0 ? "+" + levels[ i ].con_mod : levels[ i ].con_mod}</span>
            <span class="popup-health-cell-num">${levels[ i ].feat_pv > 0 ? "+" + levels[ i ].feat_pv : levels[ i ].feat_pv}</span>
            <span class="popup-health-cell-num popup-health-cell-total">${levels[ i ].total}</span>
          </div>`;
        }
        return `<div class="popup-health-table">${rows}</div>`;
    },

    _sourcesList: function () {
        const sources = this.object_data.health_sources || [];
        let rows      = "";
        for ( let i = 0, _size_i = sources.length; i < _size_i; i++ ) {
            // Texte d'abord, valeur ensuite (colonne alignée à droite)
            rows += `
              <div class="popup-health-source">
                <span class="popup-health-source-text">${sources[ i ].text}</span>
                <span class="popup-health-source-value">${sources[ i ].value}</span>
              </div>`;
        }
        return `<div class="popup-health-sources">${rows}</div>`;
    }
};
SERVICE.CLASS.addPrototype( OBJECT.HealthPopupRenderer, OBJECT.BasePopupRenderer );

/**
 * @class OBJECT.ArmorClassPopupRenderer
 * @extends OBJECT.BasePopupRenderer
 */
OBJECT.ArmorClassPopupRenderer = function ( object_data ) {
    this.init( object_data );
};
OBJECT.ArmorClassPopupRenderer.prototype = {
    computeHtml: function () {
        const object_data = this.object_data;
        const text        = object_data.text ? object_data.text : "";
        this.dom_element  = SERVICE.DOM.createElement( "div", {}, `
          <div class="popup-header popup-header--default">
            <h2 class="popup-title">${text}</h2>
          </div>

          <div class="popup-health-total">${object_data.armor_class}</div>
          <div class="popup-armor-class-total-hint">Classe d'armure</div>
          ${this._sourcesList()}` );
    },

    _sourcesList: function () {
        const sources = this.object_data.armor_class_sources || [];
        let rows      = "";
        for ( let i = 0, _size_i = sources.length; i < _size_i; i++ ) {
            // Texte d'abord, valeur ensuite (colonne alignée à droite)
            rows += `
              <div class="popup-health-source">
                <span class="popup-health-source-text">${sources[ i ].text}</span>
                <span class="popup-health-source-value">${sources[ i ].value}</span>
              </div>`;
        }
        return `<div class="popup-health-sources">${rows}</div>`;
    }
};
SERVICE.CLASS.addPrototype( OBJECT.ArmorClassPopupRenderer, OBJECT.BasePopupRenderer );


/**
 * @class OBJECT.SaveBonusPopupRenderer
 * @extends OBJECT.BasePopupRenderer
 * The conditional bonuses of one save slot (the "*" marker of the Combat
 * tab): one row per bonus, value + type + source + label, the action names
 * are clickable (popup ACTION by name, read from the data-value — never
 * inline, the names carry apostrophes)
 */
OBJECT.SaveBonusPopupRenderer = function ( object_data ) {
    this.init( object_data );
};
OBJECT.SaveBonusPopupRenderer.prototype = {
    computeHtml: function () {
        const object_data = this.object_data;
        const text        = object_data.text ? object_data.text : "";
        const bonuses     = object_data.bonuses || [];
        let rows          = "";
        for ( let i = 0; i < bonuses.length; i++ ) {
            const bonus   = bonuses[ i ];
            const actions = ( bonus.actions || [] ).map( ( action_name ) =>
                `<span class="gs-link-information popup-save-bonus-action" data-value="${action_name}" onclick="CONTROLLER.Main.doActionAfter('event__show_information__action',{'param__action__name':this.getAttribute('data-value')})">${action_name}</span>`
            ).join( " · " );
            rows += `<div class="popup-save-bonus-row">
              <div class="popup-save-bonus-head"><span class="popup-save-bonus-value">+${bonus.value} (${bonus.type})</span><span class="popup-save-bonus-source">${bonus.source_label}</span></div>
              <div class="popup-save-bonus-label">${bonus.label}</div>
              ${actions ? `<div class="popup-save-bonus-actions">${actions}</div>` : ""}
            </div>`;
        }
        this.dom_element  = SERVICE.DOM.createElement( "div", {}, `
          <div class="popup-header popup-header--save-bonus">
            <div class="popup-header__left">
              <div class="popup-category-label">BONUS CONDITIONNEL</div>
              <h2 class="popup-title">${text}</h2>
            </div>
          </div>
          <div class="popup-save-bonus-list">${rows}</div>
          <div class="popup-save-bonus-hint">Affichage seul : le jet de sauvegarde affiché reste le jet brut, le bonus s'applique contre les tentatives précises (le MJ l'applique).</div>` );
    }
};
SERVICE.CLASS.addPrototype( OBJECT.SaveBonusPopupRenderer, OBJECT.BasePopupRenderer );

/**
 * @class OBJECT.HeroismPopupRenderer
 * @extends OBJECT.BasePopupRenderer
 * Popup « à quoi servent les points d'héroïsme » (clic sur le champ) : la
 * valeur courante (X / max) puis la liste des utilisations (règles PF2 lues
 * dans HEROISM, données par CHARACTER.Current.getHeroismInformationData).
 */
OBJECT.HeroismPopupRenderer = function ( object_data ) {
    this.init( object_data );
};
OBJECT.HeroismPopupRenderer.prototype = {
    computeHtml: function () {
        const object_data = this.object_data;
        const uses        = object_data.uses || [];
        let uses_html     = "";
        for ( let i = 0, _size_i = uses.length; i < _size_i; i++ ) {
            uses_html += `<div class="popup-heroism-use">
              <div class="popup-heroism-use-title">${uses[ i ].title}</div>
              <div class="popup-heroism-use-text">${uses[ i ].text}</div>
            </div>`;
        }
        this.dom_element  = SERVICE.DOM.createElement( "div", {}, `
          <div class="popup-header popup-header--default">
            <h2 class="popup-title">${object_data.title || ""}</h2>
          </div>
          <div class="popup-heroism-total">${object_data.current} / ${object_data.max}</div>
          <div class="popup-description">${object_data.intro || ""}</div>
          <div class="popup-heroism-uses">${uses_html}</div>` );
    }
};
SERVICE.CLASS.addPrototype( OBJECT.HeroismPopupRenderer, OBJECT.BasePopupRenderer );


/**
 * @class OBJECT.ActionPopupRenderer
 * @extends OBJECT.BasePopupRenderer
 */
OBJECT.ActionPopupRenderer = function ( object_data ) {
    this.init( object_data );
};
OBJECT.ActionPopupRenderer.prototype = {
    _actionCostLabel: function ( cost ) {
        const label = OBJECT.ACTION_COST_LABELS[ cost ];
        return label !== undefined ? label : cost;
    },
    
    computeHtml: function () {
        const object_data = this.object_data;
        const text        = object_data.text ? object_data.text : "";
        this.dom_element  = SERVICE.DOM.createElement( "div", {}, `
          <div class="popup-header popup-header--action">
            <div class="popup-header__left">
              <div class="popup-category-label">ACTION</div>
              <h2 class="popup-title">${text}</h2>
            </div>
            ${object_data.action_cost
              ? `<div class="popup-action-cost">${this._actionCostLabel( object_data.action_cost )}</div>`
              : ""}
          </div>

          ${this._traitsList()}

          ${this._description()}` );
    }
};
SERVICE.CLASS.addPrototype( OBJECT.ActionPopupRenderer, OBJECT.BasePopupRenderer );


/**
 * @class OBJECT.ClassFeaturePopupRenderer
 * @extends OBJECT.BasePopupRenderer
 */
OBJECT.ClassFeaturePopupRenderer = function ( object_data ) {
    this.init( object_data );
};
OBJECT.ClassFeaturePopupRenderer.prototype = {
    computeHtml: function () {
        const object_data = this.object_data;
        const text        = object_data.text ? object_data.text : "";
        this.dom_element  = SERVICE.DOM.createElement( "div", {}, `
          <div class="popup-header popup-header--class-feature">
            <div class="popup-header__left">
              <div class="popup-category-label">CAPACITÉ DE CLASSE</div>
              <h2 class="popup-title">${text}</h2>
            </div>
          </div>

          ${this._traitsList()}

          ${this._description()}` );
    }
};
SERVICE.CLASS.addPrototype( OBJECT.ClassFeaturePopupRenderer, OBJECT.BasePopupRenderer );


/**
 * @class OBJECT.MasteriesPopupRenderer
 * @extends OBJECT.BasePopupRenderer
 * Renders the aggregated masteries of the character: one grid group per
 * section, one badge row per line (data built by CHARACTER.Masteries).
 */
OBJECT.MasteriesPopupRenderer = function ( object_data ) {
    this.init( object_data );
};
OBJECT.MasteriesPopupRenderer.prototype = {
    computeHtml: function () {
        const object_data = this.object_data;
        const text        = object_data.text ? object_data.text : "";
        this.dom_element  = SERVICE.DOM.createElement( "div", {}, `
          <div class="popup-header popup-header--default">
            <h2 class="popup-title">${text}</h2>
          </div>

          <div class="popup-description">${this._masteriesGrid()}</div>` );
    },

    _masteriesGrid: function () {
        const by_slot = this.object_data.character_masteries || {};
        const slots   = Object.keys( by_slot );
        if ( !slots.length ) {
            return `<div class="class-mastery-desc">Aucune maîtrise : posez d'abord une classe.</div>`;
        }
        let grid   = `<div class="class-mastery-grid">`;
        let placed = {};
        for ( let i = 0, _size_i = MASTERY.SECTIONS.length; i < _size_i; i++ ) {
            const section = MASTERY.SECTIONS[ i ];
            const lines   = slots
                .filter( ( slot ) => !placed[ slot ] && slot.indexOf( section.key ) === 0 )
                .sort( ( slot_a, slot_b ) => by_slot[ slot_a ].label.localeCompare( by_slot[ slot_b ].label ) );
            for ( let j = 0, _size_j = lines.length; j < _size_j; j++ ) {
                placed[ lines[ j ] ] = true;
            }
            if ( !lines.length ) {
                continue;
            }
            grid += `<div class="class-mastery-group"><div class="class-mastery-group-title">${section.title}</div>`;
            for ( let k = 0, _size_k = lines.length; k < _size_k; k++ ) {
                const line  = by_slot[ lines[ k ] ];
                const badge = MASTERY.getByShort( line.rank );
                grid += `<div class="class-mastery-row"><span class="class-mastery-badge ${badge.css}">${badge.label}</span><span class="class-mastery-desc">${line.label}</span></div>`;
                if ( line.sources && line.sources.length ) {
                    grid += `<div class="class-mastery-sources">${line.sources.join( " · " )}</div>`;
                }
            }
            grid += `</div>`;
        }
        return grid + `</div>`;
    }
};
SERVICE.CLASS.addPrototype( OBJECT.MasteriesPopupRenderer, OBJECT.BasePopupRenderer );


/**
 * @class OBJECT.TraitPopupRenderer
 * @extends OBJECT.BasePopupRenderer
 * A game trait (LIBRARY_TRAITS — the compendium packs have no trait category)
 * clicked from a trait chip : name + full description.
 */
OBJECT.TraitPopupRenderer = function ( object_data ) {
    this.init( object_data );
};
OBJECT.TraitPopupRenderer.prototype = {
    computeHtml: function () {
        const object_data = this.object_data;
        const text        = object_data.text ? object_data.text : "";
        this.dom_element  = SERVICE.DOM.createElement( "div", {}, `
          <div class="popup-header popup-header--trait">
            <h2 class="popup-title">${text}</h2>
          </div>
          ${this._description()}` );
    }
};
SERVICE.CLASS.addPrototype( OBJECT.TraitPopupRenderer, OBJECT.BasePopupRenderer );


/**
 * @class OBJECT.DefaultPopupRenderer
 * @extends OBJECT.BasePopupRenderer
 */
OBJECT.DefaultPopupRenderer = function ( object_data ) {
    this.init( object_data );
};
OBJECT.DefaultPopupRenderer.prototype = {
    computeHtml: function () {
        const object_data = this.object_data;
        const text        = object_data.text ? object_data.text : "";
        this.dom_element  = SERVICE.DOM.createElement( "div", {}, `
          <div class="popup-header popup-header--default">
            <h2 class="popup-title">${text}</h2>
            ${object_data.element_type ? `<div class="popup-level-badge">${object_data.element_type}</div>` : ""}
          </div>

          ${this._traitsList()}
          ${this._description()}` );
    }
};
SERVICE.CLASS.addPrototype( OBJECT.DefaultPopupRenderer, OBJECT.BasePopupRenderer );


/**
 * @class OBJECT.DeityPopupRenderer
 * @extends OBJECT.BasePopupRenderer
 * Divinity of the compendium : the structured data scraped along (attribute
 * boosts, skill, domains, divine font, sanctification, favored weapons,
 * granted divine spells) as meta rows, one clickable line per spell.
 */
OBJECT.DeityPopupRenderer = function ( object_data ) {
    this.init( object_data );
};
OBJECT.DeityPopupRenderer.prototype = {
    _spellLink: function ( spell ) {
        // The uuid is a Foundry id (word chars only) : safe inline, unlike
        // the spell name which may carry apostrophes (read from textContent)
        return `<div class="gs-link-information" onclick="CONTROLLER.Main.doActionAfter('event__show_information', {'param__object__uuid': '${spell.uuid}', 'param__object__label': this.textContent})">${spell.name}</div>`;
    },

    computeHtml: function () {
        const object_data = this.object_data;
        const text        = object_data.text ? object_data.text : "";
        const domains     = object_data.deity_domains || {};
        const spells      = object_data.deity_spells || [];
        this.dom_element  = SERVICE.DOM.createElement( "div", {}, `
          <div class="popup-header popup-header--deity">
            <div class="popup-header__left">
              <div class="popup-category-label">DIVINITÉ</div>
              <h2 class="popup-title">${text}</h2>
            </div>
          </div>

          ${this._traitsList()}

          <div class="popup-item-stats">
            ${this._metaRow( "💪", "Attributs", ( object_data.deity_attribute || [] ).join( ", " ) )}
            ${this._metaRow( "📖", "Compétence", ( object_data.deity_skill || [] ).join( ", " ) )}
            ${this._metaRow( "⛩️", "Domaines", ( domains.primary || [] ).join( ", " ) )}
            ${this._metaRow( "🌀", "Domaines alternés", ( domains.alternate || [] ).join( ", " ) )}
            ${this._metaRow( "✨", "Font divine", ( object_data.deity_font || [] ).join( ", " ) )}
            ${this._metaRow( "⚖️", "Sanctification", object_data.deity_sanctification )}
            ${this._metaRow( "⚔️", "Armes de prédilection", ( object_data.deity_weapons || [] ).join( ", " ) )}
          </div>

          ${spells.length ? `
          <div class="popup-deity-spells">
            <span class="popup-section-title">Sorts divins</span>
            ${spells.map( s => `
            <div class="popup-meta-row">
              <span class="popup-meta-label">Rang ${s.rank}</span>
              <span class="popup-meta-value">${this._spellLink( s )}</span>
            </div>` ).join( "" )}
          </div>` : ""}

          ${this._description()}` );
    }
};
SERVICE.CLASS.addPrototype( OBJECT.DeityPopupRenderer, OBJECT.BasePopupRenderer );

/**
 * @class OBJECT.SkillActionsPopupRenderer
 * @extends OBJECT.BasePopupRenderer
 * Renders one skill of the character: its description, the rank of the
 * character on it, then every action of the skill and the general actions
 * usable with it. An action shows usable or locked, the data carries the
 * rank requirement and the usable flag (built by CHARACTER.Masteries).
 */
OBJECT.SkillActionsPopupRenderer = function ( object_data ) {
    this.init( object_data );
};
OBJECT.SkillActionsPopupRenderer.prototype = {
    computeHtml: function () {
        const object_data = this.object_data;
        const text        = object_data.text ? object_data.text : "";
        this.dom_element  = SERVICE.DOM.createElement( "div", {}, `
          <div class="popup-header popup-header--default">
            <h2 class="popup-title">${text}</h2>
            <span class="class-mastery-badge ${object_data.skill_badge_css} skill-current-rank">${object_data.skill_rank_label}</span>
          </div>

          <div class="popup-description">
            ${object_data.skill_description ? `<div class="skill-description">${object_data.skill_description}</div>` : ""}
            ${this._actionsHtml( object_data.actions, "" )}
            ${this._actionsHtml( object_data.general_actions, "skill-general-actions", "Actions de compétence générales" )}
          </div>` );
    },

    _actionsHtml: function ( actions, wrap_class, section_title ) {
        if ( !actions || !actions.length ) {
            return "";
        }
        const lines = actions.map( ( action ) => this._actionHtml( action ) ).join( "" );
        return `
          <div class="${wrap_class}">
            ${section_title ? `<div class="skill-section-title">${section_title}</div>` : ""}
            ${lines}
          </div>`;
    },

    _actionHtml: function ( action ) {
        const locked = action.usable ? "" : " locked";
        const traits = ( action.traits || [] ).map( ( trait ) => this._badge( trait, "popup-badge--trait" ) ).join( "" );
        const cost   = action.cost ? `<span class="skill-action-cost">${action.cost}</span>` : "";
        return `
          <div class="skill-action${locked}">
            <div class="skill-action-header">
              <span class="skill-action-name">${action.name}</span>
              ${cost}
              <span class="class-mastery-badge ${MASTERY.getByShort( action.rank ).css}">${action.rank_label}</span>
            </div>
            ${traits ? `<div class="popup-traits skill-action-traits">${traits}</div>` : ""}
            ${action.prerequisite ? `<div class="skill-action-line"><span class="skill-action-line-label">Prérequis</span>${action.prerequisite}</div>` : ""}
            ${action.condition ? `<div class="skill-action-line"><span class="skill-action-line-label">Conditions</span>${action.condition}</div>` : ""}
            ${action.description ? `<div class="skill-action-description">${action.description}</div>` : ""}
            ${this._tasksHtml( action.tasks )}
            ${this._resultsHtml( action.results )}
            ${action.usable ? "" : `<div class="skill-action-locked-hint">Rang ${action.rank_label} requis</div>`}
          </div>`;
    },

    _tasksHtml: function ( tasks ) {
        if ( !tasks || !tasks.length ) {
            return "";
        }
        const lines = tasks.map( ( task ) => `<span class="skill-action-task"><span class="skill-action-task-rank">${task.rank_label}</span>${task.text}</span>` ).join( "" );
        return `<div class="skill-action-tasks">${lines}</div>`;
    },

    _resultsHtml: function ( results ) {
        if ( !results || !results.length ) {
            return "";
        }
        const lines = results.map( ( result ) => `<div class="skill-action-result"><span class="skill-action-result-label">${result.label}</span>${result.text}</div>` ).join( "" );
        return `<div class="skill-action-results">${lines}</div>`;
    }
};
SERVICE.CLASS.addPrototype( OBJECT.SkillActionsPopupRenderer, OBJECT.BasePopupRenderer );
