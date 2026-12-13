# Wildrein / Riding the obstacles

**Phase 1 extension · 14 December 2026**  
Keep the original survey anchors. Give the rider a choice on the approach, a clear moment to act, and a physical response they can feel even with the HUD hidden.

## Research and design decisions

- [TREC GB’s obstacle sheets](https://trecgb.com/obstacle-data-sheets/) include [low branches](https://trecgb.com/wp-content/uploads/group-1-data-sheets-gatted-obstacles-2026.pdf) and [ridden ditches](https://trecgb.com/wp-content/uploads/group-3-data-sheets-ridden-style-obstacles-updated-may-2026.pdf). Adapt their contrast in movement. For one, the rider folds low while the horse keeps its rhythm. For the other, the horse can leave the ground. Soft leaves, shallow rainwater and cloth allow a recoverable miss.
- The [USEA course design guide, pp. 2–5](https://useventing.com/resources/documents/USEA-XC-Course-Design-Guidelines_2025_final.pdf) emphasizes readable approaches, contrast and time between efforts. Give the rider a clear approach on both legs and a visible way around. Use the road surface for jump cues and an uninterrupted silhouette overhead for ducks. This is a fictional game course. Its dimensions and timings are gameplay tuning.
- Follow [Xbox’s cue guidance](https://learn.microsoft.com/en-us/xbox/accessibility/xbox-accessibility-guidelines/103) by combining the obstacle silhouette with action words, directional glyphs and different sounds. A [single press](https://learn.microsoft.com/en-us/xbox/accessibility/xbox-accessibility-guidelines/107) should cover an entire well-timed duck. Holding extends it. Keep [Comfort mode](https://learn.microsoft.com/en-us/xbox/accessibility/xbox-accessibility-guidelines/117) free of forced roll, shake and speed zoom.

## Layout and timing

The table uses forward distance along the local survey axis. At 18.06 m/s even the shortest interval between actions leaves just over three seconds. The trip back asks for the same skills in reverse order.

| Station | Read | Choice | Consequence |
|---|---|---|---|
| 50 m | Rain pool, glints and dark wet rim | Jump or skim the dry edge | Splash and a short slowdown through the middle |
| 125 m | Oak branch with a low fringe of leaves | Duck or go wide | Brush leaves aside and lose speed |
| 181 m | Red and cream split rail | Jump or take the side track | Horse checks, then back up or reset the approach |
| 251 m | Canvas drying under the millers’ line | Duck under the loose cloth or skirt it | Cloth rustles and costs momentum |

Approach prompts predict the crossing point and use time to contact for the action window. At a gallop, show the obstacle roughly two seconds ahead. Aim to leave the ground near the centre of the jump arc. A tap starts a short crouch with smooth entry and recovery. Keep the two actions distinct. No screen shake on a miss. Give one clean clearance per effort on each leg, with a total at home.

## Execution order and checks

1. Add failing deterministic tests for approach, hits, misses, steering wide, repeated input, airborne duck attempts, both directions and recovery.
2. Bind all obstacles to shared world dimensions. Add rider posture, forgiving input, landing checks, touch controls, cue priority and route feedback.
3. Build small batched meshes and bounded effects. Keep airborne beats silent and use local procedural audio for contact and feedback.
4. Drive an out-and-back with regular controls, record a missed obstacle and recovery, retest the standalone file, run the five-minute browser ride, measure the build and review screenshots and sound. Report here at the Phase 1 boundary.
