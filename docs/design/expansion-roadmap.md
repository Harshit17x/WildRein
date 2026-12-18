# Wildrein · Beyond the Saddle

## The road to Saltwind

Expansion roadmap · December 2026 · Design proposal for free ride and racing

**Start with The Empty Saddle.** Use the Forgotten Jungle to test whether a horse can lead a player into an adventure. Connect the result to Emerald Valley and let it point toward Corsair’s Paradise.

[Illustrated PDF](../../output/pdf/Wildrein-Expansion-Roadmap.pdf)

## 01 · Where to take Wildrein

**Make the horse the first to notice something.** Let a rider discover a mystery, solve it by riding differently, then recognize its consequences in another world. That gives exploration, racing and horse collection a shared purpose.

![The Forgotten Jungle today. The route ideas below are proposals.](../../review/Jungle/cascade.jpg)

### What to build in order
| Decision | What the player gets | Question it settles |
|---|---|---|
| **1 · The Empty Saddle** | Read a second horse’s intentions and lead her home along a real Jungle trail. | Can riders understand a horse without following a waypoint? |
| **2 · Saltwind** | A changing stable display, a new clue in the Valley and a race against Nia. | Will a discovery bring someone back to a familiar place? |
| **3 · Corsair’s Paradise** | One island where the same ride changes with the waterline. | Is the second route interesting enough to ride voluntarily? |
| **4 · Beyond the coast** | [Three Silks Cup and the return to Saltwind](three-silks.md), then [Hollowwood and its ghost roads](hollowwood.md). | Which pleasures deserve another world? |
| **5 · The second spoon** | [Kingdom of the Lost Sun](lost-sun.md), the evening duet and Brinewick’s saddle vault. | Does a rider recognise a familiar object and choose to keep another horse company? |

### One production decision now
Fund the first ride and a single persistent reward. A placeholder mare, two tested bends and a lantern at Saltwind can answer the first question. Hold ocean art, new currencies and a fifth permanent horse until the answer is clear.

> A good first story to hear from a player is “I stopped because Sienna turned her ear. Then I realized the other horse was waiting for me to lead.”

## 02 · Build on the game that exists

The concept PDF sketches nine worlds and a central stable. The local development build has two regions and several systems that the concept treats as future work. This plan preserves their progress.

![Emerald Valley today · the existing pack and riding camera.](../../review/P09.4/pack.jpg)

| Already in the project | Expansion decision |
|---|---|
| **Emerald Valley** · Red Sail, Two Banks and Millwheel, five rivals, daily duels and personal ghosts. | Give a familiar opponent a life outside the starting grid. Use the existing course records for the first cup. |
| **Forgotten Jungle** · 3,072 m per side, 35.49 km of paths, 14 stories and trials, six secrets, four outer adventures and 12 return points. | Give two stretches of the outer circuit a purpose. Preserve the order of the original paths and every seeded camp. |
| **Stable** · Sienna, Alba, Flint and Tidewalker, five bond ranks, outfits, dyes and seven riding-day ribbons. | Add visible memories and ways to use a favourite horse. Keep existing names and earned items. |
| **Magic** · Tidewalker already raises Bellwater’s road. The Jungle Phantom is a coat earned after six stories including a temple. Starwake is a separate trail. | Expand the use of these rewards. Never sell back an existing unlock or force a coat to access a trail. |

### Scope of this review
This is a plan based on local files and existing captures. The Phase 9.4 Basic package is separate from Jungle development. No portal approval, player analytics or new playtest results are assumed. Keep the current Three.js 0.187, TypeScript and Vite foundation.

**Project evidence** · [Overview](../../README.md) · [Outer survey](outer-trails.md) · [Horse roster](../../src/progress/profile.ts) · [Journal](../../src/progress/journal.ts) · [Jungle logic](../../src/jungle/expedition.ts).

## 03 · The Empty Saddle

**3–5 minutes from the first clue · free ride · any mount.** A rain-soaked mail mare has lost her rider. She knows the way to Saltwind but will only move when she can see another horse taking the lead.

![Moonfen today · use the western exit after the lotus pools.](../../review/Jungle/moonfen.jpg)

### 1   /   Find the wrong sound
Leave Moonfen toward Saltwind. Beyond the heron clearing, a loose stirrup taps at walking pace even after your own hooves stop. One ear turns toward the sound. Through the leaves a riderless mare is standing with the green seal from **The missing courier** on her satchel. New players can understand the scene without completing that story.

