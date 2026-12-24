import type { Sector } from "./coverage.js";
import {
	isKhulna,
	isShop,
	clean,
	ids,
	getEntry,
	type Rule,
	type Id,
} from "./law.js";
import { sources } from "./registry.js";
const normalize = (v: string) =>
	clean(v)
		.replace(/লাইসেন্স|লাইসেনস|লাইসেঞ্জ|লাইসেন্ছ|লাইসেন্স্/g, "লাইসেন্স")
		.replace(/ড্রাইভিং|ড্রাইভিন|ড্রাইবিং/g, "ড্রাইভিং")
		.replace(/[\u200b-\u200d]/g, "")
		.replace(/[^\p{L}\p{M}\d()]+/gu, " ")
		.replace(/প্রফেশনাল|প্রফেশানাল/g, "পেশাদার")
		.replace(/অ পেশাদার/g, "অপেশাদার")
		.trim();
const valid = (q: string) =>
	typeof q === "string" &&
	q.length <= 300 &&
	!/[\p{Cc}\p{Cf}]/u.test(q.replace(/[\u200c\u200d]/g, ""));
function section(q: string) {
	const m = q.match(
		/^(?:(.+?) (?:এর )?)?(?:ধারা|section|sec)\s*(\d+)(?:\s*\((\d+)\)(?:\s*\(([a-eকখগঘঙ])\))?)?$/u,
	);
	if (!m) return;
	const instrument = !m[1]
		? "bare"
		: /^(সড়ক পরিবহ[ণন] আইন|road transport act)( 2018)?$/.test(m[1])
			? "road"
			: /^(আয়কর আইন|income tax act)( 2023)?$/.test(m[1])
				? "income"
				: /^(ভ্যাট আইন|মূল্য সংযোজন কর ও সম্পূরক শুল্ক আইন|vat act|vat and supplementary duty act)( 2012)?$/.test(
							m[1],
						)
					? "vat"
					: null;
	if (!instrument) return;
	const letter = m[4] ? ("abcde"["কখগঘঙ".indexOf(m[4])] ?? m[4]) : "";
	return { instrument, major: Number(m[2]), minor: m[3], letter };
}
function covers(id: Id, s: NonNullable<ReturnType<typeof section>>) {
	const locator = getEntry(id).section;
	if (s.instrument === "vat")
		return (
			id === "renewVat" &&
			s.major === 4 &&
			(!s.minor || s.minor === "3") &&
			(!s.letter || s.letter === "c")
		);
	if (s.instrument === "income" && !isShop(id)) return false;
	if (isShop(id))
		return (
			s.instrument !== "road" &&
			s.major === 264 &&
			(s.minor !== "2" || id === "renewTax") &&
			getEntry(id).refs[0] === "income" &&
			(!s.minor || ["2", "3", "4"].includes(s.minor)) &&
			!s.letter
		);
	if (id === "special") return s.major >= 7 && s.major <= 9 && !s.minor;
	if (!locator.startsWith(`${s.major}(`)) return false;
	if (!s.minor) return true;
	if (locator === "4(2–3)") return ["2", "3"].includes(s.minor) && !s.letter;
	if (locator === "5(1–2)") return ["1", "2"].includes(s.minor) && !s.letter;
	return (
		locator.includes(`(${s.minor})`) &&
		(!s.letter ||
			locator.includes(`(${s.letter})`) ||
			(id === "test" && "cde".includes(s.letter)))
	);
}
const contains = (q: string, a: string) =>
	/^[a-z0-9]/.test(a) ? ` ${q} `.includes(` ${a} `) : q.includes(a);
// Non-professional contains the professional term in both languages.
const explicitProfessional = (s: string) =>
	/পেশাদার|\bprofessional\b/.test(
		s.replace(/অপেশাদার|\bnon ?professional\b/g, " "),
	);
