import { useMemo } from 'react';
import { Line } from '@react-three/drei';
import type {
  FlywheelDerived,
  FlywheelParams,
  FlywheelState,
} from '../../physics/unit5/flywheelKinematics';
import { getBrushedMetalTextures } from '../../materials/proceduralPbr';
import { VectorArrow3D } from '../VectorArrow3D';

interface FlywheelSceneProps {
  params: FlywheelParams;
  state: FlywheelState;
  derived: FlywheelDerived;
  showVectors: boolean;
  showVectorLabels: boolean;
}

const HUB_Y = 2.05;

export function FlywheelScene({
  params,
  state,
  derived,
  showVectors,
  showVectorLabels,
}: FlywheelSceneProps) {
  const metal = useMemo(() => getBrushedMetalTextures('#94A3B8', 2, 2), []);
  const brass = useMemo(() => getBrushedMetalTextures('#D4A359', 2, 2), []);

  const R = params.radius;
  const rProbe = Math.min(params.probeRadius, R);

  // Exact world coordinates of the rotating probe sensor
  const cosT = Math.cos(state.theta);
  const sinT = Math.sin(state.theta);
  const probeX = rProbe * cosT;
  const probeY = HUB_Y + rProbe * sinT;
  const probeZ = 0.14;

  // Unit tangent (CCW positive) and inward radial vectors
  const tx = -sinT;
  const ty = cosT;
  const inX = -cosT;
  const inY = -sinT;

  const probeOrbitPoints = useMemo(() => {
    const pts: [number, number, number][] = [];
    for (let i = 0; i <= 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      pts.push([rProbe * Math.cos(a), HUB_Y + rProbe * Math.sin(a), probeZ - 0.01]);
    }
    return pts;
  }, [rProbe]);

  return (
    <group key="flywheel-kinematics">
      {/* Heavy Cast-Iron Pedestal Base */}
      <mesh position={[0, 0.09, -0.32]} receiveShadow castShadow>
        <boxGeometry args={[2.1, 0.18, 1.05]} />
        <meshStandardMaterial color="#1E293B" roughness={0.62} metalness={0.55} />
      </mesh>
      {/* Rear Stanchion Column */}
      <mesh position={[0, HUB_Y / 2 + 0.08, -0.42]} castShadow receiveShadow>
        <boxGeometry args={[0.36, HUB_Y, 0.32]} />
        <meshStandardMaterial map={metal.map} roughness={0.42} metalness={0.72} />
      </mesh>
      {/* Bearing Housing & Axle */}
      <mesh position={[0, HUB_Y, -0.18]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.22, 0.52, 28]} />
        <meshStandardMaterial color="#334155" roughness={0.35} metalness={0.82} />
      </mesh>
      <mesh position={[0, HUB_Y, 0.06]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.07, 0.42, 20]} />
        <meshStandardMaterial color="#E2E8F0" roughness={0.22} metalness={0.9} />
      </mesh>

      {/* Fixed Angular Reference Axis (+x, 0 rad) */}
      <Line
        points={[
          [0, HUB_Y, 0.15],
          [R + 0.28, HUB_Y, 0.15],
        ]}
        color="#64748B"
        lineWidth={1.3}
        dashed
        dashSize={0.08}
        gapSize={0.06}
      />

      {/* Probe Circular Path Ring */}
      <Line
        points={probeOrbitPoints}
        color="#38BDF8"
        lineWidth={1.2}
        transparent
        opacity={0.42}
        dashed
        dashSize={0.09}
        gapSize={0.07}
      />

      {/* Rotating Flywheel Assembly — Outer Z-Axle Spin Group */}
      <group position={[0, HUB_Y, 0]} rotation={[0, 0, state.theta]}>
        {/* Outer Precision Rim */}
        <mesh castShadow receiveShadow>
          <torusGeometry args={[R - 0.06, 0.075, 18, 64]} />
          <meshStandardMaterial map={brass.map} roughness={0.3} metalness={0.85} />
        </mesh>

        {/* Inner Machined Backing Web */}
        <mesh rotation={[Math.PI / 2, 0, 0]} receiveShadow>
          <cylinderGeometry args={[R - 0.1, R - 0.1, 0.06, 48]} />
          <meshStandardMaterial color="#1E293B" roughness={0.5} metalness={0.65} />
        </mesh>

        {/* Central Hub */}
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.18, 0.18, 0.16, 24]} />
          <meshStandardMaterial map={metal.map} roughness={0.32} metalness={0.8} />
        </mesh>

        {/* 6 Precision Radial Spokes (index 0 highlighted as 0-radian reference bar) */}
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <mesh key={i} rotation={[0, 0, (i * Math.PI) / 3]} position={[0, 0, 0.04]} castShadow>
            <boxGeometry args={[R * 1.85, i === 0 ? 0.075 : 0.05, 0.05]} />
            <meshStandardMaterial
              color={i === 0 ? '#38BDF8' : '#64748B'}
              roughness={0.35}
              metalness={0.75}
            />
          </mesh>
        ))}

        {/* Radial Mounting Rail for Sensor Probe along +x local axis */}
        <mesh position={[R * 0.5, 0, 0.09]}>
          <boxGeometry args={[R, 0.045, 0.03]} />
          <meshStandardMaterial color="#0EA5E9" roughness={0.3} metalness={0.6} />
        </mesh>

        {/* Movable Optical Sensor Probe at local (rProbe, 0, probeZ) */}
        <mesh position={[rProbe, 0, probeZ]} castShadow>
          <sphereGeometry args={[0.09, 20, 20]} />
          <meshStandardMaterial
            color="#38BDF8"
            emissive="#0284C7"
            emissiveIntensity={0.45}
            roughness={0.22}
            metalness={0.35}
          />
        </mesh>
      </group>

      {/* Schematic Vectors Anchored Strictly at Probe Center */}
      <VectorArrow3D
        origin={[probeX, probeY, probeZ]}
        vector={[derived.vTangential * tx, derived.vTangential * ty, 0]}
        scale={0.14}
        minLength={0.32}
        maxLength={2.1}
        color="#22D3EE"
        labelLatex={`\\vec{v}_T = ${derived.vTangential.toFixed(2)}\\text{ m/s}`}
        visible={showVectors && Math.abs(derived.vTangential) > 0.05}
        showLabel={showVectorLabels}
      />

      <VectorArrow3D
        origin={[probeX, probeY, probeZ]}
        vector={[derived.aTangential * tx, derived.aTangential * ty, 0]}
        scale={0.18}
        minLength={0.32}
        maxLength={1.8}
        color="#FACC15"
        labelLatex={`\\vec{a}_T = ${derived.aTangential.toFixed(2)}\\text{ m/s}^2`}
        labelOffset={[0.12, 0.16, 0]}
        visible={showVectors && Math.abs(derived.aTangential) > 0.05}
        showLabel={showVectorLabels}
      />

      <VectorArrow3D
        origin={[probeX, probeY, probeZ]}
        vector={[derived.aCentripetal * inX, derived.aCentripetal * inY, 0]}
        scale={0.07}
        minLength={0.32}
        maxLength={Math.max(0.45, rProbe - 0.12)}
        color="#FB7185"
        labelLatex={`\\vec{a}_c = ${derived.aCentripetal.toFixed(2)}\\text{ m/s}^2`}
        labelOffset={[0, -0.16, 0]}
        visible={showVectors && derived.aCentripetal > 0.05}
        showLabel={showVectorLabels}
      />
    </group>
  );
}
