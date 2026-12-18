<script lang="ts">
  import Icon from './Icon.svelte';

  let {
    label,
    value,
    min = 0,
    max = Infinity,
    onchange,
    tone = 'plain',
    compact = false,
  }: {
    label: string;
    value: number;
    min?: number;
    max?: number;
    onchange: (next: number) => void;
    tone?: 'plain' | 'warn';
    /** Label above the controls, for narrow grids. */
    compact?: boolean;
  } = $props();
</script>

<div class="stepper" class:compact class:warn={tone === 'warn' && value > 0} role="group" aria-label={label}>
  <span class="label">{label}</span>
  <button type="button" aria-label="Decrease {label}" disabled={value <= min} onclick={() => onchange(value - 1)}>
    <Icon name="minus" size={18} />
  </button>
  <output aria-live="polite">{value}</output>
  <button type="button" aria-label="Increase {label}" disabled={value >= max} onclick={() => onchange(value + 1)}>
    <Icon name="plus" size={18} />
  </button>
</div>

<style>
  .stepper {
    display: grid;
    grid-template-columns: 1fr var(--tap) 2.25rem var(--tap);
    align-items: center;
    min-height: var(--tap);
    border: 1px solid var(--iron-line);
    border-radius: var(--radius);
    background: var(--iron-2);
  }
  .label {
    padding-left: var(--space-3);
    overflow: hidden;
    color: var(--bone-muted);
    font-size: var(--text-sm);
    font-weight: 700;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  button {
    display: grid;
    place-items: center;
    height: var(--tap);
    border: 0;
    background: none;
    color: var(--bone);
  }
  button:active:not(:disabled) {
    background: var(--iron-4);
  }
  button:disabled {
    color: var(--iron-4);
    cursor: default;
  }
  output {
    text-align: center;
    font-size: var(--text-lg);
    font-weight: 800;
  }
  .compact {
    grid-template-columns: var(--tap) 1fr var(--tap);
    grid-template-rows: auto var(--tap);
  }
  .compact .label {
    grid-column: 1 / -1;
    padding: var(--space-1) var(--space-2) 0;
    font-size: var(--text-xs);
    text-align: center;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }
  .warn {
    border-color: var(--crimson);
  }
  .warn output {
    color: var(--crimson-text);
  }
</style>
