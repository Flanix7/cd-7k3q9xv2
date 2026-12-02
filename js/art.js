// Cozy Dice — art made by code (SVG). No external images.
export const O = '#7A5238';
const st = (w = 2) => `stroke="${O}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const R = (x, y, w, h, r, f, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${st()} ${extra}/>`;
const P = (pts, f, extra = '') => `<polygon points="${pts}" fill="${f}" ${st()} ${extra}/>`;
const C = (cx, cy, r, f, extra = '') => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${f}" ${st()} ${extra}/>`;
const E = (cx, cy, rx, ry, f, extra = '') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${f}" ${st()} ${extra}/>`;
const shade = (x = 50, y = 91, rx = 34) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="6" fill="rgba(90,60,40,.18)"/>`;
const sparkle = (x, y, s = 6, f = '#FFF6B0') => `<path d="M${x} ${y - s}Q${x} ${y} ${x + s} ${y}Q${x} ${y} ${x} ${y + s}Q${x} ${y} ${x - s} ${y}Q${x} ${y} ${x} ${y - s}Z" fill="${f}" class="twk"/>`;
const gloss = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="rgba(255,255,255,.45)"/>`;

// ---------- Mascot: Dodo, the cozy dice ----------
export function mascot({ hat = 'none', mood = 'happy', blink = true } = {}) {
  const pip = (cx, cy, rx = 5, ry = 3.4, rot = 0) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#B79AEE" transform="rotate(${rot} ${cx} ${cy})"/>`;
  const hats = {
    none: '',
    sprout: `<path d="M50 14 Q50 4 50 3" stroke="#5CAA5C" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M50 8 Q38 0 36 10 Q46 14 50 8Z" fill="#7BD07B" stroke="#4F9A52" stroke-width="1.5"/><path d="M50 8 Q62 0 64 10 Q54 14 50 8Z" fill="#8FDD8A" stroke="#4F9A52" stroke-width="1.5"/>`,
    bow: `<g transform="translate(66 14) rotate(14)"><path d="M0 0 L-12 -8 L-12 8Z M0 0 L12 -8 L12 8Z" fill="#FF8FB8" stroke="#D45E8E" stroke-width="1.6" stroke-linejoin="round"/><circle r="3.2" fill="#FFB3D1" stroke="#D45E8E" stroke-width="1.4"/></g>`,
    crown: `<g transform="translate(50 12)"><path d="M-14 4 L-14 -8 L-7 -1 L0 -11 L7 -1 L14 -8 L14 4Z" fill="#FFD84D" stroke="#C9921E" stroke-width="1.8" stroke-linejoin="round"/><circle cx="0" cy="-3" r="2" fill="#FF8FB8"/><circle cx="-8" cy="0" r="1.4" fill="#8FD3F4"/><circle cx="8" cy="0" r="1.4" fill="#8FD3F4"/></g>`
  };
  const mouth = mood === 'wow' ? `<ellipse cx="19" cy="34" rx="3.2" ry="4" fill="#C94B6A"/>`
    : mood === 'sleep' ? `<path d="M15 33 Q19 35 23 33" stroke="#5B4034" stroke-width="1.6" fill="none" stroke-linecap="round"/>`
      : `<path d="M13.5 31.5 Q19 41 24.5 31.5Z" fill="#E0566F" stroke="#5B4034" stroke-width="1.6" stroke-linejoin="round"/><path d="M16 35.2 Q19 38 22 35.2" fill="#FF9DB0"/>`;
  const eye = (x) => mood === 'sleep'
    ? `<path d="M${x - 4} 22 Q${x} 26 ${x + 4} 22" stroke="#3A2B3A" stroke-width="2" fill="none" stroke-linecap="round"/>`
    : `<g class="${blink ? 'blink' : ''}"><ellipse cx="${x}" cy="22" rx="4.6" ry="5.6" fill="#3A2B3A"/><circle cx="${x - 1.4}" cy="19.8" r="1.9" fill="#fff"/><circle cx="${x + 1.6}" cy="24.2" r="1" fill="#fff"/></g>`;
  return `<svg viewBox="0 0 100 104" xmlns="http://www.w3.org/2000/svg" class="mascot">
  <ellipse cx="50" cy="97" rx="30" ry="5.5" fill="rgba(90,60,40,.2)"/>
  <g stroke-linejoin="round">
   <polygon points="12,28 50,46 50,92 12,74" fill="#FFF3E2" stroke="#FFF3E2" stroke-width="9"/>
   <polygon points="50,46 88,28 88,74 50,92" fill="#EBDACB" stroke="#EBDACB" stroke-width="9"/>
   <polygon points="50,10 88,28 50,46 12,28" fill="#FFFDF8" stroke="#FFFDF8" stroke-width="9"/>
  </g>
  <path d="M50 46 L50 92" stroke="rgba(160,120,90,.22)" stroke-width="1.5"/>
  <path d="M12 28 L50 46 L88 28" stroke="rgba(160,120,90,.18)" stroke-width="1.5" fill="none"/>
  ${pip(50, 21, 6.5, 3.6)}${pip(34, 28, 5.6, 3.1, 25)}${pip(66, 28, 5.6, 3.1, -25)}
  <g transform="translate(69 52) skewY(-25)">${pip(0, 0, 4.2, 6.5)}${pip(10.5, 14, 4.2, 6.5)}</g>
  <g transform="translate(12 28) skewY(25.3)">
    ${eye(11)}${eye(27)}
    <ellipse cx="6" cy="31" rx="4.4" ry="3" fill="#FFB3C1" opacity=".85"/><ellipse cx="32" cy="31" rx="4.4" ry="3" fill="#FFB3C1" opacity=".85"/>
    ${mouth}
  </g>
  <path d="M18 30 Q24 24 30 26" stroke="rgba(255,255,255,.9)" stroke-width="3" fill="none" stroke-linecap="round" opacity=".0"/>
  ${hats[hat] || ''}
  </svg>`;
}

