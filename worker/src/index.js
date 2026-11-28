const allowedOrigins = new Set([
  "https://deepak-c04.github.io",
  "http://localhost:8787",
  "http://127.0.0.1:8787"
]);

function cors(request) {
  const origin = request.headers.get("Origin");
  return {
    "Access-Control-Allow-Origin": allowedOrigins.has(origin) ? origin : "https://deepak-c04.github.io",
    "Access-Control-Allow-Methods": "GET, PUT, POST, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
}

function json(request, body, status = 200) {
  return new Response(body === null ? "" : JSON.stringify(body), {
    status,
    headers: Object.assign({ "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }, cors(request))
  });
}

function validPath(path) {
  return typeof path === "string" && path.length > 0 && path.length <= 240 && /^[a-zA-Z0-9_\-/]+$/.test(path);
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") return new Response(null, { headers: cors(request) });
    const url = new URL(request.url);
    if (url.pathname === "/health") return json(request, { ok: true });
    if (!url.pathname.startsWith("/v1/")) return json(request, { error: "Not found" }, 404);
    return env.AUCTION_STORE.get(env.AUCTION_STORE.idFromName("global")).fetch(request);
  }
};

export class AuctionStore {
  constructor(state) {
    this.state = state;
  }

  async fetch(request) {
    const url = new URL(request.url);
    if (request.method === "GET" && url.pathname === "/v1/doc") return this.getDoc(request, url.searchParams.get("path"));
    if (request.method === "PUT" && url.pathname === "/v1/doc") return this.putDoc(request);
    if (request.method === "DELETE" && url.pathname === "/v1/doc") return this.deleteDoc(request, url.searchParams.get("path"));
    if (request.method === "GET" && url.pathname === "/v1/collection") return this.collection(request, url.searchParams.get("prefix"));
    if (url.pathname === "/v1/lock") return this.lock(request);
    return json(request, { error: "Not found" }, 404);
  }

  async getDoc(request, path) {
    if (!validPath(path)) return json(request, { error: "Invalid document path" }, 400);
    const row = await this.state.storage.get("doc:" + path);
    return json(request, row ? { path, data: row.data } : null);
  }

  async putDoc(request) {
    const body = await request.json().catch(() => null);
    if (!body || !validPath(body.path) || body.data === undefined) return json(request, { error: "Invalid document" }, 400);
    if (JSON.stringify(body.data).length > 96_000) return json(request, { error: "Document is too large" }, 413);
    const key = "doc:" + body.path;
    const current = body.merge ? await this.state.storage.get(key) : null;
    const data = body.merge ? Object.assign({}, current?.data || {}, body.data) : body.data;
    await this.state.storage.put(key, { data, updatedAt: Date.now() });
    return json(request, { ok: true });
  }

  async deleteDoc(request, path) {
    if (!validPath(path)) return json(request, { error: "Invalid document path" }, 400);
    await this.state.storage.delete("doc:" + path);
    return json(request, { ok: true });
  }

  async collection(request, prefix) {
    if (!validPath(prefix)) return json(request, { error: "Invalid collection path" }, 400);
    const rows = await this.state.storage.list({ prefix: "doc:" + prefix + "/", limit: 250 });
    return json(request, Array.from(rows, ([key, value]) => ({ path: key.slice(4), data: value.data })));
  }

  async lock(request) {
    const body = await request.json().catch(() => null);
    if (!body || !validPath(body.path) || typeof body.holder !== "string" || !body.holder) return json(request, { error: "Invalid lock request" }, 400);
    const key = "lock:" + body.path;
    if (request.method === "DELETE") {
      const current = await this.state.storage.get(key);
      if (current?.holder === body.holder) await this.state.storage.delete(key);
      return json(request, { ok: true });
    }
    if (request.method !== "POST") return json(request, { error: "Method not allowed" }, 405);
    const ttlMs = Math.max(1000, Math.min(Number(body.ttlMs) || 4000, 15_000));
    const now = Date.now();
    const result = await this.state.storage.transaction(async (tx) => {
      const current = await tx.get(key);
      if (current?.expiresAt > now && current.holder !== body.holder) return { acquired: false };
      await tx.put(key, { holder: body.holder, expiresAt: now + ttlMs });
      return { acquired: true };
    });
    return json(request, result);
  }
}
