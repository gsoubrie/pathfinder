"use strict";
/**
 * Scenario : SAVE JSON (suite independante, RESET en tete du test 1)
 * Depart : feuille vide, Elfe posee, Magicien pousse au niveau 3.
 * 1. Le bouton 💾 ouvre la popup de choix du mode : Base preselectionnee,
 *    champ nom masque, nom JSON pre-rempli <uuid>_niveau3_<date>.json ;
 *    le pick JSON revele le champ nom. Quitter referme sans rien faire.
 * 2. Valider en mode JSON telecharge le backup .json (mime application/json,
 *    nom saisi, contenu indente = getDataToSave parse).
 * 3. Valider en mode Base garde le comportement historique : fichier
 *    <uuid>.js "let <uuid> = ...;" (pas de Firestore en test).
 * 4. Le bouton 📂 ouvre la popup de chargement : un fichier JSON valide
 *    (backup capture a niveau 3, feuille passee a niveau 4 entre-temps)
 *    affiche l'aperçu (nom, niveau, uuid), Charger reboote la feuille sur
 *    le backup (nouvelle instance, uuid repris, niveau 3, 3 entrees).
 * 5. Un fichier JSON invalide affiche l'erreur, le bouton Charger est
 *    inactif et ne reboote rien.
 */

let TEST_saveJsonUuid       = null;
let TEST_saveJsonBackupText = null;

function TEST_openRacePopup() {
    MANAGER.EventManagerV2.doActionAfter(
        { target: document.querySelector( ".grid-area.area-race input" ), button: 0, stopPropagation: function () {} },
        "event__property_popup__open",
        { "property_name": "race" }
    );
}

function TEST_AjouterClasse( class_name ) {
    MANAGER.EventManagerV2.doActionAfter(
        { target: document.querySelector( ".grid-area.area-class input.value" ), button: 0, stopPropagation: function () {} },
        "event__property_popup__open",
        { "property_name": "class" }
    );
    return TEST.clickTab( "body > .popup", class_name ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__form__element_changed" );
    } );
}

function TEST_saveJsonTakeLevel( times ) {
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.LevelUpWindow.NAME ).then( function () {
        return TEST.wait( 300 );
    } ).then( function () {
        for ( let _take = 0; _take < times; _take++ ) {
            let _take_button = document.querySelector( ".gs-tab-pane[data-name='" + CHARACTER.LevelUpWindow.NAME + "'] .level-up-class-option[data-name='Magicien'] .level-up-class-option-take" );
            if ( _take_button ) {
                _take_button.click();
            }
        }
        return TEST.wait( 300 );
    } );
}

// Attend qu'un predicat DOM devienne vrai (FileReader est async)
function TEST_waitDom( predicate, timeout_ms ) {
    return new Promise( function ( resolve ) {
        let _start = Date.now();
        let _check = function () {
            if ( predicate() ) {
                resolve( true );
                return;
            }
            if ( Date.now() - _start > ( timeout_ms || 3000 ) ) {
                resolve( false );
                return;
            }
            setTimeout( _check, 50 );
        };
        _check();
    } );
}

// Pose le fichier sur l'input file de la popup et dispatch le change reel
function TEST_loadPopupPickFile( popup_selector, file_name, file_text ) {
    let _popup = document.querySelector( popup_selector );
    if ( !_popup ) {
        return false;
    }
    let _input = _popup.querySelector( ".load-popup-file-input" );
    if ( !_input ) {
        return false;
    }
    let _file  = new File( [ file_text ], file_name, { "type": "application/json" } );
    let _dt    = new DataTransfer();
    _dt.items.add( _file );
    _input.files = _dt.files;
    _input.dispatchEvent( new Event( "change" ) );
    return true;
}

