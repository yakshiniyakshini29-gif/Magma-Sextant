export const TILE_SIZE = 48;
export const MAP_COLS = 36;
export const MAP_ROWS = 28;

export const COLORS = {
  bgDark: '#0d090a',
  panelDark: '#171012',
  magmaOrange: '#ff6b1a',
  lavaRed: '#e62e2d',
  crystalBlue: '#38bdf8',
  crystalGlow: '#00e5ff',
  gold: '#fbbf24',
  emerald: '#34d399',
  textLight: '#f8fafc',
  textMuted: '#a1a1aa'
};

export const TILES = {
  WATER: 0,
  ASH: 1,
  BASALT: 2,
  MOSS: 3,
  OBSIDIAN: 4,
  HOT_ROCK: 5,
  LAVA: 6
};

export const RESOURCES = [
  { id: 'stone', name: 'Stone', short: 'STN', icon: '🪨', color: '#94a3b8', purpose: 'Core building & barrier material' },
  { id: 'iron', name: 'Iron', short: 'IRN', icon: '⚙️', color: '#cbd5e1', purpose: 'Machinery, generators & tool upgrades' },
  { id: 'wood', name: 'Wood', short: 'WOD', icon: '🪵', color: '#b45309', purpose: 'Shelters, storage & starter structures' },
  { id: 'water', name: 'Water', short: 'WTR', icon: '💧', color: '#38bdf8', purpose: 'Cool down body temp & power cooling rigs' },
  { id: 'crystals', name: 'Magma Crystals', short: 'CRY', icon: '💎', color: '#00e5ff', purpose: 'High-tech drills & magma stabilization' },
  { id: 'energy', name: 'Energy', short: 'NRG', icon: '⚡', color: '#facc15', purpose: 'Operates cooling stations & upgrades' },
  { id: 'food', name: 'Food', short: 'FOD', icon: '🍖', color: '#f87171', purpose: 'Restores explorer health & stamina' }
];

export const RESOURCE_MAP = Object.fromEntries(RESOURCES.map(r => [r.id, r]));

export const BASE_CAPACITY = 40;

export const NODE_TYPES = {
  stone: {
    id: 'stone',
    name: 'Basalt Boulder',
    resource: 'stone',
    minYield: 3,
    maxYield: 5,
    hp: 3,
    hitDelay: 0.28,
    energyCost: 0,
    minToolTier: 1,
    bonusResource: 'iron',
    color: '#94a3b8'
  },
  iron: {
    id: 'iron',
    name: 'Iron Vein',
    resource: 'iron',
    minYield: 2,
    maxYield: 4,
    hp: 5,
    hitDelay: 0.34,
    energyCost: 0.4,
    minToolTier: 1,
    bonusResource: 'stone',
    color: '#e2e8f0'
  },
  wood: {
    id: 'wood',
    name: 'Charwood Tree',
    resource: 'wood',
    minYield: 3,
    maxYield: 5,
    hp: 3,
    hitDelay: 0.26,
    energyCost: 0,
    minToolTier: 1,
    color: '#d97706'
  },
  water: {
    id: 'water',
    name: 'Thermal Spring',
    resource: 'water',
    minYield: 4,
    maxYield: 6,
    hp: 2,
    hitDelay: 0.22,
    energyCost: 0,
    minToolTier: 1,
    color: '#38bdf8'
  },
  crystals: {
    id: 'crystals',
    name: 'Crystal Cluster',
    resource: 'crystals',
    minYield: 2,
    maxYield: 3,
    hp: 7,
    hitDelay: 0.38,
    energyCost: 1.0,
    minToolTier: 2,
    bonusResource: 'energy',
    color: '#00e5ff'
  },
  food: {
    id: 'food',
    name: 'Ember Berry Bush',
    resource: 'food',
    minYield: 3,
    maxYield: 4,
    hp: 2,
    hitDelay: 0.22,
    energyCost: 0,
    minToolTier: 1,
    color: '#fb7185'
  }
};

export const BUILDINGS = {
  shelter: {
    id: 'shelter',
    name: 'Thermal Shelter',
    icon: '⛺',
    short: 'Shelter',
    desc: 'Safe zone that cools nearby area (-8°C/s) and restores +4 HP/s.',
    cost: { wood: 10, stone: 8 },
    maxHp: 120,
    energyUse: 0,
    coolRadius: 150,
    upgradeCostBase: { stone: 10, iron: 6, wood: 6 }
  },
  storage: {
    id: 'storage',
    name: 'Storage Vault',
    icon: '📦',
    short: 'Storage',
    desc: 'Expands max resource capacity by +35 per level.',
    cost: { wood: 8, stone: 8, iron: 4 },
    maxHp: 130,
    energyUse: 0,
    capacityBonus: 35,
    upgradeCostBase: { wood: 8, iron: 8, stone: 8 }
  },
  water_collector: {
    id: 'water_collector',
    name: 'Water Condenser',
    icon: '🚰',
    short: 'Condenser',
    desc: 'Extracts +1.2 Water every 4s. Essential during droughts.',
    cost: { wood: 6, stone: 6, iron: 6 },
    maxHp: 100,
    energyUse: 0.15,
    productionRate: 0.35,
    upgradeCostBase: { iron: 8, stone: 8, water: 4 }
  },
  generator: {
    id: 'generator',
    name: 'Geo Generator',
    icon: '🔋',
    short: 'Generator',
    desc: 'Generates +0.9 Energy/s from volcanic heat.',
    cost: { stone: 8, iron: 10, wood: 4 },
    maxHp: 110,
    energyUse: 0,
    energyGen: 0.9,
    upgradeCostBase: { iron: 10, crystals: 3, stone: 8 }
  },
  cooling_station: {
    id: 'cooling_station',
    name: 'Cryo Cooling Rig',
    icon: '❄️',
    short: 'Cooler',
    desc: 'Uses Energy (0.6/s) & Water to reduce Magma Instability and cool area.',
    cost: { stone: 10, iron: 10, water: 8, energy: 8 },
    maxHp: 130,
    energyUse: 0.6,
    magmaCoolRate: 0.65,
    coolRadius: 175,
    upgradeCostBase: { iron: 12, crystals: 5, water: 6 }
  },
  barrier: {
    id: 'barrier',
    name: 'Obsidian Barrier',
    icon: '🛡️',
    short: 'Barrier',
    desc: 'Reinforced wall that slows magma surge & shields nearby structures.',
    cost: { stone: 12, iron: 6 },
    maxHp: 220,
    energyUse: 0,
    shieldRadius: 165,
    upgradeCostBase: { stone: 14, iron: 8, crystals: 2 }
  }
};

