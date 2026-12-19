<script lang="ts">
  import { activeCodex } from '../../lib/data/active.svelte';
  import { woundTarget } from '../../lib/domain/rules';
  import { href } from '../../lib/router';
  import Header from '../../lib/ui/Header.svelte';
  import Stepper from '../../lib/ui/Stepper.svelte';
  import { codexUi } from './state.svelte';

  const chart = activeCodex().woundChart;
  const N = Array.from({ length: 20 }, (_, i) => i + 1);
  const result = $derived(woundTarget(chart, codexUi.s, codexUi.t));
  const cell = (v: number | null) => (v === null ? '–' : `${v}+`);
</script>

<Header title="Wound Chart" back={href('codex')} />

<div class="page">
  <div class="result" aria-live="polite">
    <span class="label">Strength {codexUi.s} against Toughness {codexUi.t}</span>
    <output class="big" data-testid="wound-result">{result === null ? '–' : `${result}+`}</output>
    <span class="label">{result === null ? 'Cannot wound' : 'needed on 1D10 to wound'}</span>
  </div>

  <div class="steppers">
    <Stepper label="Strength" value={codexUi.s} min={1} max={20} onchange={(v) => (codexUi.s = v)} />
    <Stepper label="Toughness" value={codexUi.t} min={1} max={20} onchange={(v) => (codexUi.t = v)} />
  </div>

  <p class="hint">Tap any square to pick that Strength and Toughness.</p>
</div>

<div class="grid-wrap">
  <table class="grid">
    <thead>
      <tr>
        <th class="corner" scope="col"><span class="sr-only">Strength</span>S\T</th>
        {#each N as t (t)}<th scope="col" class:on={t === codexUi.t}>{t}</th>{/each}
      </tr>
    </thead>
    <tbody>
      {#each N as s (s)}
        <tr class:on-row={s === codexUi.s}>
          <th scope="row" class:on={s === codexUi.s}>{s}</th>
          {#each N as t (t)}
            {@const v = chart[s - 1]?.[t - 1] ?? null}
            <td class:on-col={t === codexUi.t} class:pick={s === codexUi.s && t === codexUi.t}>
              <button
                type="button"
                aria-label="Strength {s}, Toughness {t}: {v === null ? 'cannot wound' : v + '+'}"
                onclick={() => {
                  codexUi.s = s;
                  codexUi.t = t;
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
