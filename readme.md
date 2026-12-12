# Haru Portfolio

[![Deploy to GitHub Pages](https://github.com/haruchanz64/haruchanz64.github.io/actions/workflows/deploy.yml/badge.svg)](https://github.com/haruchanz64/haruchanz64.github.io/actions/workflows/deploy.yml)
[![CI](https://github.com/haruchanz64/haruchanz64.github.io/actions/workflows/ci.yml/badge.svg)](https://github.com/haruchanz64/haruchanz64.github.io/actions/workflows/ci.yml)
![Node.js](https://img.shields.io/badge/node-%3E%3D18-339933?logo=node.js&logoColor=white)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](license)

Personal portfolio website for Haru (Aron Jake S. Radam), a Software Engineer focused on gameplay systems and Unity/C# tools programming. The portfolio highlights reusable editor extensions, runtime systems, diagnostics, data workflows, and simulation utilities built as open-source packages. PicStar is included as secondary contract work. The site uses vanilla HTML, JavaScript (ES modules), and [Tailwind CSS v4](https://tailwindcss.com/) compiled at build time with [Vite](https://vite.dev/).

**Live Demo:** [https://haruchanz64.github.io](https://haruchanz64.github.io)

## Engineering Highlights

- **Zero-Runtime-Dependency Architecture**: Built with native ES modules, browser APIs, and build-time Tailwind CSS v4 (`@tailwindcss/vite`) backed by CSS custom properties, without a frontend JS framework or runtime dependencies.
- **Client-Side ATS PDF Engine**: Generates a valid, paginated PDF 1.4 resume directly in the browser (`src/js/resume/pdf-builder.js`) with WinAnsi character encoding, Helvetica width tables, and multi-line bullet layout, without a third-party PDF library.
- **Layered Spam & Bot Protection**: Combines honeypot fields, interaction-timing checks, cooldown rate limiting, content-scoring heuristics (`src/js/contact/spam-detector.js`), and Cloudflare Turnstile verification in the Worker before an email is sent.
- **Tested Multi-Language Support (i18n)**: Supports `en_us` and `fil_ph` with lazy-loaded locale dictionaries, `localStorage` caching, and automated key-parity tests (`tests/i18n.test.mjs`).
- **Offline Asset Caching**: Uses a Service Worker (`public/sw.js`) alongside `localStorage` data-URL hydration (`src/js/core/cache.js`) for fast repeat loads.

## Features

- **Portfolio Sections**: Gameplay and tools programming profile, tools-first project showcase, Skills, Experience and Education, About, and Contact.
- **Profile Inspector**: The hero card mimics Unity's Inspector with collapsible `Profile (Script)` and `Availability (Script)` components. `src/js/ui/inspector.js` holds the hero at its expanded height so collapsing a component never shifts the layout.
- **Multi-Language Support (i18n)**: Supports English (`en_us`) and Filipino (`fil_ph`) via `src/js/core/i18n.js` and `src/locales/`, with browser language detection and `?locale=` / `?lang=` query parameter support.
- **ATS Resume Generator**: The Contact section builds ATS-friendly Mobile Developer and Gameplay & Tools Developer PDFs in the browser (`src/js/resume/resume.js`, `src/js/resume/pdf-builder.js`, `src/js/resume/resume-guard.js`). The tools-focused version includes selected open-source packages; both profiles are previewable and downloadable with print and zoom controls.
- **Dynamic Tools Feed & Breakdown Modals**: Shows the latest open-source Unity/C# tool repositories from `haruchanz64` (`src/js/projects/github.js`, shared config in `src/js/projects/github-config.js`) with local caching and build-time synced fallback data in `src/data/github-projects.json` (`scripts/sync-github.mjs`). Each item opens a breakdown modal backed by curated, sync-safe details (`src/js/projects/project-details.js`, `src/js/projects/project-modal.js`).
- **Secondary Contract Work**: PicStar is presented as an additional contract engagement beneath the tools showcase.
- **Skills Matrix**: Frameworks and Engines, Languages, Tools and Workflows, and Systems and Architecture are organized in interactive categories; the resume generator reads this section.
- **Standalone Maintenance Page**: `maintenance.html` is a separate static page and no longer shares markup or runtime mode switches with `index.html`.
- **Contact Form**: Submits to a Cloudflare Worker (`worker/contact.js`) backed by [Resend](https://resend.com/), with a honeypot field, custom subject selector, character counter, Turnstile, and client-side spam/timing detection (`src/js/contact/contact.js`, `src/js/contact/spam-detector.js`). Social links are listed alphabetically, with Discord, GitHub, and LinkedIn first.
- **Interactive UI**: Light theme, intersection-observer reveal tracking, URL hash synchronization, project breakdown and case study PDF modals, an `@haruchanz64` origin modal, and a mobile navigation drawer (`src/js/ui/`).

## Tech Stack

- **Build Tool**: Vite (`^7.3.1`)
- **Frontend**: HTML5, Tailwind CSS v4 (`@tailwindcss/vite`), Vanilla JavaScript (ES Modules)
- **Linting & Formatting**: Biome (JavaScript, JSON, and Tailwind v4 CSS)
- **Hosting & Backend**: GitHub Pages (`.github/workflows/deploy.yml`) + Cloudflare Worker (`worker/contact.js`) with Resend and Turnstile
- **Fonts**: Google Fonts (`Archivo`, `IBM Plex Sans`, `IBM Plex Mono`)
- **Testing**: Node.js built-in test runner (`node:test`)

Design direction, palette, and decision log live in [DESIGN.md](DESIGN.md).

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18+ recommended for native `fetch` and `node:test` support)
- npm

### Installation

```bash
npm install
```

### Development

Start the local Vite development server:

```bash
npm run dev
```

### Build & Preview

Build the production bundle to `dist/`:

```bash
npm run build
```

Preview the production build locally:

```bash
npm run preview
```

### Syncing Project Feeds

Update `src/data/github-projects.json` with the latest repository metadata from GitHub:

```bash
npm run sync:github
```

Update `src/data/itch-projects.json` with the latest metadata from itch.io:

```bash
npm run sync:itch
```

### Running Tests & Linting

Run the unit tests (using Node's built-in test runner):

```bash
npm test
```

Run Biome lint and formatting checks:

```bash
npm run lint
```

Auto-format supported files:

```bash
npm run format
```

### Local Contact Worker Development

To test `worker/contact.js` locally with Wrangler:

1. Copy `.dev.vars.example` to `.dev.vars` and set `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, and `TURNSTILE_SECRET_KEY`.
2. Start the local worker:

```bash
npx wrangler dev
```

## Deployment

- **CI**: `.github/workflows/ci.yml` runs lint, tests, and a build on pull requests to `main`.
- **Frontend (GitHub Pages)**: `.github/workflows/deploy.yml` lints, tests, syncs GitHub and itch.io projects, builds, and deploys to `https://haruchanz64.github.io` on push to `main`, on manual dispatch, and daily at 00:00 UTC. The build reads the `VITE_TURNSTILE_SITE_KEY` repository variable.
- **Contact Endpoint (Cloudflare Worker)**: `worker/contact.js` handles `POST /api/contact` with CORS enabled for `https://haruchanz64.github.io`, `https://haru-portfolio.haruchanz64.workers.dev`, and local Vite dev servers. The worker uses the following runtime variables/secrets:
  - `RESEND_API_KEY` *(Secret)*: Resend API key with Sending access
  - `CONTACT_TO_EMAIL`: Destination email address for contact submissions
  - `CONTACT_FROM_EMAIL`: Optional sender address for outgoing mail
  - `TURNSTILE_SECRET_KEY` *(Secret)*: Cloudflare Turnstile secret used to verify submissions

## Project Structure

```text
├── .github/
│   └── workflows/
│       ├── ci.yml                    # Lint, test & build on pull requests
│       └── deploy.yml                # GitHub Pages sync, build & deploy workflow
├── index.html                        # Main HTML entry point
├── 404.html                          # Custom 404 page
├── DESIGN.md                         # Design direction, dials, palette & decision log
├── package.json                      # Project metadata and npm scripts
├── vite.config.js                    # Vite configuration
├── wrangler.jsonc                    # Cloudflare Worker configuration
├── license                           # MIT License
├── public/
│   ├── sw.js                         # Service Worker for offline asset caching
│   ├── docs/                         # Capstone case study PDF
│   └── res/                          # Profile photo, favicon & itch.io images
├── scripts/
│   ├── sync-github.mjs               # Script to sync GitHub repositories
│   └── sync-itch.mjs                 # Script to sync itch.io project metadata
├── src/
│   ├── style.css                     # Tailwind CSS v4 entry point, theme tokens & base overrides
│   ├── data/
│   │   ├── github-projects.json      # Synced GitHub repository fallback metadata
│   │   └── itch-projects.json        # Synced itch.io game metadata
│   ├── locales/                      # i18n translation files (en_us, fil_ph)
│   └── js/
│       ├── main.js                   # Application entry point
│       ├── core/                     # Shared utilities (cache, dom, http, i18n, text)
│       ├── ui/                       # UI behaviors (nav, inspector, observer, modals, hash manager, etc.)
│       ├── projects/                 # GitHub & itch.io project feeds, details, and modal rendering
│       ├── contact/                  # Contact form handler & spam detector
│       └── resume/                   # ATS resume extraction, guard & PDF builder
├── tests/
│   ├── cache.test.mjs                # Unit tests for caching and asset hydration
│   ├── contact-validation.test.mjs   # Unit tests for contact form validation
│   ├── experience-duration.test.mjs  # Unit tests for experience duration formatting
│   ├── i18n.test.mjs                 # Unit tests for localization and key parity
│   ├── project-details.test.mjs      # Unit tests for project breakdown metadata
│   ├── project-sync-and-fetch.test.mjs # Unit tests for project sync and fetch fallbacks
│   ├── resume.test.mjs               # Unit tests for ATS resume generation
│   ├── spam-detector.test.mjs        # Unit tests for contact form spam detection
│   └── worker-contact.test.mjs       # Unit tests for the contact Worker
└── worker/
    └── contact.js                    # Cloudflare Worker for POST /api/contact
```

## License

This project is licensed under the [MIT License](license).
