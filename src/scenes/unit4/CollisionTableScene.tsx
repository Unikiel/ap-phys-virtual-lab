import { useMemo } from 'react';
import { Html } from '@react-three/drei';
import {
  type CollisionTableDerived,
  type CollisionTableParams,
  type CollisionTableState,
} from '../../physics/unit4/collisionTable';
import {
  getBrushedMetalTextures,
  getOakWoodTextures,
  getRubberTextures,
} from '../../materials/proceduralPbr';
import { VectorArrow3D } from '../VectorArrow3D';
import { MathFormula } from '../../components/MathFormula';

interface CollisionTableSceneProps {
  params: CollisionTableParams;
  state: CollisionTableState;
  derived: CollisionTableDerived;
  showVectors: boolean;
  showVectorLabels: boolean;
}

export function CollisionTableScene({
  params,
  state,
  derived,
  showVectors,
  showVectorLabels,
}: CollisionTableSceneProps) {
  const metalTex = useMemo(() => getBrushedMetalTextures('#CBD5E1', 3, 2), []);
  const oakTex = useMemo(() => getOakWoodTextures(3, 1), []);
  const rubberTex = useMemo(() => getRubberTextures(), []);

  const is2D = params.mode === '2d-glancing';
  const surfaceY = 0.22;
  const puckY = surfaceY + 0.16;

  return (
    <group>
      {/* Air Track (1D) or Precision Air-Hockey Table (2D) */}
      <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
        <boxGeometry args={[11.6, 0.2, is2D ? 6.4 : 1.05]} />
        <meshStandardMaterial
          map={params.frictionEnabled ? rubberTex.map : metalTex.map}
          metalness={params.frictionEnabled ? 0.14 : 0.58}
          roughness={params.frictionEnabled ? 0.88 : 0.34}
          color={params.frictionEnabled ? '#475569' : '#94A3B8'}
        />
      </mesh>

      {/* Oak Cushion Rails for 2D Table */}
      {is2D && (
        <>
          <mesh position={[0, 0.26, 3.25]} castShadow>
            <boxGeometry args={[11.8, 0.24, 0.18]} />
            <meshStandardMaterial map={oakTex.map} roughness={0.58} color="#C89362" />
          </mesh>
          <mesh position={[0, 0.26, -3.25]} castShadow>
            <boxGeometry args={[11.8, 0.24, 0.18]} />
            <meshStandardMaterial map={oakTex.map} roughness={0.58} color="#C89362" />
          </mesh>
        </>
      )}

      {/* Puck / Cart 1 (Cerulean) */}
      <mesh position={[state.x1, puckY, state.z1]} castShadow receiveShadow>
        {is2D ? (
          <cylinderGeometry args={[derived.r1, derived.r1, 0.26, 32]} />
        ) : (
          <boxGeometry args={[derived.r1 * 2, 0.3, 0.54]} />
        )}
        <meshStandardMaterial
          map={metalTex.map}
          metalness={0.66}
          roughness={0.22}
          color="#38BDF8"
          emissive="#0369A1"
          emissiveIntensity={0.26}
        />
      </mesh>

      {/* Puck / Cart 2 (Coral / Amber) */}
      <mesh position={[state.x2, puckY, state.z2]} castShadow receiveShadow>
        {is2D ? (
          <cylinderGeometry args={[derived.r2, derived.r2, 0.26, 32]} />
        ) : (
          <boxGeometry args={[derived.r2 * 2, 0.3, 0.54]} />
        )}
        <meshStandardMaterial
          map={metalTex.map}
          metalness={0.66}
          roughness={0.22}
          color="#FB7185"
          emissive="#BE123C"
          emissiveIntensity={0.24}
        />
      </mesh>

      {/* Glowing System Center of Mass (CM) Marker */}
      <group position={[derived.xCm, puckY + 0.36, derived.zCm]}>
        <mesh>
          <octahedronGeometry args={[0.11, 0]} />
          <meshStandardMaterial color="#F59E0B" emissive="#D97706" emissiveIntensity={0.85} />
        </mesh>
        <Html position={[0, 0.22, 0]} center style={{ pointerEvents: 'none' }}>
          <div className="pointer-events-none select-none rounded bg-slate-950/80 px-1 py-0.5 text-[10px] text-amber-300 ring-1 ring-amber-400/40">
            <MathFormula latex={`\\text{CM}\\ (v_{\\text{cm}}=${Math.hypot(derived.vxCm, derived.vzCm).toFixed(2)})`} />
          </div>
        </Html>
      </group>

      {/* Schematic Momentum Vectors anchored at exact CoM of each Puck / Cart */}
      <VectorArrow3D
        origin={[state.x1, puckY, state.z1]}
        vector={[derived.p1x, 0, derived.p1z]}
        scale={0.15}
        color="#22D3EE"
        labelLatex={`\\vec{p}_1 = ${Math.hypot(derived.p1x, derived.p1z).toFixed(1)}`}
        labelOffset={[0, 0.22, 0]}
        visible={showVectors && Math.hypot(derived.p1x, derived.p1z) > 0.15}
        showLabel={showVectorLabels}
      />
      <VectorArrow3D
        origin={[state.x2, puckY, state.z2]}
        vector={[derived.p2x, 0, derived.p2z]}
        scale={0.15}
        color="#FB7185"
        labelLatex={`\\vec{p}_2 = ${Math.hypot(derived.p2x, derived.p2z).toFixed(1)}`}
        labelOffset={[0, -0.18, 0.22]}
        visible={showVectors && Math.hypot(derived.p2x, derived.p2z) > 0.15}
        showLabel={showVectorLabels}
      />
    </group>
  );
}
