const http = require("http");
const fs = require("fs");
const path = require("path");
const { URL } = require("url");

const HOST = "127.0.0.1";
const PORT = 8787;
const ROOT = __dirname;

const CONTENT_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8"
};

function sendJson(res, statusCode, body) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  });
  res.end(JSON.stringify(body));
}

function safePathname(pathname) {
  const decoded = decodeURIComponent(pathname);
  if (decoded.includes("..")) {
    return null;
  }
  if (decoded === "/") {
    return "/index.html";
  }
  return decoded;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (chunk) => {
      data += chunk;
      if (data.length > 2 * 1024 * 1024) {
        reject(new Error("Request body too large"));
      }
    });
    req.on("end", () => resolve(data));
    req.on("error", reject);
  });
}

async function handleProxy(req, res) {
  try {
    const bodyText = await readBody(req);
    const payload = bodyText ? JSON.parse(bodyText) : {};
    const { targetUrl, method = "GET", headers = {}, body } = payload;

    if (!targetUrl) {
      sendJson(res, 400, { error: "targetUrl is required" });
      return;
    }

    const response = await fetch(targetUrl, {
      method,
      headers,
      body: body || undefined
    });

    const responseText = await response.text();
    sendJson(res, 200, {
      ok: response.ok,
      status: response.status,
      statusText: response.statusText,
      responseHeaders: Object.fromEntries(response.headers.entries()),
      body: responseText
    });
  } catch (error) {
    sendJson(res, 500, { error: error.message });
  }
}

function handleStatic(req, res, pathname) {
  const safePath = safePathname(pathname);
  if (!safePath) {
    sendJson(res, 400, { error: "Invalid path" });
    return;
  }

  const filePath = path.join(ROOT, safePath);
  if (!filePath.startsWith(ROOT)) {
    sendJson(res, 400, { error: "Invalid path" });
    return;
  }

  fs.readFile(filePath, (err, content) => {
    if (err) {
      sendJson(res, 404, { error: "File not found" });
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = CONTENT_TYPES[ext] || "application/octet-stream";

    res.writeHead(200, {
      "Content-Type": contentType,
      "Access-Control-Allow-Origin": "*"
    });
    res.end(content);
  });
}

const server = http.createServer(async (req, res) => {
  const requestUrl = new URL(req.url, `http://${HOST}:${PORT}`);

  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    });
    res.end();
    return;
  }

  if (requestUrl.pathname === "/proxy" && req.method === "POST") {
    await handleProxy(req, res);
    return;
  }

  if (requestUrl.pathname === "/health") {
    sendJson(res, 200, { status: "ok" });
    return;
  }

  handleStatic(req, res, requestUrl.pathname);
});

server.listen(PORT, HOST, () => {
  console.log(`Dashboard server running at http://${HOST}:${PORT}`);
});
