"use strict";
// Persistance distante des personnages : un document Firestore par
// personnage dans la collection "characters" (id = uuid, champs save/name/
// owner/members/updatedAt). Le repo étant public, l'accès est verrouillé :
// auth Firebase email/mot de passe, règles Firestore — get pour tout compte
// connecté (l'invité voit la fiche en lecture seule), create/update pour le
// propriétaire et les membres (owner inchangé), pas de list. Sans config
// (placeholder) ou sans SDK (tests hors ligne), tout résout null/false :
// le fallback local prend le relais, aucun appel réel.
REMOTE.Save = (function ( self ) {

    self.COLLECTION = "characters";

    self.db    = null;
    self.auth  = null;
    self.ready = false;
    self.user  = null;
    // L'état d'auth est connu dès que onAuthStateChanged a tiré (même avec
    // null) : sans ce flag, un whenAuth() appelé après l'event pousserait
    // un listener jamais rappelé (feuille vide sans ?id= : _ensure n'est
    // lancé qu'au premier 💾, l'event auth a déjà tiré) et la promesse ne
    // résoudrait jamais — la sauvegarde resterait bloquée sans rien faire
    self.auth_known = false;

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
                self.auth_known       = true;
                console.log( "[REMOTE] auth:", user ? user.uid : "pas connecté" );
                if ( user ) {
                    self.ensureUserProfile( user );
                }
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
        if ( self.auth_known ) {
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
        let _doc_ref = self.db.collection( self.COLLECTION ).doc( uuid );
        // Un document existant garde son propriétaire : un membre pousse
        // save/name/updatedAt par update() SANS owner (la règle Firestore
        // exige owner inchangé — un set() avec owner = uid du membre serait
        // refusé, et la sauvegarde retomberait sur le fichier .js local).
        // Retourne { ok, created } : created = le doc n'existait pas (création),
        // pour que l'appelant pose ?id=<uuid> dans l'URL (feuille ouverte sans id)
        return _doc_ref.get().then( function ( snap ) {
            let _created = !snap.exists;
            let _data    = {
                "save"     : save_data,
                "name"     : name || uuid,
                "updatedAt": firebase.firestore.FieldValue.serverTimestamp()
            };
            if ( _created ) {
                _data.owner = user.uid;
                return _doc_ref.set( _data ).then( function () { return { "ok": true, "created": true }; } );
            }
            return _doc_ref.update( _data ).then( function () { return { "ok": true, "created": false }; } );
        } ).then( function ( res ) {
            console.log( "[REMOTE] push OK:", uuid, res.created ? "(créé)" : "" );
            return res;
        } ).catch( function ( err ) {
            console.warn( "[REMOTE] push refusé:", uuid, err && err.message ? err.message : err );
            return { "ok": false, "created": false };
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

    // Push SANS overlay de login : résout le résultat de _pushAs si un
    // utilisateur est DÉJÀ connecté, false sinon. Réservé à l'auto-save
    // (une sauvegarde automatique ne doit jamais ouvrir askLogin, contrairement
    // au 💾 manuel)
    self.pushSilent = function ( uuid, save_data, name ) {
        return self.whenAuth().then( function ( user ) {
            if ( user && self.ready ) {
                return self._pushAs( user, uuid, save_data, name );
            }
            return false;
        } );
    };

    // Lit le save d'un personnage (get par id — le list est interdit par les
    // règles). Essaie l'uuid tel quel, en minuscules puis « Capitalisé »
    // (un get par id est sensible à la casse : ?id=arkus doit trouver "Arkus").
    // Résout l'objet save, ou null (pas de doc, pas connecté, ou erreur réseau)
    self.fetch = function ( uuid ) {
        return self.fetchDoc( uuid ).then( function ( doc ) {
            return doc ? doc.save : null;
        } );
    };

    //********************************************  GROUPE (destinataires « Donner à… »)  **************************************************//
    // Le list de characters est autorisé à tout compte connecté (règle Firestore,
    // « Charger la base » d'admin.html l'utilise déjà) : la feuille liste les
    // personnages du MÊME owner pour proposer les destinataires d'un transfert.
    // admin_groups/{owner_uid} : get ouvert à tout connecté (les noms de groupes
    // servent de libellé), écriture réservée au propriétaire.
    self.GROUPS_COLLECTION = "admin_groups";

    // Tous les documents personnages : [ { id, name, owner, members } ] — []
    // si pas connecté ou refus (la saisie manuelle de la popup reste dispo)
    self.listCharacters = function () {
        return self.whenAuth().then( function ( user ) {
            if ( !user || !self.ready ) {
                return [];
            }
            return self.db.collection( self.COLLECTION ).get().then( function ( snap ) {
                let to_return = [];
                snap.forEach( function ( doc ) {
                    let _data = doc.data();
                    to_return.push( {
                        "id"     : doc.id,
                        "name"   : _data.name || doc.id,
                        "owner"  : _data.owner || null,
                        "members": _data.members || []
                    } );
                } );
                return to_return;
            } );
        } ).catch( function () {
            return [];
        } );
    };

    // Les groupes nommés d'un compte admin : [ { name, character_ids } ] — [] si refus
    self.fetchAdminGroups = function ( owner_uid ) {
        self._ensure();
        if ( !self.ready || !owner_uid ) {
            return Promise.resolve( [] );
        }
        return self.db.collection( self.GROUPS_COLLECTION ).doc( owner_uid ).get().then( function ( snap ) {
            let _data = snap.exists ? snap.data() : null;
            return ( _data && _data.items ) ? _data.items : [];
        } ).catch( function () {
            return [];
        } );
    };

    //********************************************  NOTES COMMUNES (shared_notes)  **************************************************//
    // Un document par note commune du groupe : { owner, groups, category,
    // title, text, author, updatedAt }. Lecture/écriture à tout compte
    // connecté ; le filtrage « membres du groupe » se fait côté feuille
    // (admin_groups), comme la liste des destinataires « Donner à… ».
    self.SHARED_NOTES_COLLECTION = "shared_notes";

    // Toutes les notes communes : [ { id, owner, groups, category, title, text, author, updatedAt } ] — [] si refus
    self.listSharedNotes = function () {
        return self.whenAuth().then( function ( user ) {
            if ( !user || !self.ready ) {
                return [];
            }
            return self.db.collection( self.SHARED_NOTES_COLLECTION ).get().then( function ( snap ) {
                let to_return = [];
                snap.forEach( function ( doc ) {
                    let _data = doc.data();
                    to_return.push( {
                        "id"       : doc.id,
                        "owner"    : _data.owner || null,
                        "groups"   : _data.groups || [],
                        "category" : _data.category || "",
                        "title"    : _data.title || "",
                        "text"     : _data.text || "",
                        "author"   : _data.author || "",
                        "updatedAt": _data.updatedAt || null
                    } );
                } );
                return to_return;
            } );
        } ).catch( function () {
            return [];
        } );
    };

    // Ajoute une note commune (author = compte connecté, updatedAt serveur)
    self.addSharedNote = function ( data ) {
        return self.whenAuth().then( function ( user ) {
            if ( !user || !self.ready ) {
                return { "ok": false, "error": "offline" };
            }
            let _data = {};
            let _keys = Object.keys( data || {} );
            for ( let i = 0, _size_i = _keys.length; i < _size_i; i++ ) {
                _data[ _keys[ i ] ] = data[ _keys[ i ] ];
            }
            _data.author    = user.email || user.uid;
            _data.updatedAt = firebase.firestore.FieldValue.serverTimestamp();
            return self.db.collection( self.SHARED_NOTES_COLLECTION ).add( _data ).then( function ( ref ) {
                return { "ok": true, "id": ref.id };
            } );
        } ).catch( function ( error ) {
            // Le code d'erreur Firestore est conservé pour le feedback de la
            // feuille : « permission-denied » = règles à mettre à jour dans la
            // console, « unavailable » = réseau
            console.warn( "[REMOTE] shared_notes refusé :", error && error.code ? error.code : error );
            return { "ok": false, "error": ( error && error.code ) || "error" };
        } );
    };

    // Écrase une note commune — DERNIER GAGNE : update() remplace les champs
    // donnés (category/title/text), owner/groups du doc sont conservés
    self.saveSharedNote = function ( note_id, data ) {
        return self.whenAuth().then( function ( user ) {
            if ( !user || !self.ready ) {
                return { "ok": false, "error": "offline" };
            }
            let _data = {};
            let _keys = Object.keys( data || {} );
            for ( let i = 0, _size_i = _keys.length; i < _size_i; i++ ) {
                _data[ _keys[ i ] ] = data[ _keys[ i ] ];
            }
            _data.author    = user.email || user.uid;
            _data.updatedAt = firebase.firestore.FieldValue.serverTimestamp();
            return self.db.collection( self.SHARED_NOTES_COLLECTION ).doc( note_id ).update( _data ).then( function () {
                return { "ok": true };
            } );
        } ).catch( function ( error ) {
            // Le code d'erreur Firestore est conservé pour le feedback de la
            // feuille : « permission-denied » = règles à mettre à jour dans la
            // console, « unavailable » = réseau
            console.warn( "[REMOTE] shared_notes refusé :", error && error.code ? error.code : error );
            return { "ok": false, "error": ( error && error.code ) || "error" };
        } );
    };

    // Supprime une note commune pour tout le groupe
    self.removeSharedNote = function ( note_id ) {
        return self.whenAuth().then( function ( user ) {
            if ( !user || !self.ready ) {
                return { "ok": false, "error": "offline" };
            }
            return self.db.collection( self.SHARED_NOTES_COLLECTION ).doc( note_id ).delete().then( function () {
                return { "ok": true };
            } );
        } ).catch( function ( error ) {
            // Le code d'erreur Firestore est conservé pour le feedback de la
            // feuille : « permission-denied » = règles à mettre à jour dans la
            // console, « unavailable » = réseau
            console.warn( "[REMOTE] shared_notes refusé :", error && error.code ? error.code : error );
            return { "ok": false, "error": ( error && error.code ) || "error" };
        } );
    };

    //********************************************  SHARING (membres)  **************************************************//
    // Un personnage appartient à un propriétaire (owner) et peut être
    // partagé en écriture à des membres (tableau d'uids). users/{uid} porte
    // l'e-mail public du compte (résolution e-mail -> uid), access_requests
    // porte les demandes d'accès en attente du propriétaire
    self.USERS_COLLECTION    = "users";
    self.REQUESTS_COLLECTION = "access_requests";

    // Candidats d'id de document pour un uuid demandé : tel quel, en
    // minuscules, puis « Capitalisé » — dédupliqués ("arkus" -> [ "arkus", "Arkus" ])
    self._docIdVariants = function ( uuid ) {
        let _str   = String( uuid );
        let _lower = _str.toLowerCase();
        let _cap   = _lower.charAt( 0 ).toUpperCase() + _lower.slice( 1 );
        let _out   = [];
        [ _str, _lower, _cap ].forEach( function ( v ) {
            if ( v && _out.indexOf( v ) === -1 ) {
                _out.push( v );
            }
        } );
        return _out;
    };

    // Le doc complet du personnage : { save, name, owner, members } ou null
    // Essaie chaque variante de casse de l'uuid jusqu'à trouver le document
    self.fetchDoc = function ( uuid ) {
        return self.whenAuth().then( function ( user ) {
            if ( !user || !self.ready ) {
                return null;
            }
            let _get = function ( doc_id ) {
                return self.db.collection( self.COLLECTION ).doc( doc_id ).get().then( function ( snap ) {
                    if ( snap.exists ) {
                        return snap.data();
                    }
                    return null;
                } );
            };
            let _candidates = self._docIdVariants( uuid );
            let _try = function ( index ) {
                if ( index >= _candidates.length ) {
                    return Promise.resolve( null );
                }
                return _get( _candidates[ index ] ).then( function ( found ) {
                    return found || _try( index + 1 );
                } );
            };
            return _try( 0 ).catch( function () {
                return null;
            } );
        } );
    };

    // Transfert DIRECT d'un objet vers un autre personnage : lit le doc du
    // destinataire (get autorisé à tout connecté), pousse l'entrée dans son
    // save.stuffs par update() — la règle characters autorise owner, membre
    // ou admin. Résout { ok, name, doc_id } ou { ok:false, error } avec
    // error = "offline" | "notfound" | "denied" | "error"
    // « Donner à… » : l'objet part en LOOT du destinataire (section
    // Notifications de sa feuille) — il le voit arriver, peut le PRENDRE
    // (→ sac à dos, données conservées via le champ "stuff" de la ligne) ou
    // le REFUSER (✕ nettoyer) ; il n'est jamais posé directement dans son
    // équipement
    self.transferStuffTo = function ( to_uuid, stuff_data, from_name ) {
        return self.whenAuth().then( function ( user ) {
            if ( !user || !self.ready ) {
                return { "ok": false, "error": "offline" };
            }
            let _entry      = self.buildTransferLootEntry( stuff_data, from_name || "" );
            let _candidates = self._docIdVariants( to_uuid );
            let _try = function ( index ) {
                if ( index >= _candidates.length ) {
                    return Promise.resolve( { "ok": false, "error": "notfound" } );
                }
                let _doc_id = _candidates[ index ];
                return self.db.collection( self.COLLECTION ).doc( _doc_id ).get().then( function ( snap ) {
                    if ( !snap.exists ) {
                        return _try( index + 1 );
                    }
                    let _doc_data     = snap.data();
                    let _remote_save  = _doc_data.save || {};
                    _remote_save.loot = _remote_save.loot || [];
                    _remote_save.loot.push( _entry );
                    return self.db.collection( self.COLLECTION ).doc( _doc_id ).update( {
                        "save"     : _remote_save,
                        "updatedAt": firebase.firestore.FieldValue.serverTimestamp()
                    } ).then( function () {
                        // Doc de claims (même canal que l'envoi admin de loot)
                        self.db.collection( "loot_claims" ).doc( _entry.uuid ).set( LOOT.buildClaimsDoc( _entry, 1 ) ).catch( function () {} );
                        console.log( "[REMOTE] transfert OK:", _doc_data.name || _doc_id );
                        return { "ok": true, "name": _doc_data.name || _doc_id, "doc_id": _doc_id };
                    } );
                } );
            };
            return _try( 0 ).catch( function ( err ) {
                console.warn( "[REMOTE] transfert refusé:", to_uuid, err && err.message ? err.message : err );
                let _error = err && err.code === "permission-denied" ? "denied" : "error";
                return { "ok": false, "error": _error };
            } );
        } );
    };

    // Entrée de loot construite pour un transfert joueur → joueur : une seule
    // ligne portant l'objet ENTIER (champ "stuff" = son save complet, repris
    // tel quel à la prise côté destinataire)
    self.buildTransferLootEntry = function ( stuff_data, from_name ) {
        let coins       = {};
        let coins_total = {};
        for ( let c = 0, _size_c = LOOT.COIN_KEYS.length; c < _size_c; c++ ) {
            coins[ LOOT.COIN_KEYS[ c ] ]       = 0;
            coins_total[ LOOT.COIN_KEYS[ c ] ] = 0;
        }
        let qty = parseInt( stuff_data.quantity, 10 ) || 1;
        return {
            "uuid"        : "loot__transfer__" + Date.now() + "__" + Math.floor( Math.random() * 1000000000 ).toString( 36 ),
            "name"        : "Don de " + ( from_name || "un autre personnage" ),
            "lines"       : [ {
                "item"       : stuff_data.value,
                "qty"        : qty,
                "qty_total"  : qty,
                "unidentified": !!stuff_data.unidentified,
                "kind"       : stuff_data.kind,
                "stuff"      : stuff_data
            } ],
            "coins"       : coins,
            "coins_total" : coins_total,
            "note"        : "",
            "comment"     : from_name ? "Donné par " + from_name : "",
            "rolls"       : [],
            "found"       : false
        };
    };

    // Listener temps réel sur le doc du personnage : toute écriture DISTANTE
    // (don d'un membre, loot admin, réponse MJ) appelle on_change( doc_data ) —
    // la feuille se rafraîchit sans F5. Retourne une promesse de la fonction
    // de désinscription
    self.listenDoc = function ( uuid, on_change ) {
        return self.whenAuth().then( function ( user ) {
            if ( !user || !self.ready ) {
                return function () {};
            }
            let _candidates = self._docIdVariants( uuid );
            let _try = function ( index ) {
                if ( index >= _candidates.length ) {
                    return Promise.resolve( function () {} );
                }
                let _doc_id = _candidates[ index ];
                return self.db.collection( self.COLLECTION ).doc( _doc_id ).get().then( function ( snap ) {
                    if ( !snap.exists ) {
                        return _try( index + 1 );
                    }
                    return self.db.collection( self.COLLECTION ).doc( _doc_id ).onSnapshot( function ( snap2 ) {
                        if ( snap2.exists ) {
                            on_change( snap2.data() );
                        }
                    } );
                } );
            };
            return _try( 0 ).catch( function () {
                return function () {};
            } );
        } );
    };

    self.isMember = function ( doc_data, uid ) {
        if ( !doc_data || !uid ) {
            return false;
        }
        if ( doc_data.owner === uid ) {
            return true;
        }
        let members = doc_data.members || [];
        return members.indexOf( uid ) !== -1;
    };

    // Upsert du profil public users/{uid} = { email } à chaque connexion
    self.ensureUserProfile = function ( user ) {
        if ( !self.ready || !user ) {
            return Promise.resolve( false );
        }
        return self.db.collection( self.USERS_COLLECTION ).doc( user.uid ).set( {
            "email"    : user.email || "",
            "updatedAt": firebase.firestore.FieldValue.serverTimestamp()
        }, { "merge": true } ).then( function () {
            return true;
        } ).catch( function () {
            return false;
        } );
    };

    // Résout un e-mail en uid via la collection users (list/get publics)
    self.findUidByEmail = function ( email ) {
        let _trimmed = ( email || "" ).trim().toLowerCase();
        if ( !_trimmed || !self.ready ) {
            return Promise.resolve( null );
        }
        return self.db.collection( self.USERS_COLLECTION ).where( "email", "==", _trimmed ).limit( 1 ).get().then( function ( snap ) {
            if ( snap.empty ) {
                return null;
            }
            return snap.docs[ 0 ].id;
        } ).catch( function () {
            return null;
        } );
    };

    // Les membres du doc avec leur e-mail résolu : [ { uid, email } ]
    self.getMemberInfos = function ( doc_data ) {
        if ( !self.ready || !doc_data ) {
            return Promise.resolve( [] );
        }
        let members = doc_data.members || [];
        let _infos  = [ { "uid": doc_data.owner, "email": null, "owner": true } ];
        let _promises = members.map( function ( uid ) {
            return self.db.collection( self.USERS_COLLECTION ).doc( uid ).get().then( function ( snap ) {
                return { "uid": uid, "email": snap.exists ? snap.data().email : null };
            } ).catch( function () {
                return { "uid": uid, "email": null };
            } );
        } );
        return Promise.all( _promises ).then( function ( resolved ) {
            return _infos.concat( resolved );
        } );
    };

    self.addMember = function ( uuid, member_uid ) {
        if ( !self.ready || !member_uid ) {
            return Promise.resolve( false );
        }
        return self.db.collection( self.COLLECTION ).doc( uuid ).update( {
            "members": firebase.firestore.FieldValue.arrayUnion( member_uid )
        } ).then( function () {
            return true;
        } ).catch( function () {
            return false;
        } );
    };

    self.removeMember = function ( uuid, member_uid ) {
        if ( !self.ready || !member_uid ) {
            return Promise.resolve( false );
        }
        return self.db.collection( self.COLLECTION ).doc( uuid ).update( {
            "members": firebase.firestore.FieldValue.arrayRemove( member_uid )
        } ).then( function () {
            return true;
        } ).catch( function () {
            return false;
        } );
    };

    //********************************************  ACCESS REQUESTS  **************************************************//
    self._requestId = function ( uuid, uid ) {
        return uuid + "__" + uid;
    };

    // L'invité (connecté, non membre) dépose une demande d'accès
    self.createAccessRequest = function ( uuid, user ) {
        if ( !self.ready || !user ) {
            return Promise.resolve( false );
        }
        return self.db.collection( self.REQUESTS_COLLECTION ).doc( self._requestId( uuid, user.uid ) ).set( {
            "character": uuid,
            "uid"      : user.uid,
            "email"    : user.email || "",
            "status"   : "pending",
            "createdAt": firebase.firestore.FieldValue.serverTimestamp()
        } ).then( function () {
            return true;
        } ).catch( function () {
            return false;
        } );
    };

    // Les demandes en attente d'un personnage (list public en lecture).
    // Un seul where + filtre status côté client : deux where == exigeraient
    // un index composite Firestore à créer à la main dans la console
    self.listAccessRequests = function ( uuid ) {
        if ( !self.ready ) {
            return Promise.resolve( [] );
        }
        return self.db.collection( self.REQUESTS_COLLECTION ).where( "character", "==", uuid ).get().then( function ( snap ) {
            let to_return = [];
            snap.forEach( function ( doc ) {
                let _data    = doc.data();
                if ( _data.status !== "pending" ) {
                    return;
                }
                to_return.push( { "id": doc.id, "uid": _data.uid, "email": _data.email, "status": _data.status } );
            } );
            return to_return;
        } ).catch( function () {
            return [];
        } );
    };

    self.hasPendingRequest = function ( uuid, uid ) {
        if ( !self.ready || !uid ) {
            return Promise.resolve( false );
        }
        return self.db.collection( self.REQUESTS_COLLECTION ).doc( self._requestId( uuid, uid ) ).get().then( function ( snap ) {
            return snap.exists && snap.data().status === "pending";
        } ).catch( function () {
            return false;
        } );
    };

    // Le propriétaire accepte : le demandeur rejoint les membres, la
    // demande passe à "accepted"
    self.acceptRequest = function ( uuid, request ) {
        if ( !self.ready || !request ) {
            return Promise.resolve( false );
        }
        return self.addMember( uuid, request.uid ).then( function ( added ) {
            if ( !added ) {
                return false;
            }
            return self.db.collection( self.REQUESTS_COLLECTION ).doc( request.id ).update( { "status": "accepted" } ).then( function () {
                return true;
            } ).catch( function () {
                return true;
            } );
        } );
    };

    // L'invité non membre se voit proposer l'écran de demande d'accès :
    // « Demander l'accès » dépose la demande, « Fermer » retombe en local
    self.askAccess = function ( uuid, doc_data, on_done ) {
        self._ensure();
        if ( !self.ready ) {
            if ( on_done ) { on_done( "local" ); }
            return;
        }
        let overlay = SERVICE.DOM.createElement( "div", { class: "remote-login-overlay" } );
        let box     = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "remote-login-box" } ), overlay );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "remote-login-title" }, "Personnage partagé" ), box );
        let info = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "remote-login-error" }, "Ce personnage appartient à un autre compte." ), box );
        let actions = SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "remote-login-actions" } ), box );
        let close_access = function ( result ) {
            if ( overlay.parentNode ) {
                overlay.parentNode.removeChild( overlay );
            }
            if ( on_done ) { on_done( result ); }
        };
        overlay.addEventListener( "click", function ( event ) {
            let _target = event.target;
            if ( _target.classList.contains( "remote-login-close" ) ) {
                close_access( "local" );
                return;
            }
            if ( _target.classList.contains( "remote-access-request" ) ) {
                self.whenAuth().then( function ( user ) {
                    if ( !user ) {
                        close_access( "local" );
                        return;
                    }
                    self.createAccessRequest( uuid, user ).then( function () {
                        info.textContent = "Demande envoyée au propriétaire.";
                        _target.textContent = "Demande en attente";
                        _target.setAttribute( "data-sent", "1" );
                    } );
                } );
            }
        } );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "remote-login-button remote-access-request" }, "Demander l'accès" ), actions );
        SERVICE.DOM.addElementTo( SERVICE.DOM.createElement( "div", { class: "remote-login-close", title: "Fermer (la feuille reste visible en lecture seule)" }, "×" ), box );
        document.body.appendChild( overlay );
    };

    //********************************************  LOOT CLAIMS  **************************************************//
    // Collection loot_claims : UN document par entrée de loot (id = uuid),
    // créé par l'admin à l'envoi avec les totaux du tirage. Chaque joueur
    // claim une ligne par TRANSACTION (premier arrivé, premier servi).
    // Sans SDK/config, tout résout null/{ok:true} : la prise reste locale.
    self.fetchLootClaims = function ( loot_uuid ) {
        self._ensure();
        if ( !self.ready ) {
            return Promise.resolve( null );
        }
        return self.db.collection( "loot_claims" ).doc( loot_uuid ).get().then( function ( snap ) {
            return snap.exists ? snap.data() : null;
        } ).catch( function () {
            return null;
        } );
    };

    self.claimLootLine = function ( loot_uuid, line_key, qty, coins_amount, totals, name ) {
        self._ensure();
        if ( !self.ready ) {
            return Promise.resolve( { "ok": true, "claims_doc": null } );
        }
        let ref = self.db.collection( "loot_claims" ).doc( loot_uuid );
        return self.db.runTransaction( function ( transaction ) {
            return ref.get().then( function ( snap ) {
                let doc = snap.exists ? snap.data() : { "totals": totals, "claims": {} };
                if ( !doc.totals ) { doc.totals = totals; }
                if ( !doc.claims ) { doc.claims = {}; }
                let claims = doc.claims[ line_key ] || [];
                let by     = claims.map( function ( claim ) { return claim.name; } );
                if ( line_key === "coins" ) {
                    for ( let c = 0, _size_c = LOOT.COIN_KEYS.length; c < _size_c; c++ ) {
                        let coin_key = LOOT.COIN_KEYS[ c ];
                        let taken    = 0;
                        for ( let i = 0, _size_i = claims.length; i < _size_i; i++ ) {
                            taken += ( claims[ i ].coins && claims[ i ].coins[ coin_key ] ) || 0;
                        }
                        let remaining = ( ( doc.totals.coins || {} )[ coin_key ] || 0 ) - taken;
                        if ( ( coins_amount[ coin_key ] || 0 ) > remaining ) {
                            return { "ok": false, "by": by, "remaining_coins": remaining, "coin": coin_key, "claims_doc": doc };
                        }
                    }
                    claims.push( { "uid": self.user ? self.user.uid : null, "name": name, "coins": coins_amount } );
                }
                else {
                    let total       = doc.totals[ line_key ] || 0;
                    let taken_qty   = 0;
                    for ( let i = 0, _size_i = claims.length; i < _size_i; i++ ) {
                        taken_qty += claims[ i ].qty || 0;
                    }
                    let remaining_qty = total - taken_qty;
                    if ( qty > remaining_qty ) {
                        return { "ok": false, "by": by, "remaining": remaining_qty, "claims_doc": doc };
                    }
                    claims.push( { "uid": self.user ? self.user.uid : null, "name": name, "qty": qty } );
                }
                doc.claims[ line_key ] = claims;
                transaction.set( ref, doc );
                return { "ok": true, "claims_doc": doc };
            } );
        } ).catch( function () {
            return { "ok": false, "error": true, "claims_doc": null };
        } );
    };

    //********************************************  IDENTIFY REQUESTS  **************************************************//
    // Collection identify_requests : une demande par choix de tradition dans
    // la popup « Identifier une magie » (PF2 : compétence selon la tradition,
    // au moins qualifié requis). La demande porte tradition + compétence +
    // rang, sans jet. Lue et traitée par l'admin (onglet « Identification »
    // d'admin.html).
    self.createIdentifyRequest = function ( character_uuid, character_name, stuff_uuid, item_label, user, identify ) {
        self._ensure();
        if ( !self.ready ) {
            return Promise.resolve( false );
        }
        return self.db.collection( "identify_requests" ).add( {
            "character"      : character_uuid,
            "character_name" : character_name || "",
            "stuff_uuid"     : stuff_uuid,
            "item"           : item_label,
            "uid"            : user ? user.uid : null,
            "tradition"      : identify ? identify.tradition : null,
            "tradition_label": identify ? identify.tradition_label : null,
            "skill_label"    : identify ? identify.skill_label : null,
            "rank"           : identify ? identify.rank : null,
            "createdAt"      : firebase.firestore.FieldValue.serverTimestamp()
        } ).then( function () {
            return true;
        } ).catch( function () {
            return false;
        } );
    };

    return self;
})( REMOTE.Save || {} );
