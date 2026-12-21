import type { LabPromptItem } from './types';

export const LAB_13_1_PROMPTS: LabPromptItem[] = [
  {
    id: 'lab-13-1-p1',
    sciencePractice: 'SP 2.A — Spherical Mirror Equation & Real vs. Virtual Flip',
    title: 'Moving an Object Across the Focal Point $F$ of a Concave Mirror',
    predictionQuestion:
      'For a concave mirror with focal length $f = +1.0\\text{ m}$, predict how the image changes (real vs. virtual, upright vs. inverted, magnified vs. reduced) as object distance $s_o$ moves from $s_o = 2.5\\text{ m}$ ($> 2f$) to $s_o = 1.5\\text{ m}$ ($f < s_o < 2f$) to $s_o = 0.6\\text{ m}$ ($< f$).',
    observationTask:
      'Press Play (or drag $s_o$) across $2f$ and $f$ while inspecting the 3 principal rays and live image distance $s_i$ and magnification $M$.',
    rubricExplanation:
      'From $\\frac{1}{s_i} + \\frac{1}{s_o} = \\frac{1}{f}$ and $M = -\\frac{s_i}{s_o}$ (13.2.A): for $s_o > 2f$, the image is real, inverted, and reduced; for $f < s_o < 2f$, it is real, inverted, and magnified; inside $s_o < f$, $s_i < 0$ so the image flips behind the mirror as virtual, upright, and magnified.',
    cedCodes: ['13.1.A.1', '13.2.A.1'],
  },
  {
    id: 'lab-13-1-p2',
    sciencePractice: 'SP 3.B — Convex Diverging Mirror Image Properties',
    title: 'Why Convex Security Mirrors Always Form Reduced Upright Images',
    predictionQuestion:
      'Switch to a convex mirror ($f = -1.0\\text{ m}$). Predict whether any positive object distance $s_o > 0$ can ever produce a real or magnified image.',
    observationTask:
      'Select Convex Mirror, sweep $s_o$ from $0.4\\text{ m}$ to $3.5\\text{ m}$, and verify the signs of $s_i$ and $M$.',
    rubricExplanation:
      'With $f < 0$ and $s_o > 0$, $\\frac{1}{s_i} = \\frac{1}{f} - \\frac{1}{s_o} < 0$ always, and $|s_i| < s_o$, guaranteeing a virtual ($s_i < 0$), upright ($M > 0$), and reduced ($0 < M < 1$) image behind the mirror (13.2.A).',
    cedCodes: ['13.2.A.1'],
  },
  {
    id: 'lab-13-1-p3',
    sciencePractice: 'SP 1.C — Center of Curvature Symmetry ($s_o = 2f$)',
    title: 'Exact $1:1$ Image Inversion at $s_o = R = 2f$',
    predictionQuestion:
      'Place the object exactly at the center of curvature $s_o = 2f$ in front of a concave mirror. Predict $s_i$ and magnification $M$.',
    observationTask:
      'Set $f = +1.0\\text{ m}$ and $s_o = 2.0\\text{ m}$, and inspect the image arrow position and size.',
    rubricExplanation:
      'At $s_o = 2f$, $\\frac{1}{s_i} = \\frac{1}{f} - \\frac{1}{2f} = \\frac{1}{2f} \\implies s_i = 2f$ and $M = -\\frac{2f}{2f} = -1.0$: real, inverted, and identical in size at the same location (13.2.A).',
    cedCodes: ['13.1.A.1', '13.2.A.1'],
  },
];

