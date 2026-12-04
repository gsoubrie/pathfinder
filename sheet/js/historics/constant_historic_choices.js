"use strict";
/**
 * Hand-written choice structure of the backgrounds (historiques). The
 * scraped entry only carries the fixed grants (skills, gift_skill) : the
 * choices live in the prose. This map describes them per historic, it
 * survives a re-scrap of constant_historic.js.
 *
 * Per historic :
 *   "fixed_lores"   : [ "de la forêt", ... ] forced qualifiers, they land on
 *                     the "Connaissance" entries of skills in order
 *   "lore_picks"    : [ { "options": [ "Réquiem", ... ] } ] one pick consumes
 *                     the next free "Connaissance" entry of skills and turns
 *                     it into a choice line (options = null : free type) ;
 *                     each option renders as "Connaissance (<option>)"
 *   "skill_picks"   : [ { "options": [ "Duperie", "Diplomatie" ],
 *                         "linked_feats": { "Duperie": "...", "*": "..." } } ]
 *                     a choice line among the skills ; linked_feats maps a
 *                     chosen option to the skill feat it grants ("*" = any
 *                     chosen skill), the feat line follows automatically.
 *                     "from_scraped": true — the scraper read « au choix dans
 *                     X, Y ou Z » as one qualify entry per option in skills :
 *                     those scraped entries are consumed into this single
 *                     choice line instead of becoming fixed grants (Érudit)
 *   "feat"          : { "fixed": "X" } | { "options": [ "A", "B" ] } |
 *                     { "linked": true } — overrides gift_skill (1 = fixed
 *                     pre-validated, >1 = a choice by default)
 *   "languages"     : [ "Arboréen" ] fixed additional languages
 *   "language_pick" : true — one additional language among the known ones
 */
