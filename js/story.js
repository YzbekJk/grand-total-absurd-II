'use strict';
/* ======================  GTA II — интерфейс, интерьеры, сюжет, сохранения  ====================== */

/* ---------- UI ---------- */
const PORTRAIT = { hero: 'assets/hero_idle/000.webp', grandma: 'assets/grandma.png', man: 'assets/man.png', woman: 'assets/woman.png', cat: 'assets/cat.png',
  type1: 'assets/type1.png', type2: 'assets/type2.png', gift: 'assets/gift.png', aunt: 'assets/aunt/000.webp', guard: 'assets/man.png', voice: null, narrator: null };
const WHO = { hero: 'Ты', grandma: 'Бабушка', man: 'Прохожий', woman: 'Менеджер ПВЗ', cat: 'Кот', type1: 'Тип', type2: 'Тип 2', aunt: 'Тётка', guard: 'Охранник', voice: 'Голос в трубке', narrator: '' };
let dlg = null, bigCb = null;
function setT(id, v) { const e = $(id); if (e._v !== v) { e._v = v; e.textContent = v; } }
const VOICE = { // f — тон, t — тембр, ms — скорость печати, every — звук каждые N букв, j — разброс высоты
  hero: { f: 330, t: 'square', ms: 32, every: 2, j: 0.12 }, type1: { f: 190, t: 'square', ms: 36, every: 2, j: 0.2 }, type2: { f: 250, t: 'sawtooth', ms: 30, every: 2, j: 0.25 },
  grandma: { f: 520, t: 'triangle', ms: 46, every: 2, j: 0.1 }, aunt: { f: 470, t: 'triangle', ms: 34, every: 2, j: 0.2 }, woman: { f: 440, t: 'triangle', ms: 34, every: 2, j: 0.15 },
  man: { f: 230, t: 'square', ms: 34, every: 2, j: 0.15 }, guard: { f: 130, t: 'sawtooth', ms: 38, every: 2, j: 0.1 }, cat: { f: 820, t: 'sine', ms: 55, every: 3, j: 0.4, s: 200 },
  voice: { f: 300, t: 'sine', ms: 30, every: 3, j: 0.05 }, narrator: { f: 0, t: 'sine', ms: 22, every: 9, j: 0 } };
const UI = {
  anyOpen() { return dlg !== null || !$('title').classList.contains('hidden') || ['phone', 'shop', 'mapwrap', 'menu', 'cut', 'big', 'wheel', 'ewheel', 'fight'].some(i => !$(i).classList.contains('hidden')); },
  dlgOpen() { return dlg !== null; },
  say(lines, done) { dlg = { lines, i: 0, done }; this.dlgShow(); },
  dlgShow() {
    const l = dlg.lines[dlg.i]; $('dlg').classList.remove('hidden');
    const src = PORTRAIT[l.w]; const im = $('dlgImg'); if (src) { im.src = src; im.style.display = ''; } else im.style.display = 'none';
    $('dlgName').textContent = l.n || WHO[l.w] || ''; this.type(l);
    const ch = $('dlgCh'); ch.innerHTML = ''; $('dlgHint').style.display = l.ch ? 'none' : '';
    if (l.ch) l.ch.forEach(c => { const b = document.createElement('button'); b.textContent = c.t; b.onclick = e => { e.stopPropagation(); if (!dlg) return; if (c.fn) c.fn(); if (c.say) dlg.lines.splice(dlg.i + 1, 0, ...c.say); UI.dlgNext(); }; ch.appendChild(b); });
  },
  type(l) { // печатная машинка со звуком голоса, как в Undertale
    clearInterval(this._ty); const el = $('dlgText'), txt = String(l.t || ''), v = VOICE[l.w] || VOICE.narrator; let i = 0; dlg.typing = true; el.textContent = '';
    this._ty = setInterval(() => {
      if (!dlg) { clearInterval(this._ty); return; }
      i++; el.textContent = txt.slice(0, i); const ch = txt[i - 1];
      if (ch && /[\p{L}\p{N}]/u.test(ch) && i % v.every === 0 && v.f) beep(v.f * (1 + (Math.random() - 0.5) * v.j), 0.055, v.t, 0.045, v.s || 0);
      if (i >= txt.length) { clearInterval(this._ty); dlg.typing = false; }
    }, /[.,!?…]/.test(txt[0] || '') ? 40 : v.ms);
    dlg.full = () => { clearInterval(this._ty); el.textContent = txt; dlg.typing = false; };
  },
  dlgNext() { if (!dlg) return; if (dlg.typing) { dlg.full(); return; } dlg.i++; if (dlg.i >= dlg.lines.length) { const d = dlg.done; dlg = null; $('dlg').classList.add('hidden'); if (d) d(); } else this.dlgShow(); },
  big(t, p, ok) { $('bigT').textContent = t; $('bigP').textContent = p; bigCb = ok || null; $('big').classList.remove('hidden'); },
  closeTop() { for (const i of ['ewheel', 'wheel', 'phone', 'shop', 'mapwrap', 'menu']) if (!$(i).classList.contains('hidden')) { $(i).classList.add('hidden'); return; } },
  hud() {
    setT('cash', '💵 ' + S.cash + ' ₽'); setT('acct', '🏦 ' + S.bank + ' ₽');
    $('hpfill').style.width = clamp(S.hp, 0, 100) + '%'; setT('hptxt', Math.max(0, Math.round(S.hp)));
    const st = Math.floor(S.wanted + 0.001); setT('stars', st > 0 ? '⭐'.repeat(st) : '');
    setT('weapon', S.cur === 'fist' ? '👊' : GUNS[S.cur].n.split(' ')[0] + ' ' + S.ammo[S.cur]);
    setT('quest', questText()); setT('clock', clockStr());
    $('bGift').classList.toggle('hidden', !(S.hasGift && !S.giftOpened && S.q === 'return' && !SC));
  },
  tick() { this.hud(); },
  hudTick() {
    const it = getInteract(); const b = $('bAct');
    if (it) { setT('bAct', it.label.length > 24 ? it.label.slice(0, 22) + '…' : it.label); b.classList.remove('off'); b.style.fontSize = it.label.length > 12 ? '12px' : '15px'; } else { setT('bAct', 'E'); b.classList.add('off'); b.style.fontSize = '15px'; }
    setT('street', SC ? SC.title : (P.car ? '🚗 ' : '') + streetAt(P.x, P.y).name);
  },
  openWheel() { buildWheel(); $('wheel').classList.remove('hidden'); },
  openMap() { $('mapwrap').classList.remove('hidden'); mapV = { z: 1, px: 0, py: 0 }; drawMap(); },
  openPhone() { phoneOpen(); },
  openMenu() { $('mInfo').textContent = clockStr() + '  ·  наличные ' + S.cash + ' ₽ · на счёте ' + S.bank + ' ₽'; $('mSound').textContent = '🔊 Звук: ' + (S.sound ? 'вкл' : 'выкл'); $('menu').classList.remove('hidden'); },
  shop(o) { // o: {title, logo, build:()=>({info, rows:[{t,s,btns:[{t,fn,cls,dis}]}]})}
    const render = () => {
      const d = o.build(); $('shopTitle').textContent = o.title; const lg = $('shopLogo'); if (o.logo) { lg.src = o.logo; lg.classList.remove('hidden'); } else lg.classList.add('hidden');
      $('shopInfo').textContent = d.info || ''; const list = $('shopList'); list.innerHTML = '';
      d.rows.forEach(r => {
        const row = document.createElement('div'); row.className = 'item'; const left = document.createElement('div'); left.innerHTML = '<b>' + r.t + '</b>' + (r.s ? '<small>' + r.s + '</small>' : ''); row.appendChild(left);
        const bw = document.createElement('div'); bw.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end';
        r.btns.forEach(b => { const bt = document.createElement('button'); bt.textContent = b.t; if (b.cls) bt.className = b.cls; bt.disabled = !!b.dis; bt.onclick = () => { b.fn(); UI.hud(); render(); }; bw.appendChild(bt); });
        row.appendChild(bw); list.appendChild(row);
      });
    };
    render(); $('shop').classList.remove('hidden');
  },
};
$('bigOk').onclick = () => { $('big').classList.add('hidden'); const c = bigCb; bigCb = null; if (c) c(); };
$('dlg').addEventListener('pointerdown', e => { e.stopPropagation(); if (dlg && dlg.lines[dlg.i].ch) return; UI.dlgNext(); });
$('shopClose').onclick = () => $('shop').classList.add('hidden');
/* кнопки HUD срабатывают сразу при касании (pointerdown): click теряется, если другой палец держит джойстик при беге */
const tapBtn = (id, fn) => { const b = $(id); if (!b) return; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); fn(); }); b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); }); };
tapBtn('bAct', () => doAction());
tapBtn('bWeap', () => UI.openWheel()); tapBtn('bMap', () => UI.openMap()); tapBtn('bPhone', () => phoneOpen()); tapBtn('bMenu', () => UI.openMenu()); tapBtn('bGift', () => openGift());
$('mapClose').onclick = () => $('mapwrap').classList.add('hidden');
$('mapClear').onclick = () => { S.waypoint = null; drawMap(); };
$('mResume').onclick = () => $('menu').classList.add('hidden');
$('mWait').onclick = () => { S.tmin += 60; if (S.tmin >= 1440) { S.tmin -= 1440; S.day++; } $('menu').classList.add('hidden'); toast('⏩ Прошёл час'); UI.hud(); };
$('mSound').onclick = () => { S.sound = !S.sound; UI.openMenu(); };
$('mNew').onclick = () => { if (confirm('Начать новую игру? Прогресс сотрётся.')) { localStorage.removeItem('gta2_v1'); location.reload(); } };

/* ---------- круг оружия / инвентарь ---------- */
function buildWheel() {
  const ring = $('wring'); ring.querySelectorAll('.wslot').forEach(n => n.remove());
  const slots = [
    { id: 'fist', e: '👊', n: 'Кулаки', has: true },
    { id: 'pistol', e: '🔫', n: 'Пистолет' }, { id: 'smg', e: '🔫', n: 'Автомат' }, { id: 'shotgun', e: '🔫', n: 'Дробовик' },
    { id: 'keys', e: '🔑', n: 'Ключи', info: 'x' + S.keys, has: S.keys > 0 },
    { id: 'picks', e: '🗝', n: 'Отмычки', info: 'x' + (S.picks | 0), has: (S.picks | 0) > 0 },
    { id: 'gift', e: '🎁', n: 'Подарок', has: S.hasGift && !S.giftOpened },
    { id: 'phone', e: '📱', n: 'Телефон', has: true },
    { id: 'food', e: '🍔', n: 'Поесть', has: true },
  ];
  const info = (t, s) => { $('wname').textContent = t; $('wsub').textContent = s || ''; };
  info(S.cur === 'fist' ? 'Кулаки' : GUNS[S.cur].n.replace('🔫 ', ''), 'Выбери оружие');
  slots.forEach((sl, i) => {
    const a = -Math.PI / 2 + i * Math.PI * 2 / slots.length, b = document.createElement('button');
    b.className = 'wslot' + (S.cur === sl.id ? ' sel' : '') + (GUNS[sl.id] && !S.weapons[sl.id] || (!GUNS[sl.id] && sl.id !== 'fist' && !sl.has && sl.id !== 'food') ? ' lock' : '');
    b.style.left = (50 + Math.cos(a) * 39) + '%'; b.style.top = (50 + Math.sin(a) * 39) + '%';
    const sub = GUNS[sl.id] ? (S.weapons[sl.id] ? S.ammo[sl.id] : '🔒') : (sl.info || '');
    b.innerHTML = sl.e + (sub !== '' ? '<small>' + sub + '</small>' : '');
    b.onclick = () => {
      if (GUNS[sl.id] || sl.id === 'fist') { if (pickWeapon(sl.id)) $('wheel').classList.add('hidden'); else info(sl.n, 'нет — купи в оружейном'); return; }
      if (sl.id === 'phone') { $('wheel').classList.add('hidden'); phoneOpen(); return; }
      if (sl.id === 'gift') { if (sl.has && S.q === 'return' && !SC) { $('wheel').classList.add('hidden'); openGift(); } else info('Подарок', sl.has ? 'открой на улице' : 'нет подарка'); return; }
      if (sl.id === 'picks') { info('Отмычки: ' + (S.picks | 0), 'для сейфов в квартирах · купи в «БАХ»'); return; }
      if (sl.id === 'keys') { info('Ключи: ' + S.keys, 'открывают подъезды (не все)'); return; }
      if (sl.id === 'food') { if (S.hp >= 100) info('Не голоден', 'HP полное'); else if (S.cash >= 40) { S.cash -= 40; S.hp = Math.min(100, S.hp + 25); toast('🍔 Перекусил +25 HP (−40 ₽)'); UI.hud(); $('wheel').classList.add('hidden'); } else info('Нет денег', 'нужно 40 ₽'); }
    };
    b.onmouseenter = () => info(sl.n, GUNS[sl.id] ? (S.weapons[sl.id] ? 'патроны: ' + S.ammo[sl.id] : 'нет') : sl.info || '');
    ring.appendChild(b);
  });
}
$('wheel').addEventListener('pointerdown', e => { if (e.target === $('wheel')) $('wheel').classList.add('hidden'); });
$('wcenter').onclick = () => $('wheel').classList.add('hidden');

