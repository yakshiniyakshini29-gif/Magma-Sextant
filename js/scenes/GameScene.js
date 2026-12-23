import {
  TILE_SIZE,
  MAP_COLS,
  MAP_ROWS,
  TILES,
  TOOL_TIERS,
  SUIT_TIERS
} from '../config/constants.js';
import { LEVELS } from '../config/levels.js';
import { generateIslandMap } from '../systems/mapGenerator.js';
import { audio } from '../systems/audio.js';
import { storage } from '../systems/storage.js';
import { ResourceManager } from '../systems/resourceManager.js';
import { CraftingSystem } from '../systems/craftingSystem.js';
import { MissionSystem } from '../systems/missionSystem.js';
import { BuildingSystem } from '../systems/buildingSystem.js';
import { SurvivalSystem } from '../systems/survivalSystem.js';
import { PlayerController } from '../entities/playerController.js';

export class GameScene extends window.Phaser.Scene {
  constructor() {
    super('GameScene');
    this.isActiveRun = false;
  }

  init(data) {
    this.launchData = data || { levelId: 1, resumeSnapshot: null };
  }

  create() {
    const snap = this.launchData.resumeSnapshot;
    const levelId = snap ? snap.levelId : (this.launchData.levelId || 1);
    this.levelConfig = LEVELS.find(l => l.id === levelId) || LEVELS[0];
    this.mapData = generateIslandMap(this.levelConfig);

    const worldW = MAP_COLS * TILE_SIZE;
    const worldH = MAP_ROWS * TILE_SIZE;
    this.physics.world.setBounds(0, 0, worldW, worldH);
    this.cameras.main.setBounds(0, 0, worldW, worldH);

    // Terrain & animations
    this.tileSprites = [];
    this.lavaTiles = [];
    this.waterTiles = [];
    this.glowSprites = [];
    this.renderMap();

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

    // Modular Game Systems
    this.resourceMgr = new ResourceManager(this.levelConfig, snap);
    this.craftingSys = new CraftingSystem();
    this.missionSys = new MissionSystem(this.levelConfig);
    this.survivalSys = new SurvivalSystem(this, this.levelConfig, snap);
    this.buildingSys = new BuildingSystem(this, snap?.buildings || []);

    // Nodes & ground pickups
    this.nodes = [];
    this.createNodes(snap ? snap.nodes : this.mapData.nodes);
    this.pickups = [];
    if (snap && Array.isArray(snap.pickups)) {
      for (const p of snap.pickups) {
        this.spawnGroundPickup(p.x, p.y, p.resourceId, p.amount);
      }
    } else {
      this.spawnInitialPickups();
    }

    // Player Controller
    const startX = snap ? snap.playerX : (this.mapData.spawnCol + 0.5) * TILE_SIZE;
    const startY = snap ? snap.playerY : (this.mapData.spawnRow + 0.5) * TILE_SIZE;
    this.playerCtrl = new PlayerController(this, startX, startY);

    // Runtime flags
    this.elapsed = snap ? snap.elapsed : 0;
    this.paused = false;
    this.ended = false;
    this.autosaveTimer = 0;
    this.lavaAnimTick = 0;
    this.lavaFrame = 0;
    this.waterAnimTick = 0;
    this.waterFrame = 0;
    this.smokeTick = 0;

    // Camera
    this.cameras.main.startFollow(this.playerCtrl.sprite, true, 0.14, 0.14);
    this.updateCameraZoom();

    // Pointer tap on map for building placement
    this.input.on('pointerdown', (pointer) => {
      if (this.paused || this.ended) return;
      if (this.buildingSys.placementType) {
        const worldPt = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
        this.buildingSys.setPlacementCellFromPointer(worldPt.x, worldPt.y);
      }
    });

    this.handleResize = () => this.updateCameraZoom();
    this.scale.on('resize', this.handleResize);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.handleResize);
      this.playerCtrl?.stop();
    });

    this.isActiveRun = true;
    this.notifyUI();
  }

  // Compatibility accessors so external callers / UI / tests interact cleanly
  get player() { return this.playerCtrl?.sprite; }
  get resources() { return this.resourceMgr.resources; }
  get collected() { return this.resourceMgr.collected; }
  get buildings() { return this.buildingSys.buildings; }
  get placementType() { return this.buildingSys.placementType; }
  get toolTier() { return this.resourceMgr.toolTier; }
  get suitTier() { return this.resourceMgr.suitTier; }
  get health() { return this.survivalSys.health; }
  set health(val) { this.survivalSys.health = val; }
  get temperature() { return this.survivalSys.temperature; }
  set temperature(val) { this.survivalSys.temperature = val; }
  get magma() { return this.survivalSys.magma; }
  set magma(val) { this.survivalSys.magma = val; }
  get mineCooldown() { return this.playerCtrl.mineCooldown; }
  set mineCooldown(val) { this.playerCtrl.mineCooldown = val; }

  updateCameraZoom() {
    if (!this.cameras || !this.cameras.main) return;
    const minDim = Math.min(this.scale.width, this.scale.height);
    let zoom = 1.18;
    if (minDim < 420) zoom = 0.95;
    else if (minDim < 650) zoom = 1.08;
    this.cameras.main.setZoom(zoom);
  }

  renderMap() {
    const { grid, cols, rows } = this.mapData;
    const tileKeys = {
      [TILES.WATER]: 'tile_water_0',
      [TILES.ASH]: 'tile_ash',
      [TILES.BASALT]: 'tile_basalt',
      [TILES.MOSS]: 'tile_moss',
      [TILES.OBSIDIAN]: 'tile_obsidian',
      [TILES.HOT_ROCK]: 'tile_hot_rock',
      [TILES.LAVA]: 'tile_lava_0'
    };

    for (let r = 0; r < rows; r++) {
      this.tileSprites[r] = [];
      for (let c = 0; c < cols; c++) {
        const t = grid[r][c];
        const x = (c + 0.5) * TILE_SIZE;
        const y = (r + 0.5) * TILE_SIZE;
        const img = this.add.image(x, y, tileKeys[t] || 'tile_ash').setDepth(1);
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
      if (n.rich) sprite.setTint(0xfef08a);

      const glow = (n.type === 'crystals' || n.rich)
        ? this.add.image(x, y, 'fx_glow')
            .setTint(n.type === 'crystals' ? 0x00e5ff : 0xfbbf24)
            .setAlpha(0.36)
            .setScale(0.95)
            .setBlendMode(window.Phaser.BlendModes.ADD)
            .setDepth(9)
        : null;

      // World-space mining progress bar (shown while damaged)
      const barBg = this.add.rectangle(x, y - 24, 34, 5, 0x09090b, 0.85).setDepth(21).setVisible(false);
      const barFill = this.add.rectangle(x - 16, y - 24, 32, 3, 0x38bdf8, 1).setOrigin(0, 0.5).setDepth(22).setVisible(false);

      const nodeObj = { ...n, x, y, sprite, glow, barBg, barFill };
      if (nodeObj.hp <= 0) {
        sprite.setAlpha(0.22).setScale(0.75);
        if (glow) glow.setVisible(false);
      } else if (nodeObj.hp < nodeObj.maxHp) {
        this.updateNodeProgressBar(nodeObj);
      }
      this.nodes.push(nodeObj);
    }
  }

  spawnInitialPickups() {
    const types = ['stone', 'wood', 'water', 'food', 'energy', 'iron'];
    if ((this.levelConfig.nodeCounts?.crystals || 0) > 0) types.push('crystals');
    let placed = 0;
    for (let i = 0; i < 40 && placed < 8; i++) {
      const col = 3 + ((this.levelConfig.seed + i * 7) % (MAP_COLS - 6));
      const row = 3 + ((this.levelConfig.seed + i * 11) % (MAP_ROWS - 6));
      const t = this.mapData.grid[row]?.[col];
      if (t !== TILES.ASH && t !== TILES.BASALT && t !== TILES.MOSS) continue;
      if (this.nodes.some(n => n.col === col && n.row === row)) continue;
      const resId = types[placed % types.length];
      this.spawnGroundPickup((col + 0.5) * TILE_SIZE, (row + 0.5) * TILE_SIZE, resId, 2);
      placed++;
    }
  }

  spawnGroundPickup(x, y, resourceId, amount = 2) {
    const sprite = this.add.image(x, y, `drop_${resourceId}`).setDepth(13);
    this.tweens.add({
      targets: sprite,
      y: y - 5,
      duration: 750,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });
    this.pickups.push({ x, y, resourceId, amount, sprite });
  }

  spawnVisualPickupArc(fromX, fromY, resourceId) {
    if (!this.player) return;
    const orb = this.add.image(fromX, fromY, `drop_${resourceId}`).setDepth(36).setScale(1.15);
    this.tweens.add({
      targets: orb,
      x: this.player.x,
      y: this.player.y - 6,
      scale: 0.65,
      duration: 280,
      ease: 'Quad.easeIn',
      onComplete: () => {
        if (orb.active) orb.destroy();
      }
    });
  }

  updatePickups(dt) {
    if (!this.player || this.pickups.length === 0) return;
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      const dist = window.Phaser.Math.Distance.Between(this.player.x, this.player.y, p.sprite.x, p.sprite.y);
      if (dist < 88) {
        const pullSpeed = 290;
        const ang = Math.atan2(this.player.y - p.sprite.y, this.player.x - p.sprite.x);
        p.sprite.x += Math.cos(ang) * pullSpeed * dt;
        p.sprite.y += Math.sin(ang) * pullSpeed * dt;
      }
      if (dist < 24) {
        const { gained, capped } = this.resourceMgr.add(p.resourceId, p.amount, true, this.buildings);
        audio.playCollect();
        this.playerCtrl?.playActionAnim('player_collect', 0.24);
        this.sparkEmitter?.setParticleTint(0x38bdf8);
        this.sparkEmitter?.emitParticleAt(this.player.x, this.player.y, 6);
        if (capped && gained === 0) {
          this.showFloatingText(this.player.x, this.player.y, 'Storage Full!', '#f87171');
        } else {
          this.showFloatingText(this.player.x, this.player.y, `+${gained} ${p.resourceId.toUpperCase()}`, '#38bdf8');
        }
        p.sprite.destroy();
        this.pickups.splice(i, 1);
        this.checkObjectives();
        this.notifyUI();
      }
    }
  }

  updateNodeProgressBar(node) {
    if (!node.barBg || !node.barFill) return;
    if (node.hp <= 0 || node.hp >= node.maxHp) {
      node.barBg.setVisible(false);
      node.barFill.setVisible(false);
      return;
    }
    const progress = window.Phaser.Math.Clamp(1 - node.hp / node.maxHp, 0.04, 1);
    node.barBg.setVisible(true);
    node.barFill.setVisible(true).setScale(progress, 1);
    node.barFill.setFillStyle(node.rich ? 0xfbbf24 : 0x38bdf8);
  }

  showFloatingText = (x, y, text, color = '#f8fafc') => {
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
  };

  getMaxCapacity() {
    return this.resourceMgr.getMaxCapacity(this.buildings);
  }

  canAfford(cost) {
    return this.resourceMgr.canAfford(cost);
  }

  findNearestNode(maxDist = 72) {
    return this.playerCtrl.findNearestNode(this.nodes, maxDist);
  }

  findNearestBuilding(maxDist = 76) {
    return this.buildingSys.findNearest(this.player.x, this.player.y, maxDist);
  }

  performMineAction() {
    if (this.paused || this.ended) return false;
    const ok = this.playerCtrl.performMine({
      nodes: this.nodes,
      toolTier: this.toolTier,
      levelId: this.levelConfig.id,
      resourceMgr: this.resourceMgr,
      buildings: this.buildings,
      onFeedback: this.showFloatingText
    });
    if (ok) {
      this.checkObjectives();
      this.notifyUI();
    }
    return ok;
  }

  performInteractAction() {
    if (this.paused || this.ended) return false;
    if (this.buildingSys.placementType) {
      return this.confirmBuild();
    }
    const nearNode = this.findNearestNode(76);
    if (nearNode) {
      return this.performMineAction();
    }
    const nearB = this.findNearestBuilding(80);
    if (nearB) {
      if (nearB.hp < nearB.maxHp || nearB.level < 3) {
        return this.upgradeBuilding(nearB);
      }
      audio.playClick();
      this.showFloatingText(nearB.x, nearB.y, `Lv.${nearB.level} (${Math.round(nearB.hp)}/${nearB.maxHp} HP)`, '#38bdf8');
      return true;
    }
    this.showFloatingText(this.player.x, this.player.y, 'Nothing nearby to interact', '#94a3b8');
    return false;
  }

  enterPlacementMode(buildingType) {
    if (this.buildingSys.enterPlacementMode(buildingType)) {
      this.notifyUI();
    }
  }

  cancelPlacementMode() {
    this.buildingSys.cancelPlacementMode();
    this.notifyUI();
  }

  confirmBuild() {
    const built = this.buildingSys.confirmBuild({
      playerX: this.player.x,
      playerY: this.player.y,
      facingAngle: this.playerCtrl.facingAngle,
      mapGrid: this.mapData.grid,
      nodes: this.nodes,
      resourceMgr: this.resourceMgr,
      onFeedback: this.showFloatingText
    });
    if (built) {
      this.playerCtrl?.playActionAnim('player_build', 0.32);
      this.checkObjectives();
      this.saveSnapshot();
      this.notifyUI();
    }
    return built;
  }

  getBuildingUpgradeCost(b) {
    return this.buildingSys.getUpgradeCost(b);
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
    const ok = this.buildingSys.upgradeBuilding(b, this.resourceMgr, this.showFloatingText);
    if (ok) {
      this.playerCtrl?.playActionAnim('player_build', 0.32);
      this.checkObjectives();
      this.saveSnapshot();
      this.notifyUI();
    }
    return ok;
  }

  upgradeTool() {
    const { ok, tierItem } = this.resourceMgr.upgradeTool();
    if (!ok) return false;
    this.showFloatingText(this.player.x, this.player.y, `${tierItem.name}!`, '#38bdf8');
    this.checkObjectives();
    this.saveSnapshot();
    this.notifyUI();
    return true;
  }

  upgradeSuit() {
    const { ok, tierItem } = this.resourceMgr.upgradeSuit();
    if (!ok) return false;
    this.showFloatingText(this.player.x, this.player.y, `${tierItem.name}!`, '#fbbf24');
    this.checkObjectives();
    this.saveSnapshot();
    this.notifyUI();
    return true;
  }

  consumeWater() {
    const res = this.resourceMgr.consumeWater(this.survivalSys);
    this.showFloatingText(this.player.x, this.player.y, res.label, res.color);
    this.notifyUI();
    return res.ok;
  }

  consumeFood() {
    const res = this.resourceMgr.consumeFood(this.survivalSys);
    this.showFloatingText(this.player.x, this.player.y, res.label, res.color);
    this.notifyUI();
    return res.ok;
  }

  ventCoolWithEnergy() {
    const res = this.resourceMgr.ventCoolWithEnergy(this.survivalSys);
    this.showFloatingText(this.player.x, this.player.y, res.label, res.color);
    this.notifyUI();
    return res.ok;
  }

  craftRecipe(recipeId) {
    const res = this.craftingSys.craft(recipeId, {
      resourceMgr: this.resourceMgr,
      survivalSys: this.survivalSys,
      buildings: this.buildings
    });
    if (res.ok) {
      this.playerCtrl?.playActionAnim('player_build', 0.28);
      this.sparkEmitter?.setParticleTint(0x38bdf8);
      this.sparkEmitter?.emitParticleAt(this.player.x, this.player.y, 10);
      this.checkObjectives();
      this.saveSnapshot();
    }
    this.showFloatingText(this.player.x, this.player.y, res.message, res.color);
    this.notifyUI();
    return res.ok;
  }

  getMissionContext() {
    return {
      collected: this.collected,
      resources: this.resources,
      buildings: this.buildings,
      toolTier: this.toolTier,
      suitTier: this.suitTier,
      magma: this.magma,
      elapsed: this.elapsed
    };
  }

  checkObjectives() {
    if (this.ended) return;
    if (this.missionSys.areAllComplete(this.getMissionContext())) {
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

    this.onGameEnd?.({
      victory: true,
      level: this.levelConfig,
      elapsed: Math.round(this.elapsed),
      rewards: this.levelConfig.rewards,
      collected: { ...this.collected }
    });
  }

  triggerGameOver(reason) {
    if (this.ended) return;
    this.ended = true;
    this.isActiveRun = false;
    audio.playGameOver();
    storage.recordTimeSurvived(this.elapsed);
    storage.clearActiveRun();
    this.onGameEnd?.({
      victory: false,
      level: this.levelConfig,
      reason,
      elapsed: Math.round(this.elapsed)
    });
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
      stormCountdown: this.survivalSys.stormCountdown,
      stormActiveTimer: this.survivalSys.stormActiveTimer,
      heatShieldTimer: this.survivalSys.heatShieldTimer,
      pickups: this.pickups.map(p => ({ x: p.x, y: p.y, resourceId: p.resourceId, amount: p.amount })),
      nodes: this.nodes.map(n => ({
        id: n.id,
        type: n.type,
        col: n.col,
        row: n.row,
        rich: Boolean(n.rich),
        hp: n.hp,
        maxHp: n.maxHp,
        respawnTimer: n.respawnTimer
      })),
      buildings: this.buildingSys.serialize()
    });
  }

  setPaused(flag) {
    this.paused = flag;
    if (flag) {
      this.playerCtrl?.stop();
      this.saveSnapshot();
    }
  }

  animateEnvironment(delta, dt) {
    this.lavaAnimTick += delta;
    if (this.lavaAnimTick >= 260) {
      this.lavaAnimTick = 0;
      this.lavaFrame = (this.lavaFrame + 1) % 4;
      for (const l of this.lavaTiles) {
        l.img.setTexture(`tile_lava_${(this.lavaFrame + l.c + l.r) % 4}`);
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

    this.smokeTick += dt;
    if (this.smokeTick >= 0.45 && this.lavaTiles.length > 0) {
      this.smokeTick = 0;
      const pick = this.lavaTiles[Math.floor(Math.random() * this.lavaTiles.length)];
      const lx = (pick.c + 0.5) * TILE_SIZE;
      const ly = (pick.r + 0.5) * TILE_SIZE;
      this.smokeEmitter.emitParticleAt(lx, ly, 1);
      if (Math.random() < 0.4) {
        this.sparkEmitter.setParticleTint(0xff7a1a);
        this.sparkEmitter.emitParticleAt(lx, ly, 1);
      }
    }

    // Pulse lava glow halos smoothly
    const pulse = 0.24 + Math.sin(this.elapsed * 2.6) * 0.1;
    for (let i = 0; i < this.glowSprites.length; i++) {
      this.glowSprites[i].setAlpha(pulse + (i % 2) * 0.05);
    }

    // Pulse crystal node glows
    for (const n of this.nodes) {
      if (n.glow && n.hp > 0) {
        n.glow.setAlpha(0.28 + Math.sin(this.elapsed * 3.4 + n.col) * 0.12);
      }
    }
  }

  update(time, delta) {
    if (this.paused || this.ended) return;
    const dt = Math.min(0.1, delta / 1000);
    this.elapsed += dt;

    this.animateEnvironment(delta, dt);

    const moveVec = this.inputSource ? this.inputSource.getMoveVector() : { x: 0, y: 0 };
    const nearBldg = this.findNearestBuilding(80);
    this.playerCtrl.update(dt, moveVec, this.suitTier, this.mapData.grid, this.nodes, nearBldg, this.buildings);
    this.updatePickups(dt);

    // Node respawns & progress bar sync
    for (const n of this.nodes) {
      if (n.hp <= 0 && n.respawnTimer > 0) {
        n.respawnTimer -= dt;
        if (n.respawnTimer <= 0) {
          n.hp = n.maxHp;
          n.sprite.setAlpha(1).setScale(1);
          if (n.glow) n.glow.setVisible(true);
          this.updateNodeProgressBar(n);
        }
      }
    }

    this.buildingSys.updateGhostPreview(
      this.player.x,
      this.player.y,
      this.playerCtrl.facingAngle,
      this.mapData.grid,
      this.nodes
    );

    const envEffects = this.buildingSys.update(dt, this.player.x, this.player.y, this.resourceMgr);
    const survivalOutcome = this.survivalSys.update(dt, {
      player: this.player,
      mapGrid: this.mapData.grid,
      buildings: this.buildings,
      suitTier: this.suitTier,
      envEffects,
      onFeedback: this.showFloatingText
    });

    if (survivalOutcome.gameOver) {
      this.triggerGameOver(survivalOutcome.reason);
      return;
    }

    const objectives = this.missionSys.getAllProgress(this.getMissionContext());
    if (objectives.length > 0 && objectives.every(o => o.progress.current >= o.progress.target)) {
      this.triggerVictory();
      return;
    }

    this.autosaveTimer += dt;
    if (this.autosaveTimer >= 8) {
      this.autosaveTimer = 0;
      this.saveSnapshot();
    }

    this.notifyUI(objectives);
  }

  notifyUI(precomputedObjectives = null) {
    this.onStateUpdate?.({
      level: this.levelConfig,
      resources: this.resources,
      maxCap: this.getMaxCapacity(),
      health: this.health,
      temperature: this.temperature,
      magma: this.magma,
      elapsed: this.elapsed,
      toolTier: this.toolTier,
      suitTier: this.suitTier,
      stormActive: this.survivalSys.stormActiveTimer > 0,
      stormCountdown: Math.max(0, Math.ceil(this.survivalSys.stormCountdown)),
      nearNode: this.findNearestNode(76),
      nearBuilding: this.findNearestBuilding(80),
      placementType: this.placementType,
      objectives: precomputedObjectives || this.missionSys.getAllProgress(this.getMissionContext())
    });
  }
}
