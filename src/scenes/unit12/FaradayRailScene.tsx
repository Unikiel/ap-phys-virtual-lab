import { useMemo } from 'react';
import { Line } from '@react-three/drei';
import { VectorArrow3D } from '../VectorArrow3D';
import {
  RAIL_X_MAX,
  type FaradayRailDerived,
  type FaradayRailParams,
  type FaradayRailState,
} from '../../physics/unit12/faradayRail';

interface FaradayRailSceneProps {
  params: FaradayRailParams;
  state: FaradayRailState;
  derived: FaradayRailDerived;
  carrierPhase: number;
  showVectors: boolean;
  showVectorLabels: boolean;
}

export function FaradayRailScene({
  params,
  state,
  derived,
  carrierPhase,
  showVectors,
  showVectorLabels,
}: FaradayRailSceneProps) {
  const xOrigin = -2.0; // world X corresponding to x = 0 (left resistor end)
  const railLength = RAIL_X_MAX + 0.35;
  const railY = 0.42;
  const halfW = params.railWidthM / 2;
  const barWorldX = xOrigin + state.x;

  // Uniform vertical B-field arrows across the rail table
  const bFieldCoords = useMemo(() => {
    const pts: [number, number][] = [];
    for (const x of [-1.5, -0.5, 0.5, 1.5]) {
      for (const z of [-0.95, 0, 0.95]) {
        pts.push([x, z]);
      }
    }
    return pts;
  }, []);

  // Induced current beads circulating around closed loop in exact Lenz direction
  // currentLoopDir === 1 => CW from above: top rail (+x), bar (+z), bottom rail (-x), load (-z)
  const currentBeads = useMemo(() => {
    const pts: [number, number, number][] = [];
    const loopLenX = Math.max(state.x, 0.2);
    const loopLenZ = params.railWidthM;
    const perim = 2 * (loopLenX + loopLenZ);
    const count = 16;

    for (let i = 0; i < count; i++) {
      const rawU = (carrierPhase * derived.currentLoopDir + i / count) % 1;
      const u = (rawU + 1) % 1;
      const d = u * perim;

      if (d < loopLenX) {
        // Back/top rail (-z) traveling +x (strictly coaxial with rail)
        pts.push([xOrigin + d, railY, -halfW]);
      } else if (d < loopLenX + loopLenZ) {
        // Sliding bar traveling +z (strictly coaxial with bar centerline)
        pts.push([barWorldX, railY + 0.055, -halfW + (d - loopLenX)]);
      } else if (d < 2 * loopLenX + loopLenZ) {
        // Front/bottom rail (+z) traveling -x (strictly coaxial with rail)
        pts.push([barWorldX - (d - loopLenX - loopLenZ), railY, halfW]);
      } else {
        // Left load bridge traveling -z (strictly coaxial with bridge)
        pts.push([xOrigin, railY, halfW - (d - 2 * loopLenX - loopLenZ)]);
      }
    }
    return pts;
  }, [carrierPhase, derived.currentLoopDir, state.x, params.railWidthM, halfW, barWorldX]);

  const bulbGlow = Math.min(2.2, derived.powerElecW / 2.2);
  const bUp = params.bDirection === 1;
  const bArrowLen = 0.65 + (params.magneticB / 2.5) * 0.55;

  return (
    <group key="faraday-rail-bench">
      {/* Lab Bench Base */}
      <mesh position={[0, 0.08, 0]} receiveShadow castShadow>
        <boxGeometry args={[5.4, 0.16, 3.4]} />
        <meshStandardMaterial color="#1E293B" roughness={0.6} metalness={0.48} />
      </mesh>

      {/* Crisp Unlit Uniform Vertical Magnetic Field Arrows */}
      {bFieldCoords.map(([bx, bz], idx) => (
        <group key={idx} position={[bx, 0.22, bz]}>
          <Line
            points={[
              [0, 0, 0],
              [0, bArrowLen, 0],
            ]}
            color="#818CF8"
            lineWidth={1.6}
            transparent
            opacity={0.58}
          />
          <Line
            points={
              bUp
                ? [
                    [-0.05, bArrowLen - 0.1, 0],
                    [0, bArrowLen, 0],
                    [0.05, bArrowLen - 0.1, 0],
                  ]
                : [
                    [-0.05, 0.1, 0],
                    [0, 0, 0],
                    [0.05, 0.1, 0],
                  ]
            }
            color="#A5B4FC"
            lineWidth={1.6}
            transparent
            opacity={0.72}
          />
        </group>
      ))}

      {/* Insulating Rail Supports */}
      {[-1.95, 1.95].map((sx) =>
        [-halfW, halfW].map((sz, idx) => (
          <mesh key={`${sx}-${idx}`} position={[sx, railY / 2 + 0.08, sz]} castShadow>
            <boxGeometry args={[0.14, railY - 0.16, 0.14]} />
            <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.4} />
          </mesh>
        )),
      )}

      {/* Twin Parallel Copper Conducting Rails */}
      {[-halfW, halfW].map((sz, idx) => (
        <mesh
          key={`rail-${idx}`}
          position={[xOrigin + railLength / 2, railY, sz]}
          rotation={[0, 0, Math.PI / 2]}
          castShadow
        >
          <cylinderGeometry args={[0.042, 0.042, railLength, 20]} />
          <meshStandardMaterial color="#D97746" metalness={0.86} roughness={0.22} />
        </mesh>
      ))}

      {/* Left End Conducting Bridge + Load Resistor & Glowing Bulb */}
      <mesh
        position={[xOrigin, railY, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        castShadow
      >
        <cylinderGeometry args={[0.038, 0.038, params.railWidthM, 20]} />
        <meshStandardMaterial color="#D97746" metalness={0.86} roughness={0.22} />
      </mesh>
      {/* Ceramic Load Resistor Housing */}
      <mesh position={[xOrigin, railY, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.12, Math.min(0.68, params.railWidthM * 0.55), 24]} />
        <meshStandardMaterial
          color="#F59E0B"
          emissive="#EA580C"
          emissiveIntensity={Math.min(0.9, derived.powerElecW / 5)}
          metalness={0.45}
          roughness={0.35}
        />
      </mesh>
      {/* Incandescent Load Indicator Bulb Mounted on Load Bridge */}
      <group position={[xOrigin, railY + 0.24, 0]}>
        <mesh position={[0, -0.06, 0]} castShadow>
          <cylinderGeometry args={[0.075, 0.09, 0.12, 18]} />
          <meshStandardMaterial color="#94A3B8" metalness={0.85} roughness={0.22} />
        </mesh>
        <mesh position={[0, 0.12, 0]}>
          <sphereGeometry args={[0.16, 24, 24]} />
          <meshStandardMaterial
            color="#FEF3C7"
            emissive="#FBBF24"
            emissiveIntensity={0.08 + bulbGlow}
            roughness={0.15}
            transparent
            opacity={0.92}
          />
        </mesh>
      </group>

      {/* Enclosed Magnetic Flux Area Φ_B = B * l * x */}
      <mesh
        position={[xOrigin + state.x / 2, railY - 0.015, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={[Math.max(state.x, 0.05), params.railWidthM]} />
        <meshStandardMaterial
          color={bUp ? '#6366F1' : '#06B6D4'}
          emissive={bUp ? '#4F46E5' : '#0891B2'}
          emissiveIntensity={0.35}
          transparent
          opacity={0.22}
          side={2}
        />
      </mesh>

      {/* Sliding Solid Brass Conducting Bar */}
      <group position={[barWorldX, railY + 0.055, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.062, 0.062, params.railWidthM + 0.28, 24]} />
          <meshStandardMaterial color="#EAB308" metalness={0.88} roughness={0.18} />
        </mesh>
        {/* Knurled Brass End Caps */}
        {[-halfW - 0.14, halfW + 0.14].map((ez, idx) => (
          <mesh key={idx} position={[0, 0, ez]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.085, 0.085, 0.06, 20]} />
            <meshStandardMaterial color="#B45309" metalness={0.85} roughness={0.28} />
          </mesh>
        ))}
      </group>

      {/* Induced Lenz-Law Current Beads Coaxial Around Closed Loop */}
      {derived.currentA > 0.04 &&
        currentBeads.map((pt, idx) => (
          <mesh key={`cb-${idx}`} position={pt}>
            <sphereGeometry args={[0.068, 14, 14]} />
            <meshStandardMaterial
              color="#34D399"
              emissive="#10B981"
              emissiveIntensity={0.9}
            />
          </mesh>
        ))}

      {/* CoM-Anchored Schematic Vectors on Sliding Bar */}
      {state.v > 0.03 && (
        <VectorArrow3D
          origin={[barWorldX, railY + 0.16, 0]}
          vector={[state.v, 0, 0]}
          scale={0.38}
          minLength={0.48}
          maxLength={1.45}
          color="#38BDF8"
          labelLatex={`\\vec{v} = ${state.v.toFixed(2)}\\text{ m/s}`}
          labelOffset={[0, 0.18, 0]}
          visible={showVectors}
          showLabel={showVectorLabels}
        />
      )}

      {derived.brakingForceN > 0.03 && (
        <VectorArrow3D
          origin={[barWorldX, railY + 0.16, 0]}
          vector={[-derived.brakingForceN, 0, 0]}
          scale={0.32}
          minLength={0.48}
          maxLength={1.45}
          color="#FB7185"
          labelLatex={`\\vec{F}_B = ${derived.brakingForceN.toFixed(2)}\\text{ N}`}
          labelOffset={[0, 0.18, 0]}
          visible={showVectors}
          showLabel={showVectorLabels}
        />
      )}

      {params.constantSpeed && derived.externalForceN > 0.03 && (
        <VectorArrow3D
          origin={[barWorldX, railY + 0.16, 0]}
          vector={[derived.externalForceN, 0, 0]}
          scale={0.32}
          minLength={0.48}
          maxLength={1.45}
          color="#34D399"
          labelLatex={`\\vec{F}_{\\text{ext}} = ${derived.externalForceN.toFixed(2)}\\text{ N}`}
          labelOffset={[0, -0.22, 0]}
          visible={showVectors}
          showLabel={showVectorLabels}
        />
      )}
    </group>
  );
}
