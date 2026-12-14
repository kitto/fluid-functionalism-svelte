<!-- Ported from mickadesign/fluid-functionalism app/docs/skill/hero-shared.tsx @ d26eb157 (Compare) -->
<script lang="ts">
	/** The two-up frame every example shares: generic on the left, the skill on
	 *  the right, each captioned. */
	// Svelte: `rootRef` is the `{ current }` box usePlayback returns, filled by bind:this.
	import type { Snippet } from 'svelte';
	import { cn } from '#lib/utils.js';
	import { useShape } from '#lib/shape-context/index.js';
	import FakeCursor from './hero-fake-cursor.svelte';
	import {
		FRAME_H,
		type Cursor,
		type PlaybackBind,
		type RootRef,
		type Side,
	} from './hero-shared.svelte.js';

	let {
		rootRef,
		bind,
		generic,
		skill,
		bare = false,
		active = null,
		cursor = null,
	}: {
		rootRef: RootRef;
		bind: PlaybackBind;
		generic: Snippet;
		skill: Snippet;
		/** Lists fill their frame themselves; everything else is centered in a
		 *  fixed-height frame. */
		bare?: boolean;
		/** The side whose turn it is; its caption darkens. */
		active?: Side | null;
		/** The scripted cursor, drawn over both sides while the script plays. */
		cursor?: Cursor | null;
	} = $props();

	const shape = useShape();
	const frame = $derived(
		cn(
			'relative w-full overflow-hidden',
			!bare && 'flex items-center justify-center',
			shape.container,
		),
	);
	const labelClass = (side: Side) =>
		cn(
			'text-site-caption transition-colors duration-150',
			active === side ? 'text-foreground' : 'text-muted-foreground',
		);
</script>

<!-- Keys typed in here reach the component, not the site's shortcuts. -->
<div
	bind:this={rootRef.current}
	data-keyboard-scope=""
	class="relative grid w-full max-w-xl gap-5 sm:grid-cols-2"
	role="presentation"
	{...bind}
>
	<div class="flex flex-col items-center gap-3">
		<div data-side="generic" class={frame} style:height={bare ? undefined : `${FRAME_H}px`}>
			{@render generic()}
		</div>
		<span class={labelClass('generic')}>
			<span aria-hidden="true">❌</span> Generic AI output
		</span>
	</div>
	<div class="flex flex-col items-center gap-3">
		<div data-side="skill" class={frame} style:height={bare ? undefined : `${FRAME_H}px`}>
			{@render skill()}
		</div>
		<span class={labelClass('skill')}>
			<span aria-hidden="true">✅</span> With the skill
		</span>
	</div>
	{#if cursor}
		<FakeCursor x={cursor.x} y={cursor.y} scale={cursor.scale} opacity={cursor.opacity} />
	{/if}
</div>
