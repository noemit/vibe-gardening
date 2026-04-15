#!/usr/bin/env node
/**
 * Scans assets/lowpoly for .fbx files and writes lib/lowpoly-manifest.json
 * Run from repo root: node scripts/generate-lowpoly-manifest.mjs
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const lowpolyRoot = path.join(root, "assets", "lowpoly");
const outFile = path.join(root, "lib", "lowpoly-manifest.json");

function walk(dir, base, acc) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return acc;
  }
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      walk(full, base, acc);
    } else if (e.isFile() && e.name.toLowerCase().endsWith(".fbx")) {
      const rel = path.relative(base, full);
      const posix = rel.split(path.sep).join("/");
      const url =
        "/assets/lowpoly/" +
        posix
          .split("/")
          .map((seg) => encodeURIComponent(seg))
          .join("/");
      acc.push({ id: posix, url });
    }
  }
  return acc;
}

if (!fs.existsSync(lowpolyRoot)) {
  console.error("Missing folder:", lowpolyRoot);
  process.exit(1);
}

const models = walk(lowpolyRoot, lowpolyRoot, []).sort((a, b) =>
  a.id.localeCompare(b.id),
);

fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(
  outFile,
  JSON.stringify({ generated: new Date().toISOString(), count: models.length, models }, null, 2),
  "utf8",
);
console.log("Wrote", models.length, "models to", path.relative(root, outFile));
