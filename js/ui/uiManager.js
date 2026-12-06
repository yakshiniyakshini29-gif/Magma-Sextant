import {
  RESOURCES,
  RESOURCE_MAP,
  BUILDING_LIST,
  BUILDINGS,
  TOOL_TIERS,
  SUIT_TIERS,
  NODE_TYPES,
  TILES,
  MAP_COLS,
  MAP_ROWS,
  TILE_SIZE
} from '../config/constants.js';
import { LEVELS } from '../config/levels.js';
import { audio } from '../systems/audio.js';
import { storage } from '../systems/storage.js';

export class UIManager {
  constructor(game, touchControls) {
    this.game = game;
    this.touchControls = touchControls;
    this.lastHudTick = 0;
    this.deferredPrompt = null;
    this.currentState = null;

    this.cacheEls();
    this.initResourceBar();
    this.bindEvents();
    this.applySettingsToUI();
    this.refreshMainMenu();
  }

  cacheEls() {
    this.hud = document.getElementById('hud');
    this.screenMenu = document.getElementById('screen-menu');
    this.screenLevels = document.getElementById('screen-levels');
    this.screenSettings = document.getElementById('screen-settings');
    this.screenStats = document.getElementById('screen-stats');
    this.modalInv = document.getElementById('modal-inventory');
    this.modalBuild = document.getElementById('modal-build');
    this.modalMap = document.getElementById('modal-map');
    this.modalPause = document.getElementById('modal-pause');
    this.modalEnd = document.getElementById('modal-end');

    this.barHealth = document.getElementById('bar-health');
    this.txtHealth = document.getElementById('txt-health');
    this.barTemp = document.getElementById('bar-temp');
    this.txtTemp = document.getElementById('txt-temp');
    this.barMagma = document.getElementById('bar-magma');
    this.txtMagma = document.getElementById('txt-magma');
    this.stormBadge = document.getElementById('storm-badge');
    this.resourceBar = document.getElementById('resource-bar');

    this.missionBox = document.getElementById('mission-box');
    this.missionTitle = document.getElementById('mission-level-title');
    this.missionList = document.getElementById('mission-list');
    this.missionTip = document.getElementById('mission-tip');

    this.btnMine = document.getElementById('btn-mine');
    this.lblMine = document.getElementById('lbl-mine');
    this.btnUpgrade = document.getElementById('btn-upgrade');
    this.lblUpgrade = document.getElementById('lbl-upgrade');
    this.placementBar = document.getElementById('placement-bar');
    this.placementLabel = document.getElementById('placement-label');
  }

  getScene() {
    return this.game.scene.getScene('GameScene');
  }

  initResourceBar() {
    this.resEls = {};
    this.resourceBar.innerHTML = '';
    for (const r of RESOURCES) {
      const chip = document.createElement('div');
      chip.className = 'res-chip';
      chip.innerHTML = `<span>${r.icon}</span><span class="res-val" style="color:${r.color}">0</span><span class="res-cap"></span>`;
      this.resourceBar.appendChild(chip);
      this.resEls[r.id] = {
        val: chip.querySelector('.res-val'),
        cap: chip.querySelector('.res-cap')
      };
    }
  }

