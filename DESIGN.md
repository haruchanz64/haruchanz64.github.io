# DESIGN.md: Haru (@haruchanz64) Portfolio

## Design Read

Reading this as: Precision editorial minimalist showcase for Haru's open-source Unity C# tools and systems work, in a calm single-column reading flow, dial ENERGY 1 / RHYTHM 2 / MOTION 1.

## Dials

- **Dial:** `ENERGY 1 / RHYTHM 2 / MOTION 1`
- **ENERGY 1 (Calm):** Quiet, authoritative presence built for busy studio leads. Instant first paint with zero visual noise, boxes, modals, or artificial loading gates.
- **RHYTHM 2 (Consistent with Intentional Breaks):** Unified `780px` single-column editorial reading measure with distinct internal structures per section (compact hero header, hairline-divided project links, compact specification list, chronological experience ledger, left-aligned prose narrative, flat 3-field contact form).
- **MOTION 1 (Hover & Focus States Only):** Crisp `150ms` color and border state transitions with full `prefers-reduced-motion` support. No scroll-reveal animations, scroll progress bars, or looping motion.

## Identity & Motif

- **Visual World:** Precision Editorial Minimalism. Inspired by clean technical monographs and engineering documentation.
- **Identity Motif:** Narrow `780px` single-column typography with crisp `1px` hairline dividers, tabular `IBM Plex Mono` metadata readouts, generous whitespace, and restrained `4px` / `6px` technical corners.
- **Signature Differentiator:** Scannable open-source Unity C# tool index linking straight to GitHub repositories, paired with a streamlined 3-field contact form.

## Palette

2 core neutrals + 1 deliberate accent, shipped as a fixed **Dark Pandemonium** theme inspired by **Femme Soule** (*Drunken Goddess Reflux* — gothic obsidian-plum canvas with rose-pink accent, verified for WCAG AA contrast across all surfaces).

- `--bg-primary`: `#141016` (deep obsidian-plum canvas)
- `--bg-secondary`: `#1c1620` (subtle hover/input surface)
- `--bg-tertiary`: `#251d2a` (subtle neutral highlight surface, used sparingly)
- `--text-primary`: `#f7f4f6` (warm off-white ink, ~17.2:1 on `--bg-primary`)
- `--text-secondary`: `#cdc3d1` (body copy, ~11.1:1 on `--bg-primary`)
- `--text-muted`: `#9c8ea3` (neutral metadata, ~6.1:1 on `--bg-primary`, ~5.3:1 on `--bg-tertiary`)
- `--border-color`: `#352a3b` (1px structural hairline)
- `--accent-primary`: `#eb5e9a` (Femme Soule rose-pink, ~5.9:1 on `--bg-primary`, ~5.6:1 on `--bg-secondary`, reserved strictly for the primary CTA, focus outlines, active states, and validation feedback)
- `--accent-fg`: `#141016` (dark obsidian-plum foreground on accent fills, ~5.9:1 on `--accent-primary`)

## Typography

Two-family technical-editorial pairing chosen for clarity and low payload:

- **Body & Display (`--font-main`, `--font-display`):** `Figtree` (400/500/600/700, tight `-0.025em` to `-0.03em` tracking on headings). Left-aligned body copy with `text-wrap: pretty` and balanced headings.
- **Metadata / Values (`--font-mono`):** `IBM Plex Mono` (400/500/600, `tabular-nums`). Used specifically for numeric readouts, dates, navigation links, and metadata labels.

## Structural & Section Rhythm Map

1. **Top Navigation Bar:** Compact matte `1px`-bordered header (`max-w-[780px]`) with plain-text brand mark (`Haru`), 5 section links (`Projects`, `Skills`, `Experience`, `About`, `Contact`), and a mobile drawer trigger. No scroll-progress bar or backdrop blur.
2. **Hero (`#hero`):** Single-column editorial opening: compact portrait + full name (`Aron Jake S. Radam`) + plain `@haruchanz64` handle + location, concise `Gameplay & Tools Programmer.` headline, value summary, and restrained CTAs (`Browse Unity Tools`, `GitHub ↗`, `Say hi`).
3. **Projects (`#projects`):** Clean section header with inline GitHub link and tool count readout, and a boxless hairline-divided list of open-source Unity C# tools (plain middot-separated topics, release date, and `GitHub ↗` cue). Every row is a direct external link to its GitHub repository.
4. **Skills (`#skills`):** Compact 4-row specification list (`Languages`, `Frameworks & Engines`, `Systems & Architecture`, `Tools & Workflows`) with plain comma-separated values directly on the canvas (zero pill boxes).
5. **Experience & Education (`#experience` + `#education`):** Single-column factual chronological ledger unifying work experience and the BS EMC degree entry (with a direct link to the Capstone Case Study PDF).
6. **About (`#about`):** Single-column left-aligned prose narrative incorporating the `@haruchanz64` handle origin.
7. **Contact (`#contact`):** Casual intro, simple 3-field message form (`Name`, `Email`, `Message` with honeypot, Turnstile, and Cloudflare Worker delivery), followed by the icon-free social link directory.

## Decision Log

- **Why a `780px` single-column editorial layout?** Eliminates grid chrome and lets typography, projects, and experience read effortlessly from top to bottom.
- **Why fixed Dark Pandemonium without a theme toggle?** Matches the Femme Soule avatar with obsidian-plum neutrals and one rose-pink accent while avoiding unused light-theme CSS.
- **Why 2 Google Fonts (`Figtree` + `IBM Plex Mono`)?** Dropping `Jost` cuts font payload while keeping headings, body copy, and tabular metadata cohesive.
- **Why direct links instead of modals?** Removing the project breakdown modal, PDF viewer modal, and handle-origin modal eliminates unnecessary JS/CSS and lets browsers handle repos and PDFs natively.
- **Why left-aligned body text?** Avoids uneven word spacing ("rivers") on narrow viewports.
- **Why remove i18n, custom service-worker caching, and client-side spam scoring?** Keeps the site lean English-only static HTML backed by HTTP caching and Turnstile/Worker verification.
