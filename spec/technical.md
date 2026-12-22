# Technical

Vite, TypeScript, three.js. No server. Fixed 120 Hz simulation, interpolated rendering.

## Map pipeline (`npm run build-map`)
`data/osm-ruakura.json` (OpenStreetMap extract) goes through `scripts/build_map.py` to `src/data/site.json` and two mask images in `src/assets/`: signed distances to asphalt, footpaths and buildings (4096², ±4 m), and grass dryness, tree shade and bare soil (1024²). `scripts/roofs.mjs` adds hip roofs from straight skeletons. Local metres: x east, z south, origin -37.7770, 175.3100.

## Modules
| Path | Job |
|---|---|
| `game/site, masks, layout` | Map data, decoded masks, hand-placed details |
| `game/track, race, physics, collision, quests` | Route and surfaces, timing, handling, solid things, awards |
| `world/ground, buildings, trees, grass, props, signs, cars, train, sky` | Scenery |
| `game/cones`, `world/guide` | Cones across side roads; the guide line |
| `world/camera, world` | Chase camera; assembly, lights and shadows |
| `ui/`, `share/`, `storage` | Menus, HUD, touch, share card, saved bests (`innovationkart.*`) |

## Rendering
Static scenery is merged into 110 m chunks sharing one material whose shader draws cladding, brick and roofing. Ground is one plane painted from the masks. Trees and parked cars are instanced; trees swap to light foliage beyond 52 m. One directional light with a 3072² shadow map follows the camera, snapped to texels.

## Performance
Target 60 fps on an M-series MacBook. `game/quality.ts` moves the pixel ratio between 1 and 2 to hold it. On the development MacBook, forced-synchronous frames at 2520x1575 took 8 to 17 ms, slowest on the avenue; a full live lap held 60 fps at pixel ratio 2 (M4, 1440x900 window). Phones and tablets use the `mid` detail level (2048² shadows and masks, less grass). `?detail=mid` or `?detail=high` overrides.

## Testing
See the `?test` hooks in `CLAUDE.md`.

## Deploy
Pushing `main` builds and publishes to GitHub Pages at `/innovation-kart/`.
