const RAMP = ":;-=+*o%#&@", EDGES = "-\\|/", GLITCH = "01<>{}[]#$%&*+=?!ABXZ";
const CHARS = [...new Set(RAMP + EDGES + GLITCH)];
const edgeIdx = (gx, gy) => {
  const a = ((Math.atan2(gy, gx) * 180 / Math.PI + 90) % 180 + 180) % 180;
  return a < 22.5 || a >= 157.5 ? 0 : a < 67.5 ? 1 : a < 112.5 ? 2 : 3;
};
function mount(host, clip) {
  const [sx, sy, sw, sh] = clip.crop, iar = sw / sh, S = 2, SY = 4;
  const vid = document.createElement("video");
  vid.src = clip.src;
  vid.playsInline = true;
  vid.preload = "auto";
  vid.loop = true;
  const cv = document.createElement("canvas");
  cv.className = "ks-aimg-cv ks-vid-cv";
  cv.setAttribute("aria-hidden", "true");
  host.appendChild(cv);
  const ui = document.createElement("div");
  ui.className = "ks-vbar";
  ui.innerHTML = `<i class="ks-vprog"><b></b></i><span class="ks-vcredit">${clip.credit}</span>
    <button type="button" class="ks-vbtn" data-v="play" aria-label="Pause">PAUSE</button><button type="button" class="ks-vbtn" data-v="snd" aria-label="Sound">SOUND ON</button>`;
  host.appendChild(ui);
  const bPlay = ui.querySelector("[data-v=play]"), bSnd = ui.querySelector("[data-v=snd]"), prog = ui.querySelector(".ks-vprog b");
  const g = cv.getContext("2d"), rd = document.createElement("canvas"), rg = rd.getContext("2d", { willReadFrequently: true });
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const RI = [...RAMP].map((ch) => CHARS.indexOf(ch)), EI = [...EDGES].map((ch) => CHARS.indexOf(ch)), GI = [...GLITCH].map((ch) => CHARS.indexOf(ch));
  let BW = 0, BH = 0, cols = 0, rows = 0, cw = 0, chh = 0, ox = 0, oy = 0, seed = null, stamps = null, img = null, cells = null, lum = null, t0 = 0, raf = 0, vis = true, want = true, lastVT = -1, intro = reduce ? 1 : 0;
  function layout() {
    const d = Math.min(devicePixelRatio || 1, 2), W = host.clientWidth, H = host.clientHeight;
    if (!W || !H) return false;
    BW = Math.round(W * d);
    BH = Math.round(H * d);
    cv.width = BW;
    cv.height = BH;
    cv.style.width = W + "px";
    cv.style.height = H + "px";
    cw = Math.max(2, Math.round(3 * d));
    chh = Math.round(cw * 1.8);
    let w = BW, h = BW / iar;
    if (h > BH) {
      h = BH;
      w = BH * iar;
    }
    cols = Math.floor(w / cw);
    rows = Math.floor(h / chh);
    ox = Math.floor((BW - cols * cw) / 2);
    oy = Math.floor((BH - rows * chh) / 2);
    rd.width = cols * S;
    rd.height = rows * SY;
    seed = new Float32Array(cols * rows);
    for (let i = 0; i < seed.length; i++) seed[i] = Math.random() * 0.8 + (i / cols | 0) / rows * 0.2;
    cells = new Float32Array(cols * rows * 4);
    lum = new Float32Array(cols * rows);
    const sc = document.createElement("canvas");
    sc.width = cw;
    sc.height = chh;
    const sg = sc.getContext("2d", { willReadFrequently: true });
    sg.font = `700 ${chh * 1.12}px Consolas,"Courier New",monospace`;
    sg.textAlign = "center";
    sg.textBaseline = "middle";
    sg.fillStyle = "#fff";
    stamps = CHARS.map((ch) => {
      sg.clearRect(0, 0, cw, chh);
      sg.fillText(ch, cw / 2, chh / 2 + chh * 0.04);
      const dd = sg.getImageData(0, 0, cw, chh).data, m = new Float32Array(cw * chh);
      for (let i = 0; i < m.length; i++) m[i] = Math.min(1, dd[i * 4 + 3] / 255 * 1.25);
      return m;
    });
    img = g.createImageData(BW, BH);
    for (let i = 3; i < img.data.length; i += 4) img.data[i] = 255;
    lastVT = -1;
    return true;
  }
  function stamp(buf, x, y, gi, r, gg, b) {
    const m = stamps[gi], x0 = ox + x * cw, y0 = oy + y * chh;
    for (let j = 0; j < chh; j++) {
      let p = ((y0 + j) * BW + x0) * 4, q = j * cw;
      for (let i = 0; i < cw; i++, p += 4, q++) {
        const a = m[q];
        buf[p] = r * a;
        buf[p + 1] = gg * a;
        buf[p + 2] = b * a;
      }
    }
  }
  function render(p) {
    rg.drawImage(vid, sx, sy, sw, sh, 0, 0, rd.width, rd.height);
    const d = rg.getImageData(0, 0, rd.width, rd.height).data, rw = rd.width, n = S * SY;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      let r = 0, gg = 0, b = 0;
      for (let j = 0; j < SY; j++) {
        let q = ((y * SY + j) * rw + x * S) * 4;
        for (let i = 0; i < S; i++, q += 4) {
          r += d[q];
          gg += d[q + 1];
          b += d[q + 2];
        }
      }
      const c = y * cols + x, o = c * 4;
      r /= n;
      gg /= n;
      b /= n;
      cells[o] = r;
      cells[o + 1] = gg;
      cells[o + 2] = b;
      cells[o + 3] = Math.max(r, gg, b) / 255;
      lum[c] = (0.3 * r + 0.59 * gg + 0.11 * b) / 255;
    }
    const buf = img.data, L = (x, y) => x < 0 || y < 0 || x >= cols || y >= rows ? 0 : lum[y * cols + x];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const c = y * cols + x, o = c * 4;
      if (p < 1 && p < seed[c] - 0.3) {
        stamp(buf, x, y, 0, 0, 0, 0);
        continue;
      }
      let gi;
      const gx = L(x + 1, y) - L(x - 1, y), gy = L(x, y + 1) - L(x, y - 1);
      if (p < 1 && p < seed[c]) gi = GI[Math.random() * GI.length | 0];
      else gi = Math.hypot(gx, gy) > 0.22 && lum[c] > 0.12 ? EI[edgeIdx(gx, gy)] : RI[Math.min(RAMP.length - 1, Math.round(Math.pow(cells[o + 3], 0.8) * (RAMP.length - 1)))];
      stamp(buf, x, y, gi, Math.min(255, cells[o] * 1.25 + 6), Math.min(255, cells[o + 1] * 1.25 + 6), Math.min(255, cells[o + 2] * 1.25 + 6));
    }
    g.putImageData(img, 0, 0);
  }
  const shown = () => cv.isConnected && !!host.offsetParent && vis && !document.hidden;
  function frame(now) {
    raf = 0;
    if (!cv.isConnected) {
      vid.pause();
      vid.removeAttribute("src");
      vid.load();
      return;
    }
    if (!shown()) {
      vid.pause();
      return;
    }
    if (want && vid.paused) vid.play().catch(() => {
    });
    if (!t0) t0 = now;
    if (intro < 1) intro = Math.min(1, (now - t0) / 1200);
    if (vid.readyState >= 2 && (vid.currentTime !== lastVT || intro < 1)) {
      lastVT = vid.currentTime;
      render(intro);
    }
    if (vid.duration) prog.style.width = (vid.currentTime / vid.duration * 100).toFixed(2) + "%";
    raf = requestAnimationFrame(frame);
  }
  const kick = () => {
    if (!raf && cv.isConnected) raf = requestAnimationFrame(frame);
  };
  const sync = () => {
    bPlay.textContent = want ? "PAUSE" : "PLAY";
    bPlay.setAttribute("aria-label", want ? "Pause" : "Play");
    bSnd.textContent = vid.muted ? "SOUND OFF" : "SOUND ON";
    bSnd.classList.toggle("is-off", vid.muted);
  };
  vid.play().catch(() => {
    vid.muted = true;
    sync();
    return vid.play();
  }).catch(() => {
  });
  cv.addEventListener("click", () => {
    want = !want;
    if (want) vid.play().catch(() => {
    });
    else vid.pause();
    sync();
    kick();
  });
  bPlay.addEventListener("click", () => {
    want = !want;
    if (want) vid.play().catch(() => {
    });
    else vid.pause();
    sync();
    kick();
  });
  bSnd.addEventListener("click", () => {
    vid.muted = !vid.muted;
    if (want && vid.paused) vid.play().catch(() => {
    });
    sync();
  });
  ui.querySelector(".ks-vprog").addEventListener("click", (e) => {
    if (!vid.duration) return;
    const b = e.currentTarget.getBoundingClientRect();
    vid.currentTime = (e.clientX - b.left) / b.width * vid.duration;
    kick();
  });
  vid.addEventListener("loadeddata", kick);
  sync();
  if (layout()) kick();
  if (window.ResizeObserver) {
    let lw = host.clientWidth, lh = host.clientHeight;
    new ResizeObserver(() => {
      if (!cv.isConnected) return;
      const w = host.clientWidth, h = host.clientHeight;
      if (!w || !h || w === lw && h === lh) return;
      lw = w;
      lh = h;
      if (layout()) kick();
    }).observe(host);
  }
  if (window.IntersectionObserver) new IntersectionObserver((es) => {
    vis = es[es.length - 1].isIntersecting;
    if (vis) kick();
  }).observe(host);
  const win = host.closest(".aero-win");
  if (win && window.MutationObserver) new MutationObserver(() => {
    if (!win.isConnected) {
      vid.pause();
      return;
    }
    if (win.hidden) vid.pause();
    else kick();
  }).observe(win, { attributes: true, attributeFilter: ["hidden"] });
  win?.querySelector("[data-act=close]")?.addEventListener("click", () => vid.pause());
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) kick();
  });
  if (/fielddebug/.test(location.search)) host.__video = { cv, vid, render: () => render(1) };
}
export {
  mount
};
