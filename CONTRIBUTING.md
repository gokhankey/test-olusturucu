# Contributing to Aren Academy TestMaker

Thank you for considering a contribution.

## Before making a change

1. Search existing issues to avoid duplicate reports.
2. For a large change, open an issue first and describe the problem and proposed approach.
3. Keep changes focused. Avoid unrelated formatting or generated-file changes.
4. Never commit student records, personal information, private exam papers, access tokens, or other confidential material.

## Run the app locally

The application is static and does not require a build step or package installation.

~~~bash
python -m http.server 4173
~~~

Open http://localhost:4173/ in a browser.

## Run checks

Static checks:

~~~bash
python tests/smoke_check.py
node --check outputs/soru-sinav-atolyesi/app.js
node --check tests/browser/verification.js
~~~

Run the automated Chromium regression suite:

~~~bash
npm install --no-save --no-package-lock playwright@1.66.0
npx playwright install chromium
node tests/browser/run.mjs
~~~

The runner starts a local server and executes the existing browser regression page in Chromium. A successful run ends with **ALL CHECKS PASSED**.

You can also inspect the browser test page manually by starting the static server and opening http://localhost:4173/tests/browser/verification.html. Press **Run regression checks**.

The browser suite exercises PDF and image cropping, crop editing, question ordering, page layout, watermarks, and PDF export. Include the browser and operating system you used when reporting a browser-specific problem.

## Pull request expectations

- Explain the user problem and the change.
- Describe any visible behavior changes.
- List the checks you ran and their results.
- Include screenshots only when they are useful and contain no personal or student data.
- Update README or test instructions when behavior or setup changes.
- Preserve the local-first design unless a backend or external service is explicitly proposed and documented.
- Keep bundled third-party libraries and their license texts in sync when updating dependencies.

## Project structure

- Application: outputs/soru-sinav-atolyesi/
- Browser regression suite: tests/browser/
- Browser test runner: tests/browser/run.mjs
- Static packaging checks: tests/smoke_check.py
- GitHub Actions: .github/workflows/

By contributing, you agree that your contribution may be included in this public repository. A project-wide license has not yet been selected; do not assume that the repository's public visibility grants reuse rights.
