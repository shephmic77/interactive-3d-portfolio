/** Quiet, original synthesized water ambience. Audio starts only after an explicit gesture. */
export class ReefAudio {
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

  dispose() {
    clearTimeout(this.suspendTimer);
    this.ambience?.stop();
    void this.context?.close();
    this.ambience = undefined; this.context = undefined; this.master = undefined;
  }
}
