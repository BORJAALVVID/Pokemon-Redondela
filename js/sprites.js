(function (global) {
  'use strict';

  const PokeRedondela = global.PokeRedondela || (global.PokeRedondela = {});
  const T = PokeRedondela.Tokens.colors;

  /**
   * Procedural GBA-style Pixel Sprite Factory.
   * Renders 16x16 pixel grids onto offscreen canvases and caches data URLs.
   */
  const POKEMON_ART = {
    bulbasaur: {
      palette: { g: '#48a868', d: '#287048', b: '#68c898', s: '#205838', r: '#d83030', w: '#ffffff', k: '#1c2420' },
      grid: [
        '.....ddddd......',
        '....dgggggd.....',
        '...dgggdgggd....',
        '..dgggggggggd...',
        '..ddgggggggdd...',
        '..bbbbbbbbbbb...',
        '.bbbkbbbbbkbbb..',
        '.bbrwbbbbbrwbb..',
        '.bbbbbbbbbbbbb..',
        '..bbbbbkkbbbb...',
        '..bbsbbbbbsbb...',
        '..bbbbbbbbbbb...',
        '..bb..bbb..bb...',
        '..kk..k.k..kk...',
        '................',
        '................',
      ],
    },
    ivysaur: {
      palette: { g: '#389858', d: '#1c6038', b: '#58b890', p: '#e86888', y: '#f8d048', r: '#d83030', w: '#ffffff', k: '#1c2420' },
      grid: [
        '......ppp.......',
        '.....ppppp......',
        '....gpppppg.....',
        '..ddgggggggdd...',
        '.dgggggggggggd..',
        '..bbbbbbbbbbb...',
        '.bbbkbbbbbkbbb..',
        '.bbrwbbbbbrwbb..',
        '.bbbbbbbbbbbbb..',
        '..bbbbkkkkbbb...',
        '..bbdbbbbbdbb...',
        '..bbbbbbbbbbb...',
        '..bb..bbb..bb...',
        '..kk..k.k..kk...',
        '................',
        '................',
      ],
    },
    charmander: {
      palette: { o: '#f07830', d: '#b84818', c: '#f8d888', y: '#ffe848', r: '#e83020', w: '#ffffff', k: '#1c2028' },
      grid: [
        '.....oooo.......',
        '....oooooo......',
        '...oooooooo.....',
        '...ookoooko.....',
        '...oowoowoo.....',
        '...oooooooo.....',
        '....ooocoo......',
        '...ooccccoo..y..',
        '...ooccccoo.yry.',
        '....occcco..ry..',
        '....oooooo.oo...',
        '....oo..oooo....',
        '....oo..oo......',
        '....kk..kk......',
        '................',
        '................',
      ],
    },
    charmeleon: {
      palette: { o: '#d83828', d: '#981c18', c: '#f8d888', y: '#ffe848', r: '#ff6820', w: '#ffffff', k: '#1c2028' },
      grid: [
        '......ood.......',
        '.....ooooo......',
        '...oooooooo.....',
        '...ookoooko.....',
        '...oowoowoo.....',
        '...oooooooo.....',
        '....ooocoo...y..',
        '...ooccccoo.yry.',
        '...ooccccoo.rry.',
        '....occcco..oo..',
        '...ooooooo.oo...',
        '....oo..oooo....',
        '....oo..oo......',
        '....kk..kk......',
        '................',
        '................',
      ],
    },
    squirtle: {
      palette: { b: '#58a8e8', d: '#2870b0', s: '#b87038', c: '#f4e098', w: '#ffffff', k: '#1c2028' },
      grid: [
        '.....bbbb.......',
        '....bbbbbb......',
        '...bbbbbbbb.....',
        '...bbkbbkbb.....',
        '...bbwbbwbb.....',
        '...bbbbbbbb.....',
        '....bbccbb..bb..',
        '...bbccccs.bbbb.',
        '...bbccccssbbdb.',
        '....bccccssbbb..',
        '....bccccsbb....',
        '....bb..bb......',
        '....bb..bb......',
        '....kk..kk......',
        '................',
        '................',
      ],
    },
    wartortle: {
      palette: { b: '#4088d8', d: '#2058a0', s: '#985828', c: '#f4e098', w: '#eef8ff', k: '#1c2028' },
      grid: [
        '...w.bbbb.w.....',
        '..wwbbbbbbww....',
        '...bbbbbbbb.....',
        '...bbkbbkbb.....',
        '...bbwbbwbb.....',
        '...bbbbbbbb.ww..',
        '....bbccbb.wwww.',
        '...bbccccs.wwwb.',
        '...bbccccsswww..',
        '....bccccssbb...',
        '....bccccsbb....',
        '....bb..bb......',
        '....bb..bb......',
        '....kk..kk......',
        '................',
        '................',
      ],
    },
    pidgey: {
      palette: { m: '#b08048', d: '#785028', c: '#f4e8c0', p: '#e89068', w: '#ffffff', k: '#1c2028' },
      grid: [
        '......mm........',
        '.....mmmm.......',
        '....mmccmm......',
        '....mckccm......',
        '...ppccccm......',
        '....ccccccmm....',
        '...mccccccmmm...',
        '..mmmccccmmmd...',
        '..mmmmcccmmdd...',
        '...dmmccmmdd....',
        '.....mmmm.......',
        '.....p..p.......',
        '....pp..pp......',
        '................',
        '................',
        '................',
      ],
    },
    pidgeotto: {
      palette: { m: '#a87038', d: '#684020', c: '#f4e8c0', r: '#e04838', p: '#e89860', k: '#1c2028' },
      grid: [
        '....rrrr........',
        '....rrmmm.......',
        '...mmmccmm......',
        '...mmckccm......',
        '..pppccccm......',
        '....ccccccmmm...',
        '..mmmcccccmmmm..',
        '.mmmmccccmmmdd..',
        '..dmmmcccmmddd..',
        '...dmmccmmdd....',
        '.....mmmm.......',
        '.....p..p.......',
        '....pp..pp......',
        '................',
        '................',
        '................',
      ],
    },
    rattata: {
      palette: { p: '#9860b8', d: '#643880', c: '#f0e8d0', r: '#e85060', w: '#ffffff', k: '#1c2028' },
      grid: [
        '...pp....pp.....',
        '..pcp...pcp.....',
        '...ppppppp......',
        '...ppkppkpp.....',
        '...pprpprpp..p..',
        '....ppwwpp..pp..',
        '...ppccccpp.p...',
        '..pppccccppp....',
        '..ppppccppp.....',
        '...ppppppp......',
        '...pp...pp......',
        '...cc...cc......',
        '................',
        '................',
        '................',
        '................',
      ],
    },
    caterpie: {
      palette: { g: '#58b848', d: '#307828', y: '#f4e070', r: '#e04040', k: '#1c2028' },
      grid: [
        '....r...r.......',
        '.....r.r........',
        '....ggggg.......',
        '...ggkggkg......',
        '...ggvgggg......',
        '...ggggggg......',
        '....gyyyg.......',
        '....gggggg......',
        '.....gyyygg.....',
        '.....ggggggg....',
        '......gyyygg....',
        '.......gggggy...',
        '........dddd....',
        '................',
        '................',
        '................',
      ],
    },
    oddish: {
      palette: { g: '#48b048', d: '#287028', b: '#385898', s: '#203868', r: '#e83838', k: '#1c2028' },
      grid: [
        '...gg....gg.....',
        '..gggg..gggg....',
        '..dggggggggd....',
        '...ddggggdd.....',
        '.....dddd.......',
        '....bbbbbb......',
        '...bbbbbbbb.....',
        '...bbrbbrbb.....',
        '...bbbbbbbb.....',
        '...bbbbbbbb.....',
        '....bbssbb......',
        '....ss..ss......',
        '...ss....ss.....',
        '................',
        '................',
        '................',
      ],
    },
    pikachu: {
      palette: { y: '#f8d828', d: '#c89818', r: '#e83828', b: '#8c5420', k: '#1c2028', w: '#ffffff' },
      grid: [
        '..kk......kk....',
        '..ky......yk....',
        '...yy....yy.....',
        '...yyyyyyyy.....',
        '...yykyykyy.....',
        '...yryyyyry..y..',
        '...yyyyyyyy.yy..',
        '....yyyyyy.yy...',
        '...yyyyyyyyy....',
        '...yyyyyyby.....',
        '...yyyyyyb......',
        '....yyyyyy......',
        '....yy..yy......',
        '....dd..dd......',
        '................',
        '................',
      ],
    },
    pokeball: {
      palette: { r: '#e03028', d: '#981818', w: '#ffffff', g: '#d0d8e0', k: '#1c2028' },
      grid: [
        '.....kkkkkk.....',
        '...kkrrrrrrkk...',
        '..krrrrrrrrrrk..',
        '.krrrrrrrrrrrrk.',
        '.krrrrrwwrrrrrk.',
        '.krrrrrwwrrrrrk.',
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

  function renderCharacter(role, dir, stepFrame) {
    const c = makeCanvas(16, 16);
    const ctx = c.getContext('2d');

    const styles = {
      kino:      { hat: T.trainerBlue, hatDark: T.trainerBlueDark, hair: '#2c2420', coat: T.trainerBlue, pants: '#283448' },
      clau:      { hat: T.trainerPurple, hatDark: T.trainerPurpleDark, hair: '#4a2820', coat: T.trainerPurple, pants: '#342444' },
      professor: { hat: '#d8dde4', hatDark: '#a8b0bc', hair: '#c0c8d0', coat: '#f4f6f8', pants: '#485868' },
      rival:     { hat: T.rivalRed, hatDark: T.rivalDark, hair: '#302018', coat: T.rivalRed, pants: '#242830' },
      elder:     { hat: '#505860', hatDark: '#30363c', hair: '#e0e4e8', coat: '#786850', pants: '#3c342c' },
      roscon:    { hat: '#e89838', hatDark: '#b06418', hair: '#54341c', coat: '#f4d878', pants: '#584434' },
      nurse:     { hat: '#f490b0', hatDark: '#d85880', hair: '#e86888', coat: '#ffffff', pants: '#f490b0' },
    };

    const st = styles[role] || styles.kino;
    const legShift = stepFrame === 1 ? 1 : stepFrame === 2 ? -1 : 0;

    // Shadow
    ctx.fillStyle = T.shadow;
    ctx.fillRect(3, 13, 10, 3);

    // Hat / Hair top
    ctx.fillStyle = st.hat;
    ctx.fillRect(4, 1, 8, 3);
    ctx.fillStyle = st.hatDark;
    ctx.fillRect(3, 3, 10, 1);

    // Nurse cross badge on hat
    if (role === 'nurse') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(7, 1, 2, 2);
    }

    // Face / Head
    if (dir === 'up') {
      ctx.fillStyle = st.hair;
      ctx.fillRect(4, 4, 8, 4);
    } else {
      ctx.fillStyle = T.skin;
      ctx.fillRect(4, 4, 8, 4);
      ctx.fillStyle = st.hair;
      ctx.fillRect(3, 4, 1, 3);
      ctx.fillRect(12, 4, 1, 3);
      ctx.fillStyle = T.black;
      if (dir === 'left') {
        ctx.fillRect(5, 5, 1, 2);
      } else if (dir === 'right') {
        ctx.fillRect(10, 5, 1, 2);
      } else {
        ctx.fillRect(5, 5, 1, 2);
        ctx.fillRect(10, 5, 1, 2);
      }
      if (role === 'elder' && dir === 'down') {
        ctx.fillStyle = '#e8ecf0';
        ctx.fillRect(6, 7, 4, 1);
      }
    }

    // Torso / Jacket
    ctx.fillStyle = st.coat;
    ctx.fillRect(4, 8, 8, 4);
    ctx.fillStyle = st.hatDark;
    ctx.fillRect(7, 8, 2, 4);

    // Arms
    ctx.fillStyle = T.skin;
    ctx.fillRect(3, 9, 1, 3);
    ctx.fillRect(12, 9, 1, 3);

    // Legs (with step animation)
    ctx.fillStyle = st.pants;
    ctx.fillRect(5, 12 + (legShift > 0 ? 1 : 0), 2, 2);
    ctx.fillRect(9, 12 + (legShift < 0 ? 1 : 0), 2, 2);

    // Shoes
    ctx.fillStyle = T.black;
    ctx.fillRect(5, 14, 2, 1);
    ctx.fillRect(9, 14, 2, 1);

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