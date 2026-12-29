# Kai versus Vex

![Concept art: Two original fighters, Kai and Vex, trade an energy blast and a flying kick on a rooftop dojo.](docs/concept-art.svg)

Two original fighters, Kai and Vex, trade kicks, blocks and energy shots in a 2D duel.

> Inspired by an older game. It is not affiliated with or endorsed by that game's creators or rights holders.

**Play it:** https://kai-versus-vex.vercel.app

![kai-versus-vex Architecture](docs/architecture.svg)

<details>
<summary>Technical Architecture &amp; Audit Flowchart (Mermaid)</summary>

```mermaid
flowchart TB
    subgraph Entry["1. Entry & Interface (JavaScript/HTML)"]
        UI["render.js, sim.js"]
    end
    subgraph Core["2. Audited Code Modules"]
        Logic["paintStage, stage, limb, mkFighter"]
    end
    subgraph Data["3. State, Assets & Integrations"]
        Store["Three.js"]
        Audit["[AUDIT] No CI/CD workflow (.github/workflows)"]
    end
    UI -->|"Invokes / Events"| Logic
    Logic -->|"Reads / Writes"| Store
    Logic -.->|"Audit Finding"| Audit
```

</details>

## Features

- Side-view 2D fighter on a single stage with jump physics and crouching.
- Frame-data combat: every attack has startup, active, and recovery
  windows, so whiff punishment and blocking matter.
- Two specials per fighter, matching the manual's motion inputs:
  down-forward-attack projectile and a hold-back charge attack.
- Best-of-three rounds with a 99-second timer and HP-based timeout
  decisions, plus a CPU opponent with approach, pressure, and block
  reactions.

## How to play / controls

Open `game/index.html` in a browser. You fight VEX (CPU) as KAI.

- **Arrow keys** — move; **UP** jumps, **UP + side** is a directional
  jump, **DOWN** crouches.
- **DOWN + J** — crouching attack; **J in the air** — air attack.
- **Hold away** from the enemy while it attacks — block (chip damage
  only).
- **J** — punch/attack, **K** — kick (heavier, slower).
- **DOWN, then FORWARD, then J** — projectile special (Pulse Blast /
  Thread Shot depending on fighter).
- **Hold BACK ~1.5s, then FORWARD + K** — charge special (Dragon Kick /
  Super Hold).
- **DOWN then UP quickly** — super jump.

## Getting started / run

No build step or dependencies. Open `game/index.html` directly, or serve
the folder (`python3 -m http.server`) and visit `/game/`.

Checks:

```
node --check game/js/*.js game/tests/*.js
node game/tests/smoke.js
```

The smoke suite runs 18 headless checks and exits non-zero on failure.

## Game content

- **KAI — Pulse Adept** (martial-arts): 100 HP, balanced stats. Pulse Blast
  projectile (1.6s cooldown, 12 damage) and Dragon Kick, a 700 px/s
  lunging kick (3s cooldown, 18 damage) that requires the back-hold
  charge.
- **VEX — Thread Slinger** (acrobat): 100 HP, faster and
  weaker. Thread Shot, a faster 8-damage projectile (1.2s cooldown), and
  Super Hold, a short-range 14-damage heavy (2.5s cooldown).

Matches are best-of-three rounds on a 99-second clock; KOs or superior
remaining HP at timeout take the round. Between rounds the stage resets
with health restored and round-win pips carried over, so every match
tells a short best-of-three story rather than a single health-bar race.

## Project structure

- `game/js/data.js` — fighter stats, attack frame data, specials, stage
  and round constants.
- `game/js/sim.js` — pure simulation: fighter states, frame-data
  attacks, projectiles, blocking, rounds, CPU behavior.
- `game/js/render.js` — canvas renderer: stage, fighters, projectiles,
  HUD with health bars, round pips, and timer.
- `game/js/game.js` — input and loop shell.
- `game/tests/smoke.js` — 18 headless checks.
- `docs/` — build plan, playtest notes, known issues.

## Roadmap / known issues

Possible next steps: local 2P versus (the sim already accepts two input
slots), a character-select screen, more stages, combo counters, and
WebAudio sound. Known gaps: no audio, single stage, no super meter,
simplified CPU, and the double-tap quick hop is approximated by rapid
repeated movement. See `docs/KNOWN_ISSUES.md`.

## Credits

- Code, art and text in this repository: the project author, with AI assistance.

## License

MIT, see [LICENSE](LICENSE). It covers this project's own code, art and text.
