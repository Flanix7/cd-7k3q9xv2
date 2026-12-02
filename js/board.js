import { CFG, S, coinMul, world, wstate, addCoins, addDice, addXp, applyReward, eventProg, questProg, teamAddPoints, rollSticker, grantSticker, save, emit, on } from './core.js';
import { icon, mascot, tileIconName } from './art.js';
import { villageScene, islandDecor } from './scenery.js';
import { $, h, fmt, flyIcon, sleep, toast, fly, reward, modal, vibrate, confetti, stickerCard } from './ui.js';
import { sfx } from './audio.js';
import { playShooter } from './shooter.js';

const N = 28, COLS = 7, ROWS = 9;
const PAL = ['#FFD9A8', '#C9B2F0', '#BFE8D0', '#FFC4D6', '#FFE8A3', '#BDE3EE'];
const CORNER = { 0: 'DÉPART', 8: 'CUBES', 14: 'PAUSE THÉ', 22: 'TRÉSOR' };
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
export function tileXY(i) {
  if (i <= 8) return [0, 8 - i];
  if (i <= 14) return [i - 8, 0];
  if (i <= 22) return [6, i - 14];
  return [28 - i, 8];
}
let rolling = false, cell = 50, pos = 0, ax = 0, ay = 0;
export const isRolling = () => rolling;
export function layout() {
  const wrap = $('#scr-board .boardwrap'); if (!wrap) return;
  const w = wrap.clientWidth, hh = wrap.clientHeight;
  cell = Math.floor(Math.min((w - 30) / COLS, (hh - 12) / ROWS)); cell = Math.max(30, Math.min(cell, 62));
  wrap.style.setProperty('--c', cell + 'px'); placeToken(false);
}
const tokenXY = (i) => { const [c, r] = tileXY(i); const t = cell * 1.1; return [c * cell + (cell - t) / 2, r * cell + (cell - t) / 2 - cell * .22]; };
function placeToken(anim = true) {
  const t = $('#token'); if (!t) return; const [x, y] = tokenXY(pos);
  t.style.transition = anim ? '' : 'none'; t.style.transform = `translate(${x}px,${y}px)`; if (!anim) { void t.offsetWidth; t.style.transition = ''; }
}
export function renderBoard() {
  const w = world(), ws = wstate(); pos = ws.pos;
  const root = $('#scr-board'); const th = w.theme;
  root.style.setProperty('--ground', th.ground); root.style.setProperty('--ground2', th.ground2);
  let tiles = '';
  for (let i = 0; i < N; i++) {
    const [c, r] = tileXY(i); const type = w.tiles[i]; const corner = CORNER[i];
    const bg = i === 0 ? '#BDE3EE' : PAL[(i + (i > 14 ? 2 : 0)) % PAL.length];
    tiles += `<div class="tile ${corner ? 'corner' : ''} t-${type}" data-i="${i}" style="left:calc(var(--c)*${c});top:calc(var(--c)*${r});background:${bg}">${icon(tileIconName(type))}${corner ? `<span class="lbl">${corner}</span>` : ''}</div>`;
  }
  const faces = [[5], [1, 9], [1, 5, 9], [1, 3, 7, 9], [1, 3, 5, 7, 9], [1, 3, 4, 6, 7, 9]].map((p, k) => `<div class="face f${k + 1}">${p.map(n => `<i style="grid-area:${Math.ceil(n / 3)}/${(n - 1) % 3 + 1}"></i>`).join('')}</div>`).join('');
  root.innerHTML = `<div class="boardwrap"><div class="board" id="board">
    <div class="isl"></div>${islandDecor(w)}
    <div class="track"></div><div class="meadow" id="meadow"></div>${tiles}
    <div class="token" id="token"><span class="tshadow"></span>${mascot({ hat: S.shop.hat })}</div>
    <div class="dieStage" id="dieStage"><div class="dieShadow"></div><div id="dieJump"><div class="die3d"><div class="cube" id="cube">${faces}</div></div></div></div>
    <div class="rollres" id="rollres"></div>
  </div></div>`;
  renderScene(); layout(); markCur();
}
export function renderScene() {
  const w = world(), ws = wstate(); const m = $('#meadow'); if (!m) return;
  m.innerHTML = villageScene(w, ws.b);
}
export function setHat() { const t = $('#token'); if (t) t.innerHTML = '<span class="tshadow"></span>' + mascot({ hat: S.shop.hat }); }
function markCur() { document.querySelectorAll('#board .tile.cur').forEach(e => e.classList.remove('cur')); const t = document.querySelector(`#board .tile[data-i="${pos}"]`); if (t) t.classList.add('cur'); }

