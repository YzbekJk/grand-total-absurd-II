/* ===== Графика улицы: текстуры, кэш зданий, освещение, ночь, фонари, фары ===== */
const GFX = { ready: false, bcache: new Map(), lamps: [], gapsX: [], gapsY: [] };

function initGfx() {
  if (GFX.ready) return; GFX.ready = true;
  let sd = 12345; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const mk = (sz, fn) => { const c = document.createElement('canvas'); c.width = c.height = sz; fn(c.getContext('2d'), sz); return ctx.createPattern(c, 'repeat'); };
  const speck = (x, s, n, cols, mx) => { for (let i = 0; i < n; i++) { x.fillStyle = cols[(rn() * cols.length) | 0]; x.fillRect((rn() * s) | 0, (rn() * s) | 0, 1 + ((rn() * mx) | 0), 1 + ((rn() * mx) | 0)); } };
  GFX.grass = mk(192, (x, s) => { x.fillStyle = '#7fae63'; x.fillRect(0, 0, s, s); speck(x, s, 700, ['rgba(255,255,255,.07)', 'rgba(0,50,0,.10)', 'rgba(150,200,90,.14)'], 3);
    x.lineWidth = 1.5; for (let i = 0; i < 120; i++) { const px = rn() * s, py = rn() * s; x.strokeStyle = rn() < .5 ? 'rgba(40,110,40,.28)' : 'rgba(170,220,110,.25)'; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (rn() - .5) * 4, py - 4 - rn() * 4); x.stroke(); } });
  GFX.sand = mk(160, (x, s) => { x.fillStyle = '#e5cf8a'; x.fillRect(0, 0, s, s); speck(x, s, 500, ['rgba(255,255,255,.18)', 'rgba(150,110,40,.12)', 'rgba(255,240,180,.2)'], 2); });
  GFX.asph = mk(160, (x, s) => { x.fillStyle = '#3b3b46'; x.fillRect(0, 0, s, s); speck(x, s, 900, ['rgba(255,255,255,.05)', 'rgba(0,0,0,.14)', 'rgba(120,120,140,.08)'], 2); });
  GFX.walk = mk(64, (x, s) => { x.fillStyle = '#c9c3b0'; x.fillRect(0, 0, s, s); speck(x, s, 60, ['rgba(0,0,0,.05)', 'rgba(255,255,255,.12)'], 2); x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(0, 0, s, 1.5); x.fillRect(0, 0, 1.5, s); });
  // спрайты свечения
  const glow = (r, g, b) => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(' + r + ',' + g + ',' + b + ',1)'); gr.addColorStop(0.35, 'rgba(' + r + ',' + g + ',' + b + ',.45)'); gr.addColorStop(1, 'rgba(' + r + ',' + g + ',' + b + ',0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); return c; };
  { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); const gr = x.createLinearGradient(0, 0, 256, 0); gr.addColorStop(0, 'rgba(255,248,215,.55)'); gr.addColorStop(1, 'rgba(255,248,215,0)'); x.fillStyle = gr; x.beginPath(); x.moveTo(0, 52); x.lineTo(256, 0); x.lineTo(256, 128); x.lineTo(0, 76); x.closePath(); x.fill(); GFX.cone = c; }
  GFX.glowW = glow(255, 214, 140); GFX.glowC = glow(255, 250, 220); GFX.glowR = glow(255, 60, 40);
  // фонари вдоль улиц (только визуал, только на суше)
  HY.forEach((y, k) => { const hw = HWID[k] / 2; let i = 0; for (let x = ISL.x0 + 160; x < ISL.x1 - 100; x += 380) { if (VX.some((v, j) => Math.abs(v - x) < VWID[j] / 2 + 90)) continue; const ly = y + (i++ % 2 ? hw + 14 : -hw - 14); if (landSDF(x, ly) > 140) GFX.lamps.push({ x, y: ly }); } });
  VX.forEach((x, k) => { let i = 0; for (let y = ISL.y0 + 160; y < ISL.y1 - 100; y += 380) { if (HY.some((h, j) => Math.abs(h - y) < HWID[j] / 2 + 90)) continue; const lx = x + (i++ % 2 ? VWID[k] / 2 + 14 : -VWID[k] / 2 - 14); if (landSDF(lx, y) > 140) GFX.lamps.push({ x: lx, y }); } });
  // промежутки между перекрёстками — чтобы краевые линии не шли через перекрёстки
  const xs = [[ISL.x0 - 50, VX[0] - VWID[0] / 2]]; for (let i = 0; i < VX.length - 1; i++) xs.push([VX[i] + VWID[i] / 2, VX[i + 1] - VWID[i + 1] / 2]); xs.push([VX[VX.length - 1] + VWID[VX.length - 1] / 2, ISL.x1 + 50]); GFX.gapsX = xs;
  const ys = [[ISL.y0 - 50, HY[0] - HWID[0] / 2]]; for (let i = 0; i < HY.length - 1; i++) ys.push([HY[i] + HWID[i] / 2, HY[i + 1] - HWID[i + 1] / 2]); ys.push([HY[HY.length - 1] + HWID[HY.length - 1] / 2, ISL.y1 + 50]); GFX.gapsY = ys;
}

function lightLevel() {
  const hr = S.tmin / 60; let dark = 0, warm = 0;
  if (hr >= 21) dark = Math.min(1, (hr - 21) / 3); else if (hr < 5) dark = 1; else if (hr < 7) dark = (7 - hr) / 2;
  if (hr >= 17 && hr < 21) warm = Math.sin((hr - 17) / 4 * Math.PI); else if (hr >= 5 && hr < 8) warm = Math.sin((hr - 5) / 3 * Math.PI);
  return { dark, warm };
}

