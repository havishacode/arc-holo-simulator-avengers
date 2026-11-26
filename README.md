# ARC // HOLO

A hand-controlled holographic archive of four Marvel components, drawn as glowing blue line
holograms you can deploy, orbit and pull apart with your bare hands. MediaPipe Hands reads your
webcam in the browser; Three.js draws everything as wireframe strokes; nothing leaves your machine.

| # | Entry | Category |
|---|-------|----------|
| 01 | Captain America's Shield | Vibranium |
| 02 | Iron Man Mark L | Stark Armor |
| 03 | Spider-Man Suit | Suit Tech |
| 04 | Black Widow's Batons | Field Gear |

## Run it

```bash
npm install      # also copies the MediaPipe wasm and caches the hand model into public/
npm run dev      # http://localhost:5173
```

`npm install` runs a `postinstall` step that copies `@mediapipe/tasks-vision/wasm` to
`public/wasm` and downloads the 7.8 MB `hand_landmarker.task` into `public/models`. Both steps are
best-effort: if they fail, the app falls back to the MediaPipe CDN at runtime. Use `npm run setup`
to retry without reinstalling.

Click **Initialise hand link**, allow the camera, and hold one hand up about 60 cm from the lens.
**Manual control** runs the whole thing with a mouse if you would rather not use the camera.

## Gestures

| Gesture | What it does |
|---------|--------------|
| Open your hand slowly | deploy the components along their explode vectors |
| Close your hand | pull everything back together |
| Move / twist your palm | orbit and tilt the hologram |
| Point | target a component |
| Pinch | grab the targeted component and drag it out of the stack |
| Two hands apart / together | zoom |
| Peace sign (hold ~0.3 s) | next archive entry |

Mouse fallback: drag to orbit, scroll to zoom, click a component to inspect it. Keyboard:
`Space` deploys, `←`/`→` switch entries, `1`–`4` jump straight to one, `R` recentres.

## How it is put together

```
index.html            markup, IDs and the hero gate
src/main.js           loop, gesture → app mapping, HUD, 2D holo overlay
src/scene.js          Three.js line segments, explode shader, picking, framing
src/dossier.js        history + working notes for the "learn more" panel
src/gestureEngine.js  21 landmarks → palm, openness, pinch, roll, gesture
src/handTracking.js   MediaPipe loader (local files first, CDN fallback)
src/models/           the four archive entries + shapes/figures helpers
src/styles.css        hologram skin and hero animation
scripts/setup.mjs     postinstall: wasm copy + model cache
```

Each model is a list of parts, and each part is one or more wire grids plus a colour, a name, a
one-line description and an explode direction. A wire grid is a vertex list with a `.lines` index
of the edges to draw, so `merge()` has to remap indices as it joins shapes.
`src/models/shapes.js` has the primitives (cylinder, tube, sphere, torus, box), transforms, and the
extras the suits need: `segment()` for tapered limbs, `loft()` for the torso, `star()` and
`fanPolygon()` for the shield, `lineCloud()` and `polyline()` for webbing and seams.

Explode happens in the vertex shader with three per-vertex attributes: base position, explode
direction, and a random vector that only appears mid-transition, so the model scatters while it
opens instead of sliding as rigid blocks. The same shader dims the far side of the model and adds a
slow scan, and two additive passes with a sub-pixel vertex scatter draw the glow under each stroke. The camera is framed from each model's real bounding box
plus its deployed spread, so a wide shield and a tall figure both fill the stage.

## Tuning

- **Pinch too eager / won't grab** — `pinch < 0.42` in `src/gestureEngine.js`.
- **Explode opens too early** — the openness mapping in `applyHands()` in `src/main.js`.
- **Components spread too far** — `explodeDist` in `HoloScene.load()` (currently `radius * 0.5`).
- **Model too small / large in frame** — the `1.12` padding in `HoloScene.fit()`.
- **Colours** — the `C` object at the top of each file in `src/models/`.

## Deploy

`vercel.json` pins the whole pipeline: Vite framework, `npm ci`, `npm run build`, `dist`, plus
long-lived cache headers for `/models/*` and `/wasm/*`. Import the repo on Vercel and deploy —
there is nothing to configure in the dashboard.

The build copies the wasm runtime and the hand model into `public/`, so `dist/` is self-contained
and hand tracking works offline after the first load.

## Notes

- Camera access needs `http://localhost` or HTTPS. Safari and Chrome both work; Chrome's GPU
  delegate is faster.
- `public/` and `dist/` are generated — `public/` is not committed, `npm install` recreates it.
- The camera feed is processed entirely in the page. No frames are uploaded anywhere.
