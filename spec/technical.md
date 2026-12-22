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
| `game/shunt` | Collisions between cars: tuning in `SHUNT` |
| `game/cones`, `world/guide` | Cones across side roads; the guide line |
| `world/camera, world` | Chase camera; assembly, lights and shadows |
| `ui/`, `share/`, `storage` | Menus, HUD, touch, share card, saved bests (`innovationkart.*`) |

## Rendering
Static scenery is merged into 110 m chunks sharing one material whose shader draws cladding, brick and roofing. Ground is one plane painted from the masks. Trees and parked cars are instanced; each tree keeps one canopy at every distance, so it never changes shape as you approach. Between 75 and 130 m only leaves hidden inside the canopy shrink away. Parked cars swap to a light model beyond 32 m (16 m on phones), lose their shadow beyond 95 m, and are hidden past 420 m (300 m on phones) or well behind the camera. Traffic is instanced too, with rolling wheels. One directional light with a 3072² shadow map follows the camera, snapped to texels.

## Performance
Target 60 fps on an M-series MacBook. `game/quality.ts` moves the pixel ratio between 1 and 2 to hold it. It reacts within about half a second when frames are clearly slow. On the development MacBook, forced-synchronous frames at 2520x1575 took 8 to 17 ms, slowest on the avenue; a full live lap held 60 fps at pixel ratio 2 (M4, 1440x900 window). Phones and tablets use the `mid` detail level (2048² shadows and masks, less grass). `?detail=mid` or `?detail=high` overrides.

## Testing
See the `?test` hooks in `CLAUDE.md`.

## Deploy
Pushing `main` builds and publishes to GitHub Pages at `/innovation-kart/`.

## Cars
All cars are generated in `src/cars/`: `shape.ts` (lofts and small parts), `skin.ts` (painted detail), `material.ts` (paint, reflections, brake lights), `wheels.ts`, `road.ts` (shared road-car body), `racer.ts`, `electric.ts`, `mini.ts`, `truck.ts` and `everyday.ts` (hatch, SUV, ute, van, sedan, electric). `game/kart-model.ts` assembles the player's car, the ghost and the garage pictures; `world/cars.ts` places parked cars and traffic. The real cars they follow are listed in [Car models](../kb/tech/car-models.md).
