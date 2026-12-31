(function (global) {
  'use strict';

  const PokeRedondela = global.PokeRedondela || (global.PokeRedondela = {});
  const { storageKey, saveVersion } = PokeRedondela.Tokens;

  /**
   * Dependency-agnostic persistence adapter wrapping localStorage
   * with safe fallback when storage is unavailable or corrupted.
   */
  function createStorageAdapter() {
    let memoryFallback = null;

    function isLocalStorageAvailable() {
      try {
        const probe = '__pr_probe__';
        global.localStorage.setItem(probe, '1');
        global.localStorage.removeItem(probe);
        return true;
      } catch (_err) {
        return false;
      }
    }

    function isValidSave(data) {
      if (!data || typeof data !== 'object') return false;
      if (data.version !== saveVersion) return false;
      if (!data.trainer || !data.trainer.id) return false;
      if (!Array.isArray(data.party) || data.party.length === 0) return false;
      return true;
    }

    function save(state) {
      if (!state || !state.trainer) return { ok: false, reason: 'Estado incompleto' };
      const payload = {
        version: saveVersion,
        savedAt: Date.now(),
        trainer: { ...state.trainer },
        map: state.map || 'alameda',
        playerPos: { ...state.playerPos },
        healLocation: state.healLocation ? { ...state.healLocation } : null,
        party: state.party.map((p) => JSON.parse(JSON.stringify(p))),
        pcBox: (state.pcBox || []).map((p) => JSON.parse(JSON.stringify(p))),
        bag: { ...state.bag },
        badges: [...(state.badges || [])],
        rivalWins: Number(state.rivalWins || 0),
        caughtSpecies: [...(state.caughtSpecies || [])],
        flags: { ...(state.flags || {}) },
      };

      const serialized = JSON.stringify(payload);
      memoryFallback = serialized;

      if (!isLocalStorageAvailable()) {
        return { ok: true, fallback: true };
      }

      try {
        global.localStorage.setItem(storageKey, serialized);
        return { ok: true, fallback: false };
      } catch (_err) {
        return { ok: false, reason: 'No se pudo guardar en localStorage' };
      }
    }

    function load() {
      let raw = null;
      if (isLocalStorageAvailable()) {
        try {
          raw = global.localStorage.getItem(storageKey);
        } catch (_err) {
          raw = memoryFallback;
        }
      } else {
        raw = memoryFallback;
      }

      if (!raw) return null;

      try {
        const parsed = JSON.parse(raw);
        return isValidSave(parsed) ? parsed : null;
      } catch (_err) {
        return null;
      }
    }

    function hasSave() {
      return load() !== null;
    }

    function clear() {
      memoryFallback = null;
      if (!isLocalStorageAvailable()) return;
      try {
        global.localStorage.removeItem(storageKey);
      } catch (_err) {
        // ignore
      }
    }

    return Object.freeze({ save, load, hasSave, clear });
  }

  PokeRedondela.Storage = createStorageAdapter();
})(window);