<<<<<<< HEAD
/* VOLTAGE EDU AI — ULTRA-FAST ELEVENLABS FLASH v2.5 TTS (+ Gemini TTS Fallback, NO Edge, NO Device Voice) */
=======
/* VOLTAGE EDU AI v2 — GEMINI TTS ONLY (Prefetch Priority + 502 Auto-Retry + Exact Language Sync) */
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
(() => {
const st = {
  ctx: null, an: null, buf: null,
  token: 0, playing: false, paused: false,
  rate: 1.0,
  pulse: 0, shape: 0, last: performance.now(),
  cache: new Map(),
  inflight: new Map(),
<<<<<<< HEAD
  aborts: new Set(),
  lastEngine: "elevenlabs"
=======
  aborts: new Set()
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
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

<<<<<<< HEAD
/* Clean natural chunk splitter (short punchy sentences -> instant ElevenLabs Flash response!) */
=======
/* Clean natural chunk splitter (short punchy sentences -> fastest Gemini response & 0ms gap!) */
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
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
<<<<<<< HEAD
    else if ((cur + " " + part).length <= 130) cur += " " + part;
=======
    else if ((cur + " " + part).length <= 135) cur += " " + part;
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
    else { out.push(cur.trim()); cur = part; }
  }
  if (cur.trim()) out.push(cur.trim());
  return out.length ? out : [s.slice(0, 180)];
};

const sleep = ms => new Promise(r => setTimeout(r, ms));
<<<<<<< HEAD
const apiUrl = path => (V && V.net ? V.net(path) : path);

/* Fetch one TTS clip from /api/tts (ElevenLabs primary -> Gemini fallback) with RAM cache + dedup + fast retry */
async function fetchTtsWithRetry(text, t = {}, maxRetries = 2, myToken = null) {
  const clean = String(text || "").trim();
  if (!clean) return null;
  const teacherId = (t && t.id) || "";
  const voice = (t && t.gv) || "Kore";
  const gender = (t && t.gender) || "m";
  const lang = getLang();
  const style = getStyle(t);
  const speed = Math.max(0.75, Math.min(1.2, Number((t && t.rate) || 1.08)));
  const key = `el2|${teacherId}|${voice}|${lang}|${speed.toFixed(2)}|${clean}`;
=======

/* Fetch one Gemini TTS WAV chunk with cache + inflight dedup + automatic 502 retry! */
async function fetchGeminiWithRetry(text, t = {}, maxRetries = 4, myToken = null) {
  const clean = String(text || "").trim();
  if (!clean) return null;
  const voice = (t && t.gv) || "Kore";
  const lang = getLang();
  const style = getStyle(t);
  const key = `gem2|${voice}|${lang}|${clean}`;
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191

  const cached = st.cache.get(key);
  if (cached) return cached;
  if (st.inflight.has(key)) return st.inflight.get(key);

  const p = (async () => {
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      if (myToken !== null && st.token !== myToken) return null;
      const controller = new AbortController();
      st.aborts.add(controller);
<<<<<<< HEAD
      const tid = setTimeout(() => controller.abort(), 14000);
      try {
        const res = await fetch(apiUrl("/api/tts"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: clean,
            teacher_id: teacherId,
            voice_id: (t && t.eleven_voice_id) || undefined,
            voice,
            gender,
            style,
            lang,
            speed
          }),
=======
      const tid = setTimeout(() => controller.abort(), 20000);
      try {
        const res = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: clean, voice, style, lang }),
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
          signal: controller.signal
        });
        clearTimeout(tid);
        st.aborts.delete(controller);

        if (res.ok) {
<<<<<<< HEAD
          const eng = res.headers.get("X-TTS-Engine");
          if (eng) st.lastEngine = eng;
          const blob = await res.blob();
          if (blob && blob.size > 256) {
            const url = URL.createObjectURL(blob);
            if (st.cache.size > 220) {
              const firstKey = st.cache.keys().next().value;
              try { URL.revokeObjectURL(st.cache.get(firstKey)); } catch (e) {}
              st.cache.delete(firstKey);
            }
=======
          const blob = await res.blob();
          if (blob && blob.size > 256) {
            const url = URL.createObjectURL(blob);
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
            st.cache.set(key, url);
            return url;
          }
        }
<<<<<<< HEAD
        if ([429, 500, 502, 503, 504].includes(res.status) && attempt < maxRetries) {
          const waitMs = 260 * (attempt + 1);
          console.warn(`[ELEVEN TTS] HTTP ${res.status} — retrying (${attempt + 1}/${maxRetries}) in ${waitMs}ms`);
=======
        // Retry automatically on 502/503/429/500 before starting the sentence!
        if ([429, 500, 502, 503, 504].includes(res.status) && attempt < maxRetries) {
          const waitMs = 700 * (attempt + 1);
          console.warn(`[GEMINI TTS] HTTP ${res.status} — retrying (${attempt + 1}/${maxRetries}) in ${waitMs}ms`);
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
          await sleep(waitMs);
          continue;
        }
        return null;
      } catch (err) {
        clearTimeout(tid);
        st.aborts.delete(controller);
        if (attempt < maxRetries && (myToken === null || st.token === myToken)) {
<<<<<<< HEAD
          await sleep(300 * (attempt + 1));
=======
          await sleep(750 * (attempt + 1));
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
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

<<<<<<< HEAD
/* Play one already-loaded audio blob URL with exact word-by-word sync */
=======
/* Play one already-loaded Gemini WAV blob URL with exact word-by-word sync */
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
async function playAudioUrl(url, text, my, hooks = {}) {
  if (!url || st.token !== my) return false;
  try { if (_curAudio) { _curAudio.pause(); _curAudio.src = ""; _curAudio = null; } } catch (e) {}

  const audio = new Audio(url);
  audio.preload = "auto";
  audio.volume = 1.0;
<<<<<<< HEAD
  audio.playbackRate = Math.max(0.8, Math.min(1.5, st.rate || 1.0));
=======
  audio.playbackRate = Math.max(0.8, Math.min(1.4, st.rate || 1.0));
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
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
<<<<<<< HEAD
      const perWord = Math.max(150, Math.floor(durMs / words.length));
=======
      const perWord = Math.max(165, Math.floor(durMs / words.length));
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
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
<<<<<<< HEAD
      const dMs = (isFinite(audio.duration) && audio.duration > 0) ? (audio.duration * 1000) / (audio.playbackRate || 1) : words.length * 330;
=======
      const dMs = (isFinite(audio.duration) && audio.duration > 0) ? (audio.duration * 1000) / (audio.playbackRate || 1) : words.length * 360;
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
      if (!audio.paused) kickSync(dMs);
    };
    audio.onplaying = () => {
      st.playing = true;
<<<<<<< HEAD
      const dMs = (isFinite(audio.duration) && audio.duration > 0) ? (audio.duration * 1000) / (audio.playbackRate || 1) : words.length * 330;
=======
      const dMs = (isFinite(audio.duration) && audio.duration > 0) ? (audio.duration * 1000) / (audio.playbackRate || 1) : words.length * 360;
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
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
<<<<<<< HEAD
  setMode() { /* ElevenLabs primary + Gemini fallback */ },
  getMode() { return st.lastEngine || "elevenlabs"; },
=======
  setMode() { /* Gemini TTS ONLY in v2 */ },
  getMode() { return "gemini"; },
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
  getLocale,

  /* Priority lookahead prefetch for upcoming slides/sentences */
  prefetch(text, t = {}) {
    const chunks = split(text);
<<<<<<< HEAD
    chunks.slice(0, 4).forEach(ch => { fetchTtsWithRetry(ch, t, 1, null); });
  },

  /* Pre-download audio chunks in parallel batches for instant playback */
=======
    chunks.slice(0, 4).forEach(ch => { fetchGeminiWithRetry(ch, t, 3, null); });
  },

  /* Pre-download ALL audio chunks for the entire lesson BEFORE speaking starts! */
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
  async prepareAll(texts, t = {}, onProgress) {
    const allChunks = [];
    for (const txt of (texts || [])) {
      const cs = split(txt);
      for (const ch of cs) allChunks.push(ch);
    }
    if (!allChunks.length) return { ok: 0, fail: 0, total: 0 };
<<<<<<< HEAD
    let ok = 0, fail = 0;
    onProgress && onProgress(0, allChunks.length, 0, 0);
    // Parallel batches of 3 (within ElevenLabs Free 4-concurrency limit)
    for (let i = 0; i < allChunks.length; i += 3) {
      const batch = allChunks.slice(i, i + 3);
      const results = await Promise.all(batch.map(ch => fetchTtsWithRetry(ch, t, 1, null).catch(() => null)));
      let batchFail = 0;
      for (const url of results) {
        if (url) ok++;
        else { fail++; batchFail++; }
      }
      onProgress && onProgress(ok + fail, allChunks.length, ok, fail);
      if (batchFail === batch.length) {
=======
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
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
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
<<<<<<< HEAD
    chunks.slice(0, 3).forEach(ch => { fetchTtsWithRetry(ch, t, 2, my); });
=======
    chunks.slice(0, 3).forEach(ch => { fetchGeminiWithRetry(ch, t, 4, my); });
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191

    for (let i = 0; i < chunks.length; i++) {
      if (st.token !== my) return;
      const chunk = chunks[i];

      // Prefetch upcoming 3 chunks WHILE current chunk plays -> zero dead gaps!
      for (let k = 1; k <= 3; k++) {
<<<<<<< HEAD
        if (i + k < chunks.length) fetchTtsWithRetry(chunks[i + k], t, 2, my);
      }

      const url = await fetchTtsWithRetry(chunk, t, 2, my);
=======
        if (i + k < chunks.length) fetchGeminiWithRetry(chunks[i + k], t, 4, my);
      }

      // STRICT WAIT: chunk MUST finish downloading (with 502 auto-retry) BEFORE writing starts!
      const url = await fetchGeminiWithRetry(chunk, t, 4, my);
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
      if (st.token !== my) return;

      if (hooks.onChunk) hooks.onChunk(chunk, i, chunks.length);

      let played = false;
      if (url) {
        played = await playAudioUrl(url, chunk, my, hooks);
      }

<<<<<<< HEAD
      // Never fall back to device voice — pace subtitles smoothly if server audio fails
      if (!played && st.token === my) {
        if (hooks.onAudioStart) hooks.onAudioStart(chunk);
        const words = chunk.split(/\s+/).filter(Boolean);
        const step = 340;
=======
      // If all retries failed, pace smoothly (never flash subtitles in 0.1s!)
      if (!played && st.token === my) {
        if (hooks.onAudioStart) hooks.onAudioStart(chunk);
        const words = chunk.split(/\s+/).filter(Boolean);
        const step = 360;
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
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
<<<<<<< HEAD
  reset() {
    st.cache.forEach(u => { try { URL.revokeObjectURL(u); } catch (e) {} });
    st.cache.clear();
    st.inflight.clear();
  }
=======
  reset() { st.cache.clear(); st.inflight.clear(); }
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
};
})();
