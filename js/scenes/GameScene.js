import {
  TILE_SIZE,
  MAP_COLS,
  MAP_ROWS,
  TILES,
  BASE_CAPACITY,
  NODE_TYPES,
  BUILDINGS,
  TOOL_TIERS,
  SUIT_TIERS,
  RESOURCE_MAP
} from '../config/constants.js';
import { LEVELS } from '../config/levels.js';
import { generateIslandMap } from '../systems/mapGenerator.js';
import { audio } from '../systems/audio.js';
import { storage } from '../systems/storage.js';

export class GameScene extends window.Phaser.Scene {
  constructor() {
    super('GameScene');
    this.isActiveRun = false;
  }

  init(data) {
    this.launchData = data || { levelId: 1, resumeSnapshot: null };
  }

  create() {
    const levelId = this.launchData.resumeSnapshot
      ? this.launchData.resumeSnapshot.levelId
      : (this.launchData.levelId || 1);
    this.levelConfig = LEVELS.find(l => l.id === levelId) || LEVELS[0];
    this.mapData = generateIslandMap(this.levelConfig);

    const worldW = MAP_COLS * TILE_SIZE;
    const worldH = MAP_ROWS * TILE_SIZE;
    this.physics.world.setBounds(0, 0, worldW, worldH);
    this.cameras.main.setBounds(0, 0, worldW, worldH);

    this.tileSprites = [];
    this.lavaTiles = [];
    this.waterTiles = [];
    this.glowSprites = [];
    this.renderMap();

    // State initialization (either fresh or resumed from snapshot)
    const snap = this.launchData.resumeSnapshot;
    if (snap) {
      this.resources = { ...snap.resources };
      this.collected = { ...snap.collected };
      this.health = snap.health;
      this.temperature = snap.temperature;
      this.magma = snap.magma;
      this.elapsed = snap.elapsed;
      this.toolTier = snap.toolTier;
      this.suitTier = snap.suitTier;
      this.stormCountdown = snap.stormCountdown ?? (this.levelConfig.stormInterval || 0);
      this.stormActiveTimer = 0;
    } else {
      this.resources = { ...this.levelConfig.startResources };
      // Add small carry-over bonus from completed missions on levels > 1
      if (this.levelConfig.id > 1 && storage.data.bonusResources) {
        for (const [k, v] of Object.entries(storage.data.bonusResources)) {
          if (v > 0) this.resources[k] = (this.resources[k] || 0) + Math.min(8, v);
        }
      }
      this.collected = { stone: 0, iron: 0, wood: 0, water: 0, crystals: 0, energy: 0, food: 0 };
      this.health = 100;
      this.temperature = this.levelConfig.ambientTemp;
      this.magma = this.levelConfig.startMagma;
      this.elapsed = 0;
      this.toolTier = 1;
      this.suitTier = 1;
      this.stormCountdown = this.levelConfig.stormInterval || 0;
      this.stormActiveTimer = 0;
    }

    this.paused = false;
    this.ended = false;
    this.placementType = null;
    this.placementCell = null;
    this.facingAngle = 0;
    this.mineCooldown = 0;
    this.autosaveTimer = 0;
    this.lavaAnimTick = 0;
    this.lavaFrame = 0;
    this.waterAnimTick = 0;
    this.waterFrame = 0;
    this.burnCooldown = 0;
    this.meteorTimer = 0;

    // Resource Nodes
    this.nodes = [];
    this.createNodes(snap ? snap.nodes : this.mapData.nodes);

    // Buildings
    this.buildings = [];
    if (snap && Array.isArray(snap.buildings)) {
      for (const b of snap.buildings) {
        this.spawnBuildingSprite(b);
      }
    }

    // Player Explorer
    const startX = snap ? snap.playerX : (this.mapData.spawnCol + 0.5) * TILE_SIZE;
    const startY = snap ? snap.playerY : (this.mapData.spawnRow + 0.5) * TILE_SIZE;
    this.player = this.physics.add.sprite(startX, startY, 'player_0');
    this.player.setDepth(20);
    this.player.setCollideWorldBounds(true);
    this.player.body.setSize(22, 22);
    this.player.body.setOffset(9, 14);

    // Explorer headlamp glow
    this.playerGlow = this.add.image(startX, startY, 'fx_glow');
    this.playerGlow.setTint(0x38bdf8).setAlpha(0.28).setScale(1.4).setBlendMode(window.Phaser.BlendModes.ADD).setDepth(18);

    // Target selection ring
    this.targetRing = this.add.image(0, 0, 'fx_ring');
    this.targetRing.setDepth(12).setScale(0.62).setVisible(false);

    // Placement ghost preview
    this.ghostSprite = this.add.image(0, 0, 'bldg_shelter');
    this.ghostSprite.setDepth(25).setAlpha(0.65).setVisible(false);
    this.ghostRing = this.add.image(0, 0, 'fx_ring');
    this.ghostRing.setDepth(24).setScale(0.7).setVisible(false);

    // Particle Emitters
    this.sparkEmitter = this.add.particles(0, 0, 'fx_spark', {
      speed: { min: 40, max: 140 },
      scale: { start: 0.9, end: 0 },
      lifespan: 380,
      blendMode: 'ADD',
      emitting: false
    }).setDepth(35);

    this.smokeEmitter = this.add.particles(0, 0, 'fx_smoke', {
      speedY: { min: -32, max: -12 },
      speedX: { min: -12, max: 12 },
      scale: { start: 0.45, end: 1.1 },
      alpha: { start: 0.45, end: 0 },
      lifespan: 1100,
      emitting: false
    }).setDepth(30);

    // Ambient crater smoke timer
    this.smokeTick = 0;

    // Camera setup
    this.cameras.main.startFollow(this.player, true, 0.14, 0.14);
    this.updateCameraZoom();

    // Pointer tap on map for building placement / inspecting
    this.input.on('pointerdown', (pointer) => {
      if (this.paused || this.ended) return;
      if (this.placementType) {
        const worldPt = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
        const col = Math.floor(worldPt.x / TILE_SIZE);
        const row = Math.floor(worldPt.y / TILE_SIZE);
        this.placementCell = { col, row };
      }
    });

    this.scale.on('resize', () => this.updateCameraZoom());

    this.isActiveRun = true;
    this.notifyUI();
  }

