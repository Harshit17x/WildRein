# Hollowwood · The blank bell

**Phase 4, after Three Silks.** Open the Valley map and choose Hollowwood. The region is open to a first ride. Players who have heard Nell’s boots at Saltwind get her own introduction. The saved horse stays with the rider. Bonewalker is an optional appearance inside these woods.

## The question on the way in

Why did a rider turn back downhill after the keeper counted the last foal? Nell remembers what that looked like to a child left behind. At the abbey the player gets to decide whether to call immediately or wait for a smaller shadow to catch up.

The player travels just over a kilometre on a single crossing, with three pairs of branching roads. Each fork has a mirror, two possible arches and a way to revisit it. The return from a wrong turn should feel like bringing something back.

| Place | Action | What it changes |
|---|---|---|
| South Gate and Widow’s Yew | Halt between the near lamps. Watch the reflected rider, choose a side and ride through a hanging bell. | The first letter explains the sound Nell held on to. The other arch holds a tin with two spoons. |
| The Drowned Choir | Follow the rider along a stone causeway through the flooded nave. | The ferryman remembers a child on a roof. The other road preserves her drawing. |
| Foxfire Close | Follow the post lights to the seamstress’s arch. | A name under a hem identifies the rider. The other route holds Nell’s early stitches. |
| Saint Orra’s | Halt under the rose window. Answer with a neigh. | Record the horse and whether the rider waited five seconds. Reveal the foal, the letter and Bonewalker. |
| Return journeys | Visit the Listening Pool, Saltwind and the first Jungle bridge. | The blank bell gains a name, Nell recalls her mother’s handwriting, and a mare and foal cross the gorge. |

The three keepsakes unlock an extra line in the letter. They never block the ending. A player who finds the coast later still gets the matching account. Save the first partner and the first decision permanently. Leave space for another question. Who kept bringing the lunch tin to the old post road after it flooded?

## Research translated into play

* [Kelsey Beachum’s GDC talk on curiosity-driven exploration](https://gdcvault.com/play/1027008/Independent-Games-Summit-Sparking-Curiosity) examines how narrative can invite players to choose their own questions. Start with a contradiction in a familiar object and reward the other branch with a detail about Nell’s childhood. Let riders return directly to pools they have found.
* [Forestry England’s account of veteran trees](https://www.forestryengland.uk/blog/protecting-veteran-trees) describes decaying heartwood, dead branches, fungi and the life associated with old trees. Use uneven crowns, branch stubs, exposed roots, shelf fungi and insects to give age to the post road. The luminous mushrooms and supernatural riders are fantasy.
* [Wathan and McComb’s study of attention in horses](https://pubmed.ncbi.nlm.nih.gov/25093554/) describes how horses use head, eye and ear cues. In the saddle the player can see their horse listen toward the chosen bank. The direction of that motion is a gameplay cue.
* [Xbox Accessibility Guideline 103](https://learn.microsoft.com/en-us/xbox/accessibility/xbox-accessibility-guidelines/103) recommends multiple channels for important information. Echo the crossing direction with a panned bell, the moving reflection, plain direction text and two labelled buttons. All three choices can be made with the sound muted.

## Implementation and playtest plan

1. Check each lane with the ordinary fixed-step horse, including a halt, wrong branch, recovery and approach to the abbey. The same sampled road defines the map, course, arch positions and pursuit.
2. Render the mounted rider in a mirrored skeleton transform beneath the flat water. It is a virtual image of the rider only. Restrict the image to the still near bank. The woodland uses seeded trees and region culling.
3. Verify the ending before and after a reload with a different horse. The score, costume, keepsakes and choice persist independently. The apparition can be replayed without another XP or gold award.
4. Test Midnight Pursuit after the story. The ghost runs at a target pace along the measured path. Time begins with forward movement. Stay inside the road, jump the three silver rails and reach the abbey. Each missed jump adds three seconds. Leaving the road stops the attempt. A slower finish must preserve a faster personal best.
5. Play the offline artifact through Chrome. Inspect the gate, reflection, flood road, lanterns, map, abbey, chase and bridge. Check a short touch screen. Verify that Valley, Jungle and coast travel still works.

During a human playtest, let someone approach the first pool without a verbal hint. Watch what they look at. Ask what made Nell turn back in her memory, what the horse noticed and which place they want to revisit. A complete automated ride establishes that the route works. Only players can say whether these moments matter to them.

## Replaying the checks

Run `npm run build` first. The browser tests open the standalone HTML offline. Run `npx playwright test tests/hollow.spec.ts` for the interrupted journey, the short touch layout and an uninterrupted crossing. The first two tests advance extra simulation ticks between frames. Use `-g "normal speed"` for the crossing with the ordinary clock and camera. The rider keeps forward held at the abbey until the call is available.

Review the [south gate](../previews/hollowwood-gate.jpg), [Yew Walk](../previews/hollowwood-yew.jpg), [Flood Road](../previews/hollowwood-flood.jpg) and [Foxfire Close](../previews/hollowwood.jpg) from the saddle. Treat the ghost’s distance from the horse and the visibility of the next arch as separate checks. On a short phone screen, confirm that both road choices fit between the map and sprint buttons.
