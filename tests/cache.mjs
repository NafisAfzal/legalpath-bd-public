import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { createApp } from "../server.mjs";
import { core } from "../assets.mjs";

// Simulate an update on an ephemeral loopback origin. No project files change.
const server = createApp(0);
const [serve] = server.listeners("request");
let mismatch = false;
let badResponses = 0;
server.removeListener("request", serve);
server.on("request", (request, response) => {
	if (mismatch && request.url === "/main.js") {
		badResponses++;
		response.writeHead(200, {
			"Content-Type": "text/javascript",
			"Cache-Control": "no-store",
		});
		response.end("document.documentElement.dataset.mixed = 'true'");
		return;
	}
	serve(request, response);
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const browser = await chromium.launch({ channel: "chrome" });
try {
	const origin = `http://127.0.0.1:${server.address().port}`;
	const page = await browser.newPage({
		viewport: { width: 360, height: 800 },
		isMobile: true,
	});
	page.setDefaultTimeout(7000);
	await page.goto(origin);
	await page.waitForFunction(() => !!navigator.serviceWorker.controller);
	const key = await page.evaluate(async () =>
		(await caches.keys()).find((k) => k.startsWith("legalpath-")),
	);
	assert.ok(key);
	const paths = () =>
		page.evaluate(async (key) => {
			const cache = await caches.open(key);
			return (await cache.keys()).map((r) => r.url).sort();
		}, key);
	const remove = async (path) =>
		assert.ok(
			await page.evaluate(
				async ([key, path]) => (await caches.open(key)).delete(path),
				[key, path],
			),
		);
	const expected = [`${origin}/`, ...core.map((x) => `${origin}/${x}`)].sort();
	assert.deepEqual(await paths(), expected);
	assert.ok(!core.includes("adapter.js"));

	// A missing same-version module is restored and then works offline.
	await remove("/registry.js");
	await page.reload();
	await page.locator(".hero h1").waitFor();
	assert.deepEqual(await paths(), expected);
	await page.context().setOffline(true);
	await page.reload();
	await page.locator(".hero h1").waitFor();
	await page.context().setOffline(false);

	// A newer main.js cannot be paired with the previous legal snapshot.
	await remove("/main.js");
	mismatch = true;
	const rejected = await page.evaluate(async () => {
		const r = await fetch("/main.js");
		return [r.status, r.headers.get("cache-control")];
	});
	assert.deepEqual(rejected, [503, "no-store"]);
	await page.reload();
	await page.locator("#startup-help").waitFor();
	assert.ok(await page.locator("#startup-help h1").isVisible());
	assert.ok(badResponses >= 2);
	assert.equal(await page.locator("html").getAttribute("data-mixed"), null);
	assert.ok(!(await paths()).includes(`${origin}/main.js`));

	// Recover without purging unrelated caches or user data.
	mismatch = false;
	await page.reload();
	await page.locator(".hero h1").waitFor();
	assert.deepEqual(await paths(), expected);
	await remove("/");
	await page.context().setOffline(true);
	const response = await page.reload();
	assert.equal(response.status(), 503);
	assert.match(await page.locator("main h1").innerText(), /তথ্য পাওয়া যায়নি/);
	assert.match(await page.locator("main [lang=en]").innerText(), /Reconnect/);
	assert.equal(await page.evaluate(() => innerWidth), 360);
	assert.equal(await page.locator("html").getAttribute("lang"), "bn");
	assert.match(await page.title(), /LegalPath BD/);
	await page.context().setOffline(false);
	await page.reload();
	await page.locator(".hero").waitFor();
	assert.deepEqual(await paths(), expected);
	console.log(
		"Chrome cache repair, release mismatch and offline failure passed",
	);
} finally {
	await browser.close();
	server.close();
}
