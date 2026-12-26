"use strict";
/**
 * Constants of the level-up domain: the skills unlocked at each class level.
 */
var LEVELUP = {};

// Ability key of the "maîtrises initiales" unlock line, English override of the scraped label
LEVELUP.INITIAL_MASTERIES_KEY = "initial_masteries";

// Additional trained skills of a class (N + Intelligence modifier): the lines
// live on the class level-1 entry, the slot key is positional so the chosen
// values stay stable while the Intelligence modifier moves the count
LEVELUP.ADDITIONAL_SKILL_TYPE  = "additional_skill";
LEVELUP.ADDITIONAL_SKILL_KEY   = "additional_skill_";
LEVELUP.ADDITIONAL_SKILL_LABEL = "Compétence supplémentaire";

// Additional languages of the ancestry (N = Intelligence modifier if
// positive, one more for Humain): the lines live on the ancestry level-1
// entry, positional slot key for the same stability reason
LEVELUP.ADDITIONAL_LANGUAGE_TYPE  = "additional_language";
LEVELUP.ADDITIONAL_LANGUAGE_KEY   = "additional_language_";
LEVELUP.ADDITIONAL_LANGUAGE_LABEL = "Langue supplémentaire";

// Feat lines: chosen through a selector, the options come by sync (they
// depend on the character state: feat level and skill prerequisites)
LEVELUP.FEAT_TYPES = [
    "general_feat",
    "skill_feat",
    "class_feat",
    "ancestry_feat"
];

// Gift category of each feat type, for the information popup (DON domain)
LEVELUP.FEAT_CATEGORIES = {
    "general_feat" : "general",
    "skill_feat"   : "skill",
    "class_feat"   : "class",
    "ancestry_feat": "race"
};

// Character levels granting an ancestry feat (PF2): one section per level
// reached, on CHARACTER.AncestryHistory
LEVELUP.ANCESTRY_FEAT_LEVELS = [ 1, 5, 9, 13, 17 ];

// The ancestry feat line: type and slot key of the single line of an entry
LEVELUP.ANCESTRY_FEAT_KEY   = "ancestry_feat";
LEVELUP.ANCESTRY_FEAT_LABEL = "Don ancestral";

// Character levels granting an archetype feat (PF2) : one section per even
// level reached, on CHARACTER.ArchetypeHistory, while the archetype of the
// first class is set
LEVELUP.ARCHETYPE_FEAT_LEVELS = [ 2, 4, 6, 8, 10, 12, 14, 16, 18, 20 ];

// The archetype feat line : type and slot key of the single line of a
// section. NOT a FEAT_TYPES member : the archetype feats hold no
// information popup of the DON domain, their data lives in ARCHETYPES
LEVELUP.ARCHETYPE_FEAT_KEY   = "archetype_feat";
LEVELUP.ARCHETYPE_FEAT_LABEL = "Don d'archétype";

// The optional second archetype uses its own slot key : both histories
// receive the same broadcast and their line uuids must not collide
LEVELUP.FREE_ARCHETYPE_FEAT_KEY = "free_archetype_feat";

// The historic (background) grants belong to character level 1, on
// CHARACTER.HistoricHistory : one line per qualified skill (a FIXED grant,
// pre-validated at build — positional slot key like the additional skills)
// and one skill-feat line whose options are the historic's gift_skill list
// (pre-validated when the list holds a single feat, a real choice else)
LEVELUP.HISTORIC_SKILL_TYPE  = "historic_skill";
LEVELUP.HISTORIC_SKILL_KEY   = "historic_skill_";
LEVELUP.HISTORIC_FEAT_KEY    = "historic_feat";
LEVELUP.HISTORIC_FEAT_LABEL  = "Don de compétence";

// Choice lines of a historic (HISTORICS.CHOICES) : a skill pick among
// several skills (the chosen one may need a type selector, like the
// additional skills) and a lore pick (the options carry the qualified form
// "Connaissance (X)" whole, no split) — both land a "Q" rank on the chosen
// slot, both stay pending until a value is chosen
LEVELUP.HISTORIC_CHOICE_KEY   = "historic_choice_";
LEVELUP.HISTORIC_CHOICE_LABEL = "Compétence au choix";
LEVELUP.HISTORIC_LORE_KEY     = "historic_lore_";
LEVELUP.HISTORIC_LORE_LABEL   = "Connaissance au choix";

// Phases of a level-up line. Domain values, NOT GS.OBJECT.CONST.PHASE ones:
// a phase value carries global utility styles (SLEEPING = cursor not-allowed
// + children pointer-events none) that contradict a line which stays
// clickable while pending. RUNNING is borrowed vocabulary (the utility blue
// background is covered by the explicit row background in sheet_levelup.css)
LEVELUP.PHASE = {
    SELECTED: "SELECTED",
    RUNNING : "RUNNING"
};

// Unlock types opening a choice (feats): they carry a positional slot key
// (type + index) so the validated state stays stable across rebuilds
LEVELUP.CHOICE_TYPES = [
    "general_feat",
    "class_feat",
    "skill_feat",
    "ancestry_feat"
];

// Icon of each unlock type, shown at the start of its row
LEVELUP.ICONS = {
    "general_feat"   : "🎖",
    "class_feat"     : "⚔",
    "skill_feat"     : "📚",
    "ancestry_feat"  : "🌿",
    "archetype_feat" : "🎭",
    "historic_skill" : "📜",
    "skill_increase" : "📈",
    "additional_skill": "➕",
    "additional_language": "💬",
    "attribute_boost": "💪",
    "spell"          : "✨",
    "class_feature"  : "🔧"
};
