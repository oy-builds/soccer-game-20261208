// Coral Coast Cup — bootstrap: wire input, world and renderer into a loop.

import { Input } from './input.js';
import { World } from './world.js';
import { Renderer } from './render.js';
import { SoundBox } from './audio.js';
import { applyShotScene } from './shots.js';

const canvas = document.getElementById('pitch-canvas');
const sound = new SoundBox();
const input = new Input(canvas);
const world = new World(sound);
const renderer = new Renderer(canvas);

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) applyShotScene(world, shot);

// Any first interaction unlocks the WebAudio crowd.
addEventListener('pointerdown', () => sound.ensure(), { once: true });
addEventListener('keydown', () => sound.ensure(), { once: true });

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  if (!shot) {
    const actions = input.consume();
    world.update(dt, input, actions);
  } else if (shot === 'goal' || shot === 'play') {
    // Keep celebrations and the crowd alive in screenshot scenes.
    world.time += dt;
    if (world.crowdJump > 0) world.crowdJump = Math.max(0.35, world.crowdJump - dt * 0.2);
  } else {
    world.time += dt;
  }
  renderer.draw(world);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
