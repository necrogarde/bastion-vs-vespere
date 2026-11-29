// The Bassin des Cendres: a cached, low-contrast basalt arena with an open centre and quiet depth.
import { FIELD } from './config.js';

export function createStage() {
  const background = document.createElement('canvas');
  background.width = FIELD.width;
  background.height = FIELD.height;
  const context = background.getContext('2d');

  function polygon(points, fill, stroke = null, width = 1) {
    context.beginPath();
    context.moveTo(points[0][0], points[0][1]);
    for (let index = 1; index < points.length; index += 1) context.lineTo(points[index][0], points[index][1]);
    context.closePath();
    context.fillStyle = fill;
    context.fill();
    if (stroke) {
      context.strokeStyle = stroke;
      context.lineWidth = width;
      context.stroke();
    }
  }

  function arch(x, y, width, height, color) {
    context.strokeStyle = color;
    context.lineWidth = 28;
    context.lineCap = 'butt';
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(x, y - height * 0.58);
    context.quadraticCurveTo(x + width * 0.5, y - height * 1.25, x + width, y - height * 0.58);
    context.lineTo(x + width, y);
    context.stroke();
    context.strokeStyle = '#101822';
    context.lineWidth = 10;
    context.stroke();
  }

  function build() {
    const sky = context.createLinearGradient(0, 0, 0, FIELD.groundY);
    sky.addColorStop(0, '#070b13');
    sky.addColorStop(0.55, '#15202d');
    sky.addColorStop(1, '#2b3540');
    context.fillStyle = sky;
    context.fillRect(0, 0, FIELD.width, FIELD.height);

    const halo = context.createRadialGradient(640, 220, 35, 640, 220, 260);
    halo.addColorStop(0, 'rgba(177,206,213,0.16)');
    halo.addColorStop(0.5, 'rgba(125,163,177,0.06)');
    halo.addColorStop(1, 'rgba(70,100,120,0)');
    context.fillStyle = halo;
    context.fillRect(340, 0, 600, 480);

    context.save();
    context.translate(640, 216);
    context.rotate(-0.16);
    context.fillStyle = '#a9c1c4';
    context.beginPath();
    context.arc(0, 0, 93, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#111b27';
    context.beginPath();
    context.arc(29, -13, 88, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = 'rgba(219,239,232,0.4)';
    context.lineWidth = 2;
    for (let index = 0; index < 3; index += 1) {
      context.beginPath();
      context.moveTo(-82 + index * 17, -30 - index * 13);
      context.lineTo(-45 + index * 9, 65 - index * 22);
      context.stroke();
    }
    context.restore();

    polygon([[0, 350], [110, 266], [208, 334], [310, 248], [420, 350], [520, 290], [640, 356], [754, 275], [866, 348], [1000, 250], [1110, 338], [1280, 254], [1280, 584], [0, 584]], '#182430');
    arch(58, 465, 154, 218, '#263642');
    arch(287, 474, 116, 162, '#22313e');
    arch(925, 472, 126, 172, '#22313e');
    arch(1091, 463, 172, 225, '#263642');

    polygon([[0, 470], [190, 448], [255, 584], [0, 584]], '#111b26');
    polygon([[1020, 450], [1280, 440], [1280, 584], [974, 584]], '#111b26');
    for (let index = 0; index < 6; index += 1) {
      const y = 474 + index * 18;
      context.fillStyle = index % 2 ? '#1c2a36' : '#202e39';
      context.fillRect(0, y, 250 - index * 20, 8);
      context.fillRect(1030 + index * 19, y, 250 - index * 20, 8);
    }

    // Broken boundary monoliths stay at the edges, never behind a fighter's hurtbox.
    polygon([[36, 584], [50, 343], [72, 316], [95, 347], [101, 584]], '#0d1620', '#34434d', 2);
    polygon([[1180, 584], [1187, 330], [1211, 302], [1236, 338], [1247, 584]], '#0d1620', '#34434d', 2);
    context.fillStyle = 'rgba(255,180,91,0.25)';
    context.fillRect(67, 370, 3, 92);
    context.fillStyle = 'rgba(85,225,208,0.23)';
    context.fillRect(1209, 359, 3, 110);

    const floor = context.createLinearGradient(0, 510, 0, 720);
    floor.addColorStop(0, '#26323c');
    floor.addColorStop(0.28, '#18222c');
    floor.addColorStop(1, '#090e15');
    context.fillStyle = floor;
    context.fillRect(0, 510, 1280, 210);
    polygon([[0, 520], [1280, 520], [1280, 551], [0, 548]], '#111c26');
    context.strokeStyle = 'rgba(112,137,147,0.12)';
    context.lineWidth = 2;
    for (let index = -4; index <= 4; index += 1) {
      context.beginPath();
      context.moveTo(640 + index * 76, 520);
      context.lineTo(640 + index * 190, 720);
      context.stroke();
    }
    for (let y = 554; y < 720; y += 32) {
      context.beginPath();
      context.moveTo(0, y);
      context.lineTo(1280, y);
      context.stroke();
    }

    context.save();
    context.translate(640, 615);
    context.scale(1, 0.25);
    context.strokeStyle = 'rgba(112,178,174,0.12)';
    context.lineWidth = 5;
    context.beginPath();
    context.arc(0, 0, 305, 0, Math.PI * 2);
    context.stroke();
    context.lineWidth = 2;
    context.beginPath();
    context.arc(0, 0, 265, 0, Math.PI * 2);
    context.stroke();
    for (let index = 0; index < 12; index += 1) {
      const angle = index * Math.PI / 6;
      context.beginPath();
      context.moveTo(Math.cos(angle) * 268, Math.sin(angle) * 268);
      context.lineTo(Math.cos(angle) * 294, Math.sin(angle) * 294);
      context.stroke();
    }
    context.restore();

    // Fine cracks lead the eye without competing with the silhouettes.
    context.strokeStyle = 'rgba(84,200,191,0.1)';
    context.lineWidth = 1.5;
    context.beginPath();
    context.moveTo(605, 584);
    context.lineTo(626, 609);
    context.lineTo(614, 637);
    context.lineTo(653, 670);
    context.moveTo(626, 609);
    context.lineTo(660, 616);
    context.stroke();
    context.strokeStyle = 'rgba(244,143,76,0.09)';
    context.beginPath();
    context.moveTo(1087, 584);
    context.lineTo(1052, 618);
    context.lineTo(1061, 650);
    context.stroke();

    const vignette = context.createRadialGradient(640, 330, 220, 640, 330, 750);
    vignette.addColorStop(0, 'rgba(0,0,0,0)');
    vignette.addColorStop(1, 'rgba(0,0,0,0.64)');
    context.fillStyle = vignette;
    context.fillRect(0, 0, 1280, 720);
  }

  build();
  const motes = Array.from({ length: 26 }, (_, index) => ({
    x: (index * 173 + 47) % 1280,
    y: 130 + (index * 89) % 420,
    phase: index * 0.73,
    speed: 0.16 + (index % 5) * 0.035,
    amber: index % 3 === 0,
  }));

  function draw(context, time) {
    context.drawImage(background, 0, 0);
    context.save();
    const mist = context.createLinearGradient(0, 460, 0, 565);
    mist.addColorStop(0, 'rgba(128,158,166,0)');
    mist.addColorStop(0.6, 'rgba(128,158,166,0.045)');
    mist.addColorStop(1, 'rgba(128,158,166,0)');
    context.fillStyle = mist;
    context.fillRect(0, 450, 1280, 120);
    for (const mote of motes) {
      const y = ((mote.y - time * mote.speed * 8) % 470 + 470) % 470 + 90;
      const x = mote.x + Math.sin(time * 0.008 + mote.phase) * 13;
      context.globalAlpha = 0.2 + Math.sin(time * 0.02 + mote.phase) * 0.1;
      context.fillStyle = mote.amber ? '#ffb45b' : '#8adbd2';
      context.fillRect(x, y, 2, 2);
    }
    context.restore();
  }

  return { draw };
}
