import { Link } from "react-router-dom";

export default function HoverLink({ to, href, external, onClick, children, className = "" }) {
  const content = (
    <span className="relative inline-flex items-center rounded-md px-2 py-0.5">
      <span className="absolute inset-0 origin-left scale-x-90 rounded-lg border border-border bg-card opacity-0 shadow-sm transition-all duration-200 ease-out group-hover:scale-x-100 group-hover:opacity-100" />
      <span className="relative transition-transform duration-200 ease-out group-hover:translate-x-0.5">
        {children}
      </span>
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