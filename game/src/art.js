// Original procedural character art. Bastion is a wide, angular pillar; Vespere is a narrow,
// hooded silhouette with a long crescent glaive. Poses are drawn from simulation state.
import { FIELD, PHYSICS } from './config.js';

const OUTLINE = '#070b10';

function polygon(context, points, fill, stroke = OUTLINE, width = 4) {
  context.beginPath();
  context.moveTo(points[0][0], points[0][1]);
  for (let index = 1; index < points.length; index += 1) context.lineTo(points[index][0], points[index][1]);
  context.closePath();
  context.fillStyle = fill;
  context.fill();
  if (stroke && width > 0) {
    context.strokeStyle = stroke;
    context.lineWidth = width;
    context.lineJoin = 'round';
    context.stroke();
  }
}

function limb(context, a, b, width, color) {
  context.lineCap = 'round';
  context.strokeStyle = OUTLINE;
  context.lineWidth = width + 8;
  context.beginPath();
  context.moveTo(a[0], a[1]);
  context.lineTo(b[0], b[1]);
  context.stroke();
  context.strokeStyle = color;
  context.lineWidth = width;
  context.stroke();
}

function joint(context, point, radius, color) {
  context.beginPath();
  context.arc(point[0], point[1], radius + 3, 0, Math.PI * 2);
  context.fillStyle = OUTLINE;
  context.fill();
  context.beginPath();
  context.arc(point[0], point[1], radius, 0, Math.PI * 2);
  context.fillStyle = color;
  context.fill();
}