const index = ids.map((id) => {
	const r = getEntry(id);
	const metadata = r.refs.map((ref) => {
		const { title, authority, locator, kind } = sources[ref];
		return [title, authority, locator, kind].join(" ");
	});
	if (isKhulna(id))
		metadata.push("khulna kcc খুলনা trade licence shop ট্রেড লাইসেন্স");
	else if (isShop(id))
		metadata.push("dncc trade licence shop ঢাকা উত্তর ট্রেড লাইসেন্স");
	else if (r.section) metadata.push("road transport act 2018");
	if (r.refs.some((ref) => sources[ref].kind === "rule"))
		metadata.push("road transport rules 2022 বিধিমালা");
	return {
		id,
		title: normalize(r.title.join(" ")),
		meta: normalize(metadata.join(" ")),
		body: normalize(r.summary.join(" ")),
		aliases: r.aliases.map(normalize),
	};
});
// Search returns candidate readings. No ranking score is a legal decision.
export function lookup(q: string) {
	if (!valid(q)) return [];
	const s = normalize(q);
	if (!s) return q.trim() ? [] : ids;
	const part = section(s);
	if (!part && /(ধারা|section|\bsec)\s*\d/u.test(s)) return [];
	if (part) return ids.filter((id) => covers(id, part));
	const khulna = /খুলনা|খুলনার|\b(kcc|khulna)\b/.test(s);
	const north = /ঢাকা উত্তর|ডিএনসিসি|\b(dncc|dhaka north)\b/.test(s);
	const elsewhere =
		/ঢাকা দক্ষিণ|চট্টগ্রাম|তাজপুর|ইউনিয়ন|পৌরসভা|পাইকগাছা|ঢাকার বাইরে|ডিএসসিসি|\b(dscc|dhaka south|chattogram|chittagong|tajpur|paikgachha|union parishad|municipality)\b/.test(
			s,
		);

	const drivingOnly =
		(/পেশাদার|professional/.test(s) && /লাইসেন|licen/.test(s)) ||
		/ড্রাইভিং|বাইক|চালক|মোটরসাইকেল|গাড়ি|লার্নার|বিআরটিএ|\b(brta|learner|driving|motorcycle|driver)\b/.test(
			s,
		);
	const businessOnly = /ট্রেড|trade licen|দোকান|\bshop\b/.test(s);
	if (drivingOnly && businessOnly) return [];
	if (!drivingOnly && (elsewhere || (khulna && north))) return [];
	if (
		businessOnly &&
		signals.some(([category, re]) => category !== "online" && re.test(s))
	)
		return [];
	const words = s.split(" ").filter((w) => w.length >= 3);
	const scores = index.map(({ id, title, meta, body, aliases }) => {
		if (
			!drivingOnly &&
			((khulna && !isKhulna(id)) || (north && (!isShop(id) || isKhulna(id))))
		)
			return { id, score: 0 };
		if ((isShop(id) && drivingOnly) || (!isShop(id) && businessOnly))
			return { id, score: 0 };
		const alias = aliases.filter((k) => contains(s, k));
		if (
			id === "conflict" &&
			/অপেশাদার|non ?professional/.test(s) &&
			!explicitProfessional(s)
		)
			return { id, score: 0 };
		const score =
			alias.reduce((n, k) => n + 20 + k.length, 0) +
			(title.includes(s) ? 50 : 0) +
			(meta.includes(s) ? 12 : 0) +
			words.reduce(
				(n, w) =>
					n +
					(contains(title, w)
						? 6
						: contains(meta, w)
							? 3
							: contains(body, w)
								? 1
								: 0),
				0,
			);
		return { id, score };
	});
	return scores
		.filter((x) => x.score >= 3)
		.sort((a, b) => b.score - a.score)
		.map((x) => x.id);
}
type Intent = Id | Rule | "shop" | "guide" | "unknown" | "browse";
export function intent(q: string): Intent {
	if (!valid(q)) return "unknown";
	const s = normalize(q);
	if (section(s)) return "browse";
	if (/(ধারা|section|\bsec)\s*\d/.test(s)) return "unknown";
	const business =
		/ট্রেড লাইসেন|ট্রেডলাইসেন|ডিএনসিসি|দোকান|trade licen[cs]e|\b(dncc|shop|bookstore|stationery store)\b/.test(
			s,
		);
	if (business) {
		if (
			/ঢাকা দক্ষিণ|ড্রাইভিং|driver|driving|বয়স|\bage\b|\b(dscc|dhaka south|pharmacy|restaurant|food|factory|warehouse|import|export|partnership|limited company)\b|ওষুধ|ঔষধ|খাবার|অংশীদার|লিমিটেড|ফার্মেসি|রেস্তোরাঁ|রেস্টুরেন্ট|গুদাম|কারখানা|ফি কত|কত টাকা|খরচ|কত দিন|কতদিন|\b(fees?|price|cost|duration|fine|how long|penalty)\b|জরিমানা/.test(
				s,
			)
		)
			return "unknown";
		return "shop";
	}
	if (
		!s ||
		/trade|business|shop|marriage|passport(?! (size )?photo)|visa|tax|firearm|land|বিয়ে|বিবাহ|জমি|ব্যবসা|ট্রেড|দোকান|পাসপোর্ট(?! (সাইজের? )?ছবি)|কর নিবন্ধন|অস্ত্র|জন্ম নিবন্ধন/.test(
			s,
		)
	)
		return "unknown";

	if (
		/ধারা|\bsection\b|রেজিস্ট্রেশন|নিবন্ধন|মালিকানা|নম্বর প্লেট|হারিয়ে|হারানো|ডুপ্লিকেট|কত.*মেয়াদ|মেয়াদ কত|কত বছর.*বৈধ|সাসপেন্ড|\b(lost|duplicate|stolen|suspended|validity|registration|register|loan|insurance|how long)\b/u.test(
			s,
		)
	)
		return "unknown";
	if (
		/(nid|পরিচয়পত্র|এনআইডি).*(ছাড়া|নেই|নাই|না থাক)|without (?:an? )?(nid|national id)|no nid/u.test(
			s,
		)
	)
		return "unknown";
	const matches = index
		.filter(
			({ id, aliases }) =>
				!isShop(id) && aliases.some((alias) => contains(s, alias)),
		)
		.map(({ id }) => id);

	const personal = /অপেশাদার|non ?professional/.test(s);
	if (
		/ফিস|ফি কত|ফি কতো|ফি দিতে|পুলিশ|চুরি|pharmacy|software|food|fishing|ফার্মেসি|মাছ ধরার|ওষুধ/.test(
			s,
		)
	)
		return "unknown";

	if (
		/জরিমানা|শাস্তি|খরচ|ফি | ফি$|কত টাকা|কত দিন|\b(fine|penalty|cost|fees?|price|duration)\b/.test(
			s,
		)
	)
		return "unknown";
	const driving =
		/ড্রাইভিং|গাড়ি|মোটর|বাইক|লার্নার|শিক্ষানবিশ|বিআরটিএ|চালক|\b(car|driving|driver|drive|vehicle|bike|motorcycle|learner|brta|bus)\b/.test(
			s,
		);
	const licence = /লাইসেন|লাইসেন্|লাইনসেন্স|licen[cs]e/.test(s);
	const age = /বয়স|কত বছর|\bage\b/.test(s);
	if (
		!driving &&
		!matches.includes("transit") &&
		!(licence && (personal || matches.includes("conflict")))
	) {
		if (["বয়স কত লাগবে", "minimum age", "বয়স", "age"].includes(s)) return "age";
		if (/সড়ক পরিবহ[নণ]|road transport/.test(s)) return "browse";
		return "unknown";
	}
	if (age && explicitProfessional(s)) return "professional";
	if (matches.includes("special")) return "special";
	if (
		/private (property|land|road|yard|premises|driveway|area)|(?:ব্যক্তিগত|নিজের|ব্যক্তিমালিকানাধীন) (রাস্তা|জায়গা|স্থানে|বাড়ি|জমি|আঙিনা)/.test(
			s,
		)
	)
		return "unknown";
	const learner = /learner|লার্নার|শিক্ষানবিশ/.test(s);
	const preExpiry =
		/not (?:yet )?expired|before (?:it )?expir|মেয়াদ শেষ (?:হয়নি|হয় নাই|হওয়ার আগে)|মেয়াদ শেষের আগে/.test(
			s,
		);
	if (matches.includes("renew") && !age) {
		if (
			!licence ||
			learner ||
			/অনুমতিপত্র|ফিটনেস|ট্যাক্স টোকেন|পারমিট|\b(permit|fitness|pass)\b/.test(s)
		)
			return "unknown";
		if (preExpiry) return "renewal";
		return /\bexpired\b|after (?:it |my licen[cs]e )?expir|মেয়াদ শেষ(?!ের আগে| হওয়ার আগে)|মেয়াদোত্তীর্ণ|মেয়াদ পেরি|মেয়াদ শেষের পর/.test(
			s,
		)
			? "lateRenewal"
			: "renewal";
	}
	if (
		licence &&
		!preExpiry &&
		!learner &&
		/লাইসেন্স (ছাড়া|নেই|নাই)|মেয়াদ শেষ|মেয়াদোত্তীর্ণ|without (?:a |my )?(?:driving )?licen[cs]e|expired/.test(
			s,
		)
	)
		return "driving";
	if (preExpiry || /expired|মেয়াদ শেষ|মেয়াদোত্তীর্ণ/.test(s)) return "unknown";
	if (
		age &&
		/\b(commercial|bus|truck|taxi|heavy|medium)\b|বাণিজ্যিক|বাস ?চাল|ট্যাক্সি|ট্রাক|ভারী|মধ্যম|গণপরিবহ/.test(
			s,
		)
	)
		return "guide";
	if (matches.includes("transit")) return "public";
	if (explicitProfessional(s)) return "professional";
	if (/গাড়ি চালানোর নিয়ম|driving rules/.test(s)) return "driving";
	if (matches.includes("address"))
		return learner
			? "documents"
			: /বদল|পরিবর্তন|change|update/.test(s)
				? "address"
				: "unknown";
	// A keyword match alone cannot establish the direction of a class exception.
	if (
		/^ভারী (?:গাড়ির )?(?:ড্রাইভিং )?লাইসেন্স(?:ে| দিয়ে) (হালকা|মধ্যম|হালকা ও মধ্যম) গাড়ি চালানো (যাবে|যায়)( কি)?$/.test(
			s,
		) ||
		/^can i drive (?:a )?(?:light|medium) (?:car|vehicle) with a heavy (?:vehicle )?licen[cs]e$/.test(
			s,
		)
	)
		return "heavyClass";
	if (matches.includes("category")) return "category";

	if (/ছাড়া|without/.test(s)) return "unknown";
	if (age) return "age";
	if (
		learner &&
		(matches.includes("papers") ||
			matches.includes("certificate") ||
			/শিক্ষানবিশ/.test(s))
	)
		return "documents";
	if (matches.includes("education")) return "education";
	if (matches.includes("test")) return "test";
	if (learner) return "documents";
	if (matches.some((id) => ["papers", "certificate", "apply"].includes(id)))
		return licence ? "apply" : "unknown";
	if ((driving && (licence || /চালাতে চাই|চালাব|drive|ride/.test(s))) || personal)
		return "guide";
	return "unknown";
}

