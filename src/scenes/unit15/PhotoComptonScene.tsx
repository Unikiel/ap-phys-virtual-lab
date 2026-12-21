import { useMemo } from 'react';
import * as THREE from 'three';
import { Line } from '@react-three/drei';
import { VectorArrow3D } from '../VectorArrow3D';
import {
  CATHODE_METALS,
  type PhotoComptonDerived,
  type PhotoComptonParams,
} from '../../physics/unit15/photoelectricCompton';

interface PhotoComptonSceneProps {
  params: PhotoComptonParams;
  derived: PhotoComptonDerived;
  simTime: number;
  showVectors: boolean;
  showVectorLabels: boolean;
}

export function PhotoComptonScene({
  params,
  derived,
  simTime,
  showVectors,
  showVectorLabels,
}: PhotoComptonSceneProps) {
  const tubeY = params.mode === 'compton' ? 1.62 : 1.15;

  // All hooks unconditionally at top level — crisp unlit <Line> X-ray wavepackets (no 3D tubes!)
  const incXrayPts = useMemo(() => {
    const pts: [number, number, number][] = [];
    const samples = 160;
    for (let i = 0; i <= samples; i++) {
      const u = i / samples;
      const x = -1.85 + u * 1.8;
      const y = tubeY + 0.12 * Math.sin(u * Math.PI * 10 - simTime * 9);
      pts.push([x, y, 0]);
    }
    return pts;
  }, [tubeY, simTime]);

  const scatXrayPts = useMemo(() => {
    const phiRad = (params.scatterAngleDeg * Math.PI) / 180;
    const dx = Math.cos(phiRad);
    const dy = Math.sin(phiRad);
    const nx = -dy;
    const ny = dx;
    const freqScale = params.xrayLambdaPm / Math.max(derived.scatteredLambdaPm, 1);
    const cycles = Math.max(4, 10 * freqScale);
    const pts: [number, number, number][] = [];
    const samples = 160;
    for (let i = 0; i <= samples; i++) {
      const u = i / samples;
      const dist = 0.08 + u * 1.65;
      const wave = 0.12 * Math.sin(u * Math.PI * cycles - simTime * 9);
      pts.push([dist * dx + wave * nx, tubeY + dist * dy + wave * ny, 0]);
    }
    return pts;
  }, [tubeY, params.scatterAngleDeg, params.xrayLambdaPm, derived.scatteredLambdaPm, simTime]);

  if (params.mode === 'compton') {
    const recoilRad = -(derived.recoilAngleDeg * Math.PI) / 180;
    const recoilFrac = (simTime * 0.65) % 1;
    const maxTravel = 1.28;
    const ex = Math.cos(recoilRad) * recoilFrac * maxTravel;
    const ey = Math.max(0.32, tubeY + Math.sin(recoilRad) * recoilFrac * maxTravel);
    const phiRad = (params.scatterAngleDeg * Math.PI) / 180;

    return (
      <group key="compton">
        {/* Scattering Chamber Base */}
        <mesh position={[0, 0.08, 0]} receiveShadow>
          <boxGeometry args={[5.8, 0.16, 2.8]} />
          <meshStandardMaterial color="#1E293B" roughness={0.62} metalness={0.5} />
        </mesh>

        {/* Reference Forward Axis */}
        <Line
          points={[
            [-2.2, tubeY, 0],
            [2.2, tubeY, 0],
          ]}
          color="#64748B"
          lineWidth={1.2}
          dashed
          dashSize={0.12}
          gapSize={0.08}
        />

        {/* Target Electron Origin Marker */}
        <mesh position={[0, tubeY, 0]}>
          <sphereGeometry args={[0.1, 22, 22]} />
          <meshStandardMaterial
            color="#38BDF8"
            emissive="#0284C7"
            emissiveIntensity={0.6}
            transparent
            opacity={0.45}
          />
        </mesh>

        {/* Crisp Unlit Incident & Scattered X-Ray Photon Wavepackets */}
        <Line points={incXrayPts} color="#C084FC" lineWidth={2.8} />
        <Line points={scatXrayPts} color="#FBBF24" lineWidth={2.8} />

        {/* Recoiling Electron Sphere */}
        {derived.recoilElectronKeV > 0.01 && (
          <mesh position={[ex, ey, 0]} castShadow>
            <sphereGeometry args={[0.095, 20, 20]} />
            <meshStandardMaterial color="#38BDF8" emissive="#0EA5E9" emissiveIntensity={1.1} />
          </mesh>
        )}

        {/* Momentum Vectors */}
        <VectorArrow3D
          origin={[0, tubeY, 0]}
          vector={[Math.cos(phiRad), Math.sin(phiRad), 0]}
          scale={1.15}
          minLength={0.9}
          maxLength={1.25}
          color="#FBBF24"
          labelLatex={`\\lambda' = ${derived.scatteredLambdaPm.toFixed(1)}\\text{ pm}`}
          visible={showVectors}
          showLabel={showVectorLabels}
        />
        {derived.recoilElectronKeV > 0.01 && (
          <VectorArrow3D
            origin={[0, tubeY, 0]}
            vector={[Math.cos(recoilRad), Math.sin(recoilRad), 0]}
            scale={1.15}
            minLength={0.85}
            maxLength={1.2}
            color="#38BDF8"
            labelLatex={`K_e = ${derived.recoilElectronKeV.toFixed(1)}\\text{ keV}`}
            visible={showVectors}
            showLabel={showVectorLabels}
          />
        )}
      </group>
    );
  }

  // Mode 1: Evacuated Photoelectric Quartz Cell
  const cathodeX = -1.45;
  const anodeX = 1.45;
  const tubeSpan = anodeX - cathodeX;
  const metalColor = CATHODE_METALS[params.metal].color;
  const rayCount = Math.max(2, Math.round((params.intensityPct / 100) * 5));
  const electronCount = derived.emitsElectrons
    ? Math.max(3, Math.round((params.intensityPct / 100) * 9))
    : 0;

  return (
    <group key="photoelectric">
      {/* Lab Bench Base */}
      <mesh position={[0, 0.08, 0]} receiveShadow castShadow>
        <boxGeometry args={[5.4, 0.16, 2.6]} />
        <meshStandardMaterial color="#1E293B" roughness={0.62} metalness={0.5} />
      </mesh>

      {/* Evacuated Translucent Quartz Vacuum Phototube */}
      <mesh position={[0, tubeY, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.78, 0.78, 3.6, 48, 1, true]} />
        <meshPhysicalMaterial
          color="#E2E8F0"
          transparent
          opacity={0.18}
          roughness={0.08}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      {[-1.8, 1.8].map((rx, idx) => (
        <mesh key={idx} position={[rx, tubeY, 0]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.78, 0.04, 16, 48]} />
          <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.25} />
        </mesh>
      ))}

      {/* Twin Curved Cradle Mounts Bolted to Bench Supporting Quartz Tube */}
      {[-1.2, 1.2].map((cx, idx) => (
        <mesh key={`cradle-${idx}`} position={[cx, (tubeY - 0.78 + 0.16) / 2, 0]} castShadow>
          <boxGeometry args={[0.16, Math.max(0.18, tubeY - 0.78 - 0.12), 0.75]} />
          <meshStandardMaterial color="#334155" metalness={0.65} roughness={0.38} />
        </mesh>
      ))}

      {/* Metal Target Cathode Plate (Left) */}
      <mesh position={[cathodeX, tubeY, 0]} castShadow>
        <boxGeometry args={[0.12, 1.15, 0.92]} />
        <meshStandardMaterial
          color={metalColor}
          metalness={0.88}
          roughness={0.2}
          emissive={derived.emitsElectrons ? derived.beamHex : '#000000'}
          emissiveIntensity={derived.emitsElectrons ? 0.25 : 0}
        />
      </mesh>

      {/* Collector Anode Plate (Right) */}
      <mesh position={[anodeX, tubeY, 0]} castShadow>
        <boxGeometry args={[0.12, 1.15, 0.92]} />
        <meshStandardMaterial
          color="#64748B"
          metalness={0.82}
          roughness={0.25}
          emissive={derived.reachesAnode ? '#10B981' : '#000000'}
          emissiveIntensity={derived.reachesAnode ? 0.55 : 0}
        />
      </mesh>

      {/* Overhead Monochromatic Lamp on Anodized Gantry Post + Crisp Unlit Wavy Light Rays */}
      {(() => {
        const lampPos: [number, number, number] = [-0.2, tubeY + 1.45, 0];
        const targetX = cathodeX + 0.08;
        const targetY = tubeY;
        const dx = targetX - lampPos[0];
        const dy = targetY - lampPos[1];
        const beamLen = Math.hypot(dx, dy);
        const zRot = -Math.atan2(-dx, -dy);
        const dirX = dx / beamLen;
        const dirY = dy / beamLen;
        const perpX = -dirY;
        const perpY = dirX;
        const nozzleX = lampPos[0] + dirX * 0.24;
        const nozzleY = lampPos[1] + dirY * 0.24;
        const travelX = targetX - nozzleX;
        const travelY = targetY - nozzleY;
        const waveCycles = Math.max(3, Math.min(9, Math.round(params.photonFreqPHz * 5.5)));

        return (
          <group>
            {/* Gantry Vertical Post & Boom Arm Mounted to Rear Edge of Lab Bench */}
            <mesh position={[lampPos[0], (lampPos[1] + 0.16) / 2, -0.95]} castShadow>
              <cylinderGeometry args={[0.042, 0.055, lampPos[1] - 0.16, 16]} />
              <meshStandardMaterial color="#334155" metalness={0.72} roughness={0.32} />
            </mesh>
            <mesh position={[lampPos[0], lampPos[1], -0.475]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.036, 0.036, 0.95, 16]} />
              <meshStandardMaterial color="#475569" metalness={0.75} roughness={0.28} />
            </mesh>
            <mesh position={lampPos} castShadow>
              <sphereGeometry args={[0.085, 16, 16]} />
              <meshStandardMaterial color="#64748B" metalness={0.8} roughness={0.24} />
            </mesh>

            {/* Lamp Barrel Oriented Strictly Toward Cathode */}
            <group position={lampPos} rotation={[0, 0, zRot]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.16, 0.2, 0.46, 24]} />
                <meshStandardMaterial color="#334155" metalness={0.78} roughness={0.25} />
              </mesh>
              <mesh position={[0, -0.24, 0]}>
                <cylinderGeometry args={[0.125, 0.125, 0.05, 20]} />
                <meshStandardMaterial
                  color={derived.beamHex}
                  emissive={derived.beamHex}
                  emissiveIntensity={1.1}
                />
              </mesh>
            </group>

            {/* Crisp Unlit Wavy Schematic Light Rays Streaming From Nozzle to Cathode */}
            {Array.from({ length: rayCount }).map((_, idx) => {
              const lateral = (idx - (rayCount - 1) / 2) * 0.075;
              const pts: [number, number, number][] = [];
              const steps = 44;
              for (let j = 0; j <= steps; j++) {
                const u = j / steps;
                const w = 0.035 * Math.sin(u * Math.PI * 2 * waveCycles - simTime * 11 + idx * 0.7);
                const px = nozzleX + u * travelX + perpX * (lateral + w);
                const py = nozzleY + u * travelY + perpY * (lateral + w);
                pts.push([px, py, 0]);
              }
              return (
                <Line
                  key={`ray-${idx}`}
                  points={pts}
                  color={derived.beamHex}
                  lineWidth={2.0}
                  transparent
                  opacity={0.85}
                />
              );
            })}
          </group>
        );
      })()}

      {/* Ejected Photoelectrons */}
      {Array.from({ length: electronCount }).map((_, idx) => {
        const u =
          ((simTime * (0.45 + Math.sqrt(derived.kMaxEV) * 0.35) + idx / electronCount) % 1 + 1) % 1;
        let xFrac: number;
        if (derived.reachesAnode) {
          xFrac = u;
        } else {
          const maxReach = Math.min(0.92, derived.kMaxEV / Math.max(params.retardingVoltageV, 0.01));
          xFrac = 4 * maxReach * u * (1 - u);
        }
        const ex = cathodeX + 0.08 + xFrac * (tubeSpan - 0.16);
        const ey = tubeY + ((idx % 3) - 1) * 0.24;
        const ez = (Math.floor(idx / 3) - 1) * 0.22;
        return (
          <mesh key={`el-${idx}`} position={[ex, ey, ez]}>
            <sphereGeometry args={[0.056, 14, 14]} />
            <meshStandardMaterial color="#38BDF8" emissive="#0EA5E9" emissiveIntensity={1.2} />
          </mesh>
        );
      })}
    </group>
  );
}