/* ---------- сохранение ---------- */
function saveGame() { if (S.chaos) return; try { localStorage.setItem('gta2_v1', JSON.stringify({ S, out: G.lastOut || null, pos: SC ? null : { x: P.x, y: P.y } })); } catch (e) { } }
function loadGame() { try { return JSON.parse(localStorage.getItem('gta2_v1')); } catch (e) { return null; } }

/* ---------- карта ---------- */
const mc = $('mc'), mctx = mc.getContext('2d'); let mapT = null, mapV = { z: 1, px: 0, py: 0 };
function drawMap() {
  const r = mc.getBoundingClientRect(); mc.width = r.width * DPR; mc.height = r.height * DPR;
  const pad = 14; let sc = Math.min((r.width - pad * 2) / (ISL.x1 - ISL.x0 + 160), (r.height - pad * 2) / (ISL.y1 - ISL.y0 + 160));
  const sc0 = sc, z = mapV.z; sc = sc0 * z;
  const lim = (n, m) => Math.max(-m, Math.min(m, n)); mapV.px = lim(mapV.px, (ISL.x1 - ISL.x0) * sc / 2 + r.width * 0.3); mapV.py = lim(mapV.py, (ISL.y1 - ISL.y0) * sc / 2 + r.height * 0.3);
  const ox = r.width / 2 - ((ISL.x0 + ISL.x1) / 2) * sc + mapV.px, oy = r.height / 2 - ((ISL.y0 + ISL.y1) / 2) * sc + mapV.py; mapT = { sc, ox, oy };
  const c = mctx; c.setTransform(DPR, 0, 0, DPR, 0, 0); c.fillStyle = '#2a79b8'; c.fillRect(0, 0, r.width, r.height);
  const X = x => x * sc + ox, Y = y => y * sc + oy;
  const cp = new Path2D(); COAST.forEach((q, i) => i ? cp.lineTo(X(q[0]), Y(q[1])) : cp.moveTo(X(q[0]), Y(q[1]))); cp.closePath();
  c.lineJoin = 'round'; c.fillStyle = c.strokeStyle = '#ecdca0'; c.lineWidth = Math.max(5, 56 * sc); c.fill(cp); c.stroke(cp);
  c.save(); c.clip(cp); c.fillStyle = '#6aa84f'; c.fillRect(0, 0, r.width, r.height);
  for (const pk of SPECIAL.parks) { c.fillStyle = '#3f8a3a'; c.fillRect(X(pk.x0), Y(pk.y0), (pk.x1 - pk.x0) * sc, (pk.y1 - pk.y0) * sc); }
  HY.forEach((y, k) => { c.fillStyle = HWID[k] >= 350 ? '#ffd23f' : '#fff'; c.fillRect(0, Y(y - HWID[k] / 2), r.width, HWID[k] * sc); });
  VX.forEach((x, k) => { c.fillStyle = VWID[k] >= 350 ? '#ffd23f' : '#fff'; c.fillRect(X(x - VWID[k] / 2), 0, VWID[k] * sc, r.height); });
  c.strokeStyle = '#ecdca0'; c.lineWidth = Math.max(8, 130 * sc); c.stroke(cp); c.restore();
  for (const b of BUILDINGS) { c.fillStyle = KIND[b.kind].roof; c.fillRect(X(b.x), Y(b.y), b.w * sc, b.h * sc); }
  c.textAlign = 'center'; c.textBaseline = 'middle';
  const ic = { bank: 'bank', gun: 'gun', pvz: 'box', police: 'cop', pharm: 'pill', cafe: 'burger' };
  for (const b of BUILDINGS) if (ic[b.kind]) { drawIcon(c, ic[b.kind], X(b.x + b.w / 2), Y(b.y + b.h / 2), Math.max(16, 40 * sc)); }
  c.font = '800 ' + Math.max(11, 30 * sc) + 'px system-ui'; c.lineWidth = 4; c.strokeStyle = '#000'; c.fillStyle = '#fff';
  HY.forEach((y, k) => { const sp = roadSpan(true, k, 200); if (!sp) return; const nm = STREETS[k].name; for (const x of [sp[0] + 260, sp[1] - 260]) { if (x < sp[0] || x > sp[1]) continue; c.strokeText(nm, X(x), Y(y)); c.fillText(nm, X(x), Y(y)); } });
  VX.forEach((x, k) => { const sp = roadSpan(false, k, 200); if (!sp) return; const nm = STREETS[HY.length + k].name; for (const y of [sp[0] + 260, sp[1] - 260]) { if (y < sp[0] || y > sp[1]) continue; c.save(); c.translate(X(x), Y(y)); c.rotate(-Math.PI / 2); c.strokeText(nm, 0, 0); c.fillText(nm, 0, 0); c.restore(); } });
  c.font = '800 ' + Math.max(16, 44 * sc) + 'px system-ui'; c.fillStyle = '#ffe45e'; c.strokeText('СЛИВОГРАД · Фиджи', X((ISL.x0 + ISL.x1) / 2), Y(ISL.y0 - 60)); c.fillText('СЛИВОГРАД · Фиджи', X((ISL.x0 + ISL.x1) / 2), Y(ISL.y0 - 60));
  const home = SPECIAL.home; drawIcon(c, 'house', X(home.x + home.w / 2), Y(home.y + home.h / 2), Math.max(18, 46 * sc));
  const q = questTarget(); if (q) { drawIcon(c, 'exclaim', X(q.x), Y(q.y), Math.max(22, 56 * sc)); }
  if (S.waypoint) { drawIcon(c, 'pin', X(S.waypoint.x), Y(S.waypoint.y) - 10, Math.max(24, 58 * sc)); }
  const pp = SC ? (G.lastOut || { x: SPECIAL.home.front.x, y: SPECIAL.home.front.y }) : P;
  c.fillStyle = '#ff2d55'; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(X(pp.x), Y(pp.y), 9, 0, 7); c.stroke(); c.fill();
  c.fillStyle = '#fff'; c.font = '700 13px system-ui'; c.fillText('Ты', X(pp.x), Y(pp.y) - 18);
  c.textBaseline = 'alphabetic';
}
/* зум и перемещение карты: колёсико, щипок двумя пальцами, перетаскивание; тап — метка */
(() => {
  const pts = new Map(); let st = null, moved = false;
  const rect = () => mc.getBoundingClientRect();
  function zoomAt(cx, cy, f) { // cx,cy — в пикселях канваса
    const r = rect(), z0 = mapV.z, z1 = Math.max(1, Math.min(8, z0 * f)); if (z1 === z0) return; const k = z1 / z0;
    const bx = r.width / 2 + mapV.px, by = r.height / 2 + mapV.py; // центр острова на экране
    mapV.px = cx - (cx - bx) * k - r.width / 2; mapV.py = cy - (cy - by) * k - r.height / 2; mapV.z = z1; drawMap();
  }
  mc.addEventListener('wheel', e => { e.preventDefault(); const r = rect(); zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * 0.0015)); }, { passive: false });
  const info = () => { const a = [...pts.values()]; return a.length > 1 ? { d: Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) || 1, cx: (a[0].x + a[1].x) / 2, cy: (a[0].y + a[1].y) / 2 } : null; };
  mc.addEventListener('pointerdown', e => {
    try { mc.setPointerCapture(e.pointerId); } catch (_) { }
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = pts.size > 1 ? true : false; st = { x: e.clientX, y: e.clientY, i: info() };
  });
  mc.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return; const r = rect(); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); const i = info();
    if (i && st && st.i) { zoomAt(i.cx - r.left, i.cy - r.top, i.d / st.i.d); mapV.px += i.cx - st.i.cx; mapV.py += i.cy - st.i.cy; st.i = i; st.x = e.clientX; st.y = e.clientY; moved = true; drawMap(); return; }
    if (!i && st) { const dx = e.clientX - st.x, dy = e.clientY - st.y; if (!moved && Math.hypot(dx, dy) < 8) return; moved = true; mapV.px += dx; mapV.py += dy; st.x = e.clientX; st.y = e.clientY; drawMap(); }
  });
  const up = e => {
    if (!pts.has(e.pointerId)) return; const was = pts.size; pts.delete(e.pointerId);
    if (was === 1 && !moved && mapT && e.type === 'pointerup') {
      const r = rect(), x = (e.clientX - r.left - mapT.ox) / mapT.sc, y = (e.clientY - r.top - mapT.oy) / mapT.sc;
      if (x < ISL.x0 - 100 || x > ISL.x1 + 100 || y < ISL.y0 - 100 || y > ISL.y1 + 100) return;
      S.waypoint = { x, y }; sfx.ok(); drawMap();
    }
    if (pts.size === 1) { const p = [...pts.values()][0]; st = { x: p.x, y: p.y, i: null }; moved = true; }
  };
  mc.addEventListener('pointerup', up); mc.addEventListener('pointercancel', up);
})();

/* ---------- телефон ---------- */
let phStr = '';
function phoneOpen() {
  phStr = ''; $('phDisp').innerHTML = '&nbsp;'; $('phone').classList.remove('hidden');
  const pad = $('phPad'); if (!pad.children.length) { ['1', '2', '3', '4', '5', '6', '7', '8', '9', '←', '0', '#'].forEach(k => { const b = document.createElement('button'); b.textContent = k; b.onclick = () => { if (k === '←') phStr = phStr.slice(0, -1); else if (phStr.length < 12) phStr += k; phShow(); }; pad.appendChild(b); }); const m = document.createElement('div'); m.id = 'phMsg'; m.style.gridColumn = '1/4'; pad.after(m); }
  $('phMsg').textContent = ''; const n = $('phNotes'); n.innerHTML = '';
  if (S.noteSeen) { const b = document.createElement('button'); b.textContent = '📞 43-43-43 «Звони если нету денег»'; b.onclick = () => { phStr = '434343'; phShow(); }; n.appendChild(b); }
}
function phShow() { const s = phStr.length > 6 ? phStr : phStr.replace(/(\d\d)(?=\d)/g, '$1-'); $('phDisp').textContent = s || ' '; }
$('phClose').onclick = () => $('phone').classList.add('hidden');
$('phCall').onclick = () => {
  const n = phStr, msg = $('phMsg');
  if (n === '434343') {
    if (S.q === 'call') {
      $('phone').classList.add('hidden');
      say([{ w: 'voice', t: 'Привет, ты по поводу денег?' }, { w: 'hero', t: 'Да' }, { w: 'voice', t: 'Завтра приходи на улицу Дыни между домами 4 и 3 в 13:56' }, { w: 'hero', t: 'Хорошо' }, { w: 'voice', t: 'Удачи, скибидист.' }],
        () => { S.meetDay = S.day + 1; setQuest('meet'); toast('📍 Встреча завтра в 13:56 — улица Дыни'); });
    } else msg.textContent = S.q === 'meet' || S.q === 'deliver' || S.q === 'return' || S.q === 'end' ? '«Завтра в 13:56, улица Дыни, между домами 4 и 3. Удачи, скибидист.»' : 'Сначала найди, откуда этот номер...';
  } else if (['112', '102', '02', '03', '103'].includes(n)) msg.textContent = '«Ваш звонок очень важен для нас. Но нам лень.»';
  else if (n === '') msg.textContent = 'Набери номер.'; else msg.textContent = 'Абонент не абонент. (В Сливограде 6-значные номера.)';
};

