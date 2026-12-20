// Over a poster that opens large, a mark comes up at the pointer and follows it. The browser's own pointer stays. The
// mark is drawn outside the page's root (a fixed layer, PointerMark.tsx); this moves it and decides when it shows: only
// with a mouse (not on touch screens), only while the page moves (not with "reduce motion"), and only over things marked
// [data-cur].
//
// History: 2026-11-14 a filled chip that said "View", then an outline of the logo's O with a plus (neither pleased), then
// a thin ring after the one on counter-digital.jp. 2026-12-20 the user asked for a mark that uses the logo's own shape,
// as brands do.
//
// TRIAL (2026-12-20, the user is choosing): three marks, one shown — ?cur=logo | o | ring in the address says which, and
// the choice holds for the visit ("logo" when nothing is said). When the choice is made the other two go.
//   logo  a small solid copy of the whole mark beside the pointer (to its right, a little below; on the other side
//         where the window ends). It keeps close to the pointer: there in 0.06 s.
//   o     the logo's O as a hairline frame round the pointer, there in a fifth of a second
//   ring  the ring: a circle round the pointer, there in a fifth of a second (theirs: gsap.quickTo, .2 s, power2.out)
const MARKS = {
  logo: { T: 0.06, at: [18, 12] },
  o: { T: 0.2, k: 0.66 },
  ring: { T: 0.2 },
};
export default function pointerMotion({ root, on, X }) {
  const el = document.querySelector('.cur');
  const fine = !!window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (!el || !fine) return;
  // (trial) which mark
  let v = 'logo';
  try {
    const q = new URLSearchParams(window.location.search).get('cur');
    if (q && MARKS[q]) window.sessionStorage.setItem('abo-cur', q);
    v = window.sessionStorage.getItem('abo-cur') || v;
  } catch (e) { /* no storage: the default */ }
  if (!MARKS[v]) v = 'logo';
  el.setAttribute('data-v', v);
  const M = MARKS[v];
  const ring = el.querySelector('.cur-o[data-k="' + v + '"]');
  if (!ring) return;
  // Hairlines as fine as the page's own (a border is one screen dot wide until the screen has two dots to a pixel), and
  // the frame on whole screen dots — its height an even number of them, its place a whole number — so that its level
  // lines are as crisp as its leaning ones on a screen scaled 125, 150 or 175 %.
  const dpr = window.devicePixelRatio || 1, sn = (n) => Math.round(n * dpr) / dpr;
  el.style.setProperty('--hl', (Math.max(1, Math.floor(dpr)) / dpr) + 'px');
  let W = 0, mw = 0, mh = 0;
  const size = () => {
    if (W === window.innerWidth) return;
    W = window.innerWidth; mw = 0;
    // (the frame: 0.66 of what the ring measures — an eighth of the window, 128 to 216 px)
    if (M.k) el.style.setProperty('--h', (Math.round(Math.max(128, Math.min(216, W * 0.125)) * M.k * dpr / 2) * 2 / dpr) + 'px');
  };
  // where the pointer is (tx, ty), where the mark is (x, y), and the move it is making: from (fx, fy), begun at t0;
  // now: the time of the last frame (the engine's clock, in seconds). (ax, ay): where the mark sits from the pointer
  let tx = 0, ty = 0, x = 0, y = 0, fx = 0, fy = 0, t0 = 0, now = 0, seen = false, inside = true, target = null, n = 0;
  let ax = 0, ay = 0, left = false, up = false;
  const side = () => {
    if (!M.at) return;
    if (!mw) { const b = ring.firstElementChild.getBoundingClientRect(); mw = b.width; mh = b.height; }
    // to the pointer's right, a little below; where the window ends, on the other side of it. (It comes back only
    // when there is room to spare — 24 px — so that it does not flicker from side to side at the edge.)
    const rx = window.innerWidth - 10 - (tx + M.at[0] + mw), ry = window.innerHeight - 8 - (ty + M.at[1] + mh);
    left = left ? rx < 24 : rx < 0; up = up ? ry < 24 : ry < 0;
    ax = left ? -(mw + 10) : M.at[0];
    ay = up ? -(mh + 8) : M.at[1];
  };
  const set = (t) => {
    if (t === target) return;
    target = t;
    if (t) {
      // the glow that leaves the frame: white on a blue part of the page, blue on a white one
      el.setAttribute('data-tone', t.closest('.b-lu, .m1-nums, [data-tone="dark"]') ? 'dark' : 'light');
      el.classList.add('on');
    } else el.classList.remove('on');
  };
  on(window, 'mousemove', (e) => {
    tx = e.clientX; ty = e.clientY;
    side();
    // (the first move, and the first one after the pointer was outside the window: the mark is put there, it does not
    // fly in from where it was)
    if (!seen || !inside) { seen = true; x = tx + ax; y = ty + ay; }
    inside = true;
    // every move of the hand starts the mark's move again, from where the mark is now. It starts on the last frame's
    // time, not on this very moment: a move arrives just before a frame, and counted from the move itself the mark
    // would get next to nowhere by that frame — it would hang far behind a hand that keeps moving
    fx = x; fy = y; t0 = now;
  });
  on(document.documentElement, 'mouseleave', () => { inside = false; set(null); });
  on(window, 'blur', () => set(null));
  X.frame = (c) => {
    now = c.t;
    size();
    if (!seen) return;
    // what is under the pointer changes without the pointer moving too (the page scrolls, the lineup's row moves on)
    if (inside && (n++ & 1) === 0) {
      const hit = document.elementFromPoint(tx, ty);
      set(hit && root.contains(hit) ? hit.closest('[data-cur]') : null);
    }
    // there in T seconds, slowing down
    const q = Math.min(1, (now - t0) / M.T), e = 1 - (1 - q) * (1 - q);
    x = fx + (tx + ax - fx) * e; y = fy + (ty + ay - fy) * e;
    ring.style.transform = 'translate3d(' + sn(x).toFixed(3) + 'px,' + sn(y).toFixed(3) + 'px,0)';
  };
  X.stop = () => {
    el.classList.remove('on');
    target = null;
  };
}
