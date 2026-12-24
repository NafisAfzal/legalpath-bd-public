export function el<K extends keyof HTMLElementTagNameMap>(
	tag: K,
	cls = "",
	text = "",
) {
	const node = document.createElement(tag);
	if (cls) node.className = cls;
	if (text) node.textContent = text;
	return node;
}
export function btn(text: string, action: () => void, cls = "") {
	const b = el("button", cls, text);
	b.type = "button";
	b.onclick = action;
	return b;
}
const paths = {
	stop: "M8 3h8l5 5v8l-5 5H8l-5-5V8Z M8 12h8",
	unmet: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M9 9l6 6m0-6-6 6",
	warning: "M10.3 4a2 2 0 0 1 3.4 0l8 14a2 2 0 0 1-1.7 3H4a2 2 0 0 1-1.7-3Z M12 9v4m0 4v.1",
	info: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M12 11v5m0-9v.1",
	check: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M7 12l3 3 7-7",
	shop: "M4 11v10h16V11M3 4h18l1 5a3 3 0 0 1-5 2 3 3 0 0 1-5 0 3 3 0 0 1-5 0 3 3 0 0 1-5-2ZM9 21v-6h6v6",
	search: "M20.5 20.5 16 16M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0",
	moon: "M20.6 14.2A9 9 0 0 1 9.8 3.4a9 9 0 1 0 10.8 10.8Z",
	sun: "M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5",
	book: "M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14",
	file: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Zm0 0v6h6M8 12h8m-8 4h5",
	id: "M4 4h16q2 0 2 2v12q0 2-2 2H4q-2 0-2-2V6q0-2 2-2ZM14 10h5m-5 4h4M5 16q3-5 6 0m-1-6a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
	list: "M9 5H6q-2 0-2 2v13q0 2 2 2h12q2 0 2-2V7q0-2-2-2h-3M9 3h6v4H9ZM8 12l1 1 2-2m2 1h3m-8 5 1 1 2-2m2 1h3",
	car: "M3 11l2-6q.5-1 2-1h10q1.5 0 2 1l2 6M3 11h18q1 0 1 2v6h-3v-2H5v2H2v-6q0-2 1-2ZM6 14h1m10 0h1",
	refresh: "M20 10a8 8 0 1 0-1 7m1-13v6h-6M12 8v5l3 1",
	arrow: "M4 12h16m-7-7 7 7-7 7",
	external: "M14 4h6v6m0-6-10 10M10 5H6q-2 0-2 2v11q0 2 2 2h11q2 0 2-2v-4",
	globe:
		"M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M2 12h20m-10-10q-8 10 0 20 8-10 0-20",
	shield: "M12 2q5 3 9 3v6q0 7-9 11-9-4-9-11V5q4 0 9-3ZM8 12l3 3 5-6",
	home: "M3 10l9-8 9 8v11h-6v-7H9v7H3Z",
	back: "M20 12H4m7-7-7 7 7 7",
	chevron: "M9 6l6 6-6 6",
	law: "M3 9l9-6 9 6H3Zm2 3v6m5-6v6m4-6v6m5-6v6M2 21h20",
};
export function icon(name: keyof typeof paths, size = 20) {
	const ns = "http://www.w3.org/2000/svg";
	const s = document.createElementNS(ns, "svg");
	for (const [k, v] of Object.entries({
		viewBox: "0 0 24 24",
		width: String(size),
		height: String(size),
		fill: "none",
		stroke: "currentColor",
		"stroke-width": "1.8",
		"stroke-linecap": "round",
		"stroke-linejoin": "round",
		"aria-hidden": "true",
	}))
		s.setAttribute(k, v);
	const p = document.createElementNS(ns, "path");
	p.setAttribute("d", paths[name]);
	s.append(p);
	return s;
}
