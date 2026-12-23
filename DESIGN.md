# DESIGN.md: Haru (@haruchanz64) Portfolio

## Design Read

Reading this as: Precision editorial minimalist showcase for Haru's open-source Unity C# tools and systems work, in a calm single-column reading flow, dial ENERGY 1 / RHYTHM 2 / MOTION 1.

## Dials

- **Dial:** `ENERGY 1 / RHYTHM 2 / MOTION 1`
- **ENERGY 1 (Calm):** Quiet, authoritative presence built for busy studio leads. Instant first paint with zero visual noise, boxes, or artificial loading gates.
- **RHYTHM 2 (Consistent with Intentional Breaks):** Unified `780px` single-column editorial reading measure with distinct internal structures per section (inline hero metadata strip, scannable project index rows, compact definition-list skills, chronological experience ledger, prose narrative, flat contact form).
- **MOTION 1 (Hover & Focus States Only):** Crisp `150ms` color and border state transitions and native `<dialog>` top-layer transitions, with full `prefers-reduced-motion` support. No scroll-reveal slide-up animations, scroll progress bars, or looping motion.

## Identity & Motif

- **Visual World:** Precision Editorial Minimalism. Inspired by clean technical monographs and engineering documentation.
- **Identity Motif:** Narrow `780px` single-column typography with crisp `1px` hairline dividers, tabular `IBM Plex Mono` metadata readouts, generous whitespace, and restrained `4px` / `6px` technical corners.
- **Signature Differentiator:** Scannable open-source Unity C# tool index with rich technical breakdown dialogs, paired with a client-side ATS PDF CV generator and streamlined inquiry composer.

## Palette (R-29, R-21, R-25)

2 core neutrals + 1 deliberate accent, shipped as a fixed **Dark Pandemonium** theme inspired by **Femme Soule** (*Drunken Goddess Reflux* — gothic obsidian-plum canvas with rose-pink hair accent, verified for WCAG AA contrast across all surfaces).

### Dark Mode (Active)
- `--bg-primary`: `#141016` (deep obsidian-plum canvas)
- `--bg-secondary`: `#1c1620` (modal and subtle hover/input surface)
- `--bg-tertiary`: `#251d2a` (subtle neutral highlight surface, used sparingly)
- `--text-primary`: `#f7f4f6` (warm off-white ink, ~17.2:1 on `--bg-primary`)
- `--text-secondary`: `#cdc3d1` (body copy, ~11.1:1 on `--bg-primary`)
- `--text-muted`: `#9c8ea3` (neutral metadata, ~6.1:1 on `--bg-primary`, ~5.3:1 on `--bg-tertiary`)
- `--border-color`: `#352a3b` (1px structural hairline)
- `--accent-primary`: `#eb5e9a` (Femme Soule rose-pink, ~5.9:1 on `--bg-primary`, ~5.6:1 on `--bg-secondary`, reserved strictly for the primary CTA, focus outlines, active states, and validation feedback)
- `--accent-fg`: `#141016` (dark obsidian-plum foreground on accent fills, ~5.9:1 on `--accent-primary`)

### Light Mode Fallback (`.light-theme`)
- `--bg-primary`: `#f7f4f6` / `--bg-secondary`: `#ffffff` / `--bg-tertiary`: `#eee8ed`
- `--text-primary`: `#18121a` / `--text-secondary`: `#392e3d` / `--text-muted`: `#615266`
- `--border-color`: `#ded5df`
- `--accent-primary`: `#ad225c` / `--accent-fg`: `#ffffff`

## Typography (R-06)

Technical-editorial pairing chosen for clean architectural clarity and readability:

- **Display (`--font-display`):** `Jost` (600/700/800, tight `-0.025em` to `-0.03em` tracking). Geometric sans suited for crisp headings and clean scale.
- **Body (`--font-main`):** `Figtree` (300/400/500/600/700). Clean geometric-grotesque sans engineered for effortless legibility in engineering copy.
- **Metadata / Values (`--font-mono`):** `IBM Plex Mono` (400/500/600, `tabular-nums`). Used specifically for numeric readouts, dates, filters, and metadata labels.

## Structural & Section Rhythm Map (R-05, R-14, C-3)

1. **Top Navigation Bar:** Compact matte `1px`-bordered header (`max-w-[780px]`) with plain-text brand mark (`Haru`), 5 section links (`Projects`, `Skills`, `Experience`, `About`, `Contact`), and a mobile drawer trigger. No scroll-progress bar or backdrop blur.
2. **Hero (`#hero`):** Single-column editorial opening: compact portrait + full name (`Aron Jake S. Radam`) + `@haruchanz64` origin modal trigger + location, concise `Gameplay & Tools Programmer.` headline, value summary, quiet inline metadata strip (`Core Stack`, `Open Source`), and restrained CTAs (`Browse Unity Tools`, `Say hi`).
3. **Projects (`#projects`):** Clean section header with inline GitHub link and count readout, lightweight inline category filter buttons, and a boxless hairline-divided index of open-source Unity C# tools (plain middot-separated metadata, no bordered tag pills). Every row opens its technical breakdown modal.
4. **Skills (`#skills`):** Compact 4-row specification list (`Languages`, `Frameworks & Engines`, `Systems & Architecture`, `Tools & Workflows`) with plain comma-separated values directly on the canvas (zero pill boxes).
5. **Experience & Education (`#experience` + `#education`):** Single-column factual chronological ledger unifying work experience and the BS EMC degree entry (with Capstone Case Study PDF button).
6. **About (`#about`):** Single-column `65ch` prose narrative.
7. **Contact (`#contact`):** Casual "Say hi" intro, simple 3-field message form (`Name`, `Email`, `Message` with Turnstile and Cloudflare Worker delivery), followed by a quiet icon-free social link directory.

## One-Line Decision Log (R-31)

- **Why a `780px` single-column editorial layout?** Eliminates 12-column chrome and lets typography, projects, and experience read effortlessly from top to bottom (`R-05`, `C-3`).
- **Why adopt the Dark Pandemonium Femme Soule palette?** Matches the Femme Soule (*Drunken Goddess Reflux*) avatar with obsidian-plum neutrals and a restrained rose-pink accent (`#eb5e9a`) paired with dark accent text (`#141016`) so every surface passes WCAG AA contrast (`R-21`, `R-25`, `R-29`).
- **Why replace the Hero Unity Inspector with an inline metadata strip?** Cuts nested accordions and visual boxes while keeping identity, stack, shipped work, and target roles scannable at a glance (`C-3`, `R-14`).
- **Why remove bordered pills in Skills and Projects?** Plain comma- and middot-separated lists scan faster and eliminate visual clutter (`R-09`, `R-11`).
- **Why flatten the Contact Inquiry Composer?** Removes workbench tab-bar decoration while keeping every form field, contextual select, and spam guard fully functional (`C-2`, `R-12`).
- **Why remove scroll-reveal animations and the scroll-progress bar?** Matches `MOTION 1` minimalism so content is immediately readable with zero decorative motion (`R-19`).
