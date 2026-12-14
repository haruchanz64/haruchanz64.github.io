# DESIGN.md: Haru (@haruchanz64) Portfolio

## Design Read

Reading this as: Technical Engineering Workbench portfolio for game studio engineering leads and hiring managers (Gameplay Programming, Tools Programming, and Unity Systems), in a precision editorial workbench style, dial ENERGY 2 / RHYTHM 3 / MOTION 2.

## Dials

- **Dial:** `ENERGY 2 / RHYTHM 3 / MOTION 2`
- **ENERGY 2 (Balanced-Confident):** Clear, authoritative presence built for busy studio leads. Instant first paint with no artificial loading gate.
- **RHYTHM 3 (Asymmetric, Mixed Compositions):** Every section uses a distinct layout structure tailored to its content. Zero repeated centered-title + identical-card-grid templates.
- **MOTION 2 (Purposeful Transitions):** Crisp state transitions (`150ms` to `200ms`), `<details>` chevron rotation in the Unity-style Inspector, smooth scroll-reveal on entering blocks, and full `prefers-reduced-motion` support. No endless loops or floating wallpaper motion.

## Identity & Motif

- **Visual World:** Technical Engineering Workbench (Precision Editorial). Inspired by Unity's Inspector, technical manuals, and Swiss editorial grids.
- **Identity Motif:** Numbered section index rails (`01` to `05`) paired with crisp 1px structural hairlines, tabular monospace metadata readouts, and sharp `4px` / `6px` technical corners. Swapping out the name still unmistakably reads as a systems and tools engineer's workbench.
- **Signature Differentiator:** A Unity-style collapsible Profile Inspector in the Hero paired with a plain boxless divided list of open-source C# tools and a client-side ATS PDF CV generator.

## Palette (R-29, R-21, R-25)

2 core neutrals + 1 deliberate accent, shipped as a fixed light-paper technical manual theme (`.light-theme` on `<html>`, verified for WCAG AA contrast across all surfaces).

### Light Mode (Active)
- `--bg-primary`: `#f4f4f6` (clean off-white paper canvas)
- `--bg-secondary`: `#ffffff` (crisp card/panel surface)
- `--bg-tertiary`: `#e9e9ef` (boxed inspector field and control surface)
- `--text-primary`: `#121215` (deep charcoal ink, >17:1 on `--bg-primary`)
- `--text-secondary`: `#32323c` (body copy, >11:1 on `--bg-primary`)
- `--text-muted`: `#595966` (neutral metadata, >5.7:1 on `--bg-tertiary` and >6.2:1 on `--bg-primary`)
- `--border-color`: `#d5d5de` (1px structural hairline)
- `--accent-primary`: `#c22d3c` (deepened crimson, >4.6:1 on `--bg-tertiary` and >5.6:1 on `#ffffff`)

## Typography (R-06)

Replaces the generic AI default trio (`Inter`, `Space Grotesk`, `JetBrains Mono`) with a technical-editorial pairing chosen for engine-manual precision:

- **Display (`--font-display`):** `Jost` (600/700/800, tight `-0.025em` to `-0.03em` tracking). Futura-inspired geometric sans suited for sharp architectural headings and high-contrast scale.
- **Body (`--font-main`):** `Figtree` (300/400/500/600/700). Clean geometric-grotesque sans (Proxima Nova alternative) engineered for crisp legibility in technical breakdowns and engineering copy.
- **Metadata / Values (`--font-mono`):** `IBM Plex Mono` (400/500/600, `tabular-nums`). Used specifically for numeric readouts, dates, section indices, inspector fields, and links, never as decorative giant headings.

## Structural & Section Rhythm Map (R-05, R-14, C-3)

