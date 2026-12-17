# The Forgotten Jungle · The outer trails

[Play offline](../../output/Wildrein-Forgotten-Jungle.html) · [See the four regions](../../review/Jungle/outer-trails.mp4) · [Open the chart](../../review/Jungle/outer-map.jpg)

![Moonfen](../../review/Jungle/moonfen.jpg)

## The first detour

Press **J** from Emerald Valley. You arrive facing the old rope bridge. Turn around and ride south along the clay. Stay on the southern branch at the fork. The road descends into water about half a kilometre from the gate. A white heron is waiting among the lotus flowers.

Open **V**, then click or tap the chart to set a compass pin. The dashed line shows the bearing and straight-line distance. It can cross cliffs and rivers. A nearby active story takes compass priority. Ride within nine metres to clear the pin or clear it on the map. The expedition journal remembers discoveries across sessions. The pin lasts for the current visit.

## Design decisions

1. Survey the existing trails with the same collision boxes as the rendered world. Preserve the central route network and add a return circuit with eight spokes. The playable square is 3,072 metres on a side, up from 2,304. The survey measures 35.49 km of spline centrelines, up from 21.41 km.
2. Give each direction a different visual clue and riding task. The [CHI PLAY study of curiosity and spatial exploration](https://pure.tudelft.nl/ws/portalfiles/portal/105030637/3474698.pdf) examines extreme points, unusual objects, visual obstructions and spatial connections. The design uses a high northern ridge, a conspicuous wheel, concealed clearings and multiple ways back. The map names the regions. Journal entries and return points appear only after the rider reaches them.
3. Let the landscape explain the actions. [NOAA's account of mangrove roots](https://oceanservice.noaa.gov/facts/mangroves.html) informed the stilt-root silhouettes in Moonfen. The horse can wade throughout this shallow basin. The glow cycles take inspiration from [National Park Service observations of firefly patterns](https://www.nps.gov/grsm/learn/nature/firefly-flash-patterns.htm). The actual timing is tuned for the rider's controls.
4. Verify all four challenges, missed gates, repeated calls, save compatibility, reward limits and scenery placement, then compare the view from the saddle with the chase camera.

## Expedition notes

| Trail | Action | What changes |
| --- | --- | --- |
| Moonfen, south | Follow the heron's flights. Stop beside the nest for two seconds. | The heron settles among the eggs. |
| Amber Run, east | Start at the southern flags. Weave north through five pairs within 16 seconds. | The gate lights stay lit. |
| Rain Choir, west | Read the numerals and ride the three stone circles in the indicated order. | The monoliths sing and glowing rain falls. |
| Crown of Night, north | Reach the moon dial. Neigh as the moons overlap on two different passes. | The restored eclipse remains in the wheel. |

Each star pays 40 gold and 70 XP once. All four unlock **Starwake**, a luminous trail visible behind the horse in chase view. Switch it on or off in the journal. The eight lantern pavilions refill stamina on first discovery and provide return points. The fourteen original stories, six hidden places and Jungle Phantom keep their own progress.

## Regression coverage

- Check road segments after placing the actual tents, shrines, stilt roots, flagpoles and towers across thirteen seeds. Check all six clue trails and return locations. Keep the tent and campfire on the shoulder. Divert the northern spur around the temple guardian.
- Ride the slalom with each mount through the normal controller. Reject a straight ride, expired clock and missed gates. Check both eclipse calls against a single fixed dial. Verify one award per star and reload the completed profile.
- Verify the field map pin, repeat visits, automatic captions, call button placement and save reload in the offline build. Keep existing valley input and mobile travel coverage.
- Run `npm run typecheck`, `npm run build`, `npm test` and `npx playwright test tests/boot.spec.ts tests/input.spec.ts tests/jungle.spec.ts`. The preview cuts between staged positions in the real game at 30 fps, with HUD and audio omitted.
