# The Empty Saddle

[Play the offline ride](../../output/Wildrein-Forgotten-Jungle.html) · [Belonging in Wildrein](belonging.md)

## Finding Wren

From Emerald Valley press **J** or use the Valley map. At the entrance turn away from the rope bridge and follow the clay south to Moonfen. Take the road west out of the lotus pools, following green ribbons and brass lanterns. Listen for two taps. You can pass by and come back another day.

Stop within twelve metres of the mare. Use **Neigh** (default **H**, remappable, also on touch) or wait quietly. Give her a little room if she shies. Hold forward to ride at her pace. Sprint still works. If you get separated, ride back to her or use **Field map → The Empty Saddle**. With sound muted the caption, ear motion and compass still work.

### Spoilers and save behaviour

1. A chestnut mare stands 142 metres along the western road. Her tag gives her name. She follows, then draws near on the ridge. The first meeting puts her in the journal. The map can return you to her current position during the escort.
2. A torn scarf at metre 416 stops her. Wait until she settles or answer with a call. The quiet option takes 3.5 seconds, or 2 seconds with assisted dwell. Her departure and arrival at the scarf are separate save milestones.
3. Around metre 620 she takes the lead. Bring both horses into the lamp yard at Saltwind. Wren stays here. The first homecoming awards 35 gold and 60 XP. Her journal entry and Nell’s letter are permanent. The 14 original stories, Phantom eligibility, Starwake and horse roster are unchanged.
4. Return on the horse who brought her home. Stand still within 3.6 metres of her for a few seconds. She softens her gaze and lowers her head. Other mounts get a different greeting. No streak, timer or additional reward.

A reload restores the most recent story milestone. Choose Wren in the Field map to resume there. The game stores the partner's stable index, so a changed horse name is reflected in the journal. Existing version 2 profiles without a saddle entry remain valid. The next stable display and coastal story are separate chapters.

## Behaviour and references

- [Wathan and McComb on equine attention](https://pubmed.ncbi.nlm.nih.gov/25093554/) motivated turning the ears, head and gaze together. [Research on social bonds](https://pmc.ncbi.nlm.nih.gov/articles/PMC6262610/) informed quiet proximity and the progression from a cautious following distance to riding side by side.
- [Whinny playback research](https://pmc.ncbi.nlm.nih.gov/articles/PMC5303229/) informed the separation and reunion cues. Wren's answering voice reuses the game's whinny at a different pitch and duration. Brass, cloth and hoofbeats use the local sound banks.
- [Equine gait timing](https://pmc.ncbi.nlm.nih.gov/articles/PMC9657284/) informed the relationship between head movement and footfalls. Wren uses the existing horse rig, ground sampler, stance locks and distance-driven gait cycle. Her attention, flinch, jaw, stirrups, mailbags and drinking pose are animated separately. These are stylised gameplay choices.
- [Ryan, Rigby and Przybylski on motivation](https://selfdeterminationtheory.org/SDT/documents/2006_RyanRigbyPrzybylski_MandE.pdf) informed the choice to let the player initiate and revisit the relationship. Test the emotional effect with real riders before drawing conclusions about retention.

## Verification

Run npm run typecheck, npm test and npm run build. Run npx playwright test tests/wren.spec.ts tests/jungle.spec.ts tests/neigh.spec.ts after building. The offline test accelerates fixed steps and steers from the gate using keyboard events. Isolated touch checks use controlled starting positions and a completed-save fixture. The route tests use the actual surface and obstacles. Review the captures under .cache/qa/empty-*.

For a human playtest, start new riders at the entrance without instructions. Observe whether they find the western road, notice why Wren stopped and return without prompting. Repeat with sound muted and with a different horse. Record any confusion before adding more directions.
