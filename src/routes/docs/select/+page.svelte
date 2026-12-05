<!-- Ported from mickadesign/fluid-functionalism app/docs/select/page.tsx @ 033f95e7 -->
<script lang="ts">
	// Svelte: the code samples are Svelte.
	import { useIcon } from '#lib/icon-context/index.js';
	import type { IconComponent } from '#lib/icon-context/index.js';
	import {
		Select,
		SelectTrigger,
		SelectContent,
		SelectItem,
		SelectGroup,
		SelectLabel,
		SelectSeparator,
	} from '#lib/components/ui/select/index.js';
	import ComponentPreview from '#lib/docs/component-preview.svelte';
	import PropsTable from '#lib/docs/props-table.svelte';
	import DocPage from '#lib/docs/doc-page.svelte';
	import DocSection from '#lib/docs/doc-section.svelte';
	import { selectProps, triggerProps, itemProps, contentProps } from '#lib/docs/api/select.js';
	import {
		basicCode,
		variantsCode,
		iconsCode,
		groupsCode,
		timezoneCode,
		errorCode,
		disabledCode,
	} from './code.js';

	const sun = useIcon('sun');
	const moon = useIcon('moon');
	const monitor = useIcon('monitor');
	const mail = useIcon('mail');
	const bell = useIcon('bell');
	const shield = useIcon('shield');
	const globe = useIcon('globe');
	const user = useIcon('user');

	let basic = $state('');
	let bordered = $state('');
	let borderless = $state('');
	let theme = $state('system');
	let timezone = $state('');
	let role = $state('');

	const themeIcons = $derived<Record<string, IconComponent>>({
		light: sun(),
		dark: moon(),
		system: monitor(),
	});
	const themeIcon = $derived(themeIcons[theme] ?? monitor());

	const timezones = [
		['utc-8', '(UTC-8) Pacific Time'],
		['utc-7', '(UTC-7) Mountain Time'],
		['utc-6', '(UTC-6) Central Time'],
		['utc-5', '(UTC-5) Eastern Time'],
		['utc-4', '(UTC-4) Atlantic Time'],
		['utc-3', '(UTC-3) Buenos Aires'],
		['utc-1', '(UTC-1) Azores'],
		['utc+0', '(UTC+0) London'],
		['utc+1', '(UTC+1) Paris'],
		['utc+2', '(UTC+2) Helsinki'],
		['utc+3', '(UTC+3) Moscow'],
		['utc+5:30', '(UTC+5:30) Mumbai'],
		['utc+8', '(UTC+8) Singapore'],
		['utc+9', '(UTC+9) Tokyo'],
		['utc+10', '(UTC+10) Sydney'],
		['utc+12', '(UTC+12) Auckland'],
	] as const;
</script>

<svelte:head>
	<title>Select · Fluid Functionalism for Svelte</title>
</svelte:head>

<DocPage
	title="Select"
	slug="select"
	description="Animated select menu with fluid hover, bordered/borderless variants, optional leading icons, and spring-animated popover."
