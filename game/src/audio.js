// Synthesised sound only (Web Audio, no audio files, no network): a click, a pickup chime,
// a pour, winding clicks, an ignition whoosh, a victory arpeggio, a cat's purr and a quiet
// loop of waves. The context is created on the first user gesture (browsers block audio
// before one); every call before that, and every call while muted, is a silent no-op.

function noiseBuffer(context, seconds) {
  const buffer = context.createBuffer(1, Math.floor(context.sampleRate * seconds), context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let index = 0; index < data.length; index += 1) data[index] = Math.random() * 2 - 1;
  return buffer;
}

export function createAudio() {
  let context = null;
  let master = null;
  let waves = null;
  let muted = false;

  function ensure() {
    if (context !== null) return true;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return false;
      context = new Ctor();
      master = context.createGain();
      master.gain.value = muted ? 0 : 0.9;
      master.connect(context.destination);
    } catch {
      return false;
    }
    return true;
  }

  /** Call from a user gesture so the browser lets sound start. */
  function unlock() {
    if (!ensure()) return;
    if (context.state === 'suspended') context.resume().catch(() => {});
    startWaves();
  }

  function setMuted(value) {
    muted = value;
    if (master !== null) master.gain.value = muted ? 0 : 0.9;
  }

  function isMuted() {
    return muted;
  }

  function tone(freq, start, duration, type, volume, slideTo) {
    if (!ensure() || muted) return;
    const when = context.currentTime + start;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, when);
    if (slideTo !== undefined) osc.frequency.exponentialRampToValueAtTime(slideTo, when + duration);
    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(volume, when + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(when);
    osc.stop(when + duration + 0.05);
  }

  function noise(start, duration, filterFreq, volume, slideTo) {
    if (!ensure() || muted) return;
    const when = context.currentTime + start;
    const source = context.createBufferSource();
    source.buffer = noiseBuffer(context, duration + 0.1);
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, when);
    if (slideTo !== undefined) filter.frequency.exponentialRampToValueAtTime(slideTo, when + duration);
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(volume, when + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(when);
    source.stop(when + duration + 0.05);
  }

  function startWaves() {
    if (waves !== null || !ensure() || muted) return;
    const source = context.createBufferSource();
    source.buffer = noiseBuffer(context, 4);
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    const gain = context.createGain();
    gain.gain.value = 0.035;
    const lfo = context.createOscillator();
    lfo.frequency.value = 0.09;
    const lfoGain = context.createGain();
    lfoGain.gain.value = 0.02;
    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start();
    lfo.start();
    waves = { source, lfo };
  }

  return {
    unlock,
    setMuted,
    isMuted,
    click() {
      tone(660, 0, 0.07, 'square', 0.12);
    },
    chime() {
      tone(659.25, 0, 0.35, 'sine', 0.22);
      tone(987.77, 0.09, 0.5, 'sine', 0.2);
    },
    pour() {
      noise(0, 0.9, 900, 0.25, 300);
    },
    wind() {
      for (let index = 0; index < 6; index += 1) tone(1200, index * 0.09, 0.04, 'square', 0.1);
      tone(180, 0.55, 0.2, 'triangle', 0.15, 320);
    },
    ignite() {
      noise(0, 1.1, 500, 0.3, 3800);
      tone(110, 0, 1.0, 'sawtooth', 0.08, 440);
      tone(220, 0.15, 0.9, 'sine', 0.16, 660);
    },
    victory() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      for (let index = 0; index < notes.length; index += 1) tone(notes[index], index * 0.13, 0.55, 'triangle', 0.2);
    },
    purr() {
      tone(55, 0, 1.4, 'sine', 0.18);
      tone(82.5, 0.1, 1.2, 'triangle', 0.07);
    },
  };
}
