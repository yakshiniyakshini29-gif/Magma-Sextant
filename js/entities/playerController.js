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

export class PlayerController {
  constructor(scene, startX, startY) {
    this.scene = scene;
    this.facingAngle = 0;
    this.mineCooldown = 0;

    this.sprite = scene.physics.add.sprite(startX, startY, 'player_0');
    this.sprite.setDepth(20);
    this.sprite.setCollideWorldBounds(true);
    this.sprite.body.setSize(22, 22);
    this.sprite.body.setOffset(9, 14);

    this.glow = scene.add.image(startX, startY, 'fx_glow');
    this.glow.setTint(0x38bdf8).setAlpha(0.28).setScale(1.4).setBlendMode(window.Phaser.BlendModes.ADD).setDepth(18);

    this.targetRing = scene.add.image(0, 0, 'fx_ring').setDepth(12).setScale(0.62).setVisible(false);
  }

  stop() {
    if (this.sprite?.body) {
      this.sprite.body.setVelocity(0, 0);
    }
  }

  canWalk(px, py, mapGrid) {
    const col = Math.floor(px / TILE_SIZE);
    const row = Math.floor(py / TILE_SIZE);
    if (col < 0 || col >= MAP_COLS || row < 0 || row >= MAP_ROWS) return false;
    const t = mapGrid[row][col];
    return t !== TILES.WATER && t !== TILES.OBSIDIAN;
  }

  update(dt, moveVec, suitTier, mapGrid, nodes, nearBuilding) {
    this.mineCooldown = Math.max(0, this.mineCooldown - dt);

    const suit = SUIT_TIERS[suitTier - 1];
    const speed = 165 + (suit.speedBonus || 0);
    const vx = moveVec.x * speed;
    const vy = moveVec.y * speed;

    const nextX = this.sprite.x + vx * dt;
    const nextY = this.sprite.y + vy * dt;

    const finalVx = this.canWalk(nextX, this.sprite.y, mapGrid) ? vx : 0;
    const finalVy = this.canWalk(this.sprite.x, nextY, mapGrid) ? vy : 0;
    this.sprite.body.setVelocity(finalVx, finalVy);

    if (Math.hypot(finalVx, finalVy) > 12) {
      this.facingAngle = Math.atan2(finalVy, finalVx);
      this.sprite.play('player_walk', true);
      if (finalVx < -10) this.sprite.setFlipX(true);
      else if (finalVx > 10) this.sprite.setFlipX(false);
    } else {
      this.sprite.stop();
      this.sprite.setTexture('player_0');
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
      audio.playAlarm();
      onFeedback(node.x, node.y, `Needs Tier ${def.minToolTier} Tool!`, '#fbbf24');
      return false;
    }

    this.mineCooldown = 0.28;
    audio.playMine(node.type);

    this.scene.tweens.add({
      targets: this.sprite,
      scaleX: 1.15,
      scaleY: 0.9,
      duration: 90,
      yoyo: true
    });
    this.scene.sparkEmitter?.setParticleTint(parseInt(def.color.replace('#', '0x'), 16));
    this.scene.sparkEmitter?.emitParticleAt(node.x, node.y, 7);

    node.hp -= tool.power;
    this.scene.tweens.add({
      targets: node.sprite,
      x: node.x + 3,
      duration: 50,
      yoyo: true,
      repeat: 1
    });

    if (node.hp <= 0) {
      node.hp = 0;
      node.respawnTimer = node.type === 'water' && levelId === 3 ? 52 : 34;
      node.sprite.setAlpha(0.22).setScale(0.75);
      if (node.glow) node.glow.setVisible(false);

      const baseYield = Math.floor(Math.random() * (def.maxYield - def.minYield + 1)) + def.minYield;
      const totalYield = baseYield + (tool.yieldBonus || 0);
      const { gained, capped } = resourceMgr.add(def.resource, totalYield, true, buildings);
      audio.playCollect();

      const resMeta = RESOURCE_MAP[def.resource];
      if (capped && gained === 0) {
        onFeedback(node.x, node.y, 'Storage Full! Build Vault', '#f87171');
      } else {
        onFeedback(node.x, node.y, `+${gained} ${resMeta.name}`, resMeta.color);
      }
      return true;
    }
    return true;
  }
}
