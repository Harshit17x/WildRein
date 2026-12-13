# Rendering and motion  /  Art direction and technical specification

All figures are proposed values to test. They are not benchmark results. [Design and plates](emerald-valley.md) · [Evidence behind the approach](../research/decision-record.md) · [Portal constraints](../research/crazygames.md)

## What to preserve when the budget breaks

1. Stable sightline over two independent ears. A readable road edge and the next obstacle.
2. A horse with convincing weight, breathing, tack, stride and appropriate sound.
3. An unmistakable windmill, oak and bell arch against separated depth layers.
4. Aligned wind, colored shadows and a restrained glint on touched surfaces.
5. Foreground density, secondary reflections, pollen and other optional detail.

### Art bible

**Look.** Painted realism. Quiet planes broken by a few sharp edges. Trees have broad crown clusters and a broken fringe. Cut stone has a broad bevel with one chipped face. Wood grain follows load-bearing members. The route arcs repeat the curve of the neck, while a rider's objective always interrupts that curve with a recognizable vertical silhouette.

| Role | Morning | Bellwater | Check |
|---|---|---|---|
| Shadow anchor | Bark `#302A23` | Ink `#232941` | Ears read over both road and water. Avoid crushed tack. |
| Main midtone | Moss `#758447` | Slate `#556786` | Group foliage into broad masses, desaturating in the distance. |
| Road / reflected sky | Oat `#D9AD72` | Apricot `#F4B58B` | The next 35 m remain legible in greyscale. |
| Light landmark | Plaster `#F0DDB2` | Pearl `#D9DFEB` | Mill and arch have a simple outline at thumbnail size. |
| Wayfinding | Madder `#AE3928` | Madder `#AE3928` | Swallowtail pairs mean race. One cutout bell means listen. |
| Power | Small brass `#B28C4D` | Foam `#8CDAC5` | Broken concentric rings and exposed stone indicate a valid ford, even without hue. |

These swatches are chosen art direction, not measured screen averages. Give roughly 60% of the picture to low-contrast land and sky, 30% to structural forms and 10% or less to accents. Set the hero horse at 1,024–2,048 source texels/m, near props at 512, buildings at 256 and far ridges in a shared atlas. Check at riding resolution and halve maps whose detail cannot survive motion. Keep dielectric roughness broad on cloth (0.7–0.9), dry earth (0.8–1) and hide (0.42–0.68). Use worn leather highlights sparingly. Metallic response belongs on brass hardware. Use sRGB for painted color and emissive maps, linear data for normal, AO, roughness and masks. Work in linear light with one output transform, start with AgX and compare neutral output using fixed exposure. Never tone-map the HTML HUD.

**Four repeatable frames** use reference seed 1703, 16:9, fixed time, clean HUD and the same exposure within each preset.

| ID | Camera and reference | Reject if |
|---|---|---|
| A · Morning | Stable rise, over the ears to bridge and mill. Aim ear tips at 62–75% of viewport height from top in neutral ride. | Any ear blocks the next takeoff cue, the mill merges into cloud or the path depends on a HUD arrow. |
| B · Compression | Enter the oak shadow at full gallop with a rival to the side. | Grass sparkles, canopy pops, horse floats, rail clips a glove or contact is silent. |
| C · Passing | Six mounts in sun at the mill bend. Review front and rear. | Rivals share identical gait phase, shadows detach, overlap obscures the turn, or five mounts break budget. |
| D · Return | From the reed bank, then mid-ford looking at the arch at dusk. | Crossing depends on screen-space reflection, sign color or stereo audio. Reject magic that conceals the next footing. |

For each, save full color, greyscale and small 320 px previews. Also view motion at real speed and quarter speed. Overlay silhouettes on the blockout in review, not over a player. Both concept paintings are mood studies. The first painting’s ears are relatively high. The second painting’s distant mill may sit behind the rider on the actual map. Resolve in favor of visibility and geography. Use real engine captures for acceptance.

## One clock for the whole animal

