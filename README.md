# Digital Literacy Guide

## Run the website
1. Extract/open this folder in VS Code.
<<<<<<< HEAD
2. Keep all the files and `images/` in their current relative locations.
3. Open `index.html` in Chrome or Edge, or use the VS Code Live Server extension.
4. Choose "Create an account", then log in.

## Login, database and quizzes
- The database is IndexedDB, built into the browser. Nothing needs to be installed.
- Tables: `users` (salted password hash), `questions` (question bank), `attempts` (every quiz try).
- To view it: press F12 > Application > IndexedDB > `digitalLiteracyDB`.
- Each lesson ends with a 5-question quiz. Below 60% shows "Please try again" and asks
  different questions, until the learner passes.
- Add or edit questions in `questions.js`.

Limits: the data stays in one browser on one computer, and the login is checked in the
browser, so it is not server-grade security. Opening the site a different way (file vs.
Live Server) or in another browser starts with an empty database.

## Languages
Use the 🌐 dropdown at the top: English, Kannada, Telugu, Tamil, Malayalam. The choice is saved
in the learner's account. Translations are in the `translations-*.js` files, one row per sentence:
`[English, Kannada, Telugu, Tamil, Malayalam]`. If you change English text on a page or in
`questions.js`, change the same English text in its row too, or it will show in English.
The translations were machine-written: ask a native speaker to check them before real use.
Pictures (screenshots) are not translated.

## Profile
The 👤 button shows the chosen language, how many modules are finished (quiz passed) and how many
attempts it took to pass each one.
=======
2. Keep `index.html`, `css/`, `js/`, and `images/` in their current relative locations.
3. Open `index.html` in a browser, or use the VS Code Live Server extension.
>>>>>>> 126e9a5031ac4699910b16a6c13f1546643a1b81

## Project structure
```text
digital-literacy-guide/
├── index.html
<<<<<<< HEAD
├── style.css
├── app.js          lesson navigation
├── db.js           database
├── auth.js         login and sign-up
├── quiz.js         quizzes and retry loop
├── questions.js    question bank
├── profile.js      profile page
├── i18n.js         language switching
├── translations-ui.js, translations-home.js,
│   translations-lessons.js, translations-quiz.js
=======
├── css/
│   └── style.css
├── js/
│   └── app.js
>>>>>>> 126e9a5031ac4699910b16a6c13f1546643a1b81
└── images/
    ├── digital-literacy-welcome.png
    ├── gpay-install.png
    ├── gpay-mobile-number.png
    ├── gpay-otp.png
    ├── gpay-bank-selection.png
    ├── gpay-upi-pin.png
    ├── gpay-home-screen.png
    ├── gpay-payment-details.png
    ├── gpay-payment-success.png
    ├── gpay-check-balance.png
    └── cyber-fraud-warning.png
```

The instructional screenshots are illustrative examples. Do not enter real OTPs, UPI PINs, or bank details into a practice demonstration.
