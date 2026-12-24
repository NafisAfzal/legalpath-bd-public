import assert from "node:assert/strict";
import { test } from "node:test";
import { ageAnswer } from "../dist/age.js";
import { decide } from "../dist/law.js";

test("the optional date check supplies only the age answer, never a licence clearance", () => {
	for (const [birth, expected, next] of [
		["2026-12-22", "minor", "minor"],
		["2008-12-23", "minor", "minor"],
		["2008-12-22", "adult", "educated"],
		["2008-12-21", "adult", "educated"],
		["1990-12-31", "adult", "educated"],
		["1900-01-01", "adult", "educated"],
	]) {
		const answer = ageAnswer(birth, "2026-12-22");
		assert.equal(answer, expected, birth);
		assert.equal(decide({ kind: "personal", adult: answer === "adult" }), next);
	}
});

test("missing, malformed, impossible and future dates produce no age finding", () => {
	const asOf = "2026-12-22";
	for (const value of [null, undefined, ""])
		assert.equal(ageAnswer(value, asOf), "missing");
	for (const value of [
		0,
		false,
		["2000-01-01"],
		{},
		" ",
		"0020-01-01",
		"2000-2-1",
		"2000-00-31",
		"2000-02-30",
		"2001-02-29",
		"2008-04-31",
		"2008-01-01T00:00:00Z",
		"2008-01-01\n",
		"2026-12-23",
		"2030-01-01",
	])
		assert.equal(ageAnswer(value, asOf), "invalid");
	assert.equal(ageAnswer("2008-10-22", "2026-02-29"), "invalid");
});

test("leap-day uncertainty stays separate from an invalid date and a failed condition", () => {
	assert.equal(ageAnswer("2008-02-29", "2026-02-27"), "minor");
	assert.equal(ageAnswer("2008-02-29", "2026-02-28"), "confirm");
	assert.equal(ageAnswer("2008-02-29", "2026-03-01"), "adult");
	assert.equal(ageAnswer("2008-02-28", "2026-02-28"), "adult");
	assert.equal(ageAnswer("2004-02-29", "2026-02-28"), "adult");
	assert.equal(ageAnswer("2012-02-29", "2026-02-28"), "minor");
});

test("the eighteenth birthday starts at Dhaka midnight regardless of device timezone", (t) => {
	t.mock.timers.enable({
		apis: ["Date"],
		now: Date.parse("2026-12-21T17:59:59.999Z"),
	});
	assert.equal(ageAnswer("2008-12-22"), "minor");
	t.mock.timers.setTime(Date.parse("2026-12-21T18:00:00.000Z"));
	assert.equal(ageAnswer("2008-12-22"), "adult");
});
