import { evaluate, type Id, type Rule, rules } from "./law.js";

type Locale = "bn" | "en";
type Limits = {
	perMinute: number;
	requestsPerUser: number;
	tokensPerRequest: number;
	tokensPerUser: number;
	timeoutMs: number;
	spendUnits: number;
};
export type Provider = (input: {
	ids: readonly Id[];
	locale: Locale;
	maxTokens: number;
	signal: AbortSignal;
}) => Promise<unknown>;
type Status =
	| "disabled"
	| "invalid"
	| "unverified"
	| "limited"
	| "budget"
	| "cache"
	| "timeout"
	| "failed"
	| "rejected"
	| "ok";
type Selection = { status: Status; highlight?: Id; assistedLabel?: string };
type Usage = { requests: number; tokens: number; recent: number[] };

// Pilot only. One synthetic spend unit per token. This is never a billing ledger.
// A trusted provider must cap combined input and output before making any call.
export function createAdapter(
	options: {
		enabled?: boolean;
		provider?: Provider;
		limits?: Partial<Limits>;
	} = {},
) {
	const { enabled, provider } = options;
	const limits = {
		perMinute: 5,
		requestsPerUser: 25,
		tokensPerRequest: 128,
		tokensPerUser: 1024,
		timeoutMs: 1500,
		spendUnits: 0,
		...options.limits,
	};
	if (
		Object.values(limits).some(
			(n) => !Number.isSafeInteger(n) || n < 0 || n > 1_000_000,
		) ||
		limits.timeoutMs < 1 ||
		limits.timeoutMs > 30_000 ||
		limits.tokensPerRequest < 1 ||
		limits.tokensPerRequest > 4096 ||
		limits.perMinute > 120
	)
		throw new RangeError("Invalid adapter limits");

	const users = new Map<string, Usage>();
	const cache = new Map<string, Id>();
	const audit: { at: number; status: Status; units: number }[] = [];
	let spent = 0;
	function record(status: Status, units = 0, highlight?: Id): Selection {
		audit.push({ at: Date.now(), status, units });
		if (audit.length > 128) audit.shift();
		return highlight
			? {
					status,
					highlight,
					assistedLabel: "এআই সহায়তায় নির্বাচিত · AI-assisted selection",
				}
			: { status };
	}

	// The local caller supplies an opaque principal. It never leaves this function.
	// A highlight can only emphasize an existing item. Preserve every qualification.
	async function select(
		user: string,
		locale: Locale,
		rule: Rule,
	): Promise<Selection> {
		if (enabled !== true || typeof provider !== "function")
			return record("disabled");
		if (
			typeof user !== "string" ||
			!/^[A-Za-z0-9_-]{1,64}$/.test(user) ||
			(locale !== "bn" && locale !== "en") ||
			typeof rule !== "string" ||
			!Object.hasOwn(rules, rule)
		)
			return record("invalid");
		const decision = evaluate(rule);
		if (!decision) return record("unverified");
		const ids: readonly Id[] = Object.freeze([...decision.claims]);

		const now = Date.now();
		if (!users.has(user) && users.size >= 128) return record("limited");
		const usage: Usage = users.get(user) ?? {
			requests: 0,
			tokens: 0,
			recent: [],
		};
		usage.recent = usage.recent.filter((at) => now - at < 60_000);
		if (usage.recent.length >= limits.perMinute) return record("limited");
		usage.recent.push(now);
		users.set(user, usage);
		const key = [decision.version, locale, rule, ...ids].join("/");
		const prior = cache.get(key);
		if (prior && ids.includes(prior)) return record("cache", 0, prior);

		const maxTokens = limits.tokensPerRequest;
		if (
			usage.requests >= limits.requestsPerUser ||
			usage.tokens + maxTokens > limits.tokensPerUser ||
			spent + maxTokens > limits.spendUnits
		)
			return record("budget");
		// Reserve before yielding. Unknown or malformed settlements keep the full hold.
		usage.requests++;
		usage.tokens += maxTokens;
		spent += maxTokens;
		const controller = new AbortController();
		let timer: ReturnType<typeof setTimeout> | undefined;
		try {
			const deadline = new Promise<never>((_, reject) => {
				timer = setTimeout(() => {
					controller.abort();
					reject(new Error("Deadline"));
				}, limits.timeoutMs);
			});
			const reply = await Promise.race([
				provider({ ids, locale, maxTokens, signal: controller.signal }),
				deadline,
			]);
			if (controller.signal.aborted) return record("timeout", maxTokens);
			if (
				!reply ||
				typeof reply !== "object" ||
				!Object.hasOwn(reply, "id") ||
				!Object.hasOwn(reply, "tokens") ||
				Object.keys(reply).length !== 2
			)
				return record("rejected", maxTokens);
			const { id, tokens } = reply as { id: Id; tokens: number };
			if (
				!ids.includes(id) ||
				!Number.isSafeInteger(tokens) ||
				tokens < 1 ||
				tokens > maxTokens
			)
				return record("rejected", maxTokens);
			spent -= maxTokens - tokens;
			usage.tokens -= maxTokens - tokens;
			if (evaluate(rule)?.version !== decision.version)
				return record("unverified", tokens);
			cache.set(key, id);
			return record("ok", tokens, id);
		} catch {
			return record(
				controller.signal.aborted ? "timeout" : "failed",
				maxTokens,
			);
		} finally {
			clearTimeout(timer);
		}
	}
	return {
		select,
		report(user: string) {
			const usage = users.get(user);
			return {
				spent,
				requests: usage?.requests ?? 0,
				tokens: usage?.tokens ?? 0,
				events: audit.map((event) => ({ ...event })),
			};
		},
	};
}
