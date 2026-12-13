<h1 align="center"><img src="media/rubcraft.svg" alt="Rubcraft" width="370"></h1>

<p align="center">
  <strong>A playable voxel landscape built with Three.js r187, WebGPU and TSL.</strong><br>
  <a href="https://lazyluigi.github.io/Rubcraft/"><strong>Explore the world</strong></a> &nbsp;·&nbsp;
  <a href="https://lazyluigi.github.io/Rubcraft/?fpv"><strong>Fly in real time</strong></a> &nbsp;·&nbsp;
  <a href="https://lazyluigi.github.io/Rubcraft/film/"><strong>Watch the film</strong></a>
</p>

[![Cherry trees frame a watermill and two waterfalls reflected in a sunlit lake](media/valley.webp)](https://lazyluigi.github.io/Rubcraft/)

The snowy ridges behind the watermill are playable terrain. Pick a summit, fly up to it, and carve a step into the rock. Head home, then come back. The world regenerates from its coordinates and your browser remembers the step.

[The flight](#the-valley-flight) · [How it works](#how-it-works) · [Wildlife](#a-closer-look) · [Controls](#controls) · [Run locally](#run-locally)

## The Valley Flight

**4.28 km · 8 chapters · 2 min 20 s · one continuous shot**

The route starts a few metres above the mill pond. The camera climbs above the clouds, dives towards a lighthouse in the rain, slips through a desert palace and circles back to the same patch of water.

https://github.com/user-attachments/assets/38bf07e3-c890-4ce0-8b9d-065ea2da63f9

*17-second preview.* [Watch all eight chapters in 720p60](https://lazyluigi.github.io/Rubcraft/film/) or [download the full film with stereo sound](https://github.com/LazyLuigi/Rubcraft/releases/download/film-v1/Rubcraft-Flight-720p60.mp4).

<details>
<summary>Watch the complete flight on GitHub · 2:20 · 360p · 9.9 MB</summary>

https://github.com/user-attachments/assets/82829902-be83-4ba4-a5ac-967fba8e4c2e

</details>

| [00:18 · Cloud Pagoda](https://lazyluigi.github.io/Rubcraft/film/?t=18.75) | [00:34 · Fogbound Lighthouse](https://lazyluigi.github.io/Rubcraft/film/?t=34.25) |
|:---:|:---:|
| [![A red pagoda on a floating island above the snow line](media/pagoda.webp)](https://lazyluigi.github.io/Rubcraft/film/?t=18.75) | [![Rain falling across a red and white lighthouse in the marsh](media/lighthouse.webp)](https://lazyluigi.github.io/Rubcraft/film/?t=34.25) |
| [**00:51 · Turquoise Palace**](https://lazyluigi.github.io/Rubcraft/film/?t=51.65) | [**01:12 · Red Arch Aqueduct**](https://lazyluigi.github.io/Rubcraft/film/?t=72.2) |
| [![A turquoise and gold palace among the dunes](media/palace.webp)](https://lazyluigi.github.io/Rubcraft/film/?t=51.65) | [![A double row of arches carries water over a red canyon](media/aqueduct.webp)](https://lazyluigi.github.io/Rubcraft/film/?t=72.2) |
| [**01:33 · Ember Gate**](https://lazyluigi.github.io/Rubcraft/film/?t=93.95) | [**01:51 · Dawn Portal**](https://lazyluigi.github.io/Rubcraft/film/?t=111.95) |
| [![Lava falls illuminate the gate above a scorched forest](media/ember-gate.webp)](https://lazyluigi.github.io/Rubcraft/film/?t=93.95) | [![A blue crystal floats inside a ring at sunrise](media/portal.webp)](https://lazyluigi.github.io/Rubcraft/film/?t=111.95) |

## How it works

### Staying ahead of the camera

During the fastest crossings, the camera can travel across several chunks in a second. The [terrain streamer](src/terrain.js) looks at two positions on every frame, the current one and the one **600 ms ahead** on the [flight path](src/flight.js). It prioritises terrain near either point, giving the next bend time to load at full resolution.

[![Flight profile over 140 seconds showing two climbs to about 70 metres, heavy rain near the lighthouse and snow over the ridges](media/flight-profile.svg)](scripts/flight-profile.mjs)

The chart samples the actual camera path and [weather model](src/storm.js). Both run on the flight clock, so scrubbing back to the lighthouse brings the storm back with it. [Open the real-time tour](https://lazyluigi.github.io/Rubcraft/?fpv), press **3**, then **Space** to try it.

### Keeping the edges of a voxel

- **World generation.** The [atlas](src/atlas.js) samples elevation and climate in world space. A finite grid of 262,144 × 262,144 columns spans about 210 km per side. Only nearby 24 × 24 chunks need to be resident.
- **Geometry.** On WebGPU, a [specialised Three.js meshlet pipeline](src/voxel-pipeline.js) packs up to 32 adjacent quads into each cluster. The GPU culls hidden clusters. A [reusable buffer pool](src/meshlet-pool.js) recycles the space left by departing chunks. Terrain keeps a single level of detail throughout the flight.
- **Camera.** Position and gaze follow separate smoothing curves. Turn rate contributes to the bank. [Depth reprojection](src/flight-blur.js) guides nine samples of the current frame to blur motion while protecting silhouettes. Press **B** during a dive to compare.

[![The waterwheel at lake level, with the mill reflected between patches of sunlight](media/mill.webp)](media/mill.webp)

### Light, water and shelter

At the waterline, [wave normals distort a planar reflection](src/light.js). Fresnel weighting makes the reflection stronger at grazing angles. A [visibility test](src/water-visibility.js) lets the renderer skip the mirror pass when the lake is out of sight. [Screen-space light shafts, GTAO and bloom](src/atmosphere.js) bring out the gaps between branches and the glow of the mill windows.

Try building a roof in the marsh. A rolling [64 × 64 height texture](src/precipitation.js) tells the rain and snow shaders where the shelter begins. Block edits refresh the texture. Above the treetops, [two cloud layers](src/storm-sky.js) move with parallax. Five [32³ colour LUTs](src/grading.js) respond to the landscape. Open **Pause → Color Grading** to load a local 3D `.cube` file.

## A closer look

Press **J** to visit 40 landmarks or **B** to open the 50-species Wildlife Guide. Beyond the guided encounters, [small colonies](src/ecology.js) appear according to habitat. Look for bees among the blossoms, dragonflies over the marsh and scorpions in the dunes.

| ![A red fox in a meadow](media/fox.webp) | ![A bee hovering over the bank](media/bee.webp) |
|:---:|:---:|
| ![An ibex standing on a snowy slope](media/ibex.webp) | ![Swans near the waterfalls](media/swans.webp) |

## Controls

Click the scene to enable audio. For the highest visual fidelity, use a desktop browser with WebGPU and hardware acceleration. [WebGL 2 mode](https://lazyluigi.github.io/Rubcraft/?webgl) is also available.

| Explore and build | Input |
|---|---|
| Move, look, sprint | WASD or ZQSD, mouse, Shift |
| Fly, toggle fast flight, ascend or descend | F, V, Space or Ctrl |
| Break, place, choose a block | Left click, right click, 1–7 |
| Travel Journal, Wildlife Guide | J, B |
| Hide the HUD, show coordinates, return home | H, G, R |
| Sound, pause and colour settings | M, P |

In **FPV mode**, use **Space** to play or pause, **1–8** to jump to a chapter, **← / →** to seek five seconds, **B** for motion blur, **F** for fullscreen and **Esc** to return to the game.

## Run locally

Use Node.js 22 and npm. The dev server prints a local URL, normally `http://127.0.0.1:5173/`. Append `?fpv` for the guided tour or `?fpv&cruise=100` for the faster two-minute route.

```sh
git clone https://github.com/LazyLuigi/Rubcraft.git
cd Rubcraft
npm ci
npm run dev
```

| Command | Result |
|---|---|
| `npm test` | Tests for terrain, wildlife, camera motion, weather, rendering and audio |
| `npm run build` | A web build in `dist/` and two self-contained files, `Rubcraft.html` and `Rubcraft-FPV.html`, with music embedded |
| `npm run preview` | Local preview of the production web build |
| `node scripts/flight-profile.mjs` | Rebuilds the flight chart from the simulation |

The [Vite plugin](vite.config.js) skips unused simplification passes in Three.js r187. It checks the source pattern at build time. Review that check and the [meshlet tests](test/voxel-pipeline.test.js) before upgrading Three.js.

## Sound and credits

Rubcraft by [LazyLuigi](https://github.com/LazyLuigi). The [Web Audio engine](src/audio.js) synthesises wind, birdsong, water and precipitation. The game crossfades between *Endless Green Valleys* and *Endless Green Valleys 2*. The film uses the second track with a separate mix of weather, distant thunder and wind timed to the drone’s acceleration.

The screenshots come from the running WebGPU renderer with the interface hidden. The [Pages build](.github/workflows/pages.yml) retrieves the full film from [Releases](https://github.com/LazyLuigi/Rubcraft/releases/tag/film-v1) and checks its SHA-256 digest, keeping the MP4 out of Git history.

See the [third-party notices](public/THIRD_PARTY_NOTICES.txt) for Three.js and meshoptimizer. No separate reuse licence is provided for Rubcraft, its music or the film.