### 2   /   Change who follows whom
Call once with **Neigh** or the dwell option. The mare answers but retreats if chased. Turn toward the salt-stained posts and walk away. Her head lifts, she steps onto the trail and a second hoof rhythm joins yours. The first bend is sheltered so riders can look back safely.

### 3   /   Make a choice at the bend
At a fallen palm, take a short, noisy plank crossing or a longer mud curve. On planks the mare hesitates. Slow down or call from the far side. On mud she stays close. Both paths join before the outpost. Only build the fork after the single path works.

### 4   /   Change a place
Cross Saltwind’s gate together. A lantern keeper hangs up the mailbag. The mare drinks at the trough. A salt-stained letter shows a lighthouse sketched from below the waves. On later visits the mare still looks up when you pass.

> Let the rider ignore every clue. The Field map gains a named entry only after contact. Missing the ride costs nothing.

## 04 · A trail the horse can read

The proposed ride fits an existing stretch of the southern rim. Distances below come from summing the sampled road segments in [land.ts](../../src/jungle/land.ts) between the [rim control points](../../src/jungle/rim.ts). They are centreline lengths, before any detour or collision check.

**Candidate A · westbound** — Moonfen (0, 1260) → (-225, 1375) → (-485, 1230) → Saltwind (-860, 1320). About 950 m.

**Candidate B · eastbound** — Reedwatch (535, 1190) → (820, 1340) → (1160, 1210) → Honeycomb Pass (1335, 880). About 1,079 m.

### Rules for a first prototype
| State | Rider feedback and transition |
|---|---|
| **Unseen → heard** | Place the first clue about 110 m west along the rim, clear of the heron activity. Ear swivel, tack sound, visible stirrup movement and optional “Loose tack · left” caption share one direction. |
| **Heard → following** | Within 12 m, a call or two seconds of assisted dwell gets her attention. Start a walk toward the post. A glance over her shoulder teaches the direction. |
| **Following ↔ waiting** | Try an 8–16 m gap. Beyond 26 m she waits at the last safe shoulder. When you return within 14 m she whickers and rejoins. After two separations offer “Keep her beside me.” |
| **Home** | Both horses enter the yard. Set the completion flag and award the keepsake in one save change. Derive the lantern and mare from that flag. |

### Make recovery feel natural
Guide the mare on the selected trail segment with a small side offset. Sample ground and obstacles at her feet. Rejoin from a standstill after a refusal. Never pull the player camera or warp the mare into view. On exit, keep discovery and restart at the last safe post with the mare visible. A rider approaching from Saltwind can still find the scene.

**First cut** · One fixed route, a borrowed horse rig, a bell and the lantern. No need for pathfinding across the whole Jungle.

## 05 · A stable that remembers

Make the next achievement visible from the saddle. A player who returns after a week should recognize what they did last time and see one intriguing reason to leave the barn.

### Three objects, three destinations
| Object in the stable | How it changes the next ride |
|---|---|
| **Brass stirrup** · from Saltwind | Hang it alongside the gate. Inspect it to see the courier’s pencilled outline of Oak Bridge. Ride underneath the bridge approach to find the matching tide mark on a post. Survey a dry, accessible bank first. |
| **Nia’s torn silk** · finish her Jungle ride | Pin it to the race rail. It unfolds into her split times. Pick a bend to practise from a rolling start, then retry the whole course. |
| **Glass lens** · relight the coast beacon | Hold it to the window. A beam crosses a relief of the Valley and reveals the outline of an old signal tower. Return there to see the tower answer. |

### Give every horse a place
**Sienna** can complete every main story. Give her the first soft greeting when the mail mare recognizes her. **Alba** gets an optional long-distance pace ride. **Flint** can race the lighthouse beam. **Tidewalker** can hear an underwater detour. Make these invitations available on a loan ride where a horse is required.

Keep the five current ranks. At Trusted, replay a partner’s most recent discovery in the stable. At Private call, let the player choose a response motif. At Heartwood, unlock a signature greeting and braided reins. Grant any new rewards retroactively from earned ranks. Keep directional assistance available at rank one.

### Spend less time in menus
Start with a single interactive rail in the existing barn. Offer the same three objects as labelled cards for touch and keyboard. Save one tack preset per horse with a close view of sleeve, glove, knot and browband. Keep clothing independent of rider appearance.

