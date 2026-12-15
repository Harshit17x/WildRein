# Chase camera

## Design and references

Keep the head camera on fresh profiles and retain saved head and body choices. C or the camera button cycles Head → Chase → Body. Pause offers direct selection. The camera never writes to the simulation. A neigh still gets its existing trackside shot, then returns to the selected view.

- [Third Person Follow](https://docs.unity3d.com/ja/Packages/com.unity.cinemachine%402.6/api/Cinemachine.Cinemachine3rdPersonFollow.html) separates the follow pivot, shoulder offset, damping and obstruction response. Use those principles in Three.js, with an offset for the rider and more vertical freedom over jumps.
- [Game Accessibility Guidelines](https://gameaccessibilityguidelines.com/avoid-or-provide-option-to-disable-any-difference-between-controller-movement-and-camera-movement/) and [Microsoft's camera effects guidance](https://learn.microsoft.com/gaming/accessibility/accessibility-feature-tags) flag camera bob, shake, blur and tilt as potential sources of discomfort. Comfort mode keeps the lens fixed, with no decorative motion, roll or speed trails. Keep X and tap to recenter.
- [Three.js renderer statistics](https://threejs.org/docs/pages/WebGLRenderer) allow frame-level draw and memory checks. Reuse the rider rig. Use soft peripheral trails at gallop to imply motion blur without blurring the obstacle, reading back the frame or rendering to a second target.

## Implementation and checks

1. Add an independent damped follow arm with wrapped heading, orbit, speed lens, jump suspension and landing recoil. Use existing world colliders and duck obstacle positions for clearance. Reset on transfers and teleports.
2. Integrate the mounted player, camera controls, profile validation and speed trails. Keep normal head and body framing intact.
3. Inspect free riding, sprint starts, full gallop, duck clearance, jumps, compact views, Comfort mode and saved choices. Check render counters, run regressions and build a separate offline copy. Leave Basic Launch frozen.

## Implementation notes and evidence

Drag to orbit or use the existing pointer lock. X, double click or a tap recenters the camera. The selected view uses the existing settings save. The player rig reads the same saddle, bit and stirrup transforms as the other riders, with clothing based on the selected stable outfit. First-person gloves and their rein updates are suspended during the external shot.

The swing arm follows the horse's interpolated pose, with separate heading and height responses. The camera drops as it approaches known low obstacles and rises as it clears them. The valley and river use simplified tree and building colliders. Close rivals between the lens and rider fade using a screen-space pattern. These are targeted visibility measures. Scenery without a collision volume can still enter the frame on a wide orbit. Safe graphics also skips the speed trails.

- Run `npm run typecheck`, `npm run build`, `npm run budget`, `npm test` and `npm run test:e2e`. The development build goes to `output/Wildrein-Chase.html`. No portal packaging step is involved.
- [Unit tests](../../review/Chase/unit.txt) cover projection, wraparound, reset, comfort, saved choices and overhead clearance. [Chrome regression](../../review/Chase/regression.txt) and [Edge camera tests](../../review/Chase/msedge.txt) cover the main game and the new controls. Touch tests use browser emulation.
- `node tools/chase-parity.mjs` compares both first-person modes with commit 898b50e in 14,400 simulated frames. Positions, orientation, lens, projection matrix, bob and look values matched exactly.
- `node tools/chase-review.mjs` captures [renderer samples](../../review/Chase/chrome.json) at 1280 × 720, Balanced, locally in headless Chrome. Each measurement took 60 frames after 30 warm-up frames with the valley or race simulation held at the same location. Both views measured 16.7 ms median at the start and in the race. The valley drew 95 calls in Head and 90 in Chase. At 18.06 m/s the race drew 59 and 49 respectively. Camera visibility changes geometry counts. These samples do not predict frame rates on phones. After warm-up and 15 more camera switches, counts remained at 107 geometries, 17 textures and 38 programs.
- `node tools/neigh-clip.mjs chrome --chase` records the [live race preview](../../review/Chase/ride.mp4) with game audio. The capture uses scripted inputs and the live camera, with the HTML overlay excluded.
- The [budget](../../review/Chase/budget.json) estimates 2,258,333 bytes transferred, up 2,244 bytes from the preceding development build. The Basic Launch ZIP remains at SHA-256 `C9C8D942AF8AA5A92D005B2C03F2587E458A67E39563AABF905EFEE871A5FF87`.
