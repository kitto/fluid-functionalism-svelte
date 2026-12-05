<!-- Ported from mickadesign/fluid-functionalism registry/default/color-picker.tsx @ 033f95e7 (EyeDropperButton) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useSize } from '#lib/size-context/index.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { useIsClient } from './color-picker.svelte.js';

	// Typed here because TypeScript's DOM lib doesn't ship EyeDropper.
	interface EyeDropperGlobal {
		open(): Promise<{ sRGBHex: string }>;
	}

	let { onPick }: { onPick: (hex: string) => void } = $props();

	const shape = useShape();
	const sizeClasses = useSize();
	const icons = useIcons();
	const PipetteIcon = $derived(icons.pipette);

	// window.EyeDropper exists only in Chromium-based browsers. The server and
	// the hydrating render both say "unsupported", so there is no hydration
	// mismatch, and the button never appears elsewhere.
	const isClient = useIsClient();
	const supported = $derived(isClient() && 'EyeDropper' in window);

	// open() rejects when the user presses Escape. Any rejection is swallowed:
	// cancelling a pick is not an error, and the color stays as it was.
	const handleClick = async () => {
		try {
			const Ctor = (window as unknown as { EyeDropper: new () => EyeDropperGlobal }).EyeDropper;
			const eye = new Ctor();
			const result = await eye.open();
			onPick(result.sRGBHex);
		} catch {
			// user cancelled
		}
	};
</script>

{#if supported}
	<button
		type="button"
		onclick={handleClick}
		aria-label="Pick color from screen"
		class={cn(
			'flex items-center justify-center text-muted-foreground bg-transparent hover:bg-hover hover:text-foreground active:bg-active transition-colors duration-80 outline-none focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)] cursor-pointer',
			sizeClasses.control,
			sizeClasses.px,
			shape.input,
		)}
	>
		<PipetteIcon size={sizeClasses.icon} strokeWidth={1.5} />
	</button>
{/if}