/* ---------- земля ---------- */
function coastPath() { if (!GFX.coast) { const p = new Path2D(); COAST.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); p.closePath(); GFX.coast = p; } return GFX.coast; }
const HTINT = ['rgba(150,110,60,.10)', 'rgba(0,0,0,0)', 'rgba(0,0,0,.22)', 'rgba(70,100,150,.10)', 'rgba(0,0,0,.06)'], VTINT = ['rgba(0,0,0,.04)', 'rgba(150,110,60,.09)', 'rgba(0,0,0,.2)', 'rgba(255,235,200,.07)', 'rgba(70,100,150,.09)', 'rgba(0,0,0,.08)'];
function groundStatic(ctx, L, Tt, Rr, B) {   // ctx — параметр: рисуем в кэш-чанк
  const w = Rr - L, h = B - Tt, cp = coastPath(), SW = 34;
  ctx.lineJoin = 'round';
  ctx.fillStyle = '#1f6aa8'; ctx.fillRect(L, Tt, w, h);
  for (const [e, col] of [[640, '#2677b6'], [440, '#2f88c7'], [280, '#3b9ad6'], [160, '#55b4e2']]) { ctx.strokeStyle = col; ctx.lineWidth = e; ctx.stroke(cp); }   // мелководье вокруг острова
  ctx.fillStyle = ctx.strokeStyle = '#d8c58a'; ctx.lineWidth = 58; ctx.fill(cp); ctx.stroke(cp);                                                          // мокрый песок
  ctx.fillStyle = ctx.strokeStyle = GFX.sand; ctx.lineWidth = 38; ctx.fill(cp); ctx.stroke(cp);                                                          // пляж
  ctx.save(); ctx.clip(cp);
  ctx.fillStyle = GFX.grass; ctx.fillRect(L, Tt, w, h);
  // кварталы
  for (let r = 0; r < HY.length - 1; r++) for (let c = 0; c < VX.length - 1; c++) {
    const x0 = VX[c] + VWID[c] / 2, x1 = VX[c + 1] - VWID[c + 1] / 2, y0 = HY[r] + HWID[r] / 2, y1 = HY[r + 1] - HWID[r + 1] / 2;
    if (x1 < L || x0 > Rr || y1 < Tt || y0 > B) continue;
    ctx.fillStyle = (r + c) % 2 ? 'rgba(20,80,40,.10)' : 'rgba(255,255,200,.06)'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    ctx.fillStyle = 'rgba(190,170,120,.35)'; ctx.fillRect(x0 + (x1 - x0) / 2 - 14, y0, 28, y1 - y0); ctx.fillRect(x0, y0 + (y1 - y0) / 2 - 14, x1 - x0, 28);
  }
  // парки: тёмная трава, аллеи по кругу, пруд
  for (const pk of SPECIAL.parks) { if (pk.x1 < L || pk.x0 > Rr || pk.y1 < Tt || pk.y0 > B) continue; const cx = (pk.x0 + pk.x1) / 2, cy = (pk.y0 + pk.y1) / 2;
    ctx.fillStyle = 'rgba(10,70,30,.28)'; ctx.fillRect(pk.x0, pk.y0, pk.x1 - pk.x0, pk.y1 - pk.y0);
    ctx.strokeStyle = 'rgba(205,190,140,.85)'; ctx.lineWidth = 22; ctx.strokeRect(pk.x0 + 40, pk.y0 + 40, pk.x1 - pk.x0 - 80, pk.y1 - pk.y0 - 80); ctx.beginPath(); ctx.moveTo(pk.x0 + 40, pk.y0 + 40); ctx.lineTo(pk.x1 - 40, pk.y1 - 40); ctx.moveTo(pk.x1 - 40, pk.y0 + 40); ctx.lineTo(pk.x0 + 40, pk.y1 - 40); ctx.stroke();
    ctx.fillStyle = '#7bb8e0'; ctx.strokeStyle = '#c9b98a'; ctx.lineWidth = 10; ctx.beginPath(); ctx.ellipse(cx, cy, 110, 78, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(cx - 30, cy - 22, 34, 12, -0.3, 0, 7); ctx.fill(); }
  // тротуары, дороги (разной ширины и вида)
  ctx.fillStyle = GFX.walk;
  HY.forEach((y, k) => { const hw = HWID[k]; if (y + hw / 2 + SW < Tt || y - hw / 2 - SW > B) return; ctx.fillRect(L, y - hw / 2 - SW, w, hw + SW * 2); });
  VX.forEach((x, k) => { const vw = VWID[k]; if (x + vw / 2 + SW < L || x - vw / 2 - SW > Rr) return; ctx.fillRect(x - vw / 2 - SW, Tt, vw + SW * 2, h); });
  const road = (rx, ry, rw, rh, tint) => { ctx.fillStyle = GFX.asph; ctx.fillRect(rx, ry, rw, rh); if (tint) { ctx.fillStyle = tint; ctx.fillRect(rx, ry, rw, rh); } };
  HY.forEach((y, k) => { const hw = HWID[k]; if (y + hw / 2 < Tt || y - hw / 2 > B) return; road(L, y - hw / 2, w, hw, HTINT[k]); });
  VX.forEach((x, k) => { const vw = VWID[k]; if (x + vw / 2 < L || x - vw / 2 > Rr) return; road(x - vw / 2, Tt, vw, h, VTINT[k]); });
  // бордюры
  ctx.strokeStyle = 'rgba(0,0,0,.28)'; ctx.lineWidth = 3; ctx.beginPath();
  HY.forEach((y, k) => { const hw = HWID[k] / 2; if (y + hw + 6 < Tt || y - hw - 6 > B) return; for (const [a, b] of GFX.gapsX) { if (b < L || a > Rr) continue; ctx.moveTo(a, y - hw); ctx.lineTo(b, y - hw); ctx.moveTo(a, y + hw); ctx.lineTo(b, y + hw); } });
  VX.forEach((x, k) => { const vw = VWID[k] / 2; if (x + vw + 6 < L || x - vw - 6 > Rr) return; for (const [a, b] of GFX.gapsY) { if (b < Tt || a > B) continue; ctx.moveTo(x - vw, a); ctx.lineTo(x - vw, b); ctx.moveTo(x + vw, a); ctx.lineTo(x + vw, b); } });
  ctx.stroke();
  // разметка: у узких переулков её нет, у обычных — белые края и жёлтый пунктир, у проспекта — газон посередине
  ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 2.5; ctx.beginPath();
  HY.forEach((y, k) => { if (HWID[k] <= 210) return; const hw = HWID[k] / 2 - 7; if (y + hw + 6 < Tt || y - hw - 6 > B) return; for (const [a, b] of GFX.gapsX) { if (b < L || a > Rr) continue; ctx.moveTo(a, y - hw); ctx.lineTo(b, y - hw); ctx.moveTo(a, y + hw); ctx.lineTo(b, y + hw); } });
  VX.forEach((x, k) => { if (VWID[k] <= 210) return; const vw = VWID[k] / 2 - 7; if (x + vw + 6 < L || x - vw - 6 > Rr) return; for (const [a, b] of GFX.gapsY) { if (b < Tt || a > B) continue; ctx.moveTo(x - vw, a); ctx.lineTo(x - vw, b); ctx.moveTo(x + vw, a); ctx.lineTo(x + vw, b); } });
  ctx.stroke();
  ctx.strokeStyle = '#e8d34a'; ctx.lineWidth = 4; ctx.setLineDash([36, 28]); ctx.beginPath();
  HY.forEach((y, k) => { if (HWID[k] <= 210 || HWID[k] >= 350 || y < Tt - 10 || y > B + 10) return; for (const [a, b] of GFX.gapsX) { if (b < L || a > Rr) continue; ctx.moveTo(a, y); ctx.lineTo(b, y); } });
  VX.forEach((x, k) => { if (VWID[k] <= 210 || VWID[k] >= 350 || x < L - 10 || x > Rr + 10) return; for (const [a, b] of GFX.gapsY) { if (b < Tt || a > B) continue; ctx.moveTo(x, a); ctx.lineTo(x, b); } });
  ctx.stroke(); ctx.setLineDash([]);
  // газон-разделитель на проспектах
  HY.forEach((y, k) => { if (HWID[k] < 350 || y < Tt - 30 || y > B + 30) return; for (const [a, b] of GFX.gapsX) { if (b < L || a > Rr) continue; ctx.fillStyle = '#c9c3b0'; ctx.fillRect(a, y - 17, b - a, 34); ctx.fillStyle = GFX.grass; ctx.fillRect(a, y - 12, b - a, 24); } });
  VX.forEach((x, k) => { if (VWID[k] < 350 || x < L - 30 || x > Rr + 30) return; for (const [a, b] of GFX.gapsY) { if (b < Tt || a > B) continue; ctx.fillStyle = '#c9c3b0'; ctx.fillRect(x - 17, a, 34, b - a); ctx.fillStyle = GFX.grass; ctx.fillRect(x - 12, a, 24, b - a); } });
  // зебры на сторонах перекрёстков
  ctx.fillStyle = 'rgba(255,255,255,.82)';
  VX.forEach((vx, i) => HY.forEach((hy, k) => {
    const hw = HWID[k] / 2, vw = VWID[i] / 2; if (Math.abs(vx - (L + Rr) / 2) > w || Math.abs(hy - (Tt + B) / 2) > h) return;
    for (let q = -Math.floor((vw - 10) / 22); q <= Math.floor((vw - 10) / 22); q++) { const sx = vx + q * 22 - 4; ctx.fillRect(sx, hy - hw - 30, 8, 24); ctx.fillRect(sx, hy + hw + 6, 8, 24); }
    for (let q = -Math.floor((hw - 10) / 22); q <= Math.floor((hw - 10) / 22); q++) { const sy = hy + q * 22 - 4; ctx.fillRect(vx - vw - 30, sy, 24, 8); ctx.fillRect(vx + vw + 6, sy, 24, 8); }
  }));
  // скамейки
  for (const b of BENCHES) { if (b.x < L - 60 || b.x > Rr + 60 || b.y < Tt - 60 || b.y > B + 60) continue; ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.fillRect(b.x - 22, b.y - 3, 52, 18); ctx.fillStyle = '#5a3d22'; ctx.fillRect(b.x - 24, b.y - 8, 48, 16); ctx.fillStyle = '#9a6d3c'; ctx.fillRect(b.x - 24, b.y - 12, 48, 5); ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fillRect(b.x - 24, b.y - 12, 48, 1.5); }
  // пляжная полоса поверх краёв дорог и дворов
  ctx.strokeStyle = GFX.sand; ctx.lineWidth = 130; ctx.stroke(cp);
  ctx.strokeStyle = 'rgba(150,110,40,.16)'; ctx.lineWidth = 18; ctx.stroke(cp);
  ctx.restore();
}

/* ---------- чанки статичной земли (кэш): рисуем один раз, дальше — drawImage ---------- */
const CH = 512, CHM = 2, CHMAX = 36; GFX.chunks = new Map();
function getChunk(ix, iy, make) {
  const key = ix + ',' + iy; let c = GFX.chunks.get(key);
  if (c) { GFX.chunks.delete(key); GFX.chunks.set(key, c); return c; }
  if (!make) return null;
  c = document.createElement('canvas'); c.width = c.height = CH + CHM * 2; const x = c.getContext('2d');
  x.translate(-(ix * CH - CHM), -(iy * CH - CHM));
  groundStatic(x, ix * CH - CHM, iy * CH - CHM, ix * CH + CH + CHM, iy * CH + CH + CHM);
  const cx0 = ix * CH - CHM, cy0 = iy * CH - CHM, cx1 = cx0 + CH + CHM * 2, cy1 = cy0 + CH + CHM * 2;
  for (const b of BUILDINGS) { const sh = bHeight(b) * 0.55; if (b.x + b.w + sh + 20 < cx0 || b.x - 20 > cx1 || b.y + b.h + sh + 20 < cy0 || b.y - 20 > cy1) continue; bldShadow(x, b); }
  GFX.chunks.set(key, c); if (GFX.chunks.size > CHMAX) GFX.chunks.delete(GFX.chunks.keys().next().value);
  return c;
}
function drawGround(L, Tt, Rr, B) {
  initGfx();
  ctx.fillStyle = '#1f6aa8'; ctx.fillRect(L - 4, Tt - 4, Rr - L + 8, B - Tt + 8);
  const lx0 = ISL.x0 - 360, lx1 = ISL.x1 + 360, ly0 = ISL.y0 - 360, ly1 = ISL.y1 + 360;
  const ix0 = Math.floor(Math.max(L, lx0) / CH), ix1 = Math.floor(Math.min(Rr, lx1) / CH), iy0 = Math.floor(Math.max(Tt, ly0) / CH), iy1 = Math.floor(Math.min(B, ly1) / CH);
  for (let iy = iy0; iy <= iy1; iy++) for (let ix = ix0; ix <= ix1; ix++) { const c = getChunk(ix, iy, true); ctx.drawImage(c, ix * CH - CHM, iy * CH - CHM); }
  // подгружаем соседний чанк заранее (не больше одного за кадр), чтобы не было скачков при езде
  const ex = (Rr - L) * 0.3, ey = (B - Tt) * 0.3, jx0 = Math.floor(Math.max(L - ex, lx0) / CH), jx1 = Math.floor(Math.min(Rr + ex, lx1) / CH), jy0 = Math.floor(Math.max(Tt - ey, ly0) / CH), jy1 = Math.floor(Math.min(B + ey, ly1) / CH);
  outer: for (let iy = jy0; iy <= jy1; iy++) for (let ix = jx0; ix <= jx1; ix++) if (!GFX.chunks.has(ix + ',' + iy)) { getChunk(ix, iy, true); break outer; }
  // волны (только на воде) и пена прибоя
  const X0 = ISL.x0, X1 = ISL.x1, Y0 = ISL.y0, Y1 = ISL.y1;
  ctx.strokeStyle = 'rgba(255,255,255,.2)'; ctx.lineWidth = 3; ctx.beginPath();
  for (let y = Math.floor(Tt / 90) * 90; y < B; y += 90) for (let x = Math.floor(L / 140) * 140; x < Rr; x += 140) { if (landSDF(x, y) > -90) continue; const o = Math.sin(T * 0.8 + x * 0.01 + y * 0.02) * 10; ctx.moveTo(x + o, y); ctx.quadraticCurveTo(x + 20 + o, y - 8, x + 40 + o, y); }
  ctx.stroke();
  ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,' + (0.5 + Math.sin(T * 1.3) * 0.12).toFixed(2) + ')'; ctx.lineWidth = 8; ctx.setLineDash([70, 34]); ctx.lineDashOffset = -T * 22; ctx.lineJoin = 'round'; ctx.stroke(coastPath()); ctx.restore();
}

