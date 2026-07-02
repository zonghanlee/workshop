// Snip — tiny URL shortener backend
// Zero npm dependencies; requires Bun runtime

const PORT = parseInt(process.env.PORT || "3000", 10);
const BASE_URL =
  process.env.BASE_URL ||
  (process.env.RAILWAY_PUBLIC_DOMAIN
    ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}`
    : `http://localhost:${PORT}`);
const PUBLIC_DIR = process.env.PUBLIC_DIR || null;

// ---------------------------------------------------------------------------
// In-memory store
// ---------------------------------------------------------------------------
const links = new Map(); // code -> { code, url, shortUrl, hits, createdAt }

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const BASE62 =
  "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

function randomCode(len = 6) {
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => BASE62[b % 62]).join("");
}

function isValidUrl(str) {
  try {
    const { protocol } = new URL(str);
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
}

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...CORS_HEADERS },
  });
}

async function serveStatic(pathname) {
  if (!PUBLIC_DIR) return null;
  const relative = pathname === "/" ? "index.html" : pathname.slice(1);
  // Guard against path traversal
  if (relative.includes("..") || relative.startsWith("/")) return null;
  const fullPath = `${PUBLIC_DIR}/${relative}`;
  try {
    const file = Bun.file(fullPath);
    if (await file.exists()) {
      return new Response(file, { headers: { ...CORS_HEADERS } });
    }
  } catch {
    // fall through
  }
  return null;
}

// ---------------------------------------------------------------------------
// Server
// ---------------------------------------------------------------------------
const server = Bun.serve({
  port: PORT,

  async fetch(req) {
    const { pathname } = new URL(req.url);
    const method = req.method;

    // CORS preflight
    if (method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    // POST /api/links — create a short link
    if (method === "POST" && pathname === "/api/links") {
      let body;
      try {
        body = await req.json();
      } catch {
        return json({ error: "Invalid JSON" }, 400);
      }

      if (!body?.url || !isValidUrl(body.url)) {
        return json(
          { error: "Missing or invalid URL — must start with http:// or https://" },
          400
        );
      }

      let code;
      do {
        code = randomCode();
      } while (links.has(code));

      const entry = {
        code,
        url: body.url,
        shortUrl: `${BASE_URL}/${code}`,
        hits: 0,
        createdAt: new Date().toISOString(),
      };
      links.set(code, entry);

      return json(entry, 201);
    }

    // GET /api/links — list all links
    if (method === "GET" && pathname === "/api/links") {
      return json([...links.values()]);
    }

    // All remaining GET requests
    if (method === "GET") {
      // Static files win over short codes (per spec)
      if (PUBLIC_DIR) {
        const staticRes = await serveStatic(pathname);
        if (staticRes) return staticRes;
      }

      // Short-code redirect (single path segment only)
      if (pathname.length > 1 && !pathname.startsWith("/api/")) {
        const code = pathname.slice(1);
        if (!code.includes("/")) {
          const entry = links.get(code);
          if (entry) {
            entry.hits += 1;
            return new Response(null, {
              status: 302,
              headers: { Location: entry.url, ...CORS_HEADERS },
            });
          }
        }
      }

      return json({ error: "Not found" }, 404);
    }

    return json({ error: "Not found" }, 404);
  },
});

console.log(`Snip listening on port ${server.port}`);
console.log(`BASE_URL: ${BASE_URL}`);
if (PUBLIC_DIR) console.log(`Serving static files from: ${PUBLIC_DIR}`);
