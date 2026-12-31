(function (global) {
  'use strict';

  const PokeRedondela = global.PokeRedondela || (global.PokeRedondela = {});

  const TYPE_CHART = Object.freeze({
    planta:    { fuego: 0.5, planta: 0.5, agua: 2, volador: 0.5, bicho: 0.5, veneno: 0.5 },
    fuego:     { fuego: 0.5, agua: 0.5, planta: 2, bicho: 2 },
    agua:      { fuego: 2, agua: 0.5, planta: 0.5 },
    electrico: { agua: 2, volador: 2, electrico: 0.5, planta: 0.5 },
    normal:    {},
    volador:   { planta: 2, bicho: 2, electrico: 0.5 },
    bicho:     { planta: 2, fuego: 0.5, volador: 0.5, veneno: 0.5 },
    veneno:    { planta: 2, veneno: 0.5 },
  });

  const TYPE_LABELS = Object.freeze({
    planta: 'Planta',
    fuego: 'Fuego',
    agua: 'Agua',
    electrico: 'Eléctrico',
    normal: 'Normal',
    volador: 'Volador',
    bicho: 'Bicho',
    veneno: 'Veneno',
  });

  const MOVES = Object.freeze({
    placaje: {
      id: 'placaje', name: 'Placaje', type: 'normal', category: 'damage',
      power: 40, accuracy: 100, maxPp: 35, desc: 'Embiste con fuerza al rival.',
    },
    aranazo: {
      id: 'aranazo', name: 'Arañazo', type: 'normal', category: 'damage',
      power: 40, accuracy: 100, maxPp: 35, desc: 'Araña con garras afiladas.',
    },
    ataque_rapido: {
      id: 'ataque_rapido', name: 'At. Rápido', type: 'normal', category: 'damage',
      power: 40, accuracy: 100, maxPp: 30, priority: 1, desc: 'Ataca primero a gran velocidad.',
    },
    mordisco: {
      id: 'mordisco', name: 'Mordisco', type: 'normal', category: 'damage',
      power: 55, accuracy: 100, maxPp: 25, desc: 'Fuerte dentellada al objetivo.',
    },
    latigo_cepa: {
      id: 'latigo_cepa', name: 'Látigo Cepa', type: 'planta', category: 'damage',
      power: 45, accuracy: 100, maxPp: 25, desc: 'Azota con lianas flexibles.',
    },
    absorber: {
      id: 'absorber', name: 'Absorber', type: 'planta', category: 'damage',
      power: 35, accuracy: 100, maxPp: 20, drain: 0.5, desc: 'Recupera la mitad del daño infligido.',
    },
    hoja_afilada: {
      id: 'hoja_afilada', name: 'Hoja Afilada', type: 'planta', category: 'damage',
      power: 55, accuracy: 95, maxPp: 20, desc: 'Lanza hojas cortantes al rival.',
    },
    ascuas: {
      id: 'ascuas', name: 'Ascuas', type: 'fuego', category: 'damage',
      power: 45, accuracy: 100, maxPp: 25, burnChance: 0.1, desc: 'Lanza pequeñas llamas ardientes. Puede quemar al rival.',
    },
    giro_fuego: {
      id: 'giro_fuego', name: 'Llamarada', type: 'fuego', category: 'damage',
      power: 60, accuracy: 90, maxPp: 15, burnChance: 0.1, desc: 'Ráfaga intensa de fuego. Puede quemar al rival.',
    },
    pistola_agua: {
      id: 'pistola_agua', name: 'Pistola Agua', type: 'agua', category: 'damage',
      power: 45, accuracy: 100, maxPp: 25, desc: 'Dispara un chorro de agua a presión.',
    },
    burbuja: {
      id: 'burbuja', name: 'Burbuja', type: 'agua', category: 'damage',
      power: 40, accuracy: 100, maxPp: 30, statDrop: { stat: 'spd', chance: 0.3 }, desc: 'Burbujas que pueden frenar al rival.',
    },
    impactrueno: {
      id: 'impactrueno', name: 'Impactrueno', type: 'electrico', category: 'damage',
      power: 45, accuracy: 100, maxPp: 30, paralyzeChance: 0.15, desc: 'Descarga eléctrica que puede paralizar.',
    },
    chispa: {
      id: 'chispa', name: 'Chispa', type: 'electrico', category: 'damage',
      power: 60, accuracy: 95, maxPp: 15, paralyzeChance: 0.2, desc: 'Placaje electrificado de alto voltaje.',
    },
    onda_trueno: {
      id: 'onda_trueno', name: 'Onda Trueno', type: 'electrico', category: 'status',
      power: 0, accuracy: 90, maxPp: 20, statusEffect: 'par', desc: 'Paraliza al rival con electricidad.',
    },
    tornado: {
      id: 'tornado', name: 'Tornado', type: 'volador', category: 'damage',
      power: 45, accuracy: 100, maxPp: 30, desc: 'Levanta una ráfaga de viento.',
    },
    ataque_ala: {
      id: 'ataque_ala', name: 'Ataque Ala', type: 'volador', category: 'damage',
      power: 55, accuracy: 100, maxPp: 25, desc: 'Golpea con las alas desplegadas.',
    },
    picadura: {
      id: 'picadura', name: 'Picadura', type: 'bicho', category: 'damage',
      power: 40, accuracy: 100, maxPp: 25, desc: 'Muerde con rapidez al rival.',
    },
    acido: {
      id: 'acido', name: 'Ácido', type: 'veneno', category: 'damage',
      power: 45, accuracy: 100, maxPp: 25, desc: 'Rocía ácido corrosivo al rival.',
    },
    grunido: {
      id: 'grunido', name: 'Gruñido', type: 'normal', category: 'status',
      power: 0, accuracy: 100, maxPp: 35, targetStat: { target: 'enemy', stat: 'atk', delta: -1 }, desc: 'Reduce el Ataque del rival.',
    },
    malicioso: {
      id: 'malicioso', name: 'Malicioso', type: 'normal', category: 'status',
      power: 0, accuracy: 100, maxPp: 30, targetStat: { target: 'enemy', stat: 'def', delta: -1 }, desc: 'Reduce la Defensa del rival.',
    },
    refugio: {
      id: 'refugio', name: 'Refugio', type: 'agua', category: 'status',
      power: 0, accuracy: 100, maxPp: 30, targetStat: { target: 'self', stat: 'def', delta: 1 }, desc: 'Sube la Defensa del usuario.',
    },
    disparo_demora: {
      id: 'disparo_demora', name: 'Disp. Demora', type: 'bicho', category: 'status',
      power: 0, accuracy: 95, maxPp: 30, targetStat: { target: 'enemy', stat: 'spd', delta: -1 }, desc: 'Envuelve en seda y reduce Velocidad.',
    },
    fortaleza: {
      id: 'fortaleza', name: 'Fortaleza', type: 'normal', category: 'status',
      power: 0, accuracy: 100, maxPp: 30, targetStat: { target: 'self', stat: 'def', delta: 1 }, desc: 'Endurece el cuerpo para subir Defensa.',
    },
  });

  const SPECIES = Object.freeze({
    bulbasaur: {
      id: 'bulbasaur', name: 'Bulbasaur', types: ['planta', 'veneno'],
      base: { hp: 45, atk: 49, def: 49, spd: 45 },
      catchRate: 45, baseExp: 64, evolvesTo: 'ivysaur', evolveLevel: 16,
      moves: ['placaje', 'latigo_cepa', 'absorber', 'grunido'],
    },
    ivysaur: {
      id: 'ivysaur', name: 'Ivysaur', types: ['planta', 'veneno'],
      base: { hp: 60, atk: 62, def: 63, spd: 60 },
      catchRate: 45, baseExp: 112,
      moves: ['hoja_afilada', 'latigo_cepa', 'absorber', 'acido'],
    },
    charmander: {
      id: 'charmander', name: 'Charmander', types: ['fuego'],
      base: { hp: 39, atk: 52, def: 43, spd: 65 },
      catchRate: 45, baseExp: 64, evolvesTo: 'charmeleon', evolveLevel: 16,
      moves: ['aranazo', 'ascuas', 'malicioso', 'giro_fuego'],
    },
    charmeleon: {
      id: 'charmeleon', name: 'Charmeleon', types: ['fuego'],
      base: { hp: 58, atk: 66, def: 58, spd: 80 },
      catchRate: 45, baseExp: 115,
      moves: ['aranazo', 'ascuas', 'giro_fuego', 'mordisco'],
    },
    squirtle: {
      id: 'squirtle', name: 'Squirtle', types: ['agua'],
      base: { hp: 44, atk: 48, def: 65, spd: 43 },
      catchRate: 45, baseExp: 64, evolvesTo: 'wartortle', evolveLevel: 16,
      moves: ['placaje', 'pistola_agua', 'burbuja', 'refugio'],
    },
    wartortle: {
      id: 'wartortle', name: 'Wartortle', types: ['agua'],
      base: { hp: 59, atk: 63, def: 80, spd: 58 },
      catchRate: 45, baseExp: 115,
      moves: ['mordisco', 'pistola_agua', 'burbuja', 'refugio'],
    },
    pidgey: {
      id: 'pidgey', name: 'Pidgey', types: ['normal', 'volador'],
      base: { hp: 40, atk: 45, def: 40, spd: 56 },
      catchRate: 255, baseExp: 55, evolvesTo: 'pidgeotto', evolveLevel: 14,
      moves: ['placaje', 'tornado', 'ataque_rapido', 'grunido'],
    },
    pidgeotto: {
      id: 'pidgeotto', name: 'Pidgeotto', types: ['normal', 'volador'],
      base: { hp: 63, atk: 60, def: 55, spd: 71 },
      catchRate: 120, baseExp: 110,
      moves: ['ataque_ala', 'tornado', 'ataque_rapido', 'grunido'],
    },
    rattata: {
      id: 'rattata', name: 'Rattata', types: ['normal'],
      base: { hp: 30, atk: 56, def: 35, spd: 72 },
      catchRate: 255, baseExp: 57,
      moves: ['placaje', 'ataque_rapido', 'malicioso', 'mordisco'],
    },
    caterpie: {
      id: 'caterpie', name: 'Caterpie', types: ['bicho'],
      base: { hp: 45, atk: 30, def: 35, spd: 45 },
      catchRate: 255, baseExp: 53,
      moves: ['placaje', 'picadura', 'disparo_demora', 'fortaleza'],
    },
    oddish: {
      id: 'oddish', name: 'Oddish', types: ['planta', 'veneno'],
      base: { hp: 45, atk: 50, def: 55, spd: 30 },
      catchRate: 255, baseExp: 68,
      moves: ['absorber', 'acido', 'latigo_cepa', 'grunido'],
    },
    pikachu: {
      id: 'pikachu', name: 'Pikachu', types: ['electrico'],
      base: { hp: 35, atk: 58, def: 40, spd: 90 },
      catchRate: 160, baseExp: 88,
      moves: ['impactrueno', 'ataque_rapido', 'onda_trueno', 'chispa'],
    },
  });

  const TRAINERS = Object.freeze({
    kino: Object.freeze({ id: 'kino', name: 'Kino', theme: 'blue', label: 'Azul' }),
    clau: Object.freeze({ id: 'clau', name: 'Clau', theme: 'purple', label: 'Morado' }),
  });

  const WILD_TABLE = Object.freeze([
    { speciesId: 'pidgey', weight: 30 },
    { speciesId: 'rattata', weight: 28 },
    { speciesId: 'caterpie', weight: 20 },
    { speciesId: 'oddish', weight: 14 },
    { speciesId: 'pikachu', weight: 8 },
  ]);

  function expForLevel(level) {
    return Math.floor(Math.pow(level, 3) * 0.85);
  }

  function calcStats(speciesId, level) {
    const sp = SPECIES[speciesId];
    if (!sp) return { maxHp: 20, atk: 10, def: 10, spd: 10 };
    const maxHp = Math.floor(((sp.base.hp * 2) * level) / 100) + level + 10;
    const atk = Math.floor(((sp.base.atk * 2) * level) / 100) + 5;
    const def = Math.floor(((sp.base.def * 2) * level) / 100) + 5;
    const spd = Math.floor(((sp.base.spd * 2) * level) / 100) + 5;
    return { maxHp, atk, def, spd };
  }

  function createPokemon(speciesId, level) {
    const sp = SPECIES[speciesId];
    if (!sp) throw new Error('Especie desconocida: ' + speciesId);
    const stats = calcStats(speciesId, level);
    return {
      uid: speciesId + '_' + Date.now() + '_' + Math.floor(Math.random() * 10000),
      speciesId: sp.id,
      name: sp.name,
      types: [...sp.types],
      level,
      exp: expForLevel(level),
      nextLevelExp: expForLevel(level + 1),
      maxHp: stats.maxHp,
      hp: stats.maxHp,
      atk: stats.atk,
      def: stats.def,
      spd: stats.spd,
      status: null,
      moves: sp.moves.map((mId) => ({
        id: mId,
        pp: MOVES[mId].maxPp,
        maxPp: MOVES[mId].maxPp,
      })),
    };
  }

  function healPokemon(pokemon) {
    pokemon.hp = pokemon.maxHp;
    pokemon.status = null;
    pokemon.moves.forEach((m) => {
      const def = MOVES[m.id];
      m.pp = def ? def.maxPp : m.maxPp;
    });
    return pokemon;
  }

  function getTypeEffectiveness(moveType, defenderTypes) {
    const row = TYPE_CHART[moveType] || {};
    return defenderTypes.reduce((mult, defType) => {
      const factor = row[defType] !== undefined ? row[defType] : 1;
      return mult * factor;
    }, 1);
  }

  function rollWildEncounter() {
    const total = WILD_TABLE.reduce((acc, item) => acc + item.weight, 0);
    let r = Math.random() * total;
    let picked = WILD_TABLE[0].speciesId;
    for (const entry of WILD_TABLE) {
      r -= entry.weight;
      if (r <= 0) {
        picked = entry.speciesId;
        break;
      }
    }
    const level = 2 + Math.floor(Math.random() * 4); // Nv. 2 a 5
    return createPokemon(picked, level);
  }

  function getCounterStarter(starterId) {
    if (starterId === 'bulbasaur') return 'charmander';
    if (starterId === 'charmander') return 'squirtle';
    return 'bulbasaur';
  }

  function buildRivalTeam(starterId, rivalWins) {
    const wins = Math.max(0, Number(rivalWins || 0));
    const counter = getCounterStarter(starterId);
    const evolvedMap = { bulbasaur: 'ivysaur', charmander: 'charmeleon', squirtle: 'wartortle' };

    if (wins === 0) {
      return [createPokemon('pidgey', 5), createPokemon(counter, 6)];
    }
    if (wins === 1) {
      return [createPokemon('pidgey', 8), createPokemon('pikachu', 8), createPokemon(counter, 9)];
    }
    if (wins === 2) {
      return [
        createPokemon('pidgeotto', 11),
        createPokemon('oddish', 11),
        createPokemon('pikachu', 12),
        createPokemon(evolvedMap[counter], 13),
      ];
    }
    const baseLv = 13 + (wins - 2) * 3;
    return [
      createPokemon('pidgeotto', baseLv),
      createPokemon('oddish', baseLv),
      createPokemon('pikachu', baseLv + 1),
      createPokemon(evolvedMap[counter], baseLv + 2),
    ];
  }

  PokeRedondela.Data = Object.freeze({
    TYPE_CHART,
    TYPE_LABELS,
    MOVES,
    SPECIES,
    TRAINERS,
    WILD_TABLE,
    expForLevel,
    calcStats,
    createPokemon,
    healPokemon,
    getTypeEffectiveness,
    rollWildEncounter,
    buildRivalTeam,
  });
})(window);