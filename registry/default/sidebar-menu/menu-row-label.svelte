<!-- Ported from mickadesign/fluid-functionalism registry/default/sidebar-menu.tsx @ 033f95e7 (MenuRowLabel) -->
<script lang="ts">
	// Splits leading string children out as the label so it can get the
	// ghost-span weight treatment; remaining element children (dots, trailing
	// icons) render as flex siblings after it — outside the text-box-trimmed
	// span, which would clip an inline SVG, and where `ml-auto` can push a
	// trailing control to the row's end.
	// Svelte: the leading text is `label` (or a string `children`) and the rest is the
	// `children` snippet; a component can't split its children. Without `label`, a snippet that
	// renders only text is the label (useSnippetText reads the DOM to tell).
	import type { Snippet } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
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
	const label = $derived(labelProp ?? (typeof content === 'string' ? content : ''));
	const restAfterLabel = $derived(probing ? undefined : rest);

	// Svelte: the server draws every probed snippet as the label (below). One that renders an
	// element is laid out as the row it becomes once the page is up: the cells' wrapper takes the
	// row's flex classes, the ghost goes, and the visible cell's children join the row.
	const GUESS_ROW =
		'has-[>span>*]:flex has-[>span>*]:flex-1 has-[>span>*]:items-center has-[>span>*]:gap-2 has-[>span>*]:transition-colors has-[>span>*]:duration-80';
	const GUESS_GHOST = 'has-[>*]:hidden';
	const GUESS_VISIBLE = 'has-[>*]:contents has-[>*]:[font-variation-settings:inherit]!';
</script>

<!-- The label: a ghost cell reserves the width at the heaviest weight, and the visible cell
     animates between weights over it. -->
{#snippet cells(text: Snippet, attach?: Attachment<HTMLElement>, guess = false)}
	<span class={cn('inline-grid min-w-0 text-left', textClass, guess && GUESS_ROW)}>
		<!-- Ghost: reserves width at the heaviest weight, hidden from AT.
		     Both cells truncate so a long label clips with an ellipsis
		     instead of wrapping the row. The trim box spans cap height to
		     baseline, so the overflow clip would shave ascenders and
		     descenders — symmetric padding extends the clip box past both
		     and the negative margins cancel it out of the row's height. -->
		<span
			class={cn(
				'col-start-1 row-start-1 invisible truncate pt-[0.25em] -mt-[0.25em] pb-[0.25em] -mb-[0.25em] [text-box:trim-both_cap_alphabetic]',
				guess && GUESS_GHOST,
			)}
			style:font-variation-settings={fontWeights.semibold}
			aria-hidden="true"
		>
			{@render text()}
		</span>
		<!-- Visible: animates between weights in the same cell -->
		<span
			{@attach attach}
			class={cn(
				'col-start-1 row-start-1 truncate pt-[0.25em] -mt-[0.25em] pb-[0.25em] -mb-[0.25em] transition-[color,font-variation-settings] duration-80 [text-box:trim-both_cap_alphabetic]',
				lit ? 'text-foreground' : 'text-muted-foreground',
				guess && GUESS_VISIBLE,
			)}
			style:font-variation-settings={emphasized ? fontWeights.semibold : fontWeights.normal}
		>
			{@render text()}
		</span>
	</span>
{/snippet}

{#snippet labelText()}{label}{/snippet}

{#snippet snippetText()}{@render rest?.()}{/snippet}

{#if probing && probe.textOnly}
	<!-- Svelte: a snippet that renders text alone is the label, drawn in both cells. The server
	     can't tell, so it draws every snippet this way, laid out as the row below when it renders
	     an element; once the page is up that one moves to the row below. -->
	{@render cells(snippetText, probe.attach, !probe.mounted)}
{:else if !label}
	<span
		{@attach probing ? probe.attach : undefined}
		class={cn(
			'flex min-w-0 flex-1 items-center gap-2 transition-colors duration-80',
			lit ? 'text-foreground' : 'text-muted-foreground',
			textClass,
		)}
	>
		{@render rest?.()}
	</span>
{:else}
	{@render cells(labelText)}
	{@render restAfterLabel?.()}
{/if}
