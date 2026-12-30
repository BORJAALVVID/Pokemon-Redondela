(function (global) {
  'use strict';

  const PokeRedondela = global.PokeRedondela || (global.PokeRedondela = {});

  /**
   * Move effects for battle (FireRed style): every move in data.js has its
   * own canvas-drawn pixel-art animation — no new images. The renderer
   * calls MoveFx.draw() while battle.anim.moveFx is active; game.js sets
   * it right after the "¡X usó Y!" line and waits for it to finish before
   * the damage event (lunge + HP drain) runs, so the rhythm of the battle
   * does not change: message -> effect -> impact.
   *
   * Battle geometry (240x160, same as renderBattle): the player's Pokémon
   * (back sprite) is 58x58 at (26,46) — centre (55,75), feet (55,104);
   * the enemy is 52x52 at (160,12) — centre (186,38), feet (186,64).
   * The message panel covers y 107-160, so no effect may draw below y 106.
   */

  // moveId -> { kind, duration ms, self? } — every move in data.js is here.
  const EFFECTS = Object.freeze({
    placaje:        { kind: 'tackle',       duration: 500 },
    aranazo:        { kind: 'scratch',      duration: 500 },
    ataque_rapido:  { kind: 'quick',        duration: 500 },
    mordisco:       { kind: 'bite',         duration: 550 },
    latigo_cepa:    { kind: 'vine',         duration: 600 },
    absorber:       { kind: 'drain',        duration: 700 },
    hoja_afilada:   { kind: 'leaf',         duration: 600 },
    ascuas:         { kind: 'ember',        duration: 650 },
    giro_fuego:     { kind: 'flamethrower', duration: 800 },
    pistola_agua:   { kind: 'water',        duration: 650 },
    burbuja:        { kind: 'bubble',       duration: 650 },
    impactrueno:    { kind: 'thunder',      duration: 600 },
    chispa:         { kind: 'spark',        duration: 650 },
    onda_trueno:    { kind: 'thunderwave',  duration: 700 },
    tornado:        { kind: 'tornado',      duration: 700 },
    ataque_ala:     { kind: 'wing',         duration: 550 },
    picadura:       { kind: 'sting',        duration: 500 },
    acido:          { kind: 'acid',         duration: 600 },
    grunido:        { kind: 'growl',        duration: 600 },
    malicioso:      { kind: 'leer',         duration: 600 },
    refugio:        { kind: 'withdraw',     duration: 600, self: true },
    disparo_demora: { kind: 'string',       duration: 650 },
    fortaleza:      { kind: 'harden',       duration: 600, self: true },
  });

  // Fallback by type, so a future move never renders blank.
  const TYPE_FALLBACK = Object.freeze({
    fuego: 'ember', agua: 'water', planta: 'leaf', electrico: 'spark',
    volador: 'tornado', bicho: 'sting', veneno: 'acid', normal: 'tackle',
  });

  function effectFor(moveId) {
    const direct = EFFECTS[moveId];
    if (direct) return { moveId, kind: direct.kind, duration: direct.duration, self: !!direct.self };
    const def = (PokeRedondela.Data && PokeRedondela.Data.MOVES && PokeRedondela.Data.MOVES[moveId]) || null;
    const kind = (def && TYPE_FALLBACK[def.type]) || 'tackle';
    return { moveId, kind, duration: 600, self: false };
  }

  function durationFor(moveId) { return effectFor(moveId).duration; }

  // Deterministic pseudo-random in [0,1) from (seed, i) — stable frames.
  function rnd(seed, i) {
    let n = (seed * 374761393 + i * 668265263) ^ 0x5bd1e995;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }

  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }

  // Geometry for one effect: attacker centre (ax,ay), target centre (tx,ty),
  // target feet (fx,fy). 'self' effects centre on the user instead.
  function geometry(fx) {
    const player = { x: 55, y: 75, feetY: 104 };
    const enemy = { x: 186, y: 38, feetY: 64 };
    const atk = fx.side === 'player' ? player : enemy;
    const tgt = fx.side === 'player' ? enemy : player;
    if (fx.self) return { ax: atk.x, ay: atk.y, tx: atk.x, ty: atk.y, fx: atk.x, fy: atk.feetY };
    return { ax: atk.x, ay: atk.y, tx: tgt.x, ty: tgt.y, fx: tgt.x, fy: tgt.feetY };
  }

  // ---- tiny pixel helpers (all chunky fillRect, FireRed style) ----
  function R(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  // Chunky pixel blob: outer / mid / core squares.
  function blob(ctx, cx, cy, r, outer, mid, core) {
    R(ctx, cx - r, cy - r, r * 2, r * 2, outer);
    if (r > 2) R(ctx, cx - r + 1, cy - r + 1, (r - 1) * 2, (r - 1) * 2, mid);
    if (r > 3 && core) R(ctx, cx - 1, cy - 1, 3, 3, core);
  }

  // Flame explosion: a cluster of small flame blobs, never one big square
  // (a single big blob reads as a flat yellow box on screen).
  function flameBurst(ctx, tx, ty, k, big) {
    const s = big ? 1.3 : 1;
    blob(ctx, tx, ty, Math.round(6 * s), '#d82818', '#f87818', '#ffd838');
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.4;
      const d = 7 + k * 10;
      blob(ctx, tx + Math.cos(a) * d, ty + Math.sin(a) * d * 0.8, Math.round(4 * s), '#f87818', '#ffd838', null);
    }
    for (let i = 0; i < 6; i++) {
      const a = rnd(7 + i, i) * Math.PI * 2;
      const d = k * (12 + rnd(3, i) * 10);
      R(ctx, tx + Math.cos(a) * d - 1, ty + Math.sin(a) * d - 1 - k * 8, 2, 2, i % 2 ? '#ffd838' : '#f87818');
    }
  }

  // 4-point starburst.
  function star(ctx, cx, cy, s, color, core) {
    R(ctx, cx - 1, cy - s, 2, s * 2, color);
    R(ctx, cx - s, cy - 1, s * 2, 2, color);
    if (core) R(ctx, cx - 1, cy - 1, 3, 3, core);
  }

  // Ring of small squares on a circle (no arc() needed — harness-safe).
  function ring(ctx, cx, cy, r, n, size, color) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      R(ctx, cx + Math.cos(a) * r - size / 2, cy + Math.sin(a) * r - size / 2, size, size, color);
    }
  }

  // Diagonal slash: stepped 2px line.
  function slash(ctx, x, y, len, color, flip) {
    for (let i = 0; i < len; i += 2) {
      R(ctx, x + (flip ? -i : i), y + i, 2, 2, color);
    }
  }

  // Small down/up triangle marker (stat change).
  function arrow(ctx, cx, cy, dir, color) {
    if (dir > 0) { // down ▼
      R(ctx, cx - 3, cy, 7, 2, color);
      R(ctx, cx - 2, cy + 2, 5, 2, color);
      R(ctx, cx - 1, cy + 4, 3, 2, color);
      R(ctx, cx, cy + 6, 1, 1, color);
    } else { // up ▲
      R(ctx, cx, cy, 1, 1, color);
      R(ctx, cx - 1, cy + 2, 3, 2, color);
      R(ctx, cx - 2, cy + 4, 5, 2, color);
      R(ctx, cx - 3, cy + 6, 7, 2, color);
    }
  }

  // ---- one draw function per effect kind: (ctx, geometry, t 0..1) ----
  const DRAW = {
    ember(ctx, g, t) {
      // Small fireballs fly attacker -> target, then a flame burst.
      const n = 4;
      for (let i = 0; i < n; i++) {
        const t0 = i * 0.09, t1 = 0.62;
        const p = clamp01((t - t0) / (t1 - t0));
        if (p <= 0 || p >= 1) continue;
        const x = lerp(g.ax, g.tx, p);
        const y = lerp(g.ay, g.ty, p) - Math.sin(p * Math.PI) * 10;
        blob(ctx, x, y, 4, '#d82818', '#f87818', '#ffd838');
        const pq = Math.max(0, p - 0.08);
        const qx = lerp(g.ax, g.tx, pq);
        const qy = lerp(g.ay, g.ty, pq) - Math.sin(pq * Math.PI) * 10;
        blob(ctx, qx, qy, 2, '#f87818', '#f87818', null);
      }
      if (t >= 0.62) {
        flameBurst(ctx, g.tx, g.ty, (t - 0.62) / 0.38, false);
      }
    },

    flamethrower(ctx, g, t) {
      // Big wide flame jet across the screen, then a huge impact burst.
      // Clearly bigger and wider than Ascuas: 3 layered bands + core.
      const dx = g.tx - g.ax, dy = g.ty - g.ay;
      const dist = Math.hypot(dx, dy) || 1;
      const ux = dx / dist, uy = dy / dist;
      const px = -uy, py = ux;
      const extend = Math.min(1, t / 0.38);
      const len = dist * extend;
      const bands = [
        { w: 18, c: '#d82818' },
        { w: 12, c: '#f87818' },
        { w: 6, c: '#ffd838' },
      ];
      for (const b of bands) {
        for (let s = 0; s < len; s += 4) {
          const wob = Math.sin(s * 0.35 + t * 22) * 2 + (rnd(11, Math.floor(s / 4)) - 0.5) * 3;
          const cx = g.ax + ux * s + px * wob;
          const cy = g.ay + uy * s + py * wob;
          R(ctx, cx - b.w / 2, cy - b.w / 2, b.w, b.w, b.c);
        }
      }
      // White-hot core at the mouth.
      R(ctx, g.ax - 3, g.ay - 3, 6, 6, '#fff8c8');
      // Leading-edge flame tongues.
      const hx = g.ax + ux * len, hy = g.ay + uy * len;
      for (let i = 0; i < 4; i++) {
        const a = rnd(5, i) * Math.PI * 2;
        blob(ctx, hx + Math.cos(a) * 6, hy + Math.sin(a) * 6, 3, '#f87818', '#ffd838', null);
      }
      if (t > 0.38) {
        flameBurst(ctx, g.tx, g.ty, (t - 0.38) / 0.62, true);
      }
    },

    water(ctx, g, t) {
      // Pressurised water jet: blue droplets + splash on impact.
      const n = 6;
      for (let i = 0; i < n; i++) {
        const t0 = i * 0.07, t1 = 0.6;
        const p = clamp01((t - t0) / (t1 - t0));
        if (p <= 0 || p >= 1) continue;
        const x = lerp(g.ax, g.tx, p);
        const y = lerp(g.ay, g.ty, p) - Math.sin(p * Math.PI) * 6;
        blob(ctx, x, y, 4, '#1868d8', '#3898f8', '#b8e8ff');
      }
      if (t >= 0.6) {
        const k = (t - 0.6) / 0.4;
        star(ctx, g.tx, g.ty, Math.round(6 + k * 8), '#b8e8ff', '#ffffff');
        for (let i = 0; i < 6; i++) {
          const a = -Math.PI / 2 + (rnd(13, i) - 0.5) * 1.6;
          const d = k * (12 + rnd(6, i) * 8);
          R(ctx, g.tx + Math.cos(a) * d - 1, g.ty + Math.sin(a) * d - 1 + k * k * 10, 2, 2, i % 2 ? '#3898f8' : '#b8e8ff');
        }
      }
    },

    bubble(ctx, g, t) {
      // Wobbling bubbles float to the target and pop.
      const n = 5;
      for (let i = 0; i < n; i++) {
        const t0 = i * 0.08, t1 = 0.7;
        const p = clamp01((t - t0) / (t1 - t0));
        if (p <= 0 || p >= 1) continue;
        const x = lerp(g.ax, g.tx, p) + Math.sin(p * 9 + i * 2) * 4;
        const y = lerp(g.ay, g.ty, p) - Math.sin(p * Math.PI) * 8;
        R(ctx, x - 3, y - 3, 7, 7, '#58a8d8');
        R(ctx, x - 2, y - 2, 5, 5, '#a8e0f8');
        R(ctx, x - 2, y - 2, 2, 2, '#ffffff');
      }
      if (t >= 0.7) {
        const k = (t - 0.7) / 0.3;
        star(ctx, g.tx, g.ty, Math.round(5 + k * 6), '#ffffff', '#a8e0f8');
      }
    },

    vine(ctx, g, t) {
      // Two green whips lash from the attacker to the target.
      for (let j = 0; j < 2; j++) {
        const ext = Math.min(1, t / 0.35);
        const lash = t > 0.35 ? Math.sin((t - 0.35) * 28 + j * 2.4) * 5 : 0;
        const ex = lerp(g.ax, g.tx, ext) + (j === 0 ? lash : -lash);
        const ey = lerp(g.ay, g.ty, ext) + (j === 0 ? -4 - lash * 0.4 : 4 + lash * 0.4);
        const segs = 5;
        let px0 = g.ax, py0 = g.ay + (j === 0 ? -3 : 3);
        for (let s = 1; s <= segs; s++) {
          const px1 = lerp(g.ax, ex, s / segs);
          const py1 = lerp(py0, ey, s / segs) + Math.sin(s * 1.7 + j) * 2;
          const steps = Math.max(2, Math.round(Math.hypot(px1 - px0, py1 - py0) / 2));
          for (let i = 0; i <= steps; i++) {
            const x = lerp(px0, px1, i / steps);
            const y = lerp(py0, py1, i / steps);
            R(ctx, x - 1, y - 1, 2, 2, s % 2 ? '#38a838' : '#1f6a1f');
          }
          px0 = px1; py0 = py1;
        }
        R(ctx, ex - 2, ey - 2, 4, 4, '#58c858');
        R(ctx, ex - 1, ey - 1, 2, 2, '#a8e858');
      }
      if (t > 0.35 && t < 0.75) star(ctx, g.tx, g.ty, 6, '#a8e858', '#ffffff');
    },

    leaf(ctx, g, t) {
      // Sharp spinning leaves fly to the target, then slash marks.
      const n = 4;
      for (let i = 0; i < n; i++) {
        const t0 = i * 0.07, t1 = 0.55;
        const p = clamp01((t - t0) / (t1 - t0));
        if (p <= 0 || p >= 1) continue;
        const x = lerp(g.ax, g.tx, p);
        const y = lerp(g.ay, g.ty, p) - Math.sin(p * Math.PI) * 8;
        const spin = Math.abs(Math.cos(p * 9 + i * 1.3));
        const w = Math.round(2 + spin * 5);
        R(ctx, x - w / 2, y - 2, w, 4, '#48b838');
        R(ctx, x - 1, y - 1, 2, 2, '#a8e858');
      }
      if (t >= 0.55) {
        const k = (t - 0.55) / 0.45;
        slash(ctx, g.tx - 10, g.ty - 8, 12, '#ffffff', false);
        if (k > 0.4) slash(ctx, g.tx - 6, g.ty + 2, 12, '#e0ffe0', true);
      }
    },

    drain(ctx, g, t) {
      // Green sparkles flow from the target back to the user (drain).
      if (t < 0.7) ring(ctx, g.tx, g.ty, 8 + Math.sin(t * 12) * 2, 10, 2, '#a8f878');
      const n = 6;
      for (let i = 0; i < n; i++) {
        const t0 = i * 0.08, t1 = 0.7;
        const p = clamp01((t - t0) / (t1 - t0));
        if (p <= 0 || p >= 1) continue;
        const x = lerp(g.tx, g.ax, p) + Math.sin(p * 8 + i) * 4;
        const y = lerp(g.ty, g.ay, p) - Math.sin(p * Math.PI) * 6;
        R(ctx, x - 2, y - 2, 4, 4, '#a8f878');
        R(ctx, x - 1, y - 1, 2, 2, '#ffffff');
      }
      if (t > 0.7) {
        const k = (t - 0.7) / 0.3;
        ring(ctx, g.ax, g.ay, Math.round(6 + k * 14), 10, 2, '#a8f878');
      }
    },

    tackle(ctx, g, t) {
      // Speed streaks, then an impact starburst + dust at the target's feet.
      for (let i = 0; i < 3; i++) {
        const t0 = 0.1 + i * 0.1;
        if (t < t0 || t > t0 + 0.25) continue;
        const p = (t - t0) / 0.25;
        const x = lerp(g.ax, g.tx, p);
        const y = g.ay + (g.ty - g.ay) * p + (i - 1) * 6;
        R(ctx, x - 12, y - 1, 14, 2, '#ffffff');
      }
      if (t > 0.45) {
        const k = (t - 0.45) / 0.55;
        star(ctx, g.tx, g.ty, Math.round(7 + k * 6), '#ffe838', '#ffffff');
        blob(ctx, g.fx - 6, g.fy, 3, '#c8b890', '#c8b890', null);
        blob(ctx, g.fx + 6, g.fy - 2, 2, '#c8b890', '#c8b890', null);
      }
    },

    scratch(ctx, g, t) {
      // Three white claw slashes across the target, one after another.
      for (let i = 0; i < 3; i++) {
        const t0 = 0.15 + i * 0.15;
        if (t < t0) continue;
        const k = Math.min(1, (t - t0) / 0.2);
        slash(ctx, g.tx - 12 + i * 4, g.ty - 10 + i * 6, Math.round(14 * k), '#ffffff', false);
      }
      if (t > 0.6) star(ctx, g.tx, g.ty, 5, '#ffd8d8', '#ffffff');
    },

    quick(ctx, g, t) {
      // A white streak dashes attacker -> target and back.
      const p = t < 0.45 ? t / 0.45 : 1 - (t - 0.45) / 0.55;
      const x = lerp(g.ax, g.tx, p);
      const y = lerp(g.ay, g.ty, p);
      R(ctx, x - 10, y - 1, 20, 2, '#ffffff');
      R(ctx, x - 6, y + 2, 12, 1, '#d8e8f8');
      if (t > 0.4 && t < 0.6) star(ctx, g.tx, g.ty, 7, '#ffffff', '#ffe838');
    },

    bite(ctx, g, t) {
      // Two white jaws close on the target, then crunch.
      const gap = 12 * (1 - Math.min(1, t / 0.55));
      for (let i = -1; i <= 1; i++) {
        R(ctx, g.tx + i * 8 - 3, g.ty - 10 - gap, 6, 4, '#ffffff');
        R(ctx, g.tx + i * 8 - 2, g.ty - 6 - gap, 4, 3, '#e0e8f0');
        R(ctx, g.tx + i * 8 - 3, g.ty + 6 + gap, 6, 4, '#ffffff');
        R(ctx, g.tx + i * 8 - 2, g.ty + 3 + gap, 4, 3, '#e0e8f0');
      }
      if (t >= 0.55) star(ctx, g.tx, g.ty, 7, '#ffffff', '#ff6060');
    },

    thunder(ctx, g, t) {
      // Jagged bolt from the sky down onto the target + yellow tint.
      if (t < 0.35) {
        const a = ((0.35 - t) / 0.35 * 0.18).toFixed(2);
        ctx.fillStyle = 'rgba(248, 232, 120, ' + a + ')';
        ctx.fillRect(0, 0, 240, 106);
      }
      if (t >= 0.05 && t <= 0.55) {
        const flick = Math.floor(t * 30) % 2 === 0;
        let x = g.tx + 8, y = 0;
        const pts = [[x, y]];
        while (y < g.ty) {
          y += 9;
          x = g.tx + (rnd(21, Math.round(y)) - 0.5) * 14;
          pts.push([x, Math.min(y, g.ty)]);
        }
        for (let i = 0; i < pts.length - 1; i++) {
          const x0 = pts[i][0], y0 = pts[i][1], x1 = pts[i + 1][0], y1 = pts[i + 1][1];
          const steps = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 2));
          for (let s = 0; s <= steps; s++) {
            const bx = lerp(x0, x1, s / steps), by = lerp(y0, y1, s / steps);
            R(ctx, bx - 1, by - 1, 3, 3, '#f8d838');
            if (flick) R(ctx, bx, by, 1, 1, '#ffffff');
          }
        }
        star(ctx, g.tx, g.ty, 8, '#f8d838', '#ffffff');
      }
    },

    spark(ctx, g, t) {
      if (t < 0.4) {
        // Charging: electric sparks orbit the attacker.
        for (let i = 0; i < 6; i++) {
          const a = t * 10 + (i / 6) * Math.PI * 2;
          R(ctx, g.ax + Math.cos(a) * 13 - 1, g.ay + Math.sin(a) * 13 - 1, 2, 2, '#f8d838');
        }
        R(ctx, g.ax - 1, g.ay - 1, 2, 2, '#ffffff');
      } else {
        // Bolt streak attacker -> target.
        for (let s = 0; s <= 10; s++) {
          const bx = lerp(g.ax, g.tx, s / 10) + (rnd(31, s) - 0.5) * 6;
          const by = lerp(g.ay, g.ty, s / 10) + (rnd(37, s) - 0.5) * 6;
          R(ctx, bx - 1, by - 1, 2, 2, '#f8d838');
        }
        if (t > 0.7) star(ctx, g.tx, g.ty, 7, '#f8d838', '#ffffff');
      }
    },

    thunderwave(ctx, g, t) {
      // Expanding electric rings travel attacker -> target.
      for (let i = 0; i < 3; i++) {
        const p = clamp01((t * 1.3 - i * 0.18) / 0.7);
        if (p <= 0) continue;
        const cx = lerp(g.ax, g.tx, p);
        const cy = lerp(g.ay, g.ty, p);
        ring(ctx, cx, cy, 4 + p * 12, 10, 2, i % 2 ? '#f8d838' : '#f8e878');
      }
      if (t > 0.7) {
        for (let i = 0; i < 4; i++) {
          const a = rnd(41, i) * Math.PI * 2;
          R(ctx, g.tx + Math.cos(a) * 10 - 1, g.ty + Math.sin(a) * 10 - 1, 2, 2, '#f8d838');
        }
        star(ctx, g.tx, g.ty, 4, '#f8d838', '#ffffff');
      }
    },

    tornado(ctx, g, t) {
      // White/cyan swirl spinning around the target + wind streaks.
      for (let i = 0; i < 3; i++) {
        const r = 10 + i * 7;
        const a0 = t * 9 + i * 2.1;
        for (let k = 0; k < 5; k++) {
          const a = a0 + k * 0.35;
          R(ctx, g.tx + Math.cos(a) * r - 1, g.ty + Math.sin(a) * r * 0.7 - 1, 2, 2, i % 2 ? '#d8f0ff' : '#ffffff');
        }
      }
      for (let i = 0; i < 3; i++) {
        const x = g.tx - 30 + ((t * 90 + i * 22) % 60);
        R(ctx, x, g.ty - 14 + i * 10, 12, 2, 'rgba(255, 255, 255, 0.8)');
      }
    },

    wing(ctx, g, t) {
      // Two white wing slashes sweep across the target, opposite ways.
      for (let j = 0; j < 2; j++) {
        const t0 = 0.15 + j * 0.25;
        const p = clamp01((t - t0) / 0.35);
        if (p <= 0 || p >= 1) continue;
        const cx = j === 0 ? lerp(g.tx - 26, g.tx + 26, p) : lerp(g.tx + 26, g.tx - 26, p);
        const cy = g.ty - 4 + j * 8;
        R(ctx, cx - 8, cy - 2, 16, 3, '#ffffff');
        R(ctx, cx - 6, cy + 1, 12, 2, '#d8e8f8');
        R(ctx, cx - 4, cy + 3, 8, 2, '#ffffff');
      }
      if (t > 0.6) star(ctx, g.tx, g.ty, 5, '#ffffff', '#d8f0ff');
    },

    sting(ctx, g, t) {
      // Small dark stingers fly fast to the target.
      for (let i = 0; i < 3; i++) {
        const t0 = i * 0.08, t1 = 0.55;
        const p = clamp01((t - t0) / (t1 - t0));
        if (p <= 0 || p >= 1) continue;
        const x = lerp(g.ax, g.tx, p) + (i - 1) * 5;
        const y = lerp(g.ay, g.ty, p) + (i - 1) * 3;
        R(ctx, x - 1, y - 4, 3, 8, '#383838');
        R(ctx, x - 1, y - 4, 3, 3, '#e8e8e8');
        R(ctx, x - (g.tx > g.ax ? 7 : -4), y - 1, 6, 1, 'rgba(200, 200, 200, 0.7)');
      }
      if (t > 0.55) star(ctx, g.tx, g.ty, 5, '#ffffff', '#c8c8c8');
    },

    acid(ctx, g, t) {
      // Purple droplets spray in an arc onto the target, then sizzle.
      for (let i = 0; i < 7; i++) {
        const t0 = i * 0.05, t1 = 0.55;
        const p = clamp01((t - t0) / (t1 - t0));
        if (p <= 0) continue;
        const x = lerp(g.ax, g.tx, p) + (rnd(51, i) - 0.5) * 14;
        const y = lerp(g.ay, g.ty, p) - Math.sin(p * Math.PI) * 12;
        if (p < 1) {
          blob(ctx, x, y, 3, '#8838c8', '#b858f8', '#e8a8f8');
        } else {
          blob(ctx, x, g.ty + (rnd(53, i) - 0.5) * 8, 2, '#b858f8', '#b858f8', null);
        }
      }
      if (t > 0.55) {
        for (let i = 0; i < 3; i++) {
          R(ctx, g.tx - 6 + i * 6, g.ty - 12 - ((t * 20 + i * 3) % 6), 2, 2, '#e8a8f8');
        }
      }
    },

    growl(ctx, g, t) {
      // Sound waves expand from the attacker toward the target.
      // Bigger, brighter dots than the first pass: on the pale sky the
      // small grey dots were nearly invisible.
      for (let i = 0; i < 4; i++) {
        const p = clamp01((t * 1.2 - i * 0.18) / 0.6);
        if (p <= 0) continue;
        const cx = lerp(g.ax, g.tx, p * 0.8);
        const cy = lerp(g.ay, g.ty, p * 0.8);
        ring(ctx, cx, cy, 3 + p * 10, 10, 3, i % 2 ? '#7898d8' : '#ffffff');
      }
      if (t > 0.55) arrow(ctx, g.tx, g.ty - 26, 1, '#e83838');
    },

    leer(ctx, g, t) {
      // Menacing dark aura pulses around the target; red eyes flash.
      const r = 14 + Math.sin(t * 10) * 2;
      ring(ctx, g.tx, g.ty, r, 12, 2, '#6838a8');
      ring(ctx, g.tx, g.ty, r + 5, 10, 2, '#482878');
      if (t > 0.3 && t < 0.75) {
        R(ctx, g.tx - 7, g.ty - 4, 3, 2, '#ff2828');
        R(ctx, g.tx + 4, g.ty - 4, 3, 2, '#ff2828');
        R(ctx, g.tx - 7, g.ty - 4, 1, 1, '#ffffff');
        R(ctx, g.tx + 4, g.ty - 4, 1, 1, '#ffffff');
      }
      if (t > 0.6) arrow(ctx, g.tx, g.ty - 26, 1, '#e83838');
    },

    withdraw(ctx, g, t) {
      // Blue shield bubble forms around the user (self).
      const r = 6 + Math.min(1, t / 0.5) * 12;
      ring(ctx, g.tx, g.ty, r, 12, 2, '#3898f8');
      ring(ctx, g.tx, g.ty, r + 4, 10, 2, '#a8d8f8');
      for (let i = 0; i < 4; i++) {
        const y = g.ty - 10 - ((t * 30 + i * 7) % 16);
        R(ctx, g.tx - 8 + i * 5, y, 2, 2, '#b8e8ff');
      }
      if (t > 0.6) arrow(ctx, g.tx, g.ty - 30, -1, '#3898f8');
    },

    string(ctx, g, t) {
      // Sticky white silk wraps the target.
      for (let i = 0; i < 3; i++) {
        const r = 10 + i * 5;
        const sweep = Math.min(1, t / 0.6) * Math.PI * 2;
        for (let s = 0; s <= 10; s++) {
          const a = (s / 10) * sweep + i * 0.9;
          R(ctx, g.tx + Math.cos(a) * r - 1, g.ty + Math.sin(a) * r * 0.75 - 1, 2, 2, '#f0f0e8');
        }
      }
      if (t > 0.6) {
        R(ctx, g.tx - 8, g.ty - 8, 16, 1, '#d8d8c8');
        R(ctx, g.tx, g.ty - 8, 1, 16, '#d8d8c8');
      }
    },

    harden(ctx, g, t) {
      // Rocky shards orbit the user; white glow builds (self).
      for (let i = 0; i < 5; i++) {
        const a = t * 6 + (i / 5) * Math.PI * 2;
        R(ctx, g.tx + Math.cos(a) * 14 - 2, g.ty + Math.sin(a) * 14 * 0.7 - 2, 4, 4, '#b8b8a8');
        R(ctx, g.tx + Math.cos(a) * 14 - 1, g.ty + Math.sin(a) * 14 * 0.7 - 1, 2, 2, '#e8e8d8');
      }
      ring(ctx, g.tx, g.ty, 8 + Math.min(1, t / 0.5) * 10, 10, 2, '#ffffff');
      if (t > 0.6) arrow(ctx, g.tx, g.ty - 30, -1, '#e8e8d8');
    },
  };

  function draw(ctx, fx, timeMs) {
    if (!fx || !fx.kind) return;
    const fn = DRAW[fx.kind];
    if (!fn) return;
    const dur = fx.until - fx.start;
    if (dur <= 0) return;
    const t = clamp01((timeMs - fx.start) / dur);
    fn(ctx, geometry(fx), t);
  }

  PokeRedondela.MoveFx = Object.freeze({ effectFor, durationFor, draw });
})(window);
