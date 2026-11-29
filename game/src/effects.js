// Transient combat graphics: impact-anchored sparks, parry rings, dust, slash trails and text.
// Effects use frame lifetimes so they remain deterministic at the simulation's fixed rate.
import { FIELD, FONT } from './config.js';

export function createEffects() {
  const particles = [];
  const rings = [];
  const slashes = [];
  const labels = [];
  let hitSerial = 0;

  function particle(x, y, color, power = 1, kind = 'spark') {
    if (particles.length > 280) particles.shift();
    const angle = Math.random() * Math.PI * 2;
    const speed = (2.5 + Math.random() * 8) * power;
    const life = 12 + Math.floor(Math.random() * 16);
    particles.push({
      x, y, kind, color,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 2.4 * power,
      gravity: kind === 'dust' ? -0.03 : 0.38,
      size: (kind === 'streak' ? 5 : 2) + Math.random() * 3 * power,
      life, maxLife: life,
      rotation: angle,
      spin: (Math.random() - 0.5) * 0.5,
      bounced: false,
    });
  }

  function ring(x, y, color, maxRadius = 60, life = 18, width = 4, flat = false) {
    rings.push({ x, y, color, maxRadius, life, maxLife: life, width, flat });
  }

  function label(x, y, text, color, size = 28, life = 48) {
    labels.push({ x, y, text, color, size, life, maxLife: life });
  }

  function impact(x, y, color, kind, blocked) {
    hitSerial += 1;
    const heavy = kind === 'slam' || kind === 'wave' || kind === 'crescentWave';
    const count = blocked ? 15 : heavy ? 34 : 22;
    for (let index = 0; index < count; index += 1) {
      particle(x, y, blocked ? '#ffe7a6' : index % 4 === 0 ? '#fff8df' : color, heavy ? 1.35 : 1, index % 3 === 0 ? 'streak' : 'spark');
    }
    ring(x, y, blocked ? '#fff0b0' : color, heavy ? 85 : 53, blocked ? 18 : 13, blocked ? 6 : 4);
    if (!blocked && heavy) ring(x, FIELD.groundY - 2, color, 118, 24, 3, true);
  }

  function parry(x, y, color) {
    hitSerial += 1;
    for (let index = 0; index < 26; index += 1) particle(x, y, index % 2 ? '#fff2b5' : color, 1.45, 'shard');
    ring(x, y, '#fff0ad', 110, 24, 7);
    ring(x, y, color, 76, 18, 3);
    // Keep the callout above the silhouettes instead of across their faces.
    label(x, Math.min(y - 82, FIELD.groundY - 220), 'PARADE PARFAITE', '#ffe6a0', 26, 55);
  }

  function slash(fighter) {
    slashes.push({
      x: fighter.x + fighter.facing * fighter.attack.range * 0.56,
      y: fighter.y - (fighter.attackAerial ? 58 : fighter.def.height * 0.48),
      facing: fighter.facing,
      color: fighter.def.trail,
      kind: fighter.attack.kind,
      range: fighter.attack.range,
      life: 11,
      maxLife: 11,
    });
  }

  function dust(x, y, color = '#9aa7ac', count = 8) {
    for (let index = 0; index < count; index += 1) {
      particle(x + (Math.random() - 0.5) * 38, y - 2, color, 0.55, 'dust');
      const p = particles[particles.length - 1];
      p.vx *= 0.7;
      p.vy = -Math.abs(p.vy) * 0.45 - 0.5;
      p.size *= 1.5;
    }
  }

  function step() {
    for (let index = particles.length - 1; index >= 0; index -= 1) {
      const p = particles[index];
      p.life -= 1;
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.rotation += p.spin;
      if (p.y > FIELD.groundY - 2 && p.vy > 0 && !p.bounced) {
        p.y = FIELD.groundY - 2;
        p.vy *= -0.28;
        p.vx *= 0.58;
        p.bounced = true;
      }
      if (p.life <= 0) particles.splice(index, 1);
    }
    for (let index = rings.length - 1; index >= 0; index -= 1) {
      rings[index].life -= 1;
      if (rings[index].life <= 0) rings.splice(index, 1);
    }
    for (let index = slashes.length - 1; index >= 0; index -= 1) {
      slashes[index].life -= 1;
      if (slashes[index].life <= 0) slashes.splice(index, 1);
    }
    for (let index = labels.length - 1; index >= 0; index -= 1) {
      labels[index].life -= 1;
      labels[index].y -= 0.65;
      if (labels[index].life <= 0) labels.splice(index, 1);
    }
  }

  function draw(context) {
    context.save();
    context.globalCompositeOperation = 'lighter';
    for (const p of particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      context.globalAlpha = alpha * (p.kind === 'dust' ? 0.35 : 0.95);
      context.strokeStyle = p.color;
      context.fillStyle = p.color;
      if (p.kind === 'dust') {
        context.beginPath();
        context.arc(p.x, p.y, p.size * (1.5 - alpha * 0.5), 0, Math.PI * 2);
        context.fill();
      } else if (p.kind === 'streak') {
        context.lineWidth = Math.max(1, p.size * 0.55);
        context.beginPath();
        context.moveTo(p.x, p.y);
        context.lineTo(p.x - p.vx * 1.25, p.y - p.vy * 1.25);
        context.stroke();
      } else {
        context.save();
        context.translate(p.x, p.y);
        context.rotate(p.rotation);
        context.fillRect(-p.size * 0.35, -p.size * 1.4, p.size * 0.7, p.size * 2.8);
        context.restore();
      }
    }
    for (const r of rings) {
      const progress = 1 - r.life / r.maxLife;
      const radius = 7 + r.maxRadius * (1 - (1 - progress) ** 2);
      context.globalAlpha = (1 - progress) * 0.9;
      context.strokeStyle = r.color;
      context.lineWidth = r.width * (1 - progress * 0.5);
      context.beginPath();
      context.ellipse(r.x, r.y, radius, r.flat ? radius * 0.22 : radius, 0, 0, Math.PI * 2);
      context.stroke();
    }
    for (const s of slashes) {
      const alpha = s.life / s.maxLife;
      context.globalAlpha = alpha * 0.78;
      context.strokeStyle = s.color;
      context.lineCap = 'round';
      context.shadowColor = s.color;
      context.shadowBlur = 18;
      if (s.kind === 'wave' || s.kind === 'crescentWave') {
        context.lineWidth = 10 * alpha + 2;
        context.beginPath();
        context.ellipse(s.x, FIELD.groundY - 18, s.range * 0.28, 42 + alpha * 20, 0, -1.4, 1.4);
        context.stroke();
      } else {
        context.lineWidth = 13 * alpha + 2;
        context.beginPath();
        context.arc(s.x, s.y, s.range * 0.37, s.facing > 0 ? -1.15 : Math.PI - 1.15, s.facing > 0 ? 1.05 : Math.PI + 1.05, s.facing < 0);
        context.stroke();
      }
    }
    context.restore();

    context.save();
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    for (const item of labels) {
      const alpha = Math.min(1, item.life / 12);
      context.globalAlpha = alpha;
      context.font = `900 ${item.size}px ${FONT}`;
      context.fillStyle = item.color;
      context.shadowColor = '#080b12';
      context.shadowBlur = 8;
      context.fillText(item.text, item.x, item.y);
    }
    context.restore();
  }

  function clear() {
    particles.length = 0;
    rings.length = 0;
    slashes.length = 0;
    labels.length = 0;
  }

  return {
    impact, parry, slash, dust, label, step, draw, clear,
    get hitSerial() { return hitSerial; },
    get particleCount() { return particles.length; },
  };
}
