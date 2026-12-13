# Emerald Valley  /  The third bell

**Design proposal · 13 December 2026**  
Working title **Wildrein — Beyond the Saddle**. First-person horseback exploration and racing. A player can make progress in three minutes and finish a small story over several rides.

![Morning departure, original planning artwork](../art/01-the-red-sail.png)

*Plate I · The red sail. Original generated concept art. This is a visual target. No game rendering has been performed.*

## What the player remembers

The windmill is turning. A red thread on the Mustang’s braid streams the same way as the sailcloth. Just before the wooden deck, the horse turns one ear left. Two bell notes carry across the reeds. The rider sees a broken arch, but the third note never comes.

A rival cuts in on the right, taps the saddle and rides up to the red sail. The rider can chase her or follow the sound. Both journeys teach the valley. Later, on a different horse, the rider recognizes the same oak from the opposite bank. The water reveals a path. The third note is the sound of the player arriving.

Keep three promises in every build. **The horse acts alive while standing still. A landmark can be rediscovered without a map. Changing horses changes a decision.**

## Five minutes, two equally valid routes

Timings below are intended for a curious new player, measured from usable control. Leave room for a faster player. Do not gate events behind elapsed time.

| Window | Shared or racing path | Explorer path and recovery |
|---|---|---|
| 0–10 s | Mounted, reins breathe, mill turns. A small W or thumb cue fades after first acceleration. | Looking around works before moving. A quiet player hears the oak creak and sees the road without a prompt wall. |
| 10–30 s | Gravel gives way to hollow planks at Oak bridge. One ear flicks left. The rival clears a low split rail ahead. | A slotted bell symbol on the parapet repeats on the bank. Look left to sketch the arch in the field journal. |
| 30–60 s | Jump the rail or take a wide bypass. Pass through paired swallowtail flags at the mill to accept the sprint. No hard cut. | Take the western path at the rail. A single forked post and reflected light identify a clue. Missed turns always lead back to a visible landmark. |
| 1–3 min | A short race with five distinct rivals finishes at the orchard. A clean or messy finish pays. The rival waits by the bell rope. | Trace two listening sites at the village and reed bank. Both award permanent seals. No chase or timer is required. |
| 3–5 min | Finish results offer rematch or a short clue trail. First earned horse is visible at the stable. | Visit the orchard for a third seal, then return by the mill or use the stable shortcut. Equip the new mount or continue exploring. |
| 5–15 min | Try a different line, run a second event, find a fourth seal and meet Tidewalker. | A fourth seal and the reed-bank clue unlock the same mount. Ride to Bellwater and ring the third note. |

### A quiet mechanic called Listening

1. Entering a 45 m cone around an undiscovered listening site while roaming turns the nearer ear toward it for 0.7 s. For the scripted distant arch, the bridge acts as a separate lookout trigger. The horse never steers or takes control.
2. A three-notch stitch on the rein and an optional directional caption indicate the same side. At ≤5 m/s within 12 m, the horse settles. Use E or a large touch action to mark the clue. An accessibility option marks after a one-second dwell. No microphone or rhythm requirement.
3. Wind dips briefly, a note resolves and a sketch appears on the stable map. Repeat triggers have a 12 s cooldown and disappear on claim. When two sites compete, choose the most forward, then nearest, then stable ID. Race-critical cues always take priority.
4. The third note changes the short musical phrase used on every future stable return. At the barn, each discovered route adds a stitched segment to the saddle cloth. These small physical memories are the reward for attentive play.

### Riding that rewards attention

