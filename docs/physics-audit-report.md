# AP Physics Virtual Lab — First-Principles Physics Audit Report

- **Date:** 2026-12-22
- **Scope:** All 15 College Board AP Physics 1 & AP Physics 2 CED units (40 interactive 3D labs, physics engines, 3D scenes, live charts, and equations tabs)
- **Verification:** `tsc -b --noEmit` (0 errors), `vitest run` (`38/38` suites, `112/112` tests passing), `vite build` (clean)

---

## Shared Plotting & Vector Components

| # | Component | What Was Wrong | What Was Fixed | Verification |
| :-: | :--- | :--- | :--- | :--- |
| **S1** | [`LiveCharts.tsx`](../src/components/LiveCharts.tsx) | Omitting `xRange` triggered a rolling 10-unit time window (`[latest-10, latest]`) and lacked plot clipping or `NaN` stroke breaks, cropping 75%–99.5% of 13 non-time sweep graphs across Units 8–15 and drawing false vertical lines across asymptotes. | Added plot-box clipping (`ctx.clip()`), `NaN` polyline breaks, and explicit `xRange` props on all 13 non-time sweep graphs listed below. | Live Graphs tab in Labs 8.2, 9.1, 10.1, 10.3, 11.1, 11.2, 13.1, 13.2, 14.1–14.4, 15.1, and 15.2 render full domains. |
| **S2** | [`VectorArrow3D.tsx`](../src/scenes/VectorArrow3D.tsx) | Filtered vectors with `rawMag > 0.05` *before* applying `scale`, hiding legitimate small-Newton SI forces (e.g., `16 mN` Coulomb force at `scale=14` in Lab 10.1). | Switched threshold to scaled length (`rawMag > 1e-6 && rawMag * scale > 0.002`). | `/lab/lab-10-1` shows the yellow $\vec{F}_E$ arrow on default parameters. |
| **S3** | [`LiveCharts.tsx`](../src/components/LiveCharts.tsx) | `EnergyBarChart` recomputed `maxAbs = max(10, ...|values|)` every frame, freezing the largest variable bar (such as $U_g$ in bound gravity wells, $K_{\text{tot}}$ after inelastic collisions, or parent $N$ during radioactive decay) at 100% height while making conserved $E_{\text{tot}}$ or constant $\Delta V$ artificially bounce. | Added explicit `maxScale`, resettable high-water-mark `scaleResetKey`, forced bipolar `signed` mode, and `±max` scale header labels; anchored all energy/power/decay bar charts across labs. | Bound `Universal Gravity Well` keeps $E_{\text{tot}}$ steady while $U_g$ and $K$ vary symmetrically. |

---

## AP Physics 1 — Units 1–8

