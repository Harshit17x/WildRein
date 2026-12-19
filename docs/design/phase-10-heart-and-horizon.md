# Phase 10 · Heart & Horizon — Implementation & Retention Plan

> **For agentic workers:** Execute task-by-task following Test-Driven Development (`test-driven-development`), audio bus standards (`audio-design`), and build isolation checks (`verification-before-completion`). Keep `docs/design/belonging.md` continuity intact across every task.

**Goal:** Transform **Wildrein** from a beloved one-time literary riding experience into an emotionally sticky, personified, musically vivid, competitively replayable, and monetization-ready web game without compromising cozy immersion or existing save/portal constraints.

**Architecture:**
Phase 10 layers eight focused subsystems over the existing TypeScript + Three.js `0.187` + procedural WebAudio core:
1. Non-blocking adaptive streaming music & sidechain ducking integrated into `RideSound` ([`src/audio/ride.ts`](../../src/audio/ride.ts)).
2. First-launch warm welcome + physical horse care/affection (`KeyF` neck pat, barn grooming, apple treats) persisted via backward-compatible `Profile` fields.
3. Extended Gold/XP cosmetic sinks (bridles, pommel charms, braided ribbons, barn decor) rendered directly in the default first-person cockpit (`reins.ts`, `livery.ts`) and Barn (`barn.ts`).
4. Hand-crafted SVG character portraits & unified Dialogue Drawer (`portraits.ts`, `dialogue.ts`) giving faces to Kit, Nia, Tomas, Liv, Idris, Mara, Nell, and the Lighthouse Keeper.
5. Non-punitive 30-day Morning Postbox & Daily Spotlight rotation replacing the static Day 8+ ceiling.
6. Diegetic horse-ear & firefly discovery aids + optional Scout Lantern compass pulse.
7. Competitive `Cadence Flow` precision-clear chain multiplier + multi-world Daily Benchmark Ladder & optional Community Ghost adapter.
8. Strict `basic`-isolated anonymous retention funnel telemetry (`telemetry.ts`), respectful Google H5 Games Ad Placement (`adBreak`) / full-launch CrazyGames `requestAd` adapter (`ads.ts`), and an AdSense-compliant web portal shell (`web/`).

**Tech Stack:** TypeScript (`erasableSyntaxOnly: true`, TS 6), Vite 8, Three.js `0.187.0`, native WebAudio API, CSS custom properties, Node `--test` unit tests, Playwright E2E, Python `tools/portal/package.py`.

**Spec:** [`docs/design/belonging.md`](belonging.md), [`docs/design/expansion-roadmap.md`](expansion-roadmap.md), [`docs/design/phase-9.4.md`](phase-9.4.md).

---

## Global Constraints

1. **Preserve Save Compatibility:** `Save` version remains `2` with additive optional properties in `fresh()` and `valid()` ([`src/progress/profile.ts`](../../src/progress/profile.ts)); serialized `{ primary, backup }` payload MUST stay strictly `<= 64000` UTF-8 bytes ([`src/progress/save.ts`](../../src/progress/save.ts)).
2. **Strict `basic` Portal Launch Isolation:** `npm run build:basic` / `python tools/portal/package.py basic --stage` MUST remain under `5,000,000` raw bytes, allow only `.js`, `.css`, `.gz`, `.webp`, `.bin` under `assets/`/`packs/`, and NEVER contain tokens `requestAd`, `hasAdblock`, `Watch ad`, `adFinished`, `rewarded`, or `rideReview` ([`tools/portal/package.py`](../../tools/portal/package.py)). Gate all Phase 10 ad/music-fetch modules behind `import.meta.env.MODE !== 'basic'`.
3. **Cold Boot Performance Budget:** Keep Phase 9.4 cold readiness under `10 s` and first race launch under `4 s` under throttled loads. Music `.ogg`/`.opus` files, portrait SVG strings (if large), and leaderboard JSON MUST never block `prepareValley()` or `start()`.
4. **Offline Review Compatibility:** `output/Wildrein-Forgotten-Jungle.html` running under `file://` with network disabled (`offline.spec.ts`) MUST render cleanly with zero uncaught console/page errors when `fetch('./music/...')` or ad/analytics endpoints fail.
5. **No Punitive Mechanics or Story Interruptions:** Missing calendar days never resets ribbons/bonds/friendships. Ads NEVER play mid-race, mid-dialogue, during quiet story pauses (`Bellwater`, `Saltwind`, `Hollowwood` mirror pools, `Lost Sun` sundials), or during the first `240 s` of a Day-0 session.

