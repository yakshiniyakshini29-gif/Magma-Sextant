import { BootScene } from './scenes/BootScene.js';
import { GameScene } from './scenes/GameScene.js';
import { InputController } from './controls/inputController.js';
import { UIManager } from './ui/uiManager.js';

// Prevent accidental pinch-zoom, double-tap zoom, & context menu on mobile
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('touchmove', (e) => {
  if (e.touches.length > 1) e.preventDefault();
}, { passive: false });

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

let uiManager = null;
let touchControls = null;

window.__onPhaserBooted = (game) => {
  touchControls = new InputController({
    onMine: () => game.scene.getScene('GameScene')?.performMineAction(),
    onInteract: () => game.scene.getScene('GameScene')?.performInteractAction(),
    onConfirmBuild: () => game.scene.getScene('GameScene')?.confirmBuild(),
    onBuildToggle: () => uiManager?.openBuildModal(),
    onUpgrade: () => game.scene.getScene('GameScene')?.upgradeNearestBuilding(),
    onInventoryToggle: () => uiManager?.openInventory(),
    onMapToggle: () => uiManager?.openMap(),
    onDrinkWater: () => game.scene.getScene('GameScene')?.consumeWater(),
    onEatFood: () => game.scene.getScene('GameScene')?.consumeFood(),
    onPauseToggle: () => uiManager?.togglePause()
  });

  uiManager = new UIManager(game, touchControls);
  window.__magmaApp = { game, uiManager, touchControls };

  const autoSaveActiveRun = () => {
    const scene = game.scene.getScene('GameScene');
    if (scene?.isActiveRun && !scene.ended) {
      scene.saveSnapshot();
    }
  };
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') autoSaveActiveRun();
  });
  window.addEventListener('pagehide', autoSaveActiveRun);
};

const config = {
  type: window.Phaser.AUTO,
  parent: 'game-container',
  backgroundColor: '#0d090a',
  scale: {
    mode: window.Phaser.Scale.RESIZE,
    autoCenter: window.Phaser.Scale.CENTER_BOTH,
    width: window.innerWidth,
    height: window.innerHeight
  },
  render: {
    pixelArt: false,
    antialias: true,
    powerPreference: 'high-performance'
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { y: 0 },
      debug: false
    }
  },
  scene: [BootScene, GameScene]
};

new window.Phaser.Game(config);