### Unit 1 — Kinematics
| # | Lab | What Was Wrong | What Was Fixed | Files |
| :-: | :--- | :--- | :--- | :--- |
| **1** | **1.1** (`/lab/lab-1-1`) | Rolling friction vanished at $v = 0$, causing RK4 velocity chatter/creep when $0 < \|a_x\| \le \mu_r g$. | Added static rolling-friction threshold ($\|v\| \le 10^{-4} \land \|a_x\| \le \mu_r g \Rightarrow a = 0$) and zero-crossing velocity snap. | [`kinematics1D.ts`](../src/physics/unit1/kinematics1D.ts) |
| **2** | **1.1** (`/lab/lab-1-1`) | Free-fall sphere sank `0.19 m` into the `0.16 m` oak base pad at $y = 0$. | Set `ballY = 0.16 + ballR + max(0, pos)` so sphere sits flush on the `0 m` pad. | [`Kinematics1DScene.tsx`](../src/scenes/unit1/Kinematics1DScene.tsx) |
| **3** | **1.1** (`/lab/lab-1-1`) | Equations tab showed $x$-subscripts in free-fall, `0.00 / 0.01 = 6.00` at $t = 0$, and false constant-$a$ identities after landing or under drag/friction. | Switched to $y, v_y, a_y$ in free-fall, fixed $t = 0$ $v_{\text{avg}}$, and branched Equations cleanly for landed / drag / friction states. | [`Unit1Kinematics1DLab.tsx`](../src/pages/Unit1Kinematics1DLab.tsx) |
| **4** | **1.2** (`/lab/lab-1-2`) | **Cart reference frame** subtracted current `state.cartX` from all historical points, shifting the ground parabola backward instead of showing a vertical line ($x'(t') = x(t') - x_{\text{cart}}(t') = 0$). | Stored `cartX` on each trail sample and computed `p.x - p.cartX` in both 3D trail and 2D $y(x)$ graph. | [`Projectile2DScene.tsx`](../src/scenes/unit1/Projectile2DScene.tsx), [`Unit1Projectile2DLab.tsx`](../src/pages/Unit1Projectile2DLab.tsx) |
| **5** | **1.2** (`/lab/lab-1-2`) | `state.t > 0.02` landing guard produced negative interpolation `frac` for short flights ($y_0 = 0, \theta \approx 0^\circ$), jumping $x$ backwards; `vx, vy` were not interpolated to impact. | Removed `t > 0.02`, handled immediate ground contact, clamped `frac ∈ [0, 1]`, and interpolated `vx, vy` at impact. | [`projectile2D.ts`](../src/physics/unit1/projectile2D.ts) |
| **6** | **1.2** (`/lab/lab-1-2`) | Silent `0.85×` multiplier on `launchSpeed` in `relative-frame` mode contradicted the `v_0` slider. | Removed `0.85×`; `vy = params.launchSpeed` directly. | [`projectile2D.ts`](../src/physics/unit1/projectile2D.ts) |
| **7** | **1.2** (`/lab/lab-1-2`) | Under air drag, the $\vec{g}$ vector displayed net $\|a_y\|$ instead of $g$, and Equations tab printed false ideal constant-$v_x$ formulas; launch angle was locked after flight/landing, missing in `Moving Cart Frame` mode, capped at $85^\circ$, and cannon taper was inverted. | Separated true $\vec{g}$ vs drag $a_y$ label, branched Equations tab for drag, auto-reset on launch-parameter edits & post-landing Play, exposed `Cart Launch Angle` ($\theta_{\text{rel}} \in [15^\circ, 165^\circ]$, default $90^\circ$) with pivoting cart barrel, raised Ballistic `Launch Angle` to $0^\circ\text{–}90^\circ$, fixed barrel taper, and made [`ParamControl.tsx`](../src/components/ParamControl.tsx) numeric inputs edit cleanly without mid-keystroke clamping. | [`projectile2D.ts`](../src/physics/unit1/projectile2D.ts), [`Projectile2DScene.tsx`](../src/scenes/unit1/Projectile2DScene.tsx), [`Unit1Projectile2DLab.tsx`](../src/pages/Unit1Projectile2DLab.tsx), [`ParamControl.tsx`](../src/components/ParamControl.tsx) |

