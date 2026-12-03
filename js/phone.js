/* ===== Приложения в телефоне: Персик Дроп, ТикТок, Камера, Слива кликер, Звонилка ===== */
(function () {
  const $$ = id => document.getElementById(id);
  const rr = (a, b) => a + Math.random() * (b - a), ri = (a, b) => Math.floor(rr(a, b + 1));
  const fmt = n => Math.floor(n).toLocaleString('ru-RU').replace(/ /g, ' ');

  /* --- новые пиксельные иконки --- */
  function regIcon(name, rows, pal) {
    const c = document.createElement('canvas'); c.width = 12; c.height = 12; const x = c.getContext('2d');
    rows.forEach((row, y) => { for (let i = 0; i < 12; i++) { const ch = row[i]; if (ch && ch !== '.' && pal[ch]) { x.fillStyle = pal[ch]; x.fillRect(i, y, 1, 1); } } });
    ICO[name] = c; ICO_URL[name] = c.toDataURL();
  }
  regIcon('heart', ['............', '.rrr....rrr.', 'rRRRr..rRRRr', 'rRwRRrrRRRRr', 'rRRRRRRRRRRr', 'rRRRRRRRRRRr', '.rRRRRRRRRr.', '..rRRRRRRr..', '...rRRRRr...', '....rRRr....', '.....rr.....', '............'], { r: '#a1102a', R: '#ff3b5c', w: '#ffd0d8' });
  regIcon('peach', ['......gg....', '.....gGg....', '...ooooooo..', '..oOOOOOOOo.', '.oOOwOOOOOOo', '.oOOwOOOOOOo', '.oOOOOOOOOpo', '.oOOOOOOOppo', '..oOOOOOOpo.', '...oOOOOpo..', '....oooooo..', '............'], { o: '#c8501e', O: '#ffa05a', w: '#ffe0b8', p: '#e0703a', g: '#2f8f3a', G: '#5fcf5a' });
  regIcon('tiktok', ['kkkkkkkkkkkk', 'kkkkkkkkkkkk', 'kkkkkwwwkkkk', 'kkkkkwcwwkkk', 'kkkkkwkkwwkk', 'kkkkkwkkkwkk', 'kkkkkwkkkkkk', 'kkpwwwkkkkkk', 'kcwwwwkkkkkk', 'kcwwwwkkkkkk', 'kkcwwkkkkkkk', 'kkkkkkkkkkkk'], { k: '#151520', w: '#ffffff', c: '#25f4ee', p: '#fe2c55' });
  regIcon('camera', ['............', '...gggg.....', '.gggggggggg.', '.gggggggggg.', '.gggkkkkgggg', '.ggkbbbbkggg', '.ggkbwbbkggg', '.ggkbbbbkggg', '.gggkkkkgggg', '.gggggggggg.', '............', '............'], { g: '#c9ccd6', k: '#2a2a36', b: '#4a8fe0', w: '#d6ecff' });
  const ic = (n, cls) => '<i class="ic" style="background-image:url(' + ICO_URL[n] + ')' + (cls ? ';' + cls : '') + '"></i>';

  /* --- состояние приложений (хранится в сохранении) --- */
  function A() {
    if (!S.app) S.app = {};
    const a = S.app; a.sliv = a.sliv || 0; a.slUp = a.slUp || {}; a.inv = a.inv || []; a.likes = a.likes || 0; a.liked = a.liked || {}; a.photos = a.photos || []; a.tkSeen = a.tkSeen || 0;
    return a;
  }

  /* --- рабочий стол --- */
  const APPS = [
    { id: 'dial', n: 'Звонилка', icon: 'phone', col: '#1f9d55' },
    { id: 'peach', n: 'Персик Дроп', icon: 'peach', col: '#e8643a' },
    { id: 'tiktok', n: 'Тик Ток', icon: 'tiktok', col: '#151520' },
    { id: 'cam', n: 'Камера', icon: 'camera', col: '#4a4a66' },
    { id: 'sliva', n: 'Слива кликер', icon: 'plum', col: '#7b2fbf' },
  ];
  let curApp = null, stopApp = null;
  const dialOpen = phoneOpen;       // старая звонилка (из story.js)

  function show(which) { ['phHome', 'phApp', 'phDial'].forEach(i => $$(i).classList.toggle('hidden', i !== which)); }
  function home() {
    if (stopApp) { stopApp(); stopApp = null; } curApp = null; show('phHome');
    const g = $$('phGrid'); g.innerHTML = '';
    APPS.forEach(a => { const b = document.createElement('button'); b.className = 'appb'; b.innerHTML = '<span class="appi" style="background:' + a.col + '">' + ic(a.icon) + '</span>' + a.n; b.onclick = () => openApp(a.id); g.appendChild(b); });
  }
  window.phoneOpen = function () { $$('phone').classList.remove('hidden'); home(); };
  function openApp(id) {
    if (stopApp) { stopApp(); stopApp = null; }
    A(); curApp = id;
    if (id === 'dial') { dialOpen(); show('phDial'); return; }
    show('phApp'); const body = $$('phBody'); body.innerHTML = ''; const app = APPS.find(a => a.id === id); $$('phTitle').textContent = app.n;
    ({ peach: appPeach, tiktok: appTik, cam: appCam, sliva: appSliva })[id](body);
  }
  $$('phBack').onclick = home; $$('phClose0').onclick = () => $$('phone').classList.add('hidden'); $$('phClose').onclick = home;
  const money = () => { UI.hud(); };

  /* ================= ПЕРСИК ДРОП (прототип апгрейдера) ================= */
  const ITEMS = [['Косточка', 5], ['Сухарик', 20], ['Слива', 40], ['Носок', 80], ['Жирный свин', 150], ['Семечки бабки', 300], ['Голубь', 600], ['Ключ от подъезда', 1200], ['Золотая слива', 3000], ['Скибиди-персик', 10000]];
  const itemCol = p => p >= 3000 ? '#e0a43a' : p >= 600 ? '#c4122f' : p >= 150 ? '#7b2fbf' : p >= 40 ? '#2f7fd0' : '#6a6a7a';
  const CASES = [{ n: 'Косточка', price: 50 }, { n: 'Персик', price: 200 }, { n: 'Золотой персик', price: 1000 }];
  const MULT = [[0.1, 38], [0.4, 32], [0.9, 15], [1.5, 9], [3, 4], [10, 1.8], [40, 0.2]];       // мат. ожидание ≈ 0.82
  function dropFor(price) {
    let r = Math.random() * 100, m = 0.1; for (const [k, w] of MULT) { if ((r -= w) < 0) { m = k; break; } }
    const goal = price * m; let best = ITEMS[0], bd = 1e9; for (const it of ITEMS) { const d = Math.abs(Math.log(it[1] / goal)); if (d < bd) { bd = d; best = it; } } return best;
  }
  const itmHTML = it => '<div class="itm" style="background:' + itemCol(it[1]) + '">' + it[0][0] + '</div>';
  function appPeach(body) {
    let tab = 'cases', up = { src: -1, tgt: -1 }, spinning = false, res = '';
    const a = A();
    function render() {
      const wanted = S.wanted >= 0.999;
      body.innerHTML = '<div class="pdbal"><span>' + ic('cash') + ' ' + fmt(S.cash) + ' ₽</span><span>' + ic('peach') + ' предметов: ' + a.inv.length + '</span></div>' +
        '<div class="tabs">' + [['cases', 'Кейсы'], ['up', 'Апгрейд'], ['inv', 'Инвентарь']].map(t => '<button data-t="' + t[0] + '" class="' + (tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>').join('') + '</div><div id="pdMain"></div><div class="pdres" id="pdRes">' + res + '</div>';
      body.querySelectorAll('.tabs button').forEach(b => b.onclick = () => { if (spinning) return; tab = b.dataset.t; res = ''; render(); });
      const m = $$('pdMain');
      if (tab === 'cases') {
        if (wanted) m.innerHTML = '<p>Сервер недоступен: пока тебя ищет полиция, Персик Дроп не работает.</p>';
        CASES.forEach(c => {
          const d = document.createElement('div'); d.className = 'ibox'; d.innerHTML = '<div class="itm" style="background:#e8643a">' + ic('peach', 'width:26px;height:26px;margin:0') + '</div><div class="grow"><b>Кейс «' + c.n + '»</b><small>внутри предметы от 5 до 10 000 ₽</small></div>';
          const b = document.createElement('button'); b.textContent = 'Открыть · ' + c.price + ' ₽'; b.disabled = S.cash < c.price || wanted || spinning;
          b.onclick = () => { S.cash -= c.price; money(); const it = dropFor(c.price); spinning = true; let n = 0; const iv = setInterval(() => { const f = ITEMS[ri(0, ITEMS.length - 1)]; $$('pdRes').textContent = f[0] + '…'; if (++n > 12) { clearInterval(iv); spinning = false; a.inv.push(it); res = 'Выпало: ' + it[0] + ' (' + fmt(it[1]) + ' ₽)'; sfx.coin(); render(); } }, 90); };
          d.appendChild(b); m.appendChild(d);
        });
      } else if (tab === 'inv') {
        if (!a.inv.length) m.innerHTML = '<p>Пусто. Открой кейс.</p>';
        else {
          const tot = a.inv.reduce((s, x) => s + x[1], 0); const all = document.createElement('div'); all.className = 'ibox'; all.innerHTML = '<div class="grow">Всё вместе: <b>' + fmt(tot) + ' ₽</b></div>'; const sb = document.createElement('button'); sb.textContent = 'Продать всё'; sb.onclick = () => { S.cash += tot; a.inv = []; sfx.coin(); money(); res = '+' + fmt(tot) + ' ₽'; render(); }; all.appendChild(sb); m.appendChild(all);
          a.inv.forEach((it, i) => { const d = document.createElement('div'); d.className = 'ibox'; d.innerHTML = itmHTML(it) + '<div class="grow"><b>' + it[0] + '</b><small>' + fmt(it[1]) + ' ₽</small></div>'; const b = document.createElement('button'); b.className = 'alt'; b.textContent = 'Продать'; b.onclick = () => { S.cash += it[1]; a.inv.splice(i, 1); sfx.coin(); money(); render(); }; d.appendChild(b); m.appendChild(d); });
        }
      } else {
        const src = a.inv[up.src], tgts = src ? ITEMS.filter(t => t[1] > src[1] && t[1] <= src[1] * 12) : [];
        if (up.src >= a.inv.length) up.src = -1;
        const chance = src && up.tgt >= 0 && tgts[up.tgt] ? Math.max(0.02, Math.min(0.9, src[1] / tgts[up.tgt][1] * 0.9)) : 0;
        m.innerHTML = '<small>1. Выбери свой предмет</small><div class="row" id="upSrc"></div><small>2. Выбери цель</small><div class="row" id="upTgt"></div><canvas id="upWheel" width="200" height="200" style="display:block;margin:8px auto"></canvas>';
        a.inv.forEach((it, i) => { const d = document.createElement('div'); d.innerHTML = itmHTML(it); d.firstChild.classList.toggle('sel', i === up.src); d.firstChild.onclick = () => { if (spinning) return; up = { src: i, tgt: -1 }; res = ''; render(); }; $$('upSrc').appendChild(d.firstChild); });
        if (!a.inv.length) $$('upSrc').innerHTML = '<small>Нет предметов — открой кейс.</small>';
        tgts.forEach((it, i) => { const d = document.createElement('div'); d.innerHTML = itmHTML(it); d.firstChild.classList.toggle('sel', i === up.tgt); d.firstChild.onclick = () => { if (spinning) return; up.tgt = i; res = ''; render(); }; $$('upTgt').appendChild(d.firstChild); });
        const cv = $$('upWheel'), c = cv.getContext('2d');
        const draw = ang => { c.clearRect(0, 0, 200, 200); c.lineWidth = 18; c.strokeStyle = '#c4122f'; c.beginPath(); c.arc(100, 100, 80, 0, 7); c.stroke(); if (chance) { c.strokeStyle = '#1f9d55'; c.beginPath(); c.arc(100, 100, 80, -Math.PI / 2, -Math.PI / 2 + chance * 6.2832); c.stroke(); }
          c.save(); c.translate(100, 100); c.rotate(ang); c.fillStyle = '#ffe45e'; c.beginPath(); c.moveTo(0, -98); c.lineTo(-9, -64); c.lineTo(9, -64); c.fill(); c.restore(); c.fillStyle = '#fff'; c.font = '700 22px system-ui'; c.textAlign = 'center'; c.fillText(chance ? Math.round(chance * 100) + '%' : '—', 100, 108); };
        draw(0);
        const go = document.createElement('button'); go.className = 'big'; go.textContent = 'Апгрейд'; go.disabled = !chance || spinning; m.appendChild(go);
        go.onclick = () => {
          spinning = true; go.disabled = true; const win = Math.random() < chance, sec = chance * 360, th = win ? rr(3, Math.max(4, sec - 3)) : rr(Math.min(357, sec + 3), 358); const total = (360 * 4 + th) * Math.PI / 180, t0 = performance.now();
          const tick = now => { const k = Math.min(1, (now - t0) / 3000), e = 1 - Math.pow(1 - k, 3); draw(total * e); if (k < 1) requestAnimationFrame(tick); else {
            spinning = false; const tg = tgts[up.tgt]; a.inv.splice(up.src, 1); if (win) { a.inv.push(tg); res = 'Победа! Получен предмет: ' + tg[0]; sfx.coin(); } else { res = 'Не повезло. Предмет сгорел.'; sfx.hit(); } up = { src: -1, tgt: -1 }; render(); } };
          requestAnimationFrame(tick);
        };
      }
    }
    render();
  }

  /* ================= ТИК ТОК ================= */
  const SPR = {}; ['man', 'woman', 'grandma', 'cat', 'pigeon', 'type1', 'type2', 'gift'].forEach(n => { const im = new Image(); im.src = 'assets/' + n + '.png'; SPR[n] = im; });
  const TXT = ['бабушка узнала цену на сливы', 'когда в ПВЗ сказали «жирный свин»', 'кот увидел пустую миску', 'голубь украл семечки у деда', 'POV: ты ждёшь 13:56 на Дыни', 'угнал машину — и ничего не было', 'тётка из 333 квартиры снова за дверью', 'скибиди-слива уже здесь', 'СБЕБРАБАНК одобрил кредит под 300%', 'утро в Сливограде', 'типы с улицы Дыни снова что-то знают', 'как я нашёл ключи от подъезда'];
  const USR = ['@babka_slivograda', '@zhirny_svin', '@pigeon_gang', '@aunt333', '@dyni_boys', '@skibidist43', '@kot_tolstyi'];
  const NAMES = Object.keys(SPR), MODES = ['bounce', 'spin', 'orbit', 'zoom', 'slide'];
  function clip(i) {
    let s = (i * 9301 + 49297) % 233280; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    return { i, txt: TXT[Math.floor(r() * TXT.length)], usr: USR[Math.floor(r() * USR.length)], hue: Math.floor(r() * 360), mode: MODES[Math.floor(r() * MODES.length)], sp: [NAMES[Math.floor(r() * NAMES.length)], NAMES[Math.floor(r() * NAMES.length)]], n: 2 + Math.floor(r() * 2), likes: 100 + Math.floor(r() * 9000) };
  }
  function appTik(body) {
    const a = A(); let idx = a.tkSeen || 0, alive = true, t = 0, last = performance.now(), cl = clip(idx);
    body.innerHTML = '<div id="tkWrap"><canvas id="tkc" width="270" height="420"></canvas><video id="tkv" playsinline loop preload="auto"></video><div class="tkcap"><b id="tkU"></b><span id="tkT"></span></div><div class="tkside"><div><button id="tkLike"></button><div id="tkL"></div></div><button id="tkUp">▲</button><button id="tkDn">▼</button></div></div><small>Листай ▲▼ или свайпом, двойной тап — лайк</small><div id="tkAd" class="hidden"><div class="adTag">Реклама</div><div class="adFly"></div><div class="adPeach">'+ic('peach','width:84px;height:84px')+'</div><h2>ПЕРСИК ДРОП</h2><p>Открывай кейсы. Апгрейдь предметы.<br>Забирай слив!</p><small>прототип «Мусор Дропа»</small><button id="adGo" class="big">Играть</button><button id="adSkip" class="adSkip" disabled>Пропустить через 5</button></div>';
    const cv = $$('tkc'), c = cv.getContext('2d'), W = 270, H = 420;
    $$('tkWrap').appendChild($$('tkAd'));
    const vid = $$('tkv'); let curSrc = '', adOn = false, timers = [];
    function sync() { cl = clip(idx); const isV = idx % 2 === 0; if (isV) { const src = 'assets/tt/v' + (1 + (idx / 2) % 6) + '.mp4'; if (curSrc !== src) { curSrc = src; vid.src = src; } vid.style.display = ''; vid.muted = S.sound === false; if (!adOn) { const pr = vid.play(); if (pr && pr.catch) pr.catch(() => { vid.muted = true; vid.play().catch(() => { }); }); } } else { vid.pause(); vid.style.display = 'none'; curSrc = ''; } a.tkSeen = idx; $$('tkU').textContent = cl.usr; $$('tkT').textContent = cl.txt; const lk = !!a.liked[idx]; $$('tkLike').innerHTML = ic('heart', lk ? '' : 'filter:grayscale(1) brightness(1.6)'); $$('tkL').textContent = fmt(cl.likes + (lk ? 1 : 0)); }
    function like() { if (!a.liked[idx]) { a.liked[idx] = 1; a.likes++; } else { delete a.liked[idx]; a.likes--; } sync(); }
    const go = d => { idx = Math.max(0, idx + d); sync(); };
    $$('tkLike').onclick = like; $$('tkUp').onclick = () => go(-1); $$('tkDn').onclick = () => go(1);
    const w = $$('tkWrap'); let y0 = null, lastTap = 0;
    w.onpointerdown = e => { if (e.target.closest('button')) return; y0 = e.clientY; const now = performance.now(); if (now - lastTap < 320) { like(); } lastTap = now; };
    w.onpointerup = e => { if (y0 === null) return; const dy = e.clientY - y0; y0 = null; if (dy < -50) go(1); else if (dy > 50) go(-1); };
    w.onwheel = e => { go(e.deltaY > 0 ? 1 : -1); };

    function showAd() {
      if (!alive || adOn || $$('phone').classList.contains('hidden') || curApp !== 'tiktok') return; adOn = true; vid.pause(); const ad = $$('tkAd'); ad.classList.remove('hidden'); sfx.ok(); a.ads = (a.ads || 0) + 1;
      const fly = ad.querySelector('.adFly'); if (!fly.children.length) ['cash', 'box', 'gift', 'plum', 'key', 'cash'].forEach((n, k) => { const e = document.createElement('i'); e.className = 'ic'; e.style.cssText = 'background-image:url(' + ICO_URL[n] + ');left:' + (8 + k * 16) + '%;animation-delay:' + (k * 0.5) + 's'; fly.appendChild(e); });
      const sk = $$('adSkip'); let left = 5; sk.disabled = true; sk.textContent = 'Пропустить через ' + left;
      const iv = setInterval(() => { left--; if (left > 0) sk.textContent = 'Пропустить через ' + left; else { clearInterval(iv); sk.disabled = false; sk.textContent = 'Пропустить ▸'; } }, 1000); timers.push(iv);
      const close = () => { clearInterval(iv); adOn = false; ad.classList.add('hidden'); if (alive && idx % 2 === 0) { vid.play().catch(() => { }); } timers.push(setTimeout(showAd, rr(25000, 60000))); };
      sk.onclick = close; $$('adGo').onclick = () => { clearInterval(iv); adOn = false; ad.classList.add('hidden'); openApp('peach'); };
    }
    timers.push(setTimeout(showAd, rr(6000, 16000)));
    sync();
    function frame(now) {
      if (!alive || $$('phone').classList.contains('hidden') || curApp !== 'tiktok') return; const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'hsl(' + cl.hue + ',70%,38%)'); g.addColorStop(1, 'hsl(' + (cl.hue + 60) % 360 + ',70%,14%)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.fillStyle = 'rgba(255,255,255,.08)'; for (let k = 0; k < 8; k++) { const yy = ((k * 70 + t * 60) % (H + 70)) - 70; c.fillRect(0, yy, W, 26); }
      const beat = Math.abs(Math.sin(t * 5.2)); c.fillStyle = 'rgba(255,255,255,' + (0.05 + beat * 0.1) + ')'; c.beginPath(); c.arc(W / 2, H / 2 - 30, 90 + beat * 30, 0, 7); c.fill();
      for (let k = 0; k < cl.n; k++) {
        const im = SPR[cl.sp[k % 2]]; if (!im.complete || !im.naturalHeight) continue; const hh = 150 + (k === 0 ? 40 : 0), ww = im.naturalWidth / im.naturalHeight * hh; let x = W / 2 + (k - (cl.n - 1) / 2) * 90, y = H / 2 + 60 + (k % 2) * 16, rot = 0, sc = 1;
        const p = t * 3 + k * 1.7;
        if (cl.mode === 'bounce') y -= Math.abs(Math.sin(p * 1.4)) * 70; else if (cl.mode === 'spin') rot = p; else if (cl.mode === 'orbit') { x = W / 2 + Math.cos(p) * 70; y = H / 2 + 30 + Math.sin(p) * 40; } else if (cl.mode === 'zoom') sc = 1 + 0.25 * Math.sin(p * 2); else x = ((t * 80 + k * 140) % (W + 160)) - 80;
        c.save(); c.translate(x, y); c.rotate(rot); c.scale(sc, sc); c.drawImage(im, -ww / 2, -hh, ww, hh); c.restore();
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame); stopApp = () => { alive = false; vid.pause(); timers.forEach(t => { clearTimeout(t); clearInterval(t); }); };
  }

  /* ================= КАМЕРА ================= */
  const shots = [];   // снимки основной камеры живут только до перезагрузки
  function appCam(body) {
    const a = A(); let selfie = true, alive = true;
    body.innerHTML = '<div class="camv"><canvas id="camc" width="300" height="400"></canvas><img id="camImg" class="hidden" alt=""><div id="camFlash"></div></div>' +
      '<div class="row" style="align-items:center;margin-top:8px"><button id="camMode" class="big alt" style="margin:0;padding:10px 14px">Селфи</button><button id="camShut" class="shut" aria-label="Снять"></button><button id="camGal" class="big alt" style="margin:0;padding:10px 14px">Галерея</button></div><div id="camGalBox"></div>';
    const cv = $$('camc'), c = cv.getContext('2d'), img = $$('camImg'), main = document.getElementById('c');
    function frame() {
      if (!alive || $$('phone').classList.contains('hidden') || curApp !== 'cam') return;
      c.fillStyle = '#1b1b26'; c.fillRect(0, 0, 300, 400);
      if (selfie) {
        const f = (typeof IMG !== 'undefined' && IMG.idle && IMG.idle[0]) || null; if (f) { const hh = 300, ww = (f.width || f.naturalWidth) / (f.height || f.naturalHeight) * hh; try { c.drawImage(f, 150 - ww / 2, 70, ww, hh); } catch (e) { } }
        c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 3; c.beginPath(); c.ellipse(150, 170, 86, 112, 0, 0, 7); c.stroke();
      } else { try { const k = Math.max(300 / main.width, 400 / main.height), sw = 300 / k, sh = 400 / k; c.drawImage(main, (main.width - sw) / 2, (main.height - sh) / 2, sw, sh, 0, 0, 300, 400); } catch (e) { } }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    $$('camMode').onclick = () => { selfie = !selfie; $$('camMode').textContent = selfie ? 'Селфи' : 'Основная'; img.classList.add('hidden'); cv.classList.remove('hidden'); };
    $$('camShut').onclick = () => {
      const fl = $$('camFlash'); fl.classList.add('on'); setTimeout(() => fl.classList.remove('on'), 60); sfx.ok();
      let src;
      if (selfie) { src = 'assets/selfie.jpg'; if (a.photos.length < 30) a.photos.push({ d: S.day, t: clockStr() }); }
      else { const o = document.createElement('canvas'); o.width = 300; o.height = Math.round(300 * main.height / main.width); o.getContext('2d').drawImage(main, 0, 0, o.width, o.height); src = o.toDataURL('image/jpeg', 0.8); shots.push(src); if (shots.length > 12) shots.shift(); }
      img.src = src; img.classList.remove('hidden'); cv.classList.add('hidden');
    };
    $$('camGal').onclick = () => {
      img.classList.add('hidden'); cv.classList.remove('hidden');
      const box = $$('camGalBox'); box.innerHTML = '<div class="gal"></div>'; const g = box.firstChild;
      const all = a.photos.map(p => ({ s: 'assets/selfie.jpg', c: 'День ' + p.d + ' ' + p.t })).concat(shots.map(s => ({ s, c: 'Снимок' })));
      if (!all.length) box.innerHTML = '<p>Пока ни одного снимка.</p>';
      all.forEach(p => { const im = document.createElement('img'); im.src = p.s; im.title = p.c; im.onclick = () => { img.src = p.s; img.classList.remove('hidden'); cv.classList.add('hidden'); }; g.appendChild(im); });
    };
    stopApp = () => { alive = false; };
  }

  /* ================= СЛИВА КЛИКЕР ================= */
  const UPS = [
    { id: 'finger', n: 'Крепкий палец', d: '+1 слива за клик', base: 25, g: 1.6, click: 1 },
    { id: 'granny', n: 'Бабушка', d: '+1 слива в секунду', base: 100, g: 1.35, ps: 1 },
    { id: 'cat', n: 'Толстый кот', d: '+5 слив в секунду', base: 600, g: 1.35, ps: 5 },
    { id: 'pigeon', n: 'Голубь-курьер', d: '+25 слив в секунду', base: 3500, g: 1.38, ps: 25 },
    { id: 'pig', n: 'Жирный свин', d: '+120 слив в секунду', base: 20000, g: 1.4, ps: 120 },
  ];
  const upCost = u => Math.floor(u.base * Math.pow(u.g, A().slUp[u.id] || 0));
  const perClick = () => 1 + UPS.reduce((s, u) => s + (u.click || 0) * (A().slUp[u.id] || 0), 0);
  const perSec = () => UPS.reduce((s, u) => s + (u.ps || 0) * (A().slUp[u.id] || 0), 0);
  setInterval(() => { if (typeof G !== 'undefined' && G.running && S.app) S.app.sliv += perSec() * 0.25; }, 250);
  function appSliva(body) {
    const a = A(); let alive = true;
    body.innerHTML = '<div class="slbig" id="slN"></div><div style="text-align:center;font-size:13px;opacity:.8" id="slS"></div><button id="slBtn">' + ic('plum') + '</button><div class="ibox"><div class="grow">Обмен: 100 слив → 5 ₽<small id="slX"></small></div><button id="slEx">Обменять всё</button></div><div id="slUp"></div>';
    const upd = () => { $$('slN').textContent = fmt(a.sliv) + ' слив'; $$('slS').textContent = '+' + perClick() + ' за клик · ' + fmt(perSec()) + ' в секунду'; $$('slX').textContent = 'можно получить: ' + fmt(Math.floor(a.sliv / 100) * 5) + ' ₽'; $$('slEx').disabled = a.sliv < 100;
      UPS.forEach(u => { const b = document.getElementById('up_' + u.id); if (b) b.disabled = a.sliv < upCost(u); }); };
    const list = $$('slUp'); UPS.forEach(u => { const d = document.createElement('div'); d.className = 'ibox'; d.innerHTML = '<div class="grow"><b>' + u.n + '</b> <span id="lv_' + u.id + '"></span><small>' + u.d + '</small></div>'; const b = document.createElement('button'); b.id = 'up_' + u.id;
      const lab = () => { b.textContent = fmt(upCost(u)) + ' слив'; $$('lv_' + u.id).textContent = 'ур. ' + (a.slUp[u.id] || 0); };
      b.onclick = () => { if (a.sliv >= upCost(u)) { a.sliv -= upCost(u); a.slUp[u.id] = (a.slUp[u.id] || 0) + 1; sfx.coin(); upd(); render(); } };
      b.lab = lab; d.appendChild(b); list.appendChild(d); lab(); });
    function render() { UPS.forEach(u => { const b = document.getElementById('up_' + u.id); b.lab(); }); upd(); }
    $$('slBtn').onpointerdown = e => { a.sliv += perClick(); const p = document.createElement('div'); p.textContent = '+' + perClick(); p.style.cssText = 'position:fixed;left:' + e.clientX + 'px;top:' + e.clientY + 'px;color:#ffe45e;font-weight:800;pointer-events:none;transition:all .6s;z-index:40;text-shadow:0 1px 3px #000'; document.body.appendChild(p); requestAnimationFrame(() => { p.style.top = (e.clientY - 60) + 'px'; p.style.opacity = 0; }); setTimeout(() => p.remove(), 650); upd(); };
    $$('slEx').onclick = () => { const k = Math.floor(a.sliv / 100); if (!k) return; a.sliv -= k * 100; S.cash += k * 5; sfx.coin(); money(); toast('+' + fmt(k * 5) + ' ₽'); upd(); };
    render(); const iv = setInterval(() => { if (!alive || $$('phone').classList.contains('hidden') || curApp !== 'sliva') { clearInterval(iv); return; } upd(); }, 250);
    stopApp = () => { alive = false; clearInterval(iv); };
  }
})();


/* ---------- колесо эмоций ---------- */
const EMOTES = [
  { n: 'Спокойно', e: '🙌', h: 66, meta: { n: 76, fw: 381, fh: 240, cols: 8, fps: 12 } },
  { n: 'Танцы', e: '🕺', h: 104, meta: { n: 92, fw: 169, fh: 240, cols: 8, fps: 12 } },
  { n: 'Лихой', e: '😄', h: 104, meta: { n: 92, fw: 110, fh: 240, cols: 8, fps: 12 } },
  { n: 'Мини-босс', e: '🧍', h: 98, meta: { n: 78, fw: 114, fh: 240, cols: 8, fps: 12 } },
];
const EM = { id: -1, t0: 0, img: [], aud: [] };
function emoteStop() { if (EM.id >= 0 && EM.aud[EM.id]) { try { EM.aud[EM.id].pause(); } catch (e) { } } EM.id = -1; }
function emoteStart(i) {
  emoteStop(); if (P.car) return;
  if (!EM.img[i]) { EM.img[i] = new Image(); EM.img[i].src = 'assets/emotes/e' + i + '.webp'; }
  if (!EM.aud[i]) { try { EM.aud[i] = new Audio('assets/emotes/e' + i + '.m4a'); EM.aud[i].volume = 0.85; } catch (e) { } }
  EM.id = i; EM.t0 = T; EM.wait = 0;
  if (S.sound !== false && EM.aud[i]) { try { EM.aud[i].currentTime = 0; const pr = EM.aud[i].play(); if (pr && pr.catch) pr.catch(() => { }); } catch (e) { } }
}
function drawEmote(x, y, face) {
  if (EM.id < 0) return false;
  const e = EMOTES[EM.id], m = e.meta, img = EM.img[EM.id];
  if (P.car || P.hitT > 0 || T - EM.t0 > m.n / m.fps + 0.05) { emoteStop(); return false; }
  if (!img || !img.complete || !img.naturalWidth) return false;
  const k = Math.min(m.n - 1, Math.floor((T - EM.t0) * m.fps)), sx = (k % m.cols) * m.fw, sy = Math.floor(k / m.cols) * m.fh, dh = e.h, dw = dh * m.fw / m.fh;
  if (face < 0) { ctx.save(); ctx.translate(x, 0); ctx.scale(-1, 1); ctx.drawImage(img, sx, sy, m.fw, m.fh, -dw / 2, y + 6 - dh, dw, dh); ctx.restore(); }
  else ctx.drawImage(img, sx, sy, m.fw, m.fh, x - dw / 2, y + 6 - dh, dw, dh);
  return true;
}
let ewRaf = 0;
function ewAnim() {
  const ew = $('ewheel'); if (ew.classList.contains('hidden')) { ewRaf = 0; return; }
  ew.querySelectorAll('canvas').forEach(cv => {
    const i = +cv.dataset.i, e = EMOTES[i], m = e.meta, img = EM.img[i]; if (!img || !img.complete || !img.naturalWidth) return;
    const c = cv.getContext('2d'), W = cv.width, H = cv.height; c.clearRect(0, 0, W, H);
    const k = Math.floor(performance.now() / 1000 * m.fps) % m.n, sx = (k % m.cols) * m.fw, sy = Math.floor(k / m.cols) * m.fh, sc = Math.min(W / m.fw, H / m.fh) * 0.92, dw = m.fw * sc, dh = m.fh * sc;
    c.drawImage(img, sx, sy, m.fw, m.fh, (W - dw) / 2, H - dh - 2, dw, dh);
  });
  ewRaf = requestAnimationFrame(ewAnim);
}
function buildEWheel() {
  const ring = $('ering'); ring.querySelectorAll('.wslot').forEach(n => n.remove());
  $('ename').textContent = 'Эмоции'; $('esub').textContent = '';
  EMOTES.forEach((em, i) => {
    if (!EM.img[i]) { EM.img[i] = new Image(); EM.img[i].src = 'assets/emotes/e' + i + '.webp'; }
    const a = -Math.PI / 2 + i * Math.PI * 2 / EMOTES.length, b = document.createElement('button');
    b.className = 'wslot'; b.style.left = (50 + Math.cos(a) * 36) + '%'; b.style.top = (50 + Math.sin(a) * 36) + '%'; b.style.width = b.style.height = '30%';
    const cv = document.createElement('canvas'); cv.width = 160; cv.height = 160; cv.dataset.i = i; cv.style.cssText = 'width:100%;height:100%;pointer-events:none'; b.appendChild(cv);
    b.onclick = () => { if (P.car) { $('esub').textContent = 'В машине нельзя'; return; } $('ewheel').classList.add('hidden'); emoteStart(i); };
    ring.appendChild(b);
  });
  if (!ewRaf) ewRaf = requestAnimationFrame(ewAnim);
}
function openEWheel() { if (UI.anyOpen()) return; buildEWheel(); $('ewheel').classList.remove('hidden'); if (!ewRaf) ewRaf = requestAnimationFrame(ewAnim); }
$('bEmo').onclick = () => openEWheel();
$('ewheel').addEventListener('pointerdown', e => { if (e.target === $('ewheel')) $('ewheel').classList.add('hidden'); });
$('ecenter').onclick = () => $('ewheel').classList.add('hidden');
window.addEventListener('keydown', e => { if (e.code === 'KeyG' && !e.repeat) { if (!$('ewheel').classList.contains('hidden')) $('ewheel').classList.add('hidden'); else openEWheel(); } });

if (/GTA2App/.test(navigator.userAgent)) { const a = document.getElementById('mApk'); if (a) a.style.display = 'none'; }
