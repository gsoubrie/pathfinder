"use strict";
/**
 * Constants and pure helpers of the loot domain: the loot templates of the
 * admin page (admin.html) and their random rolls, plus the received loot
 * entries of a character (save key "loot", domain sheet/js/loot/). This
 * file has NO dependency on the sheet datasets on purpose: admin.html loads
 * it standalone (only the Firebase CDN + firebase-remote.js + admin.js).
 */
var LOOT = {};

// The coins ride the same keys as the wallet (STUFF.COIN_KEYS)
LOOT.COIN_KEYS = [ "pp", "po", "pa", "pc" ];

//********************************************  LINE SYNTAX  **************************************************//
// One template line, prefixes parsed IN SEQUENCE (they combine):
//   "3% épée +1"                  chance only
//   "2d6 potion"                  dice quantity
//   "3d6x10 pa"                   dice money
//   "3 arbalète"                  fixed quantity
//   "épée +1"                     always
//   "50% 10 po"                   chance, then fixed money
//   "50% 3d6 pa"                  chance, then dice money
//   "25% épée +1 / épée longue"   fallback: on a failed roll, the part after
//                                 " / " is given instead (simple name, coin ok)
//   "Broche en argent [15 po]"    optional price suffix (pp/po/pa/pc) : posed
//                                 on the item at pick time, used by the dream
//                                 end conversion and by the GM for resale —
//                                 never displayed on the player sheet
// The name is FREE TEXT (the admin can write anything); " / " inside a line
// now means "fallback", it can no longer appear in an item name.
// Traits de loot (« onirique »…) : liste des traits DISPONIBLES posables au
// tirage (UI = chips dans « Générer un lot »). Le trait « onirique » mappe
// la location dream_vestibule : à la prise, les OBJETS partent au sac à dos
// marqués oniriques (flag dream_origin) et l'ARGENT dans la bourse du
// Vestibule — en rêve comme hors rêve. Sans trait mappé = inventaire normal
// (sac à dos / bourse), sauf si le mode rêve est actif (même routage onirique)
LOOT.TRAITS = [
    { "key": "onirique", "label": "🌙 Onirique — objets marqués, argent au Vestibule", "location": "dream_vestibule" },
    { "key": "onirique_free", "label": "🌙 Onirique gratuit — supprimé à la Fin du rêve (magique ou non, sans conversion)", "location": "dream_vestibule" }
];

// Clé du trait « onirique gratuit » (décision utilisateur 2026-12-27) : les
// objets du lot portent le flag dream_free à la prise et sont SUPPRIMÉS à la
// Fin du rêve — magique ou non, sans conversion en argent
LOOT.ONIRIQUE_FREE_KEY = "onirique_free";

// Le trait est-il dans la liste (texte libre posé au tirage) ?
LOOT.hasTrait = function ( traits, key ) {
    return ( traits || [] ).indexOf( key ) !== -1;
};

// compat : ancienne carte destination (clé → label / location)
LOOT.DESTINATIONS = LOOT.TRAITS.map( function ( t ) { return { "key": t.key, "label": t.label }; } );
LOOT.DESTINATION_LOCATIONS = {};
LOOT.TRAITS.forEach( function ( t ) { if ( t.location ) { LOOT.DESTINATION_LOCATIONS[ t.key ] = t.location; } } );

LOOT.destinationLabel = function ( key ) {
    for ( let i = 0, _size_i = LOOT.TRAITS.length; i < _size_i; i++ ) {
        if ( LOOT.TRAITS[ i ].key === key ) {
            return LOOT.TRAITS[ i ].label;
        }
    }
    return "";
};

// The stuff location a trait key maps to, null = default inventory
LOOT.destinationLocation = function ( key ) {
    return LOOT.DESTINATION_LOCATIONS[ key ] || null;
};

// The location a LIST of traits maps to (first trait with a mapping wins),
// null = default inventory
LOOT.traitsLocation = function ( traits ) {
    let list = traits || [];
    for ( let i = 0, _size_i = list.length; i < _size_i; i++ ) {
        let loc = LOOT.destinationLocation( list[ i ] );
        if ( loc ) {
            return loc;
        }
    }
    return null;
};

// The first trait of the list carrying a location mapping, "" if none
LOOT.firstMappedTrait = function ( traits ) {
    let list = traits || [];
    for ( let i = 0, _size_i = list.length; i < _size_i; i++ ) {
        if ( LOOT.destinationLocation( list[ i ] ) ) {
            return list[ i ];
        }
    }
    return "";
};

// A rolled entry that gives NOTHING (no line with qty > 0, no coin) :
// nothing may be sent to the player, the drop button stays greyed out
LOOT.isEmptyEntry = function ( entry ) {
    if ( !entry ) {
        return true;
    }
    let has_line = ( entry.lines || [] ).some( function ( l ) { return ( parseInt( l.qty, 10 ) || 0 ) > 0; } );
    if ( has_line ) {
        return false;
    }
    let coins = entry.coins || {};
    for ( let c = 0, _size_c = LOOT.COIN_KEYS.length; c < _size_c; c++ ) {
        if ( ( parseInt( coins[ LOOT.COIN_KEYS[ c ] ], 10 ) || 0 ) > 0 ) {
            return false;
        }
    }
    return true;
};

// Normalise the traits argument of buildLootEntry (array or single string)
LOOT.normalizeTraits = function ( traits ) {
    if ( typeof traits === "string" ) {
        return traits ? [ traits ] : [];
    }
    return ( traits || [] ).slice();
};

// Prix optionnel d'une ligne de template : suffixe « [15 po] » en fin de
// segment (pp/po/pa/pc, décimales virgule ou point acceptées). INVISIBLE sur
// la feuille joueur (décision utilisateur) : posé sur l'objet à la prise,
// il sert à la conversion à la Fin du rêve et à la revente (le MJ consulte
// ses templates). Retourne le texte normalisé (« 15 po ») ou null si vide
// ou invalide
LOOT.parsePriceText = function ( text ) {
    let m = String( text || "" ).trim().match( /^(\d[\d ]*(?:[.,]\d+)?)\s*(pp|po|pa|pc)$/ );
    if ( !m ) {
        return null;
    }
    return m[ 1 ].replace( /\s/g, "" ).replace( ",", "." ) + " " + m[ 2 ];
};

// Conversion en pc d'un texte de prix (« 15 po » → 1500, « 1,5 po » → 150) ;
// null si absent ou invalide — l'appelant replie alors sur le prix du dataset
LOOT.priceTextToPc = function ( text ) {
    let normalized = LOOT.parsePriceText( text );
    if ( !normalized ) {
        return null;
    }
    let m = normalized.match( /^([\d.]+) (pp|po|pa|pc)$/ );
    return parseFloat( m[ 1 ] ) * { "pp": 1000, "po": 100, "pa": 10, "pc": 1 }[ m[ 2 ] ];
};

// Extrait le suffixe prix « [15 po] » d'un segment de ligne (ligne
// principale ou repli OU) : { text, price } — price = "" quand le segment
// n'en porte pas, ou quand le contenu des crochets n'est pas un prix valide
// (le texte reste alors entier, comportement d'avant)
LOOT._extractPrice = function ( text ) {
    let m = String( text || "" ).match( /^(.*?)\s*\[([^\[\]]+)\]\s*$/ );
    if ( m && m[ 1 ].trim() ) {
        let price = LOOT.parsePriceText( m[ 2 ] );
        if ( price ) {
            return { "text": m[ 1 ].trim(), "price": price };
        }
    }
    return { "text": String( text || "" ).trim(), "price": "" };
};

// Token « parchemin-aleatoire » : une ligne dont l'objet est TIRÉ uniformément
// dans une liste de sorts composée par le MJ (chips du formulaire admin) —
// « parchemin-aleatoire rang 1 : Boule de feu ; Détecter la magie ». Le tirage
// a lieu dans rollTemplate (à l'envoi, le MJ voit le résultat dans les
// Tirages) : la ligne devient « Parchemin de <sort> », objet normal côté
// joueur. Le rang est informatif (il pilote le pré-remplissage du formulaire).
// « ; » sépare les sorts (jamais présent dans un nom de sort, contrairement
// à « / » qui est le repli OU). Le préfixe tolère l'accent (« aléatoire »).
LOOT.SCROLL_RANDOM_PREFIX = "parchemin-aleatoire";

