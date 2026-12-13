# Red Sail Sprint · 14 December 2026

The player should recognise a challenger by posture, silks and strategy before seeing the results. The field needs room to move around an unpredictable player. Preserve the old training ride and offer entry both from the saddle and at the mill. The sprint has its own scene and race grid. The landscape is continuous along the race. No permanent unlocks or ads in this phase.

## Evidence and interpretation

- [Spence et al., tracking 3,357 races](https://pubmed.ncbi.nlm.nih.gov/22399784/) motivated an early leader, a patient follower and a late challenger. Model the decision to sit in behind a horse, with no invisible drafting multiplier.
- [Tan and Wilson on turning](https://pubmed.ncbi.nlm.nih.gov/21147799/) informed a curvature speed cap and anticipation of tight turns before entering them. The game's existing grip and acceleration apply to every mount.
- [Jockey kinetics on real horses](https://pubmed.ncbi.nlm.nih.gov/27622974/) and [trial and race postures](https://pubmed.ncbi.nlm.nih.gov/36139208/) inform separate seat and upper-body motion, slight lead-side asymmetry, bent limbs, forward racing crouch, hands following the bit and a stable gaze. These are artistic approximations.
- [Reynolds on steering](https://www.red3d.com/cwr/papers/1999/gdc99steer.pdf) informs short-horizon planning, avoidance and path following layered over the shared locomotion solver. [Three.js skeleton cloning](https://threejs.org/docs/pages/module-SkeletonUtils) supports independent animation with shared geometry. Budget nearby horses first and lower distant detail.

## Build order

1. Use the seven survey anchors and build a measured line with banked scenery, directed gates, safe returns and readable challenges. Verify both shortcut re-entry and invalid crossings.
2. Give five human riders different pace plans, passing lines and responses to traffic. Drive all six horses through the same fixed step. Run a deterministic 50-seed tournament, with a strict four-minute limit, plus player win and loss scenarios.
3. Build the five mounts from the original rig. Author riders, articulated limbs, helmet covers, boots, silks, hair and tack. Check profiles, jump posture and group silhouettes. Make the red and gold flags the primary course language.
4. Add a starting signal, directional hoofbeats, lane assistance, clear jump and duck cues, live position, split, recovery and a one-shot result with rematch or return. Keep the trail independently playable.
5. Inspect at saddle height. Check both browser channels, input, pause, offline launch, fastest and slowest seeds, passing, restart, staged assets, performance and repeatability. Commit evidence and hold before P5.
