/* ===== Декорации и массовка к миссиям: сцена с толпой, пирс, пляж, банкомат, парад ===== */
const SCEN = [], SCEN_ST = {};
const nvIs = (arc, i) => { try { const n = NV(); return n && n.arc === arc && n.i === i && !n.done && (S.q === 'nv' || S.q === 'nv_wait'); } catch (e) { return false; } };
const scOK = (x, y) => landSDF(x, y) > 14 && !inBuilding(x, y, 16);
function scPed(kind, x, y, o) {
  o = o || {}; let px = x, py = y; for (let t = 0; t < 10 && !scOK(px, py); t++) { px = x + rnd(-60, 60); py = y + rnd(-40, 40); }
  const p = mkPed(kind, px, py); p.static = true; p.scene = true; p.cash = 0; p.face = o.face || (Math.random() < 0.5 ? 1 : -1); p.talk = !!o.talk; p.cheer = !!o.cheer;
  if (o.tag) p.tag = o.tag; if (o.say) { p.bubble = o.say; p.bubT = 5; p.keep = true; } if (o.hp) p.hp = o.hp; if (o.invul) { p.invul = true; p.hp = 1e9; }
  G.peds.push(p); return p;
}
const CHEER = ['Ура!', 'Давай!', 'Огонь!', 'Ещё!', 'Слива!', 'Жги!'];