function showDie(on) { $('#dieStage').classList.toggle('on', on); }
const ROT = { 1: [0, 0], 2: [-90, 0], 3: [0, -90], 4: [0, 90], 5: [90, 0], 6: [0, 180] };
async function animateDie(v) {
  const cube = $('#cube'), jump = $('#dieJump'); showDie(true);
  jump.classList.remove('dieJump'); void jump.offsetWidth; jump.classList.add('dieJump');
  ax += 720; ay += 720; const [rx, ry] = ROT[v];
  cube.style.transition = 'none'; void cube.offsetWidth; cube.style.transition = '';
  cube.style.transform = `rotateX(${ax + rx}deg) rotateY(${ay + ry}deg)`;
  sfx.roll(); vibrate(20);
  await sleep(1150);
  const rr = $('#rollres'); rr.textContent = v; rr.classList.remove('on'); void rr.offsetWidth; rr.classList.add('on');
}
function tilePoint(i) { const el = document.querySelector(`#board .tile[data-i="${i}"]`); const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top]; }

export async function roll() {
  if (rolling) return; const m = S.mult;
  if (S.dice < m) { sfx.error(); $('#rollBtn').classList.add('shake'); setTimeout(() => $('#rollBtn').classList.remove('shake'), 400); toast('Plus assez de dés ! Ils reviennent tout seuls, ou va faire un tour à la boutique.', 'die'); return; }
  rolling = true; $('#rollBtn').classList.add('rolling');
  addDice(-m); S.stats.rolls++; questProg('rolls', 1); teamAddPoints(m); addXp(CFG.economy.xp.perRoll * m);
  const v = rnd(1, 6); save(); emit('hud');
  await animateDie(v);
  await sleep(250); showDie(false);
  const tok = $('#token'); const w = world();
  for (let k = 0; k < v; k++) {
    pos = (pos + 1) % N; wstate().pos = pos; placeToken(true); tok.classList.remove('hop'); void tok.offsetWidth; tok.classList.add('hop'); sfx.step(k); vibrate(8);
    await sleep(230);
    if (pos === 0) await passStart(m, w);
  }
  tok.classList.add('land'); setTimeout(() => tok.classList.remove('land'), 400); markCur(); { const te = document.querySelector(`#board .tile[data-i="${pos}"]`); te.classList.remove('ripple'); void te.offsetWidth; te.classList.add('ripple'); } save();
  S.stats.tiles++; await landOn(w.tiles[pos], m, w);
  rolling = false; $('#rollBtn').classList.remove('rolling'); save(); emit('hud');
}
async function passStart(m, w) {
  S.stats.laps++; const r = { coins: w.coinBase * coinMul() * CFG.economy.passStart.coinsMul * m, dice: CFG.economy.passStart.dice };
  applyReward(r); sfx.coins(); const [x, y] = tilePoint(0); flyIcon('coin', x, y, $('#coinPill'), 6); fly(`${icon('coin')}+${fmt(r.coins)}`, x, y - 10); setTimeout(() => fly(`${icon('die')}+${r.dice}`, x, y - 36), 250); await sleep(450);
}
const coinFx = (n) => { const [x, y] = tilePoint(pos); flyIcon('coin', x, y + 10, $('#coinPill'), n); };
const flyAt = (html) => { const [x, y] = tilePoint(pos); fly(html, x, y - 6); };
async function landOn(type, m, w) {
  const base = w.coinBase * m * coinMul(); eventProg('landOn', 1, type);
  switch (type) {
    case 'start': { const c = base * 3; addCoins(c); sfx.coins(); flyAt(`${icon('coin')}+${fmt(c)}`); coinFx(7); await sleep(600); break; }
    case 'coin': { const c = base * rnd(1, 3); addCoins(c); sfx.coin(); flyAt(`${icon('coin')}+${fmt(c)}`); coinFx(3 + Math.round(c / base * 1.5)); await sleep(650); break; }
    case 'clover': { const c = base * 8; addCoins(c); await reward({ title: 'Trèfle porte-bonheur !', sub: 'La chance te sourit.', art: icon('clover'), reward: { coins: c } }); break; }
    case 'star': { applyReward({ xp: 30 * m }); sfx.reward(); flyAt(`${icon('star')}+${30 * m} XP`); await sleep(650); break; }
    case 'gift': { const r = Math.random() < .6 ? { dice: 2 } : { coins: base * 3 }; applyReward(r); await reward({ title: 'Un cadeau !', sub: 'Quelqu\'un a pensé à toi.', art: icon('gift'), reward: r }); break; }
    case 'chest': { const x = Math.random(); if (x < .15) { await stickerReveal('Dans le coffre'); const r = { coins: base * 2 }; applyReward(r); } else { const r = x < .6 ? { coins: base * 5 } : { dice: 4 }; applyReward(r); await reward({ title: 'Coffre au trésor !', sub: 'Tu as trouvé quelque chose de joli.', art: icon('chest'), reward: r }); } break; }
    case 'mystery': { const x = Math.random(); if (x < .25) { await stickerReveal('Surprise !'); } else { const r = x < .6 ? { coins: base * 4 } : { dice: 3 }; applyReward(r); await reward({ title: 'Case surprise !', sub: 'Qu\'est-ce que c\'est ? Un joli cadeau !', art: icon('mystery'), reward: r }); } break; }
    case 'sticker': { await stickerReveal('Case sticker'); break; }
    case 'tea': { const r = { dice: 3, coins: base * 2 }; applyReward(r); await reward({ title: 'Pause thé', sub: 'Un petit moment tranquille pour recharger.', art: icon('tea'), reward: r }); break; }
    case 'mini': { await modal({ title: 'Mini-jeu de cubes !', sub: 'Envoie les tireurs dans le bon ordre pour effacer le dessin et gagner des lancers.', art: icon('cube'), actions: [{ label: 'Jouer !', cls: 'green', value: true }, { label: 'Plus tard', cls: 'soft', value: false }] }).then(async ok => { if (ok) await playShooter(); }); break; }
  }
}
export async function stickerReveal(title = 'Nouveau sticker !') {
  const s = rollSticker(); const isNew = grantSticker(s); sfx.reward(); setTimeout(() => confetti(), 100);
  await modal({ title: isNew ? 'Nouveau sticker !' : 'Doublon', sub: `${title} · ${isNew ? 'Il rejoint ton album.' : `+${20 * s.rarity} pièces en échange.`}`, rays: true, body: `<div style="width:130px;margin:6px auto">${stickerCard(s, 1, 'new')}</div>`, actions: [{ label: 'Super !', cls: 'green', value: true }], closable: false });
}
export function setupBoardEvents() {
  $('#rollBtn').onclick = () => { sfx.tap(); roll(); };
  $('#multBtn').onclick = () => {
    sfx.tap(); const ms = CFG.economy.multipliers; let i = ms.indexOf(S.mult); do { i = (i + 1) % ms.length; } while (ms[i] > S.dice && i !== 0); S.mult = ms[i]; save(); emit('hud');
  };
  window.addEventListener('resize', layout);
}
