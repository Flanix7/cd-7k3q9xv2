import { CFG, S, addCoins, addDice, applyReward, save, emit, allEvents, evData, claimEventMilestone, tournament, ensureQuests, claimQuest, dailyAvailable, claimDaily, dailyNextDay, claimSet, setProgress, allStickers, teamMembers, teamTotal, teamWeek, teamEnsure, claimTeam, giftsAvailable, claimGift, sendGift, rollSticker, grantSticker, VERSION, resetAll, priceScale, xpNeeded, nextRegenIn, today } from './core.js';
import { icon, glyph, mascot } from './art.js';
import { $, $$, h, fmt, fmtTime, modal, toast, reward, rewardHtml, rewardMini, rewardText, rewardIcon, confetti, stickerCard, flyIcon, vibrate } from './ui.js';
import { sfx, applySettings, unlock } from './audio.js';
import { socialEnabled, socialUser, login as fbLogin, logout as fbLogout, friends as fbFriends, sendGiftTo, inviteLink } from './social.js';
import { checkUpdates } from './update.js';
import { playShooter } from './shooter.js';
import { stickerReveal, setHat } from './board.js';

const bar = (v, max, cls = '') => `<div class="bar ${cls}"><i style="width:${Math.min(100, v / max * 100)}%"></i></div>`;
const milesHtml = (ms, pts, claimed, pre) => `<div class="miles">${ms.map((m, i) => { const done = claimed.includes(i), can = !done && pts >= m.pts; return `<div class="mile ${done ? 'done' : can ? 'can' : ''}" data-i="${i}" data-pre="${pre}"><div class="mb">${icon(rewardIcon(m.reward))}</div><div>${m.pts}</div></div>`; }).join('')}</div>`;

