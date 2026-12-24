// Publish the approved static package to the existing Cloudflare Pages project.
//
// Modes, all fail-closed:
//   --authorize   manual-dispatch and owner approval only, no network, no secrets
//   --preflight   authorisation, credentials, release manifest, target project and
//                 duplicate state, but never uploads
//   --publish     the same checks, then one Direct Upload and a canonical check
//
// PREFLIGHT_ONLY=true selects a non-publishing dispatch: authorisation still
// requires the owner, refs/heads/main, the exact SHA and the confirmation
// phrase, but not the PAGES_PRODUCTION_ENABLED switch, and publish mode
// refuses outright. Any other PREFLIGHT_ONLY value is rejected.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";

// The release module is imported lazily, only after authorisation. It pulls
// in the compiled package, which does not exist until the rebuild step —
// the early authorise check must work (and refuse cleanly) before that.

export const projectName = "legalpath-bd";
export const publicHost = "legalpath-bd.pages.dev";
export const repository = "NafisAfzal/legalpath-bd";
export const owner = "NafisAfzal";
export const enabledVariable = "PAGES_PRODUCTION_ENABLED";
export const confirmationPhrase = "DEPLOY-LEGALPATH-BD-MAIN";
export const authorisationMessage =
	"Manual authorisation for this production commit is required.";
export const credentialsMessage =
	"Deployment credentials are missing or invalid.";
export const preflightOnlyMessage =
	"Preflight-only mode must never publish.";

const shaPattern = /^[0-9a-f]{40}$/;
const accountPattern = /^[0-9a-f]{32}$/;
const dynamicPaths = [
	"functions",
	"wrangler.toml",
	"wrangler.json",
	"wrangler.jsonc",
];

// Exactly "true" or "false" are accepted. Missing or malformed values fail
// closed so an absent/garbled input can never be read as permission to publish.
export function isPreflightOnly(env) {
	if (env.PREFLIGHT_ONLY === "true") return true;
	if (env.PREFLIGHT_ONLY === "false") return false;
	throw Error(authorisationMessage);
}

// Every condition GitHub can see before a run reaches Cloudflare. Anything the
// runner cannot trust is re-checked here rather than in a silent job condition.
export function assertApproved(env) {
	const preflightOnly = isPreflightOnly(env);
	if (
		env.GITHUB_ACTIONS !== "true" ||
		env.GITHUB_EVENT_NAME !== "workflow_dispatch" ||
		env.GITHUB_REPOSITORY !== repository ||
		env.GITHUB_ACTOR !== owner ||
		env.GITHUB_TRIGGERING_ACTOR !== owner ||
		env.GITHUB_REF !== "refs/heads/main" ||
		(!preflightOnly && env[enabledVariable] !== "true") ||
		env.CONFIRMATION !== confirmationPhrase ||
		!shaPattern.test(env.GITHUB_SHA ?? "") ||
		env.APPROVED_SHA !== env.GITHUB_SHA
	)
		throw Error(authorisationMessage);
}

// Presence and shape only. No value is ever read back, logged or echoed.
export function assertCredentials(env) {
	if (
		!accountPattern.test(env.CLOUDFLARE_ACCOUNT_ID ?? "") ||
		!env.CLOUDFLARE_API_TOKEN?.trim()
	)
		throw Error(credentialsMessage);
}

// The existing project must still be the same Direct Upload target: same name,
// same public host, production branch main and no Git source attached.
export function assertProject(record) {
	if (
		record?.name !== projectName ||
		record.subdomain !== publicHost ||
		record.production_branch !== "main" ||
		record.source
	)
		throw Error(
			"Cloudflare project does not match the existing Direct Upload target.",
		);
}

// A second dispatch for a commit that is already live must not upload again.
export function isAlreadyPublished(record, sha) {
	const canonical = record?.canonical_deployment;
	return Boolean(
		sha &&
			canonical?.environment === "production" &&
			canonical?.latest_stage?.status === "success" &&
			canonical?.deployment_trigger?.metadata?.commit_hash === sha,
	);
}

export async function readProject(env, fetchImpl = fetch) {
	const base = "https://api.cloudflare.com/client/v4/accounts";
	const response = await fetchImpl(
		`${base}/${env.CLOUDFLARE_ACCOUNT_ID}/pages/projects/${projectName}`,
		{
			headers: { Authorization: `Bearer ${env.CLOUDFLARE_API_TOKEN}` },
			redirect: "error",
			signal: AbortSignal.timeout(15000),
		},
	);
	if (!response.ok)
		throw Error(`Pages project lookup returned HTTP ${response.status}.`);
	const data = await response.json();
	if (!data.success)
		throw Error("Cloudflare could not confirm the Pages project.");
	return data.result;
}

