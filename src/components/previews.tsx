import type * as React from "react";

export interface Preview {
  surface: string;
  isOutlined?: boolean;
  behavior: string;
  art: React.ReactNode;
}

const ink = "#0b0a0d";
const red = "#e5484d";
const amber = "#ffc23d";
const pink = "#ff5fa2";
const violet = "#a78bfa";
const sky = "#38bdf8";
const emerald = "#34d399";

const doomGridCells = [
  [0.25, 0.5, 1, 1, 0.5, 0.25],
  [0.5, 2, 1, 1, 2, 0.5],
  [1, 1, 0.5, 0.5, 1, 1],
  [0.25, 1, 0.25, 0.25, 1, 0.25],
  [0, 0.5, 1, 1, 0.5, 0],
];

const gridSnakeBody: [number, number, string][] = [
  [0, 4, "#8a120e"],
  [1, 4, "#d62610"],
  [2, 3, "#d62610"],
  [3, 3, "#f25810"],
  [4, 2, "#f25810"],
  [5, 2, "#ff961e"],
  [6, 2, "#ffd048"],
  [7, 1, "#ffd048"],
  [6, 1, "#ff961e"],
  [7, 2, "#fff0be"],
  [8, 1, "#f0f5ff"],
  [8, 2, "#ffd048"],
];

const calendarSweeperDays = [
  "ooo1c1o",
  "o12cc2o",
  "o2Mc1oo",
  "o1c2Moo",
  "oo1c1oo",
];

const calendarSweeperInk: Record<string, string> = {
  "1": "#2f5fd0",
  "2": "#23804f",
};

