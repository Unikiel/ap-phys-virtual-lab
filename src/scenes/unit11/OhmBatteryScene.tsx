import { useMemo } from 'react';
import {
  WIRE_MATERIALS,
  type OhmBatteryDerived,
  type OhmBatteryParams,
} from '../../physics/unit11/ohmBattery';
import { getBrushedMetalTextures } from '../../materials/proceduralPbr';

interface OhmBatterySceneProps {
  params: OhmBatteryParams;
  derived: OhmBatteryDerived;
  phase: number;
}

function sampleRectLoop(u: number, halfW: number, halfD: number, y: number): [number, number, number] {
  // Perimeter clockwise (conventional current + -> top -> right resistor -> bottom -> -)
  const topLen = halfW * 2;
  const sideLen = halfD * 2;
  const perim = 2 * (topLen + sideLen);
  let d = (((u % 1) + 1) % 1) * perim;

  if (d < topLen) return [-halfW + d, y, -halfD];
  d -= topLen;
  if (d < sideLen) return [halfW, y, -halfD + d];
  d -= sideLen;
  if (d < topLen) return [halfW - d, y, halfD];
  d -= topLen;
  return [-halfW, y, halfD - d];
}

export function OhmBatteryScene({ params, derived, phase }: OhmBatterySceneProps) {
  const metal = useMemo(() => getBrushedMetalTextures('#CBD5E1', 2, 2), []);

  const halfW = 1.85;
  const halfD = 1.15;
  const railY = 0.42;
  const mat = WIRE_MATERIALS[params.material];

  // Physical wire specimen geometry scaled live from L and A
  const specLen = 0.55 + (params.wireLengthM / 4.0) * 1.45;
  const specRad = 0.045 + Math.sqrt(params.wireAreaMm2) * 0.055;
  const heatGlow = Math.min(1, derived.loadPowerW / 32);

  const carrierPositions = useMemo(() => {
    const count = 20;
    const list: [number, number, number][] = [];
    for (let i = 0; i < count; i++) {
      list.push(sampleRectLoop(phase + i / count, halfW, halfD, railY));
    }
    return list;
  }, [phase]);

  return (
    <group key="ohm-battery-board">
      {/* Slate Lab Circuit Breadboard Base */}
      <mesh position={[0, 0.08, 0]} receiveShadow castShadow>
        <boxGeometry args={[4.8, 0.16, 3.1]} />
        <meshStandardMaterial color="#1E293B" roughness={0.62} metalness={0.48} />
      </mesh>

      {/* 3D Copper Busbar Rails */}
      <mesh position={[0, railY, -halfD]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.028, 0.028, halfW * 2, 16]} />
        <meshStandardMaterial color="#D97746" metalness={0.85} roughness={0.22} />
      </mesh>
      <mesh position={[0, railY, halfD]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.028, 0.028, halfW * 2, 16]} />
        <meshStandardMaterial color="#D97746" metalness={0.85} roughness={0.22} />
      </mesh>
      <mesh position={[-halfW, railY, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.028, 0.028, halfD * 2, 16]} />
        <meshStandardMaterial color="#D97746" metalness={0.85} roughness={0.22} />
      </mesh>
      <mesh position={[halfW, railY, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.028, 0.028, halfD * 2, 16]} />
        <meshStandardMaterial color="#D97746" metalness={0.85} roughness={0.22} />
      </mesh>

      {/* 4 Brass Binding Posts */}
      {[
        [-halfW, -halfD],
        [halfW, -halfD],
        [halfW, halfD],
        [-halfW, halfD],
      ].map(([px, pz], idx) => (
        <mesh key={idx} position={[px, railY / 2 + 0.08, pz]} castShadow>
          <cylinderGeometry args={[0.075, 0.09, railY + 0.06, 20]} />
          <meshStandardMaterial color="#D4A359" metalness={0.82} roughness={0.26} />
        </mesh>
      ))}

      {/* Real Battery Cell (EMF + Internal Resistance core) on Left Rail */}
      <group position={[-halfW, railY + 0.06, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.26, 0.26, 1.05, 32]} />
          <meshStandardMaterial color="#334155" metalness={0.68} roughness={0.28} />
        </mesh>
        {/* Positive Red Band (-z end) */}
        <mesh position={[0, 0, -0.44]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.268, 0.268, 0.16, 32]} />
          <meshStandardMaterial color="#FB7185" emissive="#E11D48" emissiveIntensity={0.35} />
        </mesh>
        {/* Internal Resistance Heating Ring */}
        {params.internalROhm > 0.05 && (
          <mesh position={[0, 0, 0.18]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.275, 0.275, 0.22, 32]} />
            <meshStandardMaterial
              color="#F59E0B"
              emissive="#EA580C"
              emissiveIntensity={Math.min(1, derived.internalPowerW / 16)}
              metalness={0.5}
              roughness={0.35}
            />
          </mesh>
        )}
      </group>

      {/* Physically Resizing Cylindrical Wire Resistor Specimen on Right Rail */}
      <group position={[halfW, railY, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[specRad, specRad, specLen, 32]} />
          <meshStandardMaterial
            map={metal.map}
            color={mat.color}
            emissive="#EA580C"
            emissiveIntensity={heatGlow * 0.85}
            metalness={params.material === 'carbon' ? 0.25 : 0.78}
            roughness={params.material === 'carbon' ? 0.65 : 0.24}
          />
        </mesh>
        {/* End Mounting Clamps */}
        {[-specLen / 2, specLen / 2].map((cz, idx) => (
          <mesh key={idx} position={[0, 0, cz]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[specRad + 0.03, specRad + 0.03, 0.07, 24]} />
            <meshStandardMaterial color="#D4A359" metalness={0.85} roughness={0.24} />
          </mesh>
        ))}
      </group>

      {/* Animated Conventional Current Charge Carriers (Speed ∝ I) */}
      {carrierPositions.map((pos, idx) => (
        <mesh key={idx} position={[pos[0], pos[1] + 0.06, pos[2]]}>
          <sphereGeometry args={[0.055, 14, 14]} />
          <meshStandardMaterial
            color="#38BDF8"
            emissive="#0284C7"
            emissiveIntensity={0.65}
          />
        </mesh>
      ))}
    </group>
  );
}