export const LAB_13_2_PROMPTS: LabPromptItem[] = [
  {
    id: 'lab-13-2-p1',
    sciencePractice: 'SP 2.A — Snell’s Law & Critical Angle for Total Internal Reflection',
    title: 'When Does Light Stop Escaping a Dense Medium?',
    predictionQuestion:
      'In Snell Interface mode, launch light from Glass ($n_1 = 1.50$) into Air ($n_2 = 1.00$). Predict the critical angle $\\theta_c = \\arcsin(n_2/n_1)$ and what happens for $\\theta_1 > \\theta_c$.',
    observationTask:
      'Set $n_1 = 1.50$, $n_2 = 1.00$, press Play to sweep $\\theta_1$, and watch the refracted ray vanish into $100\\%$ Total Internal Reflection at $\\theta_c \\approx 41.8^\\circ$.',
    rubricExplanation:
      'Total internal reflection occurs strictly when moving from higher to lower index ($n_1 > n_2$) at $\\theta_1 \\ge \\theta_c = \\arcsin(n_2/n_1) = \\arcsin(1/1.5) = 41.8^\\circ$, where $\\sin\\theta_2$ would exceed $1$ (13.3.A).',
    cedCodes: ['13.3.A.1'],
  },
  {
    id: 'lab-13-2-p2',
    sciencePractice: 'SP 3.B — Converging vs. Diverging Thin Lens Imaging',
    title: 'Comparing a Magnifying Glass ($s_o < f$) vs. a Projector ($f < s_o < 2f$)',
    predictionQuestion:
      'Switch to Thin Lens mode with $f = +1.0\\text{ m}$. Predict which side of the lens the image forms on for $s_o = 1.6\\text{ m}$ vs. $s_o = 0.6\\text{ m}$.',
    observationTask:
      'Compare the refracted principal rays and image arrow for $s_o = 1.6\\text{ m}$ and $s_o = 0.6\\text{ m}$.',
    rubricExplanation:
      'For $s_o > f$, converging rays cross on the far side of the lens ($s_i > 0$), forming a real inverted image like a projector. For $s_o < f$, outgoing rays diverge and trace back on the object side ($s_i < 0$) to form an enlarged virtual upright image like a magnifying glass (13.4.A).',
    cedCodes: ['13.4.A.1'],
  },
  {
    id: 'lab-13-2-p3',
    sciencePractice: 'SP 3.C — Frequency Conservation Across Boundaries',
    title: 'What Changes When Light Enters Glass: Speed, Wavelength, or Frequency?',
    predictionQuestion:
      'When light travels from air ($n_1 = 1.00$) into diamond ($n_2 = 2.42$), predict how speed $v = c/n$, wavelength $\\lambda = \\lambda_0/n$, and frequency $f$ change.',
    observationTask:
      'Set $n_1 = 1.00$, $n_2 = 2.42$ in Snell Interface mode and inspect the live wave speed ratio $v_2 / v_1$ and refraction bend toward the normal.',
    rubricExplanation:
      'Frequency $f$ is fixed by the source and stays constant across any boundary, while speed $v = c/n$ and wavelength $\\lambda = v/f$ both decrease by the factor $n_2/n_1$, bending the ray toward the normal (13.3.A).',
    cedCodes: ['13.3.A.1'],
  },
];

export const LAB_14_1_PROMPTS: LabPromptItem[] = [
  {
    id: 'lab-14-1-p1',
    sciencePractice: 'SP 2.A — String Wave Speed & Tension Scaling',
    title: 'How Quadrupling String Tension Affects Fundamental Frequency',
    predictionQuestion:
      'On a fixed-fixed string of length $L$, predict how quadrupling tension $F_T$ ($16\\text{ N} \\to 64\\text{ N}$) changes wave speed $v = \\sqrt{F_T / \\mu}$ and fundamental frequency $f_1 = v / (2L)$.',
    observationTask:
      'Increase tension $F_T$ from $16\\text{ N}$ to $64\\text{ N}$ while inspecting $v$ and $f_1$ in the telemetry HUD.',
    rubricExplanation:
      'Because $v = \\sqrt{F_T/\\mu}$ (14.2.A), quadrupling tension doubles wave speed $v$ and doubles every harmonic frequency $f_n = n\\frac{v}{2L}$ (14.6.A), while standing-wave wavelengths $\\lambda_n = 2L/n$ depend only on length $L$.',
    cedCodes: ['14.1.A.1', '14.2.A.1', '14.6.A.1'],
  },
  {
    id: 'lab-14-1-p2',
    sciencePractice: 'SP 1.C — Nodes, Antinodes & Harmonic Number $n$',
    title: 'Counting Nodes and Antinodes for the $n = 4$ Standing Harmonic',
    predictionQuestion:
      'For the $n = 4$ harmonic on a string fixed at both ends, predict the number of antinodes, total nodes (including endpoints), and wavelength $\\lambda_4$ in terms of $L$.',
    observationTask:
      'Select Harmonic $n = 4$ and count the glowing cyan nodal pins and vibrating antinode loops along the 3D string.',
    rubricExplanation:
      'The $n$-th harmonic fits $n$ half-wavelengths ($L = n\\lambda_n/2 \\implies \\lambda_4 = L/2$), producing $n = 4$ antinodes and $n + 1 = 5$ total nodes (14.6.A).',
    cedCodes: ['14.6.A.1'],
  },
  {
    id: 'lab-14-1-p3',
    sciencePractice: 'SP 2.B — Acoustic Beat Frequency',
    title: 'Predicting Beat Envelope Rate From Two Nearby Frequencies',
    predictionQuestion:
      'Switch to Acoustic Beats mode with $f_1 = 6.0\\text{ Hz}$ and $f_2 = 7.5\\text{ Hz}$. Predict the beat frequency $f_{\\text{beat}} = |f_1 - f_2|$ and what happens when $f_2$ matches $f_1$.',
    observationTask:
      'Inspect the 3D superposition wave and live $f_{\\text{beat}}$ readout as you tune $f_2$ toward $f_1$.',
    rubricExplanation:
      'Superposing two close frequencies yields periodic constructive/destructive amplitude pulsing at $f_{\\text{beat}} = |f_1 - f_2| = 1.5\\text{ Hz}$; as $f_2 \\to f_1$, beats slow and vanish completely (14.6.B).',
    cedCodes: ['14.6.A.1'],
  },
];

