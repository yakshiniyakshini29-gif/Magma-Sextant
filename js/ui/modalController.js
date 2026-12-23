import {
  RESOURCES,
  RESOURCE_MAP,
  BUILDING_LIST,
  BUILDINGS,
  TOOL_TIERS,
  SUIT_TIERS,
  TILES,
  MAP_COLS,
  MAP_ROWS,
  TILE_SIZE
} from '../config/constants.js';
import { audio } from '../systems/audio.js';
import { storage } from '../systems/storage.js';

export class ModalController {
  constructor({ getScene, onLaunchLevel, onOpenSettings, onQuitToMenu, onResumeCheck }) {
    this.getScene = getScene;
    this.onLaunchLevel = onLaunchLevel;
    this.onOpenSettings = onOpenSettings;
    this.onQuitToMenu = onQuitToMenu;
    this.onResumeCheck = onResumeCheck;
    this.lastEndLevelId = 1;

    this.modalInv = document.getElementById('modal-inventory');
    this.modalBuild = document.getElementById('modal-build');
    this.modalMap = document.getElementById('modal-map');
    this.modalPause = document.getElementById('modal-pause');
    this.modalEnd = document.getElementById('modal-end');

    this.allOverlays = [
      document.getElementById('screen-levels'),
      document.getElementById('screen-settings'),
      document.getElementById('screen-stats'),
      this.modalInv,
      this.modalBuild,
      this.modalMap,
      this.modalPause,
      this.modalEnd
    ];

    this.bindEvents();
  }

