<!-- Ported from mickadesign/fluid-functionalism registry/default/breadcrumb.tsx @ 033f95e7 (BreadcrumbLink) -->
<script lang="ts">
	import { createAttachmentKey } from 'svelte/attachments';
	import { cn } from '#lib/utils.js';
	import { fontWeights } from '#lib/font-weight.js';
	import {
		TARGET_ATTR,
		mergeCrumbProps,
		useCrumbProbe,
		useCutLabel,
		useTargetClasses,
		type BreadcrumbLinkProps,
	} from './breadcrumb.svelte.js';
	import CrumbContent from './crumb-content.svelte';
	import CrumbSeparator from './crumb-separator.svelte';
	import FullName from './full-name.svelte';

	let {
		class: className,
		style,
		render,
		label,
		children,
		onpointerenter,
		onfocus,
		ref = $bindable(null),
		...props
	}: BreadcrumbLinkProps = $props();

	const classes = useTargetClasses();
	const cutLabel = useCutLabel();
	const probe = useCrumbProbe();
	const text = $derived(label ?? probe.text ?? undefined);
	const refKey = createAttachmentKey();

	const own = $derived({
		...props,
		[TARGET_ATTR]: '',
		'data-slot': 'breadcrumb-link',
		class: cn(classes.value, className),
		// Svelte: upstream merges a style object; the crumb's weight leads the string and the
		// caller's `style` follows, so it wins the same way.
		style: [`font-variation-settings: ${fontWeights.normal}`, style].filter(Boolean).join('; '),
		onpointerenter: (e: PointerEvent & { currentTarget: HTMLAnchorElement }) => {
			onpointerenter?.(e);
			cutLabel.check(e.currentTarget);
		},
		onfocus: (e: FocusEvent & { currentTarget: HTMLAnchorElement }) => {
			onfocus?.(e);
			cutLabel.check(e.currentTarget);
		},
		[refKey]: (node: HTMLElement) => {
			ref = node;
			return () => {
				if (ref === node) ref = null;
			};
		},
	});
</script>

{#snippet content()}<CrumbContent {label} {probe} {children} /><CrumbSeparator />{/snippet}

<FullName {text} cut={cutLabel.cut}>
	{#snippet crumb(outer)}
		{@const merged = mergeCrumbProps(own, outer)}
		{#if typeof render === 'function'}
			{@render render({ ...merged, children: content })}
		{:else}
			<svelte:element this={render ?? 'a'} {...merged}>{@render content()}</svelte:element>
		{/if}
	{/snippet}
</FullName>
