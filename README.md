# Vibe Gardening

Why get your hands dirty when an innovative Gardening Agent called Spade can do everything for you?

Except, of course, when Spade messes everything up.

*Oops.*

**Vibe Gardening** is a small game about the the trade-offs of robotic delegation, and the hijinks that happen when automation fails.

## Built with

- **[Next.js](https://nextjs.org)** — app router, deployed on [Vercel](https://vercel.com).
- **[Three.js](https://threejs.org)** via **[React Three Fiber](https://docs.pmnd.rs/react-three-fiber)** and **[drei](https://github.com/pmndrs/drei)** — 3D scene, HDRI, FBX models.
- **[Cursor](https://cursor.com)** — built in Cursor, by agents, guided by a human.
- **Kenney “Nature Kit” (and related) low-poly packs** — FBX under `assets/lowpoly/` (see asset licenses in those packs).
- **[Poly Haven](https://polyhaven.com)** — HDRI only ([Autumn Park](https://polyhaven.com/hdris/autumn_park), CC0).
- **[Philip Goddard](https://freesound.org/people/Philip_Goddard/)** — ambient soundscape [*Peace on Cranbrook Down, with flies, bees, birds, grasshoppers (2)*](https://freesound.org/people/Philip_Goddard/sounds/812802/) (Freesound preview MP3 streamed from their CDN; [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/)).

## Development

Requirements: **Node.js 20+** (LTS recommended) and npm.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Drag to orbit the camera, scroll to zoom.

```bash
npm run build   # production build
npm run start   # run production server locally
npm run lint    # ESLint
npm run generate:lowpoly-manifest   # rescan assets/lowpoly → lib/lowpoly-manifest.json
```

## Assets

### Static serving

`public/assets/lowpoly` is a **symlink** to `../../assets/lowpoly` so Next.js can serve FBX and textures at `/assets/lowpoly/...`. On Windows, enable Git symlinks or replace the symlink with a copy of the folder into `public/assets/lowpoly`.

**Path names (no spaces):** Kit folders and format folders use hyphens (e.g. `Food-Kit`, `FBX-format`) so URLs stay simple. If you add a Kenney pack with spaces in folder names, run **`npm run rename:lowpoly-no-spaces`** (deepest-first renames), then **`npm run generate:lowpoly-manifest`**. Re-export **`lib/lowpoly-tags.json`** if you had older path keys; clear picker **localStorage** if previews look wrong.

**FBX textures:** three.js’s FBX loader only keeps the **filename** for external images (e.g. `Textures\colormap.png` → `colormap.png`), so requests would hit `…/FBX-format/colormap.png` instead of `…/FBX-format/Textures/colormap.png`. [`lib/install-texture-url-normalizer.ts`](lib/install-texture-url-normalizer.ts) rewrites those at load time (also supports legacy `FBX format/` trees).

### Tagging which FBX files to use (temporary)

1. Open **[http://localhost:3000/lowpoly-picker](http://localhost:3000/lowpoly-picker)** (or use the link on the home page).
2. For each model, choose **Use**, **Skip**, or **Clear** (undecided). Optional: **Only show undecided** to focus what is left.
3. Click **Export lowpoly-tags.json + copy** — save the downloaded file as **`lib/lowpoly-tags.json`** (overwriting the empty one) and commit it. The main game reads only models tagged `"use"` in that file.

Progress is also stored in **localStorage** so you can refresh without losing work before exporting.

The manifest of every `.fbx` under `assets/lowpoly/` is generated into [`lib/lowpoly-manifest.json`](lib/lowpoly-manifest.json). Run `npm run generate:lowpoly-manifest` after adding or removing FBX files.

### HDRI

[Autumn Park](https://polyhaven.com/hdris/autumn_park) is served from `public/assets/hdri/autumn_park_4k.exr` (Poly Haven CC0).

## Deploy (Vercel)

1. Push this repository to GitHub (or GitLab / Bitbucket).
2. In Vercel: **Add New Project** → import the repo → framework **Next.js**, root directory **.** (repository root).
3. Deploy. Default build command `next build` and output `.next` work out of the box.

Ensure `public/assets/hdri/autumn_park_4k.exr` is committed and that **`assets/lowpoly/`** (and the `public/assets/lowpoly` symlink) are present so FBX paths resolve in production.

## Credits

Created by **Noemi Titarenco**, who directed the agents and kept the garden (mostly) under control.

## License

This project is released under the [MIT License](LICENSE).

Third-party assets (Kenney packs, Poly Haven HDRI, Philip Goddard / Freesound audio) remain under their respective licenses.
