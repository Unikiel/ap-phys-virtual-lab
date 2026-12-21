import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import {
  type ThermalBridgeDerived,
  type ThermalBridgeParams,
  type ThermalBridgeState,
} from '../../physics/unit9/thermalBridge';
import { getBrushedMetalTextures } from '../../materials/proceduralPbr';
import { VectorArrow3D } from '../VectorArrow3D';

interface ThermalBridgeSceneProps {
  params: ThermalBridgeParams;
  state: ThermalBridgeState;
  derived: ThermalBridgeDerived;
  showVectors: boolean;
  showVectorLabels: boolean;
}

function heatColorObj(tempC: number): THREE.Color {
  // Physically intuitive FLIR thermal gradient: Deep Cold Blue (10°C) -> Cyan -> Amber -> Hot Red-Orange (120°C+)
  const u = Math.max(0, Math.min(1, (tempC - 10) / 110));
  const cold = new THREE.Color('#0EA5E9');
  const mid = new THREE.Color('#F59E0B');
  const hot = new THREE.Color('#EF4444');
  const c = new THREE.Color();
  if (u < 0.5) {
    c.copy(cold).lerp(mid, u / 0.5);
  } else {
    c.copy(mid).lerp(hot, (u - 0.5) / 0.5);
  }
  return c;
}

function heatTint(tempC: number): string {
  return `#${heatColorObj(tempC).getHexString()}`;
}

