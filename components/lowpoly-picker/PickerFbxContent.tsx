"use client";

import "@/lib/install-texture-url-normalizer";
import { fixFbxMaterials } from "@/lib/fix-fbx-materials";
import { useFBX } from "@react-three/drei";
import { useMemo } from "react";
import * as THREE from "three";

const PREVIEW_TARGET_MAX_DIM = 3.2;

function normalizePreviewScale(root: THREE.Object3D) {
  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  box.getSize(size);
  const maxDim = Math.max(size.x, size.y, size.z);
  if (Number.isFinite(maxDim) && maxDim > 0) {
    const s = PREVIEW_TARGET_MAX_DIM / maxDim;
    root.scale.multiplyScalar(s);
  }
}

/** Shared FBX mesh for picker (no Bounds — parent scene frames the grid). */
export function PickerFbxContent({ url }: { url: string }) {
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
    fixFbxMaterials(root);
    normalizePreviewScale(root);
    return root;
  }, [fbx, isBlocked]);

  if (isBlocked) {
    return null;
  }

  return <primitive object={object} />;
}
