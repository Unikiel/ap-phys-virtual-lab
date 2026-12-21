import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { Line } from '@react-three/drei';
import {
  evaluateFraunhoferIntensity,
  type DoubleSlitDerived,
  type DoubleSlitParams,
} from '../../physics/unit14/doubleSlit';

interface DoubleSlitSceneProps {
  params: DoubleSlitParams;
  derived: DoubleSlitDerived;
  wavePhase: number;
}

function makeWaveletArcPoints(
  slitX: number,
  y: number,
  slitZ: number,
  r: number,
  segs = 44,
): [number, number, number][] {
  const pts: [number, number, number][] = [];
  for (let i = 0; i <= segs; i++) {
    const a = -Math.PI / 2 + (i / segs) * Math.PI;
    pts.push([slitX + Math.cos(a) * r, y, slitZ + Math.sin(a) * r]);
  }
  return pts;
}

export function DoubleSlitScene({
  params,
  derived,
  wavePhase,
}: DoubleSlitSceneProps) {
  const beamY = 1.25;
  const slitX = -1.0;
  const screenX = 1.85;
  const screenW = 3.2;

  // Seamless vertex-colored Fraunhofer interference fringe screen
  const screenGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(screenW, 1.35, 180, 1);
    const pos = geo.attributes.position;
    const baseCol = new THREE.Color(derived.spectralHex);
    const darkBg = new THREE.Color('#090D16');
    const colors = new Float32Array(pos.count * 3);
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const uX = pos.getX(i);
      const yMm = (uX / (screenW / 2)) * 120;
      const intensity = evaluateFraunhoferIntensity(yMm, params);
      const vis = Math.pow(intensity, 0.72);
      tmp.copy(darkBg).lerp(baseCol, vis);
      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  }, [params, derived.spectralHex]);

  // Crisp unlit <Line> Fraunhofer intensity curve above projection screen (no 3D tube!)
  const intensityCurvePts = useMemo(() => {
    const pts: [number, number, number][] = [];
    const steps = 160;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const z = -screenW / 2 + u * screenW;
      const yMm = (z / (screenW / 2)) * 120;
      const intensity = evaluateFraunhoferIntensity(yMm, params);
      pts.push([screenX - 0.04, beamY + 0.72 + intensity * 0.74, z]);
    }
    return pts;
  }, [params]);

  useEffect(() => {
    return () => {
      screenGeo.dispose();
    };
  }, [screenGeo]);

  const slitHalfGap =
    params.apertureType === 'double-slit' ? 0.12 + (params.slitSepUm / 80) * 0.24 : 0;
  const slitVisualW = 0.04 + (params.slitWidthUm / 18) * 0.08;
  const wavelets = [0, 0.25, 0.5, 0.75].map((off) => ((wavePhase + off) % 1) * (screenX - slitX));

  return (
    <group key={`slit-${params.apertureType}`}>
      {/* Optical Table Base */}
      <mesh position={[0, 0.08, 0]} receiveShadow castShadow>
        <boxGeometry args={[6.2, 0.16, 3.8]} />
        <meshStandardMaterial color="#1E293B" roughness={0.62} metalness={0.5} />
      </mesh>

      {/* Monochromatic Tunable Laser Source & Pedestal (Left) */}
      <group position={[-2.55, 0, 0]}>
        <mesh position={[0, (beamY + 0.16) / 2, 0]} castShadow>
          <cylinderGeometry args={[0.055, 0.075, beamY - 0.16, 16]} />
          <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.35} />
        </mesh>
        <group position={[0, beamY, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.14, 0.16, 0.65, 24]} />
            <meshStandardMaterial color="#334155" metalness={0.78} roughness={0.24} />
          </mesh>
          <mesh position={[0.34, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.055, 0.055, 0.05, 18]} />
            <meshStandardMaterial
              color={derived.spectralHex}
              emissive={derived.spectralHex}
              emissiveIntensity={1.4}
            />
          </mesh>
        </group>
      </group>

      {/* Crisp Unlit Incident Laser Ray (No 3D Cylinder Pipe!) */}
      <Line
        points={[
          [-2.2, beamY, 0],
          [slitX, beamY, 0],
        ]}
        color={derived.spectralHex}
        lineWidth={3.2}
      />

      {/* Precision Slit Barrier Plate at x = slitX */}
      <group position={[slitX, beamY, 0]}>
        <mesh position={[0, 0, -0.95]} castShadow>
          <boxGeometry args={[0.06, 1.35, 1.1]} />
          <meshStandardMaterial color="#0F172A" metalness={0.65} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0, 0.95]} castShadow>
          <boxGeometry args={[0.06, 1.35, 1.1]} />
          <meshStandardMaterial color="#0F172A" metalness={0.65} roughness={0.4} />
        </mesh>
        {params.apertureType === 'double-slit' && (
          <mesh position={[0, 0, 0]} castShadow>
            <boxGeometry
              args={[0.06, 1.35, Math.max(0.05, slitHalfGap * 2 - slitVisualW)]}
            />
            <meshStandardMaterial color="#0F172A" metalness={0.65} roughness={0.4} />
          </mesh>
        )}
        {(params.apertureType === 'double-slit' ? [-slitHalfGap, slitHalfGap] : [0]).map(
          (sz, idx) => (
            <mesh key={idx} position={[0.032, 0, sz]}>
              <boxGeometry args={[0.012, 0.95, slitVisualW]} />
              <meshBasicMaterial color={derived.spectralHex} />
            </mesh>
          ),
        )}
      </group>

      {/* Crisp Unlit Huygens Optical Wavefront Arcs (No 3D Tori!) */}
      {(params.apertureType === 'double-slit' ? [-slitHalfGap, slitHalfGap] : [0]).map(
        (sz, sIdx) =>
          wavelets.map((r, wIdx) =>
            r > 0.12 ? (
              <Line
                key={`${sIdx}-${wIdx}`}
                points={makeWaveletArcPoints(slitX, beamY, sz, r)}
                color={derived.spectralHex}
                lineWidth={1.8}
                transparent
                opacity={Math.max(0.12, 0.72 * (1 - r / (screenX - slitX)))}
              />
            ) : null,
          ),
      )}

      {/* Far-Field Projection Screen Housing & Seamless Fringe Surface */}
      <group position={[screenX, beamY, 0]}>
        <mesh position={[0.04, 0, 0]} castShadow>
          <boxGeometry args={[0.08, 1.48, screenW + 0.16]} />
          <meshStandardMaterial color="#1E293B" metalness={0.6} roughness={0.4} />
        </mesh>
        <mesh position={[-0.005, 0, 0]} rotation={[0, -Math.PI / 2, 0]} geometry={screenGeo}>
          <meshBasicMaterial vertexColors />
        </mesh>
      </group>

      {/* Crisp Unlit Fraunhofer Intensity Distribution Curve Above Screen */}
      <Line points={intensityCurvePts} color={derived.spectralHex} lineWidth={2.6} />
    </group>
  );
}
