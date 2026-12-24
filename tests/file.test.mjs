import test from "node:test";
import assert from "node:assert/strict";
import { maxBytes, poorOCR, validateFile } from "../dist/validate.js";

const pdf = "application/pdf";
const png = "image/png";
const jpg = "image/jpeg";
const ascii = (text) => new TextEncoder().encode(text);

// Header fixtures exercise preflight only. Decoding requires the reader tests.
function pdfEnvelope(length) {
	const data = new Uint8Array(length);
	data.set(ascii("%PDF-1.7\r\n"));
	data.set(ascii("\n%%EOF\n"), length - 7);
	return data;
}
function pngEnvelope(width = 1, height = 1) {
	const data = new Uint8Array(58);
	const v = new DataView(data.buffer);
	data.set([137, 80, 78, 71, 13, 10, 26, 10]);
	v.setUint32(8, 13);
	data.set(ascii("IHDR"), 12);
	v.setUint32(16, width);
	v.setUint32(20, height);
	v.setUint32(33, 1);
	data.set(ascii("IDAT"), 37);
	data.set(ascii("IEND"), 50);
	return data;
}
function jpegEnvelope(width, height, frame = 0xc0) {
	return new Uint8Array([
		0xff,
		0xd8,
		0xff,
		0xe1,
		0,
		6,
		0xff,
		0xc0,
		0,
		0,
		0xff,
		frame,
		0,
		11,
		8,
		height >> 8,
		height,
		width >> 8,
		width,
		1,
		1,
		0x11,
		0,
		0xff,
		0xda,
		0,
		8,
		1,
		1,
		0,
		0,
		63,
		0,
		42,
		0xff,
		0xd9,
	]);
}

test("accept the PDF size limit, refuse missing markers and MIME substitutions", () => {
	assert.equal(maxBytes, 4_194_304);
	assert.equal(validateFile(pdf, pdfEnvelope(maxBytes)), "pdf");
	assert.throws(() => validateFile(pdf, pdfEnvelope(maxBytes + 1)));
	assert.throws(() => validateFile(pdf, new Uint8Array()));
	assert.throws(() => validateFile(pdf, ascii("%PDF-1.7\nno end")));
	assert.throws(() => validateFile(pdf, ascii("%PDF-1.7\n%%EOF\n<html>")));
	assert.throws(() => validateFile(pdf, ascii("x%PDF-1.7\n%%EOF")));
	assert.throws(() => validateFile("image/svg+xml", ascii("<svg/>")));
	assert.throws(() => validateFile(jpg, pngEnvelope()));
	assert.throws(() => validateFile(png, pdfEnvelope(128)));
	assert.throws(() => validateFile(pdf, jpegEnvelope(1, 1)));
});

test("PNG and JPEG enforce both dimension and area bounds before decoding", () => {
	for (const [type, make] of [
		[png, pngEnvelope],
		[jpg, jpegEnvelope],
	]) {
		for (const [w, h] of [
			[4096, 1],
			[1, 4096],
			[3000, 2000],
		]) {
			assert.equal(validateFile(type, make(w, h)), "image");
		}
		for (const [w, h] of [
			[0, 1],
			[1, 0],
			[4097, 1],
			[1, 4097],
			[3000, 2001],
		]) {
			assert.throws(() => validateFile(type, make(w, h)));
		}
		const sample = make(2, 3);
		for (let n = 0; n < sample.length; n++)
			assert.throws(() => validateFile(type, sample.subarray(0, n)));
	}
});

test("refuse malformed lengths, disguised animation or frame metadata", () => {
	const data = pngEnvelope();
	data.set(ascii("acTL"), 37);
	assert.throws(() => validateFile(png, data));
	const overflow = pngEnvelope();
	overflow[33] = 255;
	assert.throws(() => validateFile(png, overflow));
	assert.equal(validateFile(jpg, jpegEnvelope(640, 480, 0xc2)), "image");
	const jpeg = jpegEnvelope(3, 2);
	jpeg[5] = 1;
	assert.throws(() => validateFile(jpg, jpeg));
	assert.throws(() => validateFile(jpg, jpegEnvelope(3, 2, 0xc7)));
});

test("flag poor, garbled and unscored OCR, including Bangla input", () => {
	for (const score of [-1, 0, 74.99, NaN, Infinity, 101])
		assert.equal(poorOCR("নথি", score), true);
	for (const text of ["", " \n ", "?????", "#!@৬@", "x\ufffd", "a\u202eb"])
		assert.equal(poorOCR(text, 95), true);
	assert.equal(poorOCR("ড্রাইভিং লাইসেন্স ২০২৬", 75), false);
	assert.equal(poorOCR("Driving licence", 100), false);
});
