import { useMemo } from 'react';
import { Line } from '@react-three/drei';
import type {
  ShmLabDerived,
  ShmLabParams,
  ShmLabState,
} from '../../physics/unit7/shmLab';
import { getBrushedMetalTextures, getOakWoodTextures } from '../../materials/proceduralPbr';
import { HelicalSpring3D } from '../HelicalSpring3D';
import { VectorArrow3D } from '../VectorArrow3D';

interface ShmSceneProps {
  params: ShmLabParams;
  state: ShmLabState;
  derived: ShmLabDerived;
  showVectors: boolean;
  showVectorLabels: boolean;
}

const WALL_X = -2.2;
const BLOCK_Y = 0.52;
const PIVOT_Y = 3.28;

export function ShmScene({
  params,
  state,
  derived,
  showVectors,
  showVectorLabels,
}: ShmSceneProps) {
  const metal = useMemo(() => getBrushedMetalTextures('#CBD5E1', 3, 2), []);
  const brass = useMemo(() => getBrushedMetalTextures('#D4A359', 2, 2), []);
  const oak = useMemo(() => getOakWoodTextures(2, 2), []);
  const blockTex = useMemo(() => getBrushedMetalTextures('#7DD3FC', 1, 1), []);

  const blockHalfW = 0.26;

  const protractorArc = useMemo(() => {
    const pts: [number, number, number][] = [];
    const rArc = 0.65;
    for (let i = -16; i <= 16; i++) {
      const a = (i / 16) * ((80 * Math.PI) / 180);
      pts.push([rArc * Math.sin(a), PIVOT_Y - rArc * Math.cos(a), -0.04]);
    }
    return pts;
  }, []);

  const L = params.length;
  const swingArc = useMemo(() => {
    const pts: [number, number, number][] = [];
    const th0 = (params.theta0Deg * Math.PI) / 180;
    for (let i = -24; i <= 24; i++) {
      const a = (i / 24) * th0;
      pts.push([L * Math.sin(a), PIVOT_Y - L * Math.cos(a), -0.02]);
    }
    return pts;
  }, [L, params.theta0Deg]);

  if (params.mode === 'spring-shm') {
    return (
      <group key="spring-shm">
        {/* Brushed Anodized Linear Air-Track Base */}
        <mesh position={[0.1, 0.14, 0]} receiveShadow castShadow>
          <boxGeometry args={[5.2, 0.28, 0.92]} />
          <meshStandardMaterial
            map={metal.map}
            roughnessMap={metal.roughnessMap}
            roughness={0.32}
            metalness={0.72}
          />
        </mesh>
        {/* Solid Oak Wall Backstop Block (matching Unit 3 Studio Bench) */}
        <mesh position={[WALL_X, 0.62, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.26, 0.96, 0.96]} />
          <meshStandardMaterial
            map={oak.map}
            bumpMap={oak.bumpMap}
            bumpScale={0.012}
            roughness={0.58}
            color="#B87E4E"
          />
        </mesh>
        {/* Equilibrium Marker Line (x = 0) & ±A Markers */}
        <Line
          points={[
            [0, 0.285, -0.45],
            [0, 0.285, 0.45],
          ]}
          color="#34D399"
          lineWidth={2}
        />
        {[-params.amplitude, params.amplitude].map((ax) => (
          <Line
            key={ax}
            points={[
              [ax, 0.285, -0.35],
              [ax, 0.285, 0.35],
            ]}
            color="#FACC15"
            lineWidth={1.4}
            dashed
            dashSize={0.06}
            gapSize={0.04}
          />
        ))}

        {/* Studio-Grade 3D Metallic Helical Coil Spring */}
        <HelicalSpring3D
          startX={WALL_X + 0.13}
          endX={state.x - blockHalfW}
          y={BLOCK_Y}
          radius={0.125}
          tubeRadius={0.024}
          coils={11}
        />

        {/* Machined Oscillating Block */}
        <mesh position={[state.x, BLOCK_Y, 0]} castShadow receiveShadow>
          <boxGeometry args={[blockHalfW * 2, 0.48, 0.48]} />
          <meshStandardMaterial
            map={blockTex.map}
            roughnessMap={blockTex.roughnessMap}
            color="#38BDF8"
            emissive="#0369A1"
            emissiveIntensity={0.2}
            roughness={0.24}
            metalness={0.62}
          />
        </mesh>

        {/* CoM-Anchored Force & Velocity Vectors */}
        <VectorArrow3D
          origin={[state.x, BLOCK_Y, 0]}
          vector={[derived.restoringForce, 0, 0]}
          scale={0.025}
          minLength={0.35}
          maxLength={1.8}
          color="#34D399"
          labelLatex={`\\vec{F}_s = ${derived.restoringForce.toFixed(1)}\\text{ N}`}
          labelOffset={[0, 0.26, 0]}
          visible={showVectors && Math.abs(derived.restoringForce) > 0.3}
          showLabel={showVectorLabels}
        />
        <VectorArrow3D
          origin={[state.x, BLOCK_Y, 0]}
          vector={[state.v, 0, 0]}
          scale={0.28}
          minLength={0.35}
          maxLength={1.75}
          color="#22D3EE"
          labelLatex={`\\vec{v} = ${state.v.toFixed(2)}\\text{ m/s}`}
          labelOffset={[0, -0.26, 0]}
          visible={showVectors && Math.abs(state.v) > 0.06}
          showLabel={showVectorLabels}
        />
      </group>
    );
  }

  // Mode 2: Exact Nonlinear Simple Pendulum
  const sinT = Math.sin(state.theta);
  const cosT = Math.cos(state.theta);
  const bx = L * sinT;
  const by = PIVOT_Y - L * cosT;
  const vTan = L * state.omega;
  const tx = cosT;
  const ty = sinT;
  const tension = params.mass * params.gravity * cosT + params.mass * L * state.omega * state.omega;
  const bobRadius = 0.14 + Math.min(params.mass * 0.015, 0.09);

  return (
    <group key="pendulum-shm">
      {/* Steel A-Frame Lab Stand */}
      <mesh position={[0, 0.08, -0.35]} receiveShadow castShadow>
        <boxGeometry args={[2.2, 0.16, 1.05]} />
        <meshStandardMaterial color="#1E293B" roughness={0.6} metalness={0.55} />
      </mesh>
      <mesh position={[0, PIVOT_Y / 2 + 0.08, -0.42]} castShadow receiveShadow>
        <boxGeometry args={[0.24, PIVOT_Y + 0.16, 0.24]} />
        <meshStandardMaterial map={metal.map} roughness={0.35} metalness={0.78} />
      </mesh>
      <mesh position={[0, PIVOT_Y, -0.18]} castShadow>
        <boxGeometry args={[0.22, 0.18, 0.56]} />
        <meshStandardMaterial map={metal.map} roughness={0.35} metalness={0.78} />
      </mesh>
      {/* Brass Pivot Axle */}
      <mesh position={[0, PIVOT_Y, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.065, 0.065, 0.34, 24]} />
        <meshStandardMaterial map={brass.map} roughness={0.26} metalness={0.86} />
      </mesh>

      {/* Plumb Line & Protractor / Swing Arcs (geometric reference guides) */}
      <Line
        points={[
          [0, PIVOT_Y, -0.04],
          [0, PIVOT_Y - L - 0.18, -0.04],
        ]}
        color="#64748B"
        lineWidth={1.2}
        dashed
        dashSize={0.07}
        gapSize={0.05}
      />
      <Line points={protractorArc} color="#94A3B8" lineWidth={1.4} transparent opacity={0.65} />
      <Line
        points={swingArc}
        color="#38BDF8"
        lineWidth={1.3}
        transparent
        opacity={0.45}
        dashed
        dashSize={0.08}
        gapSize={0.06}
      />

      {/* True 3D Machined Steel Pendulum Rod & Brass Spherical Bob */}
      <group position={[0, PIVOT_Y, 0]} rotation={[0, 0, state.theta]}>
        <mesh position={[0, -L / 2, 0]} castShadow>
          <cylinderGeometry args={[0.018, 0.018, L, 16]} />
          <meshStandardMaterial color="#E2E8F0" roughness={0.22} metalness={0.88} />
        </mesh>
        <mesh position={[0, -L, 0]} castShadow receiveShadow>
          <sphereGeometry args={[bobRadius, 32, 32]} />
          <meshStandardMaterial map={brass.map} roughness={0.24} metalness={0.86} />
        </mesh>
      </group>

      {/* Complete FBD & Velocity Vectors on Bob CoM */}
      <VectorArrow3D
        origin={[bx, by, 0]}
        vector={[0, -params.mass * params.gravity, 0]}
        scale={0.032}
        minLength={0.4}
        maxLength={1.35}
        color="#FB7185"
        labelLatex={`m\\vec{g} = ${(params.mass * params.gravity).toFixed(1)}\\text{ N}`}
        visible={showVectors}
        showLabel={showVectorLabels}
      />
      <VectorArrow3D
        origin={[bx, by, 0]}
        vector={[-tension * sinT, tension * cosT, 0]}
        scale={0.032}
        minLength={0.4}
        maxLength={1.4}
        color="#FACC15"
        labelLatex={`\\vec{T} = ${tension.toFixed(1)}\\text{ N}`}
        labelOffset={[0.2, 0.12, 0]}
        visible={showVectors}
        showLabel={showVectorLabels}
      />
      <VectorArrow3D
        origin={[bx, by, 0]}
        vector={[vTan * tx, vTan * ty, 0]}
        scale={0.28}
        minLength={0.35}
        maxLength={1.65}
        color="#22D3EE"
        labelLatex={`\\vec{v} = ${Math.abs(vTan).toFixed(2)}\\text{ m/s}`}
        visible={showVectors && Math.abs(vTan) > 0.08}
        showLabel={showVectorLabels}
      />
    </group>
  );
}
