<!-- Fixture for tests/button-render.test.ts: Button rendered as a link, the Svelte spellings of
     upstream's `asChild` and `render={<a />}`. -->
<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.js';

	let { mode }: { mode: 'snippet' | 'snippet-own-children' | 'tag' | 'plain' } = $props();
</script>

{#if mode === 'snippet'}
	<Button>
		{#snippet render({ children, ...props })}
			<a href="/docs" {...props}>{@render children()}</a>
		{/snippet}
		Read the docs
	</Button>
{:else if mode === 'snippet-own-children'}
	<Button>
		{#snippet render({ children: _internals, ...props })}
			<a href="/docs" {...props}>Read the docs</a>
		{/snippet}
	</Button>
{:else if mode === 'tag'}
	<Button render="a" href="/docs" nativeButton={false}>Read the docs</Button>
{:else}
	<Button>Save</Button>
{/if}
