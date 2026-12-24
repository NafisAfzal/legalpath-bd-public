import { shopRecords, shopRules, khulnaRecords, khulnaRules } from "./shop.js";
import { sources } from "./registry.js";
export type Pair = readonly [string, string];
export type Ref = keyof typeof sources;
export type Entry = {
	title: Pair;
	summary: Pair;
	refs: Ref[];
	section: string;
	quote?: string;
	aliases: string[];
};
export const records = {
	...shopRecords,
	...khulnaRecords,
	age: {
		title: ["ড্রাইভিং লাইসেন্সের বয়সসীমা", "Minimum driving age for a licence"],
		summary: [
			"অপেশাদার ড্রাইভিং লাইসেন্স পেতে বয়স কমপক্ষে ১৮ বছর হতে হয়।",
			"A non-professional driving licence requires a minimum age of 18.",
		],
		refs: ["issue"],
		section: "6(2)(a)",
		quote: "অপেশাদার ড্রাইভিং লাইসেন্সের ক্ষেত্রে বয়স অন্যূন ১৮",
		aliases: ["বয়স", "কত বছর", "age", "১৮", "minimum", "বয়সসীমা"],
	},
	education: {
		title: ["শিক্ষাগত যোগ্যতা", "Educational qualification"],
		summary: [
			"অন্তত অষ্টম শ্রেণি বা সমমানের পরীক্ষায় পাস করতে হয়।",
			"You must have passed at least class VIII or an equivalent examination.",
		],
		refs: ["issue"],
		section: "6(2)(b)",
		quote: "অন্যূন অষ্টম শ্রেণি বা সমমানের পরীক্ষায় উত্তীর্ণ",
		aliases: ["অষ্টম", "শিক্ষা", "class", "education", "পাস", "৮ম"],
	},
	test: {
		title: ["স্বাস্থ্য ও ড্রাইভিং পরীক্ষা", "Fitness and driving test"],
		summary: [
			"শারীরিক ও মানসিক সক্ষমতা, ড্রাইভিং পরীক্ষায় পাস ও বিধির শর্ত প্রযোজ্য। বয়স ৭০ বছরের বেশি হলে শারীরিক সক্ষমতা নিয়ে বিশেষজ্ঞ চিকিৎসকের মতামতও লাগে।",
			"Fitness, driving assessment and other conditions apply. Applicants over 70 also need a specialist medical opinion on physical fitness.",
		],
		refs: ["issue", "fitness"],
		section: "6(2)(c–e)",
		aliases: ["পরীক্ষা", "test", "fitness", "health", "স্বাস্থ্য"],
	},
	learner: {
		title: ["লার্নারের আবেদন", "Learner application"],
		summary: [
			"প্রথমবারের সাধারণ আবেদনে পরীক্ষার আগে লার্নার নিন। নিজের এনআইডিতে নিবন্ধিত মোবাইল নম্বর দিয়ে বিআরটিএ পোর্টালে অ্যাকাউন্ট খুলুন। বিদেশি লাইসেন্স থাকলে আগে বিশেষ নিয়ম দেখুন।",
			"For a standard first application, obtain a learner licence before testing. Open a BRTA portal account with a mobile number registered to your NID. Check the special route first if you hold a foreign licence.",
		],
		refs: ["pretest", "charter", "foreign"],
		section: "",
		aliases: [
			"লার্নার",
			"learner",
			"শিক্ষানবিশ",
			"আবেদন",
			"apply",
			"বিআরটিএ",
			"brta",
		],
	},
	papers: {
		title: ["লার্নারের কাগজপত্র", "Learner documents"],
		summary: [
			"ফরম ১ বা ইলেকট্রনিক আবেদনে এনআইডির কপি, নিবন্ধিত চিকিৎসকের ফরম ২ সনদ, সাম্প্রতিক পাসপোর্ট সাইজের রঙিন ছবি, বর্তমান ঠিকানার প্রমাণ ও ফি পরিশোধের প্রমাণ দিন।",
			"Use Form 1 or the electronic process. Prepare an NID copy, registered doctor’s Form 2 certificate, recent passport-size colour photo, current address proof and fee receipt.",
		],
		refs: ["rules"],
		section: "",
		aliases: [
			"কাগজ",
			"নথি",
			"ডকুমেন্ট",
			"documents",
			"papers",
			"ছবি",
			"utility",
			"মেডিকেল",
		],
	},
	certificate: {
		title: ["শিক্ষার সনদ ও ঠিকানার প্রমাণ", "Education and address proof"],
		summary: [
			"সেবা সনদে অষ্টম শ্রেণি বা সমমানের পাসের সনদ ও ইউটিলিটি বিলের উল্লেখ আছে। জমা দেওয়ার আগে পোর্টালে সর্বশেষ তালিকা মিলিয়ে নিন।",
			"The charter also lists a class VIII or equivalent pass certificate and a utility bill. Check the live list before filing.",
		],
		refs: ["charter"],
		section: "",
		aliases: ["সনদ", "certificate", "bill"],
	},
	apply: {
		title: ["মূল লাইসেন্সের আবেদন", "Full licence application"],
		summary: [
			"নির্ধারিত ফরম ও পদ্ধতিতে ফি দিয়ে জাতীয় পরিচয়পত্রের সত্যায়িত কপিসহ আবেদন করার কথা আইনে আছে। বর্তমান পদ্ধতি বিআরটিএতে মিলিয়ে নিন।",
			"The Act specifies a prescribed form and procedure, a fee and an attested NID copy. Check the current process with BRTA.",
		],
		refs: ["issue"],
		section: "6(1)",
		aliases: ["জাতীয়", "পরিচয়পত্র", "nid", "form", "ফরম"],
	},
	road: {
		title: ["লাইসেন্স ছাড়া গাড়ি চালানো", "Driving without a licence"],
		summary: [
			"পাবলিক প্লেসে মোটরযান চালাতে বা চালাতে দিতে বৈধ ড্রাইভিং লাইসেন্স বা প্রযোজ্য শিক্ষানবিশ লাইসেন্স লাগবে। মেয়াদোত্তীর্ণ লাইসেন্স চলবে না। লার্নার লাইসেন্সে প্রশিক্ষক, চিহ্ন ও গাড়ির নিয়ন্ত্রণের শর্ত বিধি ৬(১০)-এ দেখুন।",
			"Driving or allowing someone to drive a motor vehicle in public requires a valid licence or applicable learner licence. Expired licences do not suffice. Learners must check instructor, signage and vehicle-control conditions in rule 6(10).",
		],
		refs: ["road", "practice"],
		section: "4(1)",
		aliases: [
			"ছাড়া",
			"মেয়াদোত্তীর্ণ",
			"without",
			"expired",
			"public place",
			"মেয়াদ শেষ",
			"নেই",
		],
	},
	category: {
		title: ["গাড়ির শ্রেণি ও ব্যতিক্রম", "Vehicle classes and exception"],
		summary: [
			"ব্যতিক্রম ছাড়া লাইসেন্সে উল্লেখ করা শ্রেণির বাইরে গাড়ি চালানো নিষিদ্ধ। ভারী লাইসেন্সে হালকা ও মধ্যম, আর বিধি ৯(৩) অনুযায়ী মধ্যম লাইসেন্সে হালকা গাড়ির ব্যতিক্রম আছে। শ্রেণি বিআরটিএতে মিলিয়ে নিন।",
			"Driving outside your licensed class is prohibited unless an exception applies. Exceptions cover a heavy licence for light and medium vehicles, and a medium licence for light vehicles under rule 9(3). Confirm your vehicle class with BRTA.",
		],
		refs: ["road", "classrule"],
		section: "4(2–3)",
		aliases: [
			"ভারী",
			"হালকা",
			"মধ্যম",
			"heavy",
			"light",
			"medium",
			"category",
			"ক্যাটাগরি",
			"গাড়ির শ্রেণি",
			"গাড়ির শ্রেণী",
			"vehicle class",
			"car class",
		],
	},
	transit: {
		title: ["গণপরিবহন চালানোর অনুমতি", "Public transport permission"],
		summary: [
			"গণপরিবহন চালাতে ড্রাইভিং লাইসেন্সের পাশাপাশি কর্তৃপক্ষের অনুমতিপত্র লাগবে। এই অনুমতিপত্র ছাড়া কাউকে গণপরিবহন চালাতেও দেওয়া যাবে না। বিআরটিএতে আবেদনের পদ্ধতি জেনে নিন।",
			"A public transport driver needs a permit in addition to a driving licence. You cannot let someone drive public transport without that permit. Ask BRTA how to apply.",
		],
		refs: ["transit", "permit"],
		section: "5(1–2)",
		aliases: ["গণপরিবহন", "গণপরিবহণ", "public transport", "বাস চালা"],
	},
	renew: {
		title: ["লাইসেন্স নবায়ন", "Licence renewal"],
		summary: [
			"মেয়াদ শেষের আগে নির্ধারিত সময়ে ও পদ্ধতিতে ফি দিয়ে অন্য শর্ত পূরণ করে নবায়নের আবেদন করা যায়। সময়সীমা, দেরির ফি ও ব্যতিক্রম বিধি ১১-এ আছে। পেশাদারের স্বাস্থ্য ও ডোপ টেস্ট রিপোর্টের শর্তসহ হালনাগাদ নির্দেশনা বিআরটিএতে যাচাই করুন।",
			"Apply before expiry within the prescribed period, following the required procedure, paying the fee and meeting the other conditions. Rule 11 covers timing, late fees, exceptions and professional medical and drug test reports. Confirm any current notices with BRTA.",
		],
		refs: ["issue", "renewrule"],
		section: "6(7)",
		aliases: ["নবায়ন", "রিনিউ", "renew", "renewal"],
	},
	address: {
		title: ["লাইসেন্সে ঠিকানা বদল", "Changing a licence address"],
		summary: [
			"লাইসেন্সে থাকা ঠিকানা বদলালে পরিবর্তনের তিন মাসের মধ্যে নির্ধারিত পদ্ধতিতে কর্তৃপক্ষের কাছে আবেদন করতে হয়।",
			"When the address on a licence changes, apply to the authority in the prescribed way within three months of the change.",
		],
		refs: ["issue"],
		section: "6(8)",
		aliases: ["ঠিকানা", "address"],
	},
	special: {
		title: ["বিশেষ পরিস্থিতি", "Special circumstances"],
		summary: [
			"প্রতিবন্ধিতা, প্রতিরক্ষা বাহিনী ও বিদেশি নাগরিকদের আলাদা বিধান আছে। বাংলাদেশির বৈধ হালনাগাদ বিদেশি লাইসেন্স থাকলে বিধি ৮(৯) অনুযায়ী লার্নার লাগে না এবং ব্যবহারিক পরীক্ষা থেকে অব্যাহতি পাওয়া যায়। আপনার নথি ও প্রযোজ্য ধারা বিআরটিএতে যাচাই করুন।",
			"Separate provisions cover disability, defence and foreign nationals. For Bangladeshis with a current valid foreign licence, rule 8(9) waives the learner step and the practical test. Ask BRTA to check your documents and applicable route.",
		],
		refs: ["special", "foreign"],
		section: "7–9",
		aliases: [
			"প্রতিবন্ধী",
			"প্রতিবন্ধিতা",
			"বিদেশি",
			"বিদেশী",
			"সেনাবাহিনী",
			"disability",
			"disabled",
			"foreign",
			"defence",
		],
	},
	conflict: {
		title: [
			"পেশাদার লাইসেন্সের বয়স নিয়ে অমিল",
			"Conflicting professional age guidance",
		],
		summary: [
			"আইন ও বিআরটিএর মূল নির্দেশনায় ন্যূনতম বয়স ২১ বছর। কিন্তু সেবা পোর্টালে লেখা ২০। রহিত অধ্যাদেশে পাবলিক প্লেসে পেশাদার চালকের জন্য ২০ বছরের সীমা ছিল। ২০ বছরে আবেদন করা যাবে ধরে নেবেন না। বিআরটিএতে যাচাই করুন।",
			"The Act and BRTA guide specify 21. The BSP page says 20. A repealed ordinance used 20 for professional driving in public. Do not assume eligibility at 20. Confirm with BRTA.",
		],
		refs: ["issue", "guide", "oldage", "repeal", "legacy"],
		section: "6(2)(a)",
		aliases: ["পেশাদার", "professional", "পেশাদারি"],
	},
} satisfies Record<string, Entry>;
export type Id = keyof typeof records;
export const ids = Object.keys(records) as Id[];
export const getEntry = (id: Id): Entry => records[id];
// A decision describes the exact proposition in the result heading. Source
// checks and caveats belong to the supporting readings, independently.
export type Decision =
	| "ALLOWED"
	| "NOT_ELIGIBLE"
	| "PROHIBITED"
	| "CONDITIONALLY_ALLOWED"
	| "ADDITIONAL_APPROVAL_REQUIRED"
	| "CONFLICTING_EVIDENCE"
	| "INSUFFICIENT_EVIDENCE"
	| "OUT_OF_SCOPE"
	| "BASIC_CONDITIONS_MET"
	| "PREPARATION_GUIDANCE"
	| "GENERAL_RULE"
	| "REFERRAL_REQUIRED";

