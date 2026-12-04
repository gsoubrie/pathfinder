// Scan : liste les dons dont la description augmente le MAXIMUM de PV du
// PERSONNAGE (phrases « maximum de Points de vie ... votre niveau » et
// variantes), pour tenir à jour la carte écrite à la main
// DON.FEAT_HP_PER_LEVEL (sheet/js/gift/constant_gift_hp_bonus.js).
// Les phrases qui parlent d'un familier/monture/objet/PV temporaires sont
// filtrées par mots-clés ; un re-scrap ne fait que rajouter des candidats à
// vérifier à la main.
// Usage : node sheet/tools/scan_gift_hp_bonus.js
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

const DON = new Function(
    read('sheet/js/gift/constant_gift_general.js').replace('"use strict";', '') + ';' +
    read('sheet/js/gift/constant_gift_class.js') + ';' +
    read('sheet/js/gift/constant_gift_skill.js') + ';' +
    read('sheet/js/gift/constant_gift_race.js') + ';' +
    'return DON;'
)();
const MAP = new Function('var DON={};' + read('sheet/js/gift/constant_gift_hp_bonus.js') + '; return DON.FEAT_HP_PER_LEVEL;')();

function* allFeats() {
    for (const grp of ['GENERAL', 'CLASS', 'SKILL', 'RACE']) {
        const enum_src = (DON[grp] && DON[grp].ENUM) || [];
        const flat = Array.isArray(enum_src[0]) ? enum_src.flat() : enum_src;
        for (const e of flat) { if (e && e.name) { yield { grp, e }; } }
    }
}

// contexte de phrase à ignorer : ce n'est PAS le PV max du personnage
const SKIP = /animal|compagnon|monture|créature invoquée|éclat de guerre|bannière|objet|bouclier|mur|familier|serviteur|éidolon|gemme|véhicule|piège|construct|hutte|son maximum|sa maximum|points de vie temporaires|regagne|récup[èe]re|récup[èe]rent/i;
// phrases « max PV du personnage » (le niveau peut être mentionné après)
const PATS = [
    /maximum de (vos )?points de vie[^.;]{0,80}/ig,
    /vos points de vie (maximum|max)[^.;]{0,80}/ig,
    /maximum de (vos )?pv[^.;]{0,80}/ig,
    /ajoutez votre niveau à votre maximum[^.;]{0,60}/ig,
    /augmentez votre (maximum de )?points de vie[^.;]{0,80}/ig
];

console.log('== candidats « max PV du personnage » ==');
let n = 0;
for (const { grp, e } of allFeats()) {
    n++;
    const d = (e.description || []).join(' ').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
    let printed = false;
    for (const p of PATS) {
        p.lastIndex = 0;
        let m;
        while ((m = p.exec(d)) !== null) {
            const ctx = d.slice(Math.max(0, m.index - 90), m.index + m[0].length + 70);
            if (SKIP.test(ctx)) { continue; }
            if (!printed) {
                printed = true;
                console.log('[' + grp + '] ' + e.name + ' (niv ' + e.level + ') | inMap=' + (MAP[e.name] !== undefined ? MAP[e.name] : 'NO'));
            }
            console.log('    ...' + ctx.trim() + '...');
            break;
        }
        if (printed) { break; }
    }
}
console.log('---- total dons scannés:', n);
console.log('== carte actuelle DON.FEAT_HP_PER_LEVEL ==');
console.log(JSON.stringify(MAP, null, 2));
