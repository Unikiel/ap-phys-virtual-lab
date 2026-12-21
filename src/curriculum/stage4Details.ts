import type { LabPromptItem } from './types';

export const LAB_9_1_PROMPTS: LabPromptItem[] = [
  {
    id: 'lab-9-1-p1',
    sciencePractice: 'SP 2.A — Ideal Gas Law & First Law ($P\\text{–}V$ Processes)',
    title: 'Isobaric Expansion: Heat Input vs. Work Done',
    predictionQuestion:
      'In Isobaric mode ($P = \\text{const}$), expand $n = 1.0\\text{ mol}$ of monatomic ideal gas so its volume doubles ($V \\to 2V$). Predict the signs of work done ON the gas $W = -P\\Delta V$, change in internal energy $\\Delta U = \\frac{3}{2}nR\\Delta T$, and heat added $Q$.',
    observationTask:
      'Select Isobaric Expansion, slide the volume ratio from $1.0\\times$ to $2.0\\times$, and inspect the live $P\\text{–}V$ diagram area and $\\Delta U, Q, W$ energy bars.',
    rubricExplanation:
      'At constant pressure, doubling volume doubles absolute temperature ($T \\to 2T$, 9.2.A). Thus $\\Delta U = \\frac{3}{2}P\\Delta V > 0$, work done ON the gas is negative ($W = -P\\Delta V < 0$), and by the First Law $\\Delta U = Q + W \\implies Q = \\Delta U - W = \\frac{5}{2}P\\Delta V > 0$ (9.4.A, 9.4.B).',
    cedCodes: ['9.1.A.1', '9.2.A.1', '9.4.A.1', '9.4.B.1'],
  },
  {
    id: 'lab-9-1-p2',
    sciencePractice: 'SP 3.B — Isothermal vs. Adiabatic Compression',
    title: 'Why Adiabatic Compression Heats a Gas Faster',
    predictionQuestion:
      'Compress the gas to half its volume ($V \\to 0.5V$) in Isothermal mode vs. Adiabatic mode ($Q = 0$). Predict which process ends at higher pressure and higher molecular speed $v_{\\text{rms}}$.',
    observationTask:
      'Compare the final $P$, $T$, and molecular motion at $0.5V$ for Isothermal vs. Adiabatic compression.',
    rubricExplanation:
      'In adiabatic compression ($Q = 0$), positive work done ON the gas goes entirely into internal energy ($\\Delta U = W > 0$), raising $T$ and $v_{\\text{rms}} = \\sqrt{3k_B T/m}$ (9.1.A, 9.4.A). Since $PV^{5/3} = \\text{const}$, pressure rises by $2^{5/3} \\approx 3.17\\times$ vs. only $2\\times$ isothermally.',
    cedCodes: ['9.1.A.1', '9.2.A.2', '9.4.A.1'],
  },
  {
    id: 'lab-9-1-p3',
    sciencePractice: 'SP 1.C — Isochoric Heating ($W = 0$)',
    title: 'Locked Piston: Zero Mechanical Work',
    predictionQuestion:
      'Switch to Isochoric mode (locked piston, $\\Delta V = 0$) and double the temperature. Predict the work $W$ done on the gas and how heat $Q$ compares to $\\Delta U$.',
    observationTask:
      'Run Isochoric Heating while inspecting the vertical $P\\text{–}V$ trace and the $W$, $Q$, and $\\Delta U$ bars.',
    rubricExplanation:
      'Because $\\Delta V = 0$, the area under the vertical $P\\text{–}V$ segment is zero ($W = -P\\Delta V = 0$), so $100\\%$ of heat transfer becomes internal energy: $\\Delta U = Q$ (9.4.A, 9.4.B).',
    cedCodes: ['9.4.A.1', '9.4.B.2'],
  },
];

