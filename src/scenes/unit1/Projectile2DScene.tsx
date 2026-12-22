import { useMemo } from 'react';
import * as THREE from 'three';
import { Html } from '@react-three/drei';
import {
  type Projectile2DDerived,
  type Projectile2DParams,
  type Projectile2DState,
} from '../../physics/unit1/projectile2D';
import { getBrushedMetalTextures, getOakWoodTextures } from '../../materials/proceduralPbr';
import { VectorArrow3D } from '../VectorArrow3D';
import { MathFormula } from '../../components/MathFormula';

interface Projectile2DSceneProps {
  params: Projectile2DParams;
  state: Projectile2DState;
  derived: Projectile2DDerived;
  trail: { x: number; y: number; cartX: number }[];
  showVectors: boolean;
  showVectorLabels: boolean;
}

export function Projectile2DScene({
  params,
  state,
  derived,
  trail,
  showVectors,
  showVectorLabels,
}: Projectile2DSceneProps) {
  const metalTex = useMemo(() => getBrushedMetalTextures('#CBD5E1', 2, 1), []);
  const oakTex = useMemo(() => getOakWoodTextures(2, 1), []);

  // Shift world horizontally by -cartX when observing from the moving Cart Reference Frame!
  const frameShiftX =
    params.mode === 'relative-frame' && params.observerFrame === 'cart' ? -state.cartX : 0;

  const trailGeo = useMemo(() => {
    if (trail.length < 2) return null;
    const isCartFrame = params.mode === 'relative-frame' && params.observerFrame === 'cart';
    const pts = trail.map(
      (p) => new THREE.Vector3(isCartFrame ? p.x - p.cartX : p.x, p.y + 0.15, 0),
    );
    const curve = new THREE.CatmullRomCurve3(pts);
    return new THREE.TubeGeometry(curve, Math.min(120, trail.length * 2), 0.024, 8, false);
  }, [trail, params.mode, params.observerFrame]);

  const ballX = state.x + frameShiftX;
  const ballY = state.y + 0.15;
  const barrelRad = (params.launchAngleDeg * Math.PI) / 180;
  const cartBarrelRad = ((params.cartLaunchAngleDeg ?? 90) * Math.PI) / 180;
  const displayedVx =
    params.mode === 'relative-frame' && params.observerFrame === 'cart'
      ? derived.relVx
      : state.vx;

  return (
    <group key={params.mode}>
      {/* Calibrated Ground Range Ruler Markers */}
      {[0, 2, 4, 6, 8, 10, 12, 14].map((m) => (
        <group key={m} position={[m + frameShiftX, 0.02, 0.72]}>
          <mesh>
            <boxGeometry args={[0.05, 0.02, 0.16]} />
            <meshStandardMaterial color="#F59E0B" metalness={0.8} roughness={0.25} />
          </mesh>
          <Html position={[0, 0.08, 0.16]} center style={{ pointerEvents: 'none' }}>
            <div className="pointer-events-none select-none rounded bg-slate-950/75 px-1 text-[9px] text-amber-300">
              <MathFormula latex={`${m}\\text{ m}`} />
            </div>
          </Html>
        </group>
      ))}

      {params.mode === 'projectile' ? (
        <group>
          {/* Adjustable Launch Pedestal */}
          {params.launchHeight > 0.05 && (
            <mesh position={[0, params.launchHeight / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.9, params.launchHeight, 0.8]} />
              <meshStandardMaterial map={oakTex.map} roughness={0.6} color="#C89362" />
            </mesh>
          )}
          {/* Brass Elevation Cannon Barrel */}
          <group position={[0, params.launchHeight + 0.16, 0]} rotation={[0, 0, barrelRad]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.14, 0.14, 0.28, 20]} />
              <meshStandardMaterial color="#475569" metalness={0.75} roughness={0.32} />
            </mesh>
            <mesh position={[0.38, 0, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.1, 0.13, 0.82, 20]} />
              <meshStandardMaterial color="#F59E0B" metalness={0.8} roughness={0.24} />
            </mesh>
          </group>
          {/* Predicted Ideal Range Target Ring */}
          {!params.dragEnabled && derived.analyticalRange > 0.2 && derived.analyticalRange < 18 && (
            <mesh
              position={[derived.analyticalRange, 0.02, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
            >
              <ringGeometry args={[0.26, 0.36, 32]} />
              <meshBasicMaterial color="#34D399" side={THREE.DoubleSide} />
            </mesh>
          )}
        </group>
      ) : (
        /* Moving Cart Adjustable Ballistic Launcher */
        <group position={[state.cartX + frameShiftX, 0.26, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[1.05, 0.28, 0.62]} />
            <meshStandardMaterial map={metalTex.map} metalness={0.68} roughness={0.28} color="#94A3B8" />
          </mesh>
          <group position={[0, 0.14, 0]} rotation={[0, 0, cartBarrelRad - Math.PI / 2]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.13, 0.13, 0.26, 20]} />
              <meshStandardMaterial color="#475569" metalness={0.75} roughness={0.32} />
            </mesh>
            <mesh position={[0, 0.16, 0]} castShadow>
              <cylinderGeometry args={[0.13, 0.16, 0.34, 20]} />
              <meshStandardMaterial color="#F59E0B" metalness={0.8} roughness={0.25} />
            </mesh>
          </group>
        </group>
      )}

      {/* Live 3D Parabolic Trajectory Tube */}
      {trailGeo && (
        <mesh geometry={trailGeo}>
          <meshStandardMaterial
            color="#38BDF8"
            emissive="#0284C7"
            emissiveIntensity={0.55}
            transparent
            opacity={0.78}
          />
        </mesh>
      )}

      {/* Projectile Sphere */}
      <mesh position={[ballX, ballY, 0]} castShadow>
        <sphereGeometry args={[0.16, 28, 28]} />
        <meshStandardMaterial
          color="#38BDF8"
          emissive="#0369A1"
          emissiveIntensity={0.35}
          metalness={0.7}
          roughness={0.2}
        />
      </mesh>

      {/* Scaled Velocity, Component & Gravity Vectors anchored at exact Projectile CoM */}
      <VectorArrow3D
        origin={[ballX, ballY, 0]}
        vector={[displayedVx, state.vy, 0]}
        scale={0.18}
        color="#22D3EE"
        labelLatex={`\\vec{v} = ${Math.hypot(displayedVx, state.vy).toFixed(2)}\\text{ m/s}`}
        labelOffset={[0.25, 0.16, 0]}
        visible={showVectors}
        showLabel={showVectorLabels}
      />
      <VectorArrow3D
        origin={[ballX, ballY, 0]}
        vector={[displayedVx, 0, 0]}
        scale={0.18}
        color="#34D399"
        labelLatex={`v_x = ${displayedVx.toFixed(1)}`}
        labelOffset={[0.18, -0.16, 0]}
        visible={showVectors && Math.abs(displayedVx) > 0.15}
        showLabel={showVectorLabels}
      />
      <VectorArrow3D
        origin={[ballX, ballY, 0]}
        vector={[0, state.vy, 0]}
        scale={0.18}
        color="#A78BFA"
        labelLatex={`v_y = ${state.vy.toFixed(1)}`}
        labelOffset={[-0.32, 0.08, 0]}
        visible={showVectors && Math.abs(state.vy) > 0.15}
        showLabel={showVectorLabels}
      />
      <VectorArrow3D
        origin={[ballX, ballY, 0]}
        vector={params.dragEnabled && !state.landed ? [0, derived.ay, 0] : [0, -params.gravity, 0]}
        scale={0.1}
        minLength={0.48}
        color="#FB7185"
        labelLatex={
          params.dragEnabled && !state.landed
            ? `a_y = ${derived.ay.toFixed(1)}\\text{ m/s}^2`
            : `\\vec{g} = ${params.gravity.toFixed(2)}\\text{ m/s}^2`
        }
        labelOffset={[0, -0.12, 0]}
        visible={showVectors}
        showLabel={showVectorLabels}
      />
    </group>
  );
}
