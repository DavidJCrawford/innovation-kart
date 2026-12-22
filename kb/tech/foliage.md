---
type: Technical Note
title: "Trees, dappled light and view-blocking leaves"
description: "How the avenue is drawn cheaply and why leaves dissolve near the camera."
tags: [rendering, trees]
generated: { by: "claude-code/claude-opus-5-6", at: "2026-12-22T00:00:00Z" }
---

* Canopies are leaf cards with normals pointing out of the canopy, which gives soft rounded shading.
* Leaf shadows punch holes using noise measured along the sunbeam, so gaps line up through every layer and light reaches the road.
* Near trees cast the light-weight version's shadow to save time.
* Leaves within 14 m of the camera dissolve; without this, low branches beside the avenue hide the car.
