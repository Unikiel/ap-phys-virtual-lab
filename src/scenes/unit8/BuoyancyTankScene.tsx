import { useMemo } from 'react';
import { Line } from '@react-three/drei';
import {
  FLUID_DEPTH,
  FLUID_SURFACE_Y,
  TANK_FLOOR_Y,
  type BuoyancyTankDerived,
  type BuoyancyTankParams,
  type BuoyancyTankState,
} from '../../physics/unit8/buoyancyTank';
import { getBrushedMetalTextures, getOakWoodTextures } from '../../materials/proceduralPbr';
import { VectorArrow3D } from '../VectorArrow3D';

interface BuoyancyTankSceneProps {
  params: BuoyancyTankParams;
  state: BuoyancyTankState;
  derived: BuoyancyTankDerived;
  showVectors: boolean;
  showVectorLabels: boolean;
}

const TANK_W = 2.6;
const TANK_D = 1.65;
const TANK_H = 2.85;
const BLOCK_X = 0.25;
const PROBE_X = -0.82;

function getFluidTint(density: number): string {
  if (density < 900) return '#F59E0B'; // oil
  if (density < 1080) return '#0EA5E9'; // water / seawater
  if (density < 1500) return '#8B5CF6'; // glycerin
  return '#10B981'; // dense brine/heavy fluid
}

