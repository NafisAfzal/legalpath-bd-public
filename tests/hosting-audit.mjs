// Predict the effect of an HTML redirect on this build, without contacting a host.
// Each profile has fresh browser storage. The production listener is untouched.
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { createApp } from "../server.mjs";
import { core } from "../assets.mjs";

const server = createApp(0);
const [serve] = server.listeners("request");
let redirect = false,
	redirects = 0;
server.removeListener("request", serve);
server.on("request", (req, res) => {
	if (redirect && req.url === "/index.html") {
		redirects++;
		res.writeHead(308, { Location: "/", "Cache-Control": "no-store" });
		res.end();
		return;
	}
	serve(req, res);
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ channel: "chrome" });
try {
	for (const useRedirect of [false, true]) {
		redirect = useRedirect;
		const page = await browser.newPage({
			viewport: { width: 390, height: 844 },
			isMobile: true,
			hasTouch: true,
		});
		page.setDefaultTimeout(8000);
		await page.goto(origin);
		await page.locator(".hero").waitFor();
		const installed = await page.evaluate(async () =>
			Promise.race([
				navigator.serviceWorker.ready.then(() => true),
				new Promise((resolve) => setTimeout(() => resolve(false), 5000)),
			]),
		);
		const cached = await page.evaluate(async () => {
			const keys = await caches.keys();
			return (
				await Promise.all(
					keys.map(
						async (key) => (await (await caches.open(key)).keys()).length,
					),
				)
			).reduce((a, b) => a + b, 0);
		});
		await page.context().setOffline(true);
		let offline = false;
		try {
			await page.reload();
			await page.locator(".hero").waitFor();
			offline = true;
		} catch (error) {
			if (!useRedirect || !error.message.includes("ERR_INTERNET_DISCONNECTED"))
				throw error;
		}
		console.log({ useRedirect, redirects, installed, cached, offline });
		if (!useRedirect) {
			assert.equal(installed, true);
			assert.equal(cached, core.length + 1);
			assert.ok(offline);
			// A cold offline visit has the guide but lacks the vendor modules.
			const generator = await browser.newPage();
			await generator.setContent("<p>LOCAL PDF</p>");
			const buffer = await generator.pdf();
			await generator.close();
			await page.locator("nav button").last().tap();
			await page.locator("input[type=file]").setInputFiles({
				name: "local.pdf",
				mimeType: "application/pdf",
				buffer,
			});
			await page.locator(".reader .primary").tap();
			await page.waitForFunction(
				() => !document.querySelector(".reader .primary").disabled,
			);
			assert.ok(await page.locator("textarea").isHidden());
			assert.match(
				await page.locator("#reader-status").innerText(),
				/পড়া যায়নি.*ইন্টারনেটে.*আবার বাছুন/,
			);
			await page.context().setOffline(false);
			await page.reload();
			await page.locator("input[type=file]").setInputFiles({
				name: "local.pdf",
				mimeType: "application/pdf",
				buffer,
			});
			await page.locator(".reader .primary").tap();
			await page.locator("textarea").waitFor();
			assert.match(await page.locator("textarea").inputValue(), /LOCAL PDF/);
			console.log(
				"Cold PDF unavailable offline. Reload online restored PDF reading.",
			);
		} else assert.ok(redirects > 0, "redirect branch must be exercised");
		await page.close();
	}
} finally {
	await browser.close();
	server.close();
}
