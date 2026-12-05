<!-- Ported from mickadesign/fluid-functionalism registry/default/sidebar-core.tsx @ 033f95e7 (SlotElement) -->
<script lang="ts">
	// Svelte: `render` is a tag name or a snippet (see SlotRender), never a React element to
	// clone, so there is no template to merge into: a snippet receives the part's props and
	// spreads them onto its own element. `ref` is an attachment that gets the element either
	// way, as the forwarded ref upstream composes. A local slot instead of a primitive-library
	// one so every menu part exists in exactly one flavor-neutral copy.
	import type { Snippet } from 'svelte';
	import { createAttachmentKey, type Attachment } from 'svelte/attachments';
	import type { SlotRender } from './sidebar-core.svelte.js';

	let {
		render,
		defaultTag,
		elementRef,
		props,
		children,
	}: {
		render?: SlotRender;
		defaultTag: string;
		elementRef?: Attachment<HTMLElement>;
		props: Record<string, unknown>;
		children?: Snippet;
	} = $props();

	const refKey = createAttachmentKey();
	const withRef = $derived(elementRef ? { ...props, [refKey]: elementRef } : props);
</script>

{#if typeof render === 'function'}
	{@render render({ ...withRef, children })}
{:else}
	<svelte:element this={render ?? defaultTag} {...withRef}>{@render children?.()}</svelte:element>
{/if}
