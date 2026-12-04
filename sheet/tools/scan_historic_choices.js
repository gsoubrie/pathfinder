// Scan : détecte les historiques dont la description contient un CHOIX de
// compétences (phrase "qualifié ... ou/soit ..." avec >= 2 compétences) et
// vérifie que la carte HISTORICS.CHOICES a un skill_picks qui les couvre.
// Usage : node sheet/tools/scan_historic_choices.js
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

const D = new Function('var CHARACTERISTICS={FOR:{key:"FOR"},DEX:{key:"DEX"},CON:{key:"CON"},INT:{key:"INT"},SAG:{key:"SAG"},CHA:{key:"CHA"}}; var COMBAT={};' + read('sheet/js/constant_divers.js') + '; return SKILLS;')();
const skillLabels = Object.keys(D.LIST).map(k => D.LIST[k].label);
const H = new Function(read('sheet/js/historics/constant_historic.js') + '; return HISTORICS;')();
const C = new Function('var HISTORICS = {};' + read('sheet/js/historics/constant_historic_choices.js') + '; return HISTORICS;')();
const choices = C.CHOICES || {};

function escRegExp(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

const seen = new Set();
let uncovered = 0;
for (const h of H.ENUM) {
    const desc = (h.description || []).join(' ');
    const sentences = desc.match(/[^.]*qualifi[^.]*\./gi) || [];
    for (const sent of sentences) {
        if (!/\bou\b|soit/i.test(sent)) { continue; }
        const found = skillLabels.filter(l => l !== 'Connaissance' && new RegExp('\\b' + escRegExp(l) + '\\b', 'i').test(sent));
        if (found.length < 2) { continue; }
        if (seen.has(h.name)) { continue; }
        seen.add(h.name);
        const card = choices[h.name];
        const covered = !!(card && card.skill_picks && card.skill_picks.some(p => found.every(f => p.options.indexOf(f) !== -1)));
        const scrapPlain = (h.skills || []).filter(s => s.label !== 'Connaissance').map(s => s.label);
        if (!covered) { uncovered++; }
        console.log((covered ? 'OK  ' : 'MISS'), JSON.stringify(h.name),
            '| opts=', found.join('/'),
            '| scrap=', scrapPlain.join(',') || '-',
            '| card=', card ? Object.keys(card).join('+') : 'none');
    }
}
console.log('---- historiques avec phrase de choix de compétence:', seen.size, '| non couverts:', uncovered);

// Champ skills avec >= 2 compétences qualifiees (hors Connaissance) : le
// scraper a pu lire « au choix dans X ou Y » comme une entree par option
// (Disciple martial : 2 skills + 2 dons lies). "et" dans la description =
// les deux sont vraiment accordes, pas un choix.
console.log('---- champ skills avec >= 2 compétences qualifiees:');
let multiSkill = 0;
for (const h of H.ENUM) {
    const qual = (h.skills || []).filter(s => s.rank === 'qualify' && s.label !== 'Connaissance').map(s => s.label);
    if (qual.length < 2) { continue; }
    multiSkill++;
    const desc = (h.description || []).join(' ');
    const gifts = h.gift_skill || [];
    const card = choices[h.name];
    const covered = !!(card && card.skill_picks && card.skill_picks.some(p => qual.every(q => (p.options || []).indexOf(q) !== -1)));
    const linked = !!(card && card.skill_picks && card.skill_picks.some(p => p.linked_feats));
    // « et » entre deux labels dans la description = les deux sont accordes
    const both = qual.some((l, i) => qual.slice(i + 1).some(l2 => new RegExp(escRegExp(l) + '[^.]{0,80}?\\bet\\b[^.]{0,80}?' + escRegExp(l2), 'i').test(desc)));
    // gifts multiples + skills multiples sans linked = don probablement lie au choix
    const suspect = !both && gifts.length >= 2 && qual.length >= 2 && !linked;
    console.log((covered || both ? 'OK  ' : 'MISS'), (suspect ? 'SUSPECT(dons lies?)' : ''), (both ? 'LES-DEUX' : ''), JSON.stringify(h.name),
        '| skills=', qual.join('/'), '| gifts=', gifts.join(' / ') || '-',
        '| card=', card ? Object.keys(card).join('+') + (linked ? '(linked)' : '') : 'none');
}
console.log('---- total skills multiples:', multiSkill);
