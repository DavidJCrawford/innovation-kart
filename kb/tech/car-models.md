---
type: Reference
title: "Car models"
description: "Which real cars the models follow, and how they are drawn cheaply."
tags: [cars, rendering]
generated: { by: "claude-code/claude-opus-5-6", at: "2026-12-22T00:00:00Z" }
---

Proportions were judged by eye from photographs on Wikimedia Commons. The photos were only viewed; none were copied or shipped. No badges, logos or real sponsors; sponsor names, plates and tailgate words are jokes.

| In the game | Follows |
|---|---|
| F1 Racer | Ferrari F1-75 (2022): undercut sidepods with louvres, halo, four-element front wing, covered wheels |
| Tesla | 2024 Model 3 "Highland": thin lamps, glass roof, C-shaped tail lights |
| Mini Truck | Slammed 1967-68 Chevrolet C10: chrome bumpers, full-width grille, wood bed, billet wheels |
| Hatch, sedan, SUV | Toyota Aqua, Corolla, RAV4 |
| Ute, van, electric | Ford Ranger double cab (2022), Toyota HiAce, Model 3 |
| Parked one-off | Electric three-door Mini Cooper (J01), red with a black roof; 3.86 m long, 1.76 wide, 1.46 high |

* **Shape:** each body is a loft: a cross-section that changes along the car, with wheel arches cut out.
* **Detail:** glass, shut lines, lamps, grilles and plates are painted in code onto a skin projected from the side, top, front and rear. A second skin holds roughness, metalness and glow.
* **Cost:** a player car is about 20,000-25,000 triangles in five draw calls. Everyday cars are 10,000-13,000 close up and 2,000-3,200 far away.
* **Traffic lengths** now match the models. This moved the autopilot's laps slightly, to 112.45 s reckless and 128.36 s careful.

See [ADR-001](../decisions/adr-001-osm-and-generated-models.md).
