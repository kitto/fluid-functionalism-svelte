// Ported from mickadesign/fluid-functionalism app/docs/field/page.tsx @ 6c7bfa59 (the code samples)
// Svelte: the samples live outside the page because Vite's dependency scan reads import
// lines out of a .svelte file's script as text, strings included, and $lib in a sample
// fails it.

export const formCode = `<script lang="ts">
  import {
    Field, FieldContent, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldSet, FieldLegend,
  } from '$lib/components/ui/field';
  import { Input } from '$lib/components/ui/input';
  import { Textarea } from '$lib/components/ui/textarea';
  import { Checkbox } from '$lib/components/ui/checkbox';
  import { Select, SelectTrigger, SelectContent, SelectItem } from '$lib/components/ui/select';
  import { Button } from '$lib/components/ui/button';
</script>

<form novalidate onsubmit={submit}>
  <FieldSet>
    <FieldLegend>Request to join</FieldLegend>
    <FieldDescription>We read every request before the event.</FieldDescription>
    <FieldGroup>
      <Field data-invalid={!!errors.company}>
        <FieldLabel for="company">Company *</FieldLabel>
        <Input id="company" name="company" aria-invalid={!!errors.company} />
        {#if errors.company}<FieldError>{errors.company}</FieldError>{/if}
      </Field>
      <Field data-invalid={!!errors.email}>
        <FieldLabel for="email">Work email address *</FieldLabel>
        <Input id="email" name="email" type="email" placeholder="you@company.com"
          aria-invalid={!!errors.email} />
        {#if errors.email}<FieldError>{errors.email}</FieldError>{/if}
      </Field>
      <Field>
        <FieldLabel for="stage">What stage is your company at?</FieldLabel>
        <Select value={stage} onValueChange={(v) => (stage = v)}>
          <SelectTrigger id="stage" placeholder="Select an option" class="w-full" />
          <SelectContent>
            {#each stages as s, i (s)}
              <SelectItem index={i} value={s}>{s}</SelectItem>
            {/each}
          </SelectContent>
        </Select>
      </Field>
      <Field orientation="horizontal" data-invalid={!!errors.conduct}>
        <Checkbox id="conduct" name="conduct" aria-invalid={!!errors.conduct} />
        <FieldContent>
          <FieldLabel for="conduct">I agree to the code of conduct *</FieldLabel>
          {#if errors.conduct}<FieldError>{errors.conduct}</FieldError>{/if}
        </FieldContent>
      </Field>
      <Field>
        <FieldLabel for="notes">Is there anything else you'd like us to know?</FieldLabel>
        <Textarea id="notes" name="notes" />
      </Field>
    </FieldGroup>
  </FieldSet>
  <Button type="submit" class="w-full">Request to Join</Button>
</form>`;

export const inputCode = `<Field>
  <FieldLabel for="username">Username</FieldLabel>
  <Input id="username" placeholder="ada" />
  <FieldDescription>Choose a unique username for your account.</FieldDescription>
</Field>`;

export const textareaCode = `<Field>
  <FieldLabel for="feedback">Feedback</FieldLabel>
  <Textarea id="feedback" placeholder="What worked, what didn't?" />
  <FieldDescription>It grows with your text.</FieldDescription>
</Field>`;

export const selectCode = `<Field>
  <FieldLabel for="department">Department</FieldLabel>
  <Select value={department} onValueChange={(v) => (department = v)}>
    <SelectTrigger id="department" placeholder="Choose a department" class="w-full" />
    <SelectContent>
      <SelectItem index={0} value="design">Design</SelectItem>
      <SelectItem index={1} value="engineering">Engineering</SelectItem>
      <SelectItem index={2} value="research">Research</SelectItem>
    </SelectContent>
  </Select>
  <FieldDescription>Where you spend most of your week.</FieldDescription>
</Field>`;

export const checkboxCode = `<FieldSet>
  <FieldLegend variant="label">Notify me about</FieldLegend>
  <FieldGroup>
    <Field orientation="horizontal">
      <Checkbox id="replies" defaultChecked />
      <FieldLabel for="replies">Replies to my comments</FieldLabel>
    </Field>
    <Field orientation="horizontal">
      <Checkbox id="mentions" />
      <FieldContent>
        <FieldLabel for="mentions">Mentions</FieldLabel>
        <FieldDescription>Only from people in your workspace.</FieldDescription>
      </FieldContent>
    </Field>
  </FieldGroup>
</FieldSet>`;

export const choiceCode = `<FieldGroup>
  <FieldLabel for="kubernetes">
    <Field orientation="horizontal">
      <Checkbox id="kubernetes" defaultChecked />
      <FieldContent>
        <FieldTitle>Kubernetes</FieldTitle>
        <FieldDescription>Run GPU workloads on a K8s cluster.</FieldDescription>
      </FieldContent>
    </Field>
  </FieldLabel>
  <FieldLabel for="vm">
    <Field orientation="horizontal">
      <Checkbox id="vm" />
      <FieldContent>
        <FieldTitle>Virtual machine</FieldTitle>
        <FieldDescription>Access a cluster to run GPU workloads.</FieldDescription>
      </FieldContent>
    </Field>
  </FieldLabel>
</FieldGroup>`;

export const fieldsetCode = `<FieldSet>
  <FieldLegend>Address</FieldLegend>
  <FieldDescription>We need your address to deliver your order.</FieldDescription>
  <FieldGroup>
    <Field>
      <FieldLabel for="street">Street address</FieldLabel>
      <Input id="street" placeholder="123 Main St" />
    </Field>
    <div class="grid grid-cols-2 gap-4">
      <Field>
        <FieldLabel for="city">City</FieldLabel>
        <Input id="city" placeholder="Paris" />
      </Field>
      <Field>
        <FieldLabel for="zip">Postal code</FieldLabel>
        <Input id="zip" placeholder="75001" />
      </Field>
    </div>
  </FieldGroup>
</FieldSet>`;

export const errorCode = `<Field data-invalid>
  <FieldLabel for="work-email">Work email address</FieldLabel>
  <Input id="work-email" type="email" value="ada@anthropic" aria-invalid />
  <FieldError>Enter a valid email address</FieldError>
</Field>

<!-- Several messages from a form library or a schema render as a list -->
<FieldError errors={[{ message: 'At least 8 characters' }, { message: 'One number' }]} />`;

export const horizontalCode = `<FieldGroup>
  <Field orientation="horizontal">
    <FieldContent>
      <FieldLabel for="language">Language</FieldLabel>
      <FieldDescription>Used across the app and in emails.</FieldDescription>
    </FieldContent>
    <Select value={language} onValueChange={(v) => (language = v)}>
      <SelectTrigger id="language" placeholder="Pick one" />
      <SelectContent>
        <SelectItem index={0} value="en">English</SelectItem>
        <SelectItem index={1} value="fr">Français</SelectItem>
      </SelectContent>
    </Select>
  </Field>
</FieldGroup>`;

export const separatorCode = `<FieldGroup>
  <Field>
    <FieldLabel for="sso">Work email</FieldLabel>
    <Input id="sso" type="email" placeholder="you@company.com" />
  </Field>
  <FieldSeparator>Or continue with</FieldSeparator>
  <Button variant="secondary" class="w-full">Continue with SSO</Button>
</FieldGroup>`;