---

## Review Focus (Top Failure Modes to Guard Against)

1. **Offline / Blocked Network Music Fetch:** Under `file://` offline or ad-blocker/worker-blocked contexts, `MusicEngine.play()` MUST catch rejected `fetch()`/`decodeAudioData()` cleanly with zero uncaught promises or console errors, seamlessly leaving `AmbientEngine` audible.
2. **Pause / Focus Loss Silence Contract:** Existing tests (`ride-qa.spec.ts`, `recovery.spec.ts`, `review.spec.ts`) assert audio suspension on Pause, WebGL loss, blur, and portal mute (`portalMuted`). The `music` bus MUST mute cleanly via `worldGate`/`musicGate` without leaking background music while paused, blurred, or muted.
3. **Welcome Card vs Automated QA & `?review`:** Brand-new player welcome ritual (`Key` / click `"Meet Sienna"`) MUST automatically bypass when `?review` query flag is present (or allow immediate dismiss cleanly) so all existing 91 Playwright E2E tests remain untouched and green.
4. **Save Payload Size Overflow (`<= 64000` bytes):** Care logs, postbox history, and atelier unlocks MUST use compact integer bitmasks and capped arrays (`<= 16` recent entries) rather than unbounded text arrays, verified in unit tests with worst-case full-progress saves.
5. **Unwanted Midgame Ad Timing & Accidental Clicks:** `AdsEngine` MUST check `inStoryPause === false`, `racing === false`, cooldown (`>= 180 s`), and require explicit user button click for every rewarded prompt (never piggybacking on `Space`/`W`/`Shift` riding inputs!).

---

## Target Directory & Interface Map

```text
Wildrein/
├── public/music/                 # Seamless ~45-75s compressed OGG/Opus tracks (lazy-loaded, excluded from basic)
├── web/                          # Optional SEO/AdSense editorial sanctuary portal wrapper around index.html canvas
├── src/
│   ├── audio/
│   │   ├── music.ts              # [NEW] Streaming dual-deck crossfade MusicEngine + sidechain ducking
│   │   └── ride.ts               # [MOD] Add music + musicDuck buses, volumes.music persistence hooks
│   ├── platform/
│   │   ├── ads.ts                # [NEW] Tree-shaken H5 Games adBreak + CrazyGames v3 requestAd + cooldown guard
│   │   └── telemetry.ts          # [NEW] Privacy-safe retention/funnel milestone queue + sendBeacon flush
│   ├── progress/
│   │   ├── profile.ts            # [MOD] Optional additive `care`, `atelier`, `postbox`, `ladder` fields
│   │   ├── care.ts               # [NEW] Apples/treats, coat mud/brush state, horse mood/memory strings
│   │   ├── atelier.ts            # [NEW] Unlockable bridles, pommel charms, braided ribbons, barn decor catalog
│   │   ├── postbox.ts            # [NEW] Positive-only 30-day seasonal postcards, daily favors, Frostpeak teasers
│   │   └── ladder.ts             # [NEW] Multi-world Daily Spotlight selector, Bronze/Silver/Gold/Silk benchmarks
│   ├── ride/
│   │   ├── horse.ts              # [MOD] `petTick`, `patCooldown`, `flow` cadence state
│   │   ├── rhythm.ts             # [MOD] Cadence Chain (`flow` multiplier) + stamina/speed clarity
│   │   └── instinct.ts           # [NEW] Proximity ear-swivel trigger & Scout Lantern nearest-secret solver
│   ├── view/
│   │   ├── barn.ts               # [MOD] Dirt/mud layer blend, brush particle shimmer, trophy wall & garland props
│   │   ├── livery.ts             # [MOD] Atelier bridles, mane braid ribbons, visible pommel charms
│   │   ├── reins.ts              # [MOD] First-person cockpit scarf/cuff/charm render + left-hand neck pat motion
│   │   └── fireflies.ts          # [NEW] Soft ambient golden-teal spark wisps hinting off-trail curiosities
│   └── ui/
│       ├── welcome.ts            # [NEW] 15-second warm gate greeting ("Kit left a lantern... Meet Sienna")
│       ├── portraits.ts          # [NEW] SVG gouache/ink portraits + expressions for 8 recurring characters
│       ├── dialogue.ts           # [NEW] Unified non-blocking Story Portrait Card & choice drawer
│       ├── postbox.ts            # [NEW] Journal Morning Postbox tab & optional rewarded parcel hook
│       └── stable/index.ts       # [MOD] Brush/Feed interaction buttons, Atelier tab/sub-panel, Care status
```

