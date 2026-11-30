"use strict";

/*
 * Profile page: language chosen, modules finished, and how many quiz attempts
 * it took to pass each module. All of it is read from the database.
 */
const Profile = (() => {
    const MODULES = [
        { lesson: "lesson1", title: "1. How to use GPay" },
        { lesson: "lesson2", title: "2. Prevent cyber fraud" },
        { lesson: "lesson3", title: "3. After an online scam" },
        { lesson: "lesson4", title: "4. Photo to PDF" },
        { lesson: "lesson5", title: "5. Photo to JPG" },
        { lesson: "lesson6", title: "6. PDF to JPG" }
    ];

    const section = document.getElementById("profile");
    const content = document.getElementById("profile-content");
    let username = null;
    let latestRender = 0;

    function cell(tag, ...children) {
        const element = document.createElement(tag);
        element.append(...children);
        return element;
    }

    /** Text that must never be translated, such as a person's name. */
    function plain(tag, text) {
        const element = cell(tag, text);
        element.setAttribute("translate", "no");
        return element;
    }

    function summarise(module, attempts) {
        const passedAt = attempts.findIndex((attempt) => attempt.passed);
        return {
            ...module,
            tries: attempts.length,
            passed: passedAt !== -1,
            triesToPass: passedAt === -1 ? null : passedAt + 1
        };
    }

    function statusText(module) {
        if (module.passed) return I18n.node("Passed ✔");
        if (module.tries === 0) return I18n.node("Not started");
        return I18n.node("Not passed yet — tries so far: {count}", { count: module.tries });
    }

    function buildDetails(user, modules) {
        const list = document.createElement("dl");
        list.className = "profile-details";

        const finished = modules.filter((module) => module.passed).length;
        const totalTries = modules.reduce((total, module) => total + module.tries, 0);

        [
            ["Name", plain("dd", user.name)],
            ["Username", plain("dd", user.username)],
            ["Language chosen", plain("dd", I18n.label(I18n.language))],
            ["Modules finished", cell("dd", I18n.node("{done} of {total}",
                { done: finished, total: modules.length }))],
            ["Total quiz attempts", plain("dd", String(totalTries))]
        ].forEach(([label, value]) => list.append(cell("dt", I18n.node(label)), value));

        return list;
    }

    function buildTable(modules) {
        const table = document.createElement("table");
        table.className = "profile-table";

        const titles = ["Module", "Status", "Attempts to pass"];
        const head = cell("tr", ...titles.map((title) => cell("th", I18n.node(title))));

        // Each cell carries its column title, shown on phones where the rows are stacked.
        const labelled = (title, value) => {
            const label = cell("span", I18n.node(title), ": ");
            label.className = "cell-label";
            return cell("td", label, value);
        };

        const body = modules.map((module) => cell("tr",
            labelled(titles[0], I18n.node(module.title)),
            labelled(titles[1], statusText(module)),
            labelled(titles[2], module.passed ? String(module.triesToPass) : "—")));

        table.append(cell("thead", head), cell("tbody", ...body));
        return table;
    }

    async function render() {
        if (!username) return;
        const thisRender = ++latestRender;

        try {
            const [user, ...attempts] = await Promise.all([
                Database.getUser(username),
                ...MODULES.map((module) => Database.getAttempts(username, module.lesson))
            ]);

            // A newer render has started, so drop this older one.
            if (thisRender !== latestRender) return;

            const modules = MODULES.map((module, index) => summarise(module, attempts[index]));
            const note = cell("p", I18n.node("A module is finished when you pass its quiz."));

            content.replaceChildren(buildDetails(user, modules), buildTable(modules), note);
        } catch (error) {
            console.error(error);
            const warning = cell("p", I18n.node("The profile could not be loaded. Please refresh the page."));
            warning.className = "rule warning";
            content.replaceChildren(warning);
        }
    }

    document.addEventListener("app:page", (event) => {
        if (event.detail === "profile") render();
    });

    document.addEventListener("app:language", () => {
        if (!section.hidden) render();
    });

    return {
        init: (loggedInUsername) => {
            username = loggedInUsername;
        }
    };
})();
