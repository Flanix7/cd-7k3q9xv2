// Cozy Dice — core: config (JSON), save state, bus, events, quests, team, stickers.
export const CFG = {};
export const VERSION = '0.2.1';
const KEY = 'cozydice.save.v2';

export async function loadConfig() {
  const names = ['boards', 'levels', 'events', 'economy', 'stickers', 'team', 'social'];
  const res = await Promise.all(names.map(n => fetch(`data/${n}.json`, { cache: 'no-cache' }).then(r => r.json())));
  names.forEach((n, i) => CFG[n] = res[i]);
}

// ---------- bus ----------
const handlers = {};
export const on = (e, f) => (handlers[e] ||= []).push(f);
export const emit = (e, d) => (handlers[e] || []).forEach(f => f(d));

// ---------- state ----------
export let S = null;
const dayStr = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const today = dayStr;

function fresh() {
  return {
    v: 2, coins: CFG.economy.start.coins, dice: CFG.economy.start.dice, lastRegen: Date.now(),
    xp: 0, level: 1, world: CFG.boards.worlds[0].id, unlocked: [CFG.boards.worlds[0].id], worlds: {},
    mult: 1, miniIdx: 0, settings: { music: true, sfx: true, musicVol: .5, sfxVol: .8, vibe: true },
    events: {}, quests: { day: '', ids: [], prog: {}, claimed: {} }, daily: { last: '', streak: 0 },
    stickers: {}, setsClaimed: {}, packs: 0, team: { week: '', mine: 0, claimed: [], giftDay: '', sent: {}, got: 0 },
    social: null, shop: { freePack: '', hat: 'none', owned: ['none'] },
    stats: { rolls: 0, coins: 0, laps: 0, minis: 0, builds: 0, tiles: 0, stickers: 0 }, welcomed: false, created: Date.now()
  };
}
export function loadState() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(KEY)); } catch { }
  const f = fresh();
  S = s && s.v === 2 ? deepMerge(f, s) : f;
  for (const w of CFG.boards.worlds) S.worlds[w.id] ||= { pos: 0, b: {}, done: false };
  if (!s || !s.worlds) { const w0 = CFG.boards.worlds[0]; (w0.starter || []).forEach(id => S.worlds[w0.id].b[id] = 1); }
  tickRegen();
  return S;
}
function deepMerge(a, b) { for (const k in b) { if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object') deepMerge(a[k], b[k]); else a[k] = b[k]; } return a; }
let saveT = 0;
export function save() { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { } }, 120); }
export function resetAll() { localStorage.removeItem(KEY); location.reload(); }

// ---------- dice regen ----------
export const regenMs = () => CFG.boards.regenMinutes * 60000;
export function tickRegen() {
  const max = CFG.boards.diceMax, now = Date.now();
  if (S.dice >= max) { S.lastRegen = now; return; }
  const g = Math.floor((now - S.lastRegen) / regenMs());
  if (g > 0) { S.dice = Math.min(max, S.dice + g); S.lastRegen += g * regenMs(); if (S.dice >= max) S.lastRegen = now; save(); emit('hud'); }
}
export const nextRegenIn = () => S.dice >= CFG.boards.diceMax ? 0 : Math.max(0, regenMs() - (Date.now() - S.lastRegen));

// ---------- currency / xp ----------
export function addCoins(n, src = '') {
  if (!n) return; S.coins = Math.max(0, S.coins + n);
  if (n > 0) { S.stats.coins += n; questProg('coins', n); eventProg('coins', n); }
  save(); emit('hud');
}
export function addDice(n) { S.dice = Math.max(0, S.dice + n); save(); emit('hud'); }
export const xpNeeded = (lv = S.level) => Math.round(CFG.economy.xp.levelBase * Math.pow(CFG.economy.xp.levelGrowth, lv - 1));
export function addXp(n) {
  S.xp += n; const ups = [];
  while (S.xp >= xpNeeded()) { S.xp -= xpNeeded(); S.level++; const r = { dice: CFG.economy.levelUp.dice, coins: CFG.economy.levelUp.coinsPerLevel * S.level }; applyReward(r, true); ups.push({ level: S.level, reward: r }); }
  save(); emit('hud'); if (ups.length) emit('levelup', ups); return ups;
}
export const priceScale = () => Math.max(1, Math.round(world().coinBase / 40 * 2));
export function applyReward(r, silentHud) {
  if (r.dice) S.dice += r.dice;
  if (r.coins) { S.coins += r.coins; S.stats.coins += r.coins; questProg('coins', r.coins); eventProg('coins', r.coins); }
  if (r.pack) S.packs += r.pack;
  if (r.xp) addXp(r.xp);
  save(); if (!silentHud) emit('hud');
}

