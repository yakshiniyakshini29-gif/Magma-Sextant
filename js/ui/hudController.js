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
    this.lastPlacementType = null;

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
    this.btnInteract = document.getElementById('btn-interact');
    this.lblInteract = document.getElementById('lbl-interact');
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
      chip.title = `${r.name}: ${r.purpose}`;
      chip.setAttribute('aria-label', r.name);
      chip.innerHTML =
        `<span class="res-ico">${r.icon}</span>` +
        `<span class="res-name">${r.short}</span>` +
        `<span class="res-val" style="color:${r.color}">0</span>` +
        `<span class="res-cap"></span>`;
      this.resourceBar.appendChild(chip);
      this.resEls[r.id] = {
        chip,
        prevVal: null,
        val: chip.querySelector('.res-val'),
        cap: chip.querySelector('.res-cap')
      };
    }
  }

  bindTouchButton(el, handler, { vibeMs = 12, holdRepeatMs = 0, playClickSound = false } = {}) {
    if (!el) return;
    let activePointerId = null;
    let repeatTimer = null;
    let lastPointerAt = 0;

    const trigger = () => {
      audio.init();
      if (playClickSound) audio.playClick();
      if (vibeMs > 0) this.touchControls.vibrate(vibeMs);
      handler();
    };

    const clearHold = () => {
      activePointerId = null;
      el.classList.remove('is-pressed');
      if (repeatTimer) {
        clearInterval(repeatTimer);
        repeatTimer = null;
      }
    };

    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (activePointerId !== null) return;
      activePointerId = e.pointerId;
      lastPointerAt = performance.now();
      el.classList.add('is-pressed');
      try {
        el.setPointerCapture(e.pointerId);
      } catch {}
      trigger();
      if (holdRepeatMs > 0) {
        repeatTimer = setInterval(() => {
          if (activePointerId !== null) handler();
        }, holdRepeatMs);
      }
    });

    el.addEventListener('pointerup', (e) => {
      if (e.pointerId !== activePointerId) return;
      e.preventDefault();
      clearHold();
    });
    el.addEventListener('pointercancel', clearHold);
    el.addEventListener('lostpointercapture', clearHold);

    // Fallback for programmatic .click() or assistive activation
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      if (performance.now() - lastPointerAt < 450) return;
      trigger();
    });
  }

  bindEvents() {
    this.bindTouchButton(document.getElementById('btn-hud-inv'), () => this.onOpenInventory(), { vibeMs: 10 });
    this.bindTouchButton(document.getElementById('btn-hud-map'), () => this.onOpenMap(), { vibeMs: 10 });
    this.bindTouchButton(document.getElementById('btn-hud-pause'), () => this.onTogglePause(), { vibeMs: 10 });

    this.bindTouchButton(
      document.getElementById('btn-mission-toggle'),
      () => this.missionBox.classList.toggle('collapsed'),
      { vibeMs: 6 }
    );

    this.bindTouchButton(
      this.btnMine,
      () => this.getScene()?.performMineAction(),
      { vibeMs: 12, holdRepeatMs: 300 }
    );

    this.bindTouchButton(
      this.btnInteract,
      () => this.getScene()?.performInteractAction(),
      { vibeMs: 12 }
    );

    this.bindTouchButton(
      document.getElementById('btn-build'),
      () => this.onOpenBuild(),
      { vibeMs: 10, playClickSound: true }
    );

    this.bindTouchButton(
      this.btnUpgrade,
      () => this.getScene()?.upgradeNearestBuilding(),
      { vibeMs: 14 }
    );

    this.bindTouchButton(
      document.getElementById('btn-use-water'),
      () => this.getScene()?.consumeWater(),
      { vibeMs: 10 }
    );

    this.bindTouchButton(
      document.getElementById('btn-use-food'),
      () => this.getScene()?.consumeFood(),
      { vibeMs: 10 }
    );

    this.bindTouchButton(
      document.getElementById('btn-confirm-build'),
      () => this.getScene()?.confirmBuild(),
      { vibeMs: 16 }
    );

    this.bindTouchButton(
      document.getElementById('btn-cancel-build'),
      () => this.getScene()?.cancelPlacementMode(),
      { vibeMs: 8, playClickSound: true }
    );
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
    const placementChanged = state.placementType !== this.lastPlacementType;
    if (!placementChanged && now - this.lastHudTick < 110) return;
    this.lastHudTick = now;
    this.lastPlacementType = state.placementType;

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
      const qty = Math.floor(state.resources[r.id] || 0);
      if (el.prevVal !== null && qty > el.prevVal) {
        el.chip.classList.remove('res-gain');
        void el.chip.offsetWidth;
        el.chip.classList.add('res-gain');
      }
      el.prevVal = qty;
      el.val.textContent = qty;
      el.cap.textContent = `/${state.maxCap}`;
      const isVitalLow = (r.id === 'water' || r.id === 'food' || r.id === 'energy') && qty <= 3;
      const isFull = qty >= state.maxCap;
      el.chip.classList.toggle('res-low', isVitalLow);
      el.chip.classList.toggle('res-full', isFull);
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
      if (state.toolTier < def.minToolTier) {
        this.lblMine.textContent = `🔒 T${def.minToolTier} TOOL`;
      } else {
        const verb = def.resource === 'water' || def.resource === 'food' ? 'GET' : 'MINE';
        const pct = state.nearNode.hp < state.nearNode.maxHp
          ? ` ${Math.round((1 - state.nearNode.hp / state.nearNode.maxHp) * 100)}%`
          : '';
        this.lblMine.textContent = `${verb} ${RESOURCE_MAP[def.resource].short}${pct}`;
      }
      this.btnMine.classList.add('ready');
    } else {
      this.lblMine.textContent = 'MINE';
      this.btnMine.classList.remove('ready');
    }

    if (state.placementType) {
      this.lblInteract.textContent = 'PLACE';
      this.btnInteract.classList.add('ready');
    } else if (state.nearBuilding) {
      this.lblInteract.textContent = BUILDINGS[state.nearBuilding.type].short.toUpperCase();
      this.btnInteract.classList.add('ready');
    } else if (state.nearNode) {
      this.lblInteract.textContent = 'GATHER';
      this.btnInteract.classList.add('ready');
    } else {
      this.lblInteract.textContent = 'USE';
      this.btnInteract.classList.remove('ready');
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
