// Fighter state and legal actions. Attack startup, active frames and recovery are distinct;
// no draw code or browser API lives here.
import { FIELD, PHYSICS } from './config.js';

export const EVENT_JUMP = 1;
export const EVENT_LAND = 2;
export const EVENT_ATTACK = 4;

export function createFighter(definition, x, facing) {
  return {
    def: definition,
    x,
    y: FIELD.groundY,
    vx: 0,
    vy: 0,
    facing,
    health: definition.maxHealth,
    meter: 25,
    guard: 100,
    wins: 0,
    state: 'idle',
    stateFrame: 0,
    attack: null,
    attackHit: false,
    attackAerial: false,
    buffer: null,
    bufferFrames: 0,
    jumpBuffer: 0,
    guardHeld: false,
    guardAge: 0,
    guardRecovery: 0,
    guardRegenDelay: 0,
    flash: 0,
    walkTime: 0,
    landSquash: 0,
    deniedFrames: 0,
    lastAttack: '',
    soundPlayed: false,
    armorAvailable: false,
  };
}

export function resetFighter(fighter, x, facing) {
  fighter.x = x;
  fighter.y = FIELD.groundY;
  fighter.vx = 0;
  fighter.vy = 0;
  fighter.facing = facing;
  fighter.health = fighter.def.maxHealth;
  fighter.guard = 100;
  fighter.meter = Math.max(25, fighter.meter);
  fighter.state = 'idle';
  fighter.stateFrame = 0;
  fighter.attack = null;
  fighter.attackHit = false;
  fighter.attackAerial = false;
  fighter.buffer = null;
  fighter.bufferFrames = 0;
  fighter.jumpBuffer = 0;
  fighter.guardAge = 0;
  fighter.guardRecovery = 0;
  fighter.flash = 0;
  fighter.landSquash = 0;
  fighter.deniedFrames = 0;
  fighter.soundPlayed = false;
  fighter.armorAvailable = false;
}

export function canAct(fighter) {
  const neutral = fighter.state === 'idle' || fighter.state === 'walk';
  const airborne = fighter.state === 'jump' && fighter.y < FIELD.groundY;
  return (neutral || airborne) && fighter.guardRecovery <= 0;
}

export function queueAttack(fighter, kind) {
  const move = fighter.def.moves[kind];
  if (!move) return false;
  if ((move.meterCost ?? 0) > fighter.meter && canAct(fighter)) {
    fighter.deniedFrames = 35;
    return false;
  }
  fighter.buffer = kind;
  fighter.bufferFrames = PHYSICS.bufferFrames;
  return true;
}

export function beginAttack(fighter, kind) {
  const move = fighter.def.moves[kind];
  if (!move || (move.meterCost ?? 0) > fighter.meter) return false;
  fighter.meter = Math.min(100, fighter.meter - (move.meterCost ?? 0) + move.meter);
  fighter.state = 'attack';
  fighter.stateFrame = 0;
  fighter.attack = move;
  fighter.attackAerial = fighter.y < FIELD.groundY - 4;
  fighter.attackHit = false;
  fighter.buffer = null;
  fighter.bufferFrames = 0;
  fighter.lastAttack = kind;
  fighter.soundPlayed = false;
  fighter.armorAvailable = Boolean(move.armor);
  fighter.vx *= 0.45;
  if (fighter.attackAerial && kind === 'heavy') fighter.vy = Math.max(fighter.vy, 8.5);
  return true;
}

