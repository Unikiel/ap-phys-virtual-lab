import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { useProgress } from '../store/progressStore';

export type HeroPhysicsMode = 'spacetime' | 'waves' | 'dipole';

export interface HeroInteractionState {
  /** Normalized viewport pointer coordinates (-1..1) */
  ndcX: number;
  ndcY: number;
  pointerActive: boolean;
  scrollProgress: number;
  /** Monotonic click counter & click NDC so the 3D loop consumes every click once */
  clickSeq: number;
  clickNdcX: number;
  clickNdcY: number;
  /** Polarity for Dipole Field mode (+1 or -1, toggled on click) */
  cursorChargeSign: 1 | -1;
}

const GRID_N = 52;
const GRID_SIZE = 15.0;
const MAX_PROBES = 18;
const NEEDLE_GRID = 14; // 14 x 14 = 196 3D field vectors

interface SlingshotProbe {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  age: number;
  maxAge: number;
}

function stepRK4Orbit2D(
  pos: THREE.Vector3,
  vel: THREE.Vector3,
  dt: number,
  gm: number,
  cursorPos: THREE.Vector3 | null,
  cursorGM: number,
) {
  const accel = (r: THREE.Vector3) => {
    const r2 = r.x * r.x + r.z * r.z + 0.42;
    const invR3 = 1 / (r2 * Math.sqrt(r2));
    let ax = -gm * r.x * invR3;
    let az = -gm * r.z * invR3;

    if (cursorPos && cursorGM > 0) {
      const dx = r.x - cursorPos.x;
      const dz = r.z - cursorPos.z;
      const cr2 = dx * dx + dz * dz + 0.85;
      const invCr3 = 1 / (cr2 * Math.sqrt(cr2));
      ax -= cursorGM * dx * invCr3;
      az -= cursorGM * dz * invCr3;
    }
    return new THREE.Vector3(ax, 0, az);
  };

  const k1r = vel.clone();
  const k1v = accel(pos);

  const p2 = pos.clone().addScaledVector(k1r, dt * 0.5);
  const v2 = vel.clone().addScaledVector(k1v, dt * 0.5);
  const k2r = v2.clone();
  const k2v = accel(p2);

  const p3 = pos.clone().addScaledVector(k2r, dt * 0.5);
  const v3 = vel.clone().addScaledVector(k2v, dt * 0.5);
  const k3r = v3.clone();
  const k3v = accel(p3);

  const p4 = pos.clone().addScaledVector(k3r, dt);
  const v4 = vel.clone().addScaledVector(k3v, dt);
  const k4r = v4.clone();
  const k4v = accel(p4);

  pos.addScaledVector(k1r.addScaledVector(k2r, 2).addScaledVector(k3r, 2).add(k4r), dt / 6);
  vel.addScaledVector(k1v.addScaledVector(k2v, 2).addScaledVector(k3v, 2).add(k4v), dt / 6);
}

/**
 * Interactive 3D Physics Hero Stage:
 * - Spacetime & Orbits: Live 2D wave-equation + gravitational potential deformable mesh,
 *   central brass star + gimbal rings, 2 RK4 orbiting planets, cursor gravity well, and
 *   click-to-launch slingshot test probes with spacetime ripples.
 * - Wave Interference: Real-time 2D wave PDE (u_tt = c^2 ∇²u) with dual coherent harmonic
 *   sources + cursor wake + click-to-drop constructive/destructive interference pulses.
 * - 3D Dipole Field: 196 instanced precision compass/E-field needles aligning live in 3D to
 *   a fixed dipole + cursor-controlled movable test charge (click flips polarity +q / -q).
 */