### Unit 2 — Force & Translational Dynamics
| # | Lab | What Was Wrong | What Was Fixed | Files |
| :-: | :--- | :--- | :--- | :--- |
| **8** | **2.2** (`/lab/lab-2-2`) | `incline-spring` used ramp length `4.8 m` in physics vs `5.2 m` in 3D scene, sinking the block `0.20–0.31 m` into the ramp and misaligning the spring. | Exported shared `INCLINE_RAMP_LEN = 5.2` and aligned spring tip to the block's upslope face center. | [`dynamicsBench.ts`](../src/physics/unit2/dynamicsBench.ts), [`DynamicsBenchScene.tsx`](../src/scenes/unit2/DynamicsBenchScene.tsx) |
| **9** | **2.1 / 2.2** (`/lab/lab-2-1`, `/lab/lab-2-2`) | Mechanical end-stops zeroed `v` but kept reporting nonzero `a` and dynamic `T` while stationary; damped `classic-atwood` displayed undamped $T = \frac{2m_1 m_2}{m_1+m_2}g$. | Added direction-aware end-stop guard (`accel = 0`, exact static tension, zero `v` at limits) and showed $T = m_2(g - a)$ when damped. | [`dynamicsBench.ts`](../src/physics/unit2/dynamicsBench.ts), [`Unit2DynamicsBenchLab.tsx`](../src/pages/Unit2DynamicsBenchLab.tsx) |
| **10** | **2.3 / 2.4** (`/lab/lab-2-3`, `/lab/lab-2-4`) | Equations tab showed $a_c = v^2/r = 0$ during slack vertical-loop free fall and equated $a_c = v^2/r$ with $GM/r^2$ on elliptical orbits; Conical Pendulum force graph overwrote history with instantaneous scalar; slack-to-taut inelastic string-snap showed as numerical drift. | Branched Equations for slack free-fall ($a_y = -g, T = 0$) and orbits ($a_g = GM/r^2$), recorded `fc` per sample in `OrbitSample`, and separated `eJerkLoss` from numerical RK4 drift. | [`circularGravity.ts`](../src/physics/unit2/circularGravity.ts), [`Unit2CircularGravityLab.tsx`](../src/pages/Unit2CircularGravityLab.tsx) |

### Unit 3 — Work, Energy, and Power
| # | Lab | What Was Wrong | What Was Fixed | Files |
| :-: | :--- | :--- | :--- | :--- |
| **11** | **3.1** (`/lab/lab-3-1`) | `potential-well` RK4 ODE omitted curvature normal force $m\kappa v^2$ (disagreeing with `computeSpringRampDerived`), silently multiplied `initialSpeed` by `0.35×`, and clamped `±3.55 m` without reversing `v`. | Added exact $d^2y/dx^2$, $\kappa$, and $F_n = \|mg\cos\alpha + m\kappa v^2\|$ into `stepSpringRamp`, removed `0.35×` multiplier (using `2.2 m/s` mode default), and added elastic boundary reflection at `±3.55 m`. | [`springRamp.ts`](../src/physics/unit3/springRamp.ts), [`Unit3SpringRampLab.tsx`](../src/pages/Unit3SpringRampLab.tsx) |
| **12** | **3.1** (`/lab/lab-3-1`) | Escaping `gravity-well` probes ($E > 0$) clamped at `r = 28 m` without halting, draining $K$ and falling back; 3D spring visually chased the block past equilibrium `s = 1.40 m`. | Froze escaping probes cleanly at `r = 28 m` and clamped `springTipX` at `Math.min(SPRING_EQ_S, state.q) - blockSide * 0.5`. | [`springRamp.ts`](../src/physics/unit3/springRamp.ts), [`SpringRampScene.tsx`](../src/scenes/unit3/SpringRampScene.tsx) |
| **13** | **3.2** (`/lab/lab-3-2`) | Motorized winch drum rotated backwards (`-x/R`, paying cable out); backstop at $x = 0$ accumulated phantom negative work (100% drift) when $F_{\text{app}} < mg\sin\phi$; `EnergyBarChart` pinned `W_app` and `ΔK` at 100%. | Flipped drum rotation to `+state.x / drumRadius`, guarded `x <= 0 && v <= 0 && fNet <= 0` before RK4, and passed explicit fixed `maxScale` to `EnergyBarChart`. | [`powerHoist.ts`](../src/physics/unit3/powerHoist.ts), [`PowerHoistScene.tsx`](../src/scenes/unit3/PowerHoistScene.tsx), [`Unit3PowerHoistLab.tsx`](../src/pages/Unit3PowerHoistLab.tsx) |

