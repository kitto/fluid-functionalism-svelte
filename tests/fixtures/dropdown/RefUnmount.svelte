<!-- Svelte-only fixture for tests/dropdown-ref.test.ts: a bound ref on an inline Dropdown that
	the parent removes. -->
<script lang="ts">
	import { Dropdown } from '#lib/components/ui/dropdown/index.js';
	import { MenuItem } from '#lib/components/ui/menu-item/index.js';

	let { onRef }: { onRef: (el: HTMLElement | null) => void } = $props();
	let show = $state(true);
	let ref = $state<HTMLDivElement | null>(null);
	$effect(() => onRef(ref));
</script>

<button onclick={() => (show = false)}>Remove</button>
{#if show}
	<Dropdown bind:ref>
		<MenuItem index={0} label="Teamspaces" onSelect={() => {}} />
	</Dropdown>
{/if}
