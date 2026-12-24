export const publicFiles = [
	"index.html",
	"logo.svg",
	"dhaka.svg",
	"style.css",
	"prepare.css",
	"recognize.js",
];
export const core = [
	...publicFiles,
	"bengali.woff2",
	"latin.woff2",
	"font-license.txt",
	"law.js",
	"age.js",
	"decision.js",
	"shop.js",
	"prepare.js",
	"coverage.js",
	"journey.js",
	"main.js",
	"reader.js",
	"registry.js",
	"retrieve.js",
	"validate.js",
	"ui.js",
];
export const vendor = [
	"pdf.min.mjs",
	"pdf.worker.min.mjs",
	"worker.min.js",
	"tesseract.min.js",
	"tesseract.min.js.LICENSE.txt",
	"worker.min.js.LICENSE.txt",
	"eng.traineddata.gz",
	"ben.traineddata.gz",
	"tesseract-core-lstm.wasm.js",
	"tesseract-core-simd-lstm.wasm.js",
	"tesseract-core-relaxedsimd-lstm.wasm.js",
	"pdfjs-dist-license.txt",
	"tesseract.js-core-license.txt",
	"tesseract.js-license.txt",
];
export const published = new Set(
	[...core, "sw.js", ...vendor.map((name) => `vendor/${name}`)].map(
		(name) => `/${name}`,
	),
);
