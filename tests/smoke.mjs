import { chromium } from "playwright-core";
import { createApp } from "../server.mjs";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
mkdirSync(".artifacts", { recursive: true });
const server = createApp(0);
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const browser = await chromium.launch({ channel: "chrome" });
try {
	const page = await browser.newPage({
		viewport: { width: 1366, height: 940 },
	});
	await page.addInitScript(() => {
		Date.now = () => Date.parse("2026-12-22T09:00:00Z");
	});
	page.setDefaultTimeout(5000);
	const issues = [];
	page.on("pageerror", (err) => issues.push(err.message));
	page.on("console", (msg) => {
		if (msg.type() === "error") issues.push(msg.text());
	});
	await page.goto(`http://127.0.0.1:${server.address().port}`);
	await page.evaluate(() => document.fonts.ready);
	await page.screenshot({ path: ".artifacts/desktop.png" });
	await page.setViewportSize({ width: 375, height: 850 });
	await page.screenshot({ path: ".artifacts/mobile.png" });
	await page.locator(".card").first().click();
	await page.locator("article button").first().click();
	await page.locator("article .primary").click();
	await page.locator("article .primary").click();
	await page.locator("article label").first().waitFor();
	assert.equal(await page.locator("main .refs a:visible").count(), 10);
	assert.equal(await page.locator("article .step label").count(), 10);
	await page.waitForFunction(() => !!navigator.serviceWorker.controller);
	await page.context().setOffline(true);
	await page.reload();
	await page.locator("article button").first().waitFor();
	assert.deepEqual(issues, []);
	console.log("Chrome guided flow, links and offline reload passed");
} finally {
	await browser.close();
	server.close();
}
