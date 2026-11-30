"use strict";

/*
 * Database layer (IndexedDB, built into the browser, nothing to install).
 *
 * Tables ("object stores"):
 *   users     - one record per learner: name, chosen language and salted password hash
 *   questions - the quiz question bank for every lesson
 *   attempts  - every quiz attempt: which questions were asked, answers and score
 *
 * To look at the data: press F12 > Application > IndexedDB > digitalLiteracyDB.
 */
const Database = (() => {
    const DB_NAME = "digitalLiteracyDB";
    const DB_VERSION = 1;
    let connection = null;

    function open() {
        if (connection) return connection;

        connection = new Promise((resolve, reject) => {
            const request = indexedDB.open(DB_NAME, DB_VERSION);

            request.onupgradeneeded = () => {
                const db = request.result;
                db.createObjectStore("users", { keyPath: "username" });

                const questions = db.createObjectStore("questions", { keyPath: "id" });
                questions.createIndex("lesson", "lesson");

                const attempts = db.createObjectStore("attempts", { keyPath: "id", autoIncrement: true });
                attempts.createIndex("userLesson", ["username", "lesson"]);
            };

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });

        return connection;
    }

    /** Run one request inside a transaction and wait until it is safely saved. */
    async function run(storeName, mode, action) {
        const db = await open();
        return new Promise((resolve, reject) => {
            const transaction = db.transaction(storeName, mode);
            const request = action(transaction.objectStore(storeName));
            transaction.oncomplete = () => resolve(request ? request.result : undefined);
            transaction.onerror = () => reject(transaction.error);
            transaction.onabort = () => reject(transaction.error);
        });
    }

    return {
        getUser: (username) => run("users", "readonly", (store) => store.get(username)),

        // add() fails if the username is already taken.
        addUser: (user) => run("users", "readwrite", (store) => store.add(user)),

        // put() updates an existing user, e.g. when the language is changed.
        saveUser: (user) => run("users", "readwrite", (store) => store.put(user)),

        saveQuestions: (list) => run("questions", "readwrite", (store) => {
            store.clear();
            list.forEach((question) => store.put(question));
        }),

        getQuestions: (lesson) =>
            run("questions", "readonly", (store) => store.index("lesson").getAll(lesson)),

        addAttempt: (attempt) => run("attempts", "readwrite", (store) => store.add(attempt)),

        // Returned oldest first.
        getAttempts: (username, lesson) =>
            run("attempts", "readonly", (store) => store.index("userLesson").getAll([username, lesson]))
    };
})();
