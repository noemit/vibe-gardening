import * as THREE from "three";

/** Diffuse / emissive maps should be sRGB; data maps (normal, roughness) stay linear. */
const COLOR_MAP_KEYS = ["map", "emissiveMap"] as const;
const MIN_CHROMATIC_VERTICES = 2;
const CHROMA_EPSILON = 0.01;
const MAX_CHROMA_SAMPLES = 192;

type FixFbxMaterialOptions = {
  useVertexColors?: boolean;
  color?: THREE.ColorRepresentation;
};

/** Ensure color maps use sRGB so albedo looks correct with modern Three.js color management. */
export function fixFbxMaterials(root: THREE.Object3D, options?: FixFbxMaterialOptions) {
  const useVertexColors = options?.useVertexColors ?? true;
  const overrideColor = options?.color;
  const chromaCache = new WeakMap<THREE.BufferGeometry, boolean>();

  const geometryHasChromaticVertexColors = (geometry: THREE.BufferGeometry): boolean => {
    const cached = chromaCache.get(geometry);
    if (cached != null) return cached;

    const attr = geometry.getAttribute("color");
    if (!attr) {
      chromaCache.set(geometry, false);
      return false;
    }

    let chromaticCount = 0;
    // Sample across the whole buffer; many FBX meshes group parts (e.g. caps)
    // later in the index/vertex stream.
    const sampleCount = Math.min(attr.count, MAX_CHROMA_SAMPLES);
    const step = Math.max(1, Math.floor(attr.count / sampleCount));
    for (let s = 0; s < sampleCount; s++) {
      const i = Math.min(attr.count - 1, s * step);
      const r = attr.getX(i);
      const g = attr.getY(i);
      const b = attr.getZ(i);
      if (Math.max(Math.abs(r - g), Math.abs(g - b), Math.abs(r - b)) > CHROMA_EPSILON) {
        chromaticCount++;
        if (chromaticCount >= MIN_CHROMATIC_VERTICES) {
          chromaCache.set(geometry, true);
          return true;
        }
      }
    }

    chromaCache.set(geometry, false);
    return false;
  };

  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh || !mesh.material) return;
    const geometry = mesh.geometry as THREE.BufferGeometry | undefined;
    const hasVertexColors = Boolean(geometry?.getAttribute("color"));
    const hasChromaticVertexColors = geometry ? geometryHasChromaticVertexColors(geometry) : false;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of mats) {
      if (!mat || typeof mat !== "object") continue;
      const materialLike = mat as THREE.Material & {
        map?: THREE.Texture;
        vertexColors?: boolean;
      };
      const hasColorMap = materialLike.map instanceof THREE.Texture;
      // Some low-poly packs store color per-vertex instead of texture maps.
      // Only enable vertex colors when there is no albedo map to avoid washing
      // textured assets into gray when exporters include neutral color channels.
      // If vertex colors are chromatic (e.g. red/green mushrooms), keep them on.
      if ("vertexColors" in mat && hasVertexColors) {
        const shouldUseVertexColors = useVertexColors && (!hasColorMap || hasChromaticVertexColors);
        if (shouldUseVertexColors) {
          materialLike.vertexColors = true;
        } else if (!useVertexColors) {
          materialLike.vertexColors = false;
        }
      }
      if (overrideColor && "color" in mat) {
        const materialWithColor = mat as THREE.Material & { color?: THREE.Color };
        materialWithColor.color?.set(overrideColor);
      }
      for (const key of COLOR_MAP_KEYS) {
        const tex = (mat as unknown as Record<string, unknown>)[key];
        if (tex instanceof THREE.Texture && !tex.colorSpace) {
          tex.colorSpace = THREE.SRGBColorSpace;
        }
      }
    }
  });
}