LOOT._parseScrollRandom = function ( name ) {
    let m = String( name || "" ).match( /^parchemin-al[eé]atoire\b([\s\S]*)$/i );
    if ( !m ) {
        return null;
    }
    let rest = m[ 1 ];
    let rank = null;
    let mr   = rest.match( /^\s*rang\s+(\d+)/i );
    if ( mr ) {
        rank = parseInt( mr[ 1 ], 10 );
        rest = rest.slice( mr[ 0 ].length );
    }
    let spells = [];
    let colon  = rest.indexOf( ":" );
    if ( colon !== -1 ) {
        spells = rest.slice( colon + 1 ).split( ";" ).map( function ( s ) { return s.trim(); } ).filter( function ( s ) { return !!s; } );
    }
    let label = "🎲 Parchemin aléatoire" + ( rank ? " (rang " + rank + ")" : "" ) + " — " + spells.length + " sort" + ( spells.length > 1 ? "s" : "" );
    return { "rank": rank, "spells": spells, "label": label };
};

LOOT.scrollRandomText = function ( scroll ) {
    let to_return = LOOT.SCROLL_RANDOM_PREFIX;
    if ( scroll && scroll.rank ) {
        to_return += " rang " + scroll.rank;
    }
    let spells = ( scroll && scroll.spells ) || [];
    if ( spells.length ) {
        to_return += " : " + spells.join( " ; " );
    }
    return to_return;
};

// Token « template-aleatoire : Nom du template » : le template cité sert de
// TABLE d'objets composée à l'avance — à l'envoi (rollTemplate), UNE de ses
// lignes (héritages résolus) est tirée uniformément et devient l'objet de la
// ligne. La ligne tirée donne le nom (runes comprises), le « ! » et le prix ;
// le % et la quantité viennent de la ligne appelante. Les cascades sont
// possibles (une ligne tirée peut être elle-même un token) — garde anti-cycle.
// Comme pour les noms d'objets, « / » est interdit dans un nom de template
// (c'est le séparateur des replis OU). Le préfixe tolère l'accent.
LOOT.TEMPLATE_RANDOM_PREFIX = "template-aleatoire";

LOOT._parseTemplateRandom = function ( name ) {
    let m = String( name || "" ).match( /^template-al[eé]atoire\s*:\s*([\s\S]*)$/i );
    if ( !m ) {
        return null;
    }
    let tpl_name = m[ 1 ].trim();
    return { "template_name": tpl_name, "label": "🎲 Tirage : " + ( tpl_name || "…" ) };
};

LOOT.templateRandomText = function ( template_name ) {
    return LOOT.TEMPLATE_RANDOM_PREFIX + " : " + ( template_name || "" );
};

LOOT.parseLootLine = function ( text ) {
    let to_return = { "pct": 0, "dice": null, "range": null, "expr": null, "qty": 0, "name": "", "coin": null, "fallback": null, "unidentified": false, "price": "", "scroll_random": null, "template_random": null, "alternatives": [] };
    let rest      = String( text || "" ).trim();
    // "!" prefix: the item is sent UNIDENTIFIED (« À identifier » on the player
    // side — the magic stays hidden until the MJ reveals the real object)
    let m         = rest.match( /^!\s*(.+)$/ );
    if ( m ) {
        to_return.unidentified = true;
        rest                  = m[ 1 ];
    }
    m             = rest.match( /^(\d+)\s*%\s*(.+)$/ );
    if ( m ) {
        to_return.pct = parseInt( m[ 1 ], 10 );
        rest          = m[ 2 ];
    }
    m = rest.match( /^(\d+)d(\d+)(?:x(\d+))?\s+(.+)$/ );
    if ( m ) {
        to_return.dice = { "n": parseInt( m[ 1 ], 10 ), "faces": parseInt( m[ 2 ], 10 ), "mult": parseInt( m[ 3 ] || "1", 10 ) };
        rest           = m[ 4 ];
    }
    else {
        // fourchette « 2-4 » : tirée uniformément entre les bornes au tirage
        // (objets comme monnaies — « 2-4 pa » = 2 à 4 pièces d'argent)
        m = rest.match( /^(\d+)-(\d+)\s+(.+)$/ );
        if ( m ) {
            let range_min = parseInt( m[ 1 ], 10 );
            let range_max = parseInt( m[ 2 ], 10 );
            if ( range_min > range_max ) {
                let swap  = range_min;
                range_min = range_max;
                range_max = swap;
            }
            to_return.range = { "min": range_min, "max": range_max };
            rest            = m[ 3 ];
        }
        else {
            m = rest.match( /^(\d+)\s+(.+)$/ );
            if ( m ) {
                to_return.qty = parseInt( m[ 1 ], 10 );
                rest          = m[ 2 ];
            }
            else {
                // expression composée « 3+2d6 Dague » : essais APRÈS les
                // formes simples (« 2-4 » reste une fourchette) ; si le
                // préfixe n'est pas une expression valide, la ligne garde
                // son texte entier comme nom (comportement d'avant)
                m = rest.match( /^([0-9dDxX+-]+)\s+(.+)$/ );
                if ( m ) {
                    let terms = LOOT.parseQtyExpression( m[ 1 ] );
                    if ( terms ) {
                        to_return.expr = terms;
                        rest           = m[ 2 ];
                    }
                }
            }
        }
    }
    // « / » sépare les replis « OU » (plusieurs possibles) : chaque segment
    // a son propre % / quantité / objet, essayé dans l'ordre si le % échoue
    let parts              = rest.split( " / " );
    let main_segment       = LOOT._extractPrice( parts[ 0 ] );
    to_return.name         = main_segment.text;
    to_return.price        = main_segment.price;
    // token « parchemin-aleatoire » : l'objet est tiré dans une liste de sorts
    // (le nom porte alors le libellé d'affichage, le tirage vit dans rollTemplate)
    let scroll = LOOT._parseScrollRandom( to_return.name );
    if ( scroll ) {
        to_return.scroll_random = scroll;
        to_return.name          = scroll.label;
    }
    // token « template-aleatoire » : le template cité sert de table de tirage
    // (UNE de ses lignes tirée à l'envoi) — le « ! » de la ligne appelante est
    // sans objet, c'est celui de la ligne tirée qui compte
    let tpl_random = LOOT._parseTemplateRandom( to_return.name );
    if ( tpl_random ) {
        to_return.template_random = tpl_random.template_name;
        to_return.name            = tpl_random.label;
        to_return.unidentified    = false;
    }
    for ( let s_i = 1; s_i < parts.length; s_i++ ) {
        let alt = LOOT._parseAltSegment( parts[ s_i ] );
        if ( alt.name ) {
            to_return.alternatives.push( alt );
        }
    }
    if ( to_return.alternatives.length ) {
        // compat : l'ancien champ fallback = le premier repli
        to_return.fallback = { "name": to_return.alternatives[ 0 ].name, "coin": to_return.alternatives[ 0 ].coin };
    }
    if ( LOOT.COIN_KEYS.indexOf( to_return.name ) !== -1 ) {
        to_return.coin = to_return.name;
    }
    return to_return;
};