export const LAB_14_2_PROMPTS: LabPromptItem[] = [
  {
    id: 'lab-14-2-p1',
    sciencePractice: 'SP 2.A — Acoustic Doppler Shift (Approaching vs. Receding)',
    title: 'Why Pitch Drops Suddenly as a Moving Source Passes You',
    predictionQuestion:
      'A source emitting $f_s = 400\\text{ Hz}$ moves at $v_s = 102\\text{ m/s}$ ($0.30\\,v_{\\text{sound}}$). Predict the observed frequency $f_{\\text{front}}$ ahead of the source vs. $f_{\\text{back}}$ behind it.',
    observationTask:
      'Run Doppler Wavefronts mode at $v_s = 102\\text{ m/s}$ and compare the compressed wavefront spacing in front vs. stretched spacing behind.',
    rubricExplanation:
      'Motion compresses upstream wavelength ($\\lambda_{\\text{front}} = (v - v_s)/f_s$), raising $f_{\\text{front}} = f_s\\frac{v}{v - v_s} = \\frac{400}{0.7} \\approx 571\\text{ Hz}$, while stretching behind drops $f_{\\text{back}} = \\frac{400}{1.3} \\approx 308\\text{ Hz}$ (14.5.A).',
    cedCodes: ['14.5.A.1'],
  },
  {
    id: 'lab-14-2-p2',
    sciencePractice: 'SP 2.B — Malus’s Law & Crossed Polarizers',
    title: 'Unpolarized Light Passing Through Two Polarizers at $\\theta = 60^\\circ$',
    predictionQuestion:
      'Switch to Malus Polarizer Bench mode with incident unpolarized intensity $I_0 = 100\\text{ W/m}^2$. Predict intensity $I_1$ after Polarizer 1 and $I_2$ after the Analyzer rotated to $\\theta = 60^\\circ$ and $\\theta = 90^\\circ$.',
    observationTask:
      'Rotate Analyzer Angle $\\theta$ to $0^\\circ$, $60^\\circ$, and $90^\\circ$ while observing the 3D oscillating $\\vec{E}$-wave amplitude and detector curve.',
    rubricExplanation:
      'Unpolarized light always drops by half through the first ideal polarizer ($I_1 = \\frac{1}{2}I_0 = 50\\text{ W/m}^2$). Malus’s Law then gives $I_2 = I_1\\cos^2(60^\\circ) = 50(0.25) = 12.5\\text{ W/m}^2$, and $0\\text{ W/m}^2$ at $90^\\circ$ (14.3.A, 14.3.B).',
    cedCodes: ['14.3.A.1', '14.3.B.1'],
  },
  {
    id: 'lab-14-2-p3',
    sciencePractice: 'SP 3.C — Transverse Nature of Electromagnetic Waves',
    title: 'Why Sound Waves in Air Cannot Be Polarized Like Light',
    predictionQuestion:
      'Observe the 3D transverse electric-field oscillation passing through the polarizer slots. Why can electromagnetic waves be polarized while longitudinal sound waves in air cannot?',
    observationTask:
      'Press Play in Polarizer Bench mode and watch the vertical filter pass only the parallel component $E\\cos\\theta$.',
    rubricExplanation:
      'Polarization selects a transverse oscillation axis perpendicular to propagation. Light is a transverse EM wave, whereas sound in air oscillates longitudinally parallel to propagation (14.3.A, 14.3.B).',
    cedCodes: ['14.3.A.1', '14.3.B.1'],
  },
];

