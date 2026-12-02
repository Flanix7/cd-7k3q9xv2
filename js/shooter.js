// Mini-jeu de cubes : envoie des tireurs colorés sur le tapis pour effacer l'image, dans le bon ordre.
import { CFG, S, applyReward, addXp, questProg, eventProg, save, emit } from './core.js';
import { icon } from './art.js';
import { $, h, modal, toast, reward, fmt, vibrate, rewardHtml, confetti } from './ui.js';
import { sfx } from './audio.js';

const BENCH = 5, MAXBELT = 4, SPEED = 6.2;
function seeded(seed) { let s = [...seed].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 2147483647 || 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function genShooters(lv, grid) {
  const rnd = seeded(lv.id), counts = {};
  grid.forEach(r => r.forEach(c => { if (c) counts[c] = (counts[c] || 0) + 1; }));
  const list = [];
  for (const [c, n] of Object.entries(counts)) { const pieces = Math.max(1, Math.round(n / 7)); const base = Math.floor(n / pieces); const extra = n - base * pieces; for (let i = 0; i < pieces; i++) list.push({ color: c, ammo: base + (i < extra ? 1 : 0) }); }
  for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
  const lanes = [[], [], []]; list.forEach((s, i) => lanes[i % 3].push({ ...s, id: i }));
  return lanes;
}

export function playShooter() {
  return new Promise(resolve => {
    const levels = CFG.levels.levels; const lv = levels[S.miniIdx % levels.length];
    const root = $('#mini'); root.classList.remove('hidden'); document.body.classList.add('mini-open'); const lite = document.body.classList.contains('lite');
    let fAmmo = '', dirty = true, stat, sctx, floats = [], shake = 0, total = 1, grid, lanes, bench, belt, ring, L, w, hh, cell, ox, oy, raf = 0, last = 0, fin = false, particles, pops, bullets, combo = 0, lastHit = 0, cvs, ctx, dpr, W, H;
    const pal = lv.palette;
    root.innerHTML = `<div class="mtop"><button class="rbtn" id="mClose">${icon('close')}</button><div class="mt">${lv.name}<small>Niveau ${S.miniIdx % levels.length + 1} · gagne ${rewardText(lv.reward)}</small></div><div style="width:38px"></div></div>
      <div class="mcanvas" id="mcv"><canvas id="mcanvas"></canvas></div><div class="hint" id="mHint">Touche un tireur : il fait le tour du tapis et tire sur le premier cube de sa couleur.</div>
      <div class="bench" id="mBench"></div><div class="lanes" id="mLanes"></div>`;
    function rewardText(r) { return `${r.dice} dés${r.coins ? ' + ' + r.coins + ' pièces' : ''}`; }
    function setup() {
      grid = lv.rows.map(r => [...r].map(c => (c === '.' ? null : c))); hh = grid.length; w = grid[0].length;
      lanes = genShooters(lv, grid); dirty = true; floats = []; shake = 0; bench = []; belt = []; particles = []; pops = []; bullets = []; combo = 0; fin = false;
      ring = []; for (let x = 0; x <= w + 1; x++) ring.push({ rx: x, ry: 0 }); for (let y = 1; y <= hh + 1; y++) ring.push({ rx: w + 1, ry: y }); for (let x = w; x >= 0; x--) ring.push({ rx: x, ry: hh + 1 }); for (let y = hh; y >= 1; y--) ring.push({ rx: 0, ry: y });
      L = ring.length;
      ring.forEach(p => { const { rx, ry } = p; if (ry === 0 && rx >= 1 && rx <= w) { p.d = [0, 1]; p.s = [rx - 1, 0]; } else if (rx === w + 1 && ry >= 1 && ry <= hh) { p.d = [-1, 0]; p.s = [w - 1, ry - 1]; } else if (ry === hh + 1 && rx >= 1 && rx <= w) { p.d = [0, -1]; p.s = [rx - 1, hh - 1]; } else if (rx === 0 && ry >= 1 && ry <= hh) { p.d = [1, 0]; p.s = [0, ry - 1]; } });
      entry = ring.findIndex(p => p.rx === Math.ceil(w / 2) && p.ry === hh + 1);
      total = remaining(); size(); renderUI();
    }
    let entry = 0;
    function size() {
      const box = $('#mcv'); W = box.clientWidth; H = box.clientHeight; dpr = Math.min(lite ? 1.25 : 2, window.devicePixelRatio || 1);
      cvs = $('#mcanvas'); cvs.width = W * dpr; cvs.height = H * dpr; ctx = cvs.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cell = Math.floor(Math.min(W / (w + 2), H / (hh + 2))); fAmmo = `700 ${Math.floor(cell * .52)}px Fredoka, sans-serif`; stat = document.createElement('canvas'); stat.width = W * dpr; stat.height = H * dpr; sctx = stat.getContext('2d'); sctx.setTransform(dpr, 0, 0, dpr, 0, 0); dirty = true; ox = Math.floor((W - cell * (w + 2)) / 2); oy = Math.floor((H - cell * (hh + 2)) / 2);
    }
    const remaining = () => grid.reduce((a, r) => a + r.filter(Boolean).length, 0);
    function shooterEl(s, cls = '') { const e = h(`<div class="shooter ${cls}" style="background:${pal[s.color]}"><div class="eyes"><i></i><i></i></div><b>${s.ammo}</b></div>`); return e; }
    function renderUI() {
      const lw = $('#mLanes'); lw.innerHTML = '';
      lanes.forEach((ln, li) => {
        const col = h('<div class="lane"></div>');
        ln.slice(0, 3).forEach((s, i) => { const e = shooterEl(s, i === 0 ? 'front' : 'back'); e.style.zIndex = 10 - i; if (i === 0) e.onclick = () => deploy(() => ln.shift(), s); col.appendChild(e); });
        if (!ln.length) col.innerHTML = '<div style="opacity:.3;margin:auto">∅</div>';
        lw.appendChild(col);
      });
      const bw = $('#mBench'); bw.innerHTML = '';
      for (let i = 0; i < BENCH; i++) { const slot = h('<div class="bslot"></div>'); const s = bench[i]; if (s) { const e = shooterEl(s, 'front'); e.onclick = () => deploy(() => bench.splice(i, 1), s); slot.appendChild(e); } bw.appendChild(slot); }
      $('#mHint').textContent = bench.length >= BENCH - 1 ? 'Attention : le banc est presque plein !' : 'Touche un tireur : il fait le tour du tapis et tire sur le premier cube de sa couleur.';
    }
    function deploy(take, s) {
      if (fin) return; if (belt.length >= MAXBELT) { sfx.error(); toast('Le tapis est plein, attends un peu !'); return; }
      take(); belt.push({ ...s, t: 0, next: 0 }); sfx.deploy(); vibrate(10); renderUI();
    }
    function hit(sh, idx) {
      const p = ring[idx]; if (!p.d || sh.ammo <= 0) return;
      let [cx, cy] = p.s; const [dx, dy] = p.d;
      while (cx >= 0 && cy >= 0 && cx < w && cy < hh) {
        if (grid[cy][cx]) {
          if (grid[cy][cx] === sh.color) {
            grid[cy][cx] = null; dirty = true; sh.ammo--; const now = performance.now(); combo = now - lastHit < 900 ? combo + 1 : 0; lastHit = now; sfx.pop(Math.min(combo, 12)); vibrate(6);
            const px = ox + (cx + 1.5) * cell, py = oy + (cy + 1.5) * cell; pops.push({ x: px, y: py, c: pal[sh.color], t: 0, cube: true }); if (combo >= 4 && combo % 4 === 0) { floats.push({ x: px, y: py - cell, t: 0, txt: `Combo x${combo}!` }); shake = Math.min(6, 2 + combo / 4); vibrate(15); }
            for (let k = 0; k < (lite ? 3 : 6); k++) particles.push({ x: px, y: py, vx: (Math.random() - .5) * 160, vy: -60 - Math.random() * 100, c: pal[sh.color], t: 0 });
            bullets.push({ x0: ox + (p.rx + .5) * cell, y0: oy + (p.ry + .5) * cell, x1: px, y1: py, t: 0, c: pal[sh.color] });
            if (!remaining()) win();
          }
          return;
        }
        cx += dx; cy += dy;
      }
    }
    function step(dt) {
      for (const sh of belt) {
        sh.t += SPEED * dt;
        while (sh.t >= sh.next && sh.next < L) { hit(sh, (entry + sh.next) % L); sh.next++; if (sh.ammo <= 0) break; }
        if (sh.ammo <= 0) { sh.dead = true; pops.push({ x: ox + (ring[(entry + Math.floor(sh.t)) % L].rx + .5) * cell, y: oy + (ring[(entry + Math.floor(sh.t)) % L].ry + .5) * cell, c: pal[sh.color], t: 0, big: true }); continue; }
        if (sh.t >= L) { sh.dead = true; if (bench.length >= BENCH) { lose(); return; } bench.push({ color: sh.color, ammo: sh.ammo, id: sh.id }); renderUI(); }
      }
      const before = belt.length; belt = belt.filter(s => !s.dead); if (belt.length !== before) renderUI();
      particles.forEach(p => { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt; }); particles = particles.filter(p => p.t < .7);
      pops.forEach(p => p.t += dt); pops = pops.filter(p => p.t < .3); floats.forEach(f => f.t += dt); floats = floats.filter(f => f.t < 1); shake = Math.max(0, shake - dt * 30); bullets.forEach(b => b.t += dt); bullets = bullets.filter(b => b.t < .09);
    }
    let rc; function rr(x, y, w_, h_, r) { const c = rc || ctx; c.beginPath(); c.roundRect ? c.roundRect(x, y, w_, h_, r) : c.rect(x, y, w_, h_); }
    function drawStatic() {
      const ctx = sctx; rc = sctx; ctx.clearRect(0, 0, W, H);
      // panel
      ctx.fillStyle = 'rgba(255,255,255,.55)'; rr(ox + cell * .35, oy + cell * .35, cell * (w + 1.3), cell * (hh + 1.3), cell * .5); ctx.fill();
      // belt
      ctx.strokeStyle = 'rgba(122,82,56,.16)'; ctx.lineWidth = cell * .95; ctx.lineJoin = 'round'; rr(ox + cell * .5, oy + cell * .5, cell * (w + 1), cell * (hh + 1), cell * .5); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.setLineDash([cell * .15, cell * .5]); ctx.lineWidth = 2; ctx.lineCap = 'round'; rr(ox + cell * .5, oy + cell * .5, cell * (w + 1), cell * (hh + 1), cell * .5); ctx.stroke(); ctx.setLineDash([]);
      // gate marker
      const ge = ring[entry]; ctx.fillStyle = 'rgba(156,123,224,.45)'; rr(ox + ge.rx * cell + 3, oy + ge.ry * cell + 3, cell - 6, cell - 6, 8); ctx.fill();
      // cubes
      for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) { const c = grid[y][x]; if (!c) continue; const px = ox + (x + 1) * cell, py = oy + (y + 1) * cell, s = cell - 2;
        ctx.fillStyle = pal[c]; rr(px + 1, py + 1, s, s, cell * .22); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.38)'; rr(px + 1 + s * .12, py + 1 + s * .1, s * .5, s * .22, 4); ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,.12)'; rr(px + 1, py + 1 + s * .82, s, s * .18, cell * .15); ctx.fill(); }
      rc = null; dirty = false;
    }
    function draw() {
      if (dirty) drawStatic();
      ctx.clearRect(0, 0, W, H); ctx.save(); if (shake > 0 && !document.body.classList.contains('calm')) ctx.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake);
      ctx.drawImage(stat, 0, 0, W, H);
      // pops
      pops.forEach(p => { const k = p.t / .3; if (p.cube) { const sz = (cell - 2) * (1 - k) * (1 + .25 * Math.sin(k * 3.14)); ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(k * 1.2); ctx.fillStyle = p.c; rr(-sz / 2, -sz / 2, sz, sz, cell * .22); ctx.fill(); ctx.restore(); ctx.globalAlpha = (1 - k) * .5; } else ctx.globalAlpha = 1 - k; ctx.fillStyle = p.c; const r = cell * (p.big ? .9 : .5) * (1 + k * 1.4); ctx.beginPath(); ctx.arc(p.x, p.y, r / 2, 0, 7); ctx.fill(); }); ctx.globalAlpha = 1;
      bullets.forEach(b => { ctx.strokeStyle = b.c; ctx.lineWidth = cell * .22; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(b.x0, b.y0); ctx.lineTo(b.x1, b.y1); ctx.stroke(); });
      particles.forEach(p => { ctx.globalAlpha = 1 - p.t / .7; ctx.fillStyle = p.c; ctx.fillRect(p.x - 3, p.y - 3, 6, 6); }); ctx.globalAlpha = 1;
      // belt shooters
      for (const sh of belt) {
        const t = Math.min(sh.t, L - .0001), i0 = Math.floor(t), f = t - i0; const a = ring[(entry + i0) % L], b = ring[(entry + i0 + 1) % L];
        const x = ox + (a.rx + (b.rx - a.rx) * f + .5) * cell, y = oy + (a.ry + (b.ry - a.ry) * f + .5) * cell; const d = a.d || b.d || [0, 1];
        const s = cell * .88; ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(d[1], d[0]) - Math.PI / 2 + Math.PI);
        ctx.fillStyle = pal[sh.color]; rr(-s / 2, -s / 2, s, s, s * .3); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.4)'; rr(-s * .38, -s * .4, s * .5, s * .18, 4); ctx.fill();
        ctx.fillStyle = pal[sh.color]; rr(-s * .17, s * .38, s * .34, s * .22, 3); ctx.fill();
        ctx.restore(); ctx.save(); ctx.translate(x, y); ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(60,30,40,.6)'; ctx.lineWidth = 3; ctx.font = fAmmo; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.strokeText(sh.ammo, 0, 1); ctx.fillText(sh.ammo, 0, 1); ctx.restore();
      }
      // combo floats
      floats.forEach(f => { const k = f.t; ctx.globalAlpha = 1 - k * k; ctx.font = `700 ${Math.floor(cell * .6 * (1 + .3 * Math.max(0, .2 - k) * 5))}px Fredoka, sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = '#fff'; ctx.strokeText(f.txt, f.x, f.y - k * 30); ctx.fillStyle = '#9C7BE0'; ctx.fillText(f.txt, f.x, f.y - k * 30); }); ctx.globalAlpha = 1;
      ctx.restore();
      // progress bar
      const rem = remaining(), pw = Math.min(220, W * .6), px0 = (W - pw) / 2, py0 = Math.max(4, oy - 16);
      ctx.fillStyle = 'rgba(122,82,56,.15)'; rr(px0, py0, pw, 10, 5); ctx.fill();
      ctx.fillStyle = '#9C7BE0'; rr(px0, py0, Math.max(10, pw * (1 - rem / total)), 10, 5); ctx.fill();
      ctx.fillStyle = 'rgba(91,64,52,.8)'; ctx.font = `600 12px Fredoka, sans-serif`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(`${rem}`, px0 + pw + 8, py0 + 5); ctx.textBaseline = 'alphabetic';
    }
    function loop(ts) { if (!root.isConnected || root.classList.contains('hidden')) return; const dt = Math.min(.05, (ts - (last || ts)) / 1000); last = ts; if (!fin) step(dt); draw(); raf = requestAnimationFrame(loop); }
    function end(res) { cancelAnimationFrame(raf); document.body.classList.remove('mini-open'); root.classList.add('hidden'); root.innerHTML = ''; window.removeEventListener('resize', onResize); resolve(res); }
    async function win() {
      if (fin) return; fin = true; sfx.win(); vibrate([30, 40, 30]); try { confetti(); } catch { } await new Promise(r => setTimeout(r, 650));
      S.stats.minis++; S.miniIdx++; applyReward(lv.reward); addXp(CFG.economy.xp.perMini); questProg('mini', 1); eventProg('minigame', 1);
      await reward({ title: 'Image effacée !', sub: `${lv.name} terminé !`, art: icon('cube'), reward: lv.reward, btn: 'Génial' }); save(); emit('hud'); end({ won: true });
    }
    async function lose() {
      if (fin) return; fin = true; sfx.lose();
      const r = await modal({ title: 'Banc plein !', sub: 'Il n\'y avait plus de place pour ce tireur. Réfléchis à l\'ordre : seuls les cubes du bord peuvent être touchés.', art: icon('cube'), actions: [{ label: 'Réessayer', cls: 'green', value: 'retry' }, { label: 'Quitter', cls: 'soft', value: 'quit' }], closable: false });
      if (r === 'retry') { setup(); last = 0; } else end({ won: false });
    }
    const onResize = () => { size(); }; window.addEventListener('resize', onResize);
    $('#mClose').onclick = async () => { sfx.tap(); const r = await modal({ title: 'Quitter le mini-jeu ?', sub: 'Tu ne gagneras pas la récompense.', actions: [{ label: 'Continuer', cls: 'green', value: false }, { label: 'Quitter', cls: 'soft', value: true }], closable: false }); if (r) end({ won: false }); };
    setup(); requestAnimationFrame(() => { size(); raf = requestAnimationFrame(loop); });
  });
}
