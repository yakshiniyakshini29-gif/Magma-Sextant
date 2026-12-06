export const LEVELS = [
  {
    id: 1,
    title: 'The Forgotten Island',
    subtitle: 'Learn movement & gather survival basics',
    seed: 174601,
    difficulty: 'Easy',
    ambientTemp: 34,
    startMagma: 10,
    magmaRiseRate: 0.12,
    lavaRatio: 0.06,
    stormInterval: 0,
    nodeCounts: { wood: 14, stone: 14, iron: 4, water: 6, food: 10, crystals: 0 },
    startResources: { stone: 4, iron: 0, wood: 4, water: 15, crystals: 0, energy: 15, food: 12 },
    objectives: [
      { id: 'l1_wood', type: 'collect', resource: 'wood', target: 10, label: 'Gather 10 Wood' },
      { id: 'l1_stone', type: 'collect', resource: 'stone', target: 10, label: 'Mine 10 Stone' },
      { id: 'l1_food', type: 'collect', resource: 'food', target: 6, label: 'Forage 6 Food' }
    ],
    rewards: { stone: 12, wood: 12, food: 8 },
    tip: 'Use the left joystick (or WASD) to explore. Tap MINE near trees, rocks, and berry bushes!'
  },
  {
    id: 2,
    title: 'First Mining Operation',
    subtitle: 'Discover iron veins & upgrade your pickaxe',
    seed: 174602,
    difficulty: 'Easy',
    ambientTemp: 37,
    startMagma: 16,
    magmaRiseRate: 0.18,
    lavaRatio: 0.09,
    stormInterval: 0,
    nodeCounts: { wood: 10, stone: 14, iron: 12, water: 6, food: 8, crystals: 2 },
    startResources: { stone: 6, iron: 2, wood: 6, water: 16, crystals: 0, energy: 18, food: 12 },
    objectives: [
      { id: 'l2_iron', type: 'collect', resource: 'iron', target: 12, label: 'Mine 12 Iron Ore' },
      { id: 'l2_stone', type: 'collect', resource: 'stone', target: 12, label: 'Mine 12 Stone' },
      { id: 'l2_tool', type: 'upgrade_tool', target: 2, label: 'Craft Iron Pickaxe (Tier 2)' }
    ],
    rewards: { iron: 10, energy: 15, stone: 10 },
    tip: 'Open Bag / Upgrades to craft the Iron Pickaxe once you have 8 Stone, 8 Iron, and 4 Wood.'
  },
  {
    id: 3,
    title: 'Water Crisis',
    subtitle: 'Manage scarce water springs & stay cool',
    seed: 174603,
    difficulty: 'Normal',
    ambientTemp: 46,
    startMagma: 22,
    magmaRiseRate: 0.24,
    lavaRatio: 0.12,
    stormInterval: 0,
    nodeCounts: { wood: 12, stone: 12, iron: 10, water: 3, food: 8, crystals: 3 },
    startResources: { stone: 8, iron: 8, wood: 8, water: 8, crystals: 0, energy: 20, food: 12 },
    objectives: [
      { id: 'l3_condenser', type: 'build', building: 'water_collector', target: 1, label: 'Build 1 Water Condenser' },
      { id: 'l3_water', type: 'collect', resource: 'water', target: 14, label: 'Collect 14 Water' },
      { id: 'l3_survive', type: 'survive', target: 40, label: 'Survive Heat for 40s' }
    ],
    rewards: { water: 18, iron: 10, wood: 10 },
    tip: 'Natural springs are scarce! Tap BUILD to place a Water Condenser and drink Water if you overheat.'
  },
  {
    id: 4,
    title: 'Magma Awakening',
    subtitle: 'Contain spreading magma with cryo cooling',
    seed: 174604,
    difficulty: 'Normal',
    ambientTemp: 44,
    startMagma: 42,
    magmaRiseRate: 0.34,
    lavaRatio: 0.16,
    stormInterval: 42,
    nodeCounts: { wood: 10, stone: 15, iron: 12, water: 7, food: 8, crystals: 5 },
    startResources: { stone: 14, iron: 12, wood: 10, water: 14, crystals: 0, energy: 24, food: 12 },
    objectives: [
      { id: 'l4_cooler', type: 'build', building: 'cooling_station', target: 1, label: 'Build 1 Cryo Cooling Rig' },
      { id: 'l4_barrier', type: 'build', building: 'barrier', target: 1, label: 'Build 1 Obsidian Barrier' },
      { id: 'l4_magma', type: 'magma_below', target: 30, label: 'Cool Magma Instability <= 30%' }
    ],
    rewards: { crystals: 8, stone: 16, energy: 18 },
    tip: 'Avoid red lava tiles! Build a Cryo Cooling Rig and keep Energy stocked so it pushes Magma down.'
  },
  {
    id: 5,
    title: 'Build Your Shelter',
    subtitle: 'Establish a fortified volcanic base camp',
    seed: 174605,
    difficulty: 'Normal',
    ambientTemp: 45,
    startMagma: 28,
    magmaRiseRate: 0.32,
    lavaRatio: 0.15,
    stormInterval: 38,
    nodeCounts: { wood: 14, stone: 14, iron: 12, water: 7, food: 9, crystals: 5 },
    startResources: { stone: 12, iron: 8, wood: 12, water: 14, crystals: 2, energy: 22, food: 10 },
    objectives: [
      { id: 'l5_shelter', type: 'build', building: 'shelter', target: 1, label: 'Build 1 Thermal Shelter' },
      { id: 'l5_storage', type: 'build', building: 'storage', target: 1, label: 'Build 1 Storage Vault' },
      { id: 'l5_upgrade', type: 'upgrade_any', target: 2, label: 'Upgrade Any Building to Lv.2' }
    ],
    rewards: { iron: 14, wood: 14, food: 12 },
    tip: 'Shelters heal HP and cool you down. Walk next to a building and tap UPGRADE to raise it to Lv.2.'
  },
  {
    id: 6,
    title: 'Energy Challenge',
    subtitle: 'Power up Geo Generators to sustain cooling',
    seed: 174606,
    difficulty: 'Hard',
    ambientTemp: 46,
    startMagma: 35,
    magmaRiseRate: 0.44,
    lavaRatio: 0.17,
    stormInterval: 34,
    nodeCounts: { wood: 10, stone: 14, iron: 15, water: 7, food: 8, crystals: 7 },
    startResources: { stone: 14, iron: 14, wood: 10, water: 14, crystals: 3, energy: 8, food: 12 },
    objectives: [
      { id: 'l6_gen', type: 'build', building: 'generator', target: 2, label: 'Build 2 Geo Generators' },
      { id: 'l6_cool', type: 'build', building: 'cooling_station', target: 1, label: 'Build 1 Cryo Cooling Rig' },
      { id: 'l6_nrg', type: 'stockpile', resource: 'energy', target: 35, label: 'Hold 35 Energy in Reserve' }
    ],
    rewards: { energy: 25, crystals: 10, iron: 14 },
    tip: 'Cooling Rigs drain Energy rapidly. Build Geo Generators first so your grid never blacks out!'
  },
  {
    id: 7,
    title: 'Crystal Expedition',
    subtitle: 'Venture near lava craters for Magma Crystals',
    seed: 174607,
    difficulty: 'Hard',
    ambientTemp: 50,
    startMagma: 34,
    magmaRiseRate: 0.45,
    lavaRatio: 0.21,
    stormInterval: 32,
    nodeCounts: { wood: 10, stone: 12, iron: 14, water: 6, food: 8, crystals: 12 },
    startResources: { stone: 14, iron: 16, wood: 12, water: 16, crystals: 2, energy: 24, food: 14 },
    objectives: [
      { id: 'l7_crys', type: 'collect', resource: 'crystals', target: 10, label: 'Mine 10 Magma Crystals' },
      { id: 'l7_tool', type: 'upgrade_tool', target: 3, label: 'Craft Crystal Drill (Tier 3)' },
      { id: 'l7_suit', type: 'upgrade_suit', target: 2, label: 'Craft Heat-Weave Suit (Tier 2)' }
    ],
    rewards: { crystals: 14, iron: 18, water: 14 },
    tip: 'Magma Crystals spawn near hot craters! Upgrade to Iron Pickaxe (Tier 2) to harvest them.'
  },
  {
    id: 8,
    title: 'Volcanic Storm',
    subtitle: 'Withstand ash storms & falling magma embers',
    seed: 174608,
    difficulty: 'Hard',
    ambientTemp: 52,
    startMagma: 46,
    magmaRiseRate: 0.52,
    lavaRatio: 0.22,
    stormInterval: 22,
    nodeCounts: { wood: 10, stone: 16, iron: 14, water: 7, food: 8, crystals: 10 },
    startResources: { stone: 18, iron: 16, wood: 12, water: 16, crystals: 6, energy: 26, food: 14 },
    objectives: [
      { id: 'l8_bar', type: 'build', building: 'barrier', target: 2, label: 'Build 2 Obsidian Barriers' },
      { id: 'l8_cool', type: 'build', building: 'cooling_station', target: 2, label: 'Build 2 Cryo Cooling Rigs' },
      { id: 'l8_surv', type: 'survive', target: 65, label: 'Survive Volcanic Storms (65s)' }
    ],
    rewards: { stone: 22, crystals: 14, energy: 24 },
    tip: 'Obsidian Barriers shield nearby structures from storm damage! Keep a Shelter nearby to heal.'
  },
  {
    id: 9,
    title: 'The Final Extraction',
    subtitle: 'Harvest rare minerals under critical pressure',
    seed: 174609,
    difficulty: 'Extreme',
    ambientTemp: 54,
    startMagma: 48,
    magmaRiseRate: 0.58,
    lavaRatio: 0.24,
    stormInterval: 20,
    nodeCounts: { wood: 9, stone: 14, iron: 16, water: 6, food: 7, crystals: 14 },
    startResources: { stone: 16, iron: 14, wood: 12, water: 14, crystals: 4, energy: 22, food: 12 },
    objectives: [
      { id: 'l9_crys', type: 'collect', resource: 'crystals', target: 16, label: 'Extract 16 Magma Crystals' },
      { id: 'l9_iron', type: 'collect', resource: 'iron', target: 18, label: 'Mine 18 Iron Ore' },
      { id: 'l9_gen', type: 'build', building: 'generator', target: 2, label: 'Operate 2 Geo Generators' },
      { id: 'l9_magma', type: 'magma_below', target: 45, label: 'Hold Magma Instability <= 45%' }
    ],
    rewards: { crystals: 20, energy: 30, iron: 20 },
    tip: 'Balance extraction with cooling! Build Storage Vaults if your inventory fills up.'
  },
  {
    id: 10,
    title: 'Magma Stabilization',
    subtitle: 'Deploy the Sextant Cooling Array & save the island',
    seed: 174610,
    difficulty: 'Extreme',
    ambientTemp: 56,
    startMagma: 62,
    magmaRiseRate: 0.68,
    lavaRatio: 0.26,
    stormInterval: 18,
    nodeCounts: { wood: 10, stone: 16, iron: 16, water: 8, food: 8, crystals: 16 },
    startResources: { stone: 22, iron: 20, wood: 14, water: 18, crystals: 10, energy: 30, food: 16 },
    objectives: [
      { id: 'l10_cool', type: 'build', building: 'cooling_station', target: 3, label: 'Build 3 Cryo Cooling Rigs' },
      { id: 'l10_bar', type: 'build', building: 'barrier', target: 2, label: 'Build 2 Obsidian Barriers' },
      { id: 'l10_upcool', type: 'upgrade_building', building: 'cooling_station', target: 2, label: 'Upgrade a Cooling Rig to Lv.2' },
      { id: 'l10_stab', type: 'magma_below', target: 10, label: 'Stabilize Magma <= 10%' }
    ],
    rewards: { crystals: 50, energy: 50, stone: 50 },
    tip: 'Build Geo Generators + 3 upgraded Cryo Cooling Rigs to overpower the volcano and drop Magma to 10%!'
  }
];
