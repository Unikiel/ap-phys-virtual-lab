import { useMemo } from 'react';
import * as THREE from 'three';
import { Html } from '@react-three/drei';
import {
  HOIST_TRACK_LENGTH,
  type PowerHoistDerived,
  type PowerHoistParams,
  type PowerHoistState,
} from '../../physics/unit3/powerHoist';
import {
  getBrushedMetalTextures,
  getOakWoodTextures,
  getRubberTextures,
} from '../../materials/proceduralPbr';
import { VectorArrow3D } from '../VectorArrow3D';
import { MathFormula } from '../../components/MathFormula';

interface PowerHoistSceneProps {
  params: PowerHoistParams;
  state: PowerHoistState;
  derived: PowerHoistDerived;
  showVectors: boolean;
  showVectorLabels: boolean;
}

export function PowerHoistScene({
  params,
  state,
  derived,
  showVectors,
  showVectorLabels,
}: PowerHoistSceneProps) {
  const oakTex = useMemo(() => getOakWoodTextures(4, 1), []);
  const metalTex = useMemo(() => getBrushedMetalTextures('#CBD5E1', 3, 1), []);
  const rubberTex = useMemo(() => getRubberTextures(), []);

  const isWinch = params.mode === 'power-winch';
  const slopeRad = derived.slopeRad;
  const forceAngleRad = derived.forceAngleRad;
  const sledW = 0.56;
  const sledH = 0.32 + Math.cbrt(params.mass) * 0.08;
  const sledD = 0.46;

  const cosS = Math.cos(slopeRad);
  const sinS = Math.sin(slopeRad);
  const trackThickness = 0.14;
  const trackBaseY = 0.12;
  const drumRadius = 0.22;

  // Sled Center of Mass sits flush atop track surface (trackThickness/2 + sledH/2 along track normal)
  const normalOffset = sledH * 0.5 + trackThickness * 0.5;
  const bx = derived.xWorld - sinS * normalOffset;
  const by = derived.yWorld + cosS * normalOffset + trackBaseY;

  // Hitch ring on front face of sled
  const hitchX = bx + cosS * (sledW * 0.5 + 0.03);
  const hitchY = by + sinS * (sledW * 0.5 + 0.03);

  // In power-winch mode, drum center sits in track-local coords at s = HOIST_TRACK_LENGTH + 0.42
  // with its bottom tangent aligned to hitch height (normalOffset + drumRadius) so the cable is strictly parallel to the incline!
  const winchLocalS = HOIST_TRACK_LENGTH + 0.42;
  const winchDrumNormal = normalOffset + drumRadius;
  const drumBottomTangentX = winchLocalS * cosS - sinS * normalOffset;
  const drumBottomTangentY = winchLocalS * sinS + cosS * normalOffset + trackBaseY;

  const worldForceAngle = slopeRad + forceAngleRad;
  const handlePullLen = 1.65;
  const cableEndX = isWinch
    ? drumBottomTangentX
    : hitchX + Math.cos(worldForceAngle) * handlePullLen;
  const cableEndY = isWinch
    ? drumBottomTangentY
    : hitchY + Math.sin(worldForceAngle) * handlePullLen;

  const cableGeo = useMemo(() => {
    const curve = new THREE.LineCurve3(
      new THREE.Vector3(hitchX, hitchY, 0),
      new THREE.Vector3(cableEndX, cableEndY, 0),
    );
    return new THREE.TubeGeometry(curve, 8, 0.016, 8, false);
  }, [hitchX, hitchY, cableEndX, cableEndY]);

  const trackTotalLen = HOIST_TRACK_LENGTH + 1.2;
  const trackCenterS = HOIST_TRACK_LENGTH / 2 + 0.1;
  const trackMidX = trackCenterS * cosS;
  const trackMidY = trackCenterS * sinS + trackBaseY;

  // Elevated support pylon positioned cleanly under the upper end of the inclined track
  const strutS = HOIST_TRACK_LENGTH + 0.42;
  const strutTopY = strutS * sinS + trackBaseY - trackThickness * 0.5 * cosS;

  return (
    <group key={params.mode}>
      {/* Tilting Metered Oak / Rubber Track Bed (with flush-mounted winch in power-winch mode) */}
      <group position={[trackMidX, trackMidY, 0]} rotation={[0, 0, slopeRad]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[trackTotalLen, trackThickness, 1.0]} />
          <meshStandardMaterial
            map={params.frictionEnabled ? rubberTex.map : oakTex.map}
            bumpMap={params.frictionEnabled ? rubberTex.bumpMap : oakTex.bumpMap}
            bumpScale={0.015}
            roughness={params.frictionEnabled ? 0.88 : 0.56}
            color={params.frictionEnabled ? '#475569' : '#C89362'}
          />
        </mesh>

        {[0, 2, 4, 6, 8].map((m) => (
          <group key={m} position={[m - trackCenterS, trackThickness * 0.52, 0.46]}>
            <mesh>
              <boxGeometry args={[0.045, 0.022, 0.1]} />
              <meshStandardMaterial color="#F59E0B" metalness={0.8} roughness={0.25} />
            </mesh>
            <Html position={[0, 0.08, 0.14]} center style={{ pointerEvents: 'none' }}>
              <div className="pointer-events-none select-none rounded bg-slate-950/65 px-1 text-[9px] text-amber-300">
                <MathFormula latex={`${m}\\text{ m}`} />
              </div>
            </Html>
          </group>
        ))}

        {/* Motorized Brass Winch Drum mounted 100% flush onto the tilted ramp in power-winch mode */}
        {isWinch && (
          <group position={[winchLocalS - trackCenterS, winchDrumNormal, 0]}>
            {/* True Z-axle counter-clockwise spin winding cable IN onto bottom tangent */}
            <group rotation={[0, 0, state.x / drumRadius]}>
              <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
                <cylinderGeometry args={[drumRadius, drumRadius, 0.36, 32]} />
                <meshStandardMaterial color="#F59E0B" metalness={0.78} roughness={0.24} />
              </mesh>
              <mesh>
                <boxGeometry args={[drumRadius * 1.7, 0.03, 0.38]} />
                <meshStandardMaterial color="#78350F" metalness={0.7} roughness={0.35} />
              </mesh>
              <mesh>
                <boxGeometry args={[0.03, drumRadius * 1.7, 0.38]} />
                <meshStandardMaterial color="#78350F" metalness={0.7} roughness={0.35} />
              </mesh>
            </group>
            {/* Winch Support Stanchions anchored directly to top of track bed */}
            {[-0.22, 0.22].map((sz) => (
              <mesh
                key={sz}
                position={[0, -(winchDrumNormal - trackThickness * 0.5) * 0.5, sz]}
                castShadow
              >
                <boxGeometry args={[0.14, winchDrumNormal - trackThickness * 0.5 + 0.06, 0.05]} />
                <meshStandardMaterial color="#475569" metalness={0.72} roughness={0.34} />
              </mesh>
            ))}
          </group>
        )}
      </group>

      {/* Support Strut directly underneath the upper end of the tilted incline */}
      {isWinch && slopeRad > 0.03 && strutTopY > 0.08 && (
        <mesh position={[strutS * cosS, strutTopY * 0.5, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.09, 0.11, strutTopY, 20]} />
          <meshStandardMaterial map={metalTex.map} metalness={0.7} roughness={0.32} />
        </mesh>
      )}

      {/* Taut Steel Tow Cable */}
      <mesh geometry={cableGeo} castShadow>
        <meshStandardMaterial color="#F1F5F9" metalness={0.88} roughness={0.2} />
      </mesh>

      {/* Brass Spring-Scale Dynamometer Grip at the end of the angled tow cable */}
      {!isWinch && (
        <group position={[cableEndX, cableEndY, 0]} rotation={[0, 0, worldForceAngle]}>
          <mesh position={[0.14, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.055, 0.055, 0.3, 18]} />
            <meshStandardMaterial color="#F59E0B" metalness={0.78} roughness={0.25} />
          </mesh>
          <mesh position={[0.31, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.075, 0.018, 10, 20]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.85} roughness={0.22} />
          </mesh>
        </group>
      )}

      {/* Weighted Laboratory Sled */}
      <group position={[bx, by, 0]} rotation={[0, 0, slopeRad]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[sledW, sledH, sledD]} />
          <meshStandardMaterial
            map={metalTex.map}
            roughnessMap={metalTex.roughnessMap}
            metalness={0.64}
            roughness={0.25}
            color="#38BDF8"
            emissive="#0369A1"
            emissiveIntensity={0.22}
          />
        </mesh>
        <mesh position={[sledW * 0.5 + 0.03, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.048, 0.015, 10, 20]} />
          <meshStandardMaterial color="#F59E0B" metalness={0.85} roughness={0.2} />
        </mesh>
      </group>

      {/* Schematic Vectors anchored at exact CoM of Sled */}
      <VectorArrow3D
        origin={[bx, by, 0]}
        vector={[
          derived.fAppliedMag * Math.cos(worldForceAngle),
          derived.fAppliedMag * Math.sin(worldForceAngle),
          0,
        ]}
        scale={0.026}
        minLength={0.7}
        color="#FACC15"
        labelLatex={`\\vec{F}_{\\text{app}} = ${derived.fAppliedMag.toFixed(1)}\\text{ N}`}
        labelOffset={[0.2, 0.16, 0]}
        visible={showVectors}
        showLabel={showVectorLabels}
      />
      <VectorArrow3D
        origin={[bx, by, 0]}
        vector={[derived.fParallel * cosS, derived.fParallel * sinS, 0]}
        scale={0.026}
        minLength={0.6}
        color="#34D399"
        labelLatex={`F_{\\parallel} = ${derived.fParallel.toFixed(1)}\\text{ N}`}
        labelOffset={[0.2, -0.14, 0]}
        visible={showVectors && !isWinch}
        showLabel={showVectorLabels}
      />
      <VectorArrow3D
        origin={[bx, by, 0]}
        vector={[state.v * cosS, state.v * sinS, 0]}
        scale={0.26}
        color="#22D3EE"
        labelLatex={`\\vec{v} = ${state.v.toFixed(2)}\\text{ m/s}`}
        labelOffset={[0.08, 0.22, 0]}
        visible={showVectors}
        showLabel={showVectorLabels}
      />
      <VectorArrow3D
        origin={[bx, by, 0]}
        vector={[0, -params.mass * params.gravity, 0]}
        scale={0.022}
        minLength={0.6}
        color="#FB7185"
        labelLatex={`m\\vec{g} = ${(params.mass * params.gravity).toFixed(1)}\\text{ N}`}
        labelOffset={[0, -0.08, 0]}
        visible={showVectors}
        showLabel={showVectorLabels}
      />
      <VectorArrow3D
        origin={[bx, by, 0]}
        vector={[-derived.fNormal * sinS, derived.fNormal * cosS, 0]}
        scale={0.022}
        minLength={0.6}
        color="#A78BFA"
        labelLatex={`\\vec{F}_n = ${derived.fNormal.toFixed(1)}\\text{ N}`}
        labelOffset={[-0.14, 0.08, 0]}
        visible={showVectors && derived.fNormal > 0.1}
        showLabel={showVectorLabels}
      />
      <VectorArrow3D
        origin={[bx, by, 0]}
        vector={[derived.fFriction * cosS, derived.fFriction * sinS, 0]}
        scale={0.036}
        minLength={0.55}
        color="#F97316"
        labelLatex={`\\vec{f}_k = ${Math.abs(derived.fFriction).toFixed(1)}\\text{ N}`}
        labelOffset={[-0.18, -0.08, 0]}
        visible={showVectors && Math.abs(derived.fFriction) > 0.2}
        showLabel={showVectorLabels}
      />
    </group>
  );
}
