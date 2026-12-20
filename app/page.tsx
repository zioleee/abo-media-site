// app/page.tsx — the page is drawn by the design layer (app/_mono)
import HomeView from "./_mono/views/HomeView";
import { getNotices } from "./_mono/data";

// the news line's articles are read again as often as the news list (app/news/page.tsx)
export const revalidate = 21600;

// (the news popup — the card in the lower right corner, NewsPopup with POPUP in content.ts — is off the page at the
// user's request, 2026-12-20; the news line at the foot of the first screen stays. To show a popup again, put
// <NewsPopup /> back beside <HomeView />.)
export default async function Page() {
  return <HomeView lang="ko" news={await getNotices()} />;
}
