# Product Requirements Document (PRD) — Nocturne Garage

> **Product Name:** NOCTURNE // GARAGE  
> **Live Deployment:** https://nocturne-garage.vercel.app  
> **Version:** 1.0 (Production SPA + Serverless AI + Real-Time Cloud Sync)  
> **Date:** 2026-12-29  

---

## 1. Executive Summary & Problem Statement

### 1.1 Problem
Modern car enthusiasts and midnight car-meet communities share custom builds primarily through general-purpose social platforms (Instagram, TikTok) or outdated web forums. On social feeds:
- Full build specifications, aftermarket part brands, and performance telemetry are buried in unstructured captions.
- Exhaust notes are compressed into short clips with no interactive RPM or dyno context.
- Comparing two builds side-by-side or sharing a clean digital spec sheet at live car meets requires manual effort.

### 1.2 Product Vision
**Nocturne Garage** is a dark-luxury, telemetry-first automotive build lookbook and interactive spec studio. It bridges car-meet culture with modern web engineering—combining high-craft editorial presentation, real Web Audio API exhaust playback, X-Ray blueprint inspection, 1v1 dyno comparisons, real-time cloud persistence, and AI-assisted build authoring and race engineering.

---

## 2. Target Audience & User Personas

| Persona | Goals & Pain Points | Core Features Used |
|---|---|---|
| **Build Owner / Enthusiast** | Wants a clean, shareable digital dossier/QR pass for their car at meets without repeating their mod list 20 times. | `+ Submit Build`, Gemini Photo Identifier, `03 // OWNER PASS` (3D flip + PNG export), Shareable `?build=` links |
| **Meet Visitor / Spectator** | Wants to explore builds by vibe, hear how different engines sound, and inspect exact aftermarket parts. | Mood Filters, Search/Sort, `01 // INSPECT & MODS`, `HOLD TO REV`, `Respect 🔥`, `Save` |
| **Track / Tuning Nerd** | Wants objective performance ratios (HP/ton, 0–100s, dyno curves) and tuning bottleneck analysis. | `02 // DYNO & TELEMETRY`, `1v1 Telemetry Battle` (`Compare`), `04 // AI ENGINEER` (Groq) |
| **Evaluator / Recruiter (Viva)** | Evaluates full-stack engineering depth, security boundaries, fallback resilience, and UI craftsmanship. | Preloader/Briefing tour, `Ctrl+K` Command Palette, Hybrid Cloud/Local persistence, Secure `/api/engineer` |

---

## 3. Scope & Feature Requirements

### 3.1 Functional Requirements

| ID | Feature | Requirement Details | Priority |
|---|---|---|---|
| **FR-01** | **Onboarding & Navigation** | Show a ~1.5s `PreloaderCurtain` on initial session load (skipped on `?build=` deep links) followed by a first-visit `WelcomeBriefing` modal (`nocturne_welcomed`). Provide a sticky glass `Navbar` with mood filters, dynamic build counts, `Submit Build`, utility toggles (`Film Grain`, `Sound`, `Welcome Guide`, `Command Palette`), and a right-edge `waypoint-rail`. | P0 |
| **FR-02** | **Mosaic Hero Showcase** | Render an interactive, draggable 3-row `EdgeBlurMarqueeHero` featuring the spotlight build (`Carbon 911 GT3 RS`, `#NG-004`) with direct `Inspect Dossier` and `Preview Exhaust` triggers. | P0 |
| **FR-03** | **Archive Discovery (Filter, Search, Sort, View)** | Filter builds by mood (`All Builds`, `2AM Highway`, `Touge`, `Track Weapon`, `Clean OEM+`), live-search across model/name/chassis/engine/mod strings, sort (`Default`, `Highest HP`, `Fastest 0–100`, `Lightest`, `Most Respected`), filter by `Saved`, and toggle `Editorial Grid` vs `Compact List`. | P0 |
| **FR-04** | **Dossier Lock-On Transition** | Playing `DossierTransition` (~850ms, skippable via `Esc`) between selecting a car card and opening `BuildModal`. | P1 |
| **FR-05** | **Inspect & X-Ray Blueprint Stage** | Display car photography with 3 scene lighting presets (`Tokyo Rain`, `Sodium Streetlamp`, `Dark Studio`), a toggleable/draggable `X-Ray Blueprint` `clipPath` overlay with per-car dynamic dimensions, and 5 clickable/keyboard-navigable (`←`/`→`) mod hotspots. | P0 |
| **FR-06** | **Real Exhaust Audio & Live Dyno** | Play real `/audio/*.ogg` recordings via Web Audio API (`Idle Rumble` loop + hold-to-`REV` up to per-car `redlineRpm` with rev-limiter bounce), driving a live `<canvas>` time-domain waveform, 18-LED shift light bar, and live SVG dyno curve cursor. Fall back to procedural `OscillatorNode` synthesis if an audio sample fails to decode. | P0 |
| **FR-07** | **Owner Pass (3D Collector Card)** | Render a mouse-tilting, 180° click-to-flip 3D pass with 3 selectable finishes (`Forged Carbon`, `Brushed Titanium`, `Midnight Obsidian`), spec bars, mod manifest, clipboard copy (`Copy Spec Sheet`, `Copy Build Link`), and client-side `1560×2230` PNG export (`Save Pass`). | P1 |
| **FR-08** | **1v1 Telemetry Battle (`CompareModal`)** | Select any 2 builds via card `VS` toggles to open a side-by-side comparison of HP, Weight, Power-to-Weight (`HP/T`), `0–100 km/h`, `Redline RPM`, and overlapping SVG power curves. | P1 |
| **FR-09** | **AI Auto-Builder & Car Photo Identification** | Inside `AddBuildDrawer`, accept a text prompt and/or uploaded car photo (`FileReader`), call `POST /api/engineer` (`action: "generate-build"`), and populate structured car specs + 5 custom mod hotspots via Gemini Vision / Groq fallback. | P0 |
| **FR-10** | **AI Race Engineer Chat** | Inside `BuildModal` (`04 // AI ENGINEER`), provide quick prompts and conversational Q&A calling `POST /api/engineer` (`action: "ask-engineer"`), grounded in the open car's exact HP, weight, redline, and 5 mods. | P0 |
| **FR-11** | **Real-Time Cloud Sync + Hybrid Fallback** | Sync user-submitted builds (`builds` collection) and live Respect counts (`buildLikes` collection) in real time via Firebase Firestore `onSnapshot`, while keeping the 6 core builds hardcoded in `src/data/builds.ts` and falling back to `localStorage` if Firebase is unconfigured. | P0 |
| **FR-12** | **Shareable Deep Links & Command Palette** | Sync open dossier state with `?build=<serial>` URL parameters (`history.replaceState`) with SPA rewrites (`vercel.json` / `netlify.toml`), and provide a global `Ctrl+K` / `Cmd+K` `CommandPalette`. | P1 |