---

## Bit-by-Bit Task Plan

### Task 1: Adaptive Music Engine, Bus Routing & Volume Persistence
**Files:**
- Create: `src/audio/music.ts`
- Modify: `src/audio/ride.ts`, `src/input/preferences.ts`, `src/ui/ride.ts`, `src/ui/options.ts`, `src/main.ts`
- Test: `tests/music.test.ts`, `tests/audio.spec.ts`

**Interfaces:**
- Consumes: `AudioContext` + `worldGate` from `RideSound` (`src/audio/ride.ts`).
- Produces: `export type TrackId = 'valley' | 'race' | 'jungle' | 'coast' | 'hollow' | 'sun' | 'reunion'`, `class MusicEngine` (`setTrack(id, intensity)`, `duck(active, db)`, `setVolume(0..100)`, `setPaused(paused, allowLinger)`, `dispose()`).

- [ ] **Step 1: Write unit tests for `MusicEngine` track state, crossfade cancellation & offline silence fallback**
  Verify token invalidation when rapidly switching `valley -> jungle -> coast`, volume dB curve (`gain = v*v`), ducking envelope calculation, and graceful recovery when `fetch()` rejects or `import.meta.env.MODE === 'basic'`.
- [ ] **Step 2: Run unit test (fails before implementation)**
  Run: `node --test tests/music.test.ts`
- [ ] **Step 3: Implement `MusicEngine` & wire `music`/`musicDuck` buses inside `RideSound`**
  - Add `music` slider (`Music` volume `0..100`) to `preferences.ts` (default `70`), `#soundPage` in `src/ui/ride.ts`, and `options.ts`.
  - Connect `music` bus -> `musicDuck` -> `worldGate`.
  - Duck `-8 dB` cleanly (`setTargetAtTime`) whenever `neigh()`, `chime()`, or Story Dialogue plays.
  - Hook `setTrack()` inside `main.ts` across Valley, active `race`/`cup`, `jungle`, `coast`, `hollow`, `sun`, and Barn (`valley` warm low-pass at `1400 Hz`).
  - Gate asset fetches behind `import.meta.env.MODE !== 'basic'` and lazy-cache `AudioBuffer` by `TrackId`.
- [ ] **Step 4: Run `typecheck`, `npm test`, `npm run build:basic` + `package.py basic --stage`, and Playwright `audio.spec.ts` & `ride-qa.spec.ts`**
  Verify pause cleanly zeroes master output (`ride-qa.spec.ts`) and offline builds emit zero errors.

---

### Task 2: Warm Opening Greeting, Neck-Pat (`KeyF`) & Tactile Barn Care Loop
**Files:**
- Create: `src/progress/care.ts`, `src/ui/welcome.ts`
- Modify: `src/progress/profile.ts`, `src/progress/rewards.ts`, `src/ride/horse.ts`, `src/view/reins.ts`, `src/view/motion.ts`, `src/view/barn.ts`, `src/ui/stable/index.ts`, `src/ui/ride.ts`, `src/main.ts`
- Test: `tests/care.test.ts`, `tests/ui.spec.ts`

**Interfaces:**
- Consumes: `Profile`, `Save`, `RideState`, `RideSound`, `barn()` scene picking.
- Produces: `Profile.care?: { apples: number, mud: number, brushDay: number, feedDay: number, pats: number }`, `patHorse(h, sound)` (`+3` calm stamina pulse on `20s` cooldown), `brushHorse(save)` / `feedApple(save)`.

