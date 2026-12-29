(function (global) {
  'use strict';

  const PokeRedondela = global.PokeRedondela || (global.PokeRedondela = {});
  const T = PokeRedondela.Tokens.colors;

  /**
   * Procedural GBA-style Pixel Sprite Factory (original art).
   * Renders 32x32 pixel grids onto offscreen canvases and caches data URLs.
   */
  const POKEMON_ART = {
    bulbasaur: {
      palette: { g: '#48c068', l: '#78e088', d: '#247840', b: '#68d0a8', c: '#40a080', s: '#1c5830', r: '#e83838', w: '#ffffff', k: '#14201c' },
      grid: [
        '..........kkkkkkkkkkkk..........',
        '..........kkkkkkkkkkkk..........',
        '........kkddllllllllggkk........',
        '........kkddllllllllggkk........',
        '......kkddllggggggggggggkk......',
        '......kkddllggggggddggggkk......',
        '....kkddddggdlldggggggggggkk....',
        '....kkddddggddddggggggdgggkk....',
        '....kkddddddggggggggggggddkk....',
        '....kkddddddggggggggggggddkk....',
        '..kkkkbbbbbbbbbbbbbbbbbbbbkkkk..',
        '..kkkkbbbbbbbbbbbbbbbbbbbbkkkk..',
        'kkbbbbbbkkbbbbbbbbbbkkbbbbssbbkk',
        'kkbbbbbbkkbbbbbbbbbbkkbbbbssbbkk',
        'kkbbbbrrwwwwbbbbbbbbrrwwwwbbbbkk',
        'kkbbbbrrwkkwbbbbbbbbrrwkkwbbbbkk',
        'kkbbbbbbbbbbbbbbbbbbbbbbbbbbcckk',
        'kkbbbbbbbbbbbbbbbbbbbbbbbbbbcckk',
        '..kkbbbbbbbbkkbbkkkkbbbbbbcckk..',
        '..kkbbbbbbbbkkbbkkkkbbbbbbcckk..',
        '..kkbbbbccssbbbbbbbbssccbbbbkk..',
        '..kkbbbbccssbbbbbbbbssccbbbbkk..',
        '....kkbbbbbbbbbbbbbbbbbbbbkk....',
        '....kkbbbbbbbbbbbbbbbbbbbbkk....',
        '....kkbbbbkk..kkkk..kkbbbbkk....',
        '....kkbbbbkk..kkkk..kkbbbbkk....',
        '....kkwwwwkk........kkwwwwkk....',
        '....kkwkwwkk........kkwkwwkk....',
        '......kkkk............kkkk......',
        '......kkkk............kkkk......',
        '................................',
        '................................',
      ],
    },
    ivysaur: {
      palette: { g: '#38a858', l: '#68d878', d: '#1c6030', b: '#58c098', c: '#309070', p: '#f06090', q: '#ffa0c0', y: '#ffe048', r: '#e83838', w: '#ffffff', k: '#14201c' },
      grid: [
        '............kkkkkkkk............',
        '............kkkkkkkk............',
        '..........kkqqppqqppkk..........',
        '..........kkqqppqqppkk..........',
        '........kkggppyyppppggkk........',
        '........kkggppyyppppggkk........',
        '....kkkkddggllggggggggddkkkk....',
        '....kkkkddggllggggggggddkkkk....',
        '..kkddddggggggggggggggggddddkk..',
        '..kkddddggggggggggggggggddddkk..',
        '..kkkkbbbbbbbbbbbbbbbbbbbbkkkk..',
        '..kkkkbbbbbbbbbbbbbbbbbbbbkkkk..',
        'kkbbbbbbkkbbbbbbbbbbkkbbbbssbbkk',
        'kkbbbbbbkkbbbbbbbbbbkkbbbbssbbkk',
        'kkbbbbrrwwbbbbbbbbbbrrwwbbbbbbkk',
        'kkbbbbrrwwbbbbbbbbbbrrwwbbbbbbkk',
        'kkbbbbbbbbbbbbbbbbbbbbbbbbbbcckk',
        'kkbbbbbbbbbbbbbbbbbbbbbbbbbbcckk',
        '..kkbbbbbbkkkkkkkkkkbbbbbbcckk..',
        '..kkbbbbbbkkkkkkkkkkbbbbbbcckk..',
        '..kkbbbbccssbbbbbbbbssccbbbbkk..',
        '..kkbbbbccssbbbbbbbbssccbbbbkk..',
        '....kkbbbbbbbbbbbbbbbbbbbbkk....',
        '....kkbbbbbbbbbbbbbbbbbbbbkk....',
        '....kkbbbbkk..kkkk..kkbbbbkk....',
        '....kkbbbbkk..kkkk..kkbbbbkk....',
        '....kkwwwwkk........kkwwwwkk....',
        '....kkwwwwkk........kkwwwwkk....',
        '......kkkk............kkkk......',
        '......kkkk............kkkk......',
        '................................',
        '................................',
      ],
    },
    charmander: {
      palette: { o: '#f87828', l: '#ffa850', d: '#b84010', c: '#ffe898', s: '#e8c060', y: '#fff048', r: '#f03020', w: '#ffffff', k: '#181c24' },
      grid: [
        '..........kkkkkkkkkk............',
        '..........kkkkkkkkkk............',
        '........kkllooooooookk..........',
        '........kkllooooooookk..........',
        '......kkoollloooooooooookk......',
        '......kkoollloooooooooookk......',
        '......kkooookkooooookkookk......',
        '......kkooookkooookokkookk......',
        '......kkoooowwoooowwooookk......',
        '......kkoooowkooookwooookk......',
        '......kkooooooooooooooddkk......',
        '......kkoooooookkoooooddkk......',
        '........kkooooccccooookk..kyyk..',
        '........kkooooccccooookk..kyyk..',
        '......kkooooccccccooookkkkyyrrkk',
        '......kkooooccccccooookkkkyyrrkk',
        '......kkdoooccccssookkkkyyrryykk',
        '......kkdoooccccssookkkkyyrryykk',
        '......kkddoooocccsooookkkkrrkk..',
        '......kkddoooocccsooookkkkrrkk..',
        '........kkooooooooooookkooookk..',
        '........kkooooooooooookkooookk..',
        '........kkooooddkkkkooooookk....',
        '........kkooooddkkkkooooookk....',
        '........kkooookk..kkooooddkk....',
        '........kkooookk..kkooooddkk....',
        '........kkwwwwkk....kkwwwwkk....',
        '........kkwkwwkk....kkwkwwkk....',
        '..........kkkk........kkkk......',
        '..........kkkk........kkkk......',
        '................................',
        '................................',
      ],
    },
    charmeleon: {
      palette: { o: '#e83828', l: '#ff6848', d: '#981814', c: '#ffe898', s: '#e0b858', y: '#fff048', r: '#ff7018', w: '#ffffff', k: '#181c24' },
      grid: [
        '..........kkkkkkkkkk............',
        '..........kkkkkkkkkk............',
        '........kkllooooooooddkk........',
        '........kkllooooooooddkk........',
        '......kkoollooooooooooddkk......',
        '......kkoollooooooooooddkk......',
        '......kkooookkooooookkookk......',
        '......kkooookkooooookkookk......',
        '......kkoooowwoooowwooookk......',
        '......kkoooowwoooowwooookk......',
        '......kkooooooooooooooddkk......',
        '......kkooooooooooooooddkk......',
        '........kkooooccccooookk..kkyy..',
        '........kkooooccccooookk..kkyy..',
        '......kkooooccccccooookkkkyyrrkk',
        '......kkooooccccccooookkkkyyrrkk',
        '......kkooooccccssookkkkrrrryykk',
        '......kkooooccccssookkkkrrrryykk',
        '......kkddooooccccooookkkkookk..',
        '......kkddooooccccooookkkkookk..',
        '......kkkkooooooooooookkooookk..',
        '......kkkkooooooooooookkooookk..',
        '........kkooooddkkkkooooookk....',
        '........kkooooddkkkkooooookk....',
        '........kkooookk..kkooooddkk....',
        '........kkooookk..kkooooddkk....',
        '........kkwwwwkk....kkwwwwkk....',
        '........kkwwwwkk....kkwwwwkk....',
        '..........kkkk........kkkk......',
        '..........kkkk........kkkk......',
        '................................',
        '................................',
      ],
    },
    squirtle: {
      palette: { b: '#50b0f8', l: '#88d4ff', d: '#2070c0', s: '#c07030', t: '#8c4818', c: '#ffe8a0', w: '#ffffff', k: '#141c28' },
      grid: [
        '..........kkkkkkkkkk............',
        '..........kkkkkkkkkk............',
        '........kkllbbbbbbbbkk..........',
        '........kkllbbbbbbbbkk..........',
        '......kkbllbbbbbbbbbbbbbkk......',
        '......kkblbbbbbbbbbbbbbbkk......',
        '......kkbbbbkkbbbbkkbbbbkk......',
        '......kkbbbbkkbbbbkkbbbbkk......',
        '......kkbbbbwwbbbbwwbbbbkk......',
        '......kkbbbbwkbbbbkwbbbbkk......',
        '......kkbbbbbbbbbbbbbbddkk......',
        '......kkbbbbbbbkkbbbbbddkk......',
        '........kkbbccccccccsskk..kkkk..',
        '........kkbbccccccccsskk..kkkk..',
        '......kkbbccccccccssttkkllbbbbkk',
        '......kkbbccccccccssttkkllbdbbkk',
        '......kkbbccccccccssttkkbbddbbkk',
        '......kkbbccccccccssttkkbbddbbkk',
        '........kkccccccccssttkkbbddkk..',
        '........kkccccccccssttkkbbddkk..',
        '........kkbbccccssssbbbbkkkk....',
        '........kkbbccccccssbbbbkkkk....',
        '........kkbbbbkk..kkbbbbkk......',
        '........kkbbbbkk..kkbbbbkk......',
        '........kkbbddkk..kkbbddkk......',
        '........kkbbddkk..kkbbddkk......',
        '........kkwwwwkk..kkwwwwkk......',
        '........kkwkwwkk..kkwkwwkk......',
        '..........kkkk......kkkk........',
        '..........kkkk......kkkk........',
        '................................',
        '................................',
      ],
    },
    wartortle: {
      palette: { b: '#3890e8', l: '#78c0ff', d: '#1858a8', s: '#a05828', t: '#6c3814', c: '#ffe8a0', w: '#f0faff', k: '#141c28' },
      grid: [
        '....kkkk..kkkkkkkkkk..kkkk......',
        '....kkkk..kkkkkkkkkk..kkkk......',
        '..kkwwwwkkllbbbbbbbbkkwwwwkk....',
        '..kkwwwwkkllbbbbbbbbkkwwwwkk....',
        '....kkkkbbbbbbbbbbbbbbbbkkkk....',
        '....kkkkbbbbbbbbbbbbbbbbkkkk....',
        '......kkbbbbkkbbbbkkbbbbkk......',
        '......kkbbbbkkbbbbkkbbbbkk......',
        '......kkbbbbwwbbbbwwbbbbkk......',
        '......kkbbbbwwbbbbwwbbbbkk......',
        '......kkbbbbbbbbbbbbbbddkkkkkk..',
        '......kkbbbbbbbbbbbbbbddkkkkkk..',
        '........kkbbccccccccsskkwwwwwwkk',
        '........kkbbccccccccsskkwwwwwwkk',
        '......kkbbccccccccssttkkbbwwwwkk',
        '......kkbbccccccccssttkkbbwwwwkk',
        '......kkbbccccccccssttkkwwbbddkk',
        '......kkbbccccccccssttkkwwbbddkk',
        '........kkccccccccssttkkbbkkkk..',
        '........kkccccccccssttkkbbkkkk..',
        '........kkbbccccccssbbbbkk......',
        '........kkbbccccccssbbbbkk......',
        '........kkbbbbkk..kkbbbbkk......',
        '........kkbbbbkk..kkbbbbkk......',
        '........kkbbddkk..kkbbddkk......',
        '........kkbbddkk..kkbbddkk......',
        '........kkwwwwkk..kkwwwwkk......',
        '........kkwwwwkk..kkwwwwkk......',
        '..........kkkk......kkkk........',
        '..........kkkk......kkkk........',
        '................................',
        '................................',
      ],
    },
    pidgey: {
      palette: { m: '#c08848', l: '#e0b070', d: '#784c20', c: '#fff0c8', p: '#f09058', w: '#ffffff', k: '#181c24' },
      grid: [
        '............kkkkkk..............',
        '............kkkkkk..............',
        '..........kkllmmmmkk............',
        '..........kkllmmmmkk............',
        '........kkmmmmclccmmkk..........',
        '........kkmmmmclccmmkk..........',
        '......kkmmmmcckkccccmmkk........',
        '......kkmmmmcckkccccmmkk........',
        '....kkpwppppccccccccmmkk........',
        '....kkppppppccccccccmmkk........',
        '......kkkkccccccccccmmmmkkkk....',
        '......kkkkccccccccccmmmmkkkk....',
        '....kkmmmmccccccccccmmllmmmmkk..',
        '....kkmmmmccccccccccmmllmmmmkk..',
        '..kkmmmmmmccccmcccmmmmmmddmmkk..',
        '..kkmmmmmmccccmcccmmmmmmddmmkk..',
        '..kkmmmmmmmmccmcccmmmmmmdkddkk..',
        '..kkmmmmmmmmccmcccmmmmmmddddkk..',
        '....kkddmmmmccccmmmmmmdddkkk....',
        '....kkddmmmmccccmmmmmmddddkk....',
        '......kkkkmmmmmmmmmmmmkkkk......',
        '......kkkkmmmmmmmmmmmmkkkk......',
        '..........kkpp....ppkk..........',
        '..........kkpp....ppkk..........',
        '........kkpppp....ppppkk........',
        '........kkpkpp....ppkpkk........',
        '..........kkkk....kkkk..........',
        '..........kkkk....kkkk..........',
        '................................',
        '................................',
        '................................',
        '................................',
      ],
    },
    pidgeotto: {
      palette: { m: '#b87838', l: '#dca058', d: '#704018', c: '#fff0c8', r: '#f04030', p: '#f09858', k: '#181c24' },
      grid: [
        '......kkkkkkkkkk................',
        '......kkkkkkkkkk................',
        '....kkrrrrrrrrrrmmkk............',
        '....kkrrrrrrrrrrmmkk............',
        '......kkrrmmmmccccmmkk..........',
        '......kkrrmmmmccccmmkk..........',
        '......kkmmmmcckkccccmmkk........',
        '......kkmmmmcckkccccmmkk........',
        '....kkppppppccccccccmmkk........',
        '....kkppppppccccccccmmkk........',
        '......kkkkccccccccccmmmmkkkk....',
        '......kkkkccccccccccmmmmkkkk....',
        '..kkmmmmmmccccccccccmmllmmmmkk..',
        '..kkmmmmmmccccccccccmmllmmmmkk..',
        'kkmmmmmmmmccccccccmmmmmmddmmkk..',
        'kkmmmmmmmmccccccccmmmmmmddmmkk..',
        '..kkddmmmmmmccccccmmmmmmddddkk..',
        '..kkddmmmmmmccccccmmmmmmddddkk..',
        '....kkddmmmmccccmmmmmmddddkk....',
        '....kkddmmmmccccmmmmmmddddkk....',
        '......kkkkmmmmmmmmmmmmkkkk......',
        '......kkkkmmmmmmmmmmmmkkkk......',
        '..........kkpp....ppkk..........',
        '..........kkpp....ppkk..........',
        '........kkpppp....ppppkk........',
        '........kkpppp....ppppkk........',
        '..........kkkk....kkkk..........',
        '..........kkkk....kkkk..........',
        '................................',
        '................................',
        '................................',
        '................................',
      ],
    },
    rattata: {
      palette: { p: '#a868d0', l: '#d098f0', d: '#683488', c: '#f8f0d8', r: '#f04858', w: '#ffffff', k: '#181c24' },
      grid: [
        '....kkkkkk......kkkkkk..........',
        '....kkkkkk......kkkkkk..........',
        '..kkccrrcckk..kkccrrcckk........',
        '..kkccrrcckk..kkccrrcckk........',
        '....kkkkllppppppppkkkk..........',
        '....kkkkllppppppppkkkk..........',
        '....kkppppkkppppkkppppkk........',
        '....kkppppkkppppkkppppkk........',
        '....kkppppwrppppwrppppkk..kkkk..',
        '....kkpppprkpppprkppppkk..kkkk..',
        '......kkppppwwwwppppkk..kkpdppkk',
        '......kkppppwkkwppppkk..kkpdppkk',
        '...wkkppppccccccccppppkkw.ppkk..',
        '....kkppppccccccccppppkk..ppkk..',
        '..kkppppppccccccccppppppkk......',
        '..kkppppppccccccccppppppkk......',
        '..kkddppppppccccppppddkk........',
        '..kkddppppppccccppppddkk........',
        '....kkkkppppppppppppkkkk........',
        '....kkkkppppppppppppkkkk........',
        '......kkppkk....kkppkk..........',
        '......kkppkk....kkppkk..........',
        '......kkcckk....kkcckk..........',
        '......kkkckk....kkkckk..........',
        '........kkkk......kkkk..........',
        '........kkkk......kkkk..........',
        '................................',
        '................................',
        '................................',
        '................................',
        '................................',
        '................................',
      ],
    },
    caterpie: {
      palette: { g: '#58d048', l: '#98f078', d: '#288020', y: '#ffe868', r: '#f03838', w: '#ffffff', k: '#142014' },
      grid: [
        '......krrk....krrk..............',
        '......krrk....krrk..............',
        '......kkrrkkkkrrkk..............',
        '......kkrrkkkkrrkk..............',
        '......kkggggggggggkk............',
        '......kkggggggggggkk............',
        '....kkggggkkggggkkggkk..........',
        '....kkggggkkggggkkggkk..........',
        '....kkggggwwggggggggkk..........',
        '....kkggggwkggggggggkk..........',
        '....kkggggllggggggggkk..........',
        '....kkggggllgggkkgggkk..........',
        '......kkggyyyyyyggkk............',
        '......kkggyyyyyyggkk............',
        '......kkggggggggggggkk..........',
        '......kkggggggggggggkk..........',
        '........kkggyyyyyyggggkk........',
        '........kkggyyyyyyggggkk........',
        '........kkggggllggggggggkk......',
        '........kkggggllllggggggkk......',
        '..........kkggyyyyyyggggkk......',
        '..........kkggyyyyyyggggkk......',
        '............kkggggggggggyykk....',
        '............kkggggggggggyykk....',
        '..............kkddddddddkk......',
        '..............kkddddddddkk......',
        '................kkkkkkkk........',
        '................kkkkkkkk........',
        '................................',
        '................................',
        '................................',
        '................................',
      ],
    },
    oddish: {
      palette: { g: '#48c848', l: '#88f078', d: '#207820', b: '#4068c0', m: '#6890e8', s: '#203878', r: '#f03838', k: '#141c28' },
      grid: [
        '....kkkkkk......kkkkkk..........',
        '....kkkkkk......kkkkkk..........',
        '..kkggllggkk..kkggllggkk........',
        '..kkggllggkk..kkggllggkk........',
        '..kkddgggggglggggglgddkk........',
        '..kkddgggggglggggglgddkk........',
        '....kkddddggggggggddkkkk........',
        '....kkddddggggggggddkkkk........',
        '........kkddddddddkk............',
        '........kkddddddddkk............',
        '......kkbbmmbbbbmmbbkk..........',
        '......kkbbmmbbbbmmbbkk..........',
        '....kkbmbbbbbbbbbbbbbbkk........',
        '....kkbmbbbbbbbbbbbbbbkk........',
        '....kkbbbbrmbbbbmrbbbbkk........',
        '....kkbbbbkrbbbbrkbbbbkk........',
        '....kkbbbbbbbkkbbbbbbbkk........',
        '....kkbbbbbbbbbbbbbbbbkk........',
        '....kkbbbbbbbbbbbbssbbkk........',
        '....kkbbbbbbbbbbbbssbbkk........',
        '......kkbbbbssssbbbbkk..........',
        '......kkbbbbssssbbbbkk..........',
        '......kksssskkkksssskk..........',
        '......kksssskkkksssskk..........',
        '....kkssss........sssskk........',
        '....kksbss........ssbskk........',
        '......kkkk........kkkk..........',
        '......kkkk........kkkk..........',
        '................................',
        '................................',
        '................................',
        '................................',
      ],
    },
    pikachu: {
      palette: { y: '#ffe028', l: '#fff478', d: '#c89010', r: '#f03828', b: '#8c5018', k: '#181c24', w: '#ffffff' },
      grid: [
        '....kkkk............kkkk........',
        '....kkkk............kkkk........',
        '..kkkkyykk........kkyykkkk......',
        '..kkkkyykk........kkyykkkk......',
        '....kkyyyykk....kkyyyykk........',
        '....kkyyyykk....kkyyyykk........',
        '....kkyyyyllllllyyyyyykk........',
        '....kkyyyyllllllyyyyyykk........',
        '....kkyyyykkyyyykkyyyykk..kkkk..',
        '....kkykkkkkyyyykkkkkykk..kkkk..',
        '....kkykwkkyyyyyykwkkykkkkyyyykk',
        '....kkykkkkyyyyyykkkkykkkkyyyykk',
        '....kkykkkkyyyyyykkkkykk..yykk..',
        '....kkrryyyyyyyyyyyyrrkk..yykk..',
        '......kkrryyykkyyyrrkk..yykk....',
        '......kkyyyyyyyyyyyykk..yykk....',
        '....kkyyyyyyyyyyyyyyyykkyydk....',
        '....kkyyyyyyyyyyyyyyyykkyydk....',
        '....kkyyyyyyyyyyyyyybbyykk......',
        '....kkyyyyyyyyyyyyyybbyykk......',
        '....kkddyyyyllyyyyyybbkk........',
        '....kkddyyyyllyyyyyybbkk........',
        '......kkyyyyyyyyyyyykk..........',
        '......kkyyyyyyyyyyyykk..........',
        '......kkyyyykkkkyyyykk..........',
        '......kkyyyykkkkyyyykk..........',
        '......kkddddkk..kkddddkk........',
        '......kkdkddkk..kkdkddkk........',
        '........kkkk......kkkk..........',
        '........kkkk......kkkk..........',
        '................................',
        '................................',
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
   * Draws a 1px crisp pixel helper on a 32x32 canvas.
   */
  function px(ctx, color, x, y, w, h) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w || 1, h || 1);
  }

  /**
   * Roscón the dog — original 32x32 procedural pixel art.
   * Mestizo, tan coat, floppy ears, tongue out. 4 directions, walk frames.
   */
  function renderDog(dir, stepFrame) {
    const c = makeCanvas(32, 32);
    const ctx = c.getContext('2d');
    const O = T.outline;
    const coat = '#c89048', coatLight = '#e8c088', coatDark = '#8c5c28';
    const cream = '#f8e8c8', noseC = '#28180c', tongue = '#f87890';
    function R(x, y, w, h, col) { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); }
    const wag = stepFrame === 1 ? -2 : stepFrame === 2 ? 2 : 0;
    const liftL = stepFrame === 1 ? -2 : 0;
    const liftR = stepFrame === 2 ? -2 : 0;

    // Ground shadow
    R(6, 29, 20, 2, T.shadow);
    R(8, 28, 16, 1, T.shadow);

    if (dir === 'down') {
      // Tail (wagging)
      R(24, 10 + wag, 2, 6, coatDark);
      R(24, 8 + wag, 3, 3, coat);
      R(25, 7 + wag, 2, 2, cream);
      // Body
      R(7, 17, 18, 8, O);
      R(8, 18, 16, 6, coat);
      R(8, 18, 6, 2, coatLight);
      R(11, 21, 10, 3, cream);
      // Head
      R(9, 7, 14, 10, O);
      R(10, 8, 12, 8, coat);
      R(10, 8, 5, 2, coatLight);
      // Floppy ears
      R(8, 9, 3, 8, coatDark);
      R(8, 9, 2, 2, coat);
      R(21, 9, 3, 8, coatDark);
      R(22, 9, 2, 2, coat);
      // Snout
      R(11, 13, 10, 5, cream);
      R(11, 13, 10, 1, coatLight);
      // Nose
      R(13, 13, 6, 3, noseC);
      R(14, 13, 2, 1, '#584038');
      // Eyes
      R(11, 10, 3, 3, '#101018');
      R(11, 10, 1, 1, '#ffffff');
      R(18, 10, 3, 3, '#101018');
      R(18, 10, 1, 1, '#ffffff');
      // Mouth + tongue
      R(13, 17, 6, 1, noseC);
      R(14, 18, 4, 2, tongue);
      R(14, 18, 4, 1, '#f8a0b0');
      // Legs (front pair lifted alternately)
      R(9, 24 + liftL, 3, 5, coat);
      R(9, 28 + liftL, 3, 2, coatDark);
      R(20, 24 + liftR, 3, 5, coat);
      R(20, 28 + liftR, 3, 2, coatDark);
      R(13, 24, 3, 5, coatDark);
      R(13, 28, 3, 2, '#5c3a18');
      R(16, 24, 3, 5, coatDark);
      R(16, 28, 3, 2, '#5c3a18');
    } else if (dir === 'up') {
      // Tail (center, wagging)
      R(14, 6 + wag, 3, 6, coat);
      R(14, 5 + wag, 3, 2, cream);
      // Back of head
      R(9, 8, 14, 9, O);
      R(10, 9, 12, 7, coat);
      R(10, 9, 5, 2, coatLight);
      R(8, 10, 3, 7, coatDark);
      R(21, 10, 3, 7, coatDark);
      // Back + stripe
      R(7, 17, 18, 8, O);
      R(8, 18, 16, 6, coat);
      R(8, 18, 16, 1, coatLight);
      R(12, 18, 8, 2, coatDark);
      // Legs
      R(9, 24, 3, 5, coat);
      R(9, 28, 3, 2, coatDark);
      R(20, 24, 3, 5, coat);
      R(20, 28, 3, 2, coatDark);
      R(13, 24, 3, 5, coatDark);
      R(16, 24, 3, 5, coatDark);
    } else {
      // Side profile
      const fwd = dir === 'left' ? -1 : 1;
      const hx = dir === 'left' ? 3 : 15;
      const tx = dir === 'left' ? 26 : 3;
      // Tail (back end, wagging)
      R(tx, 8 + wag, 2, 6, coatDark);
      R(tx + (fwd > 0 ? -1 : 1), 6 + wag, 3, 3, coat);
      R(tx + (fwd > 0 ? -1 : 1), 6 + wag, 2, 1, cream);
      // Body
      R(5, 16, 22, 8, O);
      R(6, 17, 20, 6, coat);
      R(6, 17, 8, 2, coatLight);
      R(10, 20, 12, 3, cream);
      // Head
      R(hx, 8, 12, 10, O);
      R(hx + 1, 9, 10, 8, coat);
      R(hx + 1, 9, 4, 2, coatLight);
      // Floppy ear (back of head)
      const ex = dir === 'left' ? hx + 9 : hx;
      R(ex, 9, 3, 8, coatDark);
      R(ex, 9, 2, 2, coat);
      // Snout (front)
      const sx = dir === 'left' ? hx - 2 : hx + 10;
      R(sx, 13, 4, 4, cream);
      R(sx + (fwd > 0 ? 3 : 0), 13, 1, 3, noseC);
      // Eye
      const exx = dir === 'left' ? hx + 4 : hx + 7;
      R(exx, 10, 3, 3, '#101018');
      R(exx, 10, 1, 1, '#ffffff');
      // Legs
      R(7, 23 + liftL, 3, 6, coat);
      R(7, 27 + liftL, 3, 2, coatDark);
      R(12, 23 + liftR, 3, 6, coatDark);
      R(12, 27 + liftR, 3, 2, '#5c3a18');
      R(18, 23 + liftL, 3, 6, coat);
      R(18, 27 + liftL, 3, 2, coatDark);
      R(23, 23 + liftR, 3, 6, coatDark);
      R(23, 27 + liftR, 3, 2, '#5c3a18');
    }
    return c;
  }

  /**
   * Original GBA FireRed/LeafGreen-inspired 32x32 character renderer.
   * High-detail procedural pixel art: outlined cap/hair, shaded face with
   * eyes (iris/pupil/glint), eyebrows, nose and mouth, jacket with collar,
   * placket, pockets and belt, arms with hands, legs and shoes.
   * 4 directions (down, up, left, right) and 3 walk frames (0 idle,
   * 1 left step, 2 right step). Rendered at 32x32 and downsampled to
   * 16x16 on the map for a clean, detailed look.
   */
  function renderCharacter(role, dir, stepFrame) {
    if (role === 'roscon') return renderDog(dir, stepFrame);
    const c = makeCanvas(32, 32);
    const ctx = c.getContext('2d');
    const O = T.outline;

    function R(x, y, w, h, col) {
      ctx.fillStyle = col;
      ctx.fillRect(x, y, w, h);
    }

    const palette = {
      kino: {
        hat: T.trainerBlue, hatLight: T.trainerBlueLight, hatDark: T.trainerBlueDark,
        visor: '#142a58', badge: '#ffffff',
        hair: '#2a1c14', hairLight: '#4e3628', eye: '#1c2c48',
        coat: T.trainerBlue, coatLight: T.trainerBlueLight, coatDark: T.trainerBlueDark,
        shirt: '#ffffff', belt: '#242c38', pants: '#283858', shoe: '#e83830', sole: '#ffffff',
        pack: '#f0b828', packDark: '#8c5810', longHair: false, cap: true,
      },
      clau: {
        hat: T.trainerPurple, hatLight: T.trainerPurpleLight, hatDark: T.trainerPurpleDark,
        visor: '#401468', badge: '#ffe868',
        hair: '#5a2e1e', hairLight: '#8a4c32', eye: '#3c1c48',
        coat: T.trainerPurple, coatLight: T.trainerPurpleLight, coatDark: T.trainerPurpleDark,
        shirt: '#fff4ff', belt: '#f0b8ff', pants: '#34244c', shoe: '#a848e8', sole: '#ffffff',
        pack: '#f0b828', packDark: '#8c5810', longHair: true, cap: true,
      },
      professor: {
        hat: '#d8e0e8', hatLight: '#f4f8fc', hatDark: '#98a4b4',
        visor: '#788898', badge: '#3890d8',
        hair: '#b8c4d0', hairLight: '#e8eef4', eye: '#283848',
        coat: '#f8fafc', coatLight: '#ffffff', coatDark: '#b8c4d0',
        shirt: '#2878a8', belt: '#283848', pants: '#485868', shoe: '#40342c', sole: '#201814',
        pack: '#f0b828', packDark: '#8c5810', longHair: false, cap: false,
      },
      rival: {
        hat: T.rivalRed, hatLight: T.rivalLight, hatDark: T.rivalDark,
        visor: '#301014', badge: '#ffe030',
        hair: '#341c14', hairLight: '#603424', eye: '#481818',
        coat: T.rivalRed, coatLight: T.rivalLight, coatDark: T.rivalDark,
        shirt: '#1c2028', belt: '#d8a820', pants: '#242a38', shoe: '#d83028', sole: '#ffffff',
        pack: '#2c3440', packDark: '#14181e', longHair: false, cap: false,
      },
      elder: {
        hat: '#485460', hatLight: '#6c7c8c', hatDark: '#2c343c',
        visor: '#283038', badge: '#a0a8b0',
        hair: '#e8eef4', hairLight: '#ffffff', eye: '#383838',
        coat: '#8c7050', coatLight: '#b4946c', coatDark: '#584430',
        shirt: '#f0e8d0', belt: '#443220', pants: '#443c34', shoe: '#38281c', sole: '#1c140e',
        pack: '#f0b828', packDark: '#8c5810', longHair: false, cap: false,
      },
      nurse: {
        hat: '#ff98b8', hatLight: '#ffc8d8', hatDark: '#d84878',
        visor: '#f07098', badge: '#e82848',
        hair: '#f86898', hairLight: '#ffa0c0', eye: '#782848',
        coat: '#ffffff', coatLight: '#ffffff', coatDark: '#f4a8c0',
        shirt: '#f890b0', belt: '#f06088', pants: '#f8a0bc', shoe: '#e85080', sole: '#ffffff',
        pack: '#f0b828', packDark: '#8c5810', longHair: true, cap: false,
      },
    };

    const st = palette[role] || palette.kino;
    const isMoving = stepFrame === 1 || stepFrame === 2;
    const bob = isMoving ? -1 : 0;
    const liftL = stepFrame === 1 ? -2 : 0;
    const liftR = stepFrame === 2 ? -2 : 0;

    // Ground shadow
    R(5, 30, 22, 2, T.shadow);
    R(7, 29, 18, 1, T.shadow);

    // ---------- HEAD ----------
    const hy = bob;
    if (dir === 'up') {
      // Back of head: hair fills the face area
      R(6, 0 + hy, 20, 1, O);
      if (st.cap) {
        R(7, 1 + hy, 18, 5, O);
        R(8, 2 + hy, 16, 3, st.hat);
        R(8, 2 + hy, 7, 1, st.hatLight);
        R(7, 6 + hy, 18, 1, st.hatDark);
      } else if (role === 'elder') {
        R(7, 1 + hy, 18, 3, O);
        R(8, 2 + hy, 16, 2, st.hat);
        R(9, 2 + hy, 6, 1, st.hatLight);
      } else if (role === 'professor') {
        R(7, 1 + hy, 18, 4, O);
        R(8, 2 + hy, 16, 3, st.hair);
        R(9, 2 + hy, 5, 1, st.hairLight);
        R(16, 2 + hy, 4, 1, st.hairLight);
      } else if (role === 'rival') {
        R(7, 1 + hy, 18, 4, O);
        R(8, 2 + hy, 16, 3, st.hair);
        R(9, 2 + hy, 6, 1, st.hairLight);
        R(8, 5 + hy, 16, 1, st.hatDark);
      } else {
        // nurse cap from behind
        R(8, 0 + hy, 16, 4, O);
        R(9, 1 + hy, 14, 3, '#ffffff');
        R(9, 1 + hy, 14, 1, st.hatLight);
      }
      // Hair mass (back of head)
      R(6, 6 + hy, 20, 10, O);
      R(7, 7 + hy, 18, 8, st.hair);
      R(8, 7 + hy, 7, 1, st.hairLight);
      R(12, 9 + hy, 2, 5, st.hairLight);
      R(18, 10 + hy, 2, 4, st.hairLight);
      R(15, 8 + hy, 1, 6, st.hair);
      if (st.longHair) {
        R(5, 8 + hy, 3, 10, st.hair);
        R(24, 8 + hy, 3, 10, st.hair);
        R(5, 9 + hy, 1, 6, st.hairLight);
        R(25, 9 + hy, 1, 6, st.hairLight);
      }
    } else {
      // Cap crown or hair top
      if (st.cap) {
        R(6, 1 + hy, 20, 6, O);
        R(7, 2 + hy, 18, 4, st.hat);
        R(8, 2 + hy, 7, 1, st.hatLight);
        // Front panel / badge (small cap logo)
        R(14, 3 + hy, 4, 2, st.badge);
        R(14, 3 + hy, 4, 1, '#ffffff');
        R(15, 4 + hy, 2, 1, st.hatDark);
        // Brim
        if (dir === 'down') {
          R(5, 6 + hy, 22, 2, O);
          R(6, 6 + hy, 20, 1, st.hat);
          R(6, 7 + hy, 20, 1, st.hatDark);
        } else if (dir === 'left') {
          R(3, 6 + hy, 12, 2, O);
          R(4, 6 + hy, 10, 1, st.hat);
          R(4, 7 + hy, 10, 1, st.hatDark);
          R(15, 6 + hy, 10, 1, st.hatDark);
        } else {
          R(17, 6 + hy, 12, 2, O);
          R(18, 6 + hy, 10, 1, st.hat);
          R(18, 7 + hy, 10, 1, st.hatDark);
          R(7, 6 + hy, 10, 1, st.hatDark);
        }
      } else if (role === 'elder') {
        // Galician boina
        R(6, 2 + hy, 20, 4, O);
        R(7, 3 + hy, 18, 2, st.hat);
        R(8, 3 + hy, 7, 1, st.hatLight);
        R(5, 5 + hy, 22, 1, st.hatDark);
        R(5, 6 + hy, 22, 1, O);
        R(8, 7 + hy, 16, 1, T.skin);
      } else if (role === 'professor') {
        // Spiky silver hair
        R(6, 1 + hy, 20, 5, O);
        R(7, 2 + hy, 18, 3, st.hair);
        R(8, 2 + hy, 6, 1, st.hairLight);
        R(15, 2 + hy, 5, 1, st.hairLight);
        R(7, 5 + hy, 3, 2, st.hair);
        R(22, 5 + hy, 3, 2, st.hair);
        R(6, 6 + hy, 20, 1, st.hair);
        R(8, 7 + hy, 16, 1, T.skin);
      } else if (role === 'rival') {
        // Spiky hair + red headband
        R(6, 1 + hy, 20, 5, O);
        R(7, 2 + hy, 18, 3, st.hair);
        R(8, 2 + hy, 6, 1, st.hairLight);
        R(16, 2 + hy, 5, 1, st.hairLight);
        R(7, 5 + hy, 3, 2, st.hair);
        R(22, 5 + hy, 3, 2, st.hair);
        R(6, 6 + hy, 20, 2, st.hat);
        R(6, 6 + hy, 20, 1, st.hatLight);
        R(14, 6 + hy, 4, 2, st.badge);
      } else {
        // Nurse: pink hair + white cap with red cross
        R(8, 0 + hy, 16, 5, O);
        R(9, 1 + hy, 14, 3, '#ffffff');
        R(9, 1 + hy, 14, 1, st.hatLight);
        R(14, 1 + hy, 4, 1, st.badge);
        R(15, 2 + hy, 2, 2, st.badge);
        R(14, 2 + hy, 4, 1, st.badge);
        R(6, 4 + hy, 20, 3, O);
        R(7, 5 + hy, 18, 2, st.hair);
        R(8, 7 + hy, 16, 1, T.skin);
      }

      if (dir === 'down') {
        // Face
        R(7, 8 + hy, 18, 8, O);
        R(8, 9 + hy, 16, 6, T.skin);
        R(8, 14 + hy, 16, 1, T.skinShadow);
        // Side hair tufts
        R(7, 9 + hy, 2, 4, st.hair);
        R(23, 9 + hy, 2, 4, st.hair);
        // Ears
        R(6, 10 + hy, 2, 3, T.skin);
        R(6, 10 + hy, 2, 1, O);
        R(24, 10 + hy, 2, 3, T.skin);
        R(24, 10 + hy, 2, 1, O);
        // Long hair drapes
        if (st.longHair) {
          R(5, 9 + hy, 2, 9, st.hair);
          R(25, 9 + hy, 2, 9, st.hair);
          R(5, 10 + hy, 1, 5, st.hairLight);
          R(25, 10 + hy, 1, 5, st.hairLight);
        }
        // Eyebrows
        R(11, 9 + hy, 3, 1, st.hair);
        R(18, 9 + hy, 3, 1, st.hair);
        // Eyes: lash + sclera + iris + pupil + glint
        R(11, 10 + hy, 3, 1, O);
        R(11, 11 + hy, 3, 2, '#ffffff');
        R(12, 11 + hy, 2, 2, st.eye);
        R(13, 12 + hy, 1, 1, '#101018');
        R(11, 11 + hy, 1, 1, '#ffffff');
        R(18, 10 + hy, 3, 1, O);
        R(18, 11 + hy, 3, 2, '#ffffff');
        R(18, 11 + hy, 2, 2, st.eye);
        R(18, 12 + hy, 1, 1, '#101018');
        R(20, 11 + hy, 1, 1, '#ffffff');
        // Nose + mouth
        R(15, 12 + hy, 2, 2, T.skinShadow);
        R(14, 14 + hy, 4, 1, '#803020');
        R(13, 13 + hy, 1, 1, '#803020');
        R(18, 13 + hy, 1, 1, '#803020');
        if (role === 'professor') {
          // Glasses over the eyes
          R(10, 10 + hy, 5, 1, '#485868');
          R(17, 10 + hy, 5, 1, '#485868');
          R(15, 11 + hy, 2, 1, '#485868');
          R(11, 11 + hy, 2, 1, '#70a8d8');
          R(19, 11 + hy, 2, 1, '#70a8d8');
        }
        if (role === 'elder') {
          // Big white mustache
          R(12, 13 + hy, 8, 2, '#ffffff');
          R(11, 13 + hy, 1, 1, '#cfd8e0');
          R(20, 13 + hy, 1, 1, '#cfd8e0');
          R(15, 15 + hy, 2, 1, '#803020');
        }
        if (role === 'rival') {
          // Smirk
          R(14, 14 + hy, 4, 1, '#803020');
          R(18, 13 + hy, 1, 1, '#803020');
        }
      } else {
        // Side profile (left / right)
        const fwd = dir === 'left' ? -1 : 1;
        const backX = dir === 'left' ? 19 : 6;
        // Face block
        R(7, 8 + hy, 18, 8, O);
        R(8, 9 + hy, 16, 6, T.skin);
        R(8, 14 + hy, 16, 1, T.skinShadow);
        // Nose protruding forward
        const nx = dir === 'left' ? 6 : 24;
        R(nx, 12 + hy, 2, 2, T.skin);
        R(nx, 12 + hy, 2, 1, O);
        R(nx, 14 + hy, 2, 1, T.skinShadow);
        // Hair mass at the back
        R(backX, 8 + hy, 7, 8, st.hair);
        R(backX + (fwd > 0 ? 0 : 4), 8 + hy, 3, 1, st.hairLight);
        if (st.longHair) {
          R(backX, 8 + hy, 7, 10, st.hair);
          R(backX + 1, 9 + hy, 2, 6, st.hairLight);
        }
        // Ear
        const earX = dir === 'left' ? 17 : 12;
        R(earX, 10 + hy, 2, 3, T.skin);
        R(earX, 10 + hy, 2, 1, O);
        // Eye (one, on the face side)
        const eyeX = dir === 'left' ? 10 : 19;
        R(eyeX, 10 + hy, 3, 1, O);
        R(eyeX, 11 + hy, 3, 2, '#ffffff');
        R(eyeX + 1, 11 + hy, 2, 2, st.eye);
        R(eyeX + 2, 12 + hy, 1, 1, '#101018');
        R(eyeX, 11 + hy, 1, 1, '#ffffff');
        R(eyeX, 9 + hy, 3, 1, st.hair);
        // Mouth
        const mx = dir === 'left' ? 8 : 21;
        R(mx, 14 + hy, 2, 1, '#803020');
        if (role === 'professor') {
          R(eyeX - 1, 10 + hy, 5, 1, '#485868');
          R(eyeX, 11 + hy, 2, 1, '#70a8d8');
        }
        if (role === 'elder') {
          R(11, 13 + hy, 8, 2, '#ffffff');
          R(10, 13 + hy, 1, 1, '#cfd8e0');
        }
      }
    }

    // ---------- NECK ----------
    if (dir === 'up') {
      // Back of neck / collar
      R(12, 16, 8, 2, st.hair);
      R(11, 16, 10, 1, st.coatDark);
    } else {
      R(13, 16, 6, 1, T.skinShadow);
      R(13, 17, 6, 1, T.skin);
    }

    // ---------- TORSO ----------
    const ty = 18 + bob;
    if (dir === 'up') {
      // Back: jacket + backpack
      R(6, ty, 20, 9, O);
      R(7, ty + 1, 18, 7, st.coat);
      R(7, ty + 1, 18, 1, st.coatLight);
      R(7, ty + 7, 18, 1, st.coatDark);
      if (role === 'kino' || role === 'clau' || role === 'rival') {
        R(9, ty + 1, 14, 7, st.pack);
        R(9, ty + 1, 14, 1, '#f8d878');
        R(9, ty + 7, 14, 1, st.packDark);
        R(12, ty + 4, 8, 3, st.packDark);
        R(13, ty + 5, 6, 1, '#f8d878');
        R(7, ty + 1, 2, 3, st.packDark);
        R(23, ty + 1, 2, 3, st.packDark);
      } else {
        R(11, ty + 3, 10, 2, st.coatDark);
      }
      // Arms
      R(4, ty, 3, 8, O);
      R(5, ty + 1, 2, 6, st.coat);
      R(5, ty + 7, 2, 1, T.skin);
      R(25, ty, 3, 8, O);
      R(25, ty + 1, 2, 6, st.coat);
      R(25, ty + 7, 2, 1, T.skin);
    } else {
      // Front / side torso
      R(6, ty, 20, 9, O);
      R(7, ty + 1, 18, 7, st.coat);
      R(7, ty + 1, 6, 1, st.coatLight);
      // Collar
      R(11, ty, 4, 2, st.coatDark);
      R(17, ty, 4, 2, st.coatDark);
      if (dir === 'down') {
        // Shirt / tie / apron centre
        R(14, ty + 1, 4, 6, st.shirt);
        if (role === 'professor') {
          R(15, ty + 1, 2, 4, '#d83830');
          R(14, ty + 5, 4, 1, st.shirt);
        }
        if (role === 'nurse') {
          R(13, ty + 1, 6, 1, st.coatDark);
        }
        // Pockets
        R(8, ty + 4, 5, 1, st.coatDark);
        R(19, ty + 4, 5, 1, st.coatDark);
        R(10, ty + 5, 1, 1, st.coatDark);
        R(20, ty + 5, 1, 1, st.coatDark);
      } else {
        // Side: strap + side seam
        const strapX = dir === 'left' ? 20 : 8;
        if (role === 'kino' || role === 'clau' || role === 'rival') {
          R(strapX, ty + 1, 2, 7, st.pack);
          R(strapX, ty + 1, 2, 1, '#f8d878');
        }
        R(7, ty + 6, 18, 1, st.coatDark);
      }
      // Belt + buckle
      R(7, ty + 7, 18, 1, st.belt);
      R(14, ty + 7, 4, 1, '#e8c020');
      R(15, ty + 7, 2, 1, st.belt);
      // Arms with hands
      R(4, ty, 3, 8, O);
      R(5, ty + 1, 2, 6, st.coat);
      R(5, ty + 7, 2, 2, T.skin);
      R(25, ty, 3, 8, O);
      R(25, ty + 1, 2, 6, st.coat);
      R(25, ty + 7, 2, 2, T.skin);
      // Elder walking cane
      if (role === 'elder' && (dir === 'down' || dir === 'right')) {
        R(28, ty + 2, 2, 9, '#5c3818');
        R(27, ty + 2, 3, 1, '#8c5828');
        R(28, ty + 10, 2, 1, '#8c5828');
      }
    }

    // ---------- LEGS & SHOES ----------
    const ly = 27;
    R(9, ly, 14, 1, O);
    // Left leg
    R(10, ly + liftL, 4, 3, st.pants);
    R(9, ly + liftL, 1, 3, O);
    R(14, ly + liftL, 1, 3, O);
    R(9, ly + 3 + liftL, 6, 2, st.shoe);
    R(9, ly + 4 + liftL, 6, 1, st.sole);
    // Right leg
    R(18, ly + liftR, 4, 3, st.pants);
    R(17, ly + liftR, 1, 3, O);
    R(22, ly + liftR, 1, 3, O);
    R(17, ly + 3 + liftR, 6, 2, st.shoe);
    R(17, ly + 4 + liftR, 6, 1, st.sole);

    return c;
  }

  /**
   * Downsamples a 32×32 character canvas to native 16×16 pixel art.
   * Why: drawing 32×32 art at 16×16 with smoothing ON turned the characters
   * into blurry blobs on the map (iteration 3 looked WORSE). FireRed sprites
   * are native 16×16 with hard pixels. Rule per 2×2 block: a colour that
   * fills 3+ pixels wins; otherwise the darkest pixel wins (keeps outlines
   * and eyes). No smoothing anywhere in the chain.
   */
  function downsampleTo16(srcCanvas) {
    const srcCtx = srcCanvas.getContext('2d');
    const img = srcCtx.getImageData(0, 0, 32, 32);
    const d = img.data;
    const out = makeCanvas(16, 16);
    const octx = out.getContext('2d');
    function lum(r, g, b) { return 0.299 * r + 0.587 * g + 0.114 * b; }
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const pxs = [];
        for (let dy = 0; dy < 2; dy++) {
          for (let dx = 0; dx < 2; dx++) {
            const i = (((y * 2 + dy) * 32) + (x * 2 + dx)) * 4;
            if (d[i + 3] > 128) pxs.push([d[i], d[i + 1], d[i + 2]]);
          }
        }
        if (!pxs.length) continue;
        const counts = new Map();
        for (const p of pxs) {
          const k = p.join(',');
          counts.set(k, (counts.get(k) || 0) + 1);
        }
        let best = null;
        let bestN = 0;
        for (const [k, n] of counts) {
          if (n > bestN) { bestN = n; best = k; }
        }
        let chosen;
        if (bestN >= 3) {
          chosen = best.split(',').map(Number);
        } else {
          chosen = pxs.reduce((a, b) => (lum(a[0], a[1], a[2]) <= lum(b[0], b[1], b[2]) ? a : b));
        }
        octx.fillStyle = 'rgb(' + chosen[0] + ',' + chosen[1] + ',' + chosen[2] + ')';
        octx.fillRect(x, y, 1, 1);
      }
    }
    return out;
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
    // Map sprites are native 16×16 pixel art (see downsampleTo16).
    const key = `ch16_${role}_${dir || 'down'}_${stepFrame || 0}`;
    if (!canvasCache.has(key)) {
      const big = renderCharacter(role, dir || 'down', stepFrame || 0);
      canvasCache.set(key, downsampleTo16(big));
    }
    return canvasCache.get(key);
  }

  function getCharacterCanvasBig(role, dir, stepFrame) {
    // Full 32×32 character art, drawn BIG on the map (24×24, 1.5 tiles):
    // the 16×16 downsample lost the faces, so the map now uses the
    // detailed art directly instead of the downsampled version.
    const key = `ch32_${role}_${dir || 'down'}_${stepFrame || 0}`;
    if (!canvasCache.has(key)) {
      canvasCache.set(key, renderCharacter(role, dir || 'down', stepFrame || 0));
    }
    return canvasCache.get(key);
  }

  function getCharacterDataUrl(role) {
    const key = `ch_url_${role}`;
    if (!urlCache.has(key)) {
      // Selection screens show the detailed 32×32 art, scaled up crisp.
      const base = renderCharacter(role, 'down', 0);
      const scaled = makeCanvas(64, 64);
      const ctx = scaled.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(base, 0, 0, 64, 64);
      urlCache.set(key, scaled.toDataURL());
    }
    return urlCache.get(key);
  }

  PokeRedondela.Sprites = Object.freeze({
    getPokemonCanvas,
    getPokemonDataUrl,
    getCharacterCanvas,
    getCharacterCanvasBig,
    getCharacterDataUrl,
  });
})(window);
