'use strict';
/* ======================  GTA II — продолжение сюжета в виде новеллы  ======================
   После «Отдал?» выбор ответов незаметно определяет ветку:
   A — «Слива всему голова» (криминал), B — «Блогер» (комедия), C — «Фиджи зовёт» (приключение).
   Миссии идут по шагам: go / items / drive / emote. Между ними — диалоги с выбором.            */

const NVD = () => ({ arc: null, w: { A: 0, B: 0, C: 0 }, i: 0, f: {}, st: {}, done: false });
function NV() { if (!S.nv) S.nv = NVD(); return S.nv; }
const nvNeedIntro = () => !NV().arc && !NV().done;

/* ---------- места ---------- */
let NVP = null;
function nvPlaces() {
  if (NVP) return NVP; NVP = {};
  const kinds = ['bank', 'gun', 'police', 'cafe', 'pharm', 'shop', 'pvz'];
  for (const k of kinds) { const b = BUILDINGS.find(x => x.kind === k); if (b) NVP[k] = { x: b.front.x, y: b.front.y, b }; }
  NVP.home = { x: SPECIAL.home.front.x, y: SPECIAL.home.front.y, b: SPECIAL.home };
  if (SPECIAL.pvz) NVP.pvz = { x: SPECIAL.pvz.front.x, y: SPECIAL.pvz.front.y, b: SPECIAL.pvz };
  NVP.shchav5 = { x: SPECIAL.shchav5.front.x, y: SPECIAL.shchav5.front.y, b: SPECIAL.shchav5 };
  NVP.meet = { x: SPECIAL.meet.x, y: SPECIAL.meet.y };
  // побережье: пляж (юг) и пирс (восток) — ближайшая к берегу суша, не внутри зданий
  const free = (x, y) => !BUILDINGS.some(b => x > b.x - 30 && x < b.x + b.w + 30 && y > b.y - 30 && y < b.y + b.h + 30);
  let beach = null, pier = null;
  for (let y = ISL.y0; y < ISL.y1; y += 40) for (let x = ISL.x0; x < ISL.x1; x += 40) { const d = landSDF(x, y); if (d < 70 || d > 130 || !free(x, y)) continue; if (!beach || y > beach.y) beach = { x, y }; if (!pier || x > pier.x) pier = { x, y }; }
  NVP.beach = beach || NVP.home; NVP.pier = pier || NVP.meet;
  return NVP;
}
const nvPos = key => nvPlaces()[key] || nvPlaces().meet;

/* ---------- сцены ---------- */
const L = (w, t, n) => ({ w, t, n });
const CHO = (w, t, ch) => ({ w, t, ch });
const sc = s => ({ s });   // оценки веток

function nvIntro() {
  const n = NV(); n.w = { A: 0, B: 0, C: 0 }; let last = 'A';
  const pick = (A, B, C) => [{ t: A[0], fn: () => { n.w.A += A[1]; last = 'A'; }, say: A[2] }, { t: B[0], fn: () => { n.w.B += B[1]; last = 'B'; }, say: B[2] }, { t: C[0], fn: () => { n.w.C += C[1]; last = 'C'; }, say: C[2] }];
  say([
    L('type2', 'Отдал?'),
    CHO('hero', 'Отдал.', pick(['…Тётка как-то нервничала, всё время оглядывалась.', 2, [L('type2', 'Оглядывалась, значит. Это хорошо. Это правильно.')]], ['…Она рассмеялась и снимала меня на телефон.', 2, [L('type2', 'Снимала? Хм. Ну, у каждого свои причуды.')]], ['…Она уронила письмо. Там было что-то про остров и Фиджи.', 2, [L('type2', 'Письмо? Ты его читал?'), L('hero', 'Краем глаза.')]])),
    L('narrator', 'Тип 1 молча кивает и что-то записывает в блокнот. Тип 2 откидывается на стену.'),
    L('type2', 'Слушай. А чего ты вообще хочешь от этой жизни?'),
    CHO('hero', 'Ну…', pick(['Быстрых денег. И чтобы никто не мешал.', 2, [L('type2', 'Деньги — понятно. Деньги всем нужны.')]], ['Чтобы меня знал весь Сливоград.', 2, [L('type2', 'Ха. Амбиции. Мне нравится.')]], ['Чтобы на острове всё осталось как раньше.', 2, [L('type2', 'Как раньше… Островитянин, значит.')]])),
    L('type2', 'А что у тебя получается лучше всего?'),
    CHO('hero', 'Лучше всего я…', pick(['Езжу быстро и не оглядываюсь.', 1, []], ['Нравлюсь людям. И танцую.', 1, []], ['Нахожу вещи, которые другие потеряли.', 1, []])),
    L('type2', 'Понял. Тогда слушай.'),
  ], () => {
    const w = n.w; let arc = 'A'; let best = -1; for (const k of ['A', 'B', 'C']) { if (w[k] > best || (w[k] === best && k === last)) { best = w[k]; arc = k; } }
    n.arc = arc; n.i = 0; n.f = {}; n.st = {}; n.done = false; saveGame(); nvKick();
  });
}

