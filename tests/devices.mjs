// Standalone audit with synthetic fixtures only. No external origin by default.
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { published, core } from "../assets.mjs";
import { sources } from "../dist/registry.js";
import { publicPaths, verifyRelease } from "../pages.mjs";
import { policy } from "../server.mjs";
import { gunzipSync } from "node:zlib";

const wrangler = process.argv.includes("--wrangler");
const live = process.argv.find((a) => a.startsWith("--public-url="))?.slice(13);
if (live !== undefined) {
	assert.match(live, /^https:\/\/legalpath-bd(?:-[a-z0-9-]+)?\.pages\.dev$/);
	assert.ok(!wrangler && !process.argv.includes("--pages"));
}
const pages = wrangler || !!live || process.argv.includes("--pages");
const fixture = process.argv.includes("--pages")
	? await (await import("./pages-origin.mjs")).openStatic()
	: null;
const base =
	live ??
	fixture?.origin ??
	(wrangler ? "http://127.0.0.1:8792" : "http://127.0.0.1:4173");
if (pages) verifyRelease();
const expectedCore = core.filter((file) => !pages || file !== "index.html");
const folder = "reports/device-preview";
const capture = process.argv.includes("--capture");
const previews = new Map();
if (capture) mkdirSync(folder, { recursive: true });
const sizes = [
	[360, 800],
	[390, 844],
	[430, 932],
	[768, 1024],
	[1024, 768],
	[1366, 768],
];
const paths = pages ? publicPaths : [...published];
// The pinned Bangla data embeds two legacy parameters absent in the smaller
// LSTM-only core. Emscripten prints these warnings on stderr during init.
// Count them explicitly. Never print unknown console payloads or file data.
const legacySettings = [
	"segsearch_max_futile_classifications",
	"classify_misfit_junk_penalty",
];
const config = gunzipSync(
	readFileSync("dist/vendor/ben.traineddata.gz"),
).subarray(0, 1800);
const engine = readFileSync(
	"node_modules/tesseract.js-core/tesseract-core-lstm.wasm",
);
for (const setting of legacySettings) {
	assert.ok(config.includes(setting));
	assert.ok(!engine.includes(setting));
}
for (const path of paths) {
	const route =
		pages && path === "/index.html"
			? "/"
			: pages && path === "/404.html"
				? "/404"
				: path;
	const r = await fetch(base + route, {
		redirect: "error",
		signal: AbortSignal.timeout(30000),
	});
	assert.equal(r.status, 200, path);
	assert.equal(
		r.headers.get("content-security-policy"),
		policy(path === "/vendor/worker.min.js"),
	);
	assert.equal(r.headers.get("x-content-type-options"), "nosniff");
	assert.equal(r.headers.get("referrer-policy"), "no-referrer");
	assert.equal(r.headers.get("access-control-allow-origin"), null);
	assert.equal(r.headers.get("set-cookie"), null);
	assert.ok(
		readFileSync((pages ? "pages-dist" : "dist") + path).equals(
			Buffer.from(await r.arrayBuffer()),
		),
		path,
	);
}
assert.equal((await fetch(`${base}/adapter.js`)).status, 404);
const browser = await chromium.launch({ channel: "chrome" });
console.log("Chrome", browser.version(), paths.length, "served assets match");
try {
	const sample = await browser.newPage({
		viewport: { width: 800, height: 190 },
	});
	await sample.setContent(
		'<h1 style="font:bold 55px Arial;margin:35px">LEGAL CHECK 2026</h1>',
	);
	const pdf = await sample.pdf();
	const image = await sample.screenshot();
	const jpg = await sample.screenshot({ type: "jpeg", quality: 90 });
	await sample.setContent(
		`<img alt="" src="data:image/png;base64,${image.toString("base64")}">`,
	);
	const scan = await sample.pdf();
	await sample.close();
	for (const [width, height] of sizes) {
		const touch = width <= 768;
		const page = await browser.newPage({
			viewport: { width, height },
			isMobile: touch,
			hasTouch: touch,
			colorScheme: "light",
			deviceScaleFactor: 1,
		});
		page.setDefaultTimeout(live ? 45000 : 12000);
		const ctx = page.context();
		const errors = [];
		const stderr = [];
		const urls = new Set();
		ctx.on("request", (req) => {
			const u = new URL(req.url());
			if (u.protocol === "blob:" && u.origin === base) return;
			if (
				u.origin !== base ||
				req.method() !== "GET" ||
				u.search ||
				(u.pathname !== "/" && !published.has(u.pathname))
			)
				errors.push("unexpected request");
			urls.add(u.pathname);
		});
		page.on("pageerror", (e) => errors.push(e.name));
		page.on("console", (m) => {
			if (m.type() !== "error") return;
			const setting = legacySettings.find(
				(s) => m.text().trim() === `Warning: Parameter not found: ${s}`,
			);
			const source = m.location().url;
			if (
				setting &&
				source.startsWith(`${base}/vendor/tesseract-core-`) &&
				source.endsWith("lstm.wasm.js")
			)
				stderr.push(setting);
			else errors.push("console error");
		});
		ctx.on("response", (r) => {
			if (r.status() >= 400) errors.push("asset load failure");
		});
		const get = (selector) => page.locator(selector).first();
		const act = async (selector) =>
			touch ? get(selector).tap() : get(selector).click();
		const wait = (selector) => get(selector).waitFor();
		let views = 0,
			minWidth = Infinity,
			minHeight = Infinity,
			maxOverflow = 0;
		async function view(name, take = false, fullPage = false) {
			await page.evaluate(async () => {
				await document.fonts.ready;
				await Promise.all([...document.images].map((i) => i.decode()));
			});
			const metric = await page.evaluate(() => {
				const controls = [
					...document.querySelectorAll(
						"button:not(.skip),input:not([type=checkbox]),a[href],summary,select,label:has(input[type=checkbox]),textarea",
					),
				].filter(
					(e) =>
						e.getClientRects().length &&
						(!e.closest("details:not([open])") || e.matches("summary")),
				);
				const rects = controls.map((e) => e.getBoundingClientRect());
				const issues = [];
				for (const [i, el] of controls.entries()) {
					const r = rects[i];
					if (
						r.left < -1 ||
						r.right > innerWidth + 1 ||
						r.width < 24 ||
						r.height < 24
					)
						issues.push([el.tagName, el.className, r.width, r.height]);
					if (
						el.matches("button,a,summary,label") &&
						(el.scrollWidth > el.clientWidth + 1 ||
							el.scrollHeight > el.clientHeight + 1)
					)
						issues.push(["clipped", el.className]);
					for (const b of rects.slice(i + 1)) {
						if (
							Math.min(r.right, b.right) - Math.max(r.left, b.left) > 1 &&
							Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top) > 1
						)
							issues.push(["overlap", el.className]);
					}
				}
				return {
					width: innerWidth,
					height: innerHeight,
					overflow: document.documentElement.scrollWidth - innerWidth,
					issues,
					smallestWidth: Math.min(...rects.map((r) => r.width)),
					smallestHeight: Math.min(...rects.map((r) => r.height)),
				};
			});
			assert.equal(metric.width, width, name);
			assert.equal(metric.height, height, name);
			assert.equal(metric.overflow, 0, `${width} ${name}`);
			assert.deepEqual(metric.issues, [], `${width} ${name}`);
			maxOverflow = Math.max(maxOverflow, metric.overflow);
			minWidth = Math.min(minWidth, metric.smallestWidth);
			minHeight = Math.min(minHeight, metric.smallestHeight);
			views++;
			if (capture && take) {
				const path = `${folder}/${width}-${name}.png`;
				assert.ok(!existsSync(path), path);
				previews.set(path, await page.screenshot({ fullPage }));
			}
		}
		await page.goto(base);
		await wait(".hero");
		await page.waitForFunction(() => !!navigator.serviceWorker.controller);
		const entries = await page.evaluate(async () => {
			const [key] = await caches.keys();
			return (await (await caches.open(key)).keys())
				.map((r) => new URL(r.url).pathname)
				.sort();
		});
		assert.deepEqual(
			entries,
			["/", ...expectedCore.map((p) => `/${p}`)].sort(),
		);
		assert.equal(await get(".art").getAttribute("src"), "dhaka.svg");
		assert.match(await get(".eyebrow").innerText(), /বেটা/);
		assert.match(await get("footer").innerText(), /আইনি পরামর্শ নয়/);
		await view("home", true);
		await act(".privacy summary");
		assert.match(await get(".privacy").innerText(), /আইপি ঠিকানা/);
		await act(".privacy summary");
		assert.match(await get("h1").innerText(), /আপনি কী করতে চান/);
		assert.ok(
			await page.evaluate(
				() =>
					Array.from(document.fonts).some(
						(f) => f.family === "Noto" && f.status === "loaded",
					) && document.fonts.check("600 18px Noto", "বাংলাদেশ"),
			),
		);
		await act(".theme");
		await act(".language");
		assert.equal(await get("html").getAttribute("data-theme"), "dark");
		assert.match(await get("h1").innerText(), /What do you want/);
		await view("english-dark", width === 430 || width === 1024);
		await act(".language");
		await act(".theme");
		await act(".search button");
		assert.ok(
			await get("input[type=search]").evaluate((e) => !e.validity.valid),
		);
		await get("input[type=search]").fill("ড্রাইভিং লাইসেন্স করতে চাই");
		await act(".search button");
		await wait("article h2");
		await view("licence");
		await act("article .secondary");
		await act(".age-check summary");
		await act(".age-check button");
		assert.equal(await get("#birth-date").getAttribute("aria-invalid"), "true");
		await get("#birth-date").fill("2099-01-01");
		await act(".age-check button");
		assert.match(await get(".age-error").innerText(), /সঠিক জন্মতারিখ/);
		await view("validation", width === 360, true);
		await get("#birth-date").fill("2016-04-09");
		await act(".age-check button");
		await wait('[data-decision="NOT_ELIGIBLE"]');
		assert.equal(await get(".refs a").getAttribute("href"), sources.issue.url);
		await view("result", width === 390, true);
		await act("article details summary");
		await act(".listing .item");
		await wait("blockquote");
		assert.ok(await get("time").isVisible());
		await view("citation", width === 768, true);
		await act("nav button:nth-child(2)");
		await wait(".chips");
		await get("input[type=search]").fill("ধারা ৬(২)(খ)");
		assert.equal(await page.locator(".item").count(), 1);
		await view("library");
		await act(".brand");
		await act(".shop-start");
		await wait(".journey");
		await view("business");
		await act('[data-choice="retail"]');
		await view("locations");
		for (const choice of ["north", "new", "rented"])
			await act(`[data-choice="${choice}"]`);
		await wait(".preparation");
		await act(".preparation .step label");
		assert.equal(await get("progress").getAttribute("value"), "1");
		await act(".prep-overview button");
		await get(".prep-field select").selectOption({ index: 1 });
		await view("draft", width === 430, true);
		const [file] = await Promise.all([
			page.waitForEvent("download"),
			act(".prep-download"),
		]);
		assert.equal(file.suggestedFilename(), "LegalPath-BD-draft.txt");
		const text = readFileSync(await file.path(), "utf8");
		assert.match(text, /\[x\]/);
		assert.ok(text.includes(sources.dncc.url));
		await file.delete();
		await act("nav button:last-child");
		await wait(".reader");
		assert.match(await get(".reader").innerText(), /ব্যক্তিগত তথ্য/);
		await view("reader", width === 360, true);
		const pick = get("input[type=file]");
		async function extract(name, mimeType, buffer, ocr) {
			const before = stderr.length;
			const [picker] = await Promise.all([
				page.waitForEvent("filechooser"),
				act("input[type=file]"),
			]);
			await picker.setFiles({ name, mimeType, buffer });
			if ((await get(".reader input[type=checkbox]").isChecked()) !== ocr)
				await act(".reader label");
			await act(".reader .primary");
			await page.waitForFunction(
				() => !document.querySelector(".reader .primary").disabled,
				null,
				{ timeout: 50000 },
			);
			assert.deepEqual(stderr.slice(before), ocr ? legacySettings : []);
			return get("#reader-status").innerText();
		}
		assert.match(
			await extract(
				"bad.pdf",
				"application/pdf",
				Buffer.from("invalid"),
				false,
			),
			/পড়া যায়নি/,
		);
		assert.ok(await get("textarea").isHidden());
		assert.match(
			await extract("check.pdf", "application/pdf", pdf, false),
			/যাচাইকৃত নয়/,
		);
		assert.match(await get("textarea").inputValue(), /LEGAL CHECK/);
		await view("pdf", width === 1024, true);
		assert.match(
			await extract("scan.pdf", "application/pdf", scan, true),
			/যাচাইকৃত নয়/,
		);
		assert.match(await get("textarea").inputValue(), /LEGAL CHECK/i);
		await view("scan", width === 768, true);
		assert.match(
			await extract("test.jpg", "image/jpeg", jpg, true),
			/যাচাইকৃত নয়/,
		);
		assert.match(await get("textarea").inputValue(), /LEGAL CHECK/i);
		const png = Buffer.from(
			await page.evaluate(async () => {
				await document.fonts.load("600 60px Noto", "বাংলাদেশ");
				const c = document.createElement("canvas");
				c.width = 800;
				c.height = 160;
				const pen = c.getContext("2d");
				pen.fillStyle = "white";
				pen.fillRect(0, 0, 800, 160);
				pen.fillStyle = "black";
				pen.font = "600 60px Noto";
				pen.fillText("বাংলাদেশ সরকার", 40, 100);
				return c.toDataURL().split(",")[1];
			}),
			"base64",
		);
		assert.match(
			await extract("check.png", "image/png", png, true),
			/যাচাইকৃত নয়/,
		);
		assert.match(await get("textarea").inputValue(), /বাংলাদেশ/);
		await view("ocr", width === 390 || width === 1366, true);
		await act(".language");
		assert.equal(await pick.inputValue(), "");
		assert.equal(await get("textarea").inputValue(), "");
		await ctx.setOffline(true);
		await page.reload();
		await wait(".reader");
		assert.match(await get("#network").innerText(), /অফলাইন/);
		await act(".brand");
		await act(".doc-start");
		await act('[data-choice="drive"]');
		await wait(".preparation");
		const forms = page.locator('[data-claim="papers"] > a');
		assert.deepEqual(
			await forms.evaluateAll((links) => links.map((a) => a.href)),
			[sources.learnerform.url, sources.medical.url],
		);
		await act(".step label");
		assert.equal(await get("progress").getAttribute("value"), "1");
		await view("offline", width === 360);
		await ctx.setOffline(false);
		await page.waitForFunction(() => navigator.onLine);
		if (pages) {
			await page.reload();
			await wait("nav button");
			await page.waitForFunction(
				() => !document.querySelector("#network").textContent,
			);
		}
		assert.deepEqual(
			await page.evaluate(async () => [
				localStorage.length,
				sessionStorage.length,
				(await indexedDB.databases()).length,
			]),
			[0, 0, 0],
		);
		assert.deepEqual(errors, []);
		console.log(
			JSON.stringify({
				width,
				height,
				touch,
				views,
				maxOverflow,
				minWidth,
				minHeight,
				localPaths: urls.size,
				ocrParameterWarnings: stderr.length,
				unexpectedErrors: errors.length,
				cached: entries.length,
			}),
		);
		await page.close();
	}
	for (const [path, bytes] of previews)
		writeFileSync(path, bytes, { flag: "wx" });
	if (capture) console.log(previews.size, "full-resolution browser captures");
} finally {
	await browser.close();
	fixture?.close();
}
