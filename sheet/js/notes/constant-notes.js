"use strict";
/**
 * Constants of the notes domain: free-form information entries (encounters,
 * places, quests...) grouped by a free category typed at creation. The
 * category is not a fixed list (user decision): the first entry of a
 * category creates it, in order of appearance. The window renders a flat
 * sortable list (Round 120, POC onglet-notes) with category chips and
 * full-text search tags, same behaviour as the library.
 */
var NOTES = {};
NOTES.DEFAULT_CATEGORIES      = [ "PNJ", "Lieux", "Info" ];
NOTES.CATEGORY_DATALIST_ID    = "notes-category-datalist";

NOTES.CATEGORY_PLACEHOLDER    = "Catégorie (PNJ, Lieux, Info…)";
NOTES.TITLE_PLACEHOLDER       = "Titre";
NOTES.TEXT_PLACEHOLDER        = "Texte de la note…";
NOTES.EMPTY_LABEL             = "Rien ici pour le moment.";
NOTES.NO_RESULT_LABEL         = "Aucune note ne correspond aux filtres posés.";
NOTES.SEARCH_PLACEHOLDER      = "Rechercher dans toutes les notes…";
NOTES.COLUMN_FILTER_PLACEHOLDER = "filtrer…";
NOTES.SEARCH_COMMIT_TITLE     = "Poser le filtre";
NOTES.SEARCH_TAG_REMOVE_TITLE = "Retirer le filtre";
NOTES.ALL_CATEGORIES_LABEL    = "Toutes";
NOTES.RESET_SORT_LABEL        = "Ordre d'ajout";
NOTES.SORT_CATEGORY_LABEL     = "Catégorie";
NOTES.SORT_TITLE_LABEL        = "Titre";
NOTES.PREVIEW_LABEL           = "Aperçu";
NOTES.ADD_BUTTON_TITLE        = "Ajouter la note";
NOTES.EDIT_TITLE              = "Modifier la note";
NOTES.REMOVE_TITLE            = "Retirer";
NOTES.MOVE_UP_TITLE           = "Monter la note";
NOTES.MOVE_DOWN_TITLE         = "Descendre la note";
NOTES.FILTER_ALL              = "all";
NOTES.SORT_KEY                = { ADDED: "added", CATEGORY: "category", TITLE: "title" };
NOTES.RELOAD_REMOTE_LABEL      = "🔄";
NOTES.RELOAD_REMOTE_TITLE      = "Recharger les notes et le loot depuis Firestore (fusion : les non sauvegardés sont conservés)";
NOTES.RELOAD_FEEDBACK_OK       = "Notes rechargées depuis Firestore";
NOTES.RELOAD_FEEDBACK_OFFLINE  = "Firestore non configuré";
NOTES.RELOAD_FEEDBACK_NOTFOUND = "Pas de document distant pour ce personnage";
NOTES.RELOAD_KEPT_ONE          = " conservée";
NOTES.RELOAD_KEPT_MANY         = " conservées";
NOTES.RELOAD_FEEDBACK_ERROR    = "Lecture Firestore refusée ou réseau coupé";

// Onglet Notifications : les infos poussées par le serveur (notes from_server)
NOTES.INFOS_SECTION_TITLE      = "Infos";
NOTES.INFOS_EMPTY              = "Aucune info reçue du serveur pour le moment.";
NOTES.NOTIFICATIONS_EMPTY      = "Aucune notification pour le moment.";
NOTES.TRANSFER_LABEL           = "→ Notes";
NOTES.TRANSFER_TITLE           = "Transférer dans mes notes (l'info quitte les notifications)";
NOTES.RELOAD_ALL_TITLE         = "Relire les notifications (infos + loot) depuis le serveur";

// Notes « système » (poussées par la feuille elle-même, ex. repos long) :
// section Événements de l'onglet Notifications, transitoires (non
// sauvegardées), rejetables par ✕
NOTES.SYSTEM_CATEGORY          = "Système";
NOTES.EVENTS_SECTION_TITLE     = "Événements";
NOTES.DISMISS_LABEL            = "✕";
NOTES.DISMISS_TITLE            = "Retirer cette notification";
NOTES.LONG_REST_TITLE          = "Repos long";
NOTES.LONG_REST_TEXT           = "PV au maximum, PV temporaires remis à 0, tous les emplacements de sorts réallumés (la préparation est conservée).";
// Repos long : UNE notification système PAR ÉVÉNEMENT (les titres ci-dessous)
NOTES.REST_PV_GAIN_TITLE       = "Gains de PV";
NOTES.REST_TEMP_LOST_TITLE     = "PV temporaires perdus";
NOTES.REST_SPELLS_RELIT_TITLE  = "Sorts réallumés";
// Fin du rêve : UNE notification système avec le calcul de la conversion
// en argent des objets oniriques (détail par objet + total)
NOTES.DREAM_CONVERSION_TITLE   = "Fin du rêve";
// Bouton ✓ d'une notification-action : applique l'effet, une à une
NOTES.ACCEPT_LABEL            = "✓";
NOTES.ACCEPT_TITLE            = "Appliquer l'effet de cette action (la notification quitte alors les non traitées)";

// Sous-onglet « Communes » de l'onglet Notes : notes partagées du groupe
// (collection Firestore shared_notes), modifiables par tous les membres du
// groupe — dernier gagne. Scoping au groupe via admin_groups, comme la liste
// des destinataires « Donner à… ».
NOTES.SUBTAB_PERSONAL_LABEL     = "Personnelles";
NOTES.SUBTAB_SHARED_LABEL       = "Communes";
NOTES.SHARED_AUTHOR_LABEL       = "Auteur";
NOTES.SHARED_EMPTY_LABEL        = "Aucune note commune pour le moment.";
NOTES.SHARED_ADD_TITLE          = "Ajouter la note commune (visible par tout le groupe)";
NOTES.SHARED_EDIT_TITLE         = "Modifier la note commune (dernier gagne)";
NOTES.SHARED_REMOVE_TITLE       = "Supprimer la note commune pour tout le groupe";
NOTES.SHARED_RELOAD_TITLE       = "Recharger les notes communes du groupe depuis Firestore";
// Feedback des notes communes (affiché dans le sous-onglet « Communes ») :
// jusqu'ici tous les échecs étaient silencieux (Valider ne faisait « rien »)
NOTES.SHARED_AUTH_REQUIRED      = "Connecte-toi à Firebase pour voir et créer des notes communes (bouton 💾, ou Valider qui ouvre la connexion).";
NOTES.SHARED_NO_DOC             = "Ce personnage n'a pas de document Firestore : sauvegarde-le (💾) avant de partager des notes communes.";
NOTES.SHARED_NO_GROUP           = "Ce personnage n'appartient à aucun groupe admin : une note commune ne serait visible par personne. Ajoute-le à un groupe dans l'admin.";
NOTES.SHARED_WRITE_REFUSED      = "Écriture refusée par Firestore : mets à jour les règles dans la console Firebase (fichier firestore.rules du repo) ou vérifie le réseau.";
