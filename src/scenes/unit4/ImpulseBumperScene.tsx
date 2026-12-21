import { useMemo } from 'react';
import {
  BUMPER_FACE_X,
  type ImpulseBumperDerived,
  type ImpulseBumperParams,
  type ImpulseBumperState,
} from '../../physics/unit4/impulseBumper';
import {
  getBrushedMetalTextures,
  getOakWoodTextures,
  getRubberTextures,
} from '../../materials/proceduralPbr';
import { HelicalSpring3D } from '../HelicalSpring3D';
import { VectorArrow3D } from '../VectorArrow3D';

interface ImpulseBumperSceneProps {
  params: ImpulseBumperParams;
  state: ImpulseBumperState;
  derived: ImpulseBumperDerived;
  showVectors: boolean;
  showVectorLabels: boolean;
}

export function ImpulseBumperScene({
  params,
  state,
  derived,
  showVectors,
  showVectorLabels,
}: ImpulseBumperSceneProps) {
  const metalTex = useMemo(() => getBrushedMetalTextures('#CBD5E1', 3, 1), []);
  const oakTex = useMemo(() => getOakWoodTextures(2, 1), []);
  const rubberTex = useMemo(() => getRubberTextures(), []);

  const wallX = BUMPER_FACE_X + 0.95;
  const bumperTipX = BUMPER_FACE_X + derived.compression;
  const cartLen = 0.72;
  const cartCenterX = state.x - cartLen * 0.5;
  const cartY = 0.44;

  const stressRatio = Math.min(1, Math.abs(derived.wallForce) / Math.max(derived.analyticalPeakForce, 10));

  return (
    <group>
      {/* Brushed Aluminum Air Track */}
      <mesh position={[1.7, 0.16, 0]} castShadow receiveShadow>
        <boxGeometry args={[7.4, 0.18, 0.78]} />
        <meshStandardMaterial
          map={params.frictionEnabled ? rubberTex.map : metalTex.map}
          metalness={params.frictionEnabled ? 0.15 : 0.68}
          roughness={params.frictionEnabled ? 0.88 : 0.3}
          color={params.frictionEnabled ? '#475569' : '#B8C7D9'}
        />
      </mesh>

      {/* Solid Oak Force-Sensor Barrier Wall */}
      <mesh position={[wallX, 0.58, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.28, 1.05, 0.96]} />
        <meshStandardMaterial map={oakTex.map} roughness={0.58} color="#C89362" />
      </mesh>

      {/* Luminous Force Gauge Bar mounted atop the wall */}
      <mesh position={[wallX, 1.2 + stressRatio * 0.45, 0]}>
        <boxGeometry args={[0.16, 0.12 + stressRatio * 0.9, 0.16]} />
        <meshStandardMaterial
          color={stressRatio > 0.5 ? '#FB7185' : '#34D399'}
          emissive={stressRatio > 0.5 ? '#E11D48' : '#10B981'}
          emissiveIntensity={0.45 + stressRatio * 0.6}
        />
      </mesh>

      {/* Compressing Force-Sensor Bumper Spring & Contact Plate */}
      <HelicalSpring3D
        startX={bumperTipX + 0.04}
        endX={wallX - 0.14}
        y={cartY}
        radius={0.11}
        tubeRadius={0.022}
        coils={8}
        color={params.dampingEnabled ? '#F97316' : '#E8EEF5'}
        metalness={params.dampingEnabled ? 0.42 : 0.88}
        roughness={0.18}
        showCollars={false}
      />
      <mesh position={[bumperTipX + 0.025, cartY, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.16, 0.16, 0.05, 24]} />
        <meshStandardMaterial
          color={stressRatio > 0.1 ? '#FB7185' : '#F59E0B'}
          emissive={stressRatio > 0.1 ? '#E11D48' : '#B45309'}
          emissiveIntensity={0.25 + stressRatio * 0.6}
          metalness={0.75}
          roughness={0.22}
        />
      </mesh>

      {/* Gliding Impact Cart */}
      <group position={[cartCenterX, cartY, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[cartLen, 0.3, 0.46]} />
          <meshStandardMaterial
            map={metalTex.map}
            metalness={0.65}
            roughness={0.24}
            color="#38BDF8"
            emissive="#0369A1"
            emissiveIntensity={0.24}
          />
        </mesh>
      </group>

      {/* Schematic Momentum p and Wall Impact Force F_wall Vectors anchored at Cart CoM */}
      <VectorArrow3D
        origin={[cartCenterX, cartY, 0]}
        vector={[derived.momentum, 0, 0]}
        scale={0.15}
        color="#22D3EE"
        labelLatex={`\\vec{p} = ${derived.momentum.toFixed(2)}\\text{ kg}\\cdot\\text{m/s}`}
        labelOffset={[0, 0.22, 0]}
        visible={showVectors}
        showLabel={showVectorLabels}
      />
      <VectorArrow3D
        origin={[cartCenterX, cartY, 0]}
        vector={[derived.wallForce, 0, 0]}
        scale={0.016}
        minLength={0.6}
        color="#FB7185"
        labelLatex={`\\vec{F}_{\\text{wall}} = ${Math.abs(derived.wallForce).toFixed(1)}\\text{ N}`}
        labelOffset={[-0.15, -0.22, 0]}
        visible={showVectors && Math.abs(derived.wallForce) > 0.5}
        showLabel={showVectorLabels}
      />
    </group>
  );
}