TEST.RUNNER.register( "[SAVE JSON] 💾 ouvre la popup, Base preselectionne, nom JSON pre-rempli avec le niveau", function () {
    TEST.RESET.sheet();
    TEST_openRacePopup();
    return TEST.clickTab( "body > .popup", "Elfe" ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__form__element_changed" );
        return TEST_AjouterClasse( "Magicien" );
    } ).then( function () {
        return TEST_saveJsonTakeLevel( 2 );
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge" );
        if ( !_character ) {
            return;
        }
        TEST.ASSERT.equal( _character.getLevel(), 3, "Pre-condition : Magicien niveau 3, obtenu : " + _character.getLevel() );
        TEST_saveJsonUuid = _character.getUUID();
        let _save_button = document.querySelector( ".character-sheet-windows .save-button" );
        let _load_button = document.querySelector( ".character-sheet-windows .load-button" );
        TEST.ASSERT.notNull( _save_button, "Le bouton 💾 devrait etre rendu" );
        TEST.ASSERT.notNull( _load_button, "Le bouton 📂 devrait etre rendu a cote du 💾" );
        if ( !_save_button ) {
            return;
        }
        _save_button.click();
        let _popup   = document.querySelector( "body > .popup .save-popup" );
        TEST.ASSERT.notNull( _popup, "Le clic sur 💾 devrait ouvrir la popup de sauvegarde" );
        TEST.ASSERT.ok( CONTROLLER.Character.edition_popup instanceof CHARACTER.SavePopup, "L'edition_popup devrait etre la SavePopup" );
        if ( !_popup ) {
            return;
        }
        let _body    = _popup.querySelector( ".save-popup-body" );
        TEST.ASSERT.equal( _body.dataset.mode, "base", "Le mode Base devrait etre preselectionne, obtenu : " + _body.dataset.mode );
        let _header  = _popup.querySelector( ".single-select-selector-label" );
        TEST.ASSERT.equal( _header.textContent, CHARACTER.SavePopup.MODE_OPTIONS[ 0 ].label, "Le header du selecteur devrait afficher le libelle Base, obtenu : [" + _header.textContent + "]" );
        let _name_row   = _popup.querySelector( ".save-popup-filename" );
        let _name_input = _popup.querySelector( ".save-popup-filename-input" );
        TEST.ASSERT.equal( getComputedStyle( _name_row ).display, "none", "En mode Base la ligne du nom de fichier devrait etre masquee, obtenu : " + getComputedStyle( _name_row ).display );
        let _expected_name = CHARACTER.SavePopup.getDefaultJsonFileName( _character );
        TEST.ASSERT.equal( _name_input.value, _expected_name, "Le nom devrait etre pre-rempli par le defaut calcule, obtenu : [" + _name_input.value + "]" );
        TEST.ASSERT.ok( _name_input.value.indexOf( "_niveau3_" ) !== -1, "Le nom par defaut devrait porter le niveau courant (_niveau3_), obtenu : [" + _name_input.value + "]" );
        TEST.ASSERT.ok( /\.json$/.test( _name_input.value ), "Le nom par defaut devrait finir par .json, obtenu : [" + _name_input.value + "]" );
        // Le selecteur ouvert ne doit ni faire scroller la popup ni couper sa liste
        let _selector  = _popup.querySelector( ".single-select-selector" );
        _selector.click();
        let _list      = _popup.querySelector( ".single-select-list" );
        TEST.ASSERT.equal( _popup.querySelector( ".single-select-container" ).dataset.stateSelector, "1", "Le clic sur le header devrait ouvrir la liste (data-state-selector=1)" );
        TEST.ASSERT.equal( getComputedStyle( _list ).display, "block", "La liste devrait etre affichee, obtenu : " + getComputedStyle( _list ).display );
        TEST.ASSERT.equal( getComputedStyle( _body ).overflowY, "visible", "Le body de la popup ne devrait pas clipper (overflow-y visible, la liste du selecteur sort librement), obtenu : " + getComputedStyle( _body ).overflowY );
        let _options   = _popup.querySelectorAll( ".single-select-option" );
        TEST.ASSERT.ok( _options.length >= 3, "La liste devrait proposer l'option vide + les 2 modes, obtenu : " + _options.length );
        for ( let o = 0, _size_o = _options.length; o < _size_o; o++ ) {
            let _rect = _options[ o ].getBoundingClientRect();
            TEST.ASSERT.ok( _rect.height > 0 && _rect.bottom <= window.innerHeight, "Chaque option devrait etre entierement visible dans le viewport (option " + o + ", bottom " + _rect.bottom + " / fenetre " + window.innerHeight + ")" );
        }
        let _json_option = _popup.querySelector( ".single-select-option[data-value='json']" );
        TEST.ASSERT.notNull( _json_option, "Le selecteur devrait proposer l'option json" );
        if ( _json_option ) {
            _json_option.click();
            TEST.ASSERT.equal( _body.dataset.mode, "json", "Le pick json devrait poser data-mode=json, obtenu : " + _body.dataset.mode );
            TEST.ASSERT.notEqual( getComputedStyle( _name_row ).display, "none", "En mode JSON la ligne du nom devrait etre visible, obtenu : " + getComputedStyle( _name_row ).display );
            TEST.ASSERT.equal( _popup.querySelector( ".single-select-selector-label" ).textContent, CHARACTER.SavePopup.MODE_OPTIONS[ 1 ].label, "Le header devrait afficher le libelle JSON apres le pick" );
        }
        _popup.querySelector( ".popup-up-cancel" ).click();
        TEST.ASSERT.isNull( document.querySelector( "body > .popup" ), "Quitter devrait refermer la popup" );
        TEST.ASSERT.isNull( CONTROLLER.Character.edition_popup, "Quitter devrait vider le slot edition_popup" );
    } );
} );

TEST.RUNNER.register( "[SAVE JSON] Valider en mode JSON = backup .json telecharge (nom saisi, contenu indente)", function () {
    let _character = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage vivant" );
    if ( !_character ) {
        return;
    }
    document.querySelector( ".character-sheet-windows .save-button" ).click();
    let _popup = document.querySelector( "body > .popup .save-popup" );
    TEST.ASSERT.notNull( _popup, "Pre-condition : popup de sauvegarde ouverte" );
    if ( !_popup ) {
        return;
    }
    _popup.querySelector( ".single-select-option[data-value='json']" ).click();
    let _name = _popup.querySelector( ".save-popup-filename-input" ).value;
    _popup.querySelector( ".popup-up-valid" ).click();
    TEST.ASSERT.isNull( document.querySelector( "body > .popup" ), "Valider devrait refermer la popup" );
    return TEST.wait( 400 ).then( function () {
        let _download = CONTROLLER.Character.last_download;
        TEST.ASSERT.notNull( _download, "Le mode JSON devrait declencher un telechargement" );
        if ( !_download ) {
            return;
        }
        TEST.ASSERT.equal( _download.name, _name, "Le fichier telecharge devrait porter le nom saisi, obtenu : [" + _download.name + "]" );
        TEST.ASSERT.ok( /\.json$/.test( _download.name ), "Le nom devrait finir par .json" );
        TEST.ASSERT.equal( _download.mime, "application/json", "Le mime devrait etre application/json, obtenu : " + _download.mime );
        let _toast = document.querySelector( ".character-sheet-windows .save-toast" );
        TEST.ASSERT.notNull( _toast, "Un toast de confirmation devrait apparaitre sous la barre d'onglets" );
        if ( _toast ) {
            TEST.ASSERT.equal( _toast.dataset.visible, "1", "Le toast devrait etre visible juste apres la sauvegarde, obtenu : " + _toast.dataset.visible );
            TEST.ASSERT.equal( _toast.textContent, "Backup téléchargé : " + _name, "Le toast devrait citer le backup telecharge, obtenu : [" + _toast.textContent + "]" );
            TEST.ASSERT.equal( getComputedStyle( _toast ).opacity, "1", "Le toast visible devrait etre opaque, obtenu : " + getComputedStyle( _toast ).opacity );
        }
        return _download.blob.text().then( function ( _text ) {
            TEST.ASSERT.ok( _text.indexOf( "\n  " ) !== -1, "Le contenu JSON devrait etre indente (2 espaces), extrait : [" + _text.substring( 0, 80 ) + "...]" );
            let _parsed = null;
            try {
                _parsed = JSON.parse( _text );
            } catch ( e ) {
                TEST.ASSERT.ok( false, "Le contenu telecharge devrait etre du JSON parseable : " + e.message );
                return;
            }
            TEST.ASSERT.deepEqual( _parsed, _character.getDataToSave(), "Le backup JSON devrait egaler le getDataToSave du personnage" );
            TEST.ASSERT.equal( _parsed.uuid, _character.getUUID(), "Le backup devrait porter l'uuid du personnage" );
        } );
    } );
} );

