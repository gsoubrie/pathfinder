"use strict";
/**
 * @class CHARACTER.Note
 * @extends OBJECT.InterfaceHtml
 */
CHARACTER.Note = function ( category, title, text ) {
    this.init( category, title, text );
};
CHARACTER.Note.prototype = {
    init: function ( category, title, text ) {
        this.category = category;
        this.title    = title;
        this.text     = text || "";
    },
    //********************************************  GETTER SETTER  **************************************************//
    getUUID: function () {
        return this.category + "__" + this.title;
    },
    getCategory: function () {
        return this.category;
    },
    getTitle: function () {
        return this.title;
    },
    getText: function () {
        return this.text;
    },
    //********************************************  SAVE   **************************************************//
    getDataToSave: function () {
        return {
            "category": this.category,
            "title"   : this.title,
            "text"    : this.text
        };
    },
    //********************************************  UPDATE DATA   **************************************************//
    setData: function ( key, value ) {
        switch ( key ) {
            case "category":
                this.category = value;
                break;
            case "title":
                this.title = value;
                break;
            case "text":
                this.text = value || "";
                break;
            default:
                console.warn( "[IGNORED DATA]", key, value );
        }
    }
};

SERVICE.CLASS.addPrototype( CHARACTER.Note, OBJECT.InterfaceHtml );
