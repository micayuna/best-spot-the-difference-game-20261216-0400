// scenes.js — data only: 12 giant-creature levels, palettes, environments,
// and 7 LARGE, clearly-defined differences per level (position + radius +
// what changes: missing object, colour swap, sign text, size, pattern).
// Coordinates are normalised (0..1) inside one panel. No drawing code here.

const KINDS = ['lantern', 'sign', 'gem', 'kite', 'drum', 'flag', 'orb'];

// Four hand-placed layouts, rotated per level so no two scenes share spots.
// Every spot sits on sky / water / architecture where a big object reads
// instantly at thumbnail size — never a tiny colour fleck on the subject.
const LAYOUTS = [
  [[.16,.20],[.84,.16],[.50,.10],[.27,.63],[.70,.66],[.11,.80],[.89,.52]],
  [[.82,.24],[.15,.34],[.38,.12],[.66,.58],[.22,.72],[.52,.84],[.90,.78]],
  [[.24,.14],[.62,.20],[.90,.40],[.12,.56],[.45,.68],[.78,.82],[.30,.86]],
  [[.55,.14],[.12,.26],[.86,.30],[.34,.52],[.74,.62],[.16,.84],[.58,.80]],
];
const RADII = [.058, .052, .055, .060, .056, .050, .054];

// Colour pairs are always far apart on the wheel (red↔teal, gold↔violet…)
// so a swap is obvious even shrunk to 256px.
const PAIRS = [
  ['#ff3355', '#00c2a8'], ['#ffb703', '#7b2ff7'], ['#ff6b1a', '#2196f3'],
  ['#12c07a', '#ff2e88'], ['#ffd60a', '#4361ee'], ['#ff8500', '#06d6a0'],
  ['#ef476f', '#118ab2'],
];

function diffsFor(levelIdx, texts) {
  const layout = LAYOUTS[levelIdx % LAYOUTS.length];
  return layout.map(([x, y], i) => {
    const [ca, cb] = PAIRS[(i * 2 + levelIdx) % PAIRS.length];
    // Rotate the change type so each level mixes missing / colour / text /
    // size / pattern — the player can never just hunt one trick.
    const change = ['missing', 'colour', 'text', 'size', 'pattern', 'colour', 'extra'][(i + levelIdx) % 7];
    // A text change must land on an object that actually carries readable
    // text (sign board / lantern), never on a gem where it would be invisible.
    const kind = change === 'text'
      ? (levelIdx % 2 ? 'lantern' : 'sign')
      : KINDS[(i + levelIdx) % KINDS.length];
    const base = { x, y, r: RADII[i], kind, change, label: texts[i] };
    if (change === 'missing') return { ...base, a: { show: true, c: ca, t: texts[i] }, b: { show: false, c: ca, t: texts[i] } };
    if (change === 'extra')   return { ...base, a: { show: false, c: cb, t: texts[i] }, b: { show: true, c: cb, t: texts[i] } };
    if (change === 'size')    return { ...base, a: { show: true, c: ca, t: texts[i], s: 1.35 }, b: { show: true, c: ca, t: texts[i], s: 0.62 } };
    if (change === 'pattern') return { ...base, a: { show: true, c: ca, t: texts[i], pat: 'dots' }, b: { show: true, c: ca, t: texts[i], pat: 'stripes' } };
    if (change === 'text')    return { ...base, a: { show: true, c: ca, t: texts[i] }, b: { show: true, c: ca, t: texts[(i + 3) % texts.length] } };
    return { ...base, a: { show: true, c: ca, t: texts[i] }, b: { show: true, c: cb, t: texts[i] } };
  });
}

function level(id, title, sub, subject, prop, sky, body, belly, accent, ground, texts, seed) {
  return { id, title, sub, subject, prop, sky, body, belly, accent, ground, seed, diffs: diffsFor(id - 1, texts) };
}

