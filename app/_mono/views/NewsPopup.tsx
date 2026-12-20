"use client";
// The news popup of the main page (Korean page only): one article chosen by hand (POPUP in content.ts), as a card in the
// lower right corner — on a phone at the foot of the window. The card of 2026-11, in this design's language. "오늘 하루
// 보지 않기" hides it for the day, "닫기" until the window is closed; by itself it leaves after its fifteen seconds,
// counted on the hairline under the picture (waits while the mouse rests on the card or the keyboard is in it). It stands
// outside the page's root, which would otherwise hold a fixed box. (Not on the main page since 2026-12-20, at the user's
// request: see app/page.tsx.)
import { useEffect, useRef, useState } from "react";
import { HOME, POPUP } from "../content";
import { POPUP_EVENT } from "./HomeNews";

const STORAGE_KEY = `abo-popup-hide:${POPUP.id}`; // 오늘 하루 보지 않기 (localStorage)
const SESSION_KEY = `abo-popup-closed:${POPUP.id}`; // 닫기 → until the window is closed (sessionStorage)
const IN_AFTER = 2000; // ms: the first screen comes in first
const OUT = 1200; // ms: as long as the card takes to leave (extra.css)

function todayKST() {
  return new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function due() {
  const now = Date.now();
  if (now < Date.parse(POPUP.startAt) || now > Date.parse(POPUP.endAt)) return false;
  try {
    if (localStorage.getItem(STORAGE_KEY) === todayKST()) return false;
    if (sessionStorage.getItem(SESSION_KEY)) return false;
  } catch {}
  return true;
}

export default function NewsPopup() {
  const h = HOME.ko;
  const [open, setOpen] = useState(false); // in the page
  const [on, setOn] = useState(false); // in sight
  const [noImage, setNoImage] = useState(false);
  const line = useRef<HTMLElement>(null);
  const anim = useRef<Animation | null>(null);
  const holds = useRef({ hover: false, focus: false });

  useEffect(() => {
    if (!due()) return;
    const t = window.setTimeout(() => setOpen(true), IN_AFTER);
    return () => window.clearTimeout(t);
  }, []);

  // (a moment after it is in the page, so that it slides in)
  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => setOn(true), 40);
    return () => window.clearTimeout(t);
  }, [open]);

  useEffect(() => {
    const pl = line.current;
    if (!on || !pl) return;
    // the news line under the first screen waits with its own countdown until the card has gone
    const tell = (up: boolean) => window.dispatchEvent(new CustomEvent(POPUP_EVENT, { detail: up }));
    tell(true);
    if (typeof pl.animate === "function") {
      const a = pl.animate([{ transform: "scaleX(1)" }, { transform: "scaleX(0)" }], { duration: POPUP.seconds * 1000, easing: "linear", fill: "forwards" });
      a.onfinish = () => setOn(false);
      anim.current = a;
    }
    return () => {
      if (anim.current) { anim.current.onfinish = null; anim.current.pause(); anim.current = null; } // (the line stays as it is while the card leaves)
      tell(false);
    };
  }, [on]);

  const dismiss = (storage: "local" | "session") => {
    try {
      if (storage === "local") localStorage.setItem(STORAGE_KEY, todayKST());
      else sessionStorage.setItem(SESSION_KEY, "1");
    } catch {}
    setOn(false);
  };

  // once it has left, it goes out of the page
  const shown = useRef(false);
  useEffect(() => {
    if (on) { shown.current = true; return; }
    if (!shown.current) return;
    const t = window.setTimeout(() => setOpen(false), OUT);
    return () => window.clearTimeout(t);
  }, [on]);

  const hold = (key: "hover" | "focus", v: boolean) => {
    holds.current[key] = v;
    const a = anim.current;
    if (!a) return;
    if (holds.current.hover || holds.current.focus) a.pause();
    else if (a.playState === "paused") a.play();
  };

  if (!open) return null;
  return (
    <aside
      className={"npop" + (on ? " on" : "")}
      aria-label={h.newsLabel}
      inert={!on || undefined}
      onPointerEnter={(e) => { if (e.pointerType === "mouse") hold("hover", true); }}
      onPointerLeave={() => hold("hover", false)}
      onFocus={(e) => hold("focus", e.target.matches(":focus-visible"))}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) hold("focus", false); }}
    >
      <a href={POPUP.url} target="_blank" rel="noopener noreferrer">
        <span className="im">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {POPUP.image && !noImage && <img src={POPUP.image} alt="" onError={() => setNoImage(true)} />}
        </span>
        <i ref={line} className="pl" aria-hidden="true" />
        <span className="tx">
          <span className="dt">{POPUP.date}</span>
          <span className="ti">{POPUP.title}</span>
        </span>
      </a>
      <div className="bt">
        <button type="button" onClick={() => dismiss("local")}>{h.hide}</button>
        <button type="button" className="x" onClick={() => dismiss("session")}>{h.close}</button>
      </div>
    </aside>
  );
}
