import { useMemo } from 'react';
import * as THREE from 'three';
import { Html, Line } from '@react-three/drei';
import {
  ATWOOD_PULLEY_R,
  ATWOOD_PULLEY_X,
  ATWOOD_TABLE_RIGHT_X,
  ATWOOD_TABLE_Y,
  CLASSIC_PULLEY_R,
  CLASSIC_PULLEY_X,
  CLASSIC_PULLEY_Y,
  INCLINE_RAMP_LEN,
  type DynamicsBenchDerived,
  type DynamicsBenchParams,
  type DynamicsBenchState,
} from '../../physics/unit2/dynamicsBench';
import {
  getBrushedMetalTextures,
  getOakWoodTextures,
  getRubberTextures,
} from '../../materials/proceduralPbr';
import { VectorArrow3D } from '../VectorArrow3D';
import { createSmoothHelixGeometry } from '../HelicalSpring3D';
import { MathFormula } from '../../components/MathFormula';

interface DynamicsBenchSceneProps {
  params: DynamicsBenchParams;
  state: DynamicsBenchState;
  derived: DynamicsBenchDerived;
  showVectors: boolean;
  showVectorLabels: boolean;
}

export function DynamicsBenchScene({
  params,
  state,
  derived,
  showVectors,
  showVectorLabels,
}: DynamicsBenchSceneProps) {
  const oakTex = useMemo(() => getOakWoodTextures(3, 1), []);
  const metalTex = useMemo(() => getBrushedMetalTextures('#CBD5E1', 2, 1), []);
  const rubberTex = useMemo(() => getRubberTextures(), []);

  const theta = (params.inclineDeg * Math.PI) / 180;

  const s1 = 0.34 + Math.cbrt(params.m1) * 0.09;
  const s2 = 0.3 + Math.cbrt(params.m2) * 0.09;
  const tableTopY = ATWOOD_TABLE_Y + 0.07;
  const y1Atwood = tableTopY + s1 * 0.5;
  const pulleyY = y1Atwood - ATWOOD_PULLEY_R;

  // Continuous 180°-wrapped rope for Classic Vertical Atwood Machine
  const classicRopeGeo = useMemo(() => {
    if (params.mode !== 'classic-atwood') return null;
    const pts: THREE.Vector3[] = [
      new THREE.Vector3(CLASSIC_PULLEY_X - CLASSIC_PULLEY_R, derived.y1World + s1 * 0.5, 0),
    ];
    const arcSegs = 20;
    for (let i = 0; i <= arcSegs; i++) {
      // Sweep cleanly from 180° (left tangent) over 90° (top) to 0° (right tangent)
      const ang = Math.PI * (1 - i / arcSegs);
      pts.push(
        new THREE.Vector3(
          CLASSIC_PULLEY_X + CLASSIC_PULLEY_R * Math.cos(ang),
          CLASSIC_PULLEY_Y + CLASSIC_PULLEY_R * Math.sin(ang),
          0,
        ),
      );
    }
    pts.push(new THREE.Vector3(CLASSIC_PULLEY_X + CLASSIC_PULLEY_R, derived.y2World + s2 * 0.5, 0));
    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.05);
    return new THREE.TubeGeometry(curve, 64, 0.016, 8, false);
  }, [params.mode, derived.y1World, derived.y2World, s1, s2]);

  // Continuous exact tangent rope path: m1 right face -> pulley top tangent -> 90° pulley arc -> m2 top center
  const atwoodRopeGeo = useMemo(() => {
    if (params.mode !== 'atwood') return null;
    const startX = derived.x1World + s1 * 0.5;
    const pts: THREE.Vector3[] = [
      new THREE.Vector3(startX, y1Atwood, 0),
      new THREE.Vector3(ATWOOD_PULLEY_X, y1Atwood, 0),
    ];
    // Quarter-circle wrap around pulley rim (from 90° top to 0° right)
    const arcSegs = 12;
    for (let i = 1; i <= arcSegs; i++) {
      const ang = (Math.PI / 2) * (1 - i / arcSegs);
      pts.push(
        new THREE.Vector3(
          ATWOOD_PULLEY_X + ATWOOD_PULLEY_R * Math.cos(ang),
          pulleyY + ATWOOD_PULLEY_R * Math.sin(ang),
          0,
        ),
      );
    }
    pts.push(new THREE.Vector3(ATWOOD_PULLEY_X + ATWOOD_PULLEY_R, derived.y2World + s2 * 0.5, 0));
    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.05);
    return new THREE.TubeGeometry(curve, 48, 0.016, 8, false);
  }, [params.mode, derived.x1World, derived.y2World, s1, s2, y1Atwood, pulleyY]);

  // Dynamic analytical helical spring along incline for incline-spring mode
  const inclineSpringGeo = useMemo(() => {
    if (params.mode !== 'incline-spring') return null;
    // Block center sits at local x = 1.4 + state.s; spring starts at local x = 0.08
    const len = Math.max(0.24, 1.4 + state.s - s1 * 0.5 - 0.08);
    return createSmoothHelixGeometry({
      startX: 0,
      endX: len,
      y: 0,
      z: 0,
      radius: 0.095,
      tubeRadius: 0.02,
      coils: 9,
      taperEnds: true,
    });
  }, [params.mode, state.s, s1]);

  if (params.mode === 'classic-atwood') {
    const x1 = derived.x1World;
    const y1 = derived.y1World;
    const x2 = derived.x2World;
    const y2 = derived.y2World;
    const gantryTopY = CLASSIC_PULLEY_Y + 0.62;

    return (
      <group key="classic-atwood">
        {/* Precision Steel Laboratory Gantry Stand */}
        <mesh position={[CLASSIC_PULLEY_X, 0.08, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.8, 0.16, 1.1]} />
          <meshStandardMaterial map={oakTex.map} roughness={0.6} color="#C89362" />
        </mesh>
        {/* Twin Rear Vertical Columns & Overhead Crossbeam */}
        {[CLASSIC_PULLEY_X - 1.15, CLASSIC_PULLEY_X + 1.15].map((cx) => (
          <mesh key={cx} position={[cx, gantryTopY / 2, -0.34]} castShadow receiveShadow>
            <boxGeometry args={[0.14, gantryTopY, 0.16]} />
            <meshStandardMaterial map={metalTex.map} metalness={0.72} roughness={0.34} color="#64748B" />
          </mesh>
        ))}
        <mesh position={[CLASSIC_PULLEY_X, gantryTopY, -0.34]} castShadow>
          <boxGeometry args={[2.44, 0.16, 0.18]} />
          <meshStandardMaterial map={metalTex.map} metalness={0.76} roughness={0.3} color="#94A3B8" />
        </mesh>
        {/* Forward Cantilever Arm Holding Pulley Clevis */}
        <mesh position={[CLASSIC_PULLEY_X, gantryTopY, -0.17]} castShadow>
          <boxGeometry args={[0.2, 0.14, 0.5]} />
          <meshStandardMaterial color="#94A3B8" metalness={0.8} roughness={0.28} />
        </mesh>
        {[-0.095, 0.095].map((bz) => (
          <mesh key={bz} position={[CLASSIC_PULLEY_X, (gantryTopY + CLASSIC_PULLEY_Y) / 2, bz]} castShadow>
            <boxGeometry args={[0.09, gantryTopY - CLASSIC_PULLEY_Y + 0.06, 0.035]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.84} roughness={0.25} />
          </mesh>
        ))}

        {/* Overhead Brass Pulley Spinning Cleanly Around Z-Axle */}
        <group position={[CLASSIC_PULLEY_X, CLASSIC_PULLEY_Y, 0]}>
          <group rotation={[0, 0, -state.s / CLASSIC_PULLEY_R]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[CLASSIC_PULLEY_R, CLASSIC_PULLEY_R, 0.13, 36]} />
              <meshStandardMaterial color="#F59E0B" metalness={0.82} roughness={0.22} />
            </mesh>
            <mesh>
              <boxGeometry args={[CLASSIC_PULLEY_R * 1.72, 0.032, 0.145]} />
              <meshStandardMaterial color="#78350F" metalness={0.7} roughness={0.35} />
            </mesh>
            <mesh>
              <boxGeometry args={[0.032, CLASSIC_PULLEY_R * 1.72, 0.145]} />
              <meshStandardMaterial color="#78350F" metalness={0.7} roughness={0.35} />
            </mesh>
          </group>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.048, 0.048, 0.28, 16]} />
            <meshStandardMaterial color="#E2E8F0" metalness={0.9} roughness={0.2} />
          </mesh>
        </group>

        {/* Continuous 180°-Wrapped Taut Cable */}
        {classicRopeGeo && (
          <mesh geometry={classicRopeGeo} castShadow>
            <meshStandardMaterial color="#F1F5F9" metalness={0.55} roughness={0.28} />
          </mesh>
        )}

        {/* Left Hanging Mass m1 (Cerulean) */}
        <mesh position={[x1, y1, 0]} castShadow receiveShadow>
          <boxGeometry args={[s1, s1, s1]} />
          <meshStandardMaterial
            map={metalTex.map}
            metalness={0.64}
            roughness={0.24}
            color="#38BDF8"
            emissive="#0369A1"
            emissiveIntensity={0.22}
          />
        </mesh>

        {/* Right Hanging Mass m2 (Amber) */}
        <mesh position={[x2, y2, 0]} castShadow receiveShadow>
          <boxGeometry args={[s2, s2, s2]} />
          <meshStandardMaterial
            map={metalTex.map}
            metalness={0.68}
            roughness={0.24}
            color="#F59E0B"
            emissive="#B45309"
            emissiveIntensity={0.22}
          />
        </mesh>

        {/* System Center of Mass (CM) Sightline */}
        {showVectors && (
          <group>
            <Line
              points={[
                [x1, y1, 0.3],
                [derived.xCm, derived.yCm, 0.3],
                [x2, y2, 0.3],
              ]}
              color="#34D399"
              lineWidth={1.2}
              dashed
              dashSize={0.12}
              gapSize={0.09}
              transparent
              opacity={0.6}
            />
            <mesh position={[derived.xCm, derived.yCm, 0.3]}>
              <octahedronGeometry args={[0.08, 0]} />
              <meshStandardMaterial color="#34D399" emissive="#10B981" emissiveIntensity={0.8} />
            </mesh>
            {showVectorLabels && (
              <Html
                position={[derived.xCm, derived.yCm + 0.18, 0.3]}
                center
                style={{ pointerEvents: 'none' }}
              >
                <div className="pointer-events-none select-none whitespace-nowrap rounded bg-slate-950/80 px-1.5 py-0.5 text-[10px] text-emerald-300 ring-1 ring-emerald-400/40">
                  <MathFormula latex="\text{CM}" />
                </div>
              </Html>
            )}
          </group>
        )}

        {/* Complete CoM-Anchored FBD Vectors on m1 & m2 */}
        <VectorArrow3D
          origin={[x1, y1, 0]}
          vector={[0, derived.tension, 0]}
          scale={0.032}
          minLength={0.55}
          color="#FACC15"
          labelLatex={`\\vec{T} = ${derived.tension.toFixed(1)}\\text{ N}`}
          labelOffset={[-0.48, 0, 0]}
          visible={showVectors}
          showLabel={showVectorLabels}
        />
        <VectorArrow3D
          origin={[x1, y1, 0]}
          vector={[0, -params.m1 * params.gravity, 0]}
          scale={0.032}
          minLength={0.55}
          color="#FB7185"
          labelLatex={`m_1\\vec{g} = ${(params.m1 * params.gravity).toFixed(1)}\\text{ N}`}
          labelOffset={[-0.52, 0, 0]}
          visible={showVectors}
          showLabel={showVectorLabels}
        />
        <VectorArrow3D
          origin={[x2, y2, 0]}
          vector={[0, derived.tension, 0]}
          scale={0.032}
          minLength={0.55}
          color="#FACC15"
          labelLatex={`\\vec{T} = ${derived.tension.toFixed(1)}\\text{ N}`}
          labelOffset={[0.48, 0, 0]}
          visible={showVectors}
          showLabel={showVectorLabels}
        />
        <VectorArrow3D
          origin={[x2, y2, 0]}
          vector={[0, -params.m2 * params.gravity, 0]}
          scale={0.032}
          minLength={0.55}
          color="#FB7185"
          labelLatex={`m_2\\vec{g} = ${(params.m2 * params.gravity).toFixed(1)}\\text{ N}`}
          labelOffset={[0.52, 0, 0]}
          visible={showVectors}
          showLabel={showVectorLabels}
        />
      </group>
    );
  }

  if (params.mode === 'atwood') {
    const tableLen = 4.3;
    const tableCenterX = ATWOOD_TABLE_RIGHT_X - tableLen / 2;
    const x1 = derived.x1World;
    const y1 = y1Atwood;
    const x2 = ATWOOD_PULLEY_X + ATWOOD_PULLEY_R;
    const y2 = derived.y2World;

    // Bracket connecting right edge of oak table cleanly to pulley axle
    const bracketDx = ATWOOD_PULLEY_X - ATWOOD_TABLE_RIGHT_X;
    const bracketDy = pulleyY - ATWOOD_TABLE_Y;
    const bracketLen = Math.hypot(bracketDx, bracketDy);
    const bracketAng = Math.atan2(bracketDy, bracketDx);

    return (
      <group key="atwood">
        {/* Solid Oak Lab Table ending cleanly at ATWOOD_TABLE_RIGHT_X */}
        <mesh position={[tableCenterX, ATWOOD_TABLE_Y, 0]} castShadow receiveShadow>
          <boxGeometry args={[tableLen, 0.14, 1.2]} />
          <meshStandardMaterial
            map={params.frictionEnabled ? rubberTex.map : oakTex.map}
            roughness={params.frictionEnabled ? 0.88 : 0.58}
            color={params.frictionEnabled ? '#475569' : '#C89362'}
          />
        </mesh>

        {/* Steel Table Support Legs */}
        {[tableCenterX - tableLen / 2 + 0.25, ATWOOD_TABLE_RIGHT_X - 0.28].map((lx) => (
          <mesh key={lx} position={[lx, ATWOOD_TABLE_Y / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.16, ATWOOD_TABLE_Y, 0.96]} />
            <meshStandardMaterial map={metalTex.map} metalness={0.68} roughness={0.35} color="#64748B" />
          </mesh>
        ))}

        {/* Machined Steel Clamp & Pulley Fork Bracket Outside Table Edge */}
        <mesh position={[ATWOOD_TABLE_RIGHT_X - 0.04, ATWOOD_TABLE_Y, 0]} castShadow>
          <boxGeometry args={[0.2, 0.24, 0.32]} />
          <meshStandardMaterial color="#475569" metalness={0.78} roughness={0.3} />
        </mesh>
        {[-0.085, 0.085].map((bz) => (
          <mesh
            key={bz}
            position={[
              ATWOOD_TABLE_RIGHT_X + bracketDx * 0.5,
              ATWOOD_TABLE_Y + bracketDy * 0.5,
              bz,
            ]}
            rotation={[0, 0, bracketAng]}
            castShadow
          >
            <boxGeometry args={[bracketLen + 0.08, 0.06, 0.035]} />
            <meshStandardMaterial color="#94A3B8" metalness={0.82} roughness={0.28} />
          </mesh>
        ))}

        {/* Brass Frictionless Pulley Spinning Cleanly Around Its Z-Axle */}
        <group position={[ATWOOD_PULLEY_X, pulleyY, 0]}>
          <group rotation={[0, 0, -state.s / ATWOOD_PULLEY_R]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[ATWOOD_PULLEY_R, ATWOOD_PULLEY_R, 0.11, 32]} />
              <meshStandardMaterial color="#F59E0B" metalness={0.82} roughness={0.22} />
            </mesh>
            {/* Crossed Spokes so True Clockwise Rotation Δθ = -Δs/R is Clearly Visible */}
            <mesh>
              <boxGeometry args={[ATWOOD_PULLEY_R * 1.7, 0.028, 0.125]} />
              <meshStandardMaterial color="#78350F" metalness={0.7} roughness={0.35} />
            </mesh>
            <mesh>
              <boxGeometry args={[0.028, ATWOOD_PULLEY_R * 1.7, 0.125]} />
              <meshStandardMaterial color="#78350F" metalness={0.7} roughness={0.35} />
            </mesh>
          </group>
          {/* Fixed Steel Center Axle Pin */}
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.04, 0.04, 0.24, 16]} />
            <meshStandardMaterial color="#E2E8F0" metalness={0.9} roughness={0.2} />
          </mesh>
        </group>

        {/* Continuous Tangent-Aligned Taut Cable Wrapping Around Pulley */}
        {atwoodRopeGeo && (
          <mesh geometry={atwoodRopeGeo} castShadow>
            <meshStandardMaterial color="#F1F5F9" metalness={0.55} roughness={0.28} />
          </mesh>
        )}

        {/* Table Mass m1 */}
        <mesh position={[x1, y1, 0]} castShadow receiveShadow>
          <boxGeometry args={[s1, s1, s1]} />
          <meshStandardMaterial
            map={metalTex.map}
            metalness={0.64}
            roughness={0.25}
            color="#38BDF8"
            emissive="#0369A1"
            emissiveIntensity={0.22}
          />
        </mesh>

        {/* Hanging Mass m2 */}
        <mesh position={[x2, y2, 0]} castShadow receiveShadow>
          <boxGeometry args={[s2, s2, s2]} />
          <meshStandardMaterial
            map={metalTex.map}
            metalness={0.68}
            roughness={0.24}
            color="#F59E0B"
            emissive="#B45309"
            emissiveIntensity={0.22}
          />
        </mesh>

        {/* System Center of Mass (CM) with Dashed Sightline Connecting m1 and m2 */}
        {showVectors && (
          <group>
            <Line
              points={[
                [x1, y1, 0.34],
                [derived.xCm, derived.yCm, 0.34],
                [x2, y2, 0.34],
              ]}
              color="#34D399"
              lineWidth={1.2}
              dashed
              dashSize={0.14}
              gapSize={0.1}
              transparent
              opacity={0.6}
            />
            <mesh position={[derived.xCm, derived.yCm, 0.34]}>
              <octahedronGeometry args={[0.085, 0]} />
              <meshStandardMaterial color="#34D399" emissive="#10B981" emissiveIntensity={0.8} />
            </mesh>
            {showVectorLabels && (
              <Html
                position={[derived.xCm, derived.yCm - 0.18, 0.34]}
                center
                style={{ pointerEvents: 'none' }}
              >
                <div className="pointer-events-none select-none whitespace-nowrap rounded bg-slate-950/80 px-1.5 py-0.5 text-[10px] text-emerald-300 ring-1 ring-emerald-400/40">
                  <MathFormula latex={`\\text{CM}\\ (${derived.xCm.toFixed(1)},\\ ${derived.yCm.toFixed(1)})`} />
                </div>
              </Html>
            )}
          </group>
        )}

        {/* Complete Free-Body Diagram Vectors anchored at exact CoM of m1 */}
        <VectorArrow3D
          origin={[x1, y1, 0]}
          vector={[derived.tension, 0, 0]}
          scale={0.04}
          minLength={0.6}
          color="#FACC15"
          labelLatex={`\\vec{T} = ${derived.tension.toFixed(1)}\\text{ N}`}
          labelOffset={[0.1, 0.16, 0]}
          visible={showVectors}
          showLabel={showVectorLabels}
        />
        <VectorArrow3D
          origin={[x1, y1, 0]}
          vector={[0, derived.fNormal, 0]}
          scale={0.028}
          minLength={0.6}
          color="#A78BFA"
          labelLatex={`\\vec{F}_n = ${derived.fNormal.toFixed(1)}\\text{ N}`}
          labelOffset={[0, 0.04, 0]}
          visible={showVectors}
          showLabel={showVectorLabels}
        />
        <VectorArrow3D
          origin={[x1, y1, 0]}
          vector={[0, -params.m1 * params.gravity, 0]}
          scale={0.028}
          minLength={0.6}
          color="#FB7185"
          labelLatex={`m_1\\vec{g} = ${(params.m1 * params.gravity).toFixed(1)}\\text{ N}`}
          labelOffset={[-0.22, -0.05, 0]}
          visible={showVectors}
          showLabel={showVectorLabels}
        />
        <VectorArrow3D
          origin={[x1, y1, 0]}
          vector={[derived.fFriction, 0, 0]}
          scale={0.045}
          minLength={0.55}
          color="#F97316"
          labelLatex={`\\vec{f} = ${Math.abs(derived.fFriction).toFixed(1)}\\text{ N}`}
          labelOffset={[-0.14, 0.14, 0]}
          visible={showVectors && Math.abs(derived.fFriction) > 0.2}
          showLabel={showVectorLabels}
        />

        {/* Complete Free-Body Diagram Vectors anchored at exact CoM of m2 */}
        <VectorArrow3D
          origin={[x2, y2, 0]}
          vector={[0, derived.tension, 0]}
          scale={0.036}
          minLength={0.55}
          color="#FACC15"
          labelLatex={`\\vec{T} = ${derived.tension.toFixed(1)}\\text{ N}`}
          labelOffset={[0.42, 0, 0]}
          visible={showVectors}
          showLabel={showVectorLabels}
        />
        <VectorArrow3D
          origin={[x2, y2, 0]}
          vector={[0, -params.m2 * params.gravity, 0]}
          scale={0.028}
          minLength={0.55}
          maxLength={Math.max(0.55, y2 - 0.1)}
          color="#FB7185"
          labelLatex={`m_2\\vec{g} = ${(params.m2 * params.gravity).toFixed(1)}\\text{ N}`}
          labelOffset={[0.46, 0.04, 0]}
          visible={showVectors}
          showLabel={showVectorLabels}
        />
      </group>
    );
  }

  // Spring-Loaded Incline Mode
  const rampLen = INCLINE_RAMP_LEN;
  const topX = 0.6;
  const topY = 0.35 + INCLINE_RAMP_LEN * Math.sin(theta);
  const midX = topX + (rampLen / 2) * Math.cos(theta);
  const midY = topY - (rampLen / 2) * Math.sin(theta);
  const blockSide = s1;
  const blockNormalOffset = blockSide * 0.5 + 0.07;
  const bx = derived.x1World + Math.sin(theta) * blockNormalOffset;
  const by = derived.y1World + Math.cos(theta) * blockNormalOffset;
  const cosT = Math.cos(theta);
  const sinT = Math.sin(theta);

  return (
    <group key="incline-spring">
      <group position={[midX, midY, 0]} rotation={[0, 0, -theta]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[rampLen, 0.14, 0.96]} />
          <meshStandardMaterial
            map={params.frictionEnabled ? rubberTex.map : metalTex.map}
            metalness={params.frictionEnabled ? 0.15 : 0.65}
            roughness={params.frictionEnabled ? 0.86 : 0.3}
            color={params.frictionEnabled ? '#475569' : '#B8C7D9'}
          />
        </mesh>
      </group>

      <group position={[topX, topY, 0]} rotation={[0, 0, -theta]}>
        <mesh position={[0, 0.28, 0]} castShadow>
          <boxGeometry args={[0.18, 0.55, 0.96]} />
          <meshStandardMaterial map={oakTex.map} roughness={0.6} color="#C89362" />
        </mesh>
        {inclineSpringGeo && (
          <mesh position={[0.08, blockNormalOffset, 0]} geometry={inclineSpringGeo} castShadow>
            <meshStandardMaterial color="#F1F5F9" metalness={0.85} roughness={0.22} />
          </mesh>
        )}
      </group>

      <mesh position={[topX, topY / 2, 0]} castShadow>
        <cylinderGeometry args={[0.09, 0.11, topY, 18]} />
        <meshStandardMaterial color="#64748B" metalness={0.7} roughness={0.35} />
      </mesh>

      <group position={[bx, by, 0]} rotation={[0, 0, -theta]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[blockSide, blockSide, blockSide]} />
          <meshStandardMaterial
            map={metalTex.map}
            metalness={0.64}
            roughness={0.24}
            color="#38BDF8"
            emissive="#0369A1"
            emissiveIntensity={0.22}
          />
        </mesh>
      </group>

      <VectorArrow3D
        origin={[bx, by, 0]}
        vector={[0, -params.m1 * params.gravity, 0]}
        scale={0.034}
        minLength={0.6}
        color="#FB7185"
        labelLatex={`m\\vec{g} = ${(params.m1 * params.gravity).toFixed(1)}\\text{ N}`}
        labelOffset={[0.15, -0.06, 0]}
        visible={showVectors}
        showLabel={showVectorLabels}
      />
      <VectorArrow3D
        origin={[bx, by, 0]}
        vector={[derived.fNormal * sinT, derived.fNormal * cosT, 0]}
        scale={0.034}
        minLength={0.6}
        color="#A78BFA"
        labelLatex={`\\vec{F}_n = ${derived.fNormal.toFixed(1)}\\text{ N}`}
        labelOffset={[0.14, 0.08, 0]}
        visible={showVectors}
        showLabel={showVectorLabels}
      />
      <VectorArrow3D
        origin={[bx, by, 0]}
        vector={[derived.fSpring * cosT, -derived.fSpring * sinT, 0]}
        scale={0.034}
        minLength={0.55}
        color="#34D399"
        labelLatex={`\\vec{F}_s = ${Math.abs(derived.fSpring).toFixed(1)}\\text{ N}`}
        labelOffset={[-0.22, 0.14, 0]}
        visible={showVectors && Math.abs(derived.fSpring) > 0.3}
        showLabel={showVectorLabels}
      />
      <VectorArrow3D
        origin={[bx, by, 0]}
        vector={[derived.fFriction * cosT, -derived.fFriction * sinT, 0]}
        scale={0.042}
        minLength={0.5}
        color="#F97316"
        labelLatex={`\\vec{f} = ${Math.abs(derived.fFriction).toFixed(1)}\\text{ N}`}
        labelOffset={[-0.14, 0.12, 0]}
        visible={showVectors && Math.abs(derived.fFriction) > 0.2}
        showLabel={showVectorLabels}
      />
    </group>
  );
}
