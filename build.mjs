import { core, publicFiles, vendor as approvedVendors } from "./assets.mjs";
import "./register.mjs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
	cpSync,
	mkdirSync,
	readFileSync,
	writeFileSync,
	readdirSync,
} from "node:fs";
mkdirSync("dist", { recursive: true });
execFileSync(process.execPath, ["node_modules/typescript/bin/tsc"], {
	stdio: "inherit",
});
const { checkEvidence } = await import("./baseline.mjs");
checkEvidence();
for (const file of publicFiles) cpSync(`public/${file}`, `dist/${file}`);
const font = "node_modules/@fontsource-variable/noto-sans-bengali/";
for (const lang of ["bengali", "latin"])
	cpSync(
		`${font}files/noto-sans-bengali-${lang}-wght-normal.woff2`,
		`dist/${lang}.woff2`,
	);
cpSync(`${font}LICENSE`, "dist/font-license.txt");
const vendor = "dist/vendor/";
mkdirSync(vendor, { recursive: true });
for (const name of ["pdf.min.mjs", "pdf.worker.min.mjs"])
	cpSync(`node_modules/pdfjs-dist/build/${name}`, vendor + name);
for (const name of [
	"worker.min.js",
	"tesseract.min.js",
	"tesseract.min.js.LICENSE.txt",
	"worker.min.js.LICENSE.txt",
])
	cpSync(`node_modules/tesseract.js/dist/${name}`, vendor + name);
for (const name of readdirSync("node_modules/tesseract.js-core"))
	if (name.endsWith("-lstm.wasm.js"))
		cpSync(`node_modules/tesseract.js-core/${name}`, vendor + name);
for (const code of ["ben", "eng"])
	cpSync(
		`node_modules/@tesseract.js-data/${code}/4.0.0_best_int/${code}.traineddata.gz`,
		`${vendor + code}.traineddata.gz`,
	);
for (const pkg of ["pdfjs-dist", "tesseract.js-core", "tesseract.js"])
	cpSync(
		`node_modules/${pkg}${pkg === "tesseract.js" ? "/LICENSE.md" : "/LICENSE"}`,
		`${vendor + pkg}-license.txt`,
	);
for (const file of approvedVendors)
	if (!readFileSync(vendor + file).length) throw Error("Missing vendor asset");
const list = core.map((name) => `/${name}`);
const hash = createHash("sha256")
	.update(readFileSync("package-lock.json"))
	.update(readFileSync("worker.js"));
const digests = {};
for (const path of list) {
	const bytes = readFileSync(`dist${path}`);
	hash.update(path).update(bytes);
	digests[path] = createHash("sha256").update(bytes).digest("hex");
}
digests["/"] = digests["/index.html"];
const version = hash.digest("hex").slice(0, 16);
writeFileSync(
	"dist/sw.js",
	`const version="legalpath-${version}", digests=${JSON.stringify(digests)};\n${readFileSync("worker.js", "utf8")}`,
);
console.log("Built", version, list.length, "core assets");
