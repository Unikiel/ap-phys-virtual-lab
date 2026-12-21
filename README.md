# AP Physics Virtual Lab — Interactive 3D Physics 1 & 2

**Real-time, equation-driven 3D physics laboratory aligned with the College Board AP Physics 1 & AP Physics 2 Course and Exam Descriptions (CEDs).**

Every motion, spring deformation, vector arrow, energy bar, and graph trace is computed live from algebra-based physical laws—never pre-baked animations.

---

## Key Features

- **Strict AP CED Alignment (15 Units, 89 Topics):** Covers AP Physics 1 (Units 1–8, including Fluids) and AP Physics 2 (Units 9–15, including Waves, Sound, and Physical Optics), with official LO/EK codes and AP equation-sheet notation.
- **Procedural 3D Physics Studio (Three.js):** Parametric Three.js geometry linked directly to physical state variables (`1 unit = 1 m`), procedural PBR materials (brushed aluminum, oak wood, matte slate, rubber, optical glass), soft shadows, scaled 3D force/velocity vectors, and Orbit/Front/Side/Top camera presets.
- **Real-Time Parameter Manipulation:** Drag sliders or type exact SI values mid-simulation to watch geometry, forces, vectors, live substituted KaTeX equations, and 60 FPS graphs respond instantaneously.
- **Numerical Integrity & Idealization Controls:** Fixed-timestep RK4 / semi-implicit Euler solvers decoupled from frame rate, live **Conservation Drift (%)** readouts, and explicit toggles for kinetic friction and air drag.
- **Interactive 3D Homepage:** Full-screen pointer- and scroll-reactive Three.js physics showcase + 15 scroll-revealed unit cards powered by real-equation live 2D Canvas mini-simulations.
- **D3 Semantic-Zoom Thought Map:** Interactive Concept Navigator (`Course → Unit → Topic → Lab`) with labeled cross-concept links, hover equation previews, search/course/unit filters, and progress badges.
- **AP Science Practice Lab Prompts:** Interactive `Prediction → Observe → Check` prompts per lab with AP scoring rubrics and automatic progress tracking.
- **Local-First + Neon Postgres Cloud Sync:** Instant offline `localStorage` caching seamlessly synced to Neon Postgres through Vercel Functions with zero login friction.

---

## Locked Tech Stack

- **Frontend:** Vite 6 · React 19 · TypeScript 5.8 · Tailwind CSS v4 · KaTeX · Lucide Icons
- **3D Visualization:** **Three.js** (`three`, `@react-three/fiber`, `@react-three/drei`)
- **Concept Graph:** **D3.js** (`d3-force`, `d3-zoom`)
- **Backend & Hosting:** **Vercel** (Static SPA + Node.js Fluid Compute Functions in `/api/*`)
- **Database:** **Neon** Serverless Postgres (`@neondatabase/serverless`)
- **Verification:** **Vitest** analytical physics unit test suite

---

## Curriculum & Delivery Status

