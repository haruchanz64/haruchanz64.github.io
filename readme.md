# Haru Portfolio

[![Deploy to GitHub Pages](https://github.com/haruchanz64/haruchanz64.github.io/actions/workflows/deploy.yml/badge.svg)](https://github.com/haruchanz64/haruchanz64.github.io/actions/workflows/deploy.yml)
[![CI](https://github.com/haruchanz64/haruchanz64.github.io/actions/workflows/ci.yml/badge.svg)](https://github.com/haruchanz64/haruchanz64.github.io/actions/workflows/ci.yml)
![Node.js](https://img.shields.io/badge/node-%3E%3D18-339933?logo=node.js&logoColor=white)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](license)

Minimalist, single-column dark-mode portfolio for Haru (Aron Jake S. Radam), a software engineer building reliable C# libraries, developer tooling, and cross-platform apps. Built with zero runtime dependencies using vanilla HTML, ES modules, [Tailwind CSS v4](https://tailwindcss.com/), and [Vite](https://vite.dev/).

**Live Demo:** [https://haruchanz64.github.io](https://haruchanz64.github.io)

## Highlights

- **Zero Runtime Dependencies**: Static English-only HTML, native ES modules, and build-time Tailwind CSS v4 (`@tailwindcss/vite`). No frontend framework, no i18n runtime, no custom service-worker cache, and no decorative modals.
- **Automated GitHub Sync**: `scripts/sync-github.mjs` syncs pinned/recent repositories from GitHub GraphQL into `src/data/github-projects.json` (sorted newest-first) during CI/CD deploys.
- **Streamlined Delivery**: Every project row links straight to GitHub, and the capstone case study opens directly in the browser's native PDF viewer.
- **Lean Contact Backend**: A simple 3-field form (`Name`, `Email`, `Message`) submits to a Cloudflare Worker (`worker/contact.js`) backed by [Resend](https://resend.com/), protected by a honeypot field and Cloudflare Turnstile.

## Sections

- **Hero**: Portrait, name, `@haruchanz64` handle, location, concise summary, and primary CTAs.
- **Projects**: Hairline-divided list of open-source projects sorted newest-first with release dates and direct `GitHub ↗` links.
- **Technical Skills**: Compact 4-row specification list covering Languages, Engines & Frameworks, Backend & Databases, and Tools & Workflows.
- **Experience & Education**: Reverse-chronological ledger with auto-calculated role durations (`src/js/ui/experience-duration.js`) and a direct link to the Capstone Case Study PDF.
- **About**: Left-aligned narrative covering background, testing roots, tooling work, teaching, and the `@haruchanz64` handle origin.
- **Contact**: 3-field inquiry form with inline validation, character counter, and Turnstile, followed by a quiet, icon-free social link directory.

## Tech Stack

- **Build Tool**: Vite (`^7.3.1`)
- **Frontend**: HTML5, Tailwind CSS v4 (`@tailwindcss/vite`), Vanilla JavaScript (ES Modules)
- **Linting & Formatting**: Biome
- **Hosting & Backend**: GitHub Pages (`.github/workflows/deploy.yml`) + Cloudflare Worker (`worker/contact.js`) with Resend and Turnstile
- **Fonts**: Google Fonts (`Figtree`, `IBM Plex Mono`)
- **Testing**: Node.js built-in test runner (`node:test`)

Design decisions and palette tokens live in [DESIGN.md](DESIGN.md).

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18+ recommended for native `fetch` and `node:test`)
- npm

### Installation & Development

```bash
npm install
npm run dev
```

### Build & Preview

```bash
npm run build
npm run preview
```

### Syncing GitHub Projects

```bash
npm run sync:github
```

### Testing & Linting

```bash
npm test
npm run lint
npm run format
```

### Local Contact Worker Development

1. Copy `.dev.vars.example` to `.dev.vars` and set `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, and `TURNSTILE_SECRET_KEY`.
2. Start the local worker:

```bash
npx wrangler dev
```

## Deployment

- **CI**: `.github/workflows/ci.yml` runs lint, unit tests, and build on pull requests to `main`.
- **Frontend (GitHub Pages)**: `.github/workflows/deploy.yml` lints, tests, syncs GitHub repositories, builds, and deploys to `https://haruchanz64.github.io` on push to `main`, manual dispatch, and daily at 00:00 UTC. Reads `VITE_TURNSTILE_SITE_KEY` at build time.
- **Contact Endpoint (Cloudflare Worker)**: `worker/contact.js` handles `POST /api/contact` with CORS enabled for `https://haruchanz64.github.io`, `https://haru-portfolio.haruchanz64.workers.dev`, `https://haruchanz64-portfolio.haruchanz64.workers.dev`, and local Vite dev servers.
  - `RESEND_API_KEY` *(Secret)*: Resend API key with Sending access
  - `CONTACT_TO_EMAIL`: Destination email address
  - `CONTACT_FROM_EMAIL`: Optional sender address
  - `TURNSTILE_SECRET_KEY` *(Secret)*: Cloudflare Turnstile verification secret

## Project Structure

```text
├── .github/workflows/
│   ├── ci.yml                        # Lint, test & build on pull requests
│   └── deploy.yml                    # GitHub Pages sync, build & deploy workflow
├── index.html                        # Main entry point
├── 404.html                          # Custom 404 page
├── maintenance.html                  # Standalone maintenance page
├── DESIGN.md                         # Design direction, palette & decision log
├── package.json                      # Project metadata and npm scripts
├── vite.config.js                    # Vite configuration
├── wrangler.jsonc                    # Cloudflare Worker configuration
├── license                           # MIT License
├── public/
│   ├── docs/                         # Capstone case study PDF
│   └── res/                          # Profile photo and favicon
├── scripts/
│   └── sync-github.mjs               # GitHub GraphQL repository sync script
├── src/
│   ├── style.css                     # Tailwind CSS v4 entry point & theme tokens
│   ├── data/
│   │   └── github-projects.json      # Synced GitHub repository data
│   └── js/
│       ├── main.js                   # App entry point (+ one-time SW unregister)
│       ├── core/                     # Shared helpers (dom, http)
│       ├── ui/                       # Navigation drawer, hash scrolling & role duration
│       ├── projects/                 # Direct-link project list rendering
│       └── contact/                  # 3-field contact form & Turnstile integration
├── tests/
│   ├── contact-validation.test.mjs   # Contact form validation tests
│   ├── experience-duration.test.mjs  # Experience duration formatting tests
│   ├── project-sync-and-fetch.test.mjs # Retry & GitHub sync tests
│   └── worker-contact.test.mjs       # Contact Worker tests
└── worker/
    └── contact.js                    # Cloudflare Worker for POST /api/contact
```

## License

This project is licensed under the [MIT License](license).