  updateCameraZoom() {
    if (!this.cameras || !this.cameras.main) return;
    const w = this.scale.width;
    const h = this.scale.height;
    const minDim = Math.min(w, h);
    let zoom = 1.0;
    if (minDim < 420) zoom = 0.95;
    else if (minDim < 650) zoom = 1.08;
    else zoom = 1.18;
    this.cameras.main.setZoom(zoom);
  }

  renderMap() {
    const { grid, cols, rows } = this.mapData;
    for (let r = 0; r < rows; r++) {
      this.tileSprites[r] = [];
      for (let c = 0; c < cols; c++) {
        const t = grid[r][c];
        const x = (c + 0.5) * TILE_SIZE;
        const y = (r + 0.5) * TILE_SIZE;
        let key = 'tile_ash';
        if (t === TILES.WATER) key = 'tile_water_0';
        else if (t === TILES.BASALT) key = 'tile_basalt';
        else if (t === TILES.MOSS) key = 'tile_moss';
        else if (t === TILES.OBSIDIAN) key = 'tile_obsidian';
        else if (t === TILES.HOT_ROCK) key = 'tile_hot_rock';
        else if (t === TILES.LAVA) key = 'tile_lava_0';

        const img = this.add.image(x, y, key).setDepth(1);
        this.tileSprites[r][c] = img;

        if (t === TILES.LAVA) {
          this.lavaTiles.push({ img, c, r });
          if ((c + r) % 2 === 0) {
            const glow = this.add.image(x, y, 'fx_glow')
              .setTint(0xff5500)
              .setAlpha(0.32)
              .setScale(1.15)
              .setBlendMode(window.Phaser.BlendModes.ADD)
              .setDepth(3);
            this.glowSprites.push(glow);
          }
        } else if (t === TILES.WATER) {
          this.waterTiles.push(img);
        }
      }
    }
  }

  createNodes(nodeList) {
    for (const n of nodeList) {
      const x = (n.col + 0.5) * TILE_SIZE;
      const y = (n.row + 0.5) * TILE_SIZE;
      const sprite = this.add.image(x, y, `node_${n.type}`).setDepth(10);
      let glow = null;
      if (n.type === 'crystals') {
        glow = this.add.image(x, y, 'fx_glow')
          .setTint(0x00e5ff)
          .setAlpha(0.36)
          .setScale(0.95)
          .setBlendMode(window.Phaser.BlendModes.ADD)
          .setDepth(9);
      }
      const nodeObj = {
        ...n,
        x,
        y,
        sprite,
        glow
      };
      if (nodeObj.hp <= 0) {
        sprite.setAlpha(0.22).setScale(0.75);
        if (glow) glow.setVisible(false);
      }
      this.nodes.push(nodeObj);
    }
  }

  spawnBuildingSprite(bData) {
    const def = BUILDINGS[bData.type];
    const x = (bData.col + 0.5) * TILE_SIZE;
    const y = (bData.row + 0.5) * TILE_SIZE;
    const sprite = this.add.image(x, y, `bldg_${bData.type}`).setDepth(14);
    const badge = this.add.text(x, y - 28, `Lv.${bData.level}`, {
      fontSize: '11px',
      fontFamily: 'system-ui, sans-serif',
      fontStyle: 'bold',
      color: '#f8fafc',
      backgroundColor: '#0f172a',
      padding: { x: 4, y: 1 }
    }).setOrigin(0.5).setDepth(22);

    let aura = null;
    if (bData.type === 'cooling_station') {
      aura = this.add.image(x, y, 'fx_glow')
        .setTint(0x38bdf8)
        .setAlpha(0.38)
        .setScale(1.8)
        .setBlendMode(window.Phaser.BlendModes.ADD)
        .setDepth(5);
    } else if (bData.type === 'shelter') {
      aura = this.add.image(x, y, 'fx_glow')
        .setTint(0xfbbf24)
        .setAlpha(0.32)
        .setScale(1.6)
        .setBlendMode(window.Phaser.BlendModes.ADD)
        .setDepth(5);
    }

    this.buildings.push({
      ...bData,
      x,
      y,
      maxHp: def.maxHp * bData.level,
      hp: bData.hp ?? def.maxHp * bData.level,
      sprite,
      badge,
      aura,
      prodAccum: 0
    });
  }

