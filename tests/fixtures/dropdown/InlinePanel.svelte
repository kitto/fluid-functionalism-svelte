<!-- Fixture for tests/dropdown-inline-shape.test.ts: upstream's inline panel. -->
<script lang="ts">
	import { Dropdown } from '#lib/components/ui/dropdown/index.js';
	import { MenuItem } from '#lib/components/ui/menu-item/index.js';
</script>

<Dropdown checkedIndex={0}>
	<MenuItem index={0} label="Teamspaces" checked onSelect={() => {}} />
	<MenuItem index={1} label="Recents" onSelect={() => {}} />
</Dropdown>
