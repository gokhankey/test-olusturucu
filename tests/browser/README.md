# Browser Regression Checks

These checks exercise the application in a real browser. They are separate from the lightweight static checks that run in GitHub Actions.

## Run locally

Start a static server from the repository root:

~~~bash
python -m http.server 4173
~~~

Open:

~~~text
http://localhost:4173/tests/browser/verification.html
~~~

Press **Run regression checks**. A successful run ends with **ALL CHECKS PASSED**. If a check fails, the page displays the checks completed before the failure and the error stack.

## Coverage

The suite uses an isolated iframe and synthetic PNG/PDF fixtures. It checks:

- Local PDF and rendering dependencies and application branding.
- Exam mode and advanced-settings state transitions.
- Image and PDF source loading, crop coordinate mapping, crop editing, and eraser behavior.
- Question upload, answer selection, numbering, ordering, and section boundaries.
- Page dimensions, columns, pagination, per-question spacing, and footer overlap.
- Text and image watermarks, booklet ordering, and PDF export.
- PDF page count, page dimensions, and rendered page content.

The fixtures contain no user data. The suite does not require an account or an external service.

## Notes

The test page expects the repository root to be served at the web server root because the application iframe uses an absolute /outputs/... path. Do not open the HTML file directly with a file:// URL.
