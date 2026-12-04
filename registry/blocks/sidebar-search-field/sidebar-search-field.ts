// Ported from mickadesign/fluid-functionalism registry/blocks/sidebar-app/search-field.tsx @ 6c7bfa59 (props)
import type { SidebarInputProps } from '#lib/components/ui/sidebar/index.js';

export interface SidebarSearchFieldProps extends Omit<SidebarInputProps, 'class'> {
	/** Keystroke shown in the trailing chip. Pass null to drop the chip. */
	shortcut?: string | null;
}
