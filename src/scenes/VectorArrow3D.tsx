import { useMemo } from 'react';
import { Html, Line } from '@react-three/drei';
import * as THREE from 'three';
import { MathFormula } from '../components/MathFormula';

interface VectorArrow3DProps {
  origin: [number, number, number];
  vector: [number, number, number];
  scale?: number;
  minLength?: number;
  maxLength?: number;
  color: string;
  labelLatex?: string;
  labelOffset?: [number, number, number];
  visible?: boolean;
  showLabel?: boolean;
}

/**
 * Crisp, unlit schematic vector overlay anchored at the object's exact Center of Mass.
 * Uses depthTest={false} so the tail starts cleanly from the CoM dot without clipping inside
 * the 3D mesh, while keeping real PBR objects visually uncluttered.
 */
export function VectorArrow3D({
  origin,
  vector,
  scale = 0.04,
  minLength = 0.45,
  maxLength = 2.4,
  color,
  labelLatex,
  labelOffset = [0, 0, 0],
  visible = true,
  showLabel = true,
}: VectorArrow3DProps) {
  const [vx, vy, vz] = vector;
  const rawMag = Math.hypot(vx, vy, vz);
  const scaledMag = rawMag * scale;
  const length =
    rawMag > 1e-6 && scaledMag > 0.002 ? Math.max(minLength, Math.min(scaledMag, maxLength)) : 0;

  const geometryData = useMemo(() => {
    if (length < 0.08 || rawMag < 1e-6) return null;

    const dir = new THREE.Vector3(vx / rawMag, vy / rawMag, vz / rawMag);
    const start = new THREE.Vector3(origin[0], origin[1], origin[2]);
    const tip = start.clone().addScaledVector(dir, length);

    // Orthonormal basis perpendicular to vector direction so chevron reads crisply from every view
    const refAxis = Math.abs(dir.z) < 0.9 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0);
    const perp1 = new THREE.Vector3().crossVectors(dir, refAxis).normalize();
    const perp2 = new THREE.Vector3().crossVectors(dir, perp1).normalize();

    const headLen = Math.min(0.18, length * 0.28);
    const headHalfW = headLen * 0.44;
    const baseCenter = tip.clone().addScaledVector(dir, -headLen);

    const wing1A = baseCenter.clone().addScaledVector(perp1, headHalfW);
    const wing1B = baseCenter.clone().addScaledVector(perp1, -headHalfW);
    const wing2A = baseCenter.clone().addScaledVector(perp2, headHalfW);
    const wing2B = baseCenter.clone().addScaledVector(perp2, -headHalfW);

    const labelPos: [number, number, number] = [
      tip.x + dir.x * 0.16 + labelOffset[0],
      tip.y + dir.y * 0.16 + labelOffset[1],
      tip.z + dir.z * 0.16 + labelOffset[2],
    ];

    return {
      shaft: [start.toArray(), tip.toArray()] as [number, number, number][],
      chevron1: [wing1A.toArray(), tip.toArray(), wing1B.toArray()] as [number, number, number][],
      chevron2: [wing2A.toArray(), tip.toArray(), wing2B.toArray()] as [number, number, number][],
      labelPos,
    };
  }, [origin[0], origin[1], origin[2], vx, vy, vz, rawMag, length, labelOffset[0], labelOffset[1], labelOffset[2]]);

  if (!visible || !geometryData) return null;

  return (
    <group renderOrder={20}>
      {/* Exact Center-of-Mass Anchor Dot */}
      <mesh position={origin} renderOrder={21}>
        <sphereGeometry args={[0.026, 10, 10]} />
        <meshBasicMaterial color="#EEF2F7" depthTest={false} transparent opacity={0.9} />
      </mesh>

      {/* Crisp unlit vector shaft radiating from exact CoM */}
      <Line
        points={geometryData.shaft}
        color={color}
        lineWidth={2.5}
        transparent
        opacity={0.95}
        depthTest={false}
        renderOrder={20}
      />

      {/* Clean crossed-plane schematic arrowhead chevrons */}
      <Line
        points={geometryData.chevron1}
        color={color}
        lineWidth={2.3}
        transparent
        opacity={0.95}
        depthTest={false}
        renderOrder={20}
      />
      <Line
        points={geometryData.chevron2}
        color={color}
        lineWidth={2.1}
        transparent
        opacity={0.72}
        depthTest={false}
        renderOrder={20}
      />

      {/* Compact LaTeX badge positioned cleanly past the arrowhead */}
      {showLabel && labelLatex && (
        <Html position={geometryData.labelPos} center zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
          <div
            className="pointer-events-none select-none whitespace-nowrap rounded-md px-1.5 py-0.5 text-[11px] leading-none shadow-sm backdrop-blur-sm"
            style={{
              backgroundColor: 'rgba(13, 17, 23, 0.8)',
              color,
              border: `1px solid ${color}55`,
            }}
          >
            <MathFormula latex={labelLatex} />
          </div>
        </Html>
      )}
    </group>
  );
}
