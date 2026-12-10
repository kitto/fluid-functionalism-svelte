<!-- Ported from mickadesign/fluid-functionalism app/components/bento-previews.tsx @ d26eb157 (DialogPreview) -->
<script lang="ts">
	// Svelte: the Base UI flavor's Dialog, where upstream's tile draws the Radix one.
	import {
		Dialog,
		DialogTrigger,
		DialogContent,
		DialogHeader,
		DialogFooter,
		DialogTitle,
		DialogDescription,
		DialogClose,
	} from '#lib/components/ui/dialog/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { DIALOG_COPY } from '../demo-data.js';
</script>

<Dialog>
	<DialogTrigger>
		{#snippet render(props)}<Button variant="secondary" size="sm" {...props}
				>{DIALOG_COPY.trigger}</Button
			>{/snippet}
	</DialogTrigger>
	<DialogContent size="sm">
		<DialogHeader>
			<DialogTitle>{DIALOG_COPY.title}</DialogTitle>
			<DialogDescription>{DIALOG_COPY.description}</DialogDescription>
		</DialogHeader>
		<DialogFooter>
			<DialogClose>
				{#snippet render(props)}<Button variant="ghost" {...props}>{DIALOG_COPY.cancel}</Button
					>{/snippet}
			</DialogClose>
			<Button>{DIALOG_COPY.confirm}</Button>
		</DialogFooter>
	</DialogContent>
</Dialog>
