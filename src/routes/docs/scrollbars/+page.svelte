<!-- Ported from mickadesign/fluid-functionalism app/docs/scrollbars/page.tsx @ 033f95e7 -->
<script lang="ts">
	// Svelte: the scripted cursor runs on motion's vanilla `animate`, `interpolate` and `inView`
	// in place of motion/react's motion values. The site has one primitive flavor and no
	// keyboard shortcuts, so the sentences about the Primitive toggle and pressing R are left
	// out.
	import { onDestroy } from 'svelte';
	import { prefersReducedMotion } from 'svelte/motion';
	import { animate, easeInOut, inView, interpolate } from 'motion';
	import { useShape } from '#lib/shape-context/index.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { ScrollArea } from '#lib/components/ui/scroll-area/index.js';
	import {
		Table,
		TableBody,
		TableCell,
		TableHead,
		TableHeader,
		TableRow,
	} from '#lib/components/ui/table/index.js';
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import FakeCursor from '#lib/docs/fake-cursor.svelte';
	import PropsTable from '#lib/docs/props-table.svelte';
	import DocPage from '#lib/docs/doc-page.svelte';
	import DocSection from '#lib/docs/doc-section.svelte';
	import { scrollAreaProps } from '#lib/docs/api/scrollbars.js';
	import { PROBLEM_CODE, HORIZONTAL_CODE, FADE_CODE, TABLE_CODE } from './code.js';

	// ---------------------------------------------------------------------------
	// Demo data
	// ---------------------------------------------------------------------------

	const RELEASES = Array.from({ length: 24 }, (_, i) => `v1.${23 - i}.0 — maintenance release`);

	const MONTHS = [
		'January',
		'February',
		'March',
		'April',
		'May',
		'June',
		'July',
		'August',
		'September',
		'October',
		'November',
		'December',
	];

	const CITIES = [
		'Amsterdam',
		'Berlin',
		'Copenhagen',
		'Dublin',
		'Helsinki',
		'Lisbon',
		'London',
		'Madrid',
		'Oslo',
		'Paris',
		'Prague',
		'Stockholm',
		'Vienna',
		'Warsaw',
		'Zurich',
	];

	// Deterministic fake metric so the table renders identically on every pass.
	function metric(row: number, col: number) {
		return (((row + 3) * (col + 7) * 37) % 900) + 100;
	}

	const shape = useShape();

	// ---------------------------------------------------------------------------
	// The problem, with a scripted cursor
	//
	// One cursor per list rides the same clock: it slides in from the left,
	// rests, scrolls down and back, and slides out. Over the plain list nothing
	// shows, which is the problem. Over ScrollArea the real component reacts:
	// the cursor's position is fed in as pointer events, so the scrollbar shows
	// on hover and the fades follow the scroll. A real pointer inside the demo
	// takes over; the script resumes when it leaves.
	// ---------------------------------------------------------------------------

	/* Geometry: each list is w-64 h-56 (256 × 224). The cursor rests left of
	   the list, in the gap or the padding, and comes to a stop inside it. */
	const LIST_W = 256;
	const LIST_H = 224;
	const OUT = { x: -22, y: 150 };
	const IN = { x: 132, y: 112 };
	const SCROLL_TO = 200;
	/** Seconds per leg: in, rest, scroll down, rest, scroll up, rest, out, rest. */
	const LEGS_S = [0.8, 0.7, 1.2, 0.6, 1.0, 0.5, 0.7, 1.3];
	const LOOP_S = LEGS_S.reduce((a, b) => a + b, 0);
	/** Where each leg ends, as offsets (0..1) into the loop. */
	const TIMES = LEGS_S.reduce<number[]>(
		(acc, leg) => [...acc, acc[acc.length - 1] + leg / LOOP_S],
		[0],
	);
	const XS = [OUT.x, IN.x, IN.x, IN.x, IN.x, IN.x, IN.x, OUT.x, OUT.x];
	const YS = [OUT.y, IN.y, IN.y, IN.y, IN.y, IN.y, IN.y, OUT.y, OUT.y];
	const SCROLLS = [0, 0, 0, SCROLL_TO, SCROLL_TO, 0, 0, 0, 0];

	const xAt = interpolate(TIMES, XS, { ease: easeInOut });
	const yAt = interpolate(TIMES, YS, { ease: easeInOut });
	const scrollAt = interpolate(TIMES, SCROLLS, { ease: easeInOut });

	let plain = $state<HTMLDivElement | null>(null);
	let fluid = $state<HTMLDivElement | null>(null);
	let inViewNow = $state(false);
	// A real pointer inside the demo owns both lists until it leaves.
	let userInside = $state(false);
	const scripted = $derived(inViewNow && !prefersReducedMotion.current && !userInside);

	let progress = $state(0);
	const x = $derived(xAt(progress));
	const y = $derived(yAt(progress));
	let controls: ReturnType<typeof animate> | null = null;
	let hovering = false;

	/** Tracks whether the demo is on screen, as useInView with amount 0.35. */
	function watchInView(node: HTMLElement) {
		return inView(
			node,
			() => {
				inViewNow = true;
				return () => (inViewNow = false);
			},
			{ amount: 0.35 },
		);
	}

	/** Tell ScrollArea the pointer is over it or has left, the way a mouse
	 *  would: Base UI reads hover from pointermove and pointerleave. */
	function setFluidHover(on: boolean) {
		if (!fluid || hovering === on) return;
		hovering = on;
		const init = { bubbles: true, pointerType: 'mouse' } as const;
		if (on) fluid.dispatchEvent(new PointerEvent('pointermove', init));
		else
			fluid.dispatchEvent(
				new PointerEvent('pointerout', { ...init, relatedTarget: fluid.parentElement }),
			);
	}

	// Every frame of the script: scroll both lists and hover the fluid one
	// while the cursor is inside it.
	function onFrame(value: number) {
		progress = value;
		if (!scripted) return;
		const top = scrollAt(value);
		if (plain) plain.scrollTop = top;
		const viewport = fluid?.querySelector<HTMLElement>('[data-slot="scroll-area-viewport"]');
		if (viewport) viewport.scrollTop = top;
		const cx = xAt(value);
		const cy = yAt(value);
		setFluidHover(cx >= 0 && cx <= LIST_W && cy >= 0 && cy <= LIST_H);
	}

	// The script is one animation, paused and resumed in place so a visiting
	// pointer holds the current frame.
	$effect(() => {
		if (!scripted) {
			controls?.pause();
			return;
		}
		if (controls) {
			controls.play();
			return;
		}
		controls = animate(0, 1, {
			duration: LOOP_S,
			ease: 'linear',
			repeat: Infinity,
			onUpdate: onFrame,
		});
	});
	onDestroy(() => controls?.stop());

	// Handing over to a real pointer: drop the scripted hover first.
	$effect(() => {
		if (!scripted) setFluidHover(false);
	});
