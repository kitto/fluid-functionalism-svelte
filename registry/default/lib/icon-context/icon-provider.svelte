<!-- Ported from mickadesign/fluid-functionalism registry/default/lib/icon-context.tsx @ 033f95e7 (IconProvider) -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import {
		defaultIcons,
		setIconContext,
		type IconComponent,
		type IconName,
	} from './icon-context.js';

	/**
	 * Swap some or all icons for components from another library.
	 * Names left out of `icons` keep their default (Lucide) component, so a
	 * partial map never leaves a component without an icon.
	 */
	let {
		children,
		icons,
	}: {
		children?: Snippet;
		icons?: Partial<Record<IconName, IconComponent>>;
	} = $props();

	const value = $derived({ ...defaultIcons, ...icons });
	setIconContext(() => value);
</script>

{@render children?.()}
