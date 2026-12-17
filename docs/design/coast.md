# Corsair’s Paradise · The lighthouse under the sea

## The question

Why would a keeper turn his light away from a ship? Let the rider begin with the captain’s accusation. Give them time to believe it. Under the ship, count the tracks. Above them, find a sentence the captain could only write after the tide fell. End with Nell wanting her mare to recognise her footsteps.

## Research and decisions

- [St Michael’s Mount](https://stmichaelsmount.co.uk/getting-here/walking/) provides the reference for a causeway that appears at low tide. Keep the crossing in view from the bell. The game compresses the wait to a button press on dry land. A red pennant, the chart, spoken-style captions and the change in the waterline all announce the alternative route.
- [Historic England’s conservation plan for the Anne](https://historicengland.org.uk/content/docs/listing/wrecks/anne-conservation-management-plan-pdf/) describes timbers exposed in the tidal zone. Keep the Daybreak’s ribs fixed. Flood the lower entrance and lift a tethered pontoon beside the deck. The intact upper deck and rideable passage are fictional.
- The [National Park Service on Fresnel lenses](https://www.nps.gov/articles/fresnel-lens.htm) describes concentric prisms and the distinctive flashes of different lights. Repeat the ring motif on the stable glass. Give the coast and the Valley a shared pair of flashes. The [Rock of Ages lighthouse](https://www.nps.gov/articles/000/rock-of-ages-lighthouse.htm) informed the separation of the exposed lantern room and solid base.
- The accusation, rescue, Captain’s log and lettering puzzle are original to Wildrein. The rescue’s emotional reference is Nia’s existing letter. A player who never met her still learns how the small horse survived.

## Route and memory

1. From Brinewick to the ship, the sand route measures about 305 m. Follow the paired tracks, bypass or jump the spar, ride under the beams and turn over the rubbing. Ride out the opposite end to reach the headland.
2. The red pennant route to the same ship measures about 413 m. The raised pier joins the deck through a missing rail. Turn the short ray west. Both interactions require a grounded horse at no more than 2 m/s.
3. From port via Lantern Ridge to the third shutter is about 817 m. Pass the gold light, listen for the latch and watch the hillside after the last gate. Read Nell’s reply in the sea chart. Return to Stable Rise with the glass.
4. Off the route, the skiff rests on sand or floats on its tether. The rider can find the knot at either tide. The letter recognises the horse that accompanied Wren.
5. The optional coast record holds water state, two evidence bits, a dry return post and separate identities for the horse that first lit the beacon and the one that found the skiff. Each clue survives leaving the island. An interrupted shutter sequence starts again from the yard. No real-world time gate, purchase or prior story is required.

## Checks

Run `npm run typecheck`, `npm test`, `npm run build` and `npx playwright test tests/coast.spec.ts tests/delivery.spec.ts`. The riding tests advance the regular controller at 60 Hz. They cover both orders on all four breeds, a wrong shutter, a fast tide request, interrupted evidence and the first mount’s memory. Browser checks use the standalone HTML, offline, with accelerated fixed steps on long stretches. The skiff test starts by the boat and checks four visits for retained geometry and texture counts. Inspect the lookout, wheel, hold and lantern yard from the saddle.

Human playtest questions remain open. Can a first-time rider predict what the next tide opens? Which detail made them reconsider the captain? What sound do they expect to hear at Saltwind?

## Two ways to ride the light

Open the sea chart with **V**. Both optional rides are independent of the lighthouse investigation. The chart sets the tide for the selected ride and restores the free-ride tide, checkpoint and horse when you leave. Neither ride requires completing a previous story.

**Beacon Run** takes its turning questions and flag pairs from the [USEA cross-country walkthrough](https://beta.useventing.com/news-media/news/ride-between-the-flags-with-meghan-odonoghue-a-two-star-turning-question). Cross each pair forward. The low-water route runs about 506 m through seven gates and the ribs of Daybreak. The high route bends inland for about 736 m and nine gates. The light travels by arc length. Its targets are 41.50 s and 66.00 s. The three-second countdown is free. Times and signed splits use simulation ticks, so opening the chart stops the clock. Each course saves its own fastest finish. A miss sends the rider back to the entry side of that gate. Restarting never carries a time forward.

**The sounding road** draws on the submarine fog bells described in [American Lightships, 1820–1983](https://media.defense.gov/2020/Sep/28/2002507185/-1/-1/0/LIGHTSHIP_AMERICAN_HISTORY%201820-1983.PDF#page=119). [NOAA’s tide pool guide](https://oceanservice.noaa.gov/facts/tide-pool.html) informed the low clusters of sea life around the stones. The enchanted trail is fiction. Tidewalker wades on a submerged shelf. Approach four bells, pause near each until its ring contracts, then climb to the Listening Pool. Listen for a reply after calling. Return through the chart to resume at the last bell. A loan changes the displayed coat and riding traits for this excursion only.

## Capture and regression checks

A resolution change after drawing could clear the world behind the HUD. [MDN describes the canvas reset on resize](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/width). Adaptive changes now apply before rendering. The forced-slow-frame test checks the order directly. Browser tests also decode captured JPEGs and check the central scene before replacing the test image. Keep [the reviewed Bell Lookout frame](../previews/bell-lookout.jpg) outside the disposable QA folder.

Run `npx playwright test tests/coast-capture.spec.ts tests/coast.spec.ts tests/watch.spec.ts` after building. Check the light from the ridge, the mare’s position after stopping and Tidewalker’s coat after returning to a different mount. Long runs use accelerated fixed steps. Human playtesting is needed to judge story pacing and challenge.
