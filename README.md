# NIMBLYTE

**A little less distraction. A little more you.**

> *Your focus, in its own little universe.*

NIMBLYTE is an open-source, cross-browser focus companion for Chrome and Firefox built with WXT, React, TypeScript, and Tailwind CSS. Designed for students and self-directed learners, it protects study sessions using scheduled and full-time focus windows, a tamper-resistant site blocklist, an optional Gemini-powered context judge, a distraction-free YouTube Studio mode with 20+ UI toggles and 5 visual themes, timestamped video study notes, and a balanced 50/10 earned-break and reflection unlock system.

![Version](https://img.shields.io/badge/version-1.0.0-326FA7?style=flat-square)
![Manifest](https://img.shields.io/badge/manifest-MV3%20%2F%20Firefox-9685E7?style=flat-square)
![Framework](https://img.shields.io/badge/built%20with-WXT%20%2B%20React%2019-1E2B55?style=flat-square)
![License](https://img.shields.io/badge/license-MIT-78B5DC?style=flat-square)

---

## Table of Contents

- [Project Overview](#project-overview)
- [Why NIMBLYTE?](#why-nimblyte)
- [Key Features](#key-features)
- [Design Philosophy](#design-philosophy)
- [Design System & Visual Identity](#design-system--visual-identity)
- [Screenshots & Preview](#screenshots--preview)
- [Social & Store Assets](#social--store-assets)
- [Installation Guide](#installation-guide)
- [Usage Instructions](#usage-instructions)
- [Configuration & Customization](#configuration--customization)
- [Project Structure](#project-structure)
- [Technology Stack](#technology-stack)
- [Development Setup](#development-setup)
- [Contribution Guidelines](#contribution-guidelines)
- [Roadmap](#roadmap)
- [Known Limitations](#known-limitations)
- [License](#license)
- [Acknowledgements](#acknowledgements)

---

## Project Overview

Studying in a web browser means working inside the same environment built to capture your attention. A quick search for documentation or a lecture video on YouTube often turns into recommended feeds, Shorts, comments, and unrelated tabs.

**NIMBLYTE** creates a calm, intentional study space directly inside Chrome and Firefox. Rather than acting like a punitive blocker or guilt-driven productivity monitor, NIMBLYTE combines clear study boundaries with a restorative **Futuristic Nostalgia** interface—pairing dreamy sky tones and subtle retro pixel motifs with disciplined, WCAG-accessible UI components.

---

## Why NIMBLYTE?

Most website blockers take an all-or-nothing approach: either they block entire platforms indiscriminately (cutting students off from useful tutorials on YouTube or developer discussions on Reddit), or they make bypassing blocks effortless, defeating their own purpose.

NIMBLYTE solves both problems through four core design choices:

1. **Context-Aware Filtering Over Blanket Bans:** Search engines (Google, DuckDuckGo, Bing) and YouTube home/search pages stay open so you can find study material. When you add an optional Gemini API key, NIMBLYTE evaluates specific pages and videos against your declared field of study and study topics.
2. **YouTube Transformed into a Study Studio:** Instead of blocking YouTube completely, NIMBLYTE lets you strip away 20+ distracting elements (Home feed, Shorts, recommended sidebar, comments, end-screen cards, autoplay) and apply custom visual themes while keeping video playback and captions intact.
3. **Mid-Session Tamper Protection:** Once a focus session is active, you can add new blocked sites or study topics, but you cannot remove blocked sites or shorten your session end time until the window finishes.
4. **Structured Friction & Earned Breaks:** If you hit a paused page, NIMBLYTE offers a calm pause screen with two transparent paths forward: earn a 10-minute break after 50 minutes of uninterrupted focus, or write a genuine 150-character English reflection (available once every 120 minutes) for a temporary 10-minute pass.

---

## Key Features

### 1. Flexible Focus Windows & Mid-Session Lock
- **Full-Time & Scheduled Modes:** Run focus protection continuously (`FULL_TIME`) or configure recurring daily schedules (`SCHEDULED`) with custom start/end times—including overnight study windows (e.g., `22:00` to `02:00`)—and active days of the week.
- **Tamper-Resistant Active Sessions:** During an active focus window, removing domains from the blocklist or pulling the session end time earlier is locked (`tamper-guard.ts`).
- **Automatic Media Pause:** Content scripts automatically pause and mute HTML5 `<video>` and `<audio>` elements on manually blocked domains during active focus windows.

### 2. Manual Blocklist & Smart Pause Overlay
- **Domain & Subdomain Blocking:** Add domains (e.g., `reddit.com`) to pause the root domain and all subdomains during focus hours.
- **Calm Pause Page (`blocked.html`):** Redirects blocked tabs to a supportive pause page displaying your active 50m/10m cycle timer, today's focused minutes, and your study topics.
- **50/10 Earned Break System:** Complete 50 uninterrupted minutes of focus to unlock a 10-minute break on a paused domain.
- **Reflection-Gated Temporary Pass:** Request a 10-minute temporary pass (120-minute cooldown) by writing a genuine English reflection of at least 150 characters and 15 words—validated against repeated characters and gibberish (`validator.ts`).

### 3. Optional Cloud AI Context Judge
- **Bring-Your-Own Gemini API Key:** Uses Google's `gemini-3.5-flash-lite` endpoint (`utils/ai-judge.ts`) to classify active URLs and page titles as `ALLOW` or `BLOCK` based on your `fieldOfStudy` and `interests`.
- **Fail-Open Reliability & Local Caching:** Decisions are cached locally in `browser.storage.local` for 24 hours to minimize API calls. If no API key is provided, or if a network request times out (12s timeout) or fails, NIMBLYTE fails open (`ALLOW`) so your study flow is never interrupted by false blocks.
- **Search-Safe Rules:** Google, DuckDuckGo, and Bing search pages are always allowed so students can locate resources freely.

### 4. YouTube Study Studio & Theme Presets
- **20+ Granular Distraction Controls:** Independently toggle visibility for the Home Feed, Video Sidebar, Recommended Videos, Live Chat, Playlists, Fundraisers, End-Screen Feed & Cards, Shorts Shelves & Navigation, Comments, Auto Mixes, Merch/Offers, Video Metadata, Top Header, Notifications, Off-Topic Search Shelves, Explore/Trending, More From YouTube, Subscriptions, Autoplay, and Annotations.
- **5 Built-in Visual Themes:** Restyle YouTube with **Standard (`DEFAULT`)**, **NIMBLYTE** (pastel sky & lavender light/dark support), **Bento Light**, **OLED Black**, or **Minimal Paper**—all while preserving the native HTML5 video player and closed captions.

### 5. In-Player Video Sequence & Timestamped Notes
- **Below-Video Sequence Panel:** Automatically injects a clean **Video Sequence** card directly beneath YouTube watch pages (`youtube-studio.content.ts`).
- **One-Click Timestamp Capture:** Save the exact video timestamp (`MM:SS` or `HH:MM:SS`), video title, thumbnail, and a custom study note.
- **Instant Jump & Popup Library:** Click any saved sequence item on YouTube to seek directly to that moment, or browse, search, star, edit, and launch all saved notes from the extension popup's **Notes** tab.

---

## Design Philosophy

NIMBLYTE is guided by **Futuristic Nostalgia**—an aesthetic that pairs a dreamy, sky-toned retro computing atmosphere with a disciplined, quiet, modern product interface.

- **Dreamy Outside, Disciplined Inside:** Soft sky washes, cloud silhouettes, and subtle pixel-art accents establish warmth, while task surfaces stay structured, high-contrast, and uncluttered.
- **Encouraging, Never Guilt-Driven:** Copy and states treat the user with respect. Instead of "Access denied" or "You failed," NIMBLYTE says *"This page is paused during focus time"* and *"Take a breath."*
- **Motion With Restraint:** Transitions are fast (`120ms` quick, `180ms` standard, `260ms` emphasis) and honor `prefers-reduced-motion`. No looping animations, confetti storms, or attention-grabbing badges.
- **WCAG 2.2 AA Accessibility:** High-contrast typography (`Deep Ink #1E2B55` on `Cloud White #FCFDFF`), visible `2px` focus rings with offset, accessible Radix UI primitives, and text/icon pairing alongside color indicators.

---

## Design System & Visual Identity

NIMBLYTE's implemented UI tokens are defined in `entrypoints/popup/style.css`. The palette and Futuristic Nostalgia direction follow the supplied NIMBLYTE brand kit.

### Color Palette (60 / 25 / 10 / 5 Rule)

| Token Role | Name | Hex | Usage |
| :--- | :--- | :--- | :--- |
| **Background (60%)** | Sky Mist / Cloud White | `#F0F8FF` / `#FCFDFF` | Primary canvas and clean card surfaces |
| **Atmosphere (25%)** | Sky Blue / Lavender | `#78B5DC` / `#B8A8EE` | Dreamy gradients, active pills, and soft accents |
| **Primary Accent** | Deep Sky / Soft Purple | `#326FA7` / `#9685E7` | Primary buttons, switches, and focus indicators |
| **Structure & Ink (10%)** | Deep Ink / Muted Ink | `#1E2B55` / `#4A5B87` | High-contrast body text, headings, and borders (`#DCE5F5`) |
| **Delight Accents (5%)** | Pixel Yellow / Pixel Pink | `#FFE66D` / `#F2B5DF` | Starred bookmarks, text selection, and subtle highlights |
| **Dark Mode Surfaces** | Night Indigo | `#12182B` / `#19213A` | Low-glare surfaces (`#F2F6FF` ink) for late-night study |

### Typography Scale

| Role | Font Family | Weights | Usage |
| :--- | :--- | :--- | :--- |
| **Display** | `Space Grotesk` | `600`, `700` | Brand wordmark, hero titles, and section headings |
| **Body & UI** | `Inter` | `400`, `500`, `600`, `700` | Navigation, controls, forms, and body copy |
| **Monospace** | `JetBrains Mono` | `500`, `600` | Timers, session durations, character counts, and timestamps |
| **Pixel Accent** | `Silkscreen` | `400` | Tiny decorative status badges (e.g., `FOCUS`) |

---

## Screenshots & Preview

These screenshots are captured from the installed Chrome extension using the sample profile **Ali Haider · Programming · React, NextJS, NestJS**. Browser chrome and surrounding desktop space have been cropped; the extension UI itself is preserved.

| Onboarding · Study profile | Onboarding · Focus schedule |
| :---: | :---: |
| ![Study profile setup showing Ali Haider, Programming, and React, NextJS, and NestJS topic tags](docs/screenshots/onboarding-profile.jpg) | ![Focus schedule setup with scheduled hours and selected study days](docs/screenshots/onboarding-schedule.jpg) |

| Main popup · Sites | Main popup · YouTube controls |
| :---: | :---: |
| ![NIMBLYTE main popup with focus active and the Sites tab selected](docs/screenshots/popup-sites.jpg) | ![YouTube tab showing distraction controls for the feed, sidebar, Shorts, and comments](docs/screenshots/popup-youtube.jpg) |

| Main popup · Notes | Main popup · AI Guard |
| :---: | :---: |
| ![Notes tab with saved study moments search and favorites controls](docs/screenshots/popup-notes.jpg) | ![Optional AI Guard tab with the Gemini API key field left empty](docs/screenshots/popup-ai-guard.jpg) |

The YouTube image shows the extension's **YouTube settings tab**. The in-page Video Sequence panel and Calm Pause page are separate features; they are described below, but a browser capture of those pages was not included in the supplied screenshots.

### Social & Store Assets

Ready-to-use NIMBLYTE promotional graphics are in [`social-images/`](social-images/):

- [Square social post · 1080 × 1080](social-images/nimblyte-social-square.png)
- [Landscape social post · 1280 × 720](social-images/nimblyte-social-landscape.png)
- [Vertical story · 1080 × 1920](social-images/nimblyte-social-story.png)
- [Chrome Web Store promo tile · 440 × 280](social-images/nimblyte-chrome-store-tile.png)

---

## Installation Guide

### Browser Store Availability

NIMBLYTE does not currently have Chrome Web Store or Firefox Add-ons listing links in this repository. Use the local developer installation below.

### Load Locally from Source (Developer Mode)

1. **Clone the repository:**
   ```bash
   git clone https://github.com/0xalihaider/nimblyte.git
   cd nimblyte
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Build the extension:**
   - For **Chrome / Chromium** (Manifest V3):
     ```bash
     npm run build
     ```
   - For **Firefox**:
     ```bash
     npm run build:firefox
     ```

4. **Load into your browser:**
   - **Chrome / Edge / Brave:** Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**, and select `.output/chrome-mv3`.
   - **Firefox:** Open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on...**, and select `.output/firefox-mv2/manifest.json` (or `.output/firefox-mv3/manifest.json`).

---

## Usage Instructions

1. **Complete the 2-Step Onboarding:**
   - **Step 1 (Study Profile):** Enter your name, field of study (e.g., `Computer Science`), and one or more study topics (e.g., `React, TypeScript, Algorithms`).
   - **Step 2 (Focus Schedule):** Choose **Full-Time** or **Scheduled** mode, set your start/end times and active days, and click **Start Focus Session**.
2. **Manage Paused Sites (`Sites` Tab):**
   - Add distracting domains (e.g., `reddit.com`). Note that domains cannot be removed while a focus session is actively running.
3. **Customize YouTube (`YouTube` Tab):**
   - Toggle off distracting feeds, Shorts, comments, or autoplay, and pick one of the 5 visual theme presets (`Standard`, `NIMBLYTE`, `Bento Light`, `OLED Black`, `Minimal Paper`).
4. **Capture Study Moments (`Notes` Tab & YouTube Player):**
   - While watching any YouTube lecture, use the **Video Sequence** panel below the video to save timestamped notes and jump back to key explanations with one click.
5. **Enable Smart Context Judging (`AI Guard` Tab — Optional):**
   - Paste a Google Gemini API key to evaluate pages and videos against your study profile.

---

## Configuration & Customization

All extension settings are persisted locally under the `ai_study_guard_state` key in `browser.storage.local` (`utils/storage.ts`):

- **Focus Modes:** `FULL_TIME` (always active when toggled on) or `SCHEDULED` (active on selected days `0–6` between `startTime` and `endTime`, supporting overnight ranges).
- **Friction & Break Constants (`utils/blocking.ts`, `utils/friction.ts`):**
  - Earned Break Requirement: `50 minutes` of uninterrupted focus (`EARNED_BREAK_REQUIRED_MS`).
  - Earned & Emergency Break Duration: `10 minutes` (`TEMPORARY_UNLOCK_DURATION_MS`).
  - Emergency Pass Cooldown: `120 minutes` (`EMERGENCY_UNLOCK_COOLDOWN_MS`).
  - Reflection Minimums: `150 characters` and `15 words` (`REQUIRED_REFLECTION_LENGTH`).
- **AI Decision Cache (`utils/ai-judge.ts`):**
  - Model: `gemini-3.5-flash-lite`
  - Cache TTL: `24 hours` (`DECISION_CACHE_TTL_MS`)
  - Request Timeout: `12 seconds` (`AI_REQUEST_TIMEOUT_MS`)

---

## Project Structure

```text
nimblyte/
├── assets/                          # Brand illustrations, pixel mascot, sky backgrounds & SVG patterns
│   ├── extensionIconBig.png
│   ├── extensionIconSmall.png
│   ├── ExtensionImages/              # Original Chrome screenshots with a frame-by-frame index
│   ├── hero-sky-background-original.png
│   ├── nimblyte-gradient-background.jpg
│   ├── nimblyte-hero-sky-16x9.jpg
│   ├── pattern-checker.svg
│   ├── pattern-grid.svg
│   ├── pattern-stars.svg
│   ├── pixel-cloud.png
│   ├── sparkle.png
│   └── sparkle2.png
├── docs/
│   └── screenshots/                  # Branded onboarding and popup walkthrough figures
├── social-images/                    # Social post, story, landscape & store promo graphics
├── components/
│   └── ui/
│       └── modern-primitives.tsx    # Reusable animated pill tabs, surface cards & status pills
├── entrypoints/
│   ├── background.ts                # Tab navigation & activation listener, URL evaluation & redirect guard
│   ├── content.ts                   # Media auto-pause/mute script on blocked domains
│   ├── youtube-studio.content.ts    # YouTube CSS theme injector & in-page Video Sequence bookmark panel
│   ├── blocked/                     # Calm Pause page (50/10 earned break & reflection unlock UI)
│   │   ├── BlockedApp.tsx
│   │   ├── index.html
│   │   └── main.tsx
│   └── popup/                       # Main extension popup (Onboarding, Focus Timer, Sites, YouTube, Notes, AI Guard)
│       ├── App.tsx
│       ├── index.html
│       ├── main.tsx
│       └── style.css                # Tailwind v4 setup & NIMBLYTE design system CSS variables
├── public/
│   └── icon/                        # Extension toolbar icons (16, 32, 48, 96, 128 px)
├── types/
│   └── extension.ts                 # Shared TypeScript interfaces for state, bookmarks & YouTube config
├── utils/
│   ├── ai-judge.ts                  # Gemini API integration, prompt rules & 24h decision cache
│   ├── blocking.ts                  # Domain normalization, blocklist matching & temporary unlock timers
│   ├── cn.ts                        # clsx + tailwind-merge utility
│   ├── friction.ts                  # 50/10 focus cycle math, earned breaks & emergency unlock flow
│   ├── schedule.ts                  # 24-hour & overnight schedule evaluation
│   ├── storage.ts                   # browser.storage.local wrapper with schema defaults
│   ├── tamper-guard.ts              # Mid-session lock checks preventing blocklist removal or shortening
│   ├── validator.ts                 # Genuine English reflection paragraph validator
│   └── youtube-styles.ts            # CSS generator for 20+ YouTube selectors & 5 theme presets
├── package.json
├── tsconfig.json
└── wxt.config.ts                    # WXT manifest configuration (permissions: storage, tabs)
```

---

## Technology Stack

- **Extension Framework:** [WXT](https://wxt.dev/) `^0.21.3` (Cross-browser WebExtension bundler for Chrome MV3 and Firefox)
- **UI & Components:** [React](https://react.dev/) `^19.2.4`, [Radix UI](https://www.radix-ui.com/) (`@radix-ui/react-switch`, `@radix-ui/react-tabs`), [Lucide Icons](https://lucide.dev/), [Motion](https://motion.dev/)
- **Styling:** [Tailwind CSS](https://tailwindcss.com/) `^4.3.5` (`@tailwindcss/vite`) with custom CSS design tokens
- **Language:** [TypeScript](https://www.typescriptlang.org/) `^5.9.3`
- **Optional AI Classification:** Google Gemini API (`gemini-3.5-flash-lite`)

---

## Development Setup

### Prerequisites
- **Node.js** `18+` (or `20+` recommended)
- **npm** (or compatible package manager)

### Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts WXT development server with hot reload for Chrome |
| `npm run dev:firefox` | Starts WXT development server for Firefox |
| `npm run build` | Builds the production Chrome extension into `.output/chrome-mv3` |
| `npm run build:firefox` | Builds the production Firefox extension |
| `npm run zip` | Packages the Chrome extension into a distributable `.zip` archive |
| `npm run zip:firefox` | Packages the Firefox extension into a distributable `.zip` archive |
| `npm run compile` | Runs TypeScript type-checking (`tsc --noEmit`) |

---

## Contribution Guidelines

Contributions that align with NIMBLYTE's calm, accessible, student-first design philosophy are welcome.

1. **Fork & Branch:** Fork the repository and create a feature branch from `main` (e.g., `feat/export-video-notes` or `fix/youtube-selector`).
2. **Follow the Design System:** Use the semantic CSS variables defined in `entrypoints/popup/style.css` (`--nimblyte-*`) and adhere to the rules in `NIMBLYTE_Design_System_v1.pdf` (WCAG 2.2 AA contrast, `prefers-reduced-motion` support, non-judgmental copy).
3. **Type-Check Before Submitting:** Run `npm run compile` and verify both `npm run build` and `npm run build:firefox` succeed without errors.
4. **Open a Pull Request:** Provide a clear description of the problem solved, screenshots for any UI changes, and test steps.

For substantive changes, include the affected browser, reproduction steps, and screenshots for visual updates in your pull request.

---

## Roadmap

Potential areas for future exploration (community feedback welcome):

- **Exportable Study Notes:** Export timestamped YouTube sequence notes to Markdown or JSON.
- **Automated Test Suite:** Unit tests for `schedule.ts`, `tamper-guard.ts`, `blocking.ts`, `friction.ts`, and `validator.ts`.
- **Custom Theme Token Editor:** Allow users to fine-tune YouTube Studio accent colors and card radii directly in the popup.
- **Session History & Insights:** Lightweight, guilt-free summary of completed 50/10 focus cycles.

---

## Known Limitations

- **YouTube DOM Dependencies:** YouTube's web interface updates frequently; CSS selectors in `utils/youtube-styles.ts` and container queries in `entrypoints/youtube-studio.content.ts` may occasionally require selector updates.
- **Client-Side API Key Storage:** If you enable AI Guard, your Gemini API key is stored locally in `browser.storage.local` on your device and sent directly to Google's Generative Language API.
- **Incognito / Private Windows:** Browser extensions require explicit user permission in browser settings (`Allow in Incognito` / `Run in Private Windows`) to protect focus inside private tabs.
- **Google Fonts Import:** The popup and themed YouTube presets load `Space Grotesk`, `Inter`, `JetBrains Mono`, and `Silkscreen` from Google Fonts; offline environments fall back gracefully to system sans-serif and monospace stacks.

---

## License

This project is licensed under the [MIT License](https://opensource.org) - see the [LICENSE](LICENSE.md) file for details.



---

## Acknowledgements

- Built with [WXT](https://wxt.dev/), [React](https://react.dev/), [Tailwind CSS](https://tailwindcss.com/), [Radix UI](https://www.radix-ui.com/), and [Lucide](https://lucide.dev/).
- Visual direction and component architecture guided by **NIMBLYTE Brand & Product Design System v1.0**.
