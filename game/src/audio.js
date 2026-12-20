// Procedural cockpit audio: propeller hum, ring chimes, stall alarm.
// Everything is synthesised with WebAudio after the first key press,
// so the game ships no sound files and stays fully offline.
export class CockpitAudio {
  constructor() {
    this.context = null;
    this.engineOscillator = null;
    this.engineGain = null;
    this.alarmUntil = 0;
  }

  startOnFirstInput() {
    if (this.context) return;
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    this.context = new AudioCtor();
    this.engineOscillator = this.context.createOscillator();
    this.engineGain = this.context.createGain();
    this.engineOscillator.type = 'sawtooth';
    this.engineOscillator.frequency.value = 62;
    this.engineGain.gain.value = 0.0;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 460;
    this.engineOscillator.connect(filter).connect(this.engineGain).connect(this.context.destination);
    this.engineOscillator.start();
  }

  setEngine(throttle, speed) {
    if (!this.context) return;
    const now = this.context.currentTime;
    this.engineOscillator.frequency.setTargetAtTime(48 + throttle * 74 + speed * 0.22, now, 0.08);
    this.engineGain.gain.setTargetAtTime(0.018 + throttle * 0.05, now, 0.1);
  }

  blip(frequency, seconds, type = 'sine', volume = 0.12) {
    if (!this.context) return;
    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    osc.connect(gain).connect(this.context.destination);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  }

  ringChime(combo) {
    this.blip(660 + combo * 55, 0.28, 'sine', 0.14);
    this.blip(990 + combo * 55, 0.4, 'triangle', 0.1);
  }

  thud() {
    this.blip(72, 0.35, 'square', 0.16);
  }

  stallAlarm(nowSeconds) {
    if (!this.context || nowSeconds < this.alarmUntil) return;
    this.alarmUntil = nowSeconds + 0.55;
    this.blip(1180, 0.16, 'square', 0.05);
  }

  fanfare() {
    [523, 659, 784, 1047].forEach((note, i) => {
      setTimeout(() => this.blip(note, 0.45, 'triangle', 0.13), i * 130);
    });
  }
}
