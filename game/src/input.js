// Keyboard and mouse controls: arrows or WASD bank and pitch,
// Shift and Ctrl work the throttle, G drops the gear, P pauses.
export class FlightInput {
  constructor(canvas, onFirstInput, onAction) {
    this.keys = new Set();
    this.mouseRoll = 0;
    this.mousePitch = 0;
    this.dragging = false;
    window.addEventListener('keydown', (event) => {
      onFirstInput();
      const key = event.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
      if (!event.repeat) onAction(key);
      this.keys.add(key);
    });
    window.addEventListener('keyup', (event) => this.keys.delete(event.key.toLowerCase()));
    canvas.addEventListener('pointerdown', (event) => {
      onFirstInput();
      this.dragging = true;
      this.dragX = event.clientX;
      this.dragY = event.clientY;
    });
    window.addEventListener('pointermove', (event) => {
      if (!this.dragging) return;
      this.mouseRoll = Math.max(-1, Math.min(1, (event.clientX - this.dragX) / 130));
      this.mousePitch = Math.max(-1, Math.min(1, (this.dragY - event.clientY) / 130));
    });
    window.addEventListener('pointerup', () => {
      this.dragging = false;
      this.mouseRoll = 0;
      this.mousePitch = 0;
    });
  }

  read() {
    const held = (...names) => names.some((name) => this.keys.has(name));
    return {
      roll: (held('arrowright', 'd') ? 1 : 0) - (held('arrowleft', 'a') ? 1 : 0) + this.mouseRoll,
      pitch: (held('arrowup', 'w') ? 1 : 0) - (held('arrowdown', 's') ? 1 : 0) + this.mousePitch,
      throttle: (held('shift') ? 1 : 0) - (held('control') ? 1 : 0),
    };
  }
}