function HeroPhysicsStage({
  mode,
  interactionRef,
  isDark,
}: {
  mode: HeroPhysicsMode;
  interactionRef: React.RefObject<HeroInteractionState>;
  isDark: boolean;
}) {
  const { camera } = useThree();
  const stageGroupRef = useRef<THREE.Group>(null);
  const starRef = useRef<THREE.Mesh>(null);
  const gimbal1Ref = useRef<THREE.Mesh>(null);
  const gimbal2Ref = useRef<THREE.Mesh>(null);
  const planet1Ref = useRef<THREE.Mesh>(null);
  const planet2Ref = useRef<THREE.Mesh>(null);
  const cursorMarkerRef = useRef<THREE.Mesh>(null);
  const probesInstRef = useRef<THREE.InstancedMesh>(null);
  const needlesInstRef = useRef<THREE.InstancedMesh>(null);
  const needleTipsInstRef = useRef<THREE.InstancedMesh>(null);

  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const hitPlane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), []);
  const hitPoint = useMemo(() => new THREE.Vector3(2.2, 0, 0), []);
  const smoothCursorWorld = useMemo(() => new THREE.Vector3(2.2, 0, 0), []);
  const ndcVec = useMemo(() => new THREE.Vector2(), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const upVec = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const dirVec = useMemo(() => new THREE.Vector3(), []);
  const quat = useMemo(() => new THREE.Quaternion(), []);
  const colorTmp = useMemo(() => new THREE.Color(), []);

  // Deformable 52x52 mesh geometry with per-vertex colors for crisp height/energy shading
  const surfaceGeometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(GRID_SIZE, GRID_SIZE, GRID_N - 1, GRID_N - 1);
    geo.rotateX(-Math.PI / 2);
    const count = geo.attributes.position.count;
    const colors = new Float32Array(count * 3);
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  }, []);

  // Live 2D wave PDE buffers (prev, curr, next heightfields)
  const waveState = useRef({
    uPrev: new Float32Array(GRID_N * GRID_N),
    uCurr: new Float32Array(GRID_N * GRID_N),
    uNext: new Float32Array(GRID_N * GRID_N),
    lastClickSeq: 0,
    lastWakeX: 0,
    lastWakeZ: 0,
    time: 0,
  });

  // RK4 orbiting planets + user-launched slingshot probes
  const orbitState = useRef<{
    p1: THREE.Vector3;
    v1: THREE.Vector3;
    p2: THREE.Vector3;
    v2: THREE.Vector3;
    probes: SlingshotProbe[];
    nextProbeIdx: number;
  }>({
    p1: new THREE.Vector3(2.55, 0, 0),
    v1: new THREE.Vector3(0, 0, 2.22),
    p2: new THREE.Vector3(-4.15, 0, 0.4),
    v2: new THREE.Vector3(0.14, 0, -1.72),
    probes: Array.from({ length: MAX_PROBES }, () => ({
      active: false,
      pos: new THREE.Vector3(0, -50, 0),
      vel: new THREE.Vector3(),
      age: 0,
      maxAge: 9.0,
    })),
    nextProbeIdx: 0,
  });

  // Reset wave buffer gently when mode changes
  useEffect(() => {
    waveState.current.uPrev.fill(0);
    waveState.current.uCurr.fill(0);
    waveState.current.uNext.fill(0);
  }, [mode]);

  const injectWaveImpulse = (wx: number, wz: number, amplitude: number, radiusCells = 2.4) => {
    // Convert stage-local (wx, wz) into grid indices [0..GRID_N-1]
    const gx = ((wx + GRID_SIZE * 0.5) / GRID_SIZE) * (GRID_N - 1);
    const gz = ((wz + GRID_SIZE * 0.5) / GRID_SIZE) * (GRID_N - 1);
    const cx = Math.round(gx);
    const cz = Math.round(gz);
    const r = Math.ceil(radiusCells * 2);
    const { uCurr } = waveState.current;
    for (let dz = -r; dz <= r; dz++) {
      const iz = cz + dz;
      if (iz <= 1 || iz >= GRID_N - 2) continue;
      for (let dx = -r; dx <= r; dx++) {
        const ix = cx + dx;
        if (ix <= 1 || ix >= GRID_N - 2) continue;
        const dist2 = dx * dx + dz * dz;
        const w = Math.exp(-dist2 / (radiusCells * radiusCells));
        uCurr[iz * GRID_N + ix] += amplitude * w;
      }
    }
  };

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.033);
    const ws = waveState.current;
    const os = orbitState.current;
    const inter = interactionRef.current;
    ws.time += dt;

    // 1. Camera smooth scroll & subtle parallax framing
    const scrollP = inter?.scrollProgress ?? 0;
    const ndcX = inter?.ndcX ?? 0;
    const ndcY = inter?.ndcY ?? 0;
    const targetCamX = -1.6 + ndcX * 0.55;
    const targetCamY = 6.2 - scrollP * 1.4 - ndcY * 0.35;
    const targetCamZ = 8.8 + scrollP * 2.1;
    camera.position.x += (targetCamX - camera.position.x) * 0.055;
    camera.position.y += (targetCamY - camera.position.y) * 0.055;
    camera.position.z += (targetCamZ - camera.position.z) * 0.055;
    camera.lookAt(1.35, -0.35, 0.15);

    // 2. Raycast pointer onto the y = 0 physics plane in stage-local coordinates
    const stageOffsetX = 1.85;
    if (inter?.pointerActive) {
      ndcVec.set(ndcX, -ndcY);
      raycaster.setFromCamera(ndcVec, camera);
      if (raycaster.ray.intersectPlane(hitPlane, hitPoint)) {
        const localX = THREE.MathUtils.clamp(hitPoint.x - stageOffsetX, -6.5, 6.5);
        const localZ = THREE.MathUtils.clamp(hitPoint.z, -6.5, 6.5);
        smoothCursorWorld.x += (localX - smoothCursorWorld.x) * 0.22;
        smoothCursorWorld.z += (localZ - smoothCursorWorld.z) * 0.22;
      }
    } else {
      // Gentle figure-8 idle motion when pointer hasn't entered yet
      smoothCursorWorld.x += (Math.cos(ws.time * 0.65) * 2.8 - smoothCursorWorld.x) * 0.04;
      smoothCursorWorld.z += (Math.sin(ws.time * 1.3) * 1.9 - smoothCursorWorld.z) * 0.04;
    }

    // 3. Handle click/tap impulse (ripple wave + slingshot satellite launch!)
    if (inter && inter.clickSeq !== ws.lastClickSeq) {
      ws.lastClickSeq = inter.clickSeq;
      ndcVec.set(inter.clickNdcX, -inter.clickNdcY);
      raycaster.setFromCamera(ndcVec, camera);
      let cx = smoothCursorWorld.x;
      let cz = smoothCursorWorld.z;
      if (raycaster.ray.intersectPlane(hitPlane, hitPoint)) {
        cx = THREE.MathUtils.clamp(hitPoint.x - stageOffsetX, -6.2, 6.2);
        cz = THREE.MathUtils.clamp(hitPoint.z, -6.2, 6.2);
      }

      if (mode === 'spacetime') {
        injectWaveImpulse(cx, cz, -1.15, 2.5);
        // Launch a real RK4 slingshot test satellite with tangential orbital velocity!
        const probe = os.probes[os.nextProbeIdx];
        os.nextProbeIdx = (os.nextProbeIdx + 1) % MAX_PROBES;
        const r = Math.max(1.2, Math.hypot(cx, cz));
        const tx = -cz / r;
        const tz = cx / r;
        const vCirc = Math.sqrt(12.5 / r) * (0.86 + Math.random() * 0.26);
        probe.active = true;
        probe.age = 0;
        probe.pos.set(cx, 0, cz);
        probe.vel.set(tx * vCirc, 0, tz * vCirc);
      } else if (mode === 'waves') {
        injectWaveImpulse(cx, cz, 1.55, 2.3);
      }
    }

    // 4. Cursor wake ripple while sweeping across Spacetime or Wave Interference
    if (inter?.pointerActive && (mode === 'spacetime' || mode === 'waves')) {
      const moveDist = Math.hypot(
        smoothCursorWorld.x - ws.lastWakeX,
        smoothCursorWorld.z - ws.lastWakeZ,
      );
      if (moveDist > 0.28) {
        injectWaveImpulse(
          smoothCursorWorld.x,
          smoothCursorWorld.z,
          mode === 'waves' ? 0.42 : -0.22,
          1.7,
        );
        ws.lastWakeX = smoothCursorWorld.x;
        ws.lastWakeZ = smoothCursorWorld.z;
      }
    }

    // 5. Update 2D Wave Equation PDE: u_next = 2*u - u_prev + c^2*(laplacian) with light damping
    if (mode === 'spacetime' || mode === 'waves') {
      if (mode === 'waves') {
        // Two coherent oscillating point sources demonstrating classic double-source interference
        const amp = 0.52 * Math.sin(ws.time * 5.6);
        injectWaveImpulse(-2.1, 0, amp * 0.22, 1.3);
        injectWaveImpulse(2.1, 0, amp * 0.22, 1.3);
      }

      const { uPrev, uCurr, uNext } = ws;
      const c2 = 0.21;
      const damp = mode === 'waves' ? 0.992 : 0.978;

      for (let z = 1; z < GRID_N - 1; z++) {
        const row = z * GRID_N;
        for (let x = 1; x < GRID_N - 1; x++) {
          const i = row + x;
          const lap =
            uCurr[i - 1] + uCurr[i + 1] + uCurr[i - GRID_N] + uCurr[i + GRID_N] - 4 * uCurr[i];
          const val = (2 * uCurr[i] - uPrev[i] + c2 * lap) * damp;
          uNext[i] = THREE.MathUtils.clamp(val, -2.4, 2.4);
        }
      }

      // Swap wave buffers in place
      ws.uPrev = uCurr;
      ws.uCurr = uNext;
      ws.uNext = uPrev;
    }

    // 6. Step RK4 Planets & Slingshot Probes (Spacetime mode)
    const subDt = dt / 4;
    const cursorGM = inter?.pointerActive ? 1.8 : 0;
    for (let s = 0; s < 4; s++) {
      stepRK4Orbit2D(os.p1, os.v1, subDt, 12.5, null, 0);
      stepRK4Orbit2D(os.p2, os.v2, subDt, 12.5, null, 0);
    }

    // Evaluate surface deformation & color ramp
    if (mode === 'spacetime' || mode === 'waves') {
      const posAttr = surfaceGeometry.attributes.position as THREE.BufferAttribute;
      const colAttr = surfaceGeometry.attributes.color as THREE.BufferAttribute;
      const { uCurr } = ws;

      const cDeep = isDark ? new THREE.Color('#0EA5E9') : new THREE.Color('#0284C7');
      const cMid = isDark ? new THREE.Color('#1E293B') : new THREE.Color('#64748B');
      const cPeak = isDark ? new THREE.Color('#F59E0B') : new THREE.Color('#D97706');
      const cCyan = new THREE.Color('#22D3EE');

      for (let iz = 0; iz < GRID_N; iz++) {
        for (let ix = 0; ix < GRID_N; ix++) {
          const idx = iz * GRID_N + ix;
          const vx = posAttr.getX(idx);
          const vz = posAttr.getZ(idx);

          let h = uCurr[idx];

          if (mode === 'spacetime') {
            // Central gravitational potential well U_g = -GM / sqrt(r^2 + eps)
            const r0 = Math.sqrt(vx * vx + vz * vz + 0.95);
            const wellMain = -2.25 / r0;

            // Orbiting planets dent the spacetime mesh directly beneath them
            const r1 = Math.sqrt(
              (vx - os.p1.x) * (vx - os.p1.x) + (vz - os.p1.z) * (vz - os.p1.z) + 0.55,
            );
            const r2 = Math.sqrt(
              (vx - os.p2.x) * (vx - os.p2.x) + (vz - os.p2.z) * (vz - os.p2.z) + 0.65,
            );
            const wellPlanets = -0.34 / r1 - 0.42 / r2;

            // Interactive cursor gravity lens dent
            const rc = Math.sqrt(
              (vx - smoothCursorWorld.x) * (vx - smoothCursorWorld.x) +
                (vz - smoothCursorWorld.z) * (vz - smoothCursorWorld.z) +
                0.7,
            );
            const wellCursor = inter?.pointerActive ? -0.68 / rc : -0.25 / rc;

            h += wellMain + wellPlanets + wellCursor + 0.42;
          }

          posAttr.setY(idx, h);

          // Physical energy/depth color mapping
          if (mode === 'spacetime') {
            const depthT = THREE.MathUtils.clamp((-h + 0.2) / 1.9, 0, 1);
            if (depthT > 0.58) {
              colorTmp.copy(cDeep).lerp(cPeak, (depthT - 0.58) / 0.42);
            } else {
              colorTmp.copy(cMid).lerp(cDeep, depthT / 0.58);
            }
            // Highlight wave crests brightly
            const rippleGlow = THREE.MathUtils.clamp(Math.abs(uCurr[idx]) * 1.4, 0, 1);
            colorTmp.lerp(cCyan, rippleGlow * 0.65);
          } else {
            // Wave interference crest/trough colormap
            const tPos = THREE.MathUtils.clamp(h * 1.25, 0, 1);
            const tNeg = THREE.MathUtils.clamp(-h * 1.25, 0, 1);
            colorTmp.copy(cMid);
            if (tPos > 0) colorTmp.lerp(cPeak, tPos);
            if (tNeg > 0) colorTmp.lerp(cCyan, tNeg);
          }

          colAttr.setXYZ(idx, colorTmp.r, colorTmp.g, colorTmp.b);
        }
      }

      posAttr.needsUpdate = true;
      colAttr.needsUpdate = true;
      surfaceGeometry.computeVertexNormals();
    }

    // 7. Position central star, gimbals, planets & launched probes in Spacetime mode
    if (mode === 'spacetime') {
      if (starRef.current) {
        starRef.current.rotation.y += dt * 0.35;
      }
      if (gimbal1Ref.current) {
        gimbal1Ref.current.rotation.z = ws.time * 0.45;
        gimbal1Ref.current.rotation.x = Math.PI / 2 + 0.24 * Math.sin(ws.time * 0.7);
      }
      if (gimbal2Ref.current) {
        gimbal2Ref.current.rotation.y = -ws.time * 0.38;
      }

      const sampleWellY = (x: number, z: number) =>
        -2.25 / Math.sqrt(x * x + z * z + 0.95) + 0.72;

      if (planet1Ref.current) {
        planet1Ref.current.position.set(os.p1.x, sampleWellY(os.p1.x, os.p1.z), os.p1.z);
      }
      if (planet2Ref.current) {
        planet2Ref.current.position.set(os.p2.x, sampleWellY(os.p2.x, os.p2.z), os.p2.z);
      }

      if (probesInstRef.current) {
        os.probes.forEach((p, idx) => {
          if (!p.active) {
            dummy.position.set(0, -60, 0);
            dummy.scale.setScalar(0.0001);
          } else {
            p.age += dt;
            for (let s = 0; s < 4; s++) {
              stepRK4Orbit2D(p.pos, p.vel, subDt, 12.5, smoothCursorWorld, cursorGM);
            }
            const r = Math.hypot(p.pos.x, p.pos.z);
            if (p.age > p.maxAge || r < 0.75 || r > 9.5) {
              p.active = false;
              dummy.position.set(0, -60, 0);
              dummy.scale.setScalar(0.0001);
            } else {
              const fade = Math.min(1, (p.maxAge - p.age) / 1.5);
              dummy.position.set(p.pos.x, sampleWellY(p.pos.x, p.pos.z) + 0.05, p.pos.z);
              dummy.scale.setScalar(0.11 * fade);
            }
          }
          dummy.rotation.set(0, 0, 0);
          dummy.updateMatrix();
          probesInstRef.current!.setMatrixAt(idx, dummy.matrix);
        });
        probesInstRef.current.instanceMatrix.needsUpdate = true;
      }
    }

    // 8. Update 3D Dipole Electric Field Lattice (196 needles swiveling live to E-field)
    if (mode === 'dipole' && needlesInstRef.current && needleTipsInstRef.current) {
      const qSign = inter?.cursorChargeSign ?? 1;
      const sources = [
        { x: -2.4, y: 0.3, z: 0, q: 1.4 },
        { x: 2.4, y: 0.3, z: 0, q: -1.4 },
        { x: smoothCursorWorld.x, y: 0.45, z: smoothCursorWorld.z, q: 2.0 * qSign },
      ];

      let idx = 0;
      const span = 10.8;
      for (let gz = 0; gz < NEEDLE_GRID; gz++) {
        const z = -span * 0.5 + (gz / (NEEDLE_GRID - 1)) * span;
        for (let gx = 0; gx < NEEDLE_GRID; gx++) {
          const x = -span * 0.5 + (gx / (NEEDLE_GRID - 1)) * span;
          let ex = 0;
          let ey = 0;
          let ez = 0;

          for (const src of sources) {
            const dx = x - src.x;
            const dy = 0 - src.y;
            const dz = z - src.z;
            const r2 = dx * dx + dy * dy + dz * dz + 0.55;
            const invR3 = 1 / (r2 * Math.sqrt(r2));
            ex += src.q * dx * invR3;
            ey += src.q * dy * invR3;
            ez += src.q * dz * invR3;
          }

          const mag = Math.hypot(ex, ey, ez) || 1;
          dirVec.set(ex / mag, ey / mag, ez / mag);
          quat.setFromUnitVectors(upVec, dirVec);

          const len = THREE.MathUtils.clamp(0.28 + mag * 0.48, 0.28, 0.72);
          dummy.position.set(x, 0, z);
          dummy.quaternion.copy(quat);
          dummy.scale.set(0.022, len, 0.022);
          dummy.updateMatrix();
          needlesInstRef.current.setMatrixAt(idx, dummy.matrix);

          dummy.position.set(
            x + dirVec.x * (len * 0.55),
            dirVec.y * (len * 0.55),
            z + dirVec.z * (len * 0.55),
          );
          dummy.quaternion.copy(quat);
          dummy.scale.set(0.055, 0.14, 0.055);
          dummy.updateMatrix();
          needleTipsInstRef.current.setMatrixAt(idx, dummy.matrix);

          // Color by field strength
          const strengthT = THREE.MathUtils.clamp(mag * 0.9, 0, 1);
          colorTmp.set(isDark ? '#38BDF8' : '#0284C7').lerp(
            new THREE.Color(qSign > 0 ? '#F59E0B' : '#22D3EE'),
            strengthT,
          );
          needleTipsInstRef.current.setColorAt(idx, colorTmp);
          idx++;
        }
      }
      needlesInstRef.current.instanceMatrix.needsUpdate = true;
      needleTipsInstRef.current.instanceMatrix.needsUpdate = true;
      if (needleTipsInstRef.current.instanceColor) {
        needleTipsInstRef.current.instanceColor.needsUpdate = true;
      }
    }

    // 9. Update luminous cursor gravity/charge marker
    if (cursorMarkerRef.current) {
      const markerY =
        mode === 'dipole'
          ? 0.45
          : mode === 'spacetime'
            ? -2.25 / Math.sqrt(smoothCursorWorld.x * smoothCursorWorld.x + smoothCursorWorld.z * smoothCursorWorld.z + 0.95) + 0.58
            : 0.35;
      cursorMarkerRef.current.position.set(smoothCursorWorld.x, markerY, smoothCursorWorld.z);
      cursorMarkerRef.current.rotation.y += dt * 1.8;
      cursorMarkerRef.current.rotation.x += dt * 1.1;
    }
  });

  const cursorSign = interactionRef.current?.cursorChargeSign ?? 1;

  return (
    <>
      <color attach="background" args={[isDark ? '#090E16' : '#ECF2F8']} />
      <fog attach="fog" args={[isDark ? '#090E16' : '#ECF2F8', 13, 26]} />

      <hemisphereLight
        args={[isDark ? '#BAE6FD' : '#FFFFFF', isDark ? '#1E293B' : '#CBD5E1', isDark ? 0.9 : 1.1]}
      />
      <directionalLight position={[6, 11, 7]} intensity={2.1} color="#FFF7ED" castShadow />
      <pointLight position={[1.85, 2.2, 0]} intensity={4.0} distance={15} color="#F59E0B" />
      <pointLight position={[-4.5, 3.0, 4.5]} intensity={1.8} color="#38BDF8" />

      <Environment resolution={128}>
        <Lightformer intensity={2.1} position={[0, 8, 3]} scale={[14, 4, 1]} color="#E0F2FE" />
        <Lightformer intensity={1.4} position={[-6, 3, -2]} scale={[6, 6, 1]} color="#FDE68A" />
      </Environment>

      <group ref={stageGroupRef} position={[1.85, -0.35, 0]}>
        {/* Live Deformable Spacetime / 2D Wave Interference Surface */}
        {(mode === 'spacetime' || mode === 'waves') && (
          <group>
            {/* Subtle translucent shaded surface underneath */}
            <mesh geometry={surfaceGeometry} receiveShadow>
              <meshStandardMaterial
                vertexColors
                transparent
                opacity={isDark ? 0.32 : 0.26}
                roughness={0.38}
                metalness={0.55}
                side={THREE.DoubleSide}
              />
            </mesh>
            {/* Crisp luminous precision wireframe grid */}
            <mesh geometry={surfaceGeometry} position={[0, 0.008, 0]}>
              <meshBasicMaterial
                vertexColors
                wireframe
                transparent
                opacity={isDark ? 0.62 : 0.55}
              />
            </mesh>
          </group>
        )}

        {/* Spacetime & Orbits Sculpture */}
        {mode === 'spacetime' && (
          <group>
            {/* Radiant Central Brass Star perched in the Spacetime Well */}
            <mesh ref={starRef} position={[0, -0.42, 0]} castShadow>
              <sphereGeometry args={[0.56, 48, 48]} />
              <meshStandardMaterial
                color="#F59E0B"
                metalness={0.7}
                roughness={0.18}
                emissive="#D97706"
                emissiveIntensity={0.68}
              />
            </mesh>

            {/* Machined Gyroscopic Gimbal Rings */}
            <mesh ref={gimbal1Ref} position={[0, -0.42, 0]}>
              <torusGeometry args={[0.98, 0.016, 12, 96]} />
              <meshStandardMaterial
                color="#FDE68A"
                emissive="#F59E0B"
                emissiveIntensity={0.35}
                metalness={0.85}
                roughness={0.2}
              />
            </mesh>
            <mesh ref={gimbal2Ref} position={[0, -0.42, 0]} rotation={[Math.PI / 2, 0.25, 0]}>
              <torusGeometry args={[1.35, 0.012, 12, 96]} />
              <meshStandardMaterial
                color="#38BDF8"
                emissive="#0284C7"
                emissiveIntensity={0.3}
                metalness={0.8}
                roughness={0.25}
              />
            </mesh>

            {/* Orbiting Planets */}
            <mesh ref={planet1Ref} castShadow>
              <sphereGeometry args={[0.21, 32, 32]} />
              <meshStandardMaterial
                color="#38BDF8"
                metalness={0.65}
                roughness={0.18}
                emissive="#0284C7"
                emissiveIntensity={0.5}
              />
            </mesh>
            <mesh ref={planet2Ref} castShadow>
              <sphereGeometry args={[0.25, 32, 32]} />
              <meshStandardMaterial
                color="#FBBF24"
                metalness={0.68}
                roughness={0.2}
                emissive="#D97706"
                emissiveIntensity={0.45}
              />
            </mesh>

            {/* User-Launched Slingshot Probes */}
            <instancedMesh ref={probesInstRef} args={[undefined, undefined, MAX_PROBES]}>
              <sphereGeometry args={[1, 16, 16]} />
              <meshStandardMaterial
                color="#34D399"
                emissive="#10B981"
                emissiveIntensity={0.85}
                roughness={0.18}
              />
            </instancedMesh>
          </group>
        )}

        {/* Wave Interference Twin Coherent Oscillators */}
        {mode === 'waves' && (
          <group>
            <mesh position={[-2.1, 0.15, 0]}>
              <sphereGeometry args={[0.16, 24, 24]} />
              <meshStandardMaterial
                color="#38BDF8"
                emissive="#0EA5E9"
                emissiveIntensity={0.85}
              />
            </mesh>
            <mesh position={[2.1, 0.15, 0]}>
              <sphereGeometry args={[0.16, 24, 24]} />
              <meshStandardMaterial
                color="#F59E0B"
                emissive="#D97706"
                emissiveIntensity={0.85}
              />
            </mesh>
          </group>
        )}

        {/* 3D Electric Dipole Vector Field Array */}
        {mode === 'dipole' && (
          <group>
            {/* Fixed Positive & Negative Source Charges */}
            <mesh position={[-2.4, 0.3, 0]} castShadow>
              <sphereGeometry args={[0.34, 32, 32]} />
              <meshStandardMaterial
                color="#FB7185"
                emissive="#E11D48"
                emissiveIntensity={0.65}
                metalness={0.5}
                roughness={0.22}
              />
            </mesh>
            <mesh position={[2.4, 0.3, 0]} castShadow>
              <sphereGeometry args={[0.34, 32, 32]} />
              <meshStandardMaterial
                color="#38BDF8"
                emissive="#0284C7"
                emissiveIntensity={0.65}
                metalness={0.5}
                roughness={0.22}
              />
            </mesh>

            {/* 196 Swiveling 3D Field Needles */}
            <instancedMesh
              ref={needlesInstRef}
              args={[undefined, undefined, NEEDLE_GRID * NEEDLE_GRID]}
            >
              <cylinderGeometry args={[1, 1, 1, 8]} />
              <meshStandardMaterial
                color={isDark ? '#64748B' : '#475569'}
                metalness={0.72}
                roughness={0.3}
              />
            </instancedMesh>
            <instancedMesh
              ref={needleTipsInstRef}
              args={[undefined, undefined, NEEDLE_GRID * NEEDLE_GRID]}
            >
              <coneGeometry args={[1, 1, 10]} />
              <meshStandardMaterial
                color="#FFFFFF"
                emissive="#38BDF8"
                emissiveIntensity={0.45}
                metalness={0.4}
                roughness={0.25}
              />
            </instancedMesh>
          </group>
        )}

        {/* Interactive Cursor Actor (Gravity Lens / Wave Stylus / Movable Charge) */}
        <mesh ref={cursorMarkerRef}>
          <octahedronGeometry args={[mode === 'dipole' ? 0.24 : 0.16, 0]} />
          <meshStandardMaterial
            color={mode === 'dipole' ? (cursorSign > 0 ? '#FB7185' : '#22D3EE') : '#22D3EE'}
            emissive={mode === 'dipole' ? (cursorSign > 0 ? '#E11D48' : '#0891B2') : '#06B6D4'}
            emissiveIntensity={0.85}
            wireframe={mode !== 'dipole'}
            metalness={0.4}
            roughness={0.2}
          />
        </mesh>
      </group>
    </>
  );
}

function canUseWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl')),
    );
  } catch {
    return false;
  }
}

export function HeroScene3D({
  mode,
  interactionRef,
}: {
  mode: HeroPhysicsMode;
  interactionRef: React.RefObject<HeroInteractionState>;
}) {
  const { theme } = useProgress();
  const [lowPowerFallback, setLowPowerFallback] = useState(false);

  useEffect(() => {
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const lowCores =
      typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 2;
    if (reducedMotion || lowCores || !canUseWebGL()) {
      setLowPowerFallback(true);
    }
  }, []);

  if (lowPowerFallback) {
    return (
      <div
        className="absolute inset-0 bg-[radial-gradient(circle_at_72%_44%,rgba(56,189,248,0.22),transparent_48%),radial-gradient(circle_at_80%_62%,rgba(245,158,11,0.16),transparent_45%)]"
        aria-hidden="true"
      />
    );
  }

  return (
    <div className="absolute inset-0" aria-hidden="true">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [-1.6, 6.2, 8.8], fov: 44 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <HeroPhysicsStage mode={mode} interactionRef={interactionRef} isDark={theme === 'dark'} />
      </Canvas>
    </div>
  );
}