- W/S or arrows request more or less speed. Release settles toward a comfortable canter and then coasts down, with an optional hold-gait toggle. A/D steer with bounded bend. Brake to rest before a deliberate second input backs up. Look around with mouse or drag. Space buffers jump. Shift holds sprint. An alternate remappable key and on-screen action avoid reliance on repeated modifier presses.
- **Perfect gallop** uses a fresh sprint press near the leading fore contact. A timely press saves some stamina for that stride. A hold still reaches top speed. The braid tightens, the hoof accent gets a subtle overtone and an optional edge stitch closes. No combo loss, speed stacking or required repeated tapping. An accessibility assist can match the timing benefit. Standardized Classic scoring uses the same allowed settings for every entrant.
- Q, E, C, M and H cover ability, contextual action, view, map and stable. P and Escape offer pause paths. H during competition goes through an explicit abandon choice. Losing pointer lock pauses. All critical controls get touch equivalents and readable keyboard focus.
- Touch landscape uses a left steer/throttle region, right drag look, large jump and sprint, and a contextual action with no simultaneous three-finger requirement. Offer a latched canter, mirrored layout and auto-centering. Keep primary touch targets at least 48 CSS px and inset from safe areas. A tap on the map cannot also trigger a jump.
- Roam hides race position, time and lap. The bottom edge carries a thin stitched stamina arc only while changing. Race adds an upper-left place, next landmark silhouette, split and final sector cue. A restrained map is optional. Use high contrast, icon plus text, independent UI scale, subtitles for bells and critical surfaces. No centered speedometer over the horse.

## Build the world once

[Survey anchors](valley-anchors.csv) and [trail sequences](trails.csv) form an editable planning survey. The area is **1,024 × 768 m** with north at the top, X east and Z south. A 64 m layout yields 16 × 12 possible cells. These are design units, not 192 mandatory downloads. Position the mill east of the stable and keep the arch visible west of the bridge line. Reference paintings exaggerate landmark sizes and compress distances. Block out these sightlines before committing slopes.

| Trail | Anchors in order | Horizontal chords | Experience |
|---|---|---:|---|
| First ride | S B F M | 312 m | Stable rise to Oak bridge at 83 m, rail at 181 m, mill at 312 m. First art slice. |
| Red Sail Sprint | M L H Q A D J | 1,224 m | Point-to-point. A wide field, one readable bend, a chalk reveal, then a quiet orchard finish. At 12 m/s average, about 102 s. |
| Millwheel | M L H Q J M | 1,109 m/lap | Two fast laps. The chalk turn rewards braking early. Compare 3:05 total at 12 m/s to measured AI laps. |
| Two Banks | J D G W K V F M J | 1,423 m/lap | Technical circuit. One lap at first, two for a championship. Wide safe rail bypass, wet shortcut with poorer grip. |
| Bellwater | J R T | 314 m | 215 m to the shore. The final 99 m crosses marked water to a small island. Keep this branch out of mandatory Classic checkpoints. |
| Connectors | R V and R D | 169 m and 182 m | Reach the clue from either circuit or from the rail via the village. |

P1 uses only the arrival line and a temporary training turn-around. Curves, elevation and shortcuts alter length. Resample by arc length, remeasure and repace before locking medals. Give the rail 35 m of uninterrupted advance visibility and a bypass. Use 8–10 m of width for passing, 12–14 m at staggered starts and ≥6 m at bridges. Reserve space for the rider camera above arches and under trees. The main trail stays usable at all quality levels.

**Ten single-claim relics.** Place 01 in a worn recess on Oak bridge, 02 on the village washing line, 03 in the reed-bank shell carving, 04 under the orchard bell, 05 in the mill flour chute, 06 in a gap between hanging linens, 07 inside the chalk echo, 08 in the abandoned abbey yard, 09 by glazed kiln bricks and 10 at the island bell. Each remains readable without a glow. Sites 01–09 are reachable on the starter. The bank clue is at 03. Provide an ungated detour around every rail. Fast-travel posts at the stable, mill and orchard activate only after a visit.

## Economy and replay

All numbers are initial balance hypotheses. A **seal** is a unique relic recorded in the journal. Its count is never spent. Rider XP is cumulative and unlocks rider ranks. Gold is spendable on tack and dyes. This keeps the three resource types in the original concept.

| Mount | Unlock | Difference the rider can feel | Competitive guard |
|---|---|---|---|
| Bay Mustang | Starter | Shortest turning response and forgiving jump approach. Madder braid. | Best candidate for technical bends. Complete every Classic race on it. |
| Royal White | Finish one distinct event **or** collect two seals | 12% faster recovery, 5% less turn response, ivory cuff stitching. | Cannot stack with timed recovery during sprint. |
| Black Lightning | Finish two distinct events **or** collect three seals | Reaches sprint 15% faster, spends 12% more while sprinting. Black forelock with a copper clasp. | Same top speed cap as the Mustang. |
| Tidewalker | Learn the reed-bank clue and collect four seals total, **or** learn it and finish all three distinct events | Q wakes a submerged road only at marked thresholds. Mother-of-pearl dapples and a shell braid. | Neutral road stats, power disabled in Classic. Races never require magic. |

