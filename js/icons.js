'use strict';
/* ======================  Пиксельные иконки вместо эмодзи  ====================== */
const PAL = { k: '#1b1b24', w: '#ffffff', g: '#a7adb4', G: '#5c6168', r: '#e03131', R: '#8f1d1d', o: '#f08c00', y: '#ffd43b', l: '#40c057', d: '#2b8a3e', b: '#339af0', B: '#1c5fa8', c: '#a5e8f2', p: '#9c36b5', P: '#d6a8ff', m: '#f783ac', n: '#a0662b', N: '#6b3f17', t: '#f2d49b', s: '#ffc9a0' };
const ART = {
  cash: ['............', '............', 'kkkkkkkkkkkk', 'kllllllllllk', 'klllyyyylllk', 'kllyllllyllk', 'kllyllllyllk', 'klllyyyylllk', 'kllllllllllk', 'kkkkkkkkkkkk', '............', '............'],
  bank: ['.....kk.....', '...kkggkk...', '.kkggggggkk.', 'kkkkkkkkkkkk', '.kwwkwwkwwk.', '.kwwkwwkwwk.', '.kwwkwwkwwk.', '.kwwkwwkwwk.', 'kkkkkkkkkkkk', 'kggggggggggk', 'kkkkkkkkkkkk', '............'],
  star: ['.....kk.....', '....kyyk....', '....kyyk....', 'kkkkkyykkkkk', 'kyyyyyyyyyyk', '.kyyyyyyyyk.', '..kyyyyyyk..', '..kyyyyyyk..', '.kyyykkyyyk.', '.kyykk.kyyk.', '.kyk....kyk.', '..k......k..'],
  fist: ['............', '..kkkkkkkk..', '.kssksskssk.', '.kssksskssk.', 'kksssssssssk', 'ksssssssssk.', 'ksssssssssk.', 'kksssssssk..', '.kssssssskk.', '..kssssssk..', '..kkkkkkkk..', '............'],
  gun: ['............', '............', '.kkkkkkkkkk.', '.kggggggggk.', '.kGGGGGGGGk.', '.kkkkkGkkkk.', '....kGGk....', '....kGGk....', '....kGGk....', '....kkkk....', '............', '............'],
  map: ['............', '............', 'kkkkkkkkkkkk', 'kllkbbbkyykk', 'kllkbbbkyyk.', 'kllkbrbkyyk.', 'kllkbbbkyyk.', 'kllkbbbkyykk', 'kkkkkkkkkkkk', '............', '............', '............'],
  phone: ['...kkkkkk...', '...kccccck..', '...kcccck...', '...kcccck...', '...kcccck...', '...kcccck...', '...kcccck...', '...kcccck...', '...kggggk...', '...kgkkgk...', '...kkkkkk...', '............'],
  gift: ['...rr..rr...', '..rrrrrrrr..', 'kkkkkrrkkkkk', 'kyyyyrryyyyk', 'kyyyyrryyyyk', 'kyyyyrryyyyk', 'kyyyyrryyyyk', 'kyyyyrryyyyk', 'kyyyyrryyyyk', 'kkkkkkkkkkkk', '............', '............'],
  key: ['............', '..kkkk......', '.kyyyyk.....', 'kyykkyykkkkk', 'kyk..kyyyyyk', 'kyykkyykkkyk', '.kyyyyk..kyk', '..kkkk...kkk', '............', '............', '............', '............'],
  lock: ['...kkkkkk...', '..kggggggk..', '..kg....gk..', '..kg....gk..', '.kkkkkkkkkk.', '.kyyyyyyyyk.', '.kyyykkyyyk.', '.kyyykkyyyk.', '.kyyyyyyyyk.', '.kkkkkkkkkk.', '............', '............'],
  box: ['............', '..kkkkkkkk..', '.ktttttttttk', 'kkkkkkkkkkkk', 'kttttkktttnk', 'kttttkkttttk', 'kttttkkttttk', 'kttttkkttttk', 'kttttkkttttk', 'kkkkkkkkkkkk', '............', '............'],
  cart: ['............', 'kk..........', '.kkkkkkkkkk.', '..kbbbbbbk..', '..kbbbbbbk..', '...kbbbbk...', '...kkkkkk...', '...kk..kk...', '..kgk..kgk..', '..kkk..kkk..', '............', '............'],
  burger: ['............', '...kkkkkk...', '..kooooook..', '.koyoooyook.', '.kkkkkkkkkk.', '.kddlddldk..', '.kkkkkkkkkk.', '.krrrrrrrrk.', '.kkkkkkkkkk.', '.kooooooook.', '..kkkkkkkk..', '............'],
  pill: ['............', '............', '.....kkkk...', '....krrrrk..', '...krrrrrk..', '..kwrrrrk...', '..kwwwwk....', '.kwwwwk.....', '.kwwwk......', '..kkk.......', '............', '............'],
  cop: ['....kkkk....', '...kBBBBk...', '..kBBwwBBk..', '..kBBwwBBk..', 'kkkkkkkkkkkk', '..kssssssk..', '..ksksskssk.', '..kssssssk..', '...kssmsk...', '..kBBBBBBk..', '.kBBByyBBBk.', '.kkkkkkkkkk.'],
  house: ['.....kk.....', '....krrk....', '...krrrrk...', '..krrrrrrk..', '.krrrrrrrrk.', 'kkkkkkkkkkkk', '.kttttttttk.', '.kttbbttttk.', '.kttbbttnnk.', '.kttttttnnk.', '.kkkkkkkkkk.', '............'],
  fridge: ['..kkkkkkkk..', '..kwwwwwwk..', '..kwwwwwwk..', '..kwwwwgwk..', '..kkkkkkkk..', '..kwwwwwwk..', '..kwwwwgwk..', '..kwwwwwwk..', '..kwwwwwwk..', '..kwwwwwwk..', '..kkkkkkkk..', '............'],
  bed: ['............', '............', '.kk........k', '.kn........k', '.kkkkkkkkkkk', '.kwwwbbbbbbk', '.kwwwbbbbbbk', '.kkkkkkkkkkk', '.kn........k', '.kk........k', '............', '............'],
  tv: ['............', '.kkkkkkkkkk.', '.kccccccGGk.', '.kccccccGGk.', '.kccccccGGk.', '.kccccccGGk.', '.kkkkkkkkkk.', '....kkkk....', '...kkkkkk...', '............', '............', '............'],
  sofa: ['............', '.kkkkkkkkkk.', '.kmmmmmmmmk.', 'kkmmmmmmmmkk', 'kmmkmmmmkmmk', 'kmmmmmmmmmmk', 'kkkkkkkkkkkk', '.kk......kk.', '.kk......kk.', '............', '............', '............'],
  table: ['............', '............', 'kkkkkkkkkkkk', 'kttttttttttk', 'kkkkkkkkkkkk', '.kn......nk.', '.kn......nk.', '.kn......nk.', '.kk......kk.', '............', '............', '............'],
  atm: ['..kkkkkkkk..', '..kllllllk..', '..kllllllk..', '..kkkkkkkk..', '..kggggggk..', '..kgkkkkgk..', '..kggggggk..', '..kgyyyygk..', '..kggggggk..', '..kkkkkkkk..', '............', '............'],
  plum: ['.......kk...', '......kdk...', '.....kkk....', '...kkppkk...', '..kppppppk..', '.kpPPpppppk.', '.kpPpppppPk.', '.kppppppppk.', '..kppppppk..', '...kkppkk...', '.....kk.....', '............'],
  bandage: ['............', '..........kk', '........kttk', '.......ktttk', '.......kttk.', '......kttk..', '.....ktttk..', '....ktttk...', '...kttk.....', '..kkk.......', '............', '............'],
  cup: ['............', '.kkkkkkkkk..', '.kwwwwwwwk..', '.kcccccccckk', '.kcccccccck.', '.kcccccccck.', '..kccccccck.', '..kccccckk..', '...kkkkkk...', '............', '............', '............'],
  car: ['............', '............', '...kkkkkk...', '..kbcccckk..', '.kbbcccckbk.', 'kbbbbbbbbbbk', 'kbbbbbbbbbbk', 'kkkkkkkkkkkk', '.kGGk..kGGk.', '.kkkk..kkkk.', '............', '............'],
  boom: ['.....y......', '..y..y..y...', '...yyoyy....', '.y.yoooyy.y.', 'yyyooorooyyy', '.yyoorrrooy.', 'yyyooorooyyy', '.y.yoooyy.y.', '...yyoyy....', '..y..y..y...', '.....y......', '............'],
  dizzy: ['............', '..y.....y...', '.yyy...yyy..', '..y..y..y...', '.....yy.....', '....yyyy....', '.....yy.....', '..y..y..y...', '.yyy...yyy..', '..y.....y...', '............', '............'],
  talk: ['............', '.kkkkkkkkkk.', 'kwwwwwwwwwwk', 'kwkwwkwwkwwk', 'kwwwwwwwwwwk', '.kkkkwwkkkk.', '.....kwk....', '......k.....', '............', '............', '............', '............'],
  pin: ['...kkkkkk...', '..krrrrrrk..', '.krrwwwrrrk.', '.krrwwwrrrk.', '.krrrrrrrrk.', '..krrrrrrk..', '...krrrrk...', '....krrk....', '.....kk.....', '............', '............', '............'],
  exclaim: ['....kkkk....', '....kyyk....', '....kyyk....', '....kyyk....', '....kyyk....', '....kyyk....', '....kyyk....', '....kkkk....', '............', '....kkkk....', '....kyyk....', '....kkkk....'],
  clock: ['...kkkkkk...', '..kwwwwwwk..', '.kwwwkwwwwk.', '.kwwwkwwwwk.', 'kwwwwkwwwwwk', 'kwwwwkkkkwwk', 'kwwwwwwwwwwk', '.kwwwwwwwwk.', '.kwwwwwwwwk.', '..kwwwwwwk..', '...kkkkkk...', '............'],
  pig: ['............', '.km......mk.', '.kmmmmmmmmk.', 'kmmkmmmmkmmk', 'kmmmmmmmmmmk', 'kmmmkkkkmmmk', 'kmmmkRkRmmmk', 'kmmmkkkkmmmk', '.kmmmmmmmmk.', '..kkkkkkkk..', '............', '............'],
  sound: ['............', '....k.......', '...kk..k....', '.kkkk...k...', '.kwwk.k..k..', '.kwwk.k..k..', '.kkkk...k...', '...kk..k....', '....k.......', '............', '............', '............'],
  zzz: ['............', '.wwwwww.....', '....ww......', '...ww..wwww.', '..wwwwww.ww.', '........ww..', '.......wwww.', '............', '............', '............', '............', '............'],
  skull: ['..kkkkkkkk..', '.kwwwwwwwwk.', 'kwwwwwwwwwwk', 'kwkkkwwkkkwk', 'kwkkkwwkkkwk', 'kwwwwkkwwwwk', '.kwwwwwwwwk.', '..kwkwkwkwk.', '..kwkwkwkwk.', '...kkkkkkk..', '............', '............'],
  sun: ['.....y......', '.y...y...y..', '..y.yyy.y...', '...yyyyy....', 'yyyyyyyyyyy.', '...yyyyy....', '..y.yyy.y...', '.y...y...y..', '.....y......', '............', '............', '............'],
  boot: ['............', '...kkkk.....', '...kttk.....', '...kttk.....', '...kttk.....', '...kttkkkk..', '...kttttttkk', '..kttttttttk', '..kkkkkkkkkk', '............', '............', '............'],
  check: ['............', '..........kk', '.........kyk', '........kyk.', 'kk.....kyk..', 'kyk...kyk...', '.kyk.kyk....', '..kykyk.....', '...kyk......', '....k.......', '............', '............'],
  play: ['............', '..kk........', '..kwkk......', '..kwwwkk....', '..kwwwwwkk..', '..kwwwwwwwk.', '..kwwwwwkk..', '..kwwwkk....', '..kwkk......', '..kk........', '............', '............'],
  pause: ['............', '..kkk..kkk..', '..kwk..kwk..', '..kwk..kwk..', '..kwk..kwk..', '..kwk..kwk..', '..kwk..kwk..', '..kwk..kwk..', '..kkk..kkk..', '............', '............', '............'],
  fast: ['............', '.kk..kk.....', '.kwkkkwkk...', '.kwwwkwwwk..', '.kwwwkwwwwk.', '.kwwwkwwwk..', '.kwkkkwkk...', '.kk..kk.....', '............', '............', '............', '............'],
  run: ['....kkk.....', '....kssk....', '.....kk.....', '...kkkkkk...', '..kBBBBBBk..', '.kk.kBBk.kk.', '....kBBk....', '...kk..kk...', '..kk....kk..', '.kk......kk.', '............', '............'],
  cat: ['............', '.kk......kk.', '.kok....kok.', '.koookkookk.', '.kooooooook.', 'kooywooywook', 'kooooommoook', '.koookkoook.', '..kooooook..', '...kkkkkk...', '............', '............'],
};
const EMOJI_MAP = { '🔫': 'gun', '📦': 'box', '💵': 'cash', '💰': 'cash', '🔑': 'key', '📱': 'phone', '📞': 'phone', '🏦': 'bank', '🎁': 'gift', '📍': 'pin', '👊': 'fist', '🌯': 'burger', '🍔': 'burger', '🥟': 'burger', '💊': 'pill',
  '🏠': 'house', '🏢': 'house', '🔒': 'lock', '🟣': 'plum', '▶': 'play', '🔊': 'sound', '👮': 'cop', '🚓': 'car', '🛏': 'bed', '⏩': 'fast', '🚗': 'car', '🐱': 'cat', '🛒': 'cart', '❗': 'exclaim', '⭐': 'star', '🏃': 'run', '🐷': 'pig', '🦵': 'boot',
  '📺': 'tv', '🧊': 'fridge', '🍽': 'table', '⏸': 'pause', '🗺': 'map', '💀': 'skull', '💫': 'dizzy', '💬': 'talk', '💥': 'boom', '💼': 'box', '🕐': 'clock', '💤': 'zzz', '🛋': 'sofa', '🏧': 'atm', '✔': 'check', '☀': 'sun', '🥤': 'cup', '🍵': 'cup', '🩹': 'bandage' };
