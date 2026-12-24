import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { createApp } from "../server.mjs";
import { mkdirSync, readFileSync } from "node:fs";
const axe = readFileSync("node_modules/axe-core/axe.min.js", "utf8");
const server = createApp(0);
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const browser = await chromium.launch({ channel: "chrome" });
try {
	const origin = `http://127.0.0.1:${server.address().port}`;
	const page = await browser.newPage({
		viewport: { width: 1366, height: 920 },
	});
	await page.addInitScript(() => {
		Date.now = () => Date.parse("2026-12-22T09:00:00Z");
	});
	page.setDefaultTimeout(6000);
	const issues = [],
		violations = [],
		pending = new Set();
	page.on("pageerror", (e) => issues.push(e.message));
	page.on("request", (req) => {
		if (
			!req.url().startsWith(`${origin}/`) ||
			req.method() !== "GET" ||
			req.url().includes("?")
		)
			issues.push("unexpected network access");
	});
	mkdirSync(".artifacts", { recursive: true });
	await page.addInitScript({ content: axe });
	await page.goto(origin);
	await page.evaluate(() => document.fonts.ready);
	console.log(
		"Chrome",
		browser.version(),
		await page.evaluate(() => ({
			navigationMs: performance.getEntriesByType("navigation")[0].loadEventEnd,
			coreBytes: performance
				.getEntriesByType("resource")
				.reduce(
					(sum, v) => sum + v.decodedBodySize,
					performance.getEntriesByType("navigation")[0].decodedBodySize,
				),
			paint: performance
				.getEntriesByType("paint")
				.map((e) => [e.name, e.startTime]),
		})),
	);
	const scans = [];
	async function scan(name) {
		scans.push(name);
		const results = await page.evaluate(async () => {
			const r = await window.axe.run(document, {
				runOnly: {
					type: "tag",
					values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
				},
			});
			return {
				v: r.violations.map((v) => [
					v.id,
					v.nodes.map((n) => n.target),
					v.nodes[0].failureSummary,
				]),
				i: r.incomplete.map((v) => v.id),
			};
		});
		if (results.v.length) violations.push({ name, results });
		for (const id of results.i) pending.add(id);
	}
	async function layout() {
		for (const width of [320, 360, 390, 680, 768, 820, 1024, 1280]) {
			await page.setViewportSize({ width, height: 850 });
			assert.ok(
				await page.evaluate(
					() => document.documentElement.scrollWidth <= innerWidth,
				),
				`overflow ${width} ${page.url()}`,
			);
		}
	}
	const click = async (s) => page.locator(s).first().click();
	const wait = async (s) => page.locator(s).first().waitFor();
	const input = page.locator("input[type=search]");
	async function search(q) {
		await input.fill(q);
		await input.press("Enter");
		await wait("main h1");
	}
	await page.setViewportSize({ width: 1366, height: 768 });
	assert.equal(await page.locator(".card strong").count(), 4);
	assert.ok(
		await page
			.locator(".card strong")
			.evaluateAll((labels) =>
				labels.every(
					(label) => label.getBoundingClientRect().bottom <= innerHeight,
				),
			),
		"driving task labels visible at 1366x768",
	);
	await scan("home");
	await layout();
	await input.focus();
	await page.keyboard.press("Tab");
	assert.ok(
		await page
			.locator(".search button")
			.evaluate((e) => e === document.activeElement),
	);
	await search("পেশাদার লাইসেন্সের বয়স কত?");
	await wait('[data-decision="CONFLICTING_EVIDENCE"]');
	assert.equal(await page.locator(".refs a").count(), 5);
	const bsp = page.locator(".refs a").last();
	assert.match(await bsp.innerText(), /অমিল/);
	assert.equal(
		await bsp.getAttribute("href"),
		"https://bsp.brta.gov.bd/drivingLicense?lan=bn",
	);
	assert.match(await page.locator("article").innerText(), /২১.*২০.*যাচাই/);
	await click(".language");
	assert.match(
		await page.locator("article").innerText(),
		/specify 21.*says 20.*Do not assume eligibility/,
	);
	await click(".language");
	await scan("conflict");
	for (const q of [
		"অপেশাদার ও পেশাদার ড্রাইভিং লাইসেন্সের বয়স কত",
		"professional and non professional driving licence age",
		"professional licence age for public transport",
		"professional driving licence age limit for bus",
	]) {
		await search(q);
		await wait('[data-decision="CONFLICTING_EVIDENCE"]');
		assert.equal(await page.locator("article input").count(), 0);
		assert.match(await page.locator("article").innerText(), /২১.*২০.*যাচাই/);
		assert.deepEqual(
			await page
				.locator(".refs a:visible")
				.evaluateAll((links) => links.map((a) => a.href)),
			[
				"https://bdlaws.minlaw.gov.bd/act-print-1262/section-print-47858.html",
				"https://brta.gov.bd/pages/static-pages/6922e12b933eb65569e2aa50",
				"https://bdlaws.minlaw.gov.bd/act-print-654/section-print-22065.html",
				"https://bdlaws.minlaw.gov.bd/act-1262/act-chapter-print-2129.html",
				"https://bsp.brta.gov.bd/drivingLicense?lan=bn",
			],
		);
	}
	await input.fill("software licence renewal");
	await click(".language");
	assert.equal(await input.inputValue(), "software licence renewal");
	assert.equal(await page.locator("article").count(), 0);
	await click(".language");
	await search("ট্রেড লাইসেন্স");
	await wait("article button");
	await click("article .text");
	await wait(".unknown");
	await search("বিয়ের বয়স");
	await wait(".unknown");
	assert.equal(await page.locator("article").count(), 0);
	await search("ধারা ৪");
	await wait(".listing");
	assert.equal(await page.locator(".item").count(), 2);
	await click(".item");
	await wait("article a");
	await scan("section");
	const activeLibrary = page.locator(
		"nav button:nth-child(2)[aria-current=page]",
	);
	await activeLibrary.waitFor();
	await page.locator(".theme").focus();
	await page.keyboard.press("Space");
	await page.setViewportSize({ width: 360, height: 800 });
	await wait(".tools + nav");
	assert.ok(
		await page.locator(".theme").evaluate((b) => document.activeElement === b),
	);
	assert.equal(await activeLibrary.count(), 1);
	await page.keyboard.press("Space");
	await page.keyboard.press("Tab");
	assert.ok(
		await page
			.locator("nav button")
			.first()
			.evaluate((b) => document.activeElement === b),
	);
	await page.setViewportSize({ width: 1366, height: 768 });
	await wait("nav + .tools");
	assert.ok(
		await page
			.locator("nav button")
			.first()
			.evaluate((b) => document.activeElement === b),
	);
	assert.equal(await activeLibrary.count(), 1);
	assert.ok((await page.locator(".refs time").count()) >= 3);
	assert.ok(
		await page
			.locator("a")
			.evaluateAll((links) =>
				links.every(
					(a) =>
						a.protocol === "https:" &&
						a.hostname.endsWith(".gov.bd") &&
						a.rel.includes("noreferrer"),
				),
			),
	);
	await click("nav button:nth-child(2)");
	await wait(".chips [aria-pressed]");
	await scan("full library");
	await input.fill("ধারা ৬(২)(খ)");
	assert.equal(await page.locator(".item").count(), 1);
	await click(".chips button:last-child");
	await wait(".empty");
	await scan("empty library");
	await click(".brand");
	await wait(".grid");
	await click(".theme");
	await click(".language");
	await layout();
	await page.setViewportSize({ width: 360, height: 800 });
	await scan("dark English phone");
	await page.screenshot({ path: ".artifacts/dark.png" });
	await search("driving license");
	await wait("article button");
	await scan("guide");
	assert.equal(await page.evaluate(() => document.activeElement.tagName), "H2");
	await click("article button");
	await click("article .secondary");
	await wait('[data-decision="NOT_ELIGIBLE"]');
	assert.equal(await page.locator("input[type=checkbox]").count(), 0);
	await search("I want a driving licence");
	await wait("article button");
	await click("article button");
	await click("article .primary");
	await click("article .primary");
	await wait('[data-decision="BASIC_CONDITIONS_MET"]');
	await page.locator("article input").first().check();
	assert.equal(await page.title(), "Legal navigator · LegalPath BD");
	await click("summary");
	await scan("completed guide");
	assert.match(await page.locator("article").innerText(), /over 70/);
	await layout();
	await click("nav button:last-child");
	await wait("input[type=file]");
	await scan("reader");
	await layout();
	await click(".brand");
	await wait(".grid");
	await click(".card:nth-child(2)");
	await wait('[data-decision="PREPARATION_GUIDANCE"]');
	assert.ok(await page.locator("article input").first().isChecked());
	await click("main>.secondary");
	assert.equal(await page.locator("article input:checked").count(), 0);
	await page.waitForFunction(() => !!navigator.serviceWorker.controller);
	const cached = await page.evaluate(async () => {
		const k = (await caches.keys())[0];
		return (await (await caches.open(k)).keys()).map((r) => r.url);
	});
	assert.ok(
		cached.every((url) => !url.includes("?") && !url.includes("/vendor/")),
	);
	await click("footer button");
	await wait(".grid");
	assert.equal(await input.inputValue(), "");
	await click(".card:nth-child(2)");
	await wait('[data-decision="PREPARATION_GUIDANCE"]');
	await page.context().setOffline(true);
	await page.reload();
	await wait('[data-decision="PREPARATION_GUIDANCE"]');
	assert.match(await page.locator("#network").innerText(), /অফলাইন/);
	await click(".brand");
	await wait(".grid");
	await search("ধারা ৬");
	await wait(".listing");
	await click(".item");
	await wait("article");
	await page.evaluate(() => {
		Date.now = () => Date.parse("2027-06-21T18:00:00Z");
		document.dispatchEvent(new Event("visibilitychange"));
	});
	await wait(".unknown");
	assert.equal(await page.locator("article").count(), 0);
	await scan("expired");
	await click(".language");
	for (const route of [
		"library",
		"home",
		"read/renewVat",
		"search",
		"guide",
		"shop",
	]) {
		await page.evaluate(
			(route) =>
				new Promise((resolve) => {
					window.addEventListener("hashchange", () => resolve(true), {
						once: true,
					});
					location.hash = route;
				}),
			route,
		);
		await wait(".unknown");
		assert.match(
			await page.locator("main").innerText(),
			/Editorial review is due 2027-06-22|২০২৭-০৬-২২/,
		);
		assert.equal(
			await page
				.locator("main .item, main article, main .source, main input")
				.count(),
			0,
		);
	}
	console.log(
		scans.length,
		"axe scans",
		scans,
		"incomplete checks",
		Array.from(pending),
		"network or JS errors",
		issues,
		"violations",
		JSON.stringify(violations),
	);
	assert.deepEqual(issues, []);
	assert.deepEqual(violations, []);
} finally {
	await browser.close();
	server.close();
}
