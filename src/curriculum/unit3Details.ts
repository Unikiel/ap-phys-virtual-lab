import type { LabControlAlignment, LabPromptItem } from './types';

export const LAB_3_1_CONTROLS: LabControlAlignment[] = [
  {
    id: 'mode',
    label: 'Apparatus Mode (Spring-Ramp / Potential Well / Gravity Well)',
    unit: 'mode',
    range: '3 presets',
    cedCodes: ['3.1.A', '3.3.A', '3.4.A', '3.4.B'],
  },
  {
    id: 'mass',
    label: 'Block / Craft Mass (m)',
    unit: 'kg',
    range: '0.5 – 10.0 kg',
    cedCodes: ['3.1.A.1', '3.3.A.4', '3.4.B.1'],
  },
  {
    id: 'springK',
    label: 'Spring Constant (k)',
    unit: 'N/m',
    range: '20 – 400 N/m',
    cedCodes: ['3.3.A.5', '3.4.B.2'],
  },
  {
    id: 'compression',
    label: 'Initial Spring Compression (Δx)',
    unit: 'm',
    range: '0.10 – 1.20 m',
    cedCodes: ['3.3.A.5', '3.2.A.1'],
  },
  {
    id: 'rampAngleDeg',
    label: 'Incline Angle (θ)',
    unit: 'deg',
    range: '5° – 45°',
    cedCodes: ['3.2.A.3', '3.3.A.4', '3.4.B.1'],
  },
  {
    id: 'gravity',
    label: 'Gravitational Field (g)',
    unit: 'm/s²',
    range: '1.6 – 15.0 m/s²',
    cedCodes: ['3.3.A.4', '3.4.B.1'],
  },
  {
    id: 'frictionEnabled',
    label: 'Kinetic Friction Toggle (μk)',
    unit: 'boolean + 0.00–0.50',
    range: 'Off (ideal) / On',
    cedCodes: ['3.2.A.1.iv', '3.4.C.1', '3.4.C.2'],
  },
  {
    id: 'dragEnabled',
    label: 'Air Drag Toggle (c_d)',
    unit: 'boolean + 0.00–0.60 kg/m',
    range: 'Off (ideal) / On',
    cedCodes: ['3.2.A.1.iv', '3.4.C.1'],
  },
  {
    id: 'initialSpeed',
    label: 'Launch Speed (v₀, Potential/Gravity Well)',
    unit: 'm/s',
    range: '0.0 – 14.0 m/s',
    cedCodes: ['3.1.A.1', '3.3.A.4', '3.4.B.1'],
  },
];

