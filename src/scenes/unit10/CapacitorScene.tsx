import { useMemo } from 'react';
import type { CapacitorDerived, CapacitorParams } from '../../physics/unit10/capacitorLab';
import { getBrushedMetalTextures } from '../../materials/proceduralPbr';
import { VectorArrow3D } from '../VectorArrow3D';

interface CapacitorSceneProps {
  params: CapacitorParams;
  derived: CapacitorDerived;
  chargeFlowRate?: number; // signed dQ/dt indicator for live wire current pulses when connected
  flowPhase?: number;
  showVectors: boolean;
  showVectorLabels: boolean;
}

export function CapacitorScene({
  params,
  derived,
  chargeFlowRate = 0,
  flowPhase = 0,
  showVectors,
  showVectorLabels,
}: CapacitorSceneProps) {
  const copper = useMemo(() => getBrushedMetalTextures('#D97746', 2, 2), []);
  const metal = useMemo(() => getBrushedMetalTextures('#CBD5E1', 2, 2), []);

  // Physical dimensions mapped cleanly to 3D studio units
  const plateSide = 1.15 + Math.sqrt(params.plateAreaCm2 / 200) * 0.72;
  const gap = 0.42 + (params.plateSepMm / 18) * 1.15;
  const centerY = 1.55;
  const topY = centerY + gap / 2;
  const botY = centerY - gap / 2;
  const hasDielectric = params.dielectricKappa > 1.02;

  const dielectricTint =
    params.dielectricKappa < 2.6
      ? '#FDE047'
      : params.dielectricKappa < 4.5
        ? '#38BDF8'
        : '#C084FC';

  // Surface charge indicators proportional to |Q|
  const chargeGlow = Math.min(1, derived.chargePC / 900);

  const zPos = -0.22; // Dedicated rear wire plane for Positive (+V) terminal, switch & top plate
  const zNeg = 0.22; // Dedicated front wire plane for Negative (GND) terminal & bottom plate
  const batX = -2.05;
  const batRightX = batX + 0.24; // -1.81
  const switchPostX = -1.42;
  const switchPostY = 1.13;
  const negCornerX = -1.56;
  const batNegY = 0.36;
  const plateLeftX = -plateSide / 2;
  const topLeadY = topY + 0.045;
  const botLeadY = botY - 0.045;
  const topHorizLen = Math.max(0.12, plateLeftX - switchPostX);
  const topVertLen = Math.max(0.05, Math.abs(topLeadY - switchPostY));
  const botStubLen = Math.max(0.05, negCornerX - batRightX);
  const botVertLen = Math.max(0.05, Math.abs(botLeadY - batNegY));
  const botHorizLen = Math.max(0.12, plateLeftX - negCornerX);
  const showFlow = params.batteryConnected && Math.abs(chargeFlowRate) > 0.05;
  const flowDir = chargeFlowRate >= 0 ? 1 : -1;

  return (
    <group key="parallel-capacitor">
      {/* Optical Lab Base Plate */}
      <mesh position={[-0.2, 0.08, 0]} receiveShadow castShadow>
        <boxGeometry args={[5.0, 0.16, 2.7]} />
        <meshStandardMaterial color="#1E293B" roughness={0.6} metalness={0.55} />
      </mesh>

      {/* Insulating Support Column under Lower Plate */}
      <mesh position={[0, botY / 2, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.16, Math.max(0.2, botY - 0.1), 24]} />
        <meshStandardMaterial color="#475569" roughness={0.5} metalness={0.5} />
      </mesh>

      {/* Bottom Negative Plate (-Q) */}
      <mesh position={[0, botY - 0.045, 0]} castShadow receiveShadow>
        <boxGeometry args={[plateSide, 0.09, plateSide]} />
        <meshStandardMaterial
          map={copper.map}
          color="#60A5FA"
          emissive="#0284C7"
          emissiveIntensity={0.12 + chargeGlow * 0.4}
          metalness={0.78}
          roughness={0.24}
        />
      </mesh>

      {/* Top Positive Plate (+Q) */}
      <mesh position={[0, topY + 0.045, 0]} castShadow receiveShadow>
        <boxGeometry args={[plateSide, 0.09, plateSide]} />
        <meshStandardMaterial
          map={copper.map}
          color="#FB7185"
          emissive="#E11D48"
          emissiveIntensity={0.12 + chargeGlow * 0.45}
          metalness={0.78}
          roughness={0.24}
        />
      </mesh>

      {/* Slide-in Translucent Dielectric Slab */}
      {hasDielectric && (
        <mesh position={[0, centerY, 0]}>
          <boxGeometry args={[plateSide * 0.96, gap - 0.04, plateSide * 0.96]} />
          <meshPhysicalMaterial
            color={dielectricTint}
            transparent
            opacity={0.26 + Math.min(0.22, (params.dielectricKappa - 1) * 0.04)}
            roughness={0.1}
            metalness={0.05}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Side DC Battery Pack & Physical Knife Switch (Left side, separated + / - Z planes) */}
      <group position={[batX, 0.65, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.48, 0.96, 0.72]} />
          <meshStandardMaterial color="#334155" metalness={0.65} roughness={0.32} />
        </mesh>
        {/* Positive Red Terminal Cap (Rear plane zPos) */}
        <mesh position={[0, 0.52, zPos]} castShadow>
          <cylinderGeometry args={[0.085, 0.085, 0.08, 18]} />
          <meshStandardMaterial color="#FB7185" metalness={0.5} roughness={0.3} />
        </mesh>
        {/* Negative Blue Terminal Cap (Front plane zNeg) */}
        <mesh position={[0.24, batNegY - 0.65, zNeg]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.06, 0.06, 0.08, 16]} />
          <meshStandardMaterial color="#38BDF8" metalness={0.6} roughness={0.28} />
        </mesh>
        {/* Switch Hinge Post on Battery (+ plane zPos) */}
        <mesh position={[0.24, switchPostY - 0.65, zPos]} castShadow>
          <cylinderGeometry args={[0.04, 0.04, 0.07, 16]} />
          <meshStandardMaterial color="#D4A359" metalness={0.85} roughness={0.24} />
        </mesh>
        {/* Physical Knife Switch Arm (hinged at batRightX, lands cleanly on switchPostX at zPos) */}
        <group
          position={[0.24, switchPostY - 0.65, zPos]}
          rotation={[0, 0, params.batteryConnected ? 0 : 0.72]}
        >
          <mesh position={[(switchPostX - batRightX) / 2, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.024, 0.024, switchPostX - batRightX, 14]} />
            <meshStandardMaterial
              color={params.batteryConnected ? '#34D399' : '#F59E0B'}
              metalness={0.85}
              roughness={0.2}
            />
          </mesh>
        </group>
      </group>

      {/* Positive (+V) Copper Lead Path — Strictly on Rear Plane z = zPos (-0.22) */}
      <group>
        {/* Switch Contact Post & Insulating Stand */}
        <mesh position={[switchPostX, switchPostY / 2 + 0.08, zPos]} castShadow>
          <cylinderGeometry args={[0.032, 0.045, switchPostY - 0.16, 16]} />
          <meshStandardMaterial color="#334155" metalness={0.45} roughness={0.5} />
        </mesh>
        <mesh position={[switchPostX, switchPostY, zPos]} castShadow>
          <cylinderGeometry args={[0.045, 0.045, 0.08, 16]} />
          <meshStandardMaterial color="#D4A359" metalness={0.85} roughness={0.24} />
        </mesh>
        {/* Top Vertical Riser (Switch Post -> Top Plate Height) */}
        <mesh position={[switchPostX, (switchPostY + topLeadY) / 2, zPos]} castShadow>
          <cylinderGeometry args={[0.022, 0.022, topVertLen, 14]} />
          <meshStandardMaterial map={metal.map} metalness={0.85} roughness={0.22} color="#F59E0B" />
        </mesh>
        {/* Top Corner Elbow */}
        <mesh position={[switchPostX, topLeadY, zPos]}>
          <sphereGeometry args={[0.03, 14, 14]} />
          <meshStandardMaterial color="#F59E0B" metalness={0.85} roughness={0.22} />
        </mesh>
        {/* Top Horizontal Busbar (Riser -> Top Plate Edge) */}
        <mesh position={[(switchPostX + plateLeftX) / 2, topLeadY, zPos]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.022, 0.022, topHorizLen, 14]} />
          <meshStandardMaterial map={metal.map} metalness={0.85} roughness={0.22} color="#F59E0B" />
        </mesh>

        {/* Live Charge-Transfer Carrier Pulses on Connected Top Lead */}
        {showFlow &&
          [0, 0.33, 0.66].map((offset, idx) => {
            const u = (((flowPhase * flowDir + offset) % 1) + 1) % 1;
            const px = switchPostX + u * topHorizLen;
            return (
              <mesh key={`cf-${idx}`} position={[px, topLeadY, zPos]}>
                <sphereGeometry args={[0.044, 14, 14]} />
                <meshStandardMaterial
                  color="#34D399"
                  emissive="#10B981"
                  emissiveIntensity={0.9}
                />
              </mesh>
            );
          })}
      </group>

      {/* Negative (GND) Copper Lead Path — Strictly on Front Plane z = zNeg (+0.22), Zero Clipping */}
      <group>
        {/* Lower Horizontal Stub from Battery Negative Terminal to Corner */}
        <mesh position={[(batRightX + negCornerX) / 2, batNegY, zNeg]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.022, 0.022, botStubLen, 14]} />
          <meshStandardMaterial map={metal.map} metalness={0.85} roughness={0.22} color="#38BDF8" />
        </mesh>
        <mesh position={[negCornerX, batNegY, zNeg]}>
          <sphereGeometry args={[0.03, 14, 14]} />
          <meshStandardMaterial color="#38BDF8" metalness={0.85} roughness={0.22} />
        </mesh>
        {/* Bottom Vertical Riser (Battery Negative -> Bottom Plate Height) */}
        <mesh position={[negCornerX, (batNegY + botLeadY) / 2, zNeg]} castShadow>
          <cylinderGeometry args={[0.022, 0.022, botVertLen, 14]} />
          <meshStandardMaterial map={metal.map} metalness={0.85} roughness={0.22} color="#38BDF8" />
        </mesh>
        <mesh position={[negCornerX, botLeadY, zNeg]}>
          <sphereGeometry args={[0.03, 14, 14]} />
          <meshStandardMaterial color="#38BDF8" metalness={0.85} roughness={0.22} />
        </mesh>
        {/* Bottom Horizontal Busbar (Riser -> Bottom Plate Edge) */}
        <mesh position={[(negCornerX + plateLeftX) / 2, botLeadY, zNeg]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.022, 0.022, botHorizLen, 14]} />
          <meshStandardMaterial map={metal.map} metalness={0.85} roughness={0.22} color="#38BDF8" />
        </mesh>
      </group>

      {/* Uniform 3D Electric Field Vectors Between Plates (+ top -> - bottom) */}
      {[-0.45, 0, 0.45].map((ox) =>
        [-0.35, 0.35].map((oz) => (
          <VectorArrow3D
            key={`${ox}-${oz}`}
            origin={[ox, topY - 0.04, oz]}
            vector={[0, -derived.fieldKVPerM, 0]}
            scale={(gap - 0.12) / Math.max(derived.fieldKVPerM, 0.5)}
            minLength={Math.max(0.22, gap - 0.12)}
            maxLength={Math.max(0.25, gap - 0.1)}
            color="#FACC15"
            labelLatex={
              ox === 0 && oz === 0.35
                ? `|\\vec{E}| = ${derived.fieldKVPerM.toFixed(2)}\\text{ kV/m}`
                : undefined
            }
            labelOffset={[0.68, 0.12, 0]}
            visible={showVectors && derived.fieldKVPerM > 0.02}
            showLabel={showVectorLabels}
          />
        )),
      )}
    </group>
  );
}
