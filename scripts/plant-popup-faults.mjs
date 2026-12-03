// Plants faults that the popup exit check (scripts/verify-popups.mjs) must catch, then reads
// its JSON to confirm it did. CI runs this on a scratch checkout: build, check (expect a
// pass), plant, build again, check (expect these failures).
//
//   node scripts/plant-popup-faults.mjs apply
//   node scripts/plant-popup-faults.mjs expect popups.json
//
// The faults:
//   cut    The dropdown unmounts the moment it closes, as Base UI 1.9 did, so every dropdown
//          case should report "cut".
//   stuck  The dialog never releases its held unmount, so its case should report "stuck".
import { readFileSync, writeFileSync } from 'node:fs';

const FAULTS = [
	{
		name: 'cut',
		file: 'registry/base/dropdown/dropdown-content.svelte',
		find: `if (menu.open) return;
		const id = setTimeout(() => actionsRef.current?.unmount(), exitFallbackMs(spring.fast));`,
		replace: `if (menu.open) return;
		actionsRef.current?.unmount();
		const id = setTimeout(() => {}, exitFallbackMs(spring.fast));`,
		cases: ['dropdown: Escape', 'dropdown: pick an item', 'submenu: ArrowLeft'],
		verdict: 'cut',
	},
	{
		name: 'stuck',
		file: 'registry/base/dialog/dialog-content.svelte',
		find: `const id = setTimeout(() => exitActionsRef?.current?.unmount(), exitFallbackMs(spring.slow));`,
		replace: `const id = setTimeout(() => {}, exitFallbackMs(spring.slow));`,
		// The popup's own onAnimationComplete release goes too.
		also: { find: /exitActionsRef\?\.current\?\.unmount\(\)/g, replace: 'undefined' },
		cases: ['dialog: Escape'],
		verdict: 'stuck',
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
		if (fault.also) source = source.replace(fault.also.find, fault.also.replace);
		writeFileSync(fault.file, source);
		console.error(`planted ${fault.name} in ${fault.file}`);
	}
} else if (command === 'expect' && jsonPath) {
	/** @type {{ results: Array<{ case: string, verdict: string, detail?: string }> }} */
	const { results } = JSON.parse(readFileSync(jsonPath, 'utf8'));
	let missed = 0;
	for (const fault of FAULTS) {
		for (const name of fault.cases) {
			const result = results.find((r) => r.case === name);
			const caught =
				result?.verdict === 'FAIL' && (result.detail ?? '').startsWith(`${fault.verdict}:`);
			if (!caught) missed++;
			console.error(
				`${caught ? 'caught' : 'MISSED'} ${fault.name} in "${name}": ${result?.verdict ?? 'no result'} ${result?.detail ?? ''}`,
			);
		}
	}
	process.exit(missed ? 1 : 0);
} else {
	console.error('usage: plant-popup-faults.mjs apply | expect <popups.json>');
	process.exit(2);
}
