// Ported from mickadesign/fluid-functionalism tests/popup-exit-sync.test.mjs @ d26eb157
/**
 * Base UI popups keep their Motion exit through a local
 * `usePopupExit` hook. Registry files install one by one, so each popup file
 * carries its own copy: these checks keep the copies identical, and keep the
 * registry on the Base UI release whose close cycle the hook relies on.
 *
 * Svelte: each popup folder has `use-popup-exit.svelte.ts`, the hook alone, with a generic actions
 * type, so the copies compare as whole files past their first line (which names the folder's
 * upstream file).
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();

const COPIES = [
	'registry/base/dialog/use-popup-exit.svelte.ts',
	'registry/base/date-picker/use-popup-exit.svelte.ts',
	'registry/base/dropdown/use-popup-exit.svelte.ts',
	'registry/base/mobile-drawer/use-popup-exit.svelte.ts',
	'registry/base/tooltip/use-popup-exit.svelte.ts',
	'registry/default/color-picker/use-popup-exit.svelte.ts',
];
// PENDING(<unit>): a copy is compared once its folder is ported.
const PORTED = new Set([
	'registry/base/dialog/use-popup-exit.svelte.ts',
	'registry/base/date-picker/use-popup-exit.svelte.ts',
	'registry/base/dropdown/use-popup-exit.svelte.ts',
	'registry/base/mobile-drawer/use-popup-exit.svelte.ts',
	'registry/base/tooltip/use-popup-exit.svelte.ts',
	'registry/default/color-picker/use-popup-exit.svelte.ts',
]);

/** The hook file without its first line, which names the upstream file it came from. */
function hookSource(path: string) {
	const source = readFileSync(join(ROOT, path), 'utf-8');
	if (!source.includes('export function usePopupExit<')) return null;
	return source.slice(source.indexOf('\n') + 1);
}

describe('usePopupExit copies', () => {
	const canonical = hookSource(COPIES[0]);

	it('exists in the canonical file', () => {
		expect(canonical).toContain('preventUnmountOnClose()');
	});

	for (const path of COPIES.slice(1).filter((path) => PORTED.has(path))) {
		it(`${path} matches registry/base/dialog`, () => {
			expect(hookSource(path)).toBe(canonical);
		});
	}

	for (const path of COPIES.slice(1).filter((path) => !PORTED.has(path))) {
		// PENDING(date-picker, mobile-drawer, tooltip, color-picker): not ported yet.
		// oxlint-disable-next-line vitest/no-disabled-tests
		it.skip(`${path} matches registry/base/dialog`, () => {});
	}
});

// TooltipGroup's bubble is the same code in both flavors, for the same
// reason: one file per install.
describe('TooltipGroup bubble copies', () => {
	// DIVERGENCE: only the Base UI flavor is ported, so there is no second copy to compare.
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('registry/base/tooltip.tsx matches registry/radix/tooltip.tsx', () => {});
});

describe('Base UI version', () => {
	const registry = JSON.parse(readFileSync(join(ROOT, 'registry.json'), 'utf-8')) as {
		items: { name: string; dependencies?: string[]; files: { path: string }[] }[];
	};

	// preventUnmountOnClose on Select/Combobox and the checkbox click that
	// reaches the row once both need Base UI 1.9.
	// Svelte: @mattpilott/base-ui-svelte 0.1.0 is the first release on Base UI 1.9.
	it.each(
		registry.items
			.filter((item) =>
				(item.dependencies ?? []).some((dep) => dep.startsWith('@mattpilott/base-ui-svelte')),
			)
			.map((item) => item.name),
	)('%s requires @mattpilott/base-ui-svelte@^0.1.0', (name) => {
		const item = registry.items.find((i) => i.name === name)!;
		expect(item.dependencies).toContain('@mattpilott/base-ui-svelte@^0.1.0');
	});

	// Svelte: an item whose files import the primitives must declare them, or the install
	// leaves the import unresolved.
	const users = registry.items.filter((item) =>
		item.files.some((f) =>
			readFileSync(join(ROOT, f.path), 'utf-8').includes("from '@mattpilott/base-ui-svelte"),
		),
	);

	it.each(users.map((item) => item.name))('%s declares @mattpilott/base-ui-svelte', (name) => {
		const item = registry.items.find((i) => i.name === name)!;
		expect(item.dependencies?.some((dep) => dep.startsWith('@mattpilott/base-ui-svelte'))).toBe(
			true,
		);
	});
});
