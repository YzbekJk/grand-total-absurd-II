'use strict';
/* ======================  GTA II — движок: ввод, мир, сущности, отрисовка  ====================== */
const cv = $('c'), ctx = cv.getContext('2d');
let VW = 0, VH = 0, DPR = 1;
function resize() { DPR = Math.min(window.devicePixelRatio || 1, 2); VW = innerWidth; VH = innerHeight; cv.width = VW * DPR; cv.height = VH * DPR; }
addEventListener('resize', resize); resize();

/* ---------- состояние (сохраняется) ---------- */
function newState() {
  return { cash: 150, bank: 0, hp: 100, weapons: { fist: true, pistol: true }, ammo: { pistol: 12, smg: 0, shotgun: 0 }, cur: 'fist', keys: 0,
    day: 1, tmin: 8 * 60, wanted: 0, q: 'start', meetDay: 0, hasBox: false, hasGift: false, giftOpened: false, noteSeen: false,
    unlocked: {}, looted: {}, robbed: {}, waypoint: null, sound: true, seenIntro: false, flatSeed: 1, nv: { arc: null, w: { A: 0, B: 0, C: 0 }, i: 0, f: {}, st: {}, done: false } };
}
let S = newState();
let T = 0;                                // игровое «реальное» время, сек

/* ---------- ассеты ---------- */
const IMG = { walk: [], idle: [], aunt: [] };
function loadAssets(onProg) {
  const jobs = [];
  const add = (key, src, arr) => jobs.push({ key, src, arr });
  ['grandma', 'man', 'woman', 'cat', 'type1', 'type2', 'pigeon', 'gift'].forEach(n => add(n, 'assets/' + n + '.png'));
  add('sber', 'assets/sbebrabank.svg'); add('bossTomato', 'assets/boss_tomato.webp'); add('bossCat', 'assets/boss_cat.webp'); add('bossRooster', 'assets/boss_rooster.webp'); add('granny', 'assets/granny_wheel.webp'); add('punch', 'assets/punch.webp');
  for (let i = 0; i < 100; i++) add('walk', 'assets/hero_walk/' + String(i).padStart(3, '0') + '.webp', IMG.walk);
  for (let i = 0; i < 66; i++) add('idle', 'assets/hero_idle/' + String(i).padStart(3, '0') + '.webp', IMG.idle);
  for (let i = 0; i < 116; i++) add('aunt', 'assets/aunt/' + String(i).padStart(3, '0') + '.webp', IMG.aunt);
  let done = 0;
  return Promise.all(jobs.map((j, idx) => new Promise(res => {
    const im = new Image();
    im.onload = im.onerror = () => { done++; onProg(done / jobs.length); res(); };
    im.src = j.src;
    if (j.arr) j.arr[Number(j.src.match(/(\d+)\.webp/)[1])] = im; else IMG[j.key] = im;
  })));
}
const SPR_H = { man: 98, woman: 98, grandma: 90, cat: 40, pigeon: 36, type1: 104, type2: 104, gift: 30, cop: 98, guard: 104 };
function spr(name, x, y, h, flip, alpha, rot) {
  const im = typeof name === 'string' ? IMG[name] : name; if (!im || !im.width) return;
  const w = im.width * h / im.height;
  ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); if (flip) ctx.scale(-1, 1);
  if (alpha != null) ctx.globalAlpha = alpha;
  ctx.drawImage(im, -w / 2, -h, w, h); ctx.restore();
}
function shadow(x, y, rx, ry) { ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.fill(); }

/* ---------- звук (WebAudio, синтез) ---------- */
let AC = null;
function beep(f = 440, d = 0.08, type = 'square', vol = 0.06, slide = 0) {
  if (!S.sound) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f;
    if (slide) o.frequency.linearRampToValueAtTime(f + slide, AC.currentTime + d);
    g.gain.value = vol; g.gain.linearRampToValueAtTime(0.0001, AC.currentTime + d);
    o.connect(g); g.connect(AC.destination); o.start(); o.stop(AC.currentTime + d);
  } catch (e) { }
}
const sfx = { shot: () => beep(180, .09, 'sawtooth', .07, -120), punch: () => beep(120, .07, 'square', .08, -60), coin: () => { beep(880, .06, 'triangle', .07); setTimeout(() => beep(1320, .09, 'triangle', .07), 60); }, hit: () => beep(90, .12, 'sawtooth', .09), alarm: () => { beep(700, .2, 'square', .05); setTimeout(() => beep(520, .2, 'square', .05), 220); }, ok: () => beep(660, .08, 'triangle', .06) };

