# Build plan — Kai versus Vex

## Notes
- `Instruções.txt` (PT): full control scheme + specials for a martial artist & an acrobat.
- IP constraint: original names/art cannot be used → KAI/VEX original fighters.

## Design
- Side-view stage; frame-data attacks (startup/active/recovery).
- Controls per manual: directional jumps, crouch+low attacks, air attacks,
  hold-away block, projectile motion (down-fwd-atk), charge special
  (hold-back then fwd+attack), super jump (down→up).
- Best-of-3 rounds, 99s timer, KO or HP-timeout decision.
- CPU opponent with approach/pressure/block/proactive-projectile behavior.

## Verify
18 headless smoke checks; node --check lint.
