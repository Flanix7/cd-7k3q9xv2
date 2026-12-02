import { icon, glyph } from './art.js';
import { S } from './core.js';
import { sfx } from './audio.js';
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
export const fmt = (n) => n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 1 : 2).replace('.', ',').replace(/,?0+$/, '') + ' M' : n >= 1e5 ? Math.round(n / 1e3) + ' k' : Math.round(n).toLocaleString('fr-FR').replace(/\u202f/g, ' ');
export const fmtTime = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); const d = Math.floor(s / 86400), hh = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60; const p = n => String(n).padStart(2, '0'); return d > 0 ? `${d}j ${p(hh)}h` : `${p(hh)}:${p(m)}:${p(ss)}`; };
export const fmtMS = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
export const vibrate = (ms) => { if (S && S.settings.vibe && navigator.vibrate) try { navigator.vibrate(ms); } catch { } };
export const sleep = (ms) => new Promise(r => setTimeout(r, ms));

export function toast(text, ic) {
  const t = h(`<div class="toast">${ic ? icon(ic) : ''}<span>${text}</span></div>`);
  $('#toasts').appendChild(t); setTimeout(() => t.remove(), 2500);
}
export function rewardHtml(r) {
  const out = [];
  if (r.dice) out.push(`<div class="rwitem">${icon('die')}+${r.dice}</div>`);
  if (r.coins) out.push(`<div class="rwitem">${icon('coin')}+${fmt(r.coins)}</div>`);
  if (r.pack) out.push(`<div class="rwitem">${icon('album')}+${r.pack} pack</div>`);
  if (r.xp) out.push(`<div class="rwitem">${icon('star')}+${r.xp} XP</div>`);
  return `<div class="rwlist">${out.join('')}</div>`;
}
export function rewardMini(r) {
  const out = [];
  if (r.dice) out.push(`<span class="rw">${icon('die')}×${r.dice}</span>`);
  if (r.coins) out.push(`<span class="rw">${icon('coin')}×${fmt(r.coins)}</span>`);
  if (r.pack) out.push(`<span class="rw">${icon('album')}×${r.pack}</span>`);
  return out.join('');
}
export function rewardIcon(r) { return r.pack ? 'album' : (r.dice && !r.coins) ? 'die' : r.coins && !r.dice ? 'coin' : 'chest'; }

// ----- modal queue -----
const queue = []; let current = null;
export function modal(o) {
  return new Promise(res => { if (o.stack) { show({ o, res }, true); return; } queue.push({ o, res }); if (!current) next(); });
}
function next() { const q = queue.shift(); if (!q) { current = null; return; } show(q, false); }
function show(q, stacked) {
  const o = q.o;
  const bg = h(`<div class="mbg"><div class="modal ${o.cls || ''}">${o.rays ? '<div class="rays"></div>' : ''}${o.closable !== false ? `<button class="closeX">${icon('close')}</button>` : ''}${o.art ? `<div class="big">${o.art}</div>` : ''}${o.title ? `<h2>${o.title}</h2>` : ''}${o.sub ? `<div class="sub">${o.sub}</div>` : ''}<div class="mbody"></div><div class="acts"></div></div></div>`);
  const body = $('.mbody', bg); if (o.body) { if (typeof o.body === 'string') body.innerHTML = o.body; else body.appendChild(o.body); }
  const acts = $('.acts', bg);
  const close = (v) => { bg.remove(); if (o.onClose) o.onClose(v); q.res(v); if (!stacked) next(); };
  (o.actions || (o.closable === false ? [] : [{ label: 'OK', value: true }])).forEach(a => {
    const b = h(`<button class="btn ${a.cls || ''}">${a.icon ? icon(a.icon) : ''}${a.label}</button>`);
    b.onclick = () => { sfx.tap(); if (a.onClick) { const r = a.onClick(close, bg); if (r === false) return; } if (!a.keep) close(a.value); }; acts.appendChild(b);
  });
  const cx = $('.closeX', bg); if (cx) cx.onclick = () => { sfx.tap(); close(null); };
  if (o.closable !== false) bg.addEventListener('pointerdown', e => { if (e.target === bg) close(null); });
  $('#modal-root').appendChild(bg); if (!stacked) current = bg; if (o.onOpen) o.onOpen(bg, close);
  return bg;
}
export const modalOpen = () => !!current;

