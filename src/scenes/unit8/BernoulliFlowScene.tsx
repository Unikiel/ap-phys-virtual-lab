import { useEffect, useMemo } from 'react';
import { Line } from '@react-three/drei';
import * as THREE from 'three';
import {
  VENTURI_HALF_LEN,
  venturiAreaAtX,
  venturiRadiusAtX,
  type BernoulliFlowDerived,
  type BernoulliFlowParams,
  type BernoulliFlowState,
} from '../../physics/unit8/bernoulliFlow';
import { getBrushedMetalTextures } from '../../materials/proceduralPbr';
import { VectorArrow3D } from '../VectorArrow3D';

interface BernoulliFlowSceneProps {
  params: BernoulliFlowParams;
  state: BernoulliFlowState;
  derived: BernoulliFlowDerived;
  showVectors: boolean;
  showVectorLabels: boolean;
}

const PIPE_Y = 1.25;

export function BernoulliFlowScene({
  params,
  state,
  derived,
  showVectors,
  showVectorLabels,
}: BernoulliFlowSceneProps) {
  const metal = useMemo(() => getBrushedMetalTextures('#94A3B8', 2, 2), []);

  // Build contoured horizontal Venturi lathe geometry
  const venturiGeo = useMemo(() => {
    const pts: THREE.Vector2[] = [];
    const segs = 48;
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const x = -VENTURI_HALF_LEN + u * (VENTURI_HALF_LEN * 2);
      const r = venturiRadiusAtX(x, params);
      // Lathe rotates around Y axis; rotating mesh by -PI/2 around Z maps local +Y -> world +X
      pts.push(new THREE.Vector2(r, x));
    }
    return new THREE.LatheGeometry(pts, 36);
  }, [params.inletArea, params.throatArea]);

  // Precompute cumulative travel-time lookup along Venturi pipe so tracers satisfy exact v(x) = Q / A(x)
  const venturiLookup = useMemo(() => {
    const N = 120;
    const xs: number[] = [];
    const ts: number[] = [];
    let tCum = 0;
    const dx = (VENTURI_HALF_LEN * 2) / N;
    for (let i = 0; i <= N; i++) {
      const x = -VENTURI_HALF_LEN + i * dx;
      xs.push(x);
      ts.push(tCum);
      const aMid = venturiAreaAtX(x + dx * 0.5, params);
      const vMid = Math.max(0.15, derived.flowRateQ / aMid);
      tCum += dx / vMid;
    }
    return { xs, ts, totalT: tCum };
  }, [params.inletArea, params.throatArea, derived.flowRateQ]);

  const sampleVenturiX = (timeMod: number): number => {
    const { xs, ts, totalT } = venturiLookup;
    const target = ((timeMod % totalT) + totalT) % totalT;
    let lo = 0;
    let hi = ts.length - 1;
    while (lo < hi - 1) {
      const mid = (lo + hi) >> 1;
      if (ts[mid] <= target) lo = mid;
      else hi = mid;
    }
    const span = Math.max(1e-6, ts[hi] - ts[lo]);
    const frac = (target - ts[lo]) / span;
    return xs[lo] + frac * (xs[hi] - xs[lo]);
  };

  const tankX = -1.9;
  const tankR = 0.68;
  const spoutX = tankX + tankR + 0.14;
  const spoutY = derived.spoutElevation;

  const jetTubeGeo = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const steps = 40;
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * derived.fallTime;
      const x = spoutX + derived.effluxSpeed * t;
      const y = Math.max(0.03, spoutY - 0.5 * params.gravity * t * t);
      pts.push(new THREE.Vector3(x, y, 0));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    return new THREE.TubeGeometry(curve, 48, 0.042, 14, false);
  }, [spoutX, spoutY, derived.effluxSpeed, derived.fallTime, params.gravity]);

  useEffect(() => {
    return () => {
      venturiGeo.dispose();
    };
  }, [venturiGeo]);

  useEffect(() => {
    return () => {
      jetTubeGeo.dispose();
    };
  }, [jetTubeGeo]);

  // Animated droplets along exact Torricelli parabola at true real-time speed sqrt(2gh)
  const droplets = useMemo(() => {
    const list: [number, number, number][] = [];
    const count = 12;
    const fallT = Math.max(0.05, derived.fallTime);
    for (let i = 0; i < count; i++) {
      const t = (((state.streamPhase + (i / count) * fallT) % fallT) + fallT) % fallT;
      const x = spoutX + derived.effluxSpeed * t;
      const y = Math.max(0.04, spoutY - 0.5 * params.gravity * t * t);
      list.push([x, y, 0]);
    }
    return list;
  }, [state.streamPhase, spoutX, spoutY, derived.effluxSpeed, derived.fallTime, params.gravity]);

  if (params.mode === 'venturi') {
    const rInlet = venturiRadiusAtX(-2.0, params);
    const rThroat = venturiRadiusAtX(0, params);
    const maxTopOffset = 2.45;
    const maxHead = Math.max(3.5, derived.piezoH1 * 1.1, derived.piezoH2 * 1.1);
    const hScale = maxTopOffset / maxHead; // dynamic visual scale so columns never saturate at high P1 / low rho

    // 3 streamline lanes * 8 particles = 24 crisp tracer beads
    const tracers: { key: string; pos: [number, number, number]; isFast: boolean }[] = [];
    const radialFracs = [0, 0.52, -0.52];
    for (let lane = 0; lane < radialFracs.length; lane++) {
      for (let k = 0; k < 8; k++) {
        const tOffset = ((k + lane * 0.33) / 8) * venturiLookup.totalT;
        const px = sampleVenturiX(state.streamPhase + tOffset);
        const localR = venturiRadiusAtX(px, params);
        const py = PIPE_Y + radialFracs[lane] * localR * 0.72;
        const pz = lane === 0 ? 0 : lane === 1 ? 0.08 : -0.08;
        tracers.push({
          key: `${lane}-${k}`,
          pos: [px, py, pz],
          isFast: Math.abs(px) < 0.75,
        });
      }
    }

    const piezoStations = [
      { x: -2.0, r: rInlet, piezoH: derived.piezoH1 },
      { x: 0.0, r: rThroat, piezoH: derived.piezoH2 },
      { x: 2.0, r: rInlet, piezoH: derived.piezoH1 },
    ];

    return (
      <group key="venturi">
        {/* Twin Steel Pipe Cradles */}
        {[-2.2, 2.2].map((sx) => (
          <mesh key={sx} position={[sx, (PIPE_Y - rInlet) / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.24, Math.max(0.2, PIPE_Y - rInlet), 0.75]} />
            <meshStandardMaterial map={metal.map} roughness={0.44} metalness={0.72} />
          </mesh>
        ))}

        {/* Contoured Translucent Glass Venturi Pipe */}
        <mesh position={[0, PIPE_Y, 0]} rotation={[0, 0, -Math.PI / 2]} geometry={venturiGeo}>
          <meshPhysicalMaterial
            color="#38BDF8"
            transparent
            opacity={0.22}
            roughness={0.12}
            metalness={0.1}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>

        {/* Inlet & Outlet Brass Flanges */}
        {[-VENTURI_HALF_LEN, VENTURI_HALF_LEN].map((fx) => (
          <mesh key={fx} position={[fx, PIPE_Y, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[rInlet + 0.02, 0.035, 14, 36]} />
            <meshStandardMaterial color="#D4A359" roughness={0.3} metalness={0.82} />
          </mesh>
        ))}

        {/* 3 Vertical Piezometer Tubes with Live Pressure Fluid Columns (meniscus measured from shared PIPE_Y) */}
        {piezoStations.map((st, idx) => {
          const baseY = PIPE_Y + st.r;
          const meniscusY =
            PIPE_Y + Math.min(maxTopOffset, Math.max(st.r + 0.04, st.piezoH * hScale));
          const fluidH = Math.max(0.04, meniscusY - baseY);
          const standpipeH = Math.max(0.4, PIPE_Y + maxTopOffset + 0.16 - baseY);
          return (
            <group key={idx} position={[st.x, baseY, 0]}>
              {/* Outer Glass Standpipe */}
              <mesh position={[0, standpipeH / 2, 0]}>
                <cylinderGeometry args={[0.085, 0.085, standpipeH, 20, 1, true]} />
                <meshPhysicalMaterial
                  color="#E2E8F0"
                  transparent
                  opacity={0.24}
                  roughness={0.1}
                  depthWrite={false}
                />
              </mesh>
              {/* Live Static Pressure Fluid Column */}
              <mesh position={[0, fluidH / 2, 0]}>
                <cylinderGeometry args={[0.068, 0.068, fluidH, 20]} />
                <meshStandardMaterial
                  color={idx === 1 ? '#F59E0B' : '#0EA5E9'}
                  emissive={idx === 1 ? '#D97706' : '#0284C7'}
                  emissiveIntensity={0.35}
                  roughness={0.25}
                />
              </mesh>
            </group>
          );
        })}

        {/* Streamline Tracer Beads (Accelerate Strictly as v(x) = Q / A(x)) */}
        {tracers.map((tr) => (
          <mesh key={tr.key} position={tr.pos}>
            <sphereGeometry args={[0.055, 12, 12]} />
            <meshStandardMaterial
              color={tr.isFast ? '#FACC15' : '#38BDF8'}
              emissive={tr.isFast ? '#CA8A04' : '#0284C7'}
              emissiveIntensity={0.5}
            />
          </mesh>
        ))}

        {/* Velocity Vectors at Inlet & Throat */}
        <VectorArrow3D
          origin={[-2.0, PIPE_Y, 0]}
          vector={[derived.v1, 0, 0]}
          scale={0.32}
          minLength={0.38}
          maxLength={1.6}
          color="#22D3EE"
          labelLatex={`\\vec{v}_1 = ${derived.v1.toFixed(2)}\\text{ m/s}`}
          labelOffset={[0, -0.35, 0]}
          visible={showVectors}
          showLabel={showVectorLabels}
        />
        <VectorArrow3D
          origin={[0, PIPE_Y, 0]}
          vector={[derived.v2, 0, 0]}
          scale={0.32}
          minLength={0.45}
          maxLength={2.1}
          color="#FACC15"
          labelLatex={`\\vec{v}_2 = ${derived.v2.toFixed(2)}\\text{ m/s}`}
          labelOffset={[0, -0.35, 0]}
          visible={showVectors}
          showLabel={showVectorLabels}
        />
      </group>
    );
  }

  // Mode 2: Torricelli Open-Tank Spout & Parabolic Jet
  const H = params.tankHeight;
  const landX = spoutX + derived.jetRange;

  return (
    <group key="torricelli">
      {/* Tank Base */}
      <mesh position={[tankX, 0.04, 0]} receiveShadow>
        <cylinderGeometry args={[tankR + 0.08, tankR + 0.1, 0.08, 32]} />
        <meshStandardMaterial color="#1E293B" roughness={0.55} metalness={0.6} />
      </mesh>

      {/* Open-Top Glass Tank Wall */}
      <mesh position={[tankX, (H + 0.35) / 2, 0]}>
        <cylinderGeometry args={[tankR, tankR, H + 0.35, 36, 1, true]} />
        <meshPhysicalMaterial
          color="#E2E8F0"
          transparent
          opacity={0.2}
          roughness={0.1}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Water Column Inside Tank (y = 0.08 to H) */}
      <mesh position={[tankX, H / 2 + 0.04, 0]}>
        <cylinderGeometry args={[tankR - 0.03, tankR - 0.03, H - 0.08, 32]} />
        <meshPhysicalMaterial
          color="#0EA5E9"
          transparent
          opacity={0.34}
          roughness={0.12}
          depthWrite={false}
        />
      </mesh>

      {/* Brass Exit Nozzle Spout */}
      <mesh position={[tankX + tankR + 0.06, spoutY, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.06, 0.075, 0.22, 20]} />
        <meshStandardMaterial color="#D4A359" roughness={0.3} metalness={0.85} />
      </mesh>

      {/* Depth h Indicator Line (Surface down to Spout) */}
      <Line
        points={[
          [tankX + tankR + 0.22, H, 0],
          [tankX + tankR + 0.22, spoutY, 0],
        ]}
        color="#FACC15"
        lineWidth={1.8}
        dashed
        dashSize={0.08}
        gapSize={0.05}
      />

      {/* 3D Translucent Parabolic Water Jet Stream */}
      <mesh geometry={jetTubeGeo}>
        <meshPhysicalMaterial
          color="#38BDF8"
          emissive="#0284C7"
          emissiveIntensity={0.25}
          transparent
          opacity={0.72}
          roughness={0.1}
          metalness={0.05}
        />
      </mesh>
      {droplets.map((dPos, idx) => (
        <mesh key={idx} position={dPos}>
          <sphereGeometry args={[0.055, 12, 12]} />
          <meshStandardMaterial color="#7DD3FC" emissive="#0284C7" emissiveIntensity={0.45} />
        </mesh>
      ))}

      {/* Landing Impact Ring & Range Line on Floor */}
      <mesh position={[landX, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.08, 0.16, 28]} />
        <meshBasicMaterial color="#34D399" />
      </mesh>
      <Line
        points={[
          [spoutX, 0.03, 0.22],
          [landX, 0.03, 0.22],
        ]}
        color="#34D399"
        lineWidth={2}
      />

      {/* Efflux Velocity Vector at Nozzle Tip */}
      <VectorArrow3D
        origin={[spoutX, spoutY, 0]}
        vector={[derived.effluxSpeed, 0, 0]}
        scale={0.22}
        minLength={0.42}
        maxLength={1.85}
        color="#22D3EE"
        labelLatex={`\\vec{v} = \\sqrt{2gh} = ${derived.effluxSpeed.toFixed(2)}\\text{ m/s}`}
        labelOffset={[0.25, 0.24, 0]}
        visible={showVectors}
        showLabel={showVectorLabels}
      />
    </group>
  );
}
