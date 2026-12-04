"use strict";
/**
 * Carte écrite à la main (survit à un re-scrap) : les dons qui augmentent le
 * MAXIMUM de Points de vie du PERSONNAGE d'un montant fixe par niveau de
 * personnage (famille « Robustesse »). Les phrases des descriptions scrapées
 * qui ne concernent pas le personnage (familier, monture, objet, PV
 * temporaires, soins) sont exclues à la main. À chaque re-scrap, relancer
 * sheet/tools/scan_gift_hp_bonus.js : il liste les candidats détectés dans
 * les descriptions et la carte est mise à jour à la main.
 */
DON.FEAT_HP_PER_LEVEL = {
    "Robustesse"                : 1, // don général niv 1 : « Augmentez votre maximum de Points de vie de votre niveau. »
    "Robustesse de la montagne" : 1, // niv 9 : « Ajoutez votre niveau à votre maximum de Points de vie. »
    "Peau de fée"               : 1, // niv 13 : « Augmentez votre maximum de Points de vie d'un montant égal à votre niveau. »
    "Coeur de jotun"            : 1, // niv 17 : « Le maximum de vos Points de vie augmente de votre niveau. »
    "Force de huit légions"     : 1, // niv 17 : « votre maximum de Points de vie augmentent de votre niveau. »
    "Transformation du rejeton" : 1  // niv 17 : « vos Points de vie maximum augmentent de votre niveau. »
};

// PV max ajoutés PAR NIVEAU de personnage pour un don donné (0 si le don ne
// touche pas au maximum de PV du personnage)
DON.getFeatHpPerLevel = function ( feat_name ) {
    return DON.FEAT_HP_PER_LEVEL[ feat_name ] || 0;
};
