import type { LabPromptItem } from './types';

export const LAB_5_1_PROMPTS: LabPromptItem[] = [
  {
    id: 'lab-5-1-p1',
    sciencePractice: 'SP 2.A — Linear–Rotational Coupling',
    title: 'Same $\\omega$, Different Tangential Speeds Across Radius $r$',
    predictionQuestion:
      'Every point on a rigid flywheel shares the same angular velocity $\\omega$. Predict how moving the probe sensor from $r = 0.50\\text{ m}$ to $r = 1.00\\text{ m}$ changes its tangential speed $v_T$ and centripetal acceleration $a_c$.',
    observationTask:
      'Spin the flywheel at $\\omega_0 = 4.0\\text{ rad/s}$ ($\\alpha = 0$) and slide sensor radius $r$ live from $0.50\\text{ m}$ to $1.00\\text{ m}$ while comparing $v_T$ and $a_c$.',
    rubricExplanation:
      'Because $v_T = r\\omega$ and $a_c = r\\omega^2$ (5.2.A), doubling radial distance $r$ at fixed $\\omega$ doubles both tangential speed $v_T$ and centripetal acceleration $a_c$.',
    cedCodes: ['5.1.A.1', '5.2.A.1', '5.2.A.2'],
  },
  {
    id: 'lab-5-1-p2',
    sciencePractice: 'SP 1.C — Angular Kinematics Graphs',
    title: 'Angular Displacement as Area Under $\\omega(t)$',
    predictionQuestion:
      'Start from rest ($\\omega_0 = 0$) with constant $\\alpha = 2.0\\text{ rad/s}^2$. Predict angular displacement $\\Delta\\theta$ and total revolutions after $t = 3.0\\text{ s}$.',
    observationTask:
      'Run at $\\omega_0 = 0$, $\\alpha = 2.0\\text{ rad/s}^2$ (damping OFF) and inspect $\\theta$ at $t = 3.0\\text{ s}$ plus the shaded $\\omega(t)$ graph.',
    rubricExplanation:
      'Using $\\Delta\\theta = \\omega_0 t + \\frac{1}{2}\\alpha t^2 = \\frac{1}{2}(2.0)(3.0)^2 = 9.0\\text{ rad} \\approx 1.43\\text{ rev}$ (5.1.A.2), matching the triangular area under $\\omega(t)$.',
    cedCodes: ['5.1.A.1', '5.1.A.2'],
  },
  {
    id: 'lab-5-1-p3',
    sciencePractice: 'SP 3.B — Total Linear Acceleration on Rim',
    title: 'Why Total Acceleration Does Not Point Straight Toward the Center',
    predictionQuestion:
      'When the flywheel is speeding up ($\\alpha > 0$, $\\omega > 0$), predict the directions of tangential acceleration $\\vec{a}_T$ and centripetal acceleration $\\vec{a}_c$ on the rim probe.',
    observationTask:
      'Set $\\alpha = 2.5\\text{ rad/s}^2$, press Play, and watch $\\vec{a}_T$ and $\\vec{a}_c$ rotate with the probe.',
    rubricExplanation:
      'Tangential acceleration $a_T = r\\alpha$ points tangent to the circle (changing speed), while centripetal acceleration $a_c = r\\omega^2$ points radially inward (changing direction) (5.2.A). They are perpendicular, so total acceleration magnitude is $\\sqrt{a_T^2 + a_c^2}$.',
    cedCodes: ['5.2.A.1', '5.2.A.2'],
  },
];

