// Ported from mickadesign/fluid-functionalism app/docs/textarea/page.tsx @ 6c7bfa59 (the code samples)
// Svelte: the samples live outside the page because Vite's dependency scan reads import
// lines out of a .svelte file's script as text, strings included, and $lib in a sample
// fails it.

export const basicCode = `<script lang="ts">
  import { Textarea } from '$lib/components/ui/textarea';
</script>

<Textarea placeholder="Type your message here." />`;

export const fieldCode = `<script lang="ts">
  import { Field, FieldDescription, FieldLabel } from '$lib/components/ui/field';
  import { Textarea } from '$lib/components/ui/textarea';
</script>

<Field>
  <FieldLabel for="feedback">Feedback</FieldLabel>
  <Textarea id="feedback" placeholder="What worked, what didn't?" />
  <FieldDescription>It grows with your text.</FieldDescription>
</Field>`;

export const invalidCode = `<Field data-invalid>
  <FieldLabel for="bio">Bio</FieldLabel>
  <Textarea id="bio" value="Hi" aria-invalid />
  <FieldError>Write at least 20 characters</FieldError>
</Field>`;

export const disabledCode = `<Textarea placeholder="Comments are closed." disabled />`;

export const buttonCode = `<div class="flex flex-col gap-2">
  <Textarea placeholder="Type your message here." />
  <Button>Send message</Button>
</div>`;
