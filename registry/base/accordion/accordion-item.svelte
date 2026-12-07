<!-- Ported from mickadesign/fluid-functionalism registry/base/accordion.tsx @ 033f95e7 (AccordionItem) -->
<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { Accordion as AccordionPrimitive } from '@mattpilott/base-ui-svelte/accordion';
	import { cn } from '#lib/utils.js';
	import { spring } from '#lib/springs.js';
	import { omit } from '#lib/omit.js';
	import { useRegisterFluidHoverItem } from '#lib/hooks/use-fluid-hover.svelte.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { motion, motionStyle, presence, type MotionProps } from '#lib/motion/index.js';
	import {
		setAccordionItemContext,
		useAccordionGroup,
		useStandaloneOpen,
		type AccordionItemProps,
	} from './accordion.js';

	let {
		value,
		index,
		disabled,
		highlight = 'item',
		children,
		class: className,
		ref = $bindable(null),
		...props
	}: AccordionItemProps = $props();

	let internalRef = $state<HTMLDivElement | null>(null);
	const groupCtx = useAccordionGroup();
	const standalone = useStandaloneOpen();
	const shape = useShape();

	const isOpen = $derived(
		groupCtx?.grouped ? groupCtx.openValues.has(value) : standalone.openValues.has(value),
	);

	let triggerRef = $state<HTMLDivElement | null>(null);

	useRegisterFluidHoverItem(
		() => (groupCtx?.grouped ? groupCtx.registerItem : undefined),
		() => index,
		() => triggerRef,
	);

	$effect(() => {
		if (groupCtx?.grouped && index !== undefined) {
			const el = internalRef;
			const i = index;
			if (isOpen && el) {
				groupCtx.registerFullItem(i, el);
			} else {
				groupCtx.registerFullItem(i, null, el ?? undefined);
			}
			return () => groupCtx.registerFullItem(i, null, el ?? undefined);
		}
	});

	setAccordionItemContext({
		get index() {
			return index;
		},
		get value() {
			return value;
		},
		get isOpen() {
			return isOpen;
		},
		setTrigger: (element) => (triggerRef = element),
		get highlight() {
			return highlight;
		},
	});

	function attachItem(node: HTMLDivElement) {
		internalRef = node;
		ref = node;
		return () => {
			if (internalRef === node) internalRef = null;
			if (ref === node) ref = null;
		};
	}
	const highlightMotion = (): MotionProps => ({
		initial: { opacity: 0 },
		animate: { opacity: 1 },
		transition: { duration: 0.12 },
	});
</script>

<AccordionPrimitive.Item {value} {disabled}>
	{#snippet render(itemProps)}
		{@const restItem = omit(itemProps as HTMLAttributes<HTMLDivElement>, ['style', 'children'])}
		<div
			{...restItem}
			{@attach attachItem}
			data-fluid-hover-index={index}
			class={cn(!groupCtx?.grouped && 'relative', className)}
			{...props}
		>
			<!-- Standalone expanded background. Under the default
			     "trigger" choice the tint lives inside AccordionTrigger,
			     where it covers the row and not the panel below it. -->
			{#if !groupCtx?.grouped && highlight === 'item'}
				{#if isOpen}
					<div
						class={`absolute inset-0 ${shape.bg} bg-accent/20 dark:bg-accent/12 pointer-events-none`}
						style={motionStyle(highlightMotion)}
						{@attach motion(highlightMotion)}
						out:presence={{ exit: { opacity: 0, transition: spring.moderate.exit } }}
					></div>
				{/if}
			{/if}
			{@render children()}
		</div>
	{/snippet}
</AccordionPrimitive.Item>
