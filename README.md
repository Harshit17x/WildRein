# Wildrein  /  Beyond the Saddle

**Phase 5 · The third bell · 15 December 2026**

First-person horseback racing and discovery for CrazyGames. *Your horse hears a trail you can’t see.*

[Ride offline](output/Wildrein-Phase-5.html) · [Watch the river crossing](review/P05/index.html) · [Phase 5 report](docs/reports/P05.md) · [Water, sound and accessibility research](docs/design/phase-5-bellwater.md)

![The lantern ford at sunset](review/P05/D.png)

[Phase 4 race](output/Wildrein-Phase-4.html) · [Meet the field and watch the sprint](review/P04/index.html) · [Phase 4 report](docs/reports/P04.md) · [Race research and plan](docs/design/phase-4-sprint.md)

![Six at the mill](review/P04/mill.png)

[Phase 3 ride](output/Wildrein-Phase-3.html) · [Compare the scenery and watch the ride](review/P03/index.html) · [Phase 3 report](docs/reports/P03.md) · [Art research and build plan](docs/design/phase-3-valley.md)

[Inspect Sienna](output/Wildrein-Mustang-Study.html) · [Phase 2 ride](output/Wildrein-Phase-2.html) · [Motion review](review/P02/playback.html) · [Phase 2 report](docs/reports/P02.md)

Open the downloaded HTML files in Chrome or Edge. GitHub’s file viewer displays source. In the study, drag to orbit, scroll to zoom and try **Gallop**, **Left/Right lead**, **Jump** and **¼ speed**. On the local site append `#study` to the entry URL.

[Open the 12-page illustrated field guide](output/pdf/Wildrein-Field-Guide.pdf) · [Read the implementation plan](docs/superpowers/plans/2026-12-13-wildrein.md) · [Phase 0 report](docs/reports/P00.md)

[Phase 1 ride](output/Wildrein-Phase-1.html) · [Phase 1 report](docs/reports/P01.md) · [Obstacle design and research](docs/design/phase-1-obstacles.md)

## Follow the third bell

Open `output/Wildrein-Phase-5.html` in Chrome or Edge with WebGL 2 enabled. The file is self-contained. Use landscape orientation for touch play. Sound starts with a rider input.

Press **N** or select **The third bell**. Ride toward Oak Bridge with **W** and brake with **S**. Within 12 m, slow to a walk and use **E** to sketch the first mark. Use **E** again to ride to Bellwater. Take the other three signs in any order. Follow the brass markers, the direction beside the destination and the horse’s ears. In Bellwater you can use **A / D** to turn while standing still.

At the river stable, mount Tidewalker and press **Q** facing the lanterns. Ride across when the stones rise. Ring the bell with **E**, raise the ford again with **Q** and ride home. **T** recovers to shore. Touch players can tap the gold prompts. The pause menu offers automatic sketching after a one-second stop, Comfort and an exit to free ride.

Progress lasts for the current ride session. The open mystery can recover to a safe location after a refresh if the browser permits session storage.

## Race the field

Press **G** or choose **Red Sail Sprint** at the start or mill. Hold **W** during the count. Follow the flags for 1.26 km and beat five riders to the orchard. Use **A / D** to pick a line, **Space** to jump and **E** to duck. Try to keep some sprint for the downs. You can ride around the edges of an obstacle at the cost of speed. For full steering control, pause and turn off **Follow course bends**.

At the finish you can rematch or return to free riding. The board shows the field when you cross the line. Personal best and XP last until the page closes or reloads.

## Ride to the mill

Listen at **Oak Bridge**. When Sienna turns her ear, drag left to find the bell in the arch. The caption also works on mute. Press X or tap to centre your view. The comparison page uses companion images and a recording in the same folder.

Ride across Oak Bridge, follow the trail to the windmill, ease off, turn left and come back. Watch for the **gold prompt**. Jump the rain pool and the striped rail, duck beneath the oak and the hanging canvas. Each direction offers four clean passes. Going wide is allowed. Miss the rail and you can back up or press **T** to reset the approach.

| Control | Action |
|---|---|
| W / ↑ and A D / ← → | Build speed and steer. Ease off to coast. Slow down for tighter turns. |
| S / ↓ | Brake. Release and press again when stopped to reverse. |
| Shift or F | Sprint once moving. Slow to canter or below to restore stamina. |
| Space | Jump. Time it when the prompt says **Jump now**. |
| E or Q | Duck. Tap for a short tuck or hold for longer. |
| Mouse drag / click / X | Look around, capture the mouse, center the view. |
| C / M | Switch head and body cameras, mute or unmute. |
| P or Esc | Pause, adjust graphics and field of view, toggle Comfort or speed zoom. |
| N | Start the third bell journey. E interacts with clues and Q raises the ford. |
| G | Enter the sprint from free ride. |
| T / R | Recover to the last gate or trail, restart the race or ride. |
| Touch | Left stick for direction and speed. Tap Jump or Duck, hold Sprint. Swipe to look, tap the scene to center. |

