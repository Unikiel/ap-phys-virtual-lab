import { useMemo } from 'react';
import * as THREE from 'three';
import { Html, Line } from '@react-three/drei';
import type {
  DopplerPolarDerived,
  DopplerPolarParams,
} from '../../physics/unit14/dopplerPolarization';

interface DopplerPolarSceneProps {
  params: DopplerPolarParams;
  derived: DopplerPolarDerived;
  simTime: number;
  showVectorLabels: boolean;
}

function makeCirclePoints(cx: number, y: number, r: number, segs = 72): [number, number, number][] {
  const pts: [number, number, number][] = [];
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    pts.push([cx + Math.cos(a) * r, y, Math.sin(a) * r]);
  }
  return pts;
}

export function DopplerPolarScene({
  params,
  derived,
  simTime,
  showVectorLabels,
}: DopplerPolarSceneProps) {
  const waveY = 1.15;
  const polAngleRad = (params.analyzerAngleDeg * Math.PI) / 180;

  // All hooks unconditionally at top level — crisp unlit <Line> transverse EM waves!
  const { waveInVert, waveInHoriz, waveMid, waveOut, midTicks, outTicks } = useMemo(() => {
    const inV: [number, number, number][] = [];
    const inH: [number, number, number][] = [];
    for (let i = 0; i <= 72; i++) {
      const u = i / 72;
      const x = -2.55 + u * 1.35;
      inV.push([x, waveY + 0.42 * Math.sin(u * Math.PI * 4 - simTime * 6), 0]);
      inH.push([x, waveY, 0.42 * Math.sin(u * Math.PI * 4 - simTime * 6 + 0.9)]);
    }

    const mid: [number, number, number][] = [];
    const mTicks: [[number, number, number], [number, number, number]][] = [];
    for (let i = 0; i <= 84; i++) {
      const u = i / 84;
      const x = -1.2 + u * 1.8;
      const dy = 0.42 * Math.sin(u * Math.PI * 5 - simTime * 6);
      mid.push([x, waveY + dy, 0]);
      if (i % 7 === 0 && Math.abs(dy) > 0.04) {
        mTicks.push([
          [x, waveY, 0],
          [x, waveY + dy, 0],
        ]);
      }
    }

    const amp = 0.42 * Math.cos(polAngleRad);
    const out: [number, number, number][] = [];
    const oTicks: [[number, number, number], [number, number, number]][] = [];
    for (let i = 0; i <= 84; i++) {
      const u = i / 84;
      const x = 0.6 + u * 1.8;
      const disp = amp * Math.sin(u * Math.PI * 5 - simTime * 6);
      const y = waveY + disp * Math.cos(polAngleRad);
      const z = disp * Math.sin(polAngleRad);
      out.push([x, y, z]);
      if (i % 7 === 0 && Math.abs(disp) > 0.04) {
        oTicks.push([
          [x, waveY, 0],
          [x, y, z],
        ]);
      }
    }

    return {
      waveInVert: inV,
      waveInHoriz: inH,
      waveMid: mid,
      waveOut: out,
      midTicks: mTicks,
      outTicks: oTicks,
    };
  }, [simTime, polAngleRad]);

  if (params.mode === 'doppler') {
    const visualWaveSpeed = 1.45;
    const visualSrcSpeed = visualWaveSpeed * derived.machNumber;
    const period = 0.36;
    const cycleSpan = 4.6;
    const currentSrcX = -2.0 + ((simTime * visualSrcSpeed) % cycleSpan);
    const waveCount = 10;

    const rings: { cx: number; r: number; opacity: number }[] = [];
    const latestIdx = Math.floor(simTime / period);
    for (let k = 0; k < waveCount; k++) {
      const emitIdx = latestIdx - k;
      if (emitIdx < 0) continue;
      const age = simTime - emitIdx * period;
      if (age <= 0 || age > waveCount * period) continue;
      const r = age * visualWaveSpeed;
      const cx = currentSrcX - age * visualSrcSpeed;
      if (r > 0.05 && r < 4.4) {
        rings.push({ cx, r, opacity: Math.max(0.14, 1 - r / 4.4) });
      }
    }

    return (
      <group key="doppler">
        {/* Acoustic Field Floor Plane */}
        <mesh position={[0, 0.06, 0]} receiveShadow>
          <boxGeometry args={[6.4, 0.12, 4.4]} />
          <meshStandardMaterial color="#1E293B" roughness={0.65} metalness={0.45} />
        </mesh>

        {/* Moving Acoustic Emitter */}
        <group position={[currentSrcX, 0.45, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.17, 24, 24]} />
            <meshStandardMaterial
              color="#F59E0B"
              emissive="#D97706"
              emissiveIntensity={0.65}
              metalness={0.5}
              roughness={0.25}
            />
          </mesh>
          <Line
            points={[
              [0, 0, 0],
              [0.52, 0, 0],
            ]}
            color="#FDE047"
            lineWidth={2.6}
          />
          <Line
            points={[
              [0.38, 0, -0.09],
              [0.52, 0, 0],
              [0.38, 0, 0.09],
            ]}
            color="#FDE047"
            lineWidth={2.4}
          />
        </group>

        {/* Crisp Unlit Expanding Concentric Acoustic Wavefront Circles (No 3D Tori!) */}
        {rings.map((ring, idx) => (
          <Line
            key={idx}
            points={makeCirclePoints(ring.cx, 0.32, ring.r)}
            color={derived.isSupersonic ? '#FB7185' : '#38BDF8'}
            lineWidth={2.2}
            transparent
            opacity={ring.opacity}
          />
        ))}

        {/* Stationary Ahead & Behind Acoustic Microphones */}
        <group position={[2.6, 0.45, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.08, 0.11, 0.72, 18]} />
            <meshStandardMaterial color="#34D399" metalness={0.65} roughness={0.3} />
          </mesh>
          {showVectorLabels && (
            <Html position={[0, 0.58, 0]} center style={{ pointerEvents: 'none' }}>
              <div className="whitespace-nowrap rounded bg-slate-950/85 px-1.5 py-0.5 text-[11px] text-emerald-300">
                Ahead:{' '}
                {derived.freqFrontHz !== null
                  ? `${derived.freqFrontHz.toFixed(0)} Hz`
                  : 'Mach Shock'}
              </div>
            </Html>
          )}
        </group>
        <group position={[-2.6, 0.45, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.08, 0.11, 0.72, 18]} />
            <meshStandardMaterial color="#818CF8" metalness={0.65} roughness={0.3} />
          </mesh>
          {showVectorLabels && (
            <Html position={[0, 0.58, 0]} center style={{ pointerEvents: 'none' }}>
              <div className="whitespace-nowrap rounded bg-slate-950/85 px-1.5 py-0.5 text-[11px] text-indigo-300">
                Behind: {derived.freqBackHz.toFixed(0)} Hz
              </div>
            </Html>
          )}
        </group>
      </group>
    );
  }

  // Mode 2: Malus's Law Optical Polarization Bench
  const detectorGlow = Math.min(1.8, derived.transmissionFraction * 3.0);

  return (
    <group key="polarization">
      {/* Optical Bench Base */}
      <mesh position={[0, 0.08, 0]} receiveShadow castShadow>
        <boxGeometry args={[6.2, 0.16, 1.8]} />
        <meshStandardMaterial color="#1E293B" roughness={0.6} metalness={0.5} />
      </mesh>

      {/* Propagation Optical Axis */}
      <Line
        points={[
          [-2.55, waveY, 0],
          [2.4, waveY, 0],
        ]}
        color="#64748B"
        lineWidth={1.2}
        dashed
        dashSize={0.12}
        gapSize={0.08}
      />

      {/* Unpolarized Light Source Housing (Left) */}
      <mesh position={[-2.68, waveY, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.18, 0.22, 0.45, 24]} />
        <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.25} />
      </mesh>

      {/* Fixed Vertical Polarizer 1 (x = -1.2) */}
      <group position={[-1.2, waveY, 0]}>
        <mesh rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.68, 0.055, 16, 48]} />
          <meshStandardMaterial color="#64748B" metalness={0.8} roughness={0.24} />
        </mesh>
        <mesh rotation={[0, Math.PI / 2, 0]}>
          <circleGeometry args={[0.64, 40]} />
          <meshPhysicalMaterial
            color="#38BDF8"
            transparent
            opacity={0.22}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
        {[-0.36, -0.18, 0, 0.18, 0.36].map((sz, idx) => (
          <Line
            key={idx}
            points={[
              [0, -0.56, sz],
              [0, 0.56, sz],
            ]}
            color="#7DD3FC"
            lineWidth={1.8}
          />
        ))}
      </group>

      {/* Rotating Analyzer 2 (x = +0.6, rotated around X-axis by analyzerAngleDeg) */}
      <group position={[0.6, waveY, 0]} rotation={[polAngleRad, 0, 0]}>
        <mesh rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.68, 0.055, 16, 48]} />
          <meshStandardMaterial color="#F59E0B" metalness={0.82} roughness={0.22} />
        </mesh>
        <mesh rotation={[0, Math.PI / 2, 0]}>
          <circleGeometry args={[0.64, 40]} />
          <meshPhysicalMaterial
            color="#FBBF24"
            transparent
            opacity={0.22}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
        {[-0.36, -0.18, 0, 0.18, 0.36].map((sz, idx) => (
          <Line
            key={idx}
            points={[
              [0, -0.56, sz],
              [0, 0.56, sz],
            ]}
            color="#FDE047"
            lineWidth={1.8}
          />
        ))}
      </group>

      {/* Photodetector Screen (Right) */}
      <group position={[2.45, waveY, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.16, 1.15, 1.15]} />
          <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position={[-0.088, 0, 0]}>
          <boxGeometry args={[0.02, 0.96, 0.96]} />
          <meshStandardMaterial
            color="#34D399"
            emissive="#10B981"
            emissiveIntensity={0.05 + detectorGlow}
          />
        </mesh>
      </group>

      {/* Crisp Unlit Schematic Transverse EM Waves + E-Field Ticks (No 3D Wave Tubes!) */}
      <Line points={waveInVert} color="#38BDF8" lineWidth={2.5} />
      <Line points={waveInHoriz} color="#F472B6" lineWidth={2.2} />
      <Line points={waveMid} color="#38BDF8" lineWidth={2.8} />
      {midTicks.map((seg, idx) => (
        <Line key={`mt-${idx}`} points={seg} color="#38BDF8" lineWidth={1.3} transparent opacity={0.55} />
      ))}
      {Math.abs(Math.cos(polAngleRad)) > 0.02 && (
        <>
          <Line points={waveOut} color="#34D399" lineWidth={2.8} />
          {outTicks.map((seg, idx) => (
            <Line key={`ot-${idx}`} points={seg} color="#34D399" lineWidth={1.3} transparent opacity={0.55} />
          ))}
        </>
      )}
    </group>
  );
}
