import { screen, run, RAMP, dirChar } from "./ascii-core.js";
const WORD = "kiivo";
const hsv = (h, s, v) => {
  const f = (n, k = (n + h * 6) % 6) => v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
  return [f(5), f(3), f(1)];
};
function mount(host) {
  host.style.cursor = "crosshair";
  const S = screen(host, { cell: 6 });
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let lastT = 0, W = 0, H = 0, N = 0, u, v, u0, v0, p, dv, cu, R, G, B, R0, G0, B0, t0 = 0, hue = Math.random(), lastMove = -9, ptr = null, pdown = false;
  const IX = (i, j) => i + (W + 2) * j;
  const resize = () => {
    W = Math.max(8, Math.ceil(S.cols / 2));
    H = Math.max(8, Math.ceil(S.rows * 1.8 / 2));
    N = (W + 2) * (H + 2);
    [u, v, u0, v0, p, dv, cu, R, G, B, R0, G0, B0] = Array.from({ length: 13 }, () => new Float32Array(N));
  };
  function bnd(b, x) {
    for (let i = 1; i <= W; i++) {
      x[IX(i, 0)] = b === 2 ? -x[IX(i, 1)] : x[IX(i, 1)];
      x[IX(i, H + 1)] = b === 2 ? -x[IX(i, H)] : x[IX(i, H)];
    }
    for (let j = 1; j <= H; j++) {
      x[IX(0, j)] = b === 1 ? -x[IX(1, j)] : x[IX(1, j)];
      x[IX(W + 1, j)] = b === 1 ? -x[IX(W, j)] : x[IX(W, j)];
    }
  }
  function advect(b, d, d0, uu, vv, dt) {
    for (let j = 1; j <= H; j++) for (let i = 1; i <= W; i++) {
      let x = i - dt * uu[IX(i, j)], y = j - dt * vv[IX(i, j)];
      x = Math.max(0.5, Math.min(W + 0.5, x));
      y = Math.max(0.5, Math.min(H + 0.5, y));
      const i0 = x | 0, j0 = y | 0, s1 = x - i0, t1 = y - j0, s0 = 1 - s1, t0_ = 1 - t1;
      d[IX(i, j)] = s0 * (t0_ * d0[IX(i0, j0)] + t1 * d0[IX(i0, j0 + 1)]) + s1 * (t0_ * d0[IX(i0 + 1, j0)] + t1 * d0[IX(i0 + 1, j0 + 1)]);
    }
    bnd(b, d);
  }
  function project() {
    for (let j = 1; j <= H; j++) for (let i = 1; i <= W; i++) {
      dv[IX(i, j)] = -0.5 * (u[IX(i + 1, j)] - u[IX(i - 1, j)] + v[IX(i, j + 1)] - v[IX(i, j - 1)]);
      p[IX(i, j)] = 0;
    }
    bnd(0, dv);
    bnd(0, p);
    for (let k = 0; k < 18; k++) {
      for (let j = 1; j <= H; j++) for (let i = 1; i <= W; i++) p[IX(i, j)] = (dv[IX(i, j)] + p[IX(i - 1, j)] + p[IX(i + 1, j)] + p[IX(i, j - 1)] + p[IX(i, j + 1)]) / 4;
      bnd(0, p);
    }
    for (let j = 1; j <= H; j++) for (let i = 1; i <= W; i++) {
      u[IX(i, j)] -= 0.5 * (p[IX(i + 1, j)] - p[IX(i - 1, j)]);
      v[IX(i, j)] -= 0.5 * (p[IX(i, j + 1)] - p[IX(i, j - 1)]);
    }
    bnd(1, u);
    bnd(2, v);
  }
  function vort(dt, e) {
    for (let j = 1; j <= H; j++) for (let i = 1; i <= W; i++) cu[IX(i, j)] = 0.5 * (v[IX(i + 1, j)] - v[IX(i - 1, j)] - u[IX(i, j + 1)] + u[IX(i, j - 1)]);
    for (let j = 2; j < H; j++) for (let i = 2; i < W; i++) {
      const nx = 0.5 * (Math.abs(cu[IX(i + 1, j)]) - Math.abs(cu[IX(i - 1, j)])), ny = 0.5 * (Math.abs(cu[IX(i, j + 1)]) - Math.abs(cu[IX(i, j - 1)])), l = Math.hypot(nx, ny) + 1e-5, w = cu[IX(i, j)];
      u[IX(i, j)] += dt * e * (ny / l) * w;
      v[IX(i, j)] -= dt * e * (nx / l) * w;
    }
  }
  function splat(x, y, fx, fy, rad, amt, col) {
    const r2 = rad * rad, x0 = Math.max(1, Math.floor(x - rad * 2)), x1 = Math.min(W, Math.ceil(x + rad * 2)), y0 = Math.max(1, Math.floor(y - rad * 2)), y1 = Math.min(H, Math.ceil(y + rad * 2));
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
      const k = Math.exp(-((i - x) ** 2 + (j - y) ** 2) / r2), q = IX(i, j);
      u[q] += fx * k;
      v[q] += fy * k;
      if (amt) {
        R[q] = Math.min(1.6, R[q] + col[0] * amt * k);
        G[q] = Math.min(1.6, G[q] + col[1] * amt * k);
        B[q] = Math.min(1.6, B[q] + col[2] * amt * k);
      }
    }
  }
  function step(dt, T) {
    const s = dt * 30;
    if (T - lastMove > 3 && !reduce) {
      for (let k = 0; k < 2; k++) {
        const a = T * 0.35 + k * Math.PI, x = W * (0.5 + 0.3 * Math.cos(a)), y = H * (0.5 + 0.28 * Math.sin(a * 1.3)), col = hsv((hue + k * 0.5 + T * 0.02) % 1, 0.75, 1);
        splat(x, y, -Math.sin(a) * 1.2, Math.cos(a * 1.3) * 1, 2.2, 0.05, col);
      }
    }
    vort(s, 0.12);
    project();
    u0.set(u);
    v0.set(v);
    advect(1, u, u0, u0, v0, s);
    advect(2, v, v0, u0, v0, s);
    project();
    R0.set(R);
    G0.set(G);
    B0.set(B);
    advect(0, R, R0, u, v, s);
    advect(0, G, G0, u, v, s);
    advect(0, B, B0, u, v, s);
    const fade = Math.pow(0.991, s), drag = Math.pow(0.995, s);
    for (let q = 0; q < N; q++) {
      R[q] *= fade;
      G[q] *= fade;
      B[q] *= fade;
      u[q] *= drag;
      v[q] *= drag;
    }
  }
  function frame(t, dt) {
    if (!t0) t0 = t;
    const T = t - t0;
    lastT = t;
    step(dt, T);
    S.clear();
    const cols = S.cols, rows = S.rows, fx = W / cols, fy = H / rows;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const gx = (x + 0.5) * fx + 0.5, gy = (y + 0.5) * fy + 0.5, i0 = Math.max(0, Math.min(W, gx | 0)), j0 = Math.max(0, Math.min(H, gy | 0)), a = gx - i0, b = gy - j0;
      const sam = (f) => (1 - a) * ((1 - b) * f[IX(i0, j0)] + b * f[IX(i0, j0 + 1)]) + a * ((1 - b) * f[IX(i0 + 1, j0)] + b * f[IX(i0 + 1, j0 + 1)]);
      const r = sam(R), g = sam(G), bb = sam(B), m = Math.max(r, g, bb);
      if (m < 0.02) continue;
      const vx = sam(u), vy = sam(v), sp = Math.hypot(vx, vy);
      let ch;
      const I = Math.pow(Math.min(1, m * 2.4), 0.55);
      if (m > 0.85) ch = WORD[(x + y * 3) % WORD.length];
      else if (sp > 1.1 && I > 0.35) ch = dirChar(vx, vy);
      else ch = RAMP[Math.max(1, Math.min(RAMP.length - 1, 1 + Math.floor(I * (RAMP.length - 2))))];
      const mu = (r + g + bb) / 3, sat = 1.6, k = 255 * I / m;
      const cr = Math.max(0, mu + (r - mu) * sat), cg = Math.max(0, mu + (g - mu) * sat), cb = Math.max(0, mu + (bb - mu) * sat);
      S.put(x, y, ch, Math.min(255, cr * k + 18 * I), Math.min(255, cg * k + 18 * I), Math.min(255, cb * k + 18 * I));
    }
    if (T < 6) {
      const hint = "move to stir  .  hold to pour  .  click to burst", f = Math.min(1, T / 1, (6 - T) / 1.2) * 110;
      S.text(Math.max(0, cols - hint.length >> 1), rows - 2, hint, f, f, f * 1.1);
    }
    S.flush(0.6);
  }
  const toGrid = (e) => {
    const c = S.at(e);
    return [c.x / S.cols * W + 0.5, c.y / S.rows * H + 0.5];
  };
  host.addEventListener("pointermove", (e) => {
    const [x, y] = toGrid(e), now = performance.now() / 1e3;
    if (ptr) {
      const dx = x - ptr[0], dy = y - ptr[1], m = Math.hypot(dx, dy);
      if (m > 0) {
        hue = (hue + m * 4e-3) % 1;
        splat(x, y, dx * 1.6, dy * 1.6, pdown ? 2.6 : 1.8, pdown ? 0.5 : 0.18, hsv(hue, 0.8, 1));
      }
    }
    ptr = [x, y];
    lastMove = now - t0;
  });
  host.addEventListener("pointerleave", () => {
    ptr = null;
    pdown = false;
  });
  host.addEventListener("pointerdown", (e) => {
    pdown = true;
    const [x, y] = toGrid(e);
    hue = (hue + 0.13) % 1;
    const col = hsv(hue, 0.85, 1);
    for (let k = 0; k < 10; k++) {
      const a = k / 10 * 6.283;
      splat(x + Math.cos(a) * 1.5, y + Math.sin(a) * 1.5, Math.cos(a) * 5, Math.sin(a) * 5, 1.6, 0.45, col);
    }
    lastMove = performance.now() / 1e3 - t0;
  });
  host.addEventListener("pointerup", () => {
    pdown = false;
  });
  const ctl = run(host, S, { frame, resize });
  if (/fielddebug/.test(location.search)) host.__fluid = { S, sim: (sec) => {
    for (let i = 0; i < sec * 30; i++) frame((lastT || performance.now() / 1e3) + 1 / 30, 1 / 30);
  }, splat: (x, y, fx, fy) => splat(x * W, y * H, fx, fy, 2.5, 0.8, hsv(Math.random(), 0.8, 1)) };
  return ctl;
}
export {
  mount
};
