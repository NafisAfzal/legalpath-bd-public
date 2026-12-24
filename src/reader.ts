import { validateFile, poorOCR, maxBytes } from "./validate.js";
import { el, btn } from "./ui.js";
type Result = {
	smallImage?: boolean;
	text: string;
	confidence?: number;
	truncated: boolean;
};
type Translate = (bn: string, en: string) => string;
const limit = 12000;

// A stalled file read must be cancellable as well as the later parsing work.
function readBytes(file: File, signal: AbortSignal) {
	signal.throwIfAborted();
	return new Promise<Uint8Array<ArrayBuffer>>((resolve, reject) => {
		const input = new FileReader();
		const cancel = () => {
			input.abort();
			reject(Error("stopped"));
		};
		signal.addEventListener("abort", cancel, { once: true });
		input.onloadend = () => {
			signal.removeEventListener("abort", cancel);
			if (
				input.result instanceof ArrayBuffer &&
				input.result.byteLength === file.size
			)
				resolve(new Uint8Array(input.result));
			else reject(Error("read"));
		};
		input.readAsArrayBuffer(file);
	});
}

async function ocr(blob: Blob, signal: AbortSignal): Promise<Result> {
	signal.throwIfAborted();
	return new Promise((resolve, reject) => {
		const worker = new Worker("/recognize.js");
		const stop = () => {
			worker.terminate();
			signal.removeEventListener("abort", fail);
		};
		const fail = () => {
			stop();
			reject(Error("ocr"));
		};
		worker.onerror = fail;
		signal.addEventListener("abort", fail, { once: true });
		worker.onmessage = ({ data }) => {
			stop();
			if (typeof data?.text !== "string" || !Number.isFinite(data.confidence))
				return reject(Error("ocr"));
			resolve({
				text: data.text.slice(0, limit),
				confidence: data.confidence,
				truncated: data.truncated === true || data.text.length > limit,
			});
		};
		worker.onmessageerror = fail;
		try {
			worker.postMessage(blob);
		} catch {
			fail();
		}
	});
}
async function image(file: Blob, signal: AbortSignal) {
	const bmp = await createImageBitmap(file);
	const canvas = el("canvas");
	try {
		signal.throwIfAborted();
		if (
			bmp.width > 4096 ||
			bmp.height > 4096 ||
			bmp.width * bmp.height > 6_000_000
		)
			throw Error("size");
		const scale = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
		canvas.width = Math.max(1, Math.floor(bmp.width * scale));
		canvas.height = Math.max(1, Math.floor(bmp.height * scale));
		const ctx = canvas.getContext("2d");
		if (!ctx) throw Error("canvas");
		ctx.fillStyle = "#fff";
		ctx.fillRect(0, 0, canvas.width, canvas.height);
		ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
		return {
			blob: await png(canvas),
			smallImage: Math.max(bmp.width, bmp.height) < 400,
		};
	} finally {
		bmp.close();
		canvas.width = 0;
	}
}
function png(canvas: HTMLCanvasElement) {
	return new Promise<Blob>((resolve, reject) =>
		canvas.toBlob(
			(blob) => (blob ? resolve(blob) : reject(Error("canvas"))),
			"image/png",
		),
	);
}
async function pdf(
	bytes: Uint8Array,
	scan: boolean,
	signal: AbortSignal,
): Promise<Result | Blob> {
	const path = "/vendor/pdf.min.mjs";
	const lib: typeof import("pdfjs-dist") = await import(path);
	signal.throwIfAborted();
	const port = new Worker("/vendor/pdf.worker.min.mjs", { type: "module" });
	let worker: InstanceType<typeof lib.PDFWorker> | undefined;
	const stop = () => {
		port.terminate();
		worker?.destroy();
		worker = undefined;
	};
	signal.addEventListener("abort", stop, { once: true });
	try {
		worker = lib.PDFWorker.create({ port, verbosity: 0 });
		const task = lib.getDocument({
			data: bytes,
			worker,
			verbosity: 0,
			useWorkerFetch: false,
			useWasm: false,
			stopAtErrors: true,
			maxImageSize: 6_000_000,
			disableWorkerRendering: true,
			disableFontFace: true,
		});
		// PDF.js rejects password requests without a callback. Release the
		// loading task even when document setup fails.
		try {
			const doc = await task.promise;
			if (doc.numPages > 5) throw Error("pages");
			if (scan) {
				const page = await doc.getPage(1);
				const base = page.getViewport({ scale: 1 });
				const viewport = page.getViewport({
					scale: Math.min(2, 1800 / Math.max(base.width, base.height)),
				});
				if (
					!(
						viewport.width >= 1 &&
						viewport.width <= 1801 &&
						viewport.height >= 1 &&
						viewport.height <= 1801
					)
				)
					throw Error("dimensions");
				const canvas = el("canvas");
				canvas.width = Math.floor(viewport.width);
				canvas.height = Math.floor(viewport.height);
				try {
					await page.render({
						canvas,
						viewport,
						annotationMode: lib.AnnotationMode.DISABLE,
					}).promise;
					return await png(canvas);
				} finally {
					canvas.width = 0;
				}
			}
			let text = "";
			for (let n = 1; n <= doc.numPages && text.length < limit; n++) {
				signal.throwIfAborted();
				const page = await doc.getPage(n);
				const stream = page.streamTextContent().getReader();
				try {
					while (text.length < limit) {
						const { value, done } = await stream.read();
						if (done) break;
						for (const item of value.items) {
							if ("str" in item)
								text +=
									item.str.slice(0, limit - text.length) +
									(item.hasEOL ? "\n" : "");
							if (text.length >= limit) break;
						}
					}
				} finally {
					stream.releaseLock();
					// A truncated PDF can stall indefinitely waiting for stream cancellation.
					if (text.length >= limit) stop();
					page.cleanup();
				}
				text += "\n";
			}
			return { text: text.slice(0, limit), truncated: text.length >= limit };
		} finally {
			// A stopped port cannot reply to the asynchronous destroy request.
			if (!signal.aborted && worker) await task.destroy();
		}
	} finally {
		signal.removeEventListener("abort", stop);
		stop();
	}
}

