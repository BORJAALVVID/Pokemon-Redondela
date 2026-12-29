(function (global) {
  'use strict';

  const PokeRedondela = global.PokeRedondela || (global.PokeRedondela = {});

  /**
   * Atomic Design & Engine Tokens (single source of truth for Canvas & UI logic)
   */
  PokeRedondela.Tokens = Object.freeze({
    canvas: Object.freeze({
      width: 320,
      height: 240,
      tileSize: 16,
      battleWidth: 320,
      battleHeight: 156,
    }),
    timing: Object.freeze({
      stepDurationMs: 165,
      toastDurationMs: 2200,
      encounterCooldownSteps: 2,
    }),
    colors: Object.freeze({
      grassLight: '#68b858',
      grassMid: '#58a848',
      grassDark: '#3f8438',
      tallGrassBase: '#388038',
      tallGrassBlade: '#205824',
      tallGrassHighlight: '#70c458',
      pathBase: '#d8cfa8',
      pathStone: '#c2b688',
      pathBorder: '#9e9068',
      treeLeafDark: '#1c4c28',
      treeLeafMid: '#2c7438',
      treeLeafLight: '#4ca04c',
      treeTrunk: '#6c4424',
      benchWood: '#a0602c',
      benchDark: '#683c18',
      benchMetal: '#485460',
      fountainStone: '#b8c4cc',
      fountainStoneDark: '#7c8a96',
      waterDeep: '#2c7cd0',
      waterLight: '#68b8f8',
      waterFoam: '#e4f8ff',
      pokecenterRoof: '#d83830',
      pokecenterRoofDark: '#9e1c18',
      pokecenterWall: '#f4f0e4',
      pokecenterTrim: '#485868',
      doorGlass: '#60a8d8',
      viaductStone: '#8a8e94',
      viaductShadow: '#585c64',
      shadow: 'rgba(0, 0, 0, 0.28)',
      hpHigh: '#38c060',
      hpMid: '#f0b828',
      hpLow: '#e83838',
      trainerBlue: '#2974d8',
      trainerBlueDark: '#184e9a',
      trainerPurple: '#8242c8',
      trainerPurpleDark: '#54228e',
      rivalRed: '#d83c3c',
      rivalDark: '#8c1c1c',
      skin: '#f8cfa4',
      skinShadow: '#d8a474',
      white: '#ffffff',
      black: '#1c2028',
      gold: '#f8d030',
    }),
    storageKey: 'pokemon_redondela_save_v1',
    saveVersion: 1,
  });
})(window);