---
type: Data Source
title: "Map data and imagery rules"
description: "OpenStreetMap is the only shipped source; Street View was looked at, never copied."
tags: [osm, licensing]
generated: { by: "claude-code/claude-opus-5-6", at: "2026-12-22T00:00:00Z" }
---

* Geometry comes from OpenStreetMap through the Overpass API, stored in `data/osm-ruakura.json`. Licence: ODbL, attribution shown in the game.
* OpenStreetMap has the crossing, speed bumps, zebra crossings, pylons and building outlines here, but few heights and few trees.
* Street View and overhead imagery were viewed only to judge heights, colours and planting. No imagery is stored in the repository or the game.
* The gravel "Overflow Car Park West" is unsealed and must stay out of the asphalt mask.
* Coordinates: x = (lon - 175.31) * 87989, z = -(lat + 37.777) * 111319.5, in metres.