export const LAB_9_2_PROMPTS: LabPromptItem[] = [
  {
    id: 'lab-9-2-p1',
    sciencePractice: 'SP 2.A — Fourier Thermal Conduction Scaling',
    title: 'How Rod Length $L$ and Conductivity $k$ Control Heat Flow',
    predictionQuestion:
      'In Thermal Conduction mode, predict how doubling rod length $L$ vs. switching from Aluminum ($k = 205$) to Copper ($k = 385\\text{ W/(m}\\cdot\\text{K)}$) changes the steady-state heat transfer rate $Q/\\Delta t$.',
    observationTask:
      'Compare $Q/\\Delta t$ across Copper, Aluminum, Steel, and Glass, then double rod length $L$ live.',
    rubricExplanation:
      'By Fourier’s law $\\frac{Q}{\\Delta t} = \\frac{kA\\Delta T}{L}$ (9.5.B), doubling $L$ halves the rate of thermal energy transfer, while switching to higher thermal conductivity $k$ increases it proportionally.',
    cedCodes: ['9.3.A.1', '9.5.B.1'],
  },
  {
    id: 'lab-9-2-p2',
    sciencePractice: 'SP 2.B — Calorimetry Equilibrium Temperature',
    title: 'Why Water Dominates Final Equilibrium Temperature',
    predictionQuestion:
      'Switch to Calorimetry Mixing mode with $1.0\\text{ kg}$ of hot Copper ($T_1 = 90^\\circ\\text{C}$, $c = 385\\text{ J/(kg}\\cdot\\text{K)}$) dropped into $1.0\\text{ kg}$ of cool Water ($T_2 = 20^\\circ\\text{C}$, $c = 4186\\text{ J/(kg}\\cdot\\text{K)}$). Predict whether $T_f$ sits close to $55^\\circ\\text{C}$ or much closer to $20^\\circ\\text{C}$.',
    observationTask:
      'Run the mixing simulation and observe $T_1(t)$, $T_2(t)$, and final equilibrium $T_f$.',
    rubricExplanation:
      'Energy conservation $m_1 c_1(T_f - T_1) + m_2 c_2(T_f - T_2) = 0$ gives $T_f = \\frac{m_1 c_1 T_1 + m_2 c_2 T_2}{m_1 c_1 + m_2 c_2} \\approx 25.9^\\circ\\text{C}$ (9.3.A, 9.5.A) because water’s specific heat is nearly $11\\times$ larger than copper’s.',
    cedCodes: ['9.3.A.1', '9.5.A.1'],
  },
  {
    id: 'lab-9-2-p3',
    sciencePractice: 'SP 3.C — Thermal Equilibrium Condition',
    title: 'When Does Net Heat Transfer Stop?',
    predictionQuestion:
      'In Calorimetry mode, at the instant $T_1 = T_2 = T_f$, do the copper and water have equal total thermal energy, or equal average kinetic energy per particle?',
    observationTask:
      'Inspect the final $T_f$ readout and total energy transferred $|Q|$ once the curves flatten.',
    rubricExplanation:
      'Thermal equilibrium occurs strictly when temperatures equalize ($T_1 = T_2$), meaning equal average translational kinetic energy per particle and zero net heat flow—NOT equal total internal energy (9.1.A, 9.3.A).',
    cedCodes: ['9.1.A.1', '9.3.A.2'],
  },
];

export const LAB_9_3_PROMPTS: LabPromptItem[] = [
  {
    id: 'lab-9-3-p1',
    sciencePractice: 'SP 3.B — Statistical Entropy & Irreversibility',
    title: 'Why Gas Molecules Never Spontaneously Return to One Half',
    predictionQuestion:
      'Confine $N = 60$ gas molecules in the left chamber, then remove the central partition. Predict how the left fraction $N_L/N$ and Boltzmann entropy $S/k_B = \\ln \\Omega$ evolve.',
    observationTask:
      'Click Remove Partition, press Play, and watch both the 3D mixing and the live $S/k_B$ and $N_L(t)$ curves.',
    rubricExplanation:
      'The number of microstates $\\Omega = \\binom{N}{N_L}$ peaks overwhelmingly near $N_L = N/2$ ($\\sim 10^{17}$ microstates for $N = 60$ vs. only $1$ microstate for all molecules on the left), so spontaneous evolution drives $\\Delta S \\ge 0$ (9.6.A).',
    cedCodes: ['9.6.A.1', '9.6.A.2'],
  },
  {
    id: 'lab-9-3-p2',
    sciencePractice: 'SP 2.D — Small-$N$ Fluctuations vs. Macroscopic Law',
    title: 'Comparing Entropy Fluctuations at $N = 16$ vs. $N = 80$',
    predictionQuestion:
      'Predict whether temporary dips in entropy (momentary clustering on one side) are larger for $N = 16$ molecules or $N = 80$ molecules.',
    observationTask:
      'Compare the amplitude of $N_L/N$ fluctuations at $N = 16$ vs. $N = 80$.',
    rubricExplanation:
      'Relative statistical fluctuations scale as $1/\\sqrt{N}$: small systems fluctuate noticeably, whereas macroscopic systems ($N \\sim 10^{23}$) obey the Second Law ($\\Delta S \\ge 0$) with overwhelming certainty (9.6.A).',
    cedCodes: ['9.6.A.1', '9.6.A.2'],
  },
  {
    id: 'lab-9-3-p3',
    sciencePractice: 'SP 3.C — Free Expansion Internal Energy',
    title: 'Temperature During Isolated Adiabatic Free Expansion',
    predictionQuestion:
      'As the ideal gas expands freely into the empty right half of the insulated box ($Q = 0$, $W = 0$), predict what happens to its temperature $T$ and entropy $S$.',
    observationTask:
      'Check the mean kinetic speed readout vs. entropy $S/k_B$ before and after opening the partition.',
    rubricExplanation:
      'Because the container is insulated ($Q = 0$) and molecules expand into vacuum against zero opposing force ($W = 0$), $\\Delta U = 0$ and temperature stays constant while entropy $S$ strictly increases (9.4.A, 9.6.A).',
    cedCodes: ['9.4.A.1', '9.6.A.1'],
  },
];