TEST.RUNNER.register( "[SAVE JSON] Valider en mode Base = fichier .js historique (let <uuid> = ...)", function () {
    let _character = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage vivant" );
    if ( !_character ) {
        return;
    }
    CONTROLLER.Character.last_download = null;
    document.querySelector( ".character-sheet-windows .save-button" ).click();
    let _popup = document.querySelector( "body > .popup .save-popup" );
    TEST.ASSERT.notNull( _popup, "Pre-condition : popup ouverte" );
    if ( !_popup ) {
        return;
    }
    // Base est preselectionne : on valide directement
    _popup.querySelector( ".popup-up-valid" ).click();
    return TEST.wait( 400 ).then( function () {
        let _download = CONTROLLER.Character.last_download;
        TEST.ASSERT.notNull( _download, "Sans Firestore (test hors ligne), le mode Base devrait telecharger le fichier .js" );
        if ( !_download ) {
            return;
        }
        TEST.ASSERT.equal( _download.name, _character.getUUID() + ".js", "Le fichier Base devrait s'appeler <uuid>.js, obtenu : [" + _download.name + "]" );
        TEST.ASSERT.equal( _download.mime, "application/javascript", "Le mime devrait etre application/javascript" );
        return _download.blob.text().then( function ( _text ) {
            TEST.ASSERT.ok( _text.indexOf( "let " + _character.getUUID() + " = " ) === 0, "Le contenu devrait etre le format historique let <uuid> = ..., obtenu : [" + _text.substring( 0, 60 ) + "...]" );
            let _toast = document.querySelector( ".character-sheet-windows .save-toast" );
            TEST.ASSERT.notNull( _toast, "Le toast de confirmation devrait exister" );
            if ( _toast ) {
                TEST.ASSERT.equal( _toast.textContent, "Export local : " + _character.getUUID() + ".js", "Le toast devrait citer l'export local, obtenu : [" + _toast.textContent + "]" );
            }
            return TEST.wait( 3000 );
        } ).then( function () {
            let _toast = document.querySelector( ".character-sheet-windows .save-toast" );
            TEST.ASSERT.notNull( _toast, "Le toast devrait toujours etre au DOM apres la tempo" );
            if ( _toast ) {
                // L'etat (data-visible) est le contrat ; l'opacite fondu est une
                // transition CSS non jouee en headless virtual-time
                TEST.ASSERT.equal( _toast.dataset.visible, "0", "Le toast devrait etre masque apres 2,5 s, obtenu : " + _toast.dataset.visible );
            }
        } );
    } );
} );

