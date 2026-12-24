import {
	evaluate,
	getEntry,
	rules,
	type Id,
	type Pair,
	type Rule,
} from "./law.js";
import { sources } from "./registry.js";
import { btn, el, icon } from "./ui.js";

const headings = {
	khulnaTenant: ["খুলনা সিটি · ভাড়া দোকান", "KCC · Rented shop"],
	khulnaOwner: ["খুলনা সিটি · নিজস্ব দোকান", "KCC · Owned shop"],
	khulnaRenewal: ["খুলনা সিটি · নবায়ন", "KCC · Renewal"],
	documents: ["বিআরটিএ · লার্নার", "BRTA · Learner"],
	personal: ["বিআরটিএ · লার্নার ও মূল লাইসেন্স", "BRTA · Learner and full licence"],
	tenant: ["ডিএনসিসি · ভাড়া দোকান", "DNCC · Rented shop"],
	owner: ["ডিএনসিসি · নিজস্ব দোকান", "DNCC · Owned shop"],
	shopRenewal: ["ডিএনসিসি · ট্রেড লাইসেন্স নবায়ন", "DNCC · Trade licence renewal"],
} satisfies Partial<Record<Rule, Pair>>;
type Checklist = keyof typeof headings;
const hasList = (key: Rule): key is Checklist => Object.hasOwn(headings, key);

// Only split claims already selected by evaluate(). A check records preparation,
// including checks of applicability. It never changes eligibility or evidence.
type Group = { items: Pair[]; note?: Pair };
const tasks: Partial<Record<Id, Group>> = {
	kccNew: {
		items: [
			[
				"তথ্যসেবা কেন্দ্রের আবেদন ফরম",
				"Application form from the KCC information service centre",
			],
			["জাতীয় পরিচয়পত্রের কপি", "Copy of national ID"],
			["দুই কপি পাসপোর্ট সাইজের ছবি", "Two passport-size photos"],
			["ব্যবসা প্রতিষ্ঠানের ছবি", "Photo of the business premises"],
		],
		note: [
			"এগুলো খুলনা সিটির সরাসরি আবেদনের জন্য। অনলাইনের তালিকা আলাদা হতে পারে।",
			"For the paper route in Khulna city. The online list may differ.",
		],
	},
	kccRent: {
		items: [["ভাড়ার চুক্তিপত্রের কপি", "Copy of rental agreement"]],
		note: ["জায়গা ভাড়া নেওয়ার প্রমাণ।", "Evidence that you rent the premises."],
	},
	kccOwn: {
		items: [["হালনাগাদ হোল্ডিং করের কপি", "Copy of current holding-tax evidence"]],
		note: ["শুধু নিজের জায়গার ক্ষেত্রে।", "For premises you own."],
	},
	kccRenew: {
		items: [
			["আগের লাইসেন্সের কপি", "Copy of the previous licence"],
			[
				"পরিবর্তন হলে বাড়তি কাগজ যাচাই",
				"Check additional papers if details have changed",
			],
		],
	},
	learner: {
		items: [["বিআরটিএ পোর্টালে অ্যাকাউন্ট", "BRTA portal account"]],
	},
	papers: {
		items: [
			["জাতীয় পরিচয়পত্রের কপি", "Copy of national ID"],
			[
				"নিবন্ধিত চিকিৎসকের সনদ · ফরম ২",
				"Registered doctor's certificate · Form 2",
			],
			["সদ্য তোলা পাসপোর্ট সাইজের রঙিন ছবি", "Recent passport-size colour photo"],
			["বর্তমান ঠিকানার প্রমাণ", "Proof of current address"],
			["ফি পরিশোধের প্রমাণ", "Proof of fee payment"],
		],
		note: [
			"লার্নারের জন্য ফরম ১ বা অনলাইনে আবেদন করতে এই কাগজগুলো প্রস্তুত রাখুন।",
			"Prepare these for the learner application using Form 1 or the electronic process.",
		],
	},
	certificate: {
		items: [
			[
				"অষ্টম শ্রেণি বা সমমান পাসের সনদ",
				"Class VIII or equivalent pass certificate",
			],
			["ঠিকানার জন্য ইউটিলিটি বিল যাচাই", "Check the utility bill for your address"],
		],
		note: [
			"এনআইডির ঠিকানা আলাদা হলে বর্তমান ঠিকানার বিল বা ওয়ার্ড কাউন্সিলর বা ইউনিয়ন পরিষদের দেওয়া বসবাসের প্রমাণের কথা সেবা সনদে আছে। জমার আগে পোর্টালে মিলিয়ে নিন।",
			"If your NID address differs, the charter lists a current utility bill or residence proof from the ward councillor or Union Parishad. Check the portal before filing.",
		],
	},
	test: {
		items: [
			["স্বাস্থ্য ও পরীক্ষার শর্ত যাচাই", "Check fitness and driving test conditions"],
		],
	},
	apply: {
		items: [
			[
				"মূল লাইসেন্সের জন্য সত্যায়িত এনআইডির কপি",
				"Attested ID copy for the full licence",
			],
		],
	},
	shopId: {
		items: [
			["মালিকের ছবি", "Owner’s photo"],
			["জাতীয় পরিচয়পত্রের কপি", "Copy of national ID"],
			["অনাপত্তি সনদ", "No-objection certificate"],
			["মূলধনের প্রমাণ", "Proof of capital"],
		],
		note: [
			"অনাপত্তি সনদ কে দেবেন এবং মূলধনের কোন প্রমাণ চলবে, ডিএনসিসির রাজস্ব বিভাগে জেনে নিন।",
			"Ask DNCC Revenue who must issue the certificate and which proof of capital it accepts.",
		],
	},
	rent: {
		items: [["ভাড়ার চুক্তিপত্র", "Rental agreement"]],
		note: [
			"দোকানের জায়গা ভাড়া নেওয়ার প্রমাণ হিসেবে রাখুন।",
			"Keep this as proof that you rent the premises.",
		],
	},
	own: {
		items: [["দলিল বা পর্চা", "Property deed or porcha"]],
		note: [
			"দোকানের জায়গার মালিকানা দেখাতে একটি প্রস্তুত রাখুন।",
			"Prepare one as evidence that you own the premises.",
		],
	},
	holding: {
		items: [
			[
				"হোল্ডিং করের রশিদ প্রযোজ্য কি না যাচাই",
				"Check if a holding-tax receipt applies",
			],
		],
	},
	newTax: {
		items: [
			[
				"নতুন আবেদনে টিআইএন সনদের শর্ত যাচাই",
				"Check TIN certificate conditions for a new licence",
			],
		],
	},
	issueSteps: {
		items: [
			[
				"আবেদনের আগে কাগজ ও ফি মিলিয়ে নেওয়া",
				"Confirm documents and fees before applying",
			],
		],
	},
	shopRenew: {
		items: [
			["আগের অ্যাকাউন্ট ও লাইসেন্স যাচাই", "Check your account and previous licence"],
		],
	},
	renewTax: {
		items: [
			["রিটার্নের প্রমাণ প্রযোজ্য কি না যাচাই", "Check whether return proof applies"],
		],
	},
	renewVat: {
		items: [["বিআইএন বা তালিকাভুক্তির প্রমাণ যাচাই", "Check BIN or enlistment proof"]],
	},
};

