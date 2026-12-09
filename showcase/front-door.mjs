// Showcase front door: one port for Cloud Run in front of the unchanged `npm run start:local`.
//
// Why this exists: on the laptop the browser talks to two loopback addresses, the web app (https://127.0.0.1:5173,
// which proxies /api to the backend-for-frontend) and the identity mock (https://127.0.0.1:3101, for sign-in).
// Cloud Run gives a container one port and does HTTPS itself. So this file:
//   1. starts `scripts/start-local.ts` exactly as `npm run start:local` does (simulated mode, synthetic data pack);
//   2. waits for its ready line, then listens on $PORT (plain HTTP; Cloud Run adds HTTPS in front);
//   3. sends /runs/... (the identity mock's paths) to the identity mock and /api/... to the backend-for-frontend, as the
//      web dev server's own /api proxy does, and serves the web app's production build (made in the image) for the
//      rest. On Cloud Run the dev server's on-demand compiling stalls the first page, so the browser never uses it;
//      without a build (SHOWCASE_DEV_SERVER=1, or no build present) everything else goes to the dev server as before;
//   4. swaps the loopback addresses for the address the browser used, in both directions, so sign-in redirects,
//      the discovery document and the redirect address all line up. Signed tokens are never touched.
// It uses Node built-ins only and changes no product file. Showcase use only: not part of the governed product.
import { spawn } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { Agent, createServer as createSecureServer, request as httpsRequest } from "node:https";
import { extname, join, normalize } from "node:path";
import { gzipSync } from "node:zlib";

const PORT = Number(process.env.PORT ?? 8080);
const LOCAL_HTTPS = process.env.SHOWCASE_LOCAL_HTTPS === "1";
const READY_LIMIT_SECONDS = Number(process.env.SHOWCASE_READY_LIMIT_SECONDS ?? 300);

// The loopback addresses come from the same profile the local start uses, so a port change there is followed here.
const profile = JSON.parse(readFileSync("tests/fixtures/environment-profiles/simulated-local.json", "utf8"));
const IDENTITY_ORIGIN = new URL(profile.identity.trustedIssuer).origin; // https://127.0.0.1:3101
const WEB_ORIGIN = "https://127.0.0.1:5173"; // fixed in scripts/local-system/system-definition.ts (settingsPorts)
const BACKEND_ORIGIN = "https://127.0.0.1:4443"; // fixed in the same place (settingsPorts: backend)
const INTERNAL_ORIGINS = [WEB_ORIGIN, IDENTITY_ORIGIN];

// The web app's production build, made by the Dockerfile with the same profile the local start uses.
const STATIC_DIR = ".showcase/web";
const USE_STATIC = process.env.SHOWCASE_DEV_SERVER !== "1" && existsSync(join(STATIC_DIR, "index.html"));
const CONTENT_TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon",
  ".woff2": "font/woff2", ".woff": "font/woff", ".map": "application/json", ".txt": "text/plain; charset=utf-8",
};
// The same header the web dev server sets (apps/web/vite.config.ts): only Teams hosts may frame the app.
const FRAME_ANCESTORS = "frame-ancestors teams.microsoft.com *.teams.microsoft.com teams.cloud.microsoft *.cloud.microsoft *.office.com *.microsoft365.com";

// Only these bodies are read and rewritten; anything else (images, event streams) passes straight through.
const REWRITABLE = /^(text\/html|text\/css|text\/plain|text\/javascript|application\/javascript|application\/json|application\/x-www-form-urlencoded)/i;

const log = (line) => process.stdout.write(`showcase: ${line}\n`);

// --- 1. start the hub, as `npm run start:local` does ---------------------------------------------------------------
const hub = spawn("node_modules/.bin/tsx", ["scripts/start-local.ts"], { stdio: ["ignore", "inherit", "pipe"] });
hub.stderr.on("data", (chunk) => {
  process.stderr.write(chunk);
  if (chunk.toString().includes("local-start: ready-in-seconds=")) openFrontDoor();
});
hub.on("exit", (code) => {
  log(`the hub stopped (exit ${code}); stopping the container`);
  process.exit(code ?? 1);
});
for (const signal of ["SIGTERM", "SIGINT"]) process.once(signal, () => hub.kill(signal));
setTimeout(() => {
  if (!frontDoorOpen) {
    log(`the hub was not ready within ${READY_LIMIT_SECONDS} seconds`);
    hub.kill("SIGTERM");
  }
}, READY_LIMIT_SECONDS * 1000).unref();