export const LAB_10_1_PROMPTS: LabPromptItem[] = [
  {
    id: 'lab-10-1-p1',
    sciencePractice: 'SP 2.A — Coulomb’s Law & Vector Superposition',
    title: 'Zero-Field Point Between Two Positive Charges',
    predictionQuestion:
      'Place $q_1 = +4\\,\\mu\\text{C}$ and $q_2 = +4\\,\\mu\\text{C}$ symmetrically on the $x$-axis. Predict the net electric field $\\vec{E}$ at the exact midpoint $(0, 0)$ vs. for an opposite dipole ($+4\\,\\mu\\text{C}$ and $-4\\,\\mu\\text{C}$).',
    observationTask:
      'Position the probe at $x = 0, z = 0$ for both $+4/+4$ and $+4/-4$ configurations and inspect the 3D field needles and live $|\\vec{E}|$ readout.',
    rubricExplanation:
      'Two equal positive charges produce equal and opposite fields at the midpoint, cancelling to $\\vec{E} = 0$ (10.3.A). For a dipole ($+q$ and $-q$), both contributions point from $+q$ toward $-q$ and ADD constructively.',
    cedCodes: ['10.1.A.1', '10.3.A.1', '10.3.B.1'],
  },
  {
    id: 'lab-10-1-p2',
    sciencePractice: 'SP 3.B — Inverse-Square Distance Scaling',
    title: 'Doubling Distance From a Single Source Charge',
    predictionQuestion:
      'Set $q_2 = 0$ so only $q_1 = +4\\,\\mu\\text{C}$ remains. Predict how moving the probe from $r = 1.0\\text{ m}$ to $r = 2.0\\text{ m}$ changes $|\\vec{E}|$ and $|\\vec{F}_E|$.',
    observationTask:
      'Read $|\\vec{E}|$ and $|\\vec{F}_E|$ at $1.0\\text{ m}$ vs. $2.0\\text{ m}$ from $q_1$.',
    rubricExplanation:
      'Because $|\\vec{E}| = \\frac{1}{4\\pi\\varepsilon_0}\\frac{|q|}{r^2}$ (10.1.A, 10.3.A), doubling distance $r$ divides field strength and electric force by $2^2 = 4$.',
    cedCodes: ['10.1.A.1', '10.3.A.1'],
  },
  {
    id: 'lab-10-1-p3',
    sciencePractice: 'SP 3.C — Sign of Test Charge vs. Field Direction',
    title: 'Force Direction on a Negative Test Charge',
    predictionQuestion:
      'Flip probe charge $q_0$ from $+1\\,\\mu\\text{C}$ to $-1\\,\\mu\\text{C}$ without moving the source charges. Predict whether $\\vec{E}$ changes and how $\\vec{F}_E$ changes.',
    observationTask:
      'Toggle $q_0$ from positive to negative and compare the $\\vec{E}$ and $\\vec{F}_E$ vectors at the probe.',
    rubricExplanation:
      'Electric field $\\vec{E}$ depends solely on the source charges and stays unchanged, while $\\vec{F}_E = q_0\\vec{E}$ reverses direction ($180^\\circ$) for a negative test charge (10.3.A).',
    cedCodes: ['10.2.A.1', '10.3.A.1'],
  },
];

