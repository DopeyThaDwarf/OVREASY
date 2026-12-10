/* Eggward's sprite sheet: a posh little golden idea egg with a glowing lightbulb crack, a burgundy bow tie,
   a monocle on a gold chain, white gloves, shiny shoes and a small tilted bowler hat.
   Painted in an almost-3D style: soft key light from the upper left, a warm rim light on the right, ambient
   occlusion where parts meet, a contact shadow under his shoes, glossy eyes and shaded limbs.
   Built from parts (shell, face, gear, arms, legs, props, extras) as inline SVG, so there are no image files.
   window.OviSprite.sprite(pose, size, dir, wear, opts) returns an <svg> string (the old name stays so saved stats
   and the engine keep working). window.OviSprite.tween(container, previous) eases between two poses. */
(function (root) {
'use strict';
const f2 = (n) => (+n).toFixed(2);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// palette
const SHELL = '#FFD45E', SHELL_HI = '#FFF5CF', SHELL_MID = '#F7BE3E', SHELL_LO = '#D18C1C', SHELL_O = '#7E5010', SPECK = '#B9741F';
const INK = '#22180D', LIMB = '#5A3A12', LIMB_HI = '#8C6232', GLOW = '#FFF6C8', SPARK = '#FFE36A', PINK = '#FF8FA0';
const BURG = '#8E2338', BURG_HI = '#C8455C', BURG_LO = '#5A1222', GOLD = '#E8B83A', GOLD_HI = '#FFF0A8', GOLD_LO = '#9A6A12';
const HAT = '#2B2A33', HAT_HI = '#5A5866', GLOVE = '#FFFFFF', GLOVE_LO = '#D5D9E3', SHOE = '#2A1C12', SHOE_HI = '#7A5A44';
const SH = { l: [23, 86], r: [97, 86] }; const ARM = 22;
const hand = (s, deg, len = ARM) => { const [x, y] = SH[s]; const t = (deg * Math.PI) / 180; return [x - len * Math.sin(t), y + len * Math.cos(t)]; };
const STAR4 = (cx, cy, r) => { const q = r * 0.3; return `M${f2(cx)} ${f2(cy - r)}L${f2(cx + q)} ${f2(cy - q)}L${f2(cx + r)} ${f2(cy)}L${f2(cx + q)} ${f2(cy + q)}L${f2(cx)} ${f2(cy + r)}L${f2(cx - q)} ${f2(cy + q)}L${f2(cx - r)} ${f2(cy)}L${f2(cx - q)} ${f2(cy - q)}Z`; };
const STAR5 = (cx, cy, r) => { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5; const rr = i % 2 ? r * 0.45 : r; d += (i ? 'L' : 'M') + f2(cx + rr * Math.cos(a)) + ' ' + f2(cy + rr * Math.sin(a)); } return d + 'Z'; };
const HEART = (x, y, k = 1) => `<path transform="translate(${x} ${y}) scale(${k})" d="M0 3C0-1 5-2 6 2c1-4 6-3 6 1 0 4-6 7-6 8C6 10 0 7 0 3z"/>`;

// The egg outline, split at the zig-zag crack into a lid (top) and a base, so the lid can pop up when he gets an idea.
const EGG = 'M60 8C86 8 100 52 100 80C100 104 82 118 60 118C38 118 20 104 20 80C20 52 34 8 60 8Z';
const CRACK = 'M28.5 44L36 37.5L43 45L50.5 36L58 45L65.5 36L73 45L80.5 37L91.5 44';
const LID_CLIP = 'M0 -30H120V44L91.5 44L80.5 37L73 45L65.5 36L58 45L50.5 36L43 45L36 37.5L28.5 44L0 44Z';
const BASE_CLIP = 'M0 160H120V44L91.5 44L80.5 37L73 45L65.5 36L58 45L50.5 36L43 45L36 37.5L28.5 44L0 44Z';

// ---------- shared paint (gradients and soft blur), one set per sprite so ids never clash ----------
function defs(u, o) {
  const glowOn = o.dim ? 0.25 : o.bright ? 1 : 0.7;
  return `<defs>
  <radialGradient id="eS${u}" cx=".36" cy=".26" r=".82"><stop offset="0" stop-color="${SHELL_HI}"/><stop offset=".3" stop-color="${SHELL}"/><stop offset=".72" stop-color="${SHELL_MID}"/><stop offset="1" stop-color="${SHELL_LO}"/></radialGradient>
  <radialGradient id="eAO${u}" cx=".5" cy="1" r=".55"><stop offset="0" stop-color="#6B3E08" stop-opacity=".42"/><stop offset="1" stop-color="#6B3E08" stop-opacity="0"/></radialGradient>
  <radialGradient id="eG${u}" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${GLOW}" stop-opacity="${glowOn}"/><stop offset="1" stop-color="${SPARK}" stop-opacity="0"/></radialGradient>
  <radialGradient id="eEye${u}" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#5B402A"/><stop offset=".55" stop-color="#2A1C10"/><stop offset="1" stop-color="#0F0905"/></radialGradient>
  <radialGradient id="eGl${u}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="${GLOVE}"/><stop offset=".7" stop-color="#EEF0F5"/><stop offset="1" stop-color="${GLOVE_LO}"/></radialGradient>
  <radialGradient id="eSh${u}" cx=".35" cy=".25" r=".85"><stop offset="0" stop-color="${SHOE_HI}"/><stop offset=".45" stop-color="${SHOE}"/><stop offset="1" stop-color="#120A05"/></radialGradient>
  <linearGradient id="eGo${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${GOLD_HI}"/><stop offset=".45" stop-color="${GOLD}"/><stop offset="1" stop-color="${GOLD_LO}"/></linearGradient>
  <linearGradient id="eHt${u}" x1="0" y1="0" x2=".9" y2="1"><stop offset="0" stop-color="${HAT_HI}"/><stop offset=".5" stop-color="${HAT}"/><stop offset="1" stop-color="#121117"/></linearGradient>
  <linearGradient id="eBw${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${BURG_HI}"/><stop offset=".55" stop-color="${BURG}"/><stop offset="1" stop-color="${BURG_LO}"/></linearGradient>
  <linearGradient id="eGs${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".5" stop-color="#DDEFFF" stop-opacity=".12"/><stop offset="1" stop-color="#fff" stop-opacity=".3"/></linearGradient>
  <linearGradient id="eW${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#D9DEE8"/></linearGradient>
  <filter id="eB${u}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.6"/></filter>
  <filter id="eB2${u}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>
  <clipPath id="eLC${u}"><path d="${LID_CLIP}"/></clipPath><clipPath id="eBC${u}"><path d="${BASE_CLIP}"/></clipPath><clipPath id="eEC${u}"><path d="${EGG}"/></clipPath>
  </defs>`;
}

// ---------- eyes, brows, mouths ----------
const eye = (u, cx, cy, rx = 5.6, ry = 7) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#eEye${u})"/><ellipse cx="${f2(cx + 1.9)}" cy="${f2(cy - 2.9)}" rx="2.2" ry="2.5" fill="#fff"/><circle cx="${f2(cx - 2)}" cy="${f2(cy + 3)}" r="1" fill="#fff" opacity=".8"/>`;
const EYES = {
  normal: (u) => `<g class="oBlink">${eye(u, 47, 66)}${eye(u, 73, 66)}</g>`,
  look: (u) => `<g class="oBlink">${eye(u, 49.5, 66, 5.2, 6.8)}${eye(u, 75.5, 66, 5.2, 6.8)}</g>`,
  side: (u) => `<g class="oBlink">${eye(u, 44, 66, 5.2, 6.8)}${eye(u, 70, 66, 5.2, 6.8)}</g>`,
  up: (u) => `<g class="oBlink">${eye(u, 48, 63, 5.2, 6.6)}${eye(u, 74, 63, 5.2, 6.6)}</g>`,
  down: (u) => `<g class="oBlink">${eye(u, 47, 69, 5.2, 6)}${eye(u, 73, 69, 5.2, 6)}</g>`,
  happy: () => `<path d="M41.5 68q5.5-7.5 11 0M67.5 68q5.5-7.5 11 0" stroke="${INK}" stroke-width="3.4" fill="none" stroke-linecap="round"/>`,
  closed: () => `<path d="M41.5 66q5.5 4.5 11 0M67.5 66q5.5 4.5 11 0" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  tight: () => `<path d="M41 62l10 4-10 4M79 62l-10 4 10 4" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
  wink: (u) => `${eye(u, 47, 66)}<path d="M67.5 67q5.5 4 11 0" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  wide: (u) => `<circle cx="47" cy="65" r="7.6" fill="url(#eW${u})" stroke="${INK}" stroke-width="1.6"/><circle cx="73" cy="65" r="7.6" fill="url(#eW${u})" stroke="${INK}" stroke-width="1.6"/><circle cx="47.6" cy="66" r="3.3" fill="${INK}"/><circle cx="73.6" cy="66" r="3.3" fill="${INK}"/><circle cx="48.6" cy="64.6" r="1.1" fill="#fff"/><circle cx="74.6" cy="64.6" r="1.1" fill="#fff"/>`,
  sad: (u) => `${eye(u, 47, 68, 4.8, 5.6)}${eye(u, 73, 68, 4.8, 5.6)}`,
  cry: (u) => `${eye(u, 47, 68, 4.8, 5.6)}${eye(u, 73, 68, 4.8, 5.6)}<path class="oTear" d="M42 74c2 4 3 6 3 7.4a2.6 2.6 0 0 1-5.2 0c0-1.4 1-3.4 2.2-7.4z" fill="#7EC8FF"/><path class="oTear oTear2" d="M79 74c2 4 3 6 3 7.4a2.6 2.6 0 0 1-5.2 0c0-1.4 1-3.4 2.2-7.4z" fill="#7EC8FF"/>`,
  smug: (u) => `<g>${eye(u, 47, 67, 5.4, 6)}${eye(u, 73, 67, 5.4, 6)}<path d="M40.5 63.4h13M66.5 63.4h13" stroke="${SHELL_MID}" stroke-width="6" stroke-linecap="round"/><path d="M41 65.2h12M67 65.2h12" stroke="${INK}" stroke-width="2" stroke-linecap="round"/></g>`,
  bored: (u) => `<g>${eye(u, 47, 68, 5.2, 5)}${eye(u, 73, 68, 5.2, 5)}<path d="M40.5 65h13M66.5 65h13" stroke="${SHELL_MID}" stroke-width="5.4" stroke-linecap="round"/><path d="M41 67h12M67 67h12" stroke="${INK}" stroke-width="2" stroke-linecap="round"/></g>`,
  angry: (u) => `${eye(u, 47, 67, 5, 5.8)}${eye(u, 73, 67, 5, 5.8)}`,
  focus: (u) => `<g>${eye(u, 48, 66, 5.6, 4.4)}${eye(u, 74, 66, 5.6, 4.4)}</g>`,
  dizzy: () => `<g fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round" class="oSpin"><path d="M47 66m-1 0a1 1 0 1 1 2 0a3 3 0 1 1 -5 -1a5.5 5.5 0 1 1 9 3"/><path d="M73 66m-1 0a1 1 0 1 1 2 0a3 3 0 1 1 -5 -1a5.5 5.5 0 1 1 9 3"/></g>`,
  stars: () => `<path d="${STAR5(47, 66, 7.8)}" fill="${INK}"/><path d="${STAR5(73, 66, 7.8)}" fill="${INK}"/><circle cx="49" cy="63" r="1.2" fill="#fff"/><circle cx="75" cy="63" r="1.2" fill="#fff"/>`,
  heart: () => `<g fill="#E8395E" class="oHeartEyes">${HEART(40.5, 60, 1.08)}${HEART(66.5, 60, 1.08)}</g><circle cx="44" cy="62.5" r="1.2" fill="#fff"/><circle cx="70" cy="62.5" r="1.2" fill="#fff"/>`,
  bulbs: () => `<g><circle cx="47" cy="65" r="7" fill="${SPARK}" stroke="${INK}" stroke-width="1.6"/><circle cx="73" cy="65" r="7" fill="${SPARK}" stroke="${INK}" stroke-width="1.6"/><circle cx="47.5" cy="66" r="3" fill="${INK}"/><circle cx="73.5" cy="66" r="3" fill="${INK}"/><circle cx="45" cy="62.6" r="1.6" fill="#fff"/><circle cx="71" cy="62.6" r="1.6" fill="#fff"/></g>`,
};
const BROWS = {
  calm: 'M41 56q6-3.4 12-.6M67 55.4q6-2.8 12 .6',
  up: 'M41 52q6-4.4 12-1.4M67 50.6q6-3 12 1.4',
  worried: 'M41 55.4q6-4.6 12-6M67 49.4q6 1.4 12 6',
  angry: 'M41 54.4l12 4.4M79 54.4l-12 4.4',
  one: 'M41 56q6-3.4 12-.6M67 50.4q6-3.4 12 1',
  soft: 'M42 57q5.4-2 10.6 0M68 57q5.4-2 10.6 0',
};
const MOUTH = {
  smile: `<path d="M51 80q9 7 18 0" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`,
  tiny: `<path d="M55 81q5 3.4 10 0" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>`,
  open: `<path d="M50.5 78Q60 90.5 69.5 78Z" fill="${INK}"/><path d="M55 85q5 2.6 10 0" fill="#FF7F8F"/>`,
  laugh: `<path d="M48.5 77Q60 94 71.5 77Z" fill="${INK}"/><path d="M53.5 86.5q6.5 4 13 0" fill="#FF7F8F"/><path d="M50.5 78h19" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`,
  shout: `<ellipse cx="60" cy="83" rx="8" ry="6.6" fill="${INK}"/><ellipse cx="60" cy="86.6" rx="4.6" ry="2.4" fill="#FF7F8F"/>`,
  yawn: `<ellipse cx="60" cy="84" rx="5.4" ry="7.4" fill="${INK}"/><ellipse cx="60" cy="88" rx="3.4" ry="2.4" fill="#FF7F8F"/>`,
  o: `<ellipse cx="60" cy="82" rx="3.8" ry="4.4" fill="none" stroke="${INK}" stroke-width="2.8"/>`,
  whistle: `<ellipse cx="63" cy="82" rx="2.4" ry="2.8" fill="none" stroke="${INK}" stroke-width="2.4"/>`,
  flat: `<path d="M53 82h14" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`,
  frown: `<path d="M51 85q9-6 18 0" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`,
  pout: `<path d="M55 84q5-4 10 0" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><path d="M56.5 85.4q3.5 2 7 0" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round" opacity=".6"/>`,
  smirk: `<path d="M52 81q8 4 16-2.6" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`,
  teeth: `<rect x="50" y="77.5" width="20" height="8" rx="3.6" fill="#fff" stroke="${INK}" stroke-width="2.4"/><path d="M55 77.5v8M60 77.5v8M65 77.5v8" stroke="${INK}" stroke-width="1.2"/>`,
  wavy: `<path d="M49.5 82q2.6-2.6 5.2 0t5.2 0 5.2 0 5.2 0" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>`,
  talk: `<ellipse class="oTalk" cx="60" cy="81.5" rx="6.4" ry="3.8" fill="${INK}"/>`,
  grin: `<path d="M49 78q11 10 22 0Z" fill="${INK}"/><path d="M51.5 79h17" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>`,
  tongue: `<path d="M51 79q9 7 18 0" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><path d="M60 82.6q0 6 3.6 6t3.4-6z" fill="#FF7F8F" stroke="${INK}" stroke-width="1.4"/>`,
};

// ---------- the gentleman's gear ----------
// Bowler hat sits on the lid, tilted; it rides up with the lid and pops a little higher when the spark flares.
function bowler(u, o = {}) {
  const feather = o.feather ? `<path d="M74 2q12-14 18-12q-4 10-16 14z" fill="#3D8B7A" stroke="#1F5A4D" stroke-width=".8"/><path d="M76 3q8-8 14-11" stroke="#BFE8DD" stroke-width=".8" fill="none"/>` : '';
  const goggles = o.goggles ? `<g><path d="M41 9q19-6 38 0" fill="none" stroke="#6B4A2A" stroke-width="2.6"/><circle cx="51" cy="6" r="5.4" fill="#9FD8FF" fill-opacity=".6" stroke="url(#eGo${u})" stroke-width="2.2"/><circle cx="69" cy="6" r="5.4" fill="#9FD8FF" fill-opacity=".6" stroke="url(#eGo${u})" stroke-width="2.2"/><circle cx="49.5" cy="4.4" r="1.4" fill="#fff" opacity=".8"/><circle cx="67.5" cy="4.4" r="1.4" fill="#fff" opacity=".8"/></g>` : '';
  const fill = o.golden ? `url(#eGo${u})` : `url(#eHt${u})`;
  const band = o.golden ? BURG : BURG;
  return `<g class="oBowler" transform="rotate(-9 60 12)">
    <ellipse cx="60" cy="14" rx="24" ry="5.6" fill="#000" opacity=".25" filter="url(#eB${u})"/>
    <path d="M37 12.6q23 7.4 46 0q2.4 3.2-1.4 4.6q-21.6 5.6-43.2 0q-3.8-1.4-1.4-4.6z" fill="${fill}" stroke="#0B0A0E" stroke-width="1"/>
    <path d="M44 12.4c0-12 6-19 16-19s16 7 16 19q-16 4.2-32 0z" fill="${fill}" stroke="#0B0A0E" stroke-width="1"/>
    <path d="M44.4 9.4q15.6 4 31.2 0l.2 3q-15.8 4.2-31.6 0z" fill="${band}"/>
    <path d="M49 -1q3-6 9-6.6" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".35"/>
    ${feather}${goggles}</g>`;
}
function bowtie(u, o = {}) {
  const dots = o.dots ? `<g fill="${GOLD_HI}" opacity=".9"><circle cx="51" cy="97" r="1"/><circle cx="53" cy="102" r="1"/><circle cx="68" cy="97" r="1"/><circle cx="67" cy="102.4" r="1"/></g>` : '';
  return `<g class="oBowtie"><ellipse cx="60" cy="104.4" rx="15" ry="3" fill="#5A2A00" opacity=".22" filter="url(#eB${u})"/>
    <path d="M60 99.6L47 93.4q-3 6.2 0 12.4z" fill="url(#eBw${u})" stroke="${BURG_LO}" stroke-width="1" stroke-linejoin="round"/>
    <path d="M60 99.6L73 93.4q3 6.2 0 12.4z" fill="url(#eBw${u})" stroke="${BURG_LO}" stroke-width="1" stroke-linejoin="round"/>
    <path d="M49 95.6l6 3M65 98.6l6-3" stroke="${BURG_HI}" stroke-width="1" opacity=".7"/>
    <rect x="56.6" y="96.2" width="6.8" height="7" rx="2.2" fill="url(#eBw${u})" stroke="${BURG_LO}" stroke-width="1"/>${dots}</g>`;
}
// Monocle over his right eye (viewer's right) on a thin gold chain that clips to the bow tie.
function monocle(u, state = 'on') {
  if (state === 'none') return '';
  if (state === 'hang') return `<g class="oMono oMonoHang"><path d="M66 100q8 8 14 14" fill="none" stroke="url(#eGo${u})" stroke-width="1.1"/><circle cx="81" cy="117" r="5.6" fill="url(#eGs${u})" stroke="url(#eGo${u})" stroke-width="1.8"/></g>`;
  if (state === 'pop') return `<g class="oMono oMonoPop"><path d="M66 100q20 2 26-22" fill="none" stroke="url(#eGo${u})" stroke-width="1.1"/><circle cx="92" cy="72" r="8" fill="url(#eGs${u})" stroke="url(#eGo${u})" stroke-width="2.2"/><path d="M87.6 68.4q3-2.6 6.4-1.6" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round"/></g>`;
  return `<g class="oMono"><path d="M81.4 72.6q4 14-15.4 27" fill="none" stroke="url(#eGo${u})" stroke-width="1.1"/>
    <circle cx="73" cy="66" r="9.6" fill="url(#eGs${u})" stroke="url(#eGo${u})" stroke-width="2.3"/>
    <path d="M67.4 61.6q3.6-3.4 8-2.6" stroke="#fff" stroke-width="1.5" fill="none" stroke-linecap="round" opacity=".9"/>
    <circle cx="81.6" cy="72.4" r="1.3" fill="url(#eGo${u})"/></g>`;
}
const HATS = {
  santa: `<g class="oHat"><path d="M34 22Q60 -14 88 20Q72 12 60 14Q44 14 34 22Z" fill="#D93A3A"/><path d="M84 18q14-6 18 6" fill="none" stroke="#D93A3A" stroke-width="7" stroke-linecap="round"/><circle cx="103" cy="25" r="5.4" fill="#fff"/><path d="M30 24q30-10 60-2" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none"/></g>`,
  party: `<g class="oHat"><path d="M48 20L62 -12L74 20Z" fill="#7C5CFF" stroke="#4E35C7" stroke-width="1.4" stroke-linejoin="round"/><circle cx="62" cy="-13" r="4" fill="${SPARK}"/><path d="M52 14l18-4M55 6l13-3" stroke="${SPARK}" stroke-width="2.4" stroke-linecap="round"/></g>`,
  nightcap: `<g class="oHat"><path d="M36 22Q52 -8 92 4Q100 10 98 18Q80 10 60 14Q46 16 36 22Z" fill="#5A6BC9"/><circle cx="99" cy="20" r="4.6" fill="#fff"/><path d="M34 23q28-11 58-4" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none"/><g fill="#FFE36A"><circle cx="56" cy="6" r="1.2"/><circle cx="70" cy="4" r="1"/><circle cx="80" cy="9" r="1.1"/></g></g>`,
  helmet: `<g class="oHat"><path d="M30 30q2-28 30-28t30 28q-30 6-60 0z" fill="#5E6B3A" stroke="#38401F" stroke-width="1.4"/><path d="M26 30q34 8 68 0" stroke="#38401F" stroke-width="4" stroke-linecap="round" fill="none"/><path d="M42 12q8-8 18-8" stroke="#8C9A5E" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="${STAR5(60, 18, 5)}" fill="${SPARK}"/></g>`,
  chef: `<g class="oHat"><rect x="42" y="12" width="36" height="12" rx="2" fill="#fff" stroke="#C9CFD8"/><circle cx="48" cy="6" r="9" fill="#fff" stroke="#C9CFD8"/><circle cx="60" cy="1" r="10" fill="#fff" stroke="#C9CFD8"/><circle cx="72" cy="6" r="9" fill="#fff" stroke="#C9CFD8"/></g>`,
};
// Things he wears for a pose (they swap out the bowler, monocle or both).
function wearItem(u, w) {
  switch (w) {
    case 'phones': return `<g class="oWear"><path d="M25 62q0-46 35-46t35 46" fill="none" stroke="#33313C" stroke-width="4.4"/><rect x="17" y="58" width="12" height="20" rx="5" fill="url(#eHt${u})"/><rect x="91" y="58" width="12" height="20" rx="5" fill="url(#eHt${u})"/><rect x="19" y="61" width="4" height="14" rx="2" fill="${BURG}"/><rect x="97" y="61" width="4" height="14" rx="2" fill="${BURG}"/></g>`;
    case 'vr': return `<g class="oWear"><path d="M24 64q36-6 72 0" stroke="#2E2D36" stroke-width="5" fill="none"/><rect x="35" y="55" width="50" height="22" rx="9" fill="url(#eHt${u})" stroke="#0B0A0E"/><rect x="39" y="59" width="42" height="9" rx="4" fill="#5FD3FF" opacity=".55"/><circle cx="48" cy="66" r="2" fill="#B8F0FF"/><circle cx="72" cy="66" r="2" fill="#B8F0FF"/></g>`;
    case 'shades': return `<g class="oWear"><path d="M37 62h46" stroke="#111" stroke-width="2.4"/><path d="M38 61h18q0 11-9 11t-9-11zM64 61h18q0 11-9 11t-9-11z" fill="#141218"/><path d="M41 63.4l5 0M67 63.4l5 0" stroke="#fff" stroke-width="1.6" opacity=".6" stroke-linecap="round"/></g>`;
    case 'bandana': return `<g class="oWear oBandana"><path d="M33 93q27 11 54 0l-1.6 7q-25 9-50.8 0z" fill="#2E9E4F" stroke="#17602E" stroke-width="1.2"/><path d="M45 98L60 117L75 98z" fill="#2E9E4F" stroke="#17602E" stroke-width="1.2" stroke-linejoin="round"/><g fill="none" stroke="#E6F4EA" stroke-width="1" stroke-linecap="round" opacity=".85"><path d="M52 102q3-3 5 0t4 0"/><path d="M58 108q2-2 4 0"/><circle cx="66" cy="103" r="1.4"/><circle cx="44" cy="96" r="1.1"/><circle cx="76" cy="96" r="1.1"/></g><path d="M86 94l7-3 1 6z" fill="#2E9E4F" stroke="#17602E"/><path d="M87 95l5 7 4-3z" fill="#26883F" stroke="#17602E"/></g>`;
    case 'scarf': return `<g class="oWear"><path d="M30 94q30 12 60 0l2 8q-32 12-64 0z" fill="#2E7D6B" stroke="#1C4A3F"/><path d="M76 99l8 18 6-3-6-17z" fill="#2E7D6B" stroke="#1C4A3F"/><path d="M34 98l52 0" stroke="#F2E6C9" stroke-width="1.6" stroke-dasharray="3 4"/></g>`;
    default: return '';
  }
}

// ---------- shell ----------
function shell(u, o, gear) {
  const speckles = [[34, 92, 2.4], [86, 70, 2], [79, 108, 2.6], [40, 106, 1.8], [30, 64, 1.6], [70, 22, 1.8], [50, 18, 1.4], [88, 92, 1.4]]
    .map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${f2(r * 0.75)}" fill="${SPECK}" opacity=".45"/><ellipse cx="${f2(x - r * 0.25)}" cy="${f2(y - r * 0.25)}" rx="${f2(r * 0.4)}" ry="${f2(r * 0.3)}" fill="${SHELL_HI}" opacity=".35"/>`).join('');
  const body = `<path d="${EGG}" fill="url(#eS${u})"/>
    <g clip-path="url(#eEC${u})">
      <ellipse cx="60" cy="122" rx="46" ry="26" fill="url(#eAO${u})"/>
      <path d="M93 46C101 66 101 96 82 114" fill="none" stroke="#FFF3D6" stroke-width="3" opacity=".7" filter="url(#eB${u})"/>
      <path d="M25 88C27 100 33 108 42 113" fill="none" stroke="#FFE7A0" stroke-width="2.4" opacity=".55" filter="url(#eB${u})"/>
      ${speckles}
    </g>
    <ellipse cx="42" cy="27" rx="8" ry="12" transform="rotate(28 42 27)" fill="#fff" opacity=".55" filter="url(#eB${u})"/>
    <ellipse cx="39.6" cy="22.6" rx="2.6" ry="4" transform="rotate(28 39.6 22.6)" fill="#fff" opacity=".9"/>
    <path d="${EGG}" fill="none" stroke="${SHELL_O}" stroke-width="1.7"/>`;
  const lidLift = o.lid ? ' oLidOpen' : '';
  const headwear = o.hat ? (HATS[o.hat] || '') : (gear.hatOff ? '' : bowler(u, gear));
  return `<ellipse class="oInnerGlow" cx="60" cy="41" rx="${o.bright ? 42 : 30}" ry="${o.bright ? 17 : 10}" fill="url(#eG${u})"/>
    <g clip-path="url(#eBC${u})">${body}</g>
    ${o.lid ? `<g class="oSparkPop"><circle cx="60" cy="32" r="14" fill="${GLOW}" opacity=".5" filter="url(#eB2${u})"/><path d="${STAR4(60, 30, 13)}" fill="${GLOW}" stroke="${SPARK}" stroke-width="2"/><circle cx="60" cy="30" r="4" fill="#fff"/></g>` : ''}
    <g class="oLid${lidLift}"><g clip-path="url(#eLC${u})">${body}</g>
      <path d="${CRACK}" fill="none" stroke="${SHELL_O}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>
      <g class="oHatWrap${o.lid ? ' oHatPop' : ''}">${headwear}</g></g>
    <path class="oCrackLight" d="${CRACK}" fill="none" stroke="${GLOW}" stroke-width="1.3" stroke-linejoin="round" opacity="${o.dim ? 0.25 : 0.95}"/>
    <path d="${CRACK}" fill="none" stroke="${SPARK}" stroke-width="4" stroke-linejoin="round" opacity="${o.dim ? 0.05 : o.bright ? 0.55 : 0.22}" filter="url(#eB${u})"/>
    ${o.cracks ? `<path class="oHairline" d="M70 52l6 9-4 7 6 8M44 96l-7 6 3 6" fill="none" stroke="${SHELL_O}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>` : ''}
    ${o.sticker ? `<g class="oSticker"><rect x="63" y="52" width="20" height="9" rx="4.5" transform="rotate(-24 73 56)" fill="#F7D9B5" stroke="#D9B48A" stroke-width="1"/><circle cx="70" cy="58" r=".9" fill="#D9B48A"/><circle cx="74" cy="55.8" r=".9" fill="#D9B48A"/><circle cx="78" cy="53.6" r=".9" fill="#D9B48A"/></g>` : ''}`;
}
function face(u, p, gear) {
  const eyes = (EYES[p.eyes] || EYES.normal)(u);
  const brow = BROWS[p.brow || (p.eyes === 'sad' || p.eyes === 'cry' ? 'worried' : p.eyes === 'angry' ? 'angry' : p.eyes === 'wide' ? 'up' : 'calm')];
  const blush = p.blush ? 0.85 : 0.45;
  const mono = p.wear === 'vr' || p.wear === 'shades' ? 'none' : (p.mono || 'on');
  return `<g class="oFace"><ellipse cx="37" cy="78" rx="5.6" ry="3.4" fill="${PINK}" opacity="${blush}" filter="url(#eB${u})"/><ellipse cx="83" cy="78" rx="5.6" ry="3.4" fill="${PINK}" opacity="${blush}" filter="url(#eB${u})"/>
    ${p.wear === 'vr' ? '' : `<path class="oBrows" d="${brow}" stroke="${LIMB}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`}
    <g class="oLookAt"><g class="oEyes">${p.wear === 'vr' ? '' : eyes}</g></g>${MOUTH[p.mouth] || MOUTH.smile}
    ${bowtie(u, gear)}${gear.monoOff ? '' : monocle(u, mono)}${p.wear ? wearItem(u, p.wear) : ''}</g>`;
}

// ---------- limbs ----------
const shoe = (u, x, y) => `<ellipse cx="${x}" cy="${y}" rx="8.8" ry="4.6" fill="url(#eSh${u})" stroke="#0B0603" stroke-width="1"/><ellipse cx="${x - 2.6}" cy="${y - 1.8}" rx="3" ry="1.2" fill="#fff" opacity=".4"/><path d="M${x - 5} ${y - 3.4}q5 -2.4 10 0" stroke="#F4EFE2" stroke-width="2" fill="none" opacity=".9"/>`;
const tube = (x1, y1, x2, y2, w) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#3E270A" stroke-width="${w + 1.4}" stroke-linecap="round"/><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${LIMB}" stroke-width="${w}" stroke-linecap="round"/><line x1="${x1 - 1.2}" y1="${y1}" x2="${x2 - 1.2}" y2="${y2}" stroke="${LIMB_HI}" stroke-width="${f2(w * 0.32)}" stroke-linecap="round" opacity=".8"/>`;
const legs = (u, mode = 'stand') => {
  if (mode === 'none') return '';
  if (mode === 'sit') return `<g class="oLegsSit"><ellipse cx="60" cy="130" rx="32" ry="4.6" fill="#000" opacity=".22" filter="url(#eB${u})"/><path d="M48 116 37 124M72 116 83 124" stroke="#3E270A" stroke-width="8" stroke-linecap="round"/><path d="M48 116 37 124M72 116 83 124" stroke="${LIMB}" stroke-width="6.6" stroke-linecap="round"/>${shoe(u, 34, 126)}${shoe(u, 86, 126)}</g>`;
  if (mode === 'tuck') return `<g>${tube(50, 114, 46, 121, 6.6)}${tube(70, 114, 74, 121, 6.6)}${shoe(u, 44, 124)}${shoe(u, 76, 124)}</g>`;
  const xs = mode === 'walk' ? [55, 65] : mode === 'wide' ? [44, 76] : [49, 71];
  const shadow = `<ellipse class="oGround" cx="60" cy="137.6" rx="${mode === 'wide' ? 34 : 28}" ry="4.2" fill="#000" opacity=".25" filter="url(#eB${u})"/>`;
  return shadow + ['l', 'r'].map((sd, i) => { const x = xs[i];
    return `<g class="oLeg oLeg-${sd}" style="transform-origin:${x}px 114px">${tube(x, 114, x, 130, 6.6)}${shoe(u, x, 133)}</g>`; }).join('');
};
const glove = (u, x, y) => `<circle cx="${f2(x)}" cy="${f2(y)}" r="5.2" fill="url(#eGl${u})" stroke="#8D93A3" stroke-width="1.1"/><path d="M${f2(x - 2.6)} ${f2(y - 1)}q2.6 -2 5.2 0" stroke="#AEB3C1" stroke-width=".8" fill="none"/>`;
const arm = (u, s, deg, len = ARM) => { const [x, y] = SH[s]; return `<g class="oArm oArm-${s}" style="--a:${deg}deg;transform-origin:${x}px ${y}px">${tube(x, y, x, y + len, 5.2)}${glove(u, x, y + len)}</g>`; };

// ---------- props (drawn at a hand; h = [x, y]) ----------
const P = {
  pencil: ([x, y]) => `<g class="oPencil" style="transform-origin:${f2(x)}px ${f2(y)}px"><path d="M${f2(x - 3)} ${f2(y + 3)}l18 -22 4 3 -18 22z" fill="#FFB347" stroke="${SHELL_O}" stroke-width="1"/><path d="M${f2(x + 15)} ${f2(y - 19)}l4 3 2 -7z" fill="#F4E1C1"/></g>`,
  quill: ([x, y]) => `<g class="oPencil" style="transform-origin:${f2(x)}px ${f2(y)}px"><path d="M${f2(x)} ${f2(y)}q10 -22 26 -30q-6 18 -24 31z" fill="#F4F1EA" stroke="#B9B2A3" stroke-width=".9"/><path d="M${f2(x)} ${f2(y)}q12 -16 24 -28" stroke="#B9B2A3" stroke-width=".8" fill="none"/><path d="M${f2(x - 2)} ${f2(y + 4)}l2 -4" stroke="${INK}" stroke-width="1.6"/></g>`,
  pad: () => `<g class="oPad"><rect x="33" y="92" width="26" height="20" rx="2" fill="#fff" stroke="#C9CFD2" stroke-width="1.2" transform="rotate(-8 46 102)"/><path d="M37 98h16M37 103h12M37 108h14" stroke="#9AA6B2" stroke-width="1.4" transform="rotate(-8 46 102)"/></g>`,
  bulb: ([x, y]) => `<g class="oBulb"><circle class="oBulbGlow" cx="${f2(x)}" cy="${f2(y - 20)}" r="16" fill="${GLOW}" opacity=".45" filter="url(#eB2U)"/><path d="M${f2(x)} ${f2(y - 30)}c8 0 12 6 12 11 0 5-4 7-5 11h-14c-1-4-5-6-5-11 0-5 4-11 12-11z" fill="${SPARK}" stroke="${SHELL_O}" stroke-width="1.4"/><rect x="${f2(x - 6)}" y="${f2(y - 7)}" width="12" height="5" rx="1.6" fill="#C9CFD2" stroke="${SHELL_O}" stroke-width="1"/><path d="M${f2(x - 4)} ${f2(y - 24)}q2 -3 5 -3" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round"/></g>`,
  teacup: ([x, y]) => `<g class="oTea"><ellipse cx="${f2(x)}" cy="${f2(y - 1)}" rx="10" ry="2.6" fill="#fff" stroke="#C9CFD8"/><path d="M${f2(x - 7)} ${f2(y - 12)}h14q0 10 -7 10t-7 -10z" fill="url(#eW${'U'})" stroke="#B9C0CC"/><path d="M${f2(x - 7)} ${f2(y - 9.6)}h14" stroke="${BURG}" stroke-width="1.6"/><path d="M${f2(x + 7)} ${f2(y - 10)}a3.4 3.4 0 0 1 0 6" fill="none" stroke="#B9C0CC" stroke-width="1.8"/><ellipse cx="${f2(x)}" cy="${f2(y - 12)}" rx="7" ry="1.4" fill="#9A5B2A"/><path class="oSteam" d="M${f2(x - 3)} ${f2(y - 16)}q-2 -3 0 -6M${f2(x + 2)} ${f2(y - 16)}q-2 -3 0 -6" stroke="#C3CBD6" stroke-width="1.4" fill="none" stroke-linecap="round"/></g>`,
  cane: ([x, y]) => `<g class="oCane" style="transform-origin:${f2(x)}px ${f2(y)}px"><path d="M${f2(x)} ${f2(y - 8)}V${f2(y + 34)}" stroke="#2B1A10" stroke-width="3.4" stroke-linecap="round"/><path d="M${f2(x)} ${f2(y - 8)}V${f2(y + 34)}" stroke="#6E4A32" stroke-width="1.2" stroke-linecap="round"/><circle cx="${f2(x)}" cy="${f2(y - 9)}" r="3.6" fill="url(#eGoU)"/></g>`,
  watch: ([x, y]) => `<g class="oWatch"><path d="M60 100q-6 6 ${f2(x - 60)} ${f2(y - 104)}" stroke="url(#eGoU)" stroke-width="1" fill="none"/><circle cx="${f2(x)}" cy="${f2(y - 6)}" r="7.4" fill="url(#eGoU)" stroke="${GOLD_LO}"/><circle cx="${f2(x)}" cy="${f2(y - 6)}" r="5.4" fill="#FFFDF4"/><path d="M${f2(x)} ${f2(y - 6)}v-4M${f2(x)} ${f2(y - 6)}l3 1.4" stroke="${INK}" stroke-width="1" stroke-linecap="round"/></g>`,
  newspaper: () => `<g class="oPaper"><path d="M28 84h64v32H28z" fill="#F2EEE3" stroke="#B5AE9C"/><path d="M60 84v32" stroke="#CFC8B5"/><path d="M32 89h24M32 93h20M32 97h22M32 101h18M64 89h24M64 93h16M64 97h22M64 101h20M32 106h22M64 106h18" stroke="#8F8A7D" stroke-width="1.4"/><rect x="33" y="109" width="12" height="5" fill="#C9C2AE"/></g>`,
  clipboard: ([x, y]) => `<g class="oClip"><rect x="${f2(x - 12)}" y="${f2(y - 26)}" width="22" height="28" rx="2.6" fill="#B07A44" stroke="#6E4A28"/><rect x="${f2(x - 9.6)}" y="${f2(y - 22)}" width="17" height="21" fill="#fff"/><rect x="${f2(x - 5)}" y="${f2(y - 28)}" width="8" height="4" rx="1" fill="#C9CFD8"/><path d="M${f2(x - 7)} ${f2(y - 17)}l2 2 3-4M${f2(x - 7)} ${f2(y - 10)}l2 2 3-4" stroke="#2EA36B" stroke-width="1.6" fill="none"/><path d="M${f2(x - 1)} ${f2(y - 16)}h6M${f2(x - 1)} ${f2(y - 9)}h6" stroke="#9AA6B2" stroke-width="1.4"/></g>`,
  stamp: ([x, y]) => `<g class="oStamp"><rect x="${f2(x - 3)}" y="${f2(y - 14)}" width="6" height="10" rx="2" fill="#8C5A32"/><ellipse cx="${f2(x)}" cy="${f2(y - 15)}" rx="5" ry="3.4" fill="#A86E3E"/><rect x="${f2(x - 8)}" y="${f2(y - 4)}" width="16" height="5" rx="1.4" fill="#C8455C"/></g>`,
  magnifier: ([x, y]) => `<g class="oMag"><path d="M${f2(x)} ${f2(y)}l8 -10" stroke="#5A3A12" stroke-width="3.6" stroke-linecap="round"/><circle cx="${f2(x + 13)}" cy="${f2(y - 16)}" r="9" fill="url(#eGsU)" stroke="url(#eGoU)" stroke-width="2.8"/><path d="M${f2(x + 8)} ${f2(y - 20)}q3 -3 7 -2" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round"/></g>`,
  card: ([x, y]) => `<g class="oCard" style="transform-origin:${f2(x + 6)}px ${f2(y - 12)}px"><rect x="${f2(x - 8)}" y="${f2(y - 26)}" width="30" height="21" rx="3" fill="#fff" stroke="${SHELL_LO}" stroke-width="1.4"/><path d="M${f2(x - 4)} ${f2(y - 20)}h18M${f2(x - 4)} ${f2(y - 15)}h12" stroke="#9AA6B2" stroke-width="1.6"/><rect x="${f2(x - 8)}" y="${f2(y - 26)}" width="4" height="21" fill="${SHELL_LO}"/></g>`,
  cards: ([x, y]) => `<g class="oCards">${[-20, 0, 20].map((r, i) => `<rect x="${f2(x - 7)}" y="${f2(y - 24)}" width="14" height="20" rx="2" transform="rotate(${r} ${f2(x)} ${f2(y - 4)})" fill="#fff" stroke="${['#2EC4B6', SHELL_LO, '#7C5CFF'][i]}" stroke-width="1.6"/>`).join('')}</g>`,
  pin: ([x, y]) => `<g class="oPin"><circle cx="${f2(x + 2)}" cy="${f2(y - 8)}" r="4.6" fill="#E8395E" stroke="#8E1B33"/><path d="M${f2(x + 2)} ${f2(y - 3.4)}v6" stroke="#9AA6B2" stroke-width="1.6"/><circle cx="${f2(x + 1)}" cy="${f2(y - 9.4)}" r="1.4" fill="#fff" opacity=".7"/></g>`,
  broom: ([x, y]) => `<g class="oBroom" style="transform-origin:${f2(x)}px ${f2(y)}px"><path d="M${f2(x)} ${f2(y - 14)}L${f2(x - 8)} ${f2(y + 30)}" stroke="#8C5A32" stroke-width="3" stroke-linecap="round"/><path d="M${f2(x - 16)} ${f2(y + 30)}h18l-2 12h-14z" fill="#E9C46A" stroke="#B5892F"/><path d="M${f2(x - 13)} ${f2(y + 32)}v9M${f2(x - 9)} ${f2(y + 32)}v9M${f2(x - 5)} ${f2(y + 32)}v9" stroke="#B5892F"/></g>`,
  pointer: ([x, y]) => `<path class="oPointer" d="M${f2(x)} ${f2(y)}L${f2(x + 18)} ${f2(y - 22)}" stroke="#6E4A32" stroke-width="2.4" stroke-linecap="round"/><circle cx="${f2(x + 18)}" cy="${f2(y - 22)}" r="2" fill="#E8395E"/>`,
  megaphone: ([x, y]) => `<g class="oMega"><path d="M${f2(x - 2)} ${f2(y - 6)}l20 -10v22l-20 -6z" fill="#E8395E" stroke="#8E1B33"/><rect x="${f2(x - 6)}" y="${f2(y - 7)}" width="6" height="7" rx="1" fill="#fff" stroke="#8E1B33"/><path d="M${f2(x + 22)} ${f2(y - 14)}l5 -3M${f2(x + 23)} ${f2(y - 5)}h6M${f2(x + 22)} ${f2(y + 4)}l5 3" stroke="${SPARK}" stroke-width="2" stroke-linecap="round"/></g>`,
  trophy: ([x, y]) => `<g class="oTrophy"><path d="M${f2(x - 9)} ${f2(y - 24)}h18q0 14 -9 14t-9 -14z" fill="url(#eGoU)" stroke="${GOLD_LO}"/><path d="M${f2(x - 9)} ${f2(y - 21)}q-6 0 -5 5t7 3M${f2(x + 9)} ${f2(y - 21)}q6 0 5 5t-7 3" fill="none" stroke="${GOLD_LO}" stroke-width="1.6"/><rect x="${f2(x - 2)}" y="${f2(y - 10)}" width="4" height="5" fill="${GOLD_LO}"/><rect x="${f2(x - 7)}" y="${f2(y - 5)}" width="14" height="4" rx="1" fill="#6E4A32"/><path d="${STAR5(x, y - 18, 3.4)}" fill="#fff" opacity=".8"/></g>`,
  gavel: ([x, y]) => `<g class="oGavel" style="transform-origin:${f2(x)}px ${f2(y)}px"><path d="M${f2(x)} ${f2(y)}l10 -14" stroke="#6E4A32" stroke-width="3" stroke-linecap="round"/><rect x="${f2(x + 2)}" y="${f2(y - 24)}" width="18" height="9" rx="2.4" transform="rotate(-54 ${f2(x + 11)} ${f2(y - 19.5)})" fill="#8C5A32" stroke="#4E2E18"/></g>`,
  scales: () => { const pan = ([x, y]) => `<path d="M${f2(x)} ${f2(y)}l-8 14M${f2(x)} ${f2(y)}l8 14" stroke="${GOLD_LO}" stroke-width="1"/><path d="M${f2(x - 10)} ${f2(y + 14)}h20q-2 5-10 5t-10-5z" fill="url(#eGoU)" stroke="${GOLD_LO}" stroke-width=".8"/>`;
    return `<g class="oScales">${pan(hand('l', 100))}${pan(hand('r', -100))}<path d="${STAR4(hand('l', 100)[0], hand('l', 100)[1] + 10, 3.4)}" fill="${SPARK}"/><circle cx="${f2(hand('r', -100)[0])}" cy="${f2(hand('r', -100)[1] + 11)}" r="3" fill="#7C5CFF"/></g>`; },
  dice: ([x, y]) => `<g class="oDice"><rect x="${f2(x - 7)}" y="${f2(y - 16)}" width="14" height="14" rx="3" transform="rotate(14 ${f2(x)} ${f2(y - 9)})" fill="#fff" stroke="#7C5CFF" stroke-width="1.6"/><g fill="#7C5CFF"><circle cx="${f2(x - 3)}" cy="${f2(y - 12)}" r="1.4"/><circle cx="${f2(x)}" cy="${f2(y - 9)}" r="1.4"/><circle cx="${f2(x + 3)}" cy="${f2(y - 6)}" r="1.4"/></g></g>`,
  flask: ([x, y]) => `<g class="oFlask"><path d="M${f2(x - 3)} ${f2(y - 26)}h6v8l8 14q2 5 -3 5h-16q-5 0 -3 -5l8 -14z" fill="#E9F6FF" fill-opacity=".7" stroke="#8FB7D3" stroke-width="1.2"/><path d="M${f2(x - 9)} ${f2(y - 6)}h18l2 4q1 3 -2 3h-18q-3 0 -2 -3z" fill="#3DDC97" opacity=".9"/><circle class="oBubbles" cx="${f2(x + 2)}" cy="${f2(y - 10)}" r="1.6" fill="#BFF5DD"/><circle class="oBubbles b2" cx="${f2(x - 2)}" cy="${f2(y - 14)}" r="1.2" fill="#BFF5DD"/></g>`,
  sign: ([x, y], t = '') => `<g class="oSign"><path d="M${f2(x)} ${f2(y)}V${f2(y - 22)}" stroke="#6E4A32" stroke-width="3"/><rect x="${f2(x - 30)}" y="${f2(y - 46)}" width="60" height="26" rx="4" fill="#FFF8E1" stroke="${SHELL_O}" stroke-width="1.8"/><rect x="${f2(x - 30)}" y="${f2(y - 46)}" width="60" height="5" rx="2" fill="${BURG}"/>${t ? `<text x="${f2(x)}" y="${f2(y - 28.4)}" text-anchor="middle" font-family="system-ui,Segoe UI,sans-serif" font-size="8.6" font-weight="700" fill="${INK}" textLength="${Math.min(54, t.length * 5.2)}" lengthAdjust="spacingAndGlyphs">${esc(t)}</text>` : `<path d="M${f2(x - 22)} ${f2(y - 34)}h36M${f2(x - 22)} ${f2(y - 27)}h26" stroke="#9AA6B2" stroke-width="2.2" stroke-linecap="round"/>`}</g>`,
  plug: ([x, y]) => `<g class="oPlug"><rect x="${f2(x - 5)}" y="${f2(y - 14)}" width="10" height="10" rx="2" fill="#5A5866" stroke="#2B2A33"/><path d="M${f2(x - 2.4)} ${f2(y - 14)}v-5M${f2(x + 2.4)} ${f2(y - 14)}v-5" stroke="#C9CFD8" stroke-width="1.8"/><path d="M${f2(x)} ${f2(y - 4)}q0 10 -14 12" stroke="#2B2A33" stroke-width="2" fill="none"/></g>`,
  warning: ([x, y]) => `<g class="oWarn"><path d="M${f2(x)} ${f2(y - 30)}l13 22h-26z" fill="#FFC53D" stroke="#9A6A12" stroke-width="1.6" stroke-linejoin="round"/><path d="M${f2(x)} ${f2(y - 23)}v7" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/><circle cx="${f2(x)}" cy="${f2(y - 12.6)}" r="1.4" fill="${INK}"/></g>`,
  letter: ([x, y]) => `<g class="oLetter"><rect x="${f2(x - 12)}" y="${f2(y - 20)}" width="24" height="16" rx="2" fill="#fff" stroke="#B9C0CC"/><path d="M${f2(x - 12)} ${f2(y - 20)}l12 9 12 -9" fill="none" stroke="#B9C0CC"/><circle cx="${f2(x)}" cy="${f2(y - 10)}" r="2.6" fill="${BURG}"/></g>`,
  bazooka: () => `<g class="oBaz" transform="translate(0 14) rotate(-6 84 80)"><rect x="56" y="72" width="58" height="15" rx="6" fill="#5E6B3A" stroke="#38401F" stroke-width="1.4"/><rect x="108" y="69" width="10" height="21" rx="3" fill="#38401F"/><rect x="74" y="87" width="6" height="10" rx="1.6" fill="#38401F"/><rect x="88" y="87" width="5" height="8" rx="1.4" fill="#38401F"/><path d="M60 76h46" stroke="#9AAA66" stroke-width="2.2" stroke-linecap="round"/><rect x="66" y="72" width="4" height="15" fill="#38401F" opacity=".6"/><ellipse cx="120" cy="79.5" rx="4" ry="6.4" fill="#FFF5CF" stroke="${SHELL_O}" stroke-width="1"/><path d="M118 75q2-2 3 0" stroke="#fff" stroke-width="1.2" fill="none"/></g>`,
  grenade: ([x, y]) => `<g class="oGren"><ellipse cx="${f2(x + 2)}" cy="${f2(y - 9)}" rx="6.4" ry="8" fill="#6E8A4A" stroke="#38401F"/><rect x="${f2(x - 1)}" y="${f2(y - 20)}" width="6" height="4" rx="1" fill="#38401F"/><circle cx="${f2(x + 7)}" cy="${f2(y - 20)}" r="2.6" fill="none" stroke="#C9CFD8" stroke-width="1.2"/><path d="M${f2(x - 1)} ${f2(y - 12)}q3 -3 5 -2" stroke="#BFD99A" stroke-width="1.4" fill="none" stroke-linecap="round"/></g>`,
  gamepad: () => `<g class="oPad2"><path d="M40 94q-8 0 -9 10t6 10q5 0 8-5h30q3 5 8 5t6-10t-9-10z" fill="#3A3946" stroke="#17161D"/><path d="M42 101v8M38 105h8" stroke="#C9CFD8" stroke-width="2.4" stroke-linecap="round"/><circle cx="76" cy="101" r="2" fill="#E8395E"/><circle cx="81" cy="105" r="2" fill="#3DDC97"/><circle cx="71" cy="105" r="2" fill="#5FD3FF"/><circle cx="76" cy="109" r="2" fill="${SPARK}"/></g>`,
  protractor: ([x, y]) => `<g class="oProt"><path d="M${f2(x - 16)} ${f2(y - 4)}a16 16 0 0 1 32 0z" fill="#9FD8FF" fill-opacity=".55" stroke="#4D7FB3" stroke-width="1.2"/><path d="M${f2(x)} ${f2(y - 4)}l10 -11" stroke="#E8395E" stroke-width="1.4"/><path d="M${f2(x - 12)} ${f2(y - 4)}v-2M${f2(x - 8)} ${f2(y - 4)}l1 -3M${f2(x + 8)} ${f2(y - 4)}l-1 -3M${f2(x + 12)} ${f2(y - 4)}v-2" stroke="#4D7FB3"/></g>`,
  flag: ([x, y]) => `<g class="oFlag"><path d="M${f2(x)} ${f2(y + 4)}V${f2(y - 34)}" stroke="#6E4A32" stroke-width="2.4" stroke-linecap="round"/><path class="oFlagCloth" d="M${f2(x)} ${f2(y - 34)}q10 -4 20 0t20 0v16q-10 4 -20 0t-20 0z" fill="${BURG}" stroke="${BURG_LO}"/><path d="${STAR5(x + 18, y - 26, 4.4)}" fill="${SPARK}"/></g>`,
  rocket: ([x, y]) => `<g class="oRocket"><path d="M${f2(x)} ${f2(y - 34)}q8 8 8 22h-16q0 -14 8 -22z" fill="#F4F1EA" stroke="#8F8A7D"/><circle cx="${f2(x)}" cy="${f2(y - 22)}" r="3" fill="#5FD3FF" stroke="#4D7FB3"/><path d="M${f2(x - 8)} ${f2(y - 12)}l-4 6h4M${f2(x + 8)} ${f2(y - 12)}l4 6h-4" fill="${BURG}" stroke="${BURG_LO}"/><path class="oFlame" d="M${f2(x - 4)} ${f2(y - 12)}q4 12 8 0z" fill="#FFB347"/></g>`,
  wrench: ([x, y]) => `<g class="oWrench" style="transform-origin:${f2(x)}px ${f2(y)}px"><path d="M${f2(x)} ${f2(y)}l14 -18" stroke="#9AA6B2" stroke-width="4" stroke-linecap="round"/><path d="M${f2(x + 12)} ${f2(y - 22)}a6 6 0 1 0 6 6l-4 -1 -1 -4z" fill="#9AA6B2" stroke="#5E6874"/></g>`,
  bugnet: ([x, y]) => `<g class="oNet" style="transform-origin:${f2(x)}px ${f2(y)}px"><path d="M${f2(x)} ${f2(y)}l16 -22" stroke="#8C5A32" stroke-width="2.6" stroke-linecap="round"/><ellipse cx="${f2(x + 20)}" cy="${f2(y - 28)}" rx="9" ry="7" fill="#fff" fill-opacity=".35" stroke="#C9CFD8" stroke-width="1.6"/><path d="M${f2(x + 13)} ${f2(y - 30)}l14 4M${f2(x + 14)} ${f2(y - 25)}l12 -5" stroke="#C9CFD8" stroke-width=".8"/><g class="oBug"><ellipse cx="${f2(x + 21)}" cy="${f2(y - 28)}" rx="3" ry="2.2" fill="#3DDC97"/><circle cx="${f2(x + 24)}" cy="${f2(y - 28)}" r="1.4" fill="${INK}"/></g></g>`,
  laptop: () => `<g class="oLaptop"><path d="M36 92h48l-4 -2v-22h-40v22z" fill="#3A3946" stroke="#17161D"/><rect x="43" y="71" width="34" height="17" rx="1" fill="#1E2A3A"/><path d="M46 75h14M46 79h20M46 83h10" stroke="#3DDC97" stroke-width="1.6" stroke-linecap="round"/><path d="M32 94h56l-4 4h-48z" fill="#5A5866" stroke="#17161D"/></g>`,
  cube: ([x, y]) => `<g class="oCube"><path d="M${f2(x)} ${f2(y - 26)}l10 5v12l-10 5 -10 -5v-12z" fill="#F7A23C" stroke="#9A5B10"/><path d="M${f2(x)} ${f2(y - 16)}l10 -5M${f2(x)} ${f2(y - 16)}l-10 -5M${f2(x)} ${f2(y - 16)}v12" stroke="#9A5B10"/><path d="M${f2(x)} ${f2(y - 16)}l-10 -5v12l10 5z" fill="#D9821E" opacity=".6"/></g>`,
  sapling: ([x, y]) => `<g class="oSap"><path d="M${f2(x - 7)} ${f2(y - 8)}h14l-2 9h-10z" fill="#B5652B" stroke="#6E3A14"/><path d="M${f2(x)} ${f2(y - 8)}v-12" stroke="#3D8B4A" stroke-width="2"/><ellipse cx="${f2(x - 5)}" cy="${f2(y - 20)}" rx="6" ry="3.4" transform="rotate(-30 ${f2(x - 5)} ${f2(y - 20)})" fill="#5DBB63"/><ellipse cx="${f2(x + 5)}" cy="${f2(y - 24)}" rx="6" ry="3.4" transform="rotate(30 ${f2(x + 5)} ${f2(y - 24)})" fill="#5DBB63"/></g>`,
  baton: ([x, y]) => `<path class="oBaton" d="M${f2(x)} ${f2(y)}L${f2(x + 14)} ${f2(y - 16)}" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`,
  violin: () => `<g class="oViolin"><path d="M76 84q8 -2 10 6t-4 12q4 6 -2 10t-12 0q-6 -4 -2 -10q-6 -4 -4 -12t14 -6z" fill="#A0522D" stroke="#5A2A10" transform="rotate(-30 76 98)"/><path d="M70 88l-18 -22" stroke="#2B1A10" stroke-width="3" stroke-linecap="round"/><path d="M40 92l40 -6" stroke="#E9D9B9" stroke-width="1.4" class="oBow"/></g>`,
  drum: () => `<g class="oDrum"><ellipse cx="60" cy="104" rx="18" ry="5" fill="#F4F1EA" stroke="#8F8A7D"/><path d="M42 104v12q18 8 36 0v-12" fill="${BURG}" stroke="${BURG_LO}"/><path d="M44 106l8 10 8-10 8 10 8-10" stroke="url(#eGoU)" stroke-width="1.4" fill="none"/></g>`,
  snowball: ([x, y]) => `<circle class="oSnow" cx="${f2(x + 2)}" cy="${f2(y - 7)}" r="6.4" fill="#fff" stroke="#C9DDF0"/>`,
  pumpkin: ([x, y]) => `<g class="oPump"><ellipse cx="${f2(x)}" cy="${f2(y - 10)}" rx="11" ry="9" fill="#F28C28" stroke="#A04E10"/><path d="M${f2(x - 4)} ${f2(y - 18)}q-2 8 0 16M${f2(x + 4)} ${f2(y - 18)}q2 8 0 16" stroke="#A04E10" fill="none"/><path d="M${f2(x)} ${f2(y - 19)}q0 -4 3 -5" stroke="#3D8B4A" stroke-width="2" fill="none"/></g>`,
  blower: ([x, y]) => `<g class="oBlower"><path d="M${f2(x)} ${f2(y - 4)}h6" stroke="#7C5CFF" stroke-width="4"/><path class="oCurl" d="M${f2(x + 6)} ${f2(y - 4)}h16" stroke="#2EC4B6" stroke-width="4" stroke-linecap="round"/></g>`,
  cookie: ([x, y]) => `<g class="oSnack"><circle cx="${f2(x + 1)}" cy="${f2(y - 7)}" r="7.4" fill="#D9A15A" stroke="#9A6A2A"/><g fill="#5A3A12"><circle cx="${f2(x - 2)}" cy="${f2(y - 9)}" r="1.2"/><circle cx="${f2(x + 3)}" cy="${f2(y - 5)}" r="1.2"/><circle cx="${f2(x + 3)}" cy="${f2(y - 11)}" r="1"/></g></g>`,
  cake: () => `<g class="oCake"><rect x="44" y="96" width="32" height="16" rx="3" fill="#FFE1EA" stroke="#D98CA4"/><path d="M44 100q4 4 8 0t8 0 8 0 8 0" stroke="#fff" stroke-width="2.4" fill="none"/><rect x="58" y="86" width="4" height="10" fill="#9FD8FF"/><path class="oFlame" d="M60 79q4 4 0 7q-4 -3 0 -7z" fill="#FFB347"/></g>`,
  icecream: ([x, y]) => `<g class="oSnack"><path d="M${f2(x - 6)} ${f2(y - 10)}l6 14 6 -14z" fill="#E9B96E" stroke="#A8783A"/><circle cx="${f2(x)}" cy="${f2(y - 14)}" r="6.4" fill="#FFC4D6"/><circle cx="${f2(x - 2)}" cy="${f2(y - 16)}" r="1.6" fill="#fff" opacity=".7"/></g>`,
  mug: () => `<g class="oMug" transform="translate(4 -6)"><rect x="58" y="94" width="14" height="14" rx="2.5" fill="#fff" stroke="#D9DEE6"/><path d="M72 97a4 4 0 0 1 0 8" fill="none" stroke="#D9DEE6" stroke-width="2.4"/><rect x="58" y="96" width="14" height="4" fill="${BURG}"/><path class="oSteam" d="M62 90q-2-3 0-6M67 90q-2-3 0-6" stroke="#B9C2CF" stroke-width="1.6" fill="none" stroke-linecap="round"/></g>`,
  sandwich: () => `<g class="oSnack" transform="translate(0 -4)"><path d="M57 106 71 92 74 108z" fill="#F2D29B" stroke="#C99A55" stroke-width="1.4" stroke-linejoin="round"/><path d="M59 104.5 70.5 93.5" stroke="#5DBB63" stroke-width="2.4" stroke-linecap="round"/></g>`,
  pie: () => `<g class="oSnack" transform="translate(0 -4)"><path d="M54 104 76 96 76 108 54 108z" fill="#E9A15A" stroke="#B5652B" stroke-width="1.4" stroke-linejoin="round"/><path d="M54 104 76 96" stroke="#F7D9B5" stroke-width="3" stroke-linecap="round"/></g>`,
  popcorn: () => `<g class="oSnack"><path d="M48 96h24l-4 22H52z" fill="#fff" stroke="#D93A3A" stroke-width="1.4"/><path d="M53 96l1 22M60 96v22M67 96l-1 22" stroke="#D93A3A" stroke-width="2.4"/>${[[50, 93], [56, 90], [62, 92], [68, 90], [72, 94], [59, 86]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.6" fill="#FFF3C4" stroke="#E9C46A" stroke-width=".8"/>`).join('')}</g>`,
  thumb: ([x, y]) => `<rect x="${f2(x - 2.8)}" y="${f2(y - 12)}" width="5.6" height="9" rx="2.8" fill="url(#eGlU)" stroke="#8D93A3" stroke-width="1"/>`,
  point: ([x, y]) => `<rect x="${f2(x + 2)}" y="${f2(y - 2)}" width="8.6" height="4.2" rx="2.1" fill="url(#eGlU)" stroke="#8D93A3" stroke-width="1"/>`,
  dot: ([x, y]) => `<circle class="oDot" cx="${f2(x + 2)}" cy="${f2(y - 8)}" r="5.6" fill="#7C5CFF" stroke="#4E35C7" stroke-width="1.2"/><circle cx="${f2(x)}" cy="${f2(y - 10)}" r="1.6" fill="#fff" opacity=".7"/>`,
  heart: ([x, y]) => `<g class="oHeartProp" fill="#E8395E">${HEART(x - 6, y - 14, 1.1)}</g>`,
  ball: ([x, y]) => `<g class="oBall"><circle cx="${f2(x + 2)}" cy="${f2(y - 8)}" r="7" fill="#9FD8FF" stroke="#4D7FB3"/><path d="M${f2(x - 5)} ${f2(y - 8)}h14" stroke="#fff" stroke-width="1.6"/><circle cx="${f2(x - 1)}" cy="${f2(y - 11)}" r="1.8" fill="#fff" opacity=".8"/></g>`,
  camera: ([x, y]) => `<g class="oCam"><rect x="${f2(x - 10)}" y="${f2(y - 18)}" width="20" height="14" rx="3" fill="#3A3946" stroke="#17161D"/><circle cx="${f2(x)}" cy="${f2(y - 11)}" r="4.4" fill="#5FD3FF" stroke="#C9CFD8" stroke-width="1.4"/><rect x="${f2(x + 4)}" y="${f2(y - 21)}" width="5" height="3" rx="1" fill="#C9CFD8"/></g>`,
  brush: ([x, y]) => `<g class="oBrush" style="transform-origin:${f2(x)}px ${f2(y)}px"><path d="M${f2(x)} ${f2(y)}l12 -16" stroke="#8C5A32" stroke-width="2.6" stroke-linecap="round"/><path d="M${f2(x + 11)} ${f2(y - 15)}l4 -6 3 2 -3 6z" fill="#E8395E"/></g>`,
  palette: () => `<g class="oPalette"><path d="M28 98q0 -12 14 -12t14 10q0 6 -6 6t-4 6q0 4 -8 4t-10 -14z" fill="#E9C99A" stroke="#A8783A"/><circle cx="36" cy="94" r="2.4" fill="#E8395E"/><circle cx="44" cy="91" r="2.4" fill="#5FD3FF"/><circle cx="50" cy="96" r="2.4" fill="#3DDC97"/><circle cx="34" cy="102" r="2.4" fill="${SPARK}"/></g>`,
  flower: ([x, y]) => `<g class="oFlower"><path d="M${f2(x)} ${f2(y)}q2 -10 0 -18" stroke="#3D8B4A" stroke-width="1.8" fill="none"/>${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="${f2(x)}" cy="${f2(y - 24)}" rx="3" ry="5" transform="rotate(${a} ${f2(x)} ${f2(y - 20)})" fill="#FF8FB1"/>`).join('')}<circle cx="${f2(x)}" cy="${f2(y - 20)}" r="2.6" fill="${SPARK}"/></g>`,
  gift: ([x, y]) => `<g class="oGiftBox"><rect x="${f2(x - 10)}" y="${f2(y - 20)}" width="20" height="16" rx="2" fill="#7C5CFF" stroke="#4E35C7"/><path d="M${f2(x)} ${f2(y - 20)}v16M${f2(x - 10)} ${f2(y - 13)}h20" stroke="${SPARK}" stroke-width="2.4"/><path d="M${f2(x)} ${f2(y - 20)}q-7 -8 -8 -2t8 2q7 -8 8 -2t-8 2" fill="none" stroke="${SPARK}" stroke-width="1.8"/></g>`,
  scroll: ([x, y]) => `<g class="oScroll"><rect x="${f2(x - 6)}" y="${f2(y - 34)}" width="22" height="30" fill="#F7EBCB" stroke="#B5965A"/><rect x="${f2(x - 8)}" y="${f2(y - 37)}" width="26" height="5" rx="2.5" fill="#C9A86A"/><rect x="${f2(x - 8)}" y="${f2(y - 6)}" width="26" height="5" rx="2.5" fill="#C9A86A"/><path d="M${f2(x - 2)} ${f2(y - 27)}h14M${f2(x - 2)} ${f2(y - 22)}h10M${f2(x - 2)} ${f2(y - 17)}h13M${f2(x - 2)} ${f2(y - 12)}h8" stroke="#8F7A4D" stroke-width="1.2"/></g>`,
  telescope: ([x, y]) => `<g class="oScope"><path d="M${f2(x - 4)} ${f2(y)}l22 -16" stroke="url(#eGoU)" stroke-width="6" stroke-linecap="round"/><path d="M${f2(x + 14)} ${f2(y - 13)}l10 -7" stroke="${GOLD_LO}" stroke-width="7.6" stroke-linecap="round"/></g>`,
  book: () => `<g class="oBook"><path d="M36 88q12 -4 24 2q12 -6 24 -2v24q-12 -4 -24 2q-12 -6 -24 -2z" fill="#F7F3EA" stroke="#9A8A6A"/><path d="M60 90v24" stroke="#9A8A6A"/><path d="M40 94h14M40 99h12M40 104h14M66 94h14M66 99h10M66 104h13" stroke="#B5AE9C" stroke-width="1.2"/><path d="M34 86q13 -4 26 2q13 -6 26 -2" stroke="${BURG}" stroke-width="2.4" fill="none"/></g>`,
  map: () => `<g class="oMap"><path d="M30 86l20 4 20 -4 20 4v26l-20 -4 -20 4 -20 -4z" fill="#F2E6C2" stroke="#A8925A"/><path d="M50 90v26M70 86v26" stroke="#C9B57A"/><path d="M36 106q8 -10 18 -4t22 -8" stroke="#E8395E" stroke-width="1.6" stroke-dasharray="2.4 2.4" fill="none"/><path d="M78 92l4 4M82 92l-4 4" stroke="#E8395E" stroke-width="1.8"/></g>`,
  hatInHand: ([x, y]) => `<g class="oHatHand" transform="translate(${f2(x - 60)} ${f2(y - 14)}) rotate(-20 60 12)"><path d="M37 12.6q23 7.4 46 0q2.4 3.2-1.4 4.6q-21.6 5.6-43.2 0q-3.8-1.4-1.4-4.6z" fill="url(#eHtU)" stroke="#0B0A0E"/><path d="M44 12.4c0-12 6-19 16-19s16 7 16 19q-16 4.2-32 0z" fill="url(#eHtU)" stroke="#0B0A0E"/><path d="M44.4 9.4q15.6 4 31.2 0l.2 3q-15.8 4.2-31.6 0z" fill="${BURG}"/></g>`,
  cloth: ([x, y]) => `<g class="oCloth"><path d="M${f2(x - 6)} ${f2(y - 4)}q6 -8 12 0q-2 8 -6 10q-4 -2 -6 -10z" fill="#F4F1EA" stroke="#C9C2AE"/><circle cx="${f2(x + 6)}" cy="${f2(y - 12)}" r="6.4" fill="url(#eGsU)" stroke="url(#eGoU)" stroke-width="2"/></g>`,
  mic: ([x, y]) => `<g class="oMic"><path d="M${f2(x)} ${f2(y)}l5 -12" stroke="#2B2A33" stroke-width="3.6" stroke-linecap="round"/><circle cx="${f2(x + 6.5)}" cy="${f2(y - 16)}" r="5" fill="#C9CFD8" stroke="#5E6874" stroke-width="1.2"/><path d="M${f2(x + 3)} ${f2(y - 17)}h7M${f2(x + 3.4)} ${f2(y - 14.6)}h6.4M${f2(x + 6.5)} ${f2(y - 20.6)}v9" stroke="#8D93A3" stroke-width=".8"/><rect x="${f2(x + 2.6)}" y="${f2(y - 12)}" width="7.8" height="2.4" rx="1" fill="#2E9E4F"/></g>`,
  goldrecord: ([x, y]) => `<g class="oGoldRec"><circle cx="${f2(x + 2)}" cy="${f2(y - 15)}" r="12" fill="url(#eGoU)" stroke="${GOLD_LO}" stroke-width="1.2"/><circle cx="${f2(x + 2)}" cy="${f2(y - 15)}" r="8.6" fill="none" stroke="${GOLD_HI}" stroke-width=".8" opacity=".7"/><circle cx="${f2(x + 2)}" cy="${f2(y - 15)}" r="4" fill="#fff" stroke="${GOLD_LO}"/><circle cx="${f2(x + 2)}" cy="${f2(y - 15)}" r="1.1" fill="${INK}"/><path d="M${f2(x - 6)} ${f2(y - 22)}q4 -4 9 -4" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".8"/></g>`,
  record: ([x, y]) => `<g class="oRecord"><circle cx="${f2(x + 2)}" cy="${f2(y - 15)}" r="12" fill="#17161D" stroke="#000"/><circle cx="${f2(x + 2)}" cy="${f2(y - 15)}" r="9.4" fill="none" stroke="#3A3946" stroke-width=".7"/><circle cx="${f2(x + 2)}" cy="${f2(y - 15)}" r="6.8" fill="none" stroke="#3A3946" stroke-width=".7"/><circle cx="${f2(x + 2)}" cy="${f2(y - 15)}" r="4" fill="#2EC4B6"/><circle cx="${f2(x + 2)}" cy="${f2(y - 15)}" r="1" fill="#fff"/></g>`,
  saucer: ([x, y]) => { const cx = x + 4, cy = y - 17; return `<g class="oSaucer"><ellipse class="oSaucerBeam" cx="${f2(cx)}" cy="${f2(cy + 9)}" rx="10" ry="3.4" fill="${GLOW}" opacity=".55" filter="url(#eB2U)"/><path d="M${f2(cx - 7)} ${f2(cy - 1)}q7 -11 14 0z" fill="#9FD8FF" fill-opacity=".85" stroke="#4D7FB3" stroke-width="1"/><ellipse cx="${f2(cx)}" cy="${f2(cy)}" rx="15" ry="4.4" fill="#EEF2F7" stroke="#7E8796" stroke-width="1.1"/><ellipse cx="${f2(cx)}" cy="${f2(cy - .9)}" rx="10" ry="1.5" fill="#fff" opacity=".8"/>${[SPARK, '#FF5D73', '#2EC4B6', SPARK, '#FF5D73'].map((c, i) => `<circle class="oLite l${i}" cx="${f2(cx - 11 + i * 5.5)}" cy="${f2(cy + 1.3)}" r="1.4" fill="${c}"/>`).join('')}</g>`; },
  cello: () => `<g class="oCello"><path d="M92 56V130" stroke="#2B1A10" stroke-width="3.2" stroke-linecap="round"/><path d="M92 132v10" stroke="#9AA6B2" stroke-width="1.6" stroke-linecap="round"/><path d="M92 92c-8 0-11 4-11 9 0 3 2 5 2 6 0 1-4 3-4 10 0 8 6 13 13 13s13-5 13-13c0-7-4-9-4-10 0-1 2-3 2-6 0-5-3-9-11-9z" fill="#A0522D" stroke="#5A2A10" stroke-width="1.3"/><path d="M86 112q-1 3 0 6M98 112q1 3 0 6" stroke="#2B1A10" stroke-width="1.2" fill="none" stroke-linecap="round"/><path d="M90 96v30M94 96v30" stroke="#E9D9B9" stroke-width=".5" opacity=".8"/><rect x="88" y="124" width="8" height="2.4" rx="1" fill="#2B1A10"/><circle cx="92" cy="54" r="3" fill="none" stroke="#2B1A10" stroke-width="2"/><g class="oBow"><path d="M40 98L112 110" stroke="#5A3A12" stroke-width="1.8" stroke-linecap="round"/><path d="M41 100.4L111 112" stroke="#F4EFE2" stroke-width=".8"/></g></g>`,
  extinguisher: ([x, y]) => `<g class="oExt"><rect x="${f2(x - 5)}" y="${f2(y - 26)}" width="10" height="22" rx="4" fill="#E8395E" stroke="#8E1B33" stroke-width="1.2"/><rect x="${f2(x - 2.4)}" y="${f2(y - 30)}" width="4.8" height="4.4" rx="1" fill="#3A3946"/><path d="M${f2(x + 2)} ${f2(y - 29)}q8 0 7 9" stroke="#3A3946" stroke-width="1.8" fill="none" stroke-linecap="round"/><circle cx="${f2(x)}" cy="${f2(y - 17)}" r="2.6" fill="#fff" stroke="#8E1B33" stroke-width=".8"/><path d="M${f2(x)} ${f2(y - 17)}l1.4 -1.2" stroke="${INK}" stroke-width=".8"/><path d="M${f2(x - 3)} ${f2(y - 23)}v12" stroke="#FF9CAA" stroke-width="1.4" stroke-linecap="round" opacity=".7"/></g>`,
  jeep: () => `<g class="oJeep"><path d="M80 112l-5 -15" stroke="#3A3946" stroke-width="2.4" stroke-linecap="round"/><path d="M26 112v-13h12v13" stroke="#3A3946" stroke-width="2.2" fill="none" stroke-linejoin="round"/><ellipse cx="72" cy="104" rx="6" ry="3" fill="none" stroke="#3A3946" stroke-width="2"/><path d="M14 114h76l12 6h6v14H12v-14z" fill="${BURG}" stroke="${BURG_LO}" stroke-width="1.4" stroke-linejoin="round"/><path d="M16 119h72" stroke="${GOLD}" stroke-width="2" stroke-linecap="round"/><circle cx="104" cy="124" r="3" fill="${SPARK}" stroke="${GOLD_LO}"/><path d="M40 122h18" stroke="${BURG_LO}" stroke-width="1.2"/><g class="oWheels"><circle cx="32" cy="134" r="8.4" fill="#2B2A33" stroke="#111"/><circle cx="32" cy="134" r="3.2" fill="url(#eGoU)"/><circle cx="90" cy="134" r="8.4" fill="#2B2A33" stroke="#111"/><circle cx="90" cy="134" r="3.2" fill="url(#eGoU)"/></g></g>`,
  skull: ([x, y]) => { const cx = x + 3, cy = y - 16; return `<g class="oSkull"><path d="M${f2(cx - 7)} ${f2(cy + 2)}q0 -11 7 -11t7 11v2.6h-2.6v3.4h-8.8v-3.4h-2.6z" fill="#F4F1EA" stroke="#9A8A6A" stroke-width="1.1" stroke-linejoin="round"/><ellipse cx="${f2(cx - 3)}" cy="${f2(cy)}" rx="2.2" ry="2.6" fill="${INK}"/><ellipse cx="${f2(cx + 3)}" cy="${f2(cy)}" rx="2.2" ry="2.6" fill="${INK}"/><path d="M${f2(cx)} ${f2(cy + 2.6)}l-1 1.8h2z" fill="${INK}"/><path d="M${f2(cx - 2.6)} ${f2(cy + 5)}v2.6M${f2(cx)} ${f2(cy + 5)}v2.6M${f2(cx + 2.6)} ${f2(cy + 5)}v2.6" stroke="#9A8A6A" stroke-width=".8"/></g>`; },
  sign4kt: (h) => P.sign(h, '4KT'),
  umbrella: ([x, y]) => `<g class="oUmb"><path d="M${f2(x)} ${f2(y + 2)}V${f2(y - 34)}" stroke="#2B1A10" stroke-width="2"/><path d="M${f2(x - 24)} ${f2(y - 30)}q24 -24 48 0q-6 -4 -12 0q-6 -4 -12 0q-6 -4 -12 0q-6 -4 -12 0z" fill="url(#eHtU)" stroke="#0B0A0E"/><path d="M${f2(x)} ${f2(y + 2)}q0 4 -4 4" stroke="#2B1A10" stroke-width="2" fill="none"/></g>`,
};
// 'U' placeholders in a few props point at this sprite's gradient ids; swapped in at render.

// ---------- extras floating around him ----------
const EXTRAS = {
  thought: `<g class="oThought"><circle cx="100" cy="30" r="2.6" fill="#fff" stroke="#CBD3DF"/><circle cx="107" cy="21" r="4" fill="#fff" stroke="#CBD3DF"/><ellipse cx="112" cy="6" rx="12" ry="9" fill="#fff" stroke="#CBD3DF"/><path d="${STAR4(112, 6, 5)}" fill="${SPARK}" stroke="${SHELL_LO}" stroke-width=".8"/></g>`,
  question: `<g class="oQ" fill="#7C5CFF" font-family="Georgia,serif" font-weight="800"><text x="96" y="22" font-size="18">?</text><text x="10" y="30" font-size="13">?</text></g>`,
  bang: `<g class="oBang" fill="#E8395E" font-family="Georgia,serif" font-weight="900"><text x="98" y="24" font-size="20">!</text></g>`,
  zzz: `<g class="oZzz" fill="#C9B17A" font-family="Arial,sans-serif" font-weight="800"><text x="94" y="26" font-size="11">z</text><text x="102" y="15" font-size="14">z</text><text x="111" y="3" font-size="17">Z</text></g>`,
  confetti: `<g class="oConf">${[[SPARK, 14, 16, 0], ['#2EC4B6', 100, 10, 1], ['#7C5CFF', 26, 0, 2], ['#FF5D73', 92, 26, 3], ['#3DDC97', 8, 36, 4], [SPARK, 110, 40, 5], ['#2EC4B6', 40, -4, 6], ['#FF5D73', 78, -2, 7]].map(([c, x, y, i]) => `<rect class="c${i}" x="${x}" y="${y}" width="5" height="3" rx="1" fill="${c}"/>`).join('')}</g>`,
  hearts: `<g class="oHearts" fill="#FF5C8A">${[[100, 34, 1], [4, 44, 0.8], [104, 58, 0.7]].map(([x, y, k], i) => `<g class="h${i}">${HEART(x, y, k)}</g>`).join('')}</g>`,
  stars: `<g class="oStars" fill="${SPARK}" stroke="${SHELL_LO}" stroke-width=".8">${[0, 1, 2].map((i) => `<path class="s${i}" d="${STAR5(60, 4, 4.4)}"/>`).join('')}</g>`,
  notes: `<g class="oNotes" fill="${SHELL_LO}">${[[100, 30], [8, 40], [104, 56]].map(([x, y], i) => `<g class="n${i}" transform="translate(${x} ${y})"><ellipse cx="0" cy="8" rx="3.4" ry="2.6"/><path d="M3 8V-2l6 2v3l-6-2" stroke="${SHELL_LO}" stroke-width="1.6"/></g>`).join('')}</g>`,
  sweat: `<path class="oSweat" d="M98 40c3 4.5 4.5 7 4.5 9a4.5 4.5 0 0 1-9 0c0-2 1.5-4.5 4.5-9z" fill="#7EC8FF"/>`,
  sparkle: `<g class="oSparkle" fill="${SPARK}" stroke="${SHELL_LO}" stroke-width=".6"><path d="${STAR4(106, 24, 5)}"/><path d="${STAR4(12, 30, 3.6)}"/></g>`,
  rays: `<g class="oRays" stroke="${SPARK}" stroke-width="2.6" fill="none" stroke-linecap="round"><path d="M60 -10v-6M42 -4l-4-4M78 -4l4-4M36 8h-6M84 8h6"/></g>`,
  puff: `<g class="oPuff" fill="#E8EDF2" opacity=".9"><circle cx="40" cy="138" r="5"/><circle cx="80" cy="138" r="5"/><circle cx="30" cy="134" r="3.4"/><circle cx="90" cy="134" r="3.4"/></g>`,
  trail: `<g class="oTrail" fill="${SPARK}" stroke="${SHELL_LO}" stroke-width=".6"><path class="t0" d="${STAR4(48, 142, 4.2)}"/><path class="t1" d="${STAR4(70, 146, 3.2)}"/><path class="t2" d="${STAR4(58, 151, 2.6)}"/></g>`,
  steam: `<g class="oSteamHead" stroke="#C3CBD6" stroke-width="2.4" fill="none" stroke-linecap="round"><path d="M30 22q-4-3 0-6t0-6M90 22q4-3 0-6t0-6"/></g>`,
  sync: `<g class="oSync" fill="none" stroke="#2EC4B6" stroke-width="2.6" stroke-linecap="round"><path d="M98 18a10 10 0 0 1 17 4"/><path d="M115 16v6h-6"/><path d="M116 30a10 10 0 0 1-17-4"/><path d="M99 32v-6h6"/></g>`,
  wifi: `<g class="oWifi" fill="none" stroke="#9AA6B2" stroke-width="2.4" stroke-linecap="round"><path d="M96 24q10-10 20 0M100 29q6-6 12 0"/><circle cx="106" cy="34" r="1.8" fill="#9AA6B2"/><path d="M96 16l22 22" stroke="#E8395E"/></g>`,
  snow: `<g class="oSnowfall" fill="#fff">${[[10, 10], [30, -6], [96, 4], [112, 26], [6, 50], [104, 60]].map(([x, y], i) => `<circle class="f${i % 3}" cx="${x}" cy="${y}" r="2"/>`).join('')}</g>`,
  rain: `<g class="oRain" stroke="#7EC8FF" stroke-width="1.6" stroke-linecap="round">${[[14, 0], [34, -8], [86, -4], [106, 6], [8, 30], [112, 36]].map(([x, y], i) => `<path class="r${i % 3}" d="M${x} ${y}l-2 6"/>`).join('')}</g>`,
  fireworks: `<g class="oFire">${[[16, 4, '#FF5D73'], [104, 0, '#2EC4B6'], [96, 40, SPARK]].map(([x, y, c], i) => `<g class="w${i}" stroke="${c}" stroke-width="2" stroke-linecap="round"><path d="M${x} ${y - 8}v-4M${x} ${y + 8}v4M${x - 8} ${y}h-4M${x + 8} ${y}h4M${x - 6} ${y - 6}l-3-3M${x + 6} ${y + 6}l3 3M${x + 6} ${y - 6}l3-3M${x - 6} ${y + 6}l-3 3"/></g>`).join('')}</g>`,
  tink: `<g class="oTink" fill="${SHELL_LO}" font-family="Georgia,serif" font-style="italic" font-weight="700"><text x="96" y="34" font-size="10">tink!</text><text class="t2" x="4" y="44" font-size="8">tink</text></g>`,
  choirLight: `<g class="oChoir"><path d="M44 -14L26 46H94L76 -14Z" fill="${GLOW}" opacity=".22"/><path d="M52 -14L44 30M68 -14L76 30" stroke="${SPARK}" stroke-width="1" opacity=".35"/></g>`,
  lasers: `<g class="oLasers" stroke-width="1.8" stroke-linecap="round"><path class="z0" d="M60 -14L-6 70" stroke="#FF5D73"/><path class="z1" d="M60 -14L126 60" stroke="#2EC4B6"/><path class="z2" d="M60 -14L14 140" stroke="#7C5CFF"/><path class="z3" d="M60 -14L110 140" stroke="${SPARK}"/></g><g class="oFog" fill="#E8EDF2" opacity=".55"><ellipse cx="22" cy="140" rx="20" ry="5"/><ellipse cx="62" cy="143" rx="26" ry="5"/><ellipse cx="102" cy="140" rx="18" ry="4.4"/></g>`,
  countdown: `<g class="oCount" fill="#E8395E" stroke="#fff" stroke-width=".8" font-family="Segoe UI,system-ui,sans-serif" font-weight="900" font-size="17"><text class="c3" x="84" y="16">3</text><text class="c2" x="97" y="16">2</text><text class="c1" x="110" y="16">1</text></g>`,
  podClosed: `<g class="oPod"><path class="oFlame" d="M40 120q6 20 12 0zM68 120q6 20 12 0z" fill="#FFB347"/><path d="M21 122Q18 22 60 4Q102 22 99 122Z" fill="#8A93A2" stroke="#3A3946" stroke-width="2"/><path d="M60 5V122" stroke="#3A3946" stroke-width="1.4"/><path d="M28 100h64" stroke="#5E6874" stroke-width="3"/><circle cx="60" cy="64" r="15" fill="#9FD8FF" fill-opacity=".45" stroke="#3A3946" stroke-width="2.2"/><path d="M50 58q4 -5 9 -6" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".8"/><path d="M30 30q30 -20 60 0" stroke="#B9C0CC" stroke-width="1.4" fill="none"/></g>`,
  podOpen: `<g class="oPodOpen"><g class="pl"><path d="M21 122Q18 22 60 4V122Z" fill="#8A93A2" stroke="#3A3946" stroke-width="2" transform="rotate(-38 21 122) translate(-30 6)"/></g><g class="pr"><path d="M99 122Q102 22 60 4V122Z" fill="#8A93A2" stroke="#3A3946" stroke-width="2" transform="rotate(38 99 122) translate(30 6)"/></g></g>`,
  shine: `<g class="oShine" fill="#fff" opacity=".9"><path d="${STAR4(92, 30, 4)}"/><path d="${STAR4(28, 46, 3)}"/></g>`,
  bulbs: `<g class="oMiniBulbs">${[[14, 20], [104, 14]].map(([x, y], i) => `<g class="m${i}"><circle cx="${x}" cy="${y}" r="5" fill="${SPARK}" stroke="${SHELL_O}" stroke-width=".8"/><rect x="${x - 2.4}" y="${y + 4}" width="4.8" height="3" fill="#C9CFD2"/></g>`).join('')}</g>`,
  bugs: `<g class="oBugsFly">${[[100, 20], [14, 34]].map(([x, y], i) => `<g class="g${i}"><ellipse cx="${x}" cy="${y}" rx="3.4" ry="2.4" fill="#3DDC97"/><circle cx="${x + 3}" cy="${y}" r="1.4" fill="${INK}"/><path d="M${x - 1} ${y - 2}l-2-3M${x + 1} ${y - 2}l2-3" stroke="#BFF5DD" stroke-width="1"/></g>`).join('')}</g>`,
  boom: `<g class="oBoom"><path d="${STAR5(108, 30, 12)}" fill="#FFB347" stroke="#E8395E" stroke-width="1.4"/><circle cx="108" cy="30" r="4" fill="#FFF5CF"/></g>`,
};

// ---------- the pose sheet ----------
// l / r: arm angles (degrees). len: arm length. back: arms behind the shell. eyes, brow, mouth, legs, prop (+ ps: which hand,
// pa: angle used to place it), pFront: prop in front, extra: floaty bits, lid / bright / dim / cracks / sticker: shell options,
// mono: on | hang | pop | none, hat: off (bowler off), wear: phones | vr | shades | scarf, head: a hat that swaps the bowler,
// anim: extra motion classes (see ovi.css), cat: gallery group.
const POSES = {
  // moving about
  idle: { cat: 'Moving', label: 'Hanging out', l: 14, r: -14 },
  walk: { cat: 'Moving', label: 'Waddling', l: 12, r: -12, legs: 'walk' },
  run: { cat: 'Moving', label: 'Running back', l: 30, r: -30, mouth: 'open', legs: 'walk' },
  stroll: { cat: 'Moving', label: 'Gentleman stroll', l: 12, r: 10, legs: 'walk', prop: 'cane', pa: 10, pFront: 1, eyes: 'smug', mouth: 'smirk', anim: 'oa-strut' },
  tiptoe: { cat: 'Moving', label: 'Tiptoeing', l: 60, r: -60, legs: 'walk', eyes: 'side', mouth: 'whistle', anim: 'oa-tiptoe' },
  march: { cat: 'Moving', label: 'Marching', l: 30, r: -150, back: 1, legs: 'walk', eyes: 'focus', mouth: 'flat', prop: 'flag', pa: -150, anim: 'oa-march' },
  sit: { cat: 'Moving', label: 'Sitting', l: 32, r: -32, legs: 'sit' },
  jump: { cat: 'Moving', label: 'Hop!', l: 120, r: -120, back: 1, len: 24, legs: 'tuck', eyes: 'happy', mouth: 'open' },
  boost: { cat: 'Moving', label: 'Spark hop: going up', l: 145, r: -145, back: 1, len: 26, legs: 'tuck', eyes: 'happy', mouth: 'open', lid: 1, bright: 1, extra: ['trail'] },
  fall: { cat: 'Moving', label: 'Falling', l: 128, r: -128, back: 1, len: 24, eyes: 'wide', mouth: 'o', mono: 'pop' },
  roll: { cat: 'Moving', label: 'Tuck and roll', noLimbs: 1, legs: 'none', eyes: 'closed', mouth: 'flat' },
  land: { cat: 'Moving', label: 'Wobble landing', l: 60, r: -60, eyes: 'wide', mouth: 'o', extra: ['puff'] },
  skid: { cat: 'Moving', label: 'Skidding to a stop', l: 70, r: -20, legs: 'wide', eyes: 'wide', mouth: 'teeth', extra: ['puff'], anim: 'oa-skid' },
  balance: { cat: 'Moving', label: 'Balancing on an edge', l: 90, r: -90, legs: 'walk', eyes: 'focus', mouth: 'wavy', extra: ['sweat'], anim: 'oa-teeter' },
  ledge: { cat: 'Moving', label: 'Hanging off a ledge', l: 170, r: -170, back: 1, len: 26, legs: 'walk', eyes: 'wide', mouth: 'teeth', anim: 'oa-dangle' },
  twirl: { cat: 'Moving', label: 'Twirl', l: 100, r: -60, eyes: 'happy', mouth: 'open', extra: ['sparkle'], anim: 'oa-twirl' },
  stretch: { cat: 'Moving', label: 'Stretching', l: 155, r: -155, back: 1, len: 26, eyes: 'closed', mouth: 'o' },
  parasol: { cat: 'Moving', label: 'Umbrella drift down', l: 14, r: -165, back: 1, len: 24, legs: 'walk', prop: 'umbrella', pa: -165, eyes: 'smug', mouth: 'tiny', anim: 'oa-float' },

  // feelings
  talk: { cat: 'Feelings', label: 'Talking', l: 14, r: -60, mouth: 'talk' },
  think: { cat: 'Feelings', label: 'Thinking', l: 14, r: -128, extra: ['thought'], eyes: 'up' },
  ponder: { cat: 'Feelings', label: 'Hmm, stroking his chin', l: 14, r: 82, rlen: 29, eyes: 'up', brow: 'one', mouth: 'flat', extra: ['thought'] },
  idea: { cat: 'Feelings', label: 'Got an idea!', l: 120, r: -120, back: 1, len: 24, eyes: 'bulbs', mouth: 'grin', lid: 1, bright: 1, extra: ['rays'] },
  happy: { cat: 'Feelings', label: 'Being petted', l: 20, r: -20, eyes: 'happy', mouth: 'open', extra: ['hearts'] },
  laugh: { cat: 'Feelings', label: 'Laughing', l: 40, r: -40, eyes: 'tight', mouth: 'laugh', anim: 'oa-shake' },
  giggle: { cat: 'Feelings', label: 'Giggling', l: 14, r: 95, rlen: 30, llen: 18, eyes: 'happy', mouth: 'tiny', blush: 1, anim: 'oa-bounce' },
  blush: { cat: 'Feelings', label: 'Blushing', l: -120, r: 120, llen: 16, rlen: 16, eyes: 'down', mouth: 'tiny', blush: 1, extra: ['hearts'] },
  proud: { cat: 'Feelings', label: 'Proud of his shell', l: 40, r: -40, len: 16, eyes: 'smug', mouth: 'smirk', extra: ['shine'], anim: 'oa-puff' },
  smug: { cat: 'Feelings', label: 'Quite pleased', l: 14, r: 30, eyes: 'smug', brow: 'one', mouth: 'smirk' },
  wink: { cat: 'Feelings', label: 'Wink', l: 14, r: -130, eyes: 'wink', mouth: 'smirk', prop: 'thumb', pa: -130, pFront: 1, extra: ['sparkle'] },
  love: { cat: 'Feelings', label: 'In love with an idea', l: 150, r: -150, llen: 18, rlen: 18, eyes: 'heart', mouth: 'open', blush: 1, extra: ['hearts'], anim: 'oa-sway' },
  surprised: { cat: 'Feelings', label: 'Surprised', l: 70, r: -70, eyes: 'wide', mouth: 'o', extra: ['bang'] },
  shocked: { cat: 'Feelings', label: 'Monocle pops out', l: 100, r: -100, back: 1, eyes: 'wide', mouth: 'shout', mono: 'pop', extra: ['bang'], anim: 'oa-jolt' },
  scared: { cat: 'Feelings', label: 'Spooked', l: 150, r: -150, llen: 16, rlen: 16, eyes: 'wide', mouth: 'wavy', extra: ['sweat'], anim: 'oa-shiver' },
  confused: { cat: 'Feelings', label: 'Confused', l: 14, r: 150, rlen: 18, eyes: 'look', brow: 'one', mouth: 'wavy', extra: ['question'], anim: 'oa-tilt' },
  curious: { cat: 'Feelings', label: 'Curious', l: 14, r: -14, eyes: 'look', brow: 'up', mouth: 'o', anim: 'oa-tilt' },
  oops: { cat: 'Feelings', label: 'Oops', l: 58, r: -58, eyes: 'wide', mouth: 'o', extra: ['sweat'] },
  nervous: { cat: 'Feelings', label: 'Nervous', l: 40, r: 40, eyes: 'side', brow: 'worried', mouth: 'teeth', extra: ['sweat'], anim: 'oa-shiver' },
  sad: { cat: 'Feelings', label: 'Sad about Trash', l: 8, r: -8, eyes: 'sad', mouth: 'frown', dim: 1, mono: 'hang' },
  cry: { cat: 'Feelings', label: 'Teary', l: -127, r: -8, llen: 30, eyes: 'cry', mouth: 'frown', dim: 1 },
  pout: { cat: 'Feelings', label: 'Pouting', l: -30, r: 30, eyes: 'angry', brow: 'angry', mouth: 'pout' },
  huff: { cat: 'Feelings', label: 'Harrumph!', l: -40, r: 40, eyes: 'closed', brow: 'angry', mouth: 'pout', extra: ['steam'], anim: 'oa-stomp' },
  bored: { cat: 'Feelings', label: 'Bored', l: 8, r: -8, eyes: 'bored', mouth: 'flat', anim: 'oa-slump' },
  yawn: { cat: 'Feelings', label: 'Yawning', l: -94, r: -60, llen: 31, eyes: 'closed', mouth: 'yawn' },
  sneeze: { cat: 'Feelings', label: 'Ah-choo!', l: -120, r: 120, llen: 22, rlen: 22, eyes: 'tight', mouth: 'shout', extra: ['puff'], anim: 'oa-jolt' },
  relieved: { cat: 'Feelings', label: 'Phew', l: 14, r: 150, rlen: 30, eyes: 'closed', mouth: 'smile', extra: ['sweat'] },
  determined: { cat: 'Feelings', label: 'Determined', l: 60, r: -60, len: 16, eyes: 'focus', brow: 'angry', mouth: 'teeth', bright: 1 },
  shrug: { cat: 'Feelings', label: 'Shrug', l: 80, r: -80, len: 18, eyes: 'look', brow: 'up', mouth: 'flat' },
  facepalm: { cat: 'Feelings', label: 'Facepalm', l: 14, r: 126, rlen: 27, eyes: 'closed', mouth: 'flat' },
  nod: { cat: 'Feelings', label: 'Nodding', l: 14, r: -14, eyes: 'happy', mouth: 'smile', anim: 'oa-nod' },
  noway: { cat: 'Feelings', label: 'Shaking his head', l: 14, r: -14, eyes: 'closed', mouth: 'flat', anim: 'oa-headshake' },
  cheeky: { cat: 'Feelings', label: 'Cheeky', l: 14, r: -14, eyes: 'wink', mouth: 'tongue' },
  zap: { cat: 'Feelings', label: 'Crack tapped: glow!', l: 72, r: -72, eyes: 'wide', mouth: 'o', bright: 1, extra: ['rays'] },
  dizzy: { cat: 'Feelings', label: 'Dizzy after a throw', l: 32, r: -32, eyes: 'dizzy', mouth: 'wavy', extra: ['stars'], cracks: 1, mono: 'hang' },
  patched: { cat: 'Feelings', label: 'Patched up', l: 14, r: -100, eyes: 'happy', mouth: 'smile', sticker: 1, prop: 'point', pa: -100, pFront: 1 },
  dangle: { cat: 'Feelings', label: 'Whoa!', l: 125, r: -125, back: 1, len: 26, eyes: 'wide', mouth: 'o' },
  sleep: { cat: 'Feelings', label: 'Napping', l: 32, r: -32, legs: 'sit', eyes: 'closed', mouth: 'flat', extra: ['zzz'], dim: 1, head: 'nightcap', mono: 'hang' },
  peek: { cat: 'Feelings', label: 'Hiding', l: 120, r: -120, back: 1, len: 22, eyes: 'look', mouth: 'smile' },

  // gentleman manners
  bow: { cat: 'Manners', label: 'A polite bow', l: 30, r: 60, eyes: 'closed', mouth: 'tiny', anim: 'oa-bow' },
  tiphat: { cat: 'Manners', label: 'Tipping his hat', l: 150, r: -20, back: 0, hat: 'off', prop: 'hatInHand', ps: 'l', pa: 150, eyes: 'happy', mouth: 'smile', anim: 'oa-nod' },
  wave: { cat: 'Manners', label: 'Hello there!', l: 14, r: -128, mouth: 'open' },
  tea: { cat: 'Manners', label: 'Pinky-out tea', l: 14, r: 60, prop: 'teacup', pa: 60, pFront: 1, eyes: 'closed', mouth: 'tiny', anim: 'oa-sip' },
  toast: { cat: 'Manners', label: 'A toast!', l: 14, r: -150, back: 1, prop: 'teacup', pa: -150, eyes: 'happy', mouth: 'open', extra: ['sparkle'] },
  golfclap: { cat: 'Manners', label: 'Polite golf clap', l: -38, r: 38, eyes: 'smug', mouth: 'tiny', anim: 'oa-clap' },
  applause: { cat: 'Manners', label: 'Bravo! Bravo!', l: -60, r: 60, len: 18, eyes: 'happy', mouth: 'open', extra: ['sparkle'], anim: 'oa-clap oa-bounce' },
  polish: { cat: 'Manners', label: 'Polishing his monocle', l: 14, r: 120, prop: 'cloth', pa: 120, pFront: 1, mono: 'none', eyes: 'look', mouth: 'whistle', anim: 'oa-rub' },
  checkwatch: { cat: 'Manners', label: 'Checking his pocket watch', l: 14, r: 70, prop: 'watch', pa: 70, pFront: 1, eyes: 'down', brow: 'one', mouth: 'flat' },
  readpaper: { cat: 'Manners', label: 'Reading the morning paper', l: 50, r: -50, len: 14, prop: 'newspaper', pFront: 1, eyes: 'down', mouth: 'flat', legs: 'sit' },
  quill: { cat: 'Manners', label: 'Writing with a quill', l: 30, r: -70, prop: 'quill', pa: -70, pFront: 1, pad: 1, eyes: 'down', mouth: 'tiny' },
  canetwirl: { cat: 'Manners', label: 'Cane twirl', l: 14, r: -100, prop: 'cane', pa: -100, pFront: 1, eyes: 'smug', mouth: 'smirk', anim: 'oa-canespin' },
  salute: { cat: 'Manners', label: 'Salute', l: 14, r: 156, rlen: 34, eyes: 'focus', mouth: 'flat' },
  waltz: { cat: 'Manners', label: 'Waltzing', l: 120, r: -70, back: 1, eyes: 'closed', mouth: 'smile', extra: ['notes'], anim: 'oa-waltz' },
  quiteso: { cat: 'Manners', label: 'Quite so', l: 14, r: -60, eyes: 'smug', brow: 'one', mouth: 'talk' },
  welcome: { cat: 'Manners', label: 'Welcome, do come in', l: 60, r: -100, eyes: 'happy', mouth: 'open', extra: ['sparkle'] },
  telescope: { cat: 'Manners', label: 'Looking far ahead', l: 14, r: -100, prop: 'telescope', pa: -100, pFront: 1, eyes: 'wink', mouth: 'o' },
  storytime: { cat: 'Manners', label: 'Reading a book', l: 40, r: -40, len: 14, prop: 'book', pFront: 1, legs: 'sit', eyes: 'down', mouth: 'smile' },

  // board helper
  write: { cat: 'Board', label: 'Jotting it down', l: 30, r: -70, prop: 'pencil', pa: -70, pFront: 1, pad: 1, eyes: 'look' },
  celebrate: { cat: 'Board', label: 'Idea done!', l: 125, r: -125, back: 1, len: 26, eyes: 'stars', mouth: 'open', extra: ['confetti'], bright: 1 },
  thumbs: { cat: 'Board', label: 'Nice one', l: 14, r: -130, eyes: 'happy', prop: 'thumb', pa: -130, pFront: 1, extra: ['sparkle'] },
  showcard: { cat: 'Board', label: 'Look at this idea', l: 14, r: -140, prop: 'card', pa: -140, pFront: 1, mouth: 'open', extra: ['sparkle'] },
  bulb: { cat: 'Board', label: 'Bright idea', l: 14, r: -150, prop: 'bulb', pa: -150, pFront: 1, eyes: 'happy', mouth: 'open' },
  point: { cat: 'Board', label: 'Look here', l: 14, r: -95, prop: 'point', pa: -95, pFront: 1, mouth: 'open' },
  checklist: { cat: 'Board', label: 'Ticking things off', l: 40, r: -30, prop: 'clipboard', ps: 'l', pa: 40, pFront: 1, eyes: 'down', mouth: 'tiny' },
  stamp: { cat: 'Board', label: 'Approved!', l: 14, r: -140, back: 1, prop: 'stamp', pa: -140, eyes: 'focus', mouth: 'grin', anim: 'oa-stamp' },
  inspect: { cat: 'Board', label: 'Inspecting an idea', l: 14, r: -110, prop: 'magnifier', pa: -110, pFront: 1, eyes: 'look', brow: 'one', mouth: 'o' },
  shuffle: { cat: 'Board', label: 'Sorting the queue', l: -40, r: -130, prop: 'cards', pa: -130, pFront: 1, eyes: 'focus', mouth: 'tiny' },
  pinit: { cat: 'Board', label: 'Pinning it up', l: 14, r: -150, back: 1, prop: 'pin', pa: -150, eyes: 'up', mouth: 'smile' },
  tidy: { cat: 'Board', label: 'Tidying up', l: 40, r: 40, prop: 'broom', pa: 40, pFront: 1, eyes: 'down', mouth: 'whistle', anim: 'oa-sweep' },
  present: { cat: 'Board', label: 'Presenting the plan', l: 14, r: -120, prop: 'pointer', pa: -120, pFront: 1, eyes: 'normal', mouth: 'talk' },
  announce: { cat: 'Board', label: 'Announcing!', l: 14, r: -100, prop: 'megaphone', pa: -100, pFront: 1, mouth: 'shout', anim: 'oa-bounce' },
  trophy: { cat: 'Board', label: 'Winner!', l: 125, r: -150, back: 1, prop: 'trophy', pa: -150, eyes: 'stars', mouth: 'open', extra: ['confetti'], anim: 'oa-bounce' },
  verdict: { cat: 'Board', label: 'Debate verdict', l: 14, r: -150, back: 1, prop: 'gavel', pa: -150, eyes: 'focus', brow: 'one', mouth: 'flat', anim: 'oa-gavel' },
  weigh: { cat: 'Board', label: 'Weighing both sides', l: 100, r: -100, prop: 'scales', pFront: 1, eyes: 'look', mouth: 'flat', anim: 'oa-sway' },
  dice: { cat: 'Board', label: 'Idea Lab roll', l: 14, r: -150, back: 1, prop: 'dice', pa: -150, eyes: 'stars', mouth: 'grin', anim: 'oa-shake' },
  lab: { cat: 'Board', label: 'Idea Lab experiment', l: 14, r: -110, prop: 'flask', pa: -110, pFront: 1, eyes: 'wide', mouth: 'grin', extra: ['bulbs'] },
  sign: { cat: 'Board', label: 'Claude is working (sign)', l: 160, r: -160, back: 1, len: 26, prop: 'sign', pa: -160, eyes: 'happy', mouth: 'smile' },
  waiting: { cat: 'Board', label: 'Waiting patiently', l: 14, r: 70, prop: 'watch', pa: 70, pFront: 1, eyes: 'bored', mouth: 'flat', anim: 'oa-tap' },
  syncing: { cat: 'Board', label: 'Syncing with Gourds', l: 14, r: -128, eyes: 'up', mouth: 'o', extra: ['sync'] },
  offline: { cat: 'Board', label: 'Offline', l: 14, r: 60, prop: 'plug', pa: 60, pFront: 1, eyes: 'sad', mouth: 'frown', extra: ['wifi'], dim: 1 },
  syncerror: { cat: 'Board', label: 'Sync trouble', l: 14, r: -130, prop: 'warning', pa: -130, pFront: 1, eyes: 'wide', brow: 'worried', mouth: 'teeth' },
  mail: { cat: 'Board', label: 'New idea in the Inbox', l: 14, r: -120, prop: 'letter', pa: -120, pFront: 1, eyes: 'happy', mouth: 'open', extra: ['sparkle'] },
  restore: { cat: 'Board', label: 'Welcome back, idea', l: -40, r: 40, prop: 'card', pa: -140, eyes: 'happy', mouth: 'smile', extra: ['hearts'] },
  scroll: { cat: 'Board', label: 'Reading the roadmap', l: 14, r: -110, prop: 'scroll', pa: -110, pFront: 1, eyes: 'down', mouth: 'tiny' },
  popcorn: { cat: 'Board', label: 'Watching a debate', l: 32, r: 40, legs: 'sit', prop: 'popcorn', pFront: 1, eyes: 'look' },

  // OVREasy
  bazooka: { cat: 'OVREasy', label: 'Egg bazooka', l: 60, r: 50, prop: 'bazooka', pa: 50, pFront: 1, eyes: 'focus', brow: 'angry', mouth: 'grin', head: 'helmet' },
  fire: { cat: 'OVREasy', label: 'Fire!', l: 60, r: 50, prop: 'bazooka', pa: 50, pFront: 1, eyes: 'tight', mouth: 'shout', head: 'helmet', extra: ['boom'], anim: 'oa-recoil' },
  aim: { cat: 'OVREasy', label: 'Lining up the shot', l: 14, r: -100, prop: 'protractor', pa: -100, pFront: 1, eyes: 'focus', brow: 'one', mouth: 'flat' },
  toss: { cat: 'OVREasy', label: 'Grenade toss', l: 30, r: -160, back: 1, prop: 'grenade', pa: -160, eyes: 'wink', mouth: 'grin', anim: 'oa-throw' },
  vr: { cat: 'OVREasy', label: 'Trying VR', l: 120, r: -120, back: 1, wear: 'vr', mouth: 'open', hat: 'off', anim: 'oa-sway' },
  gamer: { cat: 'OVREasy', label: 'Playtesting', l: 40, r: -40, len: 16, prop: 'gamepad', pFront: 1, eyes: 'focus', mouth: 'tongue', legs: 'sit' },
  victory: { cat: 'OVREasy', label: 'Round won!', l: 30, r: -160, back: 1, prop: 'flag', pa: -160, eyes: 'stars', mouth: 'open', extra: ['confetti'], head: 'helmet' },
  launch: { cat: 'OVREasy', label: 'Starting the game server', l: 14, r: -130, prop: 'rocket', pa: -130, pFront: 1, eyes: 'wide', mouth: 'grin', extra: ['sparkle'] },
  bugfix: { cat: 'OVREasy', label: 'Fixing a bug', l: 30, r: -100, prop: 'wrench', pa: -100, pFront: 1, eyes: 'focus', mouth: 'teeth', anim: 'oa-wrench' },
  bughunt: { cat: 'OVREasy', label: 'Bug hunt', l: 14, r: -140, back: 1, prop: 'bugnet', pa: -140, eyes: 'focus', mouth: 'grin', extra: ['bugs'], anim: 'oa-swoosh' },
  coding: { cat: 'OVREasy', label: 'Writing code', l: 40, r: -40, len: 16, prop: 'laptop', pFront: 1, legs: 'sit', eyes: 'down', mouth: 'tiny' },
  model: { cat: 'OVREasy', label: 'A new 3D model', l: 14, r: -130, prop: 'cube', pa: -130, pFront: 1, eyes: 'happy', mouth: 'open', anim: 'oa-turn' },
  sapling: { cat: 'OVREasy', label: 'Planting an arena tree', l: 30, r: -100, prop: 'sapling', pa: -100, pFront: 1, eyes: 'happy', mouth: 'smile' },
  arena: { cat: 'OVREasy', label: 'Studying the arena map', l: 40, r: -40, len: 14, prop: 'map', pFront: 1, eyes: 'down', brow: 'one', mouth: 'flat' },
  paint: { cat: 'OVREasy', label: 'Painting a texture', l: -30, r: -110, prop: 'brush', pa: -110, pFront: 1, eyes: 'look', mouth: 'tongue' },
  snap: { cat: 'OVREasy', label: 'Screenshot!', l: -50, r: 60, prop: 'camera', pa: 60, pFront: 1, eyes: 'wink', mouth: 'grin', extra: ['sparkle'] },
  helmet: { cat: 'OVREasy', label: 'Ready for battle', l: 40, r: -40, len: 16, eyes: 'focus', brow: 'angry', mouth: 'grin', head: 'helmet' },

  // play and Glyph
  gift: { cat: 'Play', label: 'Got a dot from Glyph', l: 14, r: -120, prop: 'dot', pa: -120, pFront: 1, eyes: 'stars', mouth: 'open', extra: ['sparkle'] },
  dance: { cat: 'Play', label: 'Dancing', l: 140, r: -40, back: 1, len: 24, eyes: 'happy', mouth: 'open', extra: ['notes'] },
  highfive: { cat: 'Play', label: 'High five!', l: 14, r: -160, back: 1, len: 26, eyes: 'happy', mouth: 'grin', extra: ['sparkle'], anim: 'oa-hop' },
  hug: { cat: 'Play', label: 'Big hug', l: -60, r: 60, len: 22, eyes: 'happy', mouth: 'smile', blush: 1, extra: ['hearts'], anim: 'oa-squeeze' },
  boop: { cat: 'Play', label: 'Boop!', l: 14, r: -95, prop: 'point', pa: -95, pFront: 1, eyes: 'wink', mouth: 'tongue' },
  catch: { cat: 'Play', label: 'Caught the ball', l: 120, r: -120, back: 1, prop: 'ball', pa: -120, eyes: 'stars', mouth: 'open' },
  juggle: { cat: 'Play', label: 'Juggling ideas', l: 60, r: -60, eyes: 'up', mouth: 'tongue', extra: ['bulbs'], anim: 'oa-juggle' },
  flower: { cat: 'Play', label: 'A flower for a friend', l: 14, r: -110, prop: 'flower', pa: -110, pFront: 1, eyes: 'happy', mouth: 'tiny', blush: 1 },
  present2: { cat: 'Play', label: 'A gift for you', l: -40, r: 40, prop: 'gift', pa: 40, pFront: 1, eyes: 'happy', mouth: 'open' },
  hide: { cat: 'Play', label: 'Peekaboo', l: -127, r: 127, llen: 30, rlen: 30, eyes: 'closed', mouth: 'grin' },
  cheer: { cat: 'Play', label: 'Hip hip hooray', l: 150, r: -150, back: 1, len: 26, eyes: 'happy', mouth: 'laugh', anim: 'oa-hop' },

  // music
  headphones: { cat: 'Music', label: 'Listening to music', l: 14, r: -14, wear: 'phones', hat: 'off', eyes: 'closed', mouth: 'smile', extra: ['notes'], anim: 'oa-groove' },
  disco: { cat: 'Music', label: 'Disco point', l: 30, r: -165, back: 1, len: 26, eyes: 'smug', mouth: 'grin', extra: ['notes', 'sparkle'], anim: 'oa-disco' },
  conduct: { cat: 'Music', label: 'Conducting', l: 120, r: -130, back: 1, prop: 'baton', pa: -130, eyes: 'closed', mouth: 'tiny', extra: ['notes'], anim: 'oa-conduct' },
  violin: { cat: 'Music', label: 'Playing the violin', l: -40, r: 40, prop: 'violin', pFront: 1, eyes: 'closed', mouth: 'tiny', extra: ['notes'], anim: 'oa-sway' },
  drum: { cat: 'Music', label: 'Drum roll', l: 40, r: -40, len: 16, prop: 'drum', pFront: 1, eyes: 'focus', mouth: 'grin', anim: 'oa-drum' },
  hum: { cat: 'Music', label: 'Humming along', l: 14, r: -14, eyes: 'closed', mouth: 'whistle', extra: ['notes'], anim: 'oa-groove' },
  headbang: { cat: 'Music', label: 'Rocking out', l: 150, r: -150, back: 1, eyes: 'tight', mouth: 'laugh', extra: ['notes'], anim: 'oa-headbang' },

  // food and routine
  coffee: { cat: 'Snacks', label: 'Morning coffee', l: 14, r: 40, prop: 'mug', pFront: 1 },
  lunch: { cat: 'Snacks', label: 'Lunch break', l: 32, r: 40, legs: 'sit', prop: 'sandwich', pFront: 1 },
  feast: { cat: 'Snacks', label: 'Thanksgiving pie', l: 32, r: 40, legs: 'sit', prop: 'pie', pFront: 1, eyes: 'happy' },
  cookie: { cat: 'Snacks', label: 'Biscuit with tea', l: 14, r: 50, prop: 'cookie', pa: 50, pFront: 1, eyes: 'happy', mouth: 'open' },
  cake: { cat: 'Snacks', label: 'Hatch-day cake', l: -40, r: 40, prop: 'cake', pFront: 1, eyes: 'stars', mouth: 'open', head: 'party', extra: ['confetti'] },
  icecream: { cat: 'Snacks', label: 'Ice cream', l: 14, r: 60, prop: 'icecream', pa: 60, pFront: 1, eyes: 'happy', mouth: 'tongue' },
  chef: { cat: 'Snacks', label: 'Cooking up ideas', l: 40, r: -40, len: 16, head: 'chef', eyes: 'happy', mouth: 'grin', extra: ['steam'] },

  // seasons
  snowball: { cat: 'Seasons', label: 'Snowball fight', l: 30, r: -160, back: 1, prop: 'snowball', pa: -160, wear: 'scarf', eyes: 'wink', mouth: 'grin', extra: ['snow'], anim: 'oa-throw' },
  cozy: { cat: 'Seasons', label: 'Cozy in a scarf', l: 14, r: 40, prop: 'mug', pFront: 1, wear: 'scarf', eyes: 'closed', mouth: 'smile', extra: ['snow'] },
  rainy: { cat: 'Seasons', label: 'Rainy day', l: 14, r: -165, back: 1, len: 24, prop: 'umbrella', pa: -165, eyes: 'look', mouth: 'tiny', extra: ['rain'] },
  summer: { cat: 'Seasons', label: 'Sunny day', l: 14, r: 60, wear: 'shades', prop: 'icecream', pa: 60, pFront: 1, mouth: 'smirk' },
  pumpkin: { cat: 'Seasons', label: 'Pumpkin season', l: -40, r: 40, prop: 'pumpkin', pa: 40, pFront: 1, eyes: 'happy', mouth: 'grin' },
  newyear: { cat: 'Seasons', label: 'Happy New Year', l: 14, r: -100, prop: 'blower', pa: -100, pFront: 1, head: 'party', eyes: 'happy', mouth: 'whistle', extra: ['fireworks'] },
  fireworks: { cat: 'Seasons', label: 'Fireworks', l: 150, r: -150, back: 1, eyes: 'stars', mouth: 'open', extra: ['fireworks'], anim: 'oa-hop' },
};

let uidCounter = 0;
/** Full-body Eggward in a pose. size = rendered height in px. wear = {pencil, goggles, bowtie, crown, hat, sticker}
    (level gear: a feather, inventor goggles on the brim, a gold-dotted bow tie, a golden bowler). opts.sign = text on his sign. */
function sprite(pose = 'idle', size = 80, dir = 1, wear = {}, opts = {}) {
  const p = POSES[pose] || EGG_POSES[pose] || POSES.idle; const u = `${++uidCounter}`;
  const fix = (s) => s.replace(/(#e[A-Za-z0-9]+?)U\)/g, `$1${u})`).replace(/eB2U/g, `eB2${u}`);
  const side = p.ps || 'r'; const angle = p.pa != null ? p.pa : side === 'r' ? p.r : p.l;
  const h = hand(side, angle, (side === 'r' ? p.rlen : p.llen) || p.len || ARM);
  const prop = p.prop ? fix(P[p.prop](h, opts.sign || '')) : '';
  const gear = { feather: !!wear.pencil, goggles: !!wear.goggles, dots: !!wear.bowtie, golden: !!wear.crown, hatOff: p.hat === 'off' || !!p.wear && p.wear !== 'scarf' && p.wear !== 'shades' && p.wear !== 'bandana', monoOff: false };
  const head = p.head || wear.hat || '';
  const s = shell(u, { lid: p.lid, bright: p.bright, dim: p.dim, cracks: p.cracks, sticker: p.sticker || wear.sticker, hat: gear.hatOff ? '' : head }, gear);
  const arms = p.noLimbs ? '' : arm(u, 'l', p.l, p.llen || p.len) + arm(u, 'r', p.r, p.rlen || p.len);
  const upper = `${p.back ? arms : ''}${s}${face(u, p, gear)}${p.pad ? P.pad() : ''}${p.pFront ? '' : prop}${p.back ? '' : arms}${p.pFront ? prop : ''}`;
  const sitShift = p.legs === 'sit' ? 'transform="translate(0 10)"' : '';
  return `<svg class="ov-sp op-${pose} ${p.anim || ''}" style="--dir:${dir}" width="${Math.round(size * 0.8)}" height="${size}" viewBox="0 -14 120 158" aria-hidden="true">${defs(u, p)}
    <g class="oAll"><g class="oBob">${legs(u, p.legs)}<g class="oUpper" ${sitShift}>${upper}</g></g>${(p.extra || []).map((x) => EXTRAS[x]).join('')}</g></svg>`;
}

// Easter-egg poses (YoungBoy, ELO, Halo). Kept out of POSES so they don't show in the Meet Eggward gallery.
const EGG_POSES = {
  egYbShout: { cat: 'Secret', label: '4KT!', l: 40, r: -160, back: 1, len: 26, prop: 'sign4kt', pa: -160, wear: 'bandana', eyes: 'happy', mouth: 'shout', extra: ['sparkle'], anim: 'oa-bounce' },
  egYbHype: { cat: 'Secret', label: 'Tour hype', l: 14, r: -100, prop: 'megaphone', pa: -100, pFront: 1, wear: 'bandana', mouth: 'shout', extra: ['bang'], anim: 'oa-bounce' },
  egYbBandana: { cat: 'Secret', label: 'Green bandana', l: 40, r: -40, len: 16, wear: 'bandana', eyes: 'smug', mouth: 'smirk', extra: ['shine'], anim: 'oa-puff' },
  egYbMic: { cat: 'Secret', label: 'On the mic', l: 14, r: -70, prop: 'mic', pa: -70, pFront: 1, wear: 'bandana', eyes: 'closed', mouth: 'talk', extra: ['notes'], anim: 'oa-groove' },
  egYbGold: { cat: 'Secret', label: 'Gold record', l: 125, r: -150, back: 1, prop: 'goldrecord', pa: -150, wear: 'bandana', eyes: 'stars', mouth: 'open', extra: ['shine'], anim: 'oa-bounce' },
  egYbDance: { cat: 'Secret', label: 'Bandana dance', l: 140, r: -40, back: 1, len: 24, wear: 'bandana', eyes: 'happy', mouth: 'open', extra: ['notes', 'sparkle'], anim: 'oa-groove' },
  egEloSaucer: { cat: 'Secret', label: 'His little saucer', l: 14, r: -150, prop: 'saucer', pa: -150, pFront: 1, eyes: 'up', mouth: 'o', extra: ['sparkle'], anim: 'oa-float' },
  egEloCello: { cat: 'Secret', label: 'His cello', l: -62, r: 160, prop: 'cello', pFront: 1, eyes: 'closed', mouth: 'tiny', extra: ['notes'], anim: 'oa-sway' },
  egEloTink: { cat: 'Secret', label: 'Tink tink', l: 14, r: 50, prop: 'extinguisher', pa: 50, pFront: 1, eyes: 'happy', mouth: 'smile', extra: ['tink'], anim: 'oa-tap' },
  egEloRecord: { cat: 'Secret', label: 'Record in hand', l: 14, r: -120, prop: 'record', pa: -120, pFront: 1, eyes: 'happy', mouth: 'smirk', extra: ['notes'], anim: 'oa-groove' },
  egEloSun: { cat: 'Secret', label: 'Sun comes out', l: 150, r: -150, back: 1, len: 24, eyes: 'happy', mouth: 'open', extra: ['rays', 'sparkle'] },
  egEloShow: { cat: 'Secret', label: 'Light show', l: 125, r: -150, back: 1, prop: 'saucer', pa: -150, lid: 1, bright: 1, eyes: 'stars', mouth: 'open', extra: ['lasers', 'fireworks'], anim: 'oa-float' },
  egDown: { cat: 'Secret', label: 'Down for a moment', l: 50, r: -50, legs: 'sit', dim: 1, eyes: 'closed', mouth: 'flat', extra: ['countdown'], anim: 'oa-slump' },
  egRespawn: { cat: 'Secret', label: 'Respawned', l: 150, r: -150, back: 1, len: 24, bright: 1, eyes: 'happy', mouth: 'grin', extra: ['sparkle', 'shine'] },
  egJeep: { cat: 'Secret', label: 'His little jeep', l: -60, r: 60, legs: 'none', prop: 'jeep', pFront: 1, eyes: 'focus', mouth: 'grin', anim: 'oa-bounce' },
  egChoir: { cat: 'Secret', label: 'Monk choir hum', l: 14, r: -14, eyes: 'closed', mouth: 'o', extra: ['choirLight', 'notes'], anim: 'oa-sway' },
  egPodIn: { cat: 'Secret', label: 'Drop pod', l: 14, r: -14, eyes: 'wide', mouth: 'o', extra: ['podClosed'], anim: 'oa-pod' },
  egPodOut: { cat: 'Secret', label: 'Out of the pod', hat: 'off', l: 14, r: -130, prop: 'hatInHand', pa: -130, pFront: 1, eyes: 'happy', mouth: 'grin', extra: ['podOpen', 'puff'] },
  egSkull: { cat: 'Secret', label: 'Hidden skull', l: 14, r: -120, prop: 'skull', pa: -120, pFront: 1, eyes: 'wide', mouth: 'o', extra: ['sparkle'] }
};

/** Smooth in-betweens: call after swapping in a new pose. previous = what tween() returned last time.
    Arms swing from their old angle, the eyes do a quick blink into the new expression, new props and
    floaty bits fade in, and the body does a tiny squash, so a pose change never pops. */
function tween(container, previous) {
  const svg = container.querySelector('svg'); if (!svg) return null;
  const read = (s) => { const a = svg.querySelector(`.oArm-${s}`); return a ? parseFloat(a.style.getPropertyValue('--a')) || 0 : null; };
  const state = { l: read('l'), r: read('r'), eyes: svg.querySelector('.oEyes')?.innerHTML.length || 0, pose: svg.getAttribute('class') };
  if (!previous || typeof svg.animate !== 'function' || previous.pose === state.pose) return state;
  const ease = { duration: 170, easing: 'cubic-bezier(.3,.7,.4,1)' };
  ['l', 'r'].forEach((s) => {
    const a = svg.querySelector(`.oArm-${s}`); const from = previous[s]; const to = state[s];
    if (a && from != null && to != null && Math.abs(from - to) > 4) a.animate([{ transform: `rotate(${from}deg)` }, { transform: `rotate(${to}deg)` }], ease);
  });
  const eyes = svg.querySelector('.oEyes'); if (eyes && previous.eyes !== state.eyes) eyes.animate([{ transform: 'scaleY(.15)' }, { transform: 'scaleY(1)' }], { duration: 120, easing: 'ease-out' });
  svg.querySelectorAll('.oUpper > g[class^="o"]:not(.oArm):not(.oLid):not(.oFace), .oAll > g:not(.oBob)').forEach((n) => n.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: 'ease-out' }));
  const up = svg.querySelector('.oBob'); if (up) up.animate([{ transform: 'scale(1.04,.95)' }, { transform: 'none' }], { duration: 180, easing: 'ease-out' });
  return state;
}

root.OviSprite = { sprite, tween, POSES, EGG_POSES, CATS: ['Moving', 'Feelings', 'Manners', 'Board', 'OVREasy', 'Play', 'Music', 'Snacks', 'Seasons'] };
})(window);
