// Ported from mickadesign/fluid-functionalism registry/default/field.tsx @ d26eb157
// Svelte: the components are `field*.svelte`; this file keeps the types and the helpers they share.
import type { Snippet } from 'svelte';
import type { HTMLAttributes, HTMLFieldsetAttributes, HTMLLabelAttributes } from 'svelte/elements';

// ---------------------------------------------------------------------------
// Field composes a label, a control, helper text and a validation message
// into one accessible block. It owns layout and type only: the control is
// any Input, Textarea, Select, Switch, Checkbox or Slider placed inside.
//
//   <Field data-invalid>
//     <FieldLabel htmlFor="email">Email</FieldLabel>
//     <Input id="email" aria-invalid />
//     <FieldError>Enter a valid email address.</FieldError>
//   </Field>
//
// Labels and messages sit flush with the control's edge. `data-invalid` on
// Field turns its label red; the control carries its own `aria-invalid`.
// Field links its FieldDescription and FieldError to the control through
// aria-describedby, so a screen reader reads them on focus.
// ---------------------------------------------------------------------------

export type FieldPartProps<T extends HTMLElement = HTMLDivElement> = HTMLAttributes<T> & {
	ref?: T | null;
	children?: Snippet;
};

export type FieldSetProps = HTMLFieldsetAttributes & {
	ref?: HTMLFieldSetElement | null;
	children?: Snippet;
};

export interface FieldLegendProps extends FieldPartProps<HTMLLegendElement> {
	/** `legend` titles a section; `label` matches FieldLabel, for a fieldset
	 *  nested inside a field group. */
	variant?: 'legend' | 'label';
}

export type FieldOrientation = 'vertical' | 'horizontal' | 'responsive';

// Stacked, label, control, description and error sit 4px apart at both
// steps, like InputField. Side by side, a control and its label take the
// ladder's control-to-label gap (8px, 4px compact), added in Field.
export const orientationClasses: Record<FieldOrientation, string> = {
	vertical: 'flex-col gap-1',
	// A control beside its label. With a FieldContent (label + description)
	// the control aligns to the first line instead of the block's center, so
	// a checkbox drops 2px to sit centered on that line (16px box on a 20px
	// line, 14 on 18 compact).
	horizontal:
		'flex-row items-center has-[>[data-slot=field-content]]:items-start has-[>[data-slot=field-content]]:[&>[data-slot=checkbox]]:mt-0.5',
	// In a row the control drops its full width (an Input is w-full on its
	// own) so the label column keeps the room; stacked, everything spans.
	responsive:
		'flex-col gap-1 @md/field-group:flex-row @md/field-group:items-center @md/field-group:*:w-auto @md/field-group:has-[>[data-slot=field-content]]:items-start @md/field-group:has-[>[data-slot=field-content]]:[&>[data-slot=checkbox]]:mt-0.5',
};

// The control Field describes: a library control first, then any native one.
// A hidden form mirror (aria-hidden) is never the control.
const LIBRARY_CONTROL =
	'[data-slot=input], [data-slot=textarea], [data-slot=checkbox], [role=combobox]';
const NATIVE_CONTROL = 'input:not([type=hidden]):not([aria-hidden=true]), textarea, select';

/** Points the field's control at its own descriptions and errors, keeping
 *  any ids the caller passed. Nested fields are skipped: each describes only
 *  what sits directly in it. */
export function linkDescriptions(root: HTMLElement) {
	const own = (el: Element) => el.closest('[data-slot=field]') === root;
	const find = (selector: string) =>
		Array.from(root.querySelectorAll<HTMLElement>(selector)).find(own);
	const control = find(LIBRARY_CONTROL) ?? find(NATIVE_CONTROL);
	if (!control) return;
	const ids = Array.from(
		root.querySelectorAll<HTMLElement>('[data-slot=field-description], [data-slot=field-error]'),
	)
		.filter(own)
		.map((el) => el.id)
		.filter(Boolean);
	const linked = (control.dataset.fieldDescribedby ?? '').split(' ');
	const theirs = (control.getAttribute('aria-describedby') ?? '')
		.split(' ')
		.filter((id) => id && !linked.includes(id));
	const next = [...theirs, ...ids].join(' ');
	// Svelte: written only when it changes, since Field re-links from a MutationObserver
	// that sees this attribute too.
	if (next) {
		if (control.getAttribute('aria-describedby') !== next) {
			control.setAttribute('aria-describedby', next);
		}
	} else control.removeAttribute('aria-describedby');
	control.dataset.fieldDescribedby = ids.join(' ');
}

export interface FieldProps extends FieldPartProps {
	/** Stack the label above the control, put them side by side, or switch
	 *  to side by side once the surrounding FieldGroup is wide enough. */
	orientation?: FieldOrientation;
}

export type FieldLabelProps = HTMLLabelAttributes & {
	ref?: HTMLLabelElement | null;
	children?: Snippet;
};

export interface FieldErrorProps extends FieldPartProps {
	/** Messages from a form library or a Standard Schema validator (Zod,
	 *  Valibot, ArkType). Duplicates collapse; several render as a list.
	 *  Children win when both are given. */
	errors?: Array<{ message?: string } | undefined>;
}
