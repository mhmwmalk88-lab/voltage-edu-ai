// VOLTAGE EDU AI — Device / Android SpeechSynthesis COMPLETELY DISABLED.
// All speech now runs via ElevenLabs Flash v2.5 (primary) with Gemini TTS (fallback).
(() => {
  const noop = () => {};
  const disabledAdapter = {
    speaking: false,
    paused: false,
    pending: false,
    getVoices() { return []; },
    speak(u) {
      if (u && typeof u.onerror === "function") {
        setTimeout(() => { try { u.onerror(); } catch (e) {} }, 0);
      }
    },
    cancel: noop,
    pause: noop,
    resume: noop,
    addEventListener: noop,
    removeEventListener: noop
  };
  try {
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      writable: true,
      value: disabledAdapter
    });
  } catch (e) {}
})();