TEST.RUNNER.register( "[LOAD JSON] 📂 + backup valide = apercu puis Charger reboote la feuille sur le backup", function () {
    let _character = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _character, "Pre-condition : personnage vivant (niveau 3 laisse par les tests precedents)" );
    if ( !_character ) {
        return;
    }
    TEST.ASSERT.equal( _character.getLevel(), 3, "Pre-condition : niveau 3, obtenu : " + _character.getLevel() );
    TEST_saveJsonUuid       = _character.getUUID();
    TEST_saveJsonBackupText = CONTROLLER.Character.getJsonFileContent();
    // La feuille monte a niveau 4 AVANT le chargement du backup
    return TEST_saveJsonTakeLevel( 1 ).then( function () {
        let _before = CONTROLLER.Character.current_character;
        TEST.ASSERT.equal( _before.getLevel(), 4, "Pre-condition : la feuille devrait etre passee a niveau 4, obtenu : " + _before.getLevel() );
        let _load_button = document.querySelector( ".character-sheet-windows .load-button" );
        TEST.ASSERT.notNull( _load_button, "Le bouton 📂 devrait etre rendu" );
        if ( !_load_button ) {
            return;
        }
        _load_button.click();
        let _popup = document.querySelector( "body > .popup .load-popup" );
        TEST.ASSERT.notNull( _popup, "Le clic sur 📂 devrait ouvrir la popup de chargement" );
        TEST.ASSERT.ok( CONTROLLER.Character.edition_popup instanceof CHARACTER.LoadPopup, "L'edition_popup devrait etre la LoadPopup" );
        if ( !_popup ) {
            return;
        }
        let _picked = TEST_loadPopupPickFile( "body > .popup .load-popup", TEST_saveJsonUuid + "_niveau3_2026-12-01.json", TEST_saveJsonBackupText );
        TEST.ASSERT.ok( _picked, "Le fichier devrait etre pose sur l'input" );
        return TEST_waitDom( function () {
            let _status = document.querySelector( "body > .popup .load-popup .load-popup-status" );
            return _status && _status.dataset.state === "ok";
        } ).then( function ( _ok ) {
            TEST.ASSERT.ok( _ok, "Le statut de la popup devrait passer a ok apres lecture du fichier" );
            let _status = document.querySelector( "body > .popup .load-popup .load-popup-status" );
            let _body   = document.querySelector( "body > .popup .load-popup .load-popup-body" );
            if ( _status ) {
                TEST.ASSERT.ok( _status.textContent.indexOf( "niveau 3" ) !== -1, "L'aperçu devrait citer le niveau du backup (niveau 3), obtenu : [" + _status.textContent + "]" );
                TEST.ASSERT.ok( _status.textContent.indexOf( TEST_saveJsonUuid ) !== -1, "L'aperçu devrait citer l'uuid du backup" );
            }
            TEST.ASSERT.equal( _body.dataset.valid, "1", "Un fichier valide devrait activer le bouton Charger (data-valid=1)" );
            let _file_name = document.querySelector( "body > .popup .load-popup .load-popup-file-name" );
            TEST.ASSERT.equal( _file_name.textContent, TEST_saveJsonUuid + "_niveau3_2026-12-01.json", "Le nom du fichier choisi devrait s'afficher, obtenu : [" + _file_name.textContent + "]" );
            document.querySelector( "body > .popup .load-popup .load-popup-load-button" ).click();
            return TEST.wait( 400 ).then( function () {
                let _reloaded = CONTROLLER.Character.current_character;
                TEST.ASSERT.notNull( _reloaded, "La feuille devrait etre rebootee" );
                TEST.ASSERT.notOk( _reloaded === _before, "Le chargement devrait creer une NOUVELLE instance de personnage" );
                TEST.ASSERT.equal( _reloaded.getUUID(), TEST_saveJsonUuid, "L'uuid du backup devrait etre repris, obtenu : " + _reloaded.getUUID() );
                TEST.ASSERT.equal( _reloaded.getLevel(), 3, "Le niveau devrait revenir a 3 (etat du backup), obtenu : " + _reloaded.getLevel() );
                TEST.ASSERT.equal( _reloaded.getLevelHistory().getSize(), 3, "L'historique devrait compter 3 entrees (backup), obtenu : " + _reloaded.getLevelHistory().getSize() );
                TEST.ASSERT.isNull( document.querySelector( "body > .popup" ), "La popup de chargement devrait etre fermee apres le boot" );
                TEST.ASSERT.notNull( document.querySelector( ".character-sheet-windows .load-button" ), "La nouvelle feuille devrait re-rendre le bouton 📂" );
                TEST.ASSERT.notNull( document.querySelector( ".character-sheet-windows .save-button" ), "La nouvelle feuille devrait re-rendre le bouton 💾" );
            } );
        } );
    } );
} );

TEST.RUNNER.register( "[LOAD JSON] fichier invalide = erreur affichee, Charger inactif, aucun reboot", function () {
    TEST.RESET.sheet();
    let _before = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _before, "Pre-condition : personnage charge apres RESET" );
    if ( !_before ) {
        return;
    }
    document.querySelector( ".character-sheet-windows .load-button" ).click();
    let _popup = document.querySelector( "body > .popup .load-popup" );
    TEST.ASSERT.notNull( _popup, "Pre-condition : popup de chargement ouverte" );
    if ( !_popup ) {
        return;
    }
    let _picked = TEST_loadPopupPickFile( "body > .popup .load-popup", "backup_casse.json", "{ pas du json" );
    TEST.ASSERT.ok( _picked, "Le fichier invalide devrait etre pose sur l'input" );
    return TEST_waitDom( function () {
        let _status = document.querySelector( "body > .popup .load-popup .load-popup-status" );
        return _status && _status.dataset.state === "error";
    } ).then( function ( _error_shown ) {
        TEST.ASSERT.ok( _error_shown, "Le statut devrait passer a error sur un JSON illisible" );
        let _status = document.querySelector( "body > .popup .load-popup .load-popup-status" );
        let _body   = document.querySelector( "body > .popup .load-popup .load-popup-body" );
        if ( _status ) {
            TEST.ASSERT.ok( _status.textContent.indexOf( "illisible" ) !== -1, "Le statut devrait signaler le fichier illisible, obtenu : [" + _status.textContent + "]" );
        }
        TEST.ASSERT.equal( _body.dataset.valid, "0", "Le bouton Charger devrait rester inactif (data-valid=0)" );
        document.querySelector( "body > .popup .load-popup .load-popup-load-button" ).click();
        return TEST.wait( 200 );
    } ).then( function () {
        TEST.ASSERT.ok( CONTROLLER.Character.current_character === _before, "Le Charger inactif ne devrait pas rebooter la feuille" );
        document.querySelector( "body > .popup .load-popup .popup-up-cancel" ).click();
        TEST.ASSERT.isNull( document.querySelector( "body > .popup" ), "Quitter devrait refermer la popup" );
    } );
} );

