<!-- Ported from mickadesign/fluid-functionalism registry/default/confirmation.tsx @ d26eb157 (Confirmation) -->
<script lang="ts">
	// ---------------------------------------------------------------------------
	// Confirmation asks for a yes or a no before something runs: an agent's tool
	// call, a command, a send. It is a Banner: the neutral low-contrast fill, the
	// Banner's grid, and its actions, so a question in a transcript reads like
	// every other message the app raises. Once answered, the buttons give way to
	// the answer in the same slot, and the row keeps its height.
	// ---------------------------------------------------------------------------
	import { cn } from '#lib/utils.js';
	import { spring } from '#lib/springs.js';
	import { useSize, typeClass } from '#lib/size-context/index.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { motion, motionStyle, type MotionProps } from '#lib/motion/index.js';
	import {
		Banner,
		BannerAction,
		BannerActions,
		BannerDescription,
		BannerTitle,
	} from '#lib/components/ui/banner/index.js';
	import type { ConfirmationProps } from './confirmation.js';

	let {
		title,
		description,
		icon,
		state = 'requested',
		onApprove,
		onDeny,
		approveLabel = 'Approve',
		denyLabel = 'Deny',
		approvedLabel = 'Approved',
		deniedLabel = 'Denied',
		size,
		ref = $bindable(null),
		...props
	}: ConfirmationProps = $props();

	const sizeClasses = useSize(() => size);
	const compact = $derived(sizeClasses.variant === 'compact');
	const icons = useIcons();
	const Check = $derived(icons.check);
	const X = $derived(icons.x);
	const titleId = $props.id();
	const descriptionId = `${titleId}-description`;
	const cardMotion = (): MotionProps => ({
		initial: { opacity: 0, scale: 0.96 },
		animate: { opacity: 1, scale: 1 },
		transition: spring.fast,
	});
</script>

<!-- A question to answer, not a status to announce: the answer below is
     the part that is announced. -->
<Banner
	bind:ref
	role="group"
	aria-labelledby={titleId}
	aria-describedby={description != null ? descriptionId : undefined}
	icon={icon ? icons[icon] : undefined}
	{size}
	{...props}
>
	<BannerTitle id={titleId}>
		{#if typeof title === 'string'}{title}{:else}{@render title()}{/if}
	</BannerTitle>
	{#if description != null}
		<BannerDescription id={descriptionId}>
			{#if typeof description === 'string'}{description}{:else}{@render description()}{/if}
		</BannerDescription>
	{/if}
	<BannerActions>
		{#if state === 'requested'}
			<!-- Primary first in the markup, for tab order; the Banner
			     places each by variant. -->
			<BannerAction variant="primary" onclick={onApprove}>{approveLabel}</BannerAction>
			<BannerAction variant="ghost" onclick={onDeny}>{denyLabel}</BannerAction>
		{:else}
			<!-- As tall as the buttons it replaces (28px), so the banner does
			     not change height when the answer lands. -->
			{#key state}
				<span
					role="status"
					class={cn(
						'flex h-7 items-center gap-1.5 text-foreground',
						typeClass('body', compact ? 'compact' : 'default'),
					)}
					style={motionStyle(cardMotion)}
					{@attach motion(cardMotion)}
				>
					{#if state === 'approved'}
						<Check size={14} strokeWidth={1.5} />
					{:else}
						<X size={14} strokeWidth={1.5} />
					{/if}
					{state === 'approved' ? approvedLabel : deniedLabel}
				</span>
			{/key}
		{/if}
	</BannerActions>
</Banner>
