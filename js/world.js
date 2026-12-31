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
    'TTNNWPW..B.PPUB..W.T.WTT',
    'TT..PPPPPPPPPPPPPPPP..TT',
    'TTWWPW.T.PPPPPPWW.TP..TT',
    'TTUBP...PPFFPPWW.P.B.NTT',
    'TT..P.WWPPFFPP...P.T.NTT',
    'TTW.PPPPPPPPPPPPPPPPUWTT',
    'TUNAAAUU.B.PP.B..GGGGWTT',
    'TUNAAAG.WUTPP.W.TGGGG.TT',
    'TTNaaaG.WT.PP.WS.GGGG.TT',
    'TTWGGGG.W.TPPWW..GGGG.TT',
    'TT.GGGG.WU.PPT.W.GGGG.TT',
    'TTTTTTT...PPPP...TTTTTTT',
    'TTTTTTTTTTTTTTTTTTTTTTTT',
  ];

  const SOLID_TILES = new Set(['T', 'B', 'F', 'V', 'R', 'C', 'D', 'S', 'O', 'N', 'U', 'A', 'a', 'M', 'm']);

  const NPCS = [
    {
      id: 'enfermera',
      name: 'Enfermera Joy',
      sprite: 'nurse',
      // Está al otro lado del camino (6,6), mirando a la puerta: antes
      // estaba en (4,6), justo donde caen las letras "P.C." ampliadas a
      // 2x de la fachada, y su cabeza las tapaba. La puerta sigue siendo
      // alcanzable desde (5,6) y el respawn del Centro (4,6) queda libre.
      x: 6,
      y: 6,
      dir: 'left',
      role: 'healer',
    },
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
   * Pokémon decorativos del mundo (como en la referencia: Pokémon sueltos
   * por el pueblo y en el estanque). Son pura decoración viva: NO bloquean,
   * NO se puede hablar con ellos y NO afectan a los encuentros de hierba
   * alta. Todos están sobre baldosas sólidas (estanque, árbol, arbusto,
   * banco, valla) para que el jugador nunca los atraviese andando.
   * phase: desfase del balanceo (bamboleo) en el agua / sobre la rama.
   */
  const WORLD_POKEMON = [
    { species: 'squirtle', x: 17, y: 4, phase: 0 },
    { species: 'wartortle', x: 18, y: 5, phase: 2 },
    { species: 'pidgey', x: 8, y: 2, phase: 1 },
    { species: 'pidgeotto', x: 9, y: 3, phase: 3 },
    { species: 'caterpie', x: 13, y: 6, phase: 0 },
    { species: 'oddish', x: 13, y: 7, phase: 2 },
    { species: 'bulbasaur', x: 20, y: 5, phase: 1 },
    { species: 'pikachu', x: 9, y: 7, phase: 0 },
    { species: 'rattata', x: 2, y: 6, phase: 2 },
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
  });
})(window);