/* ===== Зоопарк с носорогом Гришей: вольер в парке, при приближении — боссфайт (fight.js) ===== */
const ZOO = { z: null, rh: null, walls: [] };
function zooGet() {
  if (ZOO.z !== null) return ZOO.z || null;
  const st = typeof parStatue === 'function' ? parStatue() : null, h = SPECIAL.home.front;
  const ps = SPECIAL.parks.filter(p => p.x1 - p.x0 >= 800 && p.y1 - p.y0 >= 500 && !(st && p === st.pk));
  if (!ps.length) { ZOO.z = false; return null; }
  ps.sort((a, b) => dist((a.x0 + a.x1) / 2, (a.y0 + a.y1) / 2, h.x, h.y) - dist((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, h.x, h.y));
  const pk = ps[0], cx = (pk.x0 + pk.x1) / 2, cy = (pk.y0 + pk.y1) / 2 - 20;
  const pen = { x0: cx - 260, x1: cx + 260, y0: cy - 150, y1: cy + 150 }, gx = cx, gw = 110;
  const z = { pk, cx, cy, pen, gx, gw, side: [{ x0: pen.x0 - 215, x1: pen.x0 - 40, y0: cy - 55, y1: cy + 75, sign: 'Слон: вышел за сливами' }, { x0: pen.x1 + 40, x1: pen.x1 + 215, y0: cy - 55, y1: cy + 75, sign: 'Жираф: в отпуске' }] };
  ZOO.z = z; ZOO.rh = { x: cx, y: cy - 10, face: -1, tx: cx, ty: cy - 10, wt: 2 };
  const t = 14, W = (x0, y0, x1, y1) => ZOO.walls.push({ x0, y0, x1, y1 });
  const fence = r => { W(r.x0, r.y0 - t / 2, r.x1, r.y0 + t / 2); W(r.x0 - t / 2, r.y0, r.x0 + t / 2, r.y1); W(r.x1 - t / 2, r.y0, r.x1 + t / 2, r.y1); W(r.x0, r.y1 - t / 2, r.x1, r.y1 + t / 2); };
  W(pen.x0, pen.y0 - t / 2, pen.x1, pen.y0 + t / 2); W(pen.x0 - t / 2, pen.y0, pen.x0 + t / 2, pen.y1); W(pen.x1 - t / 2, pen.y0, pen.x1 + t / 2, pen.y1);
  W(pen.x0, pen.y1 - t / 2, gx - gw / 2, pen.y1 + t / 2); W(gx + gw / 2, pen.y1 - t / 2, pen.x1, pen.y1 + t / 2);
  z.side.forEach(fence);
  for (let i = TREES.length - 1; i >= 0; i--) { const q = TREES[i]; if (q.x > pen.x0 - 260 && q.x < pen.x1 + 260 && q.y > pen.y0 - 90 && q.y < pen.y1 + 140) TREES.splice(i, 1); }
  return z;
}
window.zooMarker = () => { const z = zooGet(); return z ? { x: z.gx, y: z.pen.y1 + 40 } : null; };

const _zcw = collideWorld;
collideWorld = function (o, rad) {
  let hit = _zcw(o, rad); const z = zooGet(); if (!z) return hit; const r = (rad || 12);
  if (Math.abs(o.x - z.cx) > 700 || Math.abs(o.y - z.cy) > 450) return hit;
  for (const w of ZOO.walls) { const qx = Math.max(w.x0, Math.min(o.x, w.x1)), qy = Math.max(w.y0, Math.min(o.y, w.y1)), dx = o.x - qx, dy = o.y - qy, d = Math.hypot(dx, dy);
    if (d < r) { if (d > 0.01) { o.x = qx + dx / d * r; o.y = qy + dy / d * r; } else { o.y = w.y0 - r; } hit = true; } }
  return hit;
};

window.zooUpdate = function (dt) {
  const z = zooGet(); if (!z) return; FIGHT.cool -= dt; const R = ZOO.rh, pen = z.pen;
  for (const q of G.peds) if (!q.far && !q.scene && !q.cine && !q.special && q.x > pen.x0 - 20 && q.x < pen.x1 + 20 && q.y > pen.y0 - 20 && q.y < pen.y1 + 20) q.far = true;   // в вольер носорога прохожие не заходят
  if (!S.rhino) { R.wt -= dt; if (R.wt <= 0) { R.tx = rnd(pen.x0 + 90, pen.x1 - 90); R.ty = rnd(pen.y0 + 70, pen.y1 - 60); R.wt = rnd(2.5, 5); }
    const dx = R.tx - R.x, dy = R.ty - R.y, d = Math.hypot(dx, dy); if (d > 6) { R.x += dx / d * 28 * dt; R.y += dy / d * 18 * dt; R.face = dx >= 0 ? 1 : -1; R.walk = true; } else R.walk = false; }
  else { R.x = z.cx; R.y = z.cy; R.walk = false; }
  if (S.chaos || S.rhino || FIGHT.on || FIGHT.cool > 0 || SC || P.car || P.bird || UI.anyOpen() || !G.running) return;
  if (dist(P.x, P.y, R.x, R.y) < 210) {
    toast('🦏 Носорог Гриша заметил тебя!', 2); FIGHT.cool = 5;
    FIGHT.onEnd = (win, fled) => {
      if (win) { S.rhino = 1; S.cash += 3000; sfx.coin(); UI.hud(); saveGame(); UI.big('🦏 Носорог Гриша повержен', 'Гриша уснул прямо в вольере.\n+3000 ₽'); }
      else { S.cash = Math.max(0, S.cash - 300); P.x = z.gx; P.y = z.pen.y1 + 110; toast(fled ? '🏃 Ты сбежал от носорога (−300 ₽)' : '🦏 Носорог победил. Тебя вынесли из зоопарка (−300 ₽)', 4); UI.hud(); }
    };
    setTimeout(() => { if (!FIGHT.on) fightStart(); }, 650);
  }
};

function zooFence(c, r) {
  c.strokeStyle = '#1d2a22'; c.fillStyle = '#2f4a38'; c.lineWidth = 3; const t = 14;
  c.fillRect(r.x0, r.y0 - 4, r.x1 - r.x0, 8); for (let x = r.x0; x <= r.x1; x += 18) { c.beginPath(); c.moveTo(x, r.y0 - 4); c.lineTo(x, r.y0 - 38); c.stroke(); } c.fillRect(r.x0, r.y0 - 36, r.x1 - r.x0, 5);
}
window.zooList = function (list, L, Tt, Rr, B) {
  const z = zooGet(); if (!z || S.chaos) return; const pen = z.pen;
  if (pen.x1 + 260 < L || pen.x0 - 260 > Rr || pen.y1 + 160 < Tt || pen.y0 - 120 > B) return;
  list.push({ y: pen.y0 - 900, f: () => {
    ctx.fillStyle = '#9a7a4e'; ctx.fillRect(pen.x0, pen.y0, pen.x1 - pen.x0, pen.y1 - pen.y0); ctx.fillStyle = 'rgba(70,45,20,.35)'; for (let i = 0; i < 40; i++) { ctx.beginPath(); ctx.ellipse(pen.x0 + (i * 97) % 500 + 12, pen.y0 + (i * 53) % 280 + 10, 14, 6, 0, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#5b4a30'; ctx.beginPath(); ctx.ellipse(pen.x1 - 110, pen.y1 - 70, 70, 34, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#7a6341'; ctx.beginPath(); ctx.ellipse(pen.x1 - 110, pen.y1 - 74, 56, 24, 0, 0, 7); ctx.fill();
    for (const s of z.side) { ctx.fillStyle = '#b8a266'; ctx.fillRect(s.x0, s.y0, s.x1 - s.x0, s.y1 - s.y0); ctx.fillStyle = '#d6c070'; for (let i = 0; i < 6; i++) ctx.fillRect(s.x0 + 20 + i * 24, s.y0 + 30 + (i % 2) * 24, 22, 4); }
    ctx.fillStyle = '#c9b78a'; ctx.fillRect(z.gx - z.gw / 2, pen.y1 - 8, z.gw, 150); } });
  list.push({ y: pen.y0, f: () => { zooFence(ctx, { x0: pen.x0, x1: pen.x1, y0: pen.y0 }); for (const y of [pen.y0, pen.y1]) { /* вертикальные стенки */ } ctx.fillStyle = '#2f4a38'; for (const x of [pen.x0, pen.x1]) ctx.fillRect(x - 5, pen.y0 - 36, 10, pen.y1 - pen.y0 + 36);
    for (const s of z.side) { zooFence(ctx, { x0: s.x0, x1: s.x1, y0: s.y0 }); ctx.fillStyle = '#2f4a38'; for (const x of [s.x0, s.x1]) ctx.fillRect(x - 4, s.y0 - 36, 8, s.y1 - s.y0 + 36); } } });
  list.push({ y: pen.y1 + 2, f: () => {
    ctx.fillStyle = '#2f4a38'; ctx.fillRect(pen.x0, pen.y1 - 4, z.gx - z.gw / 2 - pen.x0, 8); ctx.fillRect(z.gx + z.gw / 2, pen.y1 - 4, pen.x1 - z.gx - z.gw / 2, 8);
    ctx.strokeStyle = '#1d2a22'; ctx.lineWidth = 3; for (let x = pen.x0; x <= pen.x1; x += 18) { if (x > z.gx - z.gw / 2 && x < z.gx + z.gw / 2) continue; ctx.beginPath(); ctx.moveTo(x, pen.y1 - 4); ctx.lineTo(x, pen.y1 - 38); ctx.stroke(); }
    ctx.fillRect(pen.x0, pen.y1 - 36, z.gx - z.gw / 2 - pen.x0, 5); ctx.fillRect(z.gx + z.gw / 2, pen.y1 - 36, pen.x1 - z.gx - z.gw / 2, 5);
    for (const s of z.side) { ctx.fillStyle = '#2f4a38'; ctx.fillRect(s.x0, s.y1 - 4, s.x1 - s.x0, 8); ctx.strokeStyle = '#1d2a22'; for (let x = s.x0; x <= s.x1; x += 18) { ctx.beginPath(); ctx.moveTo(x, s.y1 - 4); ctx.lineTo(x, s.y1 - 38); ctx.stroke(); } ctx.fillRect(s.x0, s.y1 - 36, s.x1 - s.x0, 5);
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#555'; ctx.lineWidth = 2; const w = 150; ctx.fillRect((s.x0 + s.x1) / 2 - w / 2, s.y1 + 12, w, 36); ctx.strokeRect((s.x0 + s.x1) / 2 - w / 2, s.y1 + 12, w, 36); ctx.fillStyle = '#222'; ctx.font = '700 12px system-ui'; ctx.textAlign = 'center'; ctx.fillText(s.sign, (s.x0 + s.x1) / 2, s.y1 + 34); }
    // арка и вывеска
    for (const sx of [-1, 1]) { ctx.fillStyle = '#5a3a1a'; ctx.fillRect(z.gx + sx * 62 - 7, pen.y1 - 96, 14, 100); }
    ctx.fillStyle = '#2e7d32'; ctx.fillRect(z.gx - 80, pen.y1 - 122, 160, 34); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; ctx.strokeRect(z.gx - 80, pen.y1 - 122, 160, 34); ctx.fillStyle = '#ffd23f'; ctx.font = '800 20px system-ui'; ctx.textAlign = 'center'; ctx.fillText('ЗООПАРК', z.gx, pen.y1 - 98);
    ctx.fillStyle = '#fff'; ctx.fillRect(z.gx + 100, pen.y1 + 14, 134, 44); ctx.strokeStyle = '#555'; ctx.strokeRect(z.gx + 100, pen.y1 + 14, 134, 44); ctx.fillStyle = '#c4122f'; ctx.font = '800 12px system-ui'; ctx.fillText(S.rhino ? 'Гриша спит 💤' : 'НОСОРОГ ГРИША', z.gx + 167, pen.y1 + 32); ctx.fillStyle = '#222'; ctx.font = '600 11px system-ui'; ctx.fillText('не кормить · не злить', z.gx + 167, pen.y1 + 48);
    ctx.fillStyle = '#d9a441'; ctx.fillRect(z.gx - 240, pen.y1 + 10, 70, 52); ctx.fillStyle = '#c4122f'; ctx.fillRect(z.gx - 244, pen.y1 + 2, 78, 14); ctx.fillStyle = '#fff'; ctx.font = '700 11px system-ui'; ctx.fillText('КАССА', z.gx - 205, pen.y1 + 13); } });
  const R = ZOO.rh; list.push({ y: R.y, f: () => { ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(R.x, R.y + 4, 62, 12, 0, 0, 7); ctx.fill();
    drawRhinoWorld(ctx, R.x, R.y + 2, R.face, R.walk ? T : 0, !!S.rhino, 0.42); ctx.fillStyle = '#000a'; roundRect(R.x - 38, R.y - 150, 76, 18, 6); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = '700 12px system-ui'; ctx.textAlign = 'center'; ctx.fillText(S.rhino ? 'Гриша 💤' : '🦏 Гриша', R.x, R.y - 137); } });
};
