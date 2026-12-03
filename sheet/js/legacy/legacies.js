"use strict";
/**
 * @class LEGACIES.Legacies
 * @extends OBJECT.InterfaceContainerHtml
 */
LEGACIES.Legacies = function () {
};
LEGACIES.Legacies.prototype = {
    init: function ( data ) {
        this.initContents();
        for ( let i = 0, _size_i = data.length; i < _size_i; i++ ) {
            // les polyvalents vivent dans leur propre section pour toute
            // ascendance, la liste scrapée ne les porte jamais (le scrap
            // d'Humain embarque pourtant Aiuvarin et Dromaar)
            if ( LEGACIES.isVersatile( data[ i ] ) ) {
                continue;
            }
            // La liste scrapée d'une ascendance peut contenir de la prose
            // (ex. Humain : « Ces héritages proviennent de la Boîte
            // d'initiation... ») ou un héritage absent de l'ENUM : aucun
            // onglet « undefined » ne se construit
            let legacy_data = LEGACIES.getDataByName( data[ i ] );
            if ( !legacy_data ) {
                continue;
            }
            let to_add = new LEGACIES.LegacyPopup( legacy_data );
            this.add( to_add );
        }
    }
};

SERVICE.CLASS.addPrototype( LEGACIES.Legacies, OBJECT.InterfaceContainerHtml );

/**
 * @class LEGACIES.LegacyPopup
 * @extends LEGACIES.Legacy
 */
LEGACIES.LegacyPopup = function ( data ) {
    this.init( data );
};
LEGACIES.LegacyPopup.prototype = {
    init: function ( data ) {
        this.updateData( data );
    },
    //********************************************  HTML   **************************************************//
    setData: function ( key, value ) {
        switch ( key ) {
            case "name":
                this.setKey( value );
                break;
            case "general_desc":
            case "name_lower_case":
            case "category":
            case "href":
            case "traits":
                this[ key ] = value;
                break;
            case "id":
                this[ "uuid" ] = value;
                break;
            default:
                console.warn( "[IGNORED DATA]", key, value );
        }
    },
    //********************************************  HTML   **************************************************//
    computeHTMLEdition: function () {
        this.setDomElement( SERVICE.DOM.createElement( "div", { class: "race-edition" } ) );
        SERVICE.DOM.addElementTo( SERVICE.DOM_HELPER.createEditionPropertyDescription( this.general_desc, "Description" ), this.getDomElement() );
        return this.getDomElement();
    }
};

SERVICE.CLASS.addPrototype( LEGACIES.LegacyPopup, LEGACIES.Legacy );
/**
 * @class LEGACIES.WindowGroup
 * @extends WINDOW_V2.ElementGroupFromData
 */
LEGACIES.WindowGroup = function () {
    this.init( "race_window_group" );
};
LEGACIES.WindowGroup.prototype = {
    init        : function ( group_name ) {
        this.initCommon( group_name );
        this.initWithData();
    },
    initWithData: function ( data_windows ) {
        let none     = this.addSpecific( this.getChildConstructor( LEGACIES.default_value, this.getName() ) );
        let dom_none = SERVICE.DOM.createElement( "div", { class: "edition-property description" } );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "value" }, "Aucun Héritage" ), dom_none );
        none.setContentDomElementTarget( dom_none );
        for ( let i = 0, _size_i = CONTROLLER.Character.current_character.getRace().available_legacies.getSize(); i < _size_i; i++ ) {
            let current = CONTROLLER.Character.current_character.getRace().available_legacies.getContent( i );
            let added   = this.addSpecific( this.getChildConstructor( current.getKey(), this.getName() ) );
            added.setContentDomElementTarget( current.computeHTMLEdition() );
        }
        this.versatile_start_index = this.contents.length;
        for ( let i = 0, _size_i = LEGACIES.VERSATILE.length; i < _size_i; i++ ) {
            // un polyvalent absent du scrap ne rend pas d'onglet vide
            let data = LEGACIES.getDataByName( LEGACIES.VERSATILE[ i ] );
            if ( !data ) {
                continue;
            }
            let current = new LEGACIES.LegacyPopup( data );
            let added   = this.addSpecific( this.getChildConstructor( current.getKey(), this.getName() ) );
            added.setContentDomElementTarget( current.computeHTMLEdition() );
        }
    },
    //********************************************  HTML   **************************************************//
    // le separateur de section s'intercale dans le rendu du groupe : la boucle
    // de la lib ne connait que les onglets, l'ordre du DOM reste celui des
    // colonnes
    computeHtml: function () {
        this.setDomElement( SERVICE.DOM.createElement( "div", this.getMainAttribute() ) );
        for ( let i = 0, _size_i = this.contents.length; i < _size_i; i++ ) {
            if ( i === this.versatile_start_index ) {
                SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { "class": "legacy-versatile-separator" }, LEGACIES.VERSATILE_LABEL ), this.getDomElement() );
            }
            this.contents[ i ].computeHtml();
            this.addDomElement( this.contents[ i ].getDomElement() );
        }
        this.doActionAfter( "compute_html_done" );
    },
    // la classe identifie le groupe d'onglets de la popup d'heritage : ses
    // onglets se replient et le separateur vit sur sa propre ligne
    getMainClass: function () {
        return WINDOW_V2.ElementGroupFromData.prototype.getMainClass.call( this ) + " legacy-window-group";
    }
};

SERVICE.CLASS.addPrototype( LEGACIES.WindowGroup, WINDOW_V2.ElementGroupFromData );