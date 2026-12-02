import { CFG, S, loadConfig, loadState, save, on, emit, tickRegen, nextRegenIn, xpNeeded, allEvents, evData, questsClaimable, dailyAvailable, giftsAvailable, teamTotal, teamEnsure, ensureQuests, VERSION, world, villageProgress, buildCost, today } from './core.js';
import { icon, mascot } from './art.js';
import { $, $$, h, fmt, fmtMS, fmtTime, toast, modal, bump, sleep, vibrate, reward, confetti } from './ui.js';
import { sfx, unlock, applySettings } from './audio.js';
import { renderBoard, setupBoardEvents, layout, isRolling } from './board.js';
import { renderVillage, refreshVillageBadges, setViewWorld } from './village.js';
import { playShooter } from './shooter.js';
import { checkUpdates } from './update.js';
import { renderEvents, renderTeam, renderShop, openAlbum, openProfile, openSettings, showDaily } from './screens.js';

const NAV = [['village', 'Village', 'home'], ['board', 'Plateau', 'map'], ['team', 'Équipe', 'team'], ['events', 'Événements', 'star'], ['shop', 'Boutique', 'cart']];
let cur = 'board', shownCoins = 0;
const renderers = { board: () => { layout(); }, village: renderVillage, team: renderTeam, events: renderEvents, shop: renderShop };