TEST.RUNNER.register( "[LOAD JSON] ordre des champs indifferent (level_skill avant class_name, comme Firestore)", function () {
    TEST.RESET.sheet();
    TEST_openRacePopup();
    return TEST.clickTab( "body > .popup", "Elfe" ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__form__element_changed" );
        return TEST_AjouterClasse( "Magicien" );
    } ).then( function () {
        return TEST_saveJsonTakeLevel( 1 );
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge" );
        TEST.ASSERT.equal( _character.getLevel(), 2, "Pre-condition : Magicien niveau 2, obtenu : " + _character.getLevel() );
        if ( !_character ) {
            return;
        }
        let _save = JSON.parse( JSON.stringify( _character.getDataToSave() ) );
        // Firestore ne preserve pas l'ordre des champs du document : on
        // remet level_skill AVANT class_name dans chaque entree d'historique
        for ( let i = 0, _size_i = _save.levels_history.length; i < _size_i; i++ ) {
            let _entry     = _save.levels_history[ i ];
            let _reordered = { "level_skill": _entry[ "level_skill" ] };
            let _keys      = Object.keys( _entry );
            for ( let k = 0, _size_k = _keys.length; k < _size_k; k++ ) {
                if ( _keys[ k ] !== "level_skill" ) {
                    _reordered[ _keys[ k ] ] = _entry[ _keys[ k ] ];
                }
            }
            _save.levels_history[ i ] = _reordered;
        }
        // La voie reelle du chargement distant : _boot( uuid, data ) comme apres un fetch Firestore
        CONTROLLER.Character._boot( _save.uuid, _save );
        let _loaded  = CONTROLLER.Character.current_character;
        TEST.ASSERT.notNull( _loaded, "Le boot sur le save reordonne devrait reussir (pas de crash sur capacity_by_level)" );
        if ( !_loaded ) {
            return;
        }
        TEST.ASSERT.equal( _loaded.getLevel(), 2, "Le niveau 2 devrait survenir au chargement, obtenu : " + _loaded.getLevel() );
        let _history = _loaded.getLevelHistory();
        TEST.ASSERT.equal( _history.getSize(), 2, "L'historique devrait compter 2 entrees, obtenu : " + _history.getSize() );
        for ( let e = 0, _size_e = _history.getSize(); e < _size_e; e++ ) {
            let _entry_loaded = _history.getContent( e );
            TEST.ASSERT.ok( _entry_loaded.getSize() > 0, "L'entree " + _entry_loaded.getUUID() + " devrait avoir ses lignes construites malgre l'ordre inverse, obtenu : " + _entry_loaded.getSize() );
        }
    } );
} );

// Compte les lignes d'une entree d'historique dont le slot_key commence par prefix
function TEST_countLinesWithPrefix( history_entry, prefix ) {
    if ( !history_entry ) {
        return 0;
    }
    let _count = 0;
    for ( let i = 0, _size_i = history_entry.getSize(); i < _size_i; i++ ) {
        if ( history_entry.getContent( i ).getSlotKey().indexOf( prefix ) === 0 ) {
            _count++;
        }
    }
    return _count;
}

