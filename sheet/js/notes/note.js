"use strict";
/**
 * @class CHARACTER.Note
 * @extends OBJECT.InterfaceHtml
 */
CHARACTER.Note = function ( category, title, text, from_server, system ) {
    this.init( category, title, text, from_server, system );
};
CHARACTER.Note.prototype = {
    init: function ( category, title, text, from_server, system ) {
        this.category     = category;
        this.title        = title;
        this.text         = text || "";
        this.from_server  = !!from_server;
        this.system       = !!system;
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
    // Pushed by the admin (event commun) : shown in the Notifications tab, not
    // in the personal Notes list
    isFromServer: function () {
        return this.from_server;
    },
    // Pushed by the sheet itself (long rest...) : shown in the Notifications
    // tab (events section), transient (excluded from the save)
    isSystem: function () {
        return this.system;
    },
    //********************************************  SAVE   **************************************************//
    getDataToSave: function () {
        return {
            "category"    : this.category,
            "title"       : this.title,
            "text"        : this.text,
            "from_server" : this.from_server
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
            case "from_server":
                this.from_server = !!value;
                break;
            case "system":
                this.system = !!value;
                break;
            default:
                console.warn( "[IGNORED DATA]", key, value );
        }
    }
};

SERVICE.CLASS.addPrototype( CHARACTER.Note, OBJECT.InterfaceHtml );
