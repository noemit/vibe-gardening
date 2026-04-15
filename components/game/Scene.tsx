"use client";

import {
  Bounds,
  ContactShadows,
  Environment,
  Html,
  OrbitControls,
  Sky,
} from "@react-three/drei";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { Fragment, Suspense, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { HDRI_PUBLIC_PATH } from "@/lib/constants";
import { getSelectedLowpolyUrls } from "@/lib/selected-lowpoly";
import { FbxModel } from "./FbxModel";
import { ObjModel } from "./ObjModel";

const OBJ_FALLBACK_FBX_SEGMENTS = [
  "/Nature-Kit/Models/FBX-format/",
  "/Platformer-Kit/Models/FBX-format/",
] as const;
const HELPER_MODEL_URL = "/assets/lowpoly/Food-Kit/Models/FBX-format/cake-slicer.fbx";
const DIRT_PATCH_MODEL_URL = "/assets/lowpoly/Pirate-Kit/Models/FBX-format/patch-grass-foliage.fbx";
const FENCE_MODEL_URL = "/assets/lowpoly/Platformer-Kit/Models/FBX-format/fence-low-straight.fbx";
/** Second patch-grass-foliage duplicate: beige-brown tint vs natural green. */
const FOLIAGE_BEIGE_BROWN = "#c4a882";
const DIRT_PATCH_DUPLICATE_OFFSET = 8;
const HELPER_EYES = {
  x: 0,
  y: 0.62,
  z: 0.18,
  spacing: 0.46,
  size: 0.28,
  pupilSize: 0.12,
  pupilZ: 0.19,
} as const;

function useObjFallback(url: string): boolean {
  return OBJ_FALLBACK_FBX_SEGMENTS.some((segment) => url.includes(segment));
}

function toObjUrls(url: string): { objUrl: string; mtlUrl: string } {
  const objUrl = url.replace("/FBX-format/", "/OBJ-format/").replace(/\.fbx$/i, ".obj");
  return { objUrl, mtlUrl: objUrl.replace(/\.obj$/i, ".mtl") };
}

function getPackageScale(url: string): number {
  // Fine-tuning after per-model auto-normalization.
  if (url.includes("/Nature-Kit/")) return 0.82;
  if (url.includes("/Platformer-Kit/")) return 0.92;
  if (url.includes("/Pirate-Kit/")) return 0.98;
  return 1;
}

function getModelScaleOverride(url: string): number {
  if (url.includes("/tree_palmDetailedShort.fbx")) return 6;
  // Keep all palm variants intentionally small.
  if (/\/palm[^/]*\.fbx$/i.test(url)) return 0.2;
  // Make pine variants intentionally large.
  if (/\/tree_pine[^/]*\.fbx$/i.test(url)) return 9.7;
  // Make cone tree variants intentionally large.
  if (/\/tree_cone[^/]*\.fbx$/i.test(url)) return 8.35;
  return 1;
}

function Ground({
  onGroundClick,
}: {
  onGroundClick: (point: THREE.Vector3) => void;
}) {
  const ref = useRef<THREE.Mesh>(null);
  const grassTexture = useMemo(() => {
    const size = 256;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    const image = ctx.createImageData(size, size);
    const data = image.data;

    const hash = (x: number, y: number) => {
      let h = x * 374761393 + y * 668265263;
      h = (h ^ (h >> 13)) * 1274126177;
      return ((h ^ (h >> 16)) >>> 0) / 4294967295;
    };
    const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
    const smooth = (t: number) => t * t * (3 - 2 * t);
    const valueNoise = (x: number, y: number) => {
      const x0 = Math.floor(x);
      const y0 = Math.floor(y);
      const x1 = x0 + 1;
      const y1 = y0 + 1;
      const tx = smooth(x - x0);
      const ty = smooth(y - y0);
      const v00 = hash(x0, y0);
      const v10 = hash(x1, y0);
      const v01 = hash(x0, y1);
      const v11 = hash(x1, y1);
      const a = lerp(v00, v10, tx);
      const b = lerp(v01, v11, tx);
      return lerp(a, b, ty);
    };
    const fbm = (x: number, y: number) => {
      let sum = 0;
      let amp = 0.5;
      let freq = 1;
      for (let i = 0; i < 5; i++) {
        sum += amp * valueNoise(x * freq, y * freq);
        amp *= 0.5;
        freq *= 2;
      }
      return sum;
    };

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const nx = x / size;
        const ny = y / size;
        const low = fbm(nx * 3.5, ny * 3.5);
        const high = fbm(nx * 15, ny * 15);
        const v = Math.min(1, Math.max(0, 0.7 * low + 0.3 * high));
        const dirtField = fbm(nx * 2.2 + 37.1, ny * 2.2 + 91.7);
        const dirtMix = Math.max(0, Math.min(1, (0.48 - dirtField) * 4.2));

        // Lighter green base with occasional soft brown dirt patches.
        const grassR = 84 + v * 52;
        const grassG = 132 + v * 86;
        const grassB = 68 + v * 48;
        const dirtR = 155 + v * 18;
        const dirtG = 122 + v * 16;
        const dirtB = 84 + v * 12;
        const r = Math.round(grassR * (1 - dirtMix) + dirtR * dirtMix);
        const g = Math.round(grassG * (1 - dirtMix) + dirtG * dirtMix);
        const b = Math.round(grassB * (1 - dirtMix) + dirtB * dirtMix);
        const i = (y * size + x) * 4;
        data[i] = r;
        data[i + 1] = g;
        data[i + 2] = b;
        data[i + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(120, 120);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
    return texture;
  }, []);

  const grass = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#4f8a3f",
        map: grassTexture ?? undefined,
        roughness: 0.95,
        metalness: 0.05,
      }),
    [grassTexture],
  );

  useFrame((state) => {
    if (!ref.current) return;
    // Follow the camera on XZ so the ground feels infinite.
    const grid = 8;
    ref.current.position.x = Math.round(state.camera.position.x / grid) * grid;
    ref.current.position.z = Math.round(state.camera.position.z / grid) * grid;
  });

  return (
    <mesh
      ref={ref}
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, 0, 0]}
      receiveShadow
      material={grass}
      onClick={(e) => {
        e.stopPropagation();
        onGroundClick(e.point);
      }}
    >
      <planeGeometry args={[1200, 1200]} />
    </mesh>
  );
}

