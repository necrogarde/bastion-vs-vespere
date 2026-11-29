// Canvas composition only: stage, grounded shadows, range cues, fighters, effects, then stable HUD.
import { FIELD } from './config.js';
import { drawAttackRange, drawFighter, drawGuard } from './art.js';
import { createStage } from './stage.js';
import { createHud } from './hud.js';

export function createRenderer(canvas) {
  const context = canvas.getContext('2d', { alpha: false });
  const stage = createStage();
  const hud = createHud();
  const view = { scale: 1, x: 0, y: 0, ratio: 1 };

  function resize() {
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const width = Math.max(1, Math.round(window.innerWidth * ratio));
    const height = Math.max(1, Math.round(window.innerHeight * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    view.ratio = ratio;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) * 0.5;
    view.y = (height - FIELD.height * view.scale) * 0.5;
  }

  function shadow(fighter) {
    const height = Math.max(0, FIELD.groundY - fighter.y);
    const scale = Math.max(0.35, 1 - height / 420);
    context.save();
    context.globalAlpha = 0.45 * scale;
    context.fillStyle = '#02050a';
    context.beginPath();
    context.ellipse(fighter.x, FIELD.groundY + 4, fighter.def.width * 0.72 * scale, 12 * scale, 0, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function draw(game, paused, time) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = '#05080d';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    context.save();
    const midpoint = (game.fighters[0].x + game.fighters[1].x) * 0.5;
    const distance = Math.abs(game.fighters[0].x - game.fighters[1].x);
    // Keep the whole duel centred, then move in close enough for both silhouettes to read.
    // The fit term also protects fighters at opposite arena edges without changing physics.
    const fitZoom = (FIELD.width - 160) / (distance + 320);
    const zoom = Math.min(1.42, 1.24 + Math.max(0, 1 - distance / 520) * 0.18, fitZoom);
    const cameraOffset = FIELD.width * 0.5 - midpoint;
    context.translate(FIELD.width * 0.5 + cameraOffset, FIELD.groundY);
    context.scale(zoom, zoom);
    context.translate(-FIELD.width * 0.5, -FIELD.groundY);
    if (game.state.shake > 0.2) {
      const frame = game.state.frames;
      context.translate(
        Math.sin(frame * 2.7) * game.state.shake,
        Math.cos(frame * 3.9) * game.state.shake * 0.55,
      );
    }
    stage.draw(context, time);
    for (const fighter of game.fighters) shadow(fighter);
    for (const fighter of game.fighters) drawAttackRange(context, fighter);
    for (const fighter of game.fighters) drawFighter(context, fighter, time);
    for (const fighter of game.fighters) drawGuard(context, fighter, time);
    game.effects.draw(context);
    context.restore();
    hud.draw(context, game, paused, time);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, resize };
}
