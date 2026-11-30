"use strict";

/*
 * Login and sign-up.
 *
 * Passwords are never stored as plain text, only as a salted PBKDF2 hash.
 * Note: everything runs in the browser, so this keeps learners' progress
 * separate on a shared computer; it is not server-grade security.
 */
(() => {
    const SESSION_KEY = "digitalLiteracyUser";

    const authPage = document.getElementById("auth");
    const appPage = document.getElementById("app");
    const form = document.getElementById("auth-form");
    const title = document.getElementById("auth-title");
    const nameField = document.getElementById("name-field");
    const nameInput = document.getElementById("auth-name");
    const usernameInput = document.getElementById("auth-username");
    const passwordInput = document.getElementById("auth-password");
    const showPassword = document.getElementById("auth-show");
    const submitButton = document.getElementById("auth-submit");
    const switchButton = document.getElementById("auth-switch");
    const message = document.getElementById("auth-message");
    const userBar = document.getElementById("user-bar");
    const greeting = document.getElementById("user-greeting");
    const logoutButton = document.getElementById("logout");
    const menuButton = document.querySelector(".menu-btn");

    let signingUp = false;
    let currentUser = null;
    let pickedBeforeLogin = false; // true once the language is changed on the login page

    function showMessage(text) {
        if (text) {
            I18n.set(message, text);
        } else {
            message.replaceChildren();
        }
        message.hidden = !text;
    }

    function setMode(newAccount) {
        signingUp = newAccount;
        I18n.set(title, signingUp ? "Create your account" : "Log in");
        nameField.hidden = !signingUp;
        I18n.set(submitButton, signingUp ? "Create account" : "Log in");
        I18n.set(switchButton, signingUp
            ? "I already have an account"
            : "New here? Create an account");
        passwordInput.autocomplete = signingUp ? "new-password" : "current-password";
        showMessage("");
    }

    const toHex = (buffer) =>
        Array.from(new Uint8Array(buffer), (byte) => byte.toString(16).padStart(2, "0")).join("");

    async function hashPassword(password, salt) {
        const key = await crypto.subtle.importKey(
            "raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]
        );
        const bits = await crypto.subtle.deriveBits(
            { name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(salt), iterations: 100000 },
            key,
            256
        );
        return toHex(bits);
    }

    /** Use the language saved in the account, unless one was just picked on the login page. */
    async function syncLanguage(user) {
        if (!pickedBeforeLogin && user.language) {
            I18n.setLanguage(user.language);
        } else if (user.language !== I18n.language) {
            user.language = I18n.language;
            await Database.saveUser(user);
        }
    }

    async function enterApp(user) {
        sessionStorage.setItem(SESSION_KEY, user.username);
        await syncLanguage(user);
        currentUser = user;
        Profile.init(user.username);
        await Quiz.init(user.username);

        I18n.set(greeting, "Hello, {name}", { name: user.name });
        authPage.hidden = true;
        appPage.hidden = false;
        userBar.hidden = false;
        menuButton.hidden = false;
        form.reset();
        showPage("home", { scroll: false });
    }

    async function signUp(username, password, name) {
        if (await Database.getUser(username)) {
            showMessage("That username is already taken. Please choose another.");
            return;
        }

        const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
        const user = {
            username,
            name,
            salt,
            passwordHash: await hashPassword(password, salt),
            createdAt: new Date().toISOString()
        };
        await Database.addUser(user);
        await enterApp(user);
    }

    async function logIn(username, password) {
        const user = await Database.getUser(username);

        if (!user || (await hashPassword(password, user.salt)) !== user.passwordHash) {
            showMessage("The username or password is not correct. Please try again.");
            return;
        }

        await enterApp(user);
    }

    form.addEventListener("submit", async (event) => {
        event.preventDefault();

        const username = usernameInput.value.trim().toLowerCase();
        const password = passwordInput.value;
        const name = nameInput.value.trim();

        if (signingUp && !name) return showMessage("Please type your name.");
        if (username.length < 3) return showMessage("The username needs at least 3 letters.");
        if (password.length < 6) return showMessage("The password needs at least 6 characters.");

        showMessage("");
        submitButton.disabled = true;

        try {
            if (signingUp) {
                await signUp(username, password, name);
            } else {
                await logIn(username, password);
            }
        } catch (error) {
            console.error(error);
            showMessage("Something went wrong. Please use an up-to-date Chrome or Edge browser and try again.");
        } finally {
            submitButton.disabled = false;
        }
    });

    switchButton.addEventListener("click", () => setMode(!signingUp));

    showPassword.addEventListener("change", () => {
        passwordInput.type = showPassword.checked ? "text" : "password";
    });

    I18n.picker.addEventListener("change", async () => {
        if (!currentUser) {
            pickedBeforeLogin = true;
            return;
        }

        currentUser.language = I18n.picker.value;
        try {
            await Database.saveUser(currentUser);
        } catch (error) {
            console.error(error);
        }
    });

    form.addEventListener("reset", () => {
        passwordInput.type = "password";
    });

    // Reloading clears the previous learner's quiz screens from the page.
    logoutButton.addEventListener("click", () => {
        sessionStorage.removeItem(SESSION_KEY);
        window.location.reload();
    });

    // Stay logged in after a page refresh (until the tab is closed or Log out is pressed).
    async function restoreSession() {
        const username = sessionStorage.getItem(SESSION_KEY);

        try {
            const user = username && (await Database.getUser(username));
            if (user) {
                await enterApp(user);
                return;
            }
        } catch (error) {
            console.error(error);
        }

        authPage.hidden = false;
    }

    restoreSession();
})();
