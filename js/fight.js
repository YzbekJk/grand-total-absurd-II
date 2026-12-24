/* ===== Боссфайт в стиле Shadow Fight: силуэты, вид сбоку, удары/блок/прыжок/магия ===== */
const FIGHT = { on: false, cool: 0 };
(function () {
  const W = 1280, H = 720, GY = 560, AL = 110, AR = 1170;
  let root, cv, cx, keys = {}, F = null, bg = null, last = 0, raf = 0, vw = 0, vh = 0, dpr = 1, sc = 1, ox = 0, oy = 0;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rr = (a, b) => a + Math.random() * (b - a);

  function mkUI() {
    if (root) return; root = document.createElement('div'); root.id = 'fight'; root.className = 'hidden';
    root.style.cssText = 'position:fixed;inset:0;z-index:60;background:#000;touch-action:none;user-select:none;-webkit-user-select:none';
    cv = document.createElement('canvas'); cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'; root.appendChild(cv); cx = cv.getContext('2d');
    const mk = (id, txt, css) => { const b = document.createElement('button'); b.textContent = txt; b.dataset.k = id; b.style.cssText = 'position:absolute;width:70px;height:70px;border-radius:50%;border:3px solid #fff8;background:#0008;color:#fff;font-size:26px;touch-action:none;' + css; root.appendChild(b); return b; };
    mk('left', '◀', 'left:18px;bottom:24px'); mk('right', '▶', 'left:104px;bottom:24px');
    mk('jump', '⤴', 'right:18px;bottom:112px'); mk('punch', '👊', 'right:104px;bottom:24px;background:#c4122f99'); mk('kick', '🦵', 'right:18px;bottom:24px;background:#d48a1499');
    mk('block', '🛡', 'left:60px;bottom:110px;background:#2a60d099'); mk('magic', '✨', 'right:104px;bottom:112px;background:#7b2fd099');
    const ex = document.createElement('button'); ex.textContent = '✕ сбежать'; ex.style.cssText = 'position:absolute;left:50%;transform:translateX(-50%);top:52px;padding:6px 12px;border-radius:10px;border:1px solid #fff6;background:#0007;color:#fff;font-size:13px'; ex.onclick = () => finish(false, true); root.appendChild(ex);
    root.querySelectorAll('button[data-k]').forEach(b => { const k = b.dataset.k; b.addEventListener('pointerdown', e => { e.preventDefault(); keys['b_' + k] = true; if (k === 'jump') keys.jumpP = true; if (k === 'magic') keys.magicP = true; if (k === 'punch') keys.punchP = true; if (k === 'kick') keys.kickP = true; }); for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, () => { keys['b_' + k] = false; }); });
    for (const ev of ['pointerdown', 'pointermove', 'pointerup', 'touchstart', 'touchmove', 'wheel']) root.addEventListener(ev, e => { e.stopPropagation(); }, { passive: true });
    document.body.appendChild(root);
    addEventListener('keydown', e => { if (!FIGHT.on) return; e.stopImmediatePropagation(); e.preventDefault(); keys[e.code] = true; if (e.code === 'KeyW' || e.code === 'ArrowUp' || e.code === 'Space') keys.jumpP = true; if (e.code === 'KeyU' || e.code === 'KeyV' || e.code === 'ShiftLeft') keys.magicP = true; if (e.code === 'KeyJ' || e.code === 'KeyZ') keys.punchP = true; if (e.code === 'KeyK' || e.code === 'KeyX') keys.kickP = true; }, true);
    addEventListener('keyup', e => { if (!FIGHT.on) return; e.stopImmediatePropagation(); keys[e.code] = false; }, true);
    addEventListener('resize', fit);
    if (matchMedia('(pointer:fine)').matches) root.querySelectorAll('button[data-k]').forEach(b => b.style.opacity = '.35');
  }
  function fit() { if (!cv) return; dpr = Math.min(2, devicePixelRatio || 1); vw = innerWidth; vh = innerHeight; cv.width = vw * dpr; cv.height = vh * dpr; sc = Math.min(vw / W, vh / H) * 1.0; ox = (vw - W * sc) / 2; oy = vh - H * sc - (vh - H * sc) * 0.45; }

  /* ---------- фон ---------- */
  function buildBG() {
    const M = 700, T = 300, B = 300, c = document.createElement('canvas'); c.width = W + M * 2; c.height = H + T + B; const g = c.getContext('2d'); g.translate(M, T);
    const sky = g.createLinearGradient(0, -T, 0, GY); sky.addColorStop(0, '#0d0620'); sky.addColorStop(0.55, '#4a1450'); sky.addColorStop(0.85, '#d8504a'); sky.addColorStop(1, '#ffb55a'); g.fillStyle = sky; g.fillRect(-M, -T, W + M * 2, GY + T);
    g.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { g.globalAlpha = rr(.2, .8); g.fillRect(rr(-M, W + M), rr(-T, 260), 2, 2); } g.globalAlpha = 1;
    const sun = g.createRadialGradient(880, 330, 20, 880, 330, 260); sun.addColorStop(0, '#fff2c0'); sun.addColorStop(0.25, '#ffc060'); sun.addColorStop(1, 'rgba(255,120,60,0)'); g.fillStyle = sun; g.fillRect(500, 0, 800, 600);
    g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(880, 330, 92, 0, 7); g.fill();
    const hill = (col, base, amp, seed, fr) => { g.fillStyle = col; g.beginPath(); g.moveTo(-M, GY); for (let x = -M; x <= W + M; x += 20) g.lineTo(x, base - Math.abs(Math.sin(x * fr + seed)) * amp - Math.sin(x * fr * 2.3 + seed * 2) * amp * 0.3); g.lineTo(W + M, GY); g.fill(); };
    hill('#3a1238', 470, 120, 1, 0.004); hill('#220a28', 500, 90, 4, 0.006);
    // арка зоопарка и клетки (силуэты)
    g.fillStyle = '#12061a'; g.fillRect(120, 300, 22, 260); g.fillRect(330, 300, 22, 260); g.fillRect(104, 288, 264, 26); g.fillStyle = '#ffb55a'; g.font = '800 22px system-ui'; g.textAlign = 'center'; g.fillText('ЗООПАРК', 236, 308);
    g.fillStyle = '#12061a'; for (let x = -M; x < W + M; x += 26) { g.fillRect(x, 470, 5, 90); } g.fillRect(-M, 480, W + M * 2, 6); g.fillRect(-M, 520, W + M * 2, 5);
    for (const [x, s] of [[560, 1], [700, 0.8], [1040, 1.2], [1210, 0.9], [30, 1.1], [-120, 1]]) { g.fillStyle = '#12061a'; g.fillRect(x - 7 * s, 400, 14 * s, 160); g.beginPath(); g.arc(x, 380, 70 * s, 0, 7); g.arc(x - 45 * s, 420, 48 * s, 0, 7); g.arc(x + 45 * s, 420, 48 * s, 0, 7); g.fill(); }
    const gr = g.createLinearGradient(0, GY, 0, H + B); gr.addColorStop(0, '#2a0f2e'); gr.addColorStop(0.15, '#150818'); gr.addColorStop(1, '#05030a'); g.fillStyle = gr; g.fillRect(-M, GY, W + M * 2, H + B - GY);
    g.fillStyle = 'rgba(255,190,110,.35)'; g.fillRect(-M, GY, W + M * 2, 3); const rf = g.createLinearGradient(0, GY, 0, GY + 120); rf.addColorStop(0, 'rgba(255,170,90,.28)'); rf.addColorStop(1, 'rgba(255,170,90,0)'); g.fillStyle = rf; g.fillRect(780, GY, 200, 120);
    bg = { c, M, T }; }

  /* ---------- бойцы ---------- */
  const mkHero = () => ({ x: 380, y: 0, vx: 0, vy: 0, face: 1, hp: 100, max: 100, st: 'idle', t: 0, hitDone: false, mana: 0, flash: 0, kind: 'hero' });
  const mkRh = () => ({ x: 900, y: 0, vx: 0, face: -1, hp: 520, max: 520, st: 'walk', t: 0, wt: 0.8, hitDone: false, flash: 0, kind: 'rh', dir: -1, stunned: 0, chain: 0 });

  function spark(x, y, n, col, sp) { for (let i = 0; i < n; i++) { const a = rr(0, 6.28), v = rr(80, sp || 420); F.fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, life: rr(.2, .5), t: 0, col, s: rr(2, 5) }); } }
  function dmgText(x, y, v, col) { F.txt.push({ x, y, v: '' + Math.round(v), t: 0, col: col || '#fff' }); }
  function shake(a) { F.shake = Math.max(F.shake, a); }

  function hurtHero(d, dir, kb) {
    const h = F.h; if (h.st === 'ko' || h.inv > 0) return; let blocked = h.st === 'block' && Math.sign(F.r.x - h.x) === h.face;
    if (blocked) { d *= 0.15; kb *= 0.4; spark(h.x + h.face * 40, GY - h.y - 110, 10, '#8ac8ff', 300); } else { h.st = 'hurt'; h.t = 0; spark(h.x, GY - h.y - 110, 16, '#fff', 480); shake(10); }
    h.hp = Math.max(0, h.hp - d); h.vx = dir * kb; h.flash = .15; h.mana = Math.min(100, h.mana + 5); dmgText(h.x, GY - h.y - 230, d, '#ff6a6a');
    if (h.hp <= 0) { h.st = 'ko'; h.t = 0; end(false); }
  }
  function hurtRh(d, dir) {
    const r = F.r; if (r.st === 'ko') return; if (r.st === 'stun') d *= 2; r.hp = Math.max(0, r.hp - d); r.flash = .12; F.h.mana = Math.min(100, F.h.mana + 8);
    spark(r.x - dir * 120, GY - 150 - rr(0, 40), 12, '#ffe9a8', 420); dmgText(r.x - dir * 60, GY - 330, d, r.st === 'stun' ? '#ffd23f' : '#fff'); shake(6);
    if (!['charge', 'tele', 'stompUp', 'stompHit', 'stun', 'horn'].includes(r.st)) { r.x += dir * 14; r.flinch = .18; }
    if (r.hp <= 0) { r.st = 'ko'; r.t = 0; end(true); }
  }
  function end(win) { if (F.over) return; F.over = win ? 'win' : 'lose'; F.overT = 0; F.slow = 1.8; }

  /* ---------- логика ---------- */
  function updHero(dt) {
    const h = F.h, r = F.r, k = keys; const L = k.KeyA || k.ArrowLeft || k.b_left, Rt = k.KeyD || k.ArrowRight || k.b_right; h.t += dt; if (h.inv > 0) h.inv -= dt; if (h.flash > 0) h.flash -= dt;
    const canAct = F.intro <= 0 && !F.over && h.st !== 'hurt' && h.st !== 'ko';
    if (h.st === 'ko') { h.vx *= 0.9; h.x += h.vx * dt; return; }
    const ground = h.y <= 0.01 && h.vy <= 0;
    if (h.st === 'hurt') { if (h.t > 0.38) { h.st = 'idle'; h.t = 0; } }
    else if (h.st === 'punch' || h.st === 'kick' || h.st === 'cast') {
      const dur = h.st === 'punch' ? 0.3 : h.st === 'kick' ? 0.48 : 0.4, hit = h.st === 'punch' ? 0.11 : h.st === 'kick' ? 0.2 : 0.15;
      if (h.t >= hit && !h.hitDone) { h.hitDone = true;
        if (h.st === 'cast') { F.proj.push({ x: h.x + h.face * 60, y: 120, vx: h.face * 780, dmg: 34, t: 0 }); h.mana = 0; spark(h.x + h.face * 60, GY - 130, 14, '#c58bff', 400); }
        else { const reach = h.st === 'punch' ? 90 : 128, dx = r.x - h.x, rad = Math.sign(-dx) === r.face ? 250 : 140; if (Math.sign(dx) === h.face && Math.abs(dx) - rad < reach && h.y < 160 && r.st !== 'ko') hurtRh(h.st === 'punch' ? 8 : 15, h.face); } }
      if (h.t >= dur) { h.st = 'idle'; h.t = 0; }
    } else if (canAct) {
      if (k.b_block || k.KeyL || k.KeyC || k.KeyS || k.ArrowDown) { if (ground) { h.st = 'block'; h.vx = 0; } } else if (h.st === 'block') h.st = 'idle';
      if (h.st !== 'block') {
        const ms = 300; h.vx = (Rt ? 1 : 0) * ms - (L ? 1 : 0) * ms; if (ground && h.vx) { h.st = 'walk'; } else if (ground && h.st === 'walk') h.st = 'idle';
        if (h.vx && ground) h.face = h.vx > 0 ? 1 : -1; else if (ground && Math.abs(r.x - h.x) > 4) h.face = r.x > h.x ? 1 : -1;
        if (ground && k.jumpP) { h.vy = 980; h.st = 'jump'; }
        if (ground && (k.punchP || k.KeyJ || k.KeyZ || k.b_punch)) { h.st = 'punch'; h.t = 0; h.hitDone = false; }
        else if (ground && (k.kickP || k.KeyK || k.KeyX || k.b_kick)) { h.st = 'kick'; h.t = 0; h.hitDone = false; }
        else if (k.magicP && h.mana >= 100 && ground) { h.st = 'cast'; h.t = 0; h.hitDone = false; }
      }
    }
    k.jumpP = false; k.magicP = false; k.punchP = false; k.kickP = false;
    if (h.st === 'block') h.vx = 0;
    if (h.st === 'hurt') h.vx *= 0.9;
    h.x += h.vx * dt; if (h.y > 0 || h.vy > 0) { h.vy -= 2300 * dt; h.y += h.vy * dt; if (h.y <= 0) { h.y = 0; h.vy = 0; if (h.st === 'jump') h.st = 'idle'; } }
    h.x = clamp(h.x, AL, AR);
    if (h.y < 150 && r.st !== 'ko') { const dx = h.x - r.x, m = Math.sign(dx) === r.face ? 262 : 170; if (Math.abs(dx) < m) h.x = r.x + Math.sign(dx || 1) * m; h.x = clamp(h.x, AL, AR); }
  }
  function updRh(dt) {
    const r = F.r, h = F.h; r.t += dt; if (r.flash > 0) r.flash -= dt; if (r.flinch > 0) r.flinch -= dt; const ph2 = r.hp < r.max * 0.5;
    if (r.st === 'ko') return; if (F.intro > 0 || (F.over === 'lose')) { r.st = r.st === 'charge' ? 'walk' : r.st; if (F.intro > 0) return; }
    const dx = h.x - r.x, d = Math.abs(dx), toward = Math.sign(dx) || 1;
    const go = (st, t) => { r.st = st; r.t = 0; r.hitDone = false; if (t) r.wt = t; };
    const decide = () => {
      const q = Math.random(); r.face = toward;
      if (d > 520) { if (q < 0.6) { go('tele', ph2 ? 0.5 : 0.75); r.dir = toward; } else go('walk', 0.7); }
      else if (d < 320) { if (q < 0.5) go('horn', 0); else if (q < 0.8) go('stompUp', 0); else go('walk', 0.5); }
      else { if (q < 0.35) { go('tele', ph2 ? 0.5 : 0.75); r.dir = toward; } else if (q < 0.55) go('stompUp', 0); else go('walk', 0.8); }
    };
    if (r.st === 'walk') { r.face = toward; const sp = (ph2 ? 150 : 105) * (r.flinch > 0 ? 0.3 : 1); if (d > 230) r.x += toward * sp * dt; r.x = clamp(r.x, AL + 150, AR - 150); if (r.t > r.wt) decide(); }
    else if (r.st === 'tele') { r.face = r.dir; if (r.t > r.wt) { go('charge'); r.vx = r.dir * (ph2 ? 1000 : 860); } }
    else if (r.st === 'charge') {
      r.x += r.vx * dt; if (Math.random() < 0.6) F.fx.push({ x: r.x - r.dir * 140, y: GY - 6, vx: rr(-80, 80) - r.dir * 90, vy: rr(-120, -30), life: .5, t: 0, col: '#8a7a68', s: rr(5, 10) });
      if (!r.hitDone && Math.abs(h.x - r.x) < 190 && h.y < 70 && h.st !== 'ko') { r.hitDone = true; hurtHero(26, r.dir, 520); }
      if (r.x <= AL + 150 || r.x >= AR - 150) { r.x = clamp(r.x, AL + 150, AR - 150); r.vx = 0; shake(26); spark(r.x + r.dir * 190, GY - 150, 22, '#ffe9a8', 520); go('stun'); r.wt = 2.1; r.face = r.dir; }
    }
    else if (r.st === 'stun') { if (r.t > r.wt) { if (ph2 && Math.random() < 0.5) { r.face = toward; r.dir = toward; go('tele', 0.4); } else decide(); } }
    else if (r.st === 'horn') { r.face = r.t < 0.1 ? toward : r.face; if (r.t > 0.45 && !r.hitDone) { r.hitDone = true; const dd = h.x - r.x; if (Math.sign(dd) === r.face && Math.abs(dd) < 290 && h.y < 150) hurtHero(15, r.face, 360); spark(r.x + r.face * 230, GY - 130, 10, '#fff', 380); shake(8); } if (r.t > (ph2 ? 0.8 : 1.0)) decide(); }
    else if (r.st === 'stompUp') { r.face = toward; if (r.t > (ph2 ? 0.45 : 0.65)) { go('stompHit'); shake(22); for (const s of [-1, 1]) F.waves.push({ x: r.x + s * 150, vx: s * 640, t: 0, dmg: 16 }); spark(r.x, GY - 10, 20, '#8a7a68', 400); } }
    else if (r.st === 'stompHit') { if (r.t > 0.55) decide(); }
  }
  function updMisc(dt) {
    const h = F.h, r = F.r;
    for (const w of F.waves) { w.x += w.vx * dt; w.t += dt; if (!w.hit && Math.abs(h.x - w.x) < 50 && h.y < 38 && h.st !== 'ko') { w.hit = true; hurtHero(w.dmg, Math.sign(w.vx), 380); } F.fx.push({ x: w.x, y: GY - 2, vx: rr(-30, 30), vy: rr(-140, -40), life: .35, t: 0, col: '#8a7a68', s: rr(4, 8) }); }
    F.waves = F.waves.filter(w => w.t < 0.85 && w.x > AL - 80 && w.x < AR + 80);
    for (const p of F.proj) { p.x += p.vx * dt; p.t += dt; F.fx.push({ x: p.x, y: GY - p.y + rr(-14, 14), vx: rr(-40, 40), vy: rr(-40, 40), life: .3, t: 0, col: '#c58bff', s: rr(3, 7) }); if (!p.hit && Math.abs(p.x - r.x) < 150 && r.st !== 'ko') { p.hit = true; hurtRh(p.dmg, Math.sign(p.vx)); if (r.st !== 'stun') { r.st = 'stun'; r.t = 0; r.wt = 1.6; } } }
    F.proj = F.proj.filter(p => !p.hit && p.t < 1.6 && p.x > 0 && p.x < W);
    for (const f of F.fx) { f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 700 * dt; } F.fx = F.fx.filter(f => f.t < f.life);
    for (const t of F.txt) t.t += dt; F.txt = F.txt.filter(t => t.t < 0.9);
    F.shake = Math.max(0, F.shake - dt * 40);
  }

  /* ---------- рисование силуэтов ---------- */
  function limb(c, x, y, f, a1, l1, a2, l2) { const x1 = x + f * Math.sin(a1) * l1, y1 = y + Math.cos(a1) * l1, x2 = x1 + f * Math.sin(a2) * l2, y2 = y1 + Math.cos(a2) * l2; c.moveTo(x, y); c.lineTo(x1, y1); c.lineTo(x2, y2); return [x2, y2]; }
  function heroPose(h, T) {
    const t = h.t, o = { lean: 0, drop: 0, head: 0, aF: [0.9, 2.2], aB: [0.5, 2.0], lF: [0.35, 0.05], lB: [-0.35, -0.45], rot: 0 };
    const br = Math.sin(T * 4) * 0.04; o.aF[0] += br; o.aB[0] -= br; o.drop = Math.sin(T * 4) * 3 + 8;
    if (h.st === 'walk') { const s = Math.sin(T * 12); o.lF = [s * 0.8, s * 0.8 - 0.5 * Math.max(0, s)]; o.lB = [-s * 0.8, -s * 0.8 - 0.5 * Math.max(0, -s)]; o.drop = 4 + Math.abs(Math.cos(T * 12)) * 3; }
    if (h.st === 'jump') { o.lF = [1.0, -0.2]; o.lB = [-0.2, -1.0]; o.aF = [1.3, 2.4]; o.aB = [0.2, 1.8]; o.drop = 0; }
    if (h.st === 'block') { o.aF = [0.7, 2.7]; o.aB = [0.95, 2.8]; o.lean = 0.12; o.drop = 22; o.lF = [0.6, 0.1]; o.lB = [-0.5, -0.5]; o.head = 0.15; }
    if (h.st === 'punch') { const p = t / 0.3, e = p < 0.35 ? p / 0.35 : Math.max(0, 1 - (p - 0.35) / 0.65); o.aF = [0.9 + 0.65 * e, 2.2 - 0.65 * e]; o.lean = 0.12 * e; o.lF = [0.5, 0.2]; o.lB = [-0.55, -0.5]; }
    if (h.st === 'kick') { const p = t / 0.48, e = p < 0.4 ? p / 0.4 : Math.max(0, 1 - (p - 0.4) / 0.6); o.lF = [0.35 + 1.15 * e, 0.05 + 1.5 * e]; o.lB = [-0.25, -0.3]; o.lean = -0.28 * e; o.aF = [0.2, 1.0]; o.aB = [-0.9, -0.3]; o.drop = 6 + 14 * e; }
    if (h.st === 'cast') { const e = Math.min(1, t / 0.2); o.aF = [1.55 * e + 0.5, 1.55]; o.aB = [1.4 * e, 1.6]; o.lean = 0.08; o.lF = [0.5, 0.1]; o.lB = [-0.6, -0.6]; o.drop = 14; }
    if (h.st === 'hurt') { o.lean = -0.4; o.head = -0.4; o.aF = [-0.4, 0.2]; o.aB = [-0.8, -0.2]; o.drop = 12; o.lF = [0.4, 0.5]; o.lB = [-0.2, -0.1]; }
    if (h.st === 'ko') { o.rot = Math.min(1.5, t * 4) * -1; o.aF = [0.3, 0.3]; o.aB = [-0.3, -0.3]; o.lF = [0.2, 0.2]; o.lB = [-0.2, -0.2]; }
    return o;
  }
  function drawHuman(c, h, T) {
    const o = heroPose(h, T), f = h.face, LL = 52, hip = { x: h.x, y: GY - h.y - 2 * LL + o.drop };
    c.save(); if (o.rot) { c.translate(h.x, GY); c.rotate(o.rot * f); c.translate(-h.x, -GY); }
    const sh = { x: hip.x + f * Math.sin(o.lean) * 70, y: hip.y - Math.cos(o.lean) * 70 }, hd = { x: sh.x + f * Math.sin(o.lean + o.head) * 26, y: sh.y - 26 };
    const pass = (col, ex) => {
      c.strokeStyle = col; c.fillStyle = col; c.lineCap = 'round'; c.lineJoin = 'round';
      c.lineWidth = 12 + ex; c.beginPath(); limb(c, hip.x, hip.y, f, o.lB[0], LL, o.lB[1], LL); c.stroke(); c.beginPath(); limb(c, hip.x, hip.y, f, o.lF[0], LL, o.lF[1], LL); c.stroke();
      c.beginPath(); limb(c, sh.x, sh.y + 4, f, o.aB[0], 36, o.aB[1], 38); c.stroke();
      c.lineWidth = 26 + ex; c.beginPath(); c.moveTo(hip.x, hip.y); c.lineTo(sh.x, sh.y); c.stroke();
      c.beginPath(); c.arc(hd.x, hd.y, 16 + ex / 2, 0, 7); c.fill();
      c.lineWidth = 11 + ex; c.beginPath(); limb(c, sh.x, sh.y + 4, f, o.aF[0], 36, o.aF[1], 38); c.stroke();
      c.lineWidth = 6 + ex; c.beginPath(); c.moveTo(hd.x - f * 10, hd.y - 8); c.lineTo(hd.x - f * 30, hd.y - 5); c.stroke();
      const w = Math.sin(T * 9) * 8; c.beginPath(); c.moveTo(sh.x - f * 6, sh.y - 2); c.quadraticCurveTo(sh.x - f * 30, sh.y + 8 + w, sh.x - f * 52, sh.y - 6 + w * 1.4); c.stroke();
    };
    pass(h.flash > 0 ? '#fff' : '#58b6ff', 5); pass(h.flash > 0 ? '#fff' : '#06060c', 0);
    c.fillStyle = '#58b6ff'; c.beginPath(); c.arc(hd.x + f * 8, hd.y - 2, 2.4, 0, 7); c.fill(); c.restore();
  }
  function drawRhino(c, o) {   // o: {x,y,face,st,t,T,flash,world,wt}
    const f = o.face, T = o.T, st = o.st, world = o.world; c.save(); c.translate(o.x, o.y); c.scale(f, 1);
    let pitch = 0, head = 0, gal = 0, wob = 0, bob = Math.sin(T * 2.2) * 2;
    if (st === 'walk') gal = 0.5 * Math.sin(T * 6); if (st === 'charge') { gal = 0.9 * Math.sin(T * 22); head = 0.55; bob = Math.sin(T * 22) * 5; pitch = 0.03; }
    if (st === 'tele') { head = 0.45 + Math.sin(T * 30) * 0.05; wob = Math.sin(T * 30) * 3; }
    if (st === 'horn') { const p = o.t; head = p < 0.45 ? 0.5 * (p / 0.45) : -0.75; }
    if (st === 'stompUp') { pitch = -0.5 * Math.min(1, o.t / 0.5); } if (st === 'stompHit') { pitch = 0.1 * Math.max(0, 1 - o.t * 4); bob = 6; }
    if (st === 'stun') { head = 0.3; wob = Math.sin(T * 10) * 4; }
    if (st === 'ko') { c.rotate(Math.min(1.5, o.t * 3) * -0.2); c.translate(0, Math.min(30, o.t * 60)); }
    c.translate(wob, bob); c.translate(-80, 0); c.rotate(pitch); c.translate(80, 0);
    const col = world ? '#8d8e98' : '#07070c', rim = o.flash > 0 ? '#fff' : (world ? '#3c3c46' : (st === 'tele' || st === 'charge' ? '#ff3b2a' : st === 'stun' ? '#ffd23f' : '#ff7a3a'));
    const body = (fill, ex) => {
      c.fillStyle = fill; c.strokeStyle = fill; c.lineCap = 'round'; c.lineJoin = 'round';
      const legs = [[96, gal], [62, -gal], [-92, -gal], [-60, gal]]; c.lineWidth = 32 + ex;
      for (const [hx, a] of legs) { let aa = a; if (st === 'stompUp' && hx > 0) aa = 1.1 * Math.min(1, o.t / 0.5); c.beginPath(); c.moveTo(hx, -100); c.lineTo(hx + Math.sin(aa) * 98, -100 + Math.cos(Math.abs(aa) > 1.2 ? 1.2 : aa) * 98); c.stroke(); }
      c.beginPath(); c.ellipse(0, -138, 152 + ex / 2, 80 + ex / 2, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(95, -170, 70 + ex / 2, 60 + ex / 2, 0, 0, 7); c.fill();
      c.lineWidth = 8 + ex; c.beginPath(); c.moveTo(-148, -150); c.quadraticCurveTo(-190, -130, -180, -70); c.stroke();
      c.save(); c.translate(112, -178); c.rotate(head); c.translate(-112, 178);
      c.beginPath(); c.moveTo(100, -230); c.bezierCurveTo(170, -222, 235, -190, 252, -150); c.bezierCurveTo(262, -112, 232, -92, 190, -88); c.bezierCurveTo(150, -84, 118, -110, 100, -120); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(214, -160); c.quadraticCurveTo(262, -178, 274, -262); c.quadraticCurveTo(236, -200, 196, -176); c.closePath(); c.fill(); c.beginPath(); c.moveTo(176, -190); c.lineTo(196, -240); c.lineTo(198, -186); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(104, -222); c.lineTo(92, -262); c.lineTo(132, -232); c.closePath(); c.fill(); c.restore();
    };
    if (!world) body(rim, 7); body(col, 0);
    if (world) { c.strokeStyle = '#3c3c46'; c.lineWidth = 3; c.beginPath(); c.moveTo(-60, -190); c.quadraticCurveTo(0, -205, 50, -190); c.moveTo(-100, -130); c.quadraticCurveTo(-60, -110, -20, -130); c.stroke(); }
    c.save(); c.translate(112, -178); c.rotate(head); c.translate(-112, 178);
    c.fillStyle = world ? '#111' : (st === 'tele' || st === 'charge' ? '#ff2a1a' : st === 'stun' ? '#ffd23f' : '#ff6a3a'); if (!world) { c.shadowColor = c.fillStyle; c.shadowBlur = 14; } c.beginPath(); c.arc(192, -166, 6, 0, 7); c.fill(); c.shadowBlur = 0; c.restore();
    if (st === 'stun') { c.fillStyle = '#ffd23f'; for (let i = 0; i < 4; i++) { const a = T * 4 + i * 1.57; c.beginPath(); c.arc(160 + Math.cos(a) * 60, -285 + Math.sin(a) * 14, 6, 0, 7); c.fill(); } }
    c.restore();
  }
  window.drawRhinoWorld = (c, x, y, face, T, sleeping, s) => { c.save(); c.translate(x, y); c.scale(s, s); if (sleeping) { c.translate(0, 0); } drawRhino(c, { x: 0, y: 0, face, st: sleeping ? 'idle' : 'walk', t: 0, T: sleeping ? 0 : T, flash: 0, world: true }); c.restore(); };

  function bar(c, x, y, w, h, v, col, back, right) { c.save(); c.transform(1, 0, right ? 0.3 : -0.3, 1, 0, 0); c.fillStyle = '#000a'; c.fillRect(x - 3, y - 3, w + 6, h + 6); c.fillStyle = back; c.fillRect(x, y, w, h); const ww = w * clamp(v, 0, 1); c.fillStyle = col; c.fillRect(right ? x + w - ww : x, y, ww, h); c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(right ? x + w - ww : x, y, ww, h * 0.4); c.restore(); }

  function render(T) {
    const c = cx; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = '#0d0620'; c.fillRect(0, 0, vw, vh);
    const sx = F.shake ? rr(-F.shake, F.shake) : 0, sy = F.shake ? rr(-F.shake, F.shake) : 0;
    c.save(); c.translate(ox + sx * sc, oy + sy * sc); c.scale(sc, sc); c.drawImage(bg.c, -bg.M, -bg.T);
    c.fillStyle = 'rgba(0,0,0,.35)'; for (const q of [F.h, F.r]) { c.beginPath(); c.ellipse(q.x, GY + 6, q === F.r ? 170 : 40, q === F.r ? 14 : 8, 0, 0, 7); c.fill(); }
    for (const w of F.waves) { c.fillStyle = 'rgba(190,160,120,.7)'; c.beginPath(); c.moveTo(w.x - 30, GY); c.lineTo(w.x, GY - 42); c.lineTo(w.x + 30, GY); c.closePath(); c.fill(); }
    drawRhino(c, { x: F.r.x, y: GY, face: F.r.face, st: F.r.st, t: F.r.t, T, flash: F.r.flash, world: false }); drawHuman(c, F.h, T);
    for (const p of F.proj) { c.fillStyle = '#c58bff'; c.shadowColor = '#c58bff'; c.shadowBlur = 24; c.beginPath(); c.ellipse(p.x, GY - p.y, 38, 16, 0, 0, 7); c.fill(); c.shadowBlur = 0; }
    for (const f of F.fx) { c.globalAlpha = 1 - f.t / f.life; c.fillStyle = f.col; c.fillRect(f.x, f.y, f.s, f.s); } c.globalAlpha = 1;
    c.font = '900 34px system-ui'; c.textAlign = 'center'; for (const t of F.txt) { c.globalAlpha = 1 - t.t / 0.9; c.lineWidth = 6; c.strokeStyle = '#000'; c.strokeText(t.v, t.x, t.y - t.t * 70); c.fillStyle = t.col; c.fillText(t.v, t.x, t.y - t.t * 70); } c.globalAlpha = 1;
    c.restore();
    // HUD в экранных координатах
    const bw = Math.min(vw * 0.36, 460), by = 18; c.fillStyle = '#fff'; c.font = '800 15px system-ui'; c.textAlign = 'left'; c.fillText('ТЫ', 24, by + 2);
    bar(c, 24, by + 8, bw, 18, F.h.hp / F.h.max, '#3fa9ff', '#10243a', false); bar(c, 24, by + 32, bw * 0.6, 8, F.h.mana / 100, F.h.mana >= 100 ? '#d28bff' : '#7a4ab0', '#1d1030', false);
    c.textAlign = 'right'; c.fillText('НОСОРОГ ГРИША', vw - 24, by + 2); bar(c, vw - 24 - bw, by + 8, bw, 18, F.r.hp / F.r.max, F.r.st === 'stun' ? '#ffd23f' : '#ff3b3b', '#3a1010', true);
    c.textAlign = 'center'; c.font = '900 26px system-ui';
    const banner = (txt, a, col) => { c.globalAlpha = clamp(a, 0, 1); c.lineWidth = 8; c.strokeStyle = '#000'; c.font = '900 ' + Math.min(80, vw / 9) + 'px system-ui'; c.strokeText(txt, vw / 2, vh * 0.3); c.fillStyle = col || '#fff'; c.fillText(txt, vw / 2, vh * 0.3); c.globalAlpha = 1; };
    if (F.intro > 0) { const t = F.introT; if (t < 1.1) banner('РАУНД 1', 1, '#ffd23f'); else banner('БОЙ!', 1.2 - t + 1.1, '#ff4a2a'); }
    if (F.r.st === 'tele' && F.intro <= 0) { c.fillStyle = '#ff3b2a'; c.font = '900 40px system-ui'; c.globalAlpha = 0.6 + 0.4 * Math.sin(T * 30); c.fillText('⚠', clamp(ox + F.r.x * sc, 30, vw - 30), oy + (GY - 340) * sc); c.globalAlpha = 1; }
    if (F.h.mana >= 100 && !F.over && F.intro <= 0) { c.font = '700 14px system-ui'; c.fillStyle = '#d28bff'; c.fillText('✨ магия готова (U / ✨)', vw / 2, 28); }
    if (F.over) { banner(F.over === 'win' ? 'ПОБЕДА' : 'ПОРАЖЕНИЕ', F.overT * 2, F.over === 'win' ? '#ffd23f' : '#ff3b3b'); }
    if (F.hint > 0) { c.font = '600 14px system-ui'; c.fillStyle = '#fffc'; c.textAlign = 'center'; c.fillText('A/D — ходьба · W — прыжок · J — рука · K — нога · L — блок · U — магия', vw / 2, vh - 14); }
  }

  /* ---------- цикл ---------- */
  function tick(now) {
    if (!FIGHT.on) return; raf = requestAnimationFrame(tick); let dt = Math.min(0.04, (now - last) / 1000); last = now;
    if (F.slow > 0) { F.slow -= dt; dt *= 0.3; }
    F.T += dt; if (F.intro > 0) { F.introT += dt; F.intro -= dt; } if (F.hint > 0) F.hint -= dt;
    updHero(dt); updRh(dt); updMisc(dt);
    if (F.over) { F.overT += dt; if (F.overT > (F.over === 'win' ? 3.4 : 2.8) && !F.closing) { F.closing = true; finish(F.over === 'win', false); } }
    render(F.T);
  }
  function finish(win, fled) {
    if (!FIGHT.on) return; FIGHT.on = false; cancelAnimationFrame(raf); root.classList.add('hidden'); keys = {}; FIGHT.cool = 25;
    if (typeof FIGHT.onEnd === 'function') FIGHT.onEnd(win, fled);
  }
  mkUI();
  FIGHT.state = () => F;
  window.fightStart = function () {
    mkUI(); if (!bg) buildBG(); F = { h: mkHero(), r: mkRh(), fx: [], txt: [], waves: [], proj: [], shake: 0, T: 0, intro: 2.0, introT: 0, hint: 9, over: null, overT: 0, slow: 0, hold: 0, closing: false }; keys = {};
    FIGHT.on = true; root.classList.remove('hidden'); fit(); last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(tick);
  };
})();
