// Waymark Vale — the authored world: 6 districts, 18 named landmarks, the road
// graph between them, 24 tasks, 3 vehicles, waystones and the people who wander.
export const WORLD = { w: 3200, h: 2400, seed: 20261224 };

export const DISTRICTS = [
  { id: 'pinewood', name: 'Pinewood Forest', x: 0, y: 0, w: 1250, h: 1350, ground: '#3d6b3f', ground2: '#35603a', accent: '#2c4f33', label: '#dff0d8' },
  { id: 'snowpass', name: 'Snowbell Pass', x: 1250, y: 0, w: 1000, h: 1150, ground: '#cfdde8', ground2: '#bccfde', accent: '#8fb0c4', label: '#274b63' },
  { id: 'mesa', name: 'Ember Mesa', x: 2250, y: 0, w: 950, h: 1250, ground: '#d99a5b', ground2: '#c98a4e', accent: '#a96a38', label: '#5a3418' },
  { id: 'harbor', name: 'Lantern Harbor', x: 0, y: 1350, w: 1150, h: 1050, ground: '#c9b183', ground2: '#bda678', accent: '#8a7a52', label: '#4a3d22' },
  { id: 'farm', name: 'Golden Farm Vale', x: 1150, y: 1150, w: 1000, h: 1250, ground: '#8fbf5e', ground2: '#7fb254', accent: '#5d8a3c', label: '#2e4d1e' },
  { id: 'marsh', name: 'Reedmist Marsh', x: 2150, y: 1250, w: 1050, h: 1150, ground: '#6f9a7d', ground2: '#628a70', accent: '#476b55', label: '#1f3d2c' },
];

export function districtAt(x, y) {
  for (const d of DISTRICTS) if (x >= d.x && x < d.x + d.w && y >= d.y && y < d.y + d.h) return d;
  return DISTRICTS[4];
}

// kind drives the drawn silhouette in render-world.js.
export const LANDMARKS = [
  { id: 'emberwatch', name: 'Emberwatch Tower', district: 'pinewood', x: 420, y: 420, kind: 'tower' },
  { id: 'mossgate', name: 'Mossgate Shrine', district: 'pinewood', x: 900, y: 760, kind: 'shrine' },
  { id: 'tallpine', name: 'Tallpine Camp', district: 'pinewood', x: 350, y: 1080, kind: 'camp' },
  { id: 'frostbell', name: 'Frostbell Chapel', district: 'snowpass', x: 1580, y: 380, kind: 'chapel' },
  { id: 'glacier', name: 'Glacier Gate', district: 'snowpass', x: 2050, y: 300, kind: 'gate' },
  { id: 'auroral', name: 'Auroral Cairn', district: 'snowpass', x: 1750, y: 820, kind: 'cairn' },
  { id: 'sunspire', name: 'Sunspire Ruin', district: 'mesa', x: 2720, y: 360, kind: 'ruin' },
  { id: 'mirage', name: 'Mirage Well', district: 'mesa', x: 2480, y: 820, kind: 'well' },
  { id: 'sailwind', name: 'Sailwind Yard', district: 'mesa', x: 2980, y: 980, kind: 'yard' },
  { id: 'quay', name: 'Lantern Quay', district: 'harbor', x: 420, y: 1760, kind: 'quay' },
  { id: 'saltmarket', name: 'Saltmarket Hall', district: 'harbor', x: 820, y: 1980, kind: 'hall' },
  { id: 'lighthouse', name: 'Tidebell Lighthouse', district: 'harbor', x: 330, y: 2220, kind: 'lighthouse' },
  { id: 'goldenmill', name: 'Goldenmill', district: 'farm', x: 1500, y: 1500, kind: 'mill' },
  { id: 'orchard', name: 'Orchard Bell', district: 'farm', x: 1920, y: 1850, kind: 'orchard' },
  { id: 'inkwell', name: 'Inkwell Farm', district: 'farm', x: 1350, y: 2060, kind: 'farm' },
  { id: 'heron', name: 'Heron Roost', district: 'marsh', x: 2550, y: 1520, kind: 'roost' },
  { id: 'mistpier', name: 'Mist Lantern Pier', district: 'marsh', x: 2850, y: 1930, kind: 'pier' },
  { id: 'sunken', name: 'Sunken Arch', district: 'marsh', x: 2350, y: 2150, kind: 'arch' },
];
export const landmarkById = (id) => LANDMARKS.find((l) => l.id === id);

// Road graph edges between landmarks; each road bends once, deterministically.
export const ROADS = [
  ['emberwatch', 'mossgate'], ['emberwatch', 'tallpine'], ['mossgate', 'tallpine'],
  ['mossgate', 'frostbell'], ['tallpine', 'quay'], ['tallpine', 'goldenmill'],
  ['frostbell', 'glacier'], ['frostbell', 'auroral'], ['glacier', 'sunspire'],
  ['auroral', 'goldenmill'], ['auroral', 'mirage'], ['sunspire', 'mirage'],
  ['mirage', 'sailwind'], ['sailwind', 'heron'], ['mirage', 'heron'],
  ['heron', 'mistpier'], ['heron', 'sunken'], ['mistpier', 'sunken'],
  ['sunken', 'orchard'], ['orchard', 'goldenmill'], ['orchard', 'heron'],
  ['goldenmill', 'inkwell'], ['inkwell', 'saltmarket'], ['saltmarket', 'quay'],
  ['quay', 'lighthouse'], ['saltmarket', 'lighthouse'], ['inkwell', 'orchard'],
];