TEST.RUNNER.register( "[LOAD JSON] ordre racine indifferent (historiques avant caracteristiques/race, comme Firestore) = competences/langues au bon compte", function () {
    TEST.RESET.sheet();
    TEST_openRacePopup();
    return TEST.clickTab( "body > .popup", "Elfe" ).then( function () {
        CONTROLLER.Character.doActionAfter( "event__form__element_changed" );
        return TEST_AjouterClasse( "Magicien" );
    } ).then( function () {
        return TEST_saveJsonTakeLevel( 1 );
    } ).then( function () {
        let _character = CONTROLLER.Character.current_character;
        TEST.ASSERT.notNull( _character, "Pre-condition : personnage charge" );
        TEST.ASSERT.equal( _character.getLevel(), 2, "Pre-condition : Magicien niveau 2, obtenu : " + _character.getLevel() );
        if ( !_character ) {
            return;
        }
        // On pose un choix reel sur une ligne de langue et une ligne de
        // competence supplementaire : le staging level_skill du save les
        // portera, et le boot reordonne devra les restaurer (valeurs, pas
        // seulement les comptes de lignes)
        CONTROLLER.Character.doActionAfter( "event__level_up__select_choice", { "param__level_up_skill__uuid": "1__additional_language_0", "param__choice_value": "Draconique" } );
        CONTROLLER.Character.doActionAfter( "event__level_up__select_choice", { "param__level_up_skill__uuid": "1__additional_skill_0", "param__choice_value": "Diplomatie" } );
        TEST.ASSERT.equal(
            _character.getAncestryHistory().getContentByUUID( "1" ).getContentByUUID( "1__additional_language_0" ).getSelectedValue(),
            "Draconique",
            "Pre-condition : langue choisie sur la ligne 0, obtenu : " + _character.getAncestryHistory().getContentByUUID( "1" ).getContentByUUID( "1__additional_language_0" ).getSelectedValue()
        );
        let _save         = JSON.parse( JSON.stringify( _character.getDataToSave() ) );
        let _race_name    = _character.getRace().getValue();
        let _int_modifier = _character.getCharacteristics().getContentByUUID( CHARACTERISTICS.INT.key ).getModifierValue();
        let _level_entry  = _character.getLevelHistory().getContentByUUID( "1" );
        TEST.ASSERT.notNull( _level_entry, "Pre-condition : entree de niveau 1 presente" );
        if ( !_level_entry ) {
            return;
        }
        // Les comptes attendus, calcules depuis le domaine sur la feuille vivante
        let _expected_skills    = Math.max( 0, CLASSES.getAdditionalSkillsNumber( _level_entry.getClassName() ) + _int_modifier );
        let _expected_languages = RACES.getAdditionalLanguagesNumber( _race_name, _int_modifier );
        // Sanity : la feuille vivante (ordre local du save) a deja les bons comptes
        TEST.ASSERT.equal(
            TEST_countLinesWithPrefix( _level_entry, LEVELUP.ADDITIONAL_SKILL_KEY ),
            _expected_skills,
            "Sanity : lignes competences supplementaires sur la feuille vivante, attendu : " + _expected_skills
        );
        TEST.ASSERT.equal(
            TEST_countLinesWithPrefix( _character.getAncestryHistory().getContentByUUID( "1" ), LEVELUP.ADDITIONAL_LANGUAGE_KEY ),
            _expected_languages,
            "Sanity : lignes langues supplementaires sur la feuille vivante, attendu : " + _expected_languages
        );
        // Firestore ne preserve pas l'ordre des champs racine du document : on
        // remet les historiques AVANT caracteristiques / race / classes
        let _reordered    = {};
        let _history_keys = [ "levels_history", "ancestry_history", "archetype_history" ];
        for ( let h = 0, _size_h = _history_keys.length; h < _size_h; h++ ) {
            if ( _save[ _history_keys[ h ] ] !== undefined ) {
                _reordered[ _history_keys[ h ] ] = _save[ _history_keys[ h ] ];
            }
        }
        let _root_keys = Object.keys( _save );
        for ( let k = 0, _size_k = _root_keys.length; k < _size_k; k++ ) {
            if ( _history_keys.indexOf( _root_keys[ k ] ) === -1 ) {
                _reordered[ _root_keys[ k ] ] = _save[ _root_keys[ k ] ];
            }
        }
        // La voie reelle du chargement distant : _boot( uuid, data ) comme apres un fetch Firestore
        CONTROLLER.Character._boot( _save.uuid, _reordered );
        let _loaded = CONTROLLER.Character.current_character;
        TEST.ASSERT.notNull( _loaded, "Le boot sur le save reordonne devrait reussir" );
        if ( !_loaded ) {
            return;
        }
        let _loaded_int       = _loaded.getCharacteristics().getContentByUUID( CHARACTERISTICS.INT.key ).getModifierValue();
        let _loaded_race_name = _loaded.getRace().getValue();
        TEST.ASSERT.equal( _loaded_int, _int_modifier, "Le modificateur d'INT relu devrait etre " + _int_modifier + ", obtenu : " + _loaded_int );
        TEST.ASSERT.equal( _loaded_race_name, _race_name, "La race relue devrait etre " + _race_name + ", obtenu : " + _loaded_race_name );
        let _loaded_level_entry     = _loaded.getLevelHistory().getContentByUUID( "1" );
        let _loaded_ancestry_entry  = _loaded.getAncestryHistory().getContentByUUID( "1" );
        TEST.ASSERT.notNull( _loaded_level_entry, "Apres boot ordre inverse : l'entree de niveau 1 devrait exister" );
        TEST.ASSERT.notNull( _loaded_ancestry_entry, "Apres boot ordre inverse : l'entree d'ascendance 1 devrait exister" );
        if ( !_loaded_level_entry || !_loaded_ancestry_entry ) {
            return;
        }
        let _expected_skills_loaded    = Math.max( 0, CLASSES.getAdditionalSkillsNumber( _loaded_level_entry.getClassName() ) + _loaded_int );
        let _expected_languages_loaded = RACES.getAdditionalLanguagesNumber( _loaded_race_name, _loaded_int );
        TEST.ASSERT.equal(
            TEST_countLinesWithPrefix( _loaded_level_entry, LEVELUP.ADDITIONAL_SKILL_KEY ),
            _expected_skills_loaded,
            "Lignes competences supplementaires apres boot ordre racine inverse, attendu : " + _expected_skills_loaded
        );
        TEST.ASSERT.equal(
            TEST_countLinesWithPrefix( _loaded_ancestry_entry, LEVELUP.ADDITIONAL_LANGUAGE_KEY ),
            _expected_languages_loaded,
            "Lignes langues supplementaires apres boot ordre racine inverse, attendu : " + _expected_languages_loaded
        );
        // Les VALEURS choisies doivent survivre au boot reordonne (staging
        // level_skill applique jusqu'a la synchro finale, pas consomme par
        // une synchro intermediaire a mauvais mod INT)
        let _loaded_language_line = _loaded_ancestry_entry.getContentByUUID( "1__additional_language_0" );
        TEST.ASSERT.notNull( _loaded_language_line, "Apres boot ordre inverse : la ligne de langue 0 devrait exister" );
        if ( _loaded_language_line ) {
            TEST.ASSERT.equal( _loaded_language_line.getSelectedValue(), "Draconique", "Apres boot ordre inverse : la langue choisie devrait etre restauree, obtenu : " + _loaded_language_line.getSelectedValue() );
        }
        TEST.ASSERT.ok( _loaded.getAncestryHistory().getSelectedLanguages().indexOf( "Draconique" ) !== -1, "Apres boot ordre inverse : getSelectedLanguages devrait contenir Draconique, obtenu : " + JSON.stringify( _loaded.getAncestryHistory().getSelectedLanguages() ) );
        let _loaded_skill_line = _loaded_level_entry.getContentByUUID( "1__additional_skill_0" );
        TEST.ASSERT.notNull( _loaded_skill_line, "Apres boot ordre inverse : la ligne de competence 0 devrait exister" );
        if ( _loaded_skill_line ) {
            TEST.ASSERT.equal( _loaded_skill_line.getQualifiedValue(), "Diplomatie", "Apres boot ordre inverse : la competence choisie devrait etre restauree, obtenu : " + _loaded_skill_line.getQualifiedValue() );
            TEST.ASSERT.ok( _loaded_skill_line.isActive(), "Apres boot ordre inverse : la ligne de competence choisie devrait etre SELECTED (plus de warning fantome), obtenu : " + _loaded_skill_line.isActive() );
        }
        let _loaded_language_active = _loaded_language_line && _loaded_language_line.isActive();
        TEST.ASSERT.ok( _loaded_language_active, "Apres boot ordre inverse : la ligne de langue choisie devrait etre SELECTED (plus de warning fantome)" );
    } );
} );