// Parse un segment de repli « OU » : [!] [pct%] [quantité] nom  (pct 0 = toujours)
// La quantité accepte les mêmes formes que la ligne principale : « 3 » (fixe),
// « 2d6 » (dés), « 2-4 » (fourchette), expression composée « 3+2d6 ».
// Un « ! » en tête de segment marque CE repli comme « à identifier »
LOOT._parseAltSegment = function ( segment ) {
    let to_return = { "pct": 0, "qty": 0, "dice": null, "range": null, "expr": null, "name": "", "coin": null, "unidentified": false, "price": "" };
    let rest      = String( segment || "" ).trim();
    let m         = rest.match( /^!\s*(.+)$/ );
    if ( m ) {
        to_return.unidentified = true;
        rest                  = m[ 1 ];
    }
    m             = rest.match( /^(\d+)\s*%\s*(.+)$/ );
    if ( m ) {
        to_return.pct = parseInt( m[ 1 ], 10 );
        rest          = m[ 2 ];
    }
    // dés puis fourchette (objets comme monnaies)
    m = rest.match( /^(\d+)d(\d+)(?:x(\d+))?\s+(.+)$/ );
    if ( m ) {
        to_return.dice = { "n": parseInt( m[ 1 ], 10 ), "faces": parseInt( m[ 2 ], 10 ), "mult": parseInt( m[ 3 ] || "1", 10 ) };
        rest           = m[ 4 ];
    }
    else {
        m = rest.match( /^(\d+)-(\d+)\s+(.+)$/ );
        if ( m ) {
            let range_min = parseInt( m[ 1 ], 10 );
            let range_max = parseInt( m[ 2 ], 10 );
            if ( range_min > range_max ) {
                let swap  = range_min;
                range_min = range_max;
                range_max = swap;
            }
            to_return.range = { "min": range_min, "max": range_max };
            rest            = m[ 3 ];
        }
        else {
            m = rest.match( /^(\d+)\s+(.+)$/ );
            if ( m ) {
                to_return.qty = parseInt( m[ 1 ], 10 );
                rest          = m[ 2 ];
            }
            else {
                m = rest.match( /^([0-9dDxX+-]+)\s+(.+)$/ );
                if ( m ) {
                    let terms = LOOT.parseQtyExpression( m[ 1 ] );
                    if ( terms ) {
                        to_return.expr = terms;
                        rest           = m[ 2 ];
                    }
                }
            }
        }
    }
    let extracted = LOOT._extractPrice( rest );
    to_return.name  = extracted.text;
    to_return.price = extracted.price;
    if ( LOOT.COIN_KEYS.indexOf( to_return.name ) !== -1 ) {
        to_return.coin = to_return.name;
    }
    return to_return;
};

LOOT.rollDice = function ( n, faces, mult ) {
    let total = 0;
    for ( let i = 0; i < n; i++ ) {
        total += 1 + Math.floor( Math.random() * faces );
    }
    return total * mult;
};

// Expression de quantité COMPOSÉE (champ Nombre du formulaire admin) :
// des termes signés séparés par « + » / « - », chaque terme = entier ou dé
// « NdF » (casse indifférente, multiplicateur « xN » optionnel) —
// « 3+2d6 », « -4+1D20 », « 25-2D8 ». SANS espaces internes. Retourne la
// liste des termes, ou null si le texte n'est pas une expression valide.
// Les formes simples (« 3 », « 2d6 », « 2-4 ») sont essayées AVANT par les
// appelants : « 2-4 » reste une fourchette, jamais une soustraction
LOOT.parseQtyExpression = function ( text ) {
    let rest = String( text || "" ).replace( /\s+/g, "" );
    if ( !rest ) {
        return null;
    }
    let terms  = [];
    let cursor = 0;
    let re     = /([+-]?)(\d+)(?:[dD](\d+)(?:[xX](\d+))?)?/g;
    while ( cursor < rest.length ) {
        re.lastIndex = cursor;
        let m = re.exec( rest );
        if ( !m || m.index !== cursor ) {
            return null;
        }
        // hors premier terme, le signe « + » / « - » est OBLIGATOIRE
        if ( cursor > 0 && !m[ 1 ] ) {
            return null;
        }
        terms.push( {
            "sign":  m[ 1 ] === "-" ? -1 : 1,
            "value": m[ 3 ] === undefined ? parseInt( m[ 2 ], 10 ) : null,
            "dice":  m[ 3 ] === undefined ? null : { "n": parseInt( m[ 2 ], 10 ), "faces": parseInt( m[ 3 ], 10 ), "mult": parseInt( m[ 4 ] || "1", 10 ) }
        } );
        cursor = re.lastIndex;
    }
    return terms.length ? terms : null;
};

// Tirage d'une expression : somme des termes (dés roués), retourne le total
// BRUT — le bornage à 0 se fait au point de tirage (rollTemplate), qui
// journalise le dépassement
LOOT.rollQtyExpression = function ( terms ) {
    let total = 0;
    for ( let i = 0, _size_i = terms.length; i < _size_i; i++ ) {
        let term  = terms[ i ];
        let value = term.dice ? LOOT.rollDice( term.dice.n, term.dice.faces, term.dice.mult ) : term.value;
        total    += term.sign * value;
    }
    return total;
};

// Texte normalisé d'une expression, pour le journal de tirage et le
// round-trip du formulaire (« 3+2d6 », « -4+1d20 »)
LOOT.qtyExpressionText = function ( terms ) {
    let parts = [];
    for ( let i = 0, _size_i = terms.length; i < _size_i; i++ ) {
        let term = terms[ i ];
        let text = term.dice
            ? term.dice.n + "d" + term.dice.faces + ( term.dice.mult > 1 ? "x" + term.dice.mult : "" )
            : String( term.value );
        parts.push( ( i === 0 ? ( term.sign < 0 ? "-" : "" ) : ( term.sign < 0 ? "-" : "+" ) ) + text );
    }
    return parts.join( "" );
};

// Préfixe de quantité saisi dans le champ Nombre du formulaire admin :
// « 3 » (fixe), « 2d6 » (dés, multiplicateur « xN » optionnel), « 2-4 »
// (fourchette, bornes réordonnées), ou une expression composée « 3+2d6 »,
// « -4+1D20 », « 25-2D8 » (termes signés, tirée bornée à 0). Retourne null
// si le texte est invalide, { qty: 0, dice: null, range: null, expr: null }
// si vide (quantité 1)
LOOT.parseQtyPrefix = function ( text ) {
    let rest = String( text || "" ).trim();
    if ( !rest ) {
        return { "qty": 0, "dice": null, "range": null, "expr": null };
    }
    let m = rest.match( /^(\d+)d(\d+)(?:x(\d+))?$/ );
    if ( m ) {
        return { "qty": 0, "dice": { "n": parseInt( m[ 1 ], 10 ), "faces": parseInt( m[ 2 ], 10 ), "mult": parseInt( m[ 3 ] || "1", 10 ) }, "range": null, "expr": null };
    }
    m = rest.match( /^(\d+)-(\d+)$/ );
    if ( m ) {
        let range_min = parseInt( m[ 1 ], 10 );
        let range_max = parseInt( m[ 2 ], 10 );
        if ( range_min > range_max ) {
            let swap  = range_min;
            range_min = range_max;
            range_max = swap;
        }
        return { "qty": 0, "dice": null, "range": { "min": range_min, "max": range_max }, "expr": null };
    }
    m = rest.match( /^(\d+)$/ );
    if ( m ) {
        return { "qty": parseInt( m[ 1 ], 10 ), "dice": null, "range": null, "expr": null };
    }
    let terms = LOOT.parseQtyExpression( rest );
    if ( terms ) {
        return { "qty": 0, "dice": null, "range": null, "expr": terms };
    }
    return null;
};

// Texte brut du préfixe de quantité d'une ligne parsée, pour re-remplir le
// champ Nombre du formulaire (« 2d6 », « 2-4 », « 3 », expression
// composée, « » si quantité 1)
LOOT.qtyPrefixText = function ( parsed ) {
    if ( parsed.expr ) {
        return LOOT.qtyExpressionText( parsed.expr );
    }
    if ( parsed.dice ) {
        return parsed.dice.n + "d" + parsed.dice.faces + ( parsed.dice.mult > 1 ? "x" + parsed.dice.mult : "" );
    }
    if ( parsed.range ) {
        return parsed.range.min + "-" + parsed.range.max;
    }
    if ( parsed.qty > 0 ) {
        return String( parsed.qty );
    }
    return "";
};

//********************************************  GUIDED FORM (admin.html)  **************************************************//
// A rune picked in the list ("Puissance d'arme +1 (rune)") becomes the
// "(Puissance d'arme +1)" suffix of the generated item name ; anything else
// typed in the free field is used verbatim ("+1", "de feu"...)
LOOT.bonusSuffix = function ( bonus_text ) {
    let b = String( bonus_text || "" ).trim();
    if ( !b ) {
        return "";
    }
    let m = b.match( /^(.+) \(rune\)$/ );
    if ( m ) {
        return "(" + m[ 1 ] + ")";
    }
    return b;
};

