// Ours: which doc pages exist yet. A page joins the sidebar and prev/next once it is ported, so
// navigation never links to a page this site doesn't have.
import { componentList, docOrder, systemNavList } from './components.js';

export const PORTED_DOCS: ReadonlySet<string> = new Set([
	'ask-user-questions',
	'badge',
	'banner',
	'breadcrumb',
	'button',
	'calendar',
	'card',
	'chat-message',
	'carousel-dots',
	'checkbox',
	'checkbox-group',
	'code-block',
	'color-picker',
	'combobox',
	'command-menu',
	'context-menu',
	'data-table',
	'date-picker',
	'dialog',
	'dropdown',
	'field',
	'fluid-hover',
	'input',
	'input-copy',
	'input-group',
	'input-message',
	'motion',
	'radio-group',
	'reveal',
	'select',
	'sizes',
	'surfaces',
	'scrollbars',
	'sidebar',
	'switch',
	'slider',
	'textarea',
	'thinking-indicator',
	'thinking-steps',
	'tooltip',
	'tabs',
	'typography',
	'table',
	'accordion',
]);

export const navSystems = systemNavList.filter((entry) => PORTED_DOCS.has(entry.slug));
export const navComponents = componentList.filter((entry) => PORTED_DOCS.has(entry.slug));
export const navOrder = docOrder.filter((entry) => PORTED_DOCS.has(entry.slug));