export const LAB_14_3_PROMPTS: LabPromptItem[] = [
  {
    id: 'lab-14-3-p1',
    sciencePractice: 'SP 2.A — Young’s Double-Slit Fringe Spacing',
    title: 'How Wavelength $\\lambda$ and Slit Separation $d$ Control Fringe Spacing',
    predictionQuestion:
      'Predict how shifting laser light from blue ($\\lambda = 450\\text{ nm}$) to red ($\\lambda = 650\\text{ nm}$), and halving slit separation $d$, affect fringe spacing $\\Delta y \\approx \\frac{\\lambda L}{d}$.',
    observationTask:
      'Sweep $\\lambda$ from $450\\text{ nm}$ to $650\\text{ nm}$ and halve $d$ while watching the 3D projection screen fringes and $\\Delta y$ readout.',
    rubricExplanation:
      'Bright maxima satisfy $d\\sin\\theta = m\\lambda \\implies \\Delta y \\approx \\frac{\\lambda L}{d}$ (14.8.A): longer wavelength $\\lambda$ and narrower slit separation $d$ both spread interference fringes farther apart.',
    cedCodes: ['14.4.A.1', '14.8.A.1'],
  },
  {
    id: 'lab-14-3-p2',
    sciencePractice: 'SP 1.C — Single-Slit Diffraction Envelope & Missing Orders',
    title: 'Why Outer Double-Slit Fringes Fade Under the Diffraction Envelope',
    predictionQuestion:
      'Enable the finite slit-width diffraction envelope ($a > 0$) and compare double-slit fringes with and without single-slit modulation. Predict where the first envelope zero occurs ($a\\sin\\theta = \\lambda$).',
    observationTask:
      'Toggle Single-Slit Envelope ON and adjust slit width $a$ while inspecting the modulated intensity curve.',
    rubricExplanation:
      'Each finite slit of width $a$ creates a single-slit diffraction minimum at $a\\sin\\theta = m\\lambda$ (14.7.A), multiplying the double-slit $\\cos^2$ fringes by a $\\text{sinc}^2$ envelope that suppresses higher orders.',
    cedCodes: ['14.7.A.1', '14.8.A.1'],
  },
  {
    id: 'lab-14-3-p3',
    sciencePractice: 'SP 3.B — Single-Slit Central Maximum Width',
    title: 'Narrowing a Single Slit Widens the Central Diffraction Band',
    predictionQuestion:
      'Switch to Single-Slit mode and halve slit width $a$. Predict whether the central bright diffraction band becomes narrower or twice as wide.',
    observationTask:
      'Switch to Single Slit, decrease $a$, and observe the central maximum width on the 3D screen.',
    rubricExplanation:
      'The first dark minimum occurs at $\\sin\\theta_1 = \\lambda / a$ (14.7.A), so narrowing slit width $a$ increases diffraction spreading and widens the central bright band ($w \\approx 2\\lambda L / a$).',
    cedCodes: ['14.7.A.1'],
  },
];

