<!-- Ported from mickadesign/fluid-functionalism lib/docs/workspace-demo.tsx @ 6c7bfa59 (WorkspaceMenuItems) -->
<script lang="ts">
	// Standardized workspace-switcher menu content, shared by every sidebar demo
	// with a workspace header (doc page shells + the playground). Rows carry the
	// trigger's letter-tile treatment in grey shades; the visible square renders
	// at the trigger's 20px, centred on the row's icon slot so the tiles land on
	// the sidebar's leading icon axis.
	import { MenuItem } from '#lib/components/ui/menu-item/index.js';
	import { useIcons } from '#lib/icon-context/index.js';
	import { letterTile } from './workspace-demo.js';

	const icons = useIcons();
	const tileA = letterTile('A', 'bg-foreground text-background');
	const tileF = letterTile('F', 'bg-muted-foreground text-background');
	const tileP = letterTile('P', 'bg-muted-foreground/60 text-background');
</script>

<MenuItem index={0} icon={tileA} label="Acme Inc" checked onSelect={() => {}} />
<MenuItem index={1} icon={tileF} label="Fluid Labs" onSelect={() => {}} />
<MenuItem index={2} icon={tileP} label="Personal" onSelect={() => {}} />
<!-- The bare plus glyph shares the tiles' column axis (both centre on the row's icon slot). -->
<MenuItem index={3} icon={icons.plus} label="New workspace" onSelect={() => {}} />