/* ---------- сюжет ---------- */
function questText() {
  switch (S.q) {
    case 'start': return '🏠 Поговори с бабушкой';
    case 'chaos': return '💥 ХАОС: выживай и убивай боссов';
    case 'job': return '💼 Устройся на работу: ПВЗ «Дикие сливы» (ул. Марсика, 5)';
    case 'steal': return '📦 Своруй любую коробку из ПВЗ (ул. Марсика, 5) и неси домой';
    case 'run_home': return '🏃 Убеги от охранника домой (ул. Марсика, 1)';
    case 'open_box': return '📦 Открой коробку на столе дома';
    case 'call': return '📱 Позвони по номеру 43-43-43 (кнопка 📱)';
    case 'meet': return '🕐 День ' + S.meetDay + ', 13:56 — ул. Дыни, между домами 3 и 4';
    case 'deliver': return '🎁 Отдай подарок: ул. Щавеля, д. 5, кв. 333 (2 этаж)';
    case 'return': return '↩ Вернись к типам на ул. Дыни';
    default: return '🐷 Заданий пока нет — жди следующего релиза';
  }
}
function questTarget() {
  switch (S.q) {
    case 'job': case 'steal': return SPECIAL.pvz.front;
    case 'run_home': case 'open_box': return SPECIAL.home.front;
    case 'meet': case 'return': return SPECIAL.meet;
    case 'deliver': return SPECIAL.shchav5.front;
  } return null;
}
function setQuest(q) { S.q = q; const t = questTarget(); S.waypoint = t ? { x: t.x, y: t.y } : null; UI.hud(); saveGame(); }
function meetCheck() {
  const ready = S.day >= S.meetDay && S.tmin >= 13 * 60 + 56;
  if (!ready) { if (!SC && dist(P.x, P.y, SPECIAL.meet.x, SPECIAL.meet.y) < 260 && T - (G.hintT || -99) > 25) { G.hintT = T; toast('Тут никого. Приходи в ' + (S.day >= S.meetDay ? '13:56' : 'день ' + S.meetDay + ', 13:56')); } return; }
  ensureTypes();
}
function ensureTypes() {
  if (G.types && G.types.t1.alive !== undefined && G.peds.includes(G.types.t1)) return;
  const m = SPECIAL.meet; if (dist(P.x, P.y, m.x, m.y) > 900) return; const mk = (k, x, sx) => { const p = mkPed(k, sx, m.y); p.invul = true; p.static = true; p.hp = 1e9; p.face = x < m.x ? 1 : -1; p.cine = true; p.go = { x, y: m.y, sp: 95, t: 12 }; return p; };
  // они подходят к месту встречи с разных сторон
  const t1 = mk('type1', m.x - 40, m.x - 520), t2 = mk('type2', m.x + 40, m.x + 520); t2.special = { label: 'Поговорить', fn: () => typesTalk() };
  t1.bubble = '…'; t1.bubT = 3; t2.bubble = 'Идёт!'; t2.bubT = 2.5;
  G.peds.push(t1, t2); G.types = { t1, t2 };
}
/* ролик: актёры подходят к игроку, во время реплик «разговаривают», потом уходят */
const ACTOR = { type1: 1, type2: 1, aunt: 1, guard: 1, grandma: 1, man: 1, woman: 1 };
function cineSay(lines, done) {
  const who = [...new Set((lines || []).map(l => l.w).filter(w => ACTOR[w]))].slice(0, 3);
  if (SC || !who.length) { say(lines, done); return; }
  const acts = who.map((k, i) => {
    const a0 = rnd(0, 6.28) , side = (i - (who.length - 1) / 2) * 90, px = P.x + Math.cos(a0) * 420, py = P.y + Math.sin(a0) * 420;
    let sx = px, sy = py; for (let t = 0; t < 30 && (landSDF(sx, sy) < 60 || inBuilding(sx, sy, 20)); t++) { const a = rnd(0, 6.28), r = rnd(250, 520); sx = P.x + Math.cos(a) * r; sy = P.y + Math.sin(a) * r; }
    const p = mkPed(k === 'woman' ? 'woman' : k, sx, sy); p.invul = true; p.hp = 1e9; p.cine = true; p.static = true; p.cash = 0;
    let tx = P.x + (P.face >= 0 ? 90 : -90) + side, ty = P.y + 30 + i * 8; if (inBuilding(tx, ty, 16) || landSDF(tx, ty) < 40) { tx = P.x - 70 + side; ty = P.y + 10; }
    p.go = { x: tx, y: ty, sp: 130, t: 6 }; G.peds.push(p); return p;
  });
  const start = T; let began = false;
  const iv = setInterval(() => {
    if (began) return;
    if (acts.every(p => !p.go) || T - start > 7 || !G.running) {
      began = true; clearInterval(iv); acts.forEach(p => { p.talk = true; p.face = P.x > p.x ? 1 : -1; p.go = null; });
      say(lines, () => {
        acts.forEach((p, i) => { p.talk = false; p.bubble = ['Ну всё, пока!', 'Увидимся', '…'][i % 3]; p.bubT = 2; const a = Math.atan2(p.y - P.y, p.x - P.x) + (i - 1) * 0.5; p.go = { x: p.x + Math.cos(a) * 700, y: p.y + Math.sin(a) * 700, sp: 120, t: 6, cb: q => { q.far = true; } }; });
        if (done) done();
      });
    }
  }, 150);
}
function typesTalk() {
  if (S.q === 'meet') startMeet(); else if (S.q === 'return') returnTalk();
  else if (S.q === 'deliver') say([{ w: 'type2', t: 'Чего стоишь? Тётка на Щавеля, дом 5, квартира 333 ждёт подарок.' }]);
  else if (S.q === 'end' && nvNeedIntro()) nvIntro();
  else say([{ w: 'type2', t: 'Заданий пока нет. Разраб ленивый.' }]);
}
function startMeet() {
  const ts = G.types; if (ts) { [ts.t1, ts.t2].forEach(p => { p.talk = true; p.face = P.x > p.x ? 1 : -1; }); }
  say([{ w: 'type2', t: 'ну что привет' }, { w: 'hero', t: 'Привет' }, { w: 'type2', t: 'Смотри если хочешь денег то у меня для тебя есть 1 задание' }, { w: 'hero', t: 'Какое?' },
  { w: 'type2', t: 'Смотри на улице щавеля дом 5 квартира 333 живёт тетка, ей надо отдать этот подарок' }, { w: 'narrator', t: '(Тип 2 протягивает тебе подарок 🎁)' }],
    () => { if (ts) [ts.t1, ts.t2].forEach((p, i) => { p.talk = false; p.bubble = i ? 'Удачи!' : '…'; p.bubT = 2; }); S.hasGift = true; S.giftOpened = false; setQuest('deliver'); toast('🎁 Получен подарок'); sfx.ok(); });
}
function returnTalk() { nvIntro(); }
function openGift() {
  if (!S.hasGift || S.giftOpened) return; S.giftOpened = true;
  say([{ w: 'narrator', t: 'Ты открыл подарок... Внутри лежала слива 🟣' }, { w: 'narrator', t: 'Ты съел её. Вкусно.' }], () => { S.hp = Math.min(100, S.hp + 20); toast('🟣 Вкусно! +20 HP'); UI.hud(); });
}
function typesNearTick() {
  if ((S.q === 'meet' || S.q === 'return') && G.types && !SC && !UI.anyOpen() && !(P.car && Math.abs(P.car.speed) > 60) && G.peds.includes(G.types.t2) && dist(P.x, P.y, G.types.t2.x, G.types.t2.y) < 120 && T - (G.talkT || -99) > 3) {
    if (S.q === 'meet' && !(S.day >= S.meetDay && S.tmin >= 13 * 60 + 56)) return; G.talkT = T; typesTalk();
  }
}
setInterval(() => { if (G.running) typesNearTick(); }, 400);

/* ---------- двери ---------- */
function doorInteract(b) {
  if (b.isHome) return { label: 'Домой', fn: () => enterInterior(b) };
  if (b.kind === 'hrush') {
    if (S.unlocked[b.id]) return { label: 'Войти в подъезд', fn: () => enterInterior(b) };
    if (b.mission && S.q === 'deliver') return { label: '🦵 Выбить дверь', fn: () => kickDoor(b) };
    if (S.keys > 0) return { label: '🔑 Открыть ключами', fn: () => { if (b.keyFits) { S.unlocked[b.id] = true; toast('🔑 Ключ подошёл! Подъезд открыт'); sfx.ok(); } else { toast('Ключи не подходят к этому подъезду'); sfx.hit(); } } };
    return { label: 'Подъезд 🔒', fn: () => toast('Домофон: заперто. Нужны ключи (их можно найти или отобрать у кого-нибудь)') };
  }
  return { label: 'Войти', fn: () => enterInterior(b) };
}
function kickDoor(b) {
  toast('🦵 БАМ! Дверь подъезда выбита!'); sfx.hit(); P.shake = 0.35; S.unlocked[b.id] = true; S.brokenDoor = true; G.fx.push({ t: 0, x: b.door.x + b.door.w / 2, y: b.door.y + 10, k: 'punch' });
}