A racer still sees the critical landmark, and a non-racer can earn every horse. Teaching the bank clue also awards seal 03. Never count it twice. At the threshold validate both banks and prepare collision before opening the route. The passage stays available until a safe exit, even if the rider pauses halfway. A failed load leaves the horse on shore. Ring the bell to earn relic 10 and a permanent saddle embroidery. Restore to the nearest valid bank on interrupted traversal.

- **Starting rewards.** Completing an event pays 25 gold and 50 XP plus 5 gold per position gained above sixth, up to 50 gold total. Every unique relic pays 20 gold and 40 XP. First successful crossing adds 60 XP. A 60-gold dye is reachable with three relics or at most three finishes. No repeated pickups, restart farming or offline accrual. A claim and its unlocks share one save revision.
- **Stable.** Walk-in timber aisle with one rotating horse preview, wardrobe and a stitched map. Stream it on demand. Frontier, Trail Scout and Silk Racer affect sleeves, glove seams, rein wraps and stable silhouettes. Let body and clothing vary independently. Unlock the other two at 80 and 160 XP. Stable growth adds reclaimed bell metal and carved route lines before expensive new geometry.
- **Bond.** Each horse earns bond for the first visit to a region per mount, a clean sector or a completed listening stop. A given milestone pays once per mount. Starting thresholds 0/2/5/9/14 marks unlock trust animation, a tassel, a custom call and a unique idle with embroidered tack. Supply ≥14 distinct marks per mount independently of previously claimed relics. Avoid competitive stat creep.
- **AI.** The Sprinter spends early, the Technician sets up wide, the Opportunist checks the cut, the Endurance rider saves stamina and champion Mara changes lines only after a clear opening. All obey surface, stamina, gate order and jump rules. At least one offers a visible passing example. No unseen teleport to the player. Personal bests are separate by ruleset and track revision.
- **Session two.** A postcard left on the stable door shows a reverse view of a landmark the player passed. A fixed daily seed selects a route variation without erasing old objectives or penalizing missed days. First prove a personal best, a shortcut sketch and durable progress. Build replay ghosts and daily variation when those work.

![Dusk crossing, original planning artwork](../art/02-bellwater.png)

*Plate II · The last 99 metres. The bell is the same one visible from the opening. The distant mill in this painting is a compositional reference. Confirm its actual bearing in the blockout and omit it from the forward view if geographically wrong.*

## Expansion order after the first world works

Each new biome is its own measured release with a landmark, local rule, mounted ability and return path. Content downloads are separate from the starter pack. Revisit total bundle limits for every release.

| Region | Distinct play | Payoff back home |
|---|---|---|
| Forgotten Jungle | Read rain and choose root or mud. Jungle Phantom gains soft-ground control. | Reach the reed beds beyond the wet cut. |
| Corsair’s Paradise | Tidewalker reads tides around shipwrecks. Earn a deeper crossing variation. | Open a second route below the mill. |
| Hollowwood | Bonewalker sees absent riders in moonlit clearings. | Meet a silent challenger at the abbey. |
| Kingdom of the Lost Sun | Pharaoh’s Stallion aligns shadow puzzles. | Read an old map inside the kiln. |
| Frostpeak Highlands | Frostmane holds a line over ice. | Try a frozen Two Banks route. |
| Inferno Wastelands | A cinder-maned original mount crosses short heat vents. | Reach a glassmaker’s seal. |
| Carnival of Madness | Jester vaults marked gaps to a rhythmic landing. | Reach a festival balcony in the village. |
| Celestial Realm | A winged horse glides over authored air currents. | Finally see the valley from above and visit the high arch. |

Keep fantasy silhouettes original. Mythic racing, duels, ghost trials, endless expeditions, Voidwalker and online rivals each require a separate fairness, scope and performance decision. Do not market them as launch content.
