(function (global) {
  'use strict';

  const PokeRedondela = global.PokeRedondela || (global.PokeRedondela = {});
  const { canvas: C, colors: Col } = PokeRedondela.Tokens;
  const World = PokeRedondela.World;
  const Sprites = PokeRedondela.Sprites;
  const MoveFx = PokeRedondela.MoveFx;

  /**
   * Dedicated 2D Canvas Renderer for Overworld (Alameda de Redondela)
   * and classic GBA-inspired Battle Scene (original procedural pixel art).
   */
  function createRenderer(worldCanvas, battleCanvas) {
    const wCtx = worldCanvas.getContext('2d');
    const bCtx = battleCanvas.getContext('2d');
    wCtx.imageSmoothingEnabled = false;
    bCtx.imageSmoothingEnabled = false;

    // Offscreen world buffer: the overworld is rendered at native 240×160
    // and blitted 1:1 to the screen (no zoom). That is the authentic GBA
    // framing — 15×10 tiles, like FireRed. The old 1.25× zoom (a 192×128
    // crop upscaled to 240×160) only showed 12×8 tiles, so with the
    // player on the path below the PokéCenter the roof could never fit
    // together with the player: no bias could fix it, the player sprite
    // itself was pushed off the bottom. At 1:1 the whole building fits
    // with the top bias, in both orientations (the canvas is always
    // 240×160; landscape/portrait only scale it).
    const offCanvas = global.document.createElement('canvas');
    offCanvas.width = C.width;
    offCanvas.height = C.height;
    const oCtx = offCanvas.getContext('2d');
    oCtx.imageSmoothingEnabled = false;

    function hash2d(x, y) {
      let n = (x * 374761393 + y * 668265263) ^ 0x5bd1e995;
      n = Math.imul(n ^ (n >>> 13), 1274126177);
      return ((n ^ (n >>> 16)) >>> 0);
    }

    function isPathLike(tx, ty) {
      const t = World.getTile(tx, ty);
      return t === 'P' || t === 'B';
    }

    function drawGrassBase(ctx, px, py, tx, ty) {
      const s = C.tileSize;
      const h = hash2d(tx, ty);

      // Coherent FireRed meadow: two very close muted tones in a checker,
      // so the weave is barely visible and the ground reads as one lawn.
      // One small grass tuft per tile, in one of four deterministic slots,
      // and a second smaller tuft on one tile in three — a regular,
      // dispersed pattern. No dirt patches, no daisies, no speckles, no
      // clover, no stray flowers: in FireRed the grass is grass, and the
      // dirt lives only on the paths.
      ctx.fillStyle = (tx + ty) % 2 === 0 ? Col.grassLight : Col.grassMid;
      ctx.fillRect(px, py, s, s);
      if ((h % 4) === 0) {
        ctx.fillStyle = 'rgba(28, 88, 40, 0.06)';
        ctx.fillRect(px, py, s, s);
      }

      // Primary tuft: three dark blades.
      const slots = [[3, 5], [9, 4], [5, 10], [10, 9]];
      const slot = slots[h % 4];
      ctx.fillStyle = Col.grassDark;
      ctx.fillRect(px + slot[0], py + slot[1], 1, 2);
      ctx.fillRect(px + slot[0] + 2, py + slot[1] + 1, 1, 1);
      ctx.fillRect(px + slot[0] + 1, py + slot[1] - 1, 1, 1);

      // Secondary tuft: two mid-green blades, on one tile in three,
      // mirrored to the opposite corner so the two never stack.
      // NOTE: unsigned shift (>>>) — h is an unsigned 32-bit hash, and a
      // signed >> would go negative for half the tiles and crash the
      // slots[] lookup below.
      if ((h % 3) === 0) {
        const slot2 = slots[(h >>> 2) % 4];
        const sx = 14 - slot2[0];
        const sy = 13 - slot2[1];
        ctx.fillStyle = Col.grassTuft;
        ctx.fillRect(px + sx, py + sy, 1, 2);
        ctx.fillRect(px + sx + 1, py + sy + 1, 1, 1);
      }

      // Darker bottom edge for tile definition (GBA ground shading).
      ctx.fillStyle = 'rgba(32, 96, 24, 0.18)';
      ctx.fillRect(px, py + s - 1, s, 1);
    }

    function drawSandPath(ctx, px, py, tx, ty) {
      const s = C.tileSize;
      const h = hash2d(tx, ty);

      // Light grey stone path from the PokéCenter door (reference), not
      // sand: the two tiles straight below the door, down to the main path.
      if (tx === 5 && (ty === 6 || ty === 7)) {
        ctx.fillStyle = '#d8dce0';
        ctx.fillRect(px, py, s, s);
        ctx.fillStyle = '#eef0f2';
        ctx.fillRect(px + 1, py + 1, s - 2, 2);
        ctx.fillRect(px + 7, py + 5, 3, 1);
        ctx.fillStyle = '#c4c8cc';
        ctx.fillRect(px + 2, py + 3, 3, 2);
        ctx.fillRect(px + 9, py + 7, 4, 2);
        ctx.fillRect(px + 5, py + 11, 3, 2);
        ctx.fillStyle = '#a8adb2';
        ctx.fillRect(px + 4, py + 8, 2, 1);
        // Borders where the grey path meets grass (same structure as sand)
        const n = isPathLike(tx, ty - 1);
        const so = isPathLike(tx, ty + 1);
        const w = isPathLike(tx - 1, ty);
        const e = isPathLike(tx + 1, ty);
        if (!n) {
          ctx.fillStyle = Col.grassDark;
          ctx.fillRect(px, py, s, 1);
          ctx.fillStyle = '#a8adb2';
          ctx.fillRect(px, py + 1, s, 1);
        }
        if (!so) {
          ctx.fillStyle = '#a8adb2';
          ctx.fillRect(px, py + s - 2, s, 1);
          ctx.fillStyle = Col.grassDark;
          ctx.fillRect(px, py + s - 1, s, 1);
        }
        if (!w) {
          ctx.fillStyle = Col.grassDark;
          ctx.fillRect(px, py, 1, s);
          ctx.fillStyle = '#a8adb2';
          ctx.fillRect(px + 1, py, 1, s);
        }
        if (!e) {
          ctx.fillStyle = '#a8adb2';
          ctx.fillRect(px + s - 2, py, 1, s);
          ctx.fillStyle = Col.grassDark;
          ctx.fillRect(px + s - 1, py, 1, s);
        }
        return;
      }

      // Warm golden-ochre sand base
      ctx.fillStyle = Col.pathBase;
      ctx.fillRect(px, py, s, s);

      // Lighter sunlit sand bands
      ctx.fillStyle = Col.pathLight;
      ctx.fillRect(px + 1, py + 1, s - 2, 3);
      ctx.fillRect(px + ((h >> 2) % 6) + 2, py + ((h >> 5) % 6) + 6, 5, 2);

      // Mottled sand specks & smooth pebbles
      ctx.fillStyle = Col.pathStone;
      ctx.fillRect(px + ((h >> 3) % 10) + 2, py + ((h >> 6) % 10) + 2, 3, 2);
      ctx.fillRect(px + ((h >> 9) % 10) + 2, py + ((h >> 12) % 9) + 4, 2, 2);

      ctx.fillStyle = Col.pathSpeck;
      ctx.fillRect(px + ((h >> 15) % 12) + 2, py + ((h >> 17) % 12) + 2, 1, 1);
      ctx.fillRect(px + ((h >> 19) % 12) + 1, py + ((h >> 21) % 12) + 1, 1, 1);
      ctx.fillRect(px + ((h >> 23) % 11) + 3, py + ((h >> 25) % 11) + 2, 2, 1);
      ctx.fillRect(px + ((h >> 27) % 12) + 1, py + ((h >> 29) % 10) + 3, 1, 1);

      // Extra smooth pebbles
      ctx.fillStyle = Col.pathStone;
      ctx.fillRect(px + ((h >> 24) % 9) + 4, py + ((h >> 26) % 8) + 8, 2, 1);

      // Rounded cobble stone set into the path
      if ((h % 3) === 0) {
        const sx = px + ((h >> 7) % 8) + 3;
        const sy = py + ((h >> 11) % 8) + 4;
        ctx.fillStyle = Col.pathBorder;
        ctx.fillRect(sx, sy, 4, 3);
        ctx.fillStyle = Col.pathStone;
        ctx.fillRect(sx + 1, sy, 2, 2);
        ctx.fillStyle = Col.pathLight;
        ctx.fillRect(sx + 1, sy, 2, 1);
      }

      // Auto-tile borders where path meets grass/tall grass
      const n = isPathLike(tx, ty - 1);
      const so = isPathLike(tx, ty + 1);
      const w = isPathLike(tx - 1, ty);
      const e = isPathLike(tx + 1, ty);

      if (!n) {
        ctx.fillStyle = Col.grassDark;
        ctx.fillRect(px, py, s, 1);
        ctx.fillStyle = Col.pathBorder;
        ctx.fillRect(px, py + 1, s, 1);
        ctx.fillStyle = Col.pathStone;
        ctx.fillRect(px, py + 2, s, 1);
      }
      if (!so) {
        ctx.fillStyle = Col.pathBorder;
        ctx.fillRect(px, py + s - 2, s, 1);
        ctx.fillStyle = Col.grassDark;
        ctx.fillRect(px, py + s - 1, s, 1);
      }
      if (!w) {
        ctx.fillStyle = Col.grassDark;
        ctx.fillRect(px, py, 1, s);
        ctx.fillStyle = Col.pathBorder;
        ctx.fillRect(px + 1, py, 1, s);
      }
      if (!e) {
        ctx.fillStyle = Col.pathBorder;
        ctx.fillRect(px + s - 2, py, 1, s);
        ctx.fillStyle = Col.grassDark;
        ctx.fillRect(px + s - 1, py, 1, s);
      }

      // Soft rounded outer corners
      if (!n && !w) {
        ctx.fillStyle = Col.grassLight;
        ctx.fillRect(px, py, 2, 2);
      }
      if (!n && !e) {
        ctx.fillStyle = Col.grassLight;
        ctx.fillRect(px + s - 2, py, 2, 2);
      }
      if (!so && !w) {
        ctx.fillStyle = Col.grassMid;
        ctx.fillRect(px, py + s - 2, 2, 2);
      }
      if (!so && !e) {
        ctx.fillStyle = Col.grassMid;
        ctx.fillRect(px + s - 2, py + s - 2, 2, 2);
      }

      // Grass blades overhanging the path edge (classic GBA path fringe)
      if (!n) {
        const g1 = (h >> 2) % 11;
        ctx.fillStyle = Col.grassTuft;
        ctx.fillRect(px + g1 + 1, py, 1, 2);
        ctx.fillRect(px + g1 + 3, py, 1, 1);
        ctx.fillStyle = Col.grassDark;
        ctx.fillRect(px + g1 + 2, py, 1, 1);
      }
      if (!so) {
        const g2 = (h >> 5) % 11;
        ctx.fillStyle = Col.grassTuft;
        ctx.fillRect(px + g2 + 2, py + s - 2, 1, 2);
        ctx.fillStyle = Col.grassDark;
        ctx.fillRect(px + g2 + 4, py + s - 1, 1, 1);
      }
      if (!w) {
        const g3 = (h >> 8) % 11;
        ctx.fillStyle = Col.grassTuft;
        ctx.fillRect(px, py + g3 + 2, 2, 1);
        ctx.fillStyle = Col.grassDark;
        ctx.fillRect(px, py + g3 + 4, 1, 1);
      }
      if (!e) {
        const g4 = (h >> 11) % 11;
        ctx.fillStyle = Col.grassTuft;
        ctx.fillRect(px + s - 2, py + g4 + 1, 2, 1);
        ctx.fillStyle = Col.grassDark;
        ctx.fillRect(px + s - 1, py + g4 + 3, 1, 1);
      }
    }

    // Tile being rustled by the player stepping into tall grass (FireRed).
    let rustleTile = null;

    function drawTallGrass(ctx, px, py, timeMs, tx, ty) {
      const s = C.tileSize;
      const rustling = rustleTile && rustleTile.x === tx && rustleTile.y === ty && timeMs < rustleTile.until;
      // Rustling grass shakes fast; idle grass sways slowly.
      const sway = rustling
        ? Math.floor(timeMs / 55) % 2
        : Math.floor(timeMs / 460 + (tx + ty) * 0.25) % 2;

      // Ground dark grass bed
      ctx.fillStyle = Col.tallGrassBase;
      ctx.fillRect(px, py, s, s);

      // Shadowed bottom strip for depth
      ctx.fillStyle = Col.tallGrassBlade;
      ctx.fillRect(px, py + s - 2, s, 2);

      // Two overlapping rows of lush swaying blades
      for (let i = 0; i < 4; i++) {
        const bx = px + i * 4;
        const offTop = sway === 0 ? 0 : 1;
        const offBot = sway === 0 ? 1 : 0;

        // Back blade row
        ctx.fillStyle = Col.tallGrassBlade;
        ctx.fillRect(bx + offTop, py + 1, 3, 6);
        ctx.fillStyle = Col.tallGrassMid;
        ctx.fillRect(bx + offTop + 1, py + 2, 2, 5);
        ctx.fillStyle = Col.tallGrassHighlight;
        ctx.fillRect(bx + offTop + 1, py + 1, 1, 2);

        // Front blade row
        ctx.fillStyle = Col.tallGrassBlade;
        ctx.fillRect(bx + offBot, py + 7, 3, 7);
        ctx.fillStyle = Col.tallGrassMid;
        ctx.fillRect(bx + offBot, py + 8, 2, 5);
        ctx.fillStyle = Col.tallGrassHighlight;
        ctx.fillRect(bx + offBot + 1, py + 7, 1, 2);
      }

      // Crisp inner pixel accents
      ctx.fillStyle = Col.tallGrassHighlight;
      ctx.fillRect(px + 3 + sway, py + 3, 1, 1);
      ctx.fillRect(px + 11 + (1 - sway), py + 10, 1, 1);
    }

    function drawFlowers(ctx, px, py, timeMs, tx, ty) {
      drawGrassBase(ctx, px, py, tx, ty);
      // Red flower clusters like the reference: dark green leaf base with
      // red blooms (two clusters per tile, static — no colour blink).
      // Cluster 1 (top-left)
      ctx.fillStyle = Col.grassDark;
      ctx.fillRect(px + 2, py + 5, 6, 3);
      ctx.fillRect(px + 3, py + 4, 4, 1);
      ctx.fillStyle = '#e83858';
      ctx.fillRect(px + 3, py + 2, 2, 2);
      ctx.fillRect(px + 6, py + 3, 2, 2);
      ctx.fillStyle = '#ff8a68';
      ctx.fillRect(px + 3, py + 2, 1, 1);
      ctx.fillStyle = '#ffe838';
      ctx.fillRect(px + 4, py + 3, 1, 1);

      // Cluster 2 (bottom-right)
      ctx.fillStyle = Col.grassDark;
      ctx.fillRect(px + 9, py + 11, 6, 3);
      ctx.fillRect(px + 10, py + 10, 4, 1);
      ctx.fillStyle = '#e83858';
      ctx.fillRect(px + 10, py + 8, 2, 2);
      ctx.fillRect(px + 13, py + 9, 2, 2);
      ctx.fillStyle = '#ff8a68';
      ctx.fillRect(px + 10, py + 8, 1, 1);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(px + 11, py + 9, 1, 1);
    }

    // Layered pine, ~2 tiles tall like the reference (each pine is almost
    // 2 tiles high: ~1 tile wide, ~32 px tall). The canopy starts a full
    // tile above the trunk's tile, so the tree reads at FireRed scale
    // instead of the 1-tile shrub of the previous round. The drawing is
    // split in two for correct depth: the base (grass, shadow, trunk and
    // the canopy rows inside the tile) is drawn in the tile pass, while
    // the overhanging canopy (the rows above the tile) is drawn as a
    // Y-sorted entity, so a player walking in the tile directly above a
    // tree is correctly hidden behind its canopy. Original procedural
    // art, drawn from the reference's shapes, not copied.
    // Canopy rows: [dy from canopy top, x0, x1, colour band 0-3]
    const TREE_ROWS = [
      [0, 7, 8, 0], [1, 6, 9, 0], [2, 6, 9, 0], [3, 5, 10, 0],
      [4, 5, 10, 1], [5, 4, 11, 1], [6, 4, 11, 1], [7, 4, 11, 1],
      [8, 3, 12, 2], [9, 3, 12, 2], [10, 3, 12, 2], [11, 2, 13, 2],
      [12, 2, 13, 2], [13, 2, 13, 2],
      [14, 1, 14, 3], [15, 1, 14, 3], [16, 1, 14, 3],
      [17, 0, 15, 3], [18, 0, 15, 3], [19, 0, 15, 3],
      [20, 1, 14, 3], [21, 1, 14, 3], [22, 2, 13, 3], [23, 2, 13, 3],
      [24, 3, 12, 3], [25, 3, 12, 3], [26, 4, 11, 3], [27, 5, 10, 3],
    ];
    const TREE_BANDS = [Col.treeLeafSun, Col.treeLeafLight, Col.treeLeafMid, Col.treeLeafDark];

    function treeTop(tx, ty) {
      // Canopy tip: 16 px above the tile (17 for half the trees, so the
      // wall does not look stamped from a single tile). Total tree height
      // is ~32 px: tip at py-16/-17, shadow bottom at py+15.
      return ((hash2d(tx, ty) % 2) === 0) ? -17 : -16;
    }

    function drawTreeBase(ctx, px, py, tx, ty) {
      drawGrassBase(ctx, px, py, tx, ty);
      const top = treeTop(tx, ty);
      // Dark shadow ellipse under the tree (drawn first: trunk and
      // canopy overlap it)
      ctx.fillStyle = '#14501e';
      ctx.fillRect(px + 3, py + 13, 10, 1);
      ctx.fillRect(px + 1, py + 14, 14, 1);
      ctx.fillRect(px + 3, py + 15, 10, 1);

      // Trunk: 3 px wide, from under the canopy down to the tile bottom.
      // The canopy covers it down to py+11, so only ~5 px show.
      ctx.fillStyle = Col.treeTrunkDark;
      ctx.fillRect(px + 7, py + 8, 3, 8);
      ctx.fillStyle = Col.treeTrunk;
      ctx.fillRect(px + 8, py + 8, 1, 8);
      ctx.fillStyle = Col.treeTrunkLight;
      ctx.fillRect(px + 8, py + 8, 1, 6);

      // Canopy rows inside this tile (screen y >= py). Rows above the
      // tile are drawn by drawTreeCanopy in the entity pass.
      for (const [dy, x0, x1, band] of TREE_ROWS) {
        const y = py + top + dy;
        if (y < py) continue;
        ctx.fillStyle = TREE_BANDS[band];
        ctx.fillRect(px + x0, y, x1 - x0 + 1, 1);
      }

      // A drifting leaf or two beneath the canopy
      const lh = hash2d(tx + 31, ty + 17);
      if ((lh % 4) === 0) {
        ctx.fillStyle = Col.treeLeafLight;
        ctx.fillRect(px + ((lh >> 3) % 10) + 3, py + 13, 1, 1);
        ctx.fillStyle = Col.treeLeafSun;
        ctx.fillRect(px + ((lh >> 6) % 11) + 2, py + 14, 1, 1);
      }

      // Subtle decorative park fence rail along side tree borders
      const rightTile = World.getTile(tx + 1, ty);
      const leftTile = World.getTile(tx - 1, ty);
      if (tx === 1 && (rightTile === '.' || rightTile === 'P')) {
        ctx.fillStyle = Col.fenceDark;
        ctx.fillRect(px + 14, py + 6, 2, 10);
        ctx.fillStyle = Col.fenceWood;
        ctx.fillRect(px + 14, py + 7, 1, 8);
      } else if (tx === World.getMapWidth() - 2 && (leftTile === '.' || leftTile === 'P')) {
        ctx.fillStyle = Col.fenceDark;
        ctx.fillRect(px, py + 6, 2, 10);
        ctx.fillStyle = Col.fenceWood;
        ctx.fillRect(px + 1, py + 7, 1, 8);
      }
    }

    function drawTreeCanopy(ctx, px, py, tx, ty) {
      // Canopy rows above this tile (screen y < py), drawn as a Y-sorted
      // entity so they correctly cover a player standing right above the
      // tree. Same rows and same height variant as the base.
      const top = treeTop(tx, ty);
      for (const [dy, x0, x1, band] of TREE_ROWS) {
        const y = py + top + dy;
        if (y >= py) continue;
        ctx.fillStyle = TREE_BANDS[band];
        ctx.fillRect(px + x0, y, x1 - x0 + 1, 1);
      }
      // Dark scallop ticks at the bottom edge of each upper layer, so the
      // tiers read as separate layers instead of one smooth triangle
      ctx.fillStyle = Col.treeLeafDark;
      for (const dy of [3, 7, 13]) {
        const row = TREE_ROWS[dy];
        ctx.fillRect(px + row[1], py + top + dy, 1, 1);
        ctx.fillRect(px + row[2], py + top + dy, 1, 1);
      }
      // Sunlit glints on the pale tip
      ctx.fillStyle = '#d8f8a8';
      ctx.fillRect(px + 6, py + top + 1, 2, 1);
      ctx.fillRect(px + 9, py + top + 2, 1, 1);
    }

    function drawBench(ctx, px, py, tx, ty) {
      drawSandPath(ctx, px, py, tx, ty);

      // Shadow beneath bench
      ctx.fillStyle = Col.shadow;
      ctx.fillRect(px + 1, py + 12, 14, 3);

      // Benches south of the fountain face north, towards it (the north
      // benches face south, towards it too): flip the body vertically so
      // the backrest sits at the bottom of the tile. The shadow stays
      // underneath, as with every other object.
      const faceNorth = ty >= 12;
      ctx.save();
      if (faceNorth) {
        ctx.translate(0, 2 * py + C.tileSize);
        ctx.scale(1, -1);
      }

      // Cast-iron legs & frame
      ctx.fillStyle = Col.benchMetal;
      ctx.fillRect(px + 2, py + 10, 2, 5);
      ctx.fillRect(px + 12, py + 10, 2, 5);
      ctx.fillRect(px + 1, py + 4, 1, 7);
      ctx.fillRect(px + 14, py + 4, 1, 7);

      // Wood backrest & seat outline
      ctx.fillStyle = Col.benchDark;
      ctx.fillRect(px + 1, py + 3, 14, 8);

      // Backrest slats
      ctx.fillStyle = Col.benchWood;
      ctx.fillRect(px + 2, py + 4, 12, 2);
      ctx.fillStyle = Col.benchLight;
      ctx.fillRect(px + 2, py + 4, 12, 1);

      // Seat slats
      ctx.fillStyle = Col.benchWood;
      ctx.fillRect(px + 2, py + 8, 12, 2);
      ctx.fillStyle = Col.benchLight;
      ctx.fillRect(px + 2, py + 8, 12, 1);

      // Metal armrest rivets
      ctx.fillStyle = Col.benchMetalLight;
      ctx.fillRect(px + 2, py + 5, 1, 1);
      ctx.fillRect(px + 13, py + 5, 1, 1);
      ctx.fillRect(px + 2, py + 9, 1, 1);
      ctx.fillRect(px + 13, py + 9, 1, 1);

      // Curved metal armrest scrolls at both ends
      ctx.fillStyle = Col.benchMetalLight;
      ctx.fillRect(px + 1, py + 3, 2, 1);
      ctx.fillRect(px + 13, py + 3, 2, 1);
      ctx.fillStyle = Col.benchMetal;
      ctx.fillRect(px + 1, py + 6, 1, 2);
      ctx.fillRect(px + 14, py + 6, 1, 2);
      ctx.restore();
    }

    function drawFountain(ctx, px, py, timeMs, tx, ty) {
      const s = C.tileSize;
      const pulse = Math.floor(timeMs / 220) % 3;

      const hasN = World.getTile(tx, ty - 1) === 'F';
      const hasS = World.getTile(tx, ty + 1) === 'F';
      const hasW = World.getTile(tx - 1, ty) === 'F';
      const hasE = World.getTile(tx + 1, ty) === 'F';

      // Base sand beneath stone basin
      drawSandPath(ctx, px, py, tx, ty);

      // Fill entire tile with shimmering deep cerulean water first
      ctx.fillStyle = Col.waterDeep;
      ctx.fillRect(px, py, s, s);

      // Mid blue water waves
      ctx.fillStyle = Col.waterMid;
      ctx.fillRect(px + 1, py + 1, s - 2, s - 2);

      // Animated ripple arcs
      ctx.fillStyle = Col.waterLight;
      const waveY = py + 3 + (pulse * 2) % 5;
      ctx.fillRect(px + 3, waveY, 6, 1);
      ctx.fillRect(px + 7, py + 9 - pulse, 5, 1);

      // Static diagonal sun glint on the water
      ctx.fillStyle = Col.waterFoam;
      ctx.fillRect(px + 4, py + 12, 4, 1);
      ctx.fillRect(px + 9, py + 5, 3, 1);

      // Foam sparkles
      ctx.fillStyle = Col.waterFoam;
      if (pulse === 0) {
        ctx.fillRect(px + 5, py + 5, 2, 1);
        ctx.fillRect(px + 10, py + 11, 2, 1);
      } else if (pulse === 1) {
        ctx.fillRect(px + 9, py + 4, 2, 1);
        ctx.fillRect(px + 4, py + 10, 2, 1);
      } else {
        ctx.fillRect(px + 6, py + 8, 2, 1);
        ctx.fillRect(px + 11, py + 6, 1, 1);
      }

      // Inner depth ring: dark water just inside the stone rim, so the
      // pool has depth instead of reading as flat blue tiles.
      ctx.fillStyle = Col.waterDeep;
      if (!hasN) ctx.fillRect(px + 4, py + 4, s - 8, 1);
      if (!hasS) ctx.fillRect(px + 4, py + s - 5, s - 8, 1);
      if (!hasW) ctx.fillRect(px + 4, py + 4, 1, s - 8);
      if (!hasE) ctx.fillRect(px + s - 5, py + 4, 1, s - 8);

      // Stone outer basin rims (auto-tiled for the 2x2 centerpiece)
      const rim = 3;
      if (!hasN) {
        ctx.fillStyle = Col.fountainOutline;
        ctx.fillRect(px, py, s, 1);
        ctx.fillStyle = Col.fountainStoneLight;
        ctx.fillRect(px, py + 1, s, 1);
        ctx.fillStyle = Col.fountainStone;
        ctx.fillRect(px, py + 2, s, 1);
        ctx.fillStyle = Col.fountainStoneDark;
        ctx.fillRect(px, py + rim, s, 1);
      }
      if (!hasS) {
        ctx.fillStyle = Col.fountainStoneLight;
        ctx.fillRect(px, py + s - rim - 1, s, 1);
        ctx.fillStyle = Col.fountainStone;
        ctx.fillRect(px, py + s - rim, s, 1);
        ctx.fillStyle = Col.fountainStoneDark;
        ctx.fillRect(px, py + s - 2, s, 1);
        ctx.fillStyle = Col.fountainOutline;
        ctx.fillRect(px, py + s - 1, s, 1);
      }
      if (!hasW) {
        ctx.fillStyle = Col.fountainOutline;
        ctx.fillRect(px, py, 1, s);
        ctx.fillStyle = Col.fountainStoneLight;
        ctx.fillRect(px + 1, py, 1, s);
        ctx.fillStyle = Col.fountainStone;
        ctx.fillRect(px + 2, py, 1, s);
        ctx.fillStyle = Col.fountainStoneDark;
        ctx.fillRect(px + rim, py, 1, s);
      }
      if (!hasE) {
        ctx.fillStyle = Col.fountainStoneDark;
        ctx.fillRect(px + s - rim - 1, py, 1, s);
        ctx.fillStyle = Col.fountainStone;
        ctx.fillRect(px + s - rim, py, 1, s);
        ctx.fillStyle = Col.fountainStoneDark;
        ctx.fillRect(px + s - 2, py, 1, s);
        ctx.fillStyle = Col.fountainOutline;
        ctx.fillRect(px + s - 1, py, 1, s);
      }

      // Rounded outer corners: cut the sharp 90-degree corners back to
      // sand so the 2x2 pool reads as a round basin, not a blue square.
      // The cut is deep (5 px) so the basin is visibly oval at game scale.
      function cutCorner(cx, cy, flipX, flipY) {
        const sx = flipX ? -1 : 1;
        const sy = flipY ? -1 : 1;
        ctx.fillStyle = Col.pathBase;
        ctx.fillRect(cx, cy, 5 * sx, 1 * sy);
        ctx.fillRect(cx, cy + sy, 5 * sx, 1 * sy);
        ctx.fillRect(cx, cy + 2 * sy, 4 * sx, 1 * sy);
        ctx.fillRect(cx, cy + 3 * sy, 3 * sx, 1 * sy);
        ctx.fillRect(cx, cy + 4 * sy, 2 * sx, 1 * sy);
        ctx.fillStyle = Col.pathLight;
        ctx.fillRect(cx, cy, 3 * sx, 1 * sy);
        ctx.fillRect(cx, cy + sy, 2 * sx, 1 * sy);
        ctx.fillStyle = Col.grassLight;
        ctx.fillRect(cx, cy, 1 * sx, 1 * sy);
      }
      if (!hasN && !hasW) cutCorner(px, py, false, false);
      if (!hasN && !hasE) cutCorner(px + s - 1, py, true, false);
      if (!hasS && !hasW) cutCorner(px, py + s - 1, false, true);
      if (!hasS && !hasE) cutCorner(px + s - 1, py + s - 1, true, true);

      // Central pedestal island: a 16x16 stone column at the pool centre
      // (each tile draws its 8x8 quarter). The old 12x12 island read as a
      // grey speck; this one has real presence and anchors the fountain
      // as the Alameda's centrepiece, with a foam ring where it meets
      // the water.
      let ix = -1;
      let iy = -1;
      if (hasS && hasE) { ix = px + 8; iy = py + 8; }
      else if (hasS && hasW) { ix = px; iy = py + 8; }
      else if (hasN && hasE) { ix = px + 8; iy = py; }
      else if (hasN && hasW) { ix = px; iy = py; }
      if (ix >= 0) {
        // Pedestal quarter (stone). Light falls on the island's OUTER
        // top/left edges and shade on its OUTER right/bottom edges; the
        // inner seams stay plain stone, so the four quarters read as one
        // solid pedestal instead of four grey tiles.
        const outerTop = hasS;    // this quarter is a top quarter
        const outerBottom = hasN; // this quarter is a bottom quarter
        const outerLeft = hasE;   // its tile has F to the east: left quarter
        const outerRight = hasW;  // its tile has F to the west: right quarter
        ctx.fillStyle = Col.fountainOutline;
        ctx.fillRect(ix, iy, 8, 8);
        ctx.fillStyle = Col.fountainStone;
        ctx.fillRect(ix, iy, 8, 8);
        ctx.fillStyle = Col.fountainStoneLight;
        if (outerTop) ctx.fillRect(ix, iy, 8, 1);
        if (outerLeft) ctx.fillRect(ix, iy, 1, 8);
        ctx.fillStyle = Col.fountainStoneDark;
        if (outerRight) ctx.fillRect(ix + 7, iy, 1, 8);
        if (outerBottom) ctx.fillRect(ix, iy + 7, 8, 1);
        // Foam ring where the water meets the stone (on the water side)
        ctx.fillStyle = Col.waterFoam;
        if (outerTop) ctx.fillRect(ix, iy - 1, 8, 1);
        if (outerBottom) ctx.fillRect(ix, iy + 8, 8, 1);
        if (outerLeft) ctx.fillRect(ix - 1, iy, 1, 8);
        if (outerRight) ctx.fillRect(ix + 8, iy, 1, 8);
      }

      // One ripple ring around the pedestal, expanding with the pulse:
      // the water band between pedestal and rim is only 4 px wide, so a
      // single ring (offset alternating 3/4 px, bright/dim alternating)
      // is all that fits without painting over the stone rim. Each tile
      // draws the ring segments that fall inside it (basin coords are
      // 0..31 across the 2x2; this tile covers its own 16x16 part).
      function ringSegH(basinY, basinX0, basinX1, color) {
        const lx0 = Math.max(0, basinX0 - (hasW ? 16 : 0));
        const lx1 = Math.min(15, basinX1 - (hasW ? 16 : 0));
        const ly = basinY - (hasS ? 0 : 16);
        if (lx1 < lx0 || ly < 0 || ly > 15) return;
        ctx.fillStyle = color;
        ctx.fillRect(px + lx0, py + ly, lx1 - lx0 + 1, 1);
      }
      function ringSegV(basinX, basinY0, basinY1, color) {
        const lx = basinX - (hasW ? 16 : 0);
        const ly0 = Math.max(0, basinY0 - (hasS ? 0 : 16));
        const ly1 = Math.min(15, basinY1 - (hasS ? 0 : 16));
        if (lx < 0 || lx > 15 || ly1 < ly0) return;
        ctx.fillStyle = color;
        ctx.fillRect(px + lx, py + ly0, 1, ly1 - ly0 + 1);
      }
      const ringO = 3 + (pulse % 2);
      const ringCol = pulse === 1 ? Col.waterMid : Col.waterLight;
      ringSegH(8 - ringO, 8 - ringO, 23 + ringO, ringCol);
      ringSegH(23 + ringO, 8 - ringO, 23 + ringO, ringCol);
      ringSegV(8 - ringO, 8 - ringO, 23 + ringO, ringCol);
      ringSegV(23 + ringO, 8 - ringO, 23 + ringO, ringCol);

      if (hasS && (hasE || hasW)) {
        // Jet: a tall column rising from the island centre (each top tile
        // draws its 4 px half, 8 px wide in total), 12-14 px above the
        // pedestal — it overhangs into the path tile above, like a tree
        // canopy, so it cannot be missed. Bright white foam core with a
        // light-blue column and a 3 px foam cap, plus droplets arcing out
        // to both sides. The old 6 px thin blue jet was invisible against
        // the grey pedestal; this one reads as a fountain from anywhere.
        const jx = hasE ? px + 12 : px;
        const jetH = 12 + (pulse % 3);
        const jetTop = py + 8 - jetH;
        // Column: light-blue sides, bright foam core. The left half
        // starts its core at jx+1 (basin 13-15) and the right half at jx
        // (basin 16-18), so the two halves join into one continuous
        // 6 px white core instead of two stripes with a blue gap.
        ctx.fillStyle = Col.waterLight;
        ctx.fillRect(jx, jetTop + 3, 4, jetH - 3);
        ctx.fillStyle = Col.waterFoam;
        ctx.fillRect(hasE ? jx + 1 : jx, jetTop + 3, 3, jetH - 3);
        // Foam cap (3 px tall, slightly wider than the column)
        ctx.fillStyle = Col.waterFoam;
        ctx.fillRect(jx - 1, jetTop, 6, 2);
        ctx.fillRect(jx, jetTop + 2, 4, 1);
        // Droplets arcing out to both sides, animated by pulse
        ctx.fillStyle = Col.waterLight;
        const dropSets = [
          [[-3, 3], [5, 4], [-5, 6], [6, 7]],
          [[-4, 5], [6, 3], [-6, 7], [5, 8]],
          [[-3, 5], [5, 6], [-6, 4], [6, 6]],
        ][pulse];
        for (const [dx, dy] of dropSets) {
          ctx.fillRect(jx + dx + (hasE ? 2 : 1), jetTop + dy, 1, 1);
        }
      }
    }

    function drawViaduct(ctx, px, py, tx, ty) {
      const s = C.tileSize;
      // Stone deck top
      ctx.fillStyle = Col.viaductOutline;
      ctx.fillRect(px, py, s, 1);
      ctx.fillStyle = Col.viaductStoneLight;
      ctx.fillRect(px, py + 1, s, 2);
      ctx.fillStyle = Col.viaductStone;
      ctx.fillRect(px, py + 3, s, 4);

      // Ashlar mortar bricks
      ctx.fillStyle = Col.viaductShadow;
      ctx.fillRect(px + 7, py + 3, 1, 3);
      ctx.fillRect(px + 15, py + 1, 1, 5);
      ctx.fillRect(px, py + 6, s, 1);

      // Pillars framing dark archway
      ctx.fillStyle = Col.viaductShadow;
      ctx.fillRect(px, py + 7, 3, 9);
      ctx.fillRect(px + 13, py + 7, 3, 9);
      ctx.fillStyle = Col.viaductStone;
      ctx.fillRect(px, py + 7, 2, 8);
      ctx.fillRect(px + 14, py + 7, 2, 8);

      // Deep dark stone arch interior
      ctx.fillStyle = Col.viaductArch;
      ctx.fillRect(px + 3, py + 7, 10, 9);
      ctx.fillStyle = Col.viaductOutline;
      ctx.fillRect(px + 3, py + 7, 10, 1);
      ctx.fillRect(px + 3, py + 8, 2, 1);
      ctx.fillRect(px + 11, py + 8, 2, 1);

      // Decorative wooden park railing along the bottom edge facing the Alameda
      const below = World.getTile(tx, ty + 1);
      if (below !== 'V' && below !== 'T') {
        ctx.fillStyle = Col.fenceDark;
        ctx.fillRect(px, py + 13, s, 1);
        ctx.fillStyle = Col.fenceWood;
        ctx.fillRect(px, py + 14, s, 1);
        ctx.fillStyle = Col.fenceLight;
        ctx.fillRect(px + 1, py + 13, 2, 3);
        ctx.fillRect(px + 13, py + 13, 2, 3);
      }
    }

    // Stone viaduct (image strip, 2 tiles tall): the old per-tile grey
    // rectangles read as a flat band, nothing like FireRed. The strip is
    // one original pixel-art module (128x64 source, 4 tiles x 2 tiles:
    // track bed, ashlar stone face, two round arches with sky through
    // them), tiled across the 24-tile map width, so the arches, stonework
    // and sky read as one big structure. Drawn before the tile loop, so
    // the corner trees (row 1) draw their bases over it, in front.
    // Fallback: if the image is missing (Node / failed load), the old
    // per-tile grey rects draw instead, so the viaduct never vanishes.
    function drawViaductStrip(ctx, camX, camY) {
      const s = C.tileSize;
      if (camY >= 2 * s) return; // rows 0-1 off screen
      const strip = Sprites.getViaductStrip();
      if (!strip || !strip.naturalWidth) {
        for (let ty = 0; ty < 2; ty++) {
          for (let tx = 0; tx < World.getMapWidth(); tx++) {
            if (World.getTile(tx, ty) !== 'V') continue;
            drawViaduct(ctx, tx * s - camX, ty * s - camY, tx, ty);
          }
        }
        return;
      }
      ctx.imageSmoothingEnabled = false;
      const w = 4 * s; // 64 px per module
      const h = 2 * s; // 32 px tall
      const modules = Math.ceil(World.getMapWidth() / 4); // 6 across
      for (let i = 0; i < modules; i++) {
        ctx.drawImage(strip, i * w - camX, -camY, w, h);
      }
    }

    // PokéCenter building, top-down view (image, 5 tiles x 4 tiles with
    // the 8 px roof overhang): the old code-drawn roof grid, facade,
    // "P.C." letters, ball sign and blue door read as flat rects,
    // nothing like FireRed. The image is one original pixel-art module
    // (160x144 source: big red tiled roof, Poké Ball on the roof, white
    // facade strip with "P.C." and the blue door, stone path, grass with
    // red flowers), drawn once over the building's footprint (cols 3-7,
    // rows 2-5) after the viaduct — so the roof overhang paints over the
    // viaduct row above, which is correct depth: the building stands in
    // front of the viaduct. The door tile 'D' stays in the map, so the
    // warp to the interior still works; only the drawing changes.
    // Fallback: if the image is missing (Node / failed load), the
    // per-tile code drawing runs instead, so the building never vanishes.
    function drawPokeCenterImage(ctx, camX, camY) {
      const s = C.tileSize;
      const img = Sprites.getPokeCenter();
      if (!img || !img.naturalWidth) return;
      const x = 3 * s; // col 3
      const y = 2 * s - 8; // row 2, with the 8 px roof overhang
      const w = 5 * s; // 80 px wide
      const h = 4 * s + 8; // 72 px tall
      if (x + w < camX || x > camX + C.width || y + h < camY || y > camY + C.height) return;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, x - camX, y - camY, w, h);
    }

    // House roofs, parameterised by palette so the PokéCenter (red), the
    // orange-roof house and the purple-roof house share one harmonious
    // drawing style. roofChar is the tile letter of this roof ('R'/'A'/'M').
    function drawRoof(ctx, px, py, tx, ty, roofChar, pal) {
      const s = C.tileSize;
      const hasN = World.getTile(tx, ty - 1) === roofChar;
      const hasS = World.getTile(tx, ty + 1) === roofChar;

      ctx.fillStyle = pal.base;
      ctx.fillRect(px, py, s, s);

      // PokéCenter roof (reference): muted brick-red TILE GRID with BIG
      // tiles (8 px grid, not the dense 4 px grid of the previous round),
      // lighter at the top, darker at the sides and at the eaves. The
      // roof is TALL: the top row overhangs 8 px above its tile, so the
      // whole roof is 40 px (8 overhang + 2 rows) — over half the 72 px
      // building, like the reference. The overhang paints over the
      // viaduct row above, which is correct depth: the building stands
      // in front of the viaduct. The orange/purple houses keep the
      // shingle rows below.
      if (roofChar === 'R') {
        const leftEdge = World.getTile(tx - 1, ty) !== roofChar;
        const rightEdge = World.getTile(tx + 1, ty) !== roofChar;
        const topY = hasN ? py : py - 8;
        const botY = py + s;
        ctx.fillStyle = pal.base;
        ctx.fillRect(px, topY, s, botY - topY);
        // Big tile grid: lines every 8 px, globally aligned so the grid
        // continues across tiles. Verticals at each tile's left edge and
        // middle; horizontals every 8 px below the ridge.
        ctx.fillStyle = pal.dark;
        for (const gx of [0, 8]) ctx.fillRect(px + gx, topY, 1, botY - topY);
        for (let gy = topY + 8; gy < botY; gy += 8) ctx.fillRect(px, gy, s, 1);
        // Ridge highlight on the top edge (only the top roof row)
        if (!hasN) {
          ctx.fillStyle = pal.outline;
          ctx.fillRect(px, topY, s, 1);
          ctx.fillStyle = pal.light;
          ctx.fillRect(px, topY + 1, s, 2);
        }
        // Darker side shading, only on the building's outer edges (the
        // old per-tile shading striped the whole roof).
        if (leftEdge) {
          ctx.fillStyle = 'rgba(88, 32, 26, 0.35)';
          ctx.fillRect(px, topY, 2, botY - topY);
        }
        if (rightEdge) {
          ctx.fillStyle = 'rgba(88, 32, 26, 0.35)';
          ctx.fillRect(px + s - 2, topY, 2, botY - topY);
        }
        // Deep shaded eaves on lower roof edge
        if (!hasS) {
          ctx.fillStyle = pal.dark;
          ctx.fillRect(px, py + s - 3, s, 2);
          ctx.fillStyle = pal.outline;
          ctx.fillRect(px, py + s - 1, s, 1);
        }
        return;
      }

      // Alternating curved tile shingle rows
      for (let ry = 0; ry < s; ry += 4) {
        const offset = (ry / 4) % 2 === 0 ? 0 : 4;
        ctx.fillStyle = pal.dark;
        ctx.fillRect(px, py + ry + 3, s, 1);
        ctx.fillStyle = pal.light;
        ctx.fillRect(px + 1, py + ry + 1, s - 2, 1);
        ctx.fillStyle = pal.outline;
        for (let rx = offset; rx < s; rx += 8) {
          ctx.fillRect(px + rx, py + ry + 2, 1, 2);
        }
      }

      // Top ridge highlight
      if (!hasN) {
        ctx.fillStyle = pal.outline;
        ctx.fillRect(px, py, s, 1);
        ctx.fillStyle = pal.ridge;
        ctx.fillRect(px, py + 1, s, 1);
      }

      // Sun from the top-left: a light edge on the left side of every roof
      // tile and a shaded edge on the right — the roof stops being a flat
      // red slab and each tile reads as a curved shingle row.
      ctx.fillStyle = pal.light;
      ctx.fillRect(px + 1, py + 2, 1, s - 4);
      ctx.fillStyle = pal.dark;
      ctx.fillRect(px + s - 2, py + 2, 1, s - 4);

      // Deep shaded eaves on lower roof edge
      if (!hasS) {
        ctx.fillStyle = pal.dark;
        ctx.fillRect(px, py + s - 3, s, 2);
        ctx.fillStyle = pal.outline;
        ctx.fillRect(px, py + s - 1, s, 1);
      }
    }

    // House walls, parameterised by palette. The middle tile of a 3-wide
    // house (both neighbours the same wall) gets a wooden door instead of
    // a window. wallChar is the tile letter ('C'/'a'/'m'); doorOnly when
    // this wall type has its own door (houses, not the PokéCenter — its
    // door is the dedicated 'D' tile).
    function drawWall(ctx, px, py, tx, ty, wallChar, pal, doorOnly) {
      const s = C.tileSize;
      const hasS = World.getTile(tx, ty + 1) === wallChar || World.getTile(tx, ty + 1) === 'D';
      const isDoorTile = doorOnly &&
        World.getTile(tx - 1, ty) === wallChar &&
        World.getTile(tx + 1, ty) === wallChar;

      // Warm stucco wall
      ctx.fillStyle = pal.wall;
      ctx.fillRect(px, py, s, s);

      // Subtle plaster shading & vertical seams
      ctx.fillStyle = pal.shade;
      ctx.fillRect(px, py + 12, s, 2);
      ctx.fillRect(px, py, 1, s);

      // Roof cast shadow on upper wall row
      const above = World.getTile(tx, ty - 1);
      if (above === 'R' || above === 'A' || above === 'M') {
        ctx.fillStyle = 'rgba(28, 36, 48, 0.25)';
        ctx.fillRect(px, py, s, 2);
      }

      // Bottom stone plinth trim
      if (!hasS) {
        ctx.fillStyle = pal.trim;
        ctx.fillRect(px, py + s - 2, s, 2);
        ctx.fillStyle = pal.trimLight;
        ctx.fillRect(px, py + s - 3, s, 1);
      }

      if (isDoorTile) {
        // Wooden front door with panels, knob and stone step
        ctx.fillStyle = pal.trim;
        ctx.fillRect(px + 3, py + 2, 10, 13);
        ctx.fillStyle = pal.door;
        ctx.fillRect(px + 4, py + 3, 8, 11);
        ctx.fillStyle = pal.doorLight;
        ctx.fillRect(px + 4, py + 3, 8, 1);
        ctx.fillStyle = pal.doorDark;
        ctx.fillRect(px + 5, py + 5, 2, 3);
        ctx.fillRect(px + 9, py + 5, 2, 3);
        ctx.fillRect(px + 5, py + 10, 2, 3);
        ctx.fillRect(px + 9, py + 10, 2, 3);
        ctx.fillStyle = Col.gold;
        ctx.fillRect(px + 10, py + 9, 2, 1);
        ctx.fillStyle = Col.fountainStoneLight;
        ctx.fillRect(px + 2, py + 14, 12, 1);
        return;
      }

      // PokéCenter facade (reference): depth on the building edges and
      // red "P.C." letters on the bottom-left tile — window above (row 4),
      // letters below (row 5), like the reference composition.
      if (wallChar === 'C') {
        const leftEdge = World.getTile(tx - 1, ty) !== 'C' && World.getTile(tx - 1, ty) !== 'D';
        const rightEdge = World.getTile(tx + 1, ty) !== 'C' && World.getTile(tx + 1, ty) !== 'D';
        if (leftEdge) {
          ctx.fillStyle = 'rgba(64, 80, 100, 0.25)';
          ctx.fillRect(px, py, 2, s);
        }
        if (rightEdge) {
          ctx.fillStyle = 'rgba(64, 80, 100, 0.25)';
          ctx.fillRect(px + s - 2, py, 2, s);
        }
        const below = World.getTile(tx, ty + 1);
        if (leftEdge && below !== 'C' && below !== 'D') {
          // Bottom-left facade tile: no window — the big red "P.C."
          // letters are drawn in the overlay pass (renderOverworld),
          // at 2x scale, spanning into the next tile.
          return;
        }
      }

      // Blue-tinted glass windows with specular diagonal glint
      ctx.fillStyle = pal.trim;
      ctx.fillRect(px + 2, py + 3, 12, 8);
      ctx.fillStyle = Col.doorGlassDark;
      ctx.fillRect(px + 3, py + 4, 10, 6);
      ctx.fillStyle = Col.doorGlass;
      ctx.fillRect(px + 4, py + 4, 8, 5);
      ctx.fillStyle = Col.doorGlassShine;
      ctx.fillRect(px + 4, py + 4, 3, 1);
      ctx.fillRect(px + 4, py + 5, 2, 1);
      ctx.fillRect(px + 9, py + 6, 2, 1);
      // Window frame mullion & stone sill
      ctx.fillStyle = pal.trim;
      ctx.fillRect(px + 7, py + 4, 2, 6);
      ctx.fillStyle = Col.fountainStoneLight;
      ctx.fillRect(px + 2, py + 11, 12, 1);
    }

    function drawDoor(ctx, px, py) {
      const s = C.tileSize;
      // Wall backdrop
      ctx.fillStyle = Col.pokecenterWall;
      ctx.fillRect(px, py, s, s);

      // Subtle plaster shading at the bottom (like the facade tiles)
      ctx.fillStyle = Col.pokecenterWallShade;
      ctx.fillRect(px, py + 12, s, 2);

      // Steel frame
      ctx.fillStyle = Col.pokecenterTrim;
      ctx.fillRect(px + 1, py + 2, 14, 13);
      ctx.fillStyle = Col.pokecenterTrimLight;
      ctx.fillRect(px + 2, py + 2, 12, 1);

      // Solid blue door (reference: flat blue, no glass, no red awning)
      ctx.fillStyle = Col.doorGlassDark;
      ctx.fillRect(px + 3, py + 4, 10, 10);
      ctx.fillStyle = Col.doorGlass;
      ctx.fillRect(px + 4, py + 4, 8, 10);
      ctx.fillStyle = Col.doorGlassShine;
      ctx.fillRect(px + 4, py + 4, 8, 1);

      // Small handle
      ctx.fillStyle = Col.gold;
      ctx.fillRect(px + 11, py + 9, 2, 1);

      // Bottom stone plinth trim (like the facade tiles)
      ctx.fillStyle = Col.pokecenterTrim;
      ctx.fillRect(px, py + s - 2, s, 2);
      ctx.fillStyle = Col.pokecenterTrimLight;
      ctx.fillRect(px, py + s - 3, s, 1);
    }

    // Big red "P.C." pixel letters for the PokéCenter facade, drawn in
    // the overlay pass (renderOverworld) at 2x scale — 10 px tall, 17 px
    // wide — so they read like the reference instead of the tiny 3x5
    // glyphs of the previous round. (x, y) are screen coords of the
    // letters' top-left. Layout: P, dot, C. Hand-drawn glyphs so they
    // stay crisp at this size — canvas text would blur.
    function drawPcLettersBig(ctx, x, y) {
      const P = [[1, 1, 1], [1, 0, 1], [1, 1, 1], [1, 0, 0], [1, 0, 0]];
      const Cc = [[1, 1, 1], [1, 0, 0], [1, 0, 0], [1, 0, 0], [1, 1, 1]];
      ctx.fillStyle = Col.pokecenterRoof;
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 3; c++) {
          if (P[r][c]) ctx.fillRect(x + c * 2, y + r * 2, 2, 2);
          if (Cc[r][c]) ctx.fillRect(x + 11 + c * 2, y + r * 2, 2, 2);
        }
      }
      ctx.fillRect(x + 8, y + 8, 2, 2);
    }

    function drawSign(ctx, px, py, tx, ty) {
      drawGrassBase(ctx, px, py, tx, ty);

      // Shadow
      ctx.fillStyle = Col.shadow;
      ctx.fillRect(px + 3, py + 13, 10, 3);

      // Wooden post
      ctx.fillStyle = Col.benchDark;
      ctx.fillRect(px + 6, py + 9, 4, 6);
      ctx.fillStyle = Col.benchWood;
      ctx.fillRect(px + 7, py + 9, 2, 5);

      // Framed notice board
      ctx.fillStyle = Col.outline;
      ctx.fillRect(px + 1, py + 1, 14, 10);
      ctx.fillStyle = Col.benchWood;
      ctx.fillRect(px + 2, py + 2, 12, 8);
      ctx.fillStyle = Col.benchLight;
      ctx.fillRect(px + 2, py + 2, 12, 1);

      // Parchment panel with pixel lines
      ctx.fillStyle = '#fff6d8';
      ctx.fillRect(px + 3, py + 4, 10, 5);
      ctx.fillStyle = '#684828';
      ctx.fillRect(px + 4, py + 5, 8, 1);
      ctx.fillRect(px + 4, py + 7, 6, 1);
    }

    // Alameda pond (estanque): deep blue water with animated ripples,
    // sun glints and foam, stone rim auto-tiled like the fountain, rounded
    // corners cut back to grass, and a lily pad or two. Water Pokémon swim
    // here as decoration (drawn as entities on top of the water).
    function drawPond(ctx, px, py, timeMs, tx, ty) {
      const s = C.tileSize;
      const pulse = Math.floor(timeMs / 240) % 3;
      const h = hash2d(tx + 7, ty + 13);

      const hasN = World.getTile(tx, ty - 1) === 'O';
      const hasS = World.getTile(tx, ty + 1) === 'O';
      const hasW = World.getTile(tx - 1, ty) === 'O';
      const hasE = World.getTile(tx + 1, ty) === 'O';

      // One smooth water surface: the whole tile is mid blue — the old
      // 1px deep-blue inset around every tile drew a grid and the pond
      // read as blue floor tiles. Depth comes from darker patches inside
      // the water and a shadow band along the pond's lower edges instead.
      ctx.fillStyle = Col.waterMid;
      ctx.fillRect(px, py, s, s);

      // Darker deep-water patches (deterministic blobs, not a grid)
      ctx.fillStyle = Col.waterDeep;
      ctx.fillRect(px + ((h >> 2) % 9) + 2, py + ((h >> 5) % 9) + 2, 4, 2);
      ctx.fillRect(px + ((h >> 8) % 10) + 1, py + ((h >> 11) % 8) + 6, 3, 2);
      if ((h % 4) === 0) {
        ctx.fillRect(px + ((h >> 14) % 8) + 4, py + ((h >> 17) % 8) + 3, 3, 3);
      }

      // Depth shadow along the pond's lower outer edges
      if (!hasS) {
        ctx.fillStyle = Col.waterDeep;
        ctx.fillRect(px, py + s - 3, s, 2);
      }
      if (!hasE) {
        ctx.fillStyle = Col.waterDeep;
        ctx.fillRect(px + s - 3, py, 2, s);
      }

      // Slow travelling ripple bands
      ctx.fillStyle = Col.waterLight;
      const wY = py + 3 + (pulse * 3) % 8;
      ctx.fillRect(px + 2, wY, 7, 1);
      ctx.fillRect(px + 8, py + 11 - pulse, 6, 1);
      ctx.fillRect(px + 4, py + 6 + pulse, 4, 1);

      // Sun glints
      ctx.fillStyle = Col.waterFoam;
      ctx.fillRect(px + 3, py + 12, 4, 1);
      ctx.fillRect(px + 10, py + 4, 3, 1);
      if (pulse === 0) {
        ctx.fillRect(px + 6, py + 8, 2, 1);
        ctx.fillRect(px + 12, py + 13, 2, 1);
      } else if (pulse === 1) {
        ctx.fillRect(px + 11, py + 7, 2, 1);
        ctx.fillRect(px + 4, py + 13, 2, 1);
      } else {
        ctx.fillRect(px + 8, py + 10, 2, 1);
      }

      // Lily pad with a pink bud (deterministic per tile)
      if ((h % 3) === 0) {
        const lx = px + ((h >> 4) % 7) + 2;
        const ly = py + ((h >> 8) % 7) + 4;
        ctx.fillStyle = Col.pondLily;
        ctx.fillRect(lx, ly, 5, 3);
        ctx.fillRect(lx + 1, ly - 1, 3, 1);
        ctx.fillStyle = Col.pondLilyLight;
        ctx.fillRect(lx + 1, ly, 2, 1);
        ctx.fillStyle = Col.pondLilyFlower;
        ctx.fillRect(lx + 2, ly - 1, 1, 1);
      }

      // Stone rim on outer edges (auto-tiled with the pond)
      const rim = 2;
      if (!hasN) {
        ctx.fillStyle = Col.fountainOutline;
        ctx.fillRect(px, py, s, 1);
        ctx.fillStyle = Col.pondStoneLight;
        ctx.fillRect(px, py + 1, s, 1);
        ctx.fillStyle = Col.pondStoneDark;
        ctx.fillRect(px, py + rim, s, 1);
      }
      if (!hasS) {
        ctx.fillStyle = Col.pondStoneLight;
        ctx.fillRect(px, py + s - rim - 1, s, 1);
        ctx.fillStyle = Col.pondStoneDark;
        ctx.fillRect(px, py + s - 2, s, 1);
        ctx.fillStyle = Col.fountainOutline;
        ctx.fillRect(px, py + s - 1, s, 1);
      }
      if (!hasW) {
        ctx.fillStyle = Col.fountainOutline;
        ctx.fillRect(px, py, 1, s);
        ctx.fillStyle = Col.pondStoneLight;
        ctx.fillRect(px + 1, py, 1, s);
        ctx.fillStyle = Col.pondStoneDark;
        ctx.fillRect(px + rim, py, 1, s);
      }
      if (!hasE) {
        ctx.fillStyle = Col.pondStoneDark;
        ctx.fillRect(px + s - rim - 1, py, 1, s);
        ctx.fillStyle = Col.pondStoneLight;
        ctx.fillRect(px + s - rim, py, 1, s);
        ctx.fillStyle = Col.fountainOutline;
        ctx.fillRect(px + s - 1, py, 1, s);
      }

      // Rounded corners cut back to grass
      function cutCorner(cx, cy, flipX, flipY) {
        const sx = flipX ? -1 : 1;
        const sy = flipY ? -1 : 1;
        ctx.fillStyle = Col.grassMid;
        ctx.fillRect(cx, cy, 3 * sx, 1 * sy);
        ctx.fillRect(cx, cy + sy, 3 * sx, 1 * sy);
        ctx.fillRect(cx, cy + 2 * sy, 2 * sx, 1 * sy);
        ctx.fillStyle = Col.grassLight;
        ctx.fillRect(cx, cy, 2 * sx, 1 * sy);
      }
      if (!hasN && !hasW) cutCorner(px, py, false, false);
      if (!hasN && !hasE) cutCorner(px + s - 1, py, true, false);
      if (!hasS && !hasW) cutCorner(px, py + s - 1, false, true);
      if (!hasS && !hasE) cutCorner(px + s - 1, py + s - 1, true, true);
    }

    // Wooden park fence: two horizontal rails with vertical posts, rails
    // run through to neighbouring fence tiles, end posts cap the run.
    function drawFence(ctx, px, py, tx, ty) {
      drawGrassBase(ctx, px, py, tx, ty);
      const s = C.tileSize;
      const hasW = World.getTile(tx - 1, ty) === 'N';
      const hasE = World.getTile(tx + 1, ty) === 'N';

      // Soft shadow under the fence
      ctx.fillStyle = Col.shadow;
      ctx.fillRect(px + 1, py + 12, 14, 3);

      // Rails (top and bottom) running the full tile width
      ctx.fillStyle = Col.fenceDark;
      ctx.fillRect(px, py + 4, s, 2);
      ctx.fillRect(px, py + 9, s, 2);
      ctx.fillStyle = Col.fenceWood;
      ctx.fillRect(px, py + 4, s, 1);
      ctx.fillRect(px, py + 9, s, 1);
      ctx.fillStyle = Col.fenceLight;
      ctx.fillRect(px, py + 4, s, 1);
      ctx.fillRect(px, py + 9, s, 1);

      // Centre post + end posts where the run stops
      ctx.fillStyle = Col.fenceDark;
      ctx.fillRect(px + 7, py + 2, 3, 11);
      ctx.fillStyle = Col.fenceWood;
      ctx.fillRect(px + 7, py + 2, 2, 10);
      ctx.fillStyle = Col.fenceLight;
      ctx.fillRect(px + 7, py + 2, 1, 9);
      if (!hasW) {
        ctx.fillStyle = Col.fenceDark;
        ctx.fillRect(px, py + 2, 3, 11);
        ctx.fillStyle = Col.fenceWood;
        ctx.fillRect(px, py + 2, 2, 10);
        ctx.fillStyle = Col.fenceLight;
        ctx.fillRect(px, py + 2, 1, 9);
      }
      if (!hasE) {
        ctx.fillStyle = Col.fenceDark;
        ctx.fillRect(px + 13, py + 2, 3, 11);
        ctx.fillStyle = Col.fenceWood;
        ctx.fillRect(px + 13, py + 2, 2, 10);
        ctx.fillStyle = Col.fenceLight;
        ctx.fillRect(px + 13, py + 2, 1, 9);
      }
    }

    // Round garden bush: dark outline, layered green puffs with sunlit
    // crown and shaded underside, cast shadow on the grass.
    function drawBush(ctx, px, py, tx, ty) {
      drawGrassBase(ctx, px, py, tx, ty);
      const h = hash2d(tx + 5, ty + 11);

      // Cast shadow
      ctx.fillStyle = Col.shadow;
      ctx.fillRect(px + 2, py + 13, 12, 2);
      ctx.fillRect(px + 4, py + 12, 8, 1);

      // Outer silhouette
      ctx.fillStyle = Col.treeOutline;
      ctx.fillRect(px + 3, py + 4, 10, 1);
      ctx.fillRect(px + 2, py + 5, 12, 1);
      ctx.fillRect(px + 1, py + 6, 14, 6);
      ctx.fillRect(px + 2, py + 12, 12, 1);

      // Deep shaded lower foliage
      ctx.fillStyle = Col.treeLeafDark;
      ctx.fillRect(px + 2, py + 9, 12, 3);
      ctx.fillRect(px + 3, py + 11, 10, 1);

      // Mid puffs
      ctx.fillStyle = Col.treeLeafMid;
      ctx.fillRect(px + 3, py + 5, 10, 5);
      ctx.fillRect(px + 5, py + 4, 6, 6);

      // Sunlit crown
      ctx.fillStyle = Col.treeLeafLight;
      ctx.fillRect(px + 4, py + 5, 5, 3);
      ctx.fillRect(px + 9, py + 6, 3, 2);
      ctx.fillStyle = Col.treeLeafSun;
      ctx.fillRect(px + 5, py + 5, 2, 1);
      ctx.fillRect(px + 10, py + 6, 1, 1);

      // A tiny berry or two on some bushes
      if ((h % 3) === 0) {
        ctx.fillStyle = '#e83858';
        ctx.fillRect(px + ((h >> 3) % 8) + 4, py + 8, 1, 1);
        ctx.fillRect(px + ((h >> 6) % 7) + 5, py + 10, 1, 1);
      }
    }

    const ROOF_PALS = {
      R: { base: Col.pokecenterRoof, light: Col.pokecenterRoofLight, dark: Col.pokecenterRoofDark, outline: Col.pokecenterRoofOutline, ridge: '#e8a08e' },
      A: { base: Col.houseOrangeRoof, light: Col.houseOrangeRoofLight, dark: Col.houseOrangeRoofDark, outline: Col.houseOrangeRoofOutline, ridge: '#ffc890' },
      M: { base: Col.housePurpleRoof, light: Col.housePurpleRoofLight, dark: Col.housePurpleRoofDark, outline: Col.housePurpleRoofOutline, ridge: '#d8a8f8' },
    };
    const WALL_PALS = {
      C: { wall: Col.pokecenterWall, shade: Col.pokecenterWallShade, trim: Col.pokecenterTrim, trimLight: Col.pokecenterTrimLight, door: '#8c5c28', doorLight: '#b08048', doorDark: '#5c3818' },
      a: { wall: Col.houseOrangeWall, shade: Col.houseOrangeWallShade, trim: Col.houseOrangeTrim, trimLight: Col.houseOrangeTrimLight, door: '#8c5c28', doorLight: '#b08048', doorDark: '#5c3818' },
      m: { wall: Col.housePurpleWall, shade: Col.housePurpleWallShade, trim: Col.housePurpleTrim, trimLight: Col.housePurpleTrimLight, door: '#6c4a28', doorLight: '#96703e', doorDark: '#4c3018' },
    };

    // Park lamps (farolas) beside the main paths, FireRed style: a dark
    // iron post with a warm glowing head. They stand on grass tiles next
    // to the paths, so the map, collisions and walkable paths are untouched.
    const LAMP_SPOTS = { '8,7': 1, '16,7': 1, '6,9': 1, '18,10': 1, '8,13': 1, '16,13': 1 };
    function drawLamp(ctx, px, py) {
      // Ground shadow at the base
      ctx.fillStyle = Col.shadow;
      ctx.fillRect(px + 4, py + 14, 8, 2);
      // Iron post
      ctx.fillStyle = '#2c3644';
      ctx.fillRect(px + 7, py + 5, 2, 9);
      ctx.fillStyle = '#5a6a7a';
      ctx.fillRect(px + 7, py + 5, 1, 9);
      // Lamp head: dark housing, warm glass, bright core
      ctx.fillStyle = Col.outline;
      ctx.fillRect(px + 5, py + 1, 6, 4);
      ctx.fillStyle = '#ffe898';
      ctx.fillRect(px + 6, py + 2, 4, 2);
      ctx.fillStyle = '#fff8c8';
      ctx.fillRect(px + 7, py + 2, 2, 1);
      // A couple of warm glow dots around the glass
      ctx.fillStyle = '#fff8c8';
      ctx.fillRect(px + 4, py + 3, 1, 1);
      ctx.fillRect(px + 11, py + 3, 1, 1);
    }

    function drawTile(ctx, tile, px, py, timeMs, tx, ty) {
      if (tile === 'P') return drawSandPath(ctx, px, py, tx, ty);
      if (tile === 'G') return drawTallGrass(ctx, px, py, timeMs, tx, ty);
      if (tile === 'W') return drawFlowers(ctx, px, py, timeMs, tx, ty);
      if (tile === 'T') return drawTreeBase(ctx, px, py, tx, ty);
      if (tile === 'B') return drawBench(ctx, px, py, tx, ty);
      if (tile === 'F') return drawFountain(ctx, px, py, timeMs, tx, ty);
      if (tile === 'V') return; // viaduct strip (image), drawn once before the tile loop
      // PokéCenter building (image): when the image is loaded it covers
      // the whole footprint (roof 'R', facade 'C', door 'D'), so the
      // per-tile code drawing is skipped. When the image is missing, the
      // code drawing below runs as before (fallback).
      if ((tile === 'R' || tile === 'C' || tile === 'D') && Sprites.getPokeCenter()) return;
      if (tile === 'R') return drawRoof(ctx, px, py, tx, ty, 'R', ROOF_PALS.R);
      if (tile === 'A') return drawRoof(ctx, px, py, tx, ty, 'A', ROOF_PALS.A);
      if (tile === 'M') return drawRoof(ctx, px, py, tx, ty, 'M', ROOF_PALS.M);
      if (tile === 'C') return drawWall(ctx, px, py, tx, ty, 'C', WALL_PALS.C, false);
      if (tile === 'a') return drawWall(ctx, px, py, tx, ty, 'a', WALL_PALS.a, true);
      if (tile === 'm') return drawWall(ctx, px, py, tx, ty, 'm', WALL_PALS.m, true);
      if (tile === 'D') return drawDoor(ctx, px, py);
      if (tile === 'S') return drawSign(ctx, px, py, tx, ty);
      if (tile === 'O') return drawPond(ctx, px, py, timeMs, tx, ty);
      if (tile === 'N') return drawFence(ctx, px, py, tx, ty);
      if (tile === 'U') return drawBush(ctx, px, py, tx, ty);
      if (LAMP_SPOTS[tx + ',' + ty]) {
        drawGrassBase(ctx, px, py, tx, ty);
        drawLamp(ctx, px, py);
        return;
      }
      return drawGrassBase(ctx, px, py, tx, ty);
    }

    function renderOverworld(state, timeMs) {
      const s = C.tileSize;
      const mapW = World.getMapWidth() * s;
      const mapH = World.getMapHeight() * s;

      // Bump recoil: the player leans 2 px toward the wall and back (FireRed).
      let bumpDX = 0;
      let bumpDY = 0;
      if (state.bump && timeMs < state.bump.until) {
        const k = 1 - (timeMs - state.bump.start) / 120;
        const vec = World.DIR_VECTORS[state.bump.dir] || { dx: 0, dy: 0 };
        bumpDX = Math.round(vec.dx * 2 * k);
        bumpDY = Math.round(vec.dy * 2 * k);
      }

      rustleTile = state.grassRustle || null;

      const px = state.visualPos.x * s;
      const py = state.visualPos.y * s;

      // Camera bias near the top of the map: the PokéCenter roof (rows 2-3)
      // was cut off when the player stood on the path below the building
      // (rows 8-9), because a player-centred camera only shows rows 4+.
      // The ramp (max 72 px, 24 px/row) pulls the whole building into
      // frame while the player walks the path below it, and it also pulls
      // the 2-tile stone viaduct (rows 0-1) fully into frame when the
      // player is at row 9 or above (camY hits 0 there). The player simply
      // sits a little lower on screen — never centred on a cut roof. At
      // row 10 (fountain level) the viaduct may leave the frame again, as
      // in FireRed when you walk away from a building.
      const playerRow = Math.floor(state.visualPos.y);
      const topBias = Math.max(0, Math.min(72, (12 - playerRow) * 24));

      let camX = Math.floor(px - C.width / 2 + s / 2);
      let camY = Math.floor(py - C.height / 2 + s / 2 - topBias);
      camX = Math.max(0, Math.min(mapW - C.width, camX));
      camY = Math.max(0, Math.min(mapH - C.height, camY));

      // The whole scene is drawn to the offscreen buffer first; the 1:1
      // blit at the end copies it to the screen. All drawing below happens
      // in offscreen coordinates.
      oCtx.clearRect(0, 0, C.width, C.height);

      // Stone viaduct strip (rows 0-1), drawn once before the tiles.
      drawViaductStrip(oCtx, camX, camY);

      // PokéCenter building (image), drawn once over its footprint.
      drawPokeCenterImage(oCtx, camX, camY);

      const startCol = Math.max(0, Math.floor(camX / s));
      const endCol = Math.min(World.getMapWidth() - 1, Math.ceil((camX + C.width) / s));
      const startRow = Math.max(0, Math.floor(camY / s));
      const endRow = Math.min(World.getMapHeight() - 1, Math.ceil((camY + C.height) / s));

      // Visible trees, for their overhanging canopies (drawn as Y-sorted
      // entities below, so they cover a player standing right above).
      const visibleTrees = [];
      for (let ty = startRow; ty <= endRow; ty++) {
        for (let tx = startCol; tx <= endCol; tx++) {
          const tile = World.getTile(tx, ty);
          drawTile(oCtx, tile, tx * s - camX, ty * s - camY, timeMs, tx, ty);
          if (tile === 'T') visibleTrees.push({ tx, ty, px: tx * s - camX, py: ty * s - camY });
        }
      }

      // Poké Ball sign and "P.C." letters (code-drawn): only when the
      // image building is NOT loaded — the image already carries the
      // ball on the roof and the "P.C." above the door.
      if (!Sprites.getPokeCenter()) {
      // Poké Ball sign on the facade above the door (reference): SMALL —
      // the ball is ~1/5 of the 80 px building width (16 px), centred on
      // the door, overlapping the roof's lower edge only slightly. The
      // previous round's 24 px ball covered half the facade. White mount,
      // red top half, white bottom half, red centre button.
      const ballCX = 5 * s - camX + 8;
      const ballCY = 4 * s - camY + 2;
      const ballR = 8;
      // White mount bar behind the ball
      oCtx.fillStyle = Col.pokecenterRoofOutline;
      oCtx.fillRect(ballCX - 12, ballCY - 4, 24, 8);
      oCtx.fillStyle = '#ffffff';
      oCtx.fillRect(ballCX - 11, ballCY - 3, 22, 6);
      // Ball: dark rim first (1 px larger), then red top / white bottom
      for (let dy = -ballR - 1; dy <= ballR + 1; dy++) {
        const half = Math.floor(Math.sqrt((ballR + 1) * (ballR + 1) - dy * dy));
        oCtx.fillStyle = Col.pokecenterRoofOutline;
        oCtx.fillRect(ballCX - half, ballCY + dy, half * 2 + 1, 1);
      }
      for (let dy = -ballR; dy <= ballR; dy++) {
        const half = Math.floor(Math.sqrt(ballR * ballR - dy * dy));
        oCtx.fillStyle = dy === 0 ? Col.outline : (dy < 0 ? Col.pokecenterRoof : '#ffffff');
        oCtx.fillRect(ballCX - half, ballCY + dy, half * 2 + 1, 1);
      }
      // Centre button: white ring, dark edge, red middle
      oCtx.fillStyle = '#ffffff';
      oCtx.fillRect(ballCX - 2, ballCY - 2, 5, 5);
      oCtx.fillStyle = Col.outline;
      oCtx.fillRect(ballCX - 2, ballCY - 2, 5, 1);
      oCtx.fillRect(ballCX - 2, ballCY + 2, 5, 1);
      oCtx.fillRect(ballCX - 2, ballCY - 2, 1, 5);
      oCtx.fillRect(ballCX + 2, ballCY - 2, 1, 5);
      oCtx.fillStyle = Col.pokecenterRoof;
      oCtx.fillRect(ballCX - 1, ballCY - 1, 3, 3);

      // Big red "P.C." letters on the lower-left facade (reference):
      // 2x glyphs, 10 px tall, starting 1 px inside the building's left
      // edge (map x 49) and 3 px into the bottom facade row (map y 83).
      drawPcLettersBig(oCtx, 49 - camX, 83 - camY);
      }

      // Characters are real PNG sprites (48×60 art, drawn at 24×30 =
      // an exact 2:1), bottom-aligned to their tile: the sprite overhangs
      // 4 px to each side and 14 px above its tile, like FireRed.
      const CHAR_W = 24;
      const CHAR_H = 30;

      // Entities sorted by Y for crisp depth overlap
      const entities = World.NPCS.map((npc) => ({
        y: (npc.vy !== undefined ? npc.vy : npc.y),
        draw: () => {
          const vx = npc.vx !== undefined ? npc.vx : npc.x;
          const vy = npc.vy !== undefined ? npc.vy : npc.y;
          const sp = Sprites.getCharacterCanvasBig(npc.sprite, npc.dir, npc.stepFrame || 0);
          const dx = Math.round(vx * s - camX) - 4;
          const dy = Math.round(vy * s - camY) - 14;
          // Ground shadow under the character's feet.
          oCtx.fillStyle = Col.shadow;
          oCtx.fillRect(dx + 4, dy + CHAR_H - 2, CHAR_W - 8, 2);
          oCtx.drawImage(sp, dx, dy, CHAR_W, CHAR_H);

          // "!" reaction when the player talks to this NPC (FireRed).
          // It is NOT permanent: it only shows ~600 ms after being spoken to.
          if (npc.exclaimUntil && timeMs < npc.exclaimUntil) {
            const bob = Math.floor(timeMs / 160) % 2;
            oCtx.fillStyle = Col.outline;
            oCtx.fillRect(dx + 9, dy - 9 + bob, 6, 7);
            oCtx.fillStyle = Col.gold;
            oCtx.fillRect(dx + 10, dy - 8 + bob, 4, 5);
            oCtx.fillStyle = Col.outline;
            oCtx.fillRect(dx + 11, dy - 7 + bob, 2, 2);
            oCtx.fillRect(dx + 11, dy - 4 + bob, 2, 1);
          }
        },
      }));

      // Tree canopies above their tiles, Y-sorted with the characters:
      // a canopy covers a player standing right above its tree. The pond
      // Pokémon are pushed after these, so they stay visible on top of
      // the water.
      for (const t of visibleTrees) {
        entities.push({
          y: t.ty,
          draw: () => drawTreeCanopy(oCtx, t.px, t.py, t.tx, t.ty),
        });
      }

      // Decorative world Pokémon (pond only): small, bobbing, purely
      // scenic — they never block or talk.
      for (const deco of World.WORLD_POKEMON) {
        entities.push({
          y: deco.y,
          draw: () => {
            const sp = Sprites.getPokemonCanvas(deco.species, 2);
            const bobY = Math.round(Math.sin((timeMs + deco.phase * 450) / 350));
            oCtx.drawImage(sp, deco.x * s - camX, deco.y * s - camY + bobY, s, s);
          },
        });
      }

      entities.push({
        y: state.visualPos.y,
        draw: () => {
          const role = (state.trainer && state.trainer.id) || 'kino';
          const sp = Sprites.getCharacterCanvasBig(role, state.playerPos.dir, state.stepFrame || 0);
          const pdx = Math.round(px - camX) - 4 + bumpDX;
          const pdy = Math.round(py - camY) - 14 + bumpDY;
          oCtx.fillStyle = Col.shadow;
          oCtx.fillRect(pdx + 4, pdy + CHAR_H - 2, CHAR_W - 8, 2);
          oCtx.drawImage(sp, pdx, pdy, CHAR_W, CHAR_H);
        },
      });

      entities.sort((a, b) => a.y - b.y);
      entities.forEach((e) => e.draw());

      // 1:1 blit: the offscreen buffer is already the 240×160 screen
      // (authentic GBA framing, 15×10 tiles). No crop, no upscale — the
      // pixels are exactly the ones drawn above, so the roof the camera
      // pulled in with topBias is actually shown, in both orientations.
      wCtx.imageSmoothingEnabled = false;
      wCtx.clearRect(0, 0, C.width, C.height);
      wCtx.drawImage(offCanvas, 0, 0);
    }

    // ---- Interior del Centro Pokémon (FireRed) ----
    // La sala es exactamente el visor 240×160 (15×10 baldosas): cámara
    // fija, sin desplazamiento — la sala entera cabe siempre en pantalla.
    // Baldosas del interior (ver World.CENTER_ROWS): # pared, . suelo,
    // = mostrador (con la máquina de curar encima), r alfombra roja,
    // E salida, p planta, P PC de almacenaje, h silla.
    function drawCenterFloor(ctx, px, py, tx, ty) {
      const s = C.tileSize;
      ctx.fillStyle = (tx + ty) % 2 === 0 ? '#efe3c2' : '#e6d5ae';
      ctx.fillRect(px, py, s, s);
      ctx.fillStyle = 'rgba(120, 96, 48, 0.22)';
      ctx.fillRect(px, py + s - 1, s, 1);
    }

    function drawCenterWall(ctx, px, py) {
      const s = C.tileSize;
      ctx.fillStyle = '#c8d0d8';
      ctx.fillRect(px, py, s, s);
      ctx.fillStyle = '#98a4b0';
      ctx.fillRect(px, py + s - 4, s, 4);
      ctx.fillStyle = '#78848f';
      ctx.fillRect(px, py + s - 1, s, 1);
    }

    // La máquina de curar: 6 bolas en fila sobre el mostrador (baldosas
    // 4 y 5 de la fila del mostrador). Durante la curación se encienden
    // una a una (180 ms cada una) — el estado viene en state.centerHealAnim.
    function drawHealMachine(ctx, px, py, state, timeMs) {
      // Cuerpo: 32 px de ancho (2 baldosas) sobre el mostrador, subiendo
      // por encima de él; la dibuja solo la baldosa izquierda (tx 4).
      ctx.fillStyle = '#687888';
      ctx.fillRect(px + 1, py - 6, 30, 12);
      ctx.fillStyle = '#d8dce0';
      ctx.fillRect(px + 2, py - 5, 28, 10);
      ctx.fillStyle = '#f4f6f8';
      ctx.fillRect(px + 2, py - 5, 28, 2);

      let lit = 0;
      if (state && state.centerHealAnim) {
        lit = Math.min(6, Math.max(0, Math.floor((timeMs - state.centerHealAnim.start) / 180)));
      }
      for (let i = 0; i < 6; i++) {
        const cx = px + 5 + i * 5;
        const cy = py - 1;
        if (i < lit) {
          ctx.fillStyle = 'rgba(255, 232, 152, 0.55)';
          ctx.beginPath();
          ctx.arc(cx, cy, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffe898';
        } else {
          ctx.fillStyle = '#ffffff';
        }
        ctx.beginPath();
        ctx.arc(cx, cy, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = i < lit ? '#ffffff' : '#687888';
        ctx.fillRect(cx, cy, 1, 1);
      }
    }

    function drawCenterCounter(ctx, px, py, tx, ty, state, timeMs) {
      const s = C.tileSize;
      // Encimera (5 px) + frente crema con franja roja, como en Rojo Fuego.
      ctx.fillStyle = '#f8f4e8';
      ctx.fillRect(px, py, s, 5);
      ctx.fillStyle = '#efe8d0';
      ctx.fillRect(px, py + 5, s, s - 5);
      ctx.fillStyle = Col.pokecenterRoof;
      ctx.fillRect(px, py + 8, s, 2);
      ctx.fillStyle = '#dfd8c4';
      ctx.fillRect(px, py + s - 2, s, 2);
      // La máquina de curar va encima del mostrador, a la izquierda.
      if (tx === 4) drawHealMachine(ctx, px, py, state, timeMs);
    }

    function drawCenterCarpet(ctx, px, py) {
      const s = C.tileSize;
      ctx.fillStyle = '#b83830';
      ctx.fillRect(px, py, s, s);
      ctx.fillStyle = '#e8b838';
      ctx.fillRect(px, py, 1, s);
      ctx.fillRect(px + s - 1, py, 1, s);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
      ctx.fillRect(px, py + s - 2, s, 2);
    }

    function drawCenterChair(ctx, px, py) {
      // Silla de madera mirando a la sala (respaldo arriba, asiento, patas).
      ctx.fillStyle = '#784018';
      ctx.fillRect(px + 3, py + 2, 10, 2);
      ctx.fillStyle = '#c87830';
      ctx.fillRect(px + 3, py + 3, 10, 5);
      ctx.fillStyle = '#e8a050';
      ctx.fillRect(px + 2, py + 8, 12, 4);
      ctx.fillStyle = '#784018';
      ctx.fillRect(px + 3, py + 12, 2, 3);
      ctx.fillRect(px + 11, py + 12, 2, 3);
    }

    function drawCenterPlant(ctx, px, py) {
      // Maceta de barro con arbusto verde.
      ctx.fillStyle = '#3f9155';
      ctx.beginPath();
      ctx.arc(px + 8, py + 5, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#58b840';
      ctx.beginPath();
      ctx.arc(px + 6, py + 4, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px + 10, py + 3, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c86838';
      ctx.fillRect(px + 4, py + 9, 8, 6);
      ctx.fillStyle = '#984818';
      ctx.fillRect(px + 4, py + 9, 8, 2);
    }

    function drawCenterPC(ctx, px, py) {
      // PC de almacenaje (decoración, sin interacción): máquina azul-gris
      // con pantalla, teclado y dos pilotos.
      ctx.fillStyle = '#405064';
      ctx.fillRect(px + 1, py + 1, 14, 14);
      ctx.fillStyle = '#708498';
      ctx.fillRect(px + 2, py + 2, 12, 12);
      ctx.fillStyle = '#58b8f0';
      ctx.fillRect(px + 4, py + 4, 8, 5);
      ctx.fillStyle = '#d8f4ff';
      ctx.fillRect(px + 5, py + 5, 2, 3);
      ctx.fillStyle = '#405064';
      ctx.fillRect(px + 4, py + 10, 8, 2);
      ctx.fillStyle = '#38d860';
      ctx.fillRect(px + 4, py + 13, 1, 1);
      ctx.fillStyle = '#f03830';
      ctx.fillRect(px + 6, py + 13, 1, 1);
    }

    function drawCenterExit(ctx, px, py) {
      // Puerta de salida: marco de madera, vano oscuro y felpudo rojo.
      const s = C.tileSize;
      ctx.fillStyle = '#6c4018';
      ctx.fillRect(px, py, s, s);
      ctx.fillStyle = '#181c24';
      ctx.fillRect(px + 2, py, s - 4, s - 4);
      ctx.fillStyle = '#b83830';
      ctx.fillRect(px + 2, py + s - 4, s - 4, 4);
      ctx.fillStyle = '#e8b838';
      ctx.fillRect(px + 2, py + s - 4, s - 4, 1);
    }

    function drawCenterTile(ctx, tile, px, py, tx, ty, state, timeMs) {
      if (tile === '#') return drawCenterWall(ctx, px, py);
      if (tile === '=') return drawCenterCounter(ctx, px, py, tx, ty, state, timeMs);
      if (tile === 'r') return drawCenterCarpet(ctx, px, py);
      if (tile === 'E') return drawCenterExit(ctx, px, py);
      if (tile === 'p') {
        drawCenterFloor(ctx, px, py, tx, ty);
        return drawCenterPlant(ctx, px, py);
      }
      if (tile === 'P') {
        drawCenterFloor(ctx, px, py, tx, ty);
        return drawCenterPC(ctx, px, py);
      }
      if (tile === 'h') {
        drawCenterFloor(ctx, px, py, tx, ty);
        return drawCenterChair(ctx, px, py);
      }
      return drawCenterFloor(ctx, px, py, tx, ty);
    }

    function renderCenter(state, timeMs) {
      const s = C.tileSize;
      oCtx.clearRect(0, 0, C.width, C.height);

      for (let ty = 0; ty < World.getCenterHeight(); ty++) {
        for (let tx = 0; tx < World.getCenterWidth(); tx++) {
          drawCenterTile(oCtx, World.getCenterTile(tx, ty), tx * s, ty * s, tx, ty, state, timeMs);
        }
      }

      // Personajes ordenados por Y (Joy detrás del mostrador, luego el jugador).
      const CHAR_W = 24;
      const CHAR_H = 30;
      const entities = World.CENTER_NPCS.map((npc) => ({
        y: npc.y,
        draw: () => {
          const sp = Sprites.getCharacterCanvasBig(npc.sprite, npc.dir, 0);
          const dx = Math.round(npc.x * s) - 4;
          // Detrás del mostrador solo se ve de cintura para arriba: se
          // recorta la mitad inferior del sprite, que termina justo en
          // la encimera (como en Rojo Fuego).
          const CLIP_H = 20;
          const dy = Math.round(npc.y * s) - 4;
          oCtx.drawImage(sp, 0, 0, CHAR_W, CLIP_H, dx, dy, CHAR_W, CLIP_H);
          if (npc.exclaimUntil && timeMs < npc.exclaimUntil) {
            const bob = Math.floor(timeMs / 160) % 2;
            oCtx.fillStyle = Col.outline;
            oCtx.fillRect(dx + 9, dy - 9 + bob, 6, 7);
            oCtx.fillStyle = Col.gold;
            oCtx.fillRect(dx + 10, dy - 8 + bob, 4, 5);
            oCtx.fillStyle = Col.outline;
            oCtx.fillRect(dx + 11, dy - 7 + bob, 2, 2);
            oCtx.fillRect(dx + 11, dy - 4 + bob, 2, 1);
          }
        },
      }));

      entities.push({
        y: state.visualPos.y,
        draw: () => {
          const role = (state.trainer && state.trainer.id) || 'kino';
          const sp = Sprites.getCharacterCanvasBig(role, state.playerPos.dir, state.stepFrame || 0);
          const pdx = Math.round(state.visualPos.x * s) - 4;
          const pdy = Math.round(state.visualPos.y * s) - 14;
          oCtx.fillStyle = Col.shadow;
          oCtx.fillRect(pdx + 4, pdy + CHAR_H - 2, CHAR_W - 8, 2);
          oCtx.drawImage(sp, pdx, pdy, CHAR_W, CHAR_H);
        },
      });

      entities.sort((a, b) => a.y - b.y);
      entities.forEach((e) => e.draw());

      // 1:1 blit, como el exterior.
      wCtx.imageSmoothingEnabled = false;
      wCtx.clearRect(0, 0, C.width, C.height);
      wCtx.drawImage(offCanvas, 0, 0);
    }

    // Battle scene in the single 240×160 GBA resolution (same as the overworld).
    // Layout (FireRed, see the reference screenshot): pale sky with soft
    // horizontal lines, light grass field; big elliptical grass platform
    // under the enemy (top-right) and a smaller one under the player
    // (bottom-left), seen FROM BEHIND. The sprites live in fixed zones
    // that never intersect the HTML HP boxes: enemy 57×57 at (160, 5),
    // feet y ~61, above the player HP box (top edge ~64); player (back
    // sprite) 62×62 at (24, 43), flame tip y ~46 max, below the enemy HP
    // box (bottom edge ~33). The message panel covers y 107–160. The
    // HUDs are HTML overlays positioned in % of this same 3:2 screen.
    function renderBattle(battleState, timeMs) {
      const w = C.battleWidth;
      const h = C.battleHeight;
      bCtx.clearRect(0, 0, w, h);

      const anim = (battleState && battleState.anim) || {};
      // Screen shake on super-effective hits (deterministic jitter).
      if (anim.shakeUntil && timeMs < anim.shakeUntil) {
        const j = Math.floor(timeMs / 33) % 4;
        bCtx.save();
        bCtx.translate(j === 0 ? 2 : j === 1 ? -2 : j === 2 ? 1 : -1, j % 2 === 0 ? 1 : -1);
      }

      // ---- SKY (FireRed: pale, almost white-blue, soft horizontal lines) ----
      const skyGrad = bCtx.createLinearGradient(0, 0, 0, 64);
      skyGrad.addColorStop(0, '#dcefff');
      skyGrad.addColorStop(0.6, '#eafaf0');
      skyGrad.addColorStop(1, '#f2fbe8');
      bCtx.fillStyle = skyGrad;
      bCtx.fillRect(0, 0, w, 64);

      // Soft horizontal streaks in the pale sky
      bCtx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      bCtx.fillRect(0, 8, w, 2);
      bCtx.fillRect(0, 20, w, 1);
      bCtx.fillRect(0, 34, w, 2);
      bCtx.fillStyle = 'rgba(178, 214, 238, 0.55)';
      bCtx.fillRect(0, 14, w, 1);
      bCtx.fillRect(0, 28, w, 1);
      bCtx.fillRect(0, 46, w, 1);
      // A few soft stepped pixel clouds, very pale
      bCtx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      bCtx.fillRect(16, 12, 30, 5);
      bCtx.fillRect(22, 9, 18, 3);
      bCtx.fillRect(150, 18, 34, 4);
      bCtx.fillRect(158, 15, 18, 3);

      // ---- GRASS FIELD (FireRed: light green, uniform, with tufts) ----
      bCtx.fillStyle = '#79cf4e';
      bCtx.fillRect(0, 64, w, h - 64);

      // Pale horizon strip where the field meets the sky
      bCtx.fillStyle = '#a5e07a';
      bCtx.fillRect(0, 64, w, 3);
      // Subtle lighter/darker grass patches
      bCtx.fillStyle = '#8ad95e';
      for (let i = 0; i < 10; i++) {
        const fx = (i * 47 + 8) % w;
        const fy = 70 + ((i * 31) % 84);
        bCtx.fillRect(fx, fy, 14, 4);
      }
      bCtx.fillStyle = '#68bc40';
      for (let i = 0; i < 8; i++) {
        const fx = (i * 61 + 20) % w;
        const fy = 74 + ((i * 37) % 78);
        bCtx.fillRect(fx, fy, 10, 3);
      }
      // Grass blade specks
      bCtx.fillStyle = '#3f7a26';
      for (let i = 0; i < 22; i++) {
        const fx = (i * 37 + 11) % w;
        const fy = 68 + ((i * 23) % 86);
        bCtx.fillRect(fx, fy, 2, 2);
      }
      bCtx.fillStyle = '#a8e880';
      for (let i = 0; i < 16; i++) {
        const fx = (i * 53 + 5) % w;
        const fy = 70 + ((i * 29) % 82);
        bCtx.fillRect(fx, fy, 2, 1);
      }
      // Tiny flowers and pebbles away from the platforms
      bCtx.fillStyle = '#f7f7f7';
      for (const [fx, fy] of [[28, 110], [88, 90], [132, 116], [178, 132], [222, 128], [60, 144], [148, 148], [118, 84]]) {
        bCtx.fillRect(fx, fy, 2, 2);
      }
      bCtx.fillStyle = '#e86890';
      bCtx.fillRect(89, 91, 1, 1);
      bCtx.fillRect(179, 133, 1, 1);
      bCtx.fillStyle = '#c8c8a8';
      for (const [px, py] of [[44, 128], [104, 88], [196, 138], [16, 146]]) {
        bCtx.fillRect(px, py, 2, 2);
      }

      // ---- ENEMY PLATFORM (top right, centre 188,64) ----
      // Big raised grass ellipse, FireRed-style: dirt rim, light cap and
      // a dark-green rim line. Its bottom half disappears behind the
      // player HP box (top edge ~64), like in FireRed. The enemy sprite
      // stands at y 6–64 (58×58), feet on the platform at y ~63.
      bCtx.fillStyle = '#a07840';
      bCtx.beginPath();
      bCtx.ellipse(188, 64, 56, 12, 0, 0, Math.PI * 2);
      bCtx.fill();
      bCtx.fillStyle = '#b4f08c';
      bCtx.beginPath();
      bCtx.ellipse(188, 62, 52, 11, 0, 0, Math.PI * 2);
      bCtx.fill();
      bCtx.fillStyle = '#90de68';
      bCtx.beginPath();
      bCtx.ellipse(188, 63, 48, 9, 0, 0, Math.PI * 2);
      bCtx.fill();
      bCtx.strokeStyle = '#38782c';
      bCtx.lineWidth = 1.5;
      bCtx.beginPath();
      bCtx.ellipse(188, 62, 52, 11, 0, 0, Math.PI * 2);
      bCtx.stroke();
      // Grass tufts on the enemy platform rim
      bCtx.fillStyle = '#3f7a26';
      for (const tx of [146, 158, 172, 196, 208, 220]) {
        bCtx.fillRect(tx, 56, 2, 4);
        bCtx.fillRect(tx + 3, 57, 1, 3);
      }
      bCtx.fillStyle = '#f7f7f7';
      bCtx.fillRect(176, 55, 2, 2);
      bCtx.fillRect(214, 57, 2, 2);

      // ---- PLAYER PLATFORM (bottom left, centre 55,105) ----
      // Raised grass mound under the player's Pokémon, FireRed-style.
      // Its lower part is cut by the message panel (top y 107).
      bCtx.fillStyle = '#a07840';
      bCtx.beginPath();
      bCtx.ellipse(55, 105, 46, 9, 0, 0, Math.PI * 2);
      bCtx.fill();
      bCtx.fillStyle = '#b4f08c';
      bCtx.beginPath();
      bCtx.ellipse(55, 103, 42, 8, 0, 0, Math.PI * 2);
      bCtx.fill();
      bCtx.fillStyle = '#90de68';
      bCtx.beginPath();
      bCtx.ellipse(55, 104, 38, 6.5, 0, 0, Math.PI * 2);
      bCtx.fill();
      bCtx.strokeStyle = '#38782c';
      bCtx.lineWidth = 1.5;
      bCtx.beginPath();
      bCtx.ellipse(55, 103, 42, 8, 0, 0, Math.PI * 2);
      bCtx.stroke();
      // Tufts on the player platform rim
      bCtx.fillStyle = '#3f7a26';
      for (const [tx, ty] of [[22, 98], [38, 97], [72, 97], [88, 98]]) {
        bCtx.fillRect(tx, ty, 1, 3);
        bCtx.fillRect(tx + 1, ty + 1, 1, 2);
      }

      if (!battleState) {
        if (anim.shakeUntil && timeMs < anim.shakeUntil) bCtx.restore();
        return;
      }

      const bob = Math.sin(timeMs / 260) * 2;

      // Intro: enemy slides in from the right.
      let enemySlideX = 0;
      if (anim.introEnemyUntil && timeMs < anim.introEnemyUntil) {
        const t = 1 - (anim.introEnemyUntil - timeMs) / 450;
        enemySlideX = Math.round((1 - t * t) * 90);
      }

      // Faint: the sinking + fading animation (FireRed style). Only the
      // Pokémon that actually fainted sinks — a switched-in replacement
      // must not inherit the animation.
      function faintTransform(side) {
        if (!anim.faint || anim.faint.side !== side) return null;
        const mon = side === 'enemy' ? battleState.enemyActive : battleState.playerActive;
        if (anim.faint.mon !== mon) return null;
        const t = Math.min(1, (timeMs - anim.faint.start) / 600);
        if (t >= 1) return null;
        return { sink: Math.round(t * 24), alpha: 1 - t * 0.9 };
      }

      // Enemy Pokémon or Poké Ball during capture animation. A mon leaves
      // the field only when its faint animation has finished: its HP
      // already drops to 0 when the move's events are built (before the
      // "¡X usó Y!" message), so gating on hp > 0 hid it for the whole
      // message + move animation — the disappearing-sprite bug.
      const enemyGone =
        battleState.enemyActive.hp <= 0 &&
        anim.faint &&
        anim.faint.mon === battleState.enemyActive &&
        timeMs >= anim.faint.start + 600;
      // During a trainer's challenge the Pokémon is still in its ball:
      // hidden until the throw lands (enemyHiddenUntil), never drawn early.
      const enemyHidden = anim.enemyHiddenUntil && timeMs < anim.enemyHiddenUntil;
      if (anim.pokeball) {
        const pb = Sprites.getPokemonCanvas('pokeball', 2);
        const shakeX = anim.pokeball.shaking ? Math.sin(timeMs / 45) * 3 : 0;
        bCtx.fillStyle = Col.shadowStrong;
        bCtx.beginPath();
        bCtx.ellipse(188, 62, 11, 3, 0, 0, Math.PI * 2);
        bCtx.fill();
        bCtx.drawImage(pb, Math.round(170 + shakeX), Math.round(24));
      } else if (battleState.enemyActive && !enemyGone && !enemyHidden) {
        const flashHide = anim.enemyHitUntil && timeMs < anim.enemyHitUntil && Math.floor(timeMs / 60) % 2 === 0;
        if (!flashHide) {
          // Scale 3 (96×96 canvas) drawn at 57×57: a true higher-detail
          // upscale of the embedded 128×128 art, like FireRed's big sprite.
          const eSprite = Sprites.getPokemonCanvas(battleState.enemyActive.speciesId, 3);
          const lungeX = anim.enemyLungeUntil && timeMs < anim.enemyLungeUntil ? -10 : 0;
          const ft = faintTransform('enemy');
          // Enemy sprite 57×57 at (160, 5): Pidgey head ~y 5.5, Squirtle
          // head ~y 9.5, feet on the platform at y ~61; clear of the
          // enemy HP box (top-left) and of the player HP box (right, top
          // edge ~y 64 — the feet bob ±1px, worst case ~62, gap ~2px).
          bCtx.fillStyle = Col.shadowStrong;
          bCtx.beginPath();
          bCtx.ellipse(Math.round(188 + lungeX + enemySlideX), 62, 22, 5, 0, 0, Math.PI * 2);
          bCtx.fill();
          if (ft) bCtx.globalAlpha = ft.alpha;
          bCtx.drawImage(eSprite, Math.round(160 + lungeX + enemySlideX), Math.round(5 + bob * 0.5 + (ft ? ft.sink : 0)), 57, 57);
          bCtx.globalAlpha = 1;
        }
      }

      // Trainer intro (FireRed): the rival stands on the enemy side during
      // the challenge and throws the ball his Pokémon comes out of. He
      // faces left (towards the player); frame 1 is the throwing pose.
      // 48×60 at (164, 2): feet on the enemy platform (y ~62, like the
      // Pokémon's), clear of the enemy HP box (top-left) and the player
      // HP box. He fades out as the ball lands; the Pokémon appears on
      // the platform in his place.
      if (anim.trainerVisible && (!anim.trainerUntil || timeMs < anim.trainerUntil)) {
        let tAlpha = 1;
        if (anim.trainerFade && timeMs >= anim.trainerFade.start) {
          const ft = Math.min(1, (timeMs - anim.trainerFade.start) / Math.max(1, anim.trainerFade.until - anim.trainerFade.start));
          tAlpha = 1 - ft;
        }
        if (tAlpha > 0) {
          const throwing = anim.trainerThrow && timeMs >= anim.trainerThrow.start && timeMs < anim.trainerThrow.until;
          const tSprite = Sprites.getCharacterCanvasBig('rival', 'left', throwing ? 1 : 0);
          bCtx.globalAlpha = tAlpha;
          bCtx.fillStyle = Col.shadowStrong;
          bCtx.beginPath();
          bCtx.ellipse(188, 62, 18, 4, 0, 0, Math.PI * 2);
          bCtx.fill();
          bCtx.drawImage(tSprite, 164, 2, 48, 60);
          bCtx.globalAlpha = 1;
        }
      }

      // The trainer's throw: the ball arcs from his hand to the platform.
      if (anim.trainerThrow && timeMs >= anim.trainerThrow.start && timeMs < anim.trainerThrow.until) {
        const t = Math.min(1, (timeMs - anim.trainerThrow.start) / 450);
        const bx = Math.round(172 + (186 - 172) * t);
        const by = Math.round(28 + (50 - 28) * t - Math.sin(t * Math.PI) * 22);
        const pb = Sprites.getPokemonCanvas('pokeball', 2);
        bCtx.drawImage(pb, bx, by);
      }

      // Intro: the player's Poké Ball arcs in from the bottom-left.
      if (anim.ballArc && timeMs < anim.ballArc.until) {
        const t = Math.min(1, (timeMs - anim.ballArc.start) / 500);
        const bx = Math.round(30 + (44 - 30) * t);
        const by = Math.round(148 + (94 - 148) * t - Math.sin(t * Math.PI) * 28);
        const pb = Sprites.getPokemonCanvas('pokeball', 2);
        bCtx.drawImage(pb, bx, by);
      }

      // Player Pokémon (hidden until its intro ball lands). Same rule as
      // the enemy: it leaves the field only when its faint animation has
      // finished, not the moment its HP hits 0 (see above).
      const playerGone =
        battleState.playerActive.hp <= 0 &&
        anim.faint &&
        anim.faint.mon === battleState.playerActive &&
        timeMs >= anim.faint.start + 600;
      if (battleState.playerActive && !playerGone) {
        const hidden = anim.playerHiddenUntil && timeMs < anim.playerHiddenUntil;
        if (!hidden) {
          const flashHide = anim.playerHitUntil && timeMs < anim.playerHitUntil && Math.floor(timeMs / 60) % 2 === 0;
          if (!flashHide) {
            // Scale 3 (96×96 canvas) drawn at 62×62: a true higher-detail
            // upscale of the embedded 128×128 art, like FireRed's big
            // back sprite.
            const pSprite = Sprites.getPokemonBackCanvas(battleState.playerActive.speciesId, 3);
            const lungeX = anim.playerLungeUntil && timeMs < anim.playerLungeUntil ? 12 : 0;
            const ft = faintTransform('player');
            // Player BACK sprite 62×62 at (24, 43): feet at y ~104, just
            // above the message panel (y 107+); the flame tip (~y 46, bob
            // ±1.4px) stays clear of the enemy HP box (top-left, bottom
            // edge ~y 42). FireRed shows the Pokémon from behind — no
            // horizontal flip. Shadow sits on the player platform.
            bCtx.fillStyle = Col.shadowStrong;
            bCtx.beginPath();
            bCtx.ellipse(Math.round(55 + lungeX), 103, 24, 6, 0, 0, Math.PI * 2);
            bCtx.fill();
            if (ft) bCtx.globalAlpha = ft.alpha;
            bCtx.drawImage(pSprite, Math.round(24 + lungeX), Math.round(43 - bob * 0.7 + (ft ? ft.sink : 0)), 62, 62);
            bCtx.globalAlpha = 1;
          }
        }
      }

      // Move effect (per-move animation): drawn over the sprites, before
      // the flash overlay, while battle.anim.moveFx is active.
      if (MoveFx && anim.moveFx && timeMs < anim.moveFx.until) {
        MoveFx.draw(bCtx, anim.moveFx, timeMs);
      }

      // White flash (battle intro / capture flash). The fade must run over
      // the flash's own duration: the ball-arc flash lasts 720ms, and the
      // old hardcoded /220 made its alpha exceed 1 (clamped to solid white)
      // for the first ~500ms — the whole arena went blank white exactly
      // while the ball arced in. flashDuration is set next to flashUntil.
      if (anim.flashUntil && timeMs < anim.flashUntil) {
        const flashDur = anim.flashDuration || 220;
        const t = 1 - (anim.flashUntil - timeMs) / flashDur;
        const alpha = Math.min(1, Math.max(0, 1 - t));
        bCtx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
        bCtx.fillRect(0, 0, w, h);
      }

      if (anim.shakeUntil && timeMs < anim.shakeUntil) bCtx.restore();
    }

    return Object.freeze({ renderOverworld, renderBattle, renderCenter });
  }

  PokeRedondela.createRenderer = createRenderer;
})(window);

