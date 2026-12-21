import { useMemo } from 'react';
import * as THREE from 'three';
import {
  BOX_H,
  BOX_HALF_X,
  BOX_HALF_Z,
  type EntropyChamberParams,
  type EntropyChamberState,
} from '../../physics/unit9/entropyChamber';
import { getBrushedMetalTextures } from '../../materials/proceduralPbr';

interface EntropyChamberSceneProps {
  params: EntropyChamberParams;
  state: EntropyChamberState;
}

export function EntropyChamberScene({ params, state }: EntropyChamberSceneProps) {
  const brass = useMemo(() => getBrushedMetalTextures('#D4A359', 2, 2), []);

  const boxW = BOX_HALF_X * 2;
  const boxD = BOX_HALF_Z * 2;
  const baseY = 0.16;

  return (
    <group key="entropy-chamber">
      {/* Machined Base Platform */}
      <mesh position={[0, baseY / 2, 0]} receiveShadow castShadow>
        <boxGeometry args={[boxW + 0.24, baseY, boxD + 0.24]} />
        <meshStandardMaterial color="#1E293B" roughness={0.58} metalness={0.55} />
      </mesh>

      {/* 4 Anodized Corner Rails & Top Frame */}
      {[
        [-BOX_HALF_X, -BOX_HALF_Z],
        [BOX_HALF_X, -BOX_HALF_Z],
        [-BOX_HALF_X, BOX_HALF_Z],
        [BOX_HALF_X, BOX_HALF_Z],
      ].map(([cx, cz], idx) => (
        <mesh key={idx} position={[cx, baseY + BOX_H / 2, cz]} castShadow>
          <boxGeometry args={[0.055, BOX_H, 0.055]} />
          <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.3} />
        </mesh>
      ))}

      {/* Translucent Adiabatic Glass Walls */}
      <mesh position={[0, baseY + BOX_H / 2, 0]}>
        <boxGeometry args={[boxW, BOX_H, boxD]} />
        <meshPhysicalMaterial
          color="#E0F2FE"
          transparent
          opacity={0.14}
          roughness={0.08}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Retractable Brass Central Partition Gate (slides smoothly up when removed!) */}
      <mesh
        position={[0, baseY + BOX_H / 2 + (params.partitionRemoved ? BOX_H + 0.25 : 0), 0]}
        castShadow
      >
        <boxGeometry args={[0.06, BOX_H - 0.02, boxD - 0.04]} />
        <meshStandardMaterial
          map={brass.map}
          metalness={0.82}
          roughness={0.26}
          transparent={params.partitionRemoved}
          opacity={params.partitionRemoved ? 0.35 : 0.92}
        />
      </mesh>

      {/* Bouncing Gas Molecules (colored cyan on left half, amber on right half so mixing is unmistakable) */}
      {state.particles.map((pt, idx) => {
        const isLeft = pt.x < 0;
        return (
          <mesh key={idx} position={[pt.x, baseY + pt.y, pt.z]}>
            <sphereGeometry args={[0.068, 16, 16]} />
            <meshStandardMaterial
              color={isLeft ? '#38BDF8' : '#F59E0B'}
              emissive={isLeft ? '#0284C7' : '#D97706'}
              emissiveIntensity={0.42}
              roughness={0.22}
              metalness={0.35}
            />
          </mesh>
        );
      })}
    </group>
  );
}
