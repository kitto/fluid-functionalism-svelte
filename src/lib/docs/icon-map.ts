// Ported from mickadesign/fluid-functionalism lib/docs/icon-map.tsx @ d26eb157

// Docs-site icon playground data: the multi-library icon map behind the
// "press I to cycle icon library" switcher. Lucide is the set that ships
// with icon-context; the other five ship as their own registry libs
// (icons-tabler, icons-phosphor, icons-hugeicons, icons-untitledui,
// icons-fluid), which
// is also how the starter installs the library a visitor picked.
// Svelte: Untitled UI's icons stay out of this port, so four libraries join Lucide.

import { defaultIcons, type IconComponent, type IconName } from '#lib/icon-context/index.js';
import { tablerIcons } from '#lib/icons-tabler/index.js';
import { phosphorIcons } from '#lib/icons-phosphor/index.js';
import { hugeiconsIcons } from '#lib/icons-hugeicons/index.js';
import { fluidIcons } from '#lib/icons-fluid/index.js';

export type IconLibrary = 'lucide' | 'tabler' | 'phosphor' | 'hugeicons' | 'fluid';

export const iconLibraryOrder: IconLibrary[] = [
	'fluid',
	'lucide',
	'tabler',
	'phosphor',
	'hugeicons',
];

export const iconLibraryLabels: Record<IconLibrary, string> = {
	lucide: 'Lucide',
	tabler: 'Tabler',
	phosphor: 'Phosphor',
	hugeicons: 'HugeIcons',
	fluid: 'Fluid Functionalism',
};

// ── Unified Map ─────────────────────────────────────────────

export const iconMap: Record<IconLibrary, Record<IconName, IconComponent>> = {
	lucide: defaultIcons,
	tabler: tablerIcons,
	phosphor: phosphorIcons,
	hugeicons: hugeiconsIcons,
	fluid: fluidIcons,
};
