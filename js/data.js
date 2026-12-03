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

const WORLD = { w: 12600, h: 9900 };
const ISL = { x0: 330, y0: 330, x1: 12270, y1: 9570 };            // охватывающий прямоугольник острова (форма — COAST)
const HNAME = ['Грушевая', 'Банановая', 'Дыни', 'Жирный', 'Щавеля', 'Марсика', 'Огурцовая', 'Кабачковая', 'Редисовая', 'Тыквенная'];
const HWID0 = [150, 140, 190, 280, 150, 210, 140, 160, 150, 140], RW = 1.4;                     // RW — во сколько раз дороги шире базовых
const HY = [900, 1650, 2590, 3866, 4912, 5981, 6800, 7600, 8350, 9000];                       // горизонтальные дороги (y) — неравномерно
const HWID = HWID0.map(w => Math.round(w * RW));
const HLANE = HWID0.map(w => (w >= 250 ? 48 : w <= 150 ? 20 : 26) * 1.25);
const VNAME = ['Арбузная', 'Чикенгана', 'ТОЛСТАЯ', 'Тощая', 'Ананасовая', 'Жидкая', 'Репейная', 'Горошковая', 'Сельдереева', 'Свинцовая'];
const VWID0 = [130, 170, 230, 140, 140, 190, 150, 150, 170, 150];
const VX = [2279, 3737, 5055, 6448, 7090, 7728, 9045, 9700, 10365, 11687];                      // вертикальные дороги (x)
const VWID = VWID0.map(w => Math.round(w * RW));
const VLANE = VWID0.map(w => (w >= 250 ? 48 : w <= 150 ? 20 : 26) * 1.25);
const STREETS = [];                                                // для HUD и карты
HNAME.forEach((n, i) => STREETS.push({ name: i === 2 ? 'проспект Жирный' : 'ул. ' + n, h: true, pos: HY[i], wid: HWID[i] }));
VNAME.forEach((n, i) => STREETS.push({ name: 'ул. ' + n, h: false, pos: VX[i], wid: VWID[i] }));

