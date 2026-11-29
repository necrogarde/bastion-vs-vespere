// Original synthesized fight audio. No samples or media requests: every sound is made with WebAudio.
export function createAudio() {
  let context = null;
  let master = null;
  let noiseBuffer = null;
  let muted = false;

  function unlock() {
    if (!context) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      context = new AudioContextClass();
      const compressor = context.createDynamicsCompressor();
      compressor.threshold.value = -16;
      compressor.knee.value = 18;
      compressor.ratio.value = 5;
      master = context.createGain();
      master.gain.value = muted ? 0 : 0.55;
      master.connect(compressor);
      compressor.connect(context.destination);
      noiseBuffer = context.createBuffer(1, context.sampleRate * 0.5, context.sampleRate);
      const channel = noiseBuffer.getChannelData(0);
      for (let index = 0; index < channel.length; index += 1) channel[index] = Math.random() * 2 - 1;
    }
    if (context.state === 'suspended') context.resume().catch(() => {});
  }

  function tone(frequency, endFrequency, duration, volume, type = 'sine', delay = 0) {
    if (!context || !master || muted) return;
    const start = context.currentTime + delay;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), start + duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
  }

  function noise(duration, volume, frequency, type = 'lowpass', delay = 0) {
    if (!context || !master || muted) return;
    const start = context.currentTime + delay;
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    source.buffer = noiseBuffer;
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = type === 'bandpass' ? 1.2 : 0.7;
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(start);
    source.stop(start + duration + 0.02);
  }

  function play(event) {
    if (!context || muted) return;
    const power = Math.min(1, (event.power ?? 80) / 160);
    switch (event.type) {
      case 'hit':
        tone(145 - power * 45, 38, 0.2 + power * 0.08, 0.5 + power * 0.2, 'sine');
        noise(0.1 + power * 0.08, 0.32, 1300 - power * 650);
        if (power > 0.6) tone(62, 28, 0.3, 0.35, 'triangle', 0.015);
        break;
      case 'block':
        tone(840, 270, 0.09, 0.18, 'triangle');
        noise(0.06, 0.14, 3200, 'highpass');
        break;
      case 'armor':
        tone(210, 70, 0.16, 0.3, 'triangle');
        noise(0.12, 0.24, 1800);
        tone(520, 260, 0.1, 0.12, 'sine', 0.02);
        break;
      case 'parry':
        tone(1175, 1175, 0.18, 0.2, 'sine');
        tone(1568, 1760, 0.28, 0.18, 'sine', 0.035);
        noise(0.13, 0.18, 5200, 'highpass');
        break;
      case 'guardbreak':
        tone(240, 48, 0.38, 0.4, 'sawtooth');
        noise(0.3, 0.3, 1900);
        break;
      case 'swing':
        noise(event.kind === 'light' ? 0.07 : 0.14, event.kind === 'light' ? 0.08 : 0.14, event.kind === 'special' ? 700 : 1500, 'bandpass');
        break;
      case 'jump':
        tone(160, 240, 0.07, 0.045, 'triangle');
        break;
      case 'land':
        noise(0.06, 0.07, 350);
        break;
      case 'round':
        tone(220, 220, 0.22, 0.13, 'triangle');
        tone(330, 330, 0.25, 0.11, 'triangle', 0.16);
        break;
      case 'fight':
        tone(110, 42, 0.32, 0.4, 'sine');
        noise(0.16, 0.18, 1000);
        break;
      case 'ko':
        tone(90, 24, 0.65, 0.55, 'sine');
        noise(0.45, 0.35, 700);
        tone(220, 55, 0.7, 0.2, 'sawtooth', 0.06);
        break;
      case 'matchover':
        tone(196, 196, 0.55, 0.14, 'triangle');
        tone(294, 294, 0.55, 0.12, 'triangle', 0.12);
        tone(392, 392, 0.7, 0.11, 'triangle', 0.24);
        break;
      case 'denied':
        tone(145, 110, 0.09, 0.1, 'square');
        break;
      default:
        break;
    }
  }

  function toggle() {
    muted = !muted;
    if (master) master.gain.setTargetAtTime(muted ? 0 : 0.55, context.currentTime, 0.015);
    return muted;
  }

  return { unlock, play, toggle, get muted() { return muted; } };
}