// Plusieurs bonus (runes) sur un objet magique : " (runeA, runeB)" ; un bonus
// libre (sans suffixe " (rune)") est ajouté tel quel à la suite
LOOT.bonusesSuffix = function ( bonuses ) {
    let rune_parts = [], free_parts = [];
    ( bonuses || [] ).forEach( function ( b ) {
        let m = String( b || "" ).trim().match( /^(.+) \(rune\)$/ );
        if ( m ) {
            rune_parts.push( m[ 1 ] );
        }
        else if ( b ) {
            free_parts.push( String( b ).trim() );
        }
    } );
    let out = "";
    if ( rune_parts.length ) {
        out = "(" + rune_parts.join( ", " ) + ")";
    }
    if ( free_parts.length ) {
        out += ( out ? " " : "" ) + free_parts.join( " " );
    }
    return out;
};

// Inverse of bonusSuffix, for reloading an existing line into the form : a final
// "(X)" is a rune suffix only when "X (rune)" is a known rune
LOOT.splitBonusSuffix = function ( name, known_runes ) {
    let m = String( name || "" ).match( /^(.*) \(([^()]+)\)$/ );
    if ( m && m[ 1 ].trim() ) {
        let parts = m[ 2 ].split( ", " ).map( function ( x ) { return x.trim(); } ).filter( function ( x ) { return !!x; } );
        let runes = parts.map( function ( x ) { return x + " (rune)"; } );
        if ( !known_runes || runes.every( function ( r ) { return known_runes.indexOf( r ) !== -1; } ) ) {
            return { "item": m[ 1 ].trim(), "bonus": runes.join( ", " ), "bonuses": runes };
        }
    }
    return { "item": String( name || "" ), "bonus": "", "bonuses": [] };
};

LOOT.buildLineText = function ( line ) {
    let bonuses = ( line.bonuses && line.bonuses.length ) ? line.bonuses : ( line.bonus ? [ line.bonus ] : [] );
    let suffix  = LOOT.bonusesSuffix( bonuses );
    // prix optionnel : suffixe « [15 po] » après le nom (runes comprises),
    // AVANT les replis « / » — chaque segment porte le sien
    let price_txt = line.price ? " [" + line.price + "]" : "";
    // token « parchemin-aleatoire » : le nom est le token (liste de sorts),
    // pas l'item du formulaire — runes sans objet ici
    // token « template-aleatoire » : le nom est le token (template cité) —
    // runes, « ! » et prix de la ligne appelante sont sans objet (ils viennent
    // de la ligne tirée au moment du tirage)
    let is_tpl_random = typeof line.template_random === "string";
    let name    = line.scroll_random
        ? LOOT.scrollRandomText( line.scroll_random ) + price_txt
        : is_tpl_random
            ? LOOT.templateRandomText( line.template_random )
            : ( line.mode === "free" ? ( line.free || "" ) : line.item + ( suffix ? " " + suffix : "" ) ) + price_txt;
    // préfixe de quantité : le texte brut « qty_text » du formulaire admin s'il
    // est posé (« 3 », « 2d6 », « 2-4 »), sinon dérivé du mode (ancien format)
    let qty_txt = "";
    if ( line.qty_text !== undefined ) {
        qty_txt = line.qty_text ? line.qty_text + " " : "";
    }
    else if ( line.mode === "dice" ) {
        qty_txt = ( line.diceN || 1 ) + "d" + ( line.diceF || 6 ) + " ";
    }
    else if ( line.mode === "range" ) {
        qty_txt = ( line.rangeMin || 1 ) + "-" + ( line.rangeMax || 1 ) + " ";
    }
    else if ( ( line.qty || 1 ) > 1 ) {
        qty_txt = line.qty + " ";
    }
    let text;
    switch ( line.mode ) {
        case "qty":
        case "dice":
        case "range": text = qty_txt + name; break;
        case "pct":  text = ( line.pct || 100 ) + "% " + qty_txt + name; break;
        case "pct_fallback": {
            let alts = ( line.alternatives && line.alternatives.length ) ? line.alternatives
                : ( line.fallback && line.fallback !== "__none" ? [ { "pct": 0, "qty": 1, "item": line.fallback, "bonus": line.fallback_bonus } ] : [] );
            text = ( line.pct || 100 ) + "% " + qty_txt + name
                + ( alts.length ? " / " + alts.map( LOOT._altText ).join( " / " ) : "" );
            break;
        }
        case "free": text = name; break;
        default:     text = qty_txt + name;
    }
    // "!" = objet envoyé non identifié (« À identifier » côté joueur) —
    // sans objet sur une ligne « template-aleatoire » (le « ! » vient de la
    // ligne tirée)
    return ( line.unidentified && !is_tpl_random ? "! " : "" ) + text;
};

// Un repli « OU » en texte : [!] [pct%] [quantité] objet (+runes, une parenthèse) [prix]
LOOT._altText = function ( alt ) {
    let bonuses = ( alt.bonuses && alt.bonuses.length ) ? alt.bonuses : ( alt.bonus ? [ alt.bonus ] : [] );
    let suffix  = LOOT.bonusesSuffix( bonuses );
    let qty_txt = alt.qty_text !== undefined
        ? ( alt.qty_text ? alt.qty_text + " " : "" )
        : ( ( alt.qty || 1 ) > 1 ? alt.qty + " " : "" );
    return ( alt.unidentified ? "! " : "" )
        + ( alt.pct && alt.pct < 100 ? alt.pct + "% " : "" )
        + qty_txt
        + alt.item + ( suffix ? " " + suffix : "" )
        + ( alt.price ? " [" + alt.price + "]" : "" );
};

LOOT.buildValueText = function ( value_item ) {
    switch ( value_item.mode ) {
        case "qty":  return ( value_item.qty || 1 ) + " " + value_item.item;
        case "dice": return ( value_item.diceN || 1 ) + "d" + ( value_item.diceF || 6 ) + " " + value_item.item;
        case "pct":  return ( value_item.pct || 100 ) + "% " + ( value_item.qty || 1 ) + " " + value_item.item;
        default:     return value_item.item;
    }
};

LOOT.buildCoinText = function ( coin_line ) {
    // nouveau format formulaire : montant brut « amount_text » (« 10 », « 2d6 »,
    // « 2-4 ») + % explicite (100 = toujours) — sinon ancien format à mode
    if ( coin_line.amount_text !== undefined ) {
        return ( ( coin_line.pct || 100 ) < 100 ? coin_line.pct + "% " : "" )
            + ( coin_line.amount_text ? coin_line.amount_text + " " : "" )
            + coin_line.key;
    }
    switch ( coin_line.mode ) {
        case "pct":  return ( coin_line.pct || 100 ) + "% " + ( coin_line.amount || 0 ) + " " + coin_line.key;
        case "dice": return ( coin_line.diceN || 1 ) + "d" + ( coin_line.diceF || 6 ) + " " + coin_line.key;
        default:     return ( coin_line.amount || 0 ) + " " + coin_line.key;
    }
};

