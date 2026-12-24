import { test } from "node:test";
import assert from "node:assert/strict";
import {
	decide,
	getEntry,
	ids,
	rules,
	supported,
	evaluate,
	trace,
	reviewUntil,
	requiredRefs,
	today,
	records,
} from "../dist/law.js";
import { sources } from "../dist/registry.js";
import { lookup, intent } from "../dist/retrieve.js";
import { checkEvidence } from "../baseline.mjs";
const date = "2026-12-22";
test("review baseline covers exact text, claims, provenance and references", () => {
	checkEvidence();
	assert.throws(() => checkEvidence("stale"), /Evidence changed/);
	for (const id of ids) {
		const entry = getEntry(id);
		assert.ok(supported(id, date));
		assert.ok(entry.refs.length);
		for (const ref of entry.refs) {
			assert.match(sources[ref].url, /^https:\/\/[a-z.]+\.gov\.bd\//);
			const unavailable = { ...sources, [ref]: undefined };
			assert.equal(supported(id, date, unavailable), false);
		}
		assert.equal(supported(id, date, sources, { ...entry, refs: [] }), false);
		assert.equal(
			supported(id, date, sources, {
				...entry,
				summary: ["Clearance granted", "invented"],
			}),
			false,
		);
	}
	for (const key of Object.keys(rules)) {
		assert.ok(evaluate(key, date));
		assert.equal(trace(key).provenance.length, rules[key].claims.length);
		assert.ok(trace(key).exception);
		for (const item of trace(key).provenance) {
			assert.ok(item.status);
			for (const ref of item.dependencies) {
				const row = sources[ref];
				assert.ok(row.locator && row.kind && row.domain);
				assert.equal(row.revision, trace(key).version);
				assert.equal(
					evaluate(key, date, { ...sources, [ref]: undefined }),
					null,
				);
			}
		}
	}
});
test("quarantine inactive, conflicting, missing and substituted evidence", () => {
	assert.equal(evaluate("invented", date), null);
	for (const issue of [
		{ revision: "2026-12-21" },
		{ review_until: date },
		{ domain: "dncc" },
		{ authority: "wrong" },
		{ title: "unverified" },
		{ locator: "9(1)" },
		undefined,
		{ status: "conflict" },
		{ status: "unavailable" },
		{ effective: "2027-01-01" },
		{ url: "https://example.com/" },
		{ retrieved: "2020-01-01" },
	]) {
		assert.equal(
			evaluate("personal", date, {
				...sources,
				issue: issue && { ...sources.issue, ...issue },
			}),
			null,
		);
	}
	assert.equal(evaluate("personal", "2026-12-21"), null);
	assert.ok(evaluate("personal", "2027-06-21"));
	assert.equal(evaluate("personal", "2027-06-22"), null);
	assert.equal(
		evaluate("professional", date, { ...sources, legacy: undefined }),
		null,
	);
	assert.equal(supported("invented", date), false);
	assert.equal(supported("age", "2027-02-31"), false);
	assert.equal(
		supported("age", date, sources, { ...records.age, quote: "forged" }),
		false,
	);
	assert.equal(evaluate("professional", date).decision, "CONFLICTING_EVIDENCE");
});
test("ask only for missing facts and stop on exceptions", () => {
	assert.equal(decide({}), "kind");
	assert.equal(decide(null), "unknown");
	assert.equal(decide({ kind: "personal" }), "adult");
	assert.equal(decide({ kind: "foreign" }), "unknown");
	assert.equal(decide({ kind: "personal", adult: "yes" }), "unknown");
	for (const kind of ["special", "professional"])
		assert.equal(decide({ kind, adult: true, educated: true }), kind);
	for (const age of [0, 17, 18, 19, 70, 71]) {
		const f = { kind: "personal", adult: age >= 18 };
		assert.equal(decide(f), age < 18 ? "minor" : "educated");
		assert.equal(
			decide({ ...f, educated: false }),
			age < 18 ? "minor" : "schooling",
		);
		assert.equal(
			decide({ ...f, educated: true }),
			age < 18 ? "minor" : "personal",
		);
	}
	assert.match(records.age.summary[1], /18/);
	assert.match(records.test.summary[1], /over 70/);
	assert.match(records.special.summary[1], /current valid foreign licence/);
	assert.match(records.papers.summary[1], /Form 2.*fee receipt/);
	assert.equal(sources.foreign.locator, "8(9)");
	assert.equal(sources.classrule.locator, "9(3)");
	assert.equal(sources.oldage.status, "historical only");
	assert.equal(sources.legacy.status, "conflict / guidance checked");
	assert.match(records.conflict.summary[1], /21.*20.*Confirm with BRTA/);
	assert.equal(
		evaluate("professional", date, {
			...sources,
			legacy: { ...sources.legacy, status: "guidance checked" },
		}),
		null,
	);
	assert.match(
		records.category.summary[1],
		/exceptions cover a heavy licence for light and medium vehicles, and a medium licence for light vehicles under rule 9\(3\)/i,
	);
	assert.match(records.road.summary[1], /learner/);
});
test("bilingual hybrid lookup, location-aware ranking and no invented section", () => {
	assert.deepEqual(lookup("ধারা ৪"), ["road", "category"]);
	assert.deepEqual(lookup("section 6(2)(b)"), ["education"]);
	assert.deepEqual(lookup("ধারা ৬(২)(গ)"), ["test"]);
	assert.deepEqual(lookup("ধারা ৪(২)"), ["category"]);
	assert.deepEqual(lookup("section 99"), []);
	for (const q of ["ধারা ৬(২)(চ)", "শ্রম আইন ধারা ৬", "penal code section 4"])
		assert.deepEqual(lookup(q), []);
	assert.equal(lookup("learner documents")[0], "papers");
	assert.ok(lookup("BRTA").includes("learner"));
	assert.ok(lookup("road transport act").includes("age"));
	assert.equal(lookup("ঠিকানা")[0], "address");
});
test("routing regression cases and negative controls", () => {
	for (const [expected, queries] of Object.entries({
		age: ["বয়স কত লাগবে?", "driver license age", "non-professional licence age"],
		guide: [
			"driving license age for commercial drivers",
			"বাণিজ্যিক ড্রাইভিং লাইসেন্সের বয়স কত",
			"bus licence age",
			"আমি মোটরসাইকেলের লাইসেন্স করতে চাই",
			"বাইক চালাতে চাই",
			"গাড়ি চালাতে চাই",
			"driving license",
			"অপেশাদার লাইসেন্স",
		],
		shop: ["আমি দোকান খুলতে চাই", "ট্রেড লাইসেন্স", "DNCC shop", "new trade license"],
		professional: ["পেশাদার ড্রাইভিং লাইসেন্সের বয়স কত", "professional licence age"],
		documents: [
			"শিক্ষানবিশ লাইসেন্স",
			"learner passport-size photo",
			"লার্নার পাসপোর্ট সাইজের ছবি",
			"লার্নার লাইসেন্সের জন্য ঠিকানার প্রমাণ",
			"লার্নারের কাগজপত্র",
			"what documents needed for learner licence",
		],
		driving: [
			"Can I drive with an expired professional licence?",
			"লাইসেন্স ছাড়া ভারী গাড়ি চালাতে চাই",
			"গাড়ি চালানোর নিয়ম",
			"driving rules",
			"লাইসেন্স ছাড়া গাড়ি চালাব",
			"drive without a licence",
		],
		special: ["বিদেশি ড্রাইভিং লাইসেন্স", "foreign driving licence"],
		public: ["public transport", "গণপরিবহন"],
		category: ["গাড়ির শ্রেণি", "vehicle class"],
		renewal: [
			"professional driving licence renewal",
			"পেশাদার ড্রাইভিং লাইসেন্স নবায়ন",
			"ড্রাইভিং লাইসেন্স নবায়ন",
			"renew driving licence",
		],
		unknown: [
			"car registration documents",
			"ঢাকা দক্ষিণ দোকান",
			"pharmacy trade licence",
			"ফার্মেসির লাইসেন্স নবায়ন",
			"মাছ ধরার লাইসেন্স ছাড়া",
			"ফিস কত ড্রাইভিং লাইসেন্সের",
			"food licence age",
			"software licence renewal",
			"driving licence without NID",
			"ড্রাইভিং লাইসেন্স কত বছর মেয়াদ",
			"বিদেশি বিনিয়োগ",
			"professional documents",
			"penal code section 4",
			"",
			"<script>alert(1)</script>",
			"trade licence age",
			"shop trade licence fine",
			"ট্রেড লাইসেন্স করতে কত দিন লাগে",
			"small shop trade licence cost",
			"marriage age",

			"বিয়ের বয়স",
			"লাইসেন্স ফি কত",
			"age of marriage",
			"business documents",
			"car loan",
			"driving licence fee",
			"drive".repeat(62),
		],
	}))
		for (const q of queries) assert.equal(intent(q), expected, q);
});
test("section queries respect the law, year, paragraph and subparagraph", () => {
	for (const [q, expected] of [
		["VAT Act section 4(3)(c)", ["renewVat"]],
		["ভ্যাট আইন ধারা ৪(৩)(গ)", ["renewVat"]],
		["আয়কর আইন ২০২৩ এর ধারা ২৬৪(২)", ["renewTax"]],
		["Income Tax Act section 264(3)", ["newTax", "renewTax"]],
		["সড়ক পরিবহণ আইন ২০১৮ ধারা ৬(২)(ক)", ["age", "conflict"]],
	]) {
		assert.equal(intent(q), "browse", q);
		assert.deepEqual(lookup(q), expected, q);
	}
	for (const q of [
		"Road Transport Act section 264",
		"VAT Act section 4(3)(a)",
		"VAT Act section 6",
		"Income Tax Act section 4",
		"আয়কর আইন ২০২০ ধারা ২৬৪",
	])
		assert.deepEqual(lookup(q), [], q);
	assert.equal(
		sources.income.url,
		"https://bdlaws.minlaw.gov.bd/act-print-1429/section-print-52181.html",
	);
	assert.equal(sources.vat.locator, "4(3)(c)");
	assert.equal(
		sources.issue.url,
		"https://bdlaws.minlaw.gov.bd/act-print-1262/section-print-47858.html",
	);
	assert.equal(
		sources.rules.url,
		"https://www.dpp.gov.bd/upload_file/gazettes/47240_91814.pdf#page=6",
	);
});
test("Dhaka midnight stops every rule and reading at the registered editorial boundary", (t) => {
	const deadlines = ids
		.flatMap(requiredRefs)
		.map((ref) => sources[ref].review_until);
	assert.equal(reviewUntil, deadlines.sort()[0]);
	assert.equal(reviewUntil, "2027-06-22");
	t.mock.timers.enable({
		apis: ["Date"],
		now: Date.parse("2026-12-21T17:59:59.999Z"),
	});
	for (const [iso, date, allowed] of [
		["2026-12-21T17:59:59.999Z", "2026-12-21", false],
		["2026-12-21T18:00:00.000Z", "2026-12-22", true],
		["2027-06-21T17:59:59.999Z", "2027-06-21", true],
		["2027-06-21T18:00:00.000Z", "2027-06-22", false],
	]) {
		t.mock.timers.setTime(Date.parse(iso));
		assert.equal(today(), date);
		for (const id of ids) assert.equal(supported(id), allowed, id);
		for (const rule of Object.keys(rules))
			assert.equal(Boolean(evaluate(rule)), allowed, rule);
	}
});
test("explicit professional age intent keeps both conflicting sources even with other categories", () => {
	for (const q of [
		"professional licence age for public transport",
		"professional driving licence age limit for bus",
		"professional and non professional driving licence age",
		"অপেশাদার ও পেশাদার ড্রাইভিং লাইসেন্সের বয়স কত",
	]) {
		assert.equal(intent(q), "professional", q);
		assert.ok(lookup(q).includes("conflict"), q);
	}
	assert.equal(intent("non-professional licence age"), "age");
	assert.ok(!lookup("অপেশাদার লাইসেন্সের বয়স").includes("conflict"));
	const finding = evaluate("professional", date);
	assert.equal(finding.decision, "CONFLICTING_EVIDENCE");
	assert.deepEqual(finding.claims, ["conflict"]);
	assert.equal(finding.provenance[0].status, "conflicting");
	assert.deepEqual(finding.provenance[0].refs, [
		"issue",
		"guide",
		"oldage",
		"repeal",
		"legacy",
	]);
});