Run a fixed **60 Hz** simulation, with one interpolated presentation loop. Meter units, Y up, local forward −Z. Clamp long gaps, allow at most five catch-up steps, log dropped time and clear accumulators on pause. Flag a compromised timed run for retry if significant time is discarded. Never advance a hidden race. One seeded source per subsystem keeps a new flower from changing an opponent's route.

| State | Target speed | Contact design | Presentation cue |
|---|---:|---|---|
| Rest / back | 0 / −1.2 m/s | Breathing and weight shift, deliberate back steps | Near ear follows the environment independently. |
| Walk | 1.94 m/s | LH, LF, RH, RF | Slow alternating neck and leather pressure. |
| Trot | 4.17 m/s | LH+RF, RH+LF | Two accents, shorter head travel, no doubled sound. |
| Canter, right lead | 7.78 m/s | LH, RH+LF, RF, suspension | Gentle gather and release. Mirror for left lead. |
| Gallop | 12.5 m/s | LH, RH, LF, RF, suspension for right lead | Separated middle contacts, head reaches and recovers. |
| Sprint | 18.06 m/s | Faster, longer gallop within animation limits | Braid pulls back, breath and air rise. No separate fake fifth gait. |

LH/RH are left/right hind, LF/RF left/right fore. Record hoof-contact phases from clips rather than dividing a gallop into equal quarters. Track an unwrapped stride counter. Emit crossings over the entire previous-to-current phase interval, including wrap. On lead change or crossfade align the nearest matching contact, preserve phase and appoint exactly one event source. Advance by realized ground distance and calibrated stride length. Avoid moonwalking against a wall. Author a speed-to-stride table per gait. Keep skeletal actions in place and prevent root motion from moving physics a second time.

**First tuning pass**

- Use acceleration and braking envelopes with hysteresis around gait changes. Start at +3.2 m/s², brake 5.5 m/s² and coast 1.6 m/s² on dirt. Bound turning with a low-speed cap of 85°/s and lateral acceleration of 8 m/s². Start the gallop turning radius near 19.5 m and the sprint radius near 40.8 m. Make the animal step through a tight turn, never pivot like a turret.
- A swept torso capsule and hoof support samples query the same surface records as the level builder. The bridge is a separate tagged deck above water. Prefer reachable support under current feet, honor clearance and prevent tunneling at 18.06 m/s. Break a fast sweep into segments at hard edges. Resolve side contact by sliding with speed loss. Return to the last good ground if stuck. Keep safety rails visible.
- Start with a 0.45 m learning obstacle, 120 ms jump buffer and a 4.5 m/s vertical takeoff under 11 m/s² effective gravity. On flat ground expect about 0.92 m apex, 0.82 s flight and 10.2 m travel at gallop. Preserve horizontal momentum. Test before/over/after the rail and on slopes. No grounded beat in flight. Land with fore then hind acknowledgments, no replayed missed sounds. A miss slows the rider and leaves a wide bailout.
- Stamina is 0–100. Sprint drains 12/s, canter or lower recovers 8/s after a one-second delay. Normal gallop holds steady. Exit exhaustion at 25. A fresh press within ±80 ms of the lead fore contact may refund 0.8 units once per stride. Validate using input timestamps mapped to simulation ticks and disallow repeated keydown events. An assist may apply the same capped benefit automatically. Tune explicitly against a hold-only lap.
- Default headcam around 2.35 m, bodycam 2.12 m, 62° vertical FOV adjustable 50–80°. Place by measured withers, seat and eye sockets after the proxy. Aim for ≤25 mm of added vertical bob, ≤0.5° added pitch, no roll, optional +3° speed FOV. Comfort disables all added motion, automatic yaw, landing kick, blur and speed FOV. Terrain still changes eye height. Use a critically damped seat follow, a level horizon, independent look and near-plane tests against mane and arms. Cinematic mode is an opt-in capture preset after comfort passes.

## Horse asset and audio pipeline

