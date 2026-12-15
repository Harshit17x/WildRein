# Racing upgrade · The starting call

Keep the [Basic package](../../output/P09/Wildrein-basic.zip) frozen. Develop on the ordinary site and an independent offline file. No portal packaging commands.

- Use a collected rise as a visual reference. The [levade and pesade](https://spanishridingschool.net/guides/airs-above-the-ground-explained/) shift support to bent hind legs with the front feet tucked. Keep both hind feet grounded, fold the forelegs asymmetrically, follow the saddle with the rider and absorb the staggered landing. The acceleration benefit is a game rule. It makes no claim about real horse training.
- [Briefer et al.](https://www.nature.com/articles/srep09989) describe a high opening, overlapping pitches and a lower ending. [Current Biology](https://www.sciencedirect.com/science/article/abs/pii/S0960982226000047) identifies the whistle mechanism. Use a real call with this contour. The recording peaks around 0.4–0.9 s, with most energy gone by 1.7 s. Animate the jaw, ears and nostrils, layer the saddle and forefoot sounds and keep the bell distinct.
- One contextual H or touch action in the countdown. The race clock owns the pose. No displacement or time advantage before the bell. Time the launch from the hoof return. Require forward effort, trade some stamina for the first strides and cancel on interruption. Keep the timing private. No extra action during ordinary riding.
- Verify on all three tracks, both camera comfort modes, mirrored controls, muted sound, pause, restart, menu and race transitions. Measure ground contact, distance, signal levels and runtime resource use. Retain the existing stable and control bindings.

## Sound manifest

[Wiehern.ogg](https://commons.wikimedia.org/wiki/File:Wiehern.ogg) by Hü, current file revision by Jonnmann, released into the public domain on Commons. [Original bytes](../../src/audio/Wiehern.ogg) SHA-256 EC30F1A269D0FADBDDF1C8E170200AC7BE8A493967518A7984D147120A620226. Embedded locally with no runtime network dependency. Playback is through the horse audio layer, with gain, a tail fade and slight per-mount pitch changes. Other sounds are synthesized.

## Development review

[Play the separate build](../../output/Wildrein-Neigh.html) · [Watch the recorded run](../../review/Neigh/start.mp4) · [Grid](../../review/Neigh/grid.jpg) · [Peak](../../review/Neigh/pose-51.jpg) · [Landing](../../review/Neigh/pose-14.jpg)

- [101 logic tests](../../review/Neigh/unit.txt) passed. In matched forward runs on all three tracks, the strongest start gained 1.88 m by the first second, cost seven stamina and preserved the ordinary gallop cap. The input cannot propel a stationary rider without forward effort.
- [39 browser regressions](../../review/Neigh/regression.txt) passed before the final camera and input fixes. [Eight focused checks](../../review/Neigh/browser.txt) passed afterward, including remapping, interrupted calls, recovery, touch and payout handling. The first Comfort capture showed the mane blocking the view. A fixed exterior shot now protects the view in both modes. Reviewed [Red Sail](../../review/Neigh/comfort0.jpg), [Millwheel](../../review/Neigh/comfort1.jpg) and [Two Banks](../../review/Neigh/comfort2.jpg) at 800 × 450 with mirrored touch.
- [Hind sole tracking](../../review/Neigh/contact.json) on Red Sail found less than 1 mm displacement across 100 samples. The peak view used 48 draw calls including shadow rendering. The [offline file](../../review/Neigh/budget.json) grew by 29,820 bytes over Phase 9. The existing Vite chunk size warning remains. This was a feature check, without a new sustained performance run.
- The local Chrome server and offline Edge each played one recorded call during a successful live launch. The Edge clip captured the canvas and master mixer together. The encoded audio peaked at −7.2 dBFS. Listening on physical devices remains unverified.
- To reproduce, run npm run build, npm run typecheck, npm test, npm run budget and npm run test:e2e. Use node tools/neigh.mjs for the trackside captures and node tools/neigh-clip.mjs msedge for the clip with FFmpeg available. The archived Basic ZIP and all release media stay at the phase-9 tag.
