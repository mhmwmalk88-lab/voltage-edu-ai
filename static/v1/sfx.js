/* VOLTAGE EDU AI 1.0 — classroom sound effects (WebAudio synth, no files) */
(() => {
let AC = null;
const ac = () => { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (AC && AC.state === "suspended") AC.resume(); return AC; };
function noise(dur, f0, f1, gain = .25, q = 1.2, type = "bandpass") { const c = ac(); if (!c) return; const n = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n); const s = c.createBufferSource(); s.buffer = buf; const f = c.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, c.currentTime); f.frequency.linearRampToValueAtTime(f1, c.currentTime + dur); const g = c.createGain(); g.gain.value = gain; s.connect(f); f.connect(g); g.connect(c.destination); s.start(); }
function tone(freq, dur, gain = .12, type = "sine", f1) { const c = ac(); if (!c) return; const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(freq, c.currentTime); if (f1) o.frequency.linearRampToValueAtTime(f1, c.currentTime + dur); g.gain.setValueAtTime(gain, c.currentTime); g.gain.exponentialRampToValueAtTime(.0001, c.currentTime + dur); o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + dur); }
window.SFX = {
  unlock: () => ac(), step: () => tone(70 + Math.random() * 20, .09, .2, "triangle"),
  sip: () => { noise(.55, 500, 1800, .3, 3); setTimeout(() => noise(.25, 900, 400, .22, 2), 520); },
  cough: () => { noise(.12, 700, 300, .5, .8); setTimeout(() => noise(.14, 650, 280, .45, .8), 190); setTimeout(() => tone(140, .2, .1, "sawtooth", 110), 80); },
  ahem: () => { tone(120, .35, .12, "sawtooth", 170); noise(.25, 500, 900, .15, 1); },
  marker: () => tone(1800 + Math.random() * 400, .05, .03, "square"), place: () => { tone(220, .08, .2, "triangle"); noise(.05, 1200, 800, .2); },
  door: () => tone(150, .5, .1, "sawtooth", 90), laugh: () => { for (let i = 0; i < 4; i++) setTimeout(() => tone(240 + i * 20, .1, .08, "square", 200), i * 120); },
  ding: () => { tone(880, .25, .15); setTimeout(() => tone(1320, .3, .13), 110); }, oops: () => tone(300, .25, .12, "sawtooth", 180)
};
})();
