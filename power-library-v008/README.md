# LANPASU tactical refinement v008

This is a candidate, not a replacement of Gen33. Default remains v006; calibratedSkill(level,'economy') enables the proposed score penalty for discretionary casts, increasing from zero at level 50 to full penalty at level 100. No mechanical rules, weights, access or training change. v007 leadCap remains optional.

- combat.mjs: updated reusable tactical engine; existing v007 exports retained.
- validation.json: 378 discovery/holdout/confirmation matches, audits, known regressions.
- casting/effect modules remain the unchanged [v007 modules](../power-library-v007/README.md); no duplication or unverified assets added.

Use fixed 1/30 simulation steps for paired headless trials; cross-browser exact trace equality not established. Full rig render and mastery ordering remain unverified. Do not integrate into the island as certified production AI yet.