// ---------- Icons (viewBox 48) ----------
const ic = {
  coin: `<circle cx="24" cy="24" r="20" fill="url(#gGold)" stroke="#C9921E" stroke-width="2.5"/><circle cx="24" cy="24" r="14.5" fill="none" stroke="#E5A72A" stroke-width="2"/><path d="M24 13l3.2 7 7.6.8-5.7 5.2 1.7 7.5L24 29.5 17.2 33.5l1.7-7.5-5.7-5.2 7.6-.8z" fill="#FFF0A0" stroke="#D99A1F" stroke-width="1.4" stroke-linejoin="round"/><ellipse cx="15" cy="13" rx="5" ry="2.4" transform="rotate(-35 15 13)" fill="rgba(255,255,255,.65)"/>`,
  die: `<rect x="6" y="6" width="36" height="36" rx="9" fill="#FFFDF8" stroke="#D9C7B4" stroke-width="2.5"/><circle cx="15.5" cy="15.5" r="3.4" fill="#9C7BE0"/><circle cx="32.5" cy="15.5" r="3.4" fill="#9C7BE0"/><circle cx="24" cy="24" r="3.4" fill="#9C7BE0"/><circle cx="15.5" cy="32.5" r="3.4" fill="#9C7BE0"/><circle cx="32.5" cy="32.5" r="3.4" fill="#9C7BE0"/>`,
  star: `<path d="M24 4l6.2 12.8 14 1.8-10.3 9.7 2.6 13.9L24 35.4 11.5 42.2l2.6-13.9L3.8 18.6l14-1.8z" fill="url(#gGold)" stroke="#C9921E" stroke-width="2.4" stroke-linejoin="round"/><path d="M17 15l3-5" stroke="rgba(255,255,255,.8)" stroke-width="3" stroke-linecap="round"/>`,
  chest: `<rect x="5" y="21" width="38" height="21" rx="4" fill="#B9774E" stroke="#7A5238" stroke-width="2.4"/><path d="M5 25 Q5 9 24 9 Q43 9 43 25Z" fill="#D18E5E" stroke="#7A5238" stroke-width="2.4" stroke-linejoin="round"/><rect x="5" y="22" width="38" height="5" fill="#E6B54A" stroke="#7A5238" stroke-width="2"/><rect x="19.5" y="20" width="9" height="12" rx="2.5" fill="#FFD84D" stroke="#7A5238" stroke-width="2"/><circle cx="24" cy="26" r="1.7" fill="#7A5238"/><path d="M10 14q4-3 9-3.5" stroke="rgba(255,255,255,.55)" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
  gift: `<rect x="6" y="19" width="36" height="23" rx="4" fill="#C9A6F5" stroke="#7A5238" stroke-width="2.4"/><rect x="4" y="14" width="40" height="9" rx="3.5" fill="#E0C8FF" stroke="#7A5238" stroke-width="2.4"/><rect x="20.5" y="14" width="7" height="28" fill="#FFD84D" stroke="#7A5238" stroke-width="2"/><path d="M24 14C17 14 12 10 14.5 7 17.5 4 23 9 24 14 25 9 30.5 4 33.5 7 36 10 31 14 24 14Z" fill="#FFB3D1" stroke="#7A5238" stroke-width="2.2" stroke-linejoin="round"/>`,
  home: `<path d="M7 22L24 7l17 15v19a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2z" fill="#FFE8C4" stroke="#7A5238" stroke-width="2.4" stroke-linejoin="round"/><path d="M3 24L24 5l21 19" fill="none" stroke="#E8604A" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M3 24L24 5l21 19" fill="none" stroke="#7A5238" stroke-width="1" stroke-linecap="round" opacity=".0"/><rect x="19" y="27" width="10" height="16" rx="5" fill="#8B5E3C" stroke="#7A5238" stroke-width="2"/><circle cx="26.5" cy="35" r="1" fill="#FFD84D"/>`,
  map: `<path d="M6 12l12-4 12 4 12-4v28l-12 4-12-4-12 4z" fill="#CDEBD8" stroke="#7A5238" stroke-width="2.4" stroke-linejoin="round"/><path d="M18 8v28M30 12v28" stroke="#7A5238" stroke-width="2"/><path d="M10 28q5-4 8 0" stroke="#7FC8E8" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="35" cy="20" r="2.2" fill="#FF7B5C"/>`,
  team: `<circle cx="16" cy="17" r="7" fill="#FFD0A8" stroke="#7A5238" stroke-width="2.2"/><circle cx="32" cy="17" r="7" fill="#FFC4D6" stroke="#7A5238" stroke-width="2.2"/><path d="M4 41c0-8 5-12 12-12s12 4 12 12z" fill="#C9B2F0" stroke="#7A5238" stroke-width="2.2" stroke-linejoin="round"/><path d="M26 30c2-1 4-1.5 6-1.5 7 0 12 4 12 12H31" fill="#BFE8D0" stroke="#7A5238" stroke-width="2.2" stroke-linejoin="round"/>`,
  cart: `<path d="M5 8h6l4 20h20l4-14H13" fill="#E6D4FF" stroke="#7A5238" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/><circle cx="19" cy="38" r="3.4" fill="#9C7BE0" stroke="#7A5238" stroke-width="2"/><circle cx="33" cy="38" r="3.4" fill="#9C7BE0" stroke="#7A5238" stroke-width="2"/>`,
  gear: `<path d="M24 4l3 4.5 5.3-1.4.9 5.4 5.4.9-1.4 5.3L42 21l-4.5 3 4.5 3-3.9 3.9 1.4 5.3-5.4.9-.9 5.4-5.3-1.4L24 44l-3-4.5-5.3 1.4-.9-5.4-5.4-.9 1.4-5.3L6 27l4.5-3L6 21l3.9-3.9-1.4-5.3 5.4-.9.9-5.4 5.3 1.4z" fill="#D9CBBE" stroke="#7A5238" stroke-width="2.2" stroke-linejoin="round" transform="scale(.9) translate(2.6 2.6)"/><circle cx="24" cy="24" r="6.5" fill="#FFF8EA" stroke="#7A5238" stroke-width="2.2"/>`,
  sound: `<path d="M8 19h7l9-8v26l-9-8H8z" fill="#B79AEE" stroke="#7A5238" stroke-width="2.2" stroke-linejoin="round"/><path d="M30 17q5 7 0 14M35 12q9 12 0 24" fill="none" stroke="#7A5238" stroke-width="2.6" stroke-linecap="round"/>`,
  mute: `<path d="M8 19h7l9-8v26l-9-8H8z" fill="#D9CBBE" stroke="#7A5238" stroke-width="2.2" stroke-linejoin="round"/><path d="M31 18l11 12M42 18L31 30" stroke="#E8604A" stroke-width="3" stroke-linecap="round"/>`,
  music: `<path d="M18 36V12l20-5v24" fill="none" stroke="#7A5238" stroke-width="2.6" stroke-linejoin="round"/><ellipse cx="14" cy="36" rx="6" ry="5" fill="#B79AEE" stroke="#7A5238" stroke-width="2.4"/><ellipse cx="34" cy="31" rx="6" ry="5" fill="#B79AEE" stroke="#7A5238" stroke-width="2.4"/><path d="M18 17l20-5" stroke="#7A5238" stroke-width="3"/>`,
  album: `<rect x="8" y="5" width="32" height="38" rx="5" fill="#FFB3D1" stroke="#7A5238" stroke-width="2.4"/><rect x="12" y="5" width="3" height="38" fill="#E88FB4"/><rect x="19" y="12" width="15" height="15" rx="3" fill="#FFF8EA" stroke="#7A5238" stroke-width="2"/><path d="M26.5 15.5l1.6 3.4 3.6.4-2.7 2.4.8 3.6-3.3-1.9-3.3 1.9.8-3.6-2.7-2.4 3.6-.4z" fill="#FFD84D"/>`,
  heart: `<path d="M24 41C8 30 4 21 4 15a9 9 0 0 1 17-3.5l3 4.5 3-4.5A9 9 0 0 1 44 15c0 6-4 15-20 26z" fill="#FF8FB8" stroke="#D45E8E" stroke-width="2.4" stroke-linejoin="round"/><ellipse cx="13" cy="13" rx="3.4" ry="2" transform="rotate(-35 13 13)" fill="rgba(255,255,255,.7)"/>`,
  clover: `<g stroke="#2E7D4F" stroke-width="2" stroke-linejoin="round"><circle cx="17" cy="17" r="8" fill="#6FD08C"/><circle cx="31" cy="17" r="8" fill="#6FD08C"/><circle cx="17" cy="30" r="8" fill="#6FD08C"/><circle cx="31" cy="30" r="8" fill="#6FD08C"/></g><path d="M24 24q3 10 10 15" stroke="#2E7D4F" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  tea: `<ellipse cx="22" cy="38" rx="17" ry="5" fill="#EFE6FF" stroke="#7A5238" stroke-width="2.2"/><path d="M8 20h28v8a10 10 0 0 1-10 10h-8A10 10 0 0 1 8 28z" fill="#FFFDF8" stroke="#7A5238" stroke-width="2.4" stroke-linejoin="round"/><path d="M36 22h3a5 5 0 0 1 0 10h-4" fill="none" stroke="#7A5238" stroke-width="2.4"/><ellipse cx="22" cy="20" rx="14" ry="3.4" fill="#B9774E" stroke="#7A5238" stroke-width="2"/><path d="M15 12q-3-3 0-6M23 12q-3-3 0-6M30 12q-3-3 0-6" stroke="#C9B2F0" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
  mystery: `<circle cx="24" cy="24" r="19" fill="#FFF8EA" stroke="#7A5238" stroke-width="2.4"/><path d="M16 19c0-5 4-8 8.5-8s8 3 8 7.500c0 5-6 6-7.500 10" fill="none" stroke="#FF7BA8" stroke-width="5" stroke-linecap="round"/><circle cx="24.500" cy="37" r="3" fill="#FF7BA8"/>`,
  cube: `<g stroke="#7A5238" stroke-width="1.6" stroke-linejoin="round"><rect x="4" y="4" width="20" height="20" rx="4" fill="#FF7B8F"/><rect x="24" y="4" width="20" height="20" rx="4" fill="#FFD84D"/><rect x="4" y="24" width="20" height="20" rx="4" fill="#6FD0E8"/><rect x="24" y="24" width="20" height="20" rx="4" fill="#8EDC8A"/></g><rect x="8" y="8" width="8" height="3" rx="1.5" fill="rgba(255,255,255,.6)"/>`,
  lantern: `<path d="M24 3v6" stroke="#7A5238" stroke-width="2.4" stroke-linecap="round"/><rect x="16" y="8" width="16" height="5" rx="2.5" fill="#C9921E" stroke="#7A5238" stroke-width="2"/><path d="M17 13h14c8 4 8 20 0 24H17C9 33 9 17 17 13z" fill="#FF8FB8" stroke="#7A5238" stroke-width="2.4"/><path d="M24 13v24M19 14c-4 6-4 16 0 22M29 14c4 6 4 16 0 22" fill="none" stroke="#D45E8E" stroke-width="1.5"/><rect x="18" y="37" width="12" height="5" rx="2.5" fill="#C9921E" stroke="#7A5238" stroke-width="2"/><ellipse cx="17" cy="20" rx="2" ry="4" fill="rgba(255,255,255,.55)"/>`,
  lock: `<rect x="9" y="20" width="30" height="22" rx="6" fill="#D9CBBE" stroke="#7A5238" stroke-width="2.4"/><path d="M15 20v-5a9 9 0 0 1 18 0v5" fill="none" stroke="#7A5238" stroke-width="3.4" stroke-linecap="round"/><circle cx="24" cy="31" r="3" fill="#7A5238"/>`,
  check: `<circle cx="24" cy="24" r="20" fill="#7BD07B" stroke="#3E8F4C" stroke-width="2.4"/><path d="M14 25l7 7 13-14" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`,
  close: `<path d="M12 12l24 24M36 12L12 36" stroke="#7A5238" stroke-width="5.5" stroke-linecap="round"/>`,
  bolt: `<path d="M27 3L10 27h11l-3 18 20-26H26z" fill="#FFD84D" stroke="#C9921E" stroke-width="2.4" stroke-linejoin="round"/>`,
  sparkles: `<path d="M20 6q1 12 12 14-11 2-12 14-1-12-12-14 11-2 12-14z" fill="#FFF0A0" stroke="#D99A1F" stroke-width="2" stroke-linejoin="round"/><path d="M36 26q.6 6 6 7-5.400 1-6 7-.6-6-6-7 5.400-1 6-7z" fill="#FFD84D" stroke="#D99A1F" stroke-width="1.6" stroke-linejoin="round"/>`,
  arrow: `<path d="M10 24h26M26 12l12 12-12 12" fill="none" stroke="#7A5238" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`,
  bell: `<path d="M24 6a3 3 0 0 1 3 3v1c6 2 9 7 9 14l3 6H9l3-6c0-7 3-12 9-14V9a3 3 0 0 1 3-3z" fill="#FFD84D" stroke="#C9921E" stroke-width="2.4" stroke-linejoin="round"/><circle cx="24" cy="38" r="4" fill="#E5A72A" stroke="#C9921E" stroke-width="2"/>`,
  tray: `<rect x="4" y="26" width="40" height="14" rx="4" fill="#FFE8C4" stroke="#7A5238" stroke-width="2.4"/><path d="M4 26l8-14h24l8 14" fill="#FFF8EA" stroke="#7A5238" stroke-width="2.4" stroke-linejoin="round"/><path d="M17 26c0 3 3 5 7 5s7-2 7-5" fill="none" stroke="#7A5238" stroke-width="2.4"/>`
};
export function icon(name, cls = '') { return `<svg class="ic ${cls}" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">${ic[name] || ''}</svg>`; }
export const ICONS = Object.keys(ic);

