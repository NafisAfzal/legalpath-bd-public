// Static review of the CI/CD definition. These assertions hold the safety
// properties that a code reviewer must never have to re-check by hand.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const workflowPath = ".github/workflows/pages.yml";
const workflow = readFileSync(workflowPath, "utf8");
const packageJson = JSON.parse(readFileSync("package.json", "utf8"));

const verifyStart = workflow.indexOf("\n  verify:\n");
const deployStart = workflow.indexOf("\n  deploy:\n");
const verifyJob = workflow.slice(verifyStart, deployStart);
const deployJob = workflow.slice(deployStart);

test("the workflow reads as two jobs in a fixed order", () => {
	assert.ok(verifyStart > 0, "a verify job is defined");
	assert.ok(deployStart > verifyStart, "the deploy job follows verify");
	assert.ok(deployJob.length > 0);
});

test("continuous integration runs on pull requests and on main", () => {
	assert.match(workflow, /^on:\r?\n {2}pull_request:\r?\n {4}branches: \[main\]/m);
	assert.match(workflow, /^ {2}push:\r?\n {4}branches: \[main\]/m);
	assert.match(workflow, /^ {2}workflow_dispatch:/m);
	assert.match(verifyJob, /npm ci --ignore-scripts/);
	for (const step of [
		"npm audit --audit-level=low",
		"npm run typecheck",
		"npm run lint",
		"npm test",
		"npm run build:pages",
		"npm run browser",
		"npm run check:pages",
	])
		assert.ok(verifyJob.includes(step), `CI runs ${step}`);
	assert.ok(verifyJob.includes("gitleaks"), "CI scans for committed secrets");
	assert.ok(
		verifyJob.includes(
			"551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb",
		),
		"the scanner download is pinned by digest",
	);
	assert.match(
		verifyJob,
		/actions\/upload-artifact@[0-9a-f]{40}[^\n]*\n(?:.*\n)*?.*path: \|/,
		"the verified package is uploaded as an artifact",
	);
	assert.match(verifyJob, /name: pages-dist-\$\{\{ github\.sha \}\}/);
});

test("the application build runs before the unit tests that import dist", () => {
	const buildIndex = verifyJob.indexOf("run: npm run build\n");
	const testIndex = verifyJob.indexOf("run: npm test\n");
	assert.ok(buildIndex > 0, "CI builds the application");
	assert.ok(
		testIndex > buildIndex,
		"unit tests import the built dist package, so the build must come first",
	);
});

test("the default token permission stays read-only", () => {
	assert.match(workflow, /^permissions:\r?\n {2}contents: read$/m);
	assert.ok(!/permissions:\s*write/.test(workflow));
});

test("the CI job never sees a Cloudflare credential", () => {
	assert.ok(!verifyJob.includes("secrets."), "no secrets in the CI job");
	assert.ok(!verifyJob.includes("CLOUDFLARE_API_TOKEN"));
	assert.ok(!verifyJob.includes("deploy-pages.mjs"));
});

