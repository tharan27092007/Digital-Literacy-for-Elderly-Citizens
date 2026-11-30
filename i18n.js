"use strict";

/*
 * Language switching. The page is written in English; this swaps each piece of
 * text (and image descriptions) for the chosen language and back again, using
 * the rows in the translations-*.js files. Text with no translation stays English.
 *
 * Anything marked translate="no" is left alone (for example people's names).
 */
const I18n = (() => {
    const LANGUAGES = [
        { code: "en", label: "English" },
        { code: "kn", label: "ಕನ್ನಡ (Kannada)" },
        { code: "te", label: "తెలుగు (Telugu)" },
        { code: "ta", label: "தமிழ் (Tamil)" },
        { code: "ml", label: "മലയാളം (Malayalam)" }
    ];
    const STORAGE_KEY = "digitalLiteracyLanguage";
    const ATTRIBUTES = ["alt", "aria-label"];

    const rows = new Map(window.TRANSLATIONS.map((row) => [row[0], row]));
    const textSources = new WeakMap();      // text node -> its English original
    const attributeSources = new WeakMap(); // element -> { attribute: English original }
    const picker = document.getElementById("language");

    const isLanguage = (code) => LANGUAGES.some((language) => language.code === code);
    let current = "en";

    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (isLanguage(stored)) current = stored;
    } catch (error) {
        console.warn("The language choice cannot be remembered.", error);
    }

    /** Translate an English string and fill in any {placeholders}. */
    function t(key, params) {
        const column = LANGUAGES.findIndex((language) => language.code === current);
        const row = rows.get(key);
        const template = (column > 0 && row && row[column]) || key;
        return template.replace(/\{(\w+)\}/g, (match, name) =>
            (params && name in params ? params[name] : match));
    }

    /** A text node that follows the chosen language. */
    function node(key, params) {
        const textNode = document.createTextNode(t(key, params));
        textSources.set(textNode, { key, params, before: "", after: "" });
        return textNode;
    }

    function set(element, key, params) {
        element.replaceChildren(node(key, params));
    }

    function setAttribute(element, name, key) {
        const sources = attributeSources.get(element) || {};
        sources[name] = key;
        attributeSources.set(element, sources);
        element.setAttribute(name, t(key));
    }

    function translateText(textNode) {
        if (textNode.parentElement.closest("[translate='no'], script, style")) return;

        let source = textSources.get(textNode);
        if (!source) {
            const raw = textNode.nodeValue;
            const key = raw.replace(/\s+/g, " ").trim();
            if (!key) return;
            source = { key, before: /^\s/.test(raw) ? " " : "", after: /\s$/.test(raw) ? " " : "" };
            textSources.set(textNode, source);
        }

        textNode.nodeValue = source.before + t(source.key, source.params) + source.after;
    }

    function translateAttributes(element) {
        if (element.closest("[translate='no']")) return;

        ATTRIBUTES.filter((name) => element.getAttribute(name)).forEach((name) => {
            const sources = attributeSources.get(element) || {};
            setAttribute(element, name, sources[name] || element.getAttribute(name));
        });
    }

    /** Translate everything on the page into the chosen language. */
    function apply() {
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        for (let textNode = walker.nextNode(); textNode; textNode = walker.nextNode()) {
            translateText(textNode);
        }
        document.querySelectorAll("[alt], [aria-label]").forEach(translateAttributes);

        document.documentElement.lang = current;
        document.title = t("Digital Literacy Guide");
    }

    function setLanguage(code) {
        if (!isLanguage(code)) return;

        current = code;
        picker.value = code;

        try {
            localStorage.setItem(STORAGE_KEY, code);
        } catch (error) {
            console.warn("The language choice cannot be remembered.", error);
        }

        apply();
        document.dispatchEvent(new CustomEvent("app:language", { detail: code }));
    }

    // Build the dropdown. Language names are shown in their own script.
    LANGUAGES.forEach((language) => {
        const option = document.createElement("option");
        option.value = language.code;
        option.textContent = language.label;
        option.setAttribute("translate", "no");
        picker.append(option);
    });
    picker.value = current;
    apply();

    return {
        t,
        node,
        set,
        setAttribute,
        setLanguage,
        picker,
        get language() {
            return current;
        },
        label: (code) => (LANGUAGES.find((language) => language.code === code) || LANGUAGES[0]).label
    };
})();

// auth.js also listens to the dropdown, to remember the choice in the learner's account.
I18n.picker.addEventListener("change", () => I18n.setLanguage(I18n.picker.value));
