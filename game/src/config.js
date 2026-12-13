// Dawnlight Angler — every table the lake runs on: fish species with their
// colours, weights, haunts and tempers; the three fishing spots; the shop's
// rods, baits and line; and the day's quest templates. Pure data, no logic.

export const VIEW = { width: 1280, height: 720, waterline: 392, dockX: 238 };

// Each species: body colours for the painter, weight range in kg, coin value
// per kg, rarity weight for the draw, which spots and day-phases it favours,
// and how hard it fights on the line (0 calm .. 1 furious).
export const SPECIES = [
  { id: 'sunperch', name: 'Sunperch', latin: 'Perca aurora', rarity: 'common', draw: 30,
    kg: [0.2, 0.9], coinsPerKg: 14, fight: 0.25, spots: ['reeds', 'pier'], phases: ['dawn', 'morning', 'afternoon'],
    body: '#f2a541', belly: '#ffe3ae', fin: '#d96f2e', stripe: '#b34a1d', shape: 'perch',
    blurb: 'A coppery little perch that races the sunrise to the reeds.' },
  { id: 'silver-darter', name: 'Silver Darter', latin: 'Alburnus velox', rarity: 'common', draw: 26,
    kg: [0.1, 0.5], coinsPerKg: 18, fight: 0.3, spots: ['reeds', 'deep', 'pier'], phases: ['morning', 'noon', 'afternoon'],
    body: '#cfd8e3', belly: '#f4f8ff', fin: '#8fa5bd', stripe: '#7d93ad', shape: 'slim',
    blurb: 'A flash of tin that darts, stops, and darts again.' },
  { id: 'mirror-carp', name: 'Mirror Carp', latin: 'Cyprinus speculum', rarity: 'uncommon', draw: 16,
    kg: [1.2, 4.5], coinsPerKg: 22, fight: 0.5, spots: ['reeds', 'deep'], phases: ['noon', 'afternoon', 'dusk'],
    body: '#c98f4e', belly: '#f3d9a4', fin: '#9c6a30', stripe: '#8a5a24', shape: 'carp',
    blurb: 'Scales like a dropped mirror; heavy, patient, and strong.' },
  { id: 'reed-pike', name: 'Reed Pike', latin: 'Esox arundinis', rarity: 'uncommon', draw: 13,
    kg: [1.5, 5.5], coinsPerKg: 26, fight: 0.7, spots: ['reeds', 'pier'], phases: ['dawn', 'dusk'],
    body: '#6f9e5a', belly: '#dcebc4', fin: '#4c7a3c', stripe: '#3c642e', shape: 'pike',
    blurb: 'An ambush in a green coat. Strikes first, argues later.' },
  { id: 'dusk-catfish', name: 'Dusk Catfish', latin: 'Silurus crepusculi', rarity: 'rare', draw: 8,
    kg: [2.5, 8.0], coinsPerKg: 30, fight: 0.8, spots: ['deep', 'pier'], phases: ['dusk', 'night'],
    body: '#5d5a75', belly: '#b9b4cc', fin: '#43405c', stripe: '#39364e', shape: 'catfish',
    blurb: 'Whiskers first into the dark water. Pulls like a slow anchor.' },
  { id: 'golden-koi', name: 'Golden Koi', latin: 'Cyprinus aurum', rarity: 'rare', draw: 5,
    kg: [0.8, 2.6], coinsPerKg: 70, fight: 0.55, spots: ['reeds', 'pier'], phases: ['dawn', 'morning'],
    body: '#ffc93c', belly: '#fff0b3', fin: '#ff9d2e', stripe: '#e87f1e', shape: 'carp',
    blurb: 'A coin that learned to swim. The lake keeps very few.' },
  { id: 'mossback', name: 'Old Mossback', latin: 'Acipenser muscosus', rarity: 'legendary', draw: 2,
    kg: [6.0, 14.0], coinsPerKg: 55, fight: 1.0, spots: ['deep'], phases: ['night', 'dusk'],
    body: '#7a7f6a', belly: '#c9cbb4', fin: '#565b47', stripe: '#454a38', shape: 'sturgeon',
    blurb: 'The sturgeon the old pier was built to watch for. One per lake.' },
];

export const SPOTS = [
  { id: 'reeds', name: 'Reed Shallows', key: '1', depth: 'Shallow · weedy',
    note: 'Perch and carp cruise the reed edge. Short, forgiving casts.',
    castMin: 430, castMax: 860, biteScale: 1.0 },
  { id: 'deep', name: 'The Deep Drop', key: '2', depth: 'Deep · cold',
    note: 'The shelf falls away here. Catfish, and something older.',
    castMin: 560, castMax: 1080, biteScale: 1.25 },
  { id: 'pier', name: 'Old Pier End', key: '3', depth: 'Mid-depth · posts',
    note: 'Pike hold under the posts; koi visit at first light.',
    castMin: 480, castMax: 980, biteScale: 1.1 },
];