> Reuse gold for optional craft finishes, XP for existing progression and the journal for discoveries. Test the rail before building a workshop or introducing relic currency.

## 06 · Nia’s last delivery

**A rival who teaches by example.** Nia starts fast in the Valley. At Reedwatch she wagers that you cannot keep her in sight through the first sweep. Her early sprint leaves her vulnerable on the last climb if the terrain survey supports it.

![Current Valley racing · use the same rider identity in the Jungle.](../../review/P09.4/ghost-chase.jpg)

### One route, three ways to play
On the outer rim, ride Reedwatch → the southern sweep → the eastern bend → Honeycomb Pass. The sampled centreline measures **1,079 m**. At 12 m/s that is roughly 90 seconds before braking. Survey sight lines, grade, vegetation, recovery shoulders and gate widths at racing speed.

| Ride | Decision | Reward |
|---|---|---|
| **Reconnaissance** | Follow a low-contrast Nia replay. Stop or restart at either bend to try a different line. | A sketch showing where Nia spent stamina. |
| **Sealed letter** | Race her recorded run. Spend stamina to stay close or save it for the last 380 m. Require ordered gates and a clean finish direction. | Finish for torn silk. Win for a matching cuff and her post-race note. |
| **Return post** | Later, reverse the course after checking each approach. Carry a fragile lens. A hard landing dims it. A steady section restores it. | A different split challenge without a permanent loss. |

### Let racers reach the larger story
A rider who discovers Reedwatch can start the duel without finding the mare. Either ride yields a **different half of the same lighthouse drawing**. Either half is enough for the coastal introduction. Completing both decodes a bonus logbook entry.

**Fair play** · Start with one authored non-colliding ghost. Use identical rules for both riders. Keep magical route changes out of Classic records. Add a live pack only on roads where two horses can pass safely.

## 07 · Corsair’s Paradise

**The same island tells two stories.** At low water you can ride through a wreck. At high water you can step from the cliff path onto its upper deck. Each view explains something the other one hides.

**Port → lookout → beacon.** At low water, branch across the sand to the hull. At high water, follow the ridge to the pontoon. A permanent upper path joins both ends. See the illustrated PDF for the route diagram.

### Build a small coast first
Target one sheltered bay, a lighthouse visible from every junction, a 600 m beach route, a roughly 900 m ridge and a short return link. Use distance as a design starting point. Test each decision from the height of the horse’s eyes before producing a wider archipelago.

**Low water** exposes ribbed sand, anchor grooves and a brass nameplate inside the hull. A trail of wet hoofprints ends where the sea used to be. Give the beach a quick, straight gallop interrupted by one broken spar with a clear bypass.

**High water** lifts a tethered pontoon against the wreck. Gulls move inland. A ridge ride through bent palms reaches the upper deck and the captain’s quarters. A hoisted pennant and a harbour bell announce access from the fork.

**Always open** is a dry track between port and beacon. Both stories can be solved in either order, on any horse. A lookout lets riders choose the water state immediately. Show what will open before committing.

> Why this world next? It puts Tidewalker to work, gives racing and exploration different paths through one landmark and creates a bright silhouette change after the Jungle. Hollowwood is the fallback if changing water proves too costly.

## 08 · The lighthouse under the sea

A letter insists the lighthouse keeper steered ships onto the reef. The broken lens tells another story. Someone turned the beacon inland to lead horses out of a flood.

### A ten-minute story in three short rides
| Encounter | What the rider actually does |
|---|---|
| **The name below** · 2–3 min | At low water, ride through a section of the grounded wreck. Match its nameplate to the reversed rubbing on the letter. A lantern under the keel reveals the keeper’s family mark. |
| **The cabin above** · 2–3 min | At high water, cross the pontoon. View the log through a gap in the cabin wall from horseback. Align the crest on the log with the inland signal tower. Offer assisted alignment. |
| **A light for home** · 3–4 min | Return both clues to the lantern yard. Ride past three mechanical shutters in the order the rescue trail used. A wrong turn lights the next shutter again. The beam swings inland and a line of distant horses climbs the hill. |

### One reward with a second life
The restored lens fits the stable window. On a clear evening the old Valley tower answers with the keeper’s family mark. Riders who own Tidewalker can follow a line of submerged bells to a swimming cove overlook. Offer a loan ride from the keeper so that the tale remains accessible.

