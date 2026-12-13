# CrazyGames  /  From first click to first eligible ad

**Planning snapshot · 13 December 2026.** Recheck official requirements and the portal form at packaging, before submitting and before enabling revenue. An accepted Basic build has no guaranteed promotion, earnings or ad fill. No portal action has been taken.

## Product decision

Package the vanilla web game as **HTML5 with CrazyGames SDK v3 from the Basic candidate onward**. Keep the platform adapter mockable starting in P1. Even though Basic allows an SDK-free game, the SDK path lets us measure the real initial load independently of total content, use a consistent save provider and test lifecycle issues before Full. Revenue sharing starts only with eligible Full Launch ads. [Launch requirements](https://docs.crazygames.com/requirements/intro/) · [FAQ](https://docs.crazygames.com/faq/) · [SDK setup](https://docs.crazygames.com/sdk/intro/)

### What to ship into each environment

| Environment | Enabled | Must be absent or fail closed |
|---|---|---|
| Local review | Fake platform, local save fixture, injected success/error states, frame recorder | Real ad traffic, account prompts, external analytics |
| Basic candidate and Basic live | HTML5 SDK, legitimate play events, settings, Data module, guest flow, registered user identity if present | Ad requests, offers, inert reward buttons, third-party ads and ad-dependent progression |
| Full rehearsal | Local doubles or approved platform test mode for the exact callback matrix | Production promotion while eligibility is unknown |
| Eligible Full release | Explicit build flag plus platform eligibility, QA-approved SDK integration and optional rewarded placement | Any fallback ad network, surprise offers, duplicate claims, advantages in Classic |

### Packaging and QA limits

Per the [technical requirements](https://docs.crazygames.com/requirements/technical/), with [gameplay rules](https://docs.crazygames.com/requirements/gameplay/) and [mouse guidance](https://docs.crazygames.com/resources/mouse-control/). Sizes in decimal MB. Project limits are deliberately tighter.

| Check | Platform | Wildrein exit check |
|---|---|---|
| First load | ≤50 MB, ≤20 MB for mobile homepage eligibility. With SDK, through first valid gameplay start. Without SDK, total file size is used. | ≤8 MB downloaded to first usable ride on the primary cold test, including startup code, decoders, initial assets and requests already in flight. Keep a second report of raw files and portal-reported size. |
| Package | ≤250 MB with SDK, ≤1,500 files | ≤100 MB unzipped and ≤450 files including runtime decoders. Compare ZIP, extracted, transfer and portal readings separately. |
| Loading | Dynamic files can be staged. External loads face additional QA. | Root `index.html`, Vite base `./`, relative bundled references. Only documented platform script external by design. Test under a deep iframe path with no sibling files, no development server and blocked non-platform origins. |
| Display | Readable at DPR 1 in an iframe. Platform supplies fullscreen. | Boot and finish each flow at 821×462, 907×510, 1077×606, 1216×684, 1280×720, 1366×768, 1536×864 and 1920×1080. Test 800×450 and 1080×607 touch layouts. No custom fullscreen button. |
| Input | Consistent game physics across high refresh rates. Keyboard/mouse and touch when supported. | Verify 30/60/120/144/165 Hz, lock on gesture, visible pause on unlock, no stuck acceleration, drag-look fallback. Use portal device information with an override. |
| Content | Original material, English, PEGI 12 fit, restrictions on cross-promotion. Full expects immediate play or at most one necessary click. | First view already mounted. One gesture for lock and audio if necessary. No splash menu, third-party login, external commerce or links in ride. Review title, credits and every asset’s provenance. |
| Devices | Chrome and Edge are baseline. Safari and 4 GB Chromebook issues can limit availability. | Profile actual devices. Desktop launch may proceed without advertising mobile support if real touch hardware fails. Inspect low-tier visuals before submission. |

**Load experiment.** Use five clean navigations at 10 Mbit/s down, 80 ms RTT, 1280×720 on the recorded integrated adapter. Disable cache, preserve network logs, log first drawn frame, first usable input, first response and SDK event as separate timestamps. Test the game's boot latency independent of time the tester spends deciding to click. An 8 MB payload alone takes 6.4 s at line rate. Target median under 10 s to usable control and no run over 12 s. A second 5 Mbit/s pass exposes slow connections, where 8 MB alone costs 12.8 s. Test a ≤4 MB fallback by dropping distant textures and music, with the same course and controls. No premature gameplay event to improve a metric. [Loading guide](https://docs.crazygames.com/resources/getting-to-the-first-frame/)

## Platform lifecycle

Use the [Game module](https://docs.crazygames.com/sdk/game/), [Data module](https://docs.crazygames.com/sdk/data/) and [account guidance](https://docs.crazygames.com/requirements/account-integration/).

1. Load the official v3 script in the portal build and await `SDK.init()` in parallel with the starter pack. Read settings and current profile before enabling persistent changes. Continue as guest when no account is present. With an SDK failure, provide a visible retry and temporary play with saving marked unavailable. Never overwrite an unknown slot with defaults.
2. One owner computes active gameplay from controllable roam or race, document visibility, focus, menus, loading and blocking overlays. Emit `gameplayStart()` only on an inactive-to-active edge and `gameplayStop()` on the reverse. Loading signals are optional. Do not double-count seamless roam-to-race transitions. Freeze sim and clear pressed keys when interrupted. Resume via deliberate input after lock loss.
3. Apply `muteAudio` first and subscribe to setting changes. Effective mute is platform mute OR player mute OR inactive tab OR active video. The ad request alone must not silence existing result music. Recheck iOS audio resumption on a gesture. Detach listeners at disposal.
4. Use one store per build. On CrazyGames use SDK Data for both guests and accounts, with the Progress Save option enabled in the portal. No parallel IndexedDB copy of progression. Retrieve, validate and migrate before writing. Separate user identities on auth changes. Invalidate pending writes and old reward callbacks, then reread SDK data. Guest-to-account transitions can load pre-existing cloud progress. Do not sum balances. No separate server, email login or forced registration.
5. Store compact versioned progress, primary plus last verified backup within a **64 KB combined project cap**. The SDK documents a 1 MB limit and debounced writes. Save at race settlement, relic claim, purchase, mount change and safe checkpoints. A successful local call does not certify a cloud flush. On store failure preserve the last good revision and pending in-memory claim, show a save warning and retry safely. Verify reload, account switch and a second device in Preview when available.
6. Avoid extra personal data collection. Use opt-in supervised playtests with local anonymous counts, plus native portal statistics after launch. Do not assume the platform records custom tutorial milestones. Review privacy obligations if new collection is introduced.

## Basic Launch experiment

The [Basic Launch guide](https://docs.crazygames.com/resources/basic-launch-metrics/) describes a 7–21 day test, ending once both 7 days and 500 plays have been reached or at day 21. For a new launch after 23 November 2026 the guide names four metrics. Its examples below are **directional comparisons**, never pass marks. Use the dashboard’s [metric definitions](https://docs.crazygames.com/resources/data-dictionary/).

| Metric | Guide example | First design lever | Countercheck |
|---|---|---|---|
| CTR, clicks / impressions | Top fifth within category | Legible ears, red sail, rival against light. Test a second cover with the ford. | If clicks rise but conversion falls, compare the actual first screen to what was promised. |
| Gameplay conversion, visits reaching ≥1 min | 80%+ | Reduce cold bytes, avoid a mandatory menu, offer a bypass at the first jump. | Separate failures to load from players leaving after mounting. A first input is not a one-minute play. |
| Average play time per play | 10+ min | Fast rematch, distinct racing and exploring paths, a nearby first unlock. | Check both explorer and racer playtests. Do not count forced waits as engagement design. |
| D1, new players back exactly one day later | 10–15% | Save the visible horse, leave a hand-drawn clue at the stable and offer a rotating trial with no missed-day penalty. | Verify persistence and distinguish full cohorts from partial days. |

Before Basic, run two independent rounds of six first-time riders if available, including keyboard, reduced-motion and touch users where possible. Record seconds to first intentional turn, meaningful choice by 60 s, successful recovery, second voluntary activity and next-day recall. Target ≥5/6 steering without coaching, ≥4/6 choosing an activity by 60 s, ≥4/6 voluntarily beginning another activity and zero trapped states in the final round. Small samples indicate problems, not predicted KPIs. If testers are unavailable mark the gate unverified.

During Basic, record version, platform, build date, denominators and changes daily. Fix broken play or saves immediately. Otherwise change one hypothesis per build, compare like devices and sufficiently mature cohorts, and retain a rollback ZIP. If Full is declined, address the observed constraint before expanding. Do not auto-restart a launch test.

## Monetization after selection

Start with a **single optional rewarded placement** on the results screen after a second completed race or a substantial exploration quest. First show and persist the full normal reward. Example offer is a *Sunthread* bridle dye, otherwise obtainable for 60 earned gold. Provide equal weight and immediate access to **Watch ad for Sunthread**, **Use 60 gold** and **Continue**. Display the gold balance and clear eligibility. No purchase on a mistaken tap. No offer if already owned, ad availability is disabled, save state is unresolved or the cooldown applies. Proposed local cap is one offer per 10 minutes, at most two per play. A second equivalent cosmetic can rotate once the first is owned. No banners, midgame interruptions or paid stats in the first Full experiment.

[Advertisement rules](https://docs.crazygames.com/requirements/ads/) and [video API](https://docs.crazygames.com/sdk/video-ads/) inform the following transaction test.

| Event | Required transition and observable result |
|---|---|
| Decline, missing SDK, ad blocker or Basic build | Continue normally with all normal rewards. No disabled dead ends. |
| Explicit selection | Create a unique offer ID tied to the current profile and result. Block all controls and pause from request until terminal callback. Make one `requestAd("rewarded", callbacks)` call. |
| `adStarted` | Add video mute. Preserve user and portal mute bits. |
| `adFinished` | If this is the active unsettled offer for this profile, grant once, persist the claim with inventory, display receipt and leave results interactive. Never grant gameplay stats. |
| `adError`, no fill, cooldown or synchronous exception | No bonus. Remove the video mute reason, return controls to results and keep the ordinary reward. No immediate second request. |
| Duplicate callback, focus loss, changed account, failed save | Ignore stale grants. Maintain independent pause reasons. Retry unsaved valid claims in memory without replaying an ad. Do not declare a durable award before the write succeeds. If the SDK never returns, diagnose in QA, never synthesize success or run over a live ad. |

Judge this experiment using actual portal revenue per 1,000 plays, completed rewards where measurable, repeat play, gameplay conversion, D1 and save errors. Compare like cohorts. Disable the placement immediately for lost progress, blocked play or duplicate grants. Evaluate a later natural-break midgame placement only if the first test is healthy and the current platform rules allow it. Never request ads on navigation, during a ride or in a clue reveal. No projected earnings without traffic, geography, fill and actual payout information.

## Submission package

- [Cover and video specifications](https://docs.crazygames.com/requirements/game-covers/) call for 1920×1080 landscape, 800×1200 portrait and 800×800 square covers. Compose separately. Keep to the title, no borders, store marks or promotional claims. Check at thumbnail size. Use the actual released horse and setting.
- Produce two genuine 15–20 s, ≤50 MB gameplay previews, landscape 1080p 16:9 and portrait 1080p 2:3 per current portal guidance. Reframe from the game. Storyboard a cover match, bridge gallop, fence, shoulder-to-shoulder finish and the crossing. No cursor, black bars, fast-forward or features missing in that build.
- Include English title, description, controls, tags, orientation, devices actually verified, content disclosures, rights ledger, build digest and recovery ZIP. Run the portal preview with Progress Save correctly selected and record issues. Review payment and publisher setup through the owner’s account before monetization.
- Public upload, publishing, accepting terms and changes to payout information remain separate owner decisions. None is part of this planning report.
