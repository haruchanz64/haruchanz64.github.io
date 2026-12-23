# Haru Portfolio

[![Deploy to GitHub Pages](https://github.com/haruchanz64/haruchanz64.github.io/actions/workflows/deploy.yml/badge.svg)](https://github.com/haruchanz64/haruchanz64.github.io/actions/workflows/deploy.yml)
[![CI](https://github.com/haruchanz64/haruchanz64.github.io/actions/workflows/ci.yml/badge.svg)](https://github.com/haruchanz64/haruchanz64.github.io/actions/workflows/ci.yml)
![Node.js](https://img.shields.io/badge/node-%3E%3D18-339933?logo=node.js&logoColor=white)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](license)

Minimalist, single-column dark-mode portfolio website for Haru (Aron Jake S. Radam), a gameplay and tools programmer focused on Unity and C#. The portfolio showcases open-source editor extensions, runtime systems, diagnostics, data workflows, and simulation utilities. Built with vanilla HTML, JavaScript (ES modules), and [Tailwind CSS v4](https://tailwindcss.com/) compiled at build time with [Vite](https://vite.dev/).

**Live Demo:** [https://haruchanz64.github.io](https://haruchanz64.github.io)

## Engineering Highlights

- **Zero-Runtime-Dependency Architecture**: Built with native ES modules, browser APIs, and build-time Tailwind CSS v4 (`@tailwindcss/vite`) backed by CSS custom properties, without a frontend JS framework or runtime dependencies.
- **Automated Project Sync & Fallback Pipeline**: Syncs repository metadata from GitHub into `src/data/github-projects.json` (`scripts/sync-github.mjs`) so the tools index stays up to date and loads cleanly even when API calls are rate-limited.
- **Layered Spam & Bot Protection**: Combines honeypot fields, interaction-timing checks, cooldown rate limiting, content-scoring heuristics (`src/js/contact/spam-detector.js`), and Cloudflare Turnstile verification in the Worker before an email is sent.
- **Tested Multi-Language Support (i18n)**: Supports `en_us` and `fil_ph` with lazy-loaded locale dictionaries, `localStorage` caching, and automated key-parity tests (`tests/i18n.test.mjs`).
- **Offline Asset Caching**: Uses a Service Worker (`public/sw.js`) alongside `localStorage` data-URL hydration (`src/js/core/cache.js`) for fast repeat loads.

## Features

- **Portfolio Sections**: Hero, Unity/C# Tools Index, Skills, Experience & Education, About, and Contact.
- **Minimalist Editorial Hero**: Centered Femme Soule avatar, full name, `@haruchanz64` origin modal trigger, location, role summary, and direct CTAs (`Browse Unity Tools`, `Say hi`).
- **Multi-Language Support (i18n)**: Supports English (`en_us`) and Filipino (`fil_ph`) via `src/js/core/i18n.js` and `src/locales/`, with browser language detection and `?locale=` / `?lang=` query parameter support.
- **Dynamic Tools Feed & Breakdown Modals**: Hairline-divided index of open-source Unity/C# tool repositories from `haruchanz64` (`src/js/projects/github.js`, shared config in `src/js/projects/github-config.js`) with inline category filters, live repository count, cached GitHub API fetching, and build-time fallback data in `src/data/github-projects.json` (`scripts/sync-github.mjs`). Each row opens a technical breakdown `<dialog>` modal backed by curated details (`src/js/projects/project-details.js`, `src/js/projects/project-modal.js`).
- **Skills Specification List**: Compact 4-row list covering Languages, Frameworks & Engines, Systems & Architecture, and Tools & Workflows.
- **Experience & Education**: Single-column chronological ledger combining work history and the BS EMC degree entry, including a Capstone Case Study PDF preview modal.
- **Standalone Maintenance Page**: `maintenance.html` is a separate static page and no longer shares markup or runtime mode switches with `index.html`.
- **Contact Form**: Simple 3-field form (`Name`, `Email`, `Message`) submitting to a Cloudflare Worker (`worker/contact.js`) backed by [Resend](https://resend.com/), with a honeypot field, character counter, Turnstile verification, and client-side spam/timing detection (`src/js/contact/contact.js`, `src/js/contact/spam-detector.js`). Followed by a quiet, icon-free social directory listing Discord, GitHub, and LinkedIn first.
- **Interactive UI**: Fixed Dark Pandemonium theme (inspired by Femme Soule), URL hash synchronization, native `<dialog>` modals (project breakdowns, Capstone Case Study PDF preview, `@haruchanz64` origin), and a mobile navigation drawer (`src/js/ui/`).

## Tech Stack

- **Build Tool**: Vite (`^7.3.1`)
- **Frontend**: HTML5, Tailwind CSS v4 (`@tailwindcss/vite`), Vanilla JavaScript (ES Modules)
- **Linting & Formatting**: Biome (JavaScript, JSON, and Tailwind v4 CSS)
- **Hosting & Backend**: GitHub Pages (`.github/workflows/deploy.yml`) + Cloudflare Worker (`worker/contact.js`) with Resend and Turnstile
- **Fonts**: Google Fonts (`Jost`, `Figtree`, `IBM Plex Mono`)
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
├── maintenance.html                  # Standalone scheduled maintenance page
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
│       ├── ui/                       # UI behaviors (nav, modals, PDF preview, hash manager, duration)
│       ├── projects/                 # GitHub & itch.io project feeds, details, and modal rendering
│       └── contact/                  # Contact form handler & spam detector
├── tests/
│   ├── cache.test.mjs                # Unit tests for caching and asset hydration
│   ├── contact-validation.test.mjs   # Unit tests for contact form validation
│   ├── experience-duration.test.mjs  # Unit tests for experience duration formatting
│   ├── i18n.test.mjs                 # Unit tests for localization and key parity
│   ├── project-details.test.mjs      # Unit tests for project breakdown metadata
│   ├── project-sync-and-fetch.test.mjs # Unit tests for project sync and fetch fallbacks
│   ├── spam-detector.test.mjs        # Unit tests for contact form spam detection
│   └── worker-contact.test.mjs       # Unit tests for the contact Worker
└── worker/
    └── contact.js                    # Cloudflare Worker for POST /api/contact
```

## License

This project is licensed under the [MIT License](license).
