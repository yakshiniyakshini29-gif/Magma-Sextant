const SAVE_KEY = 'g1746_magma_sextant_save_v1';

const DEFAULT_STATE = {
  unlockedLevel: 1,
  completedLevels: [],
  bestLevelStats: {},
  settings: {
    sfx: true,
    music: true,
    vibration: true,
    joystickSize: 'normal'
  },
  totals: {
    stone: 0,
    iron: 0,
    wood: 0,
    water: 0,
    crystals: 0,
    energy: 0,
    food: 0,
    buildingsConstructed: 0,
    upgradesCompleted: 0,
    timeSurvived: 0
  },
  bonusResources: {
    stone: 0,
    iron: 0,
    wood: 0,
    water: 0,
    crystals: 0,
    energy: 0,
    food: 0
  },
  activeRun: null
};

class StorageSystem {
  constructor() {
    this.data = this.load();
  }

  validateSnapshot(snap) {
    if (!snap || typeof snap !== 'object') return null;
    const lvl = Number(snap.levelId);
    if (!Number.isInteger(lvl) || lvl < 1 || lvl > 10) return null;
    if (!snap.resources || typeof snap.resources !== 'object') return null;
    if (typeof snap.health !== 'number' || snap.health <= 0) return null;
    if (typeof snap.magma !== 'number' || snap.magma >= 100) return null;
    return snap;
  }

  load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return structuredClone(DEFAULT_STATE);
      const parsed = JSON.parse(raw);
      const unlocked = Math.max(1, Math.min(10, Number(parsed.unlockedLevel) || 1));
      const completed = Array.isArray(parsed.completedLevels)
        ? [...new Set(parsed.completedLevels.filter(n => Number.isInteger(n) && n >= 1 && n <= 10))]
        : [];
      return {
        ...structuredClone(DEFAULT_STATE),
        ...parsed,
        unlockedLevel: unlocked,
        completedLevels: completed,
        settings: { ...DEFAULT_STATE.settings, ...(parsed.settings || {}) },
        totals: { ...DEFAULT_STATE.totals, ...(parsed.totals || {}) },
        bonusResources: { ...DEFAULT_STATE.bonusResources, ...(parsed.bonusResources || {}) },
        activeRun: this.validateSnapshot(parsed.activeRun)
      };
    } catch {
      return structuredClone(DEFAULT_STATE);
    }
  }

  save() {
    try {
      this.data.lastSavedAt = Date.now();
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.data));
      return true;
    } catch {
      return false;
    }
  }

  resetAll() {
    const keepSettings = { ...this.data.settings };
    this.data = structuredClone(DEFAULT_STATE);
    this.data.settings = keepSettings;
    this.save();
  }

  hasContinueData() {
    return Boolean(this.data.activeRun || this.data.unlockedLevel > 1 || this.data.completedLevels.length > 0);
  }

  getActiveRun() {
    return this.validateSnapshot(this.data.activeRun);
  }

  saveActiveRun(snapshot) {
    const valid = this.validateSnapshot(snapshot);
    if (!valid) return false;
    this.data.activeRun = valid;
    return this.save();
  }

  clearActiveRun() {
    this.data.activeRun = null;
    this.save();
  }

  recordResourceCollected(resourceId, amount) {
    if (this.data.totals[resourceId] !== undefined && Number.isFinite(amount) && amount > 0) {
      this.data.totals[resourceId] += amount;
      this.save();
    }
  }

  recordBuilding() {
    this.data.totals.buildingsConstructed += 1;
    this.save();
  }

  recordUpgrade() {
    this.data.totals.upgradesCompleted += 1;
    this.save();
  }

  recordTimeSurvived(seconds) {
    if (Number.isFinite(seconds) && seconds > 0) {
      this.data.totals.timeSurvived += Math.floor(seconds);
      this.save();
    }
  }

  completeLevel(levelId, stats, rewards = {}) {
    if (!this.data.completedLevels.includes(levelId)) {
      this.data.completedLevels.push(levelId);
    }
    if (levelId >= this.data.unlockedLevel && levelId < 10) {
      this.data.unlockedLevel = levelId + 1;
    }
    const prev = this.data.bestLevelStats[levelId];
    if (!prev || stats.elapsed < prev.elapsed) {
      this.data.bestLevelStats[levelId] = stats;
    }
    for (const [res, amt] of Object.entries(rewards)) {
      if (this.data.bonusResources[res] !== undefined) {
        this.data.bonusResources[res] = Math.min(25, Math.floor((this.data.bonusResources[res] || 0) + amt * 0.25));
      }
    }
    this.data.activeRun = null;
    this.save();
  }

  updateSettings(partial) {
    this.data.settings = { ...this.data.settings, ...partial };
    this.save();
  }
}

export const storage = new StorageSystem();