export const LAB_14_4_PROMPTS: LabPromptItem[] = [
  {
    id: 'lab-14-4-p1',
    sciencePractice: 'SP 2.A — Soap-Bubble Thin-Film Phase Flip (1 Flip)',
    title: 'Minimum Soap-Film Thickness for Constructive Reflection',
    predictionQuestion:
      'A soap film ($n_2 = 1.33$) surrounded by air ($n_1 = n_3 = 1.00$) has ONE $\\pi$ phase flip (at the top air→soap boundary). Predict the minimum non-zero thickness $t$ for constructive reflection of $\\lambda = 532\\text{ nm}$ green light.',
    observationTask:
      'Select Soap Film ($n_1 = 1.00, n_2 = 1.33, n_3 = 1.00$), set $\\lambda = 532\\text{ nm}$, and tune $t$ to the first reflectance peak ($t = \\lambda / (4n_2) = 100\\text{ nm}$).',
    rubricExplanation:
      'With a single $\\pi$ ($\frac{\\lambda}{2}$) reflection phase shift, constructive interference requires $2n_2 t = (m + \\frac{1}{2})\\lambda$, giving minimum thickness $t = \\frac{\\lambda}{4n_2} = \\frac{532}{4(1.33)} = 100\\text{ nm}$ (14.9.A).',
    cedCodes: ['14.9.A.1'],
  },
  {
    id: 'lab-14-4-p2',
    sciencePractice: 'SP 3.B — Anti-Reflective Lens Coating (2 Phase Flips)',
    title: 'Eliminating Glare With a Quarter-Wave $\\text{MgF}_2$ Coating',
    predictionQuestion:
      'For $\\text{MgF}_2$ ($n_2 = 1.38$) on glass ($n_3 = 1.52$) in air ($n_1 = 1.00$), BOTH reflections undergo a $\\pi$ phase flip ($n_1 < n_2 < n_3$). Predict the minimum thickness $t$ for DESTRUCTIVE reflection (zero glare) at $\\lambda = 550\\text{ nm}$.',
    observationTask:
      'Select Anti-Reflective Lens Coating, set $\\lambda = 550\\text{ nm}$, and set $t \\approx 100\\text{ nm}$ to verify reflectance drops to a minimum.',
    rubricExplanation:
      'Because both Ray 1 and Ray 2 flip by $\\pi$, their relative phase flip is $0$, so destructive cancellation requires $2n_2 t = (m + \\frac{1}{2})\\lambda \\implies t_{\\min} = \\frac{\\lambda}{4n_2} \\approx 99.6\\text{ nm}$ (14.9.A).',
    cedCodes: ['14.9.A.1'],
  },
  {
    id: 'lab-14-4-p3',
    sciencePractice: 'SP 3.C — Ultra-Thin Film ($t \\ll \\lambda$) Appearance',
    title: 'Why a Draining Soap Film Turns Dark Just Before Popping',
    predictionQuestion:
      'Reduce the soap film thickness toward $t \\to 0\\text{ nm}$. Predict whether reflected light interferes constructively (bright) or destructively (dark).',
    observationTask:
      'Slide $t$ to its minimum in Soap Film mode and inspect the phase shift and reflected wave superposition.',
    rubricExplanation:
      'As $t \\to 0$, path difference $2n_2 t \\to 0$, leaving only the single $\\pi$ reflection phase flip at the air→soap interface—causing destructive cancellation across all visible wavelengths so the film looks dark (14.9.A).',
    cedCodes: ['14.9.A.1'],
  },
];

