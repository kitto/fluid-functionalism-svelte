<!-- Ported from mickadesign/fluid-functionalism app/docs/field/page.tsx @ 033f95e7 (RequestForm) -->
<script lang="ts">
	import {
		Field,
		FieldContent,
		FieldDescription,
		FieldError,
		FieldGroup,
		FieldLabel,
		FieldLegend,
		FieldSet,
	} from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import {
		Select,
		SelectContent,
		SelectItem,
		SelectTrigger,
	} from '#lib/components/ui/select/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Checkbox } from '#lib/components/ui/checkbox/index.js';

	const STAGES = ['Pre-seed', 'Seed', 'Series A', 'Series B', 'Series C+', 'Public'];
	const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

	let stage = $state('');
	let errors = $state<Record<string, string>>({});
	let sent = $state(false);

	const submit = (e: SubmitEvent & { currentTarget: HTMLFormElement }) => {
		e.preventDefault();
		const data = new FormData(e.currentTarget);
		const next: Record<string, string> = {};
		if (!String(data.get('company') ?? '').trim()) next.company = 'Company is required';
		const email = String(data.get('email') ?? '').trim();
		if (!email) next.email = 'Work email is required';
		else if (!EMAIL_RE.test(email)) next.email = 'Enter a valid email address';
		if (!data.get('conduct')) next.conduct = 'Required to join the event';
		errors = next;
		sent = Object.keys(next).length === 0;
	};
</script>

<form novalidate onsubmit={submit} class="flex w-full max-w-sm flex-col gap-6">
	<FieldSet>
		<FieldLegend>Request to join</FieldLegend>
		<FieldDescription>We read every request before the event.</FieldDescription>
		<FieldGroup>
			<Field data-invalid={!!errors.company}>
				<FieldLabel for="field-company">Company *</FieldLabel>
				<Input id="field-company" name="company" aria-invalid={!!errors.company} />
				{#if errors.company}<FieldError>{errors.company}</FieldError>{/if}
			</Field>
			<Field data-invalid={!!errors.email}>
				<FieldLabel for="field-email">Work email address *</FieldLabel>
				<Input
					id="field-email"
					name="email"
					type="email"
					placeholder="you@company.com"
					aria-invalid={!!errors.email}
				/>
				{#if errors.email}<FieldError>{errors.email}</FieldError>{/if}
			</Field>
			<Field>
				<FieldLabel for="field-stage">What stage is your company at?</FieldLabel>
				<Select value={stage} onValueChange={(v) => (stage = v as string)}>
					<SelectTrigger id="field-stage" placeholder="Select an option" class="w-full" />
					<SelectContent>
						{#each STAGES as s, i (s)}
							<SelectItem index={i} value={s}>{s}</SelectItem>
						{/each}
					</SelectContent>
				</Select>
			</Field>
			<Field orientation="horizontal" data-invalid={!!errors.conduct}>
				<Checkbox id="field-conduct" name="conduct" aria-invalid={!!errors.conduct} />
				<FieldContent>
					<FieldLabel for="field-conduct">I agree to the code of conduct *</FieldLabel>
					{#if errors.conduct}<FieldError>{errors.conduct}</FieldError>{/if}
				</FieldContent>
			</Field>
			<Field>
				<FieldLabel for="field-notes">Is there anything else you'd like us to know?</FieldLabel>
				<Textarea id="field-notes" name="notes" />
			</Field>
		</FieldGroup>
	</FieldSet>
	<div class="flex flex-col gap-2">
		<Button type="submit" class="w-full">Request to Join</Button>
		{#if sent}
			<FieldDescription role="status" class="text-center">Request sent.</FieldDescription>
		{/if}
	</div>
</form>
