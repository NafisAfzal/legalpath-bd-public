import {
	release,
	today,
	withinReview,
	type Ref,
	type Pair,
	type Snapshot,
} from "./law.js";
import { sources } from "./registry.js";
import {
	decideShop,
	type khulnaRules,
	type ShopFacts,
	type ShopRule,
} from "./shop.js";

// Referrals are a separate result type. A match never supplies DNCC facts.
type Coverage = "partial" | "conflict" | "historical" | "unverified";
type Entry = {
	name: Pair;
	authority: Pair;
	action: Pair;
	refs: Ref[];
	status: Coverage;
};
const local: Pair = ["স্থানীয় লাইসেন্স দপ্তর", "Local licensing office"];
const confirmLocal: Pair = [
	"ব্যবসার জায়গাটি কোন দপ্তরের অধীনে তা আগে মিলিয়ে নিন। ব্যবসার ধরন জানিয়ে নতুন আবেদন বা নবায়নের ফরম, কাগজপত্র ও চলতি ফি জিজ্ঞেস করুন।",
	"Confirm which office covers the premises. Describe your activity and ask for the current form, documents and fee for a new licence or renewal.",
];
export const places = {
	north: {
		name: ["ঢাকা উত্তর", "Dhaka North"],
		authority: ["ঢাকা উত্তর সিটি কর্পোরেশন", "Dhaka North City Corporation"],
		status: "scoped",
		refs: ["dncc", "drenew", "northcharter", "portal"],
	},
	south: {
		name: ["ঢাকা দক্ষিণ", "Dhaka South"],
		authority: ["ঢাকা দক্ষিণ সিটি কর্পোরেশন", "Dhaka South City Corporation"],
		status: "conflict",
		refs: ["dscc", "southcharter", "southportal"],
	},
	khulna: {
		name: ["খুলনা", "Khulna"],
		authority: ["খুলনা সিটি কর্পোরেশন", "Khulna City Corporation"],
		status: "partial",
		refs: ["khulna", "kcc"],
		action: [
			"সিটি কর্পোরেশনের পোর্টালে নতুন আবেদন, নবায়ন ও ফি দেওয়ার সেবা আছে। আপনার দোকানের কাগজপত্র ও ফি সেখানে মিলিয়ে নিন।",
			"The city portal lists applications, renewal and payment. Confirm the document list and fees for your shop there.",
		],
	},
	chat: {
		name: ["চট্টগ্রাম", "Chattogram"],
		authority: ["চট্টগ্রাম সিটি কর্পোরেশন", "Chattogram City Corporation"],
		status: "partial",
		refs: ["bida"],
		action: [
			"বিডার তথ্য অনুযায়ী এই সিটির ট্রেড লাইসেন্স সেবা ওয়ান স্টপ সার্ভিসে আছে। আপনার আবেদন বা নবায়নের সুযোগ ও কাগজপত্র সিটি কর্পোরেশনে যাচাই করুন।",
			"BIDA lists this city on its One Stop Service. Confirm whether your transaction is supported and which documents the city needs.",
		],
	},
	city: {
		name: ["অন্য সিটি কর্পোরেশন", "Another city corporation"],
		authority: ["আপনার সিটি কর্পোরেশন", "Your city corporation"],
		action: confirmLocal,
		refs: ["bida"],
		status: "unverified",
	},
	paik: {
		name: ["পাইকগাছা, খুলনা", "Paikgachha, Khulna"],
		authority: ["পাইকগাছা পৌরসভা", "Paikgachha Municipality"],
		status: "historical",
		refs: ["paik"],
		action: [
			"২০১৯ সালের সনদে নতুন আবেদনে ভাড়ার চুক্তি ও রশিদের উল্লেখ আছে। ফরম, জায়গার প্রমাণ ও নবায়নের বর্তমান নিয়ম পৌরসভায় জেনে নিন। পুরোনো তালিকা ধরে টাকা দেবেন না।",
			"The 2019 charter mentions a rental agreement and rent receipt for applications. Confirm today's form, premises evidence and renewal process with the municipality before paying.",
		],
	},
	municipality: {
		name: ["অন্য পৌরসভা", "Another municipality"],
		authority: ["আপনার পৌরসভা", "Your municipality"],
		action: confirmLocal,
		refs: ["bida"],
		status: "unverified",
	},
	taj: {
		name: ["তাজপুর, সিলেট", "Tajpur, Sylhet"],
		authority: ["তাজপুর ইউনিয়ন পরিষদ", "Tajpur Union Parishad"],
		status: "partial",
		refs: ["taj"],
		action: [
			"সেবা সনদের ৩১ নম্বর অনুযায়ী সংশ্লিষ্ট ওয়ার্ডের সদস্য বা সংরক্ষিত ওয়ার্ডের সদস্যের মাধ্যমে আবেদন করার কথা। কাগজপত্র, ফি ও নবায়নের নিয়ম পরিষদের প্রশাসনিক কর্মকর্তার কাছে জেনে নিন।",
			"Charter item 31 describes applying through the ward member or reserved ward member. Confirm documents, fees and renewal with the Union Parishad administrative officer.",
		],
	},
	union: {
		name: ["অন্য ইউনিয়ন পরিষদ", "Another Union Parishad"],
		authority: ["আপনার ইউনিয়ন পরিষদ", "Your Union Parishad"],
		action: confirmLocal,
		refs: ["bida"],
		status: "unverified",
	},
	unsure: {
		name: ["এলাকা নিশ্চিত নই", "Unsure of area"],
		authority: local,
		status: "unverified",
		refs: ["bida"],
		action: [
			"ট্রেড লাইসেন্সের জন্য এলাকার সিটি কর্পোরেশন, পৌরসভা বা ইউনিয়ন পরিষদের সঙ্গে কথা বলুন। পুরোনো লাইসেন্স বা হোল্ডিং করের রশিদে দপ্তরের নাম দেখুন। না পেলে ওয়ার্ড ও বাজারের নাম জানিয়ে স্থানীয় দপ্তরে জিজ্ঞেস করুন।",
			"Check the old licence or holding-tax receipt for the issuing office. Ask the local city corporation, municipality or Union Parishad to confirm the ward and market. A district alone cannot settle the boundary.",
		],
	},
} satisfies Record<
	string,
	Omit<Entry, "action" | "status"> & {
		status: Coverage | "scoped";
		action?: Pair;
	}
