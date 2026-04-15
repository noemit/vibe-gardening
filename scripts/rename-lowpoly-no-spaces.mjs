#!/usr/bin/env node
/**
 * Renames files/dirs under assets/lowpoly whose names contain spaces → hyphens.
 * Deepest paths first so parents still exist. Run from repo root:
 *   node scripts/rename-lowpoly-no-spaces.mjs
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..", "assets", "lowpoly");

if (!fs.existsSync(root)) {
  console.error("Missing:", root);
  process.exit(1);
}

/** Collect paths (files + dirs) whose basename contains a space. */
function collectWithSpaces(dir, acc) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.name.includes(" ")) acc.push(full);
    if (e.isDirectory()) collectWithSpaces(full, acc);
  }
}

const targets = [];
collectWithSpaces(root, targets);

targets.sort((a, b) => {
  const da = a.split(path.sep).length;
  const db = b.split(path.sep).length;
  return db - da;
});

let n = 0;
for (const oldPath of targets) {
  const dir = path.dirname(oldPath);
  const base = path.basename(oldPath);
  const newBase = base.replace(/ /g, "-");
  const newPath = path.join(dir, newBase);
  if (oldPath === newPath) continue;
  if (fs.existsSync(newPath)) {
    console.error("Refusing overwrite:", newPath);
    process.exit(1);
  }
  fs.renameSync(oldPath, newPath);
  console.log(path.relative(root, oldPath), "→", path.relative(root, newPath));
  n++;
}
console.log("Renamed", n, "paths.");
