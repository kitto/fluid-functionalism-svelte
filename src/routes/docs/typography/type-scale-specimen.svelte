<!-- Ported from mickadesign/fluid-functionalism app/docs/typography/demos.tsx @ d26eb157 (TypeScaleSpecimen, SPEC, measure) -->
<script lang="ts" module>
	import type { TypeScaleRole } from '#lib/type-scale.js';

	/** The 5 styles the page counts, each with the sample it sets (its own job),
	 *  its weight, and its color. The numbers come from typeStyles. */
	const SPEC: Array<{
		role: TypeScaleRole;
		name: string;
		sample: string;
		weight: 'bold' | 'semibold' | 'normal';
		muted: boolean;
	}> = [
		{ role: 'display', name: 'Display', sample: 'Page titles', weight: 'bold', muted: false },
		{ role: 'title', name: 'Title', sample: 'Section titles', weight: 'semibold', muted: false },
		{
			role: 'subtitle',
			name: 'Subtitle',
			sample: 'Sub-headings and card titles',
			weight: 'semibold',
			muted: false,
		},
		{
			role: 'body',
			name: 'Body',
			sample: 'Labels, menu items, and paragraphs',
			weight: 'normal',
			muted: true,
		},
		{
			role: 'caption',
			name: 'Caption',
			sample: 'Descriptions and meta rows',
			weight: 'normal',
			muted: true,
		},
	];

	/** The axes a fontWeights token sets. */
	const axes = (fvs: string) => ({
		wght: /'wght' (\d+)/.exec(fvs)?.[1],
		opsz: /'opsz' (\d+)/.exec(fvs)?.[1],
	});

	const HEADING_ROLES = new Set<TypeScaleRole>(['display', 'title', 'subtitle']);

	/** What a sample renders at, as the numbers columns show it. */
	interface Measured {
		size: number;
		leading: number;
		wght: string;
		opsz: string;
	}

	/** Reads a sample's rendered size and weight. The heading font modes in
	 *  app.css restyle the heading roles (size, weight, optical size), so
	 *  the specimen reports what the page actually draws rather than mirroring
	 *  those values. A family without variation settings reports its
	 *  font-weight and automatic optical size. */
	function measure(el: HTMLElement): Measured {
		const cs = getComputedStyle(el);
		const fvs = cs.fontVariationSettings;
		return {
			size: Math.round(parseFloat(cs.fontSize)),
			leading: Math.round(parseFloat(cs.lineHeight)),
			wght: /"wght" ([\d.]+)/.exec(fvs)?.[1] ?? cs.fontWeight,
			opsz: /"opsz" ([\d.]+)/.exec(fvs)?.[1] ?? 'auto',
		};
	}
</script>

<script lang="ts">
	/** The 5 styles as a spec sheet: the name, a live sample, and the font size,
	 *  line height, and weight (with its optical size), all at the page's size
	 *  step, so S switches every number. */
	import { cn } from '#lib/utils.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useSizeVariant } from '#lib/size-context/index.js';
	import { typeClass, typeStyles } from '#lib/type-scale.js';
	import { ScrollArea } from '#lib/components/ui/scroll-area/index.js';
	import { useHeadingFont } from '#lib/docs/heading-font.svelte.js';
	import { nearestGoogleFontWeight } from '#lib/docs/google-fonts.js';

	const shape = useShape();
	const sizeVariant = useSizeVariant();
	const step = $derived(sizeVariant() === 'compact' ? 'compact' : 'default');
	const headingFont = useHeadingFont();
	// The rendered values, read back after every change that can restyle the
	// samples; the tokens stand in until then (server render, first paint).
	const sampleEls = new Map<TypeScaleRole, HTMLElement>();
	let measured = $state<Partial<Record<TypeScaleRole, Measured>>>({});
	// Svelte: $effect runs once the DOM has the change (React: useLayoutEffect).
	$effect(() => {
		void step;
		const { font, custom, weight } = headingFont;
		void weight;
		const next: Partial<Record<TypeScaleRole, Measured>> = {};
		for (const [role, el] of sampleEls) {
			const m = measure(el);
			// A custom family draws its nearest cut: with no faux bold, a static
			// family asked for 700 shows its heaviest weight, so report that.
			if (font === 'custom' && custom && m.opsz === 'auto') {
				m.wght = String(nearestGoogleFontWeight(custom, Number(m.wght)));
			}
			next[role] = m;
		}
		measured = next;
	});
	const cols = 'grid grid-cols-[80px_minmax(0,1fr)_64px_72px_56px] items-center gap-x-4 px-5';
	const num = 'font-mono text-site-caption tabular-nums';

	const register = (role: TypeScaleRole) => (el: HTMLElement) => {
		sampleEls.set(role, el);
		return () => {
			if (sampleEls.get(role) === el) sampleEls.delete(role);
		};
	};
</script>

<ScrollArea
	orientation="horizontal"
	viewportClassName="scroll-fade-x"
	class={cn('w-full border border-border/60', shape.container)}
>
	<div class="min-w-[560px]">
		<div
			class={cn(cols, 'border-b border-border/60 py-2.5 text-site-caption text-muted-foreground')}
		>
			<span>Style</span>
			<span>Sample</span>
			<span>Font size</span>
			<span>Line height</span>
			<span>Weight</span>
		</div>
		{#each SPEC as { role, name, sample, weight, muted } (role)}
			{@const tokens = axes(fontWeights[weight])}
			{@const m = measured[role] ?? {
				...typeStyles[role][step],
				wght: tokens.wght,
				opsz: tokens.opsz,
			}}
			<div class={cn(cols, 'border-b border-border/40 py-4 last:border-b-0')}>
				<span
					class="text-site-body text-foreground"
					style:font-variation-settings={fontWeights.semibold}
				>
					{name}
				</span>
				<!-- The heading roles follow the heading font (right panel > Heading font, or F).
				     One class each: tailwind-merge reads font-heading and
				     font-heading-display as rival font utilities and keeps one. -->
				<span
					class={cn(
						'min-w-0 truncate',
						typeClass(role, step),
						muted ? 'text-muted-foreground' : 'text-foreground',
						role === 'display' ? 'font-heading-display' : HEADING_ROLES.has(role) && 'font-heading',
					)}
					style:font-variation-settings={fontWeights[weight]}
					{@attach register(role)}
				>
					{sample}
				</span>
				<span class={cn(num, 'text-foreground')}>{m.size}px</span>
				<span class={cn(num, 'text-foreground')}>{m.leading}px</span>
				<span class={cn(num, 'flex flex-col items-start')}>
					<span class="text-foreground">{m.wght}</span>
					<span class="text-muted-foreground">opsz {m.opsz}</span>
				</span>
			</div>
		{/each}
	</div>
</ScrollArea>