HISTORICS.CHOICES = {
    "Charretier capable": {
        "skill_picks": [
            {
                "options": [ "Duperie", "Diplomatie" ],
                "linked_feats": { "Duperie": "Menteur charismatique", "Diplomatie": "Animal social" }
            }
        ],
        "lore_picks": [ { "options": [ "Réquiem", "Méchitar", "Yled" ] } ]
    },
    "À la recherche de gloire": {
        "skill_picks": [
            {
                "options": [ "Intimidation", "Représentation" ],
                "linked_feats": { "Intimidation": "Regard intimidant", "Représentation": "Représentation impressionnante" }
            }
        ],
        "fixed_lores": [ "ludique" ]
    },
    "Ami arbre": {
        "fixed_lores": [ "de la forêt" ],
        "languages": [ "Arboréen" ]
    },
    "Garde du poste touche-à-tout": {
        "lore_picks": [ { "options": null } ],
        "language_pick": true
    },
    "De sang royal": {
        "feat": { "fixed": "Manières courtoises" }
    },
    "Chercheur de sort": {
        "skill_picks": [ { "options": [ "Arcanes", "Occultisme" ] } ],
        "fixed_lores": [ "des bibliothèques" ]
    },
    "Clés de la destinée": {
        "lore_picks": [ { "options": [ "artistique", "de l'ingénierie", "de l'agriculture", "de l'herboristerie", "du travail", "commerciale", "du copiste", "théâtrale", "de la guerre" ] } ]
    },
    "Chercheur de la Concordance": {
        "lore_picks": [ { "count": 4, "options": [ "du Plan de l'Air", "du Plan de la Terre", "du Plan du Feu", "du Plan du Métal", "du Plan de l'Eau", "du Bois" ] } ]
    },
    "Âme réincarnée": {
        "lore_picks": [ { "count": 2, "options": null } ]
    },
    "Ami des verts clochers": {
        "skill_picks": [ { "options": [ "Duperie", "Société" ], "linked_feats": { "*": "Assurance" } } ],
        "lore_picks": [ { "options": null } ]
    },
    "Anti-Magie": {
        "lore_picks": [ { "options": null } ]
    },
    "Aspirant Agitateur": {
        "skill_picks": [ { "options": [ "Athlétisme", "Représentation" ], "linked_feats": { "*": "Assurance" } } ],
        "fixed_lores": [ "des Agitateurs" ]
    },
    "Astronome": {
        "skill_picks": [ { "options": [ "Arcanes", "Nature", "Occultisme" ], "linked_feats": { "*": "Assurance" } } ],
        "fixed_lores": [ "de l'astronomie" ]
    },
    "Athéiste des Capes grises": {
        "lore_picks": [ { "options": null } ]
    },
    "Bonuwat Touché par les vagues": {
        "feat": { "fixed": "Maraudeur aquatique" },
        "fixed_lores": [ "de l'océan" ]
    },
    "Compteur de pièces": {
        "skill_picks": [ { "options": [ "Société", "Vol" ], "linked_feats": { "Société": "Œil pour les nombres", "Vol": "Vol subtil" } } ],
        "fixed_lores": [ "de la comptabilité" ]
    },
    "Conservateur": {
        "skill_picks": [ { "options": [ "Artisanat", "Vol" ], "linked_feats": { "Artisanat": "Réparation rapide", "Vol": "Assurance (Vol)" } } ],
        "lore_picks": [ { "options": [ "de la comptabilité", "de la pègre" ] } ]
    },
    "Contact d'eidolon": {
        "skill_picks": [ { "options": [ "Arcanes", "Nature", "Occultisme", "Religion" ] } ],
        "lore_picks": [ { "options": null } ]
    },
    "De passage": {
        "lore_picks": [ { "options": null } ]
    },
    "Débusqueur de bête": {
        "skill_picks": [ { "options": [ "Athlétisme", "Vol" ], "linked_feats": { "Athlétisme": "Lutteur contre les titans", "Vol": "Sale coup" } } ],
        "fixed_lores": [ "des bêtes légendaires" ]
    },
    "Déterminé par le Tourment": {
        "skill_picks": [ { "options": [ "Occultisme", "Représentation", "Société" ] } ],
        "fixed_lores": [ "du jeu du Tourment" ]
    },
    "Disciple martial": {
        "skill_picks": [
            {
                "options": [ "Acrobaties", "Athlétisme" ],
                "from_scraped": true,
                "linked_feats": { "Acrobaties": "Chute féline", "Athlétisme": "Saut rapide" }
            }
        ]
    },
    "Dresseur animalier": {
        "skill_picks": [ { "options": [ "Athlétisme", "Nature" ], "linked_feats": { "Athlétisme": "Lutteur contre les titans", "Nature": "Dressage animalier" } } ],
        "lore_picks": [ { "options": null } ]
    },
    "Éclaireur de la Concordance": {
        "lore_picks": [ { "options": [ "du Plan de l'Air", "du Plan de la Terre", "du Plan du Feu", "du Plan du Métal", "du Plan de l'Eau", "du Bois" ] } ]
    },
    "Écrivain public": {
        "fixed_lores": [ "du copiste" ],
        "feat": { "options": [ "Artisanat spécialisé", "Polyglotte" ] },
        "language_pick": true
    },
    "Enfant de la notoriété": {
        "skill_picks": [ { "options": [ "Diplomatie", "Intimidation" ], "linked_feats": { "Diplomatie": "Bonne impression de groupe", "Intimidation": "Regard intimidant" } } ],
        "lore_picks": [ { "options": [ "de la généalogie", "de la pègre" ] } ]
    },
    "Enfant de Polis": {
        "skill_picks": [ { "options": [ "Diplomatie", "Société" ], "linked_feats": { "Diplomatie": "Chasseur de bonnes affaires", "Société": "Savoir urbain" } } ],
        "lore_picks": [ { "options": null } ]
    },
    "Enquêteur de source magique": {
        "skill_picks": [ { "options": [ "Nature", "Occultisme" ] } ],
        "fixed_lores": [ "des terrains magiques" ]
    },
    "Enthousiaste du folklore": {
        "feat": { "fixed": "Identification de bizarreries" },
        "fixed_lores": [ "artistique" ]
    },
    "Épicurien kartaji": {
        "skill_picks": [ { "options": [ "Artisanat", "Société" ] } ],
        "fixed_lores": [ "de la cuisine" ]
    },
    "Érudit": {
        "skill_picks": [ { "options": [ "Arcanes", "Nature", "Occultisme", "Religion" ], "from_scraped": true, "linked_feats": { "*": "Assurance" } } ]
    },
    "Érudit de Crête nord": {
        "feat": { "fixed": "Connaissance supplémentaire" },
        "fixed_lores": [ "universitaire" ]
    },
    "Érudit seigneur des runes": {
        "fixed_lores": [ "universitaire" ]
    },
    "Étoile des soleils sans repos": {
        "lore_picks": [ { "options": [ "des gladiateurs", "de la généalogie" ] } ]
    },
    "Étudiant de l'antiquité": {
        "fixed_lores": [ "de l'azlante" ]
    },
    "Étudiant de l'apothéose": {
        "skill_picks": [ { "options": [ "Occultisme", "Religion" ] } ],
        "fixed_lores": [ "des dieux-héros" ]
    },
    "Étudiant du Magaambya": {
        "skill_picks": [ { "options": [ "Arcanes", "Nature" ] } ],
        "fixed_lores": [ "universitaire" ]
    },
    "Étudiant en magie": {
        "skill_picks": [ { "options": [ "Arcanes", "Nature", "Occultisme", "Religion" ] } ],
        "fixed_lores": [ "universitaire" ]
    },
    "Fabricant de jouets": {
        "fixed_lores": [ "commerciale" ]
    },
    "Fangeux désabusé": {
        "lore_picks": [ { "options": [ "du travail", "de la pègre" ] } ]
    },
    "Favori": {
        "skill_picks": [ { "options": [ "Diplomatie", "Représentation", "Société" ] } ],
        "lore_picks": [ { "options": null } ]
    },
    "Fouilleur thassilonnien": {
        "fixed_lores": [ "de l'histoire du Thassilon" ],
        "languages": [ "Thassilonien" ]
    },
    "Gamin des rues de Willowshore": {
        "feat": { "fixed": "Menteur charismatique" },
        "fixed_lores": [ "de l'ingénierie" ]
    },
    "Garçon de course": {
        "feat": { "fixed": "Glaner des informations" }
    },
    "Garde Lotus infiltré": {
        "lore_picks": [ { "options": [ "artistique", "de la pègre" ] } ]
    },
    "Goût du voyage": {
        "feat": { "fixed": "Chevaucheur rapide" },
        "fixed_lores": [ "du métier de palefrenier" ]
    },
    "Habitant de la périphérie": {
        "feat": { "fixed": "Expertise du terrain (forêt)" },
        "fixed_lores": [ "de la chasse" ]
    },
    "Habitué des chutes dorées": {
        "lore_picks": [ { "options": [ "de la cuisine", "des volcans" ] } ]
    },
    "Héritier d'Herméa": {
        "feat": { "options": [ "Polyglotte", "Assurance" ] },
        "fixed_lores": [ "des lois" ]
    },
    "Imprégné par les éléments": {
        "lore_picks": [ { "options": [ "du Plan de l'Air", "du Plan du Bois", "du Plan de l'Eau", "du Plan du Feu", "du Plan de la Terre", "du Plan du Métal" ] } ]
    },
    "Incantateur de Balbuzard": {
        "skill_picks": [ { "options": [ "Arcanes", "Nature", "Occultisme", "Religion" ] } ],
        "languages": [ "Thassilonien" ]
    },
    "Invité de la Loge de Sedeq": {
        "skill_picks": [ { "options": [ "Arcanes", "Religion" ] } ],
        "lore_picks": [ { "options": [ "des génies", "de Sarenrae" ] } ]
    },
    "Lié avec les fées": {
        "feat": { "fixed": "Chance féerique" },
        "fixed_lores": [ "des fées" ]
    },
    "Hanté": {
        "feat": { "fixed": "Aidait" }
    },
    "Ressuscité": {
        "fixed_feats": [ "Dur à cuire", "Connaissance supplémentaire" ]
    },
    "Liens étroits": {
        "feat": { "fixed": "Artisanat spécialisé" },
        "fixed_lores": [ "du thé" ]
    },
    "Marchand de nourriture": {
        "skill_picks": [ { "options": [ "Artisanat", "Société" ], "linked_feats": { "Artisanat": "Chef", "Société": "Savoir urbain" } } ],
        "fixed_lores": [ "commerciale" ]
    },
    "Martelé par le destin": {
        "lore_picks": [ { "options": [ "des daémons", "des diables" ] } ]
    },
    "Migrant planaire": {
        "fixed_feats": [ "Portefaix", "Planificateur prescient" ],
        "lore_picks": [ { "options": [ "du Plan de l'Air", "du Plan de la Terre", "du Plan du Feu", "du Plan du Métal", "du Plan de l'Eau", "du Bois" ] } ]
    },
    "Mythomane": {
        "feat": { "fixed": "Représentation impressionnante" }
    },
    "Néophyte de la Garde des Percées": {
        "lore_picks": [ { "options": [ "de la chasse", "du métier de palefrenier" ] } ]
    },
    "Noble brévien": {
        "skill_picks": [ {
            "options": [ "Artisanat", "Société", "Athlétisme", "Survie", "Diplomatie", "Duperie" ],
            "linked_feats": {
                "Artisanat": "Artisanat spécialisé", "Société": "Polyglotte", "Athlétisme": "Maraudeur aquatique",
                "Survie": "Expertise du terrain", "Diplomatie": "Bonne impression de groupe", "Duperie": "Menteur charismatique"
            }
        } ],
        "lore_picks": [ { "options": [ "de l'architecture", "commerciale", "de la pêche", "de la chasse", "du Brévoy", "de la politique" ] } ]
    },
    "Noctambule de la Garde du port": {
        "lore_picks": [ { "options": [ "de la navigation maritime", "de la chasse" ] } ]
    },
    "Non soutenu": {
        "skill_picks": [ { "options": [ "Diplomatie", "Intimidation" ], "linked_feats": { "Diplomatie": "Bonne impression de groupe", "Intimidation": "Regard intimidant" } } ],
        "fixed_lores": [ "universitaire" ]
    },
    "Nouveau venu": {
        "skill_picks": [ { "options": [ "Vol", "Duperie" ], "linked_feats": { "Vol": "Vol subtil", "Duperie": "Diversion interminable" } } ],
        "fixed_lores": [ "de la pègre" ]
    },
    "Nouveau venu dans le besoin": {
        "fixed_lores": [ "de Goka" ]
    },
    "Occultiste de la construction": {
        "skill_picks": [ { "options": [ "Athlétisme", "Occultisme" ], "linked_feats": { "Athlétisme": "Portefaix", "Occultisme": "Identification de bizarreries" } } ],
        "fixed_lores": [ "de l'architecture" ]
    },
    "Opportuniste des Factions": {
        "lore_picks": [ { "options": [ "d'une guilde", "de l'héraldique", "commerciale" ] } ]
    },
    "Originaire d'une ville de Verduran": {
        "feat": { "options": [ "Polyglotte", "Savoir urbain" ] },
        "fixed_lores": [ "ludique" ]
    },
    "Perte de l'être cher": {
        "feat": { "fixed": "Polyglotte" },
        "fixed_lores": [ "de la généalogie" ]
    },
    "Pilier": {
        "skill_picks": [ { "options": [ "Médecine", "Société", "Survie" ] } ],
        "fixed_lores": [ "du travail" ]
    },
    "Pilote": {
        "lore_picks": [ { "options": [ "du pilotage", "de la conduite" ] } ]
    },
    "Prodige de la garde instruite": {
        "skill_picks": [ { "options": [ "Arcanes", "Occultisme" ] } ],
        "fixed_lores": [ "des lois" ]
    },
    "Pouvoir total": {
        "feat": { "fixed": "Regard intimidant" },
        "fixed_lores": [ "juridique" ]
    },
    "Promoteur de propagande": {
        "skill_picks": [ { "options": [ "Acrobaties", "Représentation" ], "linked_feats": { "Acrobaties": "Équilibre stable", "Représentation": "Représentation impressionnante" } } ],
        "fixed_lores": [ "d'Urgathoa" ]
    },
    "Providence livresque": {
        "fixed_lores": [ "universitaire" ]
    },
    "Reconquérant d'Isger": {
        "fixed_lores": [ "de l'Isger" ],
        "languages": [ "Hallit" ]
    },
    "Réfugié de la Tapisserie": {
        "skill_picks": [ { "options": [ "Médecine", "Discrétion" ], "linked_feats": { "*": "Assurance" } } ],
        "lore_picks": [ { "options": null } ]
    },
    "Reconstitueur historique": {
        "skill_picks": [ { "options": [ "Représentation", "Société" ], "linked_feats": { "Représentation": "Représentation impressionnante", "Société": "Savoir douteux" } } ],
        "fixed_lores": [ "des nains" ]
    },
    "Recouseur de cadavre": {
        "feat": { "options": [ "Chirurgie risquée", "Recoudre la chair" ] },
        "fixed_lores": [ "des zombies" ]
    },
    "Recrue Iolite Hobgobeline": {
        "fixed_lores": [ "de la guerre" ]
    },
    "Recruteur de la Défense brisée": {
        "fixed_lores": [ "de Hillcross" ]
    },
    "Rêves de vengeance": {
        "feat": { "fixed": "Lutteur contre les titans" },
        "fixed_lores": [ "des gladiateurs" ]
    },
    "Sauveur local": {
        "fixed_lores": [ "de la guerre" ]
    },
    "Sentiment d'appartenance": {
        "feat": { "fixed": "Glaneur" },
        "fixed_lores": [ "du métier d'éclaireur" ]
    },
    "Souhaiter la fortune": {
        "feat": { "fixed": "Vol subtil" },
        "fixed_lores": [ "ludique" ]
    },
    "Soutenu par la famille": {
        "skill_picks": [ { "options": [ "Diplomatie", "Société" ], "linked_feats": { "Diplomatie": "Animal social", "Société": "Œil pour les nombres" } } ],
        "fixed_lores": [ "du Magaambya" ]
    },
    "Soutenu par Professeur Ot": {
        "skill_picks": [ { "options": [ "Survie", "Représentation" ], "linked_feats": { "Survie": "Observation de la nature", "Représentation": "Représentation impressionnante" } } ],
        "fixed_lores": [ "de Nantambu" ]
    },
    "Soutenu par un étranger": {
        "skill_picks": [ { "options": [ "Occultisme", "Nature" ] } ],
        "feat": { "options": [ "Savoir douteux", "Identification rapide" ] },
        "fixed_lores": [ "des insectes" ]
    },
    "Survivant du Tourbillon de sable": {
        "lore_picks": [ { "count": 2, "options": null } ]
    },
    "Soutenu par un village": {
        "skill_picks": [ { "options": [ "Artisanat", "Survie" ], "linked_feats": { "Artisanat": "Évaluation de l'artisan", "Survie": "Glaneur" } } ],
        "lore_picks": [ { "options": null } ]
    },
    "Spéléologue dévoué": {
        "skill_picks": [ { "options": [ "Athlétisme", "Survie" ], "linked_feats": { "Athlétisme": "Combattant grimpeur", "Survie": "Expertise du terrain (Souterrain)" } } ],
        "fixed_lores": [ "des cavernes" ]
    },
    "Traditionnaliste de Rive du sud": {
        "feat": { "fixed": "Animal social" },
        "fixed_lores": [ "de l'agriculture" ]
    },
    "Tueur de démons": {
        "fixed_lores": [ "des démons" ]
    },
    "Tuteur mystique": {
        "skill_picks": [ { "options": [ "Arcanes", "Occultisme" ] } ],
        "fixed_lores": [ "universitaire" ]
    },
    "Vagabond d'obari": {
        "skill_picks": [ { "options": [ "Acrobaties", "Survie" ], "linked_feats": { "Acrobaties": "Chute féline", "Survie": "Expertise du terrain" } } ],
        "fixed_lores": [ "de la navigation maritime" ]
    },
    "Veilleur de nuit": {
        "lore_picks": [ { "options": [ "juridique", "de votre communauté" ] } ]
    }
};

/**
 * @param {string} historic_name  Historic name, ex: "Charretier capable"
 * @returns {Object|null}         The choice structure of the historic
 */
HISTORICS.getChoices = function ( historic_name ) {
    return HISTORICS.CHOICES[ historic_name ] || null;
};
