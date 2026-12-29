# Low-Level Design (LLD) — Nocturne Garage

> **Runtime:** React 19.3 + TypeScript ~7.0 + Vite 8.4 + Tailwind CSS 4.3  
> **Codebase Root:** `nocturne-garage/`  

---

## 1. Module & Directory Map

| Path | Responsibility | Key Exports |
|---|---|---|
| `src/App.tsx` | Root state container, filtering/sorting, deep-link sync, modal orchestration | `App` |
| `src/App.css` | Application layout, showroom 12-col grid, collector card 3D/finish styles, responsive breakpoints | — |
| `src/index.css` | Tailwind v4 import (`@import "tailwindcss";`), base reset, custom scrollbar | — |
| `src/data/builds.ts` | Core domain types and 6 seeded showcase builds (`#NG-001` to `#NG-006`) | `Build`, `Mod`, `MoodTag`, `EngineProfile`, `initialBuilds` |
| `src/lib/firebase.ts` | Guarded Firebase App + Firestore initialization | `db`, `isCloudEnabled` |
| `src/lib/cloudGarage.ts` | Firestore `onSnapshot` subscriptions, mutations, and `localStorage` fallbacks | `subscribeToGarage`, `saveCloudBuild`, `deleteCloudBuild`, `subscribeToLikes`, `toggleCloudLike` |
| `src/utils/exhaustSynth.ts` | Web Audio sample + procedural synthesizer & preview controller | `ExhaustSynth`, `preloadAudio`, `previewExhaust`, `stopExhaust` |
| `src/utils/ai.ts` | Client RPC wrapper for `/api/engineer` | `requestEngineer`, `AiSource`, `GeneratedBuild`, `EngineerHistoryItem` |
| `src/utils/buildLinks.ts` | `?build=` URL serialization & lookup helpers | `buildLinkId`, `buildUrl`, `findBuildByLinkId` |
| `src/components/Navbar.tsx` | Fixed glass HUD, dynamic mood tabs with Framer `layoutId` & ripple, utility dock | `Navbar` |
| `src/components/BuildCard.tsx` | Archive card with pointer sheen, `VS` compare, `Save`, `Respect`, `Delete`, mini exhaust play | `BuildCard` |
| `src/components/BuildModal.tsx` | 4-tab Showroom (`inspect`, `dyno`, `pass`, `engineer`), X-Ray slider, Live Dyno, `ExhaustPanel` | `BuildModal` |
| `src/components/CollectibleCard.tsx` | 3D tilt/flip card, 3 material finishes, QR SVG, clipboard copy, Canvas PNG export | `CollectibleCard` |
| `src/components/CompareModal.tsx` | 1v1 stat winner bars & dual overlapping SVG power curves | `CompareModal` |
| `src/components/AddBuildDrawer.tsx` | Slide-over submission form, Canvas photo compression, Gemini AI auto-fill | `AddBuildDrawer` |
| `src/components/CommandPalette.tsx` | `Ctrl+K` / `Cmd+K` quick-jump search & global actions | `CommandPalette` |
| `src/components/DossierTransition.tsx` | 850ms lock-on shutter interstitial (`Esc` skippable) | `DossierTransition` |
| `src/components/WelcomeBriefing.tsx` | First-visit 4-tile guide modal (`nocturne_welcomed`) | `WelcomeBriefing` |
| `src/components/PreloaderCurtain.tsx` | 1.5s session intro curtain | `PreloaderCurtain` |
| `src/components/ui/motion-footer.tsx` | GSAP `ScrollTrigger` curtain-reveal footer + `MagneticButton` | `CinematicFooter` |
| `api/engineer.ts` | Vercel Serverless handler & Vite dev middleware logic | `handleEngineerRequest`, `default` |

---

## 2. Data Models & Database Schemas

### 2.1 TypeScript Domain Types (`src/data/builds.ts`)
```ts
export type MoodTag = '2AM Highway' | 'Touge' | 'Track Weapon' | 'Clean OEM+'
export type EngineProfile =
  | 'Rotary'
  | 'Inline-6'
  | 'Flat-6'
  | 'Inline-4 Turbo'
  | 'V6'
  | 'V8/V10'
  | 'Turbo 4'

export type Mod = {
  label: string
  brand: string
  spec: string
  note: string
}

export type Build = {
  id: string
  serial: string
  name: string
  chassis: string
  chassisCode?: string
  mood: MoodTag
  bodyColor: string
  accent: string
  engine: EngineProfile
  engineLabel: string
  idleRpm: number
  redlineRpm: number
  audioSrc: string
  image: string
  imagePosition?: string
  hp: number
  weight: number
  zeroToHundred: number
  power: number
  handling: number
  aero: number
  clout: number
  mods: Mod[]
  isCloud?: boolean
  cloudDocId?: string
}
```

