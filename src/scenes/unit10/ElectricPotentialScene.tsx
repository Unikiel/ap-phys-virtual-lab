import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { Line } from '@react-three/drei';
import {
  evaluatePotentialAndField,
  type ElectricPotentialDerived,
  type ElectricPotentialParams,
  type ElectricPotentialState,
} from '../../physics/unit10/electricPotential';
import { VectorArrow3D } from '../VectorArrow3D';

interface ElectricPotentialSceneProps {
  params: ElectricPotentialParams;
  state: ElectricPotentialState;
  derived: ElectricPotentialDerived;
  showVectors: boolean;
  showVectorLabels: boolean;
}

const SURFACE_BASE_Y = 1.2;
const V_HEIGHT_SCALE_PER_KV = 0.02;

function clampHeightFromKV(vKV: number): number {
  return Math.max(-1.05, Math.min(1.35, vKV * V_HEIGHT_SCALE_PER_KV));
}

export function ElectricPotentialScene({
  params,
  state,
  derived,
  showVectors,
  showVectorLabels,
}: ElectricPotentialSceneProps) {
  // 48x48 deformable 3D Electric Potential Topography Surface
  const terrainGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(6.4, 5.2, 48, 48);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const c = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const { v } = evaluatePotentialAndField(x, z, params);
      const h = clampHeightFromKV(v * 1e-3);
      pos.setY(i, SURFACE_BASE_Y + h);

      // Smooth thermal/potential color ramp: deep blue (-V) -> teal (0) -> amber/coral (+V)
      const norm = Math.max(-1, Math.min(1, h / 1.15));
      if (norm >= 0) {
        c.setHSL(0.45 - norm * 0.42, 0.82, 0.42 + norm * 0.16);
      } else {
        c.setHSL(0.54 + Math.abs(norm) * 0.12, 0.82, 0.42 - Math.abs(norm) * 0.12);
      }
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, [params.q1MicroC, params.q2MicroC, params.separation]);

  useEffect(() => () => terrainGeo.dispose(), [terrainGeo]);

  const trailPts = useMemo(
    () =>
      state.trail.map(([tx, tz]) => {
        const { v } = evaluatePotentialAndField(tx, tz, params);
        return [tx, SURFACE_BASE_Y + clampHeightFromKV(v * 1e-3) + 0.08, tz] as [
          number,
          number,
          number,
        ];
      }),
    [state.trail, params],
  );

  const halfD = params.separation * 0.5;
  const particleY = SURFACE_BASE_Y + clampHeightFromKV(derived.potentialKV) + 0.13;
  const forceMagN = Math.hypot(derived.fxN, derived.fzN);
  const isPosTest = params.testChargeMicroC >= 0;

  return (
    <group key="potential-topography">
      {/* Deformable 3D Potential Relief Surface */}
      <mesh geometry={terrainGeo} receiveShadow>
        <meshStandardMaterial
          vertexColors
          roughness={0.38}
          metalness={0.22}
          side={THREE.DoubleSide}
          transparent
          opacity={0.86}
        />
      </mesh>
      <mesh geometry={terrainGeo} position={[0, 0.004, 0]}>
        <meshBasicMaterial color="#0F172A" wireframe transparent opacity={0.24} />
      </mesh>

      {/* Zero-Potential Equipotential Reference Plane Frame */}
      <Line
        points={[
          [-3.2, SURFACE_BASE_Y, -2.6],
          [3.2, SURFACE_BASE_Y, -2.6],
          [3.2, SURFACE_BASE_Y, 2.6],
          [-3.2, SURFACE_BASE_Y, 2.6],
          [-3.2, SURFACE_BASE_Y, -2.6],
        ]}
        color="#64748B"
        lineWidth={1.2}
      />

      {/* Source Charge Pole Markers at x = -d/2 and +d/2 */}
      {[
        { x: -halfD, q: params.q1MicroC, key: 's1' },
        { x: halfD, q: params.q2MicroC, key: 's2' },
      ].map((src) => (
        <mesh
          key={src.key}
          position={[src.x, SURFACE_BASE_Y + (src.q >= 0 ? 1.42 : -1.12), 0]}
          castShadow
        >
          <sphereGeometry args={[0.16, 24, 24]} />
          <meshStandardMaterial
            color={src.q >= 0 ? '#FB7185' : '#38BDF8'}
            emissive={src.q >= 0 ? '#E11D48' : '#0284C7'}
            emissiveIntensity={0.6}
          />
        </mesh>
      ))}

      {/* Live Particle Trajectory Curve Along Potential Terrain */}
      {trailPts.length >= 2 && (
        <Line points={trailPts} color="#FACC15" lineWidth={2.4} transparent opacity={0.85} />
      )}

      {/* Test Charge Sphere Rolling Across Potential Landscape */}
      <mesh position={[state.x, particleY, state.z]} castShadow>
        <sphereGeometry args={[0.13, 24, 24]} />
        <meshStandardMaterial
          color={isPosTest ? '#FACC15' : '#C084FC'}
          emissive={isPosTest ? '#CA8A04' : '#9333EA'}
          emissiveIntensity={0.55}
          roughness={0.2}
          metalness={0.45}
        />
      </mesh>

      {/* CoM-Anchored Electrostatic Force & Velocity Vectors */}
      <VectorArrow3D
        origin={[state.x, particleY, state.z]}
        vector={[derived.fxN, 0, derived.fzN]}
        scale={24}
        minLength={0.38}
        maxLength={1.65}
        color="#FACC15"
        labelLatex={`\\vec{F}_E = q_0\\vec{E}`}
        labelOffset={[0, 0.22, 0]}
        visible={showVectors && forceMagN > 1e-4}
        showLabel={showVectorLabels}
      />
      <VectorArrow3D
        origin={[state.x, particleY, state.z]}
        vector={[state.vx, 0, state.vz]}
        scale={0.22}
        minLength={0.35}
        maxLength={1.6}
        color="#22D3EE"
        labelLatex={`\\vec{v} = ${Math.hypot(state.vx, state.vz).toFixed(2)}\\text{ m/s}`}
        labelOffset={[0, -0.22, 0]}
        visible={showVectors && Math.hypot(state.vx, state.vz) > 0.1}
        showLabel={showVectorLabels}
      />
    </group>
  );
}
