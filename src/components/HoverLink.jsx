import { Link } from "react-router-dom";

export default function HoverLink({ to, href, external, onClick, children, className = "" }) {
  const content = (
    <span className="inline-flex items-center rounded-md px-3 py-1.5 transition-colors hover:bg-secondary">
      {children}
    </span>
  );
  const cls = className;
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