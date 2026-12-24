import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { sources } from "./dist/registry.js";
import { records, rules, trace } from "./dist/law.js";
// Local editorial drift check. Re-pin manually only after reviewing evidence and routing.
const reviewed =
	"9be3a5c50985a789842cfd5a35ec4adf7a9dc08d3d14bb3b0a6d7e1a4668975e";
export function evidenceDigest() {
	const hash = createHash("sha256").update(
		JSON.stringify([sources, records, rules, Object.keys(rules).map(trace)]),
	);
	for (const file of [
		"law",
		"age",
		"decision",
		"shop",
		"retrieve",
		"coverage",
		"journey",
		"prepare",
		"main",
	]) {
		hash
			.update(file)
			.update(readFileSync(`dist/${file}.js`, "utf8").replace(/\r\n/g, "\n"));
	}
	return hash.digest("hex");
}
export function checkEvidence(expected = reviewed) {
	if (evidenceDigest() !== expected)
		throw Error(
			"Evidence changed. Recheck sources and update review baseline.",
		);
}