export function ThermalBridgeScene({
  params,
  state,
  derived,
  showVectors,
  showVectorLabels,
}: ThermalBridgeSceneProps) {
  const metal = useMemo(() => getBrushedMetalTextures('#CBD5E1', 2, 2), []);

  const rodVisualLen = 1.6 + (params.rodLength - 0.4) * 1.1;
  const rodRadius = 0.08 + Math.sqrt(params.rodAreaCm2) * 0.025;

  // Single seamless open-ended cylinder with smooth per-vertex linear T(x) gradient (zero internal seams)
  const seamlessRodGeo = useMemo(() => {
    const geo = new THREE.CylinderGeometry(rodRadius, rodRadius, rodVisualLen, 48, 32, true);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      // Cylinder local +Y maps to -X (Hot, left) after rotation [0, 0, +PI/2], and -Y maps to +X (Cold, right)
      const y = pos.getY(i);
      const u = Math.max(0, Math.min(1, 0.5 - y / rodVisualLen)); // u=0 at Hot left, u=1 at Cold right
      const localTemp = params.tempHotC + (params.tempColdC - params.tempHotC) * u;
      const col = heatColorObj(localTemp);
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  }, [rodRadius, rodVisualLen, params.tempHotC, params.tempColdC]);

  useEffect(() => {
    return () => {
      seamlessRodGeo.dispose();
    };
  }, [seamlessRodGeo]);

  const heatPackets = useMemo(() => {
    const count = 6;
    const rateScale = Math.min(2.6, 0.25 + derived.heatRateW / 180);
    const list: number[] = [];
    for (let i = 0; i < count; i++) {
      const frac = ((state.t * rateScale * 0.35 + i / count) % 1 + 1) % 1;
      list.push(-rodVisualLen / 2 + 0.08 + frac * (rodVisualLen - 0.16));
    }
    return list;
  }, [state.t, rodVisualLen, derived.heatRateW]);

  if (params.mode === 'conduction') {
    const resHalfW = 0.45;
    const resX = rodVisualLen / 2 + resHalfW - 0.04; // flush mechanical seating into both reservoirs
    const rodY = 1.15;

    return (
      <group key="conduction">
        {/* Optical Bench Support Plinth */}
        <mesh position={[0, 0.08, 0]} receiveShadow castShadow>
          <boxGeometry args={[rodVisualLen + 2.4, 0.16, 1.35]} />
          <meshStandardMaterial color="#1E293B" roughness={0.6} metalness={0.55} />
        </mesh>

        {/* Hot Reservoir Block (Left, T_H) */}
        <mesh position={[-resX, rodY - 0.15, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.9, 1.55, 0.96]} />
          <meshStandardMaterial
            color={heatTint(params.tempHotC)}
            emissive="#DC2626"
            emissiveIntensity={0.32}
            metalness={0.52}
            roughness={0.28}
          />
        </mesh>

        {/* Cold Reservoir Block (Right, T_C) */}
        <mesh position={[resX, rodY - 0.15, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.9, 1.55, 0.96]} />
          <meshStandardMaterial
            color={heatTint(params.tempColdC)}
            emissive="#0284C7"
            emissiveIntensity={0.26}
            metalness={0.52}
            roughness={0.28}
          />
        </mesh>

        {/* Machined Thermal Coupling Flanges Seated Flush Against Hot & Cold Reservoirs */}
        {[-rodVisualLen / 2 + 0.04, rodVisualLen / 2 - 0.04].map((fx, idx) => (
          <mesh key={idx} position={[fx, rodY, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[rodRadius + 0.045, rodRadius + 0.045, 0.08, 32]} />
            <meshStandardMaterial color="#475569" metalness={0.82} roughness={0.24} />
          </mesh>
        ))}

        {/* Seamless Vertex-Colored Translucent Thermal Rod (Zero Internal Disk Seams) */}
        <mesh
          position={[0, rodY, 0]}
          rotation={[0, 0, Math.PI / 2]}
          geometry={seamlessRodGeo}
        >
          <meshPhysicalMaterial
            vertexColors
            metalness={params.material === 'glass' ? 0.06 : 0.32}
            roughness={params.material === 'glass' ? 0.08 : 0.22}
            transparent
            opacity={params.material === 'glass' ? 0.34 : 0.52}
            depthWrite={false}
          />
        </mesh>

        {/* Internal Luminous Thermal Energy Pulses Conducting Strictly INSIDE the Rod Core */}
        {derived.heatRateW > 0.2 &&
          heatPackets.map((px, idx) => {
            const u = Math.max(0, Math.min(1, (px + rodVisualLen / 2) / rodVisualLen));
            const localTemp = params.tempHotC + (params.tempColdC - params.tempHotC) * u;
            const pulseR = Math.max(0.036, rodRadius * 0.44);
            return (
              <mesh key={idx} position={[px, rodY, 0]}>
                <sphereGeometry args={[pulseR, 20, 20]} />
                <meshStandardMaterial
                  color={heatTint(localTemp)}
                  emissive={heatTint(localTemp)}
                  emissiveIntensity={1.15}
                  roughness={0.18}
                />
              </mesh>
            );
          })}

        {/* Heat Flow Rate Vector Anchored Strictly on the Rod Centerline */}
        <VectorArrow3D
          origin={[0, rodY, 0]}
          vector={[derived.heatRateW, 0, 0]}
          scale={0.004}
          minLength={0.55}
          maxLength={1.7}
          color="#FACC15"
          labelLatex={`\\frac{Q}{\\Delta t} = ${derived.heatRateW.toFixed(1)}\\text{ W}`}
          labelOffset={[0, rodRadius + 0.24, 0]}
          visible={showVectors && derived.heatRateW > 0.05}
          showLabel={showVectorLabels}
        />
      </group>
    );
  }

  // Mode 2: Calorimetry Insulated Mixing Vessel
  const blockSide = 0.42 + Math.cbrt(params.blockMassKg) * 0.14;
  const waterH = 1.05 + params.waterMassKg * 0.34;
  const vesselR = 1.15;

  return (
    <group key="calorimetry">
      {/* Insulated Calorimeter Base */}
      <mesh position={[0, 0.1, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[vesselR + 0.16, vesselR + 0.22, 0.2, 44]} />
        <meshStandardMaterial color="#1E293B" roughness={0.6} metalness={0.55} />
      </mesh>

      {/* Outer Translucent Double-Walled Dewar Vessel */}
      <mesh position={[0, 0.2 + 1.15, 0]}>
        <cylinderGeometry args={[vesselR, vesselR, 2.3, 48, 1, true]} />
        <meshPhysicalMaterial
          color="#E2E8F0"
          transparent
          opacity={0.2}
          roughness={0.1}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[0, 2.5, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[vesselR, 0.04, 14, 48]} />
        <meshStandardMaterial map={metal.map} metalness={0.78} roughness={0.28} />
      </mesh>

      {/* Submerged Heated Metal Block (color shifts live toward equilibrium temperature) */}
      <mesh position={[0, 0.22 + blockSide / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[blockSide, blockSide, blockSide]} />
        <meshStandardMaterial
          color={heatTint(state.tempBlockC)}
          emissive={heatTint(state.tempBlockC)}
          emissiveIntensity={Math.max(0.08, (state.tempBlockC - 30) / 180)}
          metalness={0.72}
          roughness={0.24}
        />
      </mesh>

      {/* Water Bath Volume (color shifts smoothly as water absorbs heat) */}
      <mesh position={[0, 0.2 + waterH / 2, 0]}>
        <cylinderGeometry args={[vesselR - 0.04, vesselR - 0.04, waterH, 44]} />
        <meshPhysicalMaterial
          color={heatTint(state.tempWaterC)}
          transparent
          opacity={0.3}
          roughness={0.12}
          depthWrite={false}
        />
      </mesh>

      {/* Digital Stainless Thermometer Probe */}
      <mesh position={[0.68, 1.55, 0]} castShadow>
        <cylinderGeometry args={[0.022, 0.022, 2.35, 16]} />
        <meshStandardMaterial color="#E2E8F0" metalness={0.9} roughness={0.18} />
      </mesh>
      <mesh position={[0.68, 0.45, 0]}>
        <sphereGeometry args={[0.065, 18, 18]} />
        <meshStandardMaterial
          color={heatTint(state.tempWaterC)}
          emissive={heatTint(state.tempWaterC)}
          emissiveIntensity={0.45}
        />
      </mesh>
    </group>
  );
}