/* ---------- здания (статичная часть — в кэш) ---------- */
const BSC = 1.25, BPAD = 26;
function shade(hex, k) { const n = parseInt(hex.slice(1), 16); const f = v => Math.max(0, Math.min(255, Math.round(v * k))); return 'rgb(' + f(n >> 16) + ',' + f((n >> 8) & 255) + ',' + f(n & 255) + ')'; }
function winLit(b, i) { return ((b.id * 7 + i * 13) % 5) < 3; }
function buildCache(b) {
  const k = KIND[b.kind], w = b.w, h = b.h, wallH = 0;
  const cv = document.createElement('canvas'); cv.width = Math.ceil((w + BPAD * 2) * BSC); cv.height = Math.ceil((h + BPAD * 2) * BSC); const c = cv.getContext('2d');
  c.scale(BSC, BSC); c.translate(BPAD, BPAD);
  // крыша
  const rh = h - wallH; g = c.createLinearGradient(0, 0, w, rh); g.addColorStop(0, shade(k.roof, 1.1)); g.addColorStop(1, shade(k.roof, 0.9)); c.fillStyle = g; c.fillRect(0, 0, w, rh);
  if (b.kind === 'hrush') {
    c.strokeStyle = 'rgba(0,0,0,.16)'; c.lineWidth = 2; for (let px = 60; px < w; px += 60) { c.beginPath(); c.moveTo(px, 0); c.lineTo(px, rh); c.stroke(); }
    c.strokeStyle = 'rgba(0,0,0,.10)'; c.lineWidth = 1; for (let py = 20; py < rh; py += 20) { c.beginPath(); c.moveTo(0, py); c.lineTo(w, py); c.stroke(); }
    c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(24, 24, 24, 24); c.fillStyle = '#8d9096'; c.fillRect(20, 20, 24, 24); c.fillStyle = '#b9bcc2'; c.fillRect(20, 20, 24, 4); c.fillStyle = '#4a4d52'; c.beginPath(); c.arc(32, 32, 7, 0, 7); c.fill();
    c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(w - 46, 28, 28, 20); c.fillStyle = '#7d7f85'; c.fillRect(w - 50, 24, 28, 18); c.fillStyle = '#a7aab0'; c.fillRect(w - 50, 24, 28, 4);
    c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.arc(w - 86, 46, 13, 0, 7); c.fill(); c.fillStyle = '#e6e8ea'; c.beginPath(); c.arc(w - 90, 40, 13, 0, 7); c.fill(); c.strokeStyle = '#9aa0a6'; c.lineWidth = 2; c.stroke(); c.fillStyle = '#9aa0a6'; c.beginPath(); c.arc(w - 90, 40, 3, 0, 7); c.fill();
  } else if (b.kind === 'house') {
    c.fillStyle = 'rgba(255,255,255,.10)'; c.fillRect(0, 0, w, rh / 2); c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(0, rh / 2, w, rh / 2);
    c.strokeStyle = 'rgba(0,0,0,.22)'; c.lineWidth = 2; for (let py = 14; py < rh; py += 18) { c.beginPath(); c.moveTo(0, py); c.lineTo(w, py); c.stroke(); }
    c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, rh / 2); c.lineTo(w, rh / 2); c.stroke();
    c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(w - 56, 18, 22, 30); c.fillStyle = '#6b4636'; c.fillRect(w - 60, 14, 22, 30); c.fillStyle = '#8a604b'; c.fillRect(w - 60, 14, 22, 5); c.fillStyle = '#2a1a12'; c.fillRect(w - 55, 20, 12, 12);
  } else {
    c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(0, 0, w, rh / 2);
    c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(w - 66, 14, 40, 28); c.fillStyle = '#8c9298'; c.fillRect(w - 70, 10, 40, 26); c.fillStyle = '#4c5056'; c.beginPath(); c.arc(w - 50, 23, 9, 0, 7); c.fill(); c.strokeStyle = '#c9ccd0'; c.lineWidth = 2; c.stroke();
    c.fillStyle = 'rgba(180,220,255,.5)'; c.fillRect(18, 14, 30, 20); c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 2; c.strokeRect(18, 14, 30, 20);
  }
  // парапет: светлая кромка сверху/слева, тёмная снизу/справа
  c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(0, 0, w, 4); c.fillRect(0, 0, 4, rh);
  c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(0, rh - 4, w, 4); c.fillRect(w - 4, 0, 4, rh);
  c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 3; c.strokeRect(0, 0, w, h);
  // вывеска
  const mid = rh / 2, ic = { shop: 'cart', cafe: 'burger', pharm: 'pill', bank: 'bank', gun: 'gun', police: 'cop', pvz: 'box', hrush: 'house', house: 'house' }[b.kind];
  c.textAlign = 'center'; c.textBaseline = 'middle';
  const hasLogo = b.kind === 'bank' && IMG.sber && IMG.sber.width;
  if (hasLogo) { const lw = Math.min(w - 30, 240), lh = lw * 150 / 420; c.drawImage(IMG.sber, w / 2 - lw / 2, mid - lh / 2, lw, lh); }
  else if (b.kind === 'hrush' || b.kind === 'house') { c.fillStyle = 'rgba(0,0,0,.6)'; c.font = '700 22px system-ui'; c.fillText((b.kind === 'hrush' ? 'Хрущёвка' : 'Дом') + ' №' + b.num, w / 2, mid - 6); c.font = '600 15px system-ui'; c.fillText(b.addr, w / 2, mid + 18); }
  else {
    c.fillStyle = '#fff'; c.font = '800 24px system-ui'; c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 4; c.lineJoin = 'round';
    const t = b.kind === 'pvz' ? 'ПВЗ «Дикие сливы»' : b.kind === 'gun' ? 'ОРУЖЕЙНЫЙ «БАХ»' : b.kind === 'police' ? 'ПОЛИЦИЯ' : b.kind === 'shop' ? 'ПРОДУКТЫ' : b.kind === 'cafe' ? 'ШАУРМА' : b.kind === 'bank' ? 'СБЕБРАБАНК' : 'АПТЕКА';
    c.strokeText(t, w / 2 + 14, mid - 6); c.fillText(t, w / 2 + 14, mid - 6); const tw = c.measureText(t).width;
    c.font = '600 14px system-ui'; c.lineWidth = 3; c.strokeText(b.addr, w / 2, mid + 20); c.fillText(b.addr, w / 2, mid + 20);
    // иконка рисуется ниже (пиксельная, без сглаживания)
    c.imageSmoothingEnabled = false; const im = ICO[ic]; if (im) c.drawImage(im, Math.round(w / 2 - tw / 2 - 2 - 15), Math.round(mid - 6 - 15), 30, 30);
  }
  if (b.kind === 'pvz') { c.fillStyle = '#c58cff'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(24 + i * 22, 24, 8, 0, 7); c.fill(); c.beginPath(); c.arc(w - 24 - i * 22, 24, 8, 0, 7); c.fill(); } }
  cv.noLogoYet = (b.kind === 'bank' && !(IMG.sber && IMG.sber.width));
  return cv;
}
function bldCanvas(b) { let cv = GFX.bcache.get(b.id); if (!cv || cv.noLogoYet && IMG.sber && IMG.sber.width) { cv = buildCache(b); GFX.bcache.set(b.id, cv); } return cv; }