// --- 2. address swapping ---------------------------------------------------------------------------------------------
const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// An origin appears plain (`https://127.0.0.1:5173`) or URL-encoded (`https%3A%2F%2F127.0.0.1%3A5173`).
const forms = (origin) => [origin, encodeURIComponent(origin)];
function swap(text, fromOrigins, toOrigin) {
  let result = text;
  for (const from of fromOrigins) {
    const [plain, encoded] = forms(from);
    const [toPlain, toEncoded] = forms(toOrigin);
    result = result.replaceAll(plain, toPlain).replace(new RegExp(escapeRegExp(encoded), "gi"), toEncoded);
  }
  return result;
}
// Towards the hub, the browser's address becomes the web app's (the identity mock knows only that redirect address).
const inward = (text, publicOrigin) => swap(text, [publicOrigin], WEB_ORIGIN);
// Towards the browser, both loopback addresses become the browser's address.
const outward = (text, publicOrigin) => swap(text, INTERNAL_ORIGINS, publicOrigin);

// --- 3. the one port -------------------------------------------------------------------------------------------------
let frontDoorOpen = false;
let agent;

function openFrontDoor() {
  if (frontDoorOpen) return;
  frontDoorOpen = true;
  // The hub made its own self-signed certificate at start; trust that one only, on the loopback leg.
  // A fresh loopback connection per request, never a pooled idle one. Cloud Run gives no CPU between requests, so the
  // hub cannot close an idle connection on time; reusing it after a pause (a person on the sign-in page) was reset
  // ("read ECONNRESET", a 502). A new loopback connection costs well under a millisecond.
  agent = new Agent({ ca: readFileSync(".local/tls/cert.pem"), keepAlive: false });
  // Cloud Run adds HTTPS itself. A local test needs HTTPS too, because the sign-in library refuses a plain-HTTP
  // identity address, so SHOWCASE_LOCAL_HTTPS=1 serves the hub's own self-signed certificate (browser warns).
  const server = LOCAL_HTTPS
    ? createSecureServer({ cert: readFileSync(".local/tls/cert.pem"), key: readFileSync(".local/tls/key.pem") }, handle)
    : createServer(handle);
  // The web app's live-reload socket is refused on purpose: a showcase never reloads itself.
  server.on("upgrade", (_request, socket) => socket.destroy());
  server.listen(PORT, "0.0.0.0", () => log(`front door open on port ${PORT} (web app: ${USE_STATIC ? "production build" : "dev server"})`));
}

function publicOriginOf(request) {
  const protocol = String(request.headers["x-forwarded-proto"] ?? (LOCAL_HTTPS ? "https" : "http")).split(",")[0].trim();
  return `${protocol}://${request.headers.host}`;
}

function handle(request, response) {
  const publicOrigin = publicOriginOf(request);
  const isIdentity = request.url.startsWith("/runs/");
  const isApi = request.url.startsWith("/api/") || request.url === "/api";
  if (USE_STATIC && !isIdentity && !isApi) return serveStatic(request, response, publicOrigin);
  const targetOrigin = isIdentity ? IDENTITY_ORIGIN : isApi && USE_STATIC ? BACKEND_ORIGIN : WEB_ORIGIN;
  const target = new URL(targetOrigin);

  const headers = { ...request.headers };
  headers.host = target.host;
  // Connection headers belong to the browser's leg only; the loopback leg closes after each request.
  delete headers.connection;
  delete headers["keep-alive"];
  delete headers["accept-encoding"]; // read bodies plain, so they can be rewritten; compressed again below
  for (const name of ["origin", "referer"]) if (headers[name]) headers[name] = inward(headers[name], publicOrigin);

  const bodyChunks = [];
  request.on("data", (chunk) => bodyChunks.push(chunk));
  request.on("end", () => {
    let body = Buffer.concat(bodyChunks);
    if (body.length > 0 && REWRITABLE.test(headers["content-type"] ?? "")) {
      body = Buffer.from(inward(body.toString("utf8"), publicOrigin));
    }
    if (body.length > 0) headers["content-length"] = String(body.length);

    const upstream = httpsRequest(
      { hostname: target.hostname, port: target.port, path: inward(request.url, publicOrigin), method: request.method, headers, agent },
      (reply) => answer(request, response, reply, publicOrigin),
    );
    upstream.on("error", (error) => {
      log(`upstream error for ${request.method} ${request.url}: ${error.message}`);
      if (!response.headersSent) response.writeHead(502, { "content-type": "text/plain" });
      response.end("The showcase could not reach the hub.");
    });
    upstream.end(body);
  });
}

