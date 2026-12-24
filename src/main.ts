import { ageControl } from "./age.js";
import {
	decisionHeading,
	headlines,
	readingHeadlines,
	explanations,
	nextSteps,
} from "./decision.js";
import { shopRules } from "./shop.js";
import { isKhulna } from "./law.js";
import { business, option } from "./journey.js";
import { checkedRoute, places, type TradePath } from "./coverage.js";
import { preparation, clearPreparation } from "./prepare.js";
import { isShop, isStatutory } from "./law.js";
import { reader } from "./reader.js";
import { routeQuestion, lookup } from "./retrieve.js";
import { el, btn, icon } from "./ui.js";
import { sources } from "./registry.js";
import {
	ids,
	withinReview,
	reviewUntil,
	today,
	getEntry,
	decide,
	rules,
	readingDecisions,
	evaluate,
	supported,
	type Pair,
	type Rule,
	type Facts,
	type Id,
	type Ref,
} from "./law.js";
let clearReader: (() => void) | undefined;
const header = document.querySelector("header") as HTMLElement;
const main = document.querySelector("main") as HTMLElement;
const footer = document.querySelector("footer") as HTMLElement;
const network = document.getElementById("network") as HTMLElement;
let en = false,
	dark = matchMedia("(prefers-color-scheme:dark)").matches,
	offlineError = false,
	updateError = false;
let shop: TradePath = {};
let draft: string | undefined;
let renderedDate = today();
const announcement = document.getElementById("decision-status") as HTMLElement;
const phone = matchMedia("(max-width:850px)");
let facts: Facts = {},
	query = "",
	library = "",
	selected = "all";

const t = (bn: string, english: string) => (en ? english : bn);
const local = (p: Pair) => p[en ? 1 : 0];
const digits = (s: string) =>
	en ? s : s.replace(/[0-9]/g, (c) => "০১২৩৪৫৬৭৮৯"[Number(c)] ?? "");
const section = (s: string) =>
	en
		? `Section ${s}`
		: `ধারা ${digits(s).replace(/[abcde]/g, (c) => "কখগঘঙ"[c.charCodeAt(0) - 97] ?? "")}`;
const title = (ref: Ref) =>
	ref === "kcc"
		? t("খুলনা সিটি · সেবা সনদ, পৃ. ২, ক্রম ৮", "Khulna City · Charter p. 2, item 8")
		: ref === "dncc"
			? t("ডিএনসিসি · ট্রেড লাইসেন্স ইস্যু", "DNCC · New trade licence")
			: ref === "drenew"
				? t("ডিএনসিসি · নবায়ন", "DNCC · Renewal")
				: ref === "vat"
					? t(
							"মূল্য সংযোজন কর ও সম্পূরক শুল্ক আইন, ২০১২",
							"VAT and Supplementary Duty Act, 2012",
						)
					: ref === "income"
						? t("আয়কর আইন, ২০২৩", "Income Tax Act, 2023")
						: sources[ref].status === "gazette checked"
							? t(
									"সড়ক পরিবহন বিধিমালা, ২০২২ · বিধি ",
									"Road Transport Rules, 2022 · rule ",
								) + section(sources[ref].locator).split(" ").slice(1).join(" ")
							: ref === "oldage"
								? t(
										"রহিত অধ্যাদেশ, ১৯৮৩ · ধারা ৪(২)",
										"Repealed Ordinance, 1983 · §4(2)",
									)
								: ref === "repeal"
									? t(
											"সড়ক পরিবহণ আইন, ২০১৮ · ধারা ১২৫",
											"Road Transport Act, 2018 · §125",
										)
									: ["road", "transit", "issue", "special"].includes(ref)
										? t(sources.issue.title, "Road Transport Act, 2018")
										: ref === "guide"
											? t("বিআরটিএ · ড্রাইভিং লাইসেন্স", "BRTA · Driving licence")
											: ref === "charter"
												? t(
														"বিআরটিএ · সেবা সনদ, ২.১ (১)",
														"BRTA · Citizen Charter 2.1 (1)",
													)
												: ref === "legacy"
													? t(
															"বিএসপি · বয়সের তথ্যে অমিল",
															"BSP · conflicting age guidance",
														)
													: sources[ref].title;
