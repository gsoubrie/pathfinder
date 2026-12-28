"use strict";
/**
 * @typedef {Object} TEST.RUNNER
 */
var TEST                                 = TEST || {};
TEST.RUNNER                             = (function ( self ) {
    self.tests                           = [];
    self.results                         = [];
    self.page_errors                      = [];
    self.skipped                         = [];
    self.groups_filter                   = null;
    self.groups_filter_raw               = "";

    window.onerror                       = function ( message, source, line, column ) {
        self.page_errors.push( String( message ) + " (" + String( source || "?" ) + ":" + String( line ) + ")" );
        return false;
    };

    //********************************************  REGISTER  **************************************************//
    self.register                        = function ( name, test_function ) {
        self.tests.push( { name: name, "function": test_function } );
    };

    //********************************************  RUN  **************************************************//
    // Les tests peuvent retourner une Promise : la bascule de phase du DOM
    // (callbackForPhase) passe par un setTimeout, les assertions sur la
    // visibilite doivent donc attendre le tick suivant.
    self.run                             = function () {
        // Filtre par thème lu UNE fois ici : TEST.RESET.sheet nettoie l'URL
        // (replaceState sur le pathname seul), location.search ne porterait
        // plus ?groups= après le premier reset
        self.groups_filter               = self.getGroupsFilter();
        return self._runNext( 0 ).then( function () {
            for ( let j = 0, _size_j = self.page_errors.length; j < _size_j; j++ ) {
                self.results.push( { name: "[CHARGEMENT PAGE] erreur JS pendant le chargement", ok: false, message: self.page_errors[ j ] } );
            }
            self.render();
            return self.summary();
        } );
    };

    // ?groups=ajustements,loot ne lance que les groupes dont le tag
    // [THEME] est listé (match insensible à la casse sur "[theme]"). Les
    // scénarios s'enchaînent sur le même personnage : un filtre peut casser
    // les pré-conditions d'une chaîne, les ignorés sont comptés à part
    self.getGroupsFilter                 = function () {
        let _raw                          = new URLSearchParams( location.search ).get( "groups" );
        if ( !_raw ) {
            return null;
        }
        self.groups_filter_raw             = _raw;
        let _to_return                    = [];
        let _parts                        = _raw.split( "," );
        for ( let i = 0, _size_i = _parts.length; i < _size_i; i++ ) {
            let _part                     = _parts[ i ].trim().toLowerCase();
            if ( _part ) {
                _to_return.push( "[" + _part + "]" );
            }
        }
        return _to_return.length ? _to_return : null;
    };

    self.isActive                        = function ( name ) {
        if ( !self.groups_filter ) {
            return true;
        }
        let _lower                       = name.toLowerCase();
        for ( let i = 0, _size_i = self.groups_filter.length; i < _size_i; i++ ) {
            if ( _lower.indexOf( self.groups_filter[ i ] ) !== -1 ) {
                return true;
            }
        }
        return false;
    };

    self._runNext                        = function ( index ) {
        if ( index >= self.tests.length ) {
            return Promise.resolve();
        }
        let _current                      = self.tests[ index ];
        if ( !self.isActive( _current.name ) ) {
            self.skipped.push( _current.name );
            return self._runNext( index + 1 );
        }
        let _result;
        try {
            _result                      = _current[ "function" ]();
        }
        catch ( error ) {
            self.results.push( { name: _current.name, ok: false, message: self.cleanMessage( error ) } );
            return self._runNext( index + 1 );
        }
        if ( _result && typeof _result.then === "function" ) {
            return _result.then( function () {
                self.results.push( { name: _current.name, ok: true, message: "" } );
                return self._runNext( index + 1 );
            }, function ( error ) {
                self.results.push( { name: _current.name, ok: false, message: self.cleanMessage( error ) } );
                return self._runNext( index + 1 );
            } );
        }
        self.results.push( { name: _current.name, ok: true, message: "" } );
        return self._runNext( index + 1 );
    };

    self.cleanMessage                    = function ( error ) {
        if ( error && error.message ) {
            // La stack d'une exception de test dit le fichier et la ligne du
            // crash — le rapport la porte, plus besoin de la console
            let _details                   = "";
            if ( error.stack ) {
                _details                   = " @ " + String( error.stack ).split( "\n" ).slice( 1, 4 ).join( " | " );
            }
            return error.message + _details;
        }
        return String( error );
    };

    self.summary                         = function () {
        let _failures                     = 0;
        for ( let i = 0, _size_i = self.results.length; i < _size_i; i++ ) {
            if ( !self.results[ i ].ok ) {
                _failures++;
            }
        }
        return { total: self.results.length, failures: _failures, passes: self.results.length - _failures, skipped: self.skipped.length };
    };

    //********************************************  REPORT  **************************************************//
    self.render                          = function () {
        let _summary                      = self.summary();
        let _container                    = document.getElementById( "test-report" );
        if ( !_container ) {
            return;
        }
        _container.innerHTML              = "";
        let _title                        = document.createElement( "div" );
        _title.className                  = "test-report-title";
        _title.innerText                  = "TESTS : " + _summary.passes + " OK / " + _summary.failures + " ECHECS (" + _summary.total + ")"
            + ( _summary.skipped ? " — " + _summary.skipped + " ignoré(s) ?groups=" + self.groups_filter_raw : "" );
        _container.appendChild( _title );
        let _close                        = document.createElement( "div" );
        _close.className                  = "test-report-close";
        _close.innerText                  = "Fermer";
        _close.onclick                    = function () {
            _container.style.display      = "none";
        };
        _title.appendChild( _close );
        for ( let i = 0, _size_i = self.results.length; i < _size_i; i++ ) {
            let _current                  = self.results[ i ];
            let _line                     = document.createElement( "div" );
            _line.className               = _current.ok ? "test-pass" : "test-fail";
            _line.innerText               = ( _current.ok ? "[OK]   " : "[ECHEC] " ) + _current.name;
            _container.appendChild( _line );
            if ( !_current.ok && _current.message ) {
                let _message              = document.createElement( "div" );
                _message.className        = "test-message";
                _message.innerText       = _current.message;
                _container.appendChild( _message );
            }
        }
        if ( _summary.failures === 0 ) {
            console.log( "%cTESTS : " + _summary.passes + " passes, 0 echec", "color:green;font-weight:bold" );
        }
        else {
            console.warn( "TESTS : " + _summary.passes + " passes, " + _summary.failures + " echecs" );
        }
    };

    return self;
})( TEST.RUNNER || {} );

