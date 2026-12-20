import type { CSSProperties } from "react";

// [left %, size px, float seconds, delay seconds, big?]
const BUBBLES: [number, number, number, number, boolean][] = [
  [6, 220, 26, 0, true], [22, 14, 14, 2, false], [34, 120, 22, 6, true], [48, 10, 12, 1, false],
  [58, 260, 30, 3, true], [70, 18, 16, 8, false], [82, 140, 24, 5, true], [92, 12, 13, 0, false],
  [14, 9, 11, 7, false], [40, 16, 15, 4, false], [64, 8, 10, 9, false], [88, 20, 17, 2, false],
];

/** Soft blurred circles and small dots that drift upward behind the page. */
export default function Bubbles() {
  return (
    <div className="bubbles" aria-hidden="true">
      {BUBBLES.map(([left, size, dur, delay, big], i) => (
        <span
          key={i}
          className={big ? "bubble big" : "bubble dot"}
          style={{ left: `${left}%`, width: size, height: size, animationDuration: `${dur}s`, animationDelay: `-${delay}s` } as CSSProperties}
        />
      ))}
    </div>
  );
}
