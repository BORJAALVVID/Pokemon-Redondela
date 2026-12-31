(function (global) {
  'use strict';

  const PokeRedondela = global.PokeRedondela || (global.PokeRedondela = {});
  const Data = PokeRedondela.Data;
  const Sprites = PokeRedondela.Sprites;
  const T = PokeRedondela.Tokens;

  // Etiquetas de estado como en Rojo Fuego (PAR, QMD) en vez del código interno.
  const STATUS_LABELS = { par: 'PAR', burn: 'QMD' };

  function createUI() {
    const $ = (id) => global.document.getElementById(id);

    const els = {
      screenTitle: $('screen-title'),
      screenTrainer: $('screen-trainer'),
      screenStarter: $('screen-starter'),
      screenBattle: $('screen-battle'),
      overworldHud: $('overworld-hud'),
      hudLocation: $('hud-location'),
      hudTrainerName: $('hud-trainer-name'),
      hudBadgeIndicator: $('hud-badge-indicator'),
      toast: $('toast'),
      savePreview: $('save-preview'),
      btnContinue: $('btn-continue'),
      btnNewGame: $('btn-new-game'),
      btnBackTitle: $('btn-back-title'),
      titleMascotRow: $('title-mascot-row'),
      profIntroText: $('prof-intro-text'),
      starterConfirm: $('starter-confirm'),
      starterConfirmText: $('starter-confirm-text'),
      btnConfirmStarter: $('btn-confirm-starter'),
      btnCancelStarter: $('btn-cancel-starter'),
      dialogueBox: $('dialogue-box'),
      dialogueSpeaker: $('dialogue-speaker'),
      dialogueText: $('dialogue-text'),
      dialogueChoices: $('dialogue-choices'),
      dialogueArrow: $('dialogue-arrow'),
      modalMenu: $('modal-menu'),
      modalTitle: $('modal-title'),
      modalTabs: $('modal-tabs'),
      modalBody: $('modal-body'),
      btnCloseModal: $('btn-close-modal'),
      btnManualSave: $('btn-manual-save'),
      btnToTitle: $('btn-to-title'),
      btnSound: $('btn-sound'),
      btnMenuTop: $('btn-menu-top'),
      btnSelectMenu: $('btn-select-menu'),
      // Battle HUD
      enemyHud: $('enemy-hud'),
      enemyName: $('enemy-name'),
      enemyLv: $('enemy-lv'),
      enemyHpFill: $('enemy-hp-fill'),
      enemyStatus: $('enemy-status'),
      enemyPartyDots: $('enemy-party-dots'),
      playerName: $('player-name'),
      playerLv: $('player-lv'),
      playerHpFill: $('player-hp-fill'),
      playerHpText: $('player-hp-text'),
      playerStatus: $('player-status'),
      playerExpFill: $('player-exp-fill'),
      battleMsgBox: $('battle-msg-box'),
      battleMsgText: $('battle-msg-text'),
      battleMsgArrow: $('battle-msg-arrow'),
      battleMenuRoot: $('battle-menu-root'),
      battleMenuMoves: $('battle-menu-moves'),
      movesGrid: $('moves-grid'),
      moveMetaInfo: $('move-meta-info'),
      btnMovesBack: $('btn-moves-back'),
      battleMenuBag: $('battle-menu-bag'),
      battleBagList: $('battle-bag-list'),
      btnBagBack: $('btn-bag-back'),
      battleMenuParty: $('battle-menu-party'),
      battlePartyList: $('battle-party-list'),
      btnPartyBack: $('btn-party-back'),
      screenFlash: $('screen-flash'),
      screenFade: $('screen-fade'),
    };

    let toastTimer = null;
    // Location banner fade (FireRed): the "Alameda de Redondela" pill
    // disappears a few seconds after entering the overworld.
    let hudFadeTimer = null;
    // Animated HP drain (FireRed): numbers tick down with a tick sound.
    let hudTweenTimer = null;
    let hudTweenId = 0;
    // Typewriter text (FireRed): letters appear one by one.
    let typeTimer = null;
    let typeSeq = 0;

    function mountImg(containerId, src, alt) {
      const box = $(containerId);
      if (!box) return;
      box.innerHTML = '';
      const img = global.document.createElement('img');
      img.src = src;
      img.alt = alt || '';
      box.appendChild(img);
    }

    function hydrateStaticSprites() {
      mountImg('sprite-kino', Sprites.getCharacterDataUrl('kino'), 'Kino');
      mountImg('sprite-clau', Sprites.getCharacterDataUrl('clau'), 'Clau');
      mountImg('sprite-prof-intro', Sprites.getCharacterDataUrl('professor'), 'Profesor Viaducto');
      mountImg('sprite-starter-bulbasaur', Sprites.getPokemonDataUrl('bulbasaur'), 'Bulbasaur');
      mountImg('sprite-starter-charmander', Sprites.getPokemonDataUrl('charmander'), 'Charmander');
      mountImg('sprite-starter-squirtle', Sprites.getPokemonDataUrl('squirtle'), 'Squirtle');

      if (els.titleMascotRow) {
        els.titleMascotRow.innerHTML = '';
        ['bulbasaur', 'charmander', 'squirtle', 'pikachu'].forEach((id) => {
          const img = global.document.createElement('img');
          img.src = Sprites.getPokemonDataUrl(id);
          img.alt = id;
          els.titleMascotRow.appendChild(img);
        });
      }
    }

    function setTheme(theme) {
      global.document.body.classList.remove('theme-blue', 'theme-purple');
      global.document.body.classList.add(theme === 'purple' ? 'theme-purple' : 'theme-blue');
    }

    function showScreen(mode) {
      els.screenTitle.classList.toggle('hidden', mode !== 'title');
      els.screenTrainer.classList.toggle('hidden', mode !== 'trainer');
      els.screenStarter.classList.toggle('hidden', mode !== 'starter');
      els.screenBattle.classList.toggle('hidden', mode !== 'battle');
      els.overworldHud.classList.toggle('hidden', mode !== 'overworld');
      // Location banner, FireRed style: it shows when entering the area
      // and fades away after a few seconds, so it never sits on top of
      // the scene (it used to cover the PokéCenter roof permanently).
      if (mode === 'overworld') {
        els.hudLocation.classList.remove('hud-fade');
        if (hudFadeTimer) global.clearTimeout(hudFadeTimer);
        hudFadeTimer = global.setTimeout(() => {
          els.hudLocation.classList.add('hud-fade');
        }, 3500);
      } else if (hudFadeTimer) {
        global.clearTimeout(hudFadeTimer);
        hudFadeTimer = null;
      }
    }

    function updateTitleSavePreview(saveData) {
      if (!saveData) {
        els.btnContinue.classList.add('hidden');
        els.savePreview.classList.add('hidden');
        return;
      }
      const lead = saveData.party[0];
      const badges = (saveData.badges || []).length;
      els.btnContinue.classList.remove('hidden');
      els.savePreview.classList.remove('hidden');
      els.savePreview.innerHTML = `
        <span><strong>${saveData.trainer.name}</strong> · ${lead ? lead.name + ' Nv.' + lead.level : 'Equipo'}</span>
        <span>🏅 ${badges} · ${saveData.party.length} PKMN</span>
      `;
    }

    function updateOverworldHud(state) {
      if (!state.trainer) return;
      els.hudTrainerName.textContent = state.trainer.name;
      const badgeCount = state.badges.length;
      els.hudBadgeIndicator.textContent = badgeCount > 0 ? `🏅 Alameda (x${Math.max(1, state.rivalWins)})` : '🏅 0';
    }

    // Cambia la etiqueta de zona ("Alameda de Redondela" / "Centro Pokémon")
    // con el mismo fundido de 3,5 s que al entrar en una zona (FireRed).
    function setLocationLabel(text) {
      els.hudLocation.textContent = text;
      els.hudLocation.classList.remove('hud-fade');
      if (hudFadeTimer) global.clearTimeout(hudFadeTimer);
      hudFadeTimer = global.setTimeout(() => {
        els.hudLocation.classList.add('hud-fade');
      }, 3500);
    }

    function showToast(msg) {
      els.toast.textContent = msg;
      els.toast.classList.remove('hidden');
      if (toastTimer) global.clearTimeout(toastTimer);
      toastTimer = global.setTimeout(() => {
        els.toast.classList.add('hidden');
      }, T.timing.toastDurationMs);
    }

    function hpColor(ratio) {
      if (ratio > 0.5) return T.colors.hpHigh;
      if (ratio > 0.2) return T.colors.hpMid;
      return T.colors.hpLow;
    }

    // Hides the enemy HP box while a trainer is still holding the ball
    // (the challenge must not name the Pokémon before the throw); the
    // content is untouched, only the box itself is hidden.
    function setEnemyHudHidden(hidden) {
      if (els.enemyHud) els.enemyHud.classList.toggle('hidden', !!hidden);
    }

    function renderBattleHud(battleState) {
      const e = battleState.enemyActive;
      const p = battleState.playerActive;

      if (e) {
        const eRatio = Math.max(0, e.hp / Math.max(1, e.maxHp));
        els.enemyName.textContent = e.name.toUpperCase();
        els.enemyLv.textContent = `Nv.${e.level}`;
        els.enemyHpFill.style.width = `${Math.round(eRatio * 100)}%`;
        els.enemyHpFill.style.backgroundColor = hpColor(eRatio);
        els.enemyStatus.classList.toggle('hidden', !e.status);
        els.enemyStatus.textContent = e.status ? (STATUS_LABELS[e.status] || e.status.toUpperCase()) : '';
      }

      if (battleState.isTrainer) {
        els.enemyPartyDots.classList.remove('hidden');
        els.enemyPartyDots.textContent = battleState.enemyParty
          .map((m) => (m.hp > 0 ? '●' : '○'))
          .join('');
      } else {
        els.enemyPartyDots.classList.add('hidden');
      }

      if (p) {
        const pRatio = Math.max(0, p.hp / Math.max(1, p.maxHp));
        els.playerName.textContent = p.name.toUpperCase();
        els.playerLv.textContent = `Nv.${p.level}`;
        els.playerHpFill.style.width = `${Math.round(pRatio * 100)}%`;
        els.playerHpFill.style.backgroundColor = hpColor(pRatio);
        els.playerStatus.classList.toggle('hidden', !p.status);
        els.playerStatus.textContent = p.status ? (STATUS_LABELS[p.status] || p.status.toUpperCase()) : '';

        const curFloor = Data.expForLevel(p.level);
        const span = Math.max(1, p.nextLevelExp - curFloor);
        const expRatio = Math.max(0, Math.min(1, (p.exp - curFloor) / span));
        els.playerExpFill.style.width = `${Math.round(expRatio * 100)}%`;

        // Animated HP drain (FireRed): the numbers tick down with a tick
        // sound instead of jumping straight to the new value.
        const prevShown = els.playerHpText.dataset.shownHp;
        const shownFrom = prevShown !== undefined && prevShown !== '' ? parseInt(prevShown, 10) : p.hp;
        if (shownFrom !== p.hp && !Number.isNaN(shownFrom)) {
          animateHpText(p, shownFrom);
        } else {
          els.playerHpText.textContent = `${p.hp}/${p.maxHp}`;
          els.playerHpText.dataset.shownHp = String(p.hp);
        }
      }
    }

    function animateHpText(pokemon, fromHp) {
      hudTweenId += 1;
      const myId = hudTweenId;
      if (hudTweenTimer) global.clearTimeout(hudTweenTimer);
      let shown = fromHp;
      const step = () => {
        if (myId !== hudTweenId) return;
        const target = pokemon.hp;
        if (shown === target) {
          els.playerHpText.textContent = `${target}/${pokemon.maxHp}`;
          els.playerHpText.dataset.shownHp = String(target);
          hudTweenTimer = null;
          return;
        }
        // Drain ~1 HP every 18 ms (faster for big drops), like FireRed.
        const diff = Math.abs(shown - target);
        shown += shown < target ? Math.max(1, Math.ceil(diff / 8)) : -Math.max(1, Math.ceil(diff / 8));
        els.playerHpText.textContent = `${shown}/${pokemon.maxHp}`;
        els.playerHpText.dataset.shownHp = String(shown);
        if (PokeRedondela.Audio && PokeRedondela.Audio.sfx) PokeRedondela.Audio.sfx.hpTick();
        hudTweenTimer = global.setTimeout(step, 18);
      };
      step();
    }

    // Stops any HP drain animation still running (battle over).
    function stopBattleHudAnim() {
      hudTweenId += 1;
      if (hudTweenTimer) {
        global.clearTimeout(hudTweenTimer);
        hudTweenTimer = null;
      }
      // Forget the last shown HP so the next battle starts at its real value.
      if (els.playerHpText) els.playerHpText.dataset.shownHp = '';
      typeSeq += 1;
      if (typeTimer) {
        global.clearTimeout(typeTimer);
        typeTimer = null;
      }
    }

    // Typewriter text (FireRed): letters appear one by one, ~14 ms each.
    let typeEl = null;
    let typeFull = '';
    function typeInto(el, text) {
      typeSeq += 1;
      const seq = typeSeq;
      if (typeTimer) {
        global.clearTimeout(typeTimer);
        typeTimer = null;
      }
      typeEl = el;
      typeFull = text;
      el.textContent = '';
      let i = 0;
      const tick = () => {
        if (seq !== typeSeq) return;
        i += 1;
        el.textContent = text.slice(0, i);
        if (i < text.length) {
          typeTimer = global.setTimeout(tick, 14);
        } else {
          typeTimer = null;
        }
      };
      tick();
    }

    function isTyping() {
      return typeTimer !== null;
    }

    // A completes the text instantly instead of advancing (FireRed).
    function completeTyping() {
      if (typeTimer) {
        global.clearTimeout(typeTimer);
        typeTimer = null;
      }
      if (typeEl) typeEl.textContent = typeFull;
    }

    function setBattlePanelView(view, messageText, showArrow) {
      els.battleMsgArrow.classList.toggle('hidden', !showArrow);
      els.battleMsgBox.classList.toggle('hidden', view === 'moves' || view === 'bag' || view === 'party');
      els.battleMenuRoot.classList.toggle('hidden', view !== 'root');
      els.battleMenuMoves.classList.toggle('hidden', view !== 'moves');
      els.battleMenuBag.classList.toggle('hidden', view !== 'bag');
      els.battleMenuParty.classList.toggle('hidden', view !== 'party');
      if (typeof messageText === 'string') {
        // The message must always fit its box (no clipping, ever): put the
        // full text in, measure the real box, and shrink (compact, then
        // tiny) until it fits; only then start the typewriter.
        const box = els.battleMsgBox;
        if (box && typeof box.scrollHeight === 'number') {
          els.battleMsgText.textContent = messageText;
          box.classList.remove('compact', 'tiny');
          if (box.scrollHeight > box.clientHeight) {
            box.classList.add('compact');
            if (box.scrollHeight > box.clientHeight) {
              box.classList.add('tiny');
              if (box.scrollHeight > box.clientHeight && global.console) {
                global.console.warn('[battle] mensaje demasiado largo para la caja: ' + messageText);
              }
            }
          }
        }
        typeInto(els.battleMsgText, messageText);
      }
    }

    function renderBattleMoves(pokemon, onPickMove) {
      els.movesGrid.innerHTML = '';
      els.moveMetaInfo.textContent = 'Toca un movimiento para atacar';
      pokemon.moves.forEach((slot, idx) => {
        const def = Data.MOVES[slot.id];
        if (!def) return;
        const btn = global.document.createElement('button');
        btn.type = 'button';
        btn.className = 'move-btn';
        btn.disabled = slot.pp <= 0;
        btn.innerHTML = `
          <div class="move-btn-top">
            <span class="move-btn-name">${def.name}</span>
            <span class="move-btn-pp">${slot.pp}/${slot.maxPp}</span>
          </div>
          <div><span class="type-badge type-${def.type}">${Data.TYPE_LABELS[def.type]}</span></div>
        `;
        btn.addEventListener('mouseenter', () => {
          els.moveMetaInfo.textContent = `${def.desc}${def.power ? ' (Pot. ' + def.power + ')' : ''}`;
        });
        btn.addEventListener('click', () => onPickMove(idx));
        els.movesGrid.appendChild(btn);
      });
    }

    function renderBattleBag(bag, isTrainer, onUseItem) {
      els.battleBagList.innerHTML = '';
      const items = [
        { id: 'pokeballs', name: 'Poké Ball', count: bag.pokeballs || 0, desc: 'Captura Pokémon salvajes' },
        { id: 'potions', name: 'Poción', count: bag.potions || 0, desc: 'Restaura 20 PS' },
      ];

      items.forEach((item) => {
        const btn = global.document.createElement('button');
        btn.type = 'button';
        btn.className = 'list-item-btn';
        const blocked = item.count <= 0;
        btn.disabled = blocked;
        btn.innerHTML = `
          <span>${item.name} <small style="color:#5a6672">(${item.desc})</small></span>
          <span>x${item.count}</span>
        `;
        btn.addEventListener('click', () => onUseItem(item.id));
        els.battleBagList.appendChild(btn);
      });
    }

    function renderBattleParty(party, activeIndex, forcedSwitch, onPickIndex) {
      els.battlePartyList.innerHTML = '';
      els.btnPartyBack.classList.toggle('hidden', !!forcedSwitch);
      party.forEach((mon, idx) => {
        const btn = global.document.createElement('button');
        btn.type = 'button';
        btn.className = 'list-item-btn';
        const disabled = mon.hp <= 0 || idx === activeIndex;
        btn.disabled = disabled;
        btn.innerHTML = `
          <span>${mon.name} Nv.${mon.level}${idx === activeIndex ? ' ★' : ''}</span>
          <span>PS ${mon.hp}/${mon.maxHp}</span>
        `;
        btn.addEventListener('click', () => onPickIndex(idx));
        els.battlePartyList.appendChild(btn);
      });
    }

    function showDialogue(speaker, text, choices) {
      els.dialogueBox.classList.remove('hidden');
      if (speaker) {
        els.dialogueSpeaker.textContent = speaker;
        els.dialogueSpeaker.classList.remove('hidden');
      } else {
        els.dialogueSpeaker.classList.add('hidden');
      }
      els.dialogueText.textContent = text;
      typeInto(els.dialogueText, text);
      els.dialogueChoices.innerHTML = '';

      if (choices && choices.length > 0) {
        els.dialogueChoices.classList.remove('hidden');
        els.dialogueArrow.classList.add('hidden');
        choices.forEach((ch) => {
          const b = global.document.createElement('button');
          b.type = 'button';
          b.className = ch.primary ? 'fr-btn fr-btn-primary btn-sm' : 'fr-btn fr-btn-ghost btn-sm';
          b.textContent = ch.label;
          b.addEventListener('click', (e) => {
            e.stopPropagation();
            ch.onSelect();
          });
          els.dialogueChoices.appendChild(b);
        });
      } else {
        els.dialogueChoices.classList.add('hidden');
        els.dialogueArrow.classList.remove('hidden');
      }
    }

    function hideDialogue() {
      els.dialogueBox.classList.add('hidden');
      els.dialogueChoices.innerHTML = '';
    }

    function renderMenuTab(tab, state, handlers) {
      els.modalTabs.querySelectorAll('.tab-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.tab === tab);
      });
      els.modalBody.innerHTML = '';

      if (tab === 'party') {
        if (!state.party.length) {
          els.modalBody.innerHTML = '<div class="empty-state">No tienes Pokémon en tu equipo.</div>';
          return;
        }
        state.party.forEach((mon, idx) => {
          const card = global.document.createElement('div');
          card.className = 'party-card' + (idx === 0 ? ' lead-card' : '');
          const ratio = Math.max(0, mon.hp / Math.max(1, mon.maxHp));
          card.innerHTML = `
            <img src="${Sprites.getPokemonDataUrl(mon.speciesId)}" alt="${mon.name}" />
            <div class="party-card-info">
              <div class="party-card-top">
                <span>${mon.name} ${idx === 0 ? '★' : ''}</span>
                <span>Nv.${mon.level} · ${mon.hp}/${mon.maxHp}</span>
              </div>
              <div class="hp-track" style="margin-top:4px">
                <div class="hp-fill" style="width:${Math.round(ratio * 100)}%;background:${hpColor(ratio)}"></div>
              </div>
            </div>
            <div class="party-card-actions"></div>
          `;
          const actions = card.querySelector('.party-card-actions');
          if (idx > 0) {
            const leadBtn = global.document.createElement('button');
            leadBtn.type = 'button';
            leadBtn.className = 'mini-back-btn';
            leadBtn.textContent = '1.º';
            leadBtn.title = 'Poner primero en combate';
            leadBtn.addEventListener('click', () => handlers.onMakeLead(idx));
            actions.appendChild(leadBtn);
          }
          if (mon.hp < mon.maxHp && (state.bag.potions || 0) > 0) {
            const healBtn = global.document.createElement('button');
            healBtn.type = 'button';
            healBtn.className = 'mini-back-btn';
            healBtn.textContent = '+Poción';
            healBtn.addEventListener('click', () => handlers.onUsePotionOverworld(idx));
            actions.appendChild(healBtn);
          }
          els.modalBody.appendChild(card);
        });
        return;
      }

      if (tab === 'bag') {
        const rows = [
          { name: 'Poké Ball', count: state.bag.pokeballs || 0, desc: 'Se lanza en combates salvajes para capturar Pokémon.' },
          { name: 'Poción', count: state.bag.potions || 0, desc: 'Restaura 20 PS a un Pokémon herido.' },
        ];
        rows.forEach((r) => {
          const tile = global.document.createElement('div');
          tile.className = 'stat-tile';
          tile.innerHTML = `
            <div class="party-card-top"><span>${r.name}</span><span>x${r.count}</span></div>
            <div style="font-size:0.7rem;color:#5a6672;margin-top:3px">${r.desc}</div>
          `;
          els.modalBody.appendChild(tile);
        });
        return;
      }

      if (tab === 'card') {
        const hasBadge = state.badges.includes('alameda');
        const grid = global.document.createElement('div');
        grid.className = 'card-stat-grid';
        grid.innerHTML = `
          <div class="stat-tile"><div class="stat-tile-label">Entrenador</div><div class="stat-tile-val">${state.trainer.name} (${state.trainer.label})</div></div>
          <div class="stat-tile"><div class="stat-tile-label">Medalla</div><div class="stat-tile-val">${hasBadge ? '🏅 Medalla Alameda' : 'Sin medalla aún'}</div></div>
          <div class="stat-tile"><div class="stat-tile-label">Victorias al Rival</div><div class="stat-tile-val">${state.rivalWins}</div></div>
          <div class="stat-tile"><div class="stat-tile-label">Especies capturadas</div><div class="stat-tile-val">${state.caughtSpecies.length} / 12</div></div>
        `;
        els.modalBody.appendChild(grid);
        return;
      }

      if (tab === 'pc') {
        if (!state.pcBox.length) {
          els.modalBody.innerHTML = '<div class="empty-state">Tu PC de Redondela está vacío. Los Pokémon extra capturados aparecerán aquí.</div>';
          return;
        }
        state.pcBox.forEach((mon, idx) => {
          const card = global.document.createElement('div');
          card.className = 'party-card';
          card.innerHTML = `
            <img src="${Sprites.getPokemonDataUrl(mon.speciesId)}" alt="${mon.name}" />
            <div class="party-card-info">
              <div class="party-card-top"><span>${mon.name}</span><span>Nv.${mon.level}</span></div>
            </div>
            <div class="party-card-actions"></div>
          `;
          const btn = global.document.createElement('button');
          btn.type = 'button';
          btn.className = 'mini-back-btn';
          btn.textContent = state.party.length < 6 ? 'Sacar' : 'Cambiar';
          btn.addEventListener('click', () => handlers.onWithdrawFromPc(idx));
          card.querySelector('.party-card-actions').appendChild(btn);
          els.modalBody.appendChild(card);
        });
      }
    }

    function openModal() { els.modalMenu.classList.remove('hidden'); }
    function closeModal() { els.modalMenu.classList.add('hidden'); }
    function isModalOpen() { return !els.modalMenu.classList.contains('hidden'); }

    return Object.freeze({
      els,
      hydrateStaticSprites,
      setTheme,
      showScreen,
      updateTitleSavePreview,
      updateOverworldHud,
      setLocationLabel,
      showToast,
      renderBattleHud,
      setEnemyHudHidden,
      stopBattleHudAnim,
      isTyping,
      completeTyping,
      setBattlePanelView,
      renderBattleMoves,
      renderBattleBag,
      renderBattleParty,
      showDialogue,
      hideDialogue,
      renderMenuTab,
      openModal,
      closeModal,
      isModalOpen,
    });
  }

  PokeRedondela.createUI = createUI;
})(window);