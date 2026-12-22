import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { Html, Line } from '@react-three/drei';
import { MathFormula } from '../../components/MathFormula';
import { RayBeam3D } from './RayBeam3D';
import type { SnellLensDerived, SnellLensParams } from '../../physics/unit13/snellLens';

interface SnellLensSceneProps {
  params: SnellLensParams;
  derived: SnellLensDerived;
  showVectors: boolean;
  showVectorLabels: boolean;
}

function clipRaySegment(
  from: [number, number, number],
  target: [number, number, number],
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
): [number, number, number] {
  const dx = target[0] - from[0];
  const dy = target[1] - from[1];
  let t = 1;
  if (dx > 1e-6 && target[0] > maxX) t = Math.min(t, (maxX - from[0]) / dx);
  if (dx < -1e-6 && target[0] < minX) t = Math.min(t, (minX - from[0]) / dx);
  if (dy > 1e-6 && target[1] > maxY) t = Math.min(t, (maxY - from[1]) / dy);
  if (dy < -1e-6 && target[1] < minY) t = Math.min(t, (minY - from[1]) / dy);
  t = Math.max(0, t);
  return [from[0] + dx * t, from[1] + dy * t, 0];
}

export function SnellLensScene({
  params,
  derived,
  showVectors,
  showVectorLabels,
}: SnellLensSceneProps) {
  // All hooks unconditionally at top level
  const lensGeo = useMemo(() => {
    // Verified CCW outward-normal LatheGeometry profile around Y-axis, then rotated to face X-axis
    const R = 1.05;
    const pts: THREE.Vector2[] = [];
    const steps = 32;
    if (params.lensType === 'converging') {
      // Biconvex profile: start at bottom pole (0, -t) -> outer rim (R, 0) -> top pole (0, +t)
      const bulge = 0.22;
      for (let i = 0; i <= steps; i++) {
        const u = i / steps; // 0..1
        const angle = -Math.PI / 2 + u * Math.PI; // -pi/2 -> +pi/2
        const r = Math.max(0.001, Math.cos(angle) * R);
        const y = Math.sin(angle) * bulge;
        pts.push(new THREE.Vector2(r, y));
      }
    } else {
      // Biconcave profile: thin waist at center, thick rim
      const waist = 0.05;
      const rim = 0.22;
      for (let i = 0; i <= 16; i++) {
        const u = i / 16;
        pts.push(new THREE.Vector2(u * R, -(waist + (rim - waist) * u * u)));
      }
      pts.push(new THREE.Vector2(R, rim));
      for (let i = 16; i >= 0; i--) {
        const u = i / 16;
        pts.push(new THREE.Vector2(u * R, waist + (rim - waist) * u * u));
      }
    }
    return new THREE.LatheGeometry(pts, 48);
  }, [params.lensType]);

  useEffect(() => {
    return () => {
      lensGeo.dispose();
    };
  }, [lensGeo]);

  if (params.mode === 'snell-tank') {
    const interfaceY = 1.45;
    const th1 = (params.incidentAngleDeg * Math.PI) / 180;
    const rayLen = 2.05;
    // Incident beam comes from upper-left quadrant toward (0, interfaceY, 0)
    const incStart: [number, number, number] = [
      -Math.sin(th1) * rayLen,
      interfaceY + Math.cos(th1) * rayLen,
      0,
    ];
    // Reflected beam leaves into upper-right quadrant at exact angle θ_1
    const refEnd: [number, number, number] = [
      Math.sin(th1) * rayLen,
      interfaceY + Math.cos(th1) * rayLen,
      0,
    ];
    // Refracted beam enters lower-right quadrant at exact Snell angle θ_2
    const th2 =
      derived.refractedAngleDeg !== null ? (derived.refractedAngleDeg * Math.PI) / 180 : 0;
    const transEnd: [number, number, number] = [
      Math.sin(th2) * rayLen,
      interfaceY - Math.cos(th2) * rayLen,
      0,
    ];

    const med1Opacity = Math.min(0.42, 0.1 + (params.n1 - 1) * 0.28);
    const med2Opacity = Math.min(0.42, 0.08 + (params.n2 - 1) * 0.28);

    return (
      <group key="snell-tank">
        {/* Optical Table Base */}
        <mesh position={[0, 0.08, 0]} receiveShadow castShadow>
          <boxGeometry args={[5.8, 0.16, 2.2]} />
          <meshStandardMaterial color="#1E293B" roughness={0.6} metalness={0.5} />
        </mesh>

        {/* Upper Medium Block (n1) with Crisp Glass Tint & Frame */}
        <mesh position={[0, interfaceY + 0.85, 0]}>
          <boxGeometry args={[4.4, 1.7, 1.1]} />
          <meshPhysicalMaterial
            color={params.n1 > 1.05 ? '#38BDF8' : '#64748B'}
            emissive={params.n1 > 1.05 ? '#0284C7' : '#000000'}
            emissiveIntensity={params.n1 > 1.05 ? 0.18 : 0}
            transparent
            opacity={med1Opacity}
            roughness={0.1}
            depthWrite={false}
          />
        </mesh>

        {/* Lower Medium Block (n2) */}
        <mesh position={[0, interfaceY - 0.64, 0]}>
          <boxGeometry args={[4.4, 1.28, 1.1]} />
          <meshPhysicalMaterial
            color={params.n2 > 1.05 ? '#818CF8' : '#64748B'}
            emissive={params.n2 > 1.05 ? '#4F46E5' : '#000000'}
            emissiveIntensity={params.n2 > 1.05 ? 0.18 : 0}
            transparent
            opacity={med2Opacity}
            roughness={0.1}
            depthWrite={false}
          />
        </mesh>

        {/* Crisp Front Optical Interface Bar (Non-Blocking) */}
        <mesh position={[0, interfaceY, 0.56]}>
          <boxGeometry args={[4.44, 0.022, 0.024]} />
          <meshStandardMaterial color="#CBD5E1" emissive="#94A3B8" emissiveIntensity={0.45} />
        </mesh>

        {/* Vertical Normal Dashed Axis at x = 0 */}
        <RayBeam3D
          from={[0, interfaceY - 1.2, 0]}
          to={[0, interfaceY + 1.75, 0]}
          color="#94A3B8"
          radius={0.01}
          dashed
          opacity={0.7}
        />

        {/* Laser Source Housing Aimed Directly Along Incident Ray */}
        <group
          position={incStart}
          rotation={[0, 0, Math.PI + th1]}
        >
          <mesh position={[0, -0.18, 0]} castShadow>
            <cylinderGeometry args={[0.075, 0.09, 0.36, 20]} />
            <meshStandardMaterial color="#334155" metalness={0.78} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.01, 0]}>
            <cylinderGeometry args={[0.04, 0.04, 0.04, 16]} />
            <meshStandardMaterial color="#38BDF8" emissive="#0EA5E9" emissiveIntensity={1.2} />
          </mesh>
        </group>

        {/* Incident Laser Beam */}
        <RayBeam3D from={incStart} to={[0, interfaceY, 0]} color="#38BDF8" radius={0.022} />

        {/* Reflected Beam (Bright Gold at 100% TIR, softer amber during partial reflection) */}
        <RayBeam3D
          from={[0, interfaceY, 0]}
          to={refEnd}
          color={derived.isTIR ? '#FDE047' : '#F59E0B'}
          radius={derived.isTIR ? 0.024 : 0.014}
          opacity={derived.isTIR ? 1 : 0.55}
        />

        {/* Refracted Beam (Vanishes cleanly on TIR!) */}
        {!derived.isTIR && (
          <RayBeam3D
            from={[0, interfaceY, 0]}
            to={transEnd}
            color="#34D399"
            radius={0.022}
          />
        )}

        {/* Medium & Angle Badges (Positioned Cleanly Inside Viewport) */}
        {showVectorLabels && (
          <>
            <Html position={[-1.45, interfaceY + 1.15, 0]} center style={{ pointerEvents: 'none' }}>
              <div className="whitespace-nowrap rounded bg-slate-950/85 px-2 py-0.5 text-[11px] text-sky-300">
                <MathFormula latex={`n_1 = ${params.n1.toFixed(2)}`} />
              </div>
            </Html>
            <Html position={[-1.45, interfaceY - 0.72, 0]} center style={{ pointerEvents: 'none' }}>
              <div className="whitespace-nowrap rounded bg-slate-950/85 px-2 py-0.5 text-[11px] text-indigo-300">
                <MathFormula latex={`n_2 = ${params.n2.toFixed(2)}`} />
              </div>
            </Html>
            {derived.isTIR && (
              <Html position={[1.45, interfaceY + 0.5, 0]} center style={{ pointerEvents: 'none' }}>
                <div className="whitespace-nowrap rounded border border-amber-400/40 bg-amber-500/20 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                  100% Total Internal Reflection
                </div>
              </Html>
            )}
          </>
        )}
      </group>
    );
  }

  // Mode 2: Converging / Diverging 3D Thin-Lens Optical Table
  const axisY = 1.3;
  const objX = -params.objectDistM;
  const objTopY = axisY + params.objectHeightM;
  const hasFiniteImg = !derived.isAtFocalPoint && Math.abs(derived.imageDistM) < 6.5;
  const imgX = hasFiniteImg ? derived.imageDistM : 0; // Lenses: real (+s_i) on right (+x), virtual (-s_i) on left (-x)
  const imgH = hasFiniteImg ? Math.max(-1.35, Math.min(1.35, derived.imageHeightM)) : 0;
  const trueImgTopY = axisY + derived.imageHeightM;
  const trueImgTip: [number, number, number] = [imgX, trueImgTopY, 0];
  const fMag = params.lensFocalMagM;

  // Ray 1 (Parallel -> Refracted through far focus +f for converging, or away from near focus -f for diverging)
  const r1Hit: [number, number, number] = [0, objTopY, 0];
  const r1Dir =
    params.lensType === 'converging'
      ? new THREE.Vector3(fMag, axisY - objTopY, 0).normalize()
      : new THREE.Vector3(fMag, objTopY - axisY, 0).normalize();
  const r1Len =
    derived.isReal && hasFiniteImg
      ? Math.max(3.6, Math.hypot(imgX - r1Hit[0], trueImgTopY - r1Hit[1]) + 0.4)
      : 3.6;
  const r1End: [number, number, number] = [r1Hit[0] + r1Dir.x * r1Len, r1Hit[1] + r1Dir.y * r1Len, 0];
  const r1VirtualEnd = clipRaySegment(r1Hit, trueImgTip, -6.5, 6.5, 0.15, 3.2);

  // Ray 2 (Undeviated optical center ray)
  const r2Dir = new THREE.Vector3(params.objectDistM, -params.objectHeightM, 0).normalize();
  const r2Len =
    derived.isReal && hasFiniteImg
      ? Math.max(3.6, Math.hypot(imgX, trueImgTopY - axisY) + 0.4)
      : 3.6;
  const r2End: [number, number, number] = [r2Dir.x * r2Len, axisY + r2Dir.y * r2Len, 0];
  const r2VirtualEnd = clipRaySegment([objX, objTopY, 0], trueImgTip, -6.5, 6.5, 0.15, 3.2);

  // Ray 3 (Focal -> Parallel)
  const r3EndX = derived.isReal && hasFiniteImg ? Math.max(3.6, imgX + 0.4) : 3.6;
  const r3VirtualEnd = clipRaySegment([0, trueImgTopY, 0], trueImgTip, -6.5, 6.5, 0.15, 3.2);

  return (
    <group key={`thin-lens-${params.lensType}`}>
      {/* Optical Bench Rail */}
      <mesh position={[0, 0.1, 0]} receiveShadow castShadow>
        <boxGeometry args={[7.6, 0.2, 1.3]} />
        <meshStandardMaterial color="#1E293B" roughness={0.62} metalness={0.5} />
      </mesh>
      <mesh position={[0, axisY, -0.06]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.008, 0.008, 7.4, 10]} />
        <meshStandardMaterial color="#475569" />
      </mesh>

      {/* Lens Mount & 3D LatheGeometry Optical Glass Lens */}
      <mesh position={[0, (axisY - 1.05) / 2 + 0.1, 0]} castShadow>
        <cylinderGeometry args={[0.065, 0.09, Math.max(0.16, axisY - 1.05), 20]} />
        <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[0, axisY, 0]} rotation={[0, 0, Math.PI / 2]} geometry={lensGeo}>
        <meshPhysicalMaterial
          color="#7DD3FC"
          transparent
          opacity={0.44}
          roughness={0.06}
          metalness={0.05}
          transmission={0.35}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[0, axisY, 0]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[1.05, 0.032, 16, 64]} />
        <meshStandardMaterial color="#64748B" metalness={0.82} roughness={0.22} />
      </mesh>

      {/* Twin Focal Markers F1 (-f) and F2 (+f) */}
      {[-fMag, fMag].map((fx, idx) => (
        <group key={idx} position={[fx, axisY, 0]}>
          <mesh>
            <sphereGeometry args={[0.052, 16, 16]} />
            <meshStandardMaterial color="#FBBF24" emissive="#D97706" emissiveIntensity={0.8} />
          </mesh>
          {showVectorLabels && (
            <Html position={[0, -0.22, 0]} center style={{ pointerEvents: 'none' }}>
              <div className="rounded bg-slate-950/85 px-1.5 py-0.5 text-[11px] font-semibold text-amber-300">
                <MathFormula latex={idx === 0 ? 'F_1' : 'F_2'} />
              </div>
            </Html>
          )}
        </group>
      ))}

      {/* Crisp Schematic Object Arrow (Left) */}
      <group position={[objX, axisY, 0]}>
        <Line
          points={[
            [0, 0, 0],
            [0, params.objectHeightM, 0],
          ]}
          color="#38BDF8"
          lineWidth={3.2}
        />
        <Line
          points={[
            [-0.075, params.objectHeightM - 0.13, 0],
            [0, params.objectHeightM, 0],
            [0.075, params.objectHeightM - 0.13, 0],
          ]}
          color="#38BDF8"
          lineWidth={3.0}
        />
      </group>

      {/* Crisp Schematic Image Arrow (Emerald Solid for Real, Rose Dashed for Virtual) */}
      {hasFiniteImg && Math.abs(imgH) > 0.04 && (
        <group position={[imgX, axisY, 0]}>
          <Line
            points={[
              [0, 0, 0],
              [0, imgH, 0],
            ]}
            color={derived.isReal ? '#34D399' : '#FB7185'}
            lineWidth={3.0}
            dashed={!derived.isReal}
            dashSize={0.09}
            gapSize={0.06}
          />
          <Line
            points={[
              [-0.07, imgH - Math.sign(imgH) * 0.12, 0],
              [0, imgH, 0],
              [0.07, imgH - Math.sign(imgH) * 0.12, 0],
            ]}
            color={derived.isReal ? '#34D399' : '#FB7185'}
            lineWidth={2.8}
          />
        </group>
      )}

      {/* Principal Refracted Rays */}
      {showVectors && (
        <group>
          <RayBeam3D from={[objX, objTopY, 0]} to={r1Hit} color="#FDE047" />
          <RayBeam3D from={r1Hit} to={r1End} color="#FDE047" />
          {!derived.isReal && hasFiniteImg && (
            <RayBeam3D from={r1Hit} to={r1VirtualEnd} color="#FDE047" dashed />
          )}

          <RayBeam3D from={[objX, objTopY, 0]} to={r2End} color="#38BDF8" />
          {!derived.isReal && hasFiniteImg && imgX < objX && (
            <RayBeam3D from={[objX, objTopY, 0]} to={r2VirtualEnd} color="#38BDF8" dashed />
          )}

          {hasFiniteImg && Math.abs(derived.imageHeightM) < 1.15 && (
            <>
              <RayBeam3D from={[objX, objTopY, 0]} to={[0, trueImgTopY, 0]} color="#F472B6" />
              <RayBeam3D from={[0, trueImgTopY, 0]} to={[r3EndX, trueImgTopY, 0]} color="#F472B6" />
              {!derived.isReal && (
                <RayBeam3D from={[0, trueImgTopY, 0]} to={r3VirtualEnd} color="#F472B6" dashed />
              )}
            </>
          )}
        </group>
      )}
    </group>
  );
}
