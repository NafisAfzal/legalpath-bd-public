import { test } from "node:test";
import assert from "node:assert/strict";
import {
	decide,
	evaluate,
	release,
	reviewUntil,
	readingDecisions,
	ids,
	rules,
} from "../dist/law.js";
import { sources } from "../dist/registry.js";
import { routeQuestion } from "../dist/retrieve.js";
import { headlines, explanations } from "../dist/decision.js";
import { ageAnswer } from "../dist/age.js";

test("age and class VIII are individual checks, not a driving prohibition or a clearance", () => {
	for (const [date, educated, rule, decision, section, title] of [
		[
			"2008-12-23",
			true,
			"minor",
			"NOT_ELIGIBLE",
			"6(2)(a)",
			"এই বয়সে লাইসেন্স পাওয়ার যোগ্য নন",
		],
		[
			"2008-12-22",
			false,
			"schooling",
			"NOT_ELIGIBLE",
			"6(2)(b)",
			"শিক্ষাগত যোগ্যতার শর্ত পূরণ করেননি",
		],
		[
			"2008-12-22",
			true,
			"personal",
			"BASIC_CONDITIONS_MET",
			"6(2)(a)",
			"বয়স ও শিক্ষার শর্ত পূরণ করেছেন",
		],
		[
			"1980-02-23",
			true,
			"personal",
			"BASIC_CONDITIONS_MET",
			"6(2)(a)",
			"বয়স ও শিক্ষার শর্ত পূরণ করেছেন",
		],
	]) {
		const age = ageAnswer(date, release);
		assert.ok(["adult", "minor"].includes(age));
		const next = decide({ kind: "personal", adult: age === "adult", educated });
		assert.equal(next, rule);
		const finding = evaluate(next, release);
		assert.equal(finding.decision, decision);
		assert.equal(finding.provenance[0].section, section);
		assert.equal(finding.provenance[0].sources[0].review, "text checked");
		assert.equal(finding.interpretation, "editorial");
		assert.equal(headlines[next][0], title);
	}
	assert.match(explanations.minor[0], /অপেশাদার.*১৮ বছর.*১৮ বছরের কম/);
	assert.doesNotMatch(explanations.minor[0], /নিষিদ্ধ|নিষেধাজ্ঞা/);
	assert.equal(decide({ kind: "personal", educated: true }), "adult");
	assert.equal(
		decide({ kind: "personal", adult: false, educated: 42 }),
		"unknown",
	);
	assert.equal(decide({ kind: "personal", adult: true }), "educated");
	assert.equal(
		decide(Object.create({ kind: "personal", adult: false })),
		"unknown",
	);
	assert.equal(
		decide({ kind: "personal", adult: true, birthDate: "bad" }),
		"unknown",
	);
});

test("each scoped decision requires its own evidence and never survives missing or stale support", () => {
	assert.deepEqual(Object.keys(readingDecisions).sort(), [...ids].sort());
	assert.deepEqual(Object.keys(headlines).sort(), Object.keys(rules).sort());
	for (const [rule, decision, source, expected] of [
		["driving", "PROHIBITED", "road", /পাবলিক প্লেসে মোটরযান চালানো নিষিদ্ধ/],
		["heavyClass", "ALLOWED", "road", /ভারী লাইসেন্সে হালকা ও মধ্যম/],
		["public", "ADDITIONAL_APPROVAL_REQUIRED", "permit", /আলাদা অনুমতিপত্র/],
		["renewal", "CONDITIONALLY_ALLOWED", "renewrule", /মেয়াদ শেষের আগে/],
		["lateRenewal", "REFERRAL_REQUIRED", "renewrule", /মেয়াদ পেরিয়ে/],
		["professional", "CONFLICTING_EVIDENCE", "legacy", /সিদ্ধান্ত দেওয়া যাচ্ছে না/],
		["documents", "PREPARATION_GUIDANCE", "rules", /লার্নারের চেকলিস্ট/],
	]) {
		const finding = evaluate(rule, release);
		assert.equal(finding.decision, decision);
		assert.deepEqual(finding.conditionsChecked, []);
		assert.ok(finding.provenance.some((p) => p.refs.includes(source)));
		assert.match(headlines[rule][0], expected);
		assert.equal(evaluate(rule, reviewUntil), null);
		assert.equal(
			evaluate(rule, release, { ...sources, [source]: undefined }),
			null,
		);
		assert.equal(
			evaluate(rule, release, {
				...sources,
				[source]: { ...sources[source], status: "unavailable" },
			}),
			null,
		);
	}
	assert.equal(sources.permit.locator, "17(1)");
	for (const adult of [true, false, undefined]) {
		const result = evaluate(decide({ kind: "professional", adult }), release);
		assert.equal(result.decision, "CONFLICTING_EVIDENCE");
		assert.equal(result.provenance[0].status, "conflicting");
	}
});

test("routing respects vehicle direction, private land, licence type, expiry and professional age", () => {
	for (const [target, queries] of Object.entries({
		heavyClass: [
			"ভারী লাইসেন্সে হালকা গাড়ি চালানো যাবে?",
			"Can I drive a light vehicle with a heavy licence?",
		],
		category: [
			"হালকা লাইসেন্সে ভারী গাড়ি চালানো যাবে?",
			"Can I drive a heavy vehicle with a light licence?",
			"vehicle class",
		],
		professional: [
			"প্রফেশনাল ড্রাইভিং লাইসেন্সের বয়স কত?",
			"professional licence age",
			"পেশাদার ড্রাইভিং লাইসেন্সের বয়স কত?",
		],
		guide: ["বাসচালক হতে বয়স কত লাগবে?", "ট্যাক্সি চালকের বয়স কত?"],
		age: ["অ-পেশাদার ড্রাইভিং লাইসেন্স পেতে কত বছর লাগে?"],
		renewal: [
			"my driving licence has not expired, can I renew it?",
			"আমার ড্রাইভিং লাইসেন্সের মেয়াদ শেষ হয়নি, নবায়ন করতে চাই।",
			"ড্রাইভিং লাইসেন্সের মেয়াদ শেষের আগে নবায়ন",
		],
		lateRenewal: [
			"ড্রাইভিং লাইসেন্সের মেয়াদ শেষ, নবায়ন করব কীভাবে?",
			"renew my driving licence after it expires",
			"expired driving license renewal",
		],
		unknown: [
			"driving without a licence on private premises",
			"লাইসেন্স ছাড়া নিজের জায়গায় গাড়ি চালানো যাবে?",
			"মোটরযানের ফিটনেস নবায়ন",
			"লার্নার লাইসেন্স নবায়ন",
			"মোটরযানের ট্যাক্স টোকেন নবায়ন",
			"বাস চালানোর অনুমতিপত্র নবায়ন",
			"renew public transport permit",
			"bus route permit renewal",
			"মোটরযানের ফিটনেসের মেয়াদ শেষ",
			"গণপরিবহনের অনুমতিপত্রের মেয়াদ শেষ হয়েছে",
			"my bus pass is expired",
			"Can I drive a car if my licence is not expired?",
			"মেয়াদ শেষের আগে গাড়ি চালানো যাবে কি?",
		],
	})) {
		for (const q of queries) assert.equal(routeQuestion(q).target, target, q);
	}
	assert.notEqual(
		routeQuestion("বৈধ শিক্ষানবিশ লাইসেন্স আছে, মূল ড্রাইভিং লাইসেন্স ছাড়া গাড়ি চালানো যাবে?")
			.target,
		"driving",
	);
});
