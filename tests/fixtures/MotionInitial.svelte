<script lang="ts">
	import { motion } from '#lib/motion/index.js';
</script>

<div
	data-testid="box"
	{@attach motion(() => ({
		initial: { borderRadius: 8, zIndex: 2 },
		animate: { borderRadius: 20, zIndex: 2 },
		transition: { duration: 10 },
	}))}
>
	box
</div>