### Unit 4 — Linear Momentum
| # | Lab | What Was Wrong | What Was Fixed | Files |
| :-: | :--- | :--- | :--- | :--- |
| **14** | **4.1** (`/lab/lab-4-1`) | Damped bumper counted zero-force coast-out time inside `contactTime` (`x > BUMPER_FACE_X`), inflating $\Delta t$ up to 2× and cutting $F_{\text{avg}}$ in half; friction lacked zero-crossing snap and showed `0.000%` drift despite external friction. | Switched contact detection to `fNow > 1e-6`, added friction zero-crossing snap, and labeled badge `"Track Friction Active (External Force)"`. | [`impulseBumper.ts`](../src/physics/unit4/impulseBumper.ts), [`Unit4ImpulseBumperLab.tsx`](../src/pages/Unit4ImpulseBumperLab.tsx) |
| **15** | **4.2** (`/lab/lab-4-2`) | `EnergyBarChart` self-normalized after inelastic collisions (keeping `K_tot` frozen at 100%); pucks hitting table edges silently zeroed velocity, spiking momentum & KE drift to 100%. | Passed `maxScale={Math.max(10, simState.kInitial)}` to `EnergyBarChart` and added `reachedEdge` clean freeze + auto-pause at table edges. | [`collisionTable.ts`](../src/physics/unit4/collisionTable.ts), [`Unit4CollisionTableLab.tsx`](../src/pages/Unit4CollisionTableLab.tsx) |

### Unit 5 — Torque & Rotational Dynamics
| # | Lab | What Was Wrong | What Was Fixed | Files |
| :-: | :--- | :--- | :--- | :--- |
| **16** | **5.2 / 5.3** (`/lab/lab-5-2`, `/lab/lab-5-3`) | Massive pulley omitted bearing drag $-b\omega$ from `tauNet` (violating $\sum\tau = I\alpha$); kept reporting nonzero `a, α, T, τ` after floor stop (`dropS >= 2.2`); Beam Balance pivot normal force used static $M_{\text{tot}}g$ even during angular acceleration. | Set `tauNet = tauCable + tauDamp === I * alpha`, zeroed kinematics/tension on floor impact (and suppressed duplicate graph points), and computed exact dynamic pivot reaction $F_N = M_{\text{tot}}g + (m_2 r_2 - m_1 r_1)(\alpha\cos\theta - \omega^2\sin\theta)$. | [`torqueInertia.ts`](../src/physics/unit5/torqueInertia.ts), [`TorqueInertiaScene.tsx`](../src/scenes/unit5/TorqueInertiaScene.tsx), [`Unit5TorqueInertiaLab.tsx`](../src/pages/Unit5TorqueInertiaLab.tsx) |

### Unit 6 — Energy & Momentum of Rotating Systems
| # | Lab | What Was Wrong | What Was Fixed | Files |
| :-: | :--- | :--- | :--- | :--- |
| **17** | **6.1** (`/lab/lab-6-1`) | Stopping at `MAX_PATH_S = 8.0 m` zeroed `v` without transferring KE into `eThermal` (spiking drift to 100%); forced `staticFriction = 0` on flat runout during rolling-resistance deceleration (violating $f_s R = I\alpha$); Equations tab printed ideal ramp $a$ even on flat runout or with rolling resistance. | Transferred bumper-stop KE into `eThermal` (`0.000%` drift), unified `staticFriction = c * mass * accel` everywhere (with proper 3D vector direction), anchored `EnergyBarChart` to `eInitial`, and branched Equations tab cleanly. | [`rollingRace.ts`](../src/physics/unit6/rollingRace.ts), [`RollingRaceScene.tsx`](../src/scenes/unit6/RollingRaceScene.tsx), [`Unit6RollingRaceLab.tsx`](../src/pages/Unit6RollingRaceLab.tsx) |
| **18** | **6.3** (`/lab/lab-6-3`) | Kepler ODE clamped radius at `0.50 m` while potential energy clamped at `0.35 m`, breaking $E = K + U$ conservation on eccentric orbits and letting satellites pass through the `0.38 m` star. | Unified `KEPLER_MIN_R = 0.54` (star + satellite surface contact) across both ODE and potential energy with clean `impactedStar` halt. | [`angularMomentum.ts`](../src/physics/unit6/angularMomentum.ts) |