- [ ] **Step 1: Write failing unit tests for `care.ts` validation, award caps & mood text**
  Verify old saves without `care` remain valid (`valid()`), completing races/seals grants `+1` apple (capped cleanly `<= 20`), mud accumulates per jungle/pool/coast run (`0..100`), brushing resets mud cleanly and grants daily bond mark if < rank cap, and save size stays tiny.
- [ ] **Step 2: Verify failing test (`node --test tests/care.test.ts`)**
- [ ] **Step 3: Implement `care.ts`, neck-pat animation & `welcome.ts`**
  - Add `petTick` to `RideState` + left-hand forward pat curve in `reins.ts` & happy ear-flick/head nod in `motion.ts` (`KeyF` desktop / subtle neck-tap gesture & pill on touch).
  - Add `Brush Coat` (mud shine wipe + Foley brush sound) and `Give Apple (N)` inside Barn tab 0 alongside `Rename` and `Call`.
  - Add concise non-blocking opening card `welcome.ts` shown ONLY on completely fresh local saves (`!debug && !portalMode && freshSave`): Kit's short 2-line greeting beside warm lantern frame + **"Meet Sienna →"** button (unlocks WebAudio cleanly on user click).
- [ ] **Step 4: Run `typecheck`, `npm test`, and Playwright `ui.spec.ts` + `reins.spec.ts` + `horse.test.ts`**

---

### Task 3: Atelier Tack Catalog, First-Person Cockpit Cosmetics & Barn Sanctuary Decor
**Files:**
- Create: `src/progress/atelier.ts`
- Modify: `src/progress/profile.ts`, `src/view/livery.ts`, `src/view/reins.ts`, `src/view/barn.ts`, `src/ui/stable/index.ts`, `src/ui/stable/stable.css`
- Test: `tests/atelier.test.ts`, `tests/ui.spec.ts`

**Interfaces:**
- Consumes: `Profile.gold`, `Profile.seals`, `Profile.medals`, `livery(mare)`, `reins()`.
- Produces: `Profile.atelier?: { mask: number, bridle: number, charm: number, braid: number, decor: number }`, `BUY_ITEMS` (8+ bridles, 6 saddlebag/pommel charms, 5 mane braids, 5 barn wall/lantern upgrades totaling `> 1,800 gold` sink).

- [ ] **Step 1: Write unit tests for `atelier.ts` unlock/purchase gates & bitmask bounds**
  Verify invalid item IDs fail closed, duplicate purchases never double-charge gold, and full bitmask stays well below 64 KB save budget.
- [ ] **Step 2: Run unit test to verify failure**
- [ ] **Step 3: Extend `livery.ts`, `reins.ts`, `barn.ts`, and `stable/index.ts`**
  - Render chosen mane braid + pommel charm (`Sea-glass`, `Brass Sun`, `Acorn Bell`, `Crimson Silk Knot`, `Hollowwood Moth`) + glove cuff pattern **directly in first-person riding view** (`camera: 0`), plus display barn trophies/lanterns inside `barn.ts`.
  - Add `"Workshop"` sub-view inside Stable **Tack** tab showing items with gold costs & unlock hints (`e.g., "Beat Mara or pay 220 gold"`).
- [ ] **Step 4: Run `typecheck`, `npm test`, `build`, and visual inspection via Playwright**

---

### Task 4: Illustrated Character Portraits & Story Dialogue Cards
**Files:**
- Create: `src/ui/portraits.ts`, `src/ui/dialogue.ts`, `src/ui/dialogue.css`
- Modify: `src/ui/cup.ts`, `src/jungle/dispatch.ts`, `src/jungle/guide.ts`, `src/coast/chart.ts`, `src/hollow/map.ts`, `src/sun/chart.ts`, `src/main.ts`
- Test: `tests/portraits.test.ts`, `tests/cup.spec.ts`

**Interfaces:**
- Produces: `portrait(id: 'kit'|'nia'|'tomas'|'liv'|'idris'|'mara'|'nell'|'keeper', mood?: 'warm'|'focused'|'tired')`, `DialogueBanner` (`show(speaker, line, choices?)`, `hide()`).

- [ ] **Step 1: Test all 8 SVG portrait generators produce well-formed markup under `< 4 KB` each with zero script tags or XSS interpolation (`cleanName` safe)**
- [ ] **Step 2: Build compact storybook portrait badge + slide-up/side dialogue card**
  Keep center 3D view (`middle 45%`) crystal clear per `belonging.md`. Wire character portraits into `cup.ts` rival cards, Nia's invitation (`dispatch.ts`), and reunion/letter beats (`main.ts`, `sun`, `hollow`, `coast`).