export const LAB_3_1_PROMPTS: LabPromptItem[] = [
  {
    id: 'lab-3-1-p1',
    sciencePractice: 'SP 3.B — Claim, Evidence & Reasoning',
    title: 'Doubling Spring Compression vs. Peak Height',
    predictionQuestion:
      'With friction and drag OFF, predict what happens to the maximum vertical height $\\Delta y_{\\max}$ reached on the ramp if you double the initial spring compression $\\Delta x$ from $0.40\\text{ m}$ to $0.80\\text{ m}$ while keeping $m$, $k$, and $\\theta$ fixed. Does $\\Delta y_{\\max}$ double or quadruple?',
    observationTask:
      'Set $\\mu_k$ OFF, air drag OFF, $m = 2.0\\text{ kg}$, $k = 160\\text{ N/m}$, and $\\theta = 25^\\circ$. Run with $\\Delta x = 0.40\\text{ m}$ and record $\\Delta y_{\\max}$; then double $\\Delta x$ to $0.80\\text{ m}$ and compare.',
    rubricExplanation:
      'Claim: $\\Delta y_{\\max}$ quadruples (increases by a factor of $4$). Evidence/Reasoning: Because all elastic potential energy $U_s = \\frac{1}{2}k(\\Delta x)^2$ converts into gravitational potential energy $\\Delta U_g = mg\\Delta y_{\\max}$ in a closed conservative system (3.3.A, 3.4.B), $\\Delta y_{\\max} = \\frac{k(\\Delta x)^2}{2mg} \\propto (\\Delta x)^2$. Doubling $\\Delta x$ multiplies stored energy and peak height by $2^2 = 4$.',
    cedCodes: ['3.3.A.4', '3.3.A.5', '3.4.B.1'],
  },
  {
    id: 'lab-3-1-p2',
    sciencePractice: 'SP 2.D — Experimental Design & Energy Accounting',
    title: 'Open vs. Closed System with Kinetic Friction',
    predictionQuestion:
      'Turn Kinetic Friction ON ($\\mu_k = 0.18$). For the block-spring-Earth system (excluding track thermal energy), predict the sign of external work done by friction and how total mechanical energy $E = K + U_g + U_s$ evolves during ascent and descent.',
    observationTask:
      'Enable Kinetic Friction ($\\mu_k = 0.18$), observe the Energy Bar Chart ($K$, $U_g$, $U_s$, $E_{\\text{th}}$) and the Conservation Drift / Dissipation readout through one full up-and-down cycle.',
    rubricExplanation:
      'Kinetic friction always opposes displacement along the ramp, doing negative nonconservative work $W_f = -\\mu_k mg\\cos(\\theta)\\,d$ on both ascent and descent (3.2.A.1.iv, 3.2.A.3). Mechanical energy $E = K + U$ decreases monotonically while $E_{\\text{th}} = |W_f|$ increases by the exact same amount, keeping $E + E_{\\text{th}}$ conserved for the expanded closed system (3.4.C).',
    cedCodes: ['3.2.A.1.iv', '3.2.A.3', '3.4.C.1', '3.4.C.2'],
  },
  {
    id: 'lab-3-1-p3',
    sciencePractice: 'SP 1.A / 3.C — Universal Gravitational Potential Well',
    title: 'Escape Speed in a $1/r$ Gravitational Potential',
    predictionQuestion:
      'Switch to Universal Gravity Well mode. Because $U_g = -\\frac{Gm_1 m_2}{r}$ is negative and approaches $0$ as $r \\to \\infty$, what sign must total mechanical energy $E = K + U_g$ have for the probe to escape instead of falling back?',
    observationTask:
      'In Universal Gravity Well mode, test launch speeds slightly below and above $v_{\\text{esc}} = \\sqrt{\\frac{2GM}{r_0}}$. Watch the $E = K + U_g$ bar and trajectory radius $r(t)$.',
    rubricExplanation:
      'A bound probe has $E = K + U_g < 0$ and reaches a finite turning point where $K = 0$ and $r_{\\max} = -\\frac{GMm}{E}$. At or above escape speed, $E \\ge 0$, meaning $K$ remains non-negative at arbitrarily large $r$ and the probe never turns around (3.3.A.4, 3.4.B).',
    cedCodes: ['3.1.A.1', '3.3.A.4', '3.4.A.1', '3.4.B.1'],
  },
];

export const LAB_3_2_CONTROLS: LabControlAlignment[] = [
  {
    id: 'mode',
    label: 'Experiment Mode (Angled Constant-Force Pull / Variable Force F(x) / Power Winch)',
    unit: 'mode',
    range: '3 presets',
    cedCodes: ['3.2.A.3', '3.2.A.4', '3.2.A.5', '3.5.A.1', '3.5.A.2'],
  },
  {
    id: 'mass',
    label: 'Sled / Load Mass (m)',
    unit: 'kg',
    range: '1.0 – 25.0 kg',
    cedCodes: ['3.1.A.1', '3.2.A.4', '3.5.A.1'],
  },
  {
    id: 'appliedForce',
    label: 'Applied Force Magnitude (F_app)',
    unit: 'N',
    range: '0 – 200 N',
    cedCodes: ['3.2.A.3', '3.5.A.2'],
  },
  {
    id: 'forceAngleDeg',
    label: 'Pull Angle Relative to Track (θ)',
    unit: 'deg',
    range: '0° – 75°',
    cedCodes: ['3.2.A.3', '3.5.A.2'],
  },
  {
    id: 'inclineDeg',
    label: 'Hoist Incline Angle (φ)',
    unit: 'deg',
    range: '0° – 60°',
    cedCodes: ['3.2.A.3', '3.3.A.4', '3.5.A.1'],
  },
  {
    id: 'frictionEnabled',
    label: 'Kinetic Friction Toggle (μk)',
    unit: 'boolean + 0.00–0.45',
    range: 'Off (ideal) / On',
    cedCodes: ['3.2.A.1.iv', '3.2.A.4', '3.4.C.1'],
  },
  {
    id: 'dragEnabled',
    label: 'Air Drag Toggle (c_d)',
    unit: 'boolean + 0.00–0.50 kg/m',
    range: 'Off (ideal) / On',
    cedCodes: ['3.2.A.1.iv', '3.5.A.1'],
  },
];

