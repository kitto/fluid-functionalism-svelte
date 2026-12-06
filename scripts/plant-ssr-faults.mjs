// Plants faults that the server-render check (scripts/verify-ssr.mjs) must catch, then reads
// its JSON to confirm it did. CI runs this after the real check: plant, build again, check the
// pages below (expect these changes reported).
//
//   node scripts/plant-ssr-faults.mjs apply
//   node scripts/plant-ssr-faults.mjs pages        (prints --only arguments for the check)
//   node scripts/plant-ssr-faults.mjs expect ssr.json
//
// The faults:
//   first-frame  motionStyle renders nothing, so every motion element is drawn by its classes
//                alone until hydration: a sidebar rail is 0px wide, then snaps to 256px.
//   probe        A sidebar row's label waits for its text to be read once the page is up: the
//                server draws the row's text unwrapped, and hydration swaps in the label cells.
import { readFileSync, writeFileSync } from 'node:fs';

const FAULTS = [
	{
		name: 'first-frame',
		file: 'registry/default/lib/motion/motion.svelte.ts',
		find: `	const { initial, animate: target } = untrack(props);`,
		replace: `	const { initial, animate: target } = untrack(props);
	if (initial !== null) return extra ?? undefined;`,
		page: 'desktop /docs/sidebar',
		// The demo shells' rails are 0px wide in the HTML, so their insets narrow at hydration.
		expect: /^resized: main\[data-slot=sidebar-inset\] > header/,
	},
	{
		name: 'probe',
		file: 'registry/default/sidebar-core/sidebar-core.svelte.ts',
		find: `			return !mounted || text !== null;`,
		replace: `			return mounted && text !== null;`,
		page: 'desktop /docs/sidebar',
		expect: /^added: .*span\.inline-grid/,
	},
];

const [command, jsonPath] = process.argv.slice(2);

if (command === 'apply') {
	for (const fault of FAULTS) {
		let source = readFileSync(fault.file, 'utf8');
		// A fault that no longer applies would make the check pass for the wrong reason.
		if (!source.includes(fault.find)) {
			console.error(`${fault.name}: the code to plant into has moved in ${fault.file}`);
			process.exit(2);
		}
		source = source.replace(fault.find, fault.replace);
		writeFileSync(fault.file, source);
		console.error(`planted ${fault.name} in ${fault.file}`);
	}
} else if (command === 'pages') {
	const pages = new Set(FAULTS.map((f) => f.page.split(' ')));
	const args = new Set();
	for (const [viewport, path] of pages) args.add(`--viewport ${viewport} --only ${path}`);
	console.log([...args].join(' '));
} else if (command === 'expect' && jsonPath) {
	/** @type {Record<string, { found: string[], unexpected: string[] }>} */
	const report = JSON.parse(readFileSync(jsonPath, 'utf8'));
	let missed = 0;
	for (const fault of FAULTS) {
		const lines = report[fault.page]?.unexpected ?? [];
		const hit = lines.find((line) => fault.expect.test(line));
		if (!hit) missed++;
		console.error(
			`${hit ? 'caught' : 'MISSED'} ${fault.name} on ${fault.page}${hit ? `: ${hit}` : ''}`,
		);
	}
	process.exit(missed ? 1 : 0);
} else {
	console.error('usage: plant-ssr-faults.mjs apply | pages | expect <ssr.json>');
	process.exit(2);
}
