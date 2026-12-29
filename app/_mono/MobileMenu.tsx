"use client";
// The phone menu: a blue sheet with the sheared white grid sweeps in with the logo's lean; the tabs in the serif (no
// numbers beside them — user, 2026-11-13), the one you are on held between the two strokes; the company's line at its
// foot. Its bar is the header's own, piece for piece (the logo, the language switch, the round button).
import Link from "next/link";
import { useEffect, useRef } from "react";
import { FOOTER, LOGO, TABS, UI, hrefOf, type Lang, type TabKey } from "./content";
import { Cross, LangSwitch, vars } from "./parts";

export default function MobileMenu({ lang, path, cur, open, onClose }: { lang: Lang; path: string; cur?: TabKey; open: boolean; onClose: () => void }) {
  const t = UI[lang];
  const closeBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const html = document.documentElement;
    const before = html.style.overflow;
    html.style.overflow = "hidden";
    const focus = requestAnimationFrame(() => closeBtn.current?.focus({ preventScroll: true }));
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    // the menu belongs to the header with the menu button (up to 1150 px): a window made wider closes it
    const onSize = () => { if (window.innerWidth > 1150) onClose(); };
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onSize);
    return () => {
      cancelAnimationFrame(focus);
      html.style.overflow = before;
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onSize);
    };
  }, [open, onClose]);

  const mail = FOOTER.mail.slice(FOOTER.mail.indexOf(" ") + 1);
  return (
    <div className={"mm" + (open ? " on" : "")} id="mono-menu" role="dialog" aria-modal="true" aria-label={t.menu} lang={lang} inert={!open || undefined}>
      <div className="mm-sheet" aria-hidden="true"><i /></div>
      <div className="mm-in">
        <div className="mm-bar">
          <Link href={hrefOf(lang, "/")} className="mm-logo" aria-label={t.home} onClick={onClose}>
            <img src={LOGO} alt="ABO MEDIA" />
          </Link>
          <div className="mm-btn">
            <span className="m1-lsw"><LangSwitch lang={lang} path={path} onGo={onClose} /></span>
            <button ref={closeBtn} type="button" aria-label={t.menuClose} onClick={onClose}><Cross /></button>
          </div>
        </div>
        <nav className="mm-nav" aria-label={t.nav}>
          {TABS.map((x, i) => (
            <Link key={x.key} href={hrefOf(lang, x.path)} className="mm-it" style={vars({ "--k": i + 1 })} aria-current={x.key === cur ? "page" : undefined} onClick={onClose}>
              <span className="tx"><i aria-hidden="true" /><span>{x.label}</span><i aria-hidden="true" /></span>
            </Link>
          ))}
        </nav>
        <div className="mm-foot" style={vars({ "--k": TABS.length + 1 })}>
          <p className="mm-info">{FOOTER.tel}<br />Email. <a href={`mailto:${mail}`}>{mail}</a></p>
        </div>
      </div>
    </div>
  );
}
