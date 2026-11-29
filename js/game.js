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
    unlocked: {}, looted: {}, robbed: {}, waypoint: null, sound: true, seenIntro: false, flatSeed: 1 };
}
let S = newState();
let T = 0;                                // игровое «реальное» время, сек

/* ---------- ассеты ---------- */
const IMG = { walk: [], idle: [], aunt: [] };
function loadAssets(onProg) {
  const jobs = [];
  const add = (key, src, arr) => jobs.push({ key, src, arr });
  ['grandma', 'man', 'woman', 'cat', 'type1', 'type2', 'pigeon', 'gift'].forEach(n => add(n, 'assets/' + n + '.png'));
  add('sber', 'assets/sbebrabank.svg');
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
const IN = { jx: 0, jy: 0, joyId: null, joyBase: null, joyKnob: null, aim: null, aimId: null, mouseDown: false, mouse: { x: VW / 2, y: VH / 2 } };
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
  if (IN.joyId === null && e.clientX < VW * 0.45 && e.clientY > VH * 0.35) { IN.joyId = e.pointerId; IN.joyBase = { x: e.clientX, y: e.clientY }; IN.joyKnob = { x: e.clientX, y: e.clientY }; IN.jx = IN.jy = 0; }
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
  const cx0 = o.x, cy0 = o.y; o.x = clamp(o.x, ISL.x0 + 30, ISL.x1 - 30); o.y = clamp(o.y, ISL.y0 + 30, ISL.y1 - 30); if (o.x !== cx0 || o.y !== cy0) hit = true;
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
  { max: 520, acc: 520, len: 84, wid: 42, turn: 2.8 }, { max: 720, acc: 600, len: 90, wid: 44, turn: 2.6 }, { max: 480, acc: 440, len: 82, wid: 42, turn: 2.8 },
  { max: 540, acc: 500, len: 84, wid: 42, turn: 2.8 }, { max: 500, acc: 480, len: 82, wid: 42, turn: 2.8 }, { max: 640, acc: 520, len: 98, wid: 50, turn: 2.3 }, { max: 440, acc: 380, len: 118, wid: 52, turn: 2.0 },
];
const DIRA = [0, Math.PI / 2, Math.PI, -Math.PI / 2], DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
function mkCar(p) { const sp = CAR_SPEC[p.type]; return Object.assign({ speed: 0, hp: 100, ai: null, driver: null, sp, fire: 0 }, p); }
function initCars() { G.cars = CARS_PARKED.map(c => mkCar({ ...c })); }
function carCircles(c) { const f = c.sp.len / 2 - c.sp.wid / 2, ca = Math.cos(c.ang), sa = Math.sin(c.ang); return [{ x: c.x + ca * f, y: c.y + sa * f }, { x: c.x, y: c.y }, { x: c.x - ca * f, y: c.y - sa * f }]; }
function carRect(c) { return { x: c.x, y: c.y, a: c.ang, hl: c.sp.len / 2, hw: c.sp.wid / 2 }; }
function nearestCar(x, y, max) { let b = null, bd = max; for (const c of G.cars) { if (c.dead) continue; const d = dist(c.x, c.y, x, y); if (d < bd) { bd = d; b = c; } } return b; }
function spawnTraffic() {
  const n = G.cars.filter(c => c.ai).length; if (n >= 14) return;
  for (let tries = 0; tries < 8; tries++) {
    const horiz = Math.random() < 0.5; let x, y, dir;
    if (horiz) { const k = rint(0, 4); dir = Math.random() < 0.5 ? 0 : 2; y = HY[k] + (dir === 0 ? 20 : -20); x = P.x + rnd(-1500, 1500); if (x < ISL.x0 + 60 || x > ISL.x1 - 60) continue; var ai = { axis: 'h', road: k, dir, cool: 0 }; }
    else { const k = rint(0, 5); dir = Math.random() < 0.5 ? 1 : 3; x = VX[k] + (dir === 1 ? -20 : 20); y = P.y + rnd(-1200, 1200); if (y < ISL.y0 + 60 || y > ISL.y1 - 60) continue; var ai = { axis: 'v', road: k, dir, cool: 0 }; }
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
  const tgt = blocked ? 0 : (c.panic > 0 ? 420 : 250);
  c.speed += clamp(tgt - c.speed, -600 * dt, 220 * dt);
  c.x += DX[d] * c.speed * dt; c.y += DY[d] * c.speed * dt;
  // поддержка полосы
  if (a.axis === 'h') { const ty = HY[a.road] + (d === 0 ? 20 : -20); c.y += (ty - c.y) * Math.min(1, dt * 5); }
  else { const tx = VX[a.road] + (d === 1 ? -20 : 20); c.x += (tx - c.x) * Math.min(1, dt * 5); }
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
  if (c.x < ISL.x0 + 50 || c.x > ISL.x1 - 50 || c.y < ISL.y0 + 50 || c.y > ISL.y1 - 50) { a.dir = (a.dir + 2) % 4; c.x = clamp(c.x, ISL.x0 + 52, ISL.x1 - 52); c.y = clamp(c.y, ISL.y0 + 52, ISL.y1 - 52); }
}
function updPlayerCar(c, dt) {
  // управление относительно машины: вверх/W — газ, вниз/S — тормоз и задний ход, влево-вправо — руль, Shift — ручник
  const mv = moveVec(); const dz = v => Math.abs(v) < 0.18 ? 0 : v;
  const thr = clamp(-dz(mv.y) * (mv.m > 0 ? 1 : 0), -1, 1), steer = clamp(dz(mv.x) * 1.25, -1, 1), brake = !!(keys.ShiftLeft || keys.ShiftRight);
  const sp = c.sp;
  if (brake) c.speed -= Math.sign(c.speed) * Math.min(Math.abs(c.speed), 900 * dt);
  else if (thr > 0) { const acc = c.speed < -5 ? sp.acc * 2.2 : sp.acc; c.speed += clamp(thr * sp.max - c.speed, -acc * dt, acc * dt); }
  else if (thr < 0) { const acc = c.speed > 5 ? sp.acc * 2.4 : sp.acc * 0.8; c.speed += clamp(thr * sp.max * 0.45 - c.speed, -acc * dt, acc * dt); }
  else c.speed -= Math.sign(c.speed) * Math.min(Math.abs(c.speed), 260 * dt);
  const grip = clamp(c.speed / 140, -1, 1), fast = 1 - 0.4 * clamp(Math.abs(c.speed) / sp.max, 0, 1);   // на скорости руль чуть тупее
  c.ang += steer * sp.turn * dt * grip * fast * (brake && Math.abs(c.speed) > 100 ? 1.5 : 1);
  c.x += Math.cos(c.ang) * c.speed * dt; c.y += Math.sin(c.ang) * c.speed * dt;
}
function carCollide(c, isPlayer) {
  let impact = 0;
  for (const k of carCircles(c)) {
    const o = { x: k.x, y: k.y }, rad = c.sp.wid / 2;
    const bx = o.x, by = o.y;
    if (collideWorld(o, rad) || false) { c.x += o.x - bx; c.y += o.y - by; impact = Math.max(impact, Math.abs(c.speed)); }
  }
  if (impact > 0) { if (impact > 180) { c.hp -= (impact - 140) * 0.07; if (isPlayer) { sfx.hit(); P.shake = 0.25; } } c.speed *= -0.25; }
  // другие машины
  for (const o of G.cars) {
    if (o === c || o.dead) continue; if (Math.abs(o.x - c.x) > 130 || Math.abs(o.y - c.y) > 130) continue;
    if (o.ai && !isPlayer) continue;
    let touched = false;
    for (const a of carCircles(c)) for (const b of carCircles(o)) {
      const d = dist(a.x, a.y, b.x, b.y), md = c.sp.wid / 2 + o.sp.wid / 2;
      if (d < md && d > 0.01) { const push = (md - d) / 2, nx = (a.x - b.x) / d, ny = (a.y - b.y) / d; c.x += nx * push; c.y += ny * push; o.x -= nx * push * 0.6; o.y -= ny * push * 0.6; touched = true; }
    }
    if (touched) { const rel = Math.abs(c.speed); if (rel > 160) { c.hp -= rel * 0.03; o.hp -= rel * 0.04; if (isPlayer) { sfx.hit(); } if (o.ai) { o.panic = 3; } } c.speed *= 0.8; if (!o.ai) { o.speed = c.speed * 0.3; o.x += Math.cos(c.ang) * 2; } }
  }
}
function carHitPeds(c, isPlayer) {
  if (Math.abs(c.speed) < 130) return;
  for (const p of G.peds) {
    if (!p.alive || p.kind === 'pigeon') continue; if (Math.abs(p.x - c.x) > 80 || Math.abs(p.y - c.y) > 80) continue;
    // в системе координат машины
    const dx = p.x - c.x, dy = p.y - c.y, ca = Math.cos(-c.ang), sa = Math.sin(-c.ang), lx = dx * ca - dy * sa, ly = dx * sa + dy * ca;
    if (Math.abs(lx) < c.sp.len / 2 + 8 && Math.abs(ly) < c.sp.wid / 2 + 8) { hurtNpc(p, Math.abs(c.speed) * 0.25, isPlayer ? 'pc' : 'c', Math.cos(c.ang), Math.sin(c.ang)); if (isPlayer) sfx.hit(); }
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
  P.car = c; c.ai = null; c.parked = false; P.vx = P.vy = 0; toast('🚗 ' + c.name + ' угнан!'); sfx.ok();
}
function exitCar() {
  const c = P.car; if (!c) return;
  for (const s of [1, -1]) { const nx = c.x + Math.cos(c.ang + s * 1.57) * (c.sp.wid / 2 + 26), ny = c.y + Math.sin(c.ang + s * 1.57) * (c.sp.wid / 2 + 26); const t = { x: nx, y: ny }; if (!collideWorld(t, 18) || true) { P.x = nx; P.y = ny; collideWorld(P, 18); break; } }
  c.speed *= 0.2; P.car = null;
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
    if (x < ISL.x0 + 60 || x > ISL.x1 - 60 || y < ISL.y0 + 60 || y > ISL.y1 - 60) continue; if (inBuilding(x, y, 24)) continue;
    // предпочитаем тротуары/дворы, не середину дороги
    if (onRoad(x, y, -52)) continue;
    const r = Math.random(); const kind = r < 0.38 ? 'man' : r < 0.76 ? 'woman' : r < 0.88 ? 'cat' : 'pigeon';
    G.peds.push(mkPed(kind, x, y)); return;
  }
}
function updPed(p, dt) {
  if (!p.alive) { p.dieT += dt; return; }
  if (p.static) return;
  p.timer -= dt; p.bubT -= dt; p.shotT -= dt;
  const pdx = P.x - p.x, pdy = P.y - p.y, pd = Math.hypot(pdx, pdy);
  if (p.kind === 'pigeon') {
    if (pd < 170 || p.fly > 0) { if (p.fly <= 0) p.fly = 4; p.fly -= dt; p.vx = -pdx / (pd + 1) * 190; p.vy = -pdy / (pd + 1) * 190; }
    else if (p.timer < 0) { p.timer = rnd(0.6, 2.2); p.ang = rnd(0, 6.28); p.vx = Math.cos(p.ang) * 30 * (Math.random() < 0.5 ? 0 : 1); p.vy = Math.sin(p.ang) * 30 * (p.vx === 0 ? 0 : 1); }
  } else if (p.cop || p.guard) { /* ведёт updHostile */ }
  else if (p.flee > 0) { p.flee -= dt; const m = pd + 1; p.vx = -pdx / m * 170; p.vy = -pdy / m * 170; }
  else {
    if (p.timer < 0) { p.timer = rnd(1, 3.5); p.ang = rnd(0, 6.28); const still = Math.random() < 0.25; p.vx = still ? 0 : Math.cos(p.ang) * p.spd; p.vy = still ? 0 : Math.sin(p.ang) * p.spd; if (Math.random() < 0.06 && pd < 600 && (p.kind === 'man' || p.kind === 'woman')) { p.bubble = pick(PED_LINES); p.bubT = 2.2; } }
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
    if (x < ISL.x0 + 60 || x > ISL.x1 - 60 || y < ISL.y0 + 60 || y > ISL.y1 - 60 || inBuilding(x, y, 30)) continue;
    const c = mkPed('cop', x, y); c.cop = true; c.spd = 175; c.fireT = rnd(0.5, 1.5); G.peds.push(c); return;
  }
}
function updHostile(p, dt) {
  if (!p.alive) return;
  const dx = P.x - p.x, dy = P.y - p.y, d = Math.hypot(dx, dy) + 0.01;
  if (p.guard && S.guardActive === false) { p.guard = false; p.timer = 0; return; }
  const spd = p.cop ? 175 : 205;
  let mx = dx / d, my = dy / d;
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
  if (p.cop) { if (Math.hypot(p.x - ox, p.y - oy) < Math.hypot(p.vx, p.vy) * dt * 0.4 && d > 80) p.stuck = (p.stuck || 0) + dt; else { p.stuck = Math.max(0, (p.stuck || 0) - dt * 2); if (p.stuck === 0) p.side = 0; } }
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
  if (G.dead) return; G.dead = true;
  const burn = S.cash; S.cash = 0; S.hp = 100; S.wanted = 0; G.peds = G.peds.filter(p => !p.cop && !p.guard); S.guardActive = false;
  if (P.car) { P.car.speed = 0; P.car = null; }
  S.hasBox = false; if (S.q === 'run_home' || S.q === 'open_box') { if (S.q === 'run_home') S.q = 'steal'; }
  const h = SPECIAL.home; SC = null; G.scene = null; teleportOutside(h.front.x, h.front.y);
  UI.big('💀 ТЫ ПОГИБ', 'Деньги в руках сгорели: −' + burn + ' ₽.\nНа счёте в СБЕБРАБАНКЕ осталось: ' + S.bank + ' ₽.\n(Клади деньги на счёт, пока жив!)', () => { G.dead = false; });
  saveGame();
}
function teleportOutside(x, y) { SC = null; P.x = x; P.y = y; P.car = null; G.bullets = []; G.drops = G.drops.filter(d => !d.inside); G.cam.x = x; G.cam.y = y; }

/* ---------- оружие и стрельба ---------- */
function weaponList() { return ['fist', 'pistol', 'smg', 'shotgun'].filter(w => S.weapons[w]); }
function pickWeapon(w) { if (!S.weapons[w]) { toast('У тебя нет такого оружия'); return false; } S.cur = w; toast(w === 'fist' ? '👊 Кулаки' : GUNS[w].n + ' в руках'); sfx.ok(); UI.hud(); return true; }
function cycleWeapon() { const l = weaponList(); S.cur = l[(l.indexOf(S.cur) + 1) % l.length]; toast(S.cur === 'fist' ? '👊 Кулаки' : GUNS[S.cur].n); sfx.ok(); UI.hud(); }
function aimWorld() {
  const sp = IN.aim || (IN.mouseDown || Object.keys(IN).length && IN.mouse ? IN.mouse : null); if (!sp) return null;
  const z = G.zoom; return { x: (sp.x - VW / 2) / z + G.cam.x, y: (sp.y - VH / 2) / z + G.cam.y };
}
function firing() { return !!IN.aim || IN.mouseDown || keys.Space; }
function tryShoot(dt) {
  P.fireT -= dt; if (!firing() || P.fireT > 0) return;
  let aw = IN.aim || IN.mouseDown ? aimWorld() : null;
  if (!aw) { // клавиша Space — стрелять в сторону взгляда / мыши
    const m = aimWorld(); aw = m || { x: P.x + P.face * 100, y: P.y - 30 };
  }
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
function skipToMorning() { S.day++; S.tmin = 8 * 60; S.hp = 100; UI.hud(); }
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
  // двери, машины, бабушки, и т.д.
  let best = null, bd = 1e9;
  const consider = (d, o) => { if (d < bd) { bd = d; best = o; } };
  for (const b of BUILDINGS) {
    const d = Math.min(dist(P.x, P.y, b.front.x, b.front.y), dist(P.x, P.y, b.door.x + b.door.w / 2, b.door.y + b.door.h / 2) - 10); if (d < 70) consider(d - 20, doorInteract(b));
  }
  const car = nearestCar(P.x, P.y, 64); if (car) consider(dist(P.x, P.y, car.x, car.y) - 30, { label: 'Сесть в ' + car.name, fn: () => enterCar(car) });
  for (const bn of BENCHES) { if (!bn.granny) continue; const d = dist(P.x, P.y, bn.x, bn.y); if (d < 90) consider(d - 20, { label: 'Бабушка', fn: () => { say([{ w: 'grandma', t: pick(GRANNY_LINES) }]); } }); }
  for (const p of G.peds) {
    if (!p.alive || p.kind === 'pigeon') continue; const d = dist(P.x, P.y, p.x, p.y);
    if (p.kind === 'cat' && d < 70) consider(d - 15, { label: 'Погладить кота', fn: () => { toast('Мяу! 🐱'); p.bubble = 'Мяу'; p.bubT = 1.5; } });
    if ((p.kind === 'man' || p.kind === 'woman') && !p.robbed && !p.special && !p.cop && !p.guard && d < 75) consider(d - 22, { label: S.cur === 'fist' ? 'Отобрать наличку 💵' : 'Ограбить прохожего 🔫', fn: () => robPed(p) });
    if (p.special && d < 110) consider(d - 30, { label: p.special.label, fn: p.special.fn });
  }
  if (S.hasGift && !S.giftOpened && S.q === 'return') consider(500, { label: 'Открыть подарок', fn: openGift });
  return best;
}
function doAction() { const it = getInteract(); if (it && it.fn) it.fn(); }

/* ---------- обновление ---------- */
function update(dt) {
  T += dt; G.toastT -= dt; if (G.toastT < 0) $('toast').classList.remove('on');
  P.hitT -= dt; P.shotT -= dt; if (P.shake > 0) P.shake -= dt;
  advanceTime(dt);
  if (S.q === 'meet') meetCheck();
  const mv = moveVec();
  if (SC) updateInterior(dt, mv); else updateOutdoor(dt, mv);
  tryShoot(dt);
  updBullets(dt); updDrops(dt);
  for (let i = G.fx.length - 1; i >= 0; i--) { G.fx[i].t += dt; if (G.fx[i].t > 0.5) G.fx.splice(i, 1); }
  if (S.wanted > 0) { const hidden = !!SC || (P.car && !G.peds.some(p => p.cop && p.alive && dist(p.x, p.y, P.x, P.y) < 350)); const seen = G.peds.some(p => p.cop && p.alive && dist(p.x, p.y, P.x, P.y) < 420);
    if ((hidden && T - (G.lastCrime || 0) > 4) || (!seen && T - (G.lastCrime || 0) > 10)) { S.wanted = Math.max(0, S.wanted - dt / (SC ? 3 : 6)); if (S.wanted === 0) { G.peds = G.peds.filter(p => !p.cop); G.alarmed = false; toast('Розыск снят'); } } }
  UI.tick(dt);
  if (T - G.lastSave > 8) { G.lastSave = T; saveGame(); }
}
function updateOutdoor(dt, mv) {
  // игрок
  if (P.car) {
    const c = P.car; updPlayerCar(c, dt); carCollide(c, true); carHitPeds(c, true);
    P.x = c.x; P.y = c.y; if (c.hp <= 0) explodeCar(c);
    P.moving = Math.abs(c.speed) > 10; P.idleT = 0;
  } else {
    const spd = 215 * (mv.m > 0 ? 1 : 0);
    P.vx = mv.x * spd; P.vy = mv.y * spd; P.x += P.vx * dt; P.y += P.vy * dt; collideWorld(P, 16);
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
  // вода
  ctx.fillStyle = '#2a79b8'; ctx.fillRect(L - 50, Tt - 50, w + 100, h + 100);
  ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 3; ctx.beginPath();
  for (let y = Math.floor(Tt / 90) * 90; y < B; y += 90) for (let x = Math.floor(L / 140) * 140; x < Rr; x += 140) { const o = Math.sin(T * 0.8 + x * 0.01 + y * 0.02) * 10; ctx.moveTo(x + o, y); ctx.quadraticCurveTo(x + 20 + o, y - 8, x + 40 + o, y); }
  ctx.stroke();
  // песок и суша
  ctx.fillStyle = '#ecdca0'; ctx.fillRect(ISL.x0 - 40, ISL.y0 - 40, ISL.x1 - ISL.x0 + 80, ISL.y1 - ISL.y0 + 80);
  ctx.fillStyle = '#e5cf8a'; ctx.fillRect(ISL.x0, ISL.y0, ISL.x1 - ISL.x0, ISL.y1 - ISL.y0);
  ctx.fillStyle = '#6aa84f'; ctx.fillRect(ISL.x0 + 90, ISL.y0 + 90, ISL.x1 - ISL.x0 - 180, ISL.y1 - ISL.y0 - 180);
  // кварталы (дворы)
  for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) {
    const x0 = VX[c] + VWID / 2, x1 = VX[c + 1] - VWID / 2, y0 = HY[r] + HWID[r] / 2, y1 = HY[r + 1] - HWID[r + 1] / 2;
    if (x1 < L || x0 > Rr || y1 < Tt || y0 > B) continue;
    ctx.fillStyle = (r + c) % 2 ? '#7fae63' : '#86b56a'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    ctx.fillStyle = 'rgba(0,0,0,.05)'; ctx.fillRect(x0 + (x1 - x0) / 2 - 18, y0, 36, y1 - y0); ctx.fillRect(x0, y0 + (y1 - y0) / 2 - 18, x1 - x0, 36);
  }
  // тротуары + дороги
  const SW = 34;
  HY.forEach((y, k) => { const hw = HWID[k]; ctx.fillStyle = '#c9c3b0'; ctx.fillRect(ISL.x0, y - hw / 2 - SW, ISL.x1 - ISL.x0, hw + SW * 2); });
  VX.forEach(x => { ctx.fillStyle = '#c9c3b0'; ctx.fillRect(x - VWID / 2 - SW, ISL.y0, VWID + SW * 2, ISL.y1 - ISL.y0); });
  HY.forEach((y, k) => { ctx.fillStyle = k === 2 ? '#2e2e38' : '#3b3b46'; ctx.fillRect(ISL.x0, y - HWID[k] / 2, ISL.x1 - ISL.x0, HWID[k]); });
  VX.forEach(x => { ctx.fillStyle = '#3b3b46'; ctx.fillRect(x - VWID / 2, ISL.y0, VWID, ISL.y1 - ISL.y0); });
  // разметка
  ctx.strokeStyle = '#e8d34a'; ctx.lineWidth = 4; ctx.setLineDash([36, 28]);
  ctx.beginPath(); HY.forEach((y, k) => { if (y > Tt - 10 && y < B + 10) { ctx.moveTo(Math.max(L, ISL.x0), y); ctx.lineTo(Math.min(Rr, ISL.x1), y); } });
  VX.forEach(x => { if (x > L - 10 && x < Rr + 10) { ctx.moveTo(x, Math.max(Tt, ISL.y0)); ctx.lineTo(x, Math.min(B, ISL.y1)); } }); ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.setLineDash([16, 14]); ctx.beginPath();
  VX.forEach(vx => HY.forEach((hy, k) => { // зебры
    const hw = HWID[k] / 2; if (Math.abs(vx - cx) > w || Math.abs(hy - cy) > h) return;
    for (let i = -3; i <= 3; i++) { ctx.moveTo(vx + i * 22, hy - hw - 30); ctx.lineTo(vx + i * 22, hy - hw - 4); ctx.moveTo(vx + i * 22, hy + hw + 4); ctx.lineTo(vx + i * 22, hy + hw + 30); }
  })); ctx.stroke(); ctx.setLineDash([]);
  // деревья (стволы), скамейки
  for (const b of BENCHES) { if (b.x < L - 60 || b.x > Rr + 60 || b.y < Tt - 60 || b.y > B + 60) continue; ctx.fillStyle = '#6b4a2a'; ctx.fillRect(b.x - 24, b.y - 8, 48, 16); ctx.fillStyle = '#8a6238'; ctx.fillRect(b.x - 24, b.y - 12, 48, 5); }
  // здания
  for (const b of BUILDINGS) { if (b.x + b.w < L - 40 || b.x > Rr + 40 || b.y + b.h < Tt - 40 || b.y > B + 40) continue; drawBuilding(b); }
  // припаркованные + трафик
  for (const c of G.cars) { if (c.x < L - 120 || c.x > Rr + 120 || c.y < Tt - 120 || c.y > B + 120) continue; drawCar(c); }
  // персонажи по глубине
  const list = [];
  for (const p of G.peds) if (p.x > L - 80 && p.x < Rr + 80 && p.y > Tt - 80 && p.y < B + 160) list.push({ y: p.y, f: () => drawPed(p) });
  for (const bn of BENCHES) if (bn.granny && bn.x > L - 80 && bn.x < Rr + 80 && bn.y > Tt - 80 && bn.y < B + 160) list.push({ y: bn.y, f: () => { spr('grandma', bn.x, bn.y + 6, 70, false); } });
  if (!P.car) list.push({ y: P.y, f: () => drawHero(P.x, P.y, P.face) });
  list.sort((a, b) => a.y - b.y); list.forEach(o => o.f());
  if (P.car) { const c = P.car; ctx.save(); ctx.translate(c.x, c.y); spr(heroFrame(), 0, 18, 44, false); ctx.restore(); }
  // деньги/ключи на земле
  for (const d of G.drops) { if (d.inside) continue; const bob = Math.sin(T * 6 + d.x) * 3; drawIcon(ctx, d.key ? 'key' : 'cash', d.x, d.y - 10 + bob, 26); }
  // деревья (кроны сверху)
  for (const t of TREES) { if (t.x < L - 60 || t.x > Rr + 60 || t.y < Tt - 60 || t.y > B + 60) continue; ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(t.x + 4, t.y + 6, t.r, t.r * .7, 0, 0, 7); ctx.fill(); ctx.fillStyle = ['#2f7d32', '#3a8f3d', '#2a6f4a'][t.c]; ctx.beginPath(); ctx.arc(t.x, t.y - t.r * .6, t.r, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.beginPath(); ctx.arc(t.x - t.r * .3, t.y - t.r * .9, t.r * .45, 0, 7); ctx.fill(); }
  // пули и эффекты
  ctx.strokeStyle = '#ffe45e'; ctx.lineWidth = 3; for (const b of G.bullets) { ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - b.vx * 0.025, b.y - b.vy * 0.025); ctx.stroke(); }
  drawFx();
  // метка / цель
  drawMarkers(L, Tt, Rr, B);
  // ночь
  const hr = S.tmin / 60; let dark = 0; if (hr >= 21) dark = Math.min(0.5, (hr - 21) / 3 * 0.5); else if (hr < 5) dark = 0.5; else if (hr < 7) dark = 0.5 * (7 - hr) / 2;
  if (dark > 0) { ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.fillStyle = 'rgba(10,10,50,' + dark + ')'; ctx.fillRect(0, 0, VW, VH); }
}
function drawBuilding(b) {
  const k = KIND[b.kind]; const x = b.x, y = b.y, w = b.w, h = b.h;
  ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.fillRect(x + 10, y + 12, w, h);
  const wallH = 30;
  ctx.fillStyle = k.wall; ctx.fillRect(x, y + h - wallH, w, wallH);
  // окна на фасаде
  ctx.fillStyle = '#e8f3ff'; for (let wx = x + 14; wx < x + w - 24; wx += 36) ctx.fillRect(wx, y + h - wallH + 8, 18, 14);
  ctx.fillStyle = k.roof; ctx.fillRect(x, y, w, h - wallH);
  ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 3; ctx.strokeRect(x, y, w, h);
  // детали крыши
  if (b.kind === 'hrush') { ctx.strokeStyle = 'rgba(0,0,0,.14)'; ctx.lineWidth = 2; for (let px = x + 60; px < x + w; px += 60) { ctx.beginPath(); ctx.moveTo(px, y); ctx.lineTo(px, y + h - wallH); ctx.stroke(); } ctx.fillStyle = '#777'; ctx.fillRect(x + 20, y + 20, 22, 22); ctx.fillRect(x + w - 50, y + 24, 26, 18); ctx.fillStyle = '#ddd'; ctx.beginPath(); ctx.arc(x + w - 90, y + 40, 12, 0, 7); ctx.fill(); }
  else if (b.kind === 'house') { ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 2; for (let py = y + 14; py < y + h - wallH; py += 18) { ctx.beginPath(); ctx.moveTo(x, py); ctx.lineTo(x + w, py); ctx.stroke(); } ctx.fillStyle = '#5d3a2a'; ctx.fillRect(x + w - 60, y + 14, 22, 30); }
  else { ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(x, y, w, (h - wallH) / 2); }
  // вывеска
  const mid = y + (h - wallH) / 2, ic = { shop: 'cart', cafe: 'burger', pharm: 'pill', bank: 'bank', gun: 'gun', police: 'cop', pvz: 'box', hrush: 'house', house: 'house' }[b.kind];
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (b.kind === 'bank' && IMG.sber && IMG.sber.width) { const lw = Math.min(w - 30, 240), lh = lw * 150 / 420; ctx.drawImage(IMG.sber, x + w / 2 - lw / 2, mid - lh / 2, lw, lh); }
  else if (b.kind === 'hrush' || b.kind === 'house') { ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.font = '700 22px system-ui'; ctx.fillText((b.kind === 'hrush' ? 'Хрущёвка' : 'Дом') + ' №' + b.num, x + w / 2, mid - 6); ctx.font = '600 15px system-ui'; ctx.fillText(b.addr, x + w / 2, mid + 18); }
  else { ctx.fillStyle = '#fff'; ctx.font = '800 24px system-ui'; ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 4; const t = b.kind === 'pvz' ? 'ПВЗ «Дикие сливы»' : b.kind === 'gun' ? 'ОРУЖЕЙНЫЙ «БАХ»' : b.kind === 'police' ? 'ПОЛИЦИЯ' : b.kind === 'shop' ? 'ПРОДУКТЫ' : b.kind === 'cafe' ? 'ШАУРМА' : 'АПТЕКА'; ctx.strokeText(t, x + w / 2 + 14, mid - 6); ctx.fillText(t, x + w / 2 + 14, mid - 6); drawIcon(ctx, ic, x + w / 2 - ctx.measureText(t).width / 2 - 2, mid - 6, 30); ctx.font = '600 14px system-ui'; ctx.lineWidth = 3; ctx.strokeText(b.addr, x + w / 2, mid + 20); ctx.fillText(b.addr, x + w / 2, mid + 20); }
  if (b.kind === 'pvz') { ctx.fillStyle = '#c58cff'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(x + 24 + i * 22, y + 24, 8, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(x + w - 24 - i * 22, y + 24, 8, 0, 7); ctx.fill(); } }
  // дверь
  const d = b.door; const opened = S.unlocked[b.id] || b.kind !== 'hrush' || b.isHome;
  ctx.fillStyle = b.kind === 'hrush' && !opened ? '#555b63' : '#5d3a1a'; ctx.fillRect(d.x, d.y, d.w, d.h); ctx.strokeStyle = '#111'; ctx.lineWidth = 2; ctx.strokeRect(d.x, d.y, d.w, d.h);
  if (b.kind === 'hrush') { ctx.fillStyle = '#fff'; ctx.font = '700 13px system-ui'; ctx.textBaseline = 'middle'; ctx.fillText(b.mission && S.brokenDoor ? 'выбита' : (opened ? 'подъезд' : ''), d.x + d.w / 2, d.y + d.h / 2); if (!opened) drawIcon(ctx, 'lock', d.x + d.w / 2, d.y + d.h / 2, 22); }
  ctx.fillStyle = '#ffe45e'; ctx.beginPath(); ctx.arc(b.front.x, b.front.y, 5, 0, 7); ctx.fill();
  ctx.textBaseline = 'alphabetic';
}
function drawCar(c) {
  const sp = c.sp; ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.ang);
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(-sp.len / 2 + 4, -sp.wid / 2 + 6, sp.len, sp.wid);
  ctx.fillStyle = c.col; roundRect(-sp.len / 2, -sp.wid / 2, sp.len, sp.wid, 9); ctx.fill();
  ctx.fillStyle = 'rgba(20,30,50,.75)'; roundRect(-sp.len * 0.12, -sp.wid / 2 + 4, sp.len * 0.36, sp.wid - 8, 5); ctx.fill();
  ctx.fillStyle = 'rgba(20,30,50,.6)'; roundRect(-sp.len * 0.42, -sp.wid / 2 + 5, sp.len * 0.2, sp.wid - 10, 4); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.14)'; ctx.fillRect(-sp.len * 0.2, -sp.wid / 2 + 2, sp.len * 0.1, sp.wid - 4);
  ctx.fillStyle = '#fff6b0'; ctx.fillRect(sp.len / 2 - 4, -sp.wid / 2 + 3, 4, 8); ctx.fillRect(sp.len / 2 - 4, sp.wid / 2 - 11, 4, 8);
  ctx.fillStyle = '#c4122f'; ctx.fillRect(-sp.len / 2, -sp.wid / 2 + 3, 3, 8); ctx.fillRect(-sp.len / 2, sp.wid / 2 - 11, 3, 8);
  if (c.type === 6) { ctx.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 4; i++) ctx.fillRect(-sp.len * 0.3 + i * 18, -sp.wid / 2 + 3, 12, sp.wid - 6); }
  if (c.hp < 45) { ctx.fillStyle = 'rgba(40,40,40,.6)'; ctx.beginPath(); ctx.arc(sp.len / 3, 0, 12 + Math.sin(T * 9) * 3, 0, 7); ctx.fill(); }
  ctx.restore();
}
function roundRect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function heroFrame() {
  if (P.idleT > 4 && IMG.idle.length) return IMG.idle[Math.floor(T * 10) % IMG.idle.length];
  if (!IMG.walk.length) return null;
  return P.moving ? IMG.walk[Math.floor(T * 10) % IMG.walk.length] : IMG.walk[8];
}
function drawHero(x, y, face) {
  shadow(x, y, 26, 8); const bob = P.moving ? Math.abs(Math.sin(T * 12)) * 4 : 0;
  ctx.save(); if (P.hitT > 0) ctx.globalAlpha = 0.6;
  spr(heroFrame(), x, y - bob, 82, face < 0); ctx.restore();
  if (S.cur !== 'fist' && P.shotT > 0 || (S.cur !== 'fist' && !SC)) { const aw = aimWorld(); let a = (IN.aim || IN.mouseDown) && aw ? Math.atan2(aw.y - (y - 30), aw.x - x) : (face > 0 ? 0 : Math.PI); if (S.cur !== 'fist') { ctx.save(); ctx.translate(x, y - 28); ctx.rotate(a); ctx.fillStyle = '#222'; ctx.fillRect(10, -3, S.cur === 'pistol' ? 16 : 28, 6); ctx.restore(); } }
  if (S.hasBox && !SC) { ctx.fillStyle = '#c99a5b'; ctx.fillRect(x - 16, y - 40, 32, 24); ctx.strokeStyle = '#7b5a2c'; ctx.lineWidth = 2; ctx.strokeRect(x - 16, y - 40, 32, 24); ctx.fillStyle = '#e8d3a8'; ctx.fillRect(x - 3, y - 40, 6, 24); }
}
function drawPed(p) {
  const x = p.x, y = p.y;
  if (!p.alive) { shadow(x, y, 22, 7); const k = p.kind === 'cop' ? 'man' : p.kind === 'guard' ? 'man' : p.kind; spr(k, x, y + 10, SPR_H[p.kind] * 0.55, p.face < 0, Math.max(0.2, 1 - p.dieT / 5), Math.PI / 2 * p.face); drawIcon(ctx, 'dizzy', x, y - 36 + Math.sin(T * 8) * 3, 22); return; }
  const base = p.kind === 'cop' ? 'man' : p.kind === 'guard' ? 'man' : p.kind; const h = SPR_H[p.kind] || 96;
  const bob = (Math.abs(p.vx) + Math.abs(p.vy) > 5) ? Math.abs(Math.sin(T * (p.flee > 0 || p.cop ? 14 : 8) + p.x)) * 4 : 0;
  const fly = p.kind === 'pigeon' && p.fly > 0 ? 30 + Math.sin(T * 20) * 5 : 0;
  shadow(x, y, h * 0.22, 6);
  ctx.save(); if (p.shotT > 0) ctx.globalAlpha = 0.6;
  spr(base, x, y - bob - fly, h, p.face < 0); ctx.restore();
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
    const a = 1 - f.t / 0.5; ctx.globalAlpha = Math.max(0, a);
    if (f.k === 'boom') { ctx.fillStyle = '#ff9a2e'; ctx.beginPath(); ctx.arc(f.x, f.y, 30 + f.t * 160, 0, 7); ctx.fill(); ctx.fillStyle = '#ffe45e'; ctx.beginPath(); ctx.arc(f.x, f.y, 14 + f.t * 90, 0, 7); ctx.fill(); }
    else if (f.k === 'flash') { ctx.fillStyle = '#ffe45e'; ctx.beginPath(); ctx.arc(f.x, f.y, 10, 0, 7); ctx.fill(); }
    else if (f.k === 'punch') { ctx.font = '700 26px system-ui'; ctx.textAlign = 'center'; drawIcon(ctx, 'boom', f.x, f.y, 36); }
    ctx.globalAlpha = 1;
  }
}
function drawMarkers(L, Tt, Rr, B) {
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
  else if ('ontouchstart' in window) { ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(95, VH - 110, 54, 0, 7); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.beginPath(); ctx.arc(95, VH - 110, 24, 0, 7); ctx.fill(); }
  if (IN.aim) { ctx.strokeStyle = '#ff3b6b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(IN.aim.x, IN.aim.y, 18, 0, 7); ctx.moveTo(IN.aim.x - 26, IN.aim.y); ctx.lineTo(IN.aim.x + 26, IN.aim.y); ctx.moveTo(IN.aim.x, IN.aim.y - 26); ctx.lineTo(IN.aim.x, IN.aim.y + 26); ctx.stroke(); }
  else if (!('ontouchstart' in window) && !UI.anyOpen() && G.running) { ctx.strokeStyle = '#ff3b6b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(IN.mouse.x, IN.mouse.y, 12, 0, 7); ctx.moveTo(IN.mouse.x - 18, IN.mouse.y); ctx.lineTo(IN.mouse.x + 18, IN.mouse.y); ctx.moveTo(IN.mouse.x, IN.mouse.y - 18); ctx.lineTo(IN.mouse.x, IN.mouse.y + 18); ctx.stroke(); }
}

/* ---------- главный цикл ---------- */
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (G.running && !UI.anyOpen()) update(dt);
  if (G.running) { if (SC) drawInterior(); else drawWorld(); drawJoystick(); UI.hudTick(); }
  else { ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.fillStyle = '#1b0b2b'; ctx.fillRect(0, 0, VW, VH); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