export const LAB_10_2_PROMPTS: LabPromptItem[] = [
  {
    id: 'lab-10-2-p1',
    sciencePractice: 'SP 2.A — Scalar Potential vs. Vector Field',
    title: 'Can Potential $V$ Be Zero Where Electric Field $\\vec{E} \\ne 0$?',
    predictionQuestion:
      'For an electric dipole ($q_1 = +4\\,\\mu\\text{C}$, $q_2 = -4\\,\\mu\\text{C}$), predict the values of electric potential $V$ and field magnitude $|\\vec{E}|$ along the perpendicular bisector ($x = 0$).',
    observationTask:
      'Inspect the 3D potential terrain along $x = 0$ and read both $V$ and $|\\vec{E}|$ at the midpoint.',
    rubricExplanation:
      'Potential is a scalar sum $V = k\\frac{q_1}{r_1} + k\\frac{q_2}{r_2} = 0$ everywhere on the bisector, yet the surface slopes steeply downhill from $+q$ to $-q$, giving a strong nonzero field $|\\vec{E}| = |\\Delta V / \\Delta r| > 0$ perpendicular to the $V = 0$ equipotential (10.5.A, 10.5.B).',
    cedCodes: ['10.5.A.1', '10.5.B.1'],
  },
  {
    id: 'lab-10-2-p2',
    sciencePractice: 'SP 3.B — Electrostatic Energy Conservation',
    title: 'Releasing a Positive Test Charge Near a Positive Peak',
    predictionQuestion:
      'Release a positive test charge $+q_0$ near the positive potential peak. Predict how its kinetic energy $K$ and electric potential energy $U_E = q_0 V$ evolve as it accelerates downhill.',
    observationTask:
      'Press Play and observe the test charge sliding down the 3D potential hill alongside the $K$, $U_E$, and $E_{\\text{tot}}$ bar chart.',
    rubricExplanation:
      'By conservation of electric energy (10.4.A, 10.7.A), the loss in potential energy $\\Delta U_E = q_0\\Delta V < 0$ converts directly into kinetic energy $\\Delta K = -\\Delta U_E > 0$ with constant total energy.',
    cedCodes: ['10.4.A.1', '10.7.A.1'],
  },
  {
    id: 'lab-10-2-p3',
    sciencePractice: 'SP 1.C — Negative Test Charge Moving Uphill in $V$',
    title: 'Which Direction Does a Negative Charge Accelerate in Potential $V$?',
    predictionQuestion:
      'Flip test charge sign to $-q_0$. Predict whether it accelerates toward lower potential $V$ or higher potential $V$.',
    observationTask:
      'Set $q_0 < 0$, press Play, and watch which charge peak the particle moves toward.',
    rubricExplanation:
      'Because $U_E = q_0 V$, a negative charge lowers its potential energy $U_E$ by moving toward HIGHER electric potential $V$ (toward the positive source charge) (10.4.A, 10.5.A).',
    cedCodes: ['10.4.A.1', '10.5.A.1'],
  },
];

export const LAB_10_3_PROMPTS: LabPromptItem[] = [
  {
    id: 'lab-10-3-p1',
    sciencePractice: 'SP 3.B — Dielectric Insertion: Connected vs. Isolated',
    title: 'Inserting a Dielectric Slab With Battery Connected vs. Disconnected',
    predictionQuestion:
      'Slide a glass dielectric ($\\kappa = 4.0$) between the plates while (a) connected to a $12\\text{ V}$ battery, and (b) disconnected from the battery. Predict how $C$, $Q$, $\\Delta V$, $E$, and stored energy $U_C$ change in each case.',
    observationTask:
      'Test both battery modes while sliding $\\kappa$ from $1.0$ to $4.0$ and watching the live readout bars.',
    rubricExplanation:
      'Capacitance always rises $4\\times$ ($C = \\kappa\\varepsilon_0 A/d$). With battery CONNECTED, $\\Delta V$ and $E = \\Delta V/d$ stay fixed, so $Q = C\\Delta V$ and $U_C = \\frac{1}{2}C(\\Delta V)^2$ both rise $4\\times$. When DISCONNECTED, $Q$ is trapped, so $\\Delta V = Q/C$, $E$, and $U_C = \\frac{Q^2}{2C}$ all drop to $\\frac{1}{4}$ (10.6.A, 10.7.A).',
    cedCodes: ['10.6.A.1', '10.6.A.2', '10.7.A.1'],
  },
  {
    id: 'lab-10-3-p2',
    sciencePractice: 'SP 2.A — Pulling Plates Apart While Isolated',
    title: 'Does Pulling Isolated Capacitor Plates Apart Increase Stored Energy?',
    predictionQuestion:
      'Disconnect the battery (constant $Q$) and double plate separation $d$. Predict what happens to electric field $E$ and stored energy $U_C$.',
    observationTask:
      'Switch to Battery Disconnected, double $d$, and inspect $E$, $\\Delta V$, and $U_C$.',
    rubricExplanation:
      'At fixed charge $Q$, $E = \\frac{Q}{\\kappa\\varepsilon_0 A}$ stays constant while $C$ halves and $\\Delta V = Ed$ doubles, so $U_C = \\frac{Q^2}{2C}$ DOUBLES because your hand does positive mechanical work pulling attracting plates apart (10.6.A, 10.7.A).',
    cedCodes: ['10.6.A.1', '10.7.A.2'],
  },
  {
    id: 'lab-10-3-p3',
    sciencePractice: 'SP 2.B — Uniform Electric Field Between Plates',
    title: 'Electric Field Strength vs. Plate Separation at Fixed Voltage',
    predictionQuestion:
      'With the battery CONNECTED at $\\Delta V = 12\\text{ V}$, halve plate separation $d$. Predict how electric field $|\\vec{E}|$ changes.',
    observationTask:
      'Keep Battery Connected and halve $d$ while observing the 3D $\\vec{E}$ vectors and readout.',
    rubricExplanation:
      'Since $|\\vec{E}| = \\Delta V / d$ (10.5.B, 10.6.A), halving $d$ at fixed $\\Delta V$ doubles the electric field strength between the plates.',
    cedCodes: ['10.5.B.1', '10.6.A.1'],
  },
];

