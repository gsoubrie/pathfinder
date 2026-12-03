// Collecte les traits distincts des armes scrapées (kind "weapon") pour
// construire la liste des traits d'attaque proposée dans l'onglet Ajustements.
// Usage : node sheet/tools/scan_weapon_traits.js
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const STUFFS = new Function(fs.readFileSync(path.join(root, 'sheet/js/stuffs/constant_stuffs.js'), 'utf8') + '; return STUFFS;')();
const constSrc = fs.readFileSync(path.join(root, 'sheet/js/stuffs/constant-stuff.js'), 'utf8');
new Function('STUFFS', constSrc + '; return STUFFS;')(STUFFS);
const traitSet = {};
let n = 0;
for (const e of STUFFS) {
    if (STUFFS.getKindKeyOfData(e) !== 'weapon') { continue; }
    n++;
    for (const t of (e.traits || [])) { traitSet[t] = (traitSet[t] || 0) + 1; }
}
console.log('weapon entries:', n);
console.log('traits:', Object.entries(traitSet).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + '(' + v + ')').join(', '));