| Deliverable | Status | Location |
|---|---|---|
| Full 15-Unit AP Physics 1 & 2 CED Registry (89 topics, 40 topic-driven labs) | Complete | `src/curriculum/cedData.ts` |
| Auditable CED Alignment Table (JSON & CSV) | Complete | `docs/ced-alignment-table.json`, `docs/ced-alignment-table.csv` |
| 15-Unit CED Coverage Report | Complete | `docs/ced-coverage-report.md` |
| Interactive 3D Homepage (3 Live Modes) + 15 Unit Previews | Complete | `src/pages/HomePage.tsx`, `src/scenes/HeroScene3D.tsx` |
| D3 Semantic-Zoom Thought Map | Complete | `src/pages/ThoughtMapPage.tsx` |
| **Unit 1 — Kinematics (Labs 1.1 & 1.2, Topics `1.1–1.5`)** | Live 3D | `src/physics/unit1/`, `src/scenes/unit1/` |
| **Unit 2 — Force & Translational Dynamics (Labs 2.1–2.4, Topics `2.1–2.9`)** | Live 3D | `src/physics/unit2/`, `src/scenes/unit2/` |
| **Unit 3 — Work, Energy, and Power (Labs 3.1 & 3.2, Topics `3.1–3.5`)** | Live 3D | `src/physics/unit3/`, `src/scenes/unit3/` |
| **Unit 4 — Linear Momentum (Labs 4.1 & 4.2, Topics `4.1–4.4`)** | Live 3D | `src/physics/unit4/`, `src/scenes/unit4/` |
| **Unit 5 — Torque & Rotational Dynamics (Labs 5.1–5.3, Topics `5.1–5.6`)** | Live 3D | `src/physics/unit5/`, `src/scenes/unit5/` |
| **Unit 6 — Energy & Momentum of Rotating Systems (Labs 6.1–6.3, Topics `6.1–6.6`)** | Live 3D | `src/physics/unit6/`, `src/scenes/unit6/` |
| **Unit 7 — Oscillations / SHM (Labs 7.1 & 7.2, Topics `7.1–7.4`)** | Live 3D | `src/physics/unit7/`, `src/scenes/unit7/` |
| **Unit 8 — Fluids (Labs 8.1 & 8.2, Topics `8.1–8.4`)** | Live 3D | `src/physics/unit8/`, `src/scenes/unit8/` |
| **Unit 9 — Thermodynamics (Labs 9.1–9.3, Topics `9.1–9.6`)** | Live 3D | `src/physics/unit9/`, `src/scenes/unit9/` |
| **Unit 10 — Electric Force, Field, and Potential (Labs 10.1–10.3, Topics `10.1–10.7`)** | Live 3D | `src/physics/unit10/`, `src/scenes/unit10/` |
| **Unit 11 — Electric Circuits (Labs 11.1–11.3, Topics `11.1–11.8`)** | Live 3D | `src/physics/unit11/`, `src/scenes/unit11/` |
| **Unit 12 — Magnetism & Electromagnetism (Labs 12.1 & 12.2, Topics `12.1–12.4`)** | Live 3D | `src/physics/unit12/`, `src/scenes/unit12/` |
| **Unit 13 — Geometric Optics (Labs 13.1 & 13.2, Topics `13.1–13.4`)** | Live 3D | `src/physics/unit13/`, `src/scenes/unit13/` |
| **Unit 14 — Waves, Sound, and Physical Optics (Labs 14.1–14.4, Topics `14.1–14.9`)** | Live 3D | `src/physics/unit14/`, `src/scenes/unit14/` |
| **Unit 15 — Modern Physics (Labs 15.1–15.3, Topics `15.1–15.8`)** | Live 3D | `src/physics/unit15/`, `src/scenes/unit15/` |
| Analytical Physics Verification Tests (Vitest, All 15 Units / 40 Live Labs) | Complete | `src/physics/unit*/*.test.ts` |
| Vercel Functions + Neon Postgres Schema & Sync | Complete | `api/*.ts`, `db/schema.sql`, `scripts/migrate.mjs` |

---

## Quick Start

### 1. Install & Run Locally
```bash
pnpm install
pnpm dev
```
Open `http://localhost:5173`. The app works immediately offline using local persistence.

### 2. Run Analytical Physics Tests & Build
```bash
pnpm test        # Compare numerical integrators against exact analytical AP equations
pnpm typecheck   # Strict TypeScript check (frontend + Vercel API)
pnpm build       # Production bundle
```

### 3. Optional: Connect Neon Postgres Locally
```bash
cp .env.example .env.local
# Add your Neon DATABASE_URL to .env.local
pnpm db:migrate
```

---

## Deploying & Transferring Ownership

Designed for effortless handoff to a student or educator:
1. Fork or transfer the repository to the target GitHub account.
2. Import the repository into **Vercel** (zero-config via `vercel.json`).
3. Attach **Neon Serverless Postgres** from the Vercel Marketplace Storage tab.
4. Run `pnpm db:migrate` (or paste `db/schema.sql` into Neon SQL Editor).

See **[`docs/HANDOFF.md`](./docs/HANDOFF.md)** for the full step-by-step transfer checklist, **[`docs/SPEC.md`](./docs/SPEC.md)** for the locked specification, and **[`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md)** for the technical design.

---

## License

MIT — built for AP Physics students and educators.
