const RAMP = " .:;=+*xo%#&@";
const GLITCH = "01<>{}[]#$%&*+=?!/\\|ABXZ";
function dirChar(vx, vy) {
  const a = (Math.atan2(vy, vx) * 180 / Math.PI % 180 + 180) % 180;
  return a < 22.5 || a >= 157.5 ? "-" : a < 67.5 ? "\\" : a < 112.5 ? "|" : "/";
}
const edgeChar = (gx, gy) => dirChar(-gy, gx);
const rnd = (a) => a[Math.random() * a.length | 0];
function screen(host, { cell = 6, aspect = 1.8, font = 'Consolas,"Courier New",monospace' } = {}) {
  const cv = document.createElement("canvas");
  cv.className = "ks-aimg-cv";
  cv.setAttribute("aria-hidden", "true");
  host.appendChild(cv);
  const g = cv.getContext("2d"), s1 = document.createElement("canvas"), g1 = s1.getContext("2d"), s2 = document.createElement("canvas"), g2 = s2.getContext("2d");
  const sc = document.createElement("canvas"), sg = sc.getContext("2d", { willReadFrequently: true });
  const S = { cv, g, cell, cols: 0, rows: 0, cw: 0, chh: 0, BW: 0, BH: 0, ox: 0, oy: 0, d: 1 };
  let stamps = new Map(), img = null, buf = null, blank = null;
  S.layout = () => {
    const d = Math.min(devicePixelRatio || 1, 2), W = host.clientWidth, H = host.clientHeight;
    if (!W || !H) return false;
    S.d = d;
    S.BW = Math.round(W * d);
    S.BH = Math.round(H * d);
    cv.width = S.BW;
    cv.height = S.BH;
    cv.style.width = W + "px";
    cv.style.height = H + "px";
    S.cw = Math.max(2, Math.round(S.cell * d));
    S.chh = Math.round(S.cw * aspect);
    S.cols = Math.floor(S.BW / S.cw);
    S.rows = Math.floor(S.BH / S.chh);
    S.ox = Math.floor((S.BW - S.cols * S.cw) / 2);
    S.oy = Math.floor((S.BH - S.rows * S.chh) / 2);
    sc.width = S.cw;
    sc.height = S.chh;
    sg.font = `700 ${S.chh * 1.08}px ${font}`;
    sg.textAlign = "center";
    sg.textBaseline = "middle";
    sg.fillStyle = "#fff";
    stamps = new Map();
    img = g.createImageData(S.BW, S.BH);
    buf = img.data;
    blank = new Uint8ClampedArray(buf.length);
    for (let i = 3; i < blank.length; i += 4) blank[i] = 255;
    buf.set(blank);
    s1.width = Math.max(1, S.BW >> 2);
    s1.height = Math.max(1, S.BH >> 2);
    s2.width = Math.max(1, S.BW >> 3);
    s2.height = Math.max(1, S.BH >> 3);
    return true;
  };
  function stamp(ch) {
    let m = stamps.get(ch);
    if (m) return m;
    const cw = S.cw, chh = S.chh;
    sg.clearRect(0, 0, cw, chh);
    sg.fillText(ch, cw / 2, chh / 2 + chh * 0.04);
    const dd = sg.getImageData(0, 0, cw, chh).data;
    m = new Float32Array(cw * chh);
    for (let i = 0; i < m.length; i++) m[i] = Math.min(1, dd[i * 4 + 3] / 255 * 1.25);
    stamps.set(ch, m);
    return m;
  }
  S.clear = () => buf.set(blank);
  S.put = (x, y, ch, r, gg, b) => {
    if (x < 0 || y < 0 || x >= S.cols || y >= S.rows || ch === " " || !ch) return;
    const m = stamp(ch), cw = S.cw, chh = S.chh, BW = S.BW, x0 = S.ox + x * cw, y0 = S.oy + y * chh;
    for (let j = 0; j < chh; j++) {
      let p = ((y0 + j) * BW + x0) * 4, q = j * cw;
      for (let i = 0; i < cw; i++, p += 4, q++) {
        const a = m[q];
        buf[p] = r * a;
        buf[p + 1] = gg * a;
        buf[p + 2] = b * a;
      }
    }
  };
  S.text = (x, y, str, r, gg, b) => {
    for (let i = 0; i < str.length; i++) S.put(x + i, y, str[i], r, gg, b);
  };
  S.flush = (glow = 0) => {
    g.globalCompositeOperation = "source-over";
    g.globalAlpha = 1;
    g.putImageData(img, 0, 0);
    if (!glow) return;
    g1.imageSmoothingQuality = "high";
    g1.clearRect(0, 0, s1.width, s1.height);
    g1.drawImage(cv, 0, 0, s1.width, s1.height);
    g2.imageSmoothingQuality = "high";
    g2.clearRect(0, 0, s2.width, s2.height);
    g2.drawImage(s1, 0, 0, s2.width, s2.height);
    g.globalCompositeOperation = "lighter";
    g.imageSmoothingEnabled = true;
    g.globalAlpha = glow;
    g.drawImage(s1, 0, 0, S.BW, S.BH);
    g.globalAlpha = glow * 0.8;
    g.drawImage(s2, 0, 0, S.BW, S.BH);
    g.globalCompositeOperation = "source-over";
    g.globalAlpha = 1;
  };
  S.at = (e) => {
    const b = cv.getBoundingClientRect(), px = (e.clientX - b.left) * S.BW / b.width, py = (e.clientY - b.top) * S.BH / b.height;
    return { x: (px - S.ox) / S.cw, y: (py - S.oy) / S.chh, px, py };
  };
  return S;
}
function run(host, S, { frame, resize, hide, fps = 30 }) {
  let raf = 0, vis = true, last = 0, hidden = false;
  const shown = () => S.cv.isConnected && !!host.offsetParent && vis && !document.hidden;
  const off = (closed) => {
    if (!hidden || closed) {
      hidden = true;
      hide && hide(!!closed);
    }
  };
  function tick(now) {
    raf = 0;
    if (!S.cv.isConnected) {
      off(true);
      return;
    }
    if (!shown()) {
      off(false);
      return;
    }
    hidden = false;
    if (!last || now - last >= 1e3 / fps - 3) {
      const dt = last ? Math.min(0.1, (now - last) / 1e3) : 1 / fps;
      last = now;
      frame(now / 1e3, dt);
    }
    raf = requestAnimationFrame(tick);
  }
  const kick = () => {
    if (!raf && S.cv.isConnected) {
      last = 0;
      raf = requestAnimationFrame(tick);
    }
  };
  if (window.ResizeObserver) {
    let lw = host.clientWidth, lh = host.clientHeight;
    new ResizeObserver(() => {
      if (!S.cv.isConnected) return;
      const w = host.clientWidth, h = host.clientHeight;
      if (!w || !h || w === lw && h === lh && S.cols) return;
      lw = w;
      lh = h;
      if (S.layout()) {
        resize && resize();
        kick();
      }
    }).observe(host);
  }
  if (window.IntersectionObserver) new IntersectionObserver((es) => {
    vis = es[es.length - 1].isIntersecting;
    if (vis) kick();
  }).observe(host);
  const win = host.closest(".aero-win");
  if (win && window.MutationObserver) new MutationObserver(() => {
    if (win.hidden) off(false);
    else kick();
  }).observe(win, { attributes: true, attributeFilter: ["hidden"] });
  win?.querySelector("[data-act=close]")?.addEventListener("click", () => off(true));
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) kick();
  });
  if (S.layout()) {
    resize && resize();
    kick();
  }
  return { kick };
}
export {
  GLITCH,
  RAMP,
  dirChar,
  edgeChar,
  rnd,
  run,
  screen
};
