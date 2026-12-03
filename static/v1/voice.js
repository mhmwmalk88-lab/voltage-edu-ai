/* VOLTAGE EDU AI 1.0 — Gemini TTS only, automatic retry, no device fallback */
(() => {
const st = {
  ctx: null, an: null, buf: null, src: null,
  token: 0, pulse: 0, shape: .55, last: 0,
  cache: new Map(), playing: false, paused: false,
  abort: null, retryTimer: null, retryResolve: null
};

const ctx = () => {
  if (!st.ctx) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) throw new Error("AudioContext unavailable");
    st.ctx = new C();
    st.an = st.ctx.createAnalyser();
    st.an.fftSize = 1024;
    st.an.smoothingTimeConstant = .5;
    st.an.connect(st.ctx.destination);
    st.buf = new Uint8Array(st.an.fftSize);
    st.fbuf = new Uint8Array(st.an.frequencyBinCount);
  }
  if (st.ctx.state === "suspended") st.ctx.resume();
  return st.ctx;
};

const split = text => {
  const clean = String(text || "").replace(/[*_`#>]+/g, " ").replace(/\s+/g, " ").trim();
  const parts = clean.match(/[^.!؟?\n،;:]+[.!؟?،;:]?/g) || [clean];
  const out = [];
  let cur = "";
  for (const p of parts) {
    if ((cur + p).length > 170 && cur) {
      out.push(cur.trim());
      cur = p;
    } else cur += p;
  }
  if (cur.trim()) out.push(cur.trim());
  return out.filter(Boolean);
};

const waitRetry = (ms, my) => new Promise(resolve => {
  if (st.token !== my) return resolve(false);
  st.retryResolve = resolve;
  st.retryTimer = setTimeout(() => {
    st.retryTimer = null;
    st.retryResolve = null;
    resolve(st.token === my);
  }, ms);
});

async function fetchWav(text, t, my) {
  const key = `${t.gv}|${t.gs}|${V.lang}|${text}`;
  if (st.cache.has(key)) return st.cache.get(key);

  let attempt = 0;

  while (st.token === my) {
    let controller;

    try {
      controller = new AbortController();
      st.abort = controller;

      const timeout = setTimeout(() => controller.abort(), 30000);

      try {
        const r = await fetch("/api/tts", {
          method: "POST",
          headers: {"Content-Type": "application/json"},
          body: JSON.stringify({
            text,
            voice: t.gv,
            style: t.gs,
            lang: V.lang === "en" ? "en" : "ar",
            ui_lang: V.lang
          }),
          signal: controller.signal
        });

        if (!r.ok) throw new Error("Gemini TTS HTTP " + r.status);

        const ab = await r.arrayBuffer();
        const audio = await ctx().decodeAudioData(ab);

        clearTimeout(timeout);
        if (st.token !== my) return null;

        st.abort = null;
        st.cache.set(key, audio);
        if (st.cache.size > 40) {
          st.cache.delete(st.cache.keys().next().value);
        }
        return audio;

      } finally {
        clearTimeout(timeout);
      }

    } catch (e) {
      if (st.token !== my) return null;

      st.abort = null;
      attempt++;

      const delay = Math.min(30000, 1500 * Math.pow(2, Math.min(attempt - 1, 5)));

      console.warn(
        `[VOLTAGE TTS] Gemini attempt ${attempt} failed. Retrying in ${Math.round(delay / 1000)}s.`,
        e
      );

      if (!await waitRetry(delay, my)) return null;
    }
  }

  return null;
}

function playBuffer(buf, my) {
  return new Promise(resolve => {
    if (st.token !== my || !buf) return resolve();

    try {
      const s = ctx().createBufferSource();
      s.buffer = buf;
      s.connect(st.an);
      st.src = s;
      st.playing = true;

      let finished = false;
      const done = () => {
        if (finished) return;
        finished = true;
        st.playing = false;
        if (st.src === s) st.src = null;
        resolve();
      };

      s.onended = done;
      s.onerror = done;
      s.start();
    } catch (e) {
      st.playing = false;
      console.error("[VOLTAGE TTS] Audio playback error:", e);
      resolve();
    }
  });
}

V.voice = {
  unlock() {
    try { ctx(); } catch (e) {
      console.warn("[VOLTAGE TTS] Audio context is not ready:", e);
    }
  },

  async speak(text, t, hooks = {}) {
    const my = ++st.token;
    t = t || {};

    const chunks = split(text);
    if (!chunks.length) return;

    for (let i = 0; i < chunks.length; i++) {
      if (st.token !== my) return;

      if (hooks.onChunk) hooks.onChunk(chunks[i]);

      // Gemini only. Keep retrying until audio is successfully generated.
      const buf = await fetchWav(chunks[i], t, my);

      if (st.token !== my || !buf) return;

      await playBuffer(buf, my);
    }
  },

  stop() {
    st.token++;

    if (st.abort) {
      try { st.abort.abort(); } catch (e) {}
      st.abort = null;
    }

    if (st.retryTimer) {
      clearTimeout(st.retryTimer);
      st.retryTimer = null;
    }

    if (st.retryResolve) {
      const resolve = st.retryResolve;
      st.retryResolve = null;
      resolve(false);
    }

    try { if (st.src) st.src.stop(); } catch (e) {}
    st.src = null;
    st.playing = false;
  },

  pause(on) {
    st.paused = on;
    try {
      if (st.ctx) on ? st.ctx.suspend() : st.ctx.resume();
    } catch (e) {}
  },

  level() {
    const now = performance.now();
    const dt = Math.min(.1, (now - st.last) / 1000 || .016);
    st.last = now;
    st.pulse = Math.max(0, st.pulse - dt * 3.4);

    let lvl = 0;

    if (st.playing && st.an) {
      st.an.getByteTimeDomainData(st.buf);
      let s = 0;

      for (let i = 0; i < st.buf.length; i++) {
        const v = (st.buf[i] - 128) / 128;
        s += v * v;
      }

      lvl = Math.min(1, Math.sqrt(s / st.buf.length) * 4.2);

      st.an.getByteFrequencyData(st.fbuf);
      let lo = 0, hi = 0;
      const nb = st.fbuf.length;

      for (let i = 3; i < nb * .1; i++) lo += st.fbuf[i];
      for (let i = Math.floor(nb * .1); i < nb * .3; i++) hi += st.fbuf[i];

      st.shape += ((hi / (hi + lo + 1)) * 1.6 - st.shape) * .35;
    } else {
      lvl = st.pulse * (.45 + .55 * st.shape);
    }

    return lvl;
  },

  shape() {
    return Math.max(0, Math.min(1, st.shape));
  },

  isPlaying() {
    return st.playing;
  },

  reset() {
    st.cache.clear();
  }
};
})();
