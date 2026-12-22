import { useMemo } from 'react';
import { Line } from '@react-three/drei';
import {
  RAMP_LENGTH,
  RUNOUT_LENGTH,
  type RollingRaceDerived,
  type RollingRaceParams,
  type RollingRaceState,
} from '../../physics/unit6/rollingRace';
import { getBrushedMetalTextures, getOakWoodTextures } from '../../materials/proceduralPbr';
import { VectorArrow3D } from '../VectorArrow3D';

interface RollingRaceSceneProps {
  params: RollingRaceParams;
  state: RollingRaceState;
  derived: RollingRaceDerived;
  showVectors: boolean;
  showVectorLabels: boolean;
}

const X_BASE = 1.4;
const Y_BASE = 0.12;
const LANE_Z = {
  sphere: -0.95,
  cylinder: 0,
  hoop: 0.95,
} as const;

function getBodyWorldPos(s: number, R: number, rad: number): [number, number, boolean] {
  const cosA = Math.cos(rad);
  const sinA = Math.sin(rad);
  const xTop = X_BASE - RAMP_LENGTH * cosA;
  const yTop = Y_BASE + RAMP_LENGTH * sinA;

  if (s <= RAMP_LENGTH) {
    const cx = xTop + s * cosA;
    const cy = yTop - s * sinA;
    return [cx + R * sinA, cy + R * cosA, true];
  }
  const sFlat = s - RAMP_LENGTH;
  const blend = Math.min(1, sFlat / 0.16);
  const bx = X_BASE + (1 - blend) * R * sinA + sFlat;
  const by = Y_BASE + R * ((1 - blend) * cosA + blend);
  return [bx, by, false];
}

