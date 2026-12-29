"use client";
// The header of the boards: the logo, the five tabs (the current one in bold after a leaning stroke), the language
// switch; on a phone the language switch and the menu button (the phone had only the current language's name there, which
// looked like a link and was none — 2026-12-29). `wordmark`: the main page's header, where the mark has left the
// logo to become the first screen. `ghost`: the same header once more, drawn in white over the main page's film
// (not read out, not in the tab order — the real one is). `sticky`: the header that stays at the top of the window once
// the page's own header has scrolled away (MonoRoot puts it there and switches between the two).
import Link from "next/link";
import { LOGO, TABS, UI, hrefOf, type Lang, type TabKey } from "./content";
import { Hamburger, LangSwitch } from "./parts";
import { useMono } from "./MonoRoot";

export default function Header({ lang, path, cur, wordmark = false, ghost = false, sticky = false }: { lang: Lang; path: string; cur?: TabKey; wordmark?: boolean; ghost?: boolean; sticky?: boolean }) {
  const { openMenu, menuOpen } = useMono();
  const t = UI[lang];
  const tab = ghost ? -1 : undefined;
  const img = <img src={LOGO} alt={ghost ? "" : "ABO MEDIA"} />;
  const inner = (
    <>
      <Link href={hrefOf(lang, "/")} className="m1-logo" aria-label={ghost ? undefined : t.home} tabIndex={tab}>
        {wordmark ? <span className="b-wm">{img}</span> : img}
      </Link>
      <nav className="m1-nav" aria-label={ghost ? undefined : t.nav}>
        {TABS.map((x) => (
          <Link key={x.key} href={hrefOf(lang, x.path)} aria-current={x.key === cur ? "page" : undefined} tabIndex={tab}>{x.label}</Link>
        ))}
        <span className="m1-lang"><LangSwitch lang={lang} path={path} tab={tab} /></span>
      </nav>
      <div className="m1-mbtn">
        <span className="m1-lsw"><LangSwitch lang={lang} path={path} tab={tab} /></span>
        <button
          type="button"
          tabIndex={tab}
          aria-label={ghost ? undefined : t.menuOpen}
          aria-expanded={ghost ? undefined : menuOpen}
          aria-controls={ghost ? undefined : "mono-menu"}
          onClick={(e) => openMenu(ghost ? null : e.currentTarget)}
        >
          <Hamburger />
        </button>
      </div>
    </>
  );
  return ghost ? <div className="m1-bar m1-pad">{inner}</div> : <header className={"m1-bar m1-pad" + (sticky ? " sk" : "")}>{inner}</header>;
}
