// Coral Coast Cup — keyboard and mouse input state.

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.mouse = { x: 0, y: 0, down: false, clicked: false };
    this.passPressed = false;
    this.shootPressed = false;
    this.switchPressed = false;

    addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      if (!e.repeat) {
        if (e.key === ' ' || e.key === 'Enter') this.passPressed = true;
        if (e.key === 'j' || e.key === 'J') this.shootPressed = true;
        if (e.key === 'k' || e.key === 'K') this.switchPressed = true;
      }
      this.keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    });
    addEventListener('keyup', (e) => {
      this.keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    });

    const toLocal = (e) => {
      const r = canvas.getBoundingClientRect();
      return {
        x: (e.clientX - r.left) * (canvas.width / r.width),
        y: (e.clientY - r.top) * (canvas.height / r.height),
      };
    };
    canvas.addEventListener('mousemove', (e) => {
      const p = toLocal(e);
      this.mouse.x = p.x;
      this.mouse.y = p.y;
    });
    canvas.addEventListener('mousedown', (e) => {
      const p = toLocal(e);
      this.mouse.x = p.x;
      this.mouse.y = p.y;
      this.mouse.down = true;
      this.mouse.clicked = true;
    });
    addEventListener('mouseup', () => { this.mouse.down = false; });
  }

  moveVector() {
    let x = 0;
    let y = 0;
    if (this.keys.has('a') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('d') || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has('w') || this.keys.has('ArrowUp')) y -= 1;
    if (this.keys.has('s') || this.keys.has('ArrowDown')) y += 1;
    const len = Math.hypot(x, y) || 1;
    return { x: x / len, y: y / len, active: x !== 0 || y !== 0 };
  }

  sprinting() {
    return this.keys.has('Shift');
  }

  // One-shot flags are consumed once per frame by the world update.
  consume() {
    const out = {
      pass: this.passPressed,
      shoot: this.shootPressed,
      switchPlayer: this.switchPressed,
      click: this.mouse.clicked,
    };
    this.passPressed = false;
    this.shootPressed = false;
    this.switchPressed = false;
    this.mouse.clicked = false;
    return out;
  }
}
