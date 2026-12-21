Build a browser-based 3D virtual physics lab for high school students that shows the real physical laws of AP Physics 1 and AP Physics 2 precisely. The content must align strictly with the College Board AP Physics 1 and AP Physics 2 Course and Exam Descriptions (CEDs), which will be used to verify it.

## Core Purpose
Students build intuition by watching real physics laws drive 3D models. Every motion, deformation, field, and readout must be computed from physical equations in real time. Do not use pre-baked or hardcoded animations.

## Curriculum Scope (Strict CED Alignment)
Organize all content by the official CED units. Do not add topics that are outside the CED, and do not leave out any CED topic.

AP Physics 1
1. Kinematics
2. Force and Translational Dynamics
3. Work, Energy, and Power
4. Linear Momentum
5. Torque and Rotational Dynamics
6. Energy and Momentum of Rotating Systems
7. Oscillations
8. Fluids

AP Physics 2
9. Thermodynamics
10. Electric Force, Field, and Potential
11. Electric Circuits
12. Magnetism and Electromagnetism
13. Geometric Optics
14. Waves, Sound, and Physical Optics
15. Modern Physics

For each lab, include:
- The CED unit number, topic number, and learning objective (LO) and essential knowledge (EK) codes it covers
- Algebra-based math only, matching the AP Physics 1 and 2 level (no calculus)
- Equations written the way they appear on the AP Physics 1 and 2 equation sheets
- An alignment table (CSV or JSON) that maps every lab, control, and question to its CED codes, so content can be audited against the CED

## 3D Physics Visualization
- Render with Three.js (WebGL). Build all physics objects procedurally in code, with parametric geometry linked to physical variables. For example, spring coils stretch with displacement, field lines come from Coulomb's law, and light rays follow Snell's law.
- Use real SI units and a consistent world scale (1 unit = 1 m), with a visible scale reference.
- Use a stable fixed-time-step integrator (semi-implicit Euler or RK4), kept separate from rendering frame rate.
- Use realistic PBR materials and textures (metal, wood, glass, rubber), soft shadows, and environment lighting. Avoid a flat, low-poly, or plastic look.
- Overlay 3D vectors scaled to their true values (velocity, acceleration, forces, momentum, torque, field vectors), with labels and on/off toggles.
- Camera: orbit, zoom, pan, and preset views (front, side, top), so 2D projections such as x–t motion and free-body diagrams can be compared with the 3D scene.
- Optional: decorative environment assets made in Blender and exported as glTF/GLB. These must never control the physics.

## Per-Lab Interface
- Live graphs synchronized with the 3D scene (for example x–t, v–t, and a–t plots, energy bar charts, and P–V diagrams)
- Sliders and numeric inputs with physically sensible limits
- Playback controls: Play, Pause, Step, 0.25x slow motion, and Reset
- Live equation panel that substitutes the current values into the equations
- Conservation check: when friction or damping is off, show energy or momentum drift as a percentage
- Clearly stated idealizations, with toggles for real-world effects (friction, drag, damping, internal resistance)
- A collapsible "Lab Prompts" panel with 3 prediction-and-observation questions written in the style of AP science practices (for example, making claims with evidence, or designing an experiment)

## Fancy Interactive Homepage
- A full-screen 3D hero scene: a live, interactive physics showcase (for example, orbiting bodies, a swinging pendulum, or an EM wave) that responds to the cursor, scrolling, and touch
- A clear title, a short tagline, and two entry points: "AP Physics 1" and "AP Physics 2"
- Smooth scroll-driven transitions that preview each unit with a small live simulation thumbnail
- Fast loading: lazy-load the lab scenes, and show a lightweight fallback on low-power devices

## Thought Map (Concept Navigator)
- An interactive, zoomable node graph: Course → Unit → Topic → Lab
- Show the links between concepts (for example, Energy ↔ Momentum ↔ Rotation, or Electric Field ↔ Potential ↔ Circuits), with each edge labeled by its relationship
- Hovering over a node previews the governing law and its equation. Clicking it opens the lab.
- Show progress status on each node (not started, in progress, completed), saved locally
- Filters by course and unit, plus a search bar. Keep the layout clean and uncluttered, with clear color coding for the two courses.

## Technical Constraints
- Stack: [TECH_STACK, e.g., Vite + React + Three.js (React Three Fiber) + D3 for the thought map]
- Responsive on desktop and tablet, with keyboard-accessible controls and high-contrast labels
- Modular architecture: one physics module per lab, kept separate from rendering and UI
- Build order: homepage → thought map → one complete reference lab (Unit 3: Work, Energy, and Power) → the remaining units

## Verification Deliverables
1. The CED alignment table for all 15 units
2. Unit tests for each physics module that compare simulation results against analytical solutions within a stated tolerance
3. A short coverage report that lists every CED topic and the lab that covers it
