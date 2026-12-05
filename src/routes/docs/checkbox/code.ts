// Ported from mickadesign/fluid-functionalism app/docs/checkbox/page.tsx @ 033f95e7 (the code samples)
// Svelte: the samples live outside the page because Vite's dependency scan reads import
// lines out of a .svelte file's script as text, strings included, and $lib in a sample
// fails it.

export const basicCode = `<script lang="ts">
  import { Checkbox } from '$lib/components/ui/checkbox';
  import { Field, FieldLabel } from '$lib/components/ui/field';
</script>

<Field orientation="horizontal">
  <Checkbox id="terms" />
  <FieldLabel for="terms">Accept terms and conditions</FieldLabel>
</Field>`;

export const descriptionCode = `<Field orientation="horizontal">
  <Checkbox id="updates" defaultChecked />
  <FieldContent>
    <FieldLabel for="updates">Product updates</FieldLabel>
    <FieldDescription>One email a month, never more.</FieldDescription>
  </FieldContent>
</Field>`;

export const statesCode = `<Field orientation="horizontal" data-invalid>
  <Checkbox id="consent" aria-invalid />
  <FieldContent>
    <FieldLabel for="consent">I agree to the code of conduct</FieldLabel>
    <FieldError>Required to join the event</FieldError>
  </FieldContent>
</Field>

<Field orientation="horizontal">
  <Checkbox id="locked" defaultChecked disabled />
  <FieldLabel for="locked">Managed by your admin</FieldLabel>
</Field>`;
