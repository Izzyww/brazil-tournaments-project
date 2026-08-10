import { useNavigate } from "react-router-dom";
import confetti from "canvas-confetti";
import { Button } from "@/components/ui/button";

const DEFAULT_COLORS = ["#F2C94C", "#00F5A0", "#ffffff"];

export default function PopButton({ children, onClick, to, colors, ...props }) {
  const navigate = useNavigate();

  const handle = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    confetti({
      particleCount: 26,
      spread: 55,
      startVelocity: 26,
      ticks: 55,
      origin: {
        x: (r.left + r.width / 2) / window.innerWidth,
        y: (r.top + r.height / 2) / window.innerHeight,
      },
      colors: colors || DEFAULT_COLORS,
    });
    if (to) navigate(to);
    if (onClick) onClick(e);
  };

  return (
    <Button onClick={handle} {...props}>
      {children}
    </Button>
  );
}