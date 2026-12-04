<!-- Ported from mickadesign/fluid-functionalism registry/default/breadcrumb.tsx @ 6c7bfa59 (BreadcrumbButton) -->
<script lang="ts">
	// A crumb that acts instead of navigating: the trigger of a Dropdown on a
	// step, or of the collapsed middle of the trail.
	//
	//   <DropdownTrigger>
	//     {#snippet render(props)}<BreadcrumbButton {...props}>Components</BreadcrumbButton>{/snippet}
	//   </DropdownTrigger>
	import { createAttachmentKey } from 'svelte/attachments';
	import { cn } from '#lib/utils.js';
	import { fontWeights } from '#lib/font-weight.js';
	import {
		TARGET_ATTR,
		isMenuOpen,
		mergeCrumbProps,
		useCrumbProbe,
		useCutLabel,
		useTargetClasses,
		type BreadcrumbButtonProps,
	} from './breadcrumb.svelte.js';
	import CrumbContent from './crumb-content.svelte';
	import CrumbSeparator from './crumb-separator.svelte';
	import FullName from './full-name.svelte';

	let {
		class: className,
		style,
		type = 'button',
		label,
		children,
		onpointerenter,
		onfocus,
		ref = $bindable(null),
		...props
	}: BreadcrumbButtonProps = $props();

	const classes = useTargetClasses();
	const cutLabel = useCutLabel();
	const probe = useCrumbProbe();
	const text = $derived(label ?? probe.text ?? undefined);
	const refKey = createAttachmentKey();

	// An ellipsis-only button still gets a name when the app leaves out its
	// aria-label: the sr-only "More" alone doesn't say what it opens.
	// Svelte: read from what the children rendered, once they mount.
	const own = $derived({
		type,
		[TARGET_ATTR]: '',
		'data-slot': 'breadcrumb-button',
		class: cn(classes.value, className),
		style: [`font-variation-settings: ${fontWeights.normal}`, style].filter(Boolean).join('; '),
		'aria-label': probe.ellipsis ? 'Show hidden steps' : undefined,
		...props,
		onpointerenter: (e: PointerEvent & { currentTarget: HTMLButtonElement }) => {
			onpointerenter?.(e);
			cutLabel.check(e.currentTarget);
		},
		onfocus: (e: FocusEvent & { currentTarget: HTMLButtonElement }) => {
			onfocus?.(e);
			cutLabel.check(e.currentTarget);
		},
		[refKey]: (node: HTMLButtonElement) => {
			ref = node;
			return () => {
				if (ref === node) ref = null;
			};
		},
	});
</script>

<FullName {text} cut={cutLabel.cut} menuOpen={isMenuOpen(props)}>
	{#snippet crumb(outer)}
		<button {...mergeCrumbProps(own, outer)}
			><CrumbContent {label} {probe} {children} /><CrumbSeparator /></button
		>
	{/snippet}
</FullName>