export const LAB_11_1_PROMPTS: LabPromptItem[] = [
  {
    id: 'lab-11-1-p1',
    sciencePractice: 'SP 2.A — Real Battery Terminal Voltage Droop',
    title: 'Why Terminal Voltage Falls Below EMF Under Heavy Load',
    predictionQuestion:
      'Connect a real battery ($\\mathcal{E} = 12\\text{ V}$, internal resistance $r = 2.0\\,\\Omega$) to a $4.0\\,\\Omega$ load. Predict circuit current $I$ and terminal voltage $\\Delta V_{\\text{term}} = \\mathcal{E} - Ir$.',
    observationTask:
      'Set $\\mathcal{E} = 12\\text{ V}$, $r = 2.0\\,\\Omega$, adjust wire geometry to $R \\approx 4.0\\,\\Omega$, and inspect the live $\\Delta V_{\\text{term}}(I)$ line.',
    rubricExplanation:
      'Total resistance is $R + r = 6.0\\,\\Omega$, so $I = \\frac{12}{6} = 2.0\\text{ A}$ and $\\Delta V_{\\text{term}} = 12 - (2.0)(2.0) = 8.0\\text{ V}$ (11.2.A, 11.3.A). The slope of $\\Delta V_{\\text{term}}$ vs. $I$ equals $-r$.',
    cedCodes: ['11.1.A.1', '11.2.A.1', '11.3.A.1'],
  },
  {
    id: 'lab-11-1-p2',
    sciencePractice: 'SP 2.B — Wire Geometry Resistivity Scaling',
    title: 'Doubling Wire Length vs. Doubling Wire Radius',
    predictionQuestion:
      'For a cylindrical conductor $R = \\rho\\ell / (\\pi r_w^2)$, predict how doubling wire length $\\ell$ vs. doubling wire radius $r_w$ changes resistance $R$ and current $I$.',
    observationTask:
      'Adjust wire length $\\ell$ and cross-section area $A$ live on the 3D bench and watch the conductor physically resize and current speed change.',
    rubricExplanation:
      'Resistance scales linearly with length ($R \\propto \\ell$) and inversely with area ($R \\propto 1/A = 1/(\\pi r_w^2)$) (11.3.B). Doubling $\\ell$ doubles $R$, whereas doubling radius quadruples $A$ and cuts $R$ to one-quarter.',
    cedCodes: ['11.3.A.1', '11.3.B.1'],
  },
  {
    id: 'lab-11-1-p3',
    sciencePractice: 'SP 3.B — Maximum Power Transfer Theorem',
    title: 'Which Load Resistance Maximizes Power Delivered to the Load?',
    predictionQuestion:
      'With fixed internal resistance $r = 2.0\\,\\Omega$, predict what load resistance $R$ maximizes load power $P_R = I^2 R$.',
    observationTask:
      'Sweep load resistance $R$ from $0.5\\,\\Omega$ to $8.0\\,\\Omega$ and watch the live $P_{\\text{load}}$ readout and glow intensity.',
    rubricExplanation:
      'Load power $P_R = \\frac{\\mathcal{E}^2 R}{(R + r)^2}$ peaks strictly when load resistance matches internal resistance ($R = r = 2.0\\,\\Omega$) (11.2.A, 11.4.A).',
    cedCodes: ['11.2.A.1', '11.4.A.1'],
  },
];