/**
 * @typedef {Object} TEST.ASSERT
 */
TEST.ASSERT                             = (function ( self ) {
    function fail ( message ) {
        throw new Error( message );
    }

    self.ok                              = function ( condition, message ) {
        if ( !condition ) {
            fail( message || "Condition non remplie" );
        }
    };

    self.notOk                           = function ( condition, message ) {
        if ( condition ) {
            fail( message || "Condition remplie alors qu'elle ne devait pas l'etre" );
        }
    };

    self.equal                           = function ( current, expected, message ) {
        if ( current !== expected ) {
            fail( ( message || "Valeurs differentes" ) + " : attendu [" + String( expected ) + "], obtenu [" + String( current ) + "]" );
        }
    };

    self.notEqual                       = function ( current, expected, message ) {
        if ( current === expected ) {
            fail( ( message || "Valeurs identiques" ) + " : attendu different de [" + String( expected ) + "]" );
        }
    };

    self.deepEqual                       = function ( current, expected, message ) {
        if ( JSON.stringify( current ) !== JSON.stringify( expected ) ) {
            fail( ( message || "Structures differentes" ) + " : attendu [" + JSON.stringify( expected ) + "], obtenu [" + JSON.stringify( current ) + "]" );
        }
    };

    self.notNull                         = function ( value, message ) {
        if ( value === null || value === undefined ) {
            fail( ( message || "Valeur nulle" ) + " : attendu non nul, obtenu [" + String( value ) + "]" );
        }
    };

    self.isNull                          = function ( value, message ) {
        if ( value !== null && value !== undefined ) {
            fail( ( message || "Valeur non nulle" ) + " : attendu null, obtenu [" + String( value ) + "]" );
        }
    };

    self.isArray                         = function ( value, message ) {
        if ( !Array.isArray( value ) ) {
            fail( ( message || "Type incorrect" ) + " : attendu un tableau, obtenu [" + typeof value + "]" );
        }
    };

    self.throws                          = function ( test_function, message ) {
        try {
            test_function();
        }
        catch ( error ) {
            return error;
        }
        fail( ( message || "Aucune exception levee" ) );
    };

    return self;
})( TEST.ASSERT || {} );