// Reload an existing template line into the guided form : a coin line when the
// parsed name is a coin key, a content line otherwise (bonus suffix split off)
LOOT.parseLineForForm = function ( text, known_runes ) {
    let p = LOOT.parseLootLine( text );
    if ( p.coin ) {
        let coin_line = {
            "key": p.coin, "mode": "fixed", "amount": p.qty || 1,
            "pct": p.pct || 100, "diceN": p.dice ? p.dice.n : 1, "diceF": p.dice ? p.dice.faces : 6,
            "amount_text": LOOT.qtyPrefixText( p )
        };
        if ( p.dice ) {
            coin_line.mode   = "dice";
            coin_line.amount = 0;
        }
        else if ( p.pct ) {
            coin_line.mode = "pct";
        }
        return { "coin_line": coin_line };
    }
    let line = {
        "mode": "always", "item": p.name, "bonus": "", "bonuses": [], "free": "", "unidentified": !!p.unidentified,
        "qty": p.qty || 1, "pct": p.pct || 50, "has_pct": !!p.pct, "qty_text": LOOT.qtyPrefixText( p ),
        "price": p.price || "",
        "scroll_random": p.scroll_random ? { "rank": p.scroll_random.rank, "spells": p.scroll_random.spells.slice() } : null,
        "template_random": p.template_random,
        "diceN": p.dice ? p.dice.n : 1, "diceF": p.dice ? p.dice.faces : 6,
        "rangeMin": p.range ? p.range.min : 1, "rangeMax": p.range ? p.range.max : 1,
        "fallback": "__none", "fallback_bonus": "", "alternatives": []
    };
    if ( p.pct ) {
        // le % prime sur la quantité : « 25% 2d6 X » doit survivre au round-trip
        line.mode = ( p.alternatives && p.alternatives.length ) ? "pct_fallback" : "pct";
        line.pct  = p.pct;
    }
    else if ( p.dice ) {
        line.mode = "dice";
    }
    else if ( p.range ) {
        line.mode = "range";
    }
    else if ( p.qty ) {
        line.mode = "qty";
    }
    // le nom d'une ligne « parchemin-aleatoire » ou « template-aleatoire » est
    // le libellé du token : il ne devient PAS l'item du formulaire (la cellule
    // Objet est remplacée par l'éditeur dédié côté admin)
    if ( p.scroll_random || p.template_random !== null ) {
        line.item = "";
    }
    else {
        let split = LOOT.splitBonusSuffix( p.name, known_runes );
        line.item    = split.item;
        line.bonus   = split.bonus;
        line.bonuses = split.bonuses;
    }
    ( p.alternatives || [] ).forEach( function ( a ) {
        let asplit = LOOT.splitBonusSuffix( a.name, known_runes );
        line.alternatives.push( { "pct": a.pct || 0, "qty": a.qty || 1, "qty_text": LOOT.qtyPrefixText( a ), "item": asplit.item, "bonus": asplit.bonus, "bonuses": asplit.bonuses, "unidentified": !!a.unidentified, "price": a.price || "" } );
    } );
    if ( line.alternatives.length ) {
        line.fallback       = line.alternatives[ 0 ].item;
        line.fallback_bonus = line.alternatives[ 0 ].bonus;
    }
    return { "line": line };
};

//********************************************  ADMIN FORM DATALISTS (common base)  **************************************************//
// The equipment NAME lists of the admin loot form datalists, derived from the
// SAME dataset the sheet loads (STUFFS — the common base, admin.html loads it
// too) : every suggested name is a name the player side recognizes
// (STUFFS.getByName). Runes = the " (rune)" entries ; the treasure list is
// intersected with the given treasure names (gem/art-object scrape) so a
// suggested treasure is a dataset name too.
LOOT.adminItemLists = function ( dataset, treasure_names ) {
    let to_return    = { "all": [], "treasure": [], "runes": [] };
    let treasure_set = {};
    if ( treasure_names ) {
        for ( let i = 0, _size_i = treasure_names.length; i < _size_i; i++ ) {
            treasure_set[ treasure_names[ i ] ] = true;
        }
    }
    for ( let i = 0, _size_i = dataset.length; i < _size_i; i++ ) {
        let name = dataset[ i ] && dataset[ i ].name;
        if ( !name ) {
            continue;
        }
        to_return.all.push( name );
        if ( / \(rune\)$/.test( name ) ) {
            to_return.runes.push( name );
        }
        else if ( treasure_set[ name ] ) {
            to_return.treasure.push( name );
        }
    }
    let sort_fr = function ( a, b ) { return a.localeCompare( b, "fr" ); };
    to_return.all.sort( sort_fr );
    to_return.treasure.sort( sort_fr );
    to_return.runes.sort( sort_fr );
    return to_return;
};

// Human-readable badge of a line, for the template list ("25% de chance · Épée longue (Puissance d'arme +1)  sinon  Épée longue")
LOOT.lineBadge = function ( text ) {
    let p    = LOOT.parseLootLine( text );
    let core = "";
    if ( p.expr ) {
        core = LOOT.qtyExpressionText( p.expr ) + " " + p.name;
    }
    else if ( p.dice ) {
        core = p.dice.n + "d" + p.dice.faces + ( p.dice.mult > 1 ? "x" + p.dice.mult : "" ) + " " + p.name;
    }
    else if ( p.qty ) {
        core = "×" + p.qty + " " + p.name;
    }
    else {
        core = p.name;
    }
    if ( p.pct ) {
        core = p.pct + "% de chance · " + core;
    }
    else if ( !p.dice && !p.qty && !p.expr ) {
        core = "toujours · " + core;
    }
    if ( p.price ) {
        core += " [" + p.price + "]";
    }
    if ( p.alternatives && p.alternatives.length ) {
        core += "  sinon  " + p.alternatives.map( function ( a ) {
            return ( a.unidentified ? "à identifier · " : "" ) + ( a.pct ? a.pct + "% " : "" ) + ( a.expr ? LOOT.qtyExpressionText( a.expr ) + " " : ( a.qty > 1 ? "\\u00d7" + a.qty + " " : "" ) ) + a.name + ( a.price ? " [" + a.price + "]" : "" );
        } ).join( " / " );
    }
    else if ( p.fallback ) {
        core += "  sinon  " + p.fallback.name;
    }
    if ( p.unidentified ) {
        core = "à identifier · " + core;
    }
    return core;
};

//********************************************  ROLL  **************************************************//
// Cumulative templates: resolves the EFFECTIVE template at send time — the
// inherited lines first (in inherits order, recursively), then the own
// lines ; fixed coins are summed, notes are joined with " — ". Dedup by
// template name, cycles ignored, a template never inherits itself (the admin
// selector excludes it). Templates without "inherits" resolve to themselves.
// Returns a rollable template { name, lines, coins, note } + inherited_names
// Union dédupliquée de deux listes de traits (template ∪ tirage, héritages)
LOOT.unionTraits = function ( a, b ) {
    let to_return = [];
    ( a || [] ).concat( b || [] ).forEach( function ( t ) {
        if ( t && to_return.indexOf( t ) === -1 ) {
            to_return.push( t );
        }
    } );
    return to_return;
};

LOOT.resolveTemplate = function ( template, all_templates ) {
    let visited         = {};
    let lines           = [];
    let coins           = {};
    let notes           = [];
    let traits          = [];
    let inherited_names = [];
    let collect         = function ( tpl ) {
        if ( !tpl || visited[ tpl.name ] ) {
            return;
        }
        visited[ tpl.name ] = true;
        ( tpl.inherits || [] ).forEach( function ( name ) {
            let parent = null;
            ( all_templates || [] ).forEach( function ( t ) {
                if ( t.name === name ) {
                    parent = t;
                }
            } );
            if ( parent && !visited[ parent.name ] ) {
                inherited_names.push( name );
            }
            collect( parent );
        } );
        ( tpl.lines || [] ).forEach( function ( l ) {
            lines.push( l );
        } );
        let tpl_coins = tpl.coins || {};
        for ( let c in tpl_coins ) {
            coins[ c ] = ( coins[ c ] || 0 ) + tpl_coins[ c ];
        }
        if ( tpl.note ) {
            notes.push( tpl.note );
        }
        // traits cumulés comme les lignes/monnaies/notes (union, Round 145) :
        // le trait marque le LOT entier, lignes héritées comprises
        traits = LOOT.unionTraits( traits, tpl.traits );
    };
    collect( template );
    return {
        "name"            : template.name,
        "lines"           : lines,
        "coins"           : coins,
        "note"            : notes.join( " — " ),
        "traits"          : traits,
        "inherited_names" : inherited_names
    };
};

