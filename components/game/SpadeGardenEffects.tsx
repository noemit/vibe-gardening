"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { SPADE_BED_ORIGIN } from "@/lib/garden-world";
import { useGardenWorld } from "./GardenWorldContext";

function CarrotPile({
  count,
  scale,
  messy,
}: {
  count: number;
  scale: number;
  messy?: boolean;
}) {
  const positions = useMemo(() => {
    const out: Array<[number, number, number]> = [];
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + i * 0.7;
      const r = 0.35 + (i % 3) * 0.12;
      out.push([Math.cos(a) * r * 0.6, 0.1 + (i % 2) * 0.08, Math.sin(a) * r * 0.55]);
    }
    return out;
  }, [count]);

  return (
    <group>
      {positions.map((pos, i) => (
        <group
          key={i}
          position={pos}
          rotation={[0.12 + (i % 3) * 0.05, i * 0.4, 0.08]}
          scale={scale}
        >
          <mesh castShadow>
            <cylinderGeometry args={[0.08, 0.12, 0.5, 8]} />
            <meshStandardMaterial color="#e07a1f" roughness={0.62} />
          </mesh>
          <mesh position={[0, 0.28, 0]} castShadow>
            <sphereGeometry args={[0.065, 8, 8]} />
            <meshStandardMaterial color={messy ? "#5a8a3a" : "#6aab3c"} roughness={0.78} />
          </mesh>
        </group>
      ))}
      {messy
        ? positions.slice(0, 4).map((pos, i) => (
            <mesh
              key={`chaff-${i}`}
              position={[pos[0] + 0.15, 0.05, pos[2] - 0.1]}
              rotation={[0.5, i, 0.2]}
              castShadow
            >
              <boxGeometry args={[0.25, 0.04, 0.08]} />
              <meshStandardMaterial color="#4a3d2c" roughness={0.95} />
            </mesh>
          ))
        : null}
    </group>
  );
}

function MicroWateringMist() {
  const group = useRef<THREE.Group>(null);
  const seeds = useMemo(() => {
    return Array.from({ length: 28 }, (_, i) => ({
      x: (Math.sin(i * 1.7) * 0.5 + (i % 5) * 0.15) * 1.8,
      y: 0.25 + (i % 4) * 0.15,
      z: (Math.cos(i * 1.3) * 0.5 + (i % 3) * 0.12) * 1.8,
      phase: i * 0.37,
    }));
  }, []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (!group.current) return;
    group.current.children.forEach((ch, i) => {
      const s = seeds[i];
      if (!s || !(ch instanceof THREE.Object3D)) return;
      ch.position.y = s.y + Math.sin(t * 2 + s.phase) * 0.06;
    });
  });

  return (
    <group ref={group}>
      {seeds.map((s, i) => (
        <mesh key={i} position={[s.x, s.y, s.z]} scale={0.85}>
          <sphereGeometry args={[0.06, 6, 6]} />
          <meshStandardMaterial
            color="#dfefff"
            transparent
            opacity={0.42}
            roughness={0.2}
            emissive="#a8c8e8"
            emissiveIntensity={0.15}
          />
        </mesh>
      ))}
    </group>
  );
}

function BroadcastSprouts() {
  const pts = useMemo(() => {
    return Array.from({ length: 22 }, (_, i) => {
      const a = i * 2.17;
      return {
        x: Math.sin(a * 1.31) * 2.05,
        z: Math.cos(a * 0.89) * 2.05,
        s: 0.35 + (i % 6) * 0.08,
      };
    });
  }, []);

  return (
    <group>
      {pts.map((p, i) => (
        <mesh key={i} position={[p.x, 0.08 * p.s, p.z]} scale={p.s}>
          <sphereGeometry args={[0.12, 6, 5]} />
          <meshStandardMaterial color="#5cb85c" roughness={0.85} />
        </mesh>
      ))}
    </group>
  );
}

