const ACTION_KEYS = {
  Space: 'onMine',
  KeyE: 'onMine',
  KeyQ: 'onInteract',
  Enter: 'onConfirmBuild',
  KeyB: 'onBuildToggle',
  KeyF: 'onUpgrade',
  KeyU: 'onUpgrade',
  KeyI: 'onInventoryToggle',
  KeyC: 'onInventoryToggle',
  KeyM: 'onMapToggle',
  Digit1: 'onDrinkWater',
  Digit2: 'onEatFood',
  Escape: 'onPauseToggle',
  KeyP: 'onPauseToggle'
};

const PREVENT_SCROLL_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space']);

export class KeyboardControls {
  constructor(handlers = {}) {
    this.handlers = handlers;
    this.keys = new Set();
    this.bind();
  }

  bind() {
    window.addEventListener('keydown', (e) => {
      const { code } = e;
      this.keys.add(code);

      if (PREVENT_SCROLL_KEYS.has(code)) {
        e.preventDefault();
      }
      if (e.repeat) return;

      const handlerName = ACTION_KEYS[code];
      if (handlerName) {
        this.handlers[handlerName]?.();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
    });
  }

  getVector() {
    let kx = 0;
    let ky = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) kx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) kx += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) ky -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) ky += 1;

    if (kx === 0 && ky === 0) return null;
    const len = Math.hypot(kx, ky);
    return { x: kx / len, y: ky / len };
  }
}