/* ---------- интерьеры ---------- */
function mkRoom(b, o) { return Object.assign({ b, solids: [], items: [], npcs: [], deco: [], top: 44, parent: null, drops: [], floor: '#a88660', wall: '#d9c9a8', title: b ? b.name : '' }, o); }
function enterInterior(b, floor) {
  G.lastOut = { x: b.front.x, y: b.front.y }; G.bullets = [];
  SC = makeInterior(b, floor || 1); P.x = SC.spawn.x; P.y = SC.spawn.y; P.car = null; P.bird = null; P.idleT = 0; sfx.ok();
  if (S.guardActive && SC.b && SC.b.isHome) { S.guardActive = false; G.peds = G.peds.filter(p => !p.guard); toast('Охранник потерял тебя'); }
  if (SC.b && SC.b.isHome && S.hasBox && S.q === 'run_home') { S.guardActive = false; setQuest('open_box'); toast('Ты дома! Открой коробку на столе'); }
  UI.hud();
}
function leaveInterior() {
  const prev = SC; G.bullets = [];
  if (prev.parent) { SC = prev.parent; P.x = prev.retX || SC.spawn.x; P.y = prev.retY || SC.spawn.y; return; }
  const b = prev.b; SC = null; P.x = b.front.x; P.y = b.front.y; P.idleT = 0; G.cam.x = P.x; G.cam.y = P.y;
  if (S.guardActive) { const g = mkPed('guard', b.front.x, b.front.y); g.guard = true; g.hp = 90; G.peds.push(g); toast('🏃 Охранник за тобой!'); }
  if (S.wanted >= 1) { G.lastCrime = T; }
}
function addItem(sc, x, y, r, label, fn, cond) { sc.items.push({ x, y, r, label, fn, cond }); }
function solid(sc, x, y, w, h, col, label, emo) { const s = { x, y, w, h, col, label, emo }; sc.solids.push(s); return s; }
function lootAt(key, rich) {
  if (S.looted[key] === S.day) { toast('Здесь уже пусто'); return; } S.looted[key] = S.day; const r = Math.random();
  if (r < 0.14) { S.keys++; toast('🔑 Нашёл ключи! (' + S.keys + ')'); } else if (r < 0.26) { const w = ['pistol', 'smg', 'shotgun'].filter(x => S.weapons[x]); if (w.length) { const k = pick(w); const a = GUNS[k].pack; S.ammo[k] += a; toast('🔫 Нашёл патроны: +' + a); } else { const a = rint(30, 120); S.cash += a; toast('+' + a + ' ₽'); } } else if (r < 0.34) toast('Пусто... только пыль и носки.');
  else { const a = rint(rich ? 60 : 20, rich ? 340 : 190); S.cash += a; toast('💵 +' + a + ' ₽'); sfx.coin(); }
  UI.hud();
}
function makeInterior(b, floor) {
  if (b.isHome) return makeHome(b);
  if (b.kind === 'hrush') return makePodyezd(b, floor);
  if (b.kind === 'house') return makeHouse(b, 'house');
  return makeShop(b);
}
function exitItem(sc, label) { sc.exit = { x: sc.w / 2, y: sc.h - 4 }; addItem(sc, sc.w / 2, sc.h - 34, 70, label || 'Выйти', () => leaveInterior()); sc.spawn = { x: sc.w / 2, y: sc.h - 60 }; }
function makeHome(b) {
  const sc = mkRoom(b, { w: 620, h: 440, floor: '#8a6a45', wall: '#cdbf9b', title: '🏠 Хрущёвка · Марсика, 1, кв. 7', kind: 'home' });
  solid(sc, 24, 56, 120, 150, '#7a4b8f', 'Кровать', 'bed'); solid(sc, 330, 52, 120, 40, '#2b2b34', 'Телек', 'tv'); solid(sc, 530, 56, 62, 76, '#dfe8ee', 'Холодильник', 'fridge');
  solid(sc, 230, 250, 150, 70, '#a8794a', 'Стол', 'table'); solid(sc, 190, 60, 120, 34, '#8a5a2d', 'Лавочка', '');
  solid(sc, 500, 330, 90, 60, '#6b4a2a', 'Ковёр с оленями', '');
  sc.solids[sc.solids.length - 1].block = false; sc.solids.pop();   // ковёр — не преграда
  sc.deco.push({ x: 480, y: 330, w: 110, h: 70, col: '#9b2d2d', label: 'Ковёр' });
  const gran = { kind: 'grandma', x: 252, y: 108, alive: true, hp: 99, face: 1, static: true, role: 'granny', vx: 0, vy: 0, bubT: 0, shotT: 0, invul: true }; sc.npcs.push(gran);
  const cat = mkPed('cat', 420, 250); cat.role = 'cat'; sc.npcs.push(cat);
  addItem(sc, 252, 130, 80, 'Поговорить с бабушкой', () => grannyTalk());
  addItem(sc, 84, 215, 70, 'Поспать до утра 🛏', () => { UI.big('💤 Сон', S.q === 'meet' ? 'Ты проспал до 13:00. HP восстановлено. Скоро встреча!' : 'Ты поспал до утра. HP восстановлено.', () => { skipToMorning(); toast(clockStr()); }); });
  addItem(sc, 305, 330, 80, () => S.q === 'open_box' ? 'Открыть коробку 📦' : 'Стол', () => {
    if (S.q === 'open_box') { S.hasBox = false; S.noteSeen = true; UI.big('📦 В коробке лежал номер', '43-43-43\nЗвони если нету денег.', () => { setQuest('call'); toast('Номер сохранён в телефоне 📱'); }); }
    else toast('На столе лежит клеёнка и тарелка с семечками.');
  });
  addItem(sc, 560, 150, 70, 'Холодильник', () => { if (S.hp >= 100) toast('Ты не голоден'); else { S.hp = Math.min(100, S.hp + 15); toast('Ты съел борщ бабушки +15 HP'); UI.hud(); } });
  addItem(sc, cat.x, cat.y, 60, 'Погладить кота', () => toast('Мяу! 🐱 (кот толстый, но ты не лучше)'), null, true);
  sc.items[sc.items.length - 1].follow = cat;
  exitItem(sc, 'Выйти на улицу');
  return sc;
}
function grannyTalk() {
  if (S.q === 'start') {
    say([{ w: 'grandma', t: 'Внучок, проснулся наконец! Посмотри, как мы живём: хрущёвка, кот да я.' }, { w: 'grandma', t: 'Пенсии не хватает. Тебе надо найти работу!' }, { w: 'hero', t: 'Какую, бабуль?' },
      { w: 'grandma', t: 'Сходи в ПВЗ «Дикие сливы» на Марсика, 5. Говорят, там берут.' }, { w: 'hero', t: 'Ладно...' }], () => { setQuest('job'); toast('Метка поставлена на карте 📍'); });
  } else say([{ w: 'grandma', t: pick(S.q === 'job' ? ['Иди в ПВЗ, чего сидишь? Он на Марсика, 5.', 'Сливы сами работать не будут!'] : GRANNY_LINES) }]);
}
const FLAT_NAMES = ['Обычная квартира', 'Студия', 'Бабушкина квартира', 'Богатая квартира', 'Квартира геймера', 'Берлога', 'Кабинет бизнесмена'];
function trySafe(b, sc, x, y, tag, lo, hi) {
  sc.deco.push({ x: x - 24, y: y - 24, w: 48, h: 48, col: '#3b4046', label: 'Сейф', icon: 'safe', safe: true });
  solid(sc, x - 24, y - 24, 48, 48, '#3b4046', 'Сейф 🔒', '');
  addItem(sc, x, y + 36, 62, '🔐 Вскрыть сейф', () => {
    const key = b.id + ':safe' + tag;
    if (S.looted[key] === S.day) { toast('Сейф уже пуст'); return; }
    if ((S.picks | 0) < 1) { toast('🔒 Сейф заперт. Нужна отмычка — их продают в оружейном «БАХ»'); sfx.hit(); return; }
    S.picks--; if (Math.random() < 0.25) { toast('🗝 Отмычка сломалась! Осталось: ' + S.picks); sfx.hit(); UI.hud(); return; }
    S.looted[key] = S.day; const a = rint(lo, hi); S.cash += a; toast('🔓 Сейф вскрыт! +' + a + ' ₽  (отмычек: ' + S.picks + ')'); sfx.coin(); UI.hud();
  });
}
function makeHouse(b, kind) {
  const v = kind === 'flat' ? Math.floor(mulberry((b.id * 7919 + 13) | 0)() * FLAT_NAMES.length) : b.id % 3 === 0 ? 3 : 0;
  const sc = mkRoom(b, { w: 640, h: 440, floor: ['#a88660', '#8c9aa0', '#9a7a8a'][b.id % 3], wall: '#d9c9a8', title: b.name, kind, variant: v });
  const L = (x, y, t, k, rich) => addItem(sc, x, y, 60, t, () => lootAt(b.id + ':' + k, rich));
  const bedC = ['#4a6fa5', '#a54a6f', '#6fa54a'][b.id % 3];
  if (kind === 'flat' && v) sc.title += ' · ' + FLAT_NAMES[v];
  if (v === 0) {
    solid(sc, 24, 54, 120, 160, bedC, 'Кровать', 'bed'); solid(sc, 330, 52, 100, 40, '#2b2b34', 'ТВ', 'tv'); solid(sc, 560, 56, 56, 80, '#dfe8ee', 'Холодильник', 'fridge');
    solid(sc, 200, 56, 90, 36, '#8a5a2d', 'Шкаф', ''); solid(sc, 320, 190, 170, 60, '#7a4b3a', 'Диван', 'sofa'); solid(sc, 340, 310, 120, 60, '#a8794a', 'Стол', 'table'); solid(sc, 540, 330, 64, 80, '#6b4a2a', 'Комод', '');
    L(245, 100, 'Обыскать шкаф', 'a', true); L(588, 150, 'Холодильник', 'b'); L(572, 322, 'Обыскать комод', 'c', true); L(84, 220, 'Под матрасом', 'd', true);
  } else if (v === 1) { // студия
    sc.floor = '#b9a98a'; solid(sc, 24, 60, 100, 150, bedC, 'Раскладной диван', 'sofa'); solid(sc, 400, 52, 190, 40, '#c9c9c9', 'Кухонный уголок', ''); solid(sc, 560, 110, 56, 80, '#dfe8ee', 'Холодильник', 'fridge');
    solid(sc, 240, 56, 110, 40, '#2b2b34', 'Рабочий стол', 'table'); solid(sc, 260, 250, 130, 50, '#8a5a2d', 'Столик', 'table'); solid(sc, 20, 300, 80, 90, '#6b4a2a', 'Стеллаж', '');
    L(295, 108, 'Ноутбук на столе', 'a', true); L(588, 205, 'Холодильник', 'b'); L(60, 395, 'Обыскать стеллаж', 'c', false);
  } else if (v === 2) { // бабушкина
    sc.floor = '#8a6a55'; sc.wall = '#c9b79a'; solid(sc, 24, 54, 120, 150, '#a85a6a', 'Кровать с подушками', 'bed'); solid(sc, 200, 52, 140, 56, '#6b4a2a', 'Сервант', ''); solid(sc, 330, 190, 160, 60, '#7a3a3a', 'Диван', 'sofa');
    solid(sc, 540, 52, 76, 90, '#dfe8ee', 'Холодильник «ЗИЛ»', 'fridge'); solid(sc, 450, 320, 150, 80, '#8a4a3a', 'Ковёр на стене', ''); solid(sc, 60, 300, 90, 90, '#a8794a', 'Сундук', '');
    L(270, 118, 'Обыскать сервант', 'a', true); L(578, 160, 'Холодильник', 'b'); L(105, 395, 'Открыть сундук', 'c', true); L(84, 215, 'Под подушкой', 'd', true);
    const c = mkPed('cat', 300, 330); c.role = 'cat'; sc.npcs.push(c);
  } else if (v === 3) { // богатая
    sc.floor = '#c8c0b0'; sc.wall = '#e6dcc0'; solid(sc, 24, 54, 150, 160, '#2a2a6a', 'Двуспальная кровать', 'bed'); solid(sc, 280, 52, 170, 40, '#111', 'Плазма', 'tv'); solid(sc, 560, 56, 56, 90, '#cfd6dc', 'Холодильник', 'fridge');
    solid(sc, 300, 180, 220, 70, '#5a3a2a', 'Кожаный диван', 'sofa'); solid(sc, 20, 300, 160, 50, '#8a5a2d', 'Бар', ''); solid(sc, 340, 310, 120, 60, '#d0b070', 'Стеклянный стол', 'table');
    L(100, 355, 'Обыскать бар', 'a', true); L(588, 160, 'Холодильник', 'b', true); trySafe(b, sc, 210, 78, 'a', 600, 1800);
  } else if (v === 4) { // геймер
    sc.floor = '#3a3a4a'; sc.wall = '#4a4560'; solid(sc, 24, 54, 120, 150, '#2a6a4a', 'Кровать', 'bed'); solid(sc, 200, 52, 200, 44, '#222', 'Три монитора', 'tv'); solid(sc, 260, 110, 80, 40, '#111', 'Кресло', '');
    solid(sc, 560, 56, 56, 80, '#dfe8ee', 'Мини-холодильник', 'fridge'); solid(sc, 440, 290, 160, 60, '#4a3a6a', 'Диван-мешок', 'sofa'); solid(sc, 20, 300, 90, 90, '#6b4a2a', 'Полка с коллекцией', '');
    L(300, 160, 'Обыскать системник', 'a', true); L(588, 150, 'Холодильник', 'b'); L(60, 395, 'Полка', 'c', true); trySafe(b, sc, 470, 78, 'a', 350, 1100);
  } else if (v === 5) { // берлога
    sc.floor = '#6a5a48'; sc.wall = '#a89c82'; solid(sc, 24, 54, 120, 150, '#555', 'Грязный матрас', 'bed'); solid(sc, 200, 56, 70, 50, '#8a5a2d', 'Ящики', ''); solid(sc, 330, 52, 90, 40, '#2b2b34', 'Старый ТВ', 'tv');
    solid(sc, 540, 56, 70, 80, '#cfd0b0', 'Холодильник', 'fridge'); solid(sc, 320, 200, 150, 60, '#4a4a3a', 'Куча одежды', ''); solid(sc, 520, 320, 90, 80, '#6b4a2a', 'Бардак', ''); solid(sc, 120, 300, 80, 80, '#4a3a2a', 'Бочка', '');
    L(235, 118, 'Обыскать ящики', 'a', false); L(575, 150, 'Холодильник', 'b'); L(565, 410, 'Копаться в бардаке', 'c', true); L(84, 220, 'Под матрасом', 'd', true);
    if (b.id % 2) trySafe(b, sc, 460, 120, 'a', 250, 800);
  } else { // кабинет бизнесмена
    sc.floor = '#7a5a3a'; sc.wall = '#d0c2a0'; solid(sc, 200, 60, 240, 70, '#4a2a1a', 'Директорский стол', 'table'); solid(sc, 20, 54, 90, 200, '#3a2a1a', 'Книжный шкаф', ''); solid(sc, 520, 54, 90, 200, '#3a2a1a', 'Шкаф с папками', '');
    solid(sc, 280, 250, 160, 60, '#222', 'Кожаный диван', 'sofa'); solid(sc, 540, 330, 64, 80, '#dfe8ee', 'Мини-бар', 'fridge');
    L(240, 150, 'Ящики стола', 'a', true); L(65, 275, 'Книжный шкаф', 'b', false); L(565, 275, 'Папки', 'c', true); trySafe(b, sc, 330, 330, 'a', 900, 2400); trySafe(b, sc, 60, 340, 'b', 500, 1400);
  }
  if (v === 0 && b.id % 3 === 0 && kind !== 'flat') { const c = mkPed('cat', 480, 340); c.role = 'cat'; sc.npcs.push(c); }
  exitItem(sc); return sc;
}
function makePodyezd(b, floor) {
  const sc = mkRoom(b, { w: 760, h: 300, floor: '#9a9488', wall: '#bdb5a2', title: '🏢 Подъезд · ' + b.addr + ' · ' + floor + ' этаж', kind: 'podyezd', floorN: floor, top: 70 });
  const flats = [], base = (floor - 1) * 3; for (let i = 0; i < 3; i++) flats.push(b.mission && floor === 2 ? 331 + i : 10 + base + i + (b.id % 7) * 3);
  flats.forEach((n, i) => {
    const x = 170 + i * 190; sc.deco.push({ x: x - 34, y: 6, w: 68, h: 62, col: '#6b4a2a', label: 'кв. ' + n, door: true });
    addItem(sc, x, 90, 70, 'Кв. ' + n + (b.mission && floor === 2 && n === 333 ? ' — постучать' : ' — зайти'), () => flatDoor(sc, b, n, floor));
  });
  if (floor === 1) { addItem(sc, 40, 190, 70, 'Выйти на улицу', () => leaveInterior()); sc.deco.push({ x: 4, y: 150, w: 24, h: 80, col: '#3a2a1a', label: 'ВЫХОД' }); }
  else addItem(sc, 40, 190, 70, 'Спуститься ↓', () => { SC = makePodyezd(b, floor - 1); P.x = 700; P.y = 200; });
  if (floor < 3) { addItem(sc, 720, 190, 70, 'Подняться ↑', () => { SC = makePodyezd(b, floor + 1); P.x = 60; P.y = 200; }); sc.deco.push({ x: 700, y: 140, w: 56, h: 100, col: '#777', label: 'лестница ↑' }); }
  else sc.deco.push({ x: 700, y: 140, w: 56, h: 100, col: '#555', label: 'чердак' });
  sc.spawn = { x: floor === 1 ? 80 : 60, y: 200 }; return sc;
}
function flatDoor(parent, b, n, floor) {
  if (b.mission && floor === 2 && n === 333) { if (S.q === 'deliver' && S.hasGift) return auntKnock(); return toast('Тётка из кв. 333 тебя не ждёт.'); }
  const key = b.id + ':' + n; const r = mulberry(b.seed + n)();
  if (r < 0.45) { toast('🔒 Заперто. Никто не открывает.'); return; }
  const sc = makeHouse({ id: b.id * 1000 + n, name: 'Квартира ' + n + ' · ' + b.addr, seed: b.seed, front: b.front }, 'flat'); sc.parent = parent; sc.retX = P.x; sc.retY = P.y; sc.title = 'Квартира ' + n + ' · ' + b.addr; SC = sc; P.x = sc.spawn.x; P.y = sc.spawn.y;
}
function makeShop(b) {
  const k = b.kind; const theme = { pvz: ['#4e1a80', '#7b2fbf'], bank: ['#d9ead9', '#1f9d55'], gun: ['#5a4a3a', '#8a2a2a'], police: ['#9aa6c4', '#2d4aa8'], shop: ['#d6d0c0', '#3f8fcb'], cafe: ['#c9a36a', '#e0a43a'], pharm: ['#e2f0ea', '#4fbf86'] }[k];
  const sc = mkRoom(b, { w: 640, h: 440, floor: theme[0], wall: theme[1], title: b.name, kind: k });
  solid(sc, 150, 130, 340, 38, '#3a2a1a', k === 'bank' ? 'Касса' : k === 'pvz' ? 'Выдача' : k === 'gun' ? 'Прилавок' : 'Прилавок', '');
  solid(sc, 20, 60, 90, 260, '#2a2a2a', k === 'gun' ? 'Витрина' : 'Стеллаж', ''); solid(sc, 530, 60, 90, 260, '#2a2a2a', k === 'pvz' ? 'Ячейки' : 'Стеллаж', '');
  const cashier = { kind: k === 'pvz' ? 'woman' : (b.id % 2 ? 'man' : 'woman'), x: 320, y: 120, alive: true, hp: 45, face: 1, static: true, role: 'cashier', vx: 0, vy: 0, bubT: 0, shotT: 0 }; sc.npcs.push(cashier);
  addItem(sc, 320, 190, 80, () => k === 'pvz' && S.q === 'job' ? 'Поговорить с менеджером' : cashier.alive ? (k === 'bank' ? 'Банк: касса' : k === 'police' ? 'Дежурный' : 'Купить / Ограбить') : 'Забрать из кассы', () => shopUse(b, sc, cashier));
  if (k !== 'police') { // касса за прилавком: чтобы забрать деньги, надо обойти прилавок
    sc.deco.push({ x: 396, y: 84, w: 54, h: 40, col: '#7a8a96', label: 'Касса', icon: 'cash', register: true });
    addItem(sc, 424, 104, 52, () => cashier.alive && !(G.thr && G.thr[b.id]) ? 'Тихо взять из кассы 💰' : 'Забрать деньги из кассы 💰', () => takeRegister(b, sc, cashier), () => S.robbed[b.id] !== S.day);
  }
  if (k === 'bank') { solid(sc, 540, 330, 60, 60, '#1f9d55', 'Банкомат', 'atm'); addItem(sc, 520, 360, 60, 'Банкомат: положить на счёт', () => bankModal(b, sc, cashier)); }
  if (k === 'bank' || (k === 'shop' && b.id % 2)) {
    if (k === 'shop') solid(sc, 540, 330, 60, 60, '#1f9d55', 'Банкомат', 'atm');
    addItem(sc, 570, 316, 46, 'Взломать банкомат 🔓', () => hackAtm(b, sc), () => S.robbed[b.id + ':atm'] !== S.day);
  }
  if (k === 'pvz') {
    const guard = { kind: 'man', x: 500, y: 320, alive: true, hp: 90, face: -1, static: true, role: 'guard', vx: 0, vy: 0, bubT: 0, shotT: 0, guardTag: true }; sc.npcs.push(guard); sc.guard = guard; guard.onDie = () => { S.guardActive = false; };
    for (let i = 0; i < 3; i++) { sc.deco.push({ x: 40, y: 80 + i * 80, w: 50, h: 36, col: '#c99a5b', label: '', icon: 'box', box: true }); addItem(sc, 110, 98 + i * 80, 52, 'Взять коробку 📦', () => takeBox(sc, guard), () => S.q === 'steal' && !S.hasBox); }
    sc.deco.push({ x: 250, y: 60, w: 140, h: 40, col: '#c58cff', label: 'ДИКИЕ СЛИВЫ', icon: 'plum', sign: true });
  }
  if (k === 'bank') sc.deco.push({ x: 220, y: 54, w: 200, h: 60, logo: true });
  if (k === 'pharm' && typeof nvIs === 'function' && nvIs('B', 3)) {   // студия «хейтера» (миссия ветки «Блогер»)
    sc.deco.push({ x: 290, y: 346, w: 200, h: 48, col: '#5b2fa0', label: 'ФОН ДЛЯ СЪЁМКИ' }); sc.deco.push({ x: 292, y: 396, w: 196, h: 8, col: '#ff4fa3', label: '' });
    solid(sc, 262, 318, 30, 30, '#f4f4f4', 'Кольцевая лампа', ''); solid(sc, 196, 338, 38, 32, '#222', 'Камера', '');
    sc.npcs.push({ kind: 'type1', x: 390, y: 318, alive: true, hp: 99, face: -1, static: true, role: 'hater', vx: 0, vy: 0, bubT: 99, bubble: 'Привет, подписчики! Это пародия!', shotT: 0, invul: true });
  }
  exitItem(sc); return sc;
}
function takeBox(sc, guard) {
  S.hasBox = true; S.guardActive = true; setQuest('run_home'); sfx.alarm(); toast('📦 Коробка у тебя! БЕГИ! Охранник проснулся!');
  guard.static = false; guard.chase = true; SC.chasing = true;
}
function shopUse(b, sc, cashier) {
  const k = b.kind;
  if (k === 'pvz' && S.q === 'job') return interview();
  if (!cashier.alive) { toast('Касса за прилавком — обойди его и забери деньги'); return; }
  if (k === 'bank') return bankModal(b, sc, cashier);
  const robRow = () => ({ t: '🔫 Ограбить кассу', s: S.cur === 'fist' ? 'нужно оружие в руках' : S.robbed[b.id] === S.day ? 'касса пуста' : 'будет розыск!', btns: [{ t: 'Ограбить', cls: 'rob', fn: () => robShop(b, sc, cashier) }] });
  if (k === 'police') { UI.shop({ title: '👮 Полиция', build: () => ({ info: 'Розыск: ' + (S.wanted > 0 ? '⭐'.repeat(Math.ceil(S.wanted)) : 'нет') + '   Наличные: ' + S.cash + ' ₽', rows: [{ t: 'Заплатить штраф', s: '400 ₽ — снять розыск', btns: [{ t: 'Заплатить', dis: S.wanted <= 0 || S.cash < 400, fn: () => { S.cash -= 400; S.wanted = 0; G.peds = G.peds.filter(p => !p.cop); toast('Розыск снят'); } }] }] }) }); return; }
  if (k === 'gun') { UI.shop({ title: '🔫 Оружейный «БАХ»', build: () => ({ info: 'Наличные: ' + S.cash + ' ₽', rows: [
    ...(window.paradeShopRows ? paradeShopRows() : []),
    ...(window.grenShopRows ? grenShopRows() : []),
    { t: '🗝 Отмычка' + ' (у тебя: ' + (S.picks | 0) + ')', s: 'вскрывает сейфы в квартирах · может сломаться', btns: [{ t: '350 ₽', dis: S.cash < 350, fn: () => { S.cash -= 350; S.picks = (S.picks | 0) + 1; sfx.ok(); } }] },
    ...Object.keys(GUNS).map(g => ({ t: GUNS[g].n + (S.weapons[g] ? ' ✔' : ''), s: S.weapons[g] ? 'патронов: ' + S.ammo[g] + ' · +' + GUNS[g].pack + ' за ' + GUNS[g].packPrice + ' ₽' : GUNS[g].price + ' ₽ (+' + GUNS[g].ammo + ' патр.)', btns: [S.weapons[g] ? { t: '+патроны', dis: S.cash < GUNS[g].packPrice, fn: () => { S.cash -= GUNS[g].packPrice; S.ammo[g] += GUNS[g].pack; sfx.ok(); } } : { t: 'Купить', dis: S.cash < GUNS[g].price, fn: () => { S.cash -= GUNS[g].price; S.weapons[g] = true; S.ammo[g] += GUNS[g].ammo; toast('Куплено: ' + GUNS[g].n + '. Выбери в круге (кнопка 🔫)'); sfx.ok(); } }] })), robRow()] }) }); return; }
  if (k === 'pvz') { UI.shop({ title: '📦 ПВЗ «Дикие сливы»', build: () => ({ info: 'Здесь выдают заказы. Для тебя — ничего нет.', rows: [robRow()] }) }); return; }
  const items = SHOP_ITEMS[k];
  UI.shop({ title: (k === 'shop' ? '🛒 Продукты' : k === 'cafe' ? '🌯 Шаурма у Ашота' : '💊 Аптека'), build: () => ({ info: 'Наличные: ' + S.cash + ' ₽   HP: ' + Math.round(S.hp), rows: [...items.map(it => ({ t: it.n, s: '+' + it.heal + ' HP', btns: [{ t: it.p + ' ₽', dis: S.cash < it.p || S.hp >= 100, fn: () => { S.cash -= it.p; S.hp = Math.min(100, S.hp + it.heal); sfx.ok(); } }] })), robRow()] }) });
}
const ROB_RANGE = { bank: [900, 4200], gun: [500, 1800], pvz: [200, 700], shop: [150, 800], cafe: [100, 500], pharm: [150, 600] };
function robShop(b, sc, cashier) { // угроза кассиру: деньги придётся забрать из кассы за прилавком
  if (S.cur === 'fist') { toast('Сначала выбери оружие в круге 🔫'); setTimeout(() => UI.openWheel(), 700); return; }
  if (S.robbed[b.id] === S.day) { toast('Касса уже пуста'); return; }
  G.thr = G.thr || {}; if (G.thr[b.id]) { toast('Касса за прилавком — обойди его!'); return; } G.thr[b.id] = true;
  crime(b.kind === 'bank' ? 3 : 2); sfx.alarm(); $('shop').classList.add('hidden'); cashier.bubble = 'Не стреляй! Касса — там!'; cashier.bubT = 4; cashier.face = 1;
  toast('🔫 Кассир испугался! Обойди прилавок и забери деньги из кассы 💰');
}
function takeRegister(b, sc, cashier) {
  if (S.robbed[b.id] === S.day) { toast('Касса уже пуста'); return; }
  const rg = ROB_RANGE[b.kind] || [100, 300], quiet = cashier.alive && !(G.thr && G.thr[b.id]);
  const amt = rint(rg[0], rg[1]) * (quiet ? 0.5 : 1) | 0; S.robbed[b.id] = S.day; S.cash += amt; sfx.coin(); UI.hud();
  if (quiet) { crime(1.5); sfx.alarm(); cashier.bubble = 'Эй! Ты что делаешь?! Полиция!'; cashier.bubT = 3; toast('💰 +' + amt + ' ₽ — кассир тебя заметил! Беги!'); }
  else { if (cashier.alive) { crime(0.5); } toast('💰 Касса вскрыта! +' + amt + ' ₽ — беги, пока не приехала полиция!'); }
}
function hackAtm(b, sc) {
  if (S.robbed[b.id + ':atm'] === S.day) { toast('Банкомат уже пуст'); return; }
  if ((S.picks | 0) < 1) { toast('🔒 Нужна отмычка — их продают в оружейном «БАХ»'); sfx.hit(); return; }
  S.picks--; sfx.alarm(); crime(1.5);
  if (Math.random() < 0.3) { toast('🗝 Отмычка сломалась! Осталось: ' + S.picks); UI.hud(); return; }
  S.robbed[b.id + ':atm'] = S.day; const a = rint(400, 1500); S.cash += a; toast('🏧 Банкомат вскрыт! +' + a + ' ₽ (отмычек: ' + S.picks + ')'); sfx.coin(); UI.hud();
}
function isWanted() { return S.wanted >= 0.999; }
function bankModal(b, sc, cashier) {
  if (!cashier.alive) return toast('Кассир не в состоянии...');
  if (S.robbed[b.id] === S.day) return toast('Банк закрыт: только что было ограбление. Приходи завтра.');
  UI.shop({ title: 'СБЕБРАБАНК', logo: 'assets/sbebrabank.svg', build: () => ({ info: '💵 Наличные: ' + S.cash + ' ₽     🏦 На счёте: ' + S.bank + ' ₽\nСмерть сжигает наличные, но не счёт!', rows: [
    { t: 'Положить на счёт', s: isWanted() ? 'Ты в розыске — вклады не принимают. Оторвись от полиции!' : '', btns: [100, 1000].map(v => ({ t: '+' + v, dis: S.cash < v || isWanted(), fn: () => { S.cash -= v; S.bank += v; sfx.coin(); } })).concat([{ t: 'Всё', dis: S.cash <= 0 || isWanted(), fn: () => { S.bank += S.cash; S.cash = 0; sfx.coin(); } }]) },
    { t: 'Снять со счёта', btns: [100, 1000].map(v => ({ t: '−' + v, dis: S.bank < v, fn: () => { S.bank -= v; S.cash += v; sfx.coin(); } })).concat([{ t: 'Всё', dis: S.bank <= 0, fn: () => { S.cash += S.bank; S.bank = 0; sfx.coin(); } }]) },
    { t: '🔫 Ограбить банк', s: S.cur === 'fist' ? 'нужно оружие в руках' : S.robbed[b.id] === S.day ? 'сегодня уже ограблен' : 'до 4200 ₽ и 3 звезды розыска', btns: [{ t: 'Ограбить', cls: 'rob', fn: () => robShop(b, sc, cashier) }] }] }) });
}
function interview() {
  say([{ w: 'hero', t: 'Здравствуйте! Я по поводу работы.' }, { w: 'woman', t: 'Так-так... (оглядывает вас с ног до головы)' }, { w: 'woman', t: 'Нет. Мы вас не возьмём. Вы — жирный свин.' }, { w: 'hero', t: '...' }],
    () => { UI.big('☀ На следующий день...', 'Ты проснулся с обидой и идеей.', () => { S.day++; S.tmin = 8 * 60; S.hp = 100; leaveInterior(); setQuest('steal'); toast('Своруй коробку из ПВЗ'); }); });
}
function auntKnock() {
  say([{ w: 'narrator', t: '*тук-тук-тук*' }, { w: 'aunt', t: '(дверь открывается)' }, { w: 'hero', t: 'Это вам. Подарок.' }], () => { S.hasGift = false; UI.hud(); auntCutscene(() => { S.hasGift = true; S.giftOpened = false; say([{ w: 'narrator', t: 'Тётка отдала подарок обратно и закрыла дверь.' }], () => { setQuest('return'); toast('Вернись к типам на Дыни'); }); }); });
}
function auntCutscene(done) {
  const au = $('aunt'); au.src = au.canPlayType('audio/mpeg') ? 'assets/aunt.mp3' : 'assets/aunt.m4a'; au.currentTime = 0; $('cut').classList.remove('hidden'); $('cutTxt').textContent = '🔊 Тётка говорит...';
  const c = $('cutc'), x = c.getContext('2d'); let t0 = performance.now(), fin = false, raf;
  const end = () => { if (fin) return; fin = true; cancelAnimationFrame(raf); au.pause(); $('cut').classList.add('hidden'); $('cut').onpointerdown = null; done(); };
  const loop = () => {
    const n = IMG.aunt.length, i = Math.min(n - 1, Math.floor((performance.now() - t0) / 1000 * 15)), im = IMG.aunt[i];
    x.clearRect(0, 0, c.width, c.height); if (im && im.width) { const s = Math.min(c.width / im.width, c.height / im.height); x.drawImage(im, (c.width - im.width * s) / 2, c.height - im.height * s, im.width * s, im.height * s); }
    raf = requestAnimationFrame(loop);
  };
  au.onended = () => setTimeout(end, 600); $('cut').onpointerdown = () => { if (performance.now() - t0 > 1500) end(); };
  if (S.sound) { const pr = au.play(); if (pr && pr.catch) pr.catch(() => { setTimeout(end, 9000); }); } else setTimeout(end, 9000);
  t0 = performance.now(); loop();
}