async function inspect(file: File, scan: boolean, signal: AbortSignal) {
	const bytes = await readBytes(file, signal);
	signal.throwIfAborted();
	const kind = validateFile(file.type, bytes);
	if (kind === "image" && !scan) return null;
	if (kind === "image") {
		// Release the decoded bitmap before starting OCR.
		const { blob, smallImage } = await image(
			new Blob([bytes], { type: file.type }),
			signal,
		);
		return { ...(await ocr(blob, signal)), smallImage };
	}
	const result = await pdf(bytes, scan, signal);
	return result instanceof Blob ? ocr(result, signal) : result;
}

export function reader(main: HTMLElement, t: Translate) {
	const box = el("article", "reader");
	const pick = el("input");
	pick.type = "file";
	pick.autocomplete = "off";
	pick.accept = "application/pdf,image/png,image/jpeg";
	pick.setAttribute("aria-label", t("নথি বাছুন", "Select document"));
	const scan = el("input");
	scan.type = "checkbox";
	const choice = el("label");
	choice.append(
		scan,
		t(
			"ছবি বা স্ক্যান করা পিডিএফের প্রথম পাতায় OCR ব্যবহার করুন",
			"Use OCR for an image or the first page of a scanned PDF",
		),
	);
	const msg = el("p");
	msg.id = "reader-status";
	msg.setAttribute("role", "status");
	const field = el("textarea");
	field.setAttribute("aria-describedby", msg.id);
	field.maxLength = limit;
	field.autocomplete = "off";
	field.spellcheck = false;
	field.setAttribute(
		"aria-label",
		t("মিলিয়ে নিন ও সংশোধন করুন", "Review and correct text"),
	);
	field.hidden = true;
	let current: AbortController | undefined;
	function clear() {
		current?.abort();
		current = undefined;
		pick.value = "";
		field.value = "";
		scan.checked = false;
		field.hidden = true;
		msg.textContent = "";
		run.disabled = false;
		pick.disabled = false;
		scan.disabled = false;
	}
	const run = btn(
		t("লেখা পড়ুন", "Extract text"),
		() => void extract(),
		"primary",
	);
	const reset = btn(t("বন্ধ করে মুছুন", "Cancel and clear"), clear, "secondary");
	pick.onchange = () => {
		field.hidden = true;
		field.value = "";
		msg.textContent = "";
	};
	async function extract() {
		if (current) return;
		const file = pick.files?.[0];
		field.hidden = true;
		field.value = "";
		if (!file?.size || file.size > maxBytes) {
			msg.textContent = t(
				"৪ এমবির মধ্যে একটি নথি বাছুন।",
				"Choose a file up to 4 MiB.",
			);
			return;
		}
		const job = new AbortController();
		current = job;
		const timeout = setTimeout(() => job.abort(), 45000);
		run.disabled = pick.disabled = scan.disabled = true;
		msg.textContent = t("এই ডিভাইসে পড়া হচ্ছে…", "Reading on this device…");
		try {
			const result = await Promise.race([
				inspect(file, scan.checked, job.signal),
				new Promise<never>((_, reject) =>
					job.signal.addEventListener("abort", () => reject(Error("stopped")), {
						once: true,
					}),
				),
			]);
			if (current !== job) return;
			if (!result) {
				msg.textContent = t("ছবি পড়তে OCR বাছুন।", "Select OCR to read images.");
				return;
			}
			// Some PDF character maps yield NULs or visually ordered Bengali vowels.
			// Preserve the extracted sequence and flag the problem instead of guessing letters.
			const checkLayer =
				!scan.checked &&
				/[\u0980-\u09ff\uFFFD\p{Cc}]/u.test(
					result.text.replace(/[\t\n\r]/g, ""),
				);
			const text = result.text
				.replace(/\p{Cc}/gu, (c) =>
					["\n", "\r", "\t"].includes(c) ? c : "\uFFFD",
				)
				.replace(/[\u202a-\u202e\u2066-\u2069]/gu, "")
				.replace(/[\ud800-\udbff]$/u, "")
				.trim();
			if (!text) {
				msg.textContent = scan.checked
					? t(
							"লেখা বোঝা যায়নি। পরিষ্কার ছবি চেষ্টা করুন।",
							"No text recognised. Try a clearer image.",
						)
					: t(
							"লেখা পাওয়া যায়নি। স্ক্যান হলে OCR বাছুন।",
							"No text. Try OCR for a scan.",
						);
				return;
			}
			const poor = scan.checked && poorOCR(result.text, result.confidence ?? 0);
			msg.textContent =
				(result.truncated
					? t(
							"অক্ষরসীমায় পৌঁছেছে। কিছু লেখা বাদ যেতে পারে। ",
							"Preview limit reached. Some text may be missing. ",
						)
					: "") +
				(result.smallImage
					? t(
							"ছবি ছোট, অক্ষর ভুল হতে পারে। বড় ছবি দিয়ে চেষ্টা করুন। ",
							"Small image. Letters may be misread. Try a larger image. ",
						)
					: "") +
				(checkLayer
					? t(
							"পিডিএফের অক্ষর বা কারচিহ্ন এলোমেলো হতে পারে। প্রথম পাতায় OCR দিয়ে মিলিয়ে দেখুন। ",
							"PDF letters or vowel signs may be misplaced. Try OCR on page one to compare. ",
						)
					: "") +
				(poor ? t("লেখা স্পষ্ট নয়। ", "Low OCR confidence. ") : "") +
				t(
					"মূল নথির সঙ্গে মিলিয়ে ভুল ঠিক করুন। এই লেখা যাচাইকৃত নয়। ভাষা বদলালে বা পাতা ছাড়লে সংশোধনসহ লেখা মুছে যাবে।",
					"Check against the original. This text is unverified. Switching languages or leaving clears your edits.",
				);
			field.hidden = false;
			field.value = text;
			field.focus();
		} catch {
			if (current === job)
				msg.textContent = job.signal.aborted
					? t("সময় শেষ। ছোট নথি চেষ্টা করুন।", "Timed out. Try a smaller file.")
					: !navigator.onLine
						? t(
							"পড়া যায়নি। ইন্টারনেটে যুক্ত হয়ে পাতাটি আবার খুলুন। তারপর ফাইলটি আবার বাছুন।",
							"Could not read offline. Reconnect, reload the page and select the file again.",
						)
						: t(
							"পড়া যায়নি। ফাইলের ধরন, আকার ও পাসওয়ার্ড আছে কি না দেখুন। সংযোগ দেখে পাতাটি আবার খুলুন।",
							"Could not read file. Check its type, size and password protection. Check your connection and reload.",
						);
		} finally {
			clearTimeout(timeout);
			if (current === job) {
				current = undefined;
				pick.disabled = scan.disabled = run.disabled = false;
			}
		}
	}
	box.append(
		el(
			"p",
			"",
			t(
				"বেটায় ব্যক্তিগত তথ্যসহ নথি বাছবেন না। ফাইল এই ডিভাইসেই থাকে। মুছলে বা পাতা ছাড়লে লেখা চলে যায়। আইনি উত্তরে এই লেখা ব্যবহার হয় না।",
				"Use a sample without personal details during beta. Your file stays on this device. Leaving or clearing removes the preview. The legal guide never uses this text.",
			),
		),
		el(
			"p",
			"sub",
			t(
				"PDF, JPG বা PNG · সর্বোচ্চ ৪ এমবি · ৫ পাতা · ছবি ৬ মেগাপিক্সেল, প্রতি পাশে ৪০৯৬ পিক্সেল পর্যন্ত · প্রথম ১২,০০০ অক্ষর",
				"PDF, JPG or PNG · 4 MiB · 5 pages · 6 MP up to 4096 px per side · first 12,000 characters",
			),
		),
		pick,
		choice,
		el(
			"p",
			"sub",
			t(
				"বাংলা ও ইংরেজি ছাপার অক্ষরের জন্য। হাতের লেখায় ভুল হতে পারে। OCR চালাতে বেশি মেমোরি লাগে।",
				"For printed Bangla and English. Handwriting is unreliable. OCR uses extra memory.",
			),
		),
		run,
		reset,
		msg,
		field,
	);
	main.append(box);
	return clear;
}