export const LAB_5_2_PROMPTS: LabPromptItem[] = [
  {
    id: 'lab-5-2-p1',
    sciencePractice: 'SP 2.A — Rotational Equilibrium ($\\sum\\tau = 0$)',
    title: 'Balancing Unequal Masses with Lever Arms',
    predictionQuestion:
      'In Static Torque Beam mode, hang $m_1 = 4.0\\text{ kg}$ at $r_1 = 0.75\\text{ m}$ on the left. Predict the exact lever arm $r_2$ needed on the right for $m_2 = 2.0\\text{ kg}$ to hold rotational equilibrium ($\\sum\\tau = 0$).',
    observationTask:
      'Set $m_1 = 4.0\\text{ kg}$, $r_1 = 0.75\\text{ m}$, $m_2 = 2.0\\text{ kg}$, and slide $r_2$ live until $\\sum\\tau = 0$ and $\\alpha = 0$.',
    rubricExplanation:
      'Rotational equilibrium requires $r_1 m_1 g = r_2 m_2 g \\implies r_2 = \\frac{m_1}{m_2}r_1 = \\frac{4.0}{2.0}(0.75\\text{ m}) = 1.50\\text{ m}$ (5.3.A, 5.5.A).',
    cedCodes: ['5.3.A.1', '5.5.A.1'],
  },
  {
    id: 'lab-5-2-p2',
    sciencePractice: 'SP 3.B — Rotational Inertia Comparison',
    title: 'Solid Disk vs. Hollow Hoop Pulley Acceleration',
    predictionQuestion:
      'Switch to Massive Pulley mode with identical pulley mass $M = 4.0\\text{ kg}$, radius $R = 0.50\\text{ m}$, and hanging mass $m = 2.0\\text{ kg}$. Predict whether the Solid Disk ($I = \\frac{1}{2}MR^2$) or Hollow Hoop ($I = MR^2$) lets the hanging mass fall faster.',
    observationTask:
      'Compare linear acceleration $a$ and string tension $T$ for Solid Disk vs. Hollow Hoop at identical $M$, $R$, and $m$.',
    rubricExplanation:
      'Since $a = \\frac{mg}{m + cM}$, the Solid Disk ($c = 0.5$) has half the rotational inertia of the Hollow Hoop ($c = 1.0$) because its mass sits closer to the axis (5.4.A, 5.6.A). Thus the Solid Disk accelerates faster ($a = 4.91\\text{ m/s}^2$ vs. $3.27\\text{ m/s}^2$).',
    cedCodes: ['5.4.A.1', '5.6.A.1'],
  },
  {
    id: 'lab-5-2-p3',
    sciencePractice: 'SP 2.B — Tension on a Massive Pulley',
    title: 'Why Tension Must Be Non-Zero to Spin the Pulley',
    predictionQuestion:
      'In Massive Pulley mode, how does rope tension $T$ compare to $mg$, and what torque $\\tau = RT$ does it supply to the pulley?',
    observationTask:
      'Inspect the live $T$, $mg$, and $\\tau = RT = I\\alpha$ equation panel as you vary pulley mass $M$.',
    rubricExplanation:
      'Tension pulls downward on the pulley rim with torque $\\tau = RT = I\\alpha = cMR^2(a/R) = cMa$ while pulling upward on the hanging mass: $mg - T = ma \\implies T = \\frac{cMm}{m + cM}g < mg$ (5.3.A, 5.6.A).',
    cedCodes: ['5.3.A.1', '5.6.A.1', '5.6.A.2'],
  },
];

export const LAB_6_1_PROMPTS: LabPromptItem[] = [
  {
    id: 'lab-6-1-p1',
    sciencePractice: 'SP 3.B — Claim & Evidence in a Rolling Race',
    title: 'Who Wins the Rolling Race Down an Incline?',
    predictionQuestion:
      'A Solid Sphere ($I = \\frac{2}{5}MR^2$), Solid Cylinder ($I = \\frac{1}{2}MR^2$), and Hollow Hoop ($I = MR^2$) of identical mass and radius start from rest on a $20^\\circ$ ramp. Predict their finishing order and whether mass $M$ or radius $R$ affects the winner.',
    observationTask:
      'Press Play on the 3-lane ramp, observe the race order, then change mass $M$ and radius $R$ to verify.',
    rubricExplanation:
      'From $mgh = \\frac{1}{2}mv^2 + \\frac{1}{2}(cMR^2)(v/R)^2 = \\frac{1}{2}(1+c)mv^2$, acceleration $a = \\frac{g\\sin\\theta}{1+c}$ depends ONLY on shape factor $c$, never $M$ or $R$ (6.1.A, 6.5.A). Order: 1st Solid Sphere ($c=0.4$), 2nd Solid Cylinder ($c=0.5$), 3rd Hollow Hoop ($c=1.0$).',
    cedCodes: ['6.1.A.1', '6.5.A.1', '6.5.A.2'],
  },
  {
    id: 'lab-6-1-p2',
    sciencePractice: 'SP 2.A — Energy Partitioning in Rolling',
    title: 'Translational vs. Rotational Kinetic Energy Ratio',
    predictionQuestion:
      'For the Hollow Hoop ($I = MR^2$) rolling without slipping, predict the exact fraction of total kinetic energy stored in rotation ($K_{\\text{rot}} / K_{\\text{tot}}$).',
    observationTask:
      'Select Hollow Hoop as the inspected body and read the live $K_{\\text{trans}}$ and $K_{\\text{rot}}$ bars on the Energy Bar Chart.',
    rubricExplanation:
      'For a hoop with $v = R\\omega$, $K_{\\text{rot}} = \\frac{1}{2}(MR^2)(v/R)^2 = \\frac{1}{2}Mv^2 = K_{\\text{trans}}$, so exactly $50\\%$ of its kinetic energy is rotational and $50\\%$ is translational (6.1.A, 6.5.A).',
    cedCodes: ['6.1.A.1', '6.5.A.1'],
  },
  {
    id: 'lab-6-1-p3',
    sciencePractice: 'SP 3.C — Static Friction in Pure Rolling',
    title: 'Why Mechanical Energy Is Conserved Despite Static Friction',
    predictionQuestion:
      'Static friction provides the torque that spins each rolling body, yet mechanical energy $E = K_{\\text{trans}} + K_{\\text{rot}} + U_g$ stays conserved. Explain why static friction does zero net work.',
    observationTask:
      'Check the Energy Drift readout with rolling resistance OFF, then toggle Rolling Resistance ON to contrast.',
    rubricExplanation:
      'In rolling without slipping, the instantaneous contact point on the ramp has zero velocity relative to the surface, so static friction transfers energy between translation and rotation without dissipating mechanical energy (6.2.A, 6.5.A).',
    cedCodes: ['6.2.A.1', '6.5.A.2'],
  },
];

