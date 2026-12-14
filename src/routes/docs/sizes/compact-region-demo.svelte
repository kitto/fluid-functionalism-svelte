<!-- Ported from mickadesign/fluid-functionalism app/docs/sizes/page.tsx @ d26eb157 (CompactRegionDemo) -->
<script lang="ts">
	// Compact region demo — one provider pins the bar AND the menu it opens.
	import { ChevronDown, ListFilter, Plus } from '@lucide/svelte';
	import { SizeProvider, sizeMap, type SizeVariant } from '#lib/size-context/index.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { ACCENT_VAR } from '#lib/accent.js';
	import { cn } from '#lib/utils.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Tabs, TabsItem } from '#lib/components/ui/tabs/index.js';
	import { Dropdown } from '#lib/components/ui/dropdown/index.js';
	import { MenuItem } from '#lib/components/ui/menu-item/index.js';
	import { SORT_OPTIONS } from './sort-options.js';

	let step = $state<SizeVariant>('compact');
	let sort = $state(0);
	const shape = useShape();
</script>

<!-- Same stripped frame as the token inspector below: the header holds a
     Default/Compact toggle instead of the Preview/Code + Inspect chrome.
     Keys typed in here reach the component, not the site's shortcuts. -->
<div
	data-keyboard-scope=""
	class="relative flex flex-col w-full border border-border/60 {shape.container}"
>
	<div
		class="relative flex items-center px-3 py-3 min-h-[52px] border-b border-border/60 bg-background"
		style:border-top-left-radius="inherit"
		style:border-top-right-radius="inherit"
	>
		<Tabs
			selectedIndex={step === 'default' ? 0 : 1}
			onSelect={(i) => (step = i === 0 ? 'default' : 'compact')}
		>
			<TabsItem index={0} label="Default" />
			<TabsItem index={1} label="Compact" />
		</Tabs>
	</div>
	<div
		class="overflow-hidden"
		style:border-bottom-left-radius="inherit"
		style:border-bottom-right-radius="inherit"
	>
		<div class="relative flex items-start justify-center min-h-[260px] bg-background px-8 py-12">
			<!-- Fixed column width + top alignment keep the wrapper's origin stable
			     across steps, so the absolutely-positioned callout doesn't move when
			     the region re-renders at the other size. -->
			<div class="relative sm:pr-64">
				<SizeProvider size={step}>
					<div class="flex flex-col items-start gap-2 sm:w-[272px]">
						<div class={cn('flex items-center', sizeMap[step].gap)}>
							<Button variant="tertiary" active trailingIcon={ChevronDown}>
								{SORT_OPTIONS[sort].label}
							</Button>
							<Button
								variant="tertiary"
								size={step === 'compact' ? 'icon-compact' : 'icon'}
								aria-label="Filter"
							>
								<ListFilter />
							</Button>
							<Button leadingIcon={Plus}>New</Button>
						</div>
						<!-- The trigger's menu, frozen open (the inline Dropdown panel —
						     same trick as the surfaces page) so the inherited step is
						     visible without fighting a real portal in the docs.
						     inert: the frozen-open menu is an illustration — it should
						     neither take clicks/focus nor be announced. -->
						<div inert class="select-none">
							<Dropdown checkedIndex={sort} class="!w-48">
								{#each SORT_OPTIONS as o, i (o.value)}
									<MenuItem
										index={i}
										label={o.label}
										checked={sort === i}
										onSelect={() => (sort = i)}
									/>
								{/each}
							</Dropdown>
						</div>
					</div>
				</SizeProvider>

				<!-- Blue callout — same annotation language as the surfaces page. The
				     label's top-left corner sits at the arrow's tail. Annotation is
				     desktop-only; on phones it would collide with the panel. -->
				<svg
					class="absolute pointer-events-none hidden sm:block"
					style:left="200px"
					style:top="8px"
					width={130}
					height={100}
					viewBox="0 0 130 100"
					fill="none"
					aria-hidden="true"
				>
					<defs>
						<marker
							id="ff-sizes-annotation-arrow"
							viewBox="0 0 12 12"
							markerWidth="12"
							markerHeight="12"
							refX="8.5"
							refY="6"
							orient="auto"
							markerUnits="userSpaceOnUse"
						>
							<path
								d="M3,2.5 L8.5,6 L3,9.5"
								fill="none"
								stroke="context-stroke"
								stroke-width={1.5}
								stroke-linecap="round"
								stroke-linejoin="round"
							/>
						</marker>
					</defs>
					<path
						d="M112,20 Q70,26 22,66"
						style:stroke={ACCENT_VAR}
						stroke-width={1.5}
						stroke-linecap="round"
						marker-end="url(#ff-sizes-annotation-arrow)"
					/>
				</svg>
				<span
					class="absolute text-site-caption text-foreground select-none hidden sm:block"
					style:left="318px"
					style:top="18px"
					style:font-variation-settings={fontWeights.semibold}
				>
					The menu inherits
					<br />
					the region's step
				</span>
			</div>
		</div>
	</div>
</div>
