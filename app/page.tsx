// app/page.tsx — the page is drawn by the design layer (app/_mono)
import HomeView from "./_mono/views/HomeView";
import NewsPopup from "./_mono/views/NewsPopup";
import { getNotices } from "./_mono/data";

// the news line's articles are read again as often as the news list (app/news/page.tsx)
export const revalidate = 21600;

export default async function Page() {
  return (
    <>
      <HomeView lang="ko" news={await getNotices()} />
      <NewsPopup />
    </>
  );
}