// Day phases by clock hour; palettes drive sky, water and light in render.js.
export const PHASES = [
  { id: 'dawn', name: 'Dawn', from: 5.5, to: 8.5,
    sky: ['#2e4a7a', '#e88ca0', '#ffd9a0'], water: ['#3d6b8f', '#274b66'], sun: '#ffd9a0', glow: 0.9 },
  { id: 'morning', name: 'Morning', from: 8.5, to: 11.5,
    sky: ['#5fa8d3', '#a8d4ec', '#e8f6ff'], water: ['#4a90b8', '#2f6584'], sun: '#fff3c4', glow: 0.55 },
  { id: 'noon', name: 'Midday', from: 11.5, to: 14.5,
    sky: ['#4f9fd8', '#9fd0f0', '#eaf8ff'], water: ['#3f8ab5', '#2a5f80'], sun: '#ffffff', glow: 0.4 },
  { id: 'afternoon', name: 'Afternoon', from: 14.5, to: 17.5,
    sky: ['#5b93c4', '#bcd9e8', '#f7e8c8'], water: ['#4783a8', '#2d5a78'], sun: '#ffe9b0', glow: 0.55 },
  { id: 'dusk', name: 'Dusk', from: 17.5, to: 19.5,
    sky: ['#3a3f6e', '#c65d7b', '#ffb36b'], water: ['#39506e', '#22344c'], sun: '#ff9d5c', glow: 1.0 },
  { id: 'night', name: 'Night', from: 19.5, to: 24,
    sky: ['#101a33', '#24365e', '#3d5480'], water: ['#1d2f47', '#121f31'], sun: '#e8eef7', glow: 0.35 },
];

export const RODS = [
  { id: 'twig', name: 'Twig Rod', price: 0, green: 0.30, reel: 1.0, note: 'Bent by the lake itself. It tries.' },
  { id: 'bamboo', name: 'Bamboo Rod', price: 60, green: 0.40, reel: 1.15, note: 'A wider sweet spot on the tension meter.' },
  { id: 'carbon', name: 'Carbon Rod', price: 180, green: 0.46, reel: 1.35, note: 'Faster winding, steadier under a run.' },
  { id: 'moonlit', name: 'Moonlit Rod', price: 450, green: 0.54, reel: 1.6, note: 'Silver-threaded. Fish seem to lean closer.' },
];

export const BAITS = [
  { id: 'worm', name: 'Garden Worm', price: 0, bite: 1.0, rare: 1.0, note: 'Honest, wriggly, free.' },
  { id: 'corn', name: 'Sweetcorn', price: 40, bite: 1.35, rare: 1.1, note: 'Bites come sooner; carp approve.' },
  { id: 'grub', name: 'Glow Grub', price: 120, bite: 1.5, rare: 1.7, note: 'Shines after dark. Rare fish notice.' },
  { id: 'paste', name: 'Royal Paste', price: 300, bite: 1.8, rare: 2.4, note: 'The pier keeper swears by it. So do the koi.' },
];

export const TACKLE = [
  { id: 'cotton', name: 'Cotton Line', price: 0, strain: 1.0, note: 'Snaps if you bully it.' },
  { id: 'braided', name: 'Braided Line', price: 90, strain: 0.6, note: 'Strain builds far more slowly.' },
  { id: 'golden-reel', name: 'Golden Reel', price: 250, strain: 0.45, note: 'A drag smooth as poured honey.' },
  { id: 'charm', name: 'Lucky Charm', price: 150, strain: 1.0, rare: 1.5, note: 'A pier-nail bent into a fish. It helps.' },
];

export const QUEST_TEMPLATES = [
  { id: 'catch-n', make: (rng) => ({ kind: 'catches', target: 3 + rng.int(3), reward: 30,
      text: (q) => `Land ${q.target} fish today` }) },
  { id: 'species-n', make: (rng) => ({ kind: 'species', target: 3, reward: 45,
      text: () => 'Catch 3 different species' }) },
  { id: 'heavy', make: (rng) => ({ kind: 'weight', target: 2 + rng.int(3), reward: 50,
      text: (q) => `Land a fish over ${q.target} kg` }) },
  { id: 'earn', make: (rng) => ({ kind: 'coins', target: 80 + rng.int(5) * 20, reward: 40,
      text: (q) => `Earn ${q.target} coins from catches` }) },
  { id: 'rare', make: () => ({ kind: 'rare', target: 1, reward: 70,
      text: () => 'Land a rare or legendary fish' }) },
  { id: 'dusk', make: () => ({ kind: 'dusk', target: 1, reward: 35,
      text: () => 'Catch a fish at dusk or night' }) },
];

export const DAY_START = 6.0;   // clock hour the day opens
export const DAY_END = 21.5;    // clock hour the lanterns come on and the day closes
export const CAST_MINUTES = 18; // minutes of daylight a cast and fight can eat
