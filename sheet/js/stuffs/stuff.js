"use strict";
/**
 * @class CHARACTER.Stuff
 * @extends OBJECT.InterfaceHtml
 */
CHARACTER.Stuff = function ( kind, value, quantity, location, comment, place, characteristics, slot, current_hp, unidentified, serial ) {
    this.init( kind, value, quantity, location, comment, place, characteristics, slot, current_hp, unidentified, serial );
};
CHARACTER.Stuff.prototype = {
    init: function ( kind, value, quantity, location, comment, place, characteristics, slot, current_hp, unidentified, serial ) {
        this.kind            = STUFF.OBSOLETE_KINDS[ kind ] || kind;
        this.value           = value;
        this.location        = STUFF.getLocationData( location ) ? location : STUFF.DEFAULT_LOCATION;
        let parsed_quantity  = parseInt( quantity, 10 );
        this.quantity        = !isNaN( parsed_quantity ) && parsed_quantity > 0 ? parsed_quantity : 1;
        // The serial distinguishes the DISTINCT duplicates of a kind+value
        // (an entry that cannot stack owns none — null = the canonical one)
        this.serial          = ( serial === null || serial === undefined || serial === "" ) ? null : parseInt( serial, 10 );
        // Règle maison (2026-12-16) : un objet non empilable — porté OU
        // encombrement >= 1 — a toujours quantité 1, chaque exemplaire est
        // une entrée distincte (serial), pas une quantité
        if ( !this.hasQuantity() ) {
            this.quantity = 1;
        }
        this.place           = place || null;
        this.comment         = comment || null;
        // Prix défini au template de loot (suffixe « [15 po] »), posé à la
        // prise — INVISIBLE sur la feuille (décision utilisateur) : conversion
        // à la Fin du rêve et revente (le MJ consulte ses templates)
        this.price           = null;
        this.slot            = STUFF.getSlotData( slot ) ? slot : null;
        // Objet magique « À identifier » : la magie est masquée à l'affichage
        // tant que le MJ ne l'a pas révélé (voir event__stuff__identify)
        this.unidentified    = !!unidentified;
        this.revealed_parts  = [];
        this.identify_pending = false;
        // Objet onirique sorti du Vestibule pour être équipé pendant le
        // rêve : converti en argent à la Fin du rêve, où qu'il soit
        this.dream_origin    = false;
        // Objet « onirique gratuit » (trait de lot onirique_free) : SUPPRIMÉ à
        // la Fin du rêve, magique ou non, sans conversion en argent
        this.dream_free      = false;
        this.current_hp      = current_hp !== null && current_hp !== undefined && !isNaN( parseInt( current_hp, 10 ) ) ? parseInt( current_hp, 10 ) : null;
        this.characteristics = {};
        let characteristics_to_read = characteristics || {};
        let _chars_keys      = Object.keys( characteristics_to_read );
        for ( let i = 0, _size_i = _chars_keys.length; i < _size_i; i++ ) {
            if ( characteristics_to_read[ _chars_keys[ i ] ] ) {
                this.characteristics[ _chars_keys[ i ] ] = String( characteristics_to_read[ _chars_keys[ i ] ] );
            }
        }
    },
    //********************************************  GETTER SETTER  **************************************************//
    getUUID: function () {
        // The canonical entry of a kind+value owns no serial ; its distinct
        // duplicates (non-stackable items) carry one : kind__value__<serial>
        return this.kind + "__" + this.value + ( this.serial === null || this.serial === undefined ? "" : "__" + this.serial );
    },
    getKind: function () {
        return this.kind;
    },
    isUnidentified: function () {
        return !!this.unidentified;
    },
    isDreamOrigin: function () {
        return this.dream_origin;
    },
    isDreamFree: function () {
        return this.dream_free;
    },
    // Prix du template converti en pc, null quand aucun prix n'est défini
    // (ou invalide) — l'appelant replie alors sur le prix du dataset. Le
    // prix du template PRIME sur le dataset (décision utilisateur)
    getPricePc: function () {
        return this.price ? LOOT.priceTextToPc( this.price ) : null;
    },
    // Une demande d'identification est en attente de la réponse du MJ
    isIdentifyPending: function () {
        return !!this.identify_pending;
    },
    // The name as DISPLAYED : an unidentified magic item shows its base model;
    // partially revealed runes (revealed_parts, posées par le MJ) appear with a
    // "…" for the rest, the full name only when everything is revealed
    getDisplayName: function () {
        if ( !this.unidentified ) {
            return this.value;
        }
        let parts    = STUFFS.splitNameParts( this.value );
        let revealed = this.revealed_parts || [];
        // « L'objet lui-même » révélé (1re case du MJ) : le vrai nom de base
        // s'affiche à la place du nom tronqué
        let object_revealed = revealed.indexOf( parts.item ) !== -1;
        let shown           = revealed.filter( function ( b ) { return parts.bonuses.indexOf( b ) !== -1; } );
        let hidden          = parts.bonuses.filter( function ( b ) { return revealed.indexOf( b ) === -1; } );
        let base            = object_revealed ? parts.item : STUFFS.baseNameOf( this.value );
        if ( !revealed.length ) {
            return base;
        }
        if ( !hidden.length ) {
            return this.value;
        }
        if ( !shown.length ) {
            return base + " (…)";
        }
        return base + " (" + shown.join( ", " ) + ", …)";
    },
    // The name as shown on the card : while unidentified, the mundane base
    // ("Arc du tueur de soleil (...)" -> "Arc") ; identified, the base model
    // (the runes are chips apart)
    getCardName: function () {
        if ( this.isUnidentified() ) {
            let parts = STUFFS.splitNameParts( this.value );
            // l'objet lui-même révélé : le vrai nom de base, pas le nom tronqué
            if ( ( this.revealed_parts || [] ).indexOf( parts.item ) !== -1 ) {
                return STUFFS.splitRunesOf( this.value ).item;
            }
            return STUFFS.mundaneNameOf( this.value );
        }
        return STUFFS.splitRunesOf( this.value ).item;
    },
    isConsumable: function () {
        return STUFFS.isConsumable( this.value );
    },
    // An entry carries a QUANTITY only when light (bulk < 1) and not
    // equipped — a worn or heavy piece is always a distinct entry
    hasQuantity: function () {
        return STUFFS.hasQuantity( this.value, this.location );
    },
    // The effective value of a kind inline field for THIS entry : the
    // override first (edit popup), the scraped value otherwise, nothing
    // on a free-named model without override
    getCharacteristicValue: function ( field ) {
        if ( this.characteristics[ field ] ) {
            return this.characteristics[ field ];
        }
        return STUFFS.getFieldValue( this.value, field );
    },
    // The body slot of the equipped entry : the chosen slot first, then
    // the scraped "Emplacement" of the model, then the kind default
    getSlot: function () {
        if ( this.slot ) {
            return this.slot;
        }
        let entry = STUFFS.getByName( this.value );
        let scraped_slot = entry ? STUFFS.getSlotKeyOfData( entry ) : null;
        if ( scraped_slot && STUFF.getSlotData( scraped_slot ) ) {
            return scraped_slot;
        }
        return STUFF.KIND_DEFAULT_SLOTS[ this.kind ] || null;
    },
    setSlot: function ( slot_key ) {
        this.slot = STUFF.getSlotData( slot_key ) ? slot_key : null;
    },
    // The durability of the piece (remaster : the shields carry their
    // own hardness/HP/BT, the other pieces have none)
    hasDurability: function () {
        return this.getMaxHp() > 0;
    },
    getMaxHp: function () {
        let parsed = parseInt( this.getCharacteristicValue( "PV" ), 10 );
        return isNaN( parsed ) ? 0 : parsed;
    },
    getHardness: function () {
        return this.getCharacteristicValue( "Solidité" );
    },
    getBreakThreshold: function () {
        return this.getCharacteristicValue( "SR" );
    },
    // The current HP of the piece : the saved value clamped to
    // [0, max], the max when never touched
    getCurrentHp: function () {
        let max_hp = this.getMaxHp();
        if ( this.current_hp === null || isNaN( this.current_hp ) ) {
            return max_hp;
        }
        return Math.max( 0, Math.min( max_hp, this.current_hp ) );
    },
    setCurrentHp: function ( to_set ) {
        let max_hp = this.getMaxHp();
        let parsed = parseInt( to_set, 10 );
        if ( isNaN( parsed ) ) {
            return;
        }
        this.current_hp = Math.max( 0, Math.min( max_hp, parsed ) );
    },
    //********************************************  SAVE   **************************************************//
    getDataToSave: function () {
        return {
            "kind"           : this.kind,
            "value"          : this.value,
            "quantity"       : this.quantity,
            "serial"         : this.serial,
            "location"       : this.location,
            "place"          : this.place,
            "comment"        : this.comment,
            "price"          : this.price,
            "characteristics": this.characteristics,
            "slot"           : this.slot,
            "current_hp"     : this.current_hp,
            "unidentified"     : this.unidentified,
            "revealed_parts"   : this.revealed_parts,
            "identify_pending" : this.identify_pending,
            "dream_origin"     : this.dream_origin,
            "dream_free"       : this.dream_free
        };
    },
    //********************************************  UPDATE DATA   **************************************************//
    setData: function ( key, value ) {
        switch ( key ) {
            case "quantity": {
                let parsed = parseInt( value, 10 );
                this.quantity = !isNaN( parsed ) && parsed > 0 ? parsed : 1;
                // Un objet non empilable (porté ou encombrement >= 1)
                // reste à quantité 1, même à l'édition
                if ( !this.hasQuantity() ) {
                    this.quantity = 1;
                }
                break;
            }
            case "location":
                this.location = STUFF.getLocationData( value ) ? value : STUFF.DEFAULT_LOCATION;
                if ( !this.hasQuantity() ) {
                    this.quantity = 1;
                }
                break;
            case "place":
                this.place = value ? String( value ) : null;
                break;
            case "comment":
                this.comment = value ? String( value ) : null;
                break;
            case "price":
                this.price = value ? String( value ) : null;
                break;
            case "slot":
                this.slot = STUFF.getSlotData( value ) ? value : null;
                break;
            case "unidentified":
                this.unidentified = !!value;
                break;
            case "revealed_parts":
                this.revealed_parts = Array.isArray( value ) ? value.filter( function ( p ) { return !!p; } ) : [];
                break;
            case "identify_pending":
                this.identify_pending = !!value;
                break;
            case "dream_origin":
                this.dream_origin = !!value;
                break;
            case "dream_free":
                this.dream_free = !!value;
                break;
            case "current_hp": {
                let parsed_hp = parseInt( value, 10 );
                this.current_hp = isNaN( parsed_hp ) ? null : parsed_hp;
                break;
            }
            // The map REPLACES the overrides : an emptied input drops
            // its key and the scraped value comes back
            case "characteristics": {
                this.characteristics = {};
                let characteristics_to_set = value || {};
                let _chars_keys      = Object.keys( characteristics_to_set );
                for ( let i = 0, _size_i = _chars_keys.length; i < _size_i; i++ ) {
                    if ( characteristics_to_set[ _chars_keys[ i ] ] ) {
                        this.characteristics[ _chars_keys[ i ] ] = String( characteristics_to_set[ _chars_keys[ i ] ] );
                    }
                }
                break;
            }
            default:
                console.warn( "[IGNORED DATA]", key, value );
        }
    }
};

SERVICE.CLASS.addPrototype( CHARACTER.Stuff, OBJECT.InterfaceHtml );