export const readingDecisions = {
	age: "GENERAL_RULE",
	education: "GENERAL_RULE",
	test: "GENERAL_RULE",
	apply: "GENERAL_RULE",
	address: "GENERAL_RULE",
	category: "GENERAL_RULE",
	road: "PROHIBITED",
	transit: "ADDITIONAL_APPROVAL_REQUIRED",
	renew: "CONDITIONALLY_ALLOWED",
	special: "REFERRAL_REQUIRED",
	conflict: "CONFLICTING_EVIDENCE",
	learner: "PREPARATION_GUIDANCE",
	papers: "PREPARATION_GUIDANCE",
	certificate: "PREPARATION_GUIDANCE",
	kccNew: "PREPARATION_GUIDANCE",
	kccRent: "PREPARATION_GUIDANCE",
	kccOwn: "PREPARATION_GUIDANCE",
	kccRenew: "PREPARATION_GUIDANCE",
	shopId: "PREPARATION_GUIDANCE",
	rent: "PREPARATION_GUIDANCE",
	own: "PREPARATION_GUIDANCE",
	holding: "REFERRAL_REQUIRED",
	issueSteps: "PREPARATION_GUIDANCE",
	shopRenew: "PREPARATION_GUIDANCE",
	newTax: "GENERAL_RULE",
	renewTax: "GENERAL_RULE",
	renewVat: "GENERAL_RULE",
} as const satisfies Record<Id, Decision>;

