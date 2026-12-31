(function (global) {
  'use strict';

  const PokeRedondela = global.PokeRedondela || (global.PokeRedondela = {});

  /**
   * Agnostic Web Audio API retro SFX adapter (zero external asset files).
   */
  function createAudioAdapter() {
    let ctx = null;
    let muted = false;

    function ensureContext() {
      if (muted) return null;
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!ctx) {
        try {
          ctx = new AudioCtx();
        } catch (_err) {
          return null;
        }
      }
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      return ctx;
    }

    function playTone(freq, duration, type, volume, delaySec) {
      const audio = ensureContext();
      if (!audio) return;
      const start = audio.currentTime + (delaySec || 0);
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = type || 'square';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(volume || 0.06, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(start);
      osc.stop(start + duration);
    }

    function playSequence(notes, type, volume) {
      let offset = 0;
      notes.forEach(([freq, dur]) => {
        if (freq > 0) playTone(freq, dur, type || 'square', volume || 0.055, offset);
        offset += dur * 0.92;
      });
    }

    // Descending (or ascending) frequency sweep, e.g. a fainting cry.
    function playSweep(fromFreq, toFreq, duration, type, volume) {
      const audio = ensureContext();
      if (!audio) return;
      const start = audio.currentTime;
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = type || 'sawtooth';
      osc.frequency.setValueAtTime(fromFreq, start);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, toFreq), start + duration);
      gain.gain.setValueAtTime(volume || 0.08, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(start);
      osc.stop(start + duration);
    }

    let stepHigh = false; // alternates the footstep pitch (left/right foot)

    const sfx = {
      blip() { playTone(740, 0.045, 'square', 0.045, 0); },
      confirm() { playSequence([[660, 0.06], [880, 0.08]], 'square', 0.05); },
      door() { playSequence([[523, 0.055], [659, 0.055], [784, 0.08]], 'triangle', 0.055); },
      cancel() { playSequence([[440, 0.06], [310, 0.08]], 'triangle', 0.06); },
      bump() { playTone(140, 0.06, 'sawtooth', 0.04, 0); },
      // Soft alternating footstep ticks, one per step (FireRed has a step sound).
      step() {
        stepHigh = !stepHigh;
        playTone(stepHigh ? 190 : 150, 0.03, 'triangle', 0.035, 0);
      },
      // The two-note "ding" when an NPC turns to talk (FireRed's "!").
      exclaim() { playSequence([[880, 0.07], [1318, 0.1]], 'square', 0.07); },
      // Descending cry while a Pokémon faints (FireRed).
      faint() { playSweep(620, 70, 0.6, 'sawtooth', 0.08); },
      // Short click while the HP numbers drain (FireRed).
      hpTick() { playTone(1250, 0.015, 'square', 0.025, 0); },
      encounter() {
        playSequence([[523, 0.07], [659, 0.07], [784, 0.07], [1046, 0.14], [784, 0.07], [1046, 0.16]], 'square', 0.06);
      },
      hit() { playSequence([[220, 0.05], [150, 0.08]], 'sawtooth', 0.07); },
      superHit() { playSequence([[330, 0.05], [520, 0.06], [190, 0.11]], 'sawtooth', 0.08); },
      pokeball() { playSequence([[540, 0.07], [420, 0.07], [620, 0.09]], 'triangle', 0.06); },
      catchSuccess() {
        playSequence([[523, 0.1], [659, 0.1], [784, 0.1], [1046, 0.28]], 'square', 0.065);
      },
      levelUp() {
        playSequence([[587, 0.08], [587, 0.08], [587, 0.08], [784, 0.12], [880, 0.24]], 'square', 0.065);
      },
      heal() {
        playSequence([[587, 0.13], [587, 0.13], [587, 0.13], [494, 0.13], [784, 0.28]], 'triangle', 0.075);
      },
      victory() {
        playSequence([[523, 0.09], [659, 0.09], [784, 0.09], [659, 0.09], [784, 0.09], [1046, 0.28]], 'square', 0.065);
      },
    };

    function toggleMute() {
      muted = !muted;
      return muted;
    }

    function isMuted() {
      return muted;
    }

    return Object.freeze({ sfx, toggleMute, isMuted });
  }

  PokeRedondela.Audio = createAudioAdapter();
})(window);