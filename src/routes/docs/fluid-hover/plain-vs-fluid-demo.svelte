<!-- Ported from mickadesign/fluid-functionalism app/docs/fluid-hover/demos.tsx @ 033f95e7 (PlainVsFluidDemo) -->
<script lang="ts">
	/** The comparison's frame: the play/pause button in the preview header holds
	 *  the cursors on any frame. */
	import { useIcon } from '#lib/icon-context/index.js';
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import PlainVsFluidPreview from './plain-vs-fluid-preview.svelte';
	import { FLUID_HOVER_CODE } from './code.js';

	let paused = $state(false);
	const PauseIcon = useIcon('pause');
	const PlayIcon = useIcon('play');
</script>

{#snippet playbackIcon()}
	{#if paused}
		{@const Icon = PlayIcon()}
		<Icon size={16} strokeWidth={1.5} />
	{:else}
		{@const Icon = PauseIcon()}
		<Icon size={16} strokeWidth={1.5} />
	{/if}
{/snippet}

<ComponentPreview
	code={FLUID_HOVER_CODE}
	playbackButton={{
		icon: playbackIcon,
		tooltip: paused ? 'Play' : 'Pause',
		onClick: () => (paused = !paused),
	}}
>
	<PlainVsFluidPreview {paused} />
</ComponentPreview>
