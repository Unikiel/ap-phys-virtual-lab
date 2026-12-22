import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { Html, Line } from '@react-three/drei';
import { MathFormula } from '../../components/MathFormula';
import { RayBeam3D } from './RayBeam3D';
import type {
  SphericalMirrorDerived,
  SphericalMirrorParams,
} from '../../physics/unit13/sphericalMirror';

interface SphericalMirrorSceneProps {
  params: SphericalMirrorParams;
  derived: SphericalMirrorDerived;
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

export function SphericalMirrorScene({
  params,
  derived,
  showVectors,
  showVectorLabels,
}: SphericalMirrorSceneProps) {
  const axisY = 1.3;
  const objX = -params.objectDistM;
  const objTopY = axisY + params.objectHeightM;

  // Clamp visual image coordinates cleanly inside the 3D optical bench viewport
  const hasFiniteImg = !derived.isAtFocalPoint && Math.abs(derived.imageDistM) < 6.5;
  const imgX = hasFiniteImg ? -derived.imageDistM : 0; // Mirrors: real (+s_i) in front (-x), virtual (-s_i) behind (+x)
  const imgH = hasFiniteImg
    ? Math.max(-1.35, Math.min(1.35, derived.imageHeightM))
    : 0;
  const trueImgTopY = axisY + derived.imageHeightM;

  // Compute exact paraxial principal ray endpoints
  const rays = useMemo(() => {
    const f = derived.signedFocalM;
    const fX = Number.isFinite(f) ? -f : 0;
    const hit1: [number, number, number] = [0, objTopY, 0];
    const hit2: [number, number, number] = [0, axisY, 0];

    // Ray 1 reflected direction (from hit1 through focal point (-f, axisY) on front side)
    let r1Dir: THREE.Vector3;
    if (params.mirrorType === 'plane') {
      r1Dir = new THREE.Vector3(-1, 0, 0);
    } else if (params.mirrorType === 'concave') {
      // Passes through (-f, axisY)
      r1Dir = new THREE.Vector3(fX - 0, axisY - objTopY, 0).normalize();
    } else {
      // Convex: appears to diverge from virtual focus (+|f|, axisY)
      r1Dir = new THREE.Vector3(0 - fX, objTopY - axisY, 0).normalize();
    }
    const r1Len =
      derived.isReal && hasFiniteImg
        ? Math.max(3.6, Math.hypot(imgX - hit1[0], trueImgTopY - hit1[1]) + 0.4)
        : 3.6;
    const r1End: [number, number, number] = [
      hit1[0] + r1Dir.x * r1Len,
      hit1[1] + r1Dir.y * r1Len,
      0,
    ];

    // Ray 2 (vertex reflection): symmetric angle theta_i = theta_r
    const r2Dir = new THREE.Vector3(-params.objectDistM, -params.objectHeightM, 0).normalize();
    const r2Len =
      derived.isReal && hasFiniteImg
        ? Math.max(3.6, Math.hypot(imgX - hit2[0], trueImgTopY - hit2[1]) + 0.4)
        : 3.6;
    const r2End: [number, number, number] = [
      hit2[0] + r2Dir.x * r2Len,
      hit2[1] + r2Dir.y * r2Len,
      0,
    ];

    // Virtual backward extensions clipped along exact true unit direction vectors (zero kink)
    const trueImgTip: [number, number, number] = [imgX, trueImgTopY, 0];
    const r1VirtualEnd = clipRaySegment(hit1, trueImgTip, -6.5, 6.5, 0.15, 3.2);
    const r2VirtualEnd = clipRaySegment(hit2, trueImgTip, -6.5, 6.5, 0.15, 3.2);

    // Ray 3 (focal -> parallel) when not at focal point and hit lies inside mirror aperture
    let r3HitY: number | null = null;
    if (params.mirrorType !== 'plane' && hasFiniteImg && Math.abs(derived.imageHeightM) < 1.15) {
      r3HitY = trueImgTopY;
    }
    const r3EndX = derived.isReal && hasFiniteImg ? Math.min(-3.6, imgX - 0.4) : -3.6;
    const r3VirtualEnd: [number, number, number] | null =
      r3HitY !== null
        ? clipRaySegment([0, r3HitY, 0], trueImgTip, -6.5, 6.5, 0.15, 3.2)
        : null;

    return {
      hit1,
      hit2,
      r1End,
      r2End,
      r1VirtualEnd,
      r2VirtualEnd,
      r3HitY,
      r3EndX,
      r3VirtualEnd,
      fX,
    };
  }, [
    derived.signedFocalM,
    derived.isReal,
    derived.imageHeightM,
    params.mirrorType,
    params.objectDistM,
    params.objectHeightM,
    objTopY,
    hasFiniteImg,
    imgX,
    trueImgTopY,
  ]);

  // Exact parametric curved spherical mirror shell strictly centered at vertex (0, axisY, 0)
  // Zero Euler-angle ambiguity: concave curves forward (-x), convex curves backward (+x)!
  const mirrorRadius = Math.max(1.5, params.focalMagM * 2.0);
  const mirrorHalfAngle = Math.min(0.46, 0.96 / mirrorRadius);

  const mirrorShellGeos = useMemo(() => {
    if (params.mirrorType === 'plane') return null;
    const isConcave = params.mirrorType === 'concave';
    const segs = 40;
    const thickness = 0.055;
    const depth = 0.84;

    const frontShape = new THREE.Shape();
    // Build curved cross-section in XY plane directly: x(phi) passes strictly through x=0 at phi=0!
    for (let i = 0; i <= segs; i++) {
      const phi = -mirrorHalfAngle + (i / segs) * (2 * mirrorHalfAngle);
      const x = isConcave
        ? -mirrorRadius * (1 - Math.cos(phi))
        : mirrorRadius * (1 - Math.cos(phi));
      const y = mirrorRadius * Math.sin(phi);
      if (i === 0) frontShape.moveTo(x, y);
      else frontShape.lineTo(x, y);
    }
    for (let i = segs; i >= 0; i--) {
      const phi = -mirrorHalfAngle + (i / segs) * (2 * mirrorHalfAngle);
      const x =
        (isConcave
          ? -mirrorRadius * (1 - Math.cos(phi))
          : mirrorRadius * (1 - Math.cos(phi))) + thickness;
      const y = mirrorRadius * Math.sin(phi);
      frontShape.lineTo(x, y);
    }
    frontShape.closePath();

    const bodyGeo = new THREE.ExtrudeGeometry(frontShape, {
      depth,
      bevelEnabled: false,
      curveSegments: 1,
    });
    bodyGeo.translate(0, 0, -depth / 2);

    // Thin reflective front silver coat
    const coatShape = new THREE.Shape();
    const coatThick = 0.016;
    for (let i = 0; i <= segs; i++) {
      const phi = -mirrorHalfAngle + (i / segs) * (2 * mirrorHalfAngle);
      const x =
        (isConcave
          ? -mirrorRadius * (1 - Math.cos(phi))
          : mirrorRadius * (1 - Math.cos(phi))) - coatThick;
      const y = mirrorRadius * Math.sin(phi);
      if (i === 0) coatShape.moveTo(x, y);
      else coatShape.lineTo(x, y);
    }
    for (let i = segs; i >= 0; i--) {
      const phi = -mirrorHalfAngle + (i / segs) * (2 * mirrorHalfAngle);
      const x = isConcave
        ? -mirrorRadius * (1 - Math.cos(phi))
        : mirrorRadius * (1 - Math.cos(phi));
      const y = mirrorRadius * Math.sin(phi);
      coatShape.lineTo(x, y);
    }
    coatShape.closePath();
    const coatGeo = new THREE.ExtrudeGeometry(coatShape, {
      depth: depth - 0.04,
      bevelEnabled: false,
      curveSegments: 1,
    });
    coatGeo.translate(0, 0, -(depth - 0.04) / 2);

    return { bodyGeo, coatGeo };
  }, [params.mirrorType, mirrorRadius, mirrorHalfAngle]);

  useEffect(() => {
    return () => {
      mirrorShellGeos?.bodyGeo.dispose();
      mirrorShellGeos?.coatGeo.dispose();
    };
  }, [mirrorShellGeos]);

  return (
    <group key={`mirror-${params.mirrorType}`}>
      {/* Optical Bench Rail Base */}
      <mesh position={[0, 0.1, 0]} receiveShadow castShadow>
        <boxGeometry args={[7.4, 0.2, 1.3]} />
        <meshStandardMaterial color="#1E293B" roughness={0.62} metalness={0.5} />
      </mesh>
      {/* Principal Optical Axis Metallic Guide Bar */}
      <mesh position={[0, axisY, -0.06]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.008, 0.008, 7.2, 10]} />
        <meshStandardMaterial color="#475569" metalness={0.5} roughness={0.4} />
      </mesh>

      {/* Mirror Pedestal Stand */}
      <mesh position={[0, (axisY - 0.9) / 2 + 0.1, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.1, Math.max(0.18, axisY - 0.9), 20]} />
        <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} />
      </mesh>

