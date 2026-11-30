"use strict";
// Persistance distante des personnages : un document Firestore par
// personnage dans la collection "characters" (id = uuid, champs save/name/
// owner/updatedAt). Le repo étant public, l'accès est verrouillé par
// propriétaire : auth Firebase email/mot de passe, règles Firestore
// "request.auth.uid == resource.data.owner" (get/create/update), pas de
// list. Sans config (placeholder) ou sans SDK (tests hors ligne), tout
// résout null/false : le fallback local prend le relais, aucun appel réel.
REMOTE.Save = (function ( self ) {

    self.COLLECTION = "characters";

    self.db    = null;
    self.auth  = null;
    self.ready = false;
    self.user  = null;

    self._tried           = false;
    self._auth_listeners  = [];
    self._login_overlay   = null;
    self._login_callbacks = [];

    self._ensure = function () {
        if ( self._tried ) {
            return;
        }
        self._tried = true;
        try {
            if ( !window.firebase || typeof firebase.auth !== "function" || typeof firebase.firestore !== "function" || REMOTE.FIREBASE_CONFIG.apiKey.indexOf( "VOTRE" ) !== -1 ) {
                return;
            }
            if ( !firebase.apps.length ) {
                firebase.initializeApp( REMOTE.FIREBASE_CONFIG );
            }
            self.db    = firebase.firestore();
            self.auth  = firebase.auth();
            self.ready = true;
            console.log( "[REMOTE] Firestore prêt, projet " + REMOTE.FIREBASE_CONFIG.projectId );
            self.auth.onAuthStateChanged( function ( user ) {
                self.user             = user;
                console.log( "[REMOTE] auth:", user ? user.uid : "pas connecté" );
                let _listeners        = self._auth_listeners;
                self._auth_listeners  = [];
                for ( let i = 0, _size = _listeners.length; i < _size; i++ ) {
                    _listeners[ i ]( user );
                }
            } );
        }
        catch ( err ) {
            self.ready = false;
        }
    };

    self.isConfigured = function () {
        self._ensure();
        return self.ready;
    };

    // Résout l'utilisateur courant (null si pas connecté), dès que l'état
    // d'auth est connu
    self.whenAuth = function () {
        self._ensure();
        if ( !self.ready ) {
            return Promise.resolve( null );
        }
        if ( self.user ) {
            return Promise.resolve( self.user );
        }
        return new Promise( function ( resolve ) {
            self._auth_listeners.push( resolve );
        } );
    };

    //********************************************  LOGIN OVERLAY  **************************************************//
    // Petit overlay email/mot de passe au boot si ?id= sans session, ou au
    // premier 💾 : « Se connecter » / « Créer le compte » / fermer (fermer =
    // on_done(null), le local prend le relais)
    self.askLogin = function ( on_done ) {
        self._ensure();
        if ( !self.ready ) {
            if ( on_done ) { on_done( null ); }
            return;
        }
        if ( self.user ) {
            if ( on_done ) { on_done( self.user ); }
            return;
        }
        if ( on_done ) {
            self._login_callbacks.push( on_done );
        }
        if ( self._login_overlay ) {
            return;
        }
        let overlay = SERVICE.DOM.createElement( "div", { class: "remote-login-overlay" } );
        let box     = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "remote-login-box" } ), overlay );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "remote-login-title" }, "Connexion Firebase" ), box );
        let email_input = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "input", {
            "class": "remote-login-input", "type": "email", "placeholder": "E-mail"
        } ), box );
        let pass_input  = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "input", {
            "class": "remote-login-input", "type": "password", "placeholder": "Mot de passe"
        } ), box );
        let error_line  = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "remote-login-error" } ), box );
        let actions     = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "remote-login-actions" } ), box );
        let close_login = function ( user ) {
            if ( overlay.parentNode ) {
                overlay.parentNode.removeChild( overlay );
            }
            self._login_overlay = null;
            let _callbacks          = self._login_callbacks;
            self._login_callbacks   = [];
            for ( let i = 0, _size = _callbacks.length; i < _size; i++ ) {
                _callbacks[ i ]( user );
            }
        };
        // Les valeurs des champs ne voyagent jamais inline : le handler les
        // lit dans l'overlay au clic
        overlay.addEventListener( "click", function ( event ) {
            let _target = event.target;
            if ( _target.classList.contains( "remote-login-close" ) ) {
                close_login( null );
                return;
            }
            if ( _target.classList.contains( "remote-login-submit" ) ) {
                let _email = email_input.value.trim();
                let _pass  = pass_input.value;
                if ( !_email || !_pass ) {
                    error_line.textContent = "E-mail et mot de passe requis.";
                    return;
                }
                error_line.textContent = "";
                let _mode = _target.getAttribute( "data-mode" );
                let _call = _mode === "create" ? self.auth.createUserWithEmailAndPassword( _email, _pass )
                                               : self.auth.signInWithEmailAndPassword( _email, _pass );
                _call.then( function () {
                    close_login( self.auth.currentUser );
                } ).catch( function ( err ) {
                    error_line.textContent = err && err.message ? err.message : "Connexion impossible.";
                } );
            }
        } );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", {
            class  : "remote-login-button remote-login-submit",
            "data-mode": "login"
        }, "Se connecter" ), actions );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", {
            class  : "remote-login-button remote-login-submit",
            "data-mode": "create"
        }, "Créer le compte" ), actions );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "remote-login-close", title: "Fermer (chargement local)" }, "×" ), box );
        document.body.appendChild( overlay );
        self._login_overlay = overlay;
        email_input.focus();
    };

    //********************************************  READ / WRITE  **************************************************//
    self._pushAs = function ( user, uuid, save_data, name ) {
        return self.db.collection( self.COLLECTION ).doc( uuid ).set( {
            "save"     : save_data,
            "name"     : name || uuid,
            "owner"    : user.uid,
            "updatedAt": firebase.firestore.FieldValue.serverTimestamp()
        }, { "merge": true } ).then( function () {
            console.log( "[REMOTE] push OK:", uuid );
            return true;
        } ).catch( function ( err ) {
            console.warn( "[REMOTE] push refusé:", uuid, err && err.message ? err.message : err );
            return false;
        } );
    };

    // Pousse le save (objet getDataToSave) avec le propriétaire = uid du
    // compte connecté. Si personne n'est connecté, l'overlay de login
    // s'ouvre et le push est relancé après connexion. Résout true si écrit.
    self.push = function ( uuid, save_data, name ) {
        return self.whenAuth().then( function ( user ) {
            if ( user ) {
                return self._pushAs( user, uuid, save_data, name );
            }
            if ( !self.ready ) {
                return false;
            }
            return new Promise( function ( resolve ) {
                self.askLogin( function ( logged_user ) {
                    if ( logged_user ) {
                        self._pushAs( logged_user, uuid, save_data, name ).then( resolve );
                    }
                    else {
                        resolve( false );
                    }
                } );
            } );
        } );
    };

    // Lit le save d'un personnage (get par id — le list est interdit par les
    // règles). Essaie l'uuid tel quel puis en minuscules. Résout l'objet
    // save, ou null (pas de doc, pas connecté, ou erreur réseau)
    self.fetch = function ( uuid ) {
        return self.whenAuth().then( function ( user ) {
            if ( !user || !self.ready ) {
                return null;
            }
            let _get = function ( doc_id ) {
                return self.db.collection( self.COLLECTION ).doc( doc_id ).get().then( function ( snap ) {
                    if ( snap.exists ) {
                        return snap.data().save || null;
                    }
                    return null;
                } );
            };
            return _get( uuid ).then( function ( found ) {
                if ( found || String( uuid ).toLowerCase() === String( uuid ) ) {
                    return found;
                }
                return _get( String( uuid ).toLowerCase() );
            } ).catch( function () {
                return null;
            } );
        } );
    };

    return self;
})( REMOTE.Save || {} );
