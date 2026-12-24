// Optional local benchmark. No user files. Print aggregate metrics only.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { chromium } from "playwright-core";
import { createApp } from "../server.mjs";

const samples = {
	bn: [
		"নমুনা আবেদনপত্র",
		"ব্যবসার ধরন: বই ও খাতার দোকান",
		"আবেদনের তারিখ: ১৫ ডিসেম্বর ২০২৬",
		"নথির তালিকা: ছবি ও ভাড়ার চুক্তিপত্র",
	],
	en: [
		"Sample application",
		"Business type: books and stationery",
		"Application date: 15 December 2026",
		"Documents: photograph and rent agreement",
	],
};
const units = (s) =>
	Array.from(s.normalize("NFC").trim().replace(/\s+/gu, " "));
function errors(reference, result) {
	const a = units(reference),
		b = units(result);
	let row = Array.from({ length: b.length + 1 }, (_, i) => i);
	for (let i = 0; i < a.length; i++) {
		const next = [i + 1];
		for (let j = 0; j < b.length; j++)
			next.push(
				Math.min(next[j] + 1, row[j + 1] + 1, row[j] + Number(a[i] !== b[j])),
			);
		row = next;
	}
	return row[b.length];
}
assert.equal(errors("গাড়ি  চালক", "গাড়ি\nচালক"), 0);
assert.equal(errors("ten", "then"), 1);
assert.equal(errors("Book", "boot"), 2);

async function fixtures(browser) {
	const page = await browser.newPage();
	const sheet = { width: "1120px", height: "360px", printBackground: true };
	const cases = [];
	try {
		for (const [lang, lines] of Object.entries(samples)) {
			const font = readFileSync(
				lang === "bn" ? "dist/bengali.woff2" : "dist/latin.woff2",
			).toString("base64");
			await page.setContent(`<style>
			@font-face{font-family:Fixture;src:url(data:font/woff2;base64,${font});font-weight:100 900}
			body{margin:0}main{font:500 42px/72px Fixture;padding:36px 50px;white-space:pre}
			</style><main></main>`);
			const images = await page.evaluate(async (lines) => {
				document.querySelector("main").textContent = lines.join("\n");
				const face = "500 42px Fixture";
				await document.fonts.load(face, lines.join(""));
				const canvas = document.createElement("canvas");
				canvas.width = 1120;
				canvas.height = 360;
				const c = canvas.getContext("2d");
				c.fillStyle = "#fff";
				c.fillRect(0, 0, 1120, 360);
				const blank = canvas.toDataURL();
				c.font = face;
				c.fillStyle = "#111";
				for (const [i, line] of lines.entries()) {
					if (c.measureText(line).width > 1020)
						throw Error("Text exceeds fixture width");
					c.fillText(line, 50, 86 + i * 72);
				}
				const reduced = document.createElement("canvas");
				reduced.width = 560;
				reduced.height = 180;
				const d = reduced.getContext("2d");
				d.fillStyle = "white";
				d.fillRect(0, 0, 560, 180);
				d.translate(280, 90);
				d.rotate(Math.PI / 90);
				d.filter = "blur(0.8px) contrast(70%)";
				d.drawImage(canvas, -280, -90, 560, 180);
				const tiny = document.createElement("canvas");
				tiny.width = 300;
				tiny.height = 96;
				const t = tiny.getContext("2d");
				t.filter = "blur(0.7px)";
				t.drawImage(reduced, 0, 0, 300, 96);
				return {
					tiny: tiny.toDataURL("image/jpeg", 0.24),
					clean: canvas.toDataURL(),
					phone: reduced.toDataURL("image/jpeg", 0.48),
					blank,
				};
			}, lines);
			const reference = lines.join(" ");
			const add = (label, mimeType, buffer, scan = true) =>
				cases.push({
					label: `${lang}-${label}`,
					mimeType,
					buffer,
					scan,
					reference,
				});
			const decode = (url) => Buffer.from(url.split(",")[1], "base64");
			const digital = await page.pdf(sheet);
			add("digital", "application/pdf", digital, false);
			add("digital-ocr", "application/pdf", digital);
			add("tiny", "image/jpeg", decode(images.tiny));
			add("clean", "image/png", decode(images.clean));
			add("degraded", "image/jpeg", decode(images.phone));
			await page.setContent(
				`<body style="margin:0"><img style="display:block" src="${images.clean}" alt=""></body>`,
			);
			const scanned = await page.pdf(sheet);
			add("scan", "application/pdf", scanned);
			if (lang === "en") {
				cases.push({
					label: "no-layer",
					mimeType: "application/pdf",
					buffer: scanned,
					scan: false,
				});
				cases.push({
					label: "blank",
					mimeType: "image/png",
					buffer: decode(images.blank),
					scan: true,
				});
			}
		}
		return cases;
	} finally {
		await page.close();
	}
}

