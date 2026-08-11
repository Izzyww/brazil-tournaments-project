import { useEffect } from "react";

const COLORS = [
  "#F2C94C", // primary yellow
  "#00F5A0", // accent green
  "#FF6B6B",
  "#4DABF7",
  "#FFB36B",
];

export default function ClickRipple() {
  useEffect(() => {
    const handler = (e) => {
      const ring = document.createElement("span");
      const color = COLORS[Math.floor(Math.random() * COLORS.length)];
      const size = 20;
      ring.style.cssText = `
        position: fixed;
        left: ${e.clientX - size / 2}px;
        top: ${e.clientY - size / 2}px;
        width: ${size}px;
        height: ${size}px;
        border: 2px solid ${color};
        border-radius: 9999px;
        pointer-events: none;
        z-index: 9999;
        transform: translate(0,0) scale(0);
        opacity: 0.9;
        animation: click-ripple 600ms ease-out forwards;
        mix-blend-mode: screen;
      `;
      document.body.appendChild(ring);
      ring.addEventListener("animationend", () => ring.remove());
    };
    window.addEventListener("pointerdown", handler);
    return () => window.removeEventListener("pointerdown", handler);
  }, []);

  return null;
}