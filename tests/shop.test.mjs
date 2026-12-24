import assert from "node:assert/strict";
import test from "node:test";
import { decideShop } from "../dist/shop.js";
import { evaluate, trace } from "../dist/law.js";
import { intent } from "../dist/retrieve.js";
import { sources } from "../dist/registry.js";
const day = "2026-12-22";
const base = { zone: "north", scope: "ordinary" };
test("location and shop scope are affirmative gates", () => {
	assert.equal(decideShop({}), "zone");
	for (const zone of ["outside", "unclear", "south", null, 0])
		assert.equal(decideShop({ ...base, zone, task: "renew" }), "unknown");
	assert.equal(decideShop({ zone: "north" }), "scope");
	for (const scope of ["other", "unclear", "factory", false])
		assert.equal(decideShop({ ...base, scope, task: "new" }), "unknown");
	assert.equal(decideShop(base), "task");
	assert.equal(decideShop({ ...base, task: "unclear" }), "unknown");
	assert.equal(decideShop({ ...base, task: "new" }), "premises");
	assert.equal(
		decideShop({ ...base, task: "new", premises: "unclear" }),
		"unknown",
	);
});
test("each branch selects only its own evidence", () => {
	for (const [premises, key, expected] of [
		["owned", "owner", "own"],
		["rented", "tenant", "rent"],
	]) {
		assert.equal(decideShop({ ...base, task: "new", premises }), key);
		assert.deepEqual(evaluate(key, day).claims, [
			"shopId",
			expected,
			"holding",
			"newTax",
			"issueSteps",
		]);
		assert.equal(evaluate(key, day, { ...sources, finance: undefined }), null);
		assert.equal(evaluate(key, day, { ...sources, dncc: undefined }), null);
		assert.ok(evaluate(key, day, { ...sources, start: undefined }));
	}
	assert.equal(decideShop({ ...base, task: "renew" }), "shopRenewal");
	assert.deepEqual(trace("shopRenewal").claims, [
		"shopRenew",
		"renewTax",
		"renewVat",
	]);
	assert.equal(
		evaluate("shopRenewal", day, {
			...sources,
			vat: { ...sources.vat, status: "superseded" },
		}),
		null,
	);
	assert.ok(evaluate("personal", day, { ...sources, vat: undefined }));
});
test("no cross-domain determination for ambiguous, unrelated or malicious inputs", () => {
	for (const q of [
		"driving shop trade licence",
		"trade licence age",
		"trade licence fees",
		"food shop trade licence",
		"ওষুধের দোকান খুলতে চাই",
		"খাবারের দোকান খুলতে চাই",
		"partnership shop",
		"limited company shop",
		"software licence renewal",
		"ট্রেড লাইসেন্স আর ড্রাইভিং লাইসেন্স",
		"trade licence\u0000",
		"shop".repeat(90),
	])
		assert.equal(intent(q), "unknown", q);
});