/* ---------- интерьер: обновление и интерактив ---------- */
function interiorInteract() {
  let best = null, bd = 1e9;
  for (const it of SC.items) {
    if (it.cond && !it.cond()) continue; const ix = it.follow ? it.follow.x : it.x, iy = it.follow ? it.follow.y : it.y;
    const d = dist(P.x, P.y, ix, iy); if (d < it.r && d < bd) { bd = d; best = { label: typeof it.label === 'function' ? it.label() : it.label, fn: it.fn }; }
  }
  return best;
}
function SCnpcDied(n) {
  if (n.role === 'cashier') { crime(2); G.drops.push({ x: n.x, y: n.y + 20, amt: rint(120, 600), inside: true, t: 0 }); toast('Кассир убит. Деньги выпали!'); }
  else if (n.role === 'guard') { S.guardActive = false; crime(1); }
}
function updateInterior(dt, mv) {
  const spd = 215 * (mv.m > 0 ? 1 : 0); P.vx = mv.x * spd; P.vy = mv.y * spd; P.x += P.vx * dt; P.y += P.vy * dt; collideInterior(P, 16);
  P.moving = mv.m > 0.1; if (P.moving) { P.idleT = 0; if (P.shotT <= 0) P.face = P.vx >= 0 ? 1 : -1; } else P.idleT += dt;
  for (const n of SC.npcs) {
    if (!n.alive) { n.dieT = (n.dieT || 0) + dt; continue; } n.bubT -= dt; n.shotT -= dt;
    if (n.role === 'cat') { n.timer -= dt; if (n.timer < 0) { n.timer = rnd(1, 3); const a = rnd(0, 6.28), s = Math.random() < 0.3 ? 0 : n.spd; n.vx = Math.cos(a) * s; n.vy = Math.sin(a) * s; } n.x += n.vx * dt; n.y += n.vy * dt; if (collideInterior(n, 12)) n.timer = 0; if (n.vx) n.face = n.vx > 0 ? 1 : -1; }
    if (n.chase) { const dx = P.x - n.x, dy = P.y - n.y, d = Math.hypot(dx, dy) + .01; if (d > 36) { n.x += dx / d * 190 * dt; n.y += dy / d * 190 * dt; collideInterior(n, 14); } else hurtPlayer(12 * dt + .01); n.face = dx > 0 ? 1 : -1; }
  }
}
function drawInterior() {
  const z = Math.min(VW * 0.97 / SC.w, VH * 0.8 / SC.h, 1.7); G.zoom = z;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.fillStyle = '#140822'; ctx.fillRect(0, 0, VW, VH);
  const ox = (VW - SC.w * z) / 2, oy = (VH - SC.h * z) / 2 + 12;
  ctx.setTransform(DPR * z, 0, 0, DPR * z, ox * DPR, oy * DPR);
  const W = SC.w, H = SC.h;
  ctx.fillStyle = SC.floor; ctx.fillRect(0, 0, W, H); ctx.strokeStyle = 'rgba(0,0,0,.12)'; ctx.lineWidth = 2; for (let x = 0; x < W; x += 60) { ctx.beginPath(); ctx.moveTo(x, SC.top); ctx.lineTo(x, H); ctx.stroke(); } for (let y = SC.top; y < H; y += 60) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.fillStyle = SC.wall; ctx.fillRect(0, 0, W, SC.top); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(0, SC.top - 6, W, 6);
  ctx.strokeStyle = '#2a1a0a'; ctx.lineWidth = 12; ctx.strokeRect(0, 0, W, H);
  // выход
  if (SC.exit) { ctx.fillStyle = '#5d3a1a'; ctx.fillRect(W / 2 - 42, H - 12, 84, 16); ctx.fillStyle = '#fff'; ctx.font = '700 12px system-ui'; ctx.textAlign = 'center'; ctx.fillText('ВЫХОД', W / 2, H - 16); }
  for (const d of SC.deco) {
    if (d.logo) { if (IMG.sber && IMG.sber.width) ctx.drawImage(IMG.sber, d.x, d.y - 40, d.w, d.w * 150 / 420); continue; }
    if (drawDecoTex(d)) continue;
    ctx.fillStyle = d.col || '#555'; roundRect(d.x, d.y, d.w, d.h, 6); ctx.fill(); ctx.fillStyle = d.door ? '#fff' : '#000'; ctx.font = (d.box ? 22 : 13) + 'px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(d.label || '', d.x + d.w / 2, d.y + d.h / 2); ctx.textBaseline = 'alphabetic'; if (d.icon) drawIcon(ctx, d.icon, d.sign ? d.x + 14 : d.x + d.w / 2, d.y + d.h / 2, d.box ? 30 : 24);
  }
  for (const s of SC.solids) { if (drawFurn(s)) continue; ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(s.x + 5, s.y + 6, s.w, s.h); ctx.fillStyle = s.col; roundRect(s.x, s.y, s.w, s.h, 6); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.3)'; ctx.lineWidth = 2; ctx.stroke(); if (s.emo) drawIcon(ctx, s.emo, s.x + s.w / 2, s.y + s.h / 2 - 4, Math.min(40, s.h * .6)); ctx.fillStyle = '#fff'; ctx.font = '600 11px system-ui'; ctx.textAlign = 'center'; ctx.fillText(s.label || '', s.x + s.w / 2, s.y + s.h - 4); }
  // персонажи
  const list = SC.npcs.map(n => ({ y: n.y, f: () => drawPed(n.guardTag ? Object.assign(n, { guard: true }) : n) })); list.push({ y: P.y, f: () => drawHero(P.x, P.y, P.face) }); list.sort((a, b) => a.y - b.y); list.forEach(o => o.f());
  for (const d of G.drops) { if (!d.inside) continue; drawIcon(ctx, 'cash', d.x, d.y - 8, 26); }
  ctx.strokeStyle = '#ffe45e'; ctx.lineWidth = 3; for (const b of G.bullets) { ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - b.vx * 0.025, b.y - b.vy * 0.025); ctx.stroke(); }
  drawFx(); drawNavInterior();
  for (const it of SC.items) { if (it.cond && !it.cond()) continue; const ix = it.follow ? it.follow.x : it.x, iy = it.follow ? it.follow.y : it.y; if (dist(P.x, P.y, ix, iy) < it.r) { ctx.fillStyle = 'rgba(255,228,94,.9)'; ctx.beginPath(); ctx.arc(ix, iy - 8, 6 + Math.sin(T * 8) * 1.5, 0, 7); ctx.fill(); } }
}

