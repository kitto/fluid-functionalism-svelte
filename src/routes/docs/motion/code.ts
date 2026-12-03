// Ported from mickadesign/fluid-functionalism app/docs/motion/page.tsx @ 6c7bfa59 (the code samples)
// Svelte: kept out of the page, where Vite's dependency scan would read their imports.

export const SPRING_TOKENS_CODE = `<script lang="ts">
  import { motion, presence } from '$lib/motion';
  import { spring } from '$lib/springs';
</script>

<!-- fast     — 0.08s, bounce 0.    Hover, fades, tooltips, focus rings.
     moderate — 0.16s, bounce 0.    Critically damped: dropdowns, tabs, short
                                    travel, and panels that must land exactly
                                    (drawers, merged selection).
     slow     — 0.24s, bounce 0.12. Dialogs, drawers, large surfaces.

     spring.<tier> is the enter; spring.<tier>.exit is the matching exit tween. -->
{#if open}
  <div
    {@attach motion(() => ({ animate: { opacity: 1 }, transition: spring.fast }))}
    out:presence={{ exit: { opacity: 0 }, transition: spring.fast.exit }}
  ></div>
{/if}`;

export const MODAL_CODE = `<!-- Both modals open on spring.slow. Only the exit differs. -->

<!-- ❌ Slow exit — same 0.4s as the enter, drags on the way out -->
{#if open}
  <div
    {@attach motion(() => ({
      initial: { opacity: 0, scale: 0.95 },
      animate: { opacity: 1, scale: 1 },
      transition: spring.slow,
    }))}
    out:presence={{ exit: { opacity: 0, scale: 0.95, transition: { duration: 0.4 } } }}
  ></div>
{/if}

<!-- ✅ Faster exit — leaves on spring.slow.exit (0.16s tween) -->
{#if open}
  <div
    {@attach motion(() => ({
      initial: { opacity: 0, scale: 0.95 },
      animate: { opacity: 1, scale: 1 },
      transition: spring.slow,
    }))}
    out:presence={{ exit: { opacity: 0, scale: 0.95, transition: spring.slow.exit } }}
  ></div>
{/if}`;