export function advanceFighter(fighter, input, opponent, effects) {
  let events = 0;
  fighter.stateFrame += 1;
  fighter.flash = Math.max(0, fighter.flash - 1);
  fighter.deniedFrames = Math.max(0, fighter.deniedFrames - 1);
  fighter.landSquash = Math.max(0, fighter.landSquash - 1);
  fighter.guardRecovery = Math.max(0, fighter.guardRecovery - 1);
  fighter.guardRegenDelay = Math.max(0, fighter.guardRegenDelay - 1);
  fighter.guardHeld = Boolean(input.guard);
  fighter.jumpBuffer = Math.max(0, fighter.jumpBuffer - 1);
  fighter.bufferFrames = Math.max(0, fighter.bufferFrames - 1);
  if (fighter.bufferFrames === 0) fighter.buffer = null;
  if (input.jump && canAct(fighter) && fighter.y >= FIELD.groundY) fighter.jumpBuffer = PHYSICS.jumpBufferFrames;

  if (!fighter.guardHeld && fighter.state !== 'block' && fighter.state !== 'blockstun' && fighter.guardRegenDelay === 0) {
    fighter.guard = Math.min(100, fighter.guard + 0.2);
  }

  const grounded = fighter.y >= FIELD.groundY;
  if (fighter.state === 'ko') {
    fighter.vx *= 0.94;
    fighter.x = Math.max(PHYSICS.arenaLeft, Math.min(PHYSICS.arenaRight, fighter.x + fighter.vx));
    if (!grounded) {
      fighter.vy = Math.min(PHYSICS.maxFall, fighter.vy + PHYSICS.gravity);
      fighter.y = Math.min(FIELD.groundY, fighter.y + fighter.vy);
    }
    return events;
  }

  if (fighter.state === 'hitstun') {
    fighter.vx *= 0.975;
    if (fighter.stateFrame >= fighter.stunFrames) {
      fighter.state = grounded ? 'idle' : 'jump';
      fighter.stateFrame = 0;
    }
  } else if (fighter.state === 'blockstun') {
    fighter.vx *= 0.86;
    fighter.guardRecovery = PHYSICS.guardRecovery;
    if (fighter.stateFrame >= fighter.stunFrames) {
      fighter.state = fighter.guardHeld && grounded ? 'block' : 'idle';
      fighter.stateFrame = 0;
      fighter.guardAge = 0;
    }
  } else if (fighter.state === 'attack') {
    const move = fighter.attack;
    if (move.kind === 'wave' && fighter.stateFrame < move.startup + move.active) {
      fighter.vx += fighter.facing * 0.13;
    }
    fighter.vx *= grounded ? 0.9 : 0.985;
    if (fighter.stateFrame >= move.startup + move.active + move.recovery) {
      fighter.state = grounded ? 'idle' : 'jump';
      fighter.stateFrame = 0;
      fighter.attack = null;
      fighter.vx *= 0.6;
      if (fighter.buffer) beginAttack(fighter, fighter.buffer);
      return events | EVENT_ATTACK;
    }
  } else if (fighter.guardRecovery <= 0) {
    if (fighter.buffer && canAct(fighter) && beginAttack(fighter, fighter.buffer)) return events | EVENT_ATTACK;
    if (fighter.jumpBuffer > 0 && grounded && canAct(fighter)) {
      fighter.vy = fighter.def.jump;
      fighter.y -= 1;
      fighter.state = 'jump';
      fighter.stateFrame = 0;
      fighter.jumpBuffer = 0;
      fighter.vx += fighter.facing * 0.2;
      effects.dust(fighter.x, FIELD.groundY, fighter.def.color, 7);
      events |= EVENT_JUMP;
    } else if (input.guard && grounded && (canAct(fighter) || fighter.state === 'block')) {
      if (fighter.state !== 'block') {
        fighter.state = 'block';
        fighter.stateFrame = 0;
        fighter.guardAge = 0;
        fighter.vx *= 0.35;
      }
      fighter.guardAge += 1;
      events |= EVENT_ATTACK;
    } else if (fighter.state === 'block') {
      fighter.state = 'idle';
      fighter.stateFrame = 0;
      fighter.guardRecovery = PHYSICS.guardRecovery;
    } else {
      const direction = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      const control = fighter.guardRecovery > 0 ? 0.35 : 1;
      if (direction !== 0) {
        fighter.vx += direction * fighter.def.acceleration * control;
        fighter.vx = Math.max(-fighter.def.speed * control, Math.min(fighter.def.speed * control, fighter.vx));
        fighter.state = grounded ? 'walk' : 'jump';
        fighter.walkTime += Math.abs(fighter.vx) * 0.045;
      } else {
        fighter.vx *= grounded ? fighter.def.friction : 0.96;
        if (Math.abs(fighter.vx) < 0.08) fighter.vx = 0;
        fighter.state = grounded ? 'idle' : 'jump';
      }
      if (canAct(fighter) && Math.abs(opponent.x - fighter.x) > 8) fighter.facing = opponent.x > fighter.x ? 1 : -1;
    }
  } else {
    fighter.state = grounded ? 'idle' : 'jump';
  }

  if (fighter.y < FIELD.groundY || fighter.vy < 0) {
    const gravity = PHYSICS.gravity * (fighter.vy < 0 && !input.jump ? 1.55 : 1);
    fighter.vy = Math.min(PHYSICS.maxFall, fighter.vy + gravity);
    fighter.y += fighter.vy;
  }
  if (fighter.y >= FIELD.groundY) {
    const wasAirborne = fighter.vy > 1;
    fighter.y = FIELD.groundY;
    fighter.vy = 0;
    if (wasAirborne && fighter.state !== 'attack') {
      fighter.state = input.guard ? 'block' : 'idle';
      fighter.stateFrame = 0;
      fighter.landSquash = 10;
      effects.dust(fighter.x, FIELD.groundY, '#aab2b8', 10);
      events |= EVENT_LAND;
    }
  }

  fighter.x += fighter.vx;
  if (fighter.x < PHYSICS.arenaLeft) {
    fighter.x = PHYSICS.arenaLeft;
    fighter.vx = Math.max(0, fighter.vx);
  } else if (fighter.x > PHYSICS.arenaRight) {
    fighter.x = PHYSICS.arenaRight;
    fighter.vx = Math.min(0, fighter.vx);
  }
  return events;
}

export function attackIsActive(fighter) {
  return fighter.state === 'attack' && !fighter.attackHit &&
    fighter.stateFrame >= fighter.attack.startup &&
    fighter.stateFrame < fighter.attack.startup + fighter.attack.active;
}

export function attackBox(fighter) {
  const move = fighter.attack;
  const aerial = fighter.attackAerial;
  const low = move.kind === 'wave';
  const start = fighter.x + fighter.facing * 14;
  const end = fighter.x + fighter.facing * move.range;
  const top = low ? FIELD.groundY - 58 : aerial ? fighter.y - 82 : fighter.y - fighter.def.height + 12;
  const bottom = low ? FIELD.groundY + 8 : aerial ? fighter.y + 28 : fighter.y - 8;
  return {
    left: Math.min(start, end), right: Math.max(start, end), top, bottom,
    facing: fighter.facing,
  };
}

export function hurtBox(fighter) {
  return {
    left: fighter.x - fighter.def.width * 0.5,
    right: fighter.x + fighter.def.width * 0.5,
    top: fighter.y - fighter.def.height,
    bottom: fighter.y,
  };
}

export function attackOverlaps(attacker, defender) {
  const hit = attackBox(attacker);
  const hurt = hurtBox(defender);
  if (hit.right <= hurt.left || hit.left >= hurt.right || hit.bottom <= hurt.top || hit.top >= hurt.bottom) return false;
  return (defender.x - attacker.x) * attacker.facing > -defender.def.width * 0.35;
}