>;

export const sectors = {
	online: {
		name: ["অনলাইনে বিক্রি", "Online sales"],
		authority: ["ডিজিটাল বিজনেস আইডি (DBID)", "Digital Business ID (DBID)"],
		refs: ["digital"],
		status: "partial",
		action: [
			"অনলাইনে বিক্রির আগে আপনার ক্ষেত্রে ডিবিআইডি কীভাবে প্রযোজ্য জেনে নিন। সরকারি নির্দেশনায় সক্রিয় ওয়েবসাইট বা সামাজিক যোগাযোগমাধ্যমের পেজের লিংক এবং বাংলায় বিক্রি ও ফেরতের শর্তের কথা আছে।",
			"Check DBID applicability before trading. The application guide mentions an active website or social page link and sales and return terms in Bangla.",
		],
	},
	restaurant: {
		name: ["রেস্তোরাঁ বা ক্যাফে", "Restaurant or café"],
		authority: ["জেলা প্রশাসকের কার্যালয়", "Deputy Commissioner’s office"],
		refs: ["restaurant", "food"],
		status: "partial",
		action: [
			"আইনের সংজ্ঞায় একসঙ্গে অন্তত ৩০ জন ক্রেতা বসে টাকার বিনিময়ে খাবার খেতে পারেন এমন প্রতিষ্ঠানের কথা আছে। সংজ্ঞা মিললে নিবন্ধন সনদ ও লাইসেন্সের বিধান দেখুন। আসন কম বা শুধু ডেলিভারি হলেও ছাড় ধরে নেবেন না।",
			"The legal definition refers to seating at least 30 paying diners. Check registration and licensing if the definition fits. Fewer seats or delivery only do not establish an exemption.",
		],
	},
	food: {
		name: ["মুদি বা খাবারের দোকান", "Groceries or food sales"],
		authority: ["বাংলাদেশ নিরাপদ খাদ্য কর্তৃপক্ষ", "Bangladesh Food Safety Authority"],
		refs: ["food"],
		status: "partial",
		action: [
			"কী বিক্রি বা মজুত করবেন জানিয়ে খাদ্য নিরাপত্তার কোন নিয়ম প্রযোজ্য জেনে নিন। এখানে নির্দিষ্ট কোনো খাদ্য লাইসেন্সের সিদ্ধান্ত দেওয়া হচ্ছে না।",
			"Describe what you sell or store and ask which food safety rules apply. This referral does not establish a specific food licence.",
		],
	},
	factory: {
		name: ["কারখানা ও উৎপাদন", "Manufacturing"],
		authority: ["পরিবেশ অধিদপ্তর", "Department of Environment"],
		refs: ["doe"],
		status: "partial",
		action: [
			"কারখানার স্থান, পণ্য ও উৎপাদন পদ্ধতি জানিয়ে পরিবেশগত ছাড়পত্রের প্রয়োজন ও আবেদনের ধাপ যাচাই করুন।",
			"Describe the site, product and production process. Check whether environmental clearance applies and how to apply.",
		],
	},
	trade: {
		name: ["আমদানি বা রপ্তানি", "Imports or exports"],
		authority: [
			"আমদানি ও রপ্তানি প্রধান নিয়ন্ত্রকের দপ্তর",
			"Office of the Chief Controller of Imports and Exports",
		],
		refs: ["ccie"],
		status: "partial",
		action: [
			"পণ্যের নাম ও লেনদেনের ধরন জানিয়ে কোন নিবন্ধন বা অনুমতিপত্র প্রযোজ্য তা দপ্তরে জেনে নিন।",
			"Describe the goods and transaction. Ask which registration or permit applies.",
		],
	},
	education: {
		name: ["শিক্ষাপ্রতিষ্ঠান", "Education"],
		authority: ["উপজেলা বা থানা শিক্ষা অফিস", "Upazila or thana education office"],
		refs: ["school"],
		status: "partial",
		action: [
			"শুধু বেসরকারি প্রাথমিক বিদ্যালয়ের ক্ষেত্রে পাঠদানের অনুমতি ও নিবন্ধনের ধাপ জেনে নিন। অন্য শিক্ষাপ্রতিষ্ঠান এই নির্দেশনার আওতায় ধরে নেবেন না।",
			"For a non-government primary school only, check teaching permission and registration. Other education providers are outside this guidance.",
		],
	},
	clinic: {
		name: ["ক্লিনিক ও স্বাস্থ্যসেবা", "Clinics and healthcare"],
		authority: ["স্বাস্থ্য অধিদপ্তর", "Directorate General of Health Services"],
		refs: ["clinic"],
		status: "partial",
		action: [
			"রোগী ভর্তি রেখে চিকিৎসা দেওয়া বেসরকারি ক্লিনিকের ক্ষেত্রে লাইসেন্সের প্রক্রিয়া স্বাস্থ্য অধিদপ্তরে যাচাই করুন। ফার্মেসি, ল্যাব বা অন্য স্বাস্থ্যসেবার জন্য এই পথ প্রযোজ্য ধরে নেবেন না।",
			"For a private inpatient clinic, confirm licensing with DGHS. Do not extend this route to pharmacies, laboratories or other health services.",
		],
	},
	wholesale: {
		name: ["পাইকারি ব্যবসা", "Wholesale"],
		authority: local,
		status: "unverified",
		refs: ["bida"],
		action: confirmLocal,
	},
	services: {
		name: ["পেশাগত সেবা ও পরামর্শ", "Professional services or consulting"],
		authority: local,
		status: "unverified",
		refs: ["bida"],
		action: confirmLocal,
	},
	construction: {
		name: ["নির্মাণকাজ", "Construction"],
		authority: local,
		status: "unverified",
		refs: ["bida"],
		action: confirmLocal,
	},
	other: {
		name: ["অন্য ব্যবসা বা একাধিক মালিক", "Other activity or multiple owners"],
		authority: local,
		status: "unverified",
		refs: ["bida"],
		action: confirmLocal,
	},
} satisfies Record<string, Entry>;

