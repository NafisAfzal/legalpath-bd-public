// Terminating this dedicated worker also stops its nested Tesseract worker.
importScripts("/vendor/tesseract.min.js");
self.onmessage = async ({ data }) => {
	const root = `${self.location.origin}/vendor`;
	let reader;
	try {
		reader = await self.Tesseract.createWorker(["ben", "eng"], 1, {
			workerPath: `${root}/worker.min.js`,
			corePath: root,
			langPath: root,
			cacheMethod: "none",
			workerBlobURL: false,
			logging: false,
			errorHandler: () => self.postMessage(null),
		});
		const {
			data: { text, confidence },
		} = await reader.recognize(data);
		self.postMessage({
			text: text.slice(0, 12000),
			confidence,
			truncated: text.length > 12000,
		});
	} catch {
		self.postMessage(null);
	} finally {
		if (reader) await reader.terminate();
	}
};
