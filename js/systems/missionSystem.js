export class MissionSystem {
  constructor(levelConfig) {
    this.levelConfig = levelConfig;
  }

  getObjectiveProgress(obj, ctx) {
    const { collected, resources, buildings, toolTier, suitTier, magma, elapsed } = ctx;

    switch (obj.type) {
      case 'collect':
        return { current: Math.min(obj.target, Math.floor(collected[obj.resource] || 0)), target: obj.target };
      case 'stockpile':
        return { current: Math.min(obj.target, Math.floor(resources[obj.resource] || 0)), target: obj.target };
      case 'build':
        return { current: Math.min(obj.target, buildings.filter(b => b.type === obj.building).length), target: obj.target };
      case 'upgrade_tool':
        return { current: Math.min(obj.target, toolTier), target: obj.target };
      case 'upgrade_suit':
        return { current: Math.min(obj.target, suitTier), target: obj.target };
      case 'upgrade_any': {
        const maxLv = buildings.reduce((m, b) => Math.max(m, b.level), 1);
        return { current: Math.min(obj.target, buildings.length > 0 ? maxLv : 0), target: obj.target };
      }
      case 'upgrade_building': {
        const maxLv = buildings
          .filter(b => b.type === obj.building)
          .reduce((m, b) => Math.max(m, b.level), 0);
        return { current: Math.min(obj.target, maxLv), target: obj.target };
      }
      case 'magma_below':
        return {
          current: magma <= obj.target ? 1 : 0,
          target: 1,
          display: `${Math.round(magma)}% / <=${obj.target}%`
        };
      case 'survive':
        return { current: Math.min(obj.target, Math.floor(elapsed)), target: obj.target };
      default:
        return { current: 0, target: 1 };
    }
  }

  getAllProgress(ctx) {
    return this.levelConfig.objectives.map(obj => ({
      ...obj,
      progress: this.getObjectiveProgress(obj, ctx)
    }));
  }

  areAllComplete(ctx) {
    return this.levelConfig.objectives.every(obj => {
      const p = this.getObjectiveProgress(obj, ctx);
      return p.current >= p.target;
    });
  }
}
