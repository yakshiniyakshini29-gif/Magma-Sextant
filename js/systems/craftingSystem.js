import { CRAFT_RECIPES, RESOURCE_MAP } from '../config/constants.js';
import { audio } from './audio.js';

export class CraftingSystem {
  constructor() {
    this.recipes = CRAFT_RECIPES;
  }

  craft(recipeId, { resourceMgr, survivalSys, buildings }) {
    const recipe = this.recipes.find(r => r.id === recipeId);
    if (!recipe) {
      return { ok: false, message: 'Unknown recipe', color: '#f87171' };
    }
    if (!resourceMgr.canAfford(recipe.cost)) {
      audio.playAlarm();
      return { ok: false, message: 'Insufficient Materials!', color: '#f87171' };
    }

    const out = recipe.output;
    if (out.resource) {
      const cap = resourceMgr.getMaxCapacity(buildings);
      if ((resourceMgr.resources[out.resource] || 0) >= cap) {
        audio.playAlarm();
        return { ok: false, message: `${RESOURCE_MAP[out.resource].name} Storage Full!`, color: '#fbbf24' };
      }
      resourceMgr.spend(recipe.cost);
      const { gained } = resourceMgr.add(out.resource, out.amount, true, buildings);
      audio.playBuild();
      const meta = RESOURCE_MAP[out.resource];
      return { ok: true, message: `Crafted +${gained} ${meta.name}`, color: meta.color };
    }

    resourceMgr.spend(recipe.cost);
    if (out.effect === 'cryo_coolant') {
      survivalSys.temperature = Math.max(28, survivalSys.temperature + out.tempDelta);
      survivalSys.magma = Math.max(0, survivalSys.magma + out.magmaDelta);
      audio.playUpgrade();
      return { ok: true, message: '-32°C  -6% Magma!', color: '#00e5ff' };
    }
    if (out.effect === 'heat_shield') {
      survivalSys.heatShieldTimer = Math.max(survivalSys.heatShieldTimer || 0, out.duration);
      audio.playUpgrade();
      return { ok: true, message: `Heat Shield ${out.duration}s!`, color: '#fbbf24' };
    }
    if (out.effect === 'med_kit') {
      survivalSys.health = Math.min(100, survivalSys.health + out.hpDelta);
      survivalSys.temperature = Math.max(28, survivalSys.temperature + out.tempDelta);
      audio.playConsume('food');
      return { ok: true, message: '+45 HP  -12°C', color: '#34d399' };
    }

    return { ok: false, message: 'Craft error', color: '#f87171' };
  }
}