### 2.2 Firestore Collections & Local Storage Keys

| Store | Collection / Key | Document / Value Shape | Operations |
|---|---|---|---|
| **Firestore** | `builds/{docId}` | All `Build` fields + `isCloud: true` + `createdAt: serverTimestamp()` | `onSnapshot(orderBy('createdAt', 'desc'))`, `addDoc`, `deleteDoc` |
| **Firestore** | `buildLikes/{buildId}` | `{ count: number }` | `onSnapshot`, `setDoc(..., { count: increment(±1) }, { merge: true })` |
| **localStorage** | `nocturne-garage-builds` | `Build[]` (fallback custom builds) | Read on boot & when `!isCloudEnabled` |
| **localStorage** | `nocturne_saved_builds` | `string[]` (bookmarked build IDs) | Toggled via `toggleSaved` |
| **localStorage** | `nocturne_liked_builds` | `string[]` (client-side like guard) | Toggled via `toggleRespect` |
| **localStorage** | `nocturne_likes` | `Record<string, number>` (offline like counts) | Used when `!isCloudEnabled` |
| **localStorage** | `nocturne_welcomed` | `'1'` | Suppresses auto-opening `WelcomeBriefing` after first visit |

---

## 3. Serverless API Contract (`POST /api/engineer`)

### 3.1 Action: `generate-build`
- **Request JSON:** `{ action: "generate-build", prompt?: string, imageBase64?: string, mimeType?: string }`
- **Provider Pipeline:**
  1. If `GEMINI_API_KEY` is present: calls `gemini-2.5-flash` (fallback `gemini-2.0-flash`) with `generationConfig: { responseMimeType: "application/json", responseSchema: buildSchema }` and optional `inline_data` base64 image.
  2. Else (or on error when no `imageBase64`): calls Groq `llama-3.3-70b-versatile` (fallback `openai/gpt-oss-20b`) enforcing the same JSON schema in the system message.
  3. Else: returns `fallbackBuild(prompt)`.
- **Response JSON (`200`):** `{ source: "gemini" | "groq" | "fallback", data: GeneratedBuild }`

### 3.2 Action: `ask-engineer`
- **Request JSON:** `{ action: "ask-engineer", build: Build, question: string, history?: EngineerHistoryItem[] }`
- **Provider Pipeline:**
  1. Injects car context (`chassis`, `name`, `hp`, `weight`, `redlineRpm`, and 5 `mods`) into the system prompt.
  2. Tries `GROQ_API_KEY` (`llama-3.3-70b-versatile` → `openai/gpt-oss-20b`), then `GEMINI_API_KEY`, then offline tuning tip string.
- **Response JSON (`200`):** `{ source: "groq" | "gemini" | "fallback", message: string }`

---

## 4. Key Component & Subsystem Algorithms

### 4.1 Web Audio DSP Pipeline (`ExhaustSynth` in `src/utils/exhaustSynth.ts`)
```mermaid
flowchart LR
    Idle["idleSource (AudioBufferSourceNode, loop: 0.12s..1.6s)"] -->|"idleGain (0.24)"| Filter["BiquadFilterNode (lowpass, Q=4)"]
    Rev["revSource (AudioBufferSourceNode, one-shot)"] -->|"revGain (0.55)"| Filter
    Osc["Fallback: Sawtooth + Triangle Oscillators"] -->|"per-harmonic gain"| Filter
    Filter --> Master["master (GainNode)"]
    Master --> Analyser["AnalyserNode (fftSize=512)"]
    Analyser --> Out["AudioContext.destination"]
```
- **RPM Mapping (`setRpm`):**
  - `ratio = clamp((rpm - idleRpm) / (redlineRpm - idleRpm), 0, 1)`
  - `idleSource.playbackRate = 0.88 + ratio * 0.26`
  - `revSource.playbackRate = 0.90 + ratio * 0.24`
  - `filter.frequency = 400 + ratio * 17600` Hz
