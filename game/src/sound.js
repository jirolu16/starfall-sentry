// Synthesized WebAudio sounds: every effect is a short oscillator/noise
// burst, so the game ships no audio files. Music is a tiny bass loop that
// the player toggles with M; it starts only after a user gesture, and the
// whole module stays silent when the browser has no AudioContext.
export class Sound {
  constructor() {
    this.ctx = null;
    this.musicOn = false;
    this.musicTimer = null;
    this.musicStep = 0;
    this.enabled = true;
  }
  ensure() {
    if (this.ctx || !this.enabled) return this.ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    } catch {
      this.ctx = null;
    }
    return this.ctx;
  }
  unlock() {
    const ctx = this.ensure();
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  }
  tone(freq, dur, type, vol, slideTo) {
    const ctx = this.ensure();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch { /* sound is decoration; never break the game */ }
  }
  noise(dur, vol, lowpass) {
    const ctx = this.ensure();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(filter).connect(gain).connect(ctx.destination);
      src.start(now);
    } catch { /* decoration only */ }
  }
  shot() { this.tone(880, 0.09, 'square', 0.055, 220); }
  explosion() { this.noise(0.28, 0.22, 900); this.tone(120, 0.25, 'sine', 0.16, 40); }
  powerUp() { this.tone(523, 0.09, 'sine', 0.12); setTimeout(() => this.tone(784, 0.12, 'sine', 0.12), 70); }
  hurt() { this.tone(220, 0.3, 'sawtooth', 0.16, 55); this.noise(0.2, 0.14, 500); }
  alarm() { this.tone(440, 0.16, 'square', 0.1, 440); setTimeout(() => this.tone(440, 0.16, 'square', 0.1, 440), 200); }
  waveClear() { this.tone(523, 0.1, 'sine', 0.1); setTimeout(() => this.tone(659, 0.1, 'sine', 0.1), 90); setTimeout(() => this.tone(784, 0.16, 'sine', 0.1), 180); }
  /** A simple bass loop: A minor, one note every 0.22 s. Returns the new state. */
  toggleMusic() {
    this.musicOn = !this.musicOn;
    if (this.musicOn) {
      this.ensure();
      const notes = [110, 110, 130.81, 110, 98, 110, 146.83, 164.81];
      this.musicStep = 0;
      this.musicTimer = setInterval(() => {
        if (!this.musicOn) return;
        this.tone(notes[this.musicStep % notes.length], 0.2, 'triangle', 0.07);
        this.musicStep += 1;
      }, 220);
    } else if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    return this.musicOn;
  }
}
