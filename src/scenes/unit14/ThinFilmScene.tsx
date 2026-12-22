import { useMemo } from 'react';
import { Html, Line } from '@react-three/drei';
import { MathFormula } from '../../components/MathFormula';
import { RayBeam3D } from '../unit13/RayBeam3D';
import type { ThinFilmDerived, ThinFilmParams } from '../../physics/unit14/thinFilm';

interface ThinFilmSceneProps {
  params: ThinFilmParams;
  derived: ThinFilmDerived;
  wavePhase: number;
  showVectorLabels: boolean;
}

export function ThinFilmScene({
  params,
  derived,
  wavePhase,
  showVectorLabels,
}: ThinFilmSceneProps) {
  const filmVisualThickness = 0.22 + (params.thicknessNm / 600) * 0.72;
  const subTopY = 0.72;
  const filmTopY = subTopY + filmVisualThickness;

  // Crisp unlit <Line> superposed reflected wave (no 3D tube modeling for waves!)
  const superposedWavePts = useMemo(() => {
    const amp = 0.2 * Math.sqrt(Math.max(0.001, derived.reflectance));
    const pts: [number, number, number][] = [];
    for (let i = 0; i <= 96; i++) {
      const u = i / 96;
      const x = 0.78 + u * 1.18;
      const y =
        filmTopY +
        0.48 +
        u * 0.72 +
        amp * Math.sin(u * Math.PI * 6 - wavePhase * Math.PI * 2);
      pts.push([x, y, 0]);
    }
    return pts;
  }, [derived.reflectance, filmTopY, wavePhase]);

  const incStart: [number, number, number] = [-1.65, filmTopY + 1.35, 0];
  const hitTop: [number, number, number] = [-0.45, filmTopY, 0];
  const ray1End: [number, number, number] = [0.65, filmTopY + 1.35, 0];
  const hitBot: [number, number, number] = [-0.14, subTopY, 0];
  const exitTop: [number, number, number] = [0.18, filmTopY, 0];
  const ray2End: [number, number, number] = [1.28, filmTopY + 1.35, 0];

  return (
    <group key="thin-film-chamber">
      {/* Optical Bench Base */}
      <mesh position={[0, 0.08, 0]} receiveShadow castShadow>
        <boxGeometry args={[5.4, 0.16, 2.4]} />
        <meshStandardMaterial color="#1E293B" roughness={0.6} metalness={0.5} />
      </mesh>

      {/* Bottom Substrate Slab (n3) */}
      <mesh position={[0, 0.16 + (subTopY - 0.16) / 2, 0]} receiveShadow castShadow>
        <boxGeometry args={[4.4, subTopY - 0.16, 1.8]} />
        <meshPhysicalMaterial
          color={params.n3 > 1.05 ? '#334155' : '#1E293B'}
          transparent={params.n3 <= 1.05}
          opacity={params.n3 <= 1.05 ? 0.22 : 0.92}
          roughness={0.28}
          metalness={0.35}
        />
      </mesh>

      {/* Translucent Iridescent Thin Film Layer (n2) */}
      <mesh position={[0, subTopY + filmVisualThickness / 2, 0]}>
        <boxGeometry args={[4.4, filmVisualThickness, 1.8]} />
        <meshPhysicalMaterial
          color={derived.probeHex}
          emissive={derived.probeHex}
          emissiveIntensity={0.08 + derived.reflectance * 0.5}
          transparent
          opacity={0.32 + derived.reflectance * 0.18}
          roughness={0.08}
          depthWrite={false}
        />
      </mesh>

      {/* Crisp Slim Front Boundary Edge Bars */}
      <mesh position={[0, filmTopY, 0.91]}>
        <boxGeometry args={[4.42, 0.02, 0.022]} />
        <meshStandardMaterial color="#CBD5E1" emissive="#94A3B8" emissiveIntensity={0.4} />
      </mesh>
      <mesh position={[0, subTopY, 0.91]}>
        <boxGeometry args={[4.42, 0.02, 0.022]} />
        <meshStandardMaterial color="#64748B" />
      </mesh>

      {/* Crisp Unlit Schematic Optical Rays */}
      <RayBeam3D from={incStart} to={hitTop} color={derived.probeHex} lineWidth={2.8} />
      <RayBeam3D from={hitTop} to={ray1End} color="#38BDF8" lineWidth={2.5} />
      <RayBeam3D from={hitTop} to={hitBot} color="#FBBF24" lineWidth={2.4} />
      <RayBeam3D from={hitBot} to={exitTop} color="#FBBF24" lineWidth={2.4} />
      <RayBeam3D from={exitTop} to={ray2End} color="#FBBF24" lineWidth={2.5} />

      {/* Crisp Unlit Superposed Reflected Wave */}
      <Line points={superposedWavePts} color={derived.probeHex} lineWidth={2.8} />

      {/* Phase-Flip Reflection Point Dots */}
      <mesh position={hitTop}>
        <sphereGeometry args={[0.048, 14, 14]} />
        <meshBasicMaterial color={derived.flipTop ? '#FB7185' : '#34D399'} />
      </mesh>
      <mesh position={hitBot}>
        <sphereGeometry args={[0.048, 14, 14]} />
        <meshBasicMaterial color={derived.flipBottom ? '#FB7185' : '#34D399'} />
      </mesh>

      {showVectorLabels && (
        <>
          <Html position={[-1.25, filmTopY + 0.35, 0]} center style={{ pointerEvents: 'none' }}>
            <div className="whitespace-nowrap rounded bg-slate-950/85 px-2 py-0.5 text-[11px] text-slate-200">
              <MathFormula latex={`n_1 = ${params.n1.toFixed(2)}`} />
            </div>
          </Html>
          <Html position={[-1.25, subTopY + filmVisualThickness / 2, 0]} center style={{ pointerEvents: 'none' }}>
            <div className="whitespace-nowrap rounded bg-slate-950/85 px-2 py-0.5 text-[11px] text-amber-300">
              <MathFormula latex={`n_2 = ${params.n2.toFixed(2)}`} />
            </div>
          </Html>
          <Html position={[-1.25, 0.42, 0]} center style={{ pointerEvents: 'none' }}>
            <div className="whitespace-nowrap rounded bg-slate-950/85 px-2 py-0.5 text-[11px] text-sky-300">
              <MathFormula latex={`n_3 = ${params.n3.toFixed(2)}`} />
            </div>
          </Html>
          <Html position={[hitTop[0] - 0.25, hitTop[1] + 0.2, 0]} center style={{ pointerEvents: 'none' }}>
            <div
              className={`whitespace-nowrap rounded bg-slate-950/85 px-1.5 py-0.5 text-[10px] ${
                derived.flipTop ? 'text-rose-300' : 'text-emerald-300'
              }`}
            >
              {derived.flipTop ? 'π phase flip' : '0 flip'}
            </div>
          </Html>
          <Html position={[hitBot[0] + 0.35, hitBot[1] - 0.18, 0]} center style={{ pointerEvents: 'none' }}>
            <div
              className={`whitespace-nowrap rounded bg-slate-950/85 px-1.5 py-0.5 text-[10px] ${
                derived.flipBottom ? 'text-rose-300' : 'text-emerald-300'
              }`}
            >
              {derived.flipBottom ? 'π phase flip' : '0 flip'}
            </div>
          </Html>
        </>
      )}
    </group>
  );
}
