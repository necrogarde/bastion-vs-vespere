// The complete duel rules: rounds, hit detection, guard/parry, hitstop, meter and match flow.
// Rendering and sound only consume the events returned by drainEvents().
import { BASTION, FIELD, PHYSICS, ROUND_SECONDS, ROUNDS_TO_WIN, VESPERE } from './config.js';
import {
  advanceFighter, attackBox, attackIsActive, attackOverlaps, beginAttack,
  createFighter, hurtBox, queueAttack, resetFighter,
} from './fighters.js';
import { createEffects } from './effects.js';

const EMPTY_INPUT = { left: false, right: false, jump: false, guard: false };

export function createGame() {
  const effects = createEffects();
  const fighters = [
    createFighter(BASTION, 390, 1),
    createFighter(VESPERE, 890, -1),
  ];
  const state = {
    phase: 'title',
    round: 1,
    timerFrames: ROUND_SECONDS * 60,
    timer: ROUND_SECONDS,
    phaseFrames: 0,
    frames: 0,
    hitstop: 0,
    shake: 0,
    suddenDeath: false,
    roundWinner: null,
    matchWinner: null,
    endReason: '',
    banner: '',
    bannerFrames: 0,
    combo: null,
    lastMove: null,
  };
  let events = [];

  function emit(type, detail = {}) {
    events.push({ type, ...detail });
  }

  function clearCombo() {
    state.combo = null;
  }

  function setBanner(text, frames = 60) {
    state.banner = text;
    state.bannerFrames = frames;
  }

  function beginRound() {
    resetFighter(fighters[0], 390, 1);
    resetFighter(fighters[1], 890, -1);
    if (state.suddenDeath) {
      fighters[0].health = 1;
      fighters[1].health = 1;
    }
    state.timerFrames = ROUND_SECONDS * 60;
    state.timer = ROUND_SECONDS;
    state.phase = 'intro';
    state.phaseFrames = 120;
    state.roundWinner = null;
    state.endReason = '';
    state.hitstop = 0;
    state.combo = null;
    effects.clear();
    setBanner(state.suddenDeath ? 'MORT SUBITE' : `ROUND ${state.round}`, 75);
    emit('round');
  }

  function startMatch() {
    fighters[0].wins = 0;
    fighters[1].wins = 0;
    fighters[0].meter = 25;
    fighters[1].meter = 25;
    state.round = 1;
    state.suddenDeath = false;
    state.matchWinner = null;
    state.frames = 0;
    beginRound();
  }

  function finishRound(winner, reason) {
    if (state.phase !== 'fight') return;
    fighters[winner].wins += 1;
    state.roundWinner = winner;
    state.endReason = reason;
    state.phase = 'roundOver';
    state.phaseFrames = 210;
    state.hitstop = Math.max(state.hitstop, 10);
    state.shake = 14;
    setBanner(`${fighters[winner].def.name} REMPORTE LE ROUND`, 150);
    emit('ko', { winner });
    if (fighters[winner].wins >= ROUNDS_TO_WIN) state.matchWinner = winner;
  }

  function timeout() {
    const delta = fighters[0].health / fighters[0].def.maxHealth - fighters[1].health / fighters[1].def.maxHealth;
    if (Math.abs(delta) > 0.0001) {
      finishRound(delta > 0 ? 0 : 1, 'TEMPS ÉCOULÉ');
    } else if (fighters[0].meter !== fighters[1].meter) {
      finishRound(fighters[0].meter > fighters[1].meter ? 0 : 1, 'ÉCHO SUPÉRIEUR');
    } else {
      state.suddenDeath = true;
      beginRound();
      setBanner('MORT SUBITE · UN SEUL COUP', 110);
    }
  }

  function contactPoint(attacker, defender, move) {
    const hit = attackBox(attacker);
    const hurt = hurtBox(defender);
    return {
      x: Math.max(hit.left, Math.min(hit.right, hurt.left + (hurt.right - hurt.left) * 0.35)),
      y: move.kind === 'wave' ? FIELD.groundY - 26 : Math.max(hit.top, Math.min(hit.bottom, hurt.top + (hurt.bottom - hurt.top) * 0.53)),
    };
  }

  function parry(attackerIndex, defenderIndex, move, point) {
    const attacker = fighters[attackerIndex];
    const defender = fighters[defenderIndex];
    attacker.state = 'hitstun';
    attacker.stateFrame = 0;
    attacker.stunFrames = 28;
    attacker.attack = null;
    attacker.vx = -attacker.facing * 2.5;
    defender.meter = Math.min(100, defender.meter + 28);
    defender.guardAge = 0;
    state.hitstop = 7;
    state.shake = 7;
    clearCombo();
    effects.parry(point.x, point.y, defender.def.color);
    emit('parry', { defender: defenderIndex });
  }

  function block(attackerIndex, defenderIndex, move, point) {
    const attacker = fighters[attackerIndex];
    const defender = fighters[defenderIndex];
    defender.guard = Math.max(0, defender.guard - move.guardDamage);
    defender.state = 'blockstun';
    defender.stateFrame = 0;
    defender.stunFrames = move.blockstun;
    defender.vx = attacker.facing * move.knockback * 0.2;
    defender.guardRecovery = PHYSICS.guardRecovery;
    defender.guardRegenDelay = 100;
    defender.meter = Math.min(100, defender.meter + 8);
    attacker.meter = Math.min(100, attacker.meter + 4);
    state.hitstop = Math.max(state.hitstop, move.stop);
    state.shake = Math.max(state.shake, move.kind === 'wave' ? 7 : 3);
    effects.impact(point.x, point.y, defender.def.color, move.kind, true);
    if (defender.guard <= 0) {
      defender.state = 'hitstun';
      defender.stunFrames = 32;
      defender.vx = attacker.facing * 6;
      setBanner('GARDE BRISÉE', 70);
      effects.label(point.x, point.y - 72, 'GARDE BRISÉE', '#ff8a75', 25, 60);
      state.hitstop = 6;
      emit('guardbreak', { defender: defenderIndex });
    } else {
      emit('block', { defender: defenderIndex, power: move.damage });
    }
  }

  function hit(attackerIndex, defenderIndex, move, point) {
    const attacker = fighters[attackerIndex];
    const defender = fighters[defenderIndex];
    const armored = defender.state === 'attack' && defender.attack?.armor &&
      defender.armorAvailable && defender.stateFrame < defender.attack.startup + defender.attack.active;
    const damage = Math.round(move.damage * (armored ? 0.45 : 1));
    defender.health = Math.max(0, defender.health - damage);
    if (armored) {
      defender.armorAvailable = false;
      defender.flash = 7;
      defender.vx *= 0.35;
      effects.label(point.x, point.y - 48, 'ARMURE', '#ffd28a', 25, 42);
    } else {
      defender.state = defender.health <= 0 ? 'ko' : 'hitstun';
      defender.stateFrame = 0;
      defender.stunFrames = move.hitstun;
      defender.attack = null;
      defender.flash = 9;
      defender.vx = attacker.facing * move.knockback;
      if (defender.y >= FIELD.groundY - 2) defender.vy = move.lift;
    }
    defender.guardRegenDelay = 110;
    defender.meter = Math.min(100, defender.meter + damage * 0.09 * defender.def.meterGain);
    attacker.meter = Math.min(100, attacker.meter + damage * 0.035);
    state.lastMove = { attacker: attackerIndex, move, frame: state.frames };
    state.hitstop = Math.max(state.hitstop, move.stop);
    state.shake = Math.max(state.shake, move.stop >= 5 ? 11 : move.stop >= 4 ? 7 : 4);
    state.combo = state.combo && state.combo.attacker === attackerIndex
      ? { attacker: attackerIndex, hits: state.combo.hits + 1, damage: state.combo.damage + damage, frames: 95 }
      : { attacker: attackerIndex, hits: 1, damage, frames: 95 };
    effects.impact(point.x, point.y, attacker.def.color, move.kind, false);
    if (!armored) effects.label(point.x, point.y - 34, `−${damage}`, '#fff5dd', 23, 34);
    emit(armored ? 'armor' : 'hit', { attacker: attackerIndex, defender: defenderIndex, power: damage, kind: move.kind });
    if (defender.health <= 0) {
      defender.state = 'ko';
      defender.stateFrame = 0;
      defender.attack = null;
      defender.vx = attacker.facing * (move.knockback + 4);
      defender.vy = -8.4;
      finishRound(attackerIndex, 'K.O.');
    }
  }

  function resolveHit(attackerIndex, defenderIndex) {
    const attacker = fighters[attackerIndex];
    const defender = fighters[defenderIndex];
    if (!attackIsActive(attacker) || !attackOverlaps(attacker, defender) || defender.state === 'ko') return false;
    const move = attacker.attack;
    const point = contactPoint(attacker, defender, move);
    attacker.attackHit = true;
    const perfect = defender.state === 'block' && defender.guardAge <= PHYSICS.parryFrames && defender.guard > 0;
    if (perfect) parry(attackerIndex, defenderIndex, move, point);
    else if (defender.state === 'block' && defender.guard > 0) block(attackerIndex, defenderIndex, move, point);
    else hit(attackerIndex, defenderIndex, move, point);
    return true;
  }

  function separateBodies() {
    const [a, b] = fighters;
    if (a.state === 'ko' || b.state === 'ko' || a.y < FIELD.groundY - 30 || b.y < FIELD.groundY - 30) return;
    const minimum = (a.def.width + b.def.width) * 0.5 + PHYSICS.bodyGap;
    const distance = b.x - a.x;
    if (Math.abs(distance) >= minimum) return;
    const push = (minimum - Math.abs(distance)) * 0.5;
    const sign = distance >= 0 ? 1 : -1;
    a.x = Math.max(PHYSICS.arenaLeft, Math.min(PHYSICS.arenaRight, a.x - push * sign));
    b.x = Math.max(PHYSICS.arenaLeft, Math.min(PHYSICS.arenaRight, b.x + push * sign));
    if (Math.abs(b.x - a.x) < 8) {
      a.facing = b.x >= a.x ? 1 : -1;
      b.facing = -a.facing;
    }
  }

  function advanceCombat(players, presses) {
    for (const press of presses) {
      const fighter = fighters[press.player];
      if (press.action === 'jump') {
        if (fighter.y >= FIELD.groundY) fighter.jumpBuffer = PHYSICS.jumpBufferFrames;
      } else if (press.action === 'light' || press.action === 'heavy' || press.action === 'special') {
        if (!queueAttack(fighter, press.action)) {
          setBanner('ÉCHO INSUFFISANT', 35);
          emit('denied');
        }
      }
    }

    for (let index = 0; index < fighters.length; index += 1) {
      const fighter = fighters[index];
      const before = fighter.state;
      const actionEvents = advanceFighter(fighter, players[index] ?? EMPTY_INPUT, fighters[1 - index], effects);
      if (fighter.state === 'attack' && before !== 'attack' && fighter.stateFrame <= 1) emit('swing', { player: index, kind: fighter.lastAttack });
      if (actionEvents & 1) emit('jump', { player: index });
      if (actionEvents & 2) emit('land', { player: index });
    }

    for (const fighter of fighters) {
      if (fighter.state === 'attack' && attackIsActive(fighter) && !fighter.soundPlayed) {
        fighter.soundPlayed = true;
        effects.slash(fighter);
      }
    }

    const pairs = [];
    for (let index = 0; index < 2; index += 1) {
      if (attackIsActive(fighters[index]) && attackOverlaps(fighters[index], fighters[1 - index])) {
        pairs.push([index, 1 - index]);
      }
    }
    for (const pair of pairs) resolveHit(pair[0], pair[1]);
    separateBodies();

    if (state.combo) {
      state.combo.frames -= 1;
      if (state.combo.frames <= 0) clearCombo();
    }
    if (state.timerFrames > 0) state.timerFrames -= 1;
    state.timer = Math.ceil(state.timerFrames / 60);
    if (state.timerFrames === 0 && state.phase === 'fight') timeout();
  }

  function settle(players = [EMPTY_INPUT, EMPTY_INPUT]) {
    for (let index = 0; index < fighters.length; index += 1) {
      advanceFighter(fighters[index], players[index], fighters[1 - index], effects);
    }
    separateBodies();
    effects.step();
    state.shake *= 0.78;
  }

  function step(players, presses = []) {
    state.frames += 1;
    state.bannerFrames = Math.max(0, state.bannerFrames - 1);
    if (state.hitstop > 0) {
      state.hitstop -= 1;
      effects.step();
      state.shake *= 0.8;
      return;
    }
    if (state.phase === 'title') {
      effects.step();
      state.shake *= 0.8;
    } else if (state.phase === 'intro') {
      settle();
      if (state.phaseFrames > 0) state.phaseFrames -= 1;
      if (state.phaseFrames === 0) {
        state.phase = 'fight';
        setBanner('COMBATTEZ', 45);
        emit('fight');
      }
    } else if (state.phase === 'fight') {
      advanceCombat(players, presses);
      effects.step();
      state.shake *= 0.82;
    } else if (state.phase === 'roundOver') {
      settle();
      state.phaseFrames -= 1;
      if (state.phaseFrames <= 0) {
        if (state.matchWinner !== null) {
          state.phase = 'matchOver';
          setBanner(`${fighters[state.matchWinner].def.name}`, 9999);
          emit('matchover', { winner: state.matchWinner });
        } else {
          state.round += 1;
          beginRound();
        }
      }
    } else if (state.phase === 'matchOver') {
      settle();
    }
  }

  function snapshot() {
    return {
      phase: state.phase,
      round: state.round,
      timer: state.timer,
      hitstop: state.hitstop,
      shake: state.shake,
      roundWinner: state.roundWinner,
      matchWinner: state.matchWinner,
      endReason: state.endReason,
      combo: state.combo ? { ...state.combo } : null,
      particles: effects.particleCount,
      hitSerial: effects.hitSerial,
      fighters: fighters.map((fighter) => ({
        id: fighter.def.id,
        name: fighter.def.name,
        x: fighter.x,
        y: fighter.y,
        facing: fighter.facing,
        health: fighter.health,
        maxHealth: fighter.def.maxHealth,
        meter: fighter.meter,
        guard: fighter.guard,
        wins: fighter.wins,
        state: fighter.state,
        stateFrame: fighter.stateFrame,
        attack: fighter.attack?.label ?? null,
        attackKind: fighter.attack?.kind ?? null,
        attackAerial: fighter.attackAerial,
        armorAvailable: fighter.armorAvailable,
        range: fighter.attack?.range ?? 0,
        startup: fighter.attack?.startup ?? 0,
        activeFrames: fighter.attack?.active ?? 0,
        active: attackIsActive(fighter),
        recovery: fighter.state === 'attack'
          ? Math.max(0, fighter.attack.startup + fighter.attack.active + fighter.attack.recovery - fighter.stateFrame)
          : 0,
        lastAttack: fighter.lastAttack,
      })),
    };
  }

  function drainEvents() {
    const result = events;
    events = [];
    return result;
  }

  return { state, fighters, effects, startMatch, step, snapshot, drainEvents };
}
