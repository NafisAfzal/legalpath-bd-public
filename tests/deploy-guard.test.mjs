// Safeguard tests for the production publish guard. Nothing here contacts
// Cloudflare or reads a real credential: the guard is exercised through its
// exported checks, stubbed HTTP responses, and a fake Wrangler executable
// whose only job is to record that the publish command was (or was not)
// invoked. The real Wrangler is never run.
import assert from "node:assert/strict";
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import {
	assertApproved,
	assertCredentials,
	assertProject,
	authorisationMessage,
	confirmationPhrase,
	credentialsMessage,
	isAlreadyPublished,
	main,
	preflight,
	publicHost,
	projectName,
	readProject,
	safeMessage,
} from "../.github/scripts/deploy-pages.mjs";

const sha = "0123456789abcdef0123456789abcdef01234567";
const otherSha = "89abcdef0123456789abcdef0123456789abcdef";
const account = "0123456789abcdef0123456789abcdef";
// Assembled at run time so no fixture in the repository looks like a credential.
const token = ["not", "a", "real", "deployment", "token"].join("-");
const approved = {
	GITHUB_ACTIONS: "true",
	GITHUB_EVENT_NAME: "workflow_dispatch",
	GITHUB_REPOSITORY: "NafisAfzal/legalpath-bd",
	GITHUB_ACTOR: "NafisAfzal",
	GITHUB_TRIGGERING_ACTOR: "NafisAfzal",
	GITHUB_REF: "refs/heads/main",
	GITHUB_SHA: sha,
	APPROVED_SHA: sha,
	CONFIRMATION: confirmationPhrase,
	PREFLIGHT_ONLY: "false",
	PAGES_PRODUCTION_ENABLED: "true",
	CLOUDFLARE_ACCOUNT_ID: account,
	CLOUDFLARE_API_TOKEN: token,
};

function projectRecord(overrides = {}) {
	return {
		name: projectName,
		subdomain: publicHost,
		production_branch: "main",
		source: null,
		canonical_deployment: {
			id: "deployment",
			environment: "production",
			latest_stage: { status: "success" },
			deployment_trigger: { metadata: { commit_hash: otherSha } },
		},
		...overrides,
	};
}

function stubFetch(record) {
	const calls = [];
	const fetchImpl = async (url, options) => {
		calls.push({ url, options });
		return {
			ok: true,
			status: 200,
			json: async () => ({ success: true, result: record }),
		};
	};
	return { fetchImpl, calls };
}

const noManifest = () => ({ verified: true });

test("an approved owner dispatch on main passes authorisation and preflight", async () => {
	assert.doesNotThrow(() => assertApproved(approved));
	assert.doesNotThrow(() => assertCredentials(approved));
	const { fetchImpl, calls } = stubFetch(projectRecord());
	const state = await preflight(approved, {
		fetchImpl,
		verify: noManifest,
	});
	assert.equal(state.alreadyPublished, false);
	assert.equal(calls.length, 1);
	assert.match(calls[0].url, new RegExp(`/accounts/${account}/pages/projects/`));
	assert.match(calls[0].url, new RegExp(`${projectName}$`));
});

test("a pull request can never authorise a publish", () => {
	for (const event of ["pull_request", "pull_request_target", "push", "schedule"])
		assert.throws(
			() => assertApproved({ ...approved, GITHUB_EVENT_NAME: event }),
			{ message: authorisationMessage },
		);
});

test("a non-main or pull-request ref is rejected", () => {
	for (const ref of [
		"refs/heads/feature",
		"refs/pull/7/merge",
		"refs/heads/main-copy",
		"refs/tags/v1",
	])
		assert.throws(() => assertApproved({ ...approved, GITHUB_REF: ref }), {
			message: authorisationMessage,
		});
});

test("a mismatched or malformed approved SHA is rejected", () => {
	for (const input of [
		otherSha,
		"",
		sha.slice(0, 39),
		`${sha}0`,
		sha.toUpperCase(),
		undefined,
	])
		assert.throws(
			() => assertApproved({ ...approved, APPROVED_SHA: input }),
			{ message: authorisationMessage },
		);
	assert.throws(
		() =>
			assertApproved({
				...approved,
				GITHUB_SHA: "not-a-sha",
				APPROVED_SHA: "not-a-sha",
			}),
		{ message: authorisationMessage },
	);
});

test("a missing or wrong confirmation phrase is rejected", () => {
	for (const confirmation of [undefined, "", "yes", "deploy", "DEPLOY"])
		assert.throws(
			() => assertApproved({ ...approved, CONFIRMATION: confirmation }),
			{ message: authorisationMessage },
		);
});

