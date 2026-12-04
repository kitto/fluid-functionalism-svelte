// Ported from mickadesign/fluid-functionalism lib/right-rail.tsx @ 6c7bfa59 (context)
// ---------------------------------------------------------------------------
// A slot in the desktop right rail (below "Make them yours") that any page can
// fill. The page keeps ownership of the content — it renders through a portal
// into this target, so context and state still flow from the page tree.
// Used by the Card doc's Playground to park its controls in the rail while the
// live preview stays in the main column.
// Svelte: the target and hairline are right-rail-target.svelte and rail-hairline.svelte.
// ---------------------------------------------------------------------------
import { getContext, setContext } from 'svelte';

interface RightRailValue {
	node: HTMLElement | null;
	setNode: (node: HTMLElement | null) => void;
}

const RightRailContext = Symbol('RightRailContext');

/** Svelte: RightRailProvider, called by the layout that hosts the rail. */
export function provideRightRail() {
	let node = $state<HTMLElement | null>(null);
	setContext<RightRailValue>(RightRailContext, {
		get node() {
			return node;
		},
		setNode: (next) => {
			node = next;
		},
	});
}

function useRightRail(): RightRailValue {
	return (
		getContext<RightRailValue | undefined>(RightRailContext) ?? {
			node: null,
			setNode: () => {},
		}
	);
}

/** The rail's DOM node, or null when the rail isn't mounted (below xl it's
 *  display:none — callers should fall back to inline rendering there). A getter. */
export function useRightRailNode(): () => HTMLElement | null {
	const rail = useRightRail();
	return () => rail.node;
}

export { useRightRail };
