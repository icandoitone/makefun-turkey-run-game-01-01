// Turkey Trot — every sound is synthesized live with WebAudio; no audio files.
// A short gobble, a flap, a knife whoosh, an oven hiss, a caught sting and a fanfare.

export function createSoundBank() {
  let context = null;
  let muted = false;
  let sizzleNodes = null;

  function ensureContext() {
    if (context === null) {
      const AudioContextClass = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContextClass) return null;
      context = new AudioContextClass();
    }
    if (context.state === 'suspended') void context.resume();
    return context;
  }

  function tone({ frequency, endFrequency = null, seconds = 0.15, type = 'sine', volume = 0.2, when = 0 }) {
    if (muted) return;
    const audio = ensureContext();
    if (!audio) return;
    const start = audio.currentTime + when;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (endFrequency !== null) oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), start + seconds);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(start + seconds + 0.05);
  }

  function noise({ seconds = 0.2, volume = 0.15, filterFrequency = 1200, when = 0 }) {
    if (muted) return;
    const audio = ensureContext();
    if (!audio) return;
    const start = audio.currentTime + when;
    const length = Math.max(1, Math.floor(audio.sampleRate * seconds));
    const buffer = audio.createBuffer(1, length, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = audio.createBufferSource();
    source.buffer = buffer;
    const filter = audio.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFrequency;
    const gain = audio.createGain();
    gain.gain.value = volume;
    source.connect(filter).connect(gain).connect(audio.destination);
    source.start(start);
  }

  return {
    unlock() {
      ensureContext();
    },
    toggleMuted() {
      muted = !muted;
      if (muted) this.stopSizzle();
      return muted;
    },
    isMuted() {
      return muted;
    },
    gobble() {
      // Three quick descending chirps: the turkey's trademark.
      tone({ frequency: 520, endFrequency: 300, seconds: 0.09, type: 'square', volume: 0.12 });
      tone({ frequency: 480, endFrequency: 280, seconds: 0.09, type: 'square', volume: 0.12, when: 0.1 });
      tone({ frequency: 560, endFrequency: 260, seconds: 0.14, type: 'square', volume: 0.14, when: 0.2 });
    },
    flap() {
      noise({ seconds: 0.12, volume: 0.12, filterFrequency: 900 });
    },
    jump() {
      tone({ frequency: 300, endFrequency: 620, seconds: 0.14, type: 'triangle', volume: 0.14 });
    },
    land() {
      noise({ seconds: 0.07, volume: 0.08, filterFrequency: 300 });
    },
    dash() {
      noise({ seconds: 0.22, volume: 0.14, filterFrequency: 2400 });
    },
    corn() {
      tone({ frequency: 880, seconds: 0.07, type: 'sine', volume: 0.16 });
      tone({ frequency: 1318, seconds: 0.11, type: 'sine', volume: 0.16, when: 0.07 });
    },
    goldenCorn() {
      tone({ frequency: 784, seconds: 0.08, type: 'sine', volume: 0.16 });
      tone({ frequency: 988, seconds: 0.08, type: 'sine', volume: 0.16, when: 0.08 });
      tone({ frequency: 1318, seconds: 0.16, type: 'sine', volume: 0.18, when: 0.16 });
    },
    stumble() {
      tone({ frequency: 220, endFrequency: 90, seconds: 0.25, type: 'sawtooth', volume: 0.16 });
      noise({ seconds: 0.15, volume: 0.14, filterFrequency: 500 });
    },
    knifeWhoosh() {
      noise({ seconds: 0.3, volume: 0.18, filterFrequency: 3200 });
    },
    ovenHiss() {
      noise({ seconds: 0.4, volume: 0.1, filterFrequency: 5000 });
    },
    spotted() {
      tone({ frequency: 196, endFrequency: 392, seconds: 0.3, type: 'square', volume: 0.14 });
      tone({ frequency: 196, endFrequency: 392, seconds: 0.3, type: 'square', volume: 0.14, when: 0.32 });
    },
    caught() {
      // A descending sting: dinner is served.
      tone({ frequency: 392, endFrequency: 370, seconds: 0.22, type: 'sawtooth', volume: 0.16 });
      tone({ frequency: 311, endFrequency: 294, seconds: 0.22, type: 'sawtooth', volume: 0.16, when: 0.22 });
      tone({ frequency: 233, endFrequency: 110, seconds: 0.5, type: 'sawtooth', volume: 0.18, when: 0.44 });
    },
    escaped() {
      // A bright little fanfare: the window, the fields, freedom.
      const notes = [523, 659, 784, 1047, 784, 1047];
      notes.forEach((frequency, index) => {
        tone({ frequency, seconds: 0.18, type: 'triangle', volume: 0.18, when: index * 0.13 });
      });
    },
    startSizzle() {
      if (muted || sizzleNodes !== null) return;
      const audio = ensureContext();
      if (!audio) return;
      const length = audio.sampleRate;
      const buffer = audio.createBuffer(1, length, audio.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
      const source = audio.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      const filter = audio.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 4000;
      const gain = audio.createGain();
      gain.gain.value = 0.035;
      source.connect(filter).connect(gain).connect(audio.destination);
      source.start();
      sizzleNodes = { source, gain };
    },
    stopSizzle() {
      if (sizzleNodes === null) return;
      try {
        sizzleNodes.source.stop();
      } catch {
        // Already stopped.
      }
      sizzleNodes = null;
    },
  };
}
