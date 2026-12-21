import { useEffect, useMemo, useRef, type ComponentRef } from 'react';
import { useThree } from '@react-three/fiber';
import { Environment, Html, Lightformer, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { getOpticalBenchTextures } from '../materials/proceduralPbr';
import { MathFormula } from '../components/MathFormula';

export type CameraPreset = 'orbit' | 'front' | 'side' | 'top';

interface StudioRigProps {
  preset: CameraPreset;
  presetVersion: number;
  target?: [number, number, number];
  distance?: number;
  isDark?: boolean;
}

export function StudioRig({
  preset,
  presetVersion,
  target = [2.2, 0.85, 0],
  distance = 6.6,
  isDark = true,
}: StudioRigProps) {
  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null);
  const { camera } = useThree();
  const benchTex = useMemo(() => getOpticalBenchTextures(18, 18), []);

  useEffect(() => {
    const [tx, ty, tz] = target;
    let pos: [number, number, number];
    if (preset === 'front') {
      pos = [tx, ty + 0.2, tz + distance];
    } else if (preset === 'side') {
      pos = [tx + distance, ty + 0.4, tz + 0.01];
    } else if (preset === 'top') {
      pos = [tx, ty + distance * 1.15, tz + 0.05];
    } else {
      pos = [tx - distance * 0.24, ty + distance * 0.34, tz + distance * 0.86];
    }

    camera.position.set(pos[0], pos[1], pos[2]);
    camera.lookAt(tx, ty, tz);
    if (controlsRef.current) {
      controlsRef.current.target.set(tx, ty, tz);
      controlsRef.current.update();
    }
  }, [preset, presetVersion, camera, target[0], target[1], target[2], distance]);

  return (
    <>
      <color attach="background" args={[isDark ? '#111824' : '#E8EEF5']} />
      <fog attach="fog" args={[isDark ? '#111824' : '#E8EEF5', 22, 46]} />

      {/* Bright Precision Studio Lighting (Hemisphere + Warm Key + Cool Rim) */}
      <hemisphereLight
        args={[isDark ? '#DCEEFF' : '#FFFFFF', isDark ? '#334155' : '#CBD5E1', isDark ? 0.95 : 1.1]}
      />
      <directionalLight
        position={[6, 11, 8]}
        intensity={2.1}
        color="#FFF7ED"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={1}
        shadow-camera-far={35}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-bias={-0.0004}
      />
      <directionalLight position={[-7, 6, 5]} intensity={0.95} color="#BAE6FD" />
      <directionalLight position={[0, 4, -8]} intensity={0.65} color="#FDE68A" />

      {/* Procedural Studio Reflections (zero external HDRI CDN dependency) */}
      <Environment resolution={128}>
        <Lightformer intensity={2.2} position={[0, 8, 4]} scale={[14, 4, 1]} color="#F8FAFC" />
        <Lightformer intensity={1.4} position={[-8, 3, 2]} scale={[6, 6, 1]} color="#7DD3FC" />
        <Lightformer intensity={1.3} position={[8, 4, 2]} scale={[6, 4, 1]} color="#FEF3C7" />
      </Environment>

      {/* Optical Bench Floor (1 Three.js unit = 1.00 m) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[2.5, -0.02, 0]} receiveShadow>
        <planeGeometry args={[36, 36]} />
        <meshStandardMaterial
          map={benchTex.map}
          roughness={0.78}
          metalness={0.14}
          color={isDark ? '#D8E3F0' : '#CBD5E1'}
        />
      </mesh>

      {/* Subtle Flush 1.00 m Calibration Ruler centered beneath the apparatus */}
      <group position={[target[0], 0.005, 1.85]}>
        <mesh receiveShadow>
          <boxGeometry args={[1.0, 0.008, 0.025]} />
          <meshStandardMaterial color="#64748B" metalness={0.4} roughness={0.5} />
        </mesh>
        {[-0.5, -0.25, 0, 0.25, 0.5].map((tx, idx) => (
          <mesh key={tx} position={[tx, 0.005, 0]}>
            <boxGeometry args={[0.012, 0.01, idx === 0 || idx === 4 ? 0.12 : 0.06]} />
            <meshStandardMaterial color="#94A3B8" metalness={0.5} roughness={0.4} />
          </mesh>
        ))}
        <Html position={[0, 0.04, 0.16]} center style={{ pointerEvents: 'none' }}>
          <div className="pointer-events-none select-none whitespace-nowrap rounded bg-slate-950/75 px-1.5 py-0.5 text-[10px] text-slate-300 ring-1 ring-slate-600/40">
            <MathFormula latex="1.00\text{ m scale}" />
          </div>
        </Html>
      </group>

      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.08}
        minDistance={2.2}
        maxDistance={24}
        maxPolarAngle={Math.PI / 2 - 0.03}
      />
    </>
  );
}

export function buildQuatFromDirection(dx: number, dy: number, dz: number): THREE.Quaternion {
  const dir = new THREE.Vector3(dx, dy, dz);
  const len = dir.length();
  if (len < 1e-6) return new THREE.Quaternion();
  dir.divideScalar(len);
  return new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
}