export const isLite = () => S.settings.lite ?? !!((navigator.deviceMemory && navigator.deviceMemory <= 3) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4));
export function go(name) {
  cur = name; $$('.screen').forEach(s => s.classList.toggle('on', s.id === 'scr-' + name)); document.body.classList.toggle('is-board', name === 'board');
  $$('#nav button').forEach(b => b.classList.toggle('on', b.dataset.s === name)); if (name === 'village') setViewWorld(S.world); renderers[name] && renderers[name](); if (name === 'board') requestAnimationFrame(layout); updateBadges();
}
function buildNav() {
  $('#nav').innerHTML = NAV.map(([id, label, ic]) => `<button data-s="${id}"><span class="ni">${icon(ic)}</span>${label}<span class="nbadge hidden" id="nb-${id}"></span></button>`).join('');
  $$('#nav button').forEach(b => b.onclick = () => { if (isRolling()) return; sfx.tap(); go(b.dataset.s); });
}
function claimableEvents() {
  let n = 0; for (const st of allEvents()) { if (!st.active || !st.ev.milestones.length) continue; const d = evData(st.key); st.ev.milestones.forEach((m, i) => { if (d.pts >= m.pts && !d.claimed.includes(i)) n++; }); } return n;
}
function updateBadges() {
  const ev = claimableEvents() + questsClaimable() + (dailyAvailable() ? 1 : 0);
  const tm = giftsAvailable() + CFG.team.chestMilestones.filter((m, i) => teamTotal() >= m.pts && !S.team.claimed.includes(i)).length;
  const w = world(); const vb = w.buildings.filter(b => { const c = buildCost(w, b); return c != null && S.coins >= c; }).length;
  const shop = S.shop.freePack !== today() ? 1 : 0;
  const set = (id, n) => { const e = $('#nb-' + id); if (!e) return; e.textContent = n; e.classList.toggle('hidden', !n); };
  set('events', ev); set('team', tm); set('village', vb); set('shop', shop);
  $('#evDot').classList.toggle('hidden', !claimableEvents());
}
let prevDice = -1;
function hud() {
  if (prevDice >= 0 && S.dice > prevDice) bump($('#dicePill')); prevDice = S.dice;
  document.body.classList.toggle('calm', !!S.settings.calm);
  document.body.classList.toggle('lite', isLite());
  { const rbar = $('#rollbar'); let hb = $('#rollHint'); const need = S.stats.rolls === 0; if (need && !hb) { hb = h('<div class="hintb" id="rollHint">Touche pour lancer le dé !</div>'); rbar.appendChild(hb); } else if (!need && hb) hb.remove(); }
  const max = CFG.boards.diceMax; $('#diceVal').textContent = `${S.dice}/${max}`;
  $('#lvlVal').textContent = S.level; $('.avatar .ring').style.setProperty('--xp', (S.xp / xpNeeded() * 100) + '%');
  const m = $('#multBtn'); if (S.mult > S.dice) S.mult = 1; m.textContent = 'x' + S.mult;
  const rb = $('#rollBtn'); rb.classList.toggle('off', S.dice < 1);
  $('#btnSound').innerHTML = icon(S.settings.music || S.settings.sfx ? 'sound' : 'mute');
  animateCoins(); updateBadges();
}
function animateCoins() {
  const target = S.coins, el = $('#coinVal'); if (shownCoins === target) return; const from = shownCoins, t0 = performance.now(), dur = 600;
  const f = (t) => { const k = Math.min(1, (t - t0) / dur); shownCoins = Math.round(from + (target - from) * (1 - Math.pow(1 - k, 3))); el.textContent = fmt(shownCoins); if (k < 1) requestAnimationFrame(f); else shownCoins = target; };
  requestAnimationFrame(f); if (target > from) bump($('#coinPill'));
}
function tick() {
  tickRegen(); const r = nextRegenIn(); $('#diceT').textContent = S.dice >= CFG.boards.diceMax ? 'PLEIN' : fmtMS(r);
  // event button: soonest-ending active event, else next upcoming
  const evs = allEvents(); const act = evs.filter(e => e.active && e.ev.type !== 'boost').sort((a, b) => a.left - b.left)[0]; const up = evs.filter(e => e.ev.type !== 'boost').sort((a, b) => a.left - b.left)[0];
  const bo = evs.find(e => e.active && e.ev.type === 'boost'); const bp = $('#boostPill'); bp.classList.toggle('hidden', !bo); if (bo) bp.innerHTML = `${icon('coin')}<b>×${bo.ev.boost.coinMul}</b><span>${fmtTime(bo.left)}</span>`;
  const st = act || up; $('#evIc').innerHTML = icon('star'); $('#evT').textContent = act ? fmtTime(st.left) : 'Bientôt'; $('#evBtn').classList.toggle('pulse', !!act);
  $$('[data-cd]').forEach(e => { e.textContent = e.dataset.pre + fmtTime(+e.dataset.cd - Date.now()); });
}
function wire() {
  $('#evBtn').onclick = () => { sfx.tap(); go('events'); };
  $('#btnAlbum').onclick = () => { sfx.tap(); openAlbum(); };
  $('#btnGear').onclick = () => { sfx.tap(); openSettings(); };
  $('#avatar').onclick = () => { sfx.tap(); openProfile(); };
  $('#coinPill').onclick = () => { sfx.tap(); go('shop'); };
  $('#btnSound').onclick = () => { const on_ = S.settings.music || S.settings.sfx; S.settings.music = S.settings.sfx = !on_; save(); applySettings(); hud(); if (!on_) sfx.coin(); };
  $('#btnAlbum').innerHTML = icon('album'); $('#btnGear').innerHTML = icon('gear');
  $('#avArt').innerHTML = mascot({ hat: S.shop.hat }); $('#coinIc').innerHTML = icon('coin'); $('#diceIc').innerHTML = icon('die'); $('#clockIc').innerHTML = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#FFE785" stroke="#C9921E" stroke-width="2"/><path d="M12 6v6l4 2" stroke="#7A5238" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>';
  ['pointerdown', 'touchstart', 'keydown'].forEach(ev => window.addEventListener(ev, unlock, { once: true, passive: true }));
  on('hud', hud); on('quest', updateBadges); on('evpts', updateBadges);
  on('levelup', async ups => { for (const u of ups) { sfx.levelup(); confetti(); await reward({ title: `Niveau ${u.level} !`, sub: 'Tu progresses, bravo !', reward: u.reward, art: mascot({ hat: S.shop.hat, mood: 'wow' }), btn: 'Merci !' }); } });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { tickRegen(); hud(); } });
}
async function boot() {
  $('#bootArt').innerHTML = '<img src="icons/icon-192.png" alt="">';
  await loadConfig(); loadState(); ensureQuests(); teamEnsure();
  buildNav(); wire(); setupBoardEvents(); renderBoard(); shownCoins = S.coins; $('#coinVal').textContent = fmt(S.coins);
  hud(); tick(); setInterval(tick, 1000); applySettings();
  go('board');
  await sleep(900); $('#boot').classList.add('out'); setTimeout(() => $('#boot').remove(), 600);
  if (!S.welcomed) { S.welcomed = true; save(); await modal({ title: 'Bienvenue dans Cozy Dice !', art: mascot({ hat: 'sprout' }), sub: 'Lance le dé, avance sur le plateau, récolte des pièces et construis ton village.<br>Les cases « cubes » ouvrent un mini-jeu qui rapporte des dés !', actions: [{ label: 'C\'est parti !', cls: 'green', value: true }], closable: false }); }
  if (dailyAvailable()) showDaily(true);
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => { });
  checkUpdates();
  window.__cozy = { S, CFG, go, mini: playShooter, renderBoard, renderVillage, save, emit };
}
boot();
