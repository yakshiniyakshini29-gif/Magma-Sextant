import { HUDController } from './hudController.js';
import { MenuController } from './menuController.js';
import { ModalController } from './modalController.js';

export class UIManager {
  constructor(game, touchControls) {
    this.game = game;
    this.touchControls = touchControls;
    this.currentState = null;

    const getScene = () => this.getScene();

    this.menu = new MenuController({
      touchControls,
      onLaunchLevel: (levelId, snap) => this.launchLevel(levelId, snap)
    });

    this.modals = new ModalController({
      getScene,
      onLaunchLevel: (levelId, snap) => this.launchLevel(levelId, snap),
      onOpenSettings: () => this.menu.openSettings(),
      onQuitToMenu: () => {
        this.hud.hide();
        this.menu.showMainMenu();
      },
      onResumeCheck: () => this.resumeIfInGame()
    });

    this.hud = new HUDController({
      getScene,
      touchControls,
      onOpenInventory: () => this.openInventory(),
      onOpenMap: () => this.openMap(),
      onOpenBuild: () => this.openBuildModal(),
      onTogglePause: () => this.togglePause()
    });
  }

  getScene() {
    return this.game.scene.getScene('GameScene');
  }

  resumeIfInGame() {
    if (!this.modals.hasOpenModal() && this.hud.isVisible()) {
      this.getScene()?.setPaused(false);
    }
  }

  launchLevel(levelId, resumeSnapshot = null) {
    this.modals.hideAll();
    this.menu.hideMainMenu();
    this.hud.show();

    const scene = this.getScene();
    scene.inputSource = this.touchControls;
    scene.onStateUpdate = (state) => {
      this.currentState = state;
      this.hud.update(state);
    };
    scene.onGameEnd = (result) => this.modals.showEndModal(result);

    if (this.game.scene.isActive('GameScene')) {
      scene.scene.restart({ levelId, resumeSnapshot });
    } else {
      this.game.scene.start('GameScene', { levelId, resumeSnapshot });
    }
  }

  openInventory() {
    this.modals.openInventory();
  }

  openBuildModal() {
    this.modals.openBuild();
  }

  openMap() {
    this.modals.openMap();
  }

  togglePause() {
    this.modals.togglePause();
  }
}
