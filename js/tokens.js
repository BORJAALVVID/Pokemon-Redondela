(function (global) {
  'use strict';

  const PokeRedondela = global.PokeRedondela || (global.PokeRedondela = {});

  /**
   * Atomic Design & Engine Tokens (single source of truth for Canvas & UI logic)
   * Palette tuned to vivid, saturated GBA-inspired pixel art (original assets).
   */
  PokeRedondela.Tokens = Object.freeze({
    canvas: Object.freeze({
      width: 240,
      height: 160,
      tileSize: 16,
      // Una única resolución 240×160 para mundo Y combate (como la GBA).
      // Antes el combate era 320×156 y no encajaba en la pantalla 3:2.
      battleWidth: 240,
      battleHeight: 160,
    }),
    timing: Object.freeze({
      // FireRed: caminar 16 fotogramas/baldosa (~267 ms), correr 8 (~133 ms).
      stepDurationMs: 250,
      runDurationMs: 125,
      turnDelayMs: 140,
      toastDurationMs: 2200,
      encounterCooldownSteps: 2,
    }),
    colors: Object.freeze({
      // Ground & Meadow Grass — muted teal-green FireRed tones. The two
      // checker tones are deliberately very close: in FireRed the weave is
      // barely visible and the eye reads texture (tufts, flowers, dirt),
      // not a checkerboard. A strong light/dark alternation is what made
      // the old grass read as flat lime tiles.
      grassLight: '#7cc794',
      grassMid: '#6fb98a',
      grassDark: '#3f9155',
      grassTuft: '#57ab72',
      grassHighlight: '#a5ddb2',

      // Tall Grass
      tallGrassBase: '#2f8a48',
      tallGrassBlade: '#1d5c30',
      tallGrassMid: '#4aa866',
      tallGrassHighlight: '#8ad8a0',

      // Sandy / Dirt Path — darker edge so the path reads against the grass
      pathBase: '#f0d898',
      pathLight: '#f8e8b8',
      pathStone: '#d8b878',
      pathSpeck: '#c09858',
      pathBorder: '#8a5f30',

      // Trees & Canopy
      treeOutline: '#102c18',
      treeLeafDark: '#1c5828',
      treeLeafMid: '#308838',
      treeLeafLight: '#58b840',
      treeLeafSun: '#88e058',
      treeTrunk: '#7c4820',
      treeTrunkDark: '#4c2810',
      treeTrunkLight: '#a86838',

      // Park Benches & Wood Signs / Fences
      benchWood: '#c87830',
      benchLight: '#e8a050',
      benchDark: '#784018',
      benchMetal: '#384450',
      benchMetalLight: '#687888',
      fenceWood: '#b87838',
      fenceLight: '#e0a058',
      fenceDark: '#6c4018',

      // Stone Fountain & Water
      fountainStone: '#d8e2e8',
      fountainStoneLight: '#f4f8fa',
      fountainStoneDark: '#788898',
      fountainOutline: '#384450',
      waterDeep: '#1870d8',
      waterMid: '#2890f0',
      waterLight: '#68c8ff',
      waterFoam: '#f0fbff',

      // Pokémon Center (vivid crimson roof + cream stucco)
      // PokéCenter reds — MUTED brick red, sampled from the reference
      // (roof field ~#e68875, ball ~#c86262): a dusty salmon-brick, not a
      // vivid pure red. The old #e83028 was far too bright. Used for the
      // roof, the Poké Ball sign and the "P.C." letters alike.
      pokecenterRoof: '#de7d6e',
      pokecenterRoofLight: '#eda996',
      pokecenterRoofDark: '#a64b41',
      pokecenterRoofOutline: '#71332b',
      pokecenterWall: '#f8f4e8',
      pokecenterWallShade: '#dfd8c4',
      pokecenterTrim: '#405064',
      pokecenterTrimLight: '#708498',
      doorGlass: '#58b8f0',
      doorGlassDark: '#2878b8',
      doorGlassShine: '#d8f4ff',

      // Neighbour houses (same GBA palette discipline, different roofs)
      houseOrangeRoof: '#e88030',
      houseOrangeRoofLight: '#ffb060',
      houseOrangeRoofDark: '#a85018',
      houseOrangeRoofOutline: '#5c2810',
      houseOrangeWall: '#f8e8c8',
      houseOrangeWallShade: '#d8c098',
      houseOrangeTrim: '#6c4a28',
      houseOrangeTrimLight: '#a88050',
      housePurpleRoof: '#9858d0',
      housePurpleRoofLight: '#c088f0',
      housePurpleRoofDark: '#582890',
      housePurpleRoofOutline: '#301050',
      housePurpleWall: '#e8dcf8',
      housePurpleWallShade: '#c4aee0',
      housePurpleTrim: '#4c2c6c',
      housePurpleTrimLight: '#8060a8',

      // Pond stone border (reuses the fountain stone family)
      pondStone: '#c8d4d8',
      pondStoneLight: '#eef4f6',
      pondStoneDark: '#78909c',
      pondLily: '#3a9a3a',
      pondLilyLight: '#6cc86c',
      pondLilyFlower: '#ff9ac0',

      // Viaduct Stone
      viaductStone: '#a8b0b8',
      viaductStoneLight: '#d0d8e0',
      viaductShadow: '#606878',
      viaductArch: '#2c3644',
      viaductOutline: '#242a34',

      // Shadows & Utility
      shadow: 'rgba(16, 28, 16, 0.30)',
      shadowStrong: 'rgba(12, 20, 28, 0.42)',
      hpHigh: '#38d860',
      hpMid: '#f8c828',
      hpLow: '#f03830',

      // Characters
      trainerBlue: '#2070e8',
      trainerBlueLight: '#58a0ff',
      trainerBlueDark: '#104098',
      trainerPurple: '#9040d8',
      trainerPurpleLight: '#c078ff',
      trainerPurpleDark: '#581c90',
      rivalRed: '#e82830',
      rivalLight: '#ff6868',
      rivalDark: '#8c1018',
      skin: '#fbd0a0',
      skinShadow: '#d89868',
      outline: '#181c24',
      white: '#ffffff',
      black: '#181c24',
      gold: '#ffe030',
    }),
    storageKey: 'pokemon_redondela_save_v1',
    saveVersion: 1,
  });
})(window);