/* ---------- ветки ---------- */
const NVA = {
  /* ====== A: «Слива всему голова» ====== */
  A: {
    kick: [L('type2', 'Подарок, что ты отнёс… Это была не просто слива. Тётка из кв. 333 считала деньги для очень серьёзных людей.'), L('type2', 'Теперь она пропала. А в её квартире кто-то хозяйничает.'), L('type1', '(кивает)'), L('type2', 'Сходи туда, пока не приехала полиция. Найди флешку. Она может быть где угодно.')],
    m: [
      { txt: '🔎 Найди флешку в квартире тётки: ул. Щавеля, 5, кв. 333', step: { k: 'go', at: 'shchav5', r: 150 },
        outro: [L('narrator', 'Дверь приоткрыта. В квартире всё перевёрнуто. Из-за батареи что-то блестит.'), L('narrator', 'Ты достаёшь маленькую чёрную флешку. На ней наклейка: «СЛИВА-17».'),
          CHO('hero', 'Что с ней делать?', [{ t: 'Отнести типам. Они платят.', fn: () => NV().f.giveUsb = 1, say: [L('hero', 'Они платят. А я люблю, когда платят.')] }, { t: 'Оставить себе. Мало ли.', fn: () => NV().f.keepUsb = 1, say: [L('hero', 'Пусть полежит. Я никому ничего не обещал.')] }])], reward: 150 },
      { txt: '🏦 В СБЕБРАБАНКЕ найди ячейку №17', step: { k: 'go', at: 'bank', inside: true },
        intro: [L('type2', 'Данные с флешки ведут в СБЕБРАБАНК. Ячейка 17. Тихо зайди и тихо выйди.')],
        outro: [L('narrator', 'Ты подходишь к ряду ячеек. Тонкий замок. Охранник у входа зевает.'),
          CHO('hero', 'Как действовать?', [{ t: 'Тихо. Отмычкой.', fn: () => NV().f.quiet = 1, say: [L('narrator', 'Щёлк. Замок поддался. Охранник даже не повернул голову.'), L('narrator', 'В ячейке пачка бумаг и пачка денег.')] }, { t: 'Громко. Выбить и бежать.', fn: () => { NV().f.loud = 1; crime(1); sfx.alarm(); }, say: [L('narrator', 'БАМ! Дверца улетает в сторону. Завыла сигнализация!'), L('narrator', 'Ты хватаешь содержимое и бежишь к выходу.')] }])], reward: 500 },
      { txt: '🚗 Оторвись от погони: доберись до ул. Дыни на машине (HP машины ≥ 40)', step: { k: 'drive', at: ['meet'], r: 160, hp: 40, wanted: 2 },
        intro: [L('voice', 'Слышь! За тобой три тачки, они всё знают про ячейку! Жми на газ!'), L('narrator', '(Розыск ⭐⭐. Возьми машину и езжай на Дыни. Если не получится — получится ещё раз.)')],
        outro: [L('type2', 'Ха! Ты жив. И тачка почти цела.'), L('type2', 'Ладно. Теперь нужен покупатель на данные.')], reward: 400 },
      { txt: '📱 Встреться с покупателем на пляже', step: { k: 'go', at: 'beach', r: 150 },
        intro: [L('voice', 'Покупатель ждёт на пляже. Один. Не опаздывай.')],
        outro: [L('narrator', 'На песке стоит человек в белом костюме. Чуть дальше за кустами — две тёмные фигуры.'), L('hero', 'Это засада.'),
          CHO('hero', 'Что делать?', [{ t: 'Продать флешку. Быстро.', fn: () => { NV().f.sold = 1; S.cash += 2000; S.hp = Math.max(20, S.hp - 20); }, say: [L('narrator', 'Ты отдаёшь флешку, хватаешь деньги и бежишь. В спину прилетает пара кулаков. (+2000 ₽, −20 HP)')] }, { t: 'Не продавать. Тихо уйти.', fn: () => NV().f.kept = 1, say: [L('narrator', 'Ты делаешь вид, что шёл мимо. Покупатель провожает тебя долгим взглядом.')] }])], reward: 0 },
      { txt: '🔫 Босс ждёт тебя в оружейном «Бах»', step: { k: 'go', at: 'gun', inside: true },
        intro: [L('type2', 'Босс хочет поговорить. Лично. В оружейном.')],
        outro: [L('narrator', 'За прилавком стоит человек, которого ты видел только на фотографиях. Босс «Сливового картеля».'), L('hero', 'Вы хотели меня видеть.'), L('narrator', 'Босс: «Ты принёс мне много проблем. И много пользы. Выбирай».'),
          CHO('hero', 'Выбор:', [{ t: 'Сдать его полиции.', fn: () => { NV().f.end = 'cops'; S.cash += 1000; }, say: [L('narrator', 'Ты нажимаешь кнопку на телефоне. Через минуту оружейный окружают полицейские. Босс смотрит на тебя без злобы — просто устало.'), L('narrator', 'КОНЕЦ ВЕТКИ: «Честный свин». (+1000 ₽ за помощь следствию)')] }, { t: 'Занять его место.', fn: () => { NV().f.end = 'boss'; S.cash += 3000; }, say: [L('narrator', 'Босс медленно кивает и протягивает тебе ключ от сейфа. Тип 2 присвистывает. Тип 1 впервые улыбается.'), L('narrator', 'КОНЕЦ ВЕТКИ: «Король слив». (+3000 ₽)')] }])], reward: 0, final: true },
    ],
  },

  /* ====== B: «Блогер» ====== */
  B: {
    kick: [L('type2', 'Слушай. Бабушка нашла твой ТикТок и пишет всем соседям. Она решила, что ты станешь звездой.'), L('hero', 'У меня нет ТикТока.'), L('type2', 'Уже есть. Её внук — звезда Сливограда. Не подведи старушку.'), L('narrator', '(Тип 1 показывает тебе большой палец вверх.)')],
    m: [
      { txt: '🕺 Сними первый ролик: сделай эмоцию (😎 справа) возле 3 прохожих', step: { k: 'emote', n: 3, sec: 2.5 },
        outro: [L('narrator', 'Прохожие остановились. Кто-то даже зааплодировал. Одна бабушка сказала: «Вот молодёжь!»'), L('hero', 'Кажется, получилось.'),
          CHO('hero', 'Какой подпись поставить?', [{ t: '«Слива — это образ жизни»', fn: () => NV().f.sty = 'plum', say: [L('narrator', 'Лайки сыплются как сливы с дерева.')] }, { t: '«Я просто танцую»', fn: () => NV().f.sty = 'pure', say: [L('narrator', 'Честно и просто. Комментарии добрые.')] }])], reward: 100 },
      { txt: '🟣 Челлендж «слива»: найди 5 слив по городу за 3 минуты', step: { k: 'items', icon: 'plum', spots: ['shop', 'cafe', 'pharm', 'police', 'beach'], time: 180 },
        intro: [L('voice', 'ЧЕЛЛЕНДЖ! Найди 5 слив, раскиданных по Сливограду. 3 минуты. Голубь тоже в игре.')],
        outro: [L('narrator', 'Ты съел последнюю сливу и чуть не подавился. Видео набрало 10 тысяч просмотров за час.'), L('type2', 'Мощно! Теперь тебя хотят все.')], reward: 250 },
      { txt: '🌯 Коллаб с Ашотом: зайди в «Шаурму у Ашота»', step: { k: 'go', at: 'cafe', inside: true },
        outro: [L('narrator', 'Ашот выходит из-за прилавка с огромным ножом и ещё большей улыбкой.'), L('man', 'Слушай, дорогой, я в телевизоре не был! Давай коллаб — ты ешь, я режу!', 'Ашот'),
          CHO('hero', 'Что ответить?', [{ t: 'Давай. Но шаурма за мой счёт.', fn: () => { NV().f.ashot = 'friend'; S.cash += 150; }, say: [L('narrator', 'Ашот растроган до слёз. Угощает тебя и платит 150 ₽ за рекламу. (+150 ₽)')] }, { t: 'Ты слишком страшно режешь.', fn: () => NV().f.ashot = 'hater', say: [L('narrator', 'Ашот обиженно прячет нож. Но ролик всё равно набирает просмотры.')] }])], reward: 0 },
      { txt: '😠 Найди студию «хейтера» в аптеке и сорви ему съёмку', step: { k: 'go', at: 'pharm', inside: true },
        intro: [L('voice', 'Тип 1 снял пародию на тебя. Он в аптеке — там у него студия. Сорви съёмку.')],
        outro: [L('narrator', 'За стеллажом с витаминами стоит Тип 1 с кольцевой лампой и твоим же кепкой.'), L('type1', '(молча показывает на камеру и на тебя)'),
          CHO('hero', 'Как поступить?', [{ t: 'Выключить лампу и забрать камеру.', fn: () => NV().f.hate = 'break', say: [L('narrator', 'Тип 1 печально разводит руками. Камеру ты вернёшь потом. Может быть.')] }, { t: 'Присоединиться к съёмке.', fn: () => NV().f.hate = 'join', say: [L('narrator', 'Вы снимаете дуэт. Тип 1 впервые в жизни смеётся вслух.')] }])], reward: 200 },
      { txt: '💃 Финал: станцуй возле Типа 2 на ул. Дыни (😎 → эмоция)', step: { k: 'emote', n: 0, sec: 4, at: 'meet', r: 220 },
        intro: [L('grandma', 'Внучок! Концерт на улице Дыни! Весь Сливоград придёт! Не подведи бабушку!')],
        outro: [L('narrator', 'Толпа ревёт. Бабушка плачет от гордости. Тип 2 пытается повторить твои движения и падает в клумбу.'), L('type2', 'Окей, окей! Я признаю — ты лучший.'),
          CHO('hero', 'Что дальше?', [{ t: 'Остаться со Сливоградом и танцевать.', fn: () => { NV().f.end = 'stay'; S.cash += 1500; }, say: [L('narrator', 'Ты становишься звездой острова. Каждое утро у твоего подъезда ждут фанаты. Бабушка печёт пироги на всех.'), L('narrator', 'КОНЕЦ ВЕТКИ: «Звезда Сливограда». (+1500 ₽)')] }, { t: 'Отправить ролик на Фиджи.', fn: () => { NV().f.end = 'fiji'; S.cash += 2500; }, say: [L('narrator', 'Ролик улетает на Фиджи и набирает миллионы. К тебе приходит письмо с приглашением на международный фестиваль.'), L('narrator', 'КОНЕЦ ВЕТКИ: «Мировая слива». (+2500 ₽)')] }])], reward: 0, final: true },
    ],
  },

  /* ====== C: «Фиджи зовёт» ====== */
  C: {
    kick: [L('type2', 'Письмо, что уронила тётка… Оно настоящее. Остров хотят продать. А ты, оказывается, единственный наследник.'), L('hero', 'Я?'), L('type2', 'Документ порван на три части. Они в разных местах Сливограда. Найди их до приезда инспекции.'), L('narrator', '(Тип 1 протягивает тебе карту. На ней три красных крестика.)')],
    m: [
      { txt: '📜 Найди 3 части документа (метки на карте)', step: { k: 'items', icon: 'box', spots: ['shop', 'cafe', 'pharm'] },
        outro: [L('narrator', 'Ты складываешь три обрывка. Печать острова. Подпись: «Хранитель Сливограда».'), L('hero', 'Выходит, остров не принадлежит Фиджи. Или принадлежит… мне?'),
          CHO('hero', 'Что делать с документом?', [{ t: 'Спрятать дома.', fn: () => NV().f.doc = 'home', say: [L('narrator', 'Ты кладёшь документ под ковёр с оленями. Пока безопасно.')] }, { t: 'Держать при себе.', fn: () => NV().f.doc = 'self', say: [L('narrator', 'Ты кладёшь бумагу за пазуху. Так спокойнее.')] }])], reward: 100 },
      { txt: '🧹 Подготовка к инспекции: собери мусор на пляже', step: { k: 'items', icon: 'burger', spots: ['beach', 'beach', 'beach'], spread: 140 },
        intro: [L('type2', 'Инспекция завтра. Пляж грязный, как твоя репутация. Убери три кучи мусора.')],
        outro: [L('narrator', 'Пляж блестит. Чайки удивлены.'), L('narrator', 'К тебе подходит полицейский.'), L('narrator', 'Полицейский: «Эй, парень. На пляже без разрешения убираться нельзя».'),
          CHO('hero', 'Как договориться?', [{ t: 'Откупиться (−200 ₽).', fn: () => { if (S.cash >= 200) { S.cash -= 200; NV().f.cop = 'bribe'; } else NV().f.cop = 'argue'; }, say: [L('narrator', 'Полицейский пересчитывает деньги и «не видит» тебя.')] }, { t: 'Объяснить, что ты наследник.', fn: () => NV().f.cop = 'argue', say: [L('narrator', 'Полицейский: «Наследник чего?» Ты показываешь документ. Он долго молчит и уходит.')] }])], reward: 150 },
      { txt: '🚗 Прокати инспектора: банк → аптека → пирс (HP машины ≥ 60)', step: { k: 'drive', at: ['bank', 'pharm', 'pier'], r: 170, hp: 60 },
        intro: [L('narrator', 'Приезжает инспектор с Фиджи. Строгий человек в костюме. Он садится в твою машину молча.'), L('type2', 'Не разбей тачку. Он смотрит на HP.')],
        outro: [L('narrator', 'Инспектор выходит на пирсе и долго смотрит на воду.'), L('narrator', 'Инспектор: «Хм. Для такого острова — вполне пристойно».'), L('narrator', 'Он бросает тебе пачку денег, сам не заметив.')], reward: 300 },
      { txt: '💥 Типы взорвали банкомат у банка — останови их', step: { k: 'go', at: 'bank', r: 140 },
        intro: [L('voice', 'Саботаж! Типы хотят сорвать сделку! Беги к банку!')],
        outro: [L('narrator', 'Банкомат дымится. Тип 1 держит пакет денег, Тип 2 объясняет полицейскому, что это «акция».'), L('narrator', 'Они замирают, увидев тебя.'),
          CHO('hero', 'Что делать?', [{ t: 'Отобрать пакет.', fn: () => { NV().f.sab = 'take'; S.cash += 800; }, say: [L('narrator', 'Ты вырываешь пакет. Тип 1 пожимает плечами: «Справедливо». (+800 ₽)')] }, { t: 'Сдать их, но отпустить.', fn: () => NV().f.sab = 'forgive', say: [L('narrator', 'Ты говоришь полицейскому, что это недоразумение. Типы смотрят на тебя с уважением.')] }])], reward: 0 },
      { txt: '⛵ Подписание на пирсе: приди и сделай выбор', step: { k: 'go', at: 'pier', r: 170 },
        intro: [L('type2', 'Финал, слива. Подписание на пирсе. Там будут все.')],
        outro: [L('narrator', 'На пирсе: инспектор, Тип 1, Тип 2, бабушка, кот. Бабушка почему-то с зонтиком.'), L('narrator', 'Инспектор протягивает ручку: «Подпишите — и остров станет собственностью Фиджи. Навсегда».'),
          CHO('hero', 'Решение:', [{ t: 'Подписать. Получить деньги.', fn: () => { NV().f.end = 'sign'; S.cash += 5000; }, say: [L('narrator', 'Ты подписываешь. Фиджи платит. Остров остаётся островом, просто на нём теперь висит флаг.'), L('narrator', 'КОНЕЦ ВЕТКИ: «Островной рантье». (+5000 ₽)')] }, { t: 'Порвать бумагу и устроить восстание.', fn: () => { NV().f.end = 'rebel'; S.cash += 1500; }, say: [L('narrator', 'Ты рвёшь контракт на мелкие кусочки. Бабушка достаёт из сумки зонт и начинает им бить инспектора. Кот шипит. Весь Сливоград выходит на пирс.'), L('narrator', 'КОНЕЦ ВЕТКИ: «Свободный Сливоград». (+1500 ₽)')] }])], reward: 0, final: true },
    ],
  },
};

