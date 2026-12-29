(function (global) {
  'use strict';

  const PokeRedondela = global.PokeRedondela || (global.PokeRedondela = {});
  const { canvas: C, colors: Col } = PokeRedondela.Tokens;
  const World = PokeRedondela.World;
  const Sprites = PokeRedondela.Sprites;

  /**
   * Dedicated 2D Canvas Renderer for Overworld (Alameda de Redondela)
   * and FireRed Battle Scene.
   */
  function createRenderer(worldCanvas, battleCanvas) {
    const wCtx = worldCanvas.getContext('2d');
    const bCtx = battleCanvas.getContext('2d');
    wCtx.imageSmoothingEnabled = false;
    bCtx.imageSmoothingEnabled = false;

    function drawTile(ctx, tile, px, py, timeMs, tx, ty) {
      const s = C.tileSize;

      // Base grass under most tiles
      ctx.fillStyle = (tx + ty) % 2 === 0 ? Col.grassLight : Col.grassMid;
      ctx.fillRect(px, py, s, s);

      if (tile === 'P') {
        ctx.fillStyle = Col.pathBase;
        ctx.fillRect(px, py, s, s);
        ctx.fillStyle = Col.pathStone;
        ctx.fillRect(px + 2, py + 2, 5, 4);
        ctx.fillRect(px + 9, py + 8, 5, 5);
        ctx.fillStyle = Col.pathBorder;
        ctx.fillRect(px, py + s - 1, s, 1);
        return;
      }

      if (tile === 'G') {
        const sway = Math.floor(timeMs / 420) % 2;
        ctx.fillStyle = Col.tallGrassBase;
        ctx.fillRect(px, py, s, s);
        ctx.fillStyle = Col.tallGrassBlade;
        for (let i = 1; i < 14; i += 4) {
          ctx.fillRect(px + i + sway, py + 2, 2, 6);
          ctx.fillRect(px + i + (1 - sway), py + 9, 2, 6);
        }
        ctx.fillStyle = Col.tallGrassHighlight;
        ctx.fillRect(px + 2 + sway, py + 2, 2, 2);
        ctx.fillRect(px + 10 + (1 - sway), py + 9, 2, 2);
        return;
      }

      if (tile === 'W') {
        const blink = Math.floor(timeMs / 500) % 2;
        ctx.fillStyle = blink ? '#ff6888' : '#ffe858';
        ctx.fillRect(px + 3, py + 4, 3, 3);
        ctx.fillStyle = blink ? '#ffe858' : '#ff6888';
        ctx.fillRect(px + 10, py + 9, 3, 3);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(px + 4, py + 5, 1, 1);
        ctx.fillRect(px + 11, py + 10, 1, 1);
        return;
      }

      if (tile === 'T') {
        ctx.fillStyle = Col.treeTrunk;
        ctx.fillRect(px + 6, py + 11, 4, 5);
        ctx.fillStyle = Col.treeLeafDark;
        ctx.fillRect(px + 1, py + 2, 14, 10);
        ctx.fillStyle = Col.treeLeafMid;
        ctx.fillRect(px + 2, py + 1, 12, 9);
        ctx.fillStyle = Col.treeLeafLight;
        ctx.fillRect(px + 4, py + 2, 6, 4);
        return;
      }

      if (tile === 'B') {
        ctx.fillStyle = Col.pathBase;
        ctx.fillRect(px, py, s, s);
        ctx.fillStyle = Col.benchMetal;
        ctx.fillRect(px + 2, py + 11, 2, 4);
        ctx.fillRect(px + 12, py + 11, 2, 4);
        ctx.fillStyle = Col.benchDark;
        ctx.fillRect(px + 1, py + 4, 14, 7);
        ctx.fillStyle = Col.benchWood;
        ctx.fillRect(px + 1, py + 5, 14, 2);
        ctx.fillRect(px + 1, py + 8, 14, 2);
        return;
      }

      if (tile === 'F') {
        const pulse = Math.floor(timeMs / 240) % 2;
        ctx.fillStyle = Col.fountainStoneDark;
        ctx.fillRect(px, py, s, s);
        ctx.fillStyle = Col.fountainStone;
        ctx.fillRect(px + 1, py + 1, s - 2, s - 2);
        ctx.fillStyle = Col.waterDeep;
        ctx.fillRect(px + 3, py + 3, s - 6, s - 6);
        ctx.fillStyle = Col.waterLight;
        ctx.fillRect(px + 4 + pulse, py + 4, 5, 5);
        ctx.fillStyle = Col.waterFoam;
        ctx.fillRect(px + 6, py + 5 + (1 - pulse), 3, 2);
        return;
      }

      if (tile === 'V') {
        ctx.fillStyle = Col.viaductShadow;
        ctx.fillRect(px, py, s, s);
        ctx.fillStyle = Col.viaductStone;
        ctx.fillRect(px, py, s, 6);
        ctx.fillRect(px, py + 6, 3, 10);
        ctx.fillRect(px + 13, py + 6, 3, 10);
        ctx.fillStyle = '#3c4854';
        ctx.fillRect(px + 3, py + 7, 10, 9);
        return;
      }

      if (tile === 'R') {
        ctx.fillStyle = Col.pokecenterRoofDark;
        ctx.fillRect(px, py, s, s);
        ctx.fillStyle = Col.pokecenterRoof;
        ctx.fillRect(px, py + 1, s, s - 3);
        ctx.fillStyle = '#f87870';
        ctx.fillRect(px + 2, py + 2, s - 4, 2);
        return;
      }

      if (tile === 'C') {
        ctx.fillStyle = Col.pokecenterWall;
        ctx.fillRect(px, py, s, s);
        ctx.fillStyle = Col.pokecenterTrim;
        ctx.fillRect(px, py + s - 2, s, 2);
        ctx.fillStyle = Col.doorGlass;
        ctx.fillRect(px + 3, py + 4, 10, 7);
        return;
      }

      if (tile === 'D') {
        ctx.fillStyle = Col.pokecenterWall;
        ctx.fillRect(px, py, s, s);
        ctx.fillStyle = Col.pokecenterTrim;
        ctx.fillRect(px + 2, py + 1, 12, 15);
        ctx.fillStyle = Col.doorGlass;
        ctx.fillRect(px + 4, py + 3, 8, 12);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(px + 7, py + 4, 2, 10);
        return;
      }

      if (tile === 'S') {
        ctx.fillStyle = Col.benchDark;
        ctx.fillRect(px + 7, py + 9, 2, 6);
        ctx.fillStyle = Col.benchWood;
        ctx.fillRect(px + 2, py + 2, 12, 8);
        ctx.fillStyle = '#f8f0d8';
        ctx.fillRect(px + 4, py + 4, 8, 1);
        ctx.fillRect(px + 4, py + 6, 6, 1);
      }
    }

    function renderOverworld(state, timeMs) {
      const s = C.tileSize;
      const mapW = World.getMapWidth() * s;
      const mapH = World.getMapHeight() * s;

      const px = state.visualPos.x * s;
      const py = state.visualPos.y * s;

      let camX = Math.floor(px - C.width / 2 + s / 2);
      let camY = Math.floor(py - C.height / 2 + s / 2);
      camX = Math.max(0, Math.min(mapW - C.width, camX));
      camY = Math.max(0, Math.min(mapH - C.height, camY));

      wCtx.clearRect(0, 0, C.width, C.height);

      const startCol = Math.max(0, Math.floor(camX / s));
      const endCol = Math.min(World.getMapWidth() - 1, Math.ceil((camX + C.width) / s));
      const startRow = Math.max(0, Math.floor(camY / s));
      const endRow = Math.min(World.getMapHeight() - 1, Math.ceil((camY + C.height) / s));

      for (let ty = startRow; ty <= endRow; ty++) {
        for (let tx = startCol; tx <= endCol; tx++) {
          const tile = World.getTile(tx, ty);
          drawTile(wCtx, tile, tx * s - camX, ty * s - camY, timeMs, tx, ty);
        }
      }

      // PokéCenter signage overlay
      const signX = 4 * s - camX - 8;
      const signY = 3 * s - camY + 3;
      wCtx.fillStyle = '#ffffff';
      wCtx.fillRect(signX, signY, 32, 10);
      wCtx.fillStyle = Col.pokecenterRoof;
      wCtx.font = 'bold 8px monospace';
      wCtx.fillText('POKÉ', signX + 5, signY + 8);

      // Entities sorted by Y for crisp overlap
      const entities = World.NPCS.map((npc) => ({
        y: npc.y,
        draw: () => {
          const sp = Sprites.getCharacterCanvas(npc.sprite, npc.dir, 0);
          const dx = npc.x * s - camX;
          const dy = npc.y * s - camY - 2;
          wCtx.drawImage(sp, dx, dy);

          // Small marker above Rival by the fountain
          if (npc.role === 'rival') {
            const bob = Math.floor(timeMs / 350) % 2;
            wCtx.fillStyle = Col.gold;
            wCtx.fillRect(dx + 6, dy - 7 + bob, 4, 5);
            wCtx.fillStyle = Col.black;
            wCtx.fillRect(dx + 7, dy - 6 + bob, 2, 2);
          }
        },
      }));

      entities.push({
        y: state.visualPos.y,
        draw: () => {
          const role = (state.trainer && state.trainer.id) || 'kino';
          const stepFrame = state.isMoving ? (Math.floor(timeMs / 95) % 2) + 1 : 0;
          const sp = Sprites.getCharacterCanvas(role, state.playerPos.dir, stepFrame);
          wCtx.drawImage(sp, Math.round(px - camX), Math.round(py - camY - 2));
        },
      });

      entities.sort((a, b) => a.y - b.y);
      entities.forEach((e) => e.draw());
    }

    function renderBattle(battleState, timeMs) {
      const w = C.battleWidth;
      const h = C.battleHeight;
      bCtx.clearRect(0, 0, w, h);

      // Sky & Alameda background trees silhouette
      const grad = bCtx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#88d0f8');
      grad.addColorStop(0.55, '#d8f4d8');
      grad.addColorStop(0.56, '#70b460');
      grad.addColorStop(1, '#4c8c40');
      bCtx.fillStyle = grad;
      bCtx.fillRect(0, 0, w, h);

      // Viaduct distant silhouette in battle sky
      bCtx.fillStyle = 'rgba(72, 92, 110, 0.22)';
      bCtx.fillRect(0, 56, w, 8);
      for (let x = 8; x < w; x += 28) {
        bCtx.fillRect(x, 64, 6, 22);
      }

      // Enemy platform (top right)
      bCtx.fillStyle = '#48803c';
      bCtx.beginPath();
      bCtx.ellipse(238, 78, 48, 13, 0, 0, Math.PI * 2);
      bCtx.fill();
      bCtx.fillStyle = '#92d074';
      bCtx.beginPath();
      bCtx.ellipse(238, 75, 44, 10, 0, 0, Math.PI * 2);
      bCtx.fill();

      // Player platform (bottom left)
      bCtx.fillStyle = '#48803c';
      bCtx.beginPath();
      bCtx.ellipse(80, 140, 56, 15, 0, 0, Math.PI * 2);
      bCtx.fill();
      bCtx.fillStyle = '#92d074';
      bCtx.beginPath();
      bCtx.ellipse(80, 137, 52, 12, 0, 0, Math.PI * 2);
      bCtx.fill();

      if (!battleState) return;

      const anim = battleState.anim || {};
      const bob = Math.sin(timeMs / 260) * 2;

      // Enemy Pokémon or Poké Ball during capture animation
      if (anim.pokeball) {
        const pb = Sprites.getPokemonCanvas('pokeball', 2);
        const shakeX = anim.pokeball.shaking ? Math.sin(timeMs / 45) * 4 : 0;
        bCtx.drawImage(pb, Math.round(anim.pokeball.x + shakeX), Math.round(anim.pokeball.y));
      } else if (battleState.enemyActive && battleState.enemyActive.hp > 0) {
        const flashHide = anim.enemyHitUntil && timeMs < anim.enemyHitUntil && Math.floor(timeMs / 60) % 2 === 0;
        if (!flashHide) {
          const eSprite = Sprites.getPokemonCanvas(battleState.enemyActive.speciesId, 4);
          const lungeX = anim.enemyLungeUntil && timeMs < anim.enemyLungeUntil ? -12 : 0;
          bCtx.drawImage(eSprite, Math.round(206 + lungeX), Math.round(18 + bob));
        }
      }

      // Player Pokémon
      if (battleState.playerActive && battleState.playerActive.hp > 0) {
        const flashHide = anim.playerHitUntil && timeMs < anim.playerHitUntil && Math.floor(timeMs / 60) % 2 === 0;
        if (!flashHide) {
          const pSprite = Sprites.getPokemonCanvas(battleState.playerActive.speciesId, 4);
          const lungeX = anim.playerLungeUntil && timeMs < anim.playerLungeUntil ? 14 : 0;
          bCtx.save();
          bCtx.translate(Math.round(112 + lungeX), Math.round(74 - bob * 0.7));
          bCtx.scale(-1, 1);
          bCtx.drawImage(pSprite, 0, 0);
          bCtx.restore();
        }
      }
    }

    return Object.freeze({ renderOverworld, renderBattle });
  }

  PokeRedondela.createRenderer = createRenderer;
})(window);