/* ---------- 2.5D: высота зданий, тени, стены с параллаксом ---------- */
const BH = { hrush: 120, house: 72, shop: 62, cafe: 58, pharm: 62, bank: 84, gun: 62, police: 82, pvz: 66 }, PK = 0.0008;
function bHeight(b) { if (b.hh === undefined) b.hh = (BH[b.kind] || 70) + (b.kind === 'hrush' ? (b.id % 3) * 22 : (b.id % 3) * 6); return b.hh; }
function bldShadow(x, b) {
  const H = bHeight(b), dx = H * 0.32, dy = H * 0.5, X = b.x, Y = b.y, w = b.w, h = b.h;
  x.fillStyle = 'rgba(10,15,30,.30)'; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + w, Y); x.lineTo(X + w + dx, Y + dy); x.lineTo(X + w + dx, Y + h + dy); x.lineTo(X + dx, Y + h + dy); x.lineTo(X, Y + h); x.closePath(); x.fill();
  x.fillStyle = 'rgba(0,0,0,.22)'; x.fillRect(X - 3, Y - 3, w + 6, h + 6);
}
function wallTex(b, len, H) {   // прозрачная текстура окон (кэш)
  b._wt = b._wt || {}; const key = Math.round(len); if (b._wt[key]) return b._wt[key];
  const cv = document.createElement('canvas'), SC_ = 1.5; cv.width = Math.ceil(len * SC_); cv.height = Math.ceil(H * SC_); const c = cv.getContext('2d'); c.scale(SC_, SC_);
  const floors = Math.max(1, Math.round(H / 30)), fh = H / floors, shop = b.kind !== 'hrush' && b.kind !== 'house';
  for (let f = 0; f < floors; f++) {
    const y0 = f * fh, ground = f === floors - 1;
    c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, y0, len, 2);
    if (ground && shop) { c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(8, y0 + 6, len - 16, fh - 8); const g = c.createLinearGradient(0, y0 + 8, 0, y0 + fh - 2); g.addColorStop(0, '#d8eeff'); g.addColorStop(1, '#6fa5d0'); c.fillStyle = g; for (let wx = 10; wx < len - 20; wx += 44) c.fillRect(wx, y0 + 8, 40, fh - 12); continue; }
    for (let wx = 12, i = 0; wx < len - 20; wx += 30, i++) { c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(wx - 2, y0 + 5, 18, fh - 10); const g = c.createLinearGradient(0, y0 + 6, 0, y0 + fh - 6); g.addColorStop(0, '#cfe8ff'); g.addColorStop(1, '#7fb0d8'); c.fillStyle = g; c.fillRect(wx, y0 + 7, 14, fh - 14); if ((i + f) % 3 === 0) { c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(wx, y0 + 7, 14, 3); } }
  }
  b._wt[key] = cv; return cv;
}
function wallPath(A, B_, A2, B2) { ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B_[0], B_[1]); ctx.lineTo(B2[0], B2[1]); ctx.lineTo(A2[0], A2[1]); ctx.closePath(); }
// видимые стены здания: массив {A,B,A2,B2,len,sh}
function bWalls(b) {
  const H = bHeight(b), f = 1 + H * PK, cx = G.cam.x, cy = G.cam.y, x0 = b.x, y0 = b.y, x1 = b.x + b.w, y1 = b.y + b.h;
  const R = p => [cx + (p[0] - cx) * f, cy + (p[1] - cy) * f];
  const edges = [[[x0, y1], [x1, y1], 1, 0.0, 0, 1, 0.82], [[x1, y0], [x0, y0], 1, 0, 0, -1, 1.0], [[x1, y1], [x1, y0], 1, 0, 1, 0, 0.7], [[x0, y0], [x0, y1], 1, 0, -1, 0, 0.92]];
  const out = [];
  for (const e of edges) { const A = e[0], B_ = e[1], mx = (A[0] + B_[0]) / 2, my = (A[1] + B_[1]) / 2; if (e[4] * (cx - mx) + e[5] * (cy - my) <= 0) continue; out.push({ A, B: B_, A2: R(A), B2: R(B_), len: Math.hypot(B_[0] - A[0], B_[1] - A[1]), sh: e[6] }); }
  return out;
}
function drawBuilding3D(b) {
  const H = bHeight(b), f = 1 + H * PK, k = KIND[b.kind], cx = G.cam.x, cy = G.cam.y;
  for (const w of bWalls(b)) {
    const g = ctx.createLinearGradient(w.A2[0], w.A2[1], w.A[0], w.A[1]); g.addColorStop(0, shade(k.wall, 1.05 * w.sh)); g.addColorStop(1, shade(k.wall, 0.7 * w.sh));
    ctx.fillStyle = g; wallPath(w.A, w.B, w.A2, w.B2); ctx.fill();
    ctx.save(); wallPath(w.A, w.B, w.A2, w.B2); ctx.clip();
    const tex = wallTex(b, w.len, H), ux = (w.B[0] - w.A[0]) / w.len, uy = (w.B[1] - w.A[1]) / w.len, vx = (w.A[0] - w.A2[0]) / H, vy = (w.A[1] - w.A2[1]) / H;
    ctx.transform(ux, uy, vx, vy, w.A2[0], w.A2[1]); ctx.globalAlpha = 0.5 + 0.5 * w.sh; ctx.drawImage(tex, 0, 0, tex.width, tex.height, 0, 0, w.len, H); ctx.restore();
    ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(w.A[0], w.A[1]); ctx.lineTo(w.B[0], w.B[1]); ctx.stroke();
  }
  const cv = bldCanvas(b), P_ = BPAD;
  const rx = cx + (b.x - cx) * f, ry = cy + (b.y - cy) * f;
  ctx.drawImage(cv, rx - P_ * f, ry - P_ * f, (b.w + P_ * 2) * f, (b.h + P_ * 2) * f);
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2; ctx.strokeRect(rx + 1, ry + 1, b.w * f - 2, b.h * f - 2);
}
function drawBuilding(b) {   // здание целиком запечено в чанк земли; тут только то, что меняется: дверь
  const d = b.door, opened = S.unlocked[b.id] || b.kind !== 'hrush' || b.isHome;
  // навес над дверью у магазинов
  if (b.kind !== 'hrush' && b.kind !== 'house') {
    const horiz = d.w > d.h; ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(d.x - 2, d.y - 2, d.w + 4, d.h + 4);
    for (let i = 0; i < (horiz ? 6 : 6); i++) { ctx.fillStyle = i % 2 ? '#fff' : '#d33a3a'; if (horiz) ctx.fillRect(d.x - 4 + i * (d.w + 8) / 6, d.y - 6, (d.w + 8) / 6, 7); else ctx.fillRect(d.x - 6, d.y - 4 + i * (d.h + 8) / 6, 7, (d.h + 8) / 6); }
  }
  ctx.fillStyle = b.kind === 'hrush' && !opened ? '#555b63' : '#5d3a1a'; ctx.fillRect(d.x, d.y, d.w, d.h);
  ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(d.x, d.y, d.w, 3); ctx.strokeStyle = '#111'; ctx.lineWidth = 2; ctx.strokeRect(d.x, d.y, d.w, d.h);
  if (b.kind === 'hrush') { ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.font = '700 13px system-ui'; ctx.fillText(b.mission && S.brokenDoor ? 'выбита' : (opened ? 'подъезд' : ''), d.x + d.w / 2, d.y + d.h / 2); if (!opened) drawIcon(ctx, 'lock', d.x + d.w / 2, d.y + d.h / 2, 22); }
  ctx.fillStyle = '#ffe45e'; ctx.beginPath(); ctx.arc(b.front.x, b.front.y, 5, 0, 7); ctx.fill();
  ctx.textBaseline = 'alphabetic';
}