export function BuoyancyTankScene({
  params,
  state,
  derived,
  showVectors,
  showVectorLabels,
}: BuoyancyTankSceneProps) {
  const oak = useMemo(() => getOakWoodTextures(2, 2), []);
  const metal = useMemo(() => getBrushedMetalTextures('#64748B', 2, 2), []);

  const side = derived.blockSide;
  const fluidTint = getFluidTint(params.fluidDensity);
  const probeY = FLUID_SURFACE_Y - params.probeDepth;

  const isWood = params.objectDensity < 920;
  const isHeavyMetal = params.objectDensity > 1500;

  // Dynamic vector scaling so both light wood blocks and heavy metal blocks stay cleanly readable
  const forceScale = 1.15 / Math.max(derived.weight, derived.buoyantForce, 400);

  return (
    <group key="buoyancy-tank">
      {/* Steel Tank Base Plinth */}
      <mesh position={[0, TANK_FLOOR_Y / 2, 0]} receiveShadow castShadow>
        <boxGeometry args={[TANK_W + 0.18, TANK_FLOOR_Y, TANK_D + 0.18]} />
        <meshStandardMaterial color="#1E293B" roughness={0.55} metalness={0.62} />
      </mesh>

      {/* 4 Slim Anodized Tank Corner Struts */}
      {[
        [-TANK_W / 2, -TANK_D / 2],
        [TANK_W / 2, -TANK_D / 2],
        [-TANK_W / 2, TANK_D / 2],
        [TANK_W / 2, TANK_D / 2],
      ].map(([cx, cz], idx) => (
        <mesh key={idx} position={[cx, TANK_FLOOR_Y + TANK_H / 2, cz]} castShadow>
          <boxGeometry args={[0.055, TANK_H, 0.055]} />
          <meshStandardMaterial color="#334155" roughness={0.35} metalness={0.8} />
        </mesh>
      ))}

      {/* Top Glass Rim Frame */}
      <Line
        points={[
          [-TANK_W / 2, TANK_FLOOR_Y + TANK_H, -TANK_D / 2],
          [TANK_W / 2, TANK_FLOOR_Y + TANK_H, -TANK_D / 2],
          [TANK_W / 2, TANK_FLOOR_Y + TANK_H, TANK_D / 2],
          [-TANK_W / 2, TANK_FLOOR_Y + TANK_H, TANK_D / 2],
          [-TANK_W / 2, TANK_FLOOR_Y + TANK_H, -TANK_D / 2],
        ]}
        color="#94A3B8"
        lineWidth={1.8}
      />

      {/* Depth Calibration Ticks along Front-Left Wall */}
      {[0, 0.5, 1.0, 1.5, 2.0].map((d) => (
        <Line
          key={d}
          points={[
            [-TANK_W / 2 + 0.04, FLUID_SURFACE_Y - d, TANK_D / 2 + 0.01],
            [-TANK_W / 2 + 0.18, FLUID_SURFACE_Y - d, TANK_D / 2 + 0.01],
          ]}
          color="#CBD5E1"
          lineWidth={1.6}
        />
      ))}

      {/* Hydrostatic Pressure Probe Stainless Stem & Sensor Tip */}
      <mesh
        position={[PROBE_X, (TANK_FLOOR_Y + TANK_H + 0.2 + probeY) / 2, 0]}
        castShadow
      >
        <cylinderGeometry
          args={[0.018, 0.018, Math.max(0.08, TANK_FLOOR_Y + TANK_H + 0.2 - probeY), 16]}
        />
        <meshStandardMaterial color="#E2E8F0" roughness={0.22} metalness={0.88} />
      </mesh>
      <mesh position={[PROBE_X, probeY, 0]} castShadow>
        <cylinderGeometry args={[0.075, 0.075, 0.14, 20]} />
        <meshStandardMaterial
          color="#F59E0B"
          emissive="#D97706"
          emissiveIntensity={0.5}
          roughness={0.28}
          metalness={0.7}
        />
      </mesh>
      {/* Depth Reference Line from Surface to Probe */}
      <Line
        points={[
          [PROBE_X - 0.18, FLUID_SURFACE_Y, 0],
          [PROBE_X - 0.18, probeY, 0],
        ]}
        color="#FACC15"
        lineWidth={1.5}
        dashed
        dashSize={0.06}
        gapSize={0.04}
      />

      {/* Floating / Sinking Test Block */}
      <mesh position={[BLOCK_X, state.y, 0]} castShadow receiveShadow>
        <boxGeometry args={[side, side, side]} />
        {isWood ? (
          <meshStandardMaterial map={oak.map} bumpMap={oak.bumpMap} bumpScale={0.015} roughness={0.68} />
        ) : isHeavyMetal ? (
          <meshStandardMaterial map={metal.map} roughness={0.35} metalness={0.85} color="#94A3B8" />
        ) : (
          <meshStandardMaterial color="#38BDF8" roughness={0.35} metalness={0.35} />
        )}
      </mesh>

      {/* Translucent Fluid Body (rendered with depthWrite=false so submerged block & vectors shine clearly) */}
      <mesh position={[0, TANK_FLOOR_Y + FLUID_DEPTH / 2, 0]}>
        <boxGeometry args={[TANK_W - 0.04, FLUID_DEPTH, TANK_D - 0.04]} />
        <meshPhysicalMaterial
          color={fluidTint}
          transparent
          opacity={0.24}
          roughness={0.12}
          transmission={0.15}
          depthWrite={false}
        />
      </mesh>

      {/* Crisp Waterline Surface Outline */}
      <Line
        points={[
          [-TANK_W / 2 + 0.02, FLUID_SURFACE_Y, -TANK_D / 2 + 0.02],
          [TANK_W / 2 - 0.02, FLUID_SURFACE_Y, -TANK_D / 2 + 0.02],
          [TANK_W / 2 - 0.02, FLUID_SURFACE_Y, TANK_D / 2 - 0.02],
          [-TANK_W / 2 + 0.02, FLUID_SURFACE_Y, TANK_D / 2 - 0.02],
          [-TANK_W / 2 + 0.02, FLUID_SURFACE_Y, -TANK_D / 2 + 0.02],
        ]}
        color={fluidTint}
        lineWidth={2.2}
      />

      {/* CoM-Anchored Force Vectors on Block */}
      <VectorArrow3D
        origin={[BLOCK_X, state.y, 0]}
        vector={[0, derived.buoyantForce, 0]}
        scale={forceScale}
        minLength={0.35}
        maxLength={1.6}
        color="#22D3EE"
        labelLatex={`\\vec{F}_b = ${derived.buoyantForce.toFixed(0)}\\text{ N}`}
        labelOffset={[0.48, 0.08, 0]}
        visible={showVectors && derived.buoyantForce > 1}
        showLabel={showVectorLabels}
      />
      <VectorArrow3D
        origin={[BLOCK_X, state.y, 0]}
        vector={[0, -derived.weight, 0]}
        scale={forceScale}
        minLength={0.38}
        maxLength={1.6}
        color="#FB7185"
        labelLatex={`m\\vec{g} = ${derived.weight.toFixed(0)}\\text{ N}`}
        visible={showVectors}
        showLabel={showVectorLabels}
      />
      <VectorArrow3D
        origin={[BLOCK_X, state.y, 0]}
        vector={[0, derived.normalForce, 0]}
        scale={forceScale}
        minLength={0.32}
        maxLength={1.35}
        color="#C084FC"
        labelLatex={`\\vec{F}_n = ${derived.normalForce.toFixed(0)}\\text{ N}`}
        labelOffset={[-0.52, 0.14, 0]}
        visible={showVectors && derived.normalForce > 1}
        showLabel={showVectorLabels}
      />
    </group>
  );
}