  bindEvents() {
    document.querySelectorAll('.btn-close[data-close]').forEach(btn => {
      btn.addEventListener('click', () => {
        audio.playClick();
        const id = btn.getAttribute('data-close');
        document.getElementById(id)?.classList.add('hidden');
        this.onResumeCheck();
      });
    });

    document.querySelectorAll('.tab-btn').forEach(tab => {
      tab.addEventListener('click', () => {
        audio.playClick();
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        tab.classList.add('active');
        const target = tab.getAttribute('data-tab');
        document.getElementById('tab-inv-res').classList.toggle('hidden', target !== 'inv-res');
        document.getElementById('tab-inv-craft').classList.toggle('hidden', target !== 'inv-craft');
        document.getElementById('tab-inv-gear').classList.toggle('hidden', target !== 'inv-gear');
      });
    });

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
      this.onLaunchLevel(lvl, null);
    });

    document.getElementById('btn-pause-settings').addEventListener('click', () => {
      this.onOpenSettings();
    });

    document.getElementById('btn-quit-menu').addEventListener('click', () => {
      audio.playClick();
      const s = this.getScene();
      if (s && s.isActiveRun) {
        s.saveSnapshot();
        s.setPaused(true);
      }
      this.hideAll();
      this.onQuitToMenu();
    });

    document.getElementById('btn-next-level').addEventListener('click', () => {
      audio.playClick();
      const nextId = Math.min(10, (this.lastEndLevelId || 1) + 1);
      this.modalEnd.classList.add('hidden');
      this.onLaunchLevel(nextId, null);
    });

    document.getElementById('btn-retry-level').addEventListener('click', () => {
      audio.playClick();
      this.modalEnd.classList.add('hidden');
      this.onLaunchLevel(this.lastEndLevelId || 1, null);
    });

    document.getElementById('btn-end-menu').addEventListener('click', () => {
      audio.playClick();
      this.modalEnd.classList.add('hidden');
      this.onQuitToMenu();
    });
  }

  hideAll() {
    this.allOverlays.forEach(el => el?.classList.add('hidden'));
  }

  hasOpenModal() {
    return this.allOverlays.some(el => el && !el.classList.contains('hidden'));
  }

  openForActiveScene(modalEl, renderFn) {
    const s = this.getScene();
    if (!s || !s.isActiveRun || s.ended) return;
    audio.playClick();
    s.setPaused(true);
    renderFn(s);
    const card = modalEl.querySelector('.panel-card');
    if (card) card.scrollTop = 0;
    modalEl.classList.remove('hidden');
  }

  openInventory() {
    this.openForActiveScene(this.modalInv, () => this.renderInventoryModal());
  }

  openBuild() {
    this.openForActiveScene(this.modalBuild, (s) => this.renderBuildModal(s));
  }

  openMap() {
    this.openForActiveScene(this.modalMap, (s) => this.drawRadarMap(s));
  }

  togglePause() {
    const s = this.getScene();
    if (!s || !s.isActiveRun || s.ended) return;
    audio.playClick();
    const isHidden = this.modalPause.classList.contains('hidden');
    if (isHidden) {
      this.hideAll();
      s.setPaused(true);
      this.modalPause.classList.remove('hidden');
    } else {
      this.modalPause.classList.add('hidden');
      s.setPaused(false);
    }
  }

  formatCostHtml(cost, scene) {
    return Object.entries(cost).map(([res, amt]) => {
      const meta = RESOURCE_MAP[res];
      const ok = (scene.resources[res] || 0) >= amt;
      return `<span class="${ok ? 'cost-ok' : 'cost-bad'}">${meta.icon} ${Math.floor(scene.resources[res] || 0)}/${amt}</span>`;
    }).join('');
  }

  renderInventoryModal() {
    const s = this.getScene();
    if (!s) return;
    const summary = s.resourceMgr.getInventorySummary(s.buildings);
    const cap = summary.cap;
    const nrgNet = summary.netRates.energy;
    const wtrNet = summary.netRates.water;
    const curTool = TOOL_TIERS[s.toolTier - 1];
    const curSuit = SUIT_TIERS[s.suitTier - 1];
    document.getElementById('inv-cap-banner').innerHTML =
      `<div class="inv-summary-row"><span>📦 Storage: <strong>${summary.totalStored} / ${summary.totalCap}</strong> (${summary.fillPct}% • Cap ${cap})</span>` +
      `<span>⛏️ ${curTool.name} • 🦺 ${curSuit.name}</span></div>` +
      `<div class="inv-summary-sub">Net Base Grid: <strong style="color:${nrgNet >= 0 ? '#34d399' : '#f87171'}">${nrgNet >= 0 ? '+' : ''}${nrgNet} ⚡/s</strong> • <strong style="color:#38bdf8">+${wtrNet} 💧/s</strong></div>`;

    const grid = document.getElementById('inv-grid');
    grid.innerHTML = '';
    for (const r of RESOURCES) {
      const qty = Math.floor(s.resources[r.id] || 0);
      const gathered = Math.floor(s.collected[r.id] || 0);
      const pct = Math.min(100, Math.round((qty / Math.max(1, cap)) * 100));
      const fillClass = pct >= 100 ? 'full' : pct >= 80 ? 'high' : '';
      const category = (r.id === 'water' || r.id === 'food') ? 'Survival' : (r.id === 'crystals' || r.id === 'energy') ? 'Power & Core' : 'Material';
      const card = document.createElement('div');
      card.className = 'info-card inv-res-card';

      let actionHtml = '';
      if (r.id === 'water') {
        actionHtml = `<button class="btn-crystal small" data-consume="water" ${qty < 2 ? 'disabled' : ''}>💧 Drink (-24°C, +8HP | 2)</button>`;
      } else if (r.id === 'food') {
        actionHtml = `<button class="btn-primary small" data-consume="food" ${qty < 2 ? 'disabled' : ''}>🍖 Eat (+26HP | 2)</button>`;
      } else if (r.id === 'energy') {
        actionHtml = `<button class="btn-accent small" data-consume="energy" ${qty < 4 ? 'disabled' : ''}>⚡ Suit Vent (-14°C | 4)</button>`;
      } else if (pct >= 90) {
        actionHtml = `<button class="btn-secondary small" data-open-build="1">📦 Near Cap — Build Vault</button>`;
      }

      card.innerHTML = `
        <div class="inv-card-top"><span class="craft-cat">${category}</span><span class="inv-pct">${pct}%</span></div>
        <h4><span>${r.icon} ${r.name}</span><span style="color:${r.color}">${qty} / ${cap}</span></h4>
        <div class="inv-bar-track"><div class="inv-bar-fill ${fillClass}" style="width:${pct}%;background:${r.color}"></div></div>
        <p>${r.purpose}</p>
        <div class="inv-meta"><span>Sector Mined: <strong>${gathered}</strong></span><span>${qty >= cap ? 'FULL' : `${cap - qty} free`}</span></div>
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
      card.querySelector('[data-consume="energy"]')?.addEventListener('click', () => {
        s.ventCoolWithEnergy();
        this.renderInventoryModal();
      });
      card.querySelector('[data-open-build]')?.addEventListener('click', () => {
        this.modalInv.classList.add('hidden');
        this.openBuild();
      });
      grid.appendChild(card);
    }

    const gear = document.getElementById('gear-upgrades');
    gear.innerHTML = '';

    const gearSpecs = [
      {
        label: `⛏️ Mining Tool (Tier ${s.toolTier})`,
        color: '#38bdf8',
        cur: TOOL_TIERS[s.toolTier - 1],
        next: TOOL_TIERS[s.toolTier] || null,
        maxMsg: 'Maximum tool tier reached!',
        btnClass: 'btn-crystal',
        onUpgrade: () => s.upgradeTool()
      },
      {
        label: `🦺 Thermal Suit (Tier ${s.suitTier})`,
        color: '#fbbf24',
        cur: SUIT_TIERS[s.suitTier - 1],
        next: SUIT_TIERS[s.suitTier] || null,
        maxMsg: 'Maximum suit tier reached!',
        btnClass: 'btn-accent',
        onUpgrade: () => s.upgradeSuit()
      }
    ];

    for (const spec of gearSpecs) {
      const card = document.createElement('div');
      card.className = 'info-card';
      card.innerHTML = `
        <h4><span>${spec.label}</span><span style="color:${spec.color}">${spec.cur.name}</span></h4>
        <p>${spec.next ? `Next: <strong>${spec.next.name}</strong> — ${spec.next.desc}` : spec.maxMsg}</p>
        ${spec.next ? `<div class="cost-row">${this.formatCostHtml(spec.next.cost, s)}</div>` : ''}
        <button class="${spec.btnClass} small" ${spec.next && s.canAfford(spec.next.cost) ? '' : 'disabled'}>
          ${spec.next ? `Upgrade to ${spec.next.name}` : 'Maxed Out'}
        </button>
      `;
      card.querySelector('button')?.addEventListener('click', () => {
        if (spec.onUpgrade()) this.renderInventoryModal();
      });
      gear.appendChild(card);
    }

    // Crafting recipes tab (materials, cooling components, protective equipment, survival supplies, tools)
    const craftGrid = document.getElementById('craft-grid');
    if (craftGrid && s.craftingSys) {
      craftGrid.innerHTML = '';
      for (const r of s.craftingSys.recipes) {
        const afford = s.canAfford(r.cost);
        const card = document.createElement('div');
        card.className = 'info-card';
        card.innerHTML = `
          <div class="craft-cat">${r.category}</div>
          <h4><span>${r.icon} ${r.name}</span></h4>
          <p>${r.desc}</p>
          <div class="cost-row">${this.formatCostHtml(r.cost, s)}</div>
          <button class="${afford ? 'btn-primary' : 'btn-secondary'} small" ${afford ? '' : 'disabled'}>
            ${afford ? '🔨 Craft' : 'Need Materials'}
          </button>
        `;
        card.querySelector('button').addEventListener('click', () => {
          if (s.craftRecipe(r.id)) this.renderInventoryModal();
        });
        craftGrid.appendChild(card);
      }

      // Include next Mining Tool / Protective Suit craft shortcuts in Crafting tab
      for (const spec of gearSpecs) {
        if (!spec.next) continue;
        const afford = s.canAfford(spec.next.cost);
        const card = document.createElement('div');
        card.className = 'info-card';
        card.innerHTML = `
          <div class="craft-cat">${spec.label.includes('Tool') ? 'Mining Tools' : 'Protective Equipment'}</div>
          <h4><span>${spec.next.name}</span></h4>
          <p>${spec.next.desc}</p>
          <div class="cost-row">${this.formatCostHtml(spec.next.cost, s)}</div>
          <button class="${afford ? spec.btnClass : 'btn-secondary'} small" ${afford ? '' : 'disabled'}>
            ${afford ? '🔨 Craft Upgrade' : 'Need Materials'}
          </button>
        `;
        card.querySelector('button').addEventListener('click', () => {
          if (spec.onUpgrade()) this.renderInventoryModal();
        });
        craftGrid.appendChild(card);
      }
    }
  }

  describeBuildingStats(s, b) {
    const stats = s.buildingSys.getBuildingStats(b);
    if (b.type === 'generator') return `+${stats.energyGen} ⚡/s`;
    if (b.type === 'water_collector') return `+${stats.waterGen} 💧/s (${stats.energyUse} ⚡/s)`;
    if (b.type === 'cooling_station') return `-${stats.magmaCool}% Magma/s • Radius ${stats.coolRadius}`;
    if (b.type === 'storage') return `+${stats.capacity} Storage Cap`;
    if (b.type === 'shelter') return `Safe Zone Radius ${stats.coolRadius}`;
    if (b.type === 'barrier') return `Shield Radius ${stats.shieldRadius}`;
    return '';
  }

  renderBuildModal(s) {
    const nearSlot = document.getElementById('nearby-upgrade-slot');
    const nearB = s.findNearestBuilding(80);
    let slotHtml = '';

    if (nearB) {
      const def = BUILDINGS[nearB.type];
      const upCost = s.getBuildingUpgradeCost(nearB);
      const canUp = nearB.level < 3 && s.canAfford(upCost);
      slotHtml += `
        <div class="nearby-card">
          <div>
            <strong>${def.icon} Nearby: ${def.name} (Lv.${nearB.level}/3)</strong>
            <div style="font-size:11px;color:#38bdf8;margin-top:2px">${this.describeBuildingStats(s, nearB)} • HP ${Math.round(nearB.hp)}/${nearB.maxHp}</div>
            <div class="cost-row" style="margin-top:4px">${nearB.level < 3 ? this.formatCostHtml(upCost, s) : '<span class="cost-ok">Max Level</span>'}</div>
          </div>
          <button id="btn-modal-up-bldg" class="btn-accent small" ${canUp ? '' : 'disabled'}>
            ${nearB.level < 3 ? `⬆ Upgrade to Lv.${nearB.level + 1}` : 'Maxed'}
          </button>
        </div>
      `;
    }

    if (s.buildings.length > 0) {
      slotHtml += `<div class="built-header">Base Structures (${s.buildings.length}) — Upgrade Production, Capacity & Durability</div>`;
      slotHtml += `<div class="built-list">`;
      for (const b of s.buildings) {
        const def = BUILDINGS[b.type];
        const upCost = s.getBuildingUpgradeCost(b);
        const canUp = b.level < 3 && s.canAfford(upCost);
        const needsRepair = b.level >= 3 && b.hp < b.maxHp;
        const canRepair = needsRepair && s.canAfford({ stone: 3, iron: 2 });
        slotHtml += `
          <div class="info-card">
            <h4><span>${def.icon} ${def.short}</span><span style="color:#fbbf24">Lv.${b.level}/3</span></h4>
            <p>${this.describeBuildingStats(s, b)} • HP ${Math.round(b.hp)}/${b.maxHp}</p>
            <div class="cost-row">${b.level < 3 ? this.formatCostHtml(upCost, s) : needsRepair ? this.formatCostHtml({ stone: 3, iron: 2 }, s) : '<span class="cost-ok">Max Efficiency</span>'}</div>
            <button class="${b.level < 3 ? 'btn-accent' : 'btn-crystal'} small" data-up-id="${b.id}" ${(canUp || canRepair) ? '' : 'disabled'}>
              ${b.level < 3 ? `⬆ Upgrade Lv.${b.level + 1}` : needsRepair ? '🔧 Repair' : 'Maxed'}
            </button>
          </div>
        `;
      }
      slotHtml += `</div>`;
    }

    nearSlot.innerHTML = slotHtml;
    nearSlot.querySelector('#btn-modal-up-bldg')?.addEventListener('click', () => {
      if (nearB && s.upgradeBuilding(nearB)) this.renderBuildModal(s);
    });
    nearSlot.querySelectorAll('[data-up-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-up-id');
        const target = s.buildings.find(b => b.id === id);
        if (target && s.upgradeBuilding(target)) this.renderBuildModal(s);
      });
    });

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
  }

  drawRadarMap(s) {
    const canvas = document.getElementById('map-canvas');
    const ctx = canvas.getContext('2d');
    const cellW = canvas.width / MAP_COLS;
    const cellH = canvas.height / MAP_ROWS;
    const grid = s.mapData.grid;

    const tileColors = {
      [TILES.WATER]: '#0c2d48',
      [TILES.LAVA]: '#ef4444',
      [TILES.HOT_ROCK]: '#7c2d12',
      [TILES.OBSIDIAN]: '#1e1b2e',
      [TILES.MOSS]: '#2d4a32'
    };

    for (let r = 0; r < MAP_ROWS; r++) {
      for (let c = 0; c < MAP_COLS; c++) {
        ctx.fillStyle = tileColors[grid[r][c]] || '#3f3a3d';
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

  showEndModal(result) {
    this.hideAll();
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