### Rules that prevent waiting and broken saves
Use two authored states. Change only at the dry lookout with a short dissolve and a reduced-motion cut. Commit the new state, route blockers, surface, map and safe spawn together. Reloading on the deck returns to the corresponding safe landing. A timed ride locks its tide and records that choice.

Keep the hull grounded. Only the pontoon changes height. Prototype with two placements and matching collision. No live ocean simulation is needed. If one route feels empty, add a better piece of evidence or a stronger riding decision before adding another island.

**Optional race** · The Beacon Run has separate beach and ridge times. A rotating light sweeps the coast as a visible rival. A soft chime and distance indicator carry the same information.

## 09 · A reason to ride back

Each new world should offer a riding skill, a recognisable place and one surprise hidden in an earlier world. Prototype the skill on a short strip of existing terrain before commissioning a full map.

| World and partner | First ten minutes | What changes elsewhere |
|---|---|---|
| **01 · Emerald Valley** · Sienna and Alba | Learn to read an ear turn at a fork. Meet the missing courier’s family near the mill. | Their postbox receives letters from distant places you have visited. |
| **02 · Forgotten Jungle** · Phantom | Lead the mare home. Unlock a separate trail-reading technique from the existing Phantom achievement. | Rain reveals prints under an old Valley hedgerow. Keep the coat optional. |
| **03 · Corsair’s Paradise** · Tidewalker | See the wreck at both tides. Relight the beacon. | The Valley tower answers. Bellwater gains a new underwater inscription. |
| **04 · Hollowwood** · Bonewalker | Follow a rider visible in puddles. Use a still reflection to tell which of two roads is real. | A lost procession crosses the Jungle’s ruined bridge as a ghostly replay. |
| **05 · Kingdom of the Lost Sun** · Pharaoh’s Stallion | Follow shadows between obelisks. Rest in shade to reveal a route during a stylised sandstorm. | Read the sundial under the coastal fort to open a saddle vault. |
| **06 · Frostpeak Highlands** · Frostmane | Choose packed snow or a gliding ice shortcut. Teach braking on a safe lake before an avalanche ride. | A winter Valley ride reveals a frozen stream beneath the mill. |
| **07 · Inferno Wastelands** · Hellfire | Read vents by ash, rumble and ground cracks. Cross between pulses with refuges at each turn. | Heat wakes a dormant Jungle kiln where an artisan makes ember tack. |
| **08 · Celestial Realm** · Pegasus | Glide between marked perches with an assisted landing. Start with one ravine. | Return to the Valley ridge to reach the floating temple promised in the concept. |
| **09 · Carnival of Madness** · Jester | Ride a moving carousel bridge in rhythm. Offer a stationary practice course. | Set up a travelling trick ring at the Valley fair. |

**Order is provisional.** Test Carnival as a visiting fair before giving it a whole region. Reserve free flight until streaming, camera comfort and boundaries can support it.

## 10 · Small adventures worth testing

A short ride should change what the player sees, how they ride or whom they know. Start with one idea from the row that addresses an observed playtest problem. Effort is relative to the existing game.

| Pitch | Smallest useful version | Best time to try it |
|---|---|---|
| **The rain printer** | A shower exposes one set of prints and washes another away. Follow them to the dry side of a hollow tree. The journal retains the sketch. | **Small** · if returning riders rarely leave the road. |
| **Portraits from the saddle** | Frame the white heron, its reflection and the moon together. Use visible framing brackets or auto-compose. Save a deterministic illustrated stamp. | **Small** · if riders already stop to look. |
| **The borrowed bridle** | A visitor lends you a horse for one short errand. Learn its special route before deciding whether to pursue the unlock. | **Medium** · if players stick with one horse because switching is unclear. |
| **Two riders, one promise** | Meet Idris halfway through an endurance ride. Choose whether to lead into the wind or draft behind him. Swap at a gate for a clean relay. | **Medium** · if players want more company between races. |
| **The midnight market** | A barge docks at a discovered post. Use gold and an earned dye to commission a reversible tack lining. Let riders summon the barge again from the jetty. | **Small** · if gold and dyes lose their appeal. |
| **The broken post road** | After a storm, carry a coil of rope over a ridge. Open a permanent footbridge shortcut. Keep a bypass for players who skip it. | **Medium** · if travel feels repetitive. |
| **Three silks cup** | Race the three Valley courses with one rival carrying points between starts. Save after every heat. A tie shares the cup. | **Medium** · if single races work but rematches do not. |
| **A trail without end** | Chain three hand-checked modules with recovery stops. Change just the order and weather first. End voluntarily at any post. | **Large** · after collision, replay and fatigue tests. |

