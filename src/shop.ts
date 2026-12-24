import type { Entry, Pair } from "./law.js";
export const khulnaRecords = {
	kccNew: {
		title: ["খুলনায় নতুন লাইসেন্সের কাগজপত্র", "Khulna application papers"],
		summary: [
			"খুলনা সিটি কর্পোরেশনে সরাসরি আবেদনের জন্য তথ্যসেবা কেন্দ্র থেকে ফরম নিন। এনআইডির কপি, দুই কপি পাসপোর্ট সাইজের ছবি ও ব্যবসা প্রতিষ্ঠানের ছবি প্রস্তুত রাখুন।",
			"For a paper application, get the form from KCC’s information service centre. Prepare an NID copy, two passport-size photos and a photo of the business premises.",
		],
		refs: ["kcc"],
		section: "",
		aliases: ["খুলনা", "খুলনা সিটি", "KCC", "Khulna"],
	},
	kccRent: {
		title: ["খুলনায় ভাড়া দোকানের প্রমাণ", "Khulna rental evidence"],
		summary: [
			"ভাড়া দোকানের ক্ষেত্রে সরাসরি আবেদনে ভাড়ার চুক্তিপত্রের কপির উল্লেখ আছে।",
			"For a rented shop the paper list includes a copy of the rental agreement.",
		],
		refs: ["kcc"],
		section: "",
		aliases: ["ভাড়ার চুক্তি", "rent"],
	},
	kccOwn: {
		title: ["খুলনায় নিজস্ব দোকানের প্রমাণ", "Khulna owner evidence"],
		summary: [
			"নিজস্ব জায়গা হলে সরাসরি আবেদনের জন্য হালনাগাদ হোল্ডিং করের কপি প্রস্তুত রাখুন।",
			"For your own premises, prepare a copy of current holding-tax evidence for the paper route.",
		],
		refs: ["kcc"],
		section: "",
		aliases: ["হোল্ডিং কর", "holding tax"],
	},
	kccRenew: {
		title: ["খুলনায় ট্রেড লাইসেন্স নবায়ন", "Khulna trade licence renewal"],
		summary: [
			"আগের লাইসেন্সের কপি রাখুন। পরিবর্তন থাকলে আবেদন আর মালিকানা বদলালে হলফনামার কথা সনদে আছে। লাইসেন্স বাণিজ্য শাখায় মিলিয়ে নিন।",
			"Prepare a copy of the previous licence. The charter mentions an application for changes and an affidavit for an ownership change. Confirm with the commercial licence branch.",
		],
		refs: ["kcc"],
		section: "",
		aliases: ["খুলনায় নবায়ন", "khulna renewal"],
	},
} satisfies Record<string, Entry>;
export const shopRecords = {
	shopId: {
		title: ["মালিকের কাগজপত্র", "Owner documents"],
		summary: [
			"ডিএনসিসির নতুন আবেদনে মালিকের ছবি, এনআইডির কপি, অনাপত্তি সনদ ও মূলধনের প্রমাণ প্রস্তুত রাখুন। অনাপত্তি সনদ কার কাছ থেকে নেবেন তা রাজস্ব বিভাগে নিশ্চিত করুন।",
			"For new DNCC applications, prepare the owner’s photo, NID copy, no-objection certificate and proof of capital. Ask Revenue who must issue the certificate.",
		],
		refs: ["dncc"],
		section: "",
		aliases: [
			"trade licence",
			"trade license",
			"ট্রেড লাইসেন্স",
			"দোকান",
			"অনাপত্তি",
			"NOC",
			"shop",
		],
	},
	rent: {
		title: ["ভাড়া দোকানের চুক্তি", "Rented shop"],
		summary: [
			"দোকান ভাড়া হলে জায়গার প্রমাণ হিসেবে ভাড়ার চুক্তিপত্র রাখুন।",
			"For rented premises, prepare the rental agreement as evidence of occupancy.",
		],
		refs: ["dncc"],
		section: "",
		aliases: ["ভাড়া", "চুক্তিপত্র", "rented", "lease", "tenant"],
	},
	own: {
		title: ["নিজস্ব দোকানের মালিকানার প্রমাণ", "Owned premises"],
		summary: [
			"নিজের জায়গা হলে মালিকানার প্রমাণ হিসেবে দলিল বা পর্চা রাখুন।",
			"For premises you own, prepare the deed or porcha as proof of ownership.",
		],
		refs: ["dncc"],
		section: "",
		aliases: ["দলিল", "পর্চা", "deed", "owned"],
	},
	holding: {
		title: ["হোল্ডিং কর ও অন্যান্য ছাড়পত্র", "Holding tax and other clearances"],
		summary: [
			"প্রযোজ্য হলে হালনাগাদ হোল্ডিং করের রশিদ দিন। অন্য কোন পরিচয়পত্র বা ছাড়পত্রের কপি কোন ফরম্যাটে আপলোড করতে হবে, ডিএনসিসিতে মিলিয়ে নিন।",
			"Include a current holding-tax receipt if applicable. Ask DNCC which other identification or clearance copies to upload and in what format.",
		],
		refs: ["dncc"],
		section: "",
		aliases: ["হোল্ডিং", "holding", "clearance"],
	},
	newTax: {
		title: [
			"নতুন ট্রেড লাইসেন্সে টিআইএন সনদ",
			"TIN certificate for new trade licences",
		],
		summary: [
			"নতুন সিটি ট্রেড লাইসেন্সে সাধারণত রিটার্নের প্রমাণের বদলে নাম ও টিআইএনসহ সিস্টেমে তৈরি প্রত্যয়নপত্র লাগে। ধারা ১৬৬(২) বা বোর্ডের অব্যাহতি প্রযোজ্য কি না এনবিআরে যাচাই করুন।",
			"For a new city trade licence, the general rule calls for a system-generated certificate with name and TIN instead of return proof. Check §166(2) exclusions and Board exemptions with NBR.",
		],
		refs: ["income"],
		section: "264(3)–(4)",
		aliases: ["টিআইএন", "TIN", "টিন সনদ", "income tax", "আয়কর"],
	},
	issueSteps: {
		title: ["ডিএনসিসিতে নতুন আবেদন", "New DNCC application"],
		summary: [
			"ডিএনসিসির ই-রেভিনিউতে নতুন ব্যবহারকারী হিসেবে আবেদন ও কাগজপত্র আপলোডের নির্দেশনা আছে। জমার আগে চলতি তালিকা ও ফি মিলিয়ে নিন।",
			"DNCC directs new users to apply and upload documents on eRevenue. Verify the current list and fee before submitting.",
		],
		refs: ["dncc"],
		section: "",
		aliases: ["erevenue", "ডিএনসিসি", "dncc", "ই-রেভিনিউ"],
	},
	shopRenew: {
		title: ["ট্রেড লাইসেন্স নবায়নের আবেদন", "Trade licence renewal application"],
		summary: [
			"ডিএনসিসির ই-রেভিনিউতে আগের অ্যাকাউন্ট ব্যবহার করুন। ম্যানুয়াল লাইসেন্স নিয়ে প্রথমবার অনলাইনে আবেদন করলে সেটি আপলোডের নির্দেশনা আছে।",
			"Use your existing DNCC eRevenue account. For a first online application with a manual licence, DNCC lists an upload of that licence.",
		],
		refs: ["drenew"],
		section: "",
		aliases: [
			"ট্রেড লাইসেন্স নবায়ন",
			"trade licence renewal",
			"trade license renewal",
		],
	},
	renewTax: {
		title: ["নবায়নে রিটার্নের প্রমাণ", "Return proof for renewal"],
		summary: [
			"সিটি ট্রেড লাইসেন্স নবায়নে সাধারণত রিটার্ন দাখিলের প্রমাণ লাগে। ধারা ১৬৬(২) বা বোর্ডের অব্যাহতি ও গ্রহণযোগ্য প্রমাণ এনবিআরে যাচাই করুন।",
			"City trade licence renewal generally calls for proof of return submission. Ask NBR about accepted proof, §166(2) exclusions and Board exemptions.",
		],
		refs: ["income"],
		section: "264(2)–(4)",
		aliases: ["রিটার্ন", "return proof"],
	},
	renewVat: {
		title: [
			"নবায়নে বিআইএন বা তালিকাভুক্তির প্রমাণ",
			"BIN or enlistment proof at renewal",
		],
		summary: [
			"আইনে নবায়নের সময় বিআইএন অথবা তালিকাভুক্তির প্রমাণ দেখানোর কথা আছে। চলতি আদেশ ও আপনার ক্ষেত্রে কী প্রযোজ্য এনবিআরে মিলিয়ে নিন। এখানে ভ্যাট দায় নির্ধারণ করা হয় না।",
			"The Act lists BIN or proof of enlistment at renewal. Confirm the current orders and applicability with NBR. This check does not determine VAT liability.",
		],
		refs: ["vat"],
		section: "4(3)(c)",
		aliases: ["বিআইএন", "BIN", "VAT", "ভ্যাট", "তালিকাভুক্তি"],
	},
} satisfies Record<string, Entry>;
export type ShopId = keyof typeof shopRecords;
export const khulnaRules = {
	khulnaTenant: {
		decision: "PREPARATION_GUIDANCE",
		claims: ["kccNew", "kccRent"],
	},
	khulnaOwner: {
		decision: "PREPARATION_GUIDANCE",
		claims: ["kccNew", "kccOwn"],
	},
	khulnaRenewal: { decision: "PREPARATION_GUIDANCE", claims: ["kccRenew"] },
} as const;
export const shopRules = {
	tenant: {
		decision: "PREPARATION_GUIDANCE",
		claims: ["shopId", "rent", "holding", "newTax", "issueSteps"],
	},
	owner: {
		decision: "PREPARATION_GUIDANCE",
		claims: ["shopId", "own", "holding", "newTax", "issueSteps"],
	},
	shopRenewal: {
		decision: "PREPARATION_GUIDANCE",
		claims: ["shopRenew", "renewTax", "renewVat"],
	},
} as const;
export type ShopRule = keyof typeof shopRules;
export type ShopFacts = {
	zone?: "north" | "outside" | "unclear";
	scope?: "ordinary" | "other" | "unclear";
	task?: "new" | "renew" | "unclear";
	premises?: "rented" | "owned" | "unclear";
};
export const questions = {
	task: {
		label: ["কোন কাজটি করতে চান?", "What do you need to do?"],
		options: [
			["new", "নতুন ট্রেড লাইসেন্স", "New trade licence"],
			["renew", "লাইসেন্স নবায়ন", "Renew a trade licence"],
		],
	},
	premises: {
		label: ["দোকানের জায়গা কার?", "Do you rent or own the shop premises?"],
		options: [
			["rented", "ভাড়া নিয়েছি", "Rented"],
			["owned", "নিজের জায়গা", "Owned"],
		],
	},
} satisfies Record<
	"task" | "premises",
	{ label: Pair; options: [string, string, string][] }
>;
export function decideShop(
	f: ShopFacts,
): ShopRule | keyof ShopFacts | "unknown" {
	if (!f || typeof f !== "object" || Array.isArray(f)) return "unknown";
	if (f.zone === undefined) return "zone";
	if (f.zone !== "north") return "unknown";
	if (f.scope === undefined) return "scope";
	if (f.scope !== "ordinary") return "unknown";
	if (f.task === undefined) return "task";
	if (f.task === "renew") return "shopRenewal";
	if (f.task !== "new") return "unknown";
	if (f.premises === undefined) return "premises";
	if (f.premises === "rented") return "tenant";
	return f.premises === "owned" ? "owner" : "unknown";
}
