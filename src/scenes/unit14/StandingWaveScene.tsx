import { useMemo } from 'react';
import { Line } from '@react-three/drei';
import {
  evaluateBeatDisplacement,
  evaluateStandingDisplacement,
  type StandingWaveParams,
} from '../../physics/unit14/standingWaves';

interface StandingWaveSceneProps {
  params: StandingWaveParams;
  simTime: number;
  visualPhaseRad: number;
}

export function StandingWaveScene({
  params,
  simTime,
  visualPhaseRad,
}: StandingWaveSceneProps) {
  const visualLen = 2.4 + (params.stringLengthM - 1.2) * 1.1;
  const stringY = 1.25;
  // Visual slow-motion factor applied ONLY to 3D scene animation time so physics & graphs remain exact
  const visualBeatTime = simTime * 0.28;

  // Crisp unlit <Line> wave curve (no 3D tube modeling for waves!)
  const wavePoints = useMemo(() => {
    const pts: [number, number, number][] = [];
    const samples = params.mode === 'beats' ? 240 : 140;
    for (let i = 0; i <= samples; i++) {
      const u = i / samples;
      const x = -visualLen / 2 + u * visualLen;
      const endTaper = Math.min(1, u * 16, (1 - u) * 16);
      const y =
        params.mode === 'standing-string'
          ? stringY + evaluateStandingDisplacement(u, visualPhaseRad, params)
          : stringY + evaluateBeatDisplacement(u * 6.0, visualBeatTime, params) * endTaper;
      pts.push([x, y, 0]);
    }
    return pts;
  }, [params, visualLen, visualPhaseRad, visualBeatTime]);

  // Crisp unlit dashed upper & lower envelopes
  const { upperEnvPts, lowerEnvPts } = useMemo(() => {
    const upper: [number, number, number][] = [];
    const lower: [number, number, number][] = [];
    const samples = 110;
    for (let i = 0; i <= samples; i++) {
      const u = i / samples;
      const x = -visualLen / 2 + u * visualLen;
      let env = 0;
      if (params.mode === 'standing-string') {
        env = params.amplitudeM * Math.abs(Math.sin(params.harmonicN * Math.PI * u));
      } else {
        const endTaper = Math.min(1, u * 16, (1 - u) * 16);
        const dk = (2 * Math.PI * (params.freq1Hz - params.freq2Hz)) / 4.5;
        const dw = 2 * Math.PI * (params.freq1Hz - params.freq2Hz);
        env = 0.48 * Math.abs(Math.cos(0.5 * (dk * (u * 6.0) - dw * visualBeatTime))) * endTaper;
      }
      upper.push([x, stringY + env, 0]);
      lower.push([x, stringY - env, 0]);
    }
    return { upperEnvPts: upper, lowerEnvPts: lower };
  }, [params, visualLen, visualBeatTime]);

  const nodes = useMemo(() => {
    const list: number[] = [];
    for (let k = 0; k <= params.harmonicN; k++) {
      list.push(-visualLen / 2 + (k / params.harmonicN) * visualLen);
    }
    return list;
  }, [params.harmonicN, visualLen]);

  return (
    <group key={params.mode}>
      {/* Physical Acoustic Lab Bench Base & Driver Posts (3D PBR Apparatus) */}
      <mesh position={[0, 0.09, 0]} receiveShadow castShadow>
        <boxGeometry args={[visualLen + 1.4, 0.18, 1.35]} />
        <meshStandardMaterial color="#1E293B" roughness={0.6} metalness={0.5} />
      </mesh>

      {[-visualLen / 2, visualLen / 2].map((px, idx) => (
        <group key={idx} position={[px, 0.18, 0]}>
          <mesh position={[0, (stringY - 0.18) / 2, 0]} castShadow>
            <cylinderGeometry args={[0.075, 0.1, stringY - 0.18, 20]} />
            <meshStandardMaterial color="#334155" metalness={0.72} roughness={0.28} />
          </mesh>
          <mesh position={[0, stringY - 0.18, 0]} castShadow>
            <cylinderGeometry args={[0.11, 0.11, 0.12, 22]} />
            <meshStandardMaterial
              color={idx === 0 ? '#F59E0B' : '#94A3B8'}
              metalness={0.82}
              roughness={0.22}
            />
          </mesh>
        </group>
      ))}

      {/* Equilibrium Reference Axis */}
      <Line
        points={[
          [-visualLen / 2, stringY, 0],
          [visualLen / 2, stringY, 0],
        ]}
        color="#64748B"
        lineWidth={1.2}
        dashed
        dashSize={0.12}
        gapSize={0.08}
        transparent
        opacity={0.6}
      />

      {/* Crisp Dashed Upper & Lower Envelopes */}
      <Line
        points={upperEnvPts}
        color="#FBBF24"
        lineWidth={1.5}
        dashed
        dashSize={0.1}
        gapSize={0.08}
        transparent
        opacity={0.55}
      />
      <Line
        points={lowerEnvPts}
        color="#FBBF24"
        lineWidth={1.5}
        dashed
        dashSize={0.1}
        gapSize={0.08}
        transparent
        opacity={0.42}
      />

      {/* Crisp Unlit Vibrating Wave Curve */}
      <Line
        points={wavePoints}
        color={params.mode === 'standing-string' ? '#38BDF8' : '#34D399'}
        lineWidth={3.2}
      />

      {/* Stationary Node Markers (Standing String Mode Only) */}
      {params.mode === 'standing-string' &&
        nodes.map((nx, idx) => (
          <mesh key={`n-${idx}`} position={[nx, stringY, 0]}>
            <sphereGeometry args={[0.052, 16, 16]} />
            <meshBasicMaterial color="#FB7185" />
          </mesh>
        ))}
    </group>
  );
}