export const LAB_11_2_PROMPTS: LabPromptItem[] = [
  {
    id: 'lab-11-2-p1',
    sciencePractice: 'SP 2.A — Kirchhoff’s Junction Rule & Current Divider',
    title: 'How Current Splits Between Unequal Parallel Branches',
    predictionQuestion:
      'With $R_2 = 10\\,\\Omega$ in parallel with $R_3 = 30\\,\\Omega$, predict the exact ratio $I_2 / I_3$ and verify $I_1 = I_2 + I_3$.',
    observationTask:
      'Set $R_2 = 10\\,\\Omega$, $R_3 = 30\\,\\Omega$, and observe both the animated branch carrier densities/speeds and live ammeter readouts.',
    rubricExplanation:
      'Parallel branches share the same voltage drop $\\Delta V_p$, so $I_2 / I_3 = R_3 / R_2 = 30/10 = 3:1$ (three-quarters of $I_1$ takes the lower-resistance $10\\,\\Omega$ path), while $I_1 = I_2 + I_3$ strictly conserves charge (11.5.A, 11.7.A).',
    cedCodes: ['11.5.A.1', '11.7.A.1'],
  },
  {
    id: 'lab-11-2-p2',
    sciencePractice: 'SP 1.C — Kirchhoff’s Loop Rule Voltage Elevation',
    title: 'Tracing Potential Around Any Closed Loop ($\\sum \\Delta V = 0$)',
    predictionQuestion:
      'Compare the sum of voltage drops $\\Delta V_{R1} + \\Delta V_{R2}$ around the inner loop vs. $\\Delta V_{R1} + \\Delta V_{R3}$ around the outer loop relative to battery EMF $\\mathcal{E}$.',
    observationTask:
      'Inspect the 3D potential elevation towers rising at each node as you vary $R_1, R_2, R_3$.',
    rubricExplanation:
      'By conservation of energy (Kirchhoff’s Loop Rule, 11.6.A), every closed path starting and ending at the negative terminal satisfies $\\mathcal{E} - \\Delta V_{R1} - \\Delta V_p = 0$, so both parallel branches drop the exact same height back to $0\\text{ V}$.',
    cedCodes: ['11.5.A.1', '11.6.A.1'],
  },
  {
    id: 'lab-11-2-p3',
    sciencePractice: 'SP 3.B — Adding Parallel Load Decreases $R_{\\text{eq}}$',
    title: 'Effect of Lowering $R_3$ on Total Current and $\\Delta V_{R1}$',
    predictionQuestion:
      'Predict what happens to total equivalent resistance $R_{\\text{eq}}$, total battery current $I_1$, and voltage across series resistor $R_1$ when you reduce parallel branch $R_3$.',
    observationTask:
      'Slide $R_3$ downward live and observe $R_{\\text{eq}}$, $I_1$, $\\Delta V_{R1}$, and $\\Delta V_p$.',
    rubricExplanation:
      'Lowering $R_3$ opens an easier parallel path, decreasing $R_{\\text{eq}}$ and increasing total current $I_1$. Larger $I_1$ increases $\\Delta V_{R1} = I_1 R_1$, which leaves LESS voltage $\\Delta V_p = \\mathcal{E} - \\Delta V_{R1}$ across the parallel block (11.5.A, 11.6.A).',
    cedCodes: ['11.5.A.2', '11.6.A.1', '11.7.A.1'],
  },
];

