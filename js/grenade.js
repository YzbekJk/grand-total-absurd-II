/* ===== Гранаты: покупка в «БАХ», бросок на F / кнопку 💣 ===== */
const GREN = { list: [], cd: 0 };
const GREN_R = 175;
function grenThrow() {
  if (!G.running || UI.anyOpen()) return;
  if ((S.gren | 0) < 1) { toast('💣 Гранат нет. Купи в оружейном «БАХ»'); return; }
  if (SC) { toast('💣 В помещении тесно — выйди на улицу'); return; }
  if (P.car) { toast('💣 Из машины не бросить'); return; }
  if (GREN.cd > 0) return;
  const hasAim = IN.aim || IN.mouseDown || (IN.mouse && !('ontouchstart' in window)); const aw = hasAim ? aimWorld() : null;
  const ox = P.x, oy = P.y - 28; let tx, ty;
  if (aw) { tx = aw.x; ty = aw.y; } else { tx = P.x + (P.face >= 0 ? 1 : -1) * 280; ty = P.y; }
  if (dist(ox, oy, tx, ty) < 90) { tx = P.x + (P.face >= 0 ? 1 : -1) * 260; ty = P.y; }
  const d = dist(ox, oy, tx, ty), mx = 420; if (d > mx) { tx = ox + (tx - ox) / d * mx; ty = oy + (ty - oy) / d * mx; }
  S.gren--; GREN.cd = 0.35; P.face = tx >= ox ? 1 : -1; P.shotT = 0.4;
  GREN.list.push({ x0: ox, y0: oy, x1: tx, y1: ty, t: 0, dur: 0.8, fuse: 1.8, x: ox, y: oy, z: 0 }); sfx.punch(); UI.hud();
}
function grenBoom(g) {
  sfx.alarm(); for (let i = 0; i < 4; i++) setTimeout(() => sfx.hit(), i * 90);
  for (let i = 0; i < 7; i++) G.fx.push({ t: -i * 0.05, x: g.x + rnd(-60, 60), y: g.y + rnd(-60, 40), k: 'boom' });
  P.shake = Math.max(P.shake || 0, 0.5);
  for (const p of G.peds) if (p.alive && !p.invul && dist(p.x, p.y, g.x, g.y) < GREN_R) hurtNpc(p, 999, 'p');
  for (const c of G.cars) if (!c.dead && dist(c.x, c.y, g.x, g.y) < GREN_R + 20) { c.hp -= 160; if (c.ai) c.panic = 5; if (c.hp <= 0) explodeCar(c); }
  if (S.chaos && CHAOS.boss && dist(CHAOS.boss.x, CHAOS.boss.y, g.x, g.y) < GREN_R + 90) bossHurt(150);
  if (!SC) { const d = dist(P.x, P.y, g.x, g.y); if (d < GREN_R) hurtPlayer(25 + (1 - d / GREN_R) * 60); }
  crime(0.6);
}
window.grenUpdate = function (dt) {
  GREN.cd -= dt; const b = document.getElementById('bGren');
  if (b) { b.classList.toggle('hidden', !((S.gren | 0) > 0 && !SC && !P.car)); b.textContent = '💣' + (S.gren | 0); }
  if (SC) { GREN.list.length = 0; return; }
  for (const g of GREN.list) {
    g.t += dt; const k = Math.min(1, g.t / g.dur); g.x = g.x0 + (g.x1 - g.x0) * k; g.y = g.y0 + (g.y1 - g.y0) * k; g.z = Math.sin(k * Math.PI) * 90 * (1 - 0.0);
    if (g.t >= g.fuse) { g.dead = true; grenBoom(g); }
  }
  GREN.list = GREN.list.filter(g => !g.dead);
};
window.grenList = function (list, L, Tt, Rr, B) {
  for (const g of GREN.list) { if (g.x < L - 40 || g.x > Rr + 40 || g.y < Tt - 140 || g.y > B + 40) continue; list.push({ y: g.y, f: () => {
    const blink = g.t > g.fuse - 0.6 && Math.floor(g.t * 14) % 2 === 0;
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(g.x, g.y, 9, 4, 0, 0, 7); ctx.fill();
    ctx.save(); ctx.translate(g.x, g.y - g.z - 6); ctx.fillStyle = blink ? '#ff4040' : '#3f5a2a'; ctx.strokeStyle = '#111'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 8, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#999'; ctx.fillRect(-3, -12, 6, 5); ctx.restore(); } }); }
};
addEventListener('keydown', e => { if (e.code === 'KeyF' && !e.repeat) grenThrow(); });
document.addEventListener('DOMContentLoaded', () => { const b = document.getElementById('bGren'); if (b) b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); grenThrow(); }); });
window.grenShopRows = function () {
  return [{ t: '💣 Граната (у тебя: ' + (S.gren | 0) + ')', s: 'взрыв ~5 м, бросок: F / кнопка 💣', btns: [
    { t: '250 ₽', dis: S.cash < 250, fn: () => { S.cash -= 250; S.gren = (S.gren | 0) + 1; sfx.ok(); } },
    { t: '×5 1000 ₽', dis: S.cash < 1000, fn: () => { S.cash -= 1000; S.gren = (S.gren | 0) + 5; sfx.ok(); } }] }];
};
