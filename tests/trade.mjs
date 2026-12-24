import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { createApp } from "../server.mjs";
import { readFileSync } from "node:fs";
const server = createApp(0);
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const browser = await chromium.launch({ channel: "chrome" });
try {
	const page = await browser.newPage({ viewport: { width: 360, height: 800 } });
	await page.addInitScript(() => {
		Date.now = () => Date.parse("2026-12-22T10:00:00Z");
	});
	await page.addInitScript({
		content: readFileSync("node_modules/axe-core/axe.min.js", "utf8"),
	});
	const scans = [];
	async function scan(label) {
		const result = await page.evaluate(async () => {
			const r = await window.axe.run(document, {
				runOnly: {
					type: "tag",
					values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
				},
			});
			return {
				violations: r.violations.map((v) => [v.id, v.nodes[0].target]),
				pending: r.incomplete.map((v) => v.id),
				overflow: document.documentElement.scrollWidth > innerWidth,
			};
		});
		assert.deepEqual(result.violations, [], label);
		assert.equal(result.overflow, false, label);
		scans.push([label, result.pending]);
	}
	const errors = [];
	const origin = `http://127.0.0.1:${server.address().port}`;
	page.context().on("request", (req) => {
		if (
			!req.url().startsWith(`${origin}/`) ||
			req.method() !== "GET" ||
			req.url().includes("?")
		)
			errors.push("unexpected request");
	});
	const dncc =
		"https://dncc.gov.bd/pages/static-pages/6922e06d933eb65569e27049";
	const income =
		"https://bdlaws.minlaw.gov.bd/act-print-1429/section-print-52181.html";
	const vat = "https://bdlaws.minlaw.gov.bd/act-1106/section-42297.html";
	const links = () =>
		page
			.locator("article .refs a:visible")
			.evaluateAll((nodes) => nodes.map((n) => n.href));
	page.on("pageerror", (err) => errors.push(err.message));
	page.setDefaultTimeout(6000);
	await page.goto(origin);
	const click = async (i) => page.locator("article button").nth(i).click();
	const next = async (...answers) => {
		for (const n of answers) await click(n);
	};
	const read = async () => page.locator("article").innerText();
	await page.locator(".shop-start:not(.doc-start)").focus();
	await page.keyboard.press("Enter");
	await page.locator("article h2").waitFor();
	assert.equal(await page.evaluate(() => document.activeElement.tagName), "H2");
	await scan("activity");
	await page.locator('[data-choice="retail"]').click();
	await scan("jurisdiction");
	await page.locator('[data-choice="city"]').click();
	await page.locator(".unknown").waitFor();
	assert.equal(await page.locator("article input").count(), 0);
	await page.locator("main .secondary").first().click();
	await page.locator('[data-choice="town"]').click();
	await page.locator('[data-choice="municipality"]').click();
	await page.locator(".unknown").waitFor();
	await page.getByText("শুরু থেকে", { exact: true }).click();
	await page.locator('[data-choice="other"]').click();
	await page.locator(".unknown").waitFor();
	assert.equal(await page.locator("article input").count(), 0);
	await page.getByText("শুরু থেকে", { exact: true }).click();
	await next(0, 0, 0, 0);
	assert.match(await read(), /ভাড়ার চুক্তিপত্র/);
	assert.doesNotMatch(await read(), /পর্চা/);
	await scan("tenant Bangla");
	assert.equal(await page.locator("article input").count(), 8);
	await page.locator("article input").first().check();
	await page.locator(".language").click();
	assert.ok(await page.locator("article input").first().isChecked());
	assert.match(await read(), /§166/);
	assert.match(await read(), /TIN/);
	assert.doesNotMatch(await read(), /BIN/);
	assert.match(await read(), /holding-tax receipt if applicable/);
	assert.match(await read(), /identification or clearance copies/);
	assert.match(
		await read(),
		/name and TIN instead of return proof.*exclusions and Board exemptions/,
	);
	assert.deepEqual(await links(), [dncc, dncc, dncc, income, dncc]);
	assert.equal(
		await page.locator("main > a.source").getAttribute("href"),
		"https://erevenue.dncc.gov.bd/cp/cportal/cp/northcc.aspx",
	);
	assert.equal(await page.locator('a[href*="brta"]').count(), 0);
	await page.getByText("Change answers", { exact: true }).click();
	await next(0, 0, 0, 1);
	assert.match(await read(), /deed or porcha/i);
	assert.doesNotMatch(await read(), /rental agreement/);
	assert.deepEqual(await links(), [dncc, dncc, dncc, income, dncc]);
	await page.locator(".theme").click();
	await page.setViewportSize({ width: 320, height: 640 });
	await scan("owner English dark");
	await page.waitForFunction(() => !!navigator.serviceWorker.controller);
	await page.context().setOffline(true);
	await page.locator(".brand").click();
	await page.locator("input[type=search]").fill("DNCC trade licence renewal");
	await page.locator("input[type=search]").press("Enter");
	await next(0, 0, 1);
	assert.match(await read(), /BIN or proof of enlistment/);
	assert.match(await read(), /proof of return submission/);
	assert.doesNotMatch(await read(), /rental agreement|porcha/);
	assert.equal(await page.locator("article input").count(), 3);
	assert.deepEqual(await links(), [dncc, income, vat]);
	assert.match(await read(), /§166\(2\) exclusions and Board exemptions/);
	assert.match(
		await read(),
		/applicability with NBR.*does not determine VAT liability/,
	);
	await scan("renewal offline");
	await page.locator("article input").first().check();
	await page.reload();
	await page.locator(".unknown").waitFor();
	assert.equal(await page.locator("article input").count(), 0);
	assert.equal(await page.locator("input[type=search]").inputValue(), "");
	await page.locator(".brand").click();
	await page.locator(".shop-start:not(.doc-start)").click();
	await next(0, 0, 1);
	assert.equal(await page.locator("article input").count(), 3);
	assert.equal(await page.locator("article input:checked").count(), 0);
	await page.locator(".language").click();
	console.log(scans.length, "trade axe scans, incomplete checks", scans);
	for (const id of [
		"shopId",
		"rent",
		"own",
		"holding",
		"newTax",
		"issueSteps",
		"shopRenew",
		"renewTax",
		"renewVat",
	]) {
		await page.evaluate(
			(id) =>
				new Promise((resolve) => {
					window.addEventListener("hashchange", () => resolve(true), {
						once: true,
					});
					location.hash = `read/${id}`;
				}),
			id,
		);
		await page
			.locator("main > p.sub")
			.filter({ hasText: /Sole-owner ordinary retail/ })
			.waitFor();
		assert.match(
			await page.locator("main").innerText(),
			/Dhaka North · Sole-owner ordinary retail.*cannot establish all permits or tax liabilities/,
		);
	}
	await page.setViewportSize({ width: 360, height: 800 });
	const dates = page.locator(".refs time");
	assert.deepEqual(
		await dates.evaluateAll((items) => items.map((item) => item.dateTime)),
		["2026-12-22", "2012-12-10", "2026-07-01"],
	);
	assert.ok(
		await dates.evaluateAll((items) =>
			items.every((item) => item.getClientRects().length === 1),
		),
	);
	assert.ok(
		await page.evaluate(
			() => document.documentElement.scrollWidth <= innerWidth,
		),
	);
	await page.getByText("Clear session", { exact: true }).click();
	await page.locator(".grid").waitFor();
	assert.equal(await page.locator("input[type=search]").inputValue(), "");
	await page.evaluate(() => {
		Date.now = () => Date.parse("2027-06-22T10:00:00Z");
	});
	await page.locator(".shop-start:not(.doc-start)").click();
	await page.locator(".unknown").waitFor();
	assert.equal(await page.locator("article button").count(), 0);
	assert.deepEqual(errors, []);
	console.log(
		"Trade flow passed including offline, bilingual, premises, refusals and renewal",
	);
} finally {
	await browser.close();
	server.close();
}