// Natural-language routing proposes a question or a referral. It never fills a
// jurisdiction, occupancy, registration, age or eligibility answer.
const signals: [Sector, RegExp][] = [
	["restaurant", /রেস্তোর|রেস্টুর|রেস্টোর|ক্যাফে|restaurant|\bcaf[eé]/u],
	["food", /মুদি|মুদী|খাবার|খাদ্য|grocery|groceries|food shop/],
	["online", /অনলাইন|অন লাইন|ই কমার্স|ইকমার্স|ফেসবুক|\bonline\b|e ?commerce|facebook/],
	["factory", /কারখানা|উৎপাদন|\bfactory\b|manufactur/],
	["trade", /আমদানি|রপ্তানি|রফতানি|\b(?:import|export)(?:s|ing|er|ers)?\b/],
	["clinic", /ক্লিনিক|\bclinic\b/],
	["education", /বিদ্যালয়|স্কুল|\bschool\b/],
	["construction", /নির্মাণ|\bconstruction\b/],
	["wholesale", /পাইকারি|পাইকারী|wholesale/],
	["services", /কনসাল|consultancy|professional services/],
	[
		"other",
		/ওষুধ|ঔষধ|ফার্মেসি|ফার্মেসী|pharmacy|গুদাম|warehouse|অংশীদার|লিমিটেড|partnership|limited company/,
	],
];
type Route =
	| { kind: "sector"; activity: Sector }
	| { kind: "ordinary"; target: Intent | "clarify" | "authority" | "prepare" };