const checked = new Set<string>();
const nextSteps = new Map<Checklist, number>();
// Both learner views prepare the same documents. New, owned and renewed
// shop applications are separate so a tick cannot carry across premises.
const tag = (key: Checklist, id: Id, n: number) =>
	`${key === "documents" ? "personal" : key}/${id}/${n}`;

export function clearPreparation(key?: Rule) {
	if (key === undefined) {
		checked.clear();
		nextSteps.clear();
	} else if (hasList(key)) {
		for (const id of rules[key].claims) {
			tasks[id]?.items.forEach((_, n) => {
				checked.delete(tag(key, id, n));
			});
		}
		nextSteps.delete(key);
	}
}

const actions: Pair[] = [
	["বাকি কাগজ গুছিয়ে নেব", "Gather pending documents"],
	["কোন শর্ত প্রযোজ্য জেনে নেব", "Check which rules apply"],
	["জমার আগে মিলিয়ে নেব", "Review before filing"],
];

function saveText(text: string) {
	const a = el("a");
	const url = URL.createObjectURL(
		new Blob([text], { type: "text/plain;charset=utf-8" }),
	);
	try {
		a.href = url;
		a.download = "LegalPath-BD-draft.txt";
		a.hidden = true;
		document.body.append(a);
		a.click();
	} finally {
		a.remove();
		setTimeout(() => URL.revokeObjectURL(url), 1000);
	}
}