export const LAB_6_2_PROMPTS: LabPromptItem[] = [
  {
    id: 'lab-6-2-p1',
    sciencePractice: 'SP 3.B — Conservation of Angular Momentum',
    title: 'Pulling Sliding Weights Inward on a Spinning Turntable',
    predictionQuestion:
      'In Variable-Inertia Turntable mode (bearing drag OFF), predict what happens to angular velocity $\\omega$, angular momentum $L$, and rotational kinetic energy $K_{\\text{rot}}$ when you slide the two masses inward to half their radius.',
    observationTask:
      'While the turntable is spinning, drag the Mass Radius slider $r$ inward in real time and watch $L(t)$, $\\omega(t)$, and $K_{\\text{rot}}$.',
    rubricExplanation:
      'Because internal radial forces exert zero torque about the axis, $L = I\\omega$ stays strictly constant (6.4.A). Decreasing $I$ forces $\\omega = L/I$ to rise, and $K_{\\text{rot}} = \\frac{L^2}{2I}$ INCREASES because the inward pull does positive internal work on the system.',
    cedCodes: ['6.3.A.1', '6.4.A.1', '6.4.A.2'],
  },
  {
    id: 'lab-6-2-p2',
    sciencePractice: 'SP 2.A — Elliptical Satellite Angular Momentum',
    title: 'Why Satellites Move Fastest at Perigee',
    predictionQuestion:
      'Switch to Elliptical Satellite Orbit mode. Because gravity points directly toward the central star, what is the gravitational torque $\\tau$ about the star, and how must speed $v$ behave at closest approach (perigee) vs. farthest distance (apogee)?',
    observationTask:
      'Launch an elliptical orbit ($v_0 < v_{\\text{circ}}$ or $v_0 > v_{\\text{circ}}$) and compare $r$, $v$, and $L = rmv_\\perp$ at perigee and apogee.',
    rubricExplanation:
      'Central gravity has lever arm $r_\\perp = 0$, producing zero torque ($\\tau = 0$), so $L = rmv_\\perp$ is conserved (6.4.A, 6.6.A). Thus $v_p r_p = v_a r_a$: the satellite speeds up at smaller $r$ (perigee) and slows down at larger $r$ (apogee).',
    cedCodes: ['6.3.A.1', '6.4.A.1', '6.6.A.1'],
  },
  {
    id: 'lab-6-2-p3',
    sciencePractice: 'SP 2.D — Angular Impulse from External Torque',
    title: 'Effect of Bearing Drag Torque on Angular Momentum',
    predictionQuestion:
      'Toggle Bearing Drag Torque ON in Turntable mode. Predict how $L(t)$ evolves over time and how $\\Delta L$ relates to the external drag torque $\\tau_{\\text{drag}}$.',
    observationTask:
      'Enable Bearing Drag Torque and inspect the $L(t)$ and $\\omega(t)$ graphs.',
    rubricExplanation:
      'An external opposing torque applies negative angular impulse $\\Delta L = \\tau_{\\text{avg}}\\Delta t$ (6.3.B.1), causing angular momentum $L$ and angular speed $\\omega$ to decay smoothly toward zero.',
    cedCodes: ['6.3.B.1', '6.4.A.2'],
  },
];

