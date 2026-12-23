import {
  TILE_SIZE,
  MAP_COLS,
  MAP_ROWS,
  TILES,
  NODE_TYPES,
  TOOL_TIERS,
  SUIT_TIERS,
  RESOURCE_MAP
} from '../config/constants.js';
import { audio } from '../systems/audio.js';

const SOLID_NODE_TYPES = new Set(['stone', 'iron', 'wood', 'crystals']);

export class PlayerController {
  constructor(scene, startX, startY) {
    this.scene = scene;
    this.facingAngle = 0;
    this.mineCooldown = 0;
    this.vel = { x: 0, y: 0 };
    this.currentSpeedRatio = 0;

    this.sprite = scene.physics.add.sprite(startX, startY, 'player_idle_0');
    this.sprite.setDepth(20);
    this.sprite.setCollideWorldBounds(true);
    this.sprite.body.setSize(22, 22);
    this.sprite.body.setOffset(9, 14);
    this.actionAnimLock = 0;
    this.currentAnimKey = 'player_idle';
    this.sprite.play('player_idle');

    this.glow = scene.add.image(startX, startY, 'fx_glow');
    this.glow.setTint(0x38bdf8).setAlpha(0.28).setScale(1.4).setBlendMode(window.Phaser.BlendModes.ADD).setDepth(18);

    this.targetRing = scene.add.image(0, 0, 'fx_ring').setDepth(12).setScale(0.62).setVisible(false);
  }

  playActionAnim(animKey, durationSec = 0.28) {
    if (!this.sprite || !this.scene.anims.exists(animKey)) return;
    this.actionAnimLock = Math.max(this.actionAnimLock, durationSec);
    this.currentAnimKey = animKey;
    this.sprite.play(animKey, false);
    if (animKey === 'player_hurt') {
      this.sprite.setTint(0xff6b6b);
      this.scene.time.delayedCall(260, () => {
        if (this.sprite?.active) this.sprite.clearTint();
      });
    }
  }

  stop() {
    this.vel.x = 0;
    this.vel.y = 0;
    this.currentSpeedRatio = 0;
    if (this.sprite?.body) {
      this.sprite.body.setVelocity(0, 0);
    }
    if (this.sprite?.active) {
      this.sprite.play('player_idle', true);
    }
  }

  isBlockedAtPoint(px, py, mapGrid) {
    const margin = TILE_SIZE * 0.5;
    if (
      px < margin ||
      px > MAP_COLS * TILE_SIZE - margin ||
      py < margin ||
      py > MAP_ROWS * TILE_SIZE - margin
    ) {
      return true;
    }
    const col = Math.floor(px / TILE_SIZE);
    const row = Math.floor(py / TILE_SIZE);
    if (col < 0 || col >= MAP_COLS || row < 0 || row >= MAP_ROWS) return true;
    const t = mapGrid[row][col];
    return t === TILES.WATER || t === TILES.OBSIDIAN;
  }

  canOccupy(px, py, mapGrid, buildings = [], nodes = [], curX = px, curY = py) {
    const halfW = 10;
    const footY = py + 5;
    const halfH = 8;

    const corners = [
      [px - halfW, footY - halfH],
      [px + halfW, footY - halfH],
      [px - halfW, footY + halfH],
      [px + halfW, footY + halfH]
    ];
    for (const [cx, cy] of corners) {
      if (this.isBlockedAtPoint(cx, cy, mapGrid)) return false;
    }

    // Solid building collision (allow escaping if already overlapping when placed)
    for (const b of buildings) {
      const distNew = Math.hypot(px - b.x, footY - b.y);
      const distCur = Math.hypot(curX - b.x, (curY + 5) - b.y);
      if (distNew < 21 && distNew < distCur) return false;
    }

    // Solid mineral/tree node collision
    for (const n of nodes) {
      if (n.hp <= 0 || !SOLID_NODE_TYPES.has(n.type)) continue;
      const distNew = Math.hypot(px - n.x, footY - n.y);
      const distCur = Math.hypot(curX - n.x, (curY + 5) - n.y);
      if (distNew < 17 && distNew < distCur) return false;
    }

    return true;
  }