export function preparation(
	key: Rule,
	en: boolean,
	citation: (id: Id) => HTMLElement,
	evidenceLabel: (id: Id) => string,
	refreshResult: () => void,
): HTMLElement {
	const t = (bn: string, english: string) => (en ? english : bn);
	const local = (pair: Pair) => pair[en ? 1 : 0];
	const number = (value: number) =>
		en
			? String(value)
			: String(value).replace(/\d/g, (n) => "০১২৩৪৫৬৭৮৯"[Number(n)] ?? "");
	const box = el("article", "preparation");
	const rule = evaluate(key);
	const stop = () => {
		clearPreparation(key);
		if (box.isConnected && !evaluate(key)) {
			refreshResult();
			return box;
		}
		const message = el(
			"p",
			"signal unknown",
			t(
				"তথ্য আবার যাচাই করা দরকার। আপাতত তালিকা বা খসড়া দেওয়া যাচ্ছে না।",
				"Evidence needs review. The checklist and draft are unavailable.",
			),
		);
		message.setAttribute("role", "alert");
		box.replaceChildren(message);
		return box;
	};
	if (!rule || !hasList(key)) return stop();
	const groups = rule.claims.filter((id) => id !== "age" && id !== "education");
	const title = local(headings[key]);
	const top = el("div", "prep-overview");
	const progress = el("progress");
	progress.setAttribute(
		"aria-label",
		t("প্রস্তুতির অগ্রগতি", "Preparation progress"),
	);
	const count = el("span", "prep-count");
	count.setAttribute("role", "status");
	const caption = el("div", "prep-row");
	caption.append(el("strong", "", title), count);
	top.append(
		caption,
		progress,
		el(
			"span",
			"sub",
			t(
				"কাগজ প্রস্তুত হলে বা শর্ত যাচাই করে টিক দিন। পাতা রিলোড করলে টিক মুছে যাবে।",
				"Tick each item once prepared or checked. Reloading clears your progress.",
			),
		),
	);
	box.append(top);
	const marks: string[] = [];
	function refresh() {
		const done = marks.filter((mark) => checked.has(mark)).length;
		progress.max = marks.length;
		progress.value = done;
		count.textContent = t(
			`মিলিয়েছেন ${number(done)}টি · বাকি ${number(marks.length - done)}টি`,
			`${done} checked · ${marks.length - done} pending`,
		);
	}
	for (const id of groups) {
		const group = tasks[id];
		if (!group?.items.length) return stop();
		const block = el("div", "step");
		block.dataset.claim = id;
		block.append(el("small", "evidence", evidenceLabel(id)));
		group.items.forEach((item, n) => {
			const mark = tag(key, id, n);
			marks.push(mark);
			const label = el("label");
			const input = el("input");
			input.type = "checkbox";
			input.autocomplete = "off";
			input.checked = checked.has(mark);
			input.onchange = () => {
				if (!box.isConnected || !evaluate(key)) {
					stop();
					return;
				}
				if (input.checked) checked.add(mark);
				else checked.delete(mark);
				refresh();
			};
			label.append(input, el("span", "", local(item)));
			block.append(label);
		});
		block.append(el("p", "sub", local(group.note ?? getEntry(id).summary)));
		if (id === "papers") {
			for (const [ref, bn, eng] of [
				["learnerform", "বিআরটিএর ফরম ১", "BRTA Form 1"],
				["medical", "বিআরটিএর ফরম ২", "BRTA Form 2"],
			] as const) {
				const medical = el("a", "source", t(bn, eng));
				medical.target = "_blank";
				medical.rel = "noopener noreferrer";
				medical.href = sources[ref].url;
				medical.append(icon("external", 16));
				block.append(medical);
			}
		}
		block.append(citation(id));
		box.append(block);
	}
	refresh();

	const draft = el("details", "prep-draft");
	const summary = el(
		"summary",
		"",
		t("প্রস্তুতির খসড়া রাখুন", "Save a preparation draft"),
	);
	const field = el("label", "prep-field", t("আমার পরের কাজ", "My next step"));
	const select = el("select");
	select.autocomplete = "off";
	for (const action of actions) select.append(el("option", "", local(action)));
	select.selectedIndex = nextSteps.get(key) ?? 0;
	select.onchange = () => {
		if (box.isConnected && actions[select.selectedIndex])
			nextSteps.set(key, select.selectedIndex);
	};
	field.append(select);
	const note = t(
		"নিজের প্রস্তুতির খসড়া। এটি সরকারি ফরম বা অনুমোদন নয়। কোথাও জমা হবে না।",
		"Personal planning draft only. This is not an official form or approval. Nothing is submitted.",
	);
	const feedback = el("div", "sub");
	feedback.setAttribute("role", "status");
	const download = () => {
		const action = actions[select.selectedIndex];
		const current = evaluate(key);
		if (!box.isConnected || !current || !action) return void stop();
		const driving = key === "documents" || key === "personal";
		const kcc = key.startsWith("khulna");
		// Assemble only from reviewed values, task IDs and a bounded choice.
		// Never export DOM text, search input, uploaded files or OCR output.
		const lines = [
			`LegalPath BD · ${title}`,
			note,
			driving
				? t(
						"সাধারণ আবেদনের প্রস্তুতি। লার্নারের নিয়ম ও কাগজপত্র বিআরটিএতে মিলিয়ে নিন।",
						"Standard application only. Confirm learner procedures and documents with BRTA.",
					)
				: kcc
					? t(
							"শুধু খুলনা সিটির একক মালিকানার সাধারণ খুচরা দোকান।",
							"Khulna city, single-owner ordinary retail only.",
						)
					: t(
							"শুধু ঢাকা উত্তরে একক মালিকানার সাধারণ খুচরা দোকান। সব অনুমতি বা কর দায় এই তালিকা দিয়ে নির্ধারণ করা যায় না।",
							"Dhaka North, single-owner ordinary retail only. This list cannot determine all permits or tax liabilities.",
						),
			(driving ? sources.bsp : kcc ? sources.khulna : sources.portal).url,
			`${current.id} · ${current.version}`,
			t("উৎস আবার পর্যালোচনার তারিখ ", "Source review due ") + current.until,
			t("আমার পরের কাজ — ", "My next step — ") + local(action),
			t("টিক মানে প্রস্তুত বা যাচাই করেছি।", "Ticks mean prepared or checked."),
		];
		if (kcc)
			lines.push(
				t(
					"খুলনা সিটির সরাসরি আবেদন। অনলাইনের নিয়ম, কর ও অন্য অনুমতি আলাদা করে যাচাই করুন।",
					"Khulna paper route only. Check online instructions, taxes and other permits separately.",
				),
			);
		if (key === "tenant" || key === "owner" || key === "shopRenewal")
			lines.push(
				t(
					"ঢাকা উত্তরের অনলাইন নির্দেশনা। সেবা সনদে কাগজপত্র ও পরিশোধের পদ্ধতি ভিন্ন হতে পারে। রাজস্ব বিভাগে যাচাই করুন।",
					"DNCC online guidance. The charter may differ on paperwork and payments. Check with Revenue.",
				),
				sources.northcharter.url,
			);
		for (const id of groups) {
			const entry = getEntry(id);
			const group = tasks[id];
			if (!group) return void stop();
			lines.push("", `${local(entry.title)} · ${evidenceLabel(id)}`);
			group.items.forEach((item, n) => {
				lines.push(
					(checked.has(tag(key, id, n)) ? "[x] " : "[ ] ") + local(item),
				);
			});
			lines.push(local(group.note ?? entry.summary));
			for (const ref of entry.refs) {
				const source = sources[ref];
				lines.push(`${source.title} · ${source.locator} · ${source.url}`);
			}
			if (id === "papers")
				lines.push(sources.learnerform.url, sources.medical.url);
		}
		try {
			saveText(lines.join("\r\n"));
			feedback.textContent = t(
				"ডাউনলোড ফোল্ডারে দেখুন।",
				"Check your downloads folder.",
			);
		} catch {
			feedback.textContent = t(
				"খসড়া তৈরি করা যায়নি। আবার চেষ্টা করুন।",
				"Could not create the draft. Try again.",
			);
		}
	};
	draft.append(
		summary,
		el("p", "sub", note),
		field,
		el(
			"p",
			"sub",
			t(
				"টিক, বাকি কাজ ও সরকারি লিংক এই ডিভাইসে ফাইলে থাকবে। তালিকা মুছলেও ফাইল থাকবে।",
				"The file includes ticks, pending items and official links. Clearing this list leaves the downloaded file on your device.",
			),
		),
		btn(
			t("খসড়া নামান (.txt)", "Download draft (.txt)"),
			download,
			"primary prep-download",
		),
		btn(
			t("পছন্দ মুছুন", "Reset choice"),
			() => {
				nextSteps.delete(key);
				select.selectedIndex = 0;
				feedback.textContent = "";
			},
			"text",
		),
		feedback,
	);
	top.append(
		btn(
			t("খসড়া তৈরি করুন", "Prepare a draft"),
			() => {
				draft.open = true;
				summary.focus();
				draft.scrollIntoView({ block: "start" });
			},
			"text",
		),
	);
	box.append(draft);
	return box;
}
