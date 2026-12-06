// Ported from mickadesign/fluid-functionalism app/components/right-panel.tsx @ 033f95e7 (SettingHoverContext, SettingInsetContext)
import { getContext, setContext } from 'svelte';

type RegisterHover = (index: number, element: HTMLElement | null) => void;

/** The settings list's fluid hover: each row hands it its trigger. */
const SettingHoverContext = Symbol('SettingHoverContext');

/** Whether rows inset their label 8px, to line up with a group label. */
const SettingInsetContext = Symbol('SettingInsetContext');

export function setSettingHover(register: RegisterHover) {
	setContext(SettingHoverContext, register);
}

export function useSettingHover(): RegisterHover | null {
	return getContext<RegisterHover | undefined>(SettingHoverContext) ?? null;
}

/** Svelte: a getter, so the row follows a host that changes it. */
export function setSettingInset(inset: () => boolean) {
	setContext(SettingInsetContext, inset);
}

export function useSettingInset(): () => boolean {
	return getContext<(() => boolean) | undefined>(SettingInsetContext) ?? (() => true);
}
