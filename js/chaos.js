/* ================= ХАОС РЕЖИМ =================
   Отдельный режим: сохранение основной игры не трогается.
   Чтобы добавить своё безумие — допиши объект в массив CHAOS_EVENTS (внизу есть пример).
   Событие: { n: 'название', e: 'эмодзи', dur: секунды, start(), tick(dt), end() }       */
const CHAOS = { on: false, t: 0, next: 6, ev: null, evT: 0, boss: null, bossIn: 40, bossLvl: 0, kills: 0, music: null };
const rndI = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
const nearP = (r) => { const a = Math.random() * 6.28, d = rnd(r * 0.4, r); return { x: clamp(P.x + Math.cos(a) * d, 100, WORLD.w - 100), y: clamp(P.y + Math.sin(a) * d, 100, WORLD.h - 100) }; };
const freeSpot = (r) => { for (let i = 0; i < 30; i++) { const p = nearP(r); if (landSDF(p.x, p.y) > 50 && !inBuilding(p.x, p.y, 20)) return p; } return nearP(r); };

const CHAOS_EVENTS = [
  { n: 'Дождь из денег', e: '💸', dur: 10, start() { }, tick(dt) { this._a = (this._a || 0) - dt; if (this._a <= 0) { this._a = 0.12; const p = nearP(380); G.drops.push({ x: p.x, y: p.y, amt: rndI(50, 400), t: 0 }); } } },
  { n: 'Голубиное нашествие', e: '🕊', dur: 14, start() { for (let i = 0; i < 28; i++) { const p = freeSpot(500), g = mkPed('pigeon', p.x, p.y); G.peds.push(g); } toast('🕊 Голубей — как грязи. Садись и лети!'); }, tick() { } },
  { n: 'Автобезумие', e: '🚗', dur: 14, start() { }, tick() { for (const c of G.cars) if (!c.dead && c.ai) { c.panic = 5; } } },
  { n: 'Сверхскорость', e: '⚡', dur: 15, start() { P.mul = 2.2; }, tick() { }, end() { P.mul = 1; } },
  { n: 'Метеоритный дождь', e: '☄️', dur: 12, start() { }, tick(dt) {
    this._a = (this._a || 0) - dt; if (this._a > 0) return; this._a = 0.45; const p = nearP(430);
    G.fx.push({ t: 0, x: p.x, y: p.y, k: 'boom' }); sfx.hit();
    if (dist(P.x, P.y, p.x, p.y) < 95) hurtPlayer(14);
    for (const q of G.peds) if (q.alive && dist(q.x, q.y, p.x, p.y) < 110) hurtNpc(q, 80, 'x', 0, 0);
    for (const c of G.cars) if (!c.dead && dist(c.x, c.y, p.x, p.y) < 120) { c.hp -= 120; if (c.hp <= 0) explodeCar(c); } } },
  { n: 'Зомби-апокалипсис', e: '🧟', dur: 22, start() { this.z = []; for (let i = 0; i < 14; i++) { const p = freeSpot(620), z = mkPed(i % 2 ? 'man' : 'woman', p.x, p.y); z.hp = 60; z.cash = 40; z.cine = true; G.peds.push(z); this.z.push(z); } toast('🧟 Они идут за тобой!'); },
    tick(dt) { for (const z of this.z) { if (!z.alive) continue; z.flee = 0; z.static = true; if (!z.go) z.go = { x: P.x, y: P.y, sp: 118, t: 0.4 }; if (dist(z.x, z.y, P.x, P.y) < 34 && !P.car) { this._h = (this._h || 0) - dt; if (this._h <= 0) { this._h = 0.1; hurtPlayer(3); } } } },
    end() { for (const z of this.z) z.far = true; } },
  { n: 'Подарок небес', e: '🎁', dur: 3, start() { for (const k of ['pistol', 'smg', 'shotgun']) S.ammo[k] = (S.ammo[k] || 0) + 80; S.hp = 100; toast('🎁 Патроны и здоровье пополнены!'); sfx.ok(); UI.hud(); }, tick() { } },
  { n: 'Гигантская гравитация', e: '🌀', dur: 12, start() { toast('🌀 Всё тянет к тебе!'); }, tick(dt) { for (const p of G.peds) if (p.alive && p.kind !== 'pigeon' && !p.cop) { const dx = P.x - p.x, dy = P.y - p.y, d = Math.hypot(dx, dy) || 1; if (d < 700 && d > 40) { p.x += dx / d * 150 * dt; p.y += dy / d * 150 * dt; } } } },
  /* ↓↓↓ СЮДА ДОБАВЛЯЙ СВОИ СОБЫТИЯ ↓↓↓ */
];