// Numeric PIDs only. No process enumeration, shell interpolation or persistent files.
function workingSet() {
	if (process.platform !== "win32")
		return { measure: async () => null, close: () => {} };
	const script = `
		while (($line = [Console]::ReadLine()) -ne $null) {
			$total=[long]0
			foreach($number in $line.Split(',')){
				$proc=$null
				try {$proc=[Diagnostics.Process]::GetProcessById([int]$number);$total+=$proc.WorkingSet64}
				catch [ArgumentException] {continue}
				finally {if($null -ne $proc){$proc.Dispose()}}
			}
			[Console]::WriteLine($total)
		}`;
	const monitor = spawn(
		"powershell.exe",
		["-NoLogo", "-NoProfile", "-NonInteractive", "-Command", script],
		{ windowsHide: true, stdio: ["pipe", "pipe", "inherit"] },
	);
	const output = createInterface({ input: monitor.stdout })[
		Symbol.asyncIterator
	]();
	return {
		async measure(ids) {
			assert.ok(ids.length && ids.every(Number.isSafeInteger));
			monitor.stdin.write(`${ids.join(",")}\n`);
			const { value } = await output.next();
			assert.ok(Number(value) > 0, "Working set monitor unavailable");
			return Number(value) / 1048576;
		},
		close: () => monitor.stdin.end(),
	};
}

const server = createApp(0);
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const browser = await chromium.launch({ channel: "chrome" });
const memory = workingSet();
try {
	const data = await fixtures(browser);
	const cdp = await browser.newBrowserCDPSession();
	const stats = async () =>
		(await cdp.send("SystemInfo.getProcessInfo")).processInfo;
	const rss = (processes) => memory.measure(processes.map((p) => p.id));
	const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
	const origin = `http://127.0.0.1:${server.address().port}`;
	let failures = 0;
	page.on("pageerror", () => failures++);
	page.context().on("request", (req) => {
		if (
			!req.url().startsWith(`${origin}/`) ||
			req.method() !== "GET" ||
			req.url().includes("?")
		)
			failures++;
	});
	await page.goto(`${origin}/#reader`);
	await page.locator(".language").click();
	await page.waitForFunction(() => !!navigator.serviceWorker.controller);
	await rss(await stats());
	console.log("Chrome", browser.version(), "Node", process.version);
	for (const { label, mimeType, buffer, scan, reference } of data) {
		await page
			.locator("input[type=file]")
			.setInputFiles({ name: label, mimeType, buffer });
		await page.locator("input[type=checkbox]").setChecked(scan);
		const first = await stats();
		const readings = [await rss(first)];
		let pending;
		const timer = setInterval(() => {
			if (!pending)
				pending = stats()
					.then(rss)
					.then((n) => readings.push(n))
					.finally(() => {
						pending = undefined;
					});
		}, 100);
		let elapsed;
		try {
			const start = performance.now();
			await page.locator(".reader .primary").click();
			await page.waitForFunction(
				() => !document.querySelector(".reader .primary").disabled,
				null,
				{ timeout: 50000 },
			);
			elapsed = Math.round(performance.now() - start);
		} finally {
			clearInterval(timer);
			await pending;
		}
		const last = await stats();
		readings.push(await rss(last));
		const cpuMs = Math.round(
			1000 *
				last.reduce(
					(total, p) =>
						total +
						p.cpuTime -
						(first.find((q) => q.id === p.id)?.cpuTime ?? 0),
					0,
				),
		);
		const status = await page.locator(".reader [role=status]").innerText();
		const text = await page.locator("textarea").inputValue();
		const low = /Low OCR confidence/.test(status);
		const none = /No text/.test(status);
		if (!label.endsWith("-tiny")) assert.equal(none, !reference, label);
		if (label.endsWith("-tiny") && !none) assert.match(status, /Small image/);
		if (label === "bn-digital") {
			assert.match(status, /vowel signs/);
			assert.ok(!text.includes(String.fromCharCode(0)));
		}
		if (reference && !none) assert.match(status, /unverified/, label);
		else assert.equal(text, "");
		const counts =
			readings[0] === null
				? {}
				: {
						initialMiB: Math.round(readings[0]),
						maxMiB: Math.round(Math.max(...readings)),
						observations: readings.length,
					};
		const n = reference ? units(reference).length : 0;
		const edits = reference ? errors(reference, text) : 0;
		if (label === "bn-digital")
			assert.ok(edits < 55, "Bangla PDF fragment spacing regression");
		if (
			label.endsWith("-clean") ||
			label.endsWith("-scan") ||
			label === "en-digital" ||
			label.endsWith("-digital-ocr")
		)
			assert.ok(
				edits <= n * 0.05,
				"More than 5% errors on a clean printed fixture",
			);
		console.log(
			JSON.stringify({
				label,
				bytes: buffer.length,
				n,
				edits,
				cer: n ? ((100 * edits) / n).toFixed(2) : null,
				low,
				none,
				elapsed,
				cpuMs,
				...counts,
			}),
		);
		await page.locator(".reader .secondary").click();
	}
	assert.equal(
		failures,
		0,
		"Unexpected network request or uncaught page error",
	);
} finally {
	memory.close();
	await browser.close();
	server.close();
}
