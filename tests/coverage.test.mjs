import assert from "node:assert/strict";
import test from "node:test";
import {
	checkedRoute,
	directory,
	navigate,
	places,
	sectors,
	southAdvice,
} from "../dist/coverage.js";
import { evaluate, getEntry, trace } from "../dist/law.js";
import { sources } from "../dist/registry.js";

const day = "2026-12-22";
const cutoff = "2027-06-22";
const retail = { activity: "retail" };

// Pin the reviewed associations independently of the application directory.
const authorities = {
	north: ["scoped", "dncc", "drenew", "northcharter", "portal"],
	south: ["conflict", "dscc", "southcharter", "southportal"],
	khulna: ["partial", "khulna", "kcc"],
	chat: ["partial"],
	city: ["unverified"],
	paik: ["historical", "paik"],
	municipality: ["unverified"],
	taj: ["partial", "taj"],
	union: ["unverified"],
	unsure: ["unverified"],
};
const businesses = {
	online: ["partial", "digital"],
	restaurant: ["partial", "restaurant", "food"],
	food: ["partial", "food"],
	factory: ["partial", "doe"],
	trade: ["partial", "ccie"],
	education: ["partial", "school"],
	clinic: ["partial", "clinic"],
	wholesale: ["unverified"],
	services: ["unverified"],
	construction: ["unverified"],
	other: ["unverified"],
};

test("a shop needs its local authority, then only the facts relevant to that transaction", () => {
	assert.deepEqual(navigate({}), { step: "activity" });
	assert.deepEqual(navigate({ area: "north", task: "renew" }), {
		step: "activity",
	});
	assert.deepEqual(navigate(retail), { step: "area" });
	for (const area of ["north", "south", "khulna"]) {
		const shop = { ...retail, area };
		assert.deepEqual(navigate(shop), { step: "task" });
		assert.deepEqual(navigate({ ...shop, task: "new" }), { step: "premises" });
	}
	for (const area of ["north", "khulna"]) {
		for (const answer of [null, "unclear", "", "office", 0]) {
			assert.deepEqual(navigate({ ...retail, area, task: answer }), {
				step: "unknown",
			});
			assert.deepEqual(
				navigate({ ...retail, area, task: "new", premises: answer }),
				{ step: "unknown" },
			);
		}
	}
});

test("Khulna city and Paikgachha municipality in Khulna cannot share a shop checklist", () => {
	for (const [area, choices] of [
		["town", ["paik", "municipality"]],
		["rural", ["taj", "union"]],
	]) {
		assert.deepEqual(navigate({ ...retail, area }), { step: area });
		for (const locality of choices) {
			const path = navigate({ ...retail, area, locality });
			assert.deepEqual(path, { step: "referral", key: locality });
			assert.equal(
				checkedRoute(path.key, day).entry.status,
				authorities[locality][0],
			);
		}
	}
	for (const area of ["chat", "city", "unsure"]) {
		assert.deepEqual(navigate({ ...retail, area }), {
			step: "referral",
			key: area,
		});
	}
	assert.match(checkedRoute("paik", day).entry.action[1], /2019/);
	assert.match(checkedRoute("taj", day).entry.action[1], /ward member/i);
});

test("Dhaka South keeps both sources in view and never resolves document or payment differences", () => {
	const south = { ...retail, area: "south" };
	for (const [answers, advice] of [
		[{ task: "new", premises: "rented" }, "southRent"],
		[{ task: "new", premises: "owned" }, "southOwn"],
		[{ task: "renew" }, "southRenew"],
		[{ task: "unclear" }, "southUnknown"],
		[{ task: "new", premises: "unclear" }, "southUnknown"],
	]) {
		assert.deepEqual(navigate({ ...south, ...answers }), {
			step: "referral",
			key: "south",
			advice,
		});
		assert.ok(southAdvice[advice].every((line) => line.trim().length > 0));
	}
	assert.match(southAdvice.southRent[1], /lease.*rent receipt.*one or both/i);
	assert.match(southAdvice.southRenew[1], /bank.*online/i);
	assert.equal(sources.southcharter.status, "conflict / guidance checked");
	assert.equal(
		checkedRoute("south", day, {
			...sources,
			southcharter: { ...sources.southcharter, status: "guidance checked" },
		}),
		null,
	);
});

