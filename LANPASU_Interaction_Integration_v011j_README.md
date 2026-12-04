# LANPASU v011j — Final Preservation & Integration Handoff

**Status: prepared for future integration; NOT installed into the main game.**
Module: LANPASU_Interaction_Runtime_v011j.mjs (blob 05edd10dac0baa7beaf32fc1ae1cefed6e88ee82).
Source: LANPASU_Universal_Validation_Optimization_v011i.html (blob fd932173936c3faccd834585e379a7a186dc1391).
Original animation package and 17 expression atlas chunks remain at their existing paths; the manifest in the module records the dependencies. Do not delete the v011i laboratory or its assets.
No changes to index.html, existing main gameplay builds, market, housing, navigation or resident assignments.

## What is preserved
28 canonical interactions, 16 MBTI wording variants, reciprocal player/NPC and NPC/NPC conversations, RP rules and permanent locks, canonical romance reservations, original 18-clip physical mapping / 117-joint reference, private feelings and buffs inputs, neutral world action gates and autonomous decision policy. Import alone is inert. No DOM, timers, fetches, synthetic stock or automatic gameplay installation.

## Future connection (only after approval)
Use an ES module import on a new versioned game build:
```js
import {createInteractionRuntime, manifest} from "./LANPASU_Interaction_Runtime_v011j.mjs";
const interaction = createInteractionRuntime({
  residents: liveSocialRoster, // stable IDs; canonical player alias jumi
  personas: liveMBTIById,
  host: gameSocialAdapter,
  namespace: savedWorldSocialNamespace,
  checkpoint: savedSocialCheckpoint ?? null
});
```
No variables above are defined by the module; the live host must implement them. The constructor rejects absent adapter methods and unconfirmed MBTI. The runtime accepts 2–95 residents and no QA residents. The four reserved romance IDs must map to their canonical aliases (soola/kul/pasgotte/rymbog); map every ID consistently across save, market, UI, rig, and navigation. Supported social age classes are Newborn, Baby, Kid, Teen, YA, Adult, Elder, Oldest; future game maps its expanded life stages explicitly rather than guessing. Roster and personas are fixed at construction: dynamic birth/death/aging or personality changes need a tested migration strategy.

## Required adapter contracts
All callbacks synchronous; no fixture fallbacks. Fail closed if unverified.
- clock(): monotonic integer world minutes; tick once each 5 elapsed minutes; runtime never advances world time.
- isNear(a,b), isAvailable(id), isKin(a,b): authoritative live proximity, availability and kinship booleans.
- allows(a,b,interaction): host-specific eligibility and life-stage safety gate, including actual context, availability and contact checks.
- context(a,b,requested): return current directional context including real occupation, season/festival, mission, gift ownership, market stock/funds, activity and caregiving gates. Never trust requested flags as evidence. The runtime rechecks before applying a response.
- socialSelf(id): actor-only snapshot {coins, inv, needs:{Hunger,Social,Fun}, feelings, buffs}. Buff expiry uses the same integer clock. No reading another resident's private state to decide an actor's response.
- socialBusy(id), marketAvailable(item): true only from actual schedules/tasks and finite live stock.
- prepare({id,actor,recipient,interaction,context,outcome}): pure synchronous validation/reservation; return {ok:false,reason} or {ok:true,effect,...}. No side effects until commit. Effects use canonical interaction kind, with buy=market_buy, sell=market_sell, browse=market_browse, children=family_discussion also accepted.
- commit(id,plan): synchronous guaranteed commit after successful prepare; return {ok:true,...effect,applied} with correct kind and unique idempotent transaction receipt. Use the existing authoritative market ledger, not duplicate inventory. If commit fails the module halts; relationship update and host ledger require reconciliation before resuming. Host must guarantee transaction consistency; this is not a cross-system rollback engine.
- resolved(result): event for dialogue/animation/feelings presentation; do not infer private emotions or automatically overwrite buffs. Must not throw or reenter.
- confirmMarriage({id,a,b,proof}) optional: true only after actual verified ceremony; otherwise marriage remains unavailable.

## API and UI binding
open(a,b,mode,contextAB,contextBA), mode pn / np / nn; state(); menu(id,all); responses(); playerInitiate(key); playerRespond(exchangeId,outcome); rotate(); playerLeave(); closeForHost(); setContext(actor,context); tick({includePlayer,pool,autoOpen}); relationship(a,b); animationPlan(key,phase,outcome); confirmMarriage(id,a,b,proof); checkpoint(); status(); dispose().
Read state after actions. Show dialogue options only for player; let autonomous tick choose NPC decisions. NPC-to-NPC sessions are internal. Leave/cancel is neutral. Host handles actual navigation, attendance, tasks, contact and animation placement. Use original SocialRuntime v008 animation library with real rigs; no contact clips invented. No automatic visible expression from private feelings.
Checkpoint only when conversation closed: stable namespace, serial and relationship event history. Restore with the same roster and canonical eligibility; changed life stages/kinship/deceased IDs may require a migration. Host separately persists world economy, tasks, buffs and receipts atomically with checkpoint. AI RNG/cooldowns and unfinished conversations are not persisted. No live market rewrites or activity completion inside the module.

## QA evidence (development environment)
134 inherited checks (37 architecture, 16 catalog, 23 conversations, 13 MBTI, 9 physical planning, 18 world, 18 autonomy), 6 extended tests (four 300-step runs, 95-resident distributed and all-nearby candidate scans), 16 new adapter checks: 156/156 passed.
Adapter checks covered missing host, player exchange/NPC tick, duplicate same-minute tick, leave, RP restore and serial, exclusive reservations, host clock, proximity, QA exclusion, isolation, blocked contact, finite purchase, host gate denial, permanent lock/marriage restore, missing market adapter, and NPC waiting without choosing player response.
**Correct count: 134 + 6 + 11 + 5 = 156 / 156.**
These are executed JavaScript logic tests with a mock adapter, not actual island or iPhone tests.
Public helper runPreservationChecks({extended:true}) reruns the 140 inherited and stress cases; adapter checks were executed separately in development.
Pending: actual game adapter implementation, native live save migration, simultaneous NPC sessions (current architecture allows one), full-skin rendering and real iPhone 16 performance, locomotion/contact alignment, live world transaction integration and final gameplay acceptance.

## When integration is approved
1. Branch/copy latest live build; preserve all currently working routes and assignments.
2. Wire adapters and world save checkpoint; verify actual IDs and age gates.
3. Enable under a feature flag; test NPC↔NPC and player↔NPC, finite transactions, interruptions, activity departure, physical clips and visible expressions.
4. Test save/reload, time skip, resident lifecycle and iPhone 16 performance. Only promote after acceptance; rollback by disabling the flag and using previous build.
