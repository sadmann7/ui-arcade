import * as React from "react";

import styles from "./ascent.module.css";

export function Pip() {
  return (
    <svg viewBox="0 0 20 17" shapeRendering="crispEdges" aria-hidden>
      <path
        fill="#141531"
        d="M5 1h3v1h2v1h4V2h1V1h3v4h1v2h1v5h-2v4h-2v1H7v-2H5v-2H3v1H0v-4h3V9h1V5h1z"
      />
      <path fill="#ff734a" d="M5 10H2v1H0v2h3v-1h3l1 2h9v-4z" />
      <path fill="#f94155" d="M3 12h2v-1H3zm3 1h10v1H6z" />
      <path
        fill="#9af3db"
        d="M6 2h2v2h8V2h1v4h1v2h1v3h-2v1H8v-1H6v-1H5V6h1zM8 14h8v2H8z"
      />
      <path
        fill="#eefff1"
        d="M7 5h9v1h1v1h1v4h-8v-1H8V9H7zM6 2h1v2H6zm10 0h1v2h-1zM11 14h4v2h-4z"
      />
      <path fill="#171836" d="M11 7h1v2h-1zm5 0h1v2h-1zM13 9h2v1h-2z" />
      <path fill="#ff8b74" d="M9 9h2v1H9zm8 0h1v1h-1z" />
      <path
        className={styles.boots}
        fill="#ffab50"
        d="M7 15h3v2H7zm7 0h3v2h-3z"
      />
    </svg>
  );
}

export function Gem() {
  return (
    <svg aria-hidden viewBox="0 0 16 16" shapeRendering="crispEdges">
      <path
        fill="#ac5225"
        d="M3 2h10v2h2v2h1v2h-2v2h-2v2h-2v2H9v1H7v-1H6v-2H4v-2H2V8H0V6h1V4h2z"
      />
      <path
        fill="#ffb737"
        d="M4 3h8v1h1v2h2v1h-2v2h-2v2H9v2H7v-2H5V9H3V7H1V6h2V4h1z"
      />
      <path fill="#ffe873" d="M3 4h10v2H3zm2 3h6v2h-1v2H9v2H7v-2H6V9H5z" />
      <path fill="#fffabb" d="M5 3h4v1H7v2H5v1H3V5h2z" />
    </svg>
  );
}

export function Flag() {
  return (
    <svg
      className={styles.flag}
      viewBox="0 0 22 30"
      aria-hidden
      shapeRendering="crispEdges"
    >
      <path fill="#514265" d="M3 2h3v27H3zM0 28h9v2H0z" />
      <path fill="#ffe8cb" d="M3 2h1v26H3z" />
      <path fill="#ffcc51" d="M2 0h4v3H2z" />
      <path fill="#b7355a" d="M5 4h17l-5 6 5 6H5z" />
      <path fill="#ff725c" d="M5 4h16l-5 5 4 5H5z" />
      <path fill="#fff5da" d="M10 6h2v2h2v2h-2v2h-2v-2H8V8h2z" />
    </svg>
  );
}

function noise(i: number) {
  const n = Math.sin(1367 * i + 5) * 1987;
  return n - Math.floor(n);
}

function ridge(peaks: number[], seed: number) {
  let path = "M0 130";
  for (let x = 0; x < 250; x++) {
    const pos = (x / 250) * (peaks.length - 1);
    const i = Math.floor(pos);
    const y = (peaks[i] ?? 0) * (1 - pos + i) + (peaks[i + 1] ?? 0) * (pos - i);
    path += `V${Math.round(y + noise(x + seed) * 2 + Math.sin(x / 3))}h1`;
  }
  return path + "V130Z";
}

function forest(seed: number) {
  let path = "";
  for (let x = 0; x < 258; x += 2) {
    const height = Math.round(
      (noise(x + seed) * 14 + 6) * (seed === 1 ? 0.55 : 1),
    );
    const y = Math.round(
      125 -
        height -
        14 * Math.cos(x / 39 + seed) -
        12 * Math.sin(x / 12 + seed),
    );
    path += `M${x} ${y}h1v3h1v3h1v3h-1v1h2v3h-1v1h2v4h-3V130h-4V${y + 18}h-2v-4h2v-1h-1v-3h2V${y + 9}h-1v-3h1v-3h1Z`;
  }
  return path;
}

const far = ridge(
  [85, 65, 76, 52, 70, 54, 74, 45, 67, 58, 74, 52, 64, 77, 58, 75, 54],
  1,
);
const near = ridge([58, 79, 64, 82, 76, 91, 78, 91, 63, 80, 56], 5);
const trees = [forest(1), forest(2)];

export function Landscape() {
  const skyId = React.useId();
  const rockId = React.useId();

  return (
    <svg
      aria-hidden
      className={styles.landscape}
      viewBox="0 0 250 130"
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
    >
      <defs>
        <linearGradient id={skyId} x2="0" y2="1">
          <stop stopColor="#141738" />
          <stop offset=".34" stopColor="#393679" />
          <stop offset=".59" stopColor="#ad6f9c" />
          <stop offset=".76" stopColor="#ffad84" />
        </linearGradient>
        <linearGradient id={rockId} x2="0" y2="1">
          <stop stopColor="#534889" />
          <stop offset="1" stopColor="#272751" />
        </linearGradient>
      </defs>
      <rect width="250" height="130" fill={`url(#${skyId})`} />
      {Array.from({ length: 108 }, (_, i) => (
        <path
          key={i}
          fill="#fff9ce"
          opacity={
            noise(i + 451) < 0.44 && (noise(i) < 0.4 || noise(i) > 0.78)
              ? 0
              : (noise(i + 4) * 0.7 + 0.28).toFixed(2)
          }
          transform={`translate(${Math.round(noise(i) * 250)} ${Math.round(noise(i + 451) * 63)})`}
          d={i % 12 ? "M0 0h.54v.54H0z" : "M0 -1h.6V0h1v.6h-1v1H0v-1h-1V0h1z"}
        />
      ))}
      <path
        fill="#c798ca"
        opacity=".26"
        d="M0 38h12v-2h8v-2h9v2h5v2h12v1H0zM87 44h20v-2h7v-2h12v2h5v1h5v2H87zM169 35h13v-2h9v-3h11v2h5v2h8v2h-46zM57 29h8v-2h9v-2h7v2h6v2h9v1H57z"
      />
      <path
        fill="#ffbfbd"
        opacity=".3"
        d="M5 46h14v1H5zm38 9h15v-2h9v-1h14v2h12v2H43zm99-16h26v1h-26zm62 8h34v1h-34zM99 60h49v1H99z"
      />
      <path d={far} fill="#7460a1" />
      <path
        d="M42 60h2v-3h2v-3h3v2h2v3h2v2h-3v-1h-2v-2h-2v3h-2v1h-2zM101 60h2v-4h2v-3h2v-4h2v-2h2v3h2v3h2v3h2v3h-3v-2h-2v-1h-2v-3h-2v4h-3v2h-2v2h-2zM168 58h2v-2h2v-2h2v2h3v3h-4v-1h-2v2h-3z"
        fill="#a67ba9"
      />
      <path d={near} fill={`url(#${rockId})`} />
      <path d={trees[0]} fill="#272551" />
      <path d={trees[1]} fill="#181933" />
      <path
        d="M0 109h14v5h12v4h29v-3h16v5h30v-5h22v-3h13v6h37v-7h27v-2h24v-6h26v27H0z"
        fill="#121428"
      />
    </svg>
  );
}
