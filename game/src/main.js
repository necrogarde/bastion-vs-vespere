// Boot, fixed-step loop and screen flow. ?shot= uses the same rules with a legal-input autopilot.
import { PHYSICS, STEP } from './config.js';
import { createInput, ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE } from './input.js';
import { createGame } from './combat.js';
import { createRenderer } from './renderer.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const game = createGame();
const renderer = createRenderer(canvas);
const audio = createAudio();
const input = createInput(canvas, () => audio.unlock());
let paused = false;
let accumulator = 0;
let last = performance.now();

function announce(message) {
  status.textContent = message;
}

function handleActions() {
  const actions = input.takeActions();
  if (actions & ACTION_MUTE) announce(audio.toggle() ? 'Son coupé.' : 'Son activé.');
  if (actions & ACTION_CONFIRM) {
    if (game.state.phase === 'title' || game.state.phase === 'matchOver') {
      game.startMatch();
      input.clearPresses();
      accumulator = 0;
      paused = false;
      announce('Nécrogarde. Round un. Combattez.');
      return;
    }
    if (paused) paused = false;
  }
  if (actions & ACTION_PAUSE) {
    const canPause = game.state.phase !== 'title' && game.state.phase !== 'matchOver';
    if (canPause) {
      paused = !paused;
      input.clearPresses();
      announce(paused ? 'Pause.' : 'Combat repris.');
    }
  }
}

function consumeEvents() {
  for (const event of game.drainEvents()) {
    audio.play(event);
    if (event.type === 'hit') {
      const defender = game.fighters[event.defender];
      announce(`${defender.def.name} touché. ${Math.ceil(defender.health)} points de vie.`);
    } else if (event.type === 'parry') {
      announce(`Parade parfaite de ${game.fighters[event.defender].def.name}.`);
    } else if (event.type === 'armor') {
      announce(`${game.fighters[event.defender].def.name} encaisse avec son armure.`);
    } else if (event.type === 'guardbreak') {
      announce(`${game.fighters[event.defender].def.name} : garde brisée.`);
    } else if (event.type === 'ko') {
      announce(`${game.fighters[event.winner].def.name} remporte le round.`);
    } else if (event.type === 'matchover') {
      announce(`${game.fighters[event.winner].def.name} remporte le match. Espace pour la revanche.`);
    }
  }
}

function frame(now) {
  requestAnimationFrame(frame);
  const elapsed = Math.min(0.1, Math.max(0, (now - last) / 1000));
  last = now;
  handleActions();
  if (paused) {
    input.takePresses();
    accumulator = 0;
  } else {
    accumulator += elapsed;
    while (accumulator >= STEP) {
      game.step(input.sample(), input.takePresses());
      consumeEvents();
      accumulator -= STEP;
    }
  }
  renderer.draw(game, paused, now);
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.state.phase !== 'title' && game.state.phase !== 'matchOver') {
    paused = true;
    input.clear();
    announce('Pause automatique.');
  }
  last = performance.now();
});

// Read-only telemetry supports accessible testing without offering gameplay cheats.
window.necrogarde = Object.freeze({
  version: '1.0.0',
  snapshot: () => game.snapshot(),
  rules: Object.freeze({ parryFrames: PHYSICS.parryFrames, bufferFrames: PHYSICS.bufferFrames, fixedStep: STEP }),
});

const shot = new URLSearchParams(window.location.search).get('shot');
if (shot) {
  const scene = stageShot(shot, game);
  let paints = 0;
  function paint(now) {
    renderer.draw(game, false, now);
    paints += 1;
    if (paints < 3) requestAnimationFrame(paint);
    else {
      window.__shotReady = true;
      window.__shotScene = scene.name;
      announce(`Capture ${scene.name}. ${scene.snapshot.fighters[0].health} points pour Bastion, ${scene.snapshot.fighters[1].health} pour Vespère.`);
    }
  }
  requestAnimationFrame(paint);
} else {
  announce('Nécrogarde, Écho de Cendre. Espace ou clic pour commencer le duel local.');
  requestAnimationFrame(frame);
}
