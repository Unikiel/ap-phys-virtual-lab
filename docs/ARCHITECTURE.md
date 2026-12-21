# System Architecture

AP Physics Virtual Lab enforces strict separation between **headless physics simulation**, **procedural 3D visualization**, **curriculum metadata**, **UI chrome**, and **cloud persistence** so every physics model can be unit-tested analytically in Node (Vitest) with zero browser or WebGL dependencies.

---

## 1. Directory Layout

```text
ap-phys-virtual-lab/
├── api/                         # Vercel Functions (Node.js Fluid Compute)
│   ├── _db.ts                   # Lazy Neon Postgres client (@neondatabase/serverless)
│   ├── health.ts                # GET /api/health — runtime & DB readiness probe
│   ├── progress.ts              # GET/POST /api/progress — student progress & prompt responses
│   └── presets.ts               # GET/POST/DELETE /api/presets — saved custom lab parameters
├── db/
│   └── schema.sql               # Idempotent Neon Postgres schema (students, progress, presets)
├── docs/
│   ├── AP Physics 3D Virtual Lab Prompt.md  # Original project brief
│   ├── SPEC.md                  # Locked blueprint, stack, and staged delivery plan
│   ├── ARCHITECTURE.md          # This document
│   ├── HANDOFF.md               # Student ownership, transfer & deployment guide
│   ├── ced-alignment-table.json # Machine-auditable CED mapping (all 15 units)
│   ├── ced-alignment-table.csv  # Spreadsheet-auditable CED mapping (all 15 units)
│   └── ced-coverage-report.md   # Topic-by-topic coverage report (1.1–15.8)
├── scripts/
│   ├── migrate.mjs              # One-command Neon Postgres schema migration
│   └── export-ced.mjs           # Regenerates JSON/CSV alignment tables & coverage report
├── src/
│   ├── physics/                 # Pure TypeScript physics engines (zero React/Three imports)
│   │   ├── integrators.ts       # Fixed-timestep RK4 & semi-implicit Euler primitives
│   │   ├── unit3/
│   │   │   ├── springRamp.ts    # Lab 3.1 engine (Spring-Ramp, Potential Well, Gravity Well)
│   │   │   ├── springRamp.test.ts
│   │   │   ├── powerHoist.ts    # Lab 3.2 engine (Angled Force Pull, F-x Work, Power Winch)
│   │   │   └── powerHoist.test.ts
│   │   └── previewSolvers.ts    # Real-equation 2D live thumbnail solvers for all 15 units
│   ├── curriculum/              # College Board AP Physics 1 & 2 CED data & graph edges
│   │   ├── types.ts             # Strong types for Units, Topics, LOs, EKs, Labs, Prompts
│   │   ├── cedData.ts           # Complete 15-unit, 89-topic, 30-lab registry + cross-links
│   │   └── unit3Details.ts      # Detailed controls, equations & AP prompts for Lab 3.1 & 3.2
│   ├── materials/
│   │   └── proceduralPbr.ts     # Canvas-generated normal/roughness/albedo textures (steel, oak, slate, rubber)
│   ├── scenes/                  # Three.js / R3F 3D visualizers (reads state from src/physics)
│   │   ├── HeroScene3D.tsx      # Full-screen interactive homepage 3D physics apparatus
│   │   ├── StudioRig.tsx        # Reusable studio lighting, shadows, scale floor & camera presets
│   │   ├── VectorArrow3D.tsx    # True-scaled 3D physical vector arrow with floating label
│   │   └── unit3/
│   │       ├── SpringRampScene.tsx
│   │       └── PowerHoistScene.tsx
│   ├── components/
│   │   ├── Navbar.tsx           # Global navigation + theme toggle + Neon sync badge
│   │   ├── MathFormula.tsx      # KaTeX renderer for official AP equation sheet formulas
│   │   ├── LiveCharts.tsx       # High-FPS Canvas plots (time-series, F-x area integral, LOL bars)
│   │   ├── LabPromptsPanel.tsx  # Collapsible 3-prompt AP Science Practice flow
│   │   ├── UnitPreviewCanvas.tsx# Real-equation 2D Canvas live simulator for homepage cards
│   │   └── LabWorkspace.tsx     # Shared per-lab studio shell (controls, playback, drift meter)
│   ├── pages/
│   │   ├── HomePage.tsx         # 3D Hero + Course entry + Scroll-driven 15-unit previews
│   │   ├── ThoughtMapPage.tsx   # D3 progressive semantic-zoom Concept Navigator
│   │   ├── LabPage.tsx          # Lazy-loaded lab route (Unit 3 live + planned-unit briefs)
│   │   └── AuditPage.tsx        # In-app interactive CED Alignment Table & Coverage viewer
│   ├── store/
│   │   └── progressStore.tsx    # Local-first state + debounced Neon sync via /api/*
│   ├── App.tsx
│   └── main.tsx
├── vercel.json
└── vite.config.ts
```

