<<<<<<< HEAD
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
=======
// VOLTAGE EDU AI - Native Android speech adapter
if (window.VoltageAndroid) {
    (() => {
        let sequence = 0;
        const utterances = new Map();
        let current = null;
        let speaking = false;
        let paused = false;

        class AndroidUtterance {
            constructor(text) {
                this.text = String(text || "");
                this.lang = "ar-EG";
                this.rate = 1;
                this.pitch = 1;
                this.voice = null;
                this.onstart = null;
                this.onend = null;
                this.onerror = null;
                this.onboundary = null;
            }
        }

        const adapter = {
            speaking: false,
            paused: false,
            pending: false,

            getVoices() {
                return [{lang: "ar-EG", name: "Android Arabic"}];
            },

            speak(utterance) {
                const id = ++sequence;
                utterances.set(id, utterance);
                current = id;
                speaking = true;
                paused = false;
                this.speaking = true;
                this.paused = false;
                this.pending = false;
                window.VoltageAndroid.speak(utterance.text, id);
            },

            cancel() {
                window.VoltageAndroid.stopSpeech();
                utterances.clear();
                current = null;
                speaking = false;
                paused = false;
                this.speaking = false;
                this.paused = false;
            },

            pause() {
                if (!speaking || paused) return;
                paused = true;
                this.paused = true;
                window.__voltageNativeSpeaking = false;
                window.VoltageAndroid.pauseSpeech();
            },

            resume() {
                if (!paused) return;
                paused = false;
                this.paused = false;
                window.VoltageAndroid.resumeSpeech();
            }
        };

        window.__voltageAndroidSpeechStart = id => {
            const u = utterances.get(id);
            if (!u) return;
            speaking = true;
            window.__voltageNativeSpeaking = true;
            adapter.speaking = true;
            if (typeof u.onstart === "function") u.onstart();
        };

        window.__voltageAndroidSpeechBoundary = (id, position) => {
            const u = utterances.get(id);
            if (!u || typeof u.onboundary !== "function") return;
            u.onboundary({name: "word", charIndex: position});
        };

        window.__voltageAndroidSpeechDone = id => {
            const u = utterances.get(id);
            if (!u) return;
            utterances.delete(id);
            if (current === id) {
                current = null;
                speaking = false;
                window.__voltageNativeSpeaking = false;
                adapter.speaking = false;
            }
            if (typeof u.onend === "function") u.onend();
        };

        window.__voltageAndroidSpeechError = id => {
            const u = utterances.get(id);
            if (!u) return;
            utterances.delete(id);
            if (current === id) {
                current = null;
                speaking = false;
                window.__voltageNativeSpeaking = false;
                adapter.speaking = false;
            }
            if (typeof u.onerror === "function") u.onerror();
        };

        try {
            Object.defineProperty(window, "SpeechSynthesisUtterance", {
                configurable: true,
                writable: true,
                value: AndroidUtterance
            });

            Object.defineProperty(window, "speechSynthesis", {
                configurable: true,
                writable: true,
                value: adapter
            });
        } catch (e) {
            console.error("Android speech adapter error:", e);
        }
    })();
}
>>>>>>> de4399b2652a8d532479df46749acaacb0d61191
