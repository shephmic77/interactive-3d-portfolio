/**
 * Procedural underwater soundscape for the reef (round 5, items 47 and 48).
 *
 * Everything is synthesized with the Web Audio API: no audio files, no network. The engine runs on any
 * BaseAudioContext, so the exact same code renders offline (OfflineAudioContext) for level checks.
 *
 * Cost: about 40 long-lived nodes (two looping noise sources, three LFO oscillators, filters, panners and a
 * ping-pong echo). Short buffers (noise, bubbles, creaks, sparkles) are synthesized once and reused; a sound
 * event only creates a handful of short-lived source/gain nodes, and nothing is allocated per frame.
 * Ambience events (bubble bursts, creaks, rare whale-like calls, night sparkles) are scheduled ahead in
 * context time by `schedule(until)`, which the realtime wrapper calls four times a second.
 */
export type UiSound = 'open' | 'close' | 'tab' | 'hover' | 'glide' | 'projects' | 'toggle-on' | 'toggle-off';
export type Listener = { distance: number; reefPan: number; wreckPan: number; wreckDistance: number };

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Small deterministic generator (mulberry32), so offline renders are reproducible. */
function random(seed: number) {
  return () => {
    seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

/** Stereo pink-ish noise (independent channels), equal-power crossfaded so it loops without a seam or a dip. */
function noiseBuffer(ctx: BaseAudioContext, seconds: number, rand: () => number) {
  const rate = ctx.sampleRate, length = Math.floor(rate * seconds), overlap = Math.floor(rate * .25);
  const buffer = ctx.createBuffer(2, length, rate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    let b0 = 0, b1 = 0, b2 = 0;
    const head = new Float32Array(overlap);
    for (let i = 0; i < length + overlap; i++) {
      const white = rand() * 2 - 1;
      b0 = .99765 * b0 + white * .099046; b1 = .963 * b1 + white * .2965164; b2 = .57 * b2 + white * 1.0526913;
      const value = (b0 + b1 + b2 + white * .1848) * .11;
      if (i < overlap) head[i] = value; else data[i - overlap] = value;
    }
    // The tail fades into the samples that came just before data[0], so the loop point is continuous.
    for (let k = 0; k < overlap; k++) {
      const w = k / overlap * Math.PI / 2, at = length - overlap + k;
      data[at] = data[at] * Math.cos(w) + head[k] * Math.sin(w);
    }
  }
  return buffer;
}

/** One bubble: a damped sine whose pitch rises slightly as it leaves (Minnaert-style), with a soft attack. */
function bubbleBuffer(ctx: BaseAudioContext, f0: number, tau: number, rise: number) {
  const rate = ctx.sampleRate, length = Math.floor(rate * Math.min(.25, tau * 7));
  const buffer = ctx.createBuffer(1, length, rate), data = buffer.getChannelData(0);
  let phase = 0;
  for (let i = 0; i < length; i++) {
    const t = i / rate;
    phase += 2 * Math.PI * f0 * (1 + rise * t / tau * .12) / rate;
    const attack = Math.min(1, t / .003);
    data[i] = Math.sin(phase) * Math.exp(-t / tau) * attack * .8;
  }
  return buffer;
}

/** A soft wooden groan: stick-slip pulses at a wandering rate ringing two low hull resonances. */
function creakBuffer(ctx: BaseAudioContext, seconds: number, rand: () => number) {
  const rate = ctx.sampleRate, length = Math.floor(rate * seconds);
  const buffer = ctx.createBuffer(1, length, rate), data = buffer.getChannelData(0);
  const modes = [[150 + rand() * 40, .035], [370 + rand() * 80, .02], [720 + rand() * 90, .012]];
  const state = modes.map(([f, decay]) => { const r = Math.exp(-1 / (decay * rate)); return { a1: 2 * r * Math.cos(2 * Math.PI * f / rate), a2: -r * r, y1: 0, y2: 0 }; });
  let next = 0, peak = 0;
  const base = 22 + rand() * 14, sweep = 10 + rand() * 18;
  for (let i = 0; i < length; i++) {
    const t = i / seconds / rate;
    let impulse = 0;
    if (i >= next) {
      const pulseRate = base + sweep * Math.sin(Math.PI * t) + (rand() - .5) * 6;
      next = i + Math.floor(rate / pulseRate); impulse = .6 + rand() * .4;
    }
    let y = 0;
    for (const s of state) { const v = impulse + s.a1 * s.y1 + s.a2 * s.y2; s.y2 = s.y1; s.y1 = v; y += v; }
    const shape = Math.sin(Math.PI * t) ** 1.6;
    data[i] = y * shape; peak = Math.max(peak, Math.abs(data[i]));
  }
  for (let i = 0; i < length; i++) data[i] *= .8 / (peak || 1);
  return buffer;
}

/** A soft bell-like tone for plankton sparkles and chimes: a sine with a quiet inharmonic partial. */
function chimeBuffer(ctx: BaseAudioContext, f: number, seconds: number) {
  const rate = ctx.sampleRate, length = Math.floor(rate * seconds);
  const buffer = ctx.createBuffer(1, length, rate), data = buffer.getChannelData(0);
  const partial = f * 2.76 < 5000 ? .14 : 0, release = Math.floor(length * .3);
  for (let i = 0; i < length; i++) {
    // Soft attack, and a release over the last 30% so the buffer never ends with a click.
    const t = i / rate, attack = Math.min(1, t / .012) * Math.min(1, (length - i) / release);
    data[i] = attack * (Math.sin(2 * Math.PI * f * t) * Math.exp(-t / (seconds * .28)) + partial * Math.sin(2 * Math.PI * f * 2.76 * t) * Math.exp(-t / (seconds * .08))) * .7;
  }
  return buffer;
}

/** Per-animal trims, measured offline (K-weighted loudness about -22 LUFS at full volume; delicate ones softer). */
const ANIMAL_LEVEL: Record<string, number> = {
  aisafety: 1.11, allstar: 1.23, archetypes: 2.4, ds310project2: 1.2, engineering: 1.51, futwar: .59, game: 1.05, gas: .79,
  goldgamer: 1.53, kaggle: 1.3, kotc: 2.95, letterboxd: .68, lineup: 1.29, macropad: 3.8, moneyball: 2.7, nbawins: 2.19,
  purchase: 2.63, rag: 2.54, shotmake: 1.41, singapore: 1.33, skillissue: 5.56, spotify: .76, submarine: 2.14,
};

export class ReefSoundEngine {
  readonly ctx: BaseAudioContext;
  /** Everything ends here (before the master volume). */
  readonly output: GainNode;
  private rand: () => number;
  private noise: AudioBuffer;
  private bubbles: AudioBuffer[] = [];
  private creaks: AudioBuffer[] = [];
  private chimes: AudioBuffer[] = [];
  private fx: GainNode;
  private echoIn: GainNode;
  // Ambience
  private ambience = false;
  private amb?: GainNode; private duck?: GainNode; private rumbleLP?: BiquadFilterNode; private rumbleGain?: GainNode;
  private texGain?: GainNode; private nearLP?: BiquadFilterNode; private nearGain?: GainNode; private streams: { pan: StereoPannerNode; gain: GainNode }[] = [];
  private wreckPan?: StereoPannerNode; private wreckGain?: GainNode; private sparkle?: GainNode; private sparklePans: StereoPannerNode[] = [];
  private whaleBus?: GainNode;
  private loops: AudioScheduledSourceNode[] = [];
  private night = 0; private calm = false; private distance = 110;
  private next = { bubbles: [0, 0], creak: 0, whale: 0, sparkle: 0 };
  private scheduled = 0;

  constructor(ctx: BaseAudioContext, destination: AudioNode, options: { seed?: number; ambience?: boolean } = {}) {
    this.ctx = ctx;
    this.rand = random(options.seed ?? 20261224);
    this.output = ctx.createGain();
    this.output.connect(destination);
    this.noise = noiseBuffer(ctx, 4, this.rand);
    for (const [f, tau, rise] of [[620, .03, 1], [760, .024, 1.4], [900, .02, 1.2], [1050, .017, 1.6], [1250, .014, 1.3], [480, .04, .9], [1400, .012, 1.5], [560, .034, 1.1]]) this.bubbles.push(bubbleBuffer(ctx, f, tau, rise));
    // Short sounds share one gentle low-pass, so nothing reaches the harsh band above ~8 kHz.
    this.fx = ctx.createGain();
    const soften = ctx.createBiquadFilter(); soften.type = 'lowpass'; soften.frequency.value = 6800; soften.Q.value = .5;
    this.fx.connect(soften).connect(this.output);
    this.echoIn = this.buildEcho();
    if (options.ambience !== false) this.buildAmbience();
  }

  /** A gentle ping-pong echo (two delays, low-passed feedback): distance for calls, pings and sparkles. */
  private buildEcho() {
    const ctx = this.ctx, input = ctx.createGain(), out = ctx.createGain();
    out.gain.value = .55;
    const a = ctx.createDelay(1), b = ctx.createDelay(1), lpA = ctx.createBiquadFilter(), lpB = ctx.createBiquadFilter();
    const fbA = ctx.createGain(), fbB = ctx.createGain(), panA = ctx.createStereoPanner(), panB = ctx.createStereoPanner();
    a.delayTime.value = .31; b.delayTime.value = .43;
    lpA.frequency.value = 1500; lpB.frequency.value = 1100;
    fbA.gain.value = .42; fbB.gain.value = .42; panA.pan.value = -.6; panB.pan.value = .6;
    input.connect(a); a.connect(lpA); lpA.connect(panA).connect(out); lpA.connect(fbA).connect(b);
    b.connect(lpB); lpB.connect(panB).connect(out); lpB.connect(fbB).connect(a);
    out.connect(this.output);
    return input;
  }

  private buildAmbience() {
    const ctx = this.ctx;
    this.ambience = true;
    const amb = this.amb = ctx.createGain();
    const duck = this.duck = ctx.createGain();
    amb.connect(duck).connect(this.output);
    // Low rumble with slow swells (two LFOs at unrelated rates, so the swell never sounds periodic).
    const rumble = ctx.createBufferSource(); rumble.buffer = this.noise; rumble.loop = true;
    const lp = this.rumbleLP = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 240; lp.Q.value = .5;
    const lp2 = ctx.createBiquadFilter(); lp2.type = 'lowpass'; lp2.frequency.value = 420; lp2.Q.value = .3;
    const rumbleGain = this.rumbleGain = ctx.createGain(); rumbleGain.gain.value = .2;
    rumble.connect(lp).connect(lp2).connect(rumbleGain).connect(amb);
    const swell = ctx.createOscillator(), swellDepth = ctx.createGain(); swell.frequency.value = .061; swellDepth.gain.value = .066;
    const drift = ctx.createOscillator(), driftDepth = ctx.createGain(); drift.frequency.value = .0217; driftDepth.gain.value = .038;
    swell.connect(swellDepth).connect(rumbleGain.gain); drift.connect(driftDepth).connect(rumbleGain.gain);
    // Water texture: the same noise, offset and slowed, through a wandering band-pass (muffled "air" of the water).
    const texture = ctx.createBufferSource(); texture.buffer = this.noise; texture.loop = true; texture.playbackRate.value = .83;
    const band = ctx.createBiquadFilter(); band.type = 'bandpass'; band.frequency.value = 520; band.Q.value = .7;
    const wander = ctx.createOscillator(), wanderDepth = ctx.createGain(); wander.frequency.value = .037; wanderDepth.gain.value = 160;
    wander.connect(wanderDepth).connect(band.frequency);
    const texGain = this.texGain = ctx.createGain(); texGain.gain.value = .2;
    // Near sounds (texture and bubbles) are brighter close to the reef and muffled from far away.
    const nearLP = this.nearLP = ctx.createBiquadFilter(); nearLP.type = 'lowpass'; nearLP.frequency.value = 1200; nearLP.Q.value = .4;
    this.nearGain = ctx.createGain();
    texture.connect(band).connect(texGain).connect(nearLP).connect(this.nearGain).connect(amb);
    const bubbleLP = ctx.createBiquadFilter(); bubbleLP.type = 'lowpass'; bubbleLP.frequency.value = 2600; bubbleLP.Q.value = .3;
    bubbleLP.connect(nearLP);
    for (const pan of [0, .35]) {
      const panner = ctx.createStereoPanner(), gain = ctx.createGain(); panner.pan.value = pan; gain.gain.value = 1;
      panner.connect(gain).connect(bubbleLP); this.streams.push({ pan: panner, gain });
    }
    // Wreck creaks: panned and faded with the wreck's position and distance.
    const wreckLP = ctx.createBiquadFilter(); wreckLP.type = 'lowpass'; wreckLP.frequency.value = 900;
    this.wreckPan = ctx.createStereoPanner(); this.wreckGain = ctx.createGain(); this.wreckGain.gain.value = .5;
    wreckLP.connect(this.wreckPan).connect(this.wreckGain).connect(amb);
    this.wreckGain.connect(this.echoIn);
    this.creakIn = wreckLP;
    // Far whale-like calls: heavily low-passed and mostly echo.
    this.whaleBus = ctx.createGain(); this.whaleBus.gain.value = 1;
    const whaleLP = ctx.createBiquadFilter(); whaleLP.type = 'lowpass'; whaleLP.frequency.value = 650;
    this.whaleBus.connect(whaleLP); whaleLP.connect(amb); whaleLP.connect(this.echoIn);
    // Night plankton sparkles: three fixed panners, so a sparkle never allocates a panner.
    this.sparkle = ctx.createGain(); this.sparkle.gain.value = 0;
    this.sparkle.connect(amb); this.sparkle.connect(this.echoIn);
    for (const pan of [-.7, 0, .7]) { const p = ctx.createStereoPanner(); p.pan.value = pan; p.connect(this.sparkle); this.sparklePans.push(p); }
    this.loops = [rumble, texture, swell, drift, wander];
    for (const node of this.loops) node.start(0);
    // Offset the texture loop so it never lines up with the rumble.
    this.applyLevels(0);
  }
  private creakIn?: BiquadFilterNode;

  // ---------- ambience controls ----------
  /** Smoothly move between day (0) and night (1); `ramp` false jumps there (for offline renders). */
  setNight(on: boolean, ramp = true) { this.night = on ? 1 : 0; this.applyLevels(ramp ? 1.1 : 0); }
  setCalm(on: boolean) { this.calm = on; this.applyLevels(.8); }
  setDuck(on: boolean) { if (this.duck) this.duck.gain.setTargetAtTime(on ? .55 : 1, this.ctx.currentTime, on ? .25 : .5); }
  setListener(l: Listener, ramp = .35) {
    if (!this.ambience) return;
    const t = this.ctx.currentTime;
    this.distance = l.distance;
    this.nearLP!.frequency.setTargetAtTime(this.nearCutoff(), t, ramp);
    this.nearGain!.gain.setTargetAtTime(clamp(1.25 - l.distance / 220, .45, 1.15), t, ramp);
    this.streams[0].pan.pan.setTargetAtTime(clamp(l.reefPan * .7, -.8, .8), t, ramp);
    this.streams[1].pan.pan.setTargetAtTime(clamp(l.wreckPan * .8, -.85, .85), t, ramp);
    this.wreckPan!.pan.setTargetAtTime(clamp(l.wreckPan * .8, -.85, .85), t, ramp);
    // The wreck is louder (and its bubbles clearer) when the camera is near it.
    const near = clamp(1.25 - l.wreckDistance / 140, .25, 1);
    this.wreckGain!.gain.setTargetAtTime(near, t, ramp);
    this.streams[1].gain.gain.setTargetAtTime(.5 + .5 * near, t, ramp);
  }
  private nearCutoff() { return clamp(3600 * Math.pow(16 / Math.max(16, this.distance), .6), 650, 3600) * (1 - .3 * this.night); }
  private applyLevels(ramp: number) {
    if (!this.ambience) return;
    const t = this.ctx.currentTime, n = this.night, set = (p: AudioParam, v: number) => ramp ? p.setTargetAtTime(v, t, ramp) : p.setValueAtTime(v, t);
    set(this.amb!.gain, (1 - .2 * n) * (this.calm ? .65 : 1));
    set(this.rumbleLP!.frequency, 240 - 90 * n);
    set(this.texGain!.gain, .2 * (1 - .55 * n));
    set(this.nearLP!.frequency, this.nearCutoff());
    set(this.sparkle!.gain, n * (this.calm ? .6 : 1));
  }

  /** Schedule ambience events up to context time `until`. Safe to call often; it only adds what is missing. */
  schedule(until: number) {
    if (!this.ambience) return;
    const now = this.ctx.currentTime, r = this.rand, n = this.next;
    if (!this.scheduled) {
      n.bubbles = [now + .6 + r() * 2, now + 2 + r() * 4]; n.creak = now + 4 + r() * 8;
      n.whale = now + 40 + r() * 50; n.sparkle = now + 1 + r() * 2;
    }
    // After a pause (hidden tab, sound off) start again from now instead of replaying missed events.
    for (let i = 0; i < 2; i++) if (n.bubbles[i] < now) n.bubbles[i] = now + r() * 2;
    if (n.creak < now) n.creak = now + 3 + r() * 8;
    if (n.whale < now) n.whale = now + 30 + r() * 60;
    if (n.sparkle < now) n.sparkle = now + r();
    this.scheduled++;
    const slow = (1 + .9 * this.night) * (this.calm ? 1.6 : 1);
    for (let i = 0; i < 2; i++) while (n.bubbles[i] < until) {
      this.bubbleBurst(i, n.bubbles[i]);
      n.bubbles[i] += (2.2 + r() * 5.5) * slow * (i ? 1.4 : 1);
    }
    while (n.creak < until) { this.creak(n.creak); n.creak += (9 + r() * 14) * (this.calm ? 1.5 : 1); }
    while (n.whale < until) { if (!this.calm) this.whaleCall(n.whale); n.whale += 70 + r() * 90; }
    while (n.sparkle < until) { if (this.night > .5) this.sparkleNote(n.sparkle); n.sparkle += .7 + r() * 2.2; }
  }
  /** For demos and offline renders: play a far call at `when`. */
  whaleCall(when: number) {
    if (!this.whaleBus) return;
    const ctx = this.ctx, r = this.rand, base = 140 + r() * 40, dur = 3.2 + r() * 1.2;
    const gain = ctx.createGain(), osc = ctx.createOscillator(), over = ctx.createOscillator(), overGain = ctx.createGain();
    const vib = ctx.createOscillator(), vibDepth = ctx.createGain();
    osc.frequency.setValueAtTime(base, when);
    osc.frequency.linearRampToValueAtTime(base * 1.7, when + dur * .4);
    osc.frequency.exponentialRampToValueAtTime(base * .78, when + dur);
    over.frequency.setValueAtTime(base * 2.01, when);
    over.frequency.linearRampToValueAtTime(base * 3.42, when + dur * .4);
    over.frequency.exponentialRampToValueAtTime(base * 1.57, when + dur);
    vib.frequency.value = 4.3; vibDepth.gain.value = base * .012;
    vib.connect(vibDepth); vibDepth.connect(osc.frequency); vibDepth.connect(over.frequency);
    overGain.gain.value = .28;
    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(.028 * (1 - .3 * this.night), when + dur * .35);
    gain.gain.linearRampToValueAtTime(.02 * (1 - .3 * this.night), when + dur * .7);
    gain.gain.linearRampToValueAtTime(0, when + dur);
    osc.connect(gain); over.connect(overGain).connect(gain); gain.connect(this.whaleBus);
    for (const o of [osc, over, vib]) { o.start(when); o.stop(when + dur + .05); }
    osc.onended = () => { for (const node of [osc, over, vib, vibDepth, overGain, gain]) node.disconnect(); };
  }
  private bubbleBurst(stream: number, when: number) {
    const r = this.rand, count = 2 + Math.floor(r() * (this.night ? 4 : 7));
    let t = when;
    const level = (.34 + r() * .22) * (stream ? .8 : 1);
    for (let i = 0; i < count; i++) {
      this.bubble(this.streams[stream].pan, t, level * (.45 + r() * .55), .75 + r() * .6);
      t += .035 + r() * .17;
    }
  }
  private bubble(dest: AudioNode, when: number, level: number, rate: number, index = Math.floor(this.rand() * this.bubbles.length)) {
    const source = this.ctx.createBufferSource(), gain = this.ctx.createGain();
    source.buffer = this.bubbles[index % this.bubbles.length]; source.playbackRate.value = rate; gain.gain.value = level;
    source.connect(gain).connect(dest);
    source.start(when);
    source.onended = () => { source.disconnect(); gain.disconnect(); };
  }
  private creak(when: number) {
    if (!this.creakIn) return;
    if (this.creaks.length < 3) this.creaks.push(creakBuffer(this.ctx, 1.3 + this.rand() * 1.1, this.rand));
    const source = this.ctx.createBufferSource(), gain = this.ctx.createGain();
    source.buffer = this.creaks[Math.floor(this.rand() * this.creaks.length)];
    source.playbackRate.value = .85 + this.rand() * .3;
    gain.gain.value = (.22 + this.rand() * .15) * (1 - .35 * this.night);
    source.connect(gain).connect(this.creakIn);
    source.start(when);
    source.onended = () => { source.disconnect(); gain.disconnect(); };
  }
  /** Pentatonic chimes (D major pentatonic, 1.2-2.3 kHz): soft and consonant together. Made on first use. */
  private chimeBank() {
    if (!this.chimes.length) for (const f of [1174.7, 1318.5, 1480, 1760, 1979.5, 2349.3]) this.chimes.push(chimeBuffer(this.ctx, f, 1.6));
    return this.chimes;
  }
  private sparkleNote(when: number) {
    const r = this.rand, source = this.ctx.createBufferSource(), gain = this.ctx.createGain();
    const bank = this.chimeBank(); source.buffer = bank[Math.floor(r() * bank.length)];
    source.playbackRate.value = r() < .3 ? .5 : 1; // an octave down now and then keeps it soft
    gain.gain.value = .02 + r() * .025;
    source.connect(gain).connect(this.sparklePans[Math.floor(r() * 3)]);
    source.start(when);
    source.onended = () => { source.disconnect(); gain.disconnect(); };
  }

  // ---------- short sounds ----------
  /** A short-lived stereo voice; its nodes disconnect after `life` seconds. */
  private voice(pan: number, when: number, life: number, level = 1) {
    const ctx = this.ctx, gain = ctx.createGain(), panner = ctx.createStereoPanner();
    gain.gain.value = level; panner.pan.value = clamp(pan, -.9, .9);
    gain.connect(panner).connect(this.fx);
    if (typeof AudioContext !== 'undefined' && ctx instanceof AudioContext) setTimeout(() => { gain.disconnect(); panner.disconnect(); }, (when - ctx.currentTime + life) * 1000 + 300);
    return Object.assign(gain, { panner });
  }
  private tone(dest: AudioNode, o: { when: number; f0: number; f1?: number; glide?: number; attack?: number; decay: number; peak: number; type?: OscillatorType; lowpass?: number }) {
    const ctx = this.ctx, osc = ctx.createOscillator(), gain = ctx.createGain();
    const attack = o.attack ?? .006, end = o.when + attack + o.decay;
    osc.type = o.type ?? 'sine';
    osc.frequency.setValueAtTime(o.f0, o.when);
    if (o.f1) osc.frequency.exponentialRampToValueAtTime(o.f1, o.when + (o.glide ?? attack + o.decay * .6));
    gain.gain.setValueAtTime(0, o.when);
    gain.gain.linearRampToValueAtTime(o.peak, o.when + attack);
    gain.gain.exponentialRampToValueAtTime(.0001, end);
    gain.gain.linearRampToValueAtTime(0, end + .015);
    let last: AudioNode = gain;
    osc.connect(gain);
    let filter: BiquadFilterNode | undefined;
    if (o.lowpass) { filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = o.lowpass; filter.Q.value = .5; gain.connect(filter); last = filter; }
    last.connect(dest);
    osc.start(o.when); osc.stop(end + .03);
    osc.onended = () => { osc.disconnect(); gain.disconnect(); filter?.disconnect(); };
  }
  private hiss(dest: AudioNode, o: { when: number; dur: number; attack: number; peak: number; type?: BiquadFilterType; f0: number; f1?: number; q?: number }) {
    const ctx = this.ctx, source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    source.buffer = this.noise;
    filter.type = o.type ?? 'bandpass'; filter.Q.value = o.q ?? 1;
    filter.frequency.setValueAtTime(o.f0, o.when);
    if (o.f1) filter.frequency.exponentialRampToValueAtTime(o.f1, o.when + o.dur);
    gain.gain.setValueAtTime(0, o.when);
    // Filtered noise loses most of its energy in the filter; ×5 keeps `peak` comparable with tones.
    gain.gain.linearRampToValueAtTime(o.peak * 5, o.when + o.attack);
    gain.gain.exponentialRampToValueAtTime(.0001, o.when + o.dur);
    gain.gain.linearRampToValueAtTime(0, o.when + o.dur + .015);
    source.connect(filter).connect(gain).connect(dest);
    source.start(o.when, this.rand() * 3.5, o.dur + .05);
    source.onended = () => { source.disconnect(); filter.disconnect(); gain.disconnect(); };
  }
  private chime(dest: AudioNode, when: number, index: number, level: number, rate = 1) {
    const source = this.ctx.createBufferSource(), gain = this.ctx.createGain();
    const bank = this.chimeBank(); source.buffer = bank[index % bank.length]; source.playbackRate.value = rate; gain.gain.value = level;
    source.connect(gain).connect(dest); source.start(when);
    source.onended = () => { source.disconnect(); gain.disconnect(); };
  }
  /** A tiny filtered click: a few milliseconds of noise ringing a resonant band. */
  private click(dest: AudioNode, when: number, freq: number, level: number, q = 6) {
    this.hiss(dest, { when, dur: .045, attack: .0015, peak: level, f0: freq, q });
  }

  ui(name: UiSound, when = this.ctx.currentTime, options: { duration?: number } = {}) {
    const t = when + .005;
    switch (name) {
      case 'open': { // a soft rising "bloop" and a breath of water
        const v = this.voice(0, t, .5, 1.15);
        this.tone(v, { when: t, f0: 330, f1: 560, glide: .12, decay: .3, peak: .13 });
        this.tone(v, { when: t + .03, f0: 660, f1: 1120, glide: .12, decay: .22, peak: .03 });
        this.hiss(v, { when: t, dur: .3, attack: .05, peak: .05, f0: 700, f1: 1400, q: .8 });
        break;
      }
      case 'close': { // the same shape, falling and shorter
        const v = this.voice(0, t, .4, 1.15);
        this.tone(v, { when: t, f0: 520, f1: 300, glide: .12, decay: .22, peak: .11 });
        this.hiss(v, { when: t, dur: .22, attack: .02, peak: .035, f0: 1200, f1: 600, q: .8 });
        break;
      }
      case 'tab': { // a light wooden tick
        const v = this.voice(0, t, .2, 1.62);
        this.tone(v, { when: t, f0: 980, f1: 760, glide: .04, attack: .002, decay: .07, peak: .07 });
        this.tone(v, { when: t, f0: 1960, attack: .001, decay: .03, peak: .015 });
        break;
      }
      case 'hover': { // barely there
        const v = this.voice(0, t, .1, 2.24);
        this.tone(v, { when: t, f0: 1500, f1: 1350, attack: .002, decay: .045, peak: .028 });
        break;
      }
      case 'glide': { // a filtered swell of moving water across the stereo field
        const dur = clamp(options.duration ?? 1.2, .6, 2), v = this.voice(0, t, dur + .2, .3);
        v.panner.pan.setValueAtTime(-.35, t); v.panner.pan.linearRampToValueAtTime(.35, t + dur);
        this.hiss(v, { when: t, dur, attack: dur * .4, peak: .32, f0: 260, f1: 900, q: .9 });
        this.hiss(v, { when: t, dur: dur * .8, attack: dur * .35, peak: .2, type: 'lowpass', f0: 180, f1: 320, q: .5 });
        break;
      }
      case 'projects': { // three bubbles rising
        const v = this.voice(0, t, .6, .575);
        [0, .07, .15, .2].forEach((d, i) => this.bubble(v, t + d, .45 - i * .05, .9 + i * .22, i % 2 ? 2 : 3));
        break;
      }
      case 'toggle-on': case 'toggle-off': {
        const v = this.voice(0, t, .25, 1.84), up = name === 'toggle-on';
        this.tone(v, { when: t, f0: up ? 620 : 880, attack: .002, decay: .06, peak: .07 });
        this.tone(v, { when: t + .055, f0: up ? 880 : 620, attack: .002, decay: .09, peak: .06 });
        break;
      }
    }
  }

  /** A short sound matched to an animal (project key or 'submarine') and its selection reaction. */
  animal(key: string, pan = 0, when = this.ctx.currentTime) {
    const t = when + .01, v = this.voice(pan, t, 2.2, ANIMAL_LEVEL[key] ?? 1), r = this.rand;
    const swish = (f0: number, f1: number, dur: number, peak: number, at = t) => this.hiss(v, { when: at, dur, attack: dur * .3, peak, f0, f1, q: 1.2 });
    const puff = (at: number, n: number, rate: number, level = .4) => { for (let i = 0; i < n; i++) this.bubble(v, at + i * (.03 + r() * .05), level * (.6 + r() * .4), rate * (.85 + r() * .4)); };
    switch (key) {
      case 'futwar': // whale shark: a deep soft whoomp
        this.tone(v, { when: t, f0: 82, f1: 44, glide: .35, attack: .04, decay: .55, peak: .5 });
        this.hiss(v, { when: t, dur: .5, attack: .06, peak: .35, type: 'lowpass', f0: 260, f1: 120, q: .7 });
        puff(t + .25, 3, .6, .25);
        break;
      case 'game': // hammerhead: a strong side-to-side tail sweep
        swish(300, 1100, .32, .38); swish(900, 350, .3, .26, t + .2);
        this.tone(v, { when: t, f0: 95, f1: 70, attack: .02, decay: .25, peak: .22 });
        break;
      case 'ds310project2': // sailfish: a fast, high swish
        swish(700, 2200, .22, .32); swish(1800, 700, .2, .2, t + .12);
        break;
      case 'shotmake': // bluefin tuna: two quick power strokes
        swish(500, 1600, .18, .3); swish(500, 1600, .18, .26, t + .16);
        break;
      case 'allstar': // mahi-mahi: a bright single swish
        swish(600, 1900, .26, .3);
        break;
      case 'spotify': // sea turtle: a bubble puff from a slow flipper stroke
        this.hiss(v, { when: t, dur: .35, attack: .08, peak: .16, f0: 400, f1: 250, q: .8 });
        puff(t + .05, 6, .8);
        break;
      case 'rag': // manatee: two soft chirps
        this.tone(v, { when: t, f0: 820, f1: 1050, glide: .1, attack: .02, decay: .14, peak: .07 });
        this.tone(v, { when: t + .2, f0: 900, f1: 1180, glide: .1, attack: .02, decay: .16, peak: .06 });
        this.tone(v, { when: t, f0: 120, attack: .08, decay: .45, peak: .12 });
        break;
      case 'gas': // manta ray: a slow wing-beat swell
        this.hiss(v, { when: t, dur: .9, attack: .4, peak: .26, f0: 220, f1: 600, q: .7 });
        this.tone(v, { when: t, f0: 70, f1: 90, attack: .3, decay: .6, peak: .18 });
        break;
      case 'kaggle': // jellyfish: a soft shimmer
        [0, .06, .13, .21].forEach((d, i) => this.chime(v, t + d, [1, 3, 4, 5][i], .09 - i * .01));
        this.hiss(v, { when: t, dur: .8, attack: .3, peak: .05, f0: 2400, f1: 1600, q: 2 });
        break;
      case 'lineup': // ocean sunfish: a lazy low bloop
        this.tone(v, { when: t, f0: 190, f1: 130, glide: .25, attack: .03, decay: .4, peak: .3 });
        puff(t + .18, 2, .55, .3);
        break;
      case 'purchase': // squid: two short jets
        this.hiss(v, { when: t, dur: .14, attack: .01, peak: .3, f0: 700, f1: 380, q: 1.4 });
        this.hiss(v, { when: t + .16, dur: .2, attack: .01, peak: .26, f0: 650, f1: 300, q: 1.4 });
        break;
      case 'letterboxd': // octopus: an ink puff
        this.hiss(v, { when: t, dur: .55, attack: .04, peak: .42, type: 'lowpass', f0: 900, f1: 200, q: .9 });
        this.tone(v, { when: t, f0: 110, f1: 65, attack: .015, decay: .3, peak: .22 });
        break;
      case 'skillissue': // lionfish: a fan of fine fin flutters
        for (let i = 0; i < 5; i++) this.click(v, t + i * .045, 1900 + i * 120, .14 - i * .015, 5);
        break;
      case 'moneyball': // butterflyfish: a light double flutter
        this.tone(v, { when: t, f0: 1100, f1: 1300, attack: .003, decay: .06, peak: .06 });
        this.tone(v, { when: t + .08, f0: 1250, f1: 1500, attack: .003, decay: .07, peak: .05 });
        puff(t + .05, 2, 1.3, .2);
        break;
      case 'archetypes': // cowfish: a hollow, boxy knock
        this.tone(v, { when: t, f0: 300, f1: 260, attack: .002, decay: .14, peak: .25, type: 'triangle', lowpass: 1400 });
        this.tone(v, { when: t + .11, f0: 330, f1: 280, attack: .002, decay: .12, peak: .18, type: 'triangle', lowpass: 1400 });
        break;
      case 'singapore': // Napoleon wrasse: a big-lipped gulp
        this.tone(v, { when: t, f0: 240, f1: 120, glide: .16, attack: .01, decay: .26, peak: .32 });
        puff(t + .15, 3, .75, .3);
        break;
      case 'nbawins': // triggerfish: a teeth "crunch" click pair
        this.click(v, t, 1200, .28, 4); this.click(v, t + .07, 950, .24, 4);
        this.tone(v, { when: t, f0: 160, f1: 120, attack: .003, decay: .1, peak: .15 });
        break;
      case 'macropad': // clownfish: a playful little pop-chirp
        this.tone(v, { when: t, f0: 680, f1: 1020, glide: .06, attack: .004, decay: .1, peak: .12 });
        this.tone(v, { when: t + .11, f0: 760, f1: 1150, glide: .06, attack: .004, decay: .12, peak: .1 });
        break;
      case 'engineering': // sardine school: a quick many-fish swish
        for (let i = 0; i < 4; i++) swish(1800 - i * 200, 700, .2, .14, t + i * .035);
        break;
      case 'aisafety': // pufferfish: an inflate "bloop" and a small pop
        this.tone(v, { when: t, f0: 140, f1: 430, glide: .32, attack: .05, decay: .32, peak: .26 });
        this.hiss(v, { when: t, dur: .34, attack: .2, peak: .1, f0: 300, f1: 900, q: 2 });
        this.tone(v, { when: t + .34, f0: 620, f1: 900, glide: .03, attack: .002, decay: .06, peak: .1 });
        break;
      case 'kotc': // king crab: claw clicks
        [0, .09, .15].forEach((d, i) => this.click(v, t + d, 2300 - i * 250, .34, 7));
        this.tone(v, { when: t + .15, f0: 520, attack: .001, decay: .05, peak: .05 });
        break;
      case 'goldgamer': // golden seahorse: a delicate chime-like click
        this.click(v, t, 2600, .16, 9);
        this.chime(v, t + .02, 3, .12); this.chime(v, t + .1, 5, .08);
        break;
      case 'submarine': { // a sonar ping (with echoes) over a soft propeller hum
        const ping = this.ctx.createGain(); ping.gain.value = 1; ping.connect(v); ping.connect(this.echoIn);
        this.tone(ping, { when: t, f0: 1320, attack: .004, decay: 1.1, peak: .13 });
        this.tone(ping, { when: t, f0: 2640, attack: .002, decay: .3, peak: .015 });
        const hum = this.ctx.createOscillator(), humGain = this.ctx.createGain(), humLP = this.ctx.createBiquadFilter();
        const blade = this.ctx.createOscillator(), bladeDepth = this.ctx.createGain(), bladeAM = this.ctx.createGain();
        hum.type = 'sawtooth'; hum.frequency.value = 52; humLP.type = 'lowpass'; humLP.frequency.value = 220; humLP.Q.value = .6;
        // Blade rate: amplitude modulation in series with the envelope, so the hum fades fully to silence.
        blade.frequency.value = 7; bladeDepth.gain.value = .3; bladeAM.gain.value = .7;
        humGain.gain.setValueAtTime(0, t); humGain.gain.linearRampToValueAtTime(.1, t + .5);
        humGain.gain.setValueAtTime(.1, t + 1.3); humGain.gain.linearRampToValueAtTime(0, t + 2);
        blade.connect(bladeDepth).connect(bladeAM.gain);
        hum.connect(humLP).connect(bladeAM).connect(humGain).connect(v);
        for (const o of [hum, blade]) { o.start(t); o.stop(t + 2.05); }
        hum.onended = () => { for (const node of [hum, blade, bladeDepth, bladeAM, humLP, humGain]) node.disconnect(); setTimeout(() => ping.disconnect(), 2500); };
        break;
      }
      default: puff(t, 4, 1); // any future animal: a small bubble puff
    }
  }

  stop() { for (const node of this.loops) { try { node.stop(); } catch { /* already stopped */ } } this.loops = []; }
}
