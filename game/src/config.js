// Tuning and palette for Necrogarde. The simulation always uses this fixed 1280 × 720 arena.
export const FIELD = { width: 1280, height: 720, groundY: 584 };
export const STEP = 1 / 60;
export const ROUND_SECONDS = 60;
export const ROUNDS_TO_WIN = 2;
export const FONT = 'Impact, Haettenschweiler, "Arial Narrow Bold", sans-serif';
export const UI_FONT = '"Trebuchet MS", system-ui, sans-serif';

export const PALETTE = {
  ink: '#080b12',
  panel: '#101722',
  stone: '#1d2733',
  stoneLight: '#354352',
  paper: '#f2ead9',
  muted: '#99a5af',
  amber: '#ffb45b',
  amberDark: '#8e3e2e',
  teal: '#55e1d0',
  tealDark: '#146b74',
  gold: '#ffe29a',
  danger: '#ff625d',
};

export const PHYSICS = {
  gravity: 0.72,
  maxFall: 17,
  arenaLeft: 78,
  arenaRight: 1202,
  bodyGap: 22,
  guardRecovery: 5,
  parryFrames: 7,
  bufferFrames: 10,
  jumpBufferFrames: 9,
};

export const BASTION = {
  id: 'bastion',
  name: 'BASTION',
  title: 'LE PILIER D’AMBRE',
  color: PALETTE.amber,
  dark: '#773529',
  light: '#ffe0a1',
  trail: '#ff784b',
  maxHealth: 1100,
  speed: 3.05,
  acceleration: 0.34,
  friction: 0.76,
  jump: -12.4,
  width: 58,
  height: 164,
  meterGain: 1.08,
  moves: {
    light: {
      label: 'POING DE FORGE', kind: 'punch', startup: 7, active: 3, recovery: 14,
      range: 126, damage: 65, hitstun: 17, blockstun: 8, guardDamage: 19,
      knockback: 6.1, lift: -2.2, meter: 12, stop: 3,
    },
    heavy: {
      label: 'BRISE-PILIERS', kind: 'slam', startup: 15, active: 5, recovery: 25,
      range: 164, damage: 122, hitstun: 24, blockstun: 13, guardDamage: 29,
      knockback: 9.1, lift: -4.8, meter: 19, stop: 5,
    },
    special: {
      label: 'SÉISME', kind: 'wave', startup: 18, active: 8, recovery: 35,
      range: 252, damage: 156, hitstun: 29, blockstun: 17, guardDamage: 42,
      knockback: 12.2, lift: -7.2, meterCost: 50, meter: 0, stop: 8, armor: true,
    },
  },
};

export const VESPERE = {
  id: 'vespere',
  name: 'VESPÈRE',
  title: 'LA LUNE FENDUE',
  color: PALETTE.teal,
  dark: '#125862',
  light: '#c2fff2',
  trail: '#57a9ff',
  maxHealth: 980,
  speed: 4.15,
  acceleration: 0.52,
  friction: 0.8,
  jump: -13.5,
  width: 43,
  height: 172,
  meterGain: 1.18,
  moves: {
    light: {
      label: 'AIGUILLE', kind: 'thrust', startup: 5, active: 3, recovery: 10,
      range: 151, damage: 49, hitstun: 14, blockstun: 7, guardDamage: 16,
      knockback: 4.7, lift: -1.5, meter: 14, stop: 2,
    },
    heavy: {
      label: 'FAUCHE', kind: 'crescent', startup: 13, active: 4, recovery: 23,
      range: 207, damage: 99, hitstun: 21, blockstun: 12, guardDamage: 27,
      knockback: 8.3, lift: -4.1, meter: 20, stop: 4,
    },
    special: {
      label: 'LUNE FENDUE', kind: 'crescentWave', startup: 12, active: 7, recovery: 30,
      range: 260, damage: 137, hitstun: 27, blockstun: 16, guardDamage: 39,
      knockback: 11.4, lift: -6.4, meterCost: 50, meter: 0, stop: 7, armor: false,
    },
  },
};

export const FIGHTERS = [BASTION, VESPERE];
