"use client";
// A poster seen large (user, 2026-11-14). The posters of the Works wall and of the main page's lineup are the heart of
// the site: pressed, one opens on the blue sheet of the phone menu, whole and in its own colours, over its channel, its
// year and its title.
// Since 2026-12-11 it stands in its row, the way album covers did on the old iPod (the user's picture: "아이팟의 앨범
// 목록 넘기는듯이 … 카드 이렇게 다라라락 있고"): the chosen poster faces the window, the others of the list it was
// opened from lean behind one another on both sides, and at a step the whole row slides by one — the next poster turns
// to the front while the one before turns away. (Before that a new poster was wiped in over the one before, which
// stayed under it for a second: where that one was the taller of the two, a strip of it showed under the new one —
// "이전포스터가 더 컸을 때 하단에 저렇게 잠깐 남았다가 사라지더라고".) The row is one number, its position, which runs
// after the chosen poster like a weight on a spring; every card's place, turn and shade follow from its distance to
// that number alone, so nothing can be left behind, and a step taken during a step simply goes on from there.
// Left and right: the keys, the two buttons, a press on a poster at the side, a drag or a swipe along the row (the row
// follows the hand and can be thrown), the wheel. Escape, the cross, the browser's Back, or a press beside the posters
// close it.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import CmsImg from "./CmsImg";
import { Cross } from "./parts";
import { hygraphSrcSet, optimizeHygraphImage } from "./data";
import { VIEWER, type Lang } from "./content";

export type ViewItem = { id: string; title: string; year: string; channel?: string | null; src: string; ratio?: number | null };

const WIDTHS = [800, 1200, 1600];
const STD = 1 / 1.414; // the shape most posters have (width / height)

// The row's measures — lengths in parts of the row's height (tried on a board with the site's own posters, 2026-12-11)
const TURN = 62; // how far a poster at the side is turned away, in degrees
const SIDE = 0.82; // its size next to the one in the middle
const GAP = 0.16; // from one poster at the side to the next
const G1 = 0.21; // from the edge of the poster in the middle to the middle of the first one beside it
const DEPTH = 2.6; // the eye's distance (the smaller, the stronger the perspective)
const DIM = 0.3, DIM_STEP = 0.07, DIM_MAX = 0.62; // the shade over a poster at the side, growing with its distance
const MAX_SIDE = 6; // at most this many posters stand on each side
const NEAR = 2; // the large picture is fetched for the poster in the middle and for this many on each side
const OMEGA = 10; // the spring: there in about half a second, without overshoot
const LEAD = 3.2; // with a key held down the chosen poster is never further ahead of the row than this
const FAN_AT = 0.8, FAN_FOR = 0.9, FAN_LAG = 0.045; // opening: when the row fans out from behind the poster, for how long, and each card's delay
const WHEEL = 100; // the wheel: this many px for one poster

type Geo = { W: number; H: number; w: number[]; gap: number; g1: number; per: number; reach: number; n: number };
type Drag = { id: number; x0: number; y0: number; p0: number; on: boolean; lx: number; lt: number; v: number };

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const mod = (i: number, n: number) => ((i % n) + n) % n;
/** the way from one place in the row to another, the short way round the list */
const around = (d: number, n: number) => (n > 0 ? mod(d + n / 2, n) - n / 2 : 0);
const expo = (q: number) => (q >= 1 ? 1 : q <= 0 ? 0 : 1 - Math.pow(2, -10 * q));
const ratioOf = (x?: ViewItem | null) => (x?.ratio && x.ratio > 0.3 && x.ratio < 3 ? x.ratio : STD);
/** a poster's size in a row of this height: as tall as the row, unless it is much wider than posters are */
const sizeOf = (H: number, ar: number) => { const w = Math.min(H * ar, H * 0.8); return { w, h: w / ar }; };
/** where the first poster at the side stands: G1 beside the middle one — nearer on a narrow window, so that it still shows */
const g1Of = (W: number, H: number) => clamp(W / 2 - (H * STD) / 2 - H * 0.04, H * 0.07, H * G1);
/** how many posters show on each side in a row this wide */
const reachOf = (W: number, H: number) => clamp(Math.ceil((W / 2 - (H * STD) / 2 - g1Of(W, H)) / (H * GAP)) + 1, 1, MAX_SIDE);

