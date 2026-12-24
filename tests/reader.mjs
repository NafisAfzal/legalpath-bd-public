import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { createApp } from "../server.mjs";
const server = createApp(0);
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const browser = await chromium.launch({ channel: "chrome" });
try {
	const page = await browser.newPage();
	const origin = `http://127.0.0.1:${server.address().port}`;
	const bad = [];
	page.context().on("request", (req) => {
		if (
			!req.url().startsWith(`${origin}/`) ||
			req.url().includes("?") ||
			req.method() !== "GET"
		)
			bad.push("unexpected request");
	});
	page.on("pageerror", () => bad.push("unhandled page error"));
	await page.goto(`${origin}/#reader`);
	await page.locator(".language").click();
	const pick = page.locator("input[type=file]");
	const read = page.locator(".reader .primary");
	const area = page.locator("textarea");
	const status = page.locator(".reader [role=status]");
	async function extract(name, mimeType, buffer, scan = false) {
		await pick.setInputFiles({ name, mimeType, buffer });
		await page.locator("input[type=checkbox]").setChecked(scan);
		await read.click();
		await page.waitForFunction(
			() => !document.querySelector(".reader .primary").disabled,
			null,
			{ timeout: 50000 },
		);
		assert.ok(await pick.isEnabled());
	}
	await extract("over.pdf", "application/pdf", Buffer.alloc(4194305));
	assert.match(await status.innerText(), /4 MiB/);
	assert.ok(await area.isHidden());
	await extract("invalid.pdf", "application/pdf", Buffer.from("not a PDF"));
	assert.ok(await area.isHidden());
	const sample = await browser.newPage({
		viewport: { width: 800, height: 190 },
	});
	await sample.setContent(
		'<h1 style="font: bold 55px Arial;margin:35px">LEGAL CHECK 2026</h1>',
	);
	const pdf = await sample.pdf();
	const png = await sample.screenshot();
	// Simulate a stalled OS read and shorten the deadline only for this case.
	await page.evaluate(() => {
		const read = FileReader.prototype.readAsArrayBuffer;
		const abort = FileReader.prototype.abort;
		const schedule = window.setTimeout;
		let cancelled = false;
		FileReader.prototype.readAsArrayBuffer = () => {};
		FileReader.prototype.abort = function () {
			cancelled = true;
			return abort.call(this);
		};
		window.setTimeout = (callback, delay, ...args) =>
			schedule(callback, delay === 45000 ? 15 : delay, ...args);
		window.finishReadFixture = () => {
			FileReader.prototype.readAsArrayBuffer = read;
			FileReader.prototype.abort = abort;
			window.setTimeout = schedule;
			delete window.finishReadFixture;
			return cancelled;
		};
	});
	await extract("slow.pdf", "application/pdf", pdf);
	assert.ok(await page.evaluate(() => window.finishReadFixture()));
	assert.match(await status.innerText(), /Timed out/);
	assert.ok(await area.isHidden());
	// Valid MIME, header and EOF, but no readable page tree.
	await extract(
		"malformed.pdf",
		"application/pdf",
		Buffer.from("%PDF-1.7\n%%EOF\n"),
	);
	assert.ok(await area.isHidden());
	assert.match(await status.innerText(), /Could not read/);
	// A long single page exercises the text limit independently of page count.
	const denseLine = `${"A".repeat(130)}\n`;
	await sample.setContent(
		`<pre style="font: 6px/8px monospace">${denseLine.repeat(100)}</pre>`,
	);
	await extract("dense.pdf", "application/pdf", await sample.pdf());
	assert.match(await status.innerText(), /Preview limit reached/);
	const count = (await area.inputValue()).length;
	assert.ok(count >= 11990 && count <= 12000);
	await sample.setContent('<p style="break-after:page">Page</p>'.repeat(5));
	await extract("five.pdf", "application/pdf", await sample.pdf());
	assert.equal((await area.inputValue()).match(/Page/g)?.length, 5);
	await sample.setContent('<p style="break-after:page">Page</p>'.repeat(6));
	await extract("long.pdf", "application/pdf", await sample.pdf());
	assert.ok(await area.isHidden());
	assert.match(await status.innerText(), /Could not read/);
	await pick.setInputFiles({
		name: "cancel.png",
		mimeType: "image/png",
		buffer: png,
	});
	await page.locator("input[type=checkbox]").check();
	await read.click();
	await page.locator(".reader .secondary").click();
	assert.equal(await pick.inputValue(), "");
	assert.equal(await area.inputValue(), "");

	await extract("text.pdf", "application/pdf", pdf);
	assert.match(await area.inputValue(), /LEGAL CHECK/);
	assert.match(
		await status.innerText(),
		/Switching languages or leaving clears your edits/,
	);
	await area.fill("SYNTHETIC EDIT");
	await page.locator(".language").click();
	assert.ok(await area.isHidden());
	assert.equal(await area.inputValue(), "");
	assert.equal(await pick.inputValue(), "");
	await page.locator(".language").click();
	await extract("text.pdf", "application/pdf", pdf);
	assert.match(await area.inputValue(), /LEGAL CHECK/);
	await page.locator(".reader .secondary").click();
	assert.equal(await area.inputValue(), "");
	await extract("sample.png", "image/png", png);
	assert.ok(await area.isHidden());
	await extract("sample.png", "image/png", png, true);
	assert.match(await area.inputValue(), /LEGAL CHECK/i);
	await sample.setContent(
		`<img alt="" src="data:image/png;base64,${png.toString("base64")}">`,
	);
	const scanned = await sample.pdf();
	await extract("scan.pdf", "application/pdf", scanned, true);
	assert.match(await area.inputValue(), /LEGAL CHECK/i);
	const bangla = await page.evaluate(async () => {
		await document.fonts.load("600 60px Noto", "বাংলাদেশ");
		const canvas = document.createElement("canvas");
		canvas.width = 800;
		canvas.height = 160;
		const c = canvas.getContext("2d");
		c.fillStyle = "white";
		c.fillRect(0, 0, 800, 160);
		c.fillStyle = "black";
		c.font = "600 60px Noto";
		c.fillText("বাংলাদেশ সরকার", 40, 100);
		return canvas.toDataURL().split(",")[1];
	});
	await extract("bangla.png", "image/png", Buffer.from(bangla, "base64"), true);
	assert.match(await area.inputValue(), /বাংলাদেশ/);
	await page.locator(".brand").click();
	await page.locator("nav button").last().click();
	await area.waitFor({ state: "attached" });
	assert.equal(await area.inputValue(), "");
	assert.deepEqual(bad, []);
	console.log("Reader tests passed");
} finally {
	await browser.close();
	server.close();
}