1. **Top Navigation Bar:** Persistent compact 1px-bordered workbench bar (`backdrop-blur-[8px]`) with brand mark (`Haru`), 5 real section links (`Projects`, `Skills`, `Experience`, `About`, `Contact`), and a mobile drawer trigger. Section links scroll smoothly without leaving `#hash` fragments in the URL.
2. **Hero (`#hero`):** Asymmetric 12-column workbench split. Left (7 cols): `Haru` eyebrow, concise `Gameplay & Tools Programmer.` headline, value summary, and specific CTAs (`Inspect Unity Tools`, `Contact / Inquiries`). Right (5 cols): Unity-style `Inspector` (`aside[aria-label="Profile inspector"]`) with `@haruchanz64` origin trigger, compact portrait + boxed name field (`Aron Jake S. Radam`), and two collapsible `<details>` components (`Profile Information (Script)`, `Open to Role (Script)`) with label + boxed-field rows (highlighting 11 open-source Unity C# tools first and PicStar as contract work). `src/js/ui/inspector.js` locks the desktop grid height so collapsing components never shifts the layout.
3. **01 / Projects (`#projects`):** Directly below the hero for hiring managers and engineering leads. Displays the 6 curated open-source Unity C# tool repositories first as a plain, boxless divided list where every item opens its full technical breakdown modal, followed by a collapsible `Contract Work · PicStar` disclosure below.
4. **02 / Skills (`#skills`):** Asymmetric 4/8 split with a divided list of all 4 capability groups (`Languages`, `Frameworks & Engines`, `Systems & Architecture`, `Tools & Workflows`) leading with C# and Unity tooling while retaining Flutter, Supabase, and PostgreSQL for PicStar contract work.
5. **03 / Career & Credentials (`#experience` + `#education`):** Sticky 4-col left rail + 8-col right ledger unifying the 4 work experience entries and the BS EMC degree card (with Capstone Case Study PDF trigger).
6. **04 / About (`#about`):** Two-column editorial layout: 4-col sticky heading (`04 / BACKGROUND` + `About`); 8-col engineering narrative with an inline `Haru` trigger for the `@haruchanz64` origin modal.
7. **05 / Contact (`#contact`):** Asymmetric 5/7 split: left availability brief, single standalone `Preview CV` button, and alphabetical social directory (`Discord`, `GitHub`, `LinkedIn` primary row; `Bluesky`, `Codeberg`, `DEV`, `Facebook`, `itch.io`, `LeetCode`, `Mastodon`, `StackOverflow`, `X` secondary row); right hybrid interactive `Inquiry Composer` workbench (intent/scope chips + live brief builder with inline slots, formatted payload inspection, Turnstile, and Cloudflare Worker delivery).

## One-Line Decision Log (R-31)

- **Why a fixed light-paper palette with crimson accent?** Matches the technical-manual aesthetic, keeps text contrast high across every surface, and pairs cleanly with the portrait (`R-21`, `R-25`).
- **Why remove the full-page dot grid and hero canvas?** Eliminates generic AI background texture (`R-07`) and decorative canvas loops (`R-19`) in favor of clean matte surfaces and structural 1px hairlines.
- **Why a Unity-style Hero Inspector?** Anchors Haru's Unity tooling identity in a functional, collapsible component panel while keeping desktop layout height locked (`C-3`, `R-20`).
- **Why remove the 0-100% intro loader?** Removes artificial delay so studio leads see real work on first paint (`R-40`, `ENERGY 2`).
- **Why Jost + Figtree + IBM Plex Mono?** Pairs a Futura-inspired geometric display voice with a crisp Proxima Nova-style geometric-grotesque body and technical monospace metadata (`R-06`).
- **Why Projects before About and as a boxless divided list?** Hiring managers evaluate shipped tools first, and a divided list avoids repetitive card grids (`C-3`, `R-14`).
- **Why show all 4 Skills groups at once?** Removes empty tab panels and dead clicks while keeping all capability groups scannable at a glance.
- **Why crisp 4px/6px radii instead of heavy rounded cards?** Reinforces the Technical Workbench motif and avoids uniform pill/soft-card slop (`R-11`, `R-12`).
