export class TouchJoystick {
  constructor(joyBase, joyKnob) {
    this.joyBase = joyBase;
    this.joyKnob = joyKnob;
    this.activePointerId = null;
    this.vec = { x: 0, y: 0 };
    this.bind();
  }

  bind() {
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
        this.vec.x = 0;
        this.vec.y = 0;
      } else {
        const angle = Math.atan2(dy, dx);
        this.vec.x = Math.cos(angle) * norm;
        this.vec.y = Math.sin(angle) * norm;
      }
    };

    const reset = () => {
      this.activePointerId = null;
      this.vec.x = 0;
      this.vec.y = 0;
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
      reset();
    });

    this.joyBase.addEventListener('pointercancel', (e) => {
      if (e.pointerId !== this.activePointerId) return;
      reset();
    });
  }
}