---

## 2. Physics Decoupling & Fixed-Timestep Loop

```text
  requestAnimationFrame (variable 30–144 Hz)
          │
          ▼
  accumulator += min(frameDt, 0.05) * timeScale   (1.0x or 0.25x)
          │
          ▼
  while (accumulator >= FIXED_DT) {               (e.g., FIXED_DT = 1/240 s)
    state = stepPhysics(state, params, FIXED_DT)  (RK4 / Semi-Implicit Euler)
    accumulator -= FIXED_DT
  }
          │
          ▼
  Three.js Scene reads immutable/ref state → updates parametric meshes & 3D vectors
  Canvas Graphs sample ring buffer → renders 60 FPS x-t, v-t, F-x, and LOL energy bars
```

- **Real-time parameter reactivity:** Parameters live in a mutable ref synchronized with React state. When a student drags a slider (e.g., spring constant $k$, mass $m$, ramp incline $\theta$, applied force $F$, kinetic friction $\mu_k$), the next physics substep—and even when paused, the procedural geometry and live substituted equations—reflect the new parameter immediately.
- **Conservation drift metric:** When all dissipative toggles (friction, drag) are off, the solver tracks $E_0 = K_0 + U_0$ at launch (or at the last parameter change) and computes:
  $$\text{Drift \%} = \frac{|E(t) - E_0|}{\max(|E_0|, 10^{-6})} \times 100\%$$

---

## 3. Local-First + Neon Postgres Sync (Vercel Functions)

```text
  Browser (React)
     ├── Instant read/write ──► localStorage (works 100% offline)
     └── Async sync ──► /api/progress & /api/presets (Vercel Functions, Node.js)
                              │
                              ├── If DATABASE_URL set ──► Neon Postgres (@neondatabase/serverless)
                              └── If DATABASE_URL unset ─► Returns { mode: "local-only" } (200 OK)
```

- Students need **zero login** to start learning: a stable anonymous `session_id` (UUID v4) is generated in `localStorage` and can be copied/restored across devices from the sync status popover.
- If a developer or student runs `pnpm dev` locally without a Neon database connected, the app degrades gracefully to `local-only` mode with no console errors or blocked features.

---

## 4. WebGL Context Budget Strategy

Browsers typically cap concurrent WebGL contexts at 8–16. Rendering 15 separate Three.js `<Canvas>` elements on the homepage would trigger `WARNING: Too many active WebGL contexts` and black canvases.

- **Homepage Hero:** Uses 1 dedicated Three.js WebGL context (with automatic low-power / `prefers-reduced-motion` / WebGL-unavailable 2D fallback).
- **15 Unit Preview Cards:** Use lightweight 60 FPS HTML5 2D Canvas solvers (`src/physics/previewSolvers.ts`) driven by real physical equations and paused automatically via `IntersectionObserver` when scrolled off-screen.
- **Lab Routes:** Each 3D lab scene is lazy-loaded via `React.lazy` and mounts a single full-resolution Three.js `<Canvas>` with procedural PBR textures and studio lighting.

---

## 5. Adding a New Unit Lab (Contributor / Student Guide)

1. **Create headless solver** in `src/physics/unitX/<labName>.ts` with `createInitialState`, `step`, `computeDerived`, and `computeConservationDrift`.
2. **Add analytical unit tests** in `src/physics/unitX/<labName>.test.ts` and verify via `pnpm test`.
3. **Create procedural 3D scene** in `src/scenes/unitX/<LabScene>.tsx` reusing `StudioRig`, `VectorArrow3D`, and `proceduralPbr`.
4. **Register controls, AP equations, and 3 AP Science Practice prompts** in `src/curriculum/` and link the lab ID in `src/pages/LabPage.tsx`.
5. **Run `pnpm ced:export`** to regenerate the auditable CED JSON/CSV tables and coverage report.