// Compte les lignes en attente (non SELECTED) de toutes les histories + le
// compteur warnings des caracteristiques : c'est la source du badge de
// l'onglet Progression
function TEST_progressionWarningSources( character ) {
    let _count      = 0;
    let _histories  = [ character.getLevelHistory(), character.getAncestryHistory(), character.getArchetypeHistory(), character.getHistoricHistory() ];
    for ( let h = 0, _size_h = _histories.length; h < _size_h; h++ ) {
        let _history = _histories[ h ];
        for ( let e = 0, _size_e = _history.getSize(); e < _size_e; e++ ) {
            let _entry = _history.getContent( e );
            for ( let l = 0, _size_l = _entry.getSize(); l < _size_l; l++ ) {
                if ( !_entry.getContent( l ).isActive() ) {
                    _count++;
                }
            }
        }
    }
    return _count + character.getCharacteristics().getCounterValue( GS.OBJECT.COUNTER_V2_CONST.TYPE.WARNINGS );
}

function TEST_progressionBadge() {
    let _badge = document.querySelector( ".character-sheet-windows .gs-window-element-V2[data-name='" + CHARACTER.LevelUpWindow.NAME + "'] .gs-counter.gs-warnings-counter" );
    return _badge ? parseInt( _badge.getAttribute( "data-number" ), 10 ) : -1;
}

// Le vrai save de splinter, booté dans DEUX ordres de champs differents
// (Firestore ne preserve pas l'ordre) : le badge Progression et les langues
// choisies doivent etre IDENTIQUES
TEST.RUNNER.register( "[LOAD SPLINTER] ordre des champs indifferent sur le vrai save : badge Progression et langues identiques", function () {
    let _uuid = "splinter_U99f0513b7c35225bc9d25c8bcb0242b4";
    let _save = SERVICE.DATA.loadDataByUUID( _uuid );
    TEST.ASSERT.notNull( _save, "Pre-condition : save de splinter charge, obtenu : " + _save );
    if ( !_save ) {
        return;
    }
    // Langues attendues, lues du save lui-meme (pas figees en dur)
    let _expected_languages = [];
    for ( let i = 0, _size_i = ( _save.ancestry_history || [] ).length; i < _size_i; i++ ) {
        let _entry = _save.ancestry_history[ i ];
        let _keys  = Object.keys( _entry.level_skill || {} );
        for ( let k = 0, _size_k = _keys.length; k < _size_k; k++ ) {
            if ( _keys[ k ].indexOf( "additional_language_" ) === 0 && _entry.level_skill[ _keys[ k ] ] ) {
                _expected_languages.push( _entry.level_skill[ _keys[ k ] ] );
            }
        }
    }
    TEST.ASSERT.ok( _expected_languages.length > 0, "Pre-condition : le save de splinter porte des langues choisies, obtenu : " + JSON.stringify( _expected_languages ) );
    // Ordre inverse : les 4 histories AVANT leurs sources (race, classes,
    // characteristics, historic)
    let _reordered    = {};
    let _history_keys = [ "levels_history", "ancestry_history", "archetype_history", "historic_history" ];
    for ( let h = 0, _size_h = _history_keys.length; h < _size_h; h++ ) {
        if ( _save[ _history_keys[ h ] ] !== undefined ) {
            _reordered[ _history_keys[ h ] ] = _save[ _history_keys[ h ] ];
        }
    }
    let _root_keys = Object.keys( _save );
    for ( let k = 0, _size_k = _root_keys.length; k < _size_k; k++ ) {
        if ( _history_keys.indexOf( _root_keys[ k ] ) === -1 ) {
            _reordered[ _root_keys[ k ] ] = _save[ _root_keys[ k ] ];
        }
    }
    // Boot 1 : ordre du fichier
    CONTROLLER.Character._boot( _uuid, JSON.parse( JSON.stringify( _save ) ) );
    let _char_a = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _char_a, "Boot ordre fichier : personnage charge" );
    if ( !_char_a ) {
        return;
    }
    let _sources_a = TEST_progressionWarningSources( _char_a );
    let _langs_a   = _char_a.getAncestryHistory().getSelectedLanguages();
    // Boot 2 : ordre inverse (histories avant leurs sources)
    CONTROLLER.Character._boot( _uuid, JSON.parse( JSON.stringify( _reordered ) ) );
    let _char_b = CONTROLLER.Character.current_character;
    TEST.ASSERT.notNull( _char_b, "Boot ordre inverse : personnage charge" );
    if ( !_char_b ) {
        return;
    }
    let _sources_b = TEST_progressionWarningSources( _char_b );
    let _langs_b   = _char_b.getAncestryHistory().getSelectedLanguages();
    TEST.ASSERT.equal( _sources_b, _sources_a, "Le total des warnings (lignes en attente + caracteristiques) devrait etre identique quel que soit l'ordre des champs, ordre fichier : " + _sources_a + ", ordre inverse : " + _sources_b );
    TEST.ASSERT.equal( JSON.stringify( _langs_b ), JSON.stringify( _langs_a ), "Les langues choisies devraient etre identiques, ordre fichier : " + JSON.stringify( _langs_a ) + ", ordre inverse : " + JSON.stringify( _langs_b ) );
    TEST.ASSERT.equal( JSON.stringify( _langs_b ), JSON.stringify( _expected_languages ), "Les langues restaurees devraient correspondre au save, attendu : " + JSON.stringify( _expected_languages ) + ", obtenu : " + JSON.stringify( _langs_b ) );
    // Le badge DOM de l'onglet Progression reflete la meme somme
    return TEST.clickTab( ".character-sheet-windows", CHARACTER.LevelUpWindow.NAME ).then( function () {
        return TEST.wait( 500 );
    } ).then( function () {
        let _badge = TEST_progressionBadge();
        TEST.ASSERT.equal( _badge, _sources_b, "Le badge Progression devrait valoir la somme des warnings du domaine (" + _sources_b + "), obtenu : " + _badge );
    } );
} );

