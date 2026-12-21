import type { LabPromptItem } from './types';

export const LAB_1_1_PROMPTS: LabPromptItem[] = [
  {
    id: 'lab-1-1-p1',
    sciencePractice: 'SP 1.C — Graph-to-Motion Translation',
    title: 'Zero Velocity Without Zero Acceleration',
    predictionQuestion:
      'Set initial velocity $v_{x0} = +6.0\\text{ m/s}$ and constant acceleration $a_x = -3.0\\text{ m/s}^2$. Predict the exact time $t$ when the cart momentarily stops and what its acceleration $a_x$ is at that instant.',
    observationTask:
      'Run the Air-Track Cart with $v_{x0} = 6.0\\text{ m/s}$ and $a_x = -3.0\\text{ m/s}^2$. Watch $x(t)$, $v(t)$, and $a(t)$ in Live Graphs as the cart reverses direction.',
    rubricExplanation:
      'Using $v_x = v_{x0} + a_x t = 0$, the cart stops at $t = 2.0\\text{ s}$ at turning point $\\Delta x = \\frac{v_{x0}^2}{2|a_x|} = 6.0\\text{ m}$ (1.2.A, 1.3.A). At $t = 2.0\\text{ s}$, the slope of $v(t)$ remains $-3.0\\text{ m/s}^2$ — zero instantaneous velocity does NOT imply zero acceleration.',
    cedCodes: ['1.2.A', '1.2.B', '1.3.A.1'],
  },
  {
    id: 'lab-1-1-p2',
    sciencePractice: 'SP 2.A — Area Under $v(t)$ vs. Displacement',
    title: 'Distance vs. Vector Displacement on Reversal',
    predictionQuestion:
      'For the same run ($v_{x0} = +6.0\\text{ m/s}$, $a_x = -3.0\\text{ m/s}^2$), predict the cart’s net displacement $\\Delta x$ at $t = 4.0\\text{ s}$ compared to total distance traveled.',
    observationTask:
      'Step or pause near $t = 4.0\\text{ s}$ and compare the signed area under $v(t)$ with the cart’s position $x$ on the track.',
    rubricExplanation:
      'The positive triangle area from $0\\text{–}2\\text{ s}$ ($+6.0\\text{ m}$) cancels the negative triangle area from $2\\text{–}4\\text{ s}$ ($-6.0\\text{ m}$), giving net vector displacement $\\Delta x = 0\\text{ m}$ while scalar distance traveled is $12.0\\text{ m}$ (1.1.A, 1.3.A).',
    cedCodes: ['1.1.A.1', '1.3.A.2'],
  },
  {
    id: 'lab-1-1-p3',
    sciencePractice: 'SP 3.B — Ideal Free Fall vs. Air Drag',
    title: 'Terminal Velocity in Drop Tower Mode',
    predictionQuestion:
      'Switch to Free-Fall Drop Tower mode and toggle Air Drag ON. Predict how the $v(t)$ and $a(t)$ curves differ from ideal free fall ($a_y = -g$).',
    observationTask:
      'Drop the sphere from $y_0 = 8.0\\text{ m}$ first with Air Drag OFF, then with Air Drag ON ($c_d = 0.25\\text{ kg/m}$). Compare $v(t)$ and $a(t)$.',
    rubricExplanation:
      'Without drag, $a_y = -g$ stays constant and $v_y(t)$ is strictly linear. With quadratic air drag, upward drag grows as $v^2$, reducing $|a_y|$ toward $0$ as speed asymptotically approaches terminal velocity $v_T = \\sqrt{mg/c_d}$ (1.2.B, 1.3.A).',
    cedCodes: ['1.2.B.1', '1.3.A.1'],
  },
];