      {/* 3D Mirror Surface (Concave, Convex, or Plane) — Strictly Anchored at Vertex x = 0 */}
      {params.mirrorType === 'plane' ? (
        <group position={[0, axisY, 0]}>
          <mesh position={[0.03, 0, 0]} castShadow>
            <boxGeometry args={[0.06, 2.0, 0.85]} />
            <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.45} />
          </mesh>
          <mesh position={[-0.006, 0, 0]}>
            <boxGeometry args={[0.014, 1.96, 0.82]} />
            <meshStandardMaterial color="#E2E8F0" metalness={0.94} roughness={0.1} />
          </mesh>
        </group>
      ) : (
        mirrorShellGeos && (
          <group position={[0, axisY, 0]}>
            {/* Matte Slate Structural Mirror Backing */}
            <mesh geometry={mirrorShellGeos.bodyGeo} castShadow receiveShadow>
              <meshStandardMaterial color="#334155" metalness={0.62} roughness={0.35} />
            </mesh>
            {/* Bright Silvered Reflective Optical Coating */}
            <mesh geometry={mirrorShellGeos.coatGeo}>
              <meshStandardMaterial
                color="#E2E8F0"
                emissive="#94A3B8"
                emissiveIntensity={0.22}
                metalness={0.92}
                roughness={0.08}
              />
            </mesh>
          </group>
        )
      )}

      {/* Focal Point (F) and Center of Curvature (C) Markers */}
      {params.mirrorType !== 'plane' && (
        <>
          <group position={[rays.fX, axisY, 0]}>
            <mesh>
              <sphereGeometry args={[0.055, 16, 16]} />
              <meshStandardMaterial color="#FBBF24" emissive="#D97706" emissiveIntensity={0.8} />
            </mesh>
            {showVectorLabels && (
              <Html position={[0, -0.22, 0]} center style={{ pointerEvents: 'none' }}>
                <div className="rounded bg-slate-950/85 px-1.5 py-0.5 text-[11px] font-semibold text-amber-300">
                  <MathFormula latex="F" />
                </div>
              </Html>
            )}
          </group>
          <group position={[rays.fX * 2, axisY, 0]}>
            <mesh>
              <sphereGeometry args={[0.055, 16, 16]} />
              <meshStandardMaterial color="#A78BFA" emissive="#7C3AED" emissiveIntensity={0.8} />
            </mesh>
            {showVectorLabels && (
              <Html position={[0, -0.22, 0]} center style={{ pointerEvents: 'none' }}>
                <div className="rounded bg-slate-950/85 px-1.5 py-0.5 text-[11px] font-semibold text-violet-300">
                  <MathFormula latex="C" />
                </div>
              </Html>
            )}
          </group>
        </>
      )}

      {/* Crisp Schematic Object Arrow (Sky Blue — No Chunky 3D Arrow Solid) */}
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
        <mesh position={[0, 0, 0]}>
          <sphereGeometry args={[0.032, 12, 12]} />
          <meshBasicMaterial color="#38BDF8" />
        </mesh>
        {showVectorLabels && (
          <Html position={[0, params.objectHeightM + 0.18, 0]} center style={{ pointerEvents: 'none' }}>
            <div className="whitespace-nowrap rounded bg-slate-950/85 px-1.5 py-0.5 text-[11px] text-sky-300">
              Object (<MathFormula latex="s_o" />)
            </div>
          </Html>
        )}
      </group>

      {/* Crisp Schematic Formed Image Arrow (Emerald Solid for Real, Rose Dashed for Virtual) */}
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
          {showVectorLabels && (
            <Html
              position={[0, imgH + (imgH >= 0 ? 0.18 : -0.2), 0]}
              center
              style={{ pointerEvents: 'none' }}
            >
              <div
                className={`whitespace-nowrap rounded bg-slate-950/85 px-1.5 py-0.5 text-[11px] ${
                  derived.isReal ? 'text-emerald-300' : 'text-rose-300'
                }`}
              >
                {derived.isReal ? 'Real' : 'Virtual'} (<MathFormula latex="s_i" />)
              </div>
            </Html>
          )}
        </group>
      )}

      {/* 3D Principal Optical Rays */}
      {showVectors && (
        <group>
          {/* Ray 1: Parallel -> Focal */}
          <RayBeam3D from={[objX, objTopY, 0]} to={rays.hit1} color="#FDE047" />
          <RayBeam3D from={rays.hit1} to={rays.r1End} color="#FDE047" />
          {!derived.isReal && hasFiniteImg && (
            <RayBeam3D from={rays.hit1} to={rays.r1VirtualEnd} color="#FDE047" dashed />
          )}

          {/* Ray 2: Vertex Symmetric Reflection (θ_i = θ_r) */}
          <RayBeam3D from={[objX, objTopY, 0]} to={rays.hit2} color="#38BDF8" />
          <RayBeam3D from={rays.hit2} to={rays.r2End} color="#38BDF8" />
          {!derived.isReal && hasFiniteImg && (
            <RayBeam3D from={rays.hit2} to={rays.r2VirtualEnd} color="#38BDF8" dashed />
          )}

          {/* Ray 3: Focal -> Parallel */}
          {rays.r3HitY !== null && (
            <>
              <RayBeam3D from={[objX, objTopY, 0]} to={[0, rays.r3HitY, 0]} color="#F472B6" />
              <RayBeam3D from={[0, rays.r3HitY, 0]} to={[rays.r3EndX, rays.r3HitY, 0]} color="#F472B6" />
              {!derived.isReal && hasFiniteImg && rays.r3VirtualEnd && (
                <RayBeam3D
                  from={[0, rays.r3HitY, 0]}
                  to={rays.r3VirtualEnd}
                  color="#F472B6"
                  dashed
                />
              )}
            </>
          )}
        </group>
      )}
    </group>
  );
}
