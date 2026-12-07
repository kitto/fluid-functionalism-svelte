// Plants faults that the motion sweep (scripts/motion-sweep.mjs) must catch, then reads its
// JSON to confirm it did. CI runs this after the real sweep: plant, build again, sweep the
// pages the faults are on (expect these failures). Each sits in a component the visual
// check's hand-written traces don't cover, so a catch is the sweep's own.
//
//   node scripts/plant-motion-faults.mjs apply
//   node scripts/plant-motion-faults.mjs pages            the pages to sweep, for --pages
//   node scripts/plant-motion-faults.mjs expect planted.json clean.json
//
// A fault counts as caught on a step that fails with it planted and passed without it
// (clean.json, the same pages swept before planting): a step that fails anyway proves
// nothing about the fault.
//
// The faults:
//   tabs-snap         The tabs' selection indicator jumps to the new tab instead of riding
//                     spring.moderate: a lost transition on a press. (A neighbouring token,
//                     spring.slow, is not a fault this catches: on a tab's short travel it
//                     stays inside the frame of slack the comparison needs between runs.)
//   accordion-turn    The accordion chevron turns 180° open instead of 90°: a wrong value,
//                     drawn by a wrapper that paints nothing (rotation adds up the tree).
//   color-picker-cut  The color picker's popover unmounts the moment it closes: a missing
//                     exit.
import { readFileSync, writeFileSync } from 'node:fs';

const FAULTS = [
	{
		name: 'tabs-snap',
		file: 'registry/base/tabs/tabs.svelte',
		find: `										transition: {
											...spring.moderate,
											opacity: { duration: 0.08 },
										},`,
		replace: `										transition: {
											duration: 0,
											opacity: { duration: 0.08 },
										},`,
		page: '/docs/tabs',
		// A press on a tab moves the indicator.
		cases: [/^\/docs\/tabs .*: press tab /],
	},
	{
		name: 'accordion-turn',
		file: 'registry/base/accordion/accordion-trigger.svelte',
		find: 'animate: { rotate: isOpen ? 90 : 0 },',
		replace: 'animate: { rotate: isOpen ? 180 : 0 },',
		page: '/docs/accordion',
		cases: [/^\/docs\/accordion .*: press button /],
	},
	{
		name: 'color-picker-cut',
		file: 'registry/default/color-picker/color-picker-popover.svelte',
		find: `		if (open) return;
		const id = setTimeout(() => actionsRef.current?.unmount(), exitFallbackMs(spring.fast));`,
		replace: `		if (open) return;
		actionsRef.current?.unmount();
		const id = setTimeout(() => {}, exitFallbackMs(spring.fast));`,
		page: '/docs/color-picker',
		// The popover closing on Escape.
		cases: [/^\/docs\/color-picker .*: key Escape/],
	},
];

const [command, jsonPath, cleanPath] = process.argv.slice(2);

if (command === 'apply') {
	for (const fault of FAULTS) {
		const source = readFileSync(fault.file, 'utf8');
		// A fault that no longer applies would make the check pass for the wrong reason.
		if (!source.includes(fault.find)) {
			console.error(`${fault.name}: the code to plant into has moved in ${fault.file}`);
			process.exit(2);
		}
		writeFileSync(fault.file, source.replace(fault.find, fault.replace));
		console.error(`planted ${fault.name} in ${fault.file}`);
	}
} else if (command === 'pages') {
	console.log([...new Set(FAULTS.map((f) => f.page))].join(','));
} else if (command === 'expect' && jsonPath && cleanPath) {
	/** @type {{ results: Array<{ case: string, verdict: string, detail?: string }> }} */
	const { results } = JSON.parse(readFileSync(jsonPath, 'utf8'));
	/** @type {{ results: Array<{ case: string, verdict: string }> }} */
	const clean = JSON.parse(readFileSync(cleanPath, 'utf8'));
	const passedClean = new Set(clean.results.filter((r) => r.verdict === 'PASS').map((r) => r.case));
	let missed = 0;
	for (const fault of FAULTS) {
		for (const pattern of fault.cases) {
			// A script error is not a catch: the fault has to show up as a measured difference.
			const hits = results.filter(
				(r) =>
					pattern.test(r.case) &&
					r.verdict === 'FAIL' &&
					passedClean.has(r.case) &&
					!(r.detail ?? '').startsWith('script error'),
			);
			if (!hits.length) missed++;
			console.error(
				`${hits.length ? 'caught' : 'MISSED'} ${fault.name} (${pattern}): ${hits.length ? `${hits[0].case}: ${hits[0].detail}` : 'no failing step'}`,
			);
		}
	}
	process.exit(missed ? 1 : 0);
} else {
	console.error(
		'usage: plant-motion-faults.mjs apply | pages | expect <planted.json> <clean.json>',
	);
	process.exit(2);
}
