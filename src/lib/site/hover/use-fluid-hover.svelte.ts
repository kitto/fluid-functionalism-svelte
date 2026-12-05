// Ported from mickadesign/fluid-functionalism hooks/use-fluid-hover.ts @ 033f95e7
// The site's copy of `#lib/hooks/use-fluid-hover.svelte.js`, which every registry
// component imports. It runs both implementations and hands the component
// the one the Hover setting picks: fluid (`registry/default`) or standard
// (`registry/standard`), the file an install from `r/standard/` gets. Both
// are always called so the hook order never changes when the setting flips;
// rows register with both, the pointer only drives the active one.
// Svelte: scripts/shims.mjs points the generated shim here.
import { untrack } from 'svelte';
import * as Fluid from '../../../../registry/default/hooks/use-fluid-hover.svelte.js';
import * as Standard from '../../../../registry/standard/hooks/use-fluid-hover.svelte.js';
import { useHoverMode } from '../../docs/hover-mode.svelte.js';

export {
	useRegisterFluidHoverItem,
	useFluidHoverSelect,
	ACTIVE_ATTR,
	ACTIVE_INDEX_ATTR,
	pickNearest,
	isOwnEvent,
} from '../../../../registry/default/hooks/use-fluid-hover.svelte.js';
export type {
	FluidHoverActiveStore,
	ItemRect,
	PickNearestInput,
	UseFluidHoverReturn,
	UseFluidHoverOptions,
} from '../../../../registry/default/hooks/use-fluid-hover.svelte.js';

// Svelte: the return is a live view over the active implementation (React: a spread of it,
// taken each render).
export function useFluidHover<T extends HTMLElement>(
	container: () => T | null | undefined,
	options: () => Fluid.UseFluidHoverOptions = () => ({}),
): Fluid.UseFluidHoverReturn {
	const fluid = Fluid.useFluidHover(container, options);
	const standard = Standard.useFluidHover(container, options);
	const mode = useHoverMode();
	const active = (): Fluid.UseFluidHoverReturn => (mode() === 'standard' ? standard : fluid);

	// The idle one lets go of its highlight, so only the active one marks a row.
	$effect(() => {
		const m = mode();
		untrack(() => (m === 'standard' ? fluid : standard).setActiveIndex(null));
	});

	return {
		get activeIndex() {
			return active().activeIndex;
		},
		setActiveIndex: (value) => active().setActiveIndex(value),
		activeStore: {
			subscribe: (listener) => active().activeStore.subscribe(listener),
			get: () => active().activeStore.get(),
		},
		get itemRects() {
			return active().itemRects;
		},
		get isMeasured() {
			return active().isMeasured;
		},
		get session() {
			return active().session;
		},
		sessionRef: {
			get current() {
				return active().sessionRef.current;
			},
		},
		handlers: {
			onmousemove: (e) => active().handlers.onmousemove(e),
			onmouseenter: () => active().handlers.onmouseenter(),
			onmouseleave: () => active().handlers.onmouseleave(),
			onclick: (e) => active().handlers.onclick(e),
		},
		registerItem: (index, element, owner) => {
			fluid.registerItem(index, element, owner);
			standard.registerItem(index, element, owner);
		},
		remeasure: () => {
			fluid.remeasure();
			standard.remeasure();
		},
		measureItems: () => {
			fluid.measureItems();
			standard.measureItems();
		},
	};
}
