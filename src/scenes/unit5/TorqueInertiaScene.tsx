import { useMemo } from 'react';
import { Line } from '@react-three/drei';
import {
  BEAM_LENGTH,
  type TorqueInertiaDerived,
  type TorqueInertiaParams,
  type TorqueInertiaState,
} from '../../physics/unit5/torqueInertia';
import { getBrushedMetalTextures, getOakWoodTextures } from '../../materials/proceduralPbr';
import { VectorArrow3D } from '../VectorArrow3D';

interface TorqueInertiaSceneProps {
  params: TorqueInertiaParams;
  state: TorqueInertiaState;
  derived: TorqueInertiaDerived;
  showVectors: boolean;
  showVectorLabels: boolean;
}

const PIVOT_Y = 1.75;
const AXLE_Y = 3.25;

export function TorqueInertiaScene({
  params,
  state,
  derived,
  showVectors,
  showVectorLabels,
}: TorqueInertiaSceneProps) {
  const metal = useMemo(() => getBrushedMetalTextures('#94A3B8', 2, 2), []);
  const brass = useMemo(() => getBrushedMetalTextures('#D4A359', 2, 2), []);
  const oak = useMemo(() => getOakWoodTextures(4, 1), []);

  if (params.mode === 'beam-balance') {
    const cosT = Math.cos(state.theta);
    const sinT = Math.sin(state.theta);

    // Exact world hinge points on the beam
    const lx = -params.r1 * cosT;
    const ly = PIVOT_Y - params.r1 * sinT;
    const rx = params.r2 * cosT;
    const ry = PIVOT_Y + params.r2 * sinT;

    const hangerLen = 0.42;
    const h1 = 0.24 + Math.min(params.m1 * 0.032, 0.24);
    const h2 = 0.24 + Math.min(params.m2 * 0.032, 0.24);

    const m1CenterY = ly - hangerLen - h1 / 2;
    const m2CenterY = ry - hangerLen - h2 / 2;
    const atStop = Math.abs(state.theta) >= 0.52 - 1e-4 && Math.abs(state.omega) < 1e-4;
    const fnTotal = Math.max(
      0,
      (params.m1 + params.m2 + params.beamMass) * params.gravity +
        (atStop
          ? 0
          : (params.m2 * params.r2 - params.m1 * params.r1) *
            (derived.alpha * cosT - state.omega * state.omega * sinT)),
    );

    return (
      <group key="beam-balance">
        {/* Fulcrum Base & Knife-Edge Support */}
        <mesh position={[0, 0.08, 0]} receiveShadow castShadow>
          <boxGeometry args={[1.6, 0.16, 0.9]} />
          <meshStandardMaterial color="#1E293B" roughness={0.62} metalness={0.55} />
        </mesh>
        <mesh position={[0, (PIVOT_Y - 0.16) / 2 + 0.16, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.12, 0.24, PIVOT_Y - 0.16, 4]} />
          <meshStandardMaterial map={metal.map} roughness={0.4} metalness={0.78} />
        </mesh>
        {/* Brass Pivot Pin */}
        <mesh position={[0, PIVOT_Y, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.075, 0.075, 0.42, 24]} />
          <meshStandardMaterial map={brass.map} roughness={0.28} metalness={0.86} />
        </mesh>

        {/* Horizontal Reference Line & Perpendicular Lever Arms */}
        <Line
          points={[
            [lx, PIVOT_Y, 0.18],
            [rx, PIVOT_Y, 0.18],
          ]}
          color="#64748B"
          lineWidth={1.2}
          dashed
          dashSize={0.07}
          gapSize={0.05}
        />

        {/* Tilting Graduated Balance Beam (outer Z-rotation around pivot) */}
        <group position={[0, PIVOT_Y, 0]} rotation={[0, 0, state.theta]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[BEAM_LENGTH, 0.12, 0.22]} />
            <meshStandardMaterial map={oak.map} bumpMap={oak.bumpMap} bumpScale={0.01} roughness={0.65} />
          </mesh>

          {/* 0.25 m Calibration Ticks */}
          {[-1.75, -1.5, -1.25, -1.0, -0.75, -0.5, -0.25, 0.25, 0.5, 0.75, 1.0, 1.25, 1.5, 1.75].map(
            (tx) => (
              <mesh key={tx} position={[tx, 0.062, 0.06]}>
                <boxGeometry args={[0.016, 0.015, 0.1]} />
                <meshStandardMaterial color={Math.abs(tx % 0.5) < 0.01 ? '#F8FAFC' : '#94A3B8'} />
              </mesh>
            ),
          )}

          {/* Sliding Hanger Collars at -r1 and +r2 */}
          <mesh position={[-params.r1, 0, 0]} castShadow>
            <boxGeometry args={[0.14, 0.18, 0.28]} />
            <meshStandardMaterial color="#38BDF8" roughness={0.3} metalness={0.75} />
          </mesh>
          <mesh position={[params.r2, 0, 0]} castShadow>
            <boxGeometry args={[0.14, 0.18, 0.28]} />
            <meshStandardMaterial color="#FB923C" roughness={0.3} metalness={0.75} />
          </mesh>
        </group>

        {/* Left Hanging Mass (3D steel rod hanging strictly plumb) */}
        <mesh position={[lx, ly - hangerLen / 2, 0]} castShadow>
          <cylinderGeometry args={[0.016, 0.016, hangerLen, 14]} />
          <meshStandardMaterial color="#E2E8F0" roughness={0.24} metalness={0.86} />
        </mesh>
        <mesh position={[lx, m1CenterY, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.34, h1, 0.34]} />
          <meshStandardMaterial color="#38BDF8" roughness={0.28} metalness={0.55} />
        </mesh>

        {/* Right Hanging Mass */}
        <mesh position={[rx, ry - hangerLen / 2, 0]} castShadow>
          <cylinderGeometry args={[0.016, 0.016, hangerLen, 14]} />
          <meshStandardMaterial color="#E2E8F0" roughness={0.24} metalness={0.86} />
        </mesh>
        <mesh position={[rx, m2CenterY, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.34, h2, 0.34]} />
          <meshStandardMaterial color="#FB923C" roughness={0.28} metalness={0.55} />
        </mesh>

        {/* CoM-Anchored Force Vectors */}
        <VectorArrow3D
          origin={[lx, m1CenterY, 0]}
          vector={[0, -params.m1 * params.gravity, 0]}
          scale={0.024}
          minLength={0.4}
          maxLength={1.4}
          color="#FB7185"
          labelLatex={`m_1\\vec{g} = ${(params.m1 * params.gravity).toFixed(1)}\\text{ N}`}
          visible={showVectors}
          showLabel={showVectorLabels}
        />
        <VectorArrow3D
          origin={[rx, m2CenterY, 0]}
          vector={[0, -params.m2 * params.gravity, 0]}
          scale={0.024}
          minLength={0.4}
          maxLength={1.4}
          color="#FB7185"
          labelLatex={`m_2\\vec{g} = ${(params.m2 * params.gravity).toFixed(1)}\\text{ N}`}
          visible={showVectors}
          showLabel={showVectorLabels}
        />
        <VectorArrow3D
          origin={[0, PIVOT_Y, 0]}
          vector={[0, fnTotal, 0]}
          scale={0.015}
          minLength={0.45}
          maxLength={1.35}
          color="#C084FC"
          labelLatex={`\\vec{F}_N = ${fnTotal.toFixed(1)}\\text{ N}`}
          visible={showVectors}
          showLabel={showVectorLabels}
        />
      </group>
    );
  }

  // Mode 2: Massive Pulley (Solid Disk vs. Hollow Hoop)
  const R = params.pulleyRadius;
  const blockH = 0.34 + Math.min(params.m1 * 0.025, 0.18);
  const blockY = AXLE_Y - 0.58 - state.dropS;
  const blockTopY = blockY + blockH / 2;

  return (
    <group key="massive-pulley">
      {/* Steel Gantry Support Frame */}
      <mesh position={[-0.75, 0.08, 0]} receiveShadow castShadow>
        <boxGeometry args={[2.3, 0.16, 1.0]} />
        <meshStandardMaterial color="#1E293B" roughness={0.62} metalness={0.55} />
      </mesh>
      <mesh position={[-1.45, AXLE_Y / 2 + 0.08, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.18, AXLE_Y + 0.16, 0.24]} />
        <meshStandardMaterial map={metal.map} roughness={0.4} metalness={0.78} />
      </mesh>
      <mesh position={[-0.72, AXLE_Y, -0.26]} castShadow receiveShadow>
        <boxGeometry args={[1.64, 0.18, 0.18]} />
        <meshStandardMaterial map={metal.map} roughness={0.4} metalness={0.78} />
      </mesh>
      {/* Axle Shaft */}
      <mesh position={[0, AXLE_Y, -0.06]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.055, 0.055, 0.54, 20]} />
        <meshStandardMaterial color="#E2E8F0" roughness={0.22} metalness={0.9} />
      </mesh>

      {/* Massive Pulley — Outer Z-Axle Spin Group */}
      <group position={[0, AXLE_Y, 0]} rotation={[0, 0, state.theta]}>
        {params.pulleyShape === 'solid-disk' ? (
          <group key="disk-geom">
            <mesh rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[R, R, 0.16, 40]} />
              <meshStandardMaterial map={brass.map} roughness={0.32} metalness={0.82} />
            </mesh>
            {/* High-contrast radial spokes painted on disk face so rotation is unmistakably clear */}
            {[0, 1, 2].map((i) => (
              <mesh key={i} rotation={[0, 0, (i * Math.PI) / 3]} position={[0, 0, 0.085]}>
                <boxGeometry args={[R * 1.82, 0.032, 0.01]} />
                <meshStandardMaterial color={i === 0 ? '#38BDF8' : '#1E293B'} />
              </mesh>
            ))}
          </group>
        ) : (
          <group key="hoop-geom">
            <mesh castShadow receiveShadow>
              <torusGeometry args={[R - 0.045, 0.065, 18, 48]} />
              <meshStandardMaterial map={brass.map} roughness={0.3} metalness={0.85} />
            </mesh>
            {/* Thin negligible-mass spokes connecting hub to rim */}
            {[0, 1, 2, 3].map((i) => (
              <mesh key={i} rotation={[0, 0, (i * Math.PI) / 4]}>
                <boxGeometry args={[R * 1.85, 0.022, 0.022]} />
                <meshStandardMaterial color={i === 0 ? '#38BDF8' : '#94A3B8'} metalness={0.8} roughness={0.3} />
              </mesh>
            ))}
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.09, 0.09, 0.14, 20]} />
              <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
            </mesh>
          </group>
        )}
      </group>

      {/* True 3D Tangent Cable from Right Rim (x = +R) Straight Down to Hanging Block */}
      <mesh position={[R, (AXLE_Y + blockTopY) / 2, 0]} castShadow>
        <cylinderGeometry args={[0.016, 0.016, Math.max(0.05, AXLE_Y - blockTopY), 14]} />
        <meshStandardMaterial color="#F1F5F9" roughness={0.28} metalness={0.65} />
      </mesh>

      {/* Hanging Mass m1 */}
      <mesh position={[R, blockY, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.38, blockH, 0.38]} />
        <meshStandardMaterial color="#38BDF8" roughness={0.35} metalness={0.45} />
      </mesh>

      {/* Complete FBD Vectors: Tension & Weight on m1, plus Rim Tension on Pulley */}
      <VectorArrow3D
        origin={[R, blockY, 0]}
        vector={[0, derived.tension, 0]}
        scale={0.03}
        minLength={0.38}
        maxLength={1.35}
        color="#FACC15"
        labelLatex={`\\vec{T} = ${derived.tension.toFixed(1)}\\text{ N}`}
        labelOffset={[0.45, 0, 0]}
        visible={showVectors}
        showLabel={showVectorLabels}
      />
      <VectorArrow3D
        origin={[R, blockY, 0]}
        vector={[0, -params.m1 * params.gravity, 0]}
        scale={0.03}
        minLength={0.42}
        maxLength={1.5}
        color="#FB7185"
        labelLatex={`m\\vec{g} = ${(params.m1 * params.gravity).toFixed(1)}\\text{ N}`}
        visible={showVectors}
        showLabel={showVectorLabels}
      />
      <VectorArrow3D
        origin={[R, AXLE_Y, 0.06]}
        vector={[0, -derived.tension, 0]}
        scale={0.028}
        minLength={0.36}
        maxLength={1.1}
        color="#34D399"
        labelLatex={
          params.dampingEnabled
            ? `\\tau_{\\text{cable}} = RT = ${derived.tau1.toFixed(2)}\\text{ N}\\cdot\\text{m}`
            : `\\sum\\tau = RT = ${derived.tau1.toFixed(2)}\\text{ N}\\cdot\\text{m}`
        }
        labelOffset={[0.68, -0.05, 0]}
        visible={showVectors}
        showLabel={showVectorLabels}
      />
    </group>
  );
}
