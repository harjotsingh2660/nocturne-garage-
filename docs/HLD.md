# High-Level Design (HLD) — Nocturne Garage

> **Architecture Style:** Serverless Jamstack / Hybrid Client-Cloud Single-Page Application (SPA)  
> **Hosting:** Vercel (`dist/` Static Edge CDN + `/api/engineer` Node/Web Serverless Function)  

---

## 1. System Architecture Overview

Nocturne Garage separates presentation, real-time audio/canvas synthesis, cloud persistence, and secret AI inference across four clear boundaries:

```mermaid
flowchart TB
    User["User Browser (Desktop / Mobile)"] -->|"HTTPS GET /"| CDN["Vercel Edge CDN (dist/ React 19 SPA)"]
    User -->|"AudioContext / Canvas"| ClientMedia["Client Media Engine (Web Audio + HTML5 Canvas)"]
    CDN -->|"HTTPS POST /api/engineer"| API["Vercel Serverless Function (api/engineer.ts)"]
    CDN <-->|"WebSocket / HTTPS (onSnapshot, addDoc)"| Firestore["Firebase Firestore (builds & buildLikes)"]
    CDN <-->|"Fallback Read/Write"| LocalStore["Browser localStorage (Offline / Unconfigured Fallback)"]
    API -->|"GEMINI_API_KEY"| Gemini["Google Gemini API (gemini-2.5-flash -> 2.0-flash)"]
    API -->|"GROQ_API_KEY"| Groq["Groq Cloud API (llama-3.3-70b-versatile -> gpt-oss-20b)"]
```

---

## 2. Subsystem Responsibilities

### 2.1 Presentation & Choreography Layer (`src/`)
- **SPA Shell (`App.tsx`):** Coordinates global filter/search/sort state, active dossier & deep-link sync (`?build=`), comparison queue (`compareIds`), preloader/welcome overlays, and toast feedback.
- **Motion & Graphics Stack:**
  - **Framer Motion:** Layout transitions (`layoutId="activeMoodPill"`), modal entrances, 3D `useSpring` card tilt & 180° flip, and scroll-linked hero parallax (`useScroll` / `useTransform`).
  - **GSAP + ScrollTrigger:** Powers the bottom `CinematicFooter` curtain reveal (`clipPath` scrub) and `MagneticButton` pointer physics.
  - **Static Assets (`public/`):** Root-relative `/cars/*.jpg` photography and `/audio/*.ogg` real exhaust samples served directly from Edge CDN.

### 2.2 Real-Time Audio & Telemetry Subsystem (`src/utils/exhaustSynth.ts`)
- Operates completely client-side using the **Web Audio API**.
- Decodes and caches `/audio/*.ogg` files once per session (`audioCache`) and routes playback through a `BiquadFilterNode` (low-pass) and `AnalyserNode` (`fftSize = 512`) so UI waveforms and RPM curves remain tightly synchronized with real audio frequencies.
- Automatically falls back to multi-harmonic `OscillatorNode` synthesis if an audio sample cannot be fetched or decoded.

### 2.3 Secure AI Gateway Subsystem (`api/engineer.ts` + `vite.config.ts`)
- Exposes a single unified endpoint: `POST /api/engineer` supporting `action: "generate-build"` and `action: "ask-engineer"`.
- **Environment Parity:**
  - In **Production (Vercel)**, `vercel.json` routes `/api/(.*)` directly to the serverless function `api/engineer.ts`, while non-file routes fall back to `/index.html`.
  - In **Local Development (`npm run dev`)**, a custom Vite plugin (`engineerApiPlugin` in `vite.config.ts`) reads `.env` via `loadEnv` and invokes `handleEngineerRequest` directly on `/api/engineer`, eliminating the need for a separate backend server locally.
