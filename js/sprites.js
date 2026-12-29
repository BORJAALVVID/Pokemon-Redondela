(function (global) {
  'use strict';

  const PokeRedondela = global.PokeRedondela || (global.PokeRedondela = {});
  const T = PokeRedondela.Tokens.colors;

  /**
   * Procedural GBA-style Pixel Sprite Factory (original art).
   * Renders 16x16 pixel grids onto offscreen canvases and caches data URLs.
   */
  const POKEMON_ART = {
    bulbasaur: {
      palette: { g: '#48c068', l: '#78e088', d: '#247840', b: '#68d0a8', c: '#40a080', s: '#1c5830', r: '#e83838', w: '#ffffff', k: '#14201c' },
      grid: [
        '.....kkkkkk.....',
        '....kdllllgk....',
        '...kdlggggggk...',
        '..kddgddgggggk..',
        '..kdddggggggdk..',
        '.kkbbbbbbbbbbkk.',
        'kbbbkbbbbbkbbsbk',
        'kbbrwbbbbbrwbbbk',
        'kbbbbbbbbbbbbbck',
        '.kbbbbkkkkbbbck.',
        '.kbbcsbbbbscbbk.',
        '..kbbbbbbbbbbk..',
        '..kbbk.kk.kbbk..',
        '..kwwk....kwwk..',
        '...kk......kk...',
        '................',
      ],
    },
    ivysaur: {
      palette: { g: '#38a858', l: '#68d878', d: '#1c6030', b: '#58c098', c: '#309070', p: '#f06090', q: '#ffa0c0', y: '#ffe048', r: '#e83838', w: '#ffffff', k: '#14201c' },
      grid: [
        '......kkkk......',
        '.....kqpqpk.....',
        '....kgpyppgk....',
        '..kkdglggggdkk..',
        '.kddggggggggddk.',
        '.kkbbbbbbbbbbkk.',
        'kbbbkbbbbbkbbsbk',
        'kbbrwbbbbbrwbbbk',
        'kbbbbbbbbbbbbbck',
        '.kbbbkkkkkbbbck.',
        '.kbbcsbbbbscbbk.',
        '..kbbbbbbbbbbk..',
        '..kbbk.kk.kbbk..',
        '..kwwk....kwwk..',
        '...kk......kk...',
        '................',
      ],
    },
    charmander: {
      palette: { o: '#f87828', l: '#ffa850', d: '#b84010', c: '#ffe898', s: '#e8c060', y: '#fff048', r: '#f03020', w: '#ffffff', k: '#181c24' },
      grid: [
        '.....kkkkk......',
        '....klooook.....',
        '...kolooooook...',
        '...kookoookok...',
        '...koowoowook...',
        '...kooooooodk...',
        '....kooccook.kk.',
        '...koocccookkyrk',
        '...kooccsokkyryk',
        '...kdooccookkrk.',
        '....kooooookook.',
        '....koodkkoook..',
        '....kook.koodk..',
        '....kwwk..kwwk..',
        '.....kk....kk...',
        '................',
      ],
    },
    charmeleon: {
      palette: { o: '#e83828', l: '#ff6848', d: '#981814', c: '#ffe898', s: '#e0b858', y: '#fff048', r: '#ff7018', w: '#ffffff', k: '#181c24' },
      grid: [
        '.....kkkkk......',
        '....kloooodk....',
        '...kolooooodk...',
        '...kookoookok...',
        '...koowoowook...',
        '...kooooooodk...',
        '....kooccook.ky.',
        '...koocccookkyrk',
        '...kooccsokkrryk',
        '...kdooccookkok.',
        '...kkooooookook.',
        '....koodkkoook..',
        '....kook.koodk..',
        '....kwwk..kwwk..',
        '.....kk....kk...',
        '................',
      ],
    },
    squirtle: {
      palette: { b: '#50b0f8', l: '#88d4ff', d: '#2070c0', s: '#c07030', t: '#8c4818', c: '#ffe8a0', w: '#ffffff', k: '#141c28' },
      grid: [
        '.....kkkkk......',
        '....klbbbbk.....',
        '...kbbbbbbbbk...',
        '...kbbkbbkbbk...',
        '...kbbwbbwbbk...',
        '...kbbbbbbbdk...',
        '....kbccccsk.kk.',
        '...kbccccstklbbk',
        '...kbccccstkbdbk',
        '....kccccstkbdk.',
        '....kbcccsbbkk..',
        '....kbbk.kbbk...',
        '....kbdk.kbdk...',
        '....kwwk.kwwk...',
        '.....kk...kk....',
        '................',
      ],
    },
    wartortle: {
      palette: { b: '#3890e8', l: '#78c0ff', d: '#1858a8', s: '#a05828', t: '#6c3814', c: '#ffe8a0', w: '#f0faff', k: '#141c28' },
      grid: [
        '..kk.kkkkk.kk...',
        '.kwwklbbbbkwwk..',
        '..kkbbbbbbbbkk..',
        '...kbbkbbkbbk...',
        '...kbbwbbwbbk...',
        '...kbbbbbbbdkkk.',
        '....kbccccskwwwk',
        '...kbccccstkbwwk',
        '...kbccccstkwbdk',
        '....kccccstkbkk.',
        '....kbcccsbbk...',
        '....kbbk.kbbk...',
        '....kbdk.kbdk...',
        '....kwwk.kwwk...',
        '.....kk...kk....',
        '................',
      ],
    },
    pidgey: {
      palette: { m: '#c08848', l: '#e0b070', d: '#784c20', c: '#fff0c8', p: '#f09058', w: '#ffffff', k: '#181c24' },
      grid: [
        '......kkk.......',
        '.....klmmk......',
        '....kmmccmk.....',
        '...kmmckccmk....',
        '..kpppccccmk....',
        '...kkcccccmmkk..',
        '..kmmcccccmlmmk.',
        '.kmmmccccmmmdmk.',
        '.kmmmmcccmmmddk.',
        '..kdmmccmmmddk..',
        '...kkmmmmmmkk...',
        '.....kp..pk.....',
        '....kpp..ppk....',
        '.....kk..kk.....',
        '................',
        '................',
      ],
    },
    pidgeotto: {
      palette: { m: '#b87838', l: '#dca058', d: '#704018', c: '#fff0c8', r: '#f04030', p: '#f09858', k: '#181c24' },
      grid: [
        '...kkkkk........',
        '..krrrrrmk......',
        '...krmmccmk.....',
        '...kmmckccmk....',
        '..kpppccccmk....',
        '...kkcccccmmkk..',
        '.kmmmcccccmlmmk.',
        'kmmmmccccmmmdmk.',
        '.kdmmmcccmmmddk.',
        '..kdmmccmmmddk..',
        '...kkmmmmmmkk...',
        '.....kp..pk.....',
        '....kpp..ppk....',
        '.....kk..kk.....',
        '................',
        '................',
      ],
    },
    rattata: {
      palette: { p: '#a868d0', l: '#d098f0', d: '#683488', c: '#f8f0d8', r: '#f04858', w: '#ffffff', k: '#181c24' },
      grid: [
        '..kkk...kkk.....',
        '.kcpck.kcpck....',
        '..kklppppkk.....',
        '..kppkppkppk....',
        '..kpprpprppk.kk.',
        '...kppwwppk.kppk',
        '..kppccccppk.pk.',
        '.kpppccccpppk...',
        '.kdpppccppdk....',
        '..kkppppppkk....',
        '...kpk..kpk.....',
        '...kck..kck.....',
        '....kk...kk.....',
        '................',
        '................',
        '................',
      ],
    },
    caterpie: {
      palette: { g: '#58d048', l: '#98f078', d: '#288020', y: '#ffe868', r: '#f03838', w: '#ffffff', k: '#142014' },
      grid: [
        '...kk..kk.......',
        '...krkkrk.......',
        '...kgggggk......',
        '..kggkggkgk.....',
        '..kggwggggk.....',
        '..kgglggggk.....',
        '...kgyyygk......',
        '...kggggggk.....',
        '....kgyyyggk....',
        '....kgglggggk...',
        '.....kgyyyggk...',
        '......kgggggyk..',
        '.......kddddk...',
        '........kkkk....',
        '................',
        '................',
      ],
    },
    oddish: {
      palette: { g: '#48c848', l: '#88f078', d: '#207820', b: '#4068c0', m: '#6890e8', s: '#203878', r: '#f03838', k: '#141c28' },
      grid: [
        '..kkk...kkk.....',
        '.kglgk.kglgk....',
        '.kdgggggggdk....',
        '..kddggggdkk....',
        '....kddddk......',
        '...kbmbbmbk.....',
        '..kbbbbbbbbk....',
        '..kbbrbbrbbk....',
        '..kbbbbbbbbk....',
        '..kbbbbbbsbk....',
        '...kbbssbbk.....',
        '...ksskkssk.....',
        '..kss....ssk....',
        '...kk....kk.....',
        '................',
        '................',
      ],
    },
    pikachu: {
      palette: { y: '#ffe028', l: '#fff478', d: '#c89010', r: '#f03828', b: '#8c5018', k: '#181c24', w: '#ffffff' },
      grid: [
        '..kk......kk....',
        '.kkyk....kykk...',
        '..kyyk..kyyk....',
        '..kyylllyyyk....',
        '..kyykyykyyk.kk.',
        '..kyryyyyrykkyyk',
        '..kyyyyyyyyk.yk.',
        '...kyyyyyyk.yk..',
        '..kyyyyyyyykyk..',
        '..kyyyyyyybyk...',
        '..kdyyyyyybk....',
        '...kyyyyyyk.....',
        '...kyykkyyk.....',
        '...kddk.kddk....',
        '....kk...kk.....',
        '................',
      ],
    },
    pokeball: {
      palette: { r: '#f03028', l: '#ff7068', d: '#981414', w: '#ffffff', g: '#c8d4e0', k: '#141820' },
      grid: [
        '.....kkkkkk.....',
        '...kkllrrrrkk...',
        '..klrrrrrrrrrk..',
        '.krrrrrrrrrrrrk.',
        '.krrrrrwwrrrrrk.',
        '.kdrrrrwwrrrrdk.',
        '.kkkkkkwwkkkkkk.',
        '.kwwwwkwwkwwwwk.',
        '.kwwwwkkkkwwwwk.',
        '.kwwwwwwwwwwwwk.',
        '..kwwwwwwggggk..',
        '...kkwwwwggkk...',
        '.....kkkkkk.....',
        '................',
        '................',
        '................',
      ],
    },
  };

  function makeCanvas(w, h) {
    const c = global.document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function renderGrid(art, scale) {
    const s = scale || 2;
    const h = art.grid.length;
    const w = art.grid[0].length;
    const canvas = makeCanvas(w * s, h * s);
    const ctx = canvas.getContext('2d');
    for (let y = 0; y < h; y++) {
      const row = art.grid[y];
      for (let x = 0; x < w; x++) {
        const ch = row[x];
        if (ch === '.' || !art.palette[ch]) continue;
        ctx.fillStyle = art.palette[ch];
        ctx.fillRect(x * s, y * s, s, s);
      }
    }
    return canvas;
  }

  /**
   * Draws a 1px crisp pixel helper on a 16x16 canvas.
   */
  function px(ctx, color, x, y, w, h) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w || 1, h || 1);
  }

  /**
   * Original GBA FireRed/LeafGreen-inspired 16x16 character renderer.
   * Supports 4 directions (down, up, left, right) and 3 walk frames (0 idle, 1 left, 2 right).
   */
  function renderCharacter(role, dir, stepFrame) {
    const c = makeCanvas(16, 16);
    const ctx = c.getContext('2d');
    const O = T.outline;

    const palette = {
      kino: {
        hat: T.trainerBlue, hatLight: T.trainerBlueLight, hatDark: T.trainerBlueDark,
        visor: '#142a58', badge: '#ffffff',
        hair: '#2a1c14', hairLight: '#4e3628',
        coat: T.trainerBlue, coatLight: T.trainerBlueLight, coatDark: T.trainerBlueDark,
        shirt: '#ffffff', belt: '#242c38', pants: '#283858', shoe: '#e83830', sole: '#ffffff',
      },
      clau: {
        hat: T.trainerPurple, hatLight: T.trainerPurpleLight, hatDark: T.trainerPurpleDark,
        visor: '#401468', badge: '#ffe868',
        hair: '#5a2e1e', hairLight: '#8a4c32',
        coat: T.trainerPurple, coatLight: T.trainerPurpleLight, coatDark: T.trainerPurpleDark,
        shirt: '#fff4ff', belt: '#f0b8ff', pants: '#34244c', shoe: '#a848e8', sole: '#ffffff',
      },
      professor: {
        hat: '#d8e0e8', hatLight: '#f4f8fc', hatDark: '#98a4b4',
        visor: '#788898', badge: '#3890d8',
        hair: '#b8c4d0', hairLight: '#e8eef4',
        coat: '#f8fafc', coatLight: '#ffffff', coatDark: '#b8c4d0',
        shirt: '#2878a8', belt: '#283848', pants: '#485868', shoe: '#40342c', sole: '#201814',
      },
      rival: {
        hat: T.rivalRed, hatLight: T.rivalLight, hatDark: T.rivalDark,
        visor: '#301014', badge: '#ffe030',
        hair: '#341c14', hairLight: '#603424',
        coat: T.rivalRed, coatLight: T.rivalLight, coatDark: T.rivalDark,
        shirt: '#1c2028', belt: '#d8a820', pants: '#242a38', shoe: '#d83028', sole: '#ffffff',
      },
      elder: {
        hat: '#485460', hatLight: '#6c7c8c', hatDark: '#2c343c',
        visor: '#283038', badge: '#a0a8b0',
        hair: '#e8eef4', hairLight: '#ffffff',
        coat: '#8c7050', coatLight: '#b4946c', coatDark: '#584430',
        shirt: '#f0e8d0', belt: '#443220', pants: '#443c34', shoe: '#38281c', sole: '#1c140e',
      },
      roscon: {
        hat: '#f09830', hatLight: '#ffc868', hatDark: '#b06010',
        visor: '#8c4408', badge: '#ffffff',
        hair: '#5c3418', hairLight: '#8c542c',
        coat: '#ffe478', coatLight: '#fff4b8', coatDark: '#d09828',
        shirt: '#ffffff', belt: '#a05020', pants: '#604830', shoe: '#7c4420', sole: '#382010',
      },
      nurse: {
        hat: '#ff98b8', hatLight: '#ffc8d8', hatDark: '#d84878',
        visor: '#f07098', badge: '#e82848',
        hair: '#f86898', hairLight: '#ffa0c0',
        coat: '#ffffff', coatLight: '#ffffff', coatDark: '#f4a8c0',
        shirt: '#f890b0', belt: '#f06088', pants: '#f8a0bc', shoe: '#e85080', sole: '#ffffff',
      },
    };

    const st = palette[role] || palette.kino;
    const isMoving = stepFrame === 1 || stepFrame === 2;
    const bob = isMoving ? -1 : 0;
    const leftLegLift = stepFrame === 1 ? -1 : 0;
    const rightLegLift = stepFrame === 2 ? -1 : 0;

    // Ground soft oval shadow
    ctx.fillStyle = T.shadow;
    ctx.fillRect(3, 14, 10, 2);
    ctx.fillRect(4, 13, 8, 1);

    // ---- HEAD & HAT ----
    const hy = 0 + bob;

    // Outer head silhouette
    px(ctx, O, 4, hy, 8, 1);
    px(ctx, O, 3, hy + 1, 1, 3);
    px(ctx, O, 12, hy + 1, 1, 3);

    if (role === 'professor' || role === 'elder') {
      // Hair crown / flat cap
      if (role === 'elder') {
        // Classic Galician boina
        px(ctx, st.hatDark, 3, hy + 1, 10, 2);
        px(ctx, st.hat, 4, hy + 1, 8, 1);
        px(ctx, st.hatLight, 5, hy + 1, 4, 1);
        px(ctx, O, 2, hy + 2, 1, 2);
        px(ctx, O, 13, hy + 2, 1, 2);
        px(ctx, st.visor, 3, hy + 3, 10, 1);
      } else {
        // Professor spiky silver hair
        px(ctx, st.hair, 4, hy + 1, 8, 3);
        px(ctx, st.hairLight, 5, hy + 1, 4, 1);
        px(ctx, st.hairLight, 4, hy + 2, 2, 1);
        px(ctx, st.hatDark, 10, hy + 2, 2, 1);
        px(ctx, O, 3, hy + 2, 1, 2);
        px(ctx, O, 12, hy + 2, 1, 2);
      }
    } else if (role === 'nurse') {
      // Nurse hair + white cap with pink/red cross
      px(ctx, st.hair, 3, hy + 1, 10, 3);
      px(ctx, '#ffffff', 5, hy, 6, 3);
      px(ctx, O, 4, hy, 1, 3);
      px(ctx, O, 11, hy, 1, 3);
      px(ctx, st.badge, 7, hy + 1, 2, 1);
      px(ctx, st.badge, 7, hy + 1, 1, 2);
      px(ctx, st.hairLight, 4, hy + 3, 2, 1);
      px(ctx, st.hairLight, 10, hy + 3, 2, 1);
    } else if (role === 'rival') {
      // Spiky hair + bold red visor/band
      px(ctx, st.hat, 4, hy + 1, 8, 2);
      px(ctx, st.hatLight, 5, hy + 1, 4, 1);
      px(ctx, st.badge, 7, hy + 1, 2, 1);
      px(ctx, st.hatDark, 3, hy + 3, 10, 1);
      if (dir === 'left') px(ctx, st.visor, 2, hy + 3, 2, 1);
      if (dir === 'right') px(ctx, st.visor, 12, hy + 3, 2, 1);
      px(ctx, st.hair, 3, hy + 2, 1, 2);
      px(ctx, st.hair, 12, hy + 2, 1, 2);
    } else {
      // Kino, Clau, Roscón classic GBA cap
      px(ctx, st.hat, 4, hy + 1, 8, 2);
      px(ctx, st.hatLight, 5, hy + 1, 4, 1);
      if (dir === 'down') {
        px(ctx, st.badge, 6, hy + 1, 4, 2);
        px(ctx, st.hatDark, 3, hy + 3, 10, 1);
        px(ctx, st.visor, 4, hy + 3, 8, 1);
      } else if (dir === 'up') {
        px(ctx, st.hatDark, 4, hy + 3, 8, 1);
        px(ctx, st.visor, 6, hy + 2, 4, 1);
      } else if (dir === 'left') {
        px(ctx, st.hatDark, 3, hy + 3, 9, 1);
        px(ctx, st.visor, 2, hy + 3, 3, 1);
      } else {
        px(ctx, st.hatDark, 4, hy + 3, 9, 1);
        px(ctx, st.visor, 11, hy + 3, 3, 1);
      }
    }

    // Face / Back of head
    px(ctx, O, 3, hy + 4, 1, 4);
    px(ctx, O, 12, hy + 4, 1, 4);

    if (dir === 'up') {
      px(ctx, st.hair, 4, hy + 4, 8, 4);
      px(ctx, st.hairLight, 5, hy + 4, 4, 1);
      if (role === 'clau' || role === 'nurse') {
        // Longer hair drape
        px(ctx, st.hair, 3, hy + 5, 10, 3);
        px(ctx, st.hairLight, 5, hy + 5, 6, 1);
      }
    } else if (dir === 'left') {
      px(ctx, T.skin, 4, hy + 4, 6, 4);
      px(ctx, T.skinShadow, 4, hy + 7, 5, 1);
      px(ctx, st.hair, 8, hy + 4, 4, 4);
      px(ctx, st.hairLight, 9, hy + 4, 2, 1);
      // Eye
      px(ctx, O, 5, hy + 5, 1, 2);
      if (role === 'clau' || role === 'nurse') {
        px(ctx, st.hair, 9, hy + 7, 3, 2);
      }
      if (role === 'elder') {
        px(ctx, st.hairLight, 4, hy + 6, 2, 1);
      }
    } else if (dir === 'right') {
      px(ctx, T.skin, 6, hy + 4, 6, 4);
      px(ctx, T.skinShadow, 7, hy + 7, 5, 1);
      px(ctx, st.hair, 4, hy + 4, 4, 4);
      px(ctx, st.hairLight, 5, hy + 4, 2, 1);
      // Eye
      px(ctx, O, 10, hy + 5, 1, 2);
      if (role === 'clau' || role === 'nurse') {
        px(ctx, st.hair, 4, hy + 7, 3, 2);
      }
      if (role === 'elder') {
        px(ctx, st.hairLight, 10, hy + 6, 2, 1);
      }
    } else {
      // Front face
      px(ctx, T.skin, 4, hy + 4, 8, 4);
      px(ctx, T.skinShadow, 4, hy + 7, 8, 1);
      // Side hair tufts
      px(ctx, st.hair, 4, hy + 4, 1, 3);
      px(ctx, st.hair, 11, hy + 4, 1, 3);
      if (role === 'clau' || role === 'nurse') {
        px(ctx, st.hair, 3, hy + 6, 2, 3);
        px(ctx, st.hair, 11, hy + 6, 2, 3);
      }
      // Crisp eyes with white glint
      px(ctx, O, 5, hy + 5, 1, 2);
      px(ctx, O, 10, hy + 5, 1, 2);
      px(ctx, '#ffffff', 5, hy + 5, 1, 1);
      px(ctx, '#ffffff', 10, hy + 5, 1, 1);

      if (role === 'professor') {
        // Glasses frame glint
        px(ctx, '#70a8d8', 5, hy + 5, 2, 1);
        px(ctx, '#70a8d8', 9, hy + 5, 2, 1);
        px(ctx, '#485868', 7, hy + 5, 2, 1);
      }
      if (role === 'elder') {
        // White mustache
        px(ctx, '#ffffff', 6, hy + 7, 4, 1);
        px(ctx, '#cfd8e0', 5, hy + 7, 1, 1);
        px(ctx, '#cfd8e0', 10, hy + 7, 1, 1);
      }
      if (role === 'roscon') {
        // Cheerful rosy cheeks
        px(ctx, '#f88888', 4, hy + 6, 1, 1);
        px(ctx, '#f88888', 11, hy + 6, 1, 1);
      }
    }

    // ---- TORSO & ARMS ----
    const ty = 8 + bob;
    px(ctx, O, 3, ty, 10, 1);
    px(ctx, O, 2, ty + 1, 1, 3);
    px(ctx, O, 13, ty + 1, 1, 3);

    // Arms with subtle walk swing
    const armShift = stepFrame === 1 ? -1 : stepFrame === 2 ? 1 : 0;
    px(ctx, st.coatDark, 3, ty + 1, 1, 2);
    px(ctx, st.coatDark, 12, ty + 1, 1, 2);
    px(ctx, T.skin, 3, ty + 3 + (armShift > 0 ? 0 : 0), 1, 1);
    px(ctx, T.skin, 12, ty + 3, 1, 1);

    // Jacket / Coat body
    px(ctx, st.coat, 4, ty + 1, 8, 3);
    px(ctx, st.coatLight, 4, ty + 1, 3, 1);

    if (dir === 'down') {
      // Shirt/tie/apron center stripe
      px(ctx, st.shirt, 7, ty + 1, 2, 3);
      if (role === 'professor') {
        px(ctx, '#d83830', 7, ty + 1, 2, 2);
      }
      if (role === 'roscon') {
        // Baker apron
        px(ctx, '#ffffff', 5, ty + 2, 6, 3);
        px(ctx, st.belt, 5, ty + 2, 6, 1);
      }
      if (role === 'nurse') {
        px(ctx, st.coatDark, 6, ty + 1, 4, 1);
        px(ctx, st.belt, 4, ty + 3, 8, 1);
      }
    } else if (dir === 'up') {
      // Backpack detail for Kino, Clau, Rival
      if (role === 'kino' || role === 'clau' || role === 'rival') {
        px(ctx, role === 'rival' ? '#2c3440' : '#f0b828', 5, ty + 1, 6, 3);
        px(ctx, '#8c5810', 5, ty + 3, 6, 1);
      } else {
        px(ctx, st.coatDark, 5, ty + 3, 6, 1);
      }
    } else {
      // Side profile belt/strap
      px(ctx, st.belt, 4, ty + 3, 8, 1);
      if (role === 'kino' || role === 'clau' || role === 'rival') {
        const bx = dir === 'left' ? 10 : 4;
        px(ctx, '#f0b828', bx, ty + 1, 2, 3);
      }
    }

    // Belt line
    if (role !== 'roscon') {
      px(ctx, st.belt, 4, ty + 3, 8, 1);
    }

    // Elder walking cane
    if (role === 'elder' && (dir === 'down' || dir === 'right')) {
      px(ctx, '#5c3818', 13, ty + 2, 1, 5);
      px(ctx, '#8c5828', 12, ty + 2, 2, 1);
    }

    // ---- LEGS & SHOES ----
    const ly = 12;
    px(ctx, O, 4, ly, 8, 1);
    // Left leg
    px(ctx, st.pants, 5, ly + leftLegLift, 2, 2);
    px(ctx, st.shoe, 5, ly + 2 + leftLegLift, 2, 1);
    px(ctx, O, 4, ly + 1 + leftLegLift, 1, 2);
    px(ctx, O, 7, ly + 1 + leftLegLift, 1, 2);
    // Right leg
    px(ctx, st.pants, 9, ly + rightLegLift, 2, 2);
    px(ctx, st.shoe, 9, ly + 2 + rightLegLift, 2, 1);
    px(ctx, O, 8, ly + 1 + rightLegLift, 1, 2);
    px(ctx, O, 11, ly + 1 + rightLegLift, 1, 2);
    // Bottom shoe outline
    px(ctx, O, 5, Math.min(15, ly + 3 + leftLegLift), 2, 1);
    px(ctx, O, 9, Math.min(15, ly + 3 + rightLegLift), 2, 1);

    return c;
  }

  const canvasCache = new Map();
  const urlCache = new Map();

  function getPokemonCanvas(speciesId, scale) {
    const key = `pk_${speciesId}_${scale || 2}`;
    if (!canvasCache.has(key)) {
      const art = POKEMON_ART[speciesId] || POKEMON_ART.pidgey;
      canvasCache.set(key, renderGrid(art, scale || 2));
    }
    return canvasCache.get(key);
  }

  function getPokemonDataUrl(speciesId) {
    const key = `pk_url_${speciesId}`;
    if (!urlCache.has(key)) {
      urlCache.set(key, getPokemonCanvas(speciesId, 3).toDataURL());
    }
    return urlCache.get(key);
  }

  function getCharacterCanvas(role, dir, stepFrame) {
    const key = `ch_${role}_${dir || 'down'}_${stepFrame || 0}`;
    if (!canvasCache.has(key)) {
      canvasCache.set(key, renderCharacter(role, dir || 'down', stepFrame || 0));
    }
    return canvasCache.get(key);
  }

  function getCharacterDataUrl(role) {
    const key = `ch_url_${role}`;
    if (!urlCache.has(key)) {
      const base = getCharacterCanvas(role, 'down', 0);
      const scaled = makeCanvas(48, 48);
      const ctx = scaled.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(base, 0, 0, 48, 48);
      urlCache.set(key, scaled.toDataURL());
    }
    return urlCache.get(key);
  }

  PokeRedondela.Sprites = Object.freeze({
    getPokemonCanvas,
    getPokemonDataUrl,
    getCharacterCanvas,
    getCharacterDataUrl,
  });
})(window);
