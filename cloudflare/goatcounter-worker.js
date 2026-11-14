// Cloudflare Worker: passes the visit counter through your own address, so ad blockers (which block goatcounter.com) let it through.
// Paste this whole file into a Cloudflare Worker. Two addresses are served:
//   /m.js  -> GoatCounter's counting script
//   /m     -> the counter itself (forwards each visit/event to your GoatCounter panel)
const SITE = "https://ignavilla.goatcounter.com";      // your GoatCounter panel

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*" };
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });

    if (url.pathname === "/m.js") {
      const js = await fetch("https://gc.zgo.at/count.js", { cf: { cacheTtl: 86400, cacheEverything: true } });
      return new Response(js.body, { status: js.status, headers: { ...cors, "Content-Type": "application/javascript", "Cache-Control": "public, max-age=86400" } });
    }

    if (url.pathname === "/m") {
      const headers = new Headers();
      for (const h of ["user-agent", "referer", "accept-language", "content-type"]) if (request.headers.get(h)) headers.set(h, request.headers.get(h));
      headers.set("X-Forwarded-For", request.headers.get("CF-Connecting-IP") || "");
      const init = { method: request.method, headers };
      if (request.method === "POST") init.body = await request.arrayBuffer();
      const res = await fetch(SITE + "/count" + url.search, init);
      return new Response(res.body, { status: res.status, headers: { ...cors, "Content-Type": res.headers.get("Content-Type") || "image/gif", "Cache-Control": "no-store" } });
    }

    return new Response("Not found", { status: 404 });
  },
};