**Rotation rule** · Pick an eligible encounter on entering a region, keep it until resolved or dismissed and avoid the last two when alternatives exist. No real-world clock should erase a story.

## 11 · What to commission first

A small team can test each decision in sequence. These are rough person-day ranges for a developer familiar with the project using existing art, including basic tests. They exclude final modelling, sound recording, broad device QA and platform review. Re-estimate after the first playable ride.

| Order and effort | Work to hand off | Evidence needed to continue |
|---|---|---|
| **A · Trail survey** · 1–2 days | Ride both proposed stretches in both directions. Plot clearances, view turns, prompt overlaps, recovery and safe stopping shoulders. Capture baseline frame times. | A marked segment with two clear bends and a safe ending. Move the clue if it competes with the heron. |
| **B · The mare** · 4–7 days | Prototype the cue, call, following behaviour, waiting, reunion, lantern, save and assisted route. Skip the optional fork. | Strangers understand how to lead her and finish after a separation. |
| **C · Return visit** · 3–5 days | Add the stirrup, sketch and one Valley discovery. Test on a fresh profile and one that has already completed the Jungle. | Riders remember the clue and choose to visit the bridge. |
| **D · Rival route** · 4–7 days | Author Nia’s trace, validate sectors and recovery, add practice and a second letter fragment. | Riders can explain a time loss and make a different next attempt. |
| **E · Coastal model** · 6–10 days | Block out the bay, two tide states, wreck access, lookout, journal and safe reload. Use temporary material colours and simple silhouettes. | Both routes are understandable, enjoyable and reachable in either order. |
| **F · Art and release** · scope after E | Complete the beacon finale, weather, tack, adaptive audio, accessibility, QA and packaging. | Compare real devices against the baseline. Review the full candidate separately from Basic. |

**Decision budget** · A + B takes roughly 5–9 person-days. A through E totals 18–31 before final art. If time is tight, finish A–C for a complete story across two existing regions. Expand the coast only after one bay earns it.

## 12 · Protect existing riders

The highest technical risks are a lost save, a replay that leaves the trail and a heavier first load. Resolve each with one small test before multiplying content.

### The save budget is already spoken for
[Profile](../../src/progress/profile.ts) currently validates four horse names and bond arrays, three race slots and fixed Jungle masks. [Journal](../../src/progress/journal.ts) accepts three traces of up to 8,004 characters each. [Save](../../src/progress/save.ts) caps the primary **and** backup together at 64,000 bytes.

Three full ASCII replays in both copies take **48,024 bytes** before JSON and progression. A fourth in both copies would take the total to **64,032 bytes** before anything else. Ship Nia’s recording with the optional course. Store the player’s new best and sectors as integers. Budget future personal recordings separately.

### Implementation sequence for the development build
**1 · Data.** Introduce a small, validated adventures record keyed by stable IDs. Default absent entries. Keep 14-bit story completion and Phantom eligibility unchanged. Test old and full saves, truncated backups, blocked writes, account switches and replayed rewards. Require an explicit migration before changing horse array lengths.

**2 · Ride.** Keep the encounter state machine separate from [Expedition](../../src/jungle/expedition.ts). Let one context own Neigh and captions each frame. Defer while a local challenge or bridge recovery owns input. Feed one direction to [ear motion](../../src/view/headMotion.ts), caption and sound. Reset it on travel, restart and camera changes as appropriate.

**3 · Course.** [Trace](../../src/race/trace.ts) records distance and lane. Free riding needs a projection onto the correct road segment. Limit search to adjacent sectors and check swept crossing direction. Version recordings by route, rules and tide. Discard incompatible ghosts, preserve earned prizes.

**4 · Loading.** Keep new scenery out of Basic. Load the bay on region choice, release old scene resources and test repeated round trips. Preserve remaps, touch, comfort, mute, assisted dwell and the transparent central message treatment. Keep the standalone build playable offline.

## 13 · How to tell if it works