/* ---------- следы шин, дым, нитро ---------- */
GFX.skids = []; GFX.puffs = []; let _puffT = 0;
function carFx(c, dt, hb) {
  const L = c.sp.len, W = c.sp.wid, fx = Math.cos(c.ang), fy = Math.sin(c.ang), sp = Math.abs(c.speed), slip = Math.abs(c.vl || 0);
  const skid = slip > 60 || (hb && sp > 130) || (c.brkOn && sp > 260);
  _puffT -= dt;
  for (const s of [-1, 1]) {
    const k = s < 0 ? 'skA' : 'skB', wx = c.x - fx * L * 0.3 - fy * s * W * 0.4, wy = c.y - fy * L * 0.3 + fx * s * W * 0.4;
    if (skid) { const l = c[k]; if (l && Math.hypot(wx - l.x, wy - l.y) < 70) { GFX.skids.push([l.x, l.y, wx, wy, T]); if (GFX.skids.length > 320) GFX.skids.shift(); } c[k] = { x: wx, y: wy };
      if (_puffT <= 0 && GFX.puffs.length < 140) GFX.puffs.push({ x: wx, y: wy, vx: (Math.random() - .5) * 30, vy: (Math.random() - .5) * 30, r: 7, t: T, life: 0.9, c: 'smoke' }); }
    else c[k] = null;
  }
  if (c.nitOn && GFX.puffs.length < 140) for (let i = 0; i < 2; i++) GFX.puffs.push({ x: c.x - fx * (L / 2 + 4), y: c.y - fy * (L / 2 + 4), vx: -fx * 120 + (Math.random() - .5) * 60, vy: -fy * 120 + (Math.random() - .5) * 60, r: 6, t: T, life: 0.3, c: 'fire' });
  if (_puffT <= 0) _puffT = 0.045;
}
function drawSkids(L, Tt, Rr, B) {
  const sk = GFX.skids; while (sk.length && T - sk[0][4] > 9) sk.shift();
  ctx.lineCap = 'round'; ctx.lineWidth = 5;
  for (const s of sk) { if (s[0] < L - 20 || s[0] > Rr + 20 || s[1] < Tt - 20 || s[1] > B + 20) continue; ctx.strokeStyle = 'rgba(15,15,20,' + (0.42 * (1 - (T - s[4]) / 9)).toFixed(3) + ')'; ctx.beginPath(); ctx.moveTo(s[0], s[1]); ctx.lineTo(s[2], s[3]); ctx.stroke(); }
  ctx.lineCap = 'butt';
}
function drawPuffs(L, Tt, Rr, B) {
  const ps = GFX.puffs; for (let i = ps.length - 1; i >= 0; i--) if (T - ps[i].t > ps[i].life) ps.splice(i, 1);
  for (const p of ps) { const a = (T - p.t) / p.life; const x = p.x + p.vx * (T - p.t), y = p.y + p.vy * (T - p.t); if (x < L - 40 || x > Rr + 40 || y < Tt - 40 || y > B + 40) continue;
    if (p.c === 'fire') { ctx.fillStyle = 'rgba(255,' + Math.round(210 - 150 * a) + ',60,' + (0.9 * (1 - a)).toFixed(2) + ')'; ctx.beginPath(); ctx.arc(x, y, p.r * (1 - a * .5), 0, 7); ctx.fill(); }
    else { ctx.fillStyle = 'rgba(225,225,230,' + (0.45 * (1 - a)).toFixed(2) + ')'; ctx.beginPath(); ctx.arc(x, y, p.r + a * 16, 0, 7); ctx.fill(); } }
}

