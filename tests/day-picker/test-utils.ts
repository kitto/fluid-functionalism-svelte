// Ported from gpbl/react-day-picker test/elements.ts, test/user.ts, test/setTestTime.ts @ v10.0.2
// Svelte: the queries and the user are the same; fake timers fake only the clock (`Date`), so
// user-event and Svelte's scheduler keep running on real timers.
import { type ByRoleOptions, screen } from '@testing-library/svelte';
import { userEvent } from '@testing-library/user-event';
import { afterAll, beforeAll, vi } from 'vitest';
import {
	DayFlag,
	labelDayButton,
	labelGridcell,
	labelMonthDropdown,
	labelYearDropdown,
	SelectionState,
} from '#lib/day-picker/index.js';

export const user = userEvent.setup();

export function setTestTime(date: Date) {
	beforeAll(() => {
		vi.useFakeTimers({ toFake: ['Date'] });
		vi.setSystemTime(date);
	});

	afterAll(() => {
		vi.useRealTimers();
	});
}

/** Return the previous button element from the screen. */
export function previousButton(name: ByRoleOptions['name'] = 'Go to the Previous Month') {
	return screen.getByRole('button', { name });
}

/** Return the next button element from the screen. */
export function nextButton(name: ByRoleOptions['name'] = 'Go to the Next Month') {
	return screen.getByRole('button', { name });
}

/** Return the columnheader element from the screen. */
export function columnheader(name?: ByRoleOptions['name']) {
	return screen.getByRole('columnheader', { name, hidden: true });
}

/** Return the grid element from the screen. */
export function grid(name?: ByRoleOptions['name']) {
	return screen.getByRole('grid', { name });
}

/** Return the parent element of the next button from the screen. */
export function nav() {
	return screen.getByRole('navigation');
}

/** Return the button element with the date. */
export function dateButton(date: Date) {
	return screen.getByRole('button', {
		name: new RegExp(
			labelDayButton(date, {
				[DayFlag.disabled]: false,
				[DayFlag.hidden]: false,
				[DayFlag.outside]: false,
				[DayFlag.focused]: false,
				[DayFlag.today]: false,
				[SelectionState.range_end]: false,
				[SelectionState.range_middle]: false,
				[SelectionState.range_start]: false,
				[SelectionState.selected]: false,
			}),
			's',
		),
	});
}

/** Return the gridcell element with the date. */
export function gridcell(date: Date, interactive?: boolean) {
	if (interactive)
		return screen.getByRole('gridcell', {
			name: date.getDate().toString(),
		});
	return screen.getByRole('gridcell', {
		name: labelGridcell(date),
	});
}

/** Return the rowheader element from the screen. */
export function rowheader(name?: ByRoleOptions['name']) {
	return screen.getByRole('rowheader', { name });
}

/** Return the year dropdown element from the screen. */
export function yearDropdown() {
	return screen.getByRole('combobox', { name: labelYearDropdown() });
}

/** Return the month dropdown. */
export function monthDropdown() {
	return screen.getByRole('combobox', { name: labelMonthDropdown() });
}

/** Return the focused element. */
export function activeElement() {
	return document.activeElement as HTMLElement;
}
