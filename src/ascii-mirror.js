import { screen, run, edgeChar } from "./ascii-core.js";
const SETS = { classic: " .:-=+*#%@", blocks: " ░▒▓█", binary: "01", kiivo: "kiivo" };
function mount(host) {
  const S = screen(host, { cell: 6 });
  const vid = document.createElement("video");
  vid.playsInline = true;
  vid.muted = true;
  const rd = document.createElement("canvas"), rg = rd.getContext("2d", { willReadFrequently: true });
  const ui = document.createElement("div");
  ui.className = "ks-mirror";
  ui.innerHTML = `<div class="ks-mgate"><pre>ascii-mirror</pre><p>see yourself in characters.</p>
      <button type="button" class="ks-vbtn" data-m="on">TURN ON CAMERA</button>
      <small>your camera stays on this computer. nothing is uploaded or saved.</small><em class="ks-merr"></em></div>
    <div class="ks-vbar ks-mbar" hidden>
      <label>SIZE <input type="range" min="3" max="14" step="1" value="6" data-m="size"></label>
      <label>CHARS <select data-m="set"><option>classic</option><option>blocks</option><option>binary</option><option>kiivo</option></select></label>
      <label>COLOUR <select data-m="col"><option>colour</option><option>green</option><option>mono</option></select></label>
      <span class="ks-mgap"></span>
      <button type="button" class="ks-vbtn" data-m="snap">SNAPSHOT</button><button type="button" class="ks-vbtn" data-m="off">CAMERA OFF</button></div>`;
  host.appendChild(ui);
  const $ = (s) => ui.querySelector(s), gate = $(".ks-mgate"), bar = $(".ks-mbar"), err = $(".ks-merr");
  let stream = null, want = false, starting = false, set = "classic", mode = "colour", lum = null, col = null;
  const resize = () => {
    rd.width = S.cols * 2;
    rd.height = S.rows * 4;
    lum = new Float32Array(S.cols * S.rows);
    col = new Float32Array(S.cols * S.rows * 3);
  };
  async function start() {
    if (stream || starting) return;
    starting = true;
    err.textContent = "";
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 960 }, height: { ideal: 540 }, facingMode: "user" }, audio: false });
      if (!want || !S.cv.isConnected) {
        stop();
        return;
      }
      vid.srcObject = stream;
      await vid.play();
      gate.hidden = true;
      bar.hidden = false;
      ctl.kick();
    } catch (e) {
      want = false;
      err.textContent = e && e.name === "NotAllowedError" ? "camera permission was declined." : "no camera available.";
      gate.hidden = false;
      bar.hidden = true;
    } finally {
      starting = false;
    }
  }
  function stop() {
    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
      stream = null;
    }
    vid.srcObject = null;
  }
  function frame(t) {
    if (want && !stream) {
      start();
    }
    S.clear();
    if (!stream || vid.readyState < 2) {
      S.flush();
      return;
    }
    const cols = S.cols, rows = S.rows, vw = vid.videoWidth, vh = vid.videoHeight;
    if (!vw) return;
    const ar = cols * S.cw / (rows * S.chh);
    let sw = vw, sh = vw / ar;
    if (sh > vh) {
      sh = vh;
      sw = vh * ar;
    }
    const sx = (vw - sw) / 2, sy = (vh - sh) / 2;
    rg.setTransform(-1, 0, 0, 1, rd.width, 0);
    rg.drawImage(vid, sx, sy, sw, sh, 0, 0, rd.width, rd.height);
    rg.setTransform(1, 0, 0, 1, 0, 0);
    const d = rg.getImageData(0, 0, rd.width, rd.height).data, rw = rd.width;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      let r = 0, g = 0, b = 0;
      for (let j = 0; j < 4; j++) {
        let q = ((y * 4 + j) * rw + x * 2) * 4;
        for (let i = 0; i < 2; i++, q += 4) {
          r += d[q];
          g += d[q + 1];
          b += d[q + 2];
        }
      }
      const c = y * cols + x;
      r /= 8;
      g /= 8;
      b /= 8;
      col[c * 3] = r;
      col[c * 3 + 1] = g;
      col[c * 3 + 2] = b;
      lum[c] = Math.max(0, Math.min(1, ((0.3 * r + 0.59 * g + 0.11 * b) / 255 - 0.06) * 1.25));
    }
    const chars = SETS[set], L = (xx, yy) => xx < 0 || yy < 0 || xx >= cols || yy >= rows ? 0 : lum[yy * cols + xx], tick = t * 6 | 0;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const c = y * cols + x, v = lum[c];
      let ch;
      if (set === "classic") {
        const gx = L(x + 1, y) - L(x - 1, y), gy = L(x, y + 1) - L(x, y - 1);
        ch = Math.hypot(gx, gy) > 0.28 && v > 0.15 ? edgeChar(gx, gy / 1.8) : chars[Math.min(chars.length - 1, Math.round(v * (chars.length - 1)))];
      } else if (set === "blocks") ch = chars[Math.min(chars.length - 1, Math.round(v * (chars.length - 1)))];
      else if (v < 0.08) continue;
      else if (set === "binary") ch = x * 7 + y * 13 + (x * y + tick >> 3) & 1 ? "1" : "0";
      else ch = chars[(x + y * 2) % chars.length];
      const k = set === "binary" || set === "kiivo" ? 0.35 + v * 0.9 : 1;
      let r, g, b;
      if (mode === "colour") {
        r = col[c * 3] * 1.2 * k + 8;
        g = col[c * 3 + 1] * 1.2 * k + 8;
        b = col[c * 3 + 2] * 1.2 * k + 8;
      } else if (mode === "green") {
        r = v * 60 * k;
        g = (60 + v * 195) * k;
        b = v * 90 * k;
      } else {
        r = g = b = (50 + v * 205) * k;
      }
      S.put(x, y, ch, Math.min(255, r), Math.min(255, g), Math.min(255, b));
    }
    S.flush(mode === "green" ? 0.5 : 0.3);
  }
  $("[data-m=on]").addEventListener("click", () => {
    want = true;
    start();
  });
  $("[data-m=off]").addEventListener("click", () => {
    want = false;
    stop();
    gate.hidden = false;
    bar.hidden = true;
    S.clear();
    S.flush();
  });
  $("[data-m=size]").addEventListener("input", (e) => {
    S.cell = +e.target.value;
    if (S.layout()) resize();
  });
  $("[data-m=set]").addEventListener("change", (e) => {
    set = e.target.value;
  });
  $("[data-m=col]").addEventListener("change", (e) => {
    mode = e.target.value;
  });
  $("[data-m=snap]").addEventListener("click", () => S.cv.toBlob((b) => {
    if (!b) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(b);
    a.download = "kiivo-ascii-mirror.png";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4e3);
  }, "image/png"));
  const ctl = run(host, S, { frame, resize, hide: () => stop() });
  if (/fielddebug/.test(location.search)) host.__mirror = { S, vid, frame: () => frame(performance.now() / 1e3) };
  return ctl;
}
export {
  mount
};
