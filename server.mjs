import { published } from "./assets.mjs";
import { lstatSync, readdirSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join } from "node:path";

const host = "127.0.0.1";
const defaultPort = 4173;
const mime = new Map(
	Object.entries({
		".html": "text/html; charset=utf-8",
		".js": "text/javascript; charset=utf-8",
		".mjs": "text/javascript; charset=utf-8",
		".css": "text/css; charset=utf-8",
		".svg": "image/svg+xml",
		".woff2": "font/woff2",
		".ico": "image/x-icon",
		".png": "image/png",
		".json": "application/json",
		".webmanifest": "application/manifest+json",
		".txt": "text/plain; charset=utf-8",
		".wasm": "application/wasm",
		".gz": "application/gzip",
	}),
);

// The trusted build is immutable during startup. No network input reaches fs.
function snapshot(root) {
	if (!lstatSync(root).isDirectory())
		throw new Error("Invalid build directory");
	let remaining = 96 * 1024 * 1024;
	const files = new Map();
	function visit(directory, prefix) {
		for (const entry of readdirSync(directory, { withFileTypes: true })) {
			if (
				!/^[a-zA-Z0-9_-][a-zA-Z0-9._-]*$/.test(entry.name) ||
				entry.isSymbolicLink()
			)
				continue;
			const url = prefix + entry.name;
			const path = join(directory, entry.name);
			if (entry.isDirectory()) {
				if (url === "/vendor") visit(path, `${url}/`);
				continue;
			}
			if (!published.has(url)) continue;
			const ext = extname(url);
			const type = mime.get(ext);
			if (!type || !entry.isFile()) continue;
			if (ext === ".html" && url !== "/index.html" && url !== "/reader.html")
				continue;
			if ((ext === ".gz" || ext === ".wasm") && !url.startsWith("/vendor/"))
				continue;
			const info = lstatSync(path);
			if (!info.isFile() || info.nlink !== 1) continue;
			remaining -= info.size;
			if (remaining < 0) throw new Error("Static asset budget exceeded");
			files.set(url, { type, bytes: readFileSync(path) });
		}
	}
	visit(root, "/");
	if (!files.has("/index.html")) throw new Error("Missing build");
	files.set("/", files.get("/index.html"));
	return files;
}

export function policy(worker) {
	return [
		"default-src 'none'",
		`script-src 'self'${worker ? " 'wasm-unsafe-eval'" : ""}`,
		"worker-src 'self'",
		"style-src 'self'",
		"font-src 'self'",
		"img-src 'self' blob:",
		"manifest-src 'self'",
		"connect-src 'self'",
		"base-uri 'none'",
		"frame-ancestors 'none'",
		"form-action 'none'",
	].join("; ");
}

// All visitors share one loopback budget. Never trust proxy identity headers.
function loopbackBudget() {
	let remaining = 240;
	let last = performance.now();
	return () => {
		const now = performance.now();
		remaining = Math.min(240, remaining + (now - last) * 0.02);
		last = now;
		if (remaining < 1) return false;
		remaining--;
		return true;
	};
}

export function createApp(
	port = defaultPort,
	root = join(import.meta.dirname, "dist"),
) {
	const files = snapshot(root);
	const allow = loopbackBudget();
	const server = createServer(
		{
			headersTimeout: 5000,
			requestTimeout: 10000,
			connectionsCheckingInterval: 1000,
			keepAliveTimeout: 3000,
			maxHeaderSize: 8192,
		},
		(request, response) => {
			const { url, method, headers } = request;
			response.setHeader("X-Content-Type-Options", "nosniff");
			response.setHeader("X-Frame-Options", "DENY");
			response.setHeader("Referrer-Policy", "no-referrer");
			response.setHeader("Cross-Origin-Resource-Policy", "same-origin");
			response.setHeader("Cross-Origin-Opener-Policy", "same-origin");
			response.setHeader(
				"Permissions-Policy",
				"camera=(), microphone=(), geolocation=(), payment=()",
			);
			response.setHeader("Content-Security-Policy", policy(false));
			function reject(status, extra = {}) {
				response.writeHead(status, {
					...extra,
					"Cache-Control": "no-store",
					Connection: "close",
				});
				response.end();
			}
			if (!allow()) return reject(429, { "Retry-After": "1" });
			const authority = `${host}:${port || request.socket.localPort}`;
			if (
				headers.host !== authority ||
				request.headersDistinct.host?.length !== 1 ||
				request.socket.remoteAddress !== host
			) {
				return reject(403);
			}
			if (method !== "GET" && method !== "HEAD")
				return reject(405, { Allow: "GET, HEAD" });
			if (
				"transfer-encoding" in headers ||
				Number(headers["content-length"] ?? 0) !== 0
			)
				return reject(400);
			const asset = files.get(url);
			if (!asset) return reject(404);
			const worker = url === "/vendor/worker.min.js";
			response.writeHead(200, {
				"Content-Security-Policy": policy(worker),
				"Content-Type": asset.type,
				"Content-Length": asset.bytes.length,
				"Cache-Control": "no-cache",
			});
			response.end(method === "HEAD" ? undefined : asset.bytes);
		},
	);
	server.maxConnections = 32;
	server.setTimeout(15000);
	return server;
}

if (import.meta.main) {
	try {
		const { checkEvidence } = await import("./baseline.mjs");
		checkEvidence();
		const server = createApp();
		server.once("error", () => {
			console.error("Cannot open the local server. Check port 4173.");
			process.exitCode = 1;
		});
		server.listen(defaultPort, host, () =>
			console.log("LegalPath BD  http://127.0.0.1:4173"),
		);
	} catch {
		console.error("Cannot read the build. Run npm run build and check dist/.");
		process.exitCode = 1;
	}
}