- **Rev Limiter Bounce (`rev`):** When hold time `t >= 1` and `revHeld === true`, oscillates RPM between `redlineRpm - 72` and `redlineRpm` using `Math.abs(Math.sin((now - start) * 0.035)) * 72`.

### 4.2 Dyno Curve & Blueprint Telemetry Math (`BuildModal.tsx` & `CompareModal.tsx`)
- **Synthetic Power/Torque Curve (`curvePoint`):**
  - `ratio = clamp((rpm - 1000) / (redline - 1000), 0, 1)`
  - `hp = Math.round(peakHp * Math.sin(Math.PI * ratio * 0.78) * (1 - ratio * 0.16))`
  - `nm = Math.round(torque * Math.sin(Math.PI * ratio * 0.72) * (1 - ratio * 0.09))`
- **X-Ray Blueprint Clipping:** Controlled via CSS `clipPath: inset(0 ${100 - scan}% 0 0)` with dynamic per-car metrics derived from `build.weight`, `build.aero`, and `build.chassisCode`.

### 4.3 Client-Side Image Compression & PNG Pass Export
- **Upload Compression (`AddBuildDrawer.tsx`):** Scales any uploaded `FileReader` data URL so `max(width, height) <= 800px` on an offscreen `<canvas>` and serializes via `canvas.toDataURL('image/jpeg', 0.72)`.
- **Owner Pass Export (`CollectibleCard.tsx`):** Draws a `1560×2230` card frame, gradient backdrop, build photo, gradient fade, typography, 3 telemetry blocks, and 5 mods onto a `<canvas>`, then downloads `${build.id}-owner-pass.png`.

---

## 5. UI Layering (Z-Index Map)

| Layer (`z-index`) | Element | File |
|---|---|---|
| `z-0` (`fixed bottom-0`) | `CinematicFooter` (uncovered via GSAP `clipPath`) | `motion-footer.tsx` |
| `z-10` (opaque `#06070A`) | Main `<main>` wrapper (`overflow-x-clip`) | `App.tsx` |
| `z-30` / `z-35` | `waypoint-rail` & floating `scroll-utility` | `App.tsx` / `App.css` |
| `z-40` / `z-45` / `z-48` | `Navbar` (`.hud`), `.utility-bar`, `.compare-dock` | `Navbar.tsx` / `App.tsx` |
| `z-50` | `BuildModal` (`.showroom`) | `BuildModal.tsx` |
| `z-80` / `z-81` | `WelcomeBriefing`, `CompareModal`, `AddBuildDrawer` | Respective components |
| `z-90` / `z-92` / `z-95` | `DossierTransition`, `CommandPalette`, `PreloaderCurtain` | Respective components |
| `z-100` / `z-120` | `.film-grain` (`pointer-events-none`), `Toast` | `App.css` / `Toast.tsx` |

---

## 6. Key Runtime Sequences

### 6.1 AI Photo Auto-Build & Cloud Save
```mermaid
sequenceDiagram
    participant U as User
    participant D as AddBuildDrawer
    participant API as POST /api/engineer
    participant G as Gemini 2.5 Flash
    participant FS as Firestore (builds)

    U->>D: Upload car photo + click "Identify Uploaded Photo"
    D->>API: { action: "generate-build", imageBase64, mimeType }
    API->>G: Multimodal + responseSchema request
    G-->>API: Structured GeneratedBuild JSON (specs + 5 hotspots)
    API-->>D: { source: "gemini", data }
    D-->>U: Auto-fills form fields & 5 editable hotspots
    U->>D: Click "ADD TO GARAGE"
    D->>D: compressUploadedImage (<=800px JPEG 0.72)
    D->>FS: addDoc(collection(db, "builds"), payload)
    FS-->>D: onSnapshot updates build grid in real time
```

### 6.2 Deep-Link Hydration (`?build=NG-004`)
```mermaid
sequenceDiagram
    participant B as Browser
    participant V as Vercel Edge (vercel.json)
    participant A as App.tsx
    participant FS as Firestore

    B->>V: GET /?build=NG-004
    V-->>B: Serves /index.html (SPA rewrite)
    A->>A: Preloader skipped (?build present)
    A->>A: Check initialBuilds via findBuildByLinkId
    FS-->>A: onSnapshot hydrates custom/cloud builds
    A->>A: useEffect resolves deep link if custom build
    A-->>B: Opens BuildModal directly for target build
```
