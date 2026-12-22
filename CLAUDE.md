# Innovation Kart

Third-person three.js time-trial racer around Waikato Innovation Park and the Ruakura research campus. Same engine as School Kart. Read `spec/README.md` for what we're building and `kb/index.md` (an Open Knowledge Format v0.3 bundle) for facts and decisions.

## Rules
- Keep `spec/` current: update it in the same change as any behaviour, tuning or look change. Tick `spec/roadmap.md`.
- New facts/research/decisions go in `kb/` as OKF concepts (frontmatter with `type`; standard markdown links, not wikilinks; add to the directory index and `kb/log.md`).
- Never commit satellite or Street View images (`reference/` is ignored). No real logos: business names in the game are jokes. No real people.
- Main target is an M-series MacBook at 60 fps on a Retina screen; phones and tablets use the `mid` detail level.
- Camera is locked to the third-person chase view. Drive on the left.
- `npm run dev`, `npm run build` (type-checks first). `npm run build-map` regenerates the map data (needs Python with numpy, scipy, shapely, pillow).
- Test without a visible browser using `?test`: `startRace(); setAutopilot(true); ff(130)` runs a full race synchronously; `frame(n)` renders n frames; `view(x, z, heading)` puts a camera anywhere to compare with Street View. `pilot.reckless = true` makes the autopilot ignore the train.
