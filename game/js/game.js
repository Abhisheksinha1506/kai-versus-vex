'use strict';
// P1: ARROWS move/jump/crouch · J punch · K kick. P2: CPU (Vex).
(function () {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  canvas.width = RENDER.VW; canvas.height = RENDER.VH;
  const s = SIM.create();
  SIM.start(s, 'vex');
  s.phase = 'title'; // show title until Enter
  const keys = {}, prev = {};
  let last = 0, cpuT = 0;
  addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    if (['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k)) e.preventDefault();
    keys[k] = true;
    if (!prev[k]) {
      if (s.phase === 'title' && k === 'enter') { SIM.resetRound(s); s.phase = 'fight'; }
      else if (s.phase === 'matchend' && k === 'enter') { s.phase = 'title'; }
    }
    prev[k] = true;
  });
  addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; prev[e.key.toLowerCase()] = false; });
  // key aliases for prev-frame edge detection
  function rawInput() {
    return {
      u: keys['arrowup'], d: keys['arrowdown'], l: keys['arrowleft'], r: keys['arrowright'],
      atk: keys['j'] || keys['z'], kick: keys['k'] || keys['x'],
      _atkPrev: keys['_pa'], _kickPrev: keys['_pk'], _dPrev: keys['_pd'],
    };
  }
  function frame(ts) {
    requestAnimationFrame(frame);
    if (!last) last = ts;
    const dt = Math.min(0.05, (ts - last) / 1000); last = ts;
    if (s.phase === 'fight' || s.phase === 'roundend') {
      const r = rawInput();
      const in1 = SIM.normInput({
        u: r.u, d: r.d, l: r.l, r: r.r, atk: r.atk, kick: r.kick,
      }, { atk: keys['_pa'], kick: keys['_pk'], d: keys['_pd'] });
      keys['_pa'] = r.atk; keys['_pk'] = r.kick; keys['_pd'] = r.d;
      const in2 = SIM.cpuInput(s, s.f[1], s.f[0], dt);
      SIM.step(s, in1, in2, dt);
    } else if (s.phase === 'matchend') { s.endT += dt; }
    RENDER.draw(ctx, s, RENDER.VW, RENDER.VH);
  }
  requestAnimationFrame(frame);
})();
