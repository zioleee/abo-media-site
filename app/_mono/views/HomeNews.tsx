"use client";
// The news line at the foot of the main page's first screen (Korean page only): the news entered in the CMS within the
// last month (NOTICE), the last entered first; with more than one, a small arrow goes on to the next. "오늘 하루 보지
// 않기" hides the line for the day, "닫기" until the window is closed — both until a newer article comes in; by itself it
// leaves after its fifteen seconds — counted on its own hairline, which waits while the pointer rests on the line or the
// keyboard is in it, and starts over with each article.
// On a phone it stays until it is closed, and then folds away (class "gone": nothing to show, no place kept). There it
// stands in the page's flow: leaving by itself it left a hairline over an empty strip, and closing that strip by itself
// would have moved the page under the reader's finger (2026-12-29).
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowR, ArrowUR, wholeWords } from "../parts";
import { HOME, NOTICE, hrefOf, type Lang } from "../content";
import { dateParts, isCurrent, type NoticeItem } from "../data";

const storageKey = (id: string) => `abo-popup-hide:${id}`; // 오늘 하루 보지 않기 (localStorage)
const sessionKey = (id: string) => `abo-popup-closed:${id}`; // 닫기 → until the window is closed (sessionStorage)
const NONE: NoticeItem[] = [];
export const POPUP_EVENT = "abo:popup"; // the news popup has come (detail: true) or gone (false)

function todayKST() {
  return new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function hidden(id: string) {
  try {
    if (localStorage.getItem(storageKey(id)) === todayKST()) return true;
    if (sessionStorage.getItem(sessionKey(id))) return true;
  } catch {}
  return false;
}

export default function HomeNews({ lang, news = NONE }: { lang: Lang; news?: NoticeItem[] }) {
  const h = HOME[lang];
  const [list, setList] = useState(news);
  const [i, setI] = useState(0);
  const [on, setOn] = useState(false);
  const [gone, setGone] = useState(false);
  const line = useRef<HTMLSpanElement>(null);
  const anim = useRef<Animation | null>(null);
  const holds = useRef({ hover: false, focus: false, popup: false });
  const moved = useRef(false); // the arrow has been used: the first screen has long come in
  const newest = news[0]?.id;

  // (the page may have been made some hours ago: what has run out since is left out here)
  useEffect(() => {
    const due = news.filter(isCurrent);
    if (lang !== "ko" || !due.length || hidden(due[0].id)) { setGone(true); return; }
    setGone(false);
    setList(due);
    setOn(true);
  }, [lang, news]);

  const dismiss = useCallback((storage: "local" | "session" | "none") => {
    try {
      if (newest && storage === "local") localStorage.setItem(storageKey(newest), todayKST());
      else if (newest && storage === "session") sessionStorage.setItem(sessionKey(newest), "1");
    } catch {}
    setOn(false);
    setGone(true);
  }, [newest]);

  // the countdown starts once the line has come in with the first screen, and over again with the next article
  useEffect(() => {
    const pl = line.current;
    if (!on || !pl || typeof pl.animate !== "function") return;
    if (window.matchMedia && window.matchMedia("(max-width: 760px)").matches) return;
    const still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = window.setTimeout(() => {
      const a = pl.animate([{ transform: "scaleX(1)" }, { transform: "scaleX(0)" }], { duration: NOTICE.seconds * 1000, easing: "linear", fill: "forwards" });
      a.onfinish = () => dismiss("none");
      if (Object.values(holds.current).some(Boolean)) a.pause();
      anim.current = a;
    }, moved.current ? 0 : still ? 800 : 3200);
    return () => {
      window.clearTimeout(t);
      if (anim.current) { anim.current.onfinish = null; anim.current.cancel(); anim.current = null; }
    };
  }, [on, i, dismiss]);

  const hold = useCallback((key: "hover" | "focus" | "popup", v: boolean) => {
    holds.current[key] = v;
    const a = anim.current;
    if (!a) return;
    if (Object.values(holds.current).some(Boolean)) a.pause();
    else if (a.playState === "paused") a.play();
  }, []);
  // the popup stands over this line on a phone: the countdown waits for it to go
  useEffect(() => {
    const onPopup = (e: Event) => hold("popup", (e as CustomEvent<boolean>).detail);
    window.addEventListener(POPUP_EVENT, onPopup);
    return () => window.removeEventListener(POPUP_EVENT, onPopup);
  }, [hold]);
  const next = () => {
    moved.current = true;
    setI((k) => (k + 1) % list.length);
  };

  const n = list[i];
  if (lang !== "ko" || !n) {
    return <div className="b-news off gone"><i className="pl" aria-hidden="true" style={{ transform: "scaleX(0)" }} /></div>;
  }
  const words = n.title.trim().split(/\s+/);
  const d = dateParts(n.publishedDate);
  const url = (n.externalUrl ?? "").trim();
  const inner = (
    <>
      <span>{wholeWords(words.slice(0, -2).join(" "))} <span className="nb">{words.slice(-2).join(" ")}</span></span>
      <ArrowUR />
    </>
  );
  return (
    <div
      className={"b-news" + (on ? "" : " off") + (gone ? " gone" : "")}
      inert={!on || undefined}
      onPointerEnter={(e) => { if (e.pointerType === "mouse") hold("hover", true); }}
      onPointerLeave={() => hold("hover", false)}
      onFocus={(e) => hold("focus", e.target.matches(":focus-visible"))}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) hold("focus", false); }}
    >
      <i ref={line} className="pl" aria-hidden="true" style={on ? undefined : { transform: "scaleX(0)" }} />
      <span className="lb">{h.newsLabel}</span>
      {d && <span className="dt">{d.y}.{d.m}.{d.d}</span>}
      <span className="tw" aria-live="polite">
        {url ? <a href={url} target="_blank" rel="noopener noreferrer">{inner}</a> : <Link href={hrefOf(lang, `/news/${n.slug}`)}>{inner}</Link>}
      </span>
      <span className="sp" />
      {list.length > 1 && <button type="button" className="nx" aria-label={h.nextNews} onClick={next}><ArrowR /></button>}
      <button type="button" onClick={() => dismiss("local")}>{h.hide}</button>
      <button type="button" className="x" onClick={() => dismiss("session")}>{h.close}</button>
    </div>
  );
}