function LoadingFallback() {
  return (
    <mesh position={[0, 0.5, 0]}>
      <boxGeometry args={[0.3, 0.3, 0.3]} />
      <meshStandardMaterial color="#6b8f6b" />
    </mesh>
  );
}

type Placement = {
  url: string;
  isObjFallback: boolean;
  position: [number, number, number];
  rotationY: number;
  packageScale: number;
};

type ModelOverride = {
  position: [number, number, number];
  scale: number;
};

const INITIAL_MODEL_OVERRIDES: Record<string, ModelOverride> = {
  "/assets/lowpoly/Pirate-Kit/Models/FBX-format/grass-plant.fbx": {
    scale: 0.1,
    position: [6.868, 0, 18.552],
  },
  "/assets/lowpoly/Platformer-Kit/Models/FBX-format/plant.fbx": {
    scale: 0.85,
    position: [-14.71, 0, 24.642],
  },
  "/assets/lowpoly/Pirate-Kit/Models/FBX-format/grass-patch.fbx": {
    scale: 0.15,
    position: [-17.586, 0, 21.765],
  },
  "/assets/lowpoly/Pirate-Kit/Models/FBX-format/grass.fbx": {
    scale: 0.25,
    position: [14.142, 0, 18.772],
  },
  "/assets/lowpoly/Pirate-Kit/Models/FBX-format/patch-grass-foliage.fbx": {
    scale: 0.1,
    position: [-21.569, 0, 7.904],
  },
  "/assets/lowpoly/Platformer-Kit/Models/FBX-format/tree.fbx": {
    scale: 7.1,
    position: [-14.84, 0, 13.444],
  },
  "/assets/lowpoly/Platformer-Kit/Models/FBX-format/tree-pine.fbx": {
    scale: 7,
    position: [-21.45, 0, 13.152],
  },
  "/assets/lowpoly/Platformer-Kit/Models/FBX-format/tree-pine-small.fbx": {
    scale: 7,
    position: [-28.399, 0, 13.37],
  },
  "/assets/lowpoly/Food-Kit/Models/FBX-format/celery-stick.fbx": {
    scale: 0.6,
    position: [-22.033, -1.2, -7.382],
  },
  [FENCE_MODEL_URL]: {
    scale: 0.45,
    position: [0, 0, 0],
  },
};

