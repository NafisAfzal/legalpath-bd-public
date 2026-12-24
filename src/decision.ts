import type { Decision, Id, Pair, Rule } from "./law.js";
import { el, icon } from "./ui.js";

// The label describes the scope of the heading. Neither a checked source
// nor a completed checklist can promote a result to an approval.
const states = {
	NOT_ELIGIBLE: [
		"unmet",
		"negative",
		"অপেশাদার লাইসেন্স · শর্ত পূরণ হয়নি",
		"Non-professional licence · Unmet condition",
	],
	PROHIBITED: ["stop", "negative", "আইনে নিষিদ্ধ", "Prohibited by law"],
	ALLOWED: [
		"check",
		"positive",
		"অনুমতি আছে · শুধু গাড়ির শ্রেণির ক্ষেত্রে",
		"Allowed · Vehicle class only",
	],
	CONDITIONALLY_ALLOWED: [
		"list",
		"caution",
		"শর্তসাপেক্ষে আবেদন করা যায়",
		"Application allowed with conditions",
	],
	ADDITIONAL_APPROVAL_REQUIRED: [
		"file",
		"caution",
		"অতিরিক্ত অনুমতি প্রয়োজন",
		"Additional permission required",
	],
	CONFLICTING_EVIDENCE: [
		"warning",
		"caution",
		"সরকারি তথ্যে অমিল",
		"Official sources disagree",
	],
	INSUFFICIENT_EVIDENCE: [
		"info",
		"neutral",
		"সিদ্ধান্ত দেওয়ার মতো তথ্য নেই",
		"Insufficient information",
	],
	OUT_OF_SCOPE: ["info", "neutral", "সেবার পরিধির বাইরে", "Outside this guide"],
	BASIC_CONDITIONS_MET: [
		"check",
		"positive",
		"অপেশাদার লাইসেন্স · প্রাথমিক যাচাই",
		"Non-professional licence · Initial check",
	],
	PREPARATION_GUIDANCE: [
		"list",
		"guide",
		"আবেদনের প্রস্তুতি",
		"Application preparation",
	],
	GENERAL_RULE: ["law", "guide", "সাধারণ নিয়ম", "General rule"],
	REFERRAL_REQUIRED: [
		"info",
		"neutral",
		"দপ্তরে যাচাই করুন",
		"Check with the authority",
	],
} as const satisfies Record<
	Decision,
	[Parameters<typeof icon>[0], string, string, string]
>;

export function decisionHeading(
	decision: Decision,
	title: string,
	en: boolean,
) {
	const [glyph, tone, bn, english] = states[decision];
	const box = el("div", "decision");
	box.dataset.decision = decision;
	box.dataset.tone = tone;
	const label = el("div", tone === "neutral" ? "signal unknown" : "signal");
	label.append(icon(glyph, 21), el("span", "", en ? english : bn));
	box.append(label, el("h1", "", title));
	return box;
}

export const headlines = {
	khulnaTenant: [
		"খুলনায় ভাড়া দোকানের নতুন লাইসেন্স",
		"Khulna · New licence for a rented shop",
	],
	khulnaOwner: [
		"খুলনায় নিজস্ব দোকানের নতুন লাইসেন্স",
		"Khulna · New licence for owned premises",
	],
	khulnaRenewal: ["খুলনায় ট্রেড লাইসেন্স নবায়ন", "Khulna · Trade licence renewal"],
	tenant: ["ভাড়া দোকান · নতুন ট্রেড লাইসেন্স", "Rented shop · New trade licence"],
	owner: ["নিজস্ব দোকান · নতুন ট্রেড লাইসেন্স", "Owned shop · New trade licence"],
	shopRenewal: ["দোকানের ট্রেড লাইসেন্স নবায়ন", "Shop trade licence renewal"],
	minor: ["এই বয়সে লাইসেন্স পাওয়ার যোগ্য নন", "You are too young for this licence"],
	schooling: [
		"শিক্ষাগত যোগ্যতার শর্ত পূরণ করেননি",
		"You do not meet the education requirement",
	],
	personal: [
		"বয়স ও শিক্ষার শর্ত পূরণ করেছেন",
		"You meet the age and education requirements",
	],
	professional: [
		"পেশাদার লাইসেন্সের বয়স নিয়ে সিদ্ধান্ত দেওয়া যাচ্ছে না",
		"We cannot confirm your professional licence age eligibility",
	],
	special: [
		"আপনার ক্ষেত্রে আলাদা নিয়ম যাচাই করতে হবে",
		"Your situation needs a separate check",
	],
	documents: ["লার্নারের চেকলিস্ট", "Learner checklist"],
	driving: [
		"বৈধ ড্রাইভিং বা লার্নার লাইসেন্স ছাড়া পাবলিক প্লেসে মোটরযান চালানো নিষিদ্ধ",
		"Driving a motor vehicle in public without a valid driving or applicable learner licence is prohibited",
	],
	renewal: [
		"মেয়াদ শেষের আগে নবায়নের আবেদন করা যায়",
		"You can apply for renewal before expiry",
	],
	lateRenewal: [
		"মেয়াদ পেরিয়ে গেলে নবায়নের নিয়ম বিআরটিএতে জেনে নিন",
		"Check late renewal requirements with BRTA",
	],
	heavyClass: [
		"ভারী লাইসেন্সে হালকা ও মধ্যম গাড়ি চালানো যায়",
		"A heavy vehicle licence covers light and medium vehicles",
	],
	public: [
		"গণপরিবহন চালাতে আলাদা অনুমতিপত্র লাগবে",
		"Public transport drivers need a separate permit",
	],
} satisfies Record<Rule, Pair>;