/** The row itself, outside React: its position, the spring, where each card stands. `cards`: the cards in the page, by
 *  their place in the list; `onMid`: called when another poster comes to stand nearest the middle. */
function createRow(cards: Map<number, HTMLElement>, onMid: (m: number) => void) {
  const S = {
    pos: 0, vel: 0, target: 0, // where the row is, how fast it moves (posters a second), where it is going
    idx: 0, // the chosen poster, counted on without wrapping (the list's own index is this modulo its length)
    mid: 0, fan: Infinity, fanAt: 0, // fan: seconds since the row began to fan out after opening (Infinity: done)
    raf: 0, last: 0, on: false, still: false, // still: "reduce motion" — no travel, the row is where it goes at once
    drag: null as Drag | null, noClick: 0, snap: 0,
    geo: null as Geo | null,
    root: null as HTMLElement | null, // the viewer: it carries "rest" while the row stands still, "drag" while a hand has it
    step: (() => {}) as (d: number) => void, // tells the page that the chosen poster changed
  };
  const place = () => {
    const g = S.geo;
    if (!g || !g.n) return;
    const n = g.n, pos = S.pos, i0 = Math.floor(pos), f = pos - i0;
    // the width of the poster in the middle (between two posters: between their widths)
    const wa = g.w[mod(i0, n)], wb = g.w[mod(i0 + 1, n)], wc = wa + (wb - wa) * f;
    // (a short list goes round: the card that changes sides does so where it cannot be seen)
    const range = Math.min(n / 2, g.reach + 0.5);
    cards.forEach((el, i) => {
      const d = around(i - pos, n), s = d < 0 ? -1 : 1, a0 = Math.abs(d);
      const sp = S.fan === Infinity ? 1 : expo((S.fan - a0 * FAN_LAG) / FAN_FOR);
      const op = clamp((range - a0) / 0.5, 0, 1) * (a0 < 0.5 ? 1 : Math.min(1, sp * 4));
      const st = el.style;
      if (op <= 0.001) { st.visibility = "hidden"; return; }
      const a = a0 * sp, k = Math.min(a, 1), far = Math.max(a - 1, 0);
      const turn = 1 - (1 - k) * (1 - k); // (the turn comes early: two posters passing the middle never overlap)
      const x = s * ((wc / 2 + g.g1) * k + far * g.gap);
      const sc = 1 - (1 - SIDE) * k * k * (3 - 2 * k);
      st.visibility = "visible";
      st.transform = `translate3d(calc(-50% + ${x.toFixed(2)}px),-50%,0) scale(${sc.toFixed(4)}) perspective(${g.per.toFixed(0)}px) rotateY(${(-s * TURN * turn).toFixed(3)}deg)`;
      st.zIndex = String(1000 - Math.round(a0 * 10));
      st.opacity = op.toFixed(3);
      st.setProperty("--sh", Math.min(DIM_MAX, DIM * k + DIM_STEP * far).toFixed(3));
      el.classList.toggle("mid", a0 < 0.5);
    });
  };
  const mid = () => { const m = Math.round(S.pos); if (m !== S.mid) { S.mid = m; onMid(m); } };
  const tick = (now: number) => {
    S.raf = 0;
    if (!S.on) return;
    // (by the clock, not by the frames: on a slow machine the row skips, it does not go slowly; after a pause — the
    // window was in the background — it is simply there)
    const dt = clamp((now - S.last) / 1000, 0, 0.25);
    S.last = now;
    if (S.fan !== Infinity) { S.fan = (now - S.fanAt) / 1000 - FAN_AT; if (S.fan > FAN_FOR + (MAX_SIDE + 1) * FAN_LAG) S.fan = Infinity; }
    const held = !!S.drag && S.drag.on;
    if (!held) {
      for (let rem = dt; rem > 1e-6; ) {
        const h = Math.min(rem, 1 / 120);
        S.vel += (-OMEGA * OMEGA * (S.pos - S.target) - 2 * OMEGA * S.vel) * h;
        S.pos += S.vel * h;
        rem -= h;
      }
      if (Math.abs(S.pos - S.target) < 0.0006 && Math.abs(S.vel) < 0.004) { S.pos = S.target; S.vel = 0; }
    }
    place();
    mid();
    // (the row counts as standing still a little before the spring's last hair's breadth is done)
    S.root?.classList.toggle("rest", !held && S.fan === Infinity && Math.abs(S.pos - S.target) < 0.02 && Math.abs(S.vel) < 0.15);
    if (held || S.fan !== Infinity || S.pos !== S.target) S.raf = requestAnimationFrame(tick);
  };
  const wake = () => {
    if (!S.on) return;
    if (S.still) {
      if (!(S.drag && S.drag.on)) { S.pos = S.target; S.vel = 0; }
      S.fan = Infinity;
      place();
      mid();
      S.root?.classList.add("rest");
      return;
    }
    if (S.raf) return;
    S.last = performance.now();
    S.raf = requestAnimationFrame(tick);
  };
  const report = (r: number) => { if (r !== S.idx) { const d = r - S.idx; S.idx = r; S.step(d); } };
  const many = () => S.on && !!S.geo && S.geo.n > 1;
  /** d posters on (keys, buttons); `far`: however far that is (a press on a poster at the side) */
  const go = (d: number, far = false) => {
    if (!many()) return;
    const r = S.idx + d;
    if (!far && Math.abs(r - S.pos) > LEAD) return;
    window.clearTimeout(S.snap);
    S.target = r;
    report(r);
    wake();
  };
  return {
    S, place, wake,
    open(i: number) {
      S.on = true; S.idx = S.target = S.pos = S.mid = i; S.vel = 0; S.drag = null;
      S.fan = S.still ? Infinity : -FAN_AT;
      S.fanAt = performance.now();
      S.root?.classList.remove("rest");
      place();
      wake();
    },
    shut() {
      S.on = false; S.drag = null;
      if (S.raf) cancelAnimationFrame(S.raf);
      S.raf = 0;
      window.clearTimeout(S.snap);
      S.root?.classList.remove("rest", "drag");
    },
    setGeo(g: Geo | null) { S.geo = g; place(); },
    go,
    press(i: number) {
      if (!many() || !S.geo || performance.now() < S.noClick) return;
      const d = Math.round(around(i - S.idx, S.geo.n));
      if (d) go(d, true);
    },
    wheel(e: WheelEvent) {
      if (!S.on || e.ctrlKey) return; // (ctrl + wheel: the browser's zoom)
      e.preventDefault(); // (the page under the sheet stays put; a sideways swipe on a trackpad is not the browser's Back)
      if (!many() || (S.drag && S.drag.on)) return;
      let d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (e.deltaMode === 1) d *= 33; else if (e.deltaMode === 2) d *= 300;
      if (!d) return;
      // the row runs with the wheel; when the wheel rests, it settles on the nearest poster
      S.target = clamp(S.target + d / WHEEL, S.pos - LEAD, S.pos + LEAD);
      report(Math.round(S.target));
      window.clearTimeout(S.snap);
      S.snap = window.setTimeout(() => { S.target = S.idx; wake(); }, 150);
      wake();
    },
    down(id: number, x: number, y: number, t: number) {
      if (many()) S.drag = { id, x0: x, y0: y, p0: S.pos, on: false, lx: x, lt: t, v: 0 };
    },
    /** → true when this move is (now) a drag along the row */
    move(id: number, x: number, y: number, t: number) {
      const D = S.drag, g = S.geo;
      if (!D || D.id !== id || !g) return false;
      if (!D.on) {
        const dx = Math.abs(x - D.x0), dy = Math.abs(y - D.y0);
        if (dy > 16 && dy > dx) { S.drag = null; return false; } // (up or down: not ours)
        if (dx < 8 || dx < dy * 1.2) return false;
        // the row is taken where it is, even in the middle of a step
        D.on = true; D.x0 = x; D.p0 = S.pos; D.lx = x; D.lt = t; D.v = 0;
        window.clearTimeout(S.snap);
        S.root?.classList.add("drag");
      }
      const per = clamp(g.H * 0.42, 120, g.W * 0.42); // the hand's way for one poster
      const dt = (t - D.lt) / 1000;
      if (dt > 0.001) { D.v = D.v * 0.55 + (-(x - D.lx) / per / dt) * 0.45; D.lx = x; D.lt = t; }
      S.pos = D.p0 - (x - D.x0) / per;
      S.vel = 0;
      S.target = S.pos;
      report(Math.round(S.pos));
      wake();
      return true;
    },
    up(id: number, t: number, lost = false) {
      const D = S.drag;
      if (!D || D.id !== id) return;
      S.drag = null;
      if (!D.on) return;
      S.root?.classList.remove("drag");
      S.noClick = performance.now() + 350; // (the click that ends a drag is not a press)
      const v = lost || t - D.lt > 90 ? 0 : D.v; // (a hand that rested before letting go does not throw)
      let r = Math.round(S.pos + clamp(v * 0.16, -3.4, 3.4));
      const r0 = Math.round(D.p0);
      if (r === r0 && Math.abs(S.pos - D.p0) > 0.16) r = r0 + (S.pos > D.p0 ? 1 : -1); // (a short, meant drag still goes one on)
      S.target = r;
      S.vel = clamp(v, -16, 16);
      report(r);
      wake();
    },
  };
}

