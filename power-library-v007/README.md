# LANPASU Power / Combat Library v007

Frozen Gen33 policy, original v007 Academy decision engine, original E.3 casting definitions and original physical effect assemblies. No runtime learning. The v006 mastery calibration is the default. Experimental leadCap is optional; it is not a certified improvement or a final mastery curve. 

## Modules
- combat.mjs — original rules, decision engine, frozen weights, mastery adapters, deterministic fixed-step paired benchmark and original audits.
- casting.mjs — bindCastingRig(THREE, rig) expects the original rest-pose skeleton; returns 12 real Three.js AnimationClips and local quaternion application. Restore or evaluate base locomotion before each overlay. No asset duplication.
- effects.mjs — original 12 GLB byte strings, PowerLayout contract and loadPowerEffectBank(GLTFLoader). Anchor/render/pool the returned meshes in the host world; the engine never grants damage from visuals.
- validation.json — measured discovery/holdout/confirmation results, caveats, unchanged policy.

Import modules independently; do not initialize this package inside the live island until real Phase F rig/age/outfit and gameplay integration testing. Academy coordinates are meters and +Y up/+Z forward. Arena includes full selected rig and lightweight other fighters; no all-resident production validation. Headless logic tests passed 25/25 mechanics and 7/7 canon. Reusable modules syntax-checked but not executed against actual browser rig in this session. Calibration still unresolved.
