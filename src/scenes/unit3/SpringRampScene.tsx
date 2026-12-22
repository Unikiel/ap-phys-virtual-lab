import { useMemo } from 'react';
import * as THREE from 'three';
import { Html } from '@react-three/drei';
import {
  evaluatePotentialWell,
  evaluateRampGeometry,
  PLANET_RADIUS,
  SPRING_EQ_S,
  type SpringRampDerived,
  type SpringRampParams,
  type SpringRampState,
} from '../../physics/unit3/springRamp';
import {
  getBrushedMetalTextures,
  getOakWoodTextures,
  getRubberTextures,
} from '../../materials/proceduralPbr';
import { VectorArrow3D } from '../VectorArrow3D';
import { HelicalSpring3D as SharedHelicalSpring3D } from '../HelicalSpring3D';
import { MathFormula } from '../../components/MathFormula';

interface SpringRampSceneProps {
  params: SpringRampParams;
  state: SpringRampState;
  derived: SpringRampDerived;
  showVectors: boolean;
  showVectorLabels: boolean;
}

/**
 * Procedural helical spring geometry whose pitch stretches/compresses in real time
 * directly from the physical spring compression variable.
 */
function HelicalSpring3D({
  endX,
  radius = 0.12,
  coils = 9,
}: {
  endX: number;
  radius?: number;
  coils?: number;
}) {
  return (
    <SharedHelicalSpring3D
      startX={0.04}
      endX={Math.max(0.18, endX)}
      y={0.24}
      radius={radius}
      tubeRadius={0.023}
      coils={coils}
      showCollars={false}
      taperEnds={false}
    />
  );
}

