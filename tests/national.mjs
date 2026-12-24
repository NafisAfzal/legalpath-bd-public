import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { existsSync, readFileSync, mkdirSync } from "node:fs";
import { createApp } from "../server.mjs";
import { published } from "../assets.mjs";
import { sources } from "../dist/registry.js";
const live = process.argv.includes("--preview");
const server = live ? null : createApp(0);
if (server)
	await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const origin = live
	? "http://127.0.0.1:4173"
	: `http://127.0.0.1:${server.address().port}`;
const folder = "reports/national-ux-review";
const browser = await chromium.launch({ channel: "chrome" });
try {
	if (live) {
		for (const path of published) {
			const r = await fetch(origin + path);
			assert.equal(r.status, 200, path);
			assert.ok(
				readFileSync(`dist${path}`).equals(Buffer.from(await r.arrayBuffer())),
				path,
			);
		}
		assert.equal((await fetch(`${origin}/adapter.js`)).status, 404);
		mkdirSync(folder, { recursive: true });
	}
	const errors = [],
		scans = [];
	const paths = new Set();
	for (const [width, height] of [
		[1366, 768],
		[390, 844],
		[360, 800],
	]) {
		const phone = width < 500;
		const page = await browser.newPage({
			viewport: { width, height },
			colorScheme: "light",
			isMobile: phone,
			hasTouch: phone,
			deviceScaleFactor: 1,
			acceptDownloads: true,
		});
		page.setDefaultTimeout(9000);
		if (!live) {
			await page.addInitScript(() => {
				Date.now = () => Date.parse("2026-12-22T10:00:00Z");
			});
			await page.addInitScript({
				content: readFileSync("node_modules/axe-core/axe.min.js", "utf8"),
			});
		}
		const ctx = page.context();
		ctx.on("request", (r) => {
			const u = new URL(r.url());
			if (
				u.origin !== origin ||
				u.search ||
				r.method() !== "GET" ||
				r.postData() !== null ||
				!(u.pathname === "/" || published.has(u.pathname))
			)
				errors.push("unexpected request");
			paths.add(u.pathname);
		});
		page.on("pageerror", () => errors.push("page error"));
		page.on("console", (m) => {
			if (m.type() === "error") errors.push("console error");
		});
		const get = (s) => page.locator(s).first();
		const click = async (s) => get(s).click();
		const wait = async (s) => get(s).waitFor();
		const choose = async (...keys) => {
			for (const key of keys) await click(`[data-choice="${key}"]`);
		};
		const home = async () => {
			await click(".brand");
			await wait(".grid");
		};
		const start = async (...keys) => {
			await home();
			await click(".shop-start");
			await choose(...keys);
		};
		const query = async (q) => {
			await home();
			await get("input[type=search]").fill(q);
			await get("input[type=search]").press("Enter");
			await wait("#network + main.narrow input[type=search]");
		};
		const shot = async (name, fullPage = true) => {
			await page.evaluate(async () => {
				await document.fonts.ready;
				await Promise.all(Array.from(document.images, (img) => img.decode()));
			});
			assert.deepEqual(
				await page.evaluate(() => [
					innerWidth,
					innerHeight,
					document.documentElement.scrollWidth,
				]),
				[width, height, width],
				name,
			);
			assert.equal(await page.locator("main h1").count(), 1, name);
			assert.ok(
				await page.evaluate(() =>
					Array.from(
						document.querySelectorAll(
							".choice, .step label, .task-start, select, a.source",
						),
					).every((node) => {
						const rect = node.getBoundingClientRect();
						return (
							!rect.width || (rect.x >= -1 && rect.right <= innerWidth + 1)
						);
					}),
				),
				name,
			);
			if (live) {
				const path = `${folder}/${name}.png`;
				assert.ok(!existsSync(path), `Preview file exists: ${path}`);
				await page.mouse.move(0, 0);
				await page.screenshot({ path, fullPage });
				console.log(name, width, height, page.url().split("#")[1] ?? "home");
			} else {
				const axe = await page.evaluate(async () => {
					const r = await window.axe.run(document, {
						runOnly: {
							type: "tag",
							values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
						},
					});
					return {
						violations: r.violations.map((v) => [
							v.id,
							v.nodes.map((n) => n.target),
						]),
						manual: r.incomplete.map((v) => v.id),
					};
				});
				assert.deepEqual(axe.violations, [], name);
				scans.push([name, axe.manual]);
			}
		};
		const ticks = page.locator(".preparation input[type=checkbox]");
		const body = () => get("main").innerText();
		await page.goto(origin);
		await wait(".grid");
		await page.waitForFunction(() => !!navigator.serviceWorker.controller);
		assert.equal(await get(".hero .art").getAttribute("src"), "dhaka.svg");
		assert.match(await body(), /সরকারি সাইট নয়/);
		await shot(
			!phone
				? "01-desktop-home"
				: width === 390
					? "02-mobile-home"
					: "03-small-home",
			false,
		);
		if (!phone) await shot("04-full-home");
		await click(".shop-start");
		await wait("[data-choice=retail]");
		if (!phone) await shot("05-business");
		await choose("retail");
		await wait("[data-choice=north]");
		if (width === 390) await shot("06-local-authority");
		await choose("khulna", "new", "rented");
		await wait(".preparation");
		assert.equal(await ticks.count(), 5);
		assert.match(await body(), /ভাড়ার চুক্তিপত্রের কপি/);
		assert.doesNotMatch(await body(), /ঢাকা উত্তর|হোল্ডিং কর|টিআইএন/);
		assert.equal(
			await get(".step .refs a").getAttribute("href"),
			sources.kcc.url,
		);
		await ticks.first().check();
		if (!phone) await shot("07-khulna-paper-checklist");
		await click(".prep-overview button");
		await wait(".prep-download");
		if (width === 390) await shot("08-draft");
		await click(".language");
		assert.ok(await ticks.first().isChecked());
		assert.match(await body(), /Paper route only/);
		await click(".prep-overview button");
		const [dl] = await Promise.all([
			page.waitForEvent("download"),
			click(".prep-download"),
		]);
		const text = readFileSync(await dl.path(), "utf8");
		assert.match(text, /Khulna city, single-owner/);
		assert.ok(
			text.includes(sources.kcc.url) && text.includes(sources.khulna.url),
		);
		assert.doesNotMatch(text, /Dhaka North|northcc|dncc|brta/i);
		await dl.delete();
		await start("retail", "khulna", "new", "owned");
		assert.match(await body(), /holding-tax/);
		assert.doesNotMatch(await body(), /rental agreement/);
		assert.equal(await page.locator("input:checked").count(), 0);
		await start("retail", "khulna", "renew");
		assert.equal(await ticks.count(), 2);
		assert.match(await body(), /affidavit for an ownership change/);
		await start("retail", "south", "new", "rented");
		assert.match(await body(), /one or both/);
		assert.equal(await ticks.count(), 0);
		await start("retail", "south", "renew");
		assert.match(await body(), /bank challan.*online payment/);
		for (const key of ["dscc", "southcharter", "southportal"])
			assert.equal(
				await page.locator(`a[href="${sources[key].url}"]`).count(),
				1,
			);
		await click(".theme");
		if (width === 360) await shot("09-south-conflict-dark");
		await start("retail", "north", "renew");
		assert.equal(await ticks.count(), 3);
		assert.match(await body(), /does not determine VAT liability/);
		assert.equal(
			await get(".channel a").getAttribute("href"),
			sources.northcharter.url,
		);
		if (!phone) await shot("10-dncc-renewal-dark");
		await home();
		if (width === 360) await shot("11-mobile-dark", false);
		await click(".theme");
		await click(".language");
		await start("retail", "north", "new", "owned");
		assert.equal(await ticks.count(), 8);
		if (width === 390) await shot("12-dncc-owner");
		await home();
		await click(".doc-start");
		await wait(".hubs");
		if (width === 390) await shot("13-documents");
		await choose("drive");
		await wait(".preparation");
		assert.equal(await ticks.count(), 8);
		await ticks.first().check();
		if (!phone) await shot("14-learner-preparation");
		await query("আমি মোটরসাইকেল চালানোর লাইসেন্স করতে চাই।");
		await wait("article h2");
		if (width === 360) await shot("15-driver-questions");
		await page.locator("article button").nth(1).click();
		assert.match(await body(), /২১.*২০/);
		assert.equal(await page.locator(".refs a:visible").count(), 5);
		if (width === 390) await shot("16-professional-warning");
		await query("ধারা ৬(২)(খ)");
		await click(".item");
		await wait("blockquote");
		if (width === 390) await shot("17-legal-source");
		await query("আমি অনলাইনে ব্যবসা শুরু করতে চাই।");
		await wait('[data-route="online"]');
		assert.equal(await ticks.count(), 0);
		if (width === 360) await shot("18-online-referral");
		await query("আমি রেস্টুরেন্ট দিতে চাই।");
		await wait('[data-route="restaurant"]');
		assert.match(await body(), /৩০/);
		await query("আমার কোন কোন কাগজ লাগবে?");
		await wait(".hubs");
		await query("আমি বুঝতে পারছি না কোন কর্তৃপক্ষের কাছে যাব।");
		await wait(".scope-info");
		await home();
		await click(".coverage-link");
		await wait(".scope-info");
		if (!phone) await shot("19-coverage");
		if (width === 360) {
			for (const [keys, expected] of [
				[["rural", "taj"], "taj"],
				[["town", "paik"], "paik"],
				[["city"], "city"],
				[["chat"], "chat"],
				[["rural", "union"], "union"],
				[["town", "municipality"], "municipality"],
			]) {
				await start("retail", ...keys);
				await wait(`[data-route="${expected}"]`);
				assert.equal(
					await page.locator("article input, a[href*='dncc.gov.bd']").count(),
					0,
				);
				if (expected === "taj") await shot("20-union-referral");
			}
			await start("retail");
			await click("article button.text");
			await wait('[data-route="unsure"]');
			for (const key of [
				"food",
				"factory",
				"trade",
				"education",
				"clinic",
				"wholesale",
				"services",
				"construction",
				"other",
			]) {
				await start(key);
				await wait(`[data-route="${key}"]`);
				assert.equal(await ticks.count(), 0);
			}
			await ctx.setOffline(true);
			await page.reload();
			await wait(".journey");
			assert.match(await get("#network").innerText(), /অফলাইন/);
			await choose("retail", "khulna", "renew");
			await wait(".preparation");
			assert.equal(await ticks.count(), 2);
			if (!live) {
				await page.evaluate(() => {
					Date.now = () => Date.parse("2027-06-21T18:00:00Z");
					document.dispatchEvent(new Event("visibilitychange"));
				});
				await wait(".signal.unknown");
				assert.equal(
					await page.locator(".preparation, .journey, .source").count(),
					0,
				);
			}
		}
		assert.deepEqual(
			await page.evaluate(async () => [
				localStorage.length,
				sessionStorage.length,
				(await indexedDB.databases()).length,
			]),
			[0, 0, 0],
		);
		await page.close();
	}
	assert.deepEqual(errors, []);
	console.log(
		browser.version(),
		live ? "live HTTP build and captures" : "production UI verified",
		paths.size,
		"local request paths, unexpected events",
		errors.length,
		"axe",
		scans.length,
		"incomplete",
		scans.filter(([, x]) => x.length > 0),
	);
} finally {
	await browser.close();
	server?.close();
}