const ICO = {}, ICO_URL = {};
(function () {
  for (const [name, rows] of Object.entries(ART)) {
    const c = document.createElement('canvas'); c.width = 12; c.height = 12; const x = c.getContext('2d');
    rows.forEach((row, y) => { for (let i = 0; i < row.length && i < 12; i++) { const ch = row[i]; if (ch !== '.' && PAL[ch]) { x.fillStyle = PAL[ch]; x.fillRect(i, y, 1, 1); } } });
    ICO[name] = c; ICO_URL[name] = c.toDataURL();
  }
})();
function drawIcon(c, name, cx, cy, size) {   // по центру (cx, cy), size — сторона в пикселях мира/экрана
  const im = ICO[name]; if (!im) return; const old = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false;
  c.drawImage(im, Math.round(cx - size / 2), Math.round(cy - size / 2), size, size); c.imageSmoothingEnabled = old;
}
/* эмодзи в тексте интерфейса -> пиксельные иконки (авто, для любых изменений DOM) */
const EMO_RX = /(?:\p{Extended_Pictographic}️?(?:‍\p{Extended_Pictographic}️?)*)/gu;
function pxHTML(text) { return text; }
function pxifyNode(n) {
  if (n.nodeType === 3) {
    const t = n.nodeValue; if (!t || !EMO_RX.test(t)) { EMO_RX.lastIndex = 0; return; } EMO_RX.lastIndex = 0;
    const frag = document.createDocumentFragment(); let last = 0, m;
    while ((m = EMO_RX.exec(t))) {
      if (m.index > last) frag.appendChild(document.createTextNode(t.slice(last, m.index)));
      const key = m[0].replace(/️/g, ''), nm = EMOJI_MAP[key] || EMOJI_MAP[[...key][0]];
      if (nm) { const s = document.createElement('i'); s.className = 'ic'; s.style.backgroundImage = 'url(' + ICO_URL[nm] + ')'; frag.appendChild(s); }
      last = m.index + m[0].length;
    }
    if (last < t.length) frag.appendChild(document.createTextNode(t.slice(last)));
    n.parentNode && n.parentNode.replaceChild(frag, n);
  } else if (n.nodeType === 1 && !/^(SCRIPT|STYLE|CANVAS)$/.test(n.tagName)) { [...n.childNodes].forEach(pxifyNode); }
}
new MutationObserver(ms => { for (const m of ms) { if (m.type === 'characterData') pxifyNode(m.target); else m.addedNodes.forEach(pxifyNode); } })
  .observe(document.documentElement, { childList: true, subtree: true, characterData: true });
document.addEventListener('DOMContentLoaded', () => pxifyNode(document.body));
