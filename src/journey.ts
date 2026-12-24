import { decisionHeading } from "./decision.js";
import {
	checkedRoute,
	navigate,
	places,
	sectors,
	southAdvice,
	type TradePath,
	type Sector,
	type Place,
} from "./coverage.js";
import { questions } from "./shop.js";
import { sources } from "./registry.js";
import type { Pair, Ref, Rule } from "./law.js";
import { btn, el, icon } from "./ui.js";

const refs: Partial<Record<Ref, Pair>> = {
	bida: ["বিডা · ট্রেড লাইসেন্সের দায়িত্ব কার", "BIDA · Local licensing authorities"],
	dscc: ["ঢাকা দক্ষিণ · নির্দেশনা ২০২৫", "DSCC · 2025 procedure"],
	southcharter: [
		"ঢাকা দক্ষিণ · সেবা সনদ ২০২৬, পৃ. ৭–৯",
		"DSCC · 2026 charter, pp. 7–9",
	],
	southportal: ["ঢাকা দক্ষিণ · ই-রেভিনিউ", "DSCC · eRevenue"],
	paik: ["পাইকগাছা · পুরোনো সেবা সনদ, ০১", "Paikgachha · older charter, item 01"],
	taj: ["তাজপুর · সেবা সনদ, ৩১", "Tajpur · charter, item 31"],
	digital: [
		"ডিবিআইডি · আবেদনের নির্দেশনা ১, ৮–১০",
		"DBID · instructions 1, 8–10",
	],
	restaurant: [
		"হোটেল ও রেস্তোরাঁ আইন, ২০১৪ · ধারা ২, ৪–৫, ৭–৮, ১০",
		"Hotel and Restaurant Act 2014 · §§2, 4–5, 7–8, 10",
	],
	food: ["নিরাপদ খাদ্য আইন, ২০১৩ · ধারা ৫, ১৩", "Food Safety Act 2013 · §§5, 13"],
	ccie: ["আমদানি ও রপ্তানি · সেবা ১–৩, ২১–২২", "CCI&E · FAQ 1–3, 21–22"],
	doe: ["পরিবেশগত ছাড়পত্রের আবেদন", "Environmental clearance guide"],
	school: [
		"প্রাথমিক শিক্ষা অধিদপ্তর · নির্দেশনা, পৃ. ১",
		"DPE · primary school guide, p. 1",
	],
	clinic: [
		"বেসরকারি ক্লিনিক অধ্যাদেশ, ১৯৮২ · ধারা ২, ৮, ১০",
		"Private Clinics Ordinance 1982 · §§2, 8, 10",
	],
};
const explanations: Partial<Record<Sector, Pair>> = {
	online: ["ডিবিআইডি ও বিক্রির শর্ত", "DBID and terms of sale"],
	restaurant: ["আসনসংখ্যা ও নিবন্ধন", "Seating and registration"],
	food: ["খাদ্য নিরাপত্তা", "Food safety"],
	factory: ["পরিবেশগত ছাড়পত্র", "Environmental clearance"],
	trade: ["পণ্য অনুযায়ী নিবন্ধন", "Product-specific registration"],
	education: ["শুধু বেসরকারি প্রাথমিক বিদ্যালয়", "Private primary schools only"],
	clinic: ["শুধু রোগী ভর্তি রাখা বেসরকারি ক্লিনিক", "Private inpatient clinics only"],
};
const badges = {
	scoped: ["অনলাইন আবেদনের তালিকা", "Online application list"],
	partial: ["আংশিক তথ্য", "Partial guidance"],
	conflict: ["সরকারি তথ্যে অমিল", "Official instructions differ"],
	historical: ["পুরোনো তথ্য · আবার যাচাই করুন", "Older guidance · verify first"],
	unverified: ["নির্দিষ্ট নিয়ম যাচাই হয়নি", "Specific rules unverified"],
} satisfies Record<string, Pair>;
export function option(
	label: string,
	hint: string,
	value: string,
	action: () => void,
	glyph?: Parameters<typeof icon>[0],
) {
	const b = btn("", action, "choice");
	b.dataset.choice = value;
	if (glyph) {
		const mark = el("span", "shape");
		mark.append(icon(glyph, 23));
		b.append(mark);
	}
	const body = el("span");
	body.append(el("strong", "", label));
	if (hint) body.append(el("span", "sub", hint));
	b.append(body, icon("chevron", 18));
	return b;
}
type Setup = {
	main: HTMLElement;
	en: boolean;
	path: TradePath;
	change: (path: TradePath) => void;
	result: (rule: Rule) => void;
	link: (title: string, ref: Ref) => HTMLAnchorElement;
	fail: () => void;
	go: (route: string) => void;
};
export function business({
	main,
	en,
	path,
	change,
	result,
	link,
	fail,
	go,
}: Setup) {
	const t = (bn: string, english: string) => (en ? english : bn);
	const local = (p: Pair) => p[en ? 1 : 0];
	const source = (ref: Ref) =>
		link(refs[ref] ? local(refs[ref]) : sources[ref].title, ref);
	const match = navigate(path);
	const area =
		path.area && path.area !== "town" && path.area !== "rural"
			? path.area
			: undefined;
	const restart = () => change({});
	const back = () => {
		const prior = { ...path };
		for (const key of [
			"premises",
			"task",
			"locality",
			"area",
			"activity",
		] as const) {
			if (prior[key] !== undefined) {
				delete prior[key];
				break;
			}
		}
		change(prior);
	};
	const controls = () => {
		main.append(
			btn(t("আগের ধাপ", "Previous step"), back, "secondary"),
			btn(t("শুরু থেকে", "Start over"), restart, "text"),
		);
	};
	if (!checkedRoute("unsure")) return fail();
	if (match.step === "checklist") {
		if (!area || !checkedRoute(area)) return fail();
		return result(match.rule);
	}
	if (match.step === "unknown") {
		main.append(
			decisionHeading(
				"INSUFFICIENT_EVIDENCE",
				t(
					"ব্যবসার তথ্য আরও নির্দিষ্ট করতে হবে",
					"We need more details about your business",
				),
				en,
			),
			el(
				"p",
				"",
				t(
					"ব্যবসার ধরন, আবেদন বা দোকানের জায়গা নিশ্চিত না হলে স্থানীয় দপ্তরে যাচাই করুন।",
					"Confirm your business type, transaction or premises with the local office first.",
				),
			),
			source("bida"),
		);
		controls();
		return;
	}
	if (match.step === "referral") {
		const verified = checkedRoute(match.key);
		if (!verified) return fail();
		const { entry } = verified;
		const sector = Object.hasOwn(sectors, match.key);
		const office = local(entry.authority);
		const conflict = entry.status === "conflict";
		const incomplete =
			entry.status === "historical" || entry.status === "unverified";
		const message = conflict
			? t(
					"কোন নির্দেশনা প্রযোজ্য তা নিশ্চিত নয়",
					"Which instructions apply is unresolved",
				)
			: entry.status === "historical"
				? t("বর্তমান নিয়ম যাচাই করা যায়নি", "Current procedure unverified")
				: entry.status === "unverified"
					? t("নির্দিষ্ট নিয়ম জানা যায়নি", "Specific rules unverified")
					: local(badges[entry.status]);
		main.append(
			decisionHeading(
				conflict
					? "CONFLICTING_EVIDENCE"
					: incomplete
						? "INSUFFICIENT_EVIDENCE"
						: "REFERRAL_REQUIRED",
				`${local(entry.name)} · ${message}`,
				en,
			),
		);
		const box = el("article", "referral");
		box.dataset.route = match.key;
		box.append(
			el("small", "evidence", t("কোথায় যাচাই করবেন", "Where to check")),
			el("strong", "", office),
		);
		const action = match.advice
			? southAdvice[match.advice]
			: "action" in entry
				? entry.action
				: null;
		if (!action) return fail();
		box.append(el("p", "", local(action)));
		if (match.key === "south")
			box.append(
				el(
					"p",
					"sub",
					t(
						"দুই নির্দেশনার মধ্যে কোনটি আপনার ক্ষেত্রে প্রযোজ্য, এলাকার রাজস্ব বিভাগে নিশ্চিত করুন।",
						"Ask your zone’s revenue office which procedure applies to you.",
					),
				),
			);
		if (sector)
			box.append(
				el(
					"p",
					"sub",
					t(
						"ব্যবসার স্থান অনুযায়ী ট্রেড লাইসেন্সের বিষয়টিও স্থানীয় দপ্তরে যাচাই করুন।",
						"Also ask the local authority about a trade licence for your business location.",
					),
				),
			);
		const citations = el("div", "refs");
		for (const key of verified.refs)
			if (key !== "bida" || (entry.refs as Ref[]).includes("bida") || sector)
				citations.append(source(key));
		box.append(citations);
		main.append(
			box,
			el(
				"p",
				"sub",
				t(
					"এটি পূর্ণ তালিকা নয়। অন্য অনুমতি ও করের শর্ত আলাদা করে যাচাই করুন।",
					"This guidance is incomplete. Confirm other permits and tax conditions separately.",
				),
			),
		);
		if (sector)
			main.append(
				btn(
					t("স্থানীয় দপ্তর চিনুন", "Find the local office"),
					() => go("authority"),
					"secondary",
				),
			);
		controls();
		return;
	}
	const stage = match.step;
	main.append(
		el("h1", "", t("ব্যবসা ও ট্রেড লাইসেন্স", "Business and trade licences")),
	);
	const summary = el("div", "path");
	if (path.activity === "retail")
		summary.append(t("একক মালিকানার দোকান", "Sole-owner shop"));
	if (area) summary.append("  /  ", local(places[area].name));
	if (path.task === "new")
		summary.append("  /  ", t("নতুন আবেদন", "New licence"));
	if (summary.textContent) main.append(summary);
	const box = el("article", "journey"),
		options = el("div", "choices");
	const question = (title: string, hint: string) =>
		box.append(el("h2", "", title), el("p", "sub", hint));
	const choose = (
		label: string,
		sub: string,
		value: string,
		next: TradePath,
		glyph?: Parameters<typeof icon>[0],
	) => options.append(option(label, sub, value, () => change(next), glyph));
	if (stage === "activity") {
		question(
			t("আপনার ব্যবসা কোন ধরনের?", "What kind of business is it?"),
			t(
				"সাধারণ দোকানের জন্য এলাকাভিত্তিক তথ্য পাবেন। অন্য ব্যবসায় কোথায় যাচাই করবেন দেখুন।",
				"For ordinary shops, check local procedures. For other activities, find out whom to ask.",
			),
		);
		choose(
			t(
				"এক মালিকের একটি সাধারণ খুচরা দোকান",
				"One ordinary retail shop with a single owner",
			),
			t(
				"যেমন বই বা কাপড়ের দোকান। খাবার, ওষুধ, ঝুঁকিপূর্ণ বা বিশেষ অনুমতির ব্যবসা এখানে নয়।",
				"For example, books or clothes. Excludes food, medicines, hazardous or specially regulated activities.",
			),
			"retail",
			{ activity: "retail" },
			"shop",
		);
		for (const key of Object.keys(sectors) as Sector[]) {
			const s = sectors[key];
			choose(
				local(s.name),
				s.status === "unverified"
					? t("নিয়ম যাচাই হয়নি", "Rules unverified")
					: local(explanations[key] ?? s.authority),
				key,
				{ activity: key },
			);
		}
		box.append(
			options,
			btn(
				t("ব্যবসার ধরন নিশ্চিত নই", "Unsure which type"),
				() => change({ activity: "unsure" }),
				"text",
			),
		);
	} else if (stage === "area") {
		question(
			t("দোকান কোন এলাকার মধ্যে পড়ছে?", "Which authority covers the shop?"),
			t(
				"দোকানের ঠিকানা দেখুন, নিজের বাসার নয়। পুরোনো লাইসেন্স বা হোল্ডিং করের রশিদে নামটি পেতে পারেন।",
				"Use the shop location. Look for the office name on an old licence or holding-tax receipt.",
			),
		);
		for (const key of ["north", "south", "khulna", "chat", "city"] as const) {
			const p = places[key];
			choose(
				local(key === "city" ? p.name : p.authority),
				key === "north"
					? t("অনলাইনের তালিকা যাচাই করা হয়েছে", "Online checklist checked")
					: key === "khulna"
						? t("সরাসরি আবেদনের তালিকা যাচাই করা হয়েছে", "Paper checklist checked")
						: local(badges[p.status]),
				key,
				{ ...path, area: key },
			);
		}
		choose(
			t("পৌরসভা", "Municipality"),
			t("পাইকগাছার পুরোনো তথ্য বা স্থানীয় দপ্তর", "Paikgachha archive or local office"),
			"town",
			{ ...path, area: "town" },
		);
		choose(
			t("ইউনিয়ন পরিষদ", "Union Parishad"),
			t("তাজপুরের আংশিক তথ্য বা স্থানীয় দপ্তর", "Tajpur guidance or local office"),
			"rural",
			{ ...path, area: "rural" },
		);
		box.append(
			options,
			btn(
				t("কোন দপ্তর জানি না", "I don’t know my authority"),
				() => change({ ...path, area: "unsure" }),
				"text",
			),
			source("bida"),
		);
	} else if (stage === "town" || stage === "rural") {
		question(
			stage === "town"
				? t("কোন পৌরসভা?", "Which municipality?")
				: t("কোন ইউনিয়ন পরিষদ?", "Which Union Parishad?"),
			t(
				"একই ধরনের সব দপ্তরের নিয়ম এক নাও হতে পারে।",
				"Local procedures can differ.",
			),
		);
		const choices: Place[] =
			stage === "town" ? ["paik", "municipality"] : ["taj", "union"];
		for (const key of choices)
			choose(local(places[key].name), local(badges[places[key].status]), key, {
				...path,
				locality: key,
			});
		box.append(options);
	} else {
		const q = questions[stage];
		question(
			local(q.label),
			stage === "task"
				? t(
						"নতুন আবেদন আর নবায়নের কাগজপত্র আলাদা হতে পারে।",
						"A new application and a renewal can need different papers.",
					)
				: t(
						"জায়গার প্রমাণ বাছতে এই তথ্য দরকার।",
						"This helps identify the right premises evidence.",
					),
		);
		for (const [value, bn, eng] of q.options)
			choose(t(bn, eng), "", value, { ...path, [stage]: value });
		box.append(
			options,
			btn(
				t("নিশ্চিত নই", "Unsure"),
				() => change({ ...path, [stage]: "unclear" }),
				"text",
			),
		);
	}
	main.append(box);
	if (stage !== "activity") controls();
}
