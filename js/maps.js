(function (global) {
  'use strict';

  const PokeRedondela = global.PokeRedondela || (global.PokeRedondela = {});

  /**
   * Declarative FireRed-style Map Data & Tileset Specifications for Redondela.
   *
   * Architecture mirrors Pokémon FireRed (BPRS) without copying any ROM assets:
   * - TILESETS: tile collision, encounter, counter (MB_COUNTER), and default interaction rules.
   * - MAPS: each map carries a FireRed-style header (id, group, mapNum, name, mapType,
   *   tileset, music, weather, flags), layout (width, height, borderTile, rows, camera),
   *   connections (north/south/west/east + FireRed tile offset + destMap), warps
   *   (x, y -> destMap + destWarpId, trigger, arrival offset/dir), object events (npcs),
   *   background events (bgEvents), encounter config, decorations, overlays, and healLocation.
   *
   * Adding a new area or building interior in Redondela only requires declaring its
   * map object here (and wiring warps/connections) — zero movement-code edits needed.
   */

  const TILESETS = Object.freeze({
    overworld: Object.freeze({
      id: 'overworld',
      rendererKind: 'overworld',
      backgroundColor: '#10141c',
      solidTiles: Object.freeze(['T', 'B', 'F', 'V', 'R', 'C', 'D', 'S', 'O', 'N', 'U', 'A', 'a', 'M', 'm']),
      encounterTiles: Object.freeze(['G']),
      counterTiles: Object.freeze([]),
      tileInteractions: Object.freeze({
        F: Object.freeze({
          kind: 'fountain',
          speaker: 'Fuente de la Alameda',
          text: 'El agua cristalina de la fuente refleja el cielo de Redondela. El Rival espera justo a su lado.',
        }),
        S: Object.freeze({
          kind: 'sign',
          speaker: 'Cartel',
          text: 'Redondela — Villa de los Viaductos.',
        }),
      }),
    }),
    pokecenter_interior: Object.freeze({
      id: 'pokecenter_interior',
      rendererKind: 'interior',
      backgroundColor: '#10141c',
      solidTiles: Object.freeze(['#', '=', 'p', 'P', 'h']),
      encounterTiles: Object.freeze([]),
      counterTiles: Object.freeze(['=']),
      tileInteractions: Object.freeze({}),
    }),
  });

  /**
   * Backwards-compatibility aliases for saves created before the map registry
   * (commit 02c01b7 stored 'outdoor' and 'center').
   */
  const LEGACY_MAP_ALIASES = Object.freeze({
    outdoor: 'alameda',
    center: 'alameda_pokecenter',
  });

  const DEFAULT_MAP_ID = 'alameda';

  const DEFAULT_HEAL_LOCATION = Object.freeze({
    mapId: 'alameda',
    x: 4,
    y: 6,
    dir: 'down',
  });

  /**
   * Tile legend for Alameda de Redondela (24x20, tileset 'overworld'):
   * . = césped paseable
   * G = hierba alta (encuentros salvajes Nv. 2-5)
   * P = camino de piedra/arena de la Alameda
   * T = árbol (sólido)
   * B = banco del parque (sólido)
   * F = fuente central (sólido, animada)
   * W = flores decorativas (paseable)
   * V = viaducto de Redondela en el borde norte (sólido)
   * R = tejado rojo del Centro Pokémon (sólido)
   * C = fachada del Centro Pokémon (sólido)
   * D = puerta del Centro Pokémon (warp 'door' -> alameda_pokecenter)
   * S = cartel informativo (sólido, interactuable vía bgEvent)
   * O = estanque con agua (sólido, animado; con Pokémon de agua)
   * N = valla de madera (sólido)
   * U = arbusto (sólido)
   * A = tejado naranja de casa (sólido)
   * a = fachada de casa de tejado naranja (sólido)
   * M = tejado morado de casa (sólido)
   * m = fachada de casa de tejado morado (sólido)
   */
  const ALAMEDA_MAP = {
    id: 'alameda',
    group: 3,
    mapNum: 0,
    name: 'Alameda de Redondela',
    mapType: 'town',
    tileset: 'overworld',
    music: 'alameda',
    weather: 'sunny',
    flags: {
      allowRunning: true,
      allowCycling: true,
      allowEscaping: false,
      showMapName: true,
    },
    width: 24,
    height: 20,
    borderTile: 'T',
    rows: [
      'VVVVVVVVVVVVVVVVVVVVVVVV',
      'TTTVVVVVVVVVVVVVVVVVVTTT',
      'TT.RRRRRTW.PP.WWNNNMMMTT',
      'TT.RRRRR.T.PP..NOOOMMMTT',
      'TN.CCCCCW.TPP..NOOOmmmTT',
      'TN.CCDCC...PP..NOOOGUGTT',
      'TTNNPPPNW.TPPU..GGGGGGTT',
      'TTNNWPW..B.PPUB....T.WTT',
      'TT..PPPPPPPPPPPPPPPP..TT',
      'TTWWPW.T.PPPPPPWWPTW..TT',
      'TTUBP...PPFFPPWW.P.B.NTT',
      'TT..P.WWPPFFPP...P.T.NTT',
      'TTW.PPPPPPPPPPPPPPPPUWTT',
      'TUNAAAUU.B.PP.B..GGGGWTT',
      'TUNAAAG.WUTPP.W.TGGGG.TT',
      'TTNaaaG.WT.PPSW..GGGG.TT',
      'TTWGGGG.W.TPPWW..GGGG.TT',
      'TT.GGGG.WU.PPT.W.GGGG.TT',
      'TTTTTTT...PPPP...TTTTTTT',
      'TTTTTTTTTTTTTTTTTTTTTTTT',
    ],
    camera: {
      topBiasStartRow: 12,
      topBiasPerRow: 24,
      topBiasMax: 72,
    },
    defaultSpawn: { x: 11, y: 15, dir: 'up' },
    healLocation: { mapId: 'alameda', x: 4, y: 6, dir: 'down' },
    // Connections to neighboring Redondela maps (FireRed format: direction, offset, destMap).
    // Empty while only La Alameda is open; add north/south/east/west entries to expand seamlessly.
    connections: [],
    warps: [
      {
        id: 0,
        x: 5,
        y: 5,
        destMap: 'alameda_pokecenter',
        destWarpId: 0,
        trigger: 'door',
        approachDir: 'up',
        arrival: { dx: 0, dy: 1, dir: 'down' },
        transition: 'fade',
        sfx: 'door',
      },
    ],
    npcs: [
      {
        id: 'rival',
        name: 'Rival Breogán',
        sprite: 'rival',
        x: 13,
        y: 11,
        dir: 'down',
        role: 'rival',
        movementType: 'still',
      },
      {
        id: 'abuelo',
        name: 'Abuelo Manolo',
        sprite: 'elder',
        x: 7,
        y: 10,
        dir: 'right',
        role: 'elder',
        movementType: 'wander',
      },
      {
        id: 'roscon',
        name: 'Roscón',
        sprite: 'roscon',
        x: 16,
        y: 11,
        dir: 'left',
        role: 'roscon',
        movementType: 'wander',
      },
      {
        id: 'profesor',
        name: 'Prof. Viaducto',
        sprite: 'professor',
        x: 10,
        y: 15,
        dir: 'right',
        role: 'professor',
        movementType: 'still',
      },
    ],
    bgEvents: [
      {
        x: 13,
        y: 15,
        kind: 'sign',
        speaker: 'Cartel',
        text: 'ALAMEDA DE REDONDELA — Norte: Centro Pokémon y Viaducto · Centro: Fuente y Desafío Medalla Alameda · Zonas verdes: Pokémon salvajes Nv. 2-5.',
      },
    ],
    encounters: {
      enabled: true,
      rate: 0.10,
      table: null,
    },
    decorations: [
      { kind: 'pokemon', species: 'squirtle', x: 17, y: 4, phase: 0 },
      { kind: 'pokemon', species: 'wartortle', x: 18, y: 5, phase: 2 },
    ],
    lamps: [
      { x: 8, y: 7 },
      { x: 16, y: 7 },
      { x: 6, y: 9 },
      { x: 18, y: 10 },
      { x: 8, y: 13 },
      { x: 16, y: 13 },
    ],
    overlays: [
      {
        kind: 'pokecenter_facade',
        doorX: 5,
        doorY: 5,
        leftWallX: 3,
        bottomWallY: 5,
        apronTiles: [
          { x: 5, y: 6 },
          { x: 5, y: 7 },
        ],
      },
    ],
  };

  /**
   * Interior del Centro Pokémon de la Alameda (15x10, visor 240x160 completo):
   * # = pared (sólida)
   * . = suelo (paseable)
   * = = mostrador (sólido, comportamiento MB_COUNTER para hablar con Joy detrás)
   * r = alfombra roja (paseable)
   * E = puerta/felpudo de salida (warp 'step' -> alameda warp 0)
   * p = planta (sólida) · P = PC de almacenaje (sólido) · h = silla (sólida)
   */
  const ALAMEDA_POKECENTER_MAP = {
    id: 'alameda_pokecenter',
    group: 4,
    mapNum: 0,
    name: 'Centro Pokémon',
    mapType: 'indoor',
    tileset: 'pokecenter_interior',
    music: 'pokecenter',
    weather: 'none',
    flags: {
      allowRunning: true,
      allowCycling: false,
      allowEscaping: false,
      showMapName: true,
    },
    width: 15,
    height: 10,
    borderTile: '#',
    rows: [
      '###############',
      '#p...........P#',
      '#...=======...#',
      '#......r......#',
      '#..h...r...h..#',
      '#......r......#',
      '#......r......#',
      '#......r......#',
      '#......r......#',
      '#######E#######',
    ],
    camera: null,
    defaultSpawn: { x: 7, y: 8, dir: 'up' },
    healLocation: { mapId: 'alameda', x: 4, y: 6, dir: 'down' },
    connections: [],
    warps: [
      {
        id: 0,
        x: 7,
        y: 9,
        destMap: 'alameda',
        destWarpId: 0,
        trigger: 'step',
        arrival: { dx: 0, dy: -1, dir: 'up' },
        transition: 'fade',
        sfx: 'door',
      },
    ],
    npcs: [
      {
        id: 'enfermera',
        name: 'Enfermera Joy',
        sprite: 'nurse',
        x: 7,
        y: 1,
        dir: 'down',
        role: 'centerHealer',
        movementType: 'still',
        behindCounter: true,
      },
    ],
    bgEvents: [],
    encounters: {
      enabled: false,
      rate: 0,
      table: null,
    },
    decorations: [],
    lamps: [],
    overlays: [
      { kind: 'heal_machine', x: 4, y: 2 },
    ],
  };

  PokeRedondela.MapDefs = Object.freeze({
    TILESETS,
    LEGACY_MAP_ALIASES,
    DEFAULT_MAP_ID,
    DEFAULT_HEAL_LOCATION,
    MAPS: Object.freeze([ALAMEDA_MAP, ALAMEDA_POKECENTER_MAP]),
  });
})(window);
