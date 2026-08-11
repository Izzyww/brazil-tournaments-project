import { Link } from "react-router-dom";
import { MousePointer2 } from "lucide-react";

export default function HoverLink({ to, href, external, onClick, children, className = "" }) {
  const content = (
    <span className="inline-flex items-center gap-1.5">
      <MousePointer2 className="h-3.5 w-3.5 -translate-x-1 opacity-0 transition-all duration-200 ease-out group-hover:translate-x-0 group-hover:opacity-100" />
      <span className="transition-transform duration-200 ease-out group-hover:translate-x-0.5">{children}</span>
    </span>
  );
  const cls = `group ${className}`;
  if (to) {
    return (
      <Link to={to} onClick={onClick} className={cls}>
        {content}
      </Link>
    );
  }
  return (
    <a
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noreferrer" : undefined}
      onClick={onClick}
      className={cls}
    >
      {content}
    </a>
  );
}