---
type: Technical Note
title: "Car physics"
description: "What changed from School Kart for a faster, chase-view game."
tags: [physics, tuning]
generated: { by: "claude-code/claude-opus-5-6", at: "2026-12-22T00:00:00Z" }
---

* Same arcade model at 120 Hz: grip, drift and mini-turbo, circle-versus-shape collisions.
* Asphalt top speed went from 25 to 39 m/s and turn rate falls with speed, because twitchy steering is much harder to watch from behind the car than from above.
* Autopilot laps with the F1 Racer: 1:52 ignoring the train, 2:08 waiting for it.
* **Shunting other cars** is a small rigid-body step on the flat: impulse with 30% bounce, tyre drag of 7 m/s², spin from where the hit lands. Car against car uses three circles along each car.
* A square hit from behind would only push a car straight up the road and into the player's way again, so 42% of the shove is added sideways, applied ahead of its middle so that it adds to the spin.
* Rocking and hopping are for show only and are clamped, so nothing can flip.