  update(dt, moveVec, suitTier, mapGrid, nodes, nearBuilding, buildings = []) {
    this.mineCooldown = Math.max(0, this.mineCooldown - dt);
    this.actionAnimLock = Math.max(0, this.actionAnimLock - dt);

    const suit = SUIT_TIERS[suitTier - 1];
    const maxSpeed = 172 + (suit.speedBonus || 0);

    const inputMag = Math.min(1, Math.hypot(moveVec.x, moveVec.y));
    const hasInput = inputMag > 0.05;
    const targetVx = hasInput ? moveVec.x * maxSpeed : 0;
    const targetVy = hasInput ? moveVec.y * maxSpeed : 0;

    // Smooth acceleration & natural deceleration
    const rate = hasInput ? 14.0 : 17.5;
    const blend = Math.min(1, rate * dt);
    this.vel.x += (targetVx - this.vel.x) * blend;
    this.vel.y += (targetVy - this.vel.y) * blend;

    if (!hasInput && Math.hypot(this.vel.x, this.vel.y) < 5) {
      this.vel.x = 0;
      this.vel.y = 0;
    }

    const curX = this.sprite.x;
    const curY = this.sprite.y;
    const nextX = curX + this.vel.x * dt;
    const nextY = curY + this.vel.y * dt;

    let finalVx = 0;
    let finalVy = 0;

    if (this.canOccupy(nextX, curY, mapGrid, buildings, nodes, curX, curY)) {
      finalVx = this.vel.x;
    } else {
      this.vel.x = 0;
    }

    const resolvedX = finalVx !== 0 ? nextX : curX;
    if (this.canOccupy(resolvedX, nextY, mapGrid, buildings, nodes, curX, curY)) {
      finalVy = this.vel.y;
    } else {
      this.vel.y = 0;
    }

    this.sprite.body.setVelocity(finalVx, finalVy);
    const actualSpeed = Math.hypot(finalVx, finalVy);
    this.currentSpeedRatio = Math.min(1, actualSpeed / maxSpeed);

    if (actualSpeed > 10) {
      this.facingAngle = Math.atan2(finalVy, finalVx);
      if (finalVx < -10) this.sprite.setFlipX(true);
      else if (finalVx > 10) this.sprite.setFlipX(false);
    }

    // Smooth locomotion vs action animation state transitions
    if (this.actionAnimLock <= 0) {
      let desiredAnim = 'player_idle';
      if (this.currentSpeedRatio >= 0.72) desiredAnim = 'player_run';
      else if (actualSpeed > 10) desiredAnim = 'player_walk';

      if (this.currentAnimKey !== desiredAnim || !this.sprite.anims.isPlaying) {
        this.currentAnimKey = desiredAnim;
        this.sprite.play(desiredAnim, true);
      }
    }

    this.glow.setPosition(this.sprite.x, this.sprite.y);

    const nearNode = this.findNearestNode(nodes, 76);
    if (nearNode) {
      this.targetRing.setVisible(true).setPosition(nearNode.x, nearNode.y).setTint(0x38bdf8);
    } else if (nearBuilding) {
      this.targetRing.setVisible(true).setPosition(nearBuilding.x, nearBuilding.y).setTint(0xfbbf24);
    } else {
      this.targetRing.setVisible(false);
    }
  }

  findNearestNode(nodes, maxDist = 72) {
    let best = null;
    let bestD = maxDist;
    for (const n of nodes) {
      if (n.hp <= 0) continue;
      const d = window.Phaser.Math.Distance.Between(this.sprite.x, this.sprite.y, n.x, n.y);
      if (d < bestD) {
        bestD = d;
        best = n;
      }
    }
    return best;
  }