export const LAB_1_2_PROMPTS: LabPromptItem[] = [
  {
    id: 'lab-1-2-p1',
    sciencePractice: 'SP 2.A — Independent 2D Components',
    title: 'Complementary Launch Angles & Horizontal Range',
    predictionQuestion:
      'On level ground ($y_0 = 0$) with drag OFF, predict how the horizontal range $R$ at $\\theta = 30^\\circ$ compares to $\\theta = 60^\\circ$ for the same launch speed $v_0 = 10\\text{ m/s}$, and which stays in the air longer.',
    observationTask:
      'Test $\\theta = 30^\\circ$ and $\\theta = 60^\\circ$ at $y_0 = 0$, $v_0 = 10\\text{ m/s}$. Record range $R$ and time of flight $t_{\\text{flight}}$.',
    rubricExplanation:
      'Both angles yield identical range $R = \\frac{v_0^2\\sin(2\\theta)}{g}$ because $\\sin(60^\\circ) = \\sin(120^\\circ)$ (1.5.B). However, $60^\\circ$ has larger vertical component $v_{y0} = v_0\\sin\\theta$, giving a longer flight time $t = \\frac{2v_0\\sin\\theta}{g}$ and higher apex.',
    cedCodes: ['1.5.A.1', '1.5.B.1', '1.5.B.2'],
  },
  {
    id: 'lab-1-2-p2',
    sciencePractice: 'SP 3.B — Claim & Evidence at Apex',
    title: 'Velocity and Acceleration at the Trajectory Peak',
    predictionQuestion:
      'At the highest point of a $45^\\circ$ projectile arc (drag OFF), predict whether speed $v$ is zero and the angle between $\\vec{v}$ and $\\vec{a}$.',
    observationTask:
      'Run in 0.25x slow motion and pause at the apex. Inspect the 3D $\\vec{v}$, $\\vec{v}_x$, $\\vec{v}_y$, and $\\vec{g}$ vectors.',
    rubricExplanation:
      'At the apex, $v_y = 0$ while horizontal velocity $v_x = v_0\\cos\\theta$ remains constant and non-zero (1.5.B). Since $\\vec{a} = \\vec{g}$ points straight downward, $\\vec{v}$ and $\\vec{a}$ are perpendicular ($90^\\circ$) at the peak.',
    cedCodes: ['1.5.A.1', '1.5.B.1'],
  },
  {
    id: 'lab-1-2-p3',
    sciencePractice: 'SP 1.A — Galilean Reference Frames',
    title: 'Ball Launched Vertically from a Moving Cart',
    predictionQuestion:
      'Switch to Moving Cart Frame mode ($v_{\\text{cart}} = 3.0\\text{ m/s}$). Predict where the ball lands relative to the cart launcher and how its path looks in the Ground Frame vs. Cart Frame.',
    observationTask:
      'Launch the ball while toggling between Ground Observer and Cart Observer perspectives.',
    rubricExplanation:
      'Because horizontal and vertical motions are independent (1.4.A, 1.5.B), the ball inherits $v_x = v_{\\text{cart}}$ and stays directly above the launcher throughout flight—tracing a parabola in the Ground Frame and a purely vertical line in the Cart Frame ($\\vec{v}_{\\text{ground}} = \\vec{v}_{\\text{rel}} + \\vec{v}_{\\text{cart}}$).',
    cedCodes: ['1.4.A.1', '1.4.B.1', '1.5.B.2'],
  },
];