export const LAB_3_2_PROMPTS: LabPromptItem[] = [
  {
    id: 'lab-3-2-p1',
    sciencePractice: 'SP 2.A — Mathematical Routines & Vectors',
    title: 'Force Angle $\\theta$ and Work Done Along the Track',
    predictionQuestion:
      'In Angled Pull mode with friction OFF, predict how increasing the pull angle from $\\theta = 0^\\circ$ to $\\theta = 60^\\circ$ (same force $F_{\\text{app}} = 60\\text{ N}$ over displacement $d = 4.0\\text{ m}$) changes the work done by the applied force and the final kinetic energy $K$.',
    observationTask:
      'Run the sled across $4.0\\text{ m}$ at $\\theta = 0^\\circ$ and then at $\\theta = 60^\\circ$ (with friction OFF). Compare $W_{\\text{app}}$, the shaded area under $F_\\parallel(x)$, and $\\Delta K$.',
    rubricExplanation:
      'Because $W = Fd\\cos\\theta$ (3.2.A.3) and $\\cos(60^\\circ) = 0.5$, tilting the pull to $60^\\circ$ cuts the parallel component $F_\\parallel$ and work $W$ in half. By the Work-Energy Theorem $\\Delta K = \\sum W$ (3.2.A.4), the sled gains exactly half as much kinetic energy over the same distance.',
    cedCodes: ['3.2.A.3', '3.2.A.4', '3.2.A.5'],
  },
  {
    id: 'lab-3-2-p2',
    sciencePractice: 'SP 1.C — Graph Representations ($F$ vs. $x$ Area)',
    title: 'Interpreting Area Under a Varying Force-Displacement Graph',
    predictionQuestion:
      'Switch to Variable Force $F(x)$ mode, where the pulling force tapers linearly as the sled moves. How can you determine $\\Delta K$ from the live $F_\\parallel$ vs. $x$ graph without using a constant-force formula?',
    observationTask:
      'Run Variable Force mode with friction OFF. Compare the shaded trapezoidal area under the $F_\\parallel$ vs. $x$ curve with the live readout of $\\Delta K = \\frac{1}{2}mv^2 - \\frac{1}{2}mv_0^2$.',
    rubricExplanation:
      'The work done by a varying force equals the signed area under the $F_\\parallel$ vs. $x$ graph (3.2.A.5). With friction OFF, that trapezoidal area matches $\\Delta K = \\frac{1}{2}mv^2 - \\frac{1}{2}mv_0^2$ directly, verifying the Work-Energy Theorem even when acceleration is non-uniform.',
    cedCodes: ['3.1.A.1', '3.2.A.4', '3.2.A.5'],
  },
  {
    id: 'lab-3-2-p3',
    sciencePractice: 'SP 3.B — Instantaneous vs. Average Power',
    title: 'Why Instantaneous Power Grows Even Under Constant Force',
    predictionQuestion:
      'In Power Winch mode with a constant net force pulling the block from rest up the incline, predict whether instantaneous power $P_{\\text{inst}} = F_\\parallel v$ stays constant or increases over time, and compare $P_{\\text{inst}}$ at the end to $P_{\\text{avg}} = \\frac{W}{\\Delta t}$.',
    observationTask:
      'Run Power Winch mode from rest with friction OFF and inspect the live $P(t)$ trace plus the $P_{\\text{inst}}$ and $P_{\\text{avg}}$ readouts.',
    rubricExplanation:
      'Under constant net force from rest, velocity grows linearly $v(t) = a t$, so instantaneous power $P_{\\text{inst}} = F_\\parallel v(t)$ increases linearly with time (3.5.A.2). Because $v_{\\text{avg}} = \\frac{1}{2}v_{\\text{final}}$ for uniform acceleration from rest, $P_{\\text{avg}} = \\frac{\\Delta E}{\\Delta t} = \\frac{W}{\\Delta t}$ equals exactly half of the final instantaneous power (3.5.A.1).',
    cedCodes: ['3.5.A.1', '3.5.A.2'],
  },
];
