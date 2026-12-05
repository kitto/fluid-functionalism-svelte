<!-- Ported from mickadesign/fluid-functionalism registry/default/data-table.tsx @ 6c7bfa59 (in place of flexRender) -->
<!-- Svelte-only: TanStack's flexRender (see render.ts). -->
<script lang="ts" module>
	import type { Snippet } from 'svelte';
	export interface FlexRenderProps<TContext> {
		/** A column's `header`, `cell` or `footer`: text, or a function of the context that returns
		 *  text, renderComponent(…) or renderSnippet(…). */
		content: unknown;
		context: TContext;
		/** Drawn when the content is empty. */
		fallback?: Snippet;
	}
</script>

<script lang="ts" generics="TContext">
	import { RenderComponentConfig, RenderSnippetConfig } from './render.js';

	let { content, context, fallback }: FlexRenderProps<TContext> = $props();
	const result = $derived(typeof content === 'function' ? content(context) : content);
</script>

{#if result instanceof RenderComponentConfig}
	<result.component {...result.props} />
{:else if result instanceof RenderSnippetConfig}
	{@render result.snippet(result.params)}
{:else if result === null || result === undefined || result === false}
	{@render fallback?.()}
{:else}
	{result}
{/if}
