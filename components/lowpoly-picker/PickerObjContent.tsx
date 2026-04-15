"use client";

import "@/lib/install-texture-url-normalizer";
import { fixFbxMaterials } from "@/lib/fix-fbx-materials";
import { useLoader } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";
import { MTLLoader, OBJLoader } from "three-stdlib";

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

/** OBJ + MTL model for kits that fail in FBX parser. */
export function PickerObjContent({ objUrl, mtlUrl }: { objUrl: string; mtlUrl: string }) {
  const materials = useLoader(MTLLoader, mtlUrl);
  const object = useLoader(
    OBJLoader,
    objUrl,
    useMemo(
      () => (loader: OBJLoader) => {
        materials.preload();
        loader.setMaterials(materials);
      },
      [materials],
    ),
  );

  const root = useMemo(() => {
    const clone = object.clone(true);
    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });
    // MTL/OBJ colors should come from MTL; avoid forcing vertex-color mode here.
    fixFbxMaterials(clone, { useVertexColors: false });
    normalizePreviewScale(clone);
    return clone;
  }, [object]);

  return <primitive object={root} />;
}