export function routeQuestion(q: string): Route {
	const to = (
		target: Extract<Route, { kind: "ordinary" }>["target"],
	): Route => ({ kind: "ordinary", target });
	if (!valid(q) || /[<>]/u.test(q)) return to("unknown");
	const s = normalize(q);
	if (/(ধারা|section|\bsec)\s*\d/u.test(s)) return to(intent(q));
	const vehicle =
		/ড্রাইভিং|মোটরসাইকেল|মোটর সাইকেল|গাড়ি|বাইক|বিআরটিএ|লার্নার|driving|driver|\bdrive\b|motorcycle|\bbrta\b/.test(
			s,
		);
	const commerce =
		/দোকান|ব্যবসা|ট্রেড|trade licen|business|shop|dncc|dscc|খুচরা/.test(s);
	const topics = signals
		.filter(([, pattern]) => pattern.test(s))
		.map(([key]) => key);
	const normal = intent(q);
	if (!commerce && /ভর্তি|শিক্ষার্থী|ছাত্র|\b(admissions?|student|pupil)\b/.test(s))
		return to("unknown");
	if (
		topics.length === 1 &&
		topics[0] === "online" &&
		/ট্রেড|trade licen/.test(s) &&
		!/বিক্রি|ইকমার্স|ফেসবুক|sales|facebook/.test(s)
	)
		return to("shop");
	if (!commerce && topics.every((k) => k === "online") && normal !== "unknown")
		return to(normal);
	if (vehicle && (commerce || topics.some((k) => k !== "online")))
		return to("clarify");
	if (vehicle) return to(normal);
	if (
		/ফি কত|খরচ|কত টাকা|কত দিন|জরিমানা|কতদিন|কত বছর|\b(price|cost|fee|fees|duration|fine|penalty|age)\b|বয়স/.test(
			s,
		)
	)
		return to("unknown");
	if (
		/কোন কর্তৃপক্ষ|কোন দপ্তর|কোন অফিস|কার কাছে যাব|which authority|which office/.test(
			s,
		)
	)
		return to("authority");
	if (/পাসপোর্ট|বিয়ের|বিবাহ|জমি|ভিসা|\b(visa|passport|marriage|land)\b/.test(s))
		return to("unknown");
	const found = topics;
	if (
		found.includes("online") &&
		!commerce &&
		!/বিক্রি|বেচ|বিক্রয়|ইকমার্স|ই কমার্স|sell|sales|commerce/.test(s)
	)
		return to(intent(q));
	if (found.length > 1) return to("shop");
	if (found[0]) return { kind: "sector", activity: found[0] };
	if (commerce && !/সফটওয়্যার|software/.test(s)) return to("shop");
	if (
		/কাগজ|নথি|ডকুমেন্ট|documents?|papers?/.test(s) &&
		!/(পেশাদার|professional|registration|নিবন্ধন|চুরি|হারানো)/.test(s)
	)
		return to("prepare");
	if (/^(লাইসেন্স|লাইসেন্স করতে চাই|licen[cs]e|renew licence|লাইসেন্স নবায়ন)$/.test(s))
		return to("clarify");
	return to(intent(q));
}