/* ---------- движок ---------- */
const nvArc = () => NVA[NV().arc];
const nvMis = () => { const a = nvArc(); return a ? a.m[NV().i] : null; };
function nvKick() {
  const a = nvArc(); if (!a) return; cineSay(a.kick, () => nvStart());
}
function nvStart() {
  const n = NV(), m = nvMis(); if (!m) return; S.q = 'nv'; n.st = {}; const st = m.step;
  if (st.wanted) { S.wanted = Math.max(S.wanted, st.wanted); G.lastCrime = T; }
  if (st.k === 'items') n.st = { got: [], tt: 0 };
  nvWaypoint(); UI.hud(); saveGame();
  if (m.intro) cineSay(m.intro);
}
function nvTargets() {   // [{x,y}] — цели текущего шага
  const m = nvMis(); if (!m) return []; const st = m.step, n = NV();
  if (st.k === 'items') return nvSpots(st).filter((_, i) => !(n.st.got || []).includes(i));
  if (st.k === 'drive') { const i = n.st.di || 0; return st.at[i] ? [nvPos(st.at[i])] : []; }
  if (st.k === 'emote') return st.at ? [nvPos(st.at)] : [];
  return [nvPos(st.at)];
}
function nvSpots(st) {
  if (st._sp) return st._sp; const out = [], inB = (x, y) => BUILDINGS.some(b => x > b.x - 10 && x < b.x + b.w + 10 && y > b.y - 10 && y < b.y + b.h + 10);
  st.spots.forEach((k, i) => {
    const p = nvPos(k); let best = { x: p.x, y: p.y };
    for (let t = 0; t < 60; t++) { const a = i * 2.4 + t * 0.9, r = (st.spread || 90) * (0.5 + t * 0.1), x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r;
      if (landSDF(x, y) > 45 && !inB(x, y) && out.every(o => dist(o.x, o.y, x, y) > 70)) { best = { x, y }; break; } }
    out.push(best);
  });
  return st._sp = out;
}
function nvWaypoint() { const t = nvTargets()[0]; S.waypoint = t ? { x: t.x, y: t.y } : null; }
function nvText() {
  const m = nvMis(), n = NV(); if (!m) return '🐷 Сюжет пока закончился';
  let s = m.txt; const st = m.step;
  if (st.k === 'items') { const got = (n.st.got || []).length; s += ' (' + got + '/' + st.spots.length + ')'; if (st.time) s += ' · ⏱ ' + Math.max(0, Math.ceil(st.time - (n.st.tt || 0))) + ' с'; }
  if (st.k === 'drive' && st.at.length > 1) s += ' (' + (n.st.di || 0) + '/' + st.at.length + ')';
  return s;
}
function nvDone() {
  const n = NV(), m = nvMis(); if (!m) return; const final = m.final;
  if (m.reward) { S.cash += m.reward; toast('✅ Миссия выполнена +' + m.reward + ' ₽'); sfx.coin(); } else toast('✅ Миссия выполнена'); UI.hud();
  S.q = 'nv_wait'; S.waypoint = null;
  const next = () => { if (final) { n.done = true; S.q = 'end'; S.waypoint = null; UI.big('🐷 Конец ветки', 'Ты прошёл эту историю. Сюжет продолжится в следующем релизе!\nА пока — гуляй, грабь, катайся и танцуй.', () => { }); saveGame(); } else { n.i++; nvStart(); } };
  if (m.outro) cineSay(m.outro, next); else next();
}
function nvAt(key, r, inside) {
  const p = nvPos(key); if (inside) return !!(SC && SC.b && (key === 'home' ? SC.b.isHome : SC.b.kind === key));
  if (SC) return false; return dist(P.x, P.y, p.x, p.y) < (r || 120);
}
let nvEmoT = 0, nvLast = 0;
function nvTick() {
  if (!G.running || S.q !== 'nv' || UI.anyOpen()) return; const n = NV(), m = nvMis(); if (!m) return; const st = m.step, now = performance.now(), dt = Math.min(1, (now - (nvLast || now)) / 1000); nvLast = now;
  if (st.k === 'go') { if (nvAt(st.at, st.r, st.inside)) nvDone(); }
  else if (st.k === 'items') {
    const sp = nvSpots(st); n.st.got = n.st.got || [];
    if (st.time) { n.st.tt = (n.st.tt || 0) + dt; if (n.st.tt > st.time) { toast('⏱ Время вышло! Челлендж сначала.'); n.st.got = []; n.st.tt = 0; nvWaypoint(); } }
    sp.forEach((o, i) => { if (!n.st.got.includes(i) && !SC && dist(P.x, P.y, o.x, o.y) < 60) { n.st.got.push(i); sfx.coin(); toast('✔ Найдено ' + n.st.got.length + '/' + sp.length); nvWaypoint(); saveGame(); } });
    if (n.st.got.length >= sp.length) nvDone();
  } else if (st.k === 'drive') {
    const i = n.st.di || 0, tgt = st.at[i]; if (!tgt) return; const c = P.car;
    if (!c) { if (n.st.warn !== 1 && (n.st.di || 0) === 0 && dist(P.x, P.y, nvPos(tgt).x, nvPos(tgt).y) < 90) { n.st.warn = 1; toast('Нужна машина — сядь за руль 🚗'); } return; }
    if (st.hp && c.hp < st.hp) { if (T - (n.st.hw || -99) > 8) { n.st.hw = T; toast('Машина слишком разбита (нужно HP ≥ ' + st.hp + '). Возьми другую!'); } return; }
    if (dist(c.x, c.y, nvPos(tgt).x, nvPos(tgt).y) < (st.r || 160)) { n.st.di = i + 1; if (n.st.di >= st.at.length) nvDone(); else { toast('✔ Следующая точка'); nvWaypoint(); saveGame(); } }
  } else if (st.k === 'emote') {
    const near = st.at ? (!SC && dist(P.x, P.y, nvPos(st.at).x, nvPos(st.at).y) < (st.r || 220)) : !SC;
    let cnt = 0; if (st.n > 0 && !SC) for (const p of G.peds) if (p.alive !== false && p.kind !== 'cat' && p.kind !== 'pigeon' && dist(p.x, p.y, P.x, P.y) < 260) cnt++;
    if (near && typeof EM !== 'undefined' && EM.id >= 0 && cnt >= (st.n || 0)) { nvEmoT += dt; if (nvEmoT >= (st.sec || 2)) { nvEmoT = 0; nvDone(); } } else nvEmoT = Math.max(0, nvEmoT - dt);
  }
}
setInterval(nvTick, 350);

