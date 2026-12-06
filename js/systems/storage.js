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

  load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return structuredClone(DEFAULT_STATE);
      const parsed = JSON.parse(raw);
      return {
        ...structuredClone(DEFAULT_STATE),
        ...parsed,
        settings: { ...DEFAULT_STATE.settings, ...(parsed.settings || {}) },
        totals: { ...DEFAULT_STATE.totals, ...(parsed.totals || {}) },
        bonusResources: { ...DEFAULT_STATE.bonusResources, ...(parsed.bonusResources || {}) }
      };
    } catch {
      return structuredClone(DEFAULT_STATE);
    }
  }

  save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore quota/storage errors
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
    return this.data.activeRun;
  }

  saveActiveRun(snapshot) {
    this.data.activeRun = snapshot;
    this.save();
  }

  clearActiveRun() {
    this.data.activeRun = null;
    this.save();
  }

  recordResourceCollected(resourceId, amount) {
    if (this.data.totals[resourceId] !== undefined) {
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
    this.data.totals.timeSurvived += Math.floor(seconds);
    this.save();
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
    // Store partial carry-over rewards (capped reasonably so progression feels rewarding without breaking difficulty)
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
