'use strict';
// Kai Versus Vex — canvas renderer. 2D fighter: dusk rooftop stage,
// parallax city, detailed fighters with attack/block/KO poses,
// energy projectiles, hit sparks, HUD with portraits and round pips.
const RENDER = (() => {
  const VW = 960, VH = 540, GROUND = DATA.stage.ground;
  const GY = () => VH - 90;

  function fighterColor(f) { return f.flash > 0 ? '#fff' : f.d.color; }

  // ---------- stage ----------
  function drawSky(ctx, vw, vh, t) {
    const g = ctx.createLinearGradient(0, 0, 0, GY());
    g.addColorStop(0, '#0a0e1e');
    g.addColorStop(0.45, '#1a2340');
    g.addColorStop(0.75, '#3a2a4a');
    g.addColorStop(1, '#6a3a4a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, vw, GY() + 2);
    // stars up top
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    for (let i = 0; i < 60; i++) {
      const sx = (i * 167) % vw, sy = (i * 89) % (GY() * 0.5);
      ctx.globalAlpha = 0.3 + 0.7 * Math.abs(Math.sin(t * 1.5 + i));
      ctx.fillRect(sx, sy, i % 6 === 0 ? 2 : 1, i % 6 === 0 ? 2 : 1);
    }
    ctx.globalAlpha = 1;
    // low sun
    const sunX = vw * 0.72, sunY = GY() - 150;
    const sg = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, 90);
    sg.addColorStop(0, 'rgba(255,180,90,0.5)'); sg.addColorStop(1, 'rgba(255,120,60,0)');
    ctx.fillStyle = sg; ctx.fillRect(sunX - 90, sunY - 90, 180, 180);
    ctx.fillStyle = '#ffb060'; ctx.beginPath(); ctx.arc(sunX, sunY, 26, 0, 7); ctx.fill();
    // far skyline — slow parallax implied by fixed placement
    ctx.fillStyle = '#141c30';
    let bx = -20;
    while (bx < vw + 20) {
      const bw = 46 + ((bx * 7 + 100) % 60), bh = 70 + ((bx * 13 + 40) % 110);
      ctx.fillRect(bx, GY() - bh - 70, bw, bh + 70);
      bx += bw + 10;
    }
    // near skyline with lit windows
    bx = -30;
    while (bx < vw + 30) {
      const bw = 60 + ((bx * 11 + 7) % 70), bh = 50 + ((bx * 17 + 13) % 80);
      ctx.fillStyle = '#0e1526'; ctx.fillRect(bx, GY() - bh - 40, bw, bh + 40);
      // windows
      ctx.fillStyle = 'rgba(255,210,120,0.35)';
      for (let wy = GY() - bh - 34; wy < GY() - 48; wy += 12) {
        for (let wx = bx + 6; wx < bx + bw - 6; wx += 11) {
          if (((wx * 31 + wy * 17) | 0) % 4 === 0) ctx.fillRect(wx, wy, 3, 4);
        }
      }
      bx += bw + 14;
    }
    // drifting clouds
    ctx.fillStyle = 'rgba(200,180,220,0.10)';
    for (let i = 0; i < 4; i++) {
      const cx = ((t * (6 + i * 3) + i * 260) % (vw + 300)) - 150;
      const cy = 40 + i * 34;
      ctx.beginPath(); ctx.ellipse(cx, cy, 90 + i * 20, 12 + i * 3, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + 60, cy + 6, 60, 9, 0, 0, 7); ctx.fill();
    }
  }

  function drawFloor(ctx, vw, vh, t) {
    // rooftop slab
    const g = ctx.createLinearGradient(0, GY(), 0, vh);
    g.addColorStop(0, '#3a2c1e'); g.addColorStop(1, '#1e150e');
    ctx.fillStyle = g; ctx.fillRect(0, GY(), vw, vh - GY());
    // edge highlight
    ctx.fillStyle = '#c8a24a'; ctx.fillRect(0, GY() - 3, vw, 3);
    ctx.fillStyle = 'rgba(255,220,140,0.15)'; ctx.fillRect(0, GY() - 6, vw, 3);
    // perspective seams
    ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 1;
    for (let x = 0; x < vw; x += 70) {
      ctx.beginPath(); ctx.moveTo(x, GY()); ctx.lineTo(x - 55, vh); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.2)';
    for (let y = GY() + 18; y < vh; y += 26) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(vw, y + (y - GY()) * 0.15); ctx.stroke();
    }
    // rooftop props: vents + antenna silhouette on edges
    ctx.fillStyle = '#241a10';
    ctx.fillRect(30, GY() - 34, 44, 34); ctx.fillRect(vw - 90, GY() - 26, 34, 26);
    ctx.strokeStyle = '#241a10'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(vw * 0.15, GY()); ctx.lineTo(vw * 0.15, GY() - 90); ctx.stroke();
    // warning light blink on antenna
    if (Math.sin(t * 4) > 0) {
      ctx.fillStyle = '#ff5252'; ctx.beginPath(); ctx.arc(vw * 0.15, GY() - 92, 3, 0, 7); ctx.fill();
    }
    // crowd silhouettes along the front edge
    ctx.fillStyle = 'rgba(10,8,14,0.85)';
    for (let x = 8; x < vw; x += 26) {
      const bob = Math.sin(t * 3 + x * 0.7) * 1.5;
      ctx.beginPath(); ctx.arc(x, vh - 6 + bob, 7, Math.PI, 0); ctx.fill();
      ctx.fillRect(x - 8, vh - 8 + bob, 16, 8);
      // phone lights
      if ((x * 13) % 3 === 0) {
        ctx.fillStyle = 'rgba(140,200,255,0.8)';
        ctx.fillRect(x + 3, vh - 14 + bob, 2, 3);
        ctx.fillStyle = 'rgba(10,8,14,0.85)';
      }
    }
  }

  // ---------- fighter ----------
  function drawFighter(ctx, f, i, t) {
    const x = f.x, baseY = GY();
    const dy = (GROUND - f.y) / GROUND * 160;
    const air = !f.onGround;
    const fy = baseY - (air ? 118 : 96) + dy * 0.55 - (air ? 60 : 0);
    const col = fighterColor(f);
    const trim = f.d.trim;
    const dir = f.facing;
    ctx.save();
    // screen shake
    if (f.shakeT > 0) ctx.translate((Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3);
    ctx.translate(x, fy);
    if (f.state === 'ko') ctx.rotate(Math.min(1, f.t * 2.2) * 1.5 * dir);
    const crouchK = f.crouch ? 0.72 : 1;
    const hh = 96 * crouchK;
    ctx.scale(dir, 1);
    const atk = f.state === 'attack' && f.atk;
    const atkK = atk ? Math.min(1, f.t / (f.atk.s + f.atk.a * 0.5)) : 0;
    const legSwing = f.state === 'walk' ? Math.sin(f.t * 14) * 9 : 0;

    // shadow on ground (shrinks with height)
    ctx.save();
    ctx.scale(dir, 1);
    const hFrac = Math.min(1, Math.max(0.25, (GROUND - f.y) / GROUND));
    ctx.fillStyle = `rgba(0,0,0,${0.4 * hFrac})`;
    ctx.beginPath(); ctx.ellipse(0, baseY - fy + 4, 26 * hFrac + 8, 7 * hFrac + 2, 0, 0, 7); ctx.fill();
    ctx.restore();

    // legs — stance
    ctx.strokeStyle = '#1c2530'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-4, hh - 30); ctx.lineTo(-12 + legSwing * 0.5, hh); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(4, hh - 30); ctx.lineTo(14 - legSwing * 0.5, hh); ctx.stroke();
    // feet
    ctx.fillStyle = '#111';
    ctx.fillRect(-18 + legSwing * 0.5, hh - 4, 12, 5);
    ctx.fillRect(8 - legSwing * 0.5, hh - 4, 12, 5);

    // torso — gi with shading
    const tg = ctx.createLinearGradient(-14, 0, 14, 0);
    tg.addColorStop(0, shade(col, -30)); tg.addColorStop(0.5, col); tg.addColorStop(1, shade(col, -15));
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.moveTo(-15, hh * 0.44); ctx.lineTo(15, hh * 0.44);
    ctx.lineTo(12, hh * 0.44 + hh * 0.52); ctx.lineTo(-12, hh * 0.44 + hh * 0.52);
    ctx.closePath(); ctx.fill();
    // gi belt + trim
    ctx.fillStyle = trim; ctx.fillRect(-15, hh * 0.44 + hh * 0.3, 30, 7);
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(-15, hh * 0.44 + hh * 0.52 - 6, 30, 6);
    // chest emblem
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.arc(2, hh * 0.52, 5, 0, 7); ctx.fill();
    ctx.fillStyle = trim;
    ctx.beginPath(); ctx.arc(2, hh * 0.52, 2.5, 0, 7); ctx.fill();

    // head
    ctx.fillStyle = '#ffcc9e'; ctx.beginPath(); ctx.arc(3, hh * 0.3, 12, 0, 7); ctx.fill();
    // hair / headband
    ctx.fillStyle = trim;
    ctx.beginPath(); ctx.arc(1, hh * 0.26, 11.5, Math.PI * 1.0, Math.PI * 1.95); ctx.fill();
    ctx.fillRect(-10, hh * 0.3 - 13, 26, 5);
    // headband tails flutter
    ctx.strokeStyle = trim; ctx.lineWidth = 3;
    const fl = Math.sin(f.t * 6) * 3;
    ctx.beginPath(); ctx.moveTo(-8, hh * 0.3 - 10); ctx.quadraticCurveTo(-18, hh * 0.3 - 14 + fl, -24, hh * 0.3 - 8 + fl); ctx.stroke();
    // eye
    ctx.fillStyle = '#222'; ctx.fillRect(8, hh * 0.28, 3.5, 4);
    // brow scowl when attacking
    if (atk) { ctx.strokeStyle = '#222'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(5, hh * 0.22); ctx.lineTo(12, hh * 0.25); ctx.stroke(); }

    // arms — attack extends
    const ext = atk ? 30 + atkK * 26 : f.block ? 4 : 8;
    const punchArm = atk ? 1 : -1;
    ctx.strokeStyle = col; ctx.lineWidth = 10; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-8, hh * 0.5); ctx.lineTo(-14 - ext * 0.4, hh * 0.54); ctx.stroke(); // back arm
    ctx.beginPath(); ctx.moveTo(8, hh * 0.5); ctx.lineTo(ext, hh * 0.52 - (air ? -6 : 0)); ctx.stroke(); // front arm
    ctx.strokeStyle = '#ffcc9e'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(ext, hh * 0.52); ctx.lineTo(ext + (atk ? 14 : 10), hh * 0.5); ctx.stroke(); // fist
    // energy aura on charge attack
    if (atk && f.atk.kind === 'charge') {
      ctx.strokeStyle = f.d.specials ? f.d.specials.charge.name === 'Dragon Kick' ? '#ff8a50' : '#b46bff' : '#fff';
      ctx.globalAlpha = 0.5 + atkK * 0.5; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, hh * 0.5, 40 + atkK * 18, 0, 7); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    // block aura
    if (f.block && f.onGround) {
      ctx.strokeStyle = 'rgba(120,200,255,0.75)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(-10, hh * 0.5, 36, -1.3, 1.3); ctx.stroke();
      ctx.strokeStyle = 'rgba(120,200,255,0.3)'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(-10, hh * 0.5, 36, -1.3, 1.3); ctx.stroke();
    }
    ctx.restore();
  }
  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.min(255, Math.max(0, (n >> 16) + amt)), g = Math.min(255, Math.max(0, ((n >> 8) & 255) + amt)), b = Math.min(255, Math.max(0, (n & 255) + amt));
    return `rgb(${r},${g},${b})`;
  }

  function draw(ctx, s, vw, vh) {
    ctx.fillStyle = '#0d1420'; ctx.fillRect(0, 0, vw, vh);
    const t = s.time || 0;
    drawSky(ctx, vw, vh, t);
    drawFloor(ctx, vw, vh, t);

    if (s.phase === 'title') return drawTitle(ctx, s, vw, vh);
    if (s.phase === 'matchend') return drawMatchEnd(ctx, s, vw, vh);

    ctx.save();
    // screen shake
    if (s.shake > 0) ctx.translate((Math.random() - 0.5) * s.shake * 10, (Math.random() - 0.5) * s.shake * 10);

    // projectiles — energy bolts with trail
    for (const p of s.projs) {
      const py = GY() - (GROUND - p.y) * 0.9 - 60;
      const x = p.x;
      ctx.save();
      ctx.shadowColor = p.color; ctx.shadowBlur = 16;
      // trail
      ctx.strokeStyle = p.color; ctx.globalAlpha = 0.4; ctx.lineWidth = p.r * 1.2;
      ctx.beginPath(); ctx.moveTo(x - Math.sign(p.vx) * 26, py); ctx.lineTo(x, py); ctx.stroke();
      ctx.globalAlpha = 1;
      // bolt
      const g = ctx.createRadialGradient(x, py, 0, x, py, p.r * 2);
      g.addColorStop(0, '#fff'); g.addColorStop(0.4, p.color); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, py, p.r * 2, 0, 7); ctx.fill();
      ctx.restore();
    }
    // hit sparks
    if (s.particles) {
      for (const pt of s.particles) {
        const py = GY() - (GROUND - pt.y) * 0.9 - 60;
        const a = Math.max(0, 1 - pt.t / 0.3);
        ctx.globalAlpha = a;
        ctx.fillStyle = '#ffd54f';
        for (let i = 0; i < 6; i++) {
          const an = i * 1.05 + pt.x;
          const r = (1 - a) * 26 + 4;
          ctx.fillRect(pt.x + Math.cos(an) * r - 1.5, py + Math.sin(an) * r - 1.5, 3, 3);
        }
        ctx.globalAlpha = 1;
      }
    }
    drawFighter(ctx, s.f[0], 0, t);
    drawFighter(ctx, s.f[1], 1, t);
    ctx.restore();

    hud(ctx, s, vw, t);
    if (s.phase === 'roundend' || s.phase === 'fight') {
      if (s.msgT > 0) {
        ctx.fillStyle = '#ffd54f'; ctx.font = 'bold 28px monospace'; ctx.textAlign = 'center';
        ctx.shadowColor = '#ffd54f'; ctx.shadowBlur = 12;
        ctx.fillText(s.msg, vw / 2, 96); ctx.shadowBlur = 0;
      }
      if (s.phase === 'roundend') {
        ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, 0, vw, vh);
        const widx = s.f[0].wins > s.f[1].wins ? 0 : 1;
        ctx.fillStyle = s.f[widx].d.color; ctx.font = 'bold 52px monospace'; ctx.textAlign = 'center';
        ctx.fillText('K.O.', vw / 2, vh / 2 - 10);
        ctx.fillStyle = '#fff'; ctx.font = 'bold 20px monospace';
        ctx.fillText(`${s.f[widx].d.name} takes the round`, vw / 2, vh / 2 + 28);
      }
    }
    if (s.timer <= 10 && s.phase === 'fight') {
      const pulse = 1 + Math.sin(t * 8) * 0.12;
      ctx.fillStyle = s.timer <= 5 ? '#ef5350' : '#ffd54f';
      ctx.font = `bold ${Math.round(44 * pulse)}px monospace`; ctx.textAlign = 'center';
      ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 16;
      ctx.fillText(Math.ceil(s.timer), vw / 2, 70); ctx.shadowBlur = 0;
    }
  }

  function bar(ctx, x, y, w, h, frac, col) {
    ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
    ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.lineWidth = 1;
    ctx.strokeRect(x - 3.5, y - 3.5, w + 7, h + 7);
    ctx.fillStyle = '#1a1a1a'; ctx.fillRect(x, y, w, h);
    const f = Math.max(0, Math.min(1, frac));
    if (f > 0) {
      const g = ctx.createLinearGradient(x, 0, x + w, 0);
      g.addColorStop(0, shade(col, -25)); g.addColorStop(0.5, col); g.addColorStop(1, shade(col, -20));
      ctx.fillStyle = g; ctx.fillRect(x, y, w * f, h);
      ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fillRect(x, y, w * f, h / 2);
    }
    // segment ticks
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    for (let i = 1; i < 4; i++) ctx.fillRect(x + (w / 4) * i, y, 1, h);
  }

  function portrait(ctx, x, y, f, flip) {
    // mini fighter bust
    ctx.save(); ctx.translate(x, y); if (flip) ctx.scale(-1, 1);
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.arc(0, 0, 20, 0, 7); ctx.fill();
    ctx.strokeStyle = f.d.color; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 20, 0, 7); ctx.stroke();
    ctx.fillStyle = f.d.color; ctx.fillRect(-11, 4, 22, 14);
    ctx.fillStyle = '#ffcc9e'; ctx.beginPath(); ctx.arc(1, -8, 9, 0, 7); ctx.fill();
    ctx.fillStyle = f.d.trim; ctx.fillRect(-10, -17, 22, 6);
    ctx.fillStyle = '#222'; ctx.fillRect(5, -10, 2.5, 3);
    ctx.restore();
  }

  function hud(ctx, s, vw, t) {
    const [a, b] = s.f;
    // top bar
    ctx.fillStyle = 'rgba(6,10,20,0.7)'; ctx.fillRect(0, 0, vw, 70);
    ctx.fillStyle = 'rgba(127,212,255,0.15)'; ctx.fillRect(0, 69, vw, 1);
    // portraits + names
    portrait(ctx, 44, 26, a, false);
    portrait(ctx, vw - 44, 26, b, true);
    ctx.font = 'bold 14px monospace'; ctx.textAlign = 'left';
    ctx.fillStyle = a.d.color; ctx.fillText(`${a.d.name}`, 74, 22);
    ctx.font = '10px monospace'; ctx.fillStyle = '#9ab';
    ctx.fillText(a.d.title, 74, 36);
    ctx.textAlign = 'right'; ctx.fillStyle = b.d.color;
    ctx.fillText(`${b.d.name}`, vw - 74, 22);
    ctx.fillStyle = '#9ab'; ctx.fillText(b.d.title, vw - 74, 36);
    ctx.textAlign = 'left';
    // hp bars
    bar(ctx, 90, 44, vw / 2 - 130, 14, a.hp / a.d.hp, '#7cb342');
    bar(ctx, vw / 2 + 40, 44, vw / 2 - 130, 14, b.hp / b.d.hp, '#7cb342');
    // round pips
    for (let i = 0; i < DATA.round.winsNeeded; i++) {
      ctx.fillStyle = i < a.wins ? a.d.color : '#2a2a3a'; ctx.beginPath(); ctx.arc(30 + i * 16, 62, 5, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = i < b.wins ? b.d.color : '#2a2a3a'; ctx.beginPath(); ctx.arc(vw - 30 - i * 16, 62, 5, 0, 7); ctx.fill();
      ctx.stroke();
    }
    // timer
    ctx.fillStyle = '#fff'; ctx.font = 'bold 26px monospace'; ctx.textAlign = 'center';
    ctx.fillText(`${Math.ceil(s.timer)}`, vw / 2, 56);
    ctx.font = 'bold 11px monospace'; ctx.fillStyle = '#9ab';
    ctx.fillText(`ROUND ${s.round}`, vw / 2, 16);
    ctx.textAlign = 'left';
    // control hints
    ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.font = '10px monospace';
    ctx.fillText(`P1: ARROWS move/jump · J punch · K kick · D+F+J Pulse Blast · hold BACK 1.5s then F+K Dragon Kick`, 12, VH - 12);
    ctx.textAlign = 'right';
    ctx.fillText('VEX: CPU', vw - 12, VH - 12);
    ctx.textAlign = 'left';
  }

  function drawTitle(ctx, s, vw, vh) {
    drawSky(ctx, vw, vh, s.time || 0); drawFloor(ctx, vw, vh, s.time || 0);
    ctx.fillStyle = 'rgba(4,8,18,0.55)'; ctx.fillRect(0, 0, vw, vh);
    ctx.textAlign = 'center';
    //VS emblem
    ctx.font = 'bold 90px monospace';
    ctx.fillStyle = DATA.fighters.kai.color; ctx.fillText('KAI', vw / 2 - 90, vh / 2 - 60);
    ctx.fillStyle = DATA.fighters.vex.color; ctx.fillText('VEX', vw / 2 + 90, vh / 2 - 60);
    ctx.fillStyle = '#ffd54f'; ctx.font = 'bold 40px monospace';
    ctx.fillText('VS', vw / 2, vh / 2 - 48);
    ctx.fillStyle = '#ffd54f'; ctx.font = 'bold 54px monospace';
    ctx.fillText('KAI VERSUS VEX', vw / 2, vh / 2 + 30);
    ctx.fillStyle = '#90caf9'; ctx.font = 'bold 18px monospace';
    ctx.fillText('Two rivals. One final kick.', vw / 2, vh / 2 + 62);
    ctx.fillStyle = '#bbb'; ctx.font = '14px monospace';
    ctx.fillText('KAI (pulse adept)  vs  VEX (thread slinger, CPU)', vw / 2, vh / 2 + 96);
    ctx.fillStyle = '#9e9e9e'; ctx.font = '13px monospace';
    ctx.fillText('ARROWS move · UP jump (UP+side = directional) · DOWN crouch · DOWN+attack = low', vw / 2, vh / 2 + 126);
    ctx.fillText('attack in air = air attack · hold AWAY = block · tap FWD twice = quick hop', vw / 2, vh / 2 + 148);
    ctx.fillText('DOWN then FWD then attack = projectile · hold BACK 1.5s, FWD+attack = charge', vw / 2, vh / 2 + 170);
    const pulse = 0.6 + Math.sin((s.time || 0) * 3) * 0.4;
    ctx.fillStyle = `rgba(255,213,79,${pulse})`; ctx.font = 'bold 19px monospace';
    ctx.fillText('— PRESS ENTER TO FIGHT —', vw / 2, vh / 2 + 214);
  }

  function drawMatchEnd(ctx, s, vw, vh) {
    ctx.fillStyle = 'rgba(0,0,0,0.72)'; ctx.fillRect(0, 0, vw, vh);
    const w = s.f[0].wins > s.f[1].wins ? s.f[0] : s.f[1];
    ctx.textAlign = 'center';
    ctx.fillStyle = w.d.color; ctx.font = 'bold 50px monospace';
    ctx.fillText(`${w.d.name} WINS!`, vw / 2, vh / 2 - 30);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 26px monospace';
    ctx.fillText(`${s.f[0].wins} — ${s.f[1].wins}`, vw / 2, vh / 2 + 16);
    ctx.fillStyle = '#9ab'; ctx.font = '14px monospace';
    ctx.fillText('ENTER — title', vw / 2, vh / 2 + 56);
  }

  return { draw, VW, VH };
})();
if (typeof module !== 'undefined') module.exports = RENDER;