export type Facts = {
	kind?: "personal" | "professional" | "special";
	adult?: boolean;
	educated?: boolean;
};
export const rules = {
	...shopRules,
	...khulnaRules,
	professional: { decision: readingDecisions.conflict, claims: ["conflict"] },
	special: { decision: readingDecisions.special, claims: ["special"] },
	minor: { decision: "NOT_ELIGIBLE", claims: ["age"] },
	schooling: { decision: "NOT_ELIGIBLE", claims: ["education"] },
	personal: {
		decision: "BASIC_CONDITIONS_MET",
		claims: [
			"age",
			"education",
			"learner",
			"papers",
			"certificate",
			"test",
			"apply",
		],
	},
	documents: {
		decision: "PREPARATION_GUIDANCE",
		claims: ["learner", "papers", "certificate"],
	},
	driving: { decision: readingDecisions.road, claims: ["road", "category"] },
	public: { decision: readingDecisions.transit, claims: ["transit"] },
	renewal: { decision: readingDecisions.renew, claims: ["renew", "road"] },
	lateRenewal: { decision: "REFERRAL_REQUIRED", claims: ["renew", "road"] },
	heavyClass: { decision: "ALLOWED", claims: ["category"] },
} as const satisfies Record<
	string,
	{ decision: Decision; claims: readonly Id[] }