// The river runs from the snow pass to the farm vale; a channel joins it to the marsh lake.
export const RIVER = [[2060, -40], [1920, 300], [1760, 650], [1830, 1000], [1690, 1350], [1760, 1700], [1610, 2050], [1520, 2440]];
export const CHANNEL = [[1610, 2050], [2050, 2190], [2450, 2260], [2720, 2280]];
export const LAKES = [
  { x: 2920, y: 2260, rx: 270, ry: 150, name: 'Mistmere' },
  { x: 2880, y: 2070, rx: 185, ry: 125, name: 'Pier Pond' },
  { x: 40, y: 1920, rx: 300, ry: 360, name: 'Lantern Bay' },
];

// 24 tasks: deliver a parcel between landmarks, or discover a place for the journal.
export const TASKS = [
  { kind: 'deliver', from: 'quay', to: 'goldenmill', item: 'a crate of lamp oil', coins: 40 },
  { kind: 'deliver', from: 'goldenmill', to: 'orchard', item: 'a sack of golden flour', coins: 35 },
  { kind: 'discover', from: 'orchard', to: 'inkwell', item: 'the ink-black well', coins: 30 },
  { kind: 'deliver', from: 'inkwell', to: 'saltmarket', item: 'twelve bottles of road-ink', coins: 45 },
  { kind: 'deliver', from: 'saltmarket', to: 'lighthouse', item: 'a tidebell clapper', coins: 40 },
  { kind: 'discover', from: 'lighthouse', to: 'tallpine', item: 'the tallpine fire ring', coins: 45 },
  { kind: 'deliver', from: 'tallpine', to: 'emberwatch', item: 'a bundle of signal arrows', coins: 50 },
  { kind: 'discover', from: 'emberwatch', to: 'mossgate', item: 'the moss-covered gate', coins: 45 },
  { kind: 'deliver', from: 'mossgate', to: 'frostbell', item: 'a wreath of pine and moss', coins: 60 },
  { kind: 'deliver', from: 'frostbell', to: 'glacier', item: 'a frostbell rope', coins: 55 },
  { kind: 'discover', from: 'glacier', to: 'auroral', item: 'the aurora stones', coins: 60 },
  { kind: 'deliver', from: 'auroral', to: 'mirage', item: 'a jar of snowmelt', coins: 70 },
  { kind: 'deliver', from: 'mirage', to: 'sunspire', item: 'a waterskin for the ruin watch', coins: 65 },
  { kind: 'discover', from: 'sunspire', to: 'sailwind', item: 'the sailcloth yard', coins: 60 },
  { kind: 'deliver', from: 'sailwind', to: 'heron', item: 'a roll of sailcloth', coins: 70 },
  { kind: 'discover', from: 'heron', to: 'mistpier', item: 'the mist lanterns', coins: 55 },
  { kind: 'deliver', from: 'mistpier', to: 'sunken', item: 'a lantern for the arch', coins: 60 },
  { kind: 'deliver', from: 'sunken', to: 'orchard', item: 'a basket of marsh plums', coins: 65 },
  { kind: 'deliver', from: 'orchard', to: 'heron', item: 'a crate of orchard apples', coins: 60 },
  { kind: 'discover', from: 'heron', to: 'goldenmill', item: 'the mill race', coins: 70 },
  { kind: 'deliver', from: 'goldenmill', to: 'auroral', item: 'a bag of millstone grit', coins: 80 },
  { kind: 'deliver', from: 'frostbell', to: 'mossgate', item: 'a letter sealed in ice', coins: 75 },
  { kind: 'discover', from: 'tallpine', to: 'quay', item: 'the lantern quay at dusk', coins: 50 },
  { kind: 'deliver', from: 'quay', to: 'inkwell', item: 'a barrel of cuttlefish ink', coins: 85 },
];

// Exactly 3 vehicles: a fast land cart, a river skiff, and a mesa sky-glider.
export const VEHICLES = [
  { id: 'cart', name: 'Trail Cart', kind: 'cart', x: 505, y: 1845, speed: 335, terrain: 'land', blurb: 'fast on inked roads' },
  { id: 'skiff', name: 'River Skiff', kind: 'skiff', x: 2870, y: 2005, speed: 300, terrain: 'water', blurb: 'sails river, channel and lake' },
  { id: 'glider', name: 'Sky Glider', kind: 'glider', x: 2795, y: 455, speed: 430, terrain: 'air', blurb: 'launches from Sunspire, lands anywhere' },
];

// 12 collectible waystones, one pair per district.
export const WAYSTONES = [
  [640, 300], [1080, 980], [1420, 620], [1980, 560], [2620, 620], [3050, 700],
  [620, 1560], [980, 2240], [1240, 1720], [2050, 1450], [2400, 1820], [3050, 1680],
];

export const NPCS = [
  ['Mira the Miller', 'goldenmill', '#b5522e'], ['Old Fenwick', 'mistpier', '#3e6b6b'],
  ['Sister Bell', 'frostbell', '#7a8fc4'], ['Cartwright Jo', 'quay', '#8a5a2b'],
  ['Pine Warden', 'tallpine', '#2e5d3a'], ['Salt Aunt', 'saltmarket', '#c46a8a'],
  ['Ruin Watcher', 'sunspire', '#a96a38'], ['Orchard Twins', 'orchard', '#5d8a3c'],
  ['Heron Keeper', 'heron', '#476b55'], ['Ink Maker', 'inkwell', '#3a3a5e'],
  ['Glacier Guide', 'glacier', '#5a7a94'], ['Moss Pilgrim', 'mossgate', '#4a7a4a'],
  ['Sail Mender', 'sailwind', '#b58a3c'], ['Tide Keeper', 'lighthouse', '#2b5a7a'],
];

export const WIN_TASKS = 12; // finish 12 of the 24 tasks to restore the Vale