export const LAB_2_1_PROMPTS: LabPromptItem[] = [
  {
    id: 'lab-2-1-p1',
    sciencePractice: 'SP 2.B — Systems & Newton’s Second Law',
    title: 'Why String Tension Is Less Than Hanging Weight',
    predictionQuestion:
      'In Modified Atwood mode ($m_1 = 3.0\\text{ kg}$ on frictionless table, $m_2 = 2.0\\text{ kg}$ hanging), predict whether rope tension $T$ is equal to, greater than, or less than $m_2 g$.',
    observationTask:
      'Run with friction OFF and inspect the live tension readout $T$ vs. $m_2 g$ and the 3D force vectors on $m_2$.',
    rubricExplanation:
      'Because $m_2$ accelerates downward ($a_{\\text{sys}} = \\frac{m_2 g}{m_1 + m_2} > 0$), net force on $m_2$ must point downward: $m_2 g - T = m_2 a_{\\text{sys}} \\implies T = \\frac{m_1 m_2}{m_1 + m_2}g < m_2 g$ (2.2.A, 2.5.A).',
    cedCodes: ['2.1.A', '2.2.A.1', '2.5.A.1'],
  },
  {
    id: 'lab-2-1-p2',
    sciencePractice: 'SP 3.B — Static Friction Threshold',
    title: 'Minimum Friction Needed for Translational Equilibrium',
    predictionQuestion:
      'With $m_1 = 4.0\\text{ kg}$ and $m_2 = 1.0\\text{ kg}$, predict the minimum static friction coefficient $\\mu_s$ required to keep the Modified Atwood system at rest ($\\sum \\vec{F} = 0$).',
    observationTask:
      'Enable Friction and test $\\mu_s = 0.20$ vs. $\\mu_s = 0.28$ at $m_1 = 4.0\\text{ kg}$, $m_2 = 1.0\\text{ kg}$. Observe whether acceleration is zero.',
    rubricExplanation:
      'Equilibrium requires $f_{s,\\max} = \\mu_s m_1 g \\ge m_2 g \\implies \\mu_s \\ge \\frac{m_2}{m_1} = 0.25$ (2.4.A, 2.7.A). Below $0.25$, the system breaks free and accelerates with kinetic friction $\\mu_k$.',
    cedCodes: ['2.4.A.1', '2.7.A.1', '2.7.B.1'],
  },
  {
    id: 'lab-2-1-p3',
    sciencePractice: 'SP 2.D — Hooke’s Law on an Incline',
    title: 'Spring Stretch Equilibrium vs. Incline Angle $\\theta$',
    predictionQuestion:
      'Switch to Spring-Loaded Incline mode (friction OFF). Predict how equilibrium spring stretch $\\Delta x_{\\text{eq}}$ changes as you increase incline angle $\\theta$ from $15^\\circ$ to $45^\\circ$.',
    observationTask:
      'Drag the incline angle slider $\\theta$ live from $15^\\circ$ to $45^\\circ$ and inspect $\\Delta x$ and $\\vec{F}_s$ in real time.',
    rubricExplanation:
      'Along the frictionless incline, equilibrium satisfies $k\\Delta x_{\\text{eq}} = mg\\sin\\theta \\implies \\Delta x_{\\text{eq}} = \\frac{mg\\sin\\theta}{k}$ (2.4.A, 2.8.A). Increasing $\\theta$ increases $\\sin\\theta$ and proportionally stretches the spring.',
    cedCodes: ['2.4.A.1', '2.8.A.1', '2.8.A.2'],
  },
];

export const LAB_2_2_PROMPTS: LabPromptItem[] = [
  {
    id: 'lab-2-2-p1',
    sciencePractice: 'SP 2.A — Free-Body Diagrams in Circular Motion',
    title: 'Centripetal Force Source in a Conical Pendulum',
    predictionQuestion:
      'In Conical Pendulum mode, predict what happens to the swing angle $\\theta$ and horizontal radius $r$ when you double the angular speed $\\omega$, and identify which real force provides the centripetal force.',
    observationTask:
      'Increase angular speed $\\omega$ live while watching the 3D tension vector $\\vec{T}$, gravity $m\\vec{g}$, and inward net force $\\vec{F}_c$.',
    rubricExplanation:
      'No separate "centripetal force" object exists—the horizontal component of rope tension $T\\sin\\theta$ supplies $F_c = m\\omega^2 r$ while $T\\cos\\theta = mg$ (2.9.A). Solving gives $\\cos\\theta = \\frac{g}{L\\omega^2}$, so raising $\\omega$ lifts the bob higher (larger $\\theta$ and $r$).',
    cedCodes: ['2.2.A.1', '2.9.A.1', '2.9.A.2'],
  },
  {
    id: 'lab-2-2-p2',
    sciencePractice: 'SP 3.B — Universal Gravitation Orbital Speed',
    title: 'Circular Orbit Condition vs. Elliptical Orbit',
    predictionQuestion:
      'Switch to Planetary Orbit mode at initial radius $r_0 = 3.0\\text{ m}$. Predict the exact launch speed $v_{\\text{circ}} = \\sqrt{GM/r_0}$ for a circular orbit, and what shape forms if $v_0$ is 15% larger.',
    observationTask:
      'Test $v_0 = v_{\\text{circ}}$, then increase $v_0$ by 15% and watch the orbit trail and live $r(t)$ graph.',
    rubricExplanation:
      'Setting $G\\frac{Mm}{r^2} = m\\frac{v^2}{r}$ yields $v_{\\text{circ}} = \\sqrt{\\frac{GM}{r}}$ independent of satellite mass $m$ (2.6.A, 2.9.A). Launching faster than $v_{\\text{circ}}$ (below escape speed) puts the satellite into an ellipse with perigee at $r_0$ and slower speed at apogee.',
    cedCodes: ['2.6.A.1', '2.6.B.1', '2.9.A.1'],
  },
  {
    id: 'lab-2-2-p3',
    sciencePractice: 'SP 3.C — Inverse-Square Scaling',
    title: 'Effect of Doubling Orbital Radius on Gravitational Force',
    predictionQuestion:
      'Predict how the magnitude of gravitational force $|\\vec{F}_g|$ changes if a satellite orbits at $r = 4.0\\text{ m}$ instead of $r = 2.0\\text{ m}$.',
    observationTask:
      'Compare the live $|\\vec{F}_g|$ readout at $r_0 = 2.0\\text{ m}$ and $r_0 = 4.0\\text{ m}$ for identical satellite mass $m$.',
    rubricExplanation:
      'By Newton’s Law of Universal Gravitation $|\\vec{F}_g| = G\\frac{m_1 m_2}{r^2}$ (2.6.A.1), doubling distance $r$ decreases the gravitational force by a factor of $2^2 = 4$ (one-quarter as strong).',
    cedCodes: ['2.6.A.1', '2.6.A.2'],
  },
];

