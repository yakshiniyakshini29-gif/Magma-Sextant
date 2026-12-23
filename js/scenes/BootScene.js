import { generateAllTextures } from '../assets/textureFactory.js';

export class BootScene extends window.Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  create() {
    generateAllTextures(this);

    const animSpecs = [
      { key: 'player_idle', frames: ['player_idle_0', 'player_idle_1'], frameRate: 3, repeat: -1 },
      { key: 'player_walk', frames: ['player_0', 'player_1', 'player_2', 'player_3'], frameRate: 8, repeat: -1 },
      { key: 'player_run', frames: ['player_run_0', 'player_run_1', 'player_run_2', 'player_run_3'], frameRate: 13, repeat: -1 },
      { key: 'player_mine', frames: ['player_mine_0', 'player_mine_1', 'player_mine_2'], frameRate: 14, repeat: 0 },
      { key: 'player_collect', frames: ['player_collect_0', 'player_collect_1'], frameRate: 8, repeat: 0 },
      { key: 'player_build', frames: ['player_build_0', 'player_build_1', 'player_build_2'], frameRate: 12, repeat: 0 },
      { key: 'player_hurt', frames: ['player_hurt_0', 'player_hurt_1'], frameRate: 12, repeat: 1 }
    ];

    for (const spec of animSpecs) {
      if (!this.anims.exists(spec.key)) {
        this.anims.create({
          key: spec.key,
          frames: spec.frames.map(k => ({ key: k })),
          frameRate: spec.frameRate,
          repeat: spec.repeat
        });
      }
    }

    if (typeof window.__onPhaserBooted === 'function') {
      window.__onPhaserBooted(this.game);
    }
  }
}