- [ ] **Step 3: Run `cup.spec.ts`, `delivery.spec.ts`, `hollow.spec.ts`, `sun.spec.ts` to verify existing flows remain crisp**

---

### Task 5: 30-Day "Morning Postbox" Return Loop & Seasonal Favor System
**Files:**
- Create: `src/progress/postbox.ts`, `src/ui/postbox.ts`, `src/ui/postbox.css`
- Modify: `src/progress/journal.ts`, `src/progress/profile.ts`, `src/ui/journal.ts`, `src/ui/atlas.ts`, `src/main.ts`
- Test: `tests/postbox.test.ts`, `tests/journal.spec.ts`

**Interfaces:**
- Produces: `Profile.post?: { stamps: number, seedDay: number, favorDone: boolean, lastClaim: number }`, `dailyDispatch(p, utcDay)` returning deterministic letter postcard + optional rotating multi-world favor + `tomorrowTeaser` string.

- [ ] **Step 1: Write unit tests verifying positive-only progression across skipped days, rollover at UTC midnight, and reward idempotency**
- [ ] **Step 2: Build `Morning Postbox` section inside Rider Journal + subtle arrival badge on HUD/Map**
  - Collect up to **12 Seasonal Post Stamps** (Autumn Orchard → Frostpeak Winter Courier previews) beyond the initial 7 ribbons.
  - Award `+40 Gold` & `+2 Apples` per fulfilled Daily Favor.
  - Render clear **"Tomorrow at Stable Rise"** personal preview at finish & journal close.
- [ ] **Step 3: Verify `journal.spec.ts` & `journal.test.ts` remain green cleanly**

---

### Task 6: Diegetic Discovery Radar & Horse Instinct Cues
**Files:**
- Create: `src/ride/instinct.ts`, `src/view/fireflies.ts`
- Modify: `src/view/motion.ts`, `src/ui/ride.ts`, `src/audio/ride.ts`, `src/main.ts`
- Test: `tests/instinct.test.ts`, `tests/jungle.spec.ts`

**Interfaces:**
- Produces: `scanNearestSecret(worldState, h)` returning `{ angle, dist, active } | undefined`, `FireflyDrift` instanced particle emitter (`< 40` additive sprites per scene).

- [ ] **Step 1: Test `scanNearestSecret` returns null cleanly when all secrets found or racing, and accurate relative bearing when unsolved encounters exist within range**
- [ ] **Step 2: Add horse ear-bias (`motion.ts` ear swivel toward target side), soft curious nicker (`sfx`), subtle firefly wisps (`fireflies.ts`), and `KeyQ` / HUD "Scout Pulse" (`15s` warm compass shimmer, `25s` cooldown)**
- [ ] **Step 3: Run `jungle.spec.ts`, `bellwater.spec.ts`, `coast.spec.ts`, `hollow.spec.ts`, `sun.spec.ts`**

---

### Task 7: Competitive Depth — Cadence Flow Chain & Multi-World Daily Spotlight Ladder
**Files:**
- Create: `src/progress/ladder.ts`
- Modify: `src/ride/horse.ts`, `src/ride/rhythm.ts`, `src/ui/sprint.ts`, `src/ui/sprint.css`, `src/progress/journal.ts`, `src/main.ts`
- Test: `tests/rhythm.test.ts`, `tests/ladder.test.ts`, `tests/sprint.spec.ts`

**Interfaces:**
- Consumes: `clearance()`, `Sprint` results across Valley (`0..2`), Nia (`delivery`), Beacon (`sand/ridge`), Hollowwood (`pursuit`), Rain Below (`below`).
- Produces: `h.flow` (`0..5` chain counter), `spotlightFor(utcDay, profile)` picking unlocked course + tier targets (`Bronze`, `Silver`, `Gold`, `Silk Champion`), bonus gold settlement (`+5 * maxFlow`).