function buildPlacements(urls: string[]): Placement[] {
  const spacingX = 7.2;
  const spacingZ = 5.4;
  const rowSize = Math.max(4, Math.ceil(Math.sqrt(urls.length) * 1.2));
  const rowCount = Math.max(1, Math.ceil(urls.length / rowSize));
  const xOffset = ((rowSize - 1) * spacingX) / 2;
  const zOffset = ((rowCount - 1) * spacingZ) / 2;

  return urls.map((url, i) => {
    const col = i % rowSize;
    const row = Math.floor(i / rowSize);
    const wiggle = Math.sin(i * 1.7) * 0.45;
    const x = col * spacingX - xOffset + wiggle;
    const z = row * spacingZ - zOffset + Math.cos(i * 1.3) * 0.35;
    return {
      url,
      isObjFallback: useObjFallback(url),
      position: [x, 0, z],
      rotationY: Math.sin(i * 0.6) * 0.25,
      packageScale: getPackageScale(url),
    };
  });
}

function CakeSlicerHelper({
  url,
  scale,
  rotationY,
  startPosition,
  onClick,
}: {
  url: string;
  scale: number;
  rotationY: number;
  startPosition: [number, number, number];
  onClick: (e: ThreeEvent<MouseEvent>) => void;
}) {
  const helperHoverHeight = 1.25;
  const helperDownwardLookOffset = 0.85;
  const initialY = startPosition[1] + helperHoverHeight;
  const ref = useRef<THREE.Group>(null);
  const target = useRef(new THREE.Vector3(startPosition[0], initialY, startPosition[2]));
  const hit = useRef(new THREE.Vector3(startPosition[0], 0, startPosition[2]));
  const plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), []);

  useFrame((state, dt) => {
    if (!ref.current) return;
    state.raycaster.setFromCamera(state.pointer, state.camera);
    if (state.raycaster.ray.intersectPlane(plane, hit.current)) {
      target.current.set(hit.current.x, initialY, hit.current.z);
    }

    ref.current.position.lerp(target.current, 1 - Math.exp(-5 * dt));
    const look = new THREE.Vector3(
      target.current.x,
      ref.current.position.y - helperDownwardLookOffset,
      target.current.z,
    );
    ref.current.lookAt(look);
  });

  const isDescendantOf = (object: THREE.Object3D | null, ancestor: THREE.Object3D) => {
    let current: THREE.Object3D | null = object;
    while (current) {
      if (current === ancestor) return true;
      current = current.parent;
    }
    return false;
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (!ref.current) return;
    const topHit = e.intersections[0]?.object ?? null;
    if (topHit && !isDescendantOf(topHit, ref.current)) return;
    e.stopPropagation();
    onClick(e);
  };

  return (
    <group ref={ref} position={[startPosition[0], initialY, startPosition[2]]} onClick={handleClick}>
      <group rotation={[0, rotationY, 0]} scale={scale}>
        <FbxModel url={url} />
      </group>
      <group position={[HELPER_EYES.x, HELPER_EYES.y, HELPER_EYES.z]}>
        <mesh position={[-HELPER_EYES.spacing / 2, 0, 0]} castShadow>
          <sphereGeometry args={[HELPER_EYES.size, 16, 16]} />
          <meshStandardMaterial color="#ffffff" roughness={0.45} />
        </mesh>
        <mesh position={[HELPER_EYES.spacing / 2, 0, 0]} castShadow>
          <sphereGeometry args={[HELPER_EYES.size, 16, 16]} />
          <meshStandardMaterial color="#ffffff" roughness={0.45} />
        </mesh>
        <mesh
          position={[
            -HELPER_EYES.spacing / 2 + HELPER_EYES.size * 0.2,
            -HELPER_EYES.size * 0.08,
            HELPER_EYES.pupilZ,
          ]}
          castShadow
        >
          <sphereGeometry args={[HELPER_EYES.pupilSize, 12, 12]} />
          <meshStandardMaterial color="#1a1a1a" roughness={0.6} />
        </mesh>
        <mesh
          position={[
            HELPER_EYES.spacing / 2 + HELPER_EYES.size * 0.2,
            HELPER_EYES.size * 0.08,
            HELPER_EYES.pupilZ,
          ]}
          castShadow
        >
          <sphereGeometry args={[HELPER_EYES.pupilSize, 12, 12]} />
          <meshStandardMaterial color="#1a1a1a" roughness={0.6} />
        </mesh>
      </group>
    </group>
  );
}