**Order of production.** Start from proportions and contact sheets. Block out an original mustang in Blender at one metre per metre, with a distinct muzzle, cheek, poll, throatlatch, shoulder, fetlock and separate hoof. Check side, front and rider-eye silhouette before UV work. Weight the shoulder girdle, spine, neck chain, jaw, ears, pasterns and tail. Review transitions at the knee, hock and fetlock. Apply transforms on export copies. Keep a single reference skeleton, named bit, saddle, stirrup, hand and eye sockets, an in-place motion set and matching contact metadata.

- Author idle, walk, trot, both leads of canter and gallop, brake, reverse, gather, flight and landing. Inspect loop closure, diagonal contacts, lead changes, foot sliding on level ground and bent-leg silhouettes. Rest components follow breathing, not periodic full-body scaling.
- Hero view reuses the animated base skeleton with a high-detail crest and bridle, gloved hands and sleeve cuffs kept below the horizon. Fit a shadow-only rider and body if the near camera hides geometry. Match world and hero sockets. Avoid double shadows and walls visible through a foreground layer. Simulate two short constrained rein curves from each hand to the corresponding bit, driven by steering tension. Limit secondary mane motion to clumps, ear deflections to the anatomical pivot and rein interpolation to prevent snapping.
- Target hero foreground ≤36k triangles including arms and tack. Each near rival with rider ≤22k, medium ≤8k and far ≤2k. Far animation can sample at 15 Hz with pose blending while simulation remains 60 Hz. Start with individual skeletons sharing meshes, textures and materials. Check the imported skin clone is independent. Do not introduce crowd shaders for five riders without profiles.
- Keep editable Blender and audio sources outside the shipping tree. Export GLB, verify scale, sockets, bounding boxes and clip names, then compare Meshopt and KTX2 output to uncompressed references. Favor high quality for mane cutouts and normals. Measure decode time and fallback memory. A tiny asset may be cheaper without a separate decoder. Archive license, author, URL, acquisition date, version, alterations and attribution for every externally sourced item.
- Each hoof event contains surface and speed. Pick a seeded dry impact, softer ground layer, and tiny tack response, de-correlated by hoof. Bridge wood changes the first foot that actually crosses. Duck the wind for the bell. Pan rivals and river separately. Cap overlapping distant hoof voices. Use a rolling sound test on dirt, grass, timber, mud, stone and shallow water. No instruction depends on hearing a beat. Full mute and no audio device must still permit completion.

## Three.js rendering plan

| System | Baseline execution | Higher tier if measured headroom exists |
|---|---|---|
| Ground | Height field with shared border samples, trail spline distance, baked curvature/AO and packed material weights. Keep road camber in the height data. Precompute a coarse whole-valley collision and path graph. | Near detail normals, damp ruts, scattered pebbles and slope-aware exposed earth. |
| Distance | Horizon shell, hand-painted sky gradient, sun disk, two cloud layers and height-dependent aerial perspective. Fog hides LOD turnover. | Low-frequency cloud-shadow lookup shared across terrain and foliage. No mandatory raymarch. |
| Foliage | Seeded cluster placement from shade, moisture and track exclusion masks. Cell-sized instanced clumps near, broad tinted ground and tree clumps far. | Root-pinned vertex sway, coherent gust texture and a short bounded list of rider displacement impulses. Cull transparent quad area, preserve cutout coverage in mips. |
| Light | Warm directional key, cool sky fill, baked occlusion and contact shadows. Morning and dusk presets with matched sky, fog and ambient tint. Stable uses a separate light bake. | One texel-snapped, tight directional shadow window near the horse, with caster list and wind-matched depth shader. No second sun, baked directional shadow mismatch or all-tree shadow pass. |
| Water | World-space normal scroll, view-dependent sky color, bank depth mask, foam and localized expanding rings. Stones and collision driven by the crossing state. | Optional clipped reflection pass for the ford only, half resolution or lower, reduced update rate, no recursive water or grass. A baked skyline remains when it is disabled. |
| Finish | Mipmapped trail, capped anisotropy, one tone/output conversion, DOM HUD outside the low-resolution buffer. No forced blur, grain or chromatic aberration. | Compare a single combined grading/AA pass against renderer antialiasing. Add subtle highlight bloom only if a matched capture improves. |

