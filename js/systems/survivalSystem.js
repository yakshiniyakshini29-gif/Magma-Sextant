import {
  TILE_SIZE,
  MAP_COLS,
  MAP_ROWS,
  TILES,
  BUILDINGS,
  SUIT_TIERS
} from '../config/constants.js';
import { audio } from './audio.js';

export class SurvivalSystem {
  constructor(scene, levelConfig, snapshot = null) {
    this.scene = scene;
    this.levelConfig = levelConfig;

    if (snapshot) {
      this.health = snapshot.health;
      this.temperature = snapshot.temperature;
      this.magma = snapshot.magma;
      this.stormCountdown = snapshot.stormCountdown ?? (levelConfig.stormInterval || 0);
      this.stormActiveTimer = snapshot.stormActiveTimer ?? 0;
      this.heatShieldTimer = snapshot.heatShieldTimer ?? 0;
    } else {
      this.health = 100;
      this.temperature = levelConfig.ambientTemp;
      this.magma = levelConfig.startMagma;
      this.stormCountdown = levelConfig.stormInterval || 0;
      this.stormActiveTimer = 0;
      this.heatShieldTimer = 0;
    }

    this.burnCooldown = 0;
    this.meteorTimer = 0;
  }

  spawnMeteor(player, buildings, onFeedback) {
    const offsetX = (Math.random() - 0.5) * 320;
    const offsetY = (Math.random() - 0.5) * 240;
    const tx = window.Phaser.Math.Clamp(player.x + offsetX, TILE_SIZE * 2, (MAP_COLS - 2) * TILE_SIZE);
    const ty = window.Phaser.Math.Clamp(player.y + offsetY, TILE_SIZE * 2, (MAP_ROWS - 2) * TILE_SIZE);

    const warnRing = this.scene.add.image(tx, ty, 'fx_ring').setTint(0xef4444).setScale(0.2).setDepth(32);
    this.scene.tweens.add({
      targets: warnRing,
      scale: 0.72,
      alpha: { from: 0.95, to: 0.35 },
      duration: 1050
    });

    const meteor = this.scene.add.image(tx + 90, ty - 260, 'fx_meteor').setScale(1.7).setDepth(42);
    this.scene.tweens.add({
      targets: meteor,
      x: tx,
      y: ty,
      duration: 1050,
      ease: 'Quad.easeIn',
      onComplete: () => {
        warnRing.destroy();
        meteor.destroy();
        if (this.scene.ended) return;

        this.scene.sparkEmitter?.setParticleTint(0xff6b1a);
        this.scene.sparkEmitter?.emitParticleAt(tx, ty, 16);
        this.scene.smokeEmitter?.emitParticleAt(tx, ty, 6);
        this.scene.cameras.main.shake(140, 0.005);

        const pDist = window.Phaser.Math.Distance.Between(player.x, player.y, tx, ty);
        if (pDist < 42) {
          this.health = Math.max(0, this.health - 14);
          this.temperature = Math.min(100, this.temperature + 10);
          this.scene.playerCtrl?.playActionAnim('player_hurt', 0.34);
          onFeedback(player.x, player.y, '-14 HP Meteor!', '#ef4444');
        }

        for (const b of buildings) {
          const bDist = window.Phaser.Math.Distance.Between(b.x, b.y, tx, ty);
          if (bDist < 54) {
            const shielded = buildings.some(bar =>
              bar.type === 'barrier' &&
              window.Phaser.Math.Distance.Between(bar.x, bar.y, b.x, b.y) <= BUILDINGS.barrier.shieldRadius
            );
            const dmg = shielded ? 5 : 22;
            b.hp = Math.max(10, b.hp - dmg);
            onFeedback(b.x, b.y, shielded ? 'Shielded!' : `-${dmg} HP`, shielded ? '#38bdf8' : '#f87171');
          }
        }
      }
    });
  }

  update(dt, { player, mapGrid, buildings, suitTier, envEffects, onFeedback }) {
    this.burnCooldown = Math.max(0, this.burnCooldown - dt);
    this.heatShieldTimer = Math.max(0, this.heatShieldTimer - dt);

    // Volcanic Storms
    if (this.levelConfig.stormInterval > 0) {
      if (this.stormActiveTimer > 0) {
        this.stormActiveTimer -= dt;
        this.meteorTimer -= dt;
        if (this.meteorTimer <= 0) {
          this.meteorTimer = 1.85;
          this.spawnMeteor(player, buildings, onFeedback);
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
          this.scene.cameras.main.shake(220, 0.006);
          onFeedback(player.x, player.y - 24, 'VOLCANIC STORM!', '#ff6b1a');
        }
      }
    }

    // Magma Instability
    const stormSurge = this.stormActiveTimer > 0 ? 0.35 : 0;
    this.magma = window.Phaser.Math.Clamp(
      this.magma + (this.levelConfig.magmaRiseRate + stormSurge - envEffects.netMagmaCool) * dt,
      0,
      100
    );

    // Player Temperature
    const pCol = Math.floor(player.x / TILE_SIZE);
    const pRow = Math.floor(player.y / TILE_SIZE);
    const curTile = mapGrid[pRow]?.[pCol] ?? TILES.ASH;
    const suit = SUIT_TIERS[suitTier - 1];

    let targetTemp = this.levelConfig.ambientTemp + this.magma * 0.24 + (this.stormActiveTimer > 0 ? 12 : 0);
    if (curTile === TILES.HOT_ROCK) targetTemp += 24;
    if (curTile === TILES.LAVA) targetTemp += 48;
    if (envEffects.inShelter) targetTemp -= 26;
    if (envEffects.nearCooler) targetTemp -= 22;

    if (targetTemp > 37) {
      const shieldFactor = this.heatShieldTimer > 0 ? 0.5 : 1;
      targetTemp = 37 + (targetTemp - 37) * (1 - suit.heatResist) * shieldFactor;
    }

    this.temperature += (targetTemp - this.temperature) * Math.min(1, dt * 0.55);
    this.temperature = window.Phaser.Math.Clamp(this.temperature, 28, 100);

    // Lava tile immediate burn
    if (curTile === TILES.LAVA && this.burnCooldown <= 0) {
      this.burnCooldown = 0.7;
      this.health = Math.max(0, this.health - 12);
      audio.playAlarm();
      this.scene.playerCtrl?.playActionAnim('player_hurt', 0.34);
      onFeedback(player.x, player.y, '-12 HP LAVA!', '#ef4444');
    }

    // Overheating & Shelter healing
    if (this.temperature >= 72) {
      const heatDmg = (this.temperature - 70) * 0.16 * dt;
      this.health = Math.max(0, this.health - heatDmg);
      if (this.temperature >= 82) audio.playAlarm();
    } else if (envEffects.inShelter && this.health < 100) {
      this.health = Math.min(100, this.health + 4.2 * dt);
    }

    if (this.health <= 0) {
      return { gameOver: true, reason: 'Your explorer succumbed to extreme volcanic conditions.' };
    }
    if (this.magma >= 100) {
      audio.playEruption();
      return { gameOver: true, reason: 'Volcanic eruption! Magma Instability reached 100%.' };
    }
    return { gameOver: false };
  }
}