  getMaxCapacity() {
    let bonus = 0;
    for (const b of this.buildings) {
      if (b.type === 'storage') {
        bonus += BUILDINGS.storage.capacityBonus * b.level;
      }
    }
    return BASE_CAPACITY + bonus;
  }

  canAfford(cost) {
    if (!cost) return true;
    for (const [res, amt] of Object.entries(cost)) {
      if ((this.resources[res] || 0) < amt) return false;
    }
    return true;
  }

  spendCost(cost) {
    if (!cost) return;
    for (const [res, amt] of Object.entries(cost)) {
      this.resources[res] = Math.max(0, (this.resources[res] || 0) - amt);
    }
  }

  addResource(resId, amount, countTowardObjective = true) {
    const cap = this.getMaxCapacity();
    const before = this.resources[resId] || 0;
    const after = Math.min(cap, before + amount);
    const gained = after - before;
    this.resources[resId] = after;
    if (countTowardObjective && amount > 0) {
      this.collected[resId] = (this.collected[resId] || 0) + amount;
      storage.recordResourceCollected(resId, amount);
    }
    return { gained, capped: after >= cap && before + amount > cap };
  }

  showFloatingText(x, y, text, color = '#f8fafc') {
    const txt = this.add.text(x, y - 16, text, {
      fontSize: '13px',
      fontFamily: 'system-ui, sans-serif',
      fontStyle: 'bold',
      color,
      stroke: '#000000',
      strokeThickness: 3
    }).setOrigin(0.5).setDepth(45);

    this.tweens.add({
      targets: txt,
      y: y - 52,
      alpha: 0,
      duration: 950,
      ease: 'Cubic.easeOut',
      onComplete: () => txt.destroy()
    });
  }

  findNearestNode(maxDist = 72) {
    let best = null;
    let bestD = maxDist;
    for (const n of this.nodes) {
      if (n.hp <= 0) continue;
      const d = window.Phaser.Math.Distance.Between(this.player.x, this.player.y, n.x, n.y);
      if (d < bestD) {
        bestD = d;
        best = n;
      }
    }
    return best;
  }

  findNearestBuilding(maxDist = 76) {
    let best = null;
    let bestD = maxDist;
    for (const b of this.buildings) {
      const d = window.Phaser.Math.Distance.Between(this.player.x, this.player.y, b.x, b.y);
      if (d < bestD) {
        bestD = d;
        best = b;
      }
    }
    return best;
  }

  performMineAction() {
    if (this.paused || this.ended || this.mineCooldown > 0) return false;
    const node = this.findNearestNode(76);
    if (!node) {
      this.showFloatingText(this.player.x, this.player.y, 'Move closer to a resource', '#94a3b8');
      return false;
    }

    const def = NODE_TYPES[node.type];
    const tool = TOOL_TIERS[this.toolTier - 1];

    if (tool.tier < def.minToolTier) {
      audio.playAlarm();
      this.showFloatingText(node.x, node.y, `Needs Tier ${def.minToolTier} Tool!`, '#fbbf24');
      return false;
    }

    this.mineCooldown = 0.28;
    audio.playMine(node.type);

    // Swing animation + sparks
    this.tweens.add({
      targets: this.player,
      scaleX: 1.15,
      scaleY: 0.9,
      duration: 90,
      yoyo: true
    });
    this.sparkEmitter.setParticleTint(parseInt(def.color.replace('#', '0x'), 16));
    this.sparkEmitter.emitParticleAt(node.x, node.y, 7);

    node.hp -= tool.power;
    this.tweens.add({
      targets: node.sprite,
      x: node.x + 3,
      duration: 50,
      yoyo: true,
      repeat: 1
    });

    if (node.hp <= 0) {
      node.hp = 0;
      node.respawnTimer = node.type === 'water' && this.levelConfig.id === 3 ? 52 : 34;
      node.sprite.setAlpha(0.22).setScale(0.75);
      if (node.glow) node.glow.setVisible(false);

      const baseYield = Math.floor(Math.random() * (def.maxYield - def.minYield + 1)) + def.minYield;
      const totalYield = baseYield + (tool.yieldBonus || 0);
      const { gained, capped } = this.addResource(def.resource, totalYield, true);
      audio.playCollect();
      const resMeta = RESOURCE_MAP[def.resource];
      if (capped && gained === 0) {
        this.showFloatingText(node.x, node.y, 'Storage Full! Build Vault', '#f87171');
      } else {
        this.showFloatingText(node.x, node.y, `+${gained} ${resMeta.name}`, resMeta.color);
      }
      this.checkObjectives();
      this.notifyUI();
    }
    return true;
  }

