// Guest profile for the Base44 editor preview ONLY.
//
// `import.meta.env.DEV` is true on the Vite dev server (the editor preview) and is
// replaced by `false` when the app is built for publishing, so the published site can
// never hand out this profile: real visitors always go through the osu! login.
// The editor preview can also run a built bundle, so the preview/sandbox/localhost host counts too.
const PREVIEW_HOST = typeof window !== "undefined" && /(^|[.-])(preview|sandbox|localhost)|^127\.0\.0\.1$/i.test(window.location.hostname);
export const IS_PREVIEW = import.meta.env.DEV === true || PREVIEW_HOST;

const AVATAR_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#f2b10d"/><circle cx="32" cy="24" r="11" fill="#0e1b14"/><path d="M10 58c2-13 11-20 22-20s20 7 22 20z" fill="#0e1b14"/></svg>';

// Predefined info: enough to pass the site gates (Brazilian flag) and fill the pages
// that read the logged-in player. It has no osu! identity and no token, so every
// action that needs a real login (signups, score submits, admin) still refuses it.
export const GUEST_SESSION = Object.freeze({
  osu_user_id: "",
  username: "Convidado",
  avatar_url: `data:image/svg+xml;utf8,${encodeURIComponent(AVATAR_SVG)}`,
  global_rank: 25000,
  country_rank: 450,
  pp: 3500,
  accuracy: 97.5,
  play_count: 12000,
  country_code: "BR",
  playstyle: ["mouse"],
  // UI-only: lets the preview open the admin screens. The server never trusts this
  // (no token), so real admin actions and data calls are still refused.
  isAdmin: true,
  roles: ["admin", "news", "pooler", "ref"],
  isStaff: true,
  isOwcPlayer: false,
  alreadyRegistered: false,
});