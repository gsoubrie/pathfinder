# AGENTS.md — Pathfinder character sheet

Feuille de personnage Pathfinder 2 en JavaScript vanilla (ES2020), sans build,
sans bundler, sans npm : tout est chargé par des balises `<script>` ordonnées
dans `index.html`. Les tests vivent dans `tests.html` (feuille) +
`admin-tests.html` (admin) + `sheet/js/tests/` (scénarios partagés ou dédiés).

## Règles à lire avant de toucher au code

Trois skills Vibe décrivent les conventions obligatoires du projet :

- `.vibe/skills/pathfinder-style/SKILL.md` — architecture (namespaces globaux,
  classes prototype + `SERVICE.CLASS.addPrototype`, bus `doActionAfter`,
  SERVICE.DOM, formatage exact, règle du "passer le plat").
- `.vibe/skills/pathfinder-object-model/SKILL.md` — modèle d'objets issu des
  rounds de relecture (référence : `3-level-up-skill-basic.js`) : un seul
  propriétaire d'état, dépendants passifs sans référence ni miroir, tout
  coule par paramètre ou par poussée, affichage réactif par phase branchée
  sur le DOM (`data-current-phase` + CSS, compteurs dans
  `callbackForPhase`), `computeHtml` en commande, nommage métier honnête.
- `.vibe/skills/pathfinder-tests/SKILL.md` — méthode de test : scénarios de
  parcours utilisateur de bout en bout, workflow test → rapport utilisateur →
  correctif, jamais de test unitaire de fonction.

Le workflow de validation est toujours le même : on code + on adapte le
scenario, **l'utilisateur lance `tests.html` dans son navigateur et colle le
rapport**, on corrige d'après le rapport. Une décision par run.
Pré-vérification côté agent (Round 106, packs par onglet Round 143) : `powershell -NoProfile
-ExecutionPolicy Bypass -File sheet/tools/run_headless_tests.ps1 [-Page tests.html|admin-tests.html] [-Pack <onglet>]`
(Edge headless isolé, profil dédié par page — jamais de kill par nom
d'image) imprime `REPORT: TESTS : N OK / M ECHECS` ; vert = DEUX runs
consécutifs. `-Page admin-tests.html` ne lance QUE la suite admin (admin.js,
templates de loot, demandes d'identification) : à utiliser quand seul
admin.html / admin.js a changé, sans relancer toute la feuille. **Règle de run (Round 143, demande utilisateur) : on ne relance PAS toute la feuille pour une modification localisée — on lance le PACK de l'onglet touché** (`-Pack equipement` pour un champ d'inventaire, etc., table ci-dessous) ; le run complet ne se justifie que pour du code partagé ou la chaîne levelup. Filtre par thème : `-Groups "ajustements,loot"` ne lance que les groupes dont le tag
`[THEME]` matche (passé en `?groups=` à la page, mis en cache au début du run car
`TEST.RESET.sheet` nettoie l'URL) — le titre du rapport ajoute « N ignoré(s) ?groups=… » ;
`-ListThemes` imprime les tags disponibles et les packs sans lancer Edge. Attention : les scénarios
s'enchaînent sur le même personnage, un filtre peut casser les pré-conditions d'une chaîne. Audit
responsive : `sheet/tools/check_responsive.ps1 [-Sizes ...] [-Character uuid]`.

## Règles d'affichage et de nommage (décisions utilisateur, non négociables)

- Page d'administration (demande utilisateur 2026-12-07) : `admin.html` à la
  racine du repo (URL prod `https://gsoubrie.github.io/pathfinder/admin.html`),
  NON chargée par `index.html` ni par `tests.html` (elle charge elle-même les 3
  CDN Firebase 9.23.0 compat + `firebase-config.js` + `firebase-remote.js` +
  `admin.js` ; sa propre page de tests est `admin-tests.html`, même markup sans
  les CDN + `test_runner.js` + `scenario_admin.js`, lancée via
  `run_headless_tests.ps1 -Page admin-tests.html`). Rôle : onglet « Administration » (liste de tous les documents
  Firestore `characters` : nom, niv, classe, ascendance, propriétaire, maj) + un
  onglet par personnage (iframe lazy `index.html?id=<uuid>`, src posée seulement
  à l'ouverture de l'onglet). La base se charge automatiquement à la connexion
  (plus de bouton « Charger la base ») et **la sélection du panneau latéral =
  onglets ouverts** (2026-12-17) : cocher un personnage (case,
  « tout » ou chip de groupe) ouvre son onglet en haut — mais **décocher ne le
  ferme PAS** (sélection et onglets ouverts ne sont pas liés ; fermeture d'un
  onglet = × uniquement, « Tout réafficher » rouvre sans toucher à la sélection).
  Une chip **« Tous »** en tête des chips charge toute la base (persos hors
  groupes compris). Le tableau Administration n'ouvre plus d'onglet (clic sur
  le nom retiré). Onglets de la page : Administration, Notes,
  Template de Loot, Tirages, Identification (détails dans les sections ci-dessous).
  **Panneau latéral gauche fixe** (`#sel-panel`, dans un `.admin-body` flex
  avant `#tab-panes`, commun à TOUS les onglets) : liste cochable des
  personnages — **affichée seulement pour le groupe choisi** (2026-12-17 :
  au chargement le panneau montre un placeholder `.sel-empty`, aucun `.sel-item`
  tant qu'aucune chip de groupe n'est cliquée ; la liste = les membres présents
  du groupe, filtrés par la recherche). `.sel-item` = case + nom + « niv X ·
  classe », même sélection `selected` que le tableau de l'onglet Administration
  — le **tableau Administration aussi n'affiche que le groupe choisi**
  (placeholder `.table-empty` sans groupe). Clic chip = affiche le
  groupe et coche ses membres (ouvre leurs onglets) ; re-clic sur la chip active
  = masque la liste SEULEMENT (sélection et onglets conservés). « tout » (panneau
  ET tableau) scopé à la liste affichée, désactivé sans liste. Colonne Classe lue
  dans `save.classes[0].name` (clé du save).
  (2026-12-17 : le head du panneau latéral est supprimé — plus de
  `#sel-check-all` / `#sel-count` côté panneau, le « tout » `#check-all` et
  le compteur `#selection-count` du tableau suffisent), chips Groupes en
  colonne les unes sous les autres (sélection rapide uniquement — la
  gestion des groupes se fait dans l'onglet Administration, voir section
  Groupes).
  La recherche d'en-tête filtre tableau ET panneau latéral (`onSearch` →
  `_renderCount`). Pas de login/mdp requis côté front : panneau 🔑
  caché, connexion Firebase email/mdp via `REMOTE.Save.whenAuth()`. Fermeture
  d'un onglet personnage = UNIQUEMENT interface (sessionStorage
  `pathfinder_admin_closed_tabs`), rien n'est supprimé en base ; « Tout
  réafficher » rouvre les onglets fermés. Event commun = note poussée dans
  `save.notes` des personnages cochés (écriture doc par doc, journal OK/refusé).
  Fichiers : `sheet/js/remote/admin.js` (namespace `ADMIN`), `sheet/css/admin.css`
  (variables `--*` de `_variables.css`). Règles Firestore centralisées dans
  `firestore.rules` à la racine du repo (à coller dans console Firebase →
  Firestore → Règles, ou `firebase deploy --only firestore:rules`) :
  `allow list: if request.auth != null;` sur `characters` (sinon « Charger la
  base » échoue en permission-denied) ; pour l'event commun cross-owner,
  `update` autorise aussi le placeholder `__UID_ADMIN__` (à remplacer par
  l'uid du compte MJ, visible dans admin.html après connexion). En cas de
  permission-denied, admin.html affiche l'extrait de règle à coller dans
  l'onglet concerné (Administration / Notes / Template de Loot), uid pré-rempli.
  En file:// les iframes sont cross-origin opaques (pas de partage de session
  Firebase) : testable seulement en prod/localhost.
  Préparations d'envoi (2026-12-08) : onglet « Notes » d'admin.html,
  notes prêtes à l'emploi stockées dans la collection Firestore
  `admin_preparations`, UN document par compte admin (id = uid, champs
  `owner`, `items` = tableau de `{ category, title, text }`) ; règle :
  `allow get, create, update, delete: if request.auth != null && request.auth.uid == uid;`
  + `allow list: if false;` — l'`uid` est celui DU CHEMIN, jamais
  `resource.data.owner` (null sur un document inexistant : le premier `get`
  du compte serait refusé en permission-denied). Catégorie avec datalist
  PNJ/Lieux/Info + libre.
  L'event commun envoie les préparations cochées + la note ponctuelle si
  remplie, avec dédup `category__title` dans `save.notes` du personnage
  (remplace l'existante, pas de doublon) ; journal = une ligne par note envoyée.
  Chaque préparation porte un champ optionnel `name` (nom interne de rangement,
  affiché en tête de ligne dans la liste admin, libellé des cochées) : il est
  stocké dans `admin_preparations` mais JAMAIS transmis — `sendEvent` pousse un
  objet frais `{ category, title, text }` dans `save.notes`, pas l'entrée entière
  (2026-12-09).
  Loot de PNJ (2026-12-08, POC `C:\dev\poc\loot-pnj` validé) : onglet « Loot »
  d'admin.html, templates de loot stockés dans la collection Firestore
  `admin_loot_templates`, UN document par compte admin (id = uid, champs
  `owner`, `items` = tableau de `{ name, lines: [{ text }], coins, note }`),
  même règle que `admin_preparations` (`allow get, create, update, delete:
  if request.auth != null && request.auth.uid == uid; allow list: if false;`).
  Ligne de template en texte libre, préfixes parsés EN SÉQUENCE dans
  `LOOT.parseLootLine` (ils se combinent : % d'abord, puis NdF, puis qty) :
  « 3% épée +1 » (chance) / « 2d6 potion » (qty en dés) / « 3d6 pa » (argent
  en dés) / « 3 arbalète » (qty fixe) / « épée +1 » (toujours) / « 50% 10 po »
  (chance + montant fixe) / « 50% 3d6 pa » (chance + argent en dés) /
  « 25% épée +1 / épée longue » (repli « / » : si le jet de % est raté, la
  partie après « / » est donnée à la place — nom simple, monnaie comprise ;
  « / » ne peut plus apparaître dans un nom d'objet, 2026-12-09). Préfixe
  « ! » en tête de ligne = objet envoyé NON identifié (2026-12-10, voir
  « À identifier » ci-dessous) : case à cocher « À identifier » dans le
  formulaire guidé, le flag traverse `LOOT.parseLootLine` / `buildLineText`
  / `parseLineForForm` / `lineBadge` (« à identifier · »), le tirage
  (`rollTemplate` / `buildLootEntry`) et la prise
  (`addStuffQuantity(..., unidentified)`). Le flag EFFECTIF ne vaut que pour un
  objet magique (`LOOT.effectiveUnidentified` + `STUFFS.isMagicName`,
  2026-12-16) : un « ! » sur un objet non magique part identifié (normalisé à
  l'envoi `buildLootEntry` et au load `loot.js`, vieux saves compris).
  Templates existants valides tels quels. Case ×N = N utilisations. **L'aléa est
  fait à l'envoi** (`LOOT.rollTemplate`, une fois par utilisation), le
  résultat d'un tirage est poussé tel quel dans `save.loot` de CHAQUE
  personnage coché (une entrée `LOOT.buildLootEntry` par tirage, uuid unique,
  pas de dédup) ; journal = une ligne par tirage avec le détail des jets.
  **Corrélation à l'envoi** (2026-12-14) : chaque ligne de l'entrée envoyée
  porte son `kind` résolu dans la base STUFFS (`LOOT.correlateLine`, appelé par
  `LOOT.buildLootEntry` — admin.html charge le même dataset, la garde
  `typeof STUFFS` garde `constant-loot.js` pur sans dataset) ; la prise côté
  joueur lit `line.kind` (uuid d'équipement `kind__value`), et les vieux saves
  sans kind le résolvent à la relecture via `LOOT.getKindOfName`.
  **Templates cumulatifs** (2026-12-14) : champ optionnel `inherits`
  (tableau de noms de templates) sur chaque template de loot — formulaire
  admin « Hérite de » (select des autres templates + chips retirables,
  dédup, le template en édition exclu). À l'envoi, `LOOT.resolveTemplate(
  tpl, loot_templates )` fusionne AVANT le tirage : lignes des hérités
  d'abord (ordre des inherits, récursif), puis lignes propres ; coins fixes
  sommés ; notes jointes « — » ; dédup par nom et cycles ignorés (visited).
  `LOOT.rollTemplate` reçoit le template résolu et cite les hérités en tête du
  journal (`hérite de …`) ; le nom de l'entrée envoyée reste celui du template
  coché. Le badge de la liste affiche « + hérite de … ».
  Un template purement hérité (aucune ligne/monnaie propre) est VALIDE à
  l'enregistrement : la validation du formulaire (`_readLootForm`) n'exige
  une ligne ou de l'argent que si « Hérite de » est vide (2026-12-14,
  `LOOT.ERROR_EMPTY_TEMPLATE`) ; ses lignes viennent des hérités à l'envoi.
  **Formulaire guidé (2026-12-09, POC `C:\dev\poc\loot-edition` validé)** :
  admin.html onglet Loot ne saisit PLUS la syntaxe — 3 sections (Contenu /
  Objets de valeur / Argent porté), chaque ligne = sélecteur de mode
  (`LOOT.LINE_MODES` / `LOOT.VALUE_MODES` / `LOOT.COIN_MODES`) + item
  (input + datalist) + bonus rune (input + datalist des runes, suffixe
  « (Nom de la rune) » via `LOOT.bonusSuffix`, libre sinon) + champs selon
  le mode + repli « sinon » (`pct_fallback`) ; la syntaxe est GÉNÉRÉE
  (`LOOT.buildLineText` / `buildValueText` / `buildCoinText`) et affichée en
  lecture seule. Monnaie « fixe » → `coins`, le reste → `lines`. Édition :
  `LOOT.parseLineForForm` re-parse chaque ligne (round-trip stable,
  `LOOT.splitBonusSuffix` ne découpe que les vraies runes). Liste des templates
  en badges lisibles (`LOOT.lineBadge`, syntaxe brute en infobulle).
  **Formulaire en tableau (2026-12-15, maquette ASCII validée)** :
  admin.html onglet Loot saisit désormais UNE table (colonnes % | Objet |
  Qté | Magique | ×) pour le contenu — l'ancienne saisie libre / sections
  Contenu / Objets de valeur est remplacée. Case « Magique » = préfixe « ! »
  (à identifier) ET fait apparaître une sous-ligne « runes » sous la ligne
  (plusieurs chips de bonus, champ + datalist des runes, bouton +) ;
  plusieurs runes rendent UNE parenthèse :
  « Dague (Puissance d'arme +1, Enflammée) ». Si % < 100, une sous-liste
  « OU » apparaît sous la ligne : chaque OU a les MÊMES colonnes que la
  ligne principale (% + objet + qté + Magique + ×, alignées sur la ligne
  principale — plus d'en-tête de colonnes depuis le 2026-12-15, la seule
  info gardée est le libellé « Magique » posé à côté de la case à cocher ;
  chaque ligne OU fait la même largeur que la ligne principale
  (`.loot-alt-row { width: 100% }`, mêmes cellules donc colonnes alignées)),
  avec sa propre sous-ligne de runes si son Magique
  est coché (+ ajouter un OU, qui démarre à 50 %) ; aucun OU quand % = 100
  (toujours présent). Même règle un cran plus bas : une ligne OU à 100 %
  n'est pas affichée et est exclue de la syntaxe générée.
  Le champ % est VIDABLE (2026-12-17) : vide = 100 (toujours présent), le
  modèle porte `pct: null` et `_pctOf()` dérivé la valeur effective ; pendant
  la saisie vide AUCUN re-render structurel (sinon le champ serait repeuplé),
  la section OU se réévalue à la sortie du champ (blur, sans reprise de focus) ;
  plus de placeholder « 100 » qui faisait croire à un repeuplement.
  Un « ! » en tête de segment OU marque CE repli « à identifier » ; un « ! »
  en tête de ligne couvre toute la ligne (main + replis, compat). Tirage en
  chaîne (`LOOT.rollTemplate`) : jet du % de la ligne ; si raté, les OU
  sont essayés DANS L'ORDRE, le premier dont le % réussit gagne (un OU à
  100% ne consomme pas de jet aléatoire, compat tests existants) ; aucun
  ne réussit = rien. Syntaxe générée :
  « 25% Épée longue (r1, r2) / 50% Dague / 10% 2 Potion de soins » — « / »
  sépare les OU. La quantité n'est émise en syntaxe que pour les modes %
  (avec ou sans repli), pas en mode qty. Les monnaies restent dans leur
  propre section. Les anciens templates avec lignes en dés (NdF)
  s'affichent en lecture seule (`.loot-form-line--legacy`). Édition :
  `LOOT.parseLineForForm` remplit `bonuses[]` et `alternatives[]` (ordre des
  modes dice → pct → pct_fallback → qty → always) ; `LOOT.splitBonusSuffix`
  renvoie `{ item, bonus, bonuses }`. Un template purement hérité reste
  valide (`LOOT.ERROR_EMPTY_TEMPLATE`).
  La ligne « Syntaxe générée » de la popup est SUPPRIMÉE (2026-12-17, redondante
  avec le bloc Configuration) : plus de `_renderLootSyntax` ni de `#loot-tpl-syntax` ;
  le textarea d'import (bouton « ↻ MAJ depuis le formulaire ») est l'unique vue du
  texte généré — les tests lisent les lignes via `TEST_lootLineTexts()`.
  **Sélecteur d'objets (2026-12-15, POC `C:\dev\poc\loot-selection` validé)** :
  chaque ligne du tableau garde son champ texte (saisie libre + datalist),
  plus un bouton « Choisir… » qui ouvre la popup `LOOTPICKER`
  (`sheet/js/remote/loot-picker.js`, chargé par admin.html et
  admin-tests.html, vanilla pur — admin.html ne charge pas la lib GS) : puces
  de type avec comptes (Tous = transportable seul, les 6 kinds, Trésors =
  `ADMIN_ITEMS.treasure` intersecté, Runes = suffixe « (rune) » à part),
  filtres texte en tags (Entrée ou « + », × retirable, ET entre tags, matche
  nom/trait/prix/ligne clé/contenu complet de la description — les
  descriptions ne sont aplaties en cache que si un tag est posé), cases
  Magique/Consommable, selects Niveau/Prix/Tri, liste de cartes rendue par
  lots de 60 (sentinel « Afficher plus » + auto au scroll), description
  clampée 4 lignes dépliable au clic. Le « + » d'une carte pose le nom dans
  l'input de la ligne et ferme. **Case « Magique » auto-cochée (2026-12-25)** :
  tant que la case n'a pas été touchée à la main, elle SUIT le nom de la ligne
  — picker OU saisie manuelle — via `_syncMagicFlag` (admin.js) qui lit
  `STUFFS.isMagicName` (trait « Magique » OU nom composé de runes, même règle
  que `LOOT.effectiveUnidentified` à l'envoi) : un nom magique coche la case
  (et révèle la sous-ligne runes, re-render + focus rendu au champ comme le %
  qui franchit 100), un nom mundane la décoche. Un clic manuel sur la case pose
  `magic_touched` sur la ligne : la case ne suit PLUS le nom (décochage manuel
  jamais écrasé, coche manuelle conservée). Test : groupe « [ADMIN] loot :
  case Magique auto-cochée… » dans `scenario_admin.js`. La
  sous-ligne « Runes : » a aussi son bouton « choisir… » : même popup en mode
  rune (puce Runes forcée, reste ouverte pour plusieurs runes), le « + » y
  pousse le nom complet de la rune dans `bonuses[]` (`addLootBonusValue`).
  CSS dans `sheet/css/admin.css` (bloc `.loot-picker-*` / `.lp-*`).
  Test : groupe « [ADMIN] loot : picker d'objets… » dans `scenario_admin.js`.
  **Lignes de template refondues (2026-12-17)** : l'ordre des cellules de la
  table Contenu devient **Objet (+) | % | Nombre | Magique | ×** (le nom
d'abord). Le bouton d'ouverture du picker est un « + » (il REMPLACE « Choisir… »,
classe `.loot-item-pick` conservée) ; ouvert depuis une ligne principale, le
picker RESTE ouvert (`stayOpen`) et chaque « + » d'une carte remplit la ligne
si elle est vide sinon insère une NOUVELLE ligne juste après la dernière posée
(`_lootPickItem`, session `{ last_line }`) — les replis OU gardent le
comportement simple (remplit le repli, referme). Le champ **Nombre** est un
TEXTE LIBRE unique : « 3 » (fixe), « 2d6 » (dés, « xN » optionnel), « 2-4 »
(fourchette tirée uniformément bornes incluses) — validé à la frappe
(classe `.loot-line-qty--invalid`) et bloquant à l'enregistrement
(`_readLootForm`). Domaine : `LOOT.parseQtyPrefix` (validation plein champ),
`LOOT.qtyPrefixText` (re-remplissage), `parseLootLine` / `_parseAltSegment`
parsent la fourchette (garde-fou monnaie : « 2-4 pa » / « 2d6 pa » en segment
OU restent des noms d'objet, comportement d'avant) et `rollTemplate` tire la
fourchette ; `buildLineText` / `_altText` portent le `qty_text` brut (compat
ancien format sans `qty_text`) ; `parseLineForForm` expose `qty_text` +
`has_pct` et le % PRIME sur les dés dans le mode (round-trip « 25% 2d6 X »).
Les lignes en dés ne sont PLUS legacy en lecture seule : elles re-remplissent
le champ Nombre (« 2d6 ») et sont éditables (plus de `legacy_text`).
Tests : groupe « [ADMIN] loot : lignes refondues… » dans `scenario_admin.js`,
groupe « [LOOT] quantité en fourchette… » dans `scenario_loot.js`.
  **Lignes d'argent refondues (2026-12-17)** : même anatomie que les lignes
d'objets — **Monnaie | % | Montant libre | ×**, le sélecteur de mode
(fixe/dés/%) est SUPPRIMÉ. Le Montant est un texte libre (« 10 », « 2d6 »,
« 2-4 ») validé à la frappe et bloquant à l'enregistrement ; le % est un champ
à part (100 = toujours). Modèle de ligne monnaie : `{ key, amount_text, pct }`.
À l'enregistrement, une ligne à 100 % avec montant entier part dans la carte
`coins` du template, sinon en ligne de texte tirée à l'envoi ; une ligne
monnaie vide est ignorée (comme une ligne d'objet vide). Domaine : le
garde-fou monnaie du parseur est RETIRÉ — « 2-4 pa » = fourchette de pièces
(objets comme monnaies, aussi dans les segments OU) ; `buildCoinText` porte le
nouveau format `amount_text` (ancien format à mode conservé pour compat) ;
`parseLineForForm` expose `amount_text` et `pct` (défaut 100). Les constantes
`LOOT.FACES` / `LINE_MODES` / `VALUE_MODES` / `COIN_MODES` (reliquats de
l'ancien formulaire guidé, sans consommateur) sont SUPPRIMÉES, ainsi que le
CSS mort (`.loot-line-mode`/`.loot-line-num`/`.loot-line-faces`/`.loot-line-sep`).
Test : groupe « [ADMIN] loot : lignes d'argent refondues… » dans
`scenario_admin.js`.
  **Aide IA — prompt à copier (2026-12-17)** : bloc dépliable « 🤖 Aide IA »
  dans la popup de template (admin.html + admin-tests.html, entre le champ note
  et les boutons d'action). Contenu : les règles de syntaxe en lecture seule
  (`AI_PROMPT_RULES` dans admin.js, tableau de lignes joint par « \n » — pas de
  template literal), des cases à cocher par catégorie de noms d'objets avec
  compteurs, et un bouton « 📋 Copier le prompt ». Les noms sont GÉNÉRÉS depuis
  STUFFS au clic (`_aiPromptNamesByKind` : 6 kinds du classifieur + trésors
  ADMIN_ITEMS.treasure — un nom trésor n'apparaît que dans Trésors — + runes
  listées sans leur suffixe « (rune) »), tri français, un nom par ligne sous un
  en-tête « --- Catégorie --- ». Catégories cochées par défaut : Armes, Potions,
  Trésors, Runes (Armures, Parchemins, Baguettes, Autres objets décochées pour
  limiter la taille). `ADMIN.Main.buildAiPrompt()` retourne { text, count } ;
  `copyAiPrompt()` copie via navigator.clipboard (try/catch + feedback ok/error).
  Usage : l'utilisateur colle le prompt dans son IA externe, celle-ci traduit sa
  description de trésor en config texte, qu'il colle dans « Coller une
  configuration texte » → Importer. Test : groupe « [ADMIN] loot : aide IA… »
  dans `scenario_admin.js`.
  **Textarea d'import pré-rempli en édition (2026-12-17)** : à l'ouverture de la
  popup en ÉDITION ou CLONAGE, le textarea « Coller une configuration texte "
  contient la définition du template (`_lootTemplateToText` : « nom: » /
  « hérite de: » / « note: » puis les lignes, monnaies fixes en fin) — l'utilisateur
  modifie le texte et clique « Importer dans le formulaire » pour reporter dans
  le tableau. Le textarea est vidé par `_resetLootForm` (nouveau template,
  fermeture, après enregistrement). C'est un instantané à l'ouverture : le
  tableau reste l'éditeur primaire, le bouton Importer pousse texte → tableau.
  Le textarea suit le pattern `.field` à label flottant : `placeholder=" "`
  (jamais un vrai placeholder — double affichage sinon) et l'exemple de config
  vit dans `.loot-import-hint` sous le champ. Le bloc import est HORS de
  `.event-actions` (pleine largeur — dans la rangée flex il était comprimé).
  Test : groupe « [ADMIN] loot : textarea d'import pré-rempli en édition… »
  dans `scenario_admin.js`.
  **Textarea d'import = éditeur persistant + double sens (2026-12-17)** :
  « Importer dans le formulaire » (texte → tableau) ne VIDE PLUS le textarea
  (avant, `importLootText` le clearing après import) — on modifie le texte et on
  ré-importe. Nouveau bouton « ↻ MAJ depuis le formulaire "
  (`refreshLootImportText`, id `loot-import-refresh`) qui fait le sens inverse :
  resynchronise le textarea depuis l'état COURANT du formulaire (lignes via
  `_lineText`, monnaies via `LOOT.buildCoinText`, nom/note/héritages lus dans le
  DOM/modèle). Sérialisation factorisée : `_lootConfigText( name, note,
  inherits, line_texts )` assemble les en-têtes + lignes ; `_lootTemplateToText`
  (template sauvegardé → texte, monnaies fixes en fin) et le refresh (formulaire
  → texte) l'utilisent tous deux. `_resetLootForm` vide toujours le textarea
  (nouveau/fermeture/save-quit).
  **Boutons d'action du formulaire de template (2026-12-17)** : trois boutons
  dans `.event-actions.loot-tpl-actions` — « Enregistrer » (`saveLootTemplate()`,
  sauvegardes SANS quitter la popup : le formulaire garde son contenu, le
  template sauvegardé devient celui en édition via `editing_loot =
  loot_templates.indexOf( tpl )` — les saves suivants le mettent à jour, jamais
  de doublon —, le bouton passe au label EDIT et le textarea est resynchronisé
  par `_lootTemplateToText`), « Enregistrer et quitter "
  (`saveLootTemplate( true )` : sauvegarde puis `_resetLootForm` + fermeture) et
  « Annuler ». Layout : feedback à gauche (`margin-right: auto`), boutons
  alignés à droite (`justify-content: flex-end`), tous de même largeur
  (`min-width: 210px`, `text-align: center`), `flex-wrap: wrap` pour les
  écrans étroits. Pour créer un template suivant dans la même popup ouverte :
  `openLootTemplatePopup()` (reset du formulaire, popup conservée). Tests :
  asserts de même largeur / alignement droit dans le groupe « liste
  filtrable/triable… », asserts stay-open + anti-doublon dans le groupe
  « textarea d'import pré-rempli… » ; les groupes qui sauvegardent en fin de
  test utilisent `saveLootTemplate( true )` pour laisser la popup fermée.
  **Objets maison (2026-12-15)** : `sheet/js/stuffs/constant-stuffs-custom.js`,
  chargé juste APRÈS `constant_stuffs.js` dans index.html, tests.html,
  admin.html et admin-tests.html, déclare `STUFFS_CUSTOM` et pousse les entrées
  dans `STUFFS` via `STUFFS_APPLY_CUSTOM()` — MÊMES champs qu'une entrée scrapée,
  donc visibles partout sans code (getByName, classifieur, Bibliothèque,
  datalists admin, picker de loot). Sur collision de nom, LE CUSTOM GAGNE
  (écrase l'entrée scrapée, aucun doublon). Tag « home_made » pour les marquer
  (cherchable dans les filtres texte). Pas de « / » dans un nom. Le re-scrap
  ne touche pas ce fichier. Check avant commit :
  `node sheet/tools/check_custom_items.js`. Exemples : « Billes de fronde (x10) »,
  « Flèches (x10) » (munitions de base absentes du scrap, 1 pa le paquet de 10,
  trait Consommable + home_made, Encomb. L).
  **Base commune** : admin.html charge le MÊME dataset équipement que
  index.html (`sheet/js/stuffs/constant_stuffs.js` + `constant-stuff.js`) ;
  les datalists du formulaire sont dérivées de STUFFS via
  `LOOT.adminItemLists( STUFFS, ADMIN_ITEMS.treasure )` — chaque nom suggéré
  est reconnu côté joueur. `constant-admin-items.js` (léger, généré par
  `rescrap_pf2e.js admin_items`) ne sert plus que la liste des trésors
  (catégories gem/art-object, absentes du dataset STUFFS), intersectée avec
  STUFFS. Côté joueur, `STUFFS.getByName` retombe sur le nom de base sans le
  suffixe « (…) » final : un nom composé d'une rune (« Dague (Puissance
  d'arme +1) ») est reconnu via son modèle de base (kind, encombrement,
  emplacement, caractéristiques) — le match exact gagne toujours.
  Domaine `sheet/js/loot/` (namespace `LOOT` dans `constant-loot.js`, chargé
  aussi par admin.html — pur, sans dépendance dataset ; `CHARACTER.Loot` /
  `CHARACTER.Loots`, save clé `loot`), rendu dans l'onglet Notifications
  (`notifications_window.js` section `.notes-loot-section`, CSS
  `sheet_notifications.css`). Fouille PAR LIGNE (2026-12-10,
  POC `C:\dev\poc\loot-claim` validé) : chaque ligne a son bouton
  « Tout » (= tout le restant, `event__loot__take_line`) + les raccourcis
  de quantité `LOOT.qtyShortcuts( remaining, total, recipients )` : 1, 2,
  puis ½, ⅓ calculés SUR LE TOTAL et clampés au restant (un 2e « ½ » de 4
  prend les 2 restants, pas 1 — dédupliqués par qty), puis UN SEUL « 1/N »
  quand l'envoi visait N persos (`recipients` = champ du doc de claims posé
  par l'admin à l'envoi, lu via `entry.getRecipients()`), puis « Tout » ;
  les boutons partiels ont le titre « Prendre N× … ». L'argent a
  `LOOT.coinShortcuts( remaining, total, recipients )` : idem par monnaie
  (½/⅓ dédupliqués par montant, le 1/N masqué quand il prendrait tout —
  « Tout » suffit). Ligne prise = classe `taken` estompée, PAS barrée
  (« pris par … » reste lisible). Une ligne n'est
  « prise » qu'à 0 restant (le save garde `qty` restante + `qty_total`, idem
  `coins`/`coins_total` ; les vieux saves `taken`/`coins_taken` relisent à 0).
  La prise part au sac à dos (`stuffs.addStuffQuantity` — un objet non
  empilable y arrive en N entrées distinctes, un objet léger empile sa
  quantité) et à la bourse
  (`coins.applyOperation` depuis Extérieur), garde-fou d'encombrement côté
  personnage AVANT tout envoi serveur (`getBulkTotal(CARRIED_LOCATIONS) +
  getTakeBulk > getBulkMax` = refus « Trop lourd », rien ne bouge).
  **Groupes de personnages (2026-12-16)** : chips « Groupes : » dans le
  panneau latéral commun `#sel-panel` (visibles dans tous les onglets) —
  clic sur une chip = cocher/décocher les membres du groupe présents
  dans la base chargée (la chip affiche « cochés/total », classe `active` quand
  tous les membres présents sont cochés). La GESTION (créer/éditer/supprimer)
  se fait dans l'onglet Administration : bouton « Gérer les groupes ▾ »
  (`.groups-manage` / `#groups-toggle`) + panneau `#groups-panel`
  au-dessus du tableau (PAS dans le panneau latéral étroit — le formulaire
  n'y tiendrait pas). Panneau « Gérer ▾ » :
  liste des groupes (membres résolus en noms, « (absent de la base) » si l'uuid
  n'est pas chargé), ✎ pré-remplit le formulaire en mode « Mettre à jour avec
  les cochés (N) », × supprime. Création/édition depuis les personnages
  cochés du tableau (bouton « Créer/Mettre à jour avec les cochés (N) »), un
  groupe du même nom est remplacé (pas de doublon). Stockage : collection
  Firestore `admin_groups`, UN document par compte admin (id = uid, champs
  `owner`, `items` = tableau de `{ name, character_ids: [...] }`), même règle
  que `admin_preparations` (`allow get, create, update, delete: if
  request.auth != null && request.auth.uid == uid; allow list: if false;`,
  extrait affiché en cas de permission-denied). Au premier chargement du
  compte (doc inexistant), le doc est amorcé avec `default_groups` d'admin.js :
  Vendredi = Soléane / Maitre Splinter / Thorgrim / Torquemada / Tyrane,
  Enfants = Anastasia / Cobalt / Arkus / Aliénor, Test = test2. Tests : groupe
  « [ADMIN] groupes… » dans `scenario_admin.js` (asserts de position :
  `#groups-panel` dans `#pane-admin`, `#groups-toggle` PAS dans `#sel-panel`,
  `#groups-chips` dans `#sel-panel`).
  **Suppression d'un personnage depuis admin.html (2026-12-16)** : colonne ×
  à droite du tableau Administration, rendue seulement si le compte connecté est
  `owner` du document (règle `characters` : `allow delete: if request.auth.uid
  == resource.data.owner`, déjà en place) ; `confirm()` avant le `delete()`
  Firestore (irréversible), puis retrait de la ligne, purge de la sélection,
  fermeture de l'onglet personnage ouvert. Test : « [ADMIN] suppression d'un
  personnage… » dans `scenario_admin.js`.
  **Tirages anticipés de loot (2026-12-16, refondu le 2026-12-16 après POC
  `C:\dev\poc\admin-tirages` validé par l'utilisateur)** : 5e onglet « Tirages »
  d'admin.html (entre Loot et Identification) — générer un lot de loot AVANT
  le combat (le MJ voit le résultat et applique les bonus), puis l'envoyer
  tel quel après la mort des PNJ. Panneau « Générer un lot » compact en haut :
  sélecteur de template + nombre de tirages (1-20) + nom du lot (défaut
  : nom du template, révisé 2026-12-25) ; le tirage est fait À LA GÉNÉRATION (`LOOT.rollTemplate` ×N)
  et chaque tirage est figé par `LOOT.buildLootEntry` (uuid + lignes +
  monnaies + détail des jets), RIEN n'est envoyé aux personnages.
  **Destinataires = la sélection commune** (panneau latéral `#sel-panel`,
  partagé par tous les onglets — il n'y a PLUS de « sélection générale » ni de
  sélection par ligne dans l'onglet Tirages) : chaque tirage a à droite de sa
  ligne un bouton « drop N » (N = nb de cochés au rendu, désactivé à 0 ; le
  libellé est re-rendu à chaque changement de sélection via `_renderCount` →
  `_renderDrafts`) ; au clic (`sendDraftEntry(li, ei)`) l'entrée TELLE QUELLE
  est poussée dans `save.loot` des cochés + doc `loot_claims` + journal loot
  (`_pushEntryToChars`, factorisé et réutilisé par `sendLoot`) — JAMAIS de
  re-tirage — et le bouton se transforme en badge « loot <n° du tirage> »
  (`.draft-loot-num.sent`, petit, vert, title « envoyé à … · date · uuid ») ;
  le lot porte un badge « envoyé » quand tous ses tirages le sont, × supprime
  le lot. « à identifier » n'est affiché sur une ligne que si l'objet est
  magique (`STUFFS.isMagicName` : rune composée ou trait « Magique »).
  Tirage vide (2026-12-17, maquette validée) : UNE seule ligne atténuée
  « ✗ Rien (jets ratés) » (`.draft-line-empty`), plus de « rien » répété —
  les lignes objets/argent sont omises, le summary devient « détail des jets
  (N) » et la colonne action porte un texte atténué « rien à envoyer »
  (`.draft-send-none`) à la place du bouton grisé ; la garde de
  `sendDraftEntry` reste. « rien » ne s'affiche QUE quand l'entrée est vide
  partout : une entrée non vide sans argent n'a PAS de ligne monnaie (testée
  via `LOOT.COIN_KEYS.some`), une entrée sans objets mais avec de l'argent
  n'affiche pas de ligne « • (rien) » (fallback supprimé).
  Croix × par tirage (2026-12-17, maquette validée) : chaque entrée porte un
  bouton `.draft-entry-remove` → `removeDraftEntry(li, ei)` (splice + `_pushDrafts`
  + re-render) ; sur un tirage DÉJÀ envoyé, un `confirm()` précise que les
  joueurs gardent leur loot ; le dernier tirage retiré supprime le lot vide.
  Persistance : collection Firestore
  `admin_loot_drafts`, UN doc par compte admin (id = uid, champs `owner`,
  `items` = lots `{ name, template_name, createdAt, entries: [{ entry, sent_to, sent_at }] }`),
  même règle que `admin_groups`. Tests : « [ADMIN] tirages anticipés… » dans
  `scenario_admin.js` (sélection via `#sel-list`, drop 0 → drop 2 live,
  transformation en « loot 1 »/« loot 2 », envoi tel quel, lot marqué envoyé).
  **Claim partagé en groupe** : collection Firestore `loot_claims`,  **Claim partagé en groupe** : collection Firestore `loot_claims`, UN doc
  par entrée de loot (id = uuid), créé par l'admin À L'ENVOI avec les totaux
  du tirage + `recipients` (`LOOT.buildClaimsDoc( entry, ids.length )`,
  règle `allow read, write: if request.auth != null;` dans firestore.rules) ;
  le clic « Tout » / raccourci fait une
  TRANSACTION (`REMOTE.Save.claimLootLine`) : premier arrivé premier servi,
  sinon retour « Déjà pris par <nom> » (rien ne bouge localement), affiché
  sur la carte via `event__loot__taken`. La transaction renvoie le
  `claims_doc` à jour (même en cas de refus) : le personnage le pose sur
  l'entrée (`entry.setClaims`) avant le broadcast, donc la ligne part tout
  de suite (« pris par … », classe taken, plus de bouton) sans attendre F5/🔄.
  La transaction renvoie le `claims_doc` AVEC `recipients` conservé.
  Hors ligne = prise locale directe. La fenêtre Équipement écoute
  `event__loot__taken` (soldes, journal « Fouille : … », sac à dos re-rendus)
  et se recalcule aussi à l'activation de son onglet.
  En tête de PAGE (`.notif-header`, rendu dès que Firestore est configuré,
  même liste vide — 2026-12-14) : 🔄 qui lance `event__notes__reload_remote`
  = relit save.notes (infos) + save.loot + claims en une fois, donc toutes
  les notifications non récupérées sans F5 ; feedback en tête
  (`.notif-feedback`). Dans la section loot ne reste que ✕ « tout nettoyer »
  (`event__loot__clean` : `removeAllLoot()` + push immédiat pour que le 🔄
  ne les remette pas). Les claims lus sont posés sur l'entrée
  (`event__loot__claims` → `entry.setClaims`) et les lignes prises par les
  autres s'affichent « pris par … ». Plus de bouton « Terminer la fouille »
  (champ `found` conservé en relecture des vieux saves, sans UI). Le 🔄 de
  la barre Notes fusionne aussi `save.loot` (même règle que les notes) +
  relit les claims. Tests : `scenario_loot.js`.
- **Objets « À identifier »** (2026-12-10) : champ `unidentified` sur
  `Stuff` (save `stuffs`), posé par l'admin (préfixe « ! » d'une ligne de
  loot, case du formulaire guidé) ou par le MJ. Tant que le flag est posé,
  l'entrée affiche son NOM DE BASE (`STUFFS.baseNameOf`, sans le suffixe
  « (…) » — ex. « Dague » pour « Dague (Puissance d'arme +1) »), la puce
  « Magique » et la popup « ? » sont masquées, et une puce cliquable
  « À identifier » apparaît (`stuffs_window.js`, classe
  `stuffs-entry-trait--unidentified`). Clic = `event__stuff__identify`
  (routé dans `character-controller.js`) : si le personnage connaît un sort
  matchant `/identif/i` (`STUFF.IDENTIFY_SPELL_RE`, `character.hasIdentifySpell()`),
  une demande est poussée dans la collection Firestore `identify_requests`
  (`REMOTE.Save.createIdentifyRequest`, règle `allow read, write: if
  request.auth != null;`) et l'onglet admin « Identification » liste les
  demandes en attente avec bouton « Révéler » (pose `unidentified=false`
  dans le save du personnage + supprime la demande ; révisé le 2026-12-16 :
  le joueur envoie son jet, l'admin choisit les runes à révéler — voir
  « Identification PF2 » ci-dessous) ; si l'utilisateur
  courant EST le propriétaire du doc (`doc.owner === user.uid`) MAIS n'a
  aucune compétence d'identification qualifiée, l'objet est révélé direct
  (raccourci MJ, save + push) ; avec une compétence qualifiée la popup
  s'ouvre comme pour un joueur et la demande part à l'admin (la révélation
  passe toujours par `identify_requests`, même en owner) ; sinon la puce
  « disabled » garde quand même son onclick : le clic affiche
  un feedback « qualifié » sans ouvrir de popup, et le statut est notifié
  (`event__stuff__identified` : revealed / sent / denied / error, feedback
  `.stuffs-identify-feedback`). `STUFFS.getByName` retombe sur le nom de
  base pour reconnaître l'objet. Tests : `scenario_identification.js`.
- **Identification PF2 « Identifier une magie »** (2026-12-14, révisé
  2026-12-16 puis 2026-12-25) : la règle ne passe plus par un sort mais par la TRADITION de
  l'objet (le dataset ne la porte pas, elle est choisie au clic).
  `STUFF.IDENTIFY_TRADITIONS` = Arcanique→Arcanes, Divine→Religion,
  Occulte→Occultisme, Primale→Nature. Il faut au moins être qualifié (rang
  Q+, `MASTERY.isTrainedOrMore` — « I » = Inexpérimenté ne compte PAS) dans
  la compétence de la tradition choisie. Clic sur la puce (active si
  `character.canIdentifyAny()` ou owner) = `event__stuff__identify` : avec
  une compétence qualifiée (même en owner), le contrôleur ouvre
  `CHARACTER.StuffIdentifyPopup` (slot `edition_popup`) en UNE étape :
  choix de la COMPÉTENCE (`event__stuff__identify_pick`, une ligne par
  compétence, libellée « Arcanes (tradition arcanique) » etc., avec rang —
  TOUTE la ligne est cliquable si qualifiée (le bouton « Choisir » ne capte
  pas le clic, pointer-events:none), désactivée sinon). Le clic envoie
  DIRECTEMENT la demande (`event__stuff__identify_commit` →
  `REMOTE.Save.createIdentifyRequest`) avec tradition + compétence + rang,
  SANS dé, bonus ni total : les champs `roll_*` ne sont plus écrits dans
  `identify_requests`. L'admin voit la tradition, la compétence et le rang,
  sans aucune donnée de jet (même sur les anciennes demandes qui en portent
  encore), et choisit ce qu'il révèle : « Révéler
  tout » pose `unidentified=false` ; « Révéler la sélection » coche les
  runes du vrai nom (lues dans le save du perso via `STUFFS.splitNameParts`,
  une case `.identify-part-check` par rune) et pose `revealed_parts` sur
  le Stuff — l'objet reste `unidentified=true` (puce « À identifier »
  conservée, redemande possible) et `getDisplayName()` affiche « Dague
  (Puissance d'arme +1, …) » (runes révélées + « … » pour le reste ; toutes
  les runes = nom complet). « Échec » supprime la demande, ne révèle rien et pousse une note `from_server` dans `save.notes` du perso (category « Identification », titre « Échec — « item » », dédup par `category__title` comme l'event commun) : le joueur la voit dans son onglet Notifications au prochain 🔄.
  Sélection complète des runes = « Révéler tout ». Côté feuille,
  `revealed_parts` est persisté dans le save du Stuff
  (`getSpecificDataToSave` / `setData` / relire dans `stuffs.js`
  `updateData`). Statuts notifiés : revealed / sent / untrained / denied /
  error. Tests : `scenario_identification.js` (popup à une étape, compétence
  seule sans jet + revealed_parts) et `scenario_admin.js` (sélection / tout /
  échec, aucun jet affiché même sur les anciennes demandes).
- **Affichage des cartes d'objets & identification (2026-12-17)** : les
  traits d'une entrée sont SUR LEUR PROPRE LIGNE sous le nom
  (`.stuffs-col-object` wrappe, `.stuffs-entry-traits` en `flex: 1 1 100%` —
  un nom long reste lisible même avec beaucoup de traits). Puce
  d'identification : « À identifier » (clic = envoi de la demande) tant
  qu'aucune demande n'est en attente ; « Identification » + bouton 🔄
  (`event__stuff__identify_refresh` → `_reloadRemoteNotes`, même canal que le
  🔄 global) tant que `identify_pending=true` (posé au commit, persisté dans
  le save poussé, clear par l'admin à sa réponse : `revealIdentify` /
  `failIdentify` posent `identify_pending=false`). Réponse admin : total =
  `unidentified=false` (puce disparaît) ; partiel = `revealed_parts` posées,
  l'objet reste non identifié et affiche « Magique » + les runes révélées ;
  échec = rien, retour à « À identifier ». Le trait « Magique » (classe
  `stuffs-entry-trait--magic`) est cliquable → `event__show_information__item`
  (fiche de l'objet = infos récupérées). Statuts `event__stuff__identified` :
  revealed / partial / answered / sent / untrained / denied / error.
- Sujet « Divinités » de la Bibliothèque (puce en dernier, 2026-12-03) :
  liste alphabétique des entrées `deity` du compendium (`OBJECT.getKnownDeities`),
  carte = tag Divinité + key line « Domaines : … — Arme : … — Font : … —
  Compétence : … » (cherchable comme le nom et la description complète) ;
  le NOM de la carte ouvre la popup divinité (données structurées, uuid =
  id compendium), le « + » pose la divinité comme choix du personnage
  (ajustement `deity` + bascule Ajustements) et la carte choisie porte le
  tag « Ma divinité » (`library-tag--owned`).
- Sujet « Traits » de la Bibliothèque (puce en dernier, 2026-12-09, pas dans
  le compendium — les packs n'ont pas de catégorie « trait ») : les 890
  traits de `traits.json` avec description FR, fichier généré léger
  `sheet/js/library/constant-library-traits.js` (`LIBRARY_TRAITS`, cible
  `library_traits` du rescrap), liste alphabétique sectionless façon Actions,
  recherche par nom/contenu. **Tout tag trait affiché sur une carte est
  cliquable** : `event__library__filter_trait` (case fenêtre dans
  character-controller.js + LibraryWindow) pose le trait comme filtre de
  recherche (`data-value` lu au clic, jamais inline) — le filtre matche
  déjà les traits (Round 71). CSS : `.library-tag--trait` cursor pointer +
  hover doré. Tests : 2 groupes dans scenario_bibliotheque.js.
  **Filtre Prix du sujet Équipement (2026-12-15)** : rangée de chips
  « Prix : » sous les chips de type, mêmes tranches que le picker de loot
  admin (`LIBRARY.PRICE_FILTERS` : Tous / moins de 1 po / 1–10 / 10–50 /
  50–200 / 200 po et +), croisée en ET avec la chip de type et les tags.
  État `stuff_price_filter` sur la fenêtre, reset au changement de sujet ;
  le prix se convertit en cuivre via `STUFFS.priceToPc` (helper partagé avec
  le picker admin, `loot-picker.js`), le match est `LIBRARY.matchesPriceFilter`.
  La méthode générique de rangée de chips s'appelle `_buildFilterChipRow`
  (classes neutres `.library-filter-row` / `.library-filter-row-label`) ; les
  chips de TYPE du sujet portent le conteneur `.library-subject-types` pour
  pouvoir les compter à part des rangées de filtres.
  **Popup trait (2026-12-09)** : hors Bibliothèque, un clic sur une chip de
  trait fait comme le « ? » — popup d'information du trait, PAS de filtre :
  `event__show_information__trait` (`param__trait__name`, déclaration liste
  POPUPS de Main) → données `LIBRARY_TRAITS` (résolution par nom FR), popup
  reconstruite à chaque ouverture, uuid `trait__<key>`, catégorie `trait` →
  `OBJECT.TraitPopupRenderer` (header `--pf-trait-accent`). Chips cliquables
  (`data-value` + onclick inline) : `.combat-attack-trait` (2 rendu dans
  combat_window.js) et `.adjustments-attack-trait`. Dans la Bibliothèque le
  clic sur un tag trait garde son comportement filtre (demande initiale).
  Test : `[COMBAT] clic sur une chip de trait = popup d'information du trait`.
  **Règle de propagation (2026-12-09)** : toute chip cliquable posée DANS un
  conteneur lui-même cliquable (ex. vignette de sac à dos `.stuffs-card--clickable`
  → `event__stuff__equip`) doit commencer son onclick par `event.stopPropagation();`
  sinon le clic remonte et équipe la carte au lieu d'ouvrir la popup du trait.
  Chips concernées : `.combat-attack-trait` (2), `.adjustments-attack-trait` (+
  son bouton ×), `.stuffs-entry-trait` (rendu cliquable, data-value + popup trait).
  CSS : cursor pointer + hover doré sur chaque classe de chip. Test :
  `[COMBAT] chip de trait sur une vignette Stuffs cliquable = popup trait, la carte n'est PAS equipped`.
- Onglet « Notes » (5e de la navigation, actif sans pré-condition,
  2026-12-03) : informations libres PERSONNELLES du personnage (rencontres,
  lieux, quêtes...) groupées par catégorie saisie librement à l'ajout — la
  première entrée d'une catégorie crée sa section, dans l'ordre
  d'apparition. Ligne d'ajout en tête (catégorie + titre + texte +
  Valider) ; chaque entrée affiche titre + texte, la roue crantée ⚙ ouvre
  la popup d'édition (catégorie/titre/texte, Valider/Retirer/Quitter), la
  croix retire. Domaine `sheet/js/notes/` (namespace `NOTES`,
  `CHARACTER.Note` / `CHARACTER.Notes`, save clé `notes`), fenêtre
  `notes_window.js` (NAME `notes_sheet`), popup `note-edit-popup.js`, CSS
  `sheet_notes.css`. **N'affiche que les notes perso** :
  `Notes.getLocalNotes()` (les notes poussées par le serveur portent
  `from_server: true` — posé par `sendEvent` d'admin.html — et vivent dans
  l'onglet Notifications ; `getServerNotes()` les retourne, les vieux saves
  sans flag sont lus perso). La fenêtre filtre via `getLocalNotes()` /
  `getCategories()` (catégories locales seules).
  Bouton 🔄 dans la barre d'outils (rendu seulement si `REMOTE.Save.isConfigured()`) :
  event `event__notes__reload_remote` → `CHARACTER._reloadRemoteNotes()` relit
  `save.notes` du doc Firestore et remplace les notes locales (les notes non
  sauvegardées sont écrasées, le reste de la feuille est conservé) ; retour
  `event__notes__reloaded` (statut ok/offline/notfound/error + count) affiché en
  feedback. `NOTES.reloadFromData` vide via `removeAllContentFromIndex(0)` (PAS
  `resetContents` : `Note` n'a pas de `remove()`). Tests : 3 scénarios dans
  `scenario_notes.js` (stub `TEST_stubRemoteSave`).
- Onglet « Notifications » (3e de la navigation, actif sans
  pré-condition, 2026-12-10) : tout ce qui vient du SERVEUR, en deux
  sections — « Infos » = les notes `from_server` (lecture seule :
  catégorie + titre + aperçu, le clic déplie le texte complet, pas de roue
  ni de croix ; chaque info porte un bouton « → Notes »,
  `event__note__transfer`, qui pose `from_server=false` : la note quitte
  Notifications, rejoint l'onglet Notes et est poussée telle quelle au
  prochain save — le bus stoppe la propagation, le clic ne déplie pas
  l'entrée) et « Notifications du serveur » = la section loot (fouille
  ligne par ligne, voir Loot de PNJ ci-dessus). Fenêtre
  `notifications_window.js` (NAME `notifications_sheet`), CSS
  `sheet_notifications.css` (le bloc loot y vit, plus la section Infos).
  État vide global « Aucune notification pour le moment. » quand les deux
  sections sont vides. Tests : `scenario_notifications.js`.
- Vitesse de déplacement : affichée en mètres (virgule décimale) suivis des
  cases, format collé « 7,5m (5c) » — 1 case = 1,5 m (PF2,
  `RACES.METERS_PER_CASE`), formatage unique `RACES.formatSpeed` (nombre) /
  `RACES.formatSpeedValue` (valeur d'ajustement « Vol : 12 mètres ») dans
  `race_constant.js`, consommé par le Général, le Combat et la popup
  ascendance (décision utilisateur 2026-12-14). Les vitesses de
  `race_enum.js` sont des nombres décimaux : le fichier n'est plus re-scrapé
  (seulement re-trié par `sort-races`), 25 ft = 7.5 et 5 ft = 1.5 y sont
  posés à la main — l'ancien scrap `script_races.js` tronquait via
  `parseInt("7,5")` = 7, corrigé en `parseFloat` après virgule→point.
- Pas de gras ni de majuscules à tout va dans l'interface : `font-weight: bold`
  et `text-transform: uppercase` ne se posent QUE sur l'élément qui le mérite
  (la valeur clé d'une ligne, l'onglet actif), jamais par défaut sur les
  titres, séparateurs, badges ou libellés. Le rendu par défaut de la fonte
  suffit. Même discipline dans les réponses de l'agent : pas de gras
  systématique.
- Pas de titre de zone quand le contenu se suffit à lui-même : la colonne
  Actions de l'onglet Combat n'a pas de titre « Actions » (décision
  utilisateur, Round 88). Ses catégories sont des PARTIES : blocs carte
  séparés les uns des autres (pattern des sections de l'onglet Équipement),
  titre de chaque partie CENTRÉ en doré clair (`--c-text-gold`, pas de gras
  ni de majuscules). Toute décision de mise en page de ce genre se consigne
  ici.
- L'interface doit être BELLE et un minimum AÉRÉE : jamais de contenu collé
  bord à bord — espacements visibles entre les blocs, les groupes et les
  lignes (padding/gap exprimés en variables `--s-*`), décision utilisateur
  (Round 88). Toute décision d'affichage de ce genre se consigne ici.
- La jauge d'encombrement de la barre Équipement porte ses graduations
  AU-DESSUS de la piste, aux seuils de changement de couleur : 0 en début de
  piste, max à mi-piste, 2×max en fin (les valeurs suivent le max, donc la
  Force) — décision utilisateur (Round 90). Le padding des graduations vaut
  la moitié du curseur (6px) pour les aligner sur la piste, pas sur les
  bords du input. Toute refonte de l'onglet Équipement CONSERVE cette jauge
  telle quelle (piste 0 → 2×max, graduations, curseur carré, couleurs
  data-bulk-state) — décision utilisateur (refonte inventaire, 2026-11-22).
  Règle maison (2026-11-23, révisée le 2026-12-07) : dans le total PORTÉ de la barre, seul l'équipement porté SUR SOI (équipé) compte pour moitié moins, arrondi à l'inférieur (STUFFS.getCarriedBulk sur la seule part equipped, appliqué dans getBulkTotal) ; le sac à dos garde son poids plein, l'entreposé aussi et reste hors de la barre.
  Règle maison (2026-11-23, élargie le 2026-12-16) : un objet NON EMPILABLE — porté (équipé) OU encombrement >= 1 — a toujours quantité 1, clampé dans CHARACTER.Stuff à la pose, à l'édition de quantité et à la relecture (`STUFFS.hasQuantity(value, location)` porte la règle : seuls les objets légers, encombrement < 1 ex. « L », non équipés, portent une quantité). Chaque exemplaire d'un objet non empilable est une ENTRÉE DISTINCTE de l'équipement : un `serial` sauvegardé suffixe l'uuid (`kind__value__<serial>`, le premier exemplaire garde `kind__value` sans serial), les événements d'édition/retrait/équip adressent l'entrée par `param__stuff__serial` (les vignettes portent `data-serial`, `stuffs.getStuffByAddress(kind, value, serial)` retombe sur l'entrée canonique quand le serial est vide). `addStuff`/`addStuffQuantity` posent une entrée distincte par exemplaire (le loot « 3 arbalètes » = 3 entrées, pas une quantité) ; à la relecture un vieux save sans serial dont la quantité > 1 sur un objet non empilable est splitté en autant d'entrées distinctes.
  Règle maison (2026-11-23) : mode mort dans l'onglet Aventure — les dégâts ne bornent plus les PV à 0 (ils peuvent passer négatif), PV < 0 = état mort (Health.isDead, data-health-state=dead + badge « Mort » sur la bande PV) ; un save négatif se relit tel quel.
- Points d'héroïsme (2026-12-09) : champ simple du personnage `point_heroism` (constante `HEROISM` dans `constant_divers.js` : 1 à la création, max 3, save clé `point_heroism`, clampé 0..max dans `setData`). Affichage dans le Général (cellule de grille `heroism` aux 3 breakpoints, champ lecture seule dont le clic bascule sur l'onglet Aventure, comme PV) et édition par boutons −/+ dans la bande PV de l'onglet Aventure (`event__heroism__more/less` → personnage → broadcast `event__heroism__changed`, les deux onglets suivent en place ; boutons grisés aux bornes). Tests : `scenario_heroisme.js`.
- Un seul scroll vertical, jamais deux (décision utilisateur, 2026-12-04) :
  sur écran large le papier `.character-content` est borné à la hauteur du
  viewport (`height: min(--size-sheet-height, 100dvh - 2*--s-2xl)`, fallback
  `vh`) donc la PAGE ne scrolle jamais, et chaque onglet
  (`.characters-sheet-content .gs-tab-pane`, `height:100%` +
  `overflow-y:auto`) est le seul niveau scrollable. En dessous de 1100px de
  large c'est l'inverse : le papier grandit (`height:auto`), c'est la PAGE qui
  scrolle, et aucun onglet ni sous-zone ne scrolle en interne (fenêtres
  `height:auto; overflow:visible` dans la media query, liste Bibliothèque et
  journal PV compris). Toutes les hauteurs de viewport des popups s'expriment
  en `dvh` avec fallback `vh` (100/90/85/80/45/35) pour tenir sous la barre
  d'URL des mobiles. Les listes déroulantes des sélecteurs
  (`.single-select-list`) s'ouvrent vers le HAUT (`data-open-up="1"` + règle
  globale `body .single-select-container[data-open-up] ...` dans style.css)
  avec une `max-height` cappée à l'espace disponible quand elles déborderaient
  du bas du viewport — `data-open-up` et la hauteur sont posés par
  `SERVICE.VIEWPORT` (service_viewport.js, MutationObserver sur
  `data-state-selector`, init dans `CONTROLLER.Main.init`). Audit :
  `check_responsive.ps1` rapporte la SCROLLCHAIN (niveaux scrollables
  simultanés) par onglet, les popups hors viewport sur 4 côtés et le
  dropdown ouvert en bas de page.
- Zone Argent de l'onglet Équipement : la ligne d'ajout est une
  « Opération : de → vers » — deux sélecteurs avec un 4e choix
  « Extérieur » (gain depuis l'extérieur / dépense vers l'extérieur),
  4 montants positifs dont l'unité est collée au champ (« 25pp », pas
  « 25 pp »), un libellé optionnel (défaut « Opération : A → B ») et un
  bouton « Valider » ; le montant est clampé au solde de départ quand il
  sort d'un emplacement du personnage. Le journal est replié dans un
  `<details>` fermé par défaut. Les soldes restent éditables en place
  par emplacement (inputs) — décision utilisateur (refonte inventaire,
  2026-11-22).
- Onglet Équipement en CARTES (refonte validée sur prototype) : les
  entrées d'une section vivent dans une grille `.stuffs-entries`
  (auto-fill minmax(300px, 1fr)) ; chaque carte pose ses zones internes
  par `grid-area` (kind / head / qty / body / cmt / bulk / edit), il n'y
  a plus d'en-tête de colonnes titrées. Une section vide n'affiche
  qu'une ligne pointillée compacte `.stuffs-empty` (« Rien ici pour le
  moment. » + « + Ajouter » qui bascule sur la Bibliothèque). Le DOM
  des cellules est inchangé (classes `stuffs-entry-*` + `stuffs-col-*`,
  data-kind/data-value, roue crantée ⚙ et « ? » conservés) : seule la
  présentation change — décision utilisateur (refonte inventaire,
  2026-11-22).
- Zone Argent : les soldes par emplacement sont en LECTURE SEULE (plus
  d'input de solde — l'argent ne se modifie QUE par une opération de →
  vers), chaque monnaie s'affiche en puce à icône de pièce (couleurs
  `--coin-pp/po/pa/pc` dans `_variables.css`, dégradé radial) + montant +
  unité collée « 25pp ». La ligne d'opération porte aussi l'icône de la
  pièce devant chaque champ. La jauge d'encombrement de la barre
  `stuffs-add-bar` s'affiche EN COLONNE comme le prototype : jauge
  (graduations + piste, conservée telle quelle) surmontant une ligne de
  label « Encombrement … X / max » (valeur dorée, vire au warning/erreur
  selon data-bulk-state) — décision utilisateur (refonte inventaire,
  2026-11-22).
- Carte d'objet : l'icône du type se lit À CÔTÉ DU NOM (premier enfant de
  la cellule objet, plus de colonne d'icône séparée), et la quantité
  n'est PAS affichée sur un objet équipé (elle reste dans le domaine et
  dans la popup de la roue crantée) — décision utilisateur (refonte
  inventaire, 2026-11-22).
- Onglet Général (grille desktop) : Divinité sous Archétype (colonne 4,
  ligne 3), Points de vie sous Taille (colonne 5, ligne 3), Taille ne fait
  plus qu'une ligne de grille de haut, l'ancien emplacement de Divinité
  (colonne 2, ligne 3) reste vide pour le moment — décision utilisateur.
  Les variantes responsive suivent le même contrat (divinité sous archétype,
  PV sous taille). Le déplacement ne touche que le `grid-template-areas` de
  `sheet_general.css` : les noms d'areas (`deity`, `pv`, `size`) ne changent
  pas, aucun JS n'est impacté.
- Les bonus conditionnels (héritage, dons, objets magiques) s'affichent en
  LECTURE SEULE : une astérisque dorée à côté de la valeur concernée (ex.
  sauvegarde de l'onglet Combat) ouvre une popup explicative avec les actions
  cliquables ; le jet affiché reste le jet BRUT, le bonus ne s'applique que
  contre des tentatives précises (le MJ l'applique) — décision utilisateur
  (Round 88). Carte écrite à la main `COMBAT.CONDITIONAL_BONUSES`
  (multi-sources : `legacy` câblé, `feat`/`stuff` à venir), popup catégorie
  `save_bonus`.
- Les variables, événements et clés de données sont en anglais, mots collés
  sans underscore superflu : `event__level_up__toggle_skill` (pas
  `event__level_up__toggle_skill`), `save__fortitude` (pas `save__vigueur`),
  `skill__acrobatics` (pas `skill__acrobaties`). Le français est la langue des
  libellés affichés (`label`), jamais des identifiants.
- Le renommage des clés françaises déjà en place est un chantier à part : à
  faire d'une traite, clé par clé, données + code + tests, jamais au fil de
  l'eau. Les slots de maîtrise sont passés en anglais (Round 17) ; les
  ability keys des capacités restent françaises (dérivées des libellés
  scrapés, cf. `getAbilityKey`).

## Chantier en cours : passage de niveau, maîtrises, zone jets/compétences (non commité)

### Domaine levelup (`sheet/js/levelup/`)

Le domaine porte TOUTE la progression de l'onglet "Progression" (fusions
Rounds 5-7, Round 30) : la source
de vérité (`1-levels-history.js` + `2-level-history.js` : `LevelsHistory` + `LevelHistory`, l'entrée
possède `enabled` ET ses lignes de capacités — la validation vit sur la
phase de la ligne, Round 10), les dons d'ascendance par palier
(`6-ancestry-history.js` + `7-ancestry-level-history.js` :
`CHARACTER.AncestryHistory` + `CHARACTER.AncestryLevelHistory`, Round 30),
les dons d'archétype (`8-` + `9-`), les grants de l'historique
(`10-historic-history.js` + `11-historic-level-history.js` :
`CHARACTER.HistoricHistory` + `CHARACTER.HistoricLevelHistory`, Round 108 —
une entrée "1" tant qu'un historique est posé, compétences qualifiées
pré-validées + ligne don `skill_feat`),
le vieux
mécanisme de choix par origine (`4-level-history-skills.js`, à unifier avec les
lignes un jour), et le warning global de la fenêtre.

À l'initialisation, les QUATRE histories sont synchronisées par un unique
passage final (`CHARACTER.Current.updateData` override, flag
`param__level_up__final_load`) : ordre des champs du save indifférent
(Firestore, Rounds 104-105) — le staging `level_skill` de chaque entrée
n'est consommé que par ce passage.

- `CHARACTER.LevelUpSkillBasic` (`3-level-up-skill-basic.js`) — un objet par
  capacité débloquée (uuid `"<niveau>__<slot>"`) : rend sa propre ligne
  avec un interrupteur on/off **sans texte** (`.level-up-row-toggle`) — le
  contrôle de validation s'appelle `_computeHtmlValidation`, la classe de
  choix le remplace par son sélecteur —, possède SON compteur WARNINGS, branché sur la fenêtre
  au rendu. **La ligne est sans état ni référence** (Round 8) : elle ne
  stocke ni `is_active`, ni son entrée, **ni `class_name`** (l'entrée
  porte la classe) — la dépendance passe en paramètre au moment du besoin :
  `computeHtml( class_name )` au rendu (l'entrée passe SA classe),
  `getMasteriesUpgrades( class_name )` à masteries. La PHASE porte l'état
  validé
  (Round 9 : phases de domaine `LEVELUP.PHASE.SELECTED/RUNNING`, mixin
  `GS.OBJECT.PhaseInterface` de la lib — pas les constantes
  `GS.OBJECT.CONST.PHASE` : SLEEPING porte `cursor: not-allowed` + enfants
  en `pointer-events: none`, RUNNING un fond bleu, styles utilitaires
  globaux (`_utilities.css`) qui contredisent une ligne cliquable en
  attente ; une valeur de phase est un contrat de style
  de la lib — le fork applicatif `phase.js` a été supprimé au Round 9, la
  machine vit dans la lib et son callback part au tick suivant,
  `CALLBACK_PHASE_TIMEOUT = 0`)
  : `setIsActive( to_set )` → `setPhaseOrPhase`, la phase est branchée sur
  le DOM de la ligne (`setPhaseDomElement` → `data-current-phase`, le CSS
  key dessus : fond de ligne doré, interrupteur doré + bouton coulissant,
  plus de classes `--active/--pending`), et `callbackForPhase` met à jour
  le compteur warnings. Plus de re-render au
  toggle : le DOM suit la phase en place. Construction par `updateData` +\n  `setData` par clé (`\"level_skill\"` (la carte entière du load) → `setIsActive` sur SON slot, consommé à la volée).
  API : `getUUID`, `setUUID`, `getSlotKey`, `setIsActive`, `isActive`,
  `getDataToSave` (ce que l'entrée sauvegarde : la phase pour une ligne
  simple), `getMasteriesUpgrades`, `getSourceLabel`.
- `CHARACTER.LevelUpSkillWithSelect` (`3-level-up-skill-with-select.js`) — la ligne
  des capacités ouvrant un choix (Round 11) : hérite de `LevelUpSkillBasic`,
  même uuid, même phase, mais la valeur choisie dans le sélecteur EST la
  validation — `setSelectedValue( to_set )` dérive la phase (`SELECTED`
  quand une valeur est posée, retour à `RUNNING` sur l'option vide), le
  sélecteur `.level-up-row-select` (option vide + entrées de
  `CLASSES.CHOICES`, valeur = nom de l'entrée) remplace l'interrupteur via
  `_computeHtmlValidation`, et `getDataToSave()` retourne l'entrée
  choisie (le save `level_skill` vaut donc le nom du choix pour ces
  lignes). Routage : `event__level_up__select_choice`
  (`param__level_up_skill__uuid` + `param__choice_value`), même plat que
  `toggle_skill` (fenêtre → personnage → historique → entrée → ligne).
  Construction : l'entrée choisit la classe par ligne dans `buildSkills`
  (`CLASSES.getChoices( class_name, ability_key )`), la valeur sauvegardée
  arrive par `"level_skill"` (la carte entière, la ligne pique son slot :
  valeur choisie ou rien).
- `CHARACTER.LevelHistory` (`2-level-history.js`, entrée) — la source de
  vérité DU niveau ET de sa vue (Round 7 : les blocs et conteneurs de classe
  ont disparu, l'entrée EST le conteneur de ses lignes, `OBJECT.InterfaceContainerHtml`)
  : identité `level_name` (`getUUID()` dérivé : le champ porte son nom
  métier, jamais un `uuid` générique), `enabled`, `buildSkills(
  class_level_number )` idempotent construit ses
  lignes (une par capacité du niveau de classe), `computeHtml()` rend SA
  section (`.level-up-block` avec `data-level-name`/`data-level-number`,
  titre, interrupteur Actif/Désactivé — ancre des scénarios ; la couche
  désactivation cache les lignes, elles restent vivantes), et
  `setLinesCountersParent( window )` branche les compteurs de ses lignes.
  Routage d'entrée : `toggle_skill` — le porteur de l'uuid inverse SA phase
  (`setIsActive( !isActive() )`, Round 10 : la phase de la ligne est la
  donnée), `select_choice` — le porteur stocke la valeur choisie
  (`setSelectedValue`, Round 11), `remove_level` pousse 0 au compteur de
  CHAQUE ligne AVANT que le personnage retire l'entrée (pas de clé fantôme),
  `get__rank_contributions` — l'entrée active pose `param__class_name` et
  re-broadcast à ses lignes, la ligne validée pousse ses upgrades dans le
  plat (Round 15), `sync__additional_skills` — l'entrée aligne ses lignes
  "Compétence supplémentaire" sur N + mod INT (Round 19 : ajout des
  manquantes en consommant le staging `level_skill`, retrait des surplus
  avec compteur à 0 avant retrait — le staging n'est plus consommé par
  `buildSkills`). Piège : `class_level_number` n'était posé sur l'entrée que
  par le chargement (`setData` du conteneur) — les entrées créées au fil du
  jeu ne l'avaient jamais en champ, donc `buildSkills` de l'entrée stocke
  l'ordinal qu'elle reçoit, toutes les voies de création l'alignent.
- `CHARACTER.LevelsHistory` (`1-levels-history.js`, conteneur) — diffuse les
  événements aux entrées (le parent `OBJECT.InterfaceContainer` broadcast,
  son `doActionAfter` ne les avalait pas avant le Round 6) et porte
  `buildSkills()` : construit les lignes de toute entrée qui en manque pour
  la prise de niveau et l'ajout de classe par popup
  (`event__form__element_changed` → `addClassFromEdition`) — le chargement
  construit dans le case `level_skill` de chaque entrée. Son `updateData`
  pose le `class_level_number` (ordinal de la classe, connaissance du
  conteneur) sur chaque entrée AVANT son `updateData` : l'entrée en a
  besoin pour reconstruire ses lignes en chargeant son `level_skill`.
  Plus de `buildLevel` ni de `removeLevel`.
- `CHARACTER.LevelUpWindow` (`character_windows/levelup_window.js`) — porte
  le contenu de l'ancien onglet Caractéristiques EN TÊTE (le bloc vit sur
  un conteneur `div.characteristic-container` construit UNE fois dans
  `computeHtmlWithData`, il survit aux vidages de la cible : la fenêtre
  vide et re-appende le bloc vivant), puis une BARRE de progression
  `.level-up-class-bar` (`.level-up-class-bar` porte la ligne PV
  `.level-up-life-total` — popup santé au clic — ET le sélecteur de
  classe `.level-up-class-selector`), puis une section par entrée
  de l'historique (`entry.setLinesCountersParent( this )` puis
  `entry.computeHtml()`). L'entête récap et le label warning global ont
  disparu (supprimés, Round 78) : les badges portent seuls la somme. Sur
  les gestes de validation la fenêtre re-dispatch au personnage, le badge
  de l'onglet se met à jour par la chaîne de compteurs.
- Chaîne de compteurs : ligne → fenêtre (badge d'onglet), branchée par
  `setLinesCountersParent( window )` sur chaque entrée au rendu de la
  fenêtre — PLUS les warnings des caractéristiques (`characteristics.
  setCountersParent( window )` dans `computeHtmlWithData`) : le badge
  de l'onglet vaut la SOMME des compteurs du contenu (décision
  utilisateur, Round 78), les choix de bonus non posés s'y voient. Le
  branchement ne PEUT pas se faire au `add` des lignes :
  elles se posent toujours avant que leur entrée ne connaisse la fenêtre
  (load, prise de niveau, ajout de classe — l'entrée est vierge à chaque
  fois), un `add` redéfini ne se déclencherait jamais. Plus aucun
  `setCounterValue` manuel côté fenêtre.
  Les lignes meurent avec leur entrée : `remove_level` route à l'entrée
  qui pousse 0 à CHAQUE ligne AVANT le retrait, pas de clé fantôme, et plus
  aucun `resetCounterByType` de purge (les lignes ne sont jamais reconstruites).
- Plat des événements : fenêtre → `CONTROLLER.Character.current_character.doActionAfter(...)`
  → personnage → historique → entrée → ligne. Jamais d'appel métier
  direct fenêtre → domaine.
- **Seules les capacités validées** (`line.isActive()` — la phase de la
  ligne, lue par masteries) alimentent les calculs
  finaux du personnage (maîtrises aujourd'hui, dons/compétences ensuite).

### Zone jets + compétences de l'onglet Général (`general_window.js`)

- Une seule zone de grille `jets` (class partagée `jets-grid`,
  `align-self: start`) qui ne couvre PLUS QU'UNE colonne de la grille
  (col 2, 2fr — décision utilisateur : l'ancienne seconde colonne,
  1.25fr, reste VIDE, cellule « . » des lignes 4+, pour le moment). Contenu EN FORMAT COMPACT — décision utilisateur :
  en-tête `Bonus | Rang`, ligne `Perception / Initiative`, séparateur
  titré `Jets de sauvegarde`, les 3 sauvegardes, séparateur `Compétences`,
  les 17 compétences (SKILLS.LIST, triées par libellé, nom seul). Chaque
  ligne ne porte que libellé + bonus + rang (3 colonnes) ; la valeur du
  jet s'affiche AVEC un "+" devant au Général (le moins reste seul au
  besoin), le titre de la colonne est « Bonus ». Pas de titre de zone,
  pas de gras ni majuscules.
- Le TABLEAU COMPLET (libellé | Jet | Rang | Mod | Niv | Bonus) vit dans
  l'onglet Progression, après la barre de classe (`.level-up-jets-table`,
  `_buildJetsTable` de `levelup_window.js`). Les deux onglets rendent les
  MÊMES blocs partagés `CHARACTER.GeneralWindow.computeSavesBlock( dom,
  perso, with_details )` (en-tête + Perception + 3 sauvegardes) et
  `computeSkillsBlock( dom, perso, with_details )` (séparateur + 17
  compétences + qualifiées), lignes construites par `_addJetRow` :
  `with_details = false` au Général (pas de cellules Mod/Niv/Bonus),
  `true` en Progression.
- Colonne `Bonus` (Progression seule) : bonus conditionnel d'un objet, sort
  ou autre, saisi dans l'onglet Ajustements (kind `skill_bonus`, valeur
  assemblée « <compétence> — +<N> », explication = source). Lecture seule :
  la cellule affiche la somme par slot (`Adjustments.getBonusBySlot`, classe
  `has-bonus` + infobulle des sources), le jet affiché reste le jet BRUT
  (décision Round 88). Aujourd'hui seul les compétences sont saisissables
  (les bonus de sauvegardes restent le chantier `COMBAT.CONDITIONAL_BONUSES`).
- Chaque ligne : valeur du jet en premier, badge de rang à l'initiale
  (rang I + bonus 0 si non maîtrisée pour les compétences, "?" si inconnu
  pour les saves), modificateur, niveau, bonus (Progression seule). Jet
  complet PF2 = niveau + modificateur de caractéristique + bonus de rang
  (`MASTERY.LIST[*].bonus`), calcul domaine dans
  `CHARACTER.Masteries.getRollModifier( { slot, characteristic } )`.
- Clic : ligne de jet → popup maîtrises (`event__show_information__masteries`),
  ligne de compétence → popup des actions
  (`event__show_information__skill_actions` + `param__skill`).
- Rafraîchissement : `computeHtmlWithData` au chargement, puis recalcul à
  l'activation de l'onglet (`click_on__window_navigation__done` avec le nom de
  la fenêtre) — PAS sur les événements de prise de niveau : la fenêtre Générale
  est traitée AVANT le LevelUpWindow dans le groupe, elle lirait un personnage
  pas encore mis à jour.

### Actions de compétences (`sheet/js/object/constant_skill_actions.js`)

- `OBJECT.SKILL_ACTIONS` — données scrapées de grimoire-vf.fr (une entrée par
  compétence, clé = `CLASSES.getAbilityKey` du libellé `SKILLS.LIST`) :
  description, actions propres (rang requis I/Q/E/M/L, coût, traits,
  prérequis, conditions, résultats, exemples de tâches) et actions générales
  utilisables avec la compétence. **Fichier généré : ne pas éditer à la main,
  re-scrap au besoin.** Le `_contant.js` (typo) des autres data n'est PAS
  chargé : la convention vivante est `constant_*.js` déclaré dans index.html
  et tests.html.
- Clic sur une ligne de compétence du Général → `event__show_information__skill_actions`
  avec `param__skill` → `PopupRenderers` reconstruit la popup (état dynamique)
  via `CHARACTER.Masteries.getSkillActionsInformationData()` : chaque action
  porte son rang requis et `usable` (rang du personnage ≥ rang requis).
- `OBJECT.SkillActionsPopupRenderer` (catégorie `skill-actions`) : une action
  utilisable est pleine, une verrouillée porte la classe `locked` (opacité
  0.55) et le hint "Rang X requis".

### Domaine mastery (`sheet/js/mastery/`)

- `MASTERY.ORDER` + `getHigherRank` — l'agrégation prend le MEILLEUR rang
  (I < Q < E < M < L), jamais de cumul. `MASTERY.SLOT_KEYWORDS` mappe les
  descriptions du bloc `mastery` des classes vers des slots normalisés
  anglais (`save__fortitude`, `attack__simple_weapons`, `spell_attack`,
  `skill__<clé anglaise>`...). `MASTERY.getSkillKey( label )` résout la clé
  anglaise via `SKILLS.LIST` (singulier contre les divergences de scrape,
  "Représentations" → `performance`), fallback `getAbilityKey`.
- `MASTERY.SAVES` — les 4 lignes de la zone jets : `perception` (libellé
  "Perception / Initiative", SAG) puis les 3 sauvegardes, chacune avec sa
  caractéristique. `MASTERY.getSkillSlot( label )` → `"skill__" + getSkillKey`.
- `CHARACTER.Masteries` (`masteries.js`) — sur le personnage, **état dérivé non
  sauvegardé**, calculé à la demande, **sans héritage d'interface** (il ne rend
  jamais de HTML). `getRankContributions()` collecte par événement
  (`event__get__rank_contributions`, plat `param__rank_contributions`) : le
  plat part au personnage, qui route à ses domaines — les objets restent des
  boîtes noires. Chaque
  classe posée pousse son bloc `mastery` initial (source `"<classe> — maîtrises
  initiales"`), chaque ligne validée du passage de niveau pousse ses upgrades
  (source `"<capacité> (niveau N)"` — l'entrée pose `param__class_name` et
  broadcast à ses lignes, une entrée désactivée ne participe pas).
  `getDataBySlot()` garde par slot les
  sources qui portent le rang final : la popup maîtrises les affiche sous
  chaque ligne (`.class-mastery-sources`).
- `getRollModifier( { slot, characteristic } )` — jet complet PF2 utilisé par
  la zone jets ET les compétences (rang inconnu → bonus 0).
- `CLASSES.MASTERY_UPGRADES` (`constant_class_choices.js`) — carte écrite à la
  main (validée par l'utilisateur) : capacité → `[{ slot, rank }]`, pour les
  16 classes. Accesseur `CLASSES.getMasteriesUpgrade`.
- `CLASSES.getAbilityKey` / `resolveAbilityKey` / `getSingularAbilityKey` /
  `ABILITY_ALIASES` — résolution libellé de `capacity_by_level` → clé `abilities`
  (pluriels français, "-aux"→"-al", renommages scrapés : "incantation arcanique"
  → `incantation_de_magicien`, etc.).
- Le "?" de la ligne "maîtrises initiales" émet `event__show_information__masteries`
  → popup catégorie `masteries` (`MasteriesPopupRenderer`) montrant les rangs
  **courants agrégés du personnage** avec leurs sources. Cette popup est
  reconstruite à chaque ouverture (pas de cache `_openPopup`, c'est un état
  dynamique).

### Popups (`sheet/js/object/popup.js` + `popup_renders.js`)

- Tout popup d'information passe par `OBJECT.PopupRenderer` : l'overlay
  referme la popup au clic sur son fond uniquement (`event.target === this`),
  un clic dans la zone de contenu ne remonte pas (le bus stoppe la propagation
  des handlers enfants).
- Catégories : `masteries`, `skill-actions`, `class-feature`, `feat`, `item`,
  `action`, défaut. `PopupRenderers` (`popups.js`) construit les données et
  reconstruit à chaque ouverture les popups à état dynamique (maîtrises,
  actions de compétence).

### Pièges découverts (ne pas réapprendre)

- `REMOTE.Save.whenAuth()` doit se résoudre quand l'état d'auth est DÉJÀ
  connu (même `null`) : sur une feuille vide (pas de `?id=`), `_ensure`
  n'est lancé qu'au premier 💾, donc `onAuthStateChanged` a déjà tiré
  avant le premier `whenAuth()` — sans le flag `auth_known`, le listener
  poussé n'est jamais rappelé, la promesse de `push()` ne résout jamais et
  la sauvegarde reste bloquée sans aucun retour visuel (bug github.io,
  2026-12-03 ; verrouillé par le test whenAuth de scenario_save_firestore,
  contrôle négatif : timeout sans le fix).
- Les compteurs des lignes levelup ne peuvent PAS être branchés à leur
  `add` : les lignes ne se posent que dans `buildSkills`, qui ne tourne
  que pour une entrée vierge — donc toujours avant que la fenêtre ne se soit
  présentée à l'entrée. Le branchement vit au rendu de la fenêtre
  (`setLinesCountersParent`), point final (tentative retirée après
  vérification des flux).
- `SERVICE.CLASS.addPrototype` ne copie que les méthodes PROPRES du prototype
  parent, et seulement si l'enfant ne les a pas déjà. En pratique : **tout enfant
  de conteneur doit définir son propre `getUUID`** (cf. `Characteristics`,
  `LevelsHistory`, `LevelsUpSkills`, `LevelUpSkills`, `LevelUpSkillsClass`,
  `LevelUpSkillBasic`).
- Les compteurs poussent vers les parents sous leur uuid : un enfant disparu
  laisse une clé fantôme dans le mapping du parent → reset du parent quand les
  enfants sont reconstruits.
- Les libellés de `capacity_by_level` et les clés `abilities` divergent parfois
  (scraping) : passer par `CLASSES.resolveAbilityKey`, jamais par accès direct.
- `SKILLS.LIST[*].characteristic` pointait `CHARACTERISTICS.X.name` (propriété
  inexistante → `undefined`) : corrigé en `.key`. Toujours vérifier qu'une clé
  de données morte n'est pas déjà consommée ailleurs avant d'y toucher.
- Les fichiers `object/*_contant.js` (typo) ne sont PAS chargés par index.html :
  la convention vivante est `constant_*.js` + balise `<script>` dans index.html
  ET tests.html.
- grimoire-vf.fr bloque le connecteur web : le scrap passe par curl en local
  (UA navigateur). Les données générées ne s'éditent jamais à la main.
- Fenêtre Générale traitée AVANT le LevelUpWindow dans le groupe : tout
  rafraîchissement déclenché par les événements du passage de niveau y lirait
  un personnage périmé — recalcul à l'activation de l'onglet à la place.
- Les cellules des lignes jets/compétences s'alignent par largeurs fractionnaires
  partagées (`grid-template-columns` identique header + lignes), jamais `auto`
  (chaque ligne se dimensionnerait sur son propre contenu).

Effets activables (domaine `sheet/js/effect/`, namespace `EFFECT`, 2026-12-04) :
les effets se créent dans l'onglet Ajustements (section « Effets activables » :
formulaire nom + lignes Champ/Valeur/Précision en colonnes, Valider pose
`event__effect__add` au personnage — aucune valeur ne voyage inline) et se
retrouvent dans une section de l'onglet Combat SANS titre de zone. Domaine :
`CHARACTER.Effect` (name, mods `[{field, value, note}]`, phase ACTIVE/INACTIVE
= SELECTED/RUNNING — l'interrupteur est le `.level-up-row-toggle` de la
Progression, scopé `.adjustments-window`/`.combat-window` dans
`sheet_effect.css`) + `CHARACTER.Effects` (enfant du personnage, save clé
`effects`, `getActiveBonusByField` somme les effets ACTIFS avec leurs sources).
Champs cibles = uniquement ceux que Combat affiche (`EFFECT.FIELDS` : CA,
Vitesse, PV max, Initiative, les 3 sauvegardes ; étendre = une entrée + un
consommateur). Affichage Combat : la valeur modifiée est affichée avec un
marqueur doré `(+4)` dont l'infobulle cite chaque source (« Posture de la
montagne : +4 ») — décision utilisateur (contraire à la convention bonus
conditionnels Round 88, qui garde le jet brut) ; la CA cite aussi les effets
dans sa popup de sources. `computeTotalLife` ajoute le bonus `pv_max` des
effets actifs (recalculé au passage final de `updateData`, ordre Firestore
indifférent). Décisions utilisateur 2026-12-04 (retours sur le POC) :
(1) la création laisse l'effet INACTIF — l'activation se fait par le toggle,
dans Ajustements comme dans Combat ; (2) les valeurs acceptent les décimales
(« 1,5 m ») — `EFFECT.parseSigned` parse les flottants (virgule ou point),
`EFFECT.formatNumber` affiche avec une virgule, Combat enveloppe ses sommes
dans `formatNumber` ; (3) les saisies du formulaire et de la popup portent la
classe standard `.adjustments-add-input` comme le reste de la page (plus de
fond papier clair dédié), champs laissés vides sans placeholder ; (4) la
roue crantée ⚙ de l'entrée d'Ajustements (classe `.effect-edit`, pas dans
Combat) ouvre `CHARACTER.EffectEditPopup` sur le slot `edition_popup` :
nom en lecture seule (l'uuid en dérive), lignes Champ/Valeur/Précision
éditables pré-remplies, Valider pose `event__effect__edit` (re-rend la liste
d'Ajustements via `resetHtml()` + `computeHtml(true)`), Retirer pose
`event__effect__remove`, Quitter ferme sans rien changer ; (5) les chips
`.effect-mod-chip` n'ont plus de fond (`background: none`). Scénario
`scenario_effets.js` (après `scenario_niveaux_multiple`, avant
`scenario_reset`). Run headless : 311 OK / 0 ECHEC ×2.

Primes d'attribut des paliers — colonnes Niv5/10/15/20 actives + règle
alternative (2026-12-04) : les 4 colonnes NivX de la grille de la
Progression portent désormais une cellule `+`/− par caractéristique
(`OBJECT.ConfigurableValue` `level5_bonus`…`level20_bonus` sur chaque
`CHARACTERISTICS.Characteristic`, mêmes mécanismes que la colonne Niv1 :
pool `CHARACTERISTICS.Bonuses` par bloc sur le conteneur, choix listés =
les 6 caractéristiques, une pose par cellule et par bloc — garde
SETTINGS_EDITED, donc le « + » posé au niveau 2 ne se rallume pas aux
niveaux 3, 4, 5). Jetons d'un bloc = `CHARACTERISTICS.getBlockBoostCount(
rule, bloc, niveau)` : standard → 4 au palier (5/10/15/20), variante → 1
par niveau du bloc (2,3,4,5 / 7,8,9,10 … ; `getBoostBlockLevel` =
ceil(niv/5)*5, les niveaux 2-4 vivent dans la colonne Niv5). La règle vit
sur le personnage (`boost_rule`, save, case à cocher
`.level-up-boost-rule-checkbox` dans la barre de classe de la Progression,
`event__level_up__select_boost_rule` routé liste fenêtres → la fenêtre
forward au personnage, PAS de broadcast retour sinon boucle). Distribution
des pools par `event__sync_level_boosts` (conteneur characteristics) :
appelée au passage final de `updateData` (APRÈS `event__replay_saved_bonuses`,
le restant est recalculé de zéro = max(0, jetons − cellules EDITED)), à
`take_level`/`remove_level` et `event__form__element_changed`. Compteurs
de jetons restants sur les en-têtes NivX comme Niv1 (badge d'attente).
Les lignes 💪 `attribute_boost` des niveaux 5/10/15/20 (données de classe)
restent des validations de classe indépendantes. Scénario
`scenario_boosts_alternatifs.js` (après `scenario_caracteristiques_progression`).
Run headless : 316 OK / 0 ECHEC ×2.

### Scénarios de test (chaîne séquentielle, ordre = ordre des balises)

La chaîne du levelup court EN DERNIER dans tests.html : le run se termine
sur son état final (Magicien niveau 10 TOTALEMENT configuré, rechargé
depuis le save JSON — `scenario_save_complet.js` court en tout dernier),
l'utilisateur reprend la feuille à cet état pour vérifier l'affichage
rechargé et tester la frontière à la main. Les suites indépendantes
(page_vide, onglets, ascendance, ajustements, caracteristiques,
caracteristiques_classe, classe_prime, classe_entree, archetype,
save_fichier, stuffs) courent avant : chacune se RESET elle-même.
PIÈGE découvert au Round 45 : classe → multiclasse → niveaux →
niveaux_multiple forment une SOUS-CHAÎNE SANS RESET — scenario_classe
hérite de l'Elfe laissé par la suite précédente (multiclasse, devenu le
verrou « classe unique » au Round 81, porte littéralement
« Pre-condition : fin du scenario CLASSE, race Elfe posée »),
scenario_niveaux hérite de la même feuille à UNE classe : une suite qui
RESET entre ajustements et classe casse TOUTES leurs pré-conditions
(entrées de classe non rendues, onglet Progression resté désactivé —
Round 39 : Progression est gated par l'ASCENDANCE, pas par la classe).
Une suite qui se reset se place soit avant ajustements, soit après la
sous-chaîne.

Les scénarios s'enchaînent sur le même personnage, chacun repart de l'état
laissé par le précédent (fin de `scenario_levelup_magicien` : Elfe + Magicien
niveau 5, "expertise en réflexes" validée) :

1. `scenario_levelup_magicien.js` — interrupteurs, counters, maîtrise Réflexes
   gated par validation, persistance au take, puis save → load : la graine du
   save restaure les validations (reset la feuille lui-même).
2. `scenario_sauvegardes.js` — zone jets niveau 1 : colonnes, ordre
   Jet|Rang|Mod|Niv, initiales, alignement, infobulles desktop, clic →
   popup maîtrises ; puis niveau 5 : recalculs.
3. `scenario_competences.js` — bloc compétences : 17 lignes triées, rangs
   (Arcanes Q, autres I), jets croisés domaine, clic → popup actions.
4. `scenario_actions_competences.js` — popup actions : rang I utilisable vs
   rang Q verrouillé (classe `locked`, opacité 0.55, hint), résultats,
   exemples de tâches, actions générales.
5. `scenario_fermeture_popup.js` — clic dans la zone → ouverte, clic sur le
   fond de l'overlay → refermée (maîtrises + actions).
6. `scenario_ameliorations_competence.js` — la ligne "Amélioration de
   compétence" de l'entrée 3 rend son sélecteur (vide + 17 compétences) ;
   choisir "Arcanes" valide la ligne, Arcanes passe Q → E, la zone jets du
   Général affiche badge E + jet complet croisé avec le domaine, la source
   de l'augmentation apparaît dans les sources du slot ; save → load
   restaure le choix et le rang E.
7. `scenario_competences_supplementaires.js` — le bloc du niveau 1 rend ses
   lignes "Compétence supplémentaire" (2 + mod INT), en attente (le
   personnage est reconstruit par scenario_sauvegardes : RESET, Elfe,
   Magicien) ; choisir "Diplomatie" la valide (rang Q, source citée), la
   vider la dévalide (rang perdu), la re-choisir la re-valide ; jets Général
   badge Q ; save → load restaure le choix et le compte de lignes.
8. `scenario_dons_ascendance.js` — sections d'ascendance intercalées :
   séquence exacte Elfe 1, Magicien 1..4, Elfe 5, Magicien 5 (titre,
   ligne "Don ancestral" en attente, options = dons d'Elfe du palier,
   "?" par option) ; choisir un don sur Elfe 1 valide la ligne et
   décrémente le compteur, le "?" d'une option ouvre la popup feat
   catégorie race ; save → load restaure le don et le false du palier 5.
9. `scenario_pv_ascendance.js` — le total PV vaut les PV de départ de
   l'ascendance (une fois) + la somme des niveaux.
10. `scenario_langues_supplementaires.js` — mod INT +2 (bonus forcés
   auto-posés) → 2 lignes "Langue supplémentaire" sur Elfe 1 (options =
   langues d'Elfe, sans "?") ; choix draconique validé, la 2e ligne ne le
   propose plus ; ascendance Nain → mod +1, 1 ligne, options Nain, section
   "Nain 1", choix conservé ; retour Elfe → la 2e ligne revient sans
   doublon ; save → load restaure le choix et le compte.
11. `scenario_levelup_niveau10.js` — parcours structurel (le test des choix
   jusqu'au niveau 10 appartient à l'utilisateur, règle de travail) : cinq
   prises → niveau 10, entrées 6-10 rendues, validations du niveau 3
   conservées aux rebuilds ; save → load restaure les dix entrées et le rang
   expert d'Arcanes.
12. `scenario_save_complet.js` — fin de run EN DERNIER (demande utilisateur :
   vérifier le load JSON sur un personnage complet) : toutes les lignes en
   attente se valident par les gestes réels (interrupteur, première option
   du sélecteur, re-requête à chaque itération car les options bougent via
   `sync_lines`), puis le save part au format JSON (`getSaveFileContent`,
   loggué en console pour l'utilisateur), la page est RESETee et RECHARGEE
   depuis ce JSON (injection script + `init( uuid )`) : dix entrées, zéro
   ligne en attente au DOM, école SELECTED, Réflexes experte, re-save
   deepEqual au JSON d'origine. Le run se termine sur la feuille rechargée.
13. `scenario_equipement_complet.js` — EN DERNIER après save_complet
   (Round 52, demande utilisateur) : pas de RESET, la feuille Magicien 10
   rechargée se couvre d'une dizaine d'objets par gestes réels (deux
   armes dont une équipée, deux armures dont une entreposée avec lieu,
   consommable x3 qui empile, objets autres dont un apostrophe, création
   au nom libre par le filtre), compte attendu calculé par dédup,
   encombrement porté croisé domaine, relecture mémoire, save loggué —
   le run SE TERMINE sur la feuille vivante équipée pour l'utilisateur.
   Les suites qui se resetent se placent donc AVANT cette fin de chaîne.

### État au moment de la pause

- **ÉQUIPEMENT via la BIBLIOTHÈQUE, livré et validé** (run utilisateur OK,
  Rounds 88-89) : le « + » de la barre de l'onglet Équipement bascule sur
  la Bibliothèque, sujet Équipement (`goToStuffsSubject()`) ; le « + »
  de la CARTE pose l'objet au Sac à dos (`event__stuff__add`) et revient
  sur l'onglet Équipement (`goToSheet`). La POPUP d'ajout est SUPPRIMÉE
  (`stuffs/stuff-add-popup.js` effacé — la création au NOM LIBRE hors
  dataset disparaît avec, un filtre sans carte ne pose rien) ;
  emplacement/lieu/commentaire se règlent par la roue crantée (popup
  d'édition). Jauge d'encombrement dans la barre : range lecture seule,
  piste 0 → 2×max (max à mi-piste, moitié droite = surcharge), curseur
  carré, couleurs via `data-bulk-state` ok/over/critical ; le max vit dans
  un compteur `bulk_max` SÉPARÉ (refresh quand seule la Force bouge).
- **Le rapport complet passe chez l'utilisateur Y COMPRIS les badges
  de compteur** (Round 49) : TEST.waitCounterValue remplace les
  lectures à date fixe (règle : TOUTE lecture de badge perdue à date
  fixe se convertit ; un wait fixe ne garantit rien, un onglet en
  arrière-plan throttle les timers, le headless à budget virtuel ne
  voit jamais la course).
- Modèle : TOUTES les lignes à choix du passage de niveau rendent le
  composant SingleSelectFromData (école, thèse, compétences
  supplémentaires, améliorations, dons — le «?» par option réservé aux
  dons) ; les lignes simples restent des interrupteurs sans texte ;
  seules les capacités validées alimentent les calculs (collecte par
  événement, boîtes noires).
- Les dons se choisissent : DON.getAvailableSkillFeats (niveau +
  prérequis parsés) / DON.getAvailableClassFeats (trait de classe) ;
  le «?» ouvre la popup feat par nom (DON.getFeatInformation) ; le
  choix d'un don sur plusieurs lignes peut encore dupliquer le même
  don (à trancher — voir Round 23).
- La chaîne de tests court EN DERNIER dans tests.html : le run se
  termine sur le Magicien niveau 10 TOTALEMENT configuré rechargé
  depuis le save JSON (scenario_save_complet.js en dernier),
  l'utilisateur reprend la feuille à cet état pour vérifier
  l'affichage rechargé.
- Décisions équipement EN ATTENTE : le total d'encombrement ne compte
  que le PORTÉ (équipé + sac à dos) depuis le Round 50, l'entreposé porte
  son total dans sa section ; le commentaire s'édite par la ROUE
  CRANTÉE depuis le Round 52 ; le «nom spécifique» d'un type sans
  dataset reste à trancher (aujourd'hui le nom libre du filtre crée
  l'entrée hors dataset, sans info de type).
- Syntaxe validée par Node sur tous les fichiers touchés ; dernier
  run headless : TOUT OK (Round 87, 163 OK / 0 ECHEC — run utilisateur
  à confirmer). Derniers chantiers livrés : liens d'actions dans les
  popups de dons (Round 85), zone « Dons » du Général (Round 86),
  choix de divinité Progression/Ajustements/case Général (Round 87),
  « ? » de la doctrine du Prêtre (Round 87).
- `constant_class.js`, `constant_gift_*.js` et
  `constant_skill_actions.js` sont des données scrapées : jamais
  d'édition manuelle — les corrections passent par
  `sheet/tools/clean_scraped_text.js` (icônes collées) et les cartes
  écrites à la main (`ABILITY_ALIASES`, `MASTERY_UPGRADES`,
  `CHOICE_MASTERIES`).

## À faire (dans l'ordre logique)

0. VERSION IMPRIMABLE (demande utilisateur 2026-12-01, plan consigné pour
   plus tard — aucun code écrit) : aucun `@media print`/`@page` n'existe ; la
   feuille est une page fixe sombre 1240×1754 (`overflow: hidden`), onglets
   = `.gs-tab-pane` masqués par `.gs-hidden`. Plan prévu : nouveau
   `sheet/css/print.css` chargé en dernier dans `index.html`, tout en
   `@media print` — `@page A4`, palette claire par redéfinition des
   variables `--*`, `.character-content` en `width:100%; height:auto;
   overflow:visible`, tous les onglets affichés (`.gs-tab-pane.gs-hidden
   { display:block !important }`) avec `page-break-before: always` par
   onglet, barre d'onglets/popups/contrôles d'édition masqués,
   `page-break-inside: avoid` sur les blocs ; JS `beforeprint` pour ouvrir
   les `<details>` (journal Argent) ; bouton 🖨 optionnel → `window.print()`.
   Validation : `msedge --headless --print-to-pdf` sur `index.html?id=<perso>`
   (profil dédié), éventuellement outil `sheet/tools/print_check.ps1`.
   Option avancée : fiche compacte 1-2 pages via `print.html?id=` (modèle
   `responsive.html`). Piège : `style.css` en `\r\r\n`, `print.css` neuf en LF.
1. RESPONSIVE — `characteristic-container` en tête de l'onglet Progression :
   FAIT le 2026-12-07 (demande utilisateur : le tableau des stats déborde en
   largeur quand la fenêtre rétrécit). `sheet_characteristic.css`, bloc
   `@media (max-width: 1100px)` : chaque ligne du tableau reste sur UNE
   ligne (flex-wrap: nowrap — un wrap empilait les en-têtes, rejeté par
   l'utilisateur), les 12 colonnes rétrécissent à parts égales
   (`flex: 1 1 0` + `min-width: 0` + `overflow: hidden` — sans min-width:0
   un item flex ne rétrécit pas sous son contenu et la ligne déborde),
   en-têtes et libellé de ligne en ellipsis (display:block + nowrap +
   overflow:hidden + text-overflow:ellipsis : un libellé long ne pousse plus
   la largeur de sa colonne). En-tête et lignes ont le même nombre de
   cellules/mêmes flex donc colonnes alignées, badges de compteurs visibles.
   L'ancien bloc 700px (overflow-x interne) est SUPPRIMÉ : sous 1100px seule
   la PAGE scrolle (règle du scroll unique). Audit `check_responsive.ps1`
   (qui mesure HEADER-GEOM/LINE-GEOM/HEADER-ELLIPSIS) : levelup_sheet
   docOverflow OK à 1440/1024/768/390, 1 seule ligne d'en-têtes, ellipsis
   active ("Historique" tronqué à 768/390), SCROLLCHAIN = PAGE seule.
   PIÈGE : `responsive.html` n'avait plus les scripts `sheet/js/effect/*`
   ni `sheet_effect.css` (ajoutés 2026-12-07, boot cassé sinon).
1. ~~PRIME DE CARACTÉRISTIQUE AU-DELÀ DE 18~~ — fait le 2026-12-09 :
   `computeBonusDelta` (`sheet/js/characteristic/characteristic.js`) teste
   désormais la valeur AVANT pose de la prime (la contribution de la cellule
   courante est retirée du total — cas forced où elle est déjà posée au calcul)
   avec `>= 18` → +1 (18 → 19) ; une pénalité (`param__is_malus`) vaut toujours
   −2, la règle du +1 ne concernant que les primes. L'affichage des cellules
   suit (la valeur posée est rendue telle quelle). Scénario `scenario_boost_18.js`
   (prime à 18 = +1, prime à 10 = +2, malus à 19+ = −2, save/load) ; contrôle
   négatif : sans le fix, les 2 tests passent au rouge.
2. EN ATTENTE DE DÉCISION UTILISATEUR (maquettes proposées, non validées) :
   - **Bonus optionnel sur les actions** : champ bonus (+ type, ex.
     « +1 » « Circonstance ») sur les entrées `action` des Ajustements,
     affiché dans la zone Actions du Général (« Détecter la magie +1
     (circonstance) »). Décisions ouvertes : type en sélecteur ou champ
     libre ; bonus éditable après création comme l'explication ; affichage
     seul, aucun calcul de jet derrière.
   - **Autres `CLASSES.CHOICES` sans uuid** (Oracle `mystere`, Rôdeur
     `specialite_du_chasseur`, Roublard `trafic_de_roublard`, Sorcier
     `patron`...) : pas de « ? » rendu (`_hasChoiceInformation` exige un
     uuid) — à rattacher aux uuid compendium comme la doctrine du Prêtre
     (Round 87) si voulu.
   - **Dons d'archétype** (type `archetype_feat`) absents de la zone Dons
     du Général (Round 86) : pas de popup DON derrière, visibles dans
     Progression seulement.
1. ~~Valider le rapport `tests.html` complet (chaîne de 5 scénarios
   ci-dessus)~~ — fait, run complet validé par l'utilisateur (Rounds 10-11).
2. ~~Aligner `LEVELUP.CHOICE_TYPES` (et donc les slot keys des lignes `*_feat`)
   sur ce que `detectType` renvoie réellement~~ — fait (Round 16 :
   `detectType` renvoie les `*_feat`, les lignes de don portent leur slot key
   positionnel). ~~Restent à écrire les entrées de
   `CLASSES.CHOICES` pour les autres capacités à choix~~ — fait (Round 18 :
   14 classes, entrées extraites des descriptions scrapées — à valider par
   l'utilisateur ; `divinité` du Champion/Prêtre laissée de côté, trop
   grande). Les dons de classe/compétence/général/ancestral restent des
   interrupteurs : leurs choix exigent le navigateur de dons (données à
   venir).
3. Choix de compétences : ~~les améliorations de compétence~~ — fait
   (Round 18 : sélecteur des 17 compétences via `CLASSES.COMMON_CHOICES`, la
   compétence choisie EST la validation, le rang octroyé dérive du rang
   courant + portes de niveau dans `MASTERY.getIncreasedRank`, enchaînement
   dans `Masteries._resolveRankIncreases` ; les upgrades dérivées d'un
   choix passent par `CLASSES.CHOICE_MASTERIES` — seul le style de bretteur
   est écrit, données présentes dans les descriptions). ~~Les
   "compétences supplémentaires" (N + mod INT)~~ — fait (Round 19, décision
   utilisateur : lignes du niveau 1). Restent : les cartes
   choix → compétence des autres classes (lignage, mystère, patron, ordre,
   méthodologie, trafic, divinité) — les compétences ne sont pas dans nos
   données scrapées, à écrire à la main ou re-scrap.
4. Sources maîtrises supplémentaires : race/héritage, dons, objets magiques —
   bloqué sur la donnée : les données race/héritage ne portent que de la
   prose ("qualifié en Diplomatie" dans les descriptions), aucun bloc
   maîtrise structuré. Cartes écrites à la main à prévoir, ou re-scrap
   structuré. Le mécanisme est prêt : le personnage route
   `event__get__rank_contributions` à ses domaines, ajouter race/dons au
   case suffit.
5. ~~Écriture des fichiers de save~~ — restaure (Rounds 18, 43) :
   `CONTROLLER.Character.getSaveFileContent()` est le propriétaire UNIQUE du
   format (`let <uuid> = <json>;`), `save()` logge à la console pour le
   moment (téléchargement Blob commenté, à rebrancher sur
   `getSaveFileContent`), et le round-trip complet est verrouillé par
   `scenario_save_fichier.js`. Reste à re-générer un
   save réel : action du joueur dans son navigateur, fichier à poser dans
   `sheet/save/` + balise `<script>` dans index.html.
6. ~~Renommage anglais des identifiants français (règle ci-dessus)~~ — fait
   pour les slots de maîtrise (Round 17) : `save__fortitude`, `save__reflex`,
   `save__will`, `skill__<clé anglaise>`, `attack__unarmed`,
   `attack__simple_weapons`, `attack__martial_weapons`,
   `attack__advanced_weapons`, `attack__alchemical_bombs`,
   `attack__favored_weapon`, `defense__unarmored`, `defense__light_armor`,
   `defense__medium_armor`, `defense__heavy_armor`, `defense__all_armor`,
   dans `SLOT_KEYWORDS`, `SAVES`, `MASTERY_UPGRADES` + tests. Les ability
   keys des capacités (libellés scrapés) restent françaises tant que le
   fichier généré `constant_skill_actions.js` n'est pas re-scrapé avec des
   clés anglaises.
7. ~~`CHARACTER.Masteries` stocke encore `this.character` depuis son
   constructeur~~ — résolu : toutes les méthodes de `Masteries` prennent le
   personnage en premier paramètre (`getFinalRank( character_object, ... )`),
   le constructeur est `new CHARACTER.Masteries()` sans dépendance, et la
   classe vit hors des `children` du personnage (état dérivé non sauvegardé).
8. ~~Pass de nettoyage gras/majuscules existants (levelup, popups)~~ — fait
   (Round 18 : levelup était déjà propre, 41 lignes retirées des popups ;
   le gras ne survit que sur les valeurs clés — rang, valeur de ligne,
   PV — et le `strong` du contenu scrapé reste du balisage auteur).
9. Renommage des fichiers JS en kebab-case (règle Review code ci-dessous),
   domaine par domaine au fil du nettoyage : levelup est fait (Round 5 y a
   intégré l'historique : `1-levels-history.js`, `2-level-history.js`, `4-level-history-skills.js`),
   restent mastery, character (fenêtres), class, level, characteristic,
   race, gift, historics, legacy, archetype, spell, stuffs, object, service,
   component, controller + `<script>` de index.html et tests.html.
10. PORTER LE POC LOOT-ÉDITION DANS admin.html (POC `C:\dev\poc\loot-edition`
    validé par l'utilisateur le 2026-12-10, « OK ça me plait » — à développer) :
    onglet Loot, section Contenu en lignes de CONDITION `chance 0-100 % |
    objet | quantité (× fixe ou NdF) | bonus (rune)` — l'objet se choisit dans
    une POPUP façon Bibliothèque (recherche par tags posés par Entrée ou « + »,
    retirables par ×, chips de type croisées, nom libre en repli), et chaque
    condition porte un « + OU » de repli en cascade (label « OU », syntaxe
    générée `25% 2d6 Dague (Puissance d'arme +1) / 50% Rapière / Targe`).
    Le parseur produit `sheet/js/loot/constant-loot.js` ne gère qu'un seul
    ` / ` (le repli avalait le reste comme un nom) : y porter la chaîne en
    `fallbacks[]` + le tirage en cascade (`parseLootLine`/`rollParsed` du
    poc.html). Bug POC déjà fixé, à reprendre tel quel : le re-render d'une
    ligne se fait EN PLACE (`replaceChild`, jamais ré-appendé en fin de liste,
    sinon le « + OU » semble agir sur la mauvaise ligne). Fichiers POC :
    `poc.html`, `gen-selftest.js` (`.selftest.html` généré, 51/51 OK en
    headless Edge), `historique.md`, `problems.md`, captures `assets/`.

## Review code

Décisions prises lors des allers-retours de relecture fichier par fichier.
Chaque retour de l'utilisateur devient une règle ci-dessous, en plus des
conventions des skills. Elles s'appliquent à tout le code, y compris les
fichiers déjà relus. Historique : Round 1 = `level-up-skill.js` + domaine
levelup, Round 2 = compteurs et label global de la fenêtre, Round 3 =
`levels-up-skills.js` : modèle incrémental, identité par entrée
d'historique, fin du preserve, Round 4 = domaine mastery (fin du parent
stocké dans `Masteries`) puis graine de save : `updateData` construit
directement, chaque ligne sauvegardée avec son état true/false, Round 5 =
fusion du save : l'entrée d'historique possède `validated_skills`
(comme `enabled`), le conteneur levelup ne sauvegarde plus rien, les
dossiers `character/level_history/` et `levelup/` fusionnent dans
`sheet/js/levelup/` (fichiers en kebab-case), Round 6 = fusion des objets :
le bloc de capacités vit SUR son entrée (`getLevelUpBlock`), le conteneur
`LevelsUpSkills` disparaît, la fenêtre et masteries itèrent l'historique,
Round 7 = fusion complète : bloc et conteneur de classe disparaissent,
l'entrée EST le conteneur de ses lignes et rend sa section (`computeHtml`),
la chaîne de compteurs devient ligne → fenêtre, Round 8 = fin de TOUTE
référence parent : la ligne est sans état ni référence, l'entrée (seul
propriétaire) lui pousse l'état à la construction, au rendu et au toggle,
Round 9 = la ligne porte une PHASE (`LEVELUP.PHASE.SELECTED/RUNNING`, valeurs
de domaine — les constantes de la lib traînent des styles utilitaires
globaux : SLEEPING rend inert, RUNNING peint en bleu)
branchée sur son DOM
(`data-current-phase` + CSS), le compteur warnings vit dans
`callbackForPhase` (plus de re-render ni de classes d'état), fin du fork :
`sheet/js/phase.js` supprimé, la machine de phases est celle de la lib
(`GS.OBJECT.PhaseInterface`), comme `configurable_value` et les popups.
Round 10 = **la phase de la ligne EST la donnée** : `isActive()` lit la
phase SELECTED, le toggle l'inverse (`setIsActive( !isActive() )`), la
carte `validated_skills` de l'entrée disparaît — les valeurs du save ne
font que staging vers `buildSkills` (consommées au build), et
`getDataToSave` dérive `validated_skills` des phases des lignes.
Round 11 = retour du sélecteur de choix, en classe dérivée : la capacité
ouvrant un choix rend `CHARACTER.LevelUpSkillWithSelect`, la valeur choisie
dans le sélecteur EST la validation (elle dérive la phase), le save en
garde le nom au lieu d'un booléen — le contrôle de validation de la ligne
s'appelle `_computeHtmlValidation` (interrupteur pour la ligne simple,
sélecteur pour la ligne à choix).
Round 12 = la clé de save `validated_skills` devient `level_skill`
(format du save, staging du load, scénarios) — la carte dérivée porte
l'état de validation par slot, booléen ou valeur choisie.
Round 13 = la reconstruction des lignes vit DANS le case `level_skill`
de l'entrée : le chargement construit ses lignes immédiatement (`setData`
→ `buildSkills`), plus de staging différéré ni d'appel `buildSkills` du
conteneur au chargement — le conteneur pose le `class_level_number`
(ordinal de la classe, calcul multiclasse) sur l'entrée avant son
`updateData`, `buildSkills()` du conteneur ne sert plus que la prise de
niveau et l'ajout de classe.
Round 14 = relecture du domaine mastery : `CHARACTER.Masteries` ne descend
plus de `OBJECT.InterfaceHtml` (objet de calcul sans rendu), les closures
de `getSkillActionsInformationData` deviennent la méthode privée
`_getSkillActionData`, les commentaires qui répètent le code partent, et
`getSaveModifier` devient `getRollModifier` (le nom ne doit pas évoquer
la sauvegarde du personnage, et la méthode sert aussi bien les
compétences que les sauvegardes).
Round 15 = la collecte des rangs passe par événement : `getSourcesData`
devient `getRankContributions` et ne fouille plus les conteneurs — elle
pose le plat et le passe au PERSONNAGE seul (`doActionAfter`), qui route
à ses domaines : les objets restent des boîtes noires, seule la structure
du personnage connaît ses parties. Chaque objet pousse ses contributions
dans le plat (`param__rank_contributions`) : la classe pousse ses
maîtrises initiales, l'entrée d'historique (active) pose
`param__class_name` et re-broadcast à ses lignes, la ligne validée pousse
ses upgrades.
Round 16 = `detectType` dit la vérité : les types de don deviennent
`general_feat` / `class_feat` / `skill_feat` / `ancestry_feat` (les clés de
`LEVELS.KEYWORDS` suivent, `skill_increase` / `attribute_boost` / `spell` /
`class_feature` ne bougent pas) — `LEVELUP.CHOICE_TYPES` matche enfin : les
lignes de don portent leur slot key positionnel (`<type>_<index>`) et
leurs icônes s'affichent (l'ancien `*_skill` ne matchait jamais `ICONS`).
Les listes mortes `GENERAL_SKILL_LEVELS` / `ATTRIBUTE_BOOST_LEVELS` partent.
Round 17 = slots de maîtrise en anglais, d'une traite : `save__fortitude` /
`save__reflex` / `save__will`, `skill__<clé anglaise>` (résolus par
`MASTERY.getSkillKey` via `SKILLS.LIST`, singulier contre les pluriels
scrapés), `attack__unarmed` / `simple_weapons` / `martial_weapons` /
`advanced_weapons` / `alchemical_bombs` / `favored_weapon`,
`defense__unarmored` / `light_armor` / `medium_armor` / `heavy_armor` /
`all_armor` — dans `SLOT_KEYWORDS`, `SAVES`, `MASTERY_UPGRADES` + scénarios.
Les mots-clés morts `armes_martiales` / `armes_avancees` partent (aucune
description scrapée ne les contient ; "armes de guerre" et "armes évoluées"
sont les termes réels des données). Les ability keys des capacités restent
françaises : le fichier généré `constant_skill_actions.js` y est indexé.
Round 18 = fin des TODOs d'une traite : (a) `CLASSES.CHOICES` écrit pour
14 classes (entrées extraites des descriptions scrapées, à valider par
l'utilisateur) + `CLASSES.COMMON_CHOICES` (`amelioration_de_competence` :
les 17 compétences, dérivées de `SKILLS.LIST`) avec fallback dans
`getChoices` ; (b) l'amélioration de compétence se valide en choisissant SA
compétence — la ligne pousse une contribution d'augmentation
(`getRankIncreaseContribution` : slot + niveau, SANS rang), `Masteries`
enchaîne après la collecte (`_resolveRankIncreases` : rang de base par
slot, puis chaque augmentation trie par niveau et monte d'un pas, portes
E < 7, M < 15, L au-delà) ; (c) `CLASSES.CHOICE_MASTERIES` : les upgrades
d'un choix validé (carte classe → capacité → valeur → slots, seul le style
de bretteur est écrit, données des descriptions) fusionnent dans
`getMasteriesUpgrades` du sélecteur, `MASTERY.getSlotLabel` résout les
labels des slots skills via `SKILLS.LIST` ; (d) save restauré (téléchargement
du fichier `let <uuid> = ...;`) ; (e) pass gras/majuscules des popups ;
(f) nouveau scénario `scenario_ameliorations_competence.js` (chaîne, 6e).
Round 19 = compétences supplémentaires en lignes du niveau 1 (décision
utilisateur) : `CLASSES.getAdditionalSkillsNumber` lit le N de la ligne
"compétences supplémentaires" des blocs mastery ("égal à N plus votre
modificateur d'Intelligence"), l'entrée de niveau 1 de la classe porte une
ligne-sélecteur par choix (`LEVELUP.ADDITIONAL_SKILL_KEY + index`, slot key
positionnel, options = les 17 compétences), le compte = N + mod INT arrive
par le plat : le personnage broadcast `event__level_up__sync_additional_skills`
(avec `param__current_character__object`) au chargement (les
caractéristiques se chargent avant l'historique), à la prise/fin de niveau,
à l'ajout de classe et aux boutons +/− de caractéristique ; l'entrée ajoute
les lignes manquantes (consommant le staging `level_skill`, devenu sa
consommation à lui) et retire les surplus (compteur poussé à 0 AVANT le
retrait, pas de clé fantôme). La ligne validée qualifie sa compétence
choisie (rank Q) via `getMasteriesUpgrades` du sélecteur. Piège découvert
au premier run : `class_level_number` n'était posé qu'au chargement —
`buildSkills` de l'entrée stocke maintenant l'ordinal reçu. Nouveau scénario
`scenario_competences_supplementaires.js` (chaîne, 7e) ; piège de chaîne :
scenario_sauvegardes fait `TEST.RESET.sheet()` et RECONSTRUIT le personnage —
l'état du scénario levelup ne survit pas au reset, scenario_competences
garde "Arcanes seule Qualifiée", les lignes supplémentaires y sont en
attente.
Round 20 = retours UI de l'utilisateur : (a) un dégradé (`--g-*`) ne se
pose JAMAIS sur un `select`/`option` natif — les options ne rendent pas
les gradients (blanc système + texte clair = illisible) : couleurs solides
(`--c-bg-card`, `--c-text`) pour `.level-up-row-select` et ses options ;
(b) une qualification ne se prend pas deux fois : l'entrée connaît ses
lignes supplémentaires, elle leur passe les valeurs prises par leurs
sœurs (2e paramètre de `computeHtml`, `taken_values`), la ligne filtre ses
options (`_buildSelectOptions`) et se rafraîchit en place au choix d'une
sœur (`updateSelectOptions`, appelé par l'entrée depuis le case
`select_choice`) ; les améliorations de compétence, elles, PEUVENT
s'empiler sur la même compétence (rang + rang) : pas de filtre pour elles.
Round 21 = retour UI : le niveau 10 dépassait la feuille (papier fixe
1240×1754, `overflow: hidden`), la 4e compétence supplémentaire restait
cachée — le `overflow-y: auto` de la fenêtre levelup ne pouvait pas agir,
aucune hauteur n'était bornée dans sa chaîne d'ancêtres. Le papier devient
une colonne flex (`.character-content`), la zone de contenu prend la
hauteur restante (`flex: 1; min-height: 0; overflow: hidden`), le panneau
levelup est borné (`height: 100%`) : la fenêtre scrolle enfin sa propre
zone. Maillon manquant du premier essai : les panneaux ne sont pas des
enfants directs de la zone de contenu — ils vivent dans le conteneur de
cibles `.gs-window-targets-V2`, qui doit être borné aussi
(`.characters-sheet-content .gs-window-targets-V2 { height: 100% }`).
DEUXIÈME maillon, trouvé par l'utilisateur : la fenêtre bornée est un flex
column et ses enfants RÉTRÉCISSENT par défaut (`flex-shrink: 1`) — les
blocs se compressaient pour tenir et le `overflow: hidden` du bloc (coupure
des coins arrondis, son rôle légitime) tranchait leurs dernières lignes :
"présentes dans le HTML, pas affichées". Correctif :
`.level-up-window > * { flex-shrink: 0 }` — les blocs gardent leur
hauteur, c'est la fenêtre qui scrolle.
Le scénario niveau 10 asserte la VISIBILITÉ, pas le débordement : le
contenu peut légitimement tenir dans la fenêtre (`scrollHeight ===
`clientHeight` à la fixture — le contenu de niveau 10 tient dans la zone) ;
ce qui est asserté : la dernière ligne du bloc 1 et celle du dernier bloc
occupent une hauteur et tombent dans les bornes de la fenêtre après
`scrollIntoView`. Au passage : `scrollbar-color` passe aux variables.
Round 22 = retour UI : `popup-action-cost` affichait la lettre brute des
données scrapées ("f", "r") — la carte de `_actionCostLabel` parlait
anglais ("free"/"reaction", entrées mortes). Une carte de mappage parle la
langue RÉELLE des données : `"f"` → ⟳ (gratuite), `"r"` → ⟲ (réaction),
`"1"/"2"/"3"` → ◆. Les coûts des actions de compétence restent en mots
français lisibles ("1 action"), pas de mappage.
Round 23 = les dons se choisissent (demande utilisateur) : les lignes de
don (`skill_feat`, `class_feat` — `LEVELUP.FEAT_TYPES`) portent un
sélecteur dès le build (options vides), rempli par le sync — l'événement
`sync_additional_skills` devient `event__level_up__sync_lines` (il porte le
compte des compétences supplémentaires ET les options de dons), re-broadcast
après chaque toggle/select_choice (les rangs bougent). Options par
`DON.getAvailableSkillFeats( ranks_by_label, max_level )` — prérequis
"<rang> en <compétence> ou en <compétence>" parsés
(`DON.isSkillRequirementMet`), les extras non-compétence sont permissifs,
les "Connaissance de X" (Lore) ne matchent pas nos compétences (donc
exclus, honnête) — et `DON.getAvailableClassFeats( class_name, max_level )`
(trait = classe). Les rangs par libellé viennent de
`Masteries.getSkillRanksByLabel`. Verrou structurel dans le parcours
niveau 10 : le bloc 2 porte 2 sélecteurs remplis ; le choix et les
prérequis appartiennent à la vérification manuelle de l'utilisateur.
Le même don peut encore être pris sur deux lignes différentes
(entries 2 et 4 donnent toutes deux un don de compétence) — à trancher.
Round 24 = contamination des textes scrapés (retour utilisateur) : les
classes d'icônes Material du site se sont collées aux mots suivants
("casinoDiplomatie", "crop_freeémanation", "auto_awesomeÀ trois temps",
"casino(floor(@actor.level/2))d6"). Outil durable
`sheet/tools/clean_scraped_text.js` (dry run avec `--dry`), à RELANCER
après chaque re-scrap : retrait des icônes snake_case partout
(`sports_martial_arts`, `sentiment_very_dissatisfied`, `auto_awesome`,
`military_tech`, `crop_free`), des icônes mono-mot uniquement collées au
mot ou à une parenthèse suivante (`casino`, `flare`, `work`, avec frontière
de mot), et du cas collé après un `\n` échappé (le "n" casse la frontière).
Les `<div class="gs-link-information">` des descriptions de classes sont
des liens d'info INTENTIONNELS (stylés par la popup), pas une
contamination. Les formules Foundry (`@actor.level`) restent : elles
portent le sens des dés.
Round 25 = le "?" des dons (demande utilisateur, rectifié au Round 26) :
routage `event__show_information__feat` (params `param__feat_category`
"skill"|"class" + `param__feat_name`) → `DON.getFeatInformation` (accès
par nom dans la liste de la catégorie) → catégorie popup "feat"
(renderer existant : titre, badge de niveau, traits, prérequis,
description).
Round 26 = le "?" vit DANS le sélecteur (rectification utilisateur) :
un `select` natif ne peut pas héberger un bouton par option — les lignes
de don rendent une liste déroulante MAISON (`.level-up-row-dropdown`) :
header (tabindex, `:focus-within` ouvre la liste, ZÉRO état JS — le
choix referme en blurant le header inline), options
(`.level-up-row-dropdown-option`, `data-value`) portant chacune leur "?"
de popup. Les valeurs ne s'embarquent JAMAIS en dur dans le handler
inline : les noms de dons portent des apostrophes — elles passent par
`this.getAttribute('data-value')` (et `this.parentNode` pour le "?").
Le choix émet le même `event__level_up__select_choice` que le sélecteur
natif ; `setSelectedValue` met le DOM à jour en place (`updateHtml` :
texte du header + classe selected des options) ; `setOptions` reconstruit
la liste ou le select selon le type. Les autres lignes à choix (école,
thèse, compétences, améliorations) restent en select natif.
Round 27 = le sélecteur des dons devient un COMPOSANT DE LA LIB (demande
utilisateur — EXCEPTION au périmètre : `COMPONENT.SingleSelectFromData`
vit dans `sheet/js/libs/gs_lib_common_V02_01.js`, déclaré
`var COMPONENT = COMPONENT || {}` + `GS.TOOLS.CLASS.addPrototype`,
hérite `GS.OBJECT.GsObjectHtml` — addParamsForEvents,
getDoActionAfterEvent, la chaîne askHidePopup de la lib). Le composant
possède : header + liste d'options, état ouvert dans le dataset
`data-state-selector` (`toggleState`, `hidePopup` branché au contrat
askHidePopup), `setOptions`/`setSelectedName` (titre + classe selected),
et deux événements configurables : `setToggleEventName` (ouverture du
header) et `setClickEventName` (choix d'une option) + `setInfoEvent`
(le "?" par option). Les valeurs ne s'embarquent JAMAIS en dur dans les
handlers inline — `parseToHTMLParam` de la lib n'échappe pas les
apostrophes et les noms de dons en portent : elles se lisent du
`data-value` de l'option au clic. L'ouverture route par le plat :
`event__level_up__toggle_selector` (fenêtre → personnage → historique →
entrée par uuid → ligne → `select_component.toggleState()`), le choix
reste `event__level_up__select_choice`. Les autres lignes à choix
restent en select natif (à généraliser si l'utilisateur le demande).
Le CSS emprunte au `select-comp.css` de la lib Shinken (demande
utilisateur) : liste fluide (`left/right: 0` + `min-width`), caret en
triangle CSS (span vide peinte par le CSS, plus de caractère), option
sélectionnée teintée + `pointer-events: none` (on ne re-choisit pas
l'option courante), `overflow-x: hidden`, `max-height` 250, z-index 100 —
couleurs via les variables `--*` du thème Pathfinder.
PIÈGE du plat (trouvé au run) : un NOUVEL événement de fenêtre doit etre
ajouté à la liste du CONTRÔLEUR Character
(`character-controller.js` : `windows.doActionAfterContentChildren`) —
fenêtre → personnage → historique → entrée — sinon il tombe dans le vide
du switch du contrôleur. Le scénario couvre maintenant l'ouverture : clic
header → `data-state-selector` à 1 + liste affichée, second clic →
refermée.
Round 28 = retours UI du sélecteur (demande utilisateur) : (a) le header
a une taille minimale conséquente (`min-width: 190px`) et une borne
(`max-width: 260px`), le libellé ellipsé ; (b) le `overflow: hidden` du
`.level-up-block` est RETIRÉ — la liste ouverte du sélecteur y vivait
clippée (position absolue coupée au bord du bloc, liste minuscule) : un
conteneur qui doit laisser sortir un menu ne peut pas clipper ses
enfants. Les coins arrondis du bloc restent (les lignes sont
transparentes, rien ne perce).
Round 29 = uniformisation (demande utilisateur) : TOUTES les lignes à
choix rendent le composant `COMPONENT.SingleSelectFromData` (école
arcanique, thèse, compétences supplémentaires, améliorations, dons) — le
select natif disparaît de la feuille (le "?" par option reste réservé
aux dons, via `setInfoEvent`). Le filtre des valeurs prises vit dans la
ligne (`_getAvailableOptions` : options moins `taken_values`), alimenté
par `computeHtml( class_name, taken_values )` et
`updateSelectOptions( taken_values )`. PIÈGE (encore le plat) : le "?"
des options n'ouvrait rien — `event__show_information__feat` manquait à
la liste popup du CONTRÔLEUR Main : un événement popup se déclare dans
Main (popups), un événement de fenêtre dans Character
(windows.doActionAfterContentChildren) — DEUX listes à penser. Les
scénarios cliquent les options du composant (`.single-select-option
[data-value=...]`, `.click()` — le clic JS fonctionne même liste fermée)
au lieu de `select.value` + dispatch change ; le CSS mort du select
natif est retiré.
Round 30 = onglet "Progression" (demande utilisateur) : l'onglet
"Passage de niveau" devient "Progression", l'entête récap
(`.level-up-header`, "Niveau X (Y actifs)") est SUPPRIMÉ, et le passage
de niveau accueille les dons d'ascendance : un conteneur
`CHARACTER.AncestryHistory` (`6-ancestry-history.js`, enfant du
personnage, save clé `ancestry_history`, uuid "ancestry_history")
maintient une entrée `CHARACTER.AncestryLevelHistory`
(`7-ancestry-level-history.js`, uuid = level_name) par palier
`LEVELUP.ANCESTRY_FEAT_LEVELS` (1, 5, 9, 13, 17) atteint ET ascendance
posée — la sync (`event__level_up__sync_lines`, même plat que les
lignes de classe) ajoute les manquantes, retire les surplus (compteur à
0 AVANT retrait) et rafraîchit les options par
`DON.getAvailableAncestryFeats( race_name, level )` (trait = nom de
l'ascendance, prérequis non parsés — prose variée, tout est proposé).
L'entrée rend SA section (`.level-up-block.ancestry-up-block` +
`data-ancestry-level-name`, titre "<race> <palier>" donc "Elfe 1")
INTERCALÉE au niveau de son palier, AVANT la section de classe du même
niveau (retour utilisateur Round 30 : Elfe 1, Magicien 1..4, Elfe 5,
Magicien 5 — le rendu de la fenêtre fusionne les deux conteneurs par
numéro de niveau, tout palier d'ascendance vit <= au niveau du
personnage donc la dernière section de classe consomme les restantes),
avec SA ligne `LevelUpSkillWithSelect` unique
(slot key `ancestry_feat`, label "Don d'ascendance", "?" par option via
`LEVELUP.FEAT_CATEGORIES[ type ]` → catégorie "race" de
`DON.getFeatInformation`). La valeur chargée s'applique EN PLACE si la
ligne vit déjà (un sync peut précéder le load du save dans l'ordre des
clés : staging perdu sinon). Piège de test : les compteurs warnings
absorbent les lignes d'ascendance en attente (scénario magicien passe à
6/5/6, le warning vert exige le choix du don) et les sélecteurs de
blocs de classe se scindent par `[data-level-name]` (les blocs
d'ascendance portent `data-ancestry-level-name`).
Round 31 = retour UI : la liste du sélecteur (`single-select-list`) dépassait
de son conteneur vers la droite. Cause : ancre `left/right: 0` + `min-width:
260px` — la liste était forcée à 260px depuis le bord GAUCHE d'un conteneur
plus étroit (190-260px selon le libellé du header), et le bloc ne clippe plus
ses enfants depuis le Round 28. Correctif : le `min-width` de la liste est
RETIRÉ — la liste épouse la largeur de son conteneur (bornée par le
min-width/max-width du header), les libellés d'option ellipsent comme ceux
du header. Le `min-width` d'une liste ancrée des deux côtés est une
contradiction : elle ne peut pas être fluide ET garantie plus large que
son ancre.
Round 32 = retour utilisateur : le "?" des dons n'existait que sur les
options de la liste ouverte — impossible de rouvrir la popup du don DÉJÀ
choisi (l'option sélectionnée porte `pointer-events: none`, et le header
n'a pas de lien d'info). Correctif : la ligne de don
(`LevelUpSkillWithSelect`, types `LEVELUP.FEAT_TYPES`) rend un "?" À CÔTÉ
du sélecteur, porté par `info_dom_element` — le nom du don part par
`data-value` lu au clic (`this.getAttribute('data-value')`, jamais embarqué
en dur : les apostrophes), rafraîchi dans `updateHtml`, et le CSS le masque
sans sélection (`[data-value=''] { display: none }` : la data porte l'état,
pas une classe). L'événement est le même `event__show_information__feat`
avec la catégorie de `LEVELUP.FEAT_CATEGORIES[ type ]`. Scénario
dons_ascendance : le "?" masqué sans choix (test 1), affiché + popup du
don sélectionné après le choix (test 2). Frontière : les lignes à choix NON
don (école, thèse, compétences supplémentaires, améliorations) ne portent
pas ce "?" (aucune popup de données derrière). PIÈGE trouvé au run : le
span posé AVANT le `addElementTo` du composant (dernière instruction de
`_computeHtmlValidation`) se retrouvait AVANT le sélecteur dans le DOM —
la pose vit APRÈS l'attache du composant, l'ordre d'appel EST l'ordre du
DOM.

Round 33 = retour utilisateur (inventaire de l'ascendance) : les PV de
départ de l'ascendance (`start_life`) n'étaient affichés que dans le popup
de race, JAMAIS intégrés au total — `computeTotalLife` ne sommait que mod
CON + PV de classe par niveau. Correctif : `start_life` compte UNE fois
quand au moins un niveau est actif (PF2 : niveau 1 = ascendance + classe +
CON). `scenario_niveaux_multiple` recalculé (ses deux totaux absolus
prennent le `start_life` d'Elfe), nouveau scénario chaîne
`scenario_pv_ascendance.js` ([PV ASCENDANCE] : le total = start_life +
somme des niveaux, ni sans start_life ni start_life par niveau).
Round 34 = les langues supplémentaires de l'ascendance (inventaire : le
dernier choix que l'ascendance demande). Compte = mod INT si positif
(+1 pour Humain, `RACES.ADDITIONAL_LANGUAGE_BONUS` écrit à la main — la
phrase scrapée n'est pas parsée), options =
`RACES.getAdditionalLanguages( race_name )` : la liste `language_sup`
scrapée porte la phrase de don collée à la première langue
("... Choisissez parmi Draconique") et des virgules traînantes, le
nettoyage vit dans l'accès (survit au re-scrap) ; Humain n'a PAS de liste
fixe ("toutes les langues courantes") → pool commun =
`RACES.getCommonLanguages` (union des langues de base des ascensions
scrapées) moins les langues de base de l'ascendance. Les lignes vivent sur
l'ENTRÉE D'ASCENDANCE DU NIVEAU 1 ("Elfe 1", mêmes sections que le don) :
`syncLines( race_name, int_modifier )` orchestre (ligne de don + langues au
niveau 1 + staging nullé), `syncAdditionalLanguages` ajoute/retire (compteur
à 0 AVANT retrait) et applique le staging EN PLACE si les lignes vivent déjà
(piège du Round 30), une langue ne se prend pas deux fois (`_getTakenValues` /
`_updateAdditionalSelectOptions`, mêmes filtres que les compétences
supplémentaires), slot key positionnel `additional_language_<i>`, save clé
par slot dans `level_skill` de l'entrée. PIÈGE : le mod INT bouge aux
boutons +/− des caractéristiques — le personnage dispatche
`event__level_up__sync_lines` à `ancestry_history` dans le case
`event__more_button`/`less_button` (il ne le faisait pas au Round 30 : les
dons n'en dépendaient pas). La fenêtre ne se re-rend pas au +/− : le compte
suit à l'activation de l'onglet (même comportement que les compétences
supplémentaires). Nouveau scénario chaîne
`scenario_langues_supplementaires.js` ([LANGUES SUPPLEMENTAIRES] : bonus de
race INT → 1 ligne, choix draconique, bonus de classe INT → 2e ligne sans
doublon, retrait du bonus → la 2e ligne repart et le choix survit,
save → load). PIÈGES du premier run : (a) les bonus de caractéristiques
FORCÉS s'auto-posent au choix de la race/classe (bonus quand `number` égale
le compte de choix sans FREE, cf. `event__ask_set_forced_value`) — dans la
chaîne, le mod INT vit DÉJÀ à +2 (Elfe INT + Magicien INT) dès le niveau 1 :
le scénario magicien calcule donc le compte de lignes d'ascendance en
attente dynamiquement (`_ancestry_pending_count` = 1 don + langues par
`RACES.getAdditionalLanguagesNumber`), et son warning vert exige le choix
des langues ; (b) les boutons +/− des bonus n'existent pas pour un bonus
forcé — le levier utilisateur sur le mod INT dans la chaîne est le
CHANGEMENT d'ascendance (Elfe → Nain : le bonus de race INT part, mod +1,
une langue repart, les options suivent Nain, la section se re-titre
"Nain 1" ; retour Elfe : la ligne revient sans proposer la langue prise) —
le scénario langues suit ce parcours.
Round 35 = affichage des données fixes de l'ascendance dans le GÉNÉRAL
(demande utilisateur, dernier reliquat de l'inventaire) : nouvelle zone
`computeArea__ancestryInfo` (`general_window.js`) sous le champ ascendance
(nouvelle grid area `ancestry-info` de la colonne 4, lignes 3-11 de la
grille) : traits en badges, Taille (label de `BODY_SIZE`), Vitesse ("N
mètres"), Sens (3 ascensions n'en ont pas → ligne absente), Langues = base
(`race.language`) + langues CHOISIES (`AncestryHistory.getSelectedLanguages()`,
nouvel accès du conteneur — la fenêtre demande au domaine, elle ne fouille
pas les lignes). La zone se vide et se reconstruit à chaque appel :
`computeHtmlWithData` (changement d'ascendance) ET l'activation de l'onglet
(les choix de langues se font dans Progression, comme les jets). Styles
`.ancestry-info-*` dans `sheet_general.css` aux variables `--*`, ni gras ni
majuscules (règles d'affichage). Scénarios : nouveau groupe
`[ASCENDANCE] infos ascendance dans le Général` (traits d'Elfe, Moyen,
9 mètres, Vision nocturne, Commun Elfique — helper `TEST_ancestryInfoValue`)
et le test 2 des langues vérifie la langue choisie dans la ligne Langues du
Général après activation.
Round 36 = retours UI sur la zone (demande utilisateur) : (a) PAS de ligne
Taille dans la zone — le champ Taille EXISTE déjà (le `body_size`, enfant de
la race, se rend par le broadcast des enfants dans sa grid area `size`) ;
(b) vitesse/sens/langues passent au STYLE PROPRIÉTÉ (`div.property.vertical`,
label + valeur, transparent comme les autres zones du Général) ; (c) la
Vitesse regroupe les modes de déplacement — "Marche : N mètres" aujourd'hui
(les autres modes : vol, nage, escalade — viendront des sources futures) ;
(d) Sens et Langues deviennent des LISTES ÉVOLUTIVES À ÉDITION MANUELLE
(décision utilisateur) : nouveau composant `CHARACTER.ManualEntries`
(`component/manual_entries.js`, enfant du personnage, clés `extra_senses` /
`extra_languages`, save par tableau) — la liste affichée = entrées GÉRÉES
(base de race + choix de Progression, non retirables ici) + entrées
MANUELLES (retirables par leur "×"). Événements
`event__extra_entries__add` (la valeur ajoutée ne s'embarque JAMAIS en dur :
le composant la lit depuis la cible de l'événement, comme
`event__has_change__input`) / `event__extra_entries__remove` (valeur lue du
`data-value` de l'entrée, pattern des "?"). Routage : contrôleur Character
(les deux événements → personnage) → le composant applique → le personnage
re-broadcast aux fenêtres → la fenêtre Générale recalcule la zone (le
formulaire d'ajout se vide au re-render). Scénario ascendance étendu :
champ Taille existant, entrées gérées sans bouton de retrait, ajout manuel
d'un sens + save + retrait + survie de la base, ajout manuel d'une langue.
Round 37 = onglet « Ajustements » (conception utilisateur : le point NEUTRE
d'édition du personnage — « la feuille doit être utilisable en lecture 90 %
du temps », les cas particuliers ne se gèrent pas aux endroits d'affichage).
Nouveau domaine `sheet/js/adjustment/` (namespace `ADJUSTMENT`, ajouté au
`.jshintrc`) : `CHARACTER.Adjustment` (entrée générique : `kind`, `value`,
`explanation` — uuid `kind__value`, dédupliqué par kind+value, hérite
`OBJECT.InterfaceHtml`) et `CHARACTER.Adjustments` (conteneur, enfant du
personnage, save clé `adjustments`, accès `getEntriesByKind` /
`getValuesByKind` / `getBonusBySlot`). Les catégories = `ADJUSTMENT.KINDS`
écrit à la main : `language`, `lore`, `action`, `deity`, `sense`, `speed`,
`feat`, `mastery`, `skill_bonus`, `characteristic_boost`, `note` (la liste
grandit sans toucher au modèle). La partie **Compétences est unique**
(décision utilisateur) : une seule section `mastery` contenant deux
sous-parties `.adjustments-subsection` — « Ajout » (`mastery`) et
« Bonus » (`skill_bonus`, `in_section: "mastery"`). `skill_bonus` =
modification manuelle d'une compétence : sélecteur des 17 compétences +
champ bonus signé, valeur assemblée « <compétence> — +<N> », explication =
source (objet, sort, autre) — consommée en lecture seule par la colonne
Bonus du tableau Progression.
Pas d'interrupteur (décision utilisateur) : sections par catégorie + retrait
par « × ». Fenêtre `CHARACTER.AdjustmentsWindow`
(`adjustments_window.js`, NAME `adjustments_sheet`, dernier onglet de
la navigation) : une section par catégorie, entrées = valeur + explication
libre, ligne d'ajout = deux inputs + bouton (les valeurs ne s'embarquent
JAMAIS en dur : le bouton les lit de sa ligne au clic — les explications
portent des apostrophes). Événements `event__adjustment__add`/`remove`
(param__adjustment__kind/value/explanation, la valeur du retrait lue du
`data-value`). Le `ManualEntries` du Round 36 est SUPPLANTÉ et supprimé
(aucun save réel ne porte extra_*) : la zone du Général devient LECTURE
SEULE et CONSOMME `getValuesByKind` (langues, sens, modes de vitesse — la
marche de la race en tête).
- **Niveau de déclenchement des ajustements (2026-12-17)** : chaque entrée
  `CHARACTER.Adjustment` porte un `level` (défaut `ADJUSTMENT.DEFAULT_LEVEL = 1`,
  `ADJUSTMENT.parseLevel`, persisté dans le save, éditable sur l'entrée via
  `event__adjustment__edit_level`). Filtre CENTRAL : `getEntriesByKind` /
  `getValuesByKind` / `getBonusBySlot` prennent le personnage en 2e argument
  et ne retiennent que les entrées actives (`entry.isActiveAtLevel(`
  `character.getLevel()`)` — une feuille sans classe compte niveau 1). Tous
  les consommateurs passent leur `character_object` (Général, Combat,
  cantrips, caractéristiques, maîtrises via `param__current_character__object`).
  L'onglet Ajustements affiche TOUTES les entrées (sans filtre) avec leur
  niveau éditable, grisées (`.adjustments-entry--inactive`) tant que le seuil
  n'est pas atteint ; la ligne d'ajout porte le champ niveau
  (`data-name="adjustment-level"`, défaut 1). Au changement de niveau
  (take/remove level, toggle, classe posée), le personnage broadcaste
  `event__adjustments__changed` aux fenêtres consommatrices. Scénarios : `scenario_ajustements.js` (RESET +
Elfe : 6 sections, ajout langue avec explication + save + affichage
Général en lecture + retrait, save → load), `scenario_onglets`/`reset`
(6 fenêtres + libellé Ajustements), la zone d'ascendance asserte
l'absence de contrôles d'édition. PIÈGE trouvé au run : la liste d'onglets
de `scenario_reset` n'est PAS une liste de libellés — ce sont les onglets
attendus DÉSACTIVÉS sur page vide ; Ajustements n'y figure pas (l'onglet
reste actif sans pré-condition, comme Dons — verrouillé par
`[ONGLETS] Ajustements = actif sur page vide`).
Round 38 = retour utilisateur sur l'onglet Ajustements : le choix passe en
SÉLECTEUR quand une liste existe, champ libre sinon. `value_picker` par
catégorie dans `ADJUSTMENT.KINDS` : `selector` (langues →
`RACES.getKnownLanguages` = union des langues de base + supplémentaires des
ascensions scrapées, dédupliquée à la casse près ; dons →
`DON.getKnownFeats` = union des dons de compétence/classe/ascendance triée ;
vitesse → `ADJUSTMENT.SPEED_MODES` écrit à la main + champ mètres), `input`
(sens, maîtrises — leurs listes viendront avec la consommation phase 2 —,
notes). Le geste reste « + » : le pick (`event__adjustment__pick`, param
`param__choice_value` du composant) POSE le choix en attente dans
`pending_values` de la fenêtre (header du sélecteur à jour), le
`event__adjustment__commit` ASSEMBLE la valeur (pending pour les
sélecteurs, lecture des inputs de la ligne pour le libre, mode + " : " +
mètres + " mètres" pour la vitesse) et repasse le plat
`event__adjustment__add` au personnage — la fenêtre assemble, aucune valeur
ne voyage inline. Événements d'UI dans la liste FENÊTRES du contrôleur
(`toggle_selector`, `pick`, `commit`). Le stylage du composant est copié
scopé `.adjustments-window` (les styles levelup sont scopés à leur
fenêtre). Le pending se vide au commit (le sélecteur reconstruit revient à
son option vide).
Round 39 = retour utilisateur : le choix de l'ascendance ALLUME l'onglet
Progression. Le gating de `LevelUpWindow` passe de la classe à la RACE
(character.js, case form__element_changed + remove_level ;
`character_windows.js` état initial) : les sections d'ascendance vivent dès
l'ascendance. Corollaire : le palier 1 d'ascendance existe dès l'ascendance
posée, SANS classe (`AncestryHistory.sync` : `Math.max( 1, getLevel() )` —
PF2 : le don d'ascendance et les langues se choisissent à la création,
avant la classe ; les paliers 5+ suivent toujours les niveaux de classe).
L'onglet Niveau reste gated classe, Caractéristiques gated race. La
fenêtre Progression sans classe rend le warning global + les sections
d'ascendance, pas de sections de classe ni de sélecteur de classe
(`getHighestClassName` retourne null sur conteneur vide, sans garde).
Scénarios : nouveau groupe `[ASCENDANCE] onglet Progression allumé +
section Elfe 1 sans classe` (don en attente, langues au compte dynamique,
zéro section de classe) ; `[NIVEAUX] suppression dernière classe` verrouille
l'inverse (Niveau désactivé, Progression ALLUMÉ sans classe). PIÈGE trouvé
au run : les sections d'ascendance étaient rendues DANS la boucle des
niveaux de classe (fusion par niveau, Round 30) — sans section de classe,
la boucle ne court jamais et les sections d'ascendance n'apparaissaient
pas alors que leurs entrées existent ; la boucle de vidage (les sections
restantes se rendent seules après la boucle de classe) couvre le cas.
Second piège : un scénario ne doit jamais nommer une valeur absente des
données — « Céleste » ne figure dans AUCUNE langue scraped ; le test pique
dynamiquement la première langue de `RACES.getKnownLanguages()` hors base
de l'ascendance.
Round 40 = retour utilisateur : chaque sélecteur porte une LIGNE DE FILTRE
(pattern shinken-list STRING_INPUT — la liste shinken-solutions n'est PAS
portée : son Set/Lines/Line/Filter dépend des composants web du framework
Shinken — COMPONENT.Input/Select, DOM.Service, validators, dictionnaires —
absents de la lib GS ; porter la liste entière = porter la moitié du
framework). Le filtre vit dans le composant lib
(`SingleSelectFromData._computeOptionsHtml` : input `.single-select-filter`
en tête de liste ouverte + fonction statique `filterOptions` —
présentation pure : l'input lit SA valeur au fil de la frappe et masque
les options non correspondantes (data-value en minuscules), l'option vide
reste TOUJOURS visible, état dans le DOM, rien ne voyage, aucun événement
bus). Stylage scopé par fenêtre (`.level-up-window` /
`.adjustments-window`). Verrouillé par le scénario ajustements : filtre
« dracon » ne laisse visibles que l'option vide + les langues matchant
(compte attendu calculé du domaine), vider réaffiche tout.
Round 41 = retour utilisateur : ENTRÉE sur le filtre. Composant lib :
`setFilterEnterEventName` — quand un consommateur configure l'événement,
TOUTE Entrée le dispatche avec `'param__filter_value':this.value` (le texte
brut du filtre lu dans l'input, jamais inline) ; sans configuration
(cas levelup), la Entrée générique `filterKeydown` clique l'option dont le
data-value matche exactement le filtre (insensible à la casse), sinon la
seule option visible restante, sinon rien — le flux standard suit
(option.click → select_choice / pick). Dans l'onglet Ajustements
(`event__adjustment__filter_enter`, déclaré dans la liste FENÊTRES du
contrôleur) : la valeur = le nom CANONIQUE de l'option si une matche
(insensible à la casse), SINON le texte brut du filtre comme si le nom
existait (demande utilisateur : créer une valeur hors liste) — puis le
commit suit directement (`pending_values` + `_commitAddRow`, explication
incluse). Scénarios : [AJUSTEMENTS] Entrée sur nom exact (validation sans
le +, explication portée) et Entrée sur nom inconnu (« Quenya » devient la
valeur) ; [DONS ASCENDANCE] Entrée sur nom exact d'un don de palier 5 le
valide, re-vidage par l'option vide pour le test SAVE.
PIÈGE de course (trouvé après un ECHEC dons) : le `data-number` du badge
de compteur s'écrit EN DERBAUCHEE (`_askUpdateHTML` 50 ms) au bout de la
chaîne clic → phase (callback au tick suivant) → compteur ligne →
compteur fenêtre → badge. Un test qui lit le badge juste après un clic
attend `TEST.wait( 300 )` comme le test école de scenario_levelup_magicien —
60 ms perdaient la course de quelques millisecondes (scenario_dons
aligné : le décrément du don d'ascendance EST réel, seule la lecture
était trop précoce).
Round 42 = retour utilisateur sur l'Entrée de l'onglet Ajustements :
l'ENTRÉE NE CRÉE RIEN — elle positionne la valeur en attente sur le
sélecteur, exactement comme un PICK (`_pickValue` partagé par
`event__adjustment__pick` et `event__adjustment__filter_enter` : valeur
canonique si le filtre matche, texte brut sinon). Le bouton + seul crée
l'entrée, l'utilisateur écrit l'explication entre les deux (au moment du
Round 41, l'Entrée commitait directement — l'explication ne pouvait pas
être saisie). L'EXPLICATION DEVIENT MODIFIABLE SUR CHAQUE ENTRÉE après
création : chaque entrée rend un input discret
(`input.adjustments-entry-explanation`, fond transparent et bord
invisible en lecture, bord visible au focus) dont le `change` part par le
plat `event__adjustment__edit_explanation`
(`param__adjustment__kind` + `param__adjustment__value` lus sur le
parent `data-kind`/`data-value`, texte lu dans l'input — jamais inline) :
déclaré dans la liste PERSONNAGE du contrôleur (il va au caractère, pas
à la fenêtre), le personnage le route au domaine `adjustments` SANS
recharger les fenêtres (l'input garde sa valeur et son focus, rien
d'affiché ne change). PIÈGE : l'input d'entrée ne porte PAS de
`data-name` — le champ `data-name="adjustment-explanation"` identifie le
champ d'EXPICATION DE LIGNE D'AJOUT, lu par `_commitAddRow` en
`section.querySelector` (les entrées viennent avant la ligne d'ajout
dans la section, un data-name sur les deux casserait le commit). Le
save porte l'explication modifiée telle quelle. Scénario ajustements
réaligné : Entrée = en-tête du sélecteur affiche la valeur, AUCUNE
entrée créée ; + = entrée avec explication ; ÉDITION de l'explication
sur l'entrée (change → domaine → save).
PIÈGE lib (trouvé au run) : `computeTitle` du composant n'affichait que
le libellé d'une OPTION existante — une valeur hors liste (le texte
brut du filtre par Entrée) retombait sur `--`, la validation paraissait
perdue. Le header affiche maintenant le nom sélectionné lui-même quand
aucune option ne le porte
(`let label = this.selected_name || this.default_label`) — les
consommateurs à valeur dans la liste ne changent pas, l'option vide
affiche toujours `--`.
Suite Round 42 (demande utilisateur) : l'OUVERTURE du sélecteur pose le
FOCUS sur la ligne de filtre (`toggleState` du composant, focus posé
quand `stateSelector` passe à 1) — le clavier pilote la liste dès le
clic sur le header. La fermeture au clic dehors passe par askHidePopup
(chaîne de clics), un focus programmatique ne referme jamais la liste.
Verrouillé par [AJUSTEMENTS] test 1 : clic header → liste ouverte
(data-state-selector 1) + activeElement = input du filtre.
Round 43 = test du save PAR FICHIER (demande utilisateur, suite indépendante
`scenario_save_fichier.js` avant la chaîne levelup) : les scénarios
existants ne testaient que la relecture EN MÉMOIRE
(`new CHARACTER.Current()` + `updateData( saved )`), jamais le vrai chemin
de fichier. `CONTROLLER.Character.init( uuid )` accepte un uuid explicite
(fallback sur `?id=` — c'est le boot réel de `index.html?id=<uuid>`), et
`TEST.RESET.sheet( character_uuid )` le traverse : RESET + `init( uuid )` =
boot sur un save sans recharger la page. `CONTROLLER.Character.getSaveFileContent()`
est le propriétaire unique du texte de fichier `let <uuid> = <json>;`
(`JSON.stringify` compact) — le futur téléchargement le consomme, `save()`
reste sur `console.log` pour le moment. [SAVE FICHIER] test 1 : état riche
(RESET, Elfe, Magicien 5, École du mentalisme, expertise en réflexes
validée, ajustement langue "Épreuve du pont") → le contenu de fichier
asserte son format (préfixe `let <uuid> = `, point-virgule final, JSON
parse et deepEqual au `getDataToSave`). Test 2 : le contenu est INJECTÉ
COMME BALISE SCRIPT dans la page — mécanique identique à un fichier de
`sheet/save/` chargé par index.html (le `let` d'un script est visible du
`eval` de `SERVICE.DATA.loadDataByUUID`) — puis rechargement par la voie
réelle et assertions uuid/niveau/historique/école (phase SELECTED au
DOM)/Réflexes experte/explication libre, plus la feuille VIVANTE (bascule
expertise off puis on → Réflexes Q puis E). PIÈGE : un `let` ne se rejoue
pas — le script n'est injecté QU'UNE FOIS par uuid (rejouer = SyntaxError,
les scénarios n'invoquent jamais la globale directement, tout passe par
`init( uuid )`). PIÈGE : `event__data_loaded__done` part de
`CHARACTER.Current.init` (character.js) — la voie réelle l'émet seule,
seuls les scénarios en mémoire qui contournaient `init` l'ajoutaient à
la main.
Round 44 = vérification UTILISATEUR du load JSON sur un personnage COMPLET
(demande utilisateur : « fais moi un personnage totalement configuré,
garde la sauvegarde au format JSON, reset la page et envoie le JSON pour
voir l'affichage ») : nouveau scénario `scenario_save_complet.js`, EN
DERNIER dans tests.html (fin de chaîne, il charge l'état laissé par
scenario_levelup_niveau10). Test 1 : toutes les lignes en attente de
l'onglet Progression se valident par les gestes réels — helper
`TEST_saveCompletValidateOne` : première ligne en phase RUNNING trouvée,
interrupteur `.level-up-row-toggle` pour la ligne simple, PREMIÈRE OPTION
`data-value` non vide du composant pour la ligne à choix, une ligne par
itération avec `TEST.wait()` (les options des lignes de don bougent à
chaque choix via `event__level_up__sync_lines`, on RE-REQUÊTE tout à
chaque itération, garde à 300) — PREMIER RUN : la boucle s'arrêtait sur
la première ligne à choix sans option (19 restées en attente), elle court
maintenant en POINT FIXE : une ligne sans option est SAUTÉE et rediscutée
au tour suivant (ses options peuvent s'ouvrir quand les validations
montent les rangs des dons), arrêt quand plus rien n'est actionnable, et
les lignes restées bloquées sont LISTÉES par slot key + label dans le
message d'échec et la console GSOU ; le scoped `.level-up-row` évite le toggle de bloc
(`.level-up-level-toggle`, une autre classe). Le scénario délègue le
CHOIX à la première option dispo (pas de valeur canonique) : le don dupliqué
sur deux lignes reste possible (point ouvert Round 23, visible dans
l'affichage final). Test 2 : le save part au format JSON
(`getSaveFileContent`, loggué en console GSOU pour l'utilisateur), la page
est RESETee puis RECHARGEE depuis ce JSON (injection balise script +
`TEST.RESET.sheet( uuid )`) — assertions uuid/niveau 10/dix
entrées/Réflexes experte/zéro ligne en attente au DOM/école SELECTED avec
sa valeur/RE-SAVE deepEqual au JSON d'origine (round-trip stable) — le run
se termine sur la feuille rechargée, l'utilisateur vérifie l'affichage à
la main.
SECOND RUN (le point fixe isole la cause) : il restait exactement deux
lignes `[ancestry_feat_1 = don ancestral]` vides — ce sont des lignes DE
BLOC DE CLASSE (slot positionnel `type + "_" + p`, Round 16), pas les
sections d'ascendance (`ancestry_feat` sans index) : les tableaux de
classe scrapés rappellent « don ancestral » aux niveaux 5 et 9,
`detectType` en fait des lignes `ancestry_feat` de classe... jamais
remplies — `_syncFeatLinesOptions` de l'entrée de classe ne connaît que
`skill_feat` et `class_feat` : ligne jamais validable, warning permanent,
et une éventuelle option poserait un DOUBLE choix du don (la section
d'ascendance du même palier le porte déjà). CORRECTIF (PF2 : les dons
ancestraux aux niveaux 5/9/13/17 sont des gains de NIVEAU DE PERSONNAGE,
propriété des sections palier de l'AncestryHistory, Round 30) : le
`buildSkills` de l'entrée de classe SAUTE les parts de type
`ancestry_feat` — la ligne de rappel du tableau de classe ne se construit
pas. Aucun scénario ne comptait ces lignes (les compteurs aux niveaux 5+
s'assertent en deltas, le magicien n'asserte un total qu'au niveau 1).
Règle qui en découle : ne JAMAIS remplir une ligne de classe
`ancestry_feat` — le type existe pour `detectType` et les sections
d'ascendance, le bloc de classe l'ignore.
TROISIÈME RUN : le seul rouge restant était l'école attendue (« École du
mentalisme ») alors que la chaîne valide l'école génériquement (test 5 du
magicien : première option → « École de forme protéenne », son choix
explicite est annulé par son test 4 de retour à l'option vide) ; le
scénario lit maintenant la valeur sélectionnée AVANT le reset
(`getSelectedValue()` de la ligne école) et la compare à l'affichage
rechargé — règle : une assertion de scénario ne FIGE JAMAIS une valeur
que la chaîne construit par « première option dispo », l'assert suit
l'état, pas une supposition.
Round 45 = onglet ÉQUIPEMENT (demande utilisateur, après validation du
save complet). Décisions actées : onglet Équipement en 4e position de la
navigation (ordre 2026-12-10 : Général, Aventure, Notifications, Équipement,
Notes, Bibliothèque, Sorts, Progression, Ajustements), PÉRIMÈTRE 1 = inventaire + sections posées manuellement
avec coche « Porté » SANS calcul (la phase 2 — CA, jets d'attaque,
croisement des maîtrises attack/defense — attend un chantier de calcul ;
le scrap porte DÉJÀ les champs : les armes « Dégâts »/« Mains »/
« Catégorie », les armures « CA bonus »/« Mod. de dex. max. »/« Force
requise »), la QUANTITÉ ne vit QUE sur les consommables (décision
utilisateur : potion de soins oui, épée longue non) — le trait
« Consommable » décide (données, survit au re-scrap), le + EMPILE un
consommable possédé et NE FAIT RIEN sur un objet déjà là. Domaine
`sheet/js/stuffs/` : `constant_stuffs.js` est le dataset scrapé
(3309 entrées) AMORCÉ du wrapper `var STUFFS = [ ... ];` (l'amorce est
le câblage, le prochain re-scrap doit l'émettre), `constant-stuff.js`
(namespace `STUFF`, KINDS weapon/armor/other + accessors
`STUFFS.getKindOptions` — les sections se remplissent PAR LE DOMAINE :
armes = entrées avec « Dégâts », armures = entrées avec « CA bonus »,
autres = le reste —, `isConsumable` par trait, `getItemInformation`
pour la popup item), `stuff.js` (entrée : kind, value, quantity, serial, worn —
uuid `kind__value` + `__<serial>` pour les doublons d'objets non empilables,
quantité réservée aux objets légers non équipés, voir règle maison
2026-12-16), `stuffs.js`
(conteneur enfant du personnage, save clé `stuffs`, `addStuff` empile les
consommables légers, pose sinon une entrée distincte). Fenêtre `StuffsWindow` (NAME `stuffs_sheet`, label
« Équipement », actif sur page vide sans pré-condition) : une section
par kind avec sélecteur + filtre + Entrée (pattern Ajustements), MAIS
l'Entrée ne valide qu'un nom EXISTANT du dataset — PAS de création hors
liste (l'équipement vient du scrap, jamais de la saisie). Chaque entrée :
nom, « ? » → popup `event__show_information__item` (renderer item
existant, cache par uuid `stuff__<nom>`), quantité modifiable en place
si consommable (change → domaine, AUCUN re-render : rebuild des options
des 3 sections trop coûteux par frappe), coche « Porté » mise à jour en
place par data attribute (`data-worn` sur l'entrée, jamais une classe),
retrait « × ». Routage : les événements de sélecteur + porté + quantité
vivent dans la liste FENÊTRES du contrôleur (le + assemblé par la
fenêtre pose `event__stuff__add` blanc au personnage par le plat), le
popup item dans la liste POPUPS de Main. `sheet/css/sheet/sheet_stuffs.css`
scopé `.stuffs-window` (stylage sélecteur copié des Ajustements).
Scénarios : `scenario_stuffs.js` (suite indépendante : 3 sections + page
vide, épée longue par Entrée sans quantité + popup + porté en style
calculé, consommable empiré au + + quantité modifiée + save → load +
retrait), scenario_onglets passe à 7 fenêtres + un test d'ORDRE de
navigation. PREMIER RUN (rouge, deux leçons) : (1) la suite était placée
entre ajustements et classe — elle RESET et laisse la race VIDE, cassant
toutes les pré-conditions de la sous-chaîne classe/multiclasse/niveaux
(iterée ci-dessus, la suite se place désormais APRÈS scenario_archetype)
; (2) les dispatches directs `CONTROLLER.Main.doActionAfter` du scénario
divergeaient du geste réel — le scénario passe maintenant par le clavier
du filtre (frappe + Entrée sur l'input du sélecteur ouvert, même parcours
que l'onglet Ajustements), et les messages d'échec embarquent le
diagnostic des trois sections (libellés courants des sélecteurs).
DEUXIÈME RUN : le filtre du test tapait « epée longue » SANS ACCENT — la
comparaison du filtre est insensible à la casse mais PAS aux
diacritiques, aucune option ne matchait (corrigé : la frappe de test
porte les accents, comme un utilisateur qui recopie le nom). TROISIÈME
RUN : une popup laissée RUNNING pollue TOUTES les suites suivantes —
l'assertion d'ouverture d'une popup est `.popup-overlay[data-current-
phase='RUNNING']` (la popup refermée RESTE au DOM, masquée — `body >
.popup` est le popup D'ÉDITION, un autre animal), et un scénario qui
meurt avant sa fermeture empoisonne chaque assert popup du run (les
obtenus affichaient « Épée longue » dans les popups maîtrises, actions,
dons). DOUBLE correctif : le scénario stuffs asserte la popup par
l'overlay RUNNING (puis la referme par son uuid), et
`TEST.RESET.sheet` REFERME toutes les popups d'information par l'API
avant de vider (une suite qui meurt ouverte ne contamine plus les
suivantes) — règle : toute popup ouverte par un test SE REFERME, on
asserte par l'overlay RUNNING, jamais par `body > .popup`.
Round 46 = QUATRIÈME RUN stuffs (l'ECHEC résiduel du test consommable,
diagnostic mené en headless Edge depuis l'agent — le run complet se
reproduit en `msedge --headless=new --virtual-time-budget=180000
--dump-dom file:///...tests.html`, le rapport vit dans le `#test-report`
du DOM dumpé) : crash `reading 'length'` au save → load en MÉMOIRE du test
consommable. RACINE : c'est le PREMIER scénario qui relit le save d'un
personnage SANS ascendance — le save porte `"race": { "value": "" }`,
`RACES.Race.setValue` faisait `Object.assign( {}, RACES.getDataByName( "" )`
= `{}` puis `available_legacies.init( data_from_race[ "legacies" ] )` avec
`undefined` → `LEGACIES.Legacies.init` crashe sur `data.length`. Toutes
les autres relectures de la chaîne (save fichier, save complet,
compétences) chargent un Elfe, le cas "feuille vide relue" n'avait jamais
couru. CORRECTIF : `RACES.Race.setValue` garde sur `getDataByName` (émetteur
réel : un save légitime à valeur vide) — rien à distribuer sans race
posée, la relecture d'une feuille vide reste vide, `document.body.dataset.
isRaceSet` se pose sur les deux branches. AU PASSAGE : `cleanMessage` du
runner splitait `"\\n"` (backslash littéral, jamais un saut de ligne) —
la stack « après le @ » du rapport était TOUJOURS vide depuis le début,
le rapport porte enfin fichier + ligne du crash (split sur `"\n"`), verrou
de la prochaine session de diagnostic.
Round 47 = ÉQUIPEMENT v2 (demande utilisateur : notion
d'ENCOMBREMENT + un ENDROIT UNIQUE d'ajout, armes et armures d'abord
pour valider le principe). Barre d'ajout en tête de fenêtre
(`.stuffs-add-bar`) : sélecteur de TYPE (STUFF.KINDS, défaut = Armes,
le type posé SURVIT aux ajouts en `pending_values`) → sélecteur de
MODÈLE qui suit le type (`STUFFS.getKindOptions`, options du dataset)
→ le + SEUL crée ; les trois sections (Armes, Armures, Autres objets)
ne portent PLUS leur ligne d'ajout, elles affichent leurs entrées.
Événements `event__stuff__toggle_type_selector` / `event__stuff__pick_type`
(composant type, liste FENÊTRES du contrôleur), le pick de type
réinitialise le modèle en attente (un modèle du type précédent ne
peut pas atterrir dans le nouveau). Les entrées portent leur INFO
INLINE DE TYPE (KINDS `info_field`, clé scrapée : « Dégâts » pour une
arme, « CA bonus » pour une armure, `.stuffs-entry-stat`), leur bulk
(`.stuffs-entry-bulk`, texte brut du scrap, « — » si absent), le
« ? » (popup item ENRICHIE : les champs de type scrapés
`KINDS.detail_fields` rendus en lignes de stats — Dégâts/Mains/
Catégorie/Groupe pour une arme, CA bonus/Mod dex/Pénalités/Force
requise pour une armure), la quantité des consommables, « Porté » et
« × » comme avant. ENCOMBREMENT : `STUFFS.parseBulk` (PF2 : « L » =
0,1, les 4 entrées scrapées sans bulk pèsent 0), `getEntryBulk`
(consommables à l'unité), le TOTAL vit à côté de la barre
(`.stuffs-bulk-total`, décimale française, arrondi au dixième) ;
le re-render complet des options coûte trop cher par frappe : le
total se met à jour EN PLACE aux changements de quantité
(`event__stuff__edit_quantity`), le retrait passe par le refresh
ordinaire. DÉCISIONS EN ATTENTE (flaguées à l'utilisateur) : le total
compte TOUT l'inventaire aujourd'hui (porte/worn à trancher avec le
chantier CA), et le « nom spécifique » d'un type sans dataset
(l'utilisateur : « suivant le type je peux avoir le choix ou mettre
un nom spécifique ») reste à décendre — les autres objets restent
dataset-driven sans saisie libre (règle Round 45). PIÈGE (trouvé au
run) : les noms d'objets portent des APOSTROPHES (« Armure
d'écailles ») — un sélecteur par valeur en quotes simples est INVALIDE
et crashe silencieusement le handler inline (« Script error » au
window.onerror) : le sélecteur par valeur s'emballe TOUJOURS en
guillemets doubles via `JSON.stringify( value )` — corrigé dans le
handler « Porté » de la fenêtre ET dans les requêtes du scénario.
Scénario stuffs réaligné : 4 tests (page = barre unique + 3 sections
vides + encombrement 0 ; épée longue par Entrée = entrée armes +
dégâts inline + popup + porté ; armure par CHANGEMENT DE TYPE =
entrée armures + CA bonus inline + porté + options du modèle qui
suivent le type ; consommable par type autres objets = empilement +
quantité + encombrement croisé domaine + retrait + save → load, les
totaux attendus se CALCULENT depuis `STUFFS.parseBulk`, jamais de
constante figée). Validé par run headless complet : 110 OK / 0 ECHEC.
Round 48 = ÉQUIPEMENT v3, retours utilisateur : le « + » passe EN TÊTE
de la barre (premier enfant) et l'ajout vit dans une POPUP (le « + »
l'ouvre) : choix du TYPE, choix du MODÈLE suivant le type (composants
lib avec filtre + Entrée), champ COMMENTAIRE libre, Valider crée puis
referme, Quitter referme sans créer. La POPUP `CHARACTER.StuffAddPopup`
(`stuffs/stuff-add-popup.js`, déclaré dans index.html + tests.html)
vit sur le slot `CONTROLLER.Character.edition_popup` comme les popups
d'édition de la feuille (mêmes classes .popup/.edition-property-popup/
title/popup-up-actions : le RESET du test-runner la ferme avec les
autres) ; Valider émet `event__stuff__commit` → le contrôleur route à
`this.edition_popup.doActionAfter` (les événements type/modèle/filtre
quittent la liste FENÊTRES du contrôleur : leurs émetteurs vivent dans
la popup), le commit lit SON état (le commentaire sur son input, valeur
lue au clic — jamais embarqué inline) et repasse le plat
`event__stuff__add` avec `param__stuff__comment`, puis
`event__form__reset` se referme. Le TYPE en attente re-vierge à chaque
réouverture (l'attente d'une popup fermée ne survit pas). Commentaire :
champ du domaine (`CHARACTER.Stuff` : constructeur + init + save +
updateData + infobulle `title` de l'entrée). PIÈGES du run : (a) un
fallthrough PARTAGÉ ne se découpe qu'en recopiant la queue par groupe —
le premier montage absorbait les cases levelup/ajustements qui
partageaient la chute `windows.doActionAfterContentChildren` (84
ECHECS d'un coup) ; (b) la popup DOIT définir `close()` (contrat du
slot edition_popup, `event__form__reset` l'appelle) : sans lui elle ne
se referme jamais et chaque suite suivante casse ; (c) l'édition
d'un constructeur à nouveau paramètre se fait AUSSI dans le
constructeur (init seul jetait le 5e argument — commentaire perdu
avec le commit qui le lisait juste). CSS : les styles sélecteur
(scopés `.stuffs-window` jusqu'ici) vivent désormais scopés à
`.stuffs-add-popup` ; le conteneur de la popup double sa classe
(`.edition-property-popup.stuffs-add-popup`) pour passer devant
popup.css qui CHARGE APRÈS les feuilles de fenêtre. Barre : `.stuffs-
add-bar` = + en tête + total encombrement à droite. Scénario stuffs
réaligné (gestes popup : ouverture par +, Entrée sur filtre, pick,
commentaire posé sur l'input, Valider, Quitter, popup réouverte =
vierge). Validé par run headless complet : 110 OK / 0 ECHEC.
Round 49 = retour utilisateur (3 ECHECS counter sur SA machine, tous
verts en run headless virtuel) : `TEST.waitCounterValue` (runner) —
attente de CONVERGENCE du badge de compteur par polling borné (50 ms,
3 s), au lieu d'une lecture à date fixe. La chaîne d'écriture du
`data-number` (clic → phase au tick suivant → compteur ligne → compteur
fenêtre → badge `_askUpdateHTML` 50 ms) est debouncée à CHAQUE étage et
un onglet laissé en arrière-plan fait throttyler ses timers par le
navigateur (≥ 1 s) : `wait( 300 )` ne garantit RIEN sur la vraie
machine (Round 41 croyait le contraire) — le run headless à budget
temps virtuel exécute les timers aussitôt, donc il ne voit JAMAIS la
course. Règle qui en découle : TOUTE lecture de badge data-number après
un geste passe par `TEST.waitCounterValue( badge, attendu )` (l'assert
d'après porte le diagnostic si la convergence n'arrive pas) — posé sur
le badge de ligne + badge d'onglet du test école, le badge d'onglet du
test « tout validé » et le badge d'onglet du delta dons
(dons_ascendance réaligné, le commentaire de course du Round 41
remplacé). Les autres lectures de badges qui passent encore à date
fixe gardent wait : seules celles qui ONT PERDU la course se
convertisent (une décision par run).
Round 50 = ÉQUIPEMENT v4, trois catégories (demande utilisateur, arbitrages :
lieu libre sur l'entreposage, défaut sac à dos, sélecteur = FILTRE) : la
coche « Porté » devient un EMPLACEMENT (`CHARACTER.Stuff.location` +
`place`, plus de champ `worn`) — `STUFF.LOCATIONS` (equipped/backpack/
stored, l'ordre du tableau est l'ordre d'affichage, des puces et des
sections), `STUFF.DEFAULT_LOCATION = "backpack"`,
`STUFF.CARRIED_LOCATIONS = ["equipped","backpack"]` : l'encombrement
de la barre ne compte que le PORTÉ (PF2 : l'entreposé ne pèse pas,
décision Round 47 tranchée), la section Entreposé porte son propre
total en titre. Le save écrit `location` + `place`, `updateData`
relit les vieux fichiers `worn` (true → équipé, false → sac à dos).
La barre porte des PUCES DE FILTRE (Tous + une par emplacement avec
compte d'entrées, `event__stuff__filter_location`) : état de VUE sur
la fenêtre (`current_filter`), rien ne voyage au personnage ; les
sections deviennent des sections PAR EMPLACEMENT (`data-location`, la
section par type disparaît de la fenêtre — l'info de type reste inline).
Le contrôle d'emplacement PAR ENTRÉE n'est PAS le composant lib : les
noms d'objets portent des apostrophes et `addParamsForEvents` embarque
les valeurs INLINE — chaque entrée porte des PUCES (`stuffs-entry-
location`, une par emplacement) qui lisent kind/value/location du DOM
au clic (`event__stuff__set_location`), l'état vit dans
`data-location` + CSS, jamais une classe. Le déplacement est un geste
ponctuel : full re-render (la frappe de quantité/lieu reste en place,
elle serait trop chère par frappe). Le LIEU : input libre sur l'entrée
entreposée (`event__stuff__edit_place`, titre = « Lieu : … —
commentaire ») + ligne dans la popup d'ajout (révélée par
`data-stored` sur le body du popup via `SERVICE.DOM.setDataSet`),
il SURVIT aux allers-retours d'emplacement (gardé dans le domaine,
seul l'affichage est conditionnel). La popup d'ajout porte sa ligne
EMPLACEMENT : le dernier choisi SURVIT à la fermeture (statique
`CHARACTER.StuffAddPopup.last_location`, décision utilisateur — le
TYPE, lui, re-vierge à chaque réouverture) ; empiler un consommable ne
le DÉPLACE PAS. Pièges : `.single-select-filter` masqué en CSS sur le
sélecteur à 3 options (`.stuffs-add-popup-location`) ;
`SERVICE.DOM.setDataSet` écrit dans `dataset` (booléen → string).
Scénario stuffs réaligné : filtre + compte des puces, déplacement par
puces, lieu hors/entreposé, hors-encombrement de l'entreposé, survie
du dernier emplacement, migration `worn`, save → load (`location`/`place`).
Validé par run headless complet : 110 OK / 0 ECHEC.
Round 51 = ÉQUIPEMENT v5, retours utilisateur (quatre) : (a) la popup
d'ajout démarre VIERGE — TOUT sélecteur « -- » (le type ne se
présélectionne plus, l'emplacement non plus : la statique
`last_location` du Round 50 est SUPPRIMÉE, décision révélée trop
astucieuse — l'emplacement vide retombe au Sac à dos au Valider, PF2 :
ce qui n'est ni équipé ni entreposé se porte), le sélecteur de modèle
ne porte QUE l'option vide tant qu'aucun type n'est posé ; (b) un nom
INCONNU au filtre du modèle DEVIENT le modèle (demande utilisateur,
RENVERSE la décision Round 45 « dataset-only » : une entrée vit hors
du scrap — l'Entrée dans la popup matche d'abord le nom canonique
d'une option, sinon le TEXTE BRUT, un nom libre exige un type posé ;
l'entrée hors dataset n'a ni info inline, ni «?», encombrement «—»,
non-consommable) ; (c) les colonnes des entrées sont TITRÉES : une
ligne d'entête vit en tête de CHAQUE section (Objet/Détail/Encomb./
Qté/Lieu/Emplacement, abréviations du même esprit que «Niv» de la zone
jets), elle partage la GRILLE fractionnaire des lignes (colonnes
conditionnelles Qté/Lieu réservées, vides sur les lignes qui ne les
portent pas), et la cellule Objet héberge le «?» (l'entrée en grille
remplace le flex) — les éléments d'entrée lisent leur identité par
`this.closest('.stuffs-entry')` (les cellules ne sont plus des enfants
directs de l'entrée, parentNode ne suffit plus) ; (d) les puces de
FILTRE de la barre se voient comme des boutons : bord apparent,
padding 3px 12px, la puce active peinte + grasse (l'actif porte le
gras, règle des onglets) — la bascule ne se découvrait pas.
Scénario stuffs réaligné : entête titré, popup vierge, nom libre
(création, zéro info), Valider sans rien, emplacements posés au geste,
stack sans déplacement. Validé par run headless complet :
110 OK / 0 ECHEC (run utilisateur à confirmer).
Round 52 = ÉQUIPEMENT v6, trois retours utilisateur : (a) BUG FERMETURE
des popups d'information — l'uuid embarquait INLINE dans les handlers
de fermeture (l'onclick de l'overlay MAIS AUSSI le bouton « x » via
`SERVICE.DOM_HELPER.createButton` → `addParamsForEvents`) : le uuid
des sujets à apostrophe (« Ampoule d'effroi inférieure ») cassait le
JS inline, la popup restait OUVERTE (les scénarios fermaient par appel
programmatique, le bug ne se voyait qu'en geste réel). Correctif :
l'overlay porte `data-popup-uuid`, overlay et « x » le LISENT au clic
(`this.getAttribute` / `this.closest('.popup-overlay')`) — le « x »
quitte createButton (bouton posé main aux classes gs-button-V4, label
en div.gs-label). REGLÉE PAR ÉCRIT dans les scénarios : l'armure
apostrophe fermée par le « x » RÉEL puis par le clic de fond de
l'overlay. Règle qui en découle : rien des popups ne s'embarque en dur,
l'uuid vit en data-attribute de l'overlay. (b) LA CROIX DEVIENT LA
ROUE CRANTÉE : chaque ligne ne garde que ses colonnes de LECTURE (nom +
«?», info de type, encombrement, quantité des consommables — grille 5
colonnes), la roue ⚙ ouvre `CHARACTER.StuffEditPopup`
(`stuffs/stuff-edit-popup.js`, même slot edition_popup, stylage partagé
`.stuffs-form-popup`) : nom en LECTURE (l'objet ne se renomme pas),
EMPLACEMENT par sélecteur, LIEU révélé sur Entreposé, COMMENTAIRE (le
repli « ne s'édite qu'à la création » est RÉSOLU), et les actions
Valider / Retirer / Quitter — le RETRAIT vit dans la popup, plus de
croix dans la liste. Le commit repasse par le PLAT au CONTRÔLEUR
(`event__stuff__set_location` / `edit_place` / `edit_comment` par
windows broadcast → la fenêtre route au domaine et RAFRAÎCHIT : le
déplacement change de section), le lieu ne s'édite QUE sur entreposage
(il SURVIT aux allers-retours, l'infobulle ne le montre qu'entreposé),
le retrait part sur `event__stuff__remove` existant. Nouveaux
événements popup dans la liste edition_popup du contrôleur :
`open_edit_popup` (le contrôleur crée `new CHARACTER.StuffEditPopup(
kind, value )` — les params du plat portent l'identité, JAMAIS inline),
`toggle_edit_location_selector`, `pick_edit_location`,
`commit_edit`, `commit_remove`. RENOMMAGE partagé add/édition
d'une traite (classe par classe) : `stuffs-form-popup*` (body, row,
label, location, place, comment + racine partagée `stuffs-form-popup`),
la popup d'ajout garde sa marque `stuffs-add-popup`, l'édition porte
`stuffs-edit-popup`. Piège : les cellules de la ligne ne sont plus des
enfants directs de l'entrée (la cellule Objet héberge le «?») — les
handlers inline lisent `this.closest('.stuffs-entry')`. (c) NOUVEAU
SCÉNARIO DE FIN `scenario_equipement_complet.js` (EN DERNIER, APRES
scenario_save_complet — demande utilisateur : « me laisser une dizaine
d'objets configurés pour tester ») : ~10 ajouts par GESTES RÉELS
(picker de modèle, emplacements posés, lieu, nom libre par le filtre)
sur la feuille Magicien 10 rechargée SANS RESET, répartition sur les
trois emplacements + consommable x3 qui empile + objet apostrophe + nom
libre, compte attendu CALCULÉ (dédup), encombrement porté croisé
domaine, relecture mémoire, save loggué GSOU — LE RUN SE TERMINE SUR
LA FEUILLE VIVANTE ÉQUIPÉE, l'utilisateur teste à la main.
Validé par run headless complet : 111 OK / 0 ECHEC (run utilisateur a
confirmer).
Round 53 = ÉQUIPEMENT v7, harmonisation des colonnes (retour
utilisateur) : l'entête et les lignes passent à CINQ colonnes fixes —
Objet + «?» en TAILLE FIXE (240px, ellipsis sur le nom), puis
CARACTÉRISTIQUES LABORÉES du type (`STUFF.KINDS[*].inline_fields`
remplace `info_field` : arme = Dégâts/Mains, armure = CA bonus/
Mod. de dex. max., autres = rien — clés scrapées, elles survivent au
re-scrap ; le libellé voyage AVEC la valeur car les kinds se mélangent
dans un emplacement), puis Qté, puis Encomb. (l'ordre demandé place
l'encombrement APRÈS la quantité), puis la roue crantée. Une entrée
hors dataset ne pose PAS de cellule vide : la cellule caractéristiques
n'existe que si un champ du type existe (piège du premier run — la
cellule était construite puis remplie conditionnellement, le test du
nom libre la voyait vide au lieu d'absente). Scénarios réalignés :
entête (Objet + Caractéristiques), Dégâts/Mains libellés de l'épée,
CA bonus de l'armure, absence de cellule sur le nom libre. Colonne
«prix» du scrap NON posée (candidat si l'inventaire gère
l'achat/vente). Validé par run headless complet : 111 OK / 0 ECHEC
(run utilisateur à confirmer).
Round 54 = retour utilisateur : UN POINT PAR LIGNE dans la cellule des
caractéristiques — `.stuffs-col-chars` passe en `flex-direction:
column` (Dégâts puis Mains se lisent empilés, la cellule grandit en
hauteur, la grille centre les autres colonnes). AU PASSAGE, le SKILL
`.vibe/skills/pathfinder-style/SKILL.md` porte maintenant le chantier
CONCEPTION : toute proposition d'affichage part d'une MAQUETTE ASCII
VALIDÉE PAR L'UTILISATEUR avant le code — maquette alignée caractère
par caractère (les pipes tombent à la même colonne sur chaque ligne,
les accents comptent pour un, les glyphes larges genre ⚙ se réservent
à la dernière colonne), lignes réalistes (vrais noms du dataset, cas
équipé/entreposé, quantité, hors dataset), un point par ligne quand
une cellule porte plusieurs valeurs, décisions ouvertes numérotées à
la suite. La maquette préfigure la GRILLE CSS (colonne alignée =
`grid-template-columns` partagé, retour a la ligne = direction de la
cellule). Validé par run headless complet : 111 OK / 0 ECHEC.

Round 55 = décalage résiduel des lignes (HTML de l'utilisateur en
main) : la roue crantée ne portait PAS sa classe de COLONNE
(`stuffs-col-actions`) — sans grid-column explicite, la grille
AUTO-PLACE la cellule dans la première case libre, la colonne
Caractéristiques vide des entrées sans stats : la roue d'un
consommable/autre atterrissait au milieu de la ligne. RÈGLE qui en
découle : dans une grille à colonnes explicites, CHAQUE cellule d'une
ligne porte sa classe de colonne — aucune ne vit au placement
automatique, et le scénario verrouille le cas (l'entrée sans
caractéristiques porte sa roue sur la colonne actions). Validé par run
headless complet : 111 OK / 0 ECHEC.
Round 56 = décalages résiduels (retour utilisateur) : (a) l'entête de
colonnes portait `padding: 2px 0 3px` quand les lignes portent
`3px 2px` — 2 px de décalage horizontal entre TITRES et CELLULES :
l'entête et les lignes partagent la même grille, leurs paddings
horizontaux doivent être IDENTIQUES (l'entête suit `padding: 2px 2px
3px`) ; (b) `.popup-item-stats` (popup objet) passe en
`flex-direction: column` — les stats de l'objet (encombrement, prix,
champs du type) se lisent empilées, une par ligne, comme les
caractéristiques de la fenêtre. Validé par run headless complet :
111 OK / 0 ECHEC.
Round 58 = ÉQUIPEMENT v8, tout est éditable (retour utilisateur) : la
POPUP D'ÉDITION porte la QUANTITÉ et les CARACTÉRISTIQUES en plus de
l'emplacement/lieu/commentaire — (a) la quantité devient une donnée de
TOUTE entrée (`CHARACTER.Stuff.quantity` prend parseInt quel que soit
le trait ; la LIGNE rend son input de quantité sur chaque entrée, le
trait Consommable ne régît plus que l'EMPILAGE au + ; l'encombrement
compte les unités de chaque entrée : `getEntryBulk` multiplie par
quantity, plus de garde consommable) ; (b) les caractéristiques se
SURCHARGENT par entrée : `CHARACTER.Stuff.characteristics` (carte
champ→valeur), `getCharacteristicValue( field )` répond la surcharge
puis la valeur SCRAPÉE — la ligne et la popup d'édition lisent par
l'entrée ; l'édition rend une rangée par `inline_fields` du type
(marké `data-field`), l'input vide RETOMBE sur le scrapé (la carte
REPLACE les surcharges à chaque commit : les clés vides ne vivent
pas), un objet hors dataset gagne ainsi SES stats. Le commit du
`event__stuff__commit_edit` ORDONNE : quantité D'ABORD (domaine seul,
pas de rebuild), puis caractéristiques et emplacement (les DEUX
rafraîchissent la fenêtre depuis l'état frais), puis lieu sur
entreposage et commentaire (titre en place). (c) le CHEVAUCHEMENT des
boutons : `.popup-up-actions` est en absolue à droite du titre
(stylage commun des popups d'édition), trois boutons ne tiennent pas
— les actions de `.stuffs-edit-popup` passent SOUS le titre (`.title`
en flex column). Save : `quantity` et `characteristics` sur chaque
entrée, les vieux fichiers relus sans garde. Scénario stuffs étendu :
quantité sur toute ligne, édition quantité + surcharge Dégâts +
retour au scrapé + round-trip save. PIÈGE du run : l'insertion d'un
bloc .then imbriqué dans la promesse du test 2 a fermé les couches en
désordre → SyntaxError SILENCIEUX du fichier ENTIÈR (aucune fonction
du script n'existe plus, "TEST_stuffsOpenAddPopup is not defined", et
la page charge à moitié) — la réparation compte les couches ouvertes
AVANT d'écrire le bloc. Validé par run headless complet :
111 OK / 0 ECHEC.
Round 59 = retour utilisateur : PLUS D'INPUT DANS LA LISTE — la
quantité s'affiche en LECTURE sur la ligne (`span.stuffs-entry-
quantity` centrée, même stylage que l'encombrement), son édition ne
vit QUE dans la popup de la roue crantée (le champ Quantité du
Round 58). Corollaire : la ligne ne porte AUCUN contrôle d'édition,
seule la roue modifie — la liste reste une vue de lecture, la
configuration vit dans la popup. Scénarios réalignés : la quantité de
la ligne se lit par textContent (jamais un input), l'édition du test 4
passe par la popup (gestes synchrones par le bus, pas de restructure
de promesse — la structure .then compte les couches AVANT, piège du
Round 58). Validé par run headless complet : 111 OK / 0 ECHEC.
Round 60 = run UTILISATEUR (1 ECHEC langues sur sa machine, vert en
headless) : le badge d'onglet du test « choix draconique » se lisait à
DATE FIXE apres le clic de choix — la course data-number (clic →
phase au tick → compteur ligne → compteur fenêtre → badge deboucoule
50 ms par étage) perd sur une vraie machine, l'onglet en arrière-plan
throttling ses timers. CONVERSION par `TEST.waitCounterValue` (règle
Round 49, une décision par run) : le wait du bloc devient
`waitCounterValue( badge, attendu )` — la convergence garantit AUSSI
que les asserts de phase du bloc lisent un état arrivé, SANS
restructurer la promesse (le piège des couches .then du Round 58 se
paie aussi ici : on REMPLACE le wait, on n'imbrique pas). Le headless
a budget temps virtuel ne voit JAMAIS cette course (timers instantanés)
— seul le run utilisateur la révèle. Validé par run headless complet :
111 OK / 0 ECHEC (run utilisateur à reconfirmer).
Round 61 = run utilisateur : quantité et roue crantée RENDUES SUR LA
RANGÉE 2 de leur ligne. RACINE : le placement automatique SPARSE de
la grille marche AU CURSEUR suivant l'ordre du DOM — les cellules
portent `grid-column` explicites mais PAS de `grid-row`, et
l'encombrement (colonne 4) se construisait AVANT la quantité
(colonne 3) : le curseur déjà en colonne 4 ne peut pas revenir en
arrière dans la rangée, la quantité bascule rangée 2 et la roue avec.
RÈGLE qui en découle : dans une grille à colonnes, le DOM suit l'ORDRE
DES COLONNES (une cellule construite en désordre rejette les suivantes
à la ligne suivante) — la quantité se construit AVANT l'encombrement,
la roue reste la dernière cellule. Verrou scénario : l'ordre des
enfants de la ligne asserté (quantité < encombrement < roue en
dernier). Validé par run headless complet : 111 OK / 0 ECHEC.
Round 62 = colonne COMMENTAIRE dans la liste (retour utilisateur) : la
grille passe a SIX pistes (240px / caractéristiques / commentaire /
Qté / Encomb. / roue), la cellule contrôle DOM suit l'ORDRE des
colonnes (la règle Round 61 : commentaire avant quantité, roue en
dernier). Le commentaire quitte le TITRE de l'entrée (plus de signal
redondant — le lieu reste SEUL en infobulle, il n'a pas de colonne) ;
l'événement `event__stuff__edit_comment` met a jour SA cellule en
place (texte + infobulle du texte entier, ellipsé en largeur) — le
refresh du commit de la popup d'édition court AVANT l'arrivée du
commentaire dans le domaine, la cellule suit donc APRÈS l'événement.
Verrous scénario : entête titré (Objet, Caractéristiques, Commentaire),
commentaire lu en COLONNE dans le test armure. Validé par run
headless complet : 111 OK / 0 ECHEC.
Round 63 = le chevauchement boutons/titre de la popup d'édition
SURVIVAIT au correctif du Round 58 (run utilisateur) : l'override
`.stuffs-edit-popup .title .popup-up-actions` (3 classes) PERD contre
la règle de base `.popup .edition-property-popup .title
.popup-up-actions` (4 classes) — et popup.css CHARGE APRÈS les
feuilles de fenêtre (double purge : spécificité ET ordre). Le
`position: static` ne s'appliquait JAMAIS, les boutons restaient en
absolue sur le titre. RÈGLE qui en découle : un override d'une règle de
popup.css porte PLUS de classes que la base (`.popup
.edition-property-popup.stuffs-edit-popup .title .popup-up-actions`
= 5) — l'ordre de chargement ne sauve jamais un sélecteur plus faible.
Validé par run headless complet : 111 OK / 0 ECHEC (contrôle visuel a
l'utilisateur).
Round 64 = catégories d'équipement (demande utilisateur : potion,
parchemin — et les autres vues ensemble). `STUFF.KINDS` passe a SEPT :
Armes, Armures, Boucliers, Potions, Parchemins, Baguettes, Autres
objets. La classification vit dans `STUFFS.getKindKeyOfData` — carte
écrite a la main qui survit au re-scrap : le CHAMP SCRAPÉ gagne (les
fioles portent Dégâts = armes ✓, les boucliers portent Solidité et
QUITTENT les armures via `excluded_fields`), puis les PRÉFIXES de nom
désignent les familles (Potions = Potion/Élixir/Poison/Huile,
`excluded_names` sort l'huile de lampe « Huile (1/2 l) » — une
commodité, pas une potion ; Parchemins ; Baguettes), le reste vit dans
Autres. `getKindOptions` et `getItemInformation` passent par LE
classifieur (plus de logique durcie dans l'un et l'autre). Champ
inline «Niveau» pour les familles sans stats scrapées : la clé se lit
`STUFF.DATA_KEYS[ "Niveau" ] = "level"` (résolue dans
`STUFFS.getFieldValue` — le libellé d'affichage reste Niveau). Les
parchemins COUVRENT TOUS LES SORTS (retour utilisateur : le dataset
n'en scrape que 15) : le NOM LIBRE du filtre pose «Parchemin de boule
de feu» dans la catégorie Parchemins, et la roue crantée lui règle sa
caractéristique Niveau (le rang du sort). Les anneaux/amulettes/
talismans restent dans Autres_objets (arbitrage utilisateur), les
sauvegardes existantes gardent leur ancien kind (pas de migration).
Comptages du dataset : 569 armes, 113 armures, 73 boucliers,
188 potions, 15 parchemins, 72 baguettes, 2279 autres (714
consommables y restent — les scénarios en piquent par le
classifieur). PIÈGE évité : les scénarios cherchaient le consommable
par champ Dégâts/CA — ils passent par `getKindKeyOfData` maintenant.
Nouveau scénario : bouclier (Solidité libell), potion (Niveau
libellé), parchemin au nom libre + rang édité. Validé par run headless
complet : 112 OK / 0 ECHEC.
Round 65 = retours utilisateur : (a) le sélecteur de TYPE de la popup
d'ajout se lit ALPHABÉTIQUEMENT (Armes, Armures, Autres objets,
Baguettes, Boucliers, Parchemins, Potions) — l'ordre vient du TABLEAU
KINDS lui-même et le classifieur TOLÈRE tout ordre grâce a ses cartes
d'exclusion (les armures excluent Solidité) ; (b) l'inventaire porte
une colonne TYPE par GLYPHE : `STUFF.ICONS` (⚔ armes, 🦺 armures, 📦
autres, 🪄 baguettes, 🛡 boucliers, 📜 parchemins, 🧪 potions — glyphes
choisis a la main, même veine que LEVELUP.ICONS), piste 1 de la grille
(huit pistes), l'infobulle du glyphe porte le NOM du type, l'entête ne
porte AUCUNE cellule pour la piste (les classes de colonnes suffisent
a l'alignement). Verrous scénario : options du sélecteur triées,
glyphe en première cellule avec son infobulle. La MAQUETTE du skill
pathfinder-style suit la référence livrée (huit colonnes, glyphe en
première), la règle des glyphes larges s'étend aux colonnes
d'extrémité. Validé par run headless complet : 112 OK / 0 ECHEC.
Round 66 = retour utilisateur : LES BOUCLIERS VIVENT AVEC LES ARMURES.
Le kind `shield` part du tableau KINDS (six catégories : Armes,
Armures, Autres objets, Baguettes, Parchemins, Potions), les armures
reprennent le CA bonus SANS exclusion et gagnent le champ
`Solidité` en inline — il ne rend QUE sur les boucliers (présent-si-
existant), les armures n'en portent pas ; les detail_fields des popup
unissent les deux (Base, CA, Mod dex, Solidité, pénalités, Force,
Catégorie, Groupe). MÉCANISME RETRAIT : `STUFF.OBSOLETE_KINDS = {
"shield": "armor" }` remapped au CONSTRUCTEUR de CHARACTER.Stuff —
les saves du Round 64 qui portent kind "shield" re-lisent en armures
(une carte écrite a la main par kind retiré, elle survit aux
re-scrap et aux futurs remaniements — le glyphe 🛡 part des ICONS).
Scénario réaligné : le bouclier se pique des OPTIONS DES ARMURES (le
premier porteur de Solidité), posé par le type Armures, sa ligne
porte CA bonus et Solidité. Validé par run headless complet :
112 OK / 0 ECHEC.
Round 67 = retour utilisateur : la catégorie des armures se lit
« Armures/Boucliers » et son glyphe est le BOUCLIER 🛡 (le gilet 🦺
ne se reconnaissait pas — la catégorie fusionnée parle par son
bouclier, son icône suit). Validé par run headless complet :
112 OK / 0 ECHEC.
Round 57 = alignement titres/cellules + fin du sous-total entreposé
(retour utilisateur) : (a) les colonnes ÉTROITES (Qté, Encomb.)
partagent le CENTRAGE entre l'entête et les cellules (`.stuffs-col-*`
porte le `text-align: center`, l'input de quantité et la valeur
d'encombrement suivent) — titre et valeur tombent au même axe dans la
même piste, plus de décalage perçu ; (b) la section Entreposé
n'affiche PLUS sa somme d'encombrement (demande utilisateur : le
sous-total du Round 50 partait, seul le total PORTÉ de la barre reste,
`.stuffs-section-title-bulk` supprimé avec son rendu et ses asserts).
Validé par run headless complet : 111 OK / 0 ECHEC.
Round 68 = onglet BIBLIOTHÈQUE (demande utilisateur : regrouper toutes les
informations de consultation des ascendances/classes/dons/sorts/équipement
dans l'ancien onglet Dons, en gardant l'affichage existant). Décisions
actées après maquettes validées : (1) nom « Bibliothèque » ; (2) la CASE
À COCHER des dons DISPARAÎT (consultation pure — la sélection des dons
vit déjà dans Progression, `event__gift__toggle` et son case du
personnage partent, le domaine `CHARACTER.Gifts` RESTE tel quel : la clé de
save `gifts` ne bouge pas) ; (3) sujets v1 = Dons, Sorts, Équipement
(l'onglet Sorts — répertoire du personnage + emplacements — reste un
onglet séparé, ce n'est pas la même chose ; les archétypes = phase 2 ;
ascendances/héritages/historiques à suivre) ; (4) sujet par défaut à
l'ouverture = Dons. Design : une RANGÉE DE PUCE DE SUJET en tête (même
langage visuel que les chips de type existantes, sujet actif peint +
gras, un point par ligne dans les maquettes), les chips de type et la
recherche suivent DESSOUS (par sujet), la même anatomie de carte pour
tous les sujets (nom, « ? », tags, ligne clé si le dataset la porte,
prérequis pour les dons, description clampée à 4 lignes — le scraped
porte du HTML, la carte affiche du texte plein, la popup garde le
balisage). Domaine : `sheet/js/library/constant-library.js` (namespace
`LIBRARY`, ajouté au `.jshintrc`) — `SUBJECTS` (ordre des puces +
placeholder de recherche), `FEAT_TYPES` (les chips de l'ancien Dons),
`FEAT_POPUP_CATEGORIES` (catégorie de popup par type de don — les dons
GÉNÉRAUX n'en ont pas : pas de « ? » sur leurs cartes, verrouillé par
scénario). `CHARACTER.LibraryWindow` (`library_window.js`, git mv depuis
`gifts_window.js`, NAME `library_sheet`, label « Bibliothèque ») : état
de vue sur la fenêtre (`current_subject` / `filter_type` /
`search_text`), `computeContent` vide et reconstruit sujets + filtres +
liste au clic d'onglet ET au changement de sujet (le changement RESET
chip et recherche — vue vierge par sujet, verrouillé par scénario) ;
sujet Dons = TOUS les dons, SANS filtrage par le personnage (décision
utilisateur : la Bibliothèque montre tous les dons, pas seulement ceux
accessibles — `_collectFeatSources` sans paramètre : généraux, classe,
ascendance, compétence, dons d'archétype de TOUS les archétypes), sections
Niveau ; sujet Sorts = `SPELLS.getSpellListData()` (770 sorts), sections
par nature (Tours de magie, Rang N, Focalisés, Rituels), popup spell
existante par « ? » ; sujet Équipement = `STUFFS` (3309 entrées) à
plat, chips Tous + `STUFF.KINDS`, ligne clé Niveau/Encomb./Prix
présent-si-existant, popup item existante (cache `stuff__<nom>`). Les
paramètres de popup ne s'embarquent JAMAIS inline (apostrophes) : le
« ? » de chaque carte lit `data-value`/`data-category` de lui-même. CSS
renommé D'UNE TRAITE : `sheet_gifts.css` → `sheet_library.css`, classes
`gifts-*`/`gift-*` → `library-*` (la palette brute du fichier Dons est
conservée : c'est l'affichage que l'utilisateur aime, le futur pass
variables viendra avec le renommage kebab-case du reste) ; ajout
`.library-subjects`/`.library-subject-btn` (+active),
`.library-card-key-line`, `.library-card-info`, tags `--spell`/`--stuff`,
suppression `.gift-checkbox`/`.gift-row--selected`. Scénario
`scenario_bibliotheque.js` (5 tests, suite indépendante de
consultation, position : après `scenario_emplacements`, avant
`scenario_save_fichier`) : sujets rendus + défaut Dons + AUCUNE case à
cocher, dons chips + recherche + don général sans « ? », sorts sections
par nature + popup par « ? » refermée PAR LE FOND de l'overlay
(règle Round 45), équipement chips + recherche aux accents réels +
ligne clé + popup item, changement de sujet = vue réinitialisée.
`scenario_onglets` réaligné (libellé « Bibliothèque », ordre, classes
`.library-*`). PIÈGE de l'agent : le process manager du run headless
attache un PTY — Edge détecte un terminal sur stdout, entre en mode
terminal et ne dump JAMAIS avec `--dump-dom` (le budget de temps
virtuel s'écoule sans fin) ; le run passe par un `Start-Process`
PowerShell SANS PTY avec redirections fichier, et les redirections
s'écrivent en chemins Windows complets (`C:\...`), pas en chemin
git-bash (`/c/...` devenait un nom de fichier cabossé). Validé par run
headless complet : 124 OK / 0 ECHEC (run utilisateur à confirmer).
Round 69 = bibliothèque, deux retours utilisateur : (a) FILTRE PAR
TRAIT — la rangée de filtres de chaque sujet porte UN SECOND CHAMP DE
RECHERCHE (`.library-search-trait`, même gabarit visuel que la
recherche par nom, placeholder `LIBRARY.TRAIT_SEARCH_PLACEHOLDER`)
qui matche les TRAITS portés par les cartes du sujet actif (n'importe
lequel des traits contient le texte, insensible à la casse, COMBINÉ en
ET avec le nom et la chip de type) ; l'état vit sur la fenêtre
(`trait_search_text`, réinitialisé au changement de sujet comme le
nom — vue vierge par sujet, verrouillé par scénario) ; PIÈGE perf : les
traits d'un sort viennent de l'accesseur par nom (balayage complet de
la carte du dataset) — le filtre sort ne les requiert QUE quand le
champ trait est posé, jamais à vide. (b) SUPPRESSION DU « ? » — comme
toute la carte vit INLINE (description clampée à 4 lignes), le « ? »
de popup doublonnait l'information : il part de TOUTES les cartes
(`_buildCard` ne rend plus d'info, `LIBRARY.FEAT_POPUP_CATEGORIES`
supprimé faute de consommateur, `.library-card-info` part du CSS) — les
popups d'information restent accessibles depuis leurs fenêtres
d'origine (Progression pour les dons, répertoire Sorts, Équipement,
zones de jets). Scénario réaligné : le « ? » s'asserte ABSENT, la
recherche de trait se teste sur les trois sujets (dons chip Généraux +
« général », sort par le premier trait du premier sort du dataset —
comptes CALCULÉS du dataset, jamais figés, équipement par le trait
`STUFF.CONSUMABLE_TRAIT`), le test 5 vérifie les DEUX champs vides
après un changement de sujet. Validé par run headless complet :
124 OK / 0 ECHEC (run utilisateur à confirmer).
Round 70 = bibliothèque, FILTRES CUMULATIFS (demande utilisateur :
« je filtre sur le trait homme-rat, j'appuie sur Entrée, le filtre
s'affiche en haut en tag, j'en rajoute un autre qui sera un ET, pareil
pour le nom du don »). Les deux zones (nom, trait) COMMITENT PAR
ENTRÉE UNIQUEMENT (fin du filtrage à la frappe — un geste = un tag) :
la valeur brute (trimmée, dédupliquée) devient UN TAG dans la RANGÉE
DES FILTRES POSÉS (`.library-active-filters`, entre la barre de
filtres et la liste, `.library-active-filters:empty { display: none }`
— la rangée n'existe dans le flux que si elle porte des tags ; label
« Filtres : » discret, tags nom `--name` / traits `--trait` en couleurs
deux tons de la palette, chaque tag porte son « × » qui retire LUI
SEUL le filtre). Les tags se combinent en ET CROISÉ AVEC LA CHIP de
type : les filtres nom s'appliquent TOUS (le nom doit contenir chaque
texte — un multi-mots), les filtres trait s'appliquent TOUS (chacun
doit être porté par AU MOINS UN trait de la carte) ;
`name_filters` / `trait_filters` vivent sur la fenêtre (tableaux,
réinitialisés au changement de sujet, vue vierge par sujet — verrouillé
par scénario). PIÈGE perf reconduit du Round 69 : les traits d'un sort
ne se lisent du dataset QUE quand des filtres de trait sont posés
(l'accesseur balaye toute la carte). Scénario réaligné : le commit se
geste par `dispatchEvent( new KeyboardEvent( "keydown",
{ "key": "Enter" } ) )` (même events que le clavier réel), les comptes
attendus restent CALCULÉS du dataset, le × restaure le compte d'avant
(dons : trait général + nom animal + nom zzzzz qui vide la liste +
retrait), le changement de sujet asserte la rangée VIDE. Validé par
run headless complet : 124 OK / 0 ECHEC (run utilisateur à confirmer).
Round 71 = bibliothèque, deux retours utilisateur : (a) l'ENTRÉE ne
marche pas sur MOBILE/TABLETTE (les claviers virtuels n'émettent pas
toujours le keydown Enter) — un BOUTON « + » vit à côté de la zone de
filtre (`.library-search-commit`, title « Poser le filtre », même
stylage que les chips) et commite AUSSI la valeur de la zone ; les deux
gestes (Entrée, +) partagent la méthode privée `_addSearchFilter` —
toujours pas de filtrage à la frappe, un geste = un tag.
(b) UNE SEULE ZONE DE FILTRE (retour utilisateur : le filtre ne
cherchait pas le CONTENU du texte, et « ne faire qu'un filtre (titre,
trait, contenu) serait cool ») : les deux zones (nom, trait) et
`LIBRARY.TRAIT_SEARCH_PLACEHOLDER` DISPARAISSENT (supprimés faute de
consommateur), un tag posé matche le NOM, un TRAIT OU le TEXTE de la
carte (sémantique OU par filtre, ET entre tags, chips de type toujours
croisées) ; le texte cherché des dons = la description COMPLÈTE aplatie
(les tableaux scrapés mélangent chaînes et tableaux,
`_formatFeatSearchText`), celle des sorts et objets = le scraped
strippé par `_formatScrapedDescription` — la carte n'AFFICHE que le
premier paragraphe clampé, mais un mot des paragraphes cachés fait
toujours passer la carte (recherche de contenu, pas recherche de
l'affiché). `search_filters` remplace les deux tableaux par sujet,
tags en TON UNIQUE (`--name`/`--trait` partent du CSS). Piège perf
reconduit : les traits d'un sort ne se lisent du dataset QUE si des
tags sont posés. Scénario réaligné : une seule zone (compte
d'inputs), le bouton « + » testé par le GESTE RÉEL du tactile, un tag
posé par TRAIT (Entrée), par NOM (+) et par CONTENU (Entrée, « rongeur
» cité par la seule description de Animal de compagnie — comptes
CALCULÉS par le matcher reconstruit côté test). Validé par run headless
complet : 124 OK / 0 ECHEC (run utilisateur à confirmer).
Suite Round 71 (retour utilisateur : « dans le don Abajoues j'ai le
trait “ Ascendance ” et je ne peux pas le filtrer ») : le « Ascendance
» de la carte est le TAG DE TYPE (la source du don), PAS un trait
scrapé — les traits d'Abajoues ne portent que « Homme-rat », et la zone
de filtre ne cherchait que nom/traits/contenu. CORRECTIF : le TAG DE
TYPE devient cherchable — le matcher gagne un 4e champ `type_text`
(libellés de `LIBRARY.FEAT_TYPE_LABELS` écrite à la main — les chips
parlent au pluriel « Généraux », la carte au singulier « Général » ;
le nom d'archétype du don d'archétype voyage avec, le type d'un sort =
`SPELLS.getFullTypeLabel`, le type d'un objet = le label du kind du
classifieur via `_getStuffTypeText`). Le test verrouille le parcours
réel de l'utilisateur : chip Ascendance + tag « ascendance » = TOUS
les dons d'ascendance gated par la race posée (compte CALCULÉ du
dataset + race courante, la suite court après scenario_emplacements qui
laisse un Elfe), le tag `--race` visible sur la carte — RÈGLE : un tag
AFFICHÉ sur une carte doit être cherchable par le filtre texte, un
affichage qui ne se filtre pas est un bug. Validé par run headless
complet : 125 OK / 0 ECHEC (run utilisateur à confirmer).
Round 72 = même règle, la LIGNE CLÉ (retour utilisateur : « le filtre par
le prix n'a pas l'air de marcher pour les équipements ») : le prix vit
sur la ligne clé « Niveau X — Encomb. Y — Prix Z » qui n'était PAS dans
les champs cherchés — la carte affichait une donnée infiltrable, encore
le bug de la règle du Round 71. CORRECTIF : le matcher gagne un 5e champ
`key_line_text` ; le FORMAT de la ligne clé des objets quitte la
fenêtre pour le DOMAINE — `STUFFS.getKeyLineText( entry )`
(`constant-stuff.js`, l'accesseur garde le format « Niveau/Encomb./Prix
» joints par « — », chaîne vide sinon) — la carte, le matcher et les
TESTS lisent le MÊME format (le formateur local
`_formatStuffKeyLine` de la fenêtre part) ; la ligne clé des sorts (le
« Coût ◆◆ » de la carte) passe au matcher dans le même mouvement, les
dons n'en portent pas (chaîne vide). Le test verrouille le parcours
utilisateur : tag « PRICE de Épée longue » (compte CALCULÉ du dataset
par le matcher reconstruit à 5 champs, tag visible puis compte
exact) ; par ricochet « encomb » et « niveau » filtrent aussi (même
ligne clé). Validé par run headless complet : 125 OK / 0 ECHEC (run
utilisateur à confirmer).

Round 73 = bibliothèque, LE BOUTON « + » des cartes (demande utilisateur :
« rajouter un bouton plus pour le rajouter aux sorts et aux équipements.
Pour les dons je ne sais pas comment faire, une idée ?? »). Les cartes de
sort et d'équipement portent un bouton `library-card-add` en fin de
top-line qui AJOUTE la carte AU DOMAINE du personnage par LE PLAT DES
POPUPS D'AJOUT existant — `event__spell__add` /
`event__stuff__add` (déjà routés contrôleur → personnage → domaine →
broadcast aux fenêtres, scénarios sorts/equipement compris) : ZÉRO
nouveau événement, la fenêtre Bibliothèque n'écrit RIEN elle-même, les
règles de possession restent au domaine (`addSpell` no-op sur un sort
possédé — un répertoire est un ensemble ; `addStuff` empile les
consommables, no-op sur le reste). Les params voyagent en DATA
ATTRIBUTES du bouton, jamais inline (les noms portent des
apostrophes) : `data-value` le nom, `data-kind` le type DU
CLASSIFIEUR, `data-location` le `STUFF.DEFAULT_LOCATION` ; les deux
fenêtres de destination (Sorts, Équipement) se rafraîchissent par le
broadcast du personnage SEUL — la fenêtre Bibliothèque ne re-rend
pas ses cartes au clic. Les dons restent en consultation pure : la
proposition de possession (domaine `CHARACTER.Gifts` existant,
marqueur doré, puce « Mes dons ») attend la décision utilisateur
(règle maquette-avant-code), `card_data["add"]` absent = pas de
bouton. PIÈGE de scénario : les suites sorts et emplacements courent
AVANT la bibliothèque — le test pique la PREMIÈRE carte NON POSSÉÉE
(`TEST_libraryFirstUnownedAddButton` : la carte possédée masquerait le
geste d'ajout, son no-op est le comportement asserté par ailleurs) ;
pour l'équipement le pick saute AUSSI les consommables (le second clic
doit rester un no-op, pas un empilage). Verrous : bouton ABSENT des
cartes de dons (test 1), ajout au répertoire + rendu de la fenêtre
Sorts + non-duplication (test 4), ajout à l'inventaire + type du
classifieur + emplacement par défaut + rendu de la fenêtre Équipement
+ non-duplication (test 5) ; le save_fichier suivant RESETe — les
ajouts du test ne polluent pas la suite.

Round 74 = bibliothèque, deux retours utilisateur sur le « + » des
cartes : (a) LE STYLE — le bouton `library-card-add` ne portait pas la
recette des « + » des fenêtres Sorts/Équipement (dégradé hex hors
palette) : il prend LEUR recette exacte (`--g-gold`, bord
`--c-gold-light`, `--r-sm`, texte `--c-text-dark`, hover
`--c-gold-light`), mêmes proportions (`min-height: 22px`, `padding:
0 10px`), plus `margin-left: auto` pour le pousser en fin de
top-line ; (b) LA BASCULE — le « + » ne laisse PAS l'utilisateur sur
la Bibliothèque : l'onglet de destination prend la main après
l'ajout (`CHARACTER.LibraryWindow.goToSheet( window_name )`,
statique : le MÊME tour qu'un clic d'onglet réel — recherche de
l'onglet `.gs-window-element-V2[data-name=...]`, `window_name` +
`window_group_name` en params, `MANAGER.EventManagerV2.
clickOnWindowNavigation` — donc le plat
`click_on__window_navigation__done` part AUSSI, la fenêtre activée
recalcule son contenu par la voie ordinaire). Le `goToSheet` vit en
chaîne dans le onclick inline APRÈS le plat d'ajout : l'ajout
traverse le bus, la bascule est un geste UI pur (le nom de fenêtre
embarqué est une CONSTANTE de code, pas une donnée — la règle
« jamais de valeur inline » vise les valeurs à apostrophes). PIÈGE
évité : `setActiveWindow` est synchrone dans le lib — les asserts du
scénario lisent `windows.getActiveWindow().getName()` immédiatement
après le clic, la visibilité des panneaux (phase au tick suivant)
n'y change rien.

Round 75 = LES BOUTONS DES POPUPS D'ÉDITION PASSENT EN BAS (retour
utilisateur sur la popup « Modifier un sort » dont les trois boutons
chevauchaient le titre — décision utilisateur : « pour TOUTES ces
popups, les boutons en bas de la popup »). La structure DOM CHANGE :
la rangée `.popup-up-actions` quitte le `.title` et devient le
DERNIER ENFANT du conteneur `.edition-property-popup` (l'ordre
d'appel des `SERVICE.DOM.addElementTo` EST l'ordre du DOM — les
actions se construisent APRÈS le corps), dans les CINQ générateurs :
`popup.js` (`POPUP.PropertyEdition` — les popups d'édition de
champs : ascendance, classe, archétype, emplacements...), `spell-add-
popup.js`, `spell-edit-popup.js`, `stuff-add-popup.js`,
`stuff-edit-popup.js`. La règle de base VIT DANS popup.css (le
conteneur `.edition-property-popup` est déjà une colonne flex) :
`.popup .edition-property-popup .popup-up-actions { display: flex;
justify-content: center; margin-top: var(--s-lg) }` — les sélecteurs
des boutons (.button, .popup-up-valid, .popup-up-cancel, :hover)
perdent `.title ` au passage. L'override du Round 63 (stuffs edit :
`.title` en flex column + actions static SOUS le titre) est
SUPPRIMÉ avec son commentaire — la base résout toutes les popups,
plus de guerre de spécificité (popup.css charge après les feuilles de
fenêtre, mais la base n'a plus de `position: absolute` à battre).
Les boutons « Retirer » gardent leurs stylages scopés
(`.spells-edit-popup-remove-button`, `.stuffs-edit-popup-remove-
button` — ils héritent du socle .button par `.popup-up-actions
.button`). Verrous scénario : la rangée DERNIER ENFANT du conteneur,
plus rien dans `.title` (scenario_sorts + scenario_stuffs, tests
roue crantée) ; les requêtes de boutons par classe des autres
scénarios survivaient déjà (ascendance, classe, archétype,
emplacements).

Round 76 = INCIDENT RUN HEADLESS (retour utilisateur : « a chaque
fois que tu modifie le code, le navigateur entier se ferme ») : le
run de validation headless tuait TOUS les processus Edge de la
machine par `taskkill /IM msedge.exe /F` après le dump — la session
de navigation de l'utilisateur (localhost:63342) était une victime
collatérale, fermeture complète du navigateur a chaque run. La
procédure devient UN OUTIL DURABLE : `sheet/tools/
run_headless_tests.ps1` — (a) Edge lance avec un PROFIL DÉDIÉ
`--user-data-dir=.tests_edge_profile` (le run ne délègue JAMAIS à
la session de l'utilisateur, ni ne la touche) ; (b) le kill vise
UNIQUEMENT les processus dont la ligne de commande porte CE profil
(le nom d'image est INTERDIT : le filtre matche les `msedge.exe`/
`cmd.exe` porteurs du chemin du profil — une requête de diagnostic
contenant le chemin se matche ELLE-MÊME, d'où le filtre de nom en
plus) ; (c) trois pièges PS découverts au montage : `Start-Process
-RedirectStandardOutput` BLOQUE jusqu'a la sortie du fils (et Edge
headless ne sort JAMAIS seul après son `--dump-dom` — le lancement
passe par `cmd /c start "" /b ... > dump 2> err` : cmd rend la main
immédiatement, les poignées du dump appartiennent a l'arbre Edge) ;
la lecture du dump PENDANT l'écriture exige un `FileStream` en
partage ReadWrite (un `OpenRead` exclusif crashe sur le verrou du
rédacteur) ; le `taskkill` des enfants déjà morts (le `/T` du
parent les a pris) écrit sur stderr et `$ErrorActionPreference =
"Stop"` avorte le script sur NativeCommandError — le kill passe
par `cmd /c "taskkill ... > nul 2>&1"`. Le kill d'une arbre
RÉSIDUELLE d'un run précédent court EN TÊTE du script (elle tient
le dump ouvert, le `Remove-Item` cracherait). Usage :
`powershell -NoProfile -ExecutionPolicy Bypass -File
sheet/tools/run_headless_tests.ps1` → lance, attend la fin du dump
(`</html>` en queue de fichier), tue SON arbre, imprime
`REPORT: <titre>` (dernier run : 125 OK / 0 ECHECS). Artefacts
ignorés par le nouveau `.gitignore` : `.tests_dom_dump.html`,
`.tests_dom_err.txt`, `.tests_edge_profile/` (le profil survit
entre les runs, démarrage plus rapide).

Round 77 = FIN DE L'ONGLET NIVEAU, LE CALCUL PV DEMENAGE (demande
utilisateur : « je pense que l'onglet niveau ne sert plus à rien. Par
contre j'aimerai ne pas perdre le calcul des points de vie. À mettre
dans l'onglet Progression », décision 1 de la maquette : « ne mettre
QUE LA POPUP quand on clique sur le total de pv », décision 2 :
niveaux désactivés ABSENTS du détail, décision 4 : la table
« Compéténce » du vieux mécanisme d'origine part avec l'onglet — les
DONNÉES restent dans le save du domaine). La FENÊTRE
`CHARACTER.LevelWindow` (`level_window.js` + `sheet_level.css`,
supprimés) et son GATING classe disparaissent (les appels
`setVisibilityWindowState(..., LevelWindow.NAME)` de character.js et
character_windows.js partent — Progression reste gated RACE, Round 39)
; la navigation passe à 7 fenêtres (Général, Équipement,
Caractéristiques, Bibliothèque, Sorts, Ajustements, Progression). Le
CALCUL ne bouge pas : `computeTotalLife` vit sur le personnage
(domaine), il alimente `CHARACTER.Health` (max PV du Général). La
PIÈCE RÉCUPÉRÉE : le total PV s'affiche OÙ l'utilisateur le clique —
(1) une ligne `Points de vie : N` en tête de la Progression
(`level-up-life-total`, ne se rend que si l'historique de niveaux est
non vide) qui SUIVRA les rebuilds, (2) la zone PV du Général
(`hp-display`, cursor pointer) ; « cf 1) » de l'utilisateur : les DEUX
clics ouvrent la MÊME POPUP `event__show_information__health` (liste
POPUPS du contrôleur Main), catégorie `health` reconstruite à chaque
ouverture (le patron des spell_slots : total + une ligne par source,
données par `CHARACTER.Health.getInformationData( character_object )`
— le mod CON par niveau actif côté classe « Niveau N — Classe », les
PV de départ de l'ascendance UNE fois, niveaux désactivés absents ;
uuid `character__health`). Colonnes mortes de l'ancienne table non
migrées : « Total » (répétait Classe + Char), « Bonus suppl. »
(`lvl.bonus` n'existe pas sur l'entrée — toujours vide), « Actif »
(l'interrupteur vit sur les blocs Progression). Domaines INTACTS :
`level/level.js` (Level + detectType + LEVELS.KEYWORDS) et
`levelup/4-level-history-skills.js` restent (le save `skills` des
vieux fichiers survit). SCÉNARIOS réalignés : onglets 7 + ordre sans
Niveau + test « Niveau = disabled » supprimé ; classe : le test
« onglet Niveau re-active » devient la ligne PV + popup ( RUNNING +
fermeture par uuid) ; niveaux/niveaux_multiple : les relectures de
la life-table remplacées par la POPUP (sources actives seulement,
classe d'origine citée, total croisé au domaine, popup refermée par
l'uuid à chaque test — règle Round 45) et la désactivation verrouille
l'ABSENCE du niveau désactivé du détail ; reset : l'entrée Niveau de
la liste part ; multiclasse : docstring. PIÈGE d'édition (Round 77) :
un edit sur character.js a AVALÉ le label
`case "event__level_up__remove_level":` en supprimant la ligne de
visibilité — le body du case devenait du code mort après le `break`
précédent : après un edit de suppression SANS relecture locale, on
vérifie les `case` voisins. PIÈGE de scénario (trouvé au premier
run : 22 ECHECS) : refermer une popup par `MANAGER.EventManagerV2
.doActionAfter( { stopPropagation... }, 'event__popup__close', ... )`
avec un événement FABRIQUÉ ne route PAS — le close ne s'applique
jamais, la popup reste RUNNING et TOUTES les suites suivantes qui
lisent le premier `.popup-overlay[data-current-phase='RUNNING']`
tombent dessus (« obtenu : Points de vie » partout) ; le patron
établi est `CONTROLLER.Main.doActionAfter( "event__popup__close",
{ "param__popup__uuid": ... } )`. COROLLAIRE : les popups
RECONSTRUITES (pattern spell_slots — removeContent + re-open)
laissent leurs CLONES DOM cachés derrière elles, tous porteurs du
même uuid — une requête par uuid attrape le PLUS ANCIEN, il faut la
scoper `[data-current-phase='RUNNING']`. Validé par run headless via
l'outil du Round 76 : 124 OK / 0 ECHEC (124).
Round 78 = FIN DE L'ONGLET CARACTÉRISTIQUES, LE CONTENU FUSIONNE EN TÊTE
DE LA PROGRESSION (demande utilisateur) : le bloc
characteristics vit en tête de la fenêtre Progression, l'ancien onglet
disparaît (6 fenêtres : Général, Équipement, Bibliothèque, Sorts,
Ajustements, Progression). Décisions utilisateur actées : (1) le badge
de l'onglet vaut la SOMME des compteurs du contenu (« la règle doit
rester simple ») — les warnings des caractéristiques s'AJOUTENT à ceux
des lignes levelup (le choix libre d'Elfe se voit sur l'onglet
Progression), les scénarios attendent dynamiquement `getCounterValue(
WARNINGS )` des caractéristiques en plus de leurs comptes de lignes ;
(2) le titre « Caractéristiques » du bloc reste ; (3)
`CHARACTER.LevelUpGlobalWarning` (`level-up-global-warning.js`) est
SUPPRIMÉ (les badges suffisent), la ligne PV
`level-up-life-total-value` vit dans la BARRE de progression
`.level-up-class-bar` (conteneur dédié : la barre porte la ligne PV +
le sélecteur `.level-up-class-selector`, code propre demandé).
Code supprimé : `characteristics_window.js` + `level-up-global-warning.js`
(balises des DEUX index.html/tests.html), le gating
`setVisibilityWindowState(..., CharacteristicWindow.NAME)` de
character.js et character_windows.js (`CHARACTERISTICS.WINDOW_KEY =
"characteristic_sheet"` dans constant_divers : l'ANCIEN nom de fenêtre
reste la clé de rendu du dispatch `event__compute__html` — les
sous-composants FinalValue/ModifierValue/ConfigurableValue et
ComponentInterface routent dessus, ce n'est PLUS un nom de fenêtre).
Le CSS `sheet_characteristic.css` se re-scope
`.property-tab-pane[data-name="levelup_sheet"]` (le bloc vit dans le
panneau Progression) ; les styles `.level-up-global-warning` partent de
`sheet_levelup.css` ; la barre `.level-up-class-bar` vit dedans.
Le bloc characteristics se construit UNE fois dans
`computeHtmlWithData` (le conteneur recharge ses compteurs vers la
NOUVELLE fenêtre : `characteristics.setCountersParent( window )`) et
SURVIT aux vidages de la cible — la fenêtre vide sa cible à chaque
activation et re-appende le bloc vivant.
PIÈGE de lib (crash au boot) : les classes fenêtre posent
`initSpecific: WINDOW_V2.ElementFromData.initSpecific` — la propriété
du CONSTRUCTEUR vaut undefined à l'évaluation, c'est
`SERVICE.CLASS.addPrototype( Fenêtre, WINDOW_V2.ElementFromData )` en
fin de fichier qui COPIE la vraie méthode (l'enfant undefined est
remplacé) ; un `initSpecific` CUSTOM (StuffsWindow et son compteur
bulk) n'est PAS remplacé et doit appeler
`WINDOW_V2.ElementFromData.prototype.initSpecific.call(...)` — JAMAIS
la propriété du constructeur (undefined → « Cannot read properties of
undefined (reading 'call') » au premier `new`).
Scénarios réalignés : onglets (6 fenêtres + ordre sans Caractéristiques,
l'assert DOM descend à 6), reset (l'onglet Caractéristiques part de la
liste), ascendance (le test gating devient « caractéristiques en tête
de la Progression »), caracteristiques + caracteristiques_classe
(retarget `characteristics_window.js` → levelup_window.js, les assertions
de badge lisent le badge de l'onglet Progression), levelup_magicien (les
4 compteurs d'onglet prennent `+ getCounterValue( WARNINGS )` des
caractéristiques — le test « tout validé → badge vide » devient « badge
= warnings des caractéristiques seuls », on ne POSE PAS le choix libre
dans cette chaîne : le mod INT bougerait les comptes en cascade).
Validé par run headless (outil du Round 76) : 131 OK / 0 ECHEC,
stabilisé sur DEUX runs consécutifs.

Round 79 = HISTORIQUES (demande utilisateur : « on [n'a] pas les
historiques dans la page, il me faut pouvoir les choisir » — l'ancien onglet
Niveau qui les affichait est parti au Round 77, les 68 données de
HISTORICS.ENUM restaient orphelines). Décisions actées par l'utilisateur
après maquettes : (1) le choix passe par la BIBLIOTHÈQUE (patron Archétype,
pas une popup d'édition) ; (2) le champ vit dans le Général SOUS PV ;
(3) AFFICHAGE SEUL en v1 — les compétences qualifiées et les bonus de
caractéristiques ne s'appliquent à RIEN (aucune contribution maîtrises,
aucun bonus forcé) ; (4) le don de compétence de l'historique s'affiche SUR
LA CARTE (ligne « Don : … »), rien dans la Progression ; (5) le boost du
choix libre (FRE) se pose À LA MAIN dans Ajustements : `characteristic_boost`
rejoint ADJUSTMENT.KINDS (sélecteur des SIX caractéristiques PAR LIBELLÉ —
« Force », pas « FOR » : l'entrée se lit en prose, la carte label→clé vivra
avec la consommation), la décision pendante du Round 37 est tranchée.
Le champ `CHARACTER.Historic` (historics.js réécrit d'une traite) suit le
modèle Archetype EXACTEMENT : enfant du personnage, save clé `historic`
(string), input readOnly du Général câblé `event__historic__goto_library`
→ `LibraryWindow.goToHistoricsSubject` (pending subject + filtre du nom
courant, vide sinon), le « + » de la carte émet `event__historic__select`
(le second clic VIDE le champ, l'Aucun de la popup disparue) et bascule sur
le GÉNÉRAL (le champ du choix y vit ; l'Archétype bascule sur la Progression
parce que ses sections y vivent). Carte : ses lignes un point par ligne
(compétences « Religion — SAG », le don, « Bonus : INT ou SAG ou libre »
— FRE lit « libre »), TOUT cherchable (règle Round 71), tag de possession
« Mon historique » (`.library-tag--owned`). FOSSILS : les vieux fichiers
portent l'historique DANS le tableau `skills` de l'entrée de niveau (forme
du a9b2… réel : `{ origin: "class", "historic": "Acolyte" }`) — la
relecture le migre vers le champ (case `levels_history`, même patron que
l'archétype embarqué des vieilles classes). PURGE de la vieillerie partie
avec la popup d'édition remplacée : `HISTORICS.WindowGroup` (windows_group),
le case HISTORICS de `POPUP.PropertyEdition`,
`LevelsHistory.getSpecialContent` — le vieux mécanisme `skills` des entrées
SURVIT tel quel (Round 77). Scénario `scenario_historiques.js` (6 tests,
suite indépendante après scenario_bibliotheque) : champ câblé sur page
vide, sujet Bibliothèque + filtre vide, filtre + choix + bascule + lignes
de la carte, recherche par contenu (compétence, DON, ligne BONUS — les
comptes se CALCULENT par le matcher reconstruit au format exact des lignes,
jamais figés), save → relecture + migration fossile (fixture minimale
class + levels_history au format du vieux fichier), second + vide le champ.
scenario_ajustements passe à 7 sections + un test ajout boost (re-requête
du panneau APRÈS le + : le re-rendu tue la référence de section, et retrait
en fin de test pour laisser la suite propre). PIÈGE du run : un filtre de
test « int ou sag » doit matcher la LIGNE-telle-qu'affichée — un matcher
test qui pousse les colonnes en éléments séparés ne voit jamais « INT ou
SAG » joints de « ou ». Validé par run headless (outil Round 76) :
144 OK / 0 ECHEC, stabilisé sur DEUX runs consécutifs.

Round 80 = ONGLÉT COMBAT COMPLET (demande utilisateur : « finir l'onglet
combat avec tout ce qui est nécessaire… ne me demande rien, mets tout ce
qui est nécessaire pour le combat » — carte blanche AGENT, maquette
interne seule, design acté par l'agent au fil du chantier) :
`CHARACTER.Combat` (`sheet/js/combat/combat.js`, classe de CALCUL PUR —
personnage en 1er paramètre, aucun rendu, patron `Masteries`, vit hors
des `children`, état dérivé non sauvegardé) + cartes
`COMBAT.*` (`constant-combat.js`). Contenu de la fenêtre
(`combat_window.js`, après Général/Équipement dans la navigation) :
bande PV (inchangée, journal + modales), zone RÉFÉRENCE (Vitesse =
`race.speed`, Initiative = jet Perception, Classe d'armure cliquable →
popup `event__show_information__armor_class`, catégorie `armor_class`
reconstruite à chaque ouverture, patron Health), les 3 sauvegardes,
tableau ATTAQUES (mains nues TOUJOURS + chaque arme ÉQUIPÉE, colonnes
grille partagée Arme/Rang/Mod/Jet/Dégâts, « ? » par arme → popup item
par data-value), zone INCANTATION conditionnelle (Attaque de sort + DD
des sorts, rendue seulement si rang `spell_attack`/`spell_dc` existe),
Journal. CALCULS : CA = 10 + DEX plafonné par « Mod. de dex. max. » de
l'armure portée + bonus « CA bonus » + bonus de rang du slot
`defense__unarmored` sans armure / de l'armure sinon (plusieurs armures
portées → MEILLEUR bonus) ; les boucliers (Groupe « Bouclier », pas de
CA bonus) ne comptent JAMAIS dans la CA — leur ligne vit dans la zone
ÉQUIPEMENT. Attaque = niveau + caractéristique (Groupe « Bombe » ou
champ « Portée » → DEX ; trait « Finesse » → DEX ; sinon FOR) + bonus
de rang du slot par « Catégorie » scrapée (simple/de guerre/évoluée →
`attack__simple/martial/advanced_weapons`, Bombe →
`attack__alchemical_bombs`, mains nues → `attack__unarmed`, dégâts
« 1d4 contondant » écrit à la main). Incantation : clé = premier choix
non-FREE du characteristics_bonus de la classe de plus haut niveau ;
Attaque = niveau + mod + bonus, DD = 10 + les mêmes. Rafraîchissement :
à l'ACTIVATION de l'onglet + sur les events stuff que la fenêtre
possède (add/remove/set_location) + modales PV — JAMAIS sur les events
levelup (la fenêtre Combat vit AVANT le LevelUpWindow dans le groupe,
personnage périmé). Au passage : `STUFFS.hasTrait( name, trait_label )`
(constant-stuff.js) et `popup_renders.js` gagne
`OBJECT.ArmorClassPopupRenderer` (réutilise les classes
`.popup-health-*`). PIÈGE DOMINANT du chantier : `var COMBAT = {}`
INTERDIT en tête de `constant-combat.js` — les namespaces racines vivent
dans `constant.js` et `COMBAT` y existait DÉJÀ (il porte
`COMBAT.DAMAGE_TYPES` dans constant_divers.js, consommé par la modale
Dégâts de Round 79) : la re-déclaration écrasait tout et cassait la
modale (« Script error ») ; un fichier `constant_*` qui ÉTEND un
namespace existant ne le re-déclare pas (même piège que MASTERY).
PIÈGE d'assert : `TEST.ASSERT.equal` est STRICT — textContent (string)
vs domaine (number) exige `"" + domaine`. PIÈGE de chaîne :
scenario_combat posait ses armes par plat et les LAISSAIT posées —
scenario_equipement_complet (fin de chaîne) repose les PREMIÈRES
options du dataset, un doublon non-consommable no-ope et le compte
attendu manque une entrée : le test combat RETIRE ses objets en fin de
test (règle « laisser la suite propre », patron boost du Round 79).
SUITE (retour utilisateur : « il manque l'armure + équipements » — la
feuille finale du dump porte bien la CA et l'attaque de l'arme
ÉQUIPÉE, ce qui manquait était l'AFFICHAGE des pièces) : nouvelle zone
ÉQUIPEMENT après la référence, une ligne de propriété par pièce portée
(`getEquipmentLines` du domaine : Armure = `getWornArmor`, Bouclier =
`getWornShield`, une pièce absente affiche « — », JAMAIS une ligne
manquante — règle « tout s'affiche, tout le temps »), stats formatées
par le domaine (`_formatArmorStats` : CA bonus + Mod. de dex. max. ;
`_formatShieldStats` : Solidité + « CA +2 brandi » — la fenêtre lit,
elle ne calcule pas), « ? » par ligne → popup item par data-value
(patron des lignes d'attaque). `COMBAT.STURDINESS_FIELD` rejoint les
champs scrapés ; la ligne bouclier des attaques part avec son CSS mort
`combat-shield-row` (une protection n'est pas une attaque). PIÈGE de
diagnostic : le rapport compte UNE LIGNE PAR GROUPE enregistré — les
asserts ajoutés dans un groupe existant ne bougent pas le total (147),
leur exécution se vérifie dans le DOM du dump, pas au compte du
rapport. Frontières laissées à l'utilisateur : le bouclier brandi
n'est pas automatique (la ligne cite « CA +2 brandi », la feuille ne
le brandit pas), la finesse = DEX reste le défaut à la main dans
Ajustements, les DÉGÂTS s'affichent sans bonus FOR appliqué, rien ne
se sauvegarde (tout est état dérivé). Validé par run headless (outil
Round 76) : 147 OK / 0 ECHEC, stabilisé sur DEUX runs consécutifs.

Round 81 = FIN DU MULTICLASSE, UNE SEULE CLASSE PAR PERSONNAGE (demande
utilisateur : « enleve le fait de pouvoir avoir deux classes ») : le
seul geste qui posait une 2e classe était le « + » du champ Classe
(popup de sélection + Valider → `addClassFromEdition` ajoute sans
garde) ; le clic sur une ENTRÉE de classe ouvrait déjà la consultation
(`param__class_name` → `is_consultation`) — le correctif unifie : dans
`classes.js` case `event__property_popup__open`, une classe posée
SANS `param__class_name` (le « + ») ouvre AUSSI la consultation
(`!!param__class_name || !this.isEmpty()`) : plus de bouton Valider,
navigation libre en lecture, Quitter ne change rien — le popup de
SÉLECTION ne vit que conteneur vide. Le CHANGEMENT de classe reste
possible par la voie existante : le « − » de la barre de progression
retire le dernier niveau (la classe part à 0 niveaux, `remove_level`
de character.js supprime l'entrée du conteneur et repose les bonus),
puis le « + » rouvre la sélection. Le sélecteur de la barre de
Progression (un tag par classe possédée avec +/−) reste tel quel — une
classe = un tag. Le save reste un TABLEAU de classes (`getDataToSave`
itère le conteneur) et la RELECTURE tolère les vieux fichiers à deux
classes (updateData ajoute tout ce qu'il lit — pas de garde sur les
données de save, la convention des fichiers générés tient toujours ;
la feuille relue porte ses deux classes mais ne peut plus en poser de
troisième). SCÉNARIOS réalignés : `scenario_multiclasse.js` RÉÉCRIT en
verrou « CLASSE UNIQUE » (+ avec classe posée → popup sans Valider,
onglet Guerrier consultable, Quitter → 1 classe, total 1, entrée
Guerrier absente — la suite laisse l'état de scenario_classe intact) ;
`scenario_niveaux.js` perd ses 2 tests Guerrier (le test « suppression
dernière classe » couvre déjà le retrait complet, pré-conditions posées
: Champion 1) ; `scenario_niveaux_multiple.js` test 3 RÉÉCRIT : le
parcours devient Champion 2 niveaux (détail PV citant la classe
d'origine), retrait complet (conteneur vide), nouveau choix Guerrier
(une seule classe à la fois) — le compte du rapport descend à
143 (147 − 4 groupes remaniés). Validé par run headless (outil Round
76) : 143 OK / 0 ECHEC, stabilisé sur DEUX runs consécutifs.

Round 82 = PRIMES DE RACES D'EXTENSION : DEUX LIBRES DANS LE CHOIX + PÉNALITÉ
LIBRE POSABLE (retour utilisateur : race Fetcheline prise, `[DEX, FREE,
FREE]` en characteristics_bonus — « tout à vide avec un plus partout »
au lieu de DEX forcé à 2 et deux libres). RACINE (sondée par un
scénario jetable puis effacé) : le conteneur des choix de
`CHARACTERISTICS.Bonus` déduplone PAR UUID — `add()` de object-interface
remplace l'entrée de même clé, le SECOND FREE écrasait le premier,
`getSize()` valait 2 pour 3 choix, la branche forcée
(`number === getSize()`) ne courait jamais et tout retombait en mode
forbidden avec `setFreeNumber(number)` — DEX jamais forcé, les
vieilles races (au plus UN FREE : Elfe [DEX, INT, FREE]) n'ont jamais
vu le bug. CORRECTIF : `setChoices` donne à chaque FREE répété sa
propre clé positionnelle (le PREMIER garde la clé canonique FREE — le
fallback `getContentByUUID( FREE )` de `event__set_forbidden_bonus`
l'attend, les répétés portent FREE_1, FREE_2...) ; le garde-pied de
la boucle forcée devient `isFreeChoice( key )` (FREE ou préfixe
FREE_) — les placeholders libres ne se forcent jamais. LA PÉNALITÉ
LIBRE (malus `choice [FREE]` du Fetchelin, jamais posable avant) :
le geste vit sur le MOINS de la cellule — `event__ask_place_free_malus`
(caractéristique → conteneur → Bonuses → malus Bonus : le pool vide
n'accepte rien, sinon décrémente et rend `event__place_free_malus_1`
à la caractéristique qui se pose son −2 en phase EDITED, retirable) ;
le retrait par le moins lit le SIGNE de la valeur (une pénalité posée
rend sa place au pool du MALUS, une prime posée au pool du bonus —
`param__is_malus` route le crédit du set/unset dans les Bonuses) ; la
RELECTURE d'un save avec pénalité posée crédite aussi le bon pool
(signe de la valeur dans `event__ask_set_data`). Le MARQUEUR
`data-maluspending` sur la cellule (posé par `_broadcastMalusPending`
des Bonuses à chaque set_object_bonuses / placement / retrait) : la
règle CSS attenue le moins en TO_EDIT (contrat des choix de classe
Champion FOR/DEX, le scénario caracteristiques_classe verrouille le
moins mort) SAUF si le marqueur porte true — le moins n'est actif QUE
quand une pénalité libre attend. PIÈGE de restructuration (3 ÉCHECS
au premier run) : le computeFinalValue partagé en FIN de moreBonus/
lessBonus doit rester partagé — une branche initial_value qui `return`
avant lui fige la valeur finale, et le ECHEC du test amont court-circuite
la suite (l'état de la 2e dépend du 1er). Scénario
`[CARACTERISTIQUES] Fetchelin → DEX forcé, 2 libres, pénalité libre
posable` (fin de suite, RESET + race Fetchelin : DEX SETTINGS_FORCED
mod +1, pools 2/1, + place FOR, − place CON −2 EDITED puis retrait
qui rend le pool, seconde prime sur CHA, relecture). Validé par run
headless (outil Round 76) : 144 OK / 0 ECHEC, stabilisé sur DEUX runs
consécutifs.

Round 83 = REFONTE DE LA GRILLE DES CARACTÉRISTIQUES, DEUX RETOURS
UTILISATEUR (l'ancien tableau portait Valeur Final/Modifier/Valeur Initial/
Race/Classe/Bonus Niv5/10/15/20 — remplacé par Valeur/Initial/Race/
Historique/Classe/Niv1/Niv5/Niv10/Niv15/Niv20/Autre, puis le save réel
Tyrane/Fetchelin a corrigé quatre écarts). (a) VALEUR = le TOTAL SEUL : la
première passe fusionnait modificateur (discret) + total dans la cellule —
l'utilisateur lisait TROIS chiffres par ligne (mod, total, Initial), le
modificateur part de la cellule (il se lit dans le Général), la règle CSS
:first-child part avec. INITIAL = la base `CHARACTERISTICS.INITIAL_VALUE`
(10), affichage constant `.characteristic-initial-base`. (b) NIV1 = LES
BOOSTS DE CRÉATION PF2 (retour utilisateur : « ne peut avoir que des +2,
4 caractéristiques différentes ») : la vieille cellule `initial_value`
(±1 libres sur la base) DISPARAÎT — paire
`CHARACTERISTICS.Bonuses( "level1_bonus", ... )` branchée sur la donnée
constante `CHARACTERISTICS.CREATION_BONUS_DATA` (number 4, FREE×4),
distribuée à la CONSTRUCTION du conteneur (PF2 : tout personnage les
possède, aucune condition) avec `param__is_for = "level1"`
(`creation_key`), cellule `level1_bonus` par ligne : le + pose PLEIN (2,
computeBonusDelta) et consomme le pool (compteur warnings sur l'entête
Niv1 + badge Progression : une feuille vierge porte déjà 4 en attente,
comportement voulu), le − rend la prime, une cellule posée ne se
re-pose pas (SETTINGS_EDITED, le + s'atténue). FOSSILE : un save sans
`level1_bonus` mais `initial_value.value > 10` migre son delta sur la
cellule Niv1 (une seule prime consommée du pool par cellule). (c) NIV5-20 = LES PLACEHOLDERS VIDES D'ORIGINE (annulation utilisateur :
« oublie le point 4 » — les cellules -0+ libres livrées puis retirées,
cellules `level5_bonus`..`level20_bonus`, `LEVEL_KEYS`, `POOLED_KEYS`
et leur lecture de save partent avec, moreBonus/lessBonus retournent au
dispatch inconditionnel : TOUTES les colonnes restantes vivent sur un
pool). (d) HISTORIQUE POSABLE — fin du détour Ajustements du
Round 79 : paire sur le conteneur + cellule `historic_bonus` par ligne,
routage `param__is_for = "historic"` (HISTORICS.key_element), les
données scrapées nomment le libre « FRE » → normalisation FRE→FREE dans
`HISTORICS.Historic._normalizeFreeKeys` (le fichier de données ne
s'édite jamais). Une DONNÉE à choice incluant FREE rend TOUTES les
cellules TO_EDIT, FORBIDDEN ne s'observe que pour les choix sans aucun
FREE. (e) AUTRE = les boosts `characteristic_boost` de l'onglet
Ajustements : l'événement `event__adjustments__changed` (dispatché sur
add/remove/load par character.js) → le conteneur compte par clé via
`CHARACTERISTICS.getKeyByLabel` (labels français) →
`event__set_adjustment_boost` par ligne. (f) LA VALEUR FORCED DÉRIVE DE
LA DONNÉE, PAS DU SAVE (retour utilisateur : save Fetchelin relu avec
DEX forcée à 0 — le fichier portait race_bonus.value 0 et ask_set_data
l'écrasait sur la prime recalculée) : `event__ask_set_data` GARDE les
cellules SETTINGS_FORCED (race et classe), updateData sauté, la
distribution de la donnée reste l'unique source. (g) L'HISTORIQUE VIDE
NE DISTRIBUE RIEN : set_object_bonuses GUARDÉ sur
`characteristics_bonus` (sinon SETTINGS_FORBIDDEN déployé sur toutes les
cellules au rechargement), son pool se réinitialise par
`event__reset_object_bonuses` (conteneur → Bonuses.initWithData() sans
arg → number/number_free à zéro, SANS toucher aux cellules —
reset_characteristics_bonuses ne remet à zéro QUE les cellules). PIÈGE
DE PARAMS (le « + » de la colonne Historique ne posait rien) : les
boutons des cellules héritent leurs params (param__key posé par setKey,
param__characteristics__is posé par le conteneur) par CASCADE —
l'override `addParamForEvents` de `CHARACTERISTICS.Characteristic`
propage la clé/valeur à CHAQUE cellule qu'il liste : `historic_bonus` y
manquait (puis `level1_bonus` et les quatre étapes de niveau y sont
entrées avec lui). RÈGLE : toute NOUVELLE cellule ConfigurableValue
d'une ligne de caractéristique s'ajoute à l'override
addParamsForEvents, sinon ses boutons sont muets. PIÈGE d'entête :
l'entête Niv1 existait déjà (le compteur du pool s'est posé sur une
SECONDE cellule Niv1 — le scénario d'entêtes a saisi le doublon).
Scénarios : les compteurs figés des suites caracteristiques/
caracteristiques_classe passent par le helper
`TEST_caracteristiquesCreationPending()` (pool level1 vivant) ; « valeur
initial éditable » devient « Niv1 : les 4 boosts de création se posent
en +2 » (pose pleine, pool 4→3, + posé atténué, retrait) ; le test
Fetchelin empoisonne le save avant relecture (race_bonus DEX à 0 dans
le JSON → la prime relue reste 2, contrat (f)). Round-trip
du save : les cellules dérivent des triplets ConfigurableValue
(valeur + phase sur chaque colonne). Validé par run headless (outil
Round 76) : 145 OK / 0 ECHEC, stabilisé sur DEUX runs consécutifs.

Round 84 = RE-SCRAP COMPLET DEPUIS LA SOURCE (demande utilisateur :
« il me manque plein de sorts, fais le tour et récupère tout »). La
source vivante est le site statique `https://pf2e.pathfinder-fr.org/`
dont les JSON sont servis sous `/assets/data/*.json` (Angular, mais
les données sont des fichiers statiques — scrapables en curl, UA
navigateur ; plus besoin de grimoire-vf pour ces jeux). Outil
durable `sheet/tools/rescrap_pf2e.js` (targets `spells | stuffs |
feats | compendium | merge | classes | all`, `--dry`), cache local
`sheet/tools/.scrap_cache/pf2e/` (déjà ignoré par git) +
`.scrap_cache/grimoire/` pour les pages HTML de grimoire-vf.fr
(actions de compétences, outil séparé `rescrap_skill_actions.js`).
Transformation des descriptions : `@UUID[...]{label}` → div
`gs-link-information` (popup `event__show_information` sur
`OBJECT.COMPENDIUM`), autres tags Foundry (`@Damage`, `@Check`,
`[[/act ...]`) → leur label ou supprimés s'ils n'en ont pas (formes
mal formées de la source tolérées), `<strong>` → guillemets (sorts)
ou texte (aplati), `<span class="action-glyph">` → texte, tableaux →
lignes tabulées. Compteurs avant → après : sorts 770 → 1796
(`SPELLS.CONST`, nature depuis trait cantrip/focus ou champ `ritual`,
coût depuis `time`), équipement 3309 → 5419 (`STUFFS`, champs
calculés Dégâts/Mains/Catégorie/Groupe/Portée/CA bonus/Solidité...
depuis `equipment.json` + weapon/armor groups/categories), dons
général 34 → 40 / classe 974 → 2094 / ascendance 1076 → 1555 /
compétence 159 → 330 (`DON.*` depuis `feats.json`, traits de
classe/ascendance/héritage résolus en noms fr, préréquis skill
traduits « qualifié en X » — le calcul — le reste traduit par index
de noms), `OBJECT.COMPENDIUM` 323 → 21233 (tous les packs, pour les
liens @UUID), actions de compétences re-scrapées depuis grimoire-vf
(17 compétences, clés `vol`/`connaissance` via carte, actions
générales = tableau de `/competences/actions-generales/` en
`{name, rank}`). Merge sans réécriture de l'existant pour les
fichiers à format riche : historiques 63 → 489, archétypes 246 →
259, héritages 311 → 321, classes 16 → 27 (les 11 nouvelles construites
depuis `classes.json` + `class-features.json` : capacité de base =
feature sans `subfeatures`). Ascendances déjà complètes (50/50).
`clean_scraped_text.js` couvre maintenant tous les fichiers générés.
Scénarios : deux assertions « 16 classes » rendues dynamiques
(`CLASSES.ENUM.length`). Validé par run headless (outil Round 76) :
145 OK / 0 ECHEC, stabilisé sur DEUX runs consécutifs. NOTE : le
compendium pèse ~30 Mo, le chargement de la page est plus lourd.

Round 84 (suite, demande utilisateur « les races ne sont pas par
ordre alphabétique, des liens mènent sur rien ») :
- Tris fr (localeCompare "fr") appliqués DANS le générateur, avant
  émission : ascendances (cible `sort-races`, réécrit `race_enum.js`),
  classes, historiques, archétypes, héritages (clés triées par nom),
  équipement, sorts (`SPELLS.CONST` réordonné par `text`), dons
  général/classe/ascendance/compétence (chaque groupe trié pour
  ascendance/compétence). Vérifié : toutes les listes `trié? true`.
- Compendium : ajout du pack `creatures.json` (6119 entrées,
  catégorie "creature", `element_type` = "Niveau N") → 27352 entrées ;
  les @UUID de bestiaire s'ouvrent maintenant en popup.
- Liens morts : si l'uuid d'un @UUID n'est pas dans
  `OBJECT.COMPENDIUM`, la popup s'ouvre quand même en fallback avec
  le label du lien (param `param__object__label` émis par
  `linkifyUuids` dans le onclick) et un texte « référence non
  indexée ». Concerne surtout les entrées de journaux (pas de data
  file côté site) et les id hors packs (~450 refs SRD).

Round 85 = LIENS D'ACTIONS DANS LES POPUPS DE DONS (retour utilisateur :
« Étudiant du droit canon » affiche « Vous souvenir » sans lien).
RACINE : `flattenHtml` du générateur appliquait `linkifyUuids` puis un
strip final `/<[^>]+>/g` qui DÉTRUISAIT les divs `gs-link-information`
produits (le commentaire disait l'inverse) ; et les formes conjuguées
de la source FR (« Vous souvenir » pour l'action « Se souvenir ») ne
sont pas des @UUID. CORRECTIF dans `rescrap_pf2e.js` : les divs de lien
sont protégés par placeholders (`\u0000N\u0000`) pendant le flatten et
restaurés après, et les labels FR des actions vus dans les descriptions
FR des packs du cache (formes conjuguées comprises, ~776 labels) sont
linkifiés vers l'uuid de l'action (regex à frontières de mot, tri
longueur décroissante). Re-scrap `feats` depuis le cache offline → les
4 `constant_gift_*.js` portent les liens (~4000 divs) ; `clean_scraped_text.js`
relancé (propre). La Bibliothèque strippe les tags pour la carte et la
recherche (`_buildFeatCard` passe par `_formatScrapedDescription`,
`_formatFeatSearchText` strippe chaque paragraphe — le matcher de test
strippe déjà pareil). Scénario `scenario_don_liens_actions.js` (2 tests :
lien « Vous souvenir » rendu dans la popup du don, clic → popup action
« Se souvenir »). Run headless : 156 OK / 0 ECHEC.

Round 86 = ZONE « DONS » DU GÉNÉRAL (demande utilisateur). Nouvelle grid
area `area-feats` en colonne 5 sous `area-actions` (grille 11 lignes :
actions 3-6, feats 7-11). Source : collecte par événement
`event__get__active_feats` (personnage → `levels_history` +
`ancestry_history` → entrées enabled → lignes `LevelUpSkillWithSelect`
actives de `LEVELUP.FEAT_TYPES` → `{ name, category, source }`).
Agrégation `CHARACTER.Gifts.getActiveFeats( character )` : dédup par nom
(un don pris deux fois = un niveau, affiché une fois) + niveau lu via le
nouvel accesseur `DON.getFeatEntry( category, name )` (`getFeatInformation`
refactorisé dessus), tri niveau puis nom. Affichage `Nom (niv N)`, clic →
popup feat par catégorie (`data-value`/`data-category`, jamais inline).
Rafraîchi au chargement et à l'activation de l'onglet. La vieille clé de
save `gifts` reste telle quelle (relecture des vieux saves, non affichée).
Scénarios : `scenario_dons_ascendance.js` (zone = don actif + niveau +
popup au clic) et `scenario_save_complet.js` (après rechargement :
zone = dons actifs dédupliqués avec niveaux). Run headless : 158 OK / 0.

Round 87 = DIVINITÉS (demande utilisateur, 4 points). (a) Case
`area-deity` du Général en LIGNE 3 colonne 5 — insert de ligne façon
Excel, la grille passe à 12 lignes (actions 4-7, feats 8-12) ; champ
readOnly cliquable → popup compendium de la divinité (`data-uuid`, lu au
clic). (b) Progression : la ligne « divinité » des classes qui la portent
(Prêtre, Champion) devient un sélecteur via
`CLASSES.COMMON_CHOICES["divinite"]` calculé depuis `OBJECT.COMPENDIUM`
(478 entrées `deity`, filtre + Entrée, « ? » par option avec uuid) — le
choix valide la ligne, save `level_skill`. (c) Ajustements : nouveau
kind `deity` (sélecteur `OBJECT.getKnownDeities()` + explication) —
L'AJUSTEMENT GAGNE TOUJOURS : dans la collecte `event__get__deity_choice`
le personnage route `levels_history` d'abord puis `adjustments` (écrase) ;
`character.getDeityChoice()` retourne `{ name, uuid }`. (d) Infos :
accesseurs `OBJECT.getKnownDeities` / `OBJECT.getDeityInformation` dans
le tail de `constant_objects.js` — le générateur préserve désormais ce
tail au re-scrap du compendium (`compendium_tail`, même patron que
`extractTail`). « ? » de la doctrine du Prêtre : uuid ajoutés à la main
dans `CLASSES.CHOICES["Prêtre"]["doctrine"]` (`ZZzLMOUAtBVgV1DF` cloîtré,
`0Aocw3igLwna9cjp` combattant — sans uuid, `_hasChoiceInformation` est
faux et aucun « ? » n'est rendu). Scénario `scenario_choix_doctrine.js`
(5 tests : setup Elfe+Prêtre, ligne doctrine avec « ? » par option +
popup, ligne divinite sélecteur + choix → case Général + popup,
ajustement gagne puis retrait → Progression reprend). PIÈGE : une
`computeArea__*` appelée au chargement ET à l'activation de l'onglet doit
VIDER sa zone (`SERVICE.DOM.empty`) sinon les rendus s'empilent et le
querySelector lit le premier (vide). Run headless : 163 OK / 0 ECHEC.

Round 88 = ÉQUIPEMENT via la BIBLIOTHÈQUE + jauge d'encombrement + bonus
d'historique en jetons (demandes utilisateur). (a) Le « + » de la barre
de l'onglet Équipement bascule sur la Bibliothèque, sujet Équipement
(`CHARACTER.LibraryWindow.goToStuffsSubject()` : `pending_subject_key =
"stuffs"`, aucun filtre posé) — le « + » de la CARTE pose l'objet au Sac à
dos (`event__stuff__add` existant) et revient sur l'onglet
(`goToSheet(StuffsWindow.NAME)`). La popup d'ajout est SUPPRIMÉE :
`stuffs/stuff-add-popup.js` effacé, balises `<script>` retirées de
index.html/tests.html, case `event__stuff__open_add_popup` du contrôleur
retiré — la création au NOM LIBRE hors dataset disparaît avec elle (un
filtre sans carte ne pose rien). Emplacement/lieu/commentaire se règlent
par la roue crantée (popup d'édition, inchangée). (b) Jauge d'encombrement
dans la barre : `input[type=range]` en lecture seule (`pointer-events:
none`), piste 0 → 2×max (le max à mi-piste, moitié droite = surcharge),
curseur carré (border-radius 2px), couleurs d'état via
`data-bulk-state` sur `.stuffs-bulk` ; le max pousse dans un compteur
`bulk_max` SÉPARÉ (le compteur `bulk` de la fenêtre somme ses fils et ne
porte que le total) pour rafraîchir l'affichage quand seule la Force
bouge ; `pushBulkCounters` aussi appelé sur `event__adjustment__add/remove`.
(d) Bibliothèque en chargement PROGRESSIF (demande utilisateur : le
contenu peut prendre du temps à charger) : `LIBRARY.RENDER_BATCH_SIZE = 20`,
les listes se rendent par lots via `_renderInBatches`/`_renderNextBatch`
(`library_window.js`) — le lot suivant au scroll quand le sentinel
`.library-list-sentinel` approche du viewport (listener scroll en phase
capture sur document, n'importe quel ancêtre scrollable) ou au clic sur le
sentinel (« Afficher 20 de plus (N restants) », puis « N résultats » en
`done`) ; un filtre/sujet qui change re-rend depuis le lot 1. Les sections
(niveau/nature) se construisent dans la closure du builder, l'état de
section survit aux lots. Tests : `TEST_libraryLoadAll()` draine les lots au
clic du sentinel, `TEST_libraryCards()` = comptage après drain (jamais le
lot partiel). Run headless : 186 OK / 0 ECHEC ×2.
(c) Bonus d'historique en JETONS : `number` = poses totales, chaque carac
listée a son propre jeton (posable une fois, Manoeuvre [FOR,CON,FRE] accepte
FOR+CON), chaque FRE un jeton hors liste (CHA+INT bloqué) ; le + est gardé
par `event__ask_can_place_bonus` + cellule EDITED ; `param__key` posé au
rechargement pour consommer le bon jeton. Run headless : 185 OK / 0 ECHEC
×2, run se termine sur l'onglet Équipement en état encombré (over) pour
inspection visuelle.

Round 89 = SCROLLBAR GRADUÉE de la liste Bibliothèque (demande utilisateur,
mockup ASCII « 0 10 20 30 » au-dessus d'une piste avec pouce `<>`). La
scrollbar native de `.library-list` est masquée (`scrollbar-width:none` +
`::-webkit-scrollbar{display:none}`), la liste est enveloppée dans
`.library-list-wrap` (flex row) avec à droite `.library-scrollbar` :
colonne de labels `.library-scrollbar-ticks` + piste
`.library-scrollbar-track` + pouce `.library-scrollbar-thumb` (poignée
`<>` en `::after`). Labels = nombres de résultats 0…total, pas « beau »
1/2/2,5/5×10ⁿ (`_niceScrollbarStep`), re-rendus quand total OU hauteur
change (`_scrollbar_ticks_key = total + "x" + hauteur`, remis à null quand
la scrollbar se masque). Pouce : hauteur ∝ clientHeight/scrollHeight
(min 28px), top ∝ scrollTop, drag par pointerdown/move/up sur le pouce,
clic sur la piste = saut (pouce centré sur le clic), scrollbar masquée
(classe `hidden`) quand la liste tient sans défiler. `_updateListScrollbar()`
appelé au scroll de la liste, à chaque lot progressif (`_renderNextBatch`),
à chaque `_renderList`, au resize fenêtre. Test : labels 0/total, pouce en
haut puis en bas au scroll, drag, clic piste, masquée sur filtre sans
résultat. Run headless : 187 OK / 0 ECHEC ×2.

Round 91 = DIVINITÉS STRUCTURÉES (demande utilisateur sur `deities.json` du
cache — les langues zh/pl de `translations` n'ont jamais été émises, seule
`translations.fr` passe par `frOf`). Les entrées `deity` du compendium
portent désormais leurs données structurées en FR, écrites par
`deityExtras` dans `rescrap_pf2e.js` (re-scrap `compendium` offline) :
`deity_attribute` (boosts en labels FR, carte `DEITY_ABILITY_FR`),
`deity_skill`, `deity_domains` `{ primary, alternate }` (slug → « Domaine
de… » via domains.json, 3 clés remaster en carte à la main
`DEITY_DOMAIN_FR_OVERRIDE` : void/wyrmkin/delirium), `deity_font`
(Dégâts/Soins), `deity_sanctification` (« peut/doit sanctifier (sacré,
impie) »), `deity_weapons` (armes de prédilection résolues via
base-weapons.json), `deity_spells` (sorts divins `[{ rank, name FR, uuid }]`,
uuid résolu via spells.json, triés par rang). Popup : catégorie `deity` dans
popup.js → `OBJECT.DeityPopupRenderer` (meta rows + une ligne cliquable par
sort divin, lien `gs-link-information` — l'uuid Foundry est sûr en inline,
le nom à apostrophes se lit en `textContent`). CSS `popup_object.css` :
`--pf-deity-accent`, `.popup-header--deity`, `.popup-deity-spells`.
Scénario doctrine : test dédié (divinité riche calculée depuis les données,
asserts sur les champs + la popup + clic du lien → popup du sort, popups
refermées par uuid). Run headless : 195 OK / 0 ECHEC ×2.

Round 92 = « ? » PAR OPTION dans l'onglet Ajustements (retour utilisateur).
Les sélecteurs à liste (`feat`, `deity`, `action`) posent `setInfoEvent` sur
leur composant : chaque option non vide rend un "?" (classe
`level-up-row-info gs-link-information` de la lib, stylé scopé
`.adjustments-window` dans sheet_adjustments.css) qui dispatche l'événement
popup avec la valeur lue du `data-value` de l'option au clic — feat →
`event__show_information__feat` (sans `param__feat_category` : la catégorie
est résolue par nom via `DON.getFeatCategoryByName`, ajouté dans le tail
préservé de constant_gift_skill.js), deity → nouvel
`event__show_information__deity` (`param__deity_name` résolu en entrée
compendium par `OBJECT.getDeityInformation`, déclaré dans la liste POPUPS de
Main), action → `event__show_information__action`. Les autres kinds
(langue, vitesse, sense, maîtrise, boost, note, lore) n'ont pas de popup de
données derrière : aucun "?". Scénario ajustements : test dédié (un "?" par
option non vide sur les 3 kinds, zéro sur language, clic → popup RUNNING
avec le bon titre, fermeture par uuid). Run headless : 196 OK / 0 ECHEC ×2.

Round 93 = « MES DONS » DANS LA BIBLIOTHÈQUE (demande utilisateur, maquette
validée : case à cocher + tag par carte + carte dépliable). Sujet Dons :
une case « Mes dons (N) » à droite des chips de type
(`.library-owned-checkbox` + `.library-owned-label`, N =
`getGifts().getActiveFeats( character ).length`). COCHÉE, elle enlève tous
les filtres (chip → Tous, tags vidés, zone de recherche vidée — décision
utilisateur « mes dons enlève tous les filtres ») et ne liste que les dons
actifs ; l'état `owned_only` de la fenêtre est reset au changement de sujet
comme les autres filtres. Chaque carte de don actif porte le tag « Mon don »
(`library-tag--owned`, même classe que « Mon historique »), cochée ou non.
Carte dépliable : clic sur la carte = classe `library-card--expanded`
(état en classe, aucun re-render ; le « + » des cartes a son propre handler,
le bus stoppe la propagation) qui retire le clamp 4 lignes de la
description ; l'indicateur `.library-card-more` (« ▾ suite » / « ▴ replier »
en `::after`) n'apparaît que si le texte déborde (classe `clamped` posée au
rendu par mesure scrollHeight > clientHeight). CSS scopé `.library-window`
(palette brute du fichier, comme les chips). Scénario bibliothèque : test 1
réajusté (plus de checkbox de SÉLECTION sur les cartes, la case « Mes dons »
du filtre existe avec son compte) + test dédié (don d'ascendance validé par
geste réel, tag zzzzz + chip posés puis case cochée → filtres enlevés, liste
= dons actifs taggés « Mon don », dépliage au clic, décochage restaure la
liste avec les tags). Run headless : 197 OK / 0 ECHEC ×2.

Round 94 = SUJET « ACTIONS » DANS LA BIBLIOTHÈQUE (demande utilisateur).
Nouveau sujet `actions` en fin de `LIBRARY.SUBJECTS` (label « Actions",
placeholder « Rechercher une action... »), rendu par `_renderActionList` :
entrées compendium catégorie `action` dédupliquées par nom (même règle que
`OBJECT.getKnownActions`, entrées complètes gardées), sections par coût
d'après `LIBRARY.ACTION_COST_SECTIONS` (1/2/3 actions, Réaction, Gratuite,
puis « Sans coût » `ACTION_NO_COST_LABEL`), tri nom dans la section. Carte
`_buildActionCard` : tag de coût `library-tag--action` + traits, ligne clé
« Coût ◆◆ » (`OBJECT.ACTION_COST_LABELS`), description strippée, dépliable
au clic comme toutes les cartes ; consultation pure (pas de « + »). Pas de
chips de type sur ce sujet, pas de case « Mes dons ». Le coût en mots est
cherchable (type_text = label FR de la section). Scénario bibliothèque :
test dédié (sujet rendu, placeholder, zéro chip/checkbox, compte = getKnownActions,
sections, tags, filtres « réaction » et par nom calculés du dataset, carte
dépliable, retour sujet Dons). Run headless : 198 OK / 0 ECHEC ×2.

Round 95 = AJOUT EN MASSE DE SORTS DEPUIS LA BIBLIOTHÈQUE (demande
utilisateur, maquette validée : « Tout ajouter (N) » + « + » par section,
sujet Sorts uniquement, bascule sur l'onglet Sorts). Bouton
`.library-add-all` « Tout ajouter (N) » dans la barre de filtres du sujet
Sorts (N = résultats affichés, filtres posés compris, masqué à 0) :
`event__spell__add_many` avec `param__spell__values` (liste de noms en param
JS du bus, jamais inline) → domaine `CHARACTER.Spells` (case ajouté, no-op
sur un sort déjà possédé) → `goToSheet( SpellsWindow.NAME )`. « + » par
section `.library-section-add` dans le header (label dans un span
`.library-level-header-label` à part), map `section → noms` posée par
`_renderSpellList` (`_section_spell_names`), même flux. Le rang des sorts
est cherchable et affiché : tag « Rang N » (`library-tag--rank`) sur la
carte, `" rang N"` rejoint le type_text du matcher — « divin » + « rang 1 »
filtrent les sorts divins de niveau 1. Le bouton n'existe que sur le sujet
Sorts (asserts à 0 ailleurs). Événement `event__spell__add_many` déclaré
dans la liste PERSONNAGE du contrôleur + case character.js. Scénario
bibliothèque : test dédié (absence sur Dons, tag « rang 1 » compte calculé,
« Tout ajouter (N) » → tous les filtrés possédés + bascule Sorts, second
clic = no-op, « + » de section → toute la section possédée). Run headless :
199 OK / 0 ECHEC ×2.

Round 96 = SCROLLBAR BIBLIOTHÈQUE SANS LABELS (retour utilisateur : « les
chiffres font bizarre, récupère la place »). La colonne de graduations
`.library-scrollbar-ticks` / `.library-scrollbar-tick` est supprimée du DOM
(`_buildListScrollbar`) et du CSS, avec les méthodes mortes
`_renderScrollbarTicks` / `_niceScrollbarStep` et le cache
`_scrollbar_ticks_key` : `.library-scrollbar` ne contient plus que la piste
`.library-scrollbar-track` + le pouce. La place libérée (34px + gap) revient
à `.library-list` (flex:1 dans `.library-list-wrap`, inchangé). Test
scénario renommé : asserts à 0 label + largeur scrollbar ≤ piste, le reste
(pouce haut/bas, drag, clic piste, masquée si la liste tient) inchangé.

Round 97 = BADGES DE COMPTEURS AU CHARGEMENT (retour utilisateur : « quand
je charge un personnage, je n'ai pas les compteurs, ex. warning de la
progression »). Cause : la chaîne de compteurs ligne → fenêtre de
`LevelUpWindow` n'était branchée que dans `_buildContent` (à l'activation de
l'onglet) — au chargement, seules les caractéristiques étaient branchées dans
`computeHtmlWithData`. Correctif : `computeHtmlWithData` branche aussi les
lignes des trois historiques via `_wireHistoryCounters` (levels +
ancestry + archetype) ; `CounterV2.setParent` pousse la valeur courante au
parent et `GS.TOOLS.ARRAY.addElement` déduplique, donc le re-branchement à
chaque rendu (`_buildContent`) reste sans effet (pas de double compte).
Contrôle négatif : sans le correctif le badge vaut 5 (caractéristiques
seules) au lieu de 27 sur le Magicien 5 du scénario save. Test :
`[SAVE FICHIER] load = badge warning de Progression visible sans ouvrir
l'onglet` (recharge par `TEST.RESET.sheet(uuid)`, onglet actif = Général,
badge attendu = warnings caractéristiques + lignes non validées des
historiques, entrées désactivées exclues). Run headless : 215 OK / 0 ECHEC
×2.

Round 98 = TABLEAU DES JETS DE LA PROGRESSION RAFRAÎCHI EN PLACE (retour
utilisateur : « quand je modifie mes compétences dans l'onglet Progression
le tableau dans le même onglet ne se met pas à jour »). Cause : les événements
de ligne (`event__level_up__toggle_skill` / `select_choice` / sélecteurs...)
ne re-rendaient rien dans `LevelUpWindow`. Correctif : `_buildJetsTable`
garde un conteneur persistant (`this._jets_table_dom`, vidé et re-rempli à
chaque appel, ré-appendé dans la cible — l'ordre du `_buildContent` est
conservé) et le case des événements de ligne appelle `_buildJetsTable` après
le forward au personnage quand le tableau existe (les blocs partagés
`computeSavesBlock`/`computeSkillsBlock` lisent les rangs en direct dans le
domaine, la phase de ligne est posée synchro). Le Général garde son
comportement : recalcul des jets à l'activation de l'onglet. Test :
`[AMELIORATIONS COMPETENCE] tableau des jets de la Progression rafraîchi en
place au geste sur une ligne` (vidage du choix Arcanes → rang Q + jet
recalculé dans le même onglet, puis restauration E). Contrôle négatif :
sans le correctif le tableau reste à E. Run headless : 216 OK / 0 ECHEC ×2.

Round 99 = RÉSIDUS DE BALISES INLINE DANS LES DESCRIPTIONS SCRAPÉES (retour
utilisateur : la popup du don « Poussée punitive » affichait
« )[bludgeoning]]{dégâts contondants...} »). Cause : dans
`sheet/tools/rescrap_pf2e.js`, `GENERIC_TAG_RE` (`\[[^\]]*\]`) ne gérait pas
les crochets imbriqués des `@Damage[formule[type]]{libellé}` — le tag
n'était pas reconnu, puis `BARE_TAG_RE` n'en stripait que le début, laissant
`)[type]]{libellé}` (115+ résidus dans les fichiers générés). Correctif
scraper : matcher de crochets à UN niveau d'imbrication
(`NESTED_BRACKET = "(?:\\[(?:[^\\[\\]]|\\[[^\\]]*\\])*\\])+"`) partagé par
`GENERIC_TAG_RE` et `BARE_TAG_RE`, plus `MALFORMED_TAG_RE`
(`/@\w+\[[^@]{0,300}?\{([^}]*)\}/g`, appliqué APRÈS `stripBareTags`) pour les
balises mal formées de la source (`@Damage[1d6[mental]{...}`, crochet interne
jamais fermé). Re-scrap offline depuis le cache
(`node sheet/tools/rescrap_pf2e.js all`) + `clean_scraped_text.js` relancé :
0 résidu restant dans gift/spell/stuffs/objects. `constant_class.js` garde
des `@Damage[...]` intacts en amont (champ « Dégâts » non aplati, comportement
pré-existant). Tests : balayage des 4 listes de dons (aucun `[type]{` dans
aucune description) + popup « Poussée punitive » (libellé lisible, pas de
« bludgeoning »). Contrôle négatif : avec les anciens fichiers générés, les
2 tests échouent sur « )[bludgeoning]]{...} ». Run headless : 218 OK /
0 ECHEC ×2.

Round 100 = ZONE ARGENT REFONDUE (demandes utilisateur successives) : la
ligne d'opération « de → vers » unique est remplacée par TROIS lignes
(`stuffs_window.js` `_buildCoinsJournal` + `_buildCoinsAddRow`) : « Gagner »
(Extérieur → Bourse, fixe, aucun sélecteur), « Déplacer » (de → vers parmi
les 3 emplacements, seuls sélecteurs restants, défaut Bourse → Sac à dos)
et « Dépenser » (Bourse → Extérieur, fixe), dans cet ordre. Chaque ligne a
sa colonne « route » de largeur fixe (260px, texte grisé ou 2 sélecteurs)
pour que les 4 champs de monnaies des 3 lignes soient ALIGNÉS (assert
scénario sur le même `getBoundingClientRect().left`). Le commit lit
`data-op` de la ligne cliquée (`param__coins__op`, lu au clic) et assemble
from/to : Gagner = outside → LOCATIONS[0], Dépenser = inverse, Déplacer lit
les sélecteurs. Le domaine `coins.js` ne change pas (from/to) : saves et
journal valides. Retour utilisateur quand une opération est impossible :
`applyOperation` retourne true/false et stocke `last_operation_moved`
(transitoire, non sauvegardé) + `getLastOperationMoved()` ; la fenêtre pose
`_coins_operation_error` au broadcast (« Opération impossible — pas assez
de pièces à l'emplacement de départ ») ou au commit de = vers (« …
identiques »), rendu UNE fois sous les lignes (`.stuffs-coins-add-error`,
`--c-bulk-error`) puis consommé ; une opération valide l'efface. Label
« Bourse » côté Argent UNIQUEMENT : `STUFF.COINS_LOCATION_LABELS =
{ "equipped": "Bourse" }` + `STUFF.getCoinsLocationLabel( key )` dans
`constant-stuff.js` (outside → « Extérieur »), consommé par la ligne de
solde, les options de/vers, les entrées du journal et le libellé auto du
domaine (« Opération : Extérieur → Bourse ») — l'inventaire garde
« Équipé » (sections, puces de filtre). La clé `equipped` et les
data-attributes ne changent pas : saves existants valides. Scénario
`scenario_argent.js` réaligné (ordre gain|move|spend, routes fixes,
alignement, tests 3/6 réécrits : gain → Bourse puis Déplacer, dépense
clampée depuis la Bourse, test 7 = opération impossible → message puis gain
valide qui l'efface). Run headless : 246 OK / 0 ECHEC.
Round 101 = AJUSTEMENTS, RESET DES SÉLECTEURS AU COMMIT (bug utilisateur :
après un ajout, le sélecteur gardait la valeur choisie — un second « + »
sans re-pick partait d'un état incohérent). Cause : `_commitAddRow`
vidait `pending_values` APRÈS le `doActionAfter("event__adjustment__add")`
mais le personnage re-broadcaste l'événement aux fenêtres de façon
SYNCHRONE : la fenêtre se re-rendait pendant le dispatch et reconstruisait
ses sélecteurs avec l'ancienne valeur encore en attente
(`setSelectedName( this.pending_values[ kind ] )`). Correctif :
`pending_values` (kind + `__qualifier` + `__rank`) vidées AVANT le
dispatch. Test ajouté au scénario « maîtrise manuelle » : headers à « -- »
après l'ajout + second « + » sans re-pick ne crée rien. Contrôle négatif :
sans le correctif, 3 ECHECs (« obtenu [Arcanes] »). Run headless :
245 OK / 0 ECHEC.
Round 102 = SAUVEGARDE DISTANTE FIREBASE (demande utilisateur : accéder à
la feuille de partout comme la page github.io ; repo PUBLIC donc accès
verrouillé par propriétaire). Nouveau domaine `sheet/js/remote/` :
`firebase-config.js` (config du projet dédié `pathfinder-gsou`, placeholders
à la création) + `firebase-remote.js` (`REMOTE.Save`, SDK 9.23.0 compat,
même pattern que le projet employe-off) : collection Firestore
`characters`, un document par personnage (id = uuid, champs `save` =
objet getDataToSave, `name`, `owner` = uid Firebase, `updatedAt`).
Règles Firestore publiées : `get/create/update` si
`request.auth.uid == owner`, `list/delete` interdits. Auth email/mot de
passe (console → Authentication → Sign-in method → Email/Password) ;
chacun crée SON compte, un seul et même e-mail = accès à tous les persos
poussés (owner posé à chaque save) ; pas de partage entre joueurs (décision
utilisateur). Overlay de connexion `askLogin` (`.remote-login-overlay`,
styles dans `style.css`) au boot si `?id=` sans session, ou au premier 💾 ;
fermer = fallback local. `index.html` charge les 3 CDN compat (app,
firestore, **auth** — piège : sans auth-compat, `firebase.auth` est
undefined, `_ensure` throw, `isConfigured()` false) ; `tests.html` ne les
charge PAS (tests hors ligne : sans SDK, `isConfigured()` false, boot local
synchrone inchangé). `CONTROLLER.Character.init(uuid)` : si configuré,
`whenAuth()` puis `fetch(uuid)` (get par id, casse réessayée en minuscules ;
pas de scan de collection, list interdit) puis `_boot(uuid, remote_data)`
via le nouveau `CHARACTER.Current.initWithData( uuid, data )` ;
fermeture de l'overlay ou fetch null → `_boot` local synchrone
(`sheet/save/*.js`, inchangé). `save()` (bouton 💾 existant) :
`REMOTE.Save.push(...)` avec `owner: uid` (relance après login si pas
connecté) ; si push false (pas configuré/réseau/règles) → fallback
inchangé (console.log + téléchargement Blob). `_pushAs` retourne
`{ ok, created }` : à la CRÉATION d'un doc (feuille ouverte sans `?id=`,
uuid généré au boot), `save()` pose `?id=<uuid>` dans l'URL
(`history.replaceState`) — sinon chaque rechargement générait un nouvel
uuid et retombait sur une feuille vide (2026-12-14). `TEST.RESET.sheet()`
nettoie l'URL (replaceState sans paramètre) pour ne pas hériter d'un ?id=
posé par un test. Logs `[REMOTE]` en console
(prêt / auth / push OK / push refusé). Tests : `scenario_save_firestore.js`
(stub en mémoire de isConfigured/whenAuth/_pushAs/fetch/askLogin, zéro
réseau) : push avec uuid + owner + contenu, init depuis le remote, fallback
local. Run headless : 249 OK / 0 ECHEC ×2. EN ATTENTE : App Check (reCAPTCHA
v3) conseillé repo public, à brancher si voulu.

Round 103 = POPUPS SAUVEGARDER / CHARGER (demande utilisateur : choisir le
mode de sauvegarde, et recharger un backup JSON). 💾 ouvre
`CHARACTER.SavePopup` (slot `edition_popup`, `sheet/js/character/save-popup.js`)
: sélecteur de mode Base/JSON + nom de fichier éditable, pré-rempli
`<uuid>_niveau<N>_<AAAA-MM-JJ>.json` en mode JSON (le niveau courant y est,
pour nommer les backups). 📂 ouvre `CHARACTER.LoadPopup` (`load-popup.js`) :
lecture d'un fichier .json → `event__load__file_text` (le contrôleur parse,
répond `event__load__valid`/`invalid`) → `event__load__boot` reboote via
`_boot( uuid, data )` (le `_boot` vide `.character-sheet-windows` /
`.characters-sheet-content` et ferme les popups d'info). `save( mode,
file_name )` pousse Firestore d'abord, puis télécharge le .json indenté (mode
json) ou le `.js` historique `let <uuid> = ...;` (mode base, fallback) ;
`_downloadFile` enregistre `CONTROLLER.Character.last_download` pour les
tests ; `_showSaveToast( msg )` affiche `.save-toast` sous la barre
d'onglets 2,5 s (retour utilisateur : « un petit rendu visuel sauvegarde
réussie »). Popups sur le slot edition_popup : définir `close()` (contrat
`event__form__reset`). Tests : `scenario_save_json.js` (popup, backup
téléchargé, load valide/invalide, ordre des champs — voir Round 105).

Round 104 = FIRESTORE NE PRÉSERVE PAS L'ORDRE DES CHAMPS (bug intermittent,
1 fois sur 3, crash `capacity_by_level` au boot sur `?id=...`). Cause :
les synchros « in-case » de `setData` partaient du principe que
caractéristiques/race sont chargées AVANT les histories (vrai pour
JSON.parse du fichier local, faux côté Firestore). Fix v1 : dans
`2-level-history.js`, les entrées construisent leurs lignes quand
`class_name` ET `level_skill` sont connus tous les deux (buildSkills
idempotent) ; un `updateData` sur `CHARACTER.Current` rejoue
`event__level_up__sync_lines` sur toutes les histories une fois TOUTES les
clés posées. Test : `[LOAD JSON] ordre des champs indifferent` (réordonne les
clés des entrées, boot via `_boot`). RÈGLE : tout calcul au chargement qui
dépend d'un autre champ du document DOIT passer par ce passage final, pas
par un case setData.

Round 105 = ORDRE FIRESTORE, COUCHE STAGING + WARNINGS FANTÔMES (retour
utilisateur : 3 onglets ouverts sur splinter = 3 badges Progression
différents 5/6/10, langues/compétences manquantes). Deuxième couche du bug :
le staging `level_skill` des entrées était consommé par une synchro
intermédiaire (tournant avec un mauvais mod INT) et l'entrée d'ascendance
était DÉTRUITE (staging compris) si la race n'était pas encore chargée —
les lignes reconstruites au passage final repartaient vides (valeurs perdues
+ warnings fantômes). Fix : flag `param__level_up__final_load` posé par le
passage final de `updateData` — le staging n'est vidé (`level_skill = null`)
que par cette synchro finale, dans les 4 histories (entrées 2/7/9/11,
conteneurs 6/8/10) ; les synchros in-case de `setData` sont SUPPRIMÉES (setData
ne tourne qu'au chargement, le passage final couvre tout). Côté
caractéristiques, même principe : `event__replay_saved_bonuses` (passage
final) rejoue la consommation des cellules EDITED via `_emitSavedPlacements`
dans `characteristic.js` — sinon le pool de bonus de race/classe/historique
restait non consommé (warning fantôme sur la colonne Race, cas splinter
Homme-rat) quand `characteristics` est relu avant sa source. Les pools étant
bornés à 0 (`Math.max(0, …)`), le replay est idempotent dans l'ordre normal.
Tests : `[LOAD JSON] ordre racine indifferent` renforcé (valeurs Draconique /
Diplomatie restaurées, pas seulement les comptes) ; `[LOAD SPLINTER]` boot du
VRAI save de splinter dans deux ordres de champs → badge et langues identiques
(calculés du save, jamais figés) ; `[CARACTERISTIQUES] ordre Firestore`
(pool race consommé, warning 0). Run : 265 OK / 0 ECHEC ×2.
Round 109 = CHOIX FINS DE L'HISTORIQUE (demande utilisateur : « il me ramène tout sans regarder s'il faut en choisir un parmi les X proposés ») : la carte écrite à la main `HISTORICS.CHOICES` (`sheet/js/historics/constant_historic_choices.js`, déclarée après `constant_historic.js` dans index.html + tests.html, survit au re-scrap) décrit par historique : `fixed_lores` (qualifiers forcés sur les entrées « Connaissance » de skills, dans l'ordre), `lore_picks` (`{ count, options }` — chaque pick consomme la prochaine entrée « Connaissance » et la remplace par une ligne à choix, options = « Connaissance (X) » ; options null = pool de tous les lores connus), `skill_picks` (`{ options, linked_feats }` — ligne « Compétence au choix » ; linked_feats mappe la compétence choisie au don qu'elle octroie, « * » = toute compétence choisie), `feat` (`{ fixed }` / `{ options }`) ou `fixed_feats` (plusieurs dons fixes = une ligne pré-validée par don, slot `historic_feat_<i>`), `languages` (langues fixes pré-validées) et `language_pick` (une langue au choix parmi `RACES.getKnownLanguages()`). Sans entrée carte : comportement d'avant (skills pré-validés, gift unique pré-validé, gift multiple = choix). `syncLines` de `11-historic-level-history.js` construit les cibles depuis la carte (slots `historic_lore_<i>`, `historic_choice_<j>`, `additional_language_<k>`), les lignes à choix restent en attente (RUNNING) jusqu'au choix ; le lien don↔compétence se pose automatiquement au `select_choice` (`_applyLinkedFeats`, flag `auto_linked` : un choix manuel sur la ligne don n'est pas effacé, vider la compétence vide le don auto-posé ; le staging save a priorité) ; `character.js` re-broadcaste `sync_lines` sur `historic_history` après chaque `select_choice` ; les langues de l'historique remontent dans le Général via `HistoricHistory.getSelectedLanguages()`. Constantes `LEVELUP.HISTORIC_CHOICE_KEY/LABEL`, `HISTORIC_LORE_KEY/LABEL`. 82 historiques couverts (revue manuelle phrase par phrase). Scénario `scenario_historique_choix.js` (5 tests : Charretier capable lié, Âme réincarnée count 2 + taken values, langues fixe/choix, feat fixed/fixed_feats, save/load). Run headless : 274 OK / 0 ECHEC ×2.
Round 110 = HÉRITAGE « undefined » POUR HUMAIN (bug utilisateur) : la liste scrapée `legacies` d'une ascendance peut contenir de la prose (« Ces héritages proviennent de la Boîte d'initiation... ») ou un nom absent de `LEGACIES.ENUM` (« Héritage talentueux », « Humain entraîné à la bataille (BI) »…) — `LEGACIES.Legacies.init` construisait un `LegacyPopup(null)` dont la clé restait undefined → onglet « undefined » dans la popup de choix. Correctif : `legacies.js` saute tout nom que `LEGACIES.getDataByName` ne résout pas (garde sur données scrapées, filtre à l'accès, survit au re-scrap). 8 noms non résolus sur l'ensemble des 50 ascendances. Test : `[HÉRITAGES POLYVALENTS] Humain = aucun onglet « undefined »`. Run headless : 275 OK / 0 ECHEC ×2.
Round 111 = PARTAGE EN ÉCRITURE D'UN PERSONNAGE FIREBASE (demande utilisateur : « j'ai partagé mon lien mais ils n'avaient pas accès à Firebase »). Le document Firestore `characters/{uuid}` porte désormais `owner` (uid) + `members` (tableau d'uids) ; `users/{uid}` = `{ email }` public en lecture résout e-mail→uid ; la collection `access_requests` porte les demandes d'accès. Règles Firestore à poser dans la console : `characters` — get si `request.auth != null` (l'invité connecté VOIT la feuille en lecture seule), create si `request.resource.data.owner == request.auth.uid`, update si owner ou membre (owner inchangé), delete si owner, list interdit ; `users` — read public, create/update si propre uid ; `access_requests` — create si propre uid, read si connecté, update/delete si demandeur ou propriétaire du personnage (via `get()` cross-doc). `firebase-remote.js` : `fetchDoc` (doc complet), `isMember`, `ensureUserProfile` (à chaque connexion), `findUidByEmail`, `getMemberInfos`, `addMember`/`removeMember` (arrayUnion/Remove), `createAccessRequest`/`listAccessRequests`/`hasPendingRequest`/`acceptRequest`, overlay `askAccess` (« Demander l'accès » dépose la demande). `character-controller.js` : `remote_access` = owner/member/readonly/local ; `init` lit `fetchDoc` puis : non membre → `remote_access=readonly` + `askAccess` + boot DEPUIS `doc.save` (l'invité voit la feuille en lecture seule — un boot local sans save local eval() un uuid inconnu et plantait, bug trouvé par le test) ; membre → boot doc + badge « Partagé » ; owner → boot doc, pas de badge. `_boot` pose `body[data-remote-access]`, désactive 💾 (`data-disabled=1`) en readonly et insère le badge `.remote-access-badge` (« Lecture seule » / « Partagé »). Garde : `event__save__open_popup` en readonly → toast « Lecture seule », pas de popup. Gestes `event__share__add/remove/accept/copy_link` → `_doShareAction` (résolution e-mail→uid, toasts) puis `_refreshShareData` qui pousse `event__share__data` à la popup. `save-popup.js` : section Partage (lien `?id=<uuid>` + Copier, liste des membres avec e-mails résolus et × sur les non-owner, champ e-mail + Ajouter, demandes pending avec Accepter) — owner seulement ; les valeurs ne voyagent jamais inline (data-attrs lus au clic). Le partage prend effet au prochain 💾. Tests : `scenario_partage.js` (5 tests, stub mémoire de 18 méthodes REMOTE.Save) + `TEST_stubRemoteSave` de `scenario_save_firestore.js` étendu à `fetchDoc`/`askAccess` ; `TEST.withCleanup(promise, cleanup)` dans `test_runner.js` garantit le restore des stubs même quand une assertion lève (sinon le stub fuit et fait échouer en cascade toutes les suites suivantes) ; `TEST.RESET.sheet` nettoie `body[data-remote-access]` et le badge. Bug trouvé en prod (Round 111, suite) : `_pushAs` écrivait `owner: user.uid` dans un set() merge à CHAQUE save — pour un membre la règle update (owner inchangé) refusait le push et la sauvegarde retombait sur le téléchargement du .js local. Correctif : `_pushAs` fait d'abord un get() — doc existant → `update({save,name,updatedAt})` sans owner, création → `set({...,owner:uid})`. Test de régression : vrai `_pushAs` contre un faux db qui enregistre set/update (assert update sans owner + owner conservé, set avec owner à la création). Requête `listAccessRequests` passée en un seul where (filtre status côté client) pour éviter un index composite. Run headless : 281 OK / 0 ECHEC ×2.
Round 112 = HISTORIQUES : CHOIX DE COMPÉTENCE SCRAPÉ EN ENTRÉES (bug utilisateur : Érudit proposait Arcanes/Nature/Occultisme/Religion toutes pré-validées au lieu d'un choix parmi 4). Cause : le scraper lit « qualifié au choix dans X, Y ou Z » comme une entrée qualify par option dans `skills` — `11-historic-level-history.js` en faisait des lignes fixes. Nouveau flag `from_scraped: true` sur un `skill_picks` de la carte : `_buildTargets` consomme les entrées scrapées dont le label est une option du pick (ils ne deviennent plus des lignes fixes) et pose UNE ligne « Compétence au choix ». Cartes ajoutées (constant_historic_choices.js) : Érudit (from_scraped + linked_feats Assurance), Chercheur de sort, Déterminé par le Tourment, Étudiant du Magaambya, Étudiant en magie, Favori, Prodige de la garde instruite, Réfugié de la Tapisserie (linked Assurance), Tuteur mystique + 3 listes fermées de lores : Clés de la destinée (9 options), Imprégné par les éléments (6 Plans), Survivant du Tourbillon de sable (2 lores libres). Les 21 autres choix de Connaissance « ouverts » (école/MJ/terrain) fonctionnent déjà via la ligne Connaissance à qualifier libre. Scan complet : outil `sheet/tools/scan_historic_choices.js` (node) — détecte dans les 489 descriptions scrapées les phrases « qualifié … ou/soit … » avec ≥2 compétences (30 historiques, 0 non couverts) ET les entrées `skills` contenant ≥2 compétences qualifiées (choix « ou » perdu par le scrap, ex. Disciple martial : 2 skills + 2 dons liés — résolu par une carte `skill_picks` from_scraped + linked_feats Acrobaties→Chute féline / Athlétisme→Saut rapide ; « et » dans la description = les deux accordées, pas un choix). Test : `[HISTORIQUE CHOIX] Érudit (from_scraped)` (3 lignes au lieu de 6, choix parmi 4, don lié auto, Q sur la compétence choisie, save par slot) + Étudiant en magie (carte classique). Run headless : 282 OK / 0 ECHEC ×2.
Round 113 = TRAITS DES ATTAQUES NATURELLES (demande utilisateur : « dans l’onglet ajustement, il faut que je puisse choisir les traits de l’attaque »). La valeur d’ajustement « attack » passe de « nom — dégâts — clé carac » à « nom — dégâts — clé carac — trait1, trait2 » (4e part optionnelle : les vieux saves à 3 parts relisent sans traits). Ajustements : nouveau sélecteur multi-pick attack__traits dans la ligne d’ajout (liste ADJUSTMENT.ATTACK_TRAITS écrite à la main, sous-ensemble mains nues du vocabulaire scrapé des armes — outil sheet/tools/scan_weapon_traits.js) ; chaque pick ajoute une chip retirable (×, événement event__adjustment__remove_trait routé dans le contrôleur comme les autres événements adjustment), le sélecteur revient à vide après chaque pick ; le + assemble la valeur avec les traits joints par virgule. Combat : combat.js parse la 4e part en attack_line.traits, et _resolveNaturalCharacteristic applique la règle PF2 Finesse (si le trait Finesse est posé et mod DEX > mod FOR, l’attaque roule sur DEX) ; combat_window.js rend les traits en chips .combat-attack-trait à côté du nom. CSS : chips .adjustments-attack-trait* (sheet_adjustments.css) et .combat-attack-trait* (sheet_combat.css), variables --c-trait-* existantes. Tests : [AJUSTEMENTS] attaque naturelle : traits en chips retirables, valeur composite au + (picks, chip ×, commit, save) et [COMBAT] attaque naturelle avec traits = chips ; Finesse = DEX si mod supérieure (chips DOM, parse domaine, règle Finesse). Run headless : 284 OK / 0 ECHEC ×2.
Round 114 = CONNAISSANCES : LABEL PERSONNALISÉ ACCEPTÉ POUR LES CAS NON PRÉVUS (demande utilisateur). Deux endroits : (1) Progression, les lignes lore au choix (slot historic_lore_*, options « Connaissance (X) » entières) : le sélecteur principal n’avait pas d’événement Entré, le filtre générique ne validait qu’une option existante. Nouveau event__level_up__lore_filter_enter posé sur ces lignes seulement (3-level-up-skill-with-select.js, _canonicalLoreValue : option exacte = canonique, sinon « Connaissance (<texte saisi>) » ; routage ajouté dans levelup_window.js, character.js, 2-level-history.js, 11-historic-level-history.js). (2) Ajustements, section Connaissances : le filtre acceptait déjà le texte libre mais le stockait brut ; désormais un label inconnu est normalisé en « Connaissance <label> » (sauf s’il commence déjà par « Connaissance »), cohérent avec les lores connus (affichage Général, save). Le sous-sélecteur de type des compétences à qualifier (liste + libre) existait déjà. Tests : [HISTORIQUE CHOIX] lore au choix accepte un label personnalisé via Entrée (valeur « Connaissance (du tissulien) », rang Q sur le slot, save) et [AJUSTEMENTS] connaissance label personnalisé normalisé (attente, +, save, affichage Général, retrait). Run headless : 286 OK / 0 ECHEC ×2.
Round 115 = PV DES DONS « PAR NIVEAU » + DÉTAIL PAR NIVEAU (demande utilisateur : « Robustesse rajoute des PV par niveau, ce n'est pas pris en compte » + « si je clique sur les PV total, j'ai besoin du tableau de calcul par niveau »). Carte écrite à la main `DON.FEAT_HP_PER_LEVEL` (constant_gift_hp_bonus.js, survit au re-scrap) : 6 dons « +1 PV max × niveau du personnage » (Robustesse, Robustesse de la montagne, Peau de fée, Coeur de jotun, Force de huit légions, Transformation du rejeton) — détectés par scan des 4019 descriptions scrapées, les phrases familier/monture/objet/PV-temp/soins exclues à la main ; outil durable `sheet/tools/scan_gift_hp_bonus.js` à relancer à chaque re-scrap. `CHARACTER.getFeatHpPerLevel()` somme la carte sur les dons actifs (lignes validées de la Progression via getActiveFeats + dons posés en ajustement kind "feat", dédup par nom). `computeTotalLife` ajoute `per_level × niveaux actifs` (un niveau désactivé ne compte pas, comme le reste du calcul). Recalcul + broadcast `event__health__max_changed` après chaque computeTotalLife des cas d'événements (take/remove level, level__toggle, toggle_skill/select_choice — la validation d'une ligne de don peut poser Robustesse —, adjustment add/remove, more/less) ; Général (champ PV), Combat (bande) et Progression (ligne PV) suivent en place sur cet événement (les fenêtres ne le re-dispatchent pas, pas de boucle). Popup PV (clic sur le total) : `getInformationData` porte désormais `levels_detail` (par niveau actif : classe, PV classe, mod CON, don, total) + une ligne de source « Dons (…) : X × N niveaux » ; le renderer HealthPopupRenderer affiche le tableau par niveau (`.popup-health-table`, colonnes Niveau/Classe/PV classe/Mod CON/Dons/Total) au-dessus des sources existantes. Tests : [PV DONS] ajustement Robustesse (+1×niveau, 3 affichages, retrait) et [PV DONS] don général validé en Progression au niveau 3 (+3 PV, popup = 4 lignes de tableau + 5 sources, vidage = retour).
Round 116 = CA : LE NIVEAU MANQUAIT DANS LE BONUS DE MAÎTRISE (bug utilisateur : « pour le calcul de la CA, le niveau n'est pas pris en compte »). `COMBAT.getArmorClassData` faisait 10 + dex (plafonnée) + bonus d'armure + bonus de rang, alors que les sauvegardes/compétences/attaques passent par `Masteries.getRollModifier` = niveau + carac + rang, et le DD des sorts ajoutait déjà le niveau : la CA était la seule valeur sans niveau. Correctif : rang Qualifié ou plus -> bonus de rang + `character.getLevel()` (même niveau que getRollModifier), rang Inexpérimenté/absent -> +0 (pas de niveau, règle PF2) ; la popup des sources gagne une ligne « Niveau » quand le rang est dû. Tous les affichages (cellule Combat, zone combat du Général, popup) lisent le domaine, rien à propager. Test : [COMBAT] CA = 10 + dex + armure + rang + NIVEAU (Magicien niv 5, défense sans armure Q, bouclier équipé : CA = 10 + dex + 2 + 5, source « Niveau » = 5 dans la popup, branche Inexpérimenté via stub = 10 + dex sans niveau). Run headless : 298 OK / 0 ECHEC ×2.
Round 117 = CLIC SUR LE TOTAL PV DE LA BANDE COMBAT (demande utilisateur : « quand je clique sur le total de PV, je voudrais voir le tableau d'explication de la somme des PVs »). Le tableau par niveau existait déjà (Round 115) mais seulement depuis la ligne « Points de vie : N » de la Progression ; le gros total « X / Y » de la bande PV de l'onglet Combat n'avait aucun clic, et le champ PV du Général bascule volontairement sur l'onglet Combat (décision antérieure, inchangée). Correctif : le bloc `.combat-health-points` de la bande porte la classe `health-link` + title « Détail du calcul des points de vie » + onclick `event__show_information__health` (même popup que la Progression : total + tableau par niveau + sources) ; CSS sheet_combat.css : curseur pointer + hover doré clair (`--c-gold-light`) sur la valeur. Test : [COMBAT] clic sur le total PV de la bande = popup détail (tableau = 1 en-tête + niveaux actifs, total = domaine). Run headless : 299 OK / 0 ECHEC ×2.
Round 118 = POPUP PV/CA : SOURCES EN « TEXTE PUIS VALEUR », AÉRÉES (retour utilisateur sur le HTML rendu : « inversé, le texte avant la valeur, tout alignés, pas collés au bord »). Les lignes de sources `.popup-health-source` (popups PV et CA, classes partagées) affichaient la valeur en premier et collaient au bord (`.popup-content` a 0 de padding horizontal, les autres blocs de popup ont 20px). Correctif : markup des deux `_sourcesList` (HealthPopupRenderer + ArmorClassPopupRenderer) inversé — span texte d'abord, span valeur ensuite — la valeur garde sa colonne alignée à droite (min-width 2em + text-align right) ; CSS popup_object.css : `.popup-health-sources` et `.popup-health-total` en padding horizontal 20px (convention des autres blocs), `.popup-health-table` en margin horizontal 20px, lignes de source en `padding: 6px 0`. Test : assertion d'ordre (firstElementChild = texte, lastElementChild = valeur) dans [COMBAT] clic sur le total PV de la bande. Run headless : 299 OK / 0 ECHEC ×2.
Round 119 = SUPPRESSION DES ENTRÉES DU JOURNAL PV (demande utilisateur : « je ne peux pas supprimer les entrées d'un journal »). Le journal de l'onglet Combat (soins/dégâts/PV temp) n'avait aucun geste de retrait. Chaque `.health-history-entry` porte désormais `data-entry-uuid` (son timestamp) et une croix `.health-history-entry__remove` en tête à droite (title : les PV courants restent inchangés), qui émet `event__health_history__remove_entry` avec l'uuid lu du data-attribute au clic. Routage : character-controller.js (groupe personnage) -> character.js case -> `Health.doActionAfter` -> `HealthHistoryEntries` : `removeContent(uuid)` + `refresh()` en place. Sémantique délibérée : la suppression ne rejoue PAS l'entrée — le PV courant est une donnée sauvegardée, jamais rejouée depuis le log (cf. applyToHealth) ; la suppression ne touche donc ni PV courant ni PV max, elle ampute seulement le log (et persiste au save). CSS sheet_combat.css : croix muted + pointer + hover `--c-gold-light`, `margin-left:auto`. Test : [COMBAT] journal PV : la croix × retire l'entrée (domaine + DOM + save/relecture, PV inchangé). Run headless : 300 OK / 0 ECHEC ×2.

Round 106 = OUTILS HEADLESS DÉDIÉS (l'agent ne lance plus msedge à la main).
`sheet/tools/run_headless_tests.ps1` : Edge headless avec PROFIL DÉDIÉ
`.tests_edge_profile`, kill UNIQUEMENT par CommandLine contenant ce profil
(jamais par nom d'image — le navigateur de l'utilisateur doit survivre),
rapport `REPORT: TESTS : N OK / M ECHECS` en sortie, dump brut dans
`.tests_dom_dump.html` (`#test-report`). `sheet/tools/check_responsive.ps1
[-Sizes "WxH,..."] [-Character <uuid>]` : audit responsive via
`responsive.html?id=<uuid>` + `sheet/tools/responsive_audit.js` (visite les 7
onglets + popups save/load/race/PV/objet à chaque taille, détecte les
débordements horizontaux), rapport dans `.responsive_dom_dump.html`
(`#responsive-report`), avec diagnostics LANGUES (base/choisies/ajustements)
et AJUST (chaque sélecteur d'ajustement rempli avec l'option la plus longue :
largeur, hauteur de ligne, `labelClipped` scroll>client). Headless Firebase
configuré (projet pathfinder-gsou) : l'audit clique `.remote-login-close`
d'abord. Artefacts gitignorés. Vert = deux runs consécutifs.

Round 107 = SÉLECTEURS DE L'ONGLET AJUSTEMENTS AGRANDIS (retour utilisateur :
« je ne peux pas tout lire »). CSS scopé `.adjustments-window` UNIQUEMENT
(les autres fenêtres ont leurs propres règles scopées) : conteneurs de
sélecteurs flexibles (`flex: 1 1 240px`, max 420px, min 160px ; 140/280/110
pour le sous-sélecteur Artisanat/Connaissance), `.adjustments-add-row` en
`flex-wrap: wrap` (la ligne passe sur deux lignes si la fenêtre est étroite),
libellés du header ET des options en `white-space: normal` + `overflow-wrap`
(plus d'ellipse tronquée), input d'explication `min-width: 180px`, entrées
existantes en wrap aussi. Audit AJUST à 1440/768/390 : `labelClipped=false`
partout, lignes sur 1 à 3 lignes selon la taille, aucun débordement.

Round 108 = SECTION HISTORIQUE DANS L'ONGLET PROGRESSION (demande utilisateur :
« les progressions de l'historique comme pour la classe ou la race »).
Nouveaux fichiers `sheet/js/levelup/10-historic-history.js` +
`11-historic-level-history.js` : `CHARACTER.HistoricHistory` (conteneur,
uuid `historic_history`, save clé `historic_history`) avec UNE entrée
`CHARACTER.HistoricLevelHistory( "1" )` tant qu'un historique est posé.
Lignes : une par compétence qualifiée de l'historique (type
`LEVELUP.HISTORIC_SKILL_TYPE = "historic_skill"`, dons FIXES pré-validés
SELECTED à la construction, rang Q direct poussé par `getMasteriesUpgrades`,
le qualificatif se gère comme une compétence qualifiée :
« Connaissance (du copiste) » via `_isSkillChoice` + sélecteur de type) +
une ligne don de type `skill_feat` (slot `historic_feat`, options =
`gift_skill` de l'historique, pré-sélectionnée si option unique, vrai choix
sinon, « ? » popup DON catégorie skill, alimente `event__get__active_feats`).
Changement d'historique = wipe des lignes (compteurs à 0 avant retrait) +
rebuild ; second clic sur la carte bibliothèque vide tout. Wiring dans
`character.js` (enfant + `children.add`, routage des events
toggle/select/qualifier/sync + `event__get__rank_contributions` et
`event__get__active_feats`, case `setData "historic_history"`, getter
`getHistoricHistory`, synchro sur `event__historic__select`) et dans
`levelup_window.js` : la section s'intercale AU NIVEAU 1, APRÈS l'ascendance
et AVANT la classe (ordre de création PF2), titre « Historique : <nom> (1) »,
classe `historic-up-block` (pas de CSS spécifique, partage `.level-up-block`).
Constantes `LEVELUP.HISTORIC_*` + icône 📜 dans `constant-level-up.js`.
Tests : `scenario_historique_progression.js` (3 tests : rendu/ordre/rangs Q/don
actif/save, relecture, changement + don à choix multiple + vidage).
Run : 265 OK / 0 ECHEC ×2.

### Style, commentaires, nommage

- Pas de prose descriptive dans le bloc JSDoc d'une classe : seul
  `@class` / `@extends` reste.
- Un commentaire ne se pose PAS par défaut : il ne survit que s'il porte une
  connaissance que le code ne peut pas montrer (règle PF2 non lisible dans
  l'opération, piège de la lib, format de données scrapées). Tout commentaire
  qui explique ce que la ligne d'à côté montre (un `if` de garde, un nom de
  méthode, une valeur de retour) se supprime. En cas de doute : on le supprime.
- L'héritage suit le rôle, pas l'habitude : un objet qui ne rend jamais
  de HTML n'hérite pas d'une interface de rendu (`CHARACTER.Masteries`
  ne descend plus de `OBJECT.InterfaceHtml` — aucun consommateur n'en
  attend le contrat).
- Pas de fonction dans une fonction : une closure locale devient une
  méthode privée de la classe (préfixe `_`) ou s'inline dans la boucle.
- Le nom décrit la chose calculée, sans collision avec un autre concept
  du projet : `save` prête à confusion avec la sauvegarde du
  personnage — un jet s'appelle roll (`getRollModifier`), "save" ne
  survit que dans le vocabulaire des jets de sauvegarde PF2
  (`save__fortitude` et ses frères, passés en anglais au Round 17).
- Aucun identifiant français dans le code, même dérivé du scraping : les
  corrections passent par des cartes écrites à la main qui survivent au
  re-scrap (ex. `CLASSES.ABILITY_KEY_OVERRIDES` : `maitrises_initiales`
  devient `initial_masteries`, lu via `LEVELUP.INITIAL_MASTERIES_KEY`).
- Fichiers JS en kebab-case : `3-level-up-skill-basic.js`,
  `level-up-global-warning.js`, `constant-level-up.js` (le dossier du domaine
  reste en un mot : `sheet/js/levelup/`). Préfixe numérique = ordre
  d'utilisation des classes du domaine (`1-` = le conteneur d'entrée), les
  fichiers `constant_*.js` se chargent avant les classes numérotées.
  Renommage par `git mv` + balises
  `<script>` de index.html et tests.html mises à jour en même temps. Les
  autres domaines suivront au fil du nettoyage (voir À faire).
- `computeHtml()` est une **commande** : elle construit et stocke son DOM
  (`this.dom_element`), ne retourne RIEN — l'élément se récupère par
  `getDomElement()` (jamais de `addElementTo( x.computeHtml(), ... )`,
  l'idiome est `x.computeHtml(); addElementTo( x.getDomElement(), ... )`).
- Un champ d'identité porte son **nom métier**, l'uuid s'en dérive :
  `LevelHistory.level_name`, la ligne reçoit `level_name` par données —
  jamais de `this.uuid`/`this.key` générique
  quand la valeur est un nom du domaine (le renommage va jusqu'au bout,
  `getUUID()` retourne le champ métier).
- Classes CSS avec trait d'union : `level-up-row-label`, `level-up-block`,
  `level-up-window` — jamais `levelup-*` (idem data attributes).

### Identité, événements, accesseurs

- Un objet s'identifie par son uuid : un événement ciblant un objet porte
  uniquement son uuid (`param__level_up_skill__uuid`), jamais un couple de
  paramètres redondants. Routage par `getContentByUUID`, pas de garde null
  quand l'émetteur (le rendu vivant de l'objet dans son conteneur) garantit
  l'uuid. Exception systématique : dans un broadcast
  (`doActionAfterContentChildren`), TOUS les conteneurs frères reçoivent
  l'événement — celui qui route par uuid DOIT garder le null, sinon le
  premier non-porteur crashe et le porteur ne reçoit jamais rien (bug du
  Round 3). Les clés dérivées de l'identité se construisent avec
  `getUUID()` (cf. `_getPreservedValues`).
- Les requêtes d'un conteneur sur ses enfants passent par des événements de
  collecte quand le regroupement est calculé, mais un regroupement
  **structurel** devient un objet : `LevelUpSkills` (un objet par niveau, son
  compteur, son bloc rendu par lui-même) a remplacé
  `event__get__level_up__with_level` — le routage par niveau est structurel,
  plus rien n'est filtré. Le broadcast d'un événement ciblé (`toggle_skill`)
  se fait par `doActionAfterContentChildren` (params en 2e position), le
  porteur de l'uuid route, les autres ignorent (garde null justifiée).
- Pas de garde défensive sur les données de save : les fichiers `sheet/save/`
  sont **générés par `getDataToSave`, jamais écrits ni édités à la main**
  (décision Round 4). Une clé absente ne déclenche jamais le case, une clé
  présente est un objet bien formé. Une garde ne survit que si un émetteur
  réel ne garantit pas le paramètre (broadcast uuid, re-render vivant).
- L'événement déclencheur circule le plus longtemps possible : quand un objet
  re-dispatche le plat, il repasse l'événement D'ORIGINE
  (`this.level_up_skills.doActionAfter( event_name, params )`), jamais un
  événement synthétique de conséquence (`event__level_up__build_skills` a été
  supprimé pour ça). Chaque consommateur écoute les événements déclencheurs qui
  le concernent (`LevelsUpSkills` maintenance sur `form__element_changed`,
  `take_level`, `remove_level`, `level__toggle` — le build initial vit dans
  `updateData`, plus dans un événement) et
  garde la main pour faire du spécifique par événement si besoin.
- Pas de référence au parent **structurel** stockée dans un objet enfant :
  la dépendance passe en paramètre de l'événement au moment où l'objet en a
  besoin (`param__current_character__object`, clé existante posée par le
  personnage avant son re-dispatch), jamais en champ construit au départ
  (`new CHARACTER.LevelsUpSkills( this )` a été refusé pour ça ; le bloc
  levelup a fini par disparaître, Round 7). Round 8 : plus AUCUNE exception —
  la ligne elle-même ne stocke plus son entrée : la valeur lui arrive en
  paramètre (construction, rendu), jamais l'objet parent — et depuis le
  Round 10 la phase de la ligne EST l'état de validation : l'entrée ne lui
  pousse plus rien au toggle, elle inverse sa propre phase.
- Minimiser le code : un accesseur ne survit que s'il a un consommateur
  productif (un message d'assertion de test ne compte pas), et un objet
  expose des intentions métier, pas ses champs bruts — masteries demande
  `getMasteriesUpgrades()` et `getSourceLabel()` au skill validé, jamais la
  classe ni la clé de capacité. Un seul accesseur d'état par donnée
  (`isActive` / `isEnabled` ; l'inversion se fait aux points
  d'appel). Le re-render en place s'appelle `updateHtml()` (la ligne levelup
  reçoit l'état en paramètre, Round 8).
- Pas de signal visuel redondant : `has-pending` (barre sur le titre du bloc
  de niveau) a été supprimé avec son événement de collecte — quand les
  badges de ligne et le warning global portent déjà l'information, un
  signal de zone n'ajoute rien.

### Conteneurs dérivés d'une source de vérité (modèle incrémental)

- Un conteneur qui dérive d'une source (historique, classes, ...) se
  construit **une fois** au chargement (le personnage appelle
  `levels_history.buildSkills()` dans son case `levels_history`, juste
  après `updateData` — la structure ET les états arrivent ensemble), puis
  se **maintient** : un objet par entrée ajoutée (le MÊME appel idempotent
  couvre chargement, prise de niveau et ajout de classe), retrait de
  l'objet avec son entrée, synchronisation d'état en place pour le reste.
  La re-dérivation complète à chaque événement est un anti-pattern, et le
  "preserve" (récolter l'état vivant avant de tout casser) n'existe que
  parce qu'on a détruit ce qu'il ne fallait pas détruire.
- L'uuid d'un objet dérivé vient de l'**identité stable de sa source** (le
  nom de l'entrée, jamais réutilisé), jamais de sa position : remove et
  toggle deviennent du routage `getContentByUUID` pur, aucune renumérotation
  à maintenir. Les clés de save et les ancres de scénarios suivent.
- Graine de save (Rounds 5-6, Round 10) : **la structure dérivée vit sur sa
  source de vérité** (l'entrée construit ses lignes une fois) et **la phase
  de la ligne EST la donnée de validation** (Round 10) — `isActive()` lit la
  phase, `getDataToSave` dérive `level_skill` des lignes
  ( `{ slot_key: line.getDataToSave() }`, booléen pour une ligne simple,
  valeur choisie pour une ligne à sélecteur, chaque ligne rendue y figure,
  validée ou non), et les valeurs chargées reconstruisent les lignes dans
  le case `level_skill` de l'entrée (Round 13).
  Conséquences : le save de l'état reste porté par la clé
  unique `levels_history` (plus de clé `level_up_skills` séparée), le
  contrat d'ordre des clés du save disparaît (structure et états arrivent
  ensemble), et la ligne ne sauvegarde rien (l'entrée dérive).
- Un état actif/désactivé est une **couche** posée sur un environnement qui
  reste vivant : les objets gardent leurs états, la couche s'exprime au
  rendu (l'objet ne rend pas ses enfants) et dans les calculs (le
  consommateur saute l'objet via son accesseur d'état), jamais par
  destruction/reconstruction.
- Vider un conteneur : `removeAllContentFromIndex( 0 )`, jamais
  `resetContents()` — elle appelle `remove()` sur chaque enfant, méthode
  qu'aucun enfant de conteneur ne définit (seul `DoActionAfter` en fournit
  un, no-op).
- Renommer la propriété d'identité d'un enfant de conteneur oblige à
  compenser le contrat de save du parent : le `getDataToSave` hérité groupe
  les enfants sous `getKey()`, donc l'enfant définit son propre `getKey`
  (cf. `LevelUpSkillsClass.class_name`).

### Les compteurs dans toutes leurs forces

- Un compteur GS n'est pas forcément un composant graphique. Mécanique lib :
  `setCountersParent( parent )` branche chaque compteur sur le compteur du
  même type du parent (`parent.getCounter( type )`), la chaîne est donc
  compteur → compteur ; `counter.setParent( obj )` fait pousser le total à
  chaque changement via le contrat `obj.update( name, nb )` ;
  `addTargetsDomElement( dom, data_name )` pousse la valeur en data
  attribute sur n'importe quel DOM (`updateTargetsDomElement`), et le CSS
  réagit à cette data. Un même compteur peut alimenter plusieurs DOM
  (badge d'onglet + div de zone).
- Un label peut être un objet compteur dédié (l'exemple historique
  `CHARACTER.LevelUpGlobalWarning` a été supprimé au Round 78 — les
  badges suffisent) ; le même contrat `update( name, nb )` vit aujourd'hui
  sur `CHARACTER.StuffsWindow.update` : le compteur bulk du domaine
  pousse, la fenêtre réécrit sa barre d'encombrement. À la
  souscription, synchroniser la valeur courante (le compteur ne repousse
  qu'au changement) : `label.update( counter.uuid, counter.getValue() )`.
- Généralisation : si la valeur d'un compteur doit influencer une zone
  (style, présence), l'objet qui gère la zone porte le compteur et le style
  se déduit de la data poussée ; jamais de recalcul manuel de classe dans la
  fenêtre.
- Retirer un objet d'un conteneur : son compteur pousse 0 au parent AVANT
  le retrait (`counter.showForParent( false )` → `updateParents` pousse 0 →
  le `update( name, 0 )` du parent **supprime** la clé du mapping, pas de
  clé fantôme, pas de reset du conteneur). Le mapping du parent est clé par
  l'uuid du compteur enfant, pas par l'uuid de l'objet.

### Méthode de travail

- Jamais de commit ni de push par l'agent : la gestion des commits et des
  pushes (`git commit`, `git push`, remotes) appartient à l'utilisateur —
  l'agent livre du code modifié dans la copie de travail, rien d'autre.
- Format de message de commit exigé par l'utilisateur (2026-12-10, précisé
  le 2026-12-14, le 2026-12-15) : quand l'utilisateur demande « message commit », l'agent
  fournit UNIQUEMENT une liste de bullets points (`• sujet : ce qui change`)
  avec des explications courtes, copiable telle quelle dans PyCharm — PAS de
  paragraphe introductif, PAS de bloc de code markdown, PAS de phrase de
  conclusion. Un bullet par feature, pas par fichier, le plus court possible :
  UN SEUL sujet par ligne, jamais de retour à la ligne dans un bullet. Chaque
  bullet occupe SA PROPRE ligne, séparée par un vrai retour à la ligne (jamais
  tous les bullets collés sur une seule ligne) — exemple :
  • sujet un : ce qui change
  • sujet deux : ce qui change
  Les modifications
  d'AGENTS.md lui-même et les scénarios de test (`sheet/js/tests/`) ne
  figurent JAMAIS dans le message de commit.
- Le test de la partie la plus avancée appartient à l'UTILISATEUR : les
  scénarios verrouillent le comportement déjà vérifié, l'utilisateur explore
  la frontière lui-même dans la vraie feuille (ses retours manuels — fond du
  sélecteur, doublons de compétence — trouvent ce que les scénarios ne
  voient pas). On n'automatise pas au-delà du dernier état vérifié ; quand
  l'utilisateur a vérifié un comportement de frontière, il entre dans le
  scénario au run suivant.
- Nettoyage fichier par fichier avec arrêt et relecture utilisateur à
  chaque fichier ; une décision par run de tests, le run `tests.html`
  appartient à l'utilisateur (le code et le scénario s'adaptent ensemble).
  L'agent pré-valide en headless (`run_headless_tests.ps1`, deux runs verts
  consécutifs) avant de rendre la main ; le rapport final reste celui de
  l'utilisateur dans son navigateur.
- Firestore (chargement distant) ne préserve PAS l'ordre des champs du
  document (Rounds 104-105) : tout état dérivé au chargement (lignes
  d'historique, staging `level_skill`, pools de bonus de caractéristiques)
  DOIT être posé par le passage final de `CHARACTER.Current.updateData` /
  `event__replay_saved_bonuses`, jamais par un case `setData` isolé —
  verrouillé par des tests qui réordonnent les clés du save (jusqu'au vrai
  save de splinter booté dans deux ordres).
- Les renommages mécaniques (classes CSS, clés, uuid) se propagent aux
  scénarios dans la foulée ; les scénarios identifient les objets par uuid
  (`getContentByUUID( "5__expertise_en_reflexes" )`), pas par comparaison
  de clés.
- Le CSS mort se supprime au passage : bloc `body[data-levelup-missing]` de
  `sheet_levelup.css` enlevé (aucun JS ne posait l'attribut, et couleurs
  brutes interdites par la règle des variables `--*`).

Round 120 = ONGLET NOTES EN LISTE TRIABLE AVEC RECHERCHE (port du POC C:\dev\poc\onglet-notes validé par l’utilisateur : « fais ce que tu m’as montré dans le poc »). La vue par sections disparaît : liste plate en grille partagée en-tête/lignes (Catégorie 150px / Titre / Aperçu / actions), en-têtes Catégorie et Titre cliquables (▲▼, tri localeCompare « fr », catégorie triée au secondaire par titre), bouton « Ordre d’ajout » pour revenir à l’ordre du conteneur. Puces de filtre par catégorie avec compte (« Toutes (N) » + une puce par catégorie, dans l’ordre d’apparition). Recherche full-text façon Bibliothèque : un champ + « + », commit par Entrée OU le bouton (claviers virtuels), chaque filtre posé devient un tag retirable par sa ×, un tag matche catégorie OU titre OU texte complet (toLowerCase + indexOf), les tags se combinent en ET ; états « Rien ici pour le moment » (vide) et « Aucune note ne correspond aux filtres posés » (filtré à zéro). Clic sur une ligne = dépliage du texte complet en pleine largeur (la roue ⚙ et la croix × gardent leurs handlers inline sur data-uuid, le bus stoppe la propagation). L’état de vue (tri, filtre, tags, ligne dépliée) vit sur l’instance de la fenêtre et survit aux re-rendus (ajout/retrait/édition, activation de l’onglet), comme la Bibliothèque. La popup d’édition (note-edit-popup.js) est inchangée. UI de la fenêtre en addEventListener direct sur son propre DOM (pattern Bibliothèque), seuls ajout/retrait/édition passent par le bus. Media query < 720px : la colonne aperçu se replie, les actions passent en 3e colonne. Fichiers : constant-notes.js (nouvelles constantes), notes_window.js (réécrit), sheet_notes.css (bloc sections remplacé), scenario_notes.js (8 tests : page vide, ajout+dépliage, tri, filtre, recherche tags, édition, retrait, save/load). Run headless : 310 OK / 0 ECHEC ×3 (300 avant, +10 assertions notes).

Round 121 = SUPPRESSION DU SEUL LABEL « PARTAGÉ » (décision utilisateur 2026-12-10, précisée après un premier passage trop large finalement annulé : la fonctionnalité de partage en écriture RESTE — membres, demandes d'accès, section Partage de la popup 💾, collections users/access_requests et règles Firestore inchangées). Seul le badge « Partagé » à côté du 💾 disparaît : `remote_access` vaut toujours owner/member/readonly/local et un membre garde le 💾 actif, mais aucun badge n'est posé en member (character-controller.js) ; le badge « Lecture seule » est conservé en readonly. Test : scenario_partage.js, boot membre = remote_access member + 💾 actif + AUCUN badge.

Round 122 = NOTIFICATION LOOT : LIGNE ENTIÈREMENT PRISE PAR LE PERSO = « sac à dos » EN VERT (demande utilisateur 2026-12-17 sur test2 : « 0× Dague — à identifier — pris par test2 » + ligne « Pris : … » séparée → « Dague — à identifier — sac à dos » en vert). Dans notifications_window.js `_buildLootLine` : à 0 restant, si aucun claim lu (prise locale) OU mon nom (`getNameObject().getValue() || getUUID()`, même repli que character.js à la prise) est dans les claimants → texte « <item> — à identifier — sac à dos » (LOOT.IN_BACKPACK_LABEL) + classes `taken mine` ; sinon inchangé « 0× … — pris par X ». Idem ligne argent (`_buildLootCoinsLine`) : « Argent : <total> — bourse » (LOOT.IN_PURSE_LABEL) + `mine`. CSS sheet_notifications.css : `.notes-loot-line.taken.mine .notes-loot-line-text { color: var(--c-ok) }`. Le feedback « Pris : N× … → sac à dos » (`loot_success`) est MASQUÉ quand la ligne visée est entièrement prise (la fenêtre stocke la ligne visée dans `loot_success_line`, test `_lootLineEmptied`) — il reste affiché sur une prise partielle. Tests : scenario_loot.js (prise offline « Flèche — sac à dos » + mine + plus de `.notes-loot-success` ; claim serveur : « Tout » sur le restant → « sac à dos », la ligne de Milo reste « pris par Milo »), scenario_identification.js (ligne « ! » → « Dague — à identifier — sac à dos »).

Round 123 = RUNES À PART COMME LES TRAITS (demande utilisateur 2026-12-17 : « Dague (Puissance d'arme +1) » affichait tout le nom ; les runes doivent être des chips à part, comme les traits, et visibles dans la configuration de l'objet). Nouveaux helpers constant-stuff.js : `STUFFS.isRuneLabel(label)` (cache paresseux des entrées dataset nommées « X (rune) ») et `STUFFS.splitRunesOf(name)` → { item, bonuses, runes, free } — un nom qui EST une entrée dataset reste entier (« Huile (1/2 l) »), idem si la base est inconnue (nom libre) ; seule une parenthèse dont la base est dans le dataset est découpée (runes reconnues vs bonus libres). Carte (stuffs_window.js `_addObjectCell`) : le nom n'affiche que le modèle de base (`splitRunesOf().item`, infobulle = nom complet quand identifié), la box `.stuffs-entry-runes` (flex 1 1 100%, propre ligne comme `.stuffs-entry-traits`) porte les runes en chips `.stuffs-entry-rune` dorées cliquables → `event__show_information__item` avec `data-rune` = « X (rune) » (les runes sont des entrées dataset avec leur propre fiche) ; bonus libres = chip neutre `--free` ; non identifié = box absente, révélation partielle = runes révélées + chip « … » (`--hidden`), le trait « Magique » reste dans la box traits. Popup d'édition (stuff-edit-popup.js) : ligne « Runes » en lecture seule (le nom ne se renomme pas) avec les mêmes chips. CSS sheet_stuffs.css : `.stuffs-entry-runes/.stuffs-entry-rune(--free/--hidden)`. Tests : scenario_identification.js (non identifié = pas de box runes ; partiel = base + runes révélées + « … » hors des traits ; nouveau test : identifié = base + chips, clic chip = popup « stuff__Puissance d'arme +1 (rune) », popup édition = ligne Runes).

Round 124 = NOM « NORMAL » TANT QUE NON IDENTIFIÉ (demande utilisateur 2026-12-17 : « Arc du tueur de soleil » ne doit pas s'écrire avant identification complète, et pas tous les tags en dessous — l'objet reste « un arc normal »). Nouveau helper `STUFFS.mundaneNameOf(name)` (constant-stuff.js) : nom composé de runes -> modèle de base (« Dague (Puissance d'arme +1) » -> « Dague ») ; entrée nommée magique (trait Magique/Artefact/Unique) -> premier mot du nom (« Arc du tueur de soleil » -> « Arc », « Dague empoisonnée » -> « Dague ») ; entrée mundane ou exacte (« Huile (1/2 l) ») -> inchangé. `CHARACTER.Stuff.getCardName()` (stuff.js) : non identifié -> mundaneNameOf, identifié -> splitRunesOf().item. Carte (stuffs_window.js) : la valeur affichée ET l'infobulle d'équip (`_computeEquipTitle`) passent par getCardName() (plus de fuite du nom réel en tooltip) ; non identifié = AUCUN trait scrapé affiché (seule la puce « À identifier », + « Magique » en révélation partielle). Ligne loot « ! » (notifications_window.js) : mundaneNameOf. Tests : scenario_identification.js (dague empoisonnée -> « Dague » + plus aucun tag ; nouveau test artefact arc : « Arc » + 1 seule puce + pas de runes + pas de fuite title, puis unidentified=false -> nom réel + 2 chips runes + traits artefact).

Round 125 = PLUS DE « — à identifier » DANS LES NOTIFICATIONS LOOT (demande utilisateur 2026-12-17 : le suffixe restait périmé une fois l'objet révélé). `_buildLootLine` (notifications_window.js) n'ajoute plus le suffixe « — à identifier » (ni branche normale ni branche « sac à dos ») : la ligne affiche juste le nom (nom « normal » mundaneNameOf si envoyée « ! ») — « 2× Dague », « Dague — sac à dos ». Le marqueur « à identifier » reste sur la CARTE de l'objet (puce « À identifier » de l'onglet Équipement) et dans les badges admin des templates (LOOT.lineBadge, inchangé). Tests : scenario_identification.js (ligne « 2× Dague », prise « Dague — sac à dos »).

Round 126 = BOUTON 🔄 DANS LE PANNEAU IDENTIFICATION ADMIN (demande utilisateur 2026-12-17 : obligé de changer d'onglet pour voir les nouvelles demandes). Bouton `#identify-refresh` (« 🔄 Relire ») dans la rangée d'actions de `pane-identify` (admin.html + admin-tests.html), appelle `ADMIN.Main.refreshIdentify()` (exposé dans l'API admin.js) -> `renderIdentifyRequests(true)` : relecture Firestore de `identify_requests` SANS changer d'onglet, et au relu manuel le feedback affiche le compte (« 2 demandes en attente. » / « Aucune demande en attente (relecture faite). »). Le rendu à l'activation d'onglet reste inchangé (appel sans argument). Tests : scenario_admin.js (bouton présent au boot ; clic 🔄 = liste relue + feedback du compte).

Round 127 = RÉVÉLATIONS PARTIELLES CUMULÉES (bug utilisateur 2026-12-17 : « si j'ai identifié qu'une partie, quand je redemande j'ai encore tout à identifier — les parties identifiées ne sont pas sauvegardées ? »). Cause : `revealIdentify` mode « parts » (admin.js) ÉCRASAIT `st.revealed_parts` par les seules cases cochées de la nouvelle demande. Correctif : UNION — `merged = revealed_parts existants + cochées nouvelles`, `st.unidentified = merged.length < all.length` (sélection complète = révélation totale). Et `renderIdentifyRequests` lit aussi `st.revealed_parts` du save (`row.revealed`) : `_renderIdentifyRow` pré-coche + désactive (classe `already-revealed`, CSS admin.css) les runes déjà révélées, pour ne plus tout proposer à ré-identifier. Côté joueur inchangé (`_applyRemoteIdentifyFlags` reprend unidentified/revealed_parts du save distant au 🔄). Test : scenario_admin.js nouveau cas « révélations partielles cumulées » (case déjà révélée cochée+grisée, seconde révélation = union des 2 runes, unidentified=false quand tout est révélé).
Round 128 = CEINTURE À CONSOMMABLE (OBJET) + FIN DU « INVESTI » FANTÔME (demande utilisateur 2026-12-17, maquette + arbitrages validés, révisé après retour « ce doit être un objet, pas une location »). (a) Bug « Investi » : le SCRAPEUR `slotOf()` (rescrap_pf2e.js) mappait tout usage inconnu vers `"invested"` par défaut (3035 entrées dont toutes les potions, usage brut « held-in-one-hand ») ; « invested » n'existe pas dans les données source. Correctif : `"worn"` générique → `"invested"`, tout le reste non reconnu → `"none"` ; re-scrap offline + clean + check_custom_items (invested 3035 → 385, none 2650, diff limité aux lignes « Emplacement »). Pas de migration de saves : le slot n'est sauvegardé que s'il a été choisi explicitement. (b) La ceinture est un OBJET de base : entrée `STUFFS_CUSTOM` « Ceinture à consommable » (kind other, bulk L, Emplacement belt, trait home_made — PAS Consommable), posée automatiquement par `Stuffs.ensureBeltPouch()` appelé dans `Current.initWithData` (création ET chargement si absent — idempotent, une seule ceinture, refus d'ajout d'une seconde). Portée à la Taille (slot belt) dans le schéma Équipé ; sa carte porte `_buildBeltCases` : compteur « N / 10 unités » + 10 cases (une par entrée de contenu, ×N sur une pile, clic = popup d'édition de l'entrée). Le contenu vit sur la location INTERNE `belt_pouch` (flag `hidden` dans `STUFF.LOCATIONS` : ni section ni puce — les boucles chips/sections skippent les hidden ; la validation de location continue de la connaître). Règles : consommables seulement (`STUFFS.isConsumable`) et 10 UNITÉS max (une pile compte sa quantité) — gardes `_canEnterLocation` (set_location) et `_canAddStuff` (ajouts, y compris empilement sur une entrée déjà dans la ceinture), refus via `last_move_refusal` (affiché `.stuffs-add-error` par la fenêtre) ; le sélecteur de location de la popup d'édition ne propose la ceinture qu'aux consommables. Bulk : `CARRIED_LOCATIONS = ["equipped","belt_pouch","backpack"]` → le contenu compte à poids PLEIN. Retrait ou déplacement de la ceinture hors Équipé → `_returnBeltContent()` rend le contenu au sac à dos (+ ligne de journal). (c) L'ARGENT garde son système : `STUFF.COINS_LOCATIONS` = LOCATIONS sans les hidden, consommé par coins.js, coins-operation-popup.js et `_buildCoinsZone`. Tests : scenario_stuffs.js groupe « ceinture à consommable : objet de base » (auto-pose, case Taille + 10 cases, déplacement par popup, capacité en unités y compris empilement, refus non-consommable, retrait → sac, re-pose au chargement) + asserts des suites existantes adaptés (puces/sections sur locations visibles via `TEST_visibleLocations()`, counts inventaire +1 ceinture, DOM rafraîchi après re-pose). Run headless : 435 OK / 0 ECHEC ×2 (tests.html) + 25 OK (admin-tests.html). Renommée « Ceinture à consommable » (demande utilisateur, même round) : `STUFF.BELT_FORMER_ITEM_NAME` conserve l'ancien nom « Ceinture à potions » et `ensureBeltPouch` MIGRE un save qui le porte (entrée recréée sous le nouveau nom avec emplacement/lieu/commentaire/contenu conservés — le contenu vit sur la location belt_pouch, inchangée — pas de seconde ceinture) ; assert de migration dans le groupe du scénario.

Round 129 = TRI PAR NIVEAU DU SUJET ÉQUIPEMENT DE LA BIBLIOTHÈQUE (demande utilisateur 2026-12-17, maquette ASCII validée : puces comme la rangée Prix, portée Équipement seul). Nouvelle rangée de puces « Tri : » dans le conteneur `.library-stuff-filters` à côté de « Prix : » (`_buildStuffPriceRow` renommé `_buildStuffFilterRows`, les DEUX rangées y vivent — un test qui compte les `.library-filter-btn` du conteneur doit scoper par le label de SA rangée). Options `LIBRARY.STUFF_SORTS` : « Nom A→Z » (défaut `LIBRARY.STUFF_SORT_DEFAULT = "name"`, comportement d'avant), « Niveau ↑ », « Niveau ↓ » — le tri ORDONNE les cartes, ne filtre rien. Comparateur partagé `LIBRARY.compareStuffsBySort( entry_a, entry_b, sort_key )` dans constant-library.js : niveau lu par `LIBRARY.getStuffSortLevel` (champ scrapé `level` via `STUFF.DATA_KEYS["Niveau"]`, parseInt, NaN → null), les entrées SANS niveau rangent TOUJOURS en fin dans les deux sens, égalités départagées par le nom (localeCompare "fr"). État `stuff_sort` sur la fenêtre, reset au changement de sujet comme `stuff_price_filter` (les 3 points : init, pending_subject, clic de puce sujet). `_renderStuffList` trie le tableau filtré AVANT `_renderInBatches`. À noter : le dataset scrapé porte un niveau sur TOUTES les entrées (0 = mundane, distribution 0→28) — le cas « sans niveau » est un défaut du comparateur, pas une réalité du dataset. Tests : scenario_bibliotheque.js nouveau groupe « tri par niveau » (rangée rendue scopée par label, 3 puces, défaut actif, ordres attendus CALCULÉS du dataset par le comparateur partagé comparés à l'ordre DOM complet des `.library-card-name`, retour au défaut) + test Prix réaligné (scope par label « Prix : »). Run headless : 436 OK / 0 ECHEC ×2.

Round 130 = QUANTITÉ EN EXPRESSION COMPOSÉE dans le champ Nombre du formulaire de loot (demande utilisateur 2026-12-17 : « 3+2d6 », « -4+1D20 », « 25-2D8 » valides, tirage avec minimum à 0). Trois helpers dans constant-loot.js : `LOOT.parseQtyExpression( text )` (termes signés séparés par +/-, chaque terme = entier ou dé NdF casse indifférente avec xN optionnel, SANS espaces internes — tokenizer à curseur, signe OBLIGATOIRE hors premier terme, null si invalide), `LOOT.rollQtyExpression( terms )` (somme des termes, retourne le total BRUT), `LOOT.qtyExpressionText( terms )` (texte normalisé pour journal et round-trip). `LOOT.parseQtyPrefix` accepte l'expression EN DERNIER (les formes simples gardent la priorité : « 2-4 » reste une FOURCHETTE, jamais une soustraction — même ordre dans parseLootLine) et porte une clé `expr` (null sur les autres branches). `LOOT.parseLootLine` / `_parseAltSegment` : branche expression après dé/fourchette/fixe, préfixe `[0-9dDxX+-]+` validé par parseQtyExpression — si invalide, la ligne garde son texte entier comme nom (comportement d'avant). `LOOT.rollTemplate` : branche `active.expr` — `qty = Math.max( 0, raw )`, journal « expr « nom » → N (total X, borné à 0) » quand le brut est négatif ; le `expr` traverse le repli OU choisi (objet `active` reconstruit) ; une ligne à 0 n'est pas poussée, une monnaie à 0 n'ajoute rien. `LOOT.qtyPrefixText` et `LOOT.lineBadge` rendent l'expression (round-trip édition et badge de liste). Le formulaire admin ne change PAS structurellement : `qty_text`/`amount_text` sont du texte brut porté tel quel dans la syntaxe (`buildLineText`/`buildCoinText`) — seules les infobulles et le message « Quantité invalide » citent les expressions. Tests : scenario_loot.js nouveau groupe « quantité en expression » (parseQtyPrefix expressions acceptées + formes simples prioritaires + invalides, parseLootLine objet/monnaie/OU, round-trips buildLineText/buildCoinText, lineBadge, tirages déterministes Math.random stubbé via TEST.withCleanup : dés au max 3+2d6=15 / 25-2D8=9 pa / -4+1D20=16, bornage à 0 ligne non poussée + journal, monnaie bornée, repli OU en expression). Run headless : 437 OK / 0 ECHEC ×2 (tests.html) + 25 OK (admin-tests.html).

Round 131 = BUG EMPILEMENT PERDAIT LE FLAG « À IDENTIFIER » (retour utilisateur 2026-12-17 : pierre d'éternité envoyée en loot admin case Magique cochée, arrivée identifiée — nom complet + tous les traits affichés). Cause : `Stuffs.addStuffQuantity` (chemin de la prise de loot) fusionne une arrivée dans toute entrée empilable du même kind+value via `_findStackable`, qui ignorait l'état d'identification — une arrivée « ! » absorbée par une pile IDENTIFIÉE existante perdait son flag (et inversement). Les objets sans encombrement scrapé (ex. pierres d'éternité, bulk undefined → léger) sont empilables au sac, donc concernés. Tous les autres maillons audités conservent le flag (parseLootLine « ! », rollTemplate, buildLootEntry/effectiveUnidentified, loot.js relecture, transfert buildTransferLootEntry/addStuffFromData, updateData/setData). Correctif : `_findStackable( kind, value, unidentified )` — 3e paramètre optionnel, ne matche que les entrées du MÊME état (`isUnidentified()`) ; passé par `addStuff`, `addStuffQuantity` (fusion + garde `_canAddStuff`, signature étendue) et le case `event__stuff__add`. Même état = empile toujours, état différent = entrée DISTINCTE (serial) qui garde son flag. Test : scenario_identification.js groupe « empilement » (copie identifiée au sac + arrivée « ! » via addStuffQuantity = entrée distincte serial 1 avec flag + nom « Pierre » + pile identifiée intacte ; mêmes états empilent toujours dans les deux sens ; nettoyage) — contrôle négatif : sans le filtre le groupe échoue. Run headless : 438 OK / 0 ECHEC ×2.

Round 132 = CASE « MAGIQUE » AUTO-COCHÉE À LA SAISIE DU NOM (retour utilisateur 2026-12-25 : « Pierre d'éternité (fuseau blanc perle) » envoyée en loot sans la case Magique cochée arrivait identifiée — nom complet partout ; l'auto-cochage ne marchait que via le picker, pas à la saisie manuelle). Décision utilisateur validée : la case suit le nom saisi tant qu'elle n'a pas été touchée à la main. admin.js : nouveau `_syncMagicFlag( obj )` — si `obj.magic_touched` (posé par le onchange de `_lootMagicCheck`) la case ne bouge plus ; sinon `obj.unidentified = STUFFS.isMagicName( obj.item )` (trait « Magique » OU nom composé de runes, même règle que `LOOT.effectiveUnidentified` à l'envoi — « Huile (1/2 l) » reste mundane). Appelé dans le callback de frappe de `_lootItemInput` (re-render + focus rendu au champ par index dans l'ordre du document, même geste que le % qui franchit 100 — pas de re-render silencieux qui perdrait la frappe) et dans les deux chemins de pick du picker (remplace l'ancien `STUFFS.hasTrait` qui ne cochait que et n'était pas respectueux d'un décochage manuel). Champ `magic_touched: false` sur `_newLootLine` / `_newLootAlt` / replis de `_pushParsedLine` (état de formulaire, jamais sérialisé : `_lineToLegacy` ne lit que ses champs). Test : scenario_admin.js groupe « [ADMIN] loot : case Magique auto-cochée à la saisie du nom… » (saisie manuelle « Pierre d'éternité (fuseau blanc perle) » = case cochée + runes + « ! » dans la config ; décochage manuel puis nom magique = reste décochée ; nom mundane = décochée sans runes ; coche manuelle puis nom magique = reste cochée ; save relu). Run headless admin-tests.html : 26 OK / 0 ECHEC ×2.

Round 133 = JOURNAL ET POPUP D'ÉDITION : FUITE DU VRAI NOM D'UN OBJET NON IDENTIFIÉ (retour utilisateur 2026-12-25 : le journal affichait « Fouille : 1× Pierre d'éternité (fuseau blanc perle) » alors que l'objet n'est pas identifié — même règle que la carte/ligne de loot : tant que ce n'est pas identifié, seul le type s'affiche). Correctif en deux volets. (a) Journal (stuffs.js) : nouveau helper `_journalName( value, is_unidentified )` = `STUFFS.mundaneNameOf` si non identifié, le nom brut sinon ; câblé sur TOUTES les entrées qui nomment l'objet (Ajout, Donné à, Retrait, Équipé, Déplacé, Lieu, Commentaire, Caractéristiques, Emplacement, PV ×2, Quantité, Fouille via le flag `unidentified` de addStuffQuantity, Reçu via `stuff_data.unidentified` de addStuffFromData) — la clé `value` stockée garde le nom complet (donnée, pas affichage) ; le case remove fait le lookup de l'entrée AVANT le journal pour connaître son état. (b) Popup d'édition (stuff-edit-popup.js) : le nom affiché passe par `entry.getCardName()` quand non identifié (sinon nom complet inchangé) et la ligne Runes n'affiche que les parties révélées + « … » via le nouveau helper partagé `STUFFS.displayedRuneParts( stuff, name_parts )` (constant-stuff.js) — la carte (`_addRunesBox` de stuffs_window.js) est refactorée sur le MÊME helper (règle unique, plus de duplication). Tests : scenario_identification.js groupe « [IDENTIFY] journal et popup d'édition… » (libellés domaine + DOM sans fuite, clé data complète, popup pierre = « Pierre » sans ligne Runes, popup dague partiellement révélée = « Dague » + chip révélée + « … », nettoyage). Run headless tests.html : 439 OK / 0 ECHEC ×2. SURFACES ENCORE OUVERTES (signalées à l'utilisateur, non changées) : le tableau Attaques de l'onglet Combat et les sources de la popup CA nomment les armes/armures équipées par leur nom complet (combat.js getAttackLines / getArmorClassData) — masquer le nom y poserait la question des dégâts/jets affichés à côté (décision utilisateur à prendre) ; la puce « Magique » d'une révélation partielle ouvre la popup item dataset par le nom complet.

Round 134 = AUTO-SAVE 1 MIN APRÈS UNE RÉCUPÉRATION DE LOOT (demande utilisateur 2026-12-25, décisions validées : push Firestore SEUL, debounce « 1 min après la DERNIÈRE prise », toast discret). firebase-remote.js : nouveau `REMOTE.Save.pushSilent( uuid, save_data, name )` — whenAuth puis _pushAs si un utilisateur est DÉJÀ connecté, false sinon ; JAMAIS askLogin (le push manuel 💾 ouvre l'overlay si personne n'est connecté, l'auto-save ne doit pas). character-controller.js : `LOOT_AUTO_SAVE_DELAY_MS = 60000` (constante raccourcissable par les tests), `_loot_auto_save_timer`, `scheduleLootAutoSave()` — garde readonly/non configuré, clearTimeout + setTimeout (debounce), au tir : pushSilent sur l'état COURANT (getDataToSave relu au tir), toast « Sauvegardé (auto) » si ok ; factorisation `_poseUrlIdIfCreated( pushed, uuid )` extraite de save() et réutilisée (création Firestore = ?id= posé dans l'URL). character.js : `apply_and_notify` (chemin de succès de event__loot__take_line, en ligne ET transaction serveur) appelle `CONTROLLER.Character.scheduleLootAutoSave()` après le broadcast event__loot__taken — couvre objets, argent et transferts « Don de… ». test_runner.js : TEST.RESET.sheet vide le timer en attente (pas de push fantôme d'une suite à l'autre). Tests : TEST_stubRemoteSave étendu (pushSilent stubbé + journal __silent_pushes + restore) ; scenario_loot.js groupe « [LOOT] auto-save… » (phase 1 hors ligne = aucun timer ; phase 2 stubbé délai 150 ms : deux prises rapprochées = UN seul push, uuid + save contenant les objets pris, toast visible « Sauvegardé (auto) », aucun push avant le délai). Run headless tests.html : 440 OK / 0 ECHEC ×2.

Round 135 = COMPTE À REBOURS DE L'AUTO-SAVE DANS LA BARRE (demande utilisateur 2026-12-25, maquette validée : label à côté du 💾/📂, clic = sauvegarde immédiate) + correctif « Fin du rêve » resté en attente. (0) endDream (character.js) : le label de journal des entrées « Fin du rêve » (Vestibule des songes) nommait l'objet en entier — passe par `this.stuffs._journalName( entry.value, entry.isUnidentified() )`, même règle de masquage que les autres entrées (livré avec le run 440 OK ×2). (1) character_windows.js : `div.autosave-countdown` créé après le bouton 📂 dans computeHtmlWithData (`data-visible="0"`, title explicatif, onclick inline `event__loot_auto_save__now` — jamais de valeur inline). (2) character-controller.js : `_loot_auto_save_countdown_timer` (setInterval 1 s) + `_loot_auto_save_deadline` ; `scheduleLootAutoSave()` appelle `_showAutoSaveCountdown()` après avoir armé le timer (deadline = now + délai, data-visible 1, tick immédiat, interval recréé) ; `_updateAutoSaveCountdown()` recalcule le libellé « ⏳ N s » depuis la deadline (chaque prise repousse le label SANS toucher l'interval) ; `_hideAutoSaveCountdown()` (clearInterval + data-visible 0) appelé au tir du timer ET au clic ; le push est factorisé dans `_pushLootAutoSave()` partagé par le timer et le clic ; case `event__loot_auto_save__now` dans le switch du contrôleur (garde timer en attente, clearTimeout, hide, push immédiat). (3) CSS style.css — PIÈGE : le fichier est en `\r\r\n`, l'outil d'édition ne matche pas, insertion par script node en préservant les fins de ligne : `.autosave-countdown` order 1 + margin-left --s-sm (s'aligne après le 📂 dans le flex de la barre), doré atténué --c-gold-dark, border --b-thin + radius --r-md, display none / inline-block sur data-visible="1", hover --c-gold-light. (4) test_runner.js : TEST.RESET.sheet appelle `_hideAutoSaveCountdown()` (interval fantôme sinon). Tests : scenario_loot.js groupe auto-save existant étendu (phase 1 hors ligne = data-visible 0 ; phase 2 = label visible + libellé « ⏳ N s » après la prise, disparu quand le push part) + nouveau groupe « [LOOT] auto-save : compte à rebours dans la barre, clic = sauvegarde immédiate » (délai réel 60 s NON attendu : clic sur le label → 1 push immédiat, timer annulé, label masqué, toast « Sauvegardé (auto) »). Run headless tests.html : 441 OK / 0 ECHEC ×2.

Round 136 = IDENTIFICATION : COMPÉTENCE SEULE, PLUS DE JET (demande utilisateur 2026-12-25 : le dé est caché, la compétence utilisée suffit). `CHARACTER.StuffIdentifyPopup` (`stuff-identify-popup.js`) ne porte plus d'état d'étape ni de tradition stockée : le clic sur une compétence qualifiée émet directement `event__stuff__identify_commit` puis referme la popup ; `event__stuff__identify_roll`, le bouton d'envoi séparé, `_computeRollHtml` et le CSS `.stuffs-identify-roll*` / `.stuffs-identify-total` sont supprimés. character.js : le commit ne lit plus aucun `param__roll__*` et notifie avec la seule compétence ; `getIdentifyRollBonus` est supprimé (plus aucun consommateur). firebase-remote.js : `createIdentifyRequest` n'écrit plus `roll_d20` / `roll_bonus` / `roll_total` ; admin.js : la ligne d'une demande affiche uniquement perso + objet + tradition → compétence (rang), SANS jet même si une ancienne demande Firestore porte encore ces champs. L'infobulle de la puce d'identification suit. Tests : scenario_identification.js vérifie le parcours direct en une étape, la fermeture immédiate, l'absence de champ de dé et l'absence des trois champs `roll_*` dans la demande ; parcours owner et demande pending adaptés ; le stub Firestore ne produit plus ces champs. scenario_admin.js garde volontairement d'anciennes fixtures avec `roll_*` et asserte qu'ils ne sont PLUS affichés. Run headless : tests.html 441 OK / 0 ECHEC ×2, admin-tests.html 26 OK / 0 ECHEC ×2 (le groupe [IDENTIFY] isolé passe aussi 14 OK / 0 ECHEC).

Round 137 = NOM JOUEUR D'UN LOT = NOM DU LOT + PROVENANCE (demande utilisateur 2026-12-25 : le nom du template affiché chez le joueur était illisible ; il faut le nom donné au tirage, repli sur le template si vide, puis le commentaire de provenance s'il existe, partout chez le joueur). admin.js `generateDraft` : le repli du nom de lot passe de `template ×N` au NOM DU TEMPLATE SEUL, et `result.name = name` est posé avant `LOOT.buildLootEntry` — chaque tirage porte donc le nom du lot. Libellés `#draft-name` mis à jour dans admin.html et admin-tests.html. constant-loot.js `buildLootEntry` : nouvelle donnée `display_name` = `result.name + " — " + provenance` quand le commentaire est présent, sinon `result.name` ; `name` et `comment` bruts sont conservés. loot.js : `display_name` relu et persisté, `getDisplayName()` = `display_name || name`, `getProvenance()` = `display_name || comment || name`. notifications_window.js : la carte utilise `getDisplayName()` ; character.js : le journal argent utilise `getDisplayName()` et la prise d'objet utilise `getProvenance()`, qui alimente le commentaire de l'objet et le journal d'équipement. Ainsi le même « lot — provenance » apparaît sur la carte Notifications, dans la colonne Commentaire, dans le journal Équipement et dans le journal Argent. Anciens saves sans `display_name` et dons entre joueurs (`buildTransferLootEntry`, qui ne pose pas ce champ) : comportement strictement inchangé. Les lots déjà envoyés ne contiennent pas `draft-name` : pas de migration possible de leur nom personnalisé. Tests : scenario_admin.js couvre nom personnalisé + commentaire, repli template + commentaire et absence des deux ; scenario_loot.js nouveau groupe « nom joueur = lot + provenance… » (carte, commentaire objet domaine + DOM, journaux équipement et argent domaine + DOM, cas sans commentaire, save + relecture). L'ancien groupe de provenance est renommé « ancien loot sans display_name ». Run headless : tests.html 442 OK / 0 ECHEC ×2, admin-tests.html 26 OK / 0 ECHEC ×2.

Round 138 = PROVENANCE D'UNE PILE EXISTANTE : LA DERNIÈRE PRISE GAGNE (bug utilisateur 2026-12-26, save réel fourni). Diagnostic du save : les nouvelles entrées portent bien `display_name` (« Coffre — rêve ») et les nouveaux journaux sont corrects, mais les objets empilables ont `quantity: 3` et conservent `comment: "objet temp de transfert (copie)"`. Cause : dans `Stuffs.addStuffQuantity`, la branche de fusion `_findStackable` ne posait le commentaire que `if ( comment && !existing.comment )` — une pile ayant déjà une provenance gardait donc l'ancien nom de template même quand le journal de la nouvelle prise était correct. Correctif : si la nouvelle provenance est non vide et différente, `existing.setData( "comment", comment )` la REMPLACE — la provenance de la DERNIÈRE prise gagne sur la pile, y compris dans la popup d'édition et au save. Conséquence assumée par la demande « le nom du lot partout » : une nouvelle prise du même objet empilable remplace l'ancien commentaire de la pile. Les commentaires déjà sauvegardés ne sont PAS réécrits rétroactivement au chargement ; ils seront mis à jour à la prochaine prise. Test : scenario_loot.js groupe « pile existante… » qui reproduit le save (ancienne pile au nom du template, nouvelle prise de 2 flèches = quantity 3), asserte domaine + journal + save, ouvre la roue crantée par le geste réel et vérifie que `.stuffs-form-popup-comment-input` affiche « Coffre — rêve ». Run headless tests.html : 443 OK / 0 ECHEC ×2 (groupe [LOOT] isolé : 22 OK / 0 ECHEC).

Round 139 = RÈGLES ALTERNATIVES DANS AJUSTEMENTS (maquette validée par l'utilisateur 2026-12-26) : nouvelle section « Règles alternatives » en tête de `adjustments_window.js`. (1) « Primes d'attribut à chaque niveau » DÉPLACE la case de la barre de Progression sans changer le calcul : même événement `event__level_up__select_boost_rule`, même save `boost_rule`, pools resynchronisés puis `event__boost_rule__changed` fait reconstruire la Progression ; l'ancien CSS `.level-up-boost-rule*` part de `sheet_levelup.css`. (2) « Archétype supplémentaire (niveau 2) » ajoute un SECOND archétype, pas une dédicace gratuite : champs racine `free_archetype_rule` / `free_archetype_name`, conteneur `free_history = new CHARACTER.ArchetypeHistory( true )` sauvegardé sous `free_archetype_history`. `ArchetypeHistory` / `ArchetypeLevelHistory` sont généralisés par un flag free (uuid de conteneur, clé de save, titre « Archétype gratuit : … ») ; la ligne free porte `LEVELUP.FREE_ARCHETYPE_FEAT_KEY = "free_archetype_feat"` pour que les uuid `2__archetype_feat` et `2__free_archetype_feat` ne collisionnent pas dans le broadcast commun. Le bouton « Choisir… » ouvre la Bibliothèque en cible free (`pending_archetype_free`), qui exclut l'archétype principal et revient sur Ajustements ; les sections free se rendent après celles du principal au même niveau. Règle coupée ou niveau < 2 = sections et compteurs masqués SANS détruire les entrées ni le choix, la réactivation les restaure. Le conteneur free rejoint le passage final `param__level_up__final_load`, les sync take/remove/form, le routage select/toggle, `addParamForEvents` et le câblage des compteurs. Comme pour l'archétype principal, ces lignes n'alimentent pas `event__get__active_feats` (limite pré-existante inchangée). (3) « Monde onirique » : champ racine sauvegardé `dream_mode` ; tant qu'il est actif, `event__stuff__add` force la location `STUFF.DREAM_LOCATION`, une opération d'argent depuis `outside` redirige sa destination vers le Vestibule (les transferts entre bourses réelles et les dépenses ne changent pas), et `_applyLootTake` utilise le Vestibule quand le loot n'a pas de destination explicite. `_findStackable` reçoit la location et ne fusionne JAMAIS une pile entre monde réel et Vestibule, dans aucun sens — un gain onirique ne gonfle donc pas une pile réelle identique. La désactivation appelle l'`endDream()` EXISTANT (non magiques convertis en argent dans la bourse du Vestibule, magiques et monnaie conservés), puis broadcast `event__stuff__end_dream` et `event__dream_mode__changed` ; aucun second algorithme de conversion. Tests : `scenario_regles_alternatives.js` (5 parcours : niveau 1/2, choix Bibliothèque et dons indépendants, off/on + relecture en ordre quelconque, trois canaux de gains + frontière des piles, sortie et save/load) ; `scenario_ajustements.js` passe à catégories + Règles alternatives + Effets ; `scenario_boosts_alternatifs.js` cible la case déplacée. Run headless tests.html : 448 OK / 0 ECHEC ×2 consécutifs sur l'état final (admin inchangé).

Round 140 = LE RÊVE DEVIENT UN MODE DE JEU ACTIVABLE EN JEU (retour utilisateur 2026-12-27, maquette validée : bouton dans la bande PV + fond de feuille teinté) : la case d'Ajustements « Monde onirique » devient « Accès au monde onirique » — elle ne fait PLUS que débloquer le mode (champ save `dream_access`, event `event__dream_access__toggle`) ; le rêve s'active désormais par le bouton « 🌙 Rêve » de la bande PV de l'onglet Aventure (`combat_window.js` : conteneur `.combat-dream` visibilité par `data-access`, bouton `.combat-dream-button` état par `data-active`, libellés « 🌙 Rêve » / « 🌙 En rêve · terminer », event `event__dream__toggle` avec `param__dream__active` lu du data au clic). Tant que `dream_mode` est actif, le personnage pose `document.body.dataset.dreamActive = "1"` (dans `setData` et dans `initWithData` pour les saves sans la clé) et le CSS teint le papier : `body[data-dream-active="1"] .character-content` dans `style.css` pose `background-image: url(paper-fibers), var(--g-bg-paper-dream)` — EN COUCHES, la texture au-dessus du dégradé nuit violet (`--g-bg-paper-dream` de `_variables.css`) : PIÈGE, le `background-image: url(...)` de la règle de base `.character-content` écrase le dégradé d'un `background:` shorthand, un teint posé en shorthand serait invisible — plus `border-color: var(--c-dream-border)`. Sortir du rêve par le bouton garde l'accès coché ; DÉCOCHER l'accès pendant un rêve termine le rêve (Fin du rêve, décision utilisateur). Le bouton « 🌙 Fin du rêve (N) » de la section Vestibule (onglet Équipement) est SUPPRIMÉ avec `getDreamConvertibleCount`, le case `event__stuff__end_dream` du contrôleur et du personnage et le CSS `.stuffs-dream-end` : la sortie du rêve ne se fait plus que par le bouton de l'Aventure ou la case d'accès (le broadcast `event__stuff__end_dream` vers les fenêtres pour le feedback est conservé). Vieux saves : `dream_mode: true` relu force `dream_access = true` (un rêve actif suppose l'accès débloqué). Tests : `scenario_regles_alternatives.js` (3 groupes rêve réécrits — accès puis bouton, sortie par le bouton, décochage de l'accès en rêve — + assertions de STYLE CALCULÉ du fond : le dégradé #2E1F4D = rgb(46, 31, 77) présent en rêve, absent après) et `scenario_vestibule_songes.js` (Fin du rêve par le bouton de l'Aventure, absence du bouton Vestibule verrouillée). Run headless tests.html : 449 OK / 0 ECHEC ×2 consécutifs (admin 26 OK).

Suite Round 140 (décision utilisateur 2026-12-27) : l'équipement DÉJÀ possédé ne déménage PAS à l'activation du rêve (seuls les gains pendant le rêve vont au Vestibule — comportement conservé), et tant que le mode rêve est actif, toute carte de loot SANS destination mappée affiche le marqueur « onirique » (`notifications_window.js` `_buildLootCard` : `_traits.concat([ "onirique" ])` quand `!entry.getDestinationLocation() && isDreamModeActive()` — marqueur VISIBLE seulement, rien n'est persisté sur l'entrée ; le case `event__dream_mode__changed` de la fenêtre rafraîchit les cartes en place). Fonctionnellement les prises en rêve vont déjà au Vestibule via le repli de `_applyLootTake`, et hors rêve une prise redevient normale (sac à dos) puisque le trait n'est pas stocké — vérifié par le groupe « [ALTERNATIVES] loots en rêve… » de `scenario_regles_alternatives.js` (marqueur présent en rêve, absent après la sortie, `getTraits()` reste vide, prise hors rêve au sac). Run headless tests.html : 450 OK / 0 ECHEC ×2 consécutifs.

Round 141 = OBJETS ONIRIQUES ÉQUIPABLES EN RÊVE (demande utilisateur 2026-12-27, arbitrages validés : équiper seulement, seulement en rêve, conversion à la Fin du rêve même sorti du Vestibule) : un objet non magique du Vestibule des songes peut désormais être ÉQUIPÉ pendant que le mode rêve est actif — arme/armure sur le schéma (clic carte `event__stuff__equip` ou sélecteur d'emplacement « Équipé »), consommable dans la ceinture (`belt_pouch`) — mais PAS rangé au sac/entreposé, et hors rêve le verrouillage reste total. Mécanique : nouveau flag `dream_origin` sur `CHARACTER.Stuff` (init false, save clé `dream_origin`, setData, getter `isDreamOrigin()`, relu dans `stuffs.updateData` et `addStuffFromData` pour les transferts) posé quand une entrée QUITTE le Vestibule par un geste autorisé ; la garde `_canLeaveDreamWorld` est remplacée par `_canMoveDreamEntry( entry, target_location, dream_active )` (magiques : droit de passage partout ; objet onirique non magique : retour au Vestibule toujours permis, équipé/ceinture seulement si `dream_active`, sinon refus avec message — le paramètre `param__stuff__dream_active` est injecté par `character.js` dans les cases `event__stuff__equip` et `event__stuff__set_location` avant forward au domaine, pas de référence parent) ; `endDream` balaie désormais `stuffs.getDreamItems()` (instantané : location Vestibule OU flag dream_origin) au lieu de `getDreamEntries()` — un onirique non magique équipé ou en ceinture est donc converti en argent dans la bourse du Vestibule à la Fin du rêve, les magiques survivent (droit de passage) ; `_findStackable` gagne un 5e paramètre `dream_origin` : une pile onirique ne fusionne jamais avec une pile réelle. Tests : nouveau groupe « [ALTERNATIVES] objets oniriques équipables en rêve… » dans `scenario_regles_alternatives.js` (potion « Potion du chêne » en ceinture + dague équipée en rêve, flags posés, rangement au sac refusé même en rêve, save/relecture du flag, Fin du rêve : conversion des deux avec prix versé à la bourse du Vestibule, dague magique équipée survivante, refus hors rêve verrouillé) — les groupes de verrouillage existants de `scenario_vestibule_songes.js` restent verts (ils dispatchent hors rêve). Run headless tests.html : 451 OK / 0 ECHEC ×2 consécutifs.

Suite Round 141 (demande utilisateur 2026-12-27) : la Fin du rêve pousse une NOTIFICATION SYSTÈME dans la section « Événements » de l'onglet Notifications avec le CALCUL de la conversion en argent — `endDream` (character.js) collecte pendant sa boucle un `detail_lines` par objet converti (« nom : prix unitaire [× qty] = N pc », prix = `entry.price` du template s'il existe sinon prix dataset, nom masqué si non identifié via `_journalName`) et un compteur `kept_magic`, puis après l'opération de monnaie pousse `notes.addSystemNote( NOTES.DREAM_CONVERSION_TITLE, ... )` (constante « Fin du rêve » dans constant-notes.js) : première ligne = heure + « N objet(s) onirique(s) converti(s) : X pc → <monnaies via STUFF.formatCoinsTotal(STUFF.pcToCoins(X))> (bourse du Vestibule des songes) », puis une ligne par objet, puis « N objet(s) magique(s) conservé(s) (droit de passage) » si concerné. Poussée SEULEMENT si `converted > 0` (sinon elle remplacerait le calcul précédent par un « rien » — addSystemNote déduplique par titre) ; transitoire comme les notes système (jamais sauvegardée, ✕ retirable) ; le multi-lignes s'affiche au clic grâce au `white-space: pre-wrap` de `.notif-info-full` ; la fenêtre Notifications se rafraîchit sur `event__dream_mode__changed` broadcasté après endDream par les deux chemins de sortie. Tests : asserts ajoutés au groupe « [ALTERNATIVES] objets oniriques équipables en rêve… » (note système présente, détail potion/dague avec prix, total pc, bourse du Vestibule, mention droit de passage + DOM : entrée rendue dans .notif-events-section, clic = .notif-info-full multi-lignes). Run headless tests.html : 454 OK / 0 ECHEC ×2 consécutifs (le +3 vs 451 vient de groupes ajoutés en parallèle dans scenario_loot.js — travail utilisateur, non touché).

Round 142 = PRIX DÉFINI DANS LE TEMPLATE DE LOOT (demande utilisateur 2026-12-27, maquette validée, arbitrages : prix INVISIBLE sur la feuille joueur — le MJ consulte ses templates pour la revente — et le prix du template PRIME sur le dataset à la Fin du rêve) : suffixe « [15 po] » en fin de segment de ligne (après le nom et les runes, AVANT les replis « / » ; chaque repli OU porte le sien ; pp/po/pa/pc, décimales virgule ou point). Domaine `constant-loot.js` (pur) : `LOOT.parsePriceText` (validation + normalisation « 1,5 pp » → « 1.5 pp »), `LOOT.priceTextToPc` (conversion, null si absent/invalide), `LOOT._extractPrice` (suffixe parsé en fin de segment — un crochet dont le contenu n'est PAS un prix valide reste dans le nom, comportement d'avant) câblé dans `parseLootLine` / `_parseAltSegment`, émission dans `buildLineText` / `_altText`, round-trip `parseLineForForm`, badge `lineBadge` (le prix y est visible), portage par `rollTemplate` (le repli choisi garde SON prix) et `buildLootEntry`. Admin (`admin.js`) : champ « Prix » texte libre sur chaque ligne du formulaire (`.loot-line-price`, lignes principales ET replis OU — mêmes colonnes), validé à la frappe (classe `.loot-line-qty--invalid` réutilisée) et bloquant à l'enregistrement (`_readLootForm`, message « Prix invalide »), normalisé dans `_lineToLegacy`, mappé à l'import (`_pushParsedLine`), documenté dans `AI_PROMPT_RULES` ; CSS `.loot-line-price { width: 90px }` dans `admin.css`. Côté joueur : le prix voyage sur la ligne de l'entrée de loot (`loot.js` init, persisté via `getDataToSave` qui retourne `this.lines`), posé sur le `CHARACTER.Stuff` à la prise (`stuff.js` : champ `price` null par défaut, save clé `price`, setData, getter `getPricePc()` ; `stuffs.js` : `addStuffQuantity` gagne un 7e paramètre `price` — fusion de pile : la DERNIÈRE prise remplace le prix comme la provenance —, `addStuffFromData` et `updateData` relisent le prix, les transferts « Don de… » le conservent via `stuff_data`), `_applyLootTake` (character.js) passe `line.price`. `endDream` : `entry.getPricePc()` d'abord, repli sur `STUFFS.priceToPc( STUFFS.getByName(...) )` — un objet à nom libre sans prix défini vaut toujours 0 pc. Rien ne s'affiche sur la feuille (verrouillé par test DOM). Tests : `scenario_loot.js` 3 groupes (parse/génération/round-trip/badge/tirage ; prise → prix sur l'objet + save + relecture + empilement dernière prise + absence d'affichage ; Fin du rêve : broche 15 po template = 1500 pc, dague 99 po template prime sur le dataset, flèche sans prix = repli dataset, journal et save) ; `scenario_admin.js` 1 groupe (champ Prix rendu, syntaxe générée, frappe invalide + save bloqué, import round-trip ligne + repli, badge de liste). Run headless : tests.html 454 OK / 0 ECHEC ×2, admin-tests.html 27 OK / 0 ECHEC ×2.

Round 143 = PACKS DE TESTS PAR ONGLET (demande utilisateur 2026-12-27 : « tu fais trop de tests pour une simple modification, découpe par onglet ») : nouveau paramètre `-Pack <onglet>` de `sheet/tools/run_headless_tests.ps1` — raccourci au-dessus du `-Groups` existant, il ne lance QUE les tags de l'onglet touché au lieu de toute la feuille. Table des packs (dans le script, map `$Packs`), chacun VÉRIFIÉ vert en run filtré le 2026-12-27 : `equipement` = stuffs, traits, argent, loot, loot onirique, vestibule, identify, journal équipement, transfert (88 OK) ; `notifications` = notifications, communes, loot (38 OK) ; `bibliotheque` = bibliothèque, bibliotheque descriptions, don (31 OK) ; `sorts` = sorts, emplacements, preparation (16 OK) ; `ajustements` = ajustements, alternatives, effets, boosts, boost 18 (45 OK) ; `combat` = combat actions, combat modes, effets, heroisme, pv dons, pv carac, bonus save (36 OK) ; `admin` = admin, sur `-Page admin-tests.html` (27 OK). HORS PACK (scénarios de chaîne, rouges en run filtré, couverts par le run complet uniquement) : toute la chaîne levelup/Progression/Général, `[COMBAT]` et `[COMBAT SORTS RESTANTS]` (personnage configuré par la chaîne), `[EQUIPEMENT COMPLET]` et `[VIGNETTES]` (fin de chaîne). Pièges PowerShell constatés : (1) Windows PowerShell 5.1 lit le .ps1 en ANSI — les tags accentués (journal équipement, bibliothèque) sont construits par `[char]0xE9`/`[char]0xE8`, jamais en littéral UTF-8 ; (2) dans un littéral `@()` de hashtable, `"a" + [char]0xE9 + "b"` est parsé en mode argument et se découpe en TROIS éléments (le tag cassé tournait vert en ignorant silencieusement les groupes visés — vérifier le « ?groups=… » du titre du rapport) : les tags construits passent par des variables. `-ListThemes` imprime aussi la liste des packs ; un pack inconnu liste les packs disponibles et sort en erreur. Règle de workflow actée : modification localisée → run du pack de l'onglet (×2 vert) ; code partagé ou chaîne → run complet.

Round 144 = TRAIT DE LOT « ONIRIQUE FREE » (demande utilisateur 2026-12-27 : un trait qui supprime les objets à la Fin du rêve, magique ou non, sans conversion en argent ; arbitrages validés : le flag ne change que l'ACTION dans le balayage existant — pas d'extension aux objets du monde réel hors rêve — et une puce sur la carte de l'objet) : nouveau trait `onirique_free` dans `LOOT.TRAITS` (clé `LOOT.ONIRIQUE_FREE_KEY`, label « 🌙 Onirique libre — supprimé à la Fin du rêve (magique ou non, sans conversion) », mapping location `dream_vestibule` comme « onirique » — suggéré dans la datalist du « + Ajouter un trait » au tirage) + helper `LOOT.hasTrait( traits, key )`. Le flag voyage jusqu'à l'objet : nouveau champ `dream_free` sur `CHARACTER.Stuff` (init false, getter `isDreamFree()`, save clé `dream_free`, setData, relu dans `stuffs.updateData` et `addStuffFromData` pour les dons) posé à la prise dans `_applyLootTake` (character.js) quand le lot porte le trait — `addStuffQuantity` gagne un 9e paramètre `dream_free`, transmis à `_canAddStuff` (7e) et `_findStackable` (6e) : une pile free ne fusionne JAMAIS avec une pile sans le flag (sinon la suppression emporterait des objets qui ne le portaient pas), même pattern que `dream_origin`. `endDream` : branche free AVANT le `canLeaveDreamWorld` (le flag prime sur le droit de passage des magiques) — journal « Fin du rêve : X supprimé (onirique libre) », `removeContent`, compteur `deleted` retourné en `param__dream__deleted`, note système « Fin du rêve » complétée (format inchangé quand deleted = 0) ; feedback de la fenêtre Équipement complété pareil. Puce `stuffs-entry-trait--dream-free` (label `STUFF.ONIRIQUE_FREE_TRAIT_LABEL` = « 🌙 onirique libre », bord pointillé aux couleurs du rêve dans `sheet_stuffs.css`) sur la carte de l'objet, pattern de la puce `dream_origin`. Découverte dataset en testant : les POTIONS portent le trait « Magique » → sans le flag free elles sont CONSERVÉES à la Fin du rêve (droit de passage), pas converties — c'est précisément le cas d'usage du trait pour un stock de potions du Vestibule. Tests : groupe « [LOOT] trait onirique free… » dans `scenario_loot.js` (drapeaux à la prise, empilement free/non-free séparé, save/relecture, puce DOM, Fin du rêve par le geste réel : dague magique free supprimée, témoins onirique simple convertis/conservés selon leur magie, bourse du Vestibule sans apport des free, journal + note système) + 2 asserts datalist dans le groupe boot de `scenario_admin.js`. Runs (packs Round 143) : `-Pack equipement -Groups alternatives` 97 OK / 0 ECHEC ×2, `-Page admin-tests.html -Pack admin` 27 OK / 0 ECHEC. Note : le code avait évolué entre-temps (travail non commité concurrent — `_applyLootTake` marque désormais les objets oniriques `dream_origin` au sac à dos au lieu de les envoyer au Vestibule) : toujours relire l'état courant avant d'éditer.

Round 145 = TRAITS DANS LE TEMPLATE DE LOOT (demande utilisateur 2026-12-27 : « il me faut ce trait également dans le template, car je dois toujours l'avoir » ; arbitrages validés : union template ∪ traits posés au tirage, union aussi pour les templates hérités) : le template porte désormais un champ optionnel `traits: []` — nouvelle rangée « Traits : » dans la popup de template (admin.html + admin-tests.html, chips retirables + bouton « + Ajouter un trait » ouvrant une popup dédiée `#loot-tpl-trait-popup`, même pattern que le panneau Tirages, datalist `#loot-tpl-traits-datalist` remplie depuis LOOT.TRAITS) ; fonctions admin `_renderTplTraits` / `openTplTraitPopup` / `closeTplTraitPopup` / `commitTplTrait` / `removeTplTrait` exposées dans ADMIN.Main, état `loot_form.traits` (reset, fill depuis template, import). Config texte : en-tête « traits: t1, t2 » parsé par `_parseLootImport` (regex `^traits?\s*:`), émis par `_lootConfigText` (signature étendue avec le paramètre traits, entre « hérite de: » et « note: ») donc présent dans l'export/édition/refresh et l'import ; feedback d'import compte les traits. `_readLootForm` pose `tpl.traits` si non vide (champ optionnel comme inherits). `LOOT.resolveTemplate` cumule les traits en union (comme lignes/monnaies/notes — le trait marque le LOT entier, lignes héritées comprises) et retourne `traits` ; nouveau helper `LOOT.unionTraits( a, b )` (union dédupliquée). `generateDraft` résout le template UNE fois et applique `LOOT.unionTraits( resolved.traits, draft_traits )` — les traits du template s'appliquent automatiquement à chaque génération, plus besoin de les re-poser. AI_PROMPT_RULES documente l'en-tête « traits: » (règle « Trésor destiné au Vestibule des songes → traits: onirique_free »). Tests : groupe « [ADMIN] loot : traits dans le template… » dans `scenario_admin.js` (rangée + popup présentes, pose par popup → chip, en-tête dans la config texte, save persisté avec traits, édition re-remplie, import « traits: » à 2 valeurs + round-trip, génération : union template ∪ tirage sur l'entrée puis traits du template seuls sans rien poser au tirage). Runs (packs Round 143) : `-Page admin-tests.html -Pack admin` 28 OK / 0 ECHEC ×2, `-Pack equipement -Groups alternatives` 97 OK / 0 ECHEC.

Round 146 = RÈGLE ONIRIQUE REFONDUE : LES OBJETS VONT AU SAC À DOS (retour utilisateur 2026-12-27, arbitrages validés par questions : section Vestibule conservée, entreposage des oniriques réservé au Vestibule, magiques conservés GARDANT le trait, conversion vers la bourse du Vestibule) : les gains d'objets en rêve (ajout manuel `event__stuff__add`, prise de loot, lot portant le trait admin « onirique ») vont désormais au SAC À DOS avec le flag `dream_origin` posé À LA CRÉATION — `character.js` injecte `param__stuff__dream_origin: true` dans la case `event__stuff__add` quand `dream_mode` est actif (plus de forçage de location), et `_applyLootTake` route les objets vers `STUFF.DEFAULT_LOCATION` flaggés quand le rêve est actif OU que la destination du lot est `dream_vestibule` (l'argent va à la bourse du Vestibule dans ce cas, sinon Bourse — la redirection `event__coins__operation` depuis l'Extérieur est inchangée) ; le flag est PERMANENT une fois posé (jamais effacé : les magiques conservés à la Fin du rêve gardent le trait onirique, décision utilisateur). Garde de déplacement REFONDUE dans `stuffs.js` : `_canMoveDreamEntry` SUPPRIMÉ au profit de `_canMoveToLocation( entry, target_location )` — basée sur le FLAG seul, indépendante du mode : cible `dream_vestibule` exigée flaggée (sinon refus « seuls les objets oniriques peuvent être déposés au Vestibule des songes »), cible `stored` (nouvelle constante `STUFF.STORED_LOCATION`) interdite aux flaggés (refus « ne s'entrepose que dans le Vestibule des songes »), équipé/ceinture/sac à dos libres pour tous ; plus de paramètre `param__stuff__dream_active` (injections retirées de character.js) ni de garde sur `event__stuff__equip`. INVARIANT : tout objet qui atterrit au Vestibule reçoit le flag — `addStuff` / `addStuffQuantity` / `addStuffFromData` (nouveau paramètre `dream_origin` threadé jusqu'à `_findStackable`, qui sépare toujours les piles rêve/réel même au sac à dos) auto-flaggent quand la cible est `dream_vestibule`, et la relecture `updateData` migre les vieux saves (`!!data.dream_origin || location === STUFF.DREAM_LOCATION`) ; les journaux « Fouille »/« Ajout » sont suffixés « (onirique) ». Affichage : chip « 🌙 onirique » (`STUFF.ONIRIQUE_TRAIT_LABEL`, classe `.stuffs-entry-trait--dream` stylée aux variables `--c-dream-*` dans sheet_stuffs.css) rendue dans la box traits de `_addObjectCell` pour toute entrée flaggée (onclick stopPropagation car la carte équipe) ; la popup d'édition lit `this.dream_origin` à l'ouverture et FILTRE les options du sélecteur d'emplacement (pas d'« Entreposé » pour un onirique, pas de « Vestibule » pour un réel — la garde domaine reste derrière) ; libellé admin du trait `LOOT.TRAITS` devenu « 🌙 Onirique — objets marqués, argent au Vestibule » ; feedback Fin du rêve et notification système mis à jour (« garde le trait onirique »). `endDream` inchangé dans son principe : balayage `getDreamItems()` (flag OU location), conversion des non magiques vers la bourse du Vestibule, magiques conservés. Tests : `scenario_vestibule_songes.js` RÉÉCRIT (5 groupes : location + dépôt réservé aux oniriques avec refus du réel et feedback, règle de déplacement + chip carte + options filtrées de la popup d'édition ouvertes par la roue crantée, flux bouton Rêve avec gains au sac flaggés puis magiques conservés flaggés à la sortie, monnaie inchangée, save/load + migration d'un vieux save sans flag), `scenario_loot_onirique.js` réaligné (prise onirique = sac à dos + flag + journal « (onirique) », loot normal non flaggé), `scenario_regles_alternatives.js` réaligné (helper `TEST_alternativeStuffFlag( value, location, dream_origin )` car rêve et réel peuvent porter deux piles du même objet au même endroit, 5 groupes rêve : piles distinctes au sac, conversion à la sortie avec trait conservé relu, marqueur loot, équipable + refus « stored » + dépôt Vestibule libre, décochage d'accès). `scenario_loot.js` (travail utilisateur parallèle, non touché) reste vert tel quel grâce à la compat (ajouts directs au Vestibule auto-flaggés + balayage par location conservé dans getDreamItems). Run headless tests.html : 454 OK / 0 ECHEC ×2 consécutifs.

Round 147 = DUPLICATION D'UNE NOTE DANS L'ADMIN (demande utilisateur 2026-12-28, arbitrage validé par question : formulaire pré-rempli en mode CRÉATION, rien d'écrit avant Enregistrer) : nouveau bouton « ⧉ » (classe `.prep-duplicate`, title « Dupliquer la note (pré-remplit le formulaire, rien n'est écrit avant Enregistrer) ») rendu sur chaque ligne `.prep-row` de l'onglet Notes d'admin.html, entre « Éditer » et « × » — la grille `.prep-row` d'admin.css passe de 7 à 8 colonnes (`auto` ajouté en fin) et `.prep-duplicate` rejoint la règle `flex-shrink: 0` partagée. `ADMIN.Main.duplicatePreparation( index )` (admin.js, exposé dans l'API) pré-remplit le formulaire avec les valeurs de la source (name/category/title/text) en mode CRÉATION : `editing_index = null`, bouton « Enregistrer la note », Annuler visible, feedback « Copie de « <titre> » prête — modifiez puis Enregistrer la note. », focus sur la catégorie. La copie n'est persistée (`_pushPreparations`) qu'au clic « Enregistrer la note » de `savePreparation`, qui pousse une NOUVELLE entrée dans `items` (la source n'est jamais écrasée) ; Annuler abandonne la copie sans rien écrire. Aucun changement de markup dans admin.html / admin-tests.html (le bouton est généré par `_renderPreps`). Test : nouveau groupe « [ADMIN] notes : dupliquer une note pré-remplit le formulaire en création… » dans scenario_admin.js (bouton ⧉ rendu, pré-remplissage des 4 champs, libellé bouton en mode création, Annuler visible, ZERO écriture Firestore et 1 seule ligne avant Enregistrer, puis copie enregistrée avec titre modifié + catégorie/texte/nom copiés + source intacte + 2 lignes + formulaire réinitialisé). Run headless `-Page admin-tests.html` : 29 OK / 0 ECHEC ×2 consécutifs (modification localisée admin → suite admin seule, règle des packs Round 143).

Round 148 = « ? » FICHE OBJET SUR LES LIGNES DE LOOT DES NOTIFICATIONS (demande utilisateur 2026-12-28, maquette + règle validées par question, caveat « attention si l'objet est identifié ou non magique ») : chaque ligne objet d'une carte de loot de l'onglet Notifications porte un « ? » (span `.notes-loot-info gs-link-information`, `data-value` = nom de l'objet lu au clic — apostrophes, jamais inline) qui ouvre la popup fiche objet existante (`event__show_information__item`, dispatché dans le listener délégué de la section loot via `MANAGER.EventManagerV2.doActionAfter` qui stoppe la propagation). Règle d'affichage alignée sur la carte Équipement : PAS de « ? » sur une ligne « à identifier » (`line.unidentified` — la popup révélerait le vrai nom et les runes, fuite interdite), PAS de « ? » hors dataset (`STUFFS.getEntryData` null, repli nom de base compris via getByName) ; un commun n'est jamais « à identifier » → « ? » oui ; magique identifiée → « ? » oui ; le « ? » reste visible sur les lignes déjà prises ; jamais sur la ligne argent. CSS `.notes-loot-info` dans sheet_notifications.css (discret `--c-text-muted`, doré `--c-gold-light` au survol, flex-shrink 0). Test : groupe « [LOOT] ligne objet : « ? » fiche objet… » ajouté en fin de scenario_loot.js (ajout pur en fin de fichier, EOL dominante du fichier préservée — le fichier est passé en CRLF côté éditeur utilisateur) : « ? » présent sur la dague commune avec son data-value, absent sur la ligne « ! » non identifiée, absent sur le nom libre hors dataset, absent sur la ligne argent, clic = popup RUNNING citant l'objet puis fermeture par `event__popup__close`. Runs headless : `-Pack notifications` 40 OK / 0 ECHEC ×2 et `-Pack equipement` 90 OK / 0 ECHEC ×2 (ce pack couvre loot + identify qui rendent les mêmes lignes) — modification localisée onglet Notifications, règle des packs Round 143. Les asserts existants lisent `.notes-loot-line-text` (span frère du « ? »), inchangés.

Round 144 (suite, 2026-12-28) = RENOMMAGE DU LIBELLÉ « onirique libre » → « onirique gratuit » (demande utilisateur : « je préfère onirique gratuit ») : uniquement les chaînes d'interface et les commentaires — la clé de template `onirique_free` et le flag `dream_free` ne changent pas (templates et saves existants valides). Libellés renommés : `LOOT.TRAITS` (« 🌙 Onirique gratuit — … »), `STUFF.ONIRIQUE_FREE_TRAIT_LABEL` (« 🌙 onirique gratuit »), journal endDream (« supprimé (onirique gratuit) »), note système et feedback de la fenêtre Équipement, tooltip de la puce, littéraux du groupe « [LOOT] trait onirique free… » de scenario_loot.js. Runs headless : `-Pack equipement` 91 OK / 0 ECHEC ×2, suite complète 457 OK / 0 ECHEC, `-Page admin-tests.html -Pack admin` 29 OK / 0 ECHEC ×2. Note runner : lancé en commande chaînée (`&&`) dans le même appel bash, le filtre `-Pack`/`-Groups` est parfois perdu (run partie sur la suite complète) — lancer le runner dans un appel standalone.

Round 149 = CLIC SUR UN CONSOMMABLE = CEINTURE DIRECTE (demande utilisateur 2026-12-28, arbitrage validé par question : consommable = trait « Consommable » du dataset SEULEMENT) : dans le case `event__stuff__equip` de stuffs.js, une entrée dont la valeur porte le trait Consommable ne part plus sur le schéma — le clic sur sa vignette du sac l'envoie directement en ceinture (`STUFF.BELT_LOCATION`) si des unités sont libres, via la garde `_canEnterLocation` RÉUTILISÉE (même règle que les autres chemins d'entrée : capacité en unités, pile entière si ça rentre) ; ceinture pleine → refus avec message (« ceinture pleine »), l'objet reste au sac, feedback `.stuffs-add-error` capté par la fenêtre comme les autres refus. Journal « Équipé : X → Ceinture à consommable ». Couvre potions/élixirs/poisons/huiles et les « Parchemin de sort de rang N » (trait Consommable) ; un parchemin au nom libre hors dataset n'a pas le trait → clic = équipé sur le schéma comme avant (décision utilisateur). stuffs_window.js : bandeau du sac devenu « Cliquer sur une vignette pour équiper — les consommables vont en ceinture (X / 10 unités) — N disponibles », et `_computeEquipTitle` répond « Placer « X » dans la ceinture à consommable (clic sur la vignette) » pour un consommable (toujours via getCardName, pas de fuite du nom non identifié). Test : groupe « [STUFFS] clic sur un consommable = ceinture directe… » en fin de scenario_stuffs.js — noms INUTILISÉS par toutes les suites (« Potion anti-venin », « Potion d'invisibilité », « Bâton animal ») pour ne pas perturber l'état hérité, clics RÉELS sur les vignettes, et restauration conditionnelle de l'épée longue héritée si mon arme l'a déplacée (échange de case Main) pour laisser [VIGNETTES] la feuille qu'elle attend ; l'assert du bandeau de scenario_equipement_vignettes.js est aligné sur le nouveau texte. PIÈGE de test rencontré puis corrigé : un premier jet pré-nettoyait les objets résiduels des groupes précédents → cassait l'état hérité par [VIGNETTES] (2 ECHECS en run complet) ; leçon pour les suites chaînées : ne jamais supprimer l'état hérité, utiliser des noms uniques + restauration conditionnelle. Runs : `-Pack equipement` 91 OK / 0 ECHEC ×2 + run COMPLET 457 OK / 0 ECHEC ×2 (justifié par la règle des packs : code domaine partagé + suite hors pack [VIGNETTES] touchée). Attention au croisement de runs concurrents (note utilisateur en queue de fichier) : vérifier que le titre du rapport ne porte pas de `?groups=` résiduel avant de conclure sur un run « complet ».

Round 150 = PARCHEMIN ALÉATOIRE DANS LES TEMPLATES DE LOOT (demande utilisateur 2026-12-28, conception validée par questions : liste CURATED par le MJ — pas le dataset complet, pour éviter les sorts trop marginaux — et tirage À L'ENVOI côté admin, visible dans les Tirages ; geste UI validé : bouton 🎲 sur la ligne) : une ligne de template dont l'objet est tiré uniformément dans une liste de sorts composée par le MJ. Token de syntaxe « parchemin-aleatoire rang N : Sort A ; Sort B » (préfixe tolérant l'accent, « ; » sépare les sorts — jamais présent dans un nom de sort, contrairement à « / » qui est le repli OU ; le rang est informatif et pilote le pré-remplissage). Domaine `constant-loot.js` : `LOOT.SCROLL_RANDOM_PREFIX`, `LOOT._parseScrollRandom` (câblé dans `parseLootLine` sur le segment principal seulement — les replis OU restent des objets normaux ; le nom porte alors un libellé « 🎲 Parchemin aléatoire (rang N) — X sorts »), `LOOT.scrollRandomText` (émission, câblée dans `buildLineText` qui branche sur `line.scroll_random` AVANT l'item — runes ignorées sur ces lignes), `parseLineForForm` expose `scroll_random` et laisse `item` vide (la cellule Objet est remplacée par l'éditeur), `rollTemplate` tire uniformément (`Math.floor(Math.random() * spells.length)`) APRÈS la résolution %/OU et AVANT la quantité (la quantité s'applique au parchemin tiré) — liste vide = rien + journal « liste de sorts vide » ; la ligne devient « Parchemin de <sort> », objet normal côté joueur (classifieur Parchemins, correlation et prise inchangées). `lineBadge` montre le libellé avec le compte de sorts (automatique via le nom). Accesseurs `SPELLS.getSpellNamesByRank( rank )` (nature « Sort » seule — pas de cantrips/focalisés/rituels, tri fr) et `SPELLS.getAllSpellNames` ajoutés en fin de `constant-spells.js` (fichier d'accesseurs maintenu à la main, survit au re-scrap). admin.html + admin-tests.html chargent le dataset des sorts (`var SPELL = {}; var SPELLS = {};` inline — les namespaces racines vivent dans constant.js que l'admin ne charge pas — puis `spells_constant.js` + `constant-spells.js`, autonome) + `<datalist id="loot-datalist-spells">`. admin.js : `_newLootLine` gagne `scroll_random: null` ; bouton 🎲 (`.loot-scroll-dice`) dans la cellule Objet de chaque ligne principale qui transforme la ligne (re-cliqué sur la ligne transformée = retour à un objet normal, liste perdue) ; éditeur `.loot-scroll-row` (pattern de la sous-ligne runes) : sélecteur de rang 1-10, bouton « Pré-remplir » (remplace la liste par `SPELLS.getSpellNamesByRank`), chips retirables (×), champ + datalist des sorts + bouton « + » (Entrée acceptée, dédup) ; `_lineToLegacy` porte `scroll_random`, `_pushParsedLine` l'accepte (garde assouplie : item vide OK si scroll_random) et le mappe, `_readLootForm` BLOQUE l'enregistrement si une ligne scroll a une liste vide (message « liste de sorts est vide ») ; `AI_PROMPT_RULES` documente le token. CSS `.loot-scroll-*` dans admin.css. Tests : groupe « [LOOT] parchemin aléatoire… » en fin de scenario_loot.js (parse avec/sans rang, variante accentuée, round-trips buildLineText avec % et quantité, badge, tirages déterministes Math.random stubbé via TEST.withCleanup : random 0.5×3 = 2e sort, random 0 = 1er, quantité appliquée, liste vide, % raté) + groupe « [ADMIN] loot : parchemin aléatoire… » en fin de scenario_admin.js (bouton 🎲, éditeur rendu, save bloqué liste vide, chips ajout/retrait, syntaxe, save persisté avec rang, ré-édition restaurée, pré-remplissage = compte CALCULÉ `SPELLS.getSpellNamesByRank(1)`, import texte round-trip). PIÈGE de test : `TEST_lootLineTexts()` retourne une CHAÎNE (join \n), pas un tableau. Runs : `-Page admin-tests.html -Pack admin` 33 OK / 0 ECHEC ×2, run COMPLET tests.html 458 OK / 0 ECHEC (justifié : constant-loot.js est du code partagé feuille joueur) — un run intermédiaire a montré 1 ECHEC flaky dans [LOAD JSON] (timing FileReader du backup, scenario_save_json.js, SANS lien avec ce chantier, vert aux runs suivants).

Round 151 = TIRAGE DANS UN TEMPLATE EXISTANT (demande utilisateur 2026-12-28 : le bouton 🎲 doit servir à tirer un objet dans une TABLE composée à l'avance — ex. « objet magique de niveau 1 » — pas seulement des parchemins ; arbitrages validés par questions : la table = un TEMPLATE existant choisi dans un sélecteur, UNE de ses lignes tirée uniformément à l'envoi, la ligne tirée donne nom+runes+« à identifier »+prix tandis que % et Nombre viennent de la ligne appelante, et l'ancien mode « parchemin aléatoire » à liste de sorts est REMPLACÉ par ce mécanisme mais sa COMPAT est conservée) : nouveau token de syntaxe « template-aleatoire : Nom du template » (préfixe tolérant l'accent, « / » interdit dans un nom de template comme dans un nom d'objet). Domaine `constant-loot.js` (pur) : `LOOT.TEMPLATE_RANDOM_PREFIX`, `LOOT._parseTemplateRandom` (câblé dans `parseLootLine` sur le segment principal seulement — les replis OU restent des objets normaux ; le nom porte le libellé « 🎲 Tirage : <template> » et le « ! » de la ligne appelante est mis à false, sans objet), `LOOT.templateRandomText` (émission câblée dans `buildLineText` qui branche sur `typeof line.template_random === "string"` AVANT l'item — runes, « ! » et prix de la ligne appelante ignorés), `parseLineForForm` expose `template_random` et laisse `item` vide, `lineBadge` cite le template (automatique via le nom). Tirage : `LOOT.rollTemplate( template, all_templates )` gagne un 2e paramètre (la liste des templates — seul appel admin : `generateDraft` passe `loot_templates`) ; nouveau helper `LOOT._drawFromTemplate( active, all_templates, rolls, visited )` appelé APRÈS la résolution %/OU et AVANT la quantité : le template cité est résolu par `LOOT.resolveTemplate` (héritages compris), ses lignes parsées (lignes de monnaie EXCLUES des candidats), UNE tirée uniformément (`Math.floor(Math.random() * candidates.length)`) ; la ligne tirée donne nom (runes comprises), `unidentified` et `price` — le % et la quantité (dés/fourchette/expression/fixe) restent ceux de la ligne appelante ; une ligne tirée porteuse d'un token (parchemin ou template aléatoire) est résolue RÉCURSIVEMENT, `visited` (noms) garde contre les cycles ; template introuvable / sans ligne d'objet / cycle = rien ne part + entrée de journal ; le « ! » de la ligne appelante est ignoré sur ce chemin (`ignore_outer_unidentified` dans le push final). Admin (`admin.js`) : `_newLootLine` gagne `template_random: null` (null = ligne normale, chaîne — vide comprise — = mode tirage) ; le bouton 🎲 (`.loot-scroll-dice`, toujours sur toute ligne principale) transforme désormais la ligne en TIRAGE DE TEMPLATE (plus en parchemin aléatoire) ; nouvelle cellule `_lootTemplateRandomCell` : libellé « 🎲 Tirage » + sélecteur `.loot-tpl-random-select` des templates existants (le template EN ÉDITION exclu — `editing_loot`) + 🎲 de retour à un objet normal + sous-ligne de rappel (« N lignes dans ce template (héritages compris) — nom, runes, « à identifier » et prix de la ligne tirée ; % et Nombre de cette ligne », ou « template introuvable ») ; sur une ligne de tirage la case Magique et le champ Prix ne sont PAS rendus (ils viennent de la ligne tirée), les replis OU restent possibles ; `_lineToLegacy` porte `template_random` brut, `_pushParsedLine` l'accepte (garde : item vide OK si template_random non null) et le mappe, `_readLootForm` BLOQUE l'enregistrement si une ligne de tirage n'a pas de template choisi (message « choisissez un template ») ; `AI_PROMPT_RULES` documente le token. COMPAT : l'ancien token « parchemin-aleatoire » fonctionne toujours à l'envoi (domaine inchangé) et les lignes existantes gardent leur ancien éditeur de liste de sorts (`_lootScrollCell`/`_lootScrollSubrow` conservés, rendus quand `line.scroll_random`) — seul le bouton 🎲 ne crée plus ce mode. CSS : `.loot-tpl-random-select { max-width: 260px }` dans admin.css. Tests : groupe « [LOOT] tirage dans un template… » dans scenario_loot.js (parse avec/sans %/quantité, variante accentuée, round-trips, badge, tirages déterministes Math.random stubbé via TEST.withCleanup : random 0 = 1re ligne + Nombre appelante, random 0.5 = nom+runes+« ! »+prix de la ligne tirée, ligne de monnaie exclue des candidats, héritages résolus (4 candidats), cascade récursive, cycle = rien + journal, introuvable = rien + journal, sans liste = rien, % raté avec/sans repli OU) ; groupe « [ADMIN] loot : tirage dans un template… + compat parchemin-aleatoire » dans scenario_admin.js qui REMPLACE l'ancien groupe 🎲 (bouton 🎲 → sélecteur rendu sans champ objet ni case Magique ni champ Prix, options = templates existants, save bloqué sans choix, choix → rappel « 2 lignes » + syntaxe token, save persisté, ré-édition restaure la valeur et exclut le template en édition, import round-trip, compat : import « parchemin-aleatoire » rouvre l'ancien éditeur avec son rang et round-trippe). Runs : `-Page admin-tests.html -Pack admin` 33 OK / 0 ECHEC ×2, run COMPLET tests.html 459 OK / 0 ECHEC ×2 (justifié : constant-loot.js est du code partagé feuille joueur).

Round 152 = SAC À DOS EN LISTE + « RETIRER » DEVIENT « JETER » (demande utilisateur 2026-12-28, maquette validée puis arbitrage par question : le clic sur une ligne du sac ÉQUIPE TOUJOURS l'objet — consommables → ceinture directe — seule la présentation change) : (1) le sac à dos ne rend plus des vignettes cliquables en grille mais une LIGNE par objet, pleine largeur — `stuffs_window.js` : `_buildBackpackSection` pose le conteneur `.stuffs-entries.stuffs-entries--list` et appelle le nouveau `_buildBackpackRow` (mêmes cellules qu'une entrée de liste — objet/caracts/commentaire/quantité/encombrement/roue — plus le onclick `event__stuff__equip` et l'infobulle `_computeEquipTitle`, classe `.stuffs-row--clickable`) ; le bandeau devient « Cliquer sur une ligne pour équiper — les consommables vont en ceinture (…) » ; `_buildCard` ne connaît plus que le mode Équipé (branches backpack supprimées : classe cliquable, onclick, ternaire du title — le schéma Équipé GARDE ses vignettes avec rangée du haut, label d'emplacement, puces de main et croix de déquipage) ; `_computeEquipTitle` dit « clic sur la ligne ». CSS `sheet_stuffs.css` : `.stuffs-entries--list { grid-template-columns: 1fr }` + `.stuffs-row--clickable` (cursor pointer + hover doré), les règles mortes `.stuffs-card--clickable` supprimées. Conséquence assumée : une ligne du sac ne porte PLUS de label d'emplacement (le « -- » d'un objet hors dataset ne s'affiche plus au sac — il reste visible dans la case « none » du schéma et le sélecteur de la popup). (2) le bouton de suppression de la popup d'édition de l'équipement (roue crantée, `stuff-edit-popup.js`) s'appelle « Jeter » au lieu de « Retirer » (classe `.stuffs-edit-popup-remove-button` inchangée, événement `event__stuff__commit_remove` inchangé ; les « Retirer » des popups d'EFFETS et les intitulés de journal ne changent pas). Tests réalignés : `scenario_equipement_vignettes.js` (helper renommé `TEST_vignettesClickBackpackRow`, groupe sac à dos réécrit — bandeau « ligne », liste `.stuffs-entries--list`, compte de `.stuffs-row--clickable`, absence de rangée du haut/label sur une ligne du sac — les groupes schéma Équipé inchangés), `scenario_stuffs.js` (asserts carte → ligne : conteneur `--list`, première cellule objet + roue en DERNIER enfant + pas de `.stuffs-card-top` + classe cliquable ; sélecteurs `.stuffs-row--clickable` du groupe ceinture ; le test « slot par défaut -- » asserte l'ABSENCE de label sur la ligne du sac au lieu du « -- » de la vignette), `scenario_combat.js` (sélecteur et messages). Run headless complet (justifié : suites [VIGNETTES]/[COMBAT] hors pack + fenêtre partagée) : 459 OK / 0 ECHEC ×2.

Suite Round 152 (retour utilisateur sur le HTML rendu : « aucun alignement vertical des boutons, très moche, aligne tout en top ») : la grille `.stuffs-entry` à trois rangées (`align-items: stretch` + zone `edit` span 3 rangées + `.stuffs-col-actions { align-self: center }`) centrait la roue au milieu et dispersait quantité/encombrement. Correctif CSS scopé `.stuffs-entries--list` dans `sheet_stuffs.css` : les lignes du sac passent sur UNE seule rangée `"head body cmt qty bulk edit"` (colonnes `minmax(0,1fr) auto minmax(0,1fr) auto auto 22px`), `align-items: start` + `align-self: start` sur la roue — tout est aligné EN HAUT, les traits/runes wrappent sous le nom dans la cellule objet. Sous 720px, media query : la ligne repasse sur DEUX rangées (`"head head qty edit" / "body cmt bulk edit"`) pour ne pas déborder avec les chips. Le schéma Équipé (vignettes) et la section Entreposé (ancienne grille) ne changent pas. Run headless : 459 OK / 0 ECHEC.

Suite Round 152 (bis, retour utilisateur : « mets le ? de la liste des objets collé au nom ») : `.stuffs-entry-value` passe de `flex: 1 1 auto` à `flex: 0 1 auto` dans `sheet_stuffs.css` — le grow étendait le nom sur toute la cellule et repoussait le « ? » à son bout ; sans grow le nom prend sa largeur de contenu (shrink + ellipsis conservés pour les noms longs) et le « ? » se colle à sa suite. La règle étant partagée par `_addObjectCell`, le collage s'applique aussi aux vignettes du schéma Équipé. Run headless : 459 OK / 0 ECHEC.

Round 153 = RÉPERTOIRES FAÇON EXPLORATEUR DANS L'ADMIN (demande utilisateur 2026-12-29 : « archiver/classer des notes et des templates de loot » — après questions, le besoin réel = un système de répertoires comme dans un explorateur de fichiers, PAS un simple flag d'archivage ; décisions validées : arborescence imbriquée, systèmes SÉPARÉS par onglet, déplacement par sélecteur sur la ligne, arbre en colonne à gauche, clic = dossier + sous-dossiers, répertoires DÉDUITS des items) : chaque note (`admin_preparations.items[]`) et chaque template (`admin_loot_templates.items[]`) porte un champ optionnel `folder` = chemin à barres obliques (« PNJ/Alliés »), absent = racine. L'arbre est reconstruit depuis ces chemins (`_buildFolderTree` dans admin.js) : pas de dossier vide possible, pas de renommage, la création se fait à la volée dans le sélecteur. UI dans admin.html + admin-tests.html (markup identique) : chaque journal (onglets Notes et Template de Loot) passe dans un `.explorer-layout` flex — colonne `#prep-folders` / `#loot-folders` (`.folder-tree`) à gauche, liste à droite (`.explorer-main`) ; lignes `.folder-row` (data-system + data-folder-path lus au clic, jamais inline — apostrophes), toggle ▾/▸ (état `prep_collapsed` / `loot_collapsed`, tout déplié par défaut), compte = total du sous-arbre, ligne courante surlignée (`.folder-row--current`) ; clic sur un nom = filtre la liste sur le dossier + TOUS ses descendants (`_folderMatches`, croisé avec le filtre texte et le tri existants, les flèches ↑/↓ échangent les voisins AFFICHÉS comme avant) ; le titre du h2 suit (« Notes dans « PNJ » » via `#preps-title` / `#loot-tpl-title`) et les compteurs `#preps-count` / `#loot-tpl-count` gardent leur sémantique TOTAL (verrouillé par un test existant). Chaque ligne porte un bouton 📂 (`.prep-folder` / `.loot-tpl-folder`) qui ouvre la popup `#folder-picker-popup` (overlay `.loot-tpl-overlay`, fermeture fond/Échap/Annuler) : arbre cliquable du système + racine « 🏠 Racine (hors répertoire) » + champ « Nouveau répertoire » (chemin validé — segments vides refusés avec feedback, rien n'est écrit) ; le clic déplace l'item (`_moveItemToFolder`, push Firestore immédiat, feedback, arbre re-rendu, ancêtres dépliés) ; une chip 📁 `<chemin>` s'affiche sur les lignes qui ont un dossier. Création : une note enregistrée depuis le formulaire atterrit dans le répertoire AFFICHÉ au moment du save ; un template créé via « + Nouveau template » porte `loot_form.folder` = répertoire affiché à l'ouverture de la popup ; ÉDITION et CLONE conservent le dossier d'origine (porté par `loot_form.folder`, relu dans `_readLootForm`) ; le textarea d'import ne porte PAS le dossier (géré uniquement par le 📂). Les sélecteurs de templates (envoi, Tirages, « Hérite de », 🎲 tirage dans un template) et l'envoi de notes cochées sont INCHANGÉS : tout reste utilisable quel que soit le dossier (classement = vue, pas restriction). CSS dans admin.css (`.explorer-layout`, `.folder-tree`, `.folder-row*`, `.folder-picker-*`, chips, media query < 900px = arbre au-dessus). Tests : groupe « [ADMIN] répertoires : arbre déduit… » en fin de scenario_admin.js (arbre déduit + comptes, filtre dossier+descendants, indépendance des deux systèmes, déplacement 📂 persisté, création à la volée, chemin invalide refusé, création dans le répertoire affiché, édition qui conserve, relecture). Runs headless `-Page admin-tests.html` : 34 OK / 0 ECHEC ×2 consécutifs. Suite Round 153 (retour utilisateur : la case « Nouveau répertoire » de la popup 📂 était écrasée) : la grille par défaut de `.event-row` (`180px 1fr 2fr`) plaçait le champ dans la colonne de 180px — la rangée porte désormais `.folder-picker-new-row { grid-template-columns: 1fr auto }` (champ pleine largeur, bouton à son contenu), dans admin.html + admin-tests.html + admin.css ; runs 34 OK ×2. Suite Round 153 (demande utilisateur : « si je veux archiver une note, il faut prendre toute la sélection, sinon je vais devoir le faire X fois » — décisions validées : bouton groupé dédié, et la même chose pour les templates) : DÉPLACEMENT GROUPÉ de la sélection cochée — bouton `#preps-move-btn` « 📂 Déplacer les cochées (N) vers… » dans `.preps-send-row` à côté de l'envoi (actif dès N ≥ 1, compte vivant via `_renderPrepsSendBtn`) et, côté templates, NOUVELLES cases à cocher `.loot-tpl-check` en tête de chaque `.loot-tpl-head` + bouton `#loot-move-btn` sous le h2 (état `checked_loot`, même pattern index-based que `checked_preps` : décalage au retrait dans `removeLootTemplate`, échange dans `moveLootTemplate`, reset au load) ; `openFolderPickerBulk( system )` ouvre le MÊME `#folder-picker-popup` en mode bulk (`folder_picker = { system, index: null, bulk: true }`, titre « Déplacer N notes cochées / templates cochés vers… », surlignage du dossier COMMUN de la selection via `_selectionCommonFolder`, null = mixte = aucun surlignage) ; les commits branchent sur `_moveSelectionToFolder` (toute la sélection vers le chemin, UN push, cases CONSERVÉES, feedback avec accord « N notes déplacées / N templates déplacés » — l'accord genré corrige aussi le feedback du déplacement unitaire) ; le 📂 de ligne reste le déplacement unitaire. Tests : groupe « [ADMIN] répertoires : déplacement groupé de la sélection cochée… » en fin de scenario_admin.js (boutons désactivés à 0, compte vivant, déplacement groupé notes + templates avec création de dossier, non-cochés intacts, cases conservées, intégrité des index cochés au retrait et à l'échange ↑/↓, retour à la racine = folder supprimé). Runs headless `-Page admin-tests.html` : 35 OK / 0 ECHEC ×2 consécutifs. Suite Round 153 (retour utilisateur sur la popup 📂 : « le champ ne fait pas toute la largeur, mets les deux boutons sur la même ligne ») : le champ « Nouveau répertoire » est SEUL sur sa rangée (`.folder-picker-new-row { grid-template-columns: 1fr }` = pleine largeur) et « Créer et déplacer » + « Annuler » partagent UNE ligne `.event-actions.folder-picker-actions` (feedback à droite via `margin-left: auto`) ; les boutons portent des ids (`#folder-picker-create-btn` / `#folder-picker-cancel-btn`) lus par les tests, et le groupe répertoires asserte le layout (largeur du champ > 80 % du panneau, chevauchement vertical + côte à côte des deux boutons). Runs 35 OK ×2. Suite Round 153 (demande utilisateur : « dans notes et templates de loot fais un bouton pour tout décocher ») : boutons `#preps-uncheck-btn` (dans `.preps-send-row`) et `#loot-uncheck-btn` (sous le h2 loot) « Tout décocher (N) » — actifs seulement quand N ≥ 1, compte vivant via `_renderPrepsSendBtn` / `_renderLootMoveBtn`, clic = `uncheckAllPreps()` / `uncheckAllLoot()` qui vident `checked_preps` / `checked_loot` et re-rendent (cases + boutons « Déplacer les cochés » retombent à 0) ; la sélection est un état de VUE, rien n'est écrit en base. Test : groupe « [ADMIN] Notes et templates : bouton « Tout décocher »… » en fin de scenario_admin.js. Runs headless `-Page admin-tests.html` : 36 OK / 0 ECHEC ×2 consécutifs. Suite Round 153 (demande utilisateur : « un moyen pour avoir aussi uniquement ceux qui n'ont pas de répertoire ») : vue « 📄 Sans répertoire (N) » — nouvelle ligne de l'arbre posée entre « 🏠 Toutes » et les dossiers (`_unfiledRowHtml`, compte = items sans dossier), sélectionnée par la sentinelle `UNFILED_FOLDER_KEY = "/"` (chemin impossible : la normalisation ramène « / » à « ») portée en `data-folder-path` ; `_folderMatches` branche sentinelle = item sans dossier ; titres « Notes/Templates sans répertoire » ; gardes à la création (note/template créé(e) en cette vue reste SANS dossier — `savePreparation` et `_resetLootForm` excluent la sentinelle) ; `_expandAncestors` et le reset de répertoire disparu l'ignorent. La vue reste accessible même à compte 0. Tests : assertions des arbres existants réalignées (la ligne « / » s'ajoute aux chemins attendus) + groupe « [ADMIN] répertoires : vue « sans répertoire »… » (ligne rendue + compte, filtre items sans dossier seul, titres, autres vues inchangées, création sans dossier en cette vue). Runs : 37 OK / 0 ECHEC ×2. Suite Round 153 (demande utilisateur : « je devrais pouvoir choisir le répertoire de la note ou du loot quand je le créé, dans le formulaire ») : champ « Répertoire » dans les DEUX formulaires — `#prep-folder` (formulaire de note, entre catégorie et titre) et `#loot-tpl-folder` (popup de template, sous le nom) — saisie libre + datalist des dossiers existants (`_folderPathsOf`, préfixes intermédiaires compris, tri fr, remplie dans `_renderPrepDatalists` / `_renderLootFolderDatalist`), donc un NOUVEAU dossier se crée en tapant son chemin ; validation partagée `_parseFolderInput` (segments vides = blocage du save avec feedback, réutilisée par le picker) ; le champ est pré-rempli avec le dossier AFFICHÉ et SUIT la navigation dans l'arbre tant que l'utilisateur n'y a pas tapé (`prep_folder_touched` posé par `onPrepFolderInput`, hors édition) ; à l'édition le champ est pré-rempli avec le dossier de l'item et le change (le 📂 de liste reste disponible) ; `loot_form.folder` SUPPRIMÉ au profit du champ DOM comme source unique (`_readLootForm` lit `#loot-tpl-folder`) ; feedbacks enrichis (« Note enregistrée dans « X ». », « Template enregistré. Répertoire : « X ». »). Test existant « 4 lignes de formulaire » passé à 5 + nouveau groupe « [ADMIN] formulaires : choisir le répertoire à la création/édition… » (datalists, suivi de navigation, protection de la frappe, création dans un nouveau dossier, chemin invalide bloqué, édition qui change le dossier, template créé/édité via le champ, pas de doublon). Runs : 38 OK / 0 ECHEC ×2. Suite Round 153 (demande utilisateur : « un boolean qui me dit si ça va dans les notes communes ou personnel, et si c'est un commun ça va dans le commun du groupe même si je n'ai qu'un joueur coché » — un premier jet par sélecteur de groupe `#prep-group` a été REJETÉ (« on s'est mal compris »), décisions validées par questions : case à cocher commune/personnelle, destinataire = groupe de la chip active, erreur bloquante sans chip) : NOTE COMMUNE / PERSONNELLE — booléen `common` sur la note (`admin_preparations.items[]`, ABSENT = commune pour compat avec l'existant, qui part en from_server true) ; case `#prep-common` dans le formulaire de note (entre répertoire et titre, COCHÉE par défaut, label explicatif « Note commune : envoyée à tout le groupe de la chip active et arrive dans les Notifications — décochée = note personnelle (joueurs cochés uniquement, onglet Notes perso) ») ; chips de ligne `.prep-common-chip` « 👥 commune » / `.prep-personal-chip` « 👤 perso » ; `_checkedPrepsNotes` retourne `{ note: { category, title, text, from_server: is_common }, common }` — from_server true = onglet Notifications du joueur, false = onglet Notes perso ; `_sendNotes` route PAR ENTRÉE : personnelle → personnages cochés seulement, commune → membres PRÉSENTS dans la base du groupe de la CHIP ACTIVE (`sel_group === SEL_ALL` = tous les personnages, sinon `_groupMembersPresent(groups[sel_group])`) MÊME si un seul joueur est coché ; ERREUR BLOQUANTE si une note commune part sans chip active (`sel_group === null`) : rien n'est envoyé, message « Note(s) commune(s) sans chip de groupe active — activez une chip (ex. « Vendredi » ou « Tous ») dans le panneau latéral puis réessayez. » ; envoi mixte en un clic, event commun (sendEvent) suit les mêmes règles, la note PONCTUELLE de l'event commun garde le comportement historique (joueurs cochés + from_server true) ; les boutons d'envoi sont actifs dès qu'il y a des cochés (personnages OU notes) — les erreurs (aucun destinataire, commune sans chip) s'affichent AU CLIC, pas par un bouton grisé muet (`_renderSendBtn` / `_renderPrepsSendBtn`, libellés « + commune(s) » / « + N commune(s) », `_hasSendableCommonNote` pour le libellé) ; feedback de save enrichi « — note commune » / « — note personnelle » ; édition/duplication re-remplissent la case (`common !== false`). Tests : groupe « [ADMIN] notes : note commune/personnelle (case du formulaire, chips, routage chip active vs cochés, destination Notifications vs Notes perso) » (select disparu, case cochée par défaut, chips legacy/perso, envoi perso = coché seul + from_server false, erreur bloquante sans chip active, envoi commune = TOUT le groupe de la chip malgré 1 seul coché + from_server true, création case décochée = common false + chip perso). Runs headless `-Page admin-tests.html` : 39 OK / 0 ECHEC ×2 consécutifs.
