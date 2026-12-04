<!-- Ported from mickadesign/fluid-functionalism registry/default/sidebar-menu.tsx @ 6c7bfa59 (MenuRowLabel) -->
<script lang="ts">
	// Splits leading string children out as the label so it can get the
	// ghost-span weight treatment; remaining element children (dots, trailing
	// icons) render as flex siblings after it — outside the text-box-trimmed
	// span, which would clip an inline SVG, and where `ml-auto` can push a
	// trailing control to the row's end.
	// Svelte: the leading text is `label` (or a string `children`) and the rest is the
	// `children` snippet; a component can't split its children. Without `label`, a snippet that
	// renders only text is the label, read from the DOM once it mounts (useSnippetText).
	import type { Snippet } from 'svelte';
	import { cn } from '#lib/utils.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { useSnippetText } from '#lib/components/ui/sidebar-core/index.js';

	let {
		label: labelProp,
		content,
		lit,
		emphasized,
		textClass,
	}: {
		label?: string;
		content?: Snippet | string;
		lit: boolean;
		emphasized: boolean;
		textClass: string;
	} = $props();

	const rest = $derived(typeof content === 'function' ? content : undefined);
	const probe = useSnippetText();
	// A snippet is the label only when there is no `label` to lead it.
	const probing = $derived(labelProp === undefined && !!rest);
	const label = $derived(
		labelProp ?? (typeof content === 'string' ? content : probing ? (probe.text ?? '') : ''),
	);
	const restAfterLabel = $derived(probing ? undefined : rest);
</script>

{#if probing}
	<!-- Svelte: the snippet renders here once. It is the row's content until it turns out to be
	     text alone, and then only the source of the label below. -->
	<span
		{@attach probe.attach}
		hidden={label ? true : undefined}
		class={cn(
			label ? 'hidden' : 'flex',
			'min-w-0 flex-1 items-center gap-2 transition-colors duration-80',
			lit ? 'text-foreground' : 'text-muted-foreground',
			textClass,
		)}
	>
		{@render rest?.()}
	</span>
{/if}
{#if !label}
	{#if !probing}
		<span
			class={cn(
				'flex min-w-0 flex-1 items-center gap-2 transition-colors duration-80',
				lit ? 'text-foreground' : 'text-muted-foreground',
				textClass,
			)}
		>
			{@render rest?.()}
		</span>
	{/if}
{:else}
	<span class={cn('inline-grid min-w-0 text-left', textClass)}>
		<!-- Ghost: reserves width at the heaviest weight, hidden from AT.
		     Both cells truncate so a long label clips with an ellipsis
		     instead of wrapping the row. The trim box spans cap height to
		     baseline, so the overflow clip would shave ascenders and
		     descenders — symmetric padding extends the clip box past both
		     and the negative margins cancel it out of the row's height. -->
		<span
			class="col-start-1 row-start-1 invisible truncate pt-[0.25em] -mt-[0.25em] pb-[0.25em] -mb-[0.25em] [text-box:trim-both_cap_alphabetic]"
			style:font-variation-settings={fontWeights.semibold}
			aria-hidden="true"
		>
			{label}
		</span>
		<!-- Visible: animates between weights in the same cell -->
		<span
			class={cn(
				'col-start-1 row-start-1 truncate pt-[0.25em] -mt-[0.25em] pb-[0.25em] -mb-[0.25em] transition-[color,font-variation-settings] duration-80 [text-box:trim-both_cap_alphabetic]',
				lit ? 'text-foreground' : 'text-muted-foreground',
			)}
			style:font-variation-settings={emphasized ? fontWeights.semibold : fontWeights.normal}
		>
			{label}
		</span>
	</span>
	{@render restAfterLabel?.()}
{/if}
