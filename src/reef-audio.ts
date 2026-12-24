import { ReefSoundEngine, type Listener, type UiSound } from './reef-sound';

/** What main.ts uses. Sound is off by default; an AudioContext is created only after the visitor enables it. */
export interface ReefSound {
  setEnabled(enabled: boolean, volume?: number): Promise<void>;
  setVolume(volume: number): void;
  setVisible(visible: boolean): void;
  /** Legacy single cue (classic sound). */
  cue(): void;
  ui(name: UiSound, options?: { duration?: number }): void;
  /** The selected animal's sound; `pan` is -1 (left) .. 1 (right). */
  animal(key: string, pan?: number): void;
  setNight(on: boolean): void;
  setCalm(on: boolean): void;
  /** Lower the ambience while a card or the About panel is open. */
  setDuck(on: boolean): void;
  setListener(listener: Listener): void;
  /** True while sound is playing, so the scene only measures the camera when it matters. */
  listening(): boolean;
  dispose(): void;
}

/**
 * Round 5 sound (items 47/48): a procedural underwater soundscape, soft UI sounds and one sound per animal
 * (synthesis in reef-sound.ts). `?sound=classic` keeps the previous single-loop ambience.
 */
class ReefAudio implements ReefSound {
  private context?: AudioContext;
  private master?: GainNode;
  private engine?: ReefSoundEngine;
  private building?: Promise<void>;
  private enabled = false;
  private visible = !document.hidden;
  private volume = .25;
  private suspendTimer?: ReturnType<typeof setTimeout>;
  private scheduler?: ReturnType<typeof setInterval>;
  private night = false; private calm = false; private duck = false;
  private listener?: Listener;
  private lastHover = 0;

  async setEnabled(enabled: boolean, volume = this.volume) {
    this.enabled = enabled;
    this.volume = Math.max(0, Math.min(1, volume));
    clearTimeout(this.suspendTimer);
    // The context is created and resumed inside the visitor's gesture (autoplay policy).
    if (enabled && !this.context) this.create();
    if (enabled) await this.context?.resume();
    if (enabled) await this.building;
    this.updateGain();
    this.syncScheduler();
    if (!enabled) this.suspendAfterFade();
  }
  setVolume(volume: number) { this.volume = Math.max(0, Math.min(1, volume)); this.updateGain(); }
  setVisible(visible: boolean) {
    this.visible = visible;
    clearTimeout(this.suspendTimer);
    this.updateGain();
    if (visible && this.enabled) void this.context?.resume();
    this.syncScheduler();
    if (!visible) this.suspendAfterFade();
  }
  cue() { this.ui('open'); }
  ui(name: UiSound, options?: { duration?: number }) {
    if (!this.ready()) return;
    if (name === 'hover') { const now = performance.now(); if (now - this.lastHover < 90) return; this.lastHover = now; }
    this.engine!.ui(name, undefined, options);
  }
  animal(key: string, pan = 0) { if (this.ready()) this.engine!.animal(key, pan); }
  setNight(on: boolean) { this.night = on; this.engine?.setNight(on); }
  setCalm(on: boolean) { this.calm = on; this.engine?.setCalm(on); }
  setDuck(on: boolean) { if (this.duck === on) return; this.duck = on; this.engine?.setDuck(on); }
  setListener(listener: Listener) { this.listener = listener; if (this.ready()) this.engine!.setListener(listener); }
  listening() { return this.ready(); }

  private ready() { return !!this.engine && this.enabled && this.visible && this.context!.state === 'running'; }
  private syncScheduler() {
    const run = this.enabled && this.visible && !!this.engine;
    if (run && !this.scheduler) {
      const tick = () => this.engine!.schedule(this.context!.currentTime + .8);
      tick(); this.scheduler = setInterval(tick, 250);
    } else if (!run && this.scheduler) { clearInterval(this.scheduler); this.scheduler = undefined; }
  }
  private suspendAfterFade() { this.suspendTimer = setTimeout(() => { void this.context?.suspend(); }, 850); }
  private updateGain() {
    if (!this.context || !this.master) return;
    // A slightly gentler curve than the classic one, so the default 25% is quiet but audible.
    const gain = this.enabled && this.visible ? .7 * this.volume ** 1.5 : 0;
    this.master.gain.setTargetAtTime(gain, this.context.currentTime, .18);
  }
  private create() {
    const context = this.context = new AudioContext();
    this.master = context.createGain();
    this.master.gain.value = 0;
    // A gentle safety limiter: overlapping sounds can never clip.
    const limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -10; limiter.knee.value = 8; limiter.ratio.value = 8; limiter.attack.value = .004; limiter.release.value = .2;
    this.master.connect(limiter).connect(context.destination);
    // The buffers (about 25 ms of synthesis) are made just after the gesture, so the click itself stays instant.
    this.building = new Promise<void>(resolve => setTimeout(() => {
      const engine = this.engine = new ReefSoundEngine(context, this.master!);
      engine.setNight(this.night, false); engine.setCalm(this.calm);
      if (this.duck) engine.setDuck(true);
      if (this.listener) engine.setListener(this.listener, .01);
      resolve();
    }, 0));
  }
  dispose() {
    this.enabled = false; clearTimeout(this.suspendTimer); this.syncScheduler();
    this.engine?.stop();
    void this.context?.close();
    this.engine = undefined; this.context = undefined; this.master = undefined;
  }
}