test("the production switch, repository and owner are all required", () => {
	for (const env of [
		{ ...approved, PAGES_PRODUCTION_ENABLED: undefined },
		{ ...approved, PAGES_PRODUCTION_ENABLED: "1" },
		{ ...approved, PAGES_PRODUCTION_ENABLED: "TRUE" },
		{ ...approved, GITHUB_REPOSITORY: "someone/legalpath-bd" },
		{ ...approved, GITHUB_ACTOR: "contributor" },
		{ ...approved, GITHUB_TRIGGERING_ACTOR: "contributor" },
		{ ...approved, GITHUB_ACTIONS: undefined },
	])
		assert.throws(() => assertApproved(env), { message: authorisationMessage });
});

test("missing or malformed credentials block the run before any request", async () => {
	for (const env of [
		{ ...approved, CLOUDFLARE_ACCOUNT_ID: undefined },
		{ ...approved, CLOUDFLARE_ACCOUNT_ID: "short" },
		{ ...approved, CLOUDFLARE_API_TOKEN: undefined },
		{ ...approved, CLOUDFLARE_API_TOKEN: "   " },
	]) {
		assert.throws(() => assertCredentials(env), { message: credentialsMessage });
		const { fetchImpl, calls } = stubFetch(projectRecord());
		await assert.rejects(
			preflight(env, { fetchImpl, verify: noManifest }),
			{ message: credentialsMessage },
		);
		assert.equal(calls.length, 0);
		assert.ok(!credentialsMessage.includes(env.CLOUDFLARE_API_TOKEN ?? "\0"));
	}
});

test("the existing Direct Upload project must still match", () => {
	const valid = projectRecord();
	assert.doesNotThrow(() => assertProject(valid));
	for (const record of [
		{ ...valid, name: "another-project" },
		{ ...valid, subdomain: "another-project.pages.dev" },
		{ ...valid, production_branch: "production" },
		{ ...valid, source: { type: "github", config: {} } },
		{},
		null,
	])
		assert.throws(() => assertProject(record), {
			message:
				"Cloudflare project does not match the existing Direct Upload target.",
		});
});

test("an already published commit is detected and not uploaded again", async () => {
	const published = projectRecord({
		canonical_deployment: {
			environment: "production",
			latest_stage: { status: "success" },
			deployment_trigger: { metadata: { commit_hash: sha } },
		},
	});
	assert.equal(isAlreadyPublished(published, sha), true);
	assert.equal(isAlreadyPublished(projectRecord(), sha), false);
	assert.equal(isAlreadyPublished({}, sha), false);
	assert.equal(isAlreadyPublished(published, otherSha), false);
	assert.equal(
		isAlreadyPublished(
			projectRecord({
				canonical_deployment: {
					environment: "production",
					latest_stage: { status: "failure" },
					deployment_trigger: { metadata: { commit_hash: sha } },
				},
			}),
			sha,
		),
		false,
	);
	const { fetchImpl } = stubFetch(published);
	const state = await preflight(approved, { fetchImpl, verify: noManifest });
	assert.equal(state.alreadyPublished, true);
});

test("preflight mode reports success without publishing", async () => {
	const { fetchImpl } = stubFetch(projectRecord());
	const logged = [];
	const original = console.log;
	console.log = (message) => logged.push(String(message));
	try {
		// No RUNNER_TEMP and no Wrangler install: any publish attempt would fail.
		await main(["node", "deploy-pages.mjs", "--preflight"], approved, {
			fetchImpl,
			verify: noManifest,
		});
	} finally {
		console.log = original;
	}
	assert.ok(!process.exitCode, "preflight does not fail the run");
	assert.match(logged.join("\n"), /Nothing was published/);
});

test("a repeated dispatch for a live commit stops before publishing", async () => {
	const { fetchImpl } = stubFetch(
		projectRecord({
			canonical_deployment: {
				environment: "production",
				latest_stage: { status: "success" },
				deployment_trigger: { metadata: { commit_hash: sha } },
			},
		}),
	);
	const logged = [];
	const original = console.log;
	console.log = (message) => logged.push(String(message));
	try {
		await main(["node", "deploy-pages.mjs", "--publish"], approved, {
			fetchImpl,
			verify: noManifest,
		});
	} finally {
		console.log = original;
	}
	assert.ok(!process.exitCode, "a repeated dispatch is not an error");
	assert.match(logged.join("\n"), /already the canonical production deployment/);
});

test("an unauthorised dispatch fails the job instead of publishing", async () => {
	const { calls } = stubFetch(projectRecord());
	const errors = [];
	const original = console.error;
	console.error = (message) => errors.push(String(message));
	try {
		await main(["node", "deploy-pages.mjs", "--publish"], {
			...approved,
			CONFIRMATION: "",
		});
	} finally {
		console.error = original;
	}
	assert.equal(process.exitCode, 1);
	assert.deepEqual(errors, [authorisationMessage]);
	assert.equal(calls.length, 0);
	process.exitCode = 0;
});