// ---------------- Événements ----------------
export function renderEvents() {
  ensureQuests(); const root = $('#scr-events');
  const evs = allEvents().sort((a, b) => (b.active - a.active) || a.left - b.left);
  const qs = S.quests.ids.map(id => CFG.economy.quests.find(q => q.id === id)).map(q => { const p = S.quests.prog[q.id] || 0, done = S.quests.claimed[q.id], can = !done && p >= q.goal; return `<div class="qrow"><div class="cic" style="background:#EFE6FF">${icon(q.type === 'rolls' ? 'die' : q.type === 'coins' ? 'coin' : q.type === 'mini' ? 'cube' : q.type === 'build' ? 'home' : 'album')}</div><div class="grow"><div class="qt">${q.text.replace('{goal}', q.goal)}</div>${bar(p, q.goal, 'lav')}</div>${done ? `<div style="width:34px">${icon('check')}</div>` : can ? `<button class="btn sm green" data-q="${q.id}">${icon(rewardIcon(q.reward))}</button>` : `<div class="rwlist" style="margin:0;min-width:46px">${rewardMini(q.reward)}</div>`}</div>`; }).join('');
  const cards = evs.map(st => {
    const e = st.ev, d = evData(st.key), last = e.milestones.length ? e.milestones[e.milestones.length - 1].pts : 0;
    const tag = st.active ? `<span class="badge2 live" data-cd="${st.end}" data-pre="En cours · ">En cours · ${fmtTime(st.left)}</span>` : `<span class="badge2 soon" data-cd="${st.start}" data-pre="Commence dans ">Commence dans ${fmtTime(st.left)}</span>`;
    return `<div class="card" data-ev="${st.key}"><div class="row"><div class="cic" style="background:${e.color}66">${icon(e.icon)}</div><div class="grow"><h3>${e.name}</h3>${tag}</div></div><p style="margin-top:6px">${e.desc}</p>
      ${e.type === 'boost' ? (st.active ? `<div class="rwlist"><div class="rwitem">${icon('coin')}×${e.boost.coinMul} en ce moment !</div></div>` : '') : st.active ? `${bar(d.pts, last)}<div style="display:flex;justify-content:space-between;font-size:13px;font-weight:600;margin-top:2px"><span>${d.pts} points</span><span>${last}</span></div>${milesHtml(e.milestones, d.pts, d.claimed, st.key)}` : `<div style="opacity:.6">${milesHtml(e.milestones, 0, [], st.key)}</div>`}
      ${e.type === 'tournament' && st.active ? `<div class="lb">${tournament(st).map(r => `<div class="r ${r.you ? 'you' : ''}"><span class="n">${r.rank}</span><span class="ma">${mascot({ hat: r.you ? S.shop.hat : 'none', blink: false })}</span>${r.name}<span class="p">${r.pts}</span></div>`).join('')}<div style="font-size:12px;color:var(--brown2);margin-top:4px;text-align:center">Rivaux simulés pour l'instant — le classement en ligne arrive plus tard.</div></div><div style="text-align:center;margin-top:8px"><button class="btn sm green" data-play="1">${icon('cube')}Jouer un niveau</button></div>` : ''}
    </div>`;
  }).join('');
  root.innerHTML = `<div class="scroll"><div class="h1">Événements</div>
    <div class="row" style="margin:0 2px 10px"><button class="btn gold grow" id="dailyBtn">${icon('gift')}Récompense du jour</button></div>
    <div class="sec">Défis du jour</div><div class="card">${qs}</div>
    <div class="sec">Événements</div>${cards}</div>`;
  $$('[data-q]', root).forEach(b => b.onclick = () => { const r = claimQuest(b.dataset.q); if (r) { sfx.reward(); confetti(); toast('Défi réussi !', 'check'); renderEvents(); } });
  $$('.mile.can', root).forEach(m => m.onclick = () => { const r = claimEventMilestone(m.dataset.pre, +m.dataset.i); if (r) { sfx.reward(); reward({ title: 'Palier atteint !', reward: r, art: icon('star') }).then(renderEvents); } });
  $$('[data-play]', root).forEach(b => b.onclick = async () => { sfx.tap(); await playShooter(); renderEvents(); });
  $('#dailyBtn').onclick = () => { sfx.tap(); showDaily(); };
}
export async function showDaily(auto = false) {
  const avail = dailyAvailable(); const next = dailyNextDay();
  const days = CFG.economy.daily.map((d, i) => { const n = i + 1; const cls = avail ? (n === next ? 'today' : n < next ? 'past' : '') : (n <= S.daily.streak ? 'past' : ''); return `<div class="day ${cls} ${d.big ? 'big' : ''}">Jour ${n}${icon(rewardIcon(d.reward))}<small>${rewardText(d.reward)}</small></div>`; }).join('');
  const r = await modal({ title: 'Récompense du jour', sub: avail ? 'Reviens chaque jour pour de plus gros cadeaux !' : 'Tu as déjà récupéré celle d\'aujourd\'hui. À demain !', art: icon('gift'), rays: avail, body: `<div class="daygrid">${days}</div>`, actions: avail ? [{ label: 'Récupérer', cls: 'green', value: true }] : [{ label: 'OK', value: false }], closable: !avail || !auto });
  if (r && avail) { const res = claimDaily(); sfx.reward(); confetti(); await reward({ title: `Jour ${res.day} !`, sub: 'Bravo pour ta régularité.', reward: res.reward, art: icon('gift') }); emit('hud'); }
}

// ---------------- Équipe ----------------
export function renderTeam() {
  const w = teamEnsure(); const mem = teamMembers().sort((a, b) => b.pts - a.pts); const tot = mem.reduce((a, b) => a + b.pts, 0); const ms = CFG.team.chestMilestones; const last = ms[ms.length - 1].pts;
  const gifts = giftsAvailable();
  const root = $('#scr-team');
  root.innerHTML = `<div class="scroll"><div class="h1">Équipe</div>
  <div class="card"><div class="row"><div class="cic" style="background:#FFC4D6">${icon(CFG.team.emblem)}</div><div class="grow"><h3>${CFG.team.name}</h3><span class="badge2 live" data-cd="${w.end}" data-pre="Coffre d'équipe · ">Coffre d'équipe · ${fmtTime(w.end - Date.now())}</span></div></div>
  <p style="margin-top:8px">Chaque lancer de dé rapporte des points à ton équipe. Remplis le coffre ensemble !</p>
  ${bar(tot, last, 'mint')}<div style="display:flex;justify-content:space-between;font-size:13px;font-weight:600;margin-top:2px"><span>${tot} points</span><span>${last}</span></div>
  ${milesHtml(ms, tot, S.team.claimed, 'team')}</div>
  <div class="sec">Boîte aux lettres</div>
  <div class="card"><div class="row"><div class="cic" style="background:#BFE8D0">${icon('gift')}</div><div class="grow"><h3>Cadeaux d'amis</h3><p style="margin:0">${gifts > 0 ? `${gifts} cadeau${gifts > 1 ? 'x' : ''} t'attend${gifts > 1 ? 'ent' : ''} !` : 'Reviens plus tard, de nouveaux cadeaux arrivent dans la journée.'}</p></div><button class="btn sm ${gifts > 0 ? 'green' : 'off'}" id="giftClaim">Ouvrir</button></div></div>
  <div class="sec">Membres</div>
  <div class="card">${mem.map(m => `<div class="row" style="padding:6px 0;border-bottom:2px dashed rgba(122,82,56,.12)"><div style="width:44px;height:46px">${mascot({ hat: m.hat, blink: false })}</div><div class="grow"><b>${m.name}${m.you ? ' (toi)' : ''}</b><div style="font-size:12.5px;color:var(--brown2)">Niveau ${m.level} · ${m.pts} pts cette semaine</div></div>${m.you ? '' : `<button class="btn sm ${S.team.sent[m.name] ? 'off' : 'soft'}" data-gift="${m.name}">${icon('heart')}${S.team.sent[m.name] ? 'Envoyé' : 'Cadeau'}</button>`}</div>`).join('')}</div>
  <div class="sec">Amis</div><div class="card" id="friendsCard"></div></div>`;
  renderFriends();
  $$('.mile.can', root).forEach(m => m.onclick = () => { const r = claimTeam(+m.dataset.i); if (r) { sfx.reward(); reward({ title: 'Coffre d\'équipe !', reward: r, art: icon('chest') }).then(renderTeam); } });
  $('#giftClaim').onclick = () => { const r = claimGift(); if (r) { sfx.reward(); reward({ title: 'Cadeau d\'ami', sub: 'Une petite attention, ça fait plaisir.', reward: r, art: icon('gift') }).then(renderTeam); } else { sfx.error(); } };
  $$('[data-gift]', root).forEach(b => b.onclick = () => { if (sendGift(b.dataset.gift)) { sfx.coin(); toast(`Cadeau envoyé à ${b.dataset.gift} ! +2 points d'équipe`, 'heart'); renderTeam(); } });
}

async function renderFriends() {
  const c = $('#friendsCard'); if (!c) return;
  const inv = async () => { const data = { title: 'Cozy Dice', text: 'Viens jouer à Cozy Dice avec moi !', url: inviteLink() }; try { if (navigator.share) await navigator.share(data); else { await navigator.clipboard.writeText(data.url); toast('Lien copié !', 'check'); } } catch { } };
  if (!socialEnabled()) {
    c.innerHTML = `<div class="row"><div class="cic" style="background:#C9D8FF">${icon('team')}</div><div class="grow"><h3>Jouer avec des amis</h3><p style="margin:0">La connexion Facebook pour retrouver tes amis arrive bientôt. Tu peux déjà jouer en invité !</p></div></div><div style="text-align:center;margin-top:8px"><button class="btn sm soft" id="invBtn">${icon('heart')}Inviter par lien</button></div>`;
    $('#invBtn').onclick = inv; return;
  }
  const u = socialUser();
  if (!u) { c.innerHTML = `<div class="row"><div class="cic" style="background:#C9D8FF">${icon('team')}</div><div class="grow"><h3>Retrouve tes amis</h3><p style="margin:0">Connecte-toi avec Facebook pour voir tes amis qui jouent, vous envoyer des cadeaux et former une équipe. Optionnel !</p></div></div><div style="text-align:center;margin-top:8px"><button class="btn sm" id="fbBtn" style="background:linear-gradient(#5B8DEF,#3B5BDB);box-shadow:0 5px 0 #25379B">Se connecter avec Facebook</button></div>`; $('#fbBtn').onclick = async () => { try { await fbLogin(); toast('Connecté !', 'check'); renderFriends(); } catch (e) { toast('Connexion annulée', 'lock'); } }; return; }
  c.innerHTML = `<div class="row"><div class="grow"><b>${u.name}</b><div style="font-size:12.5px;color:var(--brown2)">Connecté avec Facebook</div></div><button class="btn sm soft" id="fbOut">Se déconnecter</button></div><div id="frList" style="margin-top:8px">Chargement…</div><div style="text-align:center;margin-top:8px"><button class="btn sm soft" id="invBtn">${icon('heart')}Inviter par lien</button></div>`;
  $('#invBtn').onclick = inv; $('#fbOut').onclick = async () => { await fbLogout(); renderFriends(); };
  try { const fr = await fbFriends(); $('#frList').innerHTML = fr.length ? fr.map(f => `<div class="row" style="padding:6px 0"><div class="grow"><b>${f.name}</b><div style="font-size:12.5px;color:var(--brown2)">${f.level ? 'Niveau ' + f.level : 'Pas encore lancé'}</div></div><button class="btn sm soft" data-fr="${f.fbId}">${icon('heart')}Cadeau</button></div>`).join('') : `<p style="margin:0">Aucun ami n'a encore rejoint Cozy Dice. Invite-les !</p>`; $$('[data-fr]', c).forEach(b => b.onclick = async () => { await sendGiftTo(b.dataset.fr); toast('Cadeau envoyé !', 'heart'); b.classList.add('off'); }); } catch { $('#frList').textContent = 'Impossible de charger tes amis pour le moment.'; }
}

// ---------------- Boutique ----------------
export function renderShop() {
  const sh = CFG.economy.shop, root = $('#scr-shop'); const freeOk = S.shop.freePack !== today();
  root.innerHTML = `<div class="scroll"><div class="h1">Boutique</div>
  <div class="card"><div class="row"><div class="cic" style="background:#FFB3D166">${icon('album')}</div><div class="grow"><h3>Pack gratuit du jour</h3><p style="margin:0">Un pack de stickers offert chaque jour.</p></div><button class="btn sm ${freeOk ? 'green' : 'off'}" id="freePack">${freeOk ? 'Ouvrir' : 'Demain'}</button></div></div>
  <div class="sec">Dés</div><div class="grid2">${sh.exchanges.map(x => `<div class="shopitem"><div class="sic">${icon('die')}</div><div class="nm">+${x.dice} dés</div><button class="btn sm gold" data-ex="${x.id}"><span class="price">${icon('coin')}${fmt(x.cost * priceScale())}</span></button></div>`).join('')}</div>
  <div class="sec">Stickers</div><div class="grid2">${sh.packs.map(p => `<div class="shopitem"><div class="sic">${icon('album')}</div><div class="nm">${p.name}</div><div class="ds">${p.count} stickers</div><button class="btn sm gold" data-pk="${p.id}"><span class="price">${icon('coin')}${fmt(p.cost * priceScale())}</span></button></div>`).join('')}</div>
  <div class="sec">Skins du pion</div><div class="grid2">${[{ id: 'none', name: 'Classique', hat: 'none', cost: 0 }, ...sh.cosmetics].map(c => { const own = S.shop.owned.includes(c.id), eq = S.shop.hat === c.hat; return `<div class="shopitem"><div style="width:62px;height:64px">${mascot({ hat: c.hat, blink: false })}</div><div class="nm">${c.name}</div><button class="btn sm ${eq ? 'off' : own ? 'green' : 'gold'}" data-cos="${c.id}">${eq ? 'Équipé' : own ? 'Équiper' : `<span class="price">${icon('coin')}${fmt(c.cost)}</span>`}</button></div>`; }).join('')}</div>
  <div class="sec">Bientôt</div><div class="grid2">${sh.soon.map(s => `<div class="shopitem soon"><div class="sic">${icon('lock')}</div><div class="nm">${s.name}</div><div class="ds">${s.desc}</div></div>`).join('')}</div>
  <div class="card" style="margin-top:12px;text-align:center"><p style="margin:0">Tout est gratuit dans cette version : aucun paiement réel, aucune pub.</p></div></div>`;
  $('#freePack').onclick = () => { if (!freeOk) return; S.shop.freePack = today(); save(); openPack(1); };
  $$('[data-ex]', root).forEach(b => b.onclick = () => { const x = sh.exchanges.find(e => e.id === b.dataset.ex); const cx = x.cost * priceScale(); if (S.coins < cx) { sfx.error(); toast('Pas assez de pièces', 'coin'); return; } addCoins(-cx); addDice(x.dice); sfx.reward(); toast(`+${x.dice} dés !`, 'die'); renderShop(); });
  $$('[data-pk]', root).forEach(b => b.onclick = () => { const p = sh.packs.find(e => e.id === b.dataset.pk); const cp = p.cost * priceScale(); if (S.coins < cp) { sfx.error(); toast('Pas assez de pièces', 'coin'); return; } addCoins(-cp); openPack(p.count, p.boost || 1); });
  $$('[data-cos]', root).forEach(b => b.onclick = () => { const id = b.dataset.cos; const c = id === 'none' ? { id, hat: 'none', cost: 0 } : sh.cosmetics.find(e => e.id === id); if (!S.shop.owned.includes(id)) { if (S.coins < c.cost) { sfx.error(); toast('Pas assez de pièces', 'coin'); return; } addCoins(-c.cost); S.shop.owned.push(id); sfx.build(); } S.shop.hat = c.hat; save(); setHat(); emit('hud'); renderShop(); toast('Skin équipé !', 'check'); });
}
export async function openPack(count, boost = 1) {
  const got = []; for (let i = 0; i < count; i++) { const s = rollSticker(boost); const isNew = grantSticker(s); got.push({ s, isNew }); }
  sfx.reward(); setTimeout(confetti, 120);
  await modal({ title: count > 1 ? 'Pack ouvert !' : 'Sticker !', rays: true, art: icon('album'), body: `<div class="sgrid">${got.map(g => stickerCard(g.s, 1, g.isNew ? 'new' : '')).join('')}</div><div class="sub" style="margin-top:8px">${got.filter(g => g.isNew).length} nouveau${got.filter(g => g.isNew).length > 1 ? 'x' : ''}</div>`, actions: [{ label: 'Super !', cls: 'green', value: true }], closable: false });
  emit('hud');
}

// ---------------- Album ----------------
export function openAlbum() {
  let cur = 0;
  const sets = CFG.stickers.sets; const total = allStickers().length; const have = allStickers().filter(s => S.stickers[s.id]).length;
  const body = h('<div class="left"></div>');
  const draw = () => {
    const set = sets[cur]; const p = setProgress(set), full = p === set.stickers.length, claimed = S.setsClaimed[set.id];
    body.innerHTML = `<div class="vtabs" style="padding:0 0 8px">${sets.map((s, i) => `<button class="chip ${i === cur ? 'on' : ''}" data-s="${i}" style="font-size:13px"><span class="ci">${icon(S.setsClaimed[s.id] ? 'check' : 'album')}</span>${s.name}</button>`).join('')}</div>
    <div class="row" style="margin-bottom:4px"><div class="grow">${bar(p, set.stickers.length, 'mint')}</div><b>${p}/${set.stickers.length}</b></div>
    <div class="sgrid">${set.stickers.map(s => stickerCard(s, S.stickers[s.id] || 0)).join('')}</div>
    <div style="text-align:center;margin-top:12px">${rewardHtml(set.reward)}<button class="btn sm ${full && !claimed ? 'green' : 'off'}" id="setClaim">${claimed ? 'Récupéré' : full ? 'Récupérer la récompense' : 'Complète le set'}</button></div>`;
    $$('[data-s]', body).forEach(b => b.onclick = () => { sfx.tap(); cur = +b.dataset.s; draw(); });
    const sc = $('#setClaim', body); if (sc) sc.onclick = () => { const r = claimSet(set.id); if (r) { sfx.reward(); confetti(); draw(); emit('hud'); toast('Set complété !', 'star'); } };
  };
  draw();
  modal({ title: 'Mon album', sub: `${have} / ${total} stickers`, art: icon('album'), body, cls: 'wide', actions: [{ label: 'Fermer', cls: 'soft', value: null }] });
}

// ---------------- Profil / Réglages ----------------
export function openProfile() {
  const st = S.stats;
  modal({ title: 'Mon profil', art: mascot({ hat: S.shop.hat }), body: `<div class="card left" style="margin:0"><div class="row" style="justify-content:space-between"><b>Niveau</b><span>${S.level}</span></div><div class="xpbar"><i style="width:${Math.min(100, Math.round(S.xp / xpNeeded() * 100))}%"></i></div><div style="font-size:12px;text-align:right;color:var(--brown2);margin:-2px 0 4px">${fmt(S.xp)} / ${fmt(xpNeeded())} XP</div><div class="row" style="justify-content:space-between"><b>Lancers</b><span>${fmt(st.rolls)}</span></div><div class="row" style="justify-content:space-between"><b>Tours de plateau</b><span>${fmt(st.laps)}</span></div><div class="row" style="justify-content:space-between"><b>Bâtiments construits</b><span>${fmt(st.builds)}</span></div><div class="row" style="justify-content:space-between"><b>Mini-jeux gagnés</b><span>${fmt(st.minis)}</span></div><div class="row" style="justify-content:space-between"><b>Stickers trouvés</b><span>${fmt(st.stickers)}</span></div></div>`, actions: [{ label: 'Album', icon: 'album', cls: 'soft', keep: true, onClick: (c) => { c(); setTimeout(openAlbum, 50); } }, { label: 'Réglages', icon: 'gear', cls: 'soft', keep: true, onClick: (c) => { c(); setTimeout(openSettings, 50); } }] });
}
export function openSettings() {
  const s = S.settings; const body = h('<div class="settings left"></div>');
  const draw = () => {
    body.innerHTML = `<div class="row"><div class="grow"><b>Musique</b></div><input type="range" min="0" max="1" step=".05" value="${s.musicVol}" id="rMusic"><button class="tg ${s.music ? 'on' : ''}" id="tMusic"></button></div>
    <div class="row"><div class="grow"><b>Effets sonores</b></div><input type="range" min="0" max="1" step=".05" value="${s.sfxVol}" id="rSfx"><button class="tg ${s.sfx ? 'on' : ''}" id="tSfx"></button></div>
    <div class="row"><div class="grow"><b>Vibrations</b></div><button class="tg ${s.vibe ? 'on' : ''}" id="tVibe"></button></div>
    <div class="row"><div class="grow"><b>Animations calmes</b><div style="font-size:12.5px;color:var(--brown2)">Moins de mouvement à l'écran</div></div><button class="tg ${s.calm ? 'on' : ''}" id="tCalm"></button></div>
    <div class="row"><div class="grow"><b>Mode économie</b><div style="font-size:12.5px;color:var(--brown2)">Pour les petits téléphones : moins d'effets, batterie préservée</div></div><button class="tg ${document.body.classList.contains('lite') ? 'on' : ''}" id="tLite"></button></div>
    <div class="row"><div class="grow"><b>Version</b><div style="font-size:12.5px;color:var(--brown2)">Cozy Dice ${VERSION} · les mises à jour du jeu arrivent toutes seules</div></div></div>
    <div class="row" style="flex-wrap:wrap"><button class="btn sm soft" id="bUpd">Chercher une mise à jour</button><button class="btn sm soft" id="bTest">Outils de test</button><button class="btn sm soft" id="bCred">Crédits</button><button class="btn sm soft" id="bReset">Tout effacer</button></div>`;
    const set = (k, v) => { s[k] = v; save(); applySettings(); };
    $('#tMusic', body).onclick = () => { unlock(); set('music', !s.music); draw(); emit('hud'); }; $('#tSfx', body).onclick = () => { unlock(); set('sfx', !s.sfx); draw(); emit('hud'); sfx.coin(); };
    $('#tCalm', body).onclick = () => { set('calm', !s.calm); draw(); emit('hud'); };
    $('#tLite', body).onclick = () => { set('lite', !document.body.classList.contains('lite')); emit('hud'); draw(); };
    $('#tVibe', body).onclick = () => { set('vibe', !s.vibe); draw(); vibrate(30); };
    $('#rMusic', body).oninput = e => set('musicVol', +e.target.value); $('#rSfx', body).oninput = e => { set('sfxVol', +e.target.value); };
    $('#rSfx', body).onchange = () => sfx.coin();
    $('#bUpd', body).onclick = () => { toast('Vérification…', 'sparkles'); checkUpdates({ manual: true }); };
    $('#bCred', body).onclick = () => modal({ stack: true, title: 'Crédits', sub: 'Cozy Dice est un jeu de Flanix.', body: `<div class="left" style="font-size:14px;line-height:1.35">Graphismes : dessinés par code (SVG/CSS), mascotte et logo originaux.<br>Police : Fredoka (SIL Open Font License).<br>Musique et sons : générés par code (WebAudio), aucun échantillon externe.<br>Inspiré par le plaisir des jeux de plateau et des puzzles de cubes, sans reprendre de marque ni d'art existants.</div>`, actions: [{ label: 'OK', value: true }] });
    $('#bTest', body).onclick = () => modal({ stack: true, title: 'Outils de test', sub: 'Pour tester le jeu plus vite.', actions: [{ label: '+20 dés', cls: 'soft', keep: true, onClick: () => { addDice(20); toast('+20 dés', 'die'); } }, { label: '+5 000 pièces', cls: 'soft', keep: true, onClick: () => { addCoins(5000); toast('+5 000 pièces', 'coin'); } }, { label: '+1 pack', cls: 'soft', keep: true, onClick: () => { S.packs++; save(); toast('Pack de test ouvert', 'album'); openPack(3); } }, { label: 'Fermer', cls: 'green', value: true }] });
    $('#bReset', body).onclick = async () => { const r = await modal({ stack: true, title: 'Tout effacer ?', sub: 'Ta progression sera supprimée sur cet appareil.', actions: [{ label: 'Annuler', cls: 'soft', value: false }, { label: 'Effacer', cls: 'green', value: true }], closable: false }); if (r) resetAll(); };
  };
  draw(); modal({ title: 'Réglages', art: icon('gear'), body, actions: [{ label: 'Fermer', cls: 'green', value: true }] });
}
