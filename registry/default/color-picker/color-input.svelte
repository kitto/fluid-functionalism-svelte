<!-- Ported from mickadesign/fluid-functionalism registry/default/color-picker.tsx @ 6c7bfa59 (ColorInput) -->
<script lang="ts">
	// ---------------------------------------------------------------------------
	// ColorInput
	//
	// Two internal variants behind one API:
	// - TextColorInput: draft-based text input (hex).
	// - ScrubColorInput: numeric channels, built on Base UI's NumberField whose
	//   ScrubArea provides pointer-lock scrubbing with a virtual cursor,
	//   replacing the old hand-rolled pointer-capture logic.
	// ---------------------------------------------------------------------------
	import TextColorInput from './text-color-input.svelte';
	import ScrubColorInput from './scrub-color-input.svelte';
	import type { ColorInputProps } from './color-picker.svelte.js';

	let { scrubbable = false, ref = $bindable(null), ...props }: ColorInputProps = $props();
</script>

{#if scrubbable}
	<ScrubColorInput bind:ref {...props} />
{:else}
	<TextColorInput bind:ref {...props} />
{/if}