  enterPlacementMode(buildingType) {
    if (!BUILDINGS[buildingType]) return;
    this.placementType = buildingType;
    this.placementCell = null;
    this.notifyUI();
  }

  cancelPlacementMode() {
    this.placementType = null;
    this.placementCell = null;
    this.ghostSprite.setVisible(false);
    this.ghostRing.setVisible(false);
    this.notifyUI();
  }

  getPlacementTargetCell() {
    if (this.placementCell) return this.placementCell;
    const col = Math.floor((this.player.x + Math.cos(this.facingAngle) * TILE_SIZE * 1.15) / TILE_SIZE);
    const row = Math.floor((this.player.y + Math.sin(this.facingAngle) * TILE_SIZE * 1.15) / TILE_SIZE);
    return { col, row };
  }

  isValidBuildCell(col, row) {
    if (col < 1 || col >= MAP_COLS - 1 || row < 1 || row >= MAP_ROWS - 1) return false;
    const t = this.mapData.grid[row][col];
    if (t === TILES.WATER || t === TILES.LAVA || t === TILES.OBSIDIAN) return false;
    // Distance from player <= 3.8 tiles
    const cx = (col + 0.5) * TILE_SIZE;
    const cy = (row + 0.5) * TILE_SIZE;
    if (window.Phaser.Math.Distance.Between(this.player.x, this.player.y, cx, cy) > TILE_SIZE * 4.0) return false;
    // No overlapping node or building
    if (this.nodes.some(n => n.col === col && n.row === row && n.hp > 0)) return false;
    if (this.buildings.some(b => b.col === col && b.row === row)) return false;
    return true;
  }

  confirmBuild() {
    if (!this.placementType) return false;
    const def = BUILDINGS[this.placementType];
    if (!this.canAfford(def.cost)) {
      audio.playAlarm();
      this.showFloatingText(this.player.x, this.player.y, 'Insufficient Resources!', '#f87171');
      return false;
    }
    const cell = this.getPlacementTargetCell();
    if (!this.isValidBuildCell(cell.col, cell.row)) {
      audio.playAlarm();
      this.showFloatingText(this.player.x, this.player.y, 'Invalid Build Spot!', '#fbbf24');
      return false;
    }

    this.spendCost(def.cost);
    const bData = {
      id: `${this.placementType}_${Date.now()}_${Math.floor(Math.random() * 999)}`,
      type: this.placementType,
      col: cell.col,
      row: cell.row,
      level: 1,
      hp: def.maxHp
    };
    this.spawnBuildingSprite(bData);
    storage.recordBuilding();
    audio.playBuild();
    this.sparkEmitter.setParticleTint(0x38bdf8);
    this.sparkEmitter.emitParticleAt((cell.col + 0.5) * TILE_SIZE, (cell.row + 0.5) * TILE_SIZE, 14);
    this.showFloatingText((cell.col + 0.5) * TILE_SIZE, (cell.row + 0.5) * TILE_SIZE, `Built ${def.short}!`, '#34d399');

    this.cancelPlacementMode();
    this.checkObjectives();
    this.saveSnapshot();
    this.notifyUI();
    return true;
  }

  getBuildingUpgradeCost(b) {
    const def = BUILDINGS[b.type];
    const mult = b.level;
    const cost = {};
    for (const [res, amt] of Object.entries(def.upgradeCostBase)) {
      cost[res] = Math.ceil(amt * mult);
    }
    return cost;
  }

  upgradeNearestBuilding() {
    const b = this.findNearestBuilding(80);
    if (!b) {
      this.showFloatingText(this.player.x, this.player.y, 'Stand near a building', '#94a3b8');
      return false;
    }
    return this.upgradeBuilding(b);
  }

  upgradeBuilding(b) {
    const def = BUILDINGS[b.type];
    if (b.level >= 3) {
      // Repair if damaged
      if (b.hp < b.maxHp) {
        if (this.canAfford({ stone: 3, iron: 2 })) {
          this.spendCost({ stone: 3, iron: 2 });
          b.hp = b.maxHp;
          audio.playBuild();
          this.showFloatingText(b.x, b.y, 'Repaired!', '#34d399');
          this.notifyUI();
          return true;
        }
      }
      this.showFloatingText(b.x, b.y, `${def.short} Max Level!`, '#fbbf24');
      return false;
    }
    const cost = this.getBuildingUpgradeCost(b);
    if (!this.canAfford(cost)) {
      audio.playAlarm();
      this.showFloatingText(b.x, b.y, 'Need more resources to upgrade', '#f87171');
      return false;
    }
    this.spendCost(cost);
    b.level += 1;
    b.maxHp = def.maxHp * b.level;
    b.hp = b.maxHp;
    b.badge.setText(`Lv.${b.level}`);
    b.sprite.setScale(1 + (b.level - 1) * 0.08);
    storage.recordUpgrade();
    audio.playUpgrade();
    this.sparkEmitter.setParticleTint(0xfbbf24);
    this.sparkEmitter.emitParticleAt(b.x, b.y, 16);
    this.showFloatingText(b.x, b.y, `${def.short} Lv.${b.level}!`, '#fbbf24');
    this.checkObjectives();
    this.saveSnapshot();
    this.notifyUI();
    return true;
  }

