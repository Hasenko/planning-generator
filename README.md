# Planning generator
A small, static web application for creating and printing a dated planning table. It runs entirely in the browser: there is no backend, database, external dependency, or build step.

## Features
1. Choose a start date and an end date.
2. Fill in the planning table. The seven column titles are entered manually; the date column is generated automatically.
3. Select **Finir** to open a print-friendly view. Use `Ctrl + P` to print it.

## Project structure
```text
.
├── public/
│   ├── assets/
│   │   ├── app.js
│   │   ├── logic.js
│   │   └── style.css
│   ├── _headers
│   └── index.html
├── deploy/
│   └── Caddyfile
├── tests/
│   └── logic.test.js
├── packages.json
└── README.md
```
- `public/index.html`: application markup and the setup, editing, and print views.
- `public/assets/logic.js`: date handling, time parsing, and automatic-fill rules. This file does not access the DOM.
- `public/assets/app.js`: connects the application logic to the page.
- `public/assets/style.css`: screen and print styles.
- `tests/logic.test.js`: unit tests for `logic.js`.
- `deploy/Caddyfile`: optional example configuration for hosting the site with Caddy. Cloudflare Pages does not use this file.

## Behaviour
- The table has eight columns: one date column, four time columns, and three check columns.
- Weekends are highlighted, Mondays are bold, and the fourth column is tinted.
- The small square before each date can be used to colour a row manually.
- Entering a time fills empty cells to its left according to `AUTOFILL_RULES` in `assets/logic.js`. Existing values are not overwritten.
- The number of days is displayed while editing and at the bottom of the date column in the print view.
- The application does not save planning data. Closing or refreshing the tab clears the current planning.

## Run locally
A local HTTP server is required because the application uses JavaScript modules. Opening `index.html` directly with a `file://` URL will not work in browsers that block ES modules in that context.

With Python installed, run this command from the project root:
```bash
python3 -m http.server 8080
```

Then open <http://localhost:8080> in your browser.

## Tests
The tests use Node.js's built-in test runner. No third-party package needs to be installed.
```bash
npm test
```