// Verrou du bug "chargement Firestore" (splinter) : quand la cle
// characteristics arrive AVANT historic, le case de chargement de
// l'historique ne doit plus vider les cellules EDITED relues du save (ni
// le pool), sous peine de perdre les poses de l'historique ET, en cascade,
// le mod INT donc une ligne de langue. Le vrai save de splinter est boote
// dans N permutations aleatoires des cles racine : chaque boot doit
// restaurer cellules, pools, mod INT, nombre de lignes de langues et langues
// choisies.
TEST.RUNNER.register( "[LOAD SPLINTER] permutations aleatoires des cles : cellules historique, pools, mod INT et langues intacts", function () {
    let _uuid = "splinter_U99f0513b7c35225bc9d25c8bcb0242b4";
    let _save = SERVICE.DATA.loadDataByUUID( _uuid );
    TEST.ASSERT.notNull( _save, "Pre-condition : save de splinter charge" );
    if ( !_save ) {
        return;
    }
    // Generateur seeded : les permutations sont reproductibles d'un run a l'autre
    let _seed = 42;
    function _rand() {
        _seed = ( _seed * 1103515245 + 12345 ) % 2147483648;
        return _seed / 2147483648;
    }
    function _shuffle( obj ) {
        let _out = {};
        let _ks  = Object.keys( obj );
        while ( _ks.length ) {
            let _i = Math.floor( _rand() * _ks.length );
            let _k = _ks.splice( _i, 1 )[ 0 ];
            _out[ _k ] = obj[ _k ];
        }
        return _out;
    }
    let _PH_E     = GS.OBJECT.CONST.PHASE.SETTINGS_EDITED;
    let _PH_F     = GS.OBJECT.CONST.PHASE.SETTINGS_FORCED;
    let _failures = [];
    let _N        = 32;
    for ( let n = 0; n < _N; n++ ) {
        let _data  = _shuffle( JSON.parse( JSON.stringify( _save ) ) );
        let _order = Object.keys( _data ).join( "," );
        CONTROLLER.Character._boot( _uuid, _data );
        let _c     = CONTROLLER.Character.current_character;
        let _probs = [];
        function _cell( label, cell, exp_value, exp_phase ) {
            if ( !cell ) {
                _probs.push( label + ": cellule absente" );
                return;
            }
            if ( cell.getValue() !== exp_value || cell.getCurrentPhase() !== exp_phase ) {
                _probs.push( label + ": value=" + cell.getValue() + " phase=" + cell.getCurrentPhase() + " (attendu " + exp_value + "/" + exp_phase + ")" );
            }
        }
        let _ch = _c.getCharacteristics();
        _cell( "INT.historic", _ch.getContentByUUID( "INT" ).historic_bonus, 2, _PH_E );
        _cell( "CHA.historic", _ch.getContentByUUID( "CHA" ).historic_bonus, 2, _PH_E );
        _cell( "CON.race",     _ch.getContentByUUID( "CON" ).race_bonus,     2, _PH_E );
        _cell( "FOR.race",     _ch.getContentByUUID( "FOR" ).race_bonus,    -2, _PH_F );
        _cell( "DEX.race",     _ch.getContentByUUID( "DEX" ).race_bonus,     2, _PH_F );
        _cell( "INT.race",     _ch.getContentByUUID( "INT" ).race_bonus,     2, _PH_F );
        _cell( "DEX.level1",   _ch.getContentByUUID( "DEX" ).level1_bonus,   2, _PH_E );
        _cell( "INT.class",    _ch.getContentByUUID( "INT" ).class_bonus,    2, _PH_F );
        // La cascade langue : le mod INT restauré maintient les 4 lignes de
        // langues du niveau 1 d'ascendance et les 3 langues choisies
        if ( _ch.getContentByUUID( "INT" ).getModifierValue() !== 4 ) {
            _probs.push( "mod INT=" + _ch.getContentByUUID( "INT" ).getModifierValue() + " (attendu 4)" );
        }
        let _entry1 = _c.getAncestryHistory().getContentByUUID( "1" );
        let _nb_lang_lines = 0;
        if ( _entry1 ) {
            for ( let l = 0; l < _entry1.getSize(); l++ ) {
                if ( _entry1.getContent( l ).getSlotKey().indexOf( "additional_language_" ) === 0 ) {
                    _nb_lang_lines++;
                }
            }
        }
        if ( _nb_lang_lines !== 4 ) {
            _probs.push( "nb lignes langues=" + _nb_lang_lines + " (attendu 4)" );
        }
        let _langs = _c.getAncestryHistory().getSelectedLanguages();
        let _expected_langs = [ "Draconique", "Nain", "Gnomien" ];
        for ( let l = 0; l < _expected_langs.length; l++ ) {
            if ( _langs.indexOf( _expected_langs[ l ] ) === -1 ) {
                _probs.push( "langue manquante: " + _expected_langs[ l ] + " (obtenu " + JSON.stringify( _langs ) + ")" );
            }
        }
        if ( _ch.getHistoricBonus().bonus.getRemaining() !== 0 ) {
            _probs.push( "pool historique restant=" + _ch.getHistoricBonus().bonus.getRemaining() + " (attendu 0)" );
        }
        if ( _ch.getRaceBonus().bonus.getRemaining() !== 0 ) {
            _probs.push( "pool race restant=" + _ch.getRaceBonus().bonus.getRemaining() + " (attendu 0)" );
        }
        if ( _probs.length ) {
            _failures.push( "ordre[" + n + "] " + _order + " => " + _probs.join( " ; " ) );
        }
    }
    TEST.ASSERT.equal( _failures.length, 0, "Aucune perte quel que soit l'ordre des champs (" + _failures.length + "/" + _N + " ordres en perte) : " + _failures.slice( 0, 5 ).join( " || " ) );
} );
