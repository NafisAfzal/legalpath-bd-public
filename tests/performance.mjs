import { chromium } from "playwright-core";
import { createApp } from "../server.mjs";
import { lookup, routeQuestion } from "../dist/retrieve.js";
import { statSync } from "node:fs";
import { published } from "../assets.mjs";
const bytes = [...published].reduce(
	(sum, f) => sum + statSync(`dist${f}`).size,
	0,
);
const beforeRss = process.memoryUsage().rss;
const beforeCpu = process.cpuUsage();
const started = performance.now();
const server = createApp(0);
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
console.log(
	"Snapshot bytes",
	bytes,
	"server construction and listen ms",
	Math.round(performance.now() - started),
);
const startCpu = process.cpuUsage(beforeCpu);
console.log(
	"Node RSS bytes before/after snapshot",
	beforeRss,
	process.memoryUsage().rss,
	"startup CPU us",
	startCpu,
);
const cases = [
	"ড্রাইভিং লাইসেন্সের বয়স কত",
	"লার্নারের কাগজপত্র",
	"section 6(2)(b)",
	"driving licence renewal",
	"ট্রেড লাইসেন্স",
	"আমি অনলাইনে ব্যবসা শুরু করতে চাই।",
	"আমি রেস্টুরেন্ট দিতে চাই।",
	"ঢাকার বাইরে ট্রেড লাইসেন্স করতে চাই।",
	"খুলনা সিটি ট্রেড লাইসেন্স",
	"আমার কোন কোন কাগজ লাগবে?",
];
const samples = [];
const beforeLookup = process.cpuUsage();
for (let i = 0; i < 500; i++) {
	const q = cases[i % cases.length];
	const start = performance.now();
	lookup(q);
	routeQuestion(q);
	samples.push(performance.now() - start);
}
console.log("Lookup CPU us", process.cpuUsage(beforeLookup));
samples.sort((a, b) => a - b);
console.log(
	"500 lookup + route pairs ms median",
	samples[249].toFixed(3),
	"p95",
	samples[474].toFixed(3),
);
const browser = await chromium.launch({ channel: "chrome" });
try {
	const measurements = [];
	for (let i = 0; i < 5; i++) {
		const page = await browser.newPage({
			viewport: { width: 360, height: 800 },
			serviceWorkers: "block",
		});
		await page.goto(`http://127.0.0.1:${server.address().port}`);
		await page.evaluate(() => document.fonts.ready);
		await page.waitForFunction(
			() => performance.getEntriesByName("first-contentful-paint").length > 0,
			null,
			{ timeout: 5000 },
		);
		measurements.push(
			await page.evaluate(() => ({
				load: Math.round(
					performance.getEntriesByType("navigation")[0].loadEventEnd,
				),
				fcp: Math.round(
					performance.getEntriesByName("first-contentful-paint")[0].startTime,
				),
				js: performance
					.getEntriesByType("resource")
					.filter((r) => r.name.endsWith(".js"))
					.reduce((sum, r) => sum + r.decodedBodySize, 0),
				css: performance
					.getEntriesByType("resource")
					.filter((r) => r.name.endsWith(".css"))
					.reduce((sum, r) => sum + r.decodedBodySize, 0),
				bytes: [
					...performance.getEntriesByType("navigation"),
					...performance.getEntriesByType("resource"),
				].reduce((sum, x) => sum + x.decodedBodySize, 0),
			})),
		);
		await page.close();
	}
	console.log(browser.version(), "360x800 cold contexts, ms", measurements);
} finally {
	await browser.close();
	server.close();
}
