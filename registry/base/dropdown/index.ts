// Ported from mickadesign/fluid-functionalism registry/base/dropdown.tsx @ 6c7bfa59
import { Menu, type MenuTriggerProps } from '@mattpilott/base-ui-svelte/menu';
import Dropdown from './dropdown.svelte';

// ---------------------------------------------------------------------------
// Panel context — shared by the inline Dropdown and the popup DropdownContent.
//
// The context object itself lives in menu-item.tsx so MenuItem resolves
// whichever dropdown provider actually wraps it, even when dropdowns built
// on different primitives render side by side. Re-exported here so the
// public dropdown API is unchanged.
// ---------------------------------------------------------------------------
export {
	useDropdown,
	useDropdownMaybe,
	type DropdownContextValue,
	type MenuItemRenderOptions,
} from '#lib/components/ui/menu-item/index.js';

// ---------------------------------------------------------------------------
// DropdownTrigger
//
// Base UI's Menu.Trigger, re-exported under the library name. Composes via
// the `render` prop, so any element can be the trigger:
//
//   <DropdownTrigger render={<Button variant="secondary">Open</Button>} />
//
// Svelte: `render` is a snippet (see DIVERGENCES.md, dialog-base).
// ---------------------------------------------------------------------------
type DropdownTriggerProps = MenuTriggerProps;
const DropdownTrigger = Menu.Trigger;

export { default as DropdownMenu } from './dropdown-menu.svelte';
export { default as DropdownContent } from './dropdown-content.svelte';
export { default as DropdownSub } from './dropdown-sub.svelte';
export { default as DropdownSubTrigger } from './dropdown-sub-trigger.svelte';
export { default as DropdownSubContent } from './dropdown-sub-content.svelte';
export { default as DropdownLabel } from './dropdown-label.svelte';
export { default as DropdownSeparator } from './dropdown-separator.svelte';
export { DropdownSearch, DropdownEmpty } from '#lib/components/ui/dropdown-search/index.js';
export { Dropdown, DropdownTrigger };
export default Dropdown;
export type {
	DropdownProps,
	DropdownMenuProps,
	DropdownContentProps,
	DropdownSubProps,
	DropdownSubContentProps,
} from './dropdown.js';
export type { DropdownTriggerProps };
export type { DropdownSubTriggerProps } from '#lib/components/ui/dropdown-sub/index.js';
export type { DropdownSearchProps } from '#lib/components/ui/dropdown-search/index.js';
