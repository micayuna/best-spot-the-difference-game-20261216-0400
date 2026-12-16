// scenes.js — the 12 giant-animal scenes: palettes, prop layouts and difference recipes.
// Every scene is data: render.js draws it twice, and the right-hand panel applies the
// level's differences (hide / recolour / flip / move / grow / wink) to named targets.

export const PANEL_W = 620;
export const PANEL_H = 392;

// Deterministic PRNG so a scene's decoration is identical on both panels and every visit.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// name, animal kind, place, sky gradient, far hills, ground, accent, tree kind,
// difference count, seconds on the clock, body colours, head / pattern / tail anchors.
const SCENE_ROWS = [
  ['Savanna Sunrise', 'elephant', 'Golden savanna', ['#ffd54f', '#ff8a65'], '#c97b4a', '#8bc34a', '#5d8a2a', '#e53935', 'acacia', 7, 150,
    { main: '#90a4ae', dark: '#607d8b', light: '#cfd8dc', pattern: '#e53935', accessory: '#ffb300' }, [452, 128], [272, 205], [118, 306]],
  ['Hippo River', 'hippo', 'Slow green river', ['#81d4fa', '#e1f5fe'], '#4db6ac', '#26a69a', '#00796b', '#fb8c00', 'palm', 6, 140,
    { main: '#9575cd', dark: '#673ab7', light: '#d1c4e9', pattern: '#fb8c00', accessory: '#e53935' }, [452, 150], [268, 228], [112, 288]],
  ['Panda Bamboo', 'panda', 'Bamboo grove', ['#a5d6a7', '#f1f8e9'], '#66bb6a', '#43a047', '#2e7d32', '#ef5350', 'bamboo', 7, 145,
    { main: '#fafafa', dark: '#263238', light: '#ffffff', pattern: '#263238', accessory: '#e53935' }, [310, 118], [310, 262], [452, 300]],
  ['Turtle Beach', 'turtle', 'Coral beach', ['#4fc3f7', '#fff9c4'], '#29b6f6', '#ffe082', '#f9a825', '#26a69a', 'palm', 7, 145,
    { main: '#66bb6a', dark: '#2e7d32', light: '#c8e6c9', pattern: '#fb8c00', accessory: '#ab47bc' }, [500, 205], [285, 190], [105, 255]],
  ['Mountain Goat', 'goat', 'Alpine meadow', ['#90caf9', '#e3f2fd'], '#90a4ae', '#aed581', '#689f38', '#e53935', 'pine', 8, 150,
    { main: '#efebe9', dark: '#8d6e63', light: '#ffffff', pattern: '#fb8c00', accessory: '#1e88e5' }, [468, 112], [275, 215], [128, 124]],
  ['Flamingo Lagoon', 'flamingo', 'Pink lagoon', ['#f8bbd0', '#fff3e0'], '#f48fb1', '#4fc3f7', '#0288d1', '#ec407a', 'reed', 8, 150,
    { main: '#f48fb1', dark: '#d81b60', light: '#fce4ec', pattern: '#ec407a', accessory: '#fdd835' }, [455, 92], [285, 200], [126, 198]],
  ['Horse Meadow', 'horse', 'Wildflower meadow', ['#64b5f6', '#e8f5e9'], '#81c784', '#66bb6a', '#388e3c', '#8e24aa', 'oak', 8, 145,
    { main: '#a1887f', dark: '#5d4037', light: '#d7ccc8', pattern: '#5d4037', accessory: '#e53935' }, [478, 105], [278, 210], [116, 300]],
  ['Butterfly Garden', 'butterfly', 'Flower garden', ['#ba68c8', '#fce4ec'], '#9575cd', '#81c784', '#43a047', '#fdd835', 'oak', 9, 150,
    { main: '#ab47bc', dark: '#6a1b9a', light: '#e1bee7', pattern: '#fdd835', accessory: '#26c6da' }, [310, 150], [205, 185], [310, 320]],
  ['Swan Lake', 'swan', 'Mirror lake', ['#80deea', '#f1f8e9'], '#4db6ac', '#29b6f6', '#0277bd', '#fb8c00', 'reed', 9, 150,
    { main: '#ffffff', dark: '#b0bec5', light: '#ffffff', pattern: '#90caf9', accessory: '#e53935' }, [468, 92], [285, 235], [128, 215]],
  ['Camel Dunes', 'camel', 'Golden dunes', ['#ffb74d', '#fff3e0'], '#e0a458', '#ffcc80', '#ef6c00', '#00897b', 'palm', 10, 155,
    { main: '#d7a86e', dark: '#a9743f', light: '#f3d9ae', pattern: '#00897b', accessory: '#c62828' }, [485, 100], [300, 185], [116, 296]],
  ['Toucan Rainforest', 'toucan', 'Rainforest canopy', ['#4db6ac', '#e0f2f1'], '#00897b', '#43a047', '#1b5e20', '#fdd835', 'jungle', 10, 155,
    { main: '#263238', dark: '#10181d', light: '#ffffff', pattern: '#fb8c00', accessory: '#e53935' }, [420, 108], [300, 230], [216, 356]],
  ['Penguin Snowfield', 'penguin', 'Sunny snowfield', ['#81d4fa', '#ffffff'], '#b3e5fc', '#e1f5fe', '#81d4fa', '#e53935', 'pine', 10, 155,
    { main: '#37474f', dark: '#102027', light: '#ffffff', pattern: '#ffb300', accessory: '#e53935' }, [310, 105], [310, 245], [452, 318]],
];

