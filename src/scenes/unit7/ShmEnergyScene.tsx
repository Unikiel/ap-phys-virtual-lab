import { useMemo } from 'react';
import { Line } from '@react-three/drei';
import type {
  ShmEnergyDerived,
  ShmEnergyParams,
  ShmEnergyState,
} from '../../physics/unit7/shmEnergy';
import { getBrushedMetalTextures, getOakWoodTextures } from '../../materials/proceduralPbr';
import { HelicalSpring3D } from '../HelicalSpring3D';
import { VectorArrow3D } from '../VectorArrow3D';

interface ShmEnergySceneProps {
  params: ShmEnergyParams;
  state: ShmEnergyState;
  derived: ShmEnergyDerived;
  showVectors: boolean;
  showVectorLabels: boolean;
}

const WALL_X = -2.2;
const BLOCK_Y = 0.5;
const WHEEL_Y = 2.45;

export function ShmEnergyScene({
  params,
  state,
  derived,
  showVectors,
  showVectorLabels,
}: ShmEnergySceneProps) {
  const metal = useMemo(() => getBrushedMetalTextures('#CBD5E1', 3, 2), []);
  const oak = useMemo(() => getOakWoodTextures(2, 2), []);
  const blockTex = useMemo(() => getBrushedMetalTextures('#7DD3FC', 1, 1), []);
  const brass = useMemo(() => getBrushedMetalTextures('#D4A359', 2, 2), []);

  const blockHalfW = 0.25;
  const beadX = derived.phaseRadius * Math.cos(derived.phaseAngle);
  const beadY = WHEEL_Y + derived.phaseRadius * Math.sin(derived.phaseAngle);

  return (
    <group key="shm-phase-energy">
      {/* Lower Horizontal Brushed Air-Track */}
      <mesh position={[0.1, 0.14, 0]} receiveShadow castShadow>
        <boxGeometry args={[5.2, 0.28, 0.9]} />
        <meshStandardMaterial
          map={metal.map}
          roughnessMap={metal.roughnessMap}
          roughness={0.32}
          metalness={0.72}
        />
      </mesh>
      {/* Solid Oak Wall Backstop */}
      <mesh position={[WALL_X, 0.6, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.26, 0.92, 0.94]} />
        <meshStandardMaterial
          map={oak.map}
          bumpMap={oak.bumpMap}
          bumpScale={0.012}
          roughness={0.58}
          color="#B87E4E"
        />
      </mesh>

      {/* Equilibrium x=0 and Equal-Energy ±A/sqrt(2) Track Ticks */}
      <Line
        points={[
          [0, 0.285, -0.44],
          [0, 0.285, 0.44],
        ]}
        color="#34D399"
        lineWidth={2}
      />
      {[-derived.equalEnergyX, derived.equalEnergyX].map((ex) => (
        <Line
          key={ex}
          points={[
            [ex, 0.285, -0.34],
            [ex, 0.285, 0.34],
          ]}
          color="#C084FC"
          lineWidth={1.6}
          dashed
          dashSize={0.05}
          gapSize={0.04}
        />
      ))}

      {/* Studio-Grade 3D Metallic Helical Coil Spring */}
      <HelicalSpring3D
        startX={WALL_X + 0.13}
        endX={state.x - blockHalfW}
        y={BLOCK_Y}
        radius={0.12}
        tubeRadius={0.023}
        coils={11}
      />

      {/* Machined Oscillating Block */}
      <mesh position={[state.x, BLOCK_Y, 0]} castShadow receiveShadow>
        <boxGeometry args={[blockHalfW * 2, 0.44, 0.46]} />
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

      {/* Upper 3D Reference Phase Wheel Assembly */}
      <mesh position={[0, WHEEL_Y, -0.05]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.07, 0.16, 20]} />
        <meshStandardMaterial map={brass.map} roughness={0.3} metalness={0.84} />
      </mesh>
      {/* Translucent 3D Machined Phase Ring of Radius A */}
      <mesh position={[0, WHEEL_Y, 0]}>
        <torusGeometry args={[params.amplitude, 0.022, 16, 64]} />
        <meshStandardMaterial
          color="#38BDF8"
          emissive="#0284C7"
          emissiveIntensity={0.25}
          metalness={0.7}
          roughness={0.25}
        />
      </mesh>
      {/* Crosshair Axes on Phase Wheel */}
      <Line
        points={[
          [-params.amplitude - 0.18, WHEEL_Y, -0.02],
          [params.amplitude + 0.18, WHEEL_Y, -0.02],
        ]}
        color="#475569"
        lineWidth={1.1}
      />
      <Line
        points={[
          [0, WHEEL_Y - params.amplitude - 0.18, -0.02],
          [0, WHEEL_Y + params.amplitude + 0.18, -0.02],
        ]}
        color="#475569"
        lineWidth={1.1}
      />

      {/* True 3D Rotating Brass Phasor Arm + Glowing Phase Bead (outer Z-spin group) */}
      <group position={[0, WHEEL_Y, 0.02]} rotation={[0, 0, derived.phaseAngle]}>
        {derived.phaseRadius > 0.04 && (
          <mesh
            position={[derived.phaseRadius / 2, 0, 0]}
            rotation={[0, 0, Math.PI / 2]}
            castShadow
          >
            <cylinderGeometry args={[0.022, 0.022, derived.phaseRadius, 14]} />
            <meshStandardMaterial map={brass.map} roughness={0.26} metalness={0.86} />
          </mesh>
        )}
        <mesh position={[derived.phaseRadius, 0, 0]} castShadow>
          <sphereGeometry args={[0.095, 24, 24]} />
          <meshStandardMaterial
            color="#FACC15"
            emissive="#D97706"
            emissiveIntensity={0.55}
            roughness={0.22}
            metalness={0.5}
          />
        </mesh>
      </group>

      {/* Exact Vertical Dashed Projection Sightline: Phase Bead -> Block x(t) */}
      <Line
        points={[
          [beadX, beadY, 0.03],
          [state.x, BLOCK_Y + 0.22, 0.03],
        ]}
        color="#38BDF8"
        lineWidth={1.6}
        dashed
        dashSize={0.08}
        gapSize={0.05}
      />

      {/* CoM-Anchored Vectors on Oscillating Block */}
      <VectorArrow3D
        origin={[state.x, BLOCK_Y, 0]}
        vector={[state.v, 0, 0]}
        scale={0.24}
        minLength={0.32}
        maxLength={1.6}
        color="#22D3EE"
        labelLatex={`\\vec{v} = ${state.v.toFixed(2)}\\text{ m/s}`}
        labelOffset={[0, 0.25, 0]}
        visible={showVectors && Math.abs(state.v) > 0.08}
        showLabel={showVectorLabels}
      />
      <VectorArrow3D
        origin={[state.x, BLOCK_Y, 0]}
        vector={[derived.accel, 0, 0]}
        scale={0.06}
        minLength={0.32}
        maxLength={1.55}
        color="#FB7185"
        labelLatex={`\\vec{a} = ${derived.accel.toFixed(1)}\\text{ m/s}^2`}
        labelOffset={[0, -0.26, 0]}
        visible={showVectors && Math.abs(derived.accel) > 0.25}
        showLabel={showVectorLabels}
      />
    </group>
  );
}
