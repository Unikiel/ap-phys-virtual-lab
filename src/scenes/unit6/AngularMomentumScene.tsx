import { useMemo } from 'react';
import { Line } from '@react-three/drei';
import {
  TURNTABLE_DISK_RADIUS,
  type AngularMomentumDerived,
  type AngularMomentumParams,
  type AngularMomentumState,
} from '../../physics/unit6/angularMomentum';
import { getBrushedMetalTextures } from '../../materials/proceduralPbr';
import { VectorArrow3D } from '../VectorArrow3D';

interface AngularMomentumSceneProps {
  params: AngularMomentumParams;
  state: AngularMomentumState;
  derived: AngularMomentumDerived;
  showVectors: boolean;
  showVectorLabels: boolean;
}

const TABLE_Y = 1.2;
const ORBIT_Y = 1.45;

export function AngularMomentumScene({
  params,
  state,
  derived,
  showVectors,
  showVectorLabels,
}: AngularMomentumSceneProps) {
  const metal = useMemo(() => getBrushedMetalTextures('#94A3B8', 3, 3), []);
  const brass = useMemo(() => getBrushedMetalTextures('#D4A359', 2, 2), []);
  const trailPts = useMemo(
    () => state.trail.map(([tx, tz]) => [tx, ORBIT_Y, tz] as [number, number, number]),
    [state.trail],
  );

  if (params.mode === 'turntable') {
    const r = params.sliderRadius;
    const cosT = Math.cos(state.theta);
    const sinT = Math.sin(state.theta);

    // Three.js Y-rotation maps local (+r, 0, 0) -> (r cos(theta), 0, -r sin(theta))
    const m1Pos: [number, number, number] = [r * cosT, TABLE_Y + 0.22, -r * sinT];
    const m2Pos: [number, number, number] = [-r * cosT, TABLE_Y + 0.22, r * sinT];
    // Tangential unit vector for +Y rotation at local (+r, 0, 0) is (-sin(theta), 0, -cos(theta))
    const vT = r * derived.omega;
    const v1Vec: [number, number, number] = [-vT * sinT, 0, -vT * cosT];
    const v2Vec: [number, number, number] = [vT * sinT, 0, vT * cosT];

    return (
      <group key="turntable">
        {/* Pedestal Base & Bearing Column */}
        <mesh position={[0, 0.09, 0]} receiveShadow castShadow>
          <cylinderGeometry args={[0.92, 1.05, 0.18, 36]} />
          <meshStandardMaterial color="#1E293B" roughness={0.6} metalness={0.55} />
        </mesh>
        <mesh position={[0, TABLE_Y / 2, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.16, 0.22, TABLE_Y - 0.12, 28]} />
          <meshStandardMaterial map={metal.map} roughness={0.38} metalness={0.78} />
        </mesh>

        {/* Rotating Turntable Assembly — Outer Y-Axis Spin Group */}
        <group position={[0, TABLE_Y, 0]} rotation={[0, state.theta, 0]}>
          {/* Machined Platter Disk */}
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[TURNTABLE_DISK_RADIUS, TURNTABLE_DISK_RADIUS, 0.12, 56]} />
            <meshStandardMaterial map={metal.map} roughness={0.38} metalness={0.72} />
          </mesh>
          {/* Brass Rim Bezel */}
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[TURNTABLE_DISK_RADIUS, 0.045, 14, 56]} />
            <meshStandardMaterial map={brass.map} roughness={0.3} metalness={0.85} />
          </mesh>
          {/* Radial Guide Rail along local X */}
          <mesh position={[0, 0.08, 0]} castShadow>
            <boxGeometry args={[TURNTABLE_DISK_RADIUS * 1.9, 0.04, 0.16]} />
            <meshStandardMaterial color="#334155" roughness={0.35} metalness={0.8} />
          </mesh>
          {/* Perpendicular Reference Line so rotation speed is immediately readable */}
          <mesh position={[0, 0.066, 0]}>
            <boxGeometry args={[0.04, 0.012, TURNTABLE_DISK_RADIUS * 1.85]} />
            <meshStandardMaterial color="#64748B" />
          </mesh>
          {/* Central Winch Cap */}
          <mesh position={[0, 0.13, 0]} castShadow>
            <cylinderGeometry args={[0.14, 0.16, 0.14, 24]} />
            <meshStandardMaterial map={brass.map} roughness={0.28} metalness={0.86} />
          </mesh>
          {/* Internal Tension Cords connecting Sliding Masses to Center */}
          <mesh position={[0, 0.16, 0]}>
            <boxGeometry args={[r * 2, 0.018, 0.018]} />
            <meshStandardMaterial color="#FACC15" />
          </mesh>

          {/* Twin Symmetric Sliding Masses at -r and +r */}
          <mesh position={[r, 0.22, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.28, 0.24, 0.34]} />
            <meshStandardMaterial color="#38BDF8" roughness={0.32} metalness={0.5} />
          </mesh>
          <mesh position={[-r, 0.22, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.28, 0.24, 0.34]} />
            <meshStandardMaterial color="#38BDF8" roughness={0.32} metalness={0.5} />
          </mesh>
        </group>

        {/* Vectors: Tangential Velocities on Sliders & Axial Angular Momentum L */}
        <VectorArrow3D
          origin={m1Pos}
          vector={v1Vec}
          scale={0.22}
          minLength={0.38}
          maxLength={1.8}
          color="#22D3EE"
          labelLatex={`\\vec{v}_T = ${Math.abs(vT).toFixed(2)}\\text{ m/s}`}
          visible={showVectors && Math.abs(vT) > 0.08}
          showLabel={showVectorLabels}
        />
        <VectorArrow3D
          origin={m2Pos}
          vector={v2Vec}
          scale={0.22}
          minLength={0.38}
          maxLength={1.8}
          color="#22D3EE"
          visible={showVectors && Math.abs(vT) > 0.08}
          showLabel={false}
        />
        <VectorArrow3D
          origin={[0, TABLE_Y + 0.2, 0]}
          vector={[0, state.L, 0]}
          scale={0.075}
          minLength={0.55}
          maxLength={1.95}
          color="#C084FC"
          labelLatex={`\\vec{L} = ${state.L.toFixed(2)}\\text{ kg}\\cdot\\text{m}^2/\\text{s}`}
          visible={showVectors && Math.abs(state.L) > 0.05}
          showLabel={showVectorLabels}
        />
      </group>
    );
  }

  // Mode 2: Elliptical Kepler Satellite Orbit (XZ Plane at y = ORBIT_Y)
  const satPos: [number, number, number] = [state.x, ORBIT_Y, state.z];
  const r = Math.max(0.35, Math.hypot(state.x, state.z));
  const fgVec: [number, number, number] = [
    (-derived.gravityForce * state.x) / r,
    0,
    (-derived.gravityForce * state.z) / r,
  ];

  return (
    <group key="kepler-orbit">
      {/* Subtle Reference Pedestal Ring on Floor */}
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[params.orbitR0 - 0.03, params.orbitR0 + 0.03, 64]} />
        <meshBasicMaterial color="#38BDF8" transparent opacity={0.18} />
      </mesh>

      {/* Central Star */}
      <mesh position={[0, ORBIT_Y, 0]} castShadow>
        <sphereGeometry args={[0.38, 32, 32]} />
        <meshStandardMaterial
          color="#F59E0B"
          emissive="#D97706"
          emissiveIntensity={0.75}
          roughness={0.25}
        />
      </mesh>

      {/* Live Orbit Curve */}
      {trailPts.length >= 2 && (
        <Line points={trailPts} color="#38BDF8" lineWidth={2} transparent opacity={0.72} />
      )}

      {/* Radial Position Vector Line r (shows lever arm = 0 -> zero torque) */}
      <Line
        points={[
          [0, ORBIT_Y, 0],
          satPos,
        ]}
        color="#94A3B8"
        lineWidth={1.3}
        dashed
        dashSize={0.1}
        gapSize={0.07}
      />

      {/* Orbiting Satellite */}
      <mesh position={satPos} castShadow>
        <sphereGeometry args={[0.16, 24, 24]} />
        <meshStandardMaterial
          color="#38BDF8"
          emissive="#0284C7"
          emissiveIntensity={0.35}
          roughness={0.25}
          metalness={0.55}
        />
      </mesh>

      {/* CoM-Anchored Velocity & Central Gravity Vectors */}
      <VectorArrow3D
        origin={satPos}
        vector={[state.vx, 0, state.vz]}
        scale={0.45}
        minLength={0.4}
        maxLength={1.9}
        color="#22D3EE"
        labelLatex={`\\vec{v} = ${derived.speed.toFixed(2)}\\text{ m/s}`}
        visible={showVectors}
        showLabel={showVectorLabels}
      />
      <VectorArrow3D
        origin={satPos}
        vector={fgVec}
        scale={0.22}
        minLength={0.38}
        maxLength={Math.max(0.42, r - 0.48)}
        color="#FB7185"
        labelLatex={`\\vec{F}_g = ${derived.gravityForce.toFixed(2)}\\text{ N}`}
        labelOffset={[0, 0.22, 0]}
        visible={showVectors}
        showLabel={showVectorLabels}
      />
    </group>
  );
}