// ---------- schedules / events ----------
export function occurrence(schedule, now = Date.now()) {
  const d = new Date(now);
  if (schedule.kind === 'range') return { start: +new Date(schedule.start), end: +new Date(schedule.end) };
  const dur = schedule.durationH * 3600000;
  let start;
  if (schedule.kind === 'daily') { const t = new Date(d); t.setHours(schedule.hour, 0, 0, 0); start = +t; if (start > now) start -= 86400000; }
  else { const t = new Date(d); t.setHours(schedule.hour, 0, 0, 0); let diff = (t.getDay() - schedule.day + 7) % 7; t.setDate(t.getDate() - diff); start = +t; if (start > now) start -= 7 * 86400000; }
  if (now < start + dur) return { start, end: start + dur };
  const period = schedule.kind === 'daily' ? 86400000 : 7 * 86400000;
  let ns = start + period; if (schedule.kind === 'weekly') { const t = new Date(start); t.setDate(t.getDate() + 7); ns = +t; }
  return { start: ns, end: ns + dur };
}
export function eventState(ev, now = Date.now()) {
  const o = occurrence(ev.schedule, now);
  const active = now >= o.start && now < o.end;
  const key = ev.id + '@' + o.start;
  return { ev, ...o, active, key, left: active ? o.end - now : o.start - now };
}
export const allEvents = () => CFG.events.events.map(e => eventState(e));
export function coinMul() { let m = 1; for (const st of allEvents()) if (st.active && st.ev.boost && st.ev.boost.coinMul) m *= st.ev.boost.coinMul; return m; }
export function evData(key) { return S.events[key] ||= { pts: 0, claimed: [], carry: 0 }; }
export function eventProg(source, n = 1, sub = '') {
  for (const st of allEvents()) {
    if (!st.active || !st.ev.points) continue; const p = st.ev.points || {}; let add = 0; const d = evData(st.key);
    if (source === 'landOn') add = (p.landOn && p.landOn[sub]) || 0;
    else if (source === 'coins') { if (p.coins) { d.carry += n * p.coins / 10; add = Math.floor(d.carry); d.carry -= add; } }
    else if (p[source]) add = p[source] * (source === 'minigame' ? n : 1);
    if (add) { d.pts += add; emit('evpts', { st, add }); }
  }
  save();
}
export function claimEventMilestone(key, i) {
  const st = allEvents().find(s => s.key === key); const d = evData(key); const m = st.ev.milestones[i];
  if (!m || d.pts < m.pts || d.claimed.includes(i)) return null;
  d.claimed.push(i); applyReward(m.reward); return m.reward;
}
// simulated tournament rivals (deterministic with time)
export function tournament(st) {
  const names = st.ev.rivals || [], now = Date.now(); const hrs = Math.max(0, (now - st.start) / 3600000);
  const rows = names.map((n, i) => ({ name: n, pts: Math.floor((3 + (i * 7) % 5) * hrs * (0.8 + 0.25 * Math.sin(hrs / 5 + i)) * 0.9), you: false }));
  rows.push({ name: 'Toi', pts: evData(st.key).pts, you: true });
  rows.sort((a, b) => b.pts - a.pts); rows.forEach((r, i) => r.rank = i + 1); return rows;
}

// ---------- quests ----------
export function ensureQuests() {
  const d = dayStr(); if (S.quests.day === d) return;
  const list = CFG.economy.quests; const n = new Date().getDate();
  const ids = [0, 1, 2].map(i => list[(n + i * 2) % list.length].id); // 3 rotating quests
  S.quests = { day: d, ids: [...new Set(ids)], prog: {}, claimed: {} };
  while (S.quests.ids.length < 3) { const x = list[(n + S.quests.ids.length * 3 + 1) % list.length].id; if (!S.quests.ids.includes(x)) S.quests.ids.push(x); else break; }
  save();
}
export function questProg(type, n = 1) {
  ensureQuests();
  for (const id of S.quests.ids) { const q = CFG.economy.quests.find(x => x.id === id); if (q.type === type) S.quests.prog[id] = Math.min(q.goal, (S.quests.prog[id] || 0) + n); }
  save(); emit('quest');
}
export function claimQuest(id) {
  const q = CFG.economy.quests.find(x => x.id === id);
  if ((S.quests.prog[id] || 0) < q.goal || S.quests.claimed[id]) return null;
  S.quests.claimed[id] = true; applyReward(q.reward); emit('quest'); return q.reward;
}
export const questsClaimable = () => { ensureQuests(); return S.quests.ids.filter(id => { const q = CFG.economy.quests.find(x => x.id === id); return (S.quests.prog[id] || 0) >= q.goal && !S.quests.claimed[id]; }).length; };

// ---------- daily reward ----------
export function dailyAvailable() { return S.daily.last !== dayStr(); }
export function claimDaily() {
  if (!dailyAvailable()) return null;
  const y = new Date(Date.now() - 86400000); const cont = S.daily.last === dayStr(y);
  S.daily.streak = cont ? (S.daily.streak % 7) + 1 : 1; S.daily.last = dayStr();
  const r = CFG.economy.daily[S.daily.streak - 1].reward; applyReward(r); save(); return { day: S.daily.streak, reward: r };
}
export const dailyNextDay = () => { const y = new Date(Date.now() - 86400000); const cont = S.daily.last === dayStr(y) || S.daily.last === dayStr(); return dailyAvailable() ? (cont ? (S.daily.streak % 7) + 1 : 1) : S.daily.streak; };

