// Quiet interface sounds made in the browser: a tap, a page turn, a water drop, and a river for the home page.
// There is no music and no instrument. People can switch everything off, and the choice is remembered.
const Sound = (() => {
  let ctx, river;
  let on = true;
  try { on = localStorage.getItem('dm-sound') !== 'off'; } catch {}
  const start = () => { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); return ctx; };
  const noise = (secs, brown) => { const b = ctx.createBuffer(1, ctx.sampleRate * secs, ctx.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; l = brown ? (l + .02 * w) / 1.02 : w; d[i] = brown ? l * 3.5 : w; } return b; };
  const env = (g, a, peak, len) => { const t = ctx.currentTime; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + len); };
  function hiss(freq, peak, attack, len, to) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise(len); f.type = 'bandpass'; f.Q.value = 1.1; f.frequency.value = freq; if (to) f.frequency.linearRampToValueAtTime(to, ctx.currentTime + len);
    env(g, attack, peak, len); s.connect(f).connect(g).connect(ctx.destination); s.start();
  }
  function drop(from, to, delay, peak) {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + delay;
    o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + .09);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + .16);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + .2);
  }
  const kinds = {tap: () => hiss(1900, .09, .003, .05), page: () => hiss(700, .07, .09, .28, 2100), drop: () => { drop(420, 1050, 0, .12); drop(560, 1400, .1, .07); }};
  const stopRiver = () => { if (river) { river.g.gain.linearRampToValueAtTime(0, ctx.currentTime + .6); river.s.stop(ctx.currentTime + .7); river = null; } };
  return {
    get on() { return on; }, get river() { return !!river; },
    play(k) { if (!on) return; try { start(); kinds[k](); } catch {} },
    toggle() { on = !on; if (!on) stopRiver(); try { localStorage.setItem('dm-sound', on ? 'on' : 'off'); } catch {} this.play('tap'); },
    toggleRiver() {
      if (river) return stopRiver();
      on = true;
      try {
        start(); const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
        s.buffer = noise(6, 1); s.loop = true; f.type = 'lowpass'; f.frequency.value = 620; lfo.frequency.value = .16; lg.gain.value = 260;
        lfo.connect(lg).connect(f.frequency); g.gain.setValueAtTime(0, ctx.currentTime); g.gain.linearRampToValueAtTime(.22, ctx.currentTime + 1.5);
        s.connect(f).connect(g).connect(ctx.destination); s.start(); lfo.start(); river = {s, g};
      } catch {}
    },
    quiet: stopRiver
  };
})();