export function RollingRaceScene({
  params,
  state,
  derived,
  showVectors,
  showVectorLabels,
}: RollingRaceSceneProps) {
  const oak = useMemo(() => getOakWoodTextures(5, 2), []);
  const metal = useMemo(() => getBrushedMetalTextures('#94A3B8', 3, 2), []);
  const brass = useMemo(() => getBrushedMetalTextures('#D4A359', 2, 2), []);

  const rad = (params.inclineDeg * Math.PI) / 180;
  const cosA = Math.cos(rad);
  const sinA = Math.sin(rad);
  const R = params.radius;

  const xTop = X_BASE - RAMP_LENGTH * cosA;
  const yTop = Y_BASE + RAMP_LENGTH * sinA;
  const rampMidX = (xTop + X_BASE) / 2;
  const rampMidY = (yTop + Y_BASE) / 2;
  const deckThick = 0.12;

  const [sx, sy] = getBodyWorldPos(state.sphere.s, R, rad);
  const [cx, cy] = getBodyWorldPos(state.cylinder.s, R, rad);
  const [hx, hy] = getBodyWorldPos(state.hoop.s, R, rad);

  const posMap = {
    sphere: [sx, sy, LANE_Z.sphere] as [number, number, number],
    cylinder: [cx, cy, LANE_Z.cylinder] as [number, number, number],
    hoop: [hx, hy, LANE_Z.hoop] as [number, number, number],
  };

  const inspectedId = params.inspectedBody;
  const inspectedPos = posMap[inspectedId];
  const inspectedBodyState = state[inspectedId];
  const inspectedOnRamp = inspectedBodyState.s <= RAMP_LENGTH;
  const dirX = inspectedOnRamp ? cosA : 1;
  const dirY = inspectedOnRamp ? -sinA : 0;
  const normX = inspectedOnRamp ? sinA : 0;
  const normY = inspectedOnRamp ? cosA : 1;
  const normalForce = inspectedOnRamp
    ? params.mass * params.gravity * cosA
    : params.mass * params.gravity;

  return (
    <group key="rolling-race">
      {/* Inclined 3-Lane Ramp Deck */}
      <group position={[rampMidX, rampMidY, 0]} rotation={[0, 0, -rad]}>
        <mesh position={[0, -deckThick / 2, 0]} receiveShadow castShadow>
          <boxGeometry args={[RAMP_LENGTH + 0.08, deckThick, 3.05]} />
          <meshStandardMaterial map={oak.map} bumpMap={oak.bumpMap} bumpScale={0.01} roughness={0.68} />
        </mesh>
        {/* Lane Divider Strips */}
        {[-0.475, 0.475].map((lz) => (
          <mesh key={lz} position={[0, 0.008, lz]}>
            <boxGeometry args={[RAMP_LENGTH, 0.016, 0.035]} />
            <meshStandardMaterial color="#38BDF8" roughness={0.4} metalness={0.5} />
          </mesh>
        ))}
      </group>

      {/* Support Columns Under Top End of Ramp */}
      {[-1.25, 1.25].map((pz) => (
        <mesh key={pz} position={[xTop + 0.16, (yTop - deckThick) / 2, pz]} castShadow receiveShadow>
          <boxGeometry args={[0.16, Math.max(0.2, yTop - deckThick), 0.16]} />
          <meshStandardMaterial map={metal.map} roughness={0.42} metalness={0.75} />
        </mesh>
      ))}

      {/* Flat Runout Deck */}
      <mesh position={[X_BASE + RUNOUT_LENGTH / 2, Y_BASE - deckThick / 2, 0]} receiveShadow castShadow>
        <boxGeometry args={[RUNOUT_LENGTH + 0.2, deckThick, 3.05]} />
        <meshStandardMaterial map={metal.map} roughness={0.48} metalness={0.62} />
      </mesh>

      {/* Finish Line Marker at Bottom of Ramp */}
      <Line
        points={[
          [X_BASE, Y_BASE + 0.012, -1.48],
          [X_BASE, Y_BASE + 0.012, 1.48],
        ]}
        color="#34D399"
        lineWidth={2.2}
      />

      {/* Lane 0: Solid Sphere (I = 2/5 MR^2) — Outer Z-Spin Group */}
      <group position={[sx, sy, LANE_Z.sphere]} rotation={[0, 0, derived.sphere.spinAngle]}>
        <mesh castShadow receiveShadow>
          <sphereGeometry args={[R, 32, 32]} />
          <meshStandardMaterial color="#38BDF8" roughness={0.28} metalness={0.55} />
        </mesh>
        {/* High-contrast equatorial stripe rings so rolling rotation is unmistakable */}
        <mesh>
          <torusGeometry args={[R * 0.99, 0.018, 10, 32]} />
          <meshStandardMaterial color="#0F172A" />
        </mesh>
        <mesh rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[R * 0.99, 0.018, 10, 32]} />
          <meshStandardMaterial color="#E2E8F0" />
        </mesh>
      </group>

      {/* Lane 1: Solid Cylinder (I = 1/2 MR^2) — Outer Z-Spin Group */}
      <group position={[cx, cy, LANE_Z.cylinder]} rotation={[0, 0, derived.cylinder.spinAngle]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[R, R, 0.44, 36]} />
          <meshStandardMaterial map={brass.map} roughness={0.32} metalness={0.8} />
        </mesh>
        {/* End-cap spoke stripes */}
        {[0, 1, 2].map((i) => (
          <mesh key={i} rotation={[0, 0, (i * Math.PI) / 3]} position={[0, 0, 0.225]}>
            <boxGeometry args={[R * 1.84, 0.032, 0.01]} />
            <meshStandardMaterial color={i === 0 ? '#FACC15' : '#0F172A'} />
          </mesh>
        ))}
      </group>

      {/* Lane 2: Hollow Hoop (I = MR^2) — Outer Z-Spin Group */}
      <group position={[hx, hy, LANE_Z.hoop]} rotation={[0, 0, derived.hoop.spinAngle]}>
        {/* Outer thin-walled hollow cylinder shell */}
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[R, R, 0.34, 36, 1, true]} />
          <meshStandardMaterial color="#34D399" roughness={0.3} metalness={0.72} side={2} />
        </mesh>
        <mesh position={[0, 0, 0.16]} castShadow>
          <torusGeometry args={[R - 0.025, 0.03, 12, 36]} />
          <meshStandardMaterial color="#10B981" roughness={0.3} metalness={0.75} />
        </mesh>
        <mesh position={[0, 0, -0.16]} castShadow>
          <torusGeometry args={[R - 0.025, 0.03, 12, 36]} />
          <meshStandardMaterial color="#10B981" roughness={0.3} metalness={0.75} />
        </mesh>
        {/* Negligible-mass indicator spokes */}
        {[0, 1].map((i) => (
          <mesh key={i} rotation={[0, 0, (i * Math.PI) / 2]}>
            <boxGeometry args={[R * 1.9, 0.018, 0.018]} />
            <meshStandardMaterial color="#F8FAFC" />
          </mesh>
        ))}
      </group>

      {/* Schematic Vectors on Inspected Rolling Body (strictly CoM-anchored) */}
      <VectorArrow3D
        origin={inspectedPos}
        vector={[inspectedBodyState.v * dirX, inspectedBodyState.v * dirY, 0]}
        scale={0.22}
        minLength={0.35}
        maxLength={1.65}
        color="#22D3EE"
        labelLatex={`\\vec{v} = ${inspectedBodyState.v.toFixed(2)}\\text{ m/s}`}
        visible={showVectors && inspectedBodyState.v > 0.06}
        showLabel={showVectorLabels}
      />
      <VectorArrow3D
        origin={inspectedPos}
        vector={[0, -params.mass * params.gravity, 0]}
        scale={0.035}
        minLength={0.42}
        maxLength={1.35}
        color="#FB7185"
        labelLatex={`m\\vec{g} = ${(params.mass * params.gravity).toFixed(1)}\\text{ N}`}
        visible={showVectors}
        showLabel={showVectorLabels}
      />
      <VectorArrow3D
        origin={inspectedPos}
        vector={[normalForce * normX, normalForce * normY, 0]}
        scale={0.035}
        minLength={0.42}
        maxLength={1.3}
        color="#C084FC"
        labelLatex={`\\vec{F}_n = ${normalForce.toFixed(1)}\\text{ N}`}
        visible={showVectors}
        showLabel={showVectorLabels}
      />
      <VectorArrow3D
        origin={[
          inspectedPos[0] - R * normX,
          inspectedPos[1] - R * normY,
          inspectedPos[2],
        ]}
        vector={[-derived.inspected.staticFriction * dirX, -derived.inspected.staticFriction * dirY, 0]}
        scale={0.08}
        minLength={0.35}
        maxLength={1.15}
        color="#FACC15"
        labelLatex={`\\vec{f}_s = ${Math.abs(derived.inspected.staticFriction).toFixed(1)}\\text{ N}`}
        labelOffset={[-0.15, 0.16, 0]}
        visible={showVectors && Math.abs(derived.inspected.staticFriction) > 0.05}
        showLabel={showVectorLabels}
      />
    </group>
  );
}