### Unit 7 — Oscillations
| # | Lab | What Was Wrong | What Was Fixed | Files |
| :-: | :--- | :--- | :--- | :--- |
| **19** | **7.1 / 7.2** (`/lab/lab-7-1`, `/lab/lab-7-2`) | Lab 7.1 plotted pendulum $\theta$ in degrees (`±80`) and $v$ in m/s (`±5.4`) on a shared Y-axis, flattening $v(t)$ to ~5 px; Lab 7.2 damped Equations equated decaying $K+U_s$ to $\frac{1}{2}kA^2$ and fixed $K=U_s$ at $\pm A/\sqrt{2}$. | Plotted pendulum $\theta(t)$ in radians (`rad`), anchored both SHM `EnergyBarChart` scales to `eInitial`, and updated Lab 7.2 damped equations to show $E_{\text{tot}} = K+U_s+E_{\text{th}} = \frac{1}{2}kA^2$ and instantaneous $x = \pm A_{\text{env}}(t)/\sqrt{2}$. | [`Unit7ShmLab.tsx`](../src/pages/Unit7ShmLab.tsx), [`shmEnergy.ts`](../src/physics/unit7/shmEnergy.ts), [`Unit7ShmEnergyLab.tsx`](../src/pages/Unit7ShmEnergyLab.tsx) |

