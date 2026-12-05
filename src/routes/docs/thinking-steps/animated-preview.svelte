<!-- Ported from mickadesign/fluid-functionalism app/docs/thinking-steps/page.tsx @ 033f95e7 (AnimatedPreview) -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { useIcon } from '#lib/icon-context/index.js';
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import type { DemoProps } from './demos.svelte.js';

	// ─── Animated preview wrapper ───────────────────────────────────────────────

	type PlaybackState = 'playing' | 'paused' | 'finished';

	let { code, children }: { code: string; children: Snippet<[DemoProps]> } = $props();

	let playback = $state<PlaybackState>('paused');
	let wrapperRef = $state<HTMLDivElement | null>(null);
	let manualPause = false;
	const resetRef: DemoProps['onResetRef'] = { current: null };

	// IntersectionObserver for viewport-driven playback
	$effect(() => {
		const el = wrapperRef;
		if (!el) return;

		const observer = new IntersectionObserver(
			([entry]) => {
				if (entry.intersectionRatio >= 0.5) {
					if (!manualPause) {
						playback = playback === 'finished' ? 'finished' : 'playing';
					}
				} else if (entry.intersectionRatio < 0.1) {
					manualPause = false;
					playback = playback === 'finished' ? 'finished' : 'paused';
				}
			},
			{ threshold: [0.1, 0.5] },
		);

		observer.observe(el);
		return () => observer.disconnect();
	});

	const handleFinished = () => {
		playback = 'finished';
	};

	const handleButtonClick = () => {
		if (playback === 'playing') {
			manualPause = true;
			playback = 'paused';
			return;
		}
		if (playback === 'paused') {
			manualPause = false;
			playback = 'playing';
			return;
		}
		// finished → replay
		manualPause = false;
		resetRef.current?.();
		playback = 'playing';
	};

	const playing = $derived(playback === 'playing');

	// Resolve icons via the icon system so they follow the selected library
	const pauseIcon = useIcon('pause');
	const playIcon = useIcon('play');
	const rotateIcon = useIcon('rotate-ccw');

	// Button icon/tooltip based on state
	const ButtonIcon = $derived(
		playback === 'playing' ? pauseIcon() : playback === 'paused' ? playIcon() : rotateIcon(),
	);
	const buttonTooltip = $derived(
		playback === 'playing' ? 'Pause' : playback === 'paused' ? 'Play' : 'Replay',
	);
</script>

{#snippet buttonIcon()}
	<ButtonIcon size={16} strokeWidth={1.5} />
{/snippet}

<div bind:this={wrapperRef}>
	<ComponentPreview
		{code}
		playbackButton={{
			icon: buttonIcon,
			tooltip: buttonTooltip,
			onClick: handleButtonClick,
		}}
	>
		{@render children({ playing, onFinished: handleFinished, onResetRef: resetRef })}
	</ComponentPreview>
</div>