const ArrowL = () => (
  <svg width="18" height="14" viewBox="0 0 18 14" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M18 7H2M8 1 2 7l6 6" /></svg>
);
const ArrowR = () => (
  <svg width="18" height="14" viewBox="0 0 18 14" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M0 7h16M10 1l6 6-6 6" /></svg>
);

export default function PosterViewer({ lang, list, index, open, onClose, onStep }: { lang: Lang; list: ViewItem[]; index: number; open: boolean; onClose: () => void; onStep: (d: number) => void }) {
  const t = VIEWER[lang];
  const box = useRef<HTMLDivElement>(null);
  const flow = useRef<HTMLDivElement>(null);
  const titleEl = useRef<HTMLHeadingElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const [size, setSize] = useState<{ W: number; H: number } | null>(null); // the row's place in the window
  const [mid, setMid] = useState(index); // the poster nearest the middle while the row moves (which cards are in the page)
  const [sharp, setSharp] = useState<Record<string, true>>({}); // the posters whose large picture is in
  const [fresh, setFresh] = useState(true); // just opened: the poster and its lines wait for the sheet
  const [wipe, setWipe] = useState<string | null>(null); // the poster that is wiped in as the viewer opens
  const [cards] = useState(() => new Map<number, HTMLElement>());
  const [row] = useState(() => createRow(cards, setMid));
  const n = list.length;
  const item = list[index];
  const many = n > 1;

  useEffect(() => { row.S.step = (d) => { setFresh(false); setWipe(null); onStep(d); }; }, [row, onStep]);
  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const set = () => { row.S.still = mq.matches; };
    set();
    if (!mq.addEventListener) return;
    mq.addEventListener("change", set);
    return () => mq.removeEventListener("change", set);
  }, [row]);
  useEffect(() => { row.S.root = box.current; return () => { row.shut(); row.S.root = null; }; }, [row]);

  const measure = useCallback(() => {
    const el = flow.current;
    if (!el) return;
    const W = el.clientWidth, H = el.clientHeight;
    if (W > 0 && H > 0) setSize((s) => (s && s.W === W && s.H === H ? s : { W, H }));
  }, []);
  // opening: the row stands at the pressed poster, which is wiped in; then the others fan out from behind it
  useLayoutEffect(() => {
    if (!open) { row.shut(); setWipe(null); return; }
    measure();
    setFresh(true);
    setWipe(list[index]?.id ?? null);
    setMid(index);
    row.open(index);
    // (only at the moment it opens: the list and the poster it opens with)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, row, measure]);
  // (the row's place changes with the window — and on a phone with the browser's bars coming and going)
  useEffect(() => {
    const el = flow.current;
    if (!open || !el) return;
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measure);
      return () => window.removeEventListener("resize", measure);
    }
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [open, measure]);
  // (the chosen poster changed from outside the row)
  useEffect(() => {
    const S = row.S;
    if (!open || !n || mod(S.idx, n) === index) return;
    S.idx += around(index - S.idx, n);
    S.target = S.idx;
    row.wake();
  }, [open, index, n, row]);
  useLayoutEffect(() => {
    if (!size || !n) { row.setGeo(null); return; }
    const { W, H } = size;
    row.setGeo({ W, H, w: list.map((x) => sizeOf(H, ratioOf(x)).w), gap: H * GAP, g1: g1Of(W, H), per: H * DEPTH, reach: reachOf(W, H), n });
  }, [size, list, n, row]);
  // (cards that have just come into the page take their places before they are seen)
  useLayoutEffect(() => { row.place(); });
  useEffect(() => {
    if (!wipe) return;
    const tm = window.setTimeout(() => setWipe(null), 1700);
    return () => window.clearTimeout(tm);
  }, [wipe]);
  // a title too long for its line (wide windows set it on one line) is set a little smaller
  useLayoutEffect(() => {
    const h = titleEl.current;
    if (!h) return;
    h.style.fontSize = "";
    const cs = window.getComputedStyle(h);
    if (cs.whiteSpace !== "nowrap") return;
    const need = h.scrollWidth, room = h.clientWidth;
    if (room > 0 && need > room + 0.5) h.style.fontSize = `${Math.max(12, (parseFloat(cs.fontSize) * room) / need).toFixed(2)}px`;
  }, [item?.id, size]);

  useEffect(() => {
    if (!open) return;
    const html = document.documentElement;
    const before = html.style.overflow;
    // (the page stops scrolling once the sheet covers it: taking the scrollbar away earlier would shift the page in sight)
    const lock = window.setTimeout(() => { html.style.overflow = "hidden"; }, 560);
    const focus = requestAnimationFrame(() => closeBtn.current?.focus({ preventScroll: true }));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); onClose(); }
      else if (e.key === "ArrowRight") { e.preventDefault(); row.go(1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); row.go(-1); }
      else if (e.key === "Tab") {
        // the focus stays among the viewer's own buttons
        const f = Array.from(box.current?.querySelectorAll<HTMLElement>("button") ?? []);
        if (!f.length) return;
        const a = document.activeElement as HTMLElement | null;
        const i = a ? f.indexOf(a) : -1;
        e.preventDefault();
        f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(lock);
      cancelAnimationFrame(focus);
      html.style.overflow = before;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose, row]);
  // (the wheel is listened to directly: React's own listener may not hold the page back)
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const on = (e: WheelEvent) => row.wheel(e);
    el.addEventListener("wheel", on, { passive: false });
    return () => el.removeEventListener("wheel", on);
  }, [row]);

  const beside = (e: MouseEvent<HTMLDivElement>) => {
    const el = e.target as HTMLElement;
    if (performance.now() < row.S.noClick) return;
    if (!el.closest("button, .pv-card, .pv-cap")) onClose();
  };
  // a drag along the row: with a finger from anywhere on the sheet, with the mouse from the row itself
  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    const el = e.target as HTMLElement;
    if (el.closest("button") || (e.pointerType === "mouse" && (e.button !== 0 || !el.closest(".pv-flow")))) return;
    row.down(e.pointerId, e.clientX, e.clientY, e.timeStamp);
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const held = !!row.S.drag && row.S.drag.on;
    if (row.move(e.pointerId, e.clientX, e.clientY, e.timeStamp) && !held) {
      // (from here on the row has the pointer, wherever it goes)
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
    }
  };
  const onUp = (e: PointerEvent<HTMLDivElement>) => row.up(e.pointerId, e.timeStamp);
  const onLost = (e: PointerEvent<HTMLDivElement>) => row.up(e.pointerId, e.timeStamp, true);

  // the cards in the page: the poster the row is at and as many on each side as show there, and one more
  const H = size?.H ?? 0, W = size?.W ?? 0;
  const K = Math.ceil(Math.min(n / 2, (H ? reachOf(W, H) : MAX_SIDE) + 0.5)) + 1;
  const shown: number[] = [];
  if (H && n) {
    if (n <= 2 * K + 1) for (let i = 0; i < n; i++) shown.push(i);
    else for (let k = -K; k <= K; k++) shown.push(mod(mid + k, n));
  }
  return (
    <div
      ref={box}
      className={"pv" + (open ? " on" : "")}
      role="dialog"
      aria-modal="true"
      aria-label={item ? `${item.title} — ${t.label}` : t.label}
      lang={lang}
      inert={!open || undefined}
      onClick={beside}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onLost}
    >
      <div className="pv-sheet" aria-hidden="true"><i /></div>
      <div className="pv-in">
        <div className="pv-bar">
          <button ref={closeBtn} type="button" className="pv-b" aria-label={t.close} onClick={onClose}><Cross /></button>
        </div>
        {item && (
          <div className="pv-stage" style={{ ["--pd" as string]: fresh ? ".34s" : "0s" }}>
            <div ref={flow} className="pv-flow">
              {shown.map((i) => {
                const x = list[i];
                const ar = ratioOf(x), s = sizeOf(H, ar);
                const chosen = i === index;
                return (
                  <figure
                    key={x.id}
                    ref={(el) => { if (el) cards.set(i, el); else cards.delete(i); }}
                    className={"pv-card" + (sharp[x.id] ? " sharp" : "") + (wipe === x.id ? " wipe" : "")}
                    aria-hidden={chosen ? undefined : true}
                    style={{ width: `${s.w.toFixed(1)}px`, height: `${s.h.toFixed(1)}px`, ["--ar" as string]: ar.toFixed(4), backgroundImage: `url("${optimizeHygraphImage(x.src, 400)}")` }}
                    onClick={() => row.press(i)}
                  >
                    {Math.abs(around(i - mid, n)) <= NEAR && (
                      <CmsImg
                        src={optimizeHygraphImage(x.src, 1200)}
                        srcSet={hygraphSrcSet(x.src, WIDTHS)}
                        sizes={`${Math.ceil(s.w)}px`}
                        fallback={x.src}
                        alt={chosen ? x.title : ""}
                        decoding="async"
                        draggable={false}
                        onLoad={() => setSharp((m) => (m[x.id] ? m : { ...m, [x.id]: true }))}
                      />
                    )}
                    <i />
                  </figure>
                );
              })}
            </div>
            <div className="pv-cap">
              <div key={item.id} className={"pv-ln" + (item.channel ? "" : " nc")}>
                <p className="y"><span><i className="sl" aria-hidden="true" />{item.year}</span></p>
                {item.channel ? <p className="ch"><span>{item.channel}</span></p> : null}
                <h2 ref={titleEl} className="ti"><span>{item.title}</span></h2>
              </div>
              {many && (
                <p className="pv-nav">
                  <button type="button" className="pv-b" aria-label={t.prev} onClick={() => row.go(-1)}><ArrowL /></button>
                  <button type="button" className="pv-b" aria-label={t.next} onClick={() => row.go(1)}><ArrowR /></button>
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
