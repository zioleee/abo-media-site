// The mark that comes up round the pointer over a poster that opens large: the logo's O, as a hairline frame.
// motion/pointer.js moves it and decides when it shows; extra.css draws it. Its form is the logo's own (marks.ts).
//
// 2026-12-21: the user chose this over the thin ring that was here since 2026-11-14 (after counter-digital.jp's) and over
// a small solid copy of the whole logo beside the pointer — he had asked for a mark in the logo's shape, as brands do.
// It only fades in: of the ring's way of coming (a smaller one growing into it, then a soft glow leaving it), the same
// without the glow, and none, he chose none.
import { FORMS } from "./marks";

export default function PointerMark() {
  // a square of the O's height with the O's middle in its middle, which is where the pointer is
  const d = FORMS.O.d;
  const [x, y, w, h] = FORMS.O.viewBox.split(" ").map(Number);
  const t = `translate(${-(x + w / 2)} ${-(y + h / 2)})`;
  return (
    <div className="cur" aria-hidden="true">
      <div className="cur-o">
        <svg className="cur-s" viewBox={`${-h / 2} ${-h / 2} ${h} ${h}`} focusable="false">
          <defs>
            {/* inside the O / everywhere but inside it: each hairline of the frame is one half of a stroke, cut along
                the O's own edge */}
            <clipPath id="cur-in"><path transform={t} d={d} /></clipPath>
            <clipPath id="cur-out"><path transform={t} clipRule="evenodd" d={`M-9000-9000H19000V9000H-9000Z${d}`} /></clipPath>
          </defs>
          {/* the frame: two hairlines side by side, blue outside the O (k) and white inside it (w) */}
          <g clipPath="url(#cur-out)"><path className="k" transform={t} d={d} /></g>
          <g clipPath="url(#cur-in)"><path className="w" transform={t} d={d} /></g>
        </svg>
      </div>
    </div>
  );
}