---

## 4. Non-Functional Requirements

| Category | Requirement | Implementation Target |
|---|---|---|
| **Security** | Zero exposure of paid AI API keys (`GEMINI_API_KEY`, `GROQ_API_KEY`) in client JS bundles or Git history. | Keys kept strictly in `.env` (gitignored) and Vercel server env; accessed only by `api/engineer.ts` and dev middleware. |
| **Resilience** | App must remain 100% functional if AI keys, Firebase credentials, or network audio fail. | Deterministic offline `fallbackBuild`, `localStorage` persistence fallback, and procedural Web Audio oscillator fallback. |
| **Performance** | Zero-latency initial showcase render; image payloads safe for Firestore 1 MB document cap. | Core 6 builds bundled locally; uploaded images compressed on `<canvas>` to `max 800px` JPEG (`0.72` quality); audio preloaded on card hover. |
| **Compatibility** | Responsive across desktop (`>=1024px` 12-col showroom) and mobile (`<=760px`), plus restricted webviews. | Responsive CSS grids, `onPointerDown/Up` touch support, `document.execCommand('copy')` clipboard fallback, `prefers-reduced-motion` support. |

---

## 5. Core User Journeys

1. **First-Time Discovery Flow:** Preloader (`1.5s`) → `WelcomeBriefing` (`Explore Cars Now` or `Enter The Garage`) → Mosaic Hero → Scroll into `THE NIGHT RUNS` → Click car → `DossierTransition` (`850ms`) → `BuildModal` (`01` Inspect → `02` Dyno → `03` Owner Pass → `04` AI Engineer) → Curtain-Reveal `CinematicFooter`.
2. **AI Build Creation Flow:** `+ Submit Build` → Upload car photo or enter prompt → `Auto-Fill with AI` (`Gemini 2.5 Flash`) → Review/edit 5 AI hotspots → `ADD TO GARAGE` (Canvas compression → Firestore `addDoc` → real-time `onSnapshot` grid update).
3. **Deep-Link Share Flow:** Click `Share` in `BuildModal` → Copies `https://nocturne-garage.vercel.app/?build=NG-004` → Recipient opens link → Preloader skipped → `BuildModal` opens directly once `builds` hydrates.

---

## 6. Assumptions, Constraints & Future Roadmap

### Current Constraints
- **Firestore Test Mode / No User Auth:** Any visitor can currently submit builds or delete non-core builds (`!initialBuildIds.has(build.id)`). Production hardening requires Firebase Authentication + owner-scoped Firestore Security Rules.
- **Image Storage Size:** Base64-compressed JPEGs stored inside Firestore documents are capped by Firestore's 1 MB document limit (mitigated by client-side `800px` compression).
- **Audio Assets:** User-submitted builds reuse the 6 curated engine profile samples (`/audio/*.ogg`) rather than uploading custom audio recordings.

### Future Roadmap (v2.0)
- **Authentication & Ownership:** Google/GitHub sign-in via Firebase Auth so only build owners can edit/delete their cloud submissions.
- **Dedicated Object Storage:** Move uploaded images to Cloudinary or Firebase Storage/Supabase Storage for full-resolution gallery albums.
- **Live Car-Meet Check-In Map:** Geo-pinned midnight meet spots with live RSVP counts.