// ---------- Sticker glyphs (viewBox 48) ----------
const gl = {
  flower: c => `<g>${[0, 72, 144, 216, 288].map(a => `<ellipse cx="24" cy="12" rx="7" ry="9" fill="${c}" stroke="${O}" stroke-width="1.8" transform="rotate(${a} 24 24)"/>`).join('')}<circle cx="24" cy="24" r="6" fill="#FFD84D" stroke="${O}" stroke-width="1.8"/></g>`,
  leaf: c => `<path d="M8 40C6 18 20 6 42 6c0 22-12 36-30 34" fill="${c}" stroke="${O}" stroke-width="2" stroke-linejoin="round"/><path d="M10 38C20 26 28 20 36 12" stroke="${O}" stroke-width="2" fill="none" stroke-linecap="round"/>`,
  mushroom: c => `<rect x="18" y="24" width="12" height="16" rx="5" fill="#FFF0DC" stroke="${O}" stroke-width="2"/><path d="M5 27C5 12 14 6 24 6s19 6 19 21z" fill="${c}" stroke="${O}" stroke-width="2" stroke-linejoin="round"/><circle cx="16" cy="17" r="3" fill="#fff"/><circle cx="29" cy="14" r="2.4" fill="#fff"/><circle cx="34" cy="22" r="2" fill="#fff"/>`,
  butterfly: c => `<path d="M24 24C16 4 4 8 6 20c1 6 8 7 18 4zM24 24C32 4 44 8 42 20c-1 6-8 7-18 4z" fill="${c}" stroke="${O}" stroke-width="2" stroke-linejoin="round"/><path d="M24 24C14 26 8 32 12 38c4 4 10-2 12-14zM24 24c10 2 16 8 12 14-4 4-10-2-12-14z" fill="#FFE3F0" stroke="${O}" stroke-width="2" stroke-linejoin="round"/><path d="M24 14v22" stroke="${O}" stroke-width="3" stroke-linecap="round"/>`,
  sun: c => `<g stroke="${O}" stroke-width="1.8">${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<path d="M24 3l3.5 7h-7z" fill="#FFD84D" transform="rotate(${a} 24 24)"/>`).join('')}</g><circle cx="24" cy="24" r="12" fill="${c}" stroke="${O}" stroke-width="2"/><circle cx="20" cy="22" r="1.6" fill="${O}"/><circle cx="28" cy="22" r="1.6" fill="${O}"/><path d="M20 27q4 3 8 0" stroke="${O}" stroke-width="1.8" fill="none" stroke-linecap="round"/>`,
  cloud: c => `<path d="M12 36a8 8 0 0 1-1-16 11 11 0 0 1 21-2 8 8 0 0 1 4 18z" fill="${c}" stroke="${O}" stroke-width="2" stroke-linejoin="round"/><circle cx="19" cy="28" r="1.5" fill="${O}"/><circle cx="28" cy="28" r="1.5" fill="${O}"/><path d="M21 31q2 2 5 0" stroke="${O}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`,
  cupcake: c => `<path d="M9 26h30l-4 16H13z" fill="#E8B07A" stroke="${O}" stroke-width="2" stroke-linejoin="round"/><path d="M14 26c-6 0-7-8-1-10 0-8 12-12 17-5 7-1 10 8 5 11 1 3-2 5-5 4z" fill="${c}" stroke="${O}" stroke-width="2" stroke-linejoin="round"/><circle cx="24" cy="8" r="3.4" fill="#E8604A" stroke="${O}" stroke-width="1.6"/>`,
  teacup: c => `<ellipse cx="22" cy="40" rx="17" ry="4.5" fill="#fff" stroke="${O}" stroke-width="2"/><path d="M7 18h30v8a11 11 0 0 1-11 11h-8A11 11 0 0 1 7 26z" fill="${c}" stroke="${O}" stroke-width="2" stroke-linejoin="round"/><path d="M37 21h2.500a5 5 0 0 1 0 10H36" fill="none" stroke="${O}" stroke-width="2"/><path d="M14 10q-3-3 0-6M22 10q-3-3 0-6M30 10q-3-3 0-6" stroke="#B79AEE" stroke-width="2.400" fill="none" stroke-linecap="round"/><path d="M14 24h10" stroke="rgba(255,255,255,.7)" stroke-width="3" stroke-linecap="round"/>`,
  donut: c => `<circle cx="24" cy="24" r="19" fill="#E8B07A" stroke="${O}" stroke-width="2"/><path d="M24 7c10 0 17 7 17 15 0 6-5 7-8 5-3 3-7 1-9 3-5-1-7 3-12-1C8 25 6 18 12 12c3-3 7-5 12-5z" fill="${c}" stroke="${O}" stroke-width="2" stroke-linejoin="round"/><circle cx="24" cy="24" r="5.500" fill="#FFF8EA" stroke="${O}" stroke-width="2"/><path d="M14 16l3 2M30 13l-2 3M36 24l-3 1M16 31l3-1" stroke="#fff" stroke-width="2.200" stroke-linecap="round"/>`,
  heart: c => `<path d="M24 41C8 30 4 21 4 15a9 9 0 0 1 17-3.500l3 4.500 3-4.500A9 9 0 0 1 44 15c0 6-4 15-20 26z" fill="${c}" stroke="${O}" stroke-width="2" stroke-linejoin="round"/><ellipse cx="13" cy="13" rx="3.400" ry="2" transform="rotate(-35 13 13)" fill="rgba(255,255,255,.7)"/>`,
  star: c => `<path d="M24 4l6.200 12.800 14 1.800-10.300 9.700 2.600 13.900L24 35.400 11.500 42.200l2.600-13.900L3.800 18.600l14-1.800z" fill="${c}" stroke="${O}" stroke-width="2" stroke-linejoin="round"/><circle cx="20" cy="24" r="1.600" fill="${O}"/><circle cx="28" cy="24" r="1.600" fill="${O}"/><path d="M21 28q3 2.500 6 0" stroke="${O}" stroke-width="1.600" fill="none" stroke-linecap="round"/>`,
  moon: c => `<path d="M32 5a19 19 0 1 0 11 29A16 16 0 0 1 32 5z" fill="${c}" stroke="${O}" stroke-width="2" stroke-linejoin="round"/><circle cx="17" cy="27" r="1.600" fill="${O}"/><path d="M13 32q3 3 6 0" stroke="${O}" stroke-width="1.600" fill="none" stroke-linecap="round"/><circle cx="14" cy="21" r="2.200" fill="rgba(255,255,255,.4)"/>`,
  lantern: c => `<path d="M24 3v5" stroke="${O}" stroke-width="2.400" stroke-linecap="round"/><path d="M16 12h16c9 5 9 21 0 26H16C7 33 7 17 16 12z" fill="${c}" stroke="${O}" stroke-width="2" stroke-linejoin="round"/><path d="M24 12v26M19 13c-5 7-5 17 0 24M29 13c5 7 5 17 0 24" fill="none" stroke="rgba(120,60,60,.5)" stroke-width="1.400"/><rect x="17" y="8" width="14" height="5" rx="2" fill="#FFD84D" stroke="${O}" stroke-width="1.800"/><rect x="17" y="37" width="14" height="5" rx="2" fill="#FFD84D" stroke="${O}" stroke-width="1.800"/>`,
  cat: c => `<path d="M7 20L9 5l10 7h10l10-7 2 15c3 14-6 24-17 24S4 34 7 20z" fill="${c}" stroke="${O}" stroke-width="2" stroke-linejoin="round"/><ellipse cx="17" cy="26" rx="2.200" ry="3" fill="${O}"/><ellipse cx="31" cy="26" rx="2.200" ry="3" fill="${O}"/><path d="M22 31l2 2 2-2z" fill="#FF8FB8" stroke="${O}" stroke-width="1.200" stroke-linejoin="round"/><path d="M24 33v2q-3 3-5 1M24 35q3 3 5 1" stroke="${O}" stroke-width="1.600" fill="none" stroke-linecap="round"/><ellipse cx="12" cy="32" rx="3" ry="2" fill="#FFB3C1"/><ellipse cx="36" cy="32" rx="3" ry="2" fill="#FFB3C1"/>`,
  gem: c => `<path d="M12 8h24l9 12-21 22L3 20z" fill="${c}" stroke="${O}" stroke-width="2" stroke-linejoin="round"/><path d="M3 20h42M17 8l-5 12 12 22 12-22-5-12M12 20L24 8l12 12" fill="none" stroke="rgba(255,255,255,.65)" stroke-width="1.800" stroke-linejoin="round"/>`,
  snowflake: c => `<g stroke="${c}" stroke-width="3.400" stroke-linecap="round">${[0, 60, 120].map(a => `<path d="M24 5v38M18 10l6 5 6-5M18 38l6-5 6 5" fill="none" transform="rotate(${a} 24 24)"/>`).join('')}</g><circle cx="24" cy="24" r="4" fill="#fff" stroke="${c}" stroke-width="2"/>`,
  cookie: c => `<circle cx="24" cy="24" r="19" fill="${c}" stroke="${O}" stroke-width="2"/><circle cx="16" cy="17" r="3" fill="#6B4030"/><circle cx="30" cy="15" r="2.600" fill="#6B4030"/><circle cx="33" cy="28" r="3" fill="#6B4030"/><circle cx="20" cy="31" r="2.800" fill="#6B4030"/><circle cx="25" cy="23" r="2" fill="#6B4030"/>`,
  bee: c => `<ellipse cx="24" cy="28" rx="14" ry="11" fill="${c}" stroke="${O}" stroke-width="2"/><path d="M19 18v20M27 18v20" stroke="${O}" stroke-width="4"/><ellipse cx="16" cy="14" rx="7" ry="10" fill="rgba(200,235,255,.8)" stroke="${O}" stroke-width="1.800" transform="rotate(-25 16 14)"/><ellipse cx="32" cy="14" rx="7" ry="10" fill="rgba(200,235,255,.8)" stroke="${O}" stroke-width="1.800" transform="rotate(25 32 14)"/><circle cx="12" cy="26" r="1.600" fill="${O}"/>`
};
export function glyph(name, color = '#FF8FB8') { return `<svg class="ic" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">${(gl[name] || gl.star)(color)}</svg>`; }
export const GLYPHS = Object.keys(gl);

export function tileIconName(type) {
  return { start: 'home', coin: 'coin', chest: 'chest', gift: 'gift', mystery: 'mystery', star: 'star', mini: 'cube', tea: 'tea', clover: 'clover', sticker: 'album' }[type] || 'coin';
}
