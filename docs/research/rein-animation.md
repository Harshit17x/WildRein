# How Wildrein animates rein contact

The rider keeps one rein in each hand across all actions. The thumbs hold the folded leather while the lower fingers change pressure. This keeps the silhouette consistent between the stable, the saddle and the starting grid. The movement amplitudes are artistic choices for Wildrein's cameras. The game does not simulate forces in the horse's mouth.

## References and animation decisions

| Action | Evidence | What to look for in Wildrein |
| --- | --- | --- |
| Holding the reins | The [Interscholastic Equestrian Association study guide](https://www.rideiea.org/wp-content/uploads/2019/11/HQC_StudyGuide_10.01.18.pdf) describes a rein entering near the little finger and leaving under the thumb, with a flexible wrist. | The thumb and index keep their grip as the middle, ring and little fingers soften. The return hangs back toward the saddle. |
| Walk, trot and canter | [Clayton et al., Guidelines for the Measurement of Rein Tension in Equestrian Sport](https://pmc.ncbi.nlm.nih.gov/articles/PMC8532849/) describe gait-dependent oscillations, lateral differences and the rider's ability to follow the bit. | The hands follow the animated bit on each side. Walk and trot use two beats per stride. Canter and gallop follow the leading side in one longer cycle. |
| Sprint | [Great British Racing](https://www.greatbritishracing.com/features/how-to-ride-a-racehorse/) describes a low, close hand position with bridged reins. | The wrists lower, narrow and follow the neck. Wildrein keeps the original two-handed grip to avoid switching rein arrangements mid-stride. |
| Jump and landing | The [IEA guide, riding theory](https://www.rideiea.org/wp-content/uploads/2019/11/HQC_StudyGuide_10.01.18.pdf#page=147) distinguishes a crest release from a following arm that maintains light contact. | Fingers close briefly in preparation, then both hands reach toward the bit. They stay forward during descent, absorb the landing and take up the reins as the horse resumes its stride. |
| Duck | The [BHS TREC low branches illustration](https://www.trecgroup.co.uk/wp-content/uploads/2012/03/BHS-TREC-Rulebook-2014.pdf#page=58) shows the rider folding over the neck. | Both wrists turn and move forward. The first-person hands separate slightly for visibility beside the mane. |
| Starting call | [Horse Illustrated on the rear](https://www.horseillustrated.com/horse-training-ride-through-horse-rear/) describes allowing slack as the horse rises. | The race call includes a rear. The rider gives forward as the neck rises, keeps the leather loose at the top and recovers contact on the way down. The animation follows the rear phase independently of sound playback. |
| Turn, check and release | The [USDF guide to rein aids](https://www.usdf.org/EduDocs/The-Rider/Riders_rein_aids1.pdf) discusses briefly closing the fingers and turning the hand. | The inside wrist draws back while the outside hand follows. A short brake and release softens the fingers again. Sustained braking and backing produce different grips. |

## Verification

[Watch the race capture](../../review/Polish/rein-actions.mp4) to compare the rear, acceleration, jump, low flags and braking. The video uses the offline build with the HUD hidden and cuts between sections of the race.

The shared action timing lives in [reinMotion.ts](../../src/view/reinMotion.ts). The [first-person tests](../../tests/reins.test.ts) cover attachment, grip, motion scaling and recovery. The [rider tests](../../tests/polish.test.ts) check elbow lengths and the rendered rein endpoints in the outside camera.