>
	<DocSection title="Basic">
		<ComponentPreview code={basicCode}>
			<Select value={basic} onValueChange={(v) => (basic = v)}>
				<SelectTrigger placeholder="Select a fruit…" />
				<SelectContent>
					<SelectItem index={0} value="apple">Apple</SelectItem>
					<SelectItem index={1} value="banana">Banana</SelectItem>
					<SelectItem index={2} value="cherry">Cherry</SelectItem>
					<SelectItem index={3} value="mango">Mango</SelectItem>
				</SelectContent>
			</Select>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Variants">
		<ComponentPreview code={variantsCode}>
			<div class="flex flex-wrap items-center gap-3">
				<Select value={bordered} onValueChange={(v) => (bordered = v)}>
					<SelectTrigger variant="bordered" placeholder="Bordered" />
					<SelectContent>
						<SelectItem index={0} value="apple">Apple</SelectItem>
						<SelectItem index={1} value="banana">Banana</SelectItem>
						<SelectItem index={2} value="cherry">Cherry</SelectItem>
					</SelectContent>
				</Select>

				<Select value={borderless} onValueChange={(v) => (borderless = v)}>
					<SelectTrigger variant="borderless" placeholder="Borderless" />
					<SelectContent>
						<SelectItem index={0} value="apple">Apple</SelectItem>
						<SelectItem index={1} value="banana">Banana</SelectItem>
						<SelectItem index={2} value="cherry">Cherry</SelectItem>
					</SelectContent>
				</Select>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="With Icons">
		<ComponentPreview code={iconsCode}>
			<Select value={theme} onValueChange={(v) => (theme = v)}>
				<SelectTrigger icon={themeIcon} placeholder="Theme" />
				<SelectContent>
					<SelectItem index={0} value="system" icon={monitor()}>System</SelectItem>
					<SelectItem index={1} value="light" icon={sun()}>Light</SelectItem>
					<SelectItem index={2} value="dark" icon={moon()}>Dark</SelectItem>
				</SelectContent>
			</Select>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Groups">
		<ComponentPreview code={groupsCode}>
			<Select>
				<SelectTrigger placeholder="Settings…" />
				<SelectContent>
					<SelectGroup>
						<SelectLabel>Account</SelectLabel>
						<SelectItem index={0} value="profile" icon={user()}>Profile</SelectItem>
						<SelectItem index={1} value="email" icon={mail()}>Email</SelectItem>
					</SelectGroup>
					<SelectSeparator />
					<SelectGroup>
						<SelectLabel>Preferences</SelectLabel>
						<SelectItem index={2} value="notifications" icon={bell()}>Notifications</SelectItem>
						<SelectItem index={3} value="privacy" icon={shield()}>Privacy</SelectItem>
					</SelectGroup>
				</SelectContent>
			</Select>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Scrollable List">
		<ComponentPreview code={timezoneCode}>
			<Select value={timezone} onValueChange={(v) => (timezone = v)}>
				<SelectTrigger icon={globe()} placeholder="Select timezone…" />
				<SelectContent>
					{#each timezones as [value, label], index (value)}
						<SelectItem {index} {value}>{label}</SelectItem>
					{/each}
				</SelectContent>
			</Select>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Error State">
		<ComponentPreview code={errorCode}>
			<Select value={role} onValueChange={(v) => (role = v)}>
				<SelectTrigger placeholder="Select a role…" error="Please select a role to continue." />
				<SelectContent>
					<SelectItem index={0} value="admin">Admin</SelectItem>
					<SelectItem index={1} value="editor">Editor</SelectItem>
					<SelectItem index={2} value="viewer">Viewer</SelectItem>
				</SelectContent>
			</Select>
		</ComponentPreview>
	</DocSection>

	<DocSection title="Disabled">
		<ComponentPreview code={disabledCode}>
			<div class="flex flex-wrap items-center gap-3">
				<Select disabled>
					<SelectTrigger placeholder="Disabled" />
					<SelectContent>
						<SelectItem index={0} value="a">Option A</SelectItem>
					</SelectContent>
				</Select>

				<Select>
					<SelectTrigger placeholder="Some disabled…" />
					<SelectContent>
						<SelectItem index={0} value="a">Available</SelectItem>
						<SelectItem index={1} value="b" disabled>Unavailable</SelectItem>
						<SelectItem index={2} value="c">Available</SelectItem>
					</SelectContent>
				</Select>
			</div>
		</ComponentPreview>
	</DocSection>

	<DocSection title="API Reference — Select">
		<PropsTable props={selectProps} />
	</DocSection>

	<DocSection title="API Reference — SelectTrigger">
		<PropsTable props={triggerProps} />
	</DocSection>

	<DocSection title="API Reference — SelectContent">
		<PropsTable props={contentProps} />
	</DocSection>

	<DocSection title="API Reference — SelectItem">
		<PropsTable props={itemProps} />
	</DocSection>
</DocPage>
