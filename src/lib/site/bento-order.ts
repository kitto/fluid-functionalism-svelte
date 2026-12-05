// Ported from mickadesign/fluid-functionalism app/components/bento-grid.tsx @ 033f95e7 (displayOrder)

/**
 * Band layout. At xl (3 cols) the grid reads as horizontal bands: each 2-wide
 * card (medium/large) pairs with smalls filling the remaining column — a
 * large (2 rows) takes two smalls, a medium takes one. `side: "right"` pins
 * that band's wide card to columns 2–3 (xl:col-start-2); the dense auto-flow
 * backfills column 1 with the neighboring smalls, so the wide card alternates
 * left/right band by band.
 *
 * The size mix is balanced so the grid fills with NO holes at xl:
 * smalls needed = 2·(larges) + 1·(mediums) = 2·7 + 5 = 19 = smalls available.
 * At md (2 cols) only smalls take one column, so an odd small count leaves a
 * half row: the last small then spans the full row there (and goes back to
 * one column at xl). Adding a card or changing a gridSize breaks the xl
 * equation — rebalance before shipping or the bottom rows develop holes.
 */
export const displayOrder: { slug: string; side?: 'right' }[] = [
	{ slug: 'input-message' }, // band 1 · medium left
	{ slug: 'thinking-indicator' },
	{ slug: 'color-picker', side: 'right' }, // band 2 · large right
	{ slug: 'switch' },
	{ slug: 'combobox' },
	{ slug: 'card' }, // band 3 · medium left
	{ slug: 'select' },
	{ slug: 'command-menu', side: 'right' }, // band 4 · large right
	{ slug: 'tooltip' },
	{ slug: 'badge' },
	{ slug: 'sidebar' }, // band 5 · large left
	{ slug: 'radio-group' },
	{ slug: 'chat-message' },
	{ slug: 'thinking-steps', side: 'right' }, // band 6 · large right
	{ slug: 'tabs' },
	{ slug: 'checkbox-group' },
	{ slug: 'ask-user-questions' }, // band 7 · large left
	{ slug: 'slider' },
	{ slug: 'dropdown' },
	{ slug: 'banner', side: 'right' }, // band 8 · medium right
	{ slug: 'input-copy' },
	{ slug: 'accordion' }, // band 9 · medium left
	{ slug: 'input-group' },
	{ slug: 'carousel-dots', side: 'right' }, // band 10 · large right
	{ slug: 'button' },
	{ slug: 'breadcrumb' },
	{ slug: 'data-table' }, // band 11 · large left
	{ slug: 'table' },
	{ slug: 'dialog' },
	{ slug: 'calendar', side: 'right' }, // band 12 · medium right
	{ slug: 'date-picker' },
];
