// Ported from mickadesign/fluid-functionalism registry/default/lib/fluid-provider.tsx @ d26eb157
import type { Snippet } from 'svelte';
import type { ShapeVariant } from '#lib/shape-context/index.js';
import type { SizeVariant } from '#lib/size-context/index.js';
import type { IconComponent, IconName } from '#lib/icon-context/index.js';

export interface FluidProviderProps {
	children: Snippet;
	/** Corner style of every component. Readable and switchable at runtime
	 *  through useShapeContext(). */
	shape?: ShapeVariant;
	/** Size step of every control. Readable and switchable at runtime through
	 *  useSizeContext(). */
	size?: SizeVariant;
	/** Icons by slot name. Slots left out keep Lucide. Pass a module-scope
	 *  object: a new object each render re-renders every icon. */
	icons?: Partial<Record<IconName, IconComponent>>;
}