export function reward({ title, sub, art, reward: r, cls, btn = 'Super !', rays = true, confetti: cf = true }) {
  sfx.reward(); if (cf) setTimeout(() => confetti(), 120);
  return modal({ title, sub, art: art || icon('chest'), body: r ? rewardHtml(r) : '', rays, actions: [{ label: btn, cls: 'green', value: true }], cls, closable: false });
}

// ----- fx -----
export function appRect() { return $('#app').getBoundingClientRect(); }
export function fly(html, x, y) {
  const a = appRect(); const f = h(`<div class="fly" style="left:${x - a.left}px;top:${y - a.top}px">${html}</div>`); $('#fx').appendChild(f); setTimeout(() => f.remove(), 1400);
}
export function flyFrom(el, text, ic) { const r = el.getBoundingClientRect(); fly(`${ic ? icon(ic) : ''}${text}`, r.left + r.width / 2, r.top); }
export function confetti(x, y, n = 36) {
  const a = appRect(); x = (x ?? a.left + a.width / 2) - a.left; y = (y ?? a.top + a.height * .35) - a.top;
  if (document.body.classList.contains('lite')) n = Math.ceil(n / 2);
  const cols = ['#FF8FB8', '#FFD84D', '#B79AEE', '#8EE2C0', '#FFB38A', '#8FD3F4'];
  for (let i = 0; i < n; i++) { const c = h(`<i class="conf" style="left:${x}px;top:${y}px;background:${cols[i % cols.length]};--dx:${(Math.random() - .5) * 320}px;--dy:${-80 + Math.random() * 300}px;--r:${Math.random() * 720}deg;animation-delay:${Math.random() * .1}s"></i>`); $('#fx').appendChild(c); setTimeout(() => c.remove(), 1800); }
}
export function flyIcon(ic, fromX, fromY, toEl, n = 5, cb) {
  const a = appRect(), tr = toEl.getBoundingClientRect(); const tx = tr.left + tr.width / 2 - a.left, ty = tr.top + tr.height / 2 - a.top;
  for (let i = 0; i < n; i++) setTimeout(() => {
    const f = h(`<div class="flyic" style="left:${fromX - a.left - 15 + (Math.random() - .5) * 40}px;top:${fromY - a.top - 15 + (Math.random() - .5) * 40}px">${icon(ic)}</div>`); $('#fx').appendChild(f);
    requestAnimationFrame(() => requestAnimationFrame(() => { f.style.transform = `translate(${tx - (parseFloat(f.style.left))- 15}px,${ty - parseFloat(f.style.top) - 15}px) scale(.5)`; f.style.opacity = '.2'; }));
    setTimeout(() => { f.remove(); if (i === n - 1 && cb) cb(); }, 850);
  }, i * 70);
}
export function bump(el) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
export function stickerCard(s, count = 0, extra = '') {
  const r = s.rarity; return `<div class="stk r${r} ${count ? '' : 'lock'} ${extra}"><div class="g" style="background:${s.color}55">${glyph(s.glyph, s.color)}</div>${count > 1 ? `<span class="cnt">×${count}</span>` : ''}<div>${count ? s.name : '???'}</div><div class="rar">${Array.from({ length: r }, () => icon('star')).join('')}</div></div>`;
}

export function rewardText(r) { const o = []; if (r.dice) o.push(r.dice + ' dés'); if (r.coins) o.push(fmt(r.coins) + ' pièces'); if (r.pack) o.push(r.pack + ' pack'); return o.join(' + '); }
