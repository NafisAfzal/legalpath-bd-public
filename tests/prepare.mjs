import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chromium } from "playwright-core";
import { createApp } from "../server.mjs";
import { published } from "../assets.mjs";
import { evaluate } from "../dist/law.js";
import { sources } from "../dist/registry.js";

const medical = "https://brta.gov.bd/pages/forms/6922d9e4933eb65569e00dcb";
const learnerform = "https://brta.gov.bd/pages/forms/6922d9c2933eb65569dffec9";
assert.equal(sources.learnerform.url, learnerform);
assert.equal(sources.medical.url, medical);
for (const key of ["documents", "personal"]) {
	assert.equal(
		evaluate(key, "2026-12-22", { ...sources, learnerform: undefined }),
		null,
	);
	assert.equal(
		evaluate(key, "2026-12-22", { ...sources, medical: undefined }),
		null,
	);
	assert.equal(
		evaluate(key, "2026-12-22", {
			...sources,
			medical: { ...sources.medical, status: "unavailable" },
		}),
		null,
	);
}
const server = createApp(0);
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ channel: "chrome" });
try {
	const page = await browser.newPage({
		viewport: { width: 360, height: 800 },
		colorScheme: "light",
		acceptDownloads: true,
	});
	page.setDefaultTimeout(7000);
	const errors = [];
	let downloads = 0;
	const scans = [];
	page.on("pageerror", () => errors.push("uncaught error"));
	page.on("download", () => downloads++);
	page.context().on("request", (req) => {
		const u = new URL(req.url());
		if (
			u.origin !== origin ||
			req.method() !== "GET" ||
			req.postData() ||
			u.search ||
			(u.pathname !== "/" && !published.has(u.pathname))
		)
			errors.push("unexpected request");
	});
	await page.addInitScript(() => {
		Date.now = () => Date.parse("2026-12-22T10:00:00Z");
	});
	await page.addInitScript({
		content: readFileSync("node_modules/axe-core/axe.min.js", "utf8"),
	});
	const scan = async (name) => {
		const result = await page.evaluate(async () => {
			const report = await window.axe.run(document, {
				runOnly: {
					type: "tag",
					values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
				},
			});
			return {
				violations: report.violations.map((v) => v.id),
				pending: report.incomplete.map((v) => v.id),
				overflow: document.documentElement.scrollWidth > innerWidth,
			};
		});
		assert.deepEqual(result.violations, [], name);
		assert.equal(result.overflow, false, name);
		scans.push([name, result.pending]);
	};
	const box = page.locator("article.preparation");
	const ticks = box.locator(".step input[type=checkbox]");
	const choice = box.locator(".prep-field select");
	const progress = box.locator("progress");
	const draft = box.locator(".prep-download");
	const open = async () => {
		await box.locator(".prep-overview button").click();
		await draft.waitFor();
		assert.ok(
			await page
				.locator(".prep-draft summary")
				.evaluate((s) => s === document.activeElement),
		);
	};
	const download = async () => {
		const [file] = await Promise.all([
			page.waitForEvent("download"),
			draft.click(),
		]);
		assert.equal(file.suggestedFilename(), "LegalPath-BD-draft.txt");
		const text = readFileSync(await file.path(), "utf8");
		await file.delete();
		return text;
	};
	await page.goto(`${origin}/#documents`);
	await box.waitFor();
	await page.waitForFunction(() => !!navigator.serviceWorker.controller);
	assert.equal(await ticks.count(), 8);
	assert.equal(await progress.getAttribute("max"), "8");
	assert.equal(await progress.getAttribute("value"), "0");
	const form = box.locator('[data-claim="papers"] > a');
	assert.equal(await form.count(), 2);
	assert.equal(await form.first().getAttribute("href"), learnerform);
	assert.equal(await form.last().getAttribute("href"), medical);
	assert.equal(await form.last().getAttribute("rel"), "noopener noreferrer");
	assert.equal(await box.locator('[data-claim="papers"] input').count(), 5);
	assert.equal(
		await box.locator('[data-claim="certificate"] input').count(),
		2,
	);
	assert.match(await box.innerText(), /এনআইডির ঠিকানা আলাদা হলে/);
	await ticks.nth(2).focus();
	await page.keyboard.press("Space");
	assert.equal(await progress.getAttribute("value"), "1");
	assert.match(await box.locator(".prep-count").innerText(), /বাকি ৭টি/);
	await open();
	await scan("learner draft Bangla");
	await choice.selectOption({ index: 1 });
	const bn = await download();
	assert.match(bn, /সরকারি ফরম বা অনুমোদন নয়/);
	assert.match(bn, /কোন শর্ত প্রযোজ্য জেনে নেব/);
	assert.match(bn, /\[x\] নিবন্ধিত চিকিৎসকের সনদ/);
	assert.equal(bn.match(/\[ \]/g)?.length, 7);
	assert.ok(bn.includes(medical) && bn.includes(learnerform));
	await page.locator(".language").click();
	assert.ok(await ticks.nth(2).isChecked());
	await page.locator(".theme").click();
	await page.setViewportSize({ width: 320, height: 660 });
	await open();
	await scan("learner draft dark English");
	assert.equal(await choice.evaluate((s) => s.selectedIndex), 1);
	await box.locator(".prep-draft .text").click();
	assert.equal(await choice.evaluate((s) => s.selectedIndex), 0);
	await page.context().setOffline(true);
	// Presentation changes and injected option text are never exported.
	await page.evaluate(() => {
		const select = document.querySelector(".prep-field select");
		select.options[0].textContent = "SYNTHETIC_PRIVATE_CANARY";
		document.querySelector(".step span").textContent =
			"SYNTHETIC_PRIVATE_CANARY";
	});
	const en = await download();
	assert.match(en, /Personal planning draft only/);
	assert.match(en, /Gather pending documents/);
	assert.match(en, /\[x\] Registered doctor's certificate/);
	assert.doesNotMatch(en, /SYNTHETIC_PRIVATE_CANARY/);
	assert.deepEqual(
		await page.evaluate(async () => [
			localStorage.length,
			sessionStorage.length,
			(await indexedDB.databases()).length,
		]),
		[0, 0, 0],
	);
	assert.equal((await page.context().cookies()).length, 0);
	await page.reload();
	await box.waitFor();
	assert.equal(await ticks.count(), 8);
	assert.equal(await box.locator("input:checked").count(), 0);
	await ticks.first().check();
	await open();
	await choice.selectOption({ index: 2 });
	await page.locator("footer button").click();
	await page.locator(".grid").waitFor();
	await page.locator(".card").nth(1).click();
	await box.waitFor();
	assert.equal(await box.locator("input:checked").count(), 0);
	await open();
	assert.equal(await choice.evaluate((s) => s.selectedIndex), 0);
	// Expire between rendering and export, before the periodic refresh.
	await page.evaluate(() => {
		Date.now = () => Date.parse("2027-06-21T18:00:00Z");
		document.querySelector(".prep-download").click();
	});
	await page.locator('[data-decision="INSUFFICIENT_EVIDENCE"]').waitFor();
	assert.equal(await page.locator("main article, main .source").count(), 0);
	assert.equal(await ticks.count(), 0);
	assert.equal(await draft.count(), 0);
	assert.equal(downloads, 2);
	assert.deepEqual(errors, []);
	console.log(
		"Draft checks passed, 2 downloads verified, axe scans and incomplete checks",
		scans,
	);
} finally {
	await browser.close();
	server.close();
}