>;
export type Rule = keyof typeof rules;
export function decide(f: Facts): Rule | keyof Facts | "unknown" {
	if (
		!f ||
		typeof f !== "object" ||
		Object.getPrototypeOf(f) !== Object.prototype ||
		Object.keys(f).some((key) => !["adult", "kind", "educated"].includes(key))
	)
		return "unknown";
	if (f.kind === undefined) return "kind";
	if (f.kind === "professional" || f.kind === "special") return f.kind;
	if (f.kind !== "personal") return "unknown";
	if (f.educated !== undefined && typeof f.educated !== "boolean")
		return "unknown";
	if (f.adult === undefined) return "adult";
	if (f.adult === false) return "minor";
	if (f.adult !== true) return "unknown";
	if (f.educated === undefined) return "educated";
	return f.educated === true
		? "personal"
		: f.educated === false
			? "schooling"
			: "unknown";
}
export const today = () =>
	new Date(Date.now() + 6 * 3600000).toISOString().slice(0, 10);
export function clean(q: string) {
	return q
		.normalize("NFC")
		.trim()
		.toLowerCase()
		.replace(/[০-৯]/g, (n) => String(n.charCodeAt(0) - 2534));
}

export const release = "2026-12-22";
const evidence: Record<Id, readonly Ref[]> = {
	kccNew: ["kcc"],
	kccRent: ["kcc"],
	kccOwn: ["kcc"],
	kccRenew: ["kcc"],
	shopId: ["dncc"],
	rent: ["dncc"],
	own: ["dncc"],
	holding: ["dncc"],
	newTax: ["income"],
	issueSteps: ["dncc"],
	shopRenew: ["drenew"],
	renewTax: ["income"],
	renewVat: ["vat"],
	age: ["issue"],
	education: ["issue"],
	test: ["issue", "fitness"],
	learner: ["pretest", "charter", "foreign"],
	papers: ["rules"],
	certificate: ["charter"],
	apply: ["issue"],
	road: ["road", "practice"],
	category: ["road", "classrule"],
	transit: ["transit", "permit"],
	renew: ["issue", "renewrule"],
	address: ["issue"],
	special: ["special", "foreign"],
	conflict: ["issue", "guide", "oldage", "repeal", "legacy"],
};
export const isKhulna = (id: Id | Rule) =>
	Object.hasOwn(khulnaRecords, id) || Object.hasOwn(khulnaRules, id);