function mix(a, b, amount) {
  const t = Math.max(0, Math.min(1, amount));
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

function attackPose(fighter, idle, windup, strike) {
  const frame = fighter.stateFrame;
  const move = fighter.attack;
  if (!move) return idle;
  if (frame < move.startup) return mix(idle, windup, frame / move.startup);
  if (frame < move.startup + move.active) return mix(windup, strike, (frame - move.startup) / Math.max(1, move.active));
  return mix(strike, idle, (frame - move.startup - move.active) / Math.max(1, move.recovery));
}

function drawMaul(context, hand, head, scale = 1) {
  limb(context, hand, head, 10 * scale, '#73503a');
  context.save();
  context.translate(head[0], head[1]);
  context.rotate(Math.atan2(head[1] - hand[1], head[0] - hand[0]));
  context.scale(scale, scale);
  polygon(context, [[-24, -28], [18, -28], [27, -18], [27, 19], [17, 29], [-23, 29], [-30, 18], [-30, -18]], '#a95b37');
  polygon(context, [[-24, -28], [18, -28], [20, -16], [-25, -16]], '#e49a51', OUTLINE, 3);
  polygon(context, [[-30, -12], [-22, -12], [-22, 14], [-30, 14]], '#ffd083', OUTLINE, 3);
  polygon(context, [[20, -12], [27, -12], [27, 14], [20, 14]], '#ffd083', OUTLINE, 3);
  context.fillStyle = '#5c2d29';
  context.fillRect(-16, -5, 30, 6);
  context.restore();
}

function drawBastion(context, fighter, time) {
  const moving = fighter.state === 'walk';
  const stride = moving ? Math.sin(fighter.walkTime) : 0;
  const breath = Math.sin(time * 0.003 + 1) * 2;
  const flash = fighter.flash > 0 && fighter.flash % 4 < 2;
  const armor = flash ? '#fff1c9' : fighter.def.color;
  const dark = flash ? '#ffd39a' : fighter.def.dark;
  const light = fighter.def.light;
  const idleHand = [64 + stride * 5, -70 + breath];
  const idleHead = [95 + stride * 4, -35 + breath];
  let hand = idleHand;
  let head = idleHead;
  if (fighter.state === 'attack') {
    if (fighter.lastAttack === 'light') {
      hand = attackPose(fighter, idleHand, [42, -124], [132, -106]);
      head = mix(idleHead, [84, -45], 0.5);
    } else if (fighter.lastAttack === 'heavy') {
      hand = attackPose(fighter, idleHand, [20, -183], [105, -48]);
      head = attackPose(fighter, idleHead, [-4, -211], [152, -17]);
    } else {
      hand = attackPose(fighter, idleHand, [-18, -199], [62, -18]);
      head = attackPose(fighter, idleHead, [-40, -226], [105, 4]);
    }
  } else if (fighter.state === 'block') {
    hand = [54, -113];
    head = [84, -72];
  } else if (fighter.state === 'hitstun') {
    hand = [42, -82];
    head = [76, -48];
  }

  context.save();
  context.translate(fighter.x, fighter.y);
  context.scale(fighter.facing, 1);
  if (fighter.state === 'ko') {
    context.translate(-12, -13);
    context.rotate(1.43);
  } else {
    context.rotate(fighter.state === 'hitstun' ? -0.13 : 0);
    const squash = fighter.landSquash / 10;
    context.scale(1 + squash * 0.055, 1 - squash * 0.055);
    context.translate(0, breath + (moving ? Math.abs(stride) * -3 : 0));
  }

  // Ragged mantle and rear armour establish the heavy silhouette before the body.
  polygon(context, [[-47, -137], [-68, -120], [-61, -68], [-81, -41], [-39, -58], [-23, -113]], dark);
  polygon(context, [[-56, -127], [-71, -104], [-64, -70], [-49, -80]], '#4e2627', OUTLINE, 3);

  const frontFoot = [39 + stride * 18, -3];
  const backFoot = [-38 - stride * 18, -3];
  limb(context, [-22, -66], [-31 + stride * 10, -32], 25, dark);
  limb(context, [-31 + stride * 10, -32], backFoot, 22, '#3b3030');
  polygon(context, [[backFoot[0] - 15, -15], [backFoot[0] + 12, -15], [backFoot[0] + 19, 1], [backFoot[0] - 20, 1]], '#171d23');
  polygon(context, [[-43, -48], [-19, -48], [-18, -27], [-43, -27]], armor, OUTLINE, 4);
  limb(context, [22, -65], [31 - stride * 10, -32], 27, dark);
  limb(context, [31 - stride * 10, -32], frontFoot, 23, '#4c3530');
  polygon(context, [[frontFoot[0] - 14, -15], [frontFoot[0] + 14, -15], [frontFoot[0] + 22, 1], [frontFoot[0] - 18, 1]], '#171d23');
  polygon(context, [[18, -50], [44, -50], [45, -27], [17, -27]], armor, OUTLINE, 4);

  // Back arm and pauldron.
  limb(context, [-42, -121], [-58, -86], 25, dark);
  limb(context, [-58, -86], [-43, -55], 22, '#443033');
  joint(context, [-43, -53], 17, armor);
  polygon(context, [[-67, -139], [-36, -151], [-24, -128], [-37, -104], [-66, -111], [-77, -124]], dark);

  polygon(context, [[-43, -142], [-25, -155], [31, -155], [55, -137], [49, -83], [34, -61], [-35, -62], [-52, -89]], dark);
  polygon(context, [[-37, -139], [-21, -148], [27, -148], [45, -134], [37, -111], [-33, -109], [-45, -122]], armor);
  polygon(context, [[-33, -104], [34, -104], [31, -78], [8, -65], [-28, -76]], '#532d2b');
  polygon(context, [[-18, -133], [20, -133], [25, -111], [-22, -111]], '#6d352c', OUTLINE, 3);
  context.fillStyle = light;
  context.fillRect(-15, -127, 26, 5);
  polygon(context, [[-45, -91], [-27, -84], [-31, -67], [-48, -74]], armor, OUTLINE, 3);
  polygon(context, [[27, -85], [46, -91], [44, -72], [29, -67]], armor, OUTLINE, 3);

  if (fighter.state !== 'attack' || fighter.lastAttack !== 'light') drawMaul(context, hand, head, fighter.state === 'attack' && fighter.lastAttack === 'special' ? 1.18 : 1);

  // Striking arm is deliberately massive and reads even without colour.
  const shoulder = [42, -127];
  const elbow = mix(shoulder, hand, 0.52);
  elbow[1] -= 9;
  limb(context, shoulder, elbow, 28, dark);
  limb(context, elbow, hand, 25, armor);
  polygon(context, [[elbow[0] - 18, elbow[1] - 14], [elbow[0] + 17, elbow[1] - 12], [elbow[0] + 19, elbow[1] + 13], [elbow[0] - 17, elbow[1] + 15]], armor);
  joint(context, hand, fighter.lastAttack === 'light' && fighter.state === 'attack' ? 24 : 20, armor);
  polygon(context, [[62, -151], [83, -142], [77, -113], [52, -111], [43, -130]], dark);
  context.fillStyle = light;
  context.fillRect(59, -143, 13, 4);

  // Helmet: broad brow, narrow visor and three forged crest teeth.
  polygon(context, [[-31, -171], [-16, -190], [16, -190], [33, -171], [28, -143], [9, -132], [-16, -137], [-31, -151]], '#343036');
  polygon(context, [[-28, -174], [-12, -185], [18, -185], [31, -170], [26, -153], [-24, -153]], armor);
  polygon(context, [[-24, -163], [28, -163], [24, -151], [-20, -151]], '#151b22', OUTLINE, 3);
  context.fillStyle = light;
  context.shadowColor = light;
  context.shadowBlur = 8;
  context.fillRect(-13, -160, 11, 3);
  context.fillRect(9, -160, 11, 3);
  context.shadowBlur = 0;
  polygon(context, [[-17, -188], [-10, -211], [0, -191], [10, -214], [20, -188]], '#d47b3e');
  context.fillStyle = light;
  context.fillRect(-3, -199, 5, 14);
  context.restore();
}

function drawCrescent(context, tip, hand, scale = 1, color = '#55e1d0') {
  limb(context, hand, tip, 8 * scale, '#617b7c');
  limb(context, mix(hand, tip, 0.08), mix(hand, tip, 0.86), 3 * scale, '#b5d4cb');
  context.save();
  context.translate(tip[0], tip[1]);
  context.rotate(Math.atan2(tip[1] - hand[1], tip[0] - hand[0]));
  context.scale(scale, scale);
  polygon(context, [[-9, -14], [2, -41], [30, -54], [55, -42], [64, -15], [58, 16], [42, 39], [23, 49], [32, 25], [39, 5], [34, -16], [19, -30], [0, -32]], color, OUTLINE, 4);
  context.strokeStyle = '#c2fff2';
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(31, -43);
  context.quadraticCurveTo(60, -13, 35, 34);
  context.stroke();
  context.restore();
}

function drawVespere(context, fighter, time) {
  const color = fighter.flash > 0 && fighter.flash % 4 < 2 ? '#eafff8' : fighter.def.color;
  const moving = fighter.state === 'walk';
  const stride = moving ? Math.sin(fighter.walkTime * 1.1) : 0;
  const breath = Math.sin(time * 0.0035 + 2) * 2;
  const dark = fighter.flash > 0 ? '#b8fff0' : fighter.def.dark;
  const light = fighter.def.light;
  const idleHand = [35 + stride * 3, -101 + breath];
  const idleTip = [126 + stride * 4, -207 + breath];
  let hand = idleHand;
  let tip = idleTip;
  if (fighter.state === 'attack') {
    if (fighter.lastAttack === 'light') {
      hand = attackPose(fighter, idleHand, [10, -123], [70, -103]);
      tip = attackPose(fighter, idleTip, [91, -195], [157, -101]);
    } else if (fighter.lastAttack === 'heavy') {
      hand = attackPose(fighter, idleHand, [-12, -145], [87, -101]);
      tip = attackPose(fighter, idleTip, [68, -222], [211, -91]);
    } else {
      hand = attackPose(fighter, idleHand, [-22, -166], [67, -112]);
      tip = attackPose(fighter, idleTip, [36, -248], [262, -126]);
    }
  } else if (fighter.state === 'block') {
    hand = [29, -108];
    tip = [82, -159];
  } else if (fighter.state === 'hitstun') {
    hand = [21, -95];
    tip = [109, -186];
  }

  context.save();
  context.translate(fighter.x, fighter.y);
  context.scale(fighter.facing, 1);
  if (fighter.state === 'ko') {
    context.translate(-8, -12);
    context.rotate(1.46);
  } else {
    context.rotate(fighter.state === 'hitstun' ? -0.17 : 0);
    const squash = fighter.landSquash / 10;
    context.scale(1 + squash * 0.04, 1 - squash * 0.04);
    context.translate(0, breath - (moving ? Math.abs(stride) * 3 : 0));
  }

  // Split ribbon: a second, curved silhouette cue that never obscures the body.
  context.beginPath();
  context.moveTo(-18, -125);
  context.bezierCurveTo(-63, -139, -79 + Math.sin(time * 0.004) * 9, -99, -111, -48);
  context.bezierCurveTo(-91, -70, -65, -39, -90, -19);
  context.lineTo(-42, -48);
  context.lineTo(-15, -103);
  context.closePath();
  context.fillStyle = dark;
  context.fill();
  context.strokeStyle = OUTLINE;
  context.lineWidth = 4;
  context.stroke();

  const frontFoot = [29 + stride * 21, -2];
  const backFoot = [-27 - stride * 19, -2];
  limb(context, [-13, -68], [-18 - stride * 10, -34], 16, dark);
  limb(context, [-18 - stride * 10, -34], backFoot, 13, '#17252b');
  polygon(context, [[backFoot[0] - 8, -15], [backFoot[0] + 9, -15], [backFoot[0] + 18, 0], [backFoot[0] - 13, 0]], '#0d171e');
  polygon(context, [[-25, -46], [-10, -45], [-13, -27], [-28, -29]], color, OUTLINE, 3);
  limb(context, [14, -68], [20 - stride * 11, -34], 17, dark);
  limb(context, [20 - stride * 11, -34], frontFoot, 14, '#1c3439');
  polygon(context, [[frontFoot[0] - 9, -15], [frontFoot[0] + 10, -15], [frontFoot[0] + 20, 0], [frontFoot[0] - 14, 0]], '#0d171e');
  polygon(context, [[10, -47], [27, -46], [23, -26], [7, -28]], color, OUTLINE, 3);

  // Rear arm and long coat tails.
  limb(context, [-19, -119], [-34, -84], 14, dark);
  limb(context, [-34, -84], [-3, -94], 12, '#1a3b42');
  polygon(context, [[-26, -93], [-6, -102], [7, -81], [-10, -54], [-28, -69], [-38, -46], [-40, -84]], dark);

  polygon(context, [[-24, -132], [-8, -143], [19, -136], [30, -115], [23, -79], [12, -61], [-17, -65], [-30, -89]], '#14242c');
  polygon(context, [[-20, -129], [-5, -137], [16, -131], [22, -113], [15, -89], [-16, -91], [-24, -109]], color);
  polygon(context, [[-13, -124], [11, -124], [13, -100], [-11, -101]], dark, OUTLINE, 3);
  context.fillStyle = light;
  context.fillRect(-8, -117, 15, 3);
  polygon(context, [[-30, -102], [-17, -96], [-20, -75], [-34, -84]], dark);
  polygon(context, [[17, -98], [31, -102], [27, -79], [15, -78]], color, OUTLINE, 3);

  drawCrescent(context, tip, hand, fighter.state === 'attack' && fighter.lastAttack === 'special' ? 1.08 : 1, color);
  const shoulder = [20, -121];
  const elbow = mix(shoulder, hand, 0.48);
  elbow[1] += 8;
  limb(context, shoulder, elbow, 14, dark);
  limb(context, elbow, hand, 12, color);
  polygon(context, [[elbow[0] - 10, elbow[1] - 9], [elbow[0] + 10, elbow[1] - 8], [elbow[0] + 9, elbow[1] + 9], [elbow[0] - 9, elbow[1] + 9]], dark, OUTLINE, 3);
  joint(context, hand, 8, light);
  polygon(context, [[7, -137], [25, -145], [36, -129], [26, -113], [11, -119]], dark);

  // Hood and blade-like face opening.
  polygon(context, [[-23, -172], [-11, -190], [12, -190], [29, -169], [22, -144], [5, -132], [-17, -142]], '#12232a');
  polygon(context, [[-20, -174], [-8, -185], [11, -185], [24, -169], [18, -151], [-15, -151]], color);
  polygon(context, [[-13, -167], [17, -167], [13, -150], [-8, -150]], '#081218', OUTLINE, 3);
  context.fillStyle = light;
  context.shadowColor = color;
  context.shadowBlur = 10;
  polygon(context, [[-7, -162], [2, -160], [-2, -156], [-8, -157]], light, null, 0);
  polygon(context, [[8, -160], [15, -162], [14, -157], [7, -156]], light, null, 0);
  context.shadowBlur = 0;
  polygon(context, [[-12, -188], [-5, -208], [3, -189], [13, -204], [18, -185]], dark);
  context.restore();
}

export function drawFighter(context, fighter, time) {
  context.save();
  context.lineJoin = 'round';
  if (fighter.def.id === 'bastion') drawBastion(context, fighter, time);
  else drawVespere(context, fighter, time);
  context.restore();
}

export function drawAttackRange(context, fighter) {
  if (fighter.state !== 'attack' || !fighter.attack) return;
  const move = fighter.attack;
  const active = fighter.stateFrame >= move.startup && fighter.stateFrame < move.startup + move.active;
  const recovery = fighter.stateFrame >= move.startup + move.active;
  const alpha = active ? 0.58 : recovery ? 0.08 : 0.23;
  const start = fighter.x + fighter.facing * 20;
  const end = fighter.x + fighter.facing * move.range;
  context.save();
  context.globalAlpha = alpha;
  context.strokeStyle = fighter.def.color;
  context.fillStyle = fighter.def.color;
  context.lineWidth = active ? 3 : 2;
  context.setLineDash(active ? [] : [7, 8]);
  context.beginPath();
  context.moveTo(start, FIELD.groundY + 11);
  context.lineTo(end, FIELD.groundY + 11);
  context.stroke();
  context.setLineDash([]);
  context.beginPath();
  context.moveTo(end, FIELD.groundY + 5);
  context.lineTo(end - fighter.facing * 10, FIELD.groundY + 11);
  context.lineTo(end, FIELD.groundY + 17);
  context.closePath();
  context.fill();
  if (active && move.kind === 'wave') {
    context.globalAlpha = 0.25;
    context.beginPath();
    context.ellipse((start + end) * 0.5, FIELD.groundY + 4, Math.abs(end - start) * 0.5, 22, 0, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();
}

export function drawGuard(context, fighter, time) {
  if ((fighter.state !== 'block' && fighter.state !== 'blockstun') || fighter.guard <= 0) return;
  const perfect = fighter.guardAge <= PHYSICS.parryFrames;
  const color = perfect ? '#ffe29a' : fighter.def.color;
  const pulse = 1 + Math.sin(time * 0.025) * 0.04 + (perfect ? 0.09 : 0);
  context.save();
  context.translate(fighter.x + fighter.facing * 30, fighter.y - fighter.def.height * 0.53);
  context.scale(pulse, pulse);
  context.globalAlpha = perfect ? 0.9 : 0.58;
  context.strokeStyle = color;
  context.shadowColor = color;
  context.shadowBlur = perfect ? 22 : 10;
  context.lineWidth = perfect ? 5 : 3;
  context.beginPath();
  if (fighter.facing > 0) context.arc(0, 0, 57, -1.2, 1.2);
  else context.arc(0, 0, 57, Math.PI - 1.2, Math.PI + 1.2);
  context.stroke();
  context.lineWidth = 1.5;
  context.beginPath();
  if (fighter.facing > 0) context.arc(0, 0, 66, -1.05, 1.05);
  else context.arc(0, 0, 66, Math.PI - 1.05, Math.PI + 1.05);
  context.stroke();
  context.translate(fighter.facing * 48, 0);
  polygon(context, [[0, -10], [8, 0], [0, 10], [-8, 0]], color, null, 0);
  context.restore();
}
