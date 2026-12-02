# DESIGN.md: Haru (@haruchanz64) Portfolio

## Design Read

Reading this as: Technical Game-Dev Workbench portfolio for game studio hiring managers and leads (Gameplay, Unity Tools, Technical Game Design), in a precision editorial workbench style, dial ENERGY 2 / RHYTHM 3 / MOTION 2.

## Dials

- **Dial:** `ENERGY 2 / RHYTHM 3 / MOTION 2`
- **ENERGY 2 (Balanced-Confident):** Clear, authoritative presence built for busy studio leads. Instant first paint with no artificial loading gate.
- **RHYTHM 3 (Asymmetric, Mixed Compositions):** Every section uses a distinct layout structure tailored to its content. Zero repeated centered-title + identical-card-grid templates.
- **MOTION 2 (Purposeful Transitions):** Crisp state transitions, real-time interactive curve updates, smooth scroll-reveal on entering blocks, and full `prefers-reduced-motion` support. No endless loops or floating wallpaper motion.

## Identity & Motif

- **Visual World:** Technical Game-Dev Workbench (Precision Editorial). Inspired by real game engine inspectors, technical manuals, and Swiss editorial grids.
- **Identity Motif:** Numbered section index rails (`01` to `05`) paired with crisp 1px structural hairlines, tabular monospace metadata readouts, and sharp `4px` / `6px` technical corners. Swapping out the name still unmistakably reads as a Unity Systems & Tools Programmer's workbench.
- **Signature Differentiator:** A live, interactive **Utility AI Response Curve & Compensated Scoring Simulator** embedded in the Flagship Projects section, modeled directly on `UtilityAIEngine` (real parametric response curves + Dave Mark compensated product scoring).

## Palette (R-29, R-21, R-25)

2 core neutrals + 1 deliberate accent, with a working dark/light theme toggle (both modes verified for WCAG AA contrast).

### Dark Mode (Default: matches game engine / IDE environment)
- `--bg-primary`: `#121215` (charcoal workbench canvas)
- `--bg-surface`: `#19191e` (elevated panel surface)
- `--bg-tertiary`: `#212128` (interactive input / control surface)
- `--text-primary`: `#f4f4f6` (crisp off-white primary text, >15:1 contrast)
- `--text-secondary`: `#c2c2cc` (readable body copy, >10:1 contrast)
- `--text-muted`: `#9494a3` (true neutral muted metadata, >5.8:1 contrast; fixes previous red-on-dark overuse)
- `--border-color`: `#2e2e36` (crisp 1px structural hairline)
- `--accent-primary`: `#e04150` (signature crimson, reserved for primary CTA, active indicator, live curve highlight, and key focal moments)

### Light Mode
- `--bg-primary`: `#f4f4f6` (clean off-white paper canvas)
- `--bg-surface`: `#ffffff` (crisp card/panel surface)
- `--bg-tertiary`: `#e9e9ef` (control surface)
- `--text-primary`: `#121215` (deep charcoal ink)
- `--text-secondary`: `#32323c` (body copy, >11:1 contrast)
- `--text-muted`: `#595966` (neutral metadata, >6.1:1 contrast)
- `--border-color`: `#d5d5de` (1px hairline)
- `--accent-primary`: `#c22d3c` (deepened crimson for >= 5.2:1 WCAG AA contrast on light surfaces)

## Typography (R-06)

Replaces the generic AI default trio (`Inter`, `Space Grotesk`, `JetBrains Mono`) with a technical-editorial pairing chosen for engine-manual precision:

- **Display (`--font-display`):** `Archivo` (700/800, tight `-0.025em` tracking). Neo-grotesque industrial character suited for technical headings and high-contrast scale.
- **Body (`--font-main`):** `IBM Plex Sans` (400/500/600). Engineered legibility for dense technical breakdowns and long-form engineering copy.
- **Metadata / Values (`--font-mono`):** `IBM Plex Mono` (400/500/600, `tabular-nums`). Used specifically for numeric readouts, dates, section indices, and curve parameters, never as decorative giant headings.

