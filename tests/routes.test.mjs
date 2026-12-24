import { test } from "node:test";
import assert from "node:assert/strict";
import { routeQuestion, lookup } from "../dist/retrieve.js";
import {
	evaluate,
	supported,
	getEntry,
	isKhulna,
	isShop,
} from "../dist/law.js";
import { sources } from "../dist/registry.js";

test("route real questions to bounded questions, referrals or supported answers", () => {
	for (const [key, queries] of Object.entries({
		shop: [
			"আমি একটা দোকান খুলতে চাই।",
			"ঢাকার বাইরে ট্রেড লাইসেন্স করতে চাই।",
			"আমার ট্রেড লাইসেন্স নবায়ন করতে হবে।",
			"অনলাইনে ট্রেড লাইসেন্স করতে চাই",
			"Dhaka South trade licence",
			"ঢাকা দক্ষিণ দোকান",
			"অনলাইনে খাবার বিক্রি",
		],
		guide: ["আমি মোটরসাইকেল চালানোর লাইসেন্স করতে চাই।", "ড্রাইবিং লাইসেনস করতে চাই"],
		professional: [
			"online professional licence age",
			"পেশাদার লাইসেন্স বয়স অনলাইন",
			"পেশাদার ড্রাইভিং লাইসেন্স করতে চাই।",
			"পেশাদার লাইসেন্সের বয়স কত?",
			"professional licence age",
			"professional licence age for public transport",
		],
		prepare: ["আমার কোন কোন কাগজ লাগবে?", "which documents?"],
		authority: ["আমি বুঝতে পারছি না কোন কর্তৃপক্ষের কাছে যাব।", "which authority"],
		clarify: [
			"ট্রেড লাইসেন্স আর ড্রাইভিং লাইসেন্স",
			"লাইসেন্স",
			"shop or driving licence",
		],
		unknown: [
			"ট্রেড লাইসেন্স করতে কত দিন লাগে",
			"আমার ছেলের স্কুল ভর্তি",
			"school admission",
			"is it important",
			"বিয়ের বয়স",
			"<script>shop</script>",
			"shop".repeat(80),
			"trade licence\0",
		],
	}))
		for (const q of queries)
			assert.deepEqual(routeQuestion(q), { kind: "ordinary", target: key }, q);
	for (const [activity, q] of Object.entries({
		online: "আমি অনলাইনে ব্যবসা শুরু করতে চাই।",
		restaurant: "আমি রেস্টুরেন্ট দিতে চাই।",
		food: "মুদি দোকান খুলব",
		services: "Consultancy business",
		trade: "import goods",
		factory: "কারখানা",
		clinic: "private clinic",
		education: "স্কুল খুলতে চাই",
		other: "ফার্মেসির লাইসেন্স",
	}))
		assert.deepEqual(routeQuestion(q), { kind: "sector", activity }, q);
});
test("library excludes mismatched issuers and topics", () => {
	for (const q of [
		"DSCC trade licence",
		"মুদি দোকান",
		"রেস্টুরেন্ট ট্রেড লাইসেন্স",
		"পাইকগাছা পৌরসভা",
		"চট্টগ্রাম ট্রেড লাইসেন্স",
		"Khulna and Dhaka North shop",
		"ঢাকা দক্ষিণ দোকান",
	])
		assert.deepEqual(lookup(q), [], q);
	assert.ok(lookup("খুলনায় পেশাদার ড্রাইভিং লাইসেন্সের বয়স কত?").includes("conflict"));
	const k = lookup("খুলনার দোকানের কাগজপত্র");
	assert.ok(k.length && k.every(isKhulna));
	const n = lookup("DNCC trade licence");
	assert.ok(n.length && n.every((id) => isShop(id) && !isKhulna(id)));
	assert.ok(!lookup("আমি মোটরসাইকেল চালানোর লাইসেন্স করতে চাই।").some(isShop));
});
test("reject malformed and inherited evidence", () => {
	const day = "2026-12-22";
	for (const key of [["tenant"], null, "toString"])
		assert.equal(evaluate(key, day), null);
	for (const replacement of [null, Object.create(sources)])
		assert.equal(evaluate("tenant", day, replacement), null);
	for (const patch of [
		{ refs: undefined },
		{ refs: [["drenew"]] },
		{ summary: Array(2) },
		{ summary: null },
	])
		assert.equal(
			supported("shopRenew", day, sources, {
				...getEntry("shopRenew"),
				...patch,
			}),
			false,
		);
});
