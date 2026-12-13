# Wildrein  /  Engineering and market decisions

**13 December 2026 · Phase 0 · Planning evidence only**

The project brief is the request to make an original, visually ambitious, efficient 3D browser game for CrazyGames with a path to monetization. The source is the 31-page *Wildrein game concept* in Downloads, SHA-256 `A1683B6074AC28B816FF7B93F6B563EF9F8F118E6EB7E1F01077DAADD7F88182`. I reviewed the text and a page contact sheet. The conversation printed inside it is design input. It does not authorize a release, a purchase or a particular technology.

## Decision 01   Use Three.js on WebGL 2

Start with a single vanilla TypeScript application. Proposed reproducible baseline is `three@0.187.0` and `vite@8.4.2`, taken from locally inspected versions. At P1 resolve compatible TypeScript, Three types and Playwright test versions, typecheck against the actual runtime, pin exact direct versions and commit a lockfile if the project is versioned. No package manager operation was required for this decision.

| Criterion | Three.js | Babylon.js | Wildrein decision |
|---|---|---|---|
| CrazyGames | Wrap the HTML5 SDK | Same HTML5 SDK | Tie. Launch eligibility and revenue are independent of this choice. |
| Horses | [AnimationAction blending](https://threejs.org/docs/pages/AnimationAction.html) with explicit per-mount pose control | [Animation groups](https://doc.babylonjs.com/features/featuresDeepDive/animation/groupAnimations) group targeted animation tracks | Both still need an equine rig, foot contacts, camera stabilization and authoring. |
| Meadows | [InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html) for repetitions and [BatchedMesh](https://threejs.org/docs/pages/BatchedMesh.html) for heterogeneous geometry sharing materials | [Thin instances](https://doc.babylonjs.com/features/featuresDeepDive/mesh/copies/thinInstances) favor static groups with shared visibility | Cell subdivision is useful on either. The game needs authored sightlines, no general-purpose editor. |
| Delivery | [glTF loader](https://threejs.org/docs/pages/GLTFLoader.html) accepts Meshopt and KTX2 integrations | [ES modules](https://doc.babylonjs.com/setup/frameworkPackages/es6Support/) allow selective bundling, with loader registration to verify | Compare shipped bytes and startup on an actual build. No claim that one is inherently smaller. |
| Workflow | Two local projects with similar bundling, budget tests, platform and rendering patterns | Integrated [scene optimization tools](https://doc.babylonjs.com/features/featuresDeepDive/scene/optimize_your_scene/) and engine conventions | Local evidence, smaller integration change and explicit control of custom effects favor Three here. |

**Why this renderer.** [WebGLRenderer](https://threejs.org/docs/pages/WebGLRenderer.html) gives us WebGL 2, async shader preparation and renderer statistics on one tested path. [WebGPURenderer](https://threejs.org/docs/pages/WebGPURenderer.html) has a WebGL 2 fallback. Fallback availability alone says nothing about parity of features, shaders, or frame pacing. Do not maintain two renderers at launch. No WebGPU-only dependency for collision, clues, or foliage. Preserve geometry, material parameters and render-independent simulation so experiments stay possible.

**Reasons to reopen.** First diagnose a failed animation pipeline using the same exported skeleton and a minimal viewer. Only run a Babylon comparison if a reproducible engine issue survives correction of the asset and renderer configuration. Compare the same clip, light, resolution, codec set, 5 riders and representative foliage on the same device. Require correct contacts, no regression in first-load targets and a solved blocking issue before switching. Explore WebGPU after launch for a demonstrated bottleneck using paired captures, cold-load bytes, p95 frame time and recovery on WebGL 2. A different API cannot repair a bad gait or poor composition.

## Decision 02   Sell the relationship, prove it in the first ride

The official listings for [Wild Horse Simulator Racing Games](https://www.crazygames.com/game/wild-horse-simulator-racing-games), [Horse Simulator 3D](https://www.crazygames.com/game/horse-family-animal-simulator-3d) and [Horse Racing Derby Quest](https://www.crazygames.com/game/horse-racing-derby-quest) already describe racing, exploration, improving a horse or competing against jockeys. These are listing observations, with no access to competitors' revenue, retention or source. A feature count gives little reason to click.

Our testable pitch is **“Your horse hears a trail you can’t see.”** Show ears reacting to an off-axis bell, a choice to race past it and a later crossing on a new mount. In a blind test, ask players what the horse noticed and where they would ride next. If fewer than four of six can answer without a map after the first encounter, change timing, contrast or staging before adding lore.

A public search found [WildRein AI in gaming audio](https://wildrein.ai/gaming/). Keep **Wildrein** for the workspace. Review storefront distinctiveness, title availability and relevant rights before investing in final branding. This is an existing use, not a trademark determination. Working alternative for a naming test is *Bellwater Riders*. It is also unvetted.

## Decision 03   Synchronize hoof, sound and pose

- [University of Georgia Extension](https://fieldreport.caes.uga.edu/publications/B1401/evaluating-common-equine-performance-classes/) explains the four separate walking beats, paired diagonal trot and three-beat canter. The [USDF gait article](https://www.usdf.org/EduDocs/The-Horse/WeGotRhythm_2004_Jan.pdf) describes the leading and trailing limbs. Mirror canter leads and validate on a side view. Camera movement alone cannot communicate a gait.
- [Witte, Hirst and Wilson](https://pubmed.ncbi.nlm.nih.gov/17050854/) recorded nine Thoroughbreds at 9–17 m/s. Their mean forelimb stance plus protraction durations imply about 495 ms and 419 ms per stride at the two ends. Use that range as a plausibility check for the gallop. The in-game Mustang, jump arc, stamina and rhythm bonus are artistic tuning, without a claim to model an actual breed.
- [Microsoft XAG 117](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/117) supports adjustable camera movement and field of view. Keep world horizon independent of the skull. Test the complete game with zero camera bob, no speed zoom, no sound and a stationary HUD.
- [Glenn Fiedler’s fixed-step discussion](https://gafferongames.com/post/fix_your_timestep/) motivates the fixed simulation and interpolation split. Test tick-based commands across refresh rates. Do not promise cross-browser bit-exact floating point.
- [Sucker Punch’s environment discussion](https://blog.playstation.com/2020/07/09/crafting-the-world-of-tsushima/) illustrates coherence across moving vegetation, fabric and particles. Borrow the principle of a common wind field. In Wildrein the horse supplies direction and weather supplies atmosphere. No borrowed game art.
- [MDN’s WebGL guidance](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices) informs batching, texture residency and backbuffer scaling. Resident allocations, decoded CPU buffers and transfers get separate budgets. Confirm input lock failure behavior with the [Pointer Lock API](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_Lock_API).

## Local development audit

Inspected in place on Windows. Scope was project manifests, directory structures, relevant source patterns, binaries and skill metadata. I did not run unrelated games, inspect credentials, traverse build caches in depth, or assume any remote tool session was live.

| Observation | Consequence |
|---|---|
| `GamEX` and the initially empty `Wildrein` were outside a Git worktree. Siblings have their own repositories. | Wildrein owns its manifests, art, evidence and future dependencies. No parent Git changes or shared runtime imports. Set up local checkpoints in P1 if desired. |
| Intel Core i5-13420H, 12 logical processors, about 15.7 GiB RAM, about 64.6 GiB free on C at inspection. Display driver entries include Intel UHD Graphics and spacedesk. | Treat integrated graphics as an early test case. Confirm the active browser adapter during profiling. Driver registration is not proof of acceleration, VRAM size, or 4 GB Chromebook performance. |
| Node 25.4.0, npm 11.12.1, Git 2.53.0.windows.2, Python 3.14.7. Chrome and Edge installed. | Vite's local engines field accepts this Node version. Test a production build before relying on it. Use a project-specific supported Node release for CI and record the exact runner. |
| Blender 5.3.0 responded to `--version` at `C:\Program Files\Blender Foundation\Blender 5.3\blender.exe`. The Blender MCP executable exists and local config names port 9876. | Use explicit-path, factory-startup, headless exports with isolated source and destination files. No need to connect to a live art session. Actual glTF export still needs a smoke test. |
| No `ffmpeg`, `toktx`, `gltfpack`, `tsc`, `playwright` or `magick` command resolved on the shell PATH. System Python did not expose Playwright. Poppler and bundled ReportLab available for planning. | Add only necessary project-local packages when implementing. Check texture encoder and promo encoder availability separately. No global skill or configuration writes. |
| `Slop-drift` has Three 0.186.1, Vite 8.3.5 and gltfpack 1.3.0 installed. Its Vite config uses relative base paths, SDK injection and a Basic/Full distinction. Its tests separate camera, ghost and launch. | Study the build boundary. Start with ads off even if flags are missing. Vehicle steering, scenery, analytics and its save IDs stay with that project. |
| `narcotics-virtual-museum` has Three 0.187.0, Vite 8.4.2 and three-mesh-bvh 0.10.1. Its tools check GLB budgets and account for decoded texture sizes. `core/quality.js` separates tiers from scale. | Reuse these engineering ideas with new budgets. Its installed Three contains the Meshopt decoder, Basis transcoder, KTX2 loader, SkeletonUtils, BatchedMesh and WebGLRenderer.compileAsync. Verify again inside Wildrein. |
| Root notes, a vehicle blend file, archival promo and settings material, IDE configs and a skill lock exist. No horse-named project asset surfaced in the filename scan excluding build and dependency trees. | No inherited game, license, production horse or animation set assumed. The [Quaternius horse listing](https://poly.pizza/m/qvTrSG9pZF) lists CC0 and animation. It is an optional scale proxy. Inspect the actual clips and archive its provenance before use. |

### Local skill coverage

[Full 193-row inventory](local-skills.csv) records names, routing decisions, support-file counts and SHA-256 signatures. The canonical tree held 830 files including 595 Markdown files. The 193 entry documents matched the local Codex junction and the Kiro, OmniRush and OpenCode copies. `skills-lock.json` accounts for 77 entries. It is insufficient as a complete inventory. These counts cover presence and entry-file equality, not validation of all playbook claims.

| Use | Practical boundary |
|---|---|
| Router, planning, orchestrator, art direction and Three best practices | Consulted for structure and failure modes. Local catalog descriptions mix versions. No phase depends on a playbook being installed. |
| Asset review | `threejs-model-inspect/scripts/inspect.mjs` and `render.mjs` can inform GLB statistics and multi-view review. Force local dependencies. Review rig after import and again after compression. |
| Runtime and capture | `threejs-scene-doctor/scripts/doctor.mjs`, the upgrade linter and `webapp-testing/scripts/with_server.py` are optional. Audit automation dependencies before use. No profiler verdict substitutes for a physical-device frame trace. |
| Environmental art | Study the 26 WebGPU entries selectively for wind or atmospheric principles. Their node-material code and the Godot foliage shaders cannot simply be attached to this WebGL renderer. The art guide's `palette_report.py` and `uv_density.py` were absent from this tree. Use measured captures and Blender UV checks. |
| External tools | Blender, HyperFrames, browser control, image generation and design services are exposed in this session. Promo work waits for real footage. No uploads, account links, remote build services, or paid assets are needed for planning. |

The production constraint is likely to be the quality of a moving horse at arm’s length. That is why the first two phases prioritize gait and the horse asset before multiplying environments.
