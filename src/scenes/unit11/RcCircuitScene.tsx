import { useMemo } from 'react';
import type { RcCircuitDerived, RcCircuitParams } from '../../physics/unit11/rcCircuit';

interface RcCircuitSceneProps {
  params: RcCircuitParams;
  derived: RcCircuitDerived;
  carrierPhase: number;
}

export function RcCircuitScene({ params, derived, carrierPhase }: RcCircuitSceneProps) {
  const railY = 0.38;
  const halfW = 1.9;
  const halfD = 1.1;
  const isCharging = params.switchMode === 'charge';
  const fill = derived.chargeFraction;

  // Beads moving around RC loop at speed proportional to instantaneous current I(t)
  const beads = useMemo(() => {
    const pts: [number, number, number][] = [];
    const count = 14;
    for (let i = 0; i < count; i++) {
      const u = ((carrierPhase + i / count) % 1 + 1) % 1;
      const topLen = halfW * 2;
      const sideLen = halfD * 2;
      const perim = 2 * (topLen + sideLen);
      let d = u * perim;
      if (d < topLen) pts.push([-halfW + d, railY, -halfD]);
      else if (d < topLen + sideLen) pts.push([halfW, railY, -halfD + (d - topLen)]);
      else if (d < topLen * 2 + sideLen)
        pts.push([halfW - (d - topLen - sideLen), railY, halfD]);
      else pts.push([-halfW, railY, halfD - (d - topLen * 2 - sideLen)]);
    }
    return pts;
  }, [carrierPhase]);

  return (
    <group key="rc-circuit-board">
      {/* Circuit Breadboard Base */}
      <mesh position={[0, 0.08, 0]} receiveShadow castShadow>
        <boxGeometry args={[4.9, 0.16, 3.1]} />
        <meshStandardMaterial color="#1E293B" roughness={0.62} metalness={0.48} />
      </mesh>

      {/* Copper Loop Rails */}
      {[-halfD, halfD].map((z) => (
        <mesh key={z} position={[0, railY, z]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.026, 0.026, halfW * 2, 16]} />
          <meshStandardMaterial color="#D97746" metalness={0.85} roughness={0.22} />
        </mesh>
      ))}
      {[-halfW, halfW].map((x) => (
        <mesh key={x} position={[x, railY, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.026, 0.026, halfD * 2, 16]} />
          <meshStandardMaterial color="#D97746" metalness={0.85} roughness={0.22} />
        </mesh>
      ))}

      {/* Battery Pack (Active in Charge Mode, Bypassed in Discharge Mode) */}
      <group position={[-halfW, railY + 0.08, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.25, 0.25, 0.96, 28]} />
          <meshStandardMaterial
            color={isCharging ? '#334155' : '#1E293B'}
            metalness={0.65}
            roughness={0.3}
          />
        </mesh>
        <mesh position={[0, 0, -0.4]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.258, 0.258, 0.15, 28]} />
          <meshStandardMaterial
            color={isCharging ? '#FB7185' : '#64748B'}
            emissive={isCharging ? '#E11D48' : '#000000'}
            emissiveIntensity={0.4}
          />
        </mesh>
      </group>

      {/* Physical SPDT Knife Switch on Top Rail */}
      <group position={[-0.75, railY + 0.08, -halfD]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.07, 0.08, 0.12, 18]} />
          <meshStandardMaterial color="#D4A359" metalness={0.85} roughness={0.24} />
        </mesh>
        <group rotation={[0, isCharging ? 0 : -0.6, 0]}>
          <mesh position={[0.28, 0.04, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.024, 0.024, 0.56, 14]} />
            <meshStandardMaterial
              color={isCharging ? '#34D399' : '#F59E0B'}
              metalness={0.86}
              roughness={0.2}
            />
          </mesh>
        </group>
      </group>

      {/* Series Ceramic Resistor R on Top Right */}
      <mesh position={[0.65, railY, -halfD]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.14, 0.14, 0.85, 24]} />
        <meshStandardMaterial
          color="#F59E0B"
          emissive="#EA580C"
          emissiveIntensity={Math.min(0.85, Math.abs(derived.currentMA) / 14)}
          metalness={0.5}
          roughness={0.34}
        />
      </mesh>

      {/* Live Parallel-Plate Capacitor C on Right Rail (glows proportionally to V_C / E) */}
      <group position={[halfW, railY + 0.35, 0]}>
        {/* Upper Positive Plate */}
        <mesh position={[0, 0, -0.22]} castShadow>
          <boxGeometry args={[0.88, 0.82, 0.07]} />
          <meshStandardMaterial
            color="#FB7185"
            emissive="#E11D48"
            emissiveIntensity={0.1 + fill * 0.75}
            metalness={0.78}
            roughness={0.24}
          />
        </mesh>
        {/* Lower Negative Plate */}
        <mesh position={[0, 0, 0.22]} castShadow>
          <boxGeometry args={[0.88, 0.82, 0.07]} />
          <meshStandardMaterial
            color="#38BDF8"
            emissive="#0284C7"
            emissiveIntensity={0.1 + fill * 0.75}
            metalness={0.78}
            roughness={0.24}
          />
        </mesh>
        {/* Stored Electric Field Energy Core Glow */}
        {fill > 0.02 && (
          <mesh>
            <boxGeometry args={[0.82, 0.76 * fill, 0.34]} />
            <meshPhysicalMaterial
              color="#34D399"
              emissive="#10B981"
              emissiveIntensity={0.55}
              transparent
              opacity={0.22 + fill * 0.32}
              depthWrite={false}
            />
          </mesh>
        )}
      </group>

      {/* Animated Current Carrier Beads (speed drops smoothly to 0 as capacitor fills/empties!) */}
      {Math.abs(derived.currentMA) > 0.04 &&
        beads.map((pos, idx) => (
          <mesh key={idx} position={pos}>
            <sphereGeometry args={[0.048, 12, 12]} />
            <meshStandardMaterial
              color={derived.currentMA >= 0 ? '#38BDF8' : '#F59E0B'}
              emissive={derived.currentMA >= 0 ? '#0284C7' : '#D97706'}
              emissiveIntensity={0.65}
            />
          </mesh>
        ))}
    </group>
  );
}
