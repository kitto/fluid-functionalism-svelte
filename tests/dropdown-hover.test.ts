// Ported from mickadesign/fluid-functionalism tests/dropdown-hover.test.tsx @ 6c7bfa59
/**
 * The Radix Dropdown's hover-to-open timer (`openOnHover`): what a hover
 * opens, a hover closes; a click or the keyboard owns its own open; a click
 * pins a hover-opened menu; and a request a controlled parent turns down
 * leaves no stale ownership behind.
 */
import { describe, it } from 'vitest';

// DIVERGENCE: `useHoverControl` lives in registry/radix/dropdown.tsx. Only the Base UI flavor is
// ported, and Base UI's Menu owns its own hover-to-open, so there is nothing here to test.
describe('Radix openOnHover timer', () => {
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('opens after the rest delay and closes after the close delay', () => {});
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('keeps the menu while the pointer crosses into it', () => {});
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('leaves a click-opened menu alone', () => {});
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('pins a hover-opened menu on click, once', () => {});
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('drops a hover request the parent turned down', () => {});
	// oxlint-disable-next-line vitest/no-disabled-tests
	it.skip('does not claim a stale request when the menu opens much later', () => {});
});
