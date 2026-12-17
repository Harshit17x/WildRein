# The Forgotten Jungle · Under the canopy

[Ride offline](../../output/Wildrein-Forgotten-Jungle.html) · [Watch the ride](../../review/Jungle/canopy.mp4) · [World layout](forgotten-jungle.md)

![Veilwood Falls from the saddle](../../review/Jungle/canopy.jpg)

## Where the trail ends

From Emerald Valley press **J**. Cross the bridge, follow the clay, then look for little streams of light leaving the road. Call to the bells at the arch, slow down to a walk in the orchard, or wait in a circle of stones. An entry appears in the field map (**V**) only once you ride within 18 metres. Select it to return. Approach the inner ring to see the local action. Use the on-screen **Neigh** button or your mapped key (default **H**) when a call is needed.

## Design and sources

1. **Build depth from the saddle.** The [Smithsonian Tropical Research Institute's rainforest layers](https://striresearch.si.edu/rainforest/home/rainforest-layers/) informed the vertical arrangement. Broad rosettes and split fern fronds crowd the verges. Trunk plants, pendant vines and a second leaf layer close the gaps at eye level and above. Keep the centre of the road, the bridge deck and the space around interactions open.
2. **Let sunlight move across surfaces.** The [Plants in Action discussion of sunflecks](https://asps.org.au/publications/plants-in-action/edition2/content/1214%E2%80%82-sunflecks-and-photosynthesis-dynamics.html) inspired a mix of broad gaps and tiny flickering highlights. A shared two-scale shadow pattern projects along the sun direction onto the ground, bark and leaves. This is a lighting approximation. The pattern stays in world space and fades out below temple roofs. [GPU Gems 3 on vegetation animation](https://developer.nvidia.com/gpugems/gpugems3/part-iii-rendering/chapter-16-vegetation-procedural-animation-and-shading-crysis) informed the use of separate bending weights at the root and tip.
3. **Give wildlife a warning beat.** [Research on deer responses to disturbance](https://academic.oup.com/cz/article/60/6/693/1794244) inspired separate alert and escape behaviour. The game uses its own thresholds for readability. Walk past a herd, then gallop past it. Watch the ears, neck, stride length and turn toward cover. [San Diego Zoo's macaw account](https://animals.sandiegozoo.org/animals/macaw) informed the paired birds on bridge posts. One launches a little ahead of the other. The pair circles until the rider leaves.
4. **Turn light into a clue.** [Smithsonian's account of synchronized fireflies](https://www.smithsonianmag.com/science-nature/how-understanding-firefly-synchronization-might-lead-bright-ideas-swarm-robotics-180976108/) inspired the clustered flashes. The six magical sites use distinct colours and trails of sparks. Discovery and completion are separate so an unfinished clue survives leaving the game.

## From the saddle

[Watch the herd](../../review/Jungle/fawn.jpg) · [Look across Veilwood Falls](../../review/Jungle/cascade.jpg)

The close trees share branch positions with the outer leaf fans. The waterfall uses two curved sheets, different flow rates and ballistic spray. Trees and undergrowth are batched and culled around the rider. On the same 1280 × 720 High camera at Veilwood Falls (seed 53), the renderer reported 122 draw calls and 267,809 triangles at the gate. The previous build used 143 calls and 290,860 triangles. The herd view now takes 142 calls for the articulated animals and vegetation, up from 105, while triangles fell from 511,724 to 378,078. These are scene counts for the specified views. Device performance varies.

## Rules and checks

The six hidden places award 30 gold and 50 XP apiece once per profile. Two six-bit fields track visits and awakenings, independent of the fourteen stories and Jungle Phantom. Older profiles with neither field begin with an empty hidden journal. Only the centred jungle text loses its fill and border. A stroke and shadow keep the words legible in bright clearings.

Run `npm run typecheck`, `npm run build`, `npm test`, then `npx playwright test tests/jungle.spec.ts`. For a visual check compare the same seed, view and quality setting at the gate, in the herd clearing, below a temple roof and on a sunlit turn. The silent preview cuts between staged game locations and omits the HUD. It plays at a fixed 30 fps for inspection, independent of live frame rate.
