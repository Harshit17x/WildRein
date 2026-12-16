# The horse from the saddle

[Watch the 17-second gameplay capture](../../review/Polish/horse-head.mp4). Around 7.6 seconds, look at the left ear as the horse passes the bell. At 11 seconds, watch the neck stretch into the jump. At 14 seconds, look for the lower mane settling between the rider's hands. The video is silent and cuts between actions.

## Shape and motion

The rider sees the back of the head most of the time. The rounded poll between the ears, curved ear rims and displaced part in the mane give that view a readable silhouette. Each ear has a recessed cup and a flexible tip. The bridle follows the widened head. The same model appears in the outside camera, where the jaw, blinks and nostril movement are easier to see.

| Observation | Design choice in Wildrein |
| --- | --- |
| [EquiFACS](https://journals.plos.org/plosone/article?id=10.1371%2Fjournal.pone.0131738) distinguishes rotating an ear from flattening it. [Iowa State Equine Extension](https://www.extension.iastate.edu/equine/horses-ears-and-hearing) describes directional hearing and independent ear movement. | Each ear can swivel toward a cue while the other stays forward. At rest they scan at different times. The tips follow a fraction later. Ducking folds both ears lower. |
| [Dunbar et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC2768006/) observed less vertical head travel at trot than at walk or canter in three horses. | A two-beat walking nod gives way to a steadier trot. The neck then moves through one longer arc per canter or gallop stride. Sprinting lengthens the outline and pushes the ears forward. |
| [Jumping biomechanics research](https://pubmed.ncbi.nlm.nih.gov/9354287/) identifies the head and neck as important contributors to whole-body rotation. | The neck gathers, extends in flight and absorbs touchdown. The mane follows through, then settles. The race-start neigh has its own neck lift, jaw opening and recovery. |
| [Disney Research's HairControl](https://studios.disneyresearch.com/2018/07/11/haircontrol-a-tracking-solution-for-directable-hair-simulation/) uses a few guide hairs to direct more detailed motion. | Three mane guides and one forelock guide drive overlapping locks over a continuous hair layer. Damped springs delay the tips in turns, braking and landings. The game approximates contact during a duck by laying the lower locks against the neck. It does not solve collisions between individual strands. |

## In-game measurements

These are artistic settings for the game cameras. The numbers measure the vertical range of the skull joint in world space over one stride, sampled at 121 points with full motion and a normal seat.

| Gait | Speed | Peak-to-peak travel |
| --- | ---: | ---: |
| Walk | 2.00 m/s | 8.2 cm |
| Trot | 4.17 m/s | 4.4 cm |
| Canter | 7.78 m/s | 11.4 cm |
| Gallop | 12.50 m/s | 12.6 cm |

The horse, tack and arms use 35,970 of the 36,000 allowed triangles. The [head tests](../../tests/head.test.ts) check the six flexible joints, race mesh indices, gait differences, reduced motion, ear visibility, pause, rewind and independent animation state for each horse.

The [sculpt generator](../../tools/art/sculpt.mjs) defines the geometry and skin weights. The [motion controller](../../src/view/headMotion.ts) sets the live poses. Changes to vertex order require rebuilding the race meshes with `node tools/race/indices.mjs` after `node tools/art/bake.mjs`.
