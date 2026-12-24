# Nocturne Garage

Nocturne Garage is a production-ready, client-side automotive build archive. It presents curated cars as interactive dossiers with live telemetry, procedural exhaust audio, saved builds, search/sort controls, shareable deep links, and 1v1 comparisons.

## Features

- Interactive build archive with live search and HP, acceleration, and weight sorting
- Gemini vision + structured build generation in the Submit Build drawer
- Groq-powered Race Engineer chat in each Build Dossier
- Real-time Firebase Firestore builds and Respect counts with localStorage fallback
- Local saved garage using `localStorage`
- 1v1 telemetry battle modal with stat winners and overlapping dyno curves
- Shareable `?build=NG-004` dossier URLs
- Procedural exhaust synthesizer with root-relative `/audio/` assets
- Interactive build dossier, owner pass, and PNG export
- Responsive dark UI with film grain, motion, and reduced-motion support
- SPA rewrites for clean Vercel and Netlify deployments

## Tech Stack

- React 19 + TypeScript
- Vite 8
- Framer Motion
- Tailwind CSS 4 + custom CSS
- Lucide icons
- Web Audio API and Canvas
- `localStorage` for client-side persistence
- Serverless REST endpoint for secure AI API calls
- Firebase modular SDK with optional cloud persistence

No backend or database is used. Build data is hardcoded in `src/data/builds.ts`, and user-created builds and favorites persist only in the browser.

## Folder Structure

```text
src/
  components/       Build cards, dossier, comparison, owner pass, navigation
  data/             Hardcoded build and mod specifications
  utils/            Exhaust synth and deep-link helpers
  App.tsx           Application state and archive filters
  App.css           Application and component styling
api/
  engineer.ts       Secure Gemini/Groq serverless endpoint
src/lib/
  firebase.ts       Safe optional Firebase initialization
  cloudGarage.ts    Firestore subscriptions and local fallback
public/
  cars/             Root-relative car imagery
  audio/            Root-relative exhaust audio
```

## Local Setup

```bash
npm install
npm run dev
```

Vite serves the app locally at the URL shown in the terminal.

## AI Setup

Copy `.env.example` to `.env`, then paste your keys:

```env
GEMINI_API_KEY=your_gemini_api_key
GROQ_API_KEY=your_groq_api_key
```

Keys are read only by `api/engineer.ts` and the Vite dev middleware. They are never prefixed with `VITE_` and never bundled into the client. The app remains usable with no keys through its local template/offline fallback. The endpoint uses Gemini `gemini-2.5-flash` with `gemini-2.0-flash` fallback, plus Groq `llama-3.3-70b-versatile` with `openai/gpt-oss-20b` fallback.

## Firebase Cloud Setup

Paste the six `VITE_FIREBASE_*` values from your Firebase web app into `.env`. Firebase initialization is skipped when the API key or project ID is empty, so the app continues to use `localStorage` and the six showcase builds.

Firestore collections used by the app:

- `builds` — user-submitted build documents
- `buildLikes` — live Respect counts

The same `/api/engineer` endpoint runs during `npm run dev` and as a Vercel serverless function in production.

## Production Commands

```bash
npm run build
npm run preview
npm run lint
```

The production output is written to `dist/`. `vercel.json` and `netlify.toml` include SPA rewrite rules so deep links such as `/?build=NG-004` resolve to the app instead of returning a 404.