test("production publishing needs a manual dispatch after CI", () => {
	assert.match(deployJob, /needs: verify/);
	assert.match(deployJob, /if: github\.event_name == 'workflow_dispatch'/);
	assert.ok(
		!/if:.*(?:push|pull_request)/.test(deployJob),
		"no push or pull request condition can reach the publish job",
	);
	assert.match(deployJob, /environment:\r?\n {6}name: production/);
	assert.match(deployJob, /url: https:\/\/legalpath-bd\.pages\.dev\//);
});

test("a second production publish cannot overlap the first", () => {
	assert.match(deployJob, /concurrency:\r?\n {6}group: legalpath-bd-production/);
	assert.match(deployJob, /cancel-in-progress: false/);
});

test("the dispatch takes an exact SHA and an explicit confirmation", () => {
	assert.match(workflow, /approved_sha:\r?\n {8}description: [^\n]*\r?\n {8}required: true/);
	assert.match(workflow, /confirmation:\r?\n {8}description: [^\n]*\r?\n {8}required: true/);
	assert.match(deployJob, /APPROVED_SHA: \$\{\{ inputs\.approved_sha \}\}/);
	assert.match(deployJob, /CONFIRMATION: \$\{\{ inputs\.confirmation \}\}/);
	assert.match(
		deployJob,
		/PAGES_PRODUCTION_ENABLED: \$\{\{ vars\.PAGES_PRODUCTION_ENABLED \}\}/,
	);
});

test("preflight runs before the only step that can upload", () => {
	const preflightIndex = deployJob.indexOf(
		"node .github/scripts/deploy-pages.mjs --preflight",
	);
	const publishIndex = deployJob.indexOf(
		"\n        run: node .github/scripts/deploy-pages.mjs\n",
	);
	assert.ok(preflightIndex > 0, "a preflight step exists");
	assert.ok(publishIndex > preflightIndex, "preflight precedes the publish step");
	assert.match(deployJob, /node .github\/scripts\/deploy-pages\.mjs --authorize/);
	// Exactly one step invokes Wrangler, and only through the guard script.
	assert.equal(deployJob.split("deploy-pages.mjs").length - 1, 3);
	assert.ok(!deployJob.includes("wrangler pages deploy"));
});

test("credentials are injected per step and never printed", () => {
	const secretLines = deployJob
		.split(/\r?\n/)
		.filter((line) => line.includes("secrets."));
	// Escaped on purpose: these are GitHub expressions, not JS templates.
	const secretEnv = (name) => `${name}: \${{ secrets.${name} }}`;
	assert.deepEqual(
		secretLines.map((line) => line.trim()),
		[
			secretEnv("CLOUDFLARE_ACCOUNT_ID"),
			secretEnv("CLOUDFLARE_API_TOKEN"),
			secretEnv("CLOUDFLARE_ACCOUNT_ID"),
			secretEnv("CLOUDFLARE_API_TOKEN"),
		],
	);
	for (const line of workflow.split(/\r?\n/))
		assert.ok(
			!/run:.*\$\{\{ *secrets\./.test(line),
			"a secret must never appear inside a run command",
		);
});

test("every action is pinned to a full commit SHA", () => {
	const pins = workflow.match(/uses: \S+/g) ?? [];
	assert.ok(pins.length >= 3);
	for (const pin of pins)
		assert.match(
			pin,
			/^uses: [\w.-]+\/[\w.-]+@[0-9a-f]{40}$/,
			`unpinned action ${pin}`,
		);
});

test("pinned actions and Node match the verified toolchain", () => {
	const node = /NODE_VERSION: "([\d.]+)"/.exec(workflow);
	assert.ok(node, "the workflow pins a Node version");
	assert.equal(node[1], "24.14.1");
	assert.ok(packageJson.engines.node.includes(node[1]));
	for (const pin of [
		"actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1",
		"actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce",
	])
		assert.ok(workflow.includes(pin));
});

test("the release guard is committed beside the workflow", () => {
	const guard = readFileSync(".github/scripts/deploy-pages.mjs", "utf8");
	for (const guardName of [
		"assertApproved",
		"assertCredentials",
		"assertProject",
		"isAlreadyPublished",
	])
		assert.ok(guard.includes(`export function ${guardName}`));
	assert.ok(!/console\.log\([^)]*(?:API_TOKEN|ACCOUNT_ID)/.test(guard));
});

test("preflight_only is an optional boolean dispatch input defaulting to publish mode", () => {
	assert.match(
		workflow,
		/preflight_only:\r?\n {8}description: [^\n]*\r?\n {8}required: false\r?\n {8}type: boolean\r?\n {8}default: false/,
	);
});

test("every deploy step receives the preflight_only mode", () => {
	const lines = deployJob
		.split(/\r?\n/)
		.map((line) => line.trim())
		.filter((line) => line.startsWith("PREFLIGHT_ONLY:"));
	// Escaped on purpose: this is a GitHub expression, not a JS template.
	const expected = `PREFLIGHT_ONLY: \${{ inputs.preflight_only }}`;
	assert.deepEqual(lines, [expected, expected, expected]);
});

test("the publish step is skipped in preflight-only mode and only then", () => {
	const publishStart = deployJob.indexOf(
		"\n      - name: Publish to the existing Pages project",
	);
	assert.ok(publishStart > 0, "a publish step exists");
	const publishStep = deployJob.slice(publishStart);
	assert.match(publishStep, /if: \$\{\{ !inputs\.preflight_only \}\}/);
	// The preflight step must remain unconditional within the dispatch job:
	// its own guard script re-checks authorisation, so nothing is skipped
	// silently on the way to a decision.
	const preflightStart = deployJob.indexOf(
		"\n      - name: Preflight the Cloudflare target without publishing",
	);
	const preflightStep = deployJob.slice(preflightStart, publishStart);
	assert.ok(
		!/^\s+if:/m.test(preflightStep),
		"preflight step has no condition that could skip it silently",
	);
});
