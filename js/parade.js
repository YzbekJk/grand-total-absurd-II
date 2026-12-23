/* ===== Миссия «Банановый парад»: C4 из оружейного → установить у статуи → взорвать, когда парад рядом ===== */
const PAR = { st: null, phase: 'idle', wait: 0, q: 0, sp: 0, mem: [] };
const PAR_LINES = ['Слава Банану!', 'Банан — наш!', 'Ура!', 'Банан forever!', 'Маршируем!'];

function parStatue() {
  if (PAR.st) return PAR.st;
  const h = SPECIAL.home.front, ps = SPECIAL.parks.filter(p => p.x1 - p.x0 >= 800 && p.y1 - p.y0 >= 500);
  if (!ps.length) return null;
  ps.sort((a, b) => dist((a.x0 + a.x1) / 2, (a.y0 + a.y1) / 2, h.x, h.y) - dist((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, h.x, h.y));
  const pk = ps[0], x = (pk.x0 + pk.x1) / 2, y = (pk.y0 + pk.y1) / 2 - 150;
  PAR.st = { x, y, pk, py: y + 48 };
  for (let i = TREES.length - 1; i >= 0; i--) { const t = TREES[i]; if (dist(t.x, t.y, x, y) < 90 || (t.x > pk.x0 && t.x < pk.x1 && Math.abs(t.y - PAR.st.py) < 55)) TREES.splice(i, 1); }
  return PAR.st;
}
const parOn = () => !S.chaos && S.par >= 1 && S.par <= 3;
const parGun = () => { let b = null, bd = 1e9; for (const o of BUILDINGS) if (o.kind === 'gun') { const d = dist(P.x, P.y, o.front.x, o.front.y); if (d < bd) { bd = d; b = o; } } return b; };
function parWay() { const t = questTarget(); S.waypoint = t ? { x: t.x, y: t.y } : null; UI.hud(); saveGame(); }

/* квест-тексты */
const _pqText = questText, _pqTarget = questTarget;
questText = function () {
  if (parOn()) return S.par === 1 ? '💣 Купи C4 в оружейном «БАХ»' : S.par === 2 ? '🍌 Установи C4 у статуи Банана (парк)' : '💥 Отойди и взорви C4, когда парад пройдёт у статуи (кнопка 💥 / B)';
  return _pqText();
};
questTarget = function () {
  if (parOn()) { if (S.par === 1) { const b = parGun(); return b ? b.front : null; } const s = parStatue(); return s ? { x: s.x, y: s.y + 90 } : null; }
  return _pqTarget();
};

/* оружейный: заказ и покупка */
window.paradeShopRows = function () {
  if (S.chaos) return [];
  const par = S.par | 0;
  if (par === 0) return [{ t: '🍌 Особый заказ', s: 'продавец шепчет: «есть работёнка»', btns: [{ t: 'Спросить', fn: () => { UI.closeTop(); say([
    { w: 'man', t: 'Слышал? В парке стоит статуя Банана. Скоро мимо неё пройдёт парад.' },
    { w: 'hero', t: 'И что?' },
    { w: 'man', t: 'А то, что Банан давно всех бесит. У меня есть C4. Поставишь у статуи, взорвёшь, когда парад будет рядом.' },
    { w: 'hero', t: 'Сколько?' },
    { w: 'man', t: '1500 ₽. И отойди подальше, герой.' }], () => { S.par = 1; parWay(); toast('💣 Новое задание: купи C4'); }); } }] }];
  if (par === 1) return [{ t: '💣 Взрывчатка C4', s: 'для парада у статуи Банана', btns: [{ t: '1500 ₽', dis: S.cash < 1500, fn: () => { S.cash -= 1500; S.c4 = 1; S.par = 2; sfx.ok(); toast('💣 C4 куплена! Неси к статуе Банана'); parWay(); } }] }];
  return [];
};

/* установка C4 (E у статуи) */
const _pgi = getInteract;
getInteract = function () {
  const r = _pgi();
  if (S.par === 2 && S.c4 && !S.chaos && !SC && !P.car && !P.bird && !UI.anyOpen()) { const s = parStatue(); if (s && dist(P.x, P.y, s.x, s.y + 20) < 110) return { label: 'Установить C4 💣', fn: parPlant }; }
  return r;
};
function parPlant() {
  S.par = 3; S.c4 = 0; PAR.phase = 'idle'; PAR.wait = 8; PAR.mem = []; sfx.ok();
  toast('💣 C4 установлена! Парад скоро начнётся. Отойди и жди…'); parWay();
}

/* парад */
function parSpawn(i) {
  const s = parStatue(), pk = s.pk;
  const p = mkPed(i % 3 === 1 ? 'woman' : 'man', pk.x0 + 24, s.py + rnd(-14, 14)); p.parade = true; p.cash = 0; p.static = true; p.hp = 40;
  p.go = { x: pk.x1 - 24, y: s.py + rnd(-14, 14), sp: 46, t: 90, cb: q => { q.far = true; q.parade = false; } };
  if (i % 3 === 0) { p.bubble = pick(PAR_LINES); p.bubT = 2.5; }
  G.peds.push(p); PAR.mem.push(p);
}
window.paradeUpdate = function (dt) {
  const btn = parBtn(); const show = parOn() && S.par === 3 && !SC && !UI.anyOpen() && G.running; btn.style.display = show ? 'block' : 'none';
  if (!parOn() || S.par !== 3 || SC) return;
  const s = parStatue(); if (!s) return;
  for (const p of PAR.mem) { if (p.bubT > 0) p.bubT -= dt; else if (p.alive && Math.random() < dt * 0.12) { p.bubble = pick(PAR_LINES); p.bubT = 2; } }
  if (PAR.phase === 'idle') { PAR.wait -= dt; if (PAR.wait <= 0 && dist(P.x, P.y, s.x, s.y) < 1600) { PAR.phase = 'run'; PAR.q = 11; PAR.sp = 0; PAR.mem = []; toast('🥁 Парад начался!'); } }
  else {
    if (PAR.q > 0) { PAR.sp -= dt; if (PAR.sp <= 0) { parSpawn(11 - PAR.q); PAR.q--; PAR.sp = 0.9; } }
    else if (PAR.mem.every(p => !p.go)) { PAR.phase = 'idle'; PAR.wait = 6; }
  }
};
function parNear() { const s = parStatue(); return PAR.mem.filter(p => p.alive && p.parade && dist(p.x, p.y, s.x, s.y) < 230).length; }

/* взрыв */
function parDetonate() {
  if (S.par !== 3 || SC || UI.anyOpen() || !G.running) return;
  const s = parStatue(), n = parNear();
  if (n < 3) { toast(PAR.phase === 'run' ? '⏳ Рано! Парад ещё не дошёл до статуи' : '⏳ Парада у статуи нет. Жди!'); return; }
  S.par = 4; S.statueGone = true; sfx.alarm();
  for (let i = 0; i < 16; i++) G.fx.push({ t: -i * 0.07, x: s.x + rnd(-90, 90), y: s.y + rnd(-110, 40), k: 'boom' });
  for (let i = 0; i < 5; i++) setTimeout(() => sfx.hit(), i * 120);
  P.shake = 0.9;
  for (const p of G.peds) if (p.alive && !p.invul && dist(p.x, p.y, s.x, s.y) < 290) hurtNpc(p, 999, 'p');
  for (const c of G.cars) if (!c.dead && dist(c.x, c.y, s.x, s.y) < 230) { c.hp -= 400; if (c.hp <= 0) explodeCar(c); }
  const d = dist(P.x, P.y, s.x, s.y); if (d < 240) hurtPlayer(35 + (1 - d / 240) * 60);
  crime(3);
  for (const p of PAR.mem) if (p.alive) { p.go = null; p.static = false; p.flee = 8; p.parade = false; }
  S.cash += 5000; UI.hud();
  setTimeout(() => UI.big('🍌💥 Банан повержен', 'Парад разогнан, статуи больше нет.\n+5000 ₽. Тебя ищет полиция!', () => { setQuest(S.q); }), 1100);
}
let _pb = null;
function parBtn() {
  if (_pb) return _pb; _pb = document.createElement('button'); _pb.id = 'bBoom'; _pb.textContent = '💥 ВЗОРВАТЬ';
  _pb.style.cssText = 'position:fixed;right:12px;top:130px;z-index:14;display:none;padding:12px 16px;font-size:18px;font-weight:800;border-radius:14px;border:3px solid #fff;background:#d6142f;color:#fff;box-shadow:0 4px 0 #0007';
  _pb.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); parDetonate(); });
  document.body.appendChild(_pb); return _pb;
}
addEventListener('keydown', e => { if (e.code === 'KeyB') parDetonate(); });

