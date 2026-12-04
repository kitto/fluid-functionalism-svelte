<!-- Ported from mickadesign/fluid-functionalism registry/default/breadcrumb.tsx @ 6c7bfa59 (wrapLabels, internal) -->
<script lang="ts">
	// Puts a crumb's text in its own span so it can truncate: a text node in a
	// flex row can't take an ellipsis. Icons and other elements pass through,
	// so the icon gap still applies.
	// Svelte: a snippet can't be split into text and elements. Children that render text alone
	// become the label once they mount (read through the probe); until then, and for children
	// that render an element, the span is `contents`, so they sit in the crumb's flex row as
	// upstream's unwrapped elements do. Text beside an element comes in as `label`, after them.
	import type { Snippet } from 'svelte';
	import type { CrumbProbe } from './breadcrumb.svelte.js';

	let { label, probe, children }: { label?: string; probe: CrumbProbe; children?: Snippet } =
		$props();
</script>

{#if label !== undefined}
	{@render children?.()}<span data-slot="breadcrumb-label" class="min-w-0 truncate">{label}</span>
{:else if children}
	<span
		{@attach probe.attach}
		data-slot={probe.text ? 'breadcrumb-label' : undefined}
		class={probe.text ? 'min-w-0 truncate' : 'contents'}>{@render children()}</span
	>
{/if}