function startChaos() {
  S = newState(); S.chaos = true; CHAOS.on = true; CHAOS.t = 0; CHAOS.next = 6; CHAOS.ev = null; CHAOS.boss = null; CHAOS.bossIn = 35; CHAOS.bossLvl = 0; CHAOS.kills = 0; P.mul = 1;
  for (const k of ['pistol', 'smg', 'shotgun']) { S.weapons[k] = true; S.ammo[k] = 150; } S.cur = 'smg'; S.cash = 3000; S.q = 'chaos'; S.seenIntro = true; S.guardActive = false;
  initCars(); G.peds = []; G.drops = []; G.bullets = []; G.fx = []; G.types = null; SC = null;
  $('title').classList.add('hidden'); $('hud').classList.remove('hidden'); $('btns').classList.remove('hidden'); G.running = true;
  const h = SPECIAL.home; P.x = h.front.x + 120; P.y = h.front.y; G.cam.x = P.x; G.cam.y = P.y;
  let el = document.getElementById('chUI'); if (!el) { el = document.createElement('div'); el.id = 'chUI'; el.innerHTML = '<div id="chBan"></div><div id="chBoss"><b>🍅 МАРИО ПОМИДОР</b><div class="bar"><i id="chBossHp"></i></div></div><button id="chExit">✖ Выйти из хаоса</button>'; document.body.appendChild(el); document.getElementById('chExit').onclick = () => location.reload(); }
  el.style.display = 'block'; UI.hud(); toast('💥 ХАОС РЕЖИМ! Выживи. Через полминуты придёт БОСС.', 6);
}
function chaosBanner(t) { const b = document.getElementById('chBan'); if (b) { b.textContent = t || ''; b.style.opacity = t ? 1 : 0; } }
function chaosUpdate(dt) {
  const C = CHAOS; C.t += dt;
  if (C.ev) { C.evT -= dt; C.ev.tick && C.ev.tick(dt); chaosBanner(C.ev.e + ' ' + C.ev.n.toUpperCase() + ' · ' + Math.ceil(C.evT) + ' с'); if (C.evT <= 0) { C.ev.end && C.ev.end(); C.ev = null; C.next = rnd(7, 13); chaosBanner(''); } }
  else { C.next -= dt; if (C.next <= 0) { const e = CHAOS_EVENTS[Math.floor(Math.random() * CHAOS_EVENTS.length)]; C.ev = e; C.evT = e.dur; e.start && e.start(); sfx.alarm(); } }
  if (!C.boss) { C.bossIn -= dt; if (C.bossIn <= 0) spawnBoss(); } else updBoss(dt);
  // чтобы улицы не пустели
  if (G.peds.length < 14 && Math.random() < 0.1) { const p = freeSpot(900); G.peds.push(mkPed(Math.random() < 0.5 ? 'man' : 'woman', p.x, p.y)); }
}
function spawnBoss() {
  const C = CHAOS, ty = ['tomato', 'cat', 'rooster', 'egg'][C.kills % 4], cat = ty === 'cat', hp = Math.round({ tomato: 1800, cat: 2600, rooster: 2200, egg: 2400 }[ty] * (1 + C.bossLvl * 0.6)), p = freeSpot(650);
  C.boss = { type: ty, x: p.x, y: p.y, hp, max: hp, at: 0, sh: 1.5, ph: 0, hit: 0, dash: 4, dt: 0, ang: 0 }; document.getElementById('chBoss').style.display = 'block'; document.querySelector('#chBoss b').textContent = { tomato: '🍅 МАРИО ПОМИДОР', cat: '🐱 КОСМИЧЕСКИЙ МАРСИК', egg: '🥚 ЧЕЛОВЕК-ЯЙЦО', rooster: '🐓 ЗОЛОТОЙ ПЕТУШОК' }[ty]; sfx.alarm(); P.shake = 0.6;
  if (ty === 'egg') { toast('🥚 ЧЕЛОВЕК-ЯЙЦО! Следи за красными кругами и не дай себя укатать!', 5); return; }
  if (ty === 'rooster') { toast('🐓 ЗОЛОТОЙ ПЕТУШОК! Береги яйца и уши!', 5); return; }
  if (cat) { toast('🐱 Из космоса спустился МАРСИК! Бегай и стреляй!', 5); return; }
  toast('🍅 МАРИО ПОМИДОР вышел на сцену! (под его песню)', 5);
  try { const a = C.music || (C.music = new Audio(new Audio().canPlayType('audio/mpeg') ? 'assets/boss_tomato.mp3' : 'assets/boss_tomato.m4a')); a.loop = true; a.volume = 0.6; a.currentTime = 20; if (S.sound !== false) a.play().catch(() => { }); } catch (e) { }
}
function bossHurt(d) { const b = CHAOS.boss; if (!b) return; b.hp -= d; b.hit = 0.12; sfx.hit(); }
function updBoss(dt) {
  const C = CHAOS, b = C.boss; b.at += dt; b.hit = Math.max(0, b.hit - dt); const f = b.hp / b.max;
  const dx = P.x - b.x, dy = P.y - b.y, d = Math.hypot(dx, dy) || 1, sp = f > 0.6 ? 70 : f > 0.3 ? 105 : 150;
  if (b.type === 'cat') { b.dash -= dt; if (b.dt > 0) { b.dt -= dt; b.x += b.vx * dt; b.y += b.vy * dt; } else { if (d > 120) { b.x += dx / d * sp * 0.8 * dt; b.y += dy / d * sp * 0.8 * dt; } if (b.dash <= 0) { b.dash = f > 0.5 ? 5 : 3.2; b.dt = 0.7; b.vx = dx / d * 520; b.vy = dy / d * 520; toast('🐱 МЯЯЯУ! Он несётся на тебя!', 1.2); } }
    b.sh2 = (b.sh2 || 0) - dt; if (b.sh2 <= 0) { b.sh2 = f > 0.5 ? 0.22 : 0.14; b.ang += 0.55; for (let k = 0; k < 2; k++) { const a = b.ang + k * Math.PI; G.bullets.push({ x: b.x, y: b.y - 60, vx: Math.cos(a) * 300, vy: Math.sin(a) * 300, life: 3, dmg: 8, own: 'c' }); } } }
  else if (b.type === 'rooster') { // кружит вокруг игрока, кидает золотые яйца, орёт «КУКАРЕКУ» волной
    const want = 330, tang = Math.atan2(dy, dx) + Math.PI / 2, k = (d - want) / 200; b.x += (Math.cos(tang) * 150 + dx / d * k * 150) * dt * (f > 0.5 ? 1 : 1.4); b.y += (Math.sin(tang) * 150 + dy / d * k * 150) * dt * (f > 0.5 ? 1 : 1.4);
    b.sh2 = (b.sh2 || 1.2) - dt; if (b.sh2 <= 0) { b.sh2 = f > 0.5 ? 1.5 : 1.0; const a0 = Math.atan2(P.y - b.y, P.x - b.x); for (let i = -1; i <= 1; i++) G.bullets.push({ x: b.x, y: b.y - 150, vx: Math.cos(a0 + i * 0.2) * 430, vy: Math.sin(a0 + i * 0.2) * 430, life: 2.4, dmg: 12, own: 'c' }); }
    b.kuk = (b.kuk == null ? 4 : b.kuk) - dt; if (b.kuk <= 0) { b.kuk = f > 0.5 ? 6 : 4; b.shout = 0.8; toast('🐓 КУ-КА-РЕ-КУУУ!', 1.2); sfx.alarm(); for (let i = 0; i < 28; i++) { const a = i / 28 * 6.28; G.bullets.push({ x: b.x, y: b.y - 120, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, life: 3, dmg: 10, own: 'c' }); } }
    b.shout = Math.max(0, (b.shout || 0) - dt); }
  else if (b.type === 'egg') { // ходит за игроком, кидает яйца-гранаты по красным кругам, на половине HP начинает катиться
    b.eg = b.eg || [];
    if (b.roll > 0) { b.roll -= dt; b.x += b.vx * dt; b.y += b.vy * dt; b.spin = (b.spin || 0) + dt * 14; }
    else { b.spin = (b.spin || 0) * 0.9; if (d > 150) { b.x += dx / d * sp * 0.9 * dt; b.y += dy / d * sp * 0.9 * dt; }
      b.rl = (b.rl == null ? 5 : b.rl) - dt; if (b.rl <= 0 && f < 0.7) { b.rl = f > 0.35 ? 6 : 4; b.roll = 0.9; b.vx = dx / d * 560; b.vy = dy / d * 560; toast('🥚 Он катится!', 1.2); } }
    b.th = (b.th == null ? 2 : b.th) - dt; if (b.th <= 0) { b.th = f > 0.5 ? 2.2 : 1.4; const n = f > 0.35 ? 1 : 3; for (let i = 0; i < n; i++) b.eg.push({ x: b.x, y: b.y - 150, tx: P.x + (n > 1 ? (i - 1) * 140 : 0) + rnd(-40, 40), ty: P.y + rnd(-40, 40), t: 0, dur: 1.1 }); sfx.alarm(); }
    for (const e of b.eg) { e.t += dt; if (e.t >= e.dur && !e.done) { e.done = true; e.yolk = 2.5; G.fx.push({ t: 0, x: e.tx, y: e.ty, k: 'boom' }); sfx.hit(); const qx = P.car ? P.car.x : P.x, qy = P.car ? P.car.y : P.y; if (dist(qx, qy, e.tx, e.ty) < 100) hurtPlayer(18); } if (e.done) e.yolk -= dt; }
    b.eg = b.eg.filter(e => !e.done || e.yolk > 0); }
  else if (d > 110) { b.x += dx / d * sp * dt; b.y += dy / d * sp * dt; }
  const px = P.car ? P.car.x : P.x, py = P.car ? P.car.y : P.y; if (dist(px, py, b.x, b.y) < (b.type === 'cat' ? 125 : 100))  { b.ch = (b.ch || 0) - dt; if (b.ch <= 0) { b.ch = 0.4; hurtPlayer(10); } }
  // выстрелы: кольцо помидоров, потом прицельные
  if (b.type === 'tomato') b.sh -= dt; if (b.type === 'tomato' && b.sh <= 0) { b.sh = f > 0.6 ? 2.2 : f > 0.3 ? 1.7 : 1.2; b.ph++; const n = f > 0.3 ? 14 : 22, a0 = Math.random() * 6.28;
    if (b.ph % 3) for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.28; G.bullets.push({ x: b.x, y: b.y - 50, vx: Math.cos(a) * 330, vy: Math.sin(a) * 330, life: 2.4, dmg: 9, own: 'c' }); }
    else for (let i = -2; i <= 2; i++) { const a = Math.atan2(py - b.y, px - b.x) + i * 0.12; G.bullets.push({ x: b.x, y: b.y - 50, vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, life: 2, dmg: 14, own: 'c' }); }
    sfx.alarm(); }
  // урон боссу от пуль игрока
  for (let i = G.bullets.length - 1; i >= 0; i--) { const q = G.bullets[i]; if (q.own === 'p' && dist(q.x, q.y, b.x, b.y - (b.type === 'rooster' ? 140 : 50)) < (b.type === 'cat' ? 115 : b.type === 'rooster' ? 110 : 95)) { bossHurt(q.dmg); G.bullets.splice(i, 1); } }
  const el = document.getElementById('chBossHp'); if (el) el.style.width = Math.max(0, f * 100) + '%';
  if (b.hp <= 0) bossDead();
}
function bossDead() {
  const C = CHAOS, b = C.boss; C.boss = null; C.kills++; C.bossLvl++; C.bossIn = 50; document.getElementById('chBoss').style.display = 'none'; if (C.music) C.music.pause();
  const nm = { cat: '🐱 МАРСИК', rooster: '🐓 ЗОЛОТОЙ ПЕТУШОК', tomato: '🍅 МАРИО ПОМИДОР' }[b.type];
  for (let i = 0; i < 14; i++) G.fx.push({ t: -i * 0.08, x: b.x + rnd(-90, 90), y: b.y + rnd(-90, 60), k: 'boom' });
  for (let i = 0; i < 40; i++) G.drops.push({ x: b.x + rnd(-160, 160), y: b.y + rnd(-120, 120), amt: rndI(100, 500), t: 0 });
  S.hp = 100; sfx.coin(); UI.big(nm + ' ПОВЕРЖЕН!', 'Босс побеждён: ' + C.kills + '. Деньги рассыпались вокруг — собирай!\nСледующий придёт сильнее.', () => { });
}
function chaosDraw() {
  const b = CHAOS.boss; if (!b || SC) return;
  if (b.type === 'egg') { drawEggMan(b); return; }
  if (b.type === 'cat') { const im = IMG.bossCat; if (!im || !im.width) return; const H = 270, W = H * im.width / im.height, bob = Math.sin(T * 2.2) * 12;
    ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(b.x, b.y + 16, 110, 24, 0, 0, 7); ctx.fill(); ctx.translate(b.x, b.y - 130 + bob); ctx.rotate(Math.sin(T * 1.6) * 0.06 + (b.dt > 0 ? Math.sin(T * 30) * 0.08 : 0)); if (b.hit > 0) { ctx.shadowColor = '#fff'; ctx.shadowBlur = 40; }
    ctx.drawImage(im, -W / 2, -H / 2, W, H); if (b.hit > 0) { ctx.globalAlpha = 0.35; ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(im, -W / 2, -H / 2, W, H); } ctx.restore(); return; }
  if (b.type === 'rooster') { const im = IMG.bossRooster; if (!im || !im.width) return; const H = 290, W = H * im.width / im.height, fl = P.x < b.x, bob = Math.abs(Math.sin(T * 5)) * 10;
    ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(b.x, b.y + 10, 60, 16, 0, 0, 7); ctx.fill();
    ctx.translate(b.x, b.y - bob); if (fl) ctx.scale(-1, 1); ctx.rotate(Math.sin(T * 5) * 0.05); ctx.shadowColor = b.hit > 0 ? '#fff' : '#ffd23f'; ctx.shadowBlur = b.hit > 0 ? 40 : 22 + Math.sin(T * 4) * 8;
    ctx.drawImage(im, -W / 2, -H, W, H); ctx.restore();
    if (b.shout > 0) { ctx.save(); ctx.strokeStyle = 'rgba(255,220,80,' + b.shout + ')'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(b.x, b.y - 150, (0.8 - b.shout) * 700, 0, 7); ctx.stroke(); ctx.restore(); } return; }
  const im = IMG.bossTomato; if (!im || !im.width) return;
  const n = 24, fw = im.width / n, fh = im.height, H = 230, W = fw * H / fh, k = Math.floor(performance.now() / 100) % n, bob = Math.sin(T * 3) * 8;
  ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(b.x, b.y + 16, 80, 20, 0, 0, 7); ctx.fill();
  ctx.translate(b.x, b.y - 10 + bob); if (b.hit > 0) { ctx.shadowColor = '#fff'; ctx.shadowBlur = 40; }
  const s = 1 + Math.sin(T * 6) * 0.025; ctx.scale(s, s); ctx.drawImage(im, k * fw, 0, fw, fh, -W / 2, -H, W, H); ctx.restore();
  if (b.hit > 0) { ctx.save(); ctx.globalAlpha = 0.35; ctx.globalCompositeOperation = 'lighter'; ctx.translate(b.x, b.y - 10 + bob); ctx.drawImage(im, k * fw, 0, fw, fh, -W / 2, -H, W, H); ctx.restore(); }
}

