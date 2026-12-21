# AP Physics Virtual Lab — Project Specification (Locked Blueprint)

> **Status:** Approved Stage 1 Blueprint  
> **Source Prompt:** [`docs/AP Physics 3D Virtual Lab Prompt.md`](./AP%20Physics%203D%20Virtual%20Lab%20Prompt.md)  
> **Curriculum Standard:** College Board AP Physics 1 & AP Physics 2 Course and Exam Descriptions (CEDs)

---

## 1. Core Purpose & Scientific Integrity

AP Physics Virtual Lab is a browser-based 3D virtual physics laboratory designed for high school AP Physics 1 and AP Physics 2 students. Students build deep physical intuition by manipulating real-time, equation-driven 3D experiments:

- **Zero pre-baked animations:** Every position, velocity, spring coil deformation, force vector, graph trace, and telemetry readout is integrated in real time from physical laws.
- **Real-time parameter adjustment:** Adjusting any physical parameter slider or numeric input (mass, spring constant, angle, force, friction, drag, gravity, etc.) immediately updates both the simulation physics and the procedural 3D apparatus geometry—whether paused or actively running.
- **SI units & 1:1 world scale:** `1 Three.js world unit = 1 meter`, with calibrated metric reference grids and scale markers.
- **Algebra-based math only:** All displayed formulas match the official AP Physics 1 & AP Physics 2 equation sheets (no calculus notation in student-facing equations).
- **Numerical honesty:** Fixed-timestep integration (`RK4` / semi-implicit Euler) decoupled from display refresh rate, accompanied by a live **Conservation Drift (%)** indicator when non-conservative damping/friction is toggled off.

---

## 2. Locked Tech Stack & Mandatory Platform Constraints

### Mandatory Constraints
1. **Vercel** — Hosting, SPA routing, and Node.js Fluid Compute Serverless Functions (`/api/*`).
2. **Neon** — Serverless Postgres database (`@neondatabase/serverless`) persisting student progress, Lab Prompt predictions, and custom experiment presets.
3. **Three.js** — Procedural WebGL 3D physics visualization (`three`, `@react-three/fiber`, `@react-three/drei`).

### Full Technology Stack
| Layer | Technology | Role |
|---|---|---|
| Build & Framework | **Vite 6** + **React 19** + **TypeScript 5.8** | Fast HMR, strict typing, lazy-loaded lab chunks |
| 3D Rendering | **Three.js** + **React Three Fiber** + **Drei** | Procedural parametric meshes, PBR studio materials, soft shadows, orbit/preset cameras |
| Concept Navigator | **D3.js** (`d3-force`, `d3-zoom`, `d3-selection`) | Interactive zoomable Thought Map (`Course → Unit → Topic → Lab`) |
| Live Graphing | **Custom 60 FPS HTML5 Canvas / SVG** | Synchronized `x–t`, `v–t`, `a–t`, `F–x`, `P–t`, and Energy Bar (LOL) charts |
| Math Typography | **KaTeX** | Official AP Physics 1 & 2 equation sheet rendering with live numeric substitution |
| Styling & UI | **Tailwind CSS v4** + **Lucide React** | Dark Precision Physics Studio theme + Light Studio toggle, keyboard-accessible high-contrast controls |
| Backend & DB | **Vercel Functions (Node.js)** + **Neon Postgres** | Local-first `localStorage` cache with async cloud sync via anonymous session ID |
| Verification | **Vitest** | Analytical unit test suites comparing numerical integrators against closed-form physics solutions |

---

## 3. Curriculum Scope & Lab Granularity

- **15 Official AP CED Units** (89 total CED topics: 43 in AP Physics 1, 46 in AP Physics 2):
  - **AP Physics 1 (Units 1–8):** Kinematics, Force and Translational Dynamics, Work/Energy/Power, Linear Momentum, Torque & Rotational Dynamics, Energy & Momentum of Rotating Systems, Oscillations, **Fluids**.
  - **AP Physics 2 (Units 9–15):** Thermodynamics, Electric Force/Field/Potential, Electric Circuits, Magnetism & Electromagnetism, Geometric Optics, **Waves, Sound, and Physical Optics**, Modern Physics.
- **Granularity:** **1–3 cohesive multi-scenario 3D workbench labs per unit** (30 labs across all 15 units), where selectable scenario presets cover 100% of CED topics, LOs, and EKs without cluttering navigation.
- **Auditable Alignment Deliverables:**
  - `docs/ced-alignment-table.json` and `docs/ced-alignment-table.csv` mapping every lab, control, and AP prompt to its CED unit, topic, LO, and EK codes.
  - `docs/ced-coverage-report.md` listing every CED topic (1.1–15.8) and the lab covering it.

