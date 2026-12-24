import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { published } from "../assets.mjs";
const tracked = execFileSync(
	"git",
	["ls-files", "--cached", "--others", "--exclude-standard", "-z"],
	{ encoding: "utf8" },
)
	.split("\0")
	.filter(Boolean);
const indicators = [
	/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
	/\bAKIA[A-Z0-9]{16}\b/,
	/\b(?:ghp_|github_pat_|sk-proj-)[\w-]{24,}/,
	/(?:password|api[_-]?key|access[_-]?token|secret)\s*[:=]\s*["'][^"'\s]{10,}["']/i,
];
const forbidden = [
	/\.innerHTML\s*=/,
	/document\.write\(/,
	/\beval\(/,
	/\.insertAdjacentHTML\(/,
	/\blocalStorage\b/,
	/\bsessionStorage\b/,
	/\bsendBeacon\(/,
];
for (const file of tracked) {
	const source = readFileSync(file, "utf8");
	assert.ok(!/(^|\/)\.env|\.(?:pem|key|pfx)$/.test(file), "sensitive filename");
	assert.ok(
		!indicators.some((re) => re.test(source)),
		`potential credential, review ${file}`,
	);
	if (/^(src|public)\//.test(file))
		assert.ok(
			!forbidden.some((re) => re.test(source)),
			`unexpected data sink ${file}`,
		);
}
for (const url of published)
	assert.match(
		url,
		/^\/(?:vendor\/)?[\w-][\w.-]+\.(?:html|js|mjs|txt|svg|woff2|css|gz)$/,
	);
const pkg = JSON.parse(readFileSync("package.json", "utf8"));
for (const version of Object.values({
	...pkg.dependencies,
	...pkg.devDependencies,
}))
	assert.match(version, /^\d+\.\d+\.\d+$/);
const lock = JSON.parse(readFileSync("package-lock.json", "utf8"));
for (const [name, entry] of Object.entries(lock.packages))
	if (name) {
		assert.match(entry.resolved, /^https:\/\/registry\.npmjs\.org\//);
		assert.ok(/^sha512-/.test(entry.integrity));
	}
console.log(
	"Heuristic credential and configuration scan passed",
	tracked.length,
	"source files,",
	published.size,
	"published paths,",
	Object.keys(lock.packages).length - 1,
	"locked packages",
);