function GardenModels({
  placements,
  overrides,
  onSelect,
}: {
  placements: Placement[];
  overrides: Record<string, ModelOverride | undefined>;
  onSelect: (url: string) => void;
}) {
  return (
    <>
      {placements.map((placement, i) => {
        const override = overrides[placement.url];
        const position = override?.position ?? placement.position;
        const scale =
          placement.packageScale * getModelScaleOverride(placement.url) * (override?.scale ?? 1);
        const clickHandler = (e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          onSelect(placement.url);
        };
        if (placement.url === HELPER_MODEL_URL) {
          return (
            <CakeSlicerHelper
              key={`${placement.url}-${i}`}
              url={placement.url}
              scale={scale}
              rotationY={placement.rotationY}
              startPosition={position}
              onClick={clickHandler}
            />
          );
        }
        if (placement.url === DIRT_PATCH_MODEL_URL) {
          const greenPosition: [number, number, number] = [
            position[0] + DIRT_PATCH_DUPLICATE_OFFSET,
            position[1],
            position[2],
          ];
          return (
            <Fragment key={`${placement.url}-${i}`}>
              <FbxModel
                key={`${placement.url}-${i}-beige`}
                url={placement.url}
                color={FOLIAGE_BEIGE_BROWN}
                useVertexColors={false}
                position={position}
                rotation={[0, placement.rotationY, 0]}
                scale={scale}
                onClick={clickHandler}
              />
              <FbxModel
                key={`${placement.url}-${i}-green`}
                url={placement.url}
                position={greenPosition}
                rotation={[0, placement.rotationY, 0]}
                scale={scale}
                onClick={clickHandler}
              />
            </Fragment>
          );
        }
        return placement.isObjFallback ? (
          <ObjModel
            key={`${placement.url}-${i}`}
            {...toObjUrls(placement.url)}
            position={position}
            rotation={[0, placement.rotationY, 0]}
            scale={scale}
            onClick={clickHandler}
          />
        ) : (
          <FbxModel
            key={`${placement.url}-${i}`}
            url={placement.url}
            position={position}
            rotation={[0, placement.rotationY, 0]}
            scale={scale}
            onClick={clickHandler}
          />
        );
      })}
    </>
  );
}

