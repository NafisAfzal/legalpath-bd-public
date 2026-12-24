// Regression tests against the staged bytes, never a public deployment.
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { readFileSync, mkdtempDisposableSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { allowedBranch, checkDirectory, publicPaths } from "../pages.mjs";
import { policy } from "../server.mjs";
import { openStatic } from "./pages-origin.mjs";
import { core } from "../assets.mjs";

assert.ok(allowedBranch("main") && allowedBranch("testing"));
for (const b of [
	undefined,
	"",
	"MAIN",
	"feature",
	"testing-copy",
	"main/other",
])
	assert.equal(allowedBranch(b), false);
const generated = mkdtempDisposableSync(join(tmpdir(), "lp-package-"));
try {
	writeFileSync(join(generated.path, "adapter.js"), "unpublished");
	assert.throws(
		() => checkDirectory(generated.path, false),
		/unexpected output/,
	);
} finally {
	generated.remove();
}
const site = await openStatic();
const { origin } = site;
const browser = await chromium.launch({ channel: "chrome" });
const axe = readFileSync("node_modules/axe-core/axe.min.js", "utf8");
const entry = (p) => fetch(origin + p, { redirect: "manual" });
let scans = 0;
async function checkView(page) {
	const result = await page.evaluate(async () => {
		const run = await window.axe.run(document, {
			runOnly: {
				type: "tag",
				values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"],
			},
		});
		return run.violations.map((issue) => issue.id);
	});
	assert.deepEqual(result, []);
	assert.equal(
		await page.evaluate(() => document.documentElement.scrollWidth),
		360,
	);
	scans++;
}
try {
	assert.equal((await entry("/index.html")).status, 308);
	for (const path of publicPaths) {
		const reply = await entry(
			path === "/index.html" ? "/" : path === "/404.html" ? "/404" : path,
		);
		assert.equal(reply.status, 200);
		assert.equal(
			reply.headers.get("content-security-policy"),
			policy(path === "/vendor/worker.min.js"),
		);
		assert.equal(reply.headers.get("access-control-allow-origin"), null);
		assert.equal(reply.headers.get("x-content-type-options"), "nosniff");
		assert.equal(reply.headers.get("referrer-policy"), "no-referrer");
		assert.equal(reply.headers.get("x-frame-options"), "DENY");
		assert.equal(reply.headers.get("cache-control"), "no-cache, no-transform");
		assert.deepEqual(
			Buffer.from(await reply.arrayBuffer()),
			site.files.get(path),
		);
	}
	for (const p of [
		"/.env",
		"/src/main.ts",
		"/server.mjs",
		"/_headers",
		"/adapter.js",
		"/vendor/worker.min.js.map",
		"/missing",
		"/reports/PUBLIC_BETA_FILES.json",
	]) {
		const reply = await entry(p);
		assert.equal(reply.status, 404);
		assert.match(await reply.text(), /This page could not be found/);
	}
	site.requests.length = 0;
	const options = {
		viewport: { width: 360, height: 800 },
		isMobile: true,
		hasTouch: true,
	};
	const page = await browser.newPage(options);
	page.setDefaultTimeout(9000);
	await page.addInitScript({ content: axe });
	const bad = [];
	page.on("pageerror", (e) => bad.push(e.name));
	page.on("console", (m) => {
		if (m.type() === "error") bad.push("console error");
	});
	await page.goto(origin);
	await page.waitForFunction(() => !!navigator.serviceWorker.controller);
	const key = await page.evaluate(async () => (await caches.keys())[0]);
	assert.match(key, /^legalpath-pages-/);
	assert.ok(!site.requests.includes("/index.html"));
	assert.ok(site.requests.includes("/sw.js"));
	const count = () =>
		page.evaluate(
			async (key) => (await (await caches.open(key)).keys()).length,
			key,
		);
	assert.equal(await count(), core.length);
	await page.locator(".privacy summary").tap();
	await checkView(page);
	await page.locator(".search input").fill("পেশাদার লাইসেন্সের বয়স কত?");
	await page.locator(".search input").press("Enter");
	await page.locator('[data-decision="CONFLICTING_EVIDENCE"]').waitFor();
	assert.equal(await page.locator(".refs a").count(), 5);
	assert.deepEqual(bad, []);
	async function evict(path) {
		assert.ok(
			await page.evaluate(
				async ([key, path]) => (await caches.open(key)).delete(path),
				[key, path],
			),
		);
	}
	await evict("/registry.js");
	await page.reload();
	await page.locator("nav").waitFor();
	assert.equal(await count(), core.length);
	await page.context().setOffline(true);
	await page.reload();
	await page.locator("nav").waitFor();
	assert.match(await page.locator("#network").innerText(), /অফলাইন/);
	assert.deepEqual(bad, []);
	await evict("/main.js");
	await page.reload();
	await page.locator("#startup-help").waitFor();
	await checkView(page);
	await evict("/");
	assert.equal((await page.reload()).status(), 503);
	await checkView(page);
	await page.context().setOffline(false);
	await page.reload();
	await page.locator("nav").waitFor();
	assert.equal(await count(), core.length);
	// A bad subsequent release must not replace the intact cached guide silently.
	const original = site.files.get("/sw.js");
	site.files.set(
		"/sw.js",
		Buffer.from(original.toString().replace(key, `${key}-bad`)),
	);
	site.files.set("/prepare.css", Buffer.from("/* changed */"));
	await page.evaluate(async () => {
		await (await navigator.serviceWorker.ready).update();
	});
	await page
		.locator("#network")
		.getByText("পুরোনো তথ্য দেখছেন", { exact: false })
		.waitFor();
	assert.equal(await count(), core.length);
	site.files.set("/sw.js", original);
	await page.close();

	// The shell may load online even if a worker fetch has been transformed.
	// Use a new browser context and alter only this fixture's stylesheet.
	const mismatch = await browser.newPage(options);
	mismatch.setDefaultTimeout(10000);
	await mismatch.goto(origin);
	await mismatch.locator(".hero").waitFor();
	await mismatch
		.locator("#network")
		.getByText("সংরক্ষণ করা যায়নি", { exact: false })
		.waitFor();
	assert.equal(
		await mismatch.evaluate(() => !!navigator.serviceWorker.controller),
		false,
	);
	console.log(
		publicPaths.length,
		"staged files. Redirect, missing files, policies, branch controls, conflict, offline recovery and failed install warning passed.",
		scans,
		"axe checks",
	);
} finally {
	await browser.close();
	site.close();
}
