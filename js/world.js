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
   */
  const MAP_ROWS = [
    'VVVVVVVVVVVVVVVVVVVVVVVV',
    'TTTVVVVVVVVVVVVVVVVVVTTT',
    'TT.RRRRRTW.PP...GGGGGGTT',
    'TT.RRRRR.T.PP...GGGGGGTT',
    'TT.CCCCCW.TPP...GGGGGGTT',
    'TT.CCDCC...PP...GGGGGGTT',
    'TT..PPP.W.TPP...GGGGGGTT',
    'TT..P.W..B.PP.B..W.T.WTT',
    'TT..PPPPPPPPPPPPPPPP..TT',
    'TT..PW.T.PPPPPP.W.TP..TT',
    'TT.BP...PPFFPP.W.P.B..TT',
    'TT..P.W.PPFFPP...P.T..TT',
    'TT..PPPPPPPPPPPPPPPP..TT',
    'TT.GGGG..B.PP.B..GGGGWTT',
    'TT.GGGG.W.TPP.W.TGGGG.TT',
    'TT.GGGG.WT.PP.WS.GGGG.TT',
    'TT.GGGG.W.TPP.W..GGGG.TT',
    'TT.GGGG.W..PPT.W.GGGG.TT',
    'TTTTTTT...PPPP...TTTTTTT',
    'TTTTTTTTTTTTTTTTTTTTTTTT',
  ];

  const SOLID_TILES = new Set(['T', 'B', 'F', 'V', 'R', 'C', 'D', 'S']);

  const NPCS = [
    {
      id: 'enfermera',
      name: 'Enfermera Joy',
      sprite: 'nurse',
      // Antes estaba en (5,6), justo delante de la puerta (5,5): la puerta era
      // inalcanzable porque la baldosa (5,6) la ocupaba ella. Ahora está a un
      // lado del camino y se puede hablar con la puerta desde (5,6).
      x: 4,
      y: 6,
      dir: 'right',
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