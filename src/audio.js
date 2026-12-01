// Procedural Web Audio engine: proximity campfire crackle + retro 8-bit SFX
window.GameAudio = (function () {
  let ctx = null;
  let enabled = true;
  let initialized = false;

  // Campfire audio nodes
  let fireMasterGain = null;
  let fireRumbleGain = null;
  let crackleTimer = null;
  let currentFireProx = 0;

  function ensureContext() {
    if (!enabled) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (!initialized && ctx) {
      initialized = true;
      setupFireLoop();
    }
    return ctx;
  }

  function setupFireLoop() {
    if (!ctx) return;

    // Create 2-second looping brown-ish noise buffer for warm hearth rumble
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * 2;
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.04 * white) / 1.04;
      lastOut = data[i];
      data[i] *= 2.8;
    }

    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = buffer;
    noiseSrc.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;

    fireRumbleGain = ctx.createGain();
    fireRumbleGain.gain.value = 0;

    fireMasterGain = ctx.createGain();
    fireMasterGain.gain.value = 1;

    noiseSrc.connect(filter);
    filter.connect(fireRumbleGain);
    fireRumbleGain.connect(fireMasterGain);
    fireMasterGain.connect(ctx.destination);
    noiseSrc.start();

    // Stochastic fire crackle pops scaled by proximity
    crackleTimer = window.setInterval(() => {
      if (!enabled || !ctx || ctx.state !== 'running') return;
      if (currentFireProx < 0.06) return;

      // More frequent & louder pops when closer
      if (Math.random() < 0.25 + currentFireProx * 0.65) {
        triggerCracklePop(currentFireProx);
      }
    }, 85);
  }

  function triggerCracklePop(prox) {
    if (!ctx || !fireMasterGain) return;
    const now = ctx.currentTime;
    const dur = 0.015 + Math.random() * 0.03;

    const bufSize = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      const env = Math.pow(1 - i / bufSize, 2.2);
      ch[i] = (Math.random() * 2 - 1) * env;
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1400 + Math.random() * 2800;
    bp.Q.value = 2.5 + Math.random() * 3;

    const g = ctx.createGain();
    g.gain.value = (0.03 + Math.random() * 0.08) * prox;

    src.connect(bp);
    bp.connect(g);
    g.connect(fireMasterGain);
    src.start(now);
  }

  function updateFireProximity(prox) {
    currentFireProx = Math.max(0, Math.min(1, prox));
    if (!ctx || !fireRumbleGain) return;
    const target = enabled ? currentFireProx * 0.14 : 0;
    fireRumbleGain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
  }

  function playTone(freq, dur, type = 'square', gainVal = 0.06, slideTo = null) {
    const c = ensureContext();
    if (!c || !enabled) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
    }
    g.gain.setValueAtTime(gainVal, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(now);
    osc.stop(now + dur + 0.01);
  }

  function step() {
    playTone(120 + Math.random() * 30, 0.035, 'triangle', 0.025, 80);
  }

  function blip() {
    playTone(520, 0.055, 'square', 0.04, 660);
  }

  function hit(pitchMul = 1) {
    playTone(190 * pitchMul, 0.09, 'sawtooth', 0.07, 70 * pitchMul);
  }

  function block(pitchMul = 1) {
    playTone(340 * pitchMul, 0.07, 'triangle', 0.06, 480 * pitchMul);
  }

  function doom(pitchMul = 1) {
    playTone(260 * pitchMul, 0.11, 'sine', 0.05, 190 * pitchMul);
  }

  function heal(pitchMul = 1) {
    playTone(440 * pitchMul, 0.08, 'sine', 0.05, 660 * pitchMul);
  }

  function coin() {
    playTone(987, 0.06, 'square', 0.045);
    setTimeout(() => playTone(1318, 0.12, 'square', 0.05), 55);
  }

  function special(pitchMul = 1) {
    playTone(330 * pitchMul, 0.08, 'square', 0.06, 660 * pitchMul);
    setTimeout(() => playTone(520 * pitchMul, 0.12, 'sawtooth', 0.06, 180), 65);
  }

  function victory() {
    playTone(440, 0.1, 'square', 0.05);
    setTimeout(() => playTone(554, 0.1, 'square', 0.05), 90);
    setTimeout(() => playTone(659, 0.18, 'square', 0.06), 180);
  }

  function draw() {
    playTone(300, 0.12, 'triangle', 0.05, 220);
    setTimeout(() => playTone(220, 0.18, 'triangle', 0.05, 180), 120);
  }

  function insult() {
    // Silly dramatic grumble when you reject the Researcher
    playTone(240, 0.09, 'sawtooth', 0.06, 150);
    setTimeout(() => playTone(210, 0.09, 'sawtooth', 0.06, 130), 100);
    setTimeout(() => playTone(180, 0.16, 'sawtooth', 0.07, 95), 200);
  }

  function voiceBlip(seedChar = 'a') {
    const code = typeof seedChar === 'string' && seedChar.length > 0 ? seedChar.charCodeAt(0) : 97;
    const pitchSteps = [295, 320, 355, 390, 430, 470, 515, 550];
    const base = pitchSteps[code % pitchSteps.length];
    const jitter = 0.94 + Math.random() * 0.14;
    const freq = Math.round(base * jitter);
    const inflection = (code % 3 === 0 ? 1.18 : (code % 2 === 0 ? 0.88 : 1.04));
    const wave = code % 4 === 0 ? 'square' : 'triangle';
    const vol = wave === 'square' ? 0.028 : 0.048;
    playTone(freq, 0.052, wave, vol, Math.max(180, Math.round(freq * inflection)));
  }

  function hurt() {
    playTone(170, 0.12, 'sawtooth', 0.07, 95);
    setTimeout(() => playTone(125, 0.14, 'sawtooth', 0.06, 75), 65);
  }

  function toggle() {
    enabled = !enabled;
    if (enabled) {
      ensureContext();
    } else if (ctx && fireRumbleGain) {
      fireRumbleGain.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
    }
    return enabled;
  }

  function isEnabled() {
    return enabled;
  }

  return {
    unlock: ensureContext,
    updateFireProximity,
    step,
    blip,
    hit,
    block,
    doom,
    heal,
    coin,
    special,
    victory,
    draw,
    hurt,
    insult,
    voiceBlip,
    toggle,
    isEnabled,
  };
})();
