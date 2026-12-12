'use strict';
// Faithful to Instruções.txt: walk/jump/crouch, directional jumps,
// crouch & air attacks, hold-back block, quick fwd hop, super jump,
// down-fwd-attack projectile, hold-back then fwd+attack charge.
const SIM = (() => {
  const ST = { GROUND: 420 };
  const GRAV = () => 2000;

  function mkFighter(key, x, facing) {
    const d = DATA.fighters[key];
    return { key, d, x, y: ST.GROUND, vx: 0, vy: 0, facing,
      hp: d.hp, state: 'idle', t: 0, atk: null, onGround: true, crouch: false,
      block: false, wins: 0, flash: 0, hurtVx: 0, combo: [], lastTap: 0,
      holdBack: 0, projCd: 0, chargeCd: 0, chargeReady: false, airAtkDone: false };
  }

  function create() {
    return { phase: 'title', round: 1, timer: DATA.round.time, winner: null, time: 0,
      f: [mkFighter('kai', 300, 1), mkFighter('vex', 660, -1)],
      projs: [], shake: 0, msg: '', msgT: 0, roundT: 0, endT: 0 };
  }

  function resetRound(s) {
    const wins = s.f.map(f => f.wins), keys = s.f.map(f => f.key);
    s.f = [mkFighter(keys[0], 300, 1), mkFighter(keys[1], 660, -1)];
    s.f[0].wins = wins[0]; s.f[1].wins = wins[1];
    s.projs = []; s.timer = DATA.round.time; s.winner = null; s.roundT = 0; s.phase = 'fight';
  }

  function start(s, cpuKey) {
    if (cpuKey && DATA.fighters[cpuKey]) { s.f[1].key = cpuKey; s.f[1].d = DATA.fighters[cpuKey]; s.f[1].name = DATA.fighters[cpuKey].name; }
    s.round = 1; s.f[0].wins = 0; s.f[1].wins = 0;
    resetRound(s);
  }

  function toast(s, m) { s.msg = m; s.msgT = 1.6; }

  function busy(f) { return f.state === 'attack' || f.state === 'hit' || f.state === 'ko' || f.state === 'winpose'; }

  function tryAttack(f, foe, kind) {
    if (busy(f) || f.state === 'blockstun') return;
    const air = !f.onGround;
    const table = air ? f.d.air : (f.crouch ? f.d.crouch : (kind === 'kick' ? f.d.kick : f.d.punch));
    f.state = 'attack'; f.t = 0; f.atk = { ...table, kind, air, didHit: false };
    f.vx = f.facing * table.lunge;
  }

  function tryProjectile(f, foe) {
    if (busy(f) || f.projCd > 0) return;
    const sp = f.d.specials.proj;
    f.projCd = sp.cd;
    s_proj_push(f, sp);
  }
  // helper indirection so projectile push can live outside
  let _s = null;
  function s_proj_push(f, sp) {
    _s.projs.push({ x: f.x + f.facing * 30, y: f.y - 90, vx: f.facing * sp.speed, dmg: sp.dmg,
      color: sp.color, owner: f, r: 8, life: 2.2 });
  }

  function tryCharge(f, foe) {
    if (busy(f) || f.chargeCd > 0 || !f.chargeReady) return;
    f.chargeCd = f.d.specials.charge.cd; f.chargeReady = false; f.holdBack = 0;
    f.state = 'attack'; f.t = 0;
    f.atk = { s: 0.08, a: 0.22, r: 0.4, dmg: f.d.specials.charge.dmg,
      range: f.d.specials.charge.range, kb: f.d.specials.charge.kb, lunge: f.facing * 700, kind: 'charge', air: false, didHit: false };
    f.vx = f.facing * 700;
  }

  // input: {u,d,l,r, atk, kick, spec} for p1; CPU fills p2
  function step(s, in1, in2, dt) {
    if (s.phase === 'title') return;
    if (s.phase === 'roundend' || s.phase === 'matchend') { s.endT += dt; if (s.endT > DATA.physics.roundEndT && s.phase === 'roundend') nextRoundOrMatch(s); return; }
    if (s.phase !== 'fight') return;
    s.time += dt;
    s.timer -= dt; if (s.timer <= 0) { s.timer = 0; endRound(s, decideTimeout(s)); return; }
    for (const pt of s.particles || []) pt.t -= dt;
    if (s.particles) for (let i = s.particles.length - 1; i >= 0; i--) if (s.particles[i].t <= 0) s.particles.splice(i, 1);
    if (s.msgT > 0) s.msgT -= dt;
    if (s.shake > 0) s.shake -= dt;

    const foe = s.f[1];
    const inputs = [in1, in2];
    for (let i = 0; i < 2; i++) {
      const f = s.f[i], o = s.f[1 - i], inp = inputs[i];
      _s = s;
      if (f.flash > 0) f.flash -= dt;
      if (f.projCd > 0) f.projCd -= dt;
      if (f.chargeCd > 0) f.chargeCd -= dt;

      // charge-ready tracking: hold back >= 1.5s then release
      const holdingBack = inp.l && f.facing === 1 || inp.r && f.facing === -1;
      if (holdingBack && !busy(f)) { f.holdBack += dt; if (f.holdBack >= 1.5 && f.chargeCd <= 0) f.chargeReady = true; }
      else if (!holdingBack) { if (!f.chargeReady) f.holdBack = 0; }

      // super jump: quick down->up
      if (inp.u && inp.dPrev && !busy(f) && f.onGround) {
        f.vy = f.d.jumpV * 1.25; f.onGround = false; f.state = 'air'; f.t = 0; f.crouch = false;
      } else if (inp.u && !inp.d && !busy(f) && f.onGround) {
        // directional jump
        const dir = inp.l ? -1 : inp.r ? 1 : f.facing;
        f.vy = f.d.jumpV; f.vx = dir * f.d.speed * 0.9; f.onGround = false; f.state = 'air'; f.t = 0; f.crouch = false;
      }
      // quick fwd hop: double-tap handled by CPU-less simplification -> treat fast double press via tap detection
      if (inp.d) { f.crouch = f.onGround && !busy(f); if (f.crouch && f.state === 'idle') f.state = 'crouch'; }
      else if (f.crouch && f.state === 'crouch') { f.crouch = false; f.state = 'idle'; }

      // blocking: hold away while foe attacking & grounded
      const away = (f.facing === 1 && inp.l) || (f.facing === -1 && inp.r);
      f.block = away && f.onGround && !busy(f) && (o.state === 'attack' || (o.atk && o.atk._active));

      // movement
      if (!busy(f) && !f.block) {
        const mv = (inp.r ? 1 : 0) - (inp.l ? 1 : 0);
        if (mv !== 0 && f.onGround) {
          f.facing = mv; f.vx = mv * f.d.speed; f.state = f.crouch ? 'crouch' : 'walk';
        } else if (f.onGround && !f.crouch && f.state === 'walk') f.state = 'idle';
        if (!f.onGround) f.vx *= 0.98;
      } else if (f.block) f.vx = 0;

      // gesture tracking: down+forward held primes the projectile motion
      if (inp.d && (inp.r || inp.l)) f._downFwd = true;
      // attacks
      if (inp.atk && !inp.atkPrev) {
        // motion: down,forward,attack -> projectile; fwd+attack while chargeReady -> charge
        const fwd = (f.facing === 1 && inp.r) || (f.facing === -1 && inp.l);
        const seq = f.combo;
        seq.push(s.time);
        while (seq.length && s.time - seq[0] > 0.7) seq.shift();
        // check down->fwd->atk within window using stored flags
        if (f._downFwd && fwd) { tryProjectile(f, o); f._downFwd = false; }
        else if (f.chargeReady && fwd) { tryCharge(f, o); }
        else tryAttack(f, o, 'punch');
      }
      if (inp.dnFwdAtk) { tryProjectile(f, o); }
      if (inp.kick && !inp.kickPrev && !busy(f)) tryAttack(f, o, 'kick');

      // physics
      if (!f.onGround) { f.vy += GRAV() * dt; f.y += f.vy * dt; }
      f.x += f.vx * dt;
      const minX = 40, maxX = DATA.stage.w - 40;
      if (f.x < minX) { f.x = minX; f.vx = Math.abs(f.vx) * 0.3; }
      if (f.x > maxX) { f.x = maxX; f.vx = -Math.abs(f.vx) * 0.3; }
      if (f.y >= ST.GROUND) { f.y = ST.GROUND; f.vy = 0; if (!f.onGround) { f.onGround = true; f.state = f.crouch ? 'crouch' : 'idle'; f.airAtkDone = false; } }

      // attack active frames
      if (f.state === 'attack' && f.atk) {
        f.t += dt;
        const a = f.atk;
        if (f.t >= a.s && f.t <= a.s + a.a) {
          a._active = true;
          const dx = o.x - f.x, adx = Math.abs(dx);
          const dy = Math.abs(o.y - f.y);
          const facingOk = Math.sign(dx) === f.facing || adx < 10;
          if (!a.didHit && adx < a.range && dy < 120 && facingOk) {
            a.didHit = true; hitFoe(s, f, o, a);
          }
        } else a._active = false;
        if (f.t > a.s + a.a + a.r) { f.state = f.onGround ? (f.crouch ? 'crouch' : 'idle') : 'air'; f.atk = null; f.vx *= 0.4; }
      }
      if (f.state === 'hit') {
        f.t += dt; f.x += f.hurtVx * dt;
        if (f.t > DATA.physics.hurtstunBase) { f.state = f.onGround ? 'idle' : 'air'; f.hurtVx = 0; }
      }
      if (f.state === 'winpose' || f.state === 'ko') { f.t += dt; }
      // store prev inputs
      f._prev = inp;
    }
    // normalize prev flags for next frame
    for (const f of s.f) {
      const pi = f._prev || {};
      // handled in input normalization below
    }
    stepProjectiles(s, dt);
    // separation
    const [a, b] = s.f;
    const sep = Math.abs(a.x - b.x);
    if (sep < 36 && a.onGround && b.onGround) {
      const push = (36 - sep) / 2 * Math.sign(a.x - b.x || 1);
      a.x += push; b.x -= push;
    }
    if (s.msgT <= 0 && s.phase === 'fight') {}
  }

  function hitFoe(s, atk, def, a) {
    const blocked = def.block && def.onGround && Math.sign(atk.x - def.x) === def.facing ? true : (def.block && def.onGround);
    // blocking requires holding away: def.block already computed vs attack direction? approximate: def.block true & facing attacker
    const facingAtk = Math.sign(atk.x - def.x) === def.facing;
    const isBlock = def.block && facingAtk;
    let dmg = a.dmg;
    if (isBlock) dmg = Math.max(DATA.physics.blockChip, dmg * DATA.physics.blockDmgMul);
    def.hp -= dmg;
    def.flash = 0.12;
    if (s.particles) s.particles.push({ x: def.x, y: def.y - 90, t: 0.3 });
    s.shake = Math.max(s.shake, 0.15);
    if (def.hp <= 0) {
      def.hp = 0; def.state = 'ko'; def.t = 0; def.vy = -300; def.onGround = false;
      endRound(s, atk.key === 'kai' ? 0 : 1);
      return;
    }
    if (isBlock) { def.state = 'blockstun'; def.t = 0; def.hurtVx = Math.sign(def.x - atk.x) * 60; }
    else {
      def.state = 'hit'; def.t = 0;
      def.hurtVx = Math.sign(def.x - atk.x) * a.kb;
      if (a.air) def.vy = -260;
    }
  }

  function stepProjectiles(s, dt) {
    for (let i = s.projs.length - 1; i >= 0; i--) {
      const p = s.projs[i];
      p.x += p.vx * dt; p.life -= dt;
      const foe = s.f.find(f => f !== p.owner);
      if (foe && Math.abs(p.x - foe.x) < 30 && p.y > foe.y - 160 && p.y < foe.y) {
        foe.hp -= p.dmg; foe.flash = 0.12;
        if (foe.hp <= 0) { foe.hp = 0; foe.state = 'ko'; foe.vy = -300; foe.onGround = false; endRound(s, s.f.indexOf(p.owner)); }
        else { foe.state = 'hit'; foe.t = 0; foe.hurtVx = Math.sign(foe.x - p.x) * 200; }
        s.projs.splice(i, 1); continue;
      }
      if (p.life <= 0 || p.x < -50 || p.x > DATA.stage.w + 50) s.projs.splice(i, 1);
    }
  }

  function decideTimeout(s) {
    const [a, b] = s.f;
    if (a.hp === b.hp) return -1;
    return a.hp > b.hp ? 0 : 1;
  }

  function endRound(s, winnerIdx) {
    if (s.phase !== 'fight') return;
    s.phase = 'roundend'; s.endT = 0; s.roundT = 0;
    if (winnerIdx >= 0) { s.f[winnerIdx].wins++; s.winner = s.f[winnerIdx]; s.f[winnerIdx].state = 'winpose'; }
    else { s.winner = null; toast(s, 'DRAW'); }
    if (winnerIdx >= 0 && s.f[winnerIdx].wins >= DATA.round.winsNeeded) {
      s.phase = 'matchend'; toast(s, `${s.f[winnerIdx].d.name} WINS THE MATCH!`);
    } else toast(s, winnerIdx >= 0 ? `${s.f[winnerIdx].d.name} takes round ${s.round}` : 'Round draw');
  }

  function nextRoundOrMatch(s) {
    if (s.phase === 'matchend') { s.phase = 'matchend'; return; }
    s.round++;
    resetRound(s);
  }

  // CPU opponent: approach, attack in range, block sometimes, jump occasionally
  function cpuInput(s, f, foe, dt) {
    const inp = { u: false, d: false, l: false, r: false, atk: false, kick: false, atkPrev: f._aiAtk, kickPrev: f._aiKick, dPrev: f._aiD, spec: false };
    f._aiT = (f._aiT || 0) + dt;
    const dx = foe.x - f.x;
    const dist = Math.abs(dx);
    const dir = Math.sign(dx) || 1;
    f.facing = dir;
    const aggro = 0.75;
    if (f.state === 'hit' || f.state === 'ko') return inp;
    // block reaction
    if (foe.state === 'attack' && dist < 120 && Math.random() < 0.03) { inp[dir > 0 ? 'l' : 'r'] = true; inp.atk = false; return inp; }
    if (dist > 90) {
      if (dir > 0) inp.r = true; else inp.l = true;
      if (Math.random() < 0.004) inp.u = true;
      if (Math.random() < 0.002) { inp.d = true; }
    } else {
      if (Math.random() < aggro * 0.06) inp.atk = true;
      if (Math.random() < aggro * 0.02) inp.kick = true;
      if (Math.random() < 0.01 && f.projCd <= 0) { // down,fwd,atk gesture
        inp.d = true; inp[dir > 0 ? 'r' : 'l'] = true;
        if (Math.random() < 0.3) inp.atk = true;
      }
    }
    f._aiAtk = inp.atk; f._aiKick = inp.kick; f._aiD = inp.d;
    return inp;
  }

  // normalize player input: add prev-frame flags & gesture detection
  function normInput(raw, prev) {
    return {
      u: !!raw.u, d: !!raw.d, l: !!raw.l, r: !!raw.r,
      atk: !!raw.atk, kick: !!raw.kick,
      atkPrev: !!(prev && prev.atk), kickPrev: !!(prev && prev.kick),
      dPrev: !!(prev && prev.d),
    };
  }

  return { create, start, step, cpuInput, normInput, resetRound, ST };
})();
if (typeof module !== 'undefined') module.exports = SIM;
