import assert from "node:assert/strict";
import { once } from "node:events";
import {
	linkSync,
	mkdirSync,
	mkdtempDisposableSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { request } from "node:http";
import { join } from "node:path";
import test from "node:test";
import { createApp } from "../server.mjs";

// All fixtures, including the target of the junction, live in this generated directory.
async function start(t) {
	const tmp = mkdtempDisposableSync(join(import.meta.dirname, "local-test-"));
	const base = join(tmp.path, "build");
	const other = join(tmp.path, "outside");
	t.after(() => tmp.remove());
	mkdirSync(join(base, "vendor"), { recursive: true });
	mkdirSync(other);
	writeFileSync(join(other, "unpublished.txt"), "outside");
	symlinkSync(other, join(base, "linked"), "junction");
	linkSync(join(other, "unpublished.txt"), join(base, "alias.txt"));
	for (const name of [
		"index.html",
		"sw.js",
		".hidden.js",
		"vendor/worker.min.js",
		"vendor/pdf.min.mjs",
		"vendor/pdf.worker.min.mjs",
		"vendor/eng.traineddata.gz",
		"vendor/core.wasm",
		"unapproved.txt",
	]) {
		writeFileSync(join(base, name), "fixture");
	}
	const server = createApp(0, base);
	server.listen(0, "127.0.0.1");
	await once(server, "listening");
	t.after(() => new Promise((resolve) => server.close(resolve)));
	const { address: host, port } = server.address();
	return (path, method = "GET", headers = {}) =>
		new Promise((resolve, reject) => {
			const req = request({ host, port, method, path, headers }, (response) => {
				let body = "";
				response.on("data", (data) => {
					body += data;
				});
				response.on("error", reject);
				response.on("end", () =>
					resolve({
						status: response.statusCode,
						headers: response.headers,
						body,
					}),
				);
			});
			req.on("error", reject);
			req.end();
		});
}

test("exact static routes support GET and HEAD with strict document headers", async (t) => {
	const read = await start(t);
	const home = await read("/");
	assert.equal(home.status, 200);
	assert.equal(home.body, "fixture");
	assert.match(home.headers["content-type"], /^text\/html/);
	assert.equal(home.headers["x-content-type-options"], "nosniff");
	assert.equal(home.headers["referrer-policy"], "no-referrer");
	assert.equal(home.headers["cross-origin-resource-policy"], "same-origin");
	assert.equal(home.headers["access-control-allow-origin"], undefined);
	const policy = home.headers["content-security-policy"];
	assert.match(policy, /frame-ancestors 'none'/);
	assert.match(policy, /worker-src 'self'/);
	assert.match(policy, /script-src 'self';/);
	assert.doesNotMatch(policy, /unsafe/);
	const head = await read("/index.html", "HEAD");
	assert.equal(head.body, "");
	assert.equal(head.headers["content-length"], "7");
	assert.equal(head.status, 200);
});

test("only OCR workers get the additional WASM permission", async (t) => {
	const read = await start(t);
	for (const url of [
		"/sw.js",
		"/vendor/pdf.min.mjs",
		"/vendor/pdf.worker.min.mjs",
		"/vendor/worker.min.js",
	]) {
		const { headers, status } = await read(url);
		assert.equal(status, 200);
		assert.match(headers["content-type"], /^text\/javascript/);
		assert.equal(
			headers["content-security-policy"].includes("'wasm-unsafe-eval'"),
			url === "/vendor/worker.min.js",
		);
	}
	assert.equal((await read("/vendor/core.wasm")).status, 404);
	assert.equal(
		(await read("/vendor/eng.traineddata.gz")).headers["content-type"],
		"application/gzip",
	);
});

test("no host substitution, upload, query, path normalization or link following", async (t) => {
	const read = await start(t);
	assert.equal((await read("/", "GET", { Host: "localhost" })).status, 403);
	assert.equal((await read("/", "GET", { Host: "127.0.0.1:1" })).status, 403);
	assert.equal((await read("/", "POST")).status, 405);
	assert.equal((await read("/", "GET", { "Content-Length": 1 })).status, 400);
	for (const path of [
		"/vendor/",
		"/../index.html",
		"/%69ndex.html",
		"/.hidden.js",
		"/unapproved.txt",
		"/alias.txt",
		"/linked/unpublished.txt",
		"/?q=x",
		"/index.html?",
		"//index.html",
		"/INDEX.HTML",
	]) {
		const result = await read(path);
		assert.equal(result.status, 404, path);
		assert.equal(result.body, "");
		assert.equal(result.headers["cache-control"], "no-store");
	}
});

test("loopback budget cannot be reset with forwarded IPs and refills over time", async (t) => {
	let time = 0;
	t.mock.method(performance, "now", () => time);
	const read = await start(t);
	for (let i = 0; i < 240; i++) {
		assert.equal((await read("/", "HEAD")).status, 200);
	}
	const rejected = await read("/", "GET", { "X-Forwarded-For": "192.0.2.10" });
	assert.equal(rejected.status, 429);
	assert.equal(rejected.headers["retry-after"], "1");
	time = 50;
	assert.equal((await read("/")).status, 200);
});
