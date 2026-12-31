import { createReadStream, existsSync } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, resolve, sep } from "node:path";
import { loadEnvFile } from "node:process";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { createSorpresaHandler } from "../api/sorpresa.js";
import { configuracion } from "../js/config.js";

const root = fileURLToPath(new URL("..", import.meta.url));
const envFile = resolve(root, ".env.local");
if (existsSync(envFile)) loadEnvFile(envFile);

const { values } = parseArgs({
  options: {
    faltan: { type: "string" },
    puerto: { type: "string", default: "3000" },
  },
});
const port = Number(values.puerto);
if (!Number.isInteger(port) || port < 0 || port > 65535) {
  throw new Error("El puerto debe ser un entero de 0 a 65535.");
}

let clock = Date.now;
if (values.faltan !== undefined) {
  const seconds = Number(values.faltan);
  if (!values.faltan.trim() || !Number.isFinite(seconds)) {
    throw new Error("Indica los segundos para medianoche con --faltan=25 o --faltan=-5.");
  }
  const simulatedStart = Date.parse(configuracion.medianoche) - seconds * 1000;
  if (!Number.isFinite(new Date(simulatedStart).getTime())) {
    throw new Error("El reloj de prueba queda fuera del rango de fechas.");
  }
  const startedAt = performance.now();
  clock = () => Math.floor(simulatedStart + performance.now() - startedAt);
}
const sorpresa = createSorpresaHandler(clock);

const mime = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".woff": "font/woff",
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".mp3": "audio/mpeg",
  ".txt": "text/plain; charset=utf-8",
};

async function serveAsset(pathname, request, response) {
  const relativePath = pathname === "/" ? "index.html" : pathname.slice(1);
  const parts = relativePath.split("/");
  if (
    (relativePath !== "index.html" && !["assets", "css", "js"].includes(parts[0])) ||
    parts.some((part) => !part || part.startsWith(".") || /[\\:]/.test(part))
  ) {
    response.writeHead(404).end();
    return;
  }

  const file = resolve(root, relativePath);
  const type = mime[extname(file)];
  const info = await stat(file).catch(() => null);
  if (!type || !info?.isFile() || !file.startsWith(resolve(root) + sep)) {
    response.writeHead(404).end();
    return;
  }

  const headers = { "Content-Type": type, "Accept-Ranges": "bytes", "Cache-Control": "no-store" };
  let start = 0;
  let end = info.size - 1;
  let status = 200;
  const range = request.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
  if (range) {
    start = Number(range[1]);
    end = range[2] ? Math.min(Number(range[2]), end) : end;
    if (start > end) {
      response.writeHead(416, { "Content-Range": `bytes */${info.size}` }).end();
      return;
    }
    status = 206;
    headers["Content-Range"] = `bytes ${start}-${end}/${info.size}`;
  }
  headers["Content-Length"] = end - start + 1;
  response.writeHead(status, headers);
  if (request.method === "HEAD") {
    response.end();
    return;
  }
  createReadStream(file, { start, end })
    .on("error", () => response.destroy())
    .pipe(response);
}

const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url, "http://127.0.0.1");
    const pathname = decodeURIComponent(url.pathname);
    if (pathname === "/api/sorpresa") {
      sorpresa(request, response);
    } else if (request.method === "GET" || request.method === "HEAD") {
      await serveAsset(pathname, request, response);
    } else {
      response.writeHead(405, { Allow: "GET, HEAD" }).end();
    }
  } catch {
    if (response.headersSent) response.destroy();
    else response.writeHead(400).end();
  }
});
server.listen(port, "127.0.0.1", () => {
  console.log(`Postal en http://127.0.0.1:${server.address().port}/`);
  if (values.faltan !== undefined) console.log("El servidor local usa un reloj simulado.");
});
