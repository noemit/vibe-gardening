"use client";

import "@/lib/install-texture-url-normalizer";
import { fixFbxMaterials } from "@/lib/fix-fbx-materials";
import { normalizeModelScale } from "@/lib/normalize-model-scale";
import { Center } from "@react-three/drei";
import { useLoader, type ThreeElements } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";
import { MTLLoader, OBJLoader } from "three-stdlib";

type ObjModelProps = {
  objUrl: string;
  mtlUrl: string;
  color?: THREE.ColorRepresentation;
  useVertexColors?: boolean;
} & Omit<ThreeElements["group"], "object">;

export function ObjModel({ objUrl, mtlUrl, color, useVertexColors, ...groupProps }: ObjModelProps) {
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
    fixFbxMaterials(clone, {
      color,
      useVertexColors: useVertexColors ?? false,
    });
    normalizeModelScale(clone);
    return clone;
  }, [object, color, useVertexColors]);

  return (
    <group {...groupProps}>
      <Center top>
        <primitive object={root} />
      </Center>
    </group>
  );
}
