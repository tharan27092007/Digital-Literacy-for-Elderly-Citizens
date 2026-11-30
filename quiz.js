"use strict";

/*
 * Quiz after each lesson.
 *
 * Loop: ask 5 questions -> mark them -> store the attempt in the database ->
 * if the score is below 60%, show "Please try again" and ask different questions.
 * This repeats until the learner scores 60% or more.
 */
const Quiz = (() => {
    const QUESTIONS_PER_QUIZ = 5;
    const PASS_PERCENT = 60;
    const NEEDED = Math.ceil((QUESTIONS_PER_QUIZ * PASS_PERCENT) / 100);
    const LESSONS = ["lesson1", "lesson2", "lesson3", "lesson4", "lesson5", "lesson6"];

    let username = null;

    /** Create an element with a class and translatable text (never raw HTML). */
    function make(tag, className, text, params) {
        const element = document.createElement(tag);
        if (className) element.className = className;
        if (text) element.append(I18n.node(text, params));
        return element;
    }

    function makeButton(label, className, onClick) {
        const button = make("button", className, label);
        button.type = "button";
        button.addEventListener("click", onClick);
        return button;
    }

    function shuffle(list) {
        const copy = list.slice();
        for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
    }

    /** Choose questions never asked before first, then the ones asked longest ago. */
    function pickQuestions(allQuestions, pastAttempts) {
        const lastAsked = new Map();
        pastAttempts.forEach((attempt, attemptIndex) => {
            attempt.answers.forEach((item) => lastAsked.set(item.questionId, attemptIndex));
        });

        const ageOf = (question) => (lastAsked.has(question.id) ? lastAsked.get(question.id) : -1);

        // Shuffle before sorting so that questions of the same age come out in random order.
        const chosen = shuffle(allQuestions)
            .sort((a, b) => ageOf(a) - ageOf(b))
            .slice(0, QUESTIONS_PER_QUIZ);

        return shuffle(chosen);
    }

    function markSidebar(lesson, passed) {
        const button = document.querySelector(`.sidebar [data-page="${lesson}"]`);
        if (button) button.classList.toggle("passed", passed);
    }

    /** First screen of the quiz card, with the learner's history from the database. */
    async function showIntro(lesson, box) {
        const attempts = await Database.getAttempts(username, lesson);
        const best = attempts.reduce((max, attempt) => Math.max(max, attempt.percent), 0);
        const passed = attempts.some((attempt) => attempt.passed);
        markSidebar(lesson, passed);

        box.replaceChildren(
            make("h2", "", "Quick quiz"),
            make("p", "", "Answer {count} questions about this lesson. You need {needed} correct ({percent}%) to pass.",
                { count: QUESTIONS_PER_QUIZ, needed: NEEDED, percent: PASS_PERCENT })
        );

        if (attempts.length > 0) {
            box.append(make("p", passed ? "rule success" : "rule",
                passed
                    ? "Passed ✔ — attempts: {count}, best score: {best}%"
                    : "Not passed yet — attempts: {count}, best score: {best}%",
                { count: attempts.length, best }));
        }

        box.append(makeButton(attempts.length ? "Take the quiz again" : "Start quiz",
            "action primary", () => startAttempt(lesson, box)));
    }

    async function startAttempt(lesson, box) {
        try {
            const [allQuestions, attempts] = await Promise.all([
                Database.getQuestions(lesson),
                Database.getAttempts(username, lesson)
            ]);
            const questions = pickQuestions(allQuestions, attempts);
            renderQuestions(lesson, box, questions, attempts.length + 1);
        } catch (error) {
            console.error(error);
            box.append(make("p", "rule warning", "The quiz could not be loaded. Please refresh the page."));
        }
    }

    function renderQuestions(lesson, box, questions, attemptNumber) {
        const form = make("form");
        form.noValidate = true;

        questions.forEach((question, index) => {
            const field = make("fieldset", "quiz-question");
            const legend = make("legend");
            legend.append(`${index + 1}. `, I18n.node(question.text));
            field.append(legend);

            shuffle(question.options).forEach((option) => {
                const label = make("label", "quiz-option");
                const input = make("input");
                input.type = "radio";
                input.name = question.id;
                input.value = option; // stays English, so marking works in every language
                label.append(input, make("span", "", option));
                field.append(label);
            });

            form.append(field);
        });

        const warning = make("p", "rule warning");
        warning.setAttribute("role", "alert");
        warning.hidden = true;

        const submit = make("button", "action primary", "Check my answers");
        submit.type = "submit";
        form.append(warning, submit);

        form.addEventListener("submit", async (event) => {
            event.preventDefault();
            const data = new FormData(form);
            const unanswered = questions.findIndex((question) => !data.get(question.id));

            if (unanswered !== -1) {
                I18n.set(warning, "Please answer question {n}.", { n: unanswered + 1 });
                warning.hidden = false;
                return;
            }

            submit.disabled = true; // stops the same attempt being saved twice

            const answers = questions.map((question) => ({
                questionId: question.id,
                question: question.text,
                chosen: data.get(question.id),
                correctAnswer: question.answer,
                correct: data.get(question.id) === question.answer
            }));
            const score = answers.filter((item) => item.correct).length;
            const percent = Math.round((score / questions.length) * 100);
            const attempt = {
                username,
                lesson,
                attemptNumber,
                answers,
                score,
                total: questions.length,
                percent,
                passed: percent >= PASS_PERCENT,
                date: new Date().toISOString()
            };

            let saved = true;
            try {
                await Database.addAttempt(attempt);
            } catch (error) {
                console.error(error);
                saved = false;
            }

            showResult(lesson, box, attempt, saved);
        });

        box.replaceChildren(make("h2", "", "Quick quiz — try {n}", { n: attemptNumber }), form);
        box.scrollIntoView({ block: "start" });
    }

    function showResult(lesson, box, attempt, saved) {
        const result = make("div", `rule ${attempt.passed ? "success" : "warning"}`);
        result.setAttribute("role", "status");
        result.tabIndex = -1;
        result.append(
            make("h3", "", attempt.passed ? "🎉 Well done, you passed!" : "Please try again"),
            make("p", "", "You scored {score} out of {total} ({percent}%).",
                { score: attempt.score, total: attempt.total, percent: attempt.percent }),
            make("p", "", attempt.passed
                ? "You are ready to move on."
                : "It is perfectly fine to make mistakes. Read the answers below, then try new questions. You need {percent}% to pass.",
                { percent: PASS_PERCENT })
        );

        const review = make("ol", "quiz-review");
        attempt.answers.forEach((item) => {
            const entry = make("li", item.correct ? "right" : "wrong");
            const chosen = make("div", "", item.correct ? "✔ Correct:" : "✘ Your answer:");
            chosen.append(" ", I18n.node(item.chosen));
            entry.append(make("b", "", item.question), chosen);

            if (!item.correct) {
                const right = make("div", "", "Right answer:");
                right.append(" ", I18n.node(item.correctAnswer));
                entry.append(right);
            }
            review.append(entry);
        });

        box.replaceChildren(make("h2", "", "Your result"), result, review);

        if (!saved) {
            box.append(make("p", "rule warning", "This result could not be saved in the database."));
        }

        box.append(makeButton(
            attempt.passed ? "Practise with other questions" : "Try again with new questions",
            attempt.passed ? "action" : "action primary",
            () => startAttempt(lesson, box)
        ));

        if (attempt.passed) markSidebar(lesson, true);

        box.scrollIntoView({ block: "start" });
        result.focus({ preventScroll: true });
    }

    /** Called after login: add a quiz card under every lesson. */
    async function init(loggedInUsername) {
        username = loggedInUsername;
        await Database.saveQuestions(QUESTION_BANK);

        await Promise.all(LESSONS.map((lesson) => {
            const section = document.getElementById(lesson);
            const box = make("div", "card quiz");
            section.append(box);
            return showIntro(lesson, box);
        }));
    }

    return { init };
})();
