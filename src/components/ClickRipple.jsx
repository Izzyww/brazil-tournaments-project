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
      const host = document.getElementById("hero-bg");
      if (!host) return;
      const rect = host.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      // Only render if the click lands within the hero background area
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) return;

      const ring = document.createElement("span");
      const color = COLORS[Math.floor(Math.random() * COLORS.length)];
      const size = 44;
      ring.style.cssText = `
        position: absolute;
        left: ${x - size / 2}px;
        top: ${y - size / 2}px;
        width: ${size}px;
        height: ${size}px;
        border: 2px solid ${color};
        border-radius: 9999px;
        pointer-events: none;
        transform: scale(1);
        opacity: 0.9;
        animation: click-ripple 650ms ease-out forwards;
      `;
      host.appendChild(ring);
      ring.addEventListener("animationend", () => ring.remove());
    };
    window.addEventListener("pointerdown", handler);
    return () => window.removeEventListener("pointerdown", handler);
  }, []);

  return null;
}