export const maxBytes = 4 * 1024 * 1024;

function dimensions(width: number, height: number) {
	return (
		width > 0 &&
		width <= 4096 &&
		height > 0 &&
		height <= 4096 &&
		width * height <= 6_000_000
	);
}

// W3C PNG §4.8 and §11. Accept one still image only. The decoder checks
// compressed pixels and CRCs. This preflight never inflates data.
function png(view: DataView) {
	if (
		view.byteLength < 57 ||
		view.getUint32(0) !== 0x89504e47 ||
		view.getUint32(4) !== 0x0d0a1a0a ||
		view.getUint32(8) !== 13 ||
		view.getUint32(12) !== 0x49484452 ||
		!dimensions(view.getUint32(16), view.getUint32(20))
	)
		return false;
	let data = false;
	let pos = 33;
	while (pos + 12 <= view.byteLength) {
		const length = view.getUint32(pos);
		const type = view.getUint32(pos + 4);
		pos += 12 + length;
		if (pos > view.byteLength) return false;
		switch (type) {
			case 0x49484452: // repeated IHDR
			case 0x6163544c: // acTL
			case 0x6663544c: // fcTL
			case 0x66644154: // fdAT
				return false;
			case 0x49444154: // IDAT
				if (length > 0) data = true;
				break;
			case 0x49454e44: // IEND
				return data && length === 0 && pos === view.byteLength;
		}
	}
	return false;
}

// ITU-T T.81 Annex B. Skip complete marker segments, including metadata
// containing embedded thumbnails, until the first scan.
function jpeg(view: DataView) {
	const end = view.byteLength - 2;
	if (end < 6 || view.getUint16(0) !== 0xffd8 || view.getUint16(end) !== 0xffd9)
		return false;
	let pos = 2;
	let frame = false;
	while (pos + 4 <= end) {
		if (view.getUint8(pos++) !== 0xff) return false;
		while (pos < end && view.getUint8(pos) === 0xff) pos++;
		if (pos + 3 > end) return false;
		const marker = view.getUint8(pos++);
		const length = view.getUint16(pos);
		if (length < 2 || pos + length > end) return false;
		if (marker === 0xda) return frame && length >= 8 && pos + length < end;
		if (marker >= 0xc0 && marker <= 0xc2) {
			if (
				frame ||
				length < 11 ||
				length !== 8 + 3 * view.getUint8(pos + 7) ||
				!dimensions(view.getUint16(pos + 5), view.getUint16(pos + 3))
			)
				return false;
			frame = true;
		} else if (
			marker !== 0xc4 &&
			marker !== 0xdb &&
			marker !== 0xdd &&
			marker !== 0xfe &&
			!(marker >= 0xe0 && marker <= 0xef)
		)
			return false;
		pos += length;
	}
	return false;
}

export function validateFile(mime: string, bytes: Uint8Array): "pdf" | "image" {
	if (
		!(bytes instanceof Uint8Array) ||
		!bytes.byteLength ||
		bytes.byteLength > maxBytes
	)
		throw new Error("Invalid file size");
	const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	if (mime === "application/pdf") {
		const head = String.fromCharCode(...bytes.subarray(0, 9));
		const tail = String.fromCharCode(...bytes.subarray(-1024));
		if (
			/^%PDF-(?:1\.[0-7]|2\.0)[\r\n]/.test(head) &&
			/[\r\n]%%EOF[\t\r\n ]*$/.test(tail)
		)
			return "pdf";
	}
	if (
		(mime === "image/png" && png(view)) ||
		(mime === "image/jpeg" && jpeg(view))
	)
		return "image";
	throw new Error("Invalid or unsupported document");
}

// Heuristic for review prompts only. A high score still requires user review.
export function poorOCR(text: string, confidence: number) {
	if (
		!Number.isFinite(confidence) ||
		confidence < 75 ||
		confidence > 100 ||
		typeof text !== "string" ||
		/[\uFFFD\u202a-\u202e\u2066-\u2069]/u.test(text)
	)
		return true;
	const compact = text.replace(/\s/g, "");
	const readable = compact.replace(/[^\p{L}\p{N}\p{M}]/gu, "");
	return (
		!/[\p{L}\p{N}]/u.test(readable) || readable.length < compact.length / 2
	);
}
