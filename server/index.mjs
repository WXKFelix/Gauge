// Optional single-host deployment. The server has no backup decryption key.
import { createServer } from "node:http";
import { randomBytes, createHash } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import { extname } from "node:path";

process.umask(0o077);
const db = new DatabaseSync(process.env.BEARING_DB || "bearing.local");
db.exec("CREATE TABLE IF NOT EXISTS accounts (id TEXT PRIMARY KEY, revision INTEGER NOT NULL DEFAULT 0, data BLOB)");
const hash = value => createHash("sha256").update(value).digest("hex");
if (process.argv[2] === "create") {
  const token = randomBytes(32).toString("hex");
  db.prepare("INSERT INTO accounts(id) VALUES (?)").run(hash(token));
  console.log(token);
  db.close();
  process.exit(0);
}
const types = {
  ".js": "text/javascript", ".html": "text/html; charset=utf-8", ".svg": "image/svg+xml",
  ".png": "image/png", ".webmanifest": "application/manifest+json", ".css": "text/css",
};
const files = new Map();
for (const file of readdirSync("dist", { recursive: true })) {
  const type = types[extname(file)];
  if (!type) continue;
  let data = readFileSync("dist/" + file);
  if (file === "index.html") data = Buffer.from(data.toString().replace("<head>", '<head><meta name="bearing-sync" content="1">'));
  files.set(file === "index.html" ? "/" : "/" + file, { data, type });
}
const port = Number(process.env.PORT || 4174);
const limit = 32 * 1024 * 1024;

async function route(req, res) {
  const path = req.url.split("?")[0];
  const finish = (code, data) => {
    res.writeHead(code);
    res.end(data);
  };
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Content-Security-Policy", "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; object-src 'none'");
  if (!path.startsWith("/api/")) {
    const file = files.get(path);
    if (!file || req.method !== "GET") return finish(404);
    res.setHeader("Content-Type", file.type);
    res.setHeader("Cache-Control", "no-cache");
    return finish(200, file.data);
  }
  res.setHeader("Cache-Control", "no-store");
  if (path === "/api/status" && req.method === "GET") return finish(200, "BEARING-SYNC-1");
  if (path !== "/api/snapshot") return finish(404);
  const token = /^Bearer ([a-f0-9]{64})$/.exec(req.headers.authorization ?? "")?.[1];
  if (!token) return finish(401);
  const id = hash(token);
  const row = db.prepare("SELECT revision, data IS NOT NULL AS present FROM accounts WHERE id=?").get(id);
  if (!row) return finish(401);
  const etag = '"' + row.revision + '"';
  res.setHeader("ETag", etag);
  if (req.method === "HEAD") return finish(row.present ? 200 : 204);
  if (req.method === "GET") {
    res.setHeader("Content-Type", "application/octet-stream");
    return row.present ? finish(200, db.prepare("SELECT data FROM accounts WHERE id=?").get(id).data) : finish(204);
  }
  if (req.headers["if-match"] !== etag) return finish(412);
  let payload = null;
  if (req.method === "PUT") {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > limit) return finish(413);
      chunks.push(chunk);
    }
    payload = Buffer.concat(chunks);
    if (size < 52 || payload.subarray(0,8).toString() !== "BEARING1") return finish(400);
  } else if (req.method !== "DELETE") return finish(405);
  const result = db.prepare("UPDATE accounts SET revision=revision+1, data=? WHERE id=? AND revision=?")
    .run(payload, id, row.revision);
  res.removeHeader("ETag");
  finish(result.changes ? 204 : 412);
}
createServer((req,res) => {
  route(req,res).catch(() => {
    if (!res.headersSent) res.writeHead(500);
    res.end();
  });
}).listen(port, "127.0.0.1", () => console.log("BEARING local server http://127.0.0.1:" + port));