/* ---------- старт ---------- */
function applyLoaded(d) {
  S = Object.assign(newState(), d.S); S.weapons = Object.assign({ fist: true }, S.weapons); G.lastOut = d.out;
}
function startGame(cont) {
  const d = cont ? loadGame() : null; S = newState(); G.lastOut = null;
  if (d) applyLoaded(d);
  initCars(); G.peds = []; G.drops = []; G.bullets = []; G.fx = []; G.types = null; SC = null; S.hp = Math.max(S.hp, 30); S.guardActive = false;
  $('title').classList.add('hidden'); $('hud').classList.remove('hidden'); $('btns').classList.remove('hidden'); G.running = true;
  if (d && d.pos) { P.x = d.pos.x; P.y = d.pos.y; } else { const h = SPECIAL.home; P.x = h.front.x; P.y = h.front.y; }
  G.cam.x = P.x; G.cam.y = P.y;
  if (!d || !S.seenIntro) { S.seenIntro = true; enterInterior(SPECIAL.home); toast('Поговори с бабушкой', 5); }
  if (S.q === 'run_home' || S.q === 'open_box') { /* состояние сохранено */ }
  UI.hud(); saveGame();
}
(async function boot() {
  // логотип на заставке
  await loadAssets(p => { $('loadfill').style.width = Math.round(p * 100) + '%'; });
  $('loadtxt').textContent = 'Готово'; const lc = $('tlogo').getContext('2d');
  const tl = () => { if ($('title').classList.contains('hidden')) return; lc.clearRect(0, 0, 220, 170); const im = IMG.idle[Math.floor(performance.now() / 100) % IMG.idle.length]; if (im && im.width) { const s = Math.min(220 / im.width, 170 / im.height); lc.drawImage(im, (220 - im.width * s) / 2, 170 - im.height * s, im.width * s, im.height * s); } requestAnimationFrame(tl); }; tl();
  const has = !!loadGame();
  $('bPlay').textContent = has ? '▶ Продолжить' : '▶ Играть'; $('bPlay').classList.remove('hidden'); if (has) $('bNew').classList.remove('hidden');
  $('bPlay').onclick = () => { startGame(has); };
  $('bChaos').classList.remove('hidden'); $('bChaos').onclick = () => startChaos();
  $('bNew').onclick = () => { localStorage.removeItem('gta2_v1'); startGame(false); };
  window.__gta = { startChaos, S: () => S, P, G, startGame, enterInterior, SPECIAL, BUILDINGS, setQuest, get SC() { return SC; }, doAction, getInteract, interview, takeBox, auntCutscene, update };
})();


