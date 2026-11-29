// Focused rule checks for armour, buffered attacks, aerial state and timeout resolution.
import assert from 'node:assert/strict';
import { createGame } from '../game/src/combat.js';
import { beginAttack, queueAttack } from '../game/src/fighters.js';

const idle = () => [
  { left: false, right: false, jump: false, guard: false },
  { left: false, right: false, jump: false, guard: false },
];

function freshFight() {
  const game = createGame();
  game.startMatch();
  while (game.state.phase === 'intro') game.step(idle(), []);
  game.drainEvents();
  return game;
}

{
  const game = freshFight();
  const [bastion, vespere] = game.fighters;
  bastion.x = 600;
  vespere.x = 735;
  bastion.meter = 100;
  beginAttack(bastion, 'special');
  beginAttack(vespere, 'light');
  let armored = false;
  for (let frame = 0; frame < 12 && !armored; frame += 1) {
    game.step(idle(), []);
    armored = game.drainEvents().some((event) => event.type === 'armor' && event.defender === 0);
  }
  assert.ok(armored, 'Séisme absorbs a hit during startup');
  assert.equal(bastion.state, 'attack', 'armour preserves the attack');
  assert.equal(bastion.armorAvailable, false, 'armour is consumed once');
  assert.ok(bastion.health > 1000 && bastion.health < 1100, 'armour reduces but does not negate damage');
  console.log('PASS one-hit Séisme armour');
}

{
  const game = freshFight();
  const fighter = game.fighters[0];
  beginAttack(fighter, 'heavy');
  fighter.stateFrame = fighter.attack.startup + fighter.attack.active + fighter.attack.recovery - 1;
  queueAttack(fighter, 'light');
  game.step(idle(), []);
  assert.equal(fighter.lastAttack, 'light');
  assert.equal(fighter.state, 'attack');
  console.log('PASS buffered attack starts on the first available frame');
}

{
  const game = freshFight();
  const fighter = game.fighters[0];
  fighter.state = 'jump';
  fighter.y = 450;
  beginAttack(fighter, 'light');
  assert.equal(fighter.attackAerial, true);
  console.log('PASS aerial attack state');
}

{
  const game = freshFight();
  game.fighters[0].health = 800;
  game.fighters[1].health = 300;
  game.state.timerFrames = 1;
  game.step(idle(), []);
  assert.equal(game.state.phase, 'roundOver');
  assert.equal(game.state.roundWinner, 0);
  assert.equal(game.state.endReason, 'TEMPS ÉCOULÉ');
  console.log('PASS timeout awards the healthier fighter');
}
