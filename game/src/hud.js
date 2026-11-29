// Combat HUD and match overlays: asymmetric health plates, guard/echo gauges, timer and clear wins.
import { FIELD, FONT, PHYSICS, UI_FONT } from './config.js';

function text(context, value, x, y, size, color, align = 'left', display = false) {
  context.font = `${display ? 900 : 700} ${size}px ${display ? FONT : UI_FONT}`;
  context.textAlign = align;
  context.textBaseline = 'alphabetic';
  context.fillStyle = color;
  context.fillText(value, x, y);
}

function plate(context, x, y, width, height, fill, stroke = '#44515a', skew = 12) {
  context.beginPath();
  context.moveTo(x + skew, y);
  context.lineTo(x + width, y);
  context.lineTo(x + width - skew, y + height);
  context.lineTo(x, y + height);
  context.closePath();
  context.fillStyle = fill;
  context.fill();
  context.strokeStyle = stroke;
  context.lineWidth = 2;
  context.stroke();
}

function diamond(context, x, y, radius, fill, stroke = null) {
  context.beginPath();
  context.moveTo(x, y - radius);
  context.lineTo(x + radius, y);
  context.lineTo(x, y + radius);
  context.lineTo(x - radius, y);
  context.closePath();
  context.fillStyle = fill;
  context.fill();
  if (stroke) {
    context.strokeStyle = stroke;
    context.lineWidth = 2;
    context.stroke();
  }
}

function spaced(context, value, centerX, y, size, color, spacing) {
  context.font = `900 ${size}px ${FONT}`;
  const widths = [...value].map((letter) => context.measureText(letter).width);
  const total = widths.reduce((sum, width) => sum + width, 0) + spacing * (value.length - 1);
  let x = centerX - total * 0.5;
  context.textAlign = 'left';
  context.fillStyle = color;
  for (let index = 0; index < value.length; index += 1) {
    context.fillText(value[index], x, y);
    x += widths[index] + spacing;
  }
}

