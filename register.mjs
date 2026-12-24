import { readFileSync, writeFileSync } from "node:fs";
const [header, ...lines] = readFileSync("LEGAL_SOURCE_REGISTER.csv", "utf8")
	.trim()
	.split(/\r?\n/);
if (
	header !==
	"id,title,authority,publication,effective,amendment_or_note,locator,url,status,retrieved,domain,kind,revision,review_until"
)
	throw Error("Unexpected register format");
const keys = header.split(",");
const registry = Object.create(null);
// The register uses a strict CSV subset. Every cell is a single quoted JSON string.
for (const line of lines) {
	const cells = JSON.parse(`[${line}]`);
	const [id] = cells;
	if (
		!/^[a-z]+$/.test(id) ||
		registry[id] ||
		cells.length !== keys.length ||
		cells.some((x) => typeof x !== "string" || x.length > 500)
	)
		throw Error("Invalid register row");
	const row = Object.fromEntries(keys.map((key, i) => [key, cells[i]]));
	const url = new URL(row.url);
	if (
		url.protocol !== "https:" ||
		url.username ||
		url.password ||
		url.port ||
		![
			"bdlaws.minlaw.gov.bd",
			"rthd.gov.bd",
			"dncc.gov.bd",
			"erevenue.dncc.gov.bd",
			"www.dpp.gov.bd",
			"brta.gov.bd",
			"brta.portal.gov.bd",
			"bsp.brta.gov.bd",
			"investbangladesh.gov.bd",
			"dscc.gov.bd",
			"erevenue.dscc.gov.bd",
			"kcctl.gov.bd",
			"khulnacity.gov.bd",
			"paikgasa.khulna.gov.bd",
			"tazpurup.sylhet.gov.bd",
			"dbid.gov.bd",
			"ecc-beta.doe.gov.bd",
			"olm.ccie.gov.bd",
			"ipemis.dpe.gov.bd",
		].includes(url.hostname) ||
		!row.title ||
		!row.authority ||
		!row.status ||
		!row.retrieved ||
		!row.locator ||
		!row.revision ||
		!row.review_until ||
		row.retrieved > row.revision ||
		row.revision >= row.review_until ||
		!["general", "dncc", "driving", "navigation"].includes(row.domain) ||
		!["act", "ordinance", "rule", "guidance", "notice", "portal"].includes(
			row.kind,
		)
	)
		throw Error(`Incomplete source ${id}`);
	for (const date of [
		row.publication,
		row.effective,
		row.retrieved,
		row.revision,
		row.review_until,
	])
		if (date && new Date(date).toISOString().slice(0, 10) !== date)
			throw Error("Bad date");
	registry[id] = row;
}
writeFileSync(
	"src/registry.ts",
	`// Generated from the register\nexport const sources = ${JSON.stringify(registry, null, 2)} as const\n`,
);
