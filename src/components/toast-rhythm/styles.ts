export const css = `
[data-toast-rhythm] {
  --action: #5ec8ff;
  --swipe: #ff7a6b;
  --stack-top: 188px;
  --toast: 64px;
  --lane-height: clamp(260px, calc(100dvh - var(--stack-top) - 76px), 480px);
}

@media (min-width: 640px) and (min-height: 700px) {
  [data-toast-rhythm] {
    --stack-top: 236px;
  }
}

[data-toast-rhythm] [data-slot="toast-region"] {
  position: fixed;
  inset: auto;
  top: var(--stack-top);
  left: 50%;
  translate: -50% 0;
  width: min(420px, calc(100vw - 24px));
  height: var(--lane-height);
  margin: 0;
  padding: 0;
  border: 0;
  overflow: visible;
  background: transparent;
  color: inherit;
  transition: opacity 200ms;
}

[data-toast-rhythm][data-status="paused"] [data-slot="toast-region"] {
  opacity: 0.15;
}

[data-toast-rhythm] .toast-rhythm-note {
  --y: calc((1 - var(--lane, 1)) * (var(--lane-height) - var(--toast)));
  position: absolute;
  inset-inline: 0;
  top: 0;
  z-index: calc(10 + var(--toast-index));
  display: flex;
  align-items: center;
  gap: 12px;
  height: var(--toast);
  padding: 10px 10px 14px 12px;
  overflow: hidden;
  border: 1px solid #ffffff1f;
  border-radius: 18px;
  background: #1b1c27f2;
  box-shadow: 0 -6px 24px #00000080;
  backdrop-filter: blur(18px);
  translate: var(--toast-swipe-x, 0px) calc(var(--y) + var(--toast-swipe-y, 0px));
  transition-property: opacity, scale, border-color, box-shadow;
  transition-duration: 220ms;
  transition-timing-function: cubic-bezier(0.2, 0.8, 0.2, 1);
  user-select: none;
  touch-action: none;
}

[data-toast-rhythm] .toast-rhythm-note[data-starting-style] {
  opacity: 0;
}

[data-toast-rhythm] .toast-rhythm-note[data-due] {
  border-color: var(--due);
  box-shadow: 0 0 0 1px var(--due), 0 0 28px color-mix(in srgb, var(--due) 45%, transparent);
}

[data-toast-rhythm] .toast-rhythm-note[data-kind="action"] {
  --due: var(--action);
}

[data-toast-rhythm] .toast-rhythm-note[data-kind="swipe"] {
  --due: var(--swipe);
}

[data-toast-rhythm] .toast-rhythm-note[data-swiping] {
  transition: none;
}

[data-toast-rhythm] .toast-rhythm-note[data-ending-style] {
  opacity: 0;
  transition-property: translate, opacity, scale, border-color, filter;
}

[data-toast-rhythm] .toast-rhythm-note[data-ending-style]:is([data-exit="swipe"], [data-swipe-direction="right"]) {
  translate: calc(100% + 40px) var(--y);
}

[data-toast-rhythm] .toast-rhythm-note[data-ending-style][data-swipe-direction="up"] {
  translate: 0 calc(var(--y) - 80px);
}

[data-toast-rhythm] .toast-rhythm-note[data-ending-style][data-result]:not([data-result="miss"]):not([data-kind="swipe"]) {
  scale: 1.06;
  border-color: var(--action);
}

[data-toast-rhythm] .toast-rhythm-note[data-ending-style][data-result="miss"] {
  translate: 0 calc(var(--y) + 24px);
  filter: grayscale(1);
}

[data-toast-rhythm] .toast-rhythm-now {
  position: fixed;
  top: calc(var(--stack-top) + var(--lane-height) + 3px);
  left: 50%;
  translate: -50% 0;
  width: min(440px, calc(100vw - 12px));
  height: 2px;
  border-radius: 1px;
  background: linear-gradient(90deg, transparent, #ffffffb3 12%, #ffffffb3 88%, transparent);
  box-shadow: 0 0 calc(4px + var(--pulse) * 14px) #ffffff80;
}

[data-toast-rhythm] .toast-rhythm-icon {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 34px;
  height: 34px;
  border-radius: 9px;
  color: #0b0c12;
  font-size: 15px;
  font-weight: 700;
}

[data-toast-rhythm] .toast-rhythm-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  flex-shrink: 0;
  min-width: 76px;
  height: 36px;
  padding: 0 14px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 600;
  line-height: 1;
}

[data-toast-rhythm] .toast-rhythm-button[data-kind="action"] {
  background: var(--action);
  color: #04131c;
}

[data-toast-rhythm] .toast-rhythm-button[data-kind="swipe"] {
  border: 1px solid color-mix(in srgb, var(--swipe) 60%, transparent);
  color: var(--swipe);
}

[data-toast-rhythm] .toast-rhythm-button:focus-visible {
  outline: 2px solid #ffffff;
  outline-offset: 2px;
}

[data-toast-rhythm] .toast-rhythm-chevron {
  font-size: 16px;
}

[data-toast-rhythm] .toast-rhythm-track {
  position: absolute;
  inset-inline: 12px;
  bottom: 6px;
  height: 3px;
  border-radius: 2px;
  background: #ffffff14;
  overflow: hidden;
}

[data-toast-rhythm] .toast-rhythm-bar {
  position: absolute;
  inset: 0;
  transform-origin: left;
  transform: scaleX(var(--left, 1));
  background: var(--due);
}

[data-toast-rhythm] .toast-rhythm-pop {
  animation: toast-rhythm-pop 360ms cubic-bezier(0.2, 0.8, 0.2, 1);
}

@keyframes toast-rhythm-pop {
  from {
    scale: 1.35;
    opacity: 0.4;
  }
}

@media (prefers-reduced-motion: reduce) {
  [data-toast-rhythm] .toast-rhythm-note,
  [data-toast-rhythm] .toast-rhythm-note[data-ending-style] {
    transition-property: opacity, border-color, box-shadow;
  }

  [data-toast-rhythm] .toast-rhythm-note[data-ending-style][data-result]:not([data-result="miss"]):not([data-kind="swipe"]) {
    scale: 1;
  }

  [data-toast-rhythm] .toast-rhythm-pop {
    animation: none;
  }
}
`;