//********************************************  HELPERS  **************************************************//
/**
 * Simule un clic reel sur un onglet : le meme appel que le onclick genere par
 * la lib (MANAGER.EventManagerV2.clickOnWindowNavigation), avec un event dont
 * la cible est l'onglet et le nom de groupe lu sur l'onglet lui-meme
 * (data-group-name). Retourne une Promise : la bascule de visibilite des
 * panneaux (callbackForPhase) passe par un setTimeout.
 */
TEST.clickTab                               = function ( container_selector, window_name ) {
    let _tab                            = document.querySelector( container_selector + " .gs-window-element-V2[data-name='" + window_name + "']" );
    let _params                         = {};
    _params[ WINDOW_V2.CONST.PARAM.WINDOW_GROUP_NAME ] = _tab.dataset.groupName;
    MANAGER.EventManagerV2.clickOnWindowNavigation(
        { target: _tab, button: 0, stopPropagation: function () {} },
        _params
    );
    return new Promise( function ( resolve ) { setTimeout( resolve, 50 ); } );
};

/**
 * Attente avant une assertion DOM sur un rendu differé (counters de la lib :
 * mise a jour du data-number debounced a 50 ms).
 */
TEST.wait                                   = function ( delay ) {
    return new Promise( function ( resolve ) { setTimeout( resolve, delay || 60 ); } );
};

/**
 * Exécute une chaîne de test en garantissant le nettoyage (restore de stub,
 * RESET de la feuille) même si une assertion lève en cours de chaîne : sans
 * ça, le stub reste en place et fait échouer en cascade toutes les suites
 * suivantes (Round 111).
 */
TEST.withCleanup                            = function ( promise, cleanup ) {
    return promise.then( function ( value ) {
        cleanup();
        return value;
    }, function ( error ) {
        cleanup();
        throw error;
    } );
};

/**
 * Attends la CONVERGENCE d'un badge de compteur : la valeur data-number
 * s'écrit en dérbauchée au bout de la chaîne clic → phase (callback au
 * tick suivant) → compteurs → badge (_askUpdateHTML 50 ms), et un onglet
 * laissé en arrière-plan voit ses timers throttlés par le navigateur —
 * une lecture à date fixe perd la course (Round 41 : wait 300 ne suffit
 * plus sur la vraie machine). Polling borné : l'assertion qui suit porte
 * le diagnostic si la convergence n'arrive jamais.
 */
TEST.waitCounterValue                       = function ( dom_element, expected_value, timeout_ms ) {
    let _deadline                           = Date.now() + ( timeout_ms || 3000 );
    let _expected                           = String( expected_value );
    return new Promise( function ( resolve ) {
        let _poll                           = function () {
            if ( dom_element && dom_element.getAttribute( "data-number" ) === _expected ) {
                resolve();
                return;
            }
            if ( Date.now() >= _deadline ) {
                resolve();
                return;
            }
            setTimeout( _poll, 50 );
        };
        _poll();
    } );
};

/**
 * Attente de convergence de la bascule d'onglet : le clic pose la phase au
 * tick suivant (callbackForPhase de la lib) et un onglet en arrière-plan
 * voit ses timers throttlés — lire data-current-phase à date fixe perd la
 * course (même règle que waitCounterValue). Polling borné jusqu'à ce qu'un
 * seul onglet porte RUNNING avec le data-name attendu.
 */
TEST.waitTabActive                          = function ( window_name, timeout_ms ) {
    let _deadline                           = Date.now() + ( timeout_ms || 3000 );
    return new Promise( function ( resolve ) {
        let _poll                           = function () {
            let _running                    = document.querySelectorAll( ".character-sheet-windows .gs-window-element-V2[data-current-phase='RUNNING']" );
            if ( _running.length === 1 && _running[ 0 ].getAttribute( "data-name" ) === window_name ) {
                let _tab_label              = _running[ 0 ].querySelector( ".gs-label" );
                if ( _tab_label && TEST.computedStyleInstant( _tab_label, "color" ).indexOf( "240, 216, 144" ) !== -1 ) {
                    resolve();
                    return;
                }
            }
            if ( Date.now() >= _deadline ) {
                resolve();
                return;
            }
            setTimeout( _poll, 50 );
        };
        _poll();
    } );
};

