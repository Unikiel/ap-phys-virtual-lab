import { useMemo } from 'react';
import { Line } from '@react-three/drei';
import {
  evaluateElectricField,
  type CoulombFieldDerived,
  type CoulombFieldParams,
} from '../../physics/unit10/coulombField';
import { VectorArrow3D } from '../VectorArrow3D';

interface CoulombFieldSceneProps {
  params: CoulombFieldParams;
  derived: CoulombFieldDerived;
  showVectors: boolean;
  showVectorLabels: boolean;
}

const PLANE_Y = 1.05;

function chargeColor(q: number): { main: string; emissive: string } {
  if (q > 0.05) return { main: '#FB7185', emissive: '#E11D48' };
  if (q < -0.05) return { main: '#38BDF8', emissive: '#0284C7' };
  return { main: '#94A3B8', emissive: '#334155' };
}

export function CoulombFieldScene({
  params,
  derived,
  showVectors,
  showVectorLabels,
}: CoulombFieldSceneProps) {
  // 11 x 11 = 121 swiveling 3D electric field needles across the XZ bench plane
  const needles = useMemo(() => {
    const items: { x: number; z: number; yaw: number; strength: number }[] = [];
    for (let ix = -5; ix <= 5; ix++) {
      for (let iz = -4; iz <= 4; iz++) {
        const x = ix * 0.62;
        const z = iz * 0.62;
        const d1 = Math.hypot(x - derived.x1, z);
        const d2 = Math.hypot(x - derived.x2, z);
        if (d1 < 0.42 || d2 < 0.42) continue;
        const { ex, ez } = evaluateElectricField(x, z, params);
        const mag = Math.hypot(ex, ez);
        if (mag < 10) continue;
        // Local +X cylinder rotated around Y by yaw points along (cos(yaw), 0, -sin(yaw))
        const yaw = Math.atan2(-ez, ex);
        const strength = Math.min(1, Math.log10(1 + mag / 1500) / 2.2);
        items.push({ x, z, yaw, strength });
      }
    }
    return items;
  }, [params, derived.x1, derived.x2]);

  const c1 = chargeColor(params.q1MicroC);
  const c2 = chargeColor(params.q2MicroC);
  const cp = chargeColor(params.probeChargeMicroC);
  const r1 = 0.16 + Math.abs(params.q1MicroC) * 0.016;
  const r2 = 0.16 + Math.abs(params.q2MicroC) * 0.016;

  return (
    <group key="coulomb-sandbox">
      {/* Subtle Dielectric Medium Block if kappa > 1 */}
      {params.dielectricKappa > 1.05 && (
        <mesh position={[0, PLANE_Y, 0]}>
          <boxGeometry args={[6.6, 1.35, 5.2]} />
          <meshPhysicalMaterial
            color="#38BDF8"
            transparent
            opacity={0.07 + (params.dielectricKappa - 1) * 0.025}
            roughness={0.12}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Insulating Glass Pedestals & Source Charges q1, q2 */}
      {[
        { x: derived.x1, r: r1, c: c1, key: 'q1' },
        { x: derived.x2, r: r2, c: c2, key: 'q2' },
      ].map((src) => (
        <group key={src.key} position={[src.x, 0, 0]}>
          <mesh position={[0, 0.05, 0]} receiveShadow>
            <cylinderGeometry args={[0.24, 0.28, 0.1, 24]} />
            <meshStandardMaterial color="#1E293B" metalness={0.6} roughness={0.5} />
          </mesh>
          <mesh position={[0, PLANE_Y / 2, 0]} castShadow>
            <cylinderGeometry args={[0.045, 0.055, PLANE_Y - src.r, 18]} />
            <meshPhysicalMaterial color="#CBD5E1" transparent opacity={0.45} roughness={0.15} />
          </mesh>
          <mesh position={[0, PLANE_Y, 0]} castShadow>
            <sphereGeometry args={[src.r, 32, 32]} />
            <meshStandardMaterial
              color={src.c.main}
              emissive={src.c.emissive}
              emissiveIntensity={0.55}
              metalness={0.35}
              roughness={0.22}
            />
          </mesh>
        </group>
      ))}

      {/* Crisp Unlit Schematic Electric Field Lattice Arrows (No Chunky 3D Cylinders/Cones) */}
      {needles.map((n, idx) => {
        const op = 0.38 + n.strength * 0.58;
        return (
          <group key={idx} position={[n.x, PLANE_Y, n.z]} rotation={[0, n.yaw, 0]}>
            <Line
              points={[
                [-0.14, 0, 0],
                [0.16, 0, 0],
              ]}
              color="#38BDF8"
              lineWidth={1.7}
              transparent
              opacity={op}
            />
            <Line
              points={[
                [0.08, 0, -0.055],
                [0.16, 0, 0],
                [0.08, 0, 0.055],
              ]}
              color="#7DD3FC"
              lineWidth={1.6}
              transparent
              opacity={op}
            />
          </group>
        );
      })}

      {/* Movable Probe Charge q0 */}
      <group position={[params.probeX, 0, params.probeZ]}>
        <mesh position={[0, PLANE_Y / 2, 0]}>
          <cylinderGeometry args={[0.02, 0.02, PLANE_Y - 0.12, 12]} />
          <meshStandardMaterial color="#64748B" metalness={0.8} roughness={0.25} />
        </mesh>
        <mesh position={[0, PLANE_Y, 0]} castShadow>
          <sphereGeometry args={[0.13, 24, 24]} />
          <meshStandardMaterial
            color={cp.main}
            emissive={cp.emissive}
            emissiveIntensity={0.65}
            roughness={0.2}
            metalness={0.4}
          />
        </mesh>
      </group>

      {/* CoM-Anchored Electric Field E & Coulomb Force F_E at Probe */}
      <VectorArrow3D
        origin={[params.probeX, PLANE_Y, params.probeZ]}
        vector={[derived.exKNPerC, 0, derived.ezKNPerC]}
        scale={0.04}
        minLength={0.42}
        maxLength={1.85}
        color="#22D3EE"
        labelLatex={`|\\vec{E}| = ${derived.eMagKNPerC.toFixed(1)}\\text{ kN/C}`}
        labelOffset={[0, 0.24, 0]}
        visible={showVectors && derived.eMagKNPerC > 0.1}
        showLabel={showVectorLabels}
      />
      <VectorArrow3D
        origin={[params.probeX, PLANE_Y, params.probeZ]}
        vector={[derived.fxN, 0, derived.fzN]}
        scale={14.0}
        minLength={0.42}
        maxLength={1.9}
        color="#FACC15"
        labelLatex={`|\\vec{F}_E| = ${(derived.fMagN * 1000).toFixed(1)}\\text{ mN}`}
        labelOffset={[0, -0.24, 0]}
        visible={showVectors && derived.fMagN > 1e-5}
        showLabel={showVectorLabels}
      />
    </group>
  );
}
