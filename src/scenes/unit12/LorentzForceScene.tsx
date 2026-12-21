import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { Line } from '@react-three/drei';
import { VectorArrow3D } from '../VectorArrow3D';
import type {
  LorentzDerived,
  LorentzParams,
  LorentzState,
} from '../../physics/unit12/lorentzForce';

interface LorentzForceSceneProps {
  params: LorentzParams;
  state: LorentzState;
  derived: LorentzDerived;
  carrierPhase: number;
  showVectors: boolean;
  showVectorLabels: boolean;
}

export function LorentzForceScene({
  params,
  state,
  derived,
  carrierPhase,
  showVectors,
  showVectorLabels,
}: LorentzForceSceneProps) {
  // All hooks MUST be called unconditionally at top level (React Rules of Hooks)
  const trailGeo = useMemo(() => {
    if (params.mode !== 'mass-spec' || state.trail.length < 2) return null;
    const pts = state.trail.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
    const curve = new THREE.CatmullRomCurve3(pts);
    const segs = Math.min(360, Math.max(24, pts.length * 3));
    return new THREE.TubeGeometry(curve, segs, 0.026, 12, false);
  }, [params.mode, state.trail]);

  useEffect(() => {
    return () => {
      trailGeo?.dispose();
    };
  }, [trailGeo]);

  // Grid of uniform vertical B-field arrows across cyclotron chamber
  const bGridCoords = useMemo(() => {
    const pts: [number, number][] = [];
    for (const x of [-2.0, -1.0, 0, 1.0, 2.0]) {
      for (const z of [-1.6, -0.55, 0.55, 1.6]) {
        pts.push([x, z]);
      }
    }
    return pts;
  }, []);

  // Parallel wire animated current carrier beads
  const wire1Beads = useMemo(() => {
    const arr: number[] = [];
    const count = 10;
    const dir = params.current1A >= 0 ? 1 : -1;
    const speedScale = Math.abs(params.current1A) / 6;
    for (let i = 0; i < count; i++) {
      const u = (((carrierPhase * speedScale * dir + i / count) % 1) + 1) % 1;
      arr.push(-2.0 + u * 4.0);
    }
    return arr;
  }, [carrierPhase, params.current1A]);

  const wire2Beads = useMemo(() => {
    const arr: number[] = [];
    const count = 10;
    const dir = params.current2A >= 0 ? 1 : -1;
    const speedScale = Math.abs(params.current2A) / 6;
    for (let i = 0; i < count; i++) {
      const u = (((carrierPhase * speedScale * dir + i / count) % 1) + 1) % 1;
      arr.push(-2.0 + u * 4.0);
    }
    return arr;
  }, [carrierPhase, params.current2A]);

  if (params.mode === 'parallel-wires') {
    const d = params.wireSeparationM;
    const z1 = -d / 2;
    const z2 = d / 2;
    const wireY = 1.15;
    const wireLen = 4.4;
    const isAttr = derived.wireInteraction === 'attractive';
    const isRep = derived.wireInteraction === 'repulsive';
    const forceColor = isAttr ? '#34D399' : isRep ? '#FB7185' : '#94A3B8';
    const f1DirZ = isAttr ? 1 : isRep ? -1 : 0;
    const f2DirZ = -f1DirZ;
    // Direction of B1 at Wire 2 (+z relative to Wire 1): I1 * i x (+k) = -I1 * j
    const b1SignY = params.current1A >= 0 ? -1 : 1;

    return (
      <group key="parallel-wires">
        {/* Optical Bench Base */}
        <mesh position={[0, 0.08, 0]} receiveShadow castShadow>
          <boxGeometry args={[5.4, 0.16, 3.2]} />
          <meshStandardMaterial color="#1E293B" roughness={0.62} metalness={0.48} />
        </mesh>

        {/* Insulator Stanchions for Both Wires */}
        {[-2.1, 2.1].map((x) =>
          [z1, z2].map((z, idx) => (
            <group key={`${x}-${idx}`} position={[x, 0.16, z]}>
              <mesh position={[0, (wireY - 0.16) / 2, 0]} castShadow>
                <cylinderGeometry args={[0.06, 0.085, wireY - 0.16, 20]} />
                <meshStandardMaterial color="#334155" metalness={0.55} roughness={0.4} />
              </mesh>
              <mesh position={[0, wireY - 0.16, 0]} castShadow>
                <cylinderGeometry args={[0.09, 0.09, 0.12, 20]} />
                <meshStandardMaterial color="#64748B" metalness={0.75} roughness={0.28} />
              </mesh>
            </group>
          )),
        )}

        {/* Wire 1 (Back, z = -d/2) */}
        <mesh position={[0, wireY, z1]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.055, 0.055, wireLen, 24]} />
          <meshStandardMaterial color="#D97746" metalness={0.88} roughness={0.2} />
        </mesh>

        {/* Wire 2 (Front, z = +d/2) */}
        <mesh position={[0, wireY, z2]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.055, 0.055, wireLen, 24]} />
          <meshStandardMaterial color="#E28852" metalness={0.88} roughness={0.2} />
        </mesh>

        {/* Drifting Current Carriers on Wire 1 & Wire 2 */}
        {Math.abs(params.current1A) > 0.05 &&
          wire1Beads.map((x, idx) => (
            <mesh key={`w1-${idx}`} position={[x, wireY, z1]}>
              <sphereGeometry args={[0.078, 14, 14]} />
              <meshStandardMaterial
                color="#38BDF8"
                emissive="#0284C7"
                emissiveIntensity={0.85}
              />
            </mesh>
          ))}
        {Math.abs(params.current2A) > 0.05 &&
          wire2Beads.map((x, idx) => (
            <mesh key={`w2-${idx}`} position={[x, wireY, z2]}>
              <sphereGeometry args={[0.078, 14, 14]} />
              <meshStandardMaterial
                color="#FBBF24"
                emissive="#D97706"
                emissiveIntensity={0.85}
              />
            </mesh>
          ))}

        {/* Crisp Unlit Concentric B1 Magnetic Field Circles + Tangent Chevrons around Wire 1 */}
        {Math.abs(params.current1A) > 0.1 &&
          [-1.1, 0, 1.1].map((rx) => {
            const makeYZCircle = (radius: number): [number, number, number][] => {
              const pts: [number, number, number][] = [];
              for (let i = 0; i <= 64; i++) {
                const a = (i / 64) * Math.PI * 2;
                pts.push([0, Math.sin(a) * radius, Math.cos(a) * radius]);
              }
              return pts;
            };
            const tipY = b1SignY * 0.06;
            const tailY = -b1SignY * 0.08;
            return (
              <group key={`ring-${rx}`} position={[rx, wireY, z1]}>
                <Line
                  points={makeYZCircle(d)}
                  color="#818CF8"
                  lineWidth={1.8}
                  transparent
                  opacity={0.78}
                />
                <Line
                  points={makeYZCircle(d * 0.55)}
                  color="#818CF8"
                  lineWidth={1.3}
                  transparent
                  opacity={0.45}
                />
                {/* Tangent Right-Hand-Rule Chevron on Ring at Wire 2 */}
                <Line
                  points={[
                    [-0.06, tailY, d],
                    [0, tipY, d],
                    [0.06, tailY, d],
                  ]}
                  color="#A5B4FC"
                  lineWidth={2.2}
                />
              </group>
            );
          })}

        {/* Magnetic Field Vector B1 at Wire 2 */}
        {Math.abs(params.current1A) > 0.1 && (
          <VectorArrow3D
            origin={[0.85, wireY, z2]}
            vector={[0, b1SignY * 1.0, 0]}
            scale={0.85}
            minLength={0.65}
            maxLength={1.0}
            color="#A5B4FC"
            labelLatex={`\\vec{B}_1 = ${derived.b1AtWire2MicroT.toFixed(1)}\\,\\mu\\text{T}`}
            visible={showVectors}
            showLabel={showVectorLabels}
          />
        )}

        {/* Newton's Third Law Attractive / Repulsive Force Vectors on Wire 1 & Wire 2 */}
        {f1DirZ !== 0 && (
          <>
            <VectorArrow3D
              origin={[-0.42, wireY, z1]}
              vector={[0, 0, f1DirZ * Math.max(derived.forcePerLengthMicroNPerM, 1)]}
              scale={0.04}
              minLength={0.52}
              maxLength={1.25}
              color={forceColor}
              labelLatex={`\\vec{F}_{2\\to 1}`}
              labelOffset={[-0.22, 0.2, 0]}
              visible={showVectors}
              showLabel={showVectorLabels}
            />
            <VectorArrow3D
              origin={[0.38, wireY, z2]}
              vector={[0, 0, f2DirZ * Math.max(derived.forcePerLengthMicroNPerM, 1)]}
              scale={0.04}
              minLength={0.52}
              maxLength={1.25}
              color={forceColor}
              labelLatex={`\\vec{F}_{1\\to 2}`}
              labelOffset={[0.22, 0.2, 0]}
              visible={showVectors}
              showLabel={showVectorLabels}
            />
          </>
        )}
      </group>
    );
  }

  // Mode 1: Mass Spectrometer / Cyclotron / Crossed E x B Velocity Selector
  const chargePositive = params.chargeQ >= 0;
  const particleColor = chargePositive ? '#FB7185' : '#38BDF8';
  const particleEmissive = chargePositive ? '#E11D48' : '#0284C7';
  const bArrowHeight = 0.55 + (params.magneticB / 2.5) * 0.7;

  return (
    <group key="mass-spec">
      {/* Anodized Cyclotron Vacuum Chamber Base */}
      <mesh position={[0, 0.08, 0]} receiveShadow castShadow>
        <boxGeometry args={[5.4, 0.16, 4.4]} />
        <meshStandardMaterial color="#1E293B" roughness={0.6} metalness={0.5} />
      </mesh>

      {/* Recessed Copper Magnet Pole Plate */}
      <mesh position={[0, 0.168, 0]} receiveShadow>
        <cylinderGeometry args={[2.15, 2.15, 0.02, 64]} />
        <meshStandardMaterial color="#0F172A" roughness={0.5} metalness={0.65} />
      </mesh>
      <mesh position={[0, 0.18, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.15, 0.032, 16, 72]} />
        <meshStandardMaterial color="#6366F1" metalness={0.75} roughness={0.25} />
      </mesh>

      {/* Crisp Unlit Uniform Vertical B-Field Arrows (+y) */}
      {bGridCoords.map(([gx, gz], idx) => (
        <group key={idx} position={[gx, 0.2, gz]}>
          <Line
            points={[
              [0, 0, 0],
              [0, bArrowHeight, 0],
            ]}
            color="#818CF8"
            lineWidth={1.6}
            transparent
            opacity={0.58}
          />
          <Line
            points={[
              [-0.05, bArrowHeight - 0.1, 0],
              [0, bArrowHeight, 0],
              [0.05, bArrowHeight - 0.1, 0],
            ]}
            color="#A5B4FC"
            lineWidth={1.6}
            transparent
            opacity={0.72}
          />
        </group>
      ))}

      {/* Crossed Electric Field Velocity Selector Plates (z = ±1.75 m, E along -z) */}
      {params.eSelectorEnabled && (
        <group>
          {/* Back Negative Plate (-z) */}
          <mesh position={[0, 1.1, -1.75]} castShadow>
            <boxGeometry args={[4.6, 1.0, 0.08]} />
            <meshStandardMaterial
              color="#38BDF8"
              emissive="#0284C7"
              emissiveIntensity={0.25}
              metalness={0.72}
              roughness={0.25}
              transparent
              opacity={0.42}
            />
          </mesh>
          {/* Front Positive Plate (+z) */}
          <mesh position={[0, 1.1, 1.75]} castShadow>
            <boxGeometry args={[4.6, 1.0, 0.08]} />
            <meshStandardMaterial
              color="#FB7185"
              emissive="#E11D48"
              emissiveIntensity={0.25}
              metalness={0.72}
              roughness={0.25}
              transparent
              opacity={0.26}
            />
          </mesh>
          {/* Uniform Electric Field Arrows pointing along -z (Crisp Unlit Lines) */}
          {[-1.5, 0, 1.5].map((ex) => (
            <group key={`e-${ex}`} position={[ex, 1.1, 0]}>
              <Line
                points={[
                  [0, 0, 1.35],
                  [0, 0, -1.42],
                ]}
                color="#C084FC"
                lineWidth={1.8}
                transparent
                opacity={0.62}
              />
              <Line
                points={[
                  [-0.06, 0, -1.28],
                  [0, 0, -1.42],
                  [0.06, 0, -1.28],
                ]}
                color="#E879F9"
                lineWidth={1.8}
                transparent
                opacity={0.78}
              />
            </group>
          ))}
        </group>
      )}

      {/* Smooth 3D TubeGeometry Glowing Trajectory Trail */}
      {trailGeo && (
        <mesh geometry={trailGeo}>
          <meshStandardMaterial
            color={chargePositive ? '#FDE047' : '#67E8F9'}
            emissive={chargePositive ? '#F59E0B' : '#06B6D4'}
            emissiveIntensity={0.75}
            roughness={0.25}
            metalness={0.3}
          />
        </mesh>
      )}

      {/* Charged Particle Sphere */}
      <mesh position={[state.x, state.y, state.z]} castShadow>
        <sphereGeometry args={[0.14, 28, 28]} />
        <meshStandardMaterial
          color={particleColor}
          emissive={particleEmissive}
          emissiveIntensity={0.7}
          metalness={0.28}
          roughness={0.2}
        />
      </mesh>

      {/* CoM-Anchored Schematic Vectors: v, F_B, and (if selector active) F_E */}
      <VectorArrow3D
        origin={[state.x, state.y, state.z]}
        vector={[state.vx, state.vy, state.vz]}
        scale={0.32}
        minLength={0.5}
        maxLength={1.6}
        color="#38BDF8"
        labelLatex={`\\vec{v} = ${derived.speed.toFixed(2)}\\text{ m/s}`}
        visible={showVectors}
        showLabel={showVectorLabels}
      />

      <VectorArrow3D
        origin={[state.x, state.y, state.z]}
        vector={derived.fbVec}
        scale={0.14}
        minLength={0.5}
        maxLength={1.6}
        color="#FBBF24"
        labelLatex={`\\vec{F}_B = ${derived.fMagN.toFixed(1)}\\text{ N}`}
        labelOffset={[0, 0.15, 0]}
        visible={showVectors}
        showLabel={showVectorLabels}
      />

      {params.eSelectorEnabled && (
        <VectorArrow3D
          origin={[state.x, state.y, state.z]}
          vector={derived.feVec}
          scale={0.14}
          minLength={0.5}
          maxLength={1.6}
          color="#C084FC"
          labelLatex={`\\vec{F}_E = ${Math.abs(params.chargeQ * params.electricE).toFixed(1)}\\text{ N}`}
          labelOffset={[0, -0.18, 0]}
          visible={showVectors}
          showLabel={showVectorLabels}
        />
      )}
    </group>
  );
}
