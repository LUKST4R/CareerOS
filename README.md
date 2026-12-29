# CareerOS

CareerOS is a Romanian and English workspace for computer science students. It includes a credit-weighted grade calculator, visual practice exams, a project portfolio and a CV editor.

## Try it locally

Install Node.js 24 and npm. From the project folder run

```sh
npm ci
npm run dev
```

Open the local address printed by the development server. Guest mode runs without credentials. Guest edits are lost on refresh. The optional demo uses fictional examples.

## Student workflows

* Browse UTCN AC study plans by degree and semester. Practice with original diagrams and worked answers in Romanian. Related courses can share exercises.
* Open UTCN exams and select Grade calculator. Choose a program and year, pick contracted electives and record final grades or estimate them from weighted components. The UTCN performance estimate uses Article 12.8 of the 2026–27 ECTS regulation. It is separate from averages over earned credits.
* Use UTCN exams for single-answer exercises with diagrams. Choose a subject, file or notes, then retry missed questions. The browser selects problem templates from topic keywords in selectable text. It can reuse example arrays, processor speeds and definitions. It does not interpret scanned figures. Unknown subjects need at least two distinct definitions for matching exercises.
* Browse the Romanian job feed by city, employer, technology and experience. Sources include peviitor.ro, DevJob, Hipo, SmartRecruiters, Greenhouse, Microsoft and Amazon. The open job view refreshes on entry and every 30 minutes while visible. Unreachable feeds use the dated copy in public/markets. Coverage depends on source availability and job classifications are approximate. Check each opening on the linked site before applying. LinkedIn search opens separately.
* Inspect GitHub projects using their README, source tree, language data and small code samples. Turn a project summary into a CV entry and export the CV as PDF.
* Review files and generate an editable README from a directory or ZIP. Export a ready-to-open local Git repository or create a new repository directly on GitHub.

## Publishing a project

Choose a folder or archive in **Publish to GitHub**. Check the selected files, edit the suggested README and choose one of the following options.

* **Git ZIP** works offline after the page loads. Extract the archive, choose **File → Add local repository** in GitHub Desktop, select the project folder, and use **Publish repository**. Set visibility in Desktop. The archive has a fresh main branch and an initial commit, without inherited Git remotes, hooks or credentials.
* **Browser upload** works with your normal GitHub login. Download and extract the source ZIP. Create an empty repository on GitHub and upload the extracted files, including README.md. Check visibility and commit the files on GitHub.
* **Empty repository** uploads to a personal repository you have already created without a README, license or .gitignore. Select just that repository in your fine-grained token settings and give Contents read and write access. Match the repository name and visibility exactly. CareerOS checks ownership and rejects repositories with existing branches. It initializes the repository with your README, then adds your project in a second commit.
* **New repository** creates a repository through the GitHub REST API. Your personal fine-grained token needs Repository creation with write access and Contents with read and write access. All repositories covers future and existing repositories. Use the Empty repository option above for narrower access.

Account verification does not check publishing rights. Tokens stay in tab memory for up to 30 minutes and go only to GitHub. Reload or disconnect to clear the token. Revoke it in GitHub settings when finished. If a transfer stops after creation, retry in the same tab with the same account. You can change tokens without clearing your selection. Direct publishing defaults to private and never force-pushes.

Review uploads yourself. The filters for ignored files and sensitive data are best effort. A project can contain up to 499 input files plus README, 8 MiB per file and 20 MiB in total. Generated explanations and commands are suggestions. Imported projects are never executed.

## Development

```sh
npm test
npm run typecheck
npm run build
```

The test suite includes local SQLite, a mock of the GitHub API and Git archive validation. Install Git for the archive tests. No external writes or real access tokens are needed. The asset preparation step builds WebAssembly language parsers, PDF reader assets and a JSCPP worker from locked npm dependencies.

| Directory | Purpose |
| --- | --- |
| app | React pages, styling and server routes |
| src | Student tools, scoring rules, project packaging and GitHub publishing |
| drizzle | Ordered database migrations |
| tests | Regression tests and practice exercise fixtures |
| scripts | Development, build and portable source export tools |
| public | Fonts, icons and fallback job listings |

## Hosting and privacy

The hosted edition uses Vinext, a Cloudflare Worker and D1. For persistent profiles, bind DB, apply the SQL migrations in order and configure a trusted identity gateway that strips incoming identity headers and supplies verified user identity. Never trust raw identity headers on an unprotected server. No production IDs, credentials, private workspaces or database contents ship in this export. The owner-only source download is disabled in portable copies. Use the local guest mode to evaluate the interface.

Third-party fonts and included vendor styles retain their original notices. Other dependencies are governed by their own licenses.