export const LAB_11_3_PROMPTS: LabPromptItem[] = [
  {
    id: 'lab-11-3-p1',
    sciencePractice: 'SP 2.A — RC Time Constant ($\\tau = RC$)',
    title: 'Capacitor Voltage After Exactly One Time Constant $t = \\tau$',
    predictionQuestion:
      'Charge an uncharged capacitor ($R = 2.0\\text{ k}\\Omega$, $C = 500\\,\\mu\\text{F}$, $\\tau = 1.0\\text{ s}$) from a $12.0\\text{ V}$ battery. Predict $V_C$, $V_R$, and current $I$ at $t = 0$, $t = \\tau$, and $t \\gg \\tau$.',
    observationTask:
      'Press Play in Charge mode and read $V_C(t)$ and $I(t)$ at $t = 0$, $t = 1.0\\text{ s}$, and $t = 5.0\\text{ s}$.',
    rubricExplanation:
      'At $t = 0$, the uncharged capacitor acts like a short ($V_C = 0$, $I_0 = \\mathcal{E}/R = 6.0\\text{ mA}$). At $t = \\tau$, $V_C = \\mathcal{E}(1 - e^{-1}) \\approx 63.2\\%\\,\\mathcal{E} = 7.59\\text{ V}$ and $I = 36.8\\%\\,I_0$. As $t \\to \\infty$, the full capacitor acts like an open switch ($V_C = \\mathcal{E}, I = 0$) (11.8.A).',
    cedCodes: ['11.8.A.1', '11.8.A.2'],
  },
  {
    id: 'lab-11-3-p2',
    sciencePractice: 'SP 1.C — Kirchhoff Loop Check During Charging',
    title: 'Why $V_C(t) + V_R(t)$ Always Equals $\\mathcal{E}$',
    predictionQuestion:
      'As the capacitor charges, $V_C(t)$ rises exponentially while $V_R(t) = I(t)R$ falls exponentially. Predict the sum $V_C(t) + V_R(t)$ at every instant.',
    observationTask:
      'Inspect both curves simultaneously on the live oscilloscope graph during charging.',
    rubricExplanation:
      'By Kirchhoff’s Loop Rule, $\\mathcal{E} - V_R(t) - V_C(t) = 0 \\implies V_C(t) + V_R(t) = \\mathcal{E}$ at EVERY instant from $t = 0$ to steady state (11.6.A, 11.8.A).',
    cedCodes: ['11.6.A.1', '11.8.A.1'],
  },
  {
    id: 'lab-11-3-p3',
    sciencePractice: 'SP 3.B — Discharging Through a Larger Resistor',
    title: 'Effect of Doubling $R$ on Discharge Time and Peak Current',
    predictionQuestion:
      'Flip the switch to Discharge mode from $12\\text{ V}$, and compare $R = 2.0\\text{ k}\\Omega$ vs. $R = 4.0\\text{ k}\\Omega$. Predict how initial discharge current and time constant $\\tau$ change.',
    observationTask:
      'Switch to Discharge, test both resistances, and compare $\\tau$ and $I(t)$.',
    rubricExplanation:
      'Doubling $R$ halves initial discharge current $I_0 = V_0 / R$ and doubles time constant $\\tau = RC$, stretching the exponential decay curve to twice the duration (11.8.A).',
    cedCodes: ['11.8.A.1', '11.8.A.2'],
  },
];

export const LAB_12_1_PROMPTS: LabPromptItem[] = [
  {
    id: 'lab-12-1-p1',
    sciencePractice: 'SP 2.A — Cyclotron Radius & Zero Magnetic Work',
    title: 'Why Magnetic Force Curves a Charge Without Changing Its Speed',
    predictionQuestion:
      'Inject a positive charge perpendicular to uniform $\\vec{B}$ ($\\theta = 0^\\circ$ pitch). Predict how doubling speed $v_0$ changes cyclotron radius $r = \\frac{mv}{|q|B}$ and kinetic energy $K(t)$.',
    observationTask:
      'Run Cyclotron mode at $v_0 = 2.0\\text{ m/s}$ vs. $v_0 = 4.0\\text{ m/s}$ and check both orbital radius $r$ and Energy Drift %.',
    rubricExplanation:
      'Because $\\vec{F}_B = q\\vec{v} \\times \\vec{B}$ is strictly perpendicular to $\\vec{v}$ at every instant, magnetic force does ZERO work ($W_B = 0$), keeping speed and kinetic energy strictly constant while doubling $v_0$ doubles $r = \\frac{mv}{|q|B}$ (12.2.A).',
    cedCodes: ['12.1.A.1', '12.2.A.1', '12.2.A.2'],
  },
  {
    id: 'lab-12-1-p2',
    sciencePractice: 'SP 3.B — Crossed $\\vec{E}$ & $\\vec{B}$ Velocity Selector',
    title: 'Achieving a Straight Undeflected Beam in Crossed Fields',
    predictionQuestion:
      'Enable the crossed Electric Field Velocity Selector ($E = 4.0\\text{ V/m}$, $B = 1.0\\text{ T}$). Predict the exact injection speed $v_{\\text{sel}} = E/B$ that travels in a straight line regardless of mass $m$ or charge $q$.',
    observationTask:
      'Enable Velocity Selector, set $v_0 = E/B$, and observe the straight beam; then slightly raise or lower $v_0$ to see which way it deflects.',
    rubricExplanation:
      'Setting electric force equal and opposite to magnetic force gives $|q|E = |q|vB \\implies v = E/B$, completely independent of $q$ and $m$ (12.2.A). Faster charges curve with $\\vec{F}_B$; slower charges deflect with $\\vec{F}_E$.',
    cedCodes: ['12.2.A.1', '12.2.A.2'],
  },
  {
    id: 'lab-12-1-p3',
    sciencePractice: 'SP 3.C — Force Between Parallel Current Wires',
    title: 'Do Parallel Currents Attract or Repel?',
    predictionQuestion:
      'Switch to Parallel Current Wires mode with both currents flowing in the SAME direction ($+I_1, +I_2$). Predict whether the wires attract or repel, and what happens if you reverse $I_2$.',
    observationTask:
      'Inspect the circular $\\vec{B}$ field rings around wire 1 at the location of wire 2 and apply the right-hand rule for $\\vec{F}_B = I_2\\vec{\\ell} \\times \\vec{B}_1$.',
    rubricExplanation:
      'Parallel currents in the SAME direction attract with force per length $F/L = \\frac{\\mu_0 I_1 I_2}{2\\pi d}$ (12.1.B, 12.3.A); reversing one current reverses $\\vec{F}_B$ to mutual repulsion.',
    cedCodes: ['12.1.B.1', '12.3.A.1', '12.3.A.2'],
  },
];

