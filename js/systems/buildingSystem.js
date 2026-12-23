import {
  TILE_SIZE,
  MAP_COLS,
  MAP_ROWS,
  TILES,
  BUILDINGS
} from '../config/constants.js';
import { audio } from './audio.js';
import { storage } from './storage.js';

export class BuildingSystem {
  constructor(scene, initialBuildings = []) {
    this.scene = scene;
    this.buildings = [];
    this.placementType = null;
    this.placementCell = null;

    this.ghostRadius = scene.add.circle(0, 0, 120, 0x38bdf8, 0.08).setStrokeStyle(1.5, 0x38bdf8, 0.45).setDepth(22).setVisible(false);
    this.ghostGrid = scene.add.rectangle(0, 0, TILE_SIZE - 2, TILE_SIZE - 2, 0x22c55e, 0.16).setStrokeStyle(2, 0x22c55e, 0.9).setDepth(23).setVisible(false);
    this.ghostSprite = scene.add.image(0, 0, 'bldg_shelter').setDepth(25).setAlpha(0.68).setVisible(false);
    this.ghostRing = scene.add.image(0, 0, 'fx_ring').setDepth(24).setScale(0.7).setVisible(false);

    for (const b of initialBuildings) {
      this.spawnBuildingSprite(b, b.constructTimer || 0);
    }
  }

