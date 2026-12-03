# LANPASU v012 — final standalone power package

Import `power-library-v012/index.mjs` from the eventual island adapter. It re-exports the original v010 combat module and original v007 casting/effect modules without copies. Explicitly call `calibratedSkill(level, 'differentiated')` for the accepted mastery profile, and use `GEN33` for frozen weights. No runtime learning. The island remains unchanged.

## Runtime additions
- Descriptor pool: one slot per simultaneous visual descriptor; reusable cloned material only; shared bank geometry/textures; idle trimming; dispose pool before disposing bank.
- Fixed 30 Hz scheduler: max five catch-up steps; dropped steps counted, not hidden. Pause/resume with accumulator reset for hidden tabs. Intended for preview/stress; production game should choose its own world-time scheduling.
- Stress lab: original battle simulation in 1/4/8 independent six-person arenas, or six identical full reference rigs. No unique 48-fighter full-rig claim. No changes to power hit detection, cooldown, damage, duration or ownership.
- Headless validation: 49 checks, 52 replay comparisons, 60-second stress samples; all slots reclaimed under mock adapter. Safari device FPS pending.

## Prior compatibility
User v011d QA: 23/23 numerical cases (8 original residents, 6 synthetic age/body variants, 9 fitted personal outfits), 117 joints each. 2,392 animation/effect checks, independent decoy bones and shared appearance. These do not establish visual garment clipping, under-12 age compatibility, or occupational outfit compatibility.

## Production handoff
Use the island's existing model ownership and streaming; bind casting once per resident rig; never recreate the creator during combat; animate only eligible active characters. Anchor visual effects to actual rig landmarks where compatible without altering collision geometry; keep projectile collision authority in gameplay. The arena is a validated combat sandbox, not a ready-made replacement for the island's navigation, HP, Knock/RIP or save systems. A production adapter must connect ownership, actual positions, controls, NPC intent, hostility and permanence; do not transplant arena-only bounds or team assumptions.

## Device check
Open LANPASU_Final_Power_System_Optimization_v012.html, run default 24-marker workload, export JSON. Optional full-rig and 48-marker tests are separate. No full island performance certification until actual integrated world testing.
