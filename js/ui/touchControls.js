import { storage } from '../systems/storage.js';

export class TouchControls {
  constructor(handlers) {
    this.handlers = handlers;
    this.joyBase = document.getElementById('joy-base');
    this.joyKnob = document.getElementById('joy-knob');

    this.activePointerId = null;
    this.joyVec = { x: 0, y: 0 };
    this.keys = new Set();

    this.bindJoystick();
    this.bindKeyboard();
  }

  vibrate(ms = 14) {
    if (storage.data.settings.vibration && navigator.vibrate) {
      try {
        navigator.vibrate(ms);
      } catch {}
    }
  }

  bindJoystick() {
    if (!this.joyBase || !this.joyKnob) return;

    const updateFromClient = (clientX, clientY) => {
      const rect = this.joyBase.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const maxR = rect.width * 0.38;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);

      if (dist > maxR) {
        dx = (dx / dist) * maxR;
        dy = (dy / dist) * maxR;
      }

      this.joyKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;

      const norm = Math.min(1, dist / maxR);
      if (norm < 0.14) {
        this.joyVec.x = 0;
        this.joyVec.y = 0;
      } else {
        const angle = Math.atan2(dy, dx);
        this.joyVec.x = Math.cos(angle) * norm;
        this.joyVec.y = Math.sin(angle) * norm;
      }
    };

    const resetJoy = () => {
      this.activePointerId = null;
      this.joyVec.x = 0;
      this.joyVec.y = 0;
      this.joyKnob.style.transform = 'translate(-50%, -50%)';
      this.joyBase.classList.remove('active');
    };

    this.joyBase.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (this.activePointerId !== null) return;
      this.activePointerId = e.pointerId;
      try {
        this.joyBase.setPointerCapture(e.pointerId);
      } catch {}
      this.joyBase.classList.add('active');
      updateFromClient(e.clientX, e.clientY);
    });

    this.joyBase.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.activePointerId) return;
      e.preventDefault();
      updateFromClient(e.clientX, e.clientY);
    });

    this.joyBase.addEventListener('pointerup', (e) => {
      if (e.pointerId !== this.activePointerId) return;
      e.preventDefault();
      resetJoy();
    });

    this.joyBase.addEventListener('pointercancel', (e) => {
      if (e.pointerId !== this.activePointerId) return;
      resetJoy();
    });
  }

  bindKeyboard() {
    window.addEventListener('keydown', (e) => {
      const code = e.code;
      this.keys.add(code);

      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
        e.preventDefault();
      }
      if (e.repeat) return;

      if (code === 'Space' || code === 'KeyE') this.handlers.onMine?.();
      else if (code === 'KeyB') this.handlers.onBuildToggle?.();
      else if (code === 'KeyF' || code === 'KeyU') this.handlers.onUpgrade?.();
      else if (code === 'KeyI') this.handlers.onInventoryToggle?.();
      else if (code === 'KeyM') this.handlers.onMapToggle?.();
      else if (code === 'Digit1') this.handlers.onDrinkWater?.();
      else if (code === 'Digit2') this.handlers.onEatFood?.();
      else if (code === 'Escape' || code === 'KeyP') this.handlers.onPauseToggle?.();
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });
  }

  getMoveVector() {
    let kx = 0;
    let ky = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) kx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) kx += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) ky -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) ky += 1;

    if (kx !== 0 || ky !== 0) {
      const len = Math.hypot(kx, ky);
      return { x: kx / len, y: ky / len };
    }
    return { x: this.joyVec.x, y: this.joyVec.y };
  }
}
