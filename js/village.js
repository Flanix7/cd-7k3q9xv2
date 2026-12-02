import { CFG, S, world, wstate, villageProgress, buildCost, build, save, emit, applyReward } from './core.js';
import { icon } from './art.js';
import { building, villageScene } from './scenery.js';
import { $, $$, h, fmt, modal, toast, reward, confetti, fly, vibrate, rewardHtml } from './ui.js';
import { sfx } from './audio.js';
import { renderBoard, renderScene } from './board.js';

let viewWorld = null;
export function renderVillage() {
  const root = $('#scr-village'); const w = world(viewWorld || S.world); viewWorld = w.id; const ws = S.worlds[w.id]; const th = w.theme;
  const prog = villageProgress(w);
  const tabs = CFG.boards.worlds.map(x => { const un = S.unlocked.includes(x.id); return `<button class="chip ${x.id === w.id ? 'on' : ''} ${un ? '' : 'lock'}" data-w="${x.id}"><span class="ci">${icon(un ? (S.worlds[x.id].done ? 'check' : 'home') : 'lock')}</span>${x.name}</button>`; }).join('');
  root.innerHTML = `<div class="vtabs">${tabs}</div>
  <div class="vhead"><div class="grow"><div class="t">${w.name}</div><div class="s">${w.tagline}</div></div>${S.world !== w.id && S.unlocked.includes(w.id) ? `<button class="btn sm green" id="goWorld">Jouer ici</button>` : (S.world === w.id ? '<span class="badge2 live">Plateau actif</span>' : '')}</div>
  <div class="vbox" id="vbox" style="--sky1:${th.sky1};--sky2:${th.sky2};--ground:${th.ground};--ground2:${th.ground2}">${villageScene(w, ws.b, { interactive: true })}</div>
  <div class="vfoot"><div class="bar mint grow"><i style="width:${prog.done / prog.total * 100}%"></i></div><b>${prog.done}/${prog.total}</b><div class="reward">${icon('chest')}${w.completeReward.dice}${icon('die')}</div></div>`;
  $$('.vtabs .chip', root).forEach(c => c.onclick = () => { sfx.tap(); const id = c.dataset.w; if (!S.unlocked.includes(id)) { toast('Termine le village précédent pour débloquer ce monde.', 'lock'); sfx.error(); return; } viewWorld = id; renderVillage(); });
  const gw = $('#goWorld'); if (gw) gw.onclick = () => { sfx.tap(); S.world = viewWorld; save(); toast(`Plateau : ${w.name}`, 'map'); renderBoard(); renderVillage(); emit('hud'); };
  $$('#vbox .slot', root).forEach(g => { g.onclick = () => openBuilding(w, w.buildings.find(b => b.id === g.dataset.b)); });
  requestAnimationFrame(() => badges(w));
}
function badges(w) {
  const box = $('#vbox'); if (!box) return; const br = box.getBoundingClientRect();
  $$('#vbox .slotbadge', box).forEach(e => e.remove());
  w.buildings.forEach(b => {
    const g = box.querySelector(`.slot[data-b="${b.id}"]`); if (!g) return; const r = g.getBoundingClientRect();
    const cost = buildCost(w, b); const st = S.worlds[w.id].b[b.id] || 0;
    let inner, cls = '';
    if (cost == null) { inner = `${icon('star')}MAX`; cls = 'max'; } else { const ok = S.coins >= cost; inner = `${icon('coin')}${fmt(cost)}`; cls = ok ? 'ok' : ''; }
    box.appendChild(h(`<div class="vbadge slotbadge ${cls}" style="left:${r.left + r.width / 2 - br.left}px;top:${r.top - br.top - 6}px">${inner}</div>`));
  });
}
export const refreshVillageBadges = () => { const w = world(viewWorld || S.world); if ($('#scr-village').classList.contains('on')) badges(w); };

function sheetBody(w, b) {
  const st = S.worlds[w.id].b[b.id] || 0; const cost = buildCost(w, b);
  const dots = [1, 2, 3].map(i => `<span style="display:inline-block;width:26px;height:26px;margin:0 3px;vertical-align:middle">${icon(i <= st ? 'star' : 'lock').replace('class="ic', 'class="ic" style="' + (i <= st ? '' : 'opacity:.35') + '" data-x="')}</span>`).join('');
  return `<div style="width:150px;height:150px;margin:0 auto;border-radius:24px;background:linear-gradient(${w.theme.sky1},${w.theme.sky2} 60%,${w.theme.ground} 61%);box-shadow:inset 0 0 0 3px #fff"><svg viewBox="0 0 100 100" style="width:100%;height:100%;overflow:visible">${building(b.kind, Math.max(st, 1) , b.colors, w.theme)}</svg></div><div style="margin:8px 0 2px">${dots}</div><div class="sub">${st === 0 ? 'Pas encore construit' : st === 3 ? 'Niveau maximum !' : `Niveau ${st} sur 3`}</div>`;
}
async function openBuilding(w, b) {
  sfx.tap(); const st = S.worlds[w.id].b[b.id] || 0; const cost = buildCost(w, b);
  const can = cost != null && S.coins >= cost;
  const actions = [];
  if (cost != null) actions.push({ label: can ? `${st ? 'Améliorer' : 'Construire'} · ${fmt(cost)}` : `Il manque ${fmt(cost - S.coins)}`, icon: 'coin', cls: can ? 'green' : 'off', keep: true, onClick: (close) => doBuild(w, b, close) });
  actions.push({ label: 'Fermer', cls: 'soft', value: null });
  modal({ title: b.name, sub: cost != null ? `Prochain niveau : ${fmt(cost)} pièces` : 'Ce bâtiment est au maximum.', body: sheetBody(w, b), actions });
}
async function doBuild(w, b, close) {
  const res = build(w, b); if (!res) { sfx.error(); return false; }
  close(true); sfx.build(); vibrate([20, 30, 20]); confetti(undefined, undefined, 28);
  renderVillage(); renderScene();
  if (res.completed) {
    const idx = CFG.boards.worlds.findIndex(x => x.id === w.id); const nx = CFG.boards.worlds[idx + 1];
    await reward({ title: `${w.name} terminé !`, sub: nx ? `Un nouveau monde se débloque : <b>${nx.name}</b>.` : 'Tu as terminé tous les mondes disponibles. D\'autres arrivent bientôt !', art: icon('star'), reward: res.completed, btn: nx ? 'Découvrir' : 'Merci !' });
    if (nx) { S.world = nx.id; viewWorld = nx.id; save(); renderBoard(); renderVillage(); emit('hud'); toast(`Nouveau plateau : ${nx.name}`, 'map'); }
  }
}
export function setViewWorld(id) { viewWorld = id; }
