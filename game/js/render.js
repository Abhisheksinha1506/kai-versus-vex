'use strict';
const RENDER = (() => {
  const VW = 960, VH = 540, GROUND = DATA.stage.ground;
  const CY = vh => vh; //
  const GY = () => VH - 90;

  function fighterColor(f, i) { return f.flash > 0 ? '#fff' : f.d.color; }

  function drawFighter(ctx, f, i) {
    const x = f.x, gy = GY() - (GROUND - f.y); // y measured up from ground baseline
    const baseY = GY();
    const h = 90; // pixel height standing
    const dy = (GROUND - f.y) / GROUND * 160; // air offset
    const fy = baseY - h + dy * 0.9;
    const air = !f.onGround;
    const col = fighterColor(f, i);
    const trim = f.d.trim;
    ctx.save();
    ctx.translate(x, fy);
    if (f.state === 'ko') ctx.rotate(Math.min(1, f.t * 2) * 1.4 * f.facing);
    const crouchK = f.crouch ? 0.72 : 1;
    const hh = h * crouchK;
    ctx.scale(f.facing, 1);
    // legs
    ctx.strokeStyle = '#263238'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    const legSwing = f.state === 'walk' ? Math.sin(f.t * 14) * 8 : 0;
    ctx.beginPath(); ctx.moveTo(0, hh - 26); ctx.lineTo(-10 + legSwing * 0.4, hh); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, hh - 26); ctx.lineTo(10 - legSwing * 0.4, hh); ctx.stroke();
    // torso
    ctx.fillStyle = col;
    ctx.fillRect(-13, hh * 0.42, 26, hh * 0.5);
    ctx.fillStyle = trim; ctx.fillRect(-13, hh * 0.42, 26, 6);
    // head + hair/headband
    ctx.fillStyle = '#ffcc9e'; ctx.beginPath(); ctx.arc(2, hh * 0.3, 11, 0, 7); ctx.fill();
    ctx.fillStyle = trim; ctx.fillRect(-9, hh * 0.3 - 12, 22, 6);
    ctx.fillStyle = '#222'; ctx.fillRect(6, hh * 0.28, 3, 3);
    // arms — attack pose extends front arm
    const atk = f.state === 'attack' && f.atk;
    const ext = atk ? 26 : 6;
    ctx.strokeStyle = col; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(0, hh * 0.5); ctx.lineTo(ext + (atk ? 14 : 0), hh * 0.52); ctx.stroke();
    ctx.strokeStyle = '#ffcc9e'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(ext + (atk ? 14 : 0), hh * 0.52); ctx.lineTo(ext + (atk ? 30 : 12), hh * 0.5); ctx.stroke();
    if (f.block) { ctx.strokeStyle = 'rgba(120,200,255,0.7)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, hh * 0.5, 34, -1.2, 1.2); ctx.stroke(); }
    ctx.restore();
    // hp pip handled by HUD
  }

  function draw(ctx, s, vw, vh) {
    ctx.fillStyle = '#0d1420'; ctx.fillRect(0, 0, vw, vh);
    // sky gradient bands
    for (let i = 0; i < 6; i++) { ctx.fillStyle = `rgba(60,90,140,${0.05 + i * 0.03})`; ctx.fillRect(0, 40 + i * 60, vw, 30); }
    // distant city silhouette
    ctx.fillStyle = '#16233a';
    let bx = 0;
    while (bx < vw) { const bw = 40 + ((bx * 7) % 50); const bh = 60 + ((bx * 13) % 90); ctx.fillRect(bx, GY() - bh - 60, bw, bh + 60); bx += bw + 8; }
    // stage floor
    ctx.fillStyle = '#2b2118'; ctx.fillRect(0, GY(), vw, vh - GY());
    ctx.strokeStyle = '#c8a24a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, GY()); ctx.lineTo(vw, GY()); ctx.stroke();
    ctx.strokeStyle = 'rgba(200,162,74,0.25)'; ctx.lineWidth = 1;
    for (let x = 0; x < vw; x += 60) { ctx.beginPath(); ctx.moveTo(x, GY()); ctx.lineTo(x - 40, vh); ctx.stroke(); }

    if (s.phase === 'title') return drawTitle(ctx, s, vw, vh);
    if (s.phase === 'matchend') return drawMatchEnd(ctx, s, vw, vh);

    // projectiles
    for (const p of s.projs) {
      ctx.fillStyle = p.color; ctx.shadowColor = p.color; ctx.shadowBlur = 14;
      ctx.beginPath(); ctx.arc(p.x, GY() - (GROUND - p.y) * 0.9 - 60, p.r, 0, 7); ctx.fill();
      ctx.shadowBlur = 0;
    }
    // fighters (p2 = CPU)
    drawFighter(ctx, s.f[0], 0);
    drawFighter(ctx, s.f[1], 1);
    if (s.shake > 0) { /* shake applied via translate in game loop ideally; simple flash */ }

    // HUD
    hud(ctx, s, vw);
    if (s.phase === 'roundend' || s.phase === 'fight') {
      if (s.msgT > 0) { ctx.fillStyle = '#ffd54f'; ctx.font = 'bold 26px monospace'; ctx.textAlign = 'center'; ctx.fillText(s.msg, vw / 2, 90); }
      if (s.phase === 'roundend') { ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(0, 0, vw, vh); ctx.fillStyle = '#fff'; ctx.font = 'bold 40px monospace'; ctx.textAlign = 'center'; ctx.fillText('ROUND ' + (s.f[0].wins + s.f[1].wins - (s.f[0].wins === s.f[1].wins ? 0 : 1)) , vw / 2, vh / 2); }
    }
    if (s.timer <= 10 && s.phase === 'fight') { ctx.fillStyle = '#ef5350'; ctx.font = 'bold 30px monospace'; ctx.textAlign = 'center'; ctx.fillText(Math.ceil(s.timer), vw / 2, 60); }
  }

  function bar(ctx, x, y, w, h, frac, col) {
    ctx.fillStyle = '#000'; ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = col; ctx.fillRect(x, y, w * Math.max(0, frac), h);
  }
  function hud(ctx, s, vw) {
    const [a, b] = s.f;
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, vw, 64);
    ctx.font = 'bold 13px monospace'; ctx.textAlign = 'left';
    ctx.fillStyle = a.d.color; ctx.fillText(`${a.d.name}  ${a.d.title}`, 16, 20);
    ctx.fillStyle = b.d.color; ctx.textAlign = 'right'; ctx.fillText(`${b.d.name}  ${b.d.title}`, vw - 16, 20); ctx.textAlign = 'left';
    bar(ctx, 20, 30, 330, 14, a.hp / a.d.hp, '#7cb342');
    bar(ctx, vw - 350, 30, 330, 14, b.hp / b.d.hp, '#7cb342');
    // round pips
    for (let i = 0; i < DATA.round.winsNeeded; i++) {
      ctx.fillStyle = i < a.wins ? a.d.color : '#333'; ctx.beginPath(); ctx.arc(30 + i * 16, 56, 5, 0, 7); ctx.fill();
      ctx.fillStyle = i < b.wins ? b.d.color : '#333'; ctx.beginPath(); ctx.arc(vw - 30 - i * 16, 56, 5, 0, 7); ctx.fill();
    }
    ctx.fillStyle = '#fff'; ctx.font = 'bold 22px monospace'; ctx.textAlign = 'center';
    ctx.fillText(`${Math.ceil(s.timer)}`, vw / 2, 52);
    ctx.font = '11px monospace'; ctx.fillStyle = '#aaa';
    ctx.fillText(`ROUND ${s.round}`, vw / 2, 20);
    // cooldown hints
    ctx.textAlign = 'left'; ctx.fillStyle = '#888'; ctx.font = '10px monospace';
    ctx.fillText(`P1: move WASD-ish(arrows) · J=punch K=kick · D+F+J=Pulse Blast · hold back 1.5s then F+K=Dragon Kick`, 12, VH - 12);
  }

  function drawTitle(ctx, s, vw, vh) {
    ctx.fillStyle = '#0d1420'; ctx.fillRect(0, 0, vw, vh);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd54f'; ctx.font = 'bold 52px monospace';
    ctx.fillText('KAI VERSUS VEX', vw / 2, vh / 2 - 90);
    ctx.fillStyle = '#90caf9'; ctx.font = 'bold 18px monospace';
    ctx.fillText('Two rivals. One final kick.', vw / 2, vh / 2 - 62);
    ctx.fillStyle = '#bbb'; ctx.font = '14px monospace';
    ctx.fillStyle = '#fff'; ctx.font = '15px monospace';
    ctx.fillText('KAI (pulse adept)  vs  VEX (thread slinger, CPU)', vw / 2, vh / 2 - 6);
    ctx.fillStyle = '#9e9e9e'; ctx.font = '13px monospace';
    ctx.fillText('ARROWS move · UP jump (UP+side = directional) · DOWN crouch · DOWN+attack = low', vw / 2, vh / 2 + 30);
    ctx.fillText('attack in air = air attack · hold AWAY = block · tap FWD twice = quick hop', vw / 2, vh / 2 + 52);
    ctx.fillText('DOWN then FWD then attack = projectile · hold BACK 1.5s, FWD+attack = charge', vw / 2, vh / 2 + 74);
    ctx.fillStyle = '#ffd54f'; ctx.font = 'bold 17px monospace';
    ctx.fillText('— PRESS ENTER TO FIGHT —', vw / 2, vh / 2 + 116);
  }
  function drawMatchEnd(ctx, s, vw, vh) {
    ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(0, 0, vw, vh);
    const w = s.f[0].wins > s.f[1].wins ? s.f[0] : s.f[1];
    ctx.textAlign = 'center';
    ctx.fillStyle = w.d.color; ctx.font = 'bold 46px monospace';
    ctx.fillText(`${w.d.name} WINS!`, vw / 2, vh / 2 - 20);
    ctx.fillStyle = '#fff'; ctx.font = '18px monospace';
    ctx.fillText(`${s.f[0].wins} — ${s.f[1].wins}`, vw / 2, vh / 2 + 24);
    ctx.fillText('ENTER — title', vw / 2, vh / 2 + 64);
  }
  return { draw, VW, VH };
})();