export type Sector = keyof typeof sectors;
export type Place = keyof typeof places;
export type TradePath = {
	activity?: Sector | "retail" | "unsure";
	area?: Place | "town" | "rural";
	locality?: Place;
	task?: ShopFacts["task"];
	premises?: ShopFacts["premises"];
};
export type Advice = "southRent" | "southOwn" | "southRenew" | "southUnknown";
export const southAdvice: Record<Advice, Pair> = {
	southRent: [
		"নতুন আবেদন · ভাড়া দোকান। ছবি, করের রশিদ ও ভাড়ার প্রমাণের কথা আছে। আগের পাতায় চুক্তি ও রশিদ দুটোই আছে। পরের সনদে দুটির মাঝে ‘/’ লেখা। একটি নাকি দুটোই লাগবে, কর কর্মকর্তার কাছে জেনে নিন।",
		"New application · rented shop. Check photos, tax receipt and rental evidence. The older page lists both lease and rent receipt. The later charter separates them with a slash. Ask whether one or both are needed.",
	],
	southOwn: [
		"নতুন আবেদন · নিজস্ব দোকান। পরের সনদে হালনাগাদ করের রশিদের উল্লেখ আছে। আগের পাতায় নিজের জায়গার বিকল্প প্রমাণ স্পষ্ট নয়। কর কর্মকর্তার কাছে মালিকানার প্রমাণ ও ছবির নিয়ম যাচাই করুন।",
		"New application · owned shop. The later charter mentions a current tax receipt. The older page is unclear about owner evidence. Check proof of ownership and photo requirements with the tax officer.",
	],
	southRenew: [
		"নবায়ন। আগের নির্দেশনায় ব্যাংকের চালান আর পরের সনদে অনলাইন পরিশোধের কথা আছে। টাকা দেওয়ার আগে বর্তমান পদ্ধতি ও রশিদ কোথায় পাবেন তা নিশ্চিত করুন।",
		"Renewal. The earlier instructions describe a bank challan and the later charter describes online payment. Confirm the current channel and receipt before paying.",
	],
	southUnknown: [
		"আপনার অঞ্চলের রাজস্ব বিভাগে আবেদন বা নবায়নের প্রক্রিয়া এবং জায়গার প্রমাণ জেনে নিন।",
		"Ask your zone’s revenue office about the procedure and acceptable premises evidence.",
	],
};