// типы на Дынях для тех, у кого сюжет уже «закончился» до появления новеллы
setInterval(() => {
  if (!G.running || SC || UI.anyOpen() || S.q !== 'end' || !nvNeedIntro()) return;
  const m = SPECIAL.meet; if (dist(P.x, P.y, m.x, m.y) > 500) return; ensureTypes();
  if (dist(P.x, P.y, m.x, m.y) < 110 && T - (G.talkT || -99) > 3) { G.talkT = T; nvIntro(); }
}, 500);

/* ---------- визуал, текст, цель ---------- */
function nvDraw() {
  if (S.q !== 'nv') return; const m = nvMis(); if (!m || m.step.k !== 'items') return; const n = NV(), sp = nvSpots(m.step);
  sp.forEach((o, i) => { if ((n.st.got || []).includes(i)) return; if (Math.abs(o.x - G.cam.x) > VW / G.zoom || Math.abs(o.y - G.cam.y) > VH / G.zoom) return;
    const bob = Math.sin(T * 5 + i) * 4; ctx.fillStyle = 'rgba(255,230,90,' + (0.18 + Math.sin(T * 4 + i) * 0.06) + ')'; ctx.beginPath(); ctx.arc(o.x, o.y, 34, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(255,230,90,.9)'; ctx.lineWidth = 3; ctx.stroke(); drawIcon(ctx, m.step.icon || 'box', o.x, o.y - 8 + bob, 32); });
}
const _qText = questText, _qTarget = questTarget;
questText = function () { if (S.q === 'nv') return nvText(); if (S.q === 'nv_wait') return '…'; return _qText(); };
questTarget = function () { if (S.q === 'nv') { const t = nvTargets()[0]; return t || null; } return _qTarget(); };
// остальные цели (все предметы) — на карту
const _drawMapNv = () => { };