export const LEVELS = [
  level(1, 'Dragon of the Lantern City', 'Emerald dragon over floating pagodas at dusk',
    'dragon', 'lanternCity', ['#160b38', '#4a1660', '#c73e5a', '#ff8c42'],
    ['#17c98a', '#067a52'], '#ffe8a3', '#ffb703', '#131c46',
    ['FEST', '龍', 'LUCK', '茶', 'JOY', '福', 'SKY'], 1101),
  level(2, 'Koi of the Cloud Sea', 'A golden koi swims through sunset clouds',
    'koi', 'cloudSea', ['#1d2a6b', '#6a3fa0', '#e2607a', '#ffb26b'],
    ['#ff9f2e', '#e85d04'], '#fff3d6', '#ffd60a', '#27306e',
    ['KOI', '波', 'WAVE', '夢', 'POND', '金', 'SWIM'], 2202),
  level(3, 'Turtle Island', 'An ancient turtle carries a village on its shell',
    'turtle', 'islandSea', ['#0b3d5c', '#117a8b', '#3fb8a6', '#ffe3a3'],
    ['#2fae72', '#14684a'], '#d9f2c4', '#ffb703', '#0a4d68',
    ['PORT', '島', 'TIDE', '帆', 'SHELL', '海', 'HOME'], 3303),
  level(4, 'Phoenix of the Ember Peak', 'Firebird rising over a glowing volcano',
    'phoenix', 'volcano', ['#2b0a2e', '#6e1423', '#c73e1d', '#ffb703'],
    ['#ff7b1c', '#c1121f'], '#ffe8a3', '#ffd60a', '#38102b',
    ['FIRE', '炎', 'RISE', '翼', 'ASH', '鳳', 'DAWN'], 4404),
  level(5, 'Whale of the Sky Falls', 'A cloud whale drifts past waterfall islands',
    'whale', 'skyFalls', ['#14235c', '#3555a8', '#7fb2e5', '#ffe9c9'],
    ['#4f8fd0', '#2456a6'], '#eaf6ff', '#ffd60a', '#1d2f66',
    ['SKY', '雲', 'FALL', '鯨', 'MIST', '虹', 'DRIFT'], 5505),
  level(6, 'Owl of the Moonwood', 'A great horned owl guards the firefly forest',
    'owl', 'forest', ['#0a1230', '#1d2f5e', '#3d5a80', '#a8c5e0'],
    ['#a9744f', '#5e3a22'], '#f5e3c8', '#ffd60a', '#101d33',
    ['HOOT', '月', 'PINE', '森', 'NEST', '梟', 'STAR'], 6606),
  level(7, 'Fox of the Snow Aurora', 'A white fox dances under green aurora ribbons',
    'fox', 'snowAurora', ['#0a1a3a', '#14406e', '#1f7a6d', '#b8f1d4'],
    ['#f4f7fb', '#c9d6e8'], '#ffffff', '#ff6b1a', '#dfeaf5',
    ['SNOW', '雪', 'AURORA', '狐', 'PINE', '光', 'WINTER'], 7707),
  level(8, 'Peacock of the Rose Garden', 'A peacock fans a hundred eyes over the roses',
    'peacock', 'garden', ['#1d1040', '#4a2a7a', '#9b3d8f', '#ffb26b'],
    ['#0e9bb5', '#0b4f8a'], '#b8f1e8', '#ffd60a', '#1e3a2a',
    ['ROSE', '孔', 'GARDEN', '花', 'EYES', '雀', 'BLOOM'], 8808),
  level(9, 'Octopus of the Coral Reef', 'A violet octopus waves over the reef city',
    'octopus', 'reef', ['#04263b', '#065a7a', '#0e9bb5', '#9ff5e0'],
    ['#9b3d8f', '#5e1f6e'], '#f2c4e8', '#ffd60a', '#053a52',
    ['REEF', '蛸', 'CORAL', '海', 'PEARL', '貝', 'TIDE'], 9909),
  level(10, 'Stag of the Aurora Pines', 'A great stag with lantern antlers in the snow',
    'deer', 'auroraPines', ['#081228', '#123a5e', '#1f7a6d', '#c9f5dc'],
    ['#b07a4a', '#6e4423'], '#f5e3c8', '#ffb703', '#e6eef7',
    ['PINE', '鹿', 'AURORA', '雪', 'ANTLER', '光', 'NORTH'], 10110),
  level(11, 'Panda of the Bamboo Falls', 'A giant panda naps by the bamboo waterfall',
    'panda', 'bamboo', ['#0d2b1e', '#1f6e4a', '#57b87a', '#ffeec2'],
    ['#f7f7f2', '#d8d8cc'], '#ffffff', '#12c07a', '#123a28',
    ['BAMBOO', '竹', 'FALLS', '熊', 'NAP', '茶', 'GREEN'], 11111),
  level(12, 'Tiger of the Lantern Jungle', 'The jungle tiger prowls beneath festival lanterns',
    'tiger', 'jungle', ['#160b38', '#3d1660', '#8a2b4a', '#ff9a3c'],
    ['#ff9f2e', '#d95d04'], '#fff3d6', '#12c07a', '#14281c',
    ['JUNGLE', '虎', 'ROAR', '森', 'LANTERN', '祭', 'KING'], 12121),
];

export const DIFFS_PER_LEVEL = 7;
export const TIMED_SECONDS = 120;
export const HINTS_PER_LEVEL = 3;