export const LAB_15_1_PROMPTS: LabPromptItem[] = [
  {
    id: 'lab-15-1-p1',
    sciencePractice: 'SP 2.A — Quantized Bohr Transitions & Hydrogen Balmer Lines',
    title: 'Predicting Photon Energy and Color for $n = 3 \\to n = 2$',
    predictionQuestion:
      'In Hydrogen ($E_n = -13.6/n^2\\text{ eV}$), an electron drops from $n_i = 3$ to $n_f = 2$. Predict photon energy $\\Delta E = E_3 - E_2$ and its visible wavelength $\\lambda = hc / \\Delta E$.',
    observationTask:
      'Select $n_i = 3 \\to n_f = 2$, press Play to emit the photon, and compare its color against the $656\\text{ nm}$ H-alpha Balmer line.',
    rubricExplanation:
      '$E_3 = -1.51\\text{ eV}$ and $E_2 = -3.40\\text{ eV}$, so $\\Delta E = 1.89\\text{ eV}$ and $\\lambda = \\frac{1240\\text{ eV}\\cdot\\text{nm}}{1.89\\text{ eV}} \\approx 656\\text{ nm}$ (crimson red H-$\\alpha$ line, 15.1.A, 15.2.A).',
    cedCodes: ['15.1.A.1', '15.2.A.1'],
  },
  {
    id: 'lab-15-1-p2',
    sciencePractice: 'SP 2.B — Wien’s Displacement Law for Blackbody Stars',
    title: 'How Doubling Blackbody Temperature Shifts Peak Wavelength',
    predictionQuestion:
      'Switch to Blackbody Radiator mode and double temperature from $T = 3000\\text{ K}$ (red giant) to $T = 6000\\text{ K}$ (Sun-like). Predict how peak wavelength $\\lambda_{\\max} = b/T$ and glow color change.',
    observationTask:
      'Sweep $T$ from $3000\\text{ K}$ to $6000\\text{ K}$ to $9000\\text{ K}$ while observing the cavity glow and live Planck curve peak.',
    rubricExplanation:
      'By Wien’s displacement law $\\lambda_{\\max} = \\frac{2.898\\times 10^{-3}\\text{ m}\\cdot\\text{K}}{T}$ (15.4.A), doubling $T$ halves $\\lambda_{\\max}$ ($966\\text{ nm}$ IR $\\to 483\\text{ nm}$ visible), shifting thermal glow from dull red to brilliant white-blue.',
    cedCodes: ['15.4.A.1'],
  },
  {
    id: 'lab-15-1-p3',
    sciencePractice: 'SP 1.C — Standing de Broglie Electron Matter Waves',
    title: 'Why Only Integer Orbits $2\\pi r_n = n\\lambda_{\\text{dB}}$ Are Allowed',
    predictionQuestion:
      'Inspect the quantized $n$-lobe standing matter wave around the Bohr orbit. How does de Broglie wavelength $\\lambda = h/p$ explain discrete atomic energy levels?',
    observationTask:
      'Change principal quantum number $n$ from $1$ to $5$ and observe the closed standing-wave lobes around the orbital ring.',
    rubricExplanation:
      'Constructive self-interference of an electron’s de Broglie wave ($\\lambda = h/p$) around an orbit requires an integer number of wavelengths ($2\\pi r = n\\lambda$), restricting electrons strictly to quantized levels (15.1.A, 15.3.A).',
    cedCodes: ['15.1.A.1', '15.3.A.1'],
  },
];

export const LAB_15_2_PROMPTS: LabPromptItem[] = [
  {
    id: 'lab-15-2-p1',
    sciencePractice: 'SP 3.B — Photoelectric Threshold Frequency vs. Intensity',
    title: 'Why Bright Red Light Cannot Eject Electrons From Sodium',
    predictionQuestion:
      'Select Sodium ($\\phi = 2.28\\text{ eV}$, threshold $f_0 = 0.55\\text{ PHz}$) with red light at $f = 0.45\\text{ PHz}$. Predict whether cranking beam intensity to $100\\%$ will eject ANY electrons.',
    observationTask:
      'Set Sodium cathode and $f = 0.45\\text{ PHz}$, maximize intensity, and check photocurrent $I$ and $K_{\\max}$; then raise $f$ past $0.55\\text{ PHz}$.',
    rubricExplanation:
      'Each individual photon carries $E = hf < \\phi$, so regardless of intensity (photon count), ZERO electrons escape ($K_{\\max} = 0$). Above $f_0$, $K_{\\max} = hf - \\phi$ depends ONLY on frequency, while intensity controls photocurrent (15.5.A).',
    cedCodes: ['15.5.A.1'],
  },
  {
    id: 'lab-15-2-p2',
    sciencePractice: 'SP 2.A — Stopping Potential Measurement of $K_{\\max}$',
    title: 'Halting the Fastest Photoelectrons With Reverse Voltage',
    predictionQuestion:
      'Illuminate Sodium ($\\phi = 2.28\\text{ eV}$) with UV light ($hf = 4.28\\text{ eV}$). Predict $K_{\\max}$ and the exact reverse stopping voltage $V_{\\text{stop}}$ that brings photocurrent to zero.',
    observationTask:
      'Tune frequency to $E_{\\text{ph}} \\approx 4.28\\text{ eV}$ and raise reverse stopping voltage until the fastest electrons turn back just before the anode.',
    rubricExplanation:
      'By conservation of energy $K_{\\max} = hf - \\phi = 4.28 - 2.28 = 2.00\\text{ eV}$, so a stopping potential $V_{\\text{stop}} = K_{\\max}/e = 2.00\\text{ V}$ halts even the most energetic electrons (15.5.A).',
    cedCodes: ['15.5.A.1'],
  },
  {
    id: 'lab-15-2-p3',
    sciencePractice: 'SP 2.B — Compton X-Ray Wavelength Shift & Momentum',
    title: 'Maximum Wavelength Shift in $180^\\circ$ Backscattering',
    predictionQuestion:
      'Switch to Compton X-Ray Scatterer mode. Predict how scattered wavelength shift $\\Delta\\lambda = \\frac{h}{m_e c}(1 - \\cos\\phi)$ changes between $\\phi = 90^\\circ$ and $\\phi = 180^\\circ$.',
    observationTask:
      'Set $\\phi = 90^\\circ$ and $\\phi = 180^\\circ$ and inspect $\\Delta\\lambda$, scattered photon energy, and electron recoil momentum.',
    rubricExplanation:
      'At $\\phi = 90^\\circ$, $\\Delta\\lambda = \\lambda_C = 2.43\\text{ pm}$; at $\\phi = 180^\\circ$, $1 - \\cos 180^\\circ = 2$ doubles the shift to $2\\lambda_C = 4.85\\text{ pm}$, transferring maximum kinetic energy to the recoiling electron (15.6.A).',
    cedCodes: ['15.6.A.1'],
  },
];