function go(route: string) {
	if (location.hash === `#${route}`) render(true);
	else location.hash = route;
}
function start() {
	facts = {};
	shop = {};
	go("guide");
}
function link(label: string, ref: Ref) {
	const a = el("a", "source", label);
	a.href = sources[ref].url;
	a.target = "_blank";
	a.rel = "noopener noreferrer";
	a.append(icon("external", 16));
	return a;
}
function status() {
	if (updateError) {
		network.textContent = t(
			"নতুন সংস্করণ সংরক্ষণ করা যায়নি। পুরোনো তথ্য দেখছেন। ইন্টারনেটে যুক্ত হয়ে সব ট্যাব বন্ধ করে আবার খুলুন।",
			"Update failed. You are viewing an older version. Reconnect, close all LegalPath BD tabs and reopen the guide.",
		);
		return;
	}
	network.textContent = !navigator.onLine
		? t(
				"অফলাইন · সরকারি লিংক খুলতে ইন্টারনেট লাগবে। ফাইল পড়তেও সংযোগ লাগতে পারে।",
				"Offline · Official links need a connection. File reading may need one too.",
			)
		: offlineError
			? t("অফলাইনের জন্য সংরক্ষণ করা যায়নি। সংযোগ দেখে আবার খুলুন।", "Offline storage unavailable. Check your connection and reopen the guide.")
			: "";
}
function shell(route: string) {
	document.documentElement.lang = en ? "en" : "bn";
	document.documentElement.dataset.theme = dark ? "dark" : "light";
	const bar = el("div", "wrap bar");
	const brand = btn("", () => go("home"), "brand");
	const img = el("img");
	img.src = "logo.svg";
	img.alt = "";
	brand.append(img, "LegalPath", el("span", "", "BD"));
	const nav = el("nav");
	for (const [key, label, glyph] of [
		["home", t("হোম", "Home"), "home"],
		["library", t("আইন লাইব্রেরি", "Law library"), "book"],
		["reader", t("ফাইল পড়ুন", "Read a file"), "file"],
	] as const) {
		const item = btn(label, () => go(key));
		if (key === route) item.setAttribute("aria-current", "page");
		item.prepend(icon(glyph, 18));
		nav.append(item);
	}
	const tools = el("div", "tools");
	const language = btn(
		en ? "বাংলা" : "English",
		() => {
			en = !en;
			render();
			document.querySelector<HTMLButtonElement>(".language")?.focus();
		},
		"language",
	);
	language.lang = en ? "bn" : "en";
	language.prepend(icon("globe", 18));
	const theme = btn(
		"",
		() => {
			dark = !dark;
			shell(route);
			document.querySelector<HTMLButtonElement>(".theme")?.focus();
		},
		"theme",
	);
	theme.setAttribute(
		"aria-label",
		dark ? t("লাইট মোড", "Light mode") : t("ডার্ক মোড", "Dark mode"),
	);
	theme.append(icon(dark ? "sun" : "moon"));
	tools.append(language, theme);
	if (phone.matches) bar.append(brand, tools, nav);
	else bar.append(brand, nav, tools);
	const skip = btn(
		t("মূল অংশে যান", "Skip to content"),
		() => {
			main.tabIndex = -1;
			main.focus();
		},
		"skip",
	);
	bar.prepend(skip);
	header.replaceChildren(bar);
	const note = el("div", "wrap foot");
	note.append(
		icon("shield", 18),
		t(
			"বেটা · বেসরকারি তথ্যসেবা। ব্যক্তিগত আইনি পরামর্শ নয়।",
			"Beta · Independent information only. This is not legal advice.",
		),
		el(
			"span",
			"",
			t("উৎস দেখা হয়েছে ২২ ডিসেম্বর ২০২৬", "Sources checked 22 December 2026"),
		),
	);
	note.append(
		btn(
			t("তথ্য মুছুন", "Clear session"),
			() => {
				clearReader?.();
				facts = {};
				shop = {};
				clearPreparation();
				query = library = "";
				draft = undefined;
				selected = "all";
				go("home");
			},
			"text",
		),
	);
	const privacy = el("details", "wrap privacy");
	privacy.append(
		el("summary", "", t("আপনার তথ্য কোথায় থাকে?", "Where does my information go?")),
		el("p", "", t(
			"প্রশ্ন, উত্তর ও ফাইল এই ব্রাউজারেই থাকে। পাতা আবার খুললে এগুলো মুছে যায়। নামানো খসড়া ও ব্রাউজারের ইতিহাস আলাদা করে মুছতে হয়।",
			"Questions, answers and files stay in your browser. Reloading clears your entries. Delete saved drafts and browsing history separately.",
		)),
		el("p", "", t(
			"সাইট ও ফাইল পড়ার সরঞ্জাম আনতে হোস্ট আপনার আইপি ঠিকানা ও অনুরোধ করা ফাইলের নাম দেখতে পায়। সরকারি লিংক খুললে সেই সাইটের গোপনীয়তার নিয়ম প্রযোজ্য।",
			"The host can see your IP address and which site resources you request, including reader tools. Official links open other sites with their own privacy policies.",
		)),
	);
	footer.replaceChildren(note, privacy);
	status();
}
function heading(label: string) {
	main.append(el("h1", "", label));
}
function searchBox(
	initial: string,
	onSubmit: (q: string) => void,
	inLibrary = false,
) {
	const form = el("form", "search");
	const input = el("input");
	input.type = "search";
	input.maxLength = 300;
	input.value = inLibrary ? initial : (draft ?? initial);
	input.placeholder = inLibrary
		? t("বিষয় বা ধারা দিয়ে খুঁজুন", "Search topic or section")
		: t("যেমন, বাইক চালাতে চাই", "E.g. I want to drive");
	input.setAttribute("aria-label", t("আপনার প্রশ্ন লিখুন", "Enter your question"));
	input.autocomplete = "off";
	input.spellcheck = false;
	const submit = el("button", "primary", t("খুঁজুন", "Search"));
	submit.type = "submit";
	submit.append(icon("arrow", 19));
	form.append(icon("search", 23), input, submit);
	form.onsubmit = (e) => {
		e.preventDefault();
		if (!inLibrary && !input.value.trim()) {
			input.setCustomValidity(
				t(
					"প্রশ্ন লিখুন বা নিচে একটি বিষয় বাছুন।",
					"Type a question or choose a topic below.",
				),
			);
			input.reportValidity();
			return;
		}
		if (!inLibrary) draft = undefined;
		onSubmit(input.value.trim());
	};
	input.oninput = () => {
		input.setCustomValidity("");
		if (!inLibrary) draft = input.value;
		if (inLibrary) onSubmit(input.value);
		else if (location.hash === "#search") {
			while (form.nextSibling) form.nextSibling.remove();
			announcement.textContent = "";
			heading(t("অনুসন্ধান", "Search"));
			main.append(
				el(
					"p",
					"sub",
					t(
						"নতুন প্রশ্নের জন্য খুঁজুন চাপুন।",
						"Press Search to check your new question.",
					),
				),
			);
		}
	};
	return form;
}
function home() {
	const hero = el("section", "hero");
	const art = el("img", "art");
	art.src = "dhaka.svg";
	art.alt = "";
	const intro = el("div", "intro");
	const badge = el(
		"div",
		"eyebrow",
		t("বেটা · স্বাধীন তথ্যসেবা · সরকারি সাইট নয়", "Beta · Independent, non-government guide"),
	);
	badge.prepend(icon("shield", 18));
	const h = el("h1", "", t("আপনি কী করতে চান?", "What do you want to do?"));
	intro.append(
		badge,
		h,
		el(
			"p",
			"lead",
			t(
				"ব্যক্তিগত তথ্য বাদ দিয়ে ব্যবসা বা গাড়ি চালানো নিয়ে প্রশ্ন লিখুন। সরকারি সূত্রে দেখুন কী লাগবে, কোথায় যাবেন।",
				"Ask about business or driving without personal details. Find relevant rules, documents and offices using official sources.",
			),
		),
		searchBox(query, (q) => {
			facts = {};
			shop = {};
			query = q;
			go("search");
		}),
	);
	const quick = el("div", "chips");
	quick.append(t("যেমন", "Try"));
	for (const q of [
		t("দোকান খুলতে চাই", "Open a shop"),
		t("লার্নারের কাগজপত্র", "Learner documents"),
		t("ধারা ৪", "Section 4"),
	])
		quick.append(
			btn(q, () => {
				facts = {};
				shop = {};
				query = q;
				draft = undefined;
				go("search");
			}),
		);
	intro.append(quick);
	hero.append(art, intro);
	main.append(hero);
	const trade = btn("", () => go("shop"), "task-start shop-start");
	const info = el("span");
	info.append(
		el("strong", "", t("ব্যবসা ও ট্রেড লাইসেন্স", "Business and trade licences")),
		el(
			"span",
			"sub",
			t(
				"ব্যবসার ধরন ও এলাকা অনুযায়ী করণীয়",
				"Choose your activity and local authority",
			),
		),
	);
	const mark = el("span", "shape");
	mark.append(icon("shop", 28));
	trade.append(mark, info, icon("arrow", 22));
	const tasks = el("div", "task-row");
	const documents = btn("", () => go("prepare"), "task-start doc-start");
	const sheet = el("span", "shape");
	sheet.append(icon("list", 26));
	const caption = el("span");
	caption.append(
		el("strong", "", t("কাগজপত্র প্রস্তুত করুন", "Prepare documents")),
		el(
			"span",
			"sub",
			t("তালিকা মিলিয়ে নিজের খসড়া রাখুন", "Check items and save a personal draft"),
		),
	);
	documents.append(sheet, caption, icon("arrow", 22));
	tasks.append(trade, documents);
	main.append(tasks);
	main.append(el("h2", "", t("ড্রাইভিং লাইসেন্স", "Driving licence")));
	const grid = el("div", "grid");
	for (const [name, label, sub, action] of [
		[
			"id",
			t("নতুন লাইসেন্স", "New licence"),
			t("প্রাথমিক যোগ্যতা যাচাই", "Check basic conditions"),
			start,
		],
		[
			"list",
			t("প্রয়োজনীয় কাগজপত্র", "Documents"),
			t("লার্নারের চেকলিস্ট", "Learner checklist"),
			() => go("documents"),
		],
		[
			"car",
			t("গাড়ি চালানোর নিয়ম", "Driving rules"),
			t("লাইসেন্স ও গাড়ির শ্রেণি", "Licence and vehicle class"),
			() => go("driving"),
		],
		[
			"refresh",
			t("লাইসেন্স নবায়ন", "Renewal"),
			t("মেয়াদ ও করণীয়", "Expiry and next steps"),
			() => go("renewal"),
		],
	] as const) {
		const card = btn("", action, "card");
		const shape = el("span", "shape");
		shape.append(icon(name, 26));
		card.append(
			shape,
			icon("arrow", 20),
			el("strong", "", label),
			el("span", "sub", sub),
		);
		grid.append(card);
	}
	main.append(grid);
	const row = el("div", "row");
	const more = btn(t("সব দেখুন", "View all"), () => go("library"), "text");
	more.append(icon("arrow", 18));
	row.append(
		el("h2", "", t("আইন ও সরকারি নির্দেশনা", "Law and official guidance")),
		more,
	);
	main.append(row, list(["age", "newTax", "kccNew", "learner"]));
	const moreCoverage = btn(
		t("কোন এলাকা ও সেবার তথ্য আছে?", "Which locations and services are covered?"),
		() => go("coverage"),
		"text coverage-link",
	);
	main.append(moreCoverage);
}
function list(matches: Id[], searchText = "") {
	const box = el("div", "listing");
	if (
		matches.includes("road") &&
		matches.includes("category") &&
		/^(ধারা|section|sec)\s*[৪4]/i.test(searchText.trim())
	) {
		box.append(
			el(
				"p",
				"sub",
				t(
					"এখানে সড়ক পরিবহণ আইন দেখানো হচ্ছে। ভ্যাটের জন্য ‘ভ্যাট আইন ধারা ৪’ লিখুন।",
					"Showing the Road Transport Act. For VAT, enter ‘VAT Act section 4’.",
				),
			),
		);
	}
	if (!matches.length) {
		box.append(
			el(
				"p",
				"empty",
				t(
					"কিছু পাওয়া যায়নি। অন্য শব্দ দিয়ে খুঁজুন।",
					"No matches. Try different words.",
				),
			),
		);
		if (
			/ট্রেড|দোকান|লাইসেন্স|shop|licen[cs]e|dscc|dncc|kcc|ইউনিয়ন|পৌরসভা/i.test(
				searchText,
			)
		)
			box.append(
				btn(
					t("ব্যবসার ধরন ও এলাকা বাছুন", "Choose activity and location"),
					() => go("shop"),
					"text empty",
				),
			);
		return box;
	}
	for (const id of matches) {
		const r = getEntry(id);
		const b = btn("", () => go(`read/${id}`), "item");
		const info = el("span");
		info.append(
			el("strong", "", local(r.title)),
			el(
				"span",
				"sub",
				title(r.refs[0] as Ref) + (r.section ? ` · ${section(r.section)}` : ""),
			),
		);
		b.append(
			icon(isStatutory(id) ? "law" : "file", 23),
			info,
			icon("chevron", 19),
		);
		box.append(b);
	}
	return box;
}
function libraryPage() {
	heading(t("আইন লাইব্রেরি", "Law library"));
	const target = el("div"),
		count = el("span", "sub");
	count.setAttribute("role", "status");
	function update() {
		const res = lookup(library).filter(
			(id) => selected === "all" || isStatutory(id) === (selected === "law"),
		);
		count.textContent = digits(String(res.length)) + t("টি বিষয়", " topics");
		target.replaceChildren(list(res, library));
	}
	const filters = el("div", "chips");
	for (const [key, label] of [
		["all", t("সব", "All")],
		["law", t("আইন ও বিধি", "Acts and rules")],
		["guide", t("সরকারি নির্দেশনা", "Guidance")],
	] as const) {
		const b = btn(label, () => {
			selected = key;
			for (const item of filters.children)
				item.setAttribute("aria-pressed", String(item === b));
			update();
		});
		b.setAttribute("aria-pressed", String(selected === key));
		filters.append(b);
	}
	main.append(
		searchBox(
			library,
			(q) => {
				library = q;
				update();
			},
			true,
		),
		filters,
		count,
		target,
	);
	update();
}
function sourceDate(iso: string) {
	const date = el("time", "", digits(iso));
	date.dateTime = iso;
	return date;
}
function citation(id: Id, full = false) {
	const r = getEntry(id);
	const box = el("div", "refs");
	for (const ref of r.refs) {
		const s = sources[ref];
		box.append(
			link(
				title(ref) +
					(r.section && ref === r.refs[0] ? ` · ${section(r.section)}` : ""),
				ref,
			),
		);
		if (full) {
			const retrieved = el(
				"div",
				"sub",
				`${s.authority} · ${t("দেখা হয়েছে ", "Retrieved ")}`,
			);
			retrieved.append(sourceDate(s.retrieved));
			box.append(retrieved);
			if (s.effective) {
				const dates = el("div", "sub", t("প্রকাশ ", "Published "));
				dates.append(
					sourceDate(s.publication),
					t(" · প্রাসঙ্গিক বিধান কার্যকর ", " · Provision effective "),
					sourceDate(s.effective),
				);
				box.append(dates);
			}
			if (ref === "dncc" || ref === "drenew")
				box.append(
					el("div", "sub", t("হালনাগাদ ১৭ জুলাই ২০২৫", "Updated 17 July 2025")),
				);
			if (ref === "guide" || ref === "charter")
				box.append(
					el(
						"div",
						"sub",
						ref === "guide"
							? t("পাতার হালনাগাদ ১৭ মে ২০২৩", "Page updated 17 May 2023")
							: t("পাতার হালনাগাদ ২৬ নভেম্বর ২০২৬", "Page updated 26 November 2026"),
					),
				);
		}
	}
	if (full && isShop(id) && r.refs.includes("income"))
		box.append(
			link(
				t("প্রবর্তন · আইন ৮৯, ২০২৬", "Commencement · Act 89 of 2026"),
				"finance",
			),
		);
	if (full && r.refs.includes("income"))
		box.append(
			link(t("ধারা ১৬৬(২) · ব্যতিক্রম", "§166(2) · Exclusions"), "exclusions"),
			link(t("সংশোধন · ধারা ১২২(ক)", "Amendment · §122(a)"), "taxedit"),
		);
	if (full && r.refs.includes("vat"))
		box.append(
			link(t("অর্থ আইন, ২০২৬ · ধারা ৩", "Finance Act 2026 · §3"), "vatedit"),
		);
	if (full && r.section && !isShop(id))
		box.append(
			link(
				t("কার্যকরের প্রজ্ঞাপন · ৭ নম্বর", "Commencement notice · item 7"),
				"start",
			),
		);
	return box;
}
function uncertain(stale = false) {
	main.append(
		decisionHeading(
			stale ? "INSUFFICIENT_EVIDENCE" : "OUT_OF_SCOPE",
			stale
				? t(
						"প্রয়োজনীয় সূত্র যাচাই করা যায়নি",
						"Required evidence could not be verified",
					)
				: t("এই প্রশ্নের উত্তর এখানে নেই", "This question is outside our coverage"),
			en,
		),
		el(
			"p",
			"",
			stale
				? t(
						"সিদ্ধান্ত দেওয়ার আগে বর্তমান নিয়ম সংশ্লিষ্ট দপ্তরে যাচাই করুন।",
						"Confirm the current rules with the authority before relying on them.",
					)
				: t(
						"ব্যবসা বা ড্রাইভিং লাইসেন্সের বিষয় বেছে নিন। অন্য বিষয়ে সংশ্লিষ্ট দপ্তরের সাহায্য নিন।",
						"Choose a business or driving topic. For other questions, contact the relevant authority.",
					),
		),
		btn(t("বিষয় দেখুন", "Browse topics"), () => go("library"), "secondary"),
		btn(t("সেবার পরিধি", "Coverage"), () => go("coverage"), "text"),
	);
}
const shopScope = (key: Id | Rule) =>
	isKhulna(key)
		? t(
				"খুলনা সিটি · একক মালিকানার সাধারণ দোকান। তালিকাটি সরাসরি আবেদনের জন্য। অনলাইনের নিয়ম, কর ও অন্য অনুমতি আলাদা করে যাচাই করুন।",
				"Khulna city · Sole-owner ordinary retail. Paper route only. Check online requirements, taxes and other permits separately.",
			)
		: t(
				"ঢাকা উত্তর · একক মালিকানার সাধারণ দোকান। এই তালিকা দিয়ে ব্যবসার সব অনুমতি বা কর দায় নির্ধারণ করা যায় না।",
				"Dhaka North · Sole-owner ordinary retail. This list cannot establish all permits or tax liabilities.",
			);