export function createHud() {
  const trails = [1, 1];

  function healthBar(context, fighter, x, y, width, reverse) {
    const ratio = Math.max(0, fighter.health / fighter.def.maxHealth);
    const index = reverse ? 1 : 0;
    if (ratio > trails[index] + 0.08) trails[index] = ratio;
    trails[index] = Math.max(ratio, trails[index] - 0.006);
    plate(context, x - 4, y - 4, width + 8, 36, '#080d13', '#53616a', 13);
    context.save();
    plate(context, x, y, width, 28, '#1b2229', '#1b2229', 10);
    context.beginPath();
    context.rect(x, y, width, 28);
    context.clip();
    const trailWidth = width * trails[index];
    const fillWidth = width * ratio;
    context.fillStyle = '#6d6255';
    context.fillRect(reverse ? x + width - trailWidth : x, y, trailWidth, 28);
    const gradient = context.createLinearGradient(x, y, x, y + 28);
    gradient.addColorStop(0, fighter.def.light);
    gradient.addColorStop(0.25, fighter.def.color);
    gradient.addColorStop(1, fighter.def.dark);
    context.fillStyle = gradient;
    context.fillRect(reverse ? x + width - fillWidth : x, y, fillWidth, 28);
    context.fillStyle = 'rgba(255,255,255,0.16)';
    context.fillRect(x, y + 3, width, 3);
    context.fillStyle = 'rgba(4,8,12,0.2)';
    for (let mark = 1; mark < 10; mark += 1) context.fillRect(x + mark * width / 10, y, 2, 28);
    context.restore();
    if (ratio < 0.25) {
      context.save();
      context.globalAlpha = 0.3 + Math.sin(performance.now() * 0.012) * 0.15;
      context.strokeStyle = '#ff625d';
      context.lineWidth = 3;
      context.strokeRect(x + 2, y + 2, width - 4, 24);
      context.restore();
    }
  }

  function gauges(context, fighter, x, y, width, reverse) {
    text(context, 'GARDE', x, y + 10, 10, '#9aa8af');
    const guardX = x + 48;
    context.fillStyle = '#080d13';
    context.fillRect(guardX, y, 122, 7);
    context.fillStyle = fighter.guard < 25 ? '#ff7768' : '#c6d1cf';
    context.fillRect(guardX, y, 122 * fighter.guard / 100, 7);
    text(context, 'ÉCHO', x + 190, y + 10, 10, fighter.def.color);
    const echoX = x + 232;
    context.fillStyle = '#080d13';
    context.fillRect(echoX, y, width - 232, 7);
    context.fillStyle = fighter.def.color;
    context.globalAlpha = 0.82;
    context.fillRect(echoX, y, (width - 232) * fighter.meter / 100, 7);
    context.globalAlpha = 1;
    if (fighter.meter >= 50) {
      diamond(context, echoX + width - 238, y + 3, 5, fighter.def.light);
    }
    if (fighter.deniedFrames > 0) text(context, '50 REQUIS', x + width, y - 8, 10, '#ff8b78', 'right');
  }

  function controls(context, game) {
    const shade = context.createLinearGradient(0, 630, 0, 720);
    shade.addColorStop(0, 'rgba(5,9,14,0)');
    shade.addColorStop(0.3, 'rgba(5,9,14,0.8)');
    shade.addColorStop(1, 'rgba(5,9,14,0.97)');
    context.fillStyle = shade;
    context.fillRect(0, 626, 1280, 94);
    text(context, 'J1', 40, 663, 13, '#ffb45b');
    text(context, 'A D  DÉPLACER   ·   W  SAUT   ·   S  GARDE   ·   F G H  COUPS', 70, 663, 12, '#d9ddd7');
    text(context, 'SOURIS : CLIC  LÉGER   ·   CLIC DROIT  LOURD   ·   MOLETTE  GARDE', 70, 685, 10, '#86969f');
    text(context, 'J2', 916, 663, 13, '#55e1d0');
    text(context, '← →  DÉPLACER   ·   ↑  SAUT   ·   ↓  GARDE   ·   K L ;  COUPS', 948, 663, 12, '#d9ddd7');
    text(context, 'PAVÉ NUM. 1 2 3 : COUPS   ·   P  PAUSE   ·   M  SON', 948, 685, 10, '#86969f');

    const active = game.fighters.find((fighter) => fighter.state === 'attack');
    if (active && game.state.phase === 'fight') {
      const move = active.attack;
      const phase = active.stateFrame < move.startup ? 'DÉPART' : active.stateFrame < move.startup + move.active ? 'ACTIF' : 'RÉCUPÉRATION';
      text(context, `${active.def.name} · ${move.label}`, 640, 632, 15, active.def.color, 'center', true);
      text(context, `PORTÉE ${move.range}  ·  ${phase} ${phase === 'RÉCUPÉRATION' ? `${move.recovery}f` : ''}`, 640, 650, 10, '#9eabb0', 'center');
    } else {
      text(context, 'LE BASSIN DES CENDRES', 640, 642, 10, '#70828a', 'center');
    }
  }

  function centerBanner(context, game) {
    const { banner, bannerFrames, phase } = game.state;
    if (!banner || bannerFrames <= 0 || phase === 'title' || phase === 'roundOver' || phase === 'matchOver' || phase === 'paused') return;
    const alpha = Math.min(1, bannerFrames / 16, (120 - Math.min(120, bannerFrames)) / 10 + 0.2);
    context.save();
    context.globalAlpha = Math.max(0, alpha);
    text(context, banner, 640, 208, banner === 'COMBATTEZ' ? 68 : 55, '#f5ead5', 'center', true);
    context.fillStyle = '#ffb45b';
    context.fillRect(530, 224, 220, 3);
    text(context, phase === 'fight' ? 'LISEZ · PAREZ · RIPOSTEZ' : 'LE DUEL COMMENCE', 640, 248, 12, '#9eacb1', 'center');
    context.restore();
  }

  function title(context) {
    const shade = context.createLinearGradient(0, 0, 0, 720);
    shade.addColorStop(0, 'rgba(5,8,13,0.76)');
    shade.addColorStop(0.62, 'rgba(5,8,13,0.25)');
    shade.addColorStop(1, 'rgba(5,8,13,0.8)');
    context.fillStyle = shade;
    context.fillRect(0, 0, 1280, 720);
    text(context, 'UN DUEL DE GARDIENS MAUDITS', 640, 171, 12, '#a9b7bb', 'center');
    text(context, 'NÉCROGARDE', 640, 263, 92, '#f2ead9', 'center', true);
    spaced(context, 'ÉCHO DE CENDRE', 640, 309, 28, '#ffb45b', 9);
    context.fillStyle = '#55e1d0';
    context.fillRect(448, 331, 170, 2);
    context.fillStyle = '#ffb45b';
    context.fillRect(662, 331, 170, 2);
    text(context, 'BASTION', 336, 391, 25, '#ffb45b', 'center', true);
    text(context, 'FORCE · ARMURE', 336, 413, 10, '#a9b1b0', 'center');
    text(context, 'VESPÈRE', 944, 391, 25, '#55e1d0', 'center', true);
    text(context, 'VITESSE · PORTÉE', 944, 413, 10, '#a9b1b0', 'center');
    plate(context, 421, 451, 438, 68, 'rgba(11,18,26,0.9)', '#596870', 16);
    text(context, 'DUEL LOCAL · DEUX JOUEURS · MEILLEUR DES TROIS', 640, 478, 12, '#d9e1dc', 'center');
    text(context, 'ESPACE ou CLIC POUR ENTRER DANS L’ARÈNE', 640, 503, 15, '#ffe29a', 'center');
    text(context, 'Une parade dans les 7 premières frames renverse le combat.', 640, 552, 12, '#91a4aa', 'center');
  }

  function roundOver(context, game) {
    const winner = game.fighters[game.state.roundWinner ?? 0];
    const loser = game.fighters[1 - (game.state.roundWinner ?? 0)];
    // Victory information stays in the clear strip below the health HUD; the
    // arena and both fighters remain unobscured instead of sitting under a plate.
    plate(context, 334, 156, 612, 124, 'rgba(10,17,24,0.94)', winner.def.color, 22);
    text(context, game.state.endReason, 640, 180, 11, '#ffdc94', 'center');
    text(context, winner.def.name, 640, 219, 40, winner.def.color, 'center', true);
    text(context, 'REMORTE LE ROUND', 640, 244, 18, '#eee6d7', 'center', true);
    text(context, `${winner.wins}  —  ${loser.wins}`, 640, 269, 20, '#f2ead9', 'center', true);
  }

  function matchOver(context, game) {
    const winner = game.fighters[game.state.matchWinner ?? 0];
    const loser = game.fighters[1 - (game.state.matchWinner ?? 0)];
    plate(context, 270, 154, 740, 126, 'rgba(10,17,24,0.94)', winner.def.color, 22);
    text(context, 'LE DERNIER ÉCHO S’ÉTEINT', 640, 176, 11, '#a4b2b5', 'center');
    text(context, winner.def.name, 640, 216, 46, winner.def.color, 'center', true);
    text(context, 'VICTOIRE', 640, 244, 28, '#f2ead9', 'center', true);
    text(context, `${winner.wins} ROUNDS À ${loser.wins}  ·  ESPACE ou CLIC · REVANCHE`, 640, 269, 12, '#ffe29a', 'center');
  }

  function drawPaused(context) {
    context.fillStyle = 'rgba(4,7,11,0.7)';
    context.fillRect(0, 0, 1280, 720);
    plate(context, 420, 244, 440, 200, '#101923', '#697b82', 20);
    text(context, 'PAUSE', 640, 329, 62, '#f2ead9', 'center', true);
    text(context, 'P ou ÉCHAP · REPRENDRE', 640, 389, 16, '#55e1d0', 'center');
  }

  function draw(context, game, paused, time) {
    context.save();
    const shade = context.createLinearGradient(0, 0, 0, 154);
    shade.addColorStop(0, 'rgba(4,8,13,0.9)');
    shade.addColorStop(1, 'rgba(4,8,13,0)');
    context.fillStyle = shade;
    context.fillRect(0, 0, 1280, 154);

    const [a, b] = game.fighters;
    text(context, a.def.name, 42, 38, 28, '#ffb45b', 'left', true);
    text(context, a.def.title, 178, 36, 10, '#9fadb1');
    text(context, b.def.name, 1238, 38, 28, '#55e1d0', 'right', true);
    text(context, b.def.title, 1102, 36, 10, '#9fadb1', 'right');
    healthBar(context, a, 42, 54, 500, false);
    healthBar(context, b, 738, 54, 500, true);
    gauges(context, a, 42, 99, 500, false);
    gauges(context, b, 738, 99, 500, true);
    for (let index = 0; index < 2; index += 1) {
      diamond(context, 558 + index * 19, 29, 6, index < a.wins ? '#ffb45b' : '#293640', '#69757a');
      diamond(context, 722 - index * 19, 29, 6, index < b.wins ? '#55e1d0' : '#293640', '#69757a');
    }

    diamond(context, 640, 61, 51, '#0a1119', '#65757d');
    diamond(context, 640, 61, 44, '#141f29', '#2f414b');
    const urgent = game.state.timer <= 10 && game.state.phase === 'fight';
    text(context, String(game.state.timer).padStart(2, '0'), 640, 80, 49, urgent ? '#ff6c62' : '#f2ead9', 'center', true);
    text(context, `ROUND ${game.state.round}`, 640, 132, 11, '#a7b4b7', 'center');
    if (game.state.suddenDeath) text(context, 'MORT SUBITE', 640, 150, 10, '#ff7768', 'center');

    if (game.state.phase === 'fight' && game.state.combo && game.state.combo.hits >= 2) {
      const combo = game.state.combo;
      const fighter = game.fighters[combo.attacker];
      const x = combo.attacker === 0 ? 70 : 1210;
      text(context, `${combo.hits} COUPS`, x, 170, 25, fighter.def.color, combo.attacker === 0 ? 'left' : 'right', true);
      text(context, `${combo.damage} DÉGÂTS`, x, 189, 10, '#a9b6b8', combo.attacker === 0 ? 'left' : 'right');
    }

    controls(context, game);
    if (game.state.phase === 'title') title(context);
    else centerBanner(context, game);
    if (game.state.phase === 'roundOver') roundOver(context, game);
    else if (game.state.phase === 'matchOver') matchOver(context, game);
    if (paused) drawPaused(context);
    context.restore();
  }

  return { draw };
}
