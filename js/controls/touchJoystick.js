export class TouchJoystick {
  constructor(joyBase, joyKnob) {
    this.joyBase = joyBase;
    this.joyKnob = joyKnob;
    this.activePointerId = null;
    this.vec = { x: 0, y: 0 };
    this.deadzone = 0.1;
    this.bind();
  }

  reset() {
    this.activePointerId = null;
    this.vec.x = 0;
    this.vec.y = 0;
    if (this.joyKnob) {
      this.joyKnob.style.transform = 'translate(-50%, -50%)';
    }
    this.joyBase?.classList.remove('active');
  }

  bind() {
    if (!this.joyBase || !this.joyKnob) return;

    const updateFromClient = (clientX, clientY) => {
      const rect = this.joyBase.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const maxR = Math.max(1, rect.width * 0.4);
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);

      if (dist > maxR) {
        dx = (dx / dist) * maxR;
        dy = (dy / dist) * maxR;
      }

      this.joyKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;

      const rawNorm = Math.min(1, dist / maxR);
      if (rawNorm < this.deadzone) {
        this.vec.x = 0;
        this.vec.y = 0;
      } else {
        const remapped = (rawNorm - this.deadzone) / (1 - this.deadzone);
        // Responsive curve: nimble low-speed positioning, crisp full-speed run
        const curved = Math.min(1, Math.pow(remapped, 0.92));
        const angle = Math.atan2(dy, dx);
        this.vec.x = Math.cos(angle) * curved;
        this.vec.y = Math.sin(angle) * curved;
      }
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

    const onRelease = (e) => {
      if (e.pointerId !== this.activePointerId) return;
      e.preventDefault();
      this.reset();
    };

    this.joyBase.addEventListener('pointerup', onRelease);
    this.joyBase.addEventListener('pointercancel', onRelease);
    this.joyBase.addEventListener('lostpointercapture', onRelease);
    window.addEventListener('blur', () => this.reset());
  }
}