export const BUILDING_LIST = Object.values(BUILDINGS);

export const TOOL_TIERS = [
  {
    tier: 1,
    name: 'Basalt Pick',
    power: 1,
    speedMult: 1.0,
    energyPerSwing: 0,
    yieldBonus: 0,
    desc: 'Basic starter tool. Slow on iron, cannot mine Crystals.',
    cost: null
  },
  {
    tier: 2,
    name: 'Iron Pickaxe',
    power: 2,
    speedMult: 1.15,
    energyPerSwing: 0,
    yieldBonus: 1,
    desc: 'Mines Iron & Stone 2x faster and unlocks Magma Crystal mining!',
    cost: { stone: 8, iron: 8, wood: 4 }
  },
  {
    tier: 3,
    name: 'Crystal Drill',
    power: 3.5,
    speedMult: 1.35,
    energyPerSwing: 0.4,
    yieldBonus: 2,
    desc: 'Powered drill (0.4 NRG/hit) with +35% speed & +2 yield.',
    cost: { iron: 14, crystals: 6, energy: 10 }
  },
  {
    tier: 4,
    name: 'Sextant Plasma Bore',
    power: 5,
    speedMult: 1.6,
    energyPerSwing: 0.7,
    yieldBonus: 3,
    desc: 'Master extractor (0.7 NRG/hit). +60% speed & +3 yield.',
    cost: { iron: 20, crystals: 14, energy: 20 }
  }
];

export const SUIT_TIERS = [
  {
    tier: 1,
    name: 'Explorer Vest',
    heatResist: 0,
    speedBonus: 0,
    desc: 'Standard expedition gear.',
    cost: null
  },
  {
    tier: 2,
    name: 'Heat-Weave Suit',
    heatResist: 0.25,
    speedBonus: 18,
    desc: '25% less heat buildup & +18 move speed.',
    cost: { wood: 8, iron: 8, water: 6 }
  },
  {
    tier: 3,
    name: 'Cryo-Magma Armor',
    heatResist: 0.45,
    speedBonus: 34,
    desc: '45% heat resistance & +34 move speed.',
    cost: { iron: 14, crystals: 8, water: 10 }
  },
  {
    tier: 4,
    name: 'Sextant Aegis Rig',
    heatResist: 0.65,
    speedBonus: 48,
    desc: '65% heat resistance & maximum agility.',
    cost: { iron: 20, crystals: 15, energy: 18 }
  }
];

export const CRAFT_RECIPES = [
  {
    id: 'smelt_iron',
    category: 'Building Materials',
    name: 'Smelt Iron Ingots',
    icon: '⚙️',
    desc: 'Refine basalt stone with charwood heat into +4 Iron.',
    cost: { stone: 4, wood: 2, energy: 2 },
    output: { resource: 'iron', amount: 4 }
  },
  {
    id: 'thermal_cell',
    category: 'Building Materials',
    name: 'Thermal Energy Cell',
    icon: '🔋',
    desc: 'Combust charwood and basalt dust to charge +8 Energy.',
    cost: { wood: 5, stone: 3 },
    output: { resource: 'energy', amount: 8 }
  },
  {
    id: 'condense_water',
    category: 'Cooling Components',
    name: 'Atmospheric Water Pack',
    icon: '💧',
    desc: 'Use powered condenser coils to extract +6 Water.',
    cost: { energy: 4, stone: 2 },
    output: { resource: 'water', amount: 6 }
  },
  {
    id: 'cryo_coolant',
    category: 'Cooling Components',
    name: 'Cryo Coolant Capsule',
    icon: '❄️',
    desc: 'Deploy immediately: -32°C body temp & -6% Magma Instability.',
    cost: { water: 4, crystals: 2, energy: 2 },
    output: { effect: 'cryo_coolant', tempDelta: -32, magmaDelta: -6 }
  },
  {
    id: 'heat_shield_gel',
    category: 'Protective Equipment',
    name: 'Thermal Shield Coating',
    icon: '🛡️',
    desc: '20s protective suit gel (-50% incoming heat buildup).',
    cost: { iron: 4, water: 4 },
    output: { effect: 'heat_shield', duration: 20 }
  },
  {
    id: 'med_ration',
    category: 'Survival Supplies',
    name: 'Expedition Med-Kit',
    icon: '❤️‍🩹',
    desc: 'Restores +45 HP immediately and cools body by -12°C.',
    cost: { food: 4, water: 2 },
    output: { effect: 'med_kit', hpDelta: 45, tempDelta: -12 }
  },
  {
    id: 'forage_ration',
    category: 'Survival Supplies',
    name: 'Synthesize Rations',
    icon: '🍖',
    desc: 'Process charwood sap & spring water into +4 Food.',
    cost: { wood: 5, water: 3 },
    output: { resource: 'food', amount: 4 }
  }
];
