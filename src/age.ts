import { today } from "./law.js";
import { btn, el } from "./ui.js";

// Input guard against truncated years. The yes/no route has no upper age limit.
const firstDate = "1900-01-01";

function calendarDate(value: unknown): value is string {
	return (
		typeof value === "string" &&
		/^\d{4}-\d{2}-\d{2}$/.test(value) &&
		value >= firstDate &&
		Number.isFinite(Date.parse(value)) &&
		new Date(value).toISOString().slice(0, 10) === value
	);
}

export function ageAnswer(value: unknown, asOf = today()) {
	if (value == null || value === "") return "missing";
	if (!calendarDate(value) || !calendarDate(asOf) || value > asOf)
		return "invalid";
	const years = Number(asOf.slice(0, 4)) - Number(value.slice(0, 4));
	if (years !== 18) return years > 18 ? "adult" : "minor";
	// Do not pick a legal anniversary for a leap-day birth without BRTA guidance.
	if (value.endsWith("02-29") && asOf.endsWith("02-28")) return "confirm";
	return asOf.slice(5) >= value.slice(5) ? "adult" : "minor";
}

export function ageControl(
	en: boolean,
	onAnswer: (adult: boolean) => void,
): HTMLElement {
	const t = (bn: string, english: string) => (en ? english : bn);
	const box = el("details", "age-check");
	const label = el("label", "", t("জন্মতারিখ", "Date of birth"));
	const input = el("input");
	input.id = "birth-date";
	label.htmlFor = input.id;
	input.type = "date";
	input.min = firstDate;
	input.max = today();
	input.autocomplete = "off";
	const notice = el("p", "age-error");
	notice.id = "birth-error";
	notice.setAttribute("role", "alert");
	input.setAttribute("aria-describedby", notice.id);

	function clearNotice() {
		notice.textContent = "";
		input.removeAttribute("aria-invalid");
	}
	input.addEventListener("input", clearNotice);
	box.addEventListener("toggle", () => {
		if (!box.open) {
			input.value = "";
			clearNotice();
		}
	});

	function check() {
		const answer = input.validity.badInput ? "invalid" : ageAnswer(input.value);
		if (answer === "adult" || answer === "minor") {
			input.value = "";
			onAnswer(answer === "adult");
			return;
		}
		if (answer === "confirm") {
			notice.textContent = t(
				"২৯ ফেব্রুয়ারি জন্ম হলে আজ ১৮ বছর পূর্ণ ধরা হবে কি না, বিআরটিএতে নিশ্চিত করুন।",
				"For a 29 February birthday, confirm with BRTA whether you count as 18 today.",
			);
			notice.scrollIntoView({ block: "nearest" });
			return;
		}
		input.setAttribute("aria-invalid", "true");
		notice.textContent =
			answer === "missing"
				? t(
						"জন্মতারিখ দিন বা উপরে হ্যাঁ বা না বাছুন।",
						"Enter a birth date or choose Yes or No above.",
					)
				: t(
						"সঠিক জন্মতারিখ দিন। এখানে ১ জানুয়ারি ১৯০০ থেকে আজ পর্যন্ত তারিখ দেওয়া যায়।",
						"Enter a valid date between 1 January 1900 and today.",
					);
		input.focus();
		notice.scrollIntoView({ block: "nearest" });
	}
	box.append(
		el(
			"summary",
			"",
			t("জন্মতারিখ দিয়ে বয়স মিলিয়ে নিন", "Check by date of birth"),
		),
		el(
			"p",
			"sub",
			t(
				"এই ডিভাইসেই হিসাব হবে। অ্যাপটি জন্মতারিখ সংরক্ষণ করে না।",
				"Calculated on this device. This app does not save your birth date.",
			),
		),
		label,
		input,
		btn(t("বয়স যাচাই করুন", "Check age"), check, "secondary"),
		notice,
	);
	return box;
}