function channelNote() {
	const note = el("div", "channel");
	note.append(
		el(
			"p",
			"sub",
			t(
				"এটি অনলাইন আবেদনের তালিকা। আগের সেবা সনদে ছবির সংখ্যা ও টাকা দেওয়ার পদ্ধতি আলাদা। রাজস্ব বিভাগে মিলিয়ে নিন।",
				"This list follows online guidance. The earlier charter describes photo counts and payment differently. Check with Revenue.",
			),
		),
		link(
			t("ঢাকা উত্তর · সেবা সনদ, ক্রম ১৫–১৬", "DNCC charter · items 15–16"),
			"northcharter",
		),
	);
	main.append(note);
}
function read(id: Id) {
	const r = getEntry(id);
	if (!supported(id)) return uncertain(true);
	main.append(
		decisionHeading(
			readingDecisions[id],
			local(readingHeadlines[id] ?? r.title),
			en,
		),
	);
	if (isShop(id)) main.append(el("p", "sub", shopScope(id)));
	if (id === "shopId" || id === "shopRenew") channelNote();
	const piece = el("article");
	piece.append(
		el(
			"strong",
			"",
			isStatutory(id)
				? t("সহজ ব্যাখ্যা", "Interpretation")
				: t("নির্দেশনার সারাংশ", "Guidance summary"),
		),
		el(
			"p",
			"",
			id === "age"
				? t(
						"আপনি ১৮ বছর পূর্ণ করেছেন কি না এবং শিক্ষাগত শর্ত মিলছে কি না, নিচে যাচাই করতে পারেন।",
						"Use the check below to compare your age and education with the requirements.",
					)
				: local(r.summary),
		),
	);
	if (r.quote)
		piece.append(
			el("strong", "", t("আইনের অংশ", "Statutory excerpt")),
			el("blockquote", "", `${r.quote}…`),
		);
	const quote = piece.querySelector("blockquote");
	if (quote) quote.lang = "bn";
	piece.append(el("small", "evidence", evidenceLabel(id)), citation(id, true));
	main.append(
		piece,
		isShop(id)
			? btn(
					t("দোকানের চেকলিস্ট", "Shop checklist"),
					() => go("shop"),
					"secondary",
				)
			: link(t("বিআরটিএ সার্ভিস পোর্টাল", "BRTA Service Portal"), "bsp"),
	);
	if (id === "category") main.append(heavyLink());
	if (id === "apply")
		main.append(
			btn(
				t("লার্নারের কাগজপত্র", "Learner documents"),
				() => go("documents"),
				"secondary",
			),
		);
	if (id === "age" || id === "education")
		main.append(
			btn(t("যোগ্যতা যাচাই করুন", "Check basic conditions"), start, "secondary"),
			btn(
				t("পেশাদার লাইসেন্সের বয়স নিয়ে অমিল", "Professional age discrepancy"),
				() => go("read/conflict"),
				"secondary",
			),
		);
}
function heavyLink() {
	return btn(
		t("ভারী লাইসেন্সে কোন গাড়ি চালানো যায়?", "What does a heavy licence cover?"),
		() => go("heavy-class"),
		"secondary",
	);
}
function result(key: Rule) {
	const rule = evaluate(key);
	if (!rule) return uncertain(true);
	main.append(decisionHeading(rule.decision, local(headlines[key]), en));
	const business = Object.hasOwn(shopRules, key) || isKhulna(key);
	const check = business || key === "personal" || key === "documents";
	if (check)
		main.append(
			el(
				"p",
				"",
				business
					? shopScope(key)
					: key === "personal"
						? t(
								"আপনার উত্তরে দুটি শর্ত মিলেছে। শারীরিক ও মানসিক সক্ষমতা, ড্রাইভিং পরীক্ষা ও অন্য শর্ত বাকি। এটি গাড়ি চালানোর অনুমতি নয়।",
								"Based on your answers, two conditions are met. Fitness, driving tests and other requirements still apply. This check does not grant permission to drive.",
							)
						: t(
								"প্রস্তুতির জন্য এই তালিকা ব্যবহার করুন। জমার আগে বিআরটিএতে মিলিয়ে নিন।",
								"Use this as a preparation list. Confirm with BRTA before filing.",
							),
			),
		);
	if (key === "personal") {
		const proof = el("div", "proof");
		proof.append(citation("age"), citation("education"));
		main.append(proof);
	}
	if (business && !isKhulna(key)) channelNote();
	const box = check
		? preparation(key, en, citation, evidenceLabel, () => render(true))
		: el("article");
	const more = el("details");
	more.append(el("summary", "", t("আরও বিস্তারিত জানতে চান?", "More details")));
	if (!check)
		for (const id of rule.claims) {
			const block = el("div", "step");
			const first = id === rule.claims[0];
			const reason = first ? explanations[key] : undefined;
			const next = first ? nextSteps[key] : undefined;
			block.dataset.claim = id;
			block.append(el("p", "", local(reason ?? getEntry(id).summary)));
			if (next) {
				const action = el("p", "next");
				action.append(el("strong", "", t("করণীয়", "Next step")), local(next));
				block.append(action);
			}
			if (key === "heavyClass") {
				// Rule 9(3) covers medium to light. Only the Act's proviso
				// supports this direction. Keep the general reading in details.
				const basis = el("div", "refs");
				basis.append(
					link(
						`${title("road")} · ${section("4(2)")} ${t("এর শর্তাংশ", "proviso")}`,
						"road",
					),
				);
				block.append(
					el(
						"small",
						"evidence",
						t("গাড়ির শ্রেণির ব্যতিক্রম", "Vehicle class exception"),
					),
					basis,
				);
			} else
				block.append(el("small", "evidence", evidenceLabel(id)), citation(id));

			box.append(block);
		}
	more.append(
		el(
			"p",
			"sub",
			t(
				"এখানে সরকারি সূত্রের সহজ ব্যাখ্যা দেওয়া হয়েছে। এই সেবায় আইনজীবী আপনার তথ্য বা ফলাফল যাচাই করেন না।",
				"These are plain-language summaries of official sources. This service does not include legal review of your answers or result.",
			),
		),
		list([...rule.claims]),
		el("small", "sub", `${rule.id} · ${rule.version}`),
	);
	box.append(more);
	main.append(
		box,
		isKhulna(key)
			? link(
					t("খুলনা সিটি · অনলাইন সেবা", "Khulna City · online services"),
					"khulna",
				)
			: business
				? link(t("ডিএনসিসি ই-রেভিনিউ", "DNCC eRevenue"), "portal")
				: link(t("বিআরটিএ সার্ভিস পোর্টাল", "BRTA Service Portal"), "bsp"),
	);
	if (key === "driving") main.append(heavyLink());
	if (business)
		main.append(
			btn(t("উত্তর বদলান", "Change answers"), restartShop, "secondary"),
		);
	if (check)
		main.append(
			btn(
				t("চেকলিস্ট মুছুন", "Clear checklist"),
				() => {
					clearPreparation(key);
					render(true);
				},
				"secondary",
			),
		);
	if (
		["personal", "minor", "schooling", "special", "professional"].includes(key)
	)
		main.append(btn(t("আবার যাচাই করুন", "Check again"), start, "secondary"));
}
function evidenceLabel(id: Id) {
	if (id === "conflict")
		return t("আইন ও সরকারি নির্দেশনার তুলনা", "Act and guidance compared");
	if (
		["newTax", "renewTax", "renewVat", "test", "category", "special"].includes(
			id,
		)
	)
		return t("আইন · শর্তসাপেক্ষ", "Law · conditional");
	if (id === "kccRenew")
		return t(
			"সরকারি নির্দেশনা · পরিবর্তন হলে বাড়তি কাগজ",
			"Official guidance · changes are conditional",
		);
	if (id === "holding") return t("প্রযোজ্যতা যাচাই করুন", "Confirm applicability");
	if (id === "learner")
		return t("বিধি ও বিআরটিএর নির্দেশনা", "Rules and BRTA guidance");
	return isStatutory(id)
		? t("আইনি ভিত্তি", "Legal basis")
		: t("সরকারি নির্দেশনা", "Official guidance");
}
function restartShop() {
	shop = {};
	render(true);
}
function shopGuide() {
	business({
		main,
		en,
		path: shop,
		change: (next) => {
			if (
				!next.activity &&
				location.hash === "#search" &&
				routeQuestion(query).kind === "sector"
			) {
				go("shop");
				return;
			}
			shop = next;
			render(true);
		},
		result,
		link,
		fail: () => uncertain(true),
		go,
	});
}
function hub(kind: "prepare" | "clarify" | "authority" | "coverage") {
	const chooser = el("div", "choices hubs");
	const documents = kind === "prepare";
	const coverage = kind === "coverage";
	const authority = kind === "authority";
	if ((coverage || authority) && (!checkedRoute("unsure") || !supported("age")))
		return uncertain(true);
	heading(
		documents
			? t("কোন কাজের কাগজপত্র?", "Which documents do you need?")
			: coverage
				? t("যেসব বিষয়ে তথ্য পাবেন", "What we cover")
				: authority
					? t("কোন দপ্তরে যাবেন?", "Which office should you contact?")
					: t("কোন বিষয়ে জানতে চান?", "Which topic do you mean?"),
	);
	if (documents)
		main.append(
			el(
				"p",
				"sub",
				t(
					"প্রয়োজনীয় কাগজ দেখুন, প্রস্তুত হলে টিক দিন। চাইলে তালিকাটি খসড়া হিসেবে নামান।",
					"See what to prepare, mark items ready and download a personal planning draft.",
				),
			),
		);
	if (coverage || authority) {
		const box = el("article", "scope-info");
		if (coverage) {
			box.append(
				el("strong", "", t("উৎস দেখে তৈরি তালিকা", "Source-checked lists")),
				el(
					"p",
					"",
					t(
						"ড্রাইভিং লাইসেন্স ও লার্নারের প্রস্তুতি। এক মালিকের সাধারণ দোকানের জন্য ঢাকা উত্তরে অনলাইন ও খুলনা সিটিতে সরাসরি আবেদনের তালিকা।",
						"Driving and learner preparation. For a single-owner ordinary shop, Dhaka North online and Khulna city paper checklists.",
					),
				),
				el("strong", "", t("আংশিক তথ্য", "Partial guidance")),
				el(
					"p",
					"",
					t(
						"ঢাকা দক্ষিণের উৎসে অমিল। চট্টগ্রাম ও সিলেটের তাজপুরে দপ্তরের তথ্য, পাইকগাছায় পুরোনো সনদ। অন্য এলাকায় স্থানীয় দপ্তর চিনতে সাহায্য করি।",
						"Dhaka South sources differ. Chattogram and Tajpur in Sylhet have referral guidance. Paikgachha has an older charter. Elsewhere we help identify the type of office.",
					),
				),
				el("strong", "", t("যা যাচাই করা হয়নি", "Outside our review")),
				el(
					"p",
					"",
					t(
						"সব এলাকার ফি, কর বা বিশেষ অনুমতি, জমি ও নাগরিক সেবার নিয়ম এখানে নেই। কোনো আবেদন জমা হয় না।",
						"Local fees, full tax or permit assessments, property and civil services are outside this guide. Nothing is submitted here.",
					),
				),
			);
		} else {
			box.append(
				el("strong", "", t("ট্রেড লাইসেন্স", "Trade licence")),
				el("p", "", local(places.unsure.action)),
				link(t("বিডা · স্থানীয় কর্তৃপক্ষ", "BIDA · local government"), "bida"),
				el("strong", "", t("ড্রাইভিং লাইসেন্স", "Driving licence")),
				link(t("বিআরটিএ সার্ভিস পোর্টাল", "BRTA Service Portal"), "bsp"),
			);
		}
		main.append(box);
	}
	chooser.append(
		option(
			t("ব্যবসা ও ট্রেড লাইসেন্স", "Business and trade licences"),
			t("ব্যবসার ধরন ও স্থানীয় দপ্তর বাছুন", "Select activity and local office"),
			"shop",
			() => go("shop"),
			"shop",
		),
		option(
			documents
				? t("লার্নারের কাগজপত্র", "Learner checklist")
				: t("ড্রাইভিং লাইসেন্স", "Driving licence"),
			documents
				? t("তালিকা ও বিআরটিএর ফরম", "Checklist and BRTA forms")
				: t("প্রাথমিক শর্ত ও করণীয়", "Check basic conditions"),
			"drive",
			documents ? () => go("documents") : start,
			"id",
		),
	);
	if (documents)
		chooser.append(
			option(
				t("ফাইল থেকে লেখা পড়ুন", "Extract text from a file"),
				t("পিডিএফ বা ছবি · এই ডিভাইসেই", "PDF or image · on this device"),
				"reader",
				() => go("reader"),
				"file",
			),
		);
	else if (!authority)
		chooser.append(
			option(
				t("দপ্তর চিনতে সাহায্য চাই", "Help me identify the office"),
				t("স্থানীয় দপ্তর বা বিআরটিএ", "Local authority or BRTA"),
				"authority",
				() => go("authority"),
				"law",
			),
		);
	main.append(chooser);
}