// Everything except the upload. Returns the target state so the caller can
// decide whether a publish is still needed.
export async function preflight(
	env,
	{ fetchImpl = fetch, verify } = {},
) {
	assertApproved(env);
	assertCredentials(env);
	if (dynamicPaths.some((path) => existsSync(path)))
		throw Error("Unexpected dynamic configuration in the static release.");
	const checkRelease =
		verify ?? (await import("../../pages.mjs")).verifyRelease;
	checkRelease();
	const record = await readProject(env, fetchImpl);
	assertProject(record);
	return { record, alreadyPublished: isAlreadyPublished(record, env.GITHUB_SHA) };
}

function wranglerEntry(env) {
	if (!env.RUNNER_TEMP) return "";
	return join(
		env.RUNNER_TEMP,
		"pages-wrangler",
		"node_modules",
		"wrangler",
		"bin",
		"wrangler.js",
	);
}

function publish(env) {
	const cli = wranglerEntry(env);
	if (!cli || !existsSync(cli))
		throw Error("Wrangler is not installed in the approved tool location.");
	// Output stays suppressed: nothing from the upload reaches the log.
	const result = spawnSync(
		process.execPath,
		[
			cli,
			"pages",
			"deploy",
			"pages-dist",
			"--project-name",
			projectName,
			"--branch",
			"main",
			"--commit-hash",
			env.GITHUB_SHA,
		],
		{ stdio: "ignore", timeout: 300000 },
	);
	if (result.status !== 0)
		throw Error(
			"Wrangler did not confirm success. Check Pages deployments before retrying.",
		);
}

// Cloudflare must report this exact commit as the canonical production record.
async function confirmPublication(env, fetchImpl = fetch) {
	const record = await readProject(env, fetchImpl);
	if (!isAlreadyPublished(record, env.GITHUB_SHA))
		throw Error(
			"Upload returned success but the production record needs verification in Cloudflare.",
		);
}

// Only messages known to be free of credentials reach the log.
const safePrefixes = [
	authorisationMessage,
	credentialsMessage,
	preflightOnlyMessage,
	"Cloudflare project does not match the existing Direct Upload target.",
	"Pages project lookup returned HTTP ",
	"Cloudflare could not confirm the Pages project.",
	"Unexpected dynamic configuration in the static release.",
	"Release files differ from the reviewed manifest",
	"Refusing an unexpected output entry",
	"Incomplete static package",
	"Unexpected release file type, link or size",
	"Wrangler is not installed in the approved tool location.",
	"Wrangler did not confirm success. Check Pages deployments before retrying.",
	"Upload returned success but the production record needs verification in Cloudflare.",
	"Unsupported deployment mode.",
];
export function safeMessage(error) {
	const message = typeof error?.message === "string" ? error.message : "";
	return safePrefixes.some((prefix) => message.startsWith(prefix))
		? message
		: "Deployment verification failed. Check the manifest and Pages configuration.";
}

export async function main(argv, env = process.env, context = {}) {
	const mode = argv[2] ?? "--publish";
	try {
		if (mode === "--authorize") {
			assertApproved(env);
			console.log(
				`Manual authorisation confirmed for ${env.GITHUB_SHA} on refs/heads/main.`,
			);
			return;
		}
		// Defence in depth: the workflow also skips the publish step in
		// preflight-only mode, but publish mode itself must refuse here,
		// before any request, if that condition is ever bypassed.
		if (mode === "--publish" && isPreflightOnly(env))
			throw Error(preflightOnlyMessage);
		const state = await preflight(env, context);
		if (state.alreadyPublished) {
			console.log(
				`${env.GITHUB_SHA} is already the canonical production deployment. Nothing to publish.`,
			);
			return;
		}
		if (mode === "--preflight") {
			console.log(
				isPreflightOnly(env)
					? "Preflight-only passed: manifest, credentials and target accepted. Nothing was published."
					: "Preflight passed: manifest, credentials and target accepted. Nothing was published.",
			);
			return;
		}
		if (mode !== "--publish") throw Error("Unsupported deployment mode.");
		publish(env);
		await confirmPublication(env, context.fetchImpl);
		console.log(`Cloudflare confirmed https://${publicHost}/ at ${env.GITHUB_SHA}.`);
	} catch (error) {
		console.error(safeMessage(error));
		process.exitCode = 1;
	}
}

if (import.meta.main) await main(process.argv);
