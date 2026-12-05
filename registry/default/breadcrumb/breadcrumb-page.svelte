<!-- Ported from mickadesign/fluid-functionalism registry/default/breadcrumb.tsx @ 033f95e7 (BreadcrumbPage) -->
<script lang="ts">
	// The current page: foreground text, not a link, announced as the current
	// page. It joins the hover like every crumb, and keeps the crumb padding so
	// its text lines up with the links. It is the one crumb that gives way when
	// the trail runs out of room: its name truncates in place.
	import { createAttachmentKey } from 'svelte/attachments';
	import { cn } from '#lib/utils.js';
	import { fontWeights } from '#lib/font-weight.js';
	import {
		TARGET_ATTR,
		mergeCrumbProps,
		useCrumbClasses,
		useCrumbProbe,
		useCutLabel,
		type BreadcrumbPageProps,
	} from './breadcrumb.svelte.js';
	import CrumbContent from './crumb-content.svelte';
	import FullName from './full-name.svelte';

	let {
		class: className,
		style,
		label,
		children,
		onpointerenter,
		ref = $bindable(null),
		...props
	}: BreadcrumbPageProps = $props();

	const classes = useCrumbClasses();
	const cutLabel = useCutLabel();
	const probe = useCrumbProbe();
	const text = $derived(label ?? probe.text ?? undefined);
	const refKey = createAttachmentKey();

	const own = $derived({
		role: 'link',
		'aria-disabled': 'true',
		'aria-current': 'page',
		[TARGET_ATTR]: '',
		'data-slot': 'breadcrumb-page',
		class: cn(classes.value, 'shrink cursor-default text-foreground', className),
		style: [`font-variation-settings: ${fontWeights.normal}`, style].filter(Boolean).join('; '),
		...props,
		onpointerenter: (e: PointerEvent & { currentTarget: HTMLSpanElement }) => {
			onpointerenter?.(e);
			cutLabel.check(e.currentTarget);
		},
		[refKey]: (node: HTMLSpanElement) => {
			ref = node;
			return () => {
				if (ref === node) ref = null;
			};
		},
	});
</script>

<FullName {text} cut={cutLabel.cut}>
	{#snippet crumb(outer)}
		<span {...mergeCrumbProps(own, outer)}><CrumbContent {label} {probe} {children} /></span>
	{/snippet}
</FullName>
