import * as THREE from "three";

const TARGET_MAX_DIM = 2.4;
const MIN_AUTO_SCALE = 0.18;
const MAX_AUTO_SCALE = 8;

/**
 * Normalize wildly different source-asset units into a stable world scale.
 * Keeps per-model shape proportions and clamps extremes to avoid giant outliers.
 */
export function normalizeModelScale(root: THREE.Object3D, targetMaxDim = TARGET_MAX_DIM) {
  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  box.getSize(size);
  const maxDim = Math.max(size.x, size.y, size.z);
  if (!Number.isFinite(maxDim) || maxDim <= 0) return;

  const scale = THREE.MathUtils.clamp(targetMaxDim / maxDim, MIN_AUTO_SCALE, MAX_AUTO_SCALE);
  root.scale.multiplyScalar(scale);
}
