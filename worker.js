/* global version, digests */
// A cached page must never import a module belonging to a different release.
async function matchesRelease(path, response) {
	if (response?.status !== 200 || response.url !== self.location.origin + path)
		return false;
	const bytes = await response.clone().arrayBuffer();
	const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
	return (
		Array.from(hash, (b) => b.toString(16).padStart(2, "0")).join("") ===
		digests[path]
	);
}

async function download(path) {
	// Only fixed public asset paths reach here. Never forward request data.
	const response = await fetch(path, {
		cache: "no-store",
		credentials: "omit",
		mode: "same-origin",
		redirect: "error",
	});
	if (!(await matchesRelease(path, response)))
		throw Error("Core asset missing or changed");
	return response;
}

async function install() {
	const cache = await caches.open(version);
	const entries = await Promise.all(
		Object.keys(digests).map(async (path) => [path, await download(path)]),
	);
	await Promise.all(
		entries.map(([path, response]) => cache.put(path, response)),
	);
}

async function cachedAsset(path) {
	let cache;
	try {
		cache = await caches.open(version);
		const response = await cache.match(path);
		if (await matchesRelease(path, response)) return response;
	} catch {
		console.warn("Offline cache could not be read.");
	}
	try {
		const fresh = await download(path);
		if (cache) {
			try {
				await cache.put(path, fresh.clone());
			} catch {
				console.warn("Offline cache could not be repaired.");
			}
		}
		return fresh;
	} catch {
		const document = path === "/" || path === "/index.html";
		const recovery =
			"ইন্টারনেটে যুক্ত হয়ে LegalPath BD-এর সব ট্যাব বন্ধ করে আবার খুলুন।";
		const english = "Reconnect, close all LegalPath BD tabs and reopen the guide.";
		return new Response(
			document
				? `<!doctype html><html lang="bn"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>LegalPath BD · তথ্য পাওয়া যায়নি</title>
<main><h1>তথ্য পাওয়া যায়নি</h1><p>${recovery}</p><p lang="en">${english}</p></main></html>`
				: `${recovery}\n${english}`,
			{
				status: 503,
				headers: {
					"Cache-Control": "no-store",
					"Content-Type": document ? "text/html; charset=utf-8" : "text/plain; charset=utf-8",
					"Content-Security-Policy":
						"default-src 'none'; frame-ancestors 'none'",
					"X-Content-Type-Options": "nosniff",
					"Referrer-Policy": "no-referrer",
				},
			},
		);
	}
}

self.addEventListener("install", (event) => event.waitUntil(install()));
self.addEventListener("activate", (event) =>
	event.waitUntil(
		(async () => {
			for (const key of await caches.keys())
				if (key.startsWith("legalpath-") && key !== version)
					await caches.delete(key);
			await self.clients.claim();
		})(),
	),
);
self.addEventListener("fetch", (event) => {
	const url = new URL(event.request.url);
	if (
		event.request.method === "GET" &&
		url.origin === self.location.origin &&
		!url.search &&
		Object.hasOwn(digests, url.pathname)
	) {
		event.respondWith(cachedAsset(url.pathname));
	}
});
