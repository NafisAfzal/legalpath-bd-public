// Local fixture for our exact Pages rules. It neither emulates the whole CDN
// nor uses the application server's routing, headers or filesystem snapshot.
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { extname } from "node:path";
import { output, publicPaths, verifyRelease } from "../pages.mjs";
import { once } from "node:events";

const types = {
	".html": "text/html; charset=utf-8",
	".js": "text/javascript",
	".mjs": "text/javascript",
	".txt": "text/plain",
	".svg": "image/svg+xml",
	".woff2": "font/woff2",
	".gz": "application/gzip",
	".css": "text/css",
};
function responseHeaders(path) {
	const out = new Map([["access-control-allow-origin", "*"]]);
	let active = false;
	for (const row of readFileSync(`${output}/_headers`, "utf8").split(/\r?\n/)) {
		if (row.startsWith("/")) {
			active = row === "/*" || row === path;
		} else if (active && row.trim()) {
			const line = row.trim();
			if (line.startsWith("! ")) out.delete(line.slice(2).toLowerCase());
			else {
				const pos = line.indexOf(": ");
				if (pos < 1) throw Error("Invalid static header");
				const key = line.slice(0, pos).toLowerCase();
				if (out.has(key)) throw Error("Duplicate policy");
				out.set(key, line.slice(pos + 2));
			}
		}
	}
	return Object.fromEntries(out);
}
export async function openStatic() {
	verifyRelease();
	const files = new Map(
		publicPaths.map((path) => [path, readFileSync(output + path)]),
	);
	const requests = [];
	const server = createServer((req, res) => {
		if (
			req.socket.remoteAddress !== "127.0.0.1" ||
			req.headers.host !== `127.0.0.1:${req.socket.localPort}` ||
			!["GET", "HEAD"].includes(req.method) ||
			req.headers["transfer-encoding"] ||
			Number(req.headers["content-length"] ?? 0) !== 0
		) {
			res.writeHead(403).end();
			return;
		}
		requests.push(req.url);
		if (req.url === "/index.html" || req.url === "/404.html") {
			res
				.writeHead(308, { Location: req.url === "/index.html" ? "/" : "/404" })
				.end();
			return;
		}
		const path =
			req.url === "/"
				? "/index.html"
				: req.url === "/404"
					? "/404.html"
					: req.url;
		const status = files.has(path) ? 200 : 404;
		const asset = status === 200 ? path : "/404.html";
		res.writeHead(status, {
			...responseHeaders(asset),
			"content-type": types[extname(asset)],
		});
		res.end(files.get(asset));
	});
	server.listen(0, "127.0.0.1");
	await once(server, "listening");
	server.unref();
	return {
		origin: `http://127.0.0.1:${server.address().port}`,
		files,
		requests,
		close: () => server.close(),
	};
}
