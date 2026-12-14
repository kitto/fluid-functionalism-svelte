<!-- Ported from mickadesign/fluid-functionalism registry/default/breadcrumb.tsx @ d26eb157 (wrapLabels, internal) -->
<script lang="ts">
	// Puts a crumb's text in its own span so it can truncate: a text node in a
	// flex row can't take an ellipsis. Icons and other elements pass through,
	// so the icon gap still applies.
	// Svelte: a snippet can't be split into text and elements. Children that render text alone
	// are the label (read through the probe). The server can't tell, so it draws every snippet
	// as the label, and the span is `contents` when it holds an element (`has-[>*]:contents`),
	// so the elements sit in the crumb's flex row as upstream's unwrapped elements do; once the
	// page is up the probe says so. Text beside an element comes in as `label`, after them.
	import type { Snippet } from 'svelte';
	import type { CrumbProbe } from './breadcrumb.svelte.js';

	let { label, probe, children }: { label?: string; probe: CrumbProbe; children?: Snippet } =
		$props();

	// Svelte: the server's guess, before the probe has read the children.
	const GUESS = 'min-w-0 truncate has-[>*]:contents';
</script>

{#if label !== undefined}
	{@render children?.()}<span data-slot="breadcrumb-label" class="min-w-0 truncate">{label}</span>
{:else if children}
	<span
		{@attach probe.attach}
		data-slot={probe.textOnly ? 'breadcrumb-label' : undefined}
		class={probe.mounted ? (probe.textOnly ? 'min-w-0 truncate' : 'contents') : GUESS}
		>{@render children()}</span
	>
{/if}
