// Ours: the parity check (scripts/parity.mjs) and faults planted to prove it catches each kind
// of difference. The full check against an upstream checkout runs in CI's parity job.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { compare, readUpstream } from '../scripts/parity.mjs';

const ROOT = join(import.meta.dirname, '..');
const button = readFileSync(join(ROOT, 'registry/base/button/button.svelte'), 'utf8');
const buttonTs = readFileSync(join(ROOT, 'registry/base/button/button.ts'), 'utf8');
const buttonIndex = readFileSync(join(ROOT, 'registry/base/button/index.ts'), 'utf8');

// Facts copied from upstream's registry/base/button.tsx at the pinned sha.
const upstream = `
import { cn } from "@/lib/utils";
function Button({ loading = false, ...props }: ButtonProps) {
	return (
		<button>
			<span className="relative inline-flex items-center justify-center gap-[inherit]">
				<span className="[text-box:trim-both_cap_alphabetic]">{props.children}</span>
			</span>
		</button>
	);
}
export { Button, buttonVariants };
export type { ButtonProps, ButtonSize };
`;

const port = [button, buttonTs, buttonIndex];

function plant(from: string, to: string) {
	expect(button).toContain(from);
	return [button.replace(from, to), buttonTs, buttonIndex];
}

describe('parity check', () => {
	it('reads class strings, slots, exports and defaults from upstream', () => {
		const facts = readUpstream(upstream);
		expect([...facts.classes]).toEqual([
			'relative inline-flex items-center justify-center gap-[inherit]',
			'[text-box:trim-both_cap_alphabetic]',
		]);
		expect([...facts.slots]).toEqual([]);
		expect([...facts.exports].sort()).toEqual([
			'Button',
			'ButtonProps',
			'ButtonSize',
			'buttonVariants',
		]);
		expect([...facts.defaults]).toEqual(['loading=false']);
	});

	it('finds no difference in the ported button', () => {
		expect(compare(upstream, port)).toEqual([]);
	});

	it('catches a changed class string', () => {
		const planted = plant(
			'relative inline-flex items-center justify-center gap-[inherit]',
			'relative inline-flex items-center justify-center gap-2',
		);
		expect(compare(upstream, planted)).toEqual([
			'class:relative inline-flex items-center justify-center gap-[inherit]',
		]);
	});

	it('catches a renamed data-slot', () => {
		const scrollArea = readFileSync(
			join(ROOT, 'registry/base/scroll-area/scroll-area.svelte'),
			'utf8',
		);
		// From upstream's registry/base/scroll-area.tsx.
		const upstreamScrollArea = `function ScrollArea() { return <div data-slot="scroll-area-viewport" />; }`;
		expect(compare(upstreamScrollArea, [scrollArea])).toEqual([]);
		const planted = scrollArea.replaceAll(
			'data-slot="scroll-area-viewport"',
			'data-slot="viewport"',
		);
		expect(compare(upstreamScrollArea, [planted])).toEqual(['slot:scroll-area-viewport']);
	});

	it('catches a missing export', () => {
		const planted = buttonIndex.replace(/\bbuttonVariants\b/g, 'variants');
		expect(compare(upstream, port, 'button.tsx', [buttonIndex])).toEqual([]);
		expect(compare(upstream, port, 'button.tsx', [planted])).toEqual(['export:buttonVariants']);
	});

	it('catches a changed lookup-table class', () => {
		const sizeContext = readFileSync(
			join(ROOT, 'registry/default/lib/size-context/size-context.ts'),
			'utf8',
		);
		// From upstream's registry/default/lib/size-context.tsx.
		const upstreamSizes = `const sizeMap = { default: { variant: "default", control: "h-9", segmentPad: "p-1" } };`;
		expect(compare(upstreamSizes, [sizeContext])).toEqual([]);
		const planted = sizeContext.replace(`control: 'h-9'`, `control: 'h-10'`);
		expect(compare(upstreamSizes, [planted])).toEqual(['class:h-9']);
	});

	it('catches a changed default', () => {
		const planted = plant('loading = false', 'loading = true');
		expect(compare(upstream, planted)).toEqual(['default:loading=false']);
	});
});
