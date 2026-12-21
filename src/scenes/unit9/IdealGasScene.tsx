import { useMemo } from 'react';
import * as THREE from 'three';
import {
  CHAMBER_MAX_H,
  CHAMBER_RADIUS,
  getPistonY,
  type IdealGasDerived,
  type IdealGasParams,
  type IdealGasState,
} from '../../physics/unit9/idealGas';
import { getBrushedMetalTextures } from '../../materials/proceduralPbr';
import { VectorArrow3D } from '../VectorArrow3D';

interface IdealGasSceneProps {
  params: IdealGasParams;
  state: IdealGasState;
  derived: IdealGasDerived;
  showVectors: boolean;
  showVectorLabels: boolean;
}

function tempToColor(tempK: number): string {
  const u = Math.max(0, Math.min(1, (tempK - 180) / 520));
  const c = new THREE.Color().setHSL(0.56 - u * 0.52, 0.85, 0.58);
  return `#${c.getHexString()}`;
}

export function IdealGasScene({
  params,
  state,
  derived,
  showVectors,
  showVectorLabels,
}: IdealGasSceneProps) {
  const metal = useMemo(() => getBrushedMetalTextures('#CBD5E1', 2, 2), []);
  const brass = useMemo(() => getBrushedMetalTextures('#D4A359', 2, 2), []);

  const pistonY = getPistonY(derived.vL);
  const molColor = tempToColor(derived.tempK);
  const isHeating = derived.heatQKJ > 0.05;
  const isCooling = derived.heatQKJ < -0.05;
  const isLocked = params.processMode === 'isochoric';
  const isAdiabatic = params.processMode === 'adiabatic';

  return (
    <group key="ideal-gas-chamber">
      {/* Thermal Reservoir Base Plate */}
      <mesh position={[0, 0.09, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[CHAMBER_RADIUS + 0.22, CHAMBER_RADIUS + 0.28, 0.18, 48]} />
        <meshStandardMaterial
          color={isAdiabatic ? '#475569' : isHeating ? '#EA580C' : isCooling ? '#0284C7' : '#334155'}
          emissive={isAdiabatic ? '#000000' : isHeating ? '#C2410C' : isCooling ? '#0369A1' : '#000000'}
          emissiveIntensity={isAdiabatic ? 0 : 0.45}
          metalness={0.68}
          roughness={0.3}
        />
      </mesh>

      {/* Transparent Glass Cylinder Wall (open-ended, depthWrite=false) */}
      <mesh position={[0, 0.18 + CHAMBER_MAX_H / 2, 0]}>
        <cylinderGeometry args={[CHAMBER_RADIUS, CHAMBER_RADIUS, CHAMBER_MAX_H, 48, 1, true]} />
        <meshPhysicalMaterial
          color={isAdiabatic ? '#94A3B8' : '#E0F2FE'}
          transparent
          opacity={isAdiabatic ? 0.34 : 0.18}
          roughness={0.08}
          metalness={0.08}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Top Cylinder Flange Ring */}
      <mesh position={[0, 0.18 + CHAMBER_MAX_H, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[CHAMBER_RADIUS, 0.045, 16, 48]} />
        <meshStandardMaterial map={metal.map} metalness={0.82} roughness={0.25} />
      </mesh>

      {/* Movable Machined Piston Head & Rod */}
      <group position={[0, 0.18 + pistonY, 0]}>
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[CHAMBER_RADIUS - 0.025, CHAMBER_RADIUS - 0.025, 0.16, 48]} />
          <meshStandardMaterial map={metal.map} metalness={0.84} roughness={0.22} color="#CBD5E1" />
        </mesh>
        {/* Rubber O-Ring Seal */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[CHAMBER_RADIUS - 0.02, 0.028, 12, 48]} />
          <meshStandardMaterial color="#1E293B" roughness={0.85} />
        </mesh>
        {/* Stainless Piston Shaft */}
        <mesh position={[0, 0.62, 0]} castShadow>
          <cylinderGeometry args={[0.075, 0.075, 1.15, 24]} />
          <meshStandardMaterial color="#E2E8F0" metalness={0.9} roughness={0.18} />
        </mesh>
        {/* Top Load Plate */}
        <mesh position={[0, 1.18, 0]} castShadow>
          <cylinderGeometry args={[0.42, 0.42, 0.08, 32]} />
          <meshStandardMaterial map={brass.map} metalness={0.82} roughness={0.26} />
        </mesh>
        {/* Isochoric Steel Lock Pins when piston is locked */}
        {isLocked &&
          [-1, 1].map((side) => (
            <mesh key={side} position={[side * (CHAMBER_RADIUS + 0.08), 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.055, 0.055, 0.28, 16]} />
              <meshStandardMaterial color="#F59E0B" metalness={0.8} roughness={0.28} />
            </mesh>
          ))}
      </group>

      {/* 64 Live Kinetic Gas Molecules (speed ∝ sqrt(T), color-mapped by T) */}
      {state.particles.map((pt, idx) => (
        <mesh key={idx} position={[pt.x, 0.18 + pt.y, pt.z]}>
          <sphereGeometry args={[0.055, 14, 14]} />
          <meshStandardMaterial
            color={molColor}
            emissive={molColor}
            emissiveIntensity={0.45}
            roughness={0.2}
            metalness={0.25}
          />
        </mesh>
      ))}

      {/* Internal Gas Pressure Force Vector on Piston Face */}
      <VectorArrow3D
        origin={[0, 0.18 + pistonY, 0]}
        vector={[0, derived.pKPa, 0]}
        scale={0.0045}
        minLength={0.45}
        maxLength={1.45}
        color="#38BDF8"
        labelLatex={`P = ${derived.pKPa.toFixed(1)}\\text{ kPa}`}
        labelOffset={[0.68, 0.1, 0]}
        visible={showVectors}
        showLabel={showVectorLabels}
      />
    </group>
  );
}