  bindEvents() {
    // PWA Install prompt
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

    // Main Menu buttons
    document.getElementById('btn-continue').addEventListener('click', () => {
      audio.init();
      audio.playClick();
      const snap = storage.getActiveRun();
      if (snap) {
        this.launchLevel(snap.levelId, snap);
      } else {
        this.launchLevel(storage.data.unlockedLevel || 1, null);
      }
    });

    document.getElementById('btn-new-game').addEventListener('click', () => {
      audio.init();
      audio.playClick();
      storage.clearActiveRun();
      this.launchLevel(1, null);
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
      audio.init();
      audio.playClick();
      this.screenSettings.classList.remove('hidden');
    });

    // Close modal buttons
    document.querySelectorAll('.btn-close[data-close]').forEach(btn => {
      btn.addEventListener('click', () => {
        audio.playClick();
        const id = btn.getAttribute('data-close');
        document.getElementById(id)?.classList.add('hidden');
        this.resumeIfInGame();
      });
    });

    // Settings controls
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

    // HUD top buttons
    document.getElementById('btn-hud-inv').addEventListener('click', () => this.openInventory());
    document.getElementById('btn-hud-map').addEventListener('click', () => this.openMap());
    document.getElementById('btn-hud-pause').addEventListener('click', () => this.togglePause());

    document.getElementById('btn-mission-toggle').addEventListener('click', () => {
      this.missionBox.classList.toggle('collapsed');
    });

    // Action buttons
    this.btnMine.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      audio.init();
      this.touchControls.vibrate(12);
      this.getScene()?.performMineAction();
    });

    document.getElementById('btn-build').addEventListener('click', (e) => {
      e.stopPropagation();
      audio.init();
      audio.playClick();
      this.openBuildModal();
    });

    this.btnUpgrade.addEventListener('click', (e) => {
      e.stopPropagation();
      audio.init();
      this.touchControls.vibrate(14);
      this.getScene()?.upgradeNearestBuilding();
    });

    document.getElementById('btn-use-water').addEventListener('click', (e) => {
      e.stopPropagation();
      audio.init();
      this.touchControls.vibrate(10);
      this.getScene()?.consumeWater();
    });

    document.getElementById('btn-use-food').addEventListener('click', (e) => {
      e.stopPropagation();
      audio.init();
      this.touchControls.vibrate(10);
      this.getScene()?.consumeFood();
    });

    // Placement confirm/cancel
    document.getElementById('btn-confirm-build').addEventListener('click', () => {
      this.touchControls.vibrate(16);
      this.getScene()?.confirmBuild();
    });

    document.getElementById('btn-cancel-build').addEventListener('click', () => {
      audio.playClick();
      this.getScene()?.cancelPlacementMode();
    });

    // Inventory tabs
    document.querySelectorAll('.tab-btn').forEach(tab => {
      tab.addEventListener('click', () => {
        audio.playClick();
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        tab.classList.add('active');
        const target = tab.getAttribute('data-tab');
        document.getElementById('tab-inv-res').classList.toggle('hidden', target !== 'inv-res');
        document.getElementById('tab-inv-gear').classList.toggle('hidden', target !== 'inv-gear');
      });
    });

    // Pause Menu actions
    document.getElementById('btn-resume').addEventListener('click', () => {
      audio.playClick();
      this.modalPause.classList.add('hidden');
      this.getScene()?.setPaused(false);
    });

    document.getElementById('btn-restart').addEventListener('click', () => {
      audio.playClick();
      const s = this.getScene();
      const lvl = s?.levelConfig?.id || 1;
      storage.clearActiveRun();
      this.modalPause.classList.add('hidden');
      this.launchLevel(lvl, null);
    });

    document.getElementById('btn-pause-settings').addEventListener('click', () => {
      audio.playClick();
      this.screenSettings.classList.remove('hidden');
    });

    document.getElementById('btn-quit-menu').addEventListener('click', () => {
      audio.playClick();
      const s = this.getScene();
      if (s && s.isActiveRun) {
        s.saveSnapshot();
        s.setPaused(true);
      }
      this.hideAllModals();
      this.hud.classList.add('hidden');
      this.refreshMainMenu();
      this.screenMenu.classList.remove('hidden');
    });

    // End modal buttons
    document.getElementById('btn-next-level').addEventListener('click', () => {
      audio.playClick();
      const nextId = Math.min(10, (this.lastEndLevelId || 1) + 1);
      this.modalEnd.classList.add('hidden');
      this.launchLevel(nextId, null);
    });

    document.getElementById('btn-retry-level').addEventListener('click', () => {
      audio.playClick();
      this.modalEnd.classList.add('hidden');
      this.launchLevel(this.lastEndLevelId || 1, null);
    });

    document.getElementById('btn-end-menu').addEventListener('click', () => {
      audio.playClick();
      this.modalEnd.classList.add('hidden');
      this.hud.classList.add('hidden');
      this.refreshMainMenu();
      this.screenMenu.classList.remove('hidden');
    });
  }

  applySettingsToUI() {
    const s = storage.data.settings;
    document.getElementById('opt-sfx').checked = s.sfx;
    document.getElementById('opt-music').checked = s.music;
    document.getElementById('opt-vibe').checked = s.vibration;
    document.getElementById('opt-joy-size').value = s.joystickSize;
    audio.setSettings({ sfx: s.sfx, music: s.music });

    const joyBase = document.getElementById('joy-base');
    joyBase.classList.toggle('large', s.joystickSize === 'large');
  }

  refreshMainMenu() {
    const btnCont = document.getElementById('btn-continue');
    const hasSave = storage.hasContinueData();
    btnCont.disabled = !hasSave;
    const snap = storage.getActiveRun();
    if (snap) {
      btnCont.textContent = `▶ Resume Sector ${snap.levelId}`;
    } else if (storage.data.unlockedLevel > 1) {
      btnCont.textContent = `▶ Continue (Sector ${storage.data.unlockedLevel})`;
    } else {
      btnCont.textContent = '▶ Continue Expedition';
    }
  }

  hideAllModals() {
    [
      this.screenLevels,
      this.screenSettings,
      this.screenStats,
      this.modalInv,
      this.modalBuild,
      this.modalMap,
      this.modalPause,
      this.modalEnd
    ].forEach(el => el.classList.add('hidden'));
  }

  resumeIfInGame() {
    const anyModalOpen = [
      this.screenLevels,
      this.screenSettings,
      this.screenStats,
      this.modalInv,
      this.modalBuild,
      this.modalMap,
      this.modalPause,
      this.modalEnd
    ].some(el => !el.classList.contains('hidden'));
    if (!anyModalOpen && !this.hud.classList.contains('hidden')) {
      this.getScene()?.setPaused(false);
    }
  }

  launchLevel(levelId, resumeSnapshot = null) {
    this.hideAllModals();
    this.screenMenu.classList.add('hidden');
    this.hud.classList.remove('hidden');
    this.missionBox.classList.remove('collapsed');

    const scene = this.getScene();
    scene.inputSource = this.touchControls;
    scene.onStateUpdate = (state) => this.updateHUD(state);
    scene.onGameEnd = (result) => this.showEndModal(result);

    if (this.game.scene.isActive('GameScene')) {
      scene.scene.restart({ levelId, resumeSnapshot });
    } else {
      this.game.scene.start('GameScene', { levelId, resumeSnapshot });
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
          this.launchLevel(lvl.id, null);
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

  openInventory() {
    const s = this.getScene();
    if (!s || !s.isActiveRun || s.ended) return;
    audio.playClick();
    s.setPaused(true);
    this.renderInventoryModal();
    this.modalInv.classList.remove('hidden');
  }

  renderInventoryModal() {
    const s = this.getScene();
    if (!s) return;
    const cap = s.getMaxCapacity();
    document.getElementById('inv-cap-banner').textContent =
      `Storage Capacity: ${cap} per resource (Build Storage Vaults to expand)`;

    const grid = document.getElementById('inv-grid');
    grid.innerHTML = '';
    for (const r of RESOURCES) {
      const qty = Math.floor(s.resources[r.id] || 0);
      const card = document.createElement('div');
      card.className = 'info-card';
      let actionHtml = '';
      if (r.id === 'water') {
        actionHtml = `<button class="btn-crystal small" data-consume="water">💧 Drink (-24°C, +8HP | Cost 2)</button>`;
      } else if (r.id === 'food') {
        actionHtml = `<button class="btn-primary small" data-consume="food">🍖 Eat (+26HP | Cost 2)</button>`;
      }
      card.innerHTML = `
        <h4><span>${r.icon} ${r.name}</span><span style="color:${r.color}">${qty} / ${cap}</span></h4>
        <p>${r.purpose}</p>
        ${actionHtml}
      `;
      card.querySelector('[data-consume="water"]')?.addEventListener('click', () => {
        s.consumeWater();
        this.renderInventoryModal();
      });
      card.querySelector('[data-consume="food"]')?.addEventListener('click', () => {
        s.consumeFood();
        this.renderInventoryModal();
      });
      grid.appendChild(card);
    }

    // Gear upgrades
    const gear = document.getElementById('gear-upgrades');
    gear.innerHTML = '';

    const curTool = TOOL_TIERS[s.toolTier - 1];
    const nextTool = TOOL_TIERS[s.toolTier] || null;
    const toolCard = document.createElement('div');
    toolCard.className = 'info-card';
    toolCard.innerHTML = `
      <h4><span>⛏️ Mining Tool (Tier ${s.toolTier})</span><span style="color:#38bdf8">${curTool.name}</span></h4>
      <p>${nextTool ? `Next: <strong>${nextTool.name}</strong> — ${nextTool.desc}` : 'Maximum tool tier reached!'}</p>
      ${nextTool ? `<div class="cost-row">${this.formatCostHtml(nextTool.cost, s)}</div>` : ''}
      <button class="btn-crystal small" id="btn-up-tool" ${nextTool && s.canAfford(nextTool.cost) ? '' : 'disabled'}>
        ${nextTool ? `Upgrade to ${nextTool.name}` : 'Maxed Out'}
      </button>
    `;
    toolCard.querySelector('#btn-up-tool')?.addEventListener('click', () => {
      if (s.upgradeTool()) this.renderInventoryModal();
    });
    gear.appendChild(toolCard);

    const curSuit = SUIT_TIERS[s.suitTier - 1];
    const nextSuit = SUIT_TIERS[s.suitTier] || null;
    const suitCard = document.createElement('div');
    suitCard.className = 'info-card';
    suitCard.innerHTML = `
      <h4><span>🦺 Thermal Suit (Tier ${s.suitTier})</span><span style="color:#fbbf24">${curSuit.name}</span></h4>
      <p>${nextSuit ? `Next: <strong>${nextSuit.name}</strong> — ${nextSuit.desc}` : 'Maximum suit tier reached!'}</p>
      ${nextSuit ? `<div class="cost-row">${this.formatCostHtml(nextSuit.cost, s)}</div>` : ''}
      <button class="btn-accent small" id="btn-up-suit" ${nextSuit && s.canAfford(nextSuit.cost) ? '' : 'disabled'}>
        ${nextSuit ? `Upgrade to ${nextSuit.name}` : 'Maxed Out'}
      </button>
    `;
    suitCard.querySelector('#btn-up-suit')?.addEventListener('click', () => {
      if (s.upgradeSuit()) this.renderInventoryModal();
    });
    gear.appendChild(suitCard);
  }

  openBuildModal() {
    const s = this.getScene();
    if (!s || !s.isActiveRun || s.ended) return;
    s.setPaused(true);

    // Nearby building upgrade card
    const nearSlot = document.getElementById('nearby-upgrade-slot');
    const nearB = s.findNearestBuilding(80);
    if (nearB) {
      const def = BUILDINGS[nearB.type];
      const upCost = s.getBuildingUpgradeCost(nearB);
      const canUp = nearB.level < 3 && s.canAfford(upCost);
      nearSlot.innerHTML = `
        <div class="nearby-card">
          <div>
            <strong>${def.icon} Nearby: ${def.name} (Lv.${nearB.level}/3)</strong>
            <div class="cost-row" style="margin-top:4px">${nearB.level < 3 ? this.formatCostHtml(upCost, s) : '<span class="cost-ok">Max Level</span>'}</div>
          </div>
          <button id="btn-modal-up-bldg" class="btn-accent small" ${canUp ? '' : 'disabled'}>
            ${nearB.level < 3 ? `⬆ Upgrade to Lv.${nearB.level + 1}` : 'Maxed'}
          </button>
        </div>
      `;
      nearSlot.querySelector('#btn-modal-up-bldg')?.addEventListener('click', () => {
        if (s.upgradeBuilding(nearB)) {
          this.openBuildModal();
        }
      });
    } else {
      nearSlot.innerHTML = '';
    }

    const grid = document.getElementById('build-grid');
    grid.innerHTML = '';
    for (const b of BUILDING_LIST) {
      const afford = s.canAfford(b.cost);
      const card = document.createElement('div');
      card.className = 'info-card';
      card.innerHTML = `
        <h4><span>${b.icon} ${b.name}</span></h4>
        <p>${b.desc}</p>
        <div class="cost-row">${this.formatCostHtml(b.cost, s)}</div>
        <button class="${afford ? 'btn-primary' : 'btn-secondary'} small" ${afford ? '' : 'disabled'}>
          ${afford ? '📍 Place Structure' : 'Insufficient Resources'}
        </button>
      `;
      card.querySelector('button').addEventListener('click', () => {
        audio.playClick();
        this.modalBuild.classList.add('hidden');
        s.setPaused(false);
        s.enterPlacementMode(b.id);
      });
      grid.appendChild(card);
    }

    this.modalBuild.classList.remove('hidden');
  }

  formatCostHtml(cost, scene) {
    return Object.entries(cost).map(([res, amt]) => {
      const meta = RESOURCE_MAP[res];
      const ok = (scene.resources[res] || 0) >= amt;
      return `<span class="${ok ? 'cost-ok' : 'cost-bad'}">${meta.icon} ${Math.floor(scene.resources[res] || 0)}/${amt}</span>`;
    }).join('');
  }

  openMap() {
    const s = this.getScene();
    if (!s || !s.isActiveRun || s.ended) return;
    audio.playClick();
    s.setPaused(true);
    this.drawRadarMap(s);
    this.modalMap.classList.remove('hidden');
  }

  drawRadarMap(s) {
    const canvas = document.getElementById('map-canvas');
    const ctx = canvas.getContext('2d');
    const cellW = canvas.width / MAP_COLS;
    const cellH = canvas.height / MAP_ROWS;
    const grid = s.mapData.grid;

    for (let r = 0; r < MAP_ROWS; r++) {
      for (let c = 0; c < MAP_COLS; c++) {
        const t = grid[r][c];
        if (t === TILES.WATER) ctx.fillStyle = '#0c2d48';
        else if (t === TILES.LAVA) ctx.fillStyle = '#ef4444';
        else if (t === TILES.HOT_ROCK) ctx.fillStyle = '#7c2d12';
        else if (t === TILES.OBSIDIAN) ctx.fillStyle = '#1e1b2e';
        else if (t === TILES.MOSS) ctx.fillStyle = '#2d4a32';
        else ctx.fillStyle = '#3f3a3d';
        ctx.fillRect(c * cellW, r * cellH, Math.ceil(cellW), Math.ceil(cellH));
      }
    }

    for (const n of s.nodes) {
      if (n.hp <= 0) continue;
      ctx.fillStyle = n.type === 'crystals' ? '#00e5ff' : n.type === 'water' ? '#38bdf8' : '#4ade80';
      ctx.beginPath();
      ctx.arc((n.col + 0.5) * cellW, (n.row + 0.5) * cellH, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const b of s.buildings) {
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(b.col * cellW + 1, b.row * cellH + 1, cellW - 2, cellH - 2);
    }

    const px = (s.player.x / TILE_SIZE) * cellW;
    const py = (s.player.y / TILE_SIZE) * cellH;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#ff6b1a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px, py, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  togglePause() {
    const s = this.getScene();
    if (!s || !s.isActiveRun || s.ended) return;
    audio.playClick();
    const isHidden = this.modalPause.classList.contains('hidden');
    if (isHidden) {
      this.hideAllModals();
      s.setPaused(true);
      this.modalPause.classList.remove('hidden');
    } else {
      this.modalPause.classList.add('hidden');
      s.setPaused(false);
    }
  }

  updateHUD(state) {
    this.currentState = state;
    const now = performance.now();
    if (now - this.lastHudTick < 110) return;
    this.lastHudTick = now;

    // Vitals
    const hp = Math.round(state.health);
    this.barHealth.style.width = `${hp}%`;
    this.txtHealth.textContent = `${hp}`;
    this.barHealth.closest('.vital-pill').classList.toggle('danger', hp <= 30);

    const temp = Math.round(state.temperature);
    this.barTemp.style.width = `${Math.min(100, temp)}%`;
    this.txtTemp.textContent = `${temp}°C`;
    this.barTemp.closest('.vital-pill').classList.toggle('danger', temp >= 70);

    const magma = Math.round(state.magma);
    this.barMagma.style.width = `${magma}%`;
    this.txtMagma.textContent = `${magma}%`;
    this.barMagma.closest('.vital-pill').classList.toggle('danger', magma >= 75);

    if (state.stormActive) {
      this.stormBadge.classList.remove('hidden');
      this.stormBadge.textContent = '⚡ STORM ACTIVE';
    } else if (state.level.stormInterval > 0 && state.stormCountdown <= 10) {
      this.stormBadge.classList.remove('hidden');
      this.stormBadge.textContent = `⚠ Storm ${state.stormCountdown}s`;
    } else {
      this.stormBadge.classList.add('hidden');
    }

    // Resources
    for (const r of RESOURCES) {
      const el = this.resEls[r.id];
      if (!el) continue;
      el.val.textContent = Math.floor(state.resources[r.id] || 0);
      el.cap.textContent = `/${state.maxCap}`;
    }

    // Missions
    this.missionTitle.textContent = `Lv.${state.level.id} – ${state.level.title}`;
    this.missionTip.textContent = `💡 ${state.level.tip}`;
    this.missionList.innerHTML = state.objectives.map(obj => {
      const done = obj.progress.current >= obj.progress.target;
      const status = obj.progress.display || `${obj.progress.current}/${obj.progress.target}`;
      return `<li class="${done ? 'done' : ''}"><span>${done ? '✅' : '▫️'} ${obj.label}</span><strong>${status}</strong></li>`;
    }).join('');

    // Contextual Mine / Upgrade Labels
    if (state.nearNode) {
      const def = NODE_TYPES[state.nearNode.type];
      this.lblMine.textContent = def.resource === 'water' || def.resource === 'food' ? `GET ${RESOURCE_MAP[def.resource].short}` : `MINE ${RESOURCE_MAP[def.resource].short}`;
      this.btnMine.classList.add('ready');
    } else {
      this.lblMine.textContent = 'MINE';
      this.btnMine.classList.remove('ready');
    }

    if (state.nearBuilding) {
      this.lblUpgrade.textContent = `LV.${state.nearBuilding.level}+`;
    } else {
      this.lblUpgrade.textContent = 'UPGRADE';
    }

    if (state.placementType) {
      const b = BUILDINGS[state.placementType];
      this.placementBar.classList.remove('hidden');
      this.placementLabel.textContent = `Placing ${b.icon} ${b.short} (Tap map or Build)`;
    } else {
      this.placementBar.classList.add('hidden');
    }
  }

  showEndModal(result) {
    this.hideAllModals();
    this.lastEndLevelId = result.level.id;

    const badge = document.getElementById('end-badge');
    const title = document.getElementById('end-title');
    const desc = document.getElementById('end-desc');
    const rewardsBox = document.getElementById('end-rewards');
    const btnNext = document.getElementById('btn-next-level');

    if (result.victory) {
      badge.textContent = result.level.id === 10 ? 'VOLCANO STABILIZED!' : 'SECTOR COMPLETE';
      title.textContent = `Lv.${result.level.id} Cleared!`;
      desc.textContent = result.level.id === 10
        ? 'Incredible engineering! You stabilized the G1746 volcano and saved the island.'
        : `Completed "${result.level.title}" in ${result.elapsed}s.`;
      const rewStr = Object.entries(result.rewards || {})
        .map(([k, v]) => `${RESOURCE_MAP[k]?.icon || ''} +${v} ${RESOURCE_MAP[k]?.name || k}`)
        .join('  •  ');
      rewardsBox.innerHTML = `<div style="color:#34d399;margin-bottom:4px">Mission Rewards Earned</div><div>${rewStr}</div>`;
      btnNext.classList.toggle('hidden', result.level.id >= 10);
    } else {
      badge.textContent = 'EXPEDITION FAILED';
      title.textContent = 'Sector Lost';
      desc.textContent = result.reason || 'You could not survive the volcanic hazard.';
      rewardsBox.innerHTML = `Survived ${result.elapsed}s in Sector ${result.level.id}. Adjust strategy and try again!`;
      btnNext.classList.add('hidden');
    }

    this.modalEnd.classList.remove('hidden');
  }
}