/* ---- человек-яйцо: рисуется кодом ---- */
function drawEggMan(b) {
  const f = b.hp / b.max, rolling = b.roll > 0, walk = Math.sin(T * 9), look = Math.atan2(P.y - b.y, P.x - b.x);
  for (const e of b.eg || []) {
    if (!e.done) { const k = Math.min(1, e.t / e.dur); ctx.save(); ctx.strokeStyle = 'rgba(255,40,40,' + (0.5 + 0.4 * Math.sin(T * 20)) + ')'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(e.tx, e.ty, 100 * (1 - k * 0.15), 0, 7); ctx.stroke(); ctx.fillStyle = 'rgba(255,40,40,' + (0.08 + k * 0.2) + ')'; ctx.fill();
      const x = e.x + (e.tx - e.x) * k, y = e.y + (e.ty - e.y) * k - Math.sin(k * Math.PI) * 230; ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(e.x + (e.tx - e.x) * k, e.y + 150 + (e.ty - e.y - 150) * k, 14, 6, 0, 0, 7); ctx.fill();
      ctx.translate(x, y); ctx.rotate(k * 9); ctx.fillStyle = '#fff6df'; ctx.strokeStyle = '#8a7a50'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, 0, 14, 19, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore(); }
    else { ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, e.yolk / 1.2)); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(e.tx, e.ty, 70, 38, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#ffc61a'; ctx.beginPath(); ctx.ellipse(e.tx + 6, e.ty - 2, 26, 16, 0, 0, 7); ctx.fill(); ctx.restore(); }
  }
  ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(b.x, b.y + 6, rolling ? 80 : 70, 18, 0, 0, 7); ctx.fill(); ctx.translate(b.x, b.y);
  if (b.hit > 0) { ctx.shadowColor = '#fff'; ctx.shadowBlur = 36; }
  if (!rolling) {   // ноги в кроссовках
    ctx.strokeStyle = '#e8b890'; ctx.lineWidth = 12; ctx.lineCap = 'round'; for (const s of [-1, 1]) { const w = walk * s * 14; ctx.beginPath(); ctx.moveTo(s * 28, -86); ctx.lineTo(s * 30 + w * 0.3, -40); ctx.lineTo(s * 30 + w, -6); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.strokeStyle = '#c4122f'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(s * 30 + w + 6, -2, 24, 11, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.strokeStyle = '#e8b890'; ctx.lineWidth = 12; }
    // руки
    const up = b.th != null && b.th < 0.5; ctx.beginPath(); ctx.moveTo(-72, -150); ctx.lineTo(-100, up ? -250 : -110); ctx.moveTo(72, -150); ctx.lineTo(100, up ? -250 : -110); ctx.stroke(); ctx.fillStyle = '#e8b890'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 100, up ? -252 : -108, 12, 0, 7); ctx.fill(); }
    ctx.translate(0, -172 + Math.abs(walk) * -4);
  } else { ctx.translate(0, -90); ctx.rotate(b.spin || 0); }
  const gr = ctx.createRadialGradient(-26, -40, 10, 0, 0, 110); gr.addColorStop(0, '#fffdf2'); gr.addColorStop(1, '#e9d9a8'); ctx.fillStyle = gr; ctx.strokeStyle = '#7a6a3a'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(0, 0, 80, 102, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.shadowBlur = 0;
  ctx.strokeStyle = '#6b5a2a'; ctx.lineWidth = 3; const cr = f < 0.7 ? 1 : 0, cr2 = f < 0.4 ? 1 : 0;
  if (cr) { ctx.beginPath(); ctx.moveTo(-60, -50); ctx.lineTo(-38, -34); ctx.lineTo(-52, -16); ctx.lineTo(-30, 0); ctx.stroke(); } if (cr2) { ctx.beginPath(); ctx.moveTo(50, -66); ctx.lineTo(34, -40); ctx.lineTo(54, -24); ctx.lineTo(36, -4); ctx.moveTo(-20, 70); ctx.lineTo(-4, 52); ctx.lineTo(-22, 36); ctx.stroke(); ctx.fillStyle = '#ffc61a'; ctx.beginPath(); ctx.arc(34, -40, 6, 0, 7); ctx.fill(); }
  if (!rolling || Math.cos(b.spin || 0) > -0.2) {
    const ex = Math.cos(look) * 6, ey = Math.sin(look) * 5; for (const s of [-1, 1]) { ctx.fillStyle = '#fff'; ctx.strokeStyle = '#222'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(s * 28, -26, 17, 20, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(s * 28 + ex, -24 + ey, 7, 0, 7); ctx.fill(); ctx.strokeStyle = '#222'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(s * 46, -56 + 4); ctx.lineTo(s * 10, -46 - 8 + (f < 0.5 ? 6 : 0)); ctx.stroke(); }
    ctx.fillStyle = '#7a1010'; ctx.strokeStyle = '#222'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-34, 22); ctx.quadraticCurveTo(0, 22 + (f < 0.5 ? 40 : 22), 34, 22); ctx.quadraticCurveTo(0, 14, -34, 22); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff'; for (let i = -2; i <= 2; i++) ctx.fillRect(i * 11 - 4, 20, 8, 7);
    ctx.fillStyle = 'rgba(255,120,120,.5)'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 52, 8, 12, 8, 0, 0, 7); ctx.fill(); } }
  ctx.restore();
}
