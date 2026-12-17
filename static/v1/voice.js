/* VOLTAGE EDU AI v2 — GEMINI TTS ONLY (Prefetch Priority + 502 Auto-Retry + Exact Language Sync) */
(() => {
const st = {
  ctx: null, an: null, buf: null,
  token: 0, playing: false, paused: false,
  rate: 1.0,
  pulse: 0, shape: 0, last: performance.now(),
  cache: new Map(),
  inflight: new Map(),
  aborts: new Set()
};
let _curAudio = null;

const getLang = () => (V.lang === "en" ? "en" : "ar");
const getLocale = () => (getLang() === "en" ? "en-US" : "ar-EG");

const getStyle = (t = {}) => {
  if (getLang() === "en") {
    return t.gs_en || "Speak clearly, warmly, and naturally in English like an encouraging school teacher";
  }
  return t.gs || "Say in a warm, friendly Egyptian Arabic colloquial accent like an excellent school teacher";
};

const ctx = () => {
  if (!st.ctx) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (C) {
      st.ctx = new C();
      st.an = st.ctx.createAnalyser();
      st.an.fftSize = 1024;
      st.an.connect(st.ctx.destination);
      st.buf = new Uint8Array(st.an.fftSize);
    }
  }
  if (st.ctx && st.ctx.state === "suspended" && !st.paused) {
    st.ctx.resume().catch(() => {});
  }
  return st.ctx;
};

/* Clean natural chunk splitter (short punchy sentences -> fastest Gemini response & 0ms gap!) */
const split = txt => {
  const s = String(txt || "")
    .replace(/[*_`#>]+/g, " ")
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!s) return [];
  const raw = s.split(/(?<=[.!?؟،؛\n])\s+/).filter(Boolean);
  const out = [];
  let cur = "";
  for (const part of raw) {
    if (!cur) cur = part;
    else if ((cur + " " + part).length <= 135) cur += " " + part;
    else { out.push(cur.trim()); cur = part; }
  }
  if (cur.trim()) out.push(cur.trim());
  return out.length ? out : [s.slice(0, 180)];
};

const sleep = ms => new Promise(r => setTimeout(r, ms));

/* Fetch one Gemini TTS WAV chunk with cache + inflight dedup + automatic 502 retry! */
async function fetchGeminiWithRetry(text, t = {}, maxRetries = 4, myToken = null) {
  const clean = String(text || "").trim();
  if (!clean) return null;
  const voice = (t && t.gv) || "Kore";
  const lang = getLang();
  const style = getStyle(t);
  const key = `gem2|${voice}|${lang}|${clean}`;

  const cached = st.cache.get(key);
  if (cached) return cached;
  if (st.inflight.has(key)) return st.inflight.get(key);

  const p = (async () => {
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      if (myToken !== null && st.token !== myToken) return null;
      const controller = new AbortController();
      st.aborts.add(controller);
      const tid = setTimeout(() => controller.abort(), 20000);
      try {
        const res = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: clean, voice, style, lang }),
          signal: controller.signal
        });
        clearTimeout(tid);
        st.aborts.delete(controller);

        if (res.ok) {
          const blob = await res.blob();
          if (blob && blob.size > 256) {
            const url = URL.createObjectURL(blob);
            st.cache.set(key, url);
            return url;
          }
        }
        // Retry automatically on 502/503/429/500 before starting the sentence!
        if ([429, 500, 502, 503, 504].includes(res.status) && attempt < maxRetries) {
          const waitMs = 700 * (attempt + 1);
          console.warn(`[GEMINI TTS] HTTP ${res.status} — retrying (${attempt + 1}/${maxRetries}) in ${waitMs}ms`);
          await sleep(waitMs);
          continue;
        }
        return null;
      } catch (err) {
        clearTimeout(tid);
        st.aborts.delete(controller);
        if (attempt < maxRetries && (myToken === null || st.token === myToken)) {
          await sleep(750 * (attempt + 1));
          continue;
        }
        return null;
      }
    }
    return null;
  })().finally(() => st.inflight.delete(key));

  st.inflight.set(key, p);
  return p;
}

/* Play one already-loaded Gemini WAV blob URL with exact word-by-word sync */
async function playAudioUrl(url, text, my, hooks = {}) {
  if (!url || st.token !== my) return false;
  try { if (_curAudio) { _curAudio.pause(); _curAudio.src = ""; _curAudio = null; } } catch (e) {}

  const audio = new Audio(url);
  audio.preload = "auto";
  audio.volume = 1.0;
  audio.playbackRate = Math.max(0.8, Math.min(1.4, st.rate || 1.0));
  _curAudio = audio;
  st.playing = true;
  st.pulse = 0.9;

  const words = String(text || "").trim().split(/\s+/).filter(Boolean);
  let wordTimer = null;
  let startedHooks = false;

  const kickSync = durMs => {
    if (startedHooks) return;
    startedHooks = true;
    if (hooks.onAudioStart) hooks.onAudioStart(text);
    if (hooks.onWord && words.length) {
      const perWord = Math.max(165, Math.floor(durMs / words.length));
      let wi = 0;
      const tick = () => {
        if (st.token !== my || wi >= words.length) return;
        if (!st.paused) {
          hooks.onWord(words[wi], wi, words.length);
          st.pulse = 0.85 + Math.random() * 0.15;
          wi++;
        }
        wordTimer = setTimeout(tick, perWord);
      };
      tick();
    }
  };

  const ok = await new Promise(resolve => {
    let settled = false;
    const fin = v => { if (!settled) { settled = true; resolve(v); } };
    audio.onloadedmetadata = () => {
      const dMs = (isFinite(audio.duration) && audio.duration > 0) ? (audio.duration * 1000) / (audio.playbackRate || 1) : words.length * 360;
      if (!audio.paused) kickSync(dMs);
    };
    audio.onplaying = () => {
      st.playing = true;
      const dMs = (isFinite(audio.duration) && audio.duration > 0) ? (audio.duration * 1000) / (audio.playbackRate || 1) : words.length * 360;
      kickSync(dMs);
    };
    audio.onended = () => fin(true);
    audio.onerror = () => fin(false);
    const pr = audio.play();
    if (pr && pr.catch) pr.catch(() => fin(false));
  });

  if (wordTimer) clearTimeout(wordTimer);
  if (_curAudio === audio) _curAudio = null;
  st.playing = false;
  return ok;
}

V.voice = {
  unlock() { try { ctx(); } catch (e) {} },
  setRate(r) { st.rate = Math.max(0.75, Math.min(1.5, Number(r) || 1.0)); },
  getRate() { return st.rate; },
  setMode() { /* Gemini TTS ONLY in v2 */ },
  getMode() { return "gemini"; },
  getLocale,

  /* Priority lookahead prefetch for upcoming slides/sentences */
  prefetch(text, t = {}) {
    const chunks = split(text);
    chunks.slice(0, 4).forEach(ch => { fetchGeminiWithRetry(ch, t, 3, null); });
  },

  /* Pre-download ALL audio chunks for the entire lesson BEFORE speaking starts! */
  async prepareAll(texts, t = {}, onProgress) {
    const allChunks = [];
    for (const txt of (texts || [])) {
      const cs = split(txt);
      for (const ch of cs) allChunks.push(ch);
    }
    if (!allChunks.length) return { ok: 0, fail: 0, total: 0 };
    let ok = 0, fail = 0, streakFail = 0;
    onProgress && onProgress(0, allChunks.length, 0, 0);
    for (let i = 0; i < allChunks.length; i++) {
      let url = null;
      try { url = await fetchGeminiWithRetry(allChunks[i], t, 2, null); } catch (e) {}
      if (url) { ok++; streakFail = 0; }
      else { fail++; streakFail++; }
      onProgress && onProgress(ok + fail, allChunks.length, ok, fail);
      // Circuit breaker: stop flooding the API if 2 consecutive chunks fail
      if (streakFail >= 2) {
        fail = allChunks.length - ok;
        onProgress && onProgress(ok + fail, allChunks.length, ok, fail);
        break;
      }
    }
    return { ok, fail, total: allChunks.length };
  },

  async speak(text, t = {}, hooks = {}) {
    const my = ++st.token;
    const chunks = split(text);
    if (!chunks.length) return;

    // Immediately fire priority prefetch for the first 3 chunks in parallel!
    chunks.slice(0, 3).forEach(ch => { fetchGeminiWithRetry(ch, t, 4, my); });

    for (let i = 0; i < chunks.length; i++) {
      if (st.token !== my) return;
      const chunk = chunks[i];

      // Prefetch upcoming 3 chunks WHILE current chunk plays -> zero dead gaps!
      for (let k = 1; k <= 3; k++) {
        if (i + k < chunks.length) fetchGeminiWithRetry(chunks[i + k], t, 4, my);
      }

      // STRICT WAIT: chunk MUST finish downloading (with 502 auto-retry) BEFORE writing starts!
      const url = await fetchGeminiWithRetry(chunk, t, 4, my);
      if (st.token !== my) return;

      if (hooks.onChunk) hooks.onChunk(chunk, i, chunks.length);

      let played = false;
      if (url) {
        played = await playAudioUrl(url, chunk, my, hooks);
      }

      // If all retries failed, pace smoothly (never flash subtitles in 0.1s!)
      if (!played && st.token === my) {
        if (hooks.onAudioStart) hooks.onAudioStart(chunk);
        const words = chunk.split(/\s+/).filter(Boolean);
        const step = 360;
        for (let wi = 0; wi < words.length && st.token === my; wi++) {
          if (hooks.onWord) hooks.onWord(words[wi], wi, words.length);
          await sleep(step);
        }
      }
    }
  },

  stop() {
    st.token++;
    st.aborts.forEach(c => { try { c.abort(); } catch (e) {} });
    st.aborts.clear();
    try { if (_curAudio) { _curAudio.pause(); _curAudio.src = ""; _curAudio = null; } } catch (e) {}
    st.playing = false;
  },

  pause(on) {
    st.paused = on;
    try {
      if (_curAudio) on ? _curAudio.pause() : _curAudio.play().catch(() => {});
      if (st.ctx) on ? st.ctx.suspend() : st.ctx.resume();
    } catch (e) {}
  },

  level() {
    const now = performance.now();
    const dt = Math.min(0.1, (now - st.last) / 1000 || 0.016);
    st.last = now;
    st.pulse = Math.max(0, st.pulse - dt * 2.5);
    return st.playing ? Math.max(0.4, st.pulse) : st.pulse * 0.35;
  },
  shape() { return Math.max(0, Math.min(1, st.shape)); },
  isPlaying() { return st.playing; },
  reset() { st.cache.clear(); st.inflight.clear(); }
};
})();