// Tirage « template-aleatoire » : le template cité sert de TABLE — UNE de ses
// lignes (héritages résolus, hors lignes de monnaie) est tirée uniformément et
// devient l'objet de la ligne appelante. La ligne tirée donne le nom (runes
// comprises), le « ! » et le prix ; le % et la quantité restent ceux de la
// ligne appelante. Une ligne tirée porteuse d'un token (parchemin ou template
// aléatoire) est résolue récursivement — visited garde contre les cycles.
// Retourne la ligne active résolue, ou null (rien ne part, journal posé).
LOOT._drawFromTemplate = function ( active, all_templates, rolls, visited ) {
    let tpl_name = active.template_random;
    if ( visited[ tpl_name ] ) {
        rolls.push( "tirage « " + tpl_name + " » → cycle de références, rien" );
        return null;
    }
    visited[ tpl_name ] = true;
    let tpl = null;
    ( all_templates || [] ).forEach( function ( t ) {
        if ( t.name === tpl_name ) {
            tpl = t;
        }
    } );
    if ( !tpl ) {
        rolls.push( "tirage « " + tpl_name + " » → template introuvable, rien" );
        return null;
    }
    let candidates = [];
    ( LOOT.resolveTemplate( tpl, all_templates ).lines || [] ).forEach( function ( raw ) {
        let text = raw !== null && typeof raw === "object" ? raw.text : raw;
        let p    = LOOT.parseLootLine( text );
        if ( p.name && !p.coin ) {
            candidates.push( p );
        }
    } );
    if ( !candidates.length ) {
        rolls.push( "tirage « " + tpl_name + " » → template sans ligne d'objet, rien" );
        return null;
    }
    let picked = candidates[ Math.floor( Math.random() * candidates.length ) ];
    rolls.push( "tirage « " + tpl_name + " » (" + candidates.length + " lignes) → " + picked.name );
    let drawn = Object.assign( {}, active, {
        "name": picked.name,
        "unidentified": !!picked.unidentified,
        "price": picked.price || "",
        "scroll_random": picked.scroll_random || null,
        "template_random": picked.template_random || null
    } );
    if ( drawn.template_random ) {
        return LOOT._drawFromTemplate( drawn, all_templates, rolls, visited );
    }
    return drawn;
};

// Rolls ONE template, ONCE, at send time (never at template creation):
// every USE of a template is rolled independently, and the result of a roll
// is shared as-is by every checked character.
// template = { name, lines: [{ text }], coins: { pp, po, pa, pc }, note }
// all_templates = la liste des templates (résolution des « template-aleatoire »)
// result   = { name, lines: [{ item, qty }], coins, note, rolls: [detail strings] }
LOOT.rollTemplate = function ( template, all_templates ) {
    let result = {
        "name"       : template.name,
        "lines"      : [],
        "coins"      : {},
        "note"       : template.note || "",
        "rolls"      : []
    };
    if ( template.inherited_names && template.inherited_names.length ) {
        result.rolls.push( "hérite de " + template.inherited_names.join( ", " ) );
    }
    for ( let c = 0, _size_c = LOOT.COIN_KEYS.length; c < _size_c; c++ ) {
        let coin_key = LOOT.COIN_KEYS[ c ];
        result.coins[ coin_key ] = parseInt( template.coins && template.coins[ coin_key ], 10 ) || 0;
    }
    let template_lines = template.lines || [];
    for ( let i = 0, _size_i = template_lines.length; i < _size_i; i++ ) {
        let raw  = template_lines[ i ];
        let text = raw !== null && typeof raw === "object" ? raw.text : raw;
        let p    = LOOT.parseLootLine( text );
        if ( !p.name ) {
            continue;
        }
        let active = p;
        if ( p.pct ) {
            let jet = 1 + Math.floor( Math.random() * 100 );
            if ( jet <= p.pct ) {
                result.rolls.push( p.pct + "% « " + p.name + " » → jet " + jet + " ✓ OBTENU" );
            }
            else {
                // replis « OU » essayés dans l'ordre, chacun avec son propre %
                let alts   = p.alternatives && p.alternatives.length ? p.alternatives
                    : ( p.fallback ? [ { "pct": 100, "qty": 1, "name": p.fallback.name, "coin": p.fallback.coin } ] : [] );
                let chosen = null;
                for ( let a = 0; a < alts.length; a++ ) {
                    let alt  = alts[ a ];
                    let apct = alt.pct || 100;
                    if ( apct >= 100 ) {
                        // repli « toujours » (héritage de l'ancien « / X ») : pas de jet consommé
                        chosen = alt;
                        result.rolls.push( p.pct + "% « " + p.name + " » → jet " + jet + " ✗ raté → repli « " + alt.name + " » ✓ OBTENU" );
                        break;
                    }
                    let aj   = 1 + Math.floor( Math.random() * 100 );
                    if ( aj <= apct ) {
                        chosen = alt;
                        result.rolls.push( p.pct + "% « " + p.name + " » → jet " + jet + " ✗ raté → repli " + ( apct < 100 ? apct + "% " : "" ) + "« " + alt.name + " » → jet " + aj + " ✓ OBTENU" );
                        break;
                    }
                    result.rolls.push( p.pct + "% « " + p.name + " » → jet " + jet + " ✗ raté → repli " + ( apct < 100 ? apct + "% " : "" ) + "« " + alt.name + " » → jet " + aj + " ✗" );
                }
                if ( chosen ) {
                    // le « ! » du repli choisi s'applique au résultat ; un « ! » en
                    // tête de ligne couvre toute la ligne (main + replis, compat)
                    active = { "pct": 0, "dice": chosen.dice || null, "range": chosen.range || null, "expr": chosen.expr || null, "qty": chosen.qty || 1, "name": chosen.name, "coin": chosen.coin || null, "fallback": null, "unidentified": !!chosen.unidentified, "price": chosen.price || "" };
                }
                else {
                    result.rolls.push( p.pct + "% « " + p.name + " » → jet " + jet + " ✗ raté, aucun repli" );
                    continue;
                }
            }
        }
        // token « template-aleatoire » : UNE ligne du template cité est tirée
        // uniformément et devient l'objet (nom + runes + « ! » + prix de la
        // ligne tirée ; % et quantité de la ligne appelante). Le « ! » de la
        // ligne appelante est ignoré (c'est celui de la ligne tirée qui compte).
        let ignore_outer_unidentified = false;
        if ( active.template_random ) {
            let drawn = LOOT._drawFromTemplate( active, all_templates, result.rolls, {} );
            if ( !drawn ) {
                continue;
            }
            ignore_outer_unidentified = true;
            active                    = drawn;
        }
        // token « parchemin-aleatoire » : tirage uniforme dans la liste de
        // sorts curated par le MJ (à l'envoi — visible dans les Tirages) ;
        // la ligne devient « Parchemin de <sort> », objet normal côté joueur.
        // Liste vide : rien ne part (la validation du formulaire l'interdit).
        if ( active.scroll_random ) {
            let spells = active.scroll_random.spells || [];
            if ( !spells.length ) {
                result.rolls.push( "parchemin aléatoire → liste de sorts vide, rien" );
                continue;
            }
            let picked = spells[ Math.floor( Math.random() * spells.length ) ];
            result.rolls.push( "parchemin aléatoire (" + spells.length + " sorts) → Parchemin de " + picked );
            active = Object.assign( {}, active, { "name": "Parchemin de " + picked, "scroll_random": null } );
        }
        let qty = 1;
        if ( active.dice ) {
            qty = LOOT.rollDice( active.dice.n, active.dice.faces, active.dice.mult );
            result.rolls.push( active.dice.n + "d" + active.dice.faces + ( active.dice.mult > 1 ? "x" + active.dice.mult : "" ) + " « " + active.name + " » → " + qty );
        }
        else if ( active.range ) {
            // fourchette « 2-4 » : entier uniforme entre les bornes incluses
            let span = active.range.max - active.range.min + 1;
            qty = active.range.min + Math.floor( Math.random() * span );
            result.rolls.push( active.range.min + "-" + active.range.max + " « " + active.name + " » → " + qty );
        }
        else if ( active.expr ) {
            // expression composée « 3+2d6 » : somme des termes, bornée à 0
            // (un total négatif ne donne rien — ligne objet non poussée,
            // monnaie à 0)
            let raw = LOOT.rollQtyExpression( active.expr );
            qty     = Math.max( 0, raw );
            result.rolls.push( LOOT.qtyExpressionText( active.expr ) + " « " + active.name + " » → " + qty + ( raw < 0 ? " (total " + raw + ", borné à 0)" : "" ) );
        }
        else if ( active.qty ) {
            qty = active.qty;
        }
        if ( active.coin ) {
            result.coins[ active.coin ] += qty;
        }
        else if ( qty > 0 ) {
            result.lines.push( { "item": active.name, "qty": qty, "unidentified": !!( ( ignore_outer_unidentified ? false : p.unidentified ) || active.unidentified ), "price": active.price || "" } );
        }
    }
    return result;
};