/* ---------- форма острова (береговая линия) и карта суши ---------- */
const COAST = [[256,1810],[242,1892],[240,1994],[247,2108],[260,2226],[276,2339],[292,2440],[308,2529],[328,2615],[350,2696],[376,2772],[404,2844],[435,2912],[471,2974],[510,3030],[552,3082],[596,3131],[641,3179],[687,3227],[731,3276],[774,3325],[819,3372],[866,3418],[917,3462],[974,3502],[1036,3538],[1104,3568],[1176,3596],[1250,3625],[1327,3658],[1404,3699],[1484,3749],[1566,3804],[1651,3864],[1737,3927],[1822,3990],[1907,4053],[1993,4120],[2082,4191],[2171,4263],[2153,4336],[2169,4406],[2176,4477],[2180,4549],[2208,4619],[2224,4689],[2203,4762],[2200,4834],[2229,4904],[2225,4975],[2199,5048],[2214,5119],[2240,5189],[2221,5262],[2201,5334],[2220,5405],[2232,5476],[2223,5548],[2234,5619],[2260,5689],[2272,5760],[2258,5832],[2338,5895],[2409,5947],[2466,5987],[2510,6018],[2548,6043],[2587,6064],[2634,6083],[2696,6104],[2772,6127],[2856,6149],[2948,6169],[3047,6189],[3155,6207],[3271,6223],[3400,6236],[3472,6235],[3544,6246],[3621,6244],[3697,6256],[3773,6271],[3850,6264],[3924,6261],[3997,6274],[4132,6286],[4254,6302],[4368,6322],[4477,6343],[4581,6361],[4681,6375],[4778,6380],[4870,6377],[4956,6369],[5038,6355],[5118,6336],[5198,6313],[5280,6286],[5364,6253],[5448,6216],[5532,6174],[5615,6128],[5699,6079],[5772,6095],[5843,6079],[5915,6075],[5987,6070],[6058,6045],[6130,6040],[6203,6064],[6275,6060],[6346,6033],[6419,6044],[6492,6068],[6563,6048],[6634,6032],[6708,6061],[6780,6076],[6851,6053],[6923,6045],[6996,6053],[7067,6037],[7138,6013],[7210,6007],[7283,6026],[7369,5967],[7460,5900],[7550,5830],[7550,5758],[7563,5688],[7568,5616],[7589,5546],[7614,5476],[7601,5403],[7580,5331],[7593,5260],[7592,5188],[7554,5114],[7549,5043],[7585,4973],[7592,4902],[7578,4829],[7603,4759],[7635,4689],[7629,4618],[7624,4546],[7643,4475],[7652,4404],[7649,4332],[7636,4260],[7716,4193],[7785,4132],[7843,4084],[7892,4045],[7933,4009],[7970,3970],[8004,3922],[8036,3857],[8069,3771],[8099,3670],[8126,3559],[8149,3444],[8168,3331],[8180,3227],[8184,3131],[8181,3037],[8173,2947],[8163,2857],[8152,2767],[8144,2676],[8140,2582],[8137,2486],[8135,2391],[8131,2297],[8123,2208],[8108,2125],[8087,2050],[8060,1982],[8030,1918],[7997,1857],[7962,1795],[7929,1731],[7896,1666],[7862,1600],[7828,1535],[7792,1469],[7754,1403],[7713,1338],[7671,1270],[7628,1200],[7583,1130],[7535,1062],[7483,999],[7426,944],[7364,895],[7296,851],[7224,811],[7152,823],[7081,821],[7009,817],[6937,830],[6866,830],[6795,805],[6723,803],[6651,817],[6580,790],[6509,753],[6438,765],[6366,782],[6295,762],[6223,764],[6150,805],[6079,820],[6007,804],[5936,807],[5864,813],[5793,797],[5722,781],[5650,778],[5573,751],[5496,732],[5414,723],[5327,726],[5238,735],[5150,747],[5067,758],[4993,763],[4930,765],[4875,767],[4825,767],[4777,765],[4726,759],[4670,747],[4609,729],[4545,704],[4480,675],[4412,645],[4344,616],[4275,590],[4205,568],[4132,548],[4058,529],[3984,511],[3913,492],[3845,472],[3780,450],[3716,428],[3654,405],[3595,382],[3539,360],[3486,338],[3440,315],[3401,289],[3365,264],[3328,242],[3286,226],[3235,220],[3172,224],[3100,237],[3024,256],[2946,280],[2872,305],[2804,330],[2743,356],[2686,383],[2631,413],[2579,444],[2529,477],[2481,511],[2435,546],[2391,580],[2349,616],[2308,655],[2269,698],[2230,747],[2193,806],[2159,873],[2127,944],[2093,1016],[2056,1083],[2014,1141],[1966,1191],[1913,1236],[1857,1276],[1800,1313],[1744,1346],[1691,1377],[1643,1404],[1598,1427],[1555,1446],[1509,1463],[1460,1479],[1404,1495],[1341,1511],[1271,1526],[1198,1539],[1123,1552],[1047,1564],[974,1574],[900,1581],[825,1584],[749,1586],[676,1590],[606,1598],[543,1613],[483,1632],[425,1651],[370,1675],[322,1707],[283,1750]].map(q => [Math.round(q[0] * 1.5), Math.round(q[1] * 1.5)]);
const LAND = { cell: 30, w: 0, h: 0, sd: null };
function buildLand() {
  const cell = LAND.cell, w = LAND.w = Math.ceil(WORLD.w / cell) + 1, h = LAND.h = Math.ceil(WORLD.h / cell) + 1, n = COAST.length;
  const ins = new Uint8Array(w * h);
  for (let j = 0; j < h; j++) {                                         // заливка по строкам
    const y = (j + 0.5) * cell, xs = [];
    for (let i = 0; i < n; i++) { const a = COAST[i], b = COAST[(i + 1) % n]; if ((a[1] <= y) !== (b[1] <= y)) xs.push(a[0] + (y - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); }
    xs.sort((p, q) => p - q);
    for (let k = 0; k + 1 < xs.length; k += 2) { const i0 = Math.max(0, Math.ceil(xs[k] / cell - 0.5)), i1 = Math.min(w - 1, Math.floor(xs[k + 1] / cell - 0.5)); for (let i = i0; i <= i1; i++) ins[j * w + i] = 1; }
  }
  const chamfer = target => {                                           // расстояние до ближайшей клетки target (px)
    const d = new Float32Array(w * h).fill(1e9); for (let i = 0; i < w * h; i++) if (ins[i] === target) d[i] = 0;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = j * w + i; let v = d[k];
      if (i > 0) v = Math.min(v, d[k - 1] + 3); if (j > 0) { v = Math.min(v, d[k - w] + 3); if (i > 0) v = Math.min(v, d[k - w - 1] + 4); if (i < w - 1) v = Math.min(v, d[k - w + 1] + 4); } d[k] = v; }
    for (let j = h - 1; j >= 0; j--) for (let i = w - 1; i >= 0; i--) { const k = j * w + i; let v = d[k];
      if (i < w - 1) v = Math.min(v, d[k + 1] + 3); if (j < h - 1) { v = Math.min(v, d[k + w] + 3); if (i < w - 1) v = Math.min(v, d[k + w + 1] + 4); if (i > 0) v = Math.min(v, d[k + w - 1] + 4); } d[k] = v; }
    return d;
  };
  const toWater = chamfer(0), toLand = chamfer(1); LAND.sd = new Float32Array(w * h);
  for (let k = 0; k < w * h; k++) LAND.sd[k] = ins[k] ? (toWater[k] / 3 * cell - cell / 2) : -(toLand[k] / 3 * cell - cell / 2);
}
function landSDF(x, y) {                                                // >0 — суша (px до воды), <0 — вода
  const c = LAND.cell, gx = x / c - 0.5, gy = y / c - 0.5, i = Math.floor(gx), j = Math.floor(gy);
  if (i < 0 || j < 0 || i >= LAND.w - 1 || j >= LAND.h - 1) return -1000;
  const fx = gx - i, fy = gy - j, w = LAND.w, s = LAND.sd, k = j * w + i;
  return (s[k] * (1 - fx) + s[k + 1] * fx) * (1 - fy) + (s[k + w] * (1 - fx) + s[k + w + 1] * fx) * fy;
}
function coastPush(o, margin) {                                         // не даёт зайти в воду: скользит вдоль берега
  let d = landSDF(o.x, o.y); if (d >= margin) return false;
  for (let it = 0; it < 4 && d < margin; it++) { const e = 12, gx = landSDF(o.x + e, o.y) - landSDF(o.x - e, o.y), gy = landSDF(o.x, o.y + e) - landSDF(o.x, o.y - e), gl = Math.hypot(gx, gy); if (gl < 1e-3) break; o.x += gx / gl * (margin - d); o.y += gy / gl * (margin - d); d = landSDF(o.x, o.y); }
  return true;
}
function roadSpan(isH, idx, minSd = 110) {                              // участок дороги, лежащий на суше
  let a = null, b = null; const pos = isH ? HY[idx] : VX[idx];
  for (let t = 0; t < (isH ? WORLD.w : WORLD.h); t += 30) { const x = isH ? t : pos, y = isH ? pos : t; if (landSDF(x, y) > minSd) { if (a === null) a = t; b = t; } }
  return a === null ? null : [a, b];
}
buildLand();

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
  const rng = mulberry(20261129), rng2 = mulberry(7740321);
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
    '4,1,1': 'bank', '2,5,2': 'bank', '1,5,0': 'gun', '4,3,2': 'gun', '5,3,0': 'police', '3,6,1': 'police',
  };
  { const old = fixed, nf = {}; for (const k in old) { const [r, c, l] = k.split(',').map(Number); nf[(r + 1) + ',' + [0, 1, 2, 3, 5, 6, 8][c] + ',' + l] = old[k]; } Object.assign(fixed, {}); for (const k in fixed) delete fixed[k]; Object.assign(fixed, nf); }
  const weights = [['hrush', 42], ['house', 22], ['shop', 14], ['cafe', 8], ['pharm', 6]];
  const wsum = weights.reduce((s, w) => s + w[1], 0);
  const rkind = g => { let t = g() * wsum; for (const [k, w] of weights) { if ((t -= w) < 0) return k; } return 'house'; };
  let id = 0;
  const fixedBlocks = new Set(Object.keys(fixed).map(k => k.split(',').slice(0, 2).join(',')));
  SPECIAL.parks = [];
  for (let r = 0; r < HY.length - 1; r++) for (let c = 0; c < VX.length - 1; c++) {
    const g = (r < 4 && c <= 4) ? rng : rng2, R = (a, b) => a + g() * (b - a);
    const bx0 = VX[c] + VWID[c] / 2, bx1 = VX[c + 1] - VWID[c + 1] / 2;
    const by0 = HY[r] + HWID[r] / 2, by1 = HY[r + 1] - HWID[r + 1] / 2;
    const cw = (bx1 - bx0) / 2, ch = (by1 - by0) / 2;
    const isPark = !fixedBlocks.has(r + ',' + c) && g() < 0.09;
    // двор (мостовая) — для отрисовки
    // лоты: 0 TL (смотрит на север), 1 TR (на восток), 2 BR (на юг), 3 BL (на запад)
    for (let lot = 0; lot < 4; lot++) {
      const cx = bx0 + (lot === 0 || lot === 3 ? 0 : cw), cy = by0 + (lot === 0 || lot === 1 ? 0 : ch);
      const face = ['N', 'E', 'S', 'W'][lot];
      const shrink = R(0, 56);
      let x, y, w, h;
      if (face === 'N') { x = cx + 40 + shrink / 2; y = cy + 34; w = cw - 80 - shrink; h = ch - 90; }
      else if (face === 'S') { x = cx + 40 + shrink / 2; y = cy + 56; w = cw - 80 - shrink; h = ch - 90; }
      else if (face === 'W') { x = cx + 34; y = cy + 40 + shrink / 2; w = cw - 90; h = ch - 80 - shrink; }
      else { x = cx + 56; y = cy + 40 + shrink / 2; w = cw - 90; h = ch - 80 - shrink; }
      const key = r + ',' + c + ',' + lot;
      const kind = fixed[key] || rkind(g);
      const b = { id: id++, r, c, lot, face, kind, x, y, w, h, seed: Math.floor(g() * 1e9), key };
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
      b.keyFits = g() < 0.5;
      // здание должно целиком стоять на суше; парки и часть дворов — без построек
      const sdOK = [[x, y], [x + w, y], [x, y + h], [x + w, y + h], [x + w / 2, y + h / 2], [b.front.x, b.front.y]].every(q => landSDF(q[0], q[1]) > 150);
      b.skip = !sdOK || (!fixed[key] && (isPark || g() < 0.1));
      BUILDINGS.push(b);
    }
  }
  // нумерация домов: нечётные — одна сторона, чётные — другая
  const groups = {};
  BUILDINGS.forEach(b => { (groups[b.sk + '_' + b.side] = groups[b.sk + '_' + b.side] || []).push(b); });
  BUILDINGS.forEach(b => { if (b.skip && fixed[b.key]) console.warn('особая постройка вне суши:', b.key); });
  Object.values(groups).forEach(g => { g.sort((a, b) => a.pos - b.pos); g.forEach((b, i) => { b.num = b.side === 0 ? 2 * i + 1 : 2 * i + 2; }); });
  BUILDINGS.forEach(b => {
    b.addr = (b.street === 'Жирный' ? 'пр. Жирный' : 'ул. ' + b.street) + ', ' + b.num;
    b.name = b.kind === 'hrush' || b.kind === 'house' ? KIND[b.kind].name + ' · ' + b.addr : KIND[b.kind].name + ' · ' + b.addr;
  });
  for (let i = BUILDINGS.length - 1; i >= 0; i--) if (BUILDINGS[i].skip) BUILDINGS.splice(i, 1);   // нумерация уже посчитана — убираем те, что в воде/парках
  BUILDINGS.forEach((b, i) => b.id = i);
  const find = (street, num) => BUILDINGS.find(b => b.street === street && b.num === num);
  SPECIAL.home = find('Марсика', 1); SPECIAL.home.isHome = true; SPECIAL.home.keyFits = true;
  SPECIAL.pvz = find('Марсика', 5);
  SPECIAL.shchav5 = find('Щавеля', 5); SPECIAL.shchav5.mission = true;
  SPECIAL.dyni3 = find('Дыни', 3); SPECIAL.dyni4 = find('Дыни', 4);
  SPECIAL.meet = { x: (SPECIAL.dyni3.front.x + SPECIAL.dyni4.front.x) / 2, y: HY[HNAME.indexOf('Дыни')] - HWID[HNAME.indexOf('Дыни')] / 2 - 18 };
  for (let r = 0; r < HY.length - 1; r++) for (let c = 0; c < VX.length - 1; c++) { const q = BUILDINGS.some(b => b.r === r && b.c === c); if (!q) { const x0 = VX[c] + VWID[c] / 2, x1 = VX[c + 1] - VWID[c + 1] / 2, y0 = HY[r] + HWID[r] / 2, y1 = HY[r + 1] - HWID[r + 1] / 2; if (landSDF((x0 + x1) / 2, (y0 + y1) / 2) > 200) SPECIAL.parks.push({ x0, y0, x1, y1 }); } }
  // деревья: во дворах и по пляжу
  for (let i = 0; i < 520; i++) {
    const x = R(ISL.x0 + 10, ISL.x1 - 10), y = R(ISL.y0 + 10, ISL.y1 - 10);
    if (landSDF(x, y) < 70 || onRoad(x, y, 30) || inBuilding(x, y, 40)) continue;
    TREES.push({ x, y, r: R(18, 34), c: Math.floor(rng() * 3) });
  }
  for (const pk of SPECIAL.parks) for (let i = 0; i < 26; i++) { const x = R(pk.x0 + 40, pk.x1 - 40), y = R(pk.y0 + 40, pk.y1 - 40); if (Math.hypot(x - (pk.x0 + pk.x1) / 2, y - (pk.y0 + pk.y1) / 2) < 120) continue; TREES.push({ x, y, r: R(20, 36), c: Math.floor(rng() * 3) }); }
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
    if (nearCross(x, 'h') || landSDF(x, y) < 160) continue; if (rng() < 0.6) continue;
    const side = rng() < 0.5 ? -1 : 1; addCar(x, y + side * (HWID[k] / 2 - 28), 0, 0); } });
  VX.forEach((x, k) => { for (let y = ISL.y0 + 160; y < ISL.y1 - 100; y += 230 + R(0, 120)) {
    if (nearCross(y, 'v') || landSDF(x, y) < 160) continue; if (rng() < 0.6) continue;
    const side = rng() < 0.5 ? -1 : 1; addCar(x + side * (VWID[k] / 2 - 26), y, Math.PI / 2, 0); } });
  function nearCross(p, dir) { const arr = dir === 'h' ? VX : HY; return arr.some((v, i) => Math.abs(p - v) < (dir === 'h' ? VWID[i] / 2 + 70 : (HWID[i] / 2 + 60))); }
}
function onRoad(x, y, pad = 0) {
  if (landSDF(x, y) < 0) return false;
  for (let i = 0; i < HY.length; i++) if (Math.abs(y - HY[i]) < HWID[i] / 2 + pad) return true;
  for (let i = 0; i < VX.length; i++) if (Math.abs(x - VX[i]) < VWID[i] / 2 + pad) return true;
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