export function SpringRampScene({
  params,
  state,
  derived,
  showVectors,
  showVectorLabels,
}: SpringRampSceneProps) {
  const metalTex = useMemo(() => getBrushedMetalTextures('#CBD5E1', 3, 1), []);
  const blockTex = useMemo(() => getBrushedMetalTextures('#7DD3FC', 1, 1), []);
  const oakTex = useMemo(() => getOakWoodTextures(3, 1), []);
  const rubberTex = useMemo(() => getRubberTextures(), []);

  // Build dynamic ramp extrusion mesh matching exact C1 evaluateRampGeometry
  const rampGeometry = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    const maxS = 9.0;
    const steps = 60;
    let lastX = 0;
    for (let i = 0; i <= steps; i++) {
      const s = (i / steps) * maxS;
      const g = evaluateRampGeometry(s, params.rampAngleDeg);
      shape.lineTo(g.x, g.y + 0.05);
      lastX = g.x;
    }
    shape.lineTo(lastX, 0);
    shape.closePath();

    const extrude = new THREE.ExtrudeGeometry(shape, {
      depth: 0.78,
      bevelEnabled: false,
    });
    extrude.translate(0, 0, -0.39);
    return extrude;
  }, [params.rampAngleDeg]);

  // Build bright top rail edge strip along ramp surface so ramp contour is unmistakably visible
  const railStripGeometry = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 60; i++) {
      const s = (i / 60) * 9.0;
      const g = evaluateRampGeometry(s, params.rampAngleDeg);
      pts.push(new THREE.Vector3(g.x, g.y + 0.06, 0.39));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 0.016, 8, false);
  }, [params.rampAngleDeg]);

  // Build Potential-Well 3D curved steel rail
  const wellRailGeometry = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 80; i++) {
      const x = -3.6 + (i / 80) * 7.2;
      const { y } = evaluatePotentialWell(x);
      pts.push(new THREE.Vector3(x, y + 0.06, 0));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    return new THREE.TubeGeometry(curve, 100, 0.06, 12, false);
  }, []);

  // Build Gravity-Well 3D funnel mesh (visualizing U_g = -GMm/r depth)
  const funnelGeometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(8, 8, 48, 48);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const r = Math.max(0.65, Math.hypot(x, z));
      const y = -1.65 / r + 0.42;
      pos.setY(i, y);
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  const blockSide = 0.32 + Math.cbrt(params.mass) * 0.1;

  if (params.mode === 'spring-ramp') {
    const bx = derived.xWorld - Math.sin(derived.slopeRad) * (blockSide * 0.5 + 0.05);
    const by = derived.yWorld + Math.cos(derived.slopeRad) * (blockSide * 0.5 + 0.05);
    const springTipX = Math.max(0.22, Math.min(SPRING_EQ_S, state.q) - blockSide * 0.5);
    const cosA = Math.cos(derived.slopeRad);
    const sinA = Math.sin(derived.slopeRad);

    return (
      <group key="spring-ramp">
        {/* Solid Warm Oak Launcher Backstop */}
        <mesh position={[-0.08, 0.4, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.26, 0.8, 0.92]} />
          <meshStandardMaterial
            map={oakTex.map}
            bumpMap={oakTex.bumpMap}
            bumpScale={0.015}
            roughness={0.58}
            color="#C89362"
          />
        </mesh>

        {/* Precision Brushed Aluminum / Rubberized Ramp Wedge */}
        <mesh geometry={rampGeometry} castShadow receiveShadow>
          <meshStandardMaterial
            map={params.frictionEnabled ? rubberTex.map : metalTex.map}
            bumpMap={params.frictionEnabled ? rubberTex.bumpMap : metalTex.bumpMap}
            bumpScale={0.012}
            metalness={params.frictionEnabled ? 0.15 : 0.62}
            roughness={params.frictionEnabled ? 0.85 : 0.32}
            color={params.frictionEnabled ? '#475569' : '#B8C7D9'}
          />
        </mesh>

        {/* Precision Front Edge Guide Rail */}
        <mesh geometry={railStripGeometry}>
          <meshStandardMaterial
            color={params.frictionEnabled ? '#F97316' : '#38BDF8'}
            emissive={params.frictionEnabled ? '#EA580C' : '#0284C7'}
            emissiveIntensity={0.35}
            metalness={0.5}
            roughness={0.3}
          />
        </mesh>

        {/* Live Deforming Helical Steel Spring */}
        <HelicalSpring3D endX={springTipX} />

        {/* Brass Spring Push Plate */}
        <mesh position={[springTipX, 0.24, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.16, 0.16, 0.035, 24]} />
          <meshStandardMaterial color="#F59E0B" metalness={0.8} roughness={0.22} />
        </mesh>

        {/* Sliding Anodized Steel Mass Block */}
        <group position={[bx, by, 0]} rotation={[0, 0, derived.slopeRad]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[blockSide, blockSide, blockSide]} />
            <meshStandardMaterial
              map={blockTex.map}
              roughnessMap={blockTex.roughnessMap}
              metalness={0.62}
              roughness={0.24}
              color="#38BDF8"
              emissive="#0369A1"
              emissiveIntensity={0.22}
            />
          </mesh>
        </group>

        {/* Peak Height Laser Reference Marker */}
        {state.peakY > 0.05 && (
          <group position={[derived.xWorld, state.peakY + 0.06, -0.52]}>
            <mesh>
              <boxGeometry args={[0.7, 0.018, 0.018]} />
              <meshStandardMaterial color="#34D399" emissive="#34D399" emissiveIntensity={0.9} />
            </mesh>
            <Html position={[0.62, 0.08, 0]} center style={{ pointerEvents: 'none' }}>
              <div className="pointer-events-none select-none whitespace-nowrap rounded bg-slate-950/80 px-1.5 py-0.5 text-[10px] text-emerald-300 ring-1 ring-emerald-400/40">
                <MathFormula latex={`\\Delta y_{\\max} = ${state.peakY.toFixed(2)}\\text{ m}`} />
              </div>
            </Html>
          </group>
        )}

        {/* Schematic Vectors anchored at exact CoM of Block */}
        <VectorArrow3D
          origin={[bx, by, 0]}
          vector={[state.v * cosA, state.v * sinA, 0]}
          scale={0.26}
          color="#22D3EE"
          labelLatex={`\\vec{v} = ${state.v.toFixed(2)}\\text{ m/s}`}
          labelOffset={[0, 0.22, 0]}
          visible={showVectors}
          showLabel={showVectorLabels}
        />
        <VectorArrow3D
          origin={[bx, by, 0]}
          vector={[0, -params.mass * params.gravity, 0]}
          scale={0.036}
          minLength={0.6}
          color="#FB7185"
          labelLatex={`m\\vec{g} = ${(params.mass * params.gravity).toFixed(1)}\\text{ N}`}
          labelOffset={[0, -0.08, 0]}
          visible={showVectors}
          showLabel={showVectorLabels}
        />
        <VectorArrow3D
          origin={[bx, by, 0]}
          vector={[-derived.fNormal * sinA, derived.fNormal * cosA, 0]}
          scale={0.036}
          minLength={0.6}
          color="#A78BFA"
          labelLatex={`\\vec{F}_n = ${derived.fNormal.toFixed(1)}\\text{ N}`}
          labelOffset={[-0.1, 0.08, 0]}
          visible={showVectors}
          showLabel={showVectorLabels}
        />
        <VectorArrow3D
          origin={[bx, by, 0]}
          vector={[derived.fSpring, 0, 0]}
          scale={0.016}
          minLength={0.65}
          color="#34D399"
          labelLatex={`\\vec{F}_s = ${derived.fSpring.toFixed(1)}\\text{ N}`}
          labelOffset={[0.2, 0.08, 0]}
          visible={showVectors && derived.fSpring > 0.5}
          showLabel={showVectorLabels}
        />
        <VectorArrow3D
          origin={[bx, by, 0]}
          vector={[derived.fFriction * cosA, derived.fFriction * sinA, 0]}
          scale={0.045}
          minLength={0.55}
          color="#F97316"
          labelLatex={`\\vec{f}_k = ${Math.abs(derived.fFriction).toFixed(1)}\\text{ N}`}
          labelOffset={[-0.16, -0.1, 0]}
          visible={showVectors && Math.abs(derived.fFriction) > 0.2}
          showLabel={showVectorLabels}
        />
      </group>
    );
  }

  if (params.mode === 'potential-well') {
    const beadR = 0.2 + Math.cbrt(params.mass) * 0.04;
    const cosA = Math.cos(derived.slopeRad);
    const sinA = Math.sin(derived.slopeRad);
    const offset = 0.06 + beadR;
    const bx = derived.xWorld - sinA * offset;
    const by = derived.yWorld + 0.06 + cosA * offset;

    return (
      <group key="potential-well" position={[2.2, 0, 0]}>
        <mesh geometry={wellRailGeometry} castShadow receiveShadow>
          <meshStandardMaterial
            map={metalTex.map}
            metalness={0.75}
            roughness={0.25}
            color="#E2E8F0"
          />
        </mesh>

        {[-3.2, -2.12, 0, 2.12, 3.2].map((px) => {
          const { y } = evaluatePotentialWell(px);
          const h = Math.max(0.08, y + 0.04);
          return (
            <mesh key={px} position={[px, h / 2, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.045, 0.06, h, 16]} />
              <meshStandardMaterial color="#64748B" metalness={0.65} roughness={0.35} />
            </mesh>
          );
        })}

        <mesh position={[bx, by, 0]} castShadow receiveShadow>
          <sphereGeometry args={[beadR, 32, 32]} />
          <meshStandardMaterial
            map={blockTex.map}
            metalness={0.62}
            roughness={0.2}
            color="#38BDF8"
            emissive="#0284C7"
            emissiveIntensity={0.3}
          />
        </mesh>

        <VectorArrow3D
          origin={[bx, by, 0]}
          vector={[state.v * cosA, state.v * sinA, 0]}
          scale={0.24}
          color="#22D3EE"
          labelLatex={`\\vec{v} = ${state.v.toFixed(2)}\\text{ m/s}`}
          labelOffset={[0, 0.18, 0]}
          visible={showVectors}
          showLabel={showVectorLabels}
        />
        <VectorArrow3D
          origin={[bx, by, 0]}
          vector={[0, -params.mass * params.gravity, 0]}
          scale={0.036}
          minLength={0.55}
          color="#FB7185"
          labelLatex={`m\\vec{g} = ${(params.mass * params.gravity).toFixed(1)}\\text{ N}`}
          labelOffset={[0, -0.08, 0]}
          visible={showVectors}
          showLabel={showVectorLabels}
        />
        <VectorArrow3D
          origin={[bx, by, 0]}
          vector={[-derived.fNormal * sinA, derived.fNormal * cosA, 0]}
          scale={0.032}
          minLength={0.5}
          color="#A78BFA"
          labelLatex={`\\vec{F}_n = ${derived.fNormal.toFixed(1)}\\text{ N}`}
          labelOffset={[-0.22, 0.14, 0]}
          visible={showVectors && Math.abs(derived.fNormal) > 0.2}
          showLabel={showVectorLabels}
        />
      </group>
    );
  }

  // Gravity Well Mode (U_g = -GMm / r)
  const probeY = Math.min(derived.yWorld, 9.5);

  return (
    <group key="gravity-well" position={[2.2, 1.35, 0]}>
      <mesh geometry={funnelGeometry} position={[0, -0.5, 0]}>
        <meshStandardMaterial color="#38BDF8" wireframe transparent opacity={0.28} />
      </mesh>

      <mesh castShadow receiveShadow>
        <sphereGeometry args={[PLANET_RADIUS, 48, 48]} />
        <meshStandardMaterial
          color="#F59E0B"
          metalness={0.4}
          roughness={0.38}
          emissive="#B45309"
          emissiveIntensity={0.32}
        />
      </mesh>

      {[2.0, 4.0, 6.0].map((r) => (
        <mesh key={r} rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[r - 0.018, r + 0.018, 64]} />
          <meshBasicMaterial color="#64748B" side={THREE.DoubleSide} transparent opacity={0.5} />
        </mesh>
      ))}

      <mesh position={[0, probeY, 0]} castShadow>
        <coneGeometry args={[0.18, 0.45, 20]} />
        <meshStandardMaterial
          color="#38BDF8"
          metalness={0.78}
          roughness={0.2}
          emissive="#0284C7"
          emissiveIntensity={0.28}
        />
      </mesh>

      <VectorArrow3D
        origin={[0, probeY, 0]}
        vector={[0, state.v, 0]}
        scale={0.24}
        color="#22D3EE"
        labelLatex={`v_r = ${state.v.toFixed(2)}\\text{ m/s}`}
        labelOffset={[0.32, 0.06, 0]}
        visible={showVectors}
        showLabel={showVectorLabels}
      />
      <VectorArrow3D
        origin={[0, probeY, 0]}
        vector={[0, derived.fGravParallel, 0]}
        scale={0.028}
        minLength={0.6}
        color="#FB7185"
        labelLatex={`\\vec{F}_g = ${Math.abs(derived.fGravParallel).toFixed(1)}\\text{ N}`}
        labelOffset={[-0.36, -0.04, 0]}
        visible={showVectors}
        showLabel={showVectorLabels}
      />
    </group>
  );
}