function guide() {
	const step = decide(facts);
	if (step === "unknown") {
		main.append(
			decisionHeading(
				"INSUFFICIENT_EVIDENCE",
				t("আপনার উত্তর যাচাই করা যায়নি", "We could not validate your answers"),
				en,
			),
			btn(t("আবার যাচাই করুন", "Check again"), start, "secondary"),
		);
		return;
	}
	if (step !== "kind" && step !== "adult" && step !== "educated")
		return result(step);
	if (!supported("age") || !supported("education")) return uncertain(true);
	heading(t("নতুন ড্রাইভিং লাইসেন্স", "First driving licence"));
	const block = el("article");
	block.append(
		el(
			"h2",
			"",
			step === "kind"
				? t("কোন ধরনের লাইসেন্সের তথ্য চান?", "Which licence route?")
				: step === "adult"
					? t("আপনার বয়স কি ১৮ বছর বা তার বেশি?", "Are you at least 18?")
					: t(
							"অষ্টম শ্রেণি বা সমমানের পরীক্ষায় পাস করেছেন?",
							"Have you passed class VIII or an equivalent exam?",
						),
		),
	);
	function answer(f: Facts) {
		facts = { ...facts, ...f };
		render(true);
	}
	if (step === "kind")
		block.append(
			el(
				"p",
				"sub",
				t(
					"নিজের প্রয়োজনে চালাবেন নাকি পেশা হিসেবে? ধরন নিশ্চিত না হলে বিআরটিএতে মিলিয়ে নিন।",
					"For personal use or as a profession? If you are unsure, confirm the category with BRTA.",
				),
			),
		);
	if (step === "educated")
		block.append(
			el(
				"p",
				"sub",
				t(
					"আপনার উত্তরে বয়সের শর্ত পূরণ হয়েছে। এবার শিক্ষাগত যোগ্যতা মিলিয়ে নিন।",
					"Your answer meets the age requirement. Now check education.",
				),
			),
		);
	if (step === "kind")
		for (const [kind, name] of [
			["personal", t("অপেশাদার", "Non-professional")],
			["professional", t("পেশাদার", "Professional")],
			[
				"special",
				t(
					"বিদেশি লাইসেন্স, বিদেশি নাগরিক বা বিশেষ পরিস্থিতি",
					"Foreign licence, foreign national or special circumstances",
				),
			],
		] as const)
			block.append(btn(name, () => answer({ kind }), "secondary"));
	else {
		block.append(
			btn(t("হ্যাঁ", "Yes"), () => answer({ [step]: true }), "primary"),
			btn(t("না", "No"), () => answer({ [step]: false }), "secondary"),
			citation(step === "adult" ? "age" : "education"),
		);
		if (step === "adult")
			block.append(ageControl(en, (adult) => answer({ adult })));
	}
	main.append(block);
	if (step !== "kind")
		main.append(btn(t("শুরু থেকে", "Start over"), start, "text"));
}
function search() {
	main.append(
		searchBox(query, (q) => {
			facts = {};
			shop = {};
			query = q;
			render(true);
		}),
	);
	if (!query && draft === undefined) {
		main.append(
			decisionHeading(
				"INSUFFICIENT_EVIDENCE",
				t("প্রশ্নটি আবার লিখুন", "Enter your question again"),
				en,
			),
			el(
				"p",
				"",
				t(
					"গোপনীয়তার জন্য পাতা রিলোড করলে আগের প্রশ্ন ও উত্তর মুছে যায়।",
					"For privacy, reloading clears your earlier question and answers.",
				),
			),
		);
		return;
	}
	if (draft !== undefined) {
		heading(t("অনুসন্ধান", "Search"));
		main.append(el("p", "sub", t("খুঁজুন চাপুন।", "Press Search.")));
		return;
	}
	const response = routeQuestion(query);
	if (response.kind === "sector") {
		if (shop.activity === undefined) shop = { activity: response.activity };
		return shopGuide();
	}
	const found = response.target;
	if (found === "clarify" || found === "authority" || found === "prepare")
		return hub(found);
	if (found === "shop") return shopGuide();
	if (found === "guide") return guide();
	if (found === "browse") {
		const hits = lookup(query);
		if (!hits.length) return uncertain();
		heading(t("সম্পর্কিত ধারা", "Related sections"));
		main.append(list(hits, query));
		return;
	}
	if (found === "unknown") return uncertain();
	if (Object.hasOwn(rules, found)) return result(found as Rule);
	return read(found as Id);
}
function render(focus = false) {
	clearReader?.();
	clearReader = undefined;
	const day = today();
	if (day !== renderedDate && facts.kind === "personal")
		facts = { kind: "personal" };
	renderedDate = day;
	const route = location.hash.slice(1) || "home";
	shell(route.startsWith("read/") ? "library" : route);
	main.className = route === "home" ? "wrap" : "wrap narrow";
	main.replaceChildren();
	if (route !== "home") {
		const back = btn(
			t("হোমে ফিরুন", "Back home"),
			() => go("home"),
			"text back",
		);
		back.prepend(icon("back", 18));
		main.append(back);
	}
	const id = route.slice(5) as Id;
	if (route !== "reader" && !withinReview(renderedDate)) {
		main.append(
			decisionHeading(
				"INSUFFICIENT_EVIDENCE",
				t("তথ্য আবার যাচাই করা দরকার", "Evidence review required"),
				en,
			),
		);
		main.append(
			el(
				"p",
				"",
				t(
					`এই সংস্করণের তথ্য দেখানো যাচ্ছে না। পরবর্তী পর্যালোচনার তারিখ ${digits(reviewUntil)}। এটি আইনের মেয়াদ নয়। বর্তমান নিয়ম কর্তৃপক্ষের কাছে যাচাই করুন।`,
					`Guidance is unavailable outside this snapshot’s review window. Editorial review is due ${reviewUntil}. The law has its own effective dates. Confirm current rules with the authority.`,
				),
			),
		);
	} else if (route === "library") libraryPage();
	else if (route === "prepare" || route === "authority" || route === "coverage")
		hub(route);
	else if (route === "shop") shopGuide();
	else if (route === "guide") guide();
	else if (route === "search") search();
	else if (route.startsWith("read/") && ids.includes(id)) read(id);
	else if (route === "heavy-class") result("heavyClass");
	else if (route === "documents" || route === "driving" || route === "renewal")
		result(route);
	else if (route === "reader") {
		heading(t("ফাইল থেকে লেখা পড়ুন", "Read text from a file"));
		clearReader = reader(main, t);
	} else if (route === "home") home();
	else uncertain();
	document.title = `${t("আইনি পথনির্দেশ", "Legal navigator")} · LegalPath BD`;
	const conclusion = main.querySelector<HTMLElement>(".decision h1");
	// Announce the scope alongside a focused heading. Without a focus move
	// (language changes or review cutoffs) announce the whole result.
	const scope = main.querySelector(".decision .signal")?.textContent ?? "";
	announcement.textContent = conclusion
		? focus
			? scope
			: `${scope}. ${conclusion.textContent}`
		: "";
	if (focus) {
		const target =
			conclusion ??
			main.querySelector<HTMLElement>("article h2") ??
			main.querySelector<HTMLElement>("h1") ??
			main;
		target.tabIndex = -1;
		target.focus({ preventScroll: true });
		scrollTo(0, 0);
	}
}
window.addEventListener("pagehide", () => {
	clearReader?.();
	query = library = "";
	draft = undefined;
	facts = {};
	shop = {};
	clearPreparation();
	announcement.textContent = "";
	main.replaceChildren();
});
window.addEventListener("pageshow", (event) => {
	if (event.persisted) render();
});
window.addEventListener("hashchange", () => {
	facts = {};
	shop = {};
	draft = undefined;
	render(true);
});
function refreshDate() {
	if (renderedDate !== today() && location.hash !== "#reader") render();
}
document.addEventListener("visibilitychange", refreshDate);
window.addEventListener("focus", refreshDate);
setInterval(refreshDate, 30000);
phone.addEventListener("change", () => {
	// Match keyboard order to the layout without detaching the focused control.
	const nav = header.querySelector("nav");
	const tools = header.querySelector(".tools");
	if (!nav || !tools) return;
	const [first, second] = phone.matches ? [tools, nav] : [nav, tools];
	if (first.contains(document.activeElement)) first.after(second);
	else second.before(first);
});
window.addEventListener("online", status);
window.addEventListener("offline", status);
function offlineUnavailable() {
	offlineError = true;
	status();
}
if ("serviceWorker" in navigator) {
	navigator.serviceWorker.register("/sw.js").then((registration) => {
		// Registration can resolve before the asset integrity checks complete.
		const watch = () => {
			const installing = registration.installing;
			if (installing?.state !== "installing") return;
			// Only observe the install outcome. Retired active workers also become redundant.
			installing.addEventListener("statechange", () => {
				if (installing.state !== "redundant") return;
				updateError = Boolean(registration.active);
				offlineUnavailable();
			}, { once: true });
		};
		watch();
		registration.addEventListener("updatefound", watch);
	}).catch(offlineUnavailable);
} else offlineUnavailable();
render();