test("a failed Cloudflare lookup and an unverifiable record are both refused", async () => {
	await assert.rejects(
		readProject(approved, async () => ({ ok: false, status: 403 })),
		{ message: "Pages project lookup returned HTTP 403." },
	);
	await assert.rejects(
		readProject(approved, async () => ({
			ok: true,
			status: 200,
			json: async () => ({ success: false }),
		})),
		{ message: "Cloudflare could not confirm the Pages project." },
	);
	const { fetchImpl } = stubFetch({ name: "another-project" });
	await assert.rejects(
		preflight(approved, { fetchImpl, verify: noManifest }),
		{
			message:
				"Cloudflare project does not match the existing Direct Upload target.",
		},
	);
});

test("error output never carries a credential or an unknown payload", () => {
	assert.equal(safeMessage(Error(authorisationMessage)), authorisationMessage);
	assert.equal(safeMessage(Error(credentialsMessage)), credentialsMessage);
	assert.equal(
		safeMessage(Error("Pages project lookup returned HTTP 500.")),
		"Pages project lookup returned HTTP 500.",
	);
	assert.equal(
		safeMessage(Error("Preflight-only mode must never publish.")),
		"Preflight-only mode must never publish.",
	);
	for (const error of [
		Error(`request failed with ${token}`),
		Error(`account ${account} rejected`),
		{ message: `Bearer ${token}` },
		null,
	])
		assert.equal(
			safeMessage(error),
			"Deployment verification failed. Check the manifest and Pages configuration.",
		);
});

test("authorisation does not load the compiled package at import time", () => {
	// The authorise step runs before the rebuild, when dist/ does not exist.
	// A static import of the release module would crash the guard before the
	// approval check could refuse cleanly (or pass a valid dispatch).
	const source = readFileSync(".github/scripts/deploy-pages.mjs", "utf8");
	assert.ok(
		!/^import .*pages\.mjs/m.test(source),
		"the release module must not be statically imported",
	);
	assert.match(source, /await import\("\.\.\/\.\.\/pages\.mjs"\)/);
});

// --- Preflight-only mode -------------------------------------------------
// Break caught: a preflight-only dispatch that requires the production
// switch, silently publishes, or accepts a malformed mode value. The fake
// Wrangler below is armed in every case: if publish() ever spawned it, the
// marker file would exist. The positive control proves the marker works.

function fakeWrangler() {
	const root = mkdtempSync(join(tmpdir(), "legalpath-fake-wrangler-"));
	const cliDir = join(root, "pages-wrangler", "node_modules", "wrangler", "bin");
	mkdirSync(cliDir, { recursive: true });
	const marker = join(root, "wrangler-invoked.txt");
	writeFileSync(
		join(cliDir, "wrangler.js"),
		`import { appendFileSync } from "node:fs";\nappendFileSync(${JSON.stringify(marker)}, process.argv.slice(2).join(" "));\n`,
	);
	return {
		env: { RUNNER_TEMP: root },
		marker,
		cleanup: () => rmSync(root, { recursive: true, force: true }),
	};
}

function captureConsole() {
	const logged = [];
	const errors = [];
	const originalLog = console.log;
	const originalError = console.error;
	console.log = (message) => logged.push(String(message));
	console.error = (message) => errors.push(String(message));
	return {
		logged,
		errors,
		restore() {
			console.log = originalLog;
			console.error = originalError;
		},
	};
}

test("preflight-only authorisation does not require the production switch", () => {
	assert.doesNotThrow(() =>
		assertApproved({
			...approved,
			PREFLIGHT_ONLY: "true",
			PAGES_PRODUCTION_ENABLED: undefined,
		}),
	);
	// Publish mode still requires the switch (also covered at main() level).
	assert.throws(
		() =>
			assertApproved({
				...approved,
				PREFLIGHT_ONLY: "false",
				PAGES_PRODUCTION_ENABLED: undefined,
			}),
		{ message: authorisationMessage },
	);
});

test("preflight-only still requires exact SHA, confirmation, main and dispatch event", () => {
	for (const env of [
		{ ...approved, PREFLIGHT_ONLY: "true", APPROVED_SHA: otherSha },
		{ ...approved, PREFLIGHT_ONLY: "true", CONFIRMATION: "yes" },
		{ ...approved, PREFLIGHT_ONLY: "true", GITHUB_REF: "refs/heads/feature" },
		{ ...approved, PREFLIGHT_ONLY: "true", GITHUB_EVENT_NAME: "pull_request" },
		{ ...approved, PREFLIGHT_ONLY: "true", GITHUB_ACTOR: "contributor" },
	])
		assert.throws(() => assertApproved(env), {
			message: authorisationMessage,
		});
});