export const LAB_4_1_PROMPTS: LabPromptItem[] = [
  {
    id: 'lab-4-1-p1',
    sciencePractice: 'SP 3.B — Peak Force vs. Collision Time (Airbags / Crumple Zones)',
    title: 'Soft vs. Stiff Bumper for Identical Momentum Change',
    predictionQuestion:
      'Keep cart mass $m = 2.0\\text{ kg}$ and launch speed $v_0 = 4.0\\text{ m/s}$ fixed (elastic bounce, $\\Delta p = -16\\text{ kg}\\cdot\\text{m/s}$). Predict how cutting bumper stiffness $k$ to one-quarter affects total impulse $J$, contact time $\\Delta t$, and peak force $F_{\\max}$.',
    observationTask:
      'Run the collision at $k = 800\\text{ N/m}$, record $J$, $\\Delta t$, and $F_{\\max}$; then change to $k = 200\\text{ N/m}$ and compare the shaded $F(t)$ curves.',
    rubricExplanation:
      'Because $m$ and $v_0$ are unchanged, the impulse $J = \\Delta p = -2mv_0$ (the area under $F(t)$) stays identical (4.2.A, 4.2.B). Reducing stiffness $k$ by $4\\times$ doubles contact duration $\\Delta t = \\pi\\sqrt{m/k}$ and cuts peak impact force $F_{\\max} = v_0\\sqrt{mk}$ in half!',
    cedCodes: ['4.1.A.1', '4.2.A.1', '4.2.B.1'],
  },
  {
    id: 'lab-4-1-p2',
    sciencePractice: 'SP 1.C — Area Under $F(t)$ Graph',
    title: 'Verifying the Impulse–Momentum Theorem',
    predictionQuestion:
      'How does the shaded area under the live $F(t)$ force-sensor curve compare to the cart’s change in momentum $\\Delta p = m(v_f - v_i)$?',
    observationTask:
      'Inspect the Impulse–Momentum Drift badge and compare the live $J = \\text{Area}(F\\text{ vs. }t)$ readout with $\\Delta p$ after rebound.',
    rubricExplanation:
      'By the Impulse–Momentum Theorem $\\vec{J} = \\vec{F}_{\\text{avg}}\\Delta t = \\Delta \\vec{p}$ (4.2.A.1), the time integral (area) of the contact force curve equals the exact vector change in linear momentum, whether the collision is elastic or damped.',
    cedCodes: ['4.2.A.1', '4.2.B.2'],
  },
  {
    id: 'lab-4-1-p3',
    sciencePractice: 'SP 2.A — Elastic Bounce vs. Inelastic Stop',
    title: 'Why Rebounding Doubles Impulse Compared to Stopping',
    predictionQuestion:
      'Toggle Inelastic Bumper Damping ON so the cart stops dead ($v_f \\approx 0$) instead of bouncing back at $-v_0$. Predict whether the wall exerts more or less impulse when the cart rebounds.',
    observationTask:
      'Compare $|J|$ with damping OFF (elastic rebound) vs. heavy damping ON (dead stop) for the same $m$ and $v_0$.',
    rubricExplanation:
      'Stopping from $+v_0$ to $0$ requires $|\\Delta p| = mv_0$, whereas rebounding elastically to $-v_0$ reverses direction so $|\\Delta p| = |m(-v_0) - mv_0| = 2mv_0$ — twice the impulse (4.1.A, 4.2.A).',
    cedCodes: ['4.1.A.1', '4.1.A.2', '4.2.A.1'],
  },
];

