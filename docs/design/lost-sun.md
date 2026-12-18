# Kingdom of the Lost Sun · A place at the table

## Phase 5 plan

Nell has recognised the green coat. Who kept returning the dented lunch tin? Start with a pencilled question tucked under the lid. End with the rider deciding who the second place at supper is for. Keep the desert open on fresh saves, give the abbey partner a particular greeting and carry the answer home.

1. Test the route with the actual fixed-step horse. Ride from the caravan gate to three shaded dials. Learn the first crossing in clear weather. Listen to the horse, watch the moving shadow, call as it meets the mark. Let the shadow wait after a sweep. Offer optional departures for three painted wayhouses.
2. Cross blowing sand by the revealed courier lights. Call a riderless stallion out of shelter. Share the last stretch, letting him look back and wait if separated. At the table make a choice that the world keeps. Preserve the names, horse roster and previous adventures.
3. Build the dunes, palm pools, cut stone gorge, post houses and evening court. Contrast lapis inlay and saffron light. Animate weather, wildlife and the stallion. Revisit Brinewick to match the last dial and open the tack vault.
4. Test recovery, absent and invalid saves, changes of horse, alternate answers, repeated visits and missed calls. Ride the built HTML offline with keyboard and emulated touch. Check visibility in the dust, return travel and the saved reward.

## Research behind the ride

* [NIST on early timekeeping](https://www.nist.gov/pml/time-and-frequency-division/popular-links/walk-through-time/walk-through-time-early-clocks) describes reading obelisk shadows against marks. The small clock hands are magical projections, so they can move independently of the real sun.
* [UNESCO’s description of Kharga Oasis](https://whc.unesco.org/en/tentativelists/6067/) connects desert caravan routes to a chain of fortified settlements. Give the player a sequence of water, shelter and mail stops with distinct silhouettes. The kingdom and its customs are fictional.
* [National Weather Service dust workshop](https://www.weather.gov/media/psr/Dust/2020/1_Rogers_Dust_Storm_Presentation_DustWorkshop2020.pdf) shows the advancing wall and visibility loss of a dust storm. Stage the front before the thickest drift. Keep markers inside the visible range and let the rider stop without penalty.
* [Lampe and Andre on recognition in horses](https://pubmed.ncbi.nlm.nih.gov/22526687/) studied matching familiar humans across senses. Use attention and orientation before approach as animation inspiration. The recognition of the courier signal is fictional.
* [Jason Connell on navigating by wind](https://www.washingtonpost.com/video-games/2020/05/21/ghost-tsushima-game-story-details/) inspired making moving elements useful as directions. Pair audio cues with shape, text and motion as described in [Xbox guideline 103](https://learn.microsoft.com/en-us/xbox/accessibility/xbox-accessibility-guidelines/103).

## Built route and replay checks

The main road measures about 1.35 km along the centreline. Use **V → Kingdom of the Lost Sun** in the full build. Hold forward with riding assistance or steer manually. The first stop teaches stillness. As the hand crosses the bright diamond, press **H** or tap **Neigh**. Sprint bypasses automatic stops. Revisit a letter path from the sun chart. The three letters are optional.

The route runs from [the first oasis](../previews/lost-sun.jpg) through [the storm](../previews/lost-sun-storm.jpg) to [Windbreak and the evening post](../previews/lost-sun-duet.jpg). Listen for three calls by the red pennants. Answer with a neigh while riding alongside the stallion. Missed replies never block [supper](../previews/lost-sun-supper.jpg). The first guest and horse are remembered. **Evening duet** lets the player improve their best result without changing that memory. Visit [Brinewick Fort](../previews/brinewick-fort.jpg) on the sea chart for the saddle vault.

Run `npm run build` before `npx playwright test tests/sun.spec.ts`. The uninterrupted ride uses the ordinary clock. The recovery and emulated touch tests advance additional simulation steps per frame. The logic checks in `tests/sun.test.ts` cover all four mounts, detours, persistence, missed calls, recovery, separation and rewards. Review a first-time player's experience separately. Ask what the horse noticed, what the tin meant and whether they wanted to go back.

## The Rain Below

See [the design and return route](rain-below.md) for the optional adventure after the Brass Hour. The story also works for riders who have already had supper.
