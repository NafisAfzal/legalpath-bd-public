import assert from "node:assert/strict";
import { test, beforeEach } from "node:test";
import { createAdapter } from "../dist/adapter.js";

beforeEach((t) => {
	t.mock.timers.enable({
		apis: ["Date"],
		now: Date.parse("2026-12-22T09:00:00Z"),
	});
});
const success = async ({ ids }) => ({ id: ids[0], tokens: 3 });
function sandbox(provider = success, limits = {}) {
	return createAdapter({
		enabled: true,
		provider,
		limits: {
			spendUnits: 1000,
			tokensPerRequest: 10,
			...limits,
		},
	});
}

test("both the feature and spend gate fail closed", async () => {
	let calls = 0;
	const provider = async () => {
		calls++;
	};
	const disabled = createAdapter({ provider, limits: { spendUnits: 1000 } });
	assert.deepEqual(await disabled.select("a", "bn", "documents"), {
		status: "disabled",
	});
	const zero = createAdapter({ enabled: true, provider });
	assert.deepEqual(await zero.select("a", "bn", "documents"), {
		status: "budget",
	});
	assert.throws(() => sandbox(provider, { timeoutMs: -1 }), RangeError);
	assert.equal(calls, 0);
});

test("only supported IDs, locale, budget and deadline reach the provider", async (t) => {
	const seen = [];
	const adapter = sandbox(async (input) => {
		seen.push(input);
		return success(input);
	});
	for (const args of [
		["", "bn", "documents"],
		["person", "es", "documents"],
		["person", "bn", "__proto__"],
		["person", "bn", "private text"],
	])
		assert.deepEqual(await adapter.select(...args), { status: "invalid" });
	assert.deepEqual(await adapter.select("person", "bn", "documents"), {
		status: "ok",
		highlight: "learner",
		assistedLabel: "এআই সহায়তায় নির্বাচিত · AI-assisted selection",
	});
	assert.deepEqual(Object.keys(seen[0]).sort(), [
		"ids",
		"locale",
		"maxTokens",
		"signal",
	]);
	assert.deepEqual(seen[0].ids, ["learner", "papers", "certificate"]);
	assert.equal(Object.isFrozen(seen[0].ids), true);
	assert.equal(seen[0].maxTokens, 10);
	assert.deepEqual(await adapter.select("person", "bn", "documents"), {
		status: "cache",
		highlight: "learner",
		assistedLabel: "এআই সহায়তায় নির্বাচিত · AI-assisted selection",
	});
	assert.equal(
		(await adapter.select("person", "en", "documents")).status,
		"ok",
	);
	assert.equal(adapter.report("person").spent, 6);
	assert.equal(adapter.report("person").requests, 2);
	assert.doesNotMatch(
		JSON.stringify(adapter.report("person")),
		/person|documents|learner/,
	);
	t.mock.timers.tick(366 * 86400000);
	assert.deepEqual(await adapter.select("person", "bn", "documents"), {
		status: "unverified",
	});
	assert.equal(seen.length, 2);
});

test("rate windows, token caps and request quotas are per principal", async (t) => {
	const rate = sandbox(success, { perMinute: 1 });
	assert.equal((await rate.select("a", "bn", "documents")).status, "ok");
	assert.equal((await rate.select("a", "bn", "documents")).status, "limited");
	assert.equal((await rate.select("b", "en", "documents")).status, "ok");
	t.mock.timers.tick(60_000);
	assert.equal((await rate.select("a", "bn", "documents")).status, "cache");
	for (const limits of [{ requestsPerUser: 1 }, { tokensPerUser: 12 }]) {
		const adapter = sandbox(success, limits);
		assert.equal((await adapter.select("a", "bn", "documents")).status, "ok");
		assert.equal(
			(await adapter.select("a", "en", "documents")).status,
			"budget",
		);
		assert.equal((await adapter.select("b", "en", "documents")).status, "ok");
		assert.equal(adapter.report("a").tokens, 3);
	}
});

test("reject invented, off-topic, unmetered and over-budget output", async () => {
	for (const reply of [
		null,
		"legal",
		{ id: "age", tokens: 1 },
		{ id: "invented", tokens: 1 },
		{ id: "learner", tokens: 1, claim: "extra" },
		{ id: "learner", tokens: 11 },
		{ id: "learner", tokens: 0 },
		{ id: "learner", tokens: 0.1 },
		{ id: "learner" },
	]) {
		const adapter = sandbox(async () => reply);
		assert.deepEqual(await adapter.select("a", "bn", "documents"), {
			status: "rejected",
		});
		assert.equal(adapter.report("a").spent, 10);
	}
});

test("reserve in-flight requests, abort on timeout, contain errors", async () => {
	let signal;
	const adapter = sandbox(
		(input) => {
			signal = input.signal;
			return new Promise(() => {});
		},
		{ spendUnits: 10, timeoutMs: 15 },
	);
	const first = adapter.select("a", "bn", "documents");
	assert.equal((await adapter.select("b", "bn", "documents")).status, "budget");
	assert.deepEqual(await first, { status: "timeout" });
	assert.equal(signal.aborted, true);
	assert.equal(adapter.report("a").spent, 10);
	const failed = sandbox(async () => {
		throw new Error("sensitive");
	});
	assert.deepEqual(await failed.select("a", "bn", "documents"), {
		status: "failed",
	});
	assert.doesNotMatch(JSON.stringify(failed.report("a")), /sensitive/);
});
test("cross-domain replies and evidence expiring in flight cannot highlight a claim", async (t) => {
	const swapped = sandbox(async () => ({ id: "age", tokens: 4 }));
	assert.deepEqual(await swapped.select("test", "bn", "tenant"), {
		status: "rejected",
	});
	const stale = sandbox(async ({ ids }) => {
		t.mock.timers.tick(366 * 86400000);
		return { id: ids[0], tokens: 2 };
	});
	assert.deepEqual(await stale.select("test", "en", "shopRenewal"), {
		status: "unverified",
	});
	assert.equal(stale.report("test").spent, 2);
});
test("bounded audit never retains principals or raw provider replies", async () => {
	const adapter = createAdapter();
	for (let i = 0; i < 160; i++)
		await adapter.select("sample_user", "en", "tenant");
	const { events } = adapter.report("sample_user");
	assert.equal(events.length, 128);
	assert.ok(
		events.every((e) => Object.keys(e).sort().join() === "at,status,units"),
	);
});