The skinned Mustang uses the same joints, hoof contacts and motion solver in the study and the ride. Free riding covers the opening 312 m of Emerald Valley. The sprint uses a separate course starting at the mill. Persistent progression and portal features belong to later phases.

## Build and test

Use the project folder. The tested toolchain uses Node 25.4.0, npm 11.12.1 and locally installed project dependencies. On Windows use `npm.cmd` if script execution is restricted. Install from the lockfile with `npm ci` on a clean checkout.

| Command | Purpose |
|---|---|
| `npm run dev` | Serve sources locally. |
| `npm run typecheck` and `npm test` | Check types and deterministic logic. |
| `npm run build` | Write a relative-path site to `dist/` and `output/Wildrein-Phase-5.html`. Earlier checkpoints stay intact. |
| `npm run bake:valley` | Regenerate landscape data and textures from the valley sources using local Chrome. Run before building if the sources change. |
| `npm run budget` | Verify package contents and byte limits after the build. |
| `node tools/river/loop.mjs balanced` | Ride the mystery from start to return. Repeat with `safe` for muted Comfort and `film` to record the crossing. |
| `node tools/world/residency.mjs --river` | Inspect repeated Bellwater entries and return to the opening trail. |
| `node tools/river/views.mjs` | Capture progress at fixed camera locations. |
| `node tools/check-video.mjs --river` and `node tools/river/gallery.mjs` | Check the clip, sound and offline gallery. |
| `node tools/race/indices.mjs` | Regenerate the two reduced horse meshes from the Mustang after geometry changes. |
| `node tools/race/lines.mjs` | Compare five player strategies across 50 field seeds. |
| `node tools/race/retry.mjs` and `node tools/world/residency.mjs --sprint` | Interrupt the rider download, retry, then measure repeated course entries and exits. |
| `node tools/race/portraits.mjs` and `node tools/race/views.mjs` | Inspect five riders, the pack on both presets and the route from the saddle. |
| `node tools/race/run.mjs balanced` | Time a full race. Repeat with `safe` for the loss, `tail` for the slowest rival seed or `film` to record. |
| `node tools/check-video.mjs --sprint` and `node tools/race/gallery.mjs` | Check playback, audio and the offline review page. |
| `node tools/world/views.mjs` and `node tools/world/inspect.mjs` | Capture both presets, compare terrain seams and test the bell with real input. |
| `npm run preview` | Serve the production build locally. |
| `npm run test:e2e` | Run Playwright against the build. Requires local Chrome or set `BROWSER_CHANNEL=msedge` for Edge. |
| `node tools/windows.mjs` | Sweep action timing at three speeds, on both legs of the route. |
| `node tools/replay.mjs` | Drive six complete trips with the renderer disabled. |
| `node tools/trace.mjs` | Capture an out-and-back using normal controls in headless Chrome. |
| `python tools/art/export.py --blend` | Rebuild the authored horse, raw and compressed GLB and Blender file. Requires NumPy and Blender. See the report before overwriting local art. |
| `node tools/art/verify.mjs` | Check the GLB, skeletons, sockets, loop closure and skinned hoof contacts. |
| `node tools/art/sheet.mjs` and `node tools/art/side.mjs` | Capture six views, side poses and the slow tracking shot. |
| `node tools/trace.mjs --profile` and `node tools/trace.mjs --safe` | Time two full rides without mid-ride screenshots. |
| `node tools/trace.mjs --balanced --soak` | Record five minutes of uninterrupted browser play. |
| `node tools/trace.mjs --video` and `node tools/check-video.mjs` | Record and check the WebGL canvas and game sound. |
| `node tools/art/contacts.mjs --valley` | Audit audio scheduling against hoof landings in the Phase 3 recording. |
| `node tools/world/gallery.mjs` | Check the offline comparison controls, images, recording and links. |
| `node tools/load.mjs` | Run two sets of five cold boots under network emulation. |

River evidence is in `review/P05/`. Sprint evidence is in `review/P04/`. Phase 3 evidence is in `review/P03/`. The horse authoring scripts write to the original Phase 2 evidence directory. The race, trace and load tools use a local `?review` query to read diagnostics. Keep this review package separate from any future portal release.

## Where to start

| Question | Document |
|---|---|
| How do the opening ride, the races and the bell mystery meet? | [Design, course layout and progression](docs/design/emerald-valley.md) |
| How will a horse feel alive at low frame rates? | [Motion, art direction and rendering budgets](docs/design/rendering-and-motion.md) |
| Why Three.js, and what can this workspace support? | [Decision record](docs/research/decision-record.md) and [193-entry local skill inventory](docs/research/local-skills.csv) |
| What does CrazyGames require before monetization? | [Launch, metrics, ads and recovery](docs/research/crazygames.md) |
| How will I know a phase works? | [Phase gates](docs/superpowers/plans/2026-12-13-wildrein.md) and [report template](docs/reports/template.md) |
| Where is the map data? | [Survey coordinates](docs/design/valley-anchors.csv) and [trail sequences](docs/design/trails.csv) |

Phase 5 is ready for review. Phase 6 remains on hold. The Git tags `phase-1`, `phase-2`, `phase-3`, `phase-4` and `phase-5` identify the playable checkpoints.
