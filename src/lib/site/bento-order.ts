// Ported from mickadesign/fluid-functionalism app/components/bento-grid.tsx @ 6c7bfa59 (displayOrder)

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

/**
 * Svelte: the order while some of upstream's tiles have no port. Upstream's order with those
 * tiles left out sends every wide card to the right (the dense flow backfills the gaps they
 * leave), so this keeps upstream's tiles, sides and sequence and regroups them into bands:
 * 6 larges and 5 mediums take 17 of the 18 smalls, and the last one sits alone in the last row
 * at xl (18 is even, so md has no half row). The grid uses displayOrder once
 * every tile in it has a preview; until then a tile that lands joins this list, and a test
 * keeps the two in step with the previews.
 */
export const interimOrder: { slug: string; side?: 'right' }[] = [
	{ slug: 'input-message' }, // medium left
	{ slug: 'thinking-indicator' },
	{ slug: 'color-picker', side: 'right' }, // large right
	{ slug: 'switch' },
	{ slug: 'select' },
	{ slug: 'card' }, // medium left
	{ slug: 'tooltip' },
	{ slug: 'command-menu', side: 'right' }, // large right
	{ slug: 'badge' },
	{ slug: 'radio-group' },
	{ slug: 'sidebar' }, // large left
	{ slug: 'combobox' },
	{ slug: 'chat-message' },
	{ slug: 'tabs' },
	{ slug: 'thinking-steps', side: 'right' }, // large right
	{ slug: 'checkbox-group' },
	{ slug: 'ask-user-questions' }, // large left
	{ slug: 'dropdown' },
	{ slug: 'input-copy' },
	{ slug: 'banner', side: 'right' }, // medium right
	{ slug: 'input-group' },
	{ slug: 'accordion' }, // medium left
	{ slug: 'slider' },
	{ slug: 'button' },
	{ slug: 'carousel-dots', side: 'right' }, // large right
	{ slug: 'table' },
	{ slug: 'dialog' },
	{ slug: 'calendar', side: 'right' }, // medium right
	{ slug: 'date-picker' },
];

/** The order the grid draws: upstream's once it has every tile. */
export function bentoOrder(hasPreview: (slug: string) => boolean) {
	return displayOrder.every(({ slug }) => hasPreview(slug)) ? displayOrder : interimOrder;
}