export const LAB_12_2_PROMPTS: LabPromptItem[] = [
  {
    id: 'lab-12-2-p1',
    sciencePractice: 'SP 2.A — Faraday’s Law & Motional EMF',
    title: 'How Sliding Bar Speed $v$ and Field $B$ Determine Induced EMF',
    predictionQuestion:
      'Slide a bar of length $\\ell = 1.5\\text{ m}$ at speed $v = 2.0\\text{ m/s}$ through a vertical field $B = 1.0\\text{ T}$ across a $R = 3.0\\,\\Omega$ load. Predict induced EMF $|\\mathcal{E}| = B\\ell v$, induced current $I$, and magnetic braking force $F_B$.',
    observationTask:
      'Set $B = 1.0\\text{ T}$, $\\ell = 1.5\\text{ m}$, $v = 2.0\\text{ m/s}$, $R = 3.0\\,\\Omega$, and inspect the live $\\Phi_B(t)$, $\\mathcal{E}$, $I$, and $\\vec{F}_B$ vectors.',
    rubricExplanation:
      'Rate of flux change gives $|\\mathcal{E}| = |\\Delta\\Phi_B/\\Delta t| = B\\ell v = (1.0)(1.5)(2.0) = 3.0\\text{ V}$, driving current $I = \\mathcal{E}/R = 1.0\\text{ A}$ and opposing braking force $F_B = I\\ell B = 1.5\\text{ N}$ (12.4.A, 12.4.B).',
    cedCodes: ['12.4.A.1', '12.4.B.1', '12.4.B.2'],
  },
  {
    id: 'lab-12-2-p2',
    sciencePractice: 'SP 3.B — Lenz’s Law & Conservation of Energy',
    title: 'Mechanical Input Power Equals Electrical Dissipated Power',
    predictionQuestion:
      'To push the bar at constant velocity $v$ against the Lenz braking force $F_B = \\frac{B^2\\ell^2 v}{R}$, compare mechanical input power $P_{\\text{mech}} = F_{\\text{ext}} v$ with electrical resistor heating $P_{\\text{elec}} = I^2 R$.',
    observationTask:
      'Compare the live $P_{\\text{mech}}$ and $P_{\\text{elec}}$ readouts as you change $B$, $v$, and $R$.',
    rubricExplanation:
      'Lenz’s law guarantees energy conservation: $P_{\\text{mech}} = F_B v = \\frac{B^2\\ell^2 v^2}{R} = \\frac{\\mathcal{E}^2}{R} = I^2 R = P_{\\text{elec}}$ (12.4.B). If the induced force instead aided motion, energy would be created from nothing.',
    cedCodes: ['12.4.B.1', '12.4.B.2'],
  },
  {
    id: 'lab-12-2-p3',
    sciencePractice: 'SP 2.D — Free-Coasting Magnetic Braking',
    title: 'Releasing the Bar to Coast Under Magnetic Braking',
    predictionQuestion:
      'Switch to Free-Coast Braking mode (external pull OFF). Predict how velocity $v(t)$ decays and what happens if you increase load resistance $R$ (open-circuit limit $R \\to \\infty$).',
    observationTask:
      'Toggle Constant-Speed Push OFF so the bar coasts freely, and compare braking time at $R = 1.5\\,\\Omega$ vs. $R = 8.0\\,\\Omega$.',
    rubricExplanation:
      'Because braking force $F_B = -\\frac{B^2\\ell^2}{R}v$ is proportional to speed and inversely proportional to $R$, velocity decays exponentially ($v(t) = v_0 e^{-t/\\tau_m}$). Higher $R$ reduces induced current and weakens magnetic braking (12.4.A, 12.4.B).',
    cedCodes: ['12.4.A.1', '12.4.B.2'],
  },
];
