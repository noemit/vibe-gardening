"use client";

import "@/lib/install-texture-url-normalizer";
import { Canvas } from "@react-three/fiber";
import { Suspense } from "react";
import * as THREE from "three";
import { Scene } from "./Scene";

export default function GameCanvas() {
  return (
    <div className="relative h-full min-h-0 w-full">
      <Canvas
        shadows
        camera={{ position: [14, 9, 16], fov: 48, near: 0.1, far: 260 }}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1,
        }}
      >
        <Suspense fallback={null}>
          <Scene />
        </Suspense>
      </Canvas>
    </div>
  );
}