  spawnBuildingSprite(bData, constructSec = 0) {
    const def = BUILDINGS[bData.type];
    const x = (bData.col + 0.5) * TILE_SIZE;
    const y = (bData.row + 0.5) * TILE_SIZE;
    const sprite = this.scene.add.image(x, y, `bldg_${bData.type}`).setDepth(14);
    if (bData.level > 1) {
      sprite.setScale(1 + (bData.level - 1) * 0.08);
    }
    if (constructSec > 0) {
      sprite.setAlpha(0.58);
    }
    const badge = this.scene.add.text(x, y - 28, constructSec > 0 ? 'BUILD 0%' : `Lv.${bData.level}`, {
      fontSize: '11px',
      fontFamily: 'system-ui, sans-serif',
      fontStyle: 'bold',
      color: '#f8fafc',
      backgroundColor: '#0f172a',
      padding: { x: 4, y: 1 }
    }).setOrigin(0.5).setDepth(22);

    const progBg = this.scene.add.rectangle(x, y + 27, 38, 5, 0x09090b, 0.85).setDepth(22).setVisible(constructSec > 0);
    const progFill = this.scene.add.rectangle(x - 18, y + 27, 36, 3, 0x34d399, 1).setOrigin(0, 0.5).setDepth(23).setVisible(constructSec > 0);

    let aura = null;
    if (bData.type === 'cooling_station') {
      aura = this.scene.add.image(x, y, 'fx_glow')
        .setTint(0x38bdf8)
        .setAlpha(constructSec > 0 ? 0.1 : 0.38)
        .setScale(1.8)
        .setBlendMode(window.Phaser.BlendModes.ADD)
        .setDepth(5);
    } else if (bData.type === 'shelter') {
      aura = this.scene.add.image(x, y, 'fx_glow')
        .setTint(0xfbbf24)
        .setAlpha(constructSec > 0 ? 0.1 : 0.32)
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
      progBg,
      progFill,
      aura,
      constructTimer: constructSec,
      constructTotal: constructSec,
      prodAccum: 0
    });
  }

  findNearest(px, py, maxDist = 76) {
    let best = null;
    let bestD = maxDist;
    for (const b of this.buildings) {
      const d = window.Phaser.Math.Distance.Between(px, py, b.x, b.y);
      if (d < bestD) {
        bestD = d;
        best = b;
      }
    }
    return best;
  }

  enterPlacementMode(buildingType) {
    if (!BUILDINGS[buildingType]) return false;
    this.placementType = buildingType;
    this.placementCell = null;
    return true;
  }

  cancelPlacementMode() {
    this.placementType = null;
    this.placementCell = null;
    this.ghostRadius.setVisible(false);
    this.ghostGrid.setVisible(false);
    this.ghostSprite.setVisible(false);
    this.ghostRing.setVisible(false);
  }

  setPlacementCellFromPointer(worldX, worldY) {
    if (!this.placementType) return;
    this.placementCell = {
      col: Math.floor(worldX / TILE_SIZE),
      row: Math.floor(worldY / TILE_SIZE)
    };
  }

  getPlacementTargetCell(playerX, playerY, facingAngle) {
    if (this.placementCell) return this.placementCell;
    return {
      col: Math.floor((playerX + Math.cos(facingAngle) * TILE_SIZE * 1.15) / TILE_SIZE),
      row: Math.floor((playerY + Math.sin(facingAngle) * TILE_SIZE * 1.15) / TILE_SIZE)
    };
  }

  getBuildValidation(col, row, playerX, playerY, mapGrid, nodes) {
    if (col < 1 || col >= MAP_COLS - 1 || row < 1 || row >= MAP_ROWS - 1) {
      return { valid: false, reason: 'Out of Bounds' };
    }
    const t = mapGrid[row][col];
    if (t === TILES.WATER || t === TILES.LAVA || t === TILES.OBSIDIAN) {
      return { valid: false, reason: 'Blocked Terrain' };
    }
    const cx = (col + 0.5) * TILE_SIZE;
    const cy = (row + 0.5) * TILE_SIZE;
    const dist = window.Phaser.Math.Distance.Between(playerX, playerY, cx, cy);
    if (dist > TILE_SIZE * 4.0) return { valid: false, reason: 'Too Far' };
    if (dist < 22) return { valid: false, reason: 'Step Back Slightly' };
    if (nodes.some(n => n.col === col && n.row === row && n.hp > 0)) {
      return { valid: false, reason: 'Resource Node Here' };
    }
    if (this.buildings.some(b => b.col === col && b.row === row)) {
      return { valid: false, reason: 'Tile Occupied' };
    }
    return { valid: true, reason: 'OK' };
  }

  isValidBuildCell(col, row, playerX, playerY, mapGrid, nodes) {
    return this.getBuildValidation(col, row, playerX, playerY, mapGrid, nodes).valid;
  }

  updateGhostPreview(playerX, playerY, facingAngle, mapGrid, nodes) {
    if (!this.placementType) {
      this.ghostRadius.setVisible(false);
      this.ghostGrid.setVisible(false);
      this.ghostSprite.setVisible(false);
      this.ghostRing.setVisible(false);
      return;
    }
    const cell = this.getPlacementTargetCell(playerX, playerY, facingAngle);
    const valid = this.isValidBuildCell(cell.col, cell.row, playerX, playerY, mapGrid, nodes);
    const gx = (cell.col + 0.5) * TILE_SIZE;
    const gy = (cell.row + 0.5) * TILE_SIZE;
    const color = valid ? 0x22c55e : 0xef4444;

    this.ghostGrid.setVisible(true).setPosition(gx, gy).setFillStyle(color, 0.16).setStrokeStyle(2, color, 0.9);
    this.ghostSprite.setVisible(true).setTexture(`bldg_${this.placementType}`).setPosition(gx, gy);
    this.ghostSprite.setTint(valid ? 0x86efac : 0xfca5a5);
    this.ghostRing.setVisible(true).setPosition(gx, gy).setTint(color);

    const def = BUILDINGS[this.placementType];
    const radius = def.coolRadius || def.shieldRadius || 0;
    if (radius > 0) {
      this.ghostRadius.setVisible(true).setPosition(gx, gy).setRadius(radius);
      this.ghostRadius.setStrokeStyle(1.5, valid ? 0x38bdf8 : 0xef4444, 0.45);
    } else {
      this.ghostRadius.setVisible(false);
    }
  }

  confirmBuild({ playerX, playerY, facingAngle, mapGrid, nodes, resourceMgr, onFeedback }) {
    if (!this.placementType) return false;
    const def = BUILDINGS[this.placementType];
    if (!resourceMgr.canAfford(def.cost)) {
      audio.playAlarm();
      onFeedback(playerX, playerY, 'Insufficient Resources!', '#f87171');
      return false;
    }
    const cell = this.getPlacementTargetCell(playerX, playerY, facingAngle);
    const check = this.getBuildValidation(cell.col, cell.row, playerX, playerY, mapGrid, nodes);
    if (!check.valid) {
      audio.playAlarm();
      onFeedback(playerX, playerY, `Cannot Build: ${check.reason}`, '#fbbf24');
      return false;
    }

    resourceMgr.spend(def.cost);
    const bData = {
      id: `${this.placementType}_${Date.now()}_${Math.floor(Math.random() * 999)}`,
      type: this.placementType,
      col: cell.col,
      row: cell.row,
      level: 1,
      hp: def.maxHp
    };
    this.spawnBuildingSprite(bData, 1.25);
    storage.recordBuilding();
    audio.playBuild();

    const bx = (cell.col + 0.5) * TILE_SIZE;
    const by = (cell.row + 0.5) * TILE_SIZE;
    this.scene.sparkEmitter?.setParticleTint(0x38bdf8);
    this.scene.sparkEmitter?.emitParticleAt(bx, by, 14);
    onFeedback(bx, by, `Constructing ${def.short}...`, '#34d399');

    this.cancelPlacementMode();
    return true;
  }

  getBuildingStats(b) {
    const def = BUILDINGS[b.type];
    const lv = b.level || 1;
    const outputMult = 1 + (lv - 1) * 0.65;
    const efficiencyMult = Math.max(0.7, 1 - (lv - 1) * 0.14);
    const radiusMult = 1 + (lv - 1) * 0.18;
    const capacity = b.type === 'storage'
      ? (lv >= 3 ? def.capacityBonus * 3 + 15 : def.capacityBonus * lv)
      : 0;

    return {
      outputMult,
      efficiencyMult,
      radiusMult,
      capacity,
      coolRadius: def.coolRadius ? Math.round(def.coolRadius * radiusMult) : 0,
      shieldRadius: def.shieldRadius ? Math.round(def.shieldRadius * radiusMult) : 0,
      energyGen: def.energyGen ? Number((def.energyGen * outputMult).toFixed(2)) : 0,
      waterGen: def.productionRate ? Number((def.productionRate * outputMult).toFixed(2)) : 0,
      magmaCool: def.magmaCoolRate ? Number((def.magmaCoolRate * outputMult).toFixed(2)) : 0,
      energyUse: def.energyUse ? Number((def.energyUse * efficiencyMult * (1 + (lv - 1) * 0.2)).toFixed(2)) : 0
    };
  }

  getUpgradeCost(b) {
    const def = BUILDINGS[b.type];
    const cost = {};
    for (const [res, amt] of Object.entries(def.upgradeCostBase)) {
      cost[res] = Math.ceil(amt * b.level);
    }
    return cost;
  }

  upgradeBuilding(b, resourceMgr, onFeedback) {
    const def = BUILDINGS[b.type];
    if (b.level >= 3) {
      if (b.hp < b.maxHp && resourceMgr.canAfford({ stone: 3, iron: 2 })) {
        resourceMgr.spend({ stone: 3, iron: 2 });
        b.hp = b.maxHp;
        audio.playBuild();
        onFeedback(b.x, b.y, 'Repaired!', '#34d399');
        return true;
      }
      onFeedback(b.x, b.y, `${def.short} Max Level!`, '#fbbf24');
      return false;
    }

    const cost = this.getUpgradeCost(b);
    if (!resourceMgr.canAfford(cost)) {
      audio.playAlarm();
      onFeedback(b.x, b.y, 'Need more resources to upgrade', '#f87171');
      return false;
    }

    resourceMgr.spend(cost);
    b.constructTimer = 0;
    b.progBg?.setVisible(false);
    b.progFill?.setVisible(false);
    b.sprite.setAlpha(1);
    b.level += 1;
    b.maxHp = Math.round(def.maxHp * (1 + (b.level - 1) * 0.65));
    b.hp = b.maxHp;
    b.badge.setText(`Lv.${b.level}`);
    b.sprite.setScale(1 + (b.level - 1) * 0.08);
    if (b.aura) {
      b.aura.setScale((b.type === 'cooling_station' ? 1.8 : 1.6) * (1 + (b.level - 1) * 0.14));
      b.aura.setAlpha(b.type === 'cooling_station' ? 0.42 : 0.36);
    }
    storage.recordUpgrade();
    audio.playUpgrade();

    this.scene.sparkEmitter?.setParticleTint(0xfbbf24);
    this.scene.sparkEmitter?.emitParticleAt(b.x, b.y, 16);
    onFeedback(b.x, b.y, `${def.short} Lv.${b.level}!`, '#fbbf24');
    return true;
  }

  update(dt, playerX, playerY, resourceMgr) {
    let netMagmaCool = 0;
    let inShelter = false;
    let nearCooler = false;

    for (const b of this.buildings) {
      if (b.constructTimer > 0) {
        b.constructTimer = Math.max(0, b.constructTimer - dt);
        const pct = Math.min(1, 1 - b.constructTimer / Math.max(0.01, b.constructTotal));
        b.progFill?.setScale(Math.max(0.05, pct), 1);
        b.badge.setText(`BUILD ${Math.round(pct * 100)}%`);
        if (b.constructTimer <= 0) {
          b.sprite.setAlpha(1);
          b.progBg?.setVisible(false);
          b.progFill?.setVisible(false);
          b.badge.setText(`Lv.${b.level}`);
          if (b.aura) b.aura.setAlpha(b.type === 'cooling_station' ? 0.38 : 0.32);
          const targetScale = 1 + (b.level - 1) * 0.08;
          this.scene.tweens.add({
            targets: b.sprite,
            scale: { from: targetScale * 1.18, to: targetScale },
            duration: 240,
            ease: 'Back.easeOut'
          });
          this.scene.sparkEmitter?.setParticleTint(0x34d399);
          this.scene.sparkEmitter?.emitParticleAt(b.x, b.y, 10);
          this.scene.showFloatingText?.(b.x, b.y - 10, `${BUILDINGS[b.type].short} Ready!`, '#34d399');
        }
        continue;
      }

      if (b.aura) {
        const baseA = b.type === 'cooling_station' ? 0.36 : 0.3;
        b.aura.setAlpha(baseA + Math.sin(this.scene.elapsed * 3.1 + b.col) * 0.08);
      }

      const stats = this.getBuildingStats(b);
      const d = window.Phaser.Math.Distance.Between(playerX, playerY, b.x, b.y);

      if (b.type === 'shelter' && d <= stats.coolRadius) {
        inShelter = true;
      }
      if (b.type === 'generator') {
        const baseScale = 1 + (b.level - 1) * 0.08;
        b.sprite.setScale(baseScale + Math.sin(this.scene.elapsed * 5.2 + b.col) * 0.025);
        b.prodAccum += stats.energyGen * dt;
        if (b.prodAccum >= 1) {
          const whole = Math.floor(b.prodAccum);
          b.prodAccum -= whole;
          const res = resourceMgr.add('energy', whole, true, this.buildings);
          if (res.gained > 0 && Math.random() < 0.35) {
            this.scene.showFloatingText?.(b.x, b.y - 10, `+${res.gained} ⚡`, '#facc15');
          }
        }
      }
      if (b.type === 'water_collector') {
        const hasNrg = (resourceMgr.resources.energy || 0) >= stats.energyUse * dt;
        if (hasNrg) resourceMgr.resources.energy -= stats.energyUse * dt;
        const rate = stats.waterGen * (hasNrg ? 1 : 0.45);
        b.prodAccum += rate * dt;
        if (b.prodAccum >= 1) {
          const whole = Math.floor(b.prodAccum);
          b.prodAccum -= whole;
          const res = resourceMgr.add('water', whole, true, this.buildings);
          if (res.gained > 0 && Math.random() < 0.45) {
            this.scene.showFloatingText?.(b.x, b.y - 10, `+${res.gained} 💧`, '#38bdf8');
          }
        }
      }
      if (b.type === 'cooling_station') {
        const nrgNeed = stats.energyUse * dt;
        if ((resourceMgr.resources.energy || 0) >= nrgNeed) {
          resourceMgr.resources.energy -= nrgNeed;
          netMagmaCool += stats.magmaCool;
          if (d <= stats.coolRadius) nearCooler = true;
        }
      }
      if (b.type === 'barrier') {
        netMagmaCool += 0.12 * b.level;
      }
    }

    return { netMagmaCool, inShelter, nearCooler };
  }

  serialize() {
    return this.buildings.map(b => ({
      id: b.id,
      type: b.type,
      col: b.col,
      row: b.row,
      level: b.level,
      hp: b.hp,
      constructTimer: b.constructTimer || 0
    }));
  }
}
