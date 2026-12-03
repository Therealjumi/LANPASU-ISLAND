# LANPASU v009 mastery differentiation

The v009 arena defaults to the differentiated profile. In host code call calibratedSkill(level,'differentiated') explicitly; the legacy function default remains v006 for backward compatibility. Set each autonomous actor's skill before simulation. Low mastery introduces deterministic seeded angular input error on melee, Spark Burst and Blinding Sparkles, and slower/more variable decisions. Actual hit tests, HP, power access, timing and strengths are unchanged. Gen33 remains frozen; no live learning. L100 uses the previously tested cast economy adjustment. 

- combat.mjs: reusable v009 tactical engine (v008 exports preserved).
- validation.json: exact independent 560-match confirmation summaries, mastery parameters, original audits, and limitations.
- animation and effects: unchanged modules from [v007](../power-library-v007/README.md). No duplicated physical assets.

Use fixed-step 30 Hz simulation for comparison. Results support the main hierarchy targets for balanced 3v3 conditions, not universal individual win probabilities. Low-level angular input error is intentionally broad and needs visual tuning. No island integration or full rig certification.
