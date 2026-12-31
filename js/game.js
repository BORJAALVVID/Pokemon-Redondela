(function (global) {
  'use strict';

  const PokeRedondela = global.PokeRedondela || (global.PokeRedondela = {});
  const { Tokens, Storage, Audio, Data, World, BattleEngine, MoveFx, createRenderer, createUI } = PokeRedondela;

  function bootGame() {
    const worldCanvas = global.document.getElementById('world-canvas');
    const battleCanvas = global.document.getElementById('battle-canvas');
    const renderer = createRenderer(worldCanvas, battleCanvas);
    const ui = createUI();

    ui.hydrateStaticSprites();

    const state = {
      mode: 'title',
      map: 'outdoor',
      trainer: null,
      starterId: null,
      playerPos: World.getDefaultSpawn(),
      visualPos: { x: 11, y: 15 },
      isMoving: false,
      moveFrom: null,
      moveTo: null,
      moveStartMs: 0,
      moveDurationMs: Tokens.timing.stepDurationMs,
      stepFrame: 0,
      bump: null,
      grassRustle: null,
      centerHealAnim: null,
      stepsSinceEncounter: 0,
      party: [],
      pcBox: [],
      bag: { pokeballs: 10, potions: 3 },
      badges: [],
      rivalWins: 0,
      caughtSpecies: [],
      flags: {},
      activeTab: 'party',
    };

    const heldDirs = [];
    let bHeld = false;
    let lastTurnMs = 0;
    let lastBumpMs = 0;
    let talkLock = false;
    // Wandering NPCs (abuelo, roscon): { from, to, startMs, durationMs, nextMoveAt, stepFrame }
    const npcMove = new Map();
    let dialogueQueue = [];
    let dialogueActive = false;
    let dialogueOnDone = null;
    let dialogueHasChoices = false;
    let battle = null;
    let battleBusy = false;
    let battleWaitResolve = null;
    let pendingStarterId = null;

    function autoSave(showBanner) {
      if (!state.trainer || state.party.length === 0) return;
      const res = Storage.save(state);
      if (res.ok && showBanner) ui.showToast('💾 Partida guardada');
    }

    function refreshTitleScreen() {
      const saved = Storage.load();
      ui.updateTitleSavePreview(saved);
      if (saved && saved.trainer) ui.setTheme(saved.trainer.theme);
      state.mode = 'title';
      ui.showScreen('title');
      ui.hideDialogue();
      ui.closeModal();
    }

    function loadSavedGame() {
      const saved = Storage.load();
      if (!saved) return;
      state.trainer = saved.trainer;
      state.starterId = (saved.flags && saved.flags.starterId) || saved.party[0].speciesId;
      // La partida puede estar guardada DENTRO del Centro: se restaura el
      // mapa interior con su posición; si la posición no es válida dentro,
      // se cae al punto de entrada del Centro (nunca fuera del mapa).
      if (saved.map === 'center') {
        const pos = saved.playerPos || World.getCenterSpawn();
        state.map = 'center';
        state.playerPos = World.isCenterWalkable(pos.x, pos.y) ? { ...pos } : World.getCenterSpawn();
        ui.setLocationLabel('Centro Pokémon');
      } else {
        state.map = 'outdoor';
        state.playerPos = saved.playerPos || World.getDefaultSpawn();
        ui.setLocationLabel('Alameda de Redondela');
      }
      state.visualPos = { x: state.playerPos.x, y: state.playerPos.y };
      state.isMoving = false;
      state.party = saved.party;
      state.pcBox = saved.pcBox || [];
      state.bag = saved.bag || { pokeballs: 10, potions: 3 };
      state.badges = saved.badges || [];
      state.rivalWins = saved.rivalWins || 0;
      state.caughtSpecies = saved.caughtSpecies || state.party.map((p) => p.speciesId);
      state.flags = saved.flags || {};

      ui.setTheme(state.trainer.theme);
      ui.updateOverworldHud(state);
      state.mode = 'overworld';
      ui.showScreen('overworld');
      Audio.sfx.confirm();
      ui.showToast(`¡Bienvenido de nuevo, ${state.trainer.name}!`);
    }

    function startNewGameFlow() {
      Audio.sfx.confirm();
      state.mode = 'trainer';
      ui.showScreen('trainer');
    }

    function pickTrainer(trainerId) {
      const chosen = Data.TRAINERS[trainerId];
      if (!chosen) return;
      state.trainer = { ...chosen };
      ui.setTheme(chosen.theme);
      Audio.sfx.confirm();
      pendingStarterId = null;
      ui.els.starterConfirm.classList.add('hidden');
      global.document.querySelectorAll('.starter-card').forEach((c) => c.classList.remove('selected'));
      ui.els.profIntroText.textContent =
        `¡Hola, ${chosen.name}! Soy el Profesor Viaducto. La Alameda de Redondela rebosa de Pokémon salvajes. ¡Elige tu inicial!`;
      state.mode = 'starter';
      ui.showScreen('starter');
    }

    function previewStarter(starterId) {
      const sp = Data.SPECIES[starterId];
      if (!sp) return;
      pendingStarterId = starterId;
      Audio.sfx.blip();
      global.document.querySelectorAll('.starter-card').forEach((c) => {
        c.classList.toggle('selected', c.dataset.starter === starterId);
      });
      ui.els.starterConfirmText.textContent = `¿Elegir a ${sp.name} (tipo ${Data.TYPE_LABELS[sp.types[0]]})?`;
      ui.els.starterConfirm.classList.remove('hidden');
    }

    function confirmStarter() {
      if (!pendingStarterId) return;
      const starter = Data.createPokemon(pendingStarterId, 5);
      state.starterId = pendingStarterId;
      state.party = [starter];
      state.pcBox = [];
      state.bag = { pokeballs: 10, potions: 3 };
      state.badges = [];
      state.rivalWins = 0;
      state.caughtSpecies = [starter.speciesId];
      state.flags = { starterId: pendingStarterId, rosconGift: false };
      state.map = 'outdoor';
      state.playerPos = World.getDefaultSpawn();
      state.visualPos = { x: state.playerPos.x, y: state.playerPos.y };
      state.isMoving = false;
      state.stepsSinceEncounter = 0;

      Audio.sfx.levelUp();
      ui.updateOverworldHud(state);
      state.mode = 'overworld';
      ui.showScreen('overworld');
      autoSave(true);

      openDialogue([
        {
          speaker: 'Profesor Viaducto',
          text: `¡Excelente elección, ${state.trainer.name}! ${starter.name} ya está en tu equipo. También te doy 10 Poké Balls y 3 Pociones.`,
        },
        {
          speaker: 'Profesor Viaducto',
          text: 'Camina por la hierba alta para entrenar y capturar Pokémon. Si te cansas, cura gratis en el Centro Pokémon al noroeste.',
        },
        {
          speaker: 'Profesor Viaducto',
          text: 'Cuando estés listo, habla con el Rival junto a la fuente central para luchar por la Medalla Alameda.',
        },
      ]);
    }

    function openDialogue(lines, onDone) {
      if (!lines || !lines.length) return;
      dialogueQueue = [...lines];
      dialogueActive = true;
      dialogueOnDone = onDone || null;
      showNextDialogueLine();
    }

    function showNextDialogueLine() {
      if (dialogueQueue.length === 0) {
        dialogueActive = false;
        dialogueHasChoices = false;
        ui.hideDialogue();
        const cb = dialogueOnDone;
        dialogueOnDone = null;
        if (cb) cb();
        return;
      }
      const entry = dialogueQueue.shift();
      dialogueHasChoices = !!(entry.choices && entry.choices.length);
      ui.showDialogue(entry.speaker || '', entry.text, entry.choices || null);
    }

    function advanceDialogue() {
      if (!dialogueActive || dialogueHasChoices) return;
      // First tap completes the typewriter text (FireRed); the next advances.
      if (ui.isTyping()) {
        ui.completeTyping();
        return;
      }
      Audio.sfx.blip();
      showNextDialogueLine();
    }

    function healAtPokeCenter(fromInside) {
      state.party.forEach((p) => Data.healPokemon(p));
      let extraMsg = fromInside
        ? '¡Listo! Tus Pokémon están como nuevos, ¡llenos de energía!'
        : '¡Tus Pokémon están llenos de energía! ¡Vuelve siempre que quieras!';
      if ((state.bag.pokeballs || 0) < 5) {
        state.bag.pokeballs = 5;
        extraMsg = '¡Equipo curado gratis! Además, te repuse hasta 5 Poké Balls de cortesía.';
      }
      Audio.sfx.heal();
      autoSave(true);
      // Desde dentro, Joy ya ha saludado: solo la fanfarria de curación.
      const lines = fromInside
        ? [{ speaker: 'Enfermera Joy', text: '♪ Tin, tin, tin-ti-rín... ♪ ' + extraMsg }]
        : [
            { speaker: 'Centro Pokémon', text: '¡Bienvenido al Centro Pokémon de la Alameda! Curamos gratis a tu equipo.' },
            { speaker: 'Centro Pokémon', text: '♪ Tin, tin, tin-ti-rín... ♪ ' + extraMsg },
          ];
      openDialogue(lines);
    }

    function sleep(ms) {
      return new Promise((resolve) => global.setTimeout(resolve, ms));
    }

    // Fundido a negro estilo Rojo Fuego para entrar/salir de edificios.
    // Mientras dura, el movimiento y la interacción quedan bloqueados.
    let transitioning = false;

    async function fadeSwap(swapFn) {
      const el = ui.els.screenFade;
      if (el) el.style.opacity = '1';
      await sleep(300);
      swapFn();
      await sleep(80);
      if (el) el.style.opacity = '0';
      await sleep(300);
    }

    async function enterPokeCenter() {
      if (transitioning || state.mode !== 'overworld' || state.isMoving || dialogueActive) return;
      transitioning = true;
      heldDirs.length = 0;
      Audio.sfx.confirm();
      await fadeSwap(() => {
        state.map = 'center';
        state.playerPos = World.getCenterSpawn();
        state.visualPos = { x: state.playerPos.x, y: state.playerPos.y };
        state.isMoving = false;
        ui.setLocationLabel('Centro Pokémon');
      });
      autoSave(false);
      transitioning = false;
    }

    async function exitPokeCenter() {
      if (transitioning || state.mode !== 'overworld' || state.isMoving || dialogueActive) return;
      transitioning = true;
      heldDirs.length = 0;
      Audio.sfx.confirm();
      await fadeSwap(() => {
        state.map = 'outdoor';
        // Justo fuera de la puerta, en el camino gris, mirando hacia fuera.
        state.playerPos = { x: 5, y: 6, dir: 'down' };
        state.visualPos = { x: 5, y: 6 };
        state.isMoving = false;
        ui.setLocationLabel('Alameda de Redondela');
      });
      autoSave(false);
      transitioning = false;
    }

    // Hablar con Joy dentro del Centro: saludo, animación de la máquina
    // (las bolas se encienden una a una) y curación del equipo.
    function interactWithCenterJoy(npc) {
      const opposite = { up: 'down', down: 'up', left: 'right', right: 'left' };
      npc.dir = opposite[state.playerPos.dir] || 'down';
      npc.exclaimUntil = global.performance.now() + 650;
      Audio.sfx.exclaim();
      if (talkLock) return;
      talkLock = true;
      global.setTimeout(() => {
        talkLock = false;
        openDialogue(
          [{ speaker: 'Enfermera Joy', text: '¡Hola! Soy la Enfermera Joy. Deja que cure a tu equipo, es gratis.' }],
          () => runCenterHeal(),
        );
      }, 420);
    }

    function runCenterHeal() {
      if (state.centerHealAnim) return;
      const start = global.performance.now();
      const BALL_MS = 180;
      const BALLS = 6;
      state.centerHealAnim = { start, until: start + BALLS * BALL_MS + 350 };
      for (let i = 0; i < BALLS; i++) {
        global.setTimeout(() => Audio.sfx.blip(), i * BALL_MS);
      }
      global.setTimeout(() => {
        state.centerHealAnim = null;
        healAtPokeCenter(true);
      }, BALLS * BALL_MS + 350);
    }

    function isWalkableHere(x, y) {
      return state.map === 'center' ? World.isCenterWalkable(x, y) : World.isWalkable(x, y);
    }

    function getInteractionTargetHere() {
      return state.map === 'center'
        ? World.getCenterInteractionTarget(state.playerPos)
        : World.getInteractionTarget(state.playerPos);
    }

    function interactWithNpc(npc) {
      const opposite = { up: 'down', down: 'up', left: 'right', right: 'left' };
      npc.dir = opposite[state.playerPos.dir] || 'down';
      // "!" reaction first, then the dialogue (FireRed). Movement is locked meanwhile.
      npc.exclaimUntil = global.performance.now() + 650;
      Audio.sfx.exclaim();
      if (talkLock) return;
      talkLock = true;
      global.setTimeout(() => {
        talkLock = false;
        interactWithNpcNow(npc);
      }, 420);
    }

    function interactWithNpcNow(npc) {
      if (npc.role === 'healer') {
        healAtPokeCenter();
        return;
      }

      if (npc.role === 'professor') {
        const hasBadge = state.badges.includes('alameda');
        const msg = hasBadge
          ? `¡Impresionante, ${state.trainer.name}! Ya tienes la Medalla Alameda y has vencido al rival ${state.rivalWins} ${state.rivalWins === 1 ? 'vez' : 'veces'}. ¡Sigue entrenando!`
          : `¡Ánimo, ${state.trainer.name}! Llevas ${state.caughtSpecies.length} especies registradas. Entrena en la hierba alta y desafía al Rival en la fuente.`;
        openDialogue([{ speaker: 'Profesor Viaducto', text: msg }]);
        return;
      }

      if (npc.role === 'elder') {
        openDialogue([
          { speaker: 'Abuelo Manolo', text: '¡Boas, rapaz! Llevo setenta años sentándome en estos bancos de la Alameda bajo el viaducto de Redondela.' },
          { speaker: 'Abuelo Manolo', text: 'Te contaré un secreto: entre la hierba alta salen Pidgey, Rattata, Caterpie y Oddish... ¡pero si tienes paciencia aparece un Pikachu raro!' },
        ]);
        return;
      }

      if (npc.role === 'roscon') {
        if (!state.flags.rosconGift) {
          state.flags.rosconGift = true;
          state.bag.pokeballs = (state.bag.pokeballs || 0) + 3;
          autoSave(false);
          Audio.sfx.confirm();
          openDialogue([
            { speaker: 'Roscón', text: '¡Epa! ¡Soy Roscón, el alma de la Alameda! Nada como un buen paseo por Redondela con tus Pokémon.' },
            { speaker: 'Roscón', text: '¡Toma 3 Poké Balls de mi parte para que atrapes a todos los que veas en la hierba alta!' },
          ]);
        } else {
          openDialogue([
            { speaker: 'Roscón', text: '¡Qué pasa, máquina! Si el Rival junto a la fuente se pone chulo, recuerda usar la ventaja de tipos: Agua vence a Fuego, Fuego a Planta y Planta a Agua.' },
          ]);
        }
        return;
      }

      if (npc.role === 'rival') {
        const isRematch = state.rivalWins > 0;
        const intro = isRematch
          ? `¡Eh, ${state.trainer.name}! He entrenado duro tras nuestra última batalla. ¿Listo para la revancha #${state.rivalWins + 1}? ¡Mi equipo es más fuerte!`
          : `¡Alto ahí, ${state.trainer.name}! Soy Breogán, guardián de la fuente. ¡Si me vences te entregaré la Medalla Alameda!`;

        openDialogue([
          {
            speaker: 'Rival Breogán',
            text: intro,
            choices: [
              {
                label: isRematch ? '¡Acepto revancha!' : '¡A combatir!',
                primary: true,
                onSelect: () => {
                  ui.hideDialogue();
                  dialogueActive = false;
                  dialogueHasChoices = false;
                  startRivalBattle();
                },
              },
              {
                label: 'Luego vuelvo',
                primary: false,
                onSelect: () => {
                  ui.hideDialogue();
                  dialogueActive = false;
                  dialogueHasChoices = false;
                  openDialogue([{ speaker: 'Rival Breogán', text: 'Aquí junto a la fuente te espero cuando quieras probar tu nivel.' }]);
                },
              },
            ],
          },
        ]);
      }
    }

    function handleInteract() {
      if (state.mode !== 'overworld' || state.isMoving || ui.isModalOpen()) return;
      if (transitioning || state.centerHealAnim) return;
      if (dialogueActive) {
        advanceDialogue();
        return;
      }
      const target = getInteractionTargetHere();
      if (!target) return;

      Audio.sfx.blip();
      if (target.kind === 'npc') {
        interactWithNpc(target.npc);
      } else if (target.kind === 'centerHealer') {
        interactWithCenterJoy(target.npc);
      } else if (target.kind === 'pokecenter') {
        enterPokeCenter();
      } else if (target.kind === 'sign') {
        openDialogue([{ speaker: 'Cartel', text: 'ALAMEDA DE REDONDELA — Norte: Centro Pokémon y Viaducto · Centro: Fuente y Desafío Medalla Alameda · Zonas verdes: Pokémon salvajes Nv. 2-5.' }]);
      } else if (target.kind === 'fountain') {
        openDialogue([{ speaker: 'Fuente de la Alameda', text: 'El agua cristalina de la fuente refleja el cielo de Redondela. El Rival espera justo a su lado.' }]);
      }
    }

    function tryStartStep(dir, nowMs) {
      if (state.mode !== 'overworld' || state.isMoving || dialogueActive || ui.isModalOpen() || talkLock) return;
      if (transitioning || state.centerHealAnim) return;
      state.playerPos.dir = dir;
      const vec = World.DIR_VECTORS[dir];
      const nx = state.playerPos.x + vec.dx;
      const ny = state.playerPos.y + vec.dy;
      // Entrar al Centro: andar hacia su puerta (Rojo Fuego).
      if (state.map === 'outdoor' && World.getTile(nx, ny) === 'D') {
        enterPokeCenter();
        return;
      }
      // Salir del Centro: andar sobre la baldosa de la puerta.
      if (state.map === 'center' && World.getCenterTile(nx, ny) === 'E') {
        exitPokeCenter();
        return;
      }
      if (!isWalkableHere(nx, ny)) {
        // Bump: sound + tiny recoil (FireRed). Throttled while held.
        if (nowMs - lastBumpMs > 260) {
          lastBumpMs = nowMs;
          Audio.sfx.bump();
          state.bump = { dir, start: nowMs, until: nowMs + 120 };
        }
        return;
      }

      state.isMoving = true;
      state.moveFrom = { x: state.playerPos.x, y: state.playerPos.y };
      state.moveTo = { x: nx, y: ny };
      state.moveStartMs = nowMs;
      // Running (B held) is twice as fast, like FireRed's Running Shoes.
      state.moveDurationMs = bHeld ? Tokens.timing.runDurationMs : Tokens.timing.stepDurationMs;
      state.stepFrame = 1;
    }

    function finishStep() {
      state.playerPos.x = state.moveTo.x;
      state.playerPos.y = state.moveTo.y;
      state.visualPos.x = state.playerPos.x;
      state.visualPos.y = state.playerPos.y;
      state.isMoving = false;
      state.stepFrame = 0;
      state.stepsSinceEncounter += 1;
      Audio.sfx.step();

      // Encuentros solo fuera, en la hierba alta: dentro del Centro no
      // hay hierba ni combates.
      if (state.map === 'outdoor' && World.isTallGrass(state.playerPos.x, state.playerPos.y)) {
        // The grass rustles as the player steps into it (FireRed).
        state.grassRustle = { x: state.playerPos.x, y: state.playerPos.y, until: global.performance.now() + 220 };
        const ready = state.stepsSinceEncounter >= Tokens.timing.encounterCooldownSteps;
        if (ready && Math.random() < 0.10) {
          state.stepsSinceEncounter = 0;
          heldDirs.length = 0;
          startWildBattle();
        }
      }
    }
    function waitBattleTap(ms) {
      return new Promise((resolve) => {
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          battleWaitResolve = null;
          resolve();
        };
        // First tap completes the typewriter text (FireRed); the next advances.
        battleWaitResolve = () => {
          if (ui.isTyping()) {
            ui.completeTyping();
            return;
          }
          finish();
        };
        global.setTimeout(() => {
          if (ui.isTyping()) {
            ui.completeTyping();
            global.setTimeout(finish, 320);
          } else {
            finish();
          }
        }, ms || 1050);
      });
    }

    async function sayBattle(text, ms) {
      ui.setBattlePanelView('message', text, true);
      await waitBattleTap(ms || 1100);
    }

    function findFirstHealthyIndex(list) {
      return list.findIndex((p) => p.hp > 0);
    }

    const WANDERERS = new Set(['abuelo', 'roscon']);
    function updateNpcWander(nowMs) {
      for (const npc of World.NPCS) {
        if (!WANDERERS.has(npc.id)) continue;
        let mv = npcMove.get(npc.id);
        if (!mv) {
          mv = { from: null, to: null, startMs: 0, nextMoveAt: nowMs + 1500 + Math.random() * 3500, stepFrame: 0 };
          npcMove.set(npc.id, mv);
          npc.vx = npc.x;
          npc.vy = npc.y;
          npc.stepFrame = 0;
        }
        if (mv.to) {
          const t = Math.min(1, (nowMs - mv.startMs) / Tokens.timing.stepDurationMs);
          npc.vx = mv.from.x + (mv.to.x - mv.from.x) * t;
          npc.vy = mv.from.y + (mv.to.y - mv.from.y) * t;
          npc.stepFrame = t < 0.5 ? 1 : 2;
          if (t >= 1) {
            npc.x = mv.to.x;
            npc.y = mv.to.y;
            npc.vx = npc.x;
            npc.vy = npc.y;
            npc.stepFrame = 0;
            mv.to = null;
            mv.nextMoveAt = nowMs + 2000 + Math.random() * 4000;
          }
          continue;
        }
        if (nowMs >= mv.nextMoveAt && !dialogueActive && !talkLock) {
          const dirs = ['up', 'down', 'left', 'right'];
          const dir = dirs[Math.floor(Math.random() * dirs.length)];
          const vec = World.DIR_VECTORS[dir];
          const nx = npc.x + vec.dx;
          const ny = npc.y + vec.dy;
          npc.dir = dir;
          if (World.isWalkable(nx, ny) && !(state.playerPos.x === nx && state.playerPos.y === ny)) {
            mv.from = { x: npc.x, y: npc.y };
            mv.to = { x: nx, y: ny };
            mv.startMs = nowMs;
          } else {
            mv.nextMoveAt = nowMs + 1500 + Math.random() * 3000;
          }
        }
      }
    }

    function flashScreen() {
      const el = ui.els.screenFlash;
      if (!el) return;
      el.style.opacity = '1';
      global.setTimeout(() => { el.style.opacity = '0'; }, 130);
    }

    function startWildBattle() {
      const firstIdx = findFirstHealthyIndex(state.party);
      if (firstIdx < 0) return;
      const wild = Data.rollWildEncounter();
      // Encounter flash + jingle, then the battle (FireRed).
      Audio.sfx.encounter();
      flashScreen();
      global.setTimeout(() => {
        beginBattle({ isTrainer: false, trainerTitle: '', enemyParty: [wild], playerIdx: firstIdx });
      }, 380);
    }

    function startRivalBattle() {
      const firstIdx = findFirstHealthyIndex(state.party);
      if (firstIdx < 0) {
        openDialogue([{ speaker: 'Aviso', text: 'Todos tus Pokémon están debilitados. ¡Cúralos en el Centro Pokémon!' }]);
        return;
      }
      const rivalTeam = Data.buildRivalTeam(state.starterId || 'bulbasaur', state.rivalWins);
      // Encounter flash + jingle, then the battle (FireRed).
      Audio.sfx.encounter();
      flashScreen();
      global.setTimeout(() => {
        beginBattle({ isTrainer: true, trainerTitle: 'Rival Breogán', enemyParty: rivalTeam, playerIdx: firstIdx });
      }, 380);
    }

    async function beginBattle(cfg) {
      battleBusy = true;
      battle = {
        isTrainer: cfg.isTrainer,
        trainerTitle: cfg.trainerTitle,
        enemyParty: cfg.enemyParty,
        enemyIdx: 0,
        enemyActive: cfg.enemyParty[0],
        playerIdx: cfg.playerIdx,
        playerActive: state.party[cfg.playerIdx],
        playerStages: BattleEngine.createStages(),
        enemyStages: BattleEngine.createStages(),
        anim: {},
      };

      state.mode = 'battle';
      ui.showScreen('battle');
      // The enemy HUD is hidden during a trainer's challenge (it would name
      // the Pokémon before it is thrown) and must never stay hidden into
      // the next battle, so reset it here for every battle.
      ui.setEnemyHudHidden(false);
      ui.renderBattleHud(battle);

      // Battle intro (FireRed): the enemy slides in from the right while the
      // screen flashes, then the player's Poké Ball arcs in and opens.
      const introNow = global.performance.now();
      battle.anim.introEnemyUntil = introNow + 450;
      battle.anim.flashUntil = introNow + 220;
      battle.anim.flashDuration = 220;

      if (battle.isTrainer) {
        // FireRed trainer intro: Breogán stands on the enemy side while he
        // issues the challenge; his Pokémon stays hidden (and so does its
        // HP box) until he throws the ball for it.
        const challengeMs = 1350;
        battle.anim.trainerVisible = true;
        battle.anim.enemyHiddenUntil = introNow + challengeMs + 450;
        ui.setEnemyHudHidden(true);
        await sayBattle(`¡${battle.trainerTitle} te desafía!`, challengeMs);
        // The throw: the ball arcs from his hand, then he steps out / fades
        // as the Pokémon comes out of it (short send-out flash, with its
        // own duration — same rule as the 906c437 blank-screen fix).
        const throwStart = global.performance.now();
        battle.anim.trainerThrow = { start: throwStart, until: throwStart + 450 };
        battle.anim.trainerFade = { start: throwStart + 350, until: throwStart + 650 };
        battle.anim.trainerUntil = throwStart + 650;
        battle.anim.enemyHiddenUntil = throwStart + 450;
        // Send-out flash exactly as the ball opens (FireRed). The flash
        // must be assigned AT ball-land: the renderer fades it over its
        // own duration from the moment it is set, so assigning it at
        // throw time would hold it at full white for the whole throw
        // (the 906c437 blank-screen bug, same shape).
        global.setTimeout(() => {
          battle.anim.flashUntil = global.performance.now() + 220;
          battle.anim.flashDuration = 220;
        }, 450);
        Audio.sfx.pokeball();
        await waitBattleTap(650);
        ui.setEnemyHudHidden(false);
        ui.renderBattleHud(battle);
        await sayBattle(`¡${battle.trainerTitle} sacó a ${battle.enemyActive.name} (Nv.${battle.enemyActive.level})!`, 1000);
      } else {
        const rareNote = battle.enemyActive.speciesId === 'pikachu' ? ' ¡Es rarísimo!' : '';
        await sayBattle(`¡Un ${battle.enemyActive.name} salvaje (Nv.${battle.enemyActive.level}) apareció!${rareNote}`, 1250);
      }

      const ballStart = global.performance.now();
      battle.anim.ballArc = { start: ballStart, until: ballStart + 500 };
      battle.anim.playerHiddenUntil = ballStart + 500;
      battle.anim.flashUntil = ballStart + 720;
      battle.anim.flashDuration = 720;
      Audio.sfx.pokeball();
      await waitBattleTap(620);
      await sayBattle(`¡Adelante, ${battle.playerActive.name}!`, 900);
      showBattleRootMenu();
    }

    function showBattleRootMenu() {
      battleBusy = false;
      ui.renderBattleHud(battle);
      ui.setBattlePanelView('root', `¿Qué debería hacer ${battle.playerActive.name}?`, false);
    }

    async function playMoveEvents(events, attackerSide, moveId) {
      const moveDef = moveId ? Data.MOVES[moveId] : null;
      // The move's own animation only plays when it actually landed: no
      // "falló" message, and a damage/status impact (or a status move
      // that hit). A paralysed Pokémon or a miss shows no effect (FireRed).
      let landed = false;
      if (moveDef) {
        const missed = events.some((ev) => ev.type === 'message' && ev.text.indexOf('falló') >= 0);
        const hasImpact = events.some((ev) => ev.type === 'damage' || ev.type === 'status' || ev.type === 'heal');
        landed = !missed && (hasImpact || moveDef.category === 'status');
      }
      let fxPlayed = false;
      for (const ev of events) {
        if (ev.type === 'message') {
          await sayBattle(ev.text, 980);
          // Right after the "¡X usó Y!" line, play the move's own
          // animation (FireRed): effect first, then the impact below.
          if (!fxPlayed && landed && moveDef && ev.text.indexOf('usó') >= 0) {
            fxPlayed = true;
            const fx = MoveFx.effectFor(moveId);
            const now = global.performance.now();
            battle.anim.moveFx = { moveId, kind: fx.kind, side: attackerSide, self: fx.self, start: now, until: now + fx.duration };
            // Tap to skip the animation early, like mashing through text.
            await waitBattleTap(fx.duration);
            battle.anim.moveFx = null;
          }
        } else if (ev.type === 'damage') {
          const now = global.performance.now();
          if (attackerSide === 'player') {
            battle.anim.playerLungeUntil = now + 220;
            battle.anim.enemyHitUntil = now + 420;
          } else {
            battle.anim.enemyLungeUntil = now + 220;
            battle.anim.playerHitUntil = now + 420;
          }
          if (ev.typeMult >= 2) {
            Audio.sfx.superHit();
            // Super-effective hits shake the whole screen (FireRed).
            battle.anim.shakeUntil = now + 140;
          } else Audio.sfx.hit();
          ui.renderBattleHud(battle);
          await waitBattleTap(460);
        } else if (ev.type === 'heal' || ev.type === 'status') {
          ui.renderBattleHud(battle);
        }
      }
    }

    async function handleEnemyFainted() {
      const defeated = battle.enemyActive;
      // Faint: the Pokémon sinks and fades with a descending cry (FireRed).
      battle.anim.faint = { side: 'enemy', start: global.performance.now(), mon: defeated };
      Audio.sfx.faint();
      await sayBattle(`¡${defeated.name} enemigo se debilitó!`, 1050);

      const expGain = BattleEngine.calculateExpGain(defeated, battle.isTrainer);
      const prevLv = battle.playerActive.level;
      const expLogs = BattleEngine.applyExpAndLevelUp(battle.playerActive, expGain);
      ui.renderBattleHud(battle);

      for (const line of expLogs) {
        if (line.includes('subió al nivel') || line.includes('evolucionó')) Audio.sfx.levelUp();
        await sayBattle(line, 1150);
        ui.renderBattleHud(battle);
      }

      if (battle.playerActive.level > prevLv && !state.caughtSpecies.includes(battle.playerActive.speciesId)) {
        state.caughtSpecies.push(battle.playerActive.speciesId);
      }

      const nextEnemyIdx = battle.enemyParty.findIndex((m) => m.hp > 0);
      if (nextEnemyIdx >= 0) {
        battle.enemyIdx = nextEnemyIdx;
        battle.enemyActive = battle.enemyParty[nextEnemyIdx];
        battle.enemyStages = BattleEngine.createStages();
        ui.renderBattleHud(battle);
        await sayBattle(`¡${battle.trainerTitle} envió a ${battle.enemyActive.name} (Nv.${battle.enemyActive.level})!`, 1200);
        return false;
      }

      Audio.sfx.victory();
      if (battle.isTrainer) {
        state.rivalWins += 1;
        state.bag.pokeballs = (state.bag.pokeballs || 0) + 3;
        state.bag.potions = (state.bag.potions || 0) + 2;
        if (!state.badges.includes('alameda')) {
          state.badges.push('alameda');
          await sayBattle(`¡Derrotaste a ${battle.trainerTitle}! ¡Has ganado la MEDALLA ALAMEDA!`, 1600);
        } else {
          await sayBattle(`¡Victoria en la revancha #${state.rivalWins}!`, 1300);
          await sayBattle(`${battle.trainerTitle} promete volver aún más fuerte.`, 1500);
        }
        await sayBattle('¡Recibiste 3 Poké Balls y 2 Pociones como premio!', 1250);
      } else {
        await sayBattle('¡Has ganado el combate!', 1000);
      }

      endBattle('win');
      return true;
    }

    async function handlePlayerFainted() {
      // Faint: the Pokémon sinks and fades with a descending cry (FireRed).
      battle.anim.faint = { side: 'player', start: global.performance.now(), mon: battle.playerActive };
      Audio.sfx.faint();
      await sayBattle(`¡${battle.playerActive.name} se debilitó!`, 1100);
      const nextHealthy = findFirstHealthyIndex(state.party);
      if (nextHealthy < 0) {
        await sayBattle('¡No te quedan Pokémon!', 1200);
        await sayBattle('Corriste al Centro Pokémon de la Alameda...', 1450);
        state.party.forEach((p) => Data.healPokemon(p));
        // El desmayo te deja fuera, en el respawn del Centro.
        state.map = 'outdoor';
        state.playerPos = World.getPokeCenterRespawn();
        ui.setLocationLabel('Alameda de Redondela');
        state.visualPos = { x: state.playerPos.x, y: state.playerPos.y };
        Audio.sfx.heal();
        endBattle('loss');
        return true;
      }

      battleBusy = false;
      ui.renderBattleParty(state.party, battle.playerIdx, true, async (idx) => {
        battleBusy = true;
        battle.playerIdx = idx;
        battle.playerActive = state.party[idx];
        battle.playerStages = BattleEngine.createStages();
        ui.renderBattleHud(battle);
        await sayBattle(`¡Ve, ${battle.playerActive.name}!`, 950);
        showBattleRootMenu();
      });
      ui.setBattlePanelView('party', '', false);
      return true;
    }

    // Daño de quemadura al final del turno (Rojo Fuego: 1/8 de los PS
    // máximos). Devuelve true si el Pokémon se debilitó por la quemadura.
    async function applyBurnTick(mon, side) {
      const dmg = Math.max(1, Math.floor(mon.maxHp / 8));
      mon.hp = Math.max(0, mon.hp - dmg);
      const now = global.performance.now();
      if (side === 'player') battle.anim.playerHitUntil = now + 420;
      else battle.anim.enemyHitUntil = now + 420;
      ui.renderBattleHud(battle);
      await sayBattle(`¡${mon.name} sufre por la quemadura!`, 1000);
      return mon.hp <= 0;
    }

    async function executeTurnWithMove(moveIdx) {
      if (battleBusy) return;
      battleBusy = true;

      const playerMove = battle.playerActive.moves[moveIdx];
      const enemyMove = BattleEngine.chooseEnemyMove(battle.enemyActive, battle.playerActive);
      const first = BattleEngine.determineFirstActor(
        battle.playerActive, battle.enemyActive, playerMove, enemyMove, battle.playerStages, battle.enemyStages
      );

      if (first === 'player') {
        const pEv = BattleEngine.executeMove(battle.playerActive, battle.enemyActive, playerMove, battle.playerStages, battle.enemyStages);
        await playMoveEvents(pEv, 'player', playerMove.id);
        if (battle.enemyActive.hp <= 0) {
          const ended = await handleEnemyFainted();
          if (!ended) showBattleRootMenu();
          return;
        }
        const eEv = BattleEngine.executeMove(battle.enemyActive, battle.playerActive, enemyMove, battle.enemyStages, battle.playerStages);
        await playMoveEvents(eEv, 'enemy', enemyMove.id);
        if (battle.playerActive.hp <= 0) {
          await handlePlayerFainted();
          return;
        }
      } else {
        const eEv = BattleEngine.executeMove(battle.enemyActive, battle.playerActive, enemyMove, battle.enemyStages, battle.playerStages);
        await playMoveEvents(eEv, 'enemy', enemyMove.id);
        if (battle.playerActive.hp <= 0) {
          await handlePlayerFainted();
          return;
        }
        const pEv = BattleEngine.executeMove(battle.playerActive, battle.enemyActive, playerMove, battle.playerStages, battle.enemyStages);
        await playMoveEvents(pEv, 'player', playerMove.id);
        if (battle.enemyActive.hp <= 0) {
          const ended = await handleEnemyFainted();
          if (!ended) showBattleRootMenu();
          return;
        }
      }

      // Fin de turno (Rojo Fuego): la quemadura quita 1/8 de los PS máximos.
      if (battle.playerActive.status === 'burn' && battle.playerActive.hp > 0) {
        if (await applyBurnTick(battle.playerActive, 'player')) {
          await handlePlayerFainted();
          return;
        }
      }
      if (battle.enemyActive.status === 'burn' && battle.enemyActive.hp > 0) {
        if (await applyBurnTick(battle.enemyActive, 'enemy')) {
          const ended = await handleEnemyFainted();
          if (!ended) showBattleRootMenu();
          return;
        }
      }

      showBattleRootMenu();
    }

    async function enemyFreeTurn() {
      const enemyMove = BattleEngine.chooseEnemyMove(battle.enemyActive, battle.playerActive);
      const eEv = BattleEngine.executeMove(battle.enemyActive, battle.playerActive, enemyMove, battle.enemyStages, battle.playerStages);
      await playMoveEvents(eEv, 'enemy', enemyMove.id);
      if (battle.playerActive.hp <= 0) {
        await handlePlayerFainted();
        return;
      }
      showBattleRootMenu();
    }

    async function useBattleItem(itemId) {
      if (battleBusy) return;
      if (itemId === 'pokeballs') {
        if (battle.isTrainer) {
          battleBusy = true;
          await sayBattle('¡No puedes capturar el Pokémon de otro entrenador!', 1150);
          showBattleRootMenu();
          return;
        }
        if ((state.bag.pokeballs || 0) <= 0) return;
        battleBusy = true;
        state.bag.pokeballs -= 1;
        Audio.sfx.pokeball();
        battle.anim.pokeball = { x: 164, y: 28, shaking: true };
        await sayBattle(`¡${state.trainer.name} lanzó una Poké Ball!`, 950);

        const result = BattleEngine.rollCatchAttempt(battle.enemyActive);
        // Sacudidas con sus pausas, como en Rojo Fuego: result.shakes es
        // 0-3 (las que aguanta la bola antes de romperse) y 3 si hay
        // captura (las 3 sacudidas y luego el clic).
        for (let i = 1; i <= result.shakes; i++) {
          Audio.sfx.blip();
          await sayBattle('.'.repeat(i * 2) + ' ¡La Poké Ball se agita!', 680);
        }

        if (result.caught) {
          battle.anim.pokeball.shaking = false;
          Audio.sfx.catchSuccess();
          await sayBattle('¡Atrapado!', 900);
          const caughtMon = battle.enemyActive;
          if (!state.caughtSpecies.includes(caughtMon.speciesId)) state.caughtSpecies.push(caughtMon.speciesId);
          if (state.party.length < 6) {
            state.party.push(caughtMon);
            await sayBattle(`¡Ya está! ¡${caughtMon.name} fue capturado y se unió a tu equipo!`, 1450);
          } else {
            state.pcBox.push(caughtMon);
            await sayBattle(`¡Ya está! ¡${caughtMon.name} fue capturado!`, 1450);
            await sayBattle('¡Fue enviado al PC de Redondela!', 1200);
          }
          endBattle('caught');
          return;
        }

        battle.anim.pokeball = null;
        await sayBattle('¡Oh no! ¡El Pokémon se ha escapado de la bola!', 1050);
        await enemyFreeTurn();
        return;
      }

      if (itemId === 'potions') {
        if ((state.bag.potions || 0) <= 0) return;
        battleBusy = true;
        if (battle.playerActive.hp >= battle.playerActive.maxHp) {
          await sayBattle(`¡${battle.playerActive.name} ya tiene los PS al máximo!`, 950);
          showBattleRootMenu();
          return;
        }
        state.bag.potions -= 1;
        const healAmt = Math.min(20, battle.playerActive.maxHp - battle.playerActive.hp);
        battle.playerActive.hp += healAmt;
        Audio.sfx.heal();
        ui.renderBattleHud(battle);
        await sayBattle(`¡Usaste una Poción! ${battle.playerActive.name} recuperó ${healAmt} PS.`, 1100);
        await enemyFreeTurn();
      }
    }

    async function switchBattlePokemon(idx) {
      if (battleBusy || idx === battle.playerIdx || state.party[idx].hp <= 0) return;
      battleBusy = true;
      battle.playerIdx = idx;
      battle.playerActive = state.party[idx];
      battle.playerStages = BattleEngine.createStages();
      ui.renderBattleHud(battle);
      await sayBattle(`¡Adelante, ${battle.playerActive.name}!`, 950);
      await enemyFreeTurn();
    }

    async function attemptRun() {
      if (battleBusy) return;
      battleBusy = true;
      if (battle.isTrainer) {
        await sayBattle('¡No puedes huir de un combate contra un entrenador!', 1150);
        showBattleRootMenu();
        return;
      }
      Audio.sfx.cancel();
      await sayBattle('¡Escapaste sin problemas!', 900);
      endBattle('run');
    }

    function endBattle() {
      battle = null;
      battleBusy = false;
      state.mode = 'overworld';
      ui.stopBattleHudAnim();
      ui.showScreen('overworld');
      ui.updateOverworldHud(state);
      autoSave(true);
    }

    const modalHandlers = {
      onMakeLead(idx) {
        if (idx <= 0 || idx >= state.party.length) return;
        const picked = state.party.splice(idx, 1)[0];
        state.party.unshift(picked);
        Audio.sfx.confirm();
        autoSave(false);
        ui.renderMenuTab('party', state, modalHandlers);
      },
      onUsePotionOverworld(idx) {
        const mon = state.party[idx];
        if (!mon || mon.hp >= mon.maxHp || (state.bag.potions || 0) <= 0) return;
        state.bag.potions -= 1;
        mon.hp = Math.min(mon.maxHp, mon.hp + 20);
        Audio.sfx.heal();
        autoSave(false);
        ui.renderMenuTab('party', state, modalHandlers);
      },
      onWithdrawFromPc(pcIdx) {
        const mon = state.pcBox[pcIdx];
        if (!mon) return;
        state.pcBox.splice(pcIdx, 1);
        if (state.party.length < 6) {
          state.party.push(mon);
        } else {
          const swapped = state.party.pop();
          state.party.push(mon);
          state.pcBox.push(swapped);
        }
        Audio.sfx.confirm();
        autoSave(false);
        ui.renderMenuTab('pc', state, modalHandlers);
      },
    };

    function toggleMenu() {
      if (state.mode !== 'overworld' || dialogueActive) return;
      if (ui.isModalOpen()) {
        ui.closeModal();
        Audio.sfx.cancel();
        return;
      }
      Audio.sfx.blip();
      ui.openModal();
      ui.renderMenuTab(state.activeTab, state, modalHandlers);
    }

    ui.els.btnContinue.addEventListener('click', loadSavedGame);
    ui.els.btnNewGame.addEventListener('click', () => {
      if (Storage.hasSave()) {
        const ok = global.confirm('Ya existe una partida guardada. ¿Empezar una nueva partida?');
        if (!ok) return;
      }
      startNewGameFlow();
    });
    ui.els.btnBackTitle.addEventListener('click', () => {
      Audio.sfx.cancel();
      refreshTitleScreen();
    });

    global.document.querySelectorAll('.trainer-card').forEach((btn) => {
      btn.addEventListener('click', () => pickTrainer(btn.dataset.trainer));
    });
    global.document.querySelectorAll('.starter-card').forEach((btn) => {
      btn.addEventListener('click', () => previewStarter(btn.dataset.starter));
    });
    ui.els.btnConfirmStarter.addEventListener('click', confirmStarter);
    ui.els.btnCancelStarter.addEventListener('click', () => {
      Audio.sfx.cancel();
      pendingStarterId = null;
      ui.els.starterConfirm.classList.add('hidden');
      global.document.querySelectorAll('.starter-card').forEach((c) => c.classList.remove('selected'));
    });

    ui.els.dialogueBox.addEventListener('click', advanceDialogue);
    ui.els.battleMsgBox.addEventListener('click', () => { if (battleWaitResolve) battleWaitResolve(); });

    ui.els.battleMenuRoot.querySelectorAll('.b-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (battleBusy || !battle) return;
        const action = btn.dataset.action;
        Audio.sfx.blip();
        if (action === 'fight') {
          ui.renderBattleMoves(battle.playerActive, executeTurnWithMove);
          ui.setBattlePanelView('moves', '', false);
        } else if (action === 'bag') {
          ui.renderBattleBag(state.bag, battle.isTrainer, useBattleItem);
          ui.setBattlePanelView('bag', '', false);
        } else if (action === 'party') {
          ui.renderBattleParty(state.party, battle.playerIdx, false, switchBattlePokemon);
          ui.setBattlePanelView('party', '', false);
        } else if (action === 'run') {
          attemptRun();
        }
      });
    });

    [ui.els.btnMovesBack, ui.els.btnBagBack, ui.els.btnPartyBack].forEach((b) => {
      b.addEventListener('click', () => {
        if (battleBusy || !battle) return;
        Audio.sfx.cancel();
        showBattleRootMenu();
      });
    });

    ui.els.btnSound.addEventListener('click', () => {
      const muted = Audio.toggleMute();
      ui.els.btnSound.textContent = muted ? '🔇' : '🔊';
    });

    ui.els.btnMenuTop.addEventListener('click', toggleMenu);
    ui.els.btnSelectMenu.addEventListener('click', toggleMenu);
    ui.els.btnCloseModal.addEventListener('click', () => { ui.closeModal(); Audio.sfx.cancel(); });
    ui.els.modalTabs.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeTab = btn.dataset.tab;
        Audio.sfx.blip();
        ui.renderMenuTab(state.activeTab, state, modalHandlers);
      });
    });
    ui.els.btnManualSave.addEventListener('click', () => { Audio.sfx.confirm(); autoSave(true); });
    ui.els.btnToTitle.addEventListener('click', () => { autoSave(false); Audio.sfx.cancel(); refreshTitleScreen(); });

    function pushDir(dir) { if (!heldDirs.includes(dir)) heldDirs.unshift(dir); }
    function releaseDir(dir) { const i = heldDirs.indexOf(dir); if (i >= 0) heldDirs.splice(i, 1); }

    global.document.querySelectorAll('.dpad-btn').forEach((btn) => {
      const dir = btn.dataset.dir;
      const onDown = (e) => { e.preventDefault(); btn.classList.add('active'); pushDir(dir); };
      const onUp = (e) => { e.preventDefault(); btn.classList.remove('active'); releaseDir(dir); };
      btn.addEventListener('pointerdown', onDown);
      btn.addEventListener('pointerup', onUp);
      btn.addEventListener('pointercancel', onUp);
      btn.addEventListener('pointerleave', onUp);
    });

    function triggerA() {
      if (state.mode === 'title') {
        if (Storage.hasSave()) loadSavedGame();
        else startNewGameFlow();
        return;
      }
      if (state.mode === 'overworld') { handleInteract(); return; }
      if (state.mode === 'battle' && battleWaitResolve) battleWaitResolve();
    }

    function triggerB() {
      if (ui.isModalOpen()) { ui.closeModal(); Audio.sfx.cancel(); return; }
      if (state.mode === 'overworld' && dialogueActive) { advanceDialogue(); return; }
      if (state.mode === 'battle' && !battleBusy && battle) { Audio.sfx.cancel(); showBattleRootMenu(); }
    }

    global.document.getElementById('btn-a').addEventListener('click', triggerA);
    global.document.getElementById('btn-b').addEventListener('click', triggerB);
    // Holding B makes the player run (FireRed's Running Shoes).
    global.document.getElementById('btn-b').addEventListener('pointerdown', () => { bHeld = true; });
    global.document.getElementById('btn-b').addEventListener('pointerup', () => { bHeld = false; });
    global.document.getElementById('btn-b').addEventListener('pointercancel', () => { bHeld = false; });
    global.document.getElementById('btn-b').addEventListener('pointerleave', () => { bHeld = false; });

    const keyToDir = {
      ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
      ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    };

    global.addEventListener('keydown', (e) => {
      const dir = keyToDir[e.code];
      if (dir) { e.preventDefault(); pushDir(dir); return; }
      if (e.code === 'Enter' || e.code === 'KeyZ' || e.code === 'Space') {
        if (state.mode === 'overworld' || state.mode === 'battle') { e.preventDefault(); triggerA(); }
        return;
      }
      if (e.code === 'Escape' || e.code === 'KeyX' || e.code === 'Backspace') {
        e.preventDefault(); bHeld = true; triggerB(); return;
      }
      if (e.code === 'KeyM') { e.preventDefault(); toggleMenu(); }
    });

    global.addEventListener('keyup', (e) => {
      const dir = keyToDir[e.code];
      if (dir) releaseDir(dir);
      if (e.code === 'Escape' || e.code === 'KeyX' || e.code === 'Backspace') bHeld = false;
    });
    global.addEventListener('blur', () => { heldDirs.length = 0; bHeld = false; });

    function frame(nowMs) {
      try {
        if (state.mode === 'overworld') {
          if (state.isMoving) {
            const t = Math.min(1, (nowMs - state.moveStartMs) / state.moveDurationMs);
            state.visualPos.x = state.moveFrom.x + (state.moveTo.x - state.moveFrom.x) * t;
            state.visualPos.y = state.moveFrom.y + (state.moveTo.y - state.moveFrom.y) * t;
            // Walk cycle tied to the step (FireRed): frame 1 in the first half,
            // frame 2 in the second half, frame 0 when standing still.
            state.stepFrame = t < 0.5 ? 1 : 2;
            if (t >= 1) finishStep();
          }
          if (!state.isMoving && heldDirs.length > 0 && !transitioning) {
            const dir = heldDirs[0];
            if (dir !== state.playerPos.dir) {
              // First press only turns the player (FireRed); keep holding to walk.
              state.playerPos.dir = dir;
              lastTurnMs = nowMs;
            } else if (nowMs - lastTurnMs >= Tokens.timing.turnDelayMs) {
              tryStartStep(dir, nowMs);
            }
          }
          // Los NPC de fuera no vagan mientras estás dentro del Centro.
          if (state.map === 'outdoor') updateNpcWander(nowMs);
          if (state.map === 'center') renderer.renderCenter(state, nowMs);
          else renderer.renderOverworld(state, nowMs);
        } else if (state.mode === 'battle' && battle) {
          renderer.renderBattle(battle, nowMs);
        }
      } catch (err) {
        // A single bad frame must never kill the loop (and freeze the
        // whole game with nothing repainting): log it and keep going.
        if (global.console && global.console.error) global.console.error(err);
      } finally {
        global.requestAnimationFrame(frame);
      }
    }

    refreshTitleScreen();
    global.requestAnimationFrame(frame);
  }

  // Sprites are embedded PNG data: wait for them before booting, so the
  // first frame never shows placeholder boxes.
  function bootWhenReady() {
    PokeRedondela.Sprites.loadAll().then(bootGame);
  }

  if (global.document.readyState === 'loading') {
    global.document.addEventListener('DOMContentLoaded', bootWhenReady);
  } else {
    bootWhenReady();
  }
})(window);