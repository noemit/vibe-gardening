/**
 * Patches three-stdlib FBXLoader (FBXTreeParser) for fragile Kenney FBX exports:
 * - Cluster.TransformLink.a missing
 * - BlendShape FullWeights / connections
 * - BindPose PoseNode.Matrix.a missing (bed_floor.fbx and similar)
 *
 * Idempotent: safe to run after every npm install. If three-stdlib changes, this may
 * log a warning — update the from/to strings to match the new vendor file.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const target = path.join(root, "node_modules", "three-stdlib", "loaders", "FBXLoader.js");

if (!fs.existsSync(target)) {
  console.warn("patch-stdlib-fbx: three-stdlib FBXLoader.js not found, skip");
  process.exit(0);
}

let s = fs.readFileSync(target, "utf8");
let changed = false;

const skeletonFrom = `    relationships.children.forEach(function(child) {
      const boneNode = deformerNodes[child.ID];
      if (boneNode.attrType !== "Cluster")
        return;
      const rawBone = {
        ID: child.ID,
        indices: [],
        weights: [],
        transformLink: new Matrix4().fromArray(boneNode.TransformLink.a)
        // transform: new Matrix4().fromArray( boneNode.Transform.a ),
        // linkMode: boneNode.Mode,
      };
      if ("Indexes" in boneNode) {
        rawBone.indices = boneNode.Indexes.a;
        rawBone.weights = boneNode.Weights.a;
      }
      rawBones.push(rawBone);
    });`;

const skeletonTo = `    relationships.children.forEach(function(child) {
      const boneNode = deformerNodes[child.ID];
      if (boneNode.attrType !== "Cluster")
        return;
      const _tl = boneNode.TransformLink;
      const _tla = _tl && _tl.a;
      const rawBone = {
        ID: child.ID,
        indices: [],
        weights: [],
        transformLink: Array.isArray(_tla) && _tla.length >= 16 ? new Matrix4().fromArray(_tla) : new Matrix4().identity()
        // transform: new Matrix4().fromArray( boneNode.Transform.a ),
        // linkMode: boneNode.Mode,
      };
      if ("Indexes" in boneNode && boneNode.Indexes && boneNode.Indexes.a) {
        rawBone.indices = boneNode.Indexes.a;
        rawBone.weights = boneNode.Weights && boneNode.Weights.a ? boneNode.Weights.a : [];
      }
      rawBones.push(rawBone);
    });`;

const morphFrom = `  parseMorphTargets(relationships, deformerNodes) {
    const rawMorphTargets = [];
    for (let i = 0; i < relationships.children.length; i++) {
      const child = relationships.children[i];
      const morphTargetNode = deformerNodes[child.ID];
      const rawMorphTarget = {
        name: morphTargetNode.attrName,
        initialWeight: morphTargetNode.DeformPercent,
        id: morphTargetNode.id,
        fullWeights: morphTargetNode.FullWeights.a
      };
      if (morphTargetNode.attrType !== "BlendShapeChannel")
        return;
      rawMorphTarget.geoID = connections.get(parseInt(child.ID)).children.filter(function(child2) {
        return child2.relationship === void 0;
      })[0].ID;
      rawMorphTargets.push(rawMorphTarget);
    }
    return rawMorphTargets;
  }`;

const morphTo = `  parseMorphTargets(relationships, deformerNodes) {
    const rawMorphTargets = [];
    for (let i = 0; i < relationships.children.length; i++) {
      const child = relationships.children[i];
      const morphTargetNode = deformerNodes[child.ID];
      if (!morphTargetNode || morphTargetNode.attrType !== "BlendShapeChannel")
        continue;
      const fw = morphTargetNode.FullWeights;
      const rawMorphTarget = {
        name: morphTargetNode.attrName,
        initialWeight: morphTargetNode.DeformPercent,
        id: morphTargetNode.id,
        fullWeights: fw && fw.a ? fw.a : []
      };
      const conn = connections.get(parseInt(child.ID));
      if (!conn || !conn.children || conn.children.length === 0)
        continue;
      const filtered = conn.children.filter(function(child2) {
        return child2.relationship === void 0;
      });
      if (!filtered[0])
        continue;
      rawMorphTarget.geoID = filtered[0].ID;
      rawMorphTargets.push(rawMorphTarget);
    }
    return rawMorphTargets;
  }`;

const poseFrom = `  parsePoseNodes() {
    const bindMatrices = {};
    if ("Pose" in fbxTree.Objects) {
      const BindPoseNode = fbxTree.Objects.Pose;
      for (const nodeID in BindPoseNode) {
        if (BindPoseNode[nodeID].attrType === "BindPose" && BindPoseNode[nodeID].NbPoseNodes > 0) {
          const poseNodes = BindPoseNode[nodeID].PoseNode;
          if (Array.isArray(poseNodes)) {
            poseNodes.forEach(function(poseNode) {
              bindMatrices[poseNode.Node] = new Matrix4().fromArray(poseNode.Matrix.a);
            });
          } else {
            bindMatrices[poseNodes.Node] = new Matrix4().fromArray(poseNodes.Matrix.a);
          }
        }
      }
    }
    return bindMatrices;
  }`;

const poseTo = `  parsePoseNodes() {
    const bindMatrices = {};
    if ("Pose" in fbxTree.Objects) {
      const BindPoseNode = fbxTree.Objects.Pose;
      for (const nodeID in BindPoseNode) {
        if (BindPoseNode[nodeID].attrType === "BindPose" && BindPoseNode[nodeID].NbPoseNodes > 0) {
          const poseNodes = BindPoseNode[nodeID].PoseNode;
          if (Array.isArray(poseNodes)) {
            poseNodes.forEach(function(poseNode) {
              const __pm = poseNode.Matrix;
              const __pa = __pm && __pm.a;
              bindMatrices[poseNode.Node] = Array.isArray(__pa) && __pa.length >= 16 ? new Matrix4().fromArray(__pa) : new Matrix4().identity();
            });
          } else {
            const __pm2 = poseNodes.Matrix;
            const __p2a = __pm2 && __pm2.a;
            bindMatrices[poseNodes.Node] = Array.isArray(__p2a) && __p2a.length >= 16 ? new Matrix4().fromArray(__p2a) : new Matrix4().identity();
          }
        }
      }
    }
    return bindMatrices;
  }`;

if (s.includes(skeletonFrom)) {
  s = s.replace(skeletonFrom, skeletonTo);
  changed = true;
  console.log("patch-stdlib-fbx: skeleton (TransformLink)");
} else if (!s.includes("_tl = boneNode.TransformLink")) {
  console.warn("patch-stdlib-fbx: skeleton patch skipped (already applied or unknown format)");
}

if (s.includes(morphFrom)) {
  s = s.replace(morphFrom, morphTo);
  changed = true;
  console.log("patch-stdlib-fbx: morph (FullWeights)");
} else if (!s.includes("fw && fw.a")) {
  console.warn("patch-stdlib-fbx: morph patch skipped (already applied or unknown format)");
}

if (s.includes(poseFrom)) {
  s = s.replace(poseFrom, poseTo);
  changed = true;
  console.log("patch-stdlib-fbx: pose (BindPose Matrix)");
} else if (!s.includes("__pm = poseNode.Matrix")) {
  console.warn("patch-stdlib-fbx: pose patch skipped (already applied or unknown format)");
}

if (changed) {
  fs.writeFileSync(target, s);
  console.log("patch-stdlib-fbx: wrote", target);
} else {
  console.log("patch-stdlib-fbx: nothing to do (all patches already present)");
}
