import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Line } from '@react-three/drei';
import type {
  BohrBlackbodyDerived,
  BohrBlackbodyParams,
} from '../../physics/unit15/bohrBlackbody';

interface BohrBlackbodySceneProps {
  params: BohrBlackbodyParams;
  derived: BohrBlackbodyDerived;
  simTime: number;
  jumpProgress: number;
}

const ORBIT_RADII = [0, 0.55, 0.95, 1.38, 1.82, 2.26];

function makeOrbitCircle(r: number, y: number, segs = 96): [number, number, number][] {
  const pts: [number, number, number][] = [];
  for (let i = 0; i <= segs; i++) {
    const t = (i / segs) * Math.PI * 2;
    pts.push([Math.cos(t) * r, y, Math.sin(t) * r]);
  }
  return pts;
}

export function BohrBlackbodyScene({
  params,
  derived,
  simTime,
  jumpProgress,
}: BohrBlackbodySceneProps) {
  const activeN = jumpProgress < 0.45 ? params.nInitial : params.nFinal;
  const activeRadius = ORBIT_RADII[activeN] ?? 1.38;

  // Incremental Coulomb/Keplerian orbital angle integration (omega ∝ r^(-1.5)) so orbital jumps never spin backwards
  const rStart = ORBIT_RADII[params.nInitial] ?? 1.38;
  const rEnd = ORBIT_RADII[params.nFinal] ?? 0.95;
  const transitionFrac =
    jumpProgress < 0.35 ? 0 : jumpProgress < 0.55 ? (jumpProgress - 0.35) / 0.2 : 1;
  const smoothT = transitionFrac * transitionFrac * (3 - 2 * transitionFrac);
  const electronR = rStart + (rEnd - rStart) * smoothT;

  const angleRef = useRef(0);
  const prevSimTimeRef = useRef(simTime);
  const simTimeRef = useRef(simTime);
  simTimeRef.current = simTime;
  const electronRRef = useRef(electronR);
  electronRRef.current = electronR;
  const electronMeshRef = useRef<THREE.Mesh>(null);

  useLayoutEffect(() => {
    if (electronMeshRef.current) {
      const r = electronRRef.current;
      electronMeshRef.current.position.set(
        r * Math.cos(angleRef.current),
        1.15,
        r * Math.sin(angleRef.current),
      );
    }
  }, [params.mode]);

  useFrame(() => {
    const dt = simTimeRef.current - prevSimTimeRef.current;
    if (dt < 0) {
      angleRef.current = 0;
      prevSimTimeRef.current = simTimeRef.current;
    } else if (dt > 0) {
      const r = Math.max(electronRRef.current, 0.4);
      const omega = 2.6 * Math.pow(r, -1.5);
      angleRef.current += Math.min(dt, 0.25) * omega;
      prevSimTimeRef.current = simTimeRef.current;
    }
    if (electronMeshRef.current) {
      const r = electronRRef.current;
      electronMeshRef.current.position.set(
        r * Math.cos(angleRef.current),
        1.15,
        r * Math.sin(angleRef.current),
      );
    }
  });

  // All hooks unconditionally at top level — crisp unlit <Line> matter waves & photon waves!
  const deBrogliePts = useMemo(() => {
    const pts: [number, number, number][] = [];
    const steps = 160;
    const amp = 0.095;
    for (let i = 0; i <= steps; i++) {
      const theta = (i / steps) * Math.PI * 2;
      const r = activeRadius + amp * Math.sin(activeN * theta) * Math.cos(simTime * 5);
      pts.push([r * Math.cos(theta), 1.15, r * Math.sin(theta)]);
    }
    return pts;
  }, [activeRadius, activeN, simTime]);

  const photonPts = useMemo(() => {
    const pts: [number, number, number][] = [];
    const steps = 64;
    const len = 0.92;
    const cycles = Math.max(
      2,
      Math.min(7, Math.round(2200 / Math.max(derived.photonWavelengthNm, 150))),
    );
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const x = u * len;
      const env = Math.sin(u * Math.PI);
      const y = 0.11 * env * Math.sin(u * Math.PI * 2 * cycles);
      pts.push([x, y, 0]);
    }
    return pts;
  }, [derived.photonWavelengthNm]);

  if (params.mode === 'blackbody') {
    const glowScale = Math.min(2.4, 0.45 + Math.pow(params.blackbodyTempK / 5800, 1.4));
    return (
      <group key="blackbody">
        {/* Refractory Kiln Pedestal */}
        <mesh position={[0, 0.1, 0]} receiveShadow castShadow>
          <boxGeometry args={[4.4, 0.2, 3.0]} />
          <meshStandardMaterial color="#1E293B" roughness={0.62} metalness={0.5} />
        </mesh>

        {/* Outer Insulated Blackbody Cavity Ring Housing */}
        <mesh position={[0, 1.3, 0]} castShadow>
          <torusGeometry args={[1.38, 0.16, 24, 64]} />
          <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.32} />
        </mesh>

        {/* Incandescent Planck Blackbody Radiator Sphere */}
        <mesh position={[0, 1.3, 0]}>
          <sphereGeometry args={[0.98, 48, 48]} />
          <meshStandardMaterial
            color={derived.blackbodyHex}
            emissive={derived.blackbodyHex}
            emissiveIntensity={glowScale}
            roughness={0.22}
            metalness={0.1}
          />
        </mesh>

        {/* Crisp Unlit Wavy Thermal Radiation Rays Expanding Outward */}
        {[0, 1, 2, 3, 4, 5, 6, 7].map((idx) => {
          const ang = (idx / 8) * Math.PI * 2 + simTime * 0.2;
          const dist = 1.1 + ((simTime * 0.8 + idx * 0.22) % 1.35);
          const pts: [number, number, number][] = [];
          const dx = Math.cos(ang);
          const dz = Math.sin(ang);
          const nx = -dz;
          const nz = dx;
          for (let j = 0; j <= 20; j++) {
            const u = j / 20;
            const r = dist + u * 0.45;
            const w = 0.06 * Math.sin(u * Math.PI * 4);
            pts.push([dx * r + nx * w, 1.3, dz * r + nz * w]);
          }
          return (
            <Line
              key={idx}
              points={pts}
              color={derived.blackbodyHex}
              lineWidth={2.0}
              transparent
              opacity={Math.max(0.15, 1 - (dist - 1.1) / 1.35)}
            />
          );
        })}
      </group>
    );
  }

  // Mode 1: Hydrogen Bohr Atom & Quantized Photon Transition
  const showPhoton = derived.isEmission ? jumpProgress >= 0.45 : jumpProgress <= 0.48;
  const photonDist = derived.isEmission
    ? electronR + (jumpProgress - 0.45) * 3.2
    : electronR + (0.48 - jumpProgress) * 3.2;

  return (
    <group key="bohr-spectra">
      {/* Lab Spectrometer Base */}
      <mesh position={[0, 0.08, 0]} receiveShadow>
        <cylinderGeometry args={[2.7, 2.8, 0.16, 64]} />
        <meshStandardMaterial color="#1E293B" roughness={0.6} metalness={0.5} />
      </mesh>

      {/* Hydrogen Nucleus (Proton) */}
      <mesh position={[0, 1.15, 0]} castShadow>
        <sphereGeometry args={[0.18, 28, 28]} />
        <meshStandardMaterial
          color="#FB7185"
          emissive="#E11D48"
          emissiveIntensity={0.85}
          roughness={0.2}
        />
      </mesh>

      {/* Crisp Unlit Quantized Orbital Shells n = 1..5 */}
      {[1, 2, 3, 4, 5].map((n) => {
        const isInit = n === params.nInitial;
        const isFin = n === params.nFinal;
        return (
          <Line
            key={n}
            points={makeOrbitCircle(ORBIT_RADII[n], 1.15)}
            color={isInit ? '#38BDF8' : isFin ? '#34D399' : '#475569'}
            lineWidth={isInit || isFin ? 2.2 : 1.1}
            transparent
            opacity={isInit || isFin ? 0.88 : 0.4}
          />
        );
      })}

      {/* Crisp Unlit Standing de Broglie Electron Matter Wave (No 3D Tube!) */}
      <Line points={deBrogliePts} color="#38BDF8" lineWidth={2.6} />

      {/* Orbiting Electron Sphere */}
      <mesh ref={electronMeshRef} castShadow>
        <sphereGeometry args={[0.095, 22, 22]} />
        <meshStandardMaterial
          color="#67E8F9"
          emissive="#06B6D4"
          emissiveIntensity={1.1}
        />
      </mesh>

      {/* Crisp Unlit Emitted or Absorbed Quantized Photon Wave + Direction Chevron */}
      {showPhoton && (
        <group position={[photonDist, 1.15, 0]}>
          <Line points={photonPts} color={derived.photonHex} lineWidth={2.8} />
          <Line
            points={
              derived.isEmission
                ? [
                    [0.8, 0.08, 0],
                    [0.95, 0, 0],
                    [0.8, -0.08, 0],
                  ]
                : [
                    [0.14, 0.08, 0],
                    [-0.02, 0, 0],
                    [0.14, -0.08, 0],
                  ]
            }
            color={derived.photonHex}
            lineWidth={2.4}
          />
        </group>
      )}
    </group>
  );
}
