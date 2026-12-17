# Saltwind · Nia’s Last Delivery

## How to ride

From the Jungle gate open the field map and pin the east road. Turn south toward Moonfen, then follow the clay east. With steering assist on, hold forward on the road. Steering still takes priority. Once Reedwatch is discovered the invitation stays in the field map, even on an older save. The Empty Saddle is optional.

![The southern sweep during an offline playtest](nia-reedwatch.jpg)

| Ride | What to try | What changes |
|---|---|---|
| Practice | Start at Reedwatch or roll into either bend. Stop for a moment and watch Sorrel wait. | No rewards or record changes. |
| Sealed letter | Hold forward to start the countdown. Pass between twelve pairs of flags in sequence. Save a run for the climb. | Finishing earns the letter, the torn silk, 35 gold and 60 XP. A first win earns a toggleable cuff, 20 gold and 30 XP. |
| Return post | Take the lens back over the same road. Keep a steady pace after a hard landing. | The last lamp answers. First delivery pays 20 gold and 30 XP. The best return time stays separate. |

Use the field map to resume, recover, practise or leave. **T** recovers at a gate while the duel clock keeps running. **R** restarts. At the finish release forward. Let the horses settle together or ride on. The field map keeps the letter. The rail at Stable Rise remembers the original partner and the splits of the fastest completed duel.

## Course and behaviour

The outer road measures 1,079.38 m between the shelters. The course samples the actual terrain and traverses it in either direction. At roughly 240 m the road is 26 m below the world origin. It climbs to about 26 m above the origin, descends, then rises again before Honeycomb Pass. The survey test checks five lines across the road in each direction with the real shelters and trees.

Sorrel runs a repeatable sequence of steering and pace decisions at 60 Hz through the same horse controller as the player. He can overlap another horse safely. Only practice lets him wait. No player position, camera, or lead is used to change his speed in the duel. His ears and Nia’s glances respond to the other horse. He pushes early, regroups at the southern turn, then spends most of his reserves on the eastern descent. The rider sees the cost on the climb.

| Assisted run with Sienna | Finish |
|---|---|
| Forward without sprint | 87.92 s |
| Hold sprint throughout | 85.88 s |
| Nia and Sorrel | 85.33 s |
| Sprint from 943 m | 84.83 s |

These are deterministic test rides on the authored line. Steering and other mounts can change the outcome.

## Research and design choices

- [Pacing in Thoroughbred races](https://pmc.ncbi.nlm.nih.gov/articles/PMC3391435/) motivated the separation between the early surge and the final effort. The game uses its own stamina rules. There is no simulated drafting bonus.
- [Fatigue and stride parameters](https://www.sciencedirect.com/science/article/pii/S0737080621000770) informed the shorter, slower stride as Sorrel eases. Hoofbeats follow distance travelled. The head and rib movement after the run are stylised recovery cues.
- [Curve running and limb inclination](https://pmc.ncbi.nlm.nih.gov/articles/PMC7771664/) informed a restrained turn lean driven by speed and yaw rate. The rig banks before the foot placement pass.
- [Visual indicators of attention in domestic horses](https://pmc.ncbi.nlm.nih.gov/articles/PMC4123162/) informed Sorrel’s ear swivel and head turn when another horse draws close. The animation conveys attention without assigning a fixed emotion to one ear position.
- [Training ghosts in Forza](https://support.forza.net/hc/en-us/articles/360005424113-FM7-Rivals-and-Leaderboards) informed the separate practice ride. Its quieter visual treatment and forgiving retries let a player study a line without risking a delivery.

## Verification

Run `npm run typecheck`, `npm test`, `npm run build` and `npx playwright test tests/delivery.spec.ts`. The offline browser test rides from the Jungle gate, pauses mid-duel, finishes on each side of Nia’s time, carries the lens back, reads the joined sketch and reloads the stable. It advances several fixed ticks per rendered frame. A touch test uses a held joystick gesture in landscape Chrome. Test the feel on physical devices and watch unprompted riders before drawing conclusions about player attachment.
