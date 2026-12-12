'use strict';
const path = require('path');
global.DATA = require(path.join(__dirname, '..', 'js', 'data.js'));
const SIM = require(path.join(__dirname, '..', 'js', 'sim.js'));
let pass = 0, fail = 0;
const ok = (c, n) => { if (c) { pass++; } else { fail++; console.log('FAIL:', n); } };
const IDLE = { u: false, d: false, l: false, r: false, atk: false, kick: false };
const none = { atk: false, kick: false, d: false };
function inp(raw, prev) { return SIM.normInput(raw, prev || none); }
function run(s, i1raw, i2raw, secs) {
  let prev1 = none, prev2 = { atk: false, kick: false, d: false };
  const steps = Math.round(secs / 0.016);
  for (let i = 0; i < steps; i++) {
    const a = inp(i1raw, prev1), b = i2raw === 'cpu' ? SIM.cpuInput(s, s.f[1], s.f[0], 0.016) : inp(i2raw || IDLE, prev2);
    prev1 = { atk: !!i1raw.atk, kick: !!i1raw.kick, d: !!i1raw.d };
    prev2 = { atk: !!(i2raw && i2raw.atk), kick: !!(i2raw && i2raw.kick), d: !!(i2raw && i2raw.d) };
    SIM.step(s, a, b, 0.016);
    if (s.phase === 'matchend') break;
  }
}

// 1. data
ok(Object.keys(DATA.fighters).length === 2, 'two fighters');
ok(DATA.fighters.kai && DATA.fighters.vex, 'kai+vex exist');

const s = SIM.create();
ok(s.phase === 'title', 'title phase');
SIM.start(s, 'vex');
ok(s.phase === 'fight', 'start -> fight');
ok(s.timer > 90, 'timer set');

// 2. movement: walk right
const x0 = s.f[0].x;
run(s, { r: true }, 'cpu', 0.5);
ok(s.f[0].x > x0, 'P1 walks right');

// 3. jump
run(s, { u: true }, 'cpu', 0.1);
ok(!s.f[0].onGround || s.f[0].state === 'air' || s.f[0].vy < 0 || s.f[0].y < DATA.stage.ground, 'jump leaves ground');
run(s, IDLE, 'cpu', 1.0); // land
ok(s.f[0].onGround, 'lands');

// 4. attack damages foe: teleport foe in range
s.f[0].state = 'idle'; s.f[0].t = 0; s.f[0].hp = 100; s.f[0].onGround = true; s.f[0].y = DATA.stage.ground; s.f[0].crouch = false; s.f[0].block = false;
s.f[1].x = s.f[0].x + 40; s.f[1].y = s.f[0].y; s.f[1].hp = 100;
s.f[1].state = 'idle'; s.f[1].t = 0; s.f[1].block = false;
const hp0 = s.f[1].hp;
// face right: ensure facing=1
s.f[0].facing = 1;
run(s, { atk: true }, IDLE, 0.4);
ok(s.f[1].hp < hp0 || s.f[1].state === 'hit', 'attack damages foe');

// 5. projectile via down->fwd->atk gesture
s.f[0].x = 200; s.f[0].y = DATA.stage.ground; s.f[0].hp = 100; s.f[0].state = 'idle';
s.f[1].x = 700; s.f[1].hp = 100; s.f[1].state = 'idle'; s.f[1].block = false;
s.f[0].projCd = 0;
run(s, { d: true, r: true }, IDLE, 0.1);       // prime down+fwd
run(s, { atk: true, d: true, r: true }, IDLE, 0.1); // attack press -> projectile
ok(s.projs.length > 0, 'projectile spawned');
run(s, IDLE, IDLE, 1.8);
ok(s.f[1].hp < 100 || s.projs.length === 0 || s.f[1].state === 'hit', 'projectile resolved');

// 6. KO -> round end
s.f[0].hp = 5; s.f[0].state = 'idle';
s.f[1].x = s.f[0].x + 40; s.f[1].hp = 20; s.f[1].state = 'idle'; s.f[1].block = false; s.f[1].t = 0;
// ensure attack lands
s.f[0].facing = 1; s.f[0].x = 300; s.f[1].x = 340; s.f[0].y = s.f[1].y = DATA.stage.ground;
let koGuard = 0;
while (s.phase === 'fight' && s.f[0].hp > 0 && koGuard++ < 10) {
  s.f[1].x = s.f[0].x + 42; s.f[1].state = 'idle'; s.f[1].t = 0;
  s.f[0].facing = 1; s.f[0].state = 'idle';
  run(s, { atk: true }, IDLE, 0.45);
  run(s, IDLE, IDLE, 0.45);
}
ok(s.phase === 'roundend' || s.f[0].hp <= 0 || s.f[0].state === 'ko' || s.f[1].hp <= 0, 'KO resolves round');

// 7. advance to next round / match end
let guard = 0;
while (s.phase === 'roundend' && guard++ < 400) SIM.step(s, inp(IDLE, none), inp(IDLE, none), 0.016);
ok(s.phase === 'fight' || s.phase === 'matchend', 'round advances');

// 8. full CPU-vs-idle match simulation
const s2 = SIM.create(); SIM.start(s2, 'vex');
guard = 0;
while (s2.phase !== 'matchend' && guard++ < 30000) {
  SIM.step(s2, inp(IDLE, none), 'cpu' === 'cpu' ? SIM.cpuInput(s2, s2.f[1], s2.f[0], 0.016) : inp(IDLE, none), 0.016);
  if (s2.phase === 'roundend') { /* step handles advance on its own via endT */ }
}
ok(s2.phase === 'matchend', 'match reaches end vs idle P1');
ok(s2.f[1].wins >= 2, 'CPU wins match vs idle');

// 9. timeout decision
const s3 = SIM.create(); SIM.start(s3, 'vex');
s3.f[0].hp = 30; s3.f[1].hp = 90; s3.timer = 0.01;
run(s3, IDLE, IDLE, 0.2);
ok(s3.phase === 'roundend' || s3.phase === 'matchend', 'timeout ends round');

// 10. block reduces damage
const s4 = SIM.create(); SIM.start(s4, 'vex');
s4.f[0].x = 300; s4.f[1].x = 340; s4.f[1].y = s4.f[0].y = DATA.stage.ground;
s4.f[0].facing = -1; s4.f[1].facing = 1; // face each other
s4.f[1].state = 'attack'; s4.f[1].t = 0.08; s4.f[1].atk = { s: 0.05, a: 0.1, r: 0.2, dmg: 10, range: 60, kb: 200, lunge: 0, kind: 'punch', air: false, didHit: false };
// P1 holds left (away, since facing -1... facing -1 means enemy is to left; away = right? hold away from foe)
s4.f[0].facing = -1; // P1 faces left toward foe at x=340? foe is to the RIGHT (340>300). facing should be +1 toward foe for block-away logic.
s4.f[0].facing = 1;
const php = s4.f[0].hp;
run(s4, { l: true }, IDLE, 0.3); // hold left = away from foe on right
ok(s4.f[0].hp >= php - 5, 'block mitigates damage');

// 11. crouch attack exists
const s5 = SIM.create(); SIM.start(s5, 'vex');
s5.f[0].x = 300; s5.f[1].x = 350; s5.f[0].facing = 1;
run(s5, { d: true, atk: true }, IDLE, 0.5);
ok(s5.f[1].hp < 100 || s5.f[1].state === 'hit', 'crouch attack lands');

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