function answer(request, response, reply, publicOrigin) {
  const headers = { ...reply.headers };
  for (const name of ["location", "content-security-policy", "access-control-allow-origin", "refresh"]) {
    if (headers[name]) headers[name] = outward(String(headers[name]), publicOrigin);
  }
  // Keep the showcase out of search engines.
  headers["x-robots-tag"] = "noindex, nofollow";

  if (!REWRITABLE.test(headers["content-type"] ?? "")) {
    response.writeHead(reply.statusCode ?? 502, headers);
    reply.pipe(response);
    return;
  }
  const chunks = [];
  reply.on("data", (chunk) => chunks.push(chunk));
  reply.on("end", () => {
    let body = Buffer.from(outward(Buffer.concat(chunks).toString("utf8"), publicOrigin));
    delete headers["transfer-encoding"];
    if (body.length > 1024 && /\bgzip\b/.test(String(request.headers["accept-encoding"] ?? ""))) {
      body = gzipSync(body);
      headers["content-encoding"] = "gzip";
      headers.vary = "accept-encoding";
    }
    headers["content-length"] = String(body.length);
    response.writeHead(reply.statusCode ?? 502, headers);
    response.end(body);
  });
}

// --- 4. the web app's production build -------------------------------------------------------------------------------
// Rewritten text files are kept per browser address, so each is rewritten and compressed once.
const staticCache = new Map();

function serveStatic(request, response, publicOrigin) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { allow: "GET, HEAD" });
    return response.end();
  }
  let path;
  try {
    path = normalize(decodeURIComponent(new URL(request.url, "http://x").pathname));
  } catch {
    response.writeHead(400);
    return response.end();
  }
  let file = join(STATIC_DIR, path);
  // Never outside the build folder.
  if (!file.startsWith(STATIC_DIR)) {
    response.writeHead(404);
    return response.end();
  }
  const isFile = (candidate) => existsSync(candidate) && statSync(candidate).isFile();
  if (!isFile(file)) {
    // An in-app address (no file extension) gets the app's page, as the dev server does; a missing file is a 404.
    if (extname(path) !== "") {
      response.writeHead(404, { "content-type": "text/plain" });
      return response.end("Not found.");
    }
    file = join(STATIC_DIR, "index.html");
  }
  const type = CONTENT_TYPES[extname(file)] ?? "application/octet-stream";
  const headers = {
    "content-type": type,
    "content-security-policy": FRAME_ANCESTORS,
    "x-robots-tag": "noindex, nofollow",
    "cache-control": file.endsWith("index.html") ? "no-cache" : "public, max-age=3600",
  };
  const gzip = /\bgzip\b/.test(String(request.headers["accept-encoding"] ?? ""));
  let body;
  if (REWRITABLE.test(type)) {
    const key = `${publicOrigin} ${file} ${gzip}`;
    body = staticCache.get(key);
    if (!body) {
      body = Buffer.from(outward(readFileSync(file, "utf8"), publicOrigin));
      if (gzip && body.length > 1024) body = gzipSync(body);
      staticCache.set(key, body);
    }
    if (gzip && body[0] === 0x1f && body[1] === 0x8b) {
      headers["content-encoding"] = "gzip";
      headers.vary = "accept-encoding";
    }
  } else {
    body = readFileSync(file);
  }
  headers["content-length"] = String(body.length);
  response.writeHead(200, headers);
  response.end(request.method === "HEAD" ? undefined : body);
}