- [ ] **Step 1: Write unit tests proving `flow` increments on `clean`/`perfect` clearances, resets cleanly on `brush`/`splash`/`refusal`, grants bounded bonus gold, and unlocks cross-world Daily Spotlights only for accessible modes**
- [ ] **Step 2: Add `#flowBadge` wind-streak indicator in `#sprintHud` + rising chime pitch per chain + Podium benchmark tier breakdown**
- [ ] **Step 3: Run `reins.test.ts`, `sprint.spec.ts`, `cup.spec.ts`, and `stamina.spec.ts`**

---

### Task 8: Retention Funnel Telemetry, Respectful H5 Ads / AdSense Web Hub (Full Launch Only)
**Files:**
- Create: `src/platform/telemetry.ts`, `src/platform/ads.ts`, `web/portal.html`, `web/portal.css`
- Modify: `src/main.ts` (strictly `if (import.meta.env.MODE !== 'basic')`), `src/ui/postbox.ts`, `src/ui/sprint.ts`
- Test: `tests/ads.test.ts`, `tests/portal.test.ts`, `npm run test:basic`

**Interfaces:**
- Consumes: `import.meta.env.MODE !== 'basic'`, user gesture buttons.
- Produces: `track(event, meta)`, `AdsEngine` (`canShowMidgame(now, state)`, `requestInterstitial(trigger)`, `requestRewarded(slot, onReward)` with Google `window.adBreak` & CrazyGames SDK v3 adapters + local debug mock under non-production dev flag).

- [ ] **Step 1: Write tests for `AdsEngine` cooldown (`>= 180s`), `240s` new-player honeymoon shield, block during story/racing, and `tools/portal/package.py basic` exclusion check**
- [ ] **Step 2: Implement `telemetry.ts` & `ads.ts`, plus AdSense-ready `web/portal.html` shell (collapsible Lore Codex, World Cards, Benchmark Tables & non-overlapping responsive ad container margins outside fullscreen canvas)**
- [ ] **Step 3: Verify BOTH `npm run test:basic` (passes `package.py` token ban cleanly!) AND `npm run test:e2e` + `npm run build`**

---

## Google Flow Music Generation Blueprint

When generating tracks in **Google Flow Music**, keep **`basic` portal (`<= 5 MB`) unaffected** (lazy-streamed from `public/music/` only in full build). After generating the audio files, convert/loop-normalize them locally to **64 kbps Stereo OGG Vorbis / Opus (`-18 LUFS` integrated, `-1.5 dBTP` peak, seamless fade boundaries)** inside `public/music/`:

| Filename | Region / Usage | Target BPM & Feel |
| :--- | :--- | :--- |
| `valley-hearth.ogg` | Emerald Valley & Stable Rise | `86 BPM`, 4/4, `D Major`, warm pastoral acoustic |
| `silks-gallop.ogg` | Races, Three Silks Cup & Trials | `132 BPM`, 6/8 gallop, bright uplifting folk drive |
| `jungle-canopy.ogg` | The Forgotten Jungle & Nia | `78 BPM`, 4/4, `E Dorian`, lush rainforest mystery |
| `coast-tides.ogg` | Corsair’s Paradise & Saltwind | `82 BPM`, 3/4 waltz, bittersweet coastal harbor |
| `hollow-lanterns.ogg` | Hollowwood & Midnight Pursuit | `68 BPM`, 4/4, `A Minor`, moonlit felt piano & cello |
| `sun-caravan.ogg` | Kingdom of the Lost Sun & Rain Below | `90 BPM`, 4/4, warm desert oud, hand-drum & flute |
| `heartwood-bond.ogg` | Reunions, Suppers & Heartwood Stinger | `74 BPM`, 4/4, `35–45s` tender solo guitar & cello reprise |

---

## Verification Gate (Run After Each Task & Final Completion)
1. `npm.cmd run typecheck` — zero TypeScript errors (`erasableSyntaxOnly` clean).
2. `npm.cmd test` — all existing `227` unit tests + new Phase 10 unit suites pass.
3. `npm.cmd run test:basic` — `basic` bundle stays `<= 5,000,000` raw bytes with zero banned ad/audio tokens and all `11` portal launch tests passing.
4. `npm.cmd run build` + `npm.cmd run test:e2e` — standalone offline HTML passes with zero console/network errors, and full `91+` Playwright specs + visual QA screenshots pass cleanly.
