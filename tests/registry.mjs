import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import {
	rules,
	trace,
	ids,
	readingDecisions,
	getEntry,
	requiredRefs,
	release,
	reviewUntil,
} from "../dist/law.js";
import { checkEvidence } from "../baseline.mjs";

import { directory, checkedRoute } from "../dist/coverage.js";
checkEvidence();
const rows = [
	"# Legal rule registry",
	"",
	"Generated from the reviewed build. The editorial window is " +
		release +
		" through the day before " +
		reviewUntil +
		" in Bangladesh. The dates of individual provisions differ. See [source keys](LEGAL_SOURCE_REGISTER.csv) and [driving evidence](LEGAL_AUDIT_MATRIX.md). A rule is evaluated only if all dependencies in its readings pass. Any failed check withholds the result.",
	"",
	"| Rule ID | Condition | Exception or uncertainty | Decision | Reading keys in order |",
	"|---|---|---|---|---|",
];
for (const key of Object.keys(rules)) {
	const t = trace(key);
	rows.push(
		["", t.id, t.condition, t.exception, t.decision, t.claims.join(", "), " "]
			.join(" | ")
			.trim(),
	);
}
rows.push(
	"",
	"## Reading and citation map",
	"",
	"A blank Act section means the precise rule or administrative heading is in the source register. Auxiliary checks include effective dates, exemption pointers and service entry points. Some readings can be opened independently of a rule.",
	"",
	"| Key | Reading | Decision | Act section | Cited keys | Other checked keys |",
	"|---|---|---|---|---|---|",
);
for (const id of ids) {
	const item = getEntry(id);
	rows.push(
		[
			"",
			id,
			item.title[1],
			readingDecisions[id],
			item.section,
			item.refs.join(", "),
			requiredRefs(id)
				.filter((k) => !item.refs.includes(k))
				.join(", "),
			" ",
		]
			.join(" | ")
			.trim(),
	);
}
rows.push(
	"",
	"## Authority and activity directory",
	"",
	"Only the six city-specific checklist branches above supply retail checklists. Directory records identify authorities, older guidance, conflicts or referrals. They do not grant an approval. See [authority research](TRADE_AUTHORITY_RESEARCH.md) and [activities](BUSINESS_COVERAGE.md).",
	"",
	"| Route | Selection | Authority | Coverage | Evidence | Review due |",
	"|---|---|---|---|---|---|",
);
for (const key of Object.keys(directory)) {
	const route = checkedRoute(key, release);
	assert.ok(route, key);
	const { entry, id, refs, review } = route;
	rows.push(
		[
			"",
			id,
			entry.name[1],
			entry.authority[1],
			entry.status,
			refs.join(", "),
			review,
			"",
		]
			.join(" | ")
			.trim(),
	);
}
const file = "LEGAL_RULE_REGISTRY.md";
const data = `${rows.join("\n")}\n`;
if (process.argv[2] === "--write") writeFileSync(file, data);
else
	assert.equal(
		readFileSync(file, "utf8").replace(/\r\n/g, "\n"),
		data,
		"Regenerate rule registry from reviewed build",
	);
console.log(
	Object.keys(rules).length,
	"rules and",
	ids.length,
	"readings checked",
);