export const previews: Record<string, Preview> = {
  "calendar-sweeper": {
    surface: "#f2ede2",
    behavior: "Calendar · Range · Unavailable dates",
    art: (
      <svg viewBox="0 0 104 80">
        <rect x="2" y="0" width="100" height="6" fill={ink} />
        {calendarSweeperDays.flatMap((row, y) =>
          row.split("").map((cell, x) => {
            const left = 2 + x * 14.5;
            const top = 10 + y * 14;
            const isClosed = cell === "c" || cell === "M";
            return (
              <g key={`${x}-${y}`}>
                <rect
                  x={left}
                  y={top}
                  width="12.5"
                  height="12"
                  fill={isClosed ? "#fffdf8" : "#e2dac8"}
                  stroke={isClosed ? "#cfc4ae" : "none"}
                />
                {calendarSweeperInk[cell] ? (
                  <rect
                    x={left + 4.25}
                    y={top + 3.5}
                    width="4"
                    height="5"
                    fill={calendarSweeperInk[cell]}
                  />
                ) : null}
                {cell === "M" ? (
                  <rect
                    x={left + 1.5}
                    y={top + 4}
                    width="9.5"
                    height="4"
                    fill={red}
                    transform={`rotate(-10 ${left + 6.25} ${top + 6})`}
                  />
                ) : null}
              </g>
            );
          }),
        )}
        <circle
          cx="9.25"
          cy="16"
          r="6.5"
          fill="none"
          stroke={red}
          strokeWidth="1.6"
        />
      </svg>
    ),
  },
  "accordion-platformer": {
    surface: "#86e9cb",
    behavior: "Accordion · Platformer",
    art: (
      <svg viewBox="0 0 104 80" fill={ink}>
        <path d="M1 59h32v12H1zm35-20h32v12H36zm35-20h32v12H71zM80 2h20l-5 5 5 5H83v7h-3z" />
        <path
          d="M36 54h32v5H36zm0 8h32v5H36zm35-28h32v5H71zm0 8h32v5H71zm0 8h32v5H71z"
          opacity=".45"
        />
        <path d="M8 39h4v4h10v-4h4v6h3v10h-4v2h-4v-2h-8v2H9v-2H5V45h3z" />
        <path d="M15 46h3v4h-3zm7 0h3v4h-3z" fill="white" />
        <path
          d="m50 10 8 10-8 10-8-10z"
          fill={amber}
          stroke={ink}
          strokeWidth="2.5"
        />
      </svg>
    ),
  },
  "combobox-adventure": {
    surface: "#0a0e13",
    isOutlined: true,
    behavior: "Combobox · Chips · Live region",
    art: (
      <svg viewBox="0 0 104 80">
        <rect x="64" y="4" width="10" height="22" fill="#2a3644" />
        <rect x="62" y="2" width="14" height="6" fill={amber} />
        <path d="M76 5 104 -6V16Z" fill={amber} fillOpacity="0.25" />
        <rect
          x="4"
          y="16"
          width="70"
          height="32"
          fill="#10161d"
          stroke="#2a3644"
          strokeWidth="1.5"
        />
        <rect x="4" y="20" width="70" height="9" fill="#1b2530" />
        <rect x="9" y="23" width="16" height="3" fill="#8b96a3" />
        <rect x="28" y="23" width="18" height="3" fill={amber} />
        <rect x="9" y="33" width="16" height="3" fill="#8b96a3" />
        <rect x="28" y="33" width="12" height="3" fill={amber} />
        <rect x="9" y="41" width="16" height="3" fill="#8b96a3" />
        <rect x="28" y="41" width="22" height="3" fill={amber} />
        <rect
          x="4"
          y="54"
          width="96"
          height="14"
          fill="#0b1016"
          stroke={amber}
          strokeWidth="1.5"
        />
        <path
          d="M9 58 12 61 9 64"
          fill="none"
          stroke={amber}
          strokeWidth="1.5"
        />
        <rect x="16" y="59" width="22" height="4" fill="#e9e2d2" />
        <rect x="39" y="57" width="1.5" height="8" fill="#e9e2d2" />
        <rect
          x="4"
          y="72"
          width="22"
          height="7"
          fill={amber}
          fillOpacity="0.2"
          stroke={amber}
          strokeOpacity="0.5"
        />
        <rect
          x="29"
          y="72"
          width="16"
          height="7"
          fill={amber}
          fillOpacity="0.2"
          stroke={amber}
          strokeOpacity="0.5"
        />
      </svg>
    ),
  },
  "containment-breach": {
    surface: red,
    behavior: "Switch · Slider · Agent bridge · OTP",
    art: (
      <svg viewBox="0 0 104 80">
        <rect x="6" y="8" width="92" height="10" fill={ink} />
        <rect x="6" y="8" width="66" height="10" fill={amber} />
        <rect x="68" y="4" width="8" height="18" fill={ink} />
        <rect x="6" y="26" width="28" height="20" fill={ink} />
        <rect
          x="38"
          y="26"
          width="28"
          height="20"
          fill="none"
          stroke={ink}
          strokeWidth="2.5"
          strokeDasharray="4 3"
        />
        <rect x="70" y="26" width="28" height="20" fill={ink} />
        <rect x="19" y="32" width="10" height="8" fill={emerald} />
        <rect x="75" y="32" width="10" height="8" fill={amber} />
        <rect x="6" y="54" width="54" height="18" fill={ink} />
        <rect x="12" y="60" width="8" height="6" fill={amber} />
        <rect x="24" y="60" width="8" height="6" fill={amber} />
        <rect x="36" y="60" width="8" height="6" fill={amber} />
        <rect x="48" y="60" width="8" height="6" fill={amber} />
        <rect x="66" y="54" width="32" height="18" fill={amber} />
        <polygon points="82,58 90,69 74,69" fill={ink} />
      </svg>
    ),
  },
  "doom-grid": {
    surface: ink,
    isOutlined: true,
    behavior: "Grid · Screen reader",
    art: (
      <svg viewBox="0 0 96 80">
        {doomGridCells.flatMap((row, y) =>
          row.map((opacity, x) =>
            opacity === 0 ? null : (
              <rect
                key={`${x}-${y}`}
                x={x * 16}
                y={y * 16}
                width="14"
                height="14"
                fill={opacity === 2 ? amber : red}
                opacity={opacity === 2 ? 1 : opacity}
              />
            ),
          ),
        )}
      </svg>
    ),
  },
  "find-dungeon": {
    surface: "#1a1511",
    isOutlined: true,
    behavior: "Accordion · beforematch · Tree",
    art: (
      <svg viewBox="0 0 104 80">
        <rect
          x="4"
          y="4"
          width="96"
          height="14"
          fill={ink}
          stroke="#463a2a"
          strokeWidth="1.5"
        />
        <rect x="10" y="9" width="32" height="4" fill="#6b5e4c" />
        <rect x="84" y="8" width="10" height="6" fill="#463a2a" />

        <rect
          x="4"
          y="22"
          width="96"
          height="28"
          fill="#261f16"
          stroke={amber}
          strokeWidth="2"
        />
        <rect x="10" y="28" width="44" height="5" fill={amber} />
        <circle
          cx="80"
          cy="36"
          r="5"
          fill="none"
          stroke={amber}
          strokeWidth="2"
        />
        <path d="M84 39L92 45" stroke={amber} strokeWidth="2" />
        <rect
          x="10"
          y="38"
          width="54"
          height="4"
          fill="#ede4d3"
          fillOpacity="0.65"
        />

        <rect
          x="4"
          y="54"
          width="46"
          height="10"
          fill={ink}
          stroke={red}
          strokeWidth="1.5"
        />
        <rect x="10" y="57" width="24" height="4" fill={red} />

        <rect
          x="54"
          y="54"
          width="46"
          height="22"
          fill={ink}
          stroke={amber}
          strokeWidth="1.5"
        />
        <rect x="60" y="59" width="20" height="3.5" fill={amber} />
        <rect x="66" y="66" width="26" height="3.5" fill={emerald} />
        <rect
          x="4"
          y="68"
          width="46"
          height="8"
          fill={ink}
          stroke="#463a2a"
          strokeWidth="1.5"
        />
      </svg>
    ),
  },
  "form-boss": {
    surface: "#8060d6",
    behavior: "Field · Select · Date picker · OTP · Checkbox",
    art: (
      <svg viewBox="0 0 96 80" shapeRendering="crispEdges">
        <path
          fill={ink}
          d="M16 14h64v58H16zM6 2h8v8h12v10H10v-6H6zm84 0h-8v8H70v10h16v-6h4z"
        />
        <path fill="#fff6d9" d="M20 18h56v50H20z" />
        <path fill={red} d="M26 22h6v4h-6zm10 0h22v4H36zM26 54h44v8H26z" />
        <path
          fill={ink}
          d="M24 30h8v4h8v4h4v6H28v-4h-4zm48 0h-8v4h-8v4h-4v6h16v-4h4zM40 46h16v4H40z"
        />
        <path fill={red} d="M30 38h8v4h-8zm28 0h8v4h-8z" />
      </svg>
    ),
  },
  "grid-snake": {
    surface: "#090f1a",
    isOutlined: true,
    behavior: "Grid · Live region",
    art: (
      <svg viewBox="0 0 104 80">
        <g fill="none" stroke="#1c2840" strokeWidth="1">
          {Array.from({ length: 10 }, (_, index) => (
            <path key={`v${index}`} d={`M${8 + index * 10} 6V78`} />
          ))}
          {Array.from({ length: 7 }, (_, index) => (
            <path key={`h${index}`} d={`M8 ${12 + index * 10}H98`} />
          ))}
        </g>
        <rect x="8" y="0" width="90" height="6" fill="#1c2840" />
        <rect x="0" y="12" width="6" height="66" fill="#1c2840" />
        {gridSnakeBody.map(([x, y, fill]) => (
          <rect
            key={`${x}-${y}`}
            x={9 + x * 10}
            y={13 + y * 10}
            width="8"
            height="8"
            fill={fill}
          />
        ))}
        <rect
          x="88"
          y="22"
          width="10"
          height="10"
          fill="none"
          stroke="#3ddc97"
          strokeWidth="2"
        />
        <rect x="69" y="63" width="8" height="8" fill={amber} />
      </svg>
    ),
  },
  "kanban-push": {
    surface: "#e4fa77",
    behavior: "Kanban · Card transfer · Grid focus",
    art: (
      <svg viewBox="0 0 104 80" fill={ink}>
        <path d="M2 5h30v6H2zm35 0h30v6H37zm35 0h30v6H72z" />
        <rect x="2" y="17" width="30" height="24" rx="3" />
        <rect x="37" y="48" width="30" height="24" rx="3" />
        <path d="M8 23h18v4H8zm0 8h12v4H8z" fill={amber} />
        <path d="M43 54h18v4H43zm0 8h12v4H43z" fill={violet} />
        <path
          d="M40 29h21m-8-8 8 8-8 8"
          stroke={ink}
          strokeWidth="4"
          fill="none"
        />
        <rect
          x="74"
          y="18"
          width="26"
          height="22"
          rx="3"
          stroke={ink}
          strokeWidth="3"
          strokeDasharray="4 3"
          fill="none"
        />
      </svg>
    ),
  },
  "slider-3d": {
    surface: amber,
    behavior: "Slider · Raycaster",
    art: (
      <svg viewBox="0 0 104 80">
        {[
          [6, 6, 68, ink],
          [16, 12, 56, ink],
          [26, 18, 44, red],
          [36, 22, 36, red],
          [46, 26, 28, red],
          [56, 26, 28, red],
          [66, 22, 36, sky],
          [76, 16, 48, ink],
          [86, 10, 60, ink],
        ].map(([x, y, h, fill]) => (
          <g key={String(x)}>
            <rect
              x={Number(x) + 3}
              y="2"
              width="2"
              height="76"
              fill={ink}
              fillOpacity="0.18"
            />
            <rect
              x={Number(x)}
              y={Number(y)}
              width="8"
              height={Number(h)}
              fill={String(fill)}
            />
            <rect
              x={Number(x) - 1}
              y={Number(y) - 2}
              width="10"
              height="3.5"
              fill={ink}
            />
            <rect
              x={Number(x) - 1}
              y={Number(y) + Number(h) - 1.5}
              width="10"
              height="3.5"
              fill={ink}
            />
          </g>
        ))}
      </svg>
    ),
  },
  "popup-storm": {
    surface: "#16111e",
    isOutlined: true,
    behavior: "Popover · spatialMove · AlertDialog",
    art: (
      <svg viewBox="0 0 104 80">
        <g stroke="#c9a96a" strokeOpacity="0.3" strokeWidth="1">
          <line x1="20" y1="22" x2="52" y2="40" />
          <line x1="52" y1="40" x2="82" y2="24" />
          <line x1="52" y1="40" x2="26" y2="62" />
          <line x1="52" y1="40" x2="80" y2="60" />
        </g>
        <circle cx="20" cy="22" r="3" fill="#c9a96a" fillOpacity="0.45" />
        <circle cx="26" cy="62" r="3" fill="#c9a96a" fillOpacity="0.45" />
        <circle cx="80" cy="60" r="3" fill="#c9a96a" fillOpacity="0.45" />
        <rect
          x="77"
          y="19"
          width="10"
          height="10"
          transform="rotate(45 82 24)"
          fill={emerald}
        />
        <circle
          cx="52"
          cy="40"
          r="11"
          fill="none"
          stroke={sky}
          strokeWidth="2"
        />
        <polygon points="52,32 59,46 52,43 45,46" fill="#e6cf9a" />
        <circle cx="28" cy="36" r="7" fill={red} />
        <rect x="64" y="42" width="16" height="10" rx="2" fill={amber} />
        <rect x="12" y="10" width="26" height="6" rx="2" fill={violet} />
        <circle cx="68" cy="14" r="5" fill={pink} />
      </svg>
    ),
  },
  "menu-tetris": {
    surface: pink,
    behavior: "Menubar · Toolbar · Roving focus",
    art: (
      <svg viewBox="0 0 104 80">
        <g fill={ink}>
          <rect x="8" y="4" width="42" height="13" />
          <rect x="36" y="17" width="14" height="13" />
          <rect x="66" y="12" width="14" height="13" />
          <rect x="66" y="25" width="28" height="13" />
          <rect x="66" y="38" width="14" height="13" />
          <rect x="0" y="54" width="104" height="13" />
          <rect x="0" y="67" width="104" height="13" />
        </g>
        <rect x="28" y="54" width="14" height="13" fill={amber} />
        <g fill={pink}>
          <rect x="56" y="54" width="10" height="13" />
          <rect x="14" y="67" width="1.5" height="13" />
          <rect x="42" y="67" width="1.5" height="13" />
          <rect x="70" y="67" width="1.5" height="13" />
        </g>
      </svg>
    ),
  },
  "toast-rhythm": {
    surface: violet,
    behavior: "Toast · Swipe · Live region",
    art: (
      <svg viewBox="0 0 104 80">
        {[
          [4, 0.9, sky],
          [30, 0.55, red],
          [56, 0.15, sky],
        ].map(([y, left, accent]) => (
          <g key={String(y)} transform={`translate(0 ${String(y)})`}>
            <rect x="6" y="0" width="92" height="20" rx="6" fill={ink} />
            <rect x="11" y="5" width="10" height="10" rx="3" fill={amber} />
            <rect x="25" y="6" width="34" height="3" fill="#ede4d3" />
            <rect x="25" y="11" width="22" height="3" fill="#6b6478" />
            <rect
              x="70"
              y="5"
              width="22"
              height="10"
              rx="5"
              fill={accent === red ? "none" : String(accent)}
              stroke={String(accent)}
              strokeWidth="1.5"
            />
            <rect
              x="11"
              y="17"
              width={81 * Number(left)}
              height="1.5"
              fill={String(accent)}
            />
          </g>
        ))}
      </svg>
    ),
  },
};

export const fallbackPreview: Preview = {
  surface: "#17151c",
  isOutlined: true,
  behavior: "Keyboard · Screen reader",
  art: (
    <svg viewBox="0 0 104 80">
      <rect
        x="2"
        y="2"
        width="100"
        height="76"
        fill="none"
        stroke="#9a95a6"
        strokeWidth="2"
        strokeDasharray="6 6"
      />
    </svg>
  ),
};
