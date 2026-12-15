# Security Policy

## Supported scope

Security reports are welcome for the current version of Aren Academy TestMaker in this repository.

## Reporting a vulnerability

Please do not publish an unpatched vulnerability, exploit steps, private files, student data, or personal information in a public issue.

Use GitHub's **Report a vulnerability** option in the repository's Security tab when private vulnerability reporting is available. If that option is unavailable, contact the maintainer privately through the contact method listed on the maintainer's public GitHub profile. Include:

- A short description of the issue and its potential impact.
- The affected file or feature.
- Reproduction steps that do not expose real user data.
- Any suggested mitigation, if known.

Please allow time for the maintainer to investigate before disclosing an unpatched issue publicly.

## Data handling notes

The current application is a static browser application. It does not provide user accounts, a server-side database, or an application API. PDF and image files are processed in the browser, and saved drafts use the browser's local storage.

This design reduces server-side exposure but does not make a shared or compromised device safe. Users should avoid retaining sensitive student information on shared devices and should clear local drafts when appropriate.

The project bundles third-party browser libraries. Their license texts are included alongside the vendor files.
