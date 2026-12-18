import styles from "./form-boss.module.css";

const ink = "#140e30";
const paper = "#fff6d9";

export function Boss({
  defeated,
  phase,
}: {
  defeated: boolean;
  phase: number;
}) {
  return (
    <svg
      className={styles.boss}
      viewBox="0 0 60 40"
      shapeRendering="crispEdges"
    >
      {[false, true].map((mirror) => (
        <g
          key={String(mirror)}
          transform={mirror ? "translate(60 0) scale(-1 1)" : ""}
        >
          <g className={styles.wing}>
            <path
              fill={ink}
              d="M20 15h-3v-3h-3V9h-3V7H7V5H2v4H1v5H0v16h2v-2h3v-1h4v2h2v3h3v-2h5v2h2z"
            />
            <path
              fill="#a44bd9"
              d="M18 17h-3v-4h-3v-2H9V9H6V7H4v5H3v6H2v7h2v-2h6v2h2v2h2v-1h4z"
            />
            <path fill="#ff80c6" d="M4 7h2v2h4v2h2v2h3v2h-3v-2H9v-2H6v-1H4z" />
            <path
              fill="#602696"
              d="M4 14h2v2h3v2h2v3H4v2H2v-5h2zm9 6h2v2h3v3h-5z"
            />
            <path
              fill={ink}
              d="M5 12h2v2H5zm2 2h3v2H7zm3 2h2v3h-2zm2 3h2v4h-2zm-1 4h2v4h-2z"
            />
          </g>
          <path fill={ink} d="M22 8h-3V6h-2V0h-3v2h-2v3h-1v6h2v3h3v2h7z" />
          <path fill="#ff8728" d="M15 4v4h2v2h4v4h-4v-2h-2v-2h-2V5h1V4z" />
          <path fill="#ffe370" d="M15 3v5h2v2h-3V8h-1V5h1V3z" />
        </g>
      ))}
      <path
        fill={ink}
        d="M17 7h26v2h2v26h-2v2h-4v-2h-4v2h-4v-2h-3v2h-4v-2h-4v2h-4v-2h-1V9h2z"
      />
      <path
        fill="#b8a2e3"
        d="M18 9h25v24h-5v-1h-4v2h-2v-2h-5v2h-2v-2h-6v2h-2V10h1z"
      />
      <path fill={paper} d="M18 9h23v22H18z" />
      <path fill="#e64962" d="M20 11h3v2h-3zm5 0h12v2H25z" />
      <path fill="#e0cbea" d="M20 26h20v3H20z" />
      <path
        fill="#8672ad"
        d="M21 27h2v1h-2zm3 0h2v1h-2zm3 0h2v1h-2zm3 0h2v1h-2z"
      />
      <path fill="#ff4866" d="M34 27h5v1h-5z" />
      {defeated ? (
        <path
          stroke={ink}
          strokeWidth="2"
          d="m21 16 5 5m0-5-5 5m13-5 5 5m0-5-5 5m-12 2h6"
        />
      ) : (
        <>
          {[false, true].map((mirror) => (
            <g
              key={String(mirror)}
              transform={mirror ? "translate(60 0) scale(-1 1)" : ""}
            >
              <path fill={ink} d="M19 14h3v1h2v1h2v1h2v4h-7v-2h-1v-3h-1z" />
              <path
                fill={phase >= 2 ? "#ff8b24" : "#ff2c52"}
                d="M22 17h2v1h2v2h-4z"
              />
              <path fill="#fff" d="M24 18h1v1h-1z" />
              <path fill="#ff9e9f" d="M19 21h2v2h-2zm3 1h1v1h-1z" />
            </g>
          ))}
          <path fill={ink} d="M25 21h2v1h6v-1h2v3h-2v1h-6v-1h-2z" />
          <path fill="white" d="M26 22h1v2h-1zm7 0h1v2h-1z" />
          <path fill="#ff5f83" d="M29 24h2v1h-2z" />
        </>
      )}
    </svg>
  );
}

export function Heart({ filled }: { filled: boolean }) {
  return (
    <svg
      aria-hidden="true"
      width="22"
      height="20"
      viewBox="0 0 11 10"
      shapeRendering="crispEdges"
    >
      <path
        fill={filled ? "#ff4969" : "#70678e"}
        d="M1 0h3v1h1v1h1V1h1V0h3v1h1v4h-1v1H9v1H8v1H7v1H6v1H5V9H4V8H3V7H2V6H1V5H0V1h1z"
      />
      {filled && (
        <>
          <path fill="#ffb6c7" d="M1 1h3v1H2v1H1z" />
          <path
            fill="#c32459"
            d="M9 2h2v3h-1v1H9v1H8v1H7v1H6v1H5V8h1V7h1V6h1V5h1z"
          />
        </>
      )}
    </svg>
  );
}

export function Sword() {
  return (
    <svg
      aria-hidden="true"
      width="22"
      height="22"
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      fill="currentColor"
    >
      <path d="M15 1h-4v1h-1v1H9v1H8v1H7v1H6v1H5v2h2v2h2v-1h1V9h1V8h1V7h1V6h1V5h1zM2 7h2v2H2zm2 2h2v2H4zm2 2h2v2H6zm2 2h2v2H8zM3 11h2v2H3zm-2 2h2v2H1z" />
    </svg>
  );
}

export function Trophy() {
  return (
    <svg
      aria-hidden="true"
      width="96"
      height="66"
      viewBox="0 0 32 22"
      className="mx-auto"
      shapeRendering="crispEdges"
    >
      <path
        fill={ink}
        fillRule="evenodd"
        d="M9 1h14v2h4v6h-2v2h-4v2h-2v1h-1v3h3v4H11v-4h3v-3h-1v-1h-2v-2H7V9H5V3h4zM7 5v3h2V5zm16 0v3h2V5z"
      />
      <path
        fill="#f19a18"
        d="M11 3h10v7h-2v2h-2v1h-2v-1h-2v-2h-2zM13 18h6v2h-6z"
      />
      <path
        fill="#ffdb52"
        d="M11 3h8v6h-2v2h-4v-1h-2zM15 12h2v6h-2zM1 6h1v2h1v1H2v2H1V9H0V8h1zm27 6h1v2h2v1h-2v2h-1v-2h-2v-1h2z"
      />
      <path fill="#fff7bd" d="M12 4h2v4h-2z" />
    </svg>
  );
}
