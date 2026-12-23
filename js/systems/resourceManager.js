import {
  BASE_CAPACITY,
  BUILDINGS,
  TOOL_TIERS,
  SUIT_TIERS
} from '../config/constants.js';
import { storage } from './storage.js';
import { audio } from './audio.js';

export class ResourceManager {
  constructor(levelConfig, snapshot = null) {
    if (snapshot) {
      this.resources = { ...snapshot.resources };
      this.collected = { ...snapshot.collected };
      this.toolTier = snapshot.toolTier || 1;
      this.suitTier = snapshot.suitTier || 1;
    } else {
      this.resources = { ...levelConfig.startResources };
      if (levelConfig.id > 1 && storage.data.bonusResources) {
        for (const [k, v] of Object.entries(storage.data.bonusResources)) {
          if (v > 0) this.resources[k] = (this.resources[k] || 0) + Math.min(8, v);
        }
      }
      this.collected = { stone: 0, iron: 0, wood: 0, water: 0, crystals: 0, energy: 0, food: 0 };
      this.toolTier = 1;
      this.suitTier = 1;
    }
  }

  getMaxCapacity(buildings = []) {
    let bonus = 0;
    for (const b of buildings) {
      if (b.type === 'storage') {
        bonus += b.level >= 3
          ? BUILDINGS.storage.capacityBonus * 3 + 15
          : BUILDINGS.storage.capacityBonus * b.level;
      }
    }
    return BASE_CAPACITY + bonus;
  }

  getInventorySummary(buildings = []) {
    const cap = this.getMaxCapacity(buildings);
    const keys = ['stone', 'iron', 'wood', 'water', 'crystals', 'energy', 'food'];
    let totalStored = 0;
    for (const k of keys) {
      totalStored += Math.floor(this.resources[k] || 0);
    }
    const totalCap = cap * keys.length;

    let energyGen = 0;
    let energyUse = 0;
    let waterGen = 0;
    for (const b of buildings) {
      const def = BUILDINGS[b.type];
      if (!def) continue;
      if (b.type === 'generator') energyGen += def.energyGen * b.level;
      if (b.type === 'water_collector') {
        energyUse += def.energyUse;
        waterGen += def.productionRate * b.level;
      }
      if (b.type === 'cooling_station') {
        energyUse += def.energyUse * (1 + (b.level - 1) * 0.3);
      }
    }

    return {
      cap,
      totalStored,
      totalCap,
      fillPct: Math.round((totalStored / Math.max(1, totalCap)) * 100),
      netRates: {
        energy: Number((energyGen - energyUse).toFixed(2)),
        water: Number(waterGen.toFixed(2))
      }
    };
  }

  ventCoolWithEnergy(survival) {
    if ((this.resources.energy || 0) < 4) {
      audio.playAlarm();
      return { ok: false, label: 'Need 4 Energy!', color: '#facc15' };
    }
    this.resources.energy -= 4;
    survival.temperature = Math.max(30, survival.temperature - 14);
    audio.playConsume('water');
    return { ok: true, label: '-14°C Cryo Pulse', color: '#facc15' };
  }

  canAfford(cost) {
    if (!cost) return true;
    for (const [res, amt] of Object.entries(cost)) {
      if ((this.resources[res] || 0) < amt) return false;
    }
    return true;
  }

  spend(cost) {
    if (!cost) return;
    for (const [res, amt] of Object.entries(cost)) {
      this.resources[res] = Math.max(0, (this.resources[res] || 0) - amt);
    }
  }

  add(resId, amount, countTowardObjective = true, buildings = []) {
    const cap = this.getMaxCapacity(buildings);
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

  upgradeTool() {
    if (this.toolTier >= TOOL_TIERS.length) return { ok: false, tierItem: null };
    const next = TOOL_TIERS[this.toolTier];
    if (!this.canAfford(next.cost)) {
      audio.playAlarm();
      return { ok: false, tierItem: next };
    }
    this.spend(next.cost);
    this.toolTier = next.tier;
    storage.recordUpgrade();
    audio.playUpgrade();
    return { ok: true, tierItem: next };
  }

  upgradeSuit() {
    if (this.suitTier >= SUIT_TIERS.length) return { ok: false, tierItem: null };
    const next = SUIT_TIERS[this.suitTier];
    if (!this.canAfford(next.cost)) {
      audio.playAlarm();
      return { ok: false, tierItem: next };
    }
    this.spend(next.cost);
    this.suitTier = next.tier;
    storage.recordUpgrade();
    audio.playUpgrade();
    return { ok: true, tierItem: next };
  }

  consumeWater(survival) {
    if ((this.resources.water || 0) < 2) {
      audio.playAlarm();
      return { ok: false, label: 'No Water!', color: '#38bdf8' };
    }
    this.resources.water -= 2;
    survival.temperature = Math.max(32, survival.temperature - 24);
    survival.health = Math.min(100, survival.health + 8);
    audio.playConsume('water');
    return { ok: true, label: '-24°C  +8 HP', color: '#38bdf8' };
  }

  consumeFood(survival) {
    if ((this.resources.food || 0) < 2) {
      audio.playAlarm();
      return { ok: false, label: 'No Food!', color: '#f87171' };
    }
    this.resources.food -= 2;
    survival.health = Math.min(100, survival.health + 26);
    survival.temperature = Math.max(32, survival.temperature - 5);
    audio.playConsume('food');
    return { ok: true, label: '+26 HP', color: '#34d399' };
  }
}
