<div align="center">

# shalr's little laboratory · Error Archive (error.shalr)

**Documenting every lab mishap, detour, and unexpected discovery**

A static incident archive driven by unified JSON records and Vite 7 multi-page builds—generating the homepage accordion gallery, full browse feed, and standalone detail pages with native dialog previews and local post import tooling.

<p>
  <a href="./LICENSE"><img src="https://assets.shalr.asia/badges/mit.svg" alt="License: MIT" height="44"></a>
  <img src="https://assets.shalr.asia/badges/badge.svg?label=STATUS&value=Live&color=coral" alt="Status: Live" height="44">
  <img src="https://assets.shalr.asia/badges/javascript.svg" alt="Language: JavaScript" height="44">
  <img src="https://assets.shalr.asia/badges/badge.svg?label=BUILD&value=Vite%207&color=lilac" alt="Build: Vite 7" height="44">
</p>

<p>
  <a href="./README.md">简体中文</a> · English
</p>

<p>
  <a href="#preview">Preview</a> ·
  <a href="#features">Features</a> ·
  <a href="#site-structure">Pages</a> ·
  <a href="#quick-start">Quick Start</a> ·
  <a href="#compatibility--known-limitations">Compatibility &amp; Limitations</a> ·
  <a href="#license">License</a>
</p>

<p>
  Live Site: <a href="https://error.shalr.asia">https://error.shalr.asia</a>
</p>

</div>

---

## Preview

<p align="center">
  <img src="./assets/images/hero-poster.webp" alt="Homepage short film poster frame for error.shalr" width="100%">
</p>

> Poster frame from the homepage short film. Early six-page visual mockups (including unimplemented concepts) can be viewed in [`Material/error.shalr-六页面预览.png`](./Material/error.shalr-六页面预览.png), and the page/data reference diagram is in [`引用逻辑.png`](./引用逻辑.png).

---

## Features

- **Single JSON Source for All Views**: Currently houses 10 published incident logs; [`scripts/generate-incidents.mjs`](./scripts/generate-incidents.mjs) builds the homepage gallery, browse archive, and individual detail pages (12 static HTML pages total) while keeping `?v=` asset hashes in sync.
- **Short Film Hero & Accordion Gallery**: Opens with a muted-by-default looping short film (with Morphicons sound toggle) above a randomized accordion gallery showing up to 5 cards per filter view.
- **Category Filtering & Ruler Navigation**: The archive page provides count-aware filtering across All plus five categories (Web/Frontend, Mini Linux, Misc, Live2D, Hardware Teardown) alongside an interactive tick-ruler table of contents.
- **Native Detail Modal + Shareable Permalinks**: Clicking any card opens a native `<dialog>` reader while preserving standalone `/browse/incidents/<slug>/` pages for direct links and no-JS access.
- **Local Document Importer**: Includes a Python 3 importer that converts `.docx` (and `.pages` on macOS) submissions into structured JSON and compressed images.

---

## Site Structure

| Route | Description |
| --- | --- |
| `/` | Homepage with hero short film, randomized accordion gallery, and "About This System" |
| `/browse/` | Full incident archive with category count filters and interactive ruler navigation |
| `/browse/incidents/<slug>/` | Standalone incident detail page with author, date, category, images, and chain-reaction timeline |

---

## Quick Start

### Prerequisites

- **Node.js**: `^20.19.0 || >=22.12.0` (required by Vite 7)
- **Python 3 + macOS `sips`** *(optional)*: Only needed for the local post importer and Python import tests (`.pages` import also requires Apple Pages)

### Install, Develop & Build

```bash
# Install locked dependencies
npm ci

# Start dev server (generates pages and watches incident JSON & templates)
npm run dev

# Build production static site into dist/
npm run build

# Preview production build from dist/
npm run preview
```

### Content Import & Regeneration

```bash
# Import a document into JSON & image assets
npm run import:post -- "/path/to/post.docx" my-post

# Regenerate homepage, browse archive, and incident detail pages
npm run generate
```

### Automated Tests

```bash
# Page generator unit tests
node --test tests/generate.test.mjs

# Importer tests (requires macOS sips)
python3 tests/import-post.test.py

# Optional browser regression tests (requires external playwright & local Google Chrome)
node --test tests/home.test.cjs tests/browse.test.cjs tests/incident.test.cjs
```

### Static Deployment (Cloudflare Pages)

| Setting | Value |
| --- | --- |
| **Production branch** | `main` |
| **Build command** | `npm run build` |
| **Build output directory** | `dist` |
| **Custom domain** | `error.shalr.asia` |

---

## Compatibility & Known Limitations

- **Offline & No-JS Fallback**: With JavaScript disabled, visitors can still reach `/browse/` via the "View More" link and read standalone incident pages; the hero button, filters, ruler index, and detail modal require JavaScript.
- **Progressive Degradation**: Without View Transitions API support or when `prefers-reduced-motion` is enabled, details open directly as a modal; without native `showModal()`, links fall back to standalone pages. Browser tests currently target desktop Chrome—Safari, Firefox, and physical mobile devices have not been systematically verified.
- **Unimplemented Features & Routing**: Full-text search, manual sorting, comments, and a custom top-level `404.html` are not yet implemented. The Live2D and Hardware Teardown categories currently have no published entries.

---

## License

- **Original Code & Design Assets**: Licensed under the [MIT License](./LICENSE) (`Copyright (c) 2026 shalr_jrsh`).
- **Third-Party Components, Fonts & Media**:
  - Morphicons is licensed under the **MIT License**.
  - Source Han Sans (local WOFF2 subset) is licensed under **SIL OFL 1.1** (see [`assets/fonts/OFL.txt`](./assets/fonts/OFL.txt)).
  - React Bits adaptations follow **MIT + Commons Clause License Condition v1.0** (see [`assets/licenses/`](./assets/licenses/)), restricting standalone sale, sublicensing, or redistribution of the components.
  - Any third-party media within incident entries remains governed by its original license.

---

## About shalr's little laboratory

Error Archive of **shalr's little laboratory**:

- Lab Home: [https://www.shalr.asia](https://www.shalr.asia)
- Works (opus): [https://opus.shalr.asia](https://opus.shalr.asia)
- Error Archive (error): [https://error.shalr.asia](https://error.shalr.asia)
- Cat Badges Service: [https://assets.shalr.asia](https://assets.shalr.asia)
