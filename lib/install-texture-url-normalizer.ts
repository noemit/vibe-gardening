/**
 * Fixes texture URLs for Kenney (and similar) FBX loaded with three.js:
 *
 * 1. **Relative `../` paths** — `new URL()` collapses segments.
 * 2. **Windows backslashes** (`Textures\foo.png`) — converted to `/`.
 * 3. **FBXLoader basename strip** — External images become `colormap.png` next to the FBX
 *    instead of `Textures/colormap.png`. We rewrite to `.../FBX format/Textures/...` or
 *    `.../FBX-format/Textures/...` (folder names without spaces use hyphens).
 *
 * **Encoding:** `URL.pathname` may stay percent-encoded (`FBX%20format` for legacy trees).
 * We `decodeURIComponent` before matching, then re-encode path segments for the fetch URL.
 */
import * as THREE from "three";

let installed = false;

/** `FBX format` (legacy) or `FBX-format` (no spaces in path). */
const FBX_TEX_FOLDER = /\/(FBX format|FBX-format)\/(?!Textures\/)([^/]+\.(?:png|jpg|jpeg|webp|tga))$/i;

function fixFbxFormatMissingTexturesFolder(pathname: string): string {
  let dec: string;
  try {
    dec = decodeURIComponent(pathname);
  } catch {
    return pathname.replace(
      /\/FBX%20format\/(?!Textures%2F)([^/]+\.(?:png|jpg|jpeg|webp|tga))$/i,
      "/FBX%20format/Textures/$1",
    );
  }

  const replaced = dec.replace(FBX_TEX_FOLDER, "/$1/Textures/$2");

  if (replaced === dec) return pathname;

  const segments = replaced.split("/").filter((s) => s.length > 0);
  return "/" + segments.map((s) => encodeURIComponent(s)).join("/");
}

function normalizeResourceUrl(url: string): string {
  try {
    if (!url || url.startsWith("blob:") || url.startsWith("data:")) return url;
    const slash = url.replace(/\\/g, "/");
    const origin = window.location.origin;

    const u = slash.startsWith("/")
      ? new URL(slash, origin)
      : /^https?:\/\//i.test(slash)
        ? new URL(slash)
        : new URL(slash, origin);

    const path = fixFbxFormatMissingTexturesFolder(u.pathname);
    return new URL(path + u.search + u.hash, u.origin).href;
  } catch {
    return url;
  }
}

if (typeof window !== "undefined" && !installed) {
  installed = true;
  THREE.DefaultLoadingManager.setURLModifier(normalizeResourceUrl);
}