// « À identifier » ne vaut que pour un objet MAGIQUE (rune composée ou
// trait « Magique » du dataset) : un « ! » posé sur un objet non magique
// ("! Dague") ne colle pas, la ligne part identifiée. Sans dataset (hors
// ligne), repli sur le suffixe « (…) » du nom.
LOOT.effectiveUnidentified = function ( item, flag ) {
    if ( !flag ) {
        return false;
    }
    if ( typeof STUFFS !== "undefined" && STUFFS.isMagicName ) {
        return STUFFS.isMagicName( item );
    }
    let _s = String( item || "" );
    return _s.charAt( _s.length - 1 ) === ")" && _s.indexOf( " (" ) !== -1;
};

// Correlation of a loot line with the stuffs dataset, resolved AT SEND time
// (admin.html loads the same STUFFS dataset): the pick on the player side
// then creates a proper equipment entry (kind__value uuid). Without the
// dataset loaded the kind stays undefined and the player falls back to
// LOOT.getKindOfName at pick time (old saves)
LOOT.correlateLine = function ( line ) {
    if ( typeof STUFFS !== "undefined" && STUFFS.getByName ) {
        line.kind = STUFFS.getKindKeyOfData( STUFFS.getByName( line.item ) );
    }
    return line;
};

// The entry pushed into save.loot of each checked character: one entry per
// roll, the uuid makes it unique (no dedup — each send is a new corpse).
// qty = remaining (pickable), qty_total = rolled total; same for the coins.
// traits = liste de traits posés AU TIRAGE (« Générer un lot »), ex.
// ["onirique"] : où l'entrée entière part à la prise côté joueur
// (un string seul est accepté pour compat, ex. "onirique")
LOOT.buildLootEntry = function ( result, comment, traits ) {
    let trait_list   = LOOT.normalizeTraits( traits );
    let provenance   = comment ? String( comment ) : "";
    let display_name = result.name + ( provenance ? " — " + provenance : "" );
    let lines        = [];
    for ( let i = 0, _size_i = result.lines.length; i < _size_i; i++ ) {
        lines.push( LOOT.correlateLine( { "item": result.lines[ i ].item, "qty": result.lines[ i ].qty, "qty_total": result.lines[ i ].qty, "unidentified": LOOT.effectiveUnidentified( result.lines[ i ].item, result.lines[ i ].unidentified ), "price": result.lines[ i ].price || "" } ) );
    }
    let coins = {}, coins_total = {};
    for ( let c = 0, _size_c = LOOT.COIN_KEYS.length; c < _size_c; c++ ) {
        coins[ LOOT.COIN_KEYS[ c ] ]       = result.coins[ LOOT.COIN_KEYS[ c ] ] || 0;
        coins_total[ LOOT.COIN_KEYS[ c ] ] = result.coins[ LOOT.COIN_KEYS[ c ] ] || 0;
    }
    return {
        "uuid"         : "loot__" + Date.now() + "__" + Math.floor( Math.random() * 1000000000 ).toString( 36 ),
        "name"         : result.name,
        // Nom joueur figé au tirage : lot + provenance. Les anciens saves
        // sans display_name gardent leur comportement à la relecture.
        "display_name" : display_name,
        "lines"        : lines,
        "coins"        : coins,
        "coins_total"  : coins_total,
        "note"         : result.note || "",
        // traits posés au tirage + destination dérivée (compat anciens saves :
        // premier trait mappé, vide = inventaire normal)
        "traits"       : trait_list,
        "destination"  : LOOT.firstMappedTrait( trait_list ),
        "comment"      : provenance,
        "rolls"        : result.rolls,
        "found"        : false
    };
};

// "14 po 100 pc" / "rien" — same rendering on the admin journal and the
// player card (this file is loaded on both pages)
LOOT.formatCoinsMap = function ( coins_map ) {
    let parts = [];
    for ( let i = 0, _size_i = LOOT.COIN_KEYS.length; i < _size_i; i++ ) {
        let coin_key = LOOT.COIN_KEYS[ i ];
        let nb       = parseInt( coins_map && coins_map[ coin_key ], 10 ) || 0;
        if ( nb > 0 ) {
            parts.push( nb + " " + coin_key );
        }
    }
    return parts.length ? parts.join( " " ) : "rien";
};

//********************************************  SHARED CLAIMS (group loot)  **************************************************//
// In a group every member receives the SAME loot entry (pushed into save.loot
// of each checked character), so "taken" must be shared: one Firestore
// document per loot entry in the "loot_claims" collection (id = entry uuid),
// created by the admin AT SEND TIME (reliable totals + recipients), recreated
// by the first claim when absent (old sends). A "Tout" click runs a
// TRANSACTION on this doc: first come, first served, the others get
// "déjà pris par <name>".
//   { totals: { "0": 2, "1": 1, "coins": { pp, po, pa, pc } },
//     claims: { "0": [ { uid, name, qty } ], "coins": [ { uid, name, coins } ] },
//     recipients: 5 }
// recipients = number of checked characters at send time (set by the admin) ;
// the players use it for the single "1/N" share shortcut.
LOOT.buildClaimsDoc = function ( entry, recipients ) {
    let totals = {};
    for ( let i = 0, _size_i = entry.lines.length; i < _size_i; i++ ) {
        totals[ String( i ) ] = entry.lines[ i ].qty_total || entry.lines[ i ].qty;
    }
    totals.coins = entry.coins_total || entry.coins;
    return { "totals": totals, "claims": {}, "recipients": Math.max( 1, parseInt( recipients, 10 ) || 1 ) };
};

// Remaining quantity of a line given a claims doc (null = no doc read yet)
LOOT.claimsRemaining = function ( claims_doc, line_key ) {
    if ( !claims_doc ) {
        return null;
    }
    let claims = claims_doc.claims[ line_key ] || [];
    if ( line_key === "coins" ) {
        let remaining = {};
        for ( let c = 0, _size_c = LOOT.COIN_KEYS.length; c < _size_c; c++ ) {
            let coin_key = LOOT.COIN_KEYS[ c ];
            let taken    = 0;
            for ( let i = 0, _size_i = claims.length; i < _size_i; i++ ) {
                taken += ( claims[ i ].coins && claims[ i ].coins[ coin_key ] ) || 0;
            }
            remaining[ coin_key ] = ( ( claims_doc.totals.coins || {} )[ coin_key ] || 0 ) - taken;
        }
        return remaining;
    }
    let total = claims_doc.totals[ line_key ] || 0;
    let taken = 0;
    for ( let i = 0, _size_i = claims.length; i < _size_i; i++ ) {
        taken += claims[ i ].qty || 0;
    }
    return total - taken;
};

// Distinct names of the claimants of a line ("pris par Ragnar, Milo")
LOOT.claimNames = function ( claims_doc, line_key ) {
    let to_return = [];
    if ( !claims_doc ) {
        return to_return;
    }
    let claims = claims_doc.claims[ line_key ] || [];
    for ( let i = 0, _size_i = claims.length; i < _size_i; i++ ) {
        if ( claims[ i ].name && to_return.indexOf( claims[ i ].name ) === -1 ) {
            to_return.push( claims[ i ].name );
        }
    }
    return to_return;
};