  upgradeTool() {
    if (this.toolTier >= TOOL_TIERS.length) return false;
    const next = TOOL_TIERS[this.toolTier];
    if (!this.canAfford(next.cost)) {
      audio.playAlarm();
      return false;
    }
    this.spendCost(next.cost);
    this.toolTier = next.tier;
    storage.recordUpgrade();
    audio.playUpgrade();
    this.showFloatingText(this.player.x, this.player.y, `${next.name}!`, '#38bdf8');
    this.checkObjectives();
    this.saveSnapshot();
    this.notifyUI();
    return true;
  }

  upgradeSuit() {
    if (this.suitTier >= SUIT_TIERS.length) return false;
    const next = SUIT_TIERS[this.suitTier];
    if (!this.canAfford(next.cost)) {
      audio.playAlarm();
      return false;
    }
    this.spendCost(next.cost);
    this.suitTier = next.tier;
    storage.recordUpgrade();
    audio.playUpgrade();
    this.showFloatingText(this.player.x, this.player.y, `${next.name}!`, '#fbbf24');
    this.checkObjectives();
    this.saveSnapshot();
    this.notifyUI();
    return true;
  }

  consumeWater() {
    if ((this.resources.water || 0) < 2) {
      audio.playAlarm();
      this.showFloatingText(this.player.x, this.player.y, 'No Water!', '#38bdf8');
      return false;
    }
    this.resources.water -= 2;
    this.temperature = Math.max(32, this.temperature - 24);
    this.health = Math.min(100, this.health + 8);
    audio.playConsume('water');
    this.showFloatingText(this.player.x, this.player.y, '-24°C  +8 HP', '#38bdf8');
    this.notifyUI();
    return true;
  }

  consumeFood() {
    if ((this.resources.food || 0) < 2) {
      audio.playAlarm();
      this.showFloatingText(this.player.x, this.player.y, 'No Food!', '#f87171');
      return false;
    }
    this.resources.food -= 2;
    this.health = Math.min(100, this.health + 26);
    this.temperature = Math.max(32, this.temperature - 5);
    audio.playConsume('food');
    this.showFloatingText(this.player.x, this.player.y, '+26 HP', '#34d399');
    this.notifyUI();
    return true;
  }

  getObjectiveProgress(obj) {
    switch (obj.type) {
      case 'collect':
        return { current: Math.min(obj.target, Math.floor(this.collected[obj.resource] || 0)), target: obj.target };
      case 'stockpile':
        return { current: Math.min(obj.target, Math.floor(this.resources[obj.resource] || 0)), target: obj.target };
      case 'build':
        return { current: Math.min(obj.target, this.buildings.filter(b => b.type === obj.building).length), target: obj.target };
      case 'upgrade_tool':
        return { current: Math.min(obj.target, this.toolTier), target: obj.target };
      case 'upgrade_suit':
        return { current: Math.min(obj.target, this.suitTier), target: obj.target };
      case 'upgrade_any': {
        const maxLv = this.buildings.reduce((m, b) => Math.max(m, b.level), 1);
        return { current: Math.min(obj.target, this.buildings.length > 0 ? maxLv : 0), target: obj.target };
      }
      case 'upgrade_building': {
        const maxLv = this.buildings.filter(b => b.type === obj.building).reduce((m, b) => Math.max(m, b.level), 0);
        return { current: Math.min(obj.target, maxLv), target: obj.target };
      }
      case 'magma_below':
        return { current: this.magma <= obj.target ? 1 : 0, target: 1, display: `${Math.round(this.magma)}% / <=${obj.target}%` };
      case 'survive':
        return { current: Math.min(obj.target, Math.floor(this.elapsed)), target: obj.target };
      default:
        return { current: 0, target: 1 };
    }
  }

  checkObjectives() {
    if (this.ended) return;
    const allDone = this.levelConfig.objectives.every(obj => {
      const p = this.getObjectiveProgress(obj);
      return p.current >= p.target;
    });
    if (allDone) {
      this.triggerVictory();
    }
  }

  triggerVictory() {
    if (this.ended) return;
    this.ended = true;
    this.isActiveRun = false;
    audio.playVictory();
    storage.recordTimeSurvived(this.elapsed);
    storage.completeLevel(this.levelConfig.id, {
      elapsed: Math.round(this.elapsed),
      magma: Math.round(this.magma),
      health: Math.round(this.health)
    }, this.levelConfig.rewards);

    if (typeof this.onGameEnd === 'function') {
      this.onGameEnd({
        victory: true,
        level: this.levelConfig,
        elapsed: Math.round(this.elapsed),
        rewards: this.levelConfig.rewards,
        collected: { ...this.collected }
      });
    }
  }