export const isShop = (id: Id) =>
	isKhulna(id) || Object.hasOwn(shopRecords, id);
export type Snapshot = Partial<
	Record<Ref, { [K in keyof typeof sources.issue]: string }>
>;
export function requiredRefs(id: Id): Ref[] {
	const required = [...evidence[id]];
	if (id === "shopId" || id === "shopRenew") required.push("northcharter");
	if (id === "papers") required.push("medical", "learnerform");
	if (getEntry(id).section && !isShop(id)) required.push("start");
	if (required.includes("income"))
		required.push("finance", "taxedit", "exclusions");
	if (required.includes("vat")) required.push("vatedit");
	required.push(isKhulna(id) ? "khulna" : isShop(id) ? "portal" : "bsp");
	return required;
}
// The bundled snapshot stops at the first editorial review deadline among
// its dependencies. This is separate from any instrument's effective date.
export const reviewUntil =
	Object.keys(sources)
		.map((key) => key as Ref)
		.map((ref) => sources[ref].review_until)
		.sort()[0] ?? release;
export function withinReview(date = today()) {
	return date >= release && date < reviewUntil;
}
export function isStatutory(id: Id) {
	return evidence[id].some((ref) =>
		["act", "rule"].includes(sources[ref].kind),
	);
}
export function supported(
	id: Id,
	date = today(),
	snapshot: Snapshot = sources,
	entry: Entry = getEntry(id),
) {
	if (
		!entry ||
		typeof id !== "string" ||
		typeof date !== "string" ||
		!snapshot ||
		!Array.isArray(entry.refs) ||
		!Array.isArray(entry.summary) ||
		!Array.isArray(entry.title) ||
		!Object.hasOwn(evidence, id) ||
		!/^\d{4}-\d{2}-\d{2}$/.test(date) ||
		!Number.isFinite(Date.parse(date)) ||
		new Date(date).toISOString().slice(0, 10) !== date ||
		!withinReview(date)
	)
		return false;
	const refs = evidence[id];
	if (
		!refs.length ||
		entry.refs.length !== refs.length ||
		refs.some((ref, i) => entry.refs[i] !== ref) ||
		entry.quote !== getEntry(id).quote ||
		JSON.stringify(entry.title) !== JSON.stringify(getEntry(id).title) ||
		entry.section !== getEntry(id).section ||
		getEntry(id).summary.some((v, i) => entry.summary[i] !== v) ||
		entry.summary.length !== 2
	)
		return false;
	return requiredRefs(id).every((ref) => {
		const row = snapshot[ref],
			original = sources[ref];
		const status =
			ref === "portal" ||
			ref === "bsp" ||
			ref === "medical" ||
			ref === "learnerform" ||
			ref === "khulna"
				? "entry point checked"
				: ref === "dncc" ||
						ref === "drenew" ||
						ref === "northcharter" ||
						ref === "kcc"
					? "guidance checked"
					: ref === "oldage"
						? "historical only"
						: original.status === "gazette checked"
							? "gazette checked"
							: ref === "legacy"
								? "conflict / guidance checked"
								: ref === "guide"
									? "guidance only"
									: ref === "charter"
										? "guidance checked"
										: ref === "start"
											? "index checked"
											: "text checked";
		return (
			!!row &&
			Object.hasOwn(snapshot, ref) &&
			Object.keys(original).every(
				(k) =>
					row[k as keyof typeof original] ===
					original[k as keyof typeof original],
			) &&
			row.status === status &&
			row.url === original.url &&
			row.revision === release &&
			row.retrieved <= date &&
			date < row.review_until &&
			row.effective === original.effective &&
			row.effective <= date
		);
	});
}
const conditions: Record<Rule, [string, string]> = {
	khulnaTenant: [
		"Khulna city ordinary sole retail, new, rented",
		"Paper procedure only. Check current taxes and other permits separately",
	],
	khulnaOwner: [
		"Khulna city ordinary sole retail, new, owned",
		"Paper procedure only. Confirm holding-tax proof",
	],
	khulnaRenewal: [
		"Khulna city ordinary sole retail, renewal",
		"Paper procedure. Changes and transfer documents are conditional",
	],
	tenant: [
		"DNCC ordinary sole retail, new, rented",
		"Unclear premises, special approvals and tax exemptions require confirmation",
	],
	owner: [
		"DNCC ordinary sole retail, new, owned",
		"Unclear premises, special approvals and tax exemptions require confirmation",
	],
	shopRenewal: [
		"DNCC ordinary sole retail, renewal",
		"Check exemptions and orders. No VAT liability determination",
	],
	professional: [
		"professional enquiry",
		"age conflict, no eligibility finding",
	],
	special: ["special route", "no individual evaluation under sections 7–9"],
	minor: ["ordinary non-professional applicant under 18", "full issue only"],
	schooling: [
		"adult non-professional applicant, Class VIII or equivalent not passed",
		"equivalency must be confirmed",
	],
	personal: [
		"adult personal and education passed",
		"no assessment of fitness, testing or other rules",
	],
	documents: ["learner preparation", "confirm current portal list"],
	driving: [
		"public-place motor driving without a valid driving or applicable learner licence",
		"learner conditions and heavy and medium class exceptions",
	],
	public: ["public transport", "check permit procedure"],
	renewal: [
		"application before expiry",
		"prescribed timing, process, fee and other conditions, no renewal guarantee",
	],
	lateRenewal: [
		"renewal after expiry",
		"no individual deadline, fee or exemption decision",
	],
	heavyClass: [
		"valid heavy licence, light or medium vehicle",
		"vehicle class only, other conditions still apply",
	],
};
// Only the guide tests personal conditions. All other routes present
// general rules, preparation guidance or a referral without deciding a case.
const checks: Partial<Record<Rule, readonly Id[]>> = {
	minor: ["age"],
	schooling: ["education"],
	personal: ["age", "education"],
};
export function trace(activity: Rule) {
	const { decision, claims } = rules[activity];
	return {
		id: `BD-${isKhulna(activity) ? "KCC" : Object.hasOwn(shopRules, activity) ? "DNCC" : "DL"}-${activity}`,
		version: release,
		activity,
		condition: conditions[activity][0],
		exception: conditions[activity][1],
		from: release,
		until: reviewUntil,
		decision,
		conditionsChecked: checks[activity] ?? [],
		interpretation: "editorial" as const,
		claims,
		provenance: claims.map((id) => ({
			id,
			section: getEntry(id).section,
			refs: evidence[id],
			sources: evidence[id].map((ref) => ({
				ref,
				kind: sources[ref].kind,
				locator: sources[ref].locator,
				review: sources[ref].status,
			})),
			dependencies: requiredRefs(id),
			status:
				id === "conflict"
					? "conflicting"
					: [
								"holding",
								"newTax",
								"renewTax",
								"renewVat",
								"category",
								"special",
								"test",
							].includes(id)
						? "conditional"
						: "source checked",
		})),
	};
}
export function evaluate(
	activity: Rule,
	date = today(),
	snapshot: Snapshot = sources,
) {
	if (typeof activity !== "string" || !Object.hasOwn(rules, activity))
		return null;
	const rule = trace(activity);
	return rule.claims.length &&
		rule.claims.every((id) => supported(id, date, snapshot))
		? rule
		: null;
}