// Quantity shortcuts of a loot line: the fixed picks (1, 2), then the
// fractions OF THE TOTAL clamped to the remaining (a "½ of 4 po" is 2 po
// EVERY time, so a second ½ takes the 2 po left, not 1), then 1/N when the
// loot was sent to N players (recipients of the claims doc, one single
// shortcut), then "Tout" (all the remaining). A partial is shown when its
// qty is between 1 and the remaining ; ½/⅓ deduplicated by qty, 1/N always
// shown (its label carries the share).
LOOT.qtyShortcuts = function ( remaining, total, recipients ) {
    total = total || remaining;
    if ( remaining <= 1 ) {
        return [ { "label": LOOT.TAKE_LABEL, "qty": remaining, "all": true } ];
    }
    let to_return = [ { "label": "1", "qty": 1 } ];
    if ( remaining > 2 ) {
        to_return.push( { "label": "2", "qty": 2 } );
    }
    let shown = to_return.map( function ( shortcut ) { return shortcut.qty; } );
    let half = Math.min( Math.floor( total / 2 ), remaining );
    if ( half >= 1 && shown.indexOf( half ) === -1 ) {
        to_return.push( { "label": "½", "qty": half } );
        shown.push( half );
    }
    let third = Math.min( Math.floor( total / 3 ), remaining );
    if ( third >= 1 && shown.indexOf( third ) === -1 ) {
        to_return.push( { "label": "⅓", "qty": third } );
        shown.push( third );
    }
    if ( recipients >= 2 ) {
        let nth = Math.min( Math.max( 1, Math.floor( total / recipients ) ), remaining );
        if ( nth >= 1 && nth < remaining ) {
            to_return.push( { "label": "1/" + recipients, "qty": nth } );
        }
    }
    to_return.push( { "label": LOOT.TAKE_LABEL, "qty": remaining, "all": true } );
    return to_return;
};

// Coin shortcuts: same fractions of the TOTAL clamped per coin to the
// remaining (a second ½ of 4 po takes the 2 po left, not 1), then 1/N (share,
// hidden when it would take everything — "Tout" covers it), then "Tout"
LOOT.coinShortcuts = function ( coins_remaining, coins_total, recipients ) {
    coins_total = coins_total || coins_remaining;
    let to_return = [];
    let fractions = [ { "label": "½", "div": 2 }, { "label": "⅓", "div": 3 } ];
    if ( recipients >= 2 ) {
        fractions.push( { "label": "1/" + recipients, "div": recipients, "share": true } );
    }
    let seen_keys = [];
    for ( let f = 0, _size_f = fractions.length; f < _size_f; f++ ) {
        let amount = {};
        let any    = false;
        let is_all = true;
        for ( let c = 0, _size_c = LOOT.COIN_KEYS.length; c < _size_c; c++ ) {
            let coin_key = LOOT.COIN_KEYS[ c ];
            let total    = coins_total[ coin_key ] || 0;
            // fraction OF THE TOTAL, clamped to the remaining ; the 1/N share
            // is worth at least 1 coin
            let part = fractions[ f ].share ? Math.max( 1, Math.floor( total / fractions[ f ].div ) ) : Math.floor( total / fractions[ f ].div );
            amount[ coin_key ] = Math.min( part, coins_remaining[ coin_key ] || 0 );
            if ( amount[ coin_key ] > 0 ) {
                any = true;
            }
            if ( amount[ coin_key ] !== ( coins_remaining[ coin_key ] || 0 ) ) {
                is_all = false;
            }
        }
        let key = JSON.stringify( amount );
        if ( any && ( fractions[ f ].share ? !is_all : seen_keys.indexOf( key ) === -1 ) ) {
            if ( !fractions[ f ].share ) {
                seen_keys.push( key );
            }
            to_return.push( { "label": fractions[ f ].label, "amount": amount } );
        }
    }
    to_return.push( { "label": LOOT.TAKE_LABEL, "amount": coins_remaining, "all": true } );
    return to_return;
};

//********************************************  ADMIN UI LABELS  **************************************************//
LOOT.TEMPLATE_NAME_PLACEHOLDER  = "Nom du PNJ / du coffre…";
LOOT.LINE_PLACEHOLDER            = "ex. 3% épée longue — 2d6 pa — 3 arbalète — potion de guérison";
LOOT.LINE_SYNTAX_HINT            = "Syntaxe : « épée +1 » toujours · « 3 arbalète » qty fixe · « 2d6 potion » qty en dés · « 3% épée +1 » chance · « 3d6 pa » argent en dés · « 50% 10 po » chance + montant fixe · « 50% 3d6 pa » chance + argent en dés · « 25% épée +1 / épée longue » repli si le jet est raté — saisie libre, n'importe quel texte";
LOOT.ADD_LINE_LABEL              = "+ Ajouter une ligne de loot";
LOOT.NOTE_PLACEHOLDER            = "Note texte (ex. « clé rouillée »)";
LOOT.SAVE_TEMPLATE_LABEL         = "Enregistrer le template";
LOOT.EDIT_TEMPLATE_LABEL         = "Enregistrer les modifications";
LOOT.CANCEL_LABEL                = "Annuler";
LOOT.TEMPLATES_TITLE             = "Templates enregistrés";
LOOT.TEMPLATES_EMPTY             = "Aucun template pour le moment.";
LOOT.COUNT_TITLE                 = "Utiliser ce template N fois à l'envoi (un tirage indépendant par utilisation)";
LOOT.SEND_TITLE                  = "Envoyer aux personnages cochés de l'onglet Administration";
LOOT.SEND_LABEL                  = "Envoyer le loot";
LOOT.JOURNAL_TITLE               = "Derniers tirages";
LOOT.JOURNAL_EMPTY               = "Aucun envoi pour le moment.";
LOOT.SELECTED_LABEL              = "Personnages cochés (onglet Administration) : ";
LOOT.ERROR_NO_TEMPLATE           = "Cochez au moins un template.";
LOOT.ERROR_NO_CHAR               = "Cochez au moins un personnage dans l'onglet Administration.";
LOOT.ERROR_NO_FIREBASE           = "Firebase non initialisé — connectez-vous et chargez la base d'abord.";
LOOT.ERROR_NAME_REQUIRED         = "Le nom du template est requis.";
LOOT.ERROR_EMPTY_TEMPLATE        = "Ajoutez au moins une ligne de contenu, un objet de valeur, de l'argent — ou faites hériter ce template d'un autre (« Hérite de »).";
LOOT.FEEDBACK_SAVED              = "Template enregistré.";
LOOT.FEEDBACK_EDITED             = "Template modifié.";
LOOT.SEND_FEEDBACK               = " loot envoyé";   // "N loot envoyés (R tirages × P persos)"
LOOT.SEND_FEEDBACK_SUFFIX        = " tirages × ";
LOOT.PERSON_SUFFIX               = " perso";

//********************************************  PLAYER UI LABELS  **************************************************//
LOOT.SECTION_TITLE               = "Loot à fouiller";
LOOT.EMPTY_LABEL                 = "Aucun loot reçu pour le moment.";
LOOT.CARD_PREFIX                 = "Loot — ";
LOOT.TAKEN_LABEL                 = "pris";
LOOT.COINS_LABEL                 = "Argent : ";
LOOT.TAKE_LABEL                  = "Tout";
LOOT.TAKE_TITLE                  = "Tout prendre (part direct au sac à dos / à la bourse)";
LOOT.CLEAN_TITLE                 = "Tout nettoyer (les loots reçus sont retirés, ils ne reviendront pas au prochain rechargement)";
LOOT.RELOAD_TITLE                = "Recharger le loot depuis le serveur";
LOOT.ALREADY_TAKEN               = "Déjà pris";
LOOT.REMAINING_SUFFIX            = " — plus que ";
LOOT.RESTANT                     = " restant";
LOOT.CLAIM_ERROR                 = "Claim indisponible (réseau ou règles Firestore) — rien n'a été pris";
LOOT.TO_BACKPACK                 = " → sac à dos";
LOOT.TO_PURSE                    = " → bourse";
// Libellés de la LIGNE loot quand elle est entièrement prise par le perso (« Dague — sac à dos »)
LOOT.IN_BACKPACK_LABEL           = " — sac à dos";
LOOT.IN_PURSE_LABEL              = " — bourse";
LOOT.CLEANED_FEEDBACK            = "Loot nettoyé.";
LOOT.RELOAD_FEEDBACK_OK          = "Loot rechargé depuis Firestore";
LOOT.RELOAD_FEEDBACK_OFFLINE     = "Firestore non configuré";
LOOT.RELOAD_FEEDBACK_NOTFOUND    = "Pas de document distant pour ce personnage";
LOOT.RELOAD_FEEDBACK_ERROR       = "Lecture Firestore refusée ou réseau coupé";
LOOT.RELOAD_KEPT_ONE             = " conservé";
LOOT.RELOAD_KEPT_MANY            = " conservés";