export const LAB_4_2_PROMPTS: LabPromptItem[] = [
  {
    id: 'lab-4-2-p1',
    sciencePractice: 'SP 3.B — Elastic vs. Completely Inelastic Collisions',
    title: 'Momentum Conservation When Kinetic Energy Is Lost',
    predictionQuestion:
      'Set $m_1 = 2.0\\text{ kg}$, $v_{1i} = +4.0\\text{ m/s}$, $m_2 = 2.0\\text{ kg}$, $v_{2i} = 0$, and restitution $e = 0$ (completely inelastic). Predict the final shared speed $v_f$, total momentum $p_{\\text{tot}}$, and fraction of kinetic energy lost.',
    observationTask:
      'Run with $e = 0.0$ (friction OFF), then compare with $e = 1.0$ (elastic). Inspect the live $p_{\\text{tot}}$ and $K_{\\text{tot}}$ readouts.',
    rubricExplanation:
      'By momentum conservation $m_1 v_{1i} = (m_1 + m_2)v_f$, the locked carts move at $v_f = 2.0\\text{ m/s}$ with zero momentum drift (4.3.A, 4.4.B). However, $K_f = \\frac{1}{2}(4)(2)^2 = 8\\text{ J}$ vs. $K_i = 16\\text{ J}$ — exactly $50\\%$ of kinetic energy converts into internal/thermal deformation energy.',
    cedCodes: ['4.3.A.1', '4.4.A.1', '4.4.B.1'],
  },
  {
    id: 'lab-4-2-p2',
    sciencePractice: 'SP 2.D — Center of Mass Velocity Invariance',
    title: 'Motion of System Center of Mass Through a Collision',
    predictionQuestion:
      'In an isolated collision (track friction OFF), predict whether the velocity of the two-cart system’s center of mass $v_{\\text{cm}}$ changes during or after impact.',
    observationTask:
      'Watch the glowing amber Center-of-Mass marker and the $v_{\\text{cm}}(t)$ trace across both elastic ($e = 1$) and inelastic ($e = 0$) collisions.',
    rubricExplanation:
      'Internal collision forces cancel by Newton’s Third Law, so net external force on the system is zero. Thus $v_{\\text{cm}} = \\frac{m_1 v_1 + m_2 v_2}{m_1 + m_2}$ stays strictly constant before, during, and after any isolated collision (4.3.A, 4.3.B).',
    cedCodes: ['4.3.A.1', '4.3.B.1'],
  },
  {
    id: 'lab-4-2-p3',
    sciencePractice: 'SP 2.A — 2D Vector Momentum Conservation',
    title: 'Glancing 2D Collision Perpendicular Components',
    predictionQuestion:
      'Switch to 2D Glancing Billiard Table mode with equal masses ($m_1 = m_2$) and $e = 1.0$. Because initial $p_y = 0$, what must be true about the $y$-components of momentum $p_{1y}$ and $p_{2y}$ after the glancing hit?',
    observationTask:
      'Set non-zero impact parameter $b = 0.35\\text{ m}$, run the 2D collision, and inspect $p_{1y}$, $p_{2y}$, and $p_{y,\\text{tot}}$.',
    rubricExplanation:
      'Momentum is conserved independently along each orthogonal axis (4.3.A, 4.4.A). Since initial $p_{y,\\text{tot}} = 0$, the pucks scatter to opposite sides with equal and opposite transverse momenta $p_{1y} = -p_{2y}$, keeping $p_{y,\\text{tot}} = 0$.',
    cedCodes: ['4.3.A.1', '4.4.A.1'],
  },
];
