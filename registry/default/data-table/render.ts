// Ported from mickadesign/fluid-functionalism registry/default/data-table.tsx @ 033f95e7 (in place of flexRender)
// Svelte-only: TanStack's `flexRender` draws whatever a column's `header` or
// `cell` returns, and React columns return elements. Svelte columns return one of these instead
// (see DIVERGENCES.md), as shadcn-svelte's data table does.
import type { Component, ComponentProps, Snippet } from 'svelte';

/** A component and its props, for a column's `header` or `cell`. */
export class RenderComponentConfig<TComponent extends Component<any>> {
	constructor(
		public component: TComponent,
		public props: ComponentProps<TComponent> | Record<string, never> = {},
	) {}
}

/** A snippet and its argument, for a column's `header` or `cell`. */
export class RenderSnippetConfig<TProps> {
	constructor(
		public snippet: Snippet<[TProps]>,
		public params: TProps,
	) {}
}

/** `cell: ({ row }) => renderComponent(Badge, { children: … })`. */
export function renderComponent<TComponent extends Component<any>>(
	component: TComponent,
	props: ComponentProps<TComponent> = {} as ComponentProps<TComponent>,
) {
	return new RenderComponentConfig(component, props);
}

/** `cell: ({ row }) => renderSnippet(statusCell, row.original)`, the snippet declared in the
 *  component that builds the columns. */
export function renderSnippet<TProps>(snippet: Snippet<[TProps]>, params: TProps) {
	return new RenderSnippetConfig(snippet, params);
}
