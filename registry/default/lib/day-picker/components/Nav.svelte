<!-- Ported from gpbl/react-day-picker packages/react-day-picker/src/components/Nav.tsx @ v10.0.2 (MIT, see ../index.ts) -->
<script lang="ts">
	import { UI } from '../UI.js';
	import { useDayPicker } from '../useDayPicker.js';
	import type { NavProps } from './props.js';

	let {
		onPreviousClick,
		onNextClick,
		previousMonth,
		nextMonth,
		children: _children,
		...navProps
	}: NavProps = $props();
	const dayPicker = useDayPicker();
	const { components, classNames } = $derived(dayPicker);
	const styles = $derived(dayPicker.styles);

	const handleNextClick = (e: MouseEvent) => {
		if (nextMonth) {
			onNextClick?.(e);
		}
	};

	const handlePreviousClick = (e: MouseEvent) => {
		if (previousMonth) {
			onPreviousClick?.(e);
		}
	};
</script>

<nav {...navProps}>
	<components.PreviousMonthButton
		type="button"
		class={classNames[UI.PreviousMonthButton]}
		style={styles?.[UI.PreviousMonthButton]}
		tabindex={previousMonth ? undefined : -1}
		aria-disabled={previousMonth ? undefined : true}
		aria-label={dayPicker.labels.labelPrevious(previousMonth)}
		onclick={handlePreviousClick}
	>
		<components.Chevron
			disabled={previousMonth ? undefined : true}
			class={classNames[UI.Chevron]}
			style={styles?.[UI.Chevron]}
			orientation="left"
		/>
	</components.PreviousMonthButton>
	<components.NextMonthButton
		type="button"
		class={classNames[UI.NextMonthButton]}
		style={styles?.[UI.NextMonthButton]}
		tabindex={nextMonth ? undefined : -1}
		aria-disabled={nextMonth ? undefined : true}
		aria-label={dayPicker.labels.labelNext(nextMonth)}
		onclick={handleNextClick}
	>
		<components.Chevron
			disabled={nextMonth ? undefined : true}
			orientation="right"
			class={classNames[UI.Chevron]}
			style={styles?.[UI.Chevron]}
		/>
	</components.NextMonthButton>
</nav>