/* ---------- ввод ---------- */
const keys = {};
const IN = { btn: 0, jx: 0, jy: 0, joyId: null, joyBase: null, joyKnob: null, aim: null, aimId: null, mouseDown: false, mouse: { x: VW / 2, y: VH / 2 } };
addEventListener('keydown', e => {
  if (e.repeat) return; keys[e.code] = true;
  if (UI.anyOpen()) { if ((e.code === 'KeyQ' || e.code === 'Tab') && !$('wheel').classList.contains('hidden')) { UI.closeTop(); e.preventDefault(); return; } if ((e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyE') && UI.dlgOpen()) UI.dlgNext(); if (e.code === 'Escape') UI.closeTop(); return; }
  if (!G.running) return;
  if (e.code === 'KeyE' || e.code === 'Enter') doAction();
  if (e.code === 'KeyQ' || e.code === 'Tab') { UI.openWheel(); e.preventDefault(); }
  if (['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(e.code)) pickWeapon(['fist', 'pistol', 'smg', 'shotgun'][+e.code.slice(5) - 1]);
  if (e.code === 'KeyM') UI.openMap();
  if (e.code === 'KeyP') UI.openPhone();
  if (e.code === 'Escape') UI.openMenu();
  if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
});
addEventListener('keyup', e => { keys[e.code] = false; });
cv.addEventListener('pointerdown', e => {
  if (UI.anyOpen() || !G.running) { if (UI.dlgOpen()) UI.dlgNext(); return; }
  cv.setPointerCapture(e.pointerId);
  if (e.pointerType === 'mouse') { IN.mouseDown = e.button === 0; IN.mouse = { x: e.clientX, y: e.clientY }; return; }
  if (IN.joyId === null && !P.car && e.clientX < VW * 0.45 && e.clientY > VH * 0.35) { IN.joyId = e.pointerId; IN.joyBase = { x: e.clientX, y: e.clientY }; IN.joyKnob = { x: e.clientX, y: e.clientY }; IN.jx = IN.jy = 0; }
  else if (IN.aimId === null) { IN.aimId = e.pointerId; IN.aim = { x: e.clientX, y: e.clientY }; }
});
cv.addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse') { IN.mouse = { x: e.clientX, y: e.clientY }; return; }
  if (e.pointerId === IN.joyId) {
    const dx = e.clientX - IN.joyBase.x, dy = e.clientY - IN.joyBase.y, m = Math.hypot(dx, dy), R = 56, k = m > R ? R / m : 1;
    IN.joyKnob = { x: IN.joyBase.x + dx * k, y: IN.joyBase.y + dy * k };
    IN.jx = dx * k / R; IN.jy = dy * k / R;
  } else if (e.pointerId === IN.aimId) IN.aim = { x: e.clientX, y: e.clientY };
});
function pend(e) {
  if (e.pointerType === 'mouse') { IN.mouseDown = false; return; }
  if (e.pointerId === IN.joyId) { IN.joyId = null; IN.jx = IN.jy = 0; IN.joyBase = null; }
  if (e.pointerId === IN.aimId) { IN.aimId = null; IN.aim = null; }
}
cv.addEventListener('pointerup', pend); cv.addEventListener('pointercancel', pend);
cv.addEventListener('contextmenu', e => e.preventDefault());
function moveVec() {
  let x = IN.jx, y = IN.jy;
  if (keys.KeyA || keys.ArrowLeft) x -= 1; if (keys.KeyD || keys.ArrowRight) x += 1;
  if (keys.KeyW || keys.ArrowUp) y -= 1; if (keys.KeyS || keys.ArrowDown) y += 1;
  const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } return { x, y, m: Math.min(1, m) };
}

/* ---------- игра: глобальные объекты ---------- */
const G = { running: false, scene: null, cam: { x: 3000, y: 2000 }, zoom: 1, toastT: 0, lastSave: 0, drops: [], bullets: [], peds: [], cars: [], fx: [], spawnT: 0 };
const P = { x: 0, y: 0, face: 1, vx: 0, vy: 0, car: null, idleT: 0, fireT: 0, shotT: 0, moving: false, hitT: 0, jT: 0 };
let SC = null;     // текущий интерьер (null — улица)

function toast(msg, t = 2.2) { const el = $('toast'); el.textContent = msg; el.classList.add('on'); G.toastT = t; }
function say(lines, done) { UI.say(lines, done); }

/* ---------- столкновения ---------- */
function pushOutRect(o, rx, ry, rw, rh, rad) {
  const cx = clamp(o.x, rx, rx + rw), cy = clamp(o.y, ry, ry + rh);
  let dx = o.x - cx, dy = o.y - cy, d = Math.hypot(dx, dy);
  if (d < rad) {
    if (d < 0.001) { // центр внутри прямоугольника
      const l = o.x - rx, r = rx + rw - o.x, t = o.y - ry, b = ry + rh - o.y, m = Math.min(l, r, t, b);
      if (m === l) o.x = rx - rad; else if (m === r) o.x = rx + rw + rad; else if (m === t) o.y = ry - rad; else o.y = ry + rh + rad;
    } else { o.x = cx + dx / d * rad; o.y = cy + dy / d * rad; }
    return true;
  }
  return false;
}
function collideWorld(o, rad) {
  let hit = false;
  if (coastPush(o, 14)) hit = true;   // берег: в воду не зайти
  for (const b of BUILDINGS) {
    if (o.x < b.x - 80 || o.x > b.x + b.w + 80 || o.y < b.y - 80 || o.y > b.y + b.h + 80) continue;
    if (pushOutRect(o, b.x, b.y, b.w, b.h, rad)) hit = true;
  }
  return hit;
}
function collideInterior(o, rad) {
  let hit = false;
  o.x = clamp(o.x, rad + 6, SC.w - rad - 6); o.y = clamp(o.y, rad + SC.top, SC.h - rad - 6);
  for (const s of SC.solids) if (pushOutRect(o, s.x, s.y, s.w, s.h, rad)) hit = true;
  return hit;
}

/* ---------- машины ---------- */
const CAR_SPEC = [
  { max: 354, acc: 416, len: 84, wid: 42, turn: 2.8 }, { max: 490, acc: 480, len: 90, wid: 44, turn: 2.6 }, { max: 326, acc: 352, len: 82, wid: 42, turn: 2.8 },
  { max: 367, acc: 400, len: 84, wid: 42, turn: 2.8 }, { max: 340, acc: 384, len: 82, wid: 42, turn: 2.8 }, { max: 435, acc: 416, len: 98, wid: 50, turn: 2.3 }, { max: 299, acc: 304, len: 118, wid: 52, turn: 2.0 },
  { max: 250, acc: 330, len: 116, wid: 64, turn: 2.0, hp: 400, armor: 0.25, ram: 3, name: 'Бабушкомобиль' },   // броневик с шипами на бабках
];
const DIRA = [0, Math.PI / 2, Math.PI, -Math.PI / 2], DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
function mkCar(p) { const sp = CAR_SPEC[p.type]; return Object.assign({ speed: 0, hp: sp.hp || 100, ai: null, driver: null, sp, fire: 0 }, p); }
function initCars() {
  G.cars = CARS_PARKED.map(c => mkCar({ ...c }));
  const f = SPECIAL.home.front; let ry = HY[0]; for (const y of HY) if (Math.abs(y - f.y) < Math.abs(ry - f.y)) ry = y;   // Бабушкомобиль — рядом с домом
  if (S.chaos) G.cars.push(mkCar({ x: f.x + 190, y: ry + 45, ang: 0, col: '#6b7077', type: 7, name: 'Бабушкомобиль' }));
}
function carCircles(c) { const f = c.sp.len / 2 - c.sp.wid / 2, ca = Math.cos(c.ang), sa = Math.sin(c.ang); return [{ x: c.x + ca * f, y: c.y + sa * f }, { x: c.x, y: c.y }, { x: c.x - ca * f, y: c.y - sa * f }]; }
function carRect(c) { return { x: c.x, y: c.y, a: c.ang, hl: c.sp.len / 2, hw: c.sp.wid / 2 }; }
function nearestCar(x, y, max) { let b = null, bd = max; for (const c of G.cars) { if (c.dead) continue; const d = dist(c.x, c.y, x, y); if (d < bd) { bd = d; b = c; } } return b; }
function spawnTraffic() {
  const n = G.cars.filter(c => c.ai).length; if (n >= 14) return;
  for (let tries = 0; tries < 8; tries++) {
    const horiz = Math.random() < 0.5; let x, y, dir;
    if (horiz) { const k = rint(0, 4); dir = Math.random() < 0.5 ? 0 : 2; y = HY[k] + (dir === 0 ? HLANE[k] : -HLANE[k]); x = P.x + rnd(-1500, 1500); if (landSDF(x, y) < 170) continue; var ai = { axis: 'h', road: k, dir, cool: 0 }; }
    else { const k = rint(0, 5); dir = Math.random() < 0.5 ? 1 : 3; x = VX[k] + (dir === 1 ? -VLANE[k] : VLANE[k]); y = P.y + rnd(-1200, 1200); if (landSDF(x, y) < 170) continue; var ai = { axis: 'v', road: k, dir, cool: 0 }; }
    if (dist(x, y, P.x, P.y) < 800) continue;
    if (G.cars.some(c => dist(c.x, c.y, x, y) < 120)) continue;
    const t = rint(0, 6); G.cars.push(mkCar({ x, y, ang: DIRA[dir], type: t, name: ['Жигуль', 'Иномарка', 'Москвичок', 'Пятёрка', 'Копейка', 'Крузак', 'Маршрутка'][t], col: pick(['#c4122f', '#2d6cdf', '#e8e8e8', '#222', '#e0a43a', '#2ea84b', '#8a4fd8', '#f26b21']), ai, driver: pick(['man', 'woman']), speed: 200 }));
    return;
  }
}
function updTraffic(c, dt) {
  const a = c.ai, d = a.dir; a.cool -= dt;
  // впереди препятствие?
  let blocked = false; const fx = c.x + DX[d] * 120, fy = c.y + DY[d] * 120;
  for (const o of G.cars) { if (o === c || o.dead) continue; if (Math.abs(o.x - fx) < 70 && Math.abs(o.y - fy) < 70 && (Math.abs(o.x - c.x) + Math.abs(o.y - c.y)) > 4) { blocked = true; break; } }
  if (!blocked) for (const p of G.peds) { if (!p.alive || p.kind === 'pigeon') continue; if (Math.abs(p.x - fx) < 60 && Math.abs(p.y - fy) < 60) { blocked = true; break; } }
  if (!blocked && !P.car && Math.abs(P.x - fx) < 60 && Math.abs(P.y - fy) < 60) blocked = true;
  if (c.panic > 0) { c.panic -= dt; }
  const tgt = blocked ? 0 : (c.panic > 0 ? 300 : 180);
  c.speed += clamp(tgt - c.speed, -600 * dt, 170 * dt);
  c.x += DX[d] * c.speed * dt; c.y += DY[d] * c.speed * dt;
  // поддержка полосы
  if (a.axis === 'h') { const ty = HY[a.road] + (d === 0 ? HLANE[a.road] : -HLANE[a.road]); c.y += (ty - c.y) * Math.min(1, dt * 5); }
  else { const tx = VX[a.road] + (d === 1 ? -VLANE[a.road] : VLANE[a.road]); c.x += (tx - c.x) * Math.min(1, dt * 5); }
  c.ang += angDiff(c.ang, DIRA[d]) * Math.min(1, dt * 6);
  // перекрёстки
  if (a.cool <= 0) {
    const arr = a.axis === 'h' ? VX : HY;
    for (let i = 0; i < arr.length; i++) {
      const p = a.axis === 'h' ? c.x : c.y, v = arr[i], dirSign = (d === 0 || d === 1) ? 1 : -1;
      if (Math.abs(p - v) < 8 + c.speed * dt && ((p - v) * dirSign >= -4)) {
        const r = Math.random(); let nd = d;
        if (r < 0.28) nd = (d + 1) % 4; else if (r < 0.56) nd = (d + 3) % 4;
        if (nd !== d) { a.axis = a.axis === 'h' ? 'v' : 'h'; a.road = i; a.dir = nd; }
        a.cool = 1.2; break;
      }
    }
  }
  if (a.turnT === undefined || a.turnT < T - 2) { if (landSDF(c.x + DX[a.dir] * 110, c.y + DY[a.dir] * 110) < 95) { a.dir = (a.dir + 2) % 4; a.turnT = T; } }   // дорога кончилась у берега — разворот
  coastPush(c, 40);
}
const CI = { l: 0, r: 0, gas: 0, brk: 0, hb: 0, nit: 0 };   // экранные кнопки машины
(function () { const map = { cL: 'l', cR: 'r', cGas: 'gas', cBrk: 'brk', cHb: 'hb', cNit: 'nit' }, els = [];
  for (const id in map) { const el = document.getElementById(id); if (el) els.push([el, map[id]]); }
  const PAD = 14;
  function scan(e) {            // все касания → кнопки (мультитач, палец может скользить между кнопками)
    if (!document.body.classList.contains('incar')) return;
    const on = {}; for (const t of e.touches) for (const [el, k] of els) { const r = el.getBoundingClientRect(); if (t.clientX > r.left - PAD && t.clientX < r.right + PAD && t.clientY > r.top - PAD && t.clientY < r.bottom + PAD) on[k] = 1; }
    for (const [el, k] of els) { CI[k] = on[k] ? 1 : 0; el.classList.toggle('on', !!on[k]); }
  }
  ['touchstart', 'touchmove', 'touchend', 'touchcancel'].forEach(t => document.addEventListener(t, e => {
    scan(e); if (e.target.closest && e.target.closest('#carpad') && e.cancelable) e.preventDefault();
  }, { passive: false, capture: true }));
  for (const [el] of els) { el.addEventListener('pointerdown', e => e.stopPropagation()); el.addEventListener('contextmenu', e => e.preventDefault()); }
  window.addEventListener('blur', () => { for (const [el, k] of els) { CI[k] = 0; el.classList.remove('on'); } });
  // кнопка удара
  const bp = document.getElementById('bPunch'); if (bp) {
    const set = v => { IN.btn = v; bp.classList.toggle('on', !!v); };
    bp.addEventListener('pointerdown', e => { set(1); e.preventDefault(); e.stopPropagation(); try { bp.setPointerCapture(e.pointerId); } catch (_) { } });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => bp.addEventListener(t, () => set(0)));
    bp.addEventListener('contextmenu', e => e.preventDefault()); }
})();
function updPlayerCar(c, dt) {
  // W/S/A/D или стрелки, Shift — ручник, Пробел — нитро; на телефоне — экранные кнопки
  const K = keys, sp = c.sp;
  const gas = !!(K.KeyW || K.ArrowUp || CI.gas), back = !!(K.KeyS || K.ArrowDown || CI.brk);
  const stIn = ((K.KeyD || K.ArrowRight || CI.r) ? 1 : 0) - ((K.KeyA || K.ArrowLeft || CI.l) ? 1 : 0);
  const hb = !!(K.ShiftLeft || K.ShiftRight || CI.hb), nitWant = !!(K.Space || CI.nit);
  c.str = (c.str || 0) + (stIn - (c.str || 0)) * Math.min(1, dt * 16); c.vl = c.vl || 0; if (c.nit === undefined) c.nit = 1;
  const nitOn = nitWant && c.nit > 0.04 && c.speed > -20;
  c.nit = nitOn ? Math.max(0, c.nit - dt * 0.4) : Math.min(1, c.nit + dt * 0.1); c.nitOn = nitOn; c.brkOn = false;
  const maxv = sp.max * (nitOn ? 1.5 : 1), acc = sp.acc * (nitOn ? 2.4 : 1); let vf = c.speed;
  if (hb) { vf -= Math.sign(vf) * Math.min(Math.abs(vf), 380 * dt); c.brkOn = true; }
  else if (back) { if (vf > 5) { vf -= Math.min(vf, 1000 * dt); c.brkOn = true; } else vf += clamp(-sp.max * 0.45 - vf, -sp.acc * 0.8 * dt, sp.acc * 0.8 * dt); }
  else if (gas || nitOn) { const a = vf < -5 ? acc * 2.2 : acc; vf += clamp(maxv - vf, -a * dt, a * dt); }
  else vf -= Math.sign(vf) * Math.min(Math.abs(vf), 260 * dt);
  const fast = 1 - 0.25 * clamp(Math.abs(vf) / sp.max, 0, 1), yaw = c.str * sp.turn * 1.45 * clamp(vf / 60, -1, 1) * fast * (hb ? 1.6 : 1) * dt;
  c.ang += yaw;
  const cs = Math.cos(yaw), sn = Math.sin(yaw), vf2 = vf * cs + c.vl * sn; let vl = -vf * sn + c.vl * cs;      // мировая скорость сохраняется → занос
  vl *= Math.exp(-(hb ? 1.3 : 6.5) * dt); c.speed = vf2; c.vl = vl;
  const fx = Math.cos(c.ang), fy = Math.sin(c.ang); c.x += (fx * vf2 - fy * vl) * dt; c.y += (fy * vf2 + fx * vl) * dt;
  carFx(c, dt, hb);
}
function carCollide(c, isPlayer) {
  let impact = 0;
  for (const k of carCircles(c)) {
    const o = { x: k.x, y: k.y }, rad = c.sp.wid / 2;
    const bx = o.x, by = o.y;
    if (collideWorld(o, rad) || false) { c.x += o.x - bx; c.y += o.y - by; impact = Math.max(impact, Math.abs(c.speed)); }
  }
  if (impact > 0) { if (impact > 180) { c.hp -= (impact - 140) * 0.07 * (c.sp.armor || 1); if (isPlayer) { sfx.hit(); P.shake = 0.25; } } c.speed *= -0.25; c.vl = (c.vl || 0) * 0.4; }
  // другие машины
  for (const o of G.cars) {
    if (o === c || o.dead) continue; if (Math.abs(o.x - c.x) > 130 || Math.abs(o.y - c.y) > 130) continue;
    if (o.ai && !isPlayer) continue;
    let touched = false;
    for (const a of carCircles(c)) for (const b of carCircles(o)) {
      const d = dist(a.x, a.y, b.x, b.y), md = c.sp.wid / 2 + o.sp.wid / 2;
      if (d < md && d > 0.01) { const push = (md - d) / 2, nx = (a.x - b.x) / d, ny = (a.y - b.y) / d; c.x += nx * push; c.y += ny * push; o.x -= nx * push * 0.6; o.y -= ny * push * 0.6; touched = true; }
    }
    if (touched) { const rel = Math.abs(c.speed); if (rel > 160) { c.hp -= rel * 0.03 * (c.sp.armor || 1); o.hp -= rel * 0.04 * (c.sp.ram || 1); if (isPlayer) { sfx.hit(); } if (o.ai) { o.panic = 3; } } c.speed *= 0.8; if (!o.ai) { o.speed = c.speed * 0.3; o.x += Math.cos(c.ang) * 2; } }
  }
}
function carHitPeds(c, isPlayer) {
  if (Math.abs(c.speed) < 130) return;
  for (const p of G.peds) {
    if (!p.alive || p.kind === 'pigeon') continue; if (Math.abs(p.x - c.x) > 80 || Math.abs(p.y - c.y) > 80) continue;
    // в системе координат машины
    const dx = p.x - c.x, dy = p.y - c.y, ca = Math.cos(-c.ang), sa = Math.sin(-c.ang), lx = dx * ca - dy * sa, ly = dx * sa + dy * ca;
    if (Math.abs(lx) < c.sp.len / 2 + 8 && Math.abs(ly) < c.sp.wid / 2 + 8) { hurtNpc(p, Math.abs(c.speed) * 0.25 * (c.sp.ram || 1) + (c.sp.ram && Math.abs(c.speed) > 30 ? 40 : 0), isPlayer ? 'pc' : 'c', Math.cos(c.ang), Math.sin(c.ang)); if (isPlayer) sfx.hit(); }
  }
}
function explodeCar(c) {
  c.dead = true; sfx.hit(); G.fx.push({ t: 0, x: c.x, y: c.y, k: 'boom' });
  if (P.car === c) { P.car = null; hurtPlayer(55); P.x = c.x + 50; P.y = c.y; }
  for (const p of G.peds) if (p.alive && dist(p.x, p.y, c.x, c.y) < 120) hurtNpc(p, 200, 'p', 0, 0);
  if (dist(P.x, P.y, c.x, c.y) < 110 && !SC) hurtPlayer(30);
}
function enterCar(c) {
  if (c.driver && c.ai) { // угон с водителем
    const d = c.driver; c.driver = null; c.ai = null; c.speed = 0; crime(1.2);
    const ped = mkPed(d, c.x + Math.cos(c.ang + 1.57) * 50, c.y + Math.sin(c.ang + 1.57) * 50); ped.flee = 8; G.peds.push(ped); say([{ w: d, t: d === 'man' ? 'Эй! Это моя тачка!' : 'Помогите! Угоняют!' }]);
  }
  P.car = c; c.ai = null; c.parked = false; P.vx = P.vy = 0; c.doorT = T; c.vl = 0; c.str = 0; toast('🚗 ' + c.name + ' угнан!'); sfx.ok();
}
function exitCar() {
  const c = P.car; if (!c) return;
  for (const s of [1, -1]) { const nx = c.x + Math.cos(c.ang + s * 1.57) * (c.sp.wid / 2 + 26), ny = c.y + Math.sin(c.ang + s * 1.57) * (c.sp.wid / 2 + 26); const t = { x: nx, y: ny }; if (!collideWorld(t, 18) || true) { P.x = nx; P.y = ny; collideWorld(P, 18); break; } }
  c.speed *= 0.2; c.vl = 0; c.str = 0; c.nitOn = false; c.doorT = T; P.car = null;
}

/* ---------- NPC ---------- */
function mkPed(kind, x, y) {
  const hp = { man: 40, woman: 40, cat: 12, pigeon: 5, cop: 70, guard: 80, grandma: 30 }[kind] || 40;
  return { kind, x, y, vx: 0, vy: 0, hp, alive: true, ang: rnd(0, 6.28), timer: rnd(0.5, 3), flee: 0, face: 1, spd: kind === 'cat' ? 55 : kind === 'pigeon' ? 36 : rnd(45, 75), cash: kind === 'man' || kind === 'woman' ? rint(15, 140) : 0, dieT: 0, bubble: '', bubT: 0, shotT: 0, fly: 0 };
}
function spawnPeds() {
  const cnt = G.peds.filter(p => p.alive && !p.cop && !p.guard).length; if (cnt >= 34) return;
  for (let tries = 0; tries < 10; tries++) {
    const a = rnd(0, 6.28), d = rnd(520, 1100); const x = P.x + Math.cos(a) * d, y = P.y + Math.sin(a) * d;
    if (landSDF(x, y) < 100) continue; if (inBuilding(x, y, 24)) continue;
    // предпочитаем тротуары/дворы, не середину дороги
    if (onRoad(x, y, -52)) continue;
    const r = Math.random(); const kind = r < 0.34 ? 'man' : r < 0.68 ? 'woman' : r < 0.80 ? 'grandma' : r < 0.9 ? 'cat' : 'pigeon';
    const np = mkPed(kind, x, y); if (kind === 'grandma') { np.spd = rnd(26, 40); np.cash = rint(5, 60); } G.peds.push(np); return;
  }
}
function updPed(p, dt) {
  if (!p.alive) { p.dieT += dt; return; }
  if (p.go) { const dx = p.go.x - p.x, dy = p.go.y - p.y, d = Math.hypot(dx, dy), sp = p.go.sp || 120;
    if (d < 10 || (p.go.t -= dt) < 0) { const cb = p.go.cb; p.go = null; p.vx = p.vy = 0; p.face = P.x > p.x ? 1 : -1; if (cb) cb(p); }
    else { p.vx = dx / d * sp; p.vy = dy / d * sp; p.face = p.vx > 0 ? 1 : -1; p.x += p.vx * dt; p.y += p.vy * dt; if (landSDF(p.x, p.y) < 20) p.go.t -= dt * 4; }
    return; }
  if (p.static) return;
  p.timer -= dt; p.bubT -= dt; p.shotT -= dt;
  const pdx = P.x - p.x, pdy = P.y - p.y, pd = Math.hypot(pdx, pdy);
  if (p.kind === 'pigeon') {
    if (pd < 170 || p.fly > 0) { if (p.fly <= 0) p.fly = 4; p.fly -= dt; p.vx = -pdx / (pd + 1) * 190; p.vy = -pdy / (pd + 1) * 190; }
    else if (p.timer < 0) { p.timer = rnd(0.6, 2.2); p.ang = rnd(0, 6.28); p.vx = Math.cos(p.ang) * 30 * (Math.random() < 0.5 ? 0 : 1); p.vy = Math.sin(p.ang) * 30 * (p.vx === 0 ? 0 : 1); }
  } else if (p.cop || p.guard) { /* ведёт updHostile */ }
  else if (p.flee > 0) { p.flee -= dt; const m = pd + 1; p.vx = -pdx / m * 170; p.vy = -pdy / m * 170; }
  else {
    if (p.timer < 0) { p.timer = rnd(1, 3.5); p.ang = rnd(0, 6.28); const still = Math.random() < 0.25; p.vx = still ? 0 : Math.cos(p.ang) * p.spd; p.vy = still ? 0 : Math.sin(p.ang) * p.spd; if (Math.random() < 0.06 && pd < 600 && (p.kind === 'man' || p.kind === 'woman' || p.kind === 'grandma')) { p.bubble = pick(p.kind === 'grandma' ? GRANNY_LINES : PED_LINES); p.bubT = 2.2; } }
  }
  if (p.vx) p.face = p.vx > 0 ? 1 : -1;
  const ox = p.x, oy = p.y; p.x += p.vx * dt; p.y += p.vy * dt;
  if (p.kind !== 'pigeon' || p.fly <= 0) { if (collideWorld(p, 14)) p.timer = 0; }
  if (SC === null && dist(p.x, p.y, P.x, P.y) > 1900) p.far = true;
}
function hurtNpc(p, dmg, by, dx, dy) {
  if (!p.alive || p.invul) return; p.hp -= dmg; p.shotT = 0.15; sfx.hit();
  for (const o of G.peds) if (o.alive && !o.cop && !o.guard && o.kind !== 'pigeon' && dist(o.x, o.y, p.x, p.y) < 380) o.flee = 6;
  if (p.kind === 'cat' || p.kind === 'pigeon') p.flee = 4;
  if (p.hp <= 0) {
    p.alive = false; p.dieT = 0; p.vx = p.vy = 0;
    const byP = by === 'p' || by === 'pc';
    if (byP) { if (p.cop) crime(1); else if (p.guard) crime(0.5); else if (p.kind === 'man' || p.kind === 'woman' || p.kind === 'grandma') crime(0.8); }
    const gold = p.cop ? rint(60, 200) : p.cash, hasKey = (p.kind === 'man' || p.kind === 'woman') && Math.random() < 0.18;
    if (by === 'pc') { if (gold) { S.cash += gold; toast('+' + gold + ' ₽'); sfx.coin(); } if (hasKey) { S.keys++; toast('Ключи! (' + S.keys + ')'); } UI.hud(); }
    else { if (gold) G.drops.push({ x: p.x + rnd(-8, 8), y: p.y + 4, amt: gold, t: 0 }); if (hasKey) G.drops.push({ x: p.x + 14, y: p.y + 6, key: true, t: 0 }); }
    if (p.onDie) p.onDie(p);
  } else if ((by === 'p' || by === 'pc') && !p.cop && !p.guard && p.kind !== 'cat' && p.kind !== 'pigeon') { if (Math.random() < 0.5) crime(0.3); }
}
function hurtPlayer(d) {
  if (P.hitT > 0 && d < 20) return;
  S.hp -= d; P.hitT = 0.25; sfx.hit(); P.shake = 0.15;
  if (S.hp <= 0) die();
}
function crime(n) { S.wanted = Math.min(5, S.wanted + n); G.lastCrime = T; if (S.wanted >= 1 && !G.alarmed) { sfx.alarm(); G.alarmed = true; } }

/* ---------- полиция и охрана ---------- */
function spawnCops() {
  const st = Math.floor(S.wanted + 0.001); if (st < 1) return; const cap = [0, 1, 2, 3, 5, 7][st]; const have = G.peds.filter(p => p.cop && p.alive).length; if (have >= cap || T - (G.copT || -99) < 4 || T - (G.lastCrime || 0) > 30) return; G.copT = T;
  for (let i = 0; i < 8; i++) {
    if (G.copAng === undefined || T - (G.lastCrime || 0) > 30 || !G.peds.some(q => q.cop && q.alive)) G.copAng = rnd(0, 6.28);   // полиция приезжает с одной стороны
    const a = G.copAng + rnd(-0.5, 0.5), d = rnd(650, 900), x = P.x + Math.cos(a) * d, y = P.y + Math.sin(a) * d;
    if (landSDF(x, y) < 100 || inBuilding(x, y, 30)) continue;
    const c = mkPed('cop', x, y); c.cop = true; c.spd = 175; c.fireT = rnd(0.5, 1.5); G.peds.push(c); return;
  }
}
function updHostile(p, dt) {
  if (!p.alive) return;
  const dx = P.x - p.x, dy = P.y - p.y, d = Math.hypot(dx, dy) + 0.01;
  if (p.guard && S.guardActive === false) { p.guard = false; p.timer = 0; return; }
  const spd = p.cop ? 175 : 205;
  let mx = dx / d, my = dy / d;
  if (p.guard) { if (p.stuck > 0.35) { const t = p.side || (p.side = Math.random() < 0.5 ? 1 : -1); const nx = -my * t, ny = mx * t; mx = nx; my = ny; } }
  if (p.cop) {
    if (d < 230 && d > 60) { mx *= 0.25; my *= 0.25; }                                            // держат дистанцию и стреляют
    for (const q of G.peds) if (q !== p && q.cop && q.alive) { const ex = p.x - q.x, ey = p.y - q.y, ed = Math.hypot(ex, ey) + 0.01; if (ed < 90) { mx += ex / ed * (90 - ed) / 60; my += ey / ed * (90 - ey * 0 - ed) / 60; } }   // не слипаются
    if (p.stuck > 0.4) { const t = p.side || (p.side = Math.random() < 0.5 ? 1 : -1); const nx = -my * t, ny = mx * t; mx = nx; my = ny; }   // обходят здания
    const ml = Math.hypot(mx, my) || 1; if (ml > 1) { mx /= ml; my /= ml; }
  }
  if (d > 40) { p.vx = mx * spd; p.vy = my * spd; } else { p.vx = p.vy = 0; }
  p.face = dx > 0 ? 1 : -1;
  if (p.cop) {
    p.fireT -= dt;
    if (d < 420 && d > 90 && p.fireT <= 0) { p.fireT = rnd(0.9, 1.5); const a = Math.atan2(dy, dx) + rnd(-0.12, 0.12); G.bullets.push({ x: p.x, y: p.y - 30, vx: Math.cos(a) * 700, vy: Math.sin(a) * 700, dmg: 7, life: 0.8, own: 'c' }); sfx.shot(); }
    if (d < 38 && !P.car) { p.arrest = (p.arrest || 0) + dt; if (p.arrest > 2) busted(); } else p.arrest = 0;
  }
  if (p.guard) { if (d < 38) hurtPlayer(10 * dt + 0.01); if (d > 1250) { S.guardActive = false; p.far = true; toast('Охранник отстал'); } }
  const lim = p.cop ? 1000 : 1300;
  const ox = p.x, oy = p.y; p.x += p.vx * dt; p.y += p.vy * dt; collideWorld(p, 14);
  if (p.cop || p.guard) { if (Math.hypot(p.x - ox, p.y - oy) < Math.hypot(p.vx, p.vy) * dt * 0.4 && d > 80) p.stuck = (p.stuck || 0) + dt; else { p.stuck = Math.max(0, (p.stuck || 0) - dt * 2); if (p.stuck === 0) p.side = 0; } }
  if (d > lim && p.cop) p.far = true;
}
function busted() {
  const lose = Math.floor(S.cash * 0.3); S.cash -= lose; S.wanted = 0; G.peds = G.peds.filter(p => !p.cop);
  if (P.car) exitCar(); S.hasBox = S.hasBox && false;
  if (S.q === 'run_home') S.q = 'steal';
  const h = SPECIAL.home; teleportOutside(h.front.x, h.front.y);
  UI.big('🚓 Арестован!', 'Тебя задержали и отпустили у дома.\nШтраф: ' + lose + ' ₽ (из наличных).' + (S.q === 'steal' ? '\nКоробка конфискована.' : ''));
}
function die() {
  if (S.chaos) { S.hp = 100; S.cash = Math.floor(S.cash / 2); S.wanted = 0; G.peds = G.peds.filter(p => !p.cop); P.bird = null; if (P.car) { P.car.speed = 0; P.car = null; } G.bullets = []; toast('💀 Ты погиб, но в хаосе это не конец. −половина денег.'); return; }
  if (G.dead) return; G.dead = true;
  const burn = S.cash; S.cash = 0; S.hp = 100; S.wanted = 0; G.peds = G.peds.filter(p => !p.cop && !p.guard); S.guardActive = false;
  P.bird = null; if (P.car) { P.car.speed = 0; P.car = null; }
  S.hasBox = false; if (S.q === 'run_home' || S.q === 'open_box') { if (S.q === 'run_home') S.q = 'steal'; }
  const h = SPECIAL.home; SC = null; G.scene = null; teleportOutside(h.front.x, h.front.y);
  UI.big('💀 ТЫ ПОГИБ', 'Деньги в руках сгорели: −' + burn + ' ₽.\nНа счёте в СБЕБРАБАНКЕ осталось: ' + S.bank + ' ₽.\n(Клади деньги на счёт, пока жив!)', () => { G.dead = false; });
  saveGame();
}
function teleportOutside(x, y) { SC = null; P.x = x; P.y = y; P.car = null; P.bird = null; G.bullets = []; G.drops = G.drops.filter(d => !d.inside); G.cam.x = x; G.cam.y = y; }

/* ---------- оружие и стрельба ---------- */
function weaponList() { return ['fist', 'pistol', 'smg', 'shotgun'].filter(w => S.weapons[w]); }
function pickWeapon(w) { if (!S.weapons[w]) { toast('У тебя нет такого оружия'); return false; } S.cur = w; toast(w === 'fist' ? '👊 Кулаки' : GUNS[w].n + ' в руках'); sfx.ok(); UI.hud(); return true; }
function cycleWeapon() { const l = weaponList(); S.cur = l[(l.indexOf(S.cur) + 1) % l.length]; toast(S.cur === 'fist' ? '👊 Кулаки' : GUNS[S.cur].n); sfx.ok(); UI.hud(); }
function aimWorld() {
  const sp = IN.aim || (IN.mouseDown || Object.keys(IN).length && IN.mouse ? IN.mouse : null); if (!sp) return null;
  const z = G.zoom; return { x: (sp.x - VW / 2) / z + G.cam.x, y: (sp.y - VH / 2) / z + G.cam.y };
}
function firing() { return !!IN.aim || IN.mouseDown || (IN.btn && S.cur === 'fist' && !P.car) || (keys.Space && !P.car); }
function punchHit() {
  sfx.punch(); const f = P.face >= 0 ? 1 : -1;
  if (S.chaos && CHAOS.boss && dist(P.x + f * 40, P.y, CHAOS.boss.x, CHAOS.boss.y) < 110) bossHurt(30);
  for (const p of (SC ? SC.npcs : G.peds)) { if (!p.alive) continue; const dx = (p.x - P.x) * f, dy = p.y - P.y; if (dx > -14 && dx < 78 && Math.abs(dy) < 44) { hurtNpc(p, 14, 'p', f, 0); if (!p.alive && SC) SCnpcDied(p); } }
}
function tryShoot(dt) {
  P.fireT -= dt; P.punchT = Math.max(0, (P.punchT || 0) - dt); if (P.hit2 > 0 && (P.hit2 -= dt) <= 0 && S.cur === 'fist' && !P.car) punchHit(); if (!firing() || P.fireT > 0) return;
  if (S.cur === 'fist') { // кулак: без прицела, бьёт в ту сторону, куда смотрит герой (куда шёл)
    if (P.car) return; P.fireT = 0.7; P.punchT = 1.3; P.hit2 = 0.55; punchHit(); return;
  }
  let aw = IN.aim || IN.mouseDown ? aimWorld() : null;
  if (!aw) { // клавиша Space — стрелять в сторону взгляда / мыши
    const m = aimWorld(); aw = m || { x: P.x + P.face * 100, y: P.y - 30 };
  }
  if (IN.btn && !IN.aim && !IN.mouseDown) { let best = 90, tp = null; for (const p of (SC ? SC.npcs : G.peds)) { if (!p.alive) continue; const d = dist(p.x, p.y - 30, P.x, P.y - 32); if (d < best) { best = d; tp = p; } } aw = tp ? { x: tp.x, y: tp.y - 30 } : { x: P.x + P.face * 100, y: P.y - 32 }; }
  const ox = P.car ? P.car.x : P.x, oy = (P.car ? P.car.y : P.y - 32);
  const ang = Math.atan2(aw.y - oy, aw.x - ox); P.face = Math.cos(ang) >= 0 ? 1 : -1; P.shotT = 0.6;
  if (S.cur === 'fist') {
    if (P.car) return; P.fireT = 0.38; sfx.punch(); G.fx.push({ t: 0, x: P.x + Math.cos(ang) * 38, y: P.y - 34 + Math.sin(ang) * 38, k: 'punch' });
    for (const p of (SC ? SC.npcs : G.peds)) { if (!p.alive) continue; const d = dist(p.x, p.y - 30, P.x + Math.cos(ang) * 30, P.y - 32 + Math.sin(ang) * 30); if (d < 46) { hurtNpc(p, 14, 'p', Math.cos(ang), Math.sin(ang)); if (!p.alive && SC) SCnpcDied(p); } }
    return;
  }
  const g = GUNS[S.cur]; if (S.ammo[S.cur] <= 0) { toast('Нет патронов! Купи в оружейном'); P.fireT = 0.4; return; }
  S.ammo[S.cur]--; P.fireT = g.cd; sfx.shot(); UI.hud();
  for (let i = 0; i < g.pellets; i++) { const a = ang + rnd(-g.spread, g.spread); G.bullets.push({ x: ox + Math.cos(a) * 26, y: oy + Math.sin(a) * 26, vx: Math.cos(a) * g.spd, vy: Math.sin(a) * g.spd, dmg: g.dmg, life: g.range / g.spd, own: 'p' }); }
  G.fx.push({ t: 0, x: ox + Math.cos(ang) * 30, y: oy + Math.sin(ang) * 30, k: 'flash' });
  if (S.wanted < 1 && !SC) { for (const p of G.peds) if (p.alive && p.cop) { } }
}
function updBullets(dt) {
  for (let i = G.bullets.length - 1; i >= 0; i--) {
    const b = G.bullets[i]; b.life -= dt; if (b.life <= 0) { G.bullets.splice(i, 1); continue; }
    const steps = 3; let dead = false;
    for (let s = 0; s < steps && !dead; s++) {
      b.x += b.vx * dt / steps; b.y += b.vy * dt / steps;
      if (SC) {
        if (b.x < 0 || b.y < SC.top || b.x > SC.w || b.y > SC.h) { dead = true; break; }
        for (const f of SC.solids) if (f.block !== false && b.x > f.x && b.x < f.x + f.w && b.y > f.y && b.y < f.y + f.h && f.h > 30) { dead = true; break; }
        if (dead) break;
        for (const n of SC.npcs) { if (!n.alive || b.own !== 'p') continue; if (dist(b.x, b.y, n.x, n.y - 30) < 24) { hurtNpc(n, b.dmg, 'p', b.vx, b.vy); if (!n.alive) SCnpcDied(n); dead = true; break; } }
      } else {
        for (const bd of BUILDINGS) { if (b.x > bd.x && b.x < bd.x + bd.w && b.y > bd.y - 20 && b.y < bd.y + bd.h) { dead = true; break; } }
        if (dead) break;
        if (b.own === 'p') for (const p of G.peds) { if (!p.alive) continue; if (dist(b.x, b.y, p.x, p.y - (p.kind === 'cat' || p.kind === 'pigeon' ? 14 : 30)) < (p.kind === 'cat' ? 20 : 24)) { hurtNpc(p, b.dmg, 'p', b.vx, b.vy); dead = true; break; } }
        if (dead) break;
        for (const c of G.cars) { if (c.dead || c === P.car) continue; if (dist(b.x, b.y, c.x, c.y) < c.sp.len / 2 && b.own === 'p') { c.hp -= b.dmg * 0.5; if (c.ai) c.panic = 4; dead = true; if (c.hp <= 0) explodeCar(c); break; } }
      }
      if (!dead && b.own === 'c') { const ty = P.car ? P.car.y : P.y - 30; if (dist(b.x, b.y, P.car ? P.car.x : P.x, ty) < 26) { hurtPlayer(b.dmg); dead = true; } }
    }
    if (dead) G.bullets.splice(i, 1);
  }
}

/* ---------- подбор ---------- */
function updDrops(dt) {
  for (let i = G.drops.length - 1; i >= 0; i--) {
    const d = G.drops[i]; d.t += dt; if (!!d.inside !== !!SC) continue;
    const px = P.car ? P.car.x : P.x, py = P.car ? P.car.y : P.y;
    if (d.t > 0.3 && dist(d.x, d.y, px, py) < (P.car ? 85 : 42)) {
      if (d.key) { S.keys++; toast('🔑 Ты нашёл ключи! (' + S.keys + ')'); } else { S.cash += d.amt; toast('+' + d.amt + ' ₽'); }
      sfx.coin(); G.drops.splice(i, 1); UI.hud();
    }
  }
}

/* ---------- время ---------- */
function advanceTime(dtReal) {
  S.tmin += dtReal / 0.6;
  if (S.tmin >= 1440) { S.tmin -= 1440; S.day++; G.alarmed = false; }
}
function skipToMorning() { S.day++; S.tmin = (S.q === 'meet' ? 13 * 60 : 8 * 60); S.hp = 100; UI.hud(); }
function clockStr() { const m = Math.floor(S.tmin), h = Math.floor(m / 60), mm = m % 60; return 'День ' + S.day + ' · ' + String(h).padStart(2, '0') + ':' + String(mm).padStart(2, '0'); }

function robPed(p) {
  const armed = S.cur !== 'fist'; p.robbed = true;
  if (!armed && Math.random() < 0.35) { toast('Прохожий вырвался и убежал!'); p.flee = 8; crime(0.2); sfx.hit(); return; }
  const amt = Math.max(5, Math.round((p.cash || rint(10, 50)) * (armed ? 1.6 : 0.7))); S.cash += amt; p.cash = 0; p.flee = 10;
  p.bubble = armed ? 'Только не стреляй!' : 'Ай! На, бери!'; p.bubT = 2.5; crime(armed ? 0.6 : 0.3); sfx.coin();
  if (Math.random() < 0.12) { S.keys++; toast('💵 +' + amt + ' ₽ и 🔑 ключи!'); } else toast('💵 +' + amt + ' ₽ с прохожего'); UI.hud();
}

/* ---------- действие (кнопка E) ---------- */
function getInteract() {
  if (UI.anyOpen()) return null;
  if (SC) return interiorInteract();
  if (P.car) return { label: 'Выйти', fn: exitCar };
  if (P.bird) return { label: 'Слезть с голубя', fn: dismountBird };
  // двери, машины, бабушки, и т.д.
  let best = null, bd = 1e9;
  const consider = (d, o) => { if (d < bd) { bd = d; best = o; } };
  for (const b of BUILDINGS) {
    const d = Math.min(dist(P.x, P.y, b.front.x, b.front.y), dist(P.x, P.y, b.door.x + b.door.w / 2, b.door.y + b.door.h / 2) - 10); if (d < 70) consider(d - 20, doorInteract(b));
  }
  const car = nearestCar(P.x, P.y, 64); if (car) consider(dist(P.x, P.y, car.x, car.y) - 30, { label: 'Сесть в ' + car.name, fn: () => enterCar(car) });
  for (const bn of BENCHES) { if (!bn.granny) continue; const d = dist(P.x, P.y, bn.x, bn.y); if (d < 90) consider(d - 20, { label: 'Бабушка', fn: () => { say([{ w: 'grandma', t: pick(GRANNY_LINES) }]); } }); }
  for (const p of G.peds) {
    if (!p.alive) continue; const d = dist(P.x, P.y, p.x, p.y);
    if (p.kind === 'pigeon') { if (d < 80) consider(d - 10, { label: 'Сесть на голубя 🕊', fn: () => tryRidePigeon(p) }); continue; }
    if (p.kind === 'grandma' && !p.special && !p.cine && !p.scene && d < 80) consider(d - 18, { label: 'Поговорить с бабушкой', fn: () => { say([{ w: 'grandma', t: pick(GRANNY_LINES) }]); } });
    if (p.kind === 'cat' && d < 70) consider(d - 15, { label: 'Погладить кота', fn: () => { toast('Мяу! 🐱'); p.bubble = 'Мяу'; p.bubT = 1.5; } });
    if ((p.kind === 'man' || p.kind === 'woman') && !p.robbed && !p.special && !p.cop && !p.guard && d < 75) consider(d - 22, { label: S.cur === 'fist' ? 'Отобрать наличку 💵' : 'Ограбить прохожего 🔫', fn: () => robPed(p) });
    if (p.special && d < 110) consider(d - 30, { label: p.special.label, fn: p.special.fn });
  }
  if (S.hasGift && !S.giftOpened && S.q === 'return') consider(500, { label: 'Открыть подарок', fn: openGift });
  return best;
}
function tryRidePigeon(p) {
  { P.bird = { t: 40 }; p.far = true; p.alive = false; p.dieT = 99; toast('🕊 Получилось! Ты летишь на голубе (40 с). E — слезть'); sfx.ok(); }
}
function dismountBird() {
  const b = P.bird; if (!b) return; P.bird = null;
  const ok = (x, y) => landSDF(x, y) > 40 && !inBuilding(x, y, 18);
  if (!ok(P.x, P.y)) for (let r = 30; r < 1200; r += 30) { let f = false; for (let a = 0; a < 6.28; a += 0.4) { const x = P.x + Math.cos(a) * r, y = P.y + Math.sin(a) * r; if (ok(x, y)) { P.x = x; P.y = y; f = true; break; } } if (f) break; }
  toast('Ты приземлился'); sfx.ok();
}
function doAction() { const it = getInteract(); if (it && it.fn) it.fn(); }

/* ---------- обновление ---------- */
function update(dt) {
  T += dt; G.toastT -= dt; if (G.toastT < 0) $('toast').classList.remove('on');
  P.hitT -= dt; P.shotT -= dt; if (P.shake > 0) P.shake -= dt;
  advanceTime(dt);
  if (S.chaos) chaosUpdate(dt);
  if (typeof paradeUpdate === 'function') paradeUpdate(dt);
  if (typeof grenUpdate === 'function') grenUpdate(dt);
  if (typeof sceneUpdate === 'function') sceneUpdate(dt);
  if (typeof zooUpdate === 'function') zooUpdate(dt);
  if (S.q === 'meet') meetCheck();
  const mv = moveVec();
  if (SC) updateInterior(dt, mv); else updateOutdoor(dt, mv);
  tryShoot(dt);
  updBullets(dt); updDrops(dt);
  for (let i = G.fx.length - 1; i >= 0; i--) { G.fx[i].t += dt; if (G.fx[i].t > 0.5) G.fx.splice(i, 1); }
  if (S.wanted > 0) { const hidden = !!SC || (P.car && !G.peds.some(p => p.cop && p.alive && dist(p.x, p.y, P.x, P.y) < 350)); const seen = G.peds.some(p => p.cop && p.alive && dist(p.x, p.y, P.x, P.y) < 420);
    if ((hidden && T - (G.lastCrime || 0) > 4) || (!seen && T - (G.lastCrime || 0) > 10)) { S.wanted = Math.max(0, S.wanted - dt / (SC ? 3 : 6)); if (S.wanted === 0) { G.peds = G.peds.filter(p => !p.cop); G.alarmed = false; toast('Розыск снят'); } } }
  { const pb = document.getElementById('bPunch'); if (pb) pb.classList.toggle('hidden', !(S.cur === 'fist' && !P.car)); }
  UI.tick(dt);
  if (T - G.lastSave > 8) { G.lastSave = T; saveGame(); }
}
function updateOutdoor(dt, mv) {
  if (!P.car && landSDF(P.x, P.y) < -80) { const h = SPECIAL.home; P.x = h.front.x; P.y = h.front.y; G.cam.x = P.x; G.cam.y = P.y; }   // старое сохранение: позиция в воде
  const inc = !!P.car; if (G._incar !== inc) { G._incar = inc; document.body.classList.toggle('incar', inc); if (!inc) for (const k in CI) CI[k] = 0; }
  // игрок
  if (P.car) {
    const c = P.car; updPlayerCar(c, dt); carCollide(c, true); carHitPeds(c, true);
    P.x = c.x; P.y = c.y; if (c.hp <= 0) explodeCar(c);
    P.moving = Math.abs(c.speed) > 10; P.idleT = 0;
  } else {
    const spd = (P.bird ? 330 : 215) * (P.mul || 1) * (mv.m > 0 ? 1 : 0);
    P.vx = mv.x * spd; P.vy = mv.y * spd; P.x += P.vx * dt; P.y += P.vy * dt;
    if (P.bird) { P.x = clamp(P.x, 40, WORLD.w - 40); P.y = clamp(P.y, 40, WORLD.h - 40); P.bird.t -= dt; if (P.bird.t <= 0) dismountBird(); } else collideWorld(P, 16);
    P.moving = mv.m > 0.1; if (P.moving) { P.idleT = 0; if (P.shotT <= 0) P.face = P.vx >= 0 ? 1 : -1; } else P.idleT += dt;
  }
  // сущности
  G.spawnT -= dt;
  if (G.spawnT <= 0) { G.spawnT = 0.5; spawnPeds(); spawnTraffic(); if (S.wanted >= 1) spawnCops(); }
  for (const p of G.peds) { if (p.cop || p.guard) updHostile(p, dt); updPed(p, dt); }
  G.peds = G.peds.filter(p => !(p.far && !p.guard) && !(!p.alive && p.dieT > 6));
  for (const c of G.cars) {
    if (c.dead || c === P.car) continue;
    if (c.ai) { if (dist(c.x, c.y, P.x, P.y) > 2300) { c.dead = true; continue; } updTraffic(c, dt); carHitPeds(c, false);
      if (!P.car && dist(c.x, c.y, P.x, P.y) < c.sp.len / 2 + 14 && Math.abs(c.speed) > 100 && P.hitT <= 0) hurtPlayer(12); }
    else if (Math.abs(c.speed) > 2) { c.speed *= (1 - 2 * dt); c.x += Math.cos(c.ang) * c.speed * dt; c.y += Math.sin(c.ang) * c.speed * dt; carCollide(c, false); }
    if (c.hp <= 0) explodeCar(c);
  }
  G.cars = G.cars.filter(c => !c.dead);
  // кот/голубь рядом с игроком не убегают дальше — всё
  // камера
  const tz = (P.car ? 0.82 : 1) * Math.min(VW, VH) / 620 * (VW > VH ? 1 : 1.05);
  G.zoom += (tz - G.zoom) * Math.min(1, dt * 3);
  const look = P.car ? Math.cos(P.car.ang) * P.car.speed * 0.25 : 0, lookY = P.car ? Math.sin(P.car.ang) * P.car.speed * 0.25 : 0;
  G.cam.x += (P.x + look - G.cam.x) * Math.min(1, dt * 6); G.cam.y += (P.y - 20 + lookY - G.cam.y) * Math.min(1, dt * 6);
}

/* ---------- отрисовка улицы ---------- */
function drawWorld() {
  const z = G.zoom, w = VW / z, h = VH / z, cx = G.cam.x, cy = G.cam.y, L = cx - w / 2, Tt = cy - h / 2, Rr = cx + w / 2, B = cy + h / 2;
  let sx = 0, sy = 0; if (P.shake > 0) { sx = rnd(-4, 4); sy = rnd(-4, 4); }
  ctx.setTransform(DPR * z, 0, 0, DPR * z, (VW / 2 - cx * z + sx) * DPR, (VH / 2 - cy * z + sy) * DPR);
  G._tx = (VW / 2 - cx * z + sx) * DPR; G._ty = (VH / 2 - cy * z + sy) * DPR;
  drawGround(L, Tt, Rr, B);
  // здания
  // припаркованные + трафик
  drawSkids(L, Tt, Rr, B);
  for (const c of G.cars) { if (c.x < L - 120 || c.x > Rr + 120 || c.y < Tt - 120 || c.y > B + 120) continue; drawCar(c); }
  drawPuffs(L, Tt, Rr, B);
  for (const b of BUILDINGS) { if (b.x + b.w < L - 80 || b.x > Rr + 80 || b.y + b.h < Tt - 80 || b.y > B + 80) continue; drawBuilding3D(b); drawBuilding(b); }
  // персонажи по глубине
  const list = [];
  for (const p of G.peds) if (p.x > L - 80 && p.x < Rr + 80 && p.y > Tt - 80 && p.y < B + 160) list.push({ y: p.y, f: () => drawPed(p) });
  for (const bn of BENCHES) if (bn.granny && bn.x > L - 80 && bn.x < Rr + 80 && bn.y > Tt - 80 && bn.y < B + 160) list.push({ y: bn.y, f: () => { spr('grandma', bn.x, bn.y + 6, 70, false); } });
  if (!P.car) list.push({ y: P.y, f: () => drawHero(P.x, P.y, P.face) });
  if (typeof paradeList === 'function') paradeList(list, L, Tt, Rr, B);
  if (typeof grenList === 'function') grenList(list, L, Tt, Rr, B);
  if (typeof sceneList === 'function') sceneList(list, L, Tt, Rr, B);
  if (typeof zooList === 'function') zooList(list, L, Tt, Rr, B);
  list.sort((a, b) => a.y - b.y); list.forEach(o => o.f());
  if (P.car) { const c = P.car; ctx.save(); ctx.translate(c.x, c.y); spr(heroFrame(), 0, 18, 44, false); ctx.restore(); }
  // деньги/ключи на земле
  for (const d of G.drops) { if (d.inside) continue; const bob = Math.sin(T * 6 + d.x) * 3; drawIcon(ctx, d.key ? 'key' : 'cash', d.x, d.y - 10 + bob, 26); }
  if (typeof nvDraw === 'function') nvDraw();
  if (S.chaos && typeof chaosDraw === 'function') chaosDraw();
  // деревья (кроны сверху)
  for (const t of TREES) { if (t.x < L - 60 || t.x > Rr + 60 || t.y < Tt - 60 || t.y > B + 60) continue; drawTree(t); }
  // пули и эффекты
  ctx.strokeStyle = '#ffe45e'; ctx.lineWidth = 3; for (const b of G.bullets) { ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - b.vx * 0.025, b.y - b.vy * 0.025); ctx.stroke(); }
  drawFx();
  // метка / цель
  drawMarkers(L, Tt, Rr, B);
  drawLighting(L, Tt, Rr, B);
}
function roundRect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function heroFrame() {
  if (P.idleT > 4 && IMG.idle.length) return IMG.idle[Math.floor(T * 10) % IMG.idle.length];
  if (!IMG.walk.length) return null;
  return P.moving ? IMG.walk[Math.floor(T * 10) % IMG.walk.length] : IMG.walk[8];
}
function drawGunShape(k) { // оружие, нарисованное кодом; ствол смотрит вправо (+x)
  const rr = (x, y, w, h, r, c) => { ctx.fillStyle = c; roundRect(x, y, w, h, r); ctx.fill(); };
  ctx.lineWidth = 1.5; ctx.strokeStyle = '#000';
  if (k === 'pistol') {
    rr(10, 6, 9, 16, 2, '#6b3f1f'); ctx.save(); ctx.translate(8, 2); ctx.rotate(0.22); rr(0, 3, 9, 16, 2, '#6b3f1f'); ctx.restore();      // рукоять
    rr(10, -6, 28, 10, 2, '#9aa3ad'); ctx.strokeRect(10, -6, 28, 10); rr(10, -6, 28, 3.5, 1.5, '#cfd6dc');                                // затвор
    rr(36, -4, 7, 5, 1, '#2b2f33'); ctx.fillStyle = '#2b2f33'; ctx.fillRect(14, -9, 3, 3); ctx.fillRect(34, -9, 3, 3);                       // дуло и прицел
    ctx.strokeStyle = '#2b2f33'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(21, 7, 4.5, 0.1, Math.PI * 0.95); ctx.stroke();               // скоба
  } else if (k === 'smg') {
    rr(2, -3, 14, 9, 2, '#3a3f45'); rr(16, -7, 28, 11, 2, '#4b5259'); ctx.strokeRect(16, -7, 28, 11); rr(44, -5, 16, 5, 1, '#22262a');       // приклад, корпус, ствол
    rr(24, 4, 8, 20, 2, '#22262a'); ctx.strokeRect(24, 4, 8, 20); rr(16, 4, 7, 12, 2, '#6b3f1f'); rr(18, -10, 12, 3, 1, '#22262a');           // магазин, рукоять, прицел
    ctx.fillStyle = '#9aa3ad'; ctx.fillRect(34, -5, 6, 2);
  } else {
    rr(-4, -2, 20, 9, 3, '#7a4a22'); ctx.strokeRect(-4, -2, 20, 9); rr(16, -6, 24, 8, 2, '#4b5259'); rr(18, 2, 20, 6, 3, '#7a4a22');       // приклад, ствольная коробка, цевьё
    rr(40, -5, 28, 4, 1, '#2b2f33'); rr(40, 0, 28, 3, 1, '#22262a'); ctx.fillStyle = '#cfd6dc'; ctx.fillRect(66, -6, 3, 3);                 // стволы, мушка
  }
}
function drawHero(x, y, face) {
  shadow(x, y, P.bird ? 22 : 26, P.bird ? 6 : 8); const bob = P.moving ? Math.abs(Math.sin(T * 12)) * 4 : 0;
  if (P.bird) { const lift = 64 + Math.sin(T * 6) * 4; spr('pigeon', x, y - lift + 34, 78, face < 0); y -= lift - 6; }
  ctx.save(); if (P.hitT > 0) ctx.globalAlpha = 0.6;
  if (P.punchT > 0 && S.cur === 'fist' && !P.car && IMG.punch && IMG.punch.width) { const n = 50, fw = IMG.punch.width / n, fh = IMG.punch.height, h = 100, w = fw * h / fh, k = Math.min(n - 1, Math.floor((1 - P.punchT / 1.3) * n)); ctx.save(); ctx.translate(x, y); if (face > 0) ctx.scale(-1, 1); ctx.drawImage(IMG.punch, k * fw, 0, fw, fh, -w * 0.6, -h, w, h); ctx.restore(); }
  else if (!drawEmote(x, y, face)) spr(heroFrame(), x, y - bob, 82, face < 0); ctx.restore();
  if (S.cur !== 'fist' && P.shotT > 0 || (S.cur !== 'fist' && !SC)) { const aw = aimWorld(); let a = (IN.aim || IN.mouseDown) && aw ? Math.atan2(aw.y - (y - 30), aw.x - x) : (face > 0 ? 0 : Math.PI); if (S.cur !== 'fist') { ctx.save(); ctx.translate(x, y - 28); ctx.rotate(a); if (Math.cos(a) < 0) ctx.scale(1, -1); ctx.translate(8, 0); ctx.scale(1.45, 1.45); drawGunShape(S.cur); ctx.restore(); } }
  if (S.hasBox && !SC) { ctx.fillStyle = '#c99a5b'; ctx.fillRect(x - 16, y - 40, 32, 24); ctx.strokeStyle = '#7b5a2c'; ctx.lineWidth = 2; ctx.strokeRect(x - 16, y - 40, 32, 24); ctx.fillStyle = '#e8d3a8'; ctx.fillRect(x - 3, y - 40, 6, 24); }
}
function drawPed(p) {
  const x = p.x, y = p.y;
  if (!p.alive) { shadow(x, y, 22, 7); const k = p.kind === 'cop' ? 'man' : p.kind === 'guard' ? 'man' : p.kind; spr(k, x, y + 10, SPR_H[p.kind] * 0.55, p.face < 0, Math.max(0.2, 1 - p.dieT / 5), Math.PI / 2 * p.face); drawIcon(ctx, 'dizzy', x, y - 36 + Math.sin(T * 8) * 3, 22); return; }
  const base = p.kind === 'cop' ? 'man' : p.kind === 'guard' ? 'man' : p.kind; const h = SPR_H[p.kind] || 96;
  const bob = (Math.abs(p.vx) + Math.abs(p.vy) > 5) ? Math.abs(Math.sin(T * (p.go ? 11 : p.flee > 0 || p.cop ? 14 : 8) + p.x)) * 4 : p.talk ? Math.abs(Math.sin(T * 9 + p.x)) * 5 : 0;
  const fly = p.kind === 'pigeon' && p.fly > 0 ? 30 + Math.sin(T * 20) * 5 : 0;
  shadow(x, y, h * 0.22, 6);
  ctx.save(); if (p.shotT > 0) ctx.globalAlpha = 0.6;
  spr(base, x, y - bob - fly, h, p.face < 0, 1, p.talk ? Math.sin(T * 7 + p.x) * 0.07 : 0); ctx.restore();
  if (p.cop) { ctx.fillStyle = '#1b2f78'; roundRect(x - 22, y - h - 8 - bob, 44, 16, 5); ctx.fill(); ctx.fillStyle = '#ffe45e'; ctx.fillRect(x - 5, y - h - 4 - bob, 10, 6); ctx.fillStyle = '#fff'; ctx.font = '700 12px system-ui'; ctx.textAlign = 'center'; ctx.fillText('ПОЛИЦИЯ', x, y - h - 16 - bob); }
  if (p.guard) { ctx.fillStyle = '#c4122f'; roundRect(x - 24, y - h - 8 - bob, 48, 16, 5); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = '700 12px system-ui'; ctx.textAlign = 'center'; ctx.fillText('ОХРАНА', x, y - h - 14 - bob); }
  if (p.special) drawIcon(ctx, 'talk', x, y - h - 16 + Math.sin(T * 5) * 3, 26);
  if (p.bubT > 0 && p.bubble) bubble(x, y - h - 12, p.bubble);
}
function bubble(x, y, t) {
  ctx.font = '600 15px system-ui'; const w = ctx.measureText(t).width + 18; ctx.fillStyle = '#fff'; roundRect(x - w / 2, y - 26, w, 26, 10); ctx.fill(); ctx.fillStyle = '#111'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, x, y - 12); ctx.textBaseline = 'alphabetic';
}
function drawFx() {
  for (const f of G.fx) {
    if (f.t < 0) continue; const a = 1 - f.t / 0.5; ctx.globalAlpha = Math.max(0, a);
    if (f.k === 'boom') { ctx.fillStyle = '#ff9a2e'; ctx.beginPath(); ctx.arc(f.x, f.y, 30 + f.t * 160, 0, 7); ctx.fill(); ctx.fillStyle = '#ffe45e'; ctx.beginPath(); ctx.arc(f.x, f.y, 14 + f.t * 90, 0, 7); ctx.fill(); }
    else if (f.k === 'flash') { ctx.fillStyle = '#ffe45e'; ctx.beginPath(); ctx.arc(f.x, f.y, 10, 0, 7); ctx.fill(); }
    else if (f.k === 'punch') { ctx.font = '700 26px system-ui'; ctx.textAlign = 'center'; drawIcon(ctx, 'boom', f.x, f.y, 36); }
    ctx.globalAlpha = 1;
  }
}
function drawHomeNav() { // зелёный навигатор: стрелка вокруг героя, всегда показывает на дом
  const h = SPECIAL.home && SPECIAL.home.front; if (!h || SC) return; const d = dist(P.x, P.y, h.x, h.y); if (d < 140) return;
  const a = Math.atan2(h.y - P.y, h.x - P.x), cx = P.x, cy = P.y - 36, r = 78 + Math.sin(T * 4) * 3;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(a); ctx.translate(r, 0);
  ctx.shadowColor = '#000a'; ctx.shadowBlur = 6; ctx.fillStyle = '#2ee66b'; ctx.strokeStyle = '#06461d'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(-10, -15); ctx.lineTo(-3, 0); ctx.lineTo(-10, 15); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.restore();
  ctx.save(); ctx.font = '800 13px system-ui'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = '#06461d'; ctx.fillStyle = '#b6ffcd';
  const tx = cx + Math.cos(a) * (r + 44), ty = cy + Math.sin(a) * (r + 44) + 4, t = '🏠 ' + Math.round(d / 10) + ' м'; ctx.strokeText(t, tx, ty); ctx.fillText(t, tx, ty); ctx.restore();
}
function drawMarkers(L, Tt, Rr, B) {
  drawHomeNav();
  const marks = []; if (S.waypoint) marks.push({ x: S.waypoint.x, y: S.waypoint.y, c: '#ff3b6b', t: 'pin' });
  const q = questTarget(); if (q) marks.push({ x: q.x, y: q.y, c: '#ffe45e', t: 'exclaim' });
  for (const m of marks) {
    const inside = m.x > L + 20 && m.x < Rr - 20 && m.y > Tt + 20 && m.y < B - 20;
    if (inside) { ctx.fillStyle = m.c; ctx.globalAlpha = 0.35 + 0.25 * Math.sin(T * 5); ctx.beginPath(); ctx.arc(m.x, m.y, 46, 0, 7); ctx.fill(); ctx.globalAlpha = 1; drawIcon(ctx, m.t, m.x, m.y - 20 + Math.sin(T * 4) * 5, 44); }
    else { // стрелка у края экрана
      const a = Math.atan2(m.y - G.cam.y, m.x - G.cam.x), r = Math.min(VW, VH) / G.zoom / 2 - 40; const ax = G.cam.x + Math.cos(a) * r * (VW > VH ? 1.5 : 1), ay = G.cam.y + Math.sin(a) * r;
      const ex = clamp(ax, L + 30, Rr - 30), ey = clamp(ay, Tt + 30, B - 30);
      ctx.save(); ctx.translate(ex, ey); ctx.rotate(a); ctx.fillStyle = m.c; ctx.strokeStyle = '#000'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(22, 0); ctx.lineTo(-12, -16); ctx.lineTo(-4, 0); ctx.lineTo(-12, 16); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.restore();
      ctx.font = '700 ' + Math.round(14 / G.zoom * 1.1) + 'px system-ui'; ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(Math.round(dist(P.x, P.y, m.x, m.y) / 10) + ' м', ex, ey - 24);
    }
  }
}
function drawJoystick() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (IN.joyBase) { ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(IN.joyBase.x, IN.joyBase.y, 58, 0, 7); ctx.stroke(); ctx.fillStyle = 'rgba(180,107,255,.7)'; ctx.beginPath(); ctx.arc(IN.joyKnob.x, IN.joyKnob.y, 28, 0, 7); ctx.fill(); }
  else if ('ontouchstart' in window && !P.car) { ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(95, VH - 110, 54, 0, 7); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.beginPath(); ctx.arc(95, VH - 110, 24, 0, 7); ctx.fill(); }
  if (IN.aim) { ctx.strokeStyle = '#ff3b6b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(IN.aim.x, IN.aim.y, 18, 0, 7); ctx.moveTo(IN.aim.x - 26, IN.aim.y); ctx.lineTo(IN.aim.x + 26, IN.aim.y); ctx.moveTo(IN.aim.x, IN.aim.y - 26); ctx.lineTo(IN.aim.x, IN.aim.y + 26); ctx.stroke(); }
  else if (!('ontouchstart' in window) && !UI.anyOpen() && G.running) { ctx.strokeStyle = '#ff3b6b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(IN.mouse.x, IN.mouse.y, 12, 0, 7); ctx.moveTo(IN.mouse.x - 18, IN.mouse.y); ctx.lineTo(IN.mouse.x + 18, IN.mouse.y); ctx.moveTo(IN.mouse.x, IN.mouse.y - 18); ctx.lineTo(IN.mouse.x, IN.mouse.y + 18); ctx.stroke(); }
}

/* ---------- главный цикл ---------- */
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (G.running && !UI.anyOpen()) update(dt);
  if (G.running) { if (SC) drawInterior(); else drawWorld(); drawJoystick(); UI.hudTick(); if (typeof miniDraw === 'function') miniDraw(); }
  else { ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.fillStyle = '#1b0b2b'; ctx.fillRect(0, 0, VW, VH); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
