import { screen, run, RAMP, GLITCH, edgeChar, rnd } from "./ascii-core.js";
const MSG = "let it bloom", LET = "letitbloom";
const L = (() => {
  const v = [-0.45, 0.75, -0.5], m = Math.hypot(...v);
  return v.map((x) => x / m);
})();
const GROUND = -1.3, D = 4.4, PITCH = 0.2, MAX = 4;
const nrm = (v) => {
  const m = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / m, v[1] / m, v[2] / m];
};
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const sm = (x) => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
const lit = (c, n) => {
  const k = 0.24 + 0.9 * Math.abs(n[0] * L[0] + n[1] * L[1] + n[2] * L[2]);
  return [c[0] * k, c[1] * k, c[2] * k];
};
function build() {
  const pts = [], H = 1.12 + Math.random() * 0.32, lean = (Math.random() - 0.5) * 0.14, UP = [0, 1, 0];
  const push = (p0, p1, n0, n1, c, stem) => pts.push({ p0, p1, c0: lit(c, n0), c1: lit(c, n1), stem });
  for (let i = 0; i <= 80; i++) {
    const s = i / 80, y = s * H, x = lean * s * s * H;
    for (let k = 0; k < 6; k++) {
      const a = k / 6 * 6.283 + i * 0.5, R = 0.024 * (1 - 0.35 * s), n2 = [Math.cos(a), 0, Math.sin(a)], p = [x + R * n2[0], y, R * n2[2]];
      push(p, p, n2, n2, [62, 128, 52], s);
    }
  }
  const top = [lean * H, H, 0], nF = 6 + (Math.random() * 2 | 0);
  for (let f = 0; f < nF; f++) {
    const ph = f / nF * 6.283 + Math.random() * 0.35, tilt = 0.3 + Math.random() * 0.3;
    const d1 = nrm([Math.cos(tilt) * Math.cos(ph), Math.sin(tilt), Math.cos(tilt) * Math.sin(ph)]), d0 = nrm(lerp3(UP, d1, 0.28));
    const b1 = add(top, d1, 0.11), b0 = add(top, d0, 0.03);
    for (let i = 0; i < 8; i++) {
      const s = i / 8;
      push(add(top, d0, 0.03 * s), add(top, d1, 0.11 * s), d0, d1, [90, 110, 50], void 0);
    }
    const fr = (d) => {
      const side = nrm(cross(UP, d)), up2 = cross(d, side);
      return [side, up2];
    };
    const [s0, u0] = fr(d0), [s1, u1] = fr(d1);
    for (let p = 0; p < 6; p++) {
      const ps = p / 6 * 6.283 + Math.random() * 0.25, e0 = add(lerp3([0, 0, 0], s0, Math.cos(ps)), u0, Math.sin(ps)), e1 = add(lerp3([0, 0, 0], s1, Math.cos(ps)), u1, Math.sin(ps));
      const k0 = nrm(cross(d0, e0)), k1 = nrm(cross(d1, e1)), Lp = 0.4 + Math.random() * 0.08, curl = 2.3 + Math.random() * 0.6;
      let q0 = b0.slice(), q1 = b1.slice();
      const SN = 30;
      for (let i = 0; i <= SN; i++) {
        const s = i / SN;
        const a0 = 0.06 + 0.12 * s, a1 = 0.5 + curl * s, T0 = add(lerp3([0, 0, 0], d0, Math.cos(a0)), e0, Math.sin(a0)), T1 = add(lerp3([0, 0, 0], d1, Math.cos(a1)), e1, Math.sin(a1));
        const N0 = cross(T0, k0), N1 = cross(T1, k1), w = Math.pow(Math.sin(Math.PI * Math.min(1, s * 1.1)), 0.6) * (1 - 0.3 * s);
        const col = [205 + 30 * s, 22 + 34 * s, 34 + 26 * s];
        for (let u = -3; u <= 3; u++) {
          const uu = u / 3, wave = 0.012 * Math.sin(s * 20 + uu * 3);
          const c = Math.abs(uu) < 0.34 ? [col[0] * 1.06, col[1] * 1.3, col[2] * 1.2] : col;
          push(add(add(q0, k0, uu * w * 0.028), N0, 0), add(add(q1, k1, uu * w * 0.05), N1, wave), N0, N1, c, void 0);
        }
        q0 = add(q0, T0, 0.2 / SN);
        q1 = add(q1, T1, Lp / SN);
      }
    }
    for (let p = 0; p < 6; p++) {
      const ps = (p + 0.5) / 6 * 6.283, e1 = add(lerp3([0, 0, 0], s1, Math.cos(ps)), u1, Math.sin(ps)), st = nrm(add(d1, e1, 0.35)), Ls = 0.72 + Math.random() * 0.14;
      let q0 = b0.slice(), q1 = b1.slice();
      for (let i = 0; i <= 40; i++) {
        const s = i / 40, T1 = nrm(lerp3(st, UP, Math.min(1, s * s * 1.1) * 0.85)), n2 = nrm(cross(T1, cross(UP, T1)));
        push(q0.slice(), q1.slice(), d0, i ? n2 : e1, [228, 36, 46], void 0);
        q0 = add(q0, d0, 0.1 / 40);
        q1 = add(q1, T1, Ls / 40);
      }
      for (let i = 0; i < 6; i++) {
        const j = [(Math.random() - 0.5) * 0.03, (Math.random() - 0.5) * 0.03, (Math.random() - 0.5) * 0.03];
        push(add(q0, j, 0.3), add(q1, j), UP, nrm(j), [215, 160, 70], void 0);
      }
    }
  }
  const n = pts.length, o = { n, H, lean, top, P0: new Float32Array(n * 3), P1: new Float32Array(n * 3), C0: new Float32Array(n * 3), C1: new Float32Array(n * 3), stem: new Float32Array(n), rr: new Float32Array(n * 4) };
  pts.forEach((p, i) => {
    o.P0.set(p.p0, i * 3);
    o.P1.set(p.p1, i * 3);
    o.C0.set(p.c0, i * 3);
    o.C1.set(p.c1, i * 3);
    o.stem[i] = p.stem === void 0 ? -1 : p.stem;
    o.rr[i * 4] = Math.random();
    o.rr[i * 4 + 1] = Math.random() * 2 - 1;
    o.rr[i * 4 + 2] = Math.random() * 2 - 1;
    o.rr[i * 4 + 3] = Math.random() * 2 - 1;
  });
  return o;
}
function mount(host) {
  host.style.cursor = "grab";
  const S = screen(host, { cell: 6 });
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ground = [];
  for (let i = 0; i < 1500; i++) {
    const r = Math.sqrt(Math.random()) * 2.5, a = Math.random() * 6.283;
    ground.push(r * Math.cos(a), r * Math.sin(a), Math.random());
  }
  let fno = 0, lastT = 0, lilies = [], nid = 1, yaw = -0.35, t0 = 0, now = 0, first = false, firstAt = 0, mx = -1e9, my = -1e9;
  let zb, cr, cg, cb, kind, own, lch, born, seen, gl, heads = [];
  const resize = () => {
    const n = S.cols * S.rows;
    zb = new Float32Array(n);
    cr = new Float32Array(n);
    cg = new Float32Array(n);
    cb = new Float32Array(n);
    kind = new Uint8Array(n);
    own = new Int16Array(n);
    lch = new Uint8Array(n);
    born = new Float32Array(n).fill(-9);
    seen = new Int32Array(n).fill(-99);
    gl = new Float32Array(n);
    for (let i = 0; i < n; i++) gl[i] = reduce ? 0 : 0.06 + Math.random() * 0.34;
  };
  let cy = 0, sy = 0, cp = Math.cos(PITCH), sp = Math.sin(PITCH), F = 1, CX = 0, CY = 0;
  const proj = (x, y, z, o) => {
    const x1 = x * cy - z * sy, z1 = x * sy + z * cy, y2 = y * cp + z1 * sp, z2 = -y * sp + z1 * cp + D;
    if (z2 < 0.2) return false;
    o[0] = CX + x1 * F / z2;
    o[1] = CY - y2 * F / z2;
    o[2] = z2;
    return true;
  };
  const ray = (px, py) => {
    const dx = (px - CX) / F, dy = -(py - CY) / F;
    const tr = (x, y, z) => {
      const y1 = y * cp - z * sp, z1 = y * sp + z * cp;
      return [x * cy + z1 * sy, y1, -x * sy + z1 * cy];
    };
    const o = tr(0, 0, -D), d = tr(dx, dy, 1);
    if (d[1] >= -1e-4) return null;
    const k = (GROUND - o[1]) / d[1];
    return [o[0] + d[0] * k, o[2] + d[2] * k];
  };
  const plant = (x, z) => {
    const alive = lilies.filter((l) => !l.blow);
    if (alive.length >= MAX) {
      const o = alive[0], h = heads.find((q) => q.id === o.id);
      blow(o, h ? h.x : S.BW / 2, h ? h.y : S.BH / 2);
    }
    lilies.push({ ...build(), id: nid++, x, z, rot: Math.random() * 6.283, born: now, ph: Math.random() * 6.28, a: 0, v: 0, blow: null });
  };
  const blow = (l, px, py) => {
    if (!l.blow) l.blow = { t: now, px, py };
  };
  const P = [0, 0, 0];
  function frame(t, dt) {
    if (!t0) t0 = t;
    now = t - t0;
    const T = now;
    fno++;
    lastT = t;
    if (!drag && !reduce) yaw += dt * 0.05;
    cy = Math.cos(yaw);
    sy = Math.sin(yaw);
    F = S.BH * 1.55;
    CX = S.BW / 2;
    CY = S.BH * 0.4;
    const cols = S.cols, rows = S.rows, cw = S.cw, chh = S.chh, ox = S.ox, oy = S.oy;
    zb.fill(1e9);
    kind.fill(0);
    const cellOf = (px, py) => {
      const x = Math.floor((px - ox) / cw), y = Math.floor((py - oy) / chh);
      return x < 0 || y < 0 || x >= cols || y >= rows ? -1 : y * cols + x;
    };
    for (let i = 0; i < ground.length; i += 3) {
      if (!proj(ground[i], GROUND, ground[i + 1], P)) continue;
      const c = cellOf(P[0], P[1]);
      if (c < 0 || P[2] >= zb[c]) continue;
      const k = (22 + ground[i + 2] * 22) * Math.min(1, T / 2);
      zb[c] = P[2] + 0.4;
      kind[c] = 3;
      cr[c] = k;
      cg[c] = k * 1.02;
      cb[c] = k * 1.15;
    }
    heads = [];
    for (const l of lilies) {
      const age = T - l.born, stemT = reduce ? 1 : sm(age / 1.4), b = reduce ? 1 : sm((age - 1.2) / 2.4), hs = 0.25 + 0.75 * sm(stemT * 1.15);
      const topNow = [l.lean * l.H * stemT * stemT, l.H * stemT, 0];
      const hp = [];
      proj(l.x, GROUND + l.H, l.z, hp);
      heads.push({ id: l.id, x: hp[0], y: hp[1] });
      const dxm = hp[0] - mx, dist = Math.hypot(dxm, (hp[1] - my) * 0.6), R = S.BH * 0.28, push = dist < R ? Math.sign(dxm) * Math.pow(1 - dist / R, 2) * 0.3 : 0;
      l.v += (-30 * (l.a - push) - 4 * l.v) * dt;
      l.a += l.v * dt;
      const wind = reduce ? 0 : 0.05 * Math.sin(T * 0.8 + l.ph) + 0.03 * Math.sin(T * 1.9 + l.ph * 1.3) + l.a;
      const bl = l.blow, bt = bl ? T - bl.t : 0, cR = Math.cos(l.rot), sR = Math.sin(l.rot);
      if (bl && bt > 3) continue;
      for (let i = 0; i < l.n; i++) {
        const st = l.stem[i];
        let x, y, z, c0, c1, c2, i3 = i * 3;
        if (st >= 0) {
          if (st > stemT) continue;
          x = l.P1[i3];
          y = l.P1[i3 + 1];
          z = l.P1[i3 + 2];
          c0 = l.C1[i3];
          c1 = l.C1[i3 + 1];
          c2 = l.C1[i3 + 2];
        } else {
          x = topNow[0] + (l.P0[i3] + (l.P1[i3] - l.P0[i3]) * b - l.top[0]) * hs;
          y = topNow[1] + (l.P0[i3 + 1] + (l.P1[i3 + 1] - l.P0[i3 + 1]) * b - l.top[1]) * hs;
          z = (l.P0[i3 + 2] + (l.P1[i3 + 2] - l.P0[i3 + 2]) * b) * hs;
          c0 = l.C0[i3] + (l.C1[i3] - l.C0[i3]) * b;
          c1 = l.C0[i3 + 1] + (l.C1[i3 + 1] - l.C0[i3 + 1]) * b;
          c2 = l.C0[i3 + 2] + (l.C1[i3 + 2] - l.C0[i3 + 2]) * b;
        }
        const h = y / l.H;
        x += wind * h * h * l.H;
        y -= 0.5 * wind * wind * h * h * l.H;
        let wx = l.x + x * cR - z * sR, wy = GROUND + y, wz = l.z + x * sR + z * cR, letter = false, fade = 1;
        if (bl) {
          if (!proj(wx, wy, wz, P)) continue;
          const rr = l.rr, j = i * 4, dl = Math.hypot(P[0] - bl.px, P[1] - bl.py) / S.BW * 1.3 + rr[j] * 0.3, u = bt - dl;
          if (u > 0) {
            const dirx = Math.sign(P[0] - bl.px) || 1;
            wx += (1.6 * dirx + rr[j + 1] * 0.7) * u + Math.sin(u * 3 + i) * 0.08 * u;
            wy += (0.35 + rr[j + 2] * 0.4) * u + 0.25 * u * u;
            wz += rr[j + 3] * 0.7 * u;
            letter = true;
            fade = 1 - u / 1.5;
            if (fade <= 0) continue;
          }
        }
        if (!proj(wx, wy, wz, P)) continue;
        const c = cellOf(P[0], P[1]);
        if (c < 0 || P[2] >= zb[c]) continue;
        zb[c] = P[2];
        kind[c] = letter ? 2 : 1;
        own[c] = l.id;
        cr[c] = c0 * fade;
        cg[c] = c1 * fade;
        cb[c] = c2 * fade;
        if (letter) lch[c] = i % LET.length;
      }
    }
    lilies = lilies.filter((l) => !l.blow || T - l.blow.t < 3);
    S.clear();
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const c = y * cols + x, k = kind[c];
      if (!k) continue;
      if (k !== 3) {
        if (fno - seen[c] > 12) born[c] = T;
        seen[c] = fno;
      }
      let r = cr[c], g = cg[c], b = cb[c], ch;
      if (k === 3) ch = r > 36 ? ":" : ".";
      else if (k === 2) ch = LET[lch[c]];
      else {
        const z = zb[c], zz = (xx, yy) => {
          if (xx < 0 || yy < 0 || xx >= cols || yy >= rows) return z + 1;
          const q = yy * cols + xx;
          return kind[q] === 1 ? zb[q] : z + 1;
        };
        const zl = zz(x - 1, y), zr = zz(x + 1, y), zu = zz(x, y - 1), zd = zz(x, y + 1), lum = Math.max(r, g, b) / 255;
        if (Math.max(Math.abs(zl - z), Math.abs(zr - z), Math.abs(zu - z), Math.abs(zd - z)) > 0.12) {
          ch = edgeChar(zr - zl, (zd - zu) / 1.8);
          r *= 1.15;
          g *= 1.15;
          b *= 1.15;
        } else if (lum > 0.8) {
          ch = MSG[(x + y * 5) % MSG.length];
          if (ch === " ") ch = "@";
          r = Math.min(255, r * 1.1 + 30);
          g = Math.min(255, g * 1.1 + 30);
          b = Math.min(255, b * 1.1 + 30);
        } else ch = RAMP[Math.max(1, Math.min(RAMP.length - 1, 1 + Math.floor(lum * 1.15 * (RAMP.length - 2))))];
      }
      if (k !== 3 && T - born[c] < gl[c]) {
        ch = rnd(GLITCH);
        r = Math.min(255, r + 70);
        g = Math.min(255, g + 70);
        b = Math.min(255, b + 70);
      }
      S.put(x, y, ch, Math.min(255, r), Math.min(255, g), Math.min(255, b));
    }
    const cmd = "> grow()", ty = reduce ? 99 : (T - 0.3) * 11, gone = cmd.length / 11 + 0.3 + 0.6;
    if (T < gone + 0.9) {
      const n = Math.max(0, Math.min(cmd.length, Math.floor(ty)));
      let s = cmd.slice(0, n);
      if (T > gone) s = s.replace(/./g, () => rnd(GLITCH));
      const f = T > gone + 0.35 ? Math.max(0, 1 - (T - gone - 0.35) / 0.5) : 1;
      S.text(3, 2, s, 200 * f, 220 * f, 255 * f);
      if (T < gone && (T * 2.5 | 0) % 2 === 0) S.put(3 + n, 2, "_", 200, 220, 255);
    }
    if (!first && T > gone) {
      first = true;
      firstAt = T;
      plant(0, 0.2);
    }
    if (first && T - firstAt > 4) {
      const hint = "drag to turn  .  click the ground to grow another  .  click a lily to let it go", f = Math.min(1, (T - firstAt - 4) / 1.5) * 95;
      S.text(Math.max(0, cols - hint.length >> 1), rows - 2, hint, f, f, f * 1.1);
    }
    S.flush(0.55);
  }
  let drag = false, down = null;
  host.addEventListener("pointerdown", (e) => {
    down = { x: e.clientX, y: e.clientY, yaw };
    host.setPointerCapture?.(e.pointerId);
  });
  host.addEventListener("pointermove", (e) => {
    const p = S.at(e);
    mx = p.px;
    my = p.py;
    if (down) {
      if (!drag && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) {
        drag = true;
        host.style.cursor = "grabbing";
      }
      if (drag) yaw = down.yaw + (e.clientX - down.x) * 6e-3;
    }
  });
  host.addEventListener("pointerleave", () => {
    mx = my = -1e9;
  });
  host.addEventListener("pointerup", (e) => {
    const was = drag;
    drag = false;
    down = null;
    host.style.cursor = "grab";
    if (was || !first) return;
    const p = S.at(e), x = Math.floor(p.x), y = Math.floor(p.y);
    let id = 0;
    for (let j = -1; j <= 1 && !id; j++) for (let i = -1; i <= 1 && !id; i++) {
      const xx = x + i, yy = y + j;
      if (xx < 0 || yy < 0 || xx >= S.cols || yy >= S.rows) continue;
      const c = yy * S.cols + xx;
      if (kind[c] === 1) id = own[c];
    }
    const l = id && lilies.find((q) => q.id === id && !q.blow);
    if (l) {
      blow(l, p.px, p.py);
      return;
    }
    const g = ray(p.px, p.py);
    if (!g) return;
    let [gx, gz] = g;
    const r = Math.hypot(gx, gz);
    if (r > 1.9) {
      gx *= 1.9 / r;
      gz *= 1.9 / r;
    }
    plant(gx, gz);
  });
  const ctl = run(host, S, { frame, resize });
  if (/fielddebug/.test(location.search)) host.__grow = { S, sim: (sec) => {
    for (let i = 0; i < sec * 30; i++) frame((lastT || performance.now() / 1e3) + 1 / 30, 1 / 30);
  }, lilies: () => lilies, plant, blow };
  return ctl;
}
export {
  mount
};
