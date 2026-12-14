// Ported from mickadesign/fluid-functionalism lib/preset/combobox-options.ts @ d26eb157 (demo content)
// Svelte: only the demo content the docs page and the home tile read. The playground's
// state, preset codec and generator are not ported (playgrounds are out of v1).

/** How a created row becomes an item: the typed label, slugged as its value. */
export function comboboxItemFromQuery(query: string) {
	return { value: query.toLowerCase().replace(/\s+/g, '-'), label: query };
}

// ── Demo content, shared by the playground preview and the generator ────────

/** The library's own components: long enough for the list to scroll. */
export const COMBOBOX_COMPONENTS = [
	{ value: 'accordion', label: 'Accordion' },
	{ value: 'badge', label: 'Badge' },
	{ value: 'button', label: 'Button' },
	{ value: 'card', label: 'Card' },
	{ value: 'checkbox-group', label: 'CheckboxGroup' },
	{ value: 'color-picker', label: 'ColorPicker' },
	{ value: 'combobox', label: 'Combobox' },
	{ value: 'dialog', label: 'Dialog' },
	{ value: 'dropdown', label: 'Dropdown' },
	{ value: 'input-group', label: 'InputGroup' },
	{ value: 'radio-group', label: 'RadioGroup' },
	{ value: 'select', label: 'Select' },
	{ value: 'sidebar', label: 'Sidebar' },
	{ value: 'slider', label: 'Slider' },
	{ value: 'switch', label: 'Switch' },
	{ value: 'table', label: 'Table' },
	{ value: 'tabs', label: 'Tabs' },
] as const;

/** The two chips a multiple combobox starts with: the home bento tile, the
 *  docs playground, and the /demo pen all open on these. */
export const COMBOBOX_DEFAULT_VALUES = ['button', 'combobox'];

export const COMBOBOX_COPY = {
	placeholder: 'Pick a component…',
	placeholderMultiple: 'Add components…',
	empty: 'No component found.',
	allSelected: 'Every component is added.',
	error: 'Pick one to continue.',
} as const;
