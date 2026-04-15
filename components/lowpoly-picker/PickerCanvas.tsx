"use client";

import "@/lib/install-texture-url-normalizer";
import { Center, OrbitControls } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { Suspense, useRef, type ReactNode } from "react";
import * as THREE from "three";
import { PickerFbxContent } from "./PickerFbxContent";
import { PickerObjContent } from "./PickerObjContent";

export type PickerPreview =
  | { kind: "fbx"; url: string }
  | { kind: "obj"; objUrl: string; mtlUrl: string };

function LoadingFallback() {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta * 0.35;
  });
  return (
    <mesh ref={ref} position={[0, 0.5, 0]}>
      <boxGeometry args={[0.6, 0.6, 0.6]} />
      <meshStandardMaterial color="#5a8a5a" metalness={0.2} roughness={0.6} />
    </mesh>
  );
}

/** Slow turntable so previews read clearly from above. */
function GentleSpin({ children }: { children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta * 0.22;
  });
  return <group ref={ref}>{children}</group>;
}

/** Single-model preview; used by {@link PickerBatchGrid} cells. */
export function PickerCanvas({ preview }: { preview: PickerPreview }) {
  return (
    <Canvas
      className="h-full w-full touch-none"
      camera={{ position: [9, 14, 10], fov: 40, near: 0.01, far: 900 }}
      gl={{
        antialias: true,
        toneMapping: THREE.ACESFilmicToneMapping,
      }}
      shadows
    >
      <color attach="background" args={["#cfd8c8"]} />
      <hemisphereLight args={["#f4f8f4", "#5a6058", 0.92]} />
      <ambientLight intensity={0.4} />
      <directionalLight
        castShadow
        position={[6, 14, 8]}
        intensity={1.15}
        shadow-mapSize={[1536, 1536]}
      />

      <Suspense fallback={<LoadingFallback />}>
        <Center>
          <GentleSpin>
            {preview.kind === "obj" ? (
              <PickerObjContent objUrl={preview.objUrl} mtlUrl={preview.mtlUrl} />
            ) : (
              <PickerFbxContent url={preview.url} />
            )}
          </GentleSpin>
        </Center>
      </Suspense>

      <OrbitControls
        makeDefault
        target={[0, 0.85, 0]}
        minDistance={1.2}
        maxDistance={80}
        minPolarAngle={0.28}
        maxPolarAngle={1.18}
      />
    </Canvas>
  );
}
