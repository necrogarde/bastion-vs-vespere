// Reproducible in-game capture scenes. An autopilot uses only legal movement, guard and attacks;
// it never changes health, positions or rules. ?shot=impact|parry|round|victory freezes a real state.
const IDLE = [
  { left: false, right: false, jump: false, guard: false },
  { left: false, right: false, jump: false, guard: false },
];

function copyIdle() {
  return IDLE.map((input) => ({ ...input }));
}

function runScene(game, name) {
  game.startMatch();
  let lightHits = 0;
  let captured = false;
  let settleFrames = 0;
  const limit = name === 'victory' ? 24000 : 12000;

  for (let frame = 0; frame < limit && !captured; frame += 1) {
    const players = copyIdle();
    const presses = [];
    const [a, b] = game.fighters;

    if (game.state.phase === 'fight') {
      const distance = Math.abs(b.x - a.x);
      const toward = b.x > a.x ? 1 : -1;
      const warmupTarget = name === 'impact' ? 3 : name === 'parry' ? 2 : 0;
      const useFinisher = lightHits >= warmupTarget;
      // The cover uses the long Écho strike: contact remains real while the extra
      // reach gives the two fighters a more open, left/right composition.
      const action = name === 'impact' && useFinisher ? 'special' : useFinisher ? 'heavy' : 'light';
      const desired = name === 'impact' && useFinisher ? 260 : useFinisher ? 152 : 103;
      if (a.state === 'idle' || a.state === 'walk') {
        if (name === 'impact' && useFinisher && distance < desired - 16) {
          // After the warm-up hits, legally step back before the Écho strike so
          // the cover reads as two separated silhouettes rather than a knot.
          players[0][toward > 0 ? 'left' : 'right'] = true;
        } else if (distance > desired) {
          players[0][toward > 0 ? 'right' : 'left'] = true;
        } else {
          presses.push({ player: 0, action });
        }
      }
      if (name === 'parry' && useFinisher && a.attack?.kind === 'slam' && a.stateFrame >= a.attack.startup - 5 && distance < 190) {
        players[1].guard = true;
      }
    }

    const events = game.step(players, presses);
    for (const event of game.drainEvents()) {
      if (event.type === 'hit' && event.attacker === 0 && event.kind === 'punch') lightHits += 1;
      const isImpact = name === 'impact' && event.type === 'hit' && event.kind === 'wave';
      const isParry = name === 'parry' && event.type === 'parry';
      const isRound = name === 'round' && game.state.phase === 'roundOver';
      const isVictory = name === 'victory' && game.state.phase === 'matchOver';
      if (isImpact || isParry || isRound || isVictory) {
        settleFrames = name === 'round' ? 46 : name === 'victory' ? 55 : 2;
        captured = true;
        break;
      }
    }
    if (captured) {
      for (let index = 0; index < settleFrames; index += 1) game.step(copyIdle(), []);
      game.drainEvents();
    }
  }
  if (!captured) throw new Error(`Capture scene ${name} did not resolve`);
  return game.snapshot();
}

export function stageShot(name, game) {
  const scene = name === 'title' ? 'title' : ['impact', 'parry', 'round', 'victory'].includes(name) ? name : 'impact';
  const snapshot = scene === 'title' ? game.snapshot() : runScene(game, scene);
  return { name: scene, snapshot };
}
