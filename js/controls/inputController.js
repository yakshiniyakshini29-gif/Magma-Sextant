import { storage } from '../systems/storage.js';
import { TouchJoystick } from './touchJoystick.js';
import { KeyboardControls } from './keyboardControls.js';

export class InputController {
  constructor(handlers = {}) {
    this.joystick = new TouchJoystick(
      document.getElementById('joy-base'),
      document.getElementById('joy-knob')
    );
    this.keyboard = new KeyboardControls(handlers);
  }

  get joyVec() {
    return this.joystick.vec;
  }

  set joyVec(vec) {
    this.joystick.vec = vec;
  }

  vibrate(ms = 14) {
    if (storage.data.settings.vibration && navigator.vibrate) {
      try {
        navigator.vibrate(ms);
      } catch {}
    }
  }

  getMoveVector() {
    return this.keyboard.getVector() || { x: this.joystick.vec.x, y: this.joystick.vec.y };
  }
}
