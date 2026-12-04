"use strict";
/**
 * @typedef {Object} SERVICE.VIEWPORT
 * Ajustements de présentation liés au viewport : à l'ouverture d'une liste
 * déroulante de sélecteur (data-state-selector passe à "1"), la liste
 * s'ouvre vers le haut (data-open-up) et sa hauteur est cappée quand elle
 * déborde du bas de l'écran (mobile / tablette).
 */
SERVICE.VIEWPORT = (function ( /** @type {SERVICE.VIEWPORT} */ self ) {

    self._observer = null;

    //********************************************  LIST FIT  **************************************************//
    self._fitList = function ( container ) {
        let list = container.querySelector( ".single-select-list" );
        if ( !list ) {
            return;
        }
        let rect        = container.getBoundingClientRect();
        let list_height = Math.min( 250, list.scrollHeight );
        let space_below = window.innerHeight - rect.bottom - 8;
        let space_above = rect.top - 8;
        if ( list_height > space_below && space_above > space_below ) {
            container.setAttribute( "data-open-up", "1" );
            list.style.maxHeight = Math.max( 120, Math.min( 250, space_above ) ) + "px";
            return;
        }
        container.removeAttribute( "data-open-up" );
        if ( list_height > space_below && space_below > 120 ) {
            list.style.maxHeight = Math.floor( space_below ) + "px";
            return;
        }
        list.style.maxHeight = "";
    };

    self._resetList = function ( container ) {
        container.removeAttribute( "data-open-up" );
        let list = container.querySelector( ".single-select-list" );
        if ( list ) {
            list.style.maxHeight = "";
        }
    };

    //********************************************  OBSERVER  **************************************************//
    self._onMutation = function ( mutations ) {
        for ( let i = 0, _size_i = mutations.length; i < _size_i; i++ ) {
            let target = mutations[ i ].target;
            if ( target.getAttribute( "data-state-selector" ) === "1" ) {
                self._fitList( target );
            }
            else {
                self._resetList( target );
            }
        }
    };

    //********************************************  INIT  **************************************************//
    self.init = function () {
        if ( self._observer || !document.body ) {
            return;
        }
        self._observer = new MutationObserver( self._onMutation );
        self._observer.observe( document.body, { "attributes": true, "subtree": true, "attributeFilter": [ "data-state-selector" ] } );
    };

    return self;
})( SERVICE.VIEWPORT || {} );