function GardenFence({
  placements,
  overrides,
  onSelect,
}: {
  placements: Placement[];
  overrides: Record<string, ModelOverride | undefined>;
  onSelect: (url: string) => void;
}) {
  const segments = useMemo(() => {
    if (placements.length === 0) return [];
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (const placement of placements) {
      const p = overrides[placement.url]?.position ?? placement.position;
      minX = Math.min(minX, p[0]);
      maxX = Math.max(maxX, p[0]);
      minZ = Math.min(minZ, p[2]);
      maxZ = Math.max(maxZ, p[2]);
    }

    const padding = 10;
    const x0 = minX - padding;
    const x1 = maxX + padding;
    const z0 = minZ - padding;
    const z1 = maxZ + padding;
    const spacing = 3.8;
    const y = 0;
    const out: Array<{ key: string; position: [number, number, number]; rotationY: number }> = [];

    for (let x = x0; x <= x1; x += spacing) {
      out.push({ key: `north-${x.toFixed(2)}`, position: [x, y, z1], rotationY: Math.PI });
      out.push({ key: `south-${x.toFixed(2)}`, position: [x, y, z0], rotationY: 0 });
    }
    for (let z = z0 + spacing; z <= z1 - spacing; z += spacing) {
      out.push({ key: `west-${z.toFixed(2)}`, position: [x0, y, z], rotationY: Math.PI / 2 });
      out.push({ key: `east-${z.toFixed(2)}`, position: [x1, y, z], rotationY: -Math.PI / 2 });
    }

    const fenceOverride = overrides[FENCE_MODEL_URL] ?? { scale: 1, position: [0, 0, 0] as [number, number, number] };
    return out.map((segment) => ({
      ...segment,
      position: [
        segment.position[0] + fenceOverride.position[0],
        segment.position[1] + fenceOverride.position[1],
        segment.position[2] + fenceOverride.position[2],
      ] as [number, number, number],
      scale: fenceOverride.scale,
    }));
  }, [overrides, placements]);

  return (
    <>
      {segments.map((segment) => (
        <FbxModel
          key={segment.key}
          url={FENCE_MODEL_URL}
          position={segment.position}
          rotation={[0, segment.rotationY, 0]}
          scale={[0.55 * segment.scale, 0.75 * segment.scale, 0.55 * segment.scale]}
          onClick={(e) => {
            e.stopPropagation();
            onSelect(FENCE_MODEL_URL);
          }}
        />
      ))}
    </>
  );
}

