import { useMemo } from 'react';
import { Line } from '@react-three/drei';
import * as THREE from 'three';

interface RayBeam3DProps {
  from: [number, number, number];
  to: [number, number, number];
  color: string;
  lineWidth?: number;
  /** Legacy radius prop mapped cleanly to crisp schematic lineWidth */
  radius?: number;
  dashed?: boolean;
  opacity?: number;
  showArrow?: boolean;
}

/**
 * Crisp unlit schematic optical light ray using flat `<Line>` + optional midpoint direction chevron.
 * No chunky 3D cylindrical solid geometry for light rays.
 */
export function RayBeam3D({
  from,
  to,
  color,
  lineWidth,
  radius,
  dashed = false,
  opacity = 0.96,
  showArrow = !dashed,
}: RayBeam3DProps) {
  const width = lineWidth ?? (radius ? Math.max(1.8, Math.min(3.5, radius * 130)) : 2.4);

  const arrowPts = useMemo(() => {
    if (!showArrow || dashed) return null;
    const start = new THREE.Vector3(...from);
    const end = new THREE.Vector3(...to);
    const diff = end.clone().sub(start);
    const len = diff.length();
    if (len < 0.35) return null;

    const dir = diff.clone().normalize();
    const mid = start.clone().addScaledVector(diff, 0.54);
    const ref = Math.abs(dir.z) < 0.9 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0);
    const perp = new THREE.Vector3().crossVectors(dir, ref).normalize();
    const headLen = Math.min(0.14, len * 0.14);
    const halfW = headLen * 0.48;
    const back = mid.clone().addScaledVector(dir, -headLen);

    return [
      back.clone().addScaledVector(perp, halfW).toArray() as [number, number, number],
      mid.toArray() as [number, number, number],
      back.clone().addScaledVector(perp, -halfW).toArray() as [number, number, number],
    ];
  }, [from[0], from[1], from[2], to[0], to[1], to[2], showArrow, dashed]);

  return (
    <group>
      <Line
        points={[from, to]}
        color={color}
        lineWidth={width}
        dashed={dashed}
        dashSize={0.14}
        gapSize={0.09}
        transparent={opacity < 1}
        opacity={opacity}
      />
      {arrowPts && (
        <Line
          points={arrowPts}
          color={color}
          lineWidth={Math.max(1.8, width - 0.2)}
          transparent={opacity < 1}
          opacity={opacity}
        />
      )}
    </group>
  );
}