/**
 * Lit une propriété calculée SANS la transition : les couleurs sont
 * interpolées et le headless virtual-time avance l'animation par bonds —
 * figer la transition inline fait lire la valeur cible immédiatement.
 */
TEST.computedStyleInstant                   = function ( dom_element, property_name ) {
    let _previous                           = dom_element.style.transition;
    dom_element.style.transition            = "none";
    let _value                              = getComputedStyle( dom_element )[ property_name ];
    dom_element.style.transition            = _previous;
    return _value;
};

/**
 * Reinitialisation de la feuille en cours de suite : nouveau personnage,
 * fenetres reconstruites, indicateurs data-* nettoyes, popup fermee.
 * Le character_uuid optionnel fait booter la feuille SUR un save
 * (meme mecanisme que index?id=<uuid>) au lieu d'une page vide.
 * A appeler en tete d'un scenario pour repartir d'un etat vierge sans
 * recharger la page (les scenarios precedents mutent le personnage).
 */
TEST.RESET                                  = TEST.RESET || {};
TEST.RESET.sheet                            = function ( character_uuid ) {
    // Un ?id= laissé dans l'URL par un test précédent (création Firestore)
    // ferait planter le init() du reset (loadDataByUUID eval un save
    // inexistant) : le reset repart d'une URL propre, sans paramètre
    history.replaceState( null, "", location.pathname );
    // Auto-save loot : un timer en attente ne doit pas tirer pendant une
    // suite suivante (push fantôme dans le stub courant, toast parasite)
    if ( CONTROLLER.Character && CONTROLLER.Character._loot_auto_save_timer ) {
        clearTimeout( CONTROLLER.Character._loot_auto_save_timer );
        CONTROLLER.Character._loot_auto_save_timer = null;
    }
    if ( CONTROLLER.Character && CONTROLLER.Character._hideAutoSaveCountdown ) {
        CONTROLLER.Character._hideAutoSaveCountdown();
    }
    let _empty                             = function ( dom_element ) {
        while ( dom_element && dom_element.firstChild ) {
            dom_element.removeChild( dom_element.firstChild );
        }
    };
    _empty( document.querySelector( ".character-sheet-windows" ) );
    _empty( document.querySelector( ".characters-sheet-content" ) );
    let _popup                             = document.querySelector( "body > .popup" );
    if ( _popup ) {
        _popup.parentNode.removeChild( _popup );
    }
    // Une modale de service restee ouverte par une suite morte pollue les
    // suivantes (querySelector "body > .modal") : le reset la retire
    let _modal                             = document.querySelector( "body > .modal" );
    if ( _modal ) {
        _modal.parentNode.removeChild( _modal );
    }
    // Les popups d'INFORMATION refermées restent au DOM (masquées) et une
    // popup restée RUNNING polluerait TOUTES les suites suivantes (les
    // assertions d'ouverture lisent l'overlay RUNNING) : le reset les
    // referme par l'API, phase et coherence des contenu restent justes
    if ( CONTROLLER.Main && CONTROLLER.Main.popups_object ) {
        for ( let _p = CONTROLLER.Main.popups_object.getSize() - 1; _p >= 0; _p-- ) {
            CONTROLLER.Main.doActionAfter( "event__popup__close", { "param__popup__uuid": CONTROLLER.Main.popups_object.getContent( _p ).getUUID() } );
        }
    }
    CONTROLLER.Character.edition_popup     = null;
    delete document.body.dataset.isRaceSet;
    delete document.body.dataset.isClassSet;
    delete document.body.dataset.levelupMissing;
    delete document.body.dataset.remoteAccess;
    delete document.body.dataset.dreamActive;
    let _access_badge                      = document.querySelector( ".character-sheet-windows .remote-access-badge" );
    if ( _access_badge ) {
        _access_badge.parentNode.removeChild( _access_badge );
    }
    CONTROLLER.Character.init( character_uuid );
};
