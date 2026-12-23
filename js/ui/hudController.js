import {
  RESOURCES,
  RESOURCE_MAP,
  BUILDINGS,
  NODE_TYPES
} from '../config/constants.js';
import { audio } from '../systems/audio.js';

export class HUDController {
  constructor({ getScene, touchControls, onOpenInventory, onOpenMap, onOpenBuild, onTogglePause }) {
    this.getScene = getScene;
    this.touchControls = touchControls;
    this.onOpenInventory = onOpenInventory;
    this.onOpenMap = onOpenMap;
    this.onOpenBuild = onOpenBuild;
    this.onTogglePause = onTogglePause;
    this.lastHudTick = 0;

    this.hud = document.getElementById('hud');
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

    this.initResourceBar();
    this.bindEvents();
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
    document.getElementById('btn-hud-inv').addEventListener('click', () => this.onOpenInventory());
    document.getElementById('btn-hud-map').addEventListener('click', () => this.onOpenMap());
    document.getElementById('btn-hud-pause').addEventListener('click', () => this.onTogglePause());

    document.getElementById('btn-mission-toggle').addEventListener('click', () => {
      this.missionBox.classList.toggle('collapsed');
    });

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
      this.onOpenBuild();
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

    document.getElementById('btn-confirm-build').addEventListener('click', () => {
      this.touchControls.vibrate(16);
      this.getScene()?.confirmBuild();
    });

    document.getElementById('btn-cancel-build').addEventListener('click', () => {
      audio.playClick();
      this.getScene()?.cancelPlacementMode();
    });
  }

  show() {
    this.hud.classList.remove('hidden');
    this.missionBox.classList.remove('collapsed');
  }

  hide() {
    this.hud.classList.add('hidden');
  }

  isVisible() {
    return !this.hud.classList.contains('hidden');
  }

  update(state) {
    const now = performance.now();
    if (now - this.lastHudTick < 110) return;
    this.lastHudTick = now;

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

    for (const r of RESOURCES) {
      const el = this.resEls[r.id];
      if (!el) continue;
      el.val.textContent = Math.floor(state.resources[r.id] || 0);
      el.cap.textContent = `/${state.maxCap}`;
    }

    this.missionTitle.textContent = `Lv.${state.level.id} – ${state.level.title}`;
    this.missionTip.textContent = `💡 ${state.level.tip}`;
    this.missionList.innerHTML = state.objectives.map(obj => {
      const done = obj.progress.current >= obj.progress.target;
      const status = obj.progress.display || `${obj.progress.current}/${obj.progress.target}`;
      return `<li class="${done ? 'done' : ''}"><span>${done ? '✅' : '▫️'} ${obj.label}</span><strong>${status}</strong></li>`;
    }).join('');

    if (state.nearNode) {
      const def = NODE_TYPES[state.nearNode.type];
      const verb = def.resource === 'water' || def.resource === 'food' ? 'GET' : 'MINE';
      this.lblMine.textContent = `${verb} ${RESOURCE_MAP[def.resource].short}`;
      this.btnMine.classList.add('ready');
    } else {
      this.lblMine.textContent = 'MINE';
      this.btnMine.classList.remove('ready');
    }

    this.lblUpgrade.textContent = state.nearBuilding ? `LV.${state.nearBuilding.level}+` : 'UPGRADE';

    if (state.placementType) {
      const b = BUILDINGS[state.placementType];
      this.placementBar.classList.remove('hidden');
      this.placementLabel.textContent = `Placing ${b.icon} ${b.short} (Tap map or Build)`;
    } else {
      this.placementBar.classList.add('hidden');
    }
  }
}
