import type {
  NuclearParams,
  NuclearState,
} from '../../physics/unit15/nuclearDecay';

interface NuclearDecaySceneProps {
  params: NuclearParams;
  state: NuclearState;
  reactionPhase: number; // 0..1 animation progress for Fusion / Fission
}

export function NuclearDecayScene({
  params,
  state,
  reactionPhase,
}: NuclearDecaySceneProps) {
  if (params.mode === 'mass-defect') {
    const isFusion = params.reaction === 'dt-fusion';
    const preCollision = reactionPhase < 0.45;
    const approach = preCollision ? reactionPhase / 0.45 : 1;
    const post = preCollision ? 0 : (reactionPhase - 0.45) / 0.55;
    const flashOpacity = !preCollision ? Math.max(0, 1 - post * 2.2) : 0;
    const centerY = 1.25;

    return (
      <group key={`reaction-${params.reaction}`}>
        {/* Nuclear Reaction Chamber Floor */}
        <mesh position={[0, 0.08, 0]} receiveShadow>
          <cylinderGeometry args={[2.7, 2.8, 0.16, 64]} />
          <meshStandardMaterial color="#1E293B" roughness={0.6} metalness={0.5} />
        </mesh>

        {/* Energy Release Flash Ring (ΔE = Δm c²) */}
        {flashOpacity > 0.02 && (
          <mesh position={[0, centerY, 0]}>
            <sphereGeometry args={[0.3 + post * 1.9, 32, 32]} />
            <meshStandardMaterial
              color="#FDE047"
              emissive="#F59E0B"
              emissiveIntensity={2.0}
              transparent
              opacity={flashOpacity * 0.55}
            />
          </mesh>
        )}

        {isFusion ? (
          preCollision ? (
            <>
              {/* Deuterium (1p + 1n) approaching from left */}
              <group position={[-2.1 * (1 - approach), centerY, 0]}>
                <mesh position={[-0.08, 0, 0]} castShadow>
                  <sphereGeometry args={[0.14, 20, 20]} />
                  <meshStandardMaterial color="#FB7185" emissive="#E11D48" emissiveIntensity={0.6} />
                </mesh>
                <mesh position={[0.08, 0, 0]} castShadow>
                  <sphereGeometry args={[0.14, 20, 20]} />
                  <meshStandardMaterial color="#38BDF8" emissive="#0284C7" emissiveIntensity={0.4} />
                </mesh>
              </group>
              {/* Tritium (1p + 2n) approaching from right */}
              <group position={[2.1 * (1 - approach), centerY, 0]}>
                <mesh position={[0, 0.1, 0]} castShadow>
                  <sphereGeometry args={[0.14, 20, 20]} />
                  <meshStandardMaterial color="#FB7185" emissive="#E11D48" emissiveIntensity={0.6} />
                </mesh>
                <mesh position={[-0.1, -0.08, 0]} castShadow>
                  <sphereGeometry args={[0.14, 20, 20]} />
                  <meshStandardMaterial color="#38BDF8" emissive="#0284C7" emissiveIntensity={0.4} />
                </mesh>
                <mesh position={[0.1, -0.08, 0]} castShadow>
                  <sphereGeometry args={[0.14, 20, 20]} />
                  <meshStandardMaterial color="#38BDF8" emissive="#0284C7" emissiveIntensity={0.4} />
                </mesh>
              </group>
            </>
          ) : (
            <>
              {/* Helium-4 (Alpha, 4 u) recoiling opposite to neutron with exact 1:4 CM speed ratio */}
              <group position={[-post * 0.65, centerY + post * 0.16, 0]}>
                {[
                  [-0.09, 0.08, '#FB7185'],
                  [0.09, -0.08, '#FB7185'],
                  [0.09, 0.08, '#38BDF8'],
                  [-0.09, -0.08, '#38BDF8'],
                ].map(([dx, dy, col], idx) => (
                  <mesh key={idx} position={[dx as number, dy as number, 0]} castShadow>
                    <sphereGeometry args={[0.14, 20, 20]} />
                    <meshStandardMaterial color={col as string} emissive={col as string} emissiveIntensity={0.5} />
                  </mesh>
                ))}
              </group>
              {/* High-Energy Neutron (1 u) recoiling 4x faster in opposite direction (p_He + p_n = 0) */}
              <mesh position={[post * 2.6, centerY - post * 0.64, 0]} castShadow>
                <sphereGeometry args={[0.13, 20, 20]} />
                <meshStandardMaterial color="#34D399" emissive="#10B981" emissiveIntensity={1.1} />
              </mesh>
            </>
          )
        ) : preCollision ? (
          <>
            {/* Thermal Neutron Incoming from Left */}
            <mesh position={[-2.2 * (1 - approach), centerY, 0]} castShadow>
              <sphereGeometry args={[0.12, 18, 18]} />
              <meshStandardMaterial color="#34D399" emissive="#10B981" emissiveIntensity={1.0} />
            </mesh>
            {/* Heavy U-235 Target Nucleus */}
            <mesh position={[0, centerY, 0]} castShadow>
              <sphereGeometry args={[0.42, 32, 32]} />
              <meshStandardMaterial color="#F59E0B" emissive="#D97706" emissiveIntensity={0.55} roughness={0.3} />
            </mesh>
          </>
        ) : (
          <>
            {/* Barium-141 Daughter Fragment (141 v_Ba + 92 v_Kr ≈ 0) */}
            <mesh position={[-post * 1.044, centerY + post * 0.437, 0]} castShadow>
              <sphereGeometry args={[0.31, 28, 28]} />
              <meshStandardMaterial color="#38BDF8" emissive="#0284C7" emissiveIntensity={0.5} />
            </mesh>
            {/* Krypton-92 Daughter Fragment (opposite recoil, ~1.53x faster than Ba-141) */}
            <mesh position={[post * 1.6, centerY - post * 0.67, 0]} castShadow>
              <sphereGeometry args={[0.26, 28, 28]} />
              <meshStandardMaterial color="#A78BFA" emissive="#7C3AED" emissiveIntensity={0.5} />
            </mesh>
            {/* 3 Prompt Fission Neutrons distributed isotropically at 120° (zero net momentum) */}
            {[
              [0, 1.8, 0],
              [1.559, -0.9, 0],
              [-1.559, -0.9, 0],
            ].map(([vx, vy, vz], idx) => (
              <mesh key={idx} position={[post * vx, centerY + post * vy, post * vz]}>
                <sphereGeometry args={[0.11, 16, 16]} />
                <meshStandardMaterial color="#34D399" emissive="#10B981" emissiveIntensity={1.2} />
              </mesh>
            ))}
          </>
        )}
      </group>
    );
  }

  // Mode 1: 3D 5x4x5 (100-Nuclei) Stochastic Radioactive Decay Lattice
  return (
    <group key="decay-lattice">
      {/* Lead-Shielded Sample Stage */}
      <mesh position={[0, 0.08, 0]} receiveShadow castShadow>
        <boxGeometry args={[4.6, 0.16, 3.2]} />
        <meshStandardMaterial color="#1E293B" roughness={0.62} metalness={0.5} />
      </mesh>

      {/* Geiger-Müller Detector Tube on Right */}
      <group position={[1.95, 1.15, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.24, 0.24, 0.9, 28]} />
          <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.28} />
        </mesh>
        <mesh position={[-0.46, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.21, 0.21, 0.04, 24]} />
          <meshStandardMaterial color="#34D399" emissive="#10B981" emissiveIntensity={0.6} />
        </mesh>
      </group>

      {/* 100 Isotope Nuclei + Active Decay Radiation Bursts */}
      {state.sites.map((site) => {
        const ageSinceDecay =
          site.decayed && site.decayTime !== null ? state.t - site.decayTime : null;
        const showBurst = ageSinceDecay !== null && ageSinceDecay >= 0 && ageSinceDecay < 0.85;

        return (
          <group key={site.id} position={site.pos}>
            <mesh castShadow>
              <sphereGeometry args={[0.115, 16, 16]} />
              <meshStandardMaterial
                color={site.decayed ? '#475569' : '#F59E0B'}
                emissive={site.decayed ? '#000000' : '#EA580C'}
                emissiveIntensity={site.decayed ? 0 : 0.72}
                metalness={0.35}
                roughness={0.28}
              />
            </mesh>
            {showBurst && ageSinceDecay !== null && (
              <mesh
                position={[
                  site.emitDir[0] * ageSinceDecay * 2.1,
                  site.emitDir[1] * ageSinceDecay * 2.1,
                  site.emitDir[2] * ageSinceDecay * 2.1,
                ]}
              >
                <sphereGeometry args={[0.072, 14, 14]} />
                <meshStandardMaterial
                  color="#34D399"
                  emissive="#10B981"
                  emissiveIntensity={2.0}
                  transparent
                  opacity={Math.max(0.2, 1 - ageSinceDecay / 0.85)}
                />
              </mesh>
            )}
          </group>
        );
      })}
    </group>
  );
}