export function createReefAudio(): ReefSound {
  return new URL(location.href).searchParams.get('sound') === 'classic' ? new ClassicReefAudio() : new ReefAudio();
}

/** The previous sound (`?sound=classic`): one filtered-noise loop and a single soft cue. */
class ClassicReefAudio implements ReefSound {
  private context?: AudioContext;
  private master?: GainNode;
  private ambience?: AudioBufferSourceNode;
  private enabled = false;
  private volume = .25;
  private suspendTimer?: ReturnType<typeof setTimeout>;

  async setEnabled(enabled: boolean, volume = this.volume) {
    this.enabled = enabled;
    this.volume = Math.max(0, Math.min(1, volume));
    clearTimeout(this.suspendTimer);
    if (enabled && !this.context) this.create();
    if (enabled) await this.context?.resume();
    this.updateGain();
    if (!enabled) this.suspendAfterFade();
  }

  setVolume(volume: number) {
    this.volume = Math.max(0, Math.min(1, volume));
    this.updateGain();
  }

  setVisible(visible: boolean) {
    clearTimeout(this.suspendTimer);
    this.updateGain(visible);
    if (visible && this.enabled) void this.context?.resume();
    if (!visible) this.suspendAfterFade();
  }

  private suspendAfterFade() {
    this.suspendTimer = setTimeout(() => { void this.context?.suspend(); }, 850);
  }

  cue() {
    const context = this.context;
    if (!context || !this.enabled || context.state !== 'running') return;
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(380, context.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(210, context.currentTime + .16);
    envelope.gain.setValueAtTime(0, context.currentTime);
    envelope.gain.linearRampToValueAtTime(.045, context.currentTime + .018);
    envelope.gain.exponentialRampToValueAtTime(.0001, context.currentTime + .2);
    oscillator.connect(envelope).connect(this.master!);
    oscillator.start();
    oscillator.stop(context.currentTime + .22);
    oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect(); };
  }

  private updateGain(visible = !document.hidden) {
    if (!this.context || !this.master) return;
    const gain = this.enabled && visible ? this.volume * this.volume * .65 : 0;
    this.master.gain.setTargetAtTime(gain, this.context.currentTime, .18);
  }

  private create() {
    const context = this.context = new AudioContext();
    this.master = context.createGain();
    this.master.gain.value = 0;
    this.master.connect(context.destination);
    const buffer = context.createBuffer(1, context.sampleRate * 8, context.sampleRate);
    const data = buffer.getChannelData(0);
    let smooth = 0;
    for (let i = 0; i < data.length; i++) {
      smooth = .985 * smooth + .015 * (Math.random() * 2 - 1);
      data[i] = smooth * (.35 + .08 * Math.sin(i / context.sampleRate * .9));
    }
    // A short overlap makes the original ambience loop without a boundary click.
    const overlap = Math.floor(context.sampleRate * .2);
    for (let i = 0; i < overlap; i++) {
      const weight = i / overlap;
      data[data.length - overlap + i] = data[data.length - overlap + i] * (1 - weight) + data[i] * weight;
    }
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 260;
    filter.Q.value = .4;
    this.ambience = context.createBufferSource();
    this.ambience.buffer = buffer;
    this.ambience.loop = true;
    this.ambience.connect(filter).connect(this.master);
    this.ambience.start();
  }

  // The classic sound has a single cue: card and directory openings use it, as before; the rest stay silent.
  ui(name: UiSound) { if (name === 'open' || name === 'projects') this.cue(); }
  animal() {}
  setNight() {}
  setCalm() {}
  setDuck() {}
  setListener() {}
  listening() { return false; }

  dispose() {
    clearTimeout(this.suspendTimer);
    this.ambience?.stop();
    void this.context?.close();
    this.ambience = undefined; this.context = undefined; this.master = undefined;
  }
}