export const LAB_15_3_PROMPTS: LabPromptItem[] = [
  {
    id: 'lab-15-3-p1',
    sciencePractice: 'SP 2.A — Exponential Radioactive Half-Life Decay',
    title: 'Fraction of Unstable Nuclei Remaining After 1, 2, and 3 Half-Lives',
    predictionQuestion:
      'Starting with $N_0 = 100$ unstable nuclei and half-life $t_{1/2} = 6.0\\text{ s}$, predict the expected remaining count $N(t) = N_0 (\\frac{1}{2})^{t/t_{1/2}}$ at $t = 6\\text{ s}$, $12\\text{ s}$, and $18\\text{ s}$.',
    observationTask:
      'Press Play in Decay Lattice mode and compare the stochastic lattice count $N(t)$ against the exact analytical $N_0 e^{-\\lambda t}$ curve.',
    rubricExplanation:
      'Every half-life halves the expected undecayed population: $100 \\to 50 \\to 25 \\to 12.5$ nuclei, governed by $N(t) = N_0 e^{-\\lambda t}$ with decay constant $\\lambda = \\ln(2)/t_{1/2}$ (15.8.A).',
    cedCodes: ['15.8.A.1'],
  },
  {
    id: 'lab-15-3-p2',
    sciencePractice: 'SP 3.C — Nucleon & Charge Conservation in Nuclear Reactions',
    title: 'Checking Conservation of Mass Number $A$ and Atomic Number $Z$',
    predictionQuestion:
      'Switch to Mass-Defect Reactions mode and inspect D–T Fusion (${}^2_1\\text{H} + {}^3_1\\text{H} \\to {}^4_2\\text{He} + {}^1_0 n$). Verify whether nucleon number $A$ and charge $Z$ are strictly conserved while total mass decreases.',
    observationTask:
      'Trigger the Fusion and Fission reaction animations and compare reactant mass vs. product mass.',
    rubricExplanation:
      'Both nucleon count ($2 + 3 = 4 + 1 = 5$) and charge ($1 + 1 = 2 + 0 = 2$) are strictly conserved (15.7.A), yet the products have slightly less rest mass by $\\Delta m$, releasing huge kinetic energy $\\Delta E = (\\Delta m)c^2 = 17.6\\text{ MeV}$ (15.7.B).',
    cedCodes: ['15.7.A.1', '15.7.B.1'],
  },
  {
    id: 'lab-15-3-p3',
    sciencePractice: 'SP 2.D — Decay Activity vs. Half-Life',
    title: 'Why Shorter Half-Life Isotopes Have Higher Initial Activity',
    predictionQuestion:
      'Compare initial decay rate (activity $A_0 = \\lambda N_0$) for $t_{1/2} = 3\\text{ s}$ vs. $t_{1/2} = 12\\text{ s}$ starting from the same $N_0 = 100$.',
    observationTask:
      'Reset and compare the rate of emitted $\\alpha/\\beta$ flashes and initial curve slope at $t_{1/2} = 3\\text{ s}$ vs. $12\\text{ s}$.',
    rubricExplanation:
      'Because $\\lambda = \\ln(2)/t_{1/2}$, cutting half-life by $4\\times$ quadruples the decay constant $\\lambda$ and quadruples the initial decay rate $A_0 = \\lambda N_0$ (15.8.A).',
    cedCodes: ['15.8.A.1'],
  },
];
