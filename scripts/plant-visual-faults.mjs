// Plants faults that the visual check (scripts/visual-check.mjs) must catch, then reads its
// JSON to confirm it did. CI runs this after the real check: plant, build again, check
// (expect these failures).
//
//   node scripts/plant-visual-faults.mjs apply
//   node scripts/plant-visual-faults.mjs expect visual.json
//
// The faults:
//   slow-pill       The hover highlight rides spring.slow instead of spring.fast: a wrong
//                   token, so both hover-pill traces leave upstream's curve.
//   cut             The dropdown unmounts the moment it closes: a missing exit.
//   dialog-scale    The dialog enters from scale 0.8 instead of 0.97: a wrong value in an
//                   enter animation.
//   button-padding  The default button size pads 20px instead of 16px: a class string that
//                   drifted, which only the screenshots see.
import { readFileSync, writeFileSync } from 'node:fs';

const FAULTS = [
	{
		name: 'slow-pill',
		file: 'registry/default/fluid-hover-highlight/fluid-hover-highlight.ts',
		find: '(transition ?? spring.fast)',
		replace: '(transition ?? spring.slow)',
		cases: ['fluid-hover: pill slides between items', 'ask-user-questions: option hover pill'],
	},
	{
		name: 'cut',
		file: 'registry/base/dropdown/dropdown-content.svelte',
		find: `if (menu.open) return;
		const id = setTimeout(() => actionsRef.current?.unmount(), exitFallbackMs(spring.fast));`,
		replace: `if (menu.open) return;
		actionsRef.current?.unmount();
		const id = setTimeout(() => {}, exitFallbackMs(spring.fast));`,
		cases: ['dropdown: closes on Escape'],
	},
	{
		name: 'dialog-scale',
		file: 'registry/base/dialog/dialog-content.svelte',
		find: 'initial: { opacity: 0, scale: 0.97,',
		replace: 'initial: { opacity: 0, scale: 0.8,',
		cases: ['dialog: opens'],
	},
	{
		name: 'button-padding',
		file: 'registry/base/button/button.ts',
		find: "default: 'h-9 px-4 text-",
		replace: "default: 'h-9 px-5 text-",
		cases: ['shot /docs/button Variants 0', 'shot /docs/button With Icons 0'],
	},
];

const [command, jsonPath] = process.argv.slice(2);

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
} else if (command === 'expect' && jsonPath) {
	/** @type {{ results: Array<{ case: string, verdict: string, detail?: string }> }} */
	const { results } = JSON.parse(readFileSync(jsonPath, 'utf8'));
	let missed = 0;
	for (const fault of FAULTS) {
		for (const name of fault.cases) {
			const result = results.find((r) => r.case === name);
			// A script error is not a catch: the fault has to show up as a measured difference.
			const caught =
				result?.verdict === 'FAIL' && !(result.detail ?? '').startsWith('script error');
			if (!caught) missed++;
			console.error(
				`${caught ? 'caught' : 'MISSED'} ${fault.name} in "${name}": ${result?.verdict ?? 'no result'} ${result?.detail ?? ''}`,
			);
		}
	}
	process.exit(missed ? 1 : 0);
} else {
	console.error('usage: plant-visual-faults.mjs apply | expect <visual.json>');
	process.exit(2);
}
