# Phase 9.2 · The first minute and the next ride

**Proposed scope for Basic Launch** · [Evidence and screenshots](../reports/P09.2-audit.md) · [Play the unchanged 9.1 build](../../output/Wildrein-Phase-9.1.html)

## Decision

Prioritize two issues before refreshing the submission. Make first input responsive with sound enabled, and make a failed jump easy to recover from. Next, give players a better reason to ride again. Keep Emerald Valley, the three courses, five rivals, four horses, river mystery and stable. Defer new modes, biomes, a larger roster, multiplayer and monetization work until the Basic Launch results.

The [CrazyGames Basic Launch guide](https://docs.crazygames.com/resources/basic-launch-metrics/) now evaluates four signals for a new launch. Conversion means reaching a minute of play. The guide describes strong examples around 80% conversion, 10 minutes per play, 10–15% next-day retention and category-relative top-fifth click-through. These are reference points, with no guaranteed admission score. Basic has [no monetization](https://docs.crazygames.com/requirements/intro/). Keep the current ad-free integration and automatic portal measurement.

## Work order

### 1 · First input and scene loading — required

**Why** — With sound on, the first W press blocked the next frame for roughly half a second. The throttled startup reached 17.16 seconds. The initial download is already small.

- First add local-only timing markers for request, assets ready, valley construction, first frame, first movement, audio initialization and race grid. Measure fresh and repeat sessions separately.
- Keep AudioContext activation inside the user gesture. Prepare one usable dirt hoof sound immediately, schedule remaining variants in small batches and use a related ready sound if needed. Remove the synchronous catch-up loop in playback. Preserve existing audio pitch, mix, mute, captions and accessibility settings. Verify quick switches to race, pause and stable while the queue is incomplete.
- Build the immediate road, visible hazards, horse and distant silhouettes first. Stage off-camera trim, grove detail and distant structures. Compare prebuilt static batches with time-sliced construction. Reuse the existing geometry and art. Keep collision data ready and prevent visible pop-in at the first pool and bridge.
- After the player has control, prepare common rider geometry when there is spare time. On a race request, show immediate feedback, stage the selected grid and keep the countdown stopped until all six riders are visible and interactive. Cancel obsolete work on exit. Profile [Three.js asynchronous shader compilation](https://threejs.org/docs/pages/WebGLRenderer.html) before retaining it. Avoid constructing all three tracks at boot. See [browser task scheduling](https://web.dev/articles/optimize-long-tasks).

**Proposed internal targets** — Ten cold runs per test condition. Target median ride-ready under 5 seconds locally and under 10 seconds on the audit throttle. Aim for first-input-to-next-frame p95 below 100 ms locally and 200 ms throttled across at least 20 fresh inputs. First grid target under 2 seconds locally and 4 seconds throttled. Measure actual movement alongside the timing marks. Keep estimated site transfer under 4 MB. Report misses honestly. Never advance SDK events to improve the timer.

### 2 · First-ride recovery — required

**Player experience** — The road remains visible. The rider sees one useful action at a time. Race, map, stable and mystery remain accessible without a forced tutorial.

- Give the first pool a timing cue tied to the actual takeoff window. Use the existing arrow, obstacle silhouette and jump highlight. Above all, avoid an early instruction that sounds like “jump immediately” before the horse is in range.
- On refusal, replace the 0 m marker and destination buttons with a persistent **Split Rail · Retry jump** action. Keep steering away or backing up available. Restore the ordinary destinations on exit from recovery. Keep the same 43 m approach and earned progress. If the rider is already holding forward, either preserve that one intentional action during retry or clearly request release and re-press. Always clear stale inputs after blur and pause.
- After two refusals at the same rail, offer a wider guided approach with an earlier anticipation cue. Keep jumping player-controlled. Give the rider the original clean-pass credit only for a valid clearance. No extra rewards for retries.
- Keep first person as the default. Preserve the instant home-line finish even below 60 seconds. Show clean count, earned reward and one next choice. No forced delay, automatic race or blocking cutscene.

**Acceptance** — Test first and return approaches at 30, 60 and 120 Hz across 0–500 ms input delays. Aim for a clean 350 ms response on both directions at normal pace. Slower responses must have a clear recovery. Verify two retries, stuck-forward recovery, off-trail rejoin, remapped keys, mirrored touch, large HUD and no duplicate marks. Check rectangle intersections, including partial overlaps, at every [priority iframe size](https://docs.crazygames.com/requirements/gameplay/). Use the [in-play onboarding guidance](https://docs.crazygames.com/requirements/quality/).

### 3 · Race decisions and return visits — high priority

**Preserve the first win** — Keep Red Sail approachable and Alba available for any finish. Give the next ride a clear promise. Offer two short labels on the existing results screen, for example “Ride Alba · Two Banks · 1 lap” and a secondary choice for Millwheel. When a daily rival or a near personal best is relevant, prioritize that goal. Keep rematch one action away and make the river easy to find once the player has raced. Compare the one-lap option with the current order in playtests before changing the default.

**Make skill visible** — Show one outcome-based observation, such as “0.8 s from silver” or “Best final stretch”. Keep the secret riding sequence undisclosed. Use existing split data where possible. Hide comparisons for missing records. Distinguish a time medal from finishing position. Avoid another permanent HUD meter.

**Tune with evidence** — Run paired seeds for forward only, holding sprint, clean timing, one miss, alternating misses and varied timing across all horses. Investigate Millwheel's second lap, rival recovery and mistake rates first. Try a small change to rival consistency on the later courses. Retain distinct rider styles, fair starts, reachable daily opponents and credible overtakes. Avoid hidden catch-up boosts. Target fewer than half of Millwheel wins with six misses over 32 matched seeds, while clean varied riding remains reliably competitive. Check winning margins and passing opportunities alongside wins. Preserve existing personal bests and replays. Revert tuning that makes better inputs slower.

**Give the bond a visible payoff** — A perfect ride already reaches Heartwood. Preserve earned marks and ranks. Show the actual rank-up and embroidered tack on the home card, then invite riders to see Sienna in the stable. At the last rank, replace generic growth copy with a meaningful result. For returning riders, surface tomorrow’s named duel or next ribbon once at a natural stopping point. Keep missed days penalty-free. Refresh an open journal on UTC rollover without changing a race already on the grid.

**Acceptance** — Compare fresh, partially complete, fully unlocked and older profiles. Verify stable → race, home → race, podium → new horse, rematch, ghost playback, river recovery, UTC rollover and storage failure. Preserve exactly one payout per completed race. No forced detours.

### 4 · Launch decision and creative brief

1. **Real players.** Recruit 6–8 first-time testers when available. Give no coaching for the first minute. Observe whether they move within five seconds of readiness, recover after a miss unaided, choose another activity and can name a reason to return. Record where they hesitate. Treat repeated confusion from two independent players as a reason to revisit the relevant screen. Ask for a voluntary next-day replay. This small sample cannot estimate portal retention.
2. **Devices.** Keep the existing desktop-landscape target. Repeat local Chrome and Edge runs, sustained Adaptive and Safe performance, WebGL loss, rapid menu switching and ten race–stable–river cycles. Compare memory after warm-up. Seek stable 30 FPS on representative low-end hardware. Verify a 4 GB Chromebook separately and test physical touch devices before enabling mobile. Follow the [technical requirements](https://docs.crazygames.com/requirements/technical/).
3. **Portal rehearsal.** Run the isolated SDK preview and verify guest/account separation, temporary storage warnings at reward time, save retries, audio mute and genuine gameplay start/stop edges. Keep the existing [SDK Data module](https://docs.crazygames.com/sdk/data/). No new tracking service. Use the actual portal preview after a separately authorized refresh to check cross-device progress and iframe behavior.
4. **Click-through.** Later, compare the current first-person pack composition with a tight three-quarter view of Sienna clearing a rail beside a rival, red sails visible behind them. Check title and horse readability at thumbnail size. For an 18-second preview, start with the matching cover, show a jump and duck in first person, cut to a chase-camera overtake, then finish on a river reveal. Use genuine gameplay at normal speed, silent, in both orientations. Follow [cover and preview requirements](https://docs.crazygames.com/requirements/game-covers/). Evaluate recognition before export and CTR alongside conversion after release.
5. **Separate refresh.** Only after the owner's instruction, update the listing, controls, font notices, asset record and creative files. Carry through both [DM Sans](../../src/ui/assets/dm-sans-OFL.txt) and [Fraunces](../../src/ui/assets/fraunces-OFL.txt) notices for unambiguous attribution under the [OFL](https://openfontlicense.org/open-font-license-official-text/). Verify the new archive independently before upload. Leave the current ZIP, covers, previews and Phase 9 HTML intact throughout 9.2.

## Stop point and review

Commit each implementation step separately, compare with 00b2206 and report the measurements. If schedule is tight, prioritize steps 1 and 2, then test the existing race order with people before broadening the balance changes. Stop after the development candidate and review. No package generation, submission or Phase 10 work in this plan.

After launch, use the daily dashboard. The current guide describes at least seven days and 500 plays, with a 21-day maximum. If CTR is weak, test artwork first. If clicks are strong but conversion is poor, examine startup and the rail. If sessions end quickly after a good first minute, investigate the podium transition. If playtime is strong but few return, check saves and the visibility of tomorrow’s goal. Change one major variable at a time where practical.
