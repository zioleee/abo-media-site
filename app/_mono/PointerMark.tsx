// The mark that comes up at the pointer over a poster that opens large. motion/pointer.js moves it and decides when it
// shows; extra.css draws it. It is made of the logo's own forms (marks.ts).
//
// TRIAL (2026-12-20, the user is choosing): three marks are here, one of them shown — ?cur=logo | o | ring in the address
// says which (motion/pointer.js; "logo" when nothing is said):
//   logo  a small solid copy of the whole mark beside the pointer, like a channel's logo in the corner of the picture
//   o     the logo's O as a hairline frame round the pointer
//   ring  the thin ring that has been there since 2026-11-14 (after counter-digital.jp's)
// When the choice is made, the other two go (here, in motion/pointer.js and in extra.css).
import { FORMS, MARK } from "./marks";
import { vars } from "./parts";

type G = "A" | "B" | "O";
/** the middle of a form, in the logo's own units */
const mid = (g: G) => {
  const [x, y, w, h] = FORMS[g].viewBox.split(" ").map(Number);
  return [x + w / 2, y + h / 2];
};

export default function PointerMark() {
  const o = FORMS.O.d, [ox, oy] = mid("O"), t = `translate(${-ox} ${-oy})`;
  return (
    <div className="cur" aria-hidden="true">
      {/* logo: the three forms, each coming up by itself (--org: the point it grows from, --dl: when) */}
      <div className="cur-o" data-k="logo">
        <svg className="cur-m" viewBox={MARK.viewBox} focusable="false">
          {(["A", "B", "O"] as G[]).map((g, i) => {
            const [x, y] = mid(g);
            return <g key={g} style={vars({ "--org": `${x}px ${y}px`, "--dl": `${(i * 0.05).toFixed(2)}s` })}><path d={FORMS[g].d} /></g>;
          })}
        </svg>
      </div>
      {/* o: a square of the O's height with its middle on the pointer. f: the frame — two hairlines side by side, blue
          outside the form (k) and white inside it (w), each one half of a stroke cut along the form's own edge;
          s: the smaller one that grows into it; g: the glow that leaves it */}
      <div className="cur-o" data-k="o">
        <svg className="cur-s" viewBox="-481.5 -481.5 963 963" focusable="false">
          <defs>
            <clipPath id="cur-in"><path transform={t} d={o} /></clipPath>
            <clipPath id="cur-out"><path transform={t} clipRule="evenodd" d={`M-9000-9000H19000V9000H-9000Z${o}`} /></clipPath>
          </defs>
          <g className="g"><path transform={t} d={o} /></g>
          <g className="f">
            <g clipPath="url(#cur-out)"><path className="k" transform={t} d={o} /></g>
            <g clipPath="url(#cur-in)"><path className="w" transform={t} d={o} /></g>
          </g>
          <g className="s"><path transform={t} d={o} /></g>
        </svg>
      </div>
      {/* ring (i: the ring, its blue line; b: the white line inside it) */}
      <div className="cur-o" data-k="ring"><i><b /></i></div>
    </div>
  );
}
