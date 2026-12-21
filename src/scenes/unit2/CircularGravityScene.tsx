import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { Line } from '@react-three/drei';
import {
  BANK_HALF_WIDTH,
  VERTICAL_PIVOT_Y,
  type CircularGravityDerived,
  type CircularGravityParams,
  type CircularGravityState,
} from '../../physics/unit2/circularGravity';
import { getBrushedMetalTextures, getRubberTextures } from '../../materials/proceduralPbr';
import { VectorArrow3D } from '../VectorArrow3D';

interface CircularGravitySceneProps {
  params: CircularGravityParams;
  state: CircularGravityState;
  derived: CircularGravityDerived;
  orbitTrail: { x: number; z: number }[];
  showVectors: boolean;
  showVectorLabels: boolean;
}

const BANK_CENTER_Y = 0.72;

export function CircularGravityScene({
  params,
  state,
  derived,
  orbitTrail,
  showVectors,
  showVectorLabels,
}: CircularGravitySceneProps) {
  const metalTex = useMemo(() => getBrushedMetalTextures('#CBD5E1', 2, 1), []);
  const brassTex = useMemo(() => getBrushedMetalTextures('#D4A359', 2, 2), []);
  const rubberTex = useMemo(() => getRubberTextures(), []);

  const pivotY = 3.8;
  const bobX = Math.cos(state.phi) * derived.radius;
  const bobZ = Math.sin(state.phi) * derived.radius;
  const bobY = derived.bobY;

  const tetherGeo = useMemo(() => {
    if (params.mode !== 'conical') return null;
    const curve = new THREE.LineCurve3(
      new THREE.Vector3(0, pivotY, 0),
      new THREE.Vector3(bobX, bobY, bobZ),
    );
    return new THREE.TubeGeometry(curve, 8, 0.017, 12, false);
  }, [params.mode, bobX, bobY, bobZ]);

  const orbitTrailGeo = useMemo(() => {
    if (params.mode !== 'orbit' || orbitTrail.length < 3) return null;
    const pts = orbitTrail.map((p) => new THREE.Vector3(p.x, 1.2, p.z));
    return new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(pts),
      Math.min(140, pts.length * 2),
      0.022,
      10,
      false,
    );
  }, [params.mode, orbitTrail]);

  const slackCordGeo = useMemo(() => {
    if (params.mode !== 'vertical-loop' || !state.isSlack) return null;
    const start = new THREE.Vector3(0, VERTICAL_PIVOT_Y, 0);
    const end = new THREE.Vector3(state.loopX, VERTICAL_PIVOT_Y + state.loopY, 0);
    const dist = start.distanceTo(end);
    const sag = Math.max(0.08, (params.loopRadius - dist) * 0.75);
    const mid = start.clone().lerp(end, 0.5);
    mid.y -= sag;
    const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
    return new THREE.TubeGeometry(curve, 24, 0.014, 10, false);
  }, [params.mode, params.loopRadius, state.isSlack, state.loopX, state.loopY]);

  // 72-segment machined 3D Banked Circular Track (LatheGeometry with solid sloped cross-section)
  const bankedTrackGeo = useMemo(() => {
    if (params.mode !== 'banked-curve') return null;
    const theta = (params.bankAngleDeg * Math.PI) / 180;
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);
    const halfW = BANK_HALF_WIDTH + 0.16;
    const rIn = Math.max(0.45, params.bankRadius - halfW * cosT);
    const yIn = Math.max(0.06, BANK_CENTER_Y - halfW * sinT);
    const rOut = params.bankRadius + halfW * cosT;
    const yOut = BANK_CENTER_Y + halfW * sinT;

    // Counter-clockwise profile in (r, y) so LatheGeometry outward normals point UP-INWARD on the banked road!
    const profile = [
      new THREE.Vector2(rIn, 0.02),
      new THREE.Vector2(rOut + 0.12, 0.02),
      new THREE.Vector2(rOut + 0.12, yOut + 0.08),
      new THREE.Vector2(rOut + 0.04, yOut + 0.08),
      new THREE.Vector2(rOut, yOut),
      new THREE.Vector2(rIn, yIn),
      new THREE.Vector2(rIn, 0.02),
    ];
    const geo = new THREE.LatheGeometry(profile, 72);
    geo.computeVertexNormals();
    return geo;
  }, [params.mode, params.bankRadius, params.bankAngleDeg]);

  useEffect(() => () => tetherGeo?.dispose(), [tetherGeo]);
  useEffect(() => () => orbitTrailGeo?.dispose(), [orbitTrailGeo]);
  useEffect(() => () => slackCordGeo?.dispose(), [slackCordGeo]);
  useEffect(() => () => bankedTrackGeo?.dispose(), [bankedTrackGeo]);

  if (params.mode === 'conical') {
    const dirToPivot = new THREE.Vector3(-bobX, pivotY - bobY, -bobZ).normalize();
    const tx = dirToPivot.x * derived.tension;
    const ty = dirToPivot.y * derived.tension;
    const tz = dirToPivot.z * derived.tension;

    const radInX = derived.radius > 1e-4 ? -bobX / derived.radius : 0;
    const radInZ = derived.radius > 1e-4 ? -bobZ / derived.radius : 0;
    const tanX = -Math.sin(state.phi) * derived.speed;
    const tanZ = Math.cos(state.phi) * derived.speed;

    return (
      <group key="conical" position={[1.5, 0, 0]}>
        <mesh position={[0, pivotY / 2, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.07, 0.1, pivotY, 24]} />
          <meshStandardMaterial map={metalTex.map} metalness={0.76} roughness={0.28} color="#94A3B8" />
        </mesh>
        <mesh position={[0, 0.08, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.55, 0.65, 0.16, 32]} />
          <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.35} />
        </mesh>
        <mesh position={[0, pivotY, 0]} castShadow>
          <sphereGeometry args={[0.14, 24, 24]} />
          <meshStandardMaterial color="#F59E0B" metalness={0.82} roughness={0.22} />
        </mesh>

        {derived.radius > 0.06 && (
          <mesh position={[0, bobY, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[derived.radius - 0.02, derived.radius + 0.02, 72]} />
            <meshBasicMaterial color="#38BDF8" side={THREE.DoubleSide} transparent opacity={0.55} />
          </mesh>
        )}

        {tetherGeo && (
          <mesh geometry={tetherGeo} castShadow>
            <meshStandardMaterial color="#F1F5F9" metalness={0.85} roughness={0.2} />
          </mesh>
        )}

        <mesh position={[bobX, bobY, bobZ]} castShadow>
          <sphereGeometry args={[0.2 + Math.cbrt(params.mass) * 0.04, 32, 32]} />
          <meshStandardMaterial
            color="#38BDF8"
            emissive="#0369A1"
            emissiveIntensity={0.25}
            metalness={0.72}
            roughness={0.2}
          />
        </mesh>

        <VectorArrow3D
          origin={[bobX, bobY, bobZ]}
          vector={[tx, ty, tz]}
          scale={0.036}
          minLength={0.6}
          color="#FACC15"
          labelLatex={`\\vec{T} = ${derived.tension.toFixed(1)}\\text{ N}`}
          labelOffset={[0, 0.18, 0]}
          visible={showVectors}
          showLabel={showVectorLabels}
        />
        <VectorArrow3D
          origin={[bobX, bobY, bobZ]}
          vector={[0, -derived.gravForce, 0]}
          scale={0.036}
          minLength={0.55}
          color="#FB7185"
          labelLatex={`m\\vec{g} = ${derived.gravForce.toFixed(1)}\\text{ N}`}
          labelOffset={[0, -0.1, 0]}
          visible={showVectors}
          showLabel={showVectorLabels}
        />
        <VectorArrow3D
          origin={[bobX, bobY, bobZ]}
          vector={[radInX * derived.centripetalForce, 0, radInZ * derived.centripetalForce]}
          scale={0.036}
          minLength={0.55}
          color="#34D399"
          labelLatex={`\\vec{F}_c = ${derived.centripetalForce.toFixed(1)}\\text{ N}`}
          labelOffset={[0, -0.18, 0]}
          visible={showVectors && derived.centripetalForce > 0.2}
          showLabel={showVectorLabels}
        />
        <VectorArrow3D
          origin={[bobX, bobY, bobZ]}
          vector={[tanX, 0, tanZ]}
          scale={0.22}
          color="#22D3EE"
          labelLatex={`\\vec{v} = ${derived.speed.toFixed(2)}\\text{ m/s}`}
          labelOffset={[0, 0.16, 0]}
          visible={showVectors && derived.speed > 0.15}
          showLabel={showVectorLabels}
        />
      </group>
    );
  }

  if (params.mode === 'vertical-loop') {
    const R = params.loopRadius;
    const worldBx = state.loopX;
    const worldBy = VERTICAL_PIVOT_Y + state.loopY;
    const bobRadius = 0.16 + Math.cbrt(params.mass) * 0.035;

    const dist = Math.max(1e-4, Math.hypot(state.loopX, state.loopY));
    const inX = -state.loopX / dist;
    const inY = -state.loopY / dist;
    const forceScale = 0.95 / Math.max(derived.tBottomIdeal, derived.gravForce, 25);

    return (
      <group key="vertical-loop" position={[1.5, 0, 0]}>
        <mesh position={[0, 0.08, -0.36]} castShadow receiveShadow>
          <boxGeometry args={[2.1, 0.16, 1.0]} />
          <meshStandardMaterial color="#1E293B" roughness={0.58} metalness={0.58} />
        </mesh>
        <mesh position={[0, VERTICAL_PIVOT_Y / 2 + 0.08, -0.44]} castShadow receiveShadow>
          <boxGeometry args={[0.26, VERTICAL_PIVOT_Y + 0.16, 0.26]} />
          <meshStandardMaterial map={metalTex.map} metalness={0.76} roughness={0.3} color="#94A3B8" />
        </mesh>
        <mesh position={[0, VERTICAL_PIVOT_Y, -0.2]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.14, 0.16, 0.44, 28]} />
          <meshStandardMaterial color="#334155" metalness={0.82} roughness={0.28} />
        </mesh>
        <mesh position={[0, VERTICAL_PIVOT_Y, 0.02]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.075, 0.075, 0.28, 24]} />
          <meshStandardMaterial map={brassTex.map} metalness={0.86} roughness={0.22} />
        </mesh>

        <mesh position={[0, VERTICAL_PIVOT_Y, -0.04]}>
          <torusGeometry args={[R, 0.018, 16, 72]} />
          <meshStandardMaterial
            color={state.isSlack ? '#F59E0B' : '#38BDF8'}
            emissive={state.isSlack ? '#B45309' : '#0284C7'}
            emissiveIntensity={0.25}
            metalness={0.7}
            roughness={0.25}
          />
        </mesh>

        <Line
          points={[
            [0, VERTICAL_PIVOT_Y - R - 0.15, -0.05],
            [0, VERTICAL_PIVOT_Y + R + 0.15, -0.05],
          ]}
          color="#64748B"
          lineWidth={1.2}
          dashed
          dashSize={0.07}
          gapSize={0.05}
        />

        {!state.isSlack ? (
          <group position={[0, VERTICAL_PIVOT_Y, 0]} rotation={[0, 0, state.vTheta]}>
            <mesh position={[0, -R / 2, 0]} castShadow>
              <cylinderGeometry args={[0.016, 0.016, R, 16]} />
              <meshStandardMaterial color="#F1F5F9" metalness={0.86} roughness={0.18} />
            </mesh>
          </group>
        ) : (
          slackCordGeo && (
            <mesh geometry={slackCordGeo}>
              <meshStandardMaterial color="#F59E0B" metalness={0.4} roughness={0.5} />
            </mesh>
          )
        )}

        <mesh position={[worldBx, worldBy, 0]} castShadow receiveShadow>
          <sphereGeometry args={[bobRadius, 32, 32]} />
          <meshStandardMaterial
            color={state.isSlack ? '#F59E0B' : '#38BDF8'}
            emissive={state.isSlack ? '#B45309' : '#0369A1'}
            emissiveIntensity={0.3}
            metalness={0.74}
            roughness={0.2}
          />
        </mesh>

        <VectorArrow3D
          origin={[worldBx, worldBy, 0]}
          vector={[inX * derived.tension, inY * derived.tension, 0]}
          scale={forceScale}
          minLength={0.35}
          maxLength={Math.max(0.4, R - 0.14)}
          color="#FACC15"
          labelLatex={`\\vec{T} = ${derived.tension.toFixed(1)}\\text{ N}`}
          labelOffset={[0.26, 0.14, 0]}
          visible={showVectors && !state.isSlack && derived.tension > 0.25}
          showLabel={showVectorLabels}
        />
        <VectorArrow3D
          origin={[worldBx, worldBy, 0]}
          vector={[0, -derived.gravForce, 0]}
          scale={forceScale}
          minLength={0.38}
          maxLength={1.35}
          color="#FB7185"
          labelLatex={`m\\vec{g} = ${derived.gravForce.toFixed(1)}\\text{ N}`}
          labelOffset={[-0.3, -0.1, 0]}
          visible={showVectors}
          showLabel={showVectorLabels}
        />
        <VectorArrow3D
          origin={[worldBx, worldBy, 0]}
          vector={[state.loopVx, state.loopVy, 0]}
          scale={0.13}
          minLength={0.35}
          maxLength={1.65}
          color="#22D3EE"
          labelLatex={`\\vec{v} = ${derived.speed.toFixed(2)}\\text{ m/s}`}
          visible={showVectors && derived.speed > 0.12}
          showLabel={showVectorLabels}
        />
      </group>
    );
  }

  if (params.mode === 'banked-curve') {
    const theta = (params.bankAngleDeg * Math.PI) / 180;
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);
    const rCar = params.bankRadius + state.bankSlipS * cosT;
    const roadY = BANK_CENTER_Y + state.bankSlipS * sinT;
    const carHalfH = 0.12;

    // Exact world coordinates (local to group at [1.5, 0, 0]):
    // At azimuth phi (CCW viewed from +Y): outward radial unit vector r_hat = (cos(phi), 0, -sin(phi))
    // Tangential unit vector t_hat = (-sin(phi), 0, -cos(phi))
    const cosP = Math.cos(state.phi);
    const sinP = Math.sin(state.phi);
    const rHatX = cosP;
    const rHatZ = -sinP;
    const tHatX = -sinP;
    const tHatZ = -cosP;

    // Surface normal points up-inward: n_hat = (-sinT * r_hat, cosT)
    const nX = -sinT * rHatX;
    const nY = cosT;
    const nZ = -sinT * rHatZ;

    // Down-slope unit vector points down-inward: d_hat = (-cosT * r_hat, -sinT)
    const dX = -cosT * rHatX;
    const dY = -sinT;
    const dZ = -cosT * rHatZ;

    // Car CoM sits carHalfH along surface normal above road contact point
    const cx = rCar * rHatX + carHalfH * nX;
    const cy = roadY + carHalfH * nY;
    const cz = rCar * rHatZ + carHalfH * nZ;

    const forceScale = 1.05 / Math.max(derived.bankNormalForce, derived.gravForce, 20);
    const isSlipping = derived.bankSlipStatus !== 'holding';

    return (
      <group key="banked-curve" position={[1.5, 0, 0]}>
        {/* Central Calibration Hub Pillar */}
        <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.18, 0.24, 0.5, 28]} />
          <meshStandardMaterial map={brassTex.map} metalness={0.82} roughness={0.28} />
        </mesh>

        {/* 72-Segment 3D Banked Circular Roadway (bright slate concrete when friction ON, glossy ice-aluminum when OFF) */}
        {bankedTrackGeo && (
          <mesh geometry={bankedTrackGeo} castShadow receiveShadow>
            <meshStandardMaterial
              map={params.bankFrictionEnabled ? rubberTex.map : metalTex.map}
              color={params.bankFrictionEnabled ? '#CBD5E1' : '#E0F2FE'}
              metalness={params.bankFrictionEnabled ? 0.15 : 0.72}
              roughness={params.bankFrictionEnabled ? 0.72 : 0.18}
            />
          </mesh>
        )}

        {/* Inner & Outer Precision Roadway Edge Rings so Banked Elevation Drop is Unmistakably Visible */}
        <mesh
          position={[0, Math.max(0.06, BANK_CENTER_Y - (BANK_HALF_WIDTH + 0.16) * sinT) + 0.012, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <ringGeometry
            args={[
              Math.max(0.45, params.bankRadius - (BANK_HALF_WIDTH + 0.16) * cosT) - 0.015,
              Math.max(0.45, params.bankRadius - (BANK_HALF_WIDTH + 0.16) * cosT) + 0.025,
              72,
            ]}
          />
          <meshBasicMaterial color="#94A3B8" side={THREE.DoubleSide} transparent opacity={0.75} />
        </mesh>
        <mesh
          position={[0, BANK_CENTER_Y + (BANK_HALF_WIDTH + 0.16) * sinT + 0.085, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <ringGeometry
            args={[
              params.bankRadius + (BANK_HALF_WIDTH + 0.16) * cosT + 0.03,
              params.bankRadius + (BANK_HALF_WIDTH + 0.16) * cosT + 0.12,
              72,
            ]}
          />
          <meshStandardMaterial color="#F59E0B" roughness={0.4} metalness={0.5} />
        </mesh>

        {/* Ideal Centerline Lane Ring at exact radius R */}
        <mesh position={[0, BANK_CENTER_Y + 0.014, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[params.bankRadius - 0.025, params.bankRadius + 0.025, 72]} />
          <meshBasicMaterial color="#34D399" side={THREE.DoubleSide} transparent opacity={0.75} />
        </mesh>

        {/* Radial Sightline from Center Pillar to Car */}
        <Line
          points={[
            [0, cy, 0],
            [cx, cy, cz],
          ]}
          color="#64748B"
          lineWidth={1.3}
          dashed
          dashSize={0.12}
          gapSize={0.08}
        />

        {/* Banked Test Car — Outer Y-Azimuth Rotation, Inner Z-Bank Tilt */}
        <group rotation={[0, state.phi, 0]}>
          <group position={[rCar, roadY, 0]} rotation={[0, 0, theta]}>
            {/* Chassis Body flush on banked surface */}
            <mesh position={[0, carHalfH, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.38, carHalfH * 2, 0.62]} />
              <meshStandardMaterial
                color={isSlipping ? '#F59E0B' : '#38BDF8'}
                emissive={isSlipping ? '#B45309' : '#0369A1'}
                emissiveIntensity={0.25}
                metalness={0.68}
                roughness={0.22}
              />
            </mesh>
            {/* Aerodynamic Cabin Canopy */}
            <mesh position={[0, carHalfH * 2 + 0.06, -0.04]} castShadow>
              <boxGeometry args={[0.26, 0.12, 0.34]} />
              <meshStandardMaterial color="#0F172A" metalness={0.85} roughness={0.14} />
            </mesh>
            {/* 4 Wheels */}
            {[
              [-0.19, 0.07, 0.2],
              [0.19, 0.07, 0.2],
              [-0.19, 0.07, -0.2],
              [0.19, 0.07, -0.2],
            ].map(([wx, wy, wz], idx) => (
              <mesh key={idx} position={[wx, wy, wz]} rotation={[0, 0, Math.PI / 2]} castShadow>
                <cylinderGeometry args={[0.07, 0.07, 0.05, 16]} />
                <meshStandardMaterial color="#1E293B" roughness={0.85} />
              </mesh>
            ))}
          </group>
        </group>

        {/* Complete Pure AP Physics 1 CoM-Anchored FBD: Normal F_n, Weight mg, Friction f, Velocity v */}
        <VectorArrow3D
          origin={[cx, cy, cz]}
          vector={[nX * derived.bankNormalForce, nY * derived.bankNormalForce, nZ * derived.bankNormalForce]}
          scale={forceScale}
          minLength={0.45}
          maxLength={1.65}
          color="#C084FC"
          labelLatex={`\\vec{F}_n = ${derived.bankNormalForce.toFixed(1)}\\text{ N}`}
          labelOffset={[0, 0.14, 0]}
          visible={showVectors}
          showLabel={showVectorLabels}
        />
        <VectorArrow3D
          origin={[cx, cy, cz]}
          vector={[0, -derived.gravForce, 0]}
          scale={forceScale}
          minLength={0.45}
          maxLength={1.55}
          color="#FB7185"
          labelLatex={`m\\vec{g} = ${derived.gravForce.toFixed(1)}\\text{ N}`}
          labelOffset={[0, -0.14, 0]}
          visible={showVectors}
          showLabel={showVectorLabels}
        />
        <VectorArrow3D
          origin={[cx, cy, cz]}
          vector={[
            dX * derived.bankFrictionForce,
            dY * derived.bankFrictionForce,
            dZ * derived.bankFrictionForce,
          ]}
          scale={forceScale * 1.4}
          minLength={0.36}
          maxLength={1.3}
          color="#FACC15"
          labelLatex={`\\vec{f} = ${Math.abs(derived.bankFrictionForce).toFixed(1)}\\text{ N}`}
          labelOffset={[0, 0.18, 0]}
          visible={showVectors && params.bankFrictionEnabled && Math.abs(derived.bankFrictionForce) > 0.15}
          showLabel={showVectorLabels}
        />
        <VectorArrow3D
          origin={[cx, cy, cz]}
          vector={[tHatX * params.bankSpeed, 0, tHatZ * params.bankSpeed]}
          scale={0.18}
          minLength={0.4}
          maxLength={1.7}
          color="#22D3EE"
          labelLatex={`\\vec{v} = ${params.bankSpeed.toFixed(2)}\\text{ m/s}`}
          visible={showVectors && params.bankSpeed > 0.1}
          showLabel={showVectorLabels}
        />
      </group>
    );
  }

  // Planetary Universal Gravitation Orbit Mode
  const sx = state.x;
  const sz = state.z;
  const r = Math.max(0.75, Math.hypot(sx, sz));
  const fgX = (-sx / r) * derived.gravForce;
  const fgZ = (-sz / r) * derived.gravForce;

  return (
    <group key="orbit" position={[1.5, 0, 0]}>
      <mesh position={[0, 1.2, 0]} castShadow>
        <sphereGeometry args={[0.58, 40, 40]} />
        <meshStandardMaterial
          color="#F59E0B"
          emissive="#D97706"
          emissiveIntensity={0.6}
          metalness={0.65}
          roughness={0.22}
        />
      </mesh>

      <mesh position={[0, 1.2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[params.orbitRadius0 - 0.02, params.orbitRadius0 + 0.02, 72]} />
        <meshBasicMaterial color="#475569" side={THREE.DoubleSide} transparent opacity={0.45} />
      </mesh>

      {orbitTrailGeo && (
        <mesh geometry={orbitTrailGeo}>
          <meshStandardMaterial color="#38BDF8" emissive="#0284C7" emissiveIntensity={0.5} />
        </mesh>
      )}

      <mesh position={[sx, 1.2, sz]} castShadow>
        <sphereGeometry args={[0.22, 28, 28]} />
        <meshStandardMaterial
          color="#38BDF8"
          emissive="#0369A1"
          emissiveIntensity={0.35}
          metalness={0.75}
          roughness={0.2}
        />
      </mesh>

      <VectorArrow3D
        origin={[sx, 1.2, sz]}
        vector={[state.vx, 0, state.vz]}
        scale={0.34}
        color="#22D3EE"
        labelLatex={`\\vec{v} = ${derived.speed.toFixed(2)}\\text{ m/s}`}
        labelOffset={[0, 0.2, 0]}
        visible={showVectors}
        showLabel={showVectorLabels}
      />
      <VectorArrow3D
        origin={[sx, 1.2, sz]}
        vector={[fgX, 0, fgZ]}
        scale={0.14}
        minLength={0.55}
        color="#FB7185"
        labelLatex={`\\vec{F}_g = ${derived.gravForce.toFixed(2)}\\text{ N}`}
        labelOffset={[0, -0.22, 0]}
        visible={showVectors}
        showLabel={showVectorLabels}
      />
    </group>
  );
}