</script>

{#snippet releaseRows()}
	<div class="flex flex-col p-3">
		{#each RELEASES as release (release)}
			<div class="px-3 py-2 text-site-body text-foreground whitespace-nowrap">
				{release}
			</div>
		{/each}
	</div>
{/snippet}

{#snippet panelLabel(mark: string, text: string)}
	<span class="text-site-caption text-muted-foreground text-center">
		<span aria-hidden="true">{mark}</span>
		{text}
	</span>
{/snippet}

{#snippet h3(text: string)}
	<h3
		class="text-site-subtitle text-foreground mt-2"
		style:font-variation-settings={fontWeights.semibold}
	>
		{text}
	</h3>
{/snippet}

{#snippet inlineCode(text: string)}
	<code
		class="px-1 py-0.5 rounded bg-[light-dark(#EBEBED,#2C2C2C)] text-site-caption text-foreground"
		>{text}</code
	>
{/snippet}

<DocPage
	title="Scrollbars"
	slug="scrollbars"
	description="A scrollbar that stays out of the way but never disappears."
>
	<DocSection title="The problem">
		<div class="flex flex-col gap-3 text-site-body text-muted-foreground">
			<p>
				macOS hides the scrollbar until you start scrolling, so a clipped list gives no sign it has
				more below. And the moment it does appear, it's the grey OS default sitting on top of your
				design. You either get no affordance or the wrong one.
			</p>
		</div>
		<ComponentPreview code={PROBLEM_CODE} padding="responsive">
			<div
				{@attach watchInView}
				class="flex flex-col sm:flex-row gap-6 items-center sm:items-start"
				role="presentation"
				onmouseenter={() => (userInside = true)}
				onmousemove={() => (userInside = true)}
				onpointerdown={() => (userInside = true)}
				onmouseleave={() => (userInside = false)}
			>
				<div class="flex flex-col gap-2">
					<div class="relative">
						<div
							bind:this={plain}
							class="h-56 w-64 overflow-y-auto border border-border {shape.container}"
						>
							{@render releaseRows()}
						</div>
						{#if scripted}<FakeCursor {x} {y} />{/if}
					</div>
					{@render panelLabel(
						'❌',
						'The native scrollbar hides until you scroll, so the list looks cut off',
					)}
				</div>
				<div class="flex flex-col gap-2">
					<div class="relative">
						<ScrollArea
							bind:ref={fluid}
							viewportClassName="scroll-fade"
							class="h-56 w-64 border border-border {shape.container}"
						>
							{@render releaseRows()}
						</ScrollArea>
						{#if scripted}<FakeCursor {x} {y} />{/if}
					</div>
					{@render panelLabel('✅', 'ScrollArea shows its scrollbar on hover and fades the edges')}
				</div>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="The scrollbar">
		<p class="text-site-body text-muted-foreground">
			The thumb rests narrow and low-contrast, then widens and darkens on hover so it stays quiet
			until you reach for it. The radius follows the shape system. On touch-primary devices the
			whole thing steps aside for native overflow scrolling, where platform physics beat any custom
			scrollbar.
		</p>
		<p class="text-site-body text-muted-foreground">
			Scrollbar machinery adapted from <a
				href="https://lina.sameer.sh"
				target="_blank"
				rel="noreferrer"
				class="underline underline-offset-2">Lina</a
			>.
		</p>
	</DocSection>

	<DocSection title="The fade">
		<p class="text-site-body text-muted-foreground">
			The baseline edge treatment is shadcn's <a
				href="https://ui.shadcn.com/docs/utils/scroll-fade"
				target="_blank"
				rel="noreferrer"
				class="underline underline-offset-2">scroll-fade</a
			>, vendored as a CSS utility in {@render inlineCode('app.css')}. A mask dissolves the content
			toward the edges that have more to scroll, and a scroll-driven animation keeps the true start
			and end crisp. Drop {@render inlineCode('scroll-fade')} (or {@render inlineCode(
				'scroll-fade-x',
			)}) on the viewport and it rides under the scrollbar — no JavaScript.
		</p>
		<ComponentPreview code={FADE_CODE} padding="responsive">
			<ScrollArea
				viewportClassName="scroll-fade"
				class="h-64 w-72 border border-border {shape.container}"
			>
				{@render releaseRows()}
			</ScrollArea>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Examples">
		{@render h3('Horizontal')}
		<p class="text-site-body text-muted-foreground">
			A row wider than its container, faded with the x variant.
		</p>
		<ComponentPreview code={HORIZONTAL_CODE} padding="none" minHeightClass="min-h-0">
			<ScrollArea orientation="horizontal" viewportClassName="scroll-fade-x" class="w-full">
				<div class="flex gap-2 p-3 w-max">
					{#each MONTHS as month (month)}
						<div
							class="flex items-center justify-center h-20 w-28 shrink-0 border border-border text-site-body text-foreground {shape.bg}"
						>
							{month}
						</div>
					{/each}
				</div>
			</ScrollArea>
		</ComponentPreview>

		{@render h3('Double overflow')}
		<p class="text-site-body text-muted-foreground">
			A table taller and wider than its box. {@render inlineCode('orientation="both"')} adds both scrollbars
			and the corner.
		</p>
		<ComponentPreview code={TABLE_CODE} padding="none">
			<ScrollArea orientation="both" class="h-80 w-full">
				<Table class="w-max">
					<TableHeader>
						<TableRow>
							<TableHead class="whitespace-nowrap">City</TableHead>
							{#each MONTHS as m (m)}
								<TableHead class="text-right whitespace-nowrap">
									{m}
								</TableHead>
							{/each}
						</TableRow>
					</TableHeader>
					<TableBody>
						{#each CITIES as city, r (city)}
							<TableRow index={r}>
								<TableCell class="text-foreground whitespace-nowrap">
									{city}
								</TableCell>
								{#each MONTHS as m, c (m)}
									<TableCell class="text-right tabular-nums whitespace-nowrap">
										{metric(r, c)}
									</TableCell>
								{/each}
							</TableRow>
						{/each}
					</TableBody>
				</Table>
			</ScrollArea>
		</ComponentPreview>
	</DocSection>

	<DocSection title="API reference">
		{@render h3('ScrollArea')}
		<PropsTable props={scrollAreaProps} />
	</DocSection>
</DocPage>