export const LAB_7_1_PROMPTS: LabPromptItem[] = [
  {
    id: 'lab-7-1-p1',
    sciencePractice: 'SP 2.D — Experimental Design for SHM Period',
    title: 'Does Amplitude Change the Period of a Spring-Mass Oscillator?',
    predictionQuestion:
      'In Spring-Mass SHM mode (damping OFF), predict how doubling initial amplitude $A$ from $0.40\\text{ m}$ to $0.80\\text{ m}$ changes period $T_s$, maximum speed $v_{\\max}$, and total energy $E$.',
    observationTask:
      'Test $A = 0.40\\text{ m}$ vs. $A = 0.80\\text{ m}$ at fixed $m = 2.0\\text{ kg}$, $k = 50\\text{ N/m}$. Compare $T_s$ and $v_{\\max}$.',
    rubricExplanation:
      'Period $T_s = 2\\pi\\sqrt{m/k}$ is completely independent of amplitude $A$ (7.2.A.1). Doubling $A$ doubles the restoring force and doubles $v_{\\max} = \\omega A$, so the block covers twice the distance in the exact same period while $E = \\frac{1}{2}kA^2$ quadruples.',
    cedCodes: ['7.1.A.1', '7.2.A.1', '7.4.A.1'],
  },
  {
    id: 'lab-7-1-p2',
    sciencePractice: 'SP 3.B — Simple Pendulum Mass Independence',
    title: 'Mass vs. Length in Simple Pendulum Period',
    predictionQuestion:
      'Switch to Simple Pendulum mode at small angle $\\theta_0 = 12^\\circ$. Predict how quadrupling pendulum length $\\ell$ vs. quadrupling bob mass $m$ changes period $T_p$.',
    observationTask:
      'Compare measured $T_p$ when changing $m$ ($1\\text{ kg} \\to 4\\text{ kg}$) vs. changing $\\ell$ ($0.5\\text{ m} \\to 2.0\\text{ m}$).',
    rubricExplanation:
      'For small angles, $T_p = 2\\pi\\sqrt{\\ell/g}$ (7.2.A.2) does not depend on mass $m$ because gravitational restoring torque and rotational inertia both scale linearly with $m$. Quadrupling $\\ell$ multiplies $T_p$ by $\\sqrt{4} = 2$.',
    cedCodes: ['7.2.A.2', '7.2.A.3'],
  },
  {
    id: 'lab-7-1-p3',
    sciencePractice: 'SP 3.C — Testing the Small-Angle Approximation',
    title: 'Small-Angle Breakdown at Large Pendulum Release Angles',
    predictionQuestion:
      'Because $\\sin\\theta < \\theta$ for large angles, predict whether the true nonlinear pendulum period at $\\theta_0 = 75^\\circ$ is longer or shorter than $2\\pi\\sqrt{\\ell/g}$.',
    observationTask:
      'Release the pendulum at $\\theta_0 = 10^\\circ$ and then at $\\theta_0 = 75^\\circ$. Compare the live measured period $T_{\\text{meas}}$ against $T_{\\text{small}} = 2\\pi\\sqrt{\\ell/g}$.',
    rubricExplanation:
      'At large angles $\\sin\\theta$ falls below $\\theta$, so the restoring torque is slightly weaker than a linear SHM force, making the true period noticeably longer (~12% longer at $75^\\circ$) than $2\\pi\\sqrt{\\ell/g}$ (7.1.A, 7.2.A).',
    cedCodes: ['7.1.A.2', '7.2.A.2'],
  },
];

