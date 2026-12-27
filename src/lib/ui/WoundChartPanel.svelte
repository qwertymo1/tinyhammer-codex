<script lang="ts">
  import { onMount } from 'svelte';
  import { activeCodex } from '../data/active.svelte';
  import { woundTarget } from '../domain/rules';
  import Stepper from './Stepper.svelte';

  /** The wound chart with its answer for one Strength and Toughness; used by the Codex and in Battle. */
  let { pick, inSheet = false }: { pick: { s: number; t: number }; inSheet?: boolean } = $props();

  const chart = activeCodex().woundChart;
  const N = Array.from({ length: 20 }, (_, i) => i + 1);
  const result = $derived(woundTarget(chart, pick.s, pick.t));
  const cell = (v: number | null) => (v === null ? '–' : `${v}+`);
  let wrap: HTMLDivElement | undefined = $state();

  // Opened from a weapon, the chart starts on that weapon's square.
  onMount(() => {
    const id = requestAnimationFrame(() => {
      const td = wrap?.querySelector('td.pick')?.getBoundingClientRect();
      const box = wrap?.getBoundingClientRect();
      if (wrap && td && box) wrap.scrollTo(td.left - box.left - box.width / 2 + td.width / 2, td.top - box.top - box.height / 2 + td.height / 2);
    });
    return () => cancelAnimationFrame(id);
  });
</script>


<div class="page" class:in-sheet={inSheet}>
  <div class="result" aria-live="polite">
    <span class="label">Strength {pick.s} against Toughness {pick.t}</span>
    <output class="big" data-testid="wound-result">{result === null ? '–' : `${result}+`}</output>
    <span class="label">{result === null ? 'Cannot wound' : 'needed on 1D10 to wound'}</span>
  </div>

  <div class="steppers">
    <Stepper label="Strength" value={pick.s} min={1} max={20} onchange={(v) => (pick.s = v)} />
    <Stepper label="Toughness" value={pick.t} min={1} max={20} onchange={(v) => (pick.t = v)} />
  </div>

  <p class="hint">Tap any square to pick that Strength and Toughness.</p>
</div>

<div class="grid-wrap" class:in-sheet={inSheet} bind:this={wrap}>
  <table class="grid">
    <thead>
      <tr>
        <th class="corner" scope="col"><span class="sr-only">Strength</span>S\T</th>
        {#each N as t (t)}<th scope="col" class:on={t === pick.t}>{t}</th>{/each}
      </tr>
    </thead>
    <tbody>
      {#each N as s (s)}
        <tr class:on-row={s === pick.s}>
          <th scope="row" class:on={s === pick.s}>{s}</th>
          {#each N as t (t)}
            {@const v = chart[s - 1]?.[t - 1] ?? null}
            <td class:on-col={t === pick.t} class:pick={s === pick.s && t === pick.t}>
              <button
                type="button"
                aria-label="Strength {s}, Toughness {t}: {v === null ? 'cannot wound' : v + '+'}"
                onclick={() => {
                  pick.s = s;
                  pick.t = t;
                }}>{cell(v)}</button
              >
            </td>
          {/each}
        </tr>
      {/each}
    </tbody>
  </table>
</div>

<style>
  .page {
    display: grid;
    gap: var(--space-4);
    max-width: 40rem;
    margin: 0 auto;
    padding: var(--space-4);
  }
  .result {
    display: grid;
    justify-items: center;
    gap: var(--space-1);
    padding: var(--space-4);
    border: 1px solid var(--parchment-line);
    border-radius: var(--radius);
    background: var(--parchment);
    color: var(--ink);
    box-shadow: var(--shadow-plate);
  }
  .big {
    font-family: var(--font-ui);
    font-size: 4.5rem;
    font-weight: 800;
    line-height: 1;
    color: var(--crimson);
  }
  .label {
    color: var(--ink-muted);
    font-size: var(--text-sm);
    font-weight: 700;
  }
  .steppers {
    display: grid;
    gap: var(--space-2);
  }
  .hint {
    color: var(--bone-faint);
    font-size: var(--text-sm);
  }
  .grid-wrap {
    /* Own scroll box on both axes so the S and T headers stay pinned while scrolling. */
    max-height: calc(100dvh - var(--header-h) - var(--tabbar-h) - var(--safe-top) - var(--safe-bottom));
    overflow: auto;
    margin: 0 var(--space-4) var(--space-4);
    overscroll-behavior: contain;
  }
  .page.in-sheet {
    padding: 0 0 var(--space-3);
    gap: var(--space-3);
  }
  .in-sheet .result {
    padding: var(--space-3);
  }
  .in-sheet .big {
    font-size: 3.25rem;
  }
  .in-sheet .hint {
    display: none;
  }
  .grid-wrap.in-sheet {
    max-height: 38dvh;
    margin: 0;
  }
  .grid {
    border-collapse: separate;
    border-spacing: 0;
    font-size: var(--text-sm);
  }
  th,
  td {
    min-width: var(--tap);
    height: var(--tap);
    padding: 0;
    border: 1px solid var(--iron-line);
    text-align: center;
  }
  th {
    position: sticky;
    background: var(--iron-0);
    color: var(--bone-faint);
    font-weight: 800;
  }
  thead th {
    top: 0;
    z-index: 1;
  }
  tbody th {
    left: 0;
    z-index: 1;
  }
  .corner {
    left: 0;
    z-index: 3;
    font-size: var(--text-xs);
  }
  th.on {
    background: var(--gold);
    color: var(--iron-0);
  }
  td button {
    width: 100%;
    height: var(--tap);
    border: 0;
    background: none;
    color: var(--bone-muted);
    font-size: var(--text-sm);
    font-weight: 700;
  }
  .on-row td,
  td.on-col {
    background: var(--iron-3);
  }
  .on-row td button,
  td.on-col button {
    color: var(--bone);
  }
  td.pick {
    background: var(--crimson);
  }
  td.pick button {
    color: var(--bone);
    font-weight: 800;
  }
</style>
