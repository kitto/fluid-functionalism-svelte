// Ported from mickadesign/fluid-functionalism app/docs/input/page.tsx @ d26eb157 (the code samples)
// Svelte: the samples live outside the page because Vite's dependency scan reads import
// lines out of a .svelte file's script as text, strings included, and $lib in a sample
// fails it.

export const basicCode = `<script lang="ts">
  import { Input } from '$lib/components/ui/input';
</script>

<Input type="email" placeholder="you@company.com" />`;

export const fieldCode = `<script lang="ts">
  import { Field, FieldDescription, FieldLabel } from '$lib/components/ui/field';
  import { Input } from '$lib/components/ui/input';
</script>

<Field>
  <FieldLabel for="username">Username</FieldLabel>
  <Input id="username" placeholder="ada" />
  <FieldDescription>Choose a unique username for your account.</FieldDescription>
</Field>`;

export const invalidCode = `<Field data-invalid>
  <FieldLabel for="email">Work email address</FieldLabel>
  <Input id="email" type="email" value="ada@anthropic" aria-invalid />
  <FieldError>Enter a valid email address</FieldError>
</Field>`;

export const disabledCode = `<Input placeholder="Read-only workspace" disabled />`;

export const typesCode = `<Input type="password" placeholder="Password" />
<Input type="number" placeholder="Seats" min={1} />
<Input type="file" />`;

export const buttonCode = `<div class="flex gap-2">
  <Input type="email" placeholder="you@company.com" />
  <Button>Subscribe</Button>
</div>`;
