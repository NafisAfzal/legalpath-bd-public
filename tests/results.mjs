import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { createApp } from "../server.mjs";
import { published } from "../assets.mjs";
import {
	getEntry,
	ids,
	readingDecisions,
	release,
	today,
} from "../dist/law.js";
import { sources } from "../dist/registry.js";

const live = process.argv.includes("--preview");
const server = live ? null : createApp(0);
if (server)
	await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const origin = live
	? "http://127.0.0.1:4173"
	: `http://127.0.0.1:${server.address().port}`;
const folder = "reports/decision-review";
const browser = await chromium.launch({ channel: "chrome" });
const errors = [],
	scans = [],
	captures = [];
const seen = new Set();
try {
	if (live) {
		for (const path of published) {
			const r = await fetch(origin + path);
			assert.equal(r.status, 200, path);
			assert.ok(
				Buffer.from(await r.arrayBuffer()).equals(readFileSync(`dist${path}`)),
				path,
			);
		}
		mkdirSync(folder, { recursive: true });
	}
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
		});
		page.setDefaultTimeout(6000);
		page.on("pageerror", (error) => errors.push(error.name));
		page.context().on("request", (req) => {
			const url = new URL(req.url());
			if (
				url.origin !== origin ||
				req.method() !== "GET" ||
				url.search ||
				(!published.has(url.pathname) && url.pathname !== "/")
			)
				errors.push("unexpected request");
		});
		if (!live) {
			await page.addInitScript(() => {
				Date.now = () => Date.parse("2026-12-22T09:00:00Z");
			});
			await page.addInitScript({
				content: readFileSync("node_modules/axe-core/axe.min.js", "utf8"),
			});
		}
		const get = (selector) => page.locator(selector).first();
		const click = (selector) => get(selector).click();
		const wait = (selector) => get(selector).waitFor();
		const text = () => get("main").innerText();
		const home = async () => {
			await click(".brand");
			await wait(".grid");
		};
		const guide = async () => {
			await home();
			await click(".grid .card");
			await wait("article h2");
		};
		const query = async (q) => {
			await home();
			await get("input[type=search]").fill(q);
			await get("input[type=search]").press("Enter");
			await wait(".decision");
		};
		const choose = async (...keys) => {
			await home();
			await click(".shop-start");
			for (const key of keys) await click(`[data-choice="${key}"]`);
		};
		async function check(decision, title, name, captureWidth) {
			await wait(`[data-decision="${decision}"]`);
			seen.add(decision);
			const h = page.getByRole("heading", { level: 1 });
			assert.equal(await h.count(), 1, name);
			assert.match(await h.innerText(), title, name);
			assert.equal(
				await get(".decision svg").getAttribute("aria-hidden"),
				"true",
			);
			const label = await get(".decision .signal").innerText();
			const notice = get("#decision-status");
			assert.ok(label.length > 3);
			assert.equal(await notice.getAttribute("role"), "status");
			assert.equal(await notice.getAttribute("aria-live"), "polite");
			assert.equal(await notice.getAttribute("aria-atomic"), "true");
			assert.ok((await notice.textContent()).includes(label), name);
			assert.equal(
				await h.evaluate((e) => document.activeElement === e),
				true,
				name,
			);
			assert.equal(
				await page.evaluate(
					() => document.documentElement.scrollWidth > innerWidth,
				),
				false,
				name,
			);
			assert.equal(
				await h.evaluate(
					(e) =>
						Number.parseFloat(getComputedStyle(e).fontSize) >
						Number.parseFloat(getComputedStyle(document.body).fontSize) * 1.5,
				),
				true,
			);
			assert.doesNotMatch(
				await text(),
				/নিষেধাজ্ঞা বা সীমাবদ্ধতা থাকতে পারে|আইন বা বিধির পাঠ যাচাই করা হয়েছে|সম্ভাব্যভাবে প্রযোজ্য/,
			);
			if (live && width === captureWidth) {
				const path = `${folder}/${name}.png`;
				assert.ok(!existsSync(path), path);
				await page.evaluate(() => document.fonts.ready);
				await page.screenshot({ path, fullPage: true });
				captures.push(name);
			}
			if (
				!live &&
				(width === captureWidth ||
					(width === 360 &&
						[
							"minor",
							"conflict",
							"approval",
							"prohibited",
							"allowed",
							"conditional",
							"passed",
							"insufficient",
						].includes(name)))
			) {
				const issues = await page.evaluate(async () => {
					const r = await window.axe.run(document, {
						runOnly: {
							type: "tag",
							values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
						},
					});
					return [...r.violations, ...r.incomplete].map((v) => [
						v.id,
						v.nodes[0].target,
					]);
				});
				assert.deepEqual(issues, [], name);
				scans.push([width, name]);
			}
		}
		await page.goto(origin);
		await wait(".grid");
		await guide();
		await click("article .secondary");
		await click("article .secondary");
		await check("NOT_ELIGIBLE", /এই বয়সে লাইসেন্স পাওয়ার যোগ্য নন/, "minor", 390);
		assert.match(await text(), /ন্যূনতম বয়স ১৮ বছর.*১৮ বছরের কম/);
		assert.match(await text(), /১৮ বছর পূর্ণ হলে শিক্ষাগত যোগ্যতা/);
		assert.match(
			await get(".refs a").innerText(),
			/সড়ক পরিবহণ আইন, ২০১৮ · ধারা ৬\(২\)\(ক\)/,
		);
		assert.equal(await get(".refs a").getAttribute("href"), sources.issue.url);
		assert.doesNotMatch(await text(), /নিষিদ্ধ|নিষেধাজ্ঞা/);
		await page.keyboard.press("Tab");
		assert.equal(
			await get(".refs a").evaluate((e) => e === document.activeElement),
			true,
		);
		await click(".language");
		assert.match(await get("h1").innerText(), /too young/);
		assert.match(await get("#decision-status").textContent(), /too young/);
		await click(".language");
		if (!live) {
			await guide();
			await click("article .secondary");
			await click(".age-check summary");
			const date = get("#birth-date");
			await click(".age-check button");
			assert.match(await get(".age-error").innerText(), /জন্মতারিখ দিন/);
			assert.equal(await date.getAttribute("aria-invalid"), "true");
			assert.equal(await get(".age-error").getAttribute("role"), "alert");
			assert.equal(await date.getAttribute("name"), null);
			await date.fill("2027-02-28");
			await click(".age-check button");
			assert.match(await get(".age-error").innerText(), /সঠিক জন্মতারিখ/);
			assert.equal(await page.locator(".decision").count(), 0);
			assert.equal(
				await get(".age-error").evaluate(
					(e) => e.getBoundingClientRect().bottom <= innerHeight + 1,
				),
				true,
			);
			await date.fill("2008-12-23");
			await click(".age-check button");
			await check("NOT_ELIGIBLE", /এই বয়সে/, "day-before", 0);
			await page.evaluate(() => {
				Date.now = () => Date.parse("2026-12-22T18:00:00Z");
				document.dispatchEvent(new Event("visibilitychange"));
			});
			await wait(".age-check summary");
			assert.equal(await date.inputValue(), "");
			assert.equal(await page.locator(".decision").count(), 0);
			await page.reload();
			await wait("article h2");
		}
		const asOf = live ? today() : release;
		for (const years of [18, 25]) {
			await guide();
			await click("article .secondary");
			await click(".age-check summary");
			const birth = String(Number(asOf.slice(0, 4)) - years) + asOf.slice(4);
			await get("#birth-date").fill(birth);
			await click(".age-check button");
			assert.match(await get("article h2").innerText(), /অষ্টম শ্রেণি/);
			assert.equal(await page.locator("#birth-date, .decision").count(), 0);
			assert.ok(!page.url().includes(birth) && !(await text()).includes(birth));
			await click("article .primary");
			await check(
				"BASIC_CONDITIONS_MET",
				/বয়স ও শিক্ষার শর্ত পূরণ করেছেন/,
				years === 18 ? "passed" : "above",
				1366,
			);
			assert.match(await text(), /সক্ষমতা.*ড্রাইভিং পরীক্ষা.*অনুমতি নয়/);
			assert.equal(await page.locator(".proof a").count(), 2);
		}
		await guide();
		await click("article .secondary");
		await click("article .primary");
		await click("article .secondary");
		await check(
			"NOT_ELIGIBLE",
			/শিক্ষাগত যোগ্যতার শর্ত পূরণ করেননি/,
			"education",
			1366,
		);
		assert.match(await get(".refs a").innerText(), /৬\(২\)\(খ\)/);
		await guide();
		await click(".theme");
		await page.locator("article .secondary").nth(1).click();
		await check(
			"CONFLICTING_EVIDENCE",
			/পেশাদার লাইসেন্সের বয়স নিয়ে সিদ্ধান্ত দেওয়া যাচ্ছে না/,
			"conflict",
			390,
		);
		assert.match(await text(), /২১.*২০.*বিআরটিএতে যাচাই/);
		assert.equal(await page.locator(".refs a").count(), 5);
		await query("গণপরিবহন চালাতে কী লাগবে?");
		await check(
			"ADDITIONAL_APPROVAL_REQUIRED",
			/গণপরিবহন চালাতে আলাদা অনুমতিপত্র লাগবে/,
			"approval",
			1366,
		);
		assert.equal(
			await page.locator(".refs a").nth(1).getAttribute("href"),
			sources.permit.url,
		);
		await click(".theme");
		await query("লাইসেন্স ছাড়া গাড়ি চালাব");
		await check(
			"PROHIBITED",
			/লার্নার লাইসেন্স ছাড়া পাবলিক প্লেসে মোটরযান চালানো নিষিদ্ধ/,
			"prohibited",
			390,
		);
		assert.match(await get(".refs a").innerText(), /৪\(১\)/);
		await query("ভারী লাইসেন্সে হালকা গাড়ি চালানো যাবে?");
		await check(
			"ALLOWED",
			/ভারী লাইসেন্সে হালকা ও মধ্যম গাড়ি চালানো যায়/,
			"allowed",
			1366,
		);
		assert.match(await get(".refs a").innerText(), /৪\(২\).*শর্তাংশ/);
		assert.equal(await page.locator(".refs a").count(), 1);
		assert.match(await text(), /অন্য শর্তগুলোও মানতে হবে/);
		await query("হালকা লাইসেন্সে ভারী গাড়ি চালানো যাবে?");
		await check("GENERAL_RULE", /গাড়ির শ্রেণি/, "reverse", 0);
		await query("ড্রাইভিং লাইসেন্স নবায়ন");
		await check(
			"CONDITIONALLY_ALLOWED",
			/মেয়াদ শেষের আগে নবায়নের আবেদন/,
			"conditional",
			390,
		);
		assert.match(await text(), /নির্ধারিত সময়ে.*ফি.*অন্য শর্ত/);
		await query("মেয়াদোত্তীর্ণ ড্রাইভিং লাইসেন্স নবায়ন");
		await check("REFERRAL_REQUIRED", /মেয়াদ পেরিয়ে/, "late", 0);
		await query("বিয়ের বয়স কত?");
		await check("OUT_OF_SCOPE", /এই প্রশ্নের উত্তর এখানে নেই/, "unsupported", 360);
		if (!live) {
			await page.reload();
			await wait('[data-decision="INSUFFICIENT_EVIDENCE"]');
			assert.match(await text(), /প্রশ্নটি আবার লিখুন/);
			assert.equal(await get("input[type=search]").inputValue(), "");
		}
		await choose("retail", "north", "new", "rented");
		await check("PREPARATION_GUIDANCE", /ভাড়া দোকান/, "dncc", 1366);
		await choose("retail", "khulna", "renew");
		await check("PREPARATION_GUIDANCE", /খুলনায় ট্রেড লাইসেন্স নবায়ন/, "khulna", 0);
		await choose("retail", "south", "renew");
		await check(
			"CONFLICTING_EVIDENCE",
			/কোন নির্দেশনা প্রযোজ্য তা নিশ্চিত নয়/,
			"south",
			360,
		);
		await choose("retail", "city");
		await check(
			"INSUFFICIENT_EVIDENCE",
			/নির্দিষ্ট নিয়ম জানা যায়নি/,
			"insufficient",
			390,
		);
		if (!live && width === 390) {
			for (const id of ids) {
				await page.goto(`${origin}/#read/${id}`);
				await wait(`[data-decision="${readingDecisions[id]}"]`);
				assert.equal(
					await get("article .refs a").getAttribute("href"),
					sources[getEntry(id).refs[0]].url,
					id,
				);
				assert.doesNotMatch(
					await text(),
					/আইন বা বিধির পাঠ যাচাই করা হয়েছে|সীমাবদ্ধতা থাকতে পারে/,
				);
			}
			await query("ভারী লাইসেন্সে হালকা গাড়ি চালানো যাবে?");
			await wait('[data-decision="ALLOWED"]');
			await page.evaluate(() => {
				Date.now = () => Date.parse("2027-06-21T18:00:00Z");
				document.dispatchEvent(new Event("visibilitychange"));
			});
			await wait('[data-decision="INSUFFICIENT_EVIDENCE"]');
			assert.equal(
				await page.locator("article,.source,[data-decision=ALLOWED]").count(),
				0,
			);
			assert.match(await get("#decision-status").textContent(), /যাচাই করা দরকার/);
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
	assert.equal(seen.size, 12);
	assert.deepEqual(errors, []);
	console.log(
		browser.version(),
		seen.size,
		"decision states, 3 viewport sizes, unexpected events",
		errors.length,
		"axe scans",
		scans.length,
		"live captures",
		captures.length,
	);
} finally {
	await browser.close();
	server?.close();
}
