'use strict';
/* ======================  GTA II — данные и генерация острова Сливоград  ====================== */
const $ = id => document.getElementById(id);
const rnd = (a, b) => a + Math.random() * (b - a);
const rint = (a, b) => Math.floor(rnd(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
function mulberry(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function angDiff(a, b) { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; }

const WORLD = { w: 6900, h: 5100 };
const ISL = { x0: 220, y0: 220, x1: 6680, y1: 4880 };            // остров (дальше — вода)
const HY = [600, 1600, 2600, 3600, 4500];                          // горизонтальные дороги (y)
const HNAME = ['Банановая', 'Дыни', 'Жирный', 'Щавеля', 'Марсика'];
const HWID = [170, 170, 260, 170, 170];
const VX = [700, 1800, 2900, 4000, 5100, 6200];                    // вертикальные дороги (x)
const VNAME = ['Арбузная', 'Чикенгана', 'ТОЛСТАЯ', 'Тощая', 'Жидкая', 'Свинцовая'];
const VWID = 170;
const STREETS = [];                                                // для HUD и карты
HNAME.forEach((n, i) => STREETS.push({ name: i === 2 ? 'проспект Жирный' : 'ул. ' + n, h: true, pos: HY[i], wid: HWID[i] }));
VNAME.forEach((n, i) => STREETS.push({ name: 'ул. ' + n, h: false, pos: VX[i], wid: VWID }));

const KIND = {
  hrush: { name: 'Хрущёвка', roof: '#b8b3a4', wall: '#8f8a7c' },
  house: { name: 'Дом', roof: '#b9603f', wall: '#8a4630' },
  shop: { name: 'Магазин «Продукты»', roof: '#3f8fcb', wall: '#2c6a9c' },
  cafe: { name: 'Шаурма у Ашота', roof: '#e0a43a', wall: '#b17a1c' },
  pharm: { name: 'Аптека', roof: '#4fbf86', wall: '#35946a' },
  bank: { name: 'СБЕБРАБАНК', roof: '#1f9d55', wall: '#13703b' },
  gun: { name: 'Оружейный «Бах»', roof: '#8a2a2a', wall: '#5e1b1b' },
  police: { name: 'Полиция', roof: '#2d4aa8', wall: '#1f3375' },
  pvz: { name: 'ПВЗ «Дикие сливы»', roof: '#7b2fbf', wall: '#4e1a80' },
};

const BUILDINGS = [], CARS_PARKED = [], TREES = [], BENCHES = [];
const SPECIAL = {};   // home, pvz, shchav5, dyni3, dyni4, meet {x,y}

function genWorld() {
  const rng = mulberry(20261129);
  const R = (a, b) => a + rng() * (b - a);
  // ---- заранее заданные постройки: ключ "r,c,lot"
  const fixed = {
    '3,0,2': 'hrush',   // Марсика, 1 — дом героя
    '3,2,2': 'pvz',     // Марсика, 5 — ПВЗ «Дикие сливы»
    '2,2,2': 'hrush',   // Щавеля, 5 — подъезд, кв. 333
    '0,1,2': 'house',   // Дыни, 3
    '1,1,0': 'house',   // Дыни, 4
    '1,1,1': 'bank', '2,3,0': 'bank', '0,3,3': 'bank',
    '1,3,1': 'gun', '2,0,3': 'gun',
    '1,2,3': 'police', '3,3,0': 'police',
  };
  const weights = [['hrush', 42], ['house', 22], ['shop', 14], ['cafe', 8], ['pharm', 6]];
  const wsum = weights.reduce((s, w) => s + w[1], 0);
  const rkind = () => { let t = rng() * wsum; for (const [k, w] of weights) { if ((t -= w) < 0) return k; } return 'house'; };
  let id = 0;
  for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) {
    const bx0 = VX[c] + VWID / 2, bx1 = VX[c + 1] - VWID / 2;
    const by0 = HY[r] + HWID[r] / 2, by1 = HY[r + 1] - HWID[r + 1] / 2;
    const cw = (bx1 - bx0) / 2, ch = (by1 - by0) / 2;
    // двор (мостовая) — для отрисовки
    // лоты: 0 TL (смотрит на север), 1 TR (на восток), 2 BR (на юг), 3 BL (на запад)
    for (let lot = 0; lot < 4; lot++) {
      const cx = bx0 + (lot === 0 || lot === 3 ? 0 : cw), cy = by0 + (lot === 0 || lot === 1 ? 0 : ch);
      const face = ['N', 'E', 'S', 'W'][lot];
      const shrink = R(0, 34);
      let x, y, w, h;
      if (face === 'N') { x = cx + 40 + shrink / 2; y = cy + 34; w = cw - 80 - shrink; h = ch - 90; }
      else if (face === 'S') { x = cx + 40 + shrink / 2; y = cy + 56; w = cw - 80 - shrink; h = ch - 90; }
      else if (face === 'W') { x = cx + 34; y = cy + 40 + shrink / 2; w = cw - 90; h = ch - 80 - shrink; }
      else { x = cx + 56; y = cy + 40 + shrink / 2; w = cw - 90; h = ch - 80 - shrink; }
      const key = r + ',' + c + ',' + lot;
      const kind = fixed[key] || rkind();
      const b = { id: id++, r, c, lot, face, kind, x, y, w, h, seed: Math.floor(rng() * 1e9), key };
      // дверь
      const off = (face === 'N' || face === 'S') ? R(-w * 0.25, w * 0.25) : R(-h * 0.25, h * 0.25);
      if (face === 'N') { b.door = { x: x + w / 2 + off - 30, y: y - 10, w: 60, h: 34 }; b.front = { x: x + w / 2 + off, y: y - 46 }; }
      if (face === 'S') { b.door = { x: x + w / 2 + off - 30, y: y + h - 24, w: 60, h: 34 }; b.front = { x: x + w / 2 + off, y: y + h + 46 }; }
      if (face === 'W') { b.door = { x: x - 10, y: y + h / 2 + off - 30, w: 34, h: 60 }; b.front = { x: x - 46, y: y + h / 2 + off }; }
      if (face === 'E') { b.door = { x: x + w - 24, y: y + h / 2 + off - 30, w: 34, h: 60 }; b.front = { x: x + w + 46, y: y + h / 2 + off }; }
      // улица и сторона
      if (face === 'N') { b.street = HNAME[r]; b.sk = 'h' + r; b.side = 1; b.pos = b.front.x; }
      if (face === 'S') { b.street = HNAME[r + 1]; b.sk = 'h' + (r + 1); b.side = 0; b.pos = b.front.x; }
      if (face === 'W') { b.street = VNAME[c]; b.sk = 'v' + c; b.side = 1; b.pos = b.front.y; }
      if (face === 'E') { b.street = VNAME[c + 1]; b.sk = 'v' + (c + 1); b.side = 0; b.pos = b.front.y; }
      b.keyFits = rng() < 0.5;
      BUILDINGS.push(b);
    }
  }
  // нумерация домов: нечётные — одна сторона, чётные — другая
  const groups = {};
  BUILDINGS.forEach(b => { (groups[b.sk + '_' + b.side] = groups[b.sk + '_' + b.side] || []).push(b); });
  Object.values(groups).forEach(g => { g.sort((a, b) => a.pos - b.pos); g.forEach((b, i) => { b.num = b.side === 0 ? 2 * i + 1 : 2 * i + 2; }); });
  BUILDINGS.forEach(b => {
    b.addr = (b.street === 'Жирный' ? 'пр. Жирный' : 'ул. ' + b.street) + ', ' + b.num;
    b.name = b.kind === 'hrush' || b.kind === 'house' ? KIND[b.kind].name + ' · ' + b.addr : KIND[b.kind].name + ' · ' + b.addr;
  });
  const find = (street, num) => BUILDINGS.find(b => b.street === street && b.num === num);
  SPECIAL.home = find('Марсика', 1); SPECIAL.home.isHome = true; SPECIAL.home.keyFits = true;
  SPECIAL.pvz = find('Марсика', 5);
  SPECIAL.shchav5 = find('Щавеля', 5); SPECIAL.shchav5.mission = true;
  SPECIAL.dyni3 = find('Дыни', 3); SPECIAL.dyni4 = find('Дыни', 4);
  SPECIAL.meet = { x: (SPECIAL.dyni3.front.x + SPECIAL.dyni4.front.x) / 2, y: HY[1] - HWID[1] / 2 - 18 };
  // деревья: во дворах и по пляжу
  for (let i = 0; i < 520; i++) {
    const x = R(ISL.x0 + 10, ISL.x1 - 10), y = R(ISL.y0 + 10, ISL.y1 - 10);
    if (onRoad(x, y, 30) || inBuilding(x, y, 40)) continue;
    TREES.push({ x, y, r: R(18, 34), c: Math.floor(rng() * 3) });
  }
  // скамейки у хрущёвок
  BUILDINGS.forEach(b => {
    if (b.kind !== 'hrush') return;
    const dirx = b.face === 'E' ? 1 : b.face === 'W' ? -1 : 0, diry = b.face === 'S' ? 1 : b.face === 'N' ? -1 : 0;
    const px = (b.face === 'N' || b.face === 'S') ? b.front.x + 120 : b.front.x + dirx * 30;
    const py = (b.face === 'N' || b.face === 'S') ? b.front.y + diry * 10 : b.front.y + 120;
    if (!onRoad(px, py, 20) && !inBuilding(px, py, 10)) BENCHES.push({ x: px, y: py, horiz: (b.face === 'N' || b.face === 'S'), granny: (b.id % 3 !== 1) || b.isHome, b });
  });
  // припаркованные машины
  const carCols = ['#c4122f', '#2d6cdf', '#e8e8e8', '#222', '#e0a43a', '#2ea84b', '#8a4fd8', '#f26b21'];
  const carNames = ['Жигуль', 'Иномарка', 'Москвичок', 'Пятёрка', 'Копейка', 'Крузак', 'Маршрутка'];
  const addCar = (x, y, ang, i) => { const t = Math.floor(rng() * carNames.length); CARS_PARKED.push({ x, y, ang, col: carCols[Math.floor(rng() * carCols.length)], type: t, name: carNames[t] }); };
  HY.forEach((y, k) => { for (let x = ISL.x0 + 160; x < ISL.x1 - 100; x += 230 + R(0, 120)) {
    if (nearCross(x, 'h')) continue; if (rng() < 0.6) continue;
    const side = rng() < 0.5 ? -1 : 1; addCar(x, y + side * (HWID[k] / 2 - 28), 0, 0); } });
  VX.forEach((x) => { for (let y = ISL.y0 + 160; y < ISL.y1 - 100; y += 230 + R(0, 120)) {
    if (nearCross(y, 'v')) continue; if (rng() < 0.6) continue;
    const side = rng() < 0.5 ? -1 : 1; addCar(x + side * (VWID / 2 - 26), y, Math.PI / 2, 0); } });
  function nearCross(p, dir) { const arr = dir === 'h' ? VX : HY; return arr.some((v, i) => Math.abs(p - v) < (dir === 'h' ? 120 : (HWID[i] / 2 + 60))); }
}
function onRoad(x, y, pad = 0) {
  if (x < ISL.x0 || x > ISL.x1 || y < ISL.y0 || y > ISL.y1) return false;
  for (let i = 0; i < HY.length; i++) if (Math.abs(y - HY[i]) < HWID[i] / 2 + pad) return true;
  for (let i = 0; i < VX.length; i++) if (Math.abs(x - VX[i]) < VWID / 2 + pad) return true;
  return false;
}
function inBuilding(x, y, pad = 0) { for (const b of BUILDINGS) if (x > b.x - pad && x < b.x + b.w + pad && y > b.y - pad && y < b.y + b.h + pad) return b; return null; }
function streetAt(x, y) {
  let best = null, bd = 1e9;
  for (const s of STREETS) { const d = s.h ? Math.abs(y - s.pos) : Math.abs(x - s.pos); if (d < bd) { bd = d; best = s; } }
  return best;
}
genWorld();

/* ======================  Тексты  ====================== */
const GRANNY_LINES = [
  'Ишь, молодёжь пошла! Ни здрасьте, ни до свидания.',
  'В наше время сливы были слаще, а вы — стройнее.',
  'Куда прёшь, внучок? Сядь, отдохни.',
  'Опять без ключей от подъезда ходишь?',
  'Вчера тут какой-то в чёрной куртке ходил... Подозрительный!',
  'Работу ищи, а не по острову шатайся!',
  'Цены в СБЕБРАБАНКЕ видел? Лучше под подушкой держать.',
  'Голубь с человечьим лицом? Да это просто голубь, милок.',
  'А я говорила: на Фиджи надо было ехать, а не в Сливоград.',
  'Деньги на счёт клади, а то помрёшь — всё сгорит!',
];
const PED_LINES = ['Ой!', 'Эй, смотри куда идёшь!', 'Что за остров такой...', 'Где тут СБЕБРАБАНК?', 'Мама, это жирный?', 'Скибиди...', 'Не стреляй!', 'Полиция!', 'Курлык? — Нет, это не я.'];
const SHOP_ITEMS = {
  shop: [{ n: '🥟 Беляш', p: 60, heal: 25 }, { n: '🥤 Лимонад', p: 40, heal: 12 }, { n: '🟣 Слива', p: 30, heal: 15 }],
  cafe: [{ n: '🌯 Шаурма', p: 110, heal: 50 }, { n: '🍵 Чай', p: 25, heal: 10 }],
  pharm: [{ n: '🩹 Пластырь', p: 70, heal: 25 }, { n: '💊 Аптечка', p: 260, heal: 100 }],
};
const GUNS = {
  pistol: { n: '🔫 Пистолет', price: 700, ammo: 24, dmg: 26, cd: 0.32, spd: 1100, spread: 0.03, pellets: 1, range: 900, pack: 24, packPrice: 90 },
  smg: { n: '🔫 Автомат', price: 2500, ammo: 60, dmg: 13, cd: 0.09, spd: 1200, spread: 0.1, pellets: 1, range: 800, pack: 60, packPrice: 160 },
  shotgun: { n: '🔫 Дробовик', price: 1800, ammo: 12, dmg: 14, cd: 0.8, spd: 1000, spread: 0.22, pellets: 6, range: 520, pack: 12, packPrice: 120 },
};