// ---------- stickers ----------
export const allStickers = () => CFG.stickers.sets.flatMap(s => s.stickers.map(x => ({ ...x, set: s.id })));
export function rollSticker(boost = 1) {
  const all = allStickers(); const w = CFG.stickers.rarityWeights;
  const weights = all.map(s => (w[s.rarity] || 1) * (s.rarity > 1 ? boost : 1) * (S.stickers[s.id] ? 0.55 : 1.4));
  let t = Math.random() * weights.reduce((a, b) => a + b, 0), i = 0; for (; i < all.length; i++) { t -= weights[i]; if (t <= 0) break; }
  return all[Math.min(i, all.length - 1)];
}
export function grantSticker(s) {
  const isNew = !S.stickers[s.id]; S.stickers[s.id] = (S.stickers[s.id] || 0) + 1; S.stats.stickers++;
  questProg('stickers', 1); if (!isNew) applyReward({ coins: 20 * s.rarity }, true); save(); emit('hud'); return isNew;
}
export const setProgress = (set) => set.stickers.filter(x => S.stickers[x.id]).length;
export function claimSet(id) { const set = CFG.stickers.sets.find(s => s.id === id); if (S.setsClaimed[id] || setProgress(set) < set.stickers.length) return null; S.setsClaimed[id] = true; applyReward(set.reward); return set.reward; }

// ---------- team (simulated locally) ----------
export function teamWeek() { const o = occurrence({ kind: 'weekly', ...CFG.team.weekly }); return { ...o, key: 'w' + o.start }; }
export function teamEnsure() {
  const w = teamWeek(); if (S.team.week !== w.key) { S.team.week = w.key; S.team.mine = 0; S.team.claimed = []; }
  const d = dayStr(); if (S.team.giftDay !== d) { S.team.giftDay = d; S.team.sent = {}; S.team.got = 0; }
  save(); return w;
}
export function teamMembers() {
  const w = teamEnsure(); const hrs = Math.max(0, (Date.now() - w.start) / 3600000);
  const rows = CFG.team.members.map((m, i) => ({ ...m, pts: Math.floor(m.rate * hrs * (0.85 + 0.2 * Math.sin(hrs / 6 + i * 2)) * 0.8), you: false }));
  rows.push({ name: 'Toi', level: S.level, hat: S.shop.hat, pts: S.team.mine, you: true }); return rows;
}
export const teamTotal = () => teamMembers().reduce((a, b) => a + b.pts, 0);
export function teamAddPoints(n) { teamEnsure(); S.team.mine += n; save(); }
export function claimTeam(i) { const m = CFG.team.chestMilestones[i]; if (!m || teamTotal() < m.pts || S.team.claimed.includes(i)) return null; S.team.claimed.push(i); applyReward(m.reward); return m.reward; }
export function giftsAvailable() { teamEnsure(); const hrs = (Date.now() - new Date().setHours(0, 0, 0, 0)) / 3600000; const arrived = Math.min(CFG.team.giftsPerDay, 1 + Math.floor(hrs / 6)); return Math.max(0, arrived - S.team.got); }
export function claimGift() { if (giftsAvailable() < 1) return null; S.team.got++; applyReward(CFG.team.giftReward); return CFG.team.giftReward; }
export function sendGift(name) { teamEnsure(); if (S.team.sent[name]) return false; S.team.sent[name] = true; S.team.mine += 2; S.dice += 0; save(); return true; }

// ---------- world helpers ----------
export const world = (id = S.world) => CFG.boards.worlds.find(w => w.id === id);
export const wstate = (id = S.world) => S.worlds[id];
export function villageProgress(w) { const ws = S.worlds[w.id]; const total = w.buildings.length * 3; const done = w.buildings.reduce((a, b) => a + (ws.b[b.id] || 0), 0); return { done, total }; }
export function buildCost(w, b) { const st = S.worlds[w.id].b[b.id] || 0; return st >= 3 ? null : b.costs[st]; }
export function build(w, b) {
  const cost = buildCost(w, b); if (cost == null || S.coins < cost) return null;
  S.coins -= cost; const ws = S.worlds[w.id]; ws.b[b.id] = (ws.b[b.id] || 0) + 1; S.stats.builds++;
  questProg('build', 1); eventProg('build', 1); const ups = addXp(CFG.economy.xp.perBuild); save(); emit('hud');
  const prog = villageProgress(w); let completed = null;
  if (prog.done === prog.total && !ws.done) { ws.done = true; completed = w.completeReward; applyReward(w.completeReward);
    const idx = CFG.boards.worlds.findIndex(x => x.id === w.id); const nx = CFG.boards.worlds[idx + 1]; if (nx && !S.unlocked.includes(nx.id)) S.unlocked.push(nx.id); save(); }
  return { stage: ws.b[b.id], completed, ups };
}