/* ---------- текстуры мебели и декора в интерьерах ---------- */
const FURN = { 'Стеллаж': 'shelf', 'Витрина': 'vitrina', 'Ячейки': 'lockers', 'Шкаф': 'wardrobe', 'Комод': 'dresser', 'Прилавок': 'counter', 'Касса': 'counter', 'Лавочка': 'bench' };
function texCanvas(o, w, h, fn) {
  if (o._tx) return o._tx; const K = 2, cv = document.createElement('canvas'); cv.width = Math.ceil((w + 8) * K); cv.height = Math.ceil((h + 8) * K); const c = cv.getContext('2d'); c.scale(K, K); c.translate(2, 2); fn(c, w, h); o._tx = cv; return cv;
}
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function woodGrain(c, x, y, w, h, base, seed) {
  c.fillStyle = base; c.fillRect(x, y, w, h); c.strokeStyle = 'rgba(0,0,0,.12)'; c.lineWidth = 1;
  const horiz = w >= h; for (let i = 0, n = Math.floor((horiz ? h : w) / 4); i < n; i++) { const o = i * 4 + 2 + ((seed * 7 + i * 13) % 3); c.beginPath(); if (horiz) { c.moveTo(x, y + o); c.lineTo(x + w, y + o + ((i % 3) - 1)); } else { c.moveTo(x + o, y); c.lineTo(x + o + ((i % 3) - 1), y + h); } c.stroke(); }
}
const GOODS = ['#e24a4a', '#f2c230', '#3f8fcb', '#4fbf86', '#c58cff', '#f07f2a', '#e8e1d0'];
function drawFurnTex(c, kind, w, h, s) {
  const seed = (s.x * 3 + s.y * 5) | 0;
  if (kind === 'shelf') {            // стеллаж: рама, полки-отсеки, товары (вид сверху с наклоном)
    c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(5, 6, w, h);
    woodGrain(c, 0, 0, w, h, '#7a5636', seed); c.strokeStyle = '#3b2616'; c.lineWidth = 3; c.strokeRect(1.5, 1.5, w - 3, h - 3);
    const vert = h >= w, n = Math.max(2, Math.round((vert ? h : w) / 52)), L = (vert ? h : w) / n;
    for (let i = 0; i < n; i++) {
      const x0 = vert ? 6 : i * L + 5, y0 = vert ? i * L + 5 : 6, ww = vert ? w - 12 : L - 8, hh = vert ? L - 8 : h - 12;
      c.fillStyle = '#2a1a0e'; c.fillRect(x0, y0, ww, hh); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x0, y0, ww, 4);
      const items = vert ? Math.max(2, Math.floor(ww / 15)) : Math.max(2, Math.floor(hh / 15));
      for (let k = 0; k < items; k++) { const col = GOODS[(seed + i * 5 + k * 3) % GOODS.length]; c.fillStyle = col; const bw = 11, bh = Math.min(hh - 10, 16 + ((i + k) % 3) * 4); if (vert) rr(c, x0 + 4 + k * ((ww - 8) / items), y0 + hh - bh - 3, bw, bh, 2); else rr(c, x0 + ww - bw - 3 - 0, y0 + 4 + k * ((hh - 8) / items), Math.min(ww - 10, bh), bw, 2); c.fill(); c.fillStyle = 'rgba(255,255,255,.35)'; if (vert) c.fillRect(x0 + 5 + k * ((ww - 8) / items), y0 + hh - bh - 1, 3, bh - 4); }
    }
  } else if (kind === 'vitrina') {   // витрина: стекло и товар
    c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(5, 6, w, h); woodGrain(c, 0, 0, w, h, '#4a3524', seed); c.strokeStyle = '#1e140c'; c.lineWidth = 3; c.strokeRect(1.5, 1.5, w - 3, h - 3);
    const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#2a4a60'); g.addColorStop(1, '#10222f'); c.fillStyle = g; c.fillRect(7, 7, w - 14, h - 14);
    c.fillStyle = 'rgba(30,20,12,.9)'; const n = Math.max(2, Math.round(h / 60)); for (let i = 1; i < n; i++) c.fillRect(7, i * h / n - 2, w - 14, 4);
    for (let i = 0; i < n; i++) { const y = i * h / n + h / n / 2 - 4; for (let k = 0; k < 3; k++) { c.fillStyle = '#161616'; c.fillRect(14 + k * 22, y, 17, 6); c.fillRect(14 + k * 22, y + 4, 5, 9); c.fillStyle = '#7d8793'; c.fillRect(15 + k * 22, y + 1, 10, 2); } }
    c.fillStyle = 'rgba(255,255,255,.2)'; c.beginPath(); c.moveTo(8, 8); c.lineTo(w * .6, 8); c.lineTo(8, h * .5); c.closePath(); c.fill();
  } else if (kind === 'lockers') {   // ячейки ПВЗ
    c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(5, 6, w, h); c.fillStyle = '#4e1a80'; rr(c, 0, 0, w, h, 5); c.fill(); c.strokeStyle = '#220a3a'; c.lineWidth = 3; c.stroke();
    const cols = 2, rows = Math.max(3, Math.floor(h / 36)), cw = (w - 10) / cols, ch = (h - 10) / rows;
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) { const x = 5 + q * cw, y = 5 + r * ch; c.fillStyle = r % 2 ? '#7b2fbf' : '#9a52d9'; rr(c, x + 2, y + 2, cw - 4, ch - 4, 3); c.fill(); c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 1.5; c.stroke(); c.fillStyle = '#e8d6ff'; c.fillRect(x + cw - 12, y + ch / 2 - 3, 6, 6); c.fillStyle = 'rgba(0,0,0,.4)'; c.font = '700 9px system-ui'; c.textAlign = 'left'; c.fillText(String(r * cols + q + 1), x + 6, y + 13); if ((r * 3 + q) % 4 === 1) { c.fillStyle = '#c99a5b'; c.fillRect(x + 8, y + ch - 12, cw - 24, 7); } }
  } else if (kind === 'wardrobe') {
    c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(5, 6, w, h); woodGrain(c, 0, 0, w, h, '#8a5a2d', seed); c.strokeStyle = '#3b2412'; c.lineWidth = 3; c.strokeRect(1.5, 1.5, w - 3, h - 3);
    c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 2; c.beginPath(); c.moveTo(w / 2, 3); c.lineTo(w / 2, h - 3); c.stroke(); c.fillStyle = '#d8c070'; c.fillRect(w / 2 - 7, h / 2 - 2, 4, 8); c.fillRect(w / 2 + 3, h / 2 - 2, 4, 8);
    c.fillStyle = 'rgba(255,255,255,.1)'; c.fillRect(4, 4, w / 2 - 8, h * .35);
  } else if (kind === 'dresser') {
    c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(5, 6, w, h); woodGrain(c, 0, 0, w, h, '#6b4a2a', seed); c.strokeStyle = '#2e1d0e'; c.lineWidth = 3; c.strokeRect(1.5, 1.5, w - 3, h - 3);
    const n = 3, dh = (h - 10) / n; for (let i = 0; i < n; i++) { c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 2; c.strokeRect(6, 5 + i * dh + 2, w - 12, dh - 4); c.fillStyle = '#d8c070'; c.fillRect(w / 2 - 7, 5 + i * dh + dh / 2 - 2, 14, 4); }
  } else if (kind === 'counter') {
    c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(5, 6, w, h); woodGrain(c, 0, 0, w, h, '#4a3220', seed); c.fillStyle = '#c8a06a'; rr(c, 3, 3, w - 6, h - 12, 4); c.fill(); woodGrain(c, 5, 5, w - 10, h - 16, '#b88b55', seed + 3);
    c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(6, 6, w - 12, 3); c.fillStyle = '#2a1a0e'; c.fillRect(0, h - 9, w, 9); c.fillStyle = 'rgba(255,255,255,.12)'; for (let x = 8; x < w - 8; x += 34) c.fillRect(x, h - 7, 26, 4);
    c.strokeStyle = '#1e140c'; c.lineWidth = 2.5; c.strokeRect(1.2, 1.2, w - 2.4, h - 2.4);
  } else if (kind === 'bench') {
    c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(5, 6, w, h); for (let i = 0; i < 3; i++) woodGrain(c, 0, i * h / 3 + 1, w, h / 3 - 2, '#a56f3a', seed + i); c.fillStyle = '#2e2e34'; c.fillRect(6, 0, 5, h); c.fillRect(w - 11, 0, 5, h);
  }
}
function drawFurn(s) {
  const kind = FURN[s.label]; if (!kind) return false; const cv = texCanvas(s, s.w, s.h, (c, w, h) => drawFurnTex(c, kind, w, h, s));
  ctx.drawImage(cv, s.x - 2, s.y - 2, cv.width / 2, cv.height / 2);
  if (kind !== 'wardrobe' && kind !== 'dresser' && kind !== 'lockers' && kind !== 'bench' && s.label && s.label !== 'Стеллаж') { }
  ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.lineWidth = 3; ctx.font = '700 11px system-ui'; ctx.textAlign = 'center'; if (s.label) { ctx.strokeText(s.label, s.x + s.w / 2, s.y + s.h + 12); ctx.fillText(s.label, s.x + s.w / 2, s.y + s.h + 12); }
  return true;
}
function drawDecoTex(d) {
  const lab = d.label || '';
  if (lab.indexOf('лестница') === 0 || lab === 'чердак') {
    const up = lab !== 'чердак', cv = texCanvas(d, d.w, d.h, (c, w, h) => {
      c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(4, 5, w, h);
      if (up) { const n = 9, sh = h / n; for (let i = 0; i < n; i++) { const t = i / (n - 1); const g = 120 + Math.round(t * 90); c.fillStyle = 'rgb(' + g + ',' + (g - 6) + ',' + (g - 18) + ')'; c.fillRect(0, i * sh, w, sh); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(0, i * sh, w, 2); c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(0, i * sh + 2, w, 2); }
        c.fillStyle = '#2f2f36'; c.fillRect(0, 0, 5, h); c.fillRect(w - 5, 0, 5, h); c.fillStyle = '#6a6a76'; c.fillRect(1, 0, 2, h); c.fillRect(w - 4, 0, 2, h);
        c.fillStyle = '#ffe45e'; c.beginPath(); c.moveTo(w / 2, 10); c.lineTo(w / 2 + 12, 28); c.lineTo(w / 2 - 12, 28); c.closePath(); c.fill(); }
      else { woodGrain(c, 0, 0, w, h, '#6b5230', 5); c.strokeStyle = '#2a1c0e'; c.lineWidth = 3; c.strokeRect(1.5, 1.5, w - 3, h - 3); c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(8, 8, w - 16, h - 16); for (let y = 14; y < h - 10; y += 14) { c.fillStyle = '#b58a52'; c.fillRect(10, y, w - 20, 5); } c.fillStyle = '#2f2f36'; c.fillRect(8, 8, 3, h - 16); c.fillRect(w - 11, 8, 3, h - 16); }
    });
    ctx.drawImage(cv, d.x - 2, d.y - 2, cv.width / 2, cv.height / 2);
    ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.lineWidth = 3; ctx.font = '700 11px system-ui'; ctx.textAlign = 'center'; ctx.strokeText(lab, d.x + d.w / 2, d.y + d.h + 13); ctx.fillText(lab, d.x + d.w / 2, d.y + d.h + 13); return true;
  }
  if (lab === 'Ковёр') {
    const cv = texCanvas(d, d.w, d.h, (c, w, h) => { c.fillStyle = '#7a1f1f'; rr(c, 0, 0, w, h, 4); c.fill(); c.strokeStyle = '#e8d3a8'; c.lineWidth = 3; c.strokeRect(5, 5, w - 10, h - 10); c.strokeStyle = '#d9a441'; c.lineWidth = 2; for (let x = 14; x < w - 10; x += 12) { c.beginPath(); c.moveTo(x, 12); c.lineTo(x + 6, h / 2); c.lineTo(x, h - 12); c.stroke(); } c.fillStyle = '#e8d3a8'; for (let x = 0; x < w; x += 5) { c.fillRect(x, -3, 2, 4); c.fillRect(x, h - 1, 2, 4); } c.fillStyle = '#d9a441'; c.beginPath(); c.moveTo(w / 2, h / 2 - 12); c.lineTo(w / 2 + 14, h / 2); c.lineTo(w / 2, h / 2 + 12); c.lineTo(w / 2 - 14, h / 2); c.closePath(); c.fill(); });
    ctx.drawImage(cv, d.x - 2, d.y - 2, cv.width / 2, cv.height / 2); return true;
  }
  if (d.door) {
    const cv = texCanvas(d, d.w, d.h, (c, w, h) => { c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(3, 4, w, h); woodGrain(c, 0, 0, w, h, '#7a5230', 2); c.strokeStyle = '#2a190c'; c.lineWidth = 3; c.strokeRect(1.5, 1.5, w - 3, h - 3); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 2; c.strokeRect(8, 10, w - 16, h * .38); c.strokeRect(8, h * .5, w - 16, h * .4); c.fillStyle = '#e0c15a'; c.beginPath(); c.arc(w - 11, h * .56, 3.5, 0, 7); c.fill(); c.fillStyle = '#d9d9d9'; c.beginPath(); c.arc(w / 2, 9, 2.5, 0, 7); c.fill(); });
    ctx.drawImage(cv, d.x - 2, d.y - 2, cv.width / 2, cv.height / 2);
    ctx.fillStyle = '#f1e9d0'; ctx.fillRect(d.x + d.w / 2 - 22, d.y + d.h - 17, 44, 14); ctx.fillStyle = '#222'; ctx.font = '700 11px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(lab, d.x + d.w / 2, d.y + d.h - 10); ctx.textBaseline = 'alphabetic'; return true;
  }
  return false;
}


