<!-- Ported from gpbl/react-day-picker packages/react-day-picker/src/components/Dropdown.tsx @ v10.0.2 (MIT, see ../index.ts) -->
<script lang="ts">
	import { UI } from '../UI.js';
	import { useDayPicker } from '../useDayPicker.js';
	import type { DropdownProps } from './props.js';

	let { options, class: className, ...selectProps }: DropdownProps = $props();
	const dayPicker = useDayPicker();
	const cssClassSelect = $derived([dayPicker.classNames[UI.Dropdown], className].join(' '));
	const selectedOption = $derived(options?.find(({ value }) => value === selectProps.value));
</script>

<span
	data-disabled={selectProps.disabled}
	class={dayPicker.classNames[UI.DropdownRoot]}
	style={dayPicker.styles?.[UI.DropdownRoot]}
>
	<dayPicker.components.Select class={cssClassSelect} {...selectProps}>
		{#each options ?? [] as { value, label, disabled } (value)}
			<dayPicker.components.Option {value} {disabled}>{label}</dayPicker.components.Option>
		{/each}
	</dayPicker.components.Select>
	<span
		class={dayPicker.classNames[UI.CaptionLabel]}
		style={dayPicker.styles?.[UI.CaptionLabel]}
		aria-hidden="true"
	>
		{selectedOption?.label}
		<dayPicker.components.Chevron
			orientation="down"
			size={18}
			class={dayPicker.classNames[UI.Chevron]}
			style={dayPicker.styles?.[UI.Chevron]}
		/>
	</span>
</span>
