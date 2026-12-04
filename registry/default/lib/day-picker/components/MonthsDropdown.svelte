<!-- Ported from gpbl/react-day-picker packages/react-day-picker/src/components/MonthsDropdown.tsx @ v10.0.2 (MIT, see ../index.ts) -->
<script lang="ts">
	import { useDayPicker } from '../useDayPicker.js';
	import type { DropdownProps } from './props.js';

	let props: DropdownProps = $props();
	const dayPicker = useDayPicker();
</script>

<dayPicker.components.Dropdown {...props} />
