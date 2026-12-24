// Stage a closed set of reviewed static files. No network or deploy action.
import { createHash } from "node:crypto";
import {
	existsSync,
	lstatSync,
	mkdirSync,
	readFileSync,
	readdirSync,
	writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { core, published } from "./assets.mjs";
import { policy } from "./server.mjs";
import { checkEvidence } from "./baseline.mjs";

const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");
export const publicPaths = [
	...published,
	"/404.html",
	"/third-party-notices.txt",
].sort();
const paths = [...publicPaths, "/_headers"].sort();
export const output = "pages-dist";
export const releaseFile = "reports/PUBLIC_BETA_FILES.json";
export function allowedBranch(name) {
	return name === "main" || name === "testing";
}
function headers() {
	return `/*
  ! Access-Control-Allow-Origin
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: no-referrer
  Cross-Origin-Resource-Policy: same-origin
  Cross-Origin-Opener-Policy: same-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()
  Cache-Control: no-cache, no-transform
  Content-Security-Policy: ${policy(false)}

/vendor/worker.min.js
  ! Content-Security-Policy
  Content-Security-Policy: ${policy(true)}
`;
}
function read(path) {
	const stat = lstatSync(path);
	if (
		!stat.isFile() ||
		stat.nlink !== 1 ||
		stat.size === 0 ||
		stat.size > 25 * 1024 * 1024
	)
		throw Error("Unexpected release file type, link or size");
	return readFileSync(path);
}
export function checkDirectory(dir, complete = true) {
	const found = [];
	for (const entry of readdirSync(dir, {
		recursive: true,
		withFileTypes: true,
	})) {
		const path = join(entry.parentPath, entry.name);
		const relative = path.slice(join(dir).length).replaceAll("\\", "/");
		if (relative === "/vendor" && entry.isDirectory()) continue;
		if (
			!paths.includes(relative) ||
			!entry.isFile() ||
			lstatSync(path).nlink !== 1
		)
			throw Error("Refusing an unexpected output entry. Use a clean checkout.");
		found.push(relative);
	}
	if (complete && found.length !== paths.length)
		throw Error("Incomplete static package");
}
function manifest(get) {
	return Object.fromEntries(
		paths.map((path) => {
			const bytes = get(path);
			return [path, { bytes: bytes.length, sha256: sha(bytes) }];
		}),
	);
}
export function verifyRelease() {
	checkDirectory(output);
	const actual = manifest((p) => read(output + p));
	if (
		JSON.stringify(actual) !==
		JSON.stringify(JSON.parse(readFileSync(releaseFile, "utf8")))
	)
		throw Error("Release files differ from the reviewed manifest");
	return actual;
}
function generate() {
	checkEvidence();
	const files = new Map();
	for (const path of published)
		if (path !== "/sw.js") files.set(path, read(`dist${path}`));
	for (const path of ["/404.html", "/third-party-notices.txt"])
		files.set(path, read(`pages${path}`));
	files.set("/_headers", Buffer.from(headers()));
	// Pages canonicalizes /index.html. Fetch the shell once at its final URL.
	const digests = {};
	for (const name of core) {
		const path = `/${name}`;
		digests[name === "index.html" ? "/" : path] = sha(files.get(path));
	}
	// Cache identity includes the response policy as well as the published bytes.
	const worker = read("worker.js");
	const seed = createHash("sha256").update(worker);
	for (const [path, bytes] of files) seed.update(path).update(sha(bytes));
	const key = seed.digest("hex").slice(0, 24);
	files.set(
		"/sw.js",
		Buffer.from(
			`const version="legalpath-pages-${key}", digests=${JSON.stringify(digests)};\n${worker}`,
		),
	);
	return files;
}
if (import.meta.main) {
	const onPages = Boolean(process.env.CF_PAGES || process.env.CF_PAGES_BRANCH);
	if (onPages && !allowedBranch(process.env.CF_PAGES_BRANCH))
		throw Error("Unapproved branch");
	const files = generate();
	const candidate = manifest((p) => files.get(p));
	if (!onPages && process.argv[2] === "--review") {
		// Emit a candidate for manual inspection. Never update the pin on a build.
		console.log(JSON.stringify(candidate, null, 2));
	} else {
		if (
			JSON.stringify(candidate) !==
			JSON.stringify(JSON.parse(readFileSync(releaseFile, "utf8")))
		)
			throw Error(
				"Unreviewed package. Inspect node pages.mjs --review locally.",
			);
		for (const dir of [output, `${output}/vendor`]) {
			if (!existsSync(dir)) mkdirSync(dir);
			if (!lstatSync(dir).isDirectory()) throw Error("Unsafe output directory");
		}
		checkDirectory(output, false);
		for (const [path, bytes] of files) writeFileSync(output + path, bytes);
		verifyRelease();
		console.log(
			"Verified static package",
			output,
			publicPaths.length,
			"public files plus _headers",
		);
	}
}