  triggerGameOver(reason) {
    if (this.ended) return;
    this.ended = true;
    this.isActiveRun = false;
    audio.playGameOver();
    storage.recordTimeSurvived(this.elapsed);
    storage.clearActiveRun();
    if (typeof this.onGameEnd === 'function') {
      this.onGameEnd({
        victory: false,
        level: this.levelConfig,
        reason,
        elapsed: Math.round(this.elapsed)
      });
    }
  }

  saveSnapshot() {
    if (this.ended || !this.player) return;
    storage.saveActiveRun({
      levelId: this.levelConfig.id,
      playerX: this.player.x,
      playerY: this.player.y,
      resources: { ...this.resources },
      collected: { ...this.collected },
      health: this.health,
      temperature: this.temperature,
      magma: this.magma,
      elapsed: this.elapsed,
      toolTier: this.toolTier,
      suitTier: this.suitTier,
      stormCountdown: this.stormCountdown,
      nodes: this.nodes.map(n => ({
        id: n.id,
        type: n.type,
        col: n.col,
        row: n.row,
        hp: n.hp,
        maxHp: n.maxHp,
        respawnTimer: n.respawnTimer
      })),
      buildings: this.buildings.map(b => ({
        id: b.id,
        type: b.type,
        col: b.col,
        row: b.row,
        level: b.level,
        hp: b.hp
      }))
    });
  }

  setPaused(flag) {
    this.paused = flag;
    if (flag) {
      if (this.player?.body) this.player.body.setVelocity(0, 0);
      this.saveSnapshot();
    }
  }

  spawnMeteor() {
    const offsetX = (Math.random() - 0.5) * 320;
    const offsetY = (Math.random() - 0.5) * 240;
    const tx = window.Phaser.Math.Clamp(this.player.x + offsetX, TILE_SIZE * 2, (MAP_COLS - 2) * TILE_SIZE);
    const ty = window.Phaser.Math.Clamp(this.player.y + offsetY, TILE_SIZE * 2, (MAP_ROWS - 2) * TILE_SIZE);

    const warnRing = this.add.image(tx, ty, 'fx_ring').setTint(0xef4444).setScale(0.2).setDepth(32);
    this.tweens.add({
      targets: warnRing,
      scale: 0.72,
      alpha: { from: 0.95, to: 0.35 },
      duration: 1050
    });

    const meteor = this.add.image(tx + 90, ty - 260, 'fx_meteor').setScale(1.7).setDepth(42);
    this.tweens.add({
      targets: meteor,
      x: tx,
      y: ty,
      duration: 1050,
      ease: 'Quad.easeIn',
      onComplete: () => {
        warnRing.destroy();
        meteor.destroy();
        if (this.ended) return;
        this.sparkEmitter.setParticleTint(0xff6b1a);
        this.sparkEmitter.emitParticleAt(tx, ty, 16);
        this.smokeEmitter.emitParticleAt(tx, ty, 6);
        this.cameras.main.shake(140, 0.005);

        // Damage player if inside blast
        const pDist = window.Phaser.Math.Distance.Between(this.player.x, this.player.y, tx, ty);
        if (pDist < 42) {
          this.health = Math.max(0, this.health - 14);
          this.temperature = Math.min(100, this.temperature + 10);
          this.showFloatingText(this.player.x, this.player.y, '-14 HP Meteor!', '#ef4444');
        }

        // Damage unprotected buildings
        for (const b of this.buildings) {
          const bDist = window.Phaser.Math.Distance.Between(b.x, b.y, tx, ty);
          if (bDist < 54) {
            const shielded = this.buildings.some(bar =>
              bar.type === 'barrier' &&
              window.Phaser.Math.Distance.Between(bar.x, bar.y, b.x, b.y) <= BUILDINGS.barrier.shieldRadius
            );
            const dmg = shielded ? 5 : 22;
            b.hp = Math.max(10, b.hp - dmg);
            this.showFloatingText(b.x, b.y, shielded ? 'Shielded!' : `-${dmg} HP`, shielded ? '#38bdf8' : '#f87171');
          }
        }
      }
    });
  }

