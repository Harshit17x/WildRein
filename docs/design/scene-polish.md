# 3D polish for the development build

## Review sequence

1. Inspect the previous build at fixed camera marks. Rebuild the cottage and hamlet roof sections, mill, bridge joinery, arch, stable and course furniture with matching dimensions. Check the beginning and end of each loop, including the hill edges. Preserve obstacle timing and the race line.
2. Review horse and rider profiles at takeoff, apex, landing, rear and full gallop. Keep the four foot targets on the existing stride clock. Smooth the rider's release into and out of the saddle and check reins, stirrups and facial detail. Keep the first-person camera transforms intact.
3. Check moving lights, shadow stability, attachment points, cloth and vegetation. Inspect both camera modes in motion, test the routes and measure draw calls and file size before publishing a separate development copy. Keep the Basic Launch files frozen.

## References and decisions

- [Montana State University on locomotion](https://animalrangeextension.montana.edu/equine/locomotion.html) and the [UNH gait diagrams](https://extension.unh.edu/sites/default/files/migrated_unmanaged_files/Resource007901_Rep11551.pdf#page=32) inform the distinction between diagonal trot, asymmetric canter and separate gallop beats.
- The [horse and rider biomechanics review](https://pmc.ncbi.nlm.nih.gov/articles/PMC10741103/) and [head and trunk coordination study](https://pmc.ncbi.nlm.nih.gov/articles/PMC5277006/) support treating the seat, upper body and gaze separately.
- [Three.js geometry merging](https://threejs.org/manual/pages/optimize-lots-of-objects.html) informs grouping static details by material. [Three.js skinning bounds](https://threejs.org/docs/pages/SkinnedMesh.html) inform animation checks. [Microsoft's shadow mapping guidance](https://learn.microsoft.com/en-us/windows/desktop/DxTechArts/cascaded-shadow-maps) describes following a moving subject in light-space texel increments.

## What changed

[Compare 12 views](../../review/Polish/index.html) or [watch a live race start](../../review/Polish/ride.mp4). The video uses the game canvas and audio with scripted inputs. It includes a rear, an overtake and a rail clearance.

- The cottages and hamlet use a shared gable and roof assembly. The mill has curved canvas and a rebuilt railing. The bell arches and abbey use wedge stones with a recessed backing. Stable trusses, gate hardware, lantern mounts, barrel staves and rail end posts now meet their supporting geometry.
- Both closed race courses join at the same position, normal and color. The first review revealed strips of water climbing the Willow hillside. The new channel follows the road grade, stays level across its width and keeps foliage out of the stream. The timing and width of the fast line are unchanged.
- The original Mustang skeleton drives the boots, reins and saddle. Two-link arm positioning keeps the gloves connected while the rider folds progressively into a jump. The head follows nearby competitors with damping. The horse has additional ear, tail, breathing and idle movement. Ground height blends out at takeoff and back in before landing.
- Light beams use instancing. The sun follows the player in whole shadow texels. Rival horses switch detail at slightly different approach and departure distances so small changes in separation do not flicker between models.

## Verification

| Check | Result |
| --- | --- |
| TypeScript, production development build, asset budget | Passed. Offline HTML 3,575,202 bytes, up 13,399 bytes from Chase. Vite still warns about a JS chunk over 700 kB. |
| [Unit tests](../../review/Polish/unit.txt) | 109 passed. Includes 1,440 rider poses on the real Mustang skeleton, geometry checks and shadow projection. |
| [Chrome](../../review/Polish/regression.txt) and [Edge](../../review/Polish/msedge.txt) | 44 browser tests passed in Chrome. Six targeted camera and Mustang tests passed again in Edge. |
| [Camera comparison](../../review/Polish/parity.txt) | 14,400 frames matched the original first-person camera transforms and projection exactly. |
| [Scene review](../../review/Polish/views.json) | 22 offline WebGL views, fixed camera marks, no captured console errors. Checked loop seams, pinned cloth weights and the ford cross section. |
| Basic Launch | Phase 9 files unchanged. ZIP SHA-256 `C9C8D942AF8AA5A92D005B2C03F2587E458A67E39563AABF905EFEE871A5FF87`. |

### Local rendering sample

[Chrome, Balanced, 1280 × 720](../../review/Polish/chrome.json), 60 samples per view after 30 warm-up frames. The race is held at the same tick to compare the rendering workload. The comparison uses the [previous Chase measurements](../../review/Chase/chrome.json).

| View | Draw calls, previous → current | Current triangles | Median / p95 frame interval |
| --- | ---: | ---: | ---: |
| Valley first person | 95 → 85 | 350,274 | 16.7 / 16.9 ms |
| Valley chase | 90 → 80 | 363,062 | 16.7 / 17.0 ms |
| Race first person | 59 → 56 | 378,260 | 16.7 / 16.8 ms |
| Race chase | 49 → 48 | 325,550 | 16.7 / 16.8 ms |
| Bellwater chase | 27 → 27 | 272,474 | 16.7 / 16.8 ms |

The extra detail increases triangle counts. Geometry, texture and shader program counts stayed stable across 15 more camera switches after warm-up. These samples cover one local machine. Physical phones and CrazyGames portal performance remain unverified.

### Repeat the checks

Run `npm run typecheck`, `npm run build`, `npm run budget`, `npm test` and `npm run test:e2e`. Use `node tools/polish-review.mjs` for scene checks, `node tools/chase-review.mjs` for rendering samples and `node tools/chase-parity.mjs` for the camera comparison. The optional `--before` argument to the scene review reads the archived Chase build and writes reference captures under `.cache/before/`. The comparison page uses a frozen subset of those captures.