export const readingHeadlines: Partial<Record<Id, Pair>> = {
	conflict: headlines.professional,
	road: headlines.driving,
	transit: headlines.public,
	renew: headlines.renewal,
	age: [
		"অপেশাদার লাইসেন্সের ন্যূনতম বয়স ১৮ বছর",
		"Minimum age for a non-professional licence is 18",
	],
	education: [
		"অষ্টম শ্রেণি বা সমমানের পরীক্ষায় পাস করতে হবে",
		"Class VIII or an equivalent pass is required",
	],
	category: [
		"গাড়ির শ্রেণি অনুযায়ী কোন নিয়ম প্রযোজ্য?",
		"Which vehicle classes does a licence cover?",
	],
	address: [
		"ঠিকানা বদলালে তিন মাসের মধ্যে আবেদন করতে হবে",
		"Apply within three months of an address change",
	],
};

// Each of these replaces the generic summary for the first cited claim only.
export const explanations: Partial<Record<Rule, Pair>> = {
	minor: [
		"অপেশাদার ড্রাইভিং লাইসেন্সের ন্যূনতম বয়স ১৮ বছর। আপনার দেওয়া তথ্য অনুযায়ী আপনার বয়স ১৮ বছরের কম।",
		"The minimum age for a non-professional driving licence is 18. Your answer puts you below that age.",
	],
	schooling: [
		"অপেশাদার ড্রাইভিং লাইসেন্স পেতে অন্তত অষ্টম শ্রেণি বা সমমানের পরীক্ষায় পাস করতে হয়। আপনি জানিয়েছেন, এই পরীক্ষায় পাস করেননি।",
		"A non-professional licence requires a pass in class VIII or an equivalent examination. You said you have not passed either.",
	],
	heavyClass: [
		"আইনে ভারী গাড়ির বৈধ লাইসেন্সধারীদের জন্য এই ব্যতিক্রম আছে। এটি শুধু গাড়ির শ্রেণির নিয়ম। অন্য শর্তগুলোও মানতে হবে।",
		"The Act makes this exception for valid heavy vehicle licences. It covers vehicle class only. Other requirements still apply.",
	],
	lateRenewal: [
		"বিধি ১১-তে দেরির ফি ও ব্যতিক্রম আছে। আপনার সময়সীমা বা ফি এখানে নির্ধারণ করা যাচ্ছে না। লাইসেন্সের মেয়াদ শেষের তারিখ জানিয়ে বিআরটিএতে যাচাই করুন।",
		"Rule 11 covers late fees and exceptions. We cannot determine your deadline or fee. Give BRTA your expiry date and check the procedure.",
	],
};

export const nextSteps: Partial<Record<Rule, Pair>> = {
	minor: [
		"১৮ বছর পূর্ণ হলে শিক্ষাগত যোগ্যতা ও বাকি শর্তগুলো মিলিয়ে নিন।",
		"Check education and the remaining conditions when you turn 18.",
	],
	schooling: [
		"সমমানের সনদ থাকলে বিআরটিএতে দেখিয়ে নিশ্চিত করুন।",
		"If you hold another qualification, ask BRTA whether it counts as equivalent.",
	],
	heavyClass: [
		"চালানোর আগে লাইসেন্সের মেয়াদ ও গাড়ির শ্রেণি মিলিয়ে নিন।",
		"Check the licence expiry and vehicle classification before driving.",
	],
};
