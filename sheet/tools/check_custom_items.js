// Validates sheet/js/stuffs/constant-stuffs-custom.js against the scraped
// dataset : unique names, required fields, no " / " in a name (forbidden in
// loot lines). Run before committing a custom item :
//   node sheet/tools/check_custom_items.js
const fs   = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..", "..");
const STUFFS = new Function(fs.readFileSync(path.join(ROOT, "sheet/js/stuffs/constant_stuffs.js"), "utf8") + "; return STUFFS;")();
const SCRAPED_NAMES = {};
for (let i = 0; i < STUFFS.length; i++) { SCRAPED_NAMES[STUFFS[i].name] = true; }
const CUSTOM  = new Function("STUFFS", fs.readFileSync(path.join(ROOT, "sheet/js/stuffs/constant-stuffs-custom.js"), "utf8")
    + "; return STUFFS_CUSTOM;")(STUFFS);

let errors   = 0;
let warnings = 0;
const seen = {};

for (let i = 0; i < CUSTOM.length; i++) {
    let c   = CUSTOM[i];
    let tag = "custom[" + i + "]";
    if (!c || !c.name || !String(c.name).trim()) {
        console.error("ERREUR " + tag + " : champ 'name' obligatoire");
        errors++;
        continue;
    }
    tag = "« " + c.name + " »";
    if (seen[c.name]) {
        console.error("ERREUR " + tag + " : nom déjà présent dans STUFFS_CUSTOM (doublon)");
        errors++;
    }
    seen[c.name] = true;
    if (c.name.indexOf(" / ") !== -1) {
        console.error("ERREUR " + tag + " : ' / ' interdit dans un nom (séparateur de repli de loot)");
        errors++;
    }
    if (!c.price && c.level === undefined && !c.description) {
        console.warn("WARNING " + tag + " : ni price, ni level, ni description — la carte sera pauvre");
        warnings++;
    }
    if (SCRAPED_NAMES[c.name]) {
        console.log("INFO " + tag + " : écrase l'entrée scrapée du même nom (le custom gagne)");
    }
}

console.log("---");
console.log(CUSTOM.length + " objet(s) maison, " + errors + " erreur(s), " + warnings + " warning(s)");
process.exit(errors ? 1 : 0);