/** 3D feedback at the carrot bed driven by Spade dialogue `world` patches. */
export function SpadeGardenEffects() {
  const { world } = useGardenWorld();
  const [ox, oy, oz] = SPADE_BED_ORIGIN;
  const focusHarvest = world.harvest !== "none";

  return (
    <group position={[ox, oy, oz]}>
      {/* Sowing */}
      {!focusHarvest && world.sowing === "rows" ? (
        <group>
          {[0, 1, 2, 3].map((i) => (
            <mesh key={`stake-${i}`} position={[-1.8 + i * 1.2, 0.25, -2.2]} castShadow>
              <boxGeometry args={[0.08, 0.55, 0.08]} />
              <meshStandardMaterial color="#c4a574" roughness={0.9} />
            </mesh>
          ))}
          <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[5.5, 0.35]} />
            <meshStandardMaterial color="#5c4a38" roughness={0.98} />
          </mesh>
          <mesh position={[0, 0.02, 0.9]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[5.5, 0.35]} />
            <meshStandardMaterial color="#5c4a38" roughness={0.98} />
          </mesh>
        </group>
      ) : null}

      {!focusHarvest && world.sowing === "broadcast" ? <BroadcastSprouts /> : null}

      {!focusHarvest && world.sowing === "fertilizer" ? (
        <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[3.2, 32]} />
          <meshStandardMaterial
            color="#9dd36a"
            transparent
            opacity={0.45}
            roughness={0.75}
            emissive="#6a9a3a"
            emissiveIntensity={0.12}
          />
        </mesh>
      ) : null}

      {!focusHarvest && world.sowing === "improvise" ? (
        <group>
          <mesh position={[-2.2, 0.2, 1.1]} castShadow>
            <cylinderGeometry args={[0.45, 0.55, 0.35, 10]} />
            <meshStandardMaterial color="#5c4a38" roughness={0.96} />
          </mesh>
          <mesh position={[2.4, 0.18, -0.8]} castShadow rotation={[0.1, 0.4, 0.05]}>
            <cylinderGeometry args={[0.4, 0.5, 0.28, 10]} />
            <meshStandardMaterial color="#4d3f2f" roughness={0.97} />
          </mesh>
          <mesh position={[-3, 0.15, -2]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.35, 16]} />
            <meshStandardMaterial color="#6ab0d4" transparent opacity={0.5} roughness={0.3} />
          </mesh>
          <mesh position={[3.2, 0.15, 2.1]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.35, 16]} />
            <meshStandardMaterial color="#6ab0d4" transparent opacity={0.5} roughness={0.3} />
          </mesh>
        </group>
      ) : null}

      {/* Care */}
      {!focusHarvest && world.care === "steady" ? (
        <group position={[0, 0, 0]}>
          <MicroWateringMist />
        </group>
      ) : null}

      {!focusHarvest && world.care === "flood" ? (
        <group>
          {[
            [-1.2, 0.04, -0.8],
            [1.4, 0.04, 0.9],
            [0.2, 0.04, 1.6],
          ].map((pos, i) => (
            <mesh key={i} position={pos as [number, number, number]} scale={[1.4, 0.25, 1.1]}>
              <sphereGeometry args={[0.55, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <meshStandardMaterial
                color="#4a8abf"
                transparent
                opacity={0.65}
                roughness={0.15}
                metalness={0.05}
              />
            </mesh>
          ))}
        </group>
      ) : null}

      {!focusHarvest && world.care === "spray" ? (
        <mesh position={[0, 0.45, 0]}>
          <boxGeometry args={[7, 0.9, 6]} />
          <meshStandardMaterial
            color="#b8c070"
            transparent
            opacity={0.14}
            roughness={0.9}
            depthWrite={false}
          />
        </mesh>
      ) : null}

      {!focusHarvest && world.care === "ignore" ? (
        <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[2.9, 40]} />
          <meshStandardMaterial color="#a08060" roughness={0.98} />
        </mesh>
      ) : null}

      {/* Harvest */}
      {world.harvest === "clean" ? (
        <group position={[0, 0, 0]}>
          <CarrotPile count={8} scale={1} />
        </group>
      ) : null}
      {world.harvest === "baby" ? (
        <group position={[0, 0, 0]}>
          <CarrotPile count={5} scale={0.72} />
        </group>
      ) : null}
      {world.harvest === "ripper" ? (
        <group position={[0, 0, 0]}>
          <CarrotPile count={7} scale={1} messy />
          <mesh position={[0.8, 0.02, -0.6]} rotation={[-Math.PI / 2, 0, 0.2]} receiveShadow>
            <planeGeometry args={[2.8, 2.2]} />
            <meshStandardMaterial color="#3d3428" roughness={0.99} />
          </mesh>
          <mesh position={[-1, 0.12, 0.4]} castShadow>
            <sphereGeometry args={[0.35, 10, 8]} />
            <meshStandardMaterial color="#4d4034" roughness={0.96} />
          </mesh>
        </group>
      ) : null}
      {world.harvest === "neighbor" ? (
        <group position={[0, 0, 0]}>
          <CarrotPile count={5} scale={0.9} />
          {[
            [1.6, 0.1, -0.5],
            [1.85, 0.1, -0.2],
            [1.5, 0.1, 0.15],
          ].map((pos, i) => (
            <mesh key={i} position={pos as [number, number, number]} castShadow>
              <sphereGeometry args={[0.14, 10, 10]} />
              <meshStandardMaterial color="#c76b8a" roughness={0.55} />
            </mesh>
          ))}
          <mesh position={[1.75, 0.08, -0.15]} castShadow>
            <boxGeometry args={[0.9, 0.2, 0.7]} />
            <meshStandardMaterial color="#6a5a4a" roughness={0.88} />
          </mesh>
        </group>
      ) : null}
    </group>
  );
}