- **Multi-Provider Fallback Chain:**
  - `generate-build`: Gemini Vision/JSON (`gemini-2.5-flash` → `gemini-2.0-flash`) → Groq JSON (text-only) → deterministic `fallbackBuild`.
  - `ask-engineer`: Groq (`llama-3.3-70b-versatile` → `openai/gpt-oss-20b`) → Gemini Text → offline setup guidance.

### 2.4 Hybrid Cloud Persistence Subsystem (`src/lib/firebase.ts` & `src/lib/cloudGarage.ts`)
- **Zero-Crash Boot:** `initialBuilds` (6 showcase builds in `src/data/builds.ts`) are bundled into the client so the home gallery renders immediately without waiting on network I/O.
- **Real-Time Sync:** When `VITE_FIREBASE_API_KEY` and `VITE_FIREBASE_PROJECT_ID` are set (`isCloudEnabled = true`), the client establishes two `onSnapshot` listeners:
  1. `builds` collection (ordered by `createdAt` desc) merged on top of `initialBuilds`.
  2. `buildLikes` collection tracking atomic community Respect counts.
- **Graceful Degradation:** If Firebase is unconfigured or a Firestore subscription errors, the app seamlessly reads/writes `localStorage`.

---

## 3. Security & Trust Boundaries

| Asset / Key | Storage Location | Exposure | Protection Mechanism |
|---|---|---|---|
| `GEMINI_API_KEY`, `GROQ_API_KEY` | `.env` (local) / Vercel Server Env | **Server-only** (never bundled into `dist/`) | No `VITE_` prefix; `.gitignore` excludes `.env*`; accessed exclusively inside `api/engineer.ts`. |
| `VITE_FIREBASE_*` | `.env` (local) / Vercel Env | **Public Client Bundle** (expected by Firebase SDK) | Protected at database edge via Firebase Firestore Security Rules & payload validation. |
| User Uploaded Photos | Browser Canvas → Firestore Doc | Compressed JPEG (`<= 800px`, `0.72` quality) | Keeps document payload well below Firestore's 1 MB hard cap without external storage credentials. |

---

## 4. Deployment & Routing Topology

```mermaid
flowchart LR
    GitHub["GitHub Repo (harjotsingh2660/nocturne-garage-)"] -->|"Auto CI/CD on Push"| VercelBuild["Vercel Build (tsc -b && vite build -> dist/)"]
    VercelBuild -->|"Static Assets"| Edge["Vercel Global CDN (/cars, /audio, index.html)"]
    VercelBuild -->|"Serverless Bundle"| Fn["Node Serverless (/api/engineer)"]
    VercelEnv["Vercel Env Vars (8 Keys)"] --> Edge
    VercelEnv --> Fn
```

- **SPA Rewrite Rules:** Both `vercel.json` and `netlify.toml` rewrite deep links (e.g., `/?build=NG-004`) to `/index.html` while preserving static filesystem assets and `/api/*` endpoints.

---

## 5. Failure Modes & Resilience Matrix

| Failure Scenario | System Behavior | User Impact |
|---|---|---|
| Gemini API 404/429/Timeout (text prompt) | Automatically retries `gemini-2.0-flash`, then falls back to Groq, then `fallbackBuild`. | Form still populates with `Local template` badge. |
| Groq API Unavailable | Automatically falls back to Gemini text generation, then offline tip string. | Race Engineer remains responsive. |
| Firebase Env Missing / Network Blocked | `isCloudEnabled` evaluates `false`; `onSnapshot` error handler switches to `readLocalBuilds()`. | 6 core builds + local submissions & likes continue working. |
| `.ogg` Audio Decode Failure (browser codec) | `decodeAudio` returns `null`; `ExhaustSynth` invokes `setupProcedural()`. | Synthesized engine harmonics still play & drive waveform. |
| Restricted Clipboard (iframe / WebView) | `navigator.clipboard.writeText` failure triggers hidden `<textarea>` + `document.execCommand('copy')`. | Copy buttons still succeed with toast confirmation. |