test("new and renewal results trace to the right city, occupancy and primary evidence", () => {
	const dncc = ["shopId", "rent", "holding", "newTax", "issueSteps"];
	for (const [area, task, premises, rule, claims, proof] of [
		["north", "new", "rented", "tenant", dncc, "dncc"],
		[
			"north",
			"new",
			"owned",
			"owner",
			["shopId", "own", "holding", "newTax", "issueSteps"],
			"dncc",
		],
		[
			"north",
			"renew",
			undefined,
			"shopRenewal",
			["shopRenew", "renewTax", "renewVat"],
			"drenew",
		],
		["khulna", "new", "rented", "khulnaTenant", ["kccNew", "kccRent"], "kcc"],
		["khulna", "new", "owned", "khulnaOwner", ["kccNew", "kccOwn"], "kcc"],
		["khulna", "renew", undefined, "khulnaRenewal", ["kccRenew"], "kcc"],
	]) {
		const path = navigate({ ...retail, area, task, premises });
		assert.deepEqual(path, { step: "checklist", rule });
		const record = evaluate(path.rule, day);
		assert.deepEqual(record, trace(rule));
		const khulna = area === "khulna";
		assert.equal(record.id, `BD-${khulna ? "KCC" : "DNCC"}-${rule}`);
		assert.equal(record.version, day);
		assert.equal(record.until, cutoff);
		assert.deepEqual(record.claims, claims);
		assert.match(
			record.condition,
			khulna ? /Khulna.*sole retail/ : /DNCC.*sole retail/,
		);
		assert.ok(record.exception);
		assert.deepEqual(
			record.provenance.map((item) => item.id),
			claims,
		);
		assert.deepEqual(record.provenance[0].refs, [proof]);
		assert.equal(record.decision, "PREPARATION_GUIDANCE");
		if (khulna) {
			assert.match(record.exception, /paper/i);
			for (const item of record.provenance) {
				assert.deepEqual(item.dependencies, ["kcc", "khulna"]);
			}
			assert.ok(evaluate(rule, day, { ...sources, dncc: undefined }));
		} else {
			assert.ok(record.provenance[0].dependencies.includes("northcharter"));
			assert.ok(evaluate(rule, day, { ...sources, kcc: undefined }));
			for (const item of record.provenance) {
				if (["newTax", "renewTax", "renewVat", "holding"].includes(item.id))
					assert.equal(item.status, "conditional");
			}
		}
		assert.equal(
			evaluate(rule, day, {
				...sources,
				[proof]: khulna ? sources.dncc : sources.kcc,
			}),
			null,
		);
		assert.ok(evaluate(rule, "2027-06-21"));
		assert.equal(evaluate(rule, cutoff), null);
	}
	assert.match(
		getEntry("kccRenew").summary[1],
		/affidavit for an ownership change/i,
	);
	assert.match(
		getEntry("renewVat").summary[1],
		/does not determine VAT liability/i,
	);
});

test("non-retail activities lead to their own referrals even if the user specified a city", () => {
	assert.deepEqual(Object.keys(sectors).sort(), Object.keys(businesses).sort());
	for (const activity of Object.keys(businesses)) {
		const path = navigate({ activity, area: "north" });
		assert.deepEqual(path, { step: "referral", key: activity });
		assert.ok(
			checkedRoute(path.key, day).entry.action.every((line) => line.trim()),
		);
	}
	assert.match(
		checkedRoute("restaurant", day).entry.action[1],
		/30.*do not establish an exemption/i,
	);
	assert.match(
		checkedRoute("clinic", day).entry.action[1],
		/inpatient.*pharmacies/i,
	);
	assert.match(
		checkedRoute("education", day).entry.action[1],
		/primary school only/i,
	);
});

test("each referral has a complete, versioned source set and stops at its review cutoff", () => {
	assert.deepEqual(Object.keys(places).sort(), Object.keys(authorities).sort());
	const expected = { ...authorities, ...businesses };
	assert.deepEqual(Object.keys(directory).sort(), Object.keys(expected).sort());
	for (const [key, [status, ...extra]] of Object.entries(expected)) {
		const record = checkedRoute(key, day);
		assert.ok(record, key);
		assert.equal(record.id, `BD-NAV-${key}`);
		assert.equal(record.version, day);
		assert.equal(record.entry.status, status);
		assert.deepEqual(record.refs, ["bida", ...extra]);
		assert.equal(record.review, cutoff);
		assert.ok(checkedRoute(key, "2027-06-21"));
		for (const stamp of ["2026-12-21", "2027-02-29", cutoff, "2027-06-23"]) {
			assert.equal(checkedRoute(key, stamp), null, key);
		}
		for (const ref of ["bida", ...extra]) {
			assert.ok(sources[ref].locator);
			for (const patch of [
				undefined,
				{ status: "unavailable" },
				{ locator: "invented" },
				{ revision: "2026-12-21" },
				{ review_until: day },
				{ effective: "2027-01-01" },
				{ url: sources.issue.url },
			]) {
				const snapshot = {
					...sources,
					[ref]: patch && { ...sources[ref], ...patch },
				};
				assert.equal(checkedRoute(key, day, snapshot), null, `${key}/${ref}`);
			}
		}
	}
});

test("unrecognized, inherited and malformed answers cannot supply retail or referral evidence", () => {
	for (const input of [
		null,
		[],
		false,
		{ activity: "constructor" },
		{ activity: ["online"] },
		{ ...retail, area: "north", task: "renew", zone: "outside" },
		{ ...retail, area: ["north"], task: "renew" },
		{ ...retail, area: "toString" },
		{ ...retail, area: "north", locality: "paik", task: "renew" },
		{ ...retail, area: "paik" },
		{ ...retail, area: "union" },
		{ ...retail, area: "town", locality: "taj" },
		{ ...retail, area: "rural", locality: "municipality" },
		{ ...retail, area: "rural", locality: "khulna" },
		{ ...retail, area: "outside" },
	]) {
		assert.deepEqual(navigate(input), { step: "unknown" });
	}
	const inherited = Object.create({ ...retail, area: "khulna", task: "renew" });
	assert.deepEqual(navigate(inherited), { step: "unknown" });
	for (const key of [
		"constructor",
		"__proto__",
		"town",
		"unsupported",
		["north"],
		null,
	])
		assert.equal(checkedRoute(key, day), null);
	assert.equal(checkedRoute("north", day, null), null);
	assert.equal(checkedRoute("north", [day]), null);
	assert.equal(checkedRoute("north", day, Object.create(sources)), null);
});