  update(time, delta) {
    if (this.paused || this.ended) return;
    const dt = Math.min(0.1, delta / 1000);
    this.elapsed += dt;
    this.mineCooldown = Math.max(0, this.mineCooldown - dt);
    this.burnCooldown = Math.max(0, this.burnCooldown - dt);

    // 1. Animate lava & water tiles
    this.lavaAnimTick += delta;
    if (this.lavaAnimTick >= 260) {
      this.lavaAnimTick = 0;
      this.lavaFrame = (this.lavaFrame + 1) % 4;
      for (const l of this.lavaTiles) {
        const frameIdx = (this.lavaFrame + (l.c + l.r)) % 4;
        l.img.setTexture(`tile_lava_${frameIdx}`);
      }
    }
    this.waterAnimTick += delta;
    if (this.waterAnimTick >= 650) {
      this.waterAnimTick = 0;
      this.waterFrame = (this.waterFrame + 1) % 2;
      for (const w of this.waterTiles) {
        w.setTexture(`tile_water_${this.waterFrame}`);
      }
    }

    // Occasional smoke from lava craters
    this.smokeTick += dt;
    if (this.smokeTick >= 0.45 && this.lavaTiles.length > 0) {
      this.smokeTick = 0;
      const pick = this.lavaTiles[Math.floor(Math.random() * this.lavaTiles.length)];
      this.smokeEmitter.emitParticleAt((pick.c + 0.5) * TILE_SIZE, (pick.r + 0.5) * TILE_SIZE, 1);
    }

    // 2. Player Movement & Tile Collision
    const moveVec = this.inputSource ? this.inputSource.getMoveVector() : { x: 0, y: 0 };
    const suit = SUIT_TIERS[this.suitTier - 1];
    const speed = 165 + (suit.speedBonus || 0);

    const vx = moveVec.x * speed;
    const vy = moveVec.y * speed;

    // Predict & slide collision against solid WATER & OBSIDIAN tiles
    const nextX = this.player.x + vx * dt;
    const nextY = this.player.y + vy * dt;
    const canWalk = (px, py) => {
      const col = Math.floor(px / TILE_SIZE);
      const row = Math.floor(py / TILE_SIZE);
      if (col < 0 || col >= MAP_COLS || row < 0 || row >= MAP_ROWS) return false;
      const t = this.mapData.grid[row][col];
      if (t === TILES.WATER || t === TILES.OBSIDIAN) return false;
      return true;
    };

    let finalVx = canWalk(nextX, this.player.y) ? vx : 0;
    let finalVy = canWalk(this.player.x, nextY) ? vy : 0;
    this.player.body.setVelocity(finalVx, finalVy);

    if (Math.hypot(finalVx, finalVy) > 12) {
      this.facingAngle = Math.atan2(finalVy, finalVx);
      this.player.play('player_walk', true);
      if (finalVx < -10) this.player.setFlipX(true);
      else if (finalVx > 10) this.player.setFlipX(false);
    } else {
      this.player.stop();
      this.player.setTexture('player_0');
    }

    this.playerGlow.setPosition(this.player.x, this.player.y);

    // 3. Node Respawns
    for (const n of this.nodes) {
      if (n.hp <= 0 && n.respawnTimer > 0) {
        n.respawnTimer -= dt;
        if (n.respawnTimer <= 0) {
          n.hp = n.maxHp;
          n.sprite.setAlpha(1).setScale(1);
          if (n.glow) n.glow.setVisible(true);
        }
      }
    }

    // 4. Target Selection Highlight
    const nearNode = this.findNearestNode(76);
    const nearBldg = this.findNearestBuilding(80);
    if (nearNode) {
      this.targetRing.setVisible(true).setPosition(nearNode.x, nearNode.y).setTint(0x38bdf8);
    } else if (nearBldg) {
      this.targetRing.setVisible(true).setPosition(nearBldg.x, nearBldg.y).setTint(0xfbbf24);
    } else {
      this.targetRing.setVisible(false);
    }

    // 5. Building Placement Ghost Preview
    if (this.placementType) {
      const cell = this.getPlacementTargetCell();
      const valid = this.isValidBuildCell(cell.col, cell.row);
      const gx = (cell.col + 0.5) * TILE_SIZE;
      const gy = (cell.row + 0.5) * TILE_SIZE;
      this.ghostSprite.setVisible(true).setTexture(`bldg_${this.placementType}`).setPosition(gx, gy);
      this.ghostSprite.setTint(valid ? 0x86efac : 0xfca5a5);
      this.ghostRing.setVisible(true).setPosition(gx, gy).setTint(valid ? 0x22c55e : 0xef4444);
    } else {
      this.ghostSprite.setVisible(false);
      this.ghostRing.setVisible(false);
    }

    // 6. Building Production, Cooling & Shelter Effects
    let netMagmaCool = 0;
    let inShelter = false;
    let nearCooler = false;

    for (const b of this.buildings) {
      const def = BUILDINGS[b.type];
      const d = window.Phaser.Math.Distance.Between(this.player.x, this.player.y, b.x, b.y);

      if (b.type === 'shelter' && d <= def.coolRadius) {
        inShelter = true;
      }
      if (b.type === 'generator') {
        const gain = def.energyGen * b.level * dt;
        b.prodAccum += gain;
        if (b.prodAccum >= 1) {
          const whole = Math.floor(b.prodAccum);
          b.prodAccum -= whole;
          this.addResource('energy', whole, true);
        }
      }
      if (b.type === 'water_collector') {
        const hasNrg = (this.resources.energy || 0) >= def.energyUse * dt;
        if (hasNrg) this.resources.energy -= def.energyUse * dt;
        const rate = def.productionRate * b.level * (hasNrg ? 1 : 0.45);
        b.prodAccum += rate * dt;
        if (b.prodAccum >= 1) {
          const whole = Math.floor(b.prodAccum);
          b.prodAccum -= whole;
          this.addResource('water', whole, true);
        }
      }
      if (b.type === 'cooling_station') {
        const nrgNeed = def.energyUse * (1 + (b.level - 1) * 0.3) * dt;
        if ((this.resources.energy || 0) >= nrgNeed) {
          this.resources.energy -= nrgNeed;
          netMagmaCool += def.magmaCoolRate * b.level;
          if (d <= def.coolRadius) nearCooler = true;
        }
      }
      if (b.type === 'barrier') {
        netMagmaCool += 0.12 * b.level;
      }
    }

    // 7. Volcanic Storms
    if (this.levelConfig.stormInterval > 0) {
      if (this.stormActiveTimer > 0) {
        this.stormActiveTimer -= dt;
        this.meteorTimer -= dt;
        if (this.meteorTimer <= 0) {
          this.meteorTimer = 1.85;
          this.spawnMeteor();
        }
        if (this.stormActiveTimer <= 0) {
          this.stormCountdown = this.levelConfig.stormInterval;
        }
      } else {
        this.stormCountdown -= dt;
        if (this.stormCountdown <= 0) {
          this.stormActiveTimer = 10;
          this.meteorTimer = 0.6;
          audio.playEruption();
          this.cameras.main.shake(220, 0.006);
          this.showFloatingText(this.player.x, this.player.y - 24, 'VOLCANIC STORM!', '#ff6b1a');
        }
      }
    }

    // 8. Magma Instability & Player Temperature / Health
    const stormSurge = this.stormActiveTimer > 0 ? 0.35 : 0;
    this.magma = window.Phaser.Math.Clamp(
      this.magma + (this.levelConfig.magmaRiseRate + stormSurge - netMagmaCool) * dt,
      0,
      100
    );

    const pCol = Math.floor(this.player.x / TILE_SIZE);
    const pRow = Math.floor(this.player.y / TILE_SIZE);
    const curTile = this.mapData.grid[pRow]?.[pCol] ?? TILES.ASH;

    let targetTemp = this.levelConfig.ambientTemp + this.magma * 0.24 + (this.stormActiveTimer > 0 ? 12 : 0);
    if (curTile === TILES.HOT_ROCK) targetTemp += 24;
    if (curTile === TILES.LAVA) targetTemp += 48;
    if (inShelter) targetTemp -= 26;
    if (nearCooler) targetTemp -= 22;

    // Apply suit heat resistance above 37°C
    if (targetTemp > 37) {
      targetTemp = 37 + (targetTemp - 37) * (1 - suit.heatResist);
    }

    this.temperature += (targetTemp - this.temperature) * Math.min(1, dt * 0.55);
    this.temperature = window.Phaser.Math.Clamp(this.temperature, 28, 100);

    // Lava tile immediate burn
    if (curTile === TILES.LAVA && this.burnCooldown <= 0) {
      this.burnCooldown = 0.7;
      this.health = Math.max(0, this.health - 12);
      audio.playAlarm();
      this.showFloatingText(this.player.x, this.player.y, '-12 HP LAVA!', '#ef4444');
    }

    // Overheating & Shelter healing
    if (this.temperature >= 72) {
      const heatDmg = (this.temperature - 70) * 0.16 * dt;
      this.health = Math.max(0, this.health - heatDmg);
      if (this.temperature >= 82) audio.playAlarm();
    } else if (inShelter && this.health < 100) {
      this.health = Math.min(100, this.health + 4.2 * dt);
    }

    // 9. Lose & Win checks
    if (this.health <= 0) {
      this.triggerGameOver('Your explorer succumbed to extreme volcanic conditions.');
      return;
    }
    if (this.magma >= 100) {
      audio.playEruption();
      this.triggerGameOver('Volcanic eruption! Magma Instability reached 100%.');
      return;
    }

    this.checkObjectives();

    // 10. Auto-save & UI update
    this.autosaveTimer += dt;
    if (this.autosaveTimer >= 8) {
      this.autosaveTimer = 0;
      this.saveSnapshot();
    }

    this.notifyUI();
  }

  notifyUI() {
    if (typeof this.onStateUpdate === 'function') {
      this.onStateUpdate({
        level: this.levelConfig,
        resources: this.resources,
        maxCap: this.getMaxCapacity(),
        health: this.health,
        temperature: this.temperature,
        magma: this.magma,
        elapsed: this.elapsed,
        toolTier: this.toolTier,
        suitTier: this.suitTier,
        stormActive: this.stormActiveTimer > 0,
        stormCountdown: Math.max(0, Math.ceil(this.stormCountdown)),
        nearNode: this.findNearestNode(76),
        nearBuilding: this.findNearestBuilding(80),
        placementType: this.placementType,
        objectives: this.levelConfig.objectives.map(obj => ({
          ...obj,
          progress: this.getObjectiveProgress(obj)
        }))
      });
    }
  }
}