**Streaming.** The initial region groups several cells. Keep core route data resident. Predict leading demand with speed × observed p95 load latency plus stopping distance and a cell margin. At 18.06 m/s, 2 s latency and 5.5 m/s² braking, that is about 36 + 30 + 64 = 130 m ahead. Always preload both forks. Hold a rear ring for reversals, use generation IDs to discard stale requests and never dispose shared atlases on a single cell exit. Upload in small batches. Do not start a race until its minimum set is resident. If high detail fails, retain the low mesh and matching collider. If required geometry is missing, stop visibly on safe ground with retry.

**Shader and content discipline.** Use a short list of shared materials and uniform-driven parameters. Version custom GLSL and declare distinct program cache keys for divergent variants. Warm used variants after lights are configured with `compileAsync` and stage first uploads. Keep cell bounds conservative under gusts. Pool prints, dust and water rings, cull before selecting LOD, and use hysteresis around transitions. Cancel old requests and release textures, geometry, render targets and audio when switching worlds. Handle context loss as an interrupted session with restoration, a safe bank and no double claim.

### Proposed ceilings at worst visible race frame

| Measure | Safe | Balanced | High |
|---|---:|---:|---:|
| Reference drawing buffer | 960×540 | 1280×720 | 1920×1080 |
| Cadence target | 30 fps | 60 fps | 60 fps |
| Frame interval p95 / p99 exit ceiling | 36 / 50 ms | 18.5 / 25 ms | 18.5 / 25 ms |
| Draw calls, all passes | 95 | 150 | 210 |
| Submitted triangles, all passes | 260k | 550k | 950k |
| Estimated GPU allocations, textures + geometry + render targets | 128 MiB | 224 MiB | 352 MiB |
| Optional features | Contact shade | Near sun shadow | Ford reflection or enhanced foliage after profiling |

These are tuning targets, not platform limits. Start at Balanced on the local machine with Safe as a required fallback. Record which tier actually passes. At 60 fps plan roughly 4 ms for simulation, animation and driver submission on the CPU, 12 ms on GPU with headroom. CPU and GPU work can overlap. Capture total frame intervals independently. If GPU timestamps are unavailable, mark unknown. Estimate memory from format, mip chain, buffers, multisampling and render target sizes. `renderer.info.memory` gives object counts, not allocated bytes. Sum all passes by resetting frame statistics once per frame.

**First 8 MB allocation** in decimal transfer units

| Group | MB |
|---|---:|
| Runtime, styles, platform and necessary decoders | 1.2 |
| Mustang, rig, starter motion, tack and sleeves | 2.4 |
| First terrain, bridge, mill, silhouettes and vegetation | 2.5 |
| Initial hoof set, river and wind | 0.7 |
| Minimal interface and data | 0.2 |
| Contingency | 1.0 |

Warm the nearby rival after control. Stage remaining race art before the mill, defer stable interior, other mounts, optional music, distant biome detail and promo files. A slow arrival must not stop exploration.

**Performance protocol.** For each adapter, browser and preset run 15 s warm-up and three 90 s repetitions of the same trace. Include the six-rider bend, shadowed bridge, dusk crossing and repeated reversals. Measure cold boot separately. Record frame p50/p95/p99, stalls over 50 and 100 ms, calls, triangles, asset timing, long tasks, dimensions and tier changes. Review worst run and actual motion. A software-rendered browser may prove logic, never the hardware target. Repeat stable ↔ valley ten times. After warm-up expect no growth in active listeners and ≤5% change in estimated retained GPU resources between cycles 3 and 10.

For a GPU-bound miss, cut reflection, then secondary shadow detail, then distant grass and render scale. For CPU misses profile unnecessary scene traversal, allocations, skinning and draw submission first. Evaluate 2 s windows. After two over-budget windows drop scale by 0.1 to a 0.70 floor, recover by 0.05 only after 10 s with ≥20% headroom. If still over, step down one preset at a safe transition and surface the decision in settings. Preserve HUD resolution, silhouettes, all cues, obstacle placement, fixed tick and AI fairness. Record fixed-preset and adaptive results separately.
