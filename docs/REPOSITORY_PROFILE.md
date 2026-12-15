# GitHub Repository Profile

Use the following values in the repository's About panel.

## Description

Browser-based exam builder for teachers: crop PDF/image questions, arrange tests, add answer keys and export print-ready PDFs.

## Website

https://gokhankey.github.io/test-olusturucu/

## Topics

- education
- teacher-tools
- exam-generator
- assessment
- pdf
- pdf-tools
- exam-preparation
- javascript
- progressive-web-app
- open-source
- classroom-tools

## Set the About panel from GitHub

Open the repository, find About on the right side, and select its gear icon. Enter the description and website above, add the topics, and save.

Alternatively, with GitHub CLI installed and authenticated (run gh auth login first), execute this in PowerShell:

~~~powershell
gh repo edit gokhankey/test-olusturucu --description "Browser-based exam builder for teachers: crop PDF/image questions, arrange tests, add answer keys and export print-ready PDFs." --homepage "https://gokhankey.github.io/test-olusturucu/" --add-topic education --add-topic teacher-tools --add-topic exam-generator --add-topic assessment --add-topic pdf --add-topic pdf-tools --add-topic exam-preparation --add-topic javascript --add-topic progressive-web-app --add-topic open-source --add-topic classroom-tools
~~~

These metadata fields are separate from repository files. Updating the README or adding a LICENSE does not automatically set the About panel.

## Screenshots

The CI workflow captures genuine desktop and mobile screenshots from the running application and commits them to docs/screenshots/ after a successful push to main.
