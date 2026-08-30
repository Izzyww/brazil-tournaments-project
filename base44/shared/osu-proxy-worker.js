// Cloudflare Worker — reverse proxy for osu.ppy.sh.
//
// Deploy this as a Cloudflare Worker (free tier is plenty) and set the worker's
// environment variable TOKEN to a random secret string. Then set the Base44 app
// secrets OSU_PROXY_URL (the worker's https://…workers.dev URL) and
// OSU_PROXY_TOKEN (the same TOKEN value) so the backend routes osu! API calls
// through it. This dodges the shared Base44 backend IP that osu! throttles.
//
// Deploy (one-time):
//   1. Go to https://dash.cloudflare.com → Workers & Pages → Create Worker.
//   2. Paste this file's contents as the worker script, then Deploy.
//   3. Settings → Variables → Add env var TOKEN = <your-random-secret>.
//   4. Copy the worker's *.workers.dev URL and give it + the TOKEN to Base44.
//
// The worker is a dumb passthrough: it forwards method, path, query, headers,
// and body to osu.ppy.sh and returns the response. Only the TOKEN gate stops
// strangers from using it as an open proxy.

const OSU_ORIGIN = "https://osu.ppy.sh";

export default {
  async fetch(request, env) {
    const token = env.TOKEN;
    if (token) {
      const sent = request.headers.get("x-proxy-token") || "";
      if (sent !== token) {
        return new Response("Forbidden", { status: 403 });
      }
    }

    const inUrl = new URL(request.url);
    const target = new URL(OSU_ORIGIN + inUrl.pathname + inUrl.search);

    // Copy headers but drop hop-by-hop / host so fetch rewrites them.
    const headers = new Headers(request.headers);
    headers.delete("host");
    headers.delete("x-proxy-token");

    const init = { method: request.method, headers, redirect: "manual" };
    if (request.method !== "GET" && request.method !== "HEAD") {
      init.body = await request.text();
    }

    let res;
    try {
      res = await fetch(target, init);
    } catch (e) {
      return new Response("upstream error: " + (e?.message || String(e)), { status: 502 });
    }

    const outHeaders = new Headers(res.headers);
    outHeaders.delete("content-encoding"); // already decoded by workers runtime
    outHeaders.set("access-control-allow-origin", "*");
    outHeaders.set("access-control-allow-headers", "*");
    outHeaders.set("access-control-allow-methods", "*");
    return new Response(res.body, { status: res.status, headers: outHeaders });
  },

  // Preflight for the CORS headers above (in case any caller is a browser).
  async options() {
    return new Response(null, {
      status: 204,
      headers: {
        "access-control-allow-origin": "*",
        "access-control-allow-headers": "*",
        "access-control-allow-methods": "*",
        "access-control-max-age": "86400",
      },
    });
  },
};