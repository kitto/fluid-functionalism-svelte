<!-- Ported from mickadesign/fluid-functionalism app/docs/surfaces/page.tsx @ d26eb157 (the dialog shared by ProblemDemo and InviteDialogDemo) -->
<script lang="ts">
	// Svelte: upstream writes this dialog out twice (the broken one and the fixed one);
	// here they share it, and each passes its role menu in as `menu`.
	import type { Snippet } from 'svelte';
	import { cn } from '#lib/utils.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { SurfaceProvider } from '#lib/surface-context/index.js';
	import { surfaceClasses } from '#lib/surface-classes.js';
	import { demoRadius } from './surfaces.js';

	let {
		class: className,
		ref = $bindable(null),
		menu,
	}: { class: string; ref?: HTMLDivElement | null; menu: Snippet } = $props();

	const shape = useShape();
	const radius = $derived(demoRadius(shape.variant));
	const icons = useIcons();
	const XIcon = $derived(icons.x);
	const ChevronDown = $derived(icons['chevron-down']);
</script>

<SurfaceProvider value={5}>
	<div bind:this={ref} class={cn(className, radius.panel, surfaceClasses(5))}>
		<div class="flex items-start justify-between gap-3">
			<div class="flex items-center gap-3">
				<div
					class="shrink-0 w-7 h-7 rounded-full bg-foreground text-background flex items-center justify-center text-site-caption"
					style:font-variation-settings={fontWeights.semibold}
				>
					M
				</div>
				<span
					class="text-site-title text-foreground"
					style:font-variation-settings={fontWeights.semibold}
				>
					Invite to your workspace
				</span>
			</div>
			<button
				type="button"
				aria-label="Close"
				class="text-muted-foreground hover:text-foreground p-1 -mr-1 -mt-1 cursor-pointer"
			>
				<XIcon size={16} strokeWidth={1.5} />
			</button>
		</div>

		<label class="flex flex-col gap-2">
			<span
				class="text-site-body text-foreground"
				style:font-variation-settings={fontWeights.normal}
			>
				Email
			</span>
			<textarea
				readonly
				rows={2}
				placeholder="email@gmail.com, email2@gmail.com..."
				class={cn(
					'text-site-body text-foreground placeholder:text-muted-foreground bg-transparent hover:bg-hover border border-border px-3 py-2 resize-none outline-none transition-colors duration-80 cursor-pointer',
					radius.field,
				)}></textarea>
		</label>

		<div class="flex flex-col gap-2">
			<span
				class="text-site-body text-foreground"
				style:font-variation-settings={fontWeights.normal}
			>
				Select role
			</span>
			<button
				type="button"
				aria-expanded="true"
				class={cn(
					'flex items-center justify-between gap-2 h-10 px-3 bg-active text-site-body text-foreground border border-border cursor-pointer transition-colors duration-80',
					radius.field,
				)}
			>
				<span>Member</span>
				<ChevronDown
					size={14}
					strokeWidth={1.5}
					class="text-muted-foreground rotate-180 transition-transform"
				/>
			</button>
			{@render menu()}
		</div>

		<div class="flex justify-end items-center gap-2 pt-2">
			<button
				type="button"
				class={cn(
					'h-9 px-4 bg-transparent hover:bg-hover text-site-body text-foreground cursor-pointer transition-colors duration-80',
					radius.button,
				)}
				style:font-variation-settings={fontWeights.normal}
			>
				Cancel
			</button>
			<button
				type="button"
				disabled
				class={cn(
					'h-9 px-4 bg-foreground text-background text-site-body cursor-pointer hover:opacity-90 transition-opacity disabled:opacity-50 disabled:pointer-events-none',
					radius.button,
				)}
				style:font-variation-settings={fontWeights.semibold}
			>
				Send invites
			</button>
		</div>
	</div>
</SurfaceProvider>
