<!-- Ported from mickadesign/fluid-functionalism app/docs/typography/demos.tsx @ 6c7bfa59 (TrimDemo) -->
<script lang="ts">
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import Specimen from './specimen.svelte';
	import TrimChip from './trim-chip.svelte';

	const above = (px: number | null) =>
		px === null ? '' : `: ${Math.round(px)}px above the capitals`;

	let plain = $state<number | null>(null);
	let trimmed = $state<number | null>(null);
	// A browser without text-box sets both chips the same.
	let trims = $state(true);
</script>

<ComponentPreview hideHeader>
	<div class="grid w-full max-w-xl gap-5 sm:grid-cols-2">
		<Specimen
			good={false}
			class="flex h-16 items-center justify-center"
			caption={`Untrimmed${above(plain)}`}
		>
			<TrimChip trimmed={false} onAbove={(px) => (plain = px)} />
		</Specimen>
		<Specimen
			good
			class="flex h-16 items-center justify-center"
			caption={`Trimmed${trims ? above(trimmed) : ': not in this browser yet'}`}
		>
			<TrimChip
				trimmed
				onAbove={(px) => {
					trimmed = px;
					trims = CSS.supports('text-box', 'trim-both cap alphabetic');
				}}
			/>
		</Specimen>
	</div>
</ComponentPreview>