export const LAB_7_2_PROMPTS: LabPromptItem[] = [
  {
    id: 'lab-7-2-p1',
    sciencePractice: 'SP 1.C — Phase Relationships in SHM',
    title: 'Comparing $x(t)$, $v(t)$, and $a(t)$ Turning Points',
    predictionQuestion:
      'At the instant the oscillator reaches maximum positive displacement $x = +A$, predict the values and signs of velocity $v$ and acceleration $a$.',
    observationTask:
      'Run in 0.25x slow motion, pause at $x = +A$, and inspect both the 3D phase rotor projection and the synchronized $x(t), v(t), a(t)$ traces.',
    rubricExplanation:
      'At $x = +A$, the oscillator momentarily stops ($v = 0$) while the restoring force $-kA$ reaches maximum negative magnitude ($a = -\\omega^2 A$) (7.1.A, 7.3.A). Thus $a(t)$ is $180^\\circ$ out of phase with $x(t)$ and $v(t)$ leads by $90^\\circ$.',
    cedCodes: ['7.1.A.1', '7.3.A.1', '7.3.A.2'],
  },
  {
    id: 'lab-7-2-p2',
    sciencePractice: 'SP 2.A — Oscillator Energy Split',
    title: 'Where Are Kinetic and Elastic Potential Energies Equal?',
    predictionQuestion:
      'Predict the displacement $x$ (as a fraction of amplitude $A$) where kinetic energy $K$ equals elastic potential energy $U_s$ (each equal to $\\frac{1}{2}E_{\\text{tot}}$).',
    observationTask:
      'Step slowly near $x = 0.71A$ and inspect the live $K$ and $U_s$ bars on the Energy Bar Chart.',
    rubricExplanation:
      'Setting $U_s = \\frac{1}{2}kx^2 = \\frac{1}{2}(\\frac{1}{2}kA^2)$ gives $x = \\pm\\frac{A}{\\sqrt{2}} \\approx \\pm 0.707 A$, NOT $\\pm 0.5 A$ (7.4.A.1, 7.4.A.2).',
    cedCodes: ['7.4.A.1', '7.4.A.2'],
  },
  {
    id: 'lab-7-2-p3',
    sciencePractice: 'SP 2.D — Damped Oscillator Energy Decay',
    title: 'Effect of Viscous Damping on Amplitude & Total Mechanical Energy',
    predictionQuestion:
      'Toggle Viscous Damping ON. Predict whether total mechanical energy $E = K + U_s$ stays constant and how the envelope of $x(t)$ changes over successive cycles.',
    observationTask:
      'Enable Damping ($b = 0.6\\text{ N}\\cdot\\text{s/m}$) and watch $x(t)$ and the $E_{\\text{th}}$ bar.',
    rubricExplanation:
      'Viscous drag opposes velocity and removes mechanical energy continuously, causing amplitude $A(t)$ to decay exponentially while dissipated thermal energy $E_{\\text{th}}$ rises to match the loss (7.4.A).',
    cedCodes: ['7.3.A.1', '7.4.A.2'],
  },
];

export const LAB_8_1_PROMPTS: LabPromptItem[] = [
  {
    id: 'lab-8-1-p1',
    sciencePractice: 'SP 2.A — Floating Fraction & Archimedes’ Principle',
    title: 'Submerged Volume Fraction of a Floating Block',
    predictionQuestion:
      'Place a wooden block ($\\rho_{\\text{obj}} = 600\\text{ kg/m}^3$) in fresh water ($\\rho_f = 1000\\text{ kg/m}^3$). Predict what percentage of the block’s volume sits below the waterline at equilibrium.',
    observationTask:
      'Set $\\rho_{\\text{obj}} = 600\\text{ kg/m}^3$ and $\\rho_f = 1000\\text{ kg/m}^3$. Let the block settle and inspect the Submerged % readout and $\\vec{F}_b$ vs. $m\\vec{g}$.',
    rubricExplanation:
      'At floating equilibrium, $F_b = mg \\implies \\rho_f V_{\\text{sub}} g = \\rho_{\\text{obj}} V g \\implies \\frac{V_{\\text{sub}}}{V} = \\frac{\\rho_{\\text{obj}}}{\\rho_f} = \\frac{600}{1000} = 60\\%$ (8.1.A, 8.3.A).',
    cedCodes: ['8.1.A.1', '8.3.A.1', '8.3.B.1'],
  },
  {
    id: 'lab-8-1-p2',
    sciencePractice: 'SP 3.B — Hydrostatic Pressure vs. Depth',
    title: 'Gauge Pressure & Absolute Pressure with Depth $h$',
    predictionQuestion:
      'Move the pressure probe from depth $h = 1.0\\text{ m}$ to $h = 2.0\\text{ m}$ in water. Predict whether **gauge pressure** doubles and whether **absolute pressure** doubles.',
    observationTask:
      'Slide Probe Depth $h$ from $1.0\\text{ m}$ to $2.0\\text{ m}$ and compare $P_{\\text{gauge}} = \\rho g h$ vs. $P_{\\text{abs}} = P_0 + \\rho g h$.',
    rubricExplanation:
      'Gauge pressure $P_{\\text{gauge}} = \\rho g h$ is directly proportional to $h$, so it doubles from $9.81\\text{ kPa}$ to $19.62\\text{ kPa}$ (8.2.B.1). Absolute pressure $P = P_0 + \\rho g h$ includes atmospheric $P_0 = 101.3\\text{ kPa}$, so it increases by $+9.81\\text{ kPa}$ rather than doubling.',
    cedCodes: ['8.2.A.1', '8.2.B.1', '8.2.B.2'],
  },
  {
    id: 'lab-8-1-p3',
    sciencePractice: 'SP 3.C — Sinking vs. Buoyant Force',
    title: 'Does Buoyant Force Disappear When an Object Sinks?',
    predictionQuestion:
      'Increase object density to $\\rho_{\\text{obj}} = 2400\\text{ kg/m}^3$ in water so it sinks to the tank floor. Predict whether buoyant force $F_b$ becomes zero or remains $\\rho_f V g$.',
    observationTask:
      'Set $\\rho_{\\text{obj}} = 2400\\text{ kg/m}^3$, let the block settle on the bottom, and inspect $\\vec{F}_b$, $m\\vec{g}$, and normal floor force $F_n$.',
    rubricExplanation:
      'The sunken block still displaces its full volume $V$ of water, so upward buoyant force remains $F_b = \\rho_f V g > 0$ (8.3.A). Because $mg > F_b$, the tank floor supplies the remaining upward normal force $F_n = mg - F_b$.',
    cedCodes: ['8.3.A.1', '8.3.B.1'],
  },
];

