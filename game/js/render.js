'use strict';
/* Kai Versus Vex renderer: a rooftop at dusk above a neon city, two fighters
   drawn as shaded figures with poses for each state, hit sparks and a fighting
   game HUD. Reads the simulation state and draws it; it never changes the rules. */
const RENDER = (() => {
  const VW = 960, VH = 540;            // canvas size game.js starts with
  const SW = 1280, SH = 720;           // stage size
  const OX = (SW - DATA.stage.w) / 2;  // world x 0 on the stage
  const GY = 610;                      // ground line on the stage
  const GROUND = DATA.stage.ground;
  const { TAU, rnd } = FX;
  const INK = '#0b0a14';
  const FONT = "'Trebuchet MS','Segoe UI',sans-serif";
  const SKIN = '#f2c29b';
  const look = { phase: '', hp: [100, 100], state: ['', ''], projs: 0, shake: 0, round: 0, hpShown: [100, 100] };

  const sx = x => OX + x;
  const sy = y => GY - (GROUND - y);

  // ---------- rooftop stage ----------
  function paintStage(g, v) {
    g.fillStyle = FX.fade(g, 0, v.y, 0, GY, ['#140f2e', '#3b1f5c', '#a3416b', '#f08a5d']); g.fillRect(v.x, v.y, v.w, GY - v.y);
    for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(255,255,255,${0.2 + rnd(i) * 0.6})`; g.fillRect(v.x + rnd(i + 3) * v.w, v.y + rnd(i + 4) * (GY * 0.45 - v.y), 1.5, 1.5); }
    const sun = g.createRadialGradient(SW * 0.5, 380, 10, SW * 0.5, 380, 260); sun.addColorStop(0, 'rgba(255,220,150,.95)'); sun.addColorStop(0.25, 'rgba(255,160,110,.5)'); sun.addColorStop(1, 'rgba(255,120,100,0)');
    g.fillStyle = sun; g.fillRect(v.x, v.y, v.w, GY - v.y);
    // three rows of skyline
    const rows = [['#5a2c63', 0.55, 240], ['#3a1d4a', 0.75, 180], ['#1d1030', 1, 120]];
    rows.forEach(([col, k, base], r) => {
      let x = v.x - 20, i = r * 97;
      while (x < v.x + v.w) {
        const w = (50 + rnd(i) * 70) * k, h = (base + rnd(i + 1) * 180) * k;
        g.fillStyle = col; g.fillRect(x, GY - 70 - h, w, h + 70);
        if (rnd(i + 2) < 0.3) { g.fillRect(x + w / 2 - 2, GY - 70 - h - 30 * k, 4, 30 * k); }
        if (r === 2) for (let wy = GY - 60 - h; wy < GY - 80; wy += 16) for (let wx = x + 6; wx < x + w - 8; wx += 12) if (rnd(wx * 3 + wy) < 0.3) { g.fillStyle = rnd(wx + wy) < 0.5 ? 'rgba(255,214,120,.8)' : 'rgba(120,220,255,.7)'; g.fillRect(wx, wy, 5, 7); g.fillStyle = col; }
        x += w + 6 * k; i++;
      }
    });
    // neon signs
    const sign = (x, y, str, col) => { g.save(); g.shadowColor = col; g.shadowBlur = 18; g.font = `900 26px ${FONT}`; g.fillStyle = col; g.textAlign = 'center'; g.fillText(str, x, y); g.restore(); };
    sign(180, 430, 'DOJO', '#ff4d8d'); sign(1110, 400, 'NOODLES', '#4dd0ff');
    // roof surface
    g.fillStyle = FX.fade(g, 0, GY, 0, v.y + v.h, ['#3b3447', '#221d2c', '#120f18']); g.fillRect(v.x, GY, v.w, v.y + v.h - GY);
    g.strokeStyle = 'rgba(255,190,140,.18)'; g.lineWidth = 1.5;
    for (let x = -800; x < SW + 800; x += 80) { g.beginPath(); g.moveTo(SW / 2 + (x - SW / 2) * 0.35, GY); g.lineTo(x, v.y + v.h); g.stroke(); }
    for (let k = 1; k < 6; k++) { const y = GY + k * k * 5; g.beginPath(); g.moveTo(v.x, y); g.lineTo(v.x + v.w, y); g.stroke(); }
    g.fillStyle = '#f5c06a'; g.fillRect(v.x, GY - 2, v.w, 4);
    // railings and vents at the arena edges
    for (const side of [-1, 1]) {
      const ex = side < 0 ? OX - 20 : OX + DATA.stage.w + 20;
      g.fillStyle = '#2a2433'; g.fillRect(ex - 8, GY - 120, 16, 120);
      g.strokeStyle = '#4b4257'; g.lineWidth = 5; g.beginPath(); g.moveTo(ex, GY - 110); g.lineTo(ex + side * 300, GY - 110); g.stroke();
      g.beginPath(); g.moveTo(ex, GY - 60); g.lineTo(ex + side * 300, GY - 60); g.stroke();
      g.fillStyle = '#3c3548'; FX.box(g, ex + side * 120 - 45, GY - 70, 90, 70, 6); g.fill();
      g.strokeStyle = '#25202e'; g.lineWidth = 3; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(ex + side * 120 - 35, GY - 60 + k * 12); g.lineTo(ex + side * 120 + 35, GY - 60 + k * 12); g.stroke(); }
    }
    // water tower silhouette
    g.fillStyle = '#1a1026'; g.fillRect(1000, 260, 120, 90); FX.poly(g, [990, 262, 1060, 220, 1130, 262]); g.fill();
    for (const lx of [1010, 1100]) g.fillRect(lx, 350, 8, 120);
  }
  function stage(ctx, v, t) {
    const c = FX.layer('roof', v.w, v.h, g => { g.translate(-v.x, -v.y); paintStage(g, v); });
    ctx.drawImage(c, v.x, v.y, v.w, v.h);
    // blinking aircraft lights and drifting haze
    if (v.calm || Math.sin(t * 2.5) > 0) { FX.glow(ctx, 1060, 214, 14, '#ff3b3b', 1); }
    for (let i = 0; i < 3; i++) {
      const hx = ((t * (12 + i * 6) + i * 500) % (v.w + 600)) + v.x - 300;
      ctx.fillStyle = 'rgba(255,170,200,.06)'; FX.disc(ctx, hx, 470 + i * 30, 260, 26); ctx.fill();
    }
  }

  // ---------- fighters ----------
  function limb(ctx, x0, y0, x1, y1, x2, y2, w, col) {
    ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = w + 4;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.strokeStyle = col; ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  // pose: joints relative to the feet, facing right; y grows downwards
  function pose(f, t) {
    const st = f.state, a = f.atk, ph = a ? Math.min(1, f.t / Math.max(0.01, a.s + a.a * 0.5)) : 0;
    const P = { hip: [0, -70], neck: [4, -122], head: [8, -138], lean: 0,
      fl: [[10, -36], [16, 0]], bl: [[-10, -36], [-16, 0]],
      fa: [[24, -100], [34, -118]], ba: [[-6, -98], [10, -112]] };
    const bob = Math.sin(t * 5 + (f.key === 'vex' ? 1 : 0)) * 2;
    if (st === 'idle') { P.hip[1] += bob; P.neck[1] += bob; P.head[1] += bob; P.fa[0][1] += bob; P.fa[1][1] += bob; P.ba[0][1] += bob; P.ba[1][1] += bob; }
    if (st === 'walk') {
      const w = Math.sin(t * 13);
      P.fl = [[10 + w * 10, -36], [14 + w * 20, -Math.max(0, w) * 8]];
      P.bl = [[-10 - w * 10, -36], [-14 - w * 20, -Math.max(0, -w) * 8]];
      P.hip[1] += Math.abs(w) * 3;
    }
    if (f.crouch || st === 'crouch') {
      P.hip = [-4, -44]; P.neck = [10, -88]; P.head = [16, -104];
      P.fl = [[26, -30], [22, 0]]; P.bl = [[-22, -24], [-20, 0]];
      P.fa = [[30, -70], [40, -84]]; P.ba = [[6, -66], [20, -78]];
    }
    if (!f.onGround && st !== 'ko') {
      P.fl = [[22, -52], [10, -26]]; P.bl = [[-8, -48], [-20, -24]];
      P.fa = [[26, -112], [20, -140]]; P.ba = [[-18, -110], [-30, -128]];
    }
    if (f.block) { P.fa = [[24, -104], [22, -130]]; P.ba = [[18, -96], [16, -122]]; P.lean = -0.08; }
    if (st === 'attack' && a) {
      const reach = a.range;
      if (a.kind === 'kick' || a.kind === 'charge' || a.air && a.kind === 'kick') {
        const k = ph;
        P.lean = -0.18 * k;
        P.fl = [[18 + 14 * k, -62 - 10 * k], [20 + (reach + 6) * k, -66 - 22 * k]];
        P.bl = [[-6, -34], [-14, 0]];
        P.fa = [[-6, -104], [-24, -96]]; P.ba = [[18, -100], [26, -116]];
        if (a.kind === 'charge') { P.fl[1][1] = -80; P.lean = -0.3; }
      } else {
        const k = ph;
        P.lean = 0.1 * k;
        P.fa = [[20 + 20 * k, -108], [24 + (reach - 4) * k, -112]];
        P.ba = [[-4, -98], [8, -114]];
        if (f.crouch) { P.fa = [[30 + 14 * k, -66], [34 + reach * k, -70]]; }
      }
    }
    if (st === 'hit' || st === 'blockstun') { P.lean = 0.25; P.head[0] -= 10; P.neck[0] -= 6; P.fa = [[6, -104], [-6, -126]]; P.ba = [[-16, -104], [-28, -120]]; }
    if (st === 'winpose') { P.fa = [[24, -136], [28, -170]]; P.ba = [[-18, -104], [-6, -90]]; P.head[1] -= 2; }
    return P;
  }
  function fighter(ctx, f, t) {
    const d = f.d, x = sx(f.x), y = sy(f.y), hit = f.flash > 0, kai = f.key === 'kai';
    const air = GROUND - f.y;
    FX.shadow(ctx, x, GY + 4, 52 - Math.min(30, air * 0.08), 10, 0.5 - Math.min(0.3, air * 0.0006));
    if (f.chargeReady) FX.glow(ctx, x, y - 70, 110, kai ? '#ff9a3c' : '#6ec1ff', 0.35 + Math.sin(t * 10) * 0.15);
    ctx.save(); ctx.translate(x, y);
    if (f.state === 'ko') { ctx.translate(0, -20); ctx.rotate(-Math.min(1, f.t * 2.4) * 1.45 * f.facing); }
    ctx.scale(f.facing * 1.3, 1.3);
    const P = pose(f, t);
    ctx.rotate(P.lean);
    const body = hit ? '#ffffff' : d.color, trim = hit ? '#ffffff' : d.trim, dark = kai ? '#7a2a12' : '#16407a', pants = kai ? '#2c2c38' : '#1e3a78';
    // back limbs
    limb(ctx, P.hip[0] - 4, P.hip[1], P.bl[0][0], P.bl[0][1], P.bl[1][0], P.bl[1][1], 13, hit ? '#fff' : pants);
    limb(ctx, P.neck[0] - 8, P.neck[1] + 10, P.ba[0][0], P.ba[0][1], P.ba[1][0], P.ba[1][1], 10, hit ? '#fff' : dark);
    // feet
    ctx.fillStyle = INK; FX.disc(ctx, P.bl[1][0] + 4, P.bl[1][1] - 2, 9, 5); ctx.fill();
    // torso
    ctx.save(); ctx.beginPath();
    ctx.moveTo(P.hip[0] - 14, P.hip[1] + 4); ctx.lineTo(P.neck[0] - 18, P.neck[1] + 6); ctx.quadraticCurveTo(P.neck[0], P.neck[1] - 4, P.neck[0] + 18, P.neck[1] + 6); ctx.lineTo(P.hip[0] + 14, P.hip[1] + 4); ctx.closePath();
    FX.ink(ctx, hit ? '#fff' : FX.fade(ctx, -20, P.neck[1], 20, P.hip[1], [body, dark]), 2.5, INK);
    ctx.restore();
    if (!hit) {
      if (kai) { ctx.strokeStyle = trim; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(P.hip[0] - 15, P.hip[1] - 2); ctx.lineTo(P.hip[0] + 15, P.hip[1] - 2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(P.hip[0] + 8, P.hip[1]); ctx.lineTo(P.hip[0] + 4 + Math.sin(t * 8) * 3, P.hip[1] + 16); ctx.stroke(); }
      else { ctx.strokeStyle = trim; ctx.lineWidth = 3; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(P.neck[0] - 14 + k * 3, P.neck[1] + 12 + k * 12); ctx.lineTo(P.neck[0] + 14 - k * 3, P.neck[1] + 12 + k * 12); ctx.stroke(); } FX.disc(ctx, P.neck[0], P.neck[1] + 26, 6); ctx.fillStyle = trim; ctx.fill(); }
    }
    // front leg and foot
    limb(ctx, P.hip[0] + 4, P.hip[1], P.fl[0][0], P.fl[0][1], P.fl[1][0], P.fl[1][1], 14, hit ? '#fff' : pants);
    ctx.fillStyle = INK; FX.disc(ctx, P.fl[1][0] + 5, P.fl[1][1] - 2, 10, 5); ctx.fill();
    // head
    const hx = P.head[0], hy = P.head[1];
    FX.disc(ctx, hx, hy, 15); FX.ink(ctx, hit ? '#fff' : SKIN, 2.5, INK);
    if (kai) {
      ctx.fillStyle = hit ? '#fff' : '#2a1a14';
      FX.poly(ctx, [hx - 16, hy - 2, hx - 14, hy - 16, hx - 4, hy - 20, hx + 10, hy - 18, hx + 16, hy - 8, hx + 4, hy - 12, hx - 6, hy - 6]); ctx.fill();
      ctx.fillStyle = trim; ctx.fillRect(hx - 15, hy - 9, 30, 5);
      ctx.strokeStyle = trim; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(hx - 14, hy - 7); ctx.quadraticCurveTo(hx - 30, hy - 4 + Math.sin(t * 9) * 4, hx - 40, hy + 4 + Math.sin(t * 9 + 1) * 6); ctx.stroke();
    } else {
      ctx.fillStyle = hit ? '#fff' : body; ctx.beginPath(); ctx.arc(hx, hy, 15.5, Math.PI * 0.95, Math.PI * 2.15); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.fillStyle = '#ffffff'; FX.poly(ctx, [hx + 4, hy - 6, hx + 14, hy - 4, hx + 8, hy + 2]); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = trim; ctx.lineWidth = 1; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(hx, hy, 4 + k * 3.5, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
    }
    if (kai) { ctx.fillStyle = INK; ctx.fillRect(hx + 7, hy - 3, 3, 4); }
    // front arm and fist
    limb(ctx, P.neck[0] + 8, P.neck[1] + 10, P.fa[0][0], P.fa[0][1], P.fa[1][0], P.fa[1][1], 11, hit ? '#fff' : kai ? SKIN : body);
    FX.disc(ctx, P.fa[1][0], P.fa[1][1], 7.5); FX.ink(ctx, hit ? '#fff' : kai ? '#e9e2d6' : trim, 2.5, INK);
    ctx.restore();
    // swing arc on the active frames
    const a = f.atk;
    if (f.state === 'attack' && a && a._active) {
      const kick = a.kind !== 'punch', ay = y - (f.crouch ? 70 : kick ? 80 : 125);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = a.kind === 'charge' ? (kai ? '#ffb347' : '#9fdcff') : 'rgba(255,255,255,.7)'; ctx.lineWidth = a.kind === 'charge' ? 10 : 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(x, ay, a.range * 1.05, f.facing > 0 ? -0.6 : Math.PI - 0.6, f.facing > 0 ? 0.6 : Math.PI + 0.6); ctx.stroke(); ctx.restore();
    }
    if (f.block) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(120,200,255,.8)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(x + f.facing * 6, y - 90, 58, f.facing > 0 ? -1 : Math.PI - 1, f.facing > 0 ? 1 : Math.PI + 1); ctx.stroke();
      FX.glow(ctx, x + f.facing * 40, y - 90, 50, '#78c8ff', 0.35); ctx.restore();
    }
  }
  function projectile(ctx, p, t) {
    const x = sx(p.x), y = sy(p.y), dir = Math.sign(p.vx) || 1, kai = p.owner.key === 'kai';
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    if (kai) {
      for (let k = 0; k < 6; k++) { ctx.fillStyle = `rgba(79,195,247,${0.35 - k * 0.05})`; FX.disc(ctx, x - dir * k * 12, y, p.r * 2.2 - k * 1.8); ctx.fill(); }
      FX.glow(ctx, x, y, 60, '#4fc3f7', 0.9);
      ctx.fillStyle = '#e1f5fe'; FX.disc(ctx, x, y, p.r * 1.1); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, p.r * 2, t * 12, t * 12 + 2); ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(sx(p.owner.x) + dir * 20, sy(p.owner.y) - 110); ctx.quadraticCurveTo((x + sx(p.owner.x)) / 2, y - 18, x, y); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      for (let k = 0; k < 8; k++) { const a = k * TAU / 8 + t * 6; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * p.r * 2, y + Math.sin(a) * p.r * 2); ctx.lineWidth = 1.5; ctx.stroke(); }
      FX.disc(ctx, x, y, p.r * 0.9); ctx.fill();
      FX.glow(ctx, x, y, 30, '#ffffff', 0.5);
    }
    ctx.restore();
  }

  // ---------- HUD ----------
  function hud(ctx, s, t) {
    const v = FX.view, top = Math.max(v.y + 14, 10);
    const W = 470, H = 28;
    s.f.forEach((f, i) => {
      const left = i === 0, x = left ? SW / 2 - 70 - W : SW / 2 + 70, frac = f.hp / f.d.hp;
      look.hpShown[i] += (f.hp - look.hpShown[i]) * FX.ease(3);
      ctx.save(); ctx.translate(x, top + 24);
      FX.poly(ctx, left ? [0, 0, W, 0, W - 12, H, -12, H] : [0, 0, W, 0, W + 12, H, 12, H]); FX.ink(ctx, 'rgba(10,8,20,.85)', 3, '#f5c06a');
      ctx.save(); FX.poly(ctx, left ? [0, 0, W, 0, W - 12, H, -12, H] : [0, 0, W, 0, W + 12, H, 12, H]); ctx.clip();
      const lag = Math.max(0, look.hpShown[i] / f.d.hp), dir = left ? -1 : 1;
      const fillRect = (fr, col) => { ctx.fillStyle = col; if (left) ctx.fillRect(W - W * fr - 12, 0, W * fr + 12, H); else ctx.fillRect(0, 0, W * fr + 12, H); };
      fillRect(lag, '#ff5252');
      fillRect(Math.max(0, frac), FX.fade(ctx, 0, 0, 0, H, frac > 0.3 ? ['#fff176', '#f9a825'] : ['#ff8a65', '#d84315']));
      ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(-20, 0, W + 40, 6);
      ctx.restore();
      ctx.restore();
      FX.text(ctx, f.d.name, left ? x : x + W, top + 10, { size: 22, align: left ? 'left' : 'right', weight: 900, color: f.d.color, line: INK, width: 4 });
      FX.text(ctx, f.d.title, left ? x + 76 : x + W - 76, top + 11, { size: 14, align: left ? 'left' : 'right', color: '#e0d6f0', weight: 700 });
      for (let k = 0; k < DATA.round.winsNeeded; k++) {
        const px = left ? x + W - 16 - k * 26 : x + 16 + k * 26;
        FX.disc(ctx, px, top + 68, 9); FX.ink(ctx, k < f.wins ? '#ffd54f' : 'rgba(255,255,255,.12)', 2, INK);
        if (k < f.wins) FX.glow(ctx, px, top + 68, 18, '#ffd54f', 0.6);
      }
      // special moves ready lights
      const sp = f.d.specials, ready = f.projCd <= 0;
      FX.text(ctx, `${sp.proj.name} ${ready ? 'ready' : '…'}`, left ? x : x + W, top + 68, { size: 12, align: left ? 'left' : 'right', color: ready ? '#80d8ff' : '#7d7590', weight: 700 });
    });
    const low = s.timer <= 10;
    FX.box(ctx, SW / 2 - 52, top + 4, 104, 70, 12); FX.ink(ctx, 'rgba(10,8,20,.9)', 3, '#f5c06a');
    FX.text(ctx, `${Math.ceil(s.timer)}`, SW / 2, top + 40, { size: 44, weight: 900, color: low && Math.floor(t * 4) % 2 ? '#ff5252' : '#fff8e1' });
    FX.text(ctx, `ROUND ${s.round}`, SW / 2, top + 88, { size: 14, weight: 900, color: '#f5c06a', line: INK, width: 3 });
  }
  function controlsStrip(ctx) {
    const y = SH - 26;
    ctx.fillStyle = 'rgba(10,8,20,.65)'; FX.box(ctx, 160, y - 16, SW - 320, 32, 16); ctx.fill();
    FX.text(ctx, 'Arrows move · Up jump · Down crouch · J punch · K kick · hold away to block · Down, forward, J: projectile · hold back 1.5 s, forward + J: charge', SW / 2, y, { size: 13, color: '#d8cfe8', fit: SW - 360 });
  }

  // ---------- title / end ----------
  function drawTitle(ctx, s) {
    const v = FX.begin(ctx, SW, SH), t = v.t;
    ctx.fillStyle = '#140f2e'; ctx.fillRect(v.x, v.y, v.w, v.h);
    stage(ctx, v, t);
    ctx.fillStyle = 'rgba(10,6,24,.55)'; ctx.fillRect(v.x, v.y, v.w, v.h);
    const demo = (key, x, facing) => ({ key, d: DATA.fighters[key], x, y: GROUND, facing, state: 'idle', t: t, onGround: true, crouch: false, block: false, flash: 0, atk: null });
    fighter(ctx, demo('kai', 40, 1), t); fighter(ctx, demo('vex', 920, -1), t);
    FX.text(ctx, 'KAI', SW / 2 - 170, 150, { size: 110, weight: 900, color: FX.fade(ctx, 0, 100, 0, 200, ['#ffd180', '#ff7043']), line: INK, width: 10 });
    FX.text(ctx, 'VS', SW / 2, 158, { size: 60, weight: 900, color: '#fff8e1', line: INK, width: 8 });
    FX.text(ctx, 'VEX', SW / 2 + 180, 150, { size: 110, weight: 900, color: FX.fade(ctx, 0, 100, 0, 200, ['#b3e5fc', '#42a5f5']), line: INK, width: 10 });
    FX.text(ctx, 'Two rivals. One final kick.', SW / 2, 236, { size: 26, color: '#ffe0f0', weight: 700, line: INK, width: 4 });
    FX.box(ctx, SW / 2 - 330, 280, 660, 196, 16); FX.ink(ctx, 'rgba(10,8,20,.85)', 2, 'rgba(245,192,106,.6)');
    const rows = [['← →', 'move · Up jump · Down crouch'], ['J  K', 'punch · kick'], ['away', 'hold to block'], ['↓ → J', 'Pulse Blast'], ['hold ← , → J', 'Dragon Kick charge']];
    rows.forEach(([k, w], i) => {
      const y = 312 + i * 34; ctx.font = `800 16px ${FONT}`; const kw = ctx.measureText(k).width + 20;
      FX.box(ctx, SW / 2 - 20 - kw, y - 14, kw, 28, 6); FX.ink(ctx, '#fff8e1', 1.5, INK);
      FX.text(ctx, k, SW / 2 - 20 - kw / 2, y, { size: 16, weight: 800, color: INK });
      FX.text(ctx, w, SW / 2, y + 1, { size: 18, align: 'left', color: '#fff8e1', weight: 700 });
    });
    FX.text(ctx, 'You are Kai. Vex is played by the computer. First to 2 rounds wins.', SW / 2, 500, { size: 18, color: '#ffe0f0', line: INK, width: 3 });
    ctx.globalAlpha = v.calm ? 1 : 0.7 + Math.sin(t * 4) * 0.3;
    FX.text(ctx, 'PRESS ENTER TO FIGHT', SW / 2, 690, { size: 34, weight: 900, color: '#ffd54f', line: INK, width: 6 });
    ctx.globalAlpha = 1;
    FX.vignette(ctx, 0.5);
  }
  function banner(ctx, str, sub, col, a) {
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(10,6,24,.55)'; ctx.fillRect(FX.view.x, 300, FX.view.w, 140);
    FX.text(ctx, str, SW / 2, 360, { size: 72, weight: 900, color: col, line: INK, width: 9, fit: SW - 100 });
    if (sub) FX.text(ctx, sub, SW / 2, 414, { size: 24, weight: 800, color: '#fff8e1', line: INK, width: 4 });
    ctx.globalAlpha = 1;
  }

  // ---------- frame ----------
  function watch(s) {
    if (look.phase !== s.phase) {
      if (s.phase === 'fight' && look.phase !== 'roundend') FX.clear();
      if (s.phase === 'fight') { look.fightT = 0; look.hpShown = s.f.map(f => f.hp); }
      look.phase = s.phase;
    }
    look.fightT = (look.fightT || 0) + FX.view.dt;
    s.f.forEach((f, i) => {
      if (f.hp < look.hp[i]) {
        const big = look.hp[i] - f.hp >= 10, x = sx(f.x), y = sy(f.y) - 100, col = f.state === 'blockstun' ? '#80d8ff' : '#ffe082';
        FX.burst(big ? 22 : 12, big ? 420 : 260, { x, y, life: 0.35, size: 3, color: col, kind: 'spark', width: 3 });
        FX.emit({ x, y, life: 0.25, size: 10, grow: big ? 260 : 160, color: col, kind: 'ring', width: 6 });
        FX.emit({ x, y: y - 40, vy: -60, life: 0.8, size: 22, color: '#fff8e1', kind: 'text', str: `${Math.round(look.hp[i] - f.hp)}` });
        look.shake = Math.max(look.shake, big ? 0.22 : 0.1);
      }
      if (f.onGround && look.air && look.air[i] && !FX.view.calm) FX.burst(6, 90, { x: sx(f.x), y: GY, life: 0.4, size: 4, grow: 10, color: 'rgba(220,200,230,.5)', kind: 'smoke', vy: -20 });
      look.hp[i] = f.hp;
    });
    look.air = s.f.map(f => !f.onGround);
    look.shake = Math.max(0, look.shake - FX.view.dt);
  }
  function draw(ctx, s) {
    if (s.phase === 'title') { look.phase = s.phase; drawTitle(ctx, s); return; }
    const v = FX.begin(ctx, SW, SH), t = v.t;
    watch(s);
    ctx.fillStyle = '#140f2e'; ctx.fillRect(v.x, v.y, v.w, v.h);
    ctx.save();
    if (look.shake > 0 && !v.calm) ctx.translate((Math.random() - 0.5) * look.shake * 40, (Math.random() - 0.5) * look.shake * 30);
    stage(ctx, v, t);
    const order = [...s.f].sort((a, b) => (a.state === 'attack') - (b.state === 'attack'));
    for (const f of order) fighter(ctx, f, t);
    for (const p of s.projs) projectile(ctx, p, t);
    FX.particles(ctx);
    ctx.restore();
    FX.vignette(ctx, 0.45);
    hud(ctx, s, t);
    controlsStrip(ctx);
    if (s.phase === 'fight' && look.fightT < 1.2) {
      const k = look.fightT;
      banner(ctx, k < 0.7 ? `ROUND ${s.round}` : 'FIGHT!', null, k < 0.7 ? '#fff8e1' : '#ffd54f', Math.min(1, (1.2 - k) * 3));
    }
    if (s.phase === 'roundend') {
      const w = s.winner;
      const ko = s.f.some(f => f.hp <= 0);
      banner(ctx, ko ? 'K.O.!' : 'TIME!', w ? `${w.d.name} takes round ${s.round}` : 'Round draw', ko ? '#ff5252' : '#ffd54f', Math.min(1, s.endT * 3));
    }
    if (s.phase === 'matchend') {
      const w = s.f[0].wins > s.f[1].wins ? s.f[0] : s.f[1];
      const a = Math.min(1, s.endT * 2);
      ctx.globalAlpha = a; ctx.fillStyle = 'rgba(10,6,24,.6)'; ctx.fillRect(v.x, v.y, v.w, v.h); ctx.globalAlpha = 1;
      banner(ctx, `${w.d.name} WINS!`, `${s.f[0].wins} – ${s.f[1].wins}  ·  Press Enter for the title screen`, w.d.color, a);
      if (!v.calm && Math.random() < 0.5) FX.emit({ x: v.x + Math.random() * v.w, y: v.y - 10, vx: (Math.random() - 0.5) * 60, vy: 120, life: 5, size: 5, color: [w.d.color, w.d.trim, '#fff8e1'][Math.floor(Math.random() * 3)], kind: 'chunk', g: 40 });
    }
  }
  return { draw, VW, VH };
})();