/* ---------- машины: поворот колёс, стоп-сигналы, огни, нитро, дверь, табло скорости ---------- */
function drawCar(c) {
  const sp = c.sp, L = sp.len, W = sp.wid, str = c.str || 0; ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.ang);
  ctx.fillStyle = 'rgba(0,0,0,.28)'; roundRect(-L / 2 + 5, -W / 2 + 7, L, W, 9); ctx.fill();
  if (c.nitOn) { const f = 22 + Math.random() * 12; ctx.fillStyle = '#ff9a2a'; ctx.beginPath(); ctx.moveTo(-L / 2, -7); ctx.lineTo(-L / 2 - f, 0); ctx.lineTo(-L / 2, 7); ctx.fill(); ctx.fillStyle = '#fff3a0'; ctx.beginPath(); ctx.moveTo(-L / 2, -3.5); ctx.lineTo(-L / 2 - f * 0.55, 0); ctx.lineTo(-L / 2, 3.5); ctx.fill(); }
  // колёса: передние поворачиваются
  if (c.type === 7) { c.roll = (c.roll || 0) + c.speed * 0.02 * (1 / 60); const gi = IMG.granny; for (const s of [-1, 1]) for (const fx of [-0.3, 0.3]) { ctx.save(); ctx.translate(L * fx, s * (W / 2 + 3)); if (fx > 0) ctx.rotate(str * 0.5); ctx.fillStyle = '#2a1a1a'; ctx.beginPath(); ctx.arc(0, 0, 15, 0, 7); ctx.fill(); ctx.rotate(c.roll * (s > 0 ? 1 : 1)); if (gi && gi.width) ctx.drawImage(gi, -13, -13, 26, 26); ctx.restore(); } }
  else ctx.fillStyle = '#16161c'; if (c.type !== 7) for (const s of [-1, 1]) { ctx.fillRect(-L * 0.27 - 8, s * (W / 2) - 2.5 + (s > 0 ? -1 : 1) * 0, 16, 5); ctx.save(); ctx.translate(L * 0.27, s * W / 2); ctx.rotate(str * 0.5); ctx.fillRect(-8, -2.5, 16, 5); ctx.restore(); }
  ctx.translate(0, clamp(str * c.speed * 0.012, -3, 3));   // крен кузова
  { const sx = (c.x - G.cam.x) * 0.012, sy = (c.y - G.cam.y) * 0.012 - 3, ca = Math.cos(c.ang), sa = Math.sin(c.ang), lx = sx * ca + sy * sa, ly = -sx * sa + sy * ca;   // 2.5D: борт и крыша
    ctx.fillStyle = '#0d0d12'; roundRect(-L / 2, -W / 2, L, W, 9); ctx.fill();
    ctx.fillStyle = shade(c.col.length === 7 ? c.col : '#888888', 0.55); roundRect(-L / 2 + lx * 0.5, -W / 2 + ly * 0.5, L, W, 9); ctx.fill();
    ctx.translate(lx, ly); }
  if (c.type === 7) { // шипы по периметру
    ctx.fillStyle = '#c9ced4'; ctx.strokeStyle = '#2a2d31'; ctx.lineWidth = 1;
    const spike = (x, y, nx, ny, w) => { ctx.beginPath(); ctx.moveTo(x - ny * w, y + nx * w); ctx.lineTo(x + nx * 15, y + ny * 15); ctx.lineTo(x + ny * w, y - nx * w); ctx.closePath(); ctx.fill(); ctx.stroke(); };
    for (let i = 0; i < 7; i++) { const x = -L / 2 + 10 + i * (L - 20) / 6; spike(x, -W / 2, 0, -1, 5); spike(x, W / 2, 0, 1, 5); }
    for (let i = 0; i < 4; i++) { const y = -W / 2 + 10 + i * (W - 20) / 3; spike(L / 2, y, 1, 0, 5); spike(-L / 2, y, -1, 0, 5); }
    spike(L / 2 + 6, 0, 1, 0, 8);
  }
  ctx.fillStyle = c.col; roundRect(-L / 2, -W / 2, L, W, 9); ctx.fill();
  if (c.type === 7) { ctx.fillStyle = 'rgba(255,255,255,.12)'; for (let i = 0; i < 4; i++) ctx.fillRect(-L * 0.45 + i * L * 0.23, -W / 2 + 3, L * 0.2, W - 6); ctx.fillStyle = '#3a3e44'; for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(-L * 0.36 + i * L * 0.24, s * (W / 2 - 5), 2.2, 0, 7); ctx.fill(); } ctx.fillStyle = '#1a1c20'; ctx.fillRect(L * 0.18, -W / 2 + 6, 6, W - 12); }
  ctx.fillStyle = 'rgba(255,255,255,.18)'; roundRect(-L / 2 + 3, -W / 2 + 2, L - 6, W * 0.32, 6); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.2)'; roundRect(-L / 2 + 3, W / 2 - W * 0.3, L - 6, W * 0.28, 6); ctx.fill();
  ctx.fillStyle = 'rgba(15,25,45,.85)'; roundRect(-L * 0.12, -W / 2 + 4, L * 0.36, W - 8, 5); ctx.fill();
  ctx.fillStyle = 'rgba(160,200,240,.35)'; ctx.beginPath(); ctx.moveTo(L * 0.14, -W / 2 + 5); ctx.lineTo(L * 0.22, -W / 2 + 5); ctx.lineTo(L * 0.08, W / 2 - 5); ctx.lineTo(-L * 0.02, W / 2 - 5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(15,25,45,.7)'; roundRect(-L * 0.42, -W / 2 + 5, L * 0.2, W - 10, 4); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.16)'; ctx.fillRect(-L * 0.2, -W / 2 + 2, L * 0.08, W - 4);
  ctx.fillStyle = '#fff6b0'; ctx.fillRect(L / 2 - 5, -W / 2 + 3, 5, 8); ctx.fillRect(L / 2 - 5, W / 2 - 11, 5, 8);
  const rev = c.speed < -8; ctx.fillStyle = c.brkOn ? '#ff3030' : rev ? '#ffffff' : '#9a1226'; ctx.fillRect(-L / 2, -W / 2 + 3, 3, 8); ctx.fillRect(-L / 2, W / 2 - 11, 3, 8);
  if (c.brkOn) { ctx.fillStyle = 'rgba(255,40,40,.35)'; ctx.fillRect(-L / 2 - 4, -W / 2 + 1, 5, W - 2); }
  if (c.type === 6) { ctx.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 4; i++) ctx.fillRect(-L * 0.3 + i * 18, -W / 2 + 3, 12, W - 6); }
  if (c.hp < 45) { ctx.fillStyle = 'rgba(40,40,40,.55)'; ctx.beginPath(); ctx.arc(L / 3, 0, 12 + Math.sin(T * 9) * 3, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(80,80,80,.35)'; ctx.beginPath(); ctx.arc(L / 3 - 10, Math.sin(T * 5) * 4, 8, 0, 7); ctx.fill(); }
  const dp = c.doorT !== undefined ? (T - c.doorT) / 0.5 : 2;   // дверь открывается при посадке/выходе
  if (dp >= 0 && dp < 1) { ctx.save(); ctx.translate(L * 0.16, -W / 2); ctx.rotate(Math.sin(dp * Math.PI) * 1.15); ctx.fillStyle = c.col; ctx.fillRect(-L * 0.26, -2, L * 0.26, 4); ctx.fillStyle = 'rgba(15,25,45,.8)'; ctx.fillRect(-L * 0.2, -1, L * 0.14, 2); ctx.restore(); }
  ctx.restore();
  if (c === P.car) {   // табло: здоровье и скорость
    const kmh = Math.round(Math.abs(c.speed) * 0.25), bx = c.x - 62, by = c.y - Math.max(L, W) / 2 - 48, hp = clamp(c.hp / (c.sp.hp || 100), 0, 1);
    ctx.fillStyle = 'rgba(10,20,35,.78)'; roundRect(bx, by, 124, 30, 8); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.fillRect(bx + 6, by + 19, 112, 5); ctx.fillStyle = hp > 0.5 ? '#3ddc84' : hp > 0.25 ? '#ffc23a' : '#ff4d4d'; ctx.fillRect(bx + 6, by + 19, 112 * hp, 5);
    ctx.fillStyle = '#4aa8ff'; ctx.fillRect(bx + 6, by + 26, 112 * clamp(c.nit === undefined ? 1 : c.nit, 0, 1), 2);
    ctx.fillStyle = '#fff'; ctx.font = '700 11px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText(Math.max(0, Math.round(c.hp)) + '/' + (c.sp.hp || 100) + ' · ' + kmh + ' км/ч', c.x, by + 14);
  }
}

/* ---------- деревья ---------- */
function drawTree(t) {
  const r = t.r, cols = [['#2a6f2d', '#2f7d32', '#4a9c4c'], ['#33803a', '#3a8f3d', '#5bb05c'], ['#245f40', '#2a6f4a', '#478f69']][t.c];
  const ox = (t.x - G.cam.x) * 0.035, oy = (t.y - G.cam.y) * 0.035 - 3;
  ctx.fillStyle = 'rgba(10,15,30,.28)'; ctx.beginPath(); ctx.ellipse(t.x + r * 0.55, t.y + r * 0.45, r * 1.15, r * 0.8, 0.5, 0, 7); ctx.fill();
  ctx.strokeStyle = '#4a3220'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(t.x, t.y + 2); ctx.lineTo(t.x + ox * 0.6, t.y - r * 0.5 + oy * 0.6); ctx.stroke();
  const cx = t.x + ox, cy = t.y - r * 0.6 + oy;
  ctx.fillStyle = cols[0]; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
  ctx.fillStyle = cols[1]; ctx.beginPath(); ctx.arc(cx - r * .12 + ox * 0.15, cy - r * .12 + oy * 0.15, r * .8, 0, 7); ctx.fill();
  ctx.fillStyle = cols[2]; ctx.beginPath(); ctx.arc(cx - r * .3 + ox * 0.3, cy - r * .35 + oy * 0.3, r * .45, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.beginPath(); ctx.arc(cx - r * .38 + ox * 0.3, cy - r * .45 + oy * 0.3, r * .2, 0, 7); ctx.fill();
}

/* ---------- освещение: закат, ночь, фонари, фары, окна, виньетка ---------- */
function drawLighting(L, Tt, Rr, B) {
  const { dark, warm } = lightLevel(), a = dark * 0.6;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (warm > 0.01) { ctx.fillStyle = 'rgba(255,130,40,' + (0.14 * warm) + ')'; ctx.fillRect(0, 0, VW, VH); }
  if (a > 0.01) {
    ctx.fillStyle = 'rgba(6,10,52,' + a + ')'; ctx.fillRect(0, 0, VW, VH);
    // огни рисуем в мировых координатах поверх затемнения (аддитивно)
    ctx.setTransform(DPR * G.zoom, 0, 0, DPR * G.zoom, G._tx, G._ty); ctx.globalCompositeOperation = 'lighter';
    const k = Math.min(1, dark * 1.3);
    ctx.globalAlpha = 0.55 * k;
    for (const l of GFX.lamps) { if (l.x < L - 140 || l.x > Rr + 140 || l.y < Tt - 140 || l.y > B + 140) continue; ctx.drawImage(GFX.glowW, l.x - 110, l.y - 110, 220, 220); }
    ctx.globalAlpha = 0.5 * k;
    for (const b of BUILDINGS) { if (b.x + b.w < L - 40 || b.x > Rr + 40 || b.y + b.h < Tt - 40 || b.y > B + 40) continue; const wallH = 30;
      let i = 0; ctx.fillStyle = 'rgba(255,205,100,.75)'; for (let wx = b.x + 14; wx < b.x + b.w - 24; wx += 36, i++) if (b.kind === 'hrush' || b.kind === 'house' ? winLit(b, i) : true) ctx.fillRect(wx, b.y + b.h - wallH + 8, 18, 14);
      if (b.kind !== 'hrush' && b.kind !== 'house') ctx.drawImage(GFX.glowW, b.x + b.w / 2 - b.w * 0.5, b.y + b.h - wallH - 60, b.w, 120);
      const d = b.door; ctx.drawImage(GFX.glowW, d.x + d.w / 2 - 36, d.y + d.h / 2 - 36, 72, 72); }
    ctx.globalAlpha = 0.9 * k;
    for (const c of G.cars) { if (c.dead || c.x < L - 200 || c.x > Rr + 200 || c.y < Tt - 200 || c.y > B + 200) continue; if (!c.ai && c !== P.car && Math.abs(c.speed || 0) < 5 && !c.lights) continue;
      const ca = Math.cos(c.ang), sa = Math.sin(c.ang), fl = c.sp.len / 2 + 70, sd = c.sp.wid / 2 - 6;
      ctx.save(); ctx.translate(c.x + ca * (c.sp.len / 2 - 4), c.y + sa * (c.sp.len / 2 - 4)); ctx.rotate(c.ang); ctx.globalAlpha = 0.85 * k; ctx.drawImage(GFX.cone, 0, -100, 320, 200); ctx.restore(); ctx.globalAlpha = 0.9 * k;
      for (const s of [-1, 1]) ctx.drawImage(GFX.glowC, c.x + ca * fl - sa * sd * s - 75, c.y + sa * fl + ca * sd * s - 75, 150, 150);
      ctx.globalAlpha = 0.5 * k; for (const s of [-1, 1]) ctx.drawImage(GFX.glowR, c.x - ca * (c.sp.len / 2 + 6) - sa * sd * s - 18, c.y - sa * (c.sp.len / 2 + 6) + ca * sd * s - 18, 36, 36); ctx.globalAlpha = 0.9 * k; }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
}