### Unit 8 — Fluids
| # | Lab | What Was Wrong | What Was Fixed | Files |
| :-: | :--- | :--- | :--- | :--- |
| **20** | **8.2** (`/lab/lab-8-2`) | Venturi `P(x)`/`v(x)` clipped `x < 0` off-canvas; piezometer columns added local pipe radius `st.r` to column elevation (violating Pascal's law as $v \to 0$); high-speed flow displayed negative absolute pressure ($P_2 < 0$) and inherited hidden Torricelli `g`; Torricelli droplets moved at `1.4 * t_fall` instead of real-time $\sqrt{2gh}$. | Passed `xRange` to Venturi & Torricelli graphs, measured all 3 meniscuses from shared pipe centerline `PIPE_Y` with dynamic non-saturating scale, clamped absolute pressure at vapor pressure (`2.3 kPa`) with fixed `VENTURI_G = 9.81`, and synchronized Torricelli droplets to real-time `fallTime`. | [`bernoulliFlow.ts`](../src/physics/unit8/bernoulliFlow.ts), [`BernoulliFlowScene.tsx`](../src/scenes/unit8/BernoulliFlowScene.tsx), [`Unit8BernoulliLab.tsx`](../src/pages/Unit8BernoulliLab.tsx) |

---

## AP Physics 2 — Units 9–15

### Unit 9 — Thermodynamics
| # | Lab | What Was Wrong | What Was Fixed | Files |
| :-: | :--- | :--- | :--- | :--- |
| **21** | **9.1** (`/lab/lab-9-1`) | First Law bar chart showed kJ values labeled `"Joules (J)"` (1000× mismatch) and P–V diagram omitted `xRange` (clipping expansions and blanking compressions). | Passed `unitLabel="kJ"`, `signed`, explicit `maxScale`, and full-path `xRange` on the P–V diagram. | [`Unit9IdealGasLab.tsx`](../src/pages/Unit9IdealGasLab.tsx) |
| **22** | **9.3** (`/lab/lab-9-3`) | Dimensionless entropy ratio $S(t)/k_B$ printed with unit `k_B` (implying $k_B^2$). | Changed trace `unit` to `''` (dimensionless). | [`Unit9EntropyLab.tsx`](../src/pages/Unit9EntropyLab.tsx) |

### Unit 10 — Electric Force, Field, and Potential
| # | Lab | What Was Wrong | What Was Fixed | Files |
| :-: | :--- | :--- | :--- | :--- |
| **23** | **10.1** (`/lab/lab-10-1`) | `\|E(x)\|` profile omitted `xRange`, clipping the entire left half `[-2.8, 0]` (and $\vec{F}_E$ was hidden by S2). | Passed `xRange={[-2.8, 2.8]}` (and S2 restored $\vec{F}_E$). | [`Unit10CoulombLab.tsx`](../src/pages/Unit10CoulombLab.tsx) |
| **24** | **10.2** (`/lab/lab-10-2`) | Replaced $k_e = 8.98755\times 10^9$ with arbitrary `K_SCALED = 2.2` while displaying $\mu\text{C}$, $\frac{1}{4\pi\varepsilon_0}$, $\text{V}$, and $\text{J}$ ($10^6\times$ contradiction in $U_E = q_0 V$). | Switched to exact SI $k_e = 8.9875517923\times 10^9$, strict $\mu\text{C} \to 10^{-6}\text{ C}$, $5\text{ g}$ pith ball mass, $C^2$-smooth finite source core, exact $V$ in `kV`, $\|\vec{E}\|$ in `kN/C`, and exact $K, U_E, E_{\text{tot}}$ in `mJ` ($1\;\mu\text{C}\cdot 1\text{ kV} = 1\text{ mJ}$). | [`electricPotential.ts`](../src/physics/unit10/electricPotential.ts), [`ElectricPotentialScene.tsx`](../src/scenes/unit10/ElectricPotentialScene.tsx), [`Unit10PotentialLab.tsx`](../src/pages/Unit10PotentialLab.tsx) |
| **25** | **10.3** (`/lab/lab-10-3`) | `U_C(d)` omitted `xRange` (clipping `[2, 8] mm`); `EnergyBarChart` self-normalized to $C$, causing constant $\Delta V$ bar to shrink 6× when inserting Mica ($\kappa = 6$). | Passed `xRange={[2, 18]}` and fixed `maxScale={300}` to `EnergyBarChart`. | [`Unit10CapacitorLab.tsx`](../src/pages/Unit10CapacitorLab.tsx) |

### Unit 11 — Electric Circuits
| # | Lab | What Was Wrong | What Was Fixed | Files |
| :-: | :--- | :--- | :--- | :--- |
| **26** | **11.1 / 11.2** (`/lab/lab-11-1`, `/lab/lab-11-2`) | Ohm's Law power bar chart self-normalized to $P_{\text{emf}}$, visually inverting the Maximum Power Transfer peak at $R = r$; Droop $\Delta V(I)$ clipped $I=0$ when $\mathcal{E}/r > 10$; Kirchhoff $I(R_3)$ clipped 82% (`[4, 50] Ω`). | Passed fixed `maxScale = ε²/max(r, 0.5)` to Power Breakdown chart and explicit `xRange` to Droop (`[0, iMax]`) and Kirchhoff (`[4, 60]`) graphs. | [`Unit11OhmBatteryLab.tsx`](../src/pages/Unit11OhmBatteryLab.tsx), [`Unit11KirchhoffLab.tsx`](../src/pages/Unit11KirchhoffLab.tsx) |

### Unit 12 — Magnetism & Electromagnetism
| # | Lab | What Was Wrong | What Was Fixed | Files |
| :-: | :--- | :--- | :--- | :--- |
| **27** | **12.2** (`/lab/lab-12-2`) | Free-coast Faraday bar hitting `RAIL_X_MAX` zeroed `v`, destroying $K$ and spiking drift to `13%–80%`; Equations printed $\mathcal{E} = -\Delta\Phi_B/\Delta t = +B\ell v$ (sign contradiction); Power Balance bars pinned at 100%. | Interpolated exact arrival at `RAIL_X_MAX` while preserving `v` (`< 0.05%` drift), corrected equation to $\|\mathcal{E}\| = \|-\Delta\Phi_B/\Delta t\| = B\ell v$, and added explicit `maxScale` to both `EnergyBarChart`s. | [`faradayRail.ts`](../src/physics/unit12/faradayRail.ts), [`Unit12FaradayLab.tsx`](../src/pages/Unit12FaradayLab.tsx) |

### Unit 13 — Geometric Optics
| # | Lab | What Was Wrong | What Was Fixed | Files |
| :-: | :--- | :--- | :--- | :--- |
| **28** | **13.1** (`/lab/lab-13-1`) | Clamping `imgH` to `±1.35` bent dashed virtual ray extensions out of collinearity; reflected rays stopped short of real images when `3.6 < s_i < 6.5`; concave mirror $s_i(s_o)$ connected across the $s_o = f$ vertical asymptote. | Clipped virtual extensions along exact unclamped unit ray directions (`clipRaySegment`), extended real rays dynamically to reach `imgX`, and inserted a `NaN` asymptote break + `xRange={[0.3, 4.5]}`. | [`SphericalMirrorScene.tsx`](../src/scenes/unit13/SphericalMirrorScene.tsx), [`Unit13MirrorLab.tsx`](../src/pages/Unit13MirrorLab.tsx) |
| **29** | **13.2** (`/lab/lab-13-2`) | Same virtual-ray collinearity kink and `3.6 m` ray cutoff; missing Ray 2 backward dashed extension for converging lens ($s_o < f$); Snell curve cropped to last 10°. | Applied exact `clipRaySegment`, dynamic real-ray length, added Ray 2 virtual backward dashed extension, and passed `xRange={[0, 85]}`. | [`SnellLensScene.tsx`](../src/scenes/unit13/SnellLensScene.tsx), [`Unit13SnellLensLab.tsx`](../src/pages/Unit13SnellLensLab.tsx) |

### Unit 14 — Waves, Sound & Physical Optics
| # | Lab | What Was Wrong | What Was Fixed | Files |
| :-: | :--- | :--- | :--- | :--- |
| **30** | **14.1** (`/lab/lab-14-1`) | `evaluateBeatDisplacement` multiplied frequencies by `0.28×`, making plotted beat period $3.57\times$ too slow (`0.42 Hz` instead of `1.50 Hz`). | Removed `* 0.28` from physics solver (applying `0.28×` slow-motion strictly to 3D visual animation time), sampled 360 points over `[0, 2] s`, and passed `xRange={[0, 2]}`. | [`standingWaves.ts`](../src/physics/unit14/standingWaves.ts), [`StandingWaveScene.tsx`](../src/scenes/unit14/StandingWaveScene.tsx), [`Unit14StandingWaveLab.tsx`](../src/pages/Unit14StandingWaveLab.tsx) |
| **31** | **14.2** (`/lab/lab-14-2`) | Malus `EnergyBarChart` pinned at 100% when changing $I_0$; Malus curve cropped to `[350°, 360°]`; 3D wave jumped $180^\circ$ across analyzer at $\theta = 0^\circ$ (`5π` span). | Passed `maxScale={200}`, `xRange={[0, 360]}`, and changed `waveMid` span to `6π`. | [`Unit14DopplerPolarLab.tsx`](../src/pages/Unit14DopplerPolarLab.tsx), [`DopplerPolarScene.tsx`](../src/scenes/unit14/DopplerPolarScene.tsx) |
| **32** | **14.3 / 14.4** (`/lab/lab-14-3`, `/lab/lab-14-4`) | Double-slit allowed unphysical $a \ge d$; single-slit HUD still printed double-slit $\Delta y(d)$ and $\theta_1(d)$; both `intensityProfile` (`[-120, 120]`) and `spectrumCurve` (`[380, 700]`) cropped >95% of x-axis; thin-film badge colors didn't match flip state. | Enforced `a <= d - 2` in double-slit mode, showed $w_0 = 2\lambda L/a$ and $\theta_1 = \arcsin(\lambda/a)$ in single-slit HUD, passed explicit `xRange` to both graphs, and matched thin-film badge colors to `flipTop`/`flipBottom`. | [`doubleSlit.ts`](../src/physics/unit14/doubleSlit.ts), [`Unit14DoubleSlitLab.tsx`](../src/pages/Unit14DoubleSlitLab.tsx), [`Unit14ThinFilmLab.tsx`](../src/pages/Unit14ThinFilmLab.tsx), [`ThinFilmScene.tsx`](../src/scenes/unit14/ThinFilmScene.tsx) |

### Unit 15 — Modern Physics
| # | Lab | What Was Wrong | What Was Fixed | Files |
| :-: | :--- | :--- | :--- | :--- |
| **33** | **15.1** (`/lab/lab-15-1`) | `n = 5 ↔ 4` mislabeled `'Paschen (IR)'` instead of `'Brackett (IR)'`; Bohr electron angle `simTime * omega(r)` spun violently backwards during orbital jumps; Planck spectrum cropped 99.5% (`[1990, 2000] nm`). | Fixed `lowN === 4` to `'Brackett (IR)'`, integrated electron angle incrementally (`angle += dt * 2.6 * r^(-1.5)`), and passed `xRange={[150, 2000]}`. | [`bohrBlackbody.ts`](../src/physics/unit15/bohrBlackbody.ts), [`BohrBlackbodyScene.tsx`](../src/scenes/unit15/BohrBlackbodyScene.tsx), [`Unit15BohrLab.tsx`](../src/pages/Unit15BohrLab.tsx) |
| **34** | **15.2** (`/lab/lab-15-2`) | Photoelectric `K_max(f)` curve compressed into left half of default `[0, 4]` PHz axis. | Passed `xRange={[0.3, 1.85]}`. | [`Unit15PhotoComptonLab.tsx`](../src/pages/Unit15PhotoComptonLab.tsx) |
| **35** | **15.3** (`/lab/lab-15-3`) | **U-235 fission** sent all 5 products in $+x$ (violating $\sum \vec{p} = 0$); **D-T fusion** used `1.59:1` recoil ratio instead of exact `4:1`; Decay `EnergyBarChart` showed both bars at 100% at $t = t_{1/2}$; `N(t)` graph evicted $t = 0$ after ~5.3 s. | Balanced fission recoil ($141\vec{v}_{\text{Ba}} + 92\vec{v}_{\text{Kr}} \approx 0$ + 120° isotropic neutrons) and D-T fusion ($4:1$ speed ratio), passed `maxScale={LATTICE_N0}`, sampled `N(t)` every `0.15 s` from $t = 0$, and passed `xRange={[0, max(3*t_half, t)]}`. | [`NuclearDecayScene.tsx`](../src/scenes/unit15/NuclearDecayScene.tsx), [`Unit15NuclearLab.tsx`](../src/pages/Unit15NuclearLab.tsx) |

---

## Labs Verified Clean (No Physics Errors Found)
- **Lab 5.1** (`flywheelKinematics.ts` — Rotational Kinematics & Linear Coupling)
- **Lab 6.2** (`angularMomentum.ts` Turntable Mode — Conservation of Angular Momentum)
- **Lab 8.1** (`buoyancyTank.ts` — Hydrostatic Pressure & Archimedes Buoyancy)
- **Lab 9.2** (`thermalBridge.ts` — Fourier Thermal Conduction & Calorimetry)
- **Lab 11.3** (`rcCircuit.ts` — RC Charging & Discharging Transient Scope)
- **Lab 12.1** (`lorentzForce.ts` — 3D Lorentz Cyclotron, Velocity Selector & Parallel Wires)
