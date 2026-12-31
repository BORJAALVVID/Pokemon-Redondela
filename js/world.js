(function (global) {
  'use strict';

  const PokeRedondela = global.PokeRedondela || (global.PokeRedondela = {});
  const MapDefs = PokeRedondela.MapDefs;

  /**
   * FireRed-inspired Map Registry & World Navigation Engine.
   *
   * Separates pure map/warp/connection resolution from game orchestration and
   * rendering. Every map has its own header, dimensions, tileset, warps,
   * edge connections, NPC templates, background events, and heal location.
   */

  const DIR_VECTORS = Object.freeze({
    up: Object.freeze({ dx: 0, dy: -1 }),
    down: Object.freeze({ dx: 0, dy: 1 }),
    left: Object.freeze({ dx: -1, dy: 0 }),
    right: Object.freeze({ dx: 1, dy: 0 }),
  });

  const OPPOSITE_DIR = Object.freeze({
    up: 'down',
    down: 'up',
    left: 'right',
    right: 'left',
  });

  // Maps movement directions to FireRed connection directions (1=S, 2=N, 3=W, 4=E).
  const DIR_TO_CARDINAL = Object.freeze({
    up: 'north',
    down: 'south',
    left: 'west',
    right: 'east',
  });

  const VALID_CARDINALS = new Set(['north', 'south', 'west', 'east']);
  const VALID_WARP_TRIGGERS = new Set(['door', 'step', 'directional']);

  function deepFreeze(obj) {
    if (!obj || typeof obj !== 'object') return obj;
    if (obj instanceof Set || obj instanceof Map) return obj;
    Object.freeze(obj);
    Object.keys(obj).forEach((key) => {
      const val = obj[key];
      if (val && typeof val === 'object' && !Object.isFrozen(val)) {
        deepFreeze(val);
      }
    });
    return obj;
  }

  function cloneJson(obj) {
    return obj === undefined || obj === null ? obj : JSON.parse(JSON.stringify(obj));
  }

  // Compile tilesets into fast lookup Sets while preserving immutability.
  const compiledTilesets = new Map();
  if (MapDefs && MapDefs.TILESETS) {
    Object.values(MapDefs.TILESETS).forEach((ts) => {
      compiledTilesets.set(ts.id, Object.freeze({
        ...ts,
        solidSet: new Set(ts.solidTiles || []),
        encounterSet: new Set(ts.encounterTiles || []),
        counterSet: new Set(ts.counterTiles || []),
      }));
    });
  }

  const LEGACY_MAP_ALIASES = (MapDefs && MapDefs.LEGACY_MAP_ALIASES) || Object.freeze({});
  const DEFAULT_MAP_ID = (MapDefs && MapDefs.DEFAULT_MAP_ID) || 'alameda';
  const DEFAULT_HEAL_LOCATION = (MapDefs && MapDefs.DEFAULT_HEAL_LOCATION) || Object.freeze({
    mapId: DEFAULT_MAP_ID,
    x: 4,
    y: 6,
    dir: 'down',
  });

  const registry = new Map();

  function getTileset(tilesetId) {
    return compiledTilesets.get(tilesetId) || compiledTilesets.get('overworld') || null;
  }

  function normalizeMapDefinition(rawDef) {
    if (!rawDef || typeof rawDef !== 'object') {
      throw new Error('Definición de mapa inválida');
    }
    if (!rawDef.id || typeof rawDef.id !== 'string') {
      throw new Error('Todo mapa requiere un id de texto');
    }
    if (!Array.isArray(rawDef.rows) || rawDef.rows.length === 0) {
      throw new Error(`El mapa "${rawDef.id}" no tiene filas (rows)`);
    }

    const height = rawDef.height !== undefined ? rawDef.height : rawDef.rows.length;
    const width = rawDef.width !== undefined ? rawDef.width : rawDef.rows[0].length;
    if (rawDef.rows.length !== height) {
      throw new Error(`El mapa "${rawDef.id}" declara height=${height}, pero tiene ${rawDef.rows.length} filas`);
    }
    for (let y = 0; y < rawDef.rows.length; y++) {
      if (typeof rawDef.rows[y] !== 'string' || rawDef.rows[y].length !== width) {
        throw new Error(`La fila ${y} del mapa "${rawDef.id}" no coincide con width=${width}`);
      }
    }

    const tileset = getTileset(rawDef.tileset || 'overworld');
    if (!tileset) {
      throw new Error(`Tileset desconocido "${rawDef.tileset}" en el mapa "${rawDef.id}"`);
    }

    const copy = cloneJson(rawDef);
    const warps = (copy.warps || []).map((w, idx) => ({
      id: w.id !== undefined ? w.id : idx,
      x: w.x,
      y: w.y,
      destMap: w.destMap,
      destWarpId: w.destWarpId !== undefined ? w.destWarpId : null,
      destX: w.destX !== undefined ? w.destX : null,
      destY: w.destY !== undefined ? w.destY : null,
      destDir: w.destDir || null,
      trigger: w.trigger || 'step',
      approachDir: w.approachDir || null,
      exitDir: w.exitDir || null,
      arrival: w.arrival ? { dx: w.arrival.dx || 0, dy: w.arrival.dy || 0, dir: w.arrival.dir || 'down' } : { dx: 0, dy: 0, dir: 'down' },
      transition: w.transition || 'fade',
      sfx: w.sfx || 'door',
    }));

    const connections = (copy.connections || []).map((c) => ({
      direction: c.direction,
      offset: Number(c.offset || 0),
      destMap: c.destMap,
      transition: c.transition || 'seamless',
    }));

    const lampSet = new Set((copy.lamps || []).map((l) => `${l.x},${l.y}`));
    const apronSet = new Set();
    (copy.overlays || []).forEach((ov) => {
      if (ov.kind === 'pokecenter_facade' && Array.isArray(ov.apronTiles)) {
        ov.apronTiles.forEach((pt) => apronSet.add(`${pt.x},${pt.y}`));
      }
    });

    const solidSet = copy.solidTiles ? new Set(copy.solidTiles) : tileset.solidSet;
    const encounterSet = copy.encounterTiles ? new Set(copy.encounterTiles) : tileset.encounterSet;
    const counterSet = copy.counterTiles ? new Set(copy.counterTiles) : tileset.counterSet;

    const mapObj = {
      id: copy.id,
      group: copy.group !== undefined ? copy.group : 0,
      mapNum: copy.mapNum !== undefined ? copy.mapNum : 0,
      name: copy.name || copy.id,
      mapType: copy.mapType || 'town',
      tileset: tileset.id,
      music: copy.music || copy.id,
      weather: copy.weather || 'none',
      flags: {
        allowRunning: copy.flags && copy.flags.allowRunning !== undefined ? !!copy.flags.allowRunning : true,
        allowCycling: copy.flags && copy.flags.allowCycling !== undefined ? !!copy.flags.allowCycling : false,
        allowEscaping: copy.flags && copy.flags.allowEscaping !== undefined ? !!copy.flags.allowEscaping : false,
        showMapName: copy.flags && copy.flags.showMapName !== undefined ? !!copy.flags.showMapName : true,
      },
      width,
      height,
      borderTile: copy.borderTile || (tileset.rendererKind === 'interior' ? '#' : 'T'),
      rows: copy.rows,
      camera: copy.camera || null,
      defaultSpawn: copy.defaultSpawn || null,
      healLocation: copy.healLocation || null,
      connections,
      warps,
      npcs: copy.npcs || [],
      bgEvents: copy.bgEvents || [],
      encounters: {
        enabled: !!(copy.encounters && copy.encounters.enabled),
        rate: copy.encounters && copy.encounters.rate !== undefined ? Number(copy.encounters.rate) : 0.10,
        table: (copy.encounters && copy.encounters.table) || null,
      },
      decorations: copy.decorations || [],
      lamps: copy.lamps || [],
      overlays: copy.overlays || [],
      // Compiled fast lookup tables (read-only internal indexes)
      solidSet,
      encounterSet,
      counterSet,
      lampSet,
      apronSet,
    };

    return deepFreeze(mapObj);
  }

  function registerMap(mapDef) {
    const normalized = normalizeMapDefinition(mapDef);
    registry.set(normalized.id, normalized);
    return normalized;
  }

  function unregisterMap(mapId) {
    return registry.delete(mapId);
  }

  function resolveMapId(rawId) {
    if (!rawId || typeof rawId !== 'string') return DEFAULT_MAP_ID;
    const aliased = LEGACY_MAP_ALIASES[rawId] || rawId;
    if (registry.has(aliased)) return aliased;
    return DEFAULT_MAP_ID;
  }

  function hasMap(mapId) {
    if (!mapId || typeof mapId !== 'string') return false;
    return registry.has(LEGACY_MAP_ALIASES[mapId] || mapId);
  }

  function getMap(mapId) {
    return registry.get(resolveMapId(mapId)) || null;
  }

  function listMapIds() {
    return Array.from(registry.keys());
  }

  function getMapDimensions(mapId) {
    const map = getMap(mapId);
    if (!map) return { width: 0, height: 0 };
    return { width: map.width, height: map.height };
  }

  function isInsideBounds(mapId, x, y) {
    const map = getMap(mapId);
    if (!map) return false;
    return x >= 0 && x < map.width && y >= 0 && y < map.height;
  }

  function normalizeCardinal(dirOrCardinal) {
    if (VALID_CARDINALS.has(dirOrCardinal)) return dirOrCardinal;
    return DIR_TO_CARDINAL[dirOrCardinal] || null;
  }

  function getConnection(mapId, dirOrCardinal) {
    const map = getMap(mapId);
    const cardinal = normalizeCardinal(dirOrCardinal);
    if (!map || !cardinal) return null;
    return map.connections.find((c) => c.direction === cardinal) || null;
  }

  function hasConnection(mapId, dirOrCardinal) {
    return getConnection(mapId, dirOrCardinal) !== null;
  }

  /**
   * Samples a tile at (x, y) in mapId's coordinate space.
   * If (x, y) lies outside mapId's bounds, checks FireRed map connections so
   * bordering outdoor maps render and auto-tile seamlessly across edges.
   */
  function getTileSample(mapId, x, y) {
    const map = getMap(mapId);
    if (!map) return { map: null, tile: 'T', tx: x, ty: y };

    if (x >= 0 && x < map.width && y >= 0 && y < map.height) {
      return { map, tile: map.rows[y][x], tx: x, ty: y };
    }

    // Check north/south/west/east connected map if crossing a single edge.
    let conn = null;
    let cx = x;
    let cy = y;
    if (y < 0) {
      conn = getConnection(map.id, 'north');
      if (conn) {
        const dest = registry.get(conn.destMap);
        if (dest) {
          cx = x - conn.offset;
          cy = dest.height + y;
          if (cx >= 0 && cx < dest.width && cy >= 0 && cy < dest.height) {
            return { map: dest, tile: dest.rows[cy][cx], tx: cx, ty: cy };
          }
        }
      }
    } else if (y >= map.height) {
      conn = getConnection(map.id, 'south');
      if (conn) {
        const dest = registry.get(conn.destMap);
        if (dest) {
          cx = x - conn.offset;
          cy = y - map.height;
          if (cx >= 0 && cx < dest.width && cy >= 0 && cy < dest.height) {
            return { map: dest, tile: dest.rows[cy][cx], tx: cx, ty: cy };
          }
        }
      }
    } else if (x < 0) {
      conn = getConnection(map.id, 'west');
      if (conn) {
        const dest = registry.get(conn.destMap);
        if (dest) {
          cx = dest.width + x;
          cy = y - conn.offset;
          if (cx >= 0 && cx < dest.width && cy >= 0 && cy < dest.height) {
            return { map: dest, tile: dest.rows[cy][cx], tx: cx, ty: cy };
          }
        }
      }
    } else if (x >= map.width) {
      conn = getConnection(map.id, 'east');
      if (conn) {
        const dest = registry.get(conn.destMap);
        if (dest) {
          cx = x - map.width;
          cy = y - conn.offset;
          if (cx >= 0 && cx < dest.width && cy >= 0 && cy < dest.height) {
            return { map: dest, tile: dest.rows[cy][cx], tx: cx, ty: cy };
          }
        }
      }
    }

    return { map, tile: map.borderTile, tx: x, ty: y };
  }

  function getMapTile(mapId, x, y) {
    return getTileSample(mapId, x, y).tile;
  }

  function createMapNpcInstances(mapId) {
    const map = getMap(mapId);
    if (!map) return [];
    return map.npcs.map((tpl) => ({
      ...tpl,
      spawnX: tpl.x,
      spawnY: tpl.y,
      vx: tpl.x,
      vy: tpl.y,
      stepFrame: 0,
      targetX: null,
      targetY: null,
      exclaimUntil: 0,
    }));
  }

  function getMapNpcAt(mapId, x, y, runtimeNpcs) {
    const list = Array.isArray(runtimeNpcs) ? runtimeNpcs : (getMap(mapId) ? getMap(mapId).npcs : []);
    return list.find((npc) => npc.x === x && npc.y === y) || null;
  }

  function isNpcOccupyingOrTargeting(npcList, x, y) {
    return npcList.some(
      (npc) =>
        (npc.x === x && npc.y === y) ||
        (npc.targetX === x && npc.targetY === y)
    );
  }

  function isMapWalkable(mapId, x, y, runtimeNpcs) {
    const map = getMap(mapId);
    if (!map) return false;
    if (!isInsideBounds(map.id, x, y)) return false;
    const tile = map.rows[y][x];
    if (map.solidSet.has(tile)) return false;
    const list = Array.isArray(runtimeNpcs) ? runtimeNpcs : map.npcs;
    if (isNpcOccupyingOrTargeting(list, x, y)) return false;
    return true;
  }

  function isEncounterTile(mapId, x, y) {
    const map = getMap(mapId);
    if (!map || !map.encounters.enabled) return false;
    if (!isInsideBounds(map.id, x, y)) return false;
    return map.encounterSet.has(map.rows[y][x]);
  }

  function getWarpAt(mapId, x, y) {
    const map = getMap(mapId);
    if (!map) return null;
    return map.warps.find((w) => w.x === x && w.y === y) || null;
  }

  function getWarpById(mapId, warpId) {
    const map = getMap(mapId);
    if (!map) return null;
    return map.warps.find((w) => w.id === warpId) || null;
  }

  /**
   * Resolves a FireRed-style warp event to its concrete destination coordinates:
   * - If destWarpId is specified, looks up the matching warp on destMap and applies
   *   that destination warp's arrival offset/dir (e.g., exterior door lands 1 tile down
   *   facing down; interior doorway lands 1 tile up facing up).
   * - Otherwise falls back to raw destX/destY/destDir (FireRed WARP_ID_NONE behavior).
   */
  function resolveWarpDestination(warp) {
    if (!warp || !warp.destMap) return null;
    const destMap = registry.get(LEGACY_MAP_ALIASES[warp.destMap] || warp.destMap);
    if (!destMap) return null;

    if (warp.destWarpId !== null && warp.destWarpId !== undefined) {
      const destWarp = getWarpById(destMap.id, warp.destWarpId);
      if (!destWarp) return null;
      const arrival = destWarp.arrival || { dx: 0, dy: 0, dir: 'down' };
      return {
        mapId: destMap.id,
        x: destWarp.x + (arrival.dx || 0),
        y: destWarp.y + (arrival.dy || 0),
        dir: warp.destDir || arrival.dir || 'down',
        transition: warp.transition || 'fade',
        sfx: warp.sfx || 'door',
        destWarp,
      };
    }

    if (typeof warp.destX === 'number' && typeof warp.destY === 'number') {
      return {
        mapId: destMap.id,
        x: warp.destX,
        y: warp.destY,
        dir: warp.destDir || 'down',
        transition: warp.transition || 'fade',
        sfx: warp.sfx || 'door',
        destWarp: null,
      };
    }

    return null;
  }

  /**
   * Resolves stepping out of mapId's bounds into a connected neighbor map
   * using FireRed's exact offset semantics:
   *   north: destX = nx - conn.offset, destY = destMap.height - 1
   *   south: destX = nx - conn.offset, destY = 0
   *   west:  destX = destMap.width - 1, destY = ny - conn.offset
   *   east:  destX = 0, destY = ny - conn.offset
   */
  function resolveConnectionStep(mapId, nx, ny, dir) {
    const map = getMap(mapId);
    if (!map) return null;

    let cardinal = null;
    if (ny < 0) cardinal = 'north';
    else if (ny >= map.height) cardinal = 'south';
    else if (nx < 0) cardinal = 'west';
    else if (nx >= map.width) cardinal = 'east';
    else return null;

    const conn = getConnection(map.id, cardinal);
    if (!conn) return null;
    const destMap = registry.get(conn.destMap);
    if (!destMap) return null;

    let destX = 0;
    let destY = 0;
    if (cardinal === 'north') {
      destX = nx - conn.offset;
      destY = destMap.height - 1;
    } else if (cardinal === 'south') {
      destX = nx - conn.offset;
      destY = 0;
    } else if (cardinal === 'west') {
      destX = destMap.width - 1;
      destY = ny - conn.offset;
    } else {
      destX = 0;
      destY = ny - conn.offset;
    }

    if (!isInsideBounds(destMap.id, destX, destY) || !isMapWalkable(destMap.id, destX, destY)) {
      return { blocked: true, reason: 'connection_blocked', destMap: destMap.id, x: destX, y: destY };
    }

    return {
      blocked: false,
      destMap: destMap.id,
      x: destX,
      y: destY,
      dir,
      transition: conn.transition || 'seamless',
    };
  }

  /**
   * Pure FireRed step decision for any registered map:
   * 1. Directional exit warp on the current tile (e.g., south-arrow mat).
   * 2. Out-of-bounds edge connection to a neighboring map.
   * 3. Door warp on the target tile (walk into solid building door).
   * 4. Normal walkable tile step (carrying any 'step' warp to trigger on arrival).
   * 5. Blocked (solid tile, NPC, or closed border).
   */
  function resolveStep(mapId, pos, dir, runtimeNpcs) {
    const map = getMap(mapId);
    const vec = DIR_VECTORS[dir];
    if (!map || !pos || !vec) return { kind: 'blocked', reason: 'invalid' };

    const curWarp = getWarpAt(map.id, pos.x, pos.y);
    if (curWarp && curWarp.trigger === 'directional' && curWarp.exitDir === dir) {
      const destination = resolveWarpDestination(curWarp);
      if (destination) return { kind: 'warp', warp: curWarp, destination };
    }

    const nx = pos.x + vec.dx;
    const ny = pos.y + vec.dy;

    if (!isInsideBounds(map.id, nx, ny)) {
      const conn = resolveConnectionStep(map.id, nx, ny, dir);
      if (!conn || conn.blocked) {
        return { kind: 'blocked', reason: conn ? conn.reason : 'border', x: nx, y: ny };
      }
      return {
        kind: 'connection',
        from: { x: pos.x, y: pos.y },
        to: { x: nx, y: ny },
        connection: conn,
      };
    }

    const targetWarp = getWarpAt(map.id, nx, ny);
    if (
      targetWarp &&
      targetWarp.trigger === 'door' &&
      (!targetWarp.approachDir || targetWarp.approachDir === dir)
    ) {
      const destination = resolveWarpDestination(targetWarp);
      if (destination) return { kind: 'warp', warp: targetWarp, destination };
    }

    if (!isMapWalkable(map.id, nx, ny, runtimeNpcs)) {
      return { kind: 'blocked', reason: 'solid_or_npc', x: nx, y: ny };
    }

    const onArriveWarp = targetWarp && targetWarp.trigger === 'step' ? targetWarp : null;
    return {
      kind: 'step',
      from: { x: pos.x, y: pos.y },
      to: { x: nx, y: ny },
      onArriveWarp,
    };
  }

  function getFacingCoords(pos) {
    const vec = DIR_VECTORS[pos.dir] || DIR_VECTORS.down;
    return { x: pos.x + vec.dx, y: pos.y + vec.dy };
  }

  function getBgEventAt(mapId, x, y) {
    const map = getMap(mapId);
    if (!map) return null;
    return map.bgEvents.find((ev) => ev.x === x && ev.y === y) || null;
  }

  function getMapInteractionTarget(mapId, pos, runtimeNpcs) {
    const map = getMap(mapId);
    if (!map || !pos) return null;
    const vec = DIR_VECTORS[pos.dir] || DIR_VECTORS.down;
    const fx = pos.x + vec.dx;
    const fy = pos.y + vec.dy;

    // 1. Direct NPC in front of the player
    const npc = getMapNpcAt(map.id, fx, fy, runtimeNpcs);
    if (npc) {
      const kind = npc.role === 'centerHealer' ? 'centerHealer' : 'npc';
      return { kind, npc, x: fx, y: fy };
    }

    if (!isInsideBounds(map.id, fx, fy)) return null;

    // 2. FireRed MB_COUNTER: talk to an NPC standing immediately behind a counter tile
    const tile = map.rows[fy][fx];
    if (map.counterSet.has(tile)) {
      const bx = fx + vec.dx;
      const by = fy + vec.dy;
      const behind = getMapNpcAt(map.id, bx, by, runtimeNpcs);
      if (behind) {
        const kind = behind.role === 'centerHealer' ? 'centerHealer' : 'npc';
        return { kind, npc: behind, x: bx, y: by };
      }
    }

    // 3. Door warp in front of the player (allows pressing A at a door in addition to walking in)
    const warp = getWarpAt(map.id, fx, fy);
    if (warp && warp.trigger === 'door' && (!warp.approachDir || warp.approachDir === pos.dir)) {
      return { kind: 'warp', warp, x: fx, y: fy };
    }

    // 4. Coordinate-specific background event (signs, plaques, landmarks)
    const bgEvent = getBgEventAt(map.id, fx, fy);
    if (bgEvent) {
      return {
        kind: bgEvent.kind || 'sign',
        speaker: bgEvent.speaker || '',
        text: bgEvent.text || '',
        x: fx,
        y: fy,
      };
    }

    // 5. Tileset-level default tile interaction (e.g. fountain, generic sign)
    const tileset = getTileset(map.tileset);
    const tileInfo = tileset && tileset.tileInteractions ? tileset.tileInteractions[tile] : null;
    if (tileInfo) {
      return {
        kind: tileInfo.kind,
        speaker: tileInfo.speaker || '',
        text: tileInfo.text || '',
        x: fx,
        y: fy,
      };
    }

    return null;
  }

  function getMapDefaultSpawn(mapId) {
    const map = getMap(mapId);
    if (!map) return { x: 0, y: 0, dir: 'down' };
    if (map.defaultSpawn) return { ...map.defaultSpawn };
    if (map.warps.length > 0) {
      const w = map.warps[0];
      const arr = w.arrival || { dx: 0, dy: 0, dir: 'down' };
      return { x: w.x + (arr.dx || 0), y: w.y + (arr.dy || 0), dir: arr.dir || 'down' };
    }
    return { x: Math.floor(map.width / 2), y: Math.floor(map.height / 2), dir: 'down' };
  }

  function getHealLocation(mapId) {
    const map = mapId ? getMap(mapId) : null;
    if (map && map.healLocation && hasMap(map.healLocation.mapId)) {
      return { ...map.healLocation };
    }
    return { ...DEFAULT_HEAL_LOCATION };
  }

  /**
   * Validates referential and geometric integrity across all registered maps:
   * dimensions, tilesets, warp coordinates/targets/landings, connections, spawns.
   */
  function validateRegistry() {
    const errors = [];

    for (const map of registry.values()) {
      if (!compiledTilesets.has(map.tileset)) {
        errors.push(`[${map.id}] tileset desconocido: ${map.tileset}`);
      }
      if (map.rows.length !== map.height) {
        errors.push(`[${map.id}] height=${map.height} no coincide con rows.length=${map.rows.length}`);
      }
      for (let y = 0; y < map.rows.length; y++) {
        if (map.rows[y].length !== map.width) {
          errors.push(`[${map.id}] fila ${y} tiene longitud ${map.rows[y].length} != width=${map.width}`);
        }
      }

      const warpIds = new Set();
      for (const warp of map.warps) {
        if (warpIds.has(warp.id)) {
          errors.push(`[${map.id}] warp id duplicado: ${warp.id}`);
        }
        warpIds.add(warp.id);

        if (!VALID_WARP_TRIGGERS.has(warp.trigger)) {
          errors.push(`[${map.id}] warp ${warp.id} tiene trigger inválido: ${warp.trigger}`);
        }
        if (!isInsideBounds(map.id, warp.x, warp.y)) {
          errors.push(`[${map.id}] warp ${warp.id} fuera de límites en (${warp.x},${warp.y})`);
        } else if (warp.trigger === 'step' && map.solidSet.has(map.rows[warp.y][warp.x])) {
          errors.push(`[${map.id}] warp 'step' ${warp.id} está sobre baldosa sólida en (${warp.x},${warp.y})`);
        }

        const dest = resolveWarpDestination(warp);
        if (!dest) {
          errors.push(`[${map.id}] warp ${warp.id} apunta a destino inválido (${warp.destMap}#${warp.destWarpId})`);
        } else {
          if (!isInsideBounds(dest.mapId, dest.x, dest.y)) {
            errors.push(`[${map.id}] warp ${warp.id} aterriza fuera de límites en ${dest.mapId} (${dest.x},${dest.y})`);
          } else if (!isMapWalkable(dest.mapId, dest.x, dest.y)) {
            errors.push(`[${map.id}] warp ${warp.id} aterriza en baldosa bloqueada en ${dest.mapId} (${dest.x},${dest.y})`);
          }
        }
      }

      for (const conn of map.connections) {
        if (!VALID_CARDINALS.has(conn.direction)) {
          errors.push(`[${map.id}] conexión con dirección inválida: ${conn.direction}`);
        }
        if (!Number.isFinite(conn.offset)) {
          errors.push(`[${map.id}] conexión ${conn.direction} tiene offset no numérico`);
        }
        if (!registry.has(conn.destMap)) {
          errors.push(`[${map.id}] conexión ${conn.direction} apunta a mapa inexistente: ${conn.destMap}`);
        }
      }

      if (map.defaultSpawn) {
        const sp = map.defaultSpawn;
        if (!isMapWalkable(map.id, sp.x, sp.y)) {
          errors.push(`[${map.id}] defaultSpawn (${sp.x},${sp.y}) no es caminable`);
        }
      }

      if (map.healLocation) {
        const hl = map.healLocation;
        if (!registry.has(hl.mapId) || !isMapWalkable(hl.mapId, hl.x, hl.y)) {
          errors.push(`[${map.id}] healLocation ${hl.mapId} (${hl.x},${hl.y}) no es válido`);
        }
      }
    }

    return { ok: errors.length === 0, errors };
  }

  // Register all built-in Redondela maps from MapDefs.
  if (MapDefs && Array.isArray(MapDefs.MAPS)) {
    MapDefs.MAPS.forEach((def) => registerMap(def));
  }

  // ---- Backwards-compatible helpers for callers targeting Alameda / PokéCenter directly ----
  const alamedaMap = getMap('alameda');
  const centerMap = getMap('alameda_pokecenter');

  function getMapWidth(mapId) {
    return getMapDimensions(mapId || 'alameda').width;
  }

  function getMapHeight(mapId) {
    return getMapDimensions(mapId || 'alameda').height;
  }

  function getTile(x, y) {
    return getMapTile('alameda', x, y);
  }

  function getNpcAt(x, y) {
    return getMapNpcAt('alameda', x, y);
  }

  function isWalkable(x, y) {
    return isMapWalkable('alameda', x, y);
  }

  function isTallGrass(x, y) {
    return isEncounterTile('alameda', x, y);
  }

  function getInteractionTarget(pos) {
    return getMapInteractionTarget('alameda', pos);
  }

  function getDefaultSpawn() {
    return getMapDefaultSpawn('alameda');
  }

  function getPokeCenterRespawn() {
    const hl = getHealLocation('alameda');
    return { x: hl.x, y: hl.y, dir: hl.dir };
  }

  function getCenterWidth() {
    return getMapDimensions('alameda_pokecenter').width;
  }

  function getCenterHeight() {
    return getMapDimensions('alameda_pokecenter').height;
  }

  function getCenterTile(x, y) {
    return getMapTile('alameda_pokecenter', x, y);
  }

  function getCenterNpcAt(x, y) {
    return getMapNpcAt('alameda_pokecenter', x, y);
  }

  function isCenterWalkable(x, y) {
    return isMapWalkable('alameda_pokecenter', x, y);
  }

  function getCenterInteractionTarget(pos) {
    return getMapInteractionTarget('alameda_pokecenter', pos);
  }

  function getCenterSpawn() {
    return getMapDefaultSpawn('alameda_pokecenter');
  }

  function getCenterExitTile() {
    const w = getWarpById('alameda_pokecenter', 0);
    return w ? { x: w.x, y: w.y } : { x: 7, y: 9 };
  }

  PokeRedondela.World = Object.freeze({
    // FireRed Map Registry & Navigation Engine API
    DEFAULT_MAP_ID,
    LEGACY_MAP_ALIASES,
    DIR_VECTORS,
    OPPOSITE_DIR,
    DIR_TO_CARDINAL,
    registerMap,
    unregisterMap,
    hasMap,
    getMap,
    resolveMapId,
    listMapIds,
    getTileset,
    getMapDimensions,
    isInsideBounds,
    getTileSample,
    getMapTile,
    createMapNpcInstances,
    getMapNpcAt,
    isMapWalkable,
    isEncounterTile,
    getWarpAt,
    getWarpById,
    resolveWarpDestination,
    getConnection,
    hasConnection,
    resolveConnectionStep,
    resolveStep,
    getFacingCoords,
    getBgEventAt,
    getMapInteractionTarget,
    getMapDefaultSpawn,
    getHealLocation,
    validateRegistry,

    // Legacy compatibility exports
    MAP_ROWS: alamedaMap ? alamedaMap.rows : [],
    NPCS: alamedaMap ? alamedaMap.npcs : [],
    CENTER_ROWS: centerMap ? centerMap.rows : [],
    CENTER_NPCS: centerMap ? centerMap.npcs : [],
    WORLD_POKEMON: alamedaMap ? alamedaMap.decorations : [],
    getMapWidth,
    getMapHeight,
    getTile,
    getNpcAt,
    isWalkable,
    isTallGrass,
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