/* ---------- навигатор в помещениях ---------- */
function navInterior() {
  const sc = SC, b = sc && sc.b, q = S.q; if (!sc) return null;
  if (sc.kind === 'home') { if (q === 'start') return { x: 252, y: 142, t: 'Бабушка' }; if (q === 'open_box' && S.hasBox) return { x: 305, y: 338, t: 'Стол' }; }
  if (b && b.kind === 'pvz') { if (q === 'job') return { x: 320, y: 192, t: 'Менеджер' }; if (q === 'steal' && !S.hasBox) return { x: 112, y: 100, t: 'Коробки на стеллаже' }; }
  if (sc.kind === 'podyezd' && b && b.mission && q === 'deliver') { if (sc.floorN === 1) return { x: 720, y: 190, t: 'Лестница ↑' }; if (sc.floorN === 2) return { x: 550, y: 98, t: 'Кв. 333' }; }
  if (sc.exit) return { x: sc.exit.x, y: sc.exit.y - 26, t: 'Выход' };
  if (sc.kind === 'podyezd') return sc.floorN === 1 ? { x: 40, y: 190, t: 'Выход' } : { x: 40, y: 190, t: 'Спуститься ↓' };
  return null;
}
const NAV = { path: null, key: '', t: -9 };
function navPath(tx, ty) {   // поиск пути по сетке, обходя мебель
  const C = 16, W = Math.ceil(SC.w / C), H = Math.ceil(SC.h / C), R = 15, blk = new Uint8Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = i * C + C / 2, y = j * C + C / 2; let bl = x < R + 6 || y < SC.top + R || x > SC.w - R - 6 || y > SC.h - R - 6; if (!bl) for (const s of SC.solids) if (s.block !== false && x > s.x - R && x < s.x + s.w + R && y > s.y - R && y < s.y + s.h + R) { bl = true; break; } blk[j * W + i] = bl ? 1 : 0; }
  const si = clamp(Math.floor(P.x / C), 0, W - 1), sj = clamp(Math.floor(P.y / C), 0, H - 1);
  const near = (i, j) => { if (!blk[j * W + i]) return [i, j]; for (let r = 1; r < 8; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) { const a = i + di, b = j + dj; if (a >= 0 && b >= 0 && a < W && b < H && !blk[b * W + a]) return [a, b]; } return [i, j]; };
  const [gi, gj] = near(clamp(Math.floor(tx / C), 0, W - 1), clamp(Math.floor(ty / C), 0, H - 1)), [ai, aj] = near(si, sj);
  const prev = new Int32Array(W * H).fill(-2), q = [aj * W + ai]; prev[q[0]] = -1;
  for (let h = 0; h < q.length; h++) { const cur = q[h], ci = cur % W, cj = (cur / W) | 0; if (ci === gi && cj === gj) break;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const a = ci + di, b = cj + dj; if (a < 0 || b < 0 || a >= W || b >= H) continue; const n = b * W + a; if (prev[n] !== -2 || blk[n]) continue; if (di && dj && (blk[cj * W + a] || blk[b * W + ci])) continue; prev[n] = cur; q.push(n); } }
  const gk = gj * W + gi; if (prev[gk] === -2) return [{ x: P.x, y: P.y }, { x: tx, y: ty }];
  const pts = []; for (let n = gk; n !== -1; n = prev[n]) pts.push({ x: (n % W) * C + C / 2, y: ((n / W) | 0) * C + C / 2 }); pts.reverse();
  // упрощение: убираем лишние точки на прямых
  const out = [{ x: P.x, y: P.y }]; for (let i = 1; i < pts.length - 1; i++) { const a = pts[i - 1], b = pts[i], c = pts[i + 1]; if ((b.x - a.x) * (c.y - b.y) !== (b.y - a.y) * (c.x - b.x)) out.push(b); } out.push({ x: tx, y: ty }); return out;
}
function drawNavInterior() {
  const t = navInterior(); if (!t || UI.anyOpen()) return;
  const key = SC.title + '|' + t.x + '|' + t.y; if (key !== NAV.key || T - NAV.t > 0.25) { NAV.key = key; NAV.t = T; NAV.path = navPath(t.x, t.y); }
  const pts = NAV.path; if (!pts || pts.length < 2) return; pts[0] = { x: P.x, y: P.y };
  const d0 = dist(P.x, P.y, t.x, t.y);
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (d0 > 30) {
    const trace = () => { ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y - 4); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y); };
    ctx.strokeStyle = 'rgba(40,200,255,.25)'; ctx.lineWidth = 12; trace(); ctx.stroke();
    ctx.setLineDash([16, 12]); ctx.lineDashOffset = -T * 46; ctx.strokeStyle = '#7fe8ff'; ctx.lineWidth = 4; trace(); ctx.stroke(); ctx.setLineDash([]);
    // стрелки вдоль пути
    let acc = 0, want = (T * 60) % 70; ctx.fillStyle = '#fff';
    for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], L = Math.hypot(b.x - a.x, b.y - a.y); if (L < 1) continue; const ang = Math.atan2(b.y - a.y, b.x - a.x); while (want < acc + L) { const k = (want - acc) / L, x = a.x + (b.x - a.x) * k, y = a.y + (b.y - a.y) * k; if (dist(x, y, P.x, P.y) > 34 && dist(x, y, t.x, t.y) > 30) { ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.beginPath(); ctx.moveTo(7, 0); ctx.lineTo(-5, -6); ctx.lineTo(-2, 0); ctx.lineTo(-5, 6); ctx.closePath(); ctx.fill(); ctx.restore(); } want += 70; } acc += L; }
  }
  const pulse = 1 + Math.sin(T * 5) * 0.15; ctx.strokeStyle = '#7fe8ff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(t.x, t.y, 20 * pulse, 0, 7); ctx.stroke(); ctx.fillStyle = 'rgba(127,232,255,.25)'; ctx.fill();
  ctx.font = '700 12px system-ui'; ctx.textAlign = 'center'; ctx.strokeStyle = 'rgba(0,0,0,.75)'; ctx.lineWidth = 4; const lab = '📍 ' + t.t + (d0 > 40 ? ' · ' + Math.round(d0 / 10) + ' м' : ''); ctx.strokeText(lab, t.x, t.y - 28); ctx.fillStyle = '#fff'; ctx.fillText(lab, t.x, t.y - 28);
  ctx.restore();
}

/* ---------- круглая мини-карта ---------- */
const mini = $('mini'), mnx = mini.getContext('2d'); let miniBase = null; const MK = 0.1, MR = 1000; // MR — радиус обзора в мире
const MINI_OFF = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;   // на телефонах мини-карты нет
function miniBuild() {
  const w = Math.ceil(WORLD.w * MK), h = Math.ceil(WORLD.h * MK), cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d');
  c.fillStyle = '#1f6aa5'; c.fillRect(0, 0, w, h); c.scale(MK, MK);
  const cp = new Path2D(); COAST.forEach((q, i) => i ? cp.lineTo(q[0], q[1]) : cp.moveTo(q[0], q[1])); cp.closePath();
  c.lineJoin = 'round'; c.fillStyle = c.strokeStyle = '#2f86c4'; c.lineWidth = 260; c.stroke(cp);     // мелководье
  c.fillStyle = c.strokeStyle = '#ecdca0'; c.lineWidth = 56; c.fill(cp); c.stroke(cp);
  c.save(); c.clip(cp); c.fillStyle = '#6aa84f'; c.fillRect(0, 0, WORLD.w, WORLD.h);
  for (const pk of SPECIAL.parks) { c.fillStyle = '#3f8a3a'; c.fillRect(pk.x0, pk.y0, pk.x1 - pk.x0, pk.y1 - pk.y0); }
  const road = (x, y, w2, h2, big, horiz) => { c.fillStyle = '#5b5f66'; c.fillRect(x, y, w2, h2); c.fillStyle = big ? '#ffd23f' : '#e8e8e8'; if (horiz) c.fillRect(x, y + h2 / 2 - 5, w2, 10); else c.fillRect(x + w2 / 2 - 5, y, 10, h2); };
  HY.forEach((y, k) => road(0, y - HWID[k] / 2, WORLD.w, HWID[k], HWID[k] >= 350, true));
  VX.forEach((x, k) => road(x - VWID[k] / 2, 0, VWID[k], WORLD.h, VWID[k] >= 350, false));
  c.strokeStyle = '#ecdca0'; c.lineWidth = 130; c.stroke(cp); c.restore();
  for (const b of BUILDINGS) { c.fillStyle = '#00000055'; c.fillRect(b.x + 14, b.y + 14, b.w, b.h); c.fillStyle = KIND[b.kind].roof; c.fillRect(b.x, b.y, b.w, b.h); c.strokeStyle = KIND[b.kind].wall; c.lineWidth = 8; c.strokeRect(b.x, b.y, b.w, b.h); }
  return cv;
}
function miniDraw() {
  const show = !SC && !MINI_OFF && !UI.anyOpen(); if (mini.style.display !== (show ? 'block' : 'none')) mini.style.display = show ? 'block' : 'none'; if (!show) return;
  if (!miniBase) miniBase = miniBuild();
  const n = mini.width, c = mnx, k = n / 2 / MR; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, n, n);
  c.save(); c.beginPath(); c.arc(n / 2, n / 2, n / 2, 0, 7); c.clip(); c.fillStyle = '#1f6aa5'; c.fillRect(0, 0, n, n);
  c.save(); c.translate(n / 2, n / 2); c.scale(k, k); c.translate(-P.x, -P.y); c.imageSmoothingEnabled = true; c.drawImage(miniBase, 0, 0, miniBase.width, miniBase.height, 0, 0, WORLD.w, WORLD.h); c.restore();
  const X = x => n / 2 + (x - P.x) * k, Y = y => n / 2 + (y - P.y) * k, ic = { bank: 'bank', gun: 'gun', pvz: 'box', police: 'cop', pharm: 'pill', cafe: 'burger', shop: null };
  for (const b of BUILDINGS) { const nm = b.isHome ? 'house' : ic[b.kind]; if (!nm) continue; const x = X(b.x + b.w / 2), y = Y(b.y + b.h / 2); if (Math.hypot(x - n / 2, y - n / 2) < n / 2 - 6) drawIcon(c, nm, x, y, 18); }
  for (const cr of G.cars) { if (cr.dead) continue; const x = X(cr.x), y = Y(cr.y); if (Math.hypot(x - n / 2, y - n / 2) > n / 2 - 4) continue; c.fillStyle = cr === P.car ? '#fff' : '#ffffffaa'; c.fillRect(x - 2, y - 2, 4, 4); }
  for (const p of G.peds) { if (!p.alive || !(p.cop || p.guard)) continue; const x = X(p.x), y = Y(p.y); if (Math.hypot(x - n / 2, y - n / 2) > n / 2 - 4) continue; c.fillStyle = p.cop ? '#3d6bff' : '#ff9d00'; c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill(); }
  const edge = (x, y, col, r, ic2) => { let dx = (x - P.x) * k, dy = (y - P.y) * k; const d = Math.hypot(dx, dy), m = n / 2 - r - 4; if (d > m) { dx *= m / d; dy *= m / d; } c.fillStyle = col; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(n / 2 + dx, n / 2 + dy, r, 0, 7); c.fill(); c.stroke(); if (ic2) { c.fillStyle = '#000'; c.font = '700 11px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ic2, n / 2 + dx, n / 2 + dy + 1); } };
  const q = questTarget(); if (q) edge(q.x, q.y, '#ffd23f', 8, '!');
  if (SPECIAL.home) edge(SPECIAL.home.front.x, SPECIAL.home.front.y, '#2ee66b', 7, '⌂');
  if (window.zooMarker && !S.rhino) { const z = zooMarker(); if (z) edge(z.x, z.y, '#ff8a3a', 7, 'Z'); }
  if (S.waypoint) edge(S.waypoint.x, S.waypoint.y, '#ff3b6b', 7, '');
  const ang = P.car ? P.car.ang : (Math.abs(P.vx) + Math.abs(P.vy) > 8 ? Math.atan2(P.vy, P.vx) : (P.face < 0 ? Math.PI : 0)); c.save(); c.translate(n / 2, n / 2); c.rotate(ang);
  c.fillStyle = '#ff2d55'; c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(11, 0); c.lineTo(-7, 7); c.lineTo(-3, 0); c.lineTo(-7, -7); c.closePath(); c.fill(); c.stroke(); c.restore();
  const g = c.createRadialGradient(n / 2, n / 2, n * 0.36, n / 2, n / 2, n / 2); g.addColorStop(0, '#0000'); g.addColorStop(1, '#0007'); c.fillStyle = g; c.fillRect(0, 0, n, n);
  c.restore();
  c.fillStyle = '#fff'; c.strokeStyle = '#000'; c.lineWidth = 3; c.font = '800 13px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeText('С', n / 2, 11); c.fillText('С', n / 2, 11);
}
