---
okf_version: "0.3"
title: Innovation Kart knowledge base
description: Facts and decisions behind Innovation Kart. Read it before changing the game or the specs.
license: MIT
---

# Site

* [Waikato Innovation Park and Ruakura Research](site/route-and-place.md) - The real place the lap is set in, the route, and how its identity is used.
* [Map data and imagery rules](site/map-data.md) - OpenStreetMap is the only shipped source; Street View was looked at, never copied.

# Tech

* [Ground from signed-distance masks](tech/ground-masks.md) - How one plane shows crisp roads at any distance and also drives the physics.
* [Trees, dappled light and view-blocking leaves](tech/foliage.md) - How the avenue is drawn cheaply and why leaves dissolve near the camera.
* [Car physics](tech/car-physics.md) - What changed from School Kart for a faster, chase-view game.

# Platform

* [Target: M-series MacBook](platform/macbook-target.md) - What the main device allows, compared with School Kart's Chromebook.

# Decisions

* [ADR-001 Build the world from OpenStreetMap with generated models](decisions/adr-001-osm-and-generated-models.md) - No imagery, no downloaded models.
* [ADR-002 Locked third-person camera](decisions/adr-002-locked-chase-camera.md) - The view is always behind the car.
* [ADR-003 Joke business names](decisions/adr-003-joke-names.md) - Signs hint at real tenants without using their names or logos.
* [ADR-004 Fixed train timetable](decisions/adr-004-fixed-train-timetable.md) - Trains come at the same race times every lap.
* [ADR-005 Guide line ahead of the car, cones on side roads](decisions/adr-005-guide-line-and-cones.md) - How players find the lap on real roads with many turnings.