/* столкновение со статуей */
const _pcw = collideWorld;
collideWorld = function (o, rad) {
  let hit = _pcw(o, rad);
  if (!S.statueGone && SPECIAL.parks.length) { const s = parStatue(); if (s) { const dx = o.x - s.x, dy = o.y - s.y, d = Math.hypot(dx, dy), m = (rad || 12) + 34; if (d < m && d > 0.01) { o.x = s.x + dx / d * m; o.y = s.y + dy / d * m; hit = true; } } }
  return hit;
};

/* рисование */
function parBanana(c, k) {
  c.save(); c.scale(k, k); c.lineJoin = 'round';
  c.beginPath(); c.moveTo(-14, 0); c.bezierCurveTo(-56, -30, -42, -98, 16, -120); c.lineTo(22, -112); c.bezierCurveTo(-24, -88, -30, -36, 8, 2); c.closePath();
  c.fillStyle = '#ffd92e'; c.fill(); c.lineWidth = 5; c.strokeStyle = '#a87c00'; c.stroke();
  c.beginPath(); c.moveTo(-26, -20); c.bezierCurveTo(-40, -50, -30, -84, -4, -104); c.lineWidth = 4; c.strokeStyle = 'rgba(255,255,255,.55)'; c.stroke();
  c.fillStyle = '#5a3b12'; c.fillRect(13, -128, 10, 12); c.restore();
}
window.paradeList = function (list, L, Tt, Rr, B) {
  if (S.chaos) return; const s = parStatue();
  if (s && s.x > L - 120 && s.x < Rr + 120 && s.y > Tt - 160 && s.y < B + 120) list.push({ y: s.y, f: () => {
    ctx.save(); ctx.translate(s.x, s.y);
    ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(0, 8, 58, 18, 0, 0, 7); ctx.fill();
    if (!S.statueGone) {
      ctx.fillStyle = '#8b9199'; ctx.fillRect(-42, -34, 84, 38); ctx.fillStyle = '#c7ccd3'; ctx.fillRect(-42, -44, 84, 12); ctx.strokeStyle = '#3d4147'; ctx.lineWidth = 3; ctx.strokeRect(-42, -44, 84, 48);
      ctx.fillStyle = '#e8d27a'; ctx.fillRect(-18, -24, 36, 10);
      ctx.translate(0, -44); parBanana(ctx, 1);
    } else {
      ctx.fillStyle = '#2b2b2b'; ctx.beginPath(); ctx.ellipse(0, 4, 56, 18, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#8b9199'; for (const [x, y, w, h] of [[-40, -6, 22, 12], [10, -10, 26, 14], [-12, 0, 18, 9], [28, 0, 14, 8]]) ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = '#a87c00'; ctx.lineWidth = 4; ctx.fillStyle = '#ffd92e'; for (const [x, y, r, a] of [[-22, -2, 12, 0.3], [6, -4, 14, 2.4], [30, 2, 10, 4.4]]) { ctx.beginPath(); ctx.arc(x, y, r, a, a + 2.2); ctx.fill(); ctx.stroke(); }
    }
    ctx.restore(); } });
  for (const p of PAR.mem) if (p.alive && p.parade && p.x > L - 60 && p.x < Rr + 60 && p.y > Tt - 60 && p.y < B + 120) list.push({ y: p.y + 1, f: () => { ctx.save(); ctx.translate(p.x + 12, p.y - 44); parBanana(ctx, 0.2); ctx.restore(); } });
};