test("a missing or invalid preflight_only value is rejected even with the switch on", () => {
	for (const value of [undefined, "", "yes", "TRUE", "True", "1", " true "])
		assert.throws(
			() => assertApproved({ ...approved, PREFLIGHT_ONLY: value }),
			{ message: authorisationMessage },
		);
});

test("preflight-only mode completes checks without invoking the publish command", async () => {
	const fake = fakeWrangler();
	const captured = captureConsole();
	process.exitCode = 0;
	try {
		const { fetchImpl, calls } = stubFetch(projectRecord());
		await main(
			["node", "deploy-pages.mjs", "--preflight"],
			{
				...approved,
				...fake.env,
				PREFLIGHT_ONLY: "true",
				PAGES_PRODUCTION_ENABLED: undefined,
			},
			{ fetchImpl, verify: noManifest },
		);
		assert.ok(!process.exitCode, "preflight-only does not fail the run");
		assert.equal(calls.length, 1, "target read happened exactly once");
		assert.equal(existsSync(fake.marker), false, "publish command never ran");
		assert.match(captured.logged.join("\n"), /Preflight-only passed/);
		assert.match(captured.logged.join("\n"), /Nothing was published/);
	} finally {
		captured.restore();
		fake.cleanup();
		process.exitCode = 0;
	}
});

test("publish mode refuses outright in preflight-only configuration, before any request", async () => {
	const fake = fakeWrangler();
	const captured = captureConsole();
	process.exitCode = 0;
	try {
		const { fetchImpl, calls } = stubFetch(projectRecord());
		await main(
			["node", "deploy-pages.mjs", "--publish"],
			{
				...approved,
				...fake.env,
				PREFLIGHT_ONLY: "true",
				PAGES_PRODUCTION_ENABLED: undefined,
			},
			{ fetchImpl, verify: noManifest },
		);
		assert.equal(process.exitCode, 1);
		assert.deepEqual(captured.errors, [
			"Preflight-only mode must never publish.",
		]);
		assert.equal(calls.length, 0, "no Cloudflare request was made");
		assert.equal(existsSync(fake.marker), false, "publish command never ran");
	} finally {
		captured.restore();
		fake.cleanup();
		process.exitCode = 0;
	}
});

test("publish mode without the switch cannot invoke the upload command", async () => {
	const fake = fakeWrangler();
	const captured = captureConsole();
	process.exitCode = 0;
	try {
		const { fetchImpl, calls } = stubFetch(projectRecord());
		await main(
			["node", "deploy-pages.mjs", "--publish"],
			{
				...approved,
				...fake.env,
				PREFLIGHT_ONLY: "false",
				PAGES_PRODUCTION_ENABLED: undefined,
			},
			{ fetchImpl, verify: noManifest },
		);
		assert.equal(process.exitCode, 1);
		assert.deepEqual(captured.errors, [authorisationMessage]);
		assert.equal(calls.length, 0, "no Cloudflare request was made");
		assert.equal(existsSync(fake.marker), false, "publish command never ran");
	} finally {
		captured.restore();
		fake.cleanup();
		process.exitCode = 0;
	}
});

test("positive control: publish mode with the switch invokes the fake upload command", async () => {
	// Proves the marker instrumentation above would catch a real invocation:
	// with every safeguard satisfied, publish() must spawn the fake once.
	const fake = fakeWrangler();
	const captured = captureConsole();
	process.exitCode = 0;
	try {
		const records = [
			projectRecord(),
			projectRecord({
				canonical_deployment: {
					environment: "production",
					latest_stage: { status: "success" },
					deployment_trigger: { metadata: { commit_hash: sha } },
				},
			}),
		];
		let call = 0;
		const fetchImpl = async () => {
			const record = records[Math.min(call, records.length - 1)];
			call += 1;
			return {
				ok: true,
				status: 200,
				json: async () => ({ success: true, result: record }),
			};
		};
		await main(
			["node", "deploy-pages.mjs", "--publish"],
			{ ...approved, ...fake.env, PREFLIGHT_ONLY: "false" },
			{ fetchImpl, verify: noManifest },
		);
		assert.ok(!process.exitCode, "publish control run succeeds");
		assert.equal(call, 2, "preflight read plus post-publish confirmation");
		assert.ok(existsSync(fake.marker), "publish command was invoked");
		assert.match(readFileSync(fake.marker, "utf8"), /pages deploy/);
	} finally {
		captured.restore();
		fake.cleanup();
		process.exitCode = 0;
	}
});