type Decision =
	| {
			step:
				| "activity"
				| "area"
				| "town"
				| "rural"
				| "task"
				| "premises"
				| "unknown";
	  }
	| { step: "referral"; key: Sector | Place; advice?: Advice }
	| { step: "checklist"; rule: ShopRule | keyof typeof khulnaRules };
const stop = { step: "unknown" } as const;
export function navigate(f: TradePath): Decision {
	if (
		!f ||
		typeof f !== "object" ||
		Object.getPrototypeOf(f) !== Object.prototype ||
		Object.keys(f).some(
			(k) => !["activity", "area", "locality", "task", "premises"].includes(k),
		) ||
		Object.values(f).some((v) => v !== undefined && typeof v !== "string")
	)
		return stop;
	if (f.activity === undefined) return { step: "activity" };
	if (f.activity !== "retail")
		return Object.hasOwn(sectors, f.activity)
			? { step: "referral", key: f.activity }
			: stop;
	if (!f.area) return f.area === undefined ? { step: "area" } : stop;
	if (f.area === "town" || f.area === "rural") {
		if (f.locality === undefined) return { step: f.area };
		const valid =
			f.area === "town" ? ["paik", "municipality"] : ["taj", "union"];
		return valid.includes(f.locality)
			? { step: "referral", key: f.locality }
			: stop;
	}
	if (
		f.locality !== undefined ||
		!Object.hasOwn(places, f.area) ||
		["paik", "municipality", "taj", "union"].includes(f.area)
	)
		return stop;
	if (f.area === "south") {
		if (f.task === undefined) return { step: "task" };
		if (f.task === "renew")
			return { step: "referral", key: "south", advice: "southRenew" };
		if (f.task === "new" && f.premises === undefined)
			return { step: "premises" };
		const advice =
			f.task !== "new"
				? "southUnknown"
				: f.premises === "rented"
					? "southRent"
					: f.premises === "owned"
						? "southOwn"
						: "southUnknown";
		return { step: "referral", key: "south", advice };
	}
	if (f.area === "khulna") {
		if (f.task === undefined) return { step: "task" };
		if (f.task === "renew") return { step: "checklist", rule: "khulnaRenewal" };
		if (f.task !== "new") return stop;
		if (f.premises === undefined) return { step: "premises" };
		if (f.premises === "rented" || f.premises === "owned")
			return {
				step: "checklist",
				rule: f.premises === "rented" ? "khulnaTenant" : "khulnaOwner",
			};
		return stop;
	}
	if (f.area !== "north") return { step: "referral", key: f.area };
	const result = decideShop({
		zone: "north",
		scope: "ordinary",
		task: f.task,
		premises: f.premises,
	});
	if (result === "task" || result === "premises") return { step: result };
	if (result === "owner" || result === "tenant" || result === "shopRenewal")
		return { step: "checklist", rule: result };
	return stop;
}

export const directory = { ...places, ...sectors };
export function checkedRoute(
	key: keyof typeof directory,
	date = today(),
	snapshot: Snapshot = sources,
) {
	if (
		typeof key !== "string" ||
		!snapshot ||
		typeof date !== "string" ||
		!Object.hasOwn(directory, key) ||
		!withinReview(date) ||
		!/^\d{4}-\d{2}-\d{2}$/.test(date) ||
		!Number.isFinite(Date.parse(date)) ||
		new Date(date).toISOString().slice(0, 10) !== date
	)
		return null;
	const entry = directory[key];
	const refs: Ref[] = [...new Set<Ref>(["bida", ...entry.refs])];
	for (const ref of refs) {
		const row = snapshot[ref],
			original = sources[ref];
		if (
			!row ||
			!Object.hasOwn(snapshot, ref) ||
			!Object.keys(original).every(
				(k) =>
					row[k as keyof typeof row] === original[k as keyof typeof original],
			) ||
			row.revision !== release ||
			row.retrieved > date ||
			row.effective > date ||
			date >= row.review_until ||
			(ref === "southcharter"
				? row.status !== "conflict / guidance checked"
				: ref === "paik"
					? row.status !== "historical only"
					: ![
							"guidance checked",
							"text checked",
							"entry point checked",
						].includes(row.status))
		)
			return null;
	}
	return {
		id: `BD-NAV-${key}`,
		version: release,
		entry,
		refs,
		review: refs.map((k) => sources[k].review_until).sort()[0],
	};
}