These are proposed decision thresholds. No new playtest has taken place. Start with ten unfamiliar riders split across keyboard and touch, with five trying muted play first. Include players who rely on captions or reduced motion. Observe the first attempt without coaching.

| Check | Proposed threshold and response |
|---|---|
| **Notice** | Start on the Moonfen exit. At least 7 of 10 notice the mare before the second bend. If they miss her, move the silhouette into the sight line and retest before adding a marker. |
| **Understand** | At least 8 of 10 can explain how to make her follow and 4 of 5 muted riders finish. If they chase her, show her take one step when the player turns away. |
| **Recover** | All ten can reunite after sprinting ahead, leaving or restarting. Zero duplicate rewards, lost existing items or trapped horses. Any failure blocks release. |
| **Remember** | At least 6 of 10 use the stirrup clue to revisit the Valley in a later free-choice session. Ask what they expected to find. Improve the sketch if they misunderstand the destination. |
| **Race** | Of ten riders trying Nia, six voluntarily try again. Reject wrong-direction finishes and skipped gates. Compare each ghost against its source at both bends. |
| **Coast** | Eight of ten can predict which entrance opens next. Test five at each starting tide. Everyone must have a dry exit and a safe reload. |

### Engineering release checks
Use fresh contexts and the same profile as the [9.4 report](../reports/P09.4.md). Its five-run throttled medians were 9.417 s to ride and 2.818 s to grid. Re-measure the current branch first. Target under 10 s and 3 s respectively, then check individual stalls. Aim for 60 fps on the reference desktop and 30 on modest hardware.

Run type checks, unit, browser, Basic and SDK preview suites. Ride ten Valley–Jungle–coast cycles and check for retained scenes or growing memory after warm-up. Compare controller response, first-person sight lines and captions across quality levels.

> Count voluntary returns separately from prompted tests. These small samples guide iteration. They cannot establish population retention.

## 14 · What the evidence changes

These references informed the choices above. The proposed quests, timings, costs and thresholds are design judgments. Comparable games demonstrate possibilities. They do not predict Wildrein’s results.

### The rider and the horse
**Attention.** [Wathan and McComb, Current Biology](https://pubmed.ncbi.nlm.nih.gov/25093554/) found that masking eyes or ears disrupted how horses used another horse’s attention. This supports animating several signals together. Whether people understand the animated cue needs its own test.

**Bond.** [Star Stable’s design team](https://www.starstable.com/en/article/blog-may-horseprogression-2023) describes learning skills together as a way to express the bond. Let Wildrein’s existing ranks change greetings and calls. [Xbox accessibility guideline 103](https://learn.microsoft.com/en-us/xbox/accessibility/xbox-accessibility-guidelines/103) supports pairing important audio with visual equivalents.

### Discovery and competition
**Curiosity.** [Gómez-Maureira and colleagues](https://doi.org/10.1145/3474698) studied 254 players. The exploration effect of spatial patterns varied with goals and compensation. Test an unmarked encounter before announcing a prize. The [Outer Wilds GDC talk](https://www.gdcvault.com/play/1027008) suggests using what a rider learns in one place to raise a question about another.

**Route choice.** [The Legend of Khiimori](https://store.steampowered.com/app/2697000/The_Legend_of_Khiimori/) links horseback deliveries and waystations. Make one breakable cargo run optional. [Forza’s training ghost](https://support.forza.net/hc/en-us/articles/360005424113-FM7-Rivals-and-Leaderboards) suggests a repeatable pace reference for Nia.

**Water.** [NOAA’s tide explanation](https://oceanservice.noaa.gov/facts/tides.html) and the [National Trust’s Northey Island causeway](https://www.nationaltrust.org.uk/visit/essex-bedfordshire-hertfordshire/northey-island) inform a route that appears with changing water. Immediate switching at a lookout is a game convenience.

### Distribution and original brief
[CrazyGames launch requirements](https://docs.crazygames.com/requirements/intro/) distinguish Basic from Full selection. Recheck the [technical limits](https://docs.crazygames.com/requirements/technical/) and [Data Module integration](https://docs.crazygames.com/sdk/data/) in Preview. Keep Basic ad-free. On the portal, test guest and account progress with the configured module.

**Wildrein game concept.pdf** · pp. 5–8 for worlds, 13–20 for bonds, races and progression, 23–29 for delivery, 30–31 for the return to the Valley.