export const LAB_8_2_PROMPTS: LabPromptItem[] = [
  {
    id: 'lab-8-2-p1',
    sciencePractice: 'SP 3.B — Continuity & Bernoulli’s Principle',
    title: 'Why Fluid Pressure Drops Inside a Narrow Constriction',
    predictionQuestion:
      'In Venturi Constriction mode, reduce throat area $A_2$ to half of inlet area $A_1$. Predict how fluid speed $v_2$ and piezometer pressure column height $h_2$ at the throat change.',
    observationTask:
      'Adjust Throat Area $A_2$ live to $0.5 A_1$ and watch the streamline particles and the middle piezometer fluid column.',
    rubricExplanation:
      'By Continuity ($A_1 v_1 = A_2 v_2$), halving $A_2$ doubles flow speed ($v_2 = 2v_1$) (8.4.A). By Bernoulli’s equation ($P_1 + \\frac{1}{2}\\rho v_1^2 = P_2 + \\frac{1}{2}\\rho v_2^2$), the higher kinetic energy density requires static pressure $P_2$ and column height $h_2$ to drop (8.4.B).',
    cedCodes: ['8.4.A.1', '8.4.B.1'],
  },
  {
    id: 'lab-8-2-p2',
    sciencePractice: 'SP 2.A — Torricelli’s Theorem',
    title: 'Efflux Speed vs. Water Depth Above the Spout',
    predictionQuestion:
      'Switch to Torricelli Spout mode. Predict how quadrupling depth $h$ below the water surface changes exit speed $v = \\sqrt{2gh}$.',
    observationTask:
      'Compare exit speed $v$ at depth $h = 0.5\\text{ m}$ vs. $h = 2.0\\text{ m}$ and inspect the live Bernoulli equation panel.',
    rubricExplanation:
      'Applying Bernoulli’s equation between the open top surface ($v_1 \\approx 0$, $P = P_0$) and open spout ($P = P_0$) gives $v = \\sqrt{2gh}$ (8.4.B.2). Quadrupling $h$ doubles exit speed $v$.',
    cedCodes: ['8.4.B.1', '8.4.B.2'],
  },
  {
    id: 'lab-8-2-p3',
    sciencePractice: 'SP 2.D — Maximizing Torricelli Horizontal Range',
    title: 'Which Spout Depth Maximizes Horizontal Jet Range?',
    predictionQuestion:
      'For a tank of total water height $H = 3.0\\text{ m}$ above the bench, predict which spout depth $h$ maximizes horizontal landing range $R = 2\\sqrt{h(H - h)}$.',
    observationTask:
      'Sweep Spout Depth $h$ from $0.4\\text{ m}$ to $2.6\\text{ m}$ and watch the parabolic water stream landing range $R$.',
    rubricExplanation:
      'The product $h(H - h)$ is maximized at the exact midpoint $h = H/2 = 1.5\\text{ m}$, giving maximum range $R_{\\max} = H = 3.0\\text{ m}$ — balancing high efflux speed against fall time (8.4.B).',
    cedCodes: ['8.4.B.2'],
  },
];
