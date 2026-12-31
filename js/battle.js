(function (global) {
  'use strict';

  const PokeRedondela = global.PokeRedondela || (global.PokeRedondela = {});
  const Data = PokeRedondela.Data;

  function createStages() {
    return { atk: 0, def: 0, spd: 0 };
  }

  function stageMultiplier(stage) {
    const clamped = Math.max(-6, Math.min(6, stage || 0));
    return clamped >= 0 ? (2 + clamped) / 2 : 2 / (2 - clamped);
  }

  // opts.forceCrit es un gancho solo para las pruebas (forzar un crítico).
  function computeDamage(attacker, defender, moveDef, atkStages, defStages, opts) {
    // Golpe crítico (Rojo Fuego): base 1/16, daño ×2, e ignora las bajadas
    // de Ataque propias y las subidas de Defensa enemigas.
    const isCrit = !!(opts && opts.forceCrit) || Math.random() < 1 / 16;
    const atkStage = isCrit ? Math.max(0, atkStages.atk) : atkStages.atk;
    const defStage = isCrit ? Math.min(0, defStages.def) : defStages.def;
    // La quemadura parte el Ataque por la mitad (Rojo Fuego).
    const burnMult = attacker.status === 'burn' ? 0.5 : 1;
    const effectiveAtk = attacker.atk * burnMult * stageMultiplier(atkStage);
    const effectiveDef = Math.max(1, defender.def * stageMultiplier(defStage));
    const levelFactor = (2 * attacker.level) / 5 + 2;
    let base = ((levelFactor * moveDef.power * (effectiveAtk / effectiveDef)) / 50) + 2;

    const stab = attacker.types.includes(moveDef.type) ? 1.5 : 1;
    const typeMult = Data.getTypeEffectiveness(moveDef.type, defender.types);
    const rand = 0.88 + Math.random() * 0.12;
    const damage = typeMult === 0 ? 0 : Math.max(1, Math.floor(base * stab * typeMult * rand * (isCrit ? 2 : 1)));

    return { damage, typeMult, stab, crit: isCrit };
  }

  function executeMove(attacker, defender, moveSlot, atkStages, defStages) {
    const moveDef = Data.MOVES[moveSlot.id];
    const events = [];

    if (!moveDef) return events;

    if (attacker.status === 'par' && Math.random() < 0.25) {
      events.push({ type: 'message', text: `${attacker.name} está paralizado y no se puede mover.` });
      return events;
    }

    if (moveSlot.pp > 0) moveSlot.pp -= 1;
    events.push({ type: 'message', text: `¡${attacker.name} usó ${moveDef.name}!` });

    if (Math.random() * 100 > moveDef.accuracy) {
      events.push({ type: 'message', text: `¡El ataque de ${attacker.name} falló!` });
      return events;
    }

    if (moveDef.category === 'status') {
      if (moveDef.statusEffect === 'par') {
        if (defender.status) {
          events.push({ type: 'message', text: `Pero ${defender.name} ya sufre un problema de estado.` });
        } else {
          defender.status = 'par';
          events.push({ type: 'status', target: defender, status: 'par' });
          events.push({ type: 'message', text: `¡${defender.name} ha quedado paralizado!` });
        }
        return events;
      }

      if (moveDef.targetStat) {
        const { target, stat, delta } = moveDef.targetStat;
        const stages = target === 'self' ? atkStages : defStages;
        const subject = target === 'self' ? attacker : defender;
        const prev = stages[stat];
        stages[stat] = Math.max(-6, Math.min(6, prev + delta));
        const statLabel = stat === 'atk' ? 'Ataque' : stat === 'def' ? 'Defensa' : 'Velocidad';
        if (stages[stat] === prev) {
          events.push({ type: 'message', text: `¡${statLabel} de ${subject.name} no puede cambiar más!` });
        } else {
          const verb = delta > 0 ? 'subió' : 'bajó';
          events.push({ type: 'message', text: `¡${statLabel} de ${subject.name} ${verb}!` });
        }
      }
      return events;
    }

    const { damage, typeMult, crit } = computeDamage(attacker, defender, moveDef, atkStages, defStages);
    defender.hp = Math.max(0, defender.hp - damage);
    events.push({ type: 'damage', target: defender, amount: damage, typeMult });

    if (crit) {
      events.push({ type: 'message', text: '¡Golpe crítico!' });
    }

    if (typeMult >= 2) {
      events.push({ type: 'message', text: '¡Es muy eficaz!' });
    } else if (typeMult > 0 && typeMult < 1) {
      events.push({ type: 'message', text: 'No es muy eficaz...' });
    } else if (typeMult === 0) {
      events.push({ type: 'message', text: 'No afecta al rival...' });
    }

    if (moveDef.drain && damage > 0 && attacker.hp > 0) {
      const heal = Math.max(1, Math.floor(damage * moveDef.drain));
      attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
      events.push({ type: 'heal', target: attacker, amount: heal });
      events.push({ type: 'message', text: `¡${attacker.name} absorbió energía!` });
    }

    if (defender.hp > 0 && moveDef.paralyzeChance && !defender.status && Math.random() < moveDef.paralyzeChance) {
      defender.status = 'par';
      events.push({ type: 'status', target: defender, status: 'par' });
      events.push({ type: 'message', text: `¡${defender.name} ha quedado paralizado!` });
    }

    // Quemadura (Rojo Fuego): Ascuas y Llamarada queman con un 10%.
    // Los Pokémon de tipo Fuego no se pueden quemar.
    if (defender.hp > 0 && moveDef.burnChance && !defender.status && Math.random() < moveDef.burnChance) {
      if (!defender.types.includes('fuego')) {
        defender.status = 'burn';
        events.push({ type: 'status', target: defender, status: 'burn' });
        events.push({ type: 'message', text: `¡${defender.name} se ha quemado!` });
      }
    }

    if (defender.hp > 0 && moveDef.statDrop && Math.random() < moveDef.statDrop.chance) {
      const st = moveDef.statDrop.stat;
      defStages[st] = Math.max(-6, defStages[st] - 1);
      events.push({ type: 'message', text: `¡Bajó la Velocidad de ${defender.name}!` });
    }

    return events;
  }

  function chooseEnemyMove(enemy, player) {
    const usable = enemy.moves.filter((m) => m.pp > 0);
    if (usable.length === 0) return enemy.moves[0];

    let best = usable[0];
    let bestScore = -1;
    for (const slot of usable) {
      const def = Data.MOVES[slot.id];
      let score = 20 + Math.random() * 25;
      if (def.category === 'damage') {
        const eff = Data.getTypeEffectiveness(def.type, player.types);
        score += def.power * eff * (enemy.types.includes(def.type) ? 1.3 : 1);
      } else if (def.statusEffect === 'par' && !player.status) {
        score += 42;
      }
      if (score > bestScore) {
        bestScore = score;
        best = slot;
      }
    }
    return best;
  }

  function calculateExpGain(defeated, isTrainer) {
    const sp = Data.SPECIES[defeated.speciesId] || { baseExp: 60 };
    const trainerBonus = isTrainer ? 1.4 : 1.0;
    return Math.max(12, Math.floor((sp.baseExp * defeated.level * trainerBonus) / 4.2));
  }

  function applyExpAndLevelUp(pokemon, expGain) {
    const logs = [];
    pokemon.exp += expGain;
    logs.push(`¡${pokemon.name} ganó ${expGain} puntos de experiencia!`);

    while (pokemon.exp >= pokemon.nextLevelExp && pokemon.level < 100) {
      pokemon.level += 1;
      const oldMaxHp = pokemon.maxHp;
      const stats = Data.calcStats(pokemon.speciesId, pokemon.level);
      pokemon.maxHp = stats.maxHp;
      pokemon.hp = Math.min(pokemon.maxHp, pokemon.hp + Math.max(1, stats.maxHp - oldMaxHp));
      pokemon.atk = stats.atk;
      pokemon.def = stats.def;
      pokemon.spd = stats.spd;
      pokemon.nextLevelExp = Data.expForLevel(pokemon.level + 1);
      logs.push(`¡${pokemon.name} subió al nivel ${pokemon.level}!`);

      const sp = Data.SPECIES[pokemon.speciesId];
      if (sp && sp.evolvesTo && sp.evolveLevel && pokemon.level >= sp.evolveLevel) {
        const nextSp = Data.SPECIES[sp.evolvesTo];
        const prevName = pokemon.name;
        pokemon.speciesId = nextSp.id;
        pokemon.name = nextSp.name;
        pokemon.types = [...nextSp.types];
        const evoStats = Data.calcStats(nextSp.id, pokemon.level);
        pokemon.maxHp = evoStats.maxHp;
        pokemon.hp = pokemon.maxHp;
        pokemon.atk = evoStats.atk;
        pokemon.def = evoStats.def;
        pokemon.spd = evoStats.spd;
        pokemon.moves = nextSp.moves.map((mId) => ({
          id: mId,
          pp: Data.MOVES[mId].maxPp,
          maxPp: Data.MOVES[mId].maxPp,
        }));
        logs.push(`¡Qué sorpresa! ¡${prevName} evolucionó a ${nextSp.name}!`);
      }
    }

    return logs;
  }

  // Fórmula de captura de Rojo Fuego (Gen III), por sacudida.
  // a = ((3*PSmax - 2*PS) * ratio * bola) / (3*PSmax), con estado ×2
  // (dormido/congelado) o ×1,5 (resto de estados); a >= 255 = captura
  // segura. Si no, b = 1048560 / sqrt(sqrt(16711680 / a)) (raíces
  // enteras, como en el juego) y 4 tiradas de 16 bits: cada una < b es
  // una sacudida; 4 aciertos = capturado (se muestran 3 sacudidas y el
  // clic). Un fallo en la tirada i rompe la captura tras i sacudidas
  // (0-3). La probabilidad total es (b / 65536)^4.
  function catchRateValue(wildPokemon, ballMultiplier) {
    const sp = Data.SPECIES[wildPokemon.speciesId] || { catchRate: 150 };
    const maxHp = Math.max(1, wildPokemon.maxHp);
    const ball = ballMultiplier || 1;
    let a = Math.floor(((3 * maxHp - 2 * wildPokemon.hp) * sp.catchRate * ball) / (3 * maxHp));
    // Dormido o congelado duplican; cualquier otro estado ×1,5. Hoy el
    // juego solo tiene parálisis y quemadura, pero la fórmula ya contempla
    // el ×2 por si un movimiento duerme o congela en el futuro.
    if (wildPokemon.status === 'sleep' || wildPokemon.status === 'frz') a *= 2;
    else if (wildPokemon.status) a = Math.floor(a * 1.5);
    return Math.min(255, a);
  }

  function shakeThreshold(a) {
    if (a <= 0) return 0;
    const s1 = Math.floor(Math.sqrt(Math.floor(16711680 / a)));
    const s2 = Math.floor(Math.sqrt(s1));
    if (s2 <= 0) return 0;
    return Math.floor(1048560 / s2);
  }

  function rollCatchAttempt(wildPokemon, opts) {
    const rand = (opts && opts.rand) || Math.random;
    const ball = (opts && opts.ball) || 1;
    const a = catchRateValue(wildPokemon, ball);
    if (a >= 255) return { caught: true, shakes: 3, a, shakeChance: 1 };
    const b = shakeThreshold(a);
    let shakes = 0;
    for (let i = 0; i < 4; i++) {
      if (Math.floor(rand() * 65536) < b) shakes += 1;
      else break;
    }
    if (shakes === 4) return { caught: true, shakes: 3, a, shakeChance: b / 65536 };
    return { caught: false, shakes, a, shakeChance: b / 65536 };
  }

  function determineFirstActor(playerMon, enemyMon, playerMove, enemyMove, pStages, eStages) {
    const pPrio = (Data.MOVES[playerMove.id] && Data.MOVES[playerMove.id].priority) || 0;
    const ePrio = (Data.MOVES[enemyMove.id] && Data.MOVES[enemyMove.id].priority) || 0;
    if (pPrio !== ePrio) return pPrio > ePrio ? 'player' : 'enemy';

    // La parálisis parte la Velocidad por 4 (Rojo Fuego; antes era por 2).
    const pSpd = playerMon.spd * stageMultiplier(pStages.spd) * (playerMon.status === 'par' ? 0.25 : 1);
    const eSpd = enemyMon.spd * stageMultiplier(eStages.spd) * (enemyMon.status === 'par' ? 0.25 : 1);
    if (pSpd === eSpd) return Math.random() < 0.5 ? 'player' : 'enemy';
    return pSpd > eSpd ? 'player' : 'enemy';
  }

  PokeRedondela.BattleEngine = Object.freeze({
    createStages,
    computeDamage,
    executeMove,
    chooseEnemyMove,
    calculateExpGain,
    applyExpAndLevelUp,
    catchRateValue,
    shakeThreshold,
    rollCatchAttempt,
    determineFirstActor,
  });
})(window);