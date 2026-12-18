# The Rain Below · Lost Sun, second ride

## Adventure plan

1. Break up the long ride after the first clock. Let the horse listen to an approaching herd. Show a calf following adults toward an old well. Make it possible to leave the main path on horseback, including for letter detours. The chart remembers the discovery even if the rider keeps going.
2. Turn the hidden well into a ride through a buried water gallery. Use light, chimes, names and unhurried controls to teach the three sluices. The player can replay the pattern and retry individual notes.
3. Let gravity carry a visible surge of water down the second stretch. Jump ropes of reeds and duck low cloth. A mistake slows the horse. The water can win without locking anyone out of the story.
4. Give the last hour of water to the wild spring or the caravan garden first. Remember that choice and the first horse, including for players who have already finished supper. The garden and trough bring people back to the same table. Leave the winter post open for the next chapter.
5. Test both choices, interrupted progress, failing and improving a time, early calls, touch, off-route travel and horse changes. Play through the original road and check the new route in the offline build.

## References and creative decisions

[UNESCO on the Persian qanat](https://whc.unesco.org/en/list/1506/) describes gravity-fed tunnels, reservoirs and mills. Use a descending causeway, working wheels and a cistern. The large vaulted riding hall is invented.

[UNESCO on the aflaj of Oman](https://whc.unesco.org/en/list/1207/) connects water sharing with astronomical observations. The [nomination dossier](https://whc.unesco.org/document/168885) describes timed shares and sluices. This inspired the question Nell carved into the water clock. Who gets a turn after the last hour? The characters, carvings and puzzle belong to Wildrein.

[San Diego Zoo](https://animals.sandiegozoo.org/animals/oryx) describes groups and single-file travel, and the [Smithsonian](https://nationalzoo.si.edu/animals/scimitar-horned-oryx) describes the scimitar-horned oryx’s neck markings, swept horns and shade-seeking. Animate different stride lengths for a pale calf and two adults. The well is a story location.

[The Delft exploration study](https://research.tudelft.nl/en/publications/level-design-patterns-that-invoke-curiosity-driven-exploration-an/) examines curiosity in different game contexts. Use a moving clue and test whether players pursue it without a stated prize. [Xbox guideline 116](https://learn.microsoft.com/en-in/gaming/accessibility/xbox-accessibility-guidelines/116) addresses time to read UI. Keep the story decision and puzzle untimed, with the timed portion limited to the optional challenge.


## Finding the water road

Choose **Kingdom of the Lost Sun** from the map in the full game. Pass the first clock and look right for [the white horns](../previews/rain-crossing.jpg). Tap **Follow the herd** or press **1**. If you rode past the well, open the sun chart. **Find the white horns** puts a returning rider on the approach. **Enter the hidden well** takes you below after discovery. The blue ribbons on the surface mark separate trails to the three letters. Ride those as detours or revisit them from the chart.

Stop in the brass ring at [the sluices](../previews/rain-below.jpg). The symbols light in sequence. Use the named buttons or numbers, with **4** to repeat. The order stays on screen after the last note. Once the gates open, a recovery lets you skip the puzzle. To hear it again, restart at the sluices.

Cross the blue line to set off [the current](../previews/rain-current.jpg). At the default bindings, jump reeds with **Space**, duck sails with **E** and sprint with **Shift**. The water takes 28.7 seconds to cover the 350 m between lines. The route continues to [the fountain](../previews/rain-fountain.jpg). Halt there to decide who drinks first. Riding it again can improve your record. Only the first choice earns 32 gold and 60 XP.

After both supper and the fountain, choose **Return to Nell** on the sun chart. Ride up to the rug. Tap **Neigh for lanterns** or press **H**. The [lanterns](../previews/rain-lanterns.jpg) change with the number of letters. Come back after finding all three.

## Verification

Build the full offline game with `npm run build`. Run `npm test` and `npx playwright test tests/rain.spec.ts tests/sun.spec.ts`. The normal speed rides use the game clock and keyboard input. The other browser scenarios accelerate simulation steps to cover recovery, both water choices, emulated touch and the return to supper. The logic tests also cover a completed profile from before the water road, switching mounts, wrong notes, repeat rewards and losing the race.

For a first-time player session, watch whether the rider notices the herd, what they think the fourth hour means and whether they choose to ride back to the table. Avoid telling them about the lantern count before the ride.
