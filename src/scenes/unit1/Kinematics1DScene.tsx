import { useMemo } from 'react';
import { Html } from '@react-three/drei';
import {
  CART_TRACK_MAX,
  CART_TRACK_MIN,
  type Kinematics1DDerived,
  type Kinematics1DParams,
  type Kinematics1DState,
} from '../../physics/unit1/kinematics1D';
import { getBrushedMetalTextures, getOakWoodTextures } from '../../materials/proceduralPbr';
import { VectorArrow3D } from '../VectorArrow3D';
import { MathFormula } from '../../components/MathFormula';

interface Kinematics1DSceneProps {
  params: Kinematics1DParams;
  state: Kinematics1DState;
  derived: Kinematics1DDerived;
  showVectors: boolean;
  showVectorLabels: boolean;
}

export function Kinematics1DScene({
  params,
  state,
  derived,
  showVectors,
  showVectorLabels,
}: Kinematics1DSceneProps) {
  const metalTex = useMemo(() => getBrushedMetalTextures('#CBD5E1', 4, 1), []);
  const oakTex = useMemo(() => getOakWoodTextures(3, 1), []);

  if (params.mode === 'free-fall') {
    const ballR = 0.22 + Math.cbrt(params.mass) * 0.04;
    const ballY = 0.16 + ballR + Math.max(0, state.pos);
    const towerH = Math.max(10.5, params.x0 + 1.5);
    const markers = [0, 2, 4, 6, 8, 10];

    return (
      <group key="free-fall" position={[1.5, 0, 0]}>
        {/* Heavy Oak Base Pad */}
        <mesh position={[0, 0.08, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.2, 0.16, 1.4]} />
          <meshStandardMaterial map={oakTex.map} roughness={0.6} color="#C89362" />
        </mesh>

        {/* Precision Vertical Drop Tower Spine */}
        <mesh position={[-0.75, towerH / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.16, towerH, 0.24]} />
          <meshStandardMaterial map={metalTex.map} metalness={0.72} roughness={0.3} color="#94A3B8" />
        </mesh>

        {/* Release Cantilever Arm */}
        <mesh position={[-0.35, params.x0 + 0.45, 0]} castShadow>
          <boxGeometry args={[0.85, 0.08, 0.14]} />
          <meshStandardMaterial color="#F59E0B" metalness={0.78} roughness={0.25} />
        </mesh>

        {/* Meter Height Markers */}
        {markers.map((h) => (
          <group key={h} position={[-0.62, h + 0.16, 0.15]}>
            <mesh>
              <boxGeometry args={[0.24, 0.02, 0.04]} />
              <meshStandardMaterial color="#38BDF8" emissive="#0284C7" emissiveIntensity={0.4} />
            </mesh>
            <Html position={[-0.42, 0, 0]} center style={{ pointerEvents: 'none' }}>
              <div className="pointer-events-none select-none rounded bg-slate-950/75 px-1 text-[9px] text-sky-300">
                <MathFormula latex={`${h}\\text{ m}`} />
              </div>
            </Html>
          </group>
        ))}

        {/* Falling Steel Sphere */}
        <mesh position={[0, ballY, 0]} castShadow receiveShadow>
          <sphereGeometry args={[ballR, 32, 32]} />
          <meshStandardMaterial
            map={metalTex.map}
            metalness={0.78}
            roughness={0.2}
            color="#38BDF8"
            emissive="#0369A1"
            emissiveIntensity={0.25}
          />
        </mesh>

        <VectorArrow3D
          origin={[0, ballY, 0]}
          vector={[0, state.vel, 0]}
          scale={0.18}
          color="#22D3EE"
          labelLatex={`v_y = ${state.vel.toFixed(2)}\\text{ m/s}`}
          labelOffset={[0.45, 0, 0]}
          visible={showVectors}
          showLabel={showVectorLabels}
        />
        <VectorArrow3D
          origin={[0, ballY, 0]}
          vector={[0, derived.accel, 0]}
          scale={0.14}
          minLength={0.5}
          color="#FB7185"
          labelLatex={`a_y = ${derived.accel.toFixed(2)}\\text{ m/s}^2`}
          labelOffset={[-0.55, 0, 0]}
          visible={showVectors}
          showLabel={showVectorLabels}
        />
      </group>
    );
  }

  // Horizontal 1D Air Track
  const trackLen = CART_TRACK_MAX - CART_TRACK_MIN + 1.0;
  const trackCenterX = (CART_TRACK_MIN + CART_TRACK_MAX) / 2;
  const cartX = state.pos;
  const cartY = 0.44;
  const ticks = [-4, -2, 0, 2, 4, 6, 8];

  return (
    <group key="cart-track">
      {/* Brushed Aluminum Precision Air Track */}
      <mesh position={[trackCenterX, 0.16, 0]} castShadow receiveShadow>
        <boxGeometry args={[trackLen, 0.18, 0.72]} />
        <meshStandardMaterial map={metalTex.map} metalness={0.68} roughness={0.32} color="#B8C7D9" />
      </mesh>
      {/* Glowing Track Centerline */}
      <mesh position={[trackCenterX, 0.255, 0.36]}>
        <boxGeometry args={[trackLen, 0.025, 0.025]} />
        <meshStandardMaterial color="#38BDF8" emissive="#0284C7" emissiveIntensity={0.45} />
      </mesh>

      {/* Meter Marker Ticks */}
      {ticks.map((m) => (
        <group key={m} position={[m, 0.27, 0.42]}>
          <mesh>
            <boxGeometry args={[0.04, 0.025, 0.1]} />
            <meshStandardMaterial color={m === 0 ? '#34D399' : '#F59E0B'} metalness={0.8} roughness={0.25} />
          </mesh>
          <Html position={[0, 0.1, 0.12]} center style={{ pointerEvents: 'none' }}>
            <div className="pointer-events-none select-none rounded bg-slate-950/75 px-1 text-[9px] text-amber-300">
              <MathFormula latex={`${m}\\text{ m}`} />
            </div>
          </Html>
        </group>
      ))}

      {/* Sonic Motion Sensor Gate at x = 0 */}
      <mesh position={[0, 0.56, -0.52]} castShadow>
        <boxGeometry args={[0.14, 0.85, 0.14]} />
        <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.35} />
      </mesh>

      {/* Gliding Precision Cart */}
      <group position={[cartX, cartY, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.72, 0.28, 0.44]} />
          <meshStandardMaterial
            map={metalTex.map}
            metalness={0.65}
            roughness={0.22}
            color="#38BDF8"
            emissive="#0369A1"
            emissiveIntensity={0.22}
          />
        </mesh>
        {/* Four No-Slip Rolling Brass Wheels (Δθ = -Δx / R around Z-axle) */}
        {[
          [-0.22, -0.14, 0.22],
          [0.22, -0.14, 0.22],
          [-0.22, -0.14, -0.22],
          [0.22, -0.14, -0.22],
        ].map(([wx, wy, wz], idx) => (
          <group key={idx} position={[wx, wy, wz]} rotation={[0, 0, -cartX / 0.07]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.07, 0.07, 0.05, 16]} />
              <meshStandardMaterial color="#F59E0B" metalness={0.8} roughness={0.25} />
            </mesh>
            <mesh>
              <boxGeometry args={[0.11, 0.016, 0.056]} />
              <meshStandardMaterial color="#78350F" metalness={0.7} roughness={0.35} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Scaled 3D Velocity & Acceleration Vectors anchored at Cart CoM */}
      <VectorArrow3D
        origin={[cartX, cartY, 0]}
        vector={[state.vel, 0, 0]}
        scale={0.22}
        color="#22D3EE"
        labelLatex={`\\vec{v}_x = ${state.vel.toFixed(2)}\\text{ m/s}`}
        labelOffset={[0, 0.24, 0]}
        visible={showVectors}
        showLabel={showVectorLabels}
      />
      <VectorArrow3D
        origin={[cartX, cartY, 0]}
        vector={[derived.accel, 0, 0]}
        scale={0.25}
        color="#FB7185"
        labelLatex={`\\vec{a}_x = ${derived.accel.toFixed(2)}\\text{ m/s}^2`}
        labelOffset={[0, -0.24, 0]}
        visible={showVectors}
        showLabel={showVectorLabels}
      />
    </group>
  );
}
