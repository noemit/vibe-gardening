"use client";

import "@/lib/install-texture-url-normalizer";
import { fixFbxMaterials } from "@/lib/fix-fbx-materials";
import { normalizeModelScale } from "@/lib/normalize-model-scale";
import { Center, useFBX } from "@react-three/drei";
import type { ThreeElements } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";

type FbxModelProps = {
  url: string;
  color?: THREE.ColorRepresentation;
  useVertexColors?: boolean;
} & Omit<ThreeElements["group"], "object">;

export function FbxModel({ url, color, useVertexColors, ...groupProps }: FbxModelProps) {
  // Some vendor FBX files are malformed and can crash three-stdlib's FBX parser.
  // Hard-skip these to keep the scene interactive even with stale HMR/cache state.
  const isBlocked = url.includes("/Nature-Kit/Models/FBX-format/cactus_tall.fbx");
  const safeUrl = isBlocked
    ? "/assets/lowpoly/Nature-Kit/Models/FBX-format/cactus_short.fbx"
    : url;
  const fbx = useFBX(safeUrl);
  const object = useMemo(() => {
    if (isBlocked) return new THREE.Group();
    const root = fbx.clone(true);
    root.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        if (Array.isArray(mesh.material)) {
          mesh.material = mesh.material.map((mat) => mat?.clone?.() ?? mat);
        } else if (mesh.material) {
          mesh.material = mesh.material.clone();
        }
      }
    });
    fixFbxMaterials(root, { color, useVertexColors });
    normalizeModelScale(root);
    return root;
  }, [fbx, color, useVertexColors, isBlocked]);

  if (isBlocked) {
    return null;
  }

  return (
    <group {...groupProps}>
      <Center top>
        <primitive object={object} />
      </Center>
    </group>
  );
}