export function Scene() {
  // Temporary quarantine: Nature-Kit assets currently have unstable color/material behavior.
  const urls = getSelectedLowpolyUrls().filter((url) => !url.includes("/Nature-Kit/"));
  const placements = useMemo(() => buildPlacements(urls), [urls]);
  const [selectedUrl, setSelectedUrl] = useState<string | null>(null);
  const [cameraTarget, setCameraTarget] = useState<[number, number, number]>([0, 0.45, 0]);
  const [overrides, setOverrides] = useState<Record<string, ModelOverride | undefined>>(
    INITIAL_MODEL_OVERRIDES,
  );
  const selectedPlacement = useMemo(
    () =>
      placements.find((p) => p.url === selectedUrl) ??
      (selectedUrl === FENCE_MODEL_URL
        ? {
            url: FENCE_MODEL_URL,
            isObjFallback: false,
            position: (overrides[FENCE_MODEL_URL]?.position ?? [0, 0, 0]) as [number, number, number],
            rotationY: 0,
            packageScale: 1,
          }
        : null),
    [placements, selectedUrl, overrides],
  );

  const selectedOverride =
    (selectedUrl ? overrides[selectedUrl] : undefined) ??
    (selectedPlacement
      ? {
          position: selectedPlacement.position,
          scale: 1,
        }
      : null);

  const updateSelected = (patch: Partial<ModelOverride>) => {
    if (!selectedPlacement) return;
    const id = selectedPlacement.url;
    setOverrides((prev) => {
      const current = prev[id] ?? {
        position: [...selectedPlacement.position] as [number, number, number],
        scale: 1,
      };
      return {
        ...prev,
        [id]: {
          position: patch.position ?? current.position,
          scale: patch.scale ?? current.scale,
        },
      };
    });
  };

  return (
    <>
      <color attach="background" args={["#b8c4b0"]} />

      <Sky
        distance={450000}
        sunPosition={[4, 2, -3]}
        inclination={0.52}
        azimuth={0.25}
      />

      <ambientLight intensity={0.35} />
      <directionalLight
        castShadow
        position={[8, 14, 6]}
        intensity={1.35}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-near={0.5}
        shadow-camera-far={60}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-bias={-0.0002}
      />

      <Suspense fallback={<LoadingFallback />}>
        <Environment
          files={HDRI_PUBLIC_PATH}
          background
          backgroundBlurriness={0.35}
          environmentIntensity={0.55}
          backgroundIntensity={0.4}
        />

        <Ground
          onGroundClick={(point) => {
            setCameraTarget([point.x, 0.45, point.z]);
          }}
        />

        {urls.length > 0 ? (
          <Bounds fit clip observe margin={1.35}>
            <GardenModels
              placements={placements}
              overrides={overrides}
              onSelect={setSelectedUrl}
            />
            <GardenFence placements={placements} overrides={overrides} onSelect={setSelectedUrl} />
          </Bounds>
        ) : null}

        <ContactShadows
          position={[0, 0.01, 0]}
          opacity={0.45}
          scale={24}
          blur={2.2}
          far={5}
        />
      </Suspense>

      <OrbitControls
        enableDamping
        dampingFactor={0.06}
        minDistance={8}
        maxDistance={120}
        maxPolarAngle={Math.PI / 2 - 0.08}
        target={cameraTarget}
      />

      {selectedPlacement && selectedOverride ? (
        <Html fullscreen>
          <div className="pointer-events-none absolute right-4 top-4 z-50 w-[min(92vw,360px)]">
            <div className="pointer-events-auto rounded-xl border border-[#2e3a2f] bg-[#0d130ecc]/95 p-3 text-xs text-[#d7e6d6] shadow-lg shadow-black/35 backdrop-blur">
              <p className="mb-2 text-[11px] uppercase tracking-wide text-[#91b691]">Model editor</p>
              <p className="mb-2 break-all font-mono text-[10px] text-[#b8cdb8]">{selectedPlacement.url}</p>

              <label className="mb-1 block text-[#9fbd9f]">Scale multiplier</label>
              <input
                type="number"
                step="0.05"
                min="0.05"
                value={selectedOverride.scale}
                onChange={(e) =>
                  updateSelected({
                    scale: Number.isFinite(e.currentTarget.valueAsNumber)
                      ? e.currentTarget.valueAsNumber
                      : selectedOverride.scale,
                  })
                }
                className="mb-3 w-full rounded border border-[#3b4a3b] bg-[#111911] px-2 py-1 text-sm"
              />

              <div className="mb-2 grid grid-cols-3 gap-2">
                {(["x", "y", "z"] as const).map((axis, idx) => (
                  <label key={axis} className="block">
                    <span className="mb-1 block text-[#9fbd9f]">{axis.toUpperCase()}</span>
                    <input
                      type="number"
                      step="0.1"
                      value={selectedOverride.position[idx]}
                      onChange={(e) => {
                        const v = Number.isFinite(e.currentTarget.valueAsNumber)
                          ? e.currentTarget.valueAsNumber
                          : selectedOverride.position[idx];
                        const next = [...selectedOverride.position] as [number, number, number];
                        next[idx] = v;
                        updateSelected({ position: next });
                      }}
                      className="w-full rounded border border-[#3b4a3b] bg-[#111911] px-2 py-1 text-sm"
                    />
                  </label>
                ))}
              </div>

              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const payload = JSON.stringify(
                      {
                        url: selectedPlacement.url,
                        scale: Number(selectedOverride.scale.toFixed(3)),
                        position: selectedOverride.position.map((n) => Number(n.toFixed(3))),
                      },
                      null,
                      2,
                    );
                    void navigator.clipboard.writeText(payload);
                  }}
                  className="rounded border border-[#4d6a4d] bg-[#1a2a1a] px-2 py-1 text-[11px] hover:bg-[#223522]"
                >
                  Copy model transform JSON
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedUrl(null)}
                  className="rounded border border-[#5a3b3b] bg-[#2a1717] px-2 py-1 text-[11px] hover:bg-[#3a1d1d]"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </Html>
      ) : null}
    </>
  );
}
