# Wildrein  /  Beyond the Saddle

**Phase 2 · Sienna on the Mill Trail · 14 December 2026**

First-person horseback racing and discovery for CrazyGames. *Your horse hears a trail you can’t see.*

[Ride offline](output/Wildrein-Phase-2.html) · [Inspect Sienna](output/Wildrein-Mustang-Study.html) · [Motion review](review/P02/playback.html) · [Phase 2 report](docs/reports/P02.md) · [Research and build plan](docs/design/phase-2-mustang.md)

![Sienna in the interactive study](review/P02/study.png)

Open the downloaded HTML files in Chrome or Edge. GitHub’s file viewer displays source. In the study, drag to orbit, scroll to zoom and try **Gallop**, **Left/Right lead**, **Jump** and **¼ speed**. On the local site append `#study` to the entry URL.

[Open the 12-page illustrated field guide](output/pdf/Wildrein-Field-Guide.pdf) · [Read the implementation plan](docs/superpowers/plans/2026-12-13-wildrein.md) · [Phase 0 report](docs/reports/P00.md)

[Previous ride](output/Wildrein-Phase-1.html) · [Phase 1 report](docs/reports/P01.md) · [Obstacle design and research](docs/design/phase-1-obstacles.md)

## Ride to the mill

Open `output/Wildrein-Phase-2.html` in Chrome or Edge with WebGL 2 enabled. The file is self-contained. Use landscape orientation for touch play. Sound starts with a rider input.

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
| T / R | Return to the trail, restart the full ride. |
| Touch | Left stick for direction and speed. Tap Jump or Duck, hold Sprint. Swipe to look, tap the scene to center. |

The skinned Mustang uses the same joints, hoof contacts and motion solver in the study and the ride. The valley and synthesized sound are provisional. Scores last one ride. Production landscapes, other riders, career, accounts and portal features belong to later phases.

## Build and test

Use the project folder. The tested toolchain uses Node 25.4.0, npm 11.12.1 and locally installed project dependencies. On Windows use `npm.cmd` if script execution is restricted. Install from the lockfile with `npm ci` on a clean checkout.

| Command | Purpose |
|---|---|
| `npm run dev` | Serve sources locally. |
| `npm run typecheck` and `npm test` | Check types and deterministic logic. |
| `npm run build` | Write a relative-path site to `dist/` and both self-contained HTML files to `output/`. |
| `npm run preview` | Serve the production build locally. |
| `npm run test:e2e` | Run Playwright against the build. Requires local Chrome or set `BROWSER_CHANNEL=msedge` for Edge. |
| `node tools/windows.mjs` | Sweep action timing at three speeds, on both legs of the route. |
| `node tools/replay.mjs` | Drive six complete trips with the renderer disabled. |
| `node tools/trace.mjs` | Capture an out-and-back using normal controls in headless Chrome. |
| `python tools/art/export.py --blend` | Rebuild the authored horse, raw and compressed GLB and Blender file. Requires NumPy and Blender. See the report before overwriting local art. |
| `node tools/art/verify.mjs` | Check the GLB, skeletons, sockets, loop closure and skinned hoof contacts. |
| `node tools/art/sheet.mjs` and `node tools/art/side.mjs` | Capture six views, side poses and the slow tracking shot. |
| `node tools/trace.mjs --profile` and `node tools/trace.mjs --safe` | Time two full rides without mid-ride screenshots. |
| `node tools/trace.mjs --soak` | Record five minutes of uninterrupted browser play. |
| `node tools/trace.mjs --video` and `node tools/check-video.mjs` | Record and check the WebGL canvas and game sound. |
| `node tools/art/contacts.mjs` and `node tools/art/playback.mjs` | After video capture, audit audio scheduling against hoof landings and replay at normal and quarter speed. |
| `node tools/art/review.mjs` | Check the offline review page, both recordings, build hashes and links to the playable files. |
| `node tools/load.mjs` | Run two sets of five cold boots under network emulation. |

Phase 2 test evidence is in `review/P02/`. The trace and load tools use a local `?review` query to read diagnostics. Keep this review package separate from any future portal release.

## Where to start

| Question | Document |
|---|---|
| How do the opening ride, the races and the bell mystery meet? | [Design, course layout and progression](docs/design/emerald-valley.md) |
| How will a horse feel alive at low frame rates? | [Motion, art direction and rendering budgets](docs/design/rendering-and-motion.md) |
| Why Three.js, and what can this workspace support? | [Decision record](docs/research/decision-record.md) and [193-entry local skill inventory](docs/research/local-skills.csv) |
| What does CrazyGames require before monetization? | [Launch, metrics, ads and recovery](docs/research/crazygames.md) |
| How will I know a phase works? | [Phase gates](docs/superpowers/plans/2026-12-13-wildrein.md) and [report template](docs/reports/template.md) |
| Where is the map data? | [Survey coordinates](docs/design/valley-anchors.csv) and [trail sequences](docs/design/trails.csv) |

Phase 2 is ready for review. Phase 3 remains on hold. The Git tags `phase-1` and `phase-2` identify the two playable checkpoints.