// Difference recipes: target id drawn by render.js, kind of change, where it sits
// (panel coordinates; 'head'/'pattern'/'tail' resolve to the scene's anchors), label.
const DIFF_RECIPES = [
  { target: 'accessory', kind: 'color', at: 'head', label: 'The hat changed colour!' },
  { target: 'sun', kind: 'scale', at: [72, 64], label: 'The sun grew bigger!' },
  { target: 'companion', kind: 'flip', at: [92, 318], label: 'The little friend turned around!' },
  { target: 'pattern', kind: 'color', at: 'pattern', label: 'The markings changed colour!' },
  { target: 'kite', kind: 'color', at: [548, 92], label: 'The kite changed colour!' },
  { target: 'flowers', kind: 'color', at: [520, 348], label: 'The flowers changed colour!' },
  { target: 'bird', kind: 'hide', at: [215, 58], label: 'A bird flew away!' },
  { target: 'eye', kind: 'wink', at: 'head', label: 'Somebody is winking!' },
  { target: 'signpost', kind: 'flip', at: [566, 300], label: 'The signpost arrow flipped!' },
  { target: 'cloud', kind: 'hide', at: [430, 52], label: 'A cloud vanished!' },
  { target: 'cheek', kind: 'hide', at: 'head', label: 'The rosy cheek faded!' },
  { target: 'treeFruit', kind: 'color', at: [58, 168], label: 'The tree fruit changed colour!' },
  { target: 'tail', kind: 'color', at: 'tail', label: 'The tail tip changed colour!' },
  { target: 'rainbow', kind: 'hide', at: [150, 118], label: 'The rainbow disappeared!' },
  { target: 'mushrooms', kind: 'color', at: [150, 356], label: 'The mushrooms changed colour!' },
];

function buildPropLayout(sceneIndex) {
  const rnd = mulberry32(1000 + sceneIndex * 77);
  const jitter = (base, spread) => base + (rnd() - 0.5) * spread;
  const flowers = [];
  for (let i = 0; i < 26; i++) {
    flowers.push({ x: 18 + rnd() * (PANEL_W - 36), y: 336 + rnd() * 48, s: 4 + rnd() * 5, hue: Math.floor(rnd() * 5) });
  }
  const grass = [];
  for (let i = 0; i < 44; i++) grass.push({ x: 10 + rnd() * (PANEL_W - 20), y: 330 + rnd() * 56, h: 10 + rnd() * 16 });
  return {
    sun: { x: 72, y: 64, r: 34 },
    clouds: [
      { x: jitter(215, 30), y: 46, s: 1 }, { x: 430, y: 52, s: 0.85 }, { x: jitter(330, 40), y: 30, s: 0.65 },
    ],
    birds: [
      { x: 215, y: 58, s: 1 }, { x: jitter(268, 24), y: 84, s: 0.75 }, { x: jitter(160, 24), y: 96, s: 0.6 },
    ],
    kite: { x: 548, y: 92 },
    rainbow: { x: 150, y: 190, r: 118 },
    treeLeft: { x: 58, y: 330, s: 1.15 },
    treeRight: { x: 572, y: 332, s: 0.95 },
    companion: { x: 92, y: 318 },
    signpost: { x: 566, y: 300 },
    flowers, grass,
    rocks: [{ x: 185, y: 362, s: 16 }, { x: 448, y: 368, s: 12 }],
    mushrooms: { x: 150, y: 356 },
    flowerPatch: { x: 520, y: 348 },
  };
}

function buildDifferences(scene, sceneIndex) {
  // Rotate the recipe pool per level so each scene hides a different mix, then take
  // the level's count. Radius shrinks a little as levels rise, but stays fair and big.
  const rotated = DIFF_RECIPES.map((_, i) => DIFF_RECIPES[(i + sceneIndex * 4) % DIFF_RECIPES.length]);
  const radius = Math.max(27, 36 - sceneIndex);
  return rotated.slice(0, scene.diffCount).map((recipe, i) => {
    const headOffset = { accessory: [-4, -52], eye: [16, -4], cheek: [-36, 26] }[recipe.target] || [0, 0];
    const at = recipe.at === 'head' ? [scene.head[0] + headOffset[0], scene.head[1] + headOffset[1]]
      : recipe.at === 'pattern' ? scene.patternAt
      : recipe.at === 'tail' ? scene.tailAt
      : recipe.at;
    return {
      id: `${scene.id}-diff-${i}`, target: recipe.target, kind: recipe.kind,
      x: at[0], y: at[1], r: radius, label: recipe.label, found: false,
    };
  });
}

export const SCENES = SCENE_ROWS.map((row, i) => {
  const [name, animal, place, sky, far, ground, groundDark, accent, tree, diffCount, time, colors, head, patternAt, tailAt] = row;
  const scene = {
    id: animal, index: i, name, animal, place, sky, far, ground, groundDark, accent, tree,
    diffCount, time, colors, head, patternAt, tailAt,
    water: ['hippo', 'flamingo', 'swan'].includes(animal),
    props: buildPropLayout(i),
  };
  scene.differences = buildDifferences(scene, i);
  return scene;
});

// A fresh, unfound copy of a level's differences (daily challenge shuffles the order).
export function freshDifferences(scene, shuffleSeed = 0) {
  const list = scene.differences.map((d) => ({ ...d, found: false }));
  if (shuffleSeed) {
    const rnd = mulberry32(shuffleSeed);
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
  }
  return list;
}
