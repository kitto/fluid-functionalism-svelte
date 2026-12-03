// Plants faults that the parity script and the install test must catch, then reads their
// output to confirm they did. CI runs each check clean first, then plants and expects.
//
//   node scripts/plant-check-faults.mjs parity apply
//   node scripts/plant-check-faults.mjs parity expect parity.txt     (pnpm parity's output)
//   node scripts/plant-check-faults.mjs install apply --only dep
//   node scripts/plant-check-faults.mjs install expect install.txt <exit code> --only dep
//
// `--only <fault>` plants or expects one fault, for a check that stops at its first failure.
//
// Parity faults, each a drift the script exists to see:
//   class    the default button size pads px-5 where upstream pads px-4
//   slot     the highlight's data-slot is renamed
//   export   Button's index stops exporting buttonVariants
//   default  Button's `loading` defaults to true
//
// Install faults:
//   dep      button-base stops listing key-cap, which button.svelte imports. The test's
//            import scan should name it before anything is installed.
//   type     utils.ts gains a type error, which only the fresh app's svelte-check sees. The
//            test should fail after `shadcn-svelte add`, not before.
import { readFileSync, writeFileSync } from 'node:fs';

/** @type {Record<string, Array<{ name: string, file: string, find: string, replace: string, expect: string }>>} */
const FAULTS = {
	parity: [
		{
			name: 'class',
			file: 'registry/base/button/button.ts',
			find: "default: 'h-9 px-4 text-",
			replace: "default: 'h-9 px-5 text-",
			expect: 'missing  class:h-9 px-4 text-',
		},
		{
			name: 'slot',
			file: 'registry/default/fluid-hover-highlight/fluid-hover-highlight.svelte',
			find: 'data-slot="fluid-hover-highlight"',
			replace: 'data-slot="fluid-highlight"',
			expect: 'missing  slot:fluid-hover-highlight',
		},
		{
			name: 'export',
			file: 'registry/base/button/index.ts',
			find: '\tbuttonVariants,\n',
			replace: '',
			expect: 'missing  export:buttonVariants',
		},
		{
			name: 'default',
			file: 'registry/base/button/button.svelte',
			find: '\t\tloading = false,',
			replace: '\t\tloading = true,',
			expect: 'missing  default:loading=false',
		},
	],
	install: [
		{
			name: 'dep',
			file: 'registry.json',
			find: '"type-scale",\n\t\t\t\t"key-cap"\n\t\t\t],\n\t\t\t"files": [\n\t\t\t\t{\n\t\t\t\t\t"path": "registry/base/button/button.svelte"',
			replace:
				'"type-scale"\n\t\t\t],\n\t\t\t"files": [\n\t\t\t\t{\n\t\t\t\t\t"path": "registry/base/button/button.svelte"',
			expect: 'key-cap',
		},
		{
			name: 'type',
			file: 'registry/default/lib/utils.ts',
			find: 'export function cn(',
			replace: "export const plantedFault: number = 'not a number';\n\nexport function cn(",
			expect: "is not assignable to type 'number'",
		},
	],
};

const argv = process.argv.slice(2);
const onlyAt = argv.indexOf('--only');
const only = onlyAt === -1 ? null : argv.splice(onlyAt, 2)[1];
const [check, command, outPath, exitCode] = argv;
const faults = FAULTS[check]?.filter((fault) => only === null || fault.name === only);
if (faults && !faults.length) {
	console.error(`no ${check} fault named ${only}`);
	process.exit(2);
}

if (faults && command === 'apply') {
	for (const fault of faults) {
		const source = readFileSync(fault.file, 'utf8');
		// A fault that no longer applies would make the check pass for the wrong reason.
		if (!source.includes(fault.find)) {
			console.error(`${check} ${fault.name}: the code to plant into has moved in ${fault.file}`);
			process.exit(2);
		}
		writeFileSync(fault.file, source.replace(fault.find, fault.replace));
		console.error(`planted ${check} ${fault.name} in ${fault.file}`);
	}
} else if (faults && command === 'expect' && outPath) {
	const output = readFileSync(outPath, 'utf8');
	let missed = 0;
	if (check === 'install' && Number(exitCode) === 0) {
		console.error('MISSED: the install test passed with the fault planted');
		missed++;
	}
	for (const fault of faults) {
		const caught = output.includes(fault.expect);
		if (!caught) missed++;
		console.error(
			`${caught ? 'caught' : 'MISSED'} ${check} ${fault.name}: looked for "${fault.expect}"`,
		);
	}
	process.exit(missed ? 1 : 0);
} else {
	console.error(
		'usage: plant-check-faults.mjs parity|install apply | expect <output.txt> [install exit code] [--only <fault>]',
	);
	process.exit(2);
}
