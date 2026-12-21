import { useEffect, useMemo } from 'react';
import * as THREE from 'three';

class SmoothHelixCurve extends THREE.Curve<THREE.Vector3> {
  private readonly startX: number;
  private readonly length: number;
  private readonly y: number;
  private readonly z: number;
  private readonly radius: number;
  private readonly coils: number;
  private readonly taperEnds: boolean;

  constructor(
    startX: number,
    endX: number,
    y: number,
    z: number,
    radius: number,
    coils: number,
    taperEnds: boolean,
  ) {
    super();
    this.startX = startX;
    this.length = Math.max(0.14, endX - startX);
    this.y = y;
    this.z = z;
    this.radius = radius;
    this.coils = coils;
    this.taperEnds = taperEnds;
  }

  override getPoint(t: number, optionalTarget = new THREE.Vector3()): THREE.Vector3 {
    const u = Math.max(0, Math.min(1, t));
    const angle = u * this.coils * Math.PI * 2;
    let r = this.radius;

    if (this.taperEnds) {
      // C1 smoothstep radial transition over first & last half-coil so ends attach coaxially without kinks
      const edge = Math.min(0.5 / this.coils, 0.08);
      if (u < edge) {
        const s = u / edge;
        r *= s * s * (3 - 2 * s);
      } else if (u > 1 - edge) {
        const s = (1 - u) / edge;
        r *= s * s * (3 - 2 * s);
      }
    }

    const x = this.startX + u * this.length;
    const py = this.y + Math.sin(angle) * r;
    const pz = this.z + Math.cos(angle) * r;
    return optionalTarget.set(x, py, pz);
  }
}

/**
 * Generates an exact analytical high-resolution helical TubeGeometry
 * (36 tubular segments per turn, 16 radial wire segments) with zero spline kinks.
 */
export function createSmoothHelixGeometry({
  startX,
  endX,
  y,
  z = 0,
  radius = 0.125,
  tubeRadius = 0.024,
  coils = 10,
  taperEnds = true,
}: {
  startX: number;
  endX: number;
  y: number;
  z?: number;
  radius?: number;
  tubeRadius?: number;
  coils?: number;
  taperEnds?: boolean;
}): THREE.TubeGeometry {
  const curve = new SmoothHelixCurve(startX, endX, y, z, radius, coils, taperEnds);
  const tubularSegments = Math.max(240, Math.round(coils * 36));
  const radialSegments = 16;
  return new THREE.TubeGeometry(curve, tubularSegments, tubeRadius, radialSegments, false);
}

interface HelicalSpring3DProps {
  startX: number;
  endX: number;
  y: number;
  z?: number;
  radius?: number;
  tubeRadius?: number;
  coils?: number;
  color?: string;
  metalness?: number;
  roughness?: number;
  showCollars?: boolean;
  taperEnds?: boolean;
}

/**
 * Studio-grade analytical 3D metallic helical coil spring whose pitch stretches and compresses
 * smoothly in real time from physical displacement.
 */
export function HelicalSpring3D({
  startX,
  endX,
  y,
  z = 0,
  radius = 0.125,
  tubeRadius = 0.025,
  coils = 11,
  color = '#E8EEF5',
  metalness = 0.88,
  roughness = 0.16,
  showCollars = true,
  taperEnds = true,
}: HelicalSpring3DProps) {
  const geometry = useMemo(
    () =>
      createSmoothHelixGeometry({
        startX,
        endX,
        y,
        z,
        radius,
        tubeRadius,
        coils,
        taperEnds,
      }),
    [startX, endX, y, z, radius, tubeRadius, coils, taperEnds],
  );

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  return (
    <group>
      {showCollars && (
        <mesh position={[startX + 0.015, y, z]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.055, 0.065, 0.04, 24]} />
          <meshStandardMaterial color="#64748B" metalness={0.84} roughness={0.22} />
        </mesh>
      )}

      <mesh geometry={geometry} castShadow receiveShadow>
        <meshStandardMaterial color={color} metalness={metalness} roughness={roughness} />
      </mesh>

      {showCollars && (
        <mesh position={[endX - 0.015, y, z]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.055, 0.055, 0.04, 24]} />
          <meshStandardMaterial color="#64748B" metalness={0.84} roughness={0.22} />
        </mesh>
      )}
    </group>
  );
}