/* --- 1. Концерт на улице Дыни (ветка «Блогер», финал) --- */
SCEN.push({ id: 'stage', when: () => nvIs('B', 4), pos: () => nvPos('meet'),
  spawn(c) {
    const out = []; const rows = [[6, 90], [7, 135], [6, 180], [5, 225]];
    rows.forEach(([n, dy], r) => { for (let i = 0; i < n; i++) { const x = c.x + (i - (n - 1) / 2) * 62 + rnd(-10, 10); out.push(scPed(Math.random() < 0.5 ? 'man' : 'woman', x, c.y + dy + rnd(-8, 8), { talk: true, cheer: true })); } });
    out.push(scPed('grandma', c.x - 190, c.y + 110, { talk: true, say: 'Мой внучок!', invul: true, tag: 'Бабушка' }));
    out.push(scPed('type2', c.x + 110, c.y - 20, { talk: true, invul: true, say: 'Я тоже умею!', tag: 'Тип 2' }));
    return out;
  },
  draw(list, c, T0) {
    list.push({ y: c.y - 900, f: () => { ctx.save(); ctx.translate(c.x, c.y);
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(-176, -64, 356, 104);
      ctx.fillStyle = '#8a5a2b'; ctx.fillRect(-170, -70, 340, 96); ctx.fillStyle = '#a8703a'; for (let i = -170; i < 170; i += 34) ctx.fillRect(i + 1, -70, 32, 96);
      ctx.fillStyle = '#5a3a1a'; ctx.fillRect(-170, 26, 340, 14); ctx.strokeStyle = '#2a1608'; ctx.lineWidth = 3; ctx.strokeRect(-170, -70, 340, 110);
      ctx.fillStyle = '#c4122f'; ctx.fillRect(-60, 26, 120, 14); ctx.restore(); } });
    list.push({ y: c.y - 74, f: () => { ctx.save(); ctx.translate(c.x, c.y - 74);
      for (const s of [-1, 1]) { ctx.fillStyle = '#17171c'; ctx.fillRect(s * 150 - 26, -96, 52, 100); ctx.strokeStyle = '#555'; ctx.lineWidth = 2; ctx.strokeRect(s * 150 - 26, -96, 52, 100); ctx.fillStyle = '#2d2d36'; ctx.beginPath(); ctx.arc(s * 150, -62, 15, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(s * 150, -24, 11, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#222'; ctx.fillRect(-176, -126, 352, 8); ctx.fillRect(-176, -126, 6, 126); ctx.fillRect(170, -126, 6, 126);
      ctx.fillStyle = '#6b1fa8'; ctx.fillRect(-110, -118, 220, 44); ctx.strokeStyle = '#ffe45e'; ctx.lineWidth = 3; ctx.strokeRect(-110, -118, 220, 44);
      ctx.fillStyle = '#ffe45e'; ctx.font = '800 20px system-ui'; ctx.textAlign = 'center'; ctx.fillText('КОНЦЕРТ НА ДЫНЕ', 0, -90); ctx.font = '700 12px system-ui'; ctx.fillStyle = '#fff'; ctx.fillText('вход свободный · слив много', 0, -76);
      const cols = ['#ff3b6b', '#3bd4ff', '#ffe45e', '#7dff5a', '#c06bff']; ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 5; i++) { const lx = -140 + i * 70, a = Math.sin(T * 2 + i * 1.3) * 0.5; ctx.fillStyle = cols[i]; ctx.beginPath(); ctx.arc(lx, -122, 5, 0, 7); ctx.fill(); ctx.globalAlpha = 0.18; ctx.beginPath(); ctx.moveTo(lx, -120); ctx.lineTo(lx + Math.sin(a) * 160 - 40, 150); ctx.lineTo(lx + Math.sin(a) * 160 + 40, 150); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1; }
      ctx.restore(); } });
  } });

/* --- 2. Подписание на пирсе (ветка «Фиджи», финал) --- */
SCEN.push({ id: 'pier', when: () => nvIs('C', 4), pos: () => nvPos('pier'),
  spawn(c) {
    this.u = [];
    this.u.push(scPed('man', c.x - 75, c.y - 14, { face: 1, invul: true, tag: 'Инспектор', say: 'Подписывайте.' }));
    this.u.push(scPed('type1', c.x + 75, c.y - 14, { face: -1, invul: true, tag: 'Тип 1' }));
    this.u.push(scPed('type2', c.x + 48, c.y + 58, { face: -1, invul: true, tag: 'Тип 2', say: 'Подпиши уже!' }));
    this.u.push(this.gr = scPed('grandma', c.x - 45, c.y + 58, { face: 1, invul: true, tag: 'Бабушка', say: 'Зонтик — это важно.' }));
    this.u.push(scPed('cat', c.x + 4, c.y + 90, { invul: true, say: 'Мяу.' }));
    return this.u;
  },
  draw(list, c) {
    list.push({ y: c.y, f: () => { ctx.save(); ctx.translate(c.x, c.y); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(-42, 6, 90, 12);
      ctx.fillStyle = '#6a4220'; ctx.fillRect(-46, -18, 92, 30); ctx.fillStyle = '#8a5a2e'; ctx.fillRect(-46, -26, 92, 12); ctx.strokeStyle = '#2a1608'; ctx.lineWidth = 2; ctx.strokeRect(-46, -26, 92, 38);
      ctx.fillStyle = '#fff'; ctx.fillRect(-30, -24, 26, 16); ctx.fillRect(2, -22, 22, 14); ctx.fillStyle = '#c4122f'; ctx.fillRect(-26, -19, 14, 2); ctx.fillStyle = '#2a60d0'; ctx.fillRect(30, -20, 3, 12);
      ctx.restore(); } });
    if (this.gr && this.gr.alive) list.push({ y: this.gr.y + 3, f: () => { const g = this.gr; ctx.save(); ctx.translate(g.x, g.y - 100); ctx.fillStyle = '#d0344e'; ctx.beginPath(); ctx.arc(0, 0, 40, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#601020'; ctx.lineWidth = 2; ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 46); ctx.stroke(); ctx.restore(); } });
  } });

/* --- 3. Встреча с покупателем на пляже (ветка «Слива», 4 миссия) --- */
SCEN.push({ id: 'beachbuyer', when: () => nvIs('A', 3), pos: () => nvPos('beach'),
  spawn(c) {
    return [scPed('man', c.x, c.y, { face: 1, invul: true, tag: 'Покупатель (белый костюм)', say: 'Флешка с тобой?' }),
      scPed('type1', c.x + 230, c.y - 30, { face: -1, invul: true, say: '…' }), scPed('type2', c.x + 275, c.y + 8, { face: -1, invul: true, say: '(тихо)' })];
  },
  draw(list, c) {
    list.push({ y: c.y - 600, f: () => { ctx.save(); ctx.translate(c.x - 130, c.y + 40); ctx.fillStyle = '#e8644a'; ctx.fillRect(-30, 0, 60, 26); ctx.fillStyle = '#fff'; for (let i = -30; i < 30; i += 20) ctx.fillRect(i, 0, 10, 26); ctx.restore(); } });
    list.push({ y: c.y + 30, f: () => { ctx.save(); ctx.translate(c.x - 130, c.y + 40); ctx.strokeStyle = '#5a3a1a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(0, -90); ctx.stroke(); ctx.fillStyle = '#f2c63a'; ctx.beginPath(); ctx.arc(0, -90, 52, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#e8434a'; for (const a of [-0.6, 0.6]) { ctx.beginPath(); ctx.moveTo(0, -90); ctx.arc(0, -90, 52, Math.PI + 1.57 * (a < 0 ? 0.2 : 0.9), Math.PI + 1.57 * (a < 0 ? 0.55 : 1.25)); ctx.closePath(); ctx.fill(); } ctx.restore(); } });
    for (const dx of [215, 262, 300]) list.push({ y: c.y + 20 + (dx > 250 ? 30 : -20), f: () => { ctx.fillStyle = '#2f7a3a'; ctx.strokeStyle = '#173d1d'; ctx.lineWidth = 2; for (const [ox, oy, r] of [[0, 0, 26], [-18, 10, 20], [18, 10, 22]]) { ctx.beginPath(); ctx.arc(c.x + dx + ox, c.y + oy + (dx > 250 ? 34 : -6), r, 0, 7); ctx.fill(); ctx.stroke(); } } });
  } });

/* --- 4. Взорванный банкомат у банка (ветка «Фиджи», 4 миссия) --- */
SCEN.push({ id: 'atm', when: () => nvIs('C', 3), pos: () => nvPos('bank'),
  spawn(c) {
    return [scPed('type1', c.x + 70, c.y + 40, { face: -1, invul: true, tag: 'Тип 1', say: 'Это акция!' }),
      scPed('type2', c.x + 130, c.y + 44, { face: -1, invul: true, tag: 'Тип 2', say: 'Мы пиарим банк.' }),
      scPed('man', c.x + 190, c.y + 40, { face: -1, invul: true, tag: 'Полицейский', say: 'Какая ещё акция?!' })];
  },
  draw(list, c) {
    list.push({ y: c.y + 20, f: () => { ctx.save(); ctx.translate(c.x + 18, c.y + 20); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(0, 4, 30, 8, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#3d4552'; ctx.fillRect(-20, -58, 40, 62); ctx.strokeStyle = '#111'; ctx.lineWidth = 3; ctx.strokeRect(-20, -58, 40, 62); ctx.fillStyle = '#10161c'; ctx.fillRect(-14, -50, 28, 20);
      ctx.strokeStyle = '#7fe0ff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-14, -50); ctx.lineTo(0, -38); ctx.lineTo(8, -48); ctx.lineTo(14, -32); ctx.stroke();
      ctx.fillStyle = '#c4122f'; ctx.fillRect(-12, -24, 24, 6); ctx.fillStyle = '#1b1b1b'; ctx.fillRect(-20, -4, 40, 8);
      for (let i = 0; i < 4; i++) { const k = (T * 0.7 + i * 0.25) % 1; ctx.globalAlpha = (1 - k) * 0.55; ctx.fillStyle = '#555'; ctx.beginPath(); ctx.arc(Math.sin(T * 2 + i) * 8, -60 - k * 60, 8 + k * 14, 0, 7); ctx.fill(); }
      ctx.globalAlpha = 1; ctx.fillStyle = '#ffd23f'; for (let i = 0; i < 3; i++) if (Math.floor(T * 8 + i * 3) % 3 === 0) ctx.fillRect(-10 + i * 10, -40 + i * 6, 3, 3);
      ctx.restore(); } });
  } });

/* --- 5. Зрители парада (миссия «Банановый парад») --- */
SCEN.push({ id: 'paradecrowd', when: () => S.par === 3, pos() { const s = parStatue(); return s ? { x: s.x, y: s.y } : { x: 0, y: 0 }; },
  spawn(c) { const out = []; for (let i = 0; i < 9; i++) out.push(scPed(i % 4 === 0 ? 'grandma' : Math.random() < 0.5 ? 'man' : 'woman', c.x - 380 + i * 95 + rnd(-14, 14), c.y - 85 - (i % 2) * 40, { talk: true, cheer: true })); return out; },
  draw() { } });

/* --- 6. Прохожие смотрят на твой танец (ветка «Блогер», 1 миссия) --- */
SCEN.push({ id: 'watchers', when: () => nvIs('B', 0), pos: () => ({ x: P.x, y: P.y }), follow: true,
  spawn(c) { const out = []; for (let i = 0; i < 5; i++) { const a = i * 1.25, p = scPed(i % 2 ? 'woman' : 'man', c.x + Math.cos(a) * 520, c.y + Math.sin(a) * 520, { cheer: true }); p.static = false; p.go = { x: c.x + Math.cos(a) * 110, y: c.y + Math.sin(a) * 90 + 20, sp: 90, t: 14, cb: q => { q.static = true; q.talk = true; } }; out.push(p); } return out; },
  draw() { } });

/* --- движок --- */
let scT = 0;
window.sceneUpdate = function (dt) {
  if (S.chaos) return; scT -= dt;
  for (const sc of SCEN) {
    const st = SCEN_ST[sc.id] || (SCEN_ST[sc.id] = { on: false, peds: [] });
    if (st.on) for (const p of st.peds) { if (!p.alive || !p.cheer) continue; if (p.bubT > 0) p.bubT -= dt; else if (Math.random() < dt * 0.25) { p.bubble = pick(CHEER); p.bubT = 1.6; } }
  }
  if (scT > 0) return; scT = 0.4;
  for (const sc of SCEN) {
    const st = SCEN_ST[sc.id]; let act = false, c = null; try { act = !SC && sc.when(); c = act ? sc.pos() : null; } catch (e) { act = false; }
    const near = act && c && dist(P.x, P.y, c.x, c.y) < (sc.follow ? 1e9 : 1100);
    if (near && !st.on) { st.on = true; st.peds = sc.spawn(c) || []; }
    else if (st.on && (!act || (!sc.follow && dist(P.x, P.y, c.x, c.y) > 1800))) { for (const p of st.peds) if (!p.keepAfter) p.far = true; st.on = false; st.peds = []; }
  }
};
window.sceneList = function (list, L, Tt, Rr, B) {
  if (S.chaos || SC) return;
  for (const sc of SCEN) { const st = SCEN_ST[sc.id]; if (!st || !st.on) continue; let c; try { c = sc.pos(); } catch (e) { continue; } if (c.x < L - 500 || c.x > Rr + 500 || c.y < Tt - 500 || c.y > B + 500) continue; sc.draw(list, c);
    for (const p of st.peds) if (p.alive && p.tag && p.x > L - 60 && p.x < Rr + 60 && p.y > Tt - 60 && p.y < B + 120) list.push({ y: p.y + 2, f: () => { ctx.font = '700 12px system-ui'; ctx.textAlign = 'center'; const w = ctx.measureText(p.tag).width + 12; ctx.fillStyle = 'rgba(0,0,0,.6)'; roundRect(p.x - w / 2, p.y - 124, w, 18, 6); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(p.tag, p.x, p.y - 111); } }); }
};
