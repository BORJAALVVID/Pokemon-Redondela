(function (global) {
  'use strict';

  const PokeRedondela = global.PokeRedondela || (global.PokeRedondela = {});

  /**
   * Tile legend for Alameda de Redondela (24x20):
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
   * D = puerta del Centro Pokémon (interactuable -> cura gratis)
   * S = cartel informativo (sólido, interactuable)
   * O = estanque con agua (sólido, animado; con Pokémon de agua)
   * N = valla de madera (sólido)
   * U = arbusto (sólido)
   * A = tejado naranja de casa (sólido)
   * a = fachada de casa de tejado naranja (sólido)
   * M = tejado morado de casa (sólido)
   * m = fachada de casa de tejado morado (sólido)
   */
  const MAP_ROWS = [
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
  ];

  const SOLID_TILES = new Set(['T', 'B', 'F', 'V', 'R', 'C', 'D', 'S', 'O', 'N', 'U', 'A', 'a', 'M', 'm']);

  const NPCS = [
    {
      id: 'rival',
      name: 'Rival Breogán',
      sprite: 'rival',
      x: 13,
      y: 11,
      dir: 'down',
      role: 'rival',
    },
    {
      id: 'abuelo',
      name: 'Abuelo Manolo',
      sprite: 'elder',
      x: 7,
      y: 10,
      dir: 'right',
      role: 'elder',
    },
    {
      id: 'roscon',
      name: 'Roscón',
      sprite: 'roscon',
      x: 16,
      y: 11,
      dir: 'left',
      role: 'roscon',
    },
    {
      id: 'profesor',
      name: 'Prof. Viaducto',
      sprite: 'professor',
      x: 10,
      y: 15,
      dir: 'right',
      role: 'professor',
    },
  ];

  /**
   * Interior del Centro Pokémon (15x10, exactamente el visor 240x160,
   * como en Rojo Fuego: la sala entera cabe en pantalla, sin cámara):
   * # = pared (sólida)
   * . = suelo (paseable)
   * = = mostrador (sólido; la máquina de curar va encima, a la izquierda)
   * r = alfombra roja (paseable, del mostrador a la puerta)
   * E = salida (paseable; pisarla saca fuera, a la puerta del Centro)
   * p = planta (sólida) · P = PC de almacenaje (sólido, decoración)
   * h = silla (sólida)
   * La Enfermera Joy vive DENTRO, detrás del mostrador (7,1): fuera ya
   * no cura nadie. Se le habla desde (7,3), por encima del mostrador.
   */
  const CENTER_ROWS = [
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
  ];

  const CENTER_SOLID = new Set(['#', '=', 'p', 'P', 'h']);

  const CENTER_NPCS = [
    {
      id: 'enfermera',
      name: 'Enfermera Joy',
      sprite: 'nurse',
      x: 7,
      y: 1,
      dir: 'down',
      role: 'healer',
    },
  ];

  function getCenterWidth() {
    return CENTER_ROWS[0].length;
  }

  function getCenterHeight() {
    return CENTER_ROWS.length;
  }

  function getCenterTile(x, y) {
    if (y < 0 || y >= CENTER_ROWS.length) return '#';
    if (x < 0 || x >= CENTER_ROWS[y].length) return '#';
    return CENTER_ROWS[y][x];
  }

  function getCenterNpcAt(x, y) {
    return CENTER_NPCS.find((npc) => npc.x === x && npc.y === y) || null;
  }

  function isCenterWalkable(x, y) {
    const tile = getCenterTile(x, y);
    if (CENTER_SOLID.has(tile)) return false;
    if (getCenterNpcAt(x, y)) return false;
    return true;
  }

  function getCenterInteractionTarget(pos) {
    const vec = DIR_VECTORS[pos.dir] || DIR_VECTORS.down;
    const fx = pos.x + vec.dx;
    const fy = pos.y + vec.dy;
    const npc = getCenterNpcAt(fx, fy);
    if (npc) return { kind: 'centerHealer', npc, x: fx, y: fy };

    // Hablar por encima del mostrador: la baldosa de delante es mostrador
    // y justo detrás está Joy (FireRed: se le habla desde el otro lado).
    if (getCenterTile(fx, fy) === '=') {
      const behind = getCenterNpcAt(fx + vec.dx, fy + vec.dy);
      if (behind) return { kind: 'centerHealer', npc: behind, x: fx + vec.dx, y: fy + vec.dy };
    }
    return null;
  }

  function getCenterSpawn() {
    return { x: 7, y: 8, dir: 'up' };
  }

  function getCenterExitTile() {
    return { x: 7, y: 9 };
  }

  /**
   * Pokémon decorativos del mundo: SOLO donde su hábitat tiene sentido.
   * Los dos de agua viven en el estanque (la leyenda del mapa ya dice que
   * el estanque es "con Pokémon de agua"); todo lo demás estaba parado en
   * medio de la plaza y los caminos y sobraba. Son pura decoración viva:
   * NO bloquean, NO se puede hablar con ellos y NO afectan a los
   * encuentros de hierba alta. Están sobre baldosas sólidas (estanque)
   * para que el jugador nunca los atraviese andando.
   * phase: desfase del balanceo (bamboleo) en el agua.
   */
  const WORLD_POKEMON = [
    { species: 'squirtle', x: 17, y: 4, phase: 0 },
    { species: 'wartortle', x: 18, y: 5, phase: 2 },
  ];

  const DIR_VECTORS = Object.freeze({
    up: { dx: 0, dy: -1 },
    down: { dx: 0, dy: 1 },
    left: { dx: -1, dy: 0 },
    right: { dx: 1, dy: 0 },
  });

  function getMapWidth() {
    return MAP_ROWS[0].length;
  }

  function getMapHeight() {
    return MAP_ROWS.length;
  }

  function getTile(x, y) {
    if (y < 0 || y >= MAP_ROWS.length) return 'T';
    if (x < 0 || x >= MAP_ROWS[y].length) return 'T';
    return MAP_ROWS[y][x];
  }

  function getNpcAt(x, y) {
    return NPCS.find((npc) => npc.x === x && npc.y === y) || null;
  }

  function isWalkable(x, y) {
    const tile = getTile(x, y);
    if (SOLID_TILES.has(tile)) return false;
    if (getNpcAt(x, y)) return false;
    return true;
  }

  function isTallGrass(x, y) {
    return getTile(x, y) === 'G';
  }

  function getFacingCoords(pos) {
    const vec = DIR_VECTORS[pos.dir] || DIR_VECTORS.down;
    return { x: pos.x + vec.dx, y: pos.y + vec.dy };
  }

  function getInteractionTarget(pos) {
    const target = getFacingCoords(pos);
    const npc = getNpcAt(target.x, target.y);
    if (npc) return { kind: 'npc', npc, x: target.x, y: target.y };

    const tile = getTile(target.x, target.y);
    if (tile === 'D') return { kind: 'pokecenter', x: target.x, y: target.y };
    if (tile === 'S') return { kind: 'sign', x: target.x, y: target.y };
    if (tile === 'F') return { kind: 'fountain', x: target.x, y: target.y };
    return null;
  }

  function getDefaultSpawn() {
    return { x: 11, y: 15, dir: 'up' };
  }

  function getPokeCenterRespawn() {
    return { x: 4, y: 6, dir: 'down' };
  }

  PokeRedondela.World = Object.freeze({
    MAP_ROWS,
    NPCS,
    CENTER_ROWS,
    CENTER_NPCS,
    WORLD_POKEMON,
    DIR_VECTORS,
    getMapWidth,
    getMapHeight,
    getTile,
    getNpcAt,
    isWalkable,
    isTallGrass,
    getFacingCoords,
    getInteractionTarget,
    getDefaultSpawn,
    getPokeCenterRespawn,
    getCenterWidth,
    getCenterHeight,
    getCenterTile,
    getCenterNpcAt,
    isCenterWalkable,
    getCenterInteractionTarget,
    getCenterSpawn,
    getCenterExitTile,
  });
})(window);