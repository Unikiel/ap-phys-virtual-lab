import { useMemo } from 'react';
import type { KirchhoffDerived, KirchhoffParams } from '../../physics/unit11/kirchhoffNetwork';
import { getBrushedMetalTextures } from '../../materials/proceduralPbr';

interface KirchhoffSceneProps {
  params: KirchhoffParams;
  derived: KirchhoffDerived;
  phase1: number;
  phase2: number;
  phase3: number;
}

export function KirchhoffScene({
  params,
  derived,
  phase1,
  phase2,
  phase3,
}: KirchhoffSceneProps) {
  const brass = useMemo(() => getBrushedMetalTextures('#D4A359', 2, 2), []);

  const railY = 0.36;
  const xBat = -2.1;
  const xJunc = 0.4;
  const xRight = 2.05;
  const zTop = -1.15;
  const zBot = 1.15;

  // Potential elevation tower heights scaled cleanly to 0..1.6 m
  const hTop = Math.max(0.1, (derived.vNodeTopV / 24) * 1.65);
  const hMid = Math.max(0.08, (derived.vNodeMidV / 24) * 1.65);

  // Carrier beads strictly coaxial along trunk (I1), inner parallel R2 (I2), and outer parallel R3 (I3)
  const trunkBeads = useMemo(() => {
    const pts: [number, number, number][] = [];
    for (let i = 0; i < 8; i++) {
      const u = ((phase1 + i / 8) % 1 + 1) % 1;
      pts.push([xBat + u * (xJunc - xBat), railY, zTop]);
      pts.push([xJunc - u * (xJunc - xBat), railY, zBot]);
    }
    return pts;
  }, [phase1]);

  const branch2Beads = useMemo(() => {
    const pts: [number, number, number][] = [];
    for (let i = 0; i < 6; i++) {
      const u = ((phase2 + i / 6) % 1 + 1) % 1;
      pts.push([xJunc, railY, zTop + u * (zBot - zTop)]);
    }
    return pts;
  }, [phase2]);

  const branch3Beads = useMemo(() => {
    const pts: [number, number, number][] = [];
    for (let i = 0; i < 6; i++) {
      const u = ((phase3 + i / 6) % 1 + 1) % 1;
      pts.push([xRight, railY, zTop + u * (zBot - zTop)]);
    }
    return pts;
  }, [phase3]);

  return (
    <group key="kirchhoff-network">
      {/* Circuit Breadboard Base */}
      <mesh position={[0, 0.08, 0]} receiveShadow castShadow>
        <boxGeometry args={[5.4, 0.16, 3.2]} />
        <meshStandardMaterial color="#1E293B" roughness={0.62} metalness={0.48} />
      </mesh>

      {/* Copper Circuit Rails */}
      {/* Top & Bottom Main Rails spanning xBat -> xRight */}
      {[zTop, zBot].map((z) => (
        <mesh key={z} position={[(xBat + xRight) / 2, railY, z]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.026, 0.026, xRight - xBat, 16]} />
          <meshStandardMaterial color="#D97746" metalness={0.85} roughness={0.22} />
        </mesh>
      ))}
      {/* Vertical Branches at xBat, xJunc (R2), xRight (R3) */}
      {[xBat, xJunc, xRight].map((x) => (
        <mesh key={x} position={[x, railY, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.026, 0.026, zBot - zTop, 16]} />
          <meshStandardMaterial color="#D97746" metalness={0.85} roughness={0.22} />
        </mesh>
      ))}

      {/* DC Battery on Left Branch */}
      <group position={[xBat, railY + 0.08, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.24, 0.24, 0.95, 28]} />
          <meshStandardMaterial color="#334155" metalness={0.68} roughness={0.28} />
        </mesh>
        <mesh position={[0, 0, -0.4]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.248, 0.248, 0.15, 28]} />
          <meshStandardMaterial color="#FB7185" emissive="#E11D48" emissiveIntensity={0.4} />
        </mesh>
      </group>

      {/* Series Resistor R1 along Top Trunk */}
      <mesh position={[(xBat + xJunc) / 2, railY, zTop]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.13, 0.13, 0.72, 24]} />
        <meshStandardMaterial
          map={brass.map}
          color="#F59E0B"
          emissive="#EA580C"
          emissiveIntensity={Math.min(0.8, (derived.i1A * derived.vDrop1V) / 24)}
          metalness={0.55}
          roughness={0.32}
        />
      </mesh>

      {/* Parallel Resistor R2 on Middle Branch */}
      <mesh position={[xJunc, railY, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.13, 0.13, 0.75, 24]} />
        <meshStandardMaterial
          color="#38BDF8"
          emissive="#0284C7"
          emissiveIntensity={Math.min(0.8, (derived.i2A * derived.vDropParallelV) / 24)}
          metalness={0.55}
          roughness={0.32}
        />
      </mesh>

      {/* Parallel Resistor R3 on Right Branch */}
      <mesh position={[xRight, railY, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.13, 0.13, 0.75, 24]} />
        <meshStandardMaterial
          color="#34D399"
          emissive="#059669"
          emissiveIntensity={Math.min(0.8, (derived.i3A * derived.vDropParallelV) / 24)}
          metalness={0.55}
          roughness={0.32}
        />
      </mesh>

      {/* 3D Voltage Elevation Columns showing Kirchhoff Loop Potential Drops! */}
      <mesh position={[xBat, railY + hTop / 2, zTop]}>
        <cylinderGeometry args={[0.11, 0.11, hTop, 20]} />
        <meshPhysicalMaterial color="#FB7185" emissive="#E11D48" emissiveIntensity={0.35} transparent opacity={0.45} depthWrite={false} />
      </mesh>
      <mesh position={[xJunc, railY + hMid / 2, zTop]}>
        <cylinderGeometry args={[0.11, 0.11, hMid, 20]} />
        <meshPhysicalMaterial color="#FACC15" emissive="#CA8A04" emissiveIntensity={0.35} transparent opacity={0.45} depthWrite={false} />
      </mesh>
      <mesh position={[xRight, railY + hMid / 2, zTop]}>
        <cylinderGeometry args={[0.11, 0.11, hMid, 20]} />
        <meshPhysicalMaterial color="#FACC15" emissive="#CA8A04" emissiveIntensity={0.35} transparent opacity={0.45} depthWrite={false} />
      </mesh>

      {/* Animated Current Beads Splitting at Junction */}
      {trunkBeads.map((pos, idx) => (
        <mesh key={`t-${idx}`} position={pos}>
          <sphereGeometry args={[0.052, 12, 12]} />
          <meshStandardMaterial color="#FACC15" emissive="#CA8A04" emissiveIntensity={0.65} />
        </mesh>
      ))}
      {branch2Beads.map((pos, idx) => (
        <mesh key={`b2-${idx}`} position={pos}>
          <sphereGeometry args={[0.048, 12, 12]} />
          <meshStandardMaterial color="#38BDF8" emissive="#0284C7" emissiveIntensity={0.65} />
        </mesh>
      ))}
      {branch3Beads.map((pos, idx) => (
        <mesh key={`b3-${idx}`} position={pos}>
          <sphereGeometry args={[0.048, 12, 12]} />
          <meshStandardMaterial color="#34D399" emissive="#059669" emissiveIntensity={0.65} />
        </mesh>
      ))}

      {/* Subtle Voltage Base Reference Marker */}
      <mesh position={[xBat, railY + 0.04, zBot]}>
        <cylinderGeometry args={[0.09, 0.09, 0.08, 16]} />
        <meshStandardMaterial color="#64748B" />
      </mesh>
      <mesh position={[xJunc, railY + 0.04, zBot]}>
        <cylinderGeometry args={[0.09, 0.09, 0.08, 16]} />
        <meshStandardMaterial color="#64748B" />
      </mesh>
      {/* Keep params referenced cleanly */}
      {params.emfV < 0 && null}
    </group>
  );
}