  performMine({ nodes, toolTier, levelId, resourceMgr, buildings, onFeedback }) {
    if (this.mineCooldown > 0) return false;
    const node = this.findNearestNode(nodes, 76);
    if (!node) {
      onFeedback(this.sprite.x, this.sprite.y, 'Move closer to a resource', '#94a3b8');
      return false;
    }

    const def = NODE_TYPES[node.type];
    const tool = TOOL_TIERS[toolTier - 1];

    if (tool.tier < def.minToolTier) {
      const reqTool = TOOL_TIERS[def.minToolTier - 1];
      audio.playAlarm();
      onFeedback(node.x, node.y, `Needs ${reqTool.name} (T${def.minToolTier})!`, '#fbbf24');
      return false;
    }

    const totalEnergyCost = (def.energyCost || 0) + (tool.energyPerSwing || 0);
    let lowEnergy = false;
    if (totalEnergyCost > 0) {
      if ((resourceMgr.resources.energy || 0) >= totalEnergyCost) {
        resourceMgr.spend({ energy: totalEnergyCost });
      } else {
        lowEnergy = true;
      }
    }

    const baseDelay = def.hitDelay || 0.28;
    const speedMult = tool.speedMult || 1.0;
    this.mineCooldown = (baseDelay / speedMult) * (lowEnergy ? 1.35 : 1.0);

    audio.playMine(node.type);
    this.playActionAnim('player_mine', Math.min(0.32, this.mineCooldown));

    this.scene.tweens.add({
      targets: this.sprite,
      scaleX: 1.12,
      scaleY: 0.92,
      duration: 90,
      yoyo: true
    });
    this.scene.sparkEmitter?.setParticleTint(parseInt(def.color.replace('#', '0x'), 16));
    this.scene.sparkEmitter?.emitParticleAt(node.x, node.y, node.rich ? 11 : 7);

    const damage = tool.power * (lowEnergy ? 0.6 : 1.0);
    node.hp -= damage;
    this.scene.updateNodeProgressBar?.(node);

    this.scene.tweens.add({
      targets: node.sprite,
      x: node.x + 3,
      duration: 50,
      yoyo: true,
      repeat: 1
    });

    if (lowEnergy && node.hp > 0) {
      onFeedback(this.sprite.x, this.sprite.y - 12, 'Low Energy (Slow)', '#facc15');
    }

    if (node.hp <= 0) {
      node.hp = 0;
      node.respawnTimer = node.type === 'water' && levelId === 3 ? 52 : 34;
      node.sprite.setAlpha(0.22).setScale(0.75);
      if (node.glow) node.glow.setVisible(false);
      this.scene.updateNodeProgressBar?.(node);

      this.playActionAnim('player_collect', 0.28);
      const baseYield = Math.floor(Math.random() * (def.maxYield - def.minYield + 1)) + def.minYield;
      const richBonus = node.rich ? 2 : 0;
      const totalYield = baseYield + (tool.yieldBonus || 0) + richBonus;
      const { gained, capped } = resourceMgr.add(def.resource, totalYield, true, buildings);
      audio.playCollect();

      this.scene.spawnVisualPickupArc?.(node.x, node.y, def.resource);

      let bonusMsg = '';
      if (node.rich && def.bonusResource) {
        const bAmt = def.bonusResource === 'energy' ? 3 : 1;
        const bRes = resourceMgr.add(def.bonusResource, bAmt, true, buildings);
        if (bRes.gained > 0) {
          bonusMsg = ` +${bRes.gained} ${RESOURCE_MAP[def.bonusResource].short}`;
        }
      }

      const resMeta = RESOURCE_MAP[def.resource];
      if (capped && gained === 0) {
        onFeedback(node.x, node.y, 'Storage Full! Build Vault', '#f87171');
      } else {
        const prefix = node.rich ? '★ ' : '';
        onFeedback(node.x, node.y, `${prefix}+${gained} ${resMeta.name}${bonusMsg}`, node.rich ? '#fbbf24' : resMeta.color);
      }
      return true;
    }
    return true;
  }
}