## Structural & Section Rhythm Map (R-05, R-14, C-3)

1. **Top Navigation Bar:** Persistent compact 1px-bordered workbench bar (visible immediately, no hidden-until-scroll confusion) with brand mark, 5 real section links (`Projects`, `Capabilities`, `Career`, `About`, `Contact`), and theme toggle.
2. **Hero (`#hero`):** Asymmetric 12-column workbench split. Left (7 cols): direct positioning headline, concise value summary, and two specific CTAs (`Inspect Unity Toolkits`, `Preview Resume`). Right (5 cols): crisp portrait framed in an inspector-style dossier panel (current role, location, primary focus, and availability). Instant render with no `0-100%` loader.
3. **01 / Projects (`#projects`):** Moved directly below the hero for studio leads.
   - **Interactive Systems Demo:** Compact, live **Utility AI Response Curve & Compensated Scoring Workbench** (`UtilityAIEngine` live preview) where visitors adjust Blackboard inputs (`Health`, `Ammo`, `Distance`) and curve shape (`Linear`, `Polynomial`, `Logistic`, `Step`, `Invert`) to watch Dave Mark compensated scores update live.
   - **Unity Systems & Tools:** Asymmetric flagship treatment (top featured toolkits highlighted with fuller technical context, followed by a clean structured index for the remaining toolkits; every item opens its full technical breakdown modal).
   - **Game Projects:** Editorial horizontal lead spread for `Trash Frenzy` (with direct Capstone Case Study PDF trigger) paired with a compact 3-column strip for `Orders Please`, `Cyclescape`, and `Night Light`.
4. **02 / Capabilities & Stack (`#skills`):** Replaces the sparse 4-tab Devicon grid with a structured 2x2 workbench capability matrix (`Engines & Frameworks`, `Languages`, `Tools & Software`, `Databases`), displaying every category at once with concrete workflow context and preserving DOM hooks for ATS resume extraction.
5. **03 / Career & Credentials (`#experience` + `#education`):** Asymmetric left-rail index + right-column ledger unifying the 4 work experience entries and the BS EMC degree card (with Capstone Case Study trigger) without repeating the same timeline template twice.
6. **04 / About (`#about`):** Two-column editorial layout: left sticky heading + `@haruchanz64` origin trigger card; right concise engineering narrative.
7. **05 / Contact (`#contact`):** Asymmetric 2-column split: left availability brief, Resume PDF preview action, and clean social link directory; right the full Cloudflare Worker contact form with validation and Turnstile.

## One-Line Decision Log (R-31)

- **Why keep charcoal + off-white + crimson?** Preserves Haru's established brand identity and existing dark/light portraits while fixing contrast and accent discipline.
- **Why remove the full-page dot grid?** Eliminates generic AI background texture (R-07) in favor of clean matte surfaces and structural 1px hairlines.
- **Why a Hero-only Steering / Vector Field canvas?** Ties subtle interactive motion directly to Haru's gameplay AI & Unity Gizmos identity (R-07, R-19), stays confined to `#hero` so content sections remain calm, pauses automatically off-screen or under `prefers-reduced-motion`, and exposes a real `Field: Live / Paused` toggle in the Inspector bar (R-39).
- **Why remove the 0-100% intro loader?** Removes artificial delay so studio leads see real work on first paint (R-40, ENERGY 2).
- **Why Archivo + IBM Plex Sans + IBM Plex Mono?** Replaces the AI-default font roster with an engineered technical-editorial type voice (R-06).
- **Why embed a live Utility AI curve tuner?** Demonstrates Haru's actual `UtilityAIEngine` math and tooling craft directly in the browser (C-2, C-5).
- **Why Projects before About?** Hiring managers and leads evaluate shipped tools and gameplay systems before reading biography paragraphs (C-3).
- **Why replace sparse Skills tabs with a 2x2 matrix?** Two of the four old tabs only held 2 icons; showing all categories with workflow context removes empty space and dead clicks.
- **Why crisp 4px/6px radii instead of heavy rounded cards?** Reinforces the Technical Workbench motif and avoids uniform pill/soft-card slop (R-11, R-12).
