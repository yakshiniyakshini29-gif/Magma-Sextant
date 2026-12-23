import { generateAllTextures } from '../assets/textureFactory.js';

export class BootScene extends window.Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  create() {
    generateAllTextures(this);

    if (!this.anims.exists('player_walk')) {
      this.anims.create({
        key: 'player_walk',
        frames: [
          { key: 'player_0' },
          { key: 'player_1' },
          { key: 'player_2' },
          { key: 'player_3' }
        ],
        frameRate: 9,
        repeat: -1
      });
    }

    if (typeof window.__onPhaserBooted === 'function') {
      window.__onPhaserBooted(this.game);
    }
  }
}
