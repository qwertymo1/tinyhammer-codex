<script lang="ts">
  import Icon from '../../lib/ui/Icon.svelte';

  /** A unit's Priority die: tap the number rolled, or let the phone roll it. Tapping it again clears it. */
  let { name, value, onpick }: { name: string; value: number | null; onpick: (v: number | null) => void } = $props();
  const N = Array.from({ length: 10 }, (_, i) => i + 1);
</script>

<div class="priority" role="group" aria-label="Priority for {name}">
  {#each N as n (n)}
    <button type="button" class:on={value === n} aria-label="Priority {n}" aria-pressed={value === n} onclick={() => onpick(value === n ? null : n)}>{n}</button>
  {/each}
  <button type="button" class="roll" aria-label="Roll priority for {name}" onclick={() => onpick(1 + Math.floor(Math.random() * 10))}>
    <Icon name="dice" size={20} />Roll
  </button>
</div>

<style>
  .priority {
    display: grid;
    grid-template-columns: repeat(6, 1fr);
    gap: var(--space-1);
  }
  button {
    min-height: var(--tap);
    padding: 0;
    border: 1px solid var(--iron-line);
    border-radius: var(--radius);
    background: var(--iron-1);
    color: var(--bone);
    font-size: var(--text-md);
    font-weight: 800;
  }
  .on {
    border-color: var(--gold);
    background: var(--gold);
    color: var(--iron-0);
  }
  .roll {
    grid-column: span 2;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-2);
    font-size: var(--text-sm);
  }
</style>
