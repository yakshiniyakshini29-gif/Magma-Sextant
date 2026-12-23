import { RESOURCES } from '../config/constants.js';
import { LEVELS } from '../config/levels.js';
import { audio } from '../systems/audio.js';
import { storage } from '../systems/storage.js';

export class MenuController {
  constructor({ touchControls, onLaunchLevel }) {
    this.touchControls = touchControls;
    this.onLaunchLevel = onLaunchLevel;
    this.deferredPrompt = null;

    this.screenMenu = document.getElementById('screen-menu');
    this.screenLevels = document.getElementById('screen-levels');
    this.screenSettings = document.getElementById('screen-settings');
    this.screenStats = document.getElementById('screen-stats');

    this.bindEvents();
    this.applySettingsToUI();
    this.refreshMainMenu();
  }

  bindEvents() {
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      this.deferredPrompt = e;
      document.getElementById('btn-install-pwa')?.classList.remove('hidden');
    });

    document.getElementById('btn-install-pwa')?.addEventListener('click', async () => {
      if (!this.deferredPrompt) return;
      this.deferredPrompt.prompt();
      await this.deferredPrompt.userChoice;
      this.deferredPrompt = null;
      document.getElementById('btn-install-pwa')?.classList.add('hidden');
    });

    document.getElementById('btn-continue').addEventListener('click', () => {
      audio.init();
      audio.playClick();
      const snap = storage.getActiveRun();
      if (snap) {
        this.onLaunchLevel(snap.levelId, snap);
      } else {
        this.onLaunchLevel(storage.data.unlockedLevel || 1, null);
      }
    });

    document.getElementById('btn-new-game').addEventListener('click', () => {
      audio.init();
      audio.playClick();
      storage.clearActiveRun();
      this.onLaunchLevel(1, null);
    });

    document.getElementById('btn-levels').addEventListener('click', () => {
      audio.init();
      audio.playClick();
      this.renderLevelsGrid();
      this.screenLevels.classList.remove('hidden');
    });

    document.getElementById('btn-stats').addEventListener('click', () => {
      audio.init();
      audio.playClick();
      this.renderStats();
      this.screenStats.classList.remove('hidden');
    });

    document.getElementById('btn-settings').addEventListener('click', () => {
      this.openSettings();
    });

    document.getElementById('opt-sfx').addEventListener('change', (e) => {
      storage.updateSettings({ sfx: e.target.checked });
      audio.setSettings({ sfx: e.target.checked });
      if (e.target.checked) audio.playClick();
    });

    document.getElementById('opt-music').addEventListener('change', (e) => {
      storage.updateSettings({ music: e.target.checked });
      audio.setSettings({ music: e.target.checked });
    });

    document.getElementById('opt-vibe').addEventListener('change', (e) => {
      storage.updateSettings({ vibration: e.target.checked });
      this.touchControls.vibrate(20);
    });

    document.getElementById('opt-joy-size').addEventListener('change', (e) => {
      storage.updateSettings({ joystickSize: e.target.value });
      this.applySettingsToUI();
    });

    document.getElementById('btn-reset-save').addEventListener('click', () => {
      audio.playClick();
      if (confirm('Reset all unlocked levels and resource statistics?')) {
        storage.resetAll();
        this.refreshMainMenu();
        this.screenSettings.classList.add('hidden');
      }
    });
  }

  openSettings() {
    audio.init();
    audio.playClick();
    this.screenSettings.classList.remove('hidden');
  }

  showMainMenu() {
    this.refreshMainMenu();
    this.screenMenu.classList.remove('hidden');
  }

  hideMainMenu() {
    this.screenMenu.classList.add('hidden');
  }

  applySettingsToUI() {
    const s = storage.data.settings;
    document.getElementById('opt-sfx').checked = s.sfx;
    document.getElementById('opt-music').checked = s.music;
    document.getElementById('opt-vibe').checked = s.vibration;
    document.getElementById('opt-joy-size').value = s.joystickSize;
    audio.setSettings({ sfx: s.sfx, music: s.music });

    document.getElementById('joy-base').classList.toggle('large', s.joystickSize === 'large');
  }

  refreshMainMenu() {
    const btnCont = document.getElementById('btn-continue');
    btnCont.disabled = !storage.hasContinueData();
    const snap = storage.getActiveRun();
    if (snap) {
      btnCont.textContent = `▶ Resume Sector ${snap.levelId}`;
    } else if (storage.data.unlockedLevel > 1) {
      btnCont.textContent = `▶ Continue (Sector ${storage.data.unlockedLevel})`;
    } else {
      btnCont.textContent = '▶ Continue Expedition';
    }
  }

  renderLevelsGrid() {
    const grid = document.getElementById('levels-grid');
    grid.innerHTML = '';
    const unlocked = storage.data.unlockedLevel;
    const completed = storage.data.completedLevels;

    for (const lvl of LEVELS) {
      const isUnlocked = lvl.id <= unlocked;
      const isDone = completed.includes(lvl.id);
      const best = storage.data.bestLevelStats[lvl.id];

      const card = document.createElement('div');
      card.className = `level-card ${isDone ? 'completed' : isUnlocked ? 'unlocked' : 'locked'}`;
      card.innerHTML = `
        <div class="level-top">
          <span>SECTOR ${lvl.id} • ${lvl.difficulty.toUpperCase()}</span>
          <span>${isDone ? '✅ CLEARED' : isUnlocked ? '🔓 READY' : '🔒 LOCKED'}</span>
        </div>
        <h3>${lvl.title}</h3>
        <p>${lvl.subtitle}</p>
        ${best ? `<small style="color:#34d399">Best: ${best.elapsed}s • Magma ${best.magma}%</small>` : ''}
        <button class="${isUnlocked ? 'btn-primary' : 'btn-secondary'} small" ${isUnlocked ? '' : 'disabled'}>
          ${isUnlocked ? '▶ Deploy' : 'Locked'}
        </button>
      `;
      if (isUnlocked) {
        card.querySelector('button').addEventListener('click', () => {
          audio.playClick();
          storage.clearActiveRun();
          this.onLaunchLevel(lvl.id, null);
        });
      }
      grid.appendChild(card);
    }
  }

  renderStats() {
    const wrap = document.getElementById('stats-content');
    const t = storage.data.totals;
    const items = [
      ...RESOURCES.map(r => ({ label: `${r.icon} ${r.name} Collected`, val: Math.floor(t[r.id] || 0) })),
      { label: '🏗️ Buildings Constructed', val: t.buildingsConstructed || 0 },
      { label: '⬆️ Upgrades Completed', val: t.upgradesCompleted || 0 },
      { label: '⏱️ Total Survival Time', val: `${t.timeSurvived || 0}s` },
      { label: '🏆 Sectors Cleared', val: `${storage.data.completedLevels.length} / 10` }
    ];
    wrap.innerHTML = items.map(i => `
      <div class="info-card">
        <h4><span>${i.label}</span><strong style="color:#38bdf8">${i.val}</strong></h4>
      </div>
    `).join('');
  }
}