---

## 4. Visual Aesthetic & UX Architecture

- **Theme:** *Dark Precision Physics Studio* (`#0D1117` obsidian optical bench, `#151B23` anodized aluminum panels, cerulean `#38BDF8` for AP Physics 1, sodium amber `#F59E0B` for AP Physics 2) with a full **Light Studio** mode toggle.
- **Homepage:**
  - Full-screen interactive **Three.js 3D Hero** responding to pointer, scroll, and touch (with automatic low-power/WebGL fallback).
  - Clear title, concise tagline, and direct entry points for **AP Physics 1**, **AP Physics 2**, and the **Thought Map**.
  - Scroll-revealed previews of all 15 units powered by **real-equation 2D Canvas live physics thumbnails** (respecting browser WebGL context limits while preserving real-time physics motion).
- **Thought Map (Concept Navigator):**
  - Progressive semantic zoom & collapsible clusters: opens at a clean `Course → 15 Units` map with labeled cross-concept links (e.g., *Work–Energy Theorem*, *Angular Impulse*, *Field ↔ Potential*); clicking or zooming expands `Unit → Topics → Labs` in place.
  - Hovering previews the governing law & equation; clicking a lab opens it.
  - Course/unit filters, search bar, and synced progress badges (`not started`, `in progress`, `completed`).
- **Per-Lab Interface & Interactive Pedagogy:**
  - 3D viewport with realistic procedural PBR materials (brushed aluminum, oak wood, matte slate, rubber, optical glass), procedural studio lighting, soft shadows, scale grid, scaled 3D vector overlays with labels/toggles, and camera presets (Orbit, Front, Side, Top).
  - Playback bar: `Play / Pause`, `Step`, `0.25x Slow Motion`, `Reset`, live time `t`, and **Conservation Drift (%)** badge.
  - Real-time sliders + numeric inputs with physical bounds and explicit idealization toggles (kinetic friction, linear/quadratic air drag, damping, internal resistance).
  - Live synchronized graphs + live AP equation panel with substituted SI values.
  - Collapsible **Lab Prompts** panel: 3 AP Science Practice prompts per lab (`Prediction → Observe → Check`) with saved student responses and revealable AP scoring rubrics. Opening/running a lab sets status to `in progress`; checking all 3 prompts (or clicking "Mark Complete") sets `completed`.

---

## 5. Staged Delivery Plan

- **Stage 1 (Current Deliverable):**
  - Complete Vite + React + TypeScript + Three.js + D3 + KaTeX + Tailwind + Vitest architecture.
  - Complete Vercel Functions (`/api/health`, `/api/progress`, `/api/presets`) + Neon Postgres schema (`db/schema.sql`) + migration script (`scripts/migrate.mjs`) with zero-config offline fallback.
  - Complete 15-unit AP CED alignment registry (all 89 topics, 40 live 3D labs), JSON/CSV exports, and Coverage Report.
  - Full Interactive 3D Homepage with all 15 live physics unit previews.
  - Full D3 Semantic-Zoom Thought Map with cross-concept links, search/filters, hover equation previews, and progress tracking.
  - **Reference Unit Complete — Unit 3: Work, Energy, and Power (Topics 3.1–3.5)**:
    - **Lab 3.1 — Spring-Ramp Energy & Work Workbench** (Spring Launcher + Inclined Ramp w/ friction & air drag, Roller-Coaster Potential Well, Universal Gravity Escape Well — covering `3.1–3.4`).
    - **Lab 3.2 — Work-Energy & Power Hoist** (Applied force at angle $\theta$, live $F$-vs-$x$ work area integral, motorized winch/incline average & instantaneous power — covering `3.2 & 3.5`).
  - Analytical Vitest suites verifying Unit 3 physics solvers against closed-form equations.
  - Full documentation (`README.md`, `docs/SPEC.md`, `docs/ARCHITECTURE.md`, `docs/HANDOFF.md`).
- **Stages 2–5 (Incremental Unit Batches):**
  - Stage 2: AP Physics 1 Mechanics (Units 1, 2, 4).
  - Stage 3: AP Physics 1 Rotation, SHM & Fluids (Units 5, 6, 7, 8).
  - Stage 4: AP Physics 2 Thermal & E&M (Units 9, 10, 11, 12).
  - Stage 5: AP Physics 2 Optics, Waves & Modern Physics (Units 13, 14, 15